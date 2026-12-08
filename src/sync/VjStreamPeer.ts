import Peer, { type DataConnection, type MediaConnection, type PeerOptions } from 'peerjs';
import type { VjStreamStatus } from '../types/stage';

const PUBLIC_VJ_PEER_OPTIONS: PeerOptions = {
  host: '0.peerjs.com',
  port: 443,
  path: '/',
  secure: true,
  pingInterval: 5000,
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
      { urls: 'stun:stun3.l.google.com:19302' },
      { urls: 'stun:global.stun.twilio.com:3478' },
    ],
    iceCandidatePoolSize: 4,
  },
};

export interface VjStreamCallbacks {
  onStatusChange: (status: VjStreamStatus, code: string, error: string | null) => void;
  onVideoStream: (stream: MediaStream | null, code: string) => void;
}

function buildCandidateHostIds(code: string): string[] {
  return [
    code,
    `vj-${code}`,
    `beyond3d-vj-${code}`,
    `vj-stream-${code}`,
    `vj-gen-${code}`,
    `beyond3d-vj-v1-${code}`,
  ];
}

function tuneLowLatencyVideoReceiver(call: MediaConnection) {
  try {
    const pc = call.peerConnection;
    if (!pc || typeof pc.getReceivers !== 'function') return;
    for (const receiver of pc.getReceivers()) {
      const r = receiver as RTCRtpReceiver & {
        playoutDelayHint?: number;
        jitterBufferTarget?: number;
      };
      if ('playoutDelayHint' in r) {
        r.playoutDelayHint = 0.01;
      }
      if ('jitterBufferTarget' in r) {
        r.jitterBufferTarget = 10;
      }
    }
  } catch {
    // Ignore browsers that do not support receiver jitter hints
  }
}

export class VjStreamPeerManager {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private mediaCall: MediaConnection | null = null;
  private activeStream: MediaStream | null = null;
  private roomCode = '';
  private probeTimerId: number | null = null;
  private callbacks: VjStreamCallbacks;

  constructor(callbacks: VjStreamCallbacks) {
    this.callbacks = callbacks;
  }

  public updateCallbacks(callbacks: VjStreamCallbacks) {
    this.callbacks = callbacks;
  }

  public getRoomCode(): string {
    return this.roomCode;
  }

  public connect(rawCode: string) {
    const code = rawCode.replace(/\D/g, '').slice(0, 4);
    if (code.length !== 4) {
      this.callbacks.onStatusChange('error', code, 'Enter a valid 4-digit VJ App code.');
      return;
    }

    this.disconnect();
    this.roomCode = code;
    this.callbacks.onStatusChange('connecting', code, null);

    const peer = new Peer(PUBLIC_VJ_PEER_OPTIONS);
    this.peer = peer;

    const candidates = buildCandidateHostIds(code);
    let candidateIdx = 0;
    let connectedToHost = false;
    let hostFallbackStarted = false;

    const clearProbeTimer = () => {
      if (this.probeTimerId !== null) {
        window.clearTimeout(this.probeTimerId);
        this.probeTimerId = null;
      }
    };

    const switchToHostListener = () => {
      if (this.peer !== peer || connectedToHost || hostFallbackStarted) return;
      hostFallbackStarted = true;
      clearProbeTimer();
      this.cleanupConnectionsOnly();
      try {
        peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
      this.startHostListener(code, 0);
    };

    const tryNextCandidate = () => {
      if (this.peer !== peer || connectedToHost || hostFallbackStarted) return;
      clearProbeTimer();
      if (this.conn) {
        try {
          this.conn.close();
        } catch {
          // ignore
        }
        this.conn = null;
      }

      if (candidateIdx >= candidates.length) {
        switchToHostListener();
        return;
      }

      const targetId = candidates[candidateIdx++];
      let conn: DataConnection;
      try {
        conn = peer.connect(targetId, { reliable: true });
      } catch {
        tryNextCandidate();
        return;
      }

      this.conn = conn;
      this.probeTimerId = window.setTimeout(() => {
        if (this.peer !== peer || connectedToHost) return;
        if (!conn.open) {
          tryNextCandidate();
        }
      }, 900);

      conn.on('open', () => {
        if (this.peer !== peer || this.conn !== conn) return;
        connectedToHost = true;
        clearProbeTimer();
        this.callbacks.onStatusChange('connected', code, null);
        try {
          conn.send({
            type: 'REQUEST_VJ_STREAM',
            role: 'beyond3d-led-wall',
            code,
            peerId: peer.id,
          });
        } catch {
          // Ignore if remote only handles peer.on('connection')
        }
      });

      conn.on('close', () => {
        if (this.conn === conn && connectedToHost && !this.activeStream) {
          this.callbacks.onStatusChange('waiting', code, null);
        }
      });

      conn.on('error', () => {
        if (this.peer !== peer || connectedToHost) return;
        tryNextCandidate();
      });
    };

    this.attachCallListener(peer, code);

    peer.on('open', () => {
      if (this.peer !== peer) return;
      tryNextCandidate();
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      const errType = (err as { type?: string }).type;
      if (!connectedToHost && errType === 'peer-unavailable') {
        tryNextCandidate();
        return;
      }
      if (!connectedToHost) {
        switchToHostListener();
        return;
      }
      this.callbacks.onStatusChange('error', code, err.message || 'PeerJS VJ stream error.');
    });
  }

  private startHostListener(code: string, attempt: number) {
    const hostIds = [code, `beyond3d-vj-${code}`, `vj-${code}`];
    if (attempt >= hostIds.length) {
      this.callbacks.onStatusChange(
        'error',
        code,
        `VJ code ${code} is unavailable. Try another 4-digit code.`
      );
      return;
    }

    const hostId = hostIds[attempt];
    const peer = new Peer(hostId, PUBLIC_VJ_PEER_OPTIONS);
    this.peer = peer;

    peer.on('open', () => {
      if (this.peer !== peer) return;
      this.callbacks.onStatusChange('waiting', code, null);
    });

    peer.on('connection', (incoming) => {
      if (this.peer !== peer) return;
      if (this.conn && this.conn !== incoming) {
        try {
          this.conn.close();
        } catch {
          // ignore
        }
      }
      this.conn = incoming;
      incoming.on('open', () => {
        if (this.conn !== incoming) return;
        this.callbacks.onStatusChange('connected', code, null);
      });
      incoming.on('close', () => {
        if (this.conn === incoming) {
          this.conn = null;
          if (!this.activeStream) {
            this.callbacks.onStatusChange('waiting', code, null);
          }
        }
      });
    });

    this.attachCallListener(peer, code);

    peer.on('disconnected', () => {
      if (this.peer !== peer) return;
      try {
        peer.reconnect();
      } catch {
        // ignore
      }
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      const errType = (err as { type?: string }).type;
      if (errType === 'unavailable-id') {
        try {
          peer.destroy();
        } catch {
          // ignore
        }
        this.peer = null;
        this.startHostListener(code, attempt + 1);
        return;
      }
      this.callbacks.onStatusChange('error', code, err.message || 'PeerJS VJ signaling error.');
    });
  }

  private attachCallListener(peer: Peer, code: string) {
    peer.on('call', (incomingCall) => {
      if (this.peer !== peer) return;
      if (this.mediaCall && this.mediaCall !== incomingCall) {
        try {
          this.mediaCall.close();
        } catch {
          // ignore
        }
      }
      this.mediaCall = incomingCall;
      incomingCall.answer();
      tuneLowLatencyVideoReceiver(incomingCall);

      incomingCall.on('stream', (remoteStream) => {
        if (this.mediaCall !== incomingCall || this.peer !== peer) return;
        if (remoteStream.getVideoTracks().length === 0) return;

        tuneLowLatencyVideoReceiver(incomingCall);
        this.activeStream = remoteStream;
        this.callbacks.onStatusChange('streaming', code, null);
        this.callbacks.onVideoStream(remoteStream, code);

        for (const track of remoteStream.getVideoTracks()) {
          track.addEventListener('ended', () => {
            if (this.activeStream === remoteStream) {
              this.activeStream = null;
              this.callbacks.onVideoStream(null, code);
              this.callbacks.onStatusChange(
                this.conn?.open ? 'connected' : 'waiting',
                code,
                null
              );
            }
          });
        }
      });

      incomingCall.on('close', () => {
        if (this.mediaCall === incomingCall) {
          this.mediaCall = null;
          if (this.activeStream) {
            this.activeStream = null;
            this.callbacks.onVideoStream(null, code);
          }
          if (this.peer === peer) {
            this.callbacks.onStatusChange(
              this.conn?.open ? 'connected' : 'waiting',
              code,
              null
            );
          }
        }
      });

      incomingCall.on('error', () => {
        if (this.mediaCall === incomingCall) {
          this.mediaCall = null;
          if (this.activeStream) {
            this.activeStream = null;
            this.callbacks.onVideoStream(null, code);
          }
          if (this.peer === peer) {
            this.callbacks.onStatusChange('error', code, 'VJ video stream call interrupted.');
          }
        }
      });
    });
  }

  private cleanupConnectionsOnly() {
    if (this.probeTimerId !== null) {
      window.clearTimeout(this.probeTimerId);
      this.probeTimerId = null;
    }
    if (this.mediaCall) {
      try {
        this.mediaCall.close();
      } catch {
        // ignore
      }
      this.mediaCall = null;
    }
    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // ignore
      }
      this.conn = null;
    }
  }

  public disconnect() {
    const hadStream = Boolean(this.activeStream);
    const prevCode = this.roomCode;
    this.cleanupConnectionsOnly();
    this.activeStream = null;
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
    this.roomCode = '';
    if (hadStream) {
      this.callbacks.onVideoStream(null, prevCode);
    }
    this.callbacks.onStatusChange('idle', '', null);
  }
}
