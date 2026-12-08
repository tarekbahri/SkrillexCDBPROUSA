import * as THREE from 'three';
import { classifyLedMediaFile } from '../utils/ledMediaHelpers';

export interface LoadedLedMediaResult {
  kind: 'video' | 'image';
  name: string;
  sizeBytes: number;
  width: number;
  height: number;
  duration?: number;
}

/**
 * Manages unlimited-size local disk-streamed videos (`URL.createObjectURL`), high-res images,
 * and live WebRTC VJ streams mapped to Three.js LED video wall shaders.
 *
 * Key guarantees for arbitrary/huge video files (100 MB, 1 GB, 10 GB+):
 * - Zero file size cap and zero `file.arrayBuffer()` copy in RAM (pure blob URL streaming).
 * - Extension + MIME detection so `.mp4`, `.mov`, `.mkv`, `.webm`, `.m4v`, `.avi` load even
 *   when the OS/browser provides an empty `file.type` or `application/octet-stream`.
 * - Hidden DOM-attached `<video>` element with `playsinline` + `muted` so mobile Safari &
 *   Android Chrome never suspend frame decoding or stall `loadeddata`.
 * - Atomic swap: keeps any previously playing video intact if the new file fails to decode.
 * - No `crossOrigin = 'anonymous'` on local `blob:` URLs (prevents WebKit/iOS taint bugs).
 */
export class LedMediaManager {
  private videoEl: HTMLVideoElement | null = null;
  private texture: THREE.Texture | null = null;
  private objectUrl: string | null = null;
  private kind: 'none' | 'video' | 'image' | 'stream' = 'none';
  private name = '';
  private sizeBytes = 0;
  private loadSeq = 0;

  private createHiddenVideoElement(): HTMLVideoElement {
    const video = document.createElement('video');
    video.loop = true;
    video.muted = true;
    video.defaultMuted = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.disablePictureInPicture = true;
    video.setAttribute('loop', '');
    video.setAttribute('muted', '');
    video.setAttribute('autoplay', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('aria-hidden', 'true');
    // Keep a 2x2 off-visual element in DOM so Chromium/WebKit keeps decoding large video frames
    video.style.position = 'fixed';
    video.style.bottom = '0';
    video.style.right = '0';
    video.style.width = '2px';
    video.style.height = '2px';
    video.style.opacity = '0.001';
    video.style.pointerEvents = 'none';
    video.style.zIndex = '-1';
    if (typeof document !== 'undefined' && document.body) {
      document.body.appendChild(video);
    }
    return video;
  }

  private disposeVideoElement(video: HTMLVideoElement | null) {
    if (!video) return;
    try {
      video.pause();
      if ('srcObject' in video) {
        video.srcObject = null;
      }
      video.removeAttribute('src');
      video.load();
      if (video.parentNode) {
        video.parentNode.removeChild(video);
      }
    } catch {
      // ignore cleanup exceptions
    }
  }

  public async loadMediaFile(file: File): Promise<LoadedLedMediaResult> {
    const seq = ++this.loadSeq;
    const classified = classifyLedMediaFile(file);

    // If extension/MIME is unknown, still attempt video decode before rejecting so unusual
    // container extensions with browser-supported codecs work out of the box.
    const tryVideo = classified === 'video' || classified === 'unknown';
    const url = URL.createObjectURL(file);

    if (tryVideo) {
      const video = this.createHiddenVideoElement();
      video.src = url;

      try {
        await new Promise<void>((resolve, reject) => {
          let settled = false;
          // Generous 12s metadata probe for multi-GB MP4 files whose moov atom is at EOF;
          // if still buffering without error, resolve optimistically so streaming proceeds!
          const slowTimer = window.setTimeout(() => {
            if (!settled) {
              if (video.error) {
                settled = true;
                cleanup();
                reject(new Error('Unsupported video codec in this browser (try H.264 MP4 or WebM).'));
              } else {
                settled = true;
                cleanup();
                resolve();
              }
            }
          }, 12000);

          const onReady = () => {
            if (settled) return;
            if (video.readyState >= 1 || video.videoWidth > 0) {
              settled = true;
              cleanup();
              resolve();
            }
          };

          const onError = () => {
            if (settled) return;
            settled = true;
            cleanup();
            const code = video.error?.code;
            const detail =
              code === 4
                ? 'Codec not supported by this browser (H.264/MP4 or VP9/WebM recommended).'
                : code === 3
                ? 'Video decoding error (file may be corrupted or use an unsupported codec).'
                : 'Could not open this video file in the browser.';
            reject(new Error(detail));
          };

          const cleanup = () => {
            window.clearTimeout(slowTimer);
            video.removeEventListener('loadedmetadata', onReady);
            video.removeEventListener('loadeddata', onReady);
            video.removeEventListener('canplay', onReady);
            video.removeEventListener('canplaythrough', onReady);
            video.removeEventListener('error', onError);
          };

          video.addEventListener('loadedmetadata', onReady);
          video.addEventListener('loadeddata', onReady);
          video.addEventListener('canplay', onReady);
          video.addEventListener('canplaythrough', onReady);
          video.addEventListener('error', onError);
          video.load();
        });
      } catch (err) {
        this.disposeVideoElement(video);
        if (classified === 'unknown') {
          // Give image decoder one chance before revoking
          try {
            return await this.loadImageFromUrl(file, url, seq);
          } catch {
            URL.revokeObjectURL(url);
            throw new Error(
              'Unsupported file format. Choose any size MP4, WebM, MOV, MKV video or image.'
            );
          }
        }
        URL.revokeObjectURL(url);
        throw err;
      }

      // If another newer file load started while awaiting, discard this stale load cleanly
      if (seq !== this.loadSeq) {
        this.disposeVideoElement(video);
        URL.revokeObjectURL(url);
        return {
          kind: 'video',
          name: file.name,
          sizeBytes: file.size,
          width: video.videoWidth || 0,
          height: video.videoHeight || 0,
        };
      }

      // Keep muted playback kicking in as soon as the first decodable frame arrives
      const ensurePlay = () => {
        if (this.videoEl === video && video.paused && !video.dataset.userPaused) {
          void video.play().catch(() => {});
        }
      };
      video.addEventListener('canplay', ensurePlay);
      video.addEventListener('stalled', ensurePlay);
      // Graceful manual restart fallback for huge videos where native loop stutters
      video.addEventListener('ended', () => {
        if (this.videoEl === video && !video.dataset.userPaused) {
          video.currentTime = 0;
          void video.play().catch(() => {});
        }
      });

      const vTex = new THREE.VideoTexture(video);
      vTex.colorSpace = THREE.SRGBColorSpace;
      vTex.minFilter = THREE.LinearFilter;
      vTex.magFilter = THREE.LinearFilter;
      vTex.generateMipmaps = false;
      vTex.wrapS = THREE.ClampToEdgeWrapping;
      vTex.wrapT = THREE.ClampToEdgeWrapping;

      // Atomically swap out previous media now that the new stream is ready
      this.clearMediaInternal();
      this.objectUrl = url;
      this.videoEl = video;
      this.texture = vTex;
      this.kind = 'video';
      this.name = file.name;
      this.sizeBytes = file.size;

      void video.play().catch(() => {
        // Retry once metadata/canplay completes (some mobile browsers require muted play event)
      });

      return {
        kind: 'video',
        name: file.name,
        sizeBytes: file.size,
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
        duration: Number.isFinite(video.duration) ? video.duration : undefined,
      };
    }

    if (classified === 'image') {
      return this.loadImageFromUrl(file, url, seq);
    }

    URL.revokeObjectURL(url);
    throw new Error('Please upload any video (MP4, MOV, WebM, MKV, AVI) or image file.');
  }

  private async loadImageFromUrl(
    file: File,
    url: string,
    seq: number
  ): Promise<LoadedLedMediaResult> {
    const img = new Image();
    try {
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Could not decode image file.'));
        img.src = url;
      });
    } catch (err) {
      URL.revokeObjectURL(url);
      throw err;
    }

    if (seq !== this.loadSeq) {
      URL.revokeObjectURL(url);
      return {
        kind: 'image',
        name: file.name,
        sizeBytes: file.size,
        width: img.naturalWidth || 0,
        height: img.naturalHeight || 0,
      };
    }

    const tex = new THREE.Texture(img);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    this.clearMediaInternal();
    this.objectUrl = url;
    this.texture = tex;
    this.kind = 'image';
    this.name = file.name;
    this.sizeBytes = file.size;

    return {
      kind: 'image',
      name: file.name,
      sizeBytes: file.size,
      width: img.naturalWidth || 0,
      height: img.naturalHeight || 0,
    };
  }

  public loadMediaStream(
    stream: MediaStream,
    label = 'Live VJ Stream'
  ): { kind: 'stream'; name: string } {
    ++this.loadSeq;
    this.clearMediaInternal();

    const video = this.createHiddenVideoElement();
    video.loop = false;
    video.srcObject = stream;
    const ensurePlay = () => {
      void video.play().catch(() => {
        // Autoplay fallback handled by muted + playsInline
      });
    };
    video.addEventListener('loadedmetadata', ensurePlay);
    video.addEventListener('canplay', ensurePlay);
    ensurePlay();

    const vTex = new THREE.VideoTexture(video);
    vTex.colorSpace = THREE.SRGBColorSpace;
    vTex.minFilter = THREE.LinearFilter;
    vTex.magFilter = THREE.LinearFilter;
    vTex.generateMipmaps = false;
    vTex.userData.isLiveVjStream = true;

    this.videoEl = video;
    this.texture = vTex;
    this.kind = 'stream';
    this.name = label;
    this.sizeBytes = 0;
    return { kind: 'stream', name: label };
  }

  /**
   * Captures a live MediaStream from the currently playing local `<video>` element so huge
   * videos (100 MB – 10 GB+) can be streamed in real time to a Dual-Screen Display if needed.
   */
  public captureVideoStream(): MediaStream | null {
    const v = this.videoEl as (HTMLVideoElement & {
      captureStream?: () => MediaStream;
      mozCaptureStream?: () => MediaStream;
    }) | null;
    if (!v || this.kind !== 'video') return null;
    try {
      if (typeof v.captureStream === 'function') return v.captureStream();
      if (typeof v.mozCaptureStream === 'function') return v.mozCaptureStream();
    } catch {
      return null;
    }
    return null;
  }

  /**
   * Returns a texture ONLY when it is GPU-uploadable (for large streaming videos, waits until
   * `readyState >= HAVE_CURRENT_DATA` and `videoWidth > 0` so Three.js never warns or draws black).
   */
  public getTexture(): THREE.Texture | null {
    if (!this.texture) return null;
    if (this.kind === 'video' || this.kind === 'stream') {
      const v = this.videoEl;
      if (!v || v.readyState < 2 || v.videoWidth === 0 || v.videoHeight === 0) {
        return null;
      }
      this.texture.needsUpdate = true;
    }
    return this.texture;
  }

  public isVideoActivelyPlaying(): boolean {
    if (!this.videoEl) return false;
    if (this.kind === 'stream') return true;
    if (this.kind === 'video') {
      return !this.videoEl.paused && !this.videoEl.ended;
    }
    return false;
  }

  public getKind(): 'none' | 'video' | 'image' | 'stream' {
    return this.kind;
  }

  public getName(): string {
    return this.name;
  }

  public getSizeBytes(): number {
    return this.sizeBytes;
  }

  public setVideoPlaying(playing: boolean) {
    if (!this.videoEl) return;
    if (this.kind === 'stream') {
      void this.videoEl.play().catch(() => {});
      return;
    }
    if (playing) {
      delete this.videoEl.dataset.userPaused;
      void this.videoEl.play().catch(() => {});
    } else {
      this.videoEl.dataset.userPaused = '1';
      this.videoEl.pause();
    }
  }

  private clearMediaInternal() {
    this.disposeVideoElement(this.videoEl);
    this.videoEl = null;
    if (this.texture) {
      this.texture.dispose();
      this.texture = null;
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.kind = 'none';
    this.name = '';
    this.sizeBytes = 0;
  }

  public clearMedia() {
    ++this.loadSeq;
    this.clearMediaInternal();
  }

  public dispose() {
    this.clearMedia();
  }
}
