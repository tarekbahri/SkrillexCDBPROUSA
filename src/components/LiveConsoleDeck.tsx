import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  CloudFog,
  Crosshair,
  EyeOff,
  Film,
  Flame,
  FolderOpen,
  Home,
  Landmark,
  Lightbulb,
  LogOut,
  Maximize2,
  Mic,
  Minimize2,
  Music,
  Pause,
  Play,
  Power,
  Radio,
  RefreshCw,
  Save,
  Smartphone,
  Sparkles,
  Speaker,
  TrendingUp,
  Type,
  Upload,
  Usb,
  Video,
  Volume2,
  Wifi,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { LED_MEDIA_FILE_ACCEPT, formatMediaFileSize } from '../utils/ledMediaHelpers';
import { FADE_TIME_OPTIONS } from '../utils/builderProTools';
import {
  COLOR_PALETTES,
  CONTROL_HUB_PRESETS,
  LASER_COLOR_BANKS,
  LED_COLOR_BANKS,
  LIGHT_COLOR_BANKS,
  type AppMode,
  type AudioStatus,
  type BeamLightColorBankId,
  type CameraPresetId,
  type ConsoleState,
  type ControlSystemId,
  type ControllerSoundOutput,
  type CueSnapshot,
  type DmxGroupId,
  type LaserColorBankId,
  type LaserPattern,
  type LedMediaState,
  type LedWallColorBankId,
  type LedWallConfig,
  type VjStreamStatus,
} from '../types/stage';
import { HOME_AIM_RESET_PATCH } from '../stage/fxSetupHelpers';
import { computeTapTempoBpm } from '../stage/laserOcclusion';
import type { DualConnectionStatus, DualScreenRole } from '../sync/DualScreenPeer';

interface LiveConsoleDeckProps {
  consoleState: ConsoleState;
  onChangeConsole: (patch: Partial<ConsoleState>) => void;
  onLiveChangeConsole?: (patch: Partial<ConsoleState>) => void;
  onTogglePower: () => void;
  activeCamPreset?: CameraPresetId;
  onSelectCameraPreset?: (id: CameraPresetId) => void;
  onOpenCamPathSetup?: () => void;
  onLoadCue?: (cue: CueSnapshot) => void;
  onSaveCue?: (slotId: number, name: string) => void;
  placedControlHubs?: ControlSystemId[];
  // LED Video Wall Media & Live VJ Stream (PeerJS)
  ledConfig: LedWallConfig;
  ledMediaState: LedMediaState;
  vjStreamStatus: VjStreamStatus;
  vjStreamCode: string;
  vjStreamError: string | null;
  onChangeLedConfig: (patch: Partial<LedWallConfig>) => void;
  onUploadLedMedia: (file: File) => void;
  onClearLedMedia?: () => void;
  onConnectVjStream: (code: string) => void;
  onDisconnectVjStream: () => void;
  // Track Deck
  audioStatus: AudioStatus;
  playbackCurrentTime: number;
  playbackDuration: number;
  soundOutput: ControllerSoundOutput;
  onUploadMusic: (file: File) => void;
  onToggleAudioPlayPause: () => void;
  onSeekAudio: (seconds: number) => void;
  onChangeSoundOutput: (next: ControllerSoundOutput) => void;
  // Auto-DJ Mic Sync & Mobile 3D Preview
  onToggleAutoDj?: () => void;
  mobilePreviewOpen?: boolean;
  onToggleMobilePreview?: () => void;
  mobilePreviewNode?: React.ReactNode;
  // Project Manager
  onOpenSaveProject: () => void;
  onOpenLoadProject: () => void;
  onOpenStageSets?: () => void;
  // Dual Screen & Navigation
  dualRole: DualScreenRole;
  dualStatus: DualConnectionStatus;
  dualRoomCode: string;
  isControllerLinked: boolean;
  onOpenDualScreen: () => void;
  onResyncStage: () => void;
  onDisconnectDual: () => void;
  onChangeMode?: (mode: AppMode) => void;
  onOpenHome?: () => void;
  // Cue Fade & Pro Tools Shortcuts
  cueFadeSec?: number;
  onChangeCueFadeSec?: (sec: number) => void;
  onGoNextCue?: () => void;
  onGoPrevCue?: () => void;
  onOpenTimeline?: () => void;
  onOpenMidi?: () => void;
  onOpenRecorder?: () => void;
  isRecording?: boolean;
}

const LASER_PATTERNS: Array<{
  id: LaserPattern;
  label: string;
}> = [
  { id: 'fan', label: 'Flat Fan' },
  { id: 'x_beams', label: 'X-Beams' },
  { id: 'tunnel', label: '3D Tunnel' },
  { id: 'liquid_sky', label: 'Liquid Sky' },
  { id: 'grid_3d', label: '3D Grid' },
  { id: 'parallel_curtain', label: 'BeamBar Wall' },
  { id: 'ivl_curtain', label: 'IVL Curtain' },
  { id: 'cone', label: 'Cones' },
  { id: 'logo_text', label: 'Logo / Text' },
  { id: 'double_helix', label: 'Double Helix / DNA' },
  { id: 'prism_starburst', label: 'Prism Starburst' },
  { id: 'sine_wave_sheet', label: 'Sine Wave Sheet' },
  { id: 'sky_pillars', label: 'Sky Pillars' },
  { id: 'cross_matrix', label: 'Cross-Matrix' },
  { id: 'kaleidoscope', label: 'Kaleidoscope' },
  { id: 'single_beam', label: 'Laser Gun' },
];

const LASER_COLOR_SWATCHES: LaserColorBankId[] = [
  'toxic_green',
  'crimson_red',
  'royal_blue',
  'cyber_cyan',
  'uv_purple',
  'gold',
  'white',
];

const LIGHT_COLOR_SWATCHES: BeamLightColorBankId[] = [
  'pure_white',
  'warm_tungsten',
  'ice_blue',
  'deep_red',
  'electric_purple',
  'amber',
  'cyan',
  'color_chase',
];

const LED_COLOR_SWATCHES: LedWallColorBankId[] = [
  'original',
  'cyber_cyan',
  'crimson_red',
  'toxic_green',
  'electric_purple',
  'pure_white',
  'gold',
  'rgb_spectrum',
];

const DMX_CHANNELS: Array<{
  id: DmxGroupId;
  btnNum: 1 | 2 | 3 | 4;
  dotClass: string;
  activeClass: string;
}> = [
  {
    id: 'A',
    btnNum: 1,
    dotClass: 'bg-cyan-400 shadow-[0_0_6px_#22d3ee]',
    activeClass: 'bg-[#122632] border-cyan-400/75 text-cyan-100',
  },
  {
    id: 'B',
    btnNum: 2,
    dotClass: 'bg-amber-400 shadow-[0_0_6px_#fbbf24]',
    activeClass: 'bg-[#282010] border-amber-400/75 text-amber-100',
  },
  {
    id: 'C',
    btnNum: 3,
    dotClass: 'bg-emerald-400 shadow-[0_0_6px_#34d399]',
    activeClass: 'bg-[#112620] border-emerald-400/75 text-emerald-100',
  },
  {
    id: 'D',
    btnNum: 4,
    dotClass: 'bg-fuchsia-400 shadow-[0_0_6px_#e879f9]',
    activeClass: 'bg-[#2a1333] border-fuchsia-400/75 text-fuchsia-100',
  },
];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

interface VerticalFaderProps {
  label: string;
  value: number;
  accentHex: string;
  onChange: (next: number) => void;
  onLiveChange?: (next: number) => void;
}

const VerticalFader: React.FC<VerticalFaderProps> = ({
  label,
  value,
  accentHex,
  onChange,
  onLiveChange,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);
  const capRef = useRef<HTMLDivElement | null>(null);
  const pctRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const latestValRef = useRef(value);

  const applyDomVisual = (val: number) => {
    const pct = Math.round(val * 100);
    if (pctRef.current) pctRef.current.textContent = `${pct}%`;
    if (fillRef.current) fillRef.current.style.height = `${pct}%`;
    if (capRef.current) capRef.current.style.top = `calc(${(1 - val) * 78 + 11}%)`;
    if (trackRef.current) trackRef.current.setAttribute('aria-valuenow', String(pct));
  };

  useEffect(() => {
    if (!draggingRef.current) {
      latestValRef.current = value;
      applyDomVisual(value);
    }
  }, [value]);

  const updateFromClientY = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.height <= 0) return;
    const ratio = 1 - (clientY - rect.top) / rect.height;
    const clamped = Number(Math.max(0, Math.min(1, ratio)).toFixed(3));
    latestValRef.current = clamped;
    applyDomVisual(clamped);
    (onLiveChange ?? onChange)(clamped);
  };

  const pct = Math.round(value * 100);

  return (
    <div className="h-full min-h-0 flex flex-col items-center gap-0.5 select-none">
      <div
        ref={pctRef}
        className="w-full py-0.5 rounded bg-[#050608] border border-white/10 font-mono-tabular text-[8px] sm:text-[9.5px] font-bold text-slate-100 text-center shrink-0 leading-none"
      >
        {pct}%
      </div>

      <div
        ref={trackRef}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientY(e.clientY);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          updateFromClientY(e.clientY);
        }}
        onPointerUp={() => {
          if (!draggingRef.current) return;
          draggingRef.current = false;
          onChange(latestValRef.current);
        }}
        onPointerCancel={() => {
          if (!draggingRef.current) return;
          draggingRef.current = false;
          onChange(latestValRef.current);
        }}
        role="slider"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            onChange(Math.min(1, Number((value + 0.05).toFixed(3))));
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            onChange(Math.max(0, Number((value - 0.05).toFixed(3))));
          }
        }}
        className="relative flex-1 min-h-[40px] w-full max-w-[38px] rounded-md bg-[#050608] border border-white/12 shadow-[inset_0_2px_8px_rgba(0,0,0,0.9)] flex items-center justify-center touch-none cursor-ns-resize overflow-hidden"
      >
        <div className="absolute inset-y-1.5 left-0.5 flex flex-col justify-between pointer-events-none">
          {[0, 1, 2, 3, 4].map((t) => (
            <span key={t} className="w-1 h-px bg-white/20" />
          ))}
        </div>
        <div className="absolute inset-y-1.5 right-0.5 flex flex-col justify-between pointer-events-none">
          {[0, 1, 2, 3, 4].map((t) => (
            <span key={t} className="w-1 h-px bg-white/20" />
          ))}
        </div>

        <div className="relative w-1.5 h-[calc(100%-10px)] rounded-full bg-[#020304] border border-white/10 overflow-hidden pointer-events-none">
          <div
            ref={fillRef}
            className="absolute inset-x-0 bottom-0 rounded-full"
            style={{
              height: `${pct}%`,
              background: accentHex,
              boxShadow: `0 0 8px ${accentHex}`,
            }}
          />
        </div>

        <div
          ref={capRef}
          className="absolute left-0.5 right-0.5 h-3.5 sm:h-4 -translate-y-1/2 rounded bg-gradient-to-b from-[#3f4656] via-[#222731] to-[#13161d] border border-white/25 shadow-[0_2px_6px_rgba(0,0,0,0.9)] flex items-center justify-center pointer-events-none"
          style={{
            top: `calc(${(1 - value) * 78 + 11}%)`,
          }}
        >
          <span
            className="w-3.5 sm:w-4 h-[2px] rounded-full"
            style={{ background: accentHex, boxShadow: `0 0 6px ${accentHex}` }}
          />
        </div>
      </div>

      <span className="font-display text-[6.5px] lg:text-[8.5px] font-bold tracking-tight lg:tracking-wider text-slate-300 uppercase whitespace-nowrap shrink-0 max-w-full truncate leading-none">
        {label}
      </span>
    </div>
  );
};

export const LiveConsoleDeck: React.FC<LiveConsoleDeckProps> = ({
  consoleState,
  onChangeConsole,
  onLiveChangeConsole,
  onTogglePower,
  activeCamPreset,
  onSelectCameraPreset,
  onLoadCue,
  onSaveCue,
  ledConfig,
  ledMediaState,
  vjStreamStatus,
  vjStreamCode,
  vjStreamError,
  onChangeLedConfig,
  onUploadLedMedia,
  onClearLedMedia,
  onConnectVjStream,
  onDisconnectVjStream,
  audioStatus,
  playbackCurrentTime,
  playbackDuration,
  soundOutput,
  onUploadMusic,
  onToggleAudioPlayPause,
  onSeekAudio,
  onChangeSoundOutput,
  onOpenSaveProject,
  onOpenLoadProject,
  onOpenStageSets,
  onToggleAutoDj,
  mobilePreviewOpen = false,
  onToggleMobilePreview,
  mobilePreviewNode,
  dualRole,
  dualStatus,
  dualRoomCode,
  isControllerLinked,
  onOpenDualScreen,
  onResyncStage,
  onDisconnectDual,
  onChangeMode,
  onOpenHome,
  onOpenCamPathSetup,
  placedControlHubs = [],
  cueFadeSec = 1.5,
  onChangeCueFadeSec,
  onGoNextCue,
  onGoPrevCue,
  onOpenTimeline,
  onOpenMidi,
  onOpenRecorder,
  isRecording = false,
}) => {
  const { t } = useI18n();
  const sectionRef = useRef<HTMLElement | null>(null);
  const padRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const coordsRef = useRef<HTMLSpanElement | null>(null);
  const padDraggingRef = useRef(false);
  const latestPadRef = useRef({
    pan: consoleState.moverPanOffset,
    tilt: consoleState.moverTiltOffset,
  });
  const musicInputRef = useRef<HTMLInputElement | null>(null);
  const ledMediaInputRef = useRef<HTMLInputElement | null>(null);
  const [vjCodeInput, setVjCodeInput] = useState<string>(vjStreamCode || '');
  const [scrubbingTime, setScrubbingTime] = useState<number | null>(null);

  useEffect(() => {
    if (vjStreamCode) setVjCodeInput(vjStreamCode);
  }, [vjStreamCode]);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [immersiveFallback, setImmersiveFallback] = useState<boolean>(false);
  const [cueSaveArmed, setCueSaveArmed] = useState<boolean>(false);

  // Show Macro: 4-second Build-Up state, Heavy Drop burst timer, Mega Smoke & Fireworks flash, HOME glide
  const [buildupActive, setBuildupActive] = useState<boolean>(false);
  const [buildupProgress, setBuildupProgress] = useState<number>(0);
  const [homeRamping, setHomeRamping] = useState<boolean>(false);
  const [dropFlashActive, setDropFlashActive] = useState<boolean>(false);
  const [fwFlashActive, setFwFlashActive] = useState<boolean>(false);
  const [tapFlash, setTapFlash] = useState<boolean>(false);
  const tapTimestampsRef = useRef<number[]>([]);
  const tapFlashTimerRef = useRef<number | null>(null);
  const buildupRafRef = useRef<number | null>(null);
  const homeRampRafRef = useRef<number | null>(null);
  const buildupDownTimeRef = useRef<number>(0);
  const buildupWasActiveAtDownRef = useRef<boolean>(false);
  const megaSmokeDownTimeRef = useRef<number>(0);
  const megaSmokeWasActiveRef = useRef<boolean>(false);
  const dropTimerRef = useRef<number | null>(null);
  const fwTimerRef = useRef<number | null>(null);
  const consoleStateLatestRef = useRef<ConsoleState>(consoleState);
  consoleStateLatestRef.current = consoleState;

  const liveChange = onLiveChangeConsole ?? onChangeConsole;
  const handleTapTempo = () => {
    const now = performance.now();
    const prev = tapTimestampsRef.current;
    const pruned = prev.length > 0 && now - prev[prev.length - 1] > 2100 ? [] : prev.slice(-7);
    pruned.push(now);
    tapTimestampsRef.current = pruned;
    setTapFlash(true);
    if (tapFlashTimerRef.current !== null) window.clearTimeout(tapFlashTimerRef.current);
    tapFlashTimerRef.current = window.setTimeout(() => setTapFlash(false), 120);
    const bpm = computeTapTempoBpm(pruned, 60, 200);
    if (bpm !== null) {
      onChangeConsole({
        tiltBeatBpm: bpm,
        autoDjDetectedBpm: bpm,
      });
    }
  };
  const hasAudioTrack = audioStatus.source === 'file' && Boolean(audioStatus.trackName);
  const displayTime = scrubbingTime !== null ? scrubbingTime : playbackCurrentTime;
  const maxDuration = playbackDuration > 0 ? playbackDuration : 100;

  const anyLaserActive =
    consoleState.activeGroups.allLasers ||
    consoleState.activeGroups.ivlCurtains ||
    consoleState.activeGroups.skyLasers ||
    consoleState.activeGroups.beamBars;

  useEffect(() => {
    const syncFsState = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const active = Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
      setIsFullscreen(active);
      if (active) setImmersiveFallback(false);
    };
    document.addEventListener('fullscreenchange', syncFsState);
    document.addEventListener('webkitfullscreenchange', syncFsState);
    return () => {
      document.removeEventListener('fullscreenchange', syncFsState);
      document.removeEventListener('webkitfullscreenchange', syncFsState);
    };
  }, []);

  const handleToggleFullscreen = async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const target = (sectionRef.current ?? document.documentElement) as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    try {
      const currentlyFs = Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
      if (currentlyFs) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
        setImmersiveFallback(false);
      } else if (target.requestFullscreen) {
        await target.requestFullscreen();
      } else if (target.webkitRequestFullscreen) {
        await target.webkitRequestFullscreen();
      } else {
        window.scrollTo(0, 1);
        setImmersiveFallback((prev) => !prev);
      }
    } catch {
      window.scrollTo(0, 1);
      setImmersiveFallback((prev) => !prev);
    }
  };

  const applyPadDomVisual = (pan: number, tilt: number) => {
    if (dotRef.current) {
      dotRef.current.style.left = `${(pan * 0.5 + 0.5) * 100}%`;
      dotRef.current.style.top = `${(tilt * 0.5 + 0.5) * 100}%`;
    }
    if (coordsRef.current) {
      coordsRef.current.textContent = `X:${Math.round(pan * 100)} Y:${Math.round(tilt * 100)}`;
    }
  };

  useEffect(() => {
    if (!padDraggingRef.current) {
      latestPadRef.current = {
        pan: consoleState.moverPanOffset,
        tilt: consoleState.moverTiltOffset,
      };
      applyPadDomVisual(consoleState.moverPanOffset, consoleState.moverTiltOffset);
    }
  }, [consoleState.moverPanOffset, consoleState.moverTiltOffset]);

  const updatePanTiltFromPointer = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const pan = Number(((nx - 0.5) * 2).toFixed(2));
    const tilt = Number(((ny - 0.5) * 2).toFixed(2));
    latestPadRef.current = { pan, tilt };
    applyPadDomVisual(pan, tilt);
    liveChange({ moverPanOffset: pan, moverTiltOffset: tilt });
  };

  const handleToggleAllLasers = () => {
    const next = !anyLaserActive;
    onChangeConsole({
      activeGroups: {
        ...consoleState.activeGroups,
        allLasers: next,
        ivlCurtains: next,
        skyLasers: next,
        beamBars: next,
      },
    });
  };

  const handleMusicFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUploadMusic(file);
    e.target.value = '';
  };

  const spreadValue = consoleState.beamSpread ?? 0.5;
  const rotateValue = consoleState.patternRotate ?? 0.0;
  const fullscreenActive = isFullscreen || immersiveFallback;
  const currentCamPreset = consoleState.activeCamPreset ?? activeCamPreset ?? 'front';

  const stopBuildupRamp = (commitFinal = true) => {
    if (buildupRafRef.current !== null) {
      cancelAnimationFrame(buildupRafRef.current);
      buildupRafRef.current = null;
    }
    setBuildupActive(false);
    setBuildupProgress(0);
    if (commitFinal) {
      const cur = consoleStateLatestRef.current;
      onChangeConsole({
        beamSpread: cur.beamSpread,
        beamZoom: cur.beamZoom,
        movementSpeed: cur.movementSpeed,
        patternRotate: cur.patternRotate,
        manualTiltHeight: cur.manualTiltHeight,
      });
    }
  };

  const startBuildupRamp = () => {
    if (buildupRafRef.current !== null) {
      cancelAnimationFrame(buildupRafRef.current);
      buildupRafRef.current = null;
    }
    const startSnap = consoleStateLatestRef.current;
    const startSpread = startSnap.beamSpread ?? 0.5;
    const startSpeed = startSnap.movementSpeed;
    const startRotate = startSnap.patternRotate ?? 0;
    const startTilt = startSnap.manualTiltHeight;
    const startAt = performance.now();
    const DURATION_MS = 4000;

    setBuildupActive(true);
    setBuildupProgress(0);

    const step = (now: number) => {
      const t = Math.min(1, (now - startAt) / DURATION_MS);
      const ease = t * (2 - t);
      const nextSpread = Number((startSpread + (0.12 - startSpread) * ease).toFixed(3));
      const nextZoom = Number((0.35 + nextSpread * 1.3).toFixed(3));
      const nextSpeed = Number((startSpeed + (0.96 - startSpeed) * ease).toFixed(3));
      const nextRotate = Number((startRotate + (0.72 - startRotate) * ease).toFixed(3));
      const nextTilt = Number((startTilt + (0.88 - startTilt) * ease).toFixed(3));

      setBuildupProgress(t);
      const patch: Partial<ConsoleState> = {
        beamSpread: nextSpread,
        beamZoom: nextZoom,
        movementSpeed: nextSpeed,
        patternRotate: nextRotate,
        manualTiltHeight: nextTilt,
      };

      if (t >= 1) {
        buildupRafRef.current = null;
        setBuildupActive(false);
        setBuildupProgress(1);
        onChangeConsole(patch);
        return;
      }

      liveChange(patch);
      buildupRafRef.current = requestAnimationFrame(step);
    };

    buildupRafRef.current = requestAnimationFrame(step);
  };

  const clearDropTimer = () => {
    if (dropTimerRef.current !== null) {
      window.clearTimeout(dropTimerRef.current);
      dropTimerRef.current = null;
    }
    setDropFlashActive(false);
  };

  const tiltSyncHoldTimerRef = useRef<number | null>(null);
  const tiltSyncHoldEngagedRef = useRef<boolean>(false);
  const tiltSyncPointerActiveRef = useRef<boolean>(false);

  const clearTiltSyncTimer = () => {
    if (tiltSyncHoldTimerRef.current !== null) {
      window.clearTimeout(tiltSyncHoldTimerRef.current);
      tiltSyncHoldTimerRef.current = null;
    }
  };

  const stopHomeRamp = () => {
    if (homeRampRafRef.current !== null) {
      cancelAnimationFrame(homeRampRafRef.current);
      homeRampRafRef.current = null;
    }
    setHomeRamping(false);
  };

  const handleHomeReset = () => {
    stopBuildupRamp(false);
    stopHomeRamp();
    const startSnap = consoleStateLatestRef.current;
    const startPan = startSnap.moverPanOffset ?? 0;
    const startTilt = startSnap.moverTiltOffset ?? 0;
    const startRotate = startSnap.patternRotate ?? 0;
    const startSpread = startSnap.beamSpread ?? 0.5;
    const startZoom = startSnap.beamZoom ?? 1.0;

    const alreadyHome =
      Math.abs(startPan - HOME_AIM_RESET_PATCH.moverPanOffset) < 0.005 &&
      Math.abs(startTilt - HOME_AIM_RESET_PATCH.moverTiltOffset) < 0.005 &&
      Math.abs(startRotate - HOME_AIM_RESET_PATCH.patternRotate) < 0.005 &&
      Math.abs(startSpread - HOME_AIM_RESET_PATCH.beamSpread) < 0.005;

    if (alreadyHome) {
      latestPadRef.current = { pan: 0, tilt: 0 };
      applyPadDomVisual(0, 0);
      onChangeConsole(HOME_AIM_RESET_PATCH);
      return;
    }

    const startAt = performance.now();
    const DURATION_MS = 340;
    setHomeRamping(true);

    const step = (now: number) => {
      const t = Math.min(1, (now - startAt) / DURATION_MS);
      const ease = 1 - Math.pow(1 - t, 3);
      if (t >= 1) {
        homeRampRafRef.current = null;
        setHomeRamping(false);
        latestPadRef.current = { pan: 0, tilt: 0 };
        applyPadDomVisual(0, 0);
        onChangeConsole(HOME_AIM_RESET_PATCH);
        return;
      }

      const nextPan = Number((startPan + (0 - startPan) * ease).toFixed(3));
      const nextTilt = Number((startTilt + (0 - startTilt) * ease).toFixed(3));
      const nextRotate = Number((startRotate + (0 - startRotate) * ease).toFixed(3));
      const nextSpread = Number((startSpread + (0.5 - startSpread) * ease).toFixed(3));
      const nextZoom = Number((startZoom + (1.0 - startZoom) * ease).toFixed(3));

      latestPadRef.current = { pan: nextPan, tilt: nextTilt };
      applyPadDomVisual(nextPan, nextTilt);
      liveChange({
        moverPanOffset: nextPan,
        moverTiltOffset: nextTilt,
        patternRotate: nextRotate,
        beamSpread: nextSpread,
        beamZoom: nextZoom,
      });
      homeRampRafRef.current = requestAnimationFrame(step);
    };

    homeRampRafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => {
      if (buildupRafRef.current !== null) cancelAnimationFrame(buildupRafRef.current);
      if (homeRampRafRef.current !== null) cancelAnimationFrame(homeRampRafRef.current);
      if (dropTimerRef.current !== null) window.clearTimeout(dropTimerRef.current);
      if (fwTimerRef.current !== null) window.clearTimeout(fwTimerRef.current);
      clearTiltSyncTimer();
    };
  }, []);

  const handleLaunchFireworks = () => {
    if (fwTimerRef.current !== null) {
      window.clearTimeout(fwTimerRef.current);
    }
    setFwFlashActive(true);
    const cur = consoleStateLatestRef.current;
    onChangeConsole({
      fireworksSeq: (cur.fireworksSeq ?? 0) + 1,
    });
    fwTimerRef.current = window.setTimeout(() => {
      fwTimerRef.current = null;
      setFwFlashActive(false);
    }, 650);
  };

  const handleHeavyDrop = () => {
    stopBuildupRamp(false);
    clearDropTimer();
    setDropFlashActive(true);
    const cur = consoleStateLatestRef.current;
    onChangeConsole({
      laserPattern: 'x_beams',
      laserOverdriveHold: true,
      cryoBurst: true,
      flamesBurst: true,
      fakeoutHold: false,
      beamSpread: 0.62,
      beamZoom: 1.15,
      masterDimmer: Math.max(cur.masterDimmer, 0.95),
      heavyDropSeq: (cur.heavyDropSeq ?? 0) + 1,
      fireworksSeq: (cur.fireworksSeq ?? 0) + 1,
    });
    dropTimerRef.current = window.setTimeout(() => {
      dropTimerRef.current = null;
      setDropFlashActive(false);
      onChangeConsole({
        laserOverdriveHold: false,
        cryoBurst: false,
        flamesBurst: false,
      });
    }, 1650);
  };

  const handleSelectRemoteCamAngle = (preset: CameraPresetId) => {
    if (onSelectCameraPreset) {
      onSelectCameraPreset(preset);
    } else {
      onChangeConsole({
        cinemaOrbit: false,
        activeCamPreset: preset,
        camPresetSeq: (consoleState.camPresetSeq ?? 0) + 1,
      });
    }
  };

  const updateSpreadFader = (next: number, commit: boolean) => {
    const patch: Partial<ConsoleState> = {
      beamSpread: next,
      beamZoom: Number((0.35 + next * 1.3).toFixed(3)),
    };
    if (commit) onChangeConsole(patch);
    else liveChange(patch);
  };

  const showExitLiveBtn = !isControllerLinked && Boolean(onChangeMode);

  return (
    <section
      ref={sectionRef}
      aria-label="Pro Hardware Lighting & Laser Console"
      className="h-dvh w-screen bg-[#090b0e] text-slate-100 flex flex-col overflow-hidden select-none safe-area-bottom safe-area-x"
    >
      <input
        ref={musicInputRef}
        type="file"
        accept=".mp3,.wav,.m4a,.aac,.ogg,audio/mpeg,audio/wav,audio/*"
        onChange={handleMusicFileChange}
        className="hidden"
        aria-label="Upload MP3 or WAV Music File"
      />
      <input
        ref={ledMediaInputRef}
        type="file"
        accept={LED_MEDIA_FILE_ACCEPT}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUploadLedMedia(file);
          e.target.value = '';
        }}
        className="hidden"
        aria-label="Upload LED Video Wall File"
      />

      {/* Subtle Floating Exit Live Mode Button (Corner) */}
      {showExitLiveBtn && (
        <button
          type="button"
          onClick={() => onChangeMode?.('builder')}
          aria-label="Exit Live Mode"
          title="Exit Live Mode and return to Builder"
          style={{
            top: 'max(6px, env(safe-area-inset-top, 0px))',
            right: 'max(8px, env(safe-area-inset-right, 0px))',
          }}
          className="fixed z-40 h-6 md:h-7 px-2 md:px-2.5 rounded-md bg-black/75 hover:bg-black/95 border border-white/15 hover:border-cyan-400/50 text-[9.5px] md:text-[10.5px] font-semibold text-slate-200 hover:text-white shadow-lg flex items-center gap-1 opacity-90 hover:opacity-100 transition-all cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3 h-3 text-cyan-300 shrink-0" />
          <span>{t.exitLiveMode}</span>
        </button>
      )}

      {/* TOP SLIM STRIP: Portrait-First Safe-Area Bar with Auto-DJ Mic Sync, MP3, POWER ON, Save, Sets & Preview */}
      <header className="safe-area-header shrink-0 bg-[#0d1016] border-b border-white/10 px-1.5 sm:px-2 pb-1 lg:py-1">
        <div className={showExitLiveBtn ? 'lg:pr-[126px]' : ''}>
          <div className="w-full flex flex-wrap lg:flex-nowrap items-center justify-between gap-1 lg:overflow-x-auto no-scrollbar">
            {/* Row 1 on Portrait: Far-Left HOME + Track Deck + Audio Output (clears floating Exit Live Mode corner button) */}
            <div
              className={`w-full lg:w-auto flex items-center gap-1 min-w-0 lg:shrink-0 flex-1 overflow-x-auto no-scrollbar ${
                showExitLiveBtn ? 'pr-[108px] lg:pr-0' : ''
              }`}
            >
              {onOpenHome && !isControllerLinked && (
                <button
                  type="button"
                  onClick={onOpenHome}
                  aria-label={t.homeBtn}
                  title={t.homeBtn}
                  className="h-6 sm:h-7 px-1.5 sm:px-2 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/55 text-[9.5px] sm:text-[10px] font-display font-bold text-cyan-100 hover:text-white flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Home className="w-3 h-3 text-cyan-300 shrink-0" />
                  <span className="uppercase">{t.homeBtn}</span>
                </button>
              )}

          <button
            type="button"
            onClick={() => musicInputRef.current?.click()}
            title={hasAudioTrack ? `Loaded: ${audioStatus.trackName}` : 'Upload MP3 / WAV'}
            className="h-6 sm:h-7 px-1.5 sm:px-2 rounded bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-400/45 text-[9.5px] sm:text-[10px] font-semibold text-fuchsia-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="w-3 h-3 text-fuchsia-300 shrink-0" />
            <span>MP3</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!hasAudioTrack) {
                musicInputRef.current?.click();
              } else {
                onToggleAudioPlayPause();
              }
            }}
            aria-label={audioStatus.isPlaying ? 'Pause Track' : 'Play Track'}
            className={`h-6 sm:h-7 px-1.5 sm:px-2 rounded border text-[9.5px] sm:text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
              audioStatus.isPlaying
                ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                : 'bg-[#161a24] hover:bg-white/10 border-white/15 text-slate-100'
            }`}
          >
            {audioStatus.isPlaying ? (
              <Pause className="w-3 h-3 fill-current" />
            ) : (
              <Play className="w-3 h-3 fill-current" />
            )}
          </button>

          <div className="hidden xl:flex items-center gap-1 px-1.5 h-6 sm:h-7 rounded bg-[#06080b] border border-white/10 max-w-[120px] shrink-0">
            <Music className="w-3 h-3 text-fuchsia-300 shrink-0" />
            <span className="text-[10px] text-slate-200 truncate">
              {hasAudioTrack ? audioStatus.trackName : 'No Track'}
            </span>
          </div>

          <div className="flex items-center gap-1 flex-1 min-w-[44px] max-w-[150px]">
            <span className="font-mono-tabular text-[8.5px] sm:text-[9px] text-slate-300 w-7 text-right shrink-0">
              {formatTime(displayTime)}
            </span>
            <input
              type="range"
              aria-label="Track Seek Bar"
              min={0}
              max={maxDuration}
              step={0.1}
              disabled={!hasAudioTrack || playbackDuration <= 0}
              value={Math.min(displayTime, maxDuration)}
              onChange={(e) => {
                const val = Number(e.target.value);
                setScrubbingTime(val);
                onSeekAudio(val);
              }}
              onPointerUp={() => setScrubbingTime(null)}
              onBlur={() => setScrubbingTime(null)}
              className="w-full accent-fuchsia-400 h-1.5 bg-white/15 rounded-lg cursor-pointer disabled:opacity-40"
            />
          </div>

          {/* Audio Output Switch (iPhone / Both) */}
          <div
            role="group"
            aria-label="Audio Output"
            className="h-6 sm:h-7 p-0.5 rounded bg-[#050608] border border-white/12 flex items-center shrink-0"
          >
            <button
              type="button"
              onClick={() => onChangeSoundOutput('display')}
              aria-pressed={soundOutput === 'display'}
              title="Output audio to iPhone Stage Display"
              className={`h-full px-1.5 rounded text-[9px] sm:text-[9.5px] font-semibold flex items-center gap-1 cursor-pointer ${
                soundOutput === 'display'
                  ? 'bg-cyan-500 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Smartphone className="w-3 h-3" />
              <span className="hidden sm:inline">iPhone</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSoundOutput('both')}
              aria-pressed={soundOutput === 'both'}
              title="Output audio on Both Controller and iPhone"
              className={`h-full px-1.5 rounded text-[9px] sm:text-[9.5px] font-semibold flex items-center gap-1 cursor-pointer ${
                soundOutput === 'both'
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Speaker className="w-3 h-3" />
              <span className="hidden sm:inline">Both</span>
            </button>
          </div>
        </div>

        {/* Row 2 on Portrait: TAP TEMPO + AUTO-DJ / MIC SYNC + Sensitivity + POWER ON, Save, Load, Sets, Sync & Fullscreen */}
        <div className="w-full lg:w-auto flex flex-wrap lg:flex-nowrap items-center justify-between lg:justify-end gap-1 shrink-0">
          {/* Pro Tap Tempo BPM Button (grandMA3 / Pangolin BEYOND style) */}
          <button
            type="button"
            onClick={handleTapTempo}
            aria-label="Tap Tempo BPM"
            title="Tap repeatedly to lock show BPM (60–200 BPM)"
            className={`h-6 sm:h-7 px-2 rounded border text-[9px] sm:text-[9.5px] font-mono-tabular font-bold tracking-wide flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              tapFlash
                ? 'bg-amber-400 border-amber-200 text-slate-950'
                : 'bg-[#0b1019] hover:bg-amber-500/20 border-amber-400/40 text-amber-200'
            }`}
          >
            <span>TAP</span>
            <span className={tapFlash ? 'text-slate-950' : 'text-white'}>
              {Math.round(
                (consoleState.autoDjDetectedBpm ?? 0) > 0
                  ? consoleState.autoDjDetectedBpm!
                  : consoleState.tiltBeatBpm || 128
              )}
            </span>
          </button>

          {/* AUTO-DJ / MIC SYNC + Sensitivity + Auto-Drop Control */}
          <div className="flex items-center gap-1 h-6 sm:h-7 px-1 rounded bg-[#070a0f] border border-cyan-500/25 shrink-0">
            <button
              type="button"
              onClick={onToggleAutoDj}
              aria-pressed={Boolean(consoleState.autoDjEnabled)}
              aria-label="AUTO-DJ / MIC SYNC"
              title="Auto-DJ Mic / Line-In Beat & Drop Sync (syncs moving heads, LEDs, lasers & auto drops to live music)"
              className={`h-5 sm:h-[22px] px-1.5 sm:px-2 rounded border text-[9px] sm:text-[9.5px] font-display font-bold tracking-wide flex items-center gap-1 cursor-pointer whitespace-nowrap transition-all ${
                consoleState.autoDjEnabled
                  ? 'bg-emerald-500 border-emerald-200 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.5)]'
                  : 'bg-[#131924] hover:bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
              }`}
            >
              <Mic className={`w-3 h-3 shrink-0 ${consoleState.autoDjEnabled ? 'animate-pulse' : ''}`} />
              <span className="hidden sm:inline">{t.autoDjMicSync}</span>
              <span className="sm:hidden">{t.autoDjShort}</span>
              {consoleState.autoDjEnabled && (
                <span className="font-mono-tabular text-[8.5px] px-1 rounded bg-black/25 text-slate-950 font-extrabold">
                  {(consoleState.autoDjDetectedBpm ?? 0) > 0
                    ? `${Math.round(consoleState.autoDjDetectedBpm!)} BPM`
                    : 'SYNC'}
                </span>
              )}
            </button>

            {consoleState.autoDjEnabled && (
              <button
                type="button"
                onClick={() =>
                  onChangeConsole({
                    autoDjDropMacrosEnabled: consoleState.autoDjDropMacrosEnabled === false,
                  })
                }
                aria-pressed={consoleState.autoDjDropMacrosEnabled !== false}
                aria-label={t.autoDropBtn}
                title="Automatically trigger Heavy Drop, Strobe & Flame Jets on detected bass drops after buildups"
                className={`h-5 px-1.5 rounded border text-[8.5px] font-display font-bold uppercase cursor-pointer whitespace-nowrap ${
                  consoleState.autoDjDropMacrosEnabled !== false
                    ? 'bg-rose-500/25 border-rose-400/65 text-rose-200'
                    : 'bg-white/5 border-white/15 text-slate-400'
                }`}
              >
                {t.autoDropBtn}
              </button>
            )}

            <div
              className="flex items-center gap-1 px-1"
              title="Mic / Line-In Beat Detection Sensitivity (lower for loud clubs, higher for bedroom speakers)"
            >
              <span className="font-display text-[7.5px] sm:text-[8px] font-bold text-slate-400 uppercase hidden sm:inline">
                {t.sensLabel}
              </span>
              <input
                type="range"
                aria-label="Auto-DJ Mic Sensitivity"
                min={0.1}
                max={1.0}
                step={0.05}
                value={consoleState.autoDjSensitivity ?? consoleState.beatSensitivity ?? 0.65}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  onChangeConsole({
                    autoDjSensitivity: next,
                    beatSensitivity: next,
                  });
                }}
                className="w-12 sm:w-14 h-1.5 accent-emerald-400 cursor-pointer"
              />
              <span className="font-mono-tabular text-[8px] sm:text-[8.5px] font-bold text-emerald-300 w-7 text-right">
                {Math.round((consoleState.autoDjSensitivity ?? consoleState.beatSensitivity ?? 0.65) * 100)}%
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onTogglePower}
            className={`h-6 sm:h-7 px-2 sm:px-2.5 rounded text-[9.5px] sm:text-[10px] font-display font-bold tracking-wider border flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              consoleState.masterPower
                ? 'bg-emerald-500 border-emerald-300 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                : 'bg-[#1a1115] border-rose-500/50 text-rose-300'
            }`}
          >
            {consoleState.masterPower ? (
              <Zap className="w-3 h-3 fill-current" />
            ) : (
              <Power className="w-3 h-3" />
            )}
            <span>{consoleState.masterPower ? t.powerOn : t.blackout}</span>
          </button>

          <div className="flex items-center gap-1">
            {onToggleMobilePreview && (
              <button
                type="button"
                onClick={onToggleMobilePreview}
                aria-expanded={mobilePreviewOpen}
                aria-label={t.previewTitle}
                title={t.previewTitle}
                className={`md:hidden h-6 px-1.5 rounded border text-[9px] font-display font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  mobilePreviewOpen
                    ? 'bg-cyan-500/25 border-cyan-400/70 text-cyan-100'
                    : 'bg-[#131720] border-white/15 text-slate-200'
                }`}
              >
                <span>3D</span>
                {mobilePreviewOpen ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSaveProject}
              title={t.saveProject}
              aria-label={t.saveProject}
              className="h-6 sm:h-7 px-1.5 sm:px-2 rounded bg-[#131720] hover:bg-emerald-500/20 border border-white/12 text-[9.5px] sm:text-[10px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3 h-3 text-emerald-400 shrink-0" />
              <span>{t.saveProject}</span>
            </button>

            <button
              type="button"
              onClick={onOpenLoadProject}
              title={t.loadProject}
              aria-label={t.loadProject}
              className="h-6 sm:h-7 px-1.5 sm:px-2 rounded bg-[#131720] hover:bg-amber-500/20 border border-white/12 text-[9.5px] sm:text-[10px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <FolderOpen className="w-3 h-3 text-amber-400 shrink-0" />
              <span>{t.loadProject}</span>
            </button>

            {onOpenStageSets && (
              <button
                type="button"
                onClick={onOpenStageSets}
                title={t.setsBtn}
                aria-label={t.setsBtn}
                className="h-6 sm:h-7 px-1.5 sm:px-2 rounded bg-[#131720] hover:bg-cyan-500/20 border border-white/12 text-[9.5px] sm:text-[10px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Landmark className="w-3 h-3 text-cyan-400 shrink-0" />
                <span>{t.setsBtn}</span>
              </button>
            )}

            {isControllerLinked ? (
              <div className="flex items-center gap-1">
                <span
                  aria-label={`Room Code ${dualRoomCode}`}
                  className="h-6 sm:h-7 px-1.5 sm:px-2 rounded bg-emerald-500/15 border border-emerald-400/45 text-[9.5px] sm:text-[10px] font-mono-tabular font-bold text-emerald-300 flex items-center gap-1 whitespace-nowrap"
                >
                  <Wifi className="w-3 h-3 shrink-0" />
                  <span>{dualRoomCode}</span>
                </span>
                <button
                  type="button"
                  onClick={onResyncStage}
                  title="Resync Stage"
                  aria-label="Resync Stage"
                  className="h-6 sm:h-7 px-1.5 rounded bg-[#131720] hover:bg-white/12 border border-white/12 text-cyan-300 cursor-pointer flex items-center"
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={onDisconnectDual}
                  title="Disconnect Dual-Screen"
                  aria-label="Disconnect Dual-Screen"
                  className="h-6 sm:h-7 px-1.5 rounded bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/45 text-rose-200 cursor-pointer flex items-center"
                >
                  <LogOut className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenDualScreen}
                title={t.dualTitle}
                className={`h-6 sm:h-7 px-1.5 sm:px-2 rounded border text-[9.5px] sm:text-[10px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  dualRole !== 'none' && dualStatus === 'connected'
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : 'bg-[#131720] hover:bg-white/10 border-cyan-500/35 text-cyan-200'
                }`}
              >
                <Wifi className="w-3 h-3 text-cyan-300 shrink-0" />
                <span className="font-mono-tabular">
                  {dualRoomCode ? dualRoomCode : t.syncBtn}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-pressed={fullscreenActive}
              aria-label={fullscreenActive ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              title={fullscreenActive ? 'Exit Fullscreen' : 'Fullscreen'}
              className={`h-6 sm:h-7 px-1.5 sm:px-2 rounded border text-[10px] font-semibold flex items-center justify-center cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                fullscreenActive
                  ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-200'
                  : 'bg-[#131720] hover:bg-white/12 border-white/15 text-slate-200'
              }`}
            >
              {fullscreenActive ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
        </div>
        </div>
      </header>

      {/* MOBILE COLLAPSIBLE FLOATING 3D STAGE PREVIEW MINI-WINDOW */}
      {onToggleMobilePreview && (
        <div
          aria-label="3D Stage Preview"
          className="md:hidden shrink-0 mx-1.5 mt-1 rounded-xl border border-cyan-400/45 bg-[#06090f] shadow-[0_8px_24px_rgba(0,0,0,0.88)] overflow-hidden z-20"
        >
          <div className="h-6 px-2.5 bg-[#0b1018] border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  consoleState.masterPower
                    ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                    : 'bg-rose-400'
                }`}
              />
              <span className="font-display text-[9.5px] font-bold tracking-wider text-cyan-200 uppercase truncate">
                {t.previewTitle}
              </span>
              {consoleState.autoDjEnabled && (
                <span className="font-mono-tabular text-[8.5px] px-1 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                  {(consoleState.autoDjDetectedBpm ?? 0) > 0
                    ? `${Math.round(consoleState.autoDjDetectedBpm!)} BPM`
                    : 'AUTO-DJ'}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onToggleMobilePreview}
              aria-label={mobilePreviewOpen ? t.previewHide : t.previewShow}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/8 hover:bg-white/15 text-[9px] font-semibold text-slate-200 cursor-pointer shrink-0"
            >
              <span>{mobilePreviewOpen ? t.previewHide : t.previewShow}</span>
              {mobilePreviewOpen ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
          </div>
          {mobilePreviewOpen && (
            <div className="relative w-full h-[138px] bg-black overflow-hidden">
              {mobilePreviewNode}
            </div>
          )}
        </div>
      )}

      {/* REMOTE LIVE CAMERA ANGLES & SUBWOOFER BASS SHAKE STRIP (Synced to iPhone Display) */}
      <div
        aria-label="Remote Camera Angles & Bass Shake"
        className="shrink-0 bg-[#0a0d12] border-b border-white/10 px-1.5 sm:px-2 py-0.5 flex items-center justify-between gap-1 overflow-x-auto no-scrollbar"
      >
        <div className="flex items-center gap-1 shrink-0">
          <span className="font-display text-[8.5px] sm:text-[9px] font-bold tracking-widest text-cyan-300 uppercase flex items-center gap-1 mr-0.5 whitespace-nowrap">
            <Camera className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-cyan-300 shrink-0" />
            <span className="hidden sm:inline">CAM ANGLES</span>
            <span className="sm:hidden">CAM</span>
          </span>

          {(
            [
              { id: 'front', label: 'FOH Wide', shortLabel: 'FOH' },
              { id: 'dj', label: 'DJ Booth POV', shortLabel: 'DJ POV' },
              { id: 'rail', label: 'Front Rail POV', shortLabel: 'Rail' },
            ] as Array<{ id: CameraPresetId; label: string; shortLabel: string }>
          ).map((cam) => {
            const active = !consoleState.cinemaOrbit && currentCamPreset === cam.id;
            return (
              <button
                key={cam.id}
                type="button"
                onClick={() => handleSelectRemoteCamAngle(cam.id)}
                className={`h-[21px] sm:h-6 px-1.5 sm:px-2 rounded border text-[8.5px] sm:text-[9.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-[0_0_8px_rgba(34,211,238,0.2)]'
                    : 'bg-[#131720] border-white/10 text-slate-300 hover:text-white hover:border-white/25'
                }`}
              >
                <span className="sm:hidden">{cam.shortLabel}</span>
                <span className="hidden sm:inline">{cam.label}</span>
              </button>
            );
          })}

          {onOpenCamPathSetup && (
            <button
              type="button"
              onClick={onOpenCamPathSetup}
              title="Configure custom multi-step Cinema Camera flight path"
              className="h-[21px] sm:h-6 px-1.5 sm:px-2 rounded border text-[8.5px] sm:text-[9.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors bg-[#131720] border-cyan-400/35 text-cyan-200 hover:text-white hover:border-cyan-400"
            >
              🎥 Path
            </button>
          )}

          <button
            type="button"
            onClick={() => onChangeConsole({ cinemaOrbit: !consoleState.cinemaOrbit })}
            aria-pressed={consoleState.cinemaOrbit}
            className={`h-[21px] sm:h-6 px-1.5 sm:px-2 rounded border text-[8.5px] sm:text-[9.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              consoleState.cinemaOrbit
                ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-100 shadow-[0_0_8px_rgba(232,121,249,0.25)]'
                : 'bg-[#131720] border-white/10 text-slate-300 hover:text-white hover:border-white/25'
            }`}
          >
            <span className="sm:hidden">Orbit</span>
            <span className="hidden sm:inline">{t.camCinemaOrbit}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            onChangeConsole({ bassShakeEnabled: !consoleState.bassShakeEnabled })
          }
          aria-pressed={consoleState.bassShakeEnabled}
          title={t.bassShakeBtn}
          className={`h-[21px] sm:h-6 px-1.5 sm:px-2 rounded border text-[8.5px] sm:text-[9.5px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            consoleState.bassShakeEnabled
              ? 'bg-amber-500/25 border-amber-400/70 text-amber-200'
              : 'bg-[#131720] border-white/10 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Volume2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
          <span className="sm:hidden">Bass</span>
          <span className="hidden sm:inline">{t.bassShakeBtn}</span>
        </button>
      </div>

      {/* SCENE CUES QUICK TRIGGER / SAVE STRIP (Synced from 2. FX Setup & to Stage Display) */}
      <div
        aria-label="Scene Cues"
        className="shrink-0 bg-[#0b0e14] border-b border-white/10 px-1.5 sm:px-2 py-0.5 flex items-center gap-1"
      >
        <div className="flex items-center gap-1 shrink-0">
          <span className="font-display text-[8px] sm:text-[8.5px] font-bold tracking-widest text-violet-300 uppercase flex items-center gap-0.5 whitespace-nowrap">
            <Sparkles className="w-2.5 h-2.5 text-violet-300 shrink-0" />
            <span>CUES</span>
          </span>
          {onSaveCue && (
            <button
              type="button"
              onClick={() => setCueSaveArmed((v) => !v)}
              aria-pressed={cueSaveArmed}
              title="Tap Save, then tap Cue 1–8 to snapshot the current stage look"
              className={`h-[18px] sm:h-5 px-1.5 rounded border text-[8px] sm:text-[8.5px] font-bold uppercase cursor-pointer whitespace-nowrap ${
                cueSaveArmed
                  ? 'bg-violet-500 border-violet-200 text-white shadow-[0_0_8px_rgba(167,139,250,0.5)]'
                  : 'bg-[#131720] border-white/15 text-slate-300 hover:text-white'
              }`}
            >
              {cueSaveArmed ? 'Tap Cue…' : 'Save'}
            </button>
          )}
          {onChangeCueFadeSec && (
            <button
              type="button"
              onClick={() => {
                const idx = FADE_TIME_OPTIONS.indexOf(
                  cueFadeSec as (typeof FADE_TIME_OPTIONS)[number]
                );
                const next = FADE_TIME_OPTIONS[(idx + 1) % FADE_TIME_OPTIONS.length];
                onChangeCueFadeSec(next);
              }}
              title="Cue Smooth Crossfade Time (tap to cycle 0s / 0.5s / 1.5s / 3s / 5s)"
              className={`h-[18px] sm:h-5 px-1.5 rounded border font-mono-tabular text-[7.5px] sm:text-[8.5px] font-bold uppercase cursor-pointer whitespace-nowrap ${
                cueFadeSec > 0
                  ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200'
                  : 'bg-[#131720] border-white/15 text-slate-400 hover:text-white'
              }`}
            >
              FADE {cueFadeSec}s
            </button>
          )}
          {onGoPrevCue && (
            <button
              type="button"
              onClick={onGoPrevCue}
              aria-label="Previous Cue"
              title="Go to previous occupied Cue"
              className="h-[18px] sm:h-5 w-5 rounded border bg-[#131720] border-white/15 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-3 h-3" />
            </button>
          )}
          {onGoNextCue && (
            <button
              type="button"
              onClick={onGoNextCue}
              aria-label="Go Next Cue"
              title="GO — Smooth transition to next occupied Cue"
              className="h-[18px] sm:h-5 px-1.5 rounded border bg-emerald-500/20 border-emerald-400/65 text-emerald-100 hover:bg-emerald-500/35 text-[8px] sm:text-[8.5px] font-display font-bold uppercase flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>GO</span>
              <ChevronRight className="w-2.5 h-2.5" />
            </button>
          )}
        </div>

        <div className="flex-1 min-w-0 grid grid-cols-8 gap-0.5 sm:gap-1">
          {consoleState.savedCues.map((cue) => {
            const isActive = consoleState.activeCueId === cue.id && cue.occupied;
            const swatch = cue.laserColorPalette
              ? LASER_COLOR_BANKS[cue.laserColorPalette]?.primary ?? '#22d3ee'
              : cue.colorPalette === 'custom'
              ? cue.customColor
              : COLOR_PALETTES[cue.colorPalette]?.primary ?? '#22d3ee';
            return (
              <button
                key={cue.id}
                type="button"
                onClick={() => {
                  if (cueSaveArmed && onSaveCue) {
                    onSaveCue(cue.id, cue.occupied ? cue.name : `Cue ${cue.id}`);
                    setCueSaveArmed(false);
                  } else if (cue.occupied && onLoadCue) {
                    onLoadCue(cue);
                  }
                }}
                disabled={!cueSaveArmed && !cue.occupied}
                title={
                  cueSaveArmed
                    ? `Save current look into Cue ${cue.id}`
                    : cue.occupied
                    ? `Trigger ${cue.name}`
                    : `Cue ${cue.id} (Empty)`
                }
                className={`h-[18px] sm:h-5 px-0.5 sm:px-1 rounded border text-[8px] sm:text-[8.5px] font-semibold flex items-center justify-center gap-0.5 sm:gap-1 truncate transition-colors ${
                  cueSaveArmed
                    ? 'bg-violet-500/20 border-violet-300/70 text-violet-100 cursor-pointer hover:bg-violet-500/35'
                    : isActive
                    ? 'bg-violet-500/30 border-violet-300 text-white shadow-[0_0_8px_rgba(167,139,250,0.3)] cursor-pointer'
                    : cue.occupied
                    ? 'bg-[#141822] border-white/15 text-slate-200 hover:border-white/35 cursor-pointer'
                    : 'bg-[#080a0e] border-white/6 text-slate-600 cursor-default'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{
                    background: cue.occupied ? swatch : 'rgba(255,255,255,0.14)',
                  }}
                />
                <span className="truncate">
                  {cue.occupied ? cue.name : cue.id}
                </span>
              </button>
            );
          })}
        </div>

        {(onOpenTimeline || onOpenMidi || onOpenRecorder) && (
          <div className="hidden md:flex items-center gap-1 shrink-0 pl-1 border-l border-white/10">
            {onOpenTimeline && (
              <button
                type="button"
                onClick={onOpenTimeline}
                title="Open Timecode Show Timeline"
                className="h-[18px] sm:h-5 px-1.5 rounded border bg-[#131720] border-white/15 hover:border-cyan-400/60 text-cyan-200 text-[7.5px] sm:text-[8px] font-display font-bold uppercase flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              >
                <Clock className="w-2.5 h-2.5" />
                <span>TC</span>
              </button>
            )}
            {onOpenMidi && (
              <button
                type="button"
                onClick={onOpenMidi}
                title="Open USB MIDI Controller Mapper"
                className="h-[18px] sm:h-5 px-1.5 rounded border bg-[#131720] border-white/15 hover:border-violet-400/60 text-violet-200 text-[7.5px] sm:text-[8px] font-display font-bold uppercase flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              >
                <Usb className="w-2.5 h-2.5" />
                <span>MIDI</span>
              </button>
            )}
            {onOpenRecorder && (
              <button
                type="button"
                onClick={onOpenRecorder}
                title="Show Video Recorder & 4K PNG Snapshot"
                className={`h-[18px] sm:h-5 px-1.5 rounded border text-[7.5px] sm:text-[8px] font-display font-bold uppercase flex items-center gap-0.5 cursor-pointer whitespace-nowrap ${
                  isRecording
                    ? 'bg-rose-600/35 border-rose-400 text-rose-100 animate-pulse'
                    : 'bg-[#131720] border-white/15 hover:border-rose-400/60 text-rose-200'
                }`}
              >
                <Video className="w-2.5 h-2.5" />
                <span>REC</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* STRICT FIT-TO-SCREEN RESPONSIVE GRID CONSOLE BODY (100dvh, Zero Outer Page Scroll) */}
      <div className="flex-1 min-h-0 p-1 sm:p-1.5 flex flex-col sm:grid sm:grid-cols-12 gap-1 sm:gap-1.5 overflow-y-auto sm:overflow-hidden console-scroll">
        {/* TOP / LEFT PANEL: Laser Patterns, Fixtures/DMX & Independent Color Banks */}
        <div className="sm:col-span-5 shrink-0 sm:min-h-0 p-1 sm:p-1.5 rounded-lg bg-[#0d1016] border border-white/10 flex flex-col justify-between gap-0.5 sm:gap-1 overflow-y-auto no-scrollbar">
          {/* 1. Laser Patterns (Compact Responsive Grid: 4x4, never crushes on short landscape screens) */}
          <div className="flex flex-col gap-0.5 shrink-0 lg:flex-1 lg:min-h-0">
            <div className="flex items-center justify-between gap-2 shrink-0">
              <span className="font-display text-[8.5px] sm:text-[9px] font-bold tracking-widest text-cyan-300 uppercase whitespace-nowrap leading-none">
                {t.laserPatternsTitle}
              </span>
              {consoleState.laserPattern === 'logo_text' ? (
                <div className="flex items-center gap-1">
                  <Type className="w-3 h-3 text-amber-300 shrink-0" />
                  <input
                    type="text"
                    maxLength={18}
                    value={consoleState.logoLasText}
                    onChange={(e) => onChangeConsole({ logoLasText: e.target.value })}
                    placeholder="BEYOND3D"
                    aria-label="LogoLas Projected Text"
                    className="w-24 sm:w-28 h-4 sm:h-5 px-1.5 rounded bg-[#050608] border border-amber-400/40 text-[9.5px] sm:text-[10px] font-display font-bold text-white outline-none focus:border-amber-400"
                  />
                </div>
              ) : (
                <span className="font-mono-tabular text-[7.5px] sm:text-[8px] text-slate-400 uppercase whitespace-nowrap leading-none">
                  16 PRO PATTERNS
                </span>
              )}
            </div>

            <div className="grid grid-cols-4 gap-0.5 min-h-[74px] lg:flex-1 lg:min-h-0 lg:grid-rows-4">
              {LASER_PATTERNS.map((pat) => {
                const active = consoleState.laserPattern === pat.id;
                const isSingleBeam = pat.id === 'single_beam';
                return (
                  <button
                    key={pat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeConsole({ laserPattern: pat.id })}
                    className={`min-h-[17px] sm:min-h-[19px] px-1 py-0.5 rounded border text-[7px] min-[390px]:text-[8px] md:text-[8px] lg:text-[9px] font-semibold leading-tight flex items-center gap-1 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#172834] border-cyan-400 text-cyan-100 shadow-[0_0_8px_rgba(34,211,238,0.22)]'
                        : 'bg-[#11151d] border-white/10 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    {isSingleBeam ? (
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        aria-hidden="true"
                        className={`w-2.5 h-2.5 shrink-0 ${
                          active ? 'text-cyan-300 drop-shadow-[0_0_4px_#22d3ee]' : 'text-slate-400'
                        }`}
                      >
                        <rect x="1" y="9.5" width="4" height="3.5" rx="0.7" fill="currentColor" opacity="0.85" />
                        <path
                          d="M5 11L15 2.5"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                        />
                        <circle cx="14.5" cy="2.9" r="1.1" fill="currentColor" />
                      </svg>
                    ) : (
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          active ? 'bg-cyan-400 shadow-[0_0_5px_#22d3ee]' : 'bg-white/20'
                        }`}
                      />
                    )}
                    <span className="truncate">{pat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Fixture Toggles (Lasers, Moving Heads, LED Wall) + DMX Channels (CH A-D) */}
          <div className="shrink-0 flex flex-col gap-0.5 pt-0.5 border-t border-white/10">
            <span className="font-display text-[8px] sm:text-[9px] font-bold tracking-widest text-slate-300 uppercase leading-none">
              {t.fixturesChannelsTitle}
            </span>

            <div className="grid grid-cols-1 lg:grid-cols-[1.28fr_1fr] gap-0.5 sm:gap-1">
              <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
                <button
                  type="button"
                  onClick={handleToggleAllLasers}
                  aria-pressed={anyLaserActive}
                  className={`min-h-[17px] sm:min-h-[19px] px-1 sm:px-1.5 py-0.5 rounded border text-[7.5px] sm:text-[8.5px] font-display font-bold tracking-wide uppercase flex items-center gap-1 cursor-pointer transition-colors ${
                    anyLaserActive
                      ? 'bg-[#172230] border-cyan-400/70 text-white'
                      : 'bg-[#07080b] border-white/10 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <span
                    className={`w-[3px] h-2.5 rounded-full shrink-0 ${
                      anyLaserActive ? 'bg-cyan-400 shadow-[0_0_6px_#22d3ee]' : 'bg-white/10'
                    }`}
                  />
                  <span className="truncate">Lasers</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onChangeConsole({
                      activeGroups: {
                        ...consoleState.activeGroups,
                        movingHeads: !consoleState.activeGroups.movingHeads,
                      },
                    })
                  }
                  aria-pressed={consoleState.activeGroups.movingHeads}
                  className={`min-h-[17px] sm:min-h-[19px] px-1 sm:px-1.5 py-0.5 rounded border text-[7.5px] sm:text-[8.5px] font-display font-bold tracking-wide uppercase flex items-center gap-1 cursor-pointer transition-colors ${
                    consoleState.activeGroups.movingHeads
                      ? 'bg-[#261f12] border-amber-400/70 text-white'
                      : 'bg-[#07080b] border-white/10 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <span
                    className={`w-[3px] h-2.5 rounded-full shrink-0 ${
                      consoleState.activeGroups.movingHeads
                        ? 'bg-amber-400 shadow-[0_0_6px_#fbbf24]'
                        : 'bg-white/10'
                    }`}
                  />
                  <span className="truncate">Moving Heads</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onChangeConsole({
                      activeGroups: {
                        ...consoleState.activeGroups,
                        ledWall: !consoleState.activeGroups.ledWall,
                      },
                    })
                  }
                  aria-pressed={consoleState.activeGroups.ledWall}
                  className={`min-h-[17px] sm:min-h-[19px] px-1 sm:px-1.5 py-0.5 rounded border text-[7.5px] sm:text-[8.5px] font-display font-bold tracking-wide uppercase flex items-center gap-1 cursor-pointer transition-colors ${
                    consoleState.activeGroups.ledWall
                      ? 'bg-[#122620] border-emerald-400/70 text-white'
                      : 'bg-[#07080b] border-white/10 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <span
                    className={`w-[3px] h-2.5 rounded-full shrink-0 ${
                      consoleState.activeGroups.ledWall
                        ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                        : 'bg-white/10'
                    }`}
                  />
                  <span className="truncate">LED Wall</span>
                </button>
              </div>

              <div className="grid grid-cols-4 gap-0.5 sm:gap-1">
                {DMX_CHANNELS.map((ch) => {
                  const isOn = consoleState.dmxGroups ? consoleState.dmxGroups[ch.id] !== false : true;
                  return (
                      <button
                        key={ch.id}
                        type="button"
                        aria-pressed={isOn}
                        title={`Button ${ch.btnNum} (Channel ${ch.id})`}
                        onClick={() =>
                          onChangeConsole({
                            dmxGroups: {
                              ...consoleState.dmxGroups,
                              [ch.id]: !isOn,
                            },
                          })
                        }
                        className={`min-h-[16px] sm:min-h-[19px] px-1 py-0.5 rounded border text-[7.5px] sm:text-[8px] font-display font-bold tracking-wide uppercase flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                          isOn
                            ? ch.activeClass
                            : 'bg-[#07080b] border-white/10 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            isOn ? ch.dotClass : 'bg-white/15'
                          }`}
                        />
                        <span>Btn {ch.btnNum}</span>
                      </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Three Independent Color Banks: Laser Color + Lights / Beam Color + LED Wall Color / Theme */}
          <div className="shrink-0 flex flex-col gap-0.5 pt-0.5 border-t border-white/10">
            {/* Bank A: Laser Color (Projectors Only — 5-col 2-row Grid) */}
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-[8px] sm:text-[8.5px] font-bold tracking-widest text-cyan-300 uppercase leading-none">
                  {t.laserColorTitle}
                </span>
                <span className="font-mono-tabular text-[7px] sm:text-[7.5px] text-slate-400 leading-none">
                  PROJECTORS ONLY
                </span>
              </div>
              <div className="grid grid-cols-5 gap-0.5">
                {LASER_COLOR_SWATCHES.map((id) => {
                  const bank = LASER_COLOR_BANKS[id];
                  const active = (consoleState.laserColorPalette ?? 'cyber_cyan') === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeConsole({ laserColorPalette: id })}
                      className={`min-h-[15px] sm:min-h-[17px] px-1 py-0.5 rounded border text-[7px] sm:text-[7.5px] font-semibold flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-[#1c2330] border-white/75 text-white shadow-[0_0_6px_rgba(255,255,255,0.2)]'
                          : 'bg-[#12161f] border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ background: bank.swatch }}
                      />
                      <span className="truncate">{bank.label}</span>
                    </button>
                  );
                })}

                {/* Dual-Split (Lasers) */}
                <button
                  type="button"
                  aria-pressed={consoleState.laserDualSplit ?? consoleState.dualColorSplit}
                  onClick={() =>
                    onChangeConsole({
                      laserDualSplit: !(consoleState.laserDualSplit ?? consoleState.dualColorSplit),
                    })
                  }
                  className={`min-h-[15px] sm:min-h-[17px] px-1 py-0.5 rounded border text-[7px] sm:text-[7.5px] font-semibold flex items-center gap-1 cursor-pointer ${
                    (consoleState.laserDualSplit ?? consoleState.dualColorSplit)
                      ? 'bg-[#1c2330] border-fuchsia-400 text-fuchsia-100'
                      : 'bg-[#12161f] border-white/10 text-slate-300 hover:border-white/30'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-xs shrink-0"
                    style={{
                      background: 'linear-gradient(135deg, #00f0ff 50%, #ff1ead 50%)',
                    }}
                  />
                  <span className="truncate">Dual-Split</span>
                </button>

                {/* RGB Rainbow (Lasers) */}
                <button
                  type="button"
                  aria-pressed={(consoleState.laserColorPalette ?? 'cyber_cyan') === 'rainbow'}
                  onClick={() => onChangeConsole({ laserColorPalette: 'rainbow' })}
                  className={`col-span-2 min-h-[15px] sm:min-h-[17px] px-1 py-0.5 rounded border text-[7px] sm:text-[7.5px] font-semibold flex items-center gap-1 cursor-pointer ${
                    (consoleState.laserColorPalette ?? 'cyber_cyan') === 'rainbow'
                      ? 'bg-[#1c2330] border-cyan-300 text-white'
                      : 'bg-[#12161f] border-white/10 text-slate-300 hover:border-white/30'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-xs shrink-0"
                    style={{ background: LASER_COLOR_BANKS.rainbow.swatch }}
                  />
                  <span className="truncate">RGB Rainbow</span>
                </button>
              </div>
            </div>

            {/* Bank B: Lights / Beam Color (Moving Heads, Wash & Blinders Only) */}
            <div className="flex flex-col gap-0.5 pt-0.5 border-t border-white/10">
              <div className="flex items-center justify-between">
                <span className="font-display text-[8px] sm:text-[8.5px] font-bold tracking-widest text-amber-300 uppercase leading-none">
                  {t.lightsColorTitle}
                </span>
                <span className="font-mono-tabular text-[7px] sm:text-[7.5px] text-slate-400 leading-none">
                  MOVERS · WASH · BLINDERS
                </span>
              </div>
              <div className="grid grid-cols-4 gap-0.5">
                {LIGHT_COLOR_SWATCHES.map((id) => {
                  const bank = LIGHT_COLOR_BANKS[id];
                  const active = (consoleState.lightColorPalette ?? 'pure_white') === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeConsole({ lightColorPalette: id })}
                      className={`min-h-[15px] sm:min-h-[17px] px-1 py-0.5 rounded border text-[6.5px] min-[390px]:text-[7px] sm:text-[7.5px] font-semibold flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-[#262014] border-amber-300 text-white shadow-[0_0_6px_rgba(251,191,36,0.2)]'
                          : 'bg-[#12161f] border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ background: bank.swatch }}
                      />
                      <span className="truncate">{bank.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bank C: LED Wall Color / Theme + Upload Video + Live VJ Stream (PeerJS) */}
            <div className="flex flex-col gap-0.5 pt-0.5 border-t border-white/10">
              <div className="flex items-center justify-between">
                <span className="font-display text-[8px] sm:text-[8.5px] font-bold tracking-widest text-emerald-300 uppercase leading-none">
                  {t.ledColorTitle}
                </span>
                <span className="font-mono-tabular text-[7px] sm:text-[7.5px] text-slate-400 leading-none">
                  LED SCREEN ONLY
                </span>
              </div>
              <div className="grid grid-cols-4 gap-0.5">
                {LED_COLOR_SWATCHES.map((id) => {
                  const bank = LED_COLOR_BANKS[id];
                  const active = (consoleState.ledColorPalette ?? 'original') === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeConsole({ ledColorPalette: id })}
                      className={`min-h-[15px] sm:min-h-[17px] px-1 py-0.5 rounded border text-[6.5px] min-[390px]:text-[7px] sm:text-[7.5px] font-semibold flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-[#132620] border-emerald-300 text-white shadow-[0_0_6px_rgba(52,211,153,0.2)]'
                          : 'bg-[#12161f] border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ background: bank.swatch }}
                      />
                      <span className="truncate">{bank.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 pt-0.5 min-w-0">
                <button
                  type="button"
                  onClick={() => ledMediaInputRef.current?.click()}
                  disabled={Boolean(ledMediaState.loading)}
                  title="Upload LED video or image (any file size)"
                  className="h-[21px] sm:h-6 px-1.5 sm:px-2 rounded bg-indigo-500/85 hover:bg-indigo-400 disabled:opacity-60 text-white text-[8.5px] sm:text-[9px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Upload className="w-2.5 h-2.5 shrink-0" />
                  <span>{ledMediaState.loading ? 'Loading…' : t.uploadMp4Btn}</span>
                </button>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onConnectVjStream(vjCodeInput);
                  }}
                  className="h-[21px] sm:h-6 flex items-center gap-1 bg-[#07090d] border border-cyan-400/35 rounded px-1.5 min-w-0 shrink-0"
                >
                  <span className="text-[8px] sm:text-[8.5px] font-semibold text-cyan-200 whitespace-nowrap">
                    📡 Link VJ
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={vjCodeInput}
                    onChange={(e) =>
                      setVjCodeInput(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="0000"
                    aria-label="Link VJ App 4-digit code"
                    className="w-9 sm:w-10 h-4 px-0.5 rounded bg-black border border-white/15 font-mono-tabular text-[8.5px] sm:text-[9px] font-bold tracking-wider text-center text-white outline-none focus:border-cyan-400"
                  />
                  {vjStreamStatus === 'streaming' ||
                  vjStreamStatus === 'waiting' ||
                  vjStreamStatus === 'connecting' ||
                  vjStreamStatus === 'connected' ? (
                    <button
                      type="button"
                      onClick={onDisconnectVjStream}
                      title="Disconnect Live VJ Stream"
                      className="h-4 px-1.5 rounded bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/50 text-rose-100 text-[8px] font-bold flex items-center gap-0.5 cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                      <span>
                        {vjStreamStatus === 'streaming'
                          ? 'Live'
                          : vjStreamStatus === 'waiting'
                          ? 'Wait'
                          : '...'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={vjCodeInput.length !== 4}
                      title="Link External VJ App Stream"
                      className="h-4 px-1.5 rounded bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-[8px] font-bold flex items-center gap-0.5 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Radio className="w-2.5 h-2.5" />
                      <span>Link</span>
                    </button>
                  )}
                </form>

                {ledMediaState.kind !== 'none' && (
                  <div className="flex items-center gap-1 ml-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => onChangeLedConfig({ useMedia: !ledConfig.useMedia })}
                      title={
                        ledMediaState.name
                          ? `${ledMediaState.name}${ledMediaState.sizeBytes ? ` (${formatMediaFileSize(ledMediaState.sizeBytes)})` : ''}`
                          : undefined
                      }
                      className={`h-[21px] sm:h-6 px-1.5 sm:px-2 rounded border text-[8.5px] sm:text-[9px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                        ledConfig.useMedia
                          ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                          : 'bg-white/8 border-white/15 text-slate-300'
                      }`}
                    >
                      <Film className="w-2.5 h-2.5 shrink-0" />
                      <span>
                        {ledConfig.useMedia
                          ? ledMediaState.kind === 'stream'
                            ? 'Stream ON'
                            : ledMediaState.sizeBytes
                            ? `Video · ${formatMediaFileSize(ledMediaState.sizeBytes)}`
                            : 'Video ON'
                          : 'Shader'}
                      </span>
                    </button>
                    {onClearLedMedia && (
                      <button
                        type="button"
                        onClick={onClearLedMedia}
                        title="Clear uploaded LED media"
                        className="h-[21px] sm:h-6 w-5 rounded border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/30 text-rose-200 flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
              {ledMediaState.error && (
                <p className="text-[8px] text-rose-300 leading-tight truncate" title={ledMediaState.error}>
                  {ledMediaState.error}
                </p>
              )}
              {vjStreamStatus === 'error' && vjStreamError && (
                <p className="text-[8px] text-rose-300 leading-tight truncate">{vjStreamError}</p>
              )}
            </div>
          </div>
        </div>

        {/* MIDDLE PANEL: SHOW MACROS + INSTANT FX BANK (Hold-to-Fire Tactile Pads) */}
        <div className="sm:col-span-3 lg:col-span-2 shrink-0 sm:min-h-0 p-1 sm:p-1.5 rounded-lg bg-[#0d1016] border border-white/10 flex flex-col gap-1 overflow-y-auto no-scrollbar">
          {placedControlHubs.length > 0 && (
            <div className="shrink-0 flex flex-wrap items-center gap-0.5 pb-1 border-b border-white/10">
              <span className="font-display text-[7px] font-bold tracking-wider text-violet-300 uppercase mr-0.5">
                Hubs:
              </span>
              {placedControlHubs.map((hubId) => {
                const preset = CONTROL_HUB_PRESETS[hubId];
                const isActive = consoleState.activeControlMode === hubId;
                return (
                  <button
                    key={hubId}
                    type="button"
                    title={preset.title}
                    onClick={() => onChangeConsole(preset.patch)}
                    className={`px-1.5 py-0.5 rounded text-[7.5px] font-bold border cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-violet-500/35 border-violet-300 text-white shadow-[0_0_8px_rgba(167,139,250,0.4)]'
                        : 'bg-white/6 border-white/15 text-slate-300 hover:bg-white/15'
                    }`}
                  >
                    {preset.shortName}
                  </button>
                );
              })}
            </div>
          )}

          {/* Pro Riddim / Dubstep Show Macros */}
          <div className="shrink-0 flex flex-col gap-0.5 sm:gap-1">
            <div className="flex items-center justify-between">
              <span className="font-display text-[8px] sm:text-[9px] font-bold tracking-widest text-amber-300 uppercase leading-none">
                {t.showMacrosTitle}
              </span>
              <span className="font-mono-tabular text-[7px] sm:text-[8px] text-slate-400 leading-none">
                RIDDIM / DROP
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-1 gap-1">
              {/* BUILD-UP (Hold or Toggle: 4s smooth ramp) */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  buildupDownTimeRef.current = performance.now();
                  buildupWasActiveAtDownRef.current = buildupActive;
                  if (!buildupActive) {
                    startBuildupRamp();
                  }
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                  const heldMs = performance.now() - buildupDownTimeRef.current;
                  if (buildupWasActiveAtDownRef.current || heldMs >= 320) {
                    stopBuildupRamp(true);
                  }
                }}
                onPointerCancel={() => stopBuildupRamp(true)}
                className={`relative overflow-hidden min-h-[25px] sm:min-h-[28px] lg:min-h-[32px] px-1.5 py-0.5 rounded-md border font-display text-[8.5px] sm:text-[9.5px] font-bold tracking-wide flex items-center justify-center gap-1 touch-none cursor-pointer transition-colors ${
                  buildupActive
                    ? 'bg-amber-500/25 border-amber-300 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.35)]'
                    : 'bg-gradient-to-b from-[#241b11] to-[#140f09] border-amber-500/40 text-amber-200 hover:border-amber-300'
                }`}
                title="Hold or Tap: Tightens beam spread, ramps scan speed & lifts tilt over 4s"
              >
                {buildupActive && (
                  <span
                    className="absolute inset-y-0 left-0 bg-amber-400/25 pointer-events-none"
                    style={{ width: `${Math.round(buildupProgress * 100)}%` }}
                  />
                )}
                <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 relative z-10 text-amber-300" />
                <span className="relative z-10 truncate">
                  {buildupActive
                    ? `BUILD ${Math.round(buildupProgress * 100)}%`
                    : t.buildUpBtn}
                </span>
              </button>

              {/* HEAVY DROP (Instant Trigger) */}
              <button
                type="button"
                onClick={handleHeavyDrop}
                className={`min-h-[25px] sm:min-h-[28px] lg:min-h-[32px] px-1.5 py-0.5 rounded-md border font-display text-[8.5px] sm:text-[9.5px] font-bold tracking-wide flex items-center justify-center gap-1 cursor-pointer transition-transform ${
                  dropFlashActive
                    ? 'bg-rose-500 border-white text-white shadow-[0_0_20px_rgba(244,63,94,0.85)] scale-[0.98]'
                    : 'bg-gradient-to-b from-[#33131d] to-[#1b0a10] border-rose-500/55 text-rose-100 hover:border-rose-300'
                }`}
                title="Instant Trigger: Overdrive + X-Beams + CO2 Cryo + Flame Jets + Bass Punch"
              >
                <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-rose-300" />
                <span className="truncate">{t.heavyDropBtn}</span>
              </button>

              {/* FAKE-OUT (Hold-to-95%-Blackout, instant snap back on release) */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  onChangeConsole({ fakeoutHold: true });
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                  onChangeConsole({ fakeoutHold: false });
                }}
                onPointerLeave={(e) => {
                  if (!e.currentTarget.hasPointerCapture?.(e.pointerId) && consoleState.fakeoutHold) {
                    onChangeConsole({ fakeoutHold: false });
                  }
                }}
                onPointerCancel={() => onChangeConsole({ fakeoutHold: false })}
                className={`min-h-[25px] sm:min-h-[28px] lg:min-h-[32px] px-1.5 py-0.5 rounded-md border font-display text-[8.5px] sm:text-[9.5px] font-bold tracking-wide flex items-center justify-center gap-1 touch-none cursor-pointer transition-colors ${
                  consoleState.fakeoutHold
                    ? 'bg-slate-950 border-white text-white shadow-[inset_0_0_12px_rgba(255,255,255,0.3)] scale-[0.98]'
                    : 'bg-gradient-to-b from-[#1a1d26] to-[#0b0d12] border-white/25 text-slate-200 hover:border-white/50'
                }`}
                title="Hold-to-Blackout: Drops stage & lasers to 95% darkness while held, snaps back on release"
              >
                <EyeOff className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-slate-300" />
                <span className="truncate">{t.fakeOutBtn}</span>
              </button>

              {/* TILT BEAT / KICK-SNARE SYNC + 140-170 BPM SELECTOR */}
              <div className="col-span-3 sm:col-span-1 flex items-stretch gap-1 min-w-0">
                <button
                  type="button"
                  aria-pressed={Boolean(consoleState.tiltBeatAutoActive || consoleState.tiltKickSnareHold)}
                  title={`Short Tap: Toggle ${consoleState.tiltBeatBpm ?? 150} BPM Auto Vertical Tilt Sweep · Press & Hold: Real-time MP3 Kick & Snare Sync`}
                  onPointerDown={(e) => {
                    if (e.pointerType !== 'mouse') {
                      try {
                        e.currentTarget.setPointerCapture?.(e.pointerId);
                      } catch {
                        // ignore unsupported pointer capture
                      }
                    }
                    clearTiltSyncTimer();
                    tiltSyncPointerActiveRef.current = true;
                    tiltSyncHoldEngagedRef.current = false;
                    tiltSyncHoldTimerRef.current = window.setTimeout(() => {
                      tiltSyncHoldTimerRef.current = null;
                      if (!tiltSyncPointerActiveRef.current) return;
                      tiltSyncHoldEngagedRef.current = true;
                      onChangeConsole({ tiltKickSnareHold: true });
                    }, 250);
                  }}
                  onPointerUp={(e) => {
                    try {
                      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    } catch {
                      // ignore
                    }
                    clearTiltSyncTimer();
                    if (!tiltSyncPointerActiveRef.current) {
                      if (consoleState.tiltKickSnareHold) {
                        onChangeConsole({ tiltKickSnareHold: false });
                      }
                      return;
                    }
                    tiltSyncPointerActiveRef.current = false;
                    if (tiltSyncHoldEngagedRef.current) {
                      tiltSyncHoldEngagedRef.current = false;
                      onChangeConsole({ tiltKickSnareHold: false });
                    } else {
                      onChangeConsole({
                        tiltBeatAutoActive: !consoleState.tiltBeatAutoActive,
                        tiltBeatBpm: consoleState.tiltBeatBpm ?? 150,
                        tiltKickSnareHold: false,
                      });
                    }
                  }}
                  onPointerLeave={(e) => {
                    let captured = false;
                    try {
                      captured = Boolean(e.currentTarget.hasPointerCapture?.(e.pointerId));
                    } catch {
                      captured = false;
                    }
                    if (captured) return;
                    clearTiltSyncTimer();
                    if (tiltSyncHoldEngagedRef.current || consoleState.tiltKickSnareHold) {
                      tiltSyncPointerActiveRef.current = false;
                      tiltSyncHoldEngagedRef.current = false;
                      onChangeConsole({ tiltKickSnareHold: false });
                    } else {
                      tiltSyncPointerActiveRef.current = false;
                    }
                  }}
                  onPointerCancel={() => {
                    clearTiltSyncTimer();
                    tiltSyncPointerActiveRef.current = false;
                    if (tiltSyncHoldEngagedRef.current || consoleState.tiltKickSnareHold) {
                      tiltSyncHoldEngagedRef.current = false;
                      onChangeConsole({ tiltKickSnareHold: false });
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onChangeConsole({
                        tiltBeatAutoActive: !consoleState.tiltBeatAutoActive,
                        tiltBeatBpm: consoleState.tiltBeatBpm ?? 150,
                        tiltKickSnareHold: false,
                      });
                    }
                  }}
                  className={`flex-1 min-w-0 relative overflow-hidden min-h-[26px] sm:min-h-[30px] lg:min-h-[34px] px-1.5 py-0.5 rounded-md border font-display text-[7.5px] sm:text-[8.5px] font-bold tracking-wide flex items-center justify-center gap-1 touch-none select-none cursor-pointer transition-all ${
                    consoleState.tiltKickSnareHold
                      ? 'bg-gradient-to-r from-fuchsia-600/45 via-rose-500/40 to-amber-500/45 border-fuchsia-300 text-white shadow-[0_0_18px_rgba(232,121,249,0.75)] scale-[0.99]'
                      : consoleState.tiltBeatAutoActive
                      ? 'bg-cyan-500/25 border-cyan-300 text-cyan-100 shadow-[0_0_14px_rgba(34,211,238,0.4)]'
                      : 'bg-gradient-to-b from-[#11212a] to-[#091217] border-cyan-400/40 text-cyan-200 hover:border-cyan-300'
                  }`}
                >
                  {consoleState.tiltKickSnareHold && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 bg-fuchsia-400/20 animate-pulse pointer-events-none"
                    />
                  )}
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className={`w-3.5 h-3.5 shrink-0 relative z-10 ${
                      consoleState.tiltKickSnareHold
                        ? 'text-fuchsia-200 animate-pulse'
                        : consoleState.tiltBeatAutoActive
                        ? 'text-cyan-200'
                        : 'text-cyan-300'
                    }`}
                  >
                    <path
                      d="M4 18V6M9 20V4M14 17V7M19 19V5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeDasharray={consoleState.tiltBeatAutoActive || consoleState.tiltKickSnareHold ? '3 1.5' : undefined}
                    />
                    <path
                      d="M2 12c2.5-4 4.5 4 7 0s4.5-4 7 0 4.5 4 6-1"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.9"
                    />
                  </svg>

                  <span className="relative z-10 truncate">
                    {consoleState.tiltKickSnareHold
                      ? 'KICK & SNARE...'
                      : consoleState.tiltBeatAutoActive
                      ? `TILT · ${consoleState.tiltBeatBpm ?? 150}`
                      : t.tiltBeatBtn}
                  </span>

                  {consoleState.tiltKickSnareHold ? (
                    <span className="relative z-10 w-2 h-2 rounded-full bg-fuchsia-300 shadow-[0_0_8px_#f0abfc] animate-ping shrink-0" />
                  ) : consoleState.tiltBeatAutoActive ? (
                    <span className="relative z-10 w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_6px_#22d3ee] shrink-0" />
                  ) : null}
                </button>

                {/* Compact 140-170 BPM Slider */}
                <div
                  className="shrink-0 flex flex-col justify-center gap-0.5 px-1 py-0.5 rounded-md bg-[#091217] border border-cyan-400/30 min-w-[54px] lg:min-w-[66px]"
                  title="Adjust Auto-Tilt Beat Tempo (140 - 170 BPM)"
                >
                  <div className="flex items-center justify-between gap-1 leading-none">
                    <span className="text-[6.5px] font-display font-bold text-slate-400 uppercase">
                      BPM
                    </span>
                    <span className="font-mono-tabular text-[8px] font-bold text-cyan-300">
                      {consoleState.tiltBeatBpm ?? 150}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={140}
                    max={170}
                    step={1}
                    aria-label="Tilt Beat BPM (140 to 170)"
                    value={consoleState.tiltBeatBpm ?? 150}
                    onChange={(e) =>
                      onChangeConsole({
                        tiltBeatBpm: Math.min(170, Math.max(140, parseInt(e.target.value, 10) || 150)),
                      })
                    }
                    className="w-full h-1.5 accent-cyan-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="h-px bg-white/10 shrink-0" />

          <div className="flex items-center justify-between shrink-0">
            <span className="font-display text-[8.5px] sm:text-[9px] font-bold tracking-widest text-rose-300 uppercase leading-none">
              {t.instantFxTitle}
            </span>
            <span className="font-mono-tabular text-[7px] sm:text-[8px] text-slate-400 leading-none">
              HOLD / FIRE
            </span>
          </div>

          <div className="grid grid-cols-3 sm:flex-1 sm:min-h-0 sm:grid-cols-3 sm:grid-rows-3 gap-0.5 sm:gap-1">
            {/* STROBE */}
            <button
              type="button"
              onPointerDown={() => onChangeConsole({ manualStrobeHold: true })}
              onPointerUp={() => onChangeConsole({ manualStrobeHold: false })}
              onPointerLeave={() => {
                if (consoleState.manualStrobeHold) onChangeConsole({ manualStrobeHold: false });
              }}
              onPointerCancel={() => onChangeConsole({ manualStrobeHold: false })}
              className={`min-h-[24px] sm:min-h-[26px] px-1 py-0.5 rounded-md border font-display text-[7px] sm:text-[8.5px] font-bold tracking-tight flex flex-col items-center justify-center gap-0.5 touch-none cursor-pointer transition-transform ${
                consoleState.manualStrobeHold
                  ? 'bg-white border-cyan-200 text-slate-950 shadow-[0_0_20px_rgba(255,255,255,0.9)] scale-[0.98]'
                  : 'bg-gradient-to-b from-[#232834] to-[#13161f] border-white/25 text-white hover:border-white/50'
              }`}
            >
              <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="text-center leading-tight">STROBE</span>
            </button>

            {/* CO2 CRYO JET */}
            <button
              type="button"
              onPointerDown={() => {
                clearDropTimer();
                onChangeConsole({ cryoBurst: true });
              }}
              onPointerUp={() => onChangeConsole({ cryoBurst: false })}
              onPointerLeave={() => {
                if (consoleState.cryoBurst && dropTimerRef.current === null) {
                  onChangeConsole({ cryoBurst: false });
                }
              }}
              onPointerCancel={() => onChangeConsole({ cryoBurst: false })}
              className={`min-h-[24px] sm:min-h-[26px] px-1 py-0.5 rounded-md border font-display text-[7px] sm:text-[8.5px] font-bold tracking-tight flex flex-col items-center justify-center gap-0.5 touch-none cursor-pointer transition-transform ${
                consoleState.cryoBurst
                  ? 'bg-sky-300 border-white text-slate-950 shadow-[0_0_18px_rgba(125,211,252,0.85)] scale-[0.98]'
                  : 'bg-gradient-to-b from-[#162534] to-[#0d161f] border-sky-400/40 text-sky-200 hover:border-sky-300'
              }`}
            >
              <Wind className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="text-center leading-tight">CRYO JET</span>
            </button>

            {/* COLD SPARKS */}
            <button
              type="button"
              onPointerDown={() => onChangeConsole({ sparksBurst: true })}
              onPointerUp={() => onChangeConsole({ sparksBurst: false })}
              onPointerLeave={() => {
                if (consoleState.sparksBurst) onChangeConsole({ sparksBurst: false });
              }}
              onPointerCancel={() => onChangeConsole({ sparksBurst: false })}
              className={`min-h-[24px] sm:min-h-[26px] px-1 py-0.5 rounded-md border font-display text-[7px] sm:text-[8.5px] font-bold tracking-tight flex flex-col items-center justify-center gap-0.5 touch-none cursor-pointer transition-transform ${
                consoleState.sparksBurst
                  ? 'bg-amber-300 border-white text-slate-950 shadow-[0_0_18px_rgba(252,211,77,0.85)] scale-[0.98]'
                  : 'bg-gradient-to-b from-[#2b2212] to-[#18130a] border-amber-400/40 text-amber-200 hover:border-amber-300'
              }`}
            >
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="text-center leading-tight">SPARKS</span>
            </button>

            {/* FLAME JETS */}
            <button
              type="button"
              onPointerDown={() => {
                clearDropTimer();
                onChangeConsole({ flamesBurst: true });
              }}
              onPointerUp={() => onChangeConsole({ flamesBurst: false })}
              onPointerLeave={() => {
                if (consoleState.flamesBurst && dropTimerRef.current === null) {
                  onChangeConsole({ flamesBurst: false });
                }
              }}
              onPointerCancel={() => onChangeConsole({ flamesBurst: false })}
              className={`min-h-[24px] sm:min-h-[26px] px-1 py-0.5 rounded-md border font-display text-[7px] sm:text-[8.5px] font-bold tracking-tight flex flex-col items-center justify-center gap-0.5 touch-none cursor-pointer transition-transform ${
                consoleState.flamesBurst
                  ? 'bg-orange-500 border-amber-200 text-slate-950 shadow-[0_0_22px_rgba(249,115,22,0.9)] scale-[0.98]'
                  : 'bg-gradient-to-b from-[#34180d] to-[#1e0d07] border-orange-500/45 text-orange-200 hover:border-orange-300'
              }`}
            >
              <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="text-center leading-tight">FLAME JETS</span>
            </button>

            {/* FLAME CANNON (Hold-to-Fire Festival Pyro Throwers) */}
            <button
              type="button"
              title="Hold to Fire: Launches tall volumetric stage fireballs, embers & smoke plumes with dynamic orange stage light"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                onChangeConsole({ flameCannonHold: true });
              }}
              onPointerUp={(e) => {
                if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                onChangeConsole({ flameCannonHold: false });
              }}
              onPointerLeave={(e) => {
                if (!e.currentTarget.hasPointerCapture?.(e.pointerId) && consoleState.flameCannonHold) {
                  onChangeConsole({ flameCannonHold: false });
                }
              }}
              onPointerCancel={() => onChangeConsole({ flameCannonHold: false })}
              className={`min-h-[24px] sm:min-h-[26px] px-1 py-0.5 rounded-md border font-display text-[7px] sm:text-[8.5px] font-bold tracking-tight flex flex-col items-center justify-center gap-0.5 touch-none cursor-pointer transition-transform ${
                consoleState.flameCannonHold
                  ? 'bg-gradient-to-t from-red-600 via-orange-500 to-amber-300 border-white text-slate-950 shadow-[0_0_24px_rgba(255,107,20,0.95)] scale-[0.98]'
                  : 'bg-gradient-to-b from-[#3d140c] to-[#1f0906] border-red-500/50 text-amber-200 hover:border-orange-300'
              }`}
            >
              <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-orange-400" />
              <span className="text-center leading-tight">FLAME CANNON</span>
            </button>

            {/* MEGA SMOKE (Hold or Tap Toggle) */}
            <button
              type="button"
              aria-pressed={consoleState.megaSmokeActive}
              title="Hold or Tap Toggle: Blasts thick billowing volumetric smoke clouds across stage & crowd"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                megaSmokeDownTimeRef.current = performance.now();
                megaSmokeWasActiveRef.current = Boolean(consoleState.megaSmokeActive);
                if (!consoleState.megaSmokeActive) {
                  onChangeConsole({ megaSmokeActive: true });
                }
              }}
              onPointerUp={(e) => {
                if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                const heldMs = performance.now() - megaSmokeDownTimeRef.current;
                if (megaSmokeWasActiveRef.current || heldMs >= 280) {
                  onChangeConsole({ megaSmokeActive: false });
                }
              }}
              onPointerCancel={() => onChangeConsole({ megaSmokeActive: false })}
              className={`min-h-[24px] sm:min-h-[26px] px-1 py-0.5 rounded-md border font-display text-[7px] sm:text-[8.5px] font-bold tracking-tight flex flex-col items-center justify-center gap-0.5 touch-none cursor-pointer transition-transform ${
                consoleState.megaSmokeActive
                  ? 'bg-slate-200 border-cyan-200 text-slate-950 shadow-[0_0_20px_rgba(226,232,240,0.75)] scale-[0.98]'
                  : 'bg-gradient-to-b from-[#1e242d] to-[#10141a] border-slate-400/40 text-slate-200 hover:border-slate-200'
              }`}
            >
              <CloudFog className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="text-center leading-tight">MEGA SMOKE</span>
            </button>

            {/* SKY FIREWORKS (Tap Salvo Launch) */}
            <button
              type="button"
              title="Launches Gold Peony, Red/White Chrysanthemum & Cyan Willow fireworks high above the stage"
              onClick={handleLaunchFireworks}
              className={`min-h-[24px] sm:min-h-[26px] px-1 py-0.5 rounded-md border font-display text-[7px] sm:text-[8.5px] font-bold tracking-tight flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-transform ${
                fwFlashActive
                  ? 'bg-fuchsia-400 border-white text-slate-950 shadow-[0_0_22px_rgba(232,121,249,0.9)] scale-[0.98]'
                  : 'bg-gradient-to-b from-[#2e1538] to-[#180a1f] border-fuchsia-400/45 text-fuchsia-200 hover:border-fuchsia-300'
              }`}
            >
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="text-center leading-tight">FIREWORKS</span>
            </button>

            {/* AUDIENCE BLINDER */}
            <button
              type="button"
              onPointerDown={() => onChangeConsole({ manualBlinderHold: true })}
              onPointerUp={() => onChangeConsole({ manualBlinderHold: false })}
              onPointerLeave={() => {
                if (consoleState.manualBlinderHold) {
                  onChangeConsole({ manualBlinderHold: false });
                }
              }}
              onPointerCancel={() => onChangeConsole({ manualBlinderHold: false })}
              className={`min-h-[24px] sm:min-h-[26px] px-1 py-0.5 rounded-md border font-display text-[7px] sm:text-[8.5px] font-bold tracking-tight flex flex-col items-center justify-center gap-0.5 touch-none cursor-pointer transition-transform ${
                consoleState.manualBlinderHold
                  ? 'bg-amber-400 border-white text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.85)] scale-[0.98]'
                  : 'bg-gradient-to-b from-[#2b2212] to-[#18130a] border-amber-400/40 text-amber-200 hover:border-amber-300'
              }`}
            >
              <Lightbulb className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="text-center leading-tight">BLINDER</span>
            </button>

            {/* LASER OVERDRIVE */}
            <button
              type="button"
              onPointerDown={() => {
                clearDropTimer();
                onChangeConsole({ laserOverdriveHold: true });
              }}
              onPointerUp={() => onChangeConsole({ laserOverdriveHold: false })}
              onPointerLeave={() => {
                if (consoleState.laserOverdriveHold && dropTimerRef.current === null) {
                  onChangeConsole({ laserOverdriveHold: false });
                }
              }}
              onPointerCancel={() => onChangeConsole({ laserOverdriveHold: false })}
              className={`min-h-[24px] sm:min-h-[26px] px-1 py-0.5 rounded-md border font-display text-[7px] sm:text-[8.5px] font-bold tracking-tight flex flex-col items-center justify-center gap-0.5 touch-none cursor-pointer transition-transform ${
                consoleState.laserOverdriveHold
                  ? 'bg-cyan-400 border-white text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.85)] scale-[0.98]'
                  : 'bg-gradient-to-b from-[#162933] to-[#0d1920] border-cyan-400/40 text-cyan-200 hover:border-cyan-300'
              }`}
            >
              <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="text-center leading-tight">OVERDRIVE</span>
            </button>
          </div>

          {/* Arena Crowd & Special FX Quick Row */}
          <div className="grid grid-cols-4 gap-0.5 sm:gap-1 mt-0.5 sm:mt-1 shrink-0">
            <button
              type="button"
              aria-pressed={Boolean(consoleState.waterfallPyroActive)}
              onClick={() =>
                onChangeConsole({ waterfallPyroActive: !consoleState.waterfallPyroActive })
              }
              className={`min-h-[20px] px-1 py-0.5 rounded border font-display text-[6.5px] sm:text-[7.5px] font-bold tracking-tight uppercase cursor-pointer truncate transition-colors ${
                consoleState.waterfallPyroActive
                  ? 'bg-amber-400 border-white text-slate-950'
                  : 'bg-[#1a140a] border-amber-400/35 text-amber-200 hover:border-amber-300'
              }`}
            >
              WATERFALL
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeConsole({ streamersSeq: (consoleState.streamersSeq ?? 0) + 1 })
              }
              className="min-h-[20px] px-1 py-0.5 rounded border font-display text-[6.5px] sm:text-[7.5px] font-bold tracking-tight uppercase cursor-pointer truncate bg-[#1b1224] border-fuchsia-400/40 text-fuchsia-200 hover:bg-fuchsia-500/25 transition-colors"
            >
              STREAMERS
            </button>
            <button
              type="button"
              aria-pressed={Boolean(consoleState.arenaBalloonsActive)}
              onClick={() =>
                onChangeConsole({ arenaBalloonsActive: !consoleState.arenaBalloonsActive })
              }
              className={`min-h-[20px] px-1 py-0.5 rounded border font-display text-[6.5px] sm:text-[7.5px] font-bold tracking-tight uppercase cursor-pointer truncate transition-colors ${
                consoleState.arenaBalloonsActive
                  ? 'bg-sky-400 border-white text-slate-950'
                  : 'bg-[#0e1924] border-sky-400/35 text-sky-200 hover:border-sky-300'
              }`}
            >
              BALLOONS
            </button>
            <button
              type="button"
              aria-pressed={(consoleState.wristbandMode ?? 'off') !== 'off'}
              onClick={() => {
                const order = ['off', 'wave', 'heart', 'ripple', 'beat_pulse'] as const;
                const cur = consoleState.wristbandMode ?? 'off';
                const next = order[(order.indexOf(cur) + 1) % order.length];
                onChangeConsole({ wristbandMode: next });
              }}
              className={`min-h-[20px] px-1 py-0.5 rounded border font-display text-[6.5px] sm:text-[7.5px] font-bold tracking-tight uppercase cursor-pointer truncate transition-colors ${
                (consoleState.wristbandMode ?? 'off') !== 'off'
                  ? 'bg-pink-400 border-white text-slate-950'
                  : 'bg-[#1f0f1a] border-pink-400/35 text-pink-200 hover:border-pink-300'
              }`}
            >
              {(consoleState.wristbandMode ?? 'off') === 'off'
                ? 'BANDS:OFF'
                : `BANDS:${(consoleState.wristbandMode ?? 'wave').replace('_pulse', '').toUpperCase()}`}
            </button>
          </div>
        </div>

        {/* BOTTOM / RIGHT PANEL: Pan / Tilt XY Pad + 6-Channel Pro DMX Faders Bank */}
        <div className="sm:col-span-4 lg:col-span-5 flex-1 min-h-[140px] sm:min-h-0 p-1 sm:p-1.5 rounded-lg bg-[#0d1016] border border-white/10 grid grid-cols-[minmax(0,0.68fr)_minmax(0,1.55fr)] gap-1 sm:gap-1.5 overflow-hidden">
          {/* 2D Pan / Tilt XY Pad */}
          <div className="min-h-0 flex flex-col gap-0.5 sm:gap-1">
            <div className="flex items-center justify-between gap-1 shrink-0">
              <span className="font-display text-[8.5px] sm:text-[9.5px] font-bold tracking-wider text-amber-300 uppercase flex items-center gap-1 truncate leading-none">
                <Crosshair className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                <span>{t.xyAimTitle}</span>
              </span>
              <button
                type="button"
                onClick={handleHomeReset}
                aria-label={`${t.homeAimBtn} — ${t.fxResetAim}`}
                title={t.fxResetAim}
                className={`px-1.5 sm:px-2 py-0.5 rounded border text-[8px] sm:text-[9px] font-display font-bold tracking-wider uppercase flex items-center gap-1 cursor-pointer shrink-0 leading-none transition-all ${
                  homeRamping
                    ? 'bg-cyan-400 border-white text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.85)]'
                    : 'bg-amber-500/22 hover:bg-amber-400/35 border-amber-400/65 text-amber-100 shadow-[0_0_8px_rgba(251,191,36,0.2)]'
                }`}
              >
                <span aria-hidden="true">🎯</span>
                <span>{t.homeAimBtn}</span>
              </button>
            </div>

            <div
              ref={padRef}
              onPointerDown={(e) => {
                stopHomeRamp();
                padDraggingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updatePanTiltFromPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!padDraggingRef.current) return;
                updatePanTiltFromPointer(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                if (!padDraggingRef.current) return;
                padDraggingRef.current = false;
                onChangeConsole({
                  moverPanOffset: latestPadRef.current.pan,
                  moverTiltOffset: latestPadRef.current.tilt,
                });
              }}
              onPointerCancel={() => {
                if (!padDraggingRef.current) return;
                padDraggingRef.current = false;
                onChangeConsole({
                  moverPanOffset: latestPadRef.current.pan,
                  moverTiltOffset: latestPadRef.current.tilt,
                });
              }}
              aria-label="Pan Tilt XY Pad"
              className="relative flex-1 min-h-[48px] rounded-md bg-[#040507] border border-white/15 shadow-[inset_0_2px_10px_rgba(0,0,0,0.9)] overflow-hidden touch-none cursor-crosshair"
            >
              <div className="absolute inset-x-0 top-1/2 h-px bg-white/12 pointer-events-none" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/12 pointer-events-none" />
              <div className="absolute inset-2 border border-dashed border-white/8 rounded-sm pointer-events-none" />

              <div
                ref={dotRef}
                className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full bg-amber-400 border-2 border-white shadow-[0_0_12px_rgba(251,191,36,0.95)] pointer-events-none"
                style={{
                  left: `${(consoleState.moverPanOffset * 0.5 + 0.5) * 100}%`,
                  top: `${(consoleState.moverTiltOffset * 0.5 + 0.5) * 100}%`,
                }}
              />
              <span
                ref={coordsRef}
                className="absolute bottom-1 right-1 font-mono-tabular text-[8.5px] text-slate-400 pointer-events-none"
              >
                X:{Math.round(consoleState.moverPanOffset * 100)} Y:
                {Math.round(consoleState.moverTiltOffset * 100)}
              </span>
            </div>
          </div>

          {/* 6-Channel Pro DMX Faders Bank */}
          <div className="min-h-0 flex flex-col gap-0.5 sm:gap-1">
            <span className="font-display text-[8.5px] sm:text-[9.5px] font-bold tracking-wider text-slate-300 uppercase shrink-0 leading-none">
              {t.dmxFadersTitle}
            </span>
            <div className="flex-1 min-h-0 grid grid-cols-6 gap-0.5 sm:gap-1 px-0.5 sm:px-1 py-0.5 sm:py-1 rounded-md bg-[#080a0e] border border-white/10">
              <VerticalFader
                label={t.faderMaster}
                value={consoleState.masterDimmer}
                accentHex="#34d399"
                onLiveChange={(next) => liveChange({ masterDimmer: next })}
                onChange={(next) => onChangeConsole({ masterDimmer: next })}
              />
              <VerticalFader
                label={t.faderTilt}
                value={consoleState.manualTiltHeight}
                accentHex="#fbbf24"
                onLiveChange={(next) => liveChange({ manualTiltHeight: next })}
                onChange={(next) => onChangeConsole({ manualTiltHeight: next })}
              />
              <VerticalFader
                label={t.faderSpread}
                value={spreadValue}
                accentHex="#a78bfa"
                onLiveChange={(next) => {
                  stopHomeRamp();
                  updateSpreadFader(next, false);
                }}
                onChange={(next) => {
                  stopHomeRamp();
                  updateSpreadFader(next, true);
                }}
              />
              <VerticalFader
                label={t.faderRotate}
                value={rotateValue}
                accentHex="#e879f9"
                onLiveChange={(next) => {
                  stopHomeRamp();
                  liveChange({ patternRotate: next });
                }}
                onChange={(next) => {
                  stopHomeRamp();
                  onChangeConsole({ patternRotate: next });
                }}
              />
              <VerticalFader
                label={t.faderSpeed}
                value={consoleState.movementSpeed}
                accentHex="#22d3ee"
                onLiveChange={(next) => liveChange({ movementSpeed: next })}
                onChange={(next) => onChangeConsole({ movementSpeed: next })}
              />
              <VerticalFader
                label={t.faderHaze}
                value={consoleState.hazeDensity}
                accentHex="#94a3b8"
                onLiveChange={(next) => liveChange({ hazeDensity: next })}
                onChange={(next) => onChangeConsole({ hazeDensity: next })}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
