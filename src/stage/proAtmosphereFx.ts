import * as THREE from 'three';
import type {
  AudioMetrics,
  CameraPresetId,
  ConsoleState,
  GoboPatternId,
  VenueSurroundingId,
  WristbandModeId,
} from '../types/stage';

// ---------------------------------------------------------------------------
// Pure, headless-testable helpers
// ---------------------------------------------------------------------------

export interface WristbandSample {
  intensity: number; // 0..1
  colorMix: number;  // 0 = primary, 1 = secondary
}

/**
 * Evaluates a single Coldplay-style stadium LED wristband at arena coords `(x, z)`.
 */
export function evaluateWristbandPattern(
  mode: WristbandModeId,
  x: number,
  z: number,
  time: number,
  beatPulse: number
): WristbandSample {
  if (mode === 'off') return { intensity: 0, colorMix: 0 };

  const beat = Math.max(0, Math.min(1, beatPulse));

  if (mode === 'wave') {
    const wave = 0.5 + 0.5 * Math.sin(x * 0.26 - time * 2.9 + z * 0.12);
    const shimmer = 0.5 + 0.5 * Math.sin(x * 1.9 + z * 2.3 + time * 4.5);
    const intensity = Math.max(0, Math.min(1, 0.22 + wave * 0.62 + beat * 0.22 + shimmer * 0.08));
    const colorMix = Math.max(0, Math.min(1, 0.5 + 0.5 * Math.cos(x * 0.14 - time * 1.4)));
    return { intensity, colorMix };
  }

  if (mode === 'ripple') {
    const dist = Math.hypot(x, z - 6.0);
    const ring = 0.5 + 0.5 * Math.sin(dist * 0.65 - time * 4.2);
    const sharp = Math.pow(ring, 1.8);
    return {
      intensity: Math.max(0, Math.min(1, 0.18 + sharp * 0.68 + beat * 0.24)),
      colorMix: Math.max(0, Math.min(1, (Math.sin(dist * 0.22 - time * 1.8) + 1) * 0.5)),
    };
  }

  if (mode === 'heart') {
    // Classic implicit heart curve centered on the audience pit (0, 14.5)
    const hx = x / 10.5;
    const hz = -(z - 14.8) / 7.5;
    const scale = 1.0 + beat * 0.14;
    const sx = hx / scale;
    const sz = hz / scale;
    const eq = Math.pow(sx * sx + sz * sz - 1, 3) - sx * sx * sz * sz * sz;
    const inside = eq <= 0;
    const rim = Math.exp(-Math.abs(eq) * 5.2);
    const intensity = inside
      ? Math.max(0, Math.min(1, 0.55 + rim * 0.35 + beat * 0.25))
      : Math.max(0, Math.min(1, 0.08 + rim * 0.35));
    return {
      intensity,
      colorMix: inside ? 1 : 0,
    };
  }

  // beat_pulse
  const twinkle = 0.5 + 0.5 * Math.sin(x * 3.7 + z * 5.1 + time * 6.5);
  return {
    intensity: Math.max(0, Math.min(1, 0.25 + beat * 0.68 + twinkle * 0.15)),
    colorMix: Math.max(0, Math.min(1, twinkle * 0.7 + beat * 0.3)),
  };
}

export interface TimeOfDaySkySample {
  bgHex: number;
  fogHex: number;
  sunY: number;
  sunZ: number;
  sunColorHex: number;
  sunIntensity: number;
  ambientSkyHex: number;
  ambientGroundHex: number;
  ambientIntensity: number;
  starOpacity: number;
  isDaylight: boolean;
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function lerpHex(hexA: number, hexB: number, t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const ar = (hexA >> 16) & 255;
  const ag = (hexA >> 8) & 255;
  const ab = hexA & 255;
  const br = (hexB >> 16) & 255;
  const bg = (hexB >> 8) & 255;
  const bb = hexB & 255;
  return (lerpChannel(ar, br, c) << 16) | (lerpChannel(ag, bg, c) << 8) | lerpChannel(ab, bb, c);
}

/**
 * Smooth Day (0.0) -> Golden Hour (0.42) -> Magenta Dusk (0.68) -> Midnight (1.0) interpolator.
 */
export function evaluateTimeOfDaySky(t01: number): TimeOfDaySkySample {
  const t = Math.max(0, Math.min(1, Number.isFinite(t01) ? t01 : 1));

  const stops: Array<{
    t: number;
    bg: number;
    fog: number;
    sun: number;
    ambSky: number;
    ambGnd: number;
    sunInt: number;
    ambInt: number;
    star: number;
  }> = [
    {
      t: 0.0,
      bg: 0x3b7bc4,
      fog: 0x7cb0e0,
      sun: 0xfff4d6,
      ambSky: 0x93c5fd,
      ambGnd: 0x334155,
      sunInt: 1.55,
      ambInt: 0.92,
      star: 0.0,
    },
    {
      t: 0.42,
      bg: 0xc96b3b,
      fog: 0xe38b4f,
      sun: 0xffb347,
      ambSky: 0xfdba74,
      ambGnd: 0x3b2316,
      sunInt: 1.35,
      ambInt: 0.64,
      star: 0.06,
    },
    {
      t: 0.68,
      bg: 0x2a183b,
      fog: 0x5c264a,
      sun: 0xff5e6c,
      ambSky: 0xc084fc,
      ambGnd: 0x1e1326,
      sunInt: 0.62,
      ambInt: 0.34,
      star: 0.45,
    },
    {
      t: 1.0,
      bg: 0x03050a,
      fog: 0x050812,
      sun: 0xcbd5e1,
      ambSky: 0x1e293b,
      ambGnd: 0x04060a,
      sunInt: 0.16,
      ambInt: 0.12,
      star: 0.95,
    },
  ];

  let a = stops[0];
  let b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (t >= stops[i].t && t <= stops[i + 1].t) {
      a = stops[i];
      b = stops[i + 1];
      break;
    }
  }
  const span = Math.max(1e-4, b.t - a.t);
  const k = (t - a.t) / span;

  // Sun arcs from high sky (+46m) down behind the mainstage horizon (y = 5m at dusk), moon rises softly at night
  const sunY = t <= 0.78 ? 46 - (t / 0.78) * 41 : 5 + ((t - 0.78) / 0.22) * 26;
  const sunZ = -68;

  return {
    bgHex: lerpHex(a.bg, b.bg, k),
    fogHex: lerpHex(a.fog, b.fog, k),
    sunY,
    sunZ,
    sunColorHex: lerpHex(a.sun, b.sun, k),
    sunIntensity: a.sunInt + (b.sunInt - a.sunInt) * k,
    ambientSkyHex: lerpHex(a.ambSky, b.ambSky, k),
    ambientGroundHex: lerpHex(a.ambGnd, b.ambGnd, k),
    ambientIntensity: a.ambInt + (b.ambInt - a.ambInt) * k,
    starOpacity: a.star + (b.star - a.star) * k,
    isDaylight: t < 0.56,
  };
}

/**
 * Pure vertical wave offset (in meters) for Kinetic Winch Wave Height Automation.
 */
export function evaluateKineticWaveOffset(
  gx: number,
  gz: number,
  time: number,
  speed: number,
  amplitude = 0.85,
  bass = 0
): number {
  const sp = 0.6 + Math.max(0, Math.min(2, speed)) * 2.1;
  const phase = gx * 0.42 + gz * 0.35 - time * sp;
  const ripple = Math.sin(phase) * 0.7 + Math.cos(gx * 0.22 - gz * 0.28 + time * sp * 0.65) * 0.3;
  const boost = 1 + Math.max(0, Math.min(1, bass)) * 0.42;
  return ripple * amplitude * boost;
}

const AUTO_CAM_SEQUENCE: CameraPresetId[] = ['front', 'crowd', 'dj', 'rail'];

export function selectNextAutoCamPreset(current: CameraPresetId, step = 1): CameraPresetId {
  const idx = AUTO_CAM_SEQUENCE.indexOf(current);
  const base = idx === -1 ? 0 : idx;
  const next = (base + step + AUTO_CAM_SEQUENCE.length * 4) % AUTO_CAM_SEQUENCE.length;
  return AUTO_CAM_SEQUENCE[next];
}

/**
 * Pure distance-based 3D spatial audio curve (simulates outdoor air absorption + sub proximity).
 */
export function computeSpatialAudioParams(camDistMeters: number): {
  gainMul: number;
  lowpassHz: number;
  bassBoostDb: number;
} {
  const d = Math.max(0, Math.min(90, Number.isFinite(camDistMeters) ? camDistMeters : 14));
  // Reference listening distance ~12m = full presence
  const nearFactor = Math.max(0, Math.min(1, 1 - (d - 4) / 22));
  const farNorm = Math.max(0, Math.min(1, (d - 10) / 50));
  const gainMul = Math.max(0.28, Math.min(1.08, 1.04 - farNorm * 0.66));
  const lowpassHz = Math.round(18000 - farNorm * 14200);
  const bassBoostDb = Math.round((nearFactor * 4.5 - farNorm * 2.5) * 10) / 10;
  return { gainMul, lowpassHz, bassBoostDb };
}

// ---------------------------------------------------------------------------
// Node-safe procedural canvas texture helpers
// ---------------------------------------------------------------------------

function makeFallbackTexture(): THREE.DataTexture {
  const data = new Uint8Array([255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

function createGoboTexture(pattern: Exclude<GoboPatternId, 'none'>): THREE.Texture {
  if (typeof document === 'undefined') return makeFallbackTexture();
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return makeFallbackTexture();

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';

  if (pattern === 'star') {
    const spikes = 7;
    const outer = 104;
    const inner = 42;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (pattern === 'rings') {
    for (const r of [24, 54, 84, 108]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.lineWidth = r === 108 ? 6 : 8;
      ctx.setLineDash(r === 54 || r === 84 ? [22, 14] : []);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  } else if (pattern === 'triangles') {
    for (const rot of [0, Math.PI]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
        const px = Math.cos(a) * 102;
        const py = Math.sin(a) * 102;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.lineWidth = 9;
      ctx.stroke();
      ctx.restore();
    }
  } else if (pattern === 'grid') {
    for (let gx = -3; gx <= 3; gx++) {
      for (let gy = -3; gy <= 3; gy++) {
        const px = cx + gx * 30;
        const py = cy + gy * 30;
        if (Math.hypot(px - cx, py - cy) > 106) continue;
        ctx.beginPath();
        ctx.arc(px, py, 7.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // radial
    const rays = 14;
    for (let i = 0; i < rays; i++) {
      const a = (i * Math.PI * 2) / rays;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
      ctx.lineTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110);
      ctx.lineWidth = 7;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft circular vignette mask so edges never square off
  ctx.globalCompositeOperation = 'destination-in';
  const grad = ctx.createRadialGradient(cx, cy, 78, cx, cy, 124);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createCityWindowTexture(): THREE.Texture {
  if (typeof document === 'undefined') return makeFallbackTexture();
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return makeFallbackTexture();

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 128, 256);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  for (let y = 8; y < 248; y += 12) {
    for (let x = 8; x < 120; x += 14) {
      const r = rand();
      if (r < 0.42) continue;
      if (r > 0.92) ctx.fillStyle = '#38bdf8';
      else if (r > 0.74) ctx.fillStyle = '#fde68a';
      else ctx.fillStyle = '#94a3b8';
      ctx.globalAlpha = 0.28 + rand() * 0.65;
      ctx.fillRect(x, y, 8, 6);
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Main 3D Atmosphere & Crowd FX Controller
// ---------------------------------------------------------------------------

export interface ProAtmosphereFxController {
  root: THREE.Group;
  getActiveSurrounding: () => VenueSurroundingId;
  getSunSkySample: () => TimeOfDaySkySample | null;
  update: (
    time: number,
    delta: number,
    cState: ConsoleState,
    audio: AudioMetrics,
    primaryColor: THREE.Color,
    secondaryColor: THREE.Color
  ) => TimeOfDaySkySample | null;
  dispose: () => void;
}

const WRISTBAND_COUNT = 1200;
const WATERFALL_COUNT = 600;
const STREAMER_COUNT = 240;
const BALLOON_COUNT = 14;
const GOBO_POOL_COUNT = 6;

export function createProAtmosphereFx(
  scene: THREE.Scene,
  glowTexture: THREE.Texture
): ProAtmosphereFxController {
  const root = new THREE.Group();
  root.userData.excludeFromBounds = true;
  scene.add(root);

  const sharedDisposables: Array<{ dispose: () => void }> = [];

  // Deterministic pseudo-random helper for clean repeatable layouts
  let rng = 918273;
  const nextRand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 0xffffffff;
  };

  // =========================================================================
  // 1. Stadium LED Wristbands (Coldplay-style audience glow matrix)
  // =========================================================================
  const wbGeo = new THREE.SphereGeometry(0.052, 6, 5);
  const wbMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  sharedDisposables.push(wbGeo, wbMat);

  const wbMesh = new THREE.InstancedMesh(wbGeo, wbMat, WRISTBAND_COUNT);
  wbMesh.frustumCulled = false;
  wbMesh.visible = false;
  wbMesh.renderOrder = 4;
  wbMesh.userData.excludeFromBounds = true;

  const wbBaseX = new Float32Array(WRISTBAND_COUNT);
  const wbBaseY = new Float32Array(WRISTBAND_COUNT);
  const wbBaseZ = new Float32Array(WRISTBAND_COUNT);
  const wbPhase = new Float32Array(WRISTBAND_COUNT);
  const wbDummy = new THREE.Object3D();
  const wbCol = new THREE.Color();

  for (let i = 0; i < WRISTBAND_COUNT; i++) {
    // Organic dense curved fan across the audience pit & wings
    const row = Math.floor(i / 40);
    const colIdx = i % 40;
    const spreadX = (colIdx / 39 - 0.5) * (36 + row * 0.45) + (nextRand() - 0.5) * 0.9;
    const depthZ = 4.6 + (row / 29) * 21.5 + (nextRand() - 0.5) * 0.7;
    wbBaseX[i] = spreadX;
    wbBaseY[i] = 1.05 + nextRand() * 0.52;
    wbBaseZ[i] = depthZ;
    wbPhase[i] = nextRand() * Math.PI * 2;
    wbDummy.position.set(spreadX, wbBaseY[i], depthZ);
    wbDummy.scale.setScalar(1);
    wbDummy.updateMatrix();
    wbMesh.setMatrixAt(i, wbDummy.matrix);
    wbMesh.setColorAt(i, wbCol.setRGB(0.1, 0.9, 1.0));
  }
  wbMesh.instanceMatrix.needsUpdate = true;
  if (wbMesh.instanceColor) wbMesh.instanceColor.needsUpdate = true;
  root.add(wbMesh);

  // =========================================================================
  // 2. Waterfall Pyro Sparks (cascading molten curtain from overhead truss)
  // =========================================================================
  const wfPos = new Float32Array(WATERFALL_COUNT * 3);
  const wfVelY = new Float32Array(WATERFALL_COUNT);
  const wfDriftX = new Float32Array(WATERFALL_COUNT);
  const wfColor = new Float32Array(WATERFALL_COUNT * 3);
  for (let i = 0; i < WATERFALL_COUNT; i++) {
    const i3 = i * 3;
    wfPos[i3] = (nextRand() - 0.5) * 16.5;
    wfPos[i3 + 1] = 0.2 + nextRand() * 9.0;
    wfPos[i3 + 2] = -5.6 + (nextRand() - 0.5) * 0.8;
    wfVelY[i] = 2.6 + nextRand() * 3.8;
    wfDriftX[i] = (nextRand() - 0.5) * 0.75;
    const warm = nextRand();
    wfColor[i3] = 1.0;
    wfColor[i3 + 1] = 0.62 + warm * 0.34;
    wfColor[i3 + 2] = 0.14 + warm * 0.35;
  }
  const wfGeo = new THREE.BufferGeometry();
  wfGeo.setAttribute('position', new THREE.BufferAttribute(wfPos, 3));
  wfGeo.setAttribute('color', new THREE.BufferAttribute(wfColor, 3));
  const wfMat = new THREE.PointsMaterial({
    size: 0.42,
    map: glowTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  sharedDisposables.push(wfGeo, wfMat);
  const wfPoints = new THREE.Points(wfGeo, wfMat);
  wfPoints.frustumCulled = false;
  wfPoints.visible = false;
  wfPoints.renderOrder = 6;
  root.add(wfPoints);

  // =========================================================================
  // 3. Metallic Streamers Burst (gold / silver / cyan fluttering ribbons)
  // =========================================================================
  const stGeo = new THREE.PlaneGeometry(0.06, 1.45);
  const stMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
    toneMapped: false,
  });
  sharedDisposables.push(stGeo, stMat);
  const stMesh = new THREE.InstancedMesh(stGeo, stMat, STREAMER_COUNT);
  stMesh.frustumCulled = false;
  stMesh.visible = false;
  stMesh.renderOrder = 5;

  const stPx = new Float32Array(STREAMER_COUNT);
  const stPy = new Float32Array(STREAMER_COUNT);
  const stPz = new Float32Array(STREAMER_COUNT);
  const stVx = new Float32Array(STREAMER_COUNT);
  const stVy = new Float32Array(STREAMER_COUNT);
  const stVz = new Float32Array(STREAMER_COUNT);
  const stRot = new Float32Array(STREAMER_COUNT);
  const stSpin = new Float32Array(STREAMER_COUNT);
  const stDummy = new THREE.Object3D();
  const stPalette = [0xfbbf24, 0xfef08a, 0xe2e8f0, 0x38bdf8, 0xf472b6];
  const stTmpCol = new THREE.Color();
  for (let i = 0; i < STREAMER_COUNT; i++) {
    stTmpCol.setHex(stPalette[i % stPalette.length]);
    stMesh.setColorAt(i, stTmpCol);
  }
  if (stMesh.instanceColor) stMesh.instanceColor.needsUpdate = true;
  root.add(stMesh);

  let lastStreamersSeq = 0;
  let streamerLife = 0;

  function triggerStreamersBurst() {
    streamerLife = 6.5;
    for (let i = 0; i < STREAMER_COUNT; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const cannonX = side * (3.5 + nextRand() * 6.5);
      stPx[i] = cannonX;
      stPy[i] = 2.4 + nextRand() * 1.2;
      stPz[i] = 0.5 + (nextRand() - 0.5) * 2.0;
      stVx[i] = -side * (1.2 + nextRand() * 4.5) + (nextRand() - 0.5) * 4.5;
      stVy[i] = 8.5 + nextRand() * 7.5;
      stVz[i] = 3.5 + nextRand() * 8.5;
      stRot[i] = nextRand() * Math.PI * 2;
      stSpin[i] = (nextRand() - 0.5) * 7.0;
    }
    stMesh.visible = true;
  }

  // =========================================================================
  // 4. Giant Glowing Arena Balloons (bouncing over the crowd)
  // =========================================================================
  const balloonGroup = new THREE.Group();
  balloonGroup.visible = false;
  root.add(balloonGroup);

  const balloonGeo = new THREE.SphereGeometry(0.78, 16, 12);
  sharedDisposables.push(balloonGeo);
  interface BalloonEntry {
    mesh: THREE.Mesh;
    mat: THREE.MeshStandardMaterial;
    baseX: number;
    baseZ: number;
    radiusX: number;
    radiusZ: number;
    speed: number;
    phase: number;
    useSecondary: boolean;
  }
  const balloons: BalloonEntry[] = [];
  for (let i = 0; i < BALLOON_COUNT; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0x38bdf8 : 0xf472b6,
      emissive: i % 2 === 0 ? 0x0ea5e9 : 0xe11d48,
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.08,
      transparent: true,
      opacity: 0.86,
    });
    sharedDisposables.push(mat);
    const mesh = new THREE.Mesh(balloonGeo, mat);
    const scale = 0.82 + nextRand() * 0.58;
    mesh.scale.setScalar(scale);
    balloonGroup.add(mesh);
    balloons.push({
      mesh,
      mat,
      baseX: (i / (BALLOON_COUNT - 1) - 0.5) * 24 + (nextRand() - 0.5) * 2.5,
      baseZ: 7.5 + nextRand() * 14.0,
      radiusX: 1.6 + nextRand() * 2.4,
      radiusZ: 1.2 + nextRand() * 2.2,
      speed: 0.55 + nextRand() * 0.65,
      phase: nextRand() * Math.PI * 2,
      useSecondary: i % 2 === 1,
    });
  }

  // =========================================================================
  // 5. Moving-Head Gobo Floor Projections
  // =========================================================================
  const goboGroup = new THREE.Group();
  goboGroup.visible = false;
  root.add(goboGroup);

  const goboTextures: Partial<Record<Exclude<GoboPatternId, 'none'>, THREE.Texture>> = {};
  const goboPlaneGeo = new THREE.PlaneGeometry(7.2, 7.2);
  goboPlaneGeo.rotateX(-Math.PI / 2);
  sharedDisposables.push(goboPlaneGeo);

  const goboEntries: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }> = [];
  for (let i = 0; i < GOBO_POOL_COUNT; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    sharedDisposables.push(mat);
    const mesh = new THREE.Mesh(goboPlaneGeo, mat);
    mesh.position.set(0, 0.038 + i * 0.002, 8);
    mesh.renderOrder = 2;
    goboGroup.add(mesh);
    goboEntries.push({ mesh, mat, phase: (i / GOBO_POOL_COUNT) * Math.PI * 2 });
  }
  let activeGoboPattern: GoboPatternId = 'none';

  // =========================================================================
  // 6. Dynamic Sun / Moon Disc + Starfield + Key Directional Light
  // =========================================================================
  const celestialGroup = new THREE.Group();
  celestialGroup.visible = false;
  root.add(celestialGroup);

  const sunDiscGeo = new THREE.SphereGeometry(5.6, 20, 16);
  const sunDiscMat = new THREE.MeshBasicMaterial({
    color: 0xffc86b,
    fog: false,
    toneMapped: false,
  });
  const sunHaloGeo = new THREE.PlaneGeometry(34, 34);
  const sunHaloMat = new THREE.MeshBasicMaterial({
    map: glowTexture,
    color: 0xff8c42,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  sharedDisposables.push(sunDiscGeo, sunDiscMat, sunHaloGeo, sunHaloMat);
  const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
  const sunHalo = new THREE.Mesh(sunHaloGeo, sunHaloMat);
  celestialGroup.add(sunDisc, sunHalo);

  const sunKeyLight = new THREE.DirectionalLight(0xffcf88, 0);
  sunKeyLight.position.set(0, 32, -48);
  celestialGroup.add(sunKeyLight);

  // Subtle upper sky starfield dome for twilight / dusk / night
  const starCount = 340;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = nextRand() * Math.PI * 2;
    const phi = nextRand() * Math.PI * 0.42;
    const r = 74;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r * 0.72 + 12;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe2e8f0,
    size: 0.65,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  sharedDisposables.push(starGeo, starMat);
  const starPoints = new THREE.Points(starGeo, starMat);
  starPoints.frustumCulled = false;
  celestialGroup.add(starPoints);

  // =========================================================================
  // 7. Surrounding Venue Shells (built on-demand & disposed on switch)
  // =========================================================================
  const venueGroup = new THREE.Group();
  root.add(venueGroup);
  let activeSurrounding: VenueSurroundingId = 'none';
  let venueDisposables: Array<{ dispose: () => void }> = [];

  function clearVenueShell() {
    while (venueGroup.children.length > 0) {
      venueGroup.remove(venueGroup.children[0]);
    }
    for (const d of venueDisposables) d.dispose();
    venueDisposables = [];
  }

  function buildVenueShell(id: VenueSurroundingId) {
    clearVenueShell();
    activeSurrounding = id;
    if (id === 'none') return;

    if (id === 'stadium') {
      const concreteMat = new THREE.MeshStandardMaterial({
        color: 0x1b2230,
        roughness: 0.78,
        metalness: 0.14,
      });
      const fasciaMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.55,
        toneMapped: false,
      });
      const floodMat = new THREE.MeshBasicMaterial({
        color: 0xf8fafc,
        toneMapped: false,
      });
      venueDisposables.push(concreteMat, fasciaMat, floodMat);

      // 4 tiered bowl rings surrounding the arena floor
      for (let tier = 0; tier < 4; tier++) {
        const innerR = 31 + tier * 3.4;
        const h = 3.2 + tier * 2.8;
        const geo = new THREE.CylinderGeometry(innerR + 2.6, innerR, h, 40, 1, true);
        venueDisposables.push(geo);
        const mat = concreteMat;
        const ring = new THREE.Mesh(geo, mat);
        ring.position.y = h * 0.5;
        ring.material.side = THREE.DoubleSide;
        venueGroup.add(ring);

        if (tier === 1 || tier === 3) {
          const stripGeo = new THREE.TorusGeometry(innerR + 0.4, 0.18, 6, 48);
          stripGeo.rotateX(Math.PI / 2);
          venueDisposables.push(stripGeo);
          const strip = new THREE.Mesh(stripGeo, fasciaMat);
          strip.position.y = h + 0.1;
          venueGroup.add(strip);
        }
      }

      // 8 stadium floodlight towers perched around the upper rim
      const poleGeo = new THREE.BoxGeometry(0.9, 10.5, 0.9);
      const headGeo = new THREE.BoxGeometry(4.2, 1.4, 0.5);
      venueDisposables.push(poleGeo, headGeo);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const r = 42.5;
        const g = new THREE.Group();
        g.position.set(Math.cos(a) * r, 11.5, Math.sin(a) * r);
        g.lookAt(0, 6, 0);
        const pole = new THREE.Mesh(poleGeo, concreteMat);
        pole.position.y = 5.2;
        const head = new THREE.Mesh(headGeo, floodMat);
        head.position.set(0, 10.6, 0.4);
        g.add(pole, head);
        venueGroup.add(g);
      }
      return;
    }

    if (id === 'mountains') {
      const rockMat = new THREE.MeshStandardMaterial({
        color: 0x1b2434,
        roughness: 0.92,
        metalness: 0.04,
        flatShading: true,
      });
      const capMat = new THREE.MeshStandardMaterial({
        color: 0x9fb8d4,
        roughness: 0.72,
        metalness: 0.06,
        flatShading: true,
      });
      venueDisposables.push(rockMat, capMat);

      const peakCount = 26;
      for (let i = 0; i < peakCount; i++) {
        const a = (i / peakCount) * Math.PI * 2;
        const r = 44 + (i % 3) * 8;
        const h = 15 + ((i * 19) % 21);
        const rad = 11 + ((i * 7) % 9);
        const coneGeo = new THREE.ConeGeometry(rad, h, 6);
        venueDisposables.push(coneGeo);
        const peak = new THREE.Mesh(coneGeo, rockMat);
        peak.position.set(Math.cos(a) * r, h * 0.46, Math.sin(a) * r);
        peak.rotation.y = i * 0.9;
        venueGroup.add(peak);

        if (h > 23) {
          const capGeo = new THREE.ConeGeometry(rad * 0.34, h * 0.32, 6);
          venueDisposables.push(capGeo);
          const cap = new THREE.Mesh(capGeo, capMat);
          cap.position.set(peak.position.x, h * 0.79, peak.position.z);
          cap.rotation.y = peak.rotation.y;
          venueGroup.add(cap);
        }
      }
      return;
    }

    if (id === 'city_skyline') {
      const winTex = createCityWindowTexture();
      const bldgMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        map: winTex,
        emissiveMap: winTex,
        emissive: new THREE.Color(0xcbd5e1),
        emissiveIntensity: 0.75,
        roughness: 0.55,
        metalness: 0.35,
      });
      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, toneMapped: false });
      const beaconGeo = new THREE.SphereGeometry(0.28, 6, 6);
      venueDisposables.push(winTex, bldgMat, beaconMat, beaconGeo);

      const count = 34;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const r = 41 + (i % 4) * 5.5;
        const bw = 4.5 + ((i * 5) % 6);
        const bd = 4.5 + ((i * 3) % 5);
        const bh = 12 + ((i * 17) % 28);
        const geo = new THREE.BoxGeometry(bw, bh, bd);
        venueDisposables.push(geo);
        const tower = new THREE.Mesh(geo, bldgMat);
        tower.position.set(Math.cos(a) * r, bh * 0.5, Math.sin(a) * r);
        tower.lookAt(0, bh * 0.5, 0);
        venueGroup.add(tower);

        if (bh > 28) {
          const beacon = new THREE.Mesh(beaconGeo, beaconMat);
          beacon.position.set(tower.position.x, bh + 0.5, tower.position.z);
          venueGroup.add(beacon);
        }
      }
      return;
    }

    if (id === 'island_sea') {
      const waterGeo = new THREE.RingGeometry(29.5, 96, 48);
      waterGeo.rotateX(-Math.PI / 2);
      const waterMat = new THREE.MeshStandardMaterial({
        color: 0x062c44,
        roughness: 0.14,
        metalness: 0.45,
      });
      const sandMat = new THREE.MeshStandardMaterial({
        color: 0x5c4732,
        roughness: 0.9,
      });
      const cliffMat = new THREE.MeshStandardMaterial({
        color: 0x16382b,
        roughness: 0.88,
        flatShading: true,
      });
      venueDisposables.push(waterGeo, waterMat, sandMat, cliffMat);
      const sea = new THREE.Mesh(waterGeo, waterMat);
      sea.position.y = -0.04;
      venueGroup.add(sea);

      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.25;
        const r = 48 + (i % 3) * 10;
        const rad = 7 + (i % 4) * 3.5;
        const baseGeo = new THREE.CylinderGeometry(rad * 0.85, rad, 1.4, 10);
        const hillGeo = new THREE.ConeGeometry(rad * 0.7, 5 + (i % 5) * 3.2, 7);
        venueDisposables.push(baseGeo, hillGeo);
        const base = new THREE.Mesh(baseGeo, sandMat);
        base.position.set(Math.cos(a) * r, 0.5, Math.sin(a) * r);
        const hill = new THREE.Mesh(hillGeo, cliffMat);
        hill.position.set(base.position.x, 1.2 + ((5 + (i % 5) * 3.2) * 0.45), base.position.z);
        venueGroup.add(base, hill);
      }
      return;
    }

    // mega_tent — soaring vaulted tension-cable festival canopy ribs (Sahara/Megastructure vibe)
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x262e3d,
      metalness: 0.8,
      roughness: 0.35,
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x0d1320,
      roughness: 0.85,
      metalness: 0.08,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    });
    const ledRibMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.48,
      toneMapped: false,
    });
    venueDisposables.push(steelMat, canopyMat, ledRibMat);

    const archSpan = 26;
    const ribGeo = new THREE.TorusGeometry(archSpan, 0.42, 8, 36, Math.PI);
    const ledGeo = new THREE.TorusGeometry(archSpan - 0.55, 0.1, 6, 36, Math.PI);
    venueDisposables.push(ribGeo, ledGeo);
    for (let z = -18; z <= 24; z += 7) {
      const rib = new THREE.Mesh(ribGeo, steelMat);
      rib.position.set(0, 0, z);
      const led = new THREE.Mesh(ledGeo, ledRibMat);
      led.position.set(0, 0, z);
      venueGroup.add(rib, led);
    }
    const roofGeo = new THREE.CylinderGeometry(archSpan + 0.5, archSpan + 0.5, 44, 28, 1, true, -Math.PI / 2, Math.PI);
    roofGeo.rotateZ(Math.PI / 2);
    roofGeo.rotateY(Math.PI / 2);
    venueDisposables.push(roofGeo);
    const roof = new THREE.Mesh(roofGeo, canopyMat);
    roof.position.set(0, 0, 3);
    venueGroup.add(roof);
  }

  let autoSunsetPhase = 0;
  let lastSkySample: TimeOfDaySkySample | null = null;
  const _goboCol = new THREE.Color();

  return {
    root,
    getActiveSurrounding() {
      return activeSurrounding;
    },
    getSunSkySample() {
      return lastSkySample;
    },
    update(time, delta, cState, audio, primaryColor, secondaryColor) {
      const dt = Math.min(0.05, Math.max(0.001, delta));
      const live = cState.masterPower && !cState.momentaryBlackoutHold;
      const dimmer = Math.max(0.15, cState.masterDimmer);

      // 1. Surrounding venue shell switch
      const targetSurrounding: VenueSurroundingId = cState.venueSurrounding ?? 'none';
      if (targetSurrounding !== activeSurrounding) {
        buildVenueShell(targetSurrounding);
      }

      // 2. Dynamic Day -> Sunset -> Night cycle
      const autoCycle = Boolean(cState.autoSunsetCycle);
      const rawTod = typeof cState.timeOfDay === 'number' ? cState.timeOfDay : 1;
      if (autoCycle || rawTod < 0.985) {
        if (autoCycle) {
          autoSunsetPhase = (autoSunsetPhase + dt * 0.045) % 1;
        }
        const effectiveT = autoCycle
          ? 0.5 - 0.5 * Math.cos(autoSunsetPhase * Math.PI * 2)
          : rawTod;
        const sample = evaluateTimeOfDaySky(effectiveT);
        lastSkySample = sample;
        celestialGroup.visible = true;
        sunDisc.position.set(14 - effectiveT * 28, sample.sunY, sample.sunZ);
        sunHalo.position.copy(sunDisc.position);
        sunHalo.position.z += 0.6;
        sunDiscMat.color.setHex(sample.sunColorHex);
        sunHaloMat.color.setHex(sample.sunColorHex);
        sunHaloMat.opacity = effectiveT > 0.78 ? 0.25 : 0.68;
        sunKeyLight.position.set(sunDisc.position.x * 0.7, Math.max(6, sample.sunY), -42);
        sunKeyLight.color.setHex(sample.sunColorHex);
        sunKeyLight.intensity = sample.sunIntensity;
        starMat.opacity = sample.starOpacity;
      } else {
        lastSkySample = null;
        celestialGroup.visible = false;
      }

      // 3. Stadium LED Wristbands
      const wbMode: WristbandModeId = cState.wristbandMode ?? 'off';
      if (wbMode !== 'off' && live) {
        wbMesh.visible = true;
        for (let i = 0; i < WRISTBAND_COUNT; i++) {
          const x = wbBaseX[i];
          const z = wbBaseZ[i];
          const s = evaluateWristbandPattern(wbMode, x, z, time, audio.beatPulse);
          const bob = Math.sin(time * 4.2 + wbPhase[i]) * (0.08 + audio.bass * 0.22);
          wbDummy.position.set(x, wbBaseY[i] + bob, z);
          const sc = 0.55 + s.intensity * (1.25 + audio.beatPulse * 0.55);
          wbDummy.scale.setScalar(sc);
          wbDummy.updateMatrix();
          wbMesh.setMatrixAt(i, wbDummy.matrix);

          wbCol.copy(primaryColor).lerp(secondaryColor, s.colorMix);
          const gain = (0.2 + s.intensity * 1.35) * dimmer;
          wbCol.multiplyScalar(gain);
          wbMesh.setColorAt(i, wbCol);
        }
        wbMesh.instanceMatrix.needsUpdate = true;
        if (wbMesh.instanceColor) wbMesh.instanceColor.needsUpdate = true;
      } else {
        wbMesh.visible = false;
      }

      // 4. Waterfall Pyro Sparks
      const wfOn = Boolean(cState.waterfallPyroActive) && !cState.momentaryBlackoutHold;
      wfPoints.visible = wfOn;
      if (wfOn) {
        const posAttr = wfGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < WATERFALL_COUNT; i++) {
          const i3 = i * 3;
          wfPos[i3 + 1] -= wfVelY[i] * dt * (1 + audio.bass * 0.35);
          wfPos[i3] += Math.sin(time * 4 + i) * wfDriftX[i] * dt;
          if (wfPos[i3 + 1] < 0.08) {
            wfPos[i3] = (nextRand() - 0.5) * 16.5;
            wfPos[i3 + 1] = 8.4 + nextRand() * 1.4;
            wfPos[i3 + 2] = -5.6 + (nextRand() - 0.5) * 0.8;
          }
        }
        posAttr.needsUpdate = true;
        wfMat.opacity = 0.72 + audio.high * 0.28;
      }

      // 5. Metallic Streamers Burst
      const seq = cState.streamersSeq ?? 0;
      if (seq > lastStreamersSeq) {
        lastStreamersSeq = seq;
        triggerStreamersBurst();
      }
      if (streamerLife > 0) {
        streamerLife -= dt;
        const fade = Math.max(0, Math.min(1, streamerLife / 1.4));
        stMat.opacity = fade * 0.95;
        for (let i = 0; i < STREAMER_COUNT; i++) {
          stVy[i] -= 5.8 * dt;
          // Air drag for authentic fluttering streamer fall
          stVx[i] *= Math.exp(-dt * 0.85);
          stVz[i] *= Math.exp(-dt * 0.85);
          if (stVy[i] < -2.6) stVy[i] = -2.6;

          stPx[i] += stVx[i] * dt + Math.sin(time * 5 + i) * 0.65 * dt;
          stPy[i] = Math.max(0.08, stPy[i] + stVy[i] * dt);
          stPz[i] += stVz[i] * dt;
          stRot[i] += stSpin[i] * dt;

          stDummy.position.set(stPx[i], stPy[i], stPz[i]);
          stDummy.rotation.set(stRot[i], stRot[i] * 0.7, Math.sin(time * 4 + i) * 0.9);
          stDummy.scale.set(1, 0.85 + Math.sin(time * 8 + i) * 0.25, 1);
          stDummy.updateMatrix();
          stMesh.setMatrixAt(i, stDummy.matrix);
        }
        stMesh.instanceMatrix.needsUpdate = true;
        if (streamerLife <= 0) stMesh.visible = false;
      }

      // 6. Giant Glowing Arena Balloons
      const balloonsOn = Boolean(cState.arenaBalloonsActive);
      balloonGroup.visible = balloonsOn;
      if (balloonsOn) {
        for (let i = 0; i < balloons.length; i++) {
          const b = balloons[i];
          const t = time * b.speed + b.phase;
          const bounce = Math.abs(Math.sin(t * 2.15)) * (2.6 + audio.bass * 1.4);
          b.mesh.position.set(
            b.baseX + Math.sin(t * 0.75) * b.radiusX,
            2.15 + bounce,
            b.baseZ + Math.cos(t * 0.62) * b.radiusZ
          );
          b.mesh.rotation.y = t * 0.5;
          const targetCol = b.useSecondary ? secondaryColor : primaryColor;
          b.mat.color.copy(targetCol);
          b.mat.emissive.copy(targetCol);
          b.mat.emissiveIntensity = live ? 0.45 + dimmer * (0.45 + audio.beatPulse * 0.6) : 0.15;
        }
      }

      // 7. Moving-Head Gobo Floor Projections
      const goboId: GoboPatternId = cState.goboPattern ?? 'none';
      if (goboId !== 'none' && live) {
        if (activeGoboPattern !== goboId) {
          let tex = goboTextures[goboId];
          if (!tex) {
            tex = createGoboTexture(goboId);
            goboTextures[goboId] = tex;
            sharedDisposables.push(tex);
          }
          for (const g of goboEntries) {
            g.mat.map = tex;
            g.mat.needsUpdate = true;
          }
          activeGoboPattern = goboId;
        }
        goboGroup.visible = true;
        const speed = 0.35 + cState.movementSpeed * 1.65;
        for (let i = 0; i < goboEntries.length; i++) {
          const g = goboEntries[i];
          const a = time * speed * 0.55 + g.phase;
          const x = Math.cos(a) * (10.5 + (i % 2) * 3.8);
          const z = 11.5 + Math.sin(a * 1.3) * 7.2;
          g.mesh.position.set(x, 0.04 + i * 0.002, z);
          g.mesh.rotation.y = time * (i % 2 === 0 ? 0.9 : -0.9) * speed;
          const sc = 0.82 + cState.beamZoom * 0.45 + audio.beatPulse * 0.18;
          g.mesh.scale.setScalar(sc);
          _goboCol.copy(i % 2 === 0 ? primaryColor : secondaryColor);
          g.mat.color.copy(_goboCol);
          g.mat.opacity = Math.min(0.72, (0.34 + audio.energy * 0.25 + audio.beatPulse * 0.18) * dimmer);
        }
      } else {
        goboGroup.visible = false;
      }

      return lastSkySample;
    },
    dispose() {
      clearVenueShell();
      scene.remove(root);
      wbMesh.dispose();
      stMesh.dispose();
      for (const d of sharedDisposables) d.dispose();
    },
  };
}
