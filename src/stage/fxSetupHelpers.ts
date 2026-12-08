import {
  GRID_HALF_EXTENT,
  getDefaultDmxGroup,
  isAnyLedWallType,
  isCalibratableType,
  isExpandedLightingFxType,
  isHybridStrobeType,
  isPixelBarType,
  isProLaserType,
  type BlockType,
  type DmxGroupId,
  type FixtureCalibration,
  type VoxelBlock,
} from '../types/stage';

export type FxSimpleTab = 'lasers' | 'lights' | 'led';

export interface FxSimpleTabMeta {
  id: FxSimpleTab;
  emoji: string;
  label: string;
}

export const FX_SIMPLE_TABS: FxSimpleTabMeta[] = [
  { id: 'lasers', emoji: '🔦', label: 'Lasers' },
  { id: 'lights', emoji: '💡', label: 'Lights' },
  { id: 'led', emoji: '📺', label: 'LED Screen' },
];

export interface FxQuickGroupMeta {
  id: DmxGroupId;
  buttonNumber: 1 | 2 | 3 | 4;
  label: string;
  hex: string;
  dotClass: string;
  activeClass: string;
}

export const FX_QUICK_GROUPS: FxQuickGroupMeta[] = [
  {
    id: 'A',
    buttonNumber: 1,
    label: 'Button 1',
    hex: '#22d3ee',
    dotClass: 'bg-cyan-400',
    activeClass: 'bg-cyan-500/30 border-cyan-300 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.28)]',
  },
  {
    id: 'B',
    buttonNumber: 2,
    label: 'Button 2',
    hex: '#fbbf24',
    dotClass: 'bg-amber-400',
    activeClass: 'bg-amber-500/30 border-amber-300 text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.28)]',
  },
  {
    id: 'C',
    buttonNumber: 3,
    label: 'Button 3',
    hex: '#34d399',
    dotClass: 'bg-emerald-400',
    activeClass: 'bg-emerald-500/30 border-emerald-300 text-emerald-100 shadow-[0_0_12px_rgba(52,211,153,0.28)]',
  },
  {
    id: 'D',
    buttonNumber: 4,
    label: 'Button 4',
    hex: '#e879f9',
    dotClass: 'bg-fuchsia-400',
    activeClass: 'bg-fuchsia-500/30 border-fuchsia-300 text-fuchsia-100 shadow-[0_0_12px_rgba(232,121,249,0.28)]',
  },
];

export function getFxSimpleTabForType(type: BlockType): FxSimpleTab {
  if (isAnyLedWallType(type)) return 'led';
  if (isProLaserType(type)) return 'lasers';
  return 'lights';
}

export function filterBlocksByFxTab(blocks: VoxelBlock[], tab: FxSimpleTab): VoxelBlock[] {
  return blocks.filter((b) => isCalibratableType(b.type) && getFxSimpleTabForType(b.type) === tab);
}

export function dmxGroupToButtonNumber(group: DmxGroupId): 1 | 2 | 3 | 4 {
  switch (group) {
    case 'A':
      return 1;
    case 'B':
      return 2;
    case 'C':
      return 3;
    case 'D':
      return 4;
  }
}

export function clampBuilderCoord(val: number, halfExtent: number = GRID_HALF_EXTENT): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(-halfExtent, Math.min(halfExtent, val));
}

export function isWithinBuilderGrid(
  gx: number,
  gz: number,
  halfExtent: number = GRID_HALF_EXTENT
): boolean {
  return Math.abs(gx) <= halfExtent && Math.abs(gz) <= halfExtent;
}

export const HAZE_SCATTER_FACTOR = 0.15;

export const NEUTRAL_HAZE_RGB: readonly [number, number, number] = [
  0xe2 / 255,
  0xe8 / 255,
  0xf0 / 255,
];

/**
 * Computes silver-white #e2e8f0 stage haze particle RGB with a soft 15% color
 * scatter from active stage lights (returns pure silver-white when lights are off).
 */
export function computeHazeScatterRgb(
  lightR: number,
  lightG: number,
  lightB: number,
  lightsActive: boolean
): [number, number, number] {
  if (!lightsActive) {
    return [NEUTRAL_HAZE_RGB[0], NEUTRAL_HAZE_RGB[1], NEUTRAL_HAZE_RGB[2]];
  }
  const f = HAZE_SCATTER_FACTOR;
  return [
    NEUTRAL_HAZE_RGB[0] + (lightR - NEUTRAL_HAZE_RGB[0]) * f,
    NEUTRAL_HAZE_RGB[1] + (lightG - NEUTRAL_HAZE_RGB[1]) * f,
    NEUTRAL_HAZE_RGB[2] + (lightB - NEUTRAL_HAZE_RGB[2]) * f,
  ];
}

export const HOME_AIM_RESET_PATCH = {
  moverPanOffset: 0,
  moverTiltOffset: 0,
  patternRotate: 0,
  beamSpread: 0.5,
  beamZoom: 1.0,
} as const;

export interface DoubleTapTrackerState {
  lastTime: number;
  lastX: number;
  lastY: number;
}

/**
 * Pure double-tap detector for Clean Cinema Mode on Stage Display.
 * Triggers only on two clean taps (move < 12px, duration < 300ms) within 420ms & 40px.
 */
export function evaluateDoubleTap(
  prev: DoubleTapTrackerState,
  x: number,
  y: number,
  nowMs: number,
  moveDistPx: number,
  durationMs: number
): { triggered: boolean; next: DoubleTapTrackerState } {
  if (moveDistPx >= 12 || durationMs >= 300) {
    return {
      triggered: false,
      next: { lastTime: 0, lastX: 0, lastY: 0 },
    };
  }
  const dt = nowMs - prev.lastTime;
  const dist = Math.hypot(x - prev.lastX, y - prev.lastY);
  if (prev.lastTime > 0 && dt >= 0 && dt <= 420 && dist <= 40) {
    return {
      triggered: true,
      next: { lastTime: 0, lastX: 0, lastY: 0 },
    };
  }
  return {
    triggered: false,
    next: { lastTime: nowMs, lastX: x, lastY: y },
  };
}

export type RigAlignmentPreset = 'parallel' | 'fan_out' | 'cross_aim' | 'center_focus';

export interface DmxPatchAssignment {
  universe: number;
  channel: number;
  footprint: number;
  formatted: string;
}

export function formatDmxAddress(universe: number, channel: number): string {
  const u = Math.max(1, Math.round(universe));
  const ch = Math.max(1, Math.min(512, Math.round(channel)));
  return `U${u} • CH ${String(ch).padStart(3, '0')}`;
}

export function getFixtureDmxFootprint(type: BlockType): number {
  if (type === 'circular_halo_360') return 32;
  if (type === 'kinetic_truss_tri' || type === 'gyro_orb_mover') return 26;
  if (isProLaserType(type)) return 24;
  if (
    type === 'beam_mover' ||
    type === 'wash_mover' ||
    isPixelBarType(type) ||
    isHybridStrobeType(type) ||
    isExpandedLightingFxType(type) ||
    type === 'kinetic_winch'
  ) {
    return 18;
  }
  if (isAnyLedWallType(type)) return 12;
  if (type === 'blinder') return 8;
  return 4;
}

function sortBlocksForDmxPatch(blocks: VoxelBlock[]): VoxelBlock[] {
  return blocks
    .filter((b) => isCalibratableType(b.type))
    .slice()
    .sort((a, b) => {
      const catA = getFxSimpleTabForType(a.type);
      const catB = getFxSimpleTabForType(b.type);
      if (catA !== catB) return catA.localeCompare(catB);
      if (Math.abs(a.gy - b.gy) > 0.15) return a.gy - b.gy;
      if (Math.abs(a.gz - b.gz) > 0.15) return a.gz - b.gz;
      if (Math.abs(a.gx - b.gx) > 0.15) return a.gx - b.gx;
      return a.id.localeCompare(b.id);
    });
}

export function computeDmxPatchMap(blocks: VoxelBlock[]): Map<string, DmxPatchAssignment> {
  const ordered = sortBlocksForDmxPatch(blocks);
  const map = new Map<string, DmxPatchAssignment>();
  let universe = 1;
  let nextChannel = 1;

  for (const b of ordered) {
    const footprint = getFixtureDmxFootprint(b.type);
    const customU = b.calibration?.dmxUniverse;
    const customCh = b.calibration?.dmxChannel;
    if (
      typeof customU === 'number' &&
      Number.isFinite(customU) &&
      customU >= 1 &&
      typeof customCh === 'number' &&
      Number.isFinite(customCh) &&
      customCh >= 1 &&
      customCh <= 512
    ) {
      map.set(b.id, {
        universe: Math.round(customU),
        channel: Math.round(customCh),
        footprint,
        formatted: formatDmxAddress(customU, customCh),
      });
      continue;
    }

    if (nextChannel + footprint - 1 > 512) {
      universe += 1;
      nextChannel = 1;
    }
    const ch = nextChannel;
    nextChannel += footprint;
    map.set(b.id, {
      universe,
      channel: ch,
      footprint,
      formatted: formatDmxAddress(universe, ch),
    });
  }

  return map;
}

export function computeAutoPatchUpdates(
  blocks: VoxelBlock[]
): Array<{ id: string; dmxUniverse: number; dmxChannel: number }> {
  const ordered = sortBlocksForDmxPatch(blocks);
  const updates: Array<{ id: string; dmxUniverse: number; dmxChannel: number }> = [];
  let universe = 1;
  let nextChannel = 1;

  for (const b of ordered) {
    const footprint = getFixtureDmxFootprint(b.type);
    if (nextChannel + footprint - 1 > 512) {
      universe += 1;
      nextChannel = 1;
    }
    updates.push({
      id: b.id,
      dmxUniverse: universe,
      dmxChannel: nextChannel,
    });
    nextChannel += footprint;
  }

  return updates;
}

function clampUnitSigned(v: number): number {
  return Number(Math.max(-1, Math.min(1, v)).toFixed(3));
}

export function computeAlignmentPatchForBlocks(
  blocks: VoxelBlock[],
  tab: FxSimpleTab,
  preset: RigAlignmentPreset
): Array<{ id: string; panOffset: number; tiltOffset: number }> {
  const targets = filterBlocksByFxTab(blocks, tab);
  return targets.map((b) => {
    const x = b.gx;
    if (preset === 'parallel') {
      return { id: b.id, panOffset: 0, tiltOffset: 0 };
    }
    if (preset === 'fan_out') {
      const pan = Math.abs(x) < 0.25 ? 0 : clampUnitSigned(x * 0.055);
      const tilt = clampUnitSigned(0.06 + Math.min(0.18, Math.abs(x) * 0.014));
      return { id: b.id, panOffset: pan, tiltOffset: tilt };
    }
    if (preset === 'cross_aim') {
      const pan = Math.abs(x) < 0.25 ? 0 : clampUnitSigned(-x * 0.072);
      const tilt = 0.04;
      return { id: b.id, panOffset: pan, tiltOffset: tilt };
    }
    // center_focus
    const pan = Math.abs(x) < 0.25 ? 0 : clampUnitSigned(-x * 0.048);
    const tilt = clampUnitSigned(-0.08 + Math.min(0.08, Math.max(0, 4 - b.gy) * 0.03));
    return { id: b.id, panOffset: pan, tiltOffset: tilt };
  });
}

export function findMirroredBlockIds(
  sourceBlock: VoxelBlock,
  allBlocks: VoxelBlock[]
): string[] {
  if (Math.abs(sourceBlock.gx) < 0.25) return [];
  const srcTab = getFxSimpleTabForType(sourceBlock.type);
  const targetX = -sourceBlock.gx;

  const candidates = allBlocks
    .filter((b) => {
      if (b.id === sourceBlock.id || !isCalibratableType(b.type)) return false;
      if (Math.sign(b.gx) !== Math.sign(targetX)) return false;
      if (b.type === sourceBlock.type) return true;
      return getFxSimpleTabForType(b.type) === srcTab;
    })
    .map((b) => {
      const sameTypePenalty = b.type === sourceBlock.type ? 0 : 1.2;
      const dist =
        Math.abs(b.gx - targetX) +
        Math.abs(b.gy - sourceBlock.gy) * 1.4 +
        Math.abs(b.gz - sourceBlock.gz) * 1.2 +
        sameTypePenalty;
      return { id: b.id, dist };
    })
    .filter((item) => item.dist <= 3.5)
    .sort((a, b) => a.dist - b.dist);

  if (candidates.length === 0) return [];
  const bestDist = candidates[0].dist;
  return candidates.filter((c) => Math.abs(c.dist - bestDist) < 0.2).map((c) => c.id);
}

export function computeSafeLaserMinPitch(
  emitterWorldY: number,
  safetyEnabled: boolean | undefined,
  safetyHeight: number | undefined,
  refDistance = 12.0
): number {
  if (!safetyEnabled) return -Infinity;
  const h = Number.isFinite(safetyHeight) ? Number(safetyHeight) : 1.8;
  const dy = h - emitterWorldY;
  const raw = Math.atan2(dy, Math.max(2.0, refDistance));
  return Math.max(-0.55, Math.min(0.35, raw));
}

export function panOffsetToDegrees(panOffset: number): number {
  return Math.round(panOffset * 60);
}

export function tiltOffsetToDegrees(tiltOffset: number): number {
  return Math.round(tiltOffset * 45);
}

export function beamThicknessToAngleDeg(beamThickness: number): number {
  const norm = Math.max(0, Math.min(1, (beamThickness - 0.4) / 1.8));
  return Math.round(12 + norm * 53);
}

export function computeGroupCounts(
  blocks: VoxelBlock[],
  modelCalibrations?: Partial<Record<BlockType, Partial<FixtureCalibration>>>
): Record<DmxGroupId, number> {
  const counts: Record<DmxGroupId, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const b of blocks) {
    if (!isCalibratableType(b.type)) continue;
    const grp =
      b.calibration?.dmxGroup ??
      modelCalibrations?.[b.type]?.dmxGroup ??
      getDefaultDmxGroup(b.type);
    counts[grp] = (counts[grp] ?? 0) + 1;
  }
  return counts;
}

