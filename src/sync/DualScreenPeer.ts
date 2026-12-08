import Peer, { type DataConnection, type MediaConnection, type PeerOptions } from 'peerjs';
import type {
  AudioMetrics,
  AudioSourceType,
  CameraPresetId,
  ConsoleState,
  LaserGroupOverride,
  LedWallConfig,
  ProLaserModelId,
  SavedStageProject,
  VjStreamStatus,
  VoxelBlock,
} from '../types/stage';

const PEER_PREFIX = 'beyond3d-stage-v1-';
const MAX_CONNECT_ATTEMPTS = 4;
const CONNECT_ATTEMPT_TIMEOUT_MS = 9000;
const HEARTBEAT_INTERVAL_MS = 4000;
const HEARTBEAT_STALE_MS = 16000;

const PUBLIC_PEER_OPTIONS: PeerOptions = {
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
      { urls: 'stun:stun4.l.google.com:19302' },
      { urls: 'stun:global.stun.twilio.com:3478' },
    ],
    iceCandidatePoolSize: 6,
  },
};

export type DualScreenRole = 'none' | 'display' | 'controller';

export type DualConnectionStatus =
  | 'idle'
  | 'initializing'
  | 'waiting'
  | 'connecting'
  | 'connected'
  | 'error';

export type DualSyncMessage =
  | {
      type: 'SYNC_STATE';
      blocks?: VoxelBlock[];
      consoleState: ConsoleState;
      ledConfig: LedWallConfig;
    }
  | { type: 'BLOCKS_SYNC'; blocks: VoxelBlock[] }
  | { type: 'REQUEST_STATE' }
  | { type: 'CONSOLE_PATCH'; patch: Partial<ConsoleState> }
  | { type: 'CAMERA_PRESET'; preset: CameraPresetId; seq: number }
  | {
      type: 'LASER_GROUP_PATCH';
      modelId: ProLaserModelId;
      patch: Partial<LaserGroupOverride>;
    }
  | { type: 'LED_CONFIG_PATCH'; patch: Partial<LedWallConfig> }
  | {
      type: 'AUDIO_METRICS';
      metrics: AudioMetrics;
      source: AudioSourceType;
      isPlaying: boolean;
      trackName: string;
    }
  | {
      type: 'BEAT';
      hit: 'KICK' | 'SNARE';
    }
  | {
      type: 'LED_MEDIA_FILE';
      name: string;
      mimeType: string;
      data: ArrayBuffer;
    }
  | {
      type: 'LED_MEDIA_CHUNK_START';
      transferId: string;
      name: string;
      mimeType: string;
      totalBytes: number;
      totalChunks: number;
    }
  | {
      type: 'LED_MEDIA_CHUNK';
      transferId: string;
      index: number;
      data: ArrayBuffer;
    }
  | {
      type: 'LED_MEDIA_CHUNK_END';
      transferId: string;
    }
  | { type: 'LED_MEDIA_CLEAR' }
  | { type: 'VJ_STREAM_CONNECT'; code: string }
  | { type: 'VJ_STREAM_DISCONNECT' }
  | {
      type: 'VJ_STREAM_STATUS';
      status: VjStreamStatus;
      code: string;
      error: string | null;
    }
  | {
      type: 'STAGE_PROJECT_SYNC';
      project: SavedStageProject;
      sourceRole: DualScreenRole;
      autoApply?: boolean;
    }
  | {
      type: 'STAGE_PROJECT_SYNC_ACK';
      projectId: string;
      projectName: string;
    }
  | { type: 'PING'; ts: number }
  | { type: 'PONG'; ts: number };

export interface DualScreenCallbacks {
  onStatusChange: (status: DualConnectionStatus, roomCode: string, error: string | null) => void;
  onMessage: (msg: DualSyncMessage) => void;
  onPeerConnected: () => void;
  onPeerDisconnected: () => void;
  onRemoteAudioStream?: (stream: MediaStream | null) => void;
}

function generateFourDigitCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function optimizeOpusLowLatencySdp(sdp: string): string {
  try {
    const lines = sdp.split('\r\n');
    let opusPt: string | null = null;
    for (const line of lines) {
      const m = /^a=rtpmap:(\d+)\s+opus\/48000(?:\/2)?/i.exec(line);
      if (m) {
        opusPt = m[1];
        break;
      }
    }
    if (!opusPt) return sdp;

    const desiredParams: Record<string, string> = {
      minptime: '10',
      maxptime: '20',
      stereo: '1',
      'sprop-stereo': '1',
      maxaveragebitrate: '256000',
      cbr: '1',
      useinbandfec: '0',
      usedtx: '0',
    };

    const fmtpPrefix = `a=fmtp:${opusPt} `;
    let foundFmtp = false;
    const out: string[] = [];

    for (const line of lines) {
      if (line.startsWith(fmtpPrefix)) {
        foundFmtp = true;
        const existingRaw = line.slice(fmtpPrefix.length).trim();
        const paramMap = new Map<string, string>();
        if (existingRaw) {
          for (const part of existingRaw.split(';')) {
            const trimmed = part.trim();
            if (!trimmed) continue;
            const eqIdx = trimmed.indexOf('=');
            if (eqIdx > 0) {
              paramMap.set(trimmed.slice(0, eqIdx).trim(), trimmed.slice(eqIdx + 1).trim());
            }
          }
        }
        for (const [k, v] of Object.entries(desiredParams)) {
          paramMap.set(k, v);
        }
        const merged = Array.from(paramMap.entries())
          .map(([k, v]) => `${k}=${v}`)
          .join(';');
        out.push(`${fmtpPrefix}${merged}`);
      } else {
        out.push(line);
        if (!foundFmtp && line.startsWith(`a=rtpmap:${opusPt} `)) {
          const merged = Object.entries(desiredParams)
            .map(([k, v]) => `${k}=${v}`)
            .join(';');
          out.push(`${fmtpPrefix}${merged}`);
          foundFmtp = true;
        }
      }
    }

    return out.join('\r\n');
  } catch {
    return sdp;
  }
}

function tuneLowLatencyReceiver(call: MediaConnection) {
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
    // ignore unsupported receiver hints
  }
}

export class DualScreenPeerManager {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private mediaCall: MediaConnection | null = null;
  private activeOutboundStream: MediaStream | null = null;
  private role: DualScreenRole = 'none';
  private roomCode = '';
  private sessionToken = 0;
  private manualDisconnect = false;
  private connectTimeoutId: number | null = null;
  private retryTimerId: number | null = null;
  private watchdogTimerId: number | null = null;
  private lastRemoteActivityAt = 0;
  private displayRecoveryAttempts = 0;
  private envHooksBound = false;
  private callbacks: DualScreenCallbacks;

  constructor(callbacks: DualScreenCallbacks) {
    this.callbacks = callbacks;
  }

  public updateCallbacks(callbacks: DualScreenCallbacks) {
    this.callbacks = callbacks;
  }

  public getRole(): DualScreenRole {
    return this.role;
  }

  public getRoomCode(): string {
    return this.roomCode;
  }

  public isConnected(): boolean {
    return Boolean(this.conn && this.conn.open);
  }

  private handleOnlineOrVisible = () => {
    if (this.manualDisconnect || this.role === 'none') return;
    this.checkSessionHealth();
  };

  private bindEnvironmentHooks() {
    if (this.envHooksBound || typeof window === 'undefined') return;
    window.addEventListener('online', this.handleOnlineOrVisible);
    document.addEventListener('visibilitychange', this.handleOnlineOrVisible);
    this.envHooksBound = true;
  }

  private unbindEnvironmentHooks() {
    if (!this.envHooksBound || typeof window === 'undefined') return;
    window.removeEventListener('online', this.handleOnlineOrVisible);
    document.removeEventListener('visibilitychange', this.handleOnlineOrVisible);
    this.envHooksBound = false;
  }

  private startWatchdog() {
    this.stopWatchdog();
    if (typeof window === 'undefined') return;
    this.watchdogTimerId = window.setInterval(() => {
      this.checkSessionHealth();
    }, HEARTBEAT_INTERVAL_MS);
  }

  private stopWatchdog() {
    if (this.watchdogTimerId !== null) {
      window.clearInterval(this.watchdogTimerId);
      this.watchdogTimerId = null;
    }
  }

  private checkSessionHealth() {
    if (this.manualDisconnect || this.role === 'none') return;
    const token = this.sessionToken;

    if (this.conn && this.conn.open) {
      try {
        this.conn.send({ type: 'PING', ts: Date.now() } satisfies DualSyncMessage);
      } catch {
        // ignore send errors, handled below if stale
      }
      if (this.lastRemoteActivityAt > 0 && Date.now() - this.lastRemoteActivityAt > HEARTBEAT_STALE_MS) {
        try {
          this.conn.close();
        } catch {
          // ignore
        }
      }
      return;
    }

    if (this.role === 'display') {
      if (!this.peer || this.peer.destroyed) {
        if (this.retryTimerId === null && this.roomCode) {
          this.hostDisplaySession(this.roomCode, 0, true, token);
        }
      } else if (this.peer.disconnected) {
        try {
          this.peer.reconnect();
        } catch {
          this.scheduleDisplayRecovery(token);
        }
      }
    }
  }

  public startDisplayHost(attempt = 0) {
    this.disconnect();
    this.manualDisconnect = false;
    this.role = 'display';
    this.displayRecoveryAttempts = 0;
    const code = generateFourDigitCode();
    this.roomCode = code;
    const token = ++this.sessionToken;
    this.bindEnvironmentHooks();
    this.startWatchdog();
    this.callbacks.onStatusChange('initializing', code, null);
    this.hostDisplaySession(code, attempt, false, token);
  }

  private hostDisplaySession(
    code: string,
    idAttempt: number,
    preserveCode: boolean,
    token: number
  ) {
    if (this.manualDisconnect || this.role !== 'display' || token !== this.sessionToken) return;
    this.clearRetryTimer();
    this.cleanupPeerOnly();
    this.roomCode = code;

    const peer = new Peer(`${PEER_PREFIX}${code}`, PUBLIC_PEER_OPTIONS);
    this.peer = peer;

    peer.on('open', () => {
      if (this.peer !== peer || token !== this.sessionToken) return;
      this.displayRecoveryAttempts = 0;
      this.callbacks.onStatusChange('waiting', code, null);
    });

    peer.on('connection', (incoming) => {
      if (this.peer !== peer || token !== this.sessionToken) return;
      if (this.conn && this.conn !== incoming) {
        try {
          this.conn.close();
        } catch {
          // ignore
        }
      }
      this.attachConnection(incoming, code, token);
    });

    peer.on('call', (incomingCall) => {
      if (this.peer !== peer || token !== this.sessionToken) return;
      if (this.mediaCall && this.mediaCall !== incomingCall) {
        try {
          this.mediaCall.close();
        } catch {
          // ignore
        }
      }
      this.mediaCall = incomingCall;
      incomingCall.answer(undefined, {
        sdpTransform: optimizeOpusLowLatencySdp,
      });
      tuneLowLatencyReceiver(incomingCall);

      incomingCall.on('stream', (remoteStream) => {
        if (this.mediaCall !== incomingCall || token !== this.sessionToken) return;
        tuneLowLatencyReceiver(incomingCall);
        this.callbacks.onRemoteAudioStream?.(remoteStream);
      });

      incomingCall.on('close', () => {
        if (this.mediaCall === incomingCall) {
          this.mediaCall = null;
          this.callbacks.onRemoteAudioStream?.(null);
        }
      });

      incomingCall.on('error', () => {
        if (this.mediaCall === incomingCall) {
          this.mediaCall = null;
          this.callbacks.onRemoteAudioStream?.(null);
        }
      });
    });

    peer.on('disconnected', () => {
      if (this.peer !== peer || this.manualDisconnect || token !== this.sessionToken) return;
      try {
        peer.reconnect();
      } catch {
        this.scheduleDisplayRecovery(token);
      }
    });

    peer.on('close', () => {
      if (this.peer !== peer || this.manualDisconnect || token !== this.sessionToken) return;
      this.peer = null;
      this.scheduleDisplayRecovery(token);
    });

    peer.on('error', (err) => {
      if (this.peer !== peer || this.manualDisconnect || token !== this.sessionToken) return;
      const errType = (err as { type?: string }).type;

      if (errType === 'unavailable-id') {
        if (!preserveCode && idAttempt < 8) {
          const nextCode = generateFourDigitCode();
          this.hostDisplaySession(nextCode, idAttempt + 1, false, token);
          return;
        }
        if (preserveCode && idAttempt < 4) {
          this.clearRetryTimer();
          this.callbacks.onStatusChange('waiting', code, null);
          this.retryTimerId = window.setTimeout(() => {
            this.retryTimerId = null;
            this.hostDisplaySession(code, idAttempt + 1, true, token);
          }, 2200);
          return;
        }
        const fallbackCode = generateFourDigitCode();
        this.hostDisplaySession(fallbackCode, 0, false, token);
        return;
      }

      if (errType === 'browser-incompatible') {
        this.callbacks.onStatusChange(
          'error',
          code,
          err.message || 'WebRTC is not supported in this browser.'
        );
        return;
      }

      // Keep Stage Display alive and listening across transient signaling/network drops
      this.callbacks.onStatusChange('waiting', code, null);
      this.scheduleDisplayRecovery(token);
    });
  }

  private scheduleDisplayRecovery(token: number) {
    if (this.manualDisconnect || this.role !== 'display' || token !== this.sessionToken) return;
    if (this.retryTimerId !== null) return;
    const delay = Math.min(8000, 1500 * Math.pow(1.4, Math.min(5, this.displayRecoveryAttempts)));
    this.displayRecoveryAttempts += 1;
    this.retryTimerId = window.setTimeout(() => {
      this.retryTimerId = null;
      if (this.manualDisconnect || this.role !== 'display' || token !== this.sessionToken) return;
      const targetCode = this.roomCode || generateFourDigitCode();
      this.hostDisplaySession(targetCode, 0, true, token);
    }, delay);
  }

  public connectToDisplay(rawCode: string) {
    const code = rawCode.replace(/\D/g, '').slice(0, 4);
    if (code.length !== 4) {
      this.callbacks.onStatusChange('error', code, 'Enter a valid 4-digit Room Code.');
      return;
    }

    this.disconnect();
    this.manualDisconnect = false;
    this.role = 'controller';
    this.roomCode = code;
    const token = ++this.sessionToken;
    this.bindEnvironmentHooks();
    this.startWatchdog();
    this.attemptControllerConnect(code, 1, token, null);
  }

  private attemptControllerConnect(
    code: string,
    attempt: number,
    token: number,
    retryReason: string | null
  ) {
    if (this.manualDisconnect || this.role !== 'controller' || token !== this.sessionToken) return;
    this.clearRetryTimer();
    this.cleanupPeerOnly();
    this.roomCode = code;

    const statusDetail =
      attempt > 1
        ? `Retrying connection (${attempt}/${MAX_CONNECT_ATTEMPTS})${retryReason ? ` · ${retryReason}` : ''}...`
        : null;
    this.callbacks.onStatusChange('connecting', code, statusDetail);

    const peer = new Peer(PUBLIC_PEER_OPTIONS);
    this.peer = peer;
    let settled = false;

    const failOrRetryAttempt = (reason: string, isPeerUnavailable = false) => {
      if (settled || this.peer !== peer || token !== this.sessionToken || this.manualDisconnect) {
        return;
      }
      settled = true;
      this.clearConnectTimeout();

      if (attempt < MAX_CONNECT_ATTEMPTS) {
        const delayMs = isPeerUnavailable ? 1800 : 1200 + attempt * 400;
        this.cleanupPeerOnly();
        this.callbacks.onStatusChange(
          'connecting',
          code,
          `Retrying connection (${attempt + 1}/${MAX_CONNECT_ATTEMPTS})...`
        );
        this.retryTimerId = window.setTimeout(() => {
          this.retryTimerId = null;
          this.attemptControllerConnect(code, attempt + 1, token, reason);
        }, delayMs);
        return;
      }

      this.cleanupPeerOnly();
      const finalMsg = isPeerUnavailable
        ? `Could not reach Display ${code}. Confirm Stage Display is open on the other device and showing Room ${code}.`
        : `Could not reach Display ${code} (${reason}). Check both devices are online and try again.`;
      this.callbacks.onStatusChange('error', code, finalMsg);
    };

    this.connectTimeoutId = window.setTimeout(() => {
      if (!this.conn || !this.conn.open) {
        failOrRetryAttempt('Connection timed out', true);
      }
    }, CONNECT_ATTEMPT_TIMEOUT_MS);

    peer.on('open', () => {
      if (settled || this.peer !== peer || token !== this.sessionToken) return;
      let conn: DataConnection;
      try {
        conn = peer.connect(`${PEER_PREFIX}${code}`, {
          reliable: true,
        });
      } catch {
        failOrRetryAttempt('Signaling channel error');
        return;
      }

      this.attachConnection(conn, code, token, () => {
        settled = true;
      });

      conn.on('iceStateChanged', (state: RTCIceConnectionState) => {
        if (settled || this.peer !== peer || this.conn !== conn || token !== this.sessionToken) return;
        if ((state === 'failed' || state === 'closed') && !conn.open) {
          failOrRetryAttempt('WebRTC ICE negotiation failed');
        }
      });

      const pc = conn.peerConnection;
      if (pc) {
        const onIceOrConnChange = () => {
          if (settled || this.peer !== peer || this.conn !== conn || token !== this.sessionToken) return;
          if ((pc.iceConnectionState === 'failed' || pc.connectionState === 'failed') && !conn.open) {
            failOrRetryAttempt('Network traversal (NAT/STUN) failed');
          }
        };
        pc.addEventListener('iceconnectionstatechange', onIceOrConnChange);
        pc.addEventListener('connectionstatechange', onIceOrConnChange);
      }
    });

    peer.on('disconnected', () => {
      if (settled || this.peer !== peer || this.manualDisconnect || token !== this.sessionToken) return;
      try {
        peer.reconnect();
      } catch {
        failOrRetryAttempt('Signaling disconnected');
      }
    });

    peer.on('error', (err) => {
      if (settled || this.peer !== peer || this.manualDisconnect || token !== this.sessionToken) return;
      const errType = (err as { type?: string }).type;
      if (errType === 'browser-incompatible') {
        settled = true;
        this.clearConnectTimeout();
        this.cleanupPeerOnly();
        this.callbacks.onStatusChange(
          'error',
          code,
          err.message || 'WebRTC is not supported in this browser.'
        );
        return;
      }
      failOrRetryAttempt(
        errType === 'peer-unavailable' ? 'Display not found yet' : err.message || 'Signaling error',
        errType === 'peer-unavailable'
      );
    });
  }

  private attachConnection(
    conn: DataConnection,
    code: string,
    token: number,
    onOpened?: () => void
  ) {
    this.conn = conn;
    let wasOpened = false;

    conn.on('open', () => {
      if (this.conn !== conn || token !== this.sessionToken) return;
      wasOpened = true;
      this.lastRemoteActivityAt = Date.now();
      this.clearConnectTimeout();
      onOpened?.();
      this.callbacks.onStatusChange('connected', code, null);
      this.callbacks.onPeerConnected();
    });

    conn.on('data', (payload) => {
      if (this.conn !== conn || token !== this.sessionToken) return;
      this.lastRemoteActivityAt = Date.now();
      if (payload && typeof payload === 'object' && 'type' in (payload as Record<string, unknown>)) {
        const msg = payload as DualSyncMessage;
        if (msg.type === 'PING') {
          try {
            conn.send({ type: 'PONG', ts: msg.ts } satisfies DualSyncMessage);
          } catch {
            // ignore
          }
          return;
        }
        if (msg.type === 'PONG') {
          return;
        }
        this.callbacks.onMessage(msg);
      }
    });

    conn.on('close', () => {
      if (this.conn !== conn || token !== this.sessionToken) return;
      this.conn = null;
      this.callbacks.onPeerDisconnected();
      if (this.manualDisconnect) return;

      if (this.role === 'display') {
        if (this.peer && !this.peer.destroyed) {
          this.callbacks.onStatusChange('waiting', this.roomCode, null);
        } else {
          this.scheduleDisplayRecovery(token);
        }
      } else if (this.role === 'controller' && wasOpened) {
        this.attemptControllerConnect(this.roomCode, 1, token, 'Reconnecting');
      }
    });

    conn.on('error', () => {
      if (this.conn !== conn || token !== this.sessionToken) return;
      this.clearConnectTimeout();
      if (this.manualDisconnect) return;

      if (this.role === 'display') {
        this.conn = null;
        this.callbacks.onPeerDisconnected();
        this.callbacks.onStatusChange('waiting', this.roomCode, null);
      } else if (this.role === 'controller' && wasOpened) {
        this.conn = null;
        this.callbacks.onPeerDisconnected();
        this.attemptControllerConnect(this.roomCode, 1, token, 'Channel interrupted');
      }
    });
  }

  public send(msg: DualSyncMessage): boolean {
    if (!this.conn || !this.conn.open) return false;
    try {
      this.conn.send(msg);
      return true;
    } catch {
      return false;
    }
  }

  public startAudioCall(stream: MediaStream): boolean {
    if (this.role !== 'controller' || !this.peer || this.peer.destroyed || !this.roomCode) {
      return false;
    }
    if (this.mediaCall && this.mediaCall.open && this.activeOutboundStream === stream) {
      return true;
    }
    this.endAudioCall();
    try {
      const call = this.peer.call(`${PEER_PREFIX}${this.roomCode}`, stream, {
        sdpTransform: optimizeOpusLowLatencySdp,
      });
      this.mediaCall = call;
      this.activeOutboundStream = stream;

      call.on('close', () => {
        if (this.mediaCall === call) {
          this.mediaCall = null;
          this.activeOutboundStream = null;
        }
      });

      call.on('error', () => {
        if (this.mediaCall === call) {
          this.mediaCall = null;
          this.activeOutboundStream = null;
        }
      });
      return true;
    } catch {
      return false;
    }
  }

  public hasActiveAudioCall(): boolean {
    return Boolean(this.mediaCall && this.mediaCall.open);
  }

  public endAudioCall() {
    if (this.mediaCall) {
      try {
        this.mediaCall.close();
      } catch {
        // ignore
      }
      this.mediaCall = null;
    }
    this.activeOutboundStream = null;
  }

  private clearConnectTimeout() {
    if (this.connectTimeoutId !== null) {
      window.clearTimeout(this.connectTimeoutId);
      this.connectTimeoutId = null;
    }
  }

  private clearRetryTimer() {
    if (this.retryTimerId !== null) {
      window.clearTimeout(this.retryTimerId);
      this.retryTimerId = null;
    }
  }

  private cleanupPeerOnly() {
    this.clearConnectTimeout();
    this.clearRetryTimer();
    this.endAudioCall();
    if (this.role === 'display') {
      this.callbacks.onRemoteAudioStream?.(null);
    }
    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // ignore
      }
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
  }

  public disconnect() {
    this.manualDisconnect = true;
    this.sessionToken += 1;
    this.stopWatchdog();
    this.unbindEnvironmentHooks();
    this.cleanupPeerOnly();
    this.role = 'none';
    this.roomCode = '';
    this.lastRemoteActivityAt = 0;
    this.displayRecoveryAttempts = 0;
    this.callbacks.onStatusChange('idle', '', null);
  }
}
