export const BACKGROUND_MUSIC_SRC = '/song/milytary.mp3';
export const BACKGROUND_MUSIC_VOLUME = 0.4;
export const BGM_MUTED_STORAGE_KEY = 'cdbpro_bgm_muted_v1';
export const BGM_UNLOCK_EVENT = 'cdbpro:bgm-unlock';
export const BGM_TOGGLE_EVENT = 'cdbpro:bgm-toggle';
export const BGM_STATE_EVENT = 'cdbpro:bgm-state';

export type BackgroundMusicUiState = 'idle' | 'playing' | 'muted';
export type PlayErrorKind = 'blocked' | 'unsupported' | 'aborted' | 'other';

let lastPublishedUiState: BackgroundMusicUiState = 'idle';

export interface AutoStartCheckInput {
  isMuted: boolean;
  isPlaying: boolean;
  isTargetInsideToggle: boolean;
}

export interface InitialAutoplayCheckInput {
  isMuted: boolean;
  isPlaying: boolean;
  autoplayBlocked: boolean;
  inFlight: boolean;
}

export function shouldShowLandingMusic(input: {
  loading: boolean;
  hasSession: boolean;
}): boolean {
  return !input.loading && !input.hasSession;
}

export function clampBackgroundVolume(value: number): number {
  if (!Number.isFinite(value)) return BACKGROUND_MUSIC_VOLUME;
  return Number(Math.max(0, Math.min(1, value)).toFixed(2));
}

export function classifyPlayError(err: unknown): PlayErrorKind {
  const name =
    typeof err === 'object' && err !== null && 'name' in err
      ? String((err as { name?: unknown }).name ?? '')
      : '';
  if (name === 'NotAllowedError') return 'blocked';
  if (name === 'NotSupportedError') return 'unsupported';
  if (name === 'AbortError') return 'aborted';
  return 'other';
}

export function shouldAttemptInitialAutoplay(input: InitialAutoplayCheckInput): boolean {
  if (input.isMuted) return false;
  if (input.isPlaying) return false;
  if (input.autoplayBlocked) return false;
  if (input.inFlight) return false;
  return true;
}

export function shouldAutoStartBackgroundMusic(input: AutoStartCheckInput): boolean {
  if (input.isMuted) return false;
  if (input.isPlaying) return false;
  if (input.isTargetInsideToggle) return false;
  return true;
}

export function isAudioEffectivelyMuted(input: { muted: boolean; volume: number }): boolean {
  return input.muted || input.volume <= 0;
}

export function resolveBackgroundMusicUiState(input: {
  isMuted: boolean;
  isPlaying: boolean;
}): BackgroundMusicUiState {
  if (input.isMuted) return 'muted';
  if (input.isPlaying) return 'playing';
  return 'idle';
}

export function loadBgmMutedPreference(storage?: Pick<Storage, 'getItem'> | null): boolean {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return false;
    return store.getItem(BGM_MUTED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveBgmMutedPreference(
  muted: boolean,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return;
    store.setItem(BGM_MUTED_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore storage quota or restricted iframe errors
  }
}

export function getLastBackgroundMusicUiState(): BackgroundMusicUiState {
  return lastPublishedUiState;
}

export function dispatchBackgroundMusicState(state: BackgroundMusicUiState): void {
  lastPublishedUiState = state;
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<BackgroundMusicUiState>(BGM_STATE_EVENT, { detail: state }));
}

export function triggerBackgroundMusicToggle(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(BGM_TOGGLE_EVENT));
}

/**
 * Dispatches an in-gesture signal asking the BackgroundMusicPlayer
 * to begin playing if the user has not muted background audio.
 */
export function triggerBackgroundMusicUnlock(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(BGM_UNLOCK_EVENT));
}
