import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Camera,
  Check,
  Copy,
  Download,
  Eye,
  Flame,
  Layers,
  Lightbulb,
  Lock,
  Magnet,
  Monitor,
  Pause,
  Play,
  Plus,
  Power,
  Redo2,
  Repeat,
  RotateCcw,
  Scissors,
  Sliders,
  Sparkles,
  Square,
  Table2,
  Trash2,
  Undo2,
  Unlock,
  Upload,
  Users,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { AppLanguage } from '../i18n/translations';
import {
  GOBO_PATTERNS,
  LASER_COLOR_BANKS,
  LED_COLOR_BANKS,
  LIGHT_COLOR_BANKS,
  WRISTBAND_MODES,
  type BeamLightColorBankId,
  type CameraPresetId,
  type ConsoleState,
  type DmxGroupId,
  type GoboPatternId,
  type LaserColorBankId,
  type LaserPattern,
  type LedWallColorBankId,
  type MovementPreset,
  type VoxelBlock,
  type WristbandModeId,
} from '../types/stage';
import { FADE_TIME_OPTIONS } from '../utils/builderProTools';
import {
  FX_QUICK_PRESETS,
  TIMELINE_TRACKS,
  buildPresetFestivalIntroShow,
  createDefaultClipForTrack,
  createFxPresetClip,
  extractShowTimelineComponents,
  formatMusicalBeatTime,
  formatSmpteTimecode,
  formatTimecode,
  generateSyntheticWaveformBars,
  getBeatGridMarks,
  isTrackActiveInShow,
  isTrackLockedInShow,
  parseTimecodeShowJson,
  resolveEffectiveConsolePatchForCue,
  snapTimeToBeat,
  sortTimelineCues,
  splitTimelineCueAtPlayhead,
  type FxQuickPresetId,
  type ShowTimelineComponentSummary,
  type TimecodeDisplayFormat,
  type TimecodeShow,
  type TimelineCue,
  type TimelineMarker,
  type TimelineTrackId,
} from '../utils/timecodeEngine';
import { triggerBlobDownload } from '../utils/showRecorder';

export interface TimelinePreviewTriggers {
  triggerFireworks?: boolean;
  triggerStreamers?: boolean;
  triggerHeavyDrop?: boolean;
}

interface TimecodeTimelineModalProps {
  open: boolean;
  show: TimecodeShow;
  blocks: VoxelBlock[];
  consoleState: ConsoleState;
  ledUseMedia: boolean;
  playheadSec: number;
  isPlaying: boolean;
  loopEnabled: boolean;
  syncWithTrack: boolean;
  hasAudioTrack: boolean;
  trackName: string;
  waveformBars: number[] | null;
  onClose: () => void;
  onChangeShow: (next: TimecodeShow) => void;
  onPlayPause: () => void;
  onStop: () => void;
  onSeek: (sec: number) => void;
  onToggleLoop: () => void;
  onToggleSyncWithTrack: () => void;
  onFireCueNow: (cue: TimelineCue) => void;
  onPreviewPatch?: (
    patch: Partial<ConsoleState>,
    ledUseMedia?: boolean,
    triggers?: TimelinePreviewTriggers
  ) => void;
  onQuickPlacePyro?: () => void;
}

const LASER_PATTERNS: Array<{ id: LaserPattern; label: string }> = [
  { id: 'fan', label: 'Flat Fan' },
  { id: 'x_beams', label: 'X-Beams' },
  { id: 'tunnel', label: '3D Tunnel' },
  { id: 'liquid_sky', label: 'Liquid Sky' },
  { id: 'grid_3d', label: '3D Grid' },
  { id: 'parallel_curtain', label: 'BeamBar Wall' },
  { id: 'ivl_curtain', label: 'IVL Curtain' },
  { id: 'cone', label: 'Cones' },
  { id: 'logo_text', label: 'Logo / Text' },
  { id: 'double_helix', label: 'Double Helix' },
  { id: 'prism_starburst', label: 'Prism Star' },
  { id: 'sine_wave_sheet', label: 'Sine Wave' },
  { id: 'sky_pillars', label: 'Sky Pillars' },
  { id: 'cross_matrix', label: 'Cross-Matrix' },
  { id: 'kaleidoscope', label: 'Kaleidoscope' },
  { id: 'single_beam', label: 'Laser Gun' },
];

const MOVEMENT_PRESETS: Array<{ id: MovementPreset; label: string }> = [
  { id: 'sweep', label: 'Sweep' },
  { id: 'circle', label: 'Circle' },
  { id: 'tilt_wave', label: 'Tilt Wave' },
  { id: 'strobe_blast', label: 'Blast' },
  { id: 'center_focus', label: 'Center' },
];

const CAMERA_OPTIONS: Array<{ id: CameraPresetId; label: string }> = [
  { id: 'front', label: 'FOH Front' },
  { id: 'crowd', label: 'Angle' },
  { id: 'rail', label: 'Rail POV' },
  { id: 'top', label: 'Top' },
  { id: 'dj', label: 'Stage DJ' },
];

const LASER_SWATCH_IDS: LaserColorBankId[] = [
  'toxic_green',
  'crimson_red',
  'royal_blue',
  'cyber_cyan',
  'uv_purple',
  'gold',
  'white',
  'rainbow',
];

const LIGHT_SWATCH_IDS: BeamLightColorBankId[] = [
  'pure_white',
  'warm_tungsten',
  'ice_blue',
  'deep_red',
  'electric_purple',
  'amber',
  'cyan',
  'color_chase',
];

const LED_SWATCH_IDS: LedWallColorBankId[] = [
  'original',
  'cyber_cyan',
  'crimson_red',
  'toxic_green',
  'electric_purple',
  'pure_white',
  'gold',
  'rgb_spectrum',
];

function getTrackTitle(
  comp: { label: string; labelFr: string; labelDe: string; labelAr: string },
  lang: AppLanguage
): string {
  if (lang === 'ar') return comp.labelAr;
  if (lang === 'fr') return comp.labelFr;
  if (lang === 'de') return comp.labelDe;
  return comp.label;
}

function TrackIcon({ trackId, className = 'w-3.5 h-3.5' }: { trackId: TimelineTrackId; className?: string }) {
  switch (trackId) {
    case 'lasers':
      return <Zap className={className} />;
    case 'lighting':
      return <Lightbulb className={className} />;
    case 'led':
      return <Monitor className={className} />;
    case 'fx':
      return <Flame className={className} />;
    case 'crowd':
      return <Users className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'master':
    default:
      return <Sliders className={className} />;
  }
}

const ZOOM_STEPS = [1, 1.5, 2, 3, 4] as const;

const GROUND_PYRO_TYPES = new Set<string>([
  'flame_jet',
  'flame_cannon',
  'cryo_jet',
  'aurora_cryo_gantry',
  'co2_cryo_bazooka',
  'spark_fountain',
  'plasma_spark_wheel',
]);

function getUiCopy(lang: AppLanguage) {
  if (lang === 'ar') {
    return {
      title: 'مونتاج العرض (Timecode)',
      play: 'تشغيل',
      pause: 'إيقاف مؤقت',
      loop: 'تكرار',
      demo: 'عرض جاهز',
      captureLive: 'التقاط الكونسول',
      inShowComponents: 'مكونات العرض:',
      quickFxLabel: 'FX بضغطة واحدة:',
      splitBtn: 'قص',
      allTracksTab: 'المسارات',
      cueSheetTab: 'جدول الكيوز',
      inspectorTab: 'خصائص المقطع',
      selectHint: 'اختر مقطعًا من المسار أو اضغط على أي مؤثر سريع بالأعلى لإضافته وتجربته مباشرة على المسرح.',
      autoPreview: 'معاينة مباشرة',
      previewBtn: 'تجربة على المسرح',
      duplicateBtn: 'نسخ عند المؤشر',
      deleteBtn: 'حذف',
      doneBack: 'العودة للمسارات',
      clipName: 'اسم المقطع',
      startTime: 'البداية',
      clipDur: 'المدة',
      fadeTime: 'التدرّج (Fade)',
      inShowBadge: 'موجود بالمسرح',
      emptyTrackHint: 'اضغط + أو اسحب هنا',
      footerHint: 'Space تشغيل · S قص · M علامة · Ctrl+Z تراجع · اسحب المقاطع أو حوافها.',
      showDuration: 'المدة',
      clearAll: 'مسح الكل',
      beatGrid: 'شبكة الإيقاع',
      waveform: 'موجة الصوت',
      noFixturesPlaced: 'جاهز للبرمجة',
      testFxLive: '🔥 تشغيل الـ FX الآن على المسرح',
      placePyroRigBtn: 'إضافة فوهات النار و Cryo للمسرح (ضغطة واحدة)',
      placePyroShort: 'إضافة أجهزة نار للمسرح',
      noPyroRigWarn: 'المسرح الحالي لا يحتوي بعد على فوهات نار أو Cryo أرضية — أضفها بضغطة واحدة لترى اللهب يشتعل!',
      fxRigReady: 'فوهات النار و Cryo جاهزة على المسرح',
      fxInspectorTitle: 'مؤثرات النار والـ Cryo والألعاب النارية',
      fxHazeLabel: 'كثافة الضباب (Haze)',
      undoBtn: 'تراجع',
      redoBtn: 'إعادة',
      addMarkerBtn: 'علامة',
      trackLockedBanner: 'هذا المسار مقفل — افتح القفل من رأس المسار لتعديل أو تحريك المقاطع.',
      goBtn: 'GO',
      emptyCueSheet: 'لا توجد مقاطع مبرمجة بعد. أضف مكونات أو اضغط "عرض جاهز".',
      colTime: 'التوقيت',
      colTrack: 'المسار',
      colName: 'الكيو',
      colDur: 'المدة',
      colFade: 'تدرّج',
      colActions: 'تشغيل',
      clockModeHint: 'انقر للتبديل بين SMPTE و Beats و Seconds',
      fxBtn: {
        fireworks: '🎆 ألعاب نارية',
        flames: '🔥 نافورات نار',
        flameCannon: '🌋 مدفع النار',
        cryo: '❄️ غاز Cryo',
        sparks: '✨ شرار بارد',
        streamers: '🎉 كونفيتي / شرائط',
        waterfall: '🌟 شلال ناري',
        smoke: '💨 دخان كثيف',
      },
    };
  }
  if (lang === 'fr') {
    return {
      title: 'TIMECODE STUDIO PRO',
      play: 'LIRE',
      pause: 'PAUSE',
      loop: 'Boucle',
      demo: 'Démo',
      captureLive: 'Capturer',
      inShowComponents: 'Composants :',
      quickFxLabel: 'FX en 1 clic :',
      splitBtn: 'Couper',
      allTracksTab: 'Pistes',
      cueSheetTab: 'Feuille Cues',
      inspectorTab: 'Réglages Clip',
      selectHint: 'Sélectionnez un clip, glissez-le sur la piste, ou cliquez sur un bouton FX ci-dessus pour l’ajouter et le déclencher sur scène.',
      autoPreview: 'Aperçu 3D auto',
      previewBtn: 'Tester sur scène',
      duplicateBtn: 'Dupliquer ici',
      deleteBtn: 'Supprimer',
      doneBack: 'Retour Pistes',
      clipName: 'Nom du clip',
      startTime: 'Début',
      clipDur: 'Durée',
      fadeTime: 'Fondu (Fade)',
      inShowBadge: 'Sur scène',
      emptyTrackHint: 'Cliquer + pour ajouter',
      footerHint: 'Espace Lecture · S Couper · M Marqueur · Ctrl+Z Annuler · Glissez clips & bords.',
      showDuration: 'Durée',
      clearAll: 'Tout effacer',
      beatGrid: 'Grille BPM',
      waveform: 'Forme MP3',
      noFixturesPlaced: 'Prêt à programmer',
      testFxLive: '🔥 Déclencher ce FX sur scène',
      placePyroRigBtn: 'Placer Jets de Feu & Cryo sur Scène (1 Clic)',
      placePyroShort: '+ Rig Feu/Cryo',
      noPyroRigWarn: 'Aucune buse feu/cryo sur cette scène — ajoutez-les en 1 clic pour voir les flammes en 3D !',
      fxRigReady: 'Équipements Pyro/Cryo actifs sur scène',
      fxInspectorTitle: 'Flammes, Pyro, Cryo & Fumée',
      fxHazeLabel: 'Densité Brume (Haze)',
      undoBtn: 'Annuler',
      redoBtn: 'Rétablir',
      addMarkerBtn: 'Marqueur',
      trackLockedBanner: 'Piste verrouillée — déverrouillez-la pour modifier ce clip.',
      goBtn: 'GO',
      emptyCueSheet: 'Aucun cue programmé pour le moment.',
      colTime: 'Temps',
      colTrack: 'Piste',
      colName: 'Cue',
      colDur: 'Durée',
      colFade: 'Fondu',
      colActions: 'Action',
      clockModeHint: 'Cliquer pour changer SMPTE / Beats / Secondes',
      fxBtn: {
        fireworks: '🎆 Feux Artifice',
        flames: '🔥 Jets Flammes',
        flameCannon: '🌋 Canon Flamme',
        cryo: '❄️ Jet CO2 Cryo',
        sparks: '✨ Étincelles',
        streamers: '🎉 Confettis',
        waterfall: '🌟 Cascade Pyro',
        smoke: '💨 Méga Fumée',
      },
    };
  }
  if (lang === 'de') {
    return {
      title: 'TIMECODE STUDIO PRO',
      play: 'PLAY',
      pause: 'PAUSE',
      loop: 'Loop',
      demo: 'Demo',
      captureLive: 'Konsole erfassen',
      inShowComponents: 'Komponenten:',
      quickFxLabel: '1-Klick FX:',
      splitBtn: 'Teilen',
      allTracksTab: 'Spuren',
      cueSheetTab: 'Cue-Liste',
      inspectorTab: 'Clip-Parameter',
      selectHint: 'Clip wählen, verschieben, zuschneiden oder oben direkt einen 1-Klick-FX auf der Bühne testen.',
      autoPreview: 'Live-Vorschau',
      previewBtn: 'Auf Bühne testen',
      duplicateBtn: 'Hier duplizieren',
      deleteBtn: 'Löschen',
      doneBack: 'Zurück zu Spuren',
      clipName: 'Clip-Name',
      startTime: 'Start',
      clipDur: 'Dauer',
      fadeTime: 'Überblendung',
      inShowBadge: 'Auf Bühne',
      emptyTrackHint: '+ Tippen',
      footerHint: 'Space Play · S Teilen · M Marker · Ctrl+Z Undo · Clips & Ränder ziehen.',
      showDuration: 'Dauer',
      clearAll: 'Alle löschen',
      beatGrid: 'Beat-Raster',
      waveform: 'MP3-Welle',
      noFixturesPlaced: 'Programmierbar',
      testFxLive: '🔥 FX jetzt auf Bühne zünden',
      placePyroRigBtn: 'Feuer- & Cryo-Rig auf Bühne setzen (1 Klick)',
      placePyroShort: '+ Feuer-Rig',
      noPyroRigWarn: 'Noch keine Feuer-/Cryo-Düsen auf der Bühne — mit 1 Klick platzieren!',
      fxRigReady: 'Bühnen-FX-Geräte einsatzbereit',
      fxInspectorTitle: 'Pyro, Flammen, Cryo & Nebel',
      fxHazeLabel: 'Haze-Dichte',
      undoBtn: 'Rückgängig',
      redoBtn: 'Wiederholen',
      addMarkerBtn: 'Marker',
      trackLockedBanner: 'Spur gesperrt — zum Bearbeiten erst entsperren.',
      goBtn: 'GO',
      emptyCueSheet: 'Noch keine Cues programmiert.',
      colTime: 'Zeit',
      colTrack: 'Spur',
      colName: 'Cue',
      colDur: 'Dauer',
      colFade: 'Fade',
      colActions: 'Aktion',
      clockModeHint: 'Klicken für SMPTE / Beats / Sekunden',
      fxBtn: {
        fireworks: '🎆 Feuerwerk',
        flames: '🔥 Flammenjets',
        flameCannon: '🌋 Feuerkanone',
        cryo: '❄️ CO2-Cryo',
        sparks: '✨ Kaltfunken',
        streamers: '🎉 Konfetti',
        waterfall: '🌟 Wasserfall',
        smoke: '💨 Mega-Nebel',
      },
    };
  }
  return {
    title: 'TIMECODE STUDIO PRO',
    play: 'PLAY',
    pause: 'PAUSE',
    loop: 'Loop',
    demo: 'Demo Intro',
    captureLive: 'Capture',
    inShowComponents: 'Components:',
    quickFxLabel: '1-Tap FX:',
    splitBtn: 'Split',
    allTracksTab: 'Tracks',
    cueSheetTab: 'Cue Sheet',
    inspectorTab: 'Clip Editor',
    selectHint: 'Select any clip to drag/trim, or tap any 1-Tap FX button above to drop & blast fire, cryo, or fireworks on stage.',
    autoPreview: 'Auto 3D Preview',
    previewBtn: 'Preview on Stage',
    duplicateBtn: 'Duplicate Here',
    deleteBtn: 'Delete',
    doneBack: 'Back to Tracks',
    clipName: 'Clip Label',
    startTime: 'Start',
    clipDur: 'Duration',
    fadeTime: 'Fade',
    inShowBadge: 'On Stage',
    emptyTrackHint: 'Tap + to add',
    footerHint: 'Space Play · S Split · M Marker · Ctrl+Z Undo · Drag clips or trim edges.',
    showDuration: 'Dur',
    clearAll: 'Clear All',
    beatGrid: 'Beat Grid',
    waveform: 'MP3 Waveform',
    noFixturesPlaced: 'Ready to cue',
    testFxLive: '🔥 Test FX Live on Stage',
    placePyroRigBtn: 'Add Fire & Cryo Rig to Stage (1-Click)',
    placePyroShort: '+ Fire Rig',
    noPyroRigWarn: 'No ground flame or cryo fixtures are placed on this stage yet — add a front-stage rig in 1 click!',
    fxRigReady: 'Stage Pyro & Cryo fixtures active',
    fxInspectorTitle: 'Pyro, Flames, Cryo & Smoke FX',
    fxHazeLabel: 'Haze Density',
    undoBtn: 'Undo',
    redoBtn: 'Redo',
    addMarkerBtn: 'Marker',
    trackLockedBanner: 'Track is locked — unlock the track header to edit or move this clip.',
    goBtn: 'GO',
    emptyCueSheet: 'No cues programmed yet. Add component clips or load the Demo Intro.',
    colTime: 'Timecode',
    colTrack: 'Track',
    colName: 'Cue Name',
    colDur: 'Dur',
    colFade: 'Fade',
    colActions: 'Go',
    clockModeHint: 'Click to cycle SMPTE 30fps / Musical Beats / Seconds',
    fxBtn: {
      fireworks: '🎆 Fireworks',
      flames: '🔥 Flame Jets',
      flameCannon: '🌋 Flame Cannon',
      cryo: '❄️ CO2 Cryo',
      sparks: '✨ Cold Sparks',
      streamers: '🎉 Confetti',
      waterfall: '🌟 Waterfall',
      smoke: '💨 Mega Smoke',
    },
  };
}

export const TimecodeTimelineModal: React.FC<TimecodeTimelineModalProps> = ({
  open,
  show,
  blocks,
  consoleState,
  ledUseMedia,
  playheadSec,
  isPlaying,
  loopEnabled,
  syncWithTrack,
  hasAudioTrack,
  trackName,
  waveformBars,
  onClose,
  onChangeShow,
  onPlayPause,
  onStop,
  onSeek,
  onToggleLoop,
  onToggleSyncWithTrack,
  onFireCueNow,
  onPreviewPatch,
  onQuickPlacePyro,
}) => {
  const { language } = useI18n();
  const ui = getUiCopy(language);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [timelineZoom, setTimelineZoom] = useState<number>(1);
  const [timeFormat, setTimeFormat] = useState<TimecodeDisplayFormat>('smpte');
  const [viewMode, setViewMode] = useState<'tracks' | 'cuesheet'>('tracks');
  const [selectedCueId, setSelectedCueId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<'tracks' | 'cuesheet' | 'inspector'>('tracks');
  const [autoPreview, setAutoPreview] = useState(true);
  const [importError, setImportError] = useState<string | null>(null);
  const [undoCount, setUndoCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);
  const importRef = useRef<HTMLInputElement | null>(null);
  const tracksAreaRef = useRef<HTMLDivElement | null>(null);
  const didDragClipRef = useRef(false);
  const undoStackRef = useRef<TimecodeShow[]>([]);
  const redoStackRef = useRef<TimecodeShow[]>([]);
  const showRef = useRef(show);
  showRef.current = show;
  const selectedCueIdRef = useRef(selectedCueId);
  selectedCueIdRef.current = selectedCueId;
  const playheadRef = useRef(playheadSec);
  playheadRef.current = playheadSec;

  const commitShow = (nextShow: TimecodeShow, recordHistory = true) => {
    if (recordHistory) {
      undoStackRef.current = [...undoStackRef.current.slice(-29), showRef.current];
      redoStackRef.current = [];
      setUndoCount(undoStackRef.current.length);
      setRedoCount(0);
    }
    onChangeShow(nextShow);
  };

  const handleUndo = () => {
    const prev = undoStackRef.current.pop();
    if (!prev) return;
    redoStackRef.current = [...redoStackRef.current.slice(-29), showRef.current];
    setUndoCount(undoStackRef.current.length);
    setRedoCount(redoStackRef.current.length);
    onChangeShow(prev);
  };

  const handleRedo = () => {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current = [...undoStackRef.current.slice(-29), showRef.current];
    setUndoCount(undoStackRef.current.length);
    setRedoCount(redoStackRef.current.length);
    onChangeShow(next);
  };

  const components = useMemo(() => extractShowTimelineComponents(blocks), [blocks]);
  const groundPyroCount = useMemo(
    () => blocks.filter((b) => GROUND_PYRO_TYPES.has(b.type)).length,
    [blocks]
  );

  // Sort tracks so components placed on stage appear first, followed by Master & Camera, then empty optional tracks
  const orderedComponents = useMemo(() => {
    const withCues = new Set(show.cues.map((c) => c.track));
    return [...components].sort((a, b) => {
      const aPlaced = a.blockCount > 0 ? 0 : a.alwaysAvailable ? 1 : withCues.has(a.trackId) ? 2 : 3;
      const bPlaced = b.blockCount > 0 ? 0 : b.alwaysAvailable ? 1 : withCues.has(b.trackId) ? 2 : 3;
      if (aPlaced !== bPlaced) return aPlaced - bPlaced;
      return 0;
    });
  }, [components, show.cues]);

  const bars = useMemo(() => {
    if (waveformBars && waveformBars.length >= 16) return waveformBars;
    return generateSyntheticWaveformBars(140, show.bpm, show.durationSec);
  }, [waveformBars, show.bpm, show.durationSec]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      const curShow = showRef.current;
      const curDur = Math.max(8, curShow.durationSec);

      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        onPlayPause();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onSeek(Math.max(0, Math.round((playheadRef.current - (e.shiftKey ? 1 : 0.25)) * 100) / 100));
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        onSeek(Math.min(curDur, Math.round((playheadRef.current + (e.shiftKey ? 1 : 0.25)) * 100) / 100));
        return;
      }
      if (!mod && e.key.toLowerCase() === 's') {
        const sel = curShow.cues.find((c) => c.id === selectedCueIdRef.current);
        if (!sel || isTrackLockedInShow(curShow, sel.track)) return;
        const split = splitTimelineCueAtPlayhead(sel, playheadRef.current);
        if (!split) return;
        e.preventDefault();
        const [left, right] = split;
        commitShow({
          ...curShow,
          cues: sortTimelineCues([...curShow.cues.filter((c) => c.id !== sel.id), left, right]),
        });
        setSelectedCueId(right.id);
        return;
      }
      if (!mod && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        const markers = curShow.markers ?? [];
        const palette = ['#22d3ee', '#f59e0b', '#fb7185', '#a855f7', '#34d399'];
        const t = Math.max(0, Math.min(curDur, Math.round(playheadRef.current * 100) / 100));
        const filtered = markers.filter((m) => Math.abs(m.timeSec - t) > 0.15);
        const nextMarker: TimelineMarker = {
          id: `mk-${Date.now().toString(36)}`,
          timeSec: t,
          label: `CUE ${markers.length + 1}`,
          color: palette[markers.length % palette.length],
        };
        commitShow({
          ...curShow,
          markers: [...filtered, nextMarker].sort((a, b) => a.timeSec - b.timeSec),
        });
        return;
      }
      if (!mod && (e.key === 'Delete' || e.key === 'Backspace')) {
        const sel = curShow.cues.find((c) => c.id === selectedCueIdRef.current);
        if (!sel || isTrackLockedInShow(curShow, sel.track)) return;
        e.preventDefault();
        commitShow({
          ...curShow,
          cues: curShow.cues.filter((c) => c.id !== sel.id),
        });
        setSelectedCueId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!open) return null;

  const duration = Math.max(8, show.durationSec);
  const playheadPct = Math.max(0, Math.min(100, (playheadSec / duration) * 100));
  const beatGrid = getBeatGridMarks(duration, show.bpm, timelineZoom);

  const formatClock = (sec: number): string => {
    if (timeFormat === 'smpte') return formatSmpteTimecode(sec, 30);
    if (timeFormat === 'beats') return formatMusicalBeatTime(sec, show.bpm);
    return formatTimecode(sec);
  };

  const cycleTimeFormat = () => {
    setTimeFormat((prev) => (prev === 'smpte' ? 'beats' : prev === 'beats' ? 'seconds' : 'smpte'));
  };

  const timeFormatTag = timeFormat === 'smpte' ? 'SMPTE 30fps' : timeFormat === 'beats' ? 'BAR.BEAT' : 'SEC';

  const selectedCue = show.cues.find((c) => c.id === selectedCueId) ?? null;
  const selectedTrackLocked = selectedCue ? isTrackLockedInShow(show, selectedCue.track) : false;

  const selectedEffectivePatch: Partial<ConsoleState> = selectedCue
    ? resolveEffectiveConsolePatchForCue(selectedCue)
    : {};

  const getSnappedPlayhead = () =>
    snapEnabled
      ? Math.min(duration, snapTimeToBeat(playheadSec, show.bpm, 2))
      : Math.round(playheadSec * 100) / 100;

  const toggleTrackFlag = (key: 'mutedTracks' | 'soloTracks' | 'lockedTracks', trackId: TimelineTrackId) => {
    const existing = show[key] ?? [];
    const next = existing.includes(trackId)
      ? existing.filter((t) => t !== trackId)
      : [...existing, trackId];
    commitShow({ ...show, [key]: next });
  };

  const handleAddMarker = () => {
    const markers = show.markers ?? [];
    const palette = ['#22d3ee', '#f59e0b', '#fb7185', '#a855f7', '#34d399'];
    const t = getSnappedPlayhead();
    const filtered = markers.filter((m) => Math.abs(m.timeSec - t) > 0.15);
    const nextMarker: TimelineMarker = {
      id: `mk-${Date.now().toString(36)}`,
      timeSec: t,
      label: `CUE ${markers.length + 1}`,
      color: palette[markers.length % palette.length],
    };
    commitShow({
      ...show,
      markers: [...filtered, nextMarker].sort((a, b) => a.timeSec - b.timeSec),
    });
  };

  const handleDeleteMarker = (id: string) => {
    commitShow({
      ...show,
      markers: (show.markers ?? []).filter((m) => m.id !== id),
    });
  };

  const clientXToTime = (clientX: number, snapBeatDiv = 0): number => {
    const el = tracksAreaRef.current;
    if (!el) return playheadSec;
    const rect = el.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const raw = frac * duration;
    const t =
      snapEnabled && snapBeatDiv > 0
        ? snapTimeToBeat(raw, show.bpm, snapBeatDiv)
        : Math.round(raw * 20) / 20;
    return Math.max(0, Math.min(duration, t));
  };

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    onSeek(clientXToTime(e.clientX, 1));
  };

  const startRulerScrub = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    onSeek(clientXToTime(e.clientX, 0));
    const onMove = (ev: PointerEvent) => {
      onSeek(clientXToTime(ev.clientX, 0));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const startClipGesture = (
    e: React.PointerEvent<HTMLElement>,
    cue: TimelineCue,
    mode: 'move' | 'trim-left' | 'trim-right'
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    if (isTrackLockedInShow(show, cue.track)) return;
    const areaEl = tracksAreaRef.current;
    if (!areaEl) return;
    const areaWidth = Math.max(120, areaEl.getBoundingClientRect().width);
    const startX = e.clientX;
    const origStart = cue.timeSec;
    const origDur = Math.max(0.5, cue.durationSec ?? 2.5);
    const origEnd = origStart + origDur;
    const initialSnapshot = showRef.current;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      if (!moved && Math.abs(dx) < 4) return;
      if (!moved) {
        moved = true;
        didDragClipRef.current = true;
        undoStackRef.current = [...undoStackRef.current.slice(-29), initialSnapshot];
        redoStackRef.current = [];
        setUndoCount(undoStackRef.current.length);
        setRedoCount(0);
      }
      const deltaSec = (dx / areaWidth) * duration;
      let nextStart = origStart;
      let nextDur = origDur;

      if (mode === 'move') {
        const rawStart = origStart + deltaSec;
        const snapped = snapEnabled ? snapTimeToBeat(rawStart, show.bpm, 2) : Math.round(rawStart * 10) / 10;
        nextStart = Math.max(0, Math.min(Math.max(0, duration - origDur), snapped));
      } else if (mode === 'trim-left') {
        const rawStart = origStart + deltaSec;
        const snapped = snapEnabled ? snapTimeToBeat(rawStart, show.bpm, 2) : Math.round(rawStart * 10) / 10;
        nextStart = Math.max(0, Math.min(origEnd - 0.5, snapped));
        nextDur = Math.round((origEnd - nextStart) * 100) / 100;
      } else {
        const rawDur = origDur + deltaSec;
        const snappedEnd = snapEnabled
          ? snapTimeToBeat(origStart + rawDur, show.bpm, 2)
          : Math.round((origStart + rawDur) * 10) / 10;
        nextDur = Math.max(0.5, Math.min(Math.min(60, duration - origStart), snappedEnd - origStart));
      }

      onChangeShow({
        ...show,
        cues: sortTimelineCues(
          show.cues.map((c) =>
            c.id === cue.id
              ? { ...c, timeSec: Math.round(nextStart * 100) / 100, durationSec: Math.round(nextDur * 100) / 100 }
              : c
          )
        ),
      });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (moved) {
        window.setTimeout(() => {
          didDragClipRef.current = false;
        }, 40);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handleAddComponentClip = (trackId: TimelineTrackId) => {
    const t = getSnappedPlayhead();
    const clip = createDefaultClipForTrack(trackId, t, consoleState, ledUseMedia, language);
    commitShow({
      ...show,
      cues: sortTimelineCues([...show.cues, clip]),
    });
    setSelectedCueId(clip.id);
    setMobileTab('inspector');
    if (trackId === 'fx') {
      onFireCueNow(clip);
    } else if (autoPreview && onPreviewPatch && clip.consolePatch) {
      onPreviewPatch(clip.consolePatch, clip.ledUseMedia);
    }
  };

  const handleAddFxPreset = (presetId: FxQuickPresetId) => {
    const t = getSnappedPlayhead();
    const clip = createFxPresetClip(presetId, t, consoleState, language);
    commitShow({
      ...show,
      cues: sortTimelineCues([...show.cues, clip]),
    });
    setSelectedCueId(clip.id);
    onFireCueNow(clip);
  };

  const canSplitSelected = Boolean(
    selectedCue && !selectedTrackLocked && splitTimelineCueAtPlayhead(selectedCue, playheadSec)
  );

  const handleSplitSelected = () => {
    if (!selectedCue || selectedTrackLocked) return;
    const split = splitTimelineCueAtPlayhead(selectedCue, playheadSec);
    if (!split) return;
    const [left, right] = split;
    const nextCues = sortTimelineCues([
      ...show.cues.filter((c) => c.id !== selectedCue.id),
      left,
      right,
    ]);
    commitShow({ ...show, cues: nextCues });
    setSelectedCueId(right.id);
  };

  const handleCycleZoom = (dir: 1 | -1) => {
    const idx = ZOOM_STEPS.findIndex((z) => z === timelineZoom);
    const cur = idx === -1 ? 0 : idx;
    const nextIdx = Math.max(0, Math.min(ZOOM_STEPS.length - 1, cur + dir));
    setTimelineZoom(ZOOM_STEPS[nextIdx]);
  };

  const handleCaptureFullConsole = () => {
    const t = getSnappedPlayhead();
    const id = `tc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const clip: TimelineCue = {
      id,
      timeSec: t,
      durationSec: 4.0,
      track: 'master',
      action: 'console_patch',
      label:
        language === 'ar'
          ? 'لقطة كونسول كاملة'
          : language === 'fr'
          ? 'Look Console Complet'
          : language === 'de'
          ? 'Kompletter Look'
          : 'Full Console Look',
      color: '#34d399',
      fadeSec: 1.5,
      ledUseMedia,
      consolePatch: {
        masterPower: consoleState.masterPower,
        masterDimmer: consoleState.masterDimmer,
        laserPattern: consoleState.laserPattern,
        laserColorPalette: consoleState.laserColorPalette,
        laserDualSplit: consoleState.laserDualSplit,
        lightColorPalette: consoleState.lightColorPalette,
        ledColorPalette: consoleState.ledColorPalette,
        goboPattern: consoleState.goboPattern,
        movementPreset: consoleState.movementPreset,
        beamSpread: consoleState.beamSpread,
        patternRotate: consoleState.patternRotate,
        movementSpeed: consoleState.movementSpeed,
        manualTiltHeight: consoleState.manualTiltHeight,
        hazeDensity: consoleState.hazeDensity,
        bloomStrength: consoleState.bloomStrength,
        beamZoom: consoleState.beamZoom,
        ledBrightness: consoleState.ledBrightness,
        moverPanOffset: consoleState.moverPanOffset,
        moverTiltOffset: consoleState.moverTiltOffset,
        prismGobo: consoleState.prismGobo,
        chopShutter: consoleState.chopShutter,
        beamTwist: consoleState.beamTwist,
        verticalSweep: consoleState.verticalSweep,
        horizontalPanScan: consoleState.horizontalPanScan,
        wristbandMode: consoleState.wristbandMode,
        waterfallPyroActive: consoleState.waterfallPyroActive,
        arenaBalloonsActive: consoleState.arenaBalloonsActive,
        activeGroups: { ...consoleState.activeGroups },
        dmxGroups: { ...consoleState.dmxGroups },
      },
    };
    commitShow({
      ...show,
      cues: sortTimelineCues([...show.cues, clip]),
    });
    setSelectedCueId(clip.id);
    setMobileTab('inspector');
  };

  const updateCue = (
    id: string,
    updater: (prev: TimelineCue) => TimelineCue,
    triggers?: TimelinePreviewTriggers
  ) => {
    const target = show.cues.find((c) => c.id === id);
    if (!target || isTrackLockedInShow(show, target.track)) return;
    let updatedCue: TimelineCue | null = null;
    const nextCues = sortTimelineCues(
      show.cues.map((c) => {
        if (c.id !== id) return c;
        updatedCue = updater(c);
        return updatedCue;
      })
    );
    commitShow({ ...show, cues: nextCues });
    if (updatedCue && autoPreview && onPreviewPatch) {
      const cueObj = updatedCue as TimelineCue;
      const patch = resolveEffectiveConsolePatchForCue(cueObj);
      if (
        Object.keys(patch).length > 0 ||
        cueObj.ledUseMedia !== undefined ||
        (triggers && (triggers.triggerFireworks || triggers.triggerStreamers || triggers.triggerHeavyDrop))
      ) {
        onPreviewPatch(patch, cueObj.ledUseMedia, triggers);
      }
    }
  };

  const patchSelectedCueConsole = (
    patch: Partial<ConsoleState>,
    extra?: Partial<
      Pick<
        TimelineCue,
        'label' | 'color' | 'ledUseMedia' | 'triggerFireworks' | 'triggerStreamers' | 'triggerHeavyDrop'
      >
    >
  ) => {
    if (!selectedCue || selectedTrackLocked) return;
    const basePatch = resolveEffectiveConsolePatchForCue(selectedCue);
    const mergedPatch: Partial<ConsoleState> = {
      ...basePatch,
      ...patch,
    };
    if (patch.activeGroups || basePatch.activeGroups) {
      mergedPatch.activeGroups = {
        ...consoleState.activeGroups,
        ...(basePatch.activeGroups ?? {}),
        ...(patch.activeGroups ?? {}),
      };
    } else {
      delete mergedPatch.activeGroups;
    }
    if (patch.dmxGroups || basePatch.dmxGroups) {
      mergedPatch.dmxGroups = {
        ...consoleState.dmxGroups,
        ...(basePatch.dmxGroups ?? {}),
        ...(patch.dmxGroups ?? {}),
      };
    } else {
      delete mergedPatch.dmxGroups;
    }
    const triggers: TimelinePreviewTriggers | undefined =
      extra?.triggerFireworks === true ||
      extra?.triggerStreamers === true ||
      extra?.triggerHeavyDrop === true
        ? {
            triggerFireworks: extra?.triggerFireworks === true,
            triggerStreamers: extra?.triggerStreamers === true,
            triggerHeavyDrop: extra?.triggerHeavyDrop === true,
          }
        : undefined;
    updateCue(
      selectedCue.id,
      (prev) => ({
        ...prev,
        action: 'console_patch',
        consolePatch: mergedPatch,
        ...(extra ?? {}),
      }),
      triggers
    );
  };

  const handleDuplicateSelected = () => {
    if (!selectedCue) return;
    const t = getSnappedPlayhead();
    const copy: TimelineCue = {
      ...selectedCue,
      id: `tc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      timeSec: t,
      consolePatch: selectedCue.consolePatch ? { ...selectedCue.consolePatch } : undefined,
    };
    commitShow({
      ...show,
      cues: sortTimelineCues([...show.cues, copy]),
    });
    setSelectedCueId(copy.id);
  };

  const handleDeleteCue = (id: string) => {
    const target = show.cues.find((c) => c.id === id);
    if (!target || isTrackLockedInShow(show, target.track)) return;
    commitShow({
      ...show,
      cues: show.cues.filter((c) => c.id !== id),
    });
    if (selectedCueId === id) {
      setSelectedCueId(null);
      setMobileTab('tracks');
    }
  };

  const handleNudgeCue = (id: string, deltaSec: number) => {
    updateCue(id, (c) => ({
      ...c,
      timeSec: Math.max(0, Math.min(duration, Math.round((c.timeSec + deltaSec) * 100) / 100)),
    }));
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(show, null, 2)], { type: 'application/json' });
    triggerBlobDownload(
      blob,
      `${show.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'show'}.timecode.json`
    );
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseTimecodeShowJson(text);
      if (!parsed) {
        setImportError(language === 'ar' ? 'ملف التايملاين غير صالح' : 'Invalid timecode JSON file.');
        return;
      }
      setImportError(null);
      commitShow(parsed);
      onSeek(0);
    } catch {
      setImportError(language === 'ar' ? 'تعذّر قراءة الملف' : 'Could not read file.');
    }
  };

  const renderInspectorControls = (cue: TimelineCue) => {
    const p: Partial<ConsoleState> = {
      ...consoleState,
      ...selectedEffectivePatch,
    };
    const activeGroups = {
      ...consoleState.activeGroups,
      ...(selectedEffectivePatch.activeGroups ?? {}),
    };
    const dmxGroups = {
      ...consoleState.dmxGroups,
      ...(selectedEffectivePatch.dmxGroups ?? {}),
    };

    const compMeta = components.find((c) => c.trackId === cue.track);

    return (
      <div className="flex flex-col gap-2.5 text-[11px]">
        {/* Clip Header & Timing Bar (CapCut-style) */}
        <div className="p-2 rounded-lg bg-[#0d1422] border border-white/10 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-5 h-5 rounded flex items-center justify-center shrink-0 text-slate-950"
                style={{ backgroundColor: cue.color }}
              >
                <TrackIcon trackId={cue.track} className="w-3 h-3" />
              </span>
              <input
                type="text"
                maxLength={32}
                value={cue.label}
                onChange={(e) =>
                  updateCue(cue.id, (prev) => ({ ...prev, label: e.target.value }))
                }
                aria-label={ui.clipName}
                className="min-w-0 flex-1 px-2 py-1 rounded bg-black/50 border border-white/15 text-xs font-bold text-white outline-none focus:border-cyan-400"
              />
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onFireCueNow(cue)}
                title={ui.previewBtn}
                className="h-7 px-2 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-100 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                <span className="hidden sm:inline">{ui.previewBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleSplitSelected}
                disabled={!canSplitSelected}
                title={ui.splitBtn}
                className="h-7 px-2 rounded bg-white/8 hover:bg-white/16 disabled:opacity-35 disabled:cursor-not-allowed border border-white/12 text-slate-200 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Scissors className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={handleDuplicateSelected}
                title={ui.duplicateBtn}
                className="h-7 w-7 rounded bg-white/8 hover:bg-white/16 border border-white/12 text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <Copy className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteCue(cue.id)}
                title={ui.deleteBtn}
                className="h-7 w-7 rounded bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>

          {compMeta && compMeta.fixtureNames.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 text-[9.5px] text-slate-300">
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 font-semibold">
                {ui.inShowBadge} ({compMeta.blockCount})
              </span>
              {compMeta.fixtureNames.map((fn) => (
                <span
                  key={fn}
                  className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300"
                >
                  {fn}
                </span>
              ))}
            </div>
          )}

          {/* Timing: Start, Duration, Fade */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5" dir="ltr">
            <div className="p-1.5 rounded bg-black/40 border border-white/8 flex flex-col gap-1">
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                {ui.startTime}
              </span>
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => handleNudgeCue(cue.id, -0.5)}
                  className="px-1.5 py-0.5 rounded bg-white/8 hover:bg-white/16 text-[10px] font-mono-tabular cursor-pointer shrink-0"
                >
                  -0.5
                </button>
                <span className="font-mono-tabular text-[10.5px] font-bold text-cyan-300 whitespace-nowrap">
                  {cue.timeSec.toFixed(1)}s
                </span>
                <button
                  type="button"
                  onClick={() => handleNudgeCue(cue.id, +0.5)}
                  className="px-1.5 py-0.5 rounded bg-white/8 hover:bg-white/16 text-[10px] font-mono-tabular cursor-pointer shrink-0"
                >
                  +0.5
                </button>
              </div>
            </div>

            <div className="p-1.5 rounded bg-black/40 border border-white/8 flex flex-col gap-1">
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                {ui.clipDur}
              </span>
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() =>
                    updateCue(cue.id, (prev) => ({
                      ...prev,
                      durationSec: Math.max(0.5, Math.round(((prev.durationSec ?? 3) - 0.5) * 10) / 10),
                    }))
                  }
                  className="px-1.5 py-0.5 rounded bg-white/8 hover:bg-white/16 text-[10px] font-mono-tabular cursor-pointer shrink-0"
                >
                  -0.5
                </button>
                <span className="font-mono-tabular text-[10.5px] font-bold text-amber-300 whitespace-nowrap">
                  {(cue.durationSec ?? 3).toFixed(1)}s
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateCue(cue.id, (prev) => ({
                      ...prev,
                      durationSec: Math.min(60, Math.round(((prev.durationSec ?? 3) + 0.5) * 10) / 10),
                    }))
                  }
                  className="px-1.5 py-0.5 rounded bg-white/8 hover:bg-white/16 text-[10px] font-mono-tabular cursor-pointer shrink-0"
                >
                  +0.5
                </button>
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 p-1.5 rounded bg-black/40 border border-white/8 flex flex-col gap-1">
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                {ui.fadeTime}
              </span>
              <div className="flex items-center gap-1 flex-wrap">
                {FADE_TIME_OPTIONS.map((f) => {
                  const active = Math.abs((cue.fadeSec ?? 0) - f) < 0.05;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => updateCue(cue.id, (prev) => ({ ...prev, fadeSec: f }))}
                      className={`px-1 py-0.5 rounded text-[9px] font-mono-tabular font-bold cursor-pointer ${
                        active
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-white/6 text-slate-300 hover:bg-white/15'
                      }`}
                    >
                      {f}s
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* COMPONENT-SPECIFIC LIVE CONSOLE PARAMETERS */}
        {cue.track === 'lasers' && (
          <div className="p-2.5 rounded-lg bg-[#0d1422] border border-cyan-500/25 space-y-2.5">
            {/* Sub-groups */}
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ['allLasers', 'All Lasers'],
                  ['ivlCurtains', 'IVL'],
                  ['skyLasers', 'Sky'],
                  ['beamBars', 'BeamBar'],
                ] as const
              ).map(([key, label]) => {
                const on = activeGroups[key] !== false;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      patchSelectedCueConsole({
                        activeGroups: { ...activeGroups, [key]: !on },
                      })
                    }
                    className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                      on
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                        : 'bg-black/40 border-white/10 text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole({
                    laserOverdriveHold: !p.laserOverdriveHold,
                  })
                }
                className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                  p.laserOverdriveHold
                    ? 'bg-rose-500/30 border-rose-400 text-rose-100'
                    : 'bg-black/40 border-white/10 text-slate-400'
                }`}
              >
                OVERDRIVE
              </button>
            </div>

            {/* 16 Laser Patterns / Motifs */}
            <div>
              <div className="text-[10px] font-display font-bold uppercase tracking-wider text-cyan-300 mb-1">
                Motif / Pattern
              </div>
              <div className="grid grid-cols-4 gap-1">
                {LASER_PATTERNS.map((pat) => {
                  const active = p.laserPattern === pat.id;
                  return (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() =>
                        patchSelectedCueConsole(
                          { masterPower: true, laserPattern: pat.id },
                          { label: `Laser: ${pat.label}` }
                        )
                      }
                      className={`px-1.5 py-1 rounded border text-[9.5px] font-semibold truncate cursor-pointer ${
                        active
                          ? 'bg-cyan-500 text-slate-950 border-cyan-200 font-bold'
                          : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      {pat.label}
                    </button>
                  );
                })}
              </div>
              {p.laserPattern === 'logo_text' && (
                <input
                  type="text"
                  maxLength={18}
                  value={p.logoLasText ?? ''}
                  onChange={(e) => patchSelectedCueConsole({ logoLasText: e.target.value })}
                  placeholder="LogoLas Text (e.g. CDBPRO)"
                  className="mt-1.5 w-full px-2 py-1 rounded bg-black/50 border border-amber-400/45 text-xs font-display font-bold text-white outline-none"
                />
              )}
            </div>

            {/* Laser Colors + Dual Split */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-display font-bold uppercase tracking-wider text-cyan-300">
                  Laser Color
                </span>
                <button
                  type="button"
                  onClick={() =>
                    patchSelectedCueConsole({
                      laserDualSplit: !(p.laserDualSplit ?? p.dualColorSplit),
                    })
                  }
                  className={`px-2 py-0.5 rounded border text-[9.5px] font-bold cursor-pointer ${
                    p.laserDualSplit ?? p.dualColorSplit
                      ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-100'
                      : 'bg-black/40 border-white/12 text-slate-300'
                  }`}
                >
                  Dual-Split
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {LASER_SWATCH_IDS.map((cid) => {
                  const bank = LASER_COLOR_BANKS[cid];
                  const active = (p.laserColorPalette ?? 'cyber_cyan') === cid;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() =>
                        patchSelectedCueConsole(
                          { laserColorPalette: cid },
                          { color: bank.primary }
                        )
                      }
                      className={`px-1.5 py-1 rounded border text-[9.5px] font-semibold flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-white/15 border-white text-white'
                          : 'bg-black/40 border-white/10 text-slate-300'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ background: bank.swatch }} />
                      <span className="truncate">{bank.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Laser Optics Sliders */}
            <div className="grid grid-cols-2 gap-2 pt-1" dir="ltr">
              {(
                [
                  ['beamSpread', 'Spread', p.beamSpread ?? 0.5],
                  ['patternRotate', 'Rotate', p.patternRotate ?? 0],
                  ['manualTiltHeight', 'Tilt Height', p.manualTiltHeight ?? 0.5],
                  ['movementSpeed', 'Speed', p.movementSpeed ?? 0.5],
                ] as const
              ).map(([field, lbl, val]) => (
                <label key={field} className="flex flex-col gap-0.5">
                  <div className="flex justify-between text-[9.5px] text-slate-300">
                    <span>{lbl}</span>
                    <span className="font-mono-tabular text-cyan-300">{Math.round(val * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={val}
                    onChange={(e) =>
                      patchSelectedCueConsole({ [field]: Number(e.target.value) })
                    }
                    className="w-full h-1.5 accent-cyan-400 cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {cue.track === 'lighting' && (
          <div className="p-2.5 rounded-lg bg-[#0d1422] border border-amber-500/25 space-y-2.5">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole({
                    activeGroups: { ...activeGroups, movingHeads: !activeGroups.movingHeads },
                  })
                }
                className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                  activeGroups.movingHeads
                    ? 'bg-amber-500 text-slate-950 border-amber-200'
                    : 'bg-black/40 border-white/10 text-slate-400'
                }`}
              >
                Moving Heads: {activeGroups.movingHeads ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole({ manualStrobeHold: !p.manualStrobeHold })
                }
                className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                  p.manualStrobeHold
                    ? 'bg-white text-slate-950 border-white'
                    : 'bg-black/40 border-white/10 text-slate-300'
                }`}
              >
                STROBE
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole({ manualBlinderHold: !p.manualBlinderHold })
                }
                className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                  p.manualBlinderHold
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-black/40 border-white/10 text-slate-300'
                }`}
              >
                BLINDER
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole({ tiltBeatAutoActive: !p.tiltBeatAutoActive })
                }
                className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                  p.tiltBeatAutoActive
                    ? 'bg-cyan-500/25 border-cyan-300 text-cyan-100'
                    : 'bg-black/40 border-white/10 text-slate-300'
                }`}
              >
                Tilt Beat
              </button>
            </div>

            {/* Light Color Banks */}
            <div>
              <div className="text-[10px] font-display font-bold uppercase tracking-wider text-amber-300 mb-1">
                Lights / Beam Color
              </div>
              <div className="grid grid-cols-4 gap-1">
                {LIGHT_SWATCH_IDS.map((cid) => {
                  const bank = LIGHT_COLOR_BANKS[cid];
                  const active = (p.lightColorPalette ?? 'pure_white') === cid;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() =>
                        patchSelectedCueConsole(
                          { lightColorPalette: cid },
                          { color: bank.primary, label: bank.label }
                        )
                      }
                      className={`px-1.5 py-1 rounded border text-[9.5px] font-semibold flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-amber-500/20 border-amber-300 text-white'
                          : 'bg-black/40 border-white/10 text-slate-300'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ background: bank.swatch }} />
                      <span className="truncate">{bank.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Gobos & Movement */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <div className="text-[10px] font-display font-bold uppercase tracking-wider text-amber-300 mb-1">
                  Gobo Pattern
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {GOBO_PATTERNS.map((g) => {
                    const active = (p.goboPattern ?? 'none') === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() =>
                          patchSelectedCueConsole({ goboPattern: g.id as GoboPatternId })
                        }
                        className={`px-1.5 py-1 rounded border text-[9.5px] font-semibold cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-slate-950 border-amber-200 font-bold'
                            : 'bg-black/40 border-white/10 text-slate-300'
                        }`}
                      >
                        {g.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-display font-bold uppercase tracking-wider text-amber-300 mb-1">
                  Movement Mode
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {MOVEMENT_PRESETS.map((m) => {
                    const active = (p.movementPreset ?? 'sweep') === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => patchSelectedCueConsole({ movementPreset: m.id })}
                        className={`px-1.5 py-1 rounded border text-[9.5px] font-semibold cursor-pointer ${
                          active
                            ? 'bg-cyan-500 text-slate-950 border-cyan-200 font-bold'
                            : 'bg-black/40 border-white/10 text-slate-300'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Optics Toggles */}
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ['prismGobo', 'Prism'],
                  ['chopShutter', 'Chop Shutter'],
                  ['beamTwist', 'Beam Twist'],
                  ['verticalSweep', 'V-Sweep'],
                  ['horizontalPanScan', 'H-Pan Scan'],
                ] as const
              ).map(([field, label]) => {
                const on = Boolean(p[field]);
                return (
                  <button
                    key={field}
                    type="button"
                    onClick={() => patchSelectedCueConsole({ [field]: !on })}
                    className={`px-2 py-1 rounded border text-[9.5px] font-semibold cursor-pointer ${
                      on
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                        : 'bg-black/40 border-white/10 text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* XY Aim & Optics Sliders */}
            <div className="grid grid-cols-2 gap-2" dir="ltr">
              <label className="flex flex-col gap-0.5">
                <div className="flex justify-between text-[9.5px] text-slate-300">
                  <span>Pan Aim (X)</span>
                  <span className="font-mono-tabular text-amber-300">
                    {Math.round((p.moverPanOffset ?? 0) * 100)}
                  </span>
                </div>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={p.moverPanOffset ?? 0}
                  onChange={(e) =>
                    patchSelectedCueConsole({ moverPanOffset: Number(e.target.value) })
                  }
                  className="w-full h-1.5 accent-amber-400 cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-0.5">
                <div className="flex justify-between text-[9.5px] text-slate-300">
                  <span>Tilt Aim (Y)</span>
                  <span className="font-mono-tabular text-amber-300">
                    {Math.round((p.moverTiltOffset ?? 0) * 100)}
                  </span>
                </div>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={p.moverTiltOffset ?? 0}
                  onChange={(e) =>
                    patchSelectedCueConsole({ moverTiltOffset: Number(e.target.value) })
                  }
                  className="w-full h-1.5 accent-amber-400 cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-0.5">
                <div className="flex justify-between text-[9.5px] text-slate-300">
                  <span>Beam Zoom</span>
                  <span className="font-mono-tabular text-amber-300">
                    {Math.round((p.beamZoom ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.35}
                  max={1.65}
                  step={0.05}
                  value={p.beamZoom ?? 1}
                  onChange={(e) =>
                    patchSelectedCueConsole({ beamZoom: Number(e.target.value) })
                  }
                  className="w-full h-1.5 accent-amber-400 cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-0.5">
                <div className="flex justify-between text-[9.5px] text-slate-300">
                  <span>Move Speed</span>
                  <span className="font-mono-tabular text-amber-300">
                    {Math.round((p.movementSpeed ?? 0.5) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={p.movementSpeed ?? 0.5}
                  onChange={(e) =>
                    patchSelectedCueConsole({ movementSpeed: Number(e.target.value) })
                  }
                  className="w-full h-1.5 accent-amber-400 cursor-pointer"
                />
              </label>
            </div>
          </div>
        )}

        {cue.track === 'led' && (
          <div className="p-2.5 rounded-lg bg-[#0d1422] border border-emerald-500/25 space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole({
                    activeGroups: { ...activeGroups, ledWall: !activeGroups.ledWall },
                  })
                }
                className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                  activeGroups.ledWall
                    ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                    : 'bg-black/40 border-white/10 text-slate-400'
                }`}
              >
                LED Wall: {activeGroups.ledWall ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole({}, { ledUseMedia: !(cue.ledUseMedia ?? ledUseMedia) })
                }
                className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                  (cue.ledUseMedia ?? ledUseMedia)
                    ? 'bg-indigo-500 text-white border-indigo-300'
                    : 'bg-black/40 border-white/15 text-slate-200'
                }`}
              >
                {(cue.ledUseMedia ?? ledUseMedia) ? 'Video / Media' : 'Audio Shader'}
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole({ ledBrandBanner: !p.ledBrandBanner })
                }
                className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                  p.ledBrandBanner
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-black/40 border-white/10 text-slate-300'
                }`}
              >
                DJ Banner
              </button>
            </div>

            <div>
              <div className="text-[10px] font-display font-bold uppercase tracking-wider text-emerald-300 mb-1">
                LED Color / Theme
              </div>
              <div className="grid grid-cols-4 gap-1">
                {LED_SWATCH_IDS.map((cid) => {
                  const bank = LED_COLOR_BANKS[cid];
                  const active = (p.ledColorPalette ?? 'original') === cid;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() =>
                        patchSelectedCueConsole(
                          { ledColorPalette: cid },
                          { color: bank.primary, label: `LED: ${bank.label}` }
                        )
                      }
                      className={`px-1.5 py-1 rounded border text-[9.5px] font-semibold flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-emerald-500/20 border-emerald-300 text-white'
                          : 'bg-black/40 border-white/10 text-slate-300'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ background: bank.swatch }} />
                      <span className="truncate">{bank.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" dir="ltr">
              <label className="flex flex-col gap-0.5">
                <div className="flex justify-between text-[9.5px] text-slate-300">
                  <span>LED Brightness</span>
                  <span className="font-mono-tabular text-emerald-300">
                    {Math.round((p.ledBrightness ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2}
                  step={0.05}
                  value={p.ledBrightness ?? 1}
                  onChange={(e) =>
                    patchSelectedCueConsole({ ledBrightness: Number(e.target.value) })
                  }
                  className="w-full h-1.5 accent-emerald-400 cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-0.5">
                <span className="text-[9.5px] text-slate-300">DJ Name / Text</span>
                <input
                  type="text"
                  maxLength={18}
                  value={p.logoLasText ?? ''}
                  onChange={(e) => patchSelectedCueConsole({ logoLasText: e.target.value })}
                  placeholder="BEYOND3D"
                  className="px-2 py-1 rounded bg-black/50 border border-white/15 text-xs font-display font-bold text-white outline-none focus:border-emerald-400"
                />
              </label>
            </div>
          </div>
        )}

        {cue.track === 'fx' && (
          <div className="p-2.5 rounded-lg bg-[#0d1422] border border-rose-500/30 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[10.5px] font-display font-bold uppercase tracking-wider text-rose-300">
                {ui.fxInspectorTitle} ({(cue.durationSec ?? 2.5).toFixed(1)}s)
              </span>
              <button
                type="button"
                onClick={() => onFireCueNow(cue)}
                className="px-2.5 py-1 rounded bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-slate-950 font-bold text-[10.5px] shadow cursor-pointer"
              >
                {ui.testFxLive}
              </button>
            </div>

            {groundPyroCount === 0 && onQuickPlacePyro ? (
              <div className="p-2 rounded-md bg-orange-950/50 border border-orange-400/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span className="text-[10.5px] text-orange-100 leading-snug">
                  {ui.noPyroRigWarn}
                </span>
                <button
                  type="button"
                  onClick={onQuickPlacePyro}
                  className="px-2.5 py-1.5 rounded bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold text-[10.5px] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {ui.placePyroRigBtn}
                </button>
              </div>
            ) : (
              <div className="text-[10px] text-emerald-300/90 font-semibold">
                ✓ {ui.fxRigReady} ({groundPyroCount})
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole(
                    { masterPower: true, flamesBurst: !p.flamesBurst },
                    !p.flamesBurst ? { label: ui.fxBtn.flames, color: '#f97316' } : undefined
                  )
                }
                className={`px-2 py-2 rounded border text-[10.5px] font-bold cursor-pointer ${
                  p.flamesBurst
                    ? 'bg-orange-500 text-slate-950 border-orange-200 shadow-[0_0_12px_rgba(249,115,22,0.5)]'
                    : 'bg-black/45 border-white/15 text-slate-100 hover:border-orange-400/60'
                }`}
              >
                {ui.fxBtn.flames}
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole(
                    { masterPower: true, flameCannonHold: !p.flameCannonHold },
                    !p.flameCannonHold ? { label: ui.fxBtn.flameCannon, color: '#ef4444' } : undefined
                  )
                }
                className={`px-2 py-2 rounded border text-[10.5px] font-bold cursor-pointer ${
                  p.flameCannonHold
                    ? 'bg-red-500 text-white border-red-200 shadow-[0_0_12px_rgba(239,68,68,0.5)]'
                    : 'bg-black/45 border-white/15 text-slate-100 hover:border-red-400/60'
                }`}
              >
                {ui.fxBtn.flameCannon}
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole(
                    { masterPower: true, cryoBurst: !p.cryoBurst },
                    !p.cryoBurst ? { label: ui.fxBtn.cryo, color: '#38bdf8' } : undefined
                  )
                }
                className={`px-2 py-2 rounded border text-[10.5px] font-bold cursor-pointer ${
                  p.cryoBurst
                    ? 'bg-sky-400 text-slate-950 border-sky-100 shadow-[0_0_12px_rgba(56,189,248,0.5)]'
                    : 'bg-black/45 border-white/15 text-slate-100 hover:border-sky-400/60'
                }`}
              >
                {ui.fxBtn.cryo}
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole(
                    { masterPower: true, sparksBurst: !p.sparksBurst },
                    !p.sparksBurst ? { label: ui.fxBtn.sparks, color: '#fde047' } : undefined
                  )
                }
                className={`px-2 py-2 rounded border text-[10.5px] font-bold cursor-pointer ${
                  p.sparksBurst
                    ? 'bg-yellow-300 text-slate-950 border-yellow-100 shadow-[0_0_12px_rgba(253,224,71,0.5)]'
                    : 'bg-black/45 border-white/15 text-slate-100 hover:border-yellow-300/60'
                }`}
              >
                {ui.fxBtn.sparks}
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole(
                    { masterPower: true },
                    {
                      triggerFireworks: !cue.triggerFireworks,
                      ...(!cue.triggerFireworks ? { label: ui.fxBtn.fireworks, color: '#fbbf24' } : {}),
                    }
                  )
                }
                className={`px-2 py-2 rounded border text-[10.5px] font-bold cursor-pointer ${
                  cue.triggerFireworks || cue.action === 'fireworks'
                    ? 'bg-amber-400 text-slate-950 border-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.5)]'
                    : 'bg-black/45 border-white/15 text-slate-100 hover:border-amber-300/60'
                }`}
              >
                {ui.fxBtn.fireworks}
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole(
                    { masterPower: true },
                    {
                      triggerStreamers: !cue.triggerStreamers,
                      ...(!cue.triggerStreamers ? { label: ui.fxBtn.streamers, color: '#e879f9' } : {}),
                    }
                  )
                }
                className={`px-2 py-2 rounded border text-[10.5px] font-bold cursor-pointer ${
                  cue.triggerStreamers || cue.action === 'streamers' || cue.action === 'confetti'
                    ? 'bg-fuchsia-500 text-white border-fuchsia-200 shadow-[0_0_12px_rgba(217,70,239,0.5)]'
                    : 'bg-black/45 border-white/15 text-slate-100 hover:border-fuchsia-400/60'
                }`}
              >
                {ui.fxBtn.streamers}
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole(
                    { masterPower: true, waterfallPyroActive: !p.waterfallPyroActive },
                    !p.waterfallPyroActive ? { label: ui.fxBtn.waterfall, color: '#f59e0b' } : undefined
                  )
                }
                className={`px-2 py-2 rounded border text-[10.5px] font-bold cursor-pointer ${
                  p.waterfallPyroActive
                    ? 'bg-amber-300 text-slate-950 border-amber-100'
                    : 'bg-black/45 border-white/15 text-slate-100 hover:border-amber-300/60'
                }`}
              >
                {ui.fxBtn.waterfall}
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole(
                    { masterPower: true, megaSmokeActive: !p.megaSmokeActive },
                    !p.megaSmokeActive ? { label: ui.fxBtn.smoke, color: '#cbd5e1' } : undefined
                  )
                }
                className={`px-2 py-2 rounded border text-[10.5px] font-bold cursor-pointer ${
                  p.megaSmokeActive
                    ? 'bg-slate-200 text-slate-950 border-white'
                    : 'bg-black/45 border-white/15 text-slate-100 hover:border-white/50'
                }`}
              >
                {ui.fxBtn.smoke}
              </button>
            </div>

            <label className="flex flex-col gap-0.5" dir="ltr">
              <div className="flex justify-between text-[9.5px] text-slate-300">
                <span>{ui.fxHazeLabel}</span>
                <span className="font-mono-tabular text-rose-300">
                  {Math.round((p.hazeDensity ?? 0.4) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={p.hazeDensity ?? 0.4}
                onChange={(e) =>
                  patchSelectedCueConsole({ hazeDensity: Number(e.target.value) })
                }
                className="w-full h-1.5 accent-rose-400 cursor-pointer"
              />
            </label>
          </div>
        )}

        {cue.track === 'crowd' && (
          <div className="p-2.5 rounded-lg bg-[#0d1422] border border-pink-500/25 space-y-2.5">
            <div>
              <div className="text-[10px] font-display font-bold uppercase tracking-wider text-pink-300 mb-1">
                Crowd LED Wristbands Mode
              </div>
              <div className="grid grid-cols-5 gap-1">
                {WRISTBAND_MODES.map((wm) => {
                  const active = (p.wristbandMode ?? 'off') === wm.id;
                  return (
                    <button
                      key={wm.id}
                      type="button"
                      onClick={() =>
                        patchSelectedCueConsole(
                          { wristbandMode: wm.id as WristbandModeId },
                          { label: `Bands: ${wm.label}` }
                        )
                      }
                      className={`px-1.5 py-1.5 rounded border text-[9.5px] font-bold cursor-pointer ${
                        active
                          ? 'bg-pink-400 text-slate-950 border-pink-200'
                          : 'bg-black/40 border-white/10 text-slate-300'
                      }`}
                    >
                      {wm.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole({ arenaBalloonsActive: !p.arenaBalloonsActive })
                }
                className={`px-2.5 py-1.5 rounded border text-[10px] font-bold cursor-pointer ${
                  p.arenaBalloonsActive
                    ? 'bg-sky-400 text-slate-950 border-sky-200'
                    : 'bg-black/40 border-white/12 text-slate-200'
                }`}
              >
                Arena Balloons: {p.arenaBalloonsActive ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole({ kineticWaveActive: !p.kineticWaveActive })
                }
                className={`px-2.5 py-1.5 rounded border text-[10px] font-bold cursor-pointer ${
                  p.kineticWaveActive
                    ? 'bg-violet-400 text-slate-950 border-violet-200'
                    : 'bg-black/40 border-white/12 text-slate-200'
                }`}
              >
                Kinetic Wave: {p.kineticWaveActive ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        )}

        {cue.track === 'master' && (
          <div className="p-2.5 rounded-lg bg-[#0d1422] border border-emerald-500/25 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole(
                    { masterPower: !p.masterPower },
                    {
                      label: !p.masterPower ? 'POWER ON' : 'BLACKOUT',
                      color: !p.masterPower ? '#10b981' : '#ef4444',
                    }
                  )
                }
                className={`px-2.5 py-1 rounded border text-[10.5px] font-bold flex items-center gap-1 cursor-pointer ${
                  p.masterPower !== false
                    ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                    : 'bg-rose-500 text-white border-rose-300'
                }`}
              >
                <Power className="w-3 h-3" />
                <span>{p.masterPower !== false ? 'POWER ON' : 'BLACKOUT'}</span>
              </button>

              {(['A', 'B', 'C', 'D'] as DmxGroupId[]).map((ch, idx) => {
                const on = dmxGroups[ch] !== false;
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() =>
                      patchSelectedCueConsole({
                        dmxGroups: { ...dmxGroups, [ch]: !on },
                      })
                    }
                    className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                      on
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                        : 'bg-black/40 border-white/10 text-slate-400'
                    }`}
                  >
                    DMX {ch} ({idx + 1})
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2" dir="ltr">
              <label className="flex flex-col gap-0.5">
                <div className="flex justify-between text-[9.5px] text-slate-300">
                  <span>Dimmer</span>
                  <span className="font-mono-tabular text-emerald-300">
                    {Math.round((p.masterDimmer ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={p.masterDimmer ?? 1}
                  onChange={(e) =>
                    patchSelectedCueConsole({ masterDimmer: Number(e.target.value) })
                  }
                  className="w-full h-1.5 accent-emerald-400 cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-0.5">
                <div className="flex justify-between text-[9.5px] text-slate-300">
                  <span>Haze</span>
                  <span className="font-mono-tabular text-emerald-300">
                    {Math.round((p.hazeDensity ?? 0.4) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={p.hazeDensity ?? 0.4}
                  onChange={(e) =>
                    patchSelectedCueConsole({ hazeDensity: Number(e.target.value) })
                  }
                  className="w-full h-1.5 accent-emerald-400 cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-0.5">
                <div className="flex justify-between text-[9.5px] text-slate-300">
                  <span>Bloom</span>
                  <span className="font-mono-tabular text-emerald-300">
                    {Math.round((p.bloomStrength ?? 0.8) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={p.bloomStrength ?? 0.8}
                  onChange={(e) =>
                    patchSelectedCueConsole({ bloomStrength: Number(e.target.value) })
                  }
                  className="w-full h-1.5 accent-emerald-400 cursor-pointer"
                />
              </label>
            </div>

            {/* 1-Tap Macro Presets */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole(
                    {
                      masterPower: true,
                      beamSpread: 0.14,
                      beamZoom: 0.55,
                      movementSpeed: 0.94,
                      patternRotate: 0.72,
                      manualTiltHeight: 0.86,
                      manualStrobeHold: true,
                    },
                    { label: 'BUILD-UP', color: '#f59e0b' }
                  )
                }
                className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-[10px] font-bold cursor-pointer"
              >
                Build-Up Macro
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole(
                    {
                      masterPower: true,
                      masterDimmer: 1.0,
                      laserPattern: 'x_beams',
                      laserOverdriveHold: true,
                      cryoBurst: true,
                      flamesBurst: true,
                      beamSpread: 0.65,
                      beamZoom: 1.15,
                    },
                    { label: 'HEAVY DROP!', color: '#f43f5e', triggerHeavyDrop: true, triggerFireworks: true }
                  )
                }
                className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-rose-200 text-[10px] font-bold cursor-pointer"
              >
                Heavy Drop Macro
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole(
                    { masterPower: true, masterDimmer: 0.05, manualStrobeHold: false },
                    { label: 'FAKEOUT 95%', color: '#64748b' }
                  )
                }
                className="px-2 py-1 rounded bg-white/8 hover:bg-white/15 border border-white/20 text-slate-200 text-[10px] font-bold cursor-pointer"
              >
                Fakeout 95%
              </button>
            </div>
          </div>
        )}

        {cue.track === 'camera' && (
          <div className="p-2.5 rounded-lg bg-[#0d1422] border border-violet-500/25 space-y-2.5">
            <div className="text-[10px] font-display font-bold uppercase tracking-wider text-violet-300">
              Camera Angle & Motion
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1">
              {CAMERA_OPTIONS.map((cam) => {
                const active = !p.cinemaOrbit && (p.activeCamPreset ?? 'front') === cam.id;
                return (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() =>
                      patchSelectedCueConsole(
                        { cinemaOrbit: false, activeCamPreset: cam.id },
                        { label: `Cam: ${cam.label}` }
                      )
                    }
                    className={`px-2 py-1.5 rounded border text-[10px] font-bold cursor-pointer ${
                      active
                        ? 'bg-violet-500 text-white border-violet-200'
                        : 'bg-black/40 border-white/12 text-slate-300'
                    }`}
                  >
                    {cam.label}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole(
                    { cinemaOrbit: !p.cinemaOrbit },
                    { label: !p.cinemaOrbit ? 'Cam: Cinema Orbit' : `Cam: ${p.activeCamPreset ?? 'front'}` }
                  )
                }
                className={`px-2.5 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                  p.cinemaOrbit
                    ? 'bg-fuchsia-500/30 border-fuchsia-400 text-fuchsia-100'
                    : 'bg-black/40 border-white/12 text-slate-300'
                }`}
              >
                Cinema Orbit: {p.cinemaOrbit ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSelectedCueConsole({ bassShakeEnabled: !p.bassShakeEnabled })
                }
                className={`px-2.5 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                  p.bassShakeEnabled
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                    : 'bg-black/40 border-white/12 text-slate-300'
                }`}
              >
                Bass Shake: {p.bassShakeEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      role="region"
      aria-label="Timecode Show Timeline"
      className="fixed bottom-0 inset-x-0 z-30 bg-[#080c15] border-t border-cyan-500/40 shadow-[0_-14px_48px_rgba(0,0,0,0.85)] flex flex-col max-h-[66dvh] lg:max-h-[58dvh] select-none"
    >
      {/* 1. Top Transport Header */}
      <div className="px-2.5 sm:px-3 py-1.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-1.5 bg-[#0d1320] shrink-0">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0 max-w-full">
          <span className="font-display text-xs sm:text-sm font-bold tracking-wide text-cyan-300 whitespace-nowrap">
            {ui.title}
          </span>
          <input
            type="text"
            value={show.name}
            maxLength={50}
            onChange={(e) => onChangeShow({ ...show, name: e.target.value })}
            aria-label="Show Name"
            className="hidden md:block w-36 xl:w-44 px-2 py-0.5 rounded bg-black/40 border border-white/12 text-[11px] text-white outline-none focus:border-cyan-400"
          />
          <button
            type="button"
            onClick={cycleTimeFormat}
            title={ui.clockModeHint}
            aria-label="Toggle Timecode Display Format"
            dir="ltr"
            className="font-mono-tabular text-[11px] sm:text-xs font-bold px-2 py-0.5 rounded bg-black/70 hover:bg-black/90 border border-cyan-400/45 text-cyan-200 whitespace-nowrap flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span>
              {formatClock(playheadSec)}
              <span className="hidden sm:inline"> / {formatClock(duration)}</span>
            </span>
            <span className="text-[9px] font-semibold px-1 rounded bg-cyan-500/20 text-cyan-300">
              <span className="sm:hidden">{timeFormat === 'smpte' ? 'SMPTE' : timeFormat === 'beats' ? 'BEAT' : 'SEC'}</span>
              <span className="hidden sm:inline">{timeFormatTag}</span>
            </span>
          </button>
        </div>

        {/* Transport & File Controls */}
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            onClick={onPlayPause}
            aria-label={isPlaying ? 'Pause Timeline' : 'Play Timeline'}
            className={`h-7 px-2.5 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              isPlaying
                ? 'bg-amber-500 text-slate-950'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? ui.pause : ui.play}</span>
          </button>

          <button
            type="button"
            onClick={onStop}
            aria-label="Stop Timeline"
            className="h-7 w-7 rounded-md bg-white/8 hover:bg-white/16 border border-white/12 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <Square className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={onToggleLoop}
            aria-pressed={loopEnabled}
            className={`h-7 px-2 rounded-md text-[11px] font-semibold border flex items-center gap-1 cursor-pointer ${
              loopEnabled
                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                : 'bg-white/5 border-white/12 text-slate-300 hover:text-white'
            }`}
          >
            <Repeat className="w-3 h-3" />
            <span className="hidden sm:inline">{ui.loop}</span>
          </button>

          <div className="flex items-center rounded-md bg-black/40 border border-white/12 overflow-hidden">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoCount === 0}
              title={ui.undoBtn}
              aria-label={ui.undoBtn}
              className="h-7 w-7 flex items-center justify-center text-slate-200 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoCount === 0}
              title={ui.redoBtn}
              aria-label={ui.redoBtn}
              className="h-7 w-7 border-l border-white/10 flex items-center justify-center text-slate-200 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            className={`h-7 rounded-md border flex items-center overflow-hidden ${
              snapEnabled
                ? 'bg-cyan-500/15 border-cyan-400/55 text-cyan-200'
                : 'bg-white/5 border-white/12 text-slate-300'
            }`}
          >
            <button
              type="button"
              onClick={() => setSnapEnabled((s) => !s)}
              aria-pressed={snapEnabled}
              title="Toggle Beat Snap"
              className="h-full px-1.5 flex items-center gap-1 cursor-pointer hover:bg-white/10"
            >
              <Magnet className="w-3 h-3" />
            </button>
            <input
              type="number"
              min={40}
              max={240}
              value={Math.round(show.bpm)}
              onChange={(e) => {
                const nextBpm = Math.max(40, Math.min(240, Number(e.target.value) || 128));
                onChangeShow({ ...show, bpm: nextBpm });
              }}
              aria-label="Show BPM"
              className="w-11 h-full bg-black/45 px-1 text-center font-mono-tabular text-[11px] font-bold text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <span className="hidden sm:inline px-1 text-[9.5px] font-semibold opacity-80">BPM</span>
          </div>

          {hasAudioTrack && (
            <button
              type="button"
              onClick={onToggleSyncWithTrack}
              aria-pressed={syncWithTrack}
              title={`Sync playhead with ${trackName}`}
              className={`h-7 px-2 rounded-md text-[11px] font-semibold border cursor-pointer truncate max-w-[110px] ${
                syncWithTrack
                  ? 'bg-fuchsia-500/20 border-fuchsia-400/60 text-fuchsia-200'
                  : 'bg-white/5 border-white/12 text-slate-300'
              }`}
            >
              MP3: {syncWithTrack ? 'ON' : 'OFF'}
            </button>
          )}

          <button
            type="button"
            onClick={handleSplitSelected}
            disabled={!canSplitSelected}
            title={ui.splitBtn}
            className="h-7 px-2 rounded-md bg-white/8 hover:bg-white/16 disabled:opacity-35 disabled:cursor-not-allowed border border-white/15 text-slate-100 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <Scissors className="w-3 h-3" />
            <span className="hidden sm:inline">{ui.splitBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleAddMarker}
            title={ui.addMarkerBtn}
            aria-label={ui.addMarkerBtn}
            className="h-7 px-2 rounded-md bg-amber-500/15 hover:bg-amber-500/28 border border-amber-400/50 text-amber-200 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <Bookmark className="w-3 h-3" />
            <span className="hidden md:inline">{ui.addMarkerBtn}</span>
          </button>

          <div className="flex items-center rounded-md bg-black/40 border border-white/12 overflow-hidden" dir="ltr">
            <button
              type="button"
              onClick={() => handleCycleZoom(-1)}
              disabled={timelineZoom <= ZOOM_STEPS[0]}
              aria-label="Zoom Out Timeline"
              className="h-7 w-6 flex items-center justify-center text-slate-300 hover:bg-white/10 disabled:opacity-35 cursor-pointer"
            >
              <ZoomOut className="w-3 h-3" />
            </button>
            <span className="px-1 text-[10px] font-mono-tabular text-cyan-300 font-bold">
              {timelineZoom}x
            </span>
            <button
              type="button"
              onClick={() => handleCycleZoom(1)}
              disabled={timelineZoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
              aria-label="Zoom In Timeline"
              className="h-7 w-6 flex items-center justify-center text-slate-300 hover:bg-white/10 disabled:opacity-35 cursor-pointer"
            >
              <ZoomIn className="w-3 h-3" />
            </button>
          </div>

          {/* Desktop Tracks vs Cue Sheet Switcher */}
          <div className="hidden lg:flex items-center rounded-md bg-black/50 border border-white/15 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('tracks')}
              className={`h-6 px-2 rounded text-[10.5px] font-bold flex items-center gap-1 cursor-pointer ${
                viewMode === 'tracks' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>{ui.allTracksTab}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cuesheet')}
              className={`h-6 px-2 rounded text-[10.5px] font-bold flex items-center gap-1 cursor-pointer ${
                viewMode === 'cuesheet' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Table2 className="w-3 h-3" />
              <span>{ui.cueSheetTab}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleCaptureFullConsole}
            className="h-7 px-2 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/55 text-emerald-200 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{ui.captureLive}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              commitShow(buildPresetFestivalIntroShow());
              onSeek(0);
            }}
            className="h-7 px-2 rounded-md bg-white/5 hover:bg-white/12 border border-white/12 text-amber-300 text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3 h-3" />
            <span className="hidden md:inline">{ui.demo}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              commitShow({ ...show, cues: [], markers: [] });
              setSelectedCueId(null);
            }}
            title={ui.clearAll}
            aria-label={ui.clearAll}
            className="h-7 w-7 rounded-md bg-white/5 hover:bg-rose-500/20 border border-white/12 text-slate-300 hover:text-rose-200 flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            title="Export Timecode JSON"
            aria-label="Export Timecode JSON"
            className="h-7 w-7 rounded-md bg-white/5 hover:bg-white/12 border border-white/12 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <Download className="w-3 h-3" />
          </button>

          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            title="Import Timecode JSON"
            aria-label="Import Timecode JSON"
            className="h-7 w-7 rounded-md bg-white/5 hover:bg-white/12 border border-white/12 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <Upload className="w-3 h-3" />
          </button>

          <label className="hidden xl:flex items-center gap-1 text-[10.5px] text-slate-400 ms-1">
            <span>{ui.showDuration}</span>
            <input
              type="number"
              min={8}
              max={600}
              value={Math.round(show.durationSec)}
              onChange={(e) => {
                const v = Math.max(8, Math.min(600, Number(e.target.value) || 32));
                onChangeShow({ ...show, durationSec: v });
              }}
              className="w-12 px-1 py-0.5 text-center rounded bg-black/50 border border-white/15 text-white font-mono-tabular text-[11px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <span>s</span>
          </label>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Timecode Timeline"
            className="h-7 w-7 rounded-md bg-white/8 hover:bg-rose-500/25 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {importError && (
        <div className="px-3 py-1 bg-rose-950/60 border-b border-rose-500/40 text-rose-200 text-[11px] shrink-0">
          {importError}
        </div>
      )}

      {/* 2. CapCut Show Components Bar + 1-Tap Instant FX Strip + Mobile View Switcher */}
      <div className="px-2.5 sm:px-3 py-1.5 bg-[#0a101c] border-b border-white/10 flex flex-col gap-1.5 shrink-0">
        <div
          className={`items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 w-full ${
            mobileTab !== 'tracks' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <span className="text-[10px] font-semibold text-slate-400 whitespace-nowrap hidden sm:inline">
            {ui.inShowComponents}
          </span>
          {orderedComponents.map((comp: ShowTimelineComponentSummary) => (
            <button
              key={comp.trackId}
              type="button"
              onClick={() => handleAddComponentClip(comp.trackId)}
              title={
                comp.fixtureNames.length > 0
                  ? `${getTrackTitle(comp, language)}: ${comp.fixtureNames.join(', ')}`
                  : getTrackTitle(comp, language)
              }
              className={`h-7 px-2 rounded-md border text-[10.5px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                comp.blockCount > 0
                  ? 'bg-white/8 hover:bg-white/15 border-white/20 text-white'
                  : 'bg-black/35 hover:bg-white/10 border-white/10 text-slate-300'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: comp.accent }}
              />
              <Plus className="w-3 h-3 opacity-80 shrink-0" />
              <span>{getTrackTitle(comp, language)}</span>
              {comp.blockCount > 0 && (
                <span
                  className="px-1 rounded text-[9px] font-mono-tabular font-bold text-slate-950"
                  style={{ backgroundColor: comp.accent }}
                >
                  {comp.blockCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* 1-Tap Instant FX Bar (Fire, Flame Cannon, CO2 Cryo, Sparks, Fireworks, Confetti, Smoke) */}
        <div
          className={`items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 w-full ${
            mobileTab !== 'tracks' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <span className="text-[10px] font-bold text-orange-300 whitespace-nowrap shrink-0">
            {ui.quickFxLabel}
          </span>
          {groundPyroCount === 0 && onQuickPlacePyro && (
            <button
              type="button"
              onClick={onQuickPlacePyro}
              className="h-7 px-2 rounded-md bg-orange-500 hover:bg-orange-400 text-slate-950 text-[10px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer shadow"
            >
              {ui.placePyroShort}
            </button>
          )}
          {FX_QUICK_PRESETS.map((preset) => {
            const label =
              language === 'ar'
                ? preset.labelAr
                : language === 'fr'
                ? preset.labelFr
                : language === 'de'
                ? preset.labelDe
                : preset.label;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleAddFxPreset(preset.id)}
                style={{ borderColor: `${preset.color}66` }}
                className="h-7 px-2 rounded-md bg-black/50 hover:bg-white/12 border text-[10px] font-bold text-slate-100 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <span>{preset.emoji}</span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Mobile 3-Tab Switcher (Tracks vs Cue Sheet vs Clip Editor) */}
        <div className="lg:hidden grid grid-cols-3 gap-1 p-0.5 rounded-md bg-black/50 border border-white/12 shrink-0 w-full">
          <button
            type="button"
            onClick={() => setMobileTab('tracks')}
            className={`px-2 py-1 rounded text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
              mobileTab === 'tracks'
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-300'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span className="truncate">{ui.allTracksTab}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('cuesheet')}
            className={`px-2 py-1 rounded text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
              mobileTab === 'cuesheet'
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-300'
            }`}
          >
            <Table2 className="w-3 h-3" />
            <span className="truncate">{ui.cueSheetTab}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('inspector')}
            className={`px-2 py-1 rounded text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
              mobileTab === 'inspector'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300'
            }`}
          >
            <Sliders className="w-3 h-3" />
            <span className="truncate">{ui.inspectorTab}</span>
          </button>
        </div>
      </div>

      {/* 3. Main Split Body: Left/Top Multi-Track Timeline OR Cue Sheet + Right/Bottom Clip Parameter Inspector */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* LEFT WORKSPACE (MULTI-TRACK TIMELINE OR CUE SHEET) */}
        <div
          className={`lg:col-span-7 min-h-0 flex flex-col border-b lg:border-b-0 lg:border-r border-white/10 overflow-hidden ${
            mobileTab === 'inspector' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Quick Action Strip when a clip is selected on mobile */}
          {selectedCue && (
            <div className="lg:hidden px-2.5 py-1 bg-slate-900/95 border-b border-white/10 flex items-center justify-between gap-2 text-[10.5px] shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: selectedCue.color }}
                />
                <span className="font-bold text-white truncate">{selectedCue.label}</span>
                <span className="font-mono-tabular text-cyan-300 shrink-0" dir="ltr">
                  {formatClock(selectedCue.timeSec)}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileTab('inspector')}
                  className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-bold cursor-pointer"
                >
                  {ui.inspectorTab}
                </button>
                <button
                  type="button"
                  onClick={handleSplitSelected}
                  disabled={!canSplitSelected}
                  aria-label={ui.splitBtn}
                  className="px-1.5 py-0.5 rounded bg-white/10 disabled:opacity-35 text-slate-100 cursor-pointer"
                >
                  <Scissors className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onFireCueNow(selectedCue)}
                  aria-label={ui.previewBtn}
                  className="px-2 py-0.5 rounded bg-cyan-500/25 text-cyan-100 font-semibold cursor-pointer"
                >
                  <Eye className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCue(selectedCue.id)}
                  disabled={selectedTrackLocked}
                  aria-label={ui.deleteBtn}
                  className="px-1.5 py-0.5 rounded bg-rose-500/25 disabled:opacity-30 text-rose-200 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* MULTI-TRACK TIMELINE VIEW */}
          <div
            className={`flex-1 min-h-0 overflow-auto console-scroll ${
              mobileTab === 'tracks' ? 'flex' : 'hidden'
            } ${viewMode === 'tracks' ? 'lg:flex' : 'lg:hidden'}`}
            dir="ltr"
          >
            <div
              className="flex w-full"
              style={{
                width: timelineZoom === 1 ? '100%' : `${Math.round(timelineZoom * 100)}%`,
                minWidth: `${Math.round(720 * timelineZoom)}px`,
              }}
            >
              {/* Left Sticky Component Track Headers (with Mute / Solo / Lock) */}
              <div className="sticky left-0 z-40 w-44 sm:w-52 shrink-0 bg-[#0b101b] border-r border-white/10">
                <div className="h-12 px-2.5 flex items-center justify-between border-b border-white/10 text-[10px] font-display font-semibold uppercase tracking-wider text-slate-400">
                  <span className="truncate">{hasAudioTrack ? ui.waveform : ui.beatGrid}</span>
                  <span className="text-[9px] font-mono-tabular text-cyan-400/80">M · S · 🔒</span>
                </div>
                {orderedComponents.map((comp) => {
                  const trackCues = show.cues
                    .filter((c) => c.track === comp.trackId)
                    .sort((a, b) => a.timeSec - b.timeSec);
                  const laneEnds: number[] = [];
                  for (const cue of trackCues) {
                    const startPct = (cue.timeSec / duration) * 100;
                    const durPct = ((cue.durationSec ?? 2.5) / duration) * 100;
                    const widthPct = Math.max(5, durPct, cue.label.length * 0.45 + 1.5);
                    let lane = laneEnds.findIndex((end) => startPct >= end + 0.3);
                    if (lane === -1) lane = laneEnds.length;
                    laneEnds[lane] = startPct + widthPct;
                  }
                  const laneCount = Math.max(1, Math.min(3, laneEnds.length));
                  const rowHeightPx = laneCount === 1 ? 40 : laneCount === 2 ? 56 : 74;
                  const isMuted = Boolean(show.mutedTracks?.includes(comp.trackId));
                  const isSolo = Boolean(show.soloTracks?.includes(comp.trackId));
                  const isLocked = isTrackLockedInShow(show, comp.trackId);
                  const trackActive = isTrackActiveInShow(show, comp.trackId);

                  return (
                    <div
                      key={comp.trackId}
                      style={{ height: `${rowHeightPx}px` }}
                      className={`px-2 flex items-center justify-between gap-1 border-b border-white/8 text-[11px] font-semibold bg-[#0b101b] ${
                        trackActive ? 'text-slate-200' : 'text-slate-500'
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: comp.accent, opacity: trackActive ? 1 : 0.35 }}
                        />
                        <div className="min-w-0 leading-tight">
                          <div className="truncate text-[10px] font-bold">
                            {getTrackTitle(comp, language)}
                          </div>
                          <div className="truncate text-[8.5px] text-slate-400">
                            {comp.blockCount > 0
                              ? `${comp.blockCount}× ${comp.fixtureNames[0] ?? ''}`
                              : comp.alwaysAvailable
                              ? 'Show Track'
                              : ui.noFixturesPlaced}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleTrackFlag('mutedTracks', comp.trackId)}
                          title={`Mute ${comp.label}`}
                          aria-pressed={isMuted}
                          aria-label={`Mute ${comp.label}`}
                          className={`w-5 h-5 rounded text-[9px] font-mono-tabular font-bold border flex items-center justify-center cursor-pointer ${
                            isMuted
                              ? 'bg-rose-500/80 border-rose-300 text-white'
                              : 'bg-black/40 hover:bg-white/10 border-white/10 text-slate-400'
                          }`}
                        >
                          M
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleTrackFlag('soloTracks', comp.trackId)}
                          title={`Solo ${comp.label}`}
                          aria-pressed={isSolo}
                          aria-label={`Solo ${comp.label}`}
                          className={`w-5 h-5 rounded text-[9px] font-mono-tabular font-bold border flex items-center justify-center cursor-pointer ${
                            isSolo
                              ? 'bg-amber-400 border-amber-200 text-slate-950'
                              : 'bg-black/40 hover:bg-white/10 border-white/10 text-slate-400'
                          }`}
                        >
                          S
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleTrackFlag('lockedTracks', comp.trackId)}
                          title={isLocked ? `Unlock ${comp.label}` : `Lock ${comp.label}`}
                          aria-pressed={isLocked}
                          aria-label={`Lock ${comp.label}`}
                          className={`w-5 h-5 rounded border flex items-center justify-center cursor-pointer ${
                            isLocked
                              ? 'bg-amber-500/25 border-amber-400/60 text-amber-300'
                              : 'bg-black/40 hover:bg-white/10 border-white/10 text-slate-400'
                          }`}
                        >
                          {isLocked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5 opacity-70" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddComponentClip(comp.trackId)}
                          title={`Add clip to ${comp.label}`}
                          aria-label={`Add clip to ${comp.label}`}
                          className="w-5 h-5 rounded bg-white/8 hover:bg-cyan-500/30 border border-white/12 text-slate-200 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Interactive Timeline Tracks */}
              <div ref={tracksAreaRef} className="relative flex-1 min-w-0">
                {/* Cue Markers + Musical Beat Grid Ruler & Waveform (continuous drag scrub) */}
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Timeline playhead position"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(duration)}
                  aria-valuenow={Math.round(playheadSec)}
                  onPointerDown={startRulerScrub}
                  className="relative h-12 bg-[#070b13] border-b border-white/12 cursor-ew-resize overflow-hidden touch-none"
                >
                  {/* Beat sub-ticks */}
                  {beatGrid.beats.map((bt) => (
                    <div
                      key={`bt-${bt}`}
                      style={{ left: `${(bt / duration) * 100}%` }}
                      className="absolute bottom-0 h-2 border-l border-white/12 pointer-events-none"
                    />
                  ))}
                  {/* Bar grid lines + labels */}
                  {beatGrid.bars.map(({ sec, barNum }) => {
                    const showLabel = timelineZoom >= 1.5 || beatGrid.bars.length <= 10 || barNum % 2 === 1;
                    return (
                      <div
                        key={`bar-${barNum}`}
                        style={{ left: `${(sec / duration) * 100}%` }}
                        className="absolute top-3.5 bottom-0 border-l border-white/15 pointer-events-none"
                      >
                        {showLabel && (
                          <span className="text-[8.5px] font-mono-tabular text-slate-400 pl-1">
                            {timeFormat === 'beats' ? `B${barNum}` : formatTimecode(sec).slice(0, 5)}
                          </span>
                        )}
                      </div>
                    );
                  })}

                  {/* Cue Markers Bar */}
                  {(show.markers ?? []).map((mk) => (
                    <div
                      key={mk.id}
                      style={{
                        left: `${Math.max(0, Math.min(97, (mk.timeSec / duration) * 100))}%`,
                        borderColor: mk.color,
                        backgroundColor: `${mk.color}25`,
                      }}
                      onPointerDown={(ev) => ev.stopPropagation()}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onSeek(mk.timeSec);
                      }}
                      title={`${mk.label} @ ${formatClock(mk.timeSec)}`}
                      className="group/mk absolute top-0.5 z-20 h-3.5 px-1 rounded-xs border text-[8px] font-mono-tabular font-bold text-white flex items-center gap-0.5 cursor-pointer hover:z-30"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: mk.color }}
                      />
                      <span className="whitespace-nowrap leading-none">{mk.label}</span>
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          handleDeleteMarker(mk.id);
                        }}
                        aria-label={`Delete marker ${mk.label}`}
                        className="hidden group-hover/mk:inline-flex items-center justify-center text-rose-300 hover:text-white ml-0.5 cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))}

                  {/* Audio Waveform */}
                  <div className="absolute inset-x-0 bottom-0.5 h-6 flex items-end gap-px px-0.5 pointer-events-none opacity-80">
                    {bars.map((amp, idx) => {
                      const pct = (idx / bars.length) * 100;
                      const passed = pct <= playheadPct;
                      return (
                        <div
                          key={idx}
                          className="flex-1 rounded-t-xs"
                          style={{
                            height: `${Math.max(10, Math.round(amp * 100))}%`,
                            backgroundColor: passed ? '#22d3ee' : 'rgba(148,163,184,0.34)',
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Component Tracks with CapCut-style draggable & trimmable clips + SVG Fade Ramps */}
                {orderedComponents.map((comp) => {
                  const trackCues = show.cues
                    .filter((c) => c.track === comp.trackId)
                    .sort((a, b) => a.timeSec - b.timeSec);
                  const laneEnds: number[] = [];
                  const placed = trackCues.map((cue) => {
                    const startPct = (cue.timeSec / duration) * 100;
                    const durPct = ((cue.durationSec ?? 2.5) / duration) * 100;
                    const widthPct = Math.max(5, durPct, cue.label.length * 0.45 + 1.5);
                    let lane = laneEnds.findIndex((end) => startPct >= end + 0.3);
                    if (lane === -1) lane = laneEnds.length;
                    const clampedLane = lane % 3;
                    laneEnds[clampedLane] = Math.max(
                      laneEnds[clampedLane] ?? 0,
                      startPct + widthPct
                    );
                    return { cue, startPct, widthPct, lane: clampedLane };
                  });
                  const laneCount = Math.max(1, Math.min(3, laneEnds.length));
                  const rowHeightPx = laneCount === 1 ? 40 : laneCount === 2 ? 56 : 74;
                  const trackActive = isTrackActiveInShow(show, comp.trackId);
                  const trackLocked = isTrackLockedInShow(show, comp.trackId);

                  return (
                    <div
                      key={comp.trackId}
                      onClick={handleScrub}
                      style={{ height: `${rowHeightPx}px` }}
                      className={`relative border-b border-white/8 cursor-pointer overflow-hidden transition-opacity ${
                        trackActive ? 'opacity-100 bg-[#090e18] hover:bg-[#0c1321]' : 'opacity-40 bg-[#060910]'
                      }`}
                    >
                      {beatGrid.beats.map((bt) => (
                        <div
                          key={`b-${bt}`}
                          style={{ left: `${(bt / duration) * 100}%` }}
                          className="absolute top-0 bottom-0 border-l border-white/[0.03] pointer-events-none"
                        />
                      ))}
                      {beatGrid.bars.map(({ sec, barNum }) => (
                        <div
                          key={`bar-${barNum}`}
                          style={{ left: `${(sec / duration) * 100}%` }}
                          className="absolute top-0 bottom-0 border-l border-white/[0.07] pointer-events-none"
                        />
                      ))}
                      {(show.markers ?? []).map((mk) => (
                        <div
                          key={`ml-${mk.id}`}
                          style={{ left: `${(mk.timeSec / duration) * 100}%`, borderColor: `${mk.color}33` }}
                          className="absolute top-0 bottom-0 border-l border-dashed pointer-events-none"
                        />
                      ))}

                      {placed.length === 0 && (
                        <div className="absolute inset-0 flex items-center pl-3 pointer-events-none">
                          <span className="text-[9.5px] text-slate-600 italic">
                            {ui.emptyTrackHint}
                          </span>
                        </div>
                      )}

                      {placed.map(({ cue, startPct, widthPct, lane }) => {
                        const leftPct = Math.max(0, Math.min(96, startPct));
                        const clampedW = Math.min(100 - leftPct, widthPct);
                        const isSel = cue.id === selectedCueId;
                        const cueDur = Math.max(0.4, cue.durationSec ?? 2.5);
                        const isUnderPlayhead =
                          playheadSec >= cue.timeSec - 0.02 && playheadSec < cue.timeSec + cueDur;
                        const topPx = laneCount === 1 ? 6 : 4 + lane * 22;
                        const chipH = laneCount === 1 ? 'h-[28px]' : 'h-[21px]';
                        const fadePct =
                          cue.fadeSec && cue.fadeSec > 0
                            ? Math.min(100, Math.max(6, Math.round((cue.fadeSec / cueDur) * 100)))
                            : 0;
                        return (
                          <div
                            key={cue.id}
                            role="button"
                            tabIndex={0}
                            onPointerDown={(ev) => startClipGesture(ev, cue, 'move')}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              if (didDragClipRef.current) return;
                              setSelectedCueId(cue.id);
                              onSeek(cue.timeSec);
                              if (autoPreview && onPreviewPatch) {
                                const patch = resolveEffectiveConsolePatchForCue(cue);
                                if (Object.keys(patch).length > 0 || cue.ledUseMedia !== undefined) {
                                  onPreviewPatch(patch, cue.ledUseMedia);
                                }
                              }
                            }}
                            onDoubleClick={(ev) => {
                              ev.stopPropagation();
                              setSelectedCueId(cue.id);
                              setMobileTab('inspector');
                            }}
                            onKeyDown={(ev) => {
                              if (ev.key === 'Enter' || ev.key === ' ') {
                                ev.preventDefault();
                                setSelectedCueId(cue.id);
                                onSeek(cue.timeSec);
                              }
                            }}
                            title={`${cue.label} (${formatClock(cue.timeSec)} · ${cueDur.toFixed(1)}s)`}
                            style={{
                              left: `${leftPct}%`,
                              width: `${clampedW}%`,
                              top: `${topPx}px`,
                              borderColor: cue.color,
                              backgroundColor: isSel ? cue.color : `${cue.color}28`,
                              color: isSel ? '#020617' : '#f8fafc',
                              boxShadow: isSel
                                ? `0 0 12px ${cue.color}88`
                                : isUnderPlayhead
                                ? `0 0 8px ${cue.color}55, inset 3px 0 0 ${cue.color}`
                                : `inset 3px 0 0 ${cue.color}`,
                            }}
                            className={`group absolute ${chipH} px-2 rounded-[5px] border text-[9.5px] leading-none font-bold whitespace-nowrap overflow-hidden text-ellipsis transition-shadow flex items-center justify-between gap-1 ${
                              trackLocked ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
                            } ${
                              isSel
                                ? 'z-20 ring-1 ring-white'
                                : isUnderPlayhead
                                ? 'z-[15] ring-1 ring-cyan-300/60'
                                : 'z-10 hover:z-20'
                            }`}
                          >
                            {/* Visual Fade-In Ramp SVG Overlay */}
                            {fadePct > 0 && (
                              <svg
                                aria-hidden="true"
                                preserveAspectRatio="none"
                                viewBox="0 0 100 100"
                                style={{ width: `${fadePct}%` }}
                                className="absolute left-0 top-0 bottom-0 h-full pointer-events-none opacity-45"
                              >
                                <polygon points="0,0 100,0 0,100" fill="#020617" />
                                <line
                                  x1="0"
                                  y1="100"
                                  x2="100"
                                  y2="0"
                                  stroke="rgba(255,255,255,0.8)"
                                  strokeWidth="4"
                                />
                              </svg>
                            )}

                            {/* Left Edge Trim Handle */}
                            {!trackLocked && (
                              <span
                                onPointerDown={(ev) => startClipGesture(ev, cue, 'trim-left')}
                                onClick={(ev) => ev.stopPropagation()}
                                title="Trim Start"
                                className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize touch-none hover:bg-white/35 z-10"
                              />
                            )}
                            <span className="truncate pointer-events-none relative z-[1]">{cue.label}</span>
                            {cue.fadeSec && cue.fadeSec > 0 && clampedW >= 9 ? (
                              <span
                                className={`text-[8px] font-mono-tabular shrink-0 px-1 rounded pointer-events-none relative z-[1] ${
                                  isSel ? 'bg-black/20 text-slate-950' : 'bg-black/40 text-slate-300'
                                }`}
                              >
                                F{cue.fadeSec}s
                              </span>
                            ) : null}
                            {/* Right Edge Trim Handle */}
                            {!trackLocked && (
                              <span
                                onPointerDown={(ev) => startClipGesture(ev, cue, 'trim-right')}
                                onClick={(ev) => ev.stopPropagation()}
                                title="Trim Duration"
                                className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize touch-none hover:bg-white/35 z-10"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}

                {/* Live Playhead Needle */}
                <div
                  style={{ left: `${playheadPct}%` }}
                  className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)] z-30"
                >
                  <div className="w-2.5 h-2.5 -ml-1 bg-rose-400 rotate-45 -mt-1" />
                </div>
              </div>
            </div>
          </div>

          {/* GRANDMA3-STYLE CUE SHEET TABLE VIEW */}
          <div
            className={`flex-1 min-h-0 overflow-auto console-scroll bg-[#080c15] ${
              mobileTab === 'cuesheet' ? 'flex flex-col' : 'hidden'
            } ${viewMode === 'cuesheet' ? 'lg:flex lg:flex-col' : 'lg:hidden'}`}
          >
            {show.cues.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-xs text-slate-400 gap-2">
                <Table2 className="w-6 h-6 text-cyan-400/60" />
                <p>{ui.emptyCueSheet}</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-[10.5px] sm:text-[11px]">
                <thead className="sticky top-0 z-10 bg-[#0d1320] border-b border-white/15 text-[9px] sm:text-[9.5px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-2 px-1.5 sm:px-2 font-mono-tabular">#</th>
                    <th className="py-2 px-1.5 sm:px-2">{ui.colTime}</th>
                    <th className="py-2 px-1.5 sm:px-2 hidden sm:table-cell">{ui.colTrack}</th>
                    <th className="py-2 px-1.5 sm:px-2">{ui.colName}</th>
                    <th className="py-2 px-1.5 sm:px-2 font-mono-tabular">{ui.colDur}</th>
                    <th className="py-2 px-1.5 sm:px-2 font-mono-tabular hidden sm:table-cell">{ui.colFade}</th>
                    <th className="py-2 px-1.5 sm:px-2 text-right">{ui.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {sortTimelineCues(show.cues).map((cue, idx) => {
                    const isSel = cue.id === selectedCueId;
                    const trackMeta = TIMELINE_TRACKS.find((t) => t.id === cue.track);
                    const trackNameText = trackMeta ? getTrackTitle(trackMeta, language) : cue.track;
                    const cueLocked = isTrackLockedInShow(show, cue.track);
                    const cueActive = isTrackActiveInShow(show, cue.track);
                    return (
                      <tr
                        key={cue.id}
                        onClick={() => {
                          setSelectedCueId(cue.id);
                          onSeek(cue.timeSec);
                          if (autoPreview && onPreviewPatch) {
                            const patch = resolveEffectiveConsolePatchForCue(cue);
                            if (Object.keys(patch).length > 0 || cue.ledUseMedia !== undefined) {
                              onPreviewPatch(patch, cue.ledUseMedia);
                            }
                          }
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSel
                            ? 'bg-cyan-500/18 text-white'
                            : 'hover:bg-white/[0.04] text-slate-200'
                        } ${!cueActive ? 'opacity-45' : ''}`}
                      >
                        <td className="py-1.5 px-1.5 sm:px-2 font-mono-tabular text-slate-400">{idx + 1}</td>
                        <td className="py-1.5 px-1.5 sm:px-2 font-mono-tabular text-cyan-300 font-semibold whitespace-nowrap" dir="ltr">
                          {formatClock(cue.timeSec)}
                        </td>
                        <td className="py-1.5 px-1.5 sm:px-2 whitespace-nowrap hidden sm:table-cell">
                          <span className="inline-flex items-center gap-1 text-[10px]">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: trackMeta?.accent ?? cue.color }}
                            />
                            <span>{trackNameText}</span>
                            {cueLocked && <Lock className="w-2.5 h-2.5 text-amber-400" />}
                          </span>
                        </td>
                        <td className="py-1.5 px-1.5 sm:px-2 font-bold">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-xs shrink-0"
                              style={{ backgroundColor: cue.color }}
                            />
                            <span className="truncate max-w-[100px] sm:max-w-[155px]">{cue.label}</span>
                            {cueLocked && <Lock className="w-2.5 h-2.5 text-amber-400 sm:hidden shrink-0" />}
                          </span>
                        </td>
                        <td className="py-1.5 px-1.5 sm:px-2 font-mono-tabular text-slate-300 whitespace-nowrap" dir="ltr">
                          {(cue.durationSec ?? 2.5).toFixed(1)}s
                        </td>
                        <td className="py-1.5 px-1.5 sm:px-2 font-mono-tabular text-slate-400 hidden sm:table-cell whitespace-nowrap" dir="ltr">
                          {cue.fadeSec ? `${cue.fadeSec.toFixed(1)}s` : '—'}
                        </td>
                        <td className="py-1.5 px-1.5 sm:px-2 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                setSelectedCueId(cue.id);
                                onSeek(cue.timeSec);
                                onFireCueNow(cue);
                              }}
                              className="px-1.5 sm:px-2 py-0.5 rounded bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/50 text-emerald-200 text-[10px] font-bold cursor-pointer"
                            >
                              {ui.goBtn}
                            </button>
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                setSelectedCueId(cue.id);
                                setMobileTab('inspector');
                              }}
                              aria-label={ui.inspectorTab}
                              className="lg:hidden px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 text-[10px] font-bold cursor-pointer"
                            >
                              <Sliders className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                handleDeleteCue(cue.id);
                              }}
                              disabled={cueLocked}
                              aria-label={ui.deleteBtn}
                              className="p-1 rounded bg-rose-500/15 hover:bg-rose-500/35 disabled:opacity-25 text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* CLIP PARAMETER INSPECTOR ("Live Console Before Live") */}
        <div
          className={`lg:col-span-5 min-h-0 flex flex-col bg-[#090e18] overflow-y-auto console-scroll p-2.5 ${
            mobileTab !== 'inspector' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-white/10 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileTab('tracks')}
                className="lg:hidden px-2 py-1 rounded bg-cyan-500 text-slate-950 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3 h-3" />
                <span>{ui.doneBack}</span>
              </button>
              <span className="font-display text-[11px] font-bold uppercase tracking-wider text-amber-300">
                {ui.inspectorTab}
              </span>
            </div>
            <label className="flex items-center gap-1.5 text-[10px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoPreview}
                onChange={(e) => setAutoPreview(e.target.checked)}
                className="accent-cyan-400"
              />
              <span>{ui.autoPreview}</span>
            </label>
          </div>

          {selectedCue && selectedTrackLocked && (
            <div className="mb-2 px-2.5 py-1.5 rounded-md bg-amber-500/15 border border-amber-400/50 text-amber-200 text-[11px] font-semibold flex items-center gap-2 shrink-0">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>{ui.trackLockedBanner}</span>
            </div>
          )}

          {selectedCue ? (
            <div className={selectedTrackLocked ? 'opacity-65 pointer-events-none' : ''}>
              {renderInspectorControls(selectedCue)}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-4 gap-3 text-slate-400">
              <Sliders className="w-7 h-7 text-cyan-400/60" />
              <p className="text-xs leading-relaxed max-w-sm">{ui.selectHint}</p>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {orderedComponents.slice(0, 5).map((comp) => (
                  <button
                    key={comp.trackId}
                    type="button"
                    onClick={() => handleAddComponentClip(comp.trackId)}
                    className="px-2.5 py-1.5 rounded-md bg-white/8 hover:bg-white/16 border border-white/15 text-[11px] font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: comp.accent }}
                    />
                    <span>+ {getTrackTitle(comp, language)}</span>
                  </button>
                ))}
              </div>
              {groundPyroCount === 0 && onQuickPlacePyro && (
                <button
                  type="button"
                  onClick={onQuickPlacePyro}
                  className="px-3 py-1.5 rounded-md bg-orange-500/20 hover:bg-orange-500/35 border border-orange-400/50 text-orange-200 text-[11px] font-bold cursor-pointer"
                >
                  {ui.placePyroRigBtn}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4. Footer Hint */}
      <div className="px-3 py-1 bg-[#070a11] border-t border-white/8 flex items-center justify-between text-[10px] text-slate-400 shrink-0">
        <span className="truncate">
          {show.cues.length} cues · {ui.footerHint}
        </span>
        <span className="font-mono-tabular text-slate-500 hidden sm:inline">
          CDBPRO Timecode Studio
        </span>
      </div>
    </section>
  );
};
