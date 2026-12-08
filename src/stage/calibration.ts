import {
  createDefaultCalibration,
  type ConsoleState,
  type CueSnapshot,
  type FixtureCalibration,
  type VoxelBlock,
} from '../types/stage';

export const CUES_STORAGE_KEY = 'beyond3d_saved_cues_v1';

const _defaultCalCache = new Map<string, FixtureCalibration>();
const _resolvedCalCache = new WeakMap<
  VoxelBlock,
  {
    modelPatch: Partial<FixtureCalibration> | undefined;
    blockPatch: Partial<FixtureCalibration> | undefined;
    result: FixtureCalibration;
  }
>();

export function resolveEffectiveCalibration(
  block: VoxelBlock,
  cs: ConsoleState
): FixtureCalibration {
  const modelPatch = cs.modelCalibrations?.[block.type];
  const blockPatch = block.calibration;

  if (!modelPatch && !blockPatch) {
    let def = _defaultCalCache.get(block.type);
    if (!def) {
      def = createDefaultCalibration(block.type);
      _defaultCalCache.set(block.type, def);
    }
    return def;
  }

  const cached = _resolvedCalCache.get(block);
  if (cached && cached.modelPatch === modelPatch && cached.blockPatch === blockPatch) {
    return cached.result;
  }

  let base = _defaultCalCache.get(block.type);
  if (!base) {
    base = createDefaultCalibration(block.type);
    _defaultCalCache.set(block.type, base);
  }
  const result: FixtureCalibration = {
    ...base,
    ...(modelPatch ?? {}),
    ...(blockPatch ?? {}),
  };
  _resolvedCalCache.set(block, { modelPatch, blockPatch, result });
  return result;
}

export function isFixtureDmxActive(block: VoxelBlock, cs: ConsoleState): boolean {
  const cal = resolveEffectiveCalibration(block, cs);
  if (!cs.dmxGroups) return true;
  return cs.dmxGroups[cal.dmxGroup] !== false;
}

export function createEmptyCueSlots(): CueSnapshot[] {
  return Array.from({ length: 8 }, (_, idx) => {
    const id = idx + 1;
    return {
      id,
      name: `Cue ${id}`,
      occupied: false,
      laserPattern: 'fan',
      colorPalette: 'cyan',
      laserColorPalette: 'cyber_cyan',
      laserDualSplit: false,
      lightColorPalette: 'pure_white',
      ledColorPalette: 'original',
      customColor: '#00f0ff',
      secondaryCustomColor: '#ff1ead',
      dualColorSplit: false,
      masterDimmer: 0.9,
      manualTiltHeight: 0.48,
      beamSpread: 0.5,
      patternRotate: 0.0,
      movementSpeed: 0.45,
      hazeDensity: 0.42,
      bloomStrength: 0.45,
      beamZoom: 1.0,
      ivlCurtainTilt: 0.15,
      moverPanOffset: 0,
      moverTiltOffset: 0,
      manualTiltHold: false,
      verticalSweep: false,
      horizontalPanScan: true,
      beamTwist: false,
      prismGobo: false,
      chopShutter: false,
      logoLasText: 'BEYOND3D',
      activeGroups: {
        allLasers: true,
        ivlCurtains: true,
        skyLasers: true,
        beamBars: true,
        movingHeads: true,
        ledWall: true,
      },
      dmxGroups: {
        A: true,
        B: true,
        C: true,
        D: true,
      },
    };
  });
}

export function loadSavedCues(): CueSnapshot[] {
  const defaults = createEmptyCueSlots();
  try {
    const raw = localStorage.getItem(CUES_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as CueSnapshot[];
    if (!Array.isArray(parsed)) return defaults;
    return defaults.map((slot) => {
      const match = parsed.find((c) => c && c.id === slot.id);
      return match ? { ...slot, ...match } : slot;
    });
  } catch {
    return defaults;
  }
}

export function captureCueSnapshot(
  slotId: number,
  name: string,
  cs: ConsoleState
): CueSnapshot {
  return {
    id: slotId,
    name: name.trim() || `Cue ${slotId}`,
    occupied: true,
    laserPattern: cs.laserPattern,
    colorPalette: cs.colorPalette,
    laserColorPalette: cs.laserColorPalette,
    laserDualSplit: cs.laserDualSplit,
    lightColorPalette: cs.lightColorPalette,
    ledColorPalette: cs.ledColorPalette,
    customColor: cs.customColor,
    secondaryCustomColor: cs.secondaryCustomColor,
    dualColorSplit: cs.dualColorSplit,
    masterDimmer: cs.masterDimmer,
    manualTiltHeight: cs.manualTiltHeight,
    beamSpread: cs.beamSpread ?? 0.5,
    patternRotate: cs.patternRotate ?? 0.0,
    movementSpeed: cs.movementSpeed,
    hazeDensity: cs.hazeDensity,
    bloomStrength: cs.bloomStrength,
    beamZoom: cs.beamZoom,
    ivlCurtainTilt: cs.ivlCurtainTilt,
    moverPanOffset: cs.moverPanOffset,
    moverTiltOffset: cs.moverTiltOffset,
    manualTiltHold: cs.manualTiltHold,
    verticalSweep: cs.verticalSweep,
    horizontalPanScan: cs.horizontalPanScan,
    beamTwist: cs.beamTwist,
    prismGobo: cs.prismGobo,
    chopShutter: cs.chopShutter,
    logoLasText: cs.logoLasText,
    activeGroups: { ...cs.activeGroups },
    dmxGroups: { ...cs.dmxGroups },
  };
}

export function applyCueToConsolePatch(cue: CueSnapshot): Partial<ConsoleState> {
  return {
    activeCueId: cue.id,
    laserPattern: cue.laserPattern,
    colorPalette: cue.colorPalette,
    laserColorPalette: cue.laserColorPalette ?? 'cyber_cyan',
    laserDualSplit: cue.laserDualSplit ?? cue.dualColorSplit,
    lightColorPalette: cue.lightColorPalette ?? 'pure_white',
    ledColorPalette: cue.ledColorPalette ?? 'original',
    customColor: cue.customColor,
    secondaryCustomColor: cue.secondaryCustomColor,
    dualColorSplit: cue.dualColorSplit,
    masterDimmer: cue.masterDimmer,
    manualTiltHeight: cue.manualTiltHeight,
    beamSpread: cue.beamSpread ?? 0.5,
    patternRotate: cue.patternRotate ?? 0.0,
    movementSpeed: cue.movementSpeed,
    hazeDensity: cue.hazeDensity,
    bloomStrength: cue.bloomStrength,
    beamZoom: cue.beamZoom,
    ivlCurtainTilt: cue.ivlCurtainTilt,
    moverPanOffset: cue.moverPanOffset,
    moverTiltOffset: cue.moverTiltOffset,
    manualTiltHold: cue.manualTiltHold,
    verticalSweep: cue.verticalSweep,
    horizontalPanScan: cue.horizontalPanScan,
    beamTwist: cue.beamTwist,
    prismGobo: cue.prismGobo,
    chopShutter: cue.chopShutter,
    logoLasText: cue.logoLasText,
    activeGroups: { ...cue.activeGroups },
    dmxGroups: { ...cue.dmxGroups },
  };
}
