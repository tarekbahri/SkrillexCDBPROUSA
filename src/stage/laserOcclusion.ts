import * as THREE from 'three';
import {
  isAnyLedWallType,
  isExpandedStageDeckType,
  isProLaserType,
  isStageScenicType,
  isTrussType,
  type BlockType,
} from '../types/stage';

/**
 * Yaw-oriented solid bounding box (OBB) in world space for fast analytic laser beam occlusion.
 * Using analytic slab intersection takes <0.15ms for ~1,000 laser rays across mobile/iPad/desktop.
 */
export interface SolidColliderObb {
  blockId: string;
  /** World-space center */
  cx: number;
  cy: number;
  cz: number;
  /** Positive half-extents along the OBB's local X, Y, Z axes */
  hx: number;
  hy: number;
  hz: number;
  /** Precomputed cos(rotY) and sin(rotY) for world -> local yaw inverse rotation */
  cosY: number;
  sinY: number;
  /** Bounding sphere radius squared for ultra-fast early reject */
  radiusSq: number;
  /** True for optical laser_bounce_mirror blocks that reflect hitting beams */
  isMirror?: boolean;
}

export interface LaserOcclusionHit {
  hit: boolean;
  distance: number;
  hx: number;
  hy: number;
  hz: number;
  nx: number;
  ny: number;
  nz: number;
  hitBlockId: string | null;
  isFloor: boolean;
  isMirrorHit?: boolean;
}

export function createLaserOcclusionHit(): LaserOcclusionHit {
  return {
    hit: false,
    distance: 0,
    hx: 0,
    hy: 0,
    hz: 0,
    nx: 0,
    ny: 1,
    nz: 0,
    hitBlockId: null,
    isFloor: false,
    isMirrorHit: false,
  };
}

/**
 * Pure specular reflection vector: R = normalize(D - 2 * dot(D, N) * N).
 */
export function computeLaserReflectionDir(
  dx: number,
  dy: number,
  dz: number,
  nx: number,
  ny: number,
  nz: number
): { rx: number; ry: number; rz: number } {
  const nLen = Math.hypot(nx, ny, nz);
  const inx = nLen > 1e-6 ? nx / nLen : 0;
  const iny = nLen > 1e-6 ? ny / nLen : 1;
  const inz = nLen > 1e-6 ? nz / nLen : 0;
  const dot = dx * inx + dy * iny + dz * inz;
  let rx = dx - 2 * dot * inx;
  let ry = dy - 2 * dot * iny;
  let rz = dz - 2 * dot * inz;
  const rLen = Math.hypot(rx, ry, rz);
  if (rLen > 1e-6) {
    rx /= rLen;
    ry /= rLen;
    rz /= rLen;
  }
  return { rx, ry, rz };
}

const SOLID_RIGGING_OCCLUDERS = new Set<string>([
  'stage_roof',
  'truss_pyramid_roof',
  'rig_water_ballast',
  'rig_distro_rack',
  'rig_vip_skybox',
  'rig_spot_tower',
  'rig_cable_bridge',
]);

const SOLID_AUDIO_AND_STAGE_OCCLUDERS = new Set<string>([
  'stage_block',
  'line_array',
  'subwoofer',
  'monitor_wedge',
  'dj_deck',
  'foh_booth',
  'mojo_barrier',
  'audio_cardioid_sub_stack',
  'audio_cdj_table_pro',
  'audio_drum_kit_pro',
  'audio_synth_rig',
  'audio_delay_tower',
]);

/**
 * Returns true if the placed block type acts as a solid physical obstacle that stops laser beams.
 * Open-frame aluminum box trusses, hoists, tiny cables, and laser projectors themselves do NOT
 * act as opaque walls so laser fans rigged inside truss cages shoot freely while stopping on
 * decks, LED walls, scenic monuments, PA stacks, DJ/FOH booths, canopies, and VIP decks.
 */
export function isLaserOccludingBlockType(type: BlockType | string): boolean {
  if (type === 'laser_bounce_mirror') return true;
  if (isProLaserType(type)) return false;
  if (type === 'led_transparent_mesh') return false;
  if (SOLID_RIGGING_OCCLUDERS.has(type)) return true;
  if (isTrussType(type)) return false;
  if (SOLID_AUDIO_AND_STAGE_OCCLUDERS.has(type)) return true;
  if (isAnyLedWallType(type)) return true;
  if (isExpandedStageDeckType(type) && type !== 'stage_guardrail_bar') return true;
  if (isStageScenicType(type)) return true;
  if (type.startsWith('scenic_')) return true;
  return false;
}

/**
 * Builds a SolidColliderObb from a local-space bounding box and world transform (position + yaw).
 */
export function buildSolidColliderObb(
  blockId: string,
  gx: number,
  gy: number,
  gz: number,
  rotY: number,
  localMinX: number,
  localMinY: number,
  localMinZ: number,
  localMaxX: number,
  localMaxY: number,
  localMaxZ: number
): SolidColliderObb | null {
  const hx = (localMaxX - localMinX) * 0.5;
  const hy = (localMaxY - localMinY) * 0.5;
  const hz = (localMaxZ - localMinZ) * 0.5;
  if (hx < 0.04 || hy < 0.04 || hz < 0.04) return null;

  const lcx = (localMinX + localMaxX) * 0.5;
  const lcy = (localMinY + localMaxY) * 0.5;
  const lcz = (localMinZ + localMaxZ) * 0.5;

  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  // Three.js Y-axis rotation: x' = x*cos + z*sin, z' = -x*sin + z*cos
  const cx = gx + lcx * cosY + lcz * sinY;
  const cy = gy + lcy;
  const cz = gz - lcx * sinY + lcz * cosY;
  const radiusSq = hx * hx + hy * hy + hz * hz;

  return { blockId, cx, cy, cz, hx, hy, hz, cosY, sinY, radiusSq };
}

export const FLOOR_OCCLUSION_Y = 0.02;

/**
 * Analytic Slab-method Ray-vs-OBB occlusion test + arena floor plane (`y = 0.02`).
 * Direction `(dx, dy, dz)` must be normalized. Zero heap allocations.
 * Returns clipped ray length in `[0, maxDist]` and populates `outHit`.
 */
export function raycastLaserOcclusion(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  sourceBlockId: string,
  colliders: readonly SolidColliderObb[],
  outHit: LaserOcclusionHit,
  clipFloor = true
): number {
  let bestT = maxDist;
  let hitFound = false;
  let bestNx = 0;
  let bestNy = 1;
  let bestNz = 0;
  let bestBlockId: string | null = null;
  let bestIsFloor = false;
  let bestIsMirror = false;

  // 1. Arena floor plane intersection (y = FLOOR_OCCLUSION_Y)
  if (clipFloor && dy < -1e-4 && oy > FLOOR_OCCLUSION_Y) {
    const tFloor = (FLOOR_OCCLUSION_Y - oy) / dy;
    if (tFloor > 0.04 && tFloor < bestT) {
      bestT = tFloor;
      hitFound = true;
      bestNx = 0;
      bestNy = 1;
      bestNz = 0;
      bestBlockId = null;
      bestIsFloor = true;
      bestIsMirror = false;
    }
  }

  // 2. Analytic yaw-rotated OBB slab checks
  const MIN_T = 0.06; // avoid self-grazing right at aperture face
  const EPS = 1e-6;

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.blockId === sourceBlockId) continue;

    // Fast vector from origin to collider center for bounding-sphere reject
    const toCx = c.cx - ox;
    const toCy = c.cy - oy;
    const toCz = c.cz - oz;
    const proj = toCx * dx + toCy * dy + toCz * dz;
    const distSqCenter = toCx * toCx + toCy * toCy + toCz * toCz;
    // If center is behind ray and outside bounding sphere, skip
    if (proj < 0 && distSqCenter > c.radiusSq) continue;
    // Perpendicular distance squared from ray to sphere center
    const perpSq = distSqCenter - proj * proj;
    if (perpSq > c.radiusSq) continue;
    // If closest possible hit on sphere is farther than current bestT, skip
    if (proj > bestT && (proj - bestT) * (proj - bestT) > c.radiusSq) continue;

    // Transform ray origin relative to center into OBB local space (inverse Y rotation: -rotY)
    const rx = -toCx;
    const ry = -toCy;
    const rz = -toCz;
    const cosY = c.cosY;
    const sinY = c.sinY;

    const lox = rx * cosY - rz * sinY;
    const loy = ry;
    const loz = rx * sinY + rz * cosY;

    const ldx = dx * cosY - dz * sinY;
    const ldy = dy;
    const ldz = dx * sinY + dz * cosY;

    let tmin = MIN_T;
    let tmax = bestT;
    let hitAxis = -1;
    let hitSign = 0;

    // X slab
    if (Math.abs(ldx) < EPS) {
      if (lox < -c.hx || lox > c.hx) continue;
    } else {
      const inv = 1 / ldx;
      let t1 = (-c.hx - lox) * inv;
      let t2 = (c.hx - lox) * inv;
      let s = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        s = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        hitAxis = 0;
        hitSign = s;
      }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) continue;
    }

    // Y slab
    if (Math.abs(ldy) < EPS) {
      if (loy < -c.hy || loy > c.hy) continue;
    } else {
      const inv = 1 / ldy;
      let t1 = (-c.hy - loy) * inv;
      let t2 = (c.hy - loy) * inv;
      let s = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        s = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        hitAxis = 1;
        hitSign = s;
      }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) continue;
    }

    // Z slab
    if (Math.abs(ldz) < EPS) {
      if (loz < -c.hz || loz > c.hz) continue;
    } else {
      const inv = 1 / ldz;
      let t1 = (-c.hz - loz) * inv;
      let t2 = (c.hz - loz) * inv;
      let s = -1;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
        s = 1;
      }
      if (t1 > tmin) {
        tmin = t1;
        hitAxis = 2;
        hitSign = s;
      }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) continue;
    }

    if (hitAxis !== -1 && tmin > MIN_T && tmin < bestT) {
      bestT = tmin;
      hitFound = true;
      bestBlockId = c.blockId;
      bestIsFloor = false;
      bestIsMirror = Boolean(c.isMirror);
      // Rotate local normal back to world space (+rotY)
      if (hitAxis === 0) {
        bestNx = hitSign * cosY;
        bestNy = 0;
        bestNz = -hitSign * sinY;
      } else if (hitAxis === 1) {
        bestNx = 0;
        bestNy = hitSign;
        bestNz = 0;
      } else {
        bestNx = hitSign * sinY;
        bestNy = 0;
        bestNz = hitSign * cosY;
      }
    }
  }

  outHit.hit = hitFound;
  outHit.distance = bestT;
  outHit.hx = ox + dx * bestT;
  outHit.hy = oy + dy * bestT;
  outHit.hz = oz + dz * bestT;
  outHit.nx = bestNx;
  outHit.ny = bestNy;
  outHit.nz = bestNz;
  outHit.hitBlockId = bestBlockId;
  outHit.isFloor = bestIsFloor;
  outHit.isMirrorHit = bestIsMirror;
  return bestT;
}

const MAX_HIT_SPOTS = 1200;
const _spotZAxis = new THREE.Vector3(0, 0, 1);
const _spotNorm = new THREE.Vector3();
const _spotPos = new THREE.Vector3();
const _spotQuat = new THREE.Quaternion();
const _spotScale = new THREE.Vector3();
const _spotMat4 = new THREE.Matrix4();

export interface LaserHitSpotPool {
  mesh: THREE.InstancedMesh;
  reset: () => void;
  push: (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    r: number,
    g: number,
    b: number,
    size: number,
    intensity: number
  ) => void;
  flush: () => void;
  getCount: () => number;
  dispose: () => void;
}

/**
 * Single draw-call InstancedMesh pool rendering bright glowing additive termination spots
 * on solid stage surfaces & arena floor wherever occluded laser beams terminate.
 */
export function createLaserHitSpotPool(
  scene: THREE.Scene,
  glowTexture: THREE.Texture
): LaserHitSpotPool {
  const geo = new THREE.PlaneGeometry(1, 1);
  const colors = new Float32Array(MAX_HIT_SPOTS * 3);
  const intensities = new Float32Array(MAX_HIT_SPOTS);
  const colorAttr = new THREE.InstancedBufferAttribute(colors, 3);
  const intAttr = new THREE.InstancedBufferAttribute(intensities, 1);
  colorAttr.setUsage(THREE.DynamicDrawUsage);
  intAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aSpotColor', colorAttr);
  geo.setAttribute('aSpotIntensity', intAttr);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uGlowTex: { value: glowTexture },
    },
    vertexShader: `
      attribute vec3 aSpotColor;
      attribute float aSpotIntensity;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vIntensity;

      void main() {
        vUv = uv;
        vColor = aSpotColor;
        vIntensity = aSpotIntensity;
        vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uGlowTex;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vIntensity;

      void main() {
        if (vIntensity <= 0.01) discard;
        vec4 g = texture2D(uGlowTex, vUv);
        float d = length(vUv - vec2(0.5)) * 2.0;
        float core = exp(-d * d * 18.0);
        float halo = g.a * g.a * 0.85;
        vec3 col = mix(vColor * 1.45, vec3(1.0, 1.0, 1.0), clamp(core * 1.15, 0.0, 1.0));
        float alpha = clamp((halo + core * 1.35) * vIntensity, 0.0, 1.0);
        if (alpha <= 0.008) discard;
        gl_FragColor = vec4(col * alpha * (1.55 + vIntensity * 0.45), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, MAX_HIT_SPOTS);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.visible = false;
  mesh.renderOrder = 6;
  mesh.userData.excludeFromBounds = true;
  scene.add(mesh);

  let count = 0;

  return {
    mesh,
    reset() {
      count = 0;
    },
    push(x, y, z, nx, ny, nz, r, g, b, size, intensity) {
      if (count >= MAX_HIT_SPOTS) return;
      _spotNorm.set(nx, ny, nz);
      if (_spotNorm.lengthSq() < 1e-4) {
        _spotNorm.set(0, 1, 0);
      } else {
        _spotNorm.normalize();
      }
      // Offset slightly off surface along hit normal to prevent Z-fighting
      _spotPos.set(x + _spotNorm.x * 0.036, y + _spotNorm.y * 0.036, z + _spotNorm.z * 0.036);
      if (_spotNorm.z < -0.9999) {
        _spotQuat.set(0, 1, 0, 0);
      } else {
        _spotQuat.setFromUnitVectors(_spotZAxis, _spotNorm);
      }
      _spotScale.set(size, size, 1);
      _spotMat4.compose(_spotPos, _spotQuat, _spotScale);
      mesh.setMatrixAt(count, _spotMat4);

      const c3 = count * 3;
      colors[c3] = r;
      colors[c3 + 1] = g;
      colors[c3 + 2] = b;
      intensities[count] = intensity;
      count++;
    },
    flush() {
      mesh.count = count;
      mesh.visible = count > 0;
      if (count > 0) {
        mesh.instanceMatrix.needsUpdate = true;
        colorAttr.needsUpdate = true;
        intAttr.needsUpdate = true;
      }
    },
    getCount() {
      return count;
    },
    dispose() {
      scene.remove(mesh);
      mesh.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// Instanced Secondary Reflected Laser Beam Pool (for Optical Bounce Mirrors)
// ---------------------------------------------------------------------------
const MAX_BOUNCE_BEAMS = 320;
const _beamYAxis = new THREE.Vector3(0, 1, 0);
const _beamDir = new THREE.Vector3();
const _beamMid = new THREE.Vector3();
const _beamQuat = new THREE.Quaternion();
const _beamScale = new THREE.Vector3();
const _beamMat4 = new THREE.Matrix4();

export interface LaserBounceBeamPool {
  mesh: THREE.InstancedMesh;
  reset: () => void;
  push: (
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    length: number,
    radius: number,
    r: number,
    g: number,
    b: number,
    intensity: number
  ) => void;
  flush: () => void;
  getCount: () => number;
  dispose: () => void;
}

export function createLaserBounceBeamPool(scene: THREE.Scene): LaserBounceBeamPool {
  // Unit height open-ended cylinder centered at origin along +Y
  const geo = new THREE.CylinderGeometry(1.45, 0.55, 1, 6, 1, true);
  const colors = new Float32Array(MAX_BOUNCE_BEAMS * 3);
  const intensities = new Float32Array(MAX_BOUNCE_BEAMS);
  const colorAttr = new THREE.InstancedBufferAttribute(colors, 3);
  const intAttr = new THREE.InstancedBufferAttribute(intensities, 1);
  colorAttr.setUsage(THREE.DynamicDrawUsage);
  intAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aBeamColor', colorAttr);
  geo.setAttribute('aBeamIntensity', intAttr);

  const mat = new THREE.ShaderMaterial({
    vertexShader: `
      attribute vec3 aBeamColor;
      attribute float aBeamIntensity;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vIntensity;
      varying float vFacing;

      void main() {
        vUv = uv;
        vColor = aBeamColor;
        vIntensity = aBeamIntensity;
        vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal);
        vec3 viewDir = normalize(-mvPos.xyz);
        vFacing = abs(dot(n, viewDir));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vIntensity;
      varying float vFacing;

      void main() {
        if (vIntensity <= 0.01) discard;
        float core = pow(clamp(vFacing, 0.0, 1.0), 1.4);
        float fadeOut = smoothstep(1.0, 0.12, vUv.y);
        float fadeIn = smoothstep(0.0, 0.03, vUv.y);
        float a = (0.28 + core * 0.72) * fadeIn * (0.35 + fadeOut * 0.65) * vIntensity;
        vec3 col = mix(vColor * 1.45, vec3(1.0), core * 0.55);
        gl_FragColor = vec4(col * a * 1.65, clamp(a, 0.0, 0.95));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, MAX_BOUNCE_BEAMS);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.visible = false;
  mesh.renderOrder = 5;
  mesh.userData.excludeFromBounds = true;
  scene.add(mesh);

  let count = 0;

  return {
    mesh,
    reset() {
      count = 0;
    },
    push(ox, oy, oz, dx, dy, dz, length, radius, r, g, b, intensity) {
      if (count >= MAX_BOUNCE_BEAMS || length < 0.08) return;
      _beamDir.set(dx, dy, dz);
      const lenSq = _beamDir.lengthSq();
      if (lenSq < 1e-6) return;
      _beamDir.divideScalar(Math.sqrt(lenSq));

      _beamMid.set(
        ox + _beamDir.x * (length * 0.5),
        oy + _beamDir.y * (length * 0.5),
        oz + _beamDir.z * (length * 0.5)
      );
      if (_beamDir.y < -0.9999) {
        _beamQuat.set(1, 0, 0, 0);
      } else {
        _beamQuat.setFromUnitVectors(_beamYAxis, _beamDir);
      }
      _beamScale.set(radius, length, radius);
      _beamMat4.compose(_beamMid, _beamQuat, _beamScale);
      mesh.setMatrixAt(count, _beamMat4);

      const c3 = count * 3;
      colors[c3] = r;
      colors[c3 + 1] = g;
      colors[c3 + 2] = b;
      intensities[count] = intensity;
      count++;
    },
    flush() {
      mesh.count = count;
      mesh.visible = count > 0;
      if (count > 0) {
        mesh.instanceMatrix.needsUpdate = true;
        colorAttr.needsUpdate = true;
        intAttr.needsUpdate = true;
      }
    },
    getCount() {
      return count;
    },
    dispose() {
      scene.remove(mesh);
      mesh.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// Active Per-Frame Occlusion Context (shared zero-GC bridge across laser files)
// ---------------------------------------------------------------------------
let _ctxEnabled = false;
let _ctxColliders: readonly SolidColliderObb[] = [];
let _ctxSpotPool: LaserHitSpotPool | null = null;
let _ctxBouncePool: LaserBounceBeamPool | null = null;
const _scratchHit = createLaserOcclusionHit();
const _scratchBounceHit = createLaserOcclusionHit();

export function beginLaserOcclusionFrame(
  enabled: boolean,
  colliders: readonly SolidColliderObb[],
  spotPool: LaserHitSpotPool | null,
  bouncePool: LaserBounceBeamPool | null = null
): void {
  _ctxEnabled = enabled;
  _ctxColliders = colliders;
  _ctxSpotPool = spotPool;
  _ctxBouncePool = bouncePool;
  spotPool?.reset();
  bouncePool?.reset();
}

export function endLaserOcclusionFrame(): void {
  _ctxSpotPool?.flush();
  _ctxBouncePool?.flush();
  _ctxEnabled = false;
}

export function isLaserOcclusionFrameActive(): boolean {
  return _ctxEnabled;
}

/**
 * Clips a laser ray expressed in the local space of `parentObject` (e.g. `arrGroup`, `headGroup`, `root`)
 * against all solid stage OBB colliders + arena floor (`y = 0.02`), emitting a bright glowing surface
 * hit-spot whenever occluded. When the hit block is an optical `laser_bounce_mirror`, reflects the ray
 * and spawns a secondary volumetric bounce beam clipped against the stage & floor.
 */
export function clipLocalLaserRay(
  matrixWorld: THREE.Matrix4,
  lox: number,
  loy: number,
  loz: number,
  ldx: number,
  ldy: number,
  ldz: number,
  maxDist: number,
  sourceBlockId: string,
  colR: number,
  colG: number,
  colB: number,
  intensity: number,
  spotBaseSize = 0.34
): number {
  if (!_ctxEnabled || maxDist <= 0.05) return maxDist;

  const e = matrixWorld.elements;
  const wox = e[0] * lox + e[4] * loy + e[8] * loz + e[12];
  const woy = e[1] * lox + e[5] * loy + e[9] * loz + e[13];
  const woz = e[2] * lox + e[6] * loy + e[10] * loz + e[14];

  let wdx = e[0] * ldx + e[4] * ldy + e[8] * ldz;
  let wdy = e[1] * ldx + e[5] * ldy + e[9] * ldz;
  let wdz = e[2] * ldx + e[6] * ldy + e[10] * ldz;
  const dLen = Math.hypot(wdx, wdy, wdz);
  if (dLen < 1e-6) return maxDist;
  const invLen = 1 / dLen;
  wdx *= invLen;
  wdy *= invLen;
  wdz *= invLen;

  const clipped = raycastLaserOcclusion(
    wox,
    woy,
    woz,
    wdx,
    wdy,
    wdz,
    maxDist,
    sourceBlockId,
    _ctxColliders,
    _scratchHit,
    true
  );

  if (_scratchHit.hit && intensity > 0.05) {
    const isMirror = Boolean(_scratchHit.isMirrorHit);
    if (_ctxSpotPool) {
      const distScale = 0.72 + Math.min(1.6, clipped * 0.055);
      const size = spotBaseSize * distScale * (isMirror ? 1.38 : _scratchHit.isFloor ? 1.25 : 1.0);
      const spotInt = Math.min(1.65, intensity * (isMirror ? 1.45 : _scratchHit.isFloor ? 0.88 : 1.05));
      _ctxSpotPool.push(
        _scratchHit.hx,
        _scratchHit.hy,
        _scratchHit.hz,
        _scratchHit.nx,
        _scratchHit.ny,
        _scratchHit.nz,
        colR,
        colG,
        colB,
        size,
        spotInt
      );
    }

    // Physical specular bounce when ray hits a laser_bounce_mirror
    if (isMirror && _ctxBouncePool && _scratchHit.hitBlockId) {
      const refl = computeLaserReflectionDir(
        wdx,
        wdy,
        wdz,
        _scratchHit.nx,
        _scratchHit.ny,
        _scratchHit.nz
      );
      const bx = _scratchHit.hx + _scratchHit.nx * 0.05;
      const by = _scratchHit.hy + _scratchHit.ny * 0.05;
      const bz = _scratchHit.hz + _scratchHit.nz * 0.05;
      const remainingDist = Math.max(8, Math.min(28, maxDist - clipped * 0.35));
      const bounceLen = raycastLaserOcclusion(
        bx,
        by,
        bz,
        refl.rx,
        refl.ry,
        refl.rz,
        remainingDist,
        _scratchHit.hitBlockId,
        _ctxColliders,
        _scratchBounceHit,
        true
      );
      const beamRadius = Math.max(0.045, Math.min(0.11, spotBaseSize * 0.22));
      _ctxBouncePool.push(
        bx,
        by,
        bz,
        refl.rx,
        refl.ry,
        refl.rz,
        bounceLen,
        beamRadius,
        colR,
        colG,
        colB,
        Math.min(1.25, intensity * 0.95)
      );
      if (_scratchBounceHit.hit && _ctxSpotPool) {
        const bSize = spotBaseSize * (0.7 + Math.min(1.3, bounceLen * 0.045));
        _ctxSpotPool.push(
          _scratchBounceHit.hx,
          _scratchBounceHit.hy,
          _scratchBounceHit.hz,
          _scratchBounceHit.nx,
          _scratchBounceHit.ny,
          _scratchBounceHit.nz,
          colR,
          colG,
          colB,
          bSize,
          Math.min(1.3, intensity * 0.85)
        );
      }
    }
  }

  return Math.max(0.06, clipped);
}

/**
 * Pure helper for Pro Tap Tempo BPM button (averages the last N tap intervals cleanly).
 */
export function computeTapTempoBpm(
  tapTimestampsMs: readonly number[],
  minBpm = 60,
  maxBpm = 200
): number | null {
  if (tapTimestampsMs.length < 2) return null;
  let sum = 0;
  let count = 0;
  for (let i = 1; i < tapTimestampsMs.length; i++) {
    const dt = tapTimestampsMs[i] - tapTimestampsMs[i - 1];
    if (dt >= 220 && dt <= 1800) {
      sum += dt;
      count++;
    }
  }
  if (count === 0) return null;
  const avgMs = sum / count;
  const rawBpm = Math.round(60000 / avgMs);
  return Math.max(minBpm, Math.min(maxBpm, rawBpm));
}
