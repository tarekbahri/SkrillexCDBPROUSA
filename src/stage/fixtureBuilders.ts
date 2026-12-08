import * as THREE from 'three';
import { cloneCustomGlbForStage } from './customAssets';
import {
  LED_COLOR_BANKS,
  isBonusProModel,
  isControlSystemType,
  isCrowdOrBarrierType,
  isExpandedLedScreenType,
  isExpandedLightingFxType,
  isExpandedScenicType,
  isExpandedStageDeckType,
  isExpandedTrussType,
  isHybridStrobeType,
  isKineticSystemType,
  isPixelBarType,
  isProLaserType,
  isRiggingHardwareType,
  isTrussType,
  type AudioMetrics,
  type BlockType,
  type ConsoleState,
  type LedMappingMode,
  type LedWallConfig,
  type StageBlockConfig,
  type TrussConfig,
  type VoxelBlock,
} from '../types/stage';
import { buildBonusProModelInstance, getBonusProModelDims } from './proBonusExpansion';
import { getExpandedTrussDims } from './trussExpansion';
import { buildRiggingHardwareInstance, getRiggingHardwareDims } from './riggingExpansion';
import { buildExpandedScenicInstance, getExpandedScenicDims } from './scenicExpansion';
import {
  buildExpandedLedScreenInstance,
  buildExpandedStageDeckInstance,
  getExpandedLedScreenDims,
  getExpandedStageDeckDims,
} from './stageLedExpansion';
import { getExpandedLaserDims, isCustomExpandedLaser } from './laserExpansion';
import {
  buildExpandedLightingFxInstance,
  getExpandedLightingFxDims,
} from './lightingFxExpansion';
import { resolveEffectiveCalibration } from './calibration';
import { createCrowdBarrierInstance } from './crowdBuilders';
import { remapLedWallTargetsUvs, type LedScreenTarget } from './ledWallUvMapper';
import { getOrBuildBatchedTemplate } from './mergedTemplates';
import { createProLaserInstance } from './proLaserBuilders';
import {
  buildAuroraCryoGantry,
  buildControlHubFixture,
  buildGyroOrbMover,
  buildHybridStrobeFixture,
  buildKineticSystemFixture,
  buildPixelBarFixture,
  buildPlasmaSparkWheel,
} from './proLightingSystems';
import {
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
  SHARED_COPPER_MAT,
  SHARED_POWDER_COAT_MAT,
  SHARED_RUBBER_MAT,
} from './hardwareReplicas';
import {
  SHARED_ALUMINUM_TRUSS_MAT,
  SHARED_BODY_MAT,
  SHARED_DARK_MAT,
  SHARED_HEATSINK_MAT,
  SHARED_LASER_HAZARD_MAT,
  SHARED_OPTICAL_GLASS_MAT,
  SHARED_ROE_REAR_MAT,
  SHARED_STEEL_MAT,
  SHARED_UNIT_BOX_GEO,
  SHARED_UNIT_WIRE_GEO,
  createLightweightBeamConeMaterial,
} from './sharedMaterials';
import {
  createCdj3000ScreenTexture,
  createDjmA9ScreenTexture,
  createDmxOledTexture,
} from './stageTextures';
import { createTrussBlockInstance } from './trussBuilders';
import {
  buildCeremonialVase,
  buildDinoHornArch,
  buildKaijuMonster,
  buildKineticPortalGate,
  buildMechGuardian,
  buildPlasmaOrbTotem,
  buildRexSkull,
  buildSkullMonument,
} from './scenicBuilders';

// Pre-allocated scratch math helpers (Zero GC in render loop)
const _colorTmp = new THREE.Color();
const _colorTmp2 = new THREE.Color();
const _cryoWhite = new THREE.Color(0xe0f7ff);
const _sparkGold = new THREE.Color(0xffcf56);
const _flameCore = new THREE.Color(0xfff1a8);
const _flameMid = new THREE.Color(0xff6b00);
const _flameTip = new THREE.Color(0xd92600);

export function getBlockDimensions(
  type: BlockType,
  stageCfg?: Partial<StageBlockConfig>,
  ledCfg?: Partial<LedWallConfig>,
  trussCfg?: Partial<TrussConfig>
): { w: number; h: number; d: number } {
  if (type === 'stage_block') {
    const shape = stageCfg?.shape ?? 'cube';
    const w = stageCfg?.scaleW ?? 1;
    const h = stageCfg?.scaleH ?? 1;
    if (shape === 'cylinder') return { w, h, d: w };
    if (shape === 'wedge') return { w, h, d: Math.max(1, w * 0.5) };
    if (shape === 'ramp') return { w, h, d: Math.max(1.4, Math.min(2.4, w * 0.7)) };
    if (shape === 'triangle') return { w, h, d: Math.max(1, w * 0.85) };
    return { w, h, d: 1 };
  }
  if (type === 'led_wall') {
    return {
      w: ledCfg?.width ?? 4,
      h: ledCfg?.height ?? 2,
      d: 0.34,
    };
  }
  if (type === 'truss_horizontal') {
    return { w: trussCfg?.spanLength ?? 1, h: 1, d: 1 };
  }
  if (type === 'truss_arch') {
    return { w: 4, h: 3, d: 1 };
  }
  if (type === 'truss_gable') {
    return { w: 4, h: 1.8, d: 2 };
  }
  if (type === 'truss_flybar') {
    return { w: 2, h: 1, d: 1 };
  }
  if (type === 'truss_circle_ring') {
    return { w: 4.2, h: 0.65, d: 4.2 };
  }
  if (type === 'truss_hex_pod') {
    return { w: 3.6, h: 0.65, d: 3.2 };
  }
  if (type === 'truss_curved_wing') {
    return { w: 3.2, h: 3.6, d: 0.8 };
  }
  if (type === 'stage_roof') {
    return { w: 2, h: 0.85, d: 2 };
  }
  if (type === 'mojo_barrier') {
    return { w: 1.0, h: 1.14, d: 1.08 };
  }
  if (type === 'crowd_small') {
    return { w: 1.6, h: 1.85, d: 1.6 };
  }
  if (type === 'crowd_row') {
    return { w: 3.6, h: 1.85, d: 1.4 };
  }
  if (type === 'crowd_large') {
    return { w: 4.6, h: 1.85, d: 4.6 };
  }
  if (type === 'foh_booth') {
    return { w: 3.0, h: 3.02, d: 2.6 };
  }
  if (type === 'skull_monument') {
    return { w: 2.2, h: 2.75, d: 2.05 };
  }
  if (type === 'rex_skull') {
    return { w: 4.6, h: 4.35, d: 2.8 };
  }
  if (type === 'dino_horn_arch') {
    return { w: 6.5, h: 5.8, d: 1.8 };
  }
  if (type === 'kaiju_monster') {
    return { w: 2.4, h: 3.55, d: 2.5 };
  }
  if (type === 'ceremonial_vase') {
    return { w: 1.48, h: 2.46, d: 1.24 };
  }
  if (type === 'kinetic_portal_gate') {
    return { w: 5.2, h: 6.45, d: 1.96 };
  }
  if (type === 'mech_guardian') {
    return { w: 2.84, h: 4.65, d: 2.1 };
  }
  if (type === 'plasma_orb_totem') {
    return { w: 1.92, h: 4.38, d: 1.92 };
  }
  if (type === 'kinetic_truss_tri') {
    return { w: 1.86, h: 0.28, d: 1.3 };
  }
  if (type === 'gyro_orb_mover') {
    return { w: 0.96, h: 1.0, d: 0.72 };
  }
  if (type === 'plasma_spark_wheel') {
    return { w: 1.36, h: 1.46, d: 0.48 };
  }
  if (type === 'aurora_cryo_gantry') {
    return { w: 1.24, h: 0.58, d: 0.42 };
  }
  if (type === 'laser_bounce_mirror') {
    return { w: 1.9, h: 2.1, d: 0.44 };
  }
  if (type === 'custom_glb_prop') {
    return { w: 2.2, h: 2.2, d: 2.2 };
  }
  if (isExpandedTrussType(type)) {
    return getExpandedTrussDims(type);
  }
  if (isRiggingHardwareType(type)) {
    return getRiggingHardwareDims(type);
  }
  if (isExpandedScenicType(type)) {
    return getExpandedScenicDims(type);
  }
  if (isExpandedLedScreenType(type)) {
    return getExpandedLedScreenDims(type);
  }
  if (isExpandedStageDeckType(type)) {
    return getExpandedStageDeckDims(type);
  }
  if (isExpandedLightingFxType(type)) {
    return getExpandedLightingFxDims(type);
  }
  if (isBonusProModel(type)) {
    return getBonusProModelDims(type);
  }
  if (isCustomExpandedLaser(type)) {
    return getExpandedLaserDims(type);
  }
  return { w: 1, h: 1, d: 1 };
}

export function createLedWallShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(0x00f0ff) },
      uColorB: { value: new THREE.Color(0x0066ff) },
      uTintStrength: { value: 0.0 },
      uBass: { value: 0 },
      uMid: { value: 0 },
      uHigh: { value: 0 },
      uDimmer: { value: 0.9 },
      uPower: { value: 0.0 },
      uHasMedia: { value: 0.0 },
      uIsLiveStream: { value: 0.0 },
      uMediaTex: { value: null },
      uAspect: { value: 2.0 },
      uLogoGlow: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uTintStrength;
      uniform float uBass;
      uniform float uMid;
      uniform float uHigh;
      uniform float uDimmer;
      uniform float uPower;
      uniform float uHasMedia;
      uniform float uIsLiveStream;
      uniform sampler2D uMediaTex;
      uniform float uAspect;
      uniform float uLogoGlow;
      varying vec2 vUv;

      void main() {
        if (uPower <= 0.01) {
          gl_FragColor = vec4(0.024, 0.024, 0.03, 1.0);
          return;
        }

        vec2 uv = vUv;
        vec2 grid = fract(uv * vec2(18.0 * max(1.0, uAspect * 0.5), 18.0));
        float pixelMask = mix(0.65, 1.0, step(0.12, grid.x) * step(0.12, grid.y));

        vec3 finalCol;
        if (uHasMedia > 0.5) {
          vec4 texCol = texture2D(uMediaTex, uv);
          vec3 mediaRgb = texCol.rgb;
          if (uIsLiveStream > 0.5) {
            finalCol = mediaRgb * pixelMask * uDimmer * uPower;
          } else {
            if (uTintStrength > 0.01) {
              float luma = dot(mediaRgb, vec3(0.299, 0.587, 0.114));
              vec3 tintGrad = mix(uColorB, uColorA, clamp(uv.y * 0.7 + 0.15, 0.0, 1.0));
              vec3 tinted = tintGrad * (luma * 1.45 + 0.04);
              mediaRgb = mix(mediaRgb, tinted, uTintStrength);
            }
            float boost = (0.85 + uBass * 0.45) * uDimmer * uPower;
            finalCol = mediaRgb * pixelMask * boost;
          }
        } else if (uLogoGlow > 0.5) {
          float logoGrid = mix(0.84, 1.0, step(0.1, grid.x) * step(0.1, grid.y));
          float pulse = (1.02 + uBass * 0.48 + uHigh * 0.2) * logoGrid * uDimmer * uPower;
          vec3 themedCol = mix(uColorB, uColorA, clamp(uv.y * 0.8 + 0.1, 0.0, 1.0));
          vec3 iceWhite = vec3(0.92, 0.96, 1.0);
          vec3 logoCol = mix(iceWhite, themedCol, clamp(uTintStrength, 0.0, 1.0));
          finalCol = logoCol * pulse;
        } else {
          float col = floor(uv.x * 12.0) / 12.0;
          float wave = 0.25 + 0.35 * sin(col * 12.0 + uTime * 3.0) * (0.4 + uMid);
          float eqHeight = clamp(wave + uBass * 0.55, 0.1, 0.95);
          float eqBar = smoothstep(eqHeight, eqHeight - 0.05, uv.y);

          float dist = length((uv - 0.5) * vec2(uAspect * 0.5, 1.0));
          float rings = sin(dist * 10.0 - uTime * (3.0 + uBass * 4.0)) * 0.5 + 0.5;
          float pulseRing = smoothstep(0.6, 0.96, rings) * (0.35 + uHigh * 0.85);

          vec3 baseCol = mix(uColorB, uColorA, uv.y * 0.7 + rings * 0.3);
          float lum = (eqBar * 0.75 + pulseRing * 0.65 + 0.08) * pixelMask * uDimmer * uPower;
          finalCol = baseCol * lum * (1.1 + uBass * 0.75);
        }

        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });
}

export interface VoxelBlockInstance {
  data: VoxelBlock;
  root: THREE.Group;
  hitBox: THREE.Mesh;
  highlightWire: THREE.LineSegments;
  boxW: number;
  boxH: number;
  boxD: number;
  update: (
    time: number,
    delta: number,
    consoleState: ConsoleState,
    audio: AudioMetrics,
    primaryColor: THREE.Color,
    secondaryColor: THREE.Color,
    index: number,
    totalOfType: number,
    ledTexture: THREE.Texture | null,
    useLedMedia: boolean
  ) => void;
  setEraserHover: (hovered: boolean) => void;
  dispose: () => void;
}

const _boundsChildBox = new THREE.Box3();

function visitSolidMeshes(obj: THREE.Object3D, outBox: THREE.Box3) {
  if (obj.userData?.excludeFromBounds === true) return;
  if ((obj as THREE.Mesh).isMesh) {
    const mesh = obj as THREE.Mesh;
    const mat = mesh.material;
    const isAdditive = Array.isArray(mat)
      ? mat.length > 0 && mat.every((m) => m.blending === THREE.AdditiveBlending)
      : mat?.blending === THREE.AdditiveBlending;
    if (!isAdditive) {
      _boundsChildBox.setFromObject(mesh);
      outBox.union(_boundsChildBox);
    }
  }
  const children = obj.children;
  for (let i = 0; i < children.length; i++) {
    visitSolidMeshes(children[i], outBox);
  }
}

export function computeSolidWorldBox(
  root: THREE.Object3D,
  outBox: THREE.Box3 = new THREE.Box3()
): THREE.Box3 {
  if (root.userData?.localSolidBox instanceof THREE.Box3) {
    root.updateWorldMatrix(true, false);
    outBox.copy(root.userData.localSolidBox).applyMatrix4(root.matrixWorld);
    return outBox;
  }
  root.updateWorldMatrix(true, true);
  outBox.makeEmpty();
  visitSolidMeshes(root, outBox);
  if (outBox.isEmpty()) {
    outBox.setFromObject(root);
  }
  return outBox;
}

function attachCustomHitbox(
  root: THREE.Group,
  blockId: string,
  w: number,
  h: number,
  d: number,
  cx = 0,
  cy = h / 2
): {
  hitBox: THREE.Mesh;
  highlightWire: THREE.LineSegments;
  hitMat: THREE.MeshBasicMaterial;
  wireMat: THREE.LineBasicMaterial;
} {
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitBox = new THREE.Mesh(SHARED_UNIT_BOX_GEO, hitMat);
  hitBox.scale.set(w, h, d);
  hitBox.position.set(cx, cy, 0);
  hitBox.userData.blockId = blockId;
  hitBox.userData.isCollider = true;
  hitBox.userData.excludeFromBounds = true;
  root.add(hitBox);

  const wireMat = new THREE.LineBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.95,
  });
  const highlightWire = new THREE.LineSegments(SHARED_UNIT_WIRE_GEO, wireMat);
  highlightWire.scale.set(w + 0.03, h + 0.03, d + 0.03);
  highlightWire.position.set(cx, cy, 0);
  highlightWire.visible = false;
  highlightWire.userData.excludeFromBounds = true;
  root.add(highlightWire);

  return { hitBox, highlightWire, hitMat, wireMat };
}

function normalizeShapeUvs(
  geo: THREE.BufferGeometry,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number
) {
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  const spanX = Math.max(0.01, maxX - minX);
  const spanY = Math.max(0.01, maxY - minY);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) - minX) / spanX;
    uvs[i * 2 + 1] = (pos.getY(i) - minY) / spanY;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

// Lightweight hitbox-only instance for globally instanced static blocks
function buildBatchedStaticInstance(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const tmpl = getOrBuildBatchedTemplate(data);
  const dims = getBlockDimensions(
    data.type,
    { shape: data.shape, scaleW: data.scaleW, scaleH: data.scaleH },
    { width: data.ledW, height: data.ledH },
    { spanLength: data.trussLen, whiteCanopy: data.whiteCanopy }
  );
  const w = tmpl?.boxW ?? dims.w;
  const h = tmpl?.boxH ?? dims.h;
  const d = tmpl?.boxD ?? dims.d;

  if (tmpl) {
    root.userData.localSolidBox = tmpl.localBox;
  }

  const { hitBox, highlightWire, hitMat, wireMat } = attachCustomHitbox(root, data.id, w, h, d);
  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: w,
    boxH: h,
    boxD: d,
    setEraserHover(hovered) {
      highlightWire.visible = hovered;
    },
    update() {},
    dispose() {
      hitMat.dispose();
      wireMat.dispose();
    },
  };
}

// 2. Dynamic Resizable LED Video Wall (Supports Standard, Polygonal & Centered U-Logo Geometry + VJ Shader & MP4/Live Stream)
function buildLedWall(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];
  const scrMat = createLedWallShaderMaterial();

  let w: number;
  let h: number;
  let d = 0.34;
  let cx = 0;
  let cy: number;
  let spineInst: THREE.InstancedMesh | null = null;
  let allowBanner = false;

  if (data.ledIsLogo) {
    // Centered Glowing U-Shaped Architectural Emblem (Outer U-Crescent + Inner Pill + Truss Halo Ring)
    const rOut = 1.44;
    const rIn = 0.96;
    const startAng = Math.PI * 0.72;
    const endAng = Math.PI * 2.28;

    const uShape = new THREE.Shape();
    uShape.absarc(0, 0, rOut, startAng, endAng, false);
    uShape.lineTo(Math.cos(endAng) * rIn, Math.sin(endAng) * rIn);
    uShape.absarc(0, 0, rIn, endAng, startAng, true);
    uShape.closePath();

    const pillHalfW = 0.35;
    const pillBotY = -0.24;
    const pillTopY = 1.32;
    const pillShape = new THREE.Shape();
    pillShape.moveTo(-pillHalfW, pillBotY);
    pillShape.absarc(0, pillBotY, pillHalfW, Math.PI, Math.PI * 2, false);
    pillShape.lineTo(pillHalfW, pillTopY);
    pillShape.absarc(0, pillTopY, pillHalfW, 0, Math.PI, false);
    pillShape.closePath();

    const uCabGeo = new THREE.ExtrudeGeometry(uShape, {
      depth: 0.24,
      bevelEnabled: false,
      curveSegments: 24,
    });
    const pCabGeo = new THREE.ExtrudeGeometry(pillShape, {
      depth: 0.24,
      bevelEnabled: false,
      curveSegments: 16,
    });
    const uCab = new THREE.Mesh(uCabGeo, SHARED_DARK_MAT);
    uCab.position.set(0, 0, -0.15);
    const pCab = new THREE.Mesh(pCabGeo, SHARED_DARK_MAT);
    pCab.position.set(0, 0, -0.15);
    root.add(uCab, pCab);

    // Outer structural aluminum truss halo & steel rigging brackets behind U-emblem
    const haloRingGeo = new THREE.TorusGeometry(1.62, 0.048, 8, 28);
    const haloRing = new THREE.Mesh(haloRingGeo, SHARED_ALUMINUM_TRUSS_MAT);
    haloRing.position.set(0, 0, -0.16);
    const barHorizGeo = new THREE.BoxGeometry(2.6, 0.08, 0.1);
    const barHoriz = new THREE.Mesh(barHorizGeo, SHARED_STEEL_MAT);
    barHoriz.position.set(0, 0.18, -0.18);
    const barVertGeo = new THREE.BoxGeometry(0.12, 2.5, 0.1);
    const barVert = new THREE.Mesh(barVertGeo, SHARED_STEEL_MAT);
    barVert.position.set(0, 0.1, -0.18);
    root.add(haloRing, barHoriz, barVert);

    const uFaceGeo = new THREE.ShapeGeometry(uShape, 24);
    normalizeShapeUvs(uFaceGeo, -rOut, rOut, -rOut, pillTopY + pillHalfW);
    const pFaceGeo = new THREE.ShapeGeometry(pillShape, 16);
    normalizeShapeUvs(pFaceGeo, -rOut, rOut, -rOut, pillTopY + pillHalfW);

    scrMat.uniforms.uAspect.value = 1.0;
    scrMat.uniforms.uLogoGlow.value = 1.0;
    const uFace = new THREE.Mesh(uFaceGeo, scrMat);
    uFace.position.set(0, 0, 0.105);
    const pFace = new THREE.Mesh(pFaceGeo, scrMat);
    pFace.position.set(0, 0, 0.105);
    root.add(uFace, pFace);

    w = 3.35;
    h = 3.45;
    cx = 0;
    cy = 0.12;
    root.userData.localSolidBox = new THREE.Box3(
      new THREE.Vector3(-1.68, -1.62, -0.24),
      new THREE.Vector3(1.68, 1.72, 0.12)
    );
    disposables.push(
      uCabGeo,
      pCabGeo,
      haloRingGeo,
      barHorizGeo,
      barVertGeo,
      uFaceGeo,
      pFaceGeo
    );
  } else if (data.ledPoints && data.ledPoints.length >= 3) {
    // Custom Angled Geometric Polygon LED Panel
    const pts = data.ledPoints;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const shape = new THREE.Shape();
    for (let i = 0; i < pts.length; i++) {
      const [px, py] = pts[i];
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
      if (i === 0) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    }
    shape.closePath();

    w = Math.max(0.5, maxX - minX);
    h = Math.max(0.5, maxY - minY);
    cx = (minX + maxX) * 0.5;
    cy = (minY + maxY) * 0.5;

    const cabGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false });
    const cab = new THREE.Mesh(cabGeo, SHARED_DARK_MAT);
    cab.position.set(0, 0, -0.14);
    root.add(cab);

    const spineCount = Math.max(2, Math.round(w / 2.2));
    const spineGeo = new THREE.BoxGeometry(0.14, h * 0.55, 0.12);
    spineInst = new THREE.InstancedMesh(spineGeo, SHARED_BODY_MAT, spineCount);
    const _m = new THREE.Matrix4();
    for (let i = 0; i < spineCount; i++) {
      const sx = spineCount === 1 ? cx : cx - w * 0.28 + (i / (spineCount - 1)) * (w * 0.56);
      _m.makeTranslation(sx, cy, -0.17);
      spineInst.setMatrixAt(i, _m);
    }
    spineInst.instanceMatrix.needsUpdate = true;
    root.add(spineInst);

    const scrGeo = new THREE.ShapeGeometry(shape);
    normalizeShapeUvs(scrGeo, minX, maxX, minY, maxY);
    scrGeo.userData.baseUv = new Float32Array(scrGeo.attributes.uv.array as ArrayLike<number>);
    const baseAspect = w / Math.max(1, h);
    scrMat.uniforms.uAspect.value = baseAspect;
    const scr = new THREE.Mesh(scrGeo, scrMat);
    scr.position.set(0, 0, 0.095);
    root.add(scr);
    root.userData.ledScreenTarget = {
      root,
      mesh: scr,
      mat: scrMat,
      baseAspect,
    } satisfies LedScreenTarget;

    allowBanner = Boolean(data.ledIsMainCenter);
    root.userData.localSolidBox = new THREE.Box3(
      new THREE.Vector3(minX, minY, -0.24),
      new THREE.Vector3(maxX, maxY, 0.1)
    );
    disposables.push(cabGeo, spineGeo, scrGeo);
  } else {
    // Standard Rectangular LED Video Wall
    const dims = getBlockDimensions('led_wall', undefined, {
      width: data.ledW ?? 4,
      height: data.ledH ?? 2,
    });
    w = dims.w;
    h = dims.h;
    d = dims.d;
    cx = 0;
    cy = h / 2;

    const cabGeo = new THREE.BoxGeometry(w, h, 0.22);
    const cab = new THREE.Mesh(cabGeo, SHARED_ANODIZED_BLACK_MAT);
    cab.position.set(0, h / 2, -0.02);
    // ROE Black Pearl / Vanish rear magnesium cabinet frame with quick-lock latches & hub boxes
    const rearFaceGeo = new THREE.PlaneGeometry(w - 0.04, h - 0.04);
    const rearUv = rearFaceGeo.attributes.uv;
    const colsTile = Math.max(1, Math.round(w / 0.5));
    const rowsTile = Math.max(1, Math.round(h / 0.5));
    for (let i = 0; i < rearUv.count; i++) {
      rearUv.setXY(i, rearUv.getX(i) * colsTile, rearUv.getY(i) * rowsTile);
    }
    const rearPanel = new THREE.Mesh(rearFaceGeo, SHARED_ROE_REAR_MAT);
    rearPanel.rotation.y = Math.PI;
    rearPanel.position.set(0, h / 2, -0.132);
    // Top aluminum touring hanging bumper bar + shackles
    const headerBarGeo = new THREE.BoxGeometry(w, 0.065, 0.24);
    const headerBar = new THREE.Mesh(headerBarGeo, SHARED_BRUSHED_ALU_MAT);
    headerBar.position.set(0, h - 0.02, -0.02);
    // Precision front LED mask bezel trim
    const bezelTrimGeo = new THREE.BoxGeometry(w, h, 0.015);
    const bezelTrim = new THREE.Mesh(bezelTrimGeo, SHARED_DARK_MAT);
    bezelTrim.position.set(0, h / 2, 0.088);
    root.add(cab, rearPanel, headerBar, bezelTrim);

    const spineCount = Math.max(2, Math.round(w / 2));
    const spineGeo = new THREE.BoxGeometry(0.14, h * 0.94, 0.14);
    spineInst = new THREE.InstancedMesh(spineGeo, SHARED_BRUSHED_ALU_MAT, spineCount);
    const _m = new THREE.Matrix4();
    for (let i = 0; i < spineCount; i++) {
      const sx = spineCount === 1 ? 0 : -w * 0.4 + (i / (spineCount - 1)) * (w * 0.8);
      _m.makeTranslation(sx, h / 2, -0.19);
      spineInst.setMatrixAt(i, _m);
    }
    spineInst.instanceMatrix.needsUpdate = true;
    root.add(spineInst);

    const scrGeo = new THREE.PlaneGeometry(w - 0.08, h - 0.08);
    scrGeo.userData.baseUv = new Float32Array(scrGeo.attributes.uv.array as ArrayLike<number>);
    const baseAspect = w / Math.max(1, h);
    scrMat.uniforms.uAspect.value = baseAspect;
    const scr = new THREE.Mesh(scrGeo, scrMat);
    scr.position.set(0, h / 2, 0.098);
    root.add(scr);
    root.userData.ledScreenTarget = {
      root,
      mesh: scr,
      mat: scrMat,
      baseAspect,
    } satisfies LedScreenTarget;

    allowBanner = true;
    root.userData.localSolidBox = new THREE.Box3(
      new THREE.Vector3(-w / 2, 0, -0.25),
      new THREE.Vector3(w / 2, h, 0.1)
    );
    disposables.push(cabGeo, rearFaceGeo, headerBarGeo, bezelTrimGeo, spineGeo, scrGeo);
  }

  // Optional glowing DJ Artist Branding overlay banner across main LED Video Wall
  let cachedBannerText = '';
  let redrawBanner: ((txt: string) => void) | null = null;
  let bannerMat: THREE.MeshBasicMaterial | null = null;
  let bannerMesh: THREE.Mesh | null = null;

  if (allowBanner && typeof document !== 'undefined') {
    const bannerCanvas = document.createElement('canvas');
    bannerCanvas.width = 1024;
    bannerCanvas.height = 256;
    const bannerCtx = bannerCanvas.getContext('2d')!;
    const bannerTex = new THREE.CanvasTexture(bannerCanvas);
    bannerTex.colorSpace = THREE.SRGBColorSpace;
    redrawBanner = (txt: string) => {
      cachedBannerText = txt;
      bannerCtx.clearRect(0, 0, 1024, 256);
      const label = (txt || 'BEYOND3D').trim().slice(0, 18).toUpperCase();
      bannerCtx.fillStyle = 'rgba(4, 6, 12, 0.56)';
      bannerCtx.fillRect(48, 42, 928, 172);
      bannerCtx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      bannerCtx.lineWidth = 4;
      bannerCtx.beginPath();
      bannerCtx.moveTo(48, 86);
      bannerCtx.lineTo(48, 42);
      bannerCtx.lineTo(116, 42);
      bannerCtx.moveTo(908, 42);
      bannerCtx.lineTo(976, 42);
      bannerCtx.lineTo(976, 86);
      bannerCtx.moveTo(48, 170);
      bannerCtx.lineTo(48, 214);
      bannerCtx.lineTo(116, 214);
      bannerCtx.moveTo(908, 214);
      bannerCtx.lineTo(976, 214);
      bannerCtx.lineTo(976, 170);
      bannerCtx.stroke();

      bannerCtx.shadowColor = 'rgba(255, 255, 255, 0.85)';
      bannerCtx.shadowBlur = 18;
      bannerCtx.fillStyle = '#ffffff';
      const fontSize = label.length > 12 ? 78 : label.length > 8 ? 96 : 112;
      bannerCtx.font = `700 ${fontSize}px "Chakra Petch", "Orbitron", sans-serif`;
      bannerCtx.textAlign = 'center';
      bannerCtx.textBaseline = 'middle';
      bannerCtx.fillText(label, 512, 130);
      bannerCtx.shadowBlur = 0;
      bannerTex.needsUpdate = true;
    };
    redrawBanner('BEYOND3D');

    const bannerH = Math.min(0.95, Math.max(0.45, h * 0.28));
    const bannerW = Math.max(1.2, (w - 0.24) * 0.72);
    const bannerGeo = new THREE.PlaneGeometry(bannerW, bannerH);
    bannerMat = new THREE.MeshBasicMaterial({
      map: bannerTex,
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
    bannerMesh.position.set(cx, cy + h * 0.14, 0.112);
    bannerMesh.visible = false;
    bannerMesh.userData.excludeFromBounds = true;
    root.add(bannerMesh);
    disposables.push(bannerTex, bannerGeo, bannerMat);
  }

  const { hitBox, highlightWire, hitMat, wireMat } = attachCustomHitbox(
    root,
    data.id,
    w,
    h,
    d,
    cx,
    cy
  );
  disposables.push(hitMat, wireMat);

  const inst: VoxelBlockInstance = {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: w,
    boxH: h,
    boxD: d,
    setEraserHover(hovered) {
      highlightWire.visible = hovered;
    },
    update(time, _d, consoleState, audio, primaryColor, secondaryColor, _i, _t, ledTex, useLedMedia) {
      const cal = resolveEffectiveCalibration(inst.data, consoleState);
      const dmxOn = consoleState.dmxGroups ? consoleState.dmxGroups[cal.dmxGroup] !== false : true;
      const powerOn =
        consoleState.masterPower &&
        !consoleState.momentaryBlackoutHold &&
        consoleState.activeGroups.ledWall &&
        dmxOn;
      const wallNow = performance.now() * 0.001;
      const strobeOff = consoleState.manualStrobeHold && Math.sin(wallNow * 44) <= 0;
      const ledBright = THREE.MathUtils.clamp(
        cal.ledBrightness * (consoleState.ledBrightness ?? 1.0),
        0.1,
        2.4
      );
      const ledPalId = consoleState.ledColorPalette ?? 'original';
      const ledBank = LED_COLOR_BANKS[ledPalId] ?? LED_COLOR_BANKS.original;

      const isLiveStream = Boolean(useLedMedia && ledTex?.userData?.isLiveVjStream);
      scrMat.uniforms.uPower.value = powerOn && !strobeOff ? 1.0 : 0.0;
      scrMat.uniforms.uTime.value = time;
      scrMat.uniforms.uColorA.value.copy(primaryColor);
      scrMat.uniforms.uColorB.value.copy(secondaryColor);
      scrMat.uniforms.uTintStrength.value = isLiveStream ? 0.0 : ledBank.tintStrength;
      const autoDjPulse = consoleState.autoDjEnabled
        ? 1.0 + audio.beatPulse * 0.42 + audio.bass * 0.26
        : 1.0;
      scrMat.uniforms.uBass.value = Math.max(
        0.25,
        consoleState.autoDjEnabled ? audio.bass * 1.45 + audio.beatPulse * 0.4 : audio.bass
      );
      scrMat.uniforms.uMid.value = Math.max(
        0.35,
        consoleState.autoDjEnabled ? audio.mid * 1.25 : audio.mid
      );
      scrMat.uniforms.uHigh.value = Math.max(
        0.25,
        consoleState.autoDjEnabled ? audio.high * 1.3 : audio.high
      );
      scrMat.uniforms.uDimmer.value = consoleState.masterDimmer * ledBright * autoDjPulse;

      if (useLedMedia && ledTex) {
        scrMat.uniforms.uHasMedia.value = 1.0;
        scrMat.uniforms.uIsLiveStream.value = isLiveStream ? 1.0 : 0.0;
        scrMat.uniforms.uMediaTex.value = ledTex;
      } else {
        scrMat.uniforms.uHasMedia.value = 0.0;
        scrMat.uniforms.uIsLiveStream.value = 0.0;
        scrMat.uniforms.uMediaTex.value = null;
      }

      if (bannerMesh && bannerMat && redrawBanner) {
        const showBanner =
          powerOn &&
          !strobeOff &&
          !isLiveStream &&
          consoleState.ledBrandBanner !== false &&
          consoleState.masterDimmer > 0.01;
        bannerMesh.visible = showBanner;
        if (showBanner) {
          const desiredBrand = consoleState.logoLasText || 'BEYOND3D';
          if (desiredBrand !== cachedBannerText) redrawBanner(desiredBrand);
          if (ledPalId === 'original') {
            bannerMat.color.setHex(0xffffff);
          } else {
            bannerMat.color.copy(primaryColor).lerp(_colorTmp2.setHex(0xffffff), 0.25);
          }
          bannerMat.opacity = Math.min(0.95, 0.92 * consoleState.masterDimmer);
        }
      }
    },
    dispose() {
      scrMat.uniforms.uMediaTex.value = null;
      scrMat.dispose();
      spineInst?.dispose();
      for (const dItem of disposables) dItem.dispose();
    },
  };
  return inst;
}

export function remapLedWallGroupUvs(
  instances: Iterable<VoxelBlockInstance>,
  mappingMode: LedMappingMode = 'unified'
): void {
  const targets: LedScreenTarget[] = [];
  for (const inst of instances) {
    if (inst.data.type !== 'led_wall' || inst.data.ledIsLogo) continue;
    const target = inst.root.userData?.ledScreenTarget as LedScreenTarget | undefined;
    if (target) {
      targets.push(target);
    }
  }
  remapLedWallTargetsUvs(targets, mappingMode);
}

// 11. Pro DJ Booth (2x CDJ-3000 + DJM-A9 Mixer + LED Brand Fascia, lights OFF until Power ON)
function buildDjDeck(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const deskGeo = createBeveledChassisGeometry(0.98, 0.82, 0.78, 0.016);
  const desk = new THREE.Mesh(deskGeo, SHARED_POWDER_COAT_MAT);
  desk.position.set(0, 0.41, 0);
  const topTrimGeo = createBeveledChassisGeometry(1.0, 0.032, 0.8, 0.008);
  const topTrim = new THREE.Mesh(topTrimGeo, SHARED_BRUSHED_ALU_MAT);
  topTrim.position.set(0, 0.815, 0);
  root.add(desk, topTrim);
  attachTouringSideHandles(root, 0.49, 0.48, 0);
  attachRearNeutrikPanel(root, 0.56, 0.32, -0.392, disposables, 1.0);

  // Front LED Brand Fascia (Node headless safe)
  let fasciaTex: THREE.Texture | null = null;
  let cachedDjBrand = '';
  let redrawDjFascia: ((txt: string) => void) | null = null;
  if (typeof document !== 'undefined') {
    const fasciaCanvas = document.createElement('canvas');
    fasciaCanvas.width = 512;
    fasciaCanvas.height = 256;
    const fasciaCtx = fasciaCanvas.getContext('2d')!;
    const tex = new THREE.CanvasTexture(fasciaCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    fasciaTex = tex;
    redrawDjFascia = (txt: string) => {
      cachedDjBrand = txt;
      const label = (txt || 'BEYOND3D').trim().slice(0, 18).toUpperCase();
      fasciaCtx.fillStyle = '#06080f';
      fasciaCtx.fillRect(0, 0, 512, 256);
      fasciaCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      fasciaCtx.lineWidth = 4;
      fasciaCtx.strokeRect(14, 14, 484, 228);

      fasciaCtx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      fasciaCtx.fillRect(34, 30, 444, 5);
      fasciaCtx.fillRect(34, 221, 444, 5);

      fasciaCtx.shadowColor = '#ffffff';
      fasciaCtx.shadowBlur = 16;
      fasciaCtx.fillStyle = '#ffffff';
      const fontSize = label.length > 13 ? 44 : label.length > 9 ? 54 : 66;
      fasciaCtx.font = `700 ${fontSize}px "Chakra Petch", "Orbitron", sans-serif`;
      fasciaCtx.textAlign = 'center';
      fasciaCtx.textBaseline = 'middle';
      fasciaCtx.fillText(label, 256, 130);
      fasciaCtx.shadowBlur = 0;
      tex.needsUpdate = true;
    };
    redrawDjFascia('BEYOND3D');
  }

  const fasciaMat = new THREE.MeshStandardMaterial({
    color: 0x0a0a0c,
    map: fasciaTex,
    emissive: 0x000000,
    emissiveMap: fasciaTex,
    emissiveIntensity: 0,
    roughness: 0.42,
  });
  const fasciaGeo = new THREE.PlaneGeometry(0.84, 0.6);
  const fascia = new THREE.Mesh(fasciaGeo, fasciaMat);
  fascia.position.set(0, 0.42, 0.395);
  root.add(fascia);

  // High-DPI CDJ-3000 & DJM-A9 Beat FX OLED Textures (headless safe)
  const cdjScrTex = createCdj3000ScreenTexture();
  const djmScrTex = createDjmA9ScreenTexture();

  const cdjBodyGeo = createBeveledChassisGeometry(0.28, 0.056, 0.36, 0.008);
  const cdjScrGeo = new THREE.PlaneGeometry(0.215, 0.115);
  const cdjBezelGeo = new THREE.BoxGeometry(0.23, 0.012, 0.128);
  const cdjScrMat = new THREE.MeshStandardMaterial({
    color: 0x05070b,
    map: cdjScrTex,
    emissive: 0x000000,
    emissiveMap: cdjScrTex,
    emissiveIntensity: 0,
    roughness: 0.16,
  });
  const platterGeo = new THREE.CylinderGeometry(0.092, 0.096, 0.024, 24);
  const jogRingGeo = new THREE.TorusGeometry(0.088, 0.006, 6, 24);
  jogRingGeo.rotateX(Math.PI / 2);
  const jogCenterGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.027, 16);
  const jogRingMat = new THREE.MeshStandardMaterial({
    color: 0x10141c,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.26,
  });
  const platterMat = new THREE.MeshStandardMaterial({
    color: 0x121419,
    metalness: 0.68,
    roughness: 0.28,
  });
  const playBtnGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.012, 12);
  const playBtnMat = new THREE.MeshStandardMaterial({
    color: 0x064e3b,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  const cueBtnMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d12,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  const hotCueGeo = new THREE.BoxGeometry(0.02, 0.009, 0.015);
  const tempoCapGeo = new THREE.BoxGeometry(0.02, 0.016, 0.028);
  const browseKnobGeo = new THREE.CylinderGeometry(0.011, 0.012, 0.018, 12);
  const loopBtnGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.01, 10);

  for (const dx of [-0.32, 0.32]) {
    const cdj = new THREE.Mesh(cdjBodyGeo, SHARED_ANODIZED_BLACK_MAT);
    cdj.position.set(dx, 0.858, 0);
    // Angled high-res CDJ-3000 waveform screen with brushed bezel
    const bezel = new THREE.Mesh(cdjBezelGeo, SHARED_DARK_MAT);
    bezel.position.set(dx, 0.896, -0.106);
    bezel.rotation.x = 0.62;
    const scr = new THREE.Mesh(cdjScrGeo, cdjScrMat);
    scr.position.set(dx, 0.903, -0.104);
    scr.rotation.x = -0.95;
    // Rotary browse encoder + amber Loop In/Out buttons
    const browseKnob = new THREE.Mesh(browseKnobGeo, SHARED_BRUSHED_ALU_MAT);
    browseKnob.position.set(dx + 0.095, 0.892, -0.022);
    const loopIn = new THREE.Mesh(loopBtnGeo, cueBtnMat);
    loopIn.position.set(dx - 0.108, 0.888, 0.045);
    // Jog wheel + illuminated LED ring + center artwork disc
    const platter = new THREE.Mesh(platterGeo, platterMat);
    platter.position.set(dx - 0.012, 0.888, 0.05);
    const jogRing = new THREE.Mesh(jogRingGeo, jogRingMat);
    jogRing.position.set(dx - 0.012, 0.892, 0.05);
    const jogCenter = new THREE.Mesh(jogCenterGeo, jogRingMat);
    jogCenter.position.set(dx - 0.012, 0.891, 0.05);
    // Play & Cue LED buttons + Tempo fader
    const playBtn = new THREE.Mesh(playBtnGeo, playBtnMat);
    playBtn.position.set(dx - 0.1, 0.886, 0.13);
    const cueBtn = new THREE.Mesh(playBtnGeo, cueBtnMat);
    cueBtn.position.set(dx - 0.1, 0.886, 0.092);
    const tempoCap = new THREE.Mesh(tempoCapGeo, SHARED_BRUSHED_ALU_MAT);
    tempoCap.position.set(dx + 0.108, 0.888, 0.06);
    root.add(cdj, bezel, scr, browseKnob, loopIn, platter, jogRing, jogCenter, playBtn, cueBtn, tempoCap);
    for (let h = 0; h < 4; h++) {
      const pad = new THREE.Mesh(hotCueGeo, jogRingMat);
      pad.position.set(dx - 0.105 + h * 0.026, 0.886, -0.02);
      root.add(pad);
    }
  }

  // Central DJM-A9 4-Channel Club Mixer + Beat FX OLED + X-Pad + Colored Sound Color FX
  const mixerGeo = createBeveledChassisGeometry(0.26, 0.064, 0.37, 0.008);
  const mixer = new THREE.Mesh(mixerGeo, SHARED_ANODIZED_BLACK_MAT);
  mixer.position.set(0, 0.86, 0);
  const mixerPlateGeo = new THREE.BoxGeometry(0.242, 0.008, 0.345);
  const mixerPlate = new THREE.Mesh(mixerPlateGeo, SHARED_BRUSHED_ALU_MAT);
  mixerPlate.position.set(0, 0.892, 0);
  const djmScrMat = new THREE.MeshStandardMaterial({
    color: 0x05070b,
    map: djmScrTex,
    emissive: 0x000000,
    emissiveMap: djmScrTex,
    emissiveIntensity: 0,
    roughness: 0.2,
  });
  const djmScrGeo = new THREE.PlaneGeometry(0.088, 0.054);
  const djmScr = new THREE.Mesh(djmScrGeo, djmScrMat);
  djmScr.rotation.x = -Math.PI / 2;
  djmScr.position.set(0.072, 0.898, -0.108);
  const xPadGeo = new THREE.BoxGeometry(0.088, 0.008, 0.022);
  const xPad = new THREE.Mesh(xPadGeo, jogRingMat);
  xPad.position.set(0.072, 0.897, -0.062);
  const fxDialGeo = new THREE.CylinderGeometry(0.015, 0.016, 0.018, 12);
  const fxDial = new THREE.Mesh(fxDialGeo, SHARED_BRASS_MAT);
  fxDial.position.set(0.072, 0.905, 0.02);
  root.add(mixer, mixerPlate, djmScr, xPad, fxDial);

  // 16 EQ/Filter Rotary Knobs (InstancedMesh = 1 draw call)
  const knobGeo = new THREE.CylinderGeometry(0.008, 0.009, 0.016, 10);
  const knobInst = new THREE.InstancedMesh(knobGeo, SHARED_RUBBER_MAT, 16);
  const _kMat = new THREE.Matrix4();
  let kIdx = 0;
  for (let ch = 0; ch < 4; ch++) {
    const kx = -0.088 + ch * 0.038;
    for (let row = 0; row < 4; row++) {
      const kz = -0.12 + row * 0.042;
      _kMat.makeTranslation(kx, 0.903, kz);
      knobInst.setMatrixAt(kIdx++, _kMat);
    }
  }
  knobInst.instanceMatrix.needsUpdate = true;
  root.add(knobInst);

  // 4 Channel Fader Caps + Crossfader
  const faderCapGeo = new THREE.BoxGeometry(0.016, 0.015, 0.024);
  for (let ch = 0; ch < 4; ch++) {
    const fx = -0.088 + ch * 0.038;
    const fz = ch === 1 || ch === 2 ? 0.065 : 0.105;
    const cap = new THREE.Mesh(faderCapGeo, SHARED_BRUSHED_ALU_MAT);
    cap.position.set(fx, 0.902, fz);
    root.add(cap);
  }
  const crossfader = new THREE.Mesh(faderCapGeo, SHARED_BRUSHED_ALU_MAT);
  crossfader.rotation.y = Math.PI / 2;
  crossfader.position.set(-0.02, 0.902, 0.15);
  root.add(crossfader);

  // Animated Channel & Master LED Level Meter Bars
  const meterGeo = new THREE.BoxGeometry(0.012, 0.006, 0.08);
  const meterMats: THREE.MeshStandardMaterial[] = [];
  const meterMeshes: THREE.Mesh[] = [];
  for (let m = 0; m < 5; m++) {
    const mMat = new THREE.MeshStandardMaterial({
      color: 0x052e16,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    const mMesh = new THREE.Mesh(meterGeo, mMat);
    mMesh.position.set(-0.095 + m * 0.036, 0.899, 0.02);
    root.add(mMesh);
    meterMats.push(mMat);
    meterMeshes.push(mMesh);
  }

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.49, 0, -0.39),
    new THREE.Vector3(0.49, 0.93, 0.4)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachCustomHitbox(root, data.id, 1, 1, 1);
  if (fasciaTex) disposables.push(fasciaTex);
  disposables.push(
    deskGeo,
    topTrimGeo,
    fasciaMat,
    fasciaGeo,
    cdjScrTex,
    djmScrTex,
    djmScrGeo,
    djmScrMat,
    xPadGeo,
    fxDialGeo,
    cdjBodyGeo,
    cdjBezelGeo,
    cdjScrGeo,
    cdjScrMat,
    browseKnobGeo,
    loopBtnGeo,
    platterGeo,
    jogRingGeo,
    jogCenterGeo,
    jogRingMat,
    platterMat,
    playBtnGeo,
    playBtnMat,
    cueBtnMat,
    hotCueGeo,
    tempoCapGeo,
    mixerGeo,
    mixerPlateGeo,
    knobGeo,
    faderCapGeo,
    meterGeo,
    ...meterMats,
    hitMat,
    wireMat
  );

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
    update(t, _d, consoleState, audio, primaryColor, secondaryColor) {
      const desiredBrand = consoleState.logoLasText || 'BEYOND3D';
      if (redrawDjFascia && desiredBrand !== cachedDjBrand) redrawDjFascia(desiredBrand);

      if (
        !consoleState.masterPower ||
        consoleState.momentaryBlackoutHold ||
        consoleState.masterDimmer <= 0.01
      ) {
        fasciaMat.color.setHex(0x0a0a0c);
        fasciaMat.emissive.setHex(0x000000);
        fasciaMat.emissiveIntensity = 0;
        jogRingMat.color.setHex(0x10141c);
        jogRingMat.emissive.setHex(0x000000);
        jogRingMat.emissiveIntensity = 0;
        cdjScrMat.color.setHex(0x05070b);
        cdjScrMat.emissive.setHex(0x000000);
        cdjScrMat.emissiveIntensity = 0;
        djmScrMat.color.setHex(0x05070b);
        djmScrMat.emissive.setHex(0x000000);
        djmScrMat.emissiveIntensity = 0;
        playBtnMat.emissive.setHex(0x000000);
        playBtnMat.emissiveIntensity = 0;
        cueBtnMat.emissive.setHex(0x000000);
        cueBtnMat.emissiveIntensity = 0;
        for (let m = 0; m < meterMats.length; m++) {
          meterMats[m].emissive.setHex(0x000000);
          meterMats[m].emissiveIntensity = 0;
          meterMeshes[m].scale.z = 0.25;
        }
        return;
      }

      const dim = consoleState.masterDimmer;
      fasciaMat.color.copy(primaryColor);
      fasciaMat.emissive.copy(primaryColor);
      fasciaMat.emissiveIntensity = 1.25 * dim;

      jogRingMat.color.copy(secondaryColor);
      jogRingMat.emissive.copy(secondaryColor);
      jogRingMat.emissiveIntensity = 1.35 * dim;

      cdjScrMat.color.setHex(0xffffff);
      cdjScrMat.emissive.setHex(0x7dd3fc);
      cdjScrMat.emissiveIntensity = 1.2 * dim;

      djmScrMat.color.setHex(0xffffff);
      djmScrMat.emissive.setHex(0x38bdf8);
      djmScrMat.emissiveIntensity = 1.15 * dim;

      playBtnMat.emissive.setHex(0x22c55e);
      playBtnMat.emissiveIntensity = 1.45 * dim;
      cueBtnMat.emissive.setHex(0xf97316);
      cueBtnMat.emissiveIntensity = (1.1 + 0.45 * Math.sin(t * 6.0)) * dim;

      const lvlBase = Math.max(0.28, audio.bass * 0.7 + audio.mid * 0.3);
      for (let m = 0; m < meterMats.length; m++) {
        const pulse = Math.min(1.0, Math.max(0.2, lvlBase + Math.sin(t * 11 + m * 1.4) * 0.25));
        meterMeshes[m].scale.z = pulse;
        if (pulse > 0.85) meterMats[m].emissive.setHex(0xef4444);
        else if (pulse > 0.6) meterMats[m].emissive.setHex(0xf59e0b);
        else meterMats[m].emissive.setHex(0x22c55e);
        meterMats[m].emissiveIntensity = 1.55 * dim;
      }
    },
    dispose() {
      knobInst.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

// 13 & 14. Beam Moving Head & Wash Moving Head (C-clamps, cooling vents, optical glass & lens flare)
function buildMovingHead(
  data: VoxelBlock,
  variant: 'beam' | 'wash',
  glowTex: THREE.Texture
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  // Dual Pro Truss Rigging Omega Brackets + C-Clamps + Safety Loop beneath base
  attachRiggingClamps(root, [-0.14, 0.14], 0.005, 0, disposables, true);

  const baseGeo = createBeveledChassisGeometry(0.46, 0.14, 0.42, 0.015);
  const base = new THREE.Mesh(baseGeo, SHARED_POWDER_COAT_MAT);
  base.position.set(0, 0.075, 0);
  attachTouringSideHandles(root, 0.23, 0.075, 0);
  attachRearNeutrikPanel(root, 0.34, 0.075, -0.212, disposables, 0.85);

  const dmxTex = createDmxOledTexture(variant === 'wash' ? 'WASH • 28CH' : 'BEAM • 20CH');
  const dmxScrGeo = new THREE.PlaneGeometry(0.125, 0.046);
  const dmxScrMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: dmxTex,
    emissiveMap: dmxTex,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  const dmxScr = new THREE.Mesh(dmxScrGeo, dmxScrMat);
  dmxScr.position.set(0, 0.075, 0.212);
  root.add(base, dmxScr);

  const panPivot = new THREE.Group();
  panPivot.position.set(0, 0.145, 0);
  root.add(panPivot);

  const yokeCrossGeo = createBeveledChassisGeometry(0.48, 0.062, 0.18, 0.01);
  const yokeCross = new THREE.Mesh(yokeCrossGeo, SHARED_ANODIZED_BLACK_MAT);
  yokeCross.position.set(0, 0.03, 0);
  panPivot.add(yokeCross);

  const armGeo = createSculptedYokeArmGeometry(0.14, 0.32, 0.068);
  const ventGeo = new THREE.BoxGeometry(0.016, 0.16, 0.075);
  const armL = new THREE.Mesh(armGeo, SHARED_POWDER_COAT_MAT);
  armL.position.set(-0.205, 0.032, 0);
  const armR = new THREE.Mesh(armGeo, SHARED_POWDER_COAT_MAT);
  armR.position.set(0.205, 0.032, 0);
  const ventL = new THREE.Mesh(ventGeo, SHARED_BRUSHED_ALU_MAT);
  ventL.position.set(-0.238, 0.20, 0);
  const ventR = new THREE.Mesh(ventGeo, SHARED_BRUSHED_ALU_MAT);
  ventR.position.set(0.238, 0.20, 0);
  panPivot.add(armL, armR, ventL, ventR);

  const tiltPivot = new THREE.Group();
  tiltPivot.position.set(0, 0.34, 0);
  panPivot.add(tiltPivot);

  const headRadius = variant === 'wash' ? 0.18 : 0.13;
  const headDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(headRadius, headRadius * 1.06, 0.34, 18),
    SHARED_POWDER_COAT_MAT
  );
  // CNC cooling fin shroud around rear of head drum
  const heatSink = new THREE.Mesh(
    new THREE.CylinderGeometry(headRadius * 1.09, headRadius * 1.09, 0.12, 16),
    SHARED_HEATSINK_MAT
  );
  heatSink.position.set(0, -0.09, 0);
  // Aluminum optical aperture bezel ring + Parabolic Chrome Reflector + Convex Glass Dome
  attachOpticalReflectorLens(tiltPivot, headRadius * 0.88, 0, 0.17, 0, 0, false, disposables);
  tiltPivot.add(headDrum, heatSink);

  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x0a0a0c,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.12,
  });
  const lensMesh = new THREE.Mesh(new THREE.CircleGeometry(headRadius * 0.8, 16), lensMat);
  lensMesh.rotation.x = -Math.PI / 2;
  lensMesh.position.set(0, 0.156, 0);
  tiltPivot.add(lensMesh);

  // Subtle additive lens flare sprite at optical aperture
  const flareMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x00f0ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flareSprite = new THREE.Sprite(flareMat);
  flareSprite.position.set(0, 0.21, 0);
  flareSprite.scale.setScalar(variant === 'wash' ? 0.62 : 0.48);
  flareSprite.visible = false;
  flareSprite.userData.excludeFromBounds = true;
  tiltPivot.add(flareSprite);

  const coneLen = variant === 'wash' ? 14.0 : 18.0;
  const topRadius = variant === 'wash' ? 3.2 : 0.85;
  const bottomRadius = variant === 'wash' ? 0.16 : 0.1;
  const coneGeo = new THREE.CylinderGeometry(topRadius, bottomRadius, coneLen, 16, 1, true);
  coneGeo.translate(0, coneLen / 2, 0);
  const beamMat = createLightweightBeamConeMaterial(variant === 'beam');
  const beamCone = new THREE.Mesh(coneGeo, beamMat);
  beamCone.position.set(0, 0.18, 0);
  beamCone.frustumCulled = false;
  beamCone.visible = false;
  beamCone.userData.excludeFromBounds = true;
  tiltPivot.add(beamCone);

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.25, 0, -0.22),
    new THREE.Vector3(0.25, 0.66, 0.22)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachCustomHitbox(root, data.id, 1, 1, 1);
  disposables.push(
    baseGeo,
    dmxTex,
    dmxScrGeo,
    dmxScrMat,
    yokeCrossGeo,
    armGeo,
    ventGeo,
    headDrum.geometry,
    heatSink.geometry,
    lensMat,
    lensMesh.geometry,
    flareMat,
    coneGeo,
    beamMat,
    hitMat,
    wireMat
  );

  let currentPan = 0;
  let currentTilt = 0.65;
  let wasMoverInactive = false;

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
    update(time, delta, consoleState, audio, primaryColor, secondaryColor, index, totalOfType) {
      const cal = resolveEffectiveCalibration(inst.data, consoleState);
      const dmxOn = consoleState.dmxGroups ? consoleState.dmxGroups[cal.dmxGroup] !== false : true;
      const activePower =
        consoleState.masterPower &&
        !consoleState.momentaryBlackoutHold &&
        consoleState.activeGroups.movingHeads &&
        dmxOn;
      if (!activePower || consoleState.masterDimmer <= 0.01) {
        if (!wasMoverInactive) {
          wasMoverInactive = true;
          beamCone.visible = false;
          flareSprite.visible = false;
          beamMat.uniforms.uIntensity.value = 0;
          lensMat.color.setHex(0x0a0a0c);
          lensMat.emissive.setHex(0x000000);
          lensMat.emissiveIntensity = 0;
          dmxScrMat.emissive.setHex(0x000000);
          dmxScrMat.emissiveIntensity = 0;
        }
        return;
      }
      wasMoverInactive = false;

      dmxScrMat.emissive.setHex(0x0ea5e9);
      dmxScrMat.emissiveIntensity = 0.9 * consoleState.masterDimmer;

      const dimmer = consoleState.masterDimmer;
      const t = time;
      const phase = (index / Math.max(1, totalOfType)) * Math.PI * 2;
      const symSign = index % 2 === 0 ? 1 : -1;
      const wallNow = performance.now() * 0.001;

      const isInverted =
        Math.abs(inst.data.rotZ ?? 0) > Math.PI * 0.6 ||
        Math.abs(inst.data.rotX ?? 0) > Math.PI * 0.6;
      const invertPanSign = cal.invertPan ? -1 : 1;
      const invertTiltSign = cal.invertTilt ? -1 : 1;
      const panSign = (isInverted ? -1 : 1) * invertPanSign;
      const basePan = (consoleState.moverPanOffset * 1.15 + cal.panOffset * 1.05) * panSign;
      const tiltDelta = (consoleState.moverTiltOffset * 0.65 - cal.tiltOffset * 0.72) * invertTiltSign;
      const baseTilt = isInverted
        ? 0.34 + consoleState.manualTiltHeight * 1.12 - tiltDelta
        : 1.28 - consoleState.manualTiltHeight * 1.15 + tiltDelta;

      let targetPan = basePan;
      let targetTilt = baseTilt;
      let strobeMult = 1.0;

      if (consoleState.horizontalPanScan) {
        targetPan +=
          Math.sin(t * 1.15 + symSign * 0.2 + phase * 0.35) *
          0.78 *
          symSign *
          cal.scanSafetyMaxPan;
      }
      const rotVal = Math.max(consoleState.beamTwist ? 0.65 : 0, consoleState.patternRotate ?? 0);
      if (rotVal > 0.005) {
        const rotAngle = rotVal * Math.PI * 2 + t * (0.4 + rotVal * 1.9) + phase;
        targetPan += Math.cos(rotAngle) * 0.42 * cal.scanSafetyMaxPan;
        if (!consoleState.manualTiltHold) {
          targetTilt += Math.sin(rotAngle) * 0.32;
        }
      }
      if (consoleState.verticalSweep && !consoleState.manualTiltHold) {
        targetTilt += Math.sin(t * 1.85 + index * 0.75) * 0.44;
      }

      if (consoleState.autoDjEnabled) {
        const beatEnergy = Math.max(audio.beatPulse, audio.kickPulse);
        const panSwing = Math.sin(t * 1.35 + phase) * (0.24 + audio.bass * 0.46) * symSign;
        targetPan += panSwing * cal.scanSafetyMaxPan;
        if (!consoleState.manualTiltHold) {
          targetTilt += (audio.kickLift * 0.34 - audio.snareDip * 0.24) * (isInverted ? -1 : 1);
        }
        strobeMult *= 0.85 + audio.bass * 0.52 + beatEnergy * 0.58;
      }

      if (isInverted) {
        const minSafeDownTilt = Math.max(0.08, 0.25 + cal.scanSafetyMinTilt * 0.45);
        targetTilt = THREE.MathUtils.clamp(targetTilt, minSafeDownTilt, 1.85);
      } else {
        const safetyMaxTilt = 1.32 - cal.scanSafetyMinTilt * 0.9;
        targetTilt = Math.min(safetyMaxTilt, targetTilt);
        targetTilt = THREE.MathUtils.clamp(targetTilt, -0.25, Math.PI + 0.25);
      }

      if (consoleState.manualStrobeHold) {
        const gate = Math.sin(wallNow * 44 + index * 0.45);
        strobeMult = gate > 0 ? 1.75 : 0.04;
      } else if (consoleState.chopShutter) {
        const gate = Math.sin(t * 9.5 + index * 0.85);
        strobeMult = gate > -0.1 ? 1.15 : 0.04;
      }
      if (consoleState.manualBlinderHold) {
        strobeMult *= 1.45;
      }

      currentPan = THREE.MathUtils.damp(currentPan, targetPan, 11.5, delta);
      currentTilt = THREE.MathUtils.damp(currentTilt, targetTilt, 12.0, delta);
      panPivot.rotation.y = currentPan;
      tiltPivot.rotation.x = currentTilt;

      const isLightChase = (consoleState.lightColorPalette ?? 'pure_white') === 'color_chase';
      if (isLightChase) {
        const hue =
          (((time * 0.22 * (0.55 + consoleState.movementSpeed) +
            index / Math.max(2, totalOfType)) %
            1) +
            1) %
          1;
        _colorTmp.setHSL(hue, 0.95, 0.56);
      } else {
        _colorTmp.copy(index % 2 === 0 ? primaryColor : secondaryColor);
      }

      const zoom =
        consoleState.beamZoom * cal.beamThickness * (consoleState.prismGobo ? 1.24 : 1.0);
      beamCone.scale.set(zoom, 1, zoom);

      const prismShimmer = consoleState.prismGobo ? 1.16 : 1.0;
      const finalDim = Math.max(0, dimmer * strobeMult);

      beamCone.visible = finalDim > 0.02;
      beamMat.uniforms.uColor.value.copy(_colorTmp);
      beamMat.uniforms.uIntensity.value = Math.min(
        0.9,
        (variant === 'wash' ? 0.26 : 0.46) *
          finalDim *
          prismShimmer *
          (0.65 + consoleState.hazeDensity * 0.55)
      );
      lensMat.color.copy(_colorTmp);
      lensMat.emissive.copy(_colorTmp);
      lensMat.emissiveIntensity = 2.6 * finalDim * prismShimmer + 0.15;

      flareSprite.visible = finalDim > 0.04;
      flareMat.color.copy(_colorTmp).lerp(_colorTmp2.setHex(0xffffff), 0.35);
      flareMat.opacity = Math.min(0.68, finalDim * 0.42);
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
  return inst;
}

// 15. Audience Blinder (4-cell warm tungsten parabolic array + C-clamp yoke)
function buildBlinder(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const frameGeo = createBeveledChassisGeometry(0.86, 0.86, 0.24, 0.015);
  const frame = new THREE.Mesh(frameGeo, SHARED_POWDER_COAT_MAT);
  frame.position.set(0, 0.5, 0);
  const yokeGeo = new THREE.BoxGeometry(0.92, 0.055, 0.1);
  const yoke = new THREE.Mesh(yokeGeo, SHARED_BRUSHED_ALU_MAT);
  yoke.position.set(0, 0.96, 0);
  root.add(frame, yoke);
  attachRiggingClamps(root, [-0.26, 0.26], 0.99, 0, disposables, false);
  attachRearNeutrikPanel(root, 0.42, 0.5, -0.124, disposables, 0.95);

  const cellMat = new THREE.MeshStandardMaterial({
    color: 0x15120f,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.22,
  });
  const podGeo = new THREE.CylinderGeometry(0.145, 0.085, 0.095, 16);
  podGeo.rotateX(Math.PI / 2);
  const bulbGeo = new THREE.SphereGeometry(0.058, 12, 8);
  const bezelGeo = new THREE.TorusGeometry(0.148, 0.014, 8, 18);
  const cageGeo = new THREE.BoxGeometry(0.28, 0.006, 0.006);
  for (const [cx, cy] of [
    [-0.2, 0.3],
    [0.2, 0.3],
    [-0.2, 0.7],
    [0.2, 0.7],
  ]) {
    const dish = new THREE.Mesh(podGeo, SHARED_CHROME_REFLECTOR_MAT);
    dish.position.set(cx, cy, 0.108);
    const bulb = new THREE.Mesh(bulbGeo, cellMat);
    bulb.position.set(cx, cy, 0.132);
    const bezel = new THREE.Mesh(bezelGeo, SHARED_BRUSHED_ALU_MAT);
    bezel.position.set(cx, cy, 0.158);
    const wireH = new THREE.Mesh(cageGeo, SHARED_STEEL_MAT);
    wireH.position.set(cx, cy, 0.168);
    const wireV = new THREE.Mesh(cageGeo, SHARED_STEEL_MAT);
    wireV.rotation.z = Math.PI / 2;
    wireV.position.set(cx, cy, 0.168);
    root.add(dish, bulb, bezel, wireH, wireV);
  }

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.46, 0.07, -0.12),
    new THREE.Vector3(0.46, 0.99, 0.16)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachCustomHitbox(root, data.id, 1, 1, 1);
  disposables.push(frameGeo, yokeGeo, cellMat, podGeo, bulbGeo, bezelGeo, cageGeo, hitMat, wireMat);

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
    update(time, _d, consoleState, _audio, primaryColor, secondaryColor, index, totalOfType) {
      const cal = resolveEffectiveCalibration(inst.data, consoleState);
      const dmxOn = consoleState.dmxGroups ? consoleState.dmxGroups[cal.dmxGroup] !== false : true;
      if (
        !consoleState.masterPower ||
        consoleState.momentaryBlackoutHold ||
        consoleState.masterDimmer <= 0.01 ||
        !dmxOn
      ) {
        cellMat.color.setHex(0x15120f);
        cellMat.emissive.setHex(0x000000);
        cellMat.emissiveIntensity = 0;
        return;
      }

      const wallNow = performance.now() * 0.001;
      let pulse = 0.08;
      if (consoleState.manualStrobeHold) {
        pulse = Math.sin(wallNow * 44 + index) > 0 ? 1.9 : 0.04;
      } else if (consoleState.manualBlinderHold) {
        pulse = 2.05;
      }
      const lvl = pulse * consoleState.masterDimmer;

      const isLightChase = (consoleState.lightColorPalette ?? 'pure_white') === 'color_chase';
      if (isLightChase) {
        const hue =
          (((time * 0.22 * (0.55 + consoleState.movementSpeed) +
            index / Math.max(2, totalOfType)) %
            1) +
            1) %
          1;
        _colorTmp.setHSL(hue, 0.95, 0.56);
      } else {
        _colorTmp.copy(index % 2 === 0 ? primaryColor : secondaryColor);
      }

      cellMat.color.copy(_colorTmp);
      cellMat.emissive.copy(_colorTmp);
      cellMat.emissiveIntensity = 2.9 * lvl;
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
  return inst;
}

// 16. CO2 Cryo Jet
function buildCryoJet(data: VoxelBlock, glowTex: THREE.Texture): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const baseGeo = createBeveledChassisGeometry(0.44, 0.14, 0.44, 0.014);
  const base = new THREE.Mesh(baseGeo, SHARED_POWDER_COAT_MAT);
  base.position.set(0, 0.07, 0);
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.058, 0.088, 0.44, 14),
    SHARED_BRUSHED_ALU_MAT
  );
  barrel.position.set(0, 0.34, 0);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.032, 14), SHARED_ANODIZED_BLACK_MAT);
  flange.position.set(0, 0.15, 0);
  const brassCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 14), SHARED_BRASS_MAT);
  brassCollar.position.set(0, 0.54, 0);
  root.add(base, barrel, flange, brassCollar);
  attachPressureManifold(root, 0.15, 0.16, 0.15, disposables, -0.11);
  attachTouringSideHandles(root, 0.22, 0.075, 0);
  attachRearNeutrikPanel(root, 0.28, 0.07, -0.222, disposables, 0.8);

  const PLUME_COUNT = 12;
  const plumes: Array<{ sp: THREE.Sprite; mat: THREE.SpriteMaterial; phase: number; dx: number; dz: number }> = [];
  for (let i = 0; i < PLUME_COUNT; i++) {
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xe0f7ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    sp.frustumCulled = false;
    root.add(sp);
    disposables.push(mat);
    plumes.push({
      sp,
      mat,
      phase: i / PLUME_COUNT,
      dx: Math.sin(i * 3.1) * 0.28,
      dz: Math.cos(i * 2.3) * 0.28,
    });
  }

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.22, 0, -0.22),
    new THREE.Vector3(0.22, 0.56, 0.22)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachCustomHitbox(root, data.id, 1, 1, 1);
  disposables.push(baseGeo, barrel.geometry, flange.geometry, brassCollar.geometry, hitMat, wireMat);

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
    update(_t, _d, consoleState, _audio, _p, _s, idx) {
      if (
        !consoleState.masterPower ||
        consoleState.momentaryBlackoutHold ||
        consoleState.masterDimmer <= 0.01 ||
        !consoleState.cryoBurst
      ) {
        for (const p of plumes) p.sp.visible = false;
        return;
      }
      const wallNow = performance.now() * 0.001;
      const burst = 1.65;
      const speed = 2.85;
      for (let i = 0; i < plumes.length; i++) {
        const p = plumes[i];
        p.sp.visible = true;
        const age = (wallNow * speed + p.phase + idx * 0.13) % 1;
        p.sp.position.set(p.dx * age, 0.56 + age * (4.8 + burst * 1.6), p.dz * age);
        const sc = 0.32 + age * 2.1;
        p.sp.scale.set(sc, sc * 1.4, 1);
        p.mat.color.copy(_cryoWhite);
        p.mat.opacity = Math.sin(age * Math.PI) * 0.58 * consoleState.masterDimmer;
      }
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

// 17. Cold Spark Fountain (zero per-fixture PointLight)
function buildSparkFountain(data: VoxelBlock, glowTex: THREE.Texture): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const boxGeo = createBeveledChassisGeometry(0.46, 0.36, 0.46, 0.014);
  const box = new THREE.Mesh(boxGeo, SHARED_POWDER_COAT_MAT);
  box.position.set(0, 0.18, 0);
  const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.015, 0.42), SHARED_BRUSHED_ALU_MAT);
  topPlate.position.set(0, 0.362, 0);
  const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 14), SHARED_COPPER_MAT);
  chute.position.set(0, 0.39, 0);
  const nozzleMesh = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 14), SHARED_STEEL_MAT);
  nozzleMesh.rotation.x = Math.PI / 2;
  nozzleMesh.position.set(0, 0.43, 0);
  const hazardPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.065), SHARED_LASER_HAZARD_MAT);
  hazardPlate.position.set(0, 0.25, 0.232);
  root.add(box, topPlate, chute, nozzleMesh, hazardPlate);
  attachTouringSideHandles(root, 0.23, 0.18, 0);
  attachRearNeutrikPanel(root, 0.32, 0.14, -0.232, disposables, 0.85);

  const SPARK_COUNT = 14;
  const sparks: Array<{ sp: THREE.Sprite; mat: THREE.SpriteMaterial; phase: number; vx: number; vz: number }> = [];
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
    root.add(sp);
    disposables.push(mat);
    sparks.push({
      sp,
      mat,
      phase: i / SPARK_COUNT,
      vx: Math.sin(i * 4.7) * 0.42,
      vz: Math.cos(i * 3.9) * 0.42,
    });
  }

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.23, 0, -0.23),
    new THREE.Vector3(0.23, 0.42, 0.23)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachCustomHitbox(root, data.id, 1, 1, 1);
  disposables.push(boxGeo, topPlate.geometry, chute.geometry, nozzleMesh.geometry, hazardPlate.geometry, hitMat, wireMat);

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
    update(_t, _d, consoleState, _audio, _p, _s, idx) {
      if (
        !consoleState.masterPower ||
        consoleState.momentaryBlackoutHold ||
        consoleState.masterDimmer <= 0.01 ||
        !consoleState.sparksBurst
      ) {
        for (const s of sparks) s.sp.visible = false;
        return;
      }

      const wallNow = performance.now() * 0.001;
      const heightBoost = 3.8;

      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        s.sp.visible = true;
        const age = (wallNow * 1.65 + s.phase + idx * 0.17) % 1;
        const arcY = 0.42 + age * (1.45 - age * 0.45) * heightBoost;
        s.sp.position.set(s.vx * age, arcY, s.vz * age);
        const sc = 0.14 + (1 - age) * 0.18;
        s.sp.scale.set(sc, sc * 1.9, 1);
        s.mat.color.copy(_sparkGold);
        s.mat.opacity = (1 - age) * 0.98 * consoleState.masterDimmer;
      }
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

// 17b. Stage Flame Thrower (Volumetric Orange/Gold Fire Plumes)
function buildFlameJet(data: VoxelBlock, glowTex: THREE.Texture): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const chassisGeo = createBeveledChassisGeometry(0.46, 0.28, 0.46, 0.014);
  const chassis = new THREE.Mesh(chassisGeo, SHARED_POWDER_COAT_MAT);
  chassis.position.set(0, 0.14, 0);
  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.17, 0.14, 14),
    SHARED_ANODIZED_BLACK_MAT
  );
  shroud.position.set(0, 0.35, 0);
  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.095, 0.12, 14),
    SHARED_BRUSHED_ALU_MAT
  );
  nozzle.position.set(0, 0.46, 0);
  const igniterMat = new THREE.MeshStandardMaterial({
    color: 0x1a120c,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.4,
  });
  const igniterRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.015, 6, 14), igniterMat);
  igniterRing.rotation.x = Math.PI / 2;
  igniterRing.position.set(0, 0.51, 0);
  const hazardPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.068), SHARED_LASER_HAZARD_MAT);
  hazardPlate.position.set(0, 0.16, 0.232);
  root.add(chassis, shroud, nozzle, igniterRing, hazardPlate);
  attachPressureManifold(root, -0.15, 0.29, 0.14, disposables, -0.16);
  attachTouringSideHandles(root, 0.23, 0.14, 0);
  attachRearNeutrikPanel(root, 0.3, 0.12, -0.232, disposables, 0.85);

  const FLAME_COUNT = 16;
  const flames: Array<{
    sp: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    phase: number;
    swayFreq: number;
    swayAmp: number;
  }> = [];
  for (let i = 0; i < FLAME_COUNT; i++) {
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff7700,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    sp.frustumCulled = false;
    root.add(sp);
    disposables.push(mat);
    flames.push({
      sp,
      mat,
      phase: i / FLAME_COUNT,
      swayFreq: 8.5 + (i % 5) * 2.1,
      swayAmp: 0.18 + (i % 3) * 0.11,
    });
  }

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.23, 0, -0.23),
    new THREE.Vector3(0.23, 0.52, 0.23)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachCustomHitbox(root, data.id, 1, 1, 1);
  disposables.push(
    chassisGeo,
    shroud.geometry,
    nozzle.geometry,
    igniterMat,
    igniterRing.geometry,
    hazardPlate.geometry,
    hitMat,
    wireMat
  );

  let flamesVisibleState = false;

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
    update(_t, _d, consoleState, _audio, _p, _s, idx) {
      const powerOn =
        consoleState.masterPower &&
        !consoleState.momentaryBlackoutHold &&
        consoleState.masterDimmer > 0.01;

      if (!powerOn || !consoleState.flamesBurst) {
        if (flamesVisibleState) {
          flamesVisibleState = false;
          for (const f of flames) f.sp.visible = false;
        }
        if (powerOn) {
          igniterMat.color.setHex(0xff6b00);
          igniterMat.emissive.setHex(0xff5500);
          igniterMat.emissiveIntensity = 0.55 * consoleState.masterDimmer;
        } else if (igniterMat.emissiveIntensity !== 0) {
          igniterMat.color.setHex(0x1a120c);
          igniterMat.emissive.setHex(0x000000);
          igniterMat.emissiveIntensity = 0;
        }
        return;
      }
      flamesVisibleState = true;

      const wallNow = performance.now() * 0.001;
      const flicker = 0.88 + 0.14 * Math.sin(wallNow * 34 + idx * 1.9);
      igniterMat.color.copy(_flameCore);
      igniterMat.emissive.copy(_flameMid);
      igniterMat.emissiveIntensity = 3.2 * consoleState.masterDimmer * flicker;

      const speed = 2.45;
      const maxHeight = 5.6;
      for (let i = 0; i < flames.length; i++) {
        const f = flames[i];
        f.sp.visible = true;
        const age = (wallNow * speed + f.phase + idx * 0.19) % 1;
        const riseY = 0.54 + Math.pow(age, 0.88) * maxHeight;
        const turbX = Math.sin(wallNow * f.swayFreq + i * 1.7 + idx) * f.swayAmp * age;
        const turbZ = Math.cos(wallNow * (f.swayFreq * 0.85) + i * 2.3) * f.swayAmp * age;
        f.sp.position.set(turbX, riseY, turbZ);

        const widthScale = (0.48 + Math.sin(age * Math.PI) * 0.95) * (0.9 + age * 0.45);
        const heightScale = widthScale * (1.55 + age * 0.55);
        f.sp.scale.set(widthScale, heightScale, 1);

        if (age < 0.28) {
          f.mat.color.copy(_flameCore).lerp(_flameMid, age / 0.28);
        } else {
          f.mat.color.copy(_flameMid).lerp(_flameTip, (age - 0.28) / 0.72);
        }
        const env = Math.sin(age * Math.PI);
        f.mat.opacity = Math.min(1.0, env * 0.95 * consoleState.masterDimmer * flicker);
      }
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

// 17B. Placeable Festival Flame Cannon / Pyro Projector (particles driven by arenaFxSystems on flameCannonHold)
function buildFlameCannon(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const chassisGeo = createBeveledChassisGeometry(0.46, 0.28, 0.46, 0.014);
  const chassis = new THREE.Mesh(chassisGeo, SHARED_POWDER_COAT_MAT);
  chassis.position.set(0, 0.14, 0);
  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.2, 0.15, 14),
    SHARED_ANODIZED_BLACK_MAT
  );
  shroud.position.set(0, 0.35, 0);
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.115, 0.17, 14),
    SHARED_BRUSHED_ALU_MAT
  );
  barrel.position.set(0, 0.47, 0);
  const igniterMat = new THREE.MeshStandardMaterial({
    color: 0x1c120c,
    emissive: 0xff5500,
    emissiveIntensity: 0,
    roughness: 0.35,
  });
  const igniterRing = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.016, 6, 14), igniterMat);
  igniterRing.rotation.x = Math.PI / 2;
  igniterRing.position.set(0, 0.555, 0);
  const hazardPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.068), SHARED_LASER_HAZARD_MAT);
  hazardPlate.position.set(0, 0.16, 0.232);
  root.add(chassis, shroud, barrel, igniterRing, hazardPlate);
  attachPressureManifold(root, 0.16, 0.29, 0.14, disposables, -0.16);
  attachTouringSideHandles(root, 0.23, 0.14, 0);
  attachRearNeutrikPanel(root, 0.3, 0.12, -0.232, disposables, 0.85);

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.24, 0, -0.24),
    new THREE.Vector3(0.24, 0.57, 0.24)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachCustomHitbox(root, data.id, 1, 1, 1);
  disposables.push(
    chassisGeo,
    shroud.geometry,
    barrel.geometry,
    igniterMat,
    igniterRing.geometry,
    hazardPlate.geometry,
    hitMat,
    wireMat
  );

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
    update(_t, _d, consoleState, _audio, _p, _s, idx) {
      const powerOn =
        consoleState.masterPower &&
        !consoleState.momentaryBlackoutHold &&
        consoleState.masterDimmer > 0.01;
      if (!powerOn) {
        if (igniterMat.emissiveIntensity !== 0) {
          igniterMat.color.setHex(0x1c120c);
          igniterMat.emissive.setHex(0x000000);
          igniterMat.emissiveIntensity = 0;
        }
        return;
      }
      if (consoleState.flameCannonHold) {
        const wallNow = performance.now() * 0.001;
        const flicker = 0.85 + 0.2 * Math.sin(wallNow * 38 + idx * 1.7);
        igniterMat.color.copy(_flameCore);
        igniterMat.emissive.copy(_flameMid);
        igniterMat.emissiveIntensity = 3.4 * consoleState.masterDimmer * flicker;
      } else {
        igniterMat.color.setHex(0xff6b00);
        igniterMat.emissive.setHex(0xff5500);
        igniterMat.emissiveIntensity = 0.45 * consoleState.masterDimmer;
      }
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

// 18. Haze Machine (OFF when !masterPower)
function buildHazeMachine(data: VoxelBlock, glowTexture: THREE.Texture): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const tankGeo = createBeveledChassisGeometry(0.62, 0.42, 0.74, 0.018);
  const tank = new THREE.Mesh(tankGeo, SHARED_POWDER_COAT_MAT);
  tank.position.set(0, 0.21, 0);
  const fluidTankGeo = new THREE.BoxGeometry(0.24, 0.30, 0.32);
  const fluidTank = new THREE.Mesh(fluidTankGeo, SHARED_OPTICAL_GLASS_MAT);
  fluidTank.position.set(-0.14, 0.20, -0.14);
  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.11, 0.24, 12),
    SHARED_BRUSHED_ALU_MAT
  );
  nozzle.position.set(0, 0.42, 0.28);
  nozzle.rotation.x = Math.PI / 4;
  const fanGrille = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.01, 6, 14), SHARED_STEEL_MAT);
  fanGrille.position.set(0, 0.49, 0.35);
  fanGrille.rotation.x = Math.PI / 4;
  root.add(tank, fluidTank, nozzle, fanGrille);
  attachTouringSideHandles(root, 0.31, 0.22, 0);
  attachRearNeutrikPanel(root, 0.38, 0.16, -0.372, disposables, 0.9);

  const PUFF_COUNT = 10;
  const puffs: Array<{ sprite: THREE.Sprite; mat: THREE.SpriteMaterial; phase: number; driftX: number }> = [];
  for (let i = 0; i < PUFF_COUNT; i++) {
    const mat = new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0x94a3b8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.visible = false;
    sprite.frustumCulled = false;
    root.add(sprite);
    disposables.push(mat);
    puffs.push({ sprite, mat, phase: i / PUFF_COUNT, driftX: Math.sin(i * 2.1) * 0.45 });
  }

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.31, 0, -0.37),
    new THREE.Vector3(0.31, 0.54, 0.37)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachCustomHitbox(root, data.id, 1, 1, 1);
  disposables.push(tankGeo, fluidTankGeo, nozzle.geometry, fanGrille.geometry, hitMat, wireMat);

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
    update(_t, _delta, consoleState, _audio, primaryColor, _sec, index) {
      const density = consoleState.hazeDensity;
      if (
        !consoleState.masterPower ||
        consoleState.momentaryBlackoutHold ||
        consoleState.masterDimmer <= 0.01 ||
        density <= 0.02
      ) {
        for (const p of puffs) p.sprite.visible = false;
        return;
      }
      const wallNow = performance.now() * 0.001;
      const dimmer = consoleState.masterDimmer;
      const speed = 0.25 + density * 0.35;
      for (let i = 0; i < puffs.length; i++) {
        const p = puffs[i];
        p.sprite.visible = true;
        const age = (wallNow * speed + p.phase + index * 0.2) % 1;
        p.sprite.position.set(
          Math.sin(wallNow * 1.1 + i) * 0.28 * age + p.driftX * age,
          0.48 + age * (2.6 + density * 2.2),
          0.35 + age * (1.1 + density * 0.8)
        );
        const sc = 0.55 + age * (1.8 + density * 2.4);
        p.sprite.scale.set(sc, sc, 1);
        p.mat.color.copy(primaryColor);
        p.mat.opacity = Math.sin(age * Math.PI) * (0.04 + density * 0.34) * Math.max(0.25, dimmer);
      }
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

function buildLaserBounceMirror(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const w = 1.9;
  const h = 2.1;
  const d = 0.44;

  const disposables: Array<{ dispose: () => void }> = [];

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1b212c,
    metalness: 0.84,
    roughness: 0.34,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd9e2ec,
    metalness: 0.94,
    roughness: 0.14,
  });
  const mirrorMat = new THREE.MeshStandardMaterial({
    color: 0xe6f4ff,
    metalness: 0.98,
    roughness: 0.03,
    emissive: new THREE.Color(0x0b2a3c),
    emissiveIntensity: 0.32,
  });
  const bezelLedMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: new THREE.Color(0x22d3ee),
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.1,
  });
  disposables.push(steelMat, chromeMat, mirrorMat, bezelLedMat);

  // Heavy touring baseplate
  const baseGeo = new THREE.BoxGeometry(1.75, 0.1, 0.44);
  disposables.push(baseGeo);
  const baseMesh = new THREE.Mesh(baseGeo, steelMat);
  baseMesh.position.set(0, 0.05, 0);
  root.add(baseMesh);

  // Corner stabilizer feet
  const footGeo = new THREE.CylinderGeometry(0.055, 0.07, 0.06, 10);
  disposables.push(footGeo);
  for (const sx of [-0.78, 0.78]) {
    for (const sz of [-0.15, 0.15]) {
      const foot = new THREE.Mesh(footGeo, chromeMat);
      foot.position.set(sx, 0.11, sz);
      root.add(foot);
    }
  }

  // Dual steel yoke uprights
  const postGeo = new THREE.BoxGeometry(0.11, 1.88, 0.14);
  disposables.push(postGeo);
  for (const sx of [-0.84, 0.84]) {
    const post = new THREE.Mesh(postGeo, steelMat);
    post.position.set(sx, 1.04, 0);
    root.add(post);
  }

  // Pivot trunnion knobs
  const knobGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.08, 12);
  knobGeo.rotateZ(Math.PI / 2);
  disposables.push(knobGeo);
  for (const sx of [-0.92, 0.92]) {
    const knob = new THREE.Mesh(knobGeo, chromeMat);
    knob.position.set(sx, 1.18, 0);
    root.add(knob);
  }

  // Chrome beveled mirror frame (top, bottom, left, right rails)
  const hRailGeo = new THREE.BoxGeometry(1.62, 0.09, 0.14);
  const vRailGeo = new THREE.BoxGeometry(0.09, 1.62, 0.14);
  disposables.push(hRailGeo, vRailGeo);
  const topRail = new THREE.Mesh(hRailGeo, chromeMat);
  topRail.position.set(0, 2.02, 0);
  const botRail = new THREE.Mesh(hRailGeo, chromeMat);
  botRail.position.set(0, 0.36, 0);
  const leftRail = new THREE.Mesh(vRailGeo, chromeMat);
  leftRail.position.set(-0.76, 1.19, 0);
  const rightRail = new THREE.Mesh(vRailGeo, chromeMat);
  rightRail.position.set(0.76, 1.19, 0);
  root.add(topRail, botRail, leftRail, rightRail);

  // Subtle illuminated optical alignment strip along frame rim
  const trimHGeo = new THREE.BoxGeometry(1.48, 0.024, 0.155);
  const trimVGeo = new THREE.BoxGeometry(0.024, 1.56, 0.155);
  disposables.push(trimHGeo, trimVGeo);
  const tTop = new THREE.Mesh(trimHGeo, bezelLedMat);
  tTop.position.set(0, 1.96, 0);
  const tBot = new THREE.Mesh(trimHGeo, bezelLedMat);
  tBot.position.set(0, 0.42, 0);
  const tL = new THREE.Mesh(trimVGeo, bezelLedMat);
  tL.position.set(-0.7, 1.19, 0);
  const tR = new THREE.Mesh(trimVGeo, bezelLedMat);
  tR.position.set(0.7, 1.19, 0);
  root.add(tTop, tBot, tL, tR);

  // Double-sided high-specular optical mirror glass core
  const paneGeo = new THREE.BoxGeometry(1.42, 1.54, 0.06);
  disposables.push(paneGeo);
  const pane = new THREE.Mesh(paneGeo, mirrorMat);
  pane.position.set(0, 1.19, 0);
  root.add(pane);

  // Top dual truss rigging eye-bolts
  const eyeGeo = new THREE.TorusGeometry(0.065, 0.018, 8, 14);
  disposables.push(eyeGeo);
  for (const sx of [-0.55, 0.55]) {
    const eye = new THREE.Mesh(eyeGeo, chromeMat);
    eye.position.set(sx, 2.1, 0);
    root.add(eye);
  }

  // Exact local solid box used by both snap bounds and optical mirror raycast collider
  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.88, 0.0, -0.18),
    new THREE.Vector3(0.88, 2.08, 0.18)
  );
  root.userData.isLaserMirror = true;

  const { hitBox, highlightWire, hitMat, wireMat } = attachCustomHitbox(
    root,
    data.id,
    w,
    h,
    d,
    0,
    h * 0.5
  );
  disposables.push(hitMat, wireMat);

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: w,
    boxH: h,
    boxD: d,
    update(time, _delta, cState, audio, primaryColor) {
      const live = cState.masterPower && !cState.momentaryBlackoutHold;
      const pulse = 0.45 + (live ? (0.45 + audio.beatPulse * 0.85) * cState.masterDimmer : 0.15);
      bezelLedMat.emissive.copy(primaryColor);
      bezelLedMat.emissiveIntensity = live ? 0.55 + pulse * 0.9 : 0.2;
      mirrorMat.emissive.copy(primaryColor).multiplyScalar(live ? 0.22 + Math.sin(time * 2.2) * 0.04 : 0.08);
      mirrorMat.emissiveIntensity = live ? 0.35 + audio.high * 0.35 : 0.15;
    },
    setEraserHover(hovered) {
      highlightWire.visible = hovered;
    },
    dispose() {
      for (const item of disposables) item.dispose();
    },
  };
}

function buildCustomGlbProp(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const { group, dims } = cloneCustomGlbForStage(data.customAssetId);
  root.add(group);

  const w = dims.w;
  const h = dims.h;
  const d = dims.d;
  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-w * 0.5, 0, -d * 0.5),
    new THREE.Vector3(w * 0.5, h, d * 0.5)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachCustomHitbox(
    root,
    data.id,
    w,
    h,
    d,
    0,
    h * 0.5
  );

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: w,
    boxH: h,
    boxD: d,
    update() {
      // Static imported 3D prop; receives scene lighting & shadows naturally
    },
    setEraserHover(hovered) {
      highlightWire.visible = hovered;
    },
    dispose() {
      hitMat.dispose();
      wireMat.dispose();
    },
  };
}

export function createVoxelBlockInstance(
  data: VoxelBlock,
  glowTexture: THREE.Texture
): VoxelBlockInstance {
  if (isTrussType(data.type)) {
    return createTrussBlockInstance(data.type, data);
  }
  if (isCrowdOrBarrierType(data.type)) {
    return createCrowdBarrierInstance(data);
  }
  switch (data.type) {
    case 'stage_block':
    case 'chain_hoist':
    case 'stage_roof':
    case 'line_array':
    case 'subwoofer':
    case 'monitor_wedge':
      return buildBatchedStaticInstance(data);
    case 'led_wall':
      return buildLedWall(data);
    case 'dj_deck':
      return buildDjDeck(data);
    case 'beam_mover':
      return buildMovingHead(data, 'beam', glowTexture);
    case 'wash_mover':
      return buildMovingHead(data, 'wash', glowTexture);
    case 'gyro_orb_mover':
      return buildGyroOrbMover(data, glowTexture);
    case 'blinder':
      return buildBlinder(data);
    case 'cryo_jet':
      return buildCryoJet(data, glowTexture);
    case 'aurora_cryo_gantry':
      return buildAuroraCryoGantry(data, glowTexture);
    case 'spark_fountain':
      return buildSparkFountain(data, glowTexture);
    case 'plasma_spark_wheel':
      return buildPlasmaSparkWheel(data, glowTexture);
    case 'flame_jet':
      return buildFlameJet(data, glowTexture);
    case 'flame_cannon':
      return buildFlameCannon(data);
    case 'haze_machine':
      return buildHazeMachine(data, glowTexture);
    case 'skull_monument':
      return buildSkullMonument(data);
    case 'rex_skull':
      return buildRexSkull(data);
    case 'dino_horn_arch':
      return buildDinoHornArch(data);
    case 'kaiju_monster':
      return buildKaijuMonster(data);
    case 'ceremonial_vase':
      return buildCeremonialVase(data);
    case 'kinetic_portal_gate':
      return buildKineticPortalGate(data);
    case 'mech_guardian':
      return buildMechGuardian(data);
    case 'plasma_orb_totem':
      return buildPlasmaOrbTotem(data);
    case 'laser_bounce_mirror':
      return buildLaserBounceMirror(data);
    case 'custom_glb_prop':
      return buildCustomGlbProp(data);
    default:
      if (isBonusProModel(data.type)) {
        return buildBonusProModelInstance(data.type, data, glowTexture);
      }
      if (isRiggingHardwareType(data.type)) {
        return buildRiggingHardwareInstance(data.type, data);
      }
      if (isExpandedScenicType(data.type)) {
        return buildExpandedScenicInstance(data.type, data);
      }
      if (isExpandedLedScreenType(data.type)) {
        return buildExpandedLedScreenInstance(data.type, data);
      }
      if (isExpandedStageDeckType(data.type)) {
        return buildExpandedStageDeckInstance(data.type, data);
      }
      if (isExpandedLightingFxType(data.type)) {
        return buildExpandedLightingFxInstance(data.type, data, glowTexture);
      }
      if (isProLaserType(data.type)) {
        return createProLaserInstance(data.type, data, glowTexture);
      }
      if (isPixelBarType(data.type)) {
        return buildPixelBarFixture(data.type, data, glowTexture);
      }
      if (isHybridStrobeType(data.type)) {
        return buildHybridStrobeFixture(data.type, data, glowTexture);
      }
      if (isKineticSystemType(data.type)) {
        return buildKineticSystemFixture(data.type, data, glowTexture);
      }
      if (isControlSystemType(data.type)) {
        return buildControlHubFixture(data.type, data);
      }
      return createProLaserInstance('kvant_spectrum', data, glowTexture);
  }
}

const _sharedArrowShaftGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.68, 12);
_sharedArrowShaftGeo.rotateX(Math.PI / 2);
const _sharedArrowHeadGeo = new THREE.ConeGeometry(0.18, 0.38, 12);
_sharedArrowHeadGeo.rotateX(Math.PI / 2);
const _sharedArrowRingGeo = new THREE.TorusGeometry(0.11, 0.022, 8, 16);

const _sharedArrowCyanMat = new THREE.MeshBasicMaterial({
  color: 0x22d3ee,
  transparent: true,
  opacity: 0.96,
  depthWrite: false,
  toneMapped: false,
});
const _sharedArrowOrangeMat = new THREE.MeshBasicMaterial({
  color: 0xff7a00,
  transparent: true,
  opacity: 0.98,
  depthWrite: false,
  toneMapped: false,
});

// Bright glowing cyan/orange 3D pointer arrow protruding forward along local +Z
export function createForwardDirectionArrow(): THREE.Group {
  const arrowGroup = new THREE.Group();
  arrowGroup.userData.excludeFromBounds = true;

  const shaft = new THREE.Mesh(_sharedArrowShaftGeo, _sharedArrowCyanMat);
  shaft.position.set(0, 0, 0.36);
  shaft.userData.excludeFromBounds = true;

  const ring = new THREE.Mesh(_sharedArrowRingGeo, _sharedArrowCyanMat);
  ring.position.set(0, 0, 0.68);
  ring.userData.excludeFromBounds = true;

  const head = new THREE.Mesh(_sharedArrowHeadGeo, _sharedArrowOrangeMat);
  head.position.set(0, 0, 0.87);
  head.userData.excludeFromBounds = true;

  arrowGroup.add(shaft, ring, head);
  return arrowGroup;
}

// Semi-transparent 3D Ghost Preview reflecting exact solid Box3 bounds & magnetic snap lock
export function createGhostPreviewGroup(): {
  group: THREE.Group;
  setShape: (
    type: BlockType,
    stageCfg: StageBlockConfig,
    ledCfg: LedWallConfig,
    trussCfg?: TrussConfig,
    localBounds?: THREE.Box3
  ) => void;
  setSnapLock: (locked: boolean) => void;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const ghostMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const wireMat = new THREE.LineBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.9,
  });

  const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
  const wireGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01));

  const mesh = new THREE.Mesh(cubeGeo, ghostMat);
  mesh.position.set(0, 0.5, 0);
  const wire = new THREE.LineSegments(wireGeo, wireMat);
  wire.position.set(0, 0.5, 0);

  const arrow = createForwardDirectionArrow();
  arrow.position.set(0, 0.5, 0.5);

  group.add(mesh, wire, arrow);

  return {
    group,
    setShape(type, stageCfg, ledCfg, trussCfg, localBounds) {
      if (localBounds && !localBounds.isEmpty()) {
        const w = Math.max(0.12, localBounds.max.x - localBounds.min.x);
        const h = Math.max(0.08, localBounds.max.y - localBounds.min.y);
        const d = Math.max(0.12, localBounds.max.z - localBounds.min.z);
        const cx = (localBounds.min.x + localBounds.max.x) / 2;
        const cy = (localBounds.min.y + localBounds.max.y) / 2;
        const cz = (localBounds.min.z + localBounds.max.z) / 2;
        mesh.scale.set(w * 0.98, h * 0.98, d * 0.98);
        mesh.position.set(cx, cy, cz);
        wire.scale.set(w, h, d);
        wire.position.set(cx, cy, cz);
        arrow.position.set(cx, cy, localBounds.max.z);
        arrow.visible = true;
      } else {
        const dims = getBlockDimensions(type, stageCfg, ledCfg, trussCfg);
        mesh.scale.set(dims.w * 0.96, dims.h * 0.96, dims.d * 0.96);
        mesh.position.set(0, dims.h / 2, 0);
        wire.scale.set(dims.w, dims.h, dims.d);
        wire.position.set(0, dims.h / 2, 0);
        arrow.position.set(0, dims.h / 2, dims.d / 2);
        arrow.visible = true;
      }
    },
    setSnapLock(locked) {
      if (locked) {
        ghostMat.color.setHex(0x10b981);
        ghostMat.opacity = 0.44;
        wireMat.color.setHex(0x34d399);
      } else {
        ghostMat.color.setHex(0x22d3ee);
        ghostMat.opacity = 0.34;
        wireMat.color.setHex(0x67e8f9);
      }
    },
    dispose() {
      cubeGeo.dispose();
      wireGeo.dispose();
      ghostMat.dispose();
      wireMat.dispose();
    },
  };
}
