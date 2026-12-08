import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CrowdBlockType, VoxelBlock } from '../types/stage';
import type { TrussPort } from './trussBuilders';
import type { VoxelBlockInstance } from './fixtureBuilders';
import { getOrBuildBatchedTemplate } from './mergedTemplates';
import {
  SHARED_ALUMINUM_TRUSS_MAT,
  SHARED_ANODIZED_BLACK_MAT,
  SHARED_BODY_MAT,
  SHARED_BRUSHED_ALU_MAT,
  SHARED_CANOPY_DARK_MAT,
  SHARED_DARK_MAT,
  SHARED_POWDER_COAT_MAT,
  SHARED_STAGE_DECK_MAT,
  SHARED_UNIT_BOX_GEO,
  SHARED_UNIT_WIRE_GEO,
} from './sharedMaterials';
import { createControlConsoleUiTexture } from './stageTextures';

export function getBarrierLocalPorts(type: string): TrussPort[] {
  if (type !== 'mojo_barrier') return [];
  return [
    { pos: [-0.5, 0.55, 0], normal: [-1, 0, 0], kind: 'end' },
    { pos: [0.5, 0.55, 0], normal: [1, 0, 0], kind: 'end' },
  ];
}

function attachBoxHitbox(
  root: THREE.Group,
  id: string,
  w: number,
  h: number,
  d: number,
  cy?: number
) {
  const centerY = cy ?? h / 2;
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitBox = new THREE.Mesh(SHARED_UNIT_BOX_GEO, hitMat);
  hitBox.scale.set(w, h, d);
  hitBox.position.set(0, centerY, 0);
  hitBox.userData.blockId = id;
  hitBox.userData.isCollider = true;
  hitBox.userData.excludeFromBounds = true;
  root.add(hitBox);

  const wireMat = new THREE.LineBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.92,
  });
  const highlightWire = new THREE.LineSegments(SHARED_UNIT_WIRE_GEO, wireMat);
  highlightWire.scale.set(w + 0.04, h + 0.04, d + 0.04);
  highlightWire.position.set(0, centerY, 0);
  highlightWire.visible = false;
  highlightWire.userData.excludeFromBounds = true;
  root.add(highlightWire);
  return { hitBox, highlightWire, hitMat, wireMat };
}

// 1. Mojo-Style Folding Aluminum Crowd Barrier (Rendered globally via InstancedStageBatcher)
function buildMojoBarrier(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const tmpl = getOrBuildBatchedTemplate(data);
  if (tmpl) {
    root.userData.localSolidBox = tmpl.localBox;
  }

  const { hitBox, highlightWire, hitMat, wireMat } = attachBoxHitbox(
    root,
    data.id,
    1.0,
    1.14,
    1.08,
    0.57
  );

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 1.0,
    boxH: 1.14,
    boxD: 1.08,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update() {},
    dispose() {
      hitMat.dispose();
      wireMat.dispose();
    },
  };
}

export type CrowdPoseMode = 'nod' | 'raise_one' | 'raise_both' | 'phone';
export type CrowdHeadwear = 'hair_short' | 'hair_vol' | 'cap' | 'bucket_hat';

export interface CrowdPersonSeed {
  x: number;
  z: number;
  yaw: number;
  scaleY: number;
  scaleXZ: number;
  phase: number;
  swaySpeed: number;
  poseMode: CrowdPoseMode;
  isRightArm: boolean;
  armPhase: number;
  headwear: CrowdHeadwear;
  topColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  shoeColor: number;
}

const STREETWEAR_TOPS = [
  0x14171d, // Jet black
  0x242832, // Charcoal
  0x2d3528, // Dark olive
  0x182336, // Midnight navy
  0x282b30, // Washed slate
  0x1e1824, // Deep plum-black
  0x2b241f, // Espresso dark
  0x1b2926, // Forest charcoal
];

const STREETWEAR_PANTS = [
  0x111318, // Black cargo
  0x212c3c, // Washed denim
  0x1c2029, // Dark charcoal jeans
  0x282d24, // Olive cargo
  0x161f2e, // Dark indigo denim
  0x292d34, // Slate washed
];

const SKIN_TONES = [
  0xe8be9e, // Fair warm
  0xd6a17c, // Light-medium olive
  0xc0855c, // Golden tan
  0x9d6442, // Medium brown
  0x78482e, // Deep chestnut
  0x573320, // Rich dark
];

const HAIR_AND_CAP_COLORS = [
  0x141110, // Jet black
  0x2b1e16, // Dark brown
  0x463121, // Chestnut
  0x1d232c, // Charcoal cap
  0x2a3126, // Olive bucket/cap
  0x182233, // Navy cap
];

const SHOE_COLORS = [
  0x181b22, // Black sneaker
  0x2c303a, // Charcoal sneaker
  0xd8dde6, // Crisp white street sneaker
  0x423d37, // Stone sneaker
];

export function getCrowdDims(variant: CrowdBlockType): { w: number; h: number; d: number } {
  if (variant === 'crowd_small') return { w: 1.6, h: 1.9, d: 1.6 };
  if (variant === 'crowd_row') return { w: 3.6, h: 1.9, d: 1.4 };
  return { w: 4.6, h: 1.9, d: 4.6 };
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function buildPersonSeed(
  x: number,
  z: number,
  seedBase: number,
  forcePhoneOrRaise = false
): CrowdPersonSeed {
  const r1 = seededRand(seedBase + 1);
  const r2 = seededRand(seedBase + 2);
  const r3 = seededRand(seedBase + 3);
  const r4 = seededRand(seedBase + 4);
  const r5 = seededRand(seedBase + 5);
  const r6 = seededRand(seedBase + 6);
  const r7 = seededRand(seedBase + 7);

  // Height randomized cleanly across 1.60m - 1.92m (canonical figure = 1.76m)
  const heightMeters = 1.6 + r4 * 0.32;
  const scaleY = heightMeters / 1.76;

  let poseMode: CrowdPoseMode = 'nod';
  if (forcePhoneOrRaise) {
    poseMode = r5 > 0.5 ? 'phone' : 'raise_one';
  } else if (r5 > 0.83) {
    poseMode = 'phone';
  } else if (r5 > 0.67) {
    poseMode = 'raise_both';
  } else if (r5 > 0.5) {
    poseMode = 'raise_one';
  }

  let headwear: CrowdHeadwear = 'hair_short';
  if (r6 > 0.78) headwear = 'cap';
  else if (r6 > 0.63) headwear = 'bucket_hat';
  else if (r6 > 0.34) headwear = 'hair_vol';

  return {
    x,
    z,
    yaw: (r3 - 0.5) * 0.44,
    scaleY,
    scaleXZ: 0.88 + r1 * 0.22,
    phase: r2 * Math.PI * 2,
    swaySpeed: 1.45 + r3 * 0.95,
    poseMode,
    isRightArm: r7 > 0.45,
    armPhase: r3 * Math.PI * 2,
    headwear,
    topColor: STREETWEAR_TOPS[Math.floor(r5 * STREETWEAR_TOPS.length) % STREETWEAR_TOPS.length],
    pantsColor: STREETWEAR_PANTS[Math.floor(r6 * STREETWEAR_PANTS.length) % STREETWEAR_PANTS.length],
    skinColor: SKIN_TONES[Math.floor(r7 * SKIN_TONES.length) % SKIN_TONES.length],
    hairColor:
      HAIR_AND_CAP_COLORS[Math.floor(r2 * HAIR_AND_CAP_COLORS.length) % HAIR_AND_CAP_COLORS.length],
    shoeColor: SHOE_COLORS[Math.floor(r1 * SHOE_COLORS.length) % SHOE_COLORS.length],
  };
}

export function generateCrowdSeeds(
  variant: CrowdBlockType,
  data: VoxelBlock
): CrowdPersonSeed[] {
  const seeds: CrowdPersonSeed[] = [];
  const baseSeed = Math.round(data.gx * 31 + data.gz * 17) + 101;

  if (variant === 'crowd_small') {
    const offsets: Array<[number, number]> = [
      [0, 0],
      [-0.52, -0.35],
      [0.48, -0.38],
      [-0.58, 0.34],
      [0.54, 0.32],
      [-0.08, -0.62],
      [0.12, 0.62],
    ];
    for (let i = 0; i < offsets.length; i++) {
      const r1 = seededRand(baseSeed + i * 19 + 11);
      const r2 = seededRand(baseSeed + i * 19 + 12);
      seeds.push(
        buildPersonSeed(
          offsets[i][0] + (r1 - 0.5) * 0.16,
          offsets[i][1] + (r2 - 0.5) * 0.16,
          baseSeed + i * 19
        )
      );
    }
    return seeds;
  }

  if (variant === 'crowd_row') {
    const cols = 7;
    const width = 3.35;
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < cols; col++) {
        const i = row * cols + col;
        const r1 = seededRand(baseSeed + i * 23 + 11);
        const r2 = seededRand(baseSeed + i * 23 + 12);
        const baseX = -width / 2 + (col / (cols - 1)) * width + (row === 1 ? 0.22 : 0);
        const baseZ = row === 0 ? -0.3 : 0.34;
        seeds.push(
          buildPersonSeed(
            Math.max(-1.72, Math.min(1.72, baseX + (r1 - 0.5) * 0.14)),
            baseZ + (r2 - 0.5) * 0.12,
            baseSeed + i * 23
          )
        );
      }
    }
    return seeds;
  }

  // 'crowd_large': 32 concertgoers across 4.4m x 4.4m
  const cols = 6;
  const rows = 5;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const i = row * cols + col;
      const r1 = seededRand(baseSeed + i * 29 + 11);
      const r2 = seededRand(baseSeed + i * 29 + 12);
      const bx = -2.0 + (col / (cols - 1)) * 4.0 + (row % 2 === 1 ? 0.24 : -0.1);
      const bz = -1.9 + (row / (rows - 1)) * 3.8;
      seeds.push(
        buildPersonSeed(
          Math.max(-2.15, Math.min(2.15, bx + (r1 - 0.5) * 0.34)),
          Math.max(-2.15, Math.min(2.15, bz + (r2 - 0.5) * 0.34)),
          baseSeed + i * 29
        )
      );
    }
  }
  for (let extra = 0; extra < 2; extra++) {
    const r1 = seededRand(baseSeed + 500 + extra);
    const r2 = seededRand(baseSeed + 600 + extra);
    seeds.push(
      buildPersonSeed(
        (r1 - 0.5) * 2.4,
        (r2 - 0.5) * 2.4,
        baseSeed + 700 + extra * 31,
        true
      )
    );
  }
  return seeds;
}

// 2. Stylized Light-Reactive Concert Crowd Cluster (Rendered globally via CrowdInstancedSystem)
function buildCrowdCluster(data: VoxelBlock, variant: CrowdBlockType): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const dims = getCrowdDims(variant);
  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-dims.w / 2, 0, -dims.d / 2),
    new THREE.Vector3(dims.w / 2, dims.h, dims.d / 2)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachBoxHitbox(
    root,
    data.id,
    dims.w,
    dims.h,
    dims.d,
    dims.h / 2
  );

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: dims.w,
    boxH: dims.h,
    boxD: dims.d,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update() {
      // Rendered and animated globally in 4 draw calls by InstancedStageBatcher
    },
    dispose() {
      hitMat.dispose();
      wireMat.dispose();
    },
  };
}

const _fohMat4 = new THREE.Matrix4();
const _fohEuler = new THREE.Euler();
const _fohQuat = new THREE.Quaternion();
const _fohPos = new THREE.Vector3();
const _fohScale = new THREE.Vector3(1, 1, 1);

function pushFohGeo(
  list: THREE.BufferGeometry[],
  geo: THREE.BufferGeometry,
  px = 0,
  py = 0,
  pz = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1
) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  _fohEuler.set(rx, ry, rz);
  _fohQuat.setFromEuler(_fohEuler);
  _fohPos.set(px, py, pz);
  _fohScale.set(sx, sy, sz);
  _fohMat4.compose(_fohPos, _fohQuat, _fohScale);
  g.applyMatrix4(_fohMat4);
  for (const attr of Object.keys(g.attributes)) {
    if (attr !== 'position' && attr !== 'normal') {
      g.deleteAttribute(attr);
    }
  }
  geo.dispose();
  list.push(g);
}

// 3. FOH (Front of House) Control Tent / Riser (merged static meshes + shared materials, zero per-booth PointLight)
function buildFohBooth(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const bodyGeos: THREE.BufferGeometry[] = [];
  const deckGeos: THREE.BufferGeometry[] = [];
  const darkGeos: THREE.BufferGeometry[] = [];
  const railGeos: THREE.BufferGeometry[] = [];
  const trussGeos: THREE.BufferGeometry[] = [];
  const canopyGeos: THREE.BufferGeometry[] = [];

  // Elevated StageDex Riser Deck & Powder-Coat Console Surface
  pushFohGeo(deckGeos, new THREE.BoxGeometry(3.0, 0.12, 2.6), 0, 0.62, 0);
  pushFohGeo(railGeos, new THREE.BoxGeometry(3.04, 0.13, 0.045), 0, 0.62, 1.3);
  pushFohGeo(railGeos, new THREE.BoxGeometry(3.04, 0.13, 0.045), 0, 0.62, -1.3);
  pushFohGeo(bodyGeos, new THREE.BoxGeometry(2.14, 0.08, 0.58), 0, 1.43, -0.56, 0.12, 0, 0);
  // Under-desk 19" touring FOH rack units
  pushFohGeo(darkGeos, new THREE.BoxGeometry(2.3, 0.72, 0.68), 0, 1.04, -0.58);
  for (let r = 0; r < 4; r++) {
    pushFohGeo(railGeos, new THREE.BoxGeometry(0.72, 0.09, 0.02), -0.62, 0.82 + r * 0.12, -0.23);
    pushFohGeo(railGeos, new THREE.BoxGeometry(0.72, 0.09, 0.02), 0.62, 0.82 + r * 0.12, -0.23);
  }
  // Motorized console faders & encoder pots across console surface
  for (let f = -8; f <= 8; f++) {
    pushFohGeo(railGeos, new THREE.BoxGeometry(0.025, 0.025, 0.045), f * 0.1, 1.48, -0.44, 0.12, 0, 0);
  }

  // 6 Vertical Riser Legs
  for (const [lx, lz] of [
    [-1.4, -1.2],
    [0, -1.2],
    [1.4, -1.2],
    [-1.4, 1.2],
    [0, 1.2],
    [1.4, 1.2],
  ]) {
    pushFohGeo(railGeos, new THREE.CylinderGeometry(0.045, 0.045, 0.58, 8), lx, 0.29, lz);
  }

  // Rear Access Steps with safety edge trim
  for (let s = 0; s < 3; s++) {
    pushFohGeo(
      darkGeos,
      new THREE.BoxGeometry(0.95, 0.06, 0.26),
      0,
      0.16 + s * 0.17,
      1.32 - s * 0.14
    );
    pushFohGeo(
      railGeos,
      new THREE.BoxGeometry(0.96, 0.015, 0.03),
      0,
      0.19 + s * 0.17,
      1.44 - s * 0.14
    );
  }

  // Perimeter Brushed Safety Railings
  for (const sx of [-1.45, 1.45]) {
    pushFohGeo(railGeos, new THREE.BoxGeometry(0.03, 0.035, 2.48), sx, 1.54, 0);
    pushFohGeo(railGeos, new THREE.BoxGeometry(0.03, 0.035, 2.48), sx, 1.12, 0);
    for (const sz of [-1.2, 0, 1.2]) {
      pushFohGeo(railGeos, new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), sx, 1.12, sz);
    }
  }
  pushFohGeo(railGeos, new THREE.BoxGeometry(2.9, 0.035, 0.035), 0, 1.52, -1.24);

  // 4 Corner Aluminum Truss Posts
  for (const cx of [-1.38, 1.38]) {
    for (const cz of [-1.18, 1.18]) {
      for (const ox of [-0.07, 0.07]) {
        for (const oz of [-0.07, 0.07]) {
          pushFohGeo(
            trussGeos,
            new THREE.CylinderGeometry(0.026, 0.026, 1.98, 6),
            cx + ox,
            1.67,
            cz + oz
          );
        }
      }
      for (const cy of [1.0, 1.65, 2.3]) {
        pushFohGeo(trussGeos, new THREE.BoxGeometry(0.18, 0.02, 0.18), cx, cy, cz);
      }
    }
  }

  // Fascia Beams & Pitched Canopy Roof
  pushFohGeo(trussGeos, new THREE.BoxGeometry(2.96, 0.12, 0.12), 0, 2.66, -1.2);
  pushFohGeo(trussGeos, new THREE.BoxGeometry(2.96, 0.12, 0.12), 0, 2.66, 1.2);
  pushFohGeo(trussGeos, new THREE.BoxGeometry(0.12, 0.12, 2.56), -1.4, 2.66, 0);
  pushFohGeo(trussGeos, new THREE.BoxGeometry(0.12, 0.12, 2.56), 1.4, 2.66, 0);
  pushFohGeo(
    canopyGeos,
    new THREE.ConeGeometry(2.15, 0.34, 4),
    0,
    2.86,
    0,
    0,
    Math.PI / 4,
    0,
    1.06,
    1,
    0.94
  );

  // 3 Angled Operator Monitor Bezel Shells
  for (const sx of [-0.66, 0, 0.66]) {
    pushFohGeo(bodyGeos, new THREE.BoxGeometry(0.5, 0.28, 0.03), sx, 1.56, -0.78, -0.22, 0, 0);
  }

  const disposables: Array<{ dispose: () => void }> = [];
  const uiModes = ['ma_grandma3', 'chamsys_magicq', 'resolume_arena'] as const;
  const screenMats: THREE.MeshStandardMaterial[] = [];
  const xs = [-0.66, 0, 0.66];
  for (let i = 0; i < 3; i++) {
    const tex = createControlConsoleUiTexture(uiModes[i]);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.35,
      roughness: 0.16,
    });
    const scrGeo = new THREE.PlaneGeometry(0.45, 0.24);
    const scrMesh = new THREE.Mesh(scrGeo, mat);
    scrMesh.position.set(xs[i], 1.564, -0.761);
    scrMesh.rotation.x = -0.22;
    root.add(scrMesh);
    screenMats.push(mat);
    disposables.push(tex, mat, scrGeo);
  }

  const addMerged = (geos: THREE.BufferGeometry[], mat: THREE.Material, preserveUv = false) => {
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (merged) {
      if (!preserveUv && merged.attributes.uv) merged.deleteAttribute('uv');
      root.add(new THREE.Mesh(merged, mat));
      disposables.push(merged);
    }
  };

  addMerged(bodyGeos, SHARED_POWDER_COAT_MAT);
  addMerged(deckGeos, SHARED_STAGE_DECK_MAT);
  addMerged(darkGeos, SHARED_ANODIZED_BLACK_MAT);
  addMerged(railGeos, SHARED_BRUSHED_ALU_MAT);
  addMerged(trussGeos, SHARED_ALUMINUM_TRUSS_MAT);
  addMerged(canopyGeos, SHARED_CANOPY_DARK_MAT);

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-1.5, 0, -1.3),
    new THREE.Vector3(1.5, 3.03, 1.3)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachBoxHitbox(
    root,
    data.id,
    3.0,
    3.02,
    2.6,
    1.51
  );
  disposables.push(hitMat, wireMat);

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 3.0,
    boxH: 3.02,
    boxD: 2.6,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(_t, _d, consoleState) {
      const activeOutput =
        consoleState.masterPower &&
        !consoleState.momentaryBlackoutHold &&
        consoleState.masterDimmer > 0.01;
      const target = activeOutput ? 1.15 : 0.25;
      for (const m of screenMats) {
        m.emissiveIntensity = target;
      }
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

export function createCrowdBarrierInstance(data: VoxelBlock): VoxelBlockInstance {
  switch (data.type) {
    case 'mojo_barrier':
      return buildMojoBarrier(data);
    case 'crowd_small':
      return buildCrowdCluster(data, 'crowd_small');
    case 'crowd_row':
      return buildCrowdCluster(data, 'crowd_row');
    case 'crowd_large':
      return buildCrowdCluster(data, 'crowd_large');
    case 'foh_booth':
      return buildFohBooth(data);
    default:
      return buildMojoBarrier(data);
  }
}
