import * as THREE from 'three';
import {
  type AudioMetrics,
  type ConsoleState,
  type ControlSystemId,
  type HybridStrobeFixtureId,
  type KineticSystemId,
  type PixelBarFixtureId,
  type VoxelBlock,
} from '../types/stage';
import { resolveEffectiveCalibration } from './calibration';
import type { VoxelBlockInstance } from './fixtureBuilders';
import {
  attachHeatsinkFins,
  attachOpticalReflectorLens,
  attachPressureManifold,
  attachRearNeutrikPanel,
  attachRiggingClamps,
  attachTouringSideHandles,
  createBeveledChassisGeometry,
  createSculptedYokeArmGeometry,
  SHARED_ANODIZED_BLACK_MAT,
  SHARED_BRASS_MAT,
  SHARED_BRUSHED_ALU_MAT,
  SHARED_CHROME_REFLECTOR_MAT,
  SHARED_POWDER_COAT_MAT,
  SHARED_RUBBER_MAT,
} from './hardwareReplicas';
import {
  SHARED_ALUMINUM_TRUSS_MAT,
  SHARED_BODY_MAT,
  SHARED_DARK_MAT,
  SHARED_HEATSINK_MAT,
  SHARED_OPTICAL_GLASS_MAT,
  SHARED_STEEL_MAT,
  SHARED_UNIT_BOX_GEO,
  SHARED_UNIT_WIRE_GEO,
  createInstancedLaserBeamMaterial,
  createLightweightBeamConeMaterial,
} from './sharedMaterials';
import { createControlConsoleUiTexture, createDmxOledTexture } from './stageTextures';

const _colA = new THREE.Color();
const _colB = new THREE.Color();
const _colWhite = new THREE.Color(0xffffff);
const _colWarm = new THREE.Color(0xffb85c);
const _cryoIce = new THREE.Color(0xd8f8ff);
const _sparkAmber = new THREE.Color(0xffa629);
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _dirVec = new THREE.Vector3();
const _anchorPt = new THREE.Vector3();
const _targetPt = new THREE.Vector3();

function attachStandardHitbox(
  root: THREE.Group,
  id: string,
  w: number,
  h: number,
  d: number,
  centerY: number
) {
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitBox = new THREE.Mesh(SHARED_UNIT_BOX_GEO, hitMat);
  hitBox.scale.set(w, h, d);
  hitBox.position.set(0, centerY, 0);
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
  highlightWire.scale.set(w * 1.03, h * 1.03, d * 1.03);
  highlightWire.position.set(0, centerY, 0);
  highlightWire.visible = false;
  highlightWire.userData.excludeFromBounds = true;
  root.add(highlightWire);

  return { hitBox, highlightWire, hitMat, wireMat };
}

function getLightingFixtureActive(data: VoxelBlock, cs: ConsoleState): {
  active: boolean;
  dim: number;
  strobeGate: number;
  cal: ReturnType<typeof resolveEffectiveCalibration>;
} {
  const cal = resolveEffectiveCalibration(data, cs);
  const dmxOn = cs.dmxGroups ? cs.dmxGroups[cal.dmxGroup] !== false : true;
  const groupOn = cs.activeGroups ? cs.activeGroups.movingHeads !== false : true;
  const activePower = cs.masterPower && !cs.momentaryBlackoutHold;
  const active = activePower && dmxOn && groupOn && cs.masterDimmer > 0.01;
  const wallNow = performance.now() * 0.001;
  const strobeGate = cs.manualStrobeHold ? (Math.sin(wallNow * 44) > 0 ? 1.35 : 0.04) : 1.0;
  const blinderBoost = cs.manualBlinderHold ? 1.35 : 1.0;
  const chopGate = cs.chopShutter ? (Math.sin(wallNow * 22) > -0.1 ? 1.0 : 0.08) : 1.0;
  return {
    active,
    dim: cs.masterDimmer * strobeGate * blinderBoost * chopGate,
    strobeGate,
    cal,
  };
}

// ==================== 1. LED PIXEL BARS & TUBES ====================
interface PixelBarSpec {
  width: number;
  height: number;
  depth: number;
  pixels: number;
  isTube?: boolean;
  isStrikeArray?: boolean;
  hasTilt: boolean;
  hasBeams: boolean;
  beamLength: number;
  beamRadius: number;
  continuousSpin?: boolean;
}

const PIXEL_BAR_SPECS: Record<PixelBarFixtureId, PixelBarSpec> = {
  astera_titan_tube: {
    width: 1.0,
    height: 0.08,
    depth: 0.08,
    pixels: 16,
    isTube: true,
    hasTilt: false,
    hasBeams: false,
    beamLength: 0,
    beamRadius: 0,
  },
  astera_helios_tube: {
    width: 0.56,
    height: 0.075,
    depth: 0.075,
    pixels: 8,
    isTube: true,
    hasTilt: false,
    hasBeams: false,
    beamLength: 0,
    beamRadius: 0,
  },
  glp_x4_bar_20: {
    width: 1.0,
    height: 0.24,
    depth: 0.22,
    pixels: 20,
    hasTilt: true,
    hasBeams: true,
    beamLength: 11.5,
    beamRadius: 0.065,
  },
  glp_x5_bar_1000: {
    width: 1.02,
    height: 0.26,
    depth: 0.24,
    pixels: 18,
    hasTilt: true,
    hasBeams: true,
    beamLength: 13.5,
    beamRadius: 0.085,
  },
  chauvet_pxl_bar_16: {
    width: 1.0,
    height: 0.24,
    depth: 0.22,
    pixels: 16,
    hasTilt: true,
    hasBeams: true,
    beamLength: 12.0,
    beamRadius: 0.075,
  },
  chauvet_strike_array_4: {
    width: 0.78,
    height: 0.74,
    depth: 0.22,
    pixels: 4,
    isStrikeArray: true,
    hasTilt: false,
    hasBeams: true,
    beamLength: 9.0,
    beamRadius: 0.55,
  },
  ayrton_magicblade_r: {
    width: 0.94,
    height: 0.28,
    depth: 0.24,
    pixels: 7,
    hasTilt: true,
    hasBeams: true,
    beamLength: 17.5,
    beamRadius: 0.055,
    continuousSpin: true,
  },
};

export function buildPixelBarFixture(
  modelId: PixelBarFixtureId,
  data: VoxelBlock,
  glowTex: THREE.Texture
): VoxelBlockInstance {
  const spec = PIXEL_BAR_SPECS[modelId];
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const tiltGroup = new THREE.Group();
  const pivotY = spec.isStrikeArray ? 0.42 : spec.isTube ? 0.14 : 0.22;
  tiltGroup.position.set(0, pivotY, 0);
  root.add(tiltGroup);

  if (spec.isTube) {
    const capGeo = new THREE.CylinderGeometry(0.043, 0.043, 0.055, 12);
    capGeo.rotateZ(Math.PI / 2);
    for (const sx of [-spec.width / 2, spec.width / 2]) {
      const cap = new THREE.Mesh(capGeo, SHARED_ANODIZED_BLACK_MAT);
      cap.position.set(sx, 0, 0);
      tiltGroup.add(cap);
    }
    attachRiggingClamps(tiltGroup, [-spec.width * 0.28, spec.width * 0.28], 0.04, 0, disposables, false);
    disposables.push(capGeo);
  } else if (spec.isStrikeArray) {
    const frameGeo = createBeveledChassisGeometry(spec.width, spec.height, 0.16, 0.016);
    const frame = new THREE.Mesh(frameGeo, SHARED_POWDER_COAT_MAT);
    const bracket = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width + 0.08, 0.065, 0.11),
      SHARED_BRUSHED_ALU_MAT
    );
    bracket.position.set(0, spec.height / 2 + 0.032, 0);
    tiltGroup.add(frame, bracket);
    attachRiggingClamps(tiltGroup, [-spec.width * 0.34, spec.width * 0.34], spec.height / 2 + 0.065, 0, disposables, false);
    attachRearNeutrikPanel(tiltGroup, spec.width * 0.65, 0, -0.082, disposables, 0.9);
    attachHeatsinkFins(tiltGroup, spec.width * 0.85, spec.height * 0.72, 0.025, 10, 0, 0, -0.085, true);
    disposables.push(frameGeo, bracket.geometry);
  } else {
    // Motorized yoke + beveled batten housing + CNC heatsink + Neutrik panel
    const yokeBase = new THREE.Mesh(
      createBeveledChassisGeometry(spec.width * 0.86, 0.064, 0.185, 0.01),
      SHARED_POWDER_COAT_MAT
    );
    yokeBase.position.set(0, pivotY - 0.17, 0);
    attachRiggingClamps(root, [-spec.width * 0.26, spec.width * 0.26], 0.005, 0, disposables, true);
    const armGeo = createSculptedYokeArmGeometry(0.13, 0.19, 0.055);
    for (const ax of [-spec.width * 0.46, spec.width * 0.46]) {
      const arm = new THREE.Mesh(armGeo, SHARED_ANODIZED_BLACK_MAT);
      arm.position.set(ax, pivotY - 0.15, 0);
      root.add(arm);
    }
    const housingGeo = createBeveledChassisGeometry(spec.width, 0.132, spec.depth, 0.012);
    const housing = new THREE.Mesh(housingGeo, SHARED_POWDER_COAT_MAT);
    const heatsink = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width * 0.94, 0.1, 0.032),
      SHARED_HEATSINK_MAT
    );
    heatsink.position.set(0, 0, -spec.depth / 2 - 0.014);
    const lensTrim = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width * 0.92, 0.108, 0.018),
      SHARED_BRUSHED_ALU_MAT
    );
    lensTrim.position.set(0, 0, spec.depth / 2 - 0.005);
    root.add(yokeBase);
    tiltGroup.add(housing, heatsink, lensTrim);
    attachRearNeutrikPanel(tiltGroup, spec.width * 0.45, 0, -spec.depth / 2 - 0.025, disposables, 0.85);
    disposables.push(yokeBase.geometry, armGeo, housingGeo, heatsink.geometry, lensTrim.geometry);
  }

  // Instanced LED Pixel Lenses (1 draw call!)
  const pxCount = spec.pixels;
  const pxGeo = spec.isTube
    ? (() => {
        const g = new THREE.CylinderGeometry(0.038, 0.038, (spec.width * 0.94) / pxCount, 10);
        g.rotateZ(Math.PI / 2);
        return g;
      })()
    : spec.isStrikeArray
    ? (() => {
        const g = new THREE.CylinderGeometry(0.13, 0.13, 0.05, 14);
        g.rotateX(Math.PI / 2);
        return g;
      })()
    : (() => {
        const cellW = Math.min(0.085, (spec.width * 0.88) / pxCount);
        const g = new THREE.BoxGeometry(cellW * 0.84, 0.085, 0.04);
        return g;
      })();

  const pxMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  });
  const pxInst = new THREE.InstancedMesh(pxGeo, pxMat, pxCount);
  pxInst.frustumCulled = false;
  for (let i = 0; i < pxCount; i++) {
    if (spec.isStrikeArray) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      _pos.set((col - 0.5) * 0.34, (row - 0.5) * 0.32, 0.08);
    } else {
      const u = pxCount > 1 ? i / (pxCount - 1) - 0.5 : 0;
      _pos.set(u * (spec.width * 0.88), 0, spec.isTube ? 0 : spec.depth / 2 + 0.015);
    }
    _quat.identity();
    _scale.set(1, 1, 1);
    _mat4.compose(_pos, _quat, _scale);
    pxInst.setMatrixAt(i, _mat4);
    pxInst.setColorAt(i, _colA.setHex(0x0a0d14));
  }
  pxInst.instanceMatrix.needsUpdate = true;
  if (pxInst.instanceColor) pxInst.instanceColor.needsUpdate = true;
  tiltGroup.add(pxInst);
  disposables.push(pxGeo, pxMat);

  // Optional Instanced Volumetric Beams for bars/arrays/magicblade
  let beamInst: THREE.InstancedMesh | null = null;
  let beamMat: THREE.ShaderMaterial | null = null;
  let beamColorAttr: THREE.InstancedBufferAttribute | null = null;
  let beamIntAttr: THREE.InstancedBufferAttribute | null = null;
  let beamColorArr: Float32Array | null = null;
  let beamIntArr: Float32Array | null = null;

  if (spec.hasBeams) {
    const rayGeo = new THREE.CylinderGeometry(
      spec.beamRadius * 2.2,
      spec.beamRadius * 0.55,
      1,
      8,
      1,
      true
    );
    rayGeo.translate(0, 0.5, 0);
    beamColorArr = new Float32Array(pxCount * 3);
    beamIntArr = new Float32Array(pxCount);
    beamColorAttr = new THREE.InstancedBufferAttribute(beamColorArr, 3);
    beamIntAttr = new THREE.InstancedBufferAttribute(beamIntArr, 1);
    beamColorAttr.setUsage(THREE.DynamicDrawUsage);
    beamIntAttr.setUsage(THREE.DynamicDrawUsage);
    rayGeo.setAttribute('aBeamColor', beamColorAttr);
    rayGeo.setAttribute('aBeamIntensity', beamIntAttr);

    beamMat = createInstancedLaserBeamMaterial();
    beamInst = new THREE.InstancedMesh(rayGeo, beamMat, pxCount);
    beamInst.frustumCulled = false;
    beamInst.visible = false;
    beamInst.userData.excludeFromBounds = true;
    tiltGroup.add(beamInst);
    disposables.push(rayGeo, beamMat);
  }

  // Subtle center glow sprite for pixel bars
  const flareMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x00f0ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flare = new THREE.Sprite(flareMat);
  flare.position.set(0, 0, spec.isTube ? 0.06 : spec.depth / 2 + 0.08);
  flare.scale.set(spec.width * 1.15, spec.isStrikeArray ? 0.95 : 0.42, 1);
  flare.visible = false;
  flare.userData.excludeFromBounds = true;
  tiltGroup.add(flare);
  disposables.push(flareMat);

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-spec.width / 2, 0.02, -spec.depth / 2),
    new THREE.Vector3(spec.width / 2, pivotY + spec.height / 2 + 0.04, spec.depth / 2)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachStandardHitbox(
    root,
    data.id,
    Math.max(0.45, spec.width),
    Math.max(0.32, spec.height + 0.1),
    Math.max(0.3, spec.depth + 0.08),
    pivotY
  );
  disposables.push(hitMat, wireMat);

  let wasPixelBarActive = true;

  return {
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
    update(time, _d, cs, audio, lightPrimary, lightSecondary, idx) {
      const { active, dim, cal } = getLightingFixtureActive(data, cs);
      if (!active) {
        if (wasPixelBarActive) {
          wasPixelBarActive = false;
          for (let i = 0; i < pxCount; i++) {
            pxInst.setColorAt(i, _colA.setHex(0x0a0d14));
          }
          if (pxInst.instanceColor) pxInst.instanceColor.needsUpdate = true;
          if (beamInst) beamInst.visible = false;
          flare.visible = false;
        }
        return;
      }
      wasPixelBarActive = true;

      const speed = 0.7 + cs.movementSpeed * 3.8;
      const madrixBoost = cs.madrixActive ? 1.45 : 1.0;
      const phaseBase = time * speed * madrixBoost + idx * 0.55;

      // Motorized Tilt Motion
      if (spec.hasTilt) {
        if (spec.continuousSpin) {
          const spin = cs.manualTiltHold
            ? (cs.manualTiltHeight - 0.5) * Math.PI + cal.tiltOffset
            : phaseBase * 0.9 + cal.tiltOffset;
          tiltGroup.rotation.x = spin;
        } else {
          const sweep = !cs.manualTiltHold && cs.verticalSweep ? Math.sin(phaseBase * 0.85) * 0.55 : 0;
          const aim =
            (cs.manualTiltHeight - 0.5) * 1.1 - cs.moverTiltOffset * 0.85 + cal.tiltOffset * 0.9;
          tiltGroup.rotation.x = THREE.MathUtils.clamp(aim + sweep, -1.45, 1.45);
        }
        const pan =
          (cs.horizontalPanScan ? Math.sin(phaseBase * 0.65) * 0.25 : 0) +
          cs.moverPanOffset * 0.35 +
          cal.panOffset * 0.45;
        tiltGroup.rotation.y = pan * cal.scanSafetyMaxPan;
      }

      // Pixel Chase / Mapping Pattern
      const chaseMode = cs.movementPreset;
      const spreadMul = 0.25 + (cs.beamSpread ?? 0.5) * 1.1;
      const thickness = THREE.MathUtils.clamp(cs.beamZoom * cal.beamThickness, 0.45, 2.5);

      if (beamInst && beamMat && beamColorArr && beamIntArr && beamColorAttr && beamIntAttr) {
        beamInst.visible = true;
        beamMat.uniforms.uHaze.value = cs.hazeDensity;
        beamMat.uniforms.uOverdrive.value = cs.manualBlinderHold ? 0.7 : 0.0;
      }

      for (let i = 0; i < pxCount; i++) {
        const u = pxCount > 1 ? i / (pxCount - 1) : 0.5;
        let pulse = 1.0;
        if (cs.madrixActive || chaseMode === 'tilt_wave' || chaseMode === 'sweep' || cs.prismGobo) {
          const wave = Math.sin(u * Math.PI * (cs.madrixActive ? 4.0 : 2.5) - phaseBase * 2.4);
          pulse = 0.22 + Math.max(0, wave) * 0.95;
        } else if (chaseMode === 'strobe_blast') {
          pulse = Math.floor(phaseBase * 4 + i) % 2 === 0 ? 1.15 : 0.15;
        } else {
          pulse = 0.65 + 0.35 * Math.sin(u * Math.PI * 2 + phaseBase);
        }

        if (cs.manualBlinderHold && spec.isStrikeArray) {
          _colA.copy(_colWarm).lerp(_colWhite, 0.35);
        } else if (cs.madrixActive) {
          _colA.setHSL((((u * 0.7 + time * 0.28 + idx * 0.1) % 1) + 1) % 1, 0.96, 0.56);
        } else {
          const mixAmt = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 + phaseBase * 0.7);
          _colA.copy(lightPrimary).lerp(lightSecondary, mixAmt);
        }

        const pxBright = Math.min(2.2, dim * pulse * (0.85 + audio.bass * 0.45));
        _colB.copy(_colA).multiplyScalar(pxBright);
        pxInst.setColorAt(i, _colB);

        if (beamInst && beamColorArr && beamIntArr) {
          if (spec.isStrikeArray) {
            const col = i % 2;
            const row = Math.floor(i / 2);
            _pos.set((col - 0.5) * 0.34, (row - 0.5) * 0.32, 0.1);
          } else {
            _pos.set((u - 0.5) * (spec.width * 0.88), 0, spec.depth / 2 + 0.03);
          }
          const fanYaw = (u - 0.5) * (spec.isStrikeArray ? 0.35 : 0.28) * spreadMul;
          _euler.set(Math.PI / 2, 0, -fanYaw, 'YXZ');
          _quat.setFromEuler(_euler);
          _scale.set(thickness, spec.beamLength, thickness);
          _mat4.compose(_pos, _quat, _scale);
          beamInst.setMatrixAt(i, _mat4);

          beamColorArr[i * 3] = _colA.r;
          beamColorArr[i * 3 + 1] = _colA.g;
          beamColorArr[i * 3 + 2] = _colA.b;
          beamIntArr[i] = Math.min(
            1.15,
            pxBright * (spec.continuousSpin ? 0.72 : spec.isStrikeArray ? 0.45 : 0.42)
          );
        }
      }

      if (pxInst.instanceColor) pxInst.instanceColor.needsUpdate = true;
      if (beamInst && beamColorAttr && beamIntAttr) {
        beamInst.instanceMatrix.needsUpdate = true;
        beamColorAttr.needsUpdate = true;
        beamIntAttr.needsUpdate = true;
      }

      flare.visible = dim > 0.05;
      flareMat.color.copy(lightPrimary);
      flareMat.opacity = Math.min(0.45, dim * 0.28);
    },
    dispose() {
      pxInst.dispose();
      beamInst?.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

// ==================== 2. HYBRID STROBES (PIXEL CHASE) ====================
interface HybridStrobeSpec {
  width: number;
  height: number;
  depth: number;
  rgbCells: number;
  isBarMover?: boolean;
  isAtomic?: boolean;
  continuousSpin?: boolean;
  hasBeams?: boolean;
  beamLength: number;
}

const HYBRID_STROBE_SPECS: Record<HybridStrobeFixtureId, HybridStrobeSpec> = {
  glp_jdc1: {
    width: 0.58,
    height: 0.36,
    depth: 0.22,
    rgbCells: 12,
    hasBeams: false,
    beamLength: 0,
  },
  glp_jdc2_ip: {
    width: 0.66,
    height: 0.40,
    depth: 0.25,
    rgbCells: 16,
    hasBeams: false,
    beamLength: 0,
  },
  martin_atomic_3000: {
    width: 0.56,
    height: 0.38,
    depth: 0.24,
    rgbCells: 8,
    isAtomic: true,
    hasBeams: false,
    beamLength: 0,
  },
  sgm_q7_q8: {
    width: 0.60,
    height: 0.38,
    depth: 0.20,
    rgbCells: 10,
    hasBeams: false,
    beamLength: 0,
  },
  robe_tetra2: {
    width: 1.0,
    height: 0.26,
    depth: 0.24,
    rgbCells: 18,
    isBarMover: true,
    hasBeams: true,
    beamLength: 14.0,
  },
  robe_tetrax: {
    width: 0.88,
    height: 0.26,
    depth: 0.24,
    rgbCells: 9,
    isBarMover: true,
    continuousSpin: true,
    hasBeams: true,
    beamLength: 16.5,
  },
};

export function buildHybridStrobeFixture(
  modelId: HybridStrobeFixtureId,
  data: VoxelBlock,
  glowTex: THREE.Texture
): VoxelBlockInstance {
  const spec = HYBRID_STROBE_SPECS[modelId];
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const pivotY = spec.isBarMover ? 0.24 : 0.32;
  const yokeBaseGeo = createBeveledChassisGeometry(spec.width * 0.72, 0.062, 0.2, 0.01);
  const yokeBase = new THREE.Mesh(yokeBaseGeo, SHARED_POWDER_COAT_MAT);
  yokeBase.position.set(0, 0.03, 0);
  attachRiggingClamps(root, [-spec.width * 0.24, spec.width * 0.24], 0.004, 0, disposables, true);
  const armGeo = createSculptedYokeArmGeometry(0.14, pivotY, 0.055);
  for (const ax of [-spec.width / 2 - 0.032, spec.width / 2 + 0.032]) {
    const arm = new THREE.Mesh(armGeo, SHARED_ANODIZED_BLACK_MAT);
    arm.position.set(ax, 0.035, 0);
    root.add(arm);
  }
  root.add(yokeBase);
  disposables.push(yokeBaseGeo, armGeo);

  const tiltHead = new THREE.Group();
  tiltHead.position.set(0, pivotY, 0);
  root.add(tiltHead);

  const bodyGeo = createBeveledChassisGeometry(spec.width, spec.height, spec.depth, 0.014);
  const body = new THREE.Mesh(bodyGeo, SHARED_POWDER_COAT_MAT);
  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width + 0.018, spec.height + 0.018, 0.026),
    SHARED_BRUSHED_ALU_MAT
  );
  bezel.position.set(0, 0, spec.depth / 2 - 0.012);
  const rearSink = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width * 0.88, spec.height * 0.78, 0.028),
    SHARED_HEATSINK_MAT
  );
  rearSink.position.set(0, 0, -spec.depth / 2 - 0.01);
  tiltHead.add(body, bezel, rearSink);
  attachRearNeutrikPanel(tiltHead, spec.width * 0.48, 0, -spec.depth / 2 - 0.024, disposables, 0.85);
  // Rubber shock-mount corner bumpers (GLP JDC1/JDC2 tour look)
  const cornerBumperGeo = new THREE.BoxGeometry(0.048, 0.048, spec.depth + 0.016);
  for (const cx of [-spec.width / 2 + 0.012, spec.width / 2 - 0.012]) {
    for (const cy of [-spec.height / 2 + 0.012, spec.height / 2 - 0.012]) {
      const bumper = new THREE.Mesh(cornerBumperGeo, SHARED_RUBBER_MAT);
      bumper.position.set(cx, cy, 0);
      tiltHead.add(bumper);
    }
  }
  disposables.push(bodyGeo, bezel.geometry, rearSink.geometry, cornerBumperGeo);

  // Recessed chrome reflector trough + central white xenon strobe tube
  const troughMesh = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width * 0.88, spec.isBarMover ? 0.04 : 0.092, 0.022),
    SHARED_CHROME_REFLECTOR_MAT
  );
  troughMesh.position.set(0, 0, spec.depth / 2 + 0.002);
  if (spec.isBarMover) troughMesh.visible = false;
  const tubeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, toneMapped: false });
  const tubeMesh = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width * 0.84, spec.isBarMover ? 0.03 : 0.068, 0.036),
    tubeMat
  );
  tubeMesh.position.set(0, 0, spec.depth / 2 + 0.012);
  if (spec.isBarMover) tubeMesh.visible = false;
  tiltHead.add(troughMesh, tubeMesh);
  disposables.push(troughMesh.geometry, tubeMesh.geometry, tubeMat);

  // RGB Pixel Chase Plate Cells (1 InstancedMesh draw call)
  const cells = spec.rgbCells;
  const cols = spec.isBarMover ? cells : Math.max(4, Math.floor(cells / 2));
  const cellGeo = new THREE.BoxGeometry(
    Math.min(0.11, (spec.width * 0.86) / cols) * 0.84,
    spec.isBarMover ? 0.095 : 0.085,
    0.035
  );
  const cellMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const cellInst = new THREE.InstancedMesh(cellGeo, cellMat, cells);
  cellInst.frustumCulled = false;

  for (let i = 0; i < cells; i++) {
    if (spec.isBarMover) {
      const u = cells > 1 ? i / (cells - 1) - 0.5 : 0;
      _pos.set(u * spec.width * 0.88, 0, spec.depth / 2 + 0.015);
    } else {
      const row = i < cols ? 1 : -1;
      const col = i < cols ? i : i - cols;
      const u = cols > 1 ? col / (cols - 1) - 0.5 : 0;
      _pos.set(u * spec.width * 0.82, row * (spec.height * 0.27), spec.depth / 2 + 0.012);
    }
    _quat.identity();
    _scale.set(1, 1, 1);
    _mat4.compose(_pos, _quat, _scale);
    cellInst.setMatrixAt(i, _mat4);
    cellInst.setColorAt(i, _colA.setHex(0x0a0d14));
  }
  cellInst.instanceMatrix.needsUpdate = true;
  if (cellInst.instanceColor) cellInst.instanceColor.needsUpdate = true;
  tiltHead.add(cellInst);
  disposables.push(cellGeo, cellMat);

  // Optional Instanced Aerial Beams for Robe Tetra2 / TetraX
  let beamInst: THREE.InstancedMesh | null = null;
  let beamMat: THREE.ShaderMaterial | null = null;
  let beamColorAttr: THREE.InstancedBufferAttribute | null = null;
  let beamIntAttr: THREE.InstancedBufferAttribute | null = null;
  let beamColorArr: Float32Array | null = null;
  let beamIntArr: Float32Array | null = null;

  if (spec.hasBeams) {
    const rayGeo = new THREE.CylinderGeometry(0.11, 0.032, 1, 8, 1, true);
    rayGeo.translate(0, 0.5, 0);
    beamColorArr = new Float32Array(cells * 3);
    beamIntArr = new Float32Array(cells);
    beamColorAttr = new THREE.InstancedBufferAttribute(beamColorArr, 3);
    beamIntAttr = new THREE.InstancedBufferAttribute(beamIntArr, 1);
    beamColorAttr.setUsage(THREE.DynamicDrawUsage);
    beamIntAttr.setUsage(THREE.DynamicDrawUsage);
    rayGeo.setAttribute('aBeamColor', beamColorAttr);
    rayGeo.setAttribute('aBeamIntensity', beamIntAttr);
    beamMat = createInstancedLaserBeamMaterial();
    beamInst = new THREE.InstancedMesh(rayGeo, beamMat, cells);
    beamInst.frustumCulled = false;
    beamInst.visible = false;
    beamInst.userData.excludeFromBounds = true;
    tiltHead.add(beamInst);
    disposables.push(rayGeo, beamMat);
  }

  // Intense strobe flash halo sprite
  const flareMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flare = new THREE.Sprite(flareMat);
  flare.position.set(0, 0, spec.depth / 2 + 0.09);
  flare.scale.set(spec.width * 1.45, spec.height * 1.65, 1);
  flare.visible = false;
  flare.userData.excludeFromBounds = true;
  tiltHead.add(flare);
  disposables.push(flareMat);

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-spec.width / 2 - 0.04, 0, -spec.depth / 2),
    new THREE.Vector3(spec.width / 2 + 0.04, pivotY + spec.height / 2 + 0.04, spec.depth / 2)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachStandardHitbox(
    root,
    data.id,
    spec.width + 0.1,
    pivotY + spec.height / 2 + 0.08,
    spec.depth + 0.1,
    pivotY * 0.75
  );
  disposables.push(hitMat, wireMat);

  let wasStrobeActive = true;

  return {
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
    update(time, _d, cs, audio, lightPrimary, lightSecondary, idx) {
      const { active, dim, cal } = getLightingFixtureActive(data, cs);
      if (!active) {
        if (wasStrobeActive) {
          wasStrobeActive = false;
          tubeMat.color.setHex(0x0f172a);
          _colA.setHex(0x0a0d14);
          for (let i = 0; i < cells; i++) cellInst.setColorAt(i, _colA);
          if (cellInst.instanceColor) cellInst.instanceColor.needsUpdate = true;
          if (beamInst) beamInst.visible = false;
          flare.visible = false;
        }
        return;
      }
      wasStrobeActive = true;

      const wallNow = performance.now() * 0.001;
      const speed = 0.8 + cs.movementSpeed * 4.2;
      const madrixBoost = cs.madrixActive ? 1.45 : 1.0;
      const phaseBase = time * speed * madrixBoost + idx * 0.45;

      // Tilt movement
      if (spec.continuousSpin) {
        tiltHead.rotation.x = cs.manualTiltHold
          ? (cs.manualTiltHeight - 0.5) * Math.PI + cal.tiltOffset
          : phaseBase * 1.1 + cal.tiltOffset;
      } else {
        const sweep = !cs.manualTiltHold && cs.verticalSweep ? Math.sin(phaseBase * 0.9) * 0.5 : 0;
        const aim =
          (cs.manualTiltHeight - 0.5) * 0.95 - cs.moverTiltOffset * 0.75 + cal.tiltOffset * 0.85;
        tiltHead.rotation.x = THREE.MathUtils.clamp(aim + sweep, -1.25, 1.25);
      }

      // Strobe / Blinder burst on center xenon strip
      const strobeFlash = cs.manualStrobeHold
        ? Math.sin(wallNow * 52 + idx * 0.8) > 0
          ? 2.2
          : 0.04
        : cs.manualBlinderHold
        ? 1.85
        : audio.kickHit
        ? 1.5
        : 0.16 * (0.6 + 0.4 * Math.sin(phaseBase * 3.0));

      if (!spec.isBarMover) {
        const tubeCol = cs.manualBlinderHold ? _colWarm : _colWhite;
        tubeMat.color.copy(tubeCol).multiplyScalar(Math.min(2.6, dim * strobeFlash));
      }

      flare.visible = dim > 0.05;
      if (cs.manualStrobeHold || cs.manualBlinderHold) {
        flareMat.color.copy(cs.manualBlinderHold ? _colWarm : _colWhite);
        flareMat.opacity = Math.min(0.85, strobeFlash * dim * 0.42);
      } else {
        flareMat.color.copy(lightPrimary);
        flareMat.opacity = Math.min(0.4, dim * 0.24);
      }

      if (beamInst && beamMat && beamColorArr && beamIntArr && beamColorAttr && beamIntAttr) {
        beamInst.visible = true;
        beamMat.uniforms.uHaze.value = cs.hazeDensity;
        beamMat.uniforms.uOverdrive.value = cs.manualBlinderHold || cs.manualStrobeHold ? 0.9 : 0;
      }

      const thickness = THREE.MathUtils.clamp(cs.beamZoom * cal.beamThickness, 0.45, 2.5);
      const spreadMul = 0.25 + (cs.beamSpread ?? 0.5) * 1.1;

      for (let i = 0; i < cells; i++) {
        const u = cells > 1 ? i / (cells - 1) : 0.5;
        const chaseVal =
          cs.madrixActive || cs.movementPreset === 'tilt_wave' || cs.movementPreset === 'sweep' || cs.prismGobo
            ? 0.2 + Math.max(0, Math.sin(u * Math.PI * 3.2 - phaseBase * 2.8)) * 1.1
            : 0.65 + 0.35 * Math.sin(u * Math.PI * 2 + phaseBase);

        if (cs.manualStrobeHold && Math.sin(wallNow * 48 + i) > 0.2) {
          _colA.copy(_colWhite);
        } else if (cs.manualBlinderHold) {
          _colA.copy(_colWarm);
        } else if (cs.madrixActive) {
          _colA.setHSL((((u * 0.65 + time * 0.35 + idx * 0.1) % 1) + 1) % 1, 0.96, 0.56);
        } else {
          _colA.copy(i % 2 === 0 ? lightPrimary : lightSecondary);
        }

        const cBri = Math.min(2.2, dim * chaseVal * (0.9 + audio.high * 0.5));
        _colB.copy(_colA).multiplyScalar(cBri);
        cellInst.setColorAt(i, _colB);

        if (beamInst && beamColorArr && beamIntArr) {
          _pos.set((u - 0.5) * (spec.width * 0.88), 0, spec.depth / 2 + 0.03);
          const fanYaw = (u - 0.5) * 0.3 * spreadMul;
          _euler.set(Math.PI / 2, 0, -fanYaw, 'YXZ');
          _quat.setFromEuler(_euler);
          _scale.set(thickness, spec.beamLength, thickness);
          _mat4.compose(_pos, _quat, _scale);
          beamInst.setMatrixAt(i, _mat4);
          beamColorArr[i * 3] = _colA.r;
          beamColorArr[i * 3 + 1] = _colA.g;
          beamColorArr[i * 3 + 2] = _colA.b;
          beamIntArr[i] = Math.min(1.15, cBri * 0.55);
        }
      }
      if (cellInst.instanceColor) cellInst.instanceColor.needsUpdate = true;
      if (beamInst && beamColorAttr && beamIntAttr) {
        beamInst.instanceMatrix.needsUpdate = true;
        beamColorAttr.needsUpdate = true;
        beamIntAttr.needsUpdate = true;
      }
    },
    dispose() {
      cellInst.dispose();
      beamInst?.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

// ==================== 3. KINETIC & WINCH SYSTEMS ====================
export function buildKineticSystemFixture(
  modelId: KineticSystemId,
  data: VoxelBlock,
  glowTex: THREE.Texture
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);
  const disposables: Array<{ dispose: () => void }> = [];

  if (modelId === 'madrix_pixel_ctrl') {
    const chassisGeo = createBeveledChassisGeometry(0.54, 0.24, 0.38, 0.012);
    const chassis = new THREE.Mesh(chassisGeo, SHARED_POWDER_COAT_MAT);
    chassis.position.set(0, 0.12, 0);
    const facePlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.025), SHARED_BRUSHED_ALU_MAT);
    facePlate.position.set(0, 0.12, 0.195);
    const oledTex = createDmxOledTexture('MADRIX • 16U');
    const oledMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: oledTex,
      emissiveMap: oledTex,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.16,
    });
    const oled = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.085), oledMat);
    oled.position.set(-0.14, 0.12, 0.21);
    attachTouringSideHandles(root, 0.28, 0.12, 0.18);
    attachRearNeutrikPanel(root, 0.42, 0.12, -0.192, disposables, 0.9);

    const LED_COUNT = 12;
    const ledGeo = new THREE.BoxGeometry(0.018, 0.04, 0.014);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const ledInst = new THREE.InstancedMesh(ledGeo, ledMat, LED_COUNT);
    for (let i = 0; i < LED_COUNT; i++) {
      _pos.set(-0.01 + i * 0.022, 0.12, 0.212);
      _quat.identity();
      _scale.set(1, 1, 1);
      _mat4.compose(_pos, _quat, _scale);
      ledInst.setMatrixAt(i, _mat4);
      ledInst.setColorAt(i, _colA.setHex(0x065f46));
    }
    ledInst.instanceMatrix.needsUpdate = true;
    if (ledInst.instanceColor) ledInst.instanceColor.needsUpdate = true;

    root.add(chassis, facePlate, oled, ledInst);
    root.userData.localSolidBox = new THREE.Box3(
      new THREE.Vector3(-0.28, 0, -0.20),
      new THREE.Vector3(0.28, 0.25, 0.21)
    );
    const { hitBox, highlightWire, hitMat, wireMat } = attachStandardHitbox(
      root,
      data.id,
      0.58,
      0.28,
      0.42,
      0.14
    );
    disposables.push(
      chassisGeo,
      facePlate.geometry,
      oledTex,
      oled.geometry,
      oledMat,
      ledGeo,
      ledMat,
      hitMat,
      wireMat
    );

    let wasMadrixActive = true;
    return {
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
      update(time, _d, cs) {
        const active = cs.masterPower && !cs.momentaryBlackoutHold;
        if (!active) {
          if (wasMadrixActive) {
            wasMadrixActive = false;
            oledMat.emissive.setHex(0x000000);
            oledMat.emissiveIntensity = 0;
            _colA.setHex(0x052e16);
            for (let i = 0; i < LED_COUNT; i++) {
              ledInst.setColorAt(i, _colA);
            }
            if (ledInst.instanceColor) ledInst.instanceColor.needsUpdate = true;
          }
          return;
        }
        wasMadrixActive = true;
        oledMat.emissive.setHex(0x10b981);
        oledMat.emissiveIntensity = 0.95 * cs.masterDimmer;
        for (let i = 0; i < LED_COUNT; i++) {
          const hue = (((time * 0.6 + i / LED_COUNT) % 1) + 1) % 1;
          const pulse = 0.45 + 0.55 * Math.sin(time * 8.0 - i * 0.7);
          _colA.setHSL(hue, 0.95, 0.55).multiplyScalar(0.7 + pulse * 0.9);
          ledInst.setColorAt(i, _colA);
        }
        if (ledInst.instanceColor) ledInst.instanceColor.needsUpdate = true;
      },
      dispose() {
        ledInst.dispose();
        for (const d of disposables) d.dispose();
      },
    };
  }

  if (modelId === 'kinetic_truss_tri') {
    return buildKineticTrussTri(data, glowTex);
  }

  // Kinetic Lights (Kinesys) — 5-drop DMX winch bar with beveled powder-coat chassis, brushed drums & clamps
  const barGeo = createBeveledChassisGeometry(1.18, 0.14, 0.2, 0.012);
  const bar = new THREE.Mesh(barGeo, SHARED_POWDER_COAT_MAT);
  bar.position.set(0, 0.1, 0);
  const faceTrim = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.045, 0.014), SHARED_BRUSHED_ALU_MAT);
  faceTrim.position.set(0, 0.1, 0.102);
  attachRiggingClamps(root, [-0.42, 0.42], 0.175, 0, disposables, false);
  attachRearNeutrikPanel(root, 0.42, 0.1, -0.102, disposables, 0.75);
  root.add(bar, faceTrim);
  disposables.push(barGeo, faceTrim.geometry);

  const DROPS = 5;
  const cableGeo = new THREE.CylinderGeometry(0.006, 0.006, 1, 6);
  cableGeo.translate(0, -0.5, 0); // extends downward from Y=0
  const cableInst = new THREE.InstancedMesh(cableGeo, SHARED_STEEL_MAT, DROPS);
  cableInst.frustumCulled = false;

  const sphereGeo = new THREE.SphereGeometry(0.11, 14, 10);
  const sphereMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const sphereInst = new THREE.InstancedMesh(sphereGeo, sphereMat, DROPS);
  sphereInst.frustumCulled = false;

  const glowSprites: THREE.Sprite[] = [];
  const glowMats: THREE.SpriteMaterial[] = [];
  for (let i = 0; i < DROPS; i++) {
    const sm = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x00f0ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(sm);
    sp.scale.setScalar(0.58);
    sp.visible = false;
    sp.userData.excludeFromBounds = true;
    root.add(sp);
    glowMats.push(sm);
    glowSprites.push(sp);
    disposables.push(sm);
  }

  root.add(cableInst, sphereInst);
  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.6, 0, -0.12),
    new THREE.Vector3(0.6, 0.24, 0.12)
  );
  const { hitBox, highlightWire, hitMat, wireMat } = attachStandardHitbox(
    root,
    data.id,
    1.2,
    0.26,
    0.24,
    0.12
  );
  disposables.push(cableGeo, sphereGeo, sphereMat, hitMat, wireMat);

  return {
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
    update(time, _d, cs, audio, lightPrimary, lightSecondary, idx) {
      const { active, dim, cal } = getLightingFixtureActive(data, cs);
      const speed = 0.6 + cs.movementSpeed * 2.8;
      const baseDepth = 0.8 + (1 - cs.manualTiltHeight) * 2.1 + cal.tiltOffset * 0.7;

      for (let i = 0; i < DROPS; i++) {
        const u = i / (DROPS - 1);
        const xOff = (u - 0.5) * 0.96;
        const wave = Math.sin(time * speed + u * Math.PI * 2 + idx * 0.6) * 0.75;
        const dropLen = THREE.MathUtils.clamp(baseDepth + wave, 0.35, 3.6);

        // Update winch drop cable
        _pos.set(xOff, 0.03, 0);
        _quat.identity();
        _scale.set(1, dropLen, 1);
        _mat4.compose(_pos, _quat, _scale);
        cableInst.setMatrixAt(i, _mat4);

        // Update RGB orb at end of cable
        const orbY = 0.03 - dropLen;
        _pos.set(xOff, orbY, 0);
        _scale.setScalar(1);
        _mat4.compose(_pos, _quat, _scale);
        sphereInst.setMatrixAt(i, _mat4);

        if (!active) {
          sphereInst.setColorAt(i, _colA.setHex(0x1e293b));
          glowSprites[i].visible = false;
        } else {
          if (cs.madrixActive) {
            _colA.setHSL((((u + time * 0.3) % 1) + 1) % 1, 0.96, 0.56);
          } else {
            _colA.copy(i % 2 === 0 ? lightPrimary : lightSecondary);
          }
          const bri = Math.min(2.1, dim * (0.95 + audio.bass * 0.5));
          _colB.copy(_colA).multiplyScalar(bri);
          sphereInst.setColorAt(i, _colB);
          glowSprites[i].position.set(xOff, orbY, 0);
          glowSprites[i].visible = true;
          glowMats[i].color.copy(_colA);
          glowMats[i].opacity = Math.min(0.68, dim * 0.42);
        }
      }
      cableInst.instanceMatrix.needsUpdate = true;
      sphereInst.instanceMatrix.needsUpdate = true;
      if (sphereInst.instanceColor) sphereInst.instanceColor.needsUpdate = true;
    },
    dispose() {
      cableInst.dispose();
      sphereInst.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

// ==================== 4. CONTROL SYSTEMS & SOFTWARE HUBS ====================
const CONTROL_HUB_META: Record<
  ControlSystemId,
  { label: string; accent: string; kind: 'box' | 'laptop' | 'console' }
> = {
  pangolin_fb4: { label: 'FB4 NET', accent: '#22d3ee', kind: 'box' },
  pangolin_beyond: { label: 'BEYOND 3D', accent: '#38bdf8', kind: 'laptop' },
  pangolin_quickshow: { label: 'QUICKSHOW', accent: '#34d399', kind: 'laptop' },
  ma_grandma3: { label: 'grandMA3', accent: '#fbbf24', kind: 'console' },
  chamsys_magicq: { label: 'MagicQ', accent: '#a78bfa', kind: 'console' },
  avolites_titan: { label: 'Avo TITAN', accent: '#fb7185', kind: 'console' },
  resolume_arena: { label: 'RESOLUME', accent: '#e879f9', kind: 'laptop' },
};

export function buildControlHubFixture(
  modelId: ControlSystemId,
  data: VoxelBlock
): VoxelBlockInstance {
  const meta = CONTROL_HUB_META[modelId];
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);
  const disposables: Array<{ dispose: () => void }> = [];

  const scrTex = createControlConsoleUiTexture(modelId);
  const scrMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: scrTex,
    emissiveMap: scrTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.45,
    roughness: 0.14,
  });

  if (meta.kind === 'box') {
    // Pangolin FB4 Touring Interface Box: brushed anodized shell, OLED readout, EtherCON + ILDA ports
    const boxGeo = createBeveledChassisGeometry(0.46, 0.22, 0.34, 0.014);
    const box = new THREE.Mesh(boxGeo, SHARED_ANODIZED_BLACK_MAT);
    box.position.set(0, 0.11, 0);
    const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.016), SHARED_BRUSHED_ALU_MAT);
    frontTrim.position.set(0, 0.11, 0.168);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.12), scrMat);
    scr.position.set(-0.05, 0.115, 0.178);
    const portGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.018, 10);
    portGeo.rotateX(Math.PI / 2);
    const portA = new THREE.Mesh(portGeo, SHARED_STEEL_MAT);
    portA.position.set(0.14, 0.14, 0.176);
    const portB = new THREE.Mesh(portGeo, SHARED_BRASS_MAT);
    portB.position.set(0.14, 0.085, 0.176);
    root.add(box, frontTrim, scr, portA, portB);
    attachRearNeutrikPanel(root, 0.36, 0.11, -0.172, disposables, 0.9);
    root.userData.localSolidBox = new THREE.Box3(
      new THREE.Vector3(-0.24, 0, -0.18),
      new THREE.Vector3(0.24, 0.23, 0.18)
    );
    disposables.push(boxGeo, frontTrim.geometry, scr.geometry, portGeo);
  } else if (meta.kind === 'laptop') {
    // Pro VJ / Laser Workstation Laptop (Resolume Arena / Pangolin QuickShow / Beyond)
    const deskGeo = createBeveledChassisGeometry(0.72, 0.056, 0.48, 0.01);
    const desk = new THREE.Mesh(deskGeo, SHARED_BRUSHED_ALU_MAT);
    desk.position.set(0, 0.032, 0);
    const keyWell = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.008, 0.20), SHARED_DARK_MAT);
    keyWell.position.set(0, 0.058, -0.02);
    const trackpad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.006, 0.13), SHARED_ANODIZED_BLACK_MAT);
    trackpad.position.set(0, 0.059, 0.155);
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.56, 10), SHARED_DARK_MAT);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(0, 0.06, -0.21);
    const lidGeo = createBeveledChassisGeometry(0.68, 0.41, 0.022, 0.006);
    const lid = new THREE.Mesh(lidGeo, SHARED_ANODIZED_BLACK_MAT);
    lid.position.set(0, 0.255, -0.21);
    lid.rotation.x = -0.18;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.63, 0.36), scrMat);
    scr.position.set(0, 0.255, -0.197);
    scr.rotation.x = -0.18;
    root.add(desk, keyWell, trackpad, hinge, lid, scr);
    root.userData.localSolidBox = new THREE.Box3(
      new THREE.Vector3(-0.37, 0, -0.25),
      new THREE.Vector3(0.37, 0.48, 0.25)
    );
    disposables.push(deskGeo, keyWell.geometry, trackpad.geometry, hinge.geometry, lidGeo, scr.geometry);
  } else {
    // Full Flagship Pro FOH Lighting Console (grandMA3 Full-Size / ChamSys MagicQ MQ500 / Avolites Diamond 9)
    const baseGeo = createBeveledChassisGeometry(0.98, 0.13, 0.56, 0.016);
    const base = new THREE.Mesh(baseGeo, SHARED_POWDER_COAT_MAT);
    base.position.set(0, 0.07, 0);
    // Front padded wrist/palm rest
    const wristRest = new THREE.Mesh(
      createBeveledChassisGeometry(0.96, 0.038, 0.065, 0.012),
      SHARED_RUBBER_MAT
    );
    wristRest.position.set(0, 0.135, 0.245);
    // Brushed face deck plate
    const deckPlate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.012, 0.42), SHARED_ANODIZED_BLACK_MAT);
    deckPlate.position.set(0, 0.136, 0.01);
    // Tilted dual-monitor motor wing
    const screenHood = new THREE.Mesh(
      createBeveledChassisGeometry(0.94, 0.34, 0.055, 0.01),
      SHARED_POWDER_COAT_MAT
    );
    screenHood.position.set(0, 0.285, -0.205);
    screenHood.rotation.x = -0.24;
    const scrL = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.27), scrMat);
    scrL.position.set(-0.225, 0.285, -0.175);
    scrL.rotation.x = -0.24;
    const scrR = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.27), scrMat);
    scrR.position.set(0.225, 0.285, -0.175);
    scrR.rotation.x = -0.24;

    // 10 Motorized 100mm Fader Channels + Silver Fader Caps + Glowing Executor Keys
    const accentHex = new THREE.Color(meta.accent).getHex();
    const faderMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: accentHex,
      emissiveIntensity: 0.55,
    });
    const slotGeo = new THREE.BoxGeometry(0.01, 0.008, 0.11);
    const capGeo = new THREE.BoxGeometry(0.022, 0.016, 0.028);
    const keyGeo = new THREE.BoxGeometry(0.024, 0.01, 0.018);
    for (let f = 0; f < 10; f++) {
      const fx = -0.40 + f * 0.052;
      const slot = new THREE.Mesh(slotGeo, SHARED_DARK_MAT);
      slot.position.set(fx, 0.144, 0.09);
      const fz = 0.05 + ((f * 3) % 5) * 0.018;
      const cap = new THREE.Mesh(capGeo, SHARED_BRUSHED_ALU_MAT);
      cap.position.set(fx, 0.152, fz);
      const key = new THREE.Mesh(keyGeo, faderMat);
      key.position.set(fx, 0.144, 0.17);
      root.add(slot, cap, key);
    }

    // 5 Dual-Encoder Wheels + Programming Numpad + Level Trackball
    const encGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.018, 12);
    for (let e = 0; e < 5; e++) {
      const enc = new THREE.Mesh(encGeo, SHARED_BRUSHED_ALU_MAT);
      enc.position.set(-0.34 + e * 0.075, 0.148, -0.045);
      root.add(enc);
    }
    const masterWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 14), SHARED_BRASS_MAT);
    masterWheel.rotation.z = Math.PI / 2;
    masterWheel.position.set(0.24, 0.15, 0.08);
    const trackball = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), SHARED_STEEL_MAT);
    trackball.position.set(0.36, 0.146, 0.12);
    // Gooseneck work lamp arching over rear wing
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.22, 6), SHARED_STEEL_MAT);
    lampStem.position.set(0.41, 0.44, -0.18);
    lampStem.rotation.x = 0.45;
    const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.015, 0.022), faderMat);
    lampHead.position.set(0.41, 0.52, -0.11);

    root.add(base, wristRest, deckPlate, screenHood, scrL, scrR, masterWheel, trackball, lampStem, lampHead);
    attachRearNeutrikPanel(root, 0.65, 0.07, -0.282, disposables, 1.0);
    attachTouringSideHandles(root, 0.49, 0.07, 0);
    root.userData.localSolidBox = new THREE.Box3(
      new THREE.Vector3(-0.49, 0, -0.29),
      new THREE.Vector3(0.49, 0.52, 0.29)
    );
    disposables.push(
      baseGeo,
      wristRest.geometry,
      deckPlate.geometry,
      screenHood.geometry,
      scrL.geometry,
      scrR.geometry,
      faderMat,
      slotGeo,
      capGeo,
      keyGeo,
      encGeo,
      masterWheel.geometry,
      trackball.geometry,
      lampStem.geometry,
      lampHead.geometry
    );
  }

  const { hitBox, highlightWire, hitMat, wireMat } = attachStandardHitbox(
    root,
    data.id,
    meta.kind === 'box' ? 0.48 : meta.kind === 'laptop' ? 0.74 : 0.98,
    0.46,
    meta.kind === 'box' ? 0.36 : 0.58,
    0.23
  );
  disposables.push(scrTex, scrMat, hitMat, wireMat);

  return {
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
    update(time, _d, cs) {
      const isSelectedMode = cs.activeControlMode === modelId;
      const active = cs.masterPower && !cs.momentaryBlackoutHold;
      scrMat.emissiveIntensity = isSelectedMode
        ? 1.55 + Math.sin(time * 5) * 0.25
        : active
        ? 1.05
        : 0.35;
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

// ==================== 5. KINESYS LED TRIANGLE POD ====================
export function buildKineticTrussTri(
  data: VoxelBlock,
  glowTex: THREE.Texture
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);
  const disposables: Array<{ dispose: () => void }> = [];

  // Overhead 3-point winch spreader truss bar
  const topBarGeo = createBeveledChassisGeometry(1.76, 0.14, 0.22, 0.012);
  const topBar = new THREE.Mesh(topBarGeo, SHARED_POWDER_COAT_MAT);
  topBar.position.set(0, 0.1, 0.32);
  const spineBarGeo = createBeveledChassisGeometry(0.22, 0.14, 1.18, 0.012);
  const spineBar = new THREE.Mesh(spineBarGeo, SHARED_ANODIZED_BLACK_MAT);
  spineBar.position.set(0, 0.1, -0.2);
  attachRiggingClamps(root, [-0.68, 0.68], 0.175, 0.32, disposables, false);
  attachRiggingClamps(root, [0], 0.175, -0.68, disposables, false);
  attachRearNeutrikPanel(root, 0.42, 0.1, -0.792, disposables, 0.8);
  root.add(topBar, spineBar);
  disposables.push(topBarGeo, spineBarGeo);

  // 3 Tension Winch Cables (unit cylinder along +Y, oriented dynamically each frame)
  const CABLES = 3;
  const cableGeo = new THREE.CylinderGeometry(0.007, 0.007, 1, 6);
  cableGeo.translate(0, 0.5, 0);
  const cableInst = new THREE.InstancedMesh(cableGeo, SHARED_STEEL_MAT, CABLES);
  cableInst.frustumCulled = false;
  root.add(cableInst);
  disposables.push(cableGeo);

  // Suspended 2.2m Equilateral Aluminum Triangle Truss Pod
  const triGroup = new THREE.Group();
  triGroup.position.set(0, -1.65, 0);
  root.add(triGroup);

  const rCorner = 1.24;
  const cornerLocal: THREE.Vector3[] = [
    new THREE.Vector3(0, 0, -rCorner),
    new THREE.Vector3(rCorner * Math.sin(Math.PI / 3), 0, rCorner * 0.5),
    new THREE.Vector3(-rCorner * Math.sin(Math.PI / 3), 0, rCorner * 0.5),
  ];
  const barAnchors: THREE.Vector3[] = [
    new THREE.Vector3(0, 0.03, -0.78),
    new THREE.Vector3(0.82, 0.03, 0.32),
    new THREE.Vector3(-0.82, 0.03, 0.32),
  ];

  // Open double-rail aluminum triangle frame + 3 steel corner coupler nodes
  const railGeo = new THREE.CylinderGeometry(0.026, 0.026, 1, 8);
  const couplerGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.18, 6);
  const lensPodGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.1, 10);
  for (let side = 0; side < 3; side++) {
    const a = cornerLocal[side];
    const b = cornerLocal[(side + 1) % 3];
    _dirVec.copy(b).sub(a);
    const segLen = _dirVec.length();
    _dirVec.divideScalar(segLen);
    _quat.setFromUnitVectors(_upAxis, _dirVec);

    for (const dy of [-0.055, 0.055]) {
      const rail = new THREE.Mesh(railGeo, SHARED_ALUMINUM_TRUSS_MAT);
      rail.position.copy(a).add(b).multiplyScalar(0.5);
      rail.position.y += dy;
      rail.quaternion.copy(_quat);
      rail.scale.set(1, segLen, 1);
      triGroup.add(rail);
    }

    const coupler = new THREE.Mesh(couplerGeo, SHARED_STEEL_MAT);
    coupler.position.copy(a);
    const pod = new THREE.Mesh(lensPodGeo, SHARED_DARK_MAT);
    pod.position.set(a.x, -0.09, a.z);
    triGroup.add(coupler, pod);
  }
  disposables.push(railGeo, couplerGeo, lensPodGeo);

  // 24 Instanced RGB Pixel LED Tubes around the Triangle Perimeter
  const PX_TOTAL = 24;
  const pxGeo = new THREE.BoxGeometry(0.18, 0.055, 0.065);
  const pxMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const pxInst = new THREE.InstancedMesh(pxGeo, pxMat, PX_TOTAL);
  pxInst.frustumCulled = false;

  let pCursor = 0;
  for (let side = 0; side < 3; side++) {
    const a = cornerLocal[side];
    const b = cornerLocal[(side + 1) % 3];
    _dirVec.copy(b).sub(a).normalize();
    const yaw = Math.atan2(_dirVec.x, _dirVec.z) + Math.PI / 2;
    for (let k = 0; k < 8; k++) {
      const t = (k + 0.5) / 8;
      _pos.copy(a).lerp(b, t);
      _pos.y = -0.065;
      _euler.set(0, yaw, 0);
      _quat.setFromEuler(_euler);
      _scale.set(1, 1, 1);
      _mat4.compose(_pos, _quat, _scale);
      pxInst.setMatrixAt(pCursor, _mat4);
      pxInst.setColorAt(pCursor, _colA.setHex(0x0a0d14));
      pCursor++;
    }
  }
  pxInst.instanceMatrix.needsUpdate = true;
  if (pxInst.instanceColor) pxInst.instanceColor.needsUpdate = true;
  triGroup.add(pxInst);
  disposables.push(pxGeo, pxMat);

  // 3 Corner Volumetric Sharp Beams shooting downward from vertices
  const beamGeo = new THREE.CylinderGeometry(0.48, 0.06, 1, 10, 1, true);
  beamGeo.translate(0, 0.5, 0);
  const beamColorArr = new Float32Array(3 * 3);
  const beamIntArr = new Float32Array(3);
  const beamColorAttr = new THREE.InstancedBufferAttribute(beamColorArr, 3);
  const beamIntAttr = new THREE.InstancedBufferAttribute(beamIntArr, 1);
  beamColorAttr.setUsage(THREE.DynamicDrawUsage);
  beamIntAttr.setUsage(THREE.DynamicDrawUsage);
  beamGeo.setAttribute('aBeamColor', beamColorAttr);
  beamGeo.setAttribute('aBeamIntensity', beamIntAttr);
  const beamMat = createInstancedLaserBeamMaterial();
  const beamInst = new THREE.InstancedMesh(beamGeo, beamMat, 3);
  beamInst.frustumCulled = false;
  beamInst.visible = false;
  beamInst.userData.excludeFromBounds = true;
  triGroup.add(beamInst);
  disposables.push(beamGeo, beamMat);

  // Center pod glow sprite
  const flareMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x00f0ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flare = new THREE.Sprite(flareMat);
  flare.position.set(0, -0.1, 0);
  flare.scale.set(1.85, 1.85, 1);
  flare.visible = false;
  flare.userData.excludeFromBounds = true;
  triGroup.add(flare);
  disposables.push(flareMat);

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.92, 0, -0.82),
    new THREE.Vector3(0.92, 0.24, 0.45)
  );
  const { hitBox, highlightWire, hitMat, wireMat } = attachStandardHitbox(
    root,
    data.id,
    1.86,
    0.28,
    1.3,
    0.12
  );
  disposables.push(hitMat, wireMat);

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 1.86,
    boxH: 0.28,
    boxD: 1.3,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, _d, cs, audio, lightPrimary, lightSecondary, idx) {
      const { active, dim, cal } = getLightingFixtureActive(data, cs);
      const speed = 0.65 + cs.movementSpeed * 2.4;
      const baseDepth = 1.0 + (1 - cs.manualTiltHeight) * 2.1 + cal.tiltOffset * 0.7;
      const waveY = Math.sin(time * speed + idx * 0.8) * 0.48;
      const tiltX = Math.sin(time * speed * 0.8 + idx) * 0.28 + cal.tiltOffset * 0.35;
      const tiltZ = Math.cos(time * speed * 0.65 + idx * 1.3) * 0.28 + cal.panOffset * 0.35;

      triGroup.position.set(0, -THREE.MathUtils.clamp(baseDepth + waveY, 0.65, 3.6), 0);
      triGroup.rotation.set(tiltX, Math.sin(time * 0.4 + idx) * 0.3, tiltZ);
      triGroup.updateMatrix();

      // Connect 3 tension cables cleanly to the 3 pitching corners
      for (let i = 0; i < 3; i++) {
        _anchorPt.copy(barAnchors[i]);
        _targetPt.copy(cornerLocal[i]).applyMatrix4(triGroup.matrix);
        _dirVec.copy(_targetPt).sub(_anchorPt);
        const len = Math.max(0.05, _dirVec.length());
        _dirVec.divideScalar(len);
        _quat.setFromUnitVectors(_upAxis, _dirVec);
        _scale.set(1, len, 1);
        _mat4.compose(_anchorPt, _quat, _scale);
        cableInst.setMatrixAt(i, _mat4);
      }
      cableInst.instanceMatrix.needsUpdate = true;

      if (!active) {
        for (let i = 0; i < PX_TOTAL; i++) pxInst.setColorAt(i, _colA.setHex(0x0a0d14));
        if (pxInst.instanceColor) pxInst.instanceColor.needsUpdate = true;
        beamInst.visible = false;
        flare.visible = false;
        return;
      }

      const phase = time * (2.2 + cs.movementSpeed * 3.5) + idx * 0.6;
      for (let i = 0; i < PX_TOTAL; i++) {
        const u = i / PX_TOTAL;
        if (cs.madrixActive) {
          _colA.setHSL((((u + time * 0.35) % 1) + 1) % 1, 0.96, 0.56);
        } else {
          const mixVal = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 - phase);
          _colA.copy(lightPrimary).lerp(lightSecondary, mixVal);
        }
        const wave = 0.35 + 0.65 * Math.max(0, Math.sin(u * Math.PI * 6 - phase * 1.4));
        const bri = Math.min(2.2, dim * wave * (0.9 + audio.bass * 0.55));
        _colB.copy(_colA).multiplyScalar(bri);
        pxInst.setColorAt(i, _colB);
      }
      if (pxInst.instanceColor) pxInst.instanceColor.needsUpdate = true;

      beamInst.visible = dim > 0.03;
      beamMat.uniforms.uHaze.value = cs.hazeDensity;
      beamMat.uniforms.uOverdrive.value = cs.manualBlinderHold ? 0.7 : 0;
      const thickness = THREE.MathUtils.clamp(cs.beamZoom * cal.beamThickness, 0.45, 2.5);
      const fanOut = 0.14 + (cs.beamSpread ?? 0.5) * 0.25;
      for (let c = 0; c < 3; c++) {
        const pt = cornerLocal[c];
        _pos.set(pt.x, -0.1, pt.z);
        const ang = Math.atan2(pt.x, pt.z);
        _euler.set(Math.PI, 0, 0, 'YXZ');
        _dirVec.set(Math.sin(ang) * fanOut, -1, Math.cos(ang) * fanOut).normalize();
        _quat.setFromUnitVectors(_upAxis, _dirVec);
        _scale.set(thickness, 12.5, thickness);
        _mat4.compose(_pos, _quat, _scale);
        beamInst.setMatrixAt(c, _mat4);

        _colA.copy(c % 2 === 0 ? lightPrimary : lightSecondary);
        beamColorArr[c * 3] = _colA.r;
        beamColorArr[c * 3 + 1] = _colA.g;
        beamColorArr[c * 3 + 2] = _colA.b;
        beamIntArr[c] = Math.min(1.05, dim * (0.48 + audio.bass * 0.35));
      }
      beamInst.instanceMatrix.needsUpdate = true;
      beamColorAttr.needsUpdate = true;
      beamIntAttr.needsUpdate = true;

      flare.visible = true;
      flareMat.color.copy(lightPrimary);
      flareMat.opacity = Math.min(0.42, dim * 0.26);
    },
    dispose() {
      cableInst.dispose();
      pxInst.dispose();
      beamInst.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

// ==================== 6. 360° GYROSPHERE RING MOVER ====================
export function buildGyroOrbMover(
  data: VoxelBlock,
  glowTex: THREE.Texture
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);
  const disposables: Array<{ dispose: () => void }> = [];

  // Heavy Beveled Yoke Base & Rigging Clamps + Neutrik Rear Panel
  attachRiggingClamps(root, [-0.16, 0.16], 0.005, 0, disposables, true);
  const baseGeo = createBeveledChassisGeometry(0.54, 0.14, 0.46, 0.015);
  const base = new THREE.Mesh(baseGeo, SHARED_POWDER_COAT_MAT);
  base.position.set(0, 0.075, 0);
  const dmxTex = createDmxOledTexture('GYRO • 36CH');
  const dmxScrMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: dmxTex,
    emissiveMap: dmxTex,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  const dmxScr = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.05), dmxScrMat);
  dmxScr.position.set(0, 0.075, 0.232);
  root.add(base, dmxScr);
  attachRearNeutrikPanel(root, 0.34, 0.075, -0.232, disposables, 0.9);
  attachTouringSideHandles(root, 0.27, 0.075, 0);
  disposables.push(baseGeo, dmxTex, dmxScr.geometry, dmxScrMat);

  // Sculpted Panning Yoke
  const panPivot = new THREE.Group();
  panPivot.position.set(0, 0.145, 0);
  root.add(panPivot);

  const yokeCross = new THREE.Mesh(
    createBeveledChassisGeometry(0.96, 0.072, 0.185, 0.012),
    SHARED_ANODIZED_BLACK_MAT
  );
  yokeCross.position.set(0, 0.035, 0);
  const armGeo = createSculptedYokeArmGeometry(0.16, 0.46, 0.075);
  for (const sx of [-0.44, 0.44]) {
    const arm = new THREE.Mesh(armGeo, SHARED_POWDER_COAT_MAT);
    arm.position.set(sx, 0.035, 0);
    panPivot.add(arm);
  }
  panPivot.add(yokeCross);
  disposables.push(yokeCross.geometry, armGeo);

  // Tilting Outer Gimbal & Counter-Rotating Inner LED Orb Ring
  const tiltPivot = new THREE.Group();
  tiltPivot.position.set(0, 0.45, 0);
  panPivot.add(tiltPivot);

  const outerRingGeo = new THREE.TorusGeometry(0.38, 0.036, 8, 28);
  const outerRing = new THREE.Mesh(outerRingGeo, SHARED_BRUSHED_ALU_MAT);
  const innerGroup = new THREE.Group();
  const innerRingGeo = new THREE.TorusGeometry(0.29, 0.03, 8, 24);
  const innerRing = new THREE.Mesh(innerRingGeo, SHARED_ANODIZED_BLACK_MAT);
  innerGroup.add(innerRing);

  // 12 Instanced Perimeter RGB Lens Orbs around Inner Ring
  const ORBS = 12;
  const orbGeo = new THREE.SphereGeometry(0.038, 8, 6);
  const orbMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const orbInst = new THREE.InstancedMesh(orbGeo, orbMat, ORBS);
  orbInst.frustumCulled = false;
  for (let i = 0; i < ORBS; i++) {
    const a = (i / ORBS) * Math.PI * 2;
    _pos.set(Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0);
    _quat.identity();
    _scale.set(1, 1, 1);
    _mat4.compose(_pos, _quat, _scale);
    orbInst.setMatrixAt(i, _mat4);
    orbInst.setColorAt(i, _colA.setHex(0x0a0d14));
  }
  orbInst.instanceMatrix.needsUpdate = true;
  if (orbInst.instanceColor) orbInst.instanceColor.needsUpdate = true;
  innerGroup.add(orbInst);
  tiltPivot.add(outerRing, innerGroup);

  // Central Optical Beam Emitter Drum + Heatsink + Parabolic Chrome Reflector & Glass Dome
  const hubGeo = new THREE.CylinderGeometry(0.135, 0.145, 0.24, 16);
  const hub = new THREE.Mesh(hubGeo, SHARED_POWDER_COAT_MAT);
  const rearSink = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.075, 16), SHARED_HEATSINK_MAT);
  rearSink.position.set(0, -0.08, 0);
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x0a0a0c,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.12,
  });
  const lensMesh = new THREE.Mesh(new THREE.CircleGeometry(0.112, 16), lensMat);
  lensMesh.rotation.x = -Math.PI / 2;
  lensMesh.position.set(0, 0.106, 0);
  attachOpticalReflectorLens(tiltPivot, 0.122, 0, 0.12, 0, 0, false, disposables);
  tiltPivot.add(hub, rearSink, lensMesh);

  const flareMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x00f0ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flareSprite = new THREE.Sprite(flareMat);
  flareSprite.position.set(0, 0.16, 0);
  flareSprite.scale.setScalar(0.72);
  flareSprite.visible = false;
  flareSprite.userData.excludeFromBounds = true;
  tiltPivot.add(flareSprite);

  const coneLen = 19.0;
  const coneGeo = new THREE.CylinderGeometry(0.78, 0.095, coneLen, 16, 1, true);
  coneGeo.translate(0, coneLen / 2, 0);
  const beamMat = createLightweightBeamConeMaterial(true);
  const beamCone = new THREE.Mesh(coneGeo, beamMat);
  beamCone.position.set(0, 0.13, 0);
  beamCone.frustumCulled = false;
  beamCone.visible = false;
  beamCone.userData.excludeFromBounds = true;
  tiltPivot.add(beamCone);

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.48, 0, -0.35),
    new THREE.Vector3(0.48, 1.0, 0.35)
  );
  const { hitBox, highlightWire, hitMat, wireMat } = attachStandardHitbox(
    root,
    data.id,
    0.96,
    1.0,
    0.72,
    0.5
  );
  disposables.push(
    outerRingGeo,
    innerRingGeo,
    orbGeo,
    orbMat,
    hubGeo,
    rearSink.geometry,
    lensMat,
    lensMesh.geometry,
    flareMat,
    coneGeo,
    beamMat,
    hitMat,
    wireMat
  );

  let currentPan = 0;
  let currentTilt = 0.55;
  let wasInactive = false;

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 0.96,
    boxH: 1.0,
    boxD: 0.72,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, delta, cs, audio, lightPrimary, lightSecondary, idx, totalOfType) {
      const { active, dim, cal } = getLightingFixtureActive(data, cs);
      if (!active) {
        if (!wasInactive) {
          wasInactive = true;
          beamCone.visible = false;
          flareSprite.visible = false;
          beamMat.uniforms.uIntensity.value = 0;
          lensMat.emissive.setHex(0x000000);
          lensMat.emissiveIntensity = 0;
          dmxScrMat.emissive.setHex(0x000000);
          dmxScrMat.emissiveIntensity = 0;
          _colA.setHex(0x0a0d14);
          for (let i = 0; i < ORBS; i++) orbInst.setColorAt(i, _colA);
          if (orbInst.instanceColor) orbInst.instanceColor.needsUpdate = true;
        }
        return;
      }
      wasInactive = false;

      dmxScrMat.emissive.setHex(0x22d3ee);
      dmxScrMat.emissiveIntensity = 0.95 * cs.masterDimmer;

      const phase = (idx / Math.max(1, totalOfType)) * Math.PI * 2;
      const symSign = idx % 2 === 0 ? 1 : -1;
      const isInverted =
        Math.abs(data.rotZ ?? 0) > Math.PI * 0.6 || Math.abs(data.rotX ?? 0) > Math.PI * 0.6;
      const panSign = (isInverted ? -1 : 1) * (cal.invertPan ? -1 : 1);
      const tiltSign = cal.invertTilt ? -1 : 1;

      let targetPan = (cs.moverPanOffset * 1.15 + cal.panOffset * 1.05) * panSign;
      const tiltDelta = (cs.moverTiltOffset * 0.65 - cal.tiltOffset * 0.72) * tiltSign;
      let targetTilt = isInverted
        ? 0.34 + cs.manualTiltHeight * 1.12 - tiltDelta
        : 1.28 - cs.manualTiltHeight * 1.15 + tiltDelta;

      if (cs.horizontalPanScan) {
        targetPan += Math.sin(time * 1.2 + phase * 0.4) * 0.75 * symSign * cal.scanSafetyMaxPan;
      }
      if (cs.verticalSweep && !cs.manualTiltHold) {
        targetTilt += Math.sin(time * 1.8 + idx * 0.7) * 0.42;
      }
      if (cs.autoDjEnabled) {
        targetPan += Math.sin(time * 1.35 + phase) * (0.24 + audio.bass * 0.44) * symSign * cal.scanSafetyMaxPan;
      }

      if (isInverted) {
        targetTilt = THREE.MathUtils.clamp(targetTilt, Math.max(0.08, 0.25 + cal.scanSafetyMinTilt * 0.45), 1.85);
      } else {
        targetTilt = THREE.MathUtils.clamp(Math.min(1.32 - cal.scanSafetyMinTilt * 0.9, targetTilt), -0.25, Math.PI + 0.25);
      }

      currentPan = THREE.MathUtils.damp(currentPan, targetPan, 11.5, delta);
      currentTilt = THREE.MathUtils.damp(currentTilt, targetTilt, 12.0, delta);
      panPivot.rotation.y = currentPan;
      tiltPivot.rotation.x = currentTilt;

      // Continuous counter-rotating gimbal gyro rings
      const gyroSpd = 1.6 + cs.movementSpeed * 3.8 + audio.bass * 1.8;
      outerRing.rotation.y = time * gyroSpd * symSign;
      innerGroup.rotation.z = -time * gyroSpd * 1.45 * symSign;
      innerGroup.rotation.x = Math.sin(time * 1.4 + idx) * 0.45;

      const priCol = idx % 2 === 0 ? lightPrimary : lightSecondary;
      const secCol = idx % 2 === 0 ? lightSecondary : lightPrimary;
      for (let i = 0; i < ORBS; i++) {
        const u = i / ORBS;
        if (cs.madrixActive) {
          _colA.setHSL((((u + time * 0.4) % 1) + 1) % 1, 0.96, 0.56);
        } else {
          _colA.copy(i % 2 === 0 ? priCol : secCol);
        }
        const chase = 0.45 + 0.55 * Math.max(0, Math.sin(u * Math.PI * 4 - time * 5.0));
        _colB.copy(_colA).multiplyScalar(Math.min(2.2, dim * chase * (0.9 + audio.bass * 0.4)));
        orbInst.setColorAt(i, _colB);
      }
      if (orbInst.instanceColor) orbInst.instanceColor.needsUpdate = true;

      const zoom = cs.beamZoom * cal.beamThickness * (cs.prismGobo ? 1.24 : 1.0);
      beamCone.scale.set(zoom, 1, zoom);
      beamCone.visible = dim > 0.02;
      beamMat.uniforms.uColor.value.copy(priCol);
      beamMat.uniforms.uIntensity.value = Math.min(0.92, 0.48 * dim * (0.65 + cs.hazeDensity * 0.55));
      lensMat.color.copy(priCol);
      lensMat.emissive.copy(priCol);
      lensMat.emissiveIntensity = 2.6 * dim + 0.18;

      flareSprite.visible = dim > 0.04;
      flareMat.color.copy(priCol).lerp(_colWhite, 0.35);
      flareMat.opacity = Math.min(0.7, dim * 0.45);
    },
    dispose() {
      orbInst.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

// ==================== 7. CATHERINE PYRO SPARK WHEEL ====================
export function buildPlasmaSparkWheel(
  data: VoxelBlock,
  glowTex: THREE.Texture
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);
  const disposables: Array<{ dispose: () => void }> = [];

  const igniterMat = new THREE.MeshStandardMaterial({
    color: 0x261208,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.3,
  });
  disposables.push(igniterMat);

  // Heavy Beveled Touring Base, Anodized Mast, Heat-finned Motor Pod + Neutrik Rear & Handles
  const basePlate = new THREE.Mesh(
    createBeveledChassisGeometry(0.48, 0.12, 0.42, 0.012),
    SHARED_POWDER_COAT_MAT
  );
  basePlate.position.set(0, 0.06, 0);
  const post = new THREE.Mesh(
    createBeveledChassisGeometry(0.16, 0.72, 0.18, 0.01),
    SHARED_ANODIZED_BLACK_MAT
  );
  post.position.set(0, 0.44, -0.04);
  const motorPod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.24, 16),
    SHARED_HEATSINK_MAT
  );
  motorPod.rotation.x = Math.PI / 2;
  motorPod.position.set(0, 0.78, 0.02);
  const motorCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.142, 0.014, 8, 18),
    SHARED_BRUSHED_ALU_MAT
  );
  motorCollar.position.set(0, 0.78, 0.13);
  attachTouringSideHandles(root, 0.24, 0.06, 0);
  attachRearNeutrikPanel(root, 0.32, 0.06, -0.212, disposables, 0.85);
  attachHeatsinkFins(root, 0.34, 0.06, 0.04, 6, 0, 0.06, 0.21, true);
  root.add(basePlate, post, motorPod, motorCollar);
  disposables.push(basePlate.geometry, post.geometry, motorPod.geometry, motorCollar.geometry);

  // Rotating Spoked Catherine Wheel (centered at y = 0.78, z = 0.14)
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(0, 0.78, 0.14);
  root.add(wheelPivot);

  const rimGeo = new THREE.TorusGeometry(0.62, 0.028, 10, 32);
  const rim = new THREE.Mesh(rimGeo, SHARED_BRUSHED_ALU_MAT);
  const hubRingGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.08, 14);
  hubRingGeo.rotateX(Math.PI / 2);
  const hubRing = new THREE.Mesh(hubRingGeo, SHARED_BRASS_MAT);
  wheelPivot.add(rim, hubRing);

  const spokeGeo = new THREE.CylinderGeometry(0.018, 0.018, 1.24, 8);
  const nozzleGeo = new THREE.CylinderGeometry(0.034, 0.042, 0.15, 10);
  const nozzleTipGeo = new THREE.TorusGeometry(0.036, 0.01, 6, 12);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    if (k < 3) {
      const sp = new THREE.Mesh(spokeGeo, SHARED_ANODIZED_BLACK_MAT);
      sp.rotation.z = a;
      wheelPivot.add(sp);
    }
    const nzGrp = new THREE.Group();
    nzGrp.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0);
    nzGrp.rotation.z = a; // tangential nozzle points along +Y of local group (tangent!)
    const nz = new THREE.Mesh(nozzleGeo, SHARED_BRASS_MAT);
    nz.position.set(0, 0.04, 0);
    const tip = new THREE.Mesh(nozzleTipGeo, igniterMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(0, 0.115, 0);
    nzGrp.add(nz, tip);
    wheelPivot.add(nzGrp);
  }
  disposables.push(rimGeo, hubRingGeo, spokeGeo, nozzleGeo, nozzleTipGeo);

  // 36 Tangential Golden Sparks & Fiery Ember Streaks
  const SPARK_COUNT = 36;
  const sparks: Array<{
    sp: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    phase: number;
    nozzleIdx: number;
    radialJitter: number;
    zJitter: number;
  }> = [];
  for (let i = 0; i < SPARK_COUNT; i++) {
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffcf56,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    sp.frustumCulled = false;
    sp.userData.excludeFromBounds = true;
    root.add(sp);
    disposables.push(mat);
    sparks.push({
      sp,
      mat,
      phase: i / SPARK_COUNT,
      nozzleIdx: i % 6,
      radialJitter: ((i % 5) - 2) * 0.12,
      zJitter: (((i * 7) % 5) - 2) * 0.08,
    });
  }

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.68, 0, -0.22),
    new THREE.Vector3(0.68, 1.46, 0.24)
  );
  const { hitBox, highlightWire, hitMat, wireMat } = attachStandardHitbox(
    root,
    data.id,
    1.36,
    1.46,
    0.48,
    0.73
  );
  disposables.push(hitMat, wireMat);

  let wheelAngle = 0;

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 1.36,
    boxH: 1.46,
    boxD: 0.48,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(_t, delta, cs, _audio, _p, _s, idx) {
      const powerOn =
        cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
      const firing =
        powerOn && (cs.sparksBurst || cs.flamesBurst || cs.flameCannonHold);

      if (!powerOn) {
        for (const s of sparks) s.sp.visible = false;
        if (igniterMat.emissiveIntensity !== 0) {
          igniterMat.emissive.setHex(0x000000);
          igniterMat.emissiveIntensity = 0;
        }
        return;
      }

      if (!firing) {
        wheelAngle += delta * 0.65 * (idx % 2 === 0 ? 1 : -1);
        wheelPivot.rotation.z = wheelAngle;
        for (const s of sparks) s.sp.visible = false;
        igniterMat.color.setHex(0xff7722);
        igniterMat.emissive.setHex(0xff5500);
        igniterMat.emissiveIntensity = 0.55 * cs.masterDimmer;
        return;
      }

      const spinDir = idx % 2 === 0 ? 1 : -1;
      wheelAngle += delta * 11.5 * spinDir;
      wheelPivot.rotation.z = wheelAngle;

      const wallNow = performance.now() * 0.001;
      const flicker = 0.85 + 0.2 * Math.sin(wallNow * 38 + idx);
      igniterMat.color.copy(_colWarm);
      igniterMat.emissive.copy(_sparkAmber);
      igniterMat.emissiveIntensity = 3.2 * cs.masterDimmer * flicker;

      const radius = 0.65;
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        s.sp.visible = true;
        const age = (wallNow * 2.1 + s.phase + idx * 0.13) % 1;
        // Release angle lagged slightly behind current wheel rotation to create curved pinwheel spiral
        const emitAngle = wheelAngle + (s.nozzleIdx / 6) * Math.PI * 2 - age * 1.45 * spinDir;
        const nx = Math.cos(emitAngle);
        const ny = Math.sin(emitAngle);
        // Tangent direction
        const tx = -ny * spinDir;
        const ty = nx * spinDir;
        const dist = age * (2.65 + s.radialJitter);
        const px = nx * radius + tx * dist + nx * age * 0.9;
        const py = 0.78 + ny * radius + ty * dist + ny * age * 0.9 - age * age * 0.65;
        s.sp.position.set(px, py, 0.14 + s.zJitter * age);

        const sc = 0.16 + (1 - age) * 0.24;
        s.sp.scale.set(sc * 1.5, sc * 1.5, 1);
        s.mat.color.copy(_colWarm).lerp(_sparkAmber, age);
        s.mat.opacity = (1 - age) * 0.98 * cs.masterDimmer;
      }
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

// ==================== 8. CRYO LED ICE CANNON BAR ====================
export function buildAuroraCryoGantry(
  data: VoxelBlock,
  glowTex: THREE.Texture
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);
  const disposables: Array<{ dispose: () => void }> = [];

  const ledRingMat = new THREE.MeshStandardMaterial({
    color: 0x0a1c28,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.22,
    metalness: 0.15,
  });
  disposables.push(ledRingMat);

  // Twin-barrel pressurized CO2 Cryo Manifold Bar + Pressure Gauge + Braided Hose + Rigging Clamps
  const baseBar = new THREE.Mesh(
    createBeveledChassisGeometry(1.18, 0.18, 0.34, 0.014),
    SHARED_POWDER_COAT_MAT
  );
  baseBar.position.set(0, 0.09, 0);
  const manifold = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.98, 12),
    SHARED_BRASS_MAT
  );
  manifold.rotation.z = Math.PI / 2;
  manifold.position.set(0, 0.22, 0);
  attachRiggingClamps(root, [-0.42, 0.42], 0.005, 0, disposables, true);
  attachTouringSideHandles(root, 0.59, 0.09, 0);
  attachRearNeutrikPanel(root, 0.44, 0.09, -0.172, disposables, 0.9);
  attachPressureManifold(root, 0, 0.19, 0.145, disposables, -0.14);
  root.add(baseBar, manifold);
  disposables.push(baseBar.geometry, manifold.geometry);

  const barrelGeo = new THREE.CylinderGeometry(0.072, 0.095, 0.34, 14);
  const solenoidGeo = new THREE.BoxGeometry(0.11, 0.09, 0.11);
  const collarGeo = new THREE.TorusGeometry(0.092, 0.022, 8, 18);
  const barrelTilts = [-0.22, 0.22];
  const barrelXs = [-0.38, 0.38];

  for (let b = 0; b < 2; b++) {
    const bGrp = new THREE.Group();
    bGrp.position.set(barrelXs[b], 0.24, 0);
    bGrp.rotation.z = -barrelTilts[b];
    const solenoid = new THREE.Mesh(solenoidGeo, SHARED_ANODIZED_BLACK_MAT);
    solenoid.position.set(0, -0.02, 0);
    const barrel = new THREE.Mesh(barrelGeo, SHARED_BRUSHED_ALU_MAT);
    barrel.position.set(0, 0.14, 0);
    const collar = new THREE.Mesh(collarGeo, ledRingMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.3, 0);
    bGrp.add(solenoid, barrel, collar);
    root.add(bGrp);
  }
  disposables.push(barrelGeo, solenoidGeo, collarGeo);

  // 28 Cryo Plume Sprites (14 per barrel)
  const PLUMES = 28;
  const plumes: Array<{
    sp: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    barrelIdx: number;
    phase: number;
    jitterX: number;
    jitterZ: number;
  }> = [];
  for (let i = 0; i < PLUMES; i++) {
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xd8f8ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    sp.frustumCulled = false;
    sp.userData.excludeFromBounds = true;
    root.add(sp);
    disposables.push(mat);
    plumes.push({
      sp,
      mat,
      barrelIdx: i % 2,
      phase: (i / PLUMES) * 1.0,
      jitterX: Math.sin(i * 3.1) * 0.32,
      jitterZ: Math.cos(i * 2.7) * 0.32,
    });
  }

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.62, 0, -0.2),
    new THREE.Vector3(0.62, 0.56, 0.2)
  );
  const { hitBox, highlightWire, hitMat, wireMat } = attachStandardHitbox(
    root,
    data.id,
    1.24,
    0.58,
    0.42,
    0.29
  );
  disposables.push(hitMat, wireMat);

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 1.24,
    boxH: 0.58,
    boxD: 0.42,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(_t, _d, cs, audio, lightPrimary, lightSecondary, idx) {
      const powerOn =
        cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
      if (!powerOn) {
        for (const p of plumes) p.sp.visible = false;
        if (ledRingMat.emissiveIntensity !== 0) {
          ledRingMat.color.setHex(0x0a1c28);
          ledRingMat.emissive.setHex(0x000000);
          ledRingMat.emissiveIntensity = 0;
        }
        return;
      }

      const tgtCol = idx % 2 === 0 ? lightPrimary : lightSecondary;
      _colA.copy(tgtCol);
      if (_colA.r > 0.9 && _colA.g > 0.9 && _colA.b > 0.9) {
        _colA.setHex(0x22d3ee);
      }
      ledRingMat.color.copy(_colA);
      ledRingMat.emissive.copy(_colA);
      ledRingMat.emissiveIntensity =
        (cs.cryoBurst ? 3.0 : 1.4) * cs.masterDimmer * (1 + audio.bass * 0.6);

      if (!cs.cryoBurst) {
        for (const p of plumes) p.sp.visible = false;
        return;
      }

      const wallNow = performance.now() * 0.001;
      _colB.copy(_colA).lerp(_cryoIce, 0.45);
      for (let i = 0; i < plumes.length; i++) {
        const p = plumes[i];
        p.sp.visible = true;
        const age = (wallNow * 3.1 + p.phase + idx * 0.13) % 1;
        const bx = barrelXs[p.barrelIdx];
        const tilt = barrelTilts[p.barrelIdx];
        const dist = age * 6.8;
        const px = bx + Math.sin(tilt) * (0.32 + dist) + p.jitterX * age;
        const py = 0.24 + Math.cos(tilt) * (0.32 + dist);
        p.sp.position.set(px, py, p.jitterZ * age);
        const sc = 0.36 + age * 2.25;
        p.sp.scale.set(sc, sc * 1.35, 1);
        p.mat.color.copy(_colB);
        p.mat.opacity = Math.sin(age * Math.PI) * 0.68 * cs.masterDimmer;
      }
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
