import * as THREE from 'three';
import type { ConsoleState } from '../types/stage';
import { playMortarLaunchSound, playShellDetonationSound } from '../audio/fireworkAudio';
import { createSmokeCloudTexture } from './stageTextures';

export interface FlameCannonAnchor {
  x: number;
  y: number;
  z: number;
  dirX: number;
  dirY: number;
  dirZ: number;
}

export interface MortarAnchor {
  x: number;
  y: number;
  z: number;
  dirX: number;
  dirY: number;
  dirZ: number;
  isMine?: boolean;
}

export interface ArenaFxUpdateParams {
  delta: number;
  wallNow: number;
  viewportHeight: number;
  consoleState: ConsoleState;
  fakeoutScale: number;
  stageLightColor?: THREE.Color;
  stageLightsActive?: boolean;
}

export interface ArenaFxSystems {
  setFlameCannonAnchors: (anchors: FlameCannonAnchor[]) => void;
  setMortarAnchors: (anchors: MortarAnchor[]) => void;
  update: (params: ArenaFxUpdateParams) => {
    smokeDensityBoost: number;
    fireworkFlashBoost: number;
    flameCannonGlow: number;
  };
  dispose: () => void;
}

export type FireworkStyle =
  | 'gold_brocade_willow'
  | 'crimson_chrysanthemum'
  | 'cyan_silver_peony'
  | 'crossette_split'
  | 'violet_gold_palm'
  | 'saturn_ring_strobe';

interface ScheduledShell {
  delay: number;
  style: FireworkStyle;
  launchX: number;
  launchY: number;
  launchZ: number;
  vx: number;
  vy: number;
  vz: number;
  isMine?: boolean;
  withWhistle?: boolean;
}

const SMOKE_COUNT = 150;
const FW_MAX_PARTICLES = 3200;
const FW_MAX_STREAKS = 2000;
const FW_SMOKE_COUNT = 64;
const PYRO_FLAME_COUNT = 240;
const PYRO_EMBER_COUNT = 180;
const PYRO_SMOKE_COUNT = 90;

const _colTmp = new THREE.Color();
const _colGoldCore = new THREE.Color(0xfff6c4);
const _colGoldMid = new THREE.Color(0xffbe2e);
const _colGoldEmber = new THREE.Color(0xd9530f);
const _colCrimson = new THREE.Color(0xff1b3c);
const _colCrimsonDeep = new THREE.Color(0xa60c28);
const _colPureWhite = new THREE.Color(0xffffff);
const _colSilverBlue = new THREE.Color(0xd6ecff);
const _colCyanCore = new THREE.Color(0x98fbff);
const _colCyanTrail = new THREE.Color(0x00a2ff);
const _colRoyalBlue = new THREE.Color(0x1f4bff);
const _colCrossetteHot = new THREE.Color(0xffe999);
const _colCrossetteMagenta = new THREE.Color(0xff33aa);
const _colCrossetteAqua = new THREE.Color(0x38f8ff);
const _colViolet = new THREE.Color(0xb44cff);
const _colVioletDeep = new THREE.Color(0x5c18d4);
const _colSaturnNeon = new THREE.Color(0x33ffd6);
const _colSaturnCore = new THREE.Color(0xff9f1a);

const _colPyroCore = new THREE.Color(0xfff7d1);
const _colPyroMid = new THREE.Color(0xff7b14);
const _colPyroTip = new THREE.Color(0xc91a00);

export function createArenaFxSystems(
  scene: THREE.Scene,
  glowTexture: THREE.Texture
): ArenaFxSystems {
  const smokeTex = createSmokeCloudTexture();

  // =========================================================================
  // 1. HEAVY ARENA VOLUMETRIC SMOKE BLAST (MEGA SMOKE)
  // =========================================================================
  const smokeGeo = new THREE.BufferGeometry();
  const smokePos = new Float32Array(SMOKE_COUNT * 3);
  const smokeSize = new Float32Array(SMOKE_COUNT);
  const smokeAlpha = new Float32Array(SMOKE_COUNT);
  const smokeRot = new Float32Array(SMOKE_COUNT);
  const smokeSeed = new Float32Array(SMOKE_COUNT);

  const smokeVx = new Float32Array(SMOKE_COUNT);
  const smokeVy = new Float32Array(SMOKE_COUNT);
  const smokeVz = new Float32Array(SMOKE_COUNT);
  const smokeAge = new Float32Array(SMOKE_COUNT);
  const smokeMaxAge = new Float32Array(SMOKE_COUNT);
  const smokeRotSpeed = new Float32Array(SMOKE_COUNT);
  const smokeBaseSize = new Float32Array(SMOKE_COUNT);

  const resetSmokeParticle = (i: number, initialPhase: number) => {
    const lane = i % 5;
    const laneX = lane === 0 ? -9.5 : lane === 1 ? -4.5 : lane === 2 ? 0 : lane === 3 ? 4.5 : 9.5;
    const jitterX = (Math.sin(i * 17.31 + initialPhase * 9.1) * 0.5 + 0.5 - 0.5) * 4.4;
    const baseZ = lane === 2 ? -1.8 : -3.4;
    const jitterZ = (Math.cos(i * 23.7 + initialPhase * 7.3) * 0.5 + 0.5) * 6.5;

    smokePos[i * 3] = laneX + jitterX;
    smokePos[i * 3 + 1] = 0.55 + ((i * 0.37) % 1.4);
    smokePos[i * 3 + 2] = baseZ + jitterZ;

    smokeVx[i] = laneX * -0.05 + Math.sin(i * 11.7) * 0.85;
    smokeVy[i] = 0.55 + ((i * 0.29) % 0.85);
    smokeVz[i] = 0.65 + ((i * 0.43) % 1.45);

    smokeMaxAge[i] = 3.2 + ((i * 0.61) % 2.4);
    smokeAge[i] = initialPhase * smokeMaxAge[i];
    smokeRot[i] = (i * 1.37) % (Math.PI * 2);
    smokeRotSpeed[i] = (i % 2 === 0 ? 1 : -1) * (0.14 + (i % 5) * 0.04);
    smokeBaseSize[i] = 3.6 + ((i * 0.53) % 3.2);
    smokeSeed[i] = (i * 0.193) % 1.0;
    smokeAlpha[i] = 0.0;
    smokeSize[i] = smokeBaseSize[i];
  };

  for (let i = 0; i < SMOKE_COUNT; i++) {
    resetSmokeParticle(i, i / SMOKE_COUNT);
    smokeAge[i] = smokeMaxAge[i] + 1.0;
  }

  const smokePosAttr = new THREE.BufferAttribute(smokePos, 3);
  const smokeSizeAttr = new THREE.BufferAttribute(smokeSize, 1);
  const smokeAlphaAttr = new THREE.BufferAttribute(smokeAlpha, 1);
  const smokeRotAttr = new THREE.BufferAttribute(smokeRot, 1);
  const smokeSeedAttr = new THREE.BufferAttribute(smokeSeed, 1);

  smokePosAttr.setUsage(THREE.DynamicDrawUsage);
  smokeSizeAttr.setUsage(THREE.DynamicDrawUsage);
  smokeAlphaAttr.setUsage(THREE.DynamicDrawUsage);
  smokeRotAttr.setUsage(THREE.DynamicDrawUsage);

  smokeGeo.setAttribute('position', smokePosAttr);
  smokeGeo.setAttribute('aSize', smokeSizeAttr);
  smokeGeo.setAttribute('aAlpha', smokeAlphaAttr);
  smokeGeo.setAttribute('aRotation', smokeRotAttr);
  smokeGeo.setAttribute('aSeed', smokeSeedAttr);

  const smokeMat = new THREE.ShaderMaterial({
    uniforms: {
      uSmokeTex: { value: smokeTex },
      uViewportHeight: { value: 800 },
      uSmokeColor: { value: new THREE.Color(0xe2e8f0) },
      uDimmer: { value: 1.0 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      attribute float aRotation;
      attribute float aSeed;
      uniform float uViewportHeight;
      varying float vAlpha;
      varying float vRotation;
      varying float vSeed;
      varying vec3 vWorldPos;

      void main() {
        vAlpha = aAlpha;
        vRotation = aRotation;
        vSeed = aSeed;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPos = viewMatrix * worldPos;
        gl_Position = projectionMatrix * mvPos;
        float dist = max(1.6, -mvPos.z);
        gl_PointSize = clamp(aSize * (uViewportHeight / dist) * 0.78, 0.0, 520.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uSmokeTex;
      uniform vec3 uSmokeColor;
      uniform float uDimmer;
      varying float vAlpha;
      varying float vRotation;
      varying float vSeed;
      varying vec3 vWorldPos;

      void main() {
        if (vAlpha <= 0.004) discard;
        vec2 centered = gl_PointCoord - vec2(0.5);
        float c = cos(vRotation);
        float s = sin(vRotation);
        vec2 rotUv = vec2(
          centered.x * c - centered.y * s,
          centered.x * s + centered.y * c
        ) + vec2(0.5);
        vec4 tex = texture2D(uSmokeTex, clamp(rotUv, 0.0, 1.0));
        float alpha = tex.a * vAlpha;
        if (alpha <= 0.004) discard;

        float heightShade = smoothstep(0.0, 5.2, vWorldPos.y) * 0.28 + 0.72;
        vec3 baseFog = uSmokeColor * (0.34 + 0.16 * vSeed) * heightShade;
        vec3 highlightFog = uSmokeColor * (0.28 * uDimmer * heightShade);
        vec3 finalRgb = clamp(baseFog + highlightFog, vec3(0.0), vec3(0.95));
        gl_FragColor = vec4(finalRgb, clamp(alpha, 0.0, 0.58));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const smokePoints = new THREE.Points(smokeGeo, smokeMat);
  smokePoints.frustumCulled = false;
  smokePoints.visible = false;
  smokePoints.renderOrder = 3;
  scene.add(smokePoints);

  // =========================================================================
  // 2. ULTRA-REALISTIC AERIAL SKY FIREWORKS (6 Authentic Shell Styles,
  //    Velocity-Stretched Streak Arcs, Crossette Splits, Burst Smoke & Audio)
  // =========================================================================
  const mortarAnchors: MortarAnchor[] = [];

  const fwGeo = new THREE.BufferGeometry();
  const fwPos = new Float32Array(FW_MAX_PARTICLES * 3);
  const fwCol = new Float32Array(FW_MAX_PARTICLES * 3);
  const fwSize = new Float32Array(FW_MAX_PARTICLES);
  const fwAlpha = new Float32Array(FW_MAX_PARTICLES);

  // fwKind:
  //   0 = inactive
  //   1 = ascending mortar shell comet
  //   2 = rocket ascending spark trail ember
  //   3 = primary burst star (with streak ribbon)
  //   4 = fine trailing/flash ember
  //   5 = crossette splitting comet (splits mid-flight into 4-way sub-burst!)
  //   6 = titanium crackle micro-strobe star
  const fwKind = new Uint8Array(FW_MAX_PARTICLES);
  const fwStyle = new Uint8Array(FW_MAX_PARTICLES);
  const fwSubTag = new Uint8Array(FW_MAX_PARTICLES);
  const fwVx = new Float32Array(FW_MAX_PARTICLES);
  const fwVy = new Float32Array(FW_MAX_PARTICLES);
  const fwVz = new Float32Array(FW_MAX_PARTICLES);
  const fwTailX = new Float32Array(FW_MAX_PARTICLES);
  const fwTailY = new Float32Array(FW_MAX_PARTICLES);
  const fwTailZ = new Float32Array(FW_MAX_PARTICLES);
  const fwTailLag = new Float32Array(FW_MAX_PARTICLES);
  const fwAge = new Float32Array(FW_MAX_PARTICLES);
  const fwMaxAge = new Float32Array(FW_MAX_PARTICLES);
  const fwDrag = new Float32Array(FW_MAX_PARTICLES);
  const fwGrav = new Float32Array(FW_MAX_PARTICLES);
  const fwBaseSize = new Float32Array(FW_MAX_PARTICLES);
  const fwTrailTimer = new Float32Array(FW_MAX_PARTICLES);
  const fwFlicker = new Float32Array(FW_MAX_PARTICLES);

  const fwPosAttr = new THREE.BufferAttribute(fwPos, 3);
  const fwColAttr = new THREE.BufferAttribute(fwCol, 3);
  const fwSizeAttr = new THREE.BufferAttribute(fwSize, 1);
  const fwAlphaAttr = new THREE.BufferAttribute(fwAlpha, 1);
  fwPosAttr.setUsage(THREE.DynamicDrawUsage);
  fwColAttr.setUsage(THREE.DynamicDrawUsage);
  fwSizeAttr.setUsage(THREE.DynamicDrawUsage);
  fwAlphaAttr.setUsage(THREE.DynamicDrawUsage);

  fwGeo.setAttribute('position', fwPosAttr);
  fwGeo.setAttribute('aColor', fwColAttr);
  fwGeo.setAttribute('aSize', fwSizeAttr);
  fwGeo.setAttribute('aAlpha', fwAlphaAttr);

  const fwMat = new THREE.ShaderMaterial({
    uniforms: {
      uGlowTex: { value: glowTexture },
      uViewportHeight: { value: 800 },
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aAlpha;
      uniform float uViewportHeight;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vColor = aColor;
        vAlpha = aAlpha;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float dist = max(2.0, -mvPos.z);
        gl_PointSize = clamp(aSize * (uViewportHeight / dist), 0.0, 112.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uGlowTex;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        if (vAlpha <= 0.004) discard;
        vec4 glow = texture2D(uGlowTex, gl_PointCoord);
        float a = glow.a * vAlpha;
        if (a <= 0.004) discard;
        vec2 centered = gl_PointCoord - 0.5;
        float coreHot = exp(-dot(centered, centered) * 34.0) * 0.85;
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.95), coreHot);
        gl_FragColor = vec4(col * glow.rgb * a * 2.25, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

  const fwPoints = new THREE.Points(fwGeo, fwMat);
  fwPoints.frustumCulled = false;
  fwPoints.visible = false;
  fwPoints.renderOrder = 5;
  scene.add(fwPoints);

  // 2B. Velocity-Stretched Luminous Streak Trails (THREE.LineSegments)
  const fwStreakGeo = new THREE.BufferGeometry();
  const fwStreakPos = new Float32Array(FW_MAX_STREAKS * 2 * 3);
  const fwStreakCol = new Float32Array(FW_MAX_STREAKS * 2 * 3);
  const fwStreakPosAttr = new THREE.BufferAttribute(fwStreakPos, 3);
  const fwStreakColAttr = new THREE.BufferAttribute(fwStreakCol, 3);
  fwStreakPosAttr.setUsage(THREE.DynamicDrawUsage);
  fwStreakColAttr.setUsage(THREE.DynamicDrawUsage);
  fwStreakGeo.setAttribute('position', fwStreakPosAttr);
  fwStreakGeo.setAttribute('color', fwStreakColAttr);
  fwStreakGeo.setDrawRange(0, 0);

  const fwStreakMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

  const fwStreaks = new THREE.LineSegments(fwStreakGeo, fwStreakMat);
  fwStreaks.frustumCulled = false;
  fwStreaks.visible = false;
  fwStreaks.renderOrder = 4;
  scene.add(fwStreaks);

  // 2C. Lingering Illuminated Burst Smoke Cloud Pool
  const fwSmokeGeo = new THREE.BufferGeometry();
  const fwsPos = new Float32Array(FW_SMOKE_COUNT * 3);
  const fwsCol = new Float32Array(FW_SMOKE_COUNT * 3);
  const fwsSize = new Float32Array(FW_SMOKE_COUNT);
  const fwsAlpha = new Float32Array(FW_SMOKE_COUNT);
  const fwsRot = new Float32Array(FW_SMOKE_COUNT);

  const fwsActive = new Uint8Array(FW_SMOKE_COUNT);
  const fwsVx = new Float32Array(FW_SMOKE_COUNT);
  const fwsVy = new Float32Array(FW_SMOKE_COUNT);
  const fwsVz = new Float32Array(FW_SMOKE_COUNT);
  const fwsAge = new Float32Array(FW_SMOKE_COUNT);
  const fwsMaxAge = new Float32Array(FW_SMOKE_COUNT);
  const fwsBaseSize = new Float32Array(FW_SMOKE_COUNT);
  const fwsRotSpd = new Float32Array(FW_SMOKE_COUNT);

  const fwsPosAttr = new THREE.BufferAttribute(fwsPos, 3);
  const fwsColAttr = new THREE.BufferAttribute(fwsCol, 3);
  const fwsSizeAttr = new THREE.BufferAttribute(fwsSize, 1);
  const fwsAlphaAttr = new THREE.BufferAttribute(fwsAlpha, 1);
  const fwsRotAttr = new THREE.BufferAttribute(fwsRot, 1);
  fwsPosAttr.setUsage(THREE.DynamicDrawUsage);
  fwsColAttr.setUsage(THREE.DynamicDrawUsage);
  fwsSizeAttr.setUsage(THREE.DynamicDrawUsage);
  fwsAlphaAttr.setUsage(THREE.DynamicDrawUsage);
  fwsRotAttr.setUsage(THREE.DynamicDrawUsage);
  fwSmokeGeo.setAttribute('position', fwsPosAttr);
  fwSmokeGeo.setAttribute('aColor', fwsColAttr);
  fwSmokeGeo.setAttribute('aSize', fwsSizeAttr);
  fwSmokeGeo.setAttribute('aAlpha', fwsAlphaAttr);
  fwSmokeGeo.setAttribute('aRotation', fwsRotAttr);

  const fwSmokeMat = new THREE.ShaderMaterial({
    uniforms: {
      uSmokeTex: { value: smokeTex },
      uViewportHeight: { value: 800 },
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aAlpha;
      attribute float aRotation;
      uniform float uViewportHeight;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vRot;

      void main() {
        vColor = aColor;
        vAlpha = aAlpha;
        vRot = aRotation;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float dist = max(3.0, -mvPos.z);
        gl_PointSize = clamp(aSize * (uViewportHeight / dist), 0.0, 260.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uSmokeTex;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vRot;

      void main() {
        if (vAlpha <= 0.003) discard;
        vec2 uv = gl_PointCoord - 0.5;
        float c = cos(vRot);
        float s = sin(vRot);
        vec2 ruv = mat2(c, -s, s, c) * uv + 0.5;
        vec4 tex = texture2D(uSmokeTex, ruv);
        float a = tex.a * vAlpha;
        if (a <= 0.003) discard;
        gl_FragColor = vec4(vColor * (0.45 + tex.r * 0.55), clamp(a, 0.0, 0.36));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const fwSmokePoints = new THREE.Points(fwSmokeGeo, fwSmokeMat);
  fwSmokePoints.frustumCulled = false;
  fwSmokePoints.visible = false;
  fwSmokePoints.renderOrder = 3;
  scene.add(fwSmokePoints);

  let fwSmokeCursor = 0;
  const spawnBurstSmoke = (
    x: number,
    y: number,
    z: number,
    r: number,
    g: number,
    b: number,
    baseSize: number,
    maxAge: number,
    vx = 0,
    vy = 0.45,
    vz = 0
  ) => {
    const idx = fwSmokeCursor;
    fwSmokeCursor = (fwSmokeCursor + 1) % FW_SMOKE_COUNT;
    fwsActive[idx] = 1;
    fwsPos[idx * 3] = x;
    fwsPos[idx * 3 + 1] = y;
    fwsPos[idx * 3 + 2] = z;
    // Softly tinted warm grey smoke lit by shell burst color
    fwsCol[idx * 3] = 0.28 + r * 0.58;
    fwsCol[idx * 3 + 1] = 0.29 + g * 0.56;
    fwsCol[idx * 3 + 2] = 0.32 + b * 0.56;
    fwsVx[idx] = vx + (Math.random() - 0.5) * 1.1;
    fwsVy[idx] = vy + Math.random() * 0.55;
    fwsVz[idx] = vz + (Math.random() - 0.5) * 1.1;
    fwsAge[idx] = 0;
    fwsMaxAge[idx] = maxAge;
    fwsBaseSize[idx] = baseSize;
    fwsRot[idx] = Math.random() * Math.PI * 2;
    fwsRotSpd[idx] = (Math.random() - 0.5) * 0.32;
    fwsSize[idx] = baseSize * 0.65;
    fwsAlpha[idx] = 0.0;
  };

  const fireworkSkyLight = new THREE.PointLight(0xffd275, 0, 110, 1.0);
  fireworkSkyLight.position.set(0, 20, -14);
  scene.add(fireworkSkyLight);

  let fwCursor = 0;
  const allocParticle = (): number => {
    for (let step = 0; step < FW_MAX_PARTICLES; step++) {
      const idx = (fwCursor + step) % FW_MAX_PARTICLES;
      if (fwKind[idx] === 0) {
        fwCursor = (idx + 1) % FW_MAX_PARTICLES;
        return idx;
      }
    }
    const idx = fwCursor;
    fwCursor = (fwCursor + 1) % FW_MAX_PARTICLES;
    return idx;
  };

  const styleCode = (style: FireworkStyle): number => {
    switch (style) {
      case 'gold_brocade_willow':
        return 0;
      case 'crimson_chrysanthemum':
        return 1;
      case 'cyan_silver_peony':
        return 2;
      case 'crossette_split':
        return 3;
      case 'violet_gold_palm':
        return 4;
      case 'saturn_ring_strobe':
        return 5;
    }
  };

  const spawnTrailEmber = (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    r: number,
    g: number,
    b: number,
    size: number,
    maxAge: number,
    kind: 2 | 4 | 6
  ) => {
    const idx = allocParticle();
    fwKind[idx] = kind;
    fwSubTag[idx] = 0;
    fwPos[idx * 3] = x;
    fwPos[idx * 3 + 1] = y;
    fwPos[idx * 3 + 2] = z;
    fwTailX[idx] = x;
    fwTailY[idx] = y;
    fwTailZ[idx] = z;
    fwTailLag[idx] = kind === 2 ? 0.06 : 0.03;
    fwVx[idx] = vx;
    fwVy[idx] = vy;
    fwVz[idx] = vz;
    fwAge[idx] = 0;
    fwMaxAge[idx] = maxAge;
    fwDrag[idx] = kind === 2 ? 1.85 : kind === 6 ? 2.6 : 2.35;
    fwGrav[idx] = kind === 2 ? 4.4 : kind === 6 ? 2.8 : 3.4;
    fwBaseSize[idx] = size;
    fwFlicker[idx] = Math.random() * 24;
    fwCol[idx * 3] = r;
    fwCol[idx * 3 + 1] = g;
    fwCol[idx * 3 + 2] = b;
    fwAlpha[idx] = kind === 6 ? 1.0 : 0.92;
    fwSize[idx] = size;
  };

  const spawnMineFan = (shell: ScheduledShell) => {
    playMortarLaunchSound(shell.launchX, false);
    // Bright mortar muzzle flash
    spawnTrailEmber(shell.launchX, shell.launchY + 0.25, shell.launchZ, 0, 1.2, 0, 1.0, 0.96, 0.84, 4.2, 0.2, 4);
    spawnBurstSmoke(shell.launchX, shell.launchY + 0.9, shell.launchZ, 0.9, 0.78, 0.55, 2.4, 2.6, 0, 1.6, 0);

    const starCount = 42;
    const isGold = Math.random() > 0.45;
    for (let k = 0; k < starCount; k++) {
      const idx = allocParticle();
      fwKind[idx] = 3;
      fwStyle[idx] = isGold ? 0 : 2;
      fwSubTag[idx] = 0;
      const spreadAngle = ((k / (starCount - 1)) - 0.5) * 0.92 + (Math.random() - 0.5) * 0.08;
      const depthSpread = (Math.random() - 0.5) * 0.28;
      const speed = 13.5 + Math.random() * 6.5;
      fwPos[idx * 3] = shell.launchX;
      fwPos[idx * 3 + 1] = shell.launchY + 0.18;
      fwPos[idx * 3 + 2] = shell.launchZ;
      fwTailX[idx] = shell.launchX;
      fwTailY[idx] = shell.launchY + 0.18;
      fwTailZ[idx] = shell.launchZ;
      fwTailLag[idx] = 10.5;
      fwVx[idx] = Math.sin(spreadAngle) * speed + shell.vx * 0.25;
      fwVy[idx] = Math.cos(spreadAngle) * speed;
      fwVz[idx] = depthSpread * speed + shell.vz * 0.25;
      fwAge[idx] = 0;
      fwMaxAge[idx] = 1.05 + Math.random() * 0.55;
      fwDrag[idx] = 1.6;
      fwGrav[idx] = 7.2;
      fwBaseSize[idx] = 0.92 + Math.random() * 0.35;
      fwTrailTimer[idx] = Math.random() * 0.04;
      fwFlicker[idx] = Math.random() * 18;
      _colTmp.copy(isGold ? (k % 3 === 0 ? _colGoldCore : _colGoldMid) : (k % 3 === 0 ? _colPureWhite : _colCyanCore));
      fwCol[idx * 3] = _colTmp.r;
      fwCol[idx * 3 + 1] = _colTmp.g;
      fwCol[idx * 3 + 2] = _colTmp.b;
      fwAlpha[idx] = 1.0;
      fwSize[idx] = fwBaseSize[idx];
    }
  };

  const spawnRocket = (shell: ScheduledShell) => {
    if (shell.isMine) {
      spawnMineFan(shell);
      return;
    }

    playMortarLaunchSound(shell.launchX, Boolean(shell.withWhistle));

    // Mortar launch muzzle flash + hot launch spark burst + smoke puff
    spawnTrailEmber(shell.launchX, shell.launchY + 0.15, shell.launchZ, 0, 0.8, 0, 1.0, 0.94, 0.76, 3.6, 0.18, 4);
    for (let m = 0; m < 10; m++) {
      spawnTrailEmber(
        shell.launchX + (Math.random() - 0.5) * 0.22,
        shell.launchY + 0.1,
        shell.launchZ + (Math.random() - 0.5) * 0.22,
        (Math.random() - 0.5) * 3.8 + shell.vx * 0.2,
        4.5 + Math.random() * 5.2,
        (Math.random() - 0.5) * 3.8 + shell.vz * 0.2,
        1.0,
        0.78,
        0.34,
        0.52 + Math.random() * 0.28,
        0.24 + Math.random() * 0.18,
        2
      );
    }
    spawnBurstSmoke(shell.launchX, shell.launchY + 0.55, shell.launchZ, 0.85, 0.72, 0.46, 1.85, 2.2, 0, 1.2, 0);

    const idx = allocParticle();
    fwKind[idx] = 1;
    fwStyle[idx] = styleCode(shell.style);
    fwSubTag[idx] = 0;
    fwPos[idx * 3] = shell.launchX;
    fwPos[idx * 3 + 1] = shell.launchY;
    fwPos[idx * 3 + 2] = shell.launchZ;
    fwTailX[idx] = shell.launchX;
    fwTailY[idx] = Math.max(0.1, shell.launchY - 0.8);
    fwTailZ[idx] = shell.launchZ;
    fwTailLag[idx] = 12.0;
    fwVx[idx] = shell.vx;
    fwVy[idx] = shell.vy;
    fwVz[idx] = shell.vz;
    fwAge[idx] = 0;
    fwMaxAge[idx] = 1.68;
    fwDrag[idx] = 0.22;
    fwGrav[idx] = 11.4;
    fwBaseSize[idx] = 1.55;
    fwTrailTimer[idx] = 0;
    fwFlicker[idx] = Math.random() * 14;

    _colTmp.copy(
      shell.style === 'cyan_silver_peony'
        ? _colCyanCore
        : shell.style === 'violet_gold_palm'
          ? _colViolet
          : _colGoldCore
    );
    fwCol[idx * 3] = _colTmp.r;
    fwCol[idx * 3 + 1] = _colTmp.g;
    fwCol[idx * 3 + 2] = _colTmp.b;
    fwAlpha[idx] = 1.0;
    fwSize[idx] = 1.55;
  };

  let skyLightFlash = 0;

  const spawnCrossetteSplit = (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    r: number,
    g: number,
    b: number
  ) => {
    // Micro flash pop
    spawnTrailEmber(x, y, z, 0, 0, 0, 1.0, 0.98, 0.95, 2.5, 0.16, 4);
    // Compute 4 perpendicular cross arms around current velocity
    const len = Math.hypot(vx, vy, vz) || 1;
    const fx = vx / len;
    const fy = vy / len;
    const fz = vz / len;
    let ux = 0;
    let uy = 1;
    let uz = 0;
    if (Math.abs(fy) > 0.88) {
      ux = 1;
      uy = 0;
    }
    // right = cross(f, u)
    let rx = fy * uz - fz * uy;
    let ry = fz * ux - fx * uz;
    let rz = fx * uy - fy * ux;
    const rLen = Math.hypot(rx, ry, rz) || 1;
    rx /= rLen;
    ry /= rLen;
    rz /= rLen;
    // up2 = cross(r, f)
    const u2x = ry * fz - rz * fy;
    const u2y = rz * fx - rx * fz;
    const u2z = rx * fy - ry * fx;

    const dirs = [
      [rx, ry, rz],
      [-rx, -ry, -rz],
      [u2x, u2y, u2z],
      [-u2x, -u2y, -u2z],
    ];
    for (let d = 0; d < 4; d++) {
      const idx = allocParticle();
      const spd = 4.6 + Math.random() * 1.6;
      fwKind[idx] = 3;
      fwStyle[idx] = 3;
      fwSubTag[idx] = 1;
      fwPos[idx * 3] = x;
      fwPos[idx * 3 + 1] = y;
      fwPos[idx * 3 + 2] = z;
      fwTailX[idx] = x;
      fwTailY[idx] = y;
      fwTailZ[idx] = z;
      fwTailLag[idx] = 8.5;
      fwVx[idx] = vx * 0.25 + dirs[d][0] * spd;
      fwVy[idx] = vy * 0.25 + dirs[d][1] * spd + 0.5;
      fwVz[idx] = vz * 0.25 + dirs[d][2] * spd;
      fwAge[idx] = 0;
      fwMaxAge[idx] = 0.88 + Math.random() * 0.35;
      fwDrag[idx] = 1.65;
      fwGrav[idx] = 4.8;
      fwBaseSize[idx] = 0.96;
      fwTrailTimer[idx] = Math.random() * 0.04;
      fwFlicker[idx] = Math.random() * 25;
      fwCol[idx * 3] = r;
      fwCol[idx * 3 + 1] = g;
      fwCol[idx * 3 + 2] = b;
      fwAlpha[idx] = 1.0;
      fwSize[idx] = 0.96;
    }
  };

  const detonateShell = (x: number, y: number, z: number, stCode: number) => {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    // Set sky flash light color & intensity
    fireworkSkyLight.position.set(x, y, z);
    if (stCode === 0) _colTmp.copy(_colGoldMid);
    else if (stCode === 1) _colTmp.copy(_colCrimson).lerp(_colPureWhite, 0.35);
    else if (stCode === 2) _colTmp.copy(_colCyanTrail);
    else if (stCode === 3) _colTmp.copy(_colCrossetteMagenta).lerp(_colCrossetteHot, 0.45);
    else if (stCode === 4) _colTmp.copy(_colViolet).lerp(_colGoldMid, 0.4);
    else _colTmp.copy(_colSaturnNeon).lerp(_colSaturnCore, 0.35);
    fireworkSkyLight.color.copy(_colTmp);
    skyLightFlash = Math.min(2.1, skyLightFlash + 1.35);

    // Stereo Web Audio boom + rolling rumble + crackle pops
    playShellDetonationSound(x, {
      heavy: stCode === 0 || stCode === 1 || stCode === 4,
      crackle: stCode === 3 || stCode === 5 || stCode === 0,
    });

    // Blinding core detonation flash + secondary warm halo
    spawnTrailEmber(x, y, z, 0, 0, 0, 1.0, 0.99, 0.95, 7.6, 0.22, 4);
    spawnTrailEmber(x, y, z, 0, 0, 0, _colTmp.r, _colTmp.g, _colTmp.b, 10.5, 0.32, 4);

    // Lingering illuminated detonation smoke puffs (3–4 overlapping wisps)
    for (let sm = 0; sm < 4; sm++) {
      spawnBurstSmoke(
        x + (Math.random() - 0.5) * 2.4,
        y + (Math.random() - 0.5) * 1.8,
        z + (Math.random() - 0.5) * 2.4,
        _colTmp.r,
        _colTmp.g,
        _colTmp.b,
        5.8 + Math.random() * 3.4,
        3.6 + Math.random() * 1.6,
        (Math.random() - 0.5) * 0.9,
        0.35 + Math.random() * 0.35,
        (Math.random() - 0.5) * 0.9
      );
    }

    // Style-specific authentic aerial shell choreography
    if (stCode === 3) {
      // CROSSETTE SPLIT: 26 thick blazing comets that split 4-way mid-flight + bright white center
      const cometCount = 26;
      const altColor = Math.random() > 0.5 ? _colCrossetteMagenta : _colCrossetteAqua;
      for (let k = 0; k < cometCount; k++) {
        const idx = allocParticle();
        const fy = 1 - (k / Math.max(1, cometCount - 1)) * 2;
        const rY = Math.sqrt(Math.max(0, 1 - fy * fy));
        const theta = goldenAngle * k + (Math.random() - 0.5) * 0.18;
        const speed = 10.2 + (Math.random() - 0.5) * 1.8;
        fwKind[idx] = 5; // crossette splitting comet!
        fwStyle[idx] = 3;
        fwSubTag[idx] = k % 2;
        fwPos[idx * 3] = x;
        fwPos[idx * 3 + 1] = y;
        fwPos[idx * 3 + 2] = z;
        fwTailX[idx] = x;
        fwTailY[idx] = y;
        fwTailZ[idx] = z;
        fwTailLag[idx] = 6.2;
        fwVx[idx] = Math.cos(theta) * rY * speed;
        fwVy[idx] = fy * speed + 1.4;
        fwVz[idx] = Math.sin(theta) * rY * speed;
        fwAge[idx] = 0;
        fwMaxAge[idx] = 1.35 + Math.random() * 0.25;
        fwDrag[idx] = 1.25;
        fwGrav[idx] = 3.8;
        fwBaseSize[idx] = 1.62;
        fwTrailTimer[idx] = 0;
        fwFlicker[idx] = Math.random() * 20;
        const c = k % 2 === 0 ? _colCrossetteHot : altColor;
        fwCol[idx * 3] = c.r;
        fwCol[idx * 3 + 1] = c.g;
        fwCol[idx * 3 + 2] = c.b;
        fwAlpha[idx] = 1.0;
        fwSize[idx] = 1.62;
      }
      // Subtle inner silver pistil
      for (let k = 0; k < 48; k++) {
        const idx = allocParticle();
        const fy = 1 - (k / 47) * 2;
        const rY = Math.sqrt(Math.max(0, 1 - fy * fy));
        const theta = goldenAngle * k;
        const spd = 4.6 + Math.random() * 1.1;
        fwKind[idx] = 3;
        fwStyle[idx] = 3;
        fwSubTag[idx] = 2;
        fwPos[idx * 3] = x;
        fwPos[idx * 3 + 1] = y;
        fwPos[idx * 3 + 2] = z;
        fwTailX[idx] = x;
        fwTailY[idx] = y;
        fwTailZ[idx] = z;
        fwTailLag[idx] = 9.0;
        fwVx[idx] = Math.cos(theta) * rY * spd;
        fwVy[idx] = fy * spd + 0.8;
        fwVz[idx] = Math.sin(theta) * rY * spd;
        fwAge[idx] = 0;
        fwMaxAge[idx] = 1.1 + Math.random() * 0.35;
        fwDrag[idx] = 1.8;
        fwGrav[idx] = 3.6;
        fwBaseSize[idx] = 0.88;
        fwTrailTimer[idx] = 0;
        fwFlicker[idx] = Math.random() * 20;
        fwCol[idx * 3] = _colSilverBlue.r;
        fwCol[idx * 3 + 1] = _colSilverBlue.g;
        fwCol[idx * 3 + 2] = _colSilverBlue.b;
        fwAlpha[idx] = 1.0;
        fwSize[idx] = 0.88;
      }
      return;
    }

    if (stCode === 5) {
      // SATURN RING + STROBE CORE: tilted luminous equatorial ring + golden inner sphere
      const tiltX = (Math.random() - 0.5) * 0.85 + 0.38;
      const tiltZ = (Math.random() - 0.5) * 0.7;
      const cx = Math.cos(tiltX);
      const sx = Math.sin(tiltX);
      const cz = Math.cos(tiltZ);
      const sz = Math.sin(tiltZ);

      const ringCount = 96;
      for (let k = 0; k < ringCount; k++) {
        const idx = allocParticle();
        const a = (k / ringCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.04;
        let rx = Math.cos(a);
        let ry = (Math.random() - 0.5) * 0.06;
        let rz = Math.sin(a);
        // Rotate by tiltX then tiltZ
        const y1 = ry * cx - rz * sx;
        const z1 = ry * sx + rz * cx;
        ry = y1;
        rz = z1;
        const x2 = rx * cz - ry * sz;
        const y2 = rx * sz + ry * cz;
        rx = x2;
        ry = y2;

        const spd = 12.8 + (Math.random() - 0.5) * 0.95;
        fwKind[idx] = 3;
        fwStyle[idx] = 5;
        fwSubTag[idx] = 1; // ring star
        fwPos[idx * 3] = x;
        fwPos[idx * 3 + 1] = y;
        fwPos[idx * 3 + 2] = z;
        fwTailX[idx] = x;
        fwTailY[idx] = y;
        fwTailZ[idx] = z;
        fwTailLag[idx] = 7.5;
        fwVx[idx] = rx * spd;
        fwVy[idx] = ry * spd + 1.0;
        fwVz[idx] = rz * spd;
        fwAge[idx] = 0;
        fwMaxAge[idx] = 2.0 + Math.random() * 0.45;
        fwDrag[idx] = 1.48;
        fwGrav[idx] = 3.2;
        fwBaseSize[idx] = 1.24;
        fwTrailTimer[idx] = Math.random() * 0.04;
        fwFlicker[idx] = Math.random() * 24;
        const rc = k % 4 === 0 ? _colPureWhite : _colSaturnNeon;
        fwCol[idx * 3] = rc.r;
        fwCol[idx * 3 + 1] = rc.g;
        fwCol[idx * 3 + 2] = rc.b;
        fwAlpha[idx] = 1.0;
        fwSize[idx] = 1.24;
      }

      const coreCount = 92;
      for (let k = 0; k < coreCount; k++) {
        const idx = allocParticle();
        const fy = 1 - (k / (coreCount - 1)) * 2;
        const rY = Math.sqrt(Math.max(0, 1 - fy * fy));
        const theta = goldenAngle * k;
        const spd = 6.2 + (Math.random() - 0.5) * 1.1;
        fwKind[idx] = 3;
        fwStyle[idx] = 5;
        fwSubTag[idx] = 0; // strobe planet core
        fwPos[idx * 3] = x;
        fwPos[idx * 3 + 1] = y;
        fwPos[idx * 3 + 2] = z;
        fwTailX[idx] = x;
        fwTailY[idx] = y;
        fwTailZ[idx] = z;
        fwTailLag[idx] = 9.5;
        fwVx[idx] = Math.cos(theta) * rY * spd;
        fwVy[idx] = fy * spd + 1.0;
        fwVz[idx] = Math.sin(theta) * rY * spd;
        fwAge[idx] = 0;
        fwMaxAge[idx] = 2.15 + Math.random() * 0.5;
        fwDrag[idx] = 1.62;
        fwGrav[idx] = 3.5;
        fwBaseSize[idx] = 1.12;
        fwTrailTimer[idx] = Math.random() * 0.05;
        fwFlicker[idx] = Math.random() * 30;
        const cc = k % 3 === 0 ? _colGoldCore : _colSaturnCore;
        fwCol[idx * 3] = cc.r;
        fwCol[idx * 3 + 1] = cc.g;
        fwCol[idx * 3 + 2] = cc.b;
        fwAlpha[idx] = 1.0;
        fwSize[idx] = 1.12;
      }
      return;
    }

    if (stCode === 4) {
      // VIOLET & GOLD PALM: 18 heavy thick curving golden palm fronds + electric violet strobe crown
      const frondCount = 18;
      for (let f = 0; f < frondCount; f++) {
        const fy = 0.05 + (f / frondCount) * 0.85;
        const rY = Math.sqrt(Math.max(0, 1 - fy * fy));
        const theta = goldenAngle * f + (Math.random() - 0.5) * 0.2;
        const dx = Math.cos(theta) * rY;
        const dz = Math.sin(theta) * rY;
        const dy = fy;
        // 3 clustered stars per frond tip for thick braided golden arc
        for (let b = 0; b < 3; b++) {
          const idx = allocParticle();
          const spd = 12.2 - b * 1.15 + (Math.random() - 0.5) * 0.5;
          fwKind[idx] = 3;
          fwStyle[idx] = 4;
          fwSubTag[idx] = 0; // gold frond
          fwPos[idx * 3] = x;
          fwPos[idx * 3 + 1] = y;
          fwPos[idx * 3 + 2] = z;
          fwTailX[idx] = x;
          fwTailY[idx] = y;
          fwTailZ[idx] = z;
          fwTailLag[idx] = 4.2; // extra long drooping palm streaks!
          fwVx[idx] = (dx + (Math.random() - 0.5) * 0.06) * spd;
          fwVy[idx] = (dy + (Math.random() - 0.5) * 0.06) * spd + 1.8;
          fwVz[idx] = (dz + (Math.random() - 0.5) * 0.06) * spd;
          fwAge[idx] = 0;
          fwMaxAge[idx] = 2.4 + Math.random() * 0.55;
          fwDrag[idx] = 1.38;
          fwGrav[idx] = 6.4;
          fwBaseSize[idx] = b === 0 ? 1.55 : 1.18;
          fwTrailTimer[idx] = Math.random() * 0.025;
          fwFlicker[idx] = Math.random() * 18;
          fwCol[idx * 3] = _colGoldCore.r;
          fwCol[idx * 3 + 1] = _colGoldCore.g;
          fwCol[idx * 3 + 2] = _colGoldCore.b;
          fwAlpha[idx] = 1.0;
          fwSize[idx] = fwBaseSize[idx];
        }
      }
      // Surrounding electric violet strobe halo
      const haloCount = 135;
      for (let k = 0; k < haloCount; k++) {
        const idx = allocParticle();
        const fy = 1 - (k / (haloCount - 1)) * 2;
        const rY = Math.sqrt(Math.max(0, 1 - fy * fy));
        const theta = goldenAngle * k;
        const spd = 8.4 + (Math.random() - 0.5) * 1.4;
        fwKind[idx] = 3;
        fwStyle[idx] = 4;
        fwSubTag[idx] = 1; // violet strobe star
        fwPos[idx * 3] = x;
        fwPos[idx * 3 + 1] = y;
        fwPos[idx * 3 + 2] = z;
        fwTailX[idx] = x;
        fwTailY[idx] = y;
        fwTailZ[idx] = z;
        fwTailLag[idx] = 9.0;
        fwVx[idx] = Math.cos(theta) * rY * spd;
        fwVy[idx] = fy * spd + 1.0;
        fwVz[idx] = Math.sin(theta) * rY * spd;
        fwAge[idx] = 0;
        fwMaxAge[idx] = 2.0 + Math.random() * 0.55;
        fwDrag[idx] = 1.55;
        fwGrav[idx] = 4.2;
        fwBaseSize[idx] = k % 5 === 0 ? 1.25 : 1.02;
        fwTrailTimer[idx] = Math.random() * 0.05;
        fwFlicker[idx] = Math.random() * 32;
        const vc = k % 5 === 0 ? _colPureWhite : _colViolet;
        fwCol[idx * 3] = vc.r;
        fwCol[idx * 3 + 1] = vc.g;
        fwCol[idx * 3 + 2] = vc.b;
        fwAlpha[idx] = 1.0;
        fwSize[idx] = fwBaseSize[idx];
      }
      return;
    }

    // Styles 0 (Gold Brocade Willow), 1 (Crimson Chrysanthemum), 2 (Cyan Silver Peony)
    const starCount = stCode === 0 ? 215 : stCode === 1 ? 245 : 210;
    for (let k = 0; k < starCount; k++) {
      const idx = allocParticle();
      fwKind[idx] = 3;
      fwStyle[idx] = stCode;

      const fy = 1 - (k / Math.max(1, starCount - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - fy * fy));
      const theta = goldenAngle * k + (Math.random() - 0.5) * 0.14;
      const dx = Math.cos(theta) * radiusAtY;
      const dz = Math.sin(theta) * radiusAtY;
      const dy = fy;

      let speed = 10.5;
      if (stCode === 0) {
        // Gold Brocade Willow: long drooping luminous golden arcs shifting amber -> copper
        const isInner = k % 4 === 0;
        fwSubTag[idx] = isInner ? 1 : 0;
        speed = (isInner ? 6.4 : 11.4) + (Math.random() - 0.5) * 1.9;
        fwMaxAge[idx] = isInner ? 2.1 + Math.random() * 0.5 : 2.75 + Math.random() * 0.75;
        fwDrag[idx] = 1.58;
        fwGrav[idx] = 6.35;
        fwTailLag[idx] = isInner ? 6.5 : 3.8; // rich sweeping willow trails
        fwBaseSize[idx] = isInner ? 0.96 : 1.28;
        _colTmp.copy(isInner ? _colPureWhite : _colGoldCore);
      } else if (stCode === 1) {
        // Crimson Chrysanthemum: crisp dual-layer ruby outer + blinding silver-white pistil
        const isInnerWhite = k % 3 === 0;
        fwSubTag[idx] = isInnerWhite ? 1 : 0;
        speed = isInnerWhite
          ? 6.9 + (Math.random() - 0.5) * 0.95
          : 12.6 + (Math.random() - 0.5) * 1.65;
        fwMaxAge[idx] = isInnerWhite ? 1.65 + Math.random() * 0.42 : 2.15 + Math.random() * 0.55;
        fwDrag[idx] = 1.32;
        fwGrav[idx] = 4.25;
        fwTailLag[idx] = isInnerWhite ? 8.2 : 5.4;
        fwBaseSize[idx] = isInnerWhite ? 1.18 : 1.32;
        _colTmp.copy(isInnerWhite ? _colPureWhite : _colCrimson);
      } else {
        // Cyan Silver Peony: electric turquoise -> royal blue with silver strobe heart
        const isCore = k % 5 === 0;
        fwSubTag[idx] = isCore ? 1 : 0;
        speed = (isCore ? 5.8 : 10.6) + (Math.random() - 0.5) * 1.8;
        fwMaxAge[idx] = 2.05 + Math.random() * 0.65;
        fwDrag[idx] = 1.52;
        fwGrav[idx] = 4.55;
        fwTailLag[idx] = isCore ? 8.8 : 6.2;
        fwBaseSize[idx] = isCore ? 1.16 : 1.24;
        _colTmp.copy(isCore ? _colSilverBlue : _colCyanCore);
      }

      fwPos[idx * 3] = x;
      fwPos[idx * 3 + 1] = y;
      fwPos[idx * 3 + 2] = z;
      fwTailX[idx] = x;
      fwTailY[idx] = y;
      fwTailZ[idx] = z;
      fwVx[idx] = dx * speed;
      fwVy[idx] = dy * speed + 1.3;
      fwVz[idx] = dz * speed;
      fwAge[idx] = 0;
      fwTrailTimer[idx] = Math.random() * 0.04;
      fwFlicker[idx] = Math.random() * 24;

      fwCol[idx * 3] = _colTmp.r;
      fwCol[idx * 3 + 1] = _colTmp.g;
      fwCol[idx * 3 + 2] = _colTmp.b;
      fwAlpha[idx] = 1.0;
      fwSize[idx] = fwBaseSize[idx];
    }
  };

  const pendingShells: ScheduledShell[] = [];
  let lastFireworksSeq = 0;
  let salvoCounter = 0;
  let smokeEnvelope = 0;

  const ALL_FW_STYLES: FireworkStyle[] = [
    'gold_brocade_willow',
    'crimson_chrysanthemum',
    'cyan_silver_peony',
    'crossette_split',
    'violet_gold_palm',
    'saturn_ring_strobe',
  ];

  const enqueueSalvo = () => {
    // If the user placed pyro_mortar_rack or pyro_mine_box blocks, launch authentically from them!
    if (mortarAnchors.length > 0) {
      const mines = mortarAnchors.filter((a) => a.isMine);
      const racks = mortarAnchors.filter((a) => !a.isMine);

      // Fire any placed mine boxes right at cue start for punchy low-level fan bursts
      mines.forEach((m, i) => {
        pendingShells.push({
          delay: i * 0.08,
          style: ALL_FW_STYLES[(salvoCounter + i) % ALL_FW_STYLES.length],
          launchX: m.x,
          launchY: m.y,
          launchZ: m.z,
          vx: m.dirX * 3.0,
          vy: 15.0,
          vz: m.dirZ * 3.0,
          isMine: true,
        });
      });

      const sources = racks.length > 0 ? racks : mortarAnchors;
      const salvoCount = Math.min(8, Math.max(5, sources.length * 2));
      for (let s = 0; s < salvoCount; s++) {
        const src = sources[s % sources.length];
        const style = ALL_FW_STYLES[(salvoCounter * 2 + s) % ALL_FW_STYLES.length];
        const fanJitter = ((s % 3) - 1) * 1.7 + (Math.random() - 0.5) * 1.1;
        pendingShells.push({
          delay: 0.04 + s * 0.19,
          style,
          launchX: src.x + (Math.random() - 0.5) * 0.45,
          launchY: src.y,
          launchZ: src.z + (Math.random() - 0.5) * 0.25,
          vx: src.dirX * 4.2 + fanJitter,
          vy: 17.5 + Math.random() * 4.2,
          vz: src.dirZ * 4.2 + (Math.random() - 0.5) * 1.2,
          withWhistle: s === 0 || s === 3,
        });
      }
      salvoCounter++;
      return;
    }

    // Default panoramic festival sky salvo behind the stage (6 staggered authentic shells)
    const salvoCount = 6;
    for (let s = 0; s < salvoCount; s++) {
      const style = ALL_FW_STYLES[(salvoCounter * 2 + s) % ALL_FW_STYLES.length];
      const norm = salvoCount > 1 ? s / (salvoCount - 1) - 0.5 : 0;
      const spreadX = norm * 25.0 + (Math.random() - 0.5) * 2.6;
      const isCenterHero = s === 2 || s === 3;
      pendingShells.push({
        delay: s * 0.18 + (isCenterHero ? 0.04 : 0),
        style,
        launchX: THREE.MathUtils.clamp(spreadX, -15, 15),
        launchY: 1.4,
        launchZ: -12.0 - Math.random() * 7.5,
        vx: norm * 3.8 + (Math.random() - 0.5) * 1.8,
        vy: (isCenterHero ? 19.6 : 16.8) + Math.random() * 3.4,
        vz: (Math.random() - 0.5) * 1.4,
        withWhistle: s === 1 || s === 4,
      });
    }
    salvoCounter++;
  };

  // =========================================================================
  // 3. FESTIVAL STAGE FLAME CANNON / PYRO THROWER PARTICLE SYSTEM
  //    (Physical cannon fixtures are placed/edited by the user via Builder)
  // =========================================================================
  const pyroAnchors: FlameCannonAnchor[] = [];

  // 3A. Volumetric Fireballs + Flickering Flame Tongues Shader Pool
  const pyroFlameGeo = new THREE.BufferGeometry();
  const pfPos = new Float32Array(PYRO_FLAME_COUNT * 3);
  const pfSize = new Float32Array(PYRO_FLAME_COUNT);
  const pfAlpha = new Float32Array(PYRO_FLAME_COUNT);
  const pfLife = new Float32Array(PYRO_FLAME_COUNT);
  const pfRot = new Float32Array(PYRO_FLAME_COUNT);
  const pfSeed = new Float32Array(PYRO_FLAME_COUNT);

  const pfActive = new Uint8Array(PYRO_FLAME_COUNT);
  const pfVx = new Float32Array(PYRO_FLAME_COUNT);
  const pfVy = new Float32Array(PYRO_FLAME_COUNT);
  const pfVz = new Float32Array(PYRO_FLAME_COUNT);
  const pfAge = new Float32Array(PYRO_FLAME_COUNT);
  const pfMaxAge = new Float32Array(PYRO_FLAME_COUNT);
  const pfBaseSize = new Float32Array(PYRO_FLAME_COUNT);
  const pfRotSpd = new Float32Array(PYRO_FLAME_COUNT);

  const pfPosAttr = new THREE.BufferAttribute(pfPos, 3);
  const pfSizeAttr = new THREE.BufferAttribute(pfSize, 1);
  const pfAlphaAttr = new THREE.BufferAttribute(pfAlpha, 1);
  const pfLifeAttr = new THREE.BufferAttribute(pfLife, 1);
  const pfRotAttr = new THREE.BufferAttribute(pfRot, 1);
  const pfSeedAttr = new THREE.BufferAttribute(pfSeed, 1);
  pfPosAttr.setUsage(THREE.DynamicDrawUsage);
  pfSizeAttr.setUsage(THREE.DynamicDrawUsage);
  pfAlphaAttr.setUsage(THREE.DynamicDrawUsage);
  pfLifeAttr.setUsage(THREE.DynamicDrawUsage);
  pfRotAttr.setUsage(THREE.DynamicDrawUsage);
  pfSeedAttr.setUsage(THREE.DynamicDrawUsage);

  pyroFlameGeo.setAttribute('position', pfPosAttr);
  pyroFlameGeo.setAttribute('aSize', pfSizeAttr);
  pyroFlameGeo.setAttribute('aAlpha', pfAlphaAttr);
  pyroFlameGeo.setAttribute('aLife', pfLifeAttr);
  pyroFlameGeo.setAttribute('aRot', pfRotAttr);
  pyroFlameGeo.setAttribute('aSeed', pfSeedAttr);

  const pyroFlameMat = new THREE.ShaderMaterial({
    uniforms: {
      uViewportHeight: { value: 800 },
      uTime: { value: 0 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      attribute float aLife;
      attribute float aRot;
      attribute float aSeed;
      uniform float uViewportHeight;
      varying float vAlpha;
      varying float vLife;
      varying float vRot;
      varying float vSeed;

      void main() {
        vAlpha = aAlpha;
        vLife = aLife;
        vRot = aRot;
        vSeed = aSeed;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float dist = max(1.8, -mvPos.z);
        gl_PointSize = clamp(aSize * (uViewportHeight / dist) * 0.72, 0.0, 320.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying float vAlpha;
      varying float vLife;
      varying float vRot;
      varying float vSeed;

      void main() {
        if (vAlpha <= 0.004) discard;
        vec2 p = gl_PointCoord - vec2(0.5);
        float c = cos(vRot);
        float s = sin(vRot);
        vec2 rp = vec2(p.x * c - p.y * s, p.x * s + p.y * c);

        // Tapered flame silhouette with animated flickering tongues
        rp.x *= 1.18 - smoothstep(-0.4, 0.4, rp.y) * 0.25;
        float ang = atan(rp.y, rp.x);
        float tongue =
          sin(ang * 3.0 + uTime * 9.5 + vSeed * 19.0) * 0.065 +
          cos(ang * 5.0 - uTime * 13.0 + vSeed * 31.0) * 0.042 +
          sin(rp.y * 12.0 + uTime * 16.0 + vSeed * 7.0) * 0.038;
        float rad = length(rp) + tongue;
        float mask = smoothstep(0.49, 0.08, rad);
        if (mask <= 0.01) discard;

        // Volumetric white-yellow core -> solar orange -> deep crimson-orange tip
        float coreMask = smoothstep(0.32, 0.0, rad) * (1.0 - smoothstep(0.0, 0.55, vLife));
        vec3 whiteCore = vec3(1.0, 0.97, 0.82);
        vec3 brightGold = vec3(1.0, 0.76, 0.16);
        vec3 hotOrange = vec3(1.0, 0.36, 0.02);
        vec3 deepCrimson = vec3(0.76, 0.08, 0.0);

        vec3 col = mix(brightGold, hotOrange, smoothstep(0.08, 0.48, vLife));
        col = mix(col, deepCrimson, smoothstep(0.48, 0.92, vLife));
        col = mix(col, whiteCore, clamp(coreMask * 1.15, 0.0, 1.0));

        float heatBoost = mix(2.25, 1.15, vLife);
        float alpha = mask * vAlpha;
        gl_FragColor = vec4(col * alpha * heatBoost, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

  const pyroFlamePoints = new THREE.Points(pyroFlameGeo, pyroFlameMat);
  pyroFlamePoints.frustumCulled = false;
  pyroFlamePoints.visible = false;
  pyroFlamePoints.renderOrder = 4;
  scene.add(pyroFlamePoints);

  // 3B. Rising Hot Embers & Sparks Pool
  const pyroEmberGeo = new THREE.BufferGeometry();
  const pePos = new Float32Array(PYRO_EMBER_COUNT * 3);
  const peCol = new Float32Array(PYRO_EMBER_COUNT * 3);
  const peSize = new Float32Array(PYRO_EMBER_COUNT);
  const peAlpha = new Float32Array(PYRO_EMBER_COUNT);

  const peActive = new Uint8Array(PYRO_EMBER_COUNT);
  const peVx = new Float32Array(PYRO_EMBER_COUNT);
  const peVy = new Float32Array(PYRO_EMBER_COUNT);
  const peVz = new Float32Array(PYRO_EMBER_COUNT);
  const peAge = new Float32Array(PYRO_EMBER_COUNT);
  const peMaxAge = new Float32Array(PYRO_EMBER_COUNT);
  const peBaseSize = new Float32Array(PYRO_EMBER_COUNT);
  const peSeed = new Float32Array(PYRO_EMBER_COUNT);

  const pePosAttr = new THREE.BufferAttribute(pePos, 3);
  const peColAttr = new THREE.BufferAttribute(peCol, 3);
  const peSizeAttr = new THREE.BufferAttribute(peSize, 1);
  const peAlphaAttr = new THREE.BufferAttribute(peAlpha, 1);
  pePosAttr.setUsage(THREE.DynamicDrawUsage);
  peColAttr.setUsage(THREE.DynamicDrawUsage);
  peSizeAttr.setUsage(THREE.DynamicDrawUsage);
  peAlphaAttr.setUsage(THREE.DynamicDrawUsage);

  pyroEmberGeo.setAttribute('position', pePosAttr);
  pyroEmberGeo.setAttribute('aColor', peColAttr);
  pyroEmberGeo.setAttribute('aSize', peSizeAttr);
  pyroEmberGeo.setAttribute('aAlpha', peAlphaAttr);

  const pyroEmberPoints = new THREE.Points(pyroEmberGeo, fwMat);
  pyroEmberPoints.frustumCulled = false;
  pyroEmberPoints.visible = false;
  pyroEmberPoints.renderOrder = 5;
  scene.add(pyroEmberPoints);

  // 3C. Trailing Pyro Smoke Dissipation Plumes
  const pyroSmokeGeo = new THREE.BufferGeometry();
  const psPos = new Float32Array(PYRO_SMOKE_COUNT * 3);
  const psSize = new Float32Array(PYRO_SMOKE_COUNT);
  const psAlpha = new Float32Array(PYRO_SMOKE_COUNT);
  const psRot = new Float32Array(PYRO_SMOKE_COUNT);
  const psSeed = new Float32Array(PYRO_SMOKE_COUNT);

  const psActive = new Uint8Array(PYRO_SMOKE_COUNT);
  const psVx = new Float32Array(PYRO_SMOKE_COUNT);
  const psVy = new Float32Array(PYRO_SMOKE_COUNT);
  const psVz = new Float32Array(PYRO_SMOKE_COUNT);
  const psAge = new Float32Array(PYRO_SMOKE_COUNT);
  const psMaxAge = new Float32Array(PYRO_SMOKE_COUNT);
  const psBaseSize = new Float32Array(PYRO_SMOKE_COUNT);
  const psRotSpd = new Float32Array(PYRO_SMOKE_COUNT);

  const psPosAttr = new THREE.BufferAttribute(psPos, 3);
  const psSizeAttr = new THREE.BufferAttribute(psSize, 1);
  const psAlphaAttr = new THREE.BufferAttribute(psAlpha, 1);
  const psRotAttr = new THREE.BufferAttribute(psRot, 1);
  const psSeedAttr = new THREE.BufferAttribute(psSeed, 1);
  psPosAttr.setUsage(THREE.DynamicDrawUsage);
  psSizeAttr.setUsage(THREE.DynamicDrawUsage);
  psAlphaAttr.setUsage(THREE.DynamicDrawUsage);
  psRotAttr.setUsage(THREE.DynamicDrawUsage);

  pyroSmokeGeo.setAttribute('position', psPosAttr);
  pyroSmokeGeo.setAttribute('aSize', psSizeAttr);
  pyroSmokeGeo.setAttribute('aAlpha', psAlphaAttr);
  pyroSmokeGeo.setAttribute('aRotation', psRotAttr);
  pyroSmokeGeo.setAttribute('aSeed', psSeedAttr);

  const pyroSmokeMat = new THREE.ShaderMaterial({
    uniforms: {
      uSmokeTex: { value: smokeTex },
      uViewportHeight: { value: 800 },
      uFireGlow: { value: 0.0 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      attribute float aRotation;
      attribute float aSeed;
      uniform float uViewportHeight;
      varying float vAlpha;
      varying float vRotation;
      varying float vSeed;

      void main() {
        vAlpha = aAlpha;
        vRotation = aRotation;
        vSeed = aSeed;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float dist = max(1.8, -mvPos.z);
        gl_PointSize = clamp(aSize * (uViewportHeight / dist) * 0.72, 0.0, 360.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uSmokeTex;
      uniform float uFireGlow;
      varying float vAlpha;
      varying float vRotation;
      varying float vSeed;

      void main() {
        if (vAlpha <= 0.004) discard;
        vec2 centered = gl_PointCoord - vec2(0.5);
        float c = cos(vRotation);
        float s = sin(vRotation);
        vec2 rotUv = vec2(
          centered.x * c - centered.y * s,
          centered.x * s + centered.y * c
        ) + vec2(0.5);
        vec4 tex = texture2D(uSmokeTex, clamp(rotUv, 0.0, 1.0));
        float alpha = tex.a * vAlpha;
        if (alpha <= 0.004) discard;
        vec3 ash = vec3(0.24, 0.23, 0.25) * (0.75 + 0.35 * vSeed);
        vec3 warmBounce = vec3(0.85, 0.36, 0.08) * uFireGlow * 0.55;
        gl_FragColor = vec4(clamp(ash + warmBounce, 0.0, 0.92), clamp(alpha, 0.0, 0.46));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const pyroSmokePoints = new THREE.Points(pyroSmokeGeo, pyroSmokeMat);
  pyroSmokePoints.frustumCulled = false;
  pyroSmokePoints.visible = false;
  pyroSmokePoints.renderOrder = 3;
  scene.add(pyroSmokePoints);

  // Dynamic pyro firelight is handled by StageCanvas unified flameWashLight via returned flameCannonGlow

  let pfCursor = 0;
  let peCursor = 0;
  let psCursor = 0;
  let pyroFlameEmitAcc = 0;
  let pyroEmberEmitAcc = 0;
  let pyroSmokeEmitAcc = 0;
  let pyroGlowEnvelope = 0;
  let cannonCursor = 0;

  const spawnPyroFireball = (anchor: FlameCannonAnchor) => {
    const idx = pfCursor;
    pfCursor = (pfCursor + 1) % PYRO_FLAME_COUNT;
    pfActive[idx] = 1;
    pfPos[idx * 3] = anchor.x + (Math.random() - 0.5) * 0.22;
    pfPos[idx * 3 + 1] = anchor.y + (Math.random() - 0.5) * 0.14;
    pfPos[idx * 3 + 2] = anchor.z + (Math.random() - 0.5) * 0.22;

    const speed = 14.5 + Math.random() * 5.2;
    pfVx[idx] = anchor.dirX * speed + (Math.random() - 0.5) * 1.15;
    pfVy[idx] = anchor.dirY * speed + (Math.random() - 0.5) * 1.15;
    pfVz[idx] = anchor.dirZ * speed + (Math.random() - 0.5) * 1.15;
    pfAge[idx] = 0;
    pfMaxAge[idx] = 0.62 + Math.random() * 0.34;
    pfBaseSize[idx] = 1.25 + Math.random() * 0.78;
    pfRot[idx] = Math.random() * Math.PI * 2;
    pfRotSpd[idx] = (Math.random() - 0.5) * 3.8;
    pfSeed[idx] = Math.random();
    pfLife[idx] = 0;
    pfSize[idx] = pfBaseSize[idx];
    pfAlpha[idx] = 0.92;
  };

  const spawnPyroEmber = (anchor: FlameCannonAnchor) => {
    const idx = peCursor;
    peCursor = (peCursor + 1) % PYRO_EMBER_COUNT;
    peActive[idx] = 1;
    const offset = 0.15 + Math.random() * 1.2;
    pePos[idx * 3] = anchor.x + anchor.dirX * offset + (Math.random() - 0.5) * 0.35;
    pePos[idx * 3 + 1] = anchor.y + anchor.dirY * offset + (Math.random() - 0.5) * 0.25;
    pePos[idx * 3 + 2] = anchor.z + anchor.dirZ * offset + (Math.random() - 0.5) * 0.35;

    const speed = 13.5 + Math.random() * 9.5;
    peVx[idx] = anchor.dirX * speed + (Math.random() - 0.5) * 3.4;
    peVy[idx] = anchor.dirY * speed + (Math.random() - 0.5) * 3.4;
    peVz[idx] = anchor.dirZ * speed + (Math.random() - 0.5) * 3.4;
    peAge[idx] = 0;
    peMaxAge[idx] = 0.9 + Math.random() * 0.95;
    peBaseSize[idx] = 0.24 + Math.random() * 0.24;
    peSeed[idx] = Math.random() * 20;
    peCol[idx * 3] = _colPyroCore.r;
    peCol[idx * 3 + 1] = _colPyroCore.g;
    peCol[idx * 3 + 2] = _colPyroCore.b;
    peSize[idx] = peBaseSize[idx];
    peAlpha[idx] = 1.0;
  };

  const spawnPyroSmoke = (anchor: FlameCannonAnchor) => {
    const idx = psCursor;
    psCursor = (psCursor + 1) % PYRO_SMOKE_COUNT;
    psActive[idx] = 1;
    const offset = 2.8 + Math.random() * 2.6;
    psPos[idx * 3] = anchor.x + anchor.dirX * offset + (Math.random() - 0.5) * 0.85;
    psPos[idx * 3 + 1] = anchor.y + anchor.dirY * offset + (Math.random() - 0.5) * 0.55;
    psPos[idx * 3 + 2] = anchor.z + anchor.dirZ * offset + (Math.random() - 0.5) * 0.85;

    const speed = 2.6 + Math.random() * 1.8;
    psVx[idx] = anchor.dirX * speed + (Math.random() - 0.5) * 1.25;
    psVy[idx] = anchor.dirY * speed + (Math.random() - 0.5) * 1.25;
    psVz[idx] = anchor.dirZ * speed + (Math.random() - 0.5) * 1.25;
    psAge[idx] = 0;
    psMaxAge[idx] = 1.65 + Math.random() * 1.1;
    psBaseSize[idx] = 2.0 + Math.random() * 1.4;
    psRot[idx] = Math.random() * Math.PI * 2;
    psRotSpd[idx] = (Math.random() - 0.5) * 0.7;
    psSeed[idx] = Math.random();
    psSize[idx] = psBaseSize[idx];
    psAlpha[idx] = 0.0;
  };



  return {
    setFlameCannonAnchors(anchors: FlameCannonAnchor[]) {
      pyroAnchors.length = 0;
      for (const src of anchors) {
        pyroAnchors.push({ ...src });
      }
    },

    setMortarAnchors(anchors: MortarAnchor[]) {
      mortarAnchors.length = 0;
      for (const src of anchors) {
        mortarAnchors.push({ ...src });
      }
    },

    update({
      delta,
      wallNow,
      viewportHeight,
      consoleState,
      fakeoutScale,
      stageLightColor,
      stageLightsActive,
    }) {
      const dt = Math.min(0.05, Math.max(0.001, delta));
      const powerOn =
        consoleState.masterPower &&
        !consoleState.momentaryBlackoutHold &&
        consoleState.masterDimmer > 0.01;

      // ---------------------------------------------------------------------
      // A. Update Heavy Arena Smoke Blast (Always neutral silver-white #e2e8f0)
      // ---------------------------------------------------------------------
      const targetSmoke = powerOn && consoleState.megaSmokeActive ? 1.0 : 0.0;
      const dampRate = targetSmoke > smokeEnvelope ? 3.4 : 0.45;
      smokeEnvelope = THREE.MathUtils.damp(smokeEnvelope, targetSmoke, dampRate, dt);

      let activeSmokeVisible = false;
      if (smokeEnvelope > 0.015 || consoleState.megaSmokeActive) {
        const emitActive = powerOn && consoleState.megaSmokeActive;
        for (let i = 0; i < SMOKE_COUNT; i++) {
          smokeAge[i] += dt;
          if (smokeAge[i] >= smokeMaxAge[i]) {
            if (emitActive) {
              resetSmokeParticle(i, 0);
            } else {
              smokeAlpha[i] = 0;
              continue;
            }
          }

          const lifeNorm = smokeAge[i] / smokeMaxAge[i];
          const env = Math.sin(lifeNorm * Math.PI);
          const curlX = Math.sin(wallNow * 0.95 + i * 0.8 + smokeSeed[i] * 6.0) * 0.72;
          const curlY = Math.cos(wallNow * 0.7 + i * 1.1) * 0.18;

          smokePos[i * 3] += (smokeVx[i] + curlX) * dt;
          smokePos[i * 3 + 1] = Math.max(
            0.35,
            smokePos[i * 3 + 1] + (smokeVy[i] + curlY) * dt
          );
          smokePos[i * 3 + 2] += smokeVz[i] * dt;

          smokeRot[i] += smokeRotSpeed[i] * dt;
          smokeSize[i] = smokeBaseSize[i] * (0.65 + lifeNorm * 1.35);

          const fadeOut = emitActive ? 1.0 : Math.min(1.0, smokeEnvelope * 1.35);
          const alphaVal = env * 0.36 * fadeOut * (0.45 + 0.55 * smokeEnvelope);
          smokeAlpha[i] = alphaVal;
          if (alphaVal > 0.005) activeSmokeVisible = true;
        }
      }

      smokePoints.visible = activeSmokeVisible;
      if (activeSmokeVisible) {
        smokePosAttr.needsUpdate = true;
        smokeSizeAttr.needsUpdate = true;
        smokeAlphaAttr.needsUpdate = true;
        smokeRotAttr.needsUpdate = true;

        smokeMat.uniforms.uSmokeColor.value.setHex(0xe2e8f0);
        if (stageLightsActive && stageLightColor && powerOn) {
          smokeMat.uniforms.uSmokeColor.value.lerp(stageLightColor, 0.15);
        }
        smokeMat.uniforms.uViewportHeight.value = viewportHeight;
        smokeMat.uniforms.uDimmer.value = powerOn ? consoleState.masterDimmer * fakeoutScale : 0.25;
      }

      // ---------------------------------------------------------------------
      // B. Update Ultra-Realistic Aerial Sky Fireworks + Streaks + Burst Smoke
      // ---------------------------------------------------------------------
      const curFwSeq = consoleState.fireworksSeq ?? 0;
      if (curFwSeq !== lastFireworksSeq) {
        lastFireworksSeq = curFwSeq;
        if (powerOn) {
          enqueueSalvo();
        }
      }

      for (let i = pendingShells.length - 1; i >= 0; i--) {
        pendingShells[i].delay -= dt;
        if (pendingShells[i].delay <= 0) {
          spawnRocket(pendingShells[i]);
          pendingShells.splice(i, 1);
        }
      }

      let anyFwActive = false;
      let streakCount = 0;
      for (let i = 0; i < FW_MAX_PARTICLES; i++) {
        const kind = fwKind[i];
        if (kind === 0) continue;

        fwAge[i] += dt;
        const age = fwAge[i];
        const maxAge = fwMaxAge[i];

        if (age >= maxAge) {
          fwKind[i] = 0;
          fwAlpha[i] = 0;
          continue;
        }

        const dragFactor = Math.exp(-fwDrag[i] * dt);
        fwVx[i] *= dragFactor;
        fwVy[i] = fwVy[i] * dragFactor - fwGrav[i] * dt;
        fwVz[i] *= dragFactor;

        const px = (fwPos[i * 3] += fwVx[i] * dt);
        const py = (fwPos[i * 3 + 1] += fwVy[i] * dt);
        const pz = (fwPos[i * 3 + 2] += fwVz[i] * dt);

        // Smooth lagged tail coordinates for luminous curved firework arcs
        const tailFollow = 1 - Math.exp(-fwTailLag[i] * dt);
        fwTailX[i] += (px - fwTailX[i]) * tailFollow;
        fwTailY[i] += (py - fwTailY[i]) * tailFollow;
        fwTailZ[i] += (pz - fwTailZ[i]) * tailFollow;

        if (kind === 1) {
          // Ascending whistling mortar comet
          fwTrailTimer[i] += dt;
          if (fwTrailTimer[i] >= 0.018) {
            fwTrailTimer[i] = 0;
            spawnTrailEmber(
              px + (Math.random() - 0.5) * 0.14,
              py,
              pz + (Math.random() - 0.5) * 0.14,
              (Math.random() - 0.5) * 1.1,
              -1.9 - Math.random() * 1.5,
              (Math.random() - 0.5) * 1.1,
              1.0,
              0.84,
              0.44,
              0.72,
              0.42,
              2
            );
          }
          if (fwVy[i] <= 1.85 || age >= maxAge - 0.08) {
            detonateShell(px, py, pz, fwStyle[i]);
            fwKind[i] = 0;
            fwAlpha[i] = 0;
            continue;
          }
          fwAlpha[i] = 1.0;
          fwSize[i] = fwBaseSize[i];
          if (streakCount < FW_MAX_STREAKS) {
            const base = streakCount * 6;
            fwStreakPos[base] = px;
            fwStreakPos[base + 1] = py;
            fwStreakPos[base + 2] = pz;
            fwStreakPos[base + 3] = fwTailX[i];
            fwStreakPos[base + 4] = fwTailY[i];
            fwStreakPos[base + 5] = fwTailZ[i];
            fwStreakCol[base] = 1.0;
            fwStreakCol[base + 1] = 0.94;
            fwStreakCol[base + 2] = 0.72;
            fwStreakCol[base + 3] = 0.55;
            fwStreakCol[base + 4] = 0.25;
            fwStreakCol[base + 5] = 0.04;
            streakCount++;
          }
          anyFwActive = true;
        } else if (kind === 5) {
          // Crossette thick comet that splits mid-flight into 4-way crackling burst!
          const lifeNorm = age / maxAge;
          if (lifeNorm >= 0.48) {
            spawnCrossetteSplit(
              px,
              py,
              pz,
              fwVx[i],
              fwVy[i],
              fwVz[i],
              fwCol[i * 3],
              fwCol[i * 3 + 1],
              fwCol[i * 3 + 2]
            );
            fwKind[i] = 0;
            fwAlpha[i] = 0;
            continue;
          }
          fwTrailTimer[i] += dt;
          if (fwTrailTimer[i] >= 0.032) {
            fwTrailTimer[i] = 0;
            spawnTrailEmber(
              px,
              py,
              pz,
              fwVx[i] * 0.12,
              fwVy[i] * 0.12 - 0.4,
              fwVz[i] * 0.12,
              fwCol[i * 3],
              fwCol[i * 3 + 1],
              fwCol[i * 3 + 2],
              0.82,
              0.32,
              4
            );
          }
          fwAlpha[i] = 1.0;
          fwSize[i] = fwBaseSize[i];
          if (streakCount < FW_MAX_STREAKS) {
            const base = streakCount * 6;
            const r = fwCol[i * 3];
            const g = fwCol[i * 3 + 1];
            const b = fwCol[i * 3 + 2];
            fwStreakPos[base] = px;
            fwStreakPos[base + 1] = py;
            fwStreakPos[base + 2] = pz;
            fwStreakPos[base + 3] = fwTailX[i];
            fwStreakPos[base + 4] = fwTailY[i];
            fwStreakPos[base + 5] = fwTailZ[i];
            fwStreakCol[base] = r * 1.3;
            fwStreakCol[base + 1] = g * 1.3;
            fwStreakCol[base + 2] = b * 1.3;
            fwStreakCol[base + 3] = r * 0.2;
            fwStreakCol[base + 4] = g * 0.18;
            fwStreakCol[base + 5] = b * 0.12;
            streakCount++;
          }
          anyFwActive = true;
        } else if (kind === 3) {
          const lifeNorm = age / maxAge;
          const st = fwStyle[i];
          const sub = fwSubTag[i];

          // Emit sparkling charcoal/gold ember dust along thick willow & palm arcs
          if (lifeNorm < 0.78) {
            fwTrailTimer[i] += dt;
            const interval = st === 0 || (st === 4 && sub === 0) ? 0.042 : 0.068;
            if (fwTrailTimer[i] >= interval) {
              fwTrailTimer[i] = 0;
              spawnTrailEmber(
                px,
                py,
                pz,
                fwVx[i] * 0.1 + (Math.random() - 0.5) * 0.45,
                fwVy[i] * 0.1 - 0.45,
                fwVz[i] * 0.1 + (Math.random() - 0.5) * 0.45,
                fwCol[i * 3],
                fwCol[i * 3 + 1],
                fwCol[i * 3 + 2],
                fwBaseSize[i] * 0.46,
                st === 0 ? 0.46 : 0.3,
                4
              );
            }
          }

          // Spontaneous titanium crackle pops near end of life for Saturn & Gold Willow
          if ((st === 5 && sub === 0) || (st === 0 && sub === 0)) {
            if (lifeNorm > 0.74 && lifeNorm < 0.8 && Math.random() < dt * 1.8) {
              spawnTrailEmber(
                px + (Math.random() - 0.5) * 0.4,
                py + (Math.random() - 0.5) * 0.4,
                pz + (Math.random() - 0.5) * 0.4,
                (Math.random() - 0.5) * 2.2,
                (Math.random() - 0.5) * 2.2,
                (Math.random() - 0.5) * 2.2,
                1.0,
                0.98,
                0.92,
                1.35,
                0.14,
                6
              );
            }
          }

          // Authentic chemical color transitions as stars cool
          if (st === 0 || (st === 4 && sub === 0)) {
            if (lifeNorm < 0.36) {
              _colTmp.copy(_colGoldCore).lerp(_colGoldMid, lifeNorm / 0.36);
            } else {
              _colTmp.copy(_colGoldMid).lerp(_colGoldEmber, (lifeNorm - 0.36) / 0.64);
            }
            fwCol[i * 3] = _colTmp.r;
            fwCol[i * 3 + 1] = _colTmp.g;
            fwCol[i * 3 + 2] = _colTmp.b;
          } else if (st === 1 && sub === 0 && lifeNorm > 0.55) {
            _colTmp.copy(_colCrimson).lerp(_colCrimsonDeep, (lifeNorm - 0.55) / 0.45);
            fwCol[i * 3] = _colTmp.r;
            fwCol[i * 3 + 1] = _colTmp.g;
            fwCol[i * 3 + 2] = _colTmp.b;
          } else if (st === 2 && sub === 0) {
            if (lifeNorm < 0.5) {
              _colTmp.copy(_colCyanCore).lerp(_colCyanTrail, lifeNorm / 0.5);
            } else {
              _colTmp.copy(_colCyanTrail).lerp(_colRoyalBlue, (lifeNorm - 0.5) / 0.5);
            }
            fwCol[i * 3] = _colTmp.r;
            fwCol[i * 3 + 1] = _colTmp.g;
            fwCol[i * 3 + 2] = _colTmp.b;
          } else if (st === 4 && sub === 1 && lifeNorm > 0.52) {
            _colTmp.copy(_colViolet).lerp(_colVioletDeep, (lifeNorm - 0.52) / 0.48);
            fwCol[i * 3] = _colTmp.r;
            fwCol[i * 3 + 1] = _colTmp.g;
            fwCol[i * 3 + 2] = _colTmp.b;
          }

          const isStrobeStar =
            (st === 4 && sub === 1) || (st === 5 && sub === 0) || (st === 0 && lifeNorm > 0.48);
          const twinkle = isStrobeStar
            ? 0.32 + 0.68 * Math.pow(Math.max(0, Math.sin(wallNow * 38 + fwFlicker[i])), 1.6)
            : lifeNorm > 0.58
              ? 0.58 + 0.42 * Math.sin(wallNow * 34 + fwFlicker[i])
              : 1.0;

          const alpha = Math.pow(1 - lifeNorm, 1.25) * twinkle;
          fwAlpha[i] = alpha;
          fwSize[i] = fwBaseSize[i] * (1.0 - lifeNorm * 0.36);

          if (streakCount < FW_MAX_STREAKS && alpha > 0.04) {
            const base = streakCount * 6;
            const r = fwCol[i * 3];
            const g = fwCol[i * 3 + 1];
            const b = fwCol[i * 3 + 2];
            const headGain = alpha * 1.15;
            const tailGain = alpha * (st === 0 || (st === 4 && sub === 0) ? 0.34 : 0.14);
            fwStreakPos[base] = px;
            fwStreakPos[base + 1] = py;
            fwStreakPos[base + 2] = pz;
            fwStreakPos[base + 3] = fwTailX[i];
            fwStreakPos[base + 4] = fwTailY[i];
            fwStreakPos[base + 5] = fwTailZ[i];
            fwStreakCol[base] = r * headGain;
            fwStreakCol[base + 1] = g * headGain;
            fwStreakCol[base + 2] = b * headGain;
            fwStreakCol[base + 3] = r * tailGain;
            fwStreakCol[base + 4] = g * tailGain * 0.72;
            fwStreakCol[base + 5] = b * tailGain * 0.52;
            streakCount++;
          }
          anyFwActive = true;
        } else if (kind === 6) {
          // Sharp titanium crackle strobe micro-pop
          const lifeNorm = age / maxAge;
          fwAlpha[i] = Math.sin(lifeNorm * Math.PI) * 1.1;
          fwSize[i] = fwBaseSize[i] * (1.15 - lifeNorm * 0.5);
          anyFwActive = true;
        } else {
          const lifeNorm = age / maxAge;
          fwAlpha[i] = (1 - lifeNorm) * 0.74;
          fwSize[i] = fwBaseSize[i] * (1 - lifeNorm * 0.48);
          anyFwActive = true;
        }
      }

      fwPoints.visible = anyFwActive;
      if (anyFwActive) {
        fwPosAttr.needsUpdate = true;
        fwColAttr.needsUpdate = true;
        fwSizeAttr.needsUpdate = true;
        fwAlphaAttr.needsUpdate = true;
        fwMat.uniforms.uViewportHeight.value = viewportHeight;
      }

      fwStreaks.visible = streakCount > 0;
      if (streakCount > 0) {
        fwStreakGeo.setDrawRange(0, streakCount * 2);
        fwStreakPosAttr.needsUpdate = true;
        fwStreakColAttr.needsUpdate = true;
      }

      // Update lingering illuminated firework detonation smoke
      let anyFwSmoke = false;
      for (let i = 0; i < FW_SMOKE_COUNT; i++) {
        if (!fwsActive[i]) continue;
        fwsAge[i] += dt;
        if (fwsAge[i] >= fwsMaxAge[i]) {
          fwsActive[i] = 0;
          fwsAlpha[i] = 0;
          continue;
        }
        const ln = fwsAge[i] / fwsMaxAge[i];
        const drag = Math.exp(-0.55 * dt);
        fwsVx[i] *= drag;
        fwsVy[i] = fwsVy[i] * drag + 0.08 * dt;
        fwsVz[i] *= drag;
        fwsPos[i * 3] += fwsVx[i] * dt;
        fwsPos[i * 3 + 1] += fwsVy[i] * dt;
        fwsPos[i * 3 + 2] += fwsVz[i] * dt;
        fwsRot[i] += fwsRotSpd[i] * dt;
        fwsSize[i] = fwsBaseSize[i] * (0.7 + ln * 1.45);
        // Fast fade-in as flash expands, slow drifting fade-out
        const env = ln < 0.14 ? ln / 0.14 : Math.pow(1 - (ln - 0.14) / 0.86, 1.55);
        fwsAlpha[i] = env * 0.24 * (powerOn ? Math.max(0.35, consoleState.masterDimmer) : 0.25);
        if (fwsAlpha[i] > 0.003) anyFwSmoke = true;
      }
      fwSmokePoints.visible = anyFwSmoke;
      if (anyFwSmoke) {
        fwsPosAttr.needsUpdate = true;
        fwsColAttr.needsUpdate = true;
        fwsSizeAttr.needsUpdate = true;
        fwsAlphaAttr.needsUpdate = true;
        fwsRotAttr.needsUpdate = true;
        fwSmokeMat.uniforms.uViewportHeight.value = viewportHeight;
      }

      if (skyLightFlash > 0.005) {
        skyLightFlash = Math.max(0, skyLightFlash - dt * 1.95);
        fireworkSkyLight.intensity =
          (powerOn ? 1.0 : 0.0) * skyLightFlash * 46.0 * consoleState.masterDimmer * fakeoutScale;
      } else {
        skyLightFlash = 0;
        fireworkSkyLight.intensity = 0;
      }

      // ---------------------------------------------------------------------
      // C. Update Festival Stage Flame Cannon / Pyro Throwers
      // ---------------------------------------------------------------------
      const cannonCount = pyroAnchors.length;
      const flameCannonFiring =
        powerOn && Boolean(consoleState.flameCannonHold) && cannonCount > 0;

      if (flameCannonFiring) {
        const rateScale = Math.min(1.5, Math.max(0.28, cannonCount / 6));
        pyroFlameEmitAcc += dt * 310 * rateScale;
        while (pyroFlameEmitAcc >= 1) {
          pyroFlameEmitAcc -= 1;
          const anchor = pyroAnchors[cannonCursor % cannonCount];
          cannonCursor++;
          spawnPyroFireball(anchor);
        }

        pyroEmberEmitAcc += dt * 135 * rateScale;
        while (pyroEmberEmitAcc >= 1) {
          pyroEmberEmitAcc -= 1;
          const anchor = pyroAnchors[cannonCursor % cannonCount];
          cannonCursor++;
          spawnPyroEmber(anchor);
        }

        pyroSmokeEmitAcc += dt * 38 * rateScale;
        while (pyroSmokeEmitAcc >= 1) {
          pyroSmokeEmitAcc -= 1;
          const anchor = pyroAnchors[cannonCursor % cannonCount];
          cannonCursor++;
          spawnPyroSmoke(anchor);
        }
      } else {
        pyroFlameEmitAcc = 0;
        pyroEmberEmitAcc = 0;
        pyroSmokeEmitAcc = 0;
      }

      let anyPyroFlame = false;
      let liveFlameEnergy = 0;
      for (let i = 0; i < PYRO_FLAME_COUNT; i++) {
        if (!pfActive[i]) continue;
        pfAge[i] += dt;
        const age = pfAge[i];
        const maxAge = pfMaxAge[i];
        if (age >= maxAge) {
          pfActive[i] = 0;
          pfAlpha[i] = 0;
          continue;
        }
        const lifeNorm = age / maxAge;
        const drag = Math.exp(-1.42 * dt);
        pfVx[i] *= drag;
        pfVy[i] = pfVy[i] * drag + 1.85 * dt; // hot buoyant fireball lift
        pfVz[i] *= drag;

        const swirlX = Math.sin(wallNow * 8.5 + pfSeed[i] * 14.0 + age * 6.0) * 1.15;
        const swirlZ = Math.cos(wallNow * 7.8 + pfSeed[i] * 11.0 + age * 5.0) * 1.15;

        pfPos[i * 3] += (pfVx[i] + swirlX) * dt;
        pfPos[i * 3 + 1] += pfVy[i] * dt;
        pfPos[i * 3 + 2] += (pfVz[i] + swirlZ) * dt;

        pfRot[i] += pfRotSpd[i] * dt;
        pfLife[i] = lifeNorm;
        const env = Math.sin(Math.pow(lifeNorm, 0.72) * Math.PI);
        pfSize[i] = pfBaseSize[i] * (0.72 + Math.sin(lifeNorm * Math.PI) * 1.15 + lifeNorm * 0.45);
        pfAlpha[i] = Math.min(1.0, env * 0.94 * consoleState.masterDimmer * fakeoutScale);
        if (pfAlpha[i] > 0.005) {
          anyPyroFlame = true;
          liveFlameEnergy += 1.0 - lifeNorm * 0.55;
        }
      }

      pyroFlamePoints.visible = anyPyroFlame;
      if (anyPyroFlame) {
        pfPosAttr.needsUpdate = true;
        pfSizeAttr.needsUpdate = true;
        pfAlphaAttr.needsUpdate = true;
        pfLifeAttr.needsUpdate = true;
        pfRotAttr.needsUpdate = true;
        pfSeedAttr.needsUpdate = true;
        pyroFlameMat.uniforms.uViewportHeight.value = viewportHeight;
        pyroFlameMat.uniforms.uTime.value = wallNow;
      }

      let anyPyroEmber = false;
      for (let i = 0; i < PYRO_EMBER_COUNT; i++) {
        if (!peActive[i]) continue;
        peAge[i] += dt;
        const age = peAge[i];
        const maxAge = peMaxAge[i];
        if (age >= maxAge) {
          peActive[i] = 0;
          peAlpha[i] = 0;
          continue;
        }
        const lifeNorm = age / maxAge;
        const drag = Math.exp(-1.15 * dt);
        peVx[i] *= drag;
        peVy[i] = peVy[i] * drag - 4.4 * dt;
        peVz[i] *= drag;

        pePos[i * 3] += (peVx[i] + Math.sin(wallNow * 11 + peSeed[i]) * 0.9) * dt;
        pePos[i * 3 + 1] = Math.max(0.1, pePos[i * 3 + 1] + peVy[i] * dt);
        pePos[i * 3 + 2] += (peVz[i] + Math.cos(wallNow * 9 + peSeed[i]) * 0.9) * dt;

        if (lifeNorm < 0.4) {
          _colTmp.copy(_colPyroCore).lerp(_colPyroMid, lifeNorm / 0.4);
        } else {
          _colTmp.copy(_colPyroMid).lerp(_colPyroTip, (lifeNorm - 0.4) / 0.6);
        }
        peCol[i * 3] = _colTmp.r;
        peCol[i * 3 + 1] = _colTmp.g;
        peCol[i * 3 + 2] = _colTmp.b;

        const twinkle = 0.55 + 0.45 * Math.sin(wallNow * 42 + peSeed[i]);
        peSize[i] = peBaseSize[i] * (1.0 - lifeNorm * 0.45);
        peAlpha[i] = Math.pow(1 - lifeNorm, 1.2) * twinkle * consoleState.masterDimmer * fakeoutScale;
        if (peAlpha[i] > 0.005) anyPyroEmber = true;
      }

      pyroEmberPoints.visible = anyPyroEmber;
      if (anyPyroEmber) {
        pePosAttr.needsUpdate = true;
        peColAttr.needsUpdate = true;
        peSizeAttr.needsUpdate = true;
        peAlphaAttr.needsUpdate = true;
        if (!anyFwActive) {
          fwMat.uniforms.uViewportHeight.value = viewportHeight;
        }
      }

      let anyPyroSmoke = false;
      for (let i = 0; i < PYRO_SMOKE_COUNT; i++) {
        if (!psActive[i]) continue;
        psAge[i] += dt;
        const age = psAge[i];
        const maxAge = psMaxAge[i];
        if (age >= maxAge) {
          psActive[i] = 0;
          psAlpha[i] = 0;
          continue;
        }
        const lifeNorm = age / maxAge;
        const drag = Math.exp(-0.95 * dt);
        psVx[i] *= drag;
        psVy[i] = psVy[i] * drag + 0.45 * dt;
        psVz[i] *= drag;

        psPos[i * 3] += (psVx[i] + Math.sin(wallNow * 1.4 + psSeed[i] * 8.0) * 0.65) * dt;
        psPos[i * 3 + 1] += psVy[i] * dt;
        psPos[i * 3 + 2] += psVz[i] * dt;
        psRot[i] += psRotSpd[i] * dt;
        psSize[i] = psBaseSize[i] * (0.65 + lifeNorm * 1.65);
        psAlpha[i] = Math.sin(lifeNorm * Math.PI) * 0.34 * (1.0 - lifeNorm * 0.45);
        if (psAlpha[i] > 0.005) anyPyroSmoke = true;
      }

      const energyNorm = Math.max(18, Math.min(6, cannonCount || 1) * 11.5);
      const rawFireGlow = Math.min(1.0, liveFlameEnergy / energyNorm);
      pyroGlowEnvelope = THREE.MathUtils.damp(
        pyroGlowEnvelope,
        rawFireGlow,
        rawFireGlow > pyroGlowEnvelope ? 22 : 6.5,
        dt
      );

      pyroSmokePoints.visible = anyPyroSmoke;
      if (anyPyroSmoke) {
        psPosAttr.needsUpdate = true;
        psSizeAttr.needsUpdate = true;
        psAlphaAttr.needsUpdate = true;
        psRotAttr.needsUpdate = true;
        pyroSmokeMat.uniforms.uViewportHeight.value = viewportHeight;
        pyroSmokeMat.uniforms.uFireGlow.value = pyroGlowEnvelope;
      }

      return {
        smokeDensityBoost: smokeEnvelope * 0.014,
        fireworkFlashBoost: powerOn ? Math.min(0.2, skyLightFlash * 0.14) : 0,
        flameCannonGlow: powerOn ? pyroGlowEnvelope : 0,
      };
    },

    dispose() {
      scene.remove(
        smokePoints,
        fwPoints,
        fwStreaks,
        fwSmokePoints,
        fireworkSkyLight,
        pyroFlamePoints,
        pyroEmberPoints,
        pyroSmokePoints
      );
      smokeGeo.dispose();
      smokeMat.dispose();
      smokeTex.dispose();
      fwGeo.dispose();
      fwMat.dispose();
      fwStreakGeo.dispose();
      fwStreakMat.dispose();
      fwSmokeGeo.dispose();
      fwSmokeMat.dispose();
      pyroFlameGeo.dispose();
      pyroFlameMat.dispose();
      pyroEmberGeo.dispose();
      pyroSmokeGeo.dispose();
      pyroSmokeMat.dispose();
    },
  };
}
