import * as THREE from 'three';
import {
  COLOR_PALETTES,
  isBonusLaserModel,
  type AudioMetrics,
  type ConsoleState,
  type FixtureCalibration,
  type LaserPattern,
  type ProLaserModelId,
  type VoxelBlock,
} from '../types/stage';
import { resolveEffectiveCalibration } from './calibration';
import { computeSafeLaserMinPitch } from './fxSetupHelpers';
import type { VoxelBlockInstance } from './fixtureBuilders';
import { buildExpandedLaserInstance, isCustomExpandedLaser } from './laserExpansion';
import { clipLocalLaserRay, isLaserOcclusionFrameActive } from './laserOcclusion';
import { buildBonusProModelInstance } from './proBonusExpansion';
import {
  attachRearNeutrikPanel,
  attachRiggingClamps,
  attachTouringSideHandles,
  createBeveledChassisGeometry,
  SHARED_ANODIZED_BLACK_MAT,
  SHARED_BRASS_MAT,
  SHARED_BRUSHED_ALU_MAT,
  SHARED_POWDER_COAT_MAT,
} from './hardwareReplicas';
import {
  SHARED_ALUMINUM_TRUSS_MAT,
  SHARED_BODY_MAT,
  SHARED_DARK_MAT,
  SHARED_DICHROIC_GLASS_MAT,
  SHARED_HEATSINK_MAT,
  SHARED_LASER_HAZARD_MAT,
  SHARED_OPTICAL_GLASS_MAT,
  SHARED_STEEL_MAT,
  SHARED_UNIT_BOX_GEO,
  SHARED_UNIT_WIRE_GEO,
  createInstancedLaserBeamMaterial,
  createSingleLaserBeamMaterial,
} from './sharedMaterials';

const _colA = new THREE.Color();
const _colB = new THREE.Color();
const _tmpCol = new THREE.Color();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _yAxis = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _beamPos = new THREE.Vector3();
const _beamScale = new THREE.Vector3();
const _beamMat4 = new THREE.Matrix4();
const _emitterWorldOff = new THREE.Vector3();
const _focalDelta = new THREE.Vector3();
const _rootEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _rootQuat = new THREE.Quaternion();
const _invRootQuat = new THREE.Quaternion();
const _forwardVec = new THREE.Vector3();

interface LaserHardwareSpec {
  watts: number;
  beamCount: number;
  beamLength: number;
  beamTipRadius: number;
  intensityGain: number;
  spreadMult: number;
  chW: number;
  chH: number;
  chD: number;
  trimColor: number;
  wideSheet?: boolean;
}

const DEFAULT_LASER_SPEC: LaserHardwareSpec = {
  watts: 30,
  beamCount: 24,
  beamLength: 24,
  beamTipRadius: 0.018,
  intensityGain: 1.08,
  spreadMult: 0.95,
  chW: 0.5,
  chH: 0.28,
  chD: 0.52,
  trimColor: 0x38bdf8,
};

const LASER_HARDWARE_SPECS: Partial<Record<ProLaserModelId, LaserHardwareSpec>> = {
  // KVANT Lasers
  kvant_spectrum_25: { watts: 25, beamCount: 24, beamLength: 24, beamTipRadius: 0.013, intensityGain: 1.04, spreadMult: 0.88, chW: 0.48, chH: 0.27, chD: 0.50, trimColor: 0x0ea5e9 },
  kvant_spectrum_30: { watts: 30, beamCount: 26, beamLength: 26, beamTipRadius: 0.014, intensityGain: 1.12, spreadMult: 0.90, chW: 0.50, chH: 0.28, chD: 0.52, trimColor: 0x0ea5e9 },
  kvant_spectrum:    { watts: 33, beamCount: 26, beamLength: 28, beamTipRadius: 0.015, intensityGain: 1.16, spreadMult: 0.90, chW: 0.50, chH: 0.28, chD: 0.52, trimColor: 0x0ea5e9 },
  kvant_spectrum_40: { watts: 40, beamCount: 28, beamLength: 31, beamTipRadius: 0.017, intensityGain: 1.24, spreadMult: 0.92, chW: 0.54, chH: 0.30, chD: 0.56, trimColor: 0x0284c7 },
  kvant_atom_30:     { watts: 30, beamCount: 24, beamLength: 27, beamTipRadius: 0.011, intensityGain: 1.14, spreadMult: 0.86, chW: 0.44, chH: 0.25, chD: 0.48, trimColor: 0x38bdf8 },
  kvant_atom_42:     { watts: 42, beamCount: 26, beamLength: 31, beamTipRadius: 0.013, intensityGain: 1.26, spreadMult: 0.88, chW: 0.46, chH: 0.26, chD: 0.50, trimColor: 0x38bdf8 },
  kvant_atom_58:     { watts: 58, beamCount: 28, beamLength: 35, beamTipRadius: 0.016, intensityGain: 1.38, spreadMult: 0.90, chW: 0.48, chH: 0.28, chD: 0.54, trimColor: 0x7dd3fc },
  kvant_clubmax_6000:{ watts: 6,  beamCount: 18, beamLength: 15, beamTipRadius: 0.014, intensityGain: 0.86, spreadMult: 0.74, chW: 0.36, chH: 0.22, chD: 0.36, trimColor: 0x0ea5e9 },
  kvant_clubmax_10:  { watts: 10, beamCount: 20, beamLength: 18, beamTipRadius: 0.015, intensityGain: 0.94, spreadMult: 0.82, chW: 0.40, chH: 0.24, chD: 0.42, trimColor: 0x0ea5e9 },
  kvant_clubmax_24:  { watts: 24, beamCount: 24, beamLength: 23, beamTipRadius: 0.017, intensityGain: 1.08, spreadMult: 0.92, chW: 0.46, chH: 0.26, chD: 0.48, trimColor: 0x0ea5e9 },

  // Lightwave International
  lightwave_prism_30:{ watts: 30, beamCount: 24, beamLength: 26, beamTipRadius: 0.022, intensityGain: 1.15, spreadMult: 1.10, chW: 0.50, chH: 0.28, chD: 0.50, trimColor: 0xf59e0b, wideSheet: true },
  lightwave_prism_60:{ watts: 60, beamCount: 28, beamLength: 35, beamTipRadius: 0.028, intensityGain: 1.40, spreadMult: 1.12, chW: 0.56, chH: 0.32, chD: 0.58, trimColor: 0xf59e0b, wideSheet: true },
  lightwave_x_series:{ watts: 45, beamCount: 26, beamLength: 31, beamTipRadius: 0.020, intensityGain: 1.28, spreadMult: 1.04, chW: 0.52, chH: 0.29, chD: 0.54, trimColor: 0xfbbf24 },

  // RTI (Ray Technologies)
  rti_piko_20:       { watts: 20, beamCount: 22, beamLength: 24, beamTipRadius: 0.010, intensityGain: 1.04, spreadMult: 0.82, chW: 0.42, chH: 0.24, chD: 0.46, trimColor: 0xef4444 },
  rti_piko_30:       { watts: 30, beamCount: 24, beamLength: 28, beamTipRadius: 0.011, intensityGain: 1.15, spreadMult: 0.84, chW: 0.44, chH: 0.25, chD: 0.48, trimColor: 0xef4444 },
  rti_piko_50:       { watts: 50, beamCount: 26, beamLength: 33, beamTipRadius: 0.013, intensityGain: 1.32, spreadMult: 0.86, chW: 0.48, chH: 0.27, chD: 0.52, trimColor: 0xef4444 },
  rti_nano_30:       { watts: 30, beamCount: 24, beamLength: 27, beamTipRadius: 0.018, intensityGain: 1.16, spreadMult: 0.94, chW: 0.54, chH: 0.30, chD: 0.58, trimColor: 0xdc2626 },
  rti_nano_60:       { watts: 60, beamCount: 28, beamLength: 36, beamTipRadius: 0.024, intensityGain: 1.42, spreadMult: 0.98, chW: 0.58, chH: 0.32, chD: 0.62, trimColor: 0xdc2626 },
  rti_nano_120:      { watts: 120,beamCount: 30, beamLength: 42, beamTipRadius: 0.034, intensityGain: 1.65, spreadMult: 1.02, chW: 0.64, chH: 0.36, chD: 0.68, trimColor: 0xf87171, wideSheet: true },

  // LaserAnimation Sollinger
  las_phaenon_30:    { watts: 30, beamCount: 26, beamLength: 29, beamTipRadius: 0.010, intensityGain: 1.18, spreadMult: 0.86, chW: 0.48, chH: 0.26, chD: 0.50, trimColor: 0xe2e8f0 },
  las_phaenon_60:    { watts: 60, beamCount: 28, beamLength: 36, beamTipRadius: 0.013, intensityGain: 1.42, spreadMult: 0.88, chW: 0.54, chH: 0.30, chD: 0.56, trimColor: 0xf8fafc },

  // tarm & Laserworld
  tarm_10:           { watts: 10, beamCount: 20, beamLength: 18, beamTipRadius: 0.012, intensityGain: 0.92, spreadMult: 0.85, chW: 0.40, chH: 0.23, chD: 0.42, trimColor: 0x22c55e },
  tarm_30:           { watts: 30, beamCount: 26, beamLength: 27, beamTipRadius: 0.015, intensityGain: 1.16, spreadMult: 0.94, chW: 0.48, chH: 0.27, chD: 0.50, trimColor: 0x22c55e },
  tarm_40:           { watts: 40, beamCount: 28, beamLength: 32, beamTipRadius: 0.018, intensityGain: 1.28, spreadMult: 0.96, chW: 0.52, chH: 0.29, chD: 0.54, trimColor: 0x22c55e },
  pl_10000:          { watts: 10, beamCount: 22, beamLength: 20, beamTipRadius: 0.026, intensityGain: 0.98, spreadMult: 1.18, chW: 0.48, chH: 0.26, chD: 0.50, trimColor: 0x10b981, wideSheet: true },
  pl_20000:          { watts: 20, beamCount: 26, beamLength: 24, beamTipRadius: 0.029, intensityGain: 1.12, spreadMult: 1.20, chW: 0.50, chH: 0.28, chD: 0.52, trimColor: 0x10b981, wideSheet: true },
  pl_30000:          { watts: 30, beamCount: 28, beamLength: 29, beamTipRadius: 0.032, intensityGain: 1.24, spreadMult: 1.22, chW: 0.52, chH: 0.29, chD: 0.54, trimColor: 0x10b981, wideSheet: true },
  ds_1000rgb:        { watts: 1,  beamCount: 16, beamLength: 12, beamTipRadius: 0.012, intensityGain: 0.78, spreadMult: 0.68, chW: 0.34, chH: 0.22, chD: 0.34, trimColor: 0x84cc16 },

  // Specialty Pro Lasers
  skywriter_m20:     { watts: 20, beamCount: 26, beamLength: 21, beamTipRadius: 0.044, intensityGain: 0.90, spreadMult: 1.32, chW: 0.50, chH: 0.28, chD: 0.52, trimColor: 0x818cf8, wideSheet: true },
  scorpion_dual:     { watts: 6,  beamCount: 24, beamLength: 18, beamTipRadius: 0.019, intensityGain: 0.96, spreadMult: 1.00, chW: 0.56, chH: 0.26, chD: 0.44, trimColor: 0xe879f9 },

  // Expanded Pro Touring Projectors (+6)
  kvant_maxim_60:    { watts: 60, beamCount: 28, beamLength: 36, beamTipRadius: 0.022, intensityGain: 1.44, spreadMult: 0.98, chW: 0.58, chH: 0.34, chD: 0.62, trimColor: 0x0ea5e9 },
  rti_angst_80:      { watts: 80, beamCount: 30, beamLength: 39, beamTipRadius: 0.026, intensityGain: 1.54, spreadMult: 1.02, chW: 0.60, chH: 0.34, chD: 0.64, trimColor: 0xef4444, wideSheet: true },
  rti_velox_45:      { watts: 45, beamCount: 26, beamLength: 32, beamTipRadius: 0.012, intensityGain: 1.30, spreadMult: 0.88, chW: 0.48, chH: 0.27, chD: 0.52, trimColor: 0xf87171 },
  las_sollinger_100: { watts: 100,beamCount: 30, beamLength: 44, beamTipRadius: 0.030, intensityGain: 1.62, spreadMult: 1.04, chW: 0.64, chH: 0.36, chD: 0.68, trimColor: 0xf8fafc, wideSheet: true },
  tarm_hd_50:        { watts: 50, beamCount: 28, beamLength: 34, beamTipRadius: 0.014, intensityGain: 1.36, spreadMult: 0.94, chW: 0.52, chH: 0.30, chD: 0.56, trimColor: 0x22c55e },
  lw_pure_micro_12:  { watts: 12, beamCount: 20, beamLength: 19, beamTipRadius: 0.014, intensityGain: 0.96, spreadMult: 0.86, chW: 0.34, chH: 0.20, chD: 0.36, trimColor: 0x34d399 },
};

function isGroupEnabledForModel(modelId: ProLaserModelId, cs: ConsoleState): boolean {
  const groups = cs.activeGroups;
  if (!groups) return true;
  if (modelId === 'ivl_photon' || modelId === 'ivl_dice' || modelId === 'ivl_carre') return groups.ivlCurtains;
  if (
    modelId === 'kvant_architect' ||
    modelId === 'kvant_architect_100' ||
    modelId === 'kvant_epic_270' ||
    modelId === 'robe_pointe_laser'
  ) {
    return groups.skyLasers;
  }
  if (modelId === 'beambar_10r' || modelId === 'lw_beambar_12g') return groups.beamBars;
  return groups.allLasers;
}

function resolveLaserGroupParams(
  modelId: ProLaserModelId,
  data: VoxelBlock,
  time: number,
  consoleState: ConsoleState,
  _audio: AudioMetrics,
  globalPrimary: THREE.Color,
  globalSecondary: THREE.Color,
  defaultColorHex?: string
): {
  enabled: boolean;
  pattern: LaserPattern;
  primary: THREE.Color;
  secondary: THREE.Color;
  isRainbow: boolean;
  cal: FixtureCalibration;
} {
  const cal = resolveEffectiveCalibration(data, consoleState);
  const dmxOn = consoleState.dmxGroups ? consoleState.dmxGroups[cal.dmxGroup] !== false : true;
  const ov = consoleState.laserGroups?.[modelId];
  const groupOn = isGroupEnabledForModel(modelId, consoleState) && dmxOn;
  const enabled = groupOn && (ov ? ov.enabled : true);
  const pattern: LaserPattern =
    ov && ov.pattern !== 'inherit' ? ov.pattern : consoleState.laserPattern;

  const dualSplit = consoleState.laserDualSplit ?? consoleState.dualColorSplit;
  const globalLaserPal = consoleState.laserColorPalette;
  const isGlobalRainbow =
    globalLaserPal === 'rainbow' || (!globalLaserPal && consoleState.colorPalette === 'rainbow');

  if (!ov || ov.colorPalette === 'inherit') {
    if (defaultColorHex && !isGlobalRainbow) {
      _colA.copy(globalPrimary);
      _colB.copy(globalSecondary);
      return {
        enabled,
        pattern,
        primary: _colA,
        secondary: _colB,
        isRainbow: false,
        cal,
      };
    }
    _colA.copy(globalPrimary);
    _colB.copy(globalSecondary);
    return {
      enabled,
      pattern,
      primary: _colA,
      secondary: _colB,
      isRainbow: isGlobalRainbow,
      cal,
    };
  }

  if (ov.colorPalette === 'rainbow') {
    const h1 = (time * (0.15 * consoleState.rainbowSpeed)) % 1;
    _colA.setHSL(h1, 1, 0.55);
    _colB.setHSL(dualSplit ? (h1 + 0.45) % 1 : h1, 1, 0.55);
    return { enabled, pattern, primary: _colA, secondary: _colB, isRainbow: true, cal };
  }

  if (ov.colorPalette === 'custom') {
    _colA.set(ov.customColor || '#00f0ff');
    if (dualSplit) {
      _colB.set(consoleState.secondaryCustomColor || '#ff1ead');
    } else {
      _colB.copy(_colA);
    }
    return { enabled, pattern, primary: _colA, secondary: _colB, isRainbow: false, cal };
  }

  const pal = COLOR_PALETTES[ov.colorPalette] ?? COLOR_PALETTES.cyan;
  _colA.set(pal.primary);
  _colB.set(dualSplit ? pal.secondary : pal.primary);
  return { enabled, pattern, primary: _colA, secondary: _colB, isRainbow: false, cal };
}

function updateSingleLaserUniforms(
  mat: THREE.ShaderMaterial,
  color: THREE.Color,
  intensity: number,
  haze: number,
  overdrive: number
) {
  (mat.uniforms.uColor.value as THREE.Color).copy(color);
  mat.uniforms.uIntensity.value = intensity;
  mat.uniforms.uHaze.value = haze;
  mat.uniforms.uOverdrive.value = overdrive;
}

function computeManualFocusAngles(
  data: VoxelBlock,
  emitterLocalY: number,
  emitterLocalZ: number,
  cs: ConsoleState,
  cal?: FixtureCalibration
): { focalYaw: number; focalPitch: number; safeMinPitch: number } {
  _rootEuler.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0, 'YXZ');
  _rootQuat.setFromEuler(_rootEuler);
  _invRootQuat.copy(_rootQuat).invert();

  _emitterWorldOff.set(0, emitterLocalY, emitterLocalZ).applyQuaternion(_rootQuat);
  const wx = data.gx + _emitterWorldOff.x;
  const wy = data.gy + _emitterWorldOff.y;
  const wz = data.gz + _emitterWorldOff.z;

  _forwardVec.set(0, 0, 1).applyQuaternion(_rootQuat);
  const focusY = 0.4 + cs.manualTiltHeight * 9.0 - cs.moverTiltOffset * 3.5;

  let focusX: number;
  let focusZ: number;
  if (_forwardVec.z > 0.35) {
    focusX = cs.moverPanOffset * 11.5;
    focusZ = Math.max(wz + 4.0, 10.5);
  } else {
    const lateralX = -_forwardVec.z;
    const lateralZ = _forwardVec.x;
    focusX = wx + _forwardVec.x * 10.5 + lateralX * cs.moverPanOffset * 6.5;
    focusZ = wz + _forwardVec.z * 10.5 + lateralZ * cs.moverPanOffset * 6.5;
  }

  _focalDelta.set(focusX - wx, focusY - wy, focusZ - wz).applyQuaternion(_invRootQuat);
  const horiz = Math.hypot(_focalDelta.x, _focalDelta.z);
  const panMul = cal?.invertPan ? -1 : 1;
  const tiltMul = cal?.invertTilt ? -1 : 1;
  const baseYaw =
    Math.atan2(_focalDelta.x, _focalDelta.z) + (cal ? cal.panOffset * 0.9 * panMul : 0);
  const rawPitch =
    Math.atan2(_focalDelta.y, Math.max(0.001, horiz)) + (cal ? cal.tiltOffset * 0.65 * tiltMul : 0);
  const safeHorizonMin = computeSafeLaserMinPitch(
    wy,
    cs.laserSafetyEnabled,
    cs.laserSafetyHeight
  );
  const safeMinPitch = cal
    ? Math.max(cal.scanSafetyMinTilt, safeHorizonMin)
    : safeHorizonMin;
  const focalYaw = cal ? baseYaw * cal.scanSafetyMaxPan : baseYaw;
  const focalPitch = Math.max(safeMinPitch, rawPitch);
  return { focalYaw, focalPitch, safeMinPitch };
}

function attachBoxHitbox(root: THREE.Group, id: string) {
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitBox = new THREE.Mesh(SHARED_UNIT_BOX_GEO, hitMat);
  hitBox.position.set(0, 0.5, 0);
  hitBox.userData.blockId = id;
  hitBox.userData.isCollider = true;
  hitBox.userData.excludeFromBounds = true;
  root.add(hitBox);

  const wireMat = new THREE.LineBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.95,
  });
  const highlightWire = new THREE.LineSegments(SHARED_UNIT_WIRE_GEO, wireMat);
  highlightWire.scale.set(1.03, 1.03, 1.03);
  highlightWire.position.set(0, 0.5, 0);
  highlightWire.visible = false;
  highlightWire.userData.excludeFromBounds = true;
  root.add(highlightWire);
  return { hitBox, highlightWire, hitMat, wireMat };
}

function attachLaserChassisHardware(
  root: THREE.Group,
  chW: number,
  chH: number,
  chD: number,
  cy: number,
  disposables: Array<{ dispose: () => void }>
) {
  // Side CNC Cooling Heatsink Fin Bars + Touring Handles on full-size projectors
  const ventGeo = new THREE.BoxGeometry(0.02, chH * 0.68, chD * 0.68);
  for (const sx of [-chW / 2 - 0.008, chW / 2 + 0.008]) {
    const vent = new THREE.Mesh(ventGeo, SHARED_HEATSINK_MAT);
    vent.position.set(sx, cy, 0);
    root.add(vent);
  }
  if (chW >= 0.44) {
    attachTouringSideHandles(root, chW / 2 + 0.01, cy, 0);
  }

  // Heavy Anodized Yoke Bar + Dual Omega Truss Half-Coupler Clamps
  const barGeo = createBeveledChassisGeometry(chW * 0.78, 0.032, 0.065, 0.006);
  const bar = new THREE.Mesh(barGeo, SHARED_ANODIZED_BLACK_MAT);
  bar.position.set(0, cy + chH / 2 + 0.042, 0);
  attachRiggingClamps(
    root,
    chW >= 0.42 ? [-chW * 0.22, chW * 0.22] : [0],
    cy + chH / 2 + 0.056,
    0,
    disposables,
    false
  );

  // Front Class-4 Laser Radiation Hazard Badge & Rear Neutrik/ILDA/FB4 Bay + Key Switch
  const hazardGeo = new THREE.PlaneGeometry(0.065, 0.042);
  const hazard = new THREE.Mesh(hazardGeo, SHARED_LASER_HAZARD_MAT);
  hazard.position.set(-chW * 0.28, cy + chH * 0.22, chD / 2 + 0.004);
  const keyGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.018, 10);
  const keyCyl = new THREE.Mesh(keyGeo, SHARED_BRASS_MAT);
  keyCyl.rotation.x = Math.PI / 2;
  keyCyl.position.set(chW * 0.34, cy, -chD / 2 - 0.008);
  attachRearNeutrikPanel(root, chW * 0.72, cy, -chD / 2 - 0.006, disposables, 0.8);

  root.add(bar, hazard, keyCyl);
  disposables.push(ventGeo, barGeo, hazardGeo, keyGeo);
}

interface TiltBeatState {
  tiltOffset: number;
  intensityMult: number;
  strobeAccent: number;
}

function createTiltBeatController() {
  let smoothOffset = 0;
  let smoothIntensity = 1.0;
  let kickSnapPolarity = 1;
  let lastKickTime = -10;

  return {
    update(
      time: number,
      delta: number,
      idx: number,
      cs: ConsoleState,
      audio: AudioMetrics
    ): TiltBeatState {
      const dt = Math.min(0.05, Math.max(0.001, delta || 0.016));
      let targetOffset = 0;
      let targetIntensity = 1.0;
      let strobeAccent = 1.0;

      if (cs.tiltKickSnareHold || cs.autoDjEnabled) {
        if (audio.kickHit && time - lastKickTime > 0.09) {
          kickSnapPolarity *= -1;
          lastKickTime = time;
        }
        // Low-frequency Kick (40Hz - 120Hz): sharp vertical tilt snap + beam intensity pulse
        const kickDrive = Math.max(audio.kickPulse, audio.bass * 0.78);
        // Mid-high Snare / Clap (150Hz - 400Hz + high-transient spikes): counter-tilt sweep + crisp strobe accent
        const snareDrive = Math.max(
          audio.snarePulse,
          (audio.mid * 0.55 + audio.high * 0.72) * 0.8
        );

        const gainScale = cs.tiltKickSnareHold ? 1.0 : 0.76;
        const kickTilt =
          kickDrive * 0.38 * gainScale * (idx % 2 === 0 ? 1 : 0.86) * (kickSnapPolarity > 0 ? 1 : -0.78);
        const snareCounterSign = (audio.snareSnapStep % 2 === 0 ? -1 : 1) * (idx % 2 === 0 ? 1 : -1);
        const snareTilt = snareDrive * 0.34 * gainScale * snareCounterSign;

        targetOffset = kickTilt + snareTilt;
        targetIntensity = 1.0 + kickDrive * 0.72 + snareDrive * 0.45;
        if (audio.snareHit || audio.snarePulse > 0.68) {
          strobeAccent = 1.38;
        }

        const speed = Math.abs(targetOffset) > Math.abs(smoothOffset) ? 34 : 16;
        smoothOffset = THREE.MathUtils.damp(smoothOffset, targetOffset, speed, dt);
        smoothIntensity = THREE.MathUtils.damp(smoothIntensity, targetIntensity, 24, dt);
      } else if (cs.tiltBeatAutoActive) {
        // Short Tap Toggle: rhythmic up & down sweep at 140-170 BPM (default 150 BPM)
        const bpm = THREE.MathUtils.clamp(cs.tiltBeatBpm ?? 150, 140, 170);
        const beatPhase = time * (bpm / 60) * Math.PI;
        targetOffset = Math.sin(beatPhase) * 0.28 + Math.sin(beatPhase * 2) * 0.06;
        targetIntensity = 1.0 + Math.max(0, Math.sin(beatPhase)) * 0.14;

        smoothOffset = THREE.MathUtils.damp(smoothOffset, targetOffset, 18, dt);
        smoothIntensity = THREE.MathUtils.damp(smoothIntensity, targetIntensity, 14, dt);
      } else {
        // Released / Turned Off: smoothly return lasers to center/base tilt position
        smoothOffset = THREE.MathUtils.damp(smoothOffset, 0, 11, dt);
        smoothIntensity = THREE.MathUtils.damp(smoothIntensity, 1.0, 12, dt);
      }

      return {
        tiltOffset: smoothOffset,
        intensityMult: smoothIntensity,
        strobeAccent,
      };
    },
  };
}

function computePatternAngles(
  pattern: LaserPattern,
  i: number,
  count: number,
  t: number,
  focalYaw: number,
  focalPitch: number,
  cs: ConsoleState,
  cal?: FixtureCalibration
): { yaw: number; pitch: number; visible: boolean; pOff: number; isSec: boolean } {
  const u = i / Math.max(1, count - 1);
  const centered = u * 2 - 1;

  const spreadMul = 0.25 + (cs.beamSpread ?? 0.5) * 1.5;
  const rotVal = cs.patternRotate ?? 0;
  const rotStrength = Math.max(cs.beamTwist ? 0.65 : 0, rotVal);
  const twist = rotStrength > 0.005 ? rotStrength * Math.PI * 2 + t * rotStrength * 2.2 : 0;

  const panScan = cs.horizontalPanScan ? Math.sin(t * 1.25) * 0.28 : 0;
  const vertWave = cs.manualTiltHold
    ? 0
    : cs.verticalSweep
    ? Math.sin(t * 1.65) * 0.22
    : 0;
  const prismSpread = cs.prismGobo ? Math.sin(i * 1.7 + twist) * 0.11 : 0;

  let yaw = focalYaw + panScan;
  let pitch = focalPitch + vertWave;
  let visible = true;
  let pOff = 0;
  let isSec = false;

  if (pattern === 'fan') {
    yaw = focalYaw + panScan + centered * (0.72 * spreadMul + prismSpread);
    pitch = focalPitch + vertWave + Math.sin(twist) * centered * 0.22;
  } else if (pattern === 'x_beams') {
    const half = Math.floor(count / 2);
    const isDiagonalB = i >= half;
    const subU = (isDiagonalB ? i - half : i) / Math.max(1, (isDiagonalB ? count - half : half) - 1);
    const subCentered = subU * 2 - 1;
    const tiltSlope = isDiagonalB ? -0.44 : 0.44;
    const rotAngle = twist * 0.55;
    const rawX = subCentered * 0.78 * spreadMul;
    const rawY = subCentered * tiltSlope * spreadMul;
    const rx = rawX * Math.cos(rotAngle) - rawY * Math.sin(rotAngle);
    const ry = rawX * Math.sin(rotAngle) + rawY * Math.cos(rotAngle);
    yaw = focalYaw + panScan + rx;
    pitch = focalPitch + vertWave + ry;
    isSec = isDiagonalB;
    pOff = isDiagonalB ? 0.35 : 0;
  } else if (pattern === 'tunnel') {
    const a = u * Math.PI * 2 + twist + t * 0.85;
    const r = (0.34 + (cs.prismGobo ? 0.08 : 0)) * spreadMul;
    yaw = focalYaw + panScan + Math.cos(a) * r;
    pitch = focalPitch + vertWave + Math.sin(a) * r * 0.75;
  } else if (pattern === 'liquid_sky') {
    yaw = focalYaw + panScan + centered * 1.05 * spreadMul;
    pitch =
      focalPitch +
      vertWave +
      Math.sin(u * Math.PI * 2.5 + t * 1.4 + twist) * 0.08 * (0.6 + spreadMul * 0.4);
  } else if (pattern === 'grid_3d') {
    const half = Math.floor(count / 2);
    const isH = i < half;
    const su = (isH ? i : i - half) / Math.max(1, half - 1) - 0.5;
    const rawX = isH ? su * 1.18 * spreadMul : Math.sin(twist + su * 2.2) * 0.25 * spreadMul;
    const rawY = isH ? Math.sin(twist + su * 2.0) * 0.08 : su * 0.52 * spreadMul;
    const rotA = twist * 0.35;
    yaw = focalYaw + panScan + rawX * Math.cos(rotA) - rawY * Math.sin(rotA);
    pitch = focalPitch + vertWave + rawX * Math.sin(rotA) + rawY * Math.cos(rotA);
    isSec = !isH;
  } else if (pattern === 'parallel_curtain') {
    yaw = focalYaw * 0.65 + panScan + centered * 0.68 * spreadMul;
    pitch =
      focalPitch +
      vertWave +
      Math.sin(twist + u * Math.PI) * 0.08 +
      (cs.prismGobo ? (i % 2 === 0 ? 0.05 : -0.05) : 0);
    isSec = i % 2 === 1;
  } else if (pattern === 'ivl_curtain') {
    const plane = i % 3;
    const sub = Math.floor(i / 3) / Math.max(1, count / 3 - 1) - 0.5;
    const rawX = ((plane - 1) * 0.52 + sub * 0.36) * spreadMul;
    const rawY = cs.ivlCurtainTilt * 0.55 + Math.cos(t * 1.1 + plane) * 0.09;
    const rotA = twist * 0.45;
    yaw = focalYaw + panScan + rawX * Math.cos(rotA) - rawY * Math.sin(rotA);
    pitch = focalPitch + vertWave + rawX * Math.sin(rotA) + rawY * Math.cos(rotA);
    isSec = plane === 1;
    pOff = plane * 0.2;
  } else if (pattern === 'cone') {
    const a = u * Math.PI * 2 - twist - t * 1.2;
    const r = (0.26 + Math.sin(t * 1.5) * 0.1 + (cs.prismGobo ? 0.08 : 0)) * spreadMul;
    yaw = focalYaw + panScan + Math.cos(a) * r;
    pitch = focalPitch + vertWave + Math.sin(a) * r * 0.82;
  } else if (pattern === 'logo_text') {
    const framePos = i % 4;
    const seg = Math.floor(i / 4) / Math.max(1, count / 4 - 1) - 0.5;
    let rawX = 0;
    let rawY = 0;
    if (framePos === 0) {
      rawX = seg * 0.75 * spreadMul;
      rawY = 0.18 * spreadMul;
    } else if (framePos === 1) {
      rawX = seg * 0.75 * spreadMul;
      rawY = -0.18 * spreadMul;
    } else if (framePos === 2) {
      rawX = -0.375 * spreadMul;
      rawY = seg * 0.36 * spreadMul;
      isSec = true;
    } else {
      rawX = 0.375 * spreadMul;
      rawY = seg * 0.36 * spreadMul;
      isSec = true;
    }
    const rotA = twist * 0.35;
    yaw = focalYaw + panScan + rawX * Math.cos(rotA) - rawY * Math.sin(rotA);
    pitch = focalPitch + vertWave + rawX * Math.sin(rotA) + rawY * Math.cos(rotA);
  } else if (pattern === 'double_helix') {
    const strand = i % 2 === 0 ? 1 : -1;
    const a = u * Math.PI * 4 + t * 1.8 + twist;
    const helixR = 0.26 * spreadMul;
    yaw = focalYaw + panScan + Math.cos(a) * helixR * strand + centered * 0.52 * spreadMul;
    pitch = focalPitch + vertWave + Math.sin(a) * helixR * 0.78 * strand;
    isSec = strand < 0;
  } else if (pattern === 'prism_starburst') {
    const arms = 6;
    const armIdx = i % arms;
    const rayStep = Math.floor(i / arms) / Math.max(1, Math.ceil(count / arms) - 1);
    const baseAngle = (armIdx / arms) * Math.PI * 2 + twist + t * 0.5;
    const burstR = (0.14 + rayStep * 0.44) * spreadMul;
    const subSplit = (rayStep - 0.5) * 0.11;
    yaw = focalYaw + panScan + Math.cos(baseAngle + subSplit) * burstR;
    pitch = focalPitch + vertWave + Math.sin(baseAngle + subSplit) * burstR * 0.82;
    isSec = armIdx % 2 === 1;
    pOff = armIdx / arms;
  } else if (pattern === 'sine_wave_sheet') {
    yaw = focalYaw + panScan + centered * 0.94 * spreadMul;
    pitch =
      focalPitch +
      vertWave +
      Math.sin(u * Math.PI * 3.5 + t * 2.4 + twist) * 0.2 * (0.5 + spreadMul * 0.5);
    isSec = Math.sin(u * Math.PI * 3.5 + t * 2.4 + twist) < 0;
  } else if (pattern === 'sky_pillars') {
    const pillars = 6;
    const pillarIdx = i % pillars;
    const subIdx = Math.floor(i / pillars) / Math.max(1, Math.ceil(count / pillars) - 1) - 0.5;
    const pillarX = (pillarIdx / (pillars - 1) - 0.5) * 1.12 * spreadMul;
    const sway = Math.sin(twist + pillarIdx * 0.85) * 0.12;
    yaw = focalYaw * 0.45 + panScan * 0.35 + pillarX + subIdx * 0.045 + sway;
    pitch = Math.max(0.52, 0.78 + focalPitch * 0.32 + Math.cos(twist + pillarIdx) * 0.14);
    isSec = pillarIdx % 2 === 1;
    pOff = pillarIdx * 0.15;
  } else if (pattern === 'cross_matrix') {
    const half = Math.floor(count / 2);
    const isRow = i < half;
    const idxInGroup = isRow ? i : i - half;
    const groupCount = isRow ? half : count - half;
    const lineCount = 3;
    const lineIdx = idxInGroup % lineCount;
    const posOnLine =
      Math.floor(idxInGroup / lineCount) /
        Math.max(1, Math.ceil(groupCount / lineCount) - 1) -
      0.5;
    const lineOffset = (lineIdx / (lineCount - 1) - 0.5) * 0.48 * spreadMul;
    const rawX = isRow ? posOnLine * 1.12 * spreadMul : lineOffset * 1.5;
    const rawY = isRow ? lineOffset : posOnLine * 0.52 * spreadMul;
    const rotA = twist * 0.5;
    yaw = focalYaw + panScan + rawX * Math.cos(rotA) - rawY * Math.sin(rotA);
    pitch = focalPitch + vertWave + rawX * Math.sin(rotA) + rawY * Math.cos(rotA);
    isSec = !isRow;
    pOff = lineIdx * 0.2;
  } else if (pattern === 'kaleidoscope') {
    const mirrors = 8;
    const sector = i % mirrors;
    const ring = Math.floor(i / mirrors) / Math.max(1, Math.ceil(count / mirrors) - 1);
    const mirrorSign = sector % 2 === 0 ? 1 : -1;
    const baseA = (sector / mirrors) * Math.PI * 2 + twist * mirrorSign + t * 0.65 * mirrorSign;
    const petalR =
      (0.14 + 0.36 * Math.abs(Math.sin(ring * Math.PI + t * 0.9 + twist))) * spreadMul;
    yaw = focalYaw + panScan + Math.cos(baseA) * petalR;
    pitch = focalPitch + vertWave + Math.sin(baseA) * petalR * 0.84;
    isSec = sector % 2 === 1;
    pOff = (sector / mirrors) * 0.5;
  } else if (pattern === 'wave') {
    yaw = focalYaw + panScan + centered * 0.86 * spreadMul;
    pitch = focalPitch + vertWave + Math.sin(u * Math.PI * 3 + t * 2.4 + twist) * 0.18;
  } else if (pattern === 'matrix') {
    const col = i % 7;
    const row = Math.floor(i / 7);
    yaw = focalYaw + panScan + (col / 6 - 0.5) * 1.05 * spreadMul;
    pitch = focalPitch + vertWave + (row / 3 - 0.5) * 0.44 * spreadMul;
    visible = !cs.chopShutter || Math.floor(t * 4 + i) % 3 !== 0;
  } else if (pattern === 'spiral') {
    const a = u * Math.PI * 5 + t * 1.8 + twist;
    const r = (0.06 + u * 0.44) * spreadMul;
    yaw = focalYaw + panScan + Math.cos(a) * r;
    pitch = focalPitch + vertWave + Math.sin(a) * r * 0.82;
  } else if (pattern === 'prism_split') {
    const cl = i % 4;
    const su = Math.floor(i / 4) / Math.max(1, count / 4 - 1) - 0.5;
    yaw = focalYaw + panScan + ((cl - 1.5) * 0.32 + su * 0.2) * spreadMul;
    pitch = focalPitch + vertWave + Math.cos(twist + cl * 1.3) * 0.15;
    pOff = cl * 0.22;
  } else if (pattern === 'horizon_sweep') {
    yaw = focalYaw + panScan + centered * 1.24 * spreadMul;
    pitch = focalPitch + vertWave + Math.sin(u * Math.PI * 2 + t * 1.6) * 0.08;
  } else if (pattern === 'single_beam') {
    // Laser Gun / Single Beam: ultra-concentrated razor-sharp coherent sniper ray
    yaw = focalYaw + panScan;
    pitch = focalPitch + vertWave;
    visible = i === 0;
  }

  if (cal) {
    yaw = focalYaw + (yaw - focalYaw) * cal.scanSafetyMaxPan;
    pitch = Math.max(
      cal.scanSafetyMinTilt,
      cs.laserSafetyEnabled
        ? Math.max(-0.55, Math.min(0.05, ((cs.laserSafetyHeight ?? 1.8) - 2.6) * 0.14))
        : -Math.PI,
      pitch
    );
  }

  return { yaw, pitch, visible, pOff, isSec };
}

// 1. Minuit Une IVL Photon — Octagonal housing projecting 3D volumetric light curtains & planes
function buildIvlPhoton(data: VoxelBlock, glowTex: THREE.Texture): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const yoke = new THREE.Mesh(
    createBeveledChassisGeometry(0.74, 0.1, 0.22, 0.012),
    SHARED_ANODIZED_BLACK_MAT
  );
  yoke.position.set(0, 0.05, 0);
  attachRiggingClamps(root, [-0.24, 0.24], 0.004, 0, disposables, true);
  attachRearNeutrikPanel(root, 0.36, 0.05, -0.112, disposables, 0.85);
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.065, 12, 24),
    SHARED_POWDER_COAT_MAT
  );
  outerRing.position.set(0, 0.48, 0);
  const innerDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.31, 0.1, 20),
    SHARED_HEATSINK_MAT
  );
  innerDisc.rotation.x = Math.PI / 2;
  innerDisc.position.set(0, 0.48, -0.02);
  const coreDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.14, 18),
    SHARED_BRUSHED_ALU_MAT
  );
  coreDisc.rotation.x = Math.PI / 2;
  coreDisc.position.set(0, 0.48, 0.01);
  const hazardPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.048), SHARED_LASER_HAZARD_MAT);
  hazardPlate.position.set(0, 0.05, 0.112);
  const lensMat = new THREE.MeshBasicMaterial({ color: 0x080a0f, toneMapped: false });
  const lensRing = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.27, 20), lensMat);
  lensRing.position.set(0, 0.48, 0.045);
  const flareMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x00f0ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flareSprite = new THREE.Sprite(flareMat);
  flareSprite.position.set(0, 0.48, 0.08);
  flareSprite.scale.setScalar(0.65);
  flareSprite.visible = false;
  flareSprite.userData.excludeFromBounds = true;
  root.add(yoke, outerRing, innerDisc, coreDisc, hazardPlate, lensRing, flareSprite);

  const curtainGroup = new THREE.Group();
  curtainGroup.position.set(0, 0.48, 0.08);
  curtainGroup.visible = false;
  curtainGroup.userData.excludeFromBounds = true;
  root.add(curtainGroup);

  const PLANE_COUNT = 8;
  const planeGeo = new THREE.BufferGeometry();
  const verts = new Float32Array([
    -0.25, 0, 0,
    0.25, 0, 0,
    1.9, 1.4, 15.0,
    -1.9, 1.4, 15.0,
  ]);
  planeGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  planeGeo.setIndex([0, 1, 2, 0, 2, 3]);
  planeGeo.computeVertexNormals();

  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        -0.25, 0, 0, -1.9, 1.4, 15.0,
        0.25, 0, 0, 1.9, 1.4, 15.0,
        -1.9, 1.4, 15.0, 1.9, 1.4, 15.0,
      ]),
      3
    )
  );

  const curtains: Array<{
    pivot: THREE.Group;
    planeMat: THREE.MeshBasicMaterial;
    edgeMat: THREE.LineBasicMaterial;
  }> = [];

  for (let i = 0; i < PLANE_COUNT; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.z = (i / PLANE_COUNT) * Math.PI * 2;
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
    const plane = new THREE.Mesh(planeGeo, planeMat);
    const edges = new THREE.LineSegments(edgeGeo, edgeMat);
    plane.frustumCulled = false;
    edges.frustumCulled = false;
    pivot.add(plane, edges);
    curtainGroup.add(pivot);
    disposables.push(planeMat, edgeMat);
    curtains.push({ pivot, planeMat, edgeMat });
  }

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.42, 0, -0.11),
    new THREE.Vector3(0.42, 0.91, 0.11)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachBoxHitbox(root, data.id);
  disposables.push(
    yoke.geometry,
    outerRing.geometry,
    innerDisc.geometry,
    coreDisc.geometry,
    hazardPlate.geometry,
    lensRing.geometry,
    lensMat,
    flareMat,
    planeGeo,
    edgeGeo,
    hitMat,
    wireMat
  );

  const tiltCtrl = createTiltBeatController();

  const inst: VoxelBlockInstance = {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 1,
    boxH: 1,
    boxD: 1,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, delta, cs, audio, gp, gs, idx) {
      const grp = resolveLaserGroupParams('ivl_photon', inst.data, time, cs, audio, gp, gs);
      const { cal } = grp;
      const activePower = cs.masterPower && !cs.momentaryBlackoutHold;
      if (!activePower || !grp.enabled || grp.pattern === 'blackout' || cs.masterDimmer <= 0.01) {
        curtainGroup.visible = false;
        flareSprite.visible = false;
        lensMat.color.setHex(0x080a0f);
        return;
      }

      const tiltSync = tiltCtrl.update(time, delta, idx, cs, audio);
      const wallNow = performance.now() * 0.001;
      const strobeGate = cs.manualStrobeHold ? (Math.sin(wallNow * 44) > 0 ? 1 : 0.04) : 1;
      const chopGate = cs.chopShutter ? (Math.sin(time * 24 + idx * 0.5) > -0.1 ? 1 : 0.08) : 1;
      const overdrive = (cs.laserOverdriveHold ? 1.5 : 1.0) * tiltSync.intensityMult * tiltSync.strobeAccent;
      const dim = cs.masterDimmer * strobeGate * chopGate;

      const { focalYaw, focalPitch, safeMinPitch } = computeManualFocusAngles(
        inst.data,
        0.48,
        0.08,
        cs,
        cal
      );
      lensMat.color.copy(grp.primary).multiplyScalar(1.35 * dim * overdrive);
      flareSprite.visible = dim > 0.04;
      flareMat.color.copy(grp.primary);
      flareMat.opacity = Math.min(0.6, dim * overdrive * 0.36);
      curtainGroup.visible = true;
      const t = time + idx * 0.4;
      const vertSweep =
        (cs.manualTiltHold ? 0 : cs.verticalSweep ? Math.sin(t * 1.5) * 0.25 : 0) +
        tiltSync.tiltOffset;
      const panScan =
        (cs.horizontalPanScan ? Math.sin(t * 1.1) * 0.28 : 0) * cal.scanSafetyMaxPan;

      const desiredRotX = cs.ivlCurtainTilt + cal.ivlCurtainTilt - focalPitch * 0.85 + vertSweep;
      curtainGroup.rotation.x = Math.min(-safeMinPitch + 0.2, desiredRotX);
      curtainGroup.rotation.y = focalYaw * 0.65 + panScan;
      const rotStrength = Math.max(cs.beamTwist ? 0.65 : 0, cs.patternRotate ?? 0);
      curtainGroup.rotation.z =
        rotStrength > 0.005 ? rotStrength * Math.PI * 2 + t * rotStrength * 1.4 : 0;

      const isSingleBeam = grp.pattern === 'single_beam';
      const hazeGain = 0.72 + cs.hazeDensity * 0.75;
      const spreadScale = isSingleBeam ? 0.05 : 0.5 + (cs.beamSpread ?? 0.5) * 1.1;
      const effZoom = THREE.MathUtils.clamp(cs.beamZoom * cal.beamThickness, 0.35, 2.8);
      for (let i = 0; i < curtains.length; i++) {
        const c = curtains[i];
        const open = (0.28 + (effZoom - 1.0) * 0.24 + (cs.prismGobo ? 0.14 : 0)) * spreadScale;
        c.pivot.rotation.x = isSingleBeam ? 0 : open * 0.35;
        if (grp.isRainbow || grp.pattern === 'prism_split' || grp.pattern === 'prism_starburst') {
          _tmpCol.setHSL(
            (((time * 0.18 * cs.rainbowSpeed + i / PLANE_COUNT) % 1) + 1) % 1,
            1,
            0.56
          );
        } else {
          _tmpCol.copy(i % 2 === 0 ? grp.primary : grp.secondary);
        }
        c.planeMat.color.copy(_tmpCol);
        c.planeMat.opacity = isSingleBeam ? 0.02 : Math.min(0.48, 0.18 * hazeGain * dim * overdrive);
        c.edgeMat.color.copy(_tmpCol);
        c.edgeMat.opacity = isSingleBeam
          ? i === 0
            ? Math.min(1.0, 1.0 * dim * overdrive)
            : 0
          : Math.min(0.98, 0.82 * dim * overdrive);
      }
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
  return inst;
}

// 2. KVANT Architect (W500B & 100W) — Ultra-thick sky-piercing vertical columns (lightweight additive shader)
function buildKvantArchitect(
  data: VoxelBlock,
  glowTex: THREE.Texture,
  modelId: 'kvant_architect' | 'kvant_architect_100'
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const is100W = modelId === 'kvant_architect_100';
  const disposables: Array<{ dispose: () => void }> = [];

  const cabW = is100W ? 0.56 : 0.68;
  const cabH = is100W ? 0.44 : 0.52;
  const cab = new THREE.Mesh(
    createBeveledChassisGeometry(cabW, cabH, cabW, 0.016),
    SHARED_POWDER_COAT_MAT
  );
  cab.position.set(0, cabH / 2, 0);
  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(is100W ? 0.19 : 0.24, is100W ? 0.22 : 0.28, 0.18, 16),
    SHARED_BRUSHED_ALU_MAT
  );
  shroud.position.set(0, is100W ? 0.50 : 0.58, 0);
  const lensGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(is100W ? 0.16 : 0.21, is100W ? 0.16 : 0.21, 0.03, 16),
    SHARED_DICHROIC_GLASS_MAT
  );
  lensGlass.position.set(0, is100W ? 0.585 : 0.665, 0);
  const ventGeo = new THREE.BoxGeometry(0.03, 0.34, 0.48);
  for (const vx of [is100W ? -0.295 : -0.355, is100W ? 0.295 : 0.355]) {
    const v = new THREE.Mesh(ventGeo, SHARED_HEATSINK_MAT);
    v.position.set(vx, cabH / 2, 0);
    root.add(v);
  }
  attachTouringSideHandles(root, cabW / 2 + 0.015, cabH / 2, 0);
  attachRearNeutrikPanel(root, cabW * 0.7, cabH / 2, -cabW / 2 - 0.005, disposables, 0.9);
  const hazardPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.068), SHARED_LASER_HAZARD_MAT);
  hazardPlate.position.set(0, cabH * 0.65, cabW / 2 + 0.004);
  const flareMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x00ff66,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flareSprite = new THREE.Sprite(flareMat);
  flareSprite.position.set(0, is100W ? 0.64 : 0.72, 0);
  flareSprite.scale.setScalar(is100W ? 0.82 : 1.05);
  flareSprite.visible = false;
  flareSprite.userData.excludeFromBounds = true;
  root.add(cab, shroud, lensGlass, hazardPlate, flareSprite);

  const skyGroup = new THREE.Group();
  skyGroup.position.set(0, is100W ? 0.54 : 0.62, 0);
  skyGroup.visible = false;
  skyGroup.userData.excludeFromBounds = true;
  root.add(skyGroup);

  const skyLen = is100W ? 32 : 42;
  const coreGeo = new THREE.CylinderGeometry(
    is100W ? 0.2 : 0.32,
    is100W ? 0.13 : 0.2,
    skyLen,
    12,
    1,
    true
  );
  coreGeo.translate(0, skyLen / 2, 0);
  const coreMat = createSingleLaserBeamMaterial();
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.frustumCulled = false;

  const haloGeo = new THREE.CylinderGeometry(
    is100W ? 0.54 : 0.85,
    is100W ? 0.22 : 0.34,
    skyLen,
    12,
    1,
    true
  );
  haloGeo.translate(0, skyLen / 2, 0);
  const haloMat = createSingleLaserBeamMaterial();
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.frustumCulled = false;
  skyGroup.add(coreMesh, haloMesh);

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.36, 0, -0.34),
    new THREE.Vector3(0.36, 0.68, 0.34)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachBoxHitbox(root, data.id);
  disposables.push(
    cab.geometry,
    shroud.geometry,
    lensGlass.geometry,
    hazardPlate.geometry,
    ventGeo,
    flareMat,
    coreGeo,
    coreMat,
    haloGeo,
    haloMat,
    hitMat,
    wireMat
  );

  const tiltCtrl = createTiltBeatController();

  const inst: VoxelBlockInstance = {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 1,
    boxH: 1,
    boxD: 1,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, delta, cs, audio, gp, gs, idx) {
      const grp = resolveLaserGroupParams(modelId, inst.data, time, cs, audio, gp, gs);
      const { cal } = grp;
      const activePower = cs.masterPower && !cs.momentaryBlackoutHold;
      if (!activePower || !grp.enabled || grp.pattern === 'blackout' || cs.masterDimmer <= 0.01) {
        skyGroup.visible = false;
        flareSprite.visible = false;
        return;
      }
      skyGroup.visible = true;
      const tiltSync = tiltCtrl.update(time, delta, idx, cs, audio);
      const wallNow = performance.now() * 0.001;
      const strobeGate = cs.manualStrobeHold ? (Math.sin(wallNow * 44) > 0 ? 1 : 0.04) : 1;
      const chopGate = cs.chopShutter ? (Math.sin(time * 24) > -0.1 ? 1 : 0.08) : 1;
      const overdrive = (cs.laserOverdriveHold ? 1.55 : 1.0) * tiltSync.intensityMult * tiltSync.strobeAccent;
      const dim = cs.masterDimmer * strobeGate * chopGate * (is100W ? 0.92 : 1.0);
      flareSprite.visible = dim > 0.04;
      flareMat.color.copy(grp.primary);
      flareMat.opacity = Math.min(0.75, dim * overdrive * 0.45);

      const widthScale = THREE.MathUtils.clamp(cs.beamZoom * cal.beamThickness, 0.35, 3.0);
      skyGroup.scale.set(widthScale, 1, widthScale);
      const panMul = cal.invertPan ? -1 : 1;
      const tiltMul = cal.invertTilt ? -1 : 1;
      const tiltBias =
        (cs.manualTiltHeight - 0.5) * 0.35 -
        cs.moverTiltOffset * 0.25 +
        cal.tiltOffset * 0.4 * tiltMul;
      const sweepOffset =
        (!cs.manualTiltHold && cs.verticalSweep ? Math.sin(time * 1.4) * 0.14 : 0) +
        tiltSync.tiltOffset * 0.65;
      const panBias =
        (cs.moverPanOffset * 0.25 +
          (cs.horizontalPanScan ? Math.sin(time * 1.1) * 0.14 : 0)) *
          cal.scanSafetyMaxPan +
        cal.panOffset * 0.45 * panMul;
      skyGroup.rotation.set(tiltBias + sweepOffset, 0, -panBias);

      let skyScaleY = 1;
      if (isLaserOcclusionFrameActive()) {
        skyGroup.updateMatrixWorld(true);
        const clippedSky = clipLocalLaserRay(
          skyGroup.matrixWorld,
          0,
          0,
          0,
          0,
          1,
          0,
          skyLen,
          inst.data.id,
          grp.primary.r,
          grp.primary.g,
          grp.primary.b,
          dim * overdrive * (is100W ? 1.15 : 1.35),
          is100W ? 0.65 : 0.88
        );
        skyScaleY = clippedSky / skyLen;
      }
      skyGroup.scale.set(widthScale, skyScaleY, widthScale);

      updateSingleLaserUniforms(
        coreMat,
        grp.primary,
        dim * overdrive * (is100W ? 1.08 : 1.25),
        cs.hazeDensity,
        cs.laserOverdriveHold ? 1 : 0
      );
      updateSingleLaserUniforms(
        haloMat,
        grp.secondary,
        dim * overdrive * (0.28 + cs.hazeDensity * 0.35),
        cs.hazeDensity,
        cs.laserOverdriveHold ? 0.6 : 0
      );
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
  return inst;
}

// 4. High-Speed Graphics Vector Laser (tarm 20 & LaserAnimation BLITZ)
function buildTarm20(
  data: VoxelBlock,
  glowTex: THREE.Texture,
  modelId: 'tarm_20' | 'las_blitz' = 'tarm_20'
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const cab = new THREE.Mesh(
    createBeveledChassisGeometry(0.46, 0.26, 0.48, 0.014),
    SHARED_POWDER_COAT_MAT
  );
  cab.position.set(0, 0.2, 0);
  attachLaserChassisHardware(root, 0.46, 0.26, 0.48, 0.2, disposables);
  const bezel = new THREE.Mesh(
    createBeveledChassisGeometry(0.28, 0.14, 0.04, 0.008),
    SHARED_BRUSHED_ALU_MAT
  );
  bezel.position.set(0, 0.22, 0.24);
  const apGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.1), SHARED_DICHROIC_GLASS_MAT);
  apGlass.position.set(0, 0.22, 0.262);
  const flareMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x00f0ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flareSprite = new THREE.Sprite(flareMat);
  flareSprite.position.set(0, 0.22, 0.29);
  flareSprite.scale.setScalar(0.44);
  flareSprite.visible = false;
  flareSprite.userData.excludeFromBounds = true;
  root.add(cab, bezel, apGlass, flareSprite);

  const projGroup = new THREE.Group();
  projGroup.position.set(0, 0.22, 0.26);
  projGroup.visible = false;
  projGroup.userData.excludeFromBounds = true;
  root.add(projGroup);

  const wireMat = new THREE.LineBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
  });
  const cubeWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(2.6, 2.6, 2.6)),
    wireMat
  );
  cubeWire.position.set(0, 0, 9.5);
  cubeWire.frustumCulled = false;

  const octWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.OctahedronGeometry(1.7, 0)),
    wireMat
  );
  octWire.position.set(0, 0, 9.5);
  octWire.frustumCulled = false;

  const rayGeo = new THREE.BufferGeometry();
  rayGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        0, 0, 0, -1.3, 1.3, 9.5,
        0, 0, 0, 1.3, 1.3, 9.5,
        0, 0, 0, -1.3, -1.3, 9.5,
        0, 0, 0, 1.3, -1.3, 9.5,
      ]),
      3
    )
  );
  const rayMat = new THREE.LineBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
  });
  const rays = new THREE.LineSegments(rayGeo, rayMat);
  rays.frustumCulled = false;
  projGroup.add(cubeWire, octWire, rays);

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.23, 0.07, -0.24),
    new THREE.Vector3(0.23, 0.33, 0.26)
  );

  const { hitBox, highlightWire, hitMat, wireMat: hlWireMat } = attachBoxHitbox(root, data.id);
  disposables.push(
    cab.geometry,
    bezel.geometry,
    apGlass.geometry,
    flareMat,
    wireMat,
    cubeWire.geometry,
    octWire.geometry,
    rayGeo,
    rayMat,
    hitMat,
    hlWireMat
  );

  const tiltCtrl = createTiltBeatController();

  const inst: VoxelBlockInstance = {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 1,
    boxH: 1,
    boxD: 1,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, delta, cs, audio, gp, gs, idx) {
      const grp = resolveLaserGroupParams(modelId, inst.data, time, cs, audio, gp, gs);
      const { cal } = grp;
      const activePower = cs.masterPower && !cs.momentaryBlackoutHold;
      if (!activePower || !grp.enabled || grp.pattern === 'blackout' || cs.masterDimmer <= 0.01) {
        projGroup.visible = false;
        flareSprite.visible = false;
        return;
      }
      projGroup.visible = true;
      const tiltSync = tiltCtrl.update(time, delta, idx, cs, audio);
      const wallNow = performance.now() * 0.001;
      const strobeGate = cs.manualStrobeHold ? (Math.sin(wallNow * 44) > 0 ? 1 : 0.04) : 1;
      const chopGate = cs.chopShutter ? (Math.sin(time * 24 + idx) > -0.1 ? 1 : 0.08) : 1;
      const overdrive = (cs.laserOverdriveHold ? 1.5 : 1.0) * tiltSync.intensityMult * tiltSync.strobeAccent;
      const dim = cs.masterDimmer * strobeGate * chopGate;
      flareSprite.visible = dim > 0.04;
      flareMat.color.copy(grp.primary);
      flareMat.opacity = Math.min(0.65, dim * overdrive * 0.42);

      const { focalYaw, focalPitch, safeMinPitch } = computeManualFocusAngles(
        inst.data,
        0.22,
        0.26,
        cs,
        cal
      );
      const t = time + idx * 0.5;
      const panScan =
        (cs.horizontalPanScan ? Math.sin(t * 1.1) * 0.24 : 0) * cal.scanSafetyMaxPan;
      const vertSweep =
        (!cs.manualTiltHold && cs.verticalSweep ? Math.sin(t * 1.4) * 0.2 : 0) +
        tiltSync.tiltOffset;
      const safePitch = Math.max(safeMinPitch, focalPitch + vertSweep);

      projGroup.rotation.set(-safePitch, focalYaw + panScan, 0);
      const rotStrength = Math.max(cs.beamTwist ? 0.65 : 0, cs.patternRotate ?? 0);
      const rotSpin = rotStrength * Math.PI * 2 + t * (0.4 + rotStrength * 1.8);
      const effScale = THREE.MathUtils.clamp(cs.beamZoom * cal.beamThickness, 0.35, 2.8);
      const isSingleBeam = grp.pattern === 'single_beam';
      cubeWire.visible = !isSingleBeam;
      octWire.visible = !isSingleBeam;
      cubeWire.rotation.set(rotSpin * 0.65, rotSpin, rotSpin * 0.35);
      cubeWire.scale.setScalar(effScale);
      octWire.rotation.set(-rotSpin, rotSpin * 0.55, -rotSpin * 0.75);
      octWire.scale.setScalar(0.92 * effScale);
      rays.scale.set(isSingleBeam ? 0.04 : 1, isSingleBeam ? 0.04 : 1, isSingleBeam ? 2.2 : 1);
      wireMat.color.copy(grp.primary);
      wireMat.opacity = Math.min(1, 0.88 * dim * overdrive);
      rayMat.color.copy(isSingleBeam ? grp.primary : grp.secondary);
      rayMat.opacity = isSingleBeam
        ? Math.min(1, 0.95 * dim * overdrive)
        : Math.min(0.6, (0.28 + cs.hazeDensity * 0.35) * dim * overdrive);
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
  return inst;
}

// 5. KVANT LogoLas 24 — Architectural Custom Text & Logo Projector
function buildKvantLogoLas(data: VoxelBlock, glowTex: THREE.Texture): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const cab = new THREE.Mesh(
    createBeveledChassisGeometry(0.5, 0.3, 0.56, 0.015),
    SHARED_POWDER_COAT_MAT
  );
  cab.position.set(0, 0.22, 0);
  attachLaserChassisHardware(root, 0.5, 0.3, 0.56, 0.22, disposables);
  const hood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.16, 0.2, 16),
    SHARED_BRUSHED_ALU_MAT
  );
  hood.rotation.x = Math.PI / 2;
  hood.position.set(0, 0.24, 0.32);
  const apGlass = new THREE.Mesh(new THREE.CircleGeometry(0.125, 16), SHARED_DICHROIC_GLASS_MAT);
  apGlass.position.set(0, 0.24, 0.422);
  const flareMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x00f0ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flareSprite = new THREE.Sprite(flareMat);
  flareSprite.position.set(0, 0.24, 0.44);
  flareSprite.scale.setScalar(0.48);
  flareSprite.visible = false;
  flareSprite.userData.excludeFromBounds = true;
  root.add(cab, hood, apGlass, flareSprite);

  let logoTex: THREE.Texture;
  let cachedText = 'BEYOND3D';
  let redrawText: (txt: string) => void;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const canvasTex = new THREE.CanvasTexture(canvas);
    canvasTex.colorSpace = THREE.SRGBColorSpace;
    logoTex = canvasTex;
    cachedText = '';
    redrawText = (txt: string) => {
      cachedText = txt;
      ctx.clearRect(0, 0, 512, 128);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(9, 11, 494, 106);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 59px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((txt || 'BEYOND3D').slice(0, 14), 256, 65);
      canvasTex.needsUpdate = true;
    };
    redrawText('BEYOND3D');
  } else {
    logoTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    logoTex.needsUpdate = true;
    redrawText = (txt: string) => {
      cachedText = txt;
    };
  }

  const projGroup = new THREE.Group();
  projGroup.position.set(0, 0.24, 0.38);
  projGroup.visible = false;
  projGroup.userData.excludeFromBounds = true;
  root.add(projGroup);

  const logoMat = new THREE.MeshBasicMaterial({
    map: logoTex,
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const logoPlane = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.7), logoMat);
  logoPlane.position.set(0, 0, 10.5);
  logoPlane.frustumCulled = false;

  const coneGeo = new THREE.BufferGeometry();
  coneGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        0, 0, 0, -3.4, 0.85, 10.5,
        0, 0, 0, 3.4, 0.85, 10.5,
        0, 0, 0, -3.4, -0.85, 10.5,
        0, 0, 0, 3.4, -0.85, 10.5,
      ]),
      3
    )
  );
  const coneMat = new THREE.LineBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
  });
  const coneLines = new THREE.LineSegments(coneGeo, coneMat);
  coneLines.frustumCulled = false;
  projGroup.add(logoPlane, coneLines);

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.25, 0.07, -0.28),
    new THREE.Vector3(0.25, 0.38, 0.42)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachBoxHitbox(root, data.id);
  disposables.push(
    cab.geometry,
    hood.geometry,
    apGlass.geometry,
    flareMat,
    logoTex,
    logoMat,
    logoPlane.geometry,
    coneGeo,
    coneMat,
    hitMat,
    wireMat
  );

  const tiltCtrl = createTiltBeatController();

  const inst: VoxelBlockInstance = {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 1,
    boxH: 1,
    boxD: 1,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, delta, cs, audio, gp, gs, idx) {
      const grp = resolveLaserGroupParams('kvant_logolas', inst.data, time, cs, audio, gp, gs);
      const { cal } = grp;
      const activePower = cs.masterPower && !cs.momentaryBlackoutHold;
      if (!activePower || !grp.enabled || grp.pattern === 'blackout' || cs.masterDimmer <= 0.01) {
        projGroup.visible = false;
        flareSprite.visible = false;
        return;
      }
      projGroup.visible = true;
      const desired = cs.logoLasText || 'BEYOND3D';
      if (desired !== cachedText) redrawText(desired);

      const tiltSync = tiltCtrl.update(time, delta, idx, cs, audio);
      const wallNow = performance.now() * 0.001;
      const strobeGate = cs.manualStrobeHold ? (Math.sin(wallNow * 44) > 0 ? 1 : 0.04) : 1;
      const chopGate = cs.chopShutter ? (Math.sin(time * 24) > -0.1 ? 1 : 0.08) : 1;
      const overdrive = (cs.laserOverdriveHold ? 1.5 : 1.0) * tiltSync.intensityMult * tiltSync.strobeAccent;
      const dim = cs.masterDimmer * strobeGate * chopGate;
      flareSprite.visible = dim > 0.04;
      flareMat.color.copy(grp.primary);
      flareMat.opacity = Math.min(0.65, dim * overdrive * 0.42);

      const { focalYaw, focalPitch, safeMinPitch } = computeManualFocusAngles(
        inst.data,
        0.24,
        0.38,
        cs,
        cal
      );
      const panScan =
        (cs.horizontalPanScan ? Math.sin(time * 0.9) * 0.16 : 0) * cal.scanSafetyMaxPan;
      const vertSweep =
        (!cs.manualTiltHold && cs.verticalSweep ? Math.sin(time * 1.2) * 0.14 : 0) +
        tiltSync.tiltOffset * 0.75;
      const safePitch = Math.max(safeMinPitch, focalPitch + vertSweep);
      projGroup.rotation.set(-safePitch, focalYaw + panScan, 0);
      const logoScale = THREE.MathUtils.clamp(cs.beamZoom * cal.beamThickness, 0.35, 2.8);
      logoPlane.scale.set(logoScale, logoScale, 1);
      const rotStrength = Math.max(cs.beamTwist ? 0.65 : 0, cs.patternRotate ?? 0);
      const flipCompensation = Math.abs(inst.data.rotZ ?? 0) > Math.PI * 0.6 ? Math.PI : 0;
      logoPlane.rotation.z =
        flipCompensation +
        (rotStrength > 0.005 ? Math.sin(rotStrength * Math.PI * 2 + time * 1.4) * 0.25 : 0);
      logoMat.color.copy(grp.primary).multiplyScalar(1.3 * dim * overdrive);
      logoMat.opacity = Math.min(1, 0.9 * dim * overdrive);
      coneMat.color.copy(grp.secondary);
      coneMat.opacity = Math.min(0.55, (0.24 + cs.hazeDensity * 0.28) * dim * overdrive);
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
  return inst;
}

// 8. Laserworld BeamBar 10R-638 — 10 apertures rendered in 1 InstancedMesh draw call
function buildBeamBar10R(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const bar = new THREE.Mesh(
    createBeveledChassisGeometry(0.98, 0.16, 0.24, 0.012),
    SHARED_ANODIZED_BLACK_MAT
  );
  bar.position.set(0, 0.2, 0);
  attachRiggingClamps(root, [-0.36, 0.36], 0.285, 0, disposables, false);
  const heatBar = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.11, 0.03), SHARED_HEATSINK_MAT);
  heatBar.position.set(0, 0.2, -0.13);
  attachRearNeutrikPanel(root, 0.42, 0.2, -0.125, disposables, 0.8);
  const hazardStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.036), SHARED_LASER_HAZARD_MAT);
  hazardStrip.position.set(-0.45, 0.245, 0.122);
  root.add(bar, heatBar, hazardStrip);
  disposables.push(heatBar.geometry, hazardStrip.geometry);

  const EMITTER_COUNT = 10;
  const lensGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.04, 10);
  lensGeo.rotateX(Math.PI / 2);
  const lensInst = new THREE.InstancedMesh(lensGeo, SHARED_BRUSHED_ALU_MAT, EMITTER_COUNT);
  for (let i = 0; i < EMITTER_COUNT; i++) {
    const xOff = -0.42 + (i / 9) * 0.84;
    _beamMat4.makeTranslation(xOff, 0.2, 0.12);
    lensInst.setMatrixAt(i, _beamMat4);
  }
  lensInst.instanceMatrix.needsUpdate = true;
  root.add(lensInst);

  const arrGroup = new THREE.Group();
  arrGroup.position.set(0, 0.2, 0.13);
  arrGroup.visible = false;
  arrGroup.userData.excludeFromBounds = true;
  root.add(arrGroup);

  const rayGeo = new THREE.CylinderGeometry(0.012, 0.026, 1, 6, 1, true);
  rayGeo.translate(0, 0.5, 0);
  const colorArray = new Float32Array(EMITTER_COUNT * 3);
  const intensityArray = new Float32Array(EMITTER_COUNT);
  const colorAttr = new THREE.InstancedBufferAttribute(colorArray, 3);
  const intensityAttr = new THREE.InstancedBufferAttribute(intensityArray, 1);
  colorAttr.setUsage(THREE.DynamicDrawUsage);
  intensityAttr.setUsage(THREE.DynamicDrawUsage);
  rayGeo.setAttribute('aBeamColor', colorAttr);
  rayGeo.setAttribute('aBeamIntensity', intensityAttr);

  const beamMat = createInstancedLaserBeamMaterial();
  const beamInst = new THREE.InstancedMesh(rayGeo, beamMat, EMITTER_COUNT);
  beamInst.frustumCulled = false;
  arrGroup.add(beamInst);

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.49, 0.12, -0.12),
    new THREE.Vector3(0.49, 0.28, 0.14)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachBoxHitbox(root, data.id);
  disposables.push(bar.geometry, lensGeo, rayGeo, beamMat, hitMat, wireMat);

  const tiltCtrl = createTiltBeatController();

  const inst: VoxelBlockInstance = {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 1,
    boxH: 1,
    boxD: 1,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, delta, cs, audio, gp, gs, idx) {
      const grp = resolveLaserGroupParams('beambar_10r', inst.data, time, cs, audio, gp, gs, '#ff1428');
      const { cal } = grp;
      const activePower = cs.masterPower && !cs.momentaryBlackoutHold;
      if (!activePower || !grp.enabled || grp.pattern === 'blackout' || cs.masterDimmer <= 0.01) {
        arrGroup.visible = false;
        return;
      }
      arrGroup.visible = true;
      const tiltSync = tiltCtrl.update(time, delta, idx, cs, audio);
      const wallNow = performance.now() * 0.001;
      const strobeGate = cs.manualStrobeHold ? (Math.sin(wallNow * 44) > 0 ? 1 : 0.04) : 1;
      const overdrive = (cs.laserOverdriveHold ? 1.55 : 1.0) * tiltSync.intensityMult * tiltSync.strobeAccent;
      const dim = cs.masterDimmer * strobeGate;
      const t = time + idx * 0.3;

      beamMat.uniforms.uHaze.value = cs.hazeDensity;
      beamMat.uniforms.uOverdrive.value = cs.laserOverdriveHold ? 1 : 0;

      const { focalYaw, focalPitch, safeMinPitch } = computeManualFocusAngles(
        inst.data,
        0.2,
        0.13,
        cs,
        cal
      );
      const yaw =
        focalYaw * 0.72 +
        (cs.horizontalPanScan ? Math.sin(t * 1.15) * 0.24 : 0) * cal.scanSafetyMaxPan;
      const basePitch =
        focalPitch +
        (!cs.manualTiltHold && cs.verticalSweep ? Math.sin(t * 1.65) * 0.22 : 0) +
        tiltSync.tiltOffset;

      const isSingleBeam = grp.pattern === 'single_beam';
      const len = isSingleBeam ? 26.0 : 18.0;
      const spreadMul = 0.25 + (cs.beamSpread ?? 0.5) * 1.5;
      const rotStrength = Math.max(cs.beamTwist ? 0.65 : 0, cs.patternRotate ?? 0);
      const beamScale =
        THREE.MathUtils.clamp(cs.beamZoom * cal.beamThickness, 0.35, 3.0) *
        (isSingleBeam ? 0.62 : 1.0);
      _beamScale.set(beamScale, len, beamScale);

      const doOcclude = isLaserOcclusionFrameActive();
      if (doOcclude) arrGroup.updateMatrixWorld(true);

      for (let i = 0; i < EMITTER_COUNT; i++) {
        const xOff = -0.42 + (i / 9) * 0.84;
        const chopOff =
          cs.chopShutter && Math.floor(t * 10 + i) % 3 === 0 ? 0.08 : 1.0;
        const twistOff =
          isSingleBeam
            ? 0
            : rotStrength > 0.005
            ? Math.sin(rotStrength * Math.PI * 2 + t * (1.2 + rotStrength * 2.0) + (i / 9) * Math.PI * 2) *
              0.16
            : 0;
        const spreadDelta =
          isSingleBeam || grp.pattern === 'parallel_curtain' || grp.pattern === 'sky_pillars'
            ? 0
            : grp.pattern === 'x_beams'
            ? (i < 5 ? 0.22 : -0.22) * ((i % 5) / 4 - 0.5) * spreadMul
            : (i / 9 - 0.5) * (cs.prismGobo ? 0.38 : 0.22) * spreadMul;
        const spreadYaw = yaw + spreadDelta * cal.scanSafetyMaxPan;
        const pitch = Math.max(
          safeMinPitch,
          grp.pattern === 'sky_pillars' ? Math.max(0.65, basePitch) : basePitch + twistOff
        );

        _dir
          .set(
            Math.sin(spreadYaw) * Math.cos(pitch),
            Math.sin(pitch),
            Math.cos(spreadYaw) * Math.cos(pitch)
          )
          .normalize();

        const dualSplit = cs.laserDualSplit ?? cs.dualColorSplit;
        const col = grp.isRainbow
          ? _tmpCol.setHSL((((time * 0.16 * cs.rainbowSpeed + i / 10) % 1) + 1) % 1, 1, 0.56)
          : i % 2 === 1 && dualSplit
          ? grp.secondary
          : grp.primary;
        const rayInt = dim * chopOff * overdrive * (isSingleBeam ? 1.55 : 1.1);
        const clippedLen = doOcclude
          ? clipLocalLaserRay(
              arrGroup.matrixWorld,
              xOff,
              0,
              0,
              _dir.x,
              _dir.y,
              _dir.z,
              len,
              inst.data.id,
              col.r,
              col.g,
              col.b,
              rayInt,
              0.3
            )
          : len;

        _quat.setFromUnitVectors(_up, _dir);
        _beamPos.set(xOff, 0, 0);
        _beamScale.set(beamScale, clippedLen, beamScale);
        _beamMat4.compose(_beamPos, _quat, _beamScale);
        beamInst.setMatrixAt(i, _beamMat4);

        colorArray[i * 3] = col.r;
        colorArray[i * 3 + 1] = col.g;
        colorArray[i * 3 + 2] = col.b;
        intensityArray[i] = rayInt;
      }
      beamInst.instanceMatrix.needsUpdate = true;
      colorAttr.needsUpdate = true;
      intensityAttr.needsUpdate = true;
    },
    dispose() {
      lensInst.dispose();
      beamInst.dispose();
      for (const d of disposables) d.dispose();
    },
  };
  return inst;
}

// Multi-beam Pro Laser Builder rendered via 1 InstancedMesh per projector unit
function buildMultiBeamProLaser(
  data: VoxelBlock,
  modelId: ProLaserModelId,
  glowTex: THREE.Texture
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const spec = LASER_HARDWARE_SPECS[modelId] ?? DEFAULT_LASER_SPEC;
  const disposables: Array<{ dispose: () => void }> = [];

  const isMini = spec.chW < 0.38;
  const isDual = modelId === 'scorpion_dual';
  const { chW, chH, chD } = spec;

  const chassis = new THREE.Mesh(
    createBeveledChassisGeometry(chW, chH, chD, 0.014),
    SHARED_POWDER_COAT_MAT
  );
  chassis.position.set(0, 0.22, 0);
  root.add(chassis);
  attachLaserChassisHardware(root, chW, chH, chD, 0.22, disposables);

  const trimMat = new THREE.MeshStandardMaterial({
    color: spec.trimColor,
    metalness: 0.45,
    roughness: 0.35,
  });
  const trim = new THREE.Mesh(
    createBeveledChassisGeometry(chW + 0.02, 0.036, chD * 0.8, 0.008),
    trimMat
  );
  trim.position.set(0, 0.22 + chH / 2 + 0.018, 0);
  const apertureMat = new THREE.MeshBasicMaterial({ color: 0x05070a, toneMapped: false });
  const apRadius = isMini ? 0.04 : 0.055;
  const apertureGeo = new THREE.CircleGeometry(apRadius, 12);
  const apBezelGeo = new THREE.TorusGeometry(apRadius + 0.01, 0.008, 8, 16);
  const apGlassGeo = new THREE.CircleGeometry(apRadius + 0.005, 14);
  const flareMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x00f0ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flareSprites: THREE.Sprite[] = [];
  const apOffsets = isDual ? [-0.18, 0.18] : [0];
  for (const ax of apOffsets) {
    const lA = new THREE.Mesh(apertureGeo, apertureMat);
    lA.position.set(ax, 0.22, chD / 2 + 0.008);
    const bezel = new THREE.Mesh(apBezelGeo, SHARED_BRUSHED_ALU_MAT);
    bezel.position.set(ax, 0.22, chD / 2 + 0.009);
    const glass = new THREE.Mesh(apGlassGeo, SHARED_DICHROIC_GLASS_MAT);
    glass.position.set(ax, 0.22, chD / 2 + 0.012);
    const sp = new THREE.Sprite(flareMat);
    sp.position.set(ax, 0.22, chD / 2 + 0.032);
    sp.scale.setScalar(isMini ? 0.34 : 0.52);
    sp.visible = false;
    sp.userData.excludeFromBounds = true;
    flareSprites.push(sp);
    root.add(lA, bezel, glass, sp);
  }
  root.add(trim);
  disposables.push(
    chassis.geometry,
    trim.geometry,
    trimMat,
    apertureGeo,
    apBezelGeo,
    apGlassGeo,
    apertureMat,
    flareMat
  );

  const BEAM_COUNT = spec.beamCount;
  const beamLength = spec.beamLength;
  const beamTipRadius = spec.beamTipRadius;

  const arrGroup = new THREE.Group();
  arrGroup.position.set(0, 0.22, chD / 2 + 0.01);
  arrGroup.visible = false;
  arrGroup.userData.excludeFromBounds = true;
  root.add(arrGroup);

  const rayGeo = new THREE.CylinderGeometry(beamTipRadius * 0.55, beamTipRadius, 1, 6, 1, true);
  rayGeo.translate(0, 0.5, 0);
  const colorArray = new Float32Array(BEAM_COUNT * 3);
  const intensityArray = new Float32Array(BEAM_COUNT);
  const colorAttr = new THREE.InstancedBufferAttribute(colorArray, 3);
  const intensityAttr = new THREE.InstancedBufferAttribute(intensityArray, 1);
  colorAttr.setUsage(THREE.DynamicDrawUsage);
  intensityAttr.setUsage(THREE.DynamicDrawUsage);
  rayGeo.setAttribute('aBeamColor', colorAttr);
  rayGeo.setAttribute('aBeamIntensity', intensityAttr);

  const beamMat = createInstancedLaserBeamMaterial();
  const beamInst = new THREE.InstancedMesh(rayGeo, beamMat, BEAM_COUNT);
  beamInst.frustumCulled = false;
  arrGroup.add(beamInst);
  disposables.push(rayGeo, beamMat);

  const sheetPositions = new Float32Array(BEAM_COUNT * 2 * 3);
  const sheetIndices: number[] = [];
  for (let i = 0; i < BEAM_COUNT - 1; i++) {
    const a = i * 2,
      b = a + 1,
      c = (i + 1) * 2,
      d = c + 1;
    sheetIndices.push(a, b, c, b, d, c);
  }
  const sheetGeo = new THREE.BufferGeometry();
  sheetGeo.setAttribute('position', new THREE.BufferAttribute(sheetPositions, 3));
  sheetGeo.setIndex(sheetIndices);
  const sheetMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sheetMesh = new THREE.Mesh(sheetGeo, sheetMat);
  sheetMesh.frustumCulled = false;
  arrGroup.add(sheetMesh);
  disposables.push(sheetGeo, sheetMat);

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-chW / 2 - 0.01, 0.08, -chD / 2),
    new THREE.Vector3(chW / 2 + 0.01, 0.22 + chH / 2 + 0.04, chD / 2 + 0.01)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachBoxHitbox(root, data.id);
  disposables.push(hitMat, wireMat);

  const tiltCtrl = createTiltBeatController();

  const inst: VoxelBlockInstance = {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 1,
    boxH: 1,
    boxD: 1,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, delta, cs, audio, gp, gs, idx) {
      const grp = resolveLaserGroupParams(modelId, inst.data, time, cs, audio, gp, gs);
      const { cal } = grp;
      const activePower = cs.masterPower && !cs.momentaryBlackoutHold;
      if (!activePower || !grp.enabled || grp.pattern === 'blackout' || cs.masterDimmer <= 0.01) {
        arrGroup.visible = false;
        for (let s = 0; s < flareSprites.length; s++) flareSprites[s].visible = false;
        apertureMat.color.setHex(0x05070a);
        return;
      }

      const tiltSync = tiltCtrl.update(time, delta, idx, cs, audio);
      const wallNow = performance.now() * 0.001;
      const strobeGate = cs.manualStrobeHold ? (Math.sin(wallNow * 44) > 0 ? 1 : 0.04) : 1;
      const overdrive =
        (cs.laserOverdriveHold ? 1.55 : 1.0) * tiltSync.intensityMult * tiltSync.strobeAccent;
      const t = time + idx * 0.45;
      const dim = cs.masterDimmer * strobeGate;

      apertureMat.color.copy(grp.primary).multiplyScalar(1.65 * dim * overdrive);
      flareMat.color.copy(grp.primary).lerp(_tmpCol.setHex(0xffffff), 0.35);
      flareMat.opacity = Math.min(0.75, dim * overdrive * 0.46);
      for (let s = 0; s < flareSprites.length; s++) {
        flareSprites[s].visible = dim > 0.04;
      }
      arrGroup.visible = true;

      beamMat.uniforms.uHaze.value = cs.hazeDensity;
      beamMat.uniforms.uOverdrive.value =
        cs.laserOverdriveHold || tiltSync.strobeAccent > 1.1 ? 1 : 0;

      const { focalYaw, focalPitch, safeMinPitch } = computeManualFocusAngles(
        inst.data,
        0.22,
        chD / 2 + 0.01,
        cs,
        cal
      );
      const effectiveFocalPitch = Math.max(
        safeMinPitch - 0.15,
        focalPitch + tiltSync.tiltOffset
      );

      const isSingleBeam = grp.pattern === 'single_beam';
      const showSheet =
        !isSingleBeam &&
        (Boolean(spec.wideSheet) ||
          grp.pattern === 'fan' ||
          grp.pattern === 'wave' ||
          grp.pattern === 'sine_wave_sheet' ||
          grp.pattern === 'liquid_sky' ||
          grp.pattern === 'horizon_sweep' ||
          grp.pattern === 'parallel_curtain');

      sheetMesh.visible = showSheet && !isDual && !cs.chopShutter;
      sheetMat.color.copy(grp.primary);
      sheetMat.opacity = Math.min(
        0.46,
        (spec.wideSheet ? 0.17 : 0.1) *
          (0.5 + cs.hazeDensity * 1.1) *
          dim *
          overdrive *
          Math.min(1.35, spec.intensityGain)
      );

      const posAttr = sheetGeo.getAttribute('position') as THREE.BufferAttribute;
      const widthScale =
        THREE.MathUtils.clamp(cs.beamZoom * cal.beamThickness, 0.35, 3.0) *
        (isSingleBeam ? 0.64 : 1.0);
      const effectiveLen = isSingleBeam ? Math.max(beamLength, 38) : beamLength;
      _beamScale.set(widthScale, effectiveLen, widthScale);
      const baseInt = dim * overdrive * spec.intensityGain * (isSingleBeam ? 2.15 : 1.0);
      const doOcclude = isLaserOcclusionFrameActive();
      if (doOcclude) arrGroup.updateMatrixWorld(true);

      for (let i = 0; i < BEAM_COUNT; i++) {
        const res = computePatternAngles(
          grp.pattern,
          i,
          BEAM_COUNT,
          t,
          focalYaw,
          effectiveFocalPitch,
          cs,
          cal
        );
        let { yaw, pitch, visible } = res;
        pitch = Math.max(safeMinPitch, pitch);

        if (isDual) {
          const isLeft = i < BEAM_COUNT / 2;
          const halfIdx = isLeft ? i : i - BEAM_COUNT / 2;
          if (isSingleBeam) {
            yaw =
              focalYaw +
              (cs.horizontalPanScan ? Math.sin(t * 1.3) * 0.24 : 0) * cal.scanSafetyMaxPan;
            pitch = Math.max(
              safeMinPitch,
              effectiveFocalPitch +
                (!cs.manualTiltHold && cs.verticalSweep ? Math.sin(t * 1.55) * 0.2 : 0)
            );
            visible = halfIdx === 0;
          } else {
            const subU = (halfIdx / Math.max(1, BEAM_COUNT / 2 - 1)) * 2 - 1;
            const crossSlope = isLeft ? 0.34 : -0.34;
            const dualSpan =
              (isLeft ? 0.16 : -0.16) +
              subU * 0.56 +
              (cs.horizontalPanScan ? Math.sin(t * 1.3) * 0.24 : 0);
            yaw = focalYaw + dualSpan * cal.scanSafetyMaxPan;
            pitch = Math.max(
              safeMinPitch,
              effectiveFocalPitch +
                subU * crossSlope +
                (!cs.manualTiltHold && cs.verticalSweep ? Math.sin(t * 1.55) * 0.2 : 0)
            );
          }
        } else if (!isSingleBeam) {
          yaw = focalYaw + (yaw - focalYaw) * spec.spreadMult;
        }

        if (!visible) {
          intensityArray[i] = 0;
          if (sheetMesh.visible) {
            posAttr.setXYZ(i * 2, 0, 0, 0);
            posAttr.setXYZ(i * 2 + 1, 0, 0, 0);
          }
          continue;
        }

        const chopMult =
          cs.chopShutter && Math.floor(t * 11 + i * 0.7) % 3 === 0 ? 0.06 : 1.0;

        _dir
          .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
          .normalize();
        const ox = isDual ? (i < BEAM_COUNT / 2 ? -0.18 : 0.18) : 0;

        if (grp.isRainbow || grp.pattern === 'prism_split' || grp.pattern === 'prism_starburst') {
          const hue =
            (((time * 0.16 * cs.rainbowSpeed +
              (i / BEAM_COUNT) * 0.55 +
              res.pOff +
              idx * 0.12) %
              1) +
              1) %
            1;
          _tmpCol.setHSL(hue, 1, 0.56);
        } else if (res.isSec || (isDual && i >= BEAM_COUNT / 2)) {
          _tmpCol.copy(grp.secondary);
        } else {
          _tmpCol.copy(grp.primary);
        }

        const rayInt = baseInt * chopMult;
        const clippedLen = doOcclude
          ? clipLocalLaserRay(
              arrGroup.matrixWorld,
              ox,
              0,
              0,
              _dir.x,
              _dir.y,
              _dir.z,
              effectiveLen,
              inst.data.id,
              _tmpCol.r,
              _tmpCol.g,
              _tmpCol.b,
              rayInt,
              isSingleBeam ? 0.56 : 0.34
            )
          : effectiveLen;

        _quat.setFromUnitVectors(_up, _dir);
        _beamPos.set(ox, 0, 0);
        _beamScale.set(widthScale, clippedLen, widthScale);
        _beamMat4.compose(_beamPos, _quat, _beamScale);
        beamInst.setMatrixAt(i, _beamMat4);

        colorArray[i * 3] = _tmpCol.r;
        colorArray[i * 3 + 1] = _tmpCol.g;
        colorArray[i * 3 + 2] = _tmpCol.b;
        intensityArray[i] = rayInt;

        if (sheetMesh.visible) {
          _pos.copy(_dir).multiplyScalar(clippedLen);
          posAttr.setXYZ(i * 2, 0, 0, 0);
          posAttr.setXYZ(i * 2 + 1, _pos.x, _pos.y, _pos.z);
        }
      }

      beamInst.instanceMatrix.needsUpdate = true;
      colorAttr.needsUpdate = true;
      intensityAttr.needsUpdate = true;
      if (sheetMesh.visible) posAttr.needsUpdate = true;
    },
    dispose() {
      beamInst.dispose();
      for (const d of disposables) d.dispose();
    },
  };
  return inst;
}

// 7. 360° Arena Laser Halo Chandelier Rig — Suspended circular LED halo + 16 perimeter pods + 64 360° crisscrossing beams & fan curtains
function buildCircularHalo360(data: VoxelBlock, glowTex: THREE.Texture): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const HALO_RADIUS = 1.68;
  const POD_COUNT = 16;
  const LAYERS = 4;
  const BEAM_COUNT = POD_COUNT * LAYERS; // 64 beams

  // Powder-coated cylindrical truss crown roof (y = 0.24..0.54)
  const drumShellGeo = new THREE.CylinderGeometry(HALO_RADIUS, HALO_RADIUS, 0.28, 36, 1, false);
  const drumShell = new THREE.Mesh(drumShellGeo, SHARED_POWDER_COAT_MAT);
  drumShell.position.set(0, 0.38, 0);

  const topCrownGeo = new THREE.TorusGeometry(HALO_RADIUS - 0.04, 0.048, 8, 36);
  const topCrown = new THREE.Mesh(topCrownGeo, SHARED_BRUSHED_ALU_MAT);
  topCrown.rotation.x = Math.PI / 2;
  topCrown.position.set(0, 0.53, 0);

  const centerHubGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.14, 16);
  const centerHub = new THREE.Mesh(centerHubGeo, SHARED_ANODIZED_BLACK_MAT);
  centerHub.position.set(0, 0.56, 0);

  const spokeGeo = new THREE.BoxGeometry(HALO_RADIUS * 1.94, 0.045, 0.055);
  const spokeA = new THREE.Mesh(spokeGeo, SHARED_BRUSHED_ALU_MAT);
  spokeA.position.set(0, 0.54, 0);
  const spokeB = new THREE.Mesh(spokeGeo, SHARED_BRUSHED_ALU_MAT);
  spokeB.position.set(0, 0.54, 0);
  spokeB.rotation.y = Math.PI / 2;

  // Frosted luminous 360° LED Halo Diffuser Belly (y = 0.05..0.24)
  const haloGlowMat = new THREE.MeshStandardMaterial({
    color: 0x203038,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.22,
    metalness: 0.04,
  });
  const lowerRingGeo = new THREE.CylinderGeometry(
    HALO_RADIUS + 0.02,
    HALO_RADIUS - 0.06,
    0.19,
    36,
    1,
    false
  );
  const lowerRing = new THREE.Mesh(lowerRingGeo, haloGlowMat);
  lowerRing.position.set(0, 0.15, 0);

  const bellyRimGeo = new THREE.TorusGeometry(HALO_RADIUS - 0.05, 0.055, 10, 36);
  const bellyRim = new THREE.Mesh(bellyRimGeo, haloGlowMat);
  bellyRim.rotation.x = Math.PI / 2;
  bellyRim.position.set(0, 0.055, 0);

  root.add(drumShell, topCrown, centerHub, spokeA, spokeB, lowerRing, bellyRim);

  // 16 Perimeter Laser Emitter Pods + Bezel Collars + Dichroic Windows + Lens Glow Dots
  const podHousingGeo = new THREE.BoxGeometry(0.18, 0.14, 0.22);
  const podLensGeo = new THREE.CircleGeometry(0.052, 12);
  const podBezelGeo = new THREE.TorusGeometry(0.056, 0.008, 6, 14);
  const podLensMat = new THREE.MeshBasicMaterial({ color: 0x091016, toneMapped: false });
  const podOrigins: Array<{ x: number; y: number; z: number; angle: number }> = [];
  const podFlames: THREE.Sprite[] = [];
  disposables.push(podBezelGeo);

  for (let p = 0; p < POD_COUNT; p++) {
    const angle = (p / POD_COUNT) * Math.PI * 2;
    const px = Math.sin(angle) * (HALO_RADIUS + 0.05);
    const pz = Math.cos(angle) * (HALO_RADIUS + 0.05);
    const py = 0.22;

    const podGrp = new THREE.Group();
    podGrp.position.set(px, py, pz);
    podGrp.rotation.y = angle;

    const podMesh = new THREE.Mesh(podHousingGeo, SHARED_ANODIZED_BLACK_MAT);
    const podBezel = new THREE.Mesh(podBezelGeo, SHARED_BRUSHED_ALU_MAT);
    podBezel.position.set(0, 0, 0.114);
    const lensMesh = new THREE.Mesh(podLensGeo, podLensMat);
    lensMesh.position.set(0, 0, 0.115);

    const spMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(spMat);
    sp.position.set(0, 0, 0.14);
    sp.scale.setScalar(0.46);
    sp.visible = false;
    sp.userData.excludeFromBounds = true;

    podGrp.add(podMesh, podBezel, lensMesh, sp);
    root.add(podGrp);

    podOrigins.push({
      x: Math.sin(angle) * (HALO_RADIUS + 0.15),
      y: py,
      z: Math.cos(angle) * (HALO_RADIUS + 0.15),
      angle,
    });
    podFlames.push(sp);
    disposables.push(spMat);
  }

  // Volumetric 360° Beams (64 instanced cylinders) + 32 Translucent Additive Triangular Fan Curtains
  const haloGroup = new THREE.Group();
  haloGroup.userData.excludeFromBounds = true;
  root.add(haloGroup);

  const unitBeamGeo = new THREE.CylinderGeometry(0.032, 0.011, 1, 6, 1, true);
  unitBeamGeo.translate(0, 0.5, 0);
  const beamMat = createInstancedLaserBeamMaterial();
  const beamInst = new THREE.InstancedMesh(unitBeamGeo, beamMat, BEAM_COUNT);
  beamInst.frustumCulled = false;

  const colorArray = new Float32Array(BEAM_COUNT * 3);
  const intensityArray = new Float32Array(BEAM_COUNT);
  const colorAttr = new THREE.InstancedBufferAttribute(colorArray, 3);
  const intensityAttr = new THREE.InstancedBufferAttribute(intensityArray, 1);
  colorAttr.setUsage(THREE.DynamicDrawUsage);
  intensityAttr.setUsage(THREE.DynamicDrawUsage);
  unitBeamGeo.setAttribute('aBeamColor', colorAttr);
  unitBeamGeo.setAttribute('aBeamIntensity', intensityAttr);
  haloGroup.add(beamInst);

  // 32 Additive Triangular Fan Sheets (16 Radial + 16 Tangential Crisscrossing Curtains)
  const SHEET_TRIS = POD_COUNT * 2;
  const sheetGeo = new THREE.BufferGeometry();
  const sheetPos = new Float32Array(SHEET_TRIS * 3 * 3);
  const sheetCol = new Float32Array(SHEET_TRIS * 3 * 3);
  const sheetPosAttr = new THREE.BufferAttribute(sheetPos, 3);
  const sheetColAttr = new THREE.BufferAttribute(sheetCol, 3);
  sheetPosAttr.setUsage(THREE.DynamicDrawUsage);
  sheetColAttr.setUsage(THREE.DynamicDrawUsage);
  sheetGeo.setAttribute('position', sheetPosAttr);
  sheetGeo.setAttribute('color', sheetColAttr);
  const sheetMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sheetMesh = new THREE.Mesh(sheetGeo, sheetMat);
  sheetMesh.frustumCulled = false;
  haloGroup.add(sheetMesh);

  const beamTips = new Float32Array(BEAM_COUNT * 3);
  const beamCols = new Float32Array(BEAM_COUNT * 3);

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-HALO_RADIUS - 0.18, 0, -HALO_RADIUS - 0.18),
    new THREE.Vector3(HALO_RADIUS + 0.18, 0.65, HALO_RADIUS + 0.18)
  );

  // Custom wider hitbox covering the 3.4m circular halo chandelier
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitBox = new THREE.Mesh(SHARED_UNIT_BOX_GEO, hitMat);
  hitBox.scale.set(3.6, 0.72, 3.6);
  hitBox.position.set(0, 0.34, 0);
  hitBox.userData.blockId = data.id;
  hitBox.userData.isCollider = true;
  hitBox.userData.excludeFromBounds = true;
  root.add(hitBox);

  const wireMat = new THREE.LineBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.95,
  });
  const highlightWire = new THREE.LineSegments(SHARED_UNIT_WIRE_GEO, wireMat);
  highlightWire.scale.set(3.68, 0.76, 3.68);
  highlightWire.position.set(0, 0.34, 0);
  highlightWire.visible = false;
  highlightWire.userData.excludeFromBounds = true;
  root.add(highlightWire);

  disposables.push(
    drumShellGeo,
    topCrownGeo,
    centerHubGeo,
    spokeGeo,
    haloGlowMat,
    lowerRingGeo,
    bellyRimGeo,
    podHousingGeo,
    podLensGeo,
    podLensMat,
    unitBeamGeo,
    beamMat,
    sheetGeo,
    sheetMat,
    hitMat,
    wireMat
  );

  const tiltCtrl = createTiltBeatController();

  const inst: VoxelBlockInstance = {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 3.6,
    boxH: 0.72,
    boxD: 3.6,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, delta, cs, audio, gp, gs, idx) {
      const grp = resolveLaserGroupParams(
        'circular_halo_360',
        inst.data,
        time,
        cs,
        audio,
        gp,
        gs
      );
      const { cal } = grp;
      const activePower = cs.masterPower && !cs.momentaryBlackoutHold;
      if (!activePower || !grp.enabled || grp.pattern === 'blackout' || cs.masterDimmer <= 0.01) {
        haloGroup.visible = false;
        haloGlowMat.color.setHex(0x203038);
        haloGlowMat.emissive.setHex(0x000000);
        haloGlowMat.emissiveIntensity = 0;
        podLensMat.color.setHex(0x091016);
        for (const sp of podFlames) sp.visible = false;
        return;
      }

      const tiltSync = tiltCtrl.update(time, delta, idx, cs, audio);
      const wallNow = performance.now() * 0.001;
      const strobeGate = cs.manualStrobeHold ? (Math.sin(wallNow * 44 + idx) > 0 ? 1 : 0.04) : 1;
      const overdrive =
        (cs.laserOverdriveHold ? 1.52 : 1.0) * tiltSync.intensityMult * tiltSync.strobeAccent;
      const dim = cs.masterDimmer * strobeGate;

      const t = time + idx * 0.5;
      const pulseGain = (1.0 + audio.bass * 0.8 + audio.beatPulse * 0.55) * overdrive;
      beamMat.uniforms.uHaze.value = cs.hazeDensity;
      beamMat.uniforms.uOverdrive.value =
        cs.laserOverdriveHold || tiltSync.strobeAccent > 1.1 ? 1 : 0;

      // Bright glowing 360° frosted LED ring diffuser matching photo 3
      _tmpCol.setRGB(0.88, 0.98, 1.0).lerp(grp.primary, 0.25);
      haloGlowMat.color.copy(_tmpCol);
      haloGlowMat.emissive.copy(_tmpCol);
      haloGlowMat.emissiveIntensity = Math.min(3.4, (1.85 + audio.bass * 0.75) * dim * overdrive);

      podLensMat.color.copy(grp.primary).multiplyScalar(1.4 * dim * overdrive);
      for (let p = 0; p < podFlames.length; p++) {
        const sp = podFlames[p];
        const sm = sp.material as THREE.SpriteMaterial;
        sp.visible = dim > 0.04;
        sm.color.copy(p % 2 === 0 ? grp.primary : grp.secondary);
        sm.opacity = Math.min(0.68, 0.4 * dim * overdrive);
      }

      haloGroup.visible = true;

      // Determine world elevation for audience safety floor clamp
      const emitterWorldY = inst.data.gy + 0.22;
      const safeMinPitch = computeSafeLaserMinPitch(
        emitterWorldY,
        cs.laserSafetyEnabled,
        cs.laserSafetyHeight,
        14.0
      );

      const effZoom = THREE.MathUtils.clamp(cs.beamZoom * cal.beamThickness, 0.4, 2.8);
      const spreadMul = 0.35 + (cs.beamSpread ?? 0.5) * 1.25;
      const rotVal = cs.patternRotate ?? 0;
      const rotStrength = Math.max(cs.beamTwist ? 0.65 : 0, rotVal);
      const spinOffset =
        rotStrength > 0.005 ? rotStrength * Math.PI * 2 + t * rotStrength * 1.45 : t * 0.16;

      const isSingleBeam = grp.pattern === 'single_beam';
      const isSuspendedHigh = emitterWorldY > 2.6;
      const defaultPitchTilt =
        (isSuspendedHigh ? -0.22 : 0.12) +
        cal.tiltOffset * 0.48 +
        tiltSync.tiltOffset * 0.55 +
        (cs.verticalSweep && !cs.manualTiltHold ? Math.sin(t * 1.4) * 0.18 : 0);

      const effectiveLen = isSingleBeam ? 32 : 28;
      const tipR = 1.22 * effZoom;
      _beamScale.set(tipR, effectiveLen, tipR);

      const hazeGain = 0.75 + cs.hazeDensity * 0.95;
      const baseInt = Math.min(2.7, 1.48 * dim * hazeGain * pulseGain);

      sheetMesh.visible = !isSingleBeam && !cs.chopShutter && dim > 0.05;
      sheetMat.opacity = Math.min(0.28, (0.14 + cs.hazeDensity * 0.14) * dim * overdrive);

      const doOcclude = isLaserOcclusionFrameActive();
      if (doOcclude) haloGroup.updateMatrixWorld(true);

      for (let i = 0; i < BEAM_COUNT; i++) {
        const podIdx = i % POD_COUNT;
        const layerIdx = Math.floor(i / POD_COUNT); // 0, 1, 2, 3
        const pod = podOrigins[podIdx];

        let yaw = pod.angle;
        let pitch = defaultPitchTilt;
        let visible = true;
        let isSec = layerIdx === 1 || layerIdx === 2;

        if (isSingleBeam) {
          visible = layerIdx === 0;
          yaw = pod.angle + spinOffset * 0.3;
          pitch = Math.max(safeMinPitch, defaultPitchTilt);
        } else if (layerIdx === 0 || layerIdx === 3) {
          // Radial Fan Pair (Layer 0 = left leg, Layer 3 = right leg) forming radial laser fan blades
          const fanSwing = Math.sin(t * 1.15 + podIdx * 0.78) * 0.2 * spreadMul;
          const legSep = (layerIdx === 0 ? -0.17 : 0.17) * spreadMul;
          yaw = pod.angle + fanSwing + legSep + cal.panOffset * 0.65;
          pitch =
            defaultPitchTilt +
            (layerIdx === 3 ? -0.09 : 0.04) +
            Math.cos(t * 1.4 + podIdx * 0.5) * 0.1 * spreadMul;
          isSec = false;
        } else {
          // Tangential Crisscrossing Fan Pair (Layer 1 & Layer 2) creating dense Photo 3 laser web
          const tangentDir = podIdx % 2 === 0 ? 1 : -1;
          const baseWeb = tangentDir * (0.64 + Math.sin(t * 0.8 + podIdx) * 0.18) * spreadMul;
          const bladeSep = tangentDir * (layerIdx === 1 ? 0 : 0.26 * spreadMul);
          yaw = pod.angle + baseWeb + bladeSep + spinOffset * tangentDir * 0.42 + cal.panOffset * 0.65;
          pitch =
            defaultPitchTilt * 0.68 +
            (layerIdx === 2 ? -0.11 : 0.07) +
            (podIdx % 3 === 0 ? 0.08 : -0.06);
          isSec = true;
        }

        if (grp.pattern === 'tunnel' || grp.pattern === 'cone') {
          yaw = pod.angle + spinOffset + (layerIdx - 1.5) * 0.14;
          pitch = defaultPitchTilt + Math.sin(t * 1.6 + layerIdx) * 0.15;
        } else if (grp.pattern === 'horizon_sweep' || grp.pattern === 'liquid_sky') {
          pitch = isSuspendedHigh ? -0.05 + Math.sin(t * 1.3 + pod.angle) * 0.08 : 0.08;
        } else if (grp.pattern === 'sky_pillars') {
          pitch = Math.max(0.42, 0.75 + Math.sin(t + podIdx) * 0.16);
        }

        pitch = Math.max(cal.scanSafetyMinTilt, safeMinPitch, pitch);

        if (!visible) {
          intensityArray[i] = 0;
          beamTips[i * 3] = pod.x;
          beamTips[i * 3 + 1] = pod.y;
          beamTips[i * 3 + 2] = pod.z;
          continue;
        }

        const chopMult =
          cs.chopShutter && Math.floor(t * 11 + i * 0.6) % 3 === 0 ? 0.06 : 1.0;

        _dir
          .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
          .normalize();

        if (grp.isRainbow || grp.pattern === 'prism_split' || grp.pattern === 'prism_starburst') {
          const hue = (((time * 0.18 * cs.rainbowSpeed + i / BEAM_COUNT + idx * 0.1) % 1) + 1) % 1;
          _tmpCol.setHSL(hue, 1, 0.56);
        } else if (isSec) {
          _tmpCol.copy(grp.secondary);
        } else {
          _tmpCol.copy(grp.primary);
        }

        const rayInt = baseInt * chopMult;
        const clippedLen = doOcclude
          ? clipLocalLaserRay(
              haloGroup.matrixWorld,
              pod.x,
              pod.y,
              pod.z,
              _dir.x,
              _dir.y,
              _dir.z,
              effectiveLen,
              inst.data.id,
              _tmpCol.r,
              _tmpCol.g,
              _tmpCol.b,
              rayInt,
              0.38
            )
          : effectiveLen;

        _quat.setFromUnitVectors(_up, _dir);
        _beamPos.set(pod.x, pod.y, pod.z);
        _beamScale.set(tipR, clippedLen, tipR);
        _beamMat4.compose(_beamPos, _quat, _beamScale);
        beamInst.setMatrixAt(i, _beamMat4);

        colorArray[i * 3] = _tmpCol.r;
        colorArray[i * 3 + 1] = _tmpCol.g;
        colorArray[i * 3 + 2] = _tmpCol.b;
        beamCols[i * 3] = _tmpCol.r;
        beamCols[i * 3 + 1] = _tmpCol.g;
        beamCols[i * 3 + 2] = _tmpCol.b;
        intensityArray[i] = rayInt;

        _pos.copy(_dir).multiplyScalar(clippedLen).add(_beamPos);
        beamTips[i * 3] = _pos.x;
        beamTips[i * 3 + 1] = _pos.y;
        beamTips[i * 3 + 2] = _pos.z;
      }

      if (sheetMesh.visible) {
        for (let p = 0; p < POD_COUNT; p++) {
          const pod = podOrigins[p];
          const b0 = p; // Layer 0
          const b3 = p + POD_COUNT * 3; // Layer 3
          const b1 = p + POD_COUNT; // Layer 1
          const b2 = p + POD_COUNT * 2; // Layer 2

          // Triangle 0: Radial Fan Blade (b0 -> b3)
          const t0 = p * 6;
          sheetPosAttr.setXYZ(t0, pod.x, pod.y, pod.z);
          sheetPosAttr.setXYZ(t0 + 1, beamTips[b0 * 3], beamTips[b0 * 3 + 1], beamTips[b0 * 3 + 2]);
          sheetPosAttr.setXYZ(t0 + 2, beamTips[b3 * 3], beamTips[b3 * 3 + 1], beamTips[b3 * 3 + 2]);
          const r0 = beamCols[b0 * 3];
          const g0 = beamCols[b0 * 3 + 1];
          const bl0 = beamCols[b0 * 3 + 2];
          sheetColAttr.setXYZ(t0, r0, g0, bl0);
          sheetColAttr.setXYZ(t0 + 1, r0, g0, bl0);
          sheetColAttr.setXYZ(t0 + 2, r0, g0, bl0);

          // Triangle 1: Tangential Crisscrossing Blade (b1 -> b2)
          const t1 = t0 + 3;
          sheetPosAttr.setXYZ(t1, pod.x, pod.y, pod.z);
          sheetPosAttr.setXYZ(t1 + 1, beamTips[b1 * 3], beamTips[b1 * 3 + 1], beamTips[b1 * 3 + 2]);
          sheetPosAttr.setXYZ(t1 + 2, beamTips[b2 * 3], beamTips[b2 * 3 + 1], beamTips[b2 * 3 + 2]);
          const r1 = beamCols[b1 * 3];
          const g1 = beamCols[b1 * 3 + 1];
          const bl1 = beamCols[b1 * 3 + 2];
          sheetColAttr.setXYZ(t1, r1, g1, bl1);
          sheetColAttr.setXYZ(t1 + 1, r1, g1, bl1);
          sheetColAttr.setXYZ(t1 + 2, r1, g1, bl1);
        }
        sheetPosAttr.needsUpdate = true;
        sheetColAttr.needsUpdate = true;
      }

      beamInst.instanceMatrix.needsUpdate = true;
      colorAttr.needsUpdate = true;
      intensityAttr.needsUpdate = true;
    },
    dispose() {
      beamInst.dispose();
      for (const d of disposables) d.dispose();
    },
  };
  return inst;
}

export function createProLaserInstance(
  modelId: ProLaserModelId,
  data: VoxelBlock,
  glowTexture: THREE.Texture
): VoxelBlockInstance {
  switch (modelId) {
    case 'ivl_photon':
      return buildIvlPhoton(data, glowTexture);
    case 'kvant_architect':
    case 'kvant_architect_100':
      return buildKvantArchitect(data, glowTexture, modelId);
    case 'tarm_20':
    case 'las_blitz':
      return buildTarm20(data, glowTexture, modelId);
    case 'kvant_logolas':
      return buildKvantLogoLas(data, glowTexture);
    case 'beambar_10r':
      return buildBeamBar10R(data);
    case 'circular_halo_360':
      return buildCircularHalo360(data, glowTexture);
    default:
      if (isBonusLaserModel(modelId)) {
        return buildBonusProModelInstance(modelId, data, glowTexture);
      }
      if (isCustomExpandedLaser(modelId)) {
        return buildExpandedLaserInstance(modelId, data, glowTexture);
      }
      return buildMultiBeamProLaser(data, modelId, glowTexture);
  }
}
