import * as THREE from 'three';
import {
  COLOR_PALETTES,
  type AudioMetrics,
  type ConsoleState,
  type ProLaserModelId,
  type VoxelBlock,
} from '../types/stage';
import { resolveEffectiveCalibration } from './calibration';
import type { VoxelBlockInstance } from './fixtureBuilders';
import { clipLocalLaserRay, isLaserOcclusionFrameActive } from './laserOcclusion';
import {
  attachHeatsinkFins,
  attachOpticalReflectorLens,
  attachRearNeutrikPanel,
  attachRiggingClamps,
  attachTouringSideHandles,
  createBeveledChassisGeometry,
  createSculptedYokeArmGeometry,
  SHARED_ANODIZED_BLACK_MAT,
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
} from './sharedMaterials';

export type CustomExpandedLaserId =
  | 'kvant_burstberry_8'
  | 'kvant_epic_270'
  | 'lw_beambar_12g'
  | 'ivl_dice'
  | 'ivl_carre'
  | 'ayrton_cobra_laser'
  | 'robe_pointe_laser'
  | 'laser_tri_prism_pod'
  | 'laser_arc_crown';

const CUSTOM_EXPANDED_LASER_SET = new Set<string>([
  'kvant_burstberry_8',
  'kvant_epic_270',
  'lw_beambar_12g',
  'ivl_dice',
  'ivl_carre',
  'ayrton_cobra_laser',
  'robe_pointe_laser',
  'laser_tri_prism_pod',
  'laser_arc_crown',
]);

export function isCustomExpandedLaser(id: string): id is CustomExpandedLaserId {
  return CUSTOM_EXPANDED_LASER_SET.has(id);
}

export function getExpandedLaserDims(id: CustomExpandedLaserId): { w: number; h: number; d: number } {
  switch (id) {
    case 'kvant_burstberry_8':
      return { w: 0.78, h: 0.78, d: 0.78 };
    case 'kvant_epic_270':
      return { w: 0.88, h: 0.68, d: 0.68 };
    case 'lw_beambar_12g':
      return { w: 1.56, h: 0.24, d: 0.26 };
    case 'ivl_dice':
      return { w: 0.72, h: 0.72, d: 0.72 };
    case 'ivl_carre':
      return { w: 0.94, h: 0.94, d: 0.34 };
    case 'ayrton_cobra_laser':
      return { w: 0.62, h: 0.84, d: 0.56 };
    case 'robe_pointe_laser':
      return { w: 0.58, h: 0.78, d: 0.52 };
    case 'laser_tri_prism_pod':
      return { w: 0.92, h: 0.54, d: 0.84 };
    case 'laser_arc_crown':
      return { w: 1.85, h: 0.52, d: 0.42 };
  }
}

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _colA = new THREE.Color();
const _colB = new THREE.Color();
const _tmpCol = new THREE.Color();

function addPart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
  px = 0,
  py = 0,
  pz = 0,
  rx = 0,
  ry = 0,
  rz = 0
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(px, py, pz);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  disposables.push(geo);
  return m;
}

function isExpandedLaserGroupOn(modelId: ProLaserModelId, cs: ConsoleState): boolean {
  const g = cs.activeGroups;
  if (!g) return true;
  if (modelId === 'ivl_dice' || modelId === 'ivl_carre') return g.ivlCurtains;
  if (modelId === 'kvant_epic_270' || modelId === 'robe_pointe_laser') return g.skyLasers;
  if (modelId === 'lw_beambar_12g') return g.beamBars;
  return g.allLasers;
}

function resolveColors(
  modelId: ProLaserModelId,
  time: number,
  cs: ConsoleState,
  globalPrimary: THREE.Color,
  globalSecondary: THREE.Color
): { isRainbow: boolean } {
  const ov = cs.laserGroups?.[modelId];
  const dual = cs.laserDualSplit ?? cs.dualColorSplit;
  if (!ov || ov.colorPalette === 'inherit') {
    _colA.copy(globalPrimary);
    _colB.copy(globalSecondary);
    const isRb = cs.laserColorPalette === 'rainbow' || (!cs.laserColorPalette && cs.colorPalette === 'rainbow');
    return { isRainbow: isRb };
  }
  if (ov.colorPalette === 'rainbow') {
    const h = (time * 0.15 * cs.rainbowSpeed) % 1;
    _colA.setHSL(h, 1, 0.55);
    _colB.setHSL(dual ? (h + 0.45) % 1 : h, 1, 0.55);
    return { isRainbow: true };
  }
  if (ov.colorPalette === 'custom') {
    _colA.set(ov.customColor || '#00f0ff');
    _colB.set(dual ? cs.secondaryCustomColor || '#ff1ead' : ov.customColor || '#00f0ff');
    return { isRainbow: false };
  }
  const pal = COLOR_PALETTES[ov.colorPalette] ?? COLOR_PALETTES.cyan;
  _colA.set(pal.primary);
  _colB.set(dual ? pal.secondary : pal.primary);
  return { isRainbow: false };
}

function createBeamPool(
  parent: THREE.Object3D,
  count: number,
  baseRadius: number,
  tipRadius: number,
  disposables: Array<{ dispose: () => void }>
) {
  const geo = new THREE.CylinderGeometry(tipRadius, baseRadius, 1.0, 6, 1, true);
  geo.translate(0, 0.5, 0);
  const colors = new Float32Array(count * 3);
  const intensities = new Float32Array(count);
  const colorAttr = new THREE.InstancedBufferAttribute(colors, 3);
  const intensityAttr = new THREE.InstancedBufferAttribute(intensities, 1);
  colorAttr.setUsage(THREE.DynamicDrawUsage);
  intensityAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aBeamColor', colorAttr);
  geo.setAttribute('aBeamIntensity', intensityAttr);
  const mat = createInstancedLaserBeamMaterial();
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.frustumCulled = false;
  inst.userData.excludeFromBounds = true;
  parent.add(inst);
  disposables.push(geo, mat);
  return { inst, colors, intensities, colorAttr, intensityAttr, mat };
}

export function buildExpandedLaserInstance(
  modelId: CustomExpandedLaserId,
  data: VoxelBlock,
  _glowTexture: THREE.Texture
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];
  const dims = getExpandedLaserDims(modelId);

  const trimHex =
    modelId === 'kvant_burstberry_8' || modelId === 'kvant_epic_270'
      ? 0x0ea5e9
      : modelId === 'lw_beambar_12g'
      ? 0x22c55e
      : modelId === 'ivl_dice' || modelId === 'ivl_carre'
      ? 0xe879f9
      : modelId === 'ayrton_cobra_laser'
      ? 0xf59e0b
      : modelId === 'robe_pointe_laser'
      ? 0xef4444
      : 0x38bdf8;
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimHex,
    roughness: 0.34,
    metalness: 0.65,
  });
  const lensEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.1,
    metalness: 0.2,
  });
  disposables.push(trimMat, lensEmissiveMat);

  let beamCount = 24;
  let beamBaseR = 0.014;
  let beamTipR = 0.022;
  let beamLen = 24;
  const emitters: Array<{ pos: THREE.Vector3; dir: THREE.Vector3 }> = [];
  let spinGroup: THREE.Group | null = null;
  let yokeGroup: THREE.Group | null = null;
  let headGroup: THREE.Group | null = null;

  switch (modelId) {
    // 1. KVANT Burstberry 8-Aperture Laser Sphere (multi-directional burst matrix)
    case 'kvant_burstberry_8': {
      addPart(root, new THREE.CylinderGeometry(0.18, 0.24, 0.14, 14), SHARED_POWDER_COAT_MAT, disposables, 0, 0.07, 0);
      addPart(root, new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12), SHARED_BRUSHED_ALU_MAT, disposables, 0, 0.18, 0);
      attachRearNeutrikPanel(root, 0.26, 0.07, -0.22, disposables, 0.7);
      spinGroup = new THREE.Group();
      spinGroup.position.set(0, 0.48, 0);
      root.add(spinGroup);
      addPart(spinGroup, new THREE.IcosahedronGeometry(0.28, 1), SHARED_ANODIZED_BLACK_MAT, disposables);
      addPart(spinGroup, new THREE.TorusGeometry(0.31, 0.025, 8, 22), trimMat, disposables, 0, 0, 0, Math.PI / 2, 0, 0);
      beamCount = 24;
      beamLen = 22;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const elev = i % 2 === 0 ? 0.35 : 0.85;
        const d = new THREE.Vector3(Math.cos(a) * Math.cos(elev), Math.sin(elev), Math.sin(a) * Math.cos(elev)).normalize();
        const p = d.clone().multiplyScalar(0.29);
        const pod = addPart(spinGroup, new THREE.CylinderGeometry(0.065, 0.075, 0.1, 10), SHARED_BRUSHED_ALU_MAT, disposables, p.x, p.y, p.z);
        pod.quaternion.setFromUnitVectors(_up, d);
        const ap = addPart(spinGroup, new THREE.CylinderGeometry(0.048, 0.048, 0.02, 10), lensEmissiveMat, disposables, p.x * 1.16, p.y * 1.16, p.z * 1.16);
        ap.quaternion.setFromUnitVectors(_up, d);
        for (let b = 0; b < 3; b++) emitters.push({ pos: p.clone().multiplyScalar(1.18), dir: d.clone() });
      }
      break;
    }

    // 2. KVANT Epic 270° Wide-Scan Outdoor Sky Laser Projector
    case 'kvant_epic_270': {
      addPart(root, createBeveledChassisGeometry(0.84, 0.12, 0.64, 0.012), SHARED_ANODIZED_BLACK_MAT, disposables, 0, 0.06, 0);
      addPart(root, createBeveledChassisGeometry(0.76, 0.36, 0.56, 0.015), SHARED_POWDER_COAT_MAT, disposables, 0, 0.3, 0);
      attachTouringSideHandles(root, 0.38, 0.3, 0);
      attachRearNeutrikPanel(root, 0.44, 0.28, -0.282, disposables, 1.0);
      addPart(root, new THREE.PlaneGeometry(0.22, 0.06), SHARED_LASER_HAZARD_MAT, disposables, 0, 0.32, 0.284);
      // Heavy CNC aluminum cooling heatsink fins along sides
      attachHeatsinkFins(root, 0.8, 0.018, 0.5, 6, 0, 0.3, 0, false);
      addPart(root, new THREE.BoxGeometry(0.78, 0.055, 0.58), trimMat, disposables, 0, 0.5, 0);
      // Domed weatherproof 270° dichroic sapphire panoramic glass turret
      addPart(root, new THREE.SphereGeometry(0.24, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), SHARED_DICHROIC_GLASS_MAT, disposables, 0, 0.5, 0);
      addPart(root, new THREE.CylinderGeometry(0.16, 0.2, 0.08, 14), lensEmissiveMat, disposables, 0, 0.52, 0);
      beamCount = 26;
      beamTipR = 0.03;
      beamLen = 36;
      for (let i = 0; i < beamCount; i++) {
        emitters.push({ pos: new THREE.Vector3(0, 0.58, 0), dir: new THREE.Vector3(0, 1, 0) });
      }
      break;
    }

    // 3. Laserworld BeamBar 12-Head Diode Matrix Rail
    case 'lw_beambar_12g': {
      addPart(root, createBeveledChassisGeometry(1.54, 0.14, 0.18, 0.01), SHARED_POWDER_COAT_MAT, disposables, 0, 0.11, 0);
      addPart(root, new THREE.BoxGeometry(1.56, 0.025, 0.19), trimMat, disposables, 0, 0.19, 0);
      addPart(root, new THREE.BoxGeometry(1.52, 0.1, 0.022), SHARED_HEATSINK_MAT, disposables, 0, 0.11, -0.092);
      attachRiggingClamps(root, [-0.62, 0.62], 0.04, 0, disposables, true);
      attachRearNeutrikPanel(root, 0.36, 0.11, -0.105, disposables, 0.72);
      beamCount = 12;
      beamBaseR = 0.012;
      beamTipR = 0.018;
      beamLen = 22;
      for (let i = 0; i < 12; i++) {
        const x = -0.68 + (i / 11) * 1.36;
        addPart(root, new THREE.CylinderGeometry(0.032, 0.036, 0.05, 10), SHARED_BRUSHED_ALU_MAT, disposables, x, 0.11, 0.1, Math.PI / 2, 0, 0);
        addPart(root, new THREE.CircleGeometry(0.026, 10), lensEmissiveMat, disposables, x, 0.11, 0.128);
        emitters.push({ pos: new THREE.Vector3(x, 0.11, 0.13), dir: new THREE.Vector3(0, 0, 1) });
      }
      break;
    }

    // 4. Minuit Une IVL Dice (60cm architectural cube mirror-tilt laser!)
    case 'ivl_dice': {
      const s = 0.58;
      addPart(root, createBeveledChassisGeometry(0.64, 0.06, 0.64, 0.008), SHARED_POWDER_COAT_MAT, disposables, 0, 0.03, 0);
      attachRearNeutrikPanel(root, 0.3, 0.04, -0.322, disposables, 0.72);
      // Open wireframe anodized aluminum cube frame + 4 interior tilted scan mirrors
      for (const sx of [-s / 2, s / 2]) {
        for (const sz of [-s / 2, s / 2]) {
          addPart(root, new THREE.BoxGeometry(0.055, s, 0.055), SHARED_ANODIZED_BLACK_MAT, disposables, sx, 0.06 + s / 2, sz);
        }
        addPart(root, new THREE.BoxGeometry(0.055, 0.055, s), trimMat, disposables, sx, 0.06 + s, 0);
        addPart(root, new THREE.BoxGeometry(0.055, 0.055, s), SHARED_BRUSHED_ALU_MAT, disposables, sx, 0.09, 0);
      }
      for (const sz of [-s / 2, s / 2]) {
        addPart(root, new THREE.BoxGeometry(s, 0.055, 0.055), trimMat, disposables, 0, 0.06 + s, sz);
        addPart(root, new THREE.BoxGeometry(s, 0.055, 0.055), SHARED_BRUSHED_ALU_MAT, disposables, 0, 0.09, sz);
      }
      // Central optical laser pyramid core
      addPart(root, new THREE.OctahedronGeometry(0.16, 0), lensEmissiveMat, disposables, 0, 0.36, 0);
      beamCount = 24;
      beamTipR = 0.02;
      beamLen = 20;
      for (let f = 0; f < 4; f++) {
        const a = (f * Math.PI) / 2;
        const sideDir = new THREE.Vector3(Math.sin(a), 0.12, Math.cos(a)).normalize();
        for (let b = 0; b < 6; b++) {
          emitters.push({ pos: new THREE.Vector3(Math.sin(a) * 0.25, 0.36, Math.cos(a) * 0.25), dir: sideDir.clone() });
        }
      }
      break;
    }

    // 5. Minuit Une IVL Carré (square 4-mirror planar laser curtain frame!)
    case 'ivl_carre': {
      const s = 0.84;
      const cy = 0.48;
      for (const side of [-s / 2, s / 2]) {
        addPart(root, new THREE.BoxGeometry(s + 0.08, 0.085, 0.22), SHARED_POWDER_COAT_MAT, disposables, 0, cy + side, 0);
        addPart(root, new THREE.BoxGeometry(0.085, s + 0.08, 0.22), SHARED_POWDER_COAT_MAT, disposables, side, cy, 0);
        addPart(root, new THREE.BoxGeometry(s - 0.08, 0.025, 0.24), trimMat, disposables, 0, cy + side * 0.9, 0.02);
        addPart(root, new THREE.BoxGeometry(0.025, s - 0.08, 0.24), trimMat, disposables, side * 0.9, cy, 0.02);
      }
      addPart(root, new THREE.CylinderGeometry(0.14, 0.14, 0.26, 14), SHARED_HEATSINK_MAT, disposables, 0, cy, -0.02, Math.PI / 2, 0, 0);
      addPart(root, new THREE.CircleGeometry(0.11, 14), lensEmissiveMat, disposables, 0, cy, 0.12);
      addPart(root, new THREE.PlaneGeometry(0.16, 0.045), SHARED_LASER_HAZARD_MAT, disposables, 0, cy + 0.42, 0.125);
      attachRearNeutrikPanel(root, 0.24, cy, -0.15, disposables, 0.65);
      beamCount = 28;
      beamTipR = 0.022;
      beamLen = 24;
      for (let i = 0; i < beamCount; i++) {
        const edge = i % 4;
        const t = ((Math.floor(i / 4) + 0.5) / 7) * 2 - 1;
        const px = edge === 0 || edge === 2 ? t * 0.36 : edge === 1 ? 0.36 : -0.36;
        const py = edge === 1 || edge === 3 ? cy + t * 0.36 : edge === 0 ? cy + 0.36 : cy - 0.36;
        emitters.push({ pos: new THREE.Vector3(px, py, 0.12), dir: new THREE.Vector3(0, 0, 1) });
      }
      break;
    }

    // 6 & 7. Moving-Head Laser Source Projectors (Ayrton Cobra & Robe iPointe Laser)
    case 'ayrton_cobra_laser':
    case 'robe_pointe_laser': {
      const isCobra = modelId === 'ayrton_cobra_laser';
      addPart(root, createBeveledChassisGeometry(0.46, 0.16, 0.42, 0.012), SHARED_POWDER_COAT_MAT, disposables, 0, 0.08, 0);
      attachTouringSideHandles(root, 0.23, 0.08, 0);
      attachRearNeutrikPanel(root, 0.3, 0.08, -0.212, disposables, 0.8);
      addPart(root, new THREE.BoxGeometry(0.18, 0.07, 0.02), trimMat, disposables, 0, 0.09, 0.215);
      yokeGroup = new THREE.Group();
      yokeGroup.position.set(0, 0.16, 0);
      root.add(yokeGroup);
      addPart(yokeGroup, createBeveledChassisGeometry(0.42, 0.07, 0.18, 0.01), SHARED_ANODIZED_BLACK_MAT, disposables, 0, 0.035, 0);
      const armGeo = createSculptedYokeArmGeometry(0.14, 0.44, 0.07);
      disposables.push(armGeo);
      for (const sx of [-0.19, 0.19]) {
        addPart(yokeGroup, armGeo, SHARED_POWDER_COAT_MAT, disposables, sx, 0.035, 0);
        addPart(yokeGroup, new THREE.BoxGeometry(0.09, 0.06, 0.12), trimMat, disposables, sx, 0.34, 0);
      }
      headGroup = new THREE.Group();
      headGroup.position.set(0, 0.44, 0);
      yokeGroup.add(headGroup);
      addPart(headGroup, new THREE.CylinderGeometry(isCobra ? 0.14 : 0.12, 0.16, 0.44, 16), SHARED_ANODIZED_BLACK_MAT, disposables, 0, 0, 0, Math.PI / 2, 0, 0);
      addPart(headGroup, new THREE.CylinderGeometry(0.155, 0.155, 0.1, 16), SHARED_HEATSINK_MAT, disposables, 0, 0, -0.18, Math.PI / 2, 0, 0);
      addPart(headGroup, new THREE.TorusGeometry(isCobra ? 0.135 : 0.115, 0.018, 8, 18), trimMat, disposables, 0, 0, 0.22);
      addPart(headGroup, new THREE.CircleGeometry(isCobra ? 0.12 : 0.1, 16), lensEmissiveMat, disposables, 0, 0, 0.222);
      attachOpticalReflectorLens(headGroup, isCobra ? 0.125 : 0.105, 0, 0, 0.22, Math.PI / 2, true, disposables);
      beamCount = isCobra ? 9 : 12;
      beamBaseR = isCobra ? 0.045 : 0.025;
      beamTipR = isCobra ? 0.065 : 0.038;
      beamLen = isCobra ? 38 : 34;
      for (let i = 0; i < beamCount; i++) {
        emitters.push({ pos: new THREE.Vector3(0, 0, 0.23), dir: new THREE.Vector3(0, 0, 1) });
      }
      break;
    }

    // 8. 3-Way Triangular Laser Prism Pod (3 independent 120° galvo heads)
    case 'laser_tri_prism_pod': {
      addPart(root, new THREE.CylinderGeometry(0.46, 0.5, 0.12, 3), SHARED_BRUSHED_ALU_MAT, disposables, 0, 0.06, 0);
      addPart(root, new THREE.CylinderGeometry(0.42, 0.44, 0.28, 3), SHARED_POWDER_COAT_MAT, disposables, 0, 0.26, 0);
      addPart(root, new THREE.CylinderGeometry(0.44, 0.44, 0.04, 3), trimMat, disposables, 0, 0.42, 0);
      beamCount = 24;
      beamLen = 24;
      for (let f = 0; f < 3; f++) {
        const a = (f / 3) * Math.PI * 2 + Math.PI / 3;
        const d = new THREE.Vector3(Math.sin(a), 0.15, Math.cos(a)).normalize();
        const px = Math.sin(a) * 0.24;
        const pz = Math.cos(a) * 0.24;
        addPart(root, new THREE.BoxGeometry(0.28, 0.14, 0.08), SHARED_ANODIZED_BLACK_MAT, disposables, px, 0.26, pz, 0, a, 0);
        addPart(root, new THREE.BoxGeometry(0.22, 0.08, 0.02), lensEmissiveMat, disposables, px * 1.18, 0.26, pz * 1.18, 0, a, 0);
        addPart(root, new THREE.PlaneGeometry(0.14, 0.04), SHARED_LASER_HAZARD_MAT, disposables, px * 1.19, 0.35, pz * 1.19, 0, a, 0);
        for (let b = 0; b < 8; b++) {
          emitters.push({ pos: new THREE.Vector3(px * 1.22, 0.26, pz * 1.22), dir: d.clone() });
        }
      }
      break;
    }

    // 9. Curved 7-Head Laser Arc Crown Array (DJ booth & mainstage centerpiece fan)
    case 'laser_arc_crown': {
      addPart(root, createBeveledChassisGeometry(1.72, 0.08, 0.34, 0.01), SHARED_POWDER_COAT_MAT, disposables, 0, 0.04, 0);
      attachRearNeutrikPanel(root, 0.4, 0.04, -0.172, disposables, 0.8);
      addPart(root, new THREE.TorusGeometry(0.95, 0.045, 8, 22, Math.PI * 0.72), SHARED_BRUSHED_ALU_MAT, disposables, 0, -0.42, 0, 0, 0, Math.PI * 0.14);
      beamCount = 21;
      beamLen = 26;
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const a = Math.PI * (0.18 + t * 0.64);
        const px = Math.cos(a) * 0.92;
        const py = -0.34 + Math.sin(a) * 0.8;
        const tilt = a - Math.PI / 2;
        const head = addPart(root, createBeveledChassisGeometry(0.18, 0.16, 0.26, 0.008), SHARED_ANODIZED_BLACK_MAT, disposables, px, py, 0, 0, 0, tilt);
        addPart(head, new THREE.BoxGeometry(0.19, 0.028, 0.27), trimMat, disposables, 0, 0.08, 0);
        addPart(head, new THREE.BoxGeometry(0.16, 0.09, 0.02), SHARED_HEATSINK_MAT, disposables, 0, 0, -0.132);
        addPart(head, new THREE.BoxGeometry(0.12, 0.08, 0.02), lensEmissiveMat, disposables, 0, 0, 0.135);
        const dir = new THREE.Vector3(Math.cos(a) * 0.45, Math.sin(a) * 0.35, 1.0).normalize();
        for (let b = 0; b < 3; b++) {
          emitters.push({ pos: new THREE.Vector3(px, py, 0.15), dir: dir.clone() });
        }
      }
      break;
    }
  }

  const beamParent = headGroup ?? spinGroup ?? root;
  const pool = createBeamPool(beamParent, beamCount, beamBaseR, beamTipR, disposables);

  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitBox = new THREE.Mesh(SHARED_UNIT_BOX_GEO, hitMat);
  hitBox.scale.set(dims.w, dims.h, dims.d);
  hitBox.position.set(0, dims.h / 2, 0);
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
  highlightWire.scale.set(dims.w * 1.02, dims.h * 1.02, dims.d * 1.02);
  highlightWire.position.set(0, dims.h / 2, 0);
  highlightWire.visible = false;
  highlightWire.userData.excludeFromBounds = true;
  root.add(highlightWire);
  disposables.push(hitMat, wireMat);

  const inst: VoxelBlockInstance = {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: dims.w,
    boxH: dims.h,
    boxD: dims.d,
    setEraserHover(hovered) {
      highlightWire.visible = hovered;
    },
    update(time, _delta, cs, audio, primaryColor, secondaryColor, idx) {
      const cal = resolveEffectiveCalibration(inst.data, cs);
      const dmxOn = cs.dmxGroups ? cs.dmxGroups[cal.dmxGroup] !== false : true;
      const ov = cs.laserGroups?.[modelId];
      const pattern = ov && ov.pattern !== 'inherit' ? ov.pattern : cs.laserPattern;
      const enabled = isExpandedLaserGroupOn(modelId, cs) && dmxOn && (ov ? ov.enabled : true);
      const active =
        cs.masterPower &&
        !cs.momentaryBlackoutHold &&
        cs.masterDimmer > 0.01 &&
        enabled &&
        pattern !== 'blackout';

      const wallNow = performance.now() * 0.001;
      const strobeGate = cs.manualStrobeHold ? (Math.sin(wallNow * 44) > 0 ? 1.35 : 0.0) : 1.0;
      const overdrive = cs.laserOverdriveHold ? 1.0 : 0.0;
      const spread = (0.35 + cs.beamSpread * 0.95) * (cal.beamThickness ?? 1.0);
      const spd = (0.8 + (cs.movementSpeed ?? 0.45) * 1.8) * (cs.autoDjEnabled ? 1.15 : 1.0);
      const { isRainbow } = resolveColors(modelId, time, cs, primaryColor, secondaryColor);

      pool.inst.visible = active && strobeGate > 0.01;
      pool.mat.uniforms.uHaze.value = cs.hazeDensity ?? 0.42;
      pool.mat.uniforms.uOverdrive.value = overdrive;

      if (!active || strobeGate <= 0.01) {
        lensEmissiveMat.emissiveIntensity = 0;
        return;
      }

      lensEmissiveMat.emissive.copy(_colA);
      lensEmissiveMat.emissiveIntensity = (1.6 + overdrive * 0.9) * cs.masterDimmer;

      if (spinGroup) {
        spinGroup.rotation.y = time * spd * 0.85 + idx * 0.5;
        spinGroup.rotation.x = Math.sin(time * spd * 0.5) * 0.25;
      }
      if (yokeGroup && headGroup) {
        const pan =
          Math.sin(time * spd * 0.65 + idx * 0.85) * 0.65 +
          cs.moverPanOffset * 0.9 +
          cal.panOffset * 1.05;
        const tilt =
          -0.25 +
          Math.cos(time * spd * 0.48 + idx * 0.5) * 0.42 -
          cs.moverTiltOffset * 0.65 +
          cal.tiltOffset * 0.78;
        yokeGroup.rotation.y = cal.invertPan ? -pan : pan;
        headGroup.rotation.x = cal.invertTilt ? -tilt : tilt;
      }

      const masterGain =
        cs.masterDimmer *
        (0.78 + audio.bass * 0.55 + audio.beatPulse * 0.35 + overdrive * 0.5) *
        strobeGate;
      const thickScale = Math.max(0.55, (cal.beamThickness ?? 1.0) * (1.0 + overdrive * 0.3));

      const doOcclude = isLaserOcclusionFrameActive();
      if (doOcclude) beamParent.updateMatrixWorld(true);

      for (let i = 0; i < beamCount; i++) {
        const em = emitters[i];
        const frac = beamCount > 1 ? i / (beamCount - 1) : 0.5;
        const signed = frac * 2 - 1;
        _pos.copy(em.pos);
        _dir.copy(em.dir);

        if (modelId === 'kvant_epic_270') {
          const a = signed * Math.PI * 0.74 + Math.sin(time * spd * 0.9) * 0.22;
          const pitch = 0.22 + Math.cos(time * spd * 1.3 + frac * 6.0) * 0.35 * spread;
          _dir.set(Math.sin(a) * Math.cos(pitch), Math.sin(pitch) + 0.55, Math.cos(a) * Math.cos(pitch)).normalize();
        } else if (modelId === 'lw_beambar_12g') {
          const wave = Math.sin(time * spd * 2.2 + i * 0.55) * 0.24 * spread;
          const fan = signed * 0.28 * spread + cal.panOffset * 0.6;
          _dir.set(fan, wave + 0.14 + cal.tiltOffset * 0.5, 1.0).normalize();
        } else if (modelId === 'ivl_dice') {
          const localIdx = i % 6;
          const lt = (localIdx / 5) * 2 - 1;
          const sweep = Math.sin(time * spd * 1.4 + Math.floor(i / 6) * 1.57) * 0.35;
          _dir.x += lt * 0.45 * spread + sweep * 0.25;
          _dir.y += Math.cos(time * spd * 1.8 + localIdx) * 0.32 * spread;
          _dir.normalize();
        } else if (modelId === 'ivl_carre') {
          const twist = time * spd * 0.9 + (i / beamCount) * Math.PI * 2;
          const cone = 0.32 * spread + Math.sin(time * spd * 1.6) * 0.14;
          _dir.set(Math.cos(twist) * cone + cal.panOffset * 0.5, Math.sin(twist) * cone + 0.12 + cal.tiltOffset * 0.45, 1.0).normalize();
        } else if (modelId === 'ayrton_cobra_laser' || modelId === 'robe_pointe_laser') {
          if (i === 0) {
            _dir.set(0, 0, 1);
          } else {
            const pa = ((i - 1) / (beamCount - 1)) * Math.PI * 2 + time * spd * 1.5;
            const pr = (modelId === 'ayrton_cobra_laser' ? 0.04 : 0.16) * spread;
            _dir.set(Math.cos(pa) * pr, Math.sin(pa) * pr, 1.0).normalize();
          }
        } else if (modelId === 'kvant_burstberry_8') {
          const sub = (i % 3) - 1;
          const s = 0.28 * spread;
          _dir.x += sub * s * Math.cos(time * spd + i);
          _dir.y += sub * s * Math.sin(time * spd + i);
          _dir.normalize();
        } else {
          // laser_tri_prism_pod & laser_arc_crown
          const sub = (i % 3) - 1;
          const sweep = Math.sin(time * spd * 1.5 + i * 0.4) * 0.28 * spread;
          _dir.x += sub * 0.22 * spread + sweep * 0.35;
          _dir.y += Math.abs(sub) * 0.12 + Math.cos(time * spd * 1.2 + i * 0.35) * 0.2 * spread + cal.tiltOffset * 0.4;
          _dir.normalize();
        }

        if (isRainbow) {
          _tmpCol.setHSL((time * 0.18 * cs.rainbowSpeed + frac) % 1, 1.0, 0.55);
        } else {
          _tmpCol.copy(i % 2 === 0 ? _colA : _colB);
        }

        const chase = pattern === 'cross_matrix' || pattern === 'prism_starburst'
          ? (Math.sin(time * 18 + i * 2.1) > 0.1 ? 1.2 : 0.25)
          : 0.78 + 0.22 * Math.sin(time * spd * 3.0 + i * 0.8);
        const rayInt = Math.min(1.6, masterGain * chase);
        const clippedLen = doOcclude
          ? clipLocalLaserRay(
              beamParent.matrixWorld,
              _pos.x,
              _pos.y,
              _pos.z,
              _dir.x,
              _dir.y,
              _dir.z,
              beamLen,
              inst.data.id,
              _tmpCol.r,
              _tmpCol.g,
              _tmpCol.b,
              rayInt,
              0.36
            )
          : beamLen;

        _quat.setFromUnitVectors(_up, _dir);
        _scale.set(thickScale, clippedLen, thickScale);
        _mat4.compose(_pos, _quat, _scale);
        pool.inst.setMatrixAt(i, _mat4);

        pool.colors[i * 3] = _tmpCol.r;
        pool.colors[i * 3 + 1] = _tmpCol.g;
        pool.colors[i * 3 + 2] = _tmpCol.b;
        pool.intensities[i] = rayInt;
      }

      pool.inst.instanceMatrix.needsUpdate = true;
      pool.colorAttr.needsUpdate = true;
      pool.intensityAttr.needsUpdate = true;
    },
    dispose() {
      pool.inst.dispose();
      for (const d of disposables) d.dispose();
    },
  };
  return inst;
}
