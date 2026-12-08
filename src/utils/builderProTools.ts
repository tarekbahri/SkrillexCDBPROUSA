import {
  isAnyLedWallType,
  isControlSystemType,
  isCrowdOrBarrierType,
  isExpandedLightingFxType,
  isExpandedStageDeckType,
  isExpandedTrussType,
  isFireworkMortarType,
  isHybridStrobeType,
  isKineticSystemType,
  isPixelBarType,
  isProLaserType,
  isRiggingHardwareType,
  isStageScenicType,
  isTrussType,
  type BlockType,
  type ConsoleState,
} from '../types/stage';

// ---------------------------------------------------------------------------
// 1. X-Symmetry Mirror Build Helpers
// ---------------------------------------------------------------------------

export interface PlacementPose {
  gx: number;
  gy: number;
  gz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
}

const CENTERLINE_EPSILON = 0.08;

/**
 * Mirrors a placement across the X = 0 stage centerline.
 * Returns null if the block is already sitting on the centerline so we never double-stack.
 */
export function computeMirroredPlacement(pose: PlacementPose): PlacementPose | null {
  if (Math.abs(pose.gx) < CENTERLINE_EPSILON) return null;
  const mirroredRotY = normalizeAngle(-pose.rotY);
  const mirroredRotZ = normalizeAngle(-pose.rotZ);
  return {
    gx: Math.round(-pose.gx * 100) / 100,
    gy: pose.gy,
    gz: pose.gz,
    rotX: pose.rotX,
    rotY: mirroredRotY,
    rotZ: mirroredRotZ,
  };
}

function normalizeAngle(rad: number): number {
  if (!Number.isFinite(rad) || Math.abs(rad) < 1e-6) return 0;
  let a = rad % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  if (Math.abs(a - Math.PI * 2) < 1e-6) return 0;
  return Math.round(a * 10000) / 10000;
}

// ---------------------------------------------------------------------------
// 2. Builder Layers (Show/Hide & Lock by Category)
// ---------------------------------------------------------------------------

export type BuilderLayerId =
  | 'stage_led'
  | 'rigging'
  | 'lasers'
  | 'lighting_fx'
  | 'audio'
  | 'crowd'
  | 'custom_3d';

export interface BuilderLayerMeta {
  id: BuilderLayerId;
  label: string;
  labelFr: string;
  labelDe: string;
  labelAr: string;
  dotColor: string;
}

export const BUILDER_LAYERS: readonly BuilderLayerMeta[] = [
  { id: 'stage_led', label: 'Stage & LED', labelFr: 'Scène & LED', labelDe: 'Bühne & LED', labelAr: 'المسرح و LED', dotColor: '#38bdf8' },
  { id: 'rigging', label: 'Truss & Rigging', labelFr: 'Structure & Rig', labelDe: 'Truss & Rigging', labelAr: 'التراس والرفع', dotColor: '#94a3b8' },
  { id: 'lasers', label: 'Pro Lasers & Mirrors', labelFr: 'Lasers & Miroirs', labelDe: 'Laser & Spiegel', labelAr: 'الليزر والمرايات', dotColor: '#22d3ee' },
  { id: 'lighting_fx', label: 'Lights & Pyro FX', labelFr: 'Éclairage & Pyro', labelDe: 'Licht & Pyro FX', labelAr: 'الإضاءة والناريات', dotColor: '#f59e0b' },
  { id: 'audio', label: 'Audio & Control', labelFr: 'Audio & Régie', labelDe: 'Audio & Regie', labelAr: 'الصوت والتحكم', dotColor: '#a78bfa' },
  { id: 'crowd', label: 'Crowd & Barriers', labelFr: 'Public & Barrières', labelDe: 'Publikum & Zäune', labelAr: 'الجمهور والحواجز', dotColor: '#34d399' },
  { id: 'custom_3d', label: 'Custom 3D Models', labelFr: 'Modèles 3D', labelDe: 'Eigene 3D-Modelle', labelAr: 'مجسمات 3D مخصصة', dotColor: '#f472b6' },
] as const;

export type LayerFlags = Record<BuilderLayerId, boolean>;

export function createDefaultLayerVisibility(): LayerFlags {
  return {
    stage_led: true,
    rigging: true,
    lasers: true,
    lighting_fx: true,
    audio: true,
    crowd: true,
    custom_3d: true,
  };
}

export function createDefaultLayerLocks(): LayerFlags {
  return {
    stage_led: false,
    rigging: false,
    lasers: false,
    lighting_fx: false,
    audio: false,
    crowd: false,
    custom_3d: false,
  };
}

const AUDIO_TYPES = new Set<string>([
  'line_array',
  'subwoofer',
  'stage_monitor',
  'dj_booth',
  'audio_sub_triple',
  'audio_cdj_pro',
  'audio_drum_kit',
  'audio_synth_rig',
  'audio_delay_tower',
]);

export function classifyBlockLayer(type: BlockType): BuilderLayerId {
  if ((type as string) === 'custom_glb_prop') return 'custom_3d';
  if (type === 'laser_bounce_mirror' || isProLaserType(type)) return 'lasers';
  if (isCrowdOrBarrierType(type)) return 'crowd';
  if (isTrussType(type) || isExpandedTrussType(type) || isRiggingHardwareType(type)) return 'rigging';
  if (AUDIO_TYPES.has(type) || isControlSystemType(type)) return 'audio';
  if (
    type === 'stage_block' ||
    isAnyLedWallType(type) ||
    isExpandedStageDeckType(type) ||
    isStageScenicType(type) ||
    type === 'led_ribbon_wave'
  ) {
    return 'stage_led';
  }
  if (
    type === 'beam_mover' ||
    type === 'wash_mover' ||
    type === 'blinder' ||
    type === 'gyro_orb_mover' ||
    isExpandedLightingFxType(type) ||
    isPixelBarType(type) ||
    isHybridStrobeType(type) ||
    isKineticSystemType(type) ||
    isFireworkMortarType(type)
  ) {
    return 'lighting_fx';
  }
  return 'lighting_fx';
}

// ---------------------------------------------------------------------------
// 3. Smooth Cue Crossfade Interpolation
// ---------------------------------------------------------------------------

export const FADE_TIME_OPTIONS = [0, 0.5, 1.5, 3, 5] as const;

export type NumericConsoleField =
  | 'masterDimmer'
  | 'manualTiltHeight'
  | 'beamSpread'
  | 'patternRotate'
  | 'movementSpeed'
  | 'hazeDensity'
  | 'bloomStrength'
  | 'beamZoom'
  | 'ivlCurtainTilt'
  | 'ledBrightness'
  | 'moverPanOffset'
  | 'moverTiltOffset';

const FADEABLE_NUMERIC_FIELDS: readonly NumericConsoleField[] = [
  'masterDimmer',
  'manualTiltHeight',
  'beamSpread',
  'patternRotate',
  'movementSpeed',
  'hazeDensity',
  'bloomStrength',
  'beamZoom',
  'ivlCurtainTilt',
  'ledBrightness',
  'moverPanOffset',
  'moverTiltOffset',
];

export function smoothstepEase(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Interpolates fadeable numeric console parameters from `from` to `to` using smoothstep easing.
 * Discrete fields (patterns, color banks) snap cleanly at the midpoint or start when `t >= 0.15`.
 */
export function interpolateConsoleCrossfade(
  from: ConsoleState,
  targetPatch: Partial<ConsoleState>,
  rawProgress: number
): Partial<ConsoleState> {
  const p = smoothstepEase(rawProgress);
  const out: Partial<ConsoleState> = {};

  if (p >= 1) {
    return { ...targetPatch };
  }

  for (const [k, v] of Object.entries(targetPatch)) {
    if (FADEABLE_NUMERIC_FIELDS.includes(k as NumericConsoleField) && typeof v === 'number') {
      const startVal = from[k as NumericConsoleField];
      const base = typeof startVal === 'number' && Number.isFinite(startVal) ? startVal : v;
      (out as Record<string, unknown>)[k] = Math.round((base + (v - base) * p) * 10000) / 10000;
    } else if (rawProgress >= 0.15) {
      (out as Record<string, unknown>)[k] = v;
    }
  }

  return out;
}

// ---------------------------------------------------------------------------
// 4. Graphics Quality Tiers (Low / Medium / Ultra)
// ---------------------------------------------------------------------------

export type GraphicsQualityTier = 'low' | 'medium' | 'ultra';

export const GRAPHICS_QUALITY_STORAGE_KEY = 'beyond3d_gfx_quality_v1';

export interface GraphicsQualityConfig {
  id: GraphicsQualityTier;
  label: string;
  labelAr: string;
  desc: string;
  descAr: string;
  maxDpr: number;
  enableShadows: boolean;
  shadowMapSize: number;
  enableGroundFog: boolean;
  groundFogOpacity: number;
  bloomScale: number;
}

export const GRAPHICS_QUALITY_PRESETS: Record<GraphicsQualityTier, GraphicsQualityConfig> = {
  low: {
    id: 'low',
    label: 'Performance (Low)',
    labelAr: 'أداء سريع (منخفض)',
    desc: 'Best battery & FPS on older phones/tablets',
    descAr: 'أفضل سرعة وبطارية للهواتف الضعيفة',
    maxDpr: 1.0,
    enableShadows: false,
    shadowMapSize: 512,
    enableGroundFog: false,
    groundFogOpacity: 0,
    bloomScale: 0.72,
  },
  medium: {
    id: 'medium',
    label: 'Balanced (Med)',
    labelAr: 'متوازن (متوسط)',
    desc: 'Soft volumetric fog + balanced shadows & bloom',
    descAr: 'ضباب خفيف وظلال وبلوم متوازن',
    maxDpr: 1.5,
    enableShadows: true,
    shadowMapSize: 1024,
    enableGroundFog: true,
    groundFogOpacity: 0.22,
    bloomScale: 1.0,
  },
  ultra: {
    id: 'ultra',
    label: 'Studio (Ultra)',
    labelAr: 'استوديو (فائق)',
    desc: 'Crisp Retina render, deep stage shadows & layered haze',
    descAr: 'دقّة عالية، ظلال عميقة، وضباب مسرحي غني',
    maxDpr: 2.0,
    enableShadows: true,
    shadowMapSize: 2048,
    enableGroundFog: true,
    groundFogOpacity: 0.34,
    bloomScale: 1.15,
  },
};

export function normalizeGraphicsQuality(raw: unknown): GraphicsQualityTier {
  if (raw === 'low' || raw === 'medium' || raw === 'ultra') return raw;
  return 'medium';
}

export interface MobileQualityProbe {
  userAgent: string;
  maxTouchPoints: number;
  minScreenDim: number;
  deviceMemory?: number;
  hardwareConcurrency?: number;
}

export function getDefaultGraphicsQualityForEnv(probe: MobileQualityProbe): GraphicsQualityTier {
  const isAndroidOrMobile = /Android|Mobile|HUAWEI|HarmonyOS|EMUI/i.test(probe.userAgent);
  const isTouchPhone = probe.maxTouchPoints > 1 && probe.minScreenDim <= 640;
  const lowRam = typeof probe.deviceMemory === 'number' && probe.deviceMemory > 0 && probe.deviceMemory <= 4;
  const lowCores =
    typeof probe.hardwareConcurrency === 'number' &&
    probe.hardwareConcurrency > 0 &&
    probe.hardwareConcurrency <= 4;
  if (isAndroidOrMobile || isTouchPhone || (lowRam && lowCores)) {
    return 'low';
  }
  return 'medium';
}

export function loadStoredGraphicsQuality(): GraphicsQualityTier {
  try {
    if (typeof window === 'undefined') return 'medium';
    const raw = window.localStorage.getItem(GRAPHICS_QUALITY_STORAGE_KEY);
    if (raw === 'low' || raw === 'medium' || raw === 'ultra') {
      return raw;
    }
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    return getDefaultGraphicsQualityForEnv({
      userAgent: nav?.userAgent ?? '',
      maxTouchPoints: nav?.maxTouchPoints ?? 0,
      minScreenDim: Math.min(window.innerWidth || 1024, window.innerHeight || 768),
      deviceMemory: (nav as unknown as { deviceMemory?: number } | undefined)?.deviceMemory,
      hardwareConcurrency: nav?.hardwareConcurrency,
    });
  } catch {
    return 'medium';
  }
}

export function saveStoredGraphicsQuality(tier: GraphicsQualityTier): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(GRAPHICS_QUALITY_STORAGE_KEY, tier);
  } catch {
    // ignore storage quota failures
  }
}
