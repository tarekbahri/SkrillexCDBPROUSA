import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import promoMainstageImg from '../assets/images/promo_mainstage_lasers_1796432517698.jpg';
import promoStageTrussImg from '../assets/images/promo_stage_truss_1796581198067.jpg';
import promoHardwareImg from '../assets/images/promo_hardware_dj_rig_1796579951259.jpg';
import promoLedWallsImg from '../assets/images/promo_led_video_walls_1796581198218.jpg';
import promoConsoleImg from '../assets/images/promo_console_arena_1796432519170.jpg';
import promoTimecodeImg from '../assets/images/promo_timecode_previs_1796579951656.jpg';
import promoPyroCryoImg from '../assets/images/promo_pyro_cryo_finale_1796579952652.jpg';
import promoSunsetLagoonImg from '../assets/images/promo_sunset_lagoon_1796432520181.jpg';
import {
  BGM_STATE_EVENT,
  getLastBackgroundMusicUiState,
  triggerBackgroundMusicToggle,
  type BackgroundMusicUiState,
} from '../audio/backgroundMusic';
import type { AppLanguage } from '../i18n/translations';

export const PROMO_SCENE_DURATION_MS = 6200;

export interface PromoReelFrame {
  id: string;
  index: string;
  src: string;
  motionVariant: 0 | 1 | 2 | 3;
  copy: Record<
    AppLanguage,
    {
      chapter: string;
      title: string;
      caption: string;
    }
  >;
}

export const PROMO_REEL_FRAMES: PromoReelFrame[] = [
  {
    id: 'mainstage',
    index: '01',
    src: promoMainstageImg,
    motionVariant: 0,
    copy: {
      en: {
        chapter: 'Arena Mainstage',
        title: 'Mainstage & Volumetric Lasers',
        caption: 'KVANT RGB laser fans, overhead fireworks, and crowd wristbands in real time.',
      },
      ar: {
        chapter: 'المسرح الرئيسي',
        title: 'المسرح الرئيسي والليزر الحجمي',
        caption: 'مصفوفات ليزر KVANT وألعاب نارية وأساور جمهور متزامنة في الوقت الفعلي.',
      },
      fr: {
        chapter: 'Scène Principale',
        title: 'Mainstage & Lasers Volumétriques',
        caption: 'Faisceaux KVANT RGB, pyrotechnie aérienne et bracelets public synchronisés.',
      },
      de: {
        chapter: 'Hauptbühne',
        title: 'Mainstage & Volumen-Laser',
        caption: 'KVANT-RGB-Laserfächer, Feuerwerk und synchronisierte Crowd-Armbänder.',
      },
    },
  },
  {
    id: 'truss',
    index: '02',
    src: promoStageTrussImg,
    motionVariant: 1,
    copy: {
      en: {
        chapter: 'Architecture',
        title: 'Modular Box Truss & Rigging',
        caption: 'Snap-to-grid towers, cantilevered spans, and flown line-array audio stacks.',
      },
      ar: {
        chapter: 'هندسة المسرح',
        title: 'هياكل التراس والتعليق المعيارية',
        caption: 'أبراج ذكية بالتثبيت الشبكي وجسور إضاءة وأنظمة صوت معلّقة بدقة هندسية.',
      },
      fr: {
        chapter: 'Architecture',
        title: 'Ponts Truss & Accroche Modulaire',
        caption: 'Tours aimantées sur grille, portiques et systèmes line-array suspendus.',
      },
      de: {
        chapter: 'Architektur',
        title: 'Modulare Truss & Rigging',
        caption: 'Raster-Türme, Ausleger und geflogene Line-Array-Lautsprechersysteme.',
      },
    },
  },
  {
    id: 'led-walls',
    index: '03',
    src: promoLedWallsImg,
    motionVariant: 2,
    copy: {
      en: {
        chapter: 'Visual Surfaces',
        title: 'Curved LED Video Walls',
        caption: 'Panoramic video canvases, 360° LED columns, arches, and live media mapping.',
      },
      ar: {
        chapter: 'شاشات العرض',
        title: 'شاشات LED المنحنية والبانورامية',
        caption: 'شاشات فيديو عملاقة وأعمدة LED بزاوية 360° وأقواس متزامنة مع العرض.',
      },
      fr: {
        chapter: 'Surfaces Vidéo',
        title: 'Murs LED Incurvés',
        caption: 'Écrans panoramiques, colonnes LED 360°, arches et mapping vidéo en direct.',
      },
      de: {
        chapter: 'Videowände',
        title: 'Gebogene LED-Videowände',
        caption: 'Panoramawände, 360°-LED-Säulen, Bögen und Live-Video-Mapping.',
      },
    },
  },
  {
    id: 'console',
    index: '04',
    src: promoConsoleImg,
    motionVariant: 3,
    copy: {
      en: {
        chapter: 'Live Direction',
        title: 'FOH Lighting & Laser Console',
        caption: 'Cue triggers, strobe overrides, blackout macros, and dual-screen sync.',
      },
      ar: {
        chapter: 'التحكم المباشر',
        title: 'منصّة الإضاءة والليزر المباشرة',
        caption: 'أزرار مشاهد فورية وستروب وإطفاء شامل ومزامنة مع شاشة ثانية.',
      },
      fr: {
        chapter: 'Régie Live',
        title: 'Console Lumière & Laser FOH',
        caption: 'Déclencheurs de cues, stroboscopes, blackout et synchronisation double écran.',
      },
      de: {
        chapter: 'Live-Regie',
        title: 'FOH Licht- & Laserkonsole',
        caption: 'Cue-Trigger, Strobe-Overrides, Blackout-Makros und Dual-Screen-Sync.',
      },
    },
  },
  {
    id: 'pyro-cryo',
    index: '05',
    src: promoPyroCryoImg,
    motionVariant: 0,
    copy: {
      en: {
        chapter: 'Show Finale',
        title: 'Pyro, CO2 Cryo & Fireworks',
        caption: 'Flame projectors, CO2 jets, spark fountains, and stadium aerial shells.',
      },
      ar: {
        chapter: 'ختام العرض',
        title: 'المؤثرات النارية والدخان البارد',
        caption: 'قاذفات لهب ونفاثات CO2 وشرارات وألعاب نارية متفجّرة على الإيقاع.',
      },
      fr: {
        chapter: 'Final Spectacle',
        title: 'Pyro, Cryo CO2 & Feux d’Artifice',
        caption: 'Lance-flammes, jets CO2, fontaines d’étincelles et salves aériennes.',
      },
      de: {
        chapter: 'Show-Finale',
        title: 'Pyro, CO2-Cryo & Feuerwerk',
        caption: 'Flammenprojektoren, CO2-Jets, Funkenfontänen und Höhenfeuerwerk.',
      },
    },
  },
  {
    id: 'sunset-lagoon',
    index: '06',
    src: promoSunsetLagoonImg,
    motionVariant: 1,
    copy: {
      en: {
        chapter: 'Open-Air Venues',
        title: 'Sunset Lagoon Festival Stage',
        caption: 'Switch skies from twilight glow to midnight haze across 10 venue floors.',
      },
      ar: {
        chapter: 'الساحات المفتوحة',
        title: 'مسرح المهرجان عند الغروب',
        caption: 'بدّل الأجواء من الغروب الذهبي إلى ليل المهرجانات عبر 10 أرضيات جاهزة.',
      },
      fr: {
        chapter: 'Plein Air',
        title: 'Scène Festival Coucher de Soleil',
        caption: 'Passez du crépuscule à la nuit profonde sur 10 sols de salles et festivals.',
      },
      de: {
        chapter: 'Open-Air-Arenen',
        title: 'Sunset Lagoon Festivalbühne',
        caption: 'Wechsle Himmel von Dämmerung bis Mitternacht auf 10 Venue-Böden.',
      },
    },
  },
  {
    id: 'dj-hardware',
    index: '07',
    src: promoHardwareImg,
    motionVariant: 2,
    copy: {
      en: {
        chapter: 'Touring Hardware',
        title: 'Photorealistic DJ & Booth Rigs',
        caption: 'Detailed CDJ decks, rotary mixers, sub stacks, and LED front booths.',
      },
      ar: {
        chapter: 'المعدات الاحترافية',
        title: 'أجهزة DJ ومقصورات واقعية',
        caption: 'أجهزة CDJ وميكسرات ومضخّمات صوت ومقصورات LED أمامية بتفاصيل دقيقة.',
      },
      fr: {
        chapter: 'Matériel Scénique',
        title: 'Régies DJ & Booths Photoréalistes',
        caption: 'Platines CDJ détaillées, mixeurs, subwoofers et façades LED.',
      },
      de: {
        chapter: 'Touring-Hardware',
        title: 'Fotorealistische DJ- & Booth-Rigs',
        caption: 'Detaillierte CDJ-Decks, Mixer, Subwoofer-Stacks und LED-Booths.',
      },
    },
  },
  {
    id: 'timecode',
    index: '08',
    src: promoTimecodeImg,
    motionVariant: 3,
    copy: {
      en: {
        chapter: 'Sequencing',
        title: 'Beat-Synced Timecode Timeline',
        caption: 'Program multi-track lighting, camera sweeps, and 4K WebM exports.',
      },
      ar: {
        chapter: 'الجدول الزمني',
        title: 'تايم كود متزامن مع الإيقاع',
        caption: 'برمج مسارات الإضاءة وحركة الكاميرا وصدّر عروضك بدقة 4K WebM.',
      },
      fr: {
        chapter: 'Séquençage',
        title: 'Timeline Timecode Synchronisée',
        caption: 'Programmez pistes lumière, mouvements caméra et exports 4K WebM.',
      },
      de: {
        chapter: 'Sequenzierung',
        title: 'Taktgenaue Timecode-Timeline',
        caption: 'Programmiere Lichtspuren, Kamerafahrten und 4K-WebM-Exporte.',
      },
    },
  },
];

const REEL_UI_COPY: Record<
  AppLanguage,
  {
    watchFilm: string;
    pauseReel: string;
    playReel: string;
    soundOn: string;
    soundOff: string;
    soundStart: string;
    filmstripKicker: string;
    filmstripTitle: string;
    filmstripHint: string;
    closeTheater: string;
    prevScene: string;
    nextScene: string;
    startBuilding: string;
    of: string;
  }
> = {
  en: {
    watchFilm: 'Watch full reel',
    pauseReel: 'Pause showreel',
    playReel: 'Play showreel',
    soundOn: 'Sound on',
    soundOff: 'Muted',
    soundStart: 'Play song',
    filmstripKicker: 'Live promo gallery',
    filmstripTitle: 'Every Angle of the Show in Motion',
    filmstripHint: 'Hover to pause · Click any frame for fullscreen reel',
    closeTheater: 'Close fullscreen reel',
    prevScene: 'Previous scene',
    nextScene: 'Next scene',
    startBuilding: 'Create Account & Build',
    of: 'of',
  },
  ar: {
    watchFilm: 'عرض الفيلم كاملاً',
    pauseReel: 'إيقاف العرض مؤقتاً',
    playReel: 'تشغيل العرض',
    soundOn: 'الصوت يعمل',
    soundOff: 'مكتوم',
    soundStart: 'تشغيل الأغنية',
    filmstripKicker: 'معرض الفيديو الدعائي',
    filmstripTitle: 'كل زاوية من العرض في حركة مستمرة',
    filmstripHint: 'مرّر للإيقاف المؤقت · اضغط أي لقطة للعرض بملء الشاشة',
    closeTheater: 'إغلاق العرض الكامل',
    prevScene: 'المشهد السابق',
    nextScene: 'المشهد التالي',
    startBuilding: 'أنشئ حساباً وابدأ التصميم',
    of: 'من',
  },
  fr: {
    watchFilm: 'Voir le film complet',
    pauseReel: 'Mettre en pause',
    playReel: 'Lancer le reel',
    soundOn: 'Son actif',
    soundOff: 'Muet',
    soundStart: 'Lancer le son',
    filmstripKicker: 'Galerie promotionnelle',
    filmstripTitle: 'Chaque angle du spectacle en mouvement',
    filmstripHint: 'Survolez pour mettre en pause · Cliquez pour le plein écran',
    closeTheater: 'Fermer le plein écran',
    prevScene: 'Scène précédente',
    nextScene: 'Scène suivante',
    startBuilding: 'Créer un compte',
    of: 'sur',
  },
  de: {
    watchFilm: 'Kompletten Reel ansehen',
    pauseReel: 'Showreel pausieren',
    playReel: 'Showreel abspielen',
    soundOn: 'Ton an',
    soundOff: 'Stumm',
    soundStart: 'Musik starten',
    filmstripKicker: 'Promo-Galerie',
    filmstripTitle: 'Jede Perspektive der Show in Bewegung',
    filmstripHint: 'Hover zum Pausieren · Klick für Vollbild-Showreel',
    closeTheater: 'Vollbild schließen',
    prevScene: 'Vorherige Szene',
    nextScene: 'Nächste Szene',
    startBuilding: 'Konto erstellen & starten',
    of: 'von',
  },
};

export function useLandingBgmState(): BackgroundMusicUiState {
  const [state, setState] = useState<BackgroundMusicUiState>(() =>
    getLastBackgroundMusicUiState()
  );

  useEffect(() => {
    const onState = (event: Event) => {
      const detail = (event as CustomEvent<BackgroundMusicUiState>).detail;
      if (detail === 'idle' || detail === 'playing' || detail === 'muted') {
        setState(detail);
      }
    };
    window.addEventListener(BGM_STATE_EVENT, onState);
    setState(getLastBackgroundMusicUiState());
    return () => window.removeEventListener(BGM_STATE_EVENT, onState);
  }, []);

  return state;
}

interface HeroShowreelBackdropProps {
  activeIndex: number;
  isPaused: boolean;
  accentHex: string;
  brokenImages: Record<string, boolean>;
  onImageError: (key: string) => void;
}

export const HeroShowreelBackdrop: React.FC<HeroShowreelBackdropProps> = ({
  activeIndex,
  isPaused,
  accentHex,
  brokenImages,
  onImageError,
}) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#04070e]"
    >
      {PROMO_REEL_FRAMES.slice(0, 6).map((frame, idx) => {
        const key = `backdrop-${frame.id}`;
        const isActive = idx === activeIndex;
        if (brokenImages[key]) {
          return isActive ? (
            <div
              key={key}
              className="absolute inset-0"
              style={{
                background: `radial-gradient(ellipse 80% 60% at 30% 35%, ${accentHex}33, #04070e 72%)`,
              }}
            />
          ) : null;
        }
        return (
          <div
            key={key}
            className={`absolute inset-0 transition-opacity duration-1000 ease-out ${
              isActive ? 'opacity-35' : 'opacity-0'
            }`}
          >
            <img
              key={isActive ? `${frame.id}-active-${activeIndex}` : frame.id}
              src={frame.src}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => onImageError(key)}
              className={`w-full h-full object-cover ${
                isActive ? `cdbpro-kb-active cdbpro-kb-${frame.motionVariant}` : 'scale-105'
              } ${isPaused ? 'cdbpro-kb-paused' : ''}`}
            />
          </div>
        );
      })}

      {/* Subtle volumetric stage light sweep */}
      <div
        className={`cdbpro-light-sweep absolute -top-1/2 -left-1/4 w-[48%] h-[210%] ${
          isPaused ? 'cdbpro-kb-paused' : ''
        }`}
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${accentHex}24 50%, transparent 100%)`,
        }}
      />

      {/* Measured multi-directional cinema scrim for crisp foreground reel separation & WCAG AA+ copy contrast */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 68% 58% at 28% 42%, ${accentHex}16 0%, transparent 65%)`,
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#04070e]/88 via-[#04070e]/66 to-[#04070e]/78" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#04070e] via-[#04070e]/24 to-[#04070e]/68" />
    </div>
  );
};

interface HeroReelDirectorBarProps {
  language: AppLanguage;
  activeIndex: number;
  sceneCycleKey: number;
  isPaused: boolean;
  accentHex: string;
  bgmState: BackgroundMusicUiState;
  onSelectScene: (index: number) => void;
  onTogglePause: () => void;
  onOpenFullscreen: () => void;
}

export const HeroReelDirectorBar: React.FC<HeroReelDirectorBarProps> = ({
  language,
  activeIndex,
  sceneCycleKey,
  isPaused,
  accentHex,
  bgmState,
  onSelectScene,
  onTogglePause,
  onOpenFullscreen,
}) => {
  const ui = REEL_UI_COPY[language] ?? REEL_UI_COPY.en;
  const heroFrames = PROMO_REEL_FRAMES.slice(0, 6);
  const current = heroFrames[activeIndex] ?? heroFrames[0];
  const currentCopy = current.copy[language] ?? current.copy.en;
  const isPlayingAudio = bgmState === 'playing';

  return (
    <div
      data-testid="hero-reel-director-bar"
      className="w-full rounded-xl border border-white/15 bg-[#060a14]/82 backdrop-blur-md px-4 py-3 sm:px-5 sm:py-3.5 space-y-2.5"
    >
      {/* Top Row: Current animated promo scene info + interactive controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span
              dir="ltr"
              className="inline-block [unicode-bidi:isolate] font-mono-tabular font-semibold"
              style={{ color: accentHex }}
            >
              {`${current.index} / 0${heroFrames.length}`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{currentCopy.chapter}</span>
          </div>
          <p className="font-display text-sm sm:text-base font-bold text-white truncate">
            {currentCopy.title}
          </p>
          <p className="text-xs text-slate-300/90 line-clamp-1">{currentCopy.caption}</p>
        </div>

        {/* Functional Cinema Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={isPaused ? ui.playReel : ui.pauseReel}
            title={isPaused ? ui.playReel : ui.pauseReel}
            className="w-9 h-9 rounded-lg border border-white/15 bg-white/8 hover:bg-white/15 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            {isPaused ? (
              <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            data-bgm-control="true"
            data-testid="hero-sound-toggle"
            onClick={() => triggerBackgroundMusicToggle()}
            aria-pressed={isPlayingAudio}
            aria-label={isPlayingAudio ? ui.soundOn : bgmState === 'muted' ? ui.soundOff : ui.soundStart}
            className={`h-9 px-3 rounded-lg border text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isPlayingAudio
                ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                : 'border-white/15 bg-white/8 text-slate-200 hover:bg-white/15'
            }`}
          >
            {isPlayingAudio ? (
              <span aria-hidden="true" className="flex items-end gap-[2px] h-3">
                <span className="w-[2px] h-full rounded-full origin-bottom bg-emerald-300 cdbpro-eq-bar cdbpro-eq-bar-1" />
                <span className="w-[2px] h-full rounded-full origin-bottom bg-emerald-300 cdbpro-eq-bar cdbpro-eq-bar-2" />
                <span className="w-[2px] h-full rounded-full origin-bottom bg-emerald-300 cdbpro-eq-bar cdbpro-eq-bar-3" />
              </span>
            ) : bgmState === 'muted' ? (
              <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
            )}
            <span>
              {isPlayingAudio ? ui.soundOn : bgmState === 'muted' ? ui.soundOff : ui.soundStart}
            </span>
          </button>

          <button
            type="button"
            data-testid="open-fullscreen-reel-btn"
            onClick={onOpenFullscreen}
            className="h-9 px-3 rounded-lg border border-white/20 bg-white/10 hover:bg-white/18 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{ui.watchFilm}</span>
          </button>
        </div>
      </div>

      {/* Interactive 6-Chapter Video Timeline Scrubber */}
      <div
        dir="ltr"
        role="group"
        aria-label="Promo reel chapters"
        className="grid grid-cols-6 gap-2"
      >
        {heroFrames.map((frame, idx) => {
          const isCurrent = idx === activeIndex;
          const isCompleted = idx < activeIndex;
          const frameCopy = frame.copy[language] ?? frame.copy.en;
          return (
            <button
              key={frame.id}
              type="button"
              onClick={() => onSelectScene(idx)}
              aria-pressed={isCurrent}
              aria-label={`${frame.index}. ${frameCopy.title}`}
              title={`${frame.index}. ${frameCopy.title}`}
              className="group py-2 flex flex-col gap-1.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded"
            >
              <span className="relative block w-full h-1 rounded-full bg-white/20 overflow-hidden">
                {isCompleted ? (
                  <span
                    className="absolute inset-0 rounded-full"
                    style={{ backgroundColor: accentHex }}
                  />
                ) : isCurrent ? (
                  <span
                    key={`${frame.id}-${sceneCycleKey}`}
                    className={`absolute inset-0 rounded-full cdbpro-reel-progress-fill ${
                      isPaused ? 'cdbpro-reel-progress-paused' : ''
                    }`}
                    style={{ backgroundColor: accentHex }}
                  />
                ) : null}
              </span>
              <span
                className={`font-mono-tabular text-[11px] leading-none transition-colors ${
                  isCurrent
                    ? 'text-white font-semibold'
                    : 'text-slate-400 group-hover:text-slate-200'
                }`}
              >
                {frame.index}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface ContinuousFilmstripSectionProps {
  language: AppLanguage;
  isLight: boolean;
  accentHex: string;
  panelHex: string;
  borderColor: string;
  subtleBorder: string;
  brokenImages: Record<string, boolean>;
  onImageError: (key: string) => void;
  onOpenFrame: (index: number) => void;
}

export const ContinuousFilmstripSection: React.FC<ContinuousFilmstripSectionProps> = ({
  language,
  isLight,
  accentHex,
  panelHex,
  borderColor,
  subtleBorder,
  brokenImages,
  onImageError,
  onOpenFrame,
}) => {
  const ui = REEL_UI_COPY[language] ?? REEL_UI_COPY.en;
  const headingText = isLight ? 'text-slate-950' : 'text-white';
  const mutedText = isLight ? 'text-slate-600' : 'text-slate-400';
  const doubledFrames = [...PROMO_REEL_FRAMES, ...PROMO_REEL_FRAMES];

  return (
    <section
      id="gallery"
      className="border-t py-14 sm:py-18 overflow-hidden"
      style={{ borderColor: subtleBorder }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold" style={{ color: accentHex }}>
            {ui.filmstripKicker}
          </p>
          <h2
            className={`font-display text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance] ${headingText}`}
          >
            {ui.filmstripTitle}
          </h2>
        </div>
        <p className={`text-xs ${mutedText}`}>{ui.filmstripHint}</p>
      </div>

      {/* Infinite gliding horizontal reel (dir="ltr" guarantees smooth marquee in RTL too) */}
      <div dir="ltr" className="cdbpro-filmstrip relative w-full overflow-hidden">
        <div className="cdbpro-filmstrip-track gap-4 sm:gap-5 px-2">
          {doubledFrames.map((frame, loopIdx) => {
            const realIndex = loopIdx % PROMO_REEL_FRAMES.length;
            const key = `strip-${frame.id}`;
            const frameCopy = frame.copy[language] ?? frame.copy.en;
            const isDuplicate = loopIdx >= PROMO_REEL_FRAMES.length;
            return (
              <button
                key={`${frame.id}-${loopIdx}`}
                type="button"
                tabIndex={isDuplicate ? -1 : 0}
                aria-hidden={isDuplicate ? true : undefined}
                onClick={() => onOpenFrame(realIndex)}
                className="group relative w-[290px] sm:w-[390px] lg:w-[440px] aspect-[16/9] rounded-xl overflow-hidden border shrink-0 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ borderColor, backgroundColor: panelHex }}
              >
                {brokenImages[key] ? (
                  <div
                    className="w-full h-full flex items-center justify-center p-5"
                    style={{
                      background: `linear-gradient(135deg, ${panelHex}, ${accentHex}26)`,
                    }}
                  >
                    <span className="font-display text-sm font-bold text-white">
                      {frameCopy.title}
                    </span>
                  </div>
                ) : (
                  <img
                    src={frame.src}
                    alt={isDuplicate ? '' : frameCopy.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => onImageError(key)}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/22 to-transparent"
                />
                <div
                  dir={language === 'ar' ? 'rtl' : 'ltr'}
                  className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                      <span
                        dir="ltr"
                        className="font-mono-tabular font-semibold"
                        style={{ color: accentHex }}
                      >
                        {frame.index}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{frameCopy.chapter}</span>
                    </div>
                    <p className="font-display text-sm sm:text-base font-bold text-white truncate mt-0.5">
                      {frameCopy.title}
                    </p>
                  </div>
                  <span className="w-8 h-8 rounded-lg bg-black/55 border border-white/20 text-white flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity shrink-0">
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

interface FullscreenPromoTheaterProps {
  open: boolean;
  initialIndex: number;
  language: AppLanguage;
  accentHex: string;
  accentFgHex: string;
  bgmState: BackgroundMusicUiState;
  onClose: () => void;
  onStartBuilding: () => void;
}

export const FullscreenPromoTheater: React.FC<FullscreenPromoTheaterProps> = ({
  open,
  initialIndex,
  language,
  accentHex,
  accentFgHex,
  bgmState,
  onClose,
  onStartBuilding,
}) => {
  const ui = REEL_UI_COPY[language] ?? REEL_UI_COPY.en;
  const [index, setIndex] = useState(initialIndex);
  const [cycleKey, setCycleKey] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!open) return;
    setIndex(initialIndex);
    setCycleKey((k) => k + 1);
    setPaused(false);
  }, [open, initialIndex]);

  useEffect(() => {
    if (!open || paused) return undefined;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % PROMO_REEL_FRAMES.length);
      setCycleKey((k) => k + 1);
    }, PROMO_SCENE_DURATION_MS);
    return () => window.clearInterval(id);
  }, [open, paused]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setIndex((prev) => (prev + 1) % PROMO_REEL_FRAMES.length);
        setCycleKey((k) => k + 1);
      } else if (e.key === 'ArrowLeft') {
        setIndex((prev) => (prev - 1 + PROMO_REEL_FRAMES.length) % PROMO_REEL_FRAMES.length);
        setCycleKey((k) => k + 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const current = PROMO_REEL_FRAMES[index] ?? PROMO_REEL_FRAMES[0];
  const currentCopy = current.copy[language] ?? current.copy.en;
  const isPlayingAudio = bgmState === 'playing';

  const jumpTo = (next: number) => {
    setIndex((next + PROMO_REEL_FRAMES.length) % PROMO_REEL_FRAMES.length);
    setCycleKey((k) => k + 1);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="CDBPRO Promotional Showreel"
      data-testid="fullscreen-promo-theater"
      className="fixed inset-0 z-40 bg-black flex flex-col justify-between overflow-hidden"
    >
      {/* Full-viewport animated cinema frame */}
      <div className="absolute inset-0 overflow-hidden">
        {PROMO_REEL_FRAMES.map((frame, idx) => {
          const isActive = idx === index;
          return (
            <div
              key={frame.id}
              className={`absolute inset-0 transition-opacity duration-900 ease-out ${
                isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <img
                key={isActive ? `theater-${frame.id}-${cycleKey}` : frame.id}
                src={frame.src}
                alt={frame.copy[language]?.title ?? frame.copy.en.title}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover ${
                  isActive ? `cdbpro-kb-active cdbpro-kb-${frame.motionVariant}` : 'scale-105'
                } ${paused ? 'cdbpro-kb-paused' : ''}`}
              />
            </div>
          );
        })}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/18 to-black/72"
        />
      </div>

      {/* Top Cinema Letterbox Header */}
      <div className="relative z-10 px-5 sm:px-8 pt-5 pb-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span dir="ltr" className="font-display text-lg sm:text-xl font-bold tracking-wider text-white">
            CDB<span style={{ color: accentHex }}>PRO</span>
          </span>
          <span aria-hidden="true" className="text-slate-500">
            ·
          </span>
          <span dir="ltr" className="font-mono-tabular text-xs text-slate-300">
            {current.index} {ui.of} 0{PROMO_REEL_FRAMES.length}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            data-bgm-control="true"
            onClick={() => triggerBackgroundMusicToggle()}
            aria-pressed={isPlayingAudio}
            className={`h-10 px-3.5 rounded-lg border text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              isPlayingAudio
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
                : 'border-white/20 bg-black/50 text-slate-100 hover:bg-white/15'
            }`}
          >
            {isPlayingAudio ? (
              <Volume2 className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {isPlayingAudio ? ui.soundOn : bgmState === 'muted' ? ui.soundOff : ui.soundStart}
            </span>
          </button>

          <button
            type="button"
            onClick={onStartBuilding}
            className="hidden sm:inline-flex h-10 px-4 rounded-lg font-display text-xs font-bold tracking-wide items-center justify-center whitespace-nowrap cursor-pointer transition-opacity hover:opacity-90"
            style={{ backgroundColor: accentHex, color: accentFgHex }}
          >
            {ui.startBuilding}
          </button>

          <button
            type="button"
            data-testid="close-fullscreen-reel-btn"
            onClick={onClose}
            aria-label={ui.closeTheater}
            className="w-10 h-10 rounded-lg border border-white/25 bg-black/55 hover:bg-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom Editorial Caption + Timeline Scrubber */}
      <div className="relative z-10 px-5 sm:px-8 pb-6 sm:pb-8 pt-4 space-y-5 max-w-6xl w-full mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs sm:text-sm font-semibold" style={{ color: accentHex }}>
              {currentCopy.chapter}
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-white tracking-tight [text-wrap:balance]">
              {currentCopy.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed">
              {currentCopy.caption}
            </p>
          </div>

          <div dir="ltr" className="flex items-center gap-2 shrink-0 pr-12 sm:pr-0">
            <button
              type="button"
              onClick={() => jumpTo(index - 1)}
              aria-label={ui.prevScene}
              className="w-10 h-10 rounded-lg border border-white/25 bg-black/55 hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? ui.playReel : ui.pauseReel}
              className="w-10 h-10 rounded-lg border border-white/25 bg-black/55 hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
            >
              {paused ? (
                <Play className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Pause className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => jumpTo(index + 1)}
              aria-label={ui.nextScene}
              className="w-10 h-10 rounded-lg border border-white/25 bg-black/55 hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 8-chapter interactive scrubber bar */}
        <div dir="ltr" className="grid grid-cols-8 gap-2 pr-14 sm:pr-0">
          {PROMO_REEL_FRAMES.map((frame, idx) => {
            const isCurrent = idx === index;
            const isCompleted = idx < index;
            return (
              <button
                key={frame.id}
                type="button"
                onClick={() => jumpTo(idx)}
                aria-label={`${frame.index}. ${frame.copy[language]?.title ?? frame.copy.en.title}`}
                className="py-2 cursor-pointer group"
              >
                <span className="relative block w-full h-1.5 rounded-full bg-white/20 overflow-hidden">
                  {isCompleted ? (
                    <span
                      className="absolute inset-0 rounded-full"
                      style={{ backgroundColor: accentHex }}
                    />
                  ) : isCurrent ? (
                    <span
                      key={`tbar-${frame.id}-${cycleKey}`}
                      className={`absolute inset-0 rounded-full cdbpro-reel-progress-fill ${
                        paused ? 'cdbpro-reel-progress-paused' : ''
                      }`}
                      style={{ backgroundColor: accentHex }}
                    />
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
