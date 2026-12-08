import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Film,
  FlipHorizontal,
  FlipVertical,
  Hash,
  Lightbulb,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Tv,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { LED_MEDIA_FILE_ACCEPT, formatMediaFileSize } from '../utils/ledMediaHelpers';
import {
  CATALOG_ITEMS,
  createDefaultCalibration,
  isCalibratableType,
  type BlockType,
  type CameraPresetId,
  type ConsoleState,
  type CueSnapshot,
  type FixtureCalibration,
  type LedMediaState,
  type LedWallConfig,
  type VjStreamStatus,
  type VoxelBlock,
} from '../types/stage';
import { resolveEffectiveCalibration } from '../stage/calibration';
import {
  FX_QUICK_GROUPS,
  FX_SIMPLE_TABS,
  beamThicknessToAngleDeg,
  computeAlignmentPatchForBlocks,
  computeAutoPatchUpdates,
  computeDmxPatchMap,
  computeGroupCounts,
  filterBlocksByFxTab,
  formatDmxAddress,
  getFxSimpleTabForType,
  panOffsetToDegrees,
  tiltOffsetToDegrees,
  type FxSimpleTab,
  type RigAlignmentPreset,
} from '../stage/fxSetupHelpers';

import type { AppLanguage } from '../i18n/translations';

const CATALOG_SHORT_LABEL_MAP = new Map<BlockType, string>(
  CATALOG_ITEMS.map((c) => [c.type, c.shortLabel])
);

const FRIENDLY_GEAR_LABELS_BY_LANG: Record<AppLanguage, Partial<Record<BlockType, string>>> = {
  en: {
    kvant_spectrum: 'Spectrum Laser',
    beambar_10r: 'BeamBar Laser',
    ivl_photon: 'IVL Curtain',
    kvant_architect: 'Sky Laser',
    kvant_logolas: 'Logo Laser',
    tarm_20: 'tarm 20 Laser',
    pl_10000: 'PL-10000 Laser',
    skywriter_m20: 'Skywriter Laser',
    scorpion_dual: 'Scorpion Laser',
    circular_halo_360: 'Halo 360° Laser',
    ds_1000rgb: 'DS-1000 Laser',
    beam_mover: 'Moving Beam',
    wash_mover: 'Wash Light',
    blinder: 'Stage Blinder',
    kinetic_truss_tri: 'Kinetic LED Tri Pod',
    gyro_orb_mover: 'GyroSphere Ring Mover',
    led_wall: 'LED Screen',
  },
  fr: {
    kvant_spectrum: 'Laser Spectrum',
    beambar_10r: 'Barre BeamBar',
    ivl_photon: 'Rideau IVL',
    kvant_architect: 'Laser Ciel',
    kvant_logolas: 'Laser Logo',
    tarm_20: 'Laser tarm 20',
    pl_10000: 'Laser PL-10000',
    skywriter_m20: 'Laser Skywriter',
    scorpion_dual: 'Laser Scorpion',
    circular_halo_360: 'Lustre Laser Halo 360°',
    ds_1000rgb: 'Laser DS-1000',
    beam_mover: 'Lyre Beam',
    wash_mover: 'Projecteur Wash',
    blinder: 'Blinder Scène',
    kinetic_truss_tri: 'Pod Triangle Cinétique',
    gyro_orb_mover: 'Lyre GyroSphère 360°',
    led_wall: 'Écran LED',
  },
  de: {
    kvant_spectrum: 'Spectrum-Laser',
    beambar_10r: 'BeamBar-Laser',
    ivl_photon: 'IVL-Vorhang',
    kvant_architect: 'Sky-Laser',
    kvant_logolas: 'Logo-Laser',
    tarm_20: 'tarm 20 Laser',
    pl_10000: 'PL-10000 Laser',
    skywriter_m20: 'Skywriter-Laser',
    scorpion_dual: 'Scorpion-Laser',
    circular_halo_360: '360° Laser-Halo',
    ds_1000rgb: 'DS-1000 Laser',
    beam_mover: 'Beam Moving Head',
    wash_mover: 'Wash-Scheinwerfer',
    blinder: 'Bühnen-Blinder',
    kinetic_truss_tri: 'Kinetisches LED-Dreieck',
    gyro_orb_mover: 'GyroSphere Moving Head',
    led_wall: 'LED-Wand',
  },
  ar: {
    kvant_spectrum: 'ليزر Spectrum',
    beambar_10r: 'شريط BeamBar',
    ivl_photon: 'ستارة IVL',
    kvant_architect: 'ليزر السماء',
    kvant_logolas: 'ليزر الشعار',
    tarm_20: 'ليزر tarm 20',
    pl_10000: 'ليزر PL-10000',
    skywriter_m20: 'ليزر Skywriter',
    scorpion_dual: 'ليزر Scorpion',
    circular_halo_360: 'هالة ليزر 360°',
    ds_1000rgb: 'ليزر DS-1000',
    beam_mover: 'كشاف Beam متحرك',
    wash_mover: 'إضاءة Wash',
    blinder: 'بلايندر المسرح',
    kinetic_truss_tri: 'مثلث LED حركي',
    gyro_orb_mover: 'حلقة GyroSphere 360°',
    led_wall: 'شاشة LED',
  },
};

function getFriendlyGearLabel(type: BlockType, language: AppLanguage): string {
  return (
    FRIENDLY_GEAR_LABELS_BY_LANG[language]?.[type] ??
    FRIENDLY_GEAR_LABELS_BY_LANG.en[type] ??
    CATALOG_SHORT_LABEL_MAP.get(type) ??
    type
  );
}

function getDefaultTypeForTab(tab: FxSimpleTab): BlockType {
  if (tab === 'lasers') return 'kvant_spectrum';
  if (tab === 'led') return 'led_wall';
  return 'beam_mover';
}

interface HardwareSliderProps {
  label: string;
  badgeText: string;
  value: number;
  min: number;
  max: number;
  step: number;
  accent?: 'cyan' | 'amber' | 'violet' | 'rose';
  bipolar?: boolean;
  ariaLabel: string;
  onChange: (value: number) => void;
}

const SLIDER_ACCENT_STYLES: Record<
  NonNullable<HardwareSliderProps['accent']>,
  { fill: string; badge: string; thumb: string }
> = {
  cyan: {
    fill: 'from-cyan-500/80 to-sky-400 shadow-[0_0_12px_rgba(34,211,238,0.45)]',
    badge: 'text-cyan-200 border-cyan-400/40 bg-cyan-950/50',
    thumb: 'bg-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.85)]',
  },
  amber: {
    fill: 'from-amber-500/80 to-yellow-300 shadow-[0_0_12px_rgba(251,191,36,0.45)]',
    badge: 'text-amber-200 border-amber-400/40 bg-amber-950/50',
    thumb: 'bg-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.85)]',
  },
  violet: {
    fill: 'from-violet-500/80 to-fuchsia-400 shadow-[0_0_12px_rgba(167,139,250,0.45)]',
    badge: 'text-violet-200 border-violet-400/40 bg-violet-950/50',
    thumb: 'bg-violet-300 shadow-[0_0_10px_rgba(167,139,250,0.85)]',
  },
  rose: {
    fill: 'from-rose-500/80 to-amber-400 shadow-[0_0_12px_rgba(244,63,94,0.45)]',
    badge: 'text-rose-200 border-rose-400/45 bg-rose-950/50',
    thumb: 'bg-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.85)]',
  },
};

const TICK_INDICES = [0, 1, 2, 3, 4, 5, 6, 7, 8];

const HardwareSlider: React.FC<HardwareSliderProps> = ({
  label,
  badgeText,
  value,
  min,
  max,
  step,
  accent = 'cyan',
  bipolar = false,
  ariaLabel,
  onChange,
}) => {
  const styles = SLIDER_ACCENT_STYLES[accent];
  const span = Math.max(0.0001, max - min);
  const pct = Math.max(0, Math.min(100, ((value - min) / span) * 100));

  const fillStyle: React.CSSProperties = bipolar
    ? pct >= 50
      ? { left: '50%', width: `${pct - 50}%` }
      : { left: `${pct}%`, width: `${50 - pct}%` }
    : { left: '0%', width: `${pct}%` };

  return (
    <div className="flex flex-col gap-1 select-none">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-300 tracking-wide truncate">
          {label}
        </span>
        <span
          className={`px-1.5 py-0.5 rounded border font-mono-tabular text-[10.5px] font-bold leading-none whitespace-nowrap ${styles.badge}`}
        >
          {badgeText}
        </span>
      </div>

      <div className="relative h-7 rounded-lg bg-[#05080d] border border-white/15 shadow-inner overflow-hidden flex items-center px-1.5">
        {/* Tick marks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2 bottom-1 flex items-end justify-between opacity-35"
        >
          {TICK_INDICES.map((idx) => (
            <span
              key={idx}
              className={`w-px bg-slate-300 ${idx === 4 ? 'h-2.5 opacity-90' : 'h-1.5'}`}
            />
          ))}
        </div>

        {/* Center-zero marker for bipolar pan/tilt */}
        {bipolar && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1 bottom-1 w-px bg-white/30"
          />
        )}

        {/* Track groove */}
        <div className="pointer-events-none relative w-full h-2 rounded-full bg-white/8 overflow-hidden">
          <div
            className={`absolute top-0 bottom-0 rounded-full bg-gradient-to-r transition-[left,width] duration-75 ${styles.fill}`}
            style={fillStyle}
          />
        </div>

        {/* Illuminated fader cap thumb */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-5 rounded-sm border border-slate-950 transition-[left] duration-75 ${styles.thumb}`}
          style={{ left: `calc(${pct}% * 0.92 + 4%)` }}
        />

        {/* Accessible native input overlay */}
        <input
          type="range"
          aria-label={ariaLabel}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
      </div>
    </div>
  );
};

interface FxRigSetupOverlayProps {
  blocks: VoxelBlock[];
  selectedFxBlockId: string | null;
  selectedFxModelType: BlockType;
  consoleState: ConsoleState;
  activeCamPreset?: CameraPresetId;
  onSelectCameraPreset?: (id: CameraPresetId) => void;
  onToggleCinemaOrbit?: () => void;
  ledConfig: LedWallConfig;
  ledMediaState: LedMediaState;
  vjStreamStatus: VjStreamStatus;
  vjStreamCode: string;
  vjStreamError: string | null;
  onSelectFxBlock: (id: string | null) => void;
  onSelectFxModelType: (type: BlockType) => void;
  onUpdateBlockCalibration: (blockId: string, patch: Partial<FixtureCalibration>) => void;
  onBatchUpdateBlockCalibrations?: (updates: Record<string, Partial<FixtureCalibration>>) => void;
  onUpdateModelCalibration: (type: BlockType, patch: Partial<FixtureCalibration>) => void;
  onChangeConsole: (patch: Partial<ConsoleState>) => void;
  onChangeLedConfig: (patch: Partial<LedWallConfig>) => void;
  onUploadLedMedia: (file: File) => void;
  onClearLedMedia?: () => void;
  onConnectVjStream: (code: string) => void;
  onDisconnectVjStream: () => void;
  onSaveCue: (slotId: number, name: string) => void;
  onLoadCue: (cue: CueSnapshot) => void;
  onClearCue: (slotId: number) => void;
}

const ALIGNMENT_PRESETS: Array<{ id: RigAlignmentPreset; icon: string }> = [
  { id: 'parallel', icon: '‖' },
  { id: 'fan_out', icon: '⋁' },
  { id: 'cross_aim', icon: '✕' },
  { id: 'center_focus', icon: '◎' },
];

const FxRigSetupOverlayInner: React.FC<FxRigSetupOverlayProps> = ({
  blocks,
  selectedFxBlockId,
  selectedFxModelType,
  consoleState,
  activeCamPreset = 'front',
  onSelectCameraPreset,
  onToggleCinemaOrbit,
  ledConfig,
  ledMediaState,
  onSelectFxBlock,
  onSelectFxModelType,
  onUpdateBlockCalibration,
  onBatchUpdateBlockCalibrations,
  onUpdateModelCalibration,
  onChangeConsole,
  onChangeLedConfig,
  onUploadLedMedia,
  onClearLedMedia,
}) => {
  const { language, t } = useI18n();
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const [drawerCollapsed, setDrawerCollapsed] = useState<boolean>(false);

  const fxTabLabels: Record<FxSimpleTab, string> = {
    lasers: t.fxTabLasers,
    lights: t.fxTabLights,
    led: t.fxTabLed,
  };

  const alignLabels: Record<RigAlignmentPreset, string> = {
    parallel: t.alignParallel,
    fan_out: t.alignFanOut,
    cross_aim: t.alignCrossAim,
    center_focus: t.alignCenterFocus,
  };

  const calibratableBlocks = useMemo(
    () => blocks.filter((b) => isCalibratableType(b.type)),
    [blocks]
  );

  const selectedBlock = useMemo(
    () => calibratableBlocks.find((b) => b.id === selectedFxBlockId) ?? null,
    [calibratableBlocks, selectedFxBlockId]
  );

  const [activeTab, setActiveTab] = useState<FxSimpleTab>(() =>
    getFxSimpleTabForType(selectedBlock?.type ?? selectedFxModelType)
  );

  useEffect(() => {
    if (selectedBlock) {
      setActiveTab(getFxSimpleTabForType(selectedBlock.type));
      setDrawerCollapsed(false);
    }
  }, [selectedBlock]);

  const tabBlocks = useMemo(
    () => filterBlocksByFxTab(calibratableBlocks, activeTab),
    [calibratableBlocks, activeTab]
  );

  const tabModelGroups = useMemo(() => {
    const counts = new Map<BlockType, number>();
    for (const b of tabBlocks) {
      counts.set(b.type, (counts.get(b.type) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([type, count]) => ({
      type,
      count,
      label: getFriendlyGearLabel(type, language),
    }));
  }, [tabBlocks, language]);

  const activeGearType: BlockType = useMemo(() => {
    if (selectedBlock) return selectedBlock.type;
    if (
      getFxSimpleTabForType(selectedFxModelType) === activeTab &&
      tabModelGroups.some((g) => g.type === selectedFxModelType)
    ) {
      return selectedFxModelType;
    }
    if (tabModelGroups.length > 0) {
      return tabModelGroups[0].type;
    }
    return getDefaultTypeForTab(activeTab);
  }, [selectedBlock, selectedFxModelType, activeTab, tabModelGroups]);

  const activeCal: FixtureCalibration = useMemo(() => {
    if (selectedBlock) {
      return resolveEffectiveCalibration(selectedBlock, consoleState);
    }
    const base = createDefaultCalibration(activeGearType);
    const modelPatch = consoleState.modelCalibrations?.[activeGearType];
    return {
      ...base,
      ...(modelPatch ?? {}),
    };
  }, [selectedBlock, activeGearType, consoleState]);

  const dmxPatchMap = useMemo(() => computeDmxPatchMap(blocks), [blocks]);

  const activeDmxAddress = useMemo(() => {
    if (selectedBlock) {
      if (selectedBlock.calibration?.dmxUniverse && selectedBlock.calibration?.dmxChannel) {
        return formatDmxAddress(
          selectedBlock.calibration.dmxUniverse,
          selectedBlock.calibration.dmxChannel
        );
      }
      return dmxPatchMap.get(selectedBlock.id)?.formatted ?? formatDmxAddress(1, 1);
    }
    const firstMatch = tabBlocks.find((b) => b.type === activeGearType) ?? tabBlocks[0];
    if (firstMatch) {
      return dmxPatchMap.get(firstMatch.id)?.formatted ?? formatDmxAddress(1, 1);
    }
    return formatDmxAddress(1, 1);
  }, [selectedBlock, tabBlocks, activeGearType, dmxPatchMap]);

  const groupCounts = useMemo(
    () => computeGroupCounts(calibratableBlocks, consoleState.modelCalibrations),
    [calibratableBlocks, consoleState.modelCalibrations]
  );

  const updateCal = (patch: Partial<FixtureCalibration>) => {
    if (selectedBlock) {
      onUpdateBlockCalibration(selectedBlock.id, patch);
    } else {
      onUpdateModelCalibration(activeGearType, patch);
    }
  };

  const handleSelectTopTab = (tab: FxSimpleTab) => {
    setActiveTab(tab);
    onSelectFxBlock(null);
    const matching = filterBlocksByFxTab(calibratableBlocks, tab);
    onSelectFxModelType(matching[0]?.type ?? getDefaultTypeForTab(tab));
  };

  const handleApplyAlignment = (preset: RigAlignmentPreset) => {
    const patches = computeAlignmentPatchForBlocks(blocks, activeTab, preset);
    if (patches.length > 0 && onBatchUpdateBlockCalibrations) {
      const updateRecord: Record<string, Partial<FixtureCalibration>> = {};
      for (const p of patches) {
        updateRecord[p.id] = { panOffset: p.panOffset, tiltOffset: p.tiltOffset };
      }
      onBatchUpdateBlockCalibrations(updateRecord);
    } else {
      updateCal({ panOffset: 0, tiltOffset: 0 });
    }
  };

  const handleAutoPatch = () => {
    const autoUpdates = computeAutoPatchUpdates(blocks);
    if (autoUpdates.length === 0 || !onBatchUpdateBlockCalibrations) return;
    const updateRecord: Record<string, Partial<FixtureCalibration>> = {};
    for (const u of autoUpdates) {
      updateRecord[u.id] = { dmxUniverse: u.dmxUniverse, dmxChannel: u.dmxChannel };
    }
    onBatchUpdateBlockCalibrations(updateRecord);
  };

  const handleResetAim = () => {
    updateCal({
      panOffset: 0,
      tiltOffset: 0,
      beamThickness: 1.0,
      invertPan: false,
      invertTilt: false,
    });
  };

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUploadLedMedia(file);
    e.target.value = '';
  };

  const activeGearLabel = getFriendlyGearLabel(activeGearType, language);
  const showLedOrLogoExtras =
    activeTab === 'led' ||
    activeGearType === 'led_wall' ||
    activeGearType === 'kvant_logolas';
  const isVideoPlaying = ledConfig.videoPlaying ?? true;
  const isUnifiedWall = (ledConfig.mappingMode ?? 'unified') === 'unified';

  const panDeg = panOffsetToDegrees(activeCal.panOffset);
  const tiltDeg = tiltOffsetToDegrees(activeCal.tiltOffset);
  const beamAngleDeg = beamThicknessToAngleDeg(activeCal.beamThickness);
  const safetyEnabled = Boolean(consoleState.laserSafetyEnabled);
  const safetyHeight = Math.max(0.5, Math.min(5.0, consoleState.laserSafetyHeight ?? 1.8));
  const mirrorEnabled = Boolean(consoleState.mirrorRigEditing);

  const cameraButtons: Array<{ id: CameraPresetId; label: string }> = [
    { id: 'dj', label: t.camDjPov },
    { id: 'rail', label: t.camFrontRailShort },
    { id: 'crowd', label: t.camCrowdWide },
    { id: 'top', label: t.camAerialDrone },
  ];

  return (
    <>
      <input
        ref={mediaInputRef}
        type="file"
        accept={LED_MEDIA_FILE_ACCEPT}
        onChange={handleMediaChange}
        className="hidden"
        aria-label="Upload Video or Image for LED Screen"
      />

      {/* CLEAN TOP HUD: Zero Overlap Between Category Tabs, Hint Pill, and Camera Presets */}
      <div className="pointer-events-none absolute inset-x-2 sm:inset-x-3 top-2 z-20 flex flex-col gap-1.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-1.5 min-w-0">
          {/* Left: Category Tabs + Sleek Tap-Hint Badge */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 min-w-0">
            <div
              className="flex items-center gap-1 p-1 rounded-xl bg-[#070a10]/94 border border-white/15 shadow-xl max-w-full overflow-x-auto no-scrollbar"
              role="tablist"
              aria-label="Choose Stage Gear Category"
            >
              {FX_SIMPLE_TABS.map((tab) => {
                const count = filterBlocksByFxTab(calibratableBlocks, tab.id).length;
                const isActive = activeTab === tab.id;
                const TabIcon =
                  tab.id === 'lasers' ? Sparkles : tab.id === 'led' ? Tv : Lightbulb;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectTopTab(tab.id)}
                    className={`px-1.5 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-semibold flex items-center gap-1 sm:gap-1.5 whitespace-nowrap cursor-pointer transition-colors min-h-[28px] sm:min-h-[30px] shrink-0 ${
                      isActive
                        ? 'bg-violet-500 text-white shadow-[0_0_12px_rgba(139,92,246,0.45)]'
                        : 'text-slate-200 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <TabIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{fxTabLabels[tab.id]}</span>
                    {count > 0 && (
                      <span
                        className={`text-[10px] font-mono-tabular px-1 rounded ${
                          isActive ? 'bg-black/30 text-white' : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Sleek Floating Hint Badge (Zero Collision & No Half-Clip on Mobile) */}
            <div className="px-2.5 h-7 sm:h-[36px] rounded-xl bg-[#070a10]/90 border border-cyan-400/30 text-[10.5px] sm:text-[11px] text-cyan-100 flex items-center gap-1.5 sm:gap-2 shadow-lg max-w-full">
              <Crosshair className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span className="truncate">
                {selectedBlock
                  ? `${t.editingBlockBadge}: ${activeGearLabel}`
                  : t.tapFixtureHint}
              </span>
              {selectedBlock && (
                <button
                  type="button"
                  onClick={() => onSelectFxBlock(null)}
                  className="px-1.5 py-0.5 rounded bg-violet-500/25 hover:bg-violet-500/45 border border-violet-400/50 text-[10px] font-semibold text-violet-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.editingAllModelBtn}
                </button>
              )}
            </div>
          </div>

          {/* Right: Dedicated Viewport Camera Preset Bar (Wraps cleanly on narrow phones) */}
          <div
            role="group"
            aria-label="Viewport Camera Presets"
            className="pointer-events-auto flex flex-wrap sm:flex-nowrap items-center justify-center sm:justify-start gap-1 p-1 rounded-xl bg-[#070a10]/94 border border-white/15 shadow-xl max-w-full shrink-0"
          >
            <span className="hidden sm:flex items-center px-1 text-slate-400 shrink-0">
              <Camera className="w-3.5 h-3.5" />
            </span>
            {cameraButtons.map((cam) => {
              const active = !consoleState.cinemaOrbit && activeCamPreset === cam.id;
              return (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => onSelectCameraPreset?.(cam.id)}
                  className={`px-2 py-1 rounded-lg text-[10.5px] sm:text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[26px] sm:min-h-[28px] ${
                    active
                      ? 'bg-cyan-500/25 border border-cyan-400/60 text-cyan-100'
                      : 'text-slate-300 hover:text-white hover:bg-white/10 border border-transparent'
                  }`}
                >
                  {cam.label}
                </button>
              );
            })}
            {onToggleCinemaOrbit && (
              <button
                type="button"
                onClick={onToggleCinemaOrbit}
                aria-pressed={Boolean(consoleState.cinemaOrbit)}
                className={`px-2 py-1 rounded-lg text-[10.5px] sm:text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[26px] sm:min-h-[28px] border ${
                  consoleState.cinemaOrbit
                    ? 'bg-amber-500/25 border-amber-400/65 text-amber-100 shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                {t.camAutoOrbit}
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Model Quick-Filter Chips (Normal Flex Flow — Never Overlaps Tabs) */}
        {!selectedBlock && tabModelGroups.length > 1 && (
          <div className="pointer-events-auto flex flex-nowrap items-center gap-1 overflow-x-auto whitespace-nowrap no-scrollbar max-w-full">
            {tabModelGroups.map((g) => {
              const isActive = activeGearType === g.type;
              return (
                <button
                  key={g.type}
                  type="button"
                  onClick={() => onSelectFxModelType(g.type)}
                  className={`px-2 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-violet-500/35 border-violet-300 text-white'
                      : 'bg-[#070a10]/88 border-white/12 text-slate-300 hover:bg-white/12'
                  }`}
                >
                  {g.label} ({g.count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* COLLAPSIBLE PRO HARDWARE BOTTOM-SHEET DRAWER */}
      <section
        aria-label="Pro Rig Calibration Drawer"
        className="fixed bottom-2 left-1/2 -translate-x-1/2 z-20 w-[min(980px,97vw)] bg-[#07090e]/95 border border-white/15 rounded-2xl shadow-[0_14px_44px_rgba(0,0,0,0.88)] flex flex-col overflow-hidden safe-area-bottom"
      >
        {/* Persistent Drawer Handle + DMX Patch Inspector Header */}
        <div className="px-3 py-2 bg-[#0b0e16] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-display text-xs sm:text-sm font-bold text-white tracking-wide truncate">
              {activeGearLabel}
            </span>

            {/* Pro Hardware DMX Patch Badge */}
            <span
              title={t.dmxPatchLabel}
              className="px-2 py-0.5 rounded-md bg-emerald-500/12 border border-emerald-400/45 font-mono-tabular text-[10.5px] font-bold text-emerald-200 whitespace-nowrap"
            >
              {activeDmxAddress}
            </span>

            {onBatchUpdateBlockCalibrations && calibratableBlocks.length > 0 && (
              <button
                type="button"
                onClick={handleAutoPatch}
                className="px-2 py-0.5 rounded-md bg-white/8 hover:bg-emerald-500/20 border border-white/15 hover:border-emerald-400/50 text-[10px] font-semibold text-slate-200 hover:text-emerald-100 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              >
                <Hash className="w-3 h-3 text-emerald-300" />
                <span>{t.autoPatchBtn}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Mirror Pan/Tilt Toggle */}
            <button
              type="button"
              onClick={() => onChangeConsole({ mirrorRigEditing: !mirrorEnabled })}
              aria-pressed={mirrorEnabled}
              className={`px-2 py-1 rounded-lg border text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                mirrorEnabled
                  ? 'bg-cyan-500/25 border-cyan-400/65 text-cyan-100 shadow-[0_0_10px_rgba(34,211,238,0.25)]'
                  : 'bg-white/6 border-white/12 text-slate-300 hover:text-white hover:bg-white/12'
              }`}
            >
              <Compass className="w-3 h-3 text-cyan-300" />
              <span>{t.mirrorPanTilt}</span>
            </button>

            {/* Drawer Collapse / Expand Toggle */}
            <button
              type="button"
              onClick={() => setDrawerCollapsed((v) => !v)}
              aria-expanded={!drawerCollapsed}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[10.5px] font-bold text-slate-100 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              {drawerCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5 text-cyan-300" />
                  <span>{t.expandDrawer}</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5 text-cyan-300" />
                  <span>{t.collapseDrawer}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Console Controls Body */}
        {!drawerCollapsed && (
          <div className="max-h-[46dvh] lg:max-h-[42dvh] overflow-y-auto console-scroll p-2.5 sm:p-3 flex flex-col gap-2.5">
            {/* Pre-Show Beam Symmetry & Audience Safety Horizon Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 px-2.5 py-2 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10.5px] font-display font-bold uppercase tracking-wider text-slate-400 mr-1">
                  {t.rigAlignmentTitle}:
                </span>
                {ALIGNMENT_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleApplyAlignment(p.id)}
                    className="px-2 py-1 rounded-md bg-white/7 hover:bg-violet-500/25 border border-white/12 hover:border-violet-400/55 text-[10.5px] font-semibold text-slate-200 hover:text-white flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <span className="font-mono-tabular text-cyan-300">{p.icon}</span>
                    <span>{alignLabels[p.id]}</span>
                  </button>
                ))}
              </div>

              {activeTab === 'lasers' && (
                <div className="flex flex-wrap items-center gap-2 lg:min-w-[320px]">
                  <button
                    type="button"
                    onClick={() => onChangeConsole({ laserSafetyEnabled: !safetyEnabled })}
                    aria-pressed={safetyEnabled}
                    className={`px-2 py-1 rounded-md border text-[10.5px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      safetyEnabled
                        ? 'bg-rose-500/20 border-rose-400/65 text-rose-100 shadow-[0_0_10px_rgba(244,63,94,0.22)]'
                        : 'bg-white/6 border-white/12 text-slate-300 hover:text-white'
                    }`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>{t.laserSafetyHorizon}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onChangeConsole({ laserOcclusion: consoleState.laserOcclusion === false })
                    }
                    aria-pressed={consoleState.laserOcclusion !== false}
                    title="Real-time 3D Laser Occlusion — beams stop on solid stages, LED walls, scenic & floor with glowing hit-spots"
                    className={`px-2 py-1 rounded-md border text-[10.5px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      consoleState.laserOcclusion !== false
                        ? 'bg-emerald-500/20 border-emerald-400/65 text-emerald-100 shadow-[0_0_10px_rgba(16,185,129,0.22)]'
                        : 'bg-white/6 border-white/12 text-slate-300 hover:text-white'
                    }`}
                  >
                    <span>Solid Stop {consoleState.laserOcclusion !== false ? 'ON' : 'OFF'}</span>
                  </button>

                  {safetyEnabled && (
                    <div className="flex-1 min-w-[155px]">
                      <HardwareSlider
                        label={t.safetyHeightLabel}
                        badgeText={`${safetyHeight.toFixed(1)}m`}
                        value={safetyHeight}
                        min={0.5}
                        max={5.0}
                        step={0.1}
                        accent="rose"
                        ariaLabel={t.safetyHeightLabel}
                        onChange={(v) => onChangeConsole({ laserSafetyHeight: v })}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Contextual LED Screen / Logo Laser Bar */}
            {showLedOrLogoExtras && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => mediaInputRef.current?.click()}
                    disabled={Boolean(ledMediaState.loading)}
                    title="Upload any video or image size"
                    className="px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{ledMediaState.loading ? 'Loading…' : t.uploadMp4Btn}</span>
                  </button>

                  {ledMediaState.kind === 'video' && (
                    <button
                      type="button"
                      onClick={() => onChangeLedConfig({ videoPlaying: !isVideoPlaying })}
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-emerald-200 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      {isVideoPlaying ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      <span>{isVideoPlaying ? t.pauseLabel : t.playLabel}</span>
                    </button>
                  )}

                  {ledMediaState.kind !== 'none' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onChangeLedConfig({ useMedia: !ledConfig.useMedia })}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                          ledConfig.useMedia
                            ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-100'
                            : 'bg-white/8 border-white/15 text-slate-200'
                        }`}
                      >
                        <Film className="w-3.5 h-3.5" />
                        <span>
                          {ledConfig.useMedia
                            ? ledMediaState.sizeBytes
                              ? `${t.videoOnLabel} (${formatMediaFileSize(ledMediaState.sizeBytes)})`
                              : t.videoOnLabel
                            : t.patternOnLabel}
                        </span>
                      </button>
                      {onClearLedMedia && (
                        <button
                          type="button"
                          onClick={onClearLedMedia}
                          title="Clear LED media"
                          className="px-2 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  )}
                  {ledMediaState.error && (
                    <span className="text-xs text-rose-300 font-medium">{ledMediaState.error}</span>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      onChangeLedConfig({
                        mappingMode: isUnifiedWall ? 'per_panel' : 'unified',
                      })
                    }
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                      isUnifiedWall
                        ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100'
                        : 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isUnifiedWall ? t.screenModeUnified : t.screenModePerPanel}
                    </span>
                  </button>
                </div>

                <label className="flex items-center gap-2 bg-black/50 border border-amber-400/35 rounded-lg px-2.5 py-1">
                  <Type className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="text-xs font-semibold text-amber-200 whitespace-nowrap">
                    {t.djNameLabel}
                  </span>
                  <input
                    type="text"
                    maxLength={18}
                    value={consoleState.logoLasText}
                    onChange={(e) => onChangeConsole({ logoLasText: e.target.value })}
                    placeholder="BEYOND3D"
                    aria-label={t.djNameLabel}
                    className="w-28 sm:w-36 bg-transparent text-xs font-display font-bold tracking-wider text-white outline-none"
                  />
                </label>
              </div>
            )}

            {/* 3-Column Pro Hardware Calibration Controls */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              {/* 1. Pan & Tilt + Invert Toggles + Reset Aim */}
              <div className="md:col-span-4 p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-2">
                <HardwareSlider
                  label={t.panLabel}
                  badgeText={`${panDeg >= 0 ? `+${panDeg}` : panDeg}°`}
                  value={activeCal.panOffset}
                  min={-1}
                  max={1}
                  step={0.02}
                  accent="cyan"
                  bipolar
                  ariaLabel={t.panLabel}
                  onChange={(v) => updateCal({ panOffset: v })}
                />

                <HardwareSlider
                  label={t.tiltLabel}
                  badgeText={`${tiltDeg >= 0 ? `+${tiltDeg}` : tiltDeg}°`}
                  value={activeCal.tiltOffset}
                  min={-1}
                  max={1}
                  step={0.02}
                  accent="cyan"
                  bipolar
                  ariaLabel={t.tiltLabel}
                  onChange={(v) => updateCal({ tiltOffset: v })}
                />

                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateCal({ invertPan: !activeCal.invertPan })}
                      aria-pressed={Boolean(activeCal.invertPan)}
                      className={`px-2 py-1 rounded-md border text-[10px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                        activeCal.invertPan
                          ? 'bg-cyan-500/25 border-cyan-400/65 text-cyan-100'
                          : 'bg-white/6 border-white/12 text-slate-300 hover:text-white'
                      }`}
                    >
                      <FlipHorizontal className="w-3 h-3" />
                      <span>{t.invertPan}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateCal({ invertTilt: !activeCal.invertTilt })}
                      aria-pressed={Boolean(activeCal.invertTilt)}
                      className={`px-2 py-1 rounded-md border text-[10px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                        activeCal.invertTilt
                          ? 'bg-cyan-500/25 border-cyan-400/65 text-cyan-100'
                          : 'bg-white/6 border-white/12 text-slate-300 hover:text-white'
                      }`}
                    >
                      <FlipVertical className="w-3 h-3" />
                      <span>{t.invertTilt}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetAim}
                    className="px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t.fxResetAim}</span>
                  </button>
                </div>
              </div>

              {/* 2. Beam Angle / Optics + Contextual Hardware Tuning */}
              <div className="md:col-span-3 p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-2">
                <HardwareSlider
                  label={t.beamAngleLabel}
                  badgeText={`${beamAngleDeg}°`}
                  value={activeCal.beamThickness}
                  min={0.4}
                  max={2.2}
                  step={0.05}
                  accent="amber"
                  ariaLabel={t.beamAngleLabel}
                  onChange={(v) => updateCal({ beamThickness: v })}
                />

                {activeGearType === 'ivl_photon' ? (
                  <HardwareSlider
                    label={t.ivlCurtainLabel}
                    badgeText={`${Math.round(activeCal.ivlCurtainTilt * 100)}%`}
                    value={activeCal.ivlCurtainTilt}
                    min={-1}
                    max={1}
                    step={0.02}
                    accent="violet"
                    bipolar
                    ariaLabel={t.ivlCurtainLabel}
                    onChange={(v) => updateCal({ ivlCurtainTilt: v })}
                  />
                ) : (
                  <HardwareSlider
                    label={t.ledBrightnessLabel}
                    badgeText={`${Math.round((consoleState.ledBrightness ?? 1) * 100)}%`}
                    value={consoleState.ledBrightness ?? 1}
                    min={0.2}
                    max={1.5}
                    step={0.05}
                    accent="violet"
                    ariaLabel={t.ledBrightnessLabel}
                    onChange={(v) => onChangeConsole({ ledBrightness: v })}
                  />
                )}
              </div>

              {/* 3. Upgraded Quick Group Assign (Group 1-4 with Neon Borders, Static Active LED & Live Counts) */}
              <div className="md:col-span-5 p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-display font-bold uppercase tracking-wider text-violet-200">
                    {t.quickGroupAssignTitle}
                  </span>
                  <span className="font-mono-tabular text-[10px] text-slate-400">
                    CH 1–4
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {FX_QUICK_GROUPS.map((grp) => {
                    const isActive = activeCal.dmxGroup === grp.id;
                    const count = groupCounts[grp.id] ?? 0;
                    return (
                      <button
                        key={grp.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => updateCal({ dmxGroup: grp.id })}
                        className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-between gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                          isActive
                            ? grp.activeClass
                            : 'bg-[#070a10] border-white/12 text-slate-200 hover:border-white/30'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 whitespace-nowrap">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${grp.dotClass} ${
                              isActive ? 'opacity-100' : 'opacity-40'
                            }`}
                          />
                          <span>
                            {t.groupLabelPrefix} {grp.buttonNumber}
                          </span>
                        </span>
                        <span className="font-mono-tabular text-[10px] px-1.5 py-0.5 rounded bg-black/40 border border-white/10 text-slate-200 shrink-0">
                          {count} {t.fixturesCountUnit}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
};

export const FxRigSetupOverlay = React.memo(FxRigSetupOverlayInner);
