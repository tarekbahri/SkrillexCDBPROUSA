import type { AppMode } from '../types/stage';

export const APP_AUDIO_SETTINGS_KEY = 'beyond3d_app_audio_settings_v1';

export interface AppAudioSettings {
  startupSoundEnabled: boolean;
  ambientMusicEnabled: boolean;
  ambientVolume: number;
}

export const DEFAULT_APP_AUDIO_SETTINGS: AppAudioSettings = {
  startupSoundEnabled: true,
  ambientMusicEnabled: false,
  ambientVolume: 0.35,
};

export function clampAmbientVolume(vol: number): number {
  if (!Number.isFinite(vol)) return DEFAULT_APP_AUDIO_SETTINGS.ambientVolume;
  return Number(Math.max(0, Math.min(1, vol)).toFixed(2));
}

export function loadAppAudioSettings(): AppAudioSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_APP_AUDIO_SETTINGS };
    }
    const raw = window.localStorage.getItem(APP_AUDIO_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_APP_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppAudioSettings>;
    return {
      startupSoundEnabled:
        typeof parsed.startupSoundEnabled === 'boolean'
          ? parsed.startupSoundEnabled
          : DEFAULT_APP_AUDIO_SETTINGS.startupSoundEnabled,
      ambientMusicEnabled:
        typeof parsed.ambientMusicEnabled === 'boolean'
          ? parsed.ambientMusicEnabled
          : DEFAULT_APP_AUDIO_SETTINGS.ambientMusicEnabled,
      ambientVolume:
        typeof parsed.ambientVolume === 'number'
          ? clampAmbientVolume(parsed.ambientVolume)
          : DEFAULT_APP_AUDIO_SETTINGS.ambientVolume,
    };
  } catch {
    return { ...DEFAULT_APP_AUDIO_SETTINGS };
  }
}

export function saveAppAudioSettings(settings: AppAudioSettings): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(APP_AUDIO_SETTINGS_KEY, JSON.stringify(settings));
    }
  } catch {
    // ignore storage quota errors
  }
}

export interface AmbientPlayGateInput {
  ambientEnabled: boolean;
  mode: AppMode;
  autoDjEnabled: boolean;
  trackPlaying: boolean;
  dualRole: 'none' | 'display' | 'controller';
}

/**
 * Ambient chill music only plays while designing in Builder (or FX setup if not performing),
 * and immediately fades out / pauses in Live Console, Display mode, Auto-DJ Mic Sync, or MP3 playback.
 */
export function shouldAmbientPlay(input: AmbientPlayGateInput): boolean {
  if (!input.ambientEnabled) return false;
  if (input.mode === 'console') return false;
  if (input.autoDjEnabled) return false;
  if (input.trackPlaying) return false;
  if (input.dualRole === 'display') return false;
  return input.mode === 'builder' || input.mode === 'fx_setup';
}
