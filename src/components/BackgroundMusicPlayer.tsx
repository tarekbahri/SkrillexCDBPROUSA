import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  BACKGROUND_MUSIC_SRC,
  BACKGROUND_MUSIC_VOLUME,
  BGM_TOGGLE_EVENT,
  BGM_UNLOCK_EVENT,
  classifyPlayError,
  dispatchBackgroundMusicState,
  isAudioEffectivelyMuted,
  loadBgmMutedPreference,
  resolveBackgroundMusicUiState,
  saveBgmMutedPreference,
  shouldAttemptInitialAutoplay,
  shouldAutoStartBackgroundMusic,
} from '../audio/backgroundMusic';
import { useI18n } from '../i18n/I18nContext';
import type { AppLanguage } from '../i18n/translations';
import { getAppTheme, type AppThemeId } from '../theme/appTheme';

interface BackgroundMusicPlayerProps {
  appTheme: AppThemeId;
  /** When false (e.g., after signing in), immediately stops, resets, and hides both audio and button. */
  active: boolean;
}

const BGM_LABELS: Record<
  AppLanguage,
  {
    play: string;
    mute: string;
    unmute: string;
    missingTitle: string;
  }
> = {
  en: {
    play: 'Play background music',
    mute: 'Mute background music',
    unmute: 'Unmute background music',
    missingTitle: 'Add song/milytary.mp3 to public/ folder to enable background music',
  },
  ar: {
    play: 'تشغيل موسيقى الخلفية',
    mute: 'كتم موسيقى الخلفية',
    unmute: 'إلغاء كتم موسيقى الخلفية',
    missingTitle: 'أضف ملف song/milytary.mp3 داخل مجلد public لتشغيل موسيقى الخلفية',
  },
  fr: {
    play: 'Lancer la musique de fond',
    mute: 'Couper la musique de fond',
    unmute: 'Réactiver la musique de fond',
    missingTitle: 'Ajoutez song/milytary.mp3 dans le dossier public pour activer la musique',
  },
  de: {
    play: 'Hintergrundmusik abspielen',
    mute: 'Hintergrundmusik stummschalten',
    unmute: 'Hintergrundmusik aktivieren',
    missingTitle: 'Füge song/milytary.mp3 in den Ordner public ein, um Musik zu aktivieren',
  },
};

export const BackgroundMusicPlayer: React.FC<BackgroundMusicPlayerProps> = ({
  appTheme,
  active,
}) => {
  const { language } = useI18n();
  const labels = BGM_LABELS[language] ?? BGM_LABELS.en;
  const isLight = getAppTheme(appTheme).isLight;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const [isMuted, setIsMuted] = useState<boolean>(() => loadBgmMutedPreference());
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [sourceUnavailable, setSourceUnavailable] = useState<boolean>(false);

  const activeRef = useRef<boolean>(active);
  const isMutedRef = useRef<boolean>(isMuted);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const autoplayBlockedRef = useRef<boolean>(false);
  const inFlightPlayRef = useRef<boolean>(false);

  useEffect(() => {
    activeRef.current = active;
    if (active) {
      autoplayBlockedRef.current = false;
      return;
    }
    isPlayingRef.current = false;
    setIsPlaying(false);
    dispatchBackgroundMusicState(isMutedRef.current ? 'muted' : 'idle');
  }, [active]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const attemptStartPlayback = useCallback((reason: 'autoplay' | 'user') => {
    const audio = audioRef.current;
    if (!audio || !activeRef.current || isMutedRef.current) return;

    if (!audio.paused && !audio.muted) {
      autoplayBlockedRef.current = false;
      isPlayingRef.current = true;
      setSourceUnavailable(false);
      setIsPlaying(true);
      return;
    }

    if (reason === 'autoplay' && (autoplayBlockedRef.current || inFlightPlayRef.current)) {
      return;
    }

    audio.volume = BACKGROUND_MUSIC_VOLUME;
    audio.muted = false;
    audio.loop = true;

    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        inFlightPlayRef.current = true;
        playPromise
          .then(() => {
            inFlightPlayRef.current = false;
            if (!activeRef.current) {
              audio.pause();
              return;
            }
            autoplayBlockedRef.current = false;
            const isNowActive = !audio.paused && !isAudioEffectivelyMuted(audio);
            isPlayingRef.current = isNowActive;
            setSourceUnavailable(false);
            setIsPlaying(isNowActive);
          })
          .catch((err: unknown) => {
            inFlightPlayRef.current = false;
            const kind = classifyPlayError(err);
            if (kind === 'aborted' && !audio.paused) {
              return;
            }
            if (kind === 'blocked') {
              autoplayBlockedRef.current = true;
            } else if (kind === 'unsupported') {
              setSourceUnavailable(true);
            }
            isPlayingRef.current = false;
            setIsPlaying(false);
          });
      }
    } catch (err: unknown) {
      inFlightPlayRef.current = false;
      const kind = classifyPlayError(err);
      if (kind === 'blocked') {
        autoplayBlockedRef.current = true;
      } else if (kind === 'unsupported') {
        setSourceUnavailable(true);
      }
      isPlayingRef.current = false;
      setIsPlaying(false);
    }
  }, []);

  // Configure initial volume (0.4), loop, mute state, sync native media events,
  // and attempt immediate autoplay whenever active on the landing page.
  useEffect(() => {
    if (!active) return undefined;
    const audio = audioRef.current;
    if (!audio) return undefined;

    audio.volume = BACKGROUND_MUSIC_VOLUME;
    audio.muted = isMutedRef.current;
    audio.loop = true;

    const handlePlay = () => {
      if (!activeRef.current) {
        audio.pause();
        return;
      }
      autoplayBlockedRef.current = false;
      setSourceUnavailable(false);
      isPlayingRef.current = true;
      setIsPlaying(true);
    };
    const handlePause = () => {
      isPlayingRef.current = false;
      setIsPlaying(false);
    };
    const handleVolumeChange = () => {
      if (!activeRef.current) return;
      const effMuted = isAudioEffectivelyMuted({
        muted: audio.muted,
        volume: audio.volume,
      });
      if (effMuted !== isMutedRef.current) {
        isMutedRef.current = effMuted;
        setIsMuted(effMuted);
      }
    };
    const handleCanPlay = () => {
      setSourceUnavailable(false);
      if (
        activeRef.current &&
        shouldAttemptInitialAutoplay({
          isMuted: isMutedRef.current,
          isPlaying: isPlayingRef.current,
          autoplayBlocked: autoplayBlockedRef.current,
          inFlight: inFlightPlayRef.current,
        })
      ) {
        attemptStartPlayback('autoplay');
      }
    };
    const handleError = () => {
      isPlayingRef.current = false;
      setIsPlaying(false);
      setSourceUnavailable(true);
    };

    audio.addEventListener('play', handlePlay);
    audio.addEventListener('playing', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('volumechange', handleVolumeChange);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('error', handleError);

    if (
      activeRef.current &&
      shouldAttemptInitialAutoplay({
        isMuted: isMutedRef.current,
        isPlaying: !audio.paused,
        autoplayBlocked: autoplayBlockedRef.current,
        inFlight: inFlightPlayRef.current,
      })
    ) {
      attemptStartPlayback('autoplay');
    } else if (activeRef.current && !audio.paused && !isMutedRef.current) {
      handlePlay();
    }

    return () => {
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('playing', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('volumechange', handleVolumeChange);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('error', handleError);
      audio.muted = true;
      audio.volume = 0;
      audio.pause();
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore seek errors on unmounted element
      }
    };
  }, [active, attemptStartPlayback]);

  const handleToggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !activeRef.current) return;

    if (isPlayingRef.current && !isMutedRef.current) {
      isMutedRef.current = true;
      isPlayingRef.current = false;
      setIsMuted(true);
      setIsPlaying(false);
      saveBgmMutedPreference(true);
      audio.muted = true;
      audio.pause();
      return;
    }

    isMutedRef.current = false;
    autoplayBlockedRef.current = false;
    setIsMuted(false);
    saveBgmMutedPreference(false);
    audio.muted = false;
    audio.volume = BACKGROUND_MUSIC_VOLUME;
    audio.loop = true;

    if (audio.error) {
      audio.load();
    }
    attemptStartPlayback('user');
  }, [attemptStartPlayback]);

  // First user interaction unlock listeners (only active while on landing page)
  useEffect(() => {
    if (!active) return undefined;

    const handleFirstGesture = (event: Event) => {
      const target = event.target as HTMLElement | null;
      const insideToggle = Boolean(
        target &&
          (buttonRef.current?.contains(target) ||
            target.closest?.('[data-bgm-control="true"]') ||
            target.closest?.('[data-bgm-suppress-unlock="true"]'))
      );
      if (
        !shouldAutoStartBackgroundMusic({
          isMuted: isMutedRef.current,
          isPlaying: isPlayingRef.current,
          isTargetInsideToggle: insideToggle,
        })
      ) {
        return;
      }
      attemptStartPlayback('user');
    };

    const handleUnlockEvent = () => {
      if (
        !shouldAutoStartBackgroundMusic({
          isMuted: isMutedRef.current,
          isPlaying: isPlayingRef.current,
          isTargetInsideToggle: false,
        })
      ) {
        return;
      }
      attemptStartPlayback('user');
    };

    const handleToggleEvent = () => {
      handleToggle();
    };

    window.addEventListener('pointerdown', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchend', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('click', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener(BGM_UNLOCK_EVENT, handleUnlockEvent);
    window.addEventListener(BGM_TOGGLE_EVENT, handleToggleEvent);

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture, { capture: true });
      window.removeEventListener('touchstart', handleFirstGesture, { capture: true });
      window.removeEventListener('touchend', handleFirstGesture, { capture: true });
      window.removeEventListener('click', handleFirstGesture, { capture: true });
      window.removeEventListener('keydown', handleFirstGesture, { capture: true });
      window.removeEventListener(BGM_UNLOCK_EVENT, handleUnlockEvent);
      window.removeEventListener(BGM_TOGGLE_EVENT, handleToggleEvent);
    };
  }, [active, attemptStartPlayback, handleToggle]);

  const uiState = resolveBackgroundMusicUiState({ isMuted, isPlaying });

  // Publish live audio state so landing promo controls stay synced
  useEffect(() => {
    dispatchBackgroundMusicState(active ? uiState : isMuted ? 'muted' : 'idle');
  }, [active, uiState, isMuted]);

  if (!active) return null;

  const isActivePlaying = uiState === 'playing';
  const ariaLabel = isActivePlaying
    ? labels.mute
    : uiState === 'muted'
    ? labels.unmute
    : labels.play;
  const titleText = sourceUnavailable ? `${ariaLabel} — ${labels.missingTitle}` : ariaLabel;

  const stateClasses = isActivePlaying
    ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-300/60 shadow-[0_6px_22px_rgba(0,0,0,0.38),0_0_0_1px_rgba(16,185,129,0.45)]'
    : uiState === 'muted'
    ? isLight
      ? 'bg-white/92 text-slate-500 hover:text-emerald-700 border-slate-900/20 hover:border-emerald-600/50 shadow-[0_6px_20px_rgba(0,0,0,0.18)]'
      : 'bg-[#0a0f18]/88 text-slate-300 hover:text-emerald-300 border-white/20 hover:border-emerald-500/50 shadow-[0_6px_20px_rgba(0,0,0,0.34)]'
    : isLight
    ? 'bg-emerald-50/95 hover:bg-emerald-100 text-emerald-700 border-emerald-600/70 shadow-[0_6px_20px_rgba(0,0,0,0.18)]'
    : 'bg-emerald-950/85 hover:bg-emerald-900/90 text-emerald-400 border-emerald-500/80 shadow-[0_6px_22px_rgba(0,0,0,0.36)]';

  return (
    <>
      <audio
        ref={audioRef}
        src={BACKGROUND_MUSIC_SRC}
        autoPlay={!isMuted && active}
        loop
        preload="auto"
        playsInline
        aria-hidden="true"
        data-testid="bgm-audio"
      />

      {active && (
        <button
          ref={buttonRef}
          type="button"
          onClick={handleToggle}
          data-testid="bgm-toggle-btn"
          data-bgm-control="true"
          data-state={uiState}
          aria-label={ariaLabel}
          aria-pressed={isActivePlaying}
          title={titleText}
          className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom,0px))] right-[max(1rem,env(safe-area-inset-right,0px))] z-50 w-11 h-11 rounded-full border backdrop-blur-md flex items-center justify-center transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-emerald-400 focus-visible:outline-offset-2 cursor-pointer ${stateClasses}`}
        >
          {isActivePlaying ? (
            <span
              aria-hidden="true"
              className="flex items-center justify-center gap-[2.5px]"
            >
              <svg
                viewBox="1 3 11 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3 h-4.5 shrink-0"
              >
                <path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" />
              </svg>
              <span className="flex items-end gap-[2px] h-3.5">
                <span className="w-[2.5px] h-full rounded-full origin-bottom bg-current cdbpro-eq-bar cdbpro-eq-bar-1" />
                <span className="w-[2.5px] h-full rounded-full origin-bottom bg-current cdbpro-eq-bar cdbpro-eq-bar-2" />
                <span className="w-[2.5px] h-full rounded-full origin-bottom bg-current cdbpro-eq-bar cdbpro-eq-bar-3" />
              </span>
            </span>
          ) : uiState === 'muted' ? (
            <VolumeX className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
          ) : (
            <Volume2 className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
          )}
        </button>
      )}
    </>
  );
};
