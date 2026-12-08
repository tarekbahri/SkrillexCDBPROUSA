export interface SupportedVideoFormat {
  mimeType: string;
  extension: 'mp4' | 'webm';
}

const CANDIDATE_MIME_TYPES: readonly SupportedVideoFormat[] = [
  { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', extension: 'mp4' },
  { mimeType: 'video/mp4', extension: 'mp4' },
  { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
  { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
  { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
  { mimeType: 'video/webm', extension: 'webm' },
];

export function pickSupportedVideoFormat(): SupportedVideoFormat {
  if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
    for (const fmt of CANDIDATE_MIME_TYPES) {
      try {
        if (MediaRecorder.isTypeSupported(fmt.mimeType)) return fmt;
      } catch {
        // continue checking
      }
    }
  }
  return { mimeType: 'video/webm', extension: 'webm' };
}

export function formatRecordingClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins < 10 ? '0' : ''}${mins}:${rem < 10 ? '0' : ''}${rem}`;
}

export function sanitizeDownloadName(raw: string, fallback = 'beyond3d-show'): string {
  const cleaned = (raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 1500);
}

export interface ActiveRecordingHandle {
  stop: () => Promise<{ blob: Blob; filename: string; mimeType: string }>;
  mimeType: string;
  extension: 'mp4' | 'webm';
}

export function startCanvasShowRecording(options: {
  canvas: HTMLCanvasElement;
  audioStream?: MediaStream | null;
  fps?: number;
  videoBitsPerSecond?: number;
  projectName?: string;
}): ActiveRecordingHandle {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }
  const canvasStream = options.canvas.captureStream(options.fps ?? 30);
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
  if (options.audioStream) {
    const audioTracks = options.audioStream.getAudioTracks();
    for (const t of audioTracks) {
      if (t.readyState === 'live') tracks.push(t.clone());
    }
  }

  const combined = new MediaStream(tracks);
  const fmt = pickSupportedVideoFormat();
  const chunks: Blob[] = [];

  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: options.videoBitsPerSecond ?? 8_000_000,
  };
  if (fmt.mimeType && MediaRecorder.isTypeSupported(fmt.mimeType)) {
    recorderOptions.mimeType = fmt.mimeType;
  }

  const recorder = new MediaRecorder(combined, recorderOptions);
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  recorder.start(250);

  return {
    mimeType: recorder.mimeType || fmt.mimeType,
    extension: fmt.extension,
    stop: () =>
      new Promise((resolve) => {
        recorder.onstop = () => {
          for (const tr of combined.getTracks()) {
            try {
              tr.stop();
            } catch {
              // ignore
            }
          }
          const finalMime = recorder.mimeType || fmt.mimeType;
          const blob = new Blob(chunks, { type: finalMime });
          const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
          const base = sanitizeDownloadName(options.projectName || 'beyond3d-show');
          resolve({
            blob,
            filename: `${base}-${stamp}.${fmt.extension}`,
            mimeType: finalMime,
          });
        };
        if (recorder.state !== 'inactive') {
          recorder.stop();
        } else {
          const blob = new Blob(chunks, { type: fmt.mimeType });
          resolve({ blob, filename: `beyond3d-show.${fmt.extension}`, mimeType: fmt.mimeType });
        }
      }),
  };
}
