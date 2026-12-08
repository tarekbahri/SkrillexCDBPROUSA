import * as THREE from 'three';
import type { ConsoleState } from '../types/stage';
import {
  createBrushedMetalBumpTexture,
  createHeatsinkFinBumpTexture,
  createHexGrilleTextures,
  createLaserHazardLabelTexture,
  createLedCabinetRearTextures,
  createPolyureaBumpTexture,
  createPowderCoatBumpTexture,
  createStageDeckBumpTexture,
  createStageDeckTexture,
} from './stageTextures';

// Shared unit hitbox & wireframe geometries (NEVER disposed by individual block instances)
export const SHARED_UNIT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
export const SHARED_UNIT_WIRE_GEO = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));

// Shared procedural hardware surface maps
const _polyureaBump = createPolyureaBumpTexture(4);
const _hexGrille = createHexGrilleTextures(4);
const _brushedBump = createBrushedMetalBumpTexture(4);
const _powderCoatBump = createPowderCoatBumpTexture(4);
const _heatsinkBump = createHeatsinkFinBumpTexture(4);
const _stageDeckMap = createStageDeckTexture(4);
const _stageDeckBump = createStageDeckBumpTexture(4);
const _laserHazardMap = createLaserHazardLabelTexture(4);
const _roeRear = createLedCabinetRearTextures(4);

// Shared PBR materials across all repeated stage, truss, speaker, laser housing, and barrier blocks
export const SHARED_ALUMINUM_TRUSS_MAT = new THREE.MeshStandardMaterial({
  color: 0xe2e8f0,
  metalness: 0.84,
  roughness: 0.26,
  bumpMap: _brushedBump,
  bumpScale: 0.008,
});

export const SHARED_BRUSHED_ALU_MAT = new THREE.MeshStandardMaterial({
  color: 0xcbd5e1,
  metalness: 0.88,
  roughness: 0.24,
  bumpMap: _brushedBump,
  bumpScale: 0.01,
});

export const SHARED_STEEL_MAT = new THREE.MeshStandardMaterial({
  color: 0x64748b,
  metalness: 0.86,
  roughness: 0.34,
  bumpMap: _brushedBump,
  bumpScale: 0.009,
});

export const SHARED_POWDER_COAT_MAT = new THREE.MeshStandardMaterial({
  color: 0x161922,
  metalness: 0.32,
  roughness: 0.56,
  bumpMap: _powderCoatBump,
  bumpScale: 0.014,
});

export const SHARED_ANODIZED_BLACK_MAT = new THREE.MeshStandardMaterial({
  color: 0x10131a,
  metalness: 0.72,
  roughness: 0.34,
  bumpMap: _brushedBump,
  bumpScale: 0.008,
});

export const SHARED_HEATSINK_MAT = new THREE.MeshStandardMaterial({
  color: 0x1b202a,
  metalness: 0.82,
  roughness: 0.36,
  bumpMap: _heatsinkBump,
  bumpScale: 0.04,
});

export const SHARED_RUBBER_MAT = new THREE.MeshStandardMaterial({
  color: 0x0b0c0f,
  metalness: 0.04,
  roughness: 0.9,
});

export const SHARED_BRASS_MAT = new THREE.MeshStandardMaterial({
  color: 0xd4a437,
  metalness: 0.92,
  roughness: 0.22,
  bumpMap: _brushedBump,
  bumpScale: 0.006,
});

export const SHARED_COPPER_MAT = new THREE.MeshStandardMaterial({
  color: 0xc87544,
  metalness: 0.9,
  roughness: 0.26,
});

export const SHARED_CHROME_REFLECTOR_MAT = new THREE.MeshStandardMaterial({
  color: 0xf1f5f9,
  metalness: 0.98,
  roughness: 0.07,
  envMapIntensity: 1.85,
  side: THREE.DoubleSide,
});

export const SHARED_DICHROIC_GLASS_MAT = new THREE.MeshStandardMaterial({
  color: 0x164e63,
  emissive: 0x083344,
  emissiveIntensity: 0.28,
  metalness: 0.28,
  roughness: 0.06,
  envMapIntensity: 1.9,
  transparent: true,
  opacity: 0.72,
});

export const SHARED_LASER_HAZARD_MAT = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  map: _laserHazardMap,
  roughness: 0.42,
  metalness: 0.14,
});

export const SHARED_ROE_REAR_MAT = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  map: _roeRear.map,
  bumpMap: _roeRear.bumpMap,
  bumpScale: 0.036,
  metalness: 0.64,
  roughness: 0.42,
});

export const SHARED_STAGE_DECK_MAT = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  map: _stageDeckMap,
  bumpMap: _stageDeckBump,
  bumpScale: 0.022,
  roughness: 0.34,
  metalness: 0.14,
  envMapIntensity: 1.15,
});

export const SHARED_BODY_MAT = new THREE.MeshStandardMaterial({
  color: 0x15181e,
  roughness: 0.56,
  metalness: 0.28,
  bumpMap: _powderCoatBump,
  bumpScale: 0.01,
});

export const SHARED_DARK_MAT = new THREE.MeshStandardMaterial({
  color: 0x0b0c10,
  roughness: 0.78,
  metalness: 0.14,
});

// Pro Touring Speaker Enclosure (L-Acoustics / d&b matte-black textured polyurea)
export const SHARED_POLYUREA_MAT = new THREE.MeshStandardMaterial({
  color: 0x121418,
  roughness: 0.74,
  metalness: 0.14,
  bumpMap: _polyureaBump,
  bumpScale: 0.018,
});

// Perforated Hex-Mesh Steel Speaker Grille
export const SHARED_HEX_GRILLE_MAT = new THREE.MeshStandardMaterial({
  color: 0x9ca3af,
  map: _hexGrille.map,
  bumpMap: _hexGrille.bumpMap,
  bumpScale: 0.032,
  metalness: 0.72,
  roughness: 0.38,
});

// Optical Glass Output Lens Window (fast PBR Standard material without heavy clearcoat shader overhead)
export const SHARED_OPTICAL_GLASS_MAT = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  roughness: 0.06,
  metalness: 0.22,
  envMapIntensity: 1.75,
  transparent: true,
  opacity: 0.56,
});

// Subtle Touring Speaker Status LED (green/cyan glow when POWER ON)
export const SHARED_SPEAKER_LED_MAT = new THREE.MeshStandardMaterial({
  color: 0x052e16,
  emissive: 0x000000,
  emissiveIntensity: 0,
  roughness: 0.35,
  metalness: 0.1,
});

export const SHARED_CANOPY_WHITE_MAT = new THREE.MeshStandardMaterial({
  color: 0xf8fafc,
  roughness: 0.58,
  metalness: 0.05,
  side: THREE.DoubleSide,
});

export const SHARED_CANOPY_DARK_MAT = new THREE.MeshStandardMaterial({
  color: 0x1e2430,
  roughness: 0.76,
  metalness: 0.12,
});

export const SHARED_MOJO_ALU_MAT = new THREE.MeshStandardMaterial({
  color: 0xdbe2eb,
  roughness: 0.34,
  metalness: 0.62,
});

export const SHARED_MOJO_TREAD_MAT = new THREE.MeshStandardMaterial({
  color: 0x1a1e26,
  roughness: 0.82,
  metalness: 0.22,
});

export const SHARED_MOJO_PIN_MAT = new THREE.MeshStandardMaterial({
  color: 0x0c0e12,
  roughness: 0.65,
  metalness: 0.4,
});

// Shared Crowd Rim-Light + Subsurface Scattering Uniforms
export const SHARED_CROWD_RIM_UNIFORMS = {
  uCrowdRimColor: { value: new THREE.Color(0x000000) },
  uCrowdRimStrength: { value: 0.0 },
};

function createCrowdRimMaterial(options: {
  color: number;
  roughness: number;
  metalness: number;
  rimPower: number;
  rimGain: number;
  sssStrength?: number;
  fabricMicroSheen?: boolean;
}): THREE.MeshStandardMaterial {
  const {
    color,
    roughness,
    metalness,
    rimPower,
    rimGain,
    sssStrength = 0,
    fabricMicroSheen = false,
  } = options;

  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCrowdRimColor = SHARED_CROWD_RIM_UNIFORMS.uCrowdRimColor;
    shader.uniforms.uCrowdRimStrength = SHARED_CROWD_RIM_UNIFORMS.uCrowdRimStrength;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vCrowdViewPos;
varying vec3 vCrowdWorldPos;`
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
vCrowdViewPos = -mvPosition.xyz;
vec4 crowdWp = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  crowdWp = instanceMatrix * crowdWp;
#endif
vCrowdWorldPos = (modelMatrix * crowdWp).xyz;`
      );

    const fabricSnippet = fabricMicroSheen
      ? `float clothRipple = fract(sin(dot(floor(vCrowdWorldPos.xz * 48.0), vec2(12.9898, 78.233))) * 43758.5453);
float sheenMod = mix(0.88, 1.16, clothRipple);`
      : `float sheenMod = 1.0;`;

    const sssSnippet =
      sssStrength > 0
        ? `float sssWrap = pow(clamp(0.45 + 0.55 * normalize(vNormal).z, 0.0, 1.0), 1.6);
vec3 sssTint = mix(uCrowdRimColor, vec3(1.0, 0.36, 0.18), 0.45);
gl_FragColor.rgb += sssTint * (sssWrap * uCrowdRimStrength * ${sssStrength.toFixed(2)});`
        : '';

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uCrowdRimColor;
uniform float uCrowdRimStrength;
varying vec3 vCrowdViewPos;
varying vec3 vCrowdWorldPos;`
      )
      .replace(
        '#include <dithering_fragment>',
        `float crowdNdv = clamp(abs(dot(normalize(vNormal), normalize(vCrowdViewPos))), 0.0, 1.0);
float crowdFresnel = pow(1.0 - crowdNdv, ${rimPower.toFixed(2)});
${fabricSnippet}
gl_FragColor.rgb += uCrowdRimColor * (crowdFresnel * uCrowdRimStrength * ${rimGain.toFixed(2)} * sheenMod);
${sssSnippet}
#include <dithering_fragment>`
      );
  };

  return mat;
}

export const SHARED_CROWD_CLOTH_MAT = createCrowdRimMaterial({
  color: 0xffffff,
  roughness: 0.82,
  metalness: 0.05,
  rimPower: 2.15,
  rimGain: 1.05,
  fabricMicroSheen: true,
});

export const SHARED_CROWD_PANTS_MAT = createCrowdRimMaterial({
  color: 0xffffff,
  roughness: 0.88,
  metalness: 0.04,
  rimPower: 2.35,
  rimGain: 0.78,
  fabricMicroSheen: true,
});

export const SHARED_CROWD_SKIN_MAT = createCrowdRimMaterial({
  color: 0xffffff,
  roughness: 0.54,
  metalness: 0.02,
  rimPower: 2.05,
  rimGain: 0.92,
  sssStrength: 0.28,
});

export const SHARED_CROWD_HAIR_MAT = createCrowdRimMaterial({
  color: 0xffffff,
  roughness: 0.64,
  metalness: 0.08,
  rimPower: 1.95,
  rimGain: 1.08,
});

export const SHARED_CROWD_SHOE_MAT = createCrowdRimMaterial({
  color: 0xffffff,
  roughness: 0.44,
  metalness: 0.14,
  rimPower: 2.2,
  rimGain: 0.75,
});

export const SHARED_CROWD_PHONE_MAT = new THREE.MeshStandardMaterial({
  color: 0x0b1220,
  emissive: 0x000000,
  emissiveIntensity: 0,
  roughness: 0.18,
  metalness: 0.1,
});

// Alias kept for backward compatibility
export const SHARED_CROWD_SILHOUETTE_MAT = SHARED_CROWD_CLOTH_MAT;

const _rimCol = new THREE.Color();
const _flameRimCol = new THREE.Color(0xff6b1a);
const _phoneActiveCol = new THREE.Color(0x9be7ff);

export function updateSharedCrowdRimLight(
  consoleState: ConsoleState,
  primaryColor: THREE.Color,
  secondaryColor: THREE.Color,
  wallNow: number
) {
  const activeOutput =
    consoleState.masterPower &&
    !consoleState.momentaryBlackoutHold &&
    consoleState.masterDimmer > 0.01;

  if (!activeOutput) {
    SHARED_CROWD_RIM_UNIFORMS.uCrowdRimStrength.value = 0.0;
    SHARED_CROWD_RIM_UNIFORMS.uCrowdRimColor.value.setHex(0x000000);
    SHARED_CROWD_PHONE_MAT.emissive.setHex(0x000000);
    SHARED_CROWD_PHONE_MAT.emissiveIntensity = 0;
    return;
  }

  const blinderBoost = consoleState.manualBlinderHold ? 1.0 : 0.0;
  const overdriveBoost = consoleState.laserOverdriveHold ? 0.55 : 0.0;
  const flameActive = Boolean(consoleState.flamesBurst || consoleState.flameCannonHold);
  const flameBoost = flameActive ? 0.85 : 0.0;
  const ledActive = consoleState.activeGroups?.ledWall ? 0.36 : 0.0;
  const laserActive =
    consoleState.laserPattern !== 'blackout' &&
    (consoleState.activeGroups?.allLasers ||
      consoleState.activeGroups?.ivlCurtains ||
      consoleState.activeGroups?.skyLasers ||
      consoleState.activeGroups?.beamBars)
      ? 0.5
      : 0.0;
  const moverActive = consoleState.activeGroups?.movingHeads ? 0.32 : 0.0;

  const strobeGate = consoleState.manualStrobeHold
    ? Math.sin(wallNow * 44) > 0
      ? 1.35
      : 0.06
    : 1.0;

  _rimCol.copy(primaryColor).lerp(secondaryColor, 0.42);
  if (flameActive) {
    _rimCol.lerp(_flameRimCol, 0.68);
  }
  if (consoleState.manualBlinderHold) {
    _rimCol.lerp(secondaryColor, 0.78);
  }
  SHARED_CROWD_RIM_UNIFORMS.uCrowdRimColor.value.copy(_rimCol);
  SHARED_CROWD_RIM_UNIFORMS.uCrowdRimStrength.value =
    (ledActive + laserActive + moverActive + blinderBoost + overdriveBoost + flameBoost) *
    consoleState.masterDimmer *
    strobeGate *
    0.85;

  // Smartphones recording the show emit crisp camera-screen glow
  const phoneDim = Math.min(1.0, Math.max(0.15, consoleState.masterDimmer));
  SHARED_CROWD_PHONE_MAT.emissive.copy(_phoneActiveCol);
  SHARED_CROWD_PHONE_MAT.emissiveIntensity = 1.45 * phoneDim;
}

export function updateSharedHardwareLeds(consoleState: ConsoleState) {
  const activeOutput =
    consoleState.masterPower &&
    !consoleState.momentaryBlackoutHold &&
    consoleState.masterDimmer > 0.01;
  if (activeOutput) {
    SHARED_SPEAKER_LED_MAT.color.setHex(0x22c55e);
    SHARED_SPEAKER_LED_MAT.emissive.setHex(0x10b981);
    SHARED_SPEAKER_LED_MAT.emissiveIntensity = 1.65;
  } else {
    SHARED_SPEAKER_LED_MAT.color.setHex(0x052e16);
    SHARED_SPEAKER_LED_MAT.emissive.setHex(0x000000);
    SHARED_SPEAKER_LED_MAT.emissiveIntensity = 0;
  }
}

/**
 * Lightweight additive volumetric cone shader for moving heads (fast soft-edge gradient, no pow()).
 */
export function createLightweightBeamConeMaterial(sharp = true): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0x00f0ff) },
      uIntensity: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: sharp
      ? `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        float ndv = abs(dot(normalize(vNormal), normalize(vViewPos)));
        float edgeFade = ndv * ndv;
        float lenFade = smoothstep(0.0, 0.78, vUv.y) * (0.3 + 0.7 * vUv.y);
        float alpha = edgeFade * lenFade * uIntensity;
        gl_FragColor = vec4(uColor * (1.2 + uIntensity * 0.9), clamp(alpha, 0.0, 0.88));
      }
    `
      : `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        float ndv = abs(dot(normalize(vNormal), normalize(vViewPos)));
        float edgeFade = ndv * mix(0.65, 1.0, ndv);
        float lenFade = smoothstep(0.0, 0.78, vUv.y) * (0.3 + 0.7 * vUv.y);
        float alpha = edgeFade * lenFade * uIntensity;
        gl_FragColor = vec4(uColor * (1.2 + uIntensity * 0.9), clamp(alpha, 0.0, 0.88));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Instanced lightweight laser beam shader supporting per-beam color & intensity via InstancedBufferAttribute.
 * Eliminates 10-26 separate ShaderMaterial draw calls per laser unit -> 1 draw call per laser unit.
 */
export function createInstancedLaserBeamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uHaze: { value: 0.42 },
      uOverdrive: { value: 0.0 },
    },
    vertexShader: `
      attribute vec3 aBeamColor;
      attribute float aBeamIntensity;
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      varying vec3 vBeamColor;
      varying float vBeamIntensity;

      void main() {
        vUv = uv;
        vBeamColor = aBeamColor;
        vBeamIntensity = aBeamIntensity;
        vec4 worldPos = instanceMatrix * vec4(position, 1.0);
        vec4 mvPos = modelViewMatrix * worldPos;
        mat3 instMat3 = mat3(instanceMatrix);
        vNormalDir = normalize(normalMatrix * (instMat3 * normal));
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uHaze;
      uniform float uOverdrive;
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      varying vec3 vBeamColor;
      varying float vBeamIntensity;

      void main() {
        if (vBeamIntensity <= 0.005) discard;
        float ndv = clamp(abs(dot(normalize(vNormalDir), normalize(vViewDir))), 0.0, 1.0);
        float ndv2 = ndv * ndv;
        float coreEdge = ndv2 * ndv;
        float hazeScatter = ndv * (0.28 + uHaze * 1.15);
        float distFade = smoothstep(0.0, 0.03, vUv.y) * (1.0 - smoothstep(0.76, 1.0, vUv.y) * 0.42);
        vec3 hotCore = mix(vBeamColor, vec3(1.0), coreEdge * (0.42 + uOverdrive * 0.48));
        float alpha = (coreEdge * 0.95 + hazeScatter * 0.48) * distFade * vBeamIntensity;
        gl_FragColor = vec4(hotCore * alpha, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

/**
 * Non-instanced lightweight laser beam shader (used for single sky laser core/halo).
 */
export function createSingleLaserBeamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0x00ff44) },
      uIntensity: { value: 1.0 },
      uHaze: { value: 0.42 },
      uOverdrive: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalDir = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uHaze;
      uniform float uOverdrive;
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        float ndv = clamp(abs(dot(normalize(vNormalDir), normalize(vViewDir))), 0.0, 1.0);
        float coreEdge = ndv * ndv * ndv;
        float hazeScatter = ndv * (0.28 + uHaze * 1.15);
        float distFade = smoothstep(0.0, 0.03, vUv.y) * (1.0 - smoothstep(0.76, 1.0, vUv.y) * 0.42);
        vec3 hotCore = mix(uColor, vec3(1.0), coreEdge * (0.42 + uOverdrive * 0.48));
        float alpha = (coreEdge * 0.95 + hazeScatter * 0.48) * distFade * uIntensity;
        gl_FragColor = vec4(hotCore * alpha, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}
