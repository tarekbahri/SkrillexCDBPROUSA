import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ConsoleState, VoxelBlock } from '../types/stage';
import {
  generateCrowdSeeds,
  type CrowdHeadwear,
  type CrowdPersonSeed,
  type CrowdPoseMode,
} from './crowdBuilders';
import {
  getBatchKeyForBlock,
  getOrBuildBatchedTemplate,
  isBatchedStaticBlockType,
} from './mergedTemplates';
import {
  SHARED_CROWD_CLOTH_MAT,
  SHARED_CROWD_HAIR_MAT,
  SHARED_CROWD_PANTS_MAT,
  SHARED_CROWD_PHONE_MAT,
  SHARED_CROWD_SHOE_MAT,
  SHARED_CROWD_SKIN_MAT,
  updateSharedCrowdRimLight,
} from './sharedMaterials';

interface StaticBatchEntry {
  key: string;
  meshes: THREE.InstancedMesh[];
  capacity: number;
}

interface WorldCrowdPerson {
  wx: number;
  wy: number;
  wz: number;
  worldYaw: number;
  cosYaw: number;
  sinYaw: number;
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

interface ArmInstanceMeta {
  personIndex: number;
  sideSign: number; // -1 left, +1 right
  kind: 'down' | 'up' | 'phone';
}

const _mat4 = new THREE.Matrix4();
const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3(1, 1, 1);
const _tmpColor = new THREE.Color();

function prepPart(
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
): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  _euler.set(rx, ry, rz);
  _quat.setFromEuler(_euler);
  _pos.set(px, py, pz);
  _scale.set(sx, sy, sz);
  _mat4.compose(_pos, _quat, _scale);
  g.applyMatrix4(_mat4);
  for (const attr of Object.keys(g.attributes)) {
    if (attr !== 'position' && attr !== 'normal') {
      g.deleteAttribute(attr);
    }
  }
  if (!g.attributes.normal) {
    g.computeVertexNormals();
  }
  geo.dispose();
  return g;
}

function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (parts.length === 1) return parts[0];
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!merged) {
    return new THREE.BoxGeometry(0.1, 0.1, 0.1);
  }
  merged.computeBoundingSphere();
  return merged;
}

function buildCrowdAnatomyGeometries() {
  // Canonical person height = 1.76m, grounded flush at y = 0, facing -Z (toward stage)
  // 1. Sneakers / Shoes (left & right with sole + toe box + ankle cuff)
  const shoesGeo = mergeParts([
    prepPart(new THREE.BoxGeometry(0.105, 0.068, 0.23), -0.095, 0.034, -0.035),
    prepPart(new THREE.BoxGeometry(0.105, 0.068, 0.23), 0.095, 0.034, -0.035),
    prepPart(new THREE.CylinderGeometry(0.052, 0.055, 0.07, 7), -0.095, 0.085, 0.02),
    prepPart(new THREE.CylinderGeometry(0.052, 0.055, 0.07, 7), 0.095, 0.085, 0.02),
  ]);

  // 2. Jeans / Cargo Pants (left & right legs + hip/pelvis block + cargo pocket relief)
  const pantsGeo = mergeParts([
    prepPart(new THREE.CylinderGeometry(0.078, 0.064, 0.78, 8), -0.092, 0.49, 0.01),
    prepPart(new THREE.CylinderGeometry(0.078, 0.064, 0.78, 8), 0.092, 0.49, 0.01),
    // Cargo knee pockets
    prepPart(new THREE.BoxGeometry(0.035, 0.16, 0.11), -0.162, 0.5, 0.01),
    prepPart(new THREE.BoxGeometry(0.035, 0.16, 0.11), 0.162, 0.5, 0.01),
    // Waist / pelvis
    prepPart(new THREE.CylinderGeometry(0.145, 0.155, 0.16, 9), 0, 0.89, 0.01, 0, 0, 0, 1.15, 1, 0.8),
  ]);

  // 3. Layered Hoodie / Streetwear Jacket Torso (hem + chest + shoulders + folded hood/collar)
  const torsoGeo = mergeParts([
    // Main hoodie / jacket body
    prepPart(new THREE.CylinderGeometry(0.175, 0.155, 0.5, 10), 0, 1.18, 0, 0, 0, 0, 1.16, 1, 0.78),
    // Ribbed bottom hem
    prepPart(new THREE.CylinderGeometry(0.16, 0.158, 0.06, 10), 0, 0.94, 0, 0, 0, 0, 1.14, 1, 0.78),
    // Broad shoulder yoke
    prepPart(new THREE.SphereGeometry(0.185, 9, 6), 0, 1.4, 0, 0, 0, 0, 1.22, 0.48, 0.72),
    // Layered collar / resting hood roll at back of neck
    prepPart(new THREE.TorusGeometry(0.095, 0.036, 6, 12), 0, 1.45, 0.025, Math.PI * 0.44, 0, 0),
  ]);

  // 4. Head + Neck + Subtle Jaw/Ear Contour
  const headGeo = mergeParts([
    prepPart(new THREE.CylinderGeometry(0.05, 0.058, 0.11, 8), 0, 1.5, 0),
    prepPart(new THREE.SphereGeometry(0.108, 10, 8), 0, 1.635, -0.005, 0, 0, 0, 0.92, 1.08, 0.98),
    // Chin / jaw taper facing -Z
    prepPart(new THREE.BoxGeometry(0.085, 0.075, 0.085), 0, 1.58, -0.045, 0.18, 0, 0),
  ]);

  // 5a. Short Textured Hair
  const hairShortGeo = mergeParts([
    prepPart(
      new THREE.SphereGeometry(0.113, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62),
      0,
      1.648,
      0.004,
      -0.18,
      0,
      0,
      0.95,
      1.05,
      1.02
    ),
  ]);

  // 5b. Voluminous Hair / Curly / Bun
  const hairVolGeo = mergeParts([
    prepPart(
      new THREE.SphereGeometry(0.125, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.7),
      0,
      1.655,
      0.012,
      -0.15,
      0,
      0,
      1.04,
      1.08,
      1.08
    ),
    prepPart(new THREE.SphereGeometry(0.052, 8, 6), 0, 1.74, 0.07),
  ]);

  // 5c. Baseball Cap (crown + curved visor facing -Z stage)
  const capGeo = mergeParts([
    prepPart(
      new THREE.SphereGeometry(0.115, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52),
      0,
      1.655,
      0,
      0,
      0,
      0,
      0.96,
      0.95,
      1.03
    ),
    prepPart(new THREE.BoxGeometry(0.16, 0.016, 0.125), 0, 1.662, -0.135, 0.12, 0, 0),
  ]);

  // 5d. Festival Bucket Hat (crown + sloped 360° brim)
  const bucketHatGeo = mergeParts([
    prepPart(new THREE.CylinderGeometry(0.1, 0.115, 0.095, 12), 0, 1.71, 0),
    prepPart(new THREE.CylinderGeometry(0.115, 0.178, 0.042, 14, 1, true), 0, 1.655, 0),
  ]);

  // 6. Articulated Arms (Pivoted at shoulder (0, 0, 0))
  // Relaxed downward arm with natural elbow bend
  const armDownGeo = mergeParts([
    prepPart(new THREE.CylinderGeometry(0.044, 0.038, 0.29, 7), 0, -0.145, 0),
    prepPart(new THREE.CylinderGeometry(0.036, 0.028, 0.27, 7), 0, -0.37, -0.055, 0.38, 0, 0),
  ]);

  // Raised cheering arm pointing upward with slight elbow bend
  const armUpGeo = mergeParts([
    prepPart(new THREE.CylinderGeometry(0.042, 0.038, 0.27, 7), 0, 0.13, -0.02, -0.15, 0, 0),
    prepPart(new THREE.CylinderGeometry(0.035, 0.028, 0.26, 7), 0, 0.36, -0.04, 0.14, 0, 0),
  ]);

  // Phone-recording arm raised forward & angled up holding smartphone
  const armPhoneGeo = mergeParts([
    prepPart(new THREE.CylinderGeometry(0.042, 0.036, 0.26, 7), 0, 0.07, -0.1, -0.82, 0, 0),
    prepPart(new THREE.CylinderGeometry(0.034, 0.026, 0.25, 7), 0, 0.25, -0.22, -0.28, 0, 0),
  ]);

  // Glowing Smartphone screen held at tip of phone-recording arm (screen faces +Z viewer/person)
  const phoneGeo = prepPart(new THREE.BoxGeometry(0.082, 0.145, 0.014), 0, 0.41, -0.255, -0.16, 0, 0);

  return {
    shoesGeo,
    pantsGeo,
    torsoGeo,
    headGeo,
    hairShortGeo,
    hairVolGeo,
    capGeo,
    bucketHatGeo,
    armDownGeo,
    armUpGeo,
    armPhoneGeo,
    phoneGeo,
  };
}

export interface InstancedStageBatcher {
  syncBlocks: (blocks: VoxelBlock[]) => void;
  updateCrowd: (
    wallNow: number,
    consoleState: ConsoleState,
    primaryColor: THREE.Color,
    secondaryColor: THREE.Color
  ) => void;
  dispose: () => void;
}

export function createInstancedStageBatcher(scene: THREE.Scene): InstancedStageBatcher {
  const staticGroup = new THREE.Group();
  staticGroup.name = 'instanced-static-stage-batches';
  scene.add(staticGroup);

  const crowdGroup = new THREE.Group();
  crowdGroup.name = 'instanced-crowd-system';
  scene.add(crowdGroup);

  const staticBatches = new Map<string, StaticBatchEntry>();
  const geos = buildCrowdAnatomyGeometries();

  let shoesInst: THREE.InstancedMesh | null = null;
  let pantsInst: THREE.InstancedMesh | null = null;
  let torsoInst: THREE.InstancedMesh | null = null;
  let headInst: THREE.InstancedMesh | null = null;

  let hairShortInst: THREE.InstancedMesh | null = null;
  let hairVolInst: THREE.InstancedMesh | null = null;
  let capInst: THREE.InstancedMesh | null = null;
  let bucketHatInst: THREE.InstancedMesh | null = null;

  let armDownInst: THREE.InstancedMesh | null = null;
  let armUpInst: THREE.InstancedMesh | null = null;
  let armPhoneInst: THREE.InstancedMesh | null = null;
  let phoneInst: THREE.InstancedMesh | null = null;

  let crowdPeople: WorldCrowdPerson[] = [];
  let hairShortIndices: number[] = [];
  let hairVolIndices: number[] = [];
  let capIndices: number[] = [];
  let bucketHatIndices: number[] = [];
  let armDownList: ArmInstanceMeta[] = [];
  let armUpList: ArmInstanceMeta[] = [];
  let armPhoneList: ArmInstanceMeta[] = [];

  let crowdSignature = '';

  const disposeStaticBatch = (entry: StaticBatchEntry) => {
    for (const m of entry.meshes) {
      staticGroup.remove(m);
      m.dispose();
    }
  };

  const disposeCrowdMeshes = () => {
    const allInst = [
      shoesInst,
      pantsInst,
      torsoInst,
      headInst,
      hairShortInst,
      hairVolInst,
      capInst,
      bucketHatInst,
      armDownInst,
      armUpInst,
      armPhoneInst,
      phoneInst,
    ];
    for (const inst of allInst) {
      if (inst) {
        crowdGroup.remove(inst);
        inst.dispose();
      }
    }
    shoesInst = null;
    pantsInst = null;
    torsoInst = null;
    headInst = null;
    hairShortInst = null;
    hairVolInst = null;
    capInst = null;
    bucketHatInst = null;
    armDownInst = null;
    armUpInst = null;
    armPhoneInst = null;
    phoneInst = null;
  };

  const syncStaticBlocks = (blocks: VoxelBlock[]) => {
    const grouped = new Map<string, VoxelBlock[]>();

    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (!isBatchedStaticBlockType(b.type)) continue;
      const key = getBatchKeyForBlock(b);
      if (!key) continue;
      let list = grouped.get(key);
      if (!list) {
        list = [];
        grouped.set(key, list);
      }
      list.push(b);
    }

    for (const [key, entry] of staticBatches.entries()) {
      if (!grouped.has(key)) {
        disposeStaticBatch(entry);
        staticBatches.delete(key);
      }
    }

    for (const [key, list] of grouped.entries()) {
      const tmpl = getOrBuildBatchedTemplate(list[0]);
      if (!tmpl || tmpl.layers.length === 0) continue;

      const count = list.length;
      let entry = staticBatches.get(key);

      if (
        !entry ||
        entry.capacity < count ||
        (entry.capacity > 12 && count <= Math.floor(entry.capacity * 0.35))
      ) {
        if (entry) disposeStaticBatch(entry);
        const cap = Math.max(count, 4);
        const meshes: THREE.InstancedMesh[] = [];
        for (let l = 0; l < tmpl.layers.length; l++) {
          const layer = tmpl.layers[l];
          const im = new THREE.InstancedMesh(layer.geometry, layer.material, cap);
          im.frustumCulled = false;
          im.castShadow = false;
          im.receiveShadow = false;
          staticGroup.add(im);
          meshes.push(im);
        }
        entry = { key, meshes, capacity: cap };
        staticBatches.set(key, entry);
      }

      _scale.set(1, 1, 1);
      for (let i = 0; i < count; i++) {
        const b = list[i];
        _pos.set(b.gx, b.gy, b.gz);
        _euler.set(b.rotX ?? 0, b.rotY, b.rotZ ?? 0, 'YXZ');
        _quat.setFromEuler(_euler);
        _mat4.compose(_pos, _quat, _scale);
        for (let l = 0; l < entry.meshes.length; l++) {
          entry.meshes[l].setMatrixAt(i, _mat4);
        }
      }

      for (let l = 0; l < entry.meshes.length; l++) {
        const im = entry.meshes[l];
        im.count = count;
        im.instanceMatrix.needsUpdate = true;
      }
    }
  };

  const makeInst = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    count: number
  ): THREE.InstancedMesh | null => {
    if (count <= 0) return null;
    const im = new THREE.InstancedMesh(geo, mat, count);
    im.frustumCulled = false;
    crowdGroup.add(im);
    return im;
  };

  const syncCrowdBlocks = (blocks: VoxelBlock[]) => {
    let sig = '';
    const crowdBlocks: VoxelBlock[] = [];
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (b.type === 'crowd_small' || b.type === 'crowd_row' || b.type === 'crowd_large') {
        crowdBlocks.push(b);
        sig += `${b.id}:${b.gx},${b.gy},${b.gz},${b.rotY};`;
      }
    }
    if (sig === crowdSignature) return;
    crowdSignature = sig;

    disposeCrowdMeshes();
    if (crowdBlocks.length === 0) {
      crowdPeople = [];
      hairShortIndices = [];
      hairVolIndices = [];
      capIndices = [];
      bucketHatIndices = [];
      armDownList = [];
      armUpList = [];
      armPhoneList = [];
      return;
    }

    const nextPeople: WorldCrowdPerson[] = [];
    const nextHairShort: number[] = [];
    const nextHairVol: number[] = [];
    const nextCap: number[] = [];
    const nextBucket: number[] = [];
    const nextArmDown: ArmInstanceMeta[] = [];
    const nextArmUp: ArmInstanceMeta[] = [];
    const nextArmPhone: ArmInstanceMeta[] = [];

    for (let bIdx = 0; bIdx < crowdBlocks.length; bIdx++) {
      const b = crowdBlocks[bIdx];
      const variant = b.type as 'crowd_small' | 'crowd_row' | 'crowd_large';
      const seeds: CrowdPersonSeed[] = generateCrowdSeeds(variant, b);
      const cosR = Math.cos(b.rotY);
      const sinR = Math.sin(b.rotY);

      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        const wx = b.gx + s.x * cosR + s.z * sinR;
        const wz = b.gz - s.x * sinR + s.z * cosR;
        const pIdx = nextPeople.length;
        const personYaw = b.rotY + s.yaw;
        const person: WorldCrowdPerson = {
          wx,
          wy: b.gy,
          wz,
          worldYaw: personYaw,
          cosYaw: Math.cos(personYaw),
          sinYaw: Math.sin(personYaw),
          scaleY: s.scaleY,
          scaleXZ: s.scaleXZ,
          phase: s.phase,
          swaySpeed: s.swaySpeed,
          poseMode: s.poseMode,
          isRightArm: s.isRightArm,
          armPhase: s.armPhase,
          headwear: s.headwear,
          topColor: s.topColor,
          pantsColor: s.pantsColor,
          skinColor: s.skinColor,
          hairColor: s.hairColor,
          shoeColor: s.shoeColor,
        };
        nextPeople.push(person);

        if (s.headwear === 'cap') nextCap.push(pIdx);
        else if (s.headwear === 'bucket_hat') nextBucket.push(pIdx);
        else if (s.headwear === 'hair_vol') nextHairVol.push(pIdx);
        else nextHairShort.push(pIdx);

        // Assign left (-1) and right (+1) arms cleanly
        if (s.poseMode === 'nod') {
          nextArmDown.push({ personIndex: pIdx, sideSign: -1, kind: 'down' });
          nextArmDown.push({ personIndex: pIdx, sideSign: 1, kind: 'down' });
        } else if (s.poseMode === 'raise_both') {
          nextArmUp.push({ personIndex: pIdx, sideSign: -1, kind: 'up' });
          nextArmUp.push({ personIndex: pIdx, sideSign: 1, kind: 'up' });
        } else if (s.poseMode === 'raise_one') {
          const upSide = s.isRightArm ? 1 : -1;
          nextArmUp.push({ personIndex: pIdx, sideSign: upSide, kind: 'up' });
          nextArmDown.push({ personIndex: pIdx, sideSign: -upSide, kind: 'down' });
        } else {
          // 'phone': one hand holds glowing smartphone recording stage, other hand relaxed
          const phoneSide = s.isRightArm ? 1 : -1;
          nextArmPhone.push({ personIndex: pIdx, sideSign: phoneSide, kind: 'phone' });
          nextArmDown.push({ personIndex: pIdx, sideSign: -phoneSide, kind: 'down' });
        }
      }
    }

    crowdPeople = nextPeople;
    hairShortIndices = nextHairShort;
    hairVolIndices = nextHairVol;
    capIndices = nextCap;
    bucketHatIndices = nextBucket;
    armDownList = nextArmDown;
    armUpList = nextArmUp;
    armPhoneList = nextArmPhone;

    const total = crowdPeople.length;
    shoesInst = makeInst(geos.shoesGeo, SHARED_CROWD_SHOE_MAT, total);
    pantsInst = makeInst(geos.pantsGeo, SHARED_CROWD_PANTS_MAT, total);
    torsoInst = makeInst(geos.torsoGeo, SHARED_CROWD_CLOTH_MAT, total);
    headInst = makeInst(geos.headGeo, SHARED_CROWD_SKIN_MAT, total);

    hairShortInst = makeInst(geos.hairShortGeo, SHARED_CROWD_HAIR_MAT, hairShortIndices.length);
    hairVolInst = makeInst(geos.hairVolGeo, SHARED_CROWD_HAIR_MAT, hairVolIndices.length);
    capInst = makeInst(geos.capGeo, SHARED_CROWD_HAIR_MAT, capIndices.length);
    bucketHatInst = makeInst(geos.bucketHatGeo, SHARED_CROWD_HAIR_MAT, bucketHatIndices.length);

    armDownInst = makeInst(geos.armDownGeo, SHARED_CROWD_CLOTH_MAT, armDownList.length);
    armUpInst = makeInst(geos.armUpGeo, SHARED_CROWD_CLOTH_MAT, armUpList.length);
    armPhoneInst = makeInst(geos.armPhoneGeo, SHARED_CROWD_CLOTH_MAT, armPhoneList.length);
    phoneInst = makeInst(geos.phoneGeo, SHARED_CROWD_PHONE_MAT, armPhoneList.length);

    // Apply per-instance streetwear, denim, sneaker, skin, headwear tints & static grounded shoes/pants base matrices
    for (let i = 0; i < total; i++) {
      const p = crowdPeople[i];
      shoesInst?.setColorAt(i, _tmpColor.setHex(p.shoeColor));
      pantsInst?.setColorAt(i, _tmpColor.setHex(p.pantsColor));
      torsoInst?.setColorAt(i, _tmpColor.setHex(p.topColor));
      headInst?.setColorAt(i, _tmpColor.setHex(p.skinColor));

      if (shoesInst) {
        _pos.set(p.wx, p.wy, p.wz);
        _euler.set(0, p.worldYaw, 0);
        _quat.setFromEuler(_euler);
        _scale.set(p.scaleXZ, p.scaleY, p.scaleXZ);
        _mat4.compose(_pos, _quat, _scale);
        shoesInst.setMatrixAt(i, _mat4);
      }
    }
    if (shoesInst) shoesInst.instanceMatrix.needsUpdate = true;
    if (shoesInst?.instanceColor) shoesInst.instanceColor.needsUpdate = true;
    if (pantsInst?.instanceColor) pantsInst.instanceColor.needsUpdate = true;
    if (torsoInst?.instanceColor) torsoInst.instanceColor.needsUpdate = true;
    if (headInst?.instanceColor) headInst.instanceColor.needsUpdate = true;

    const applyHeadColor = (inst: THREE.InstancedMesh | null, indices: number[]) => {
      if (!inst) return;
      for (let k = 0; k < indices.length; k++) {
        inst.setColorAt(k, _tmpColor.setHex(crowdPeople[indices[k]].hairColor));
      }
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    };
    applyHeadColor(hairShortInst, hairShortIndices);
    applyHeadColor(hairVolInst, hairVolIndices);
    applyHeadColor(capInst, capIndices);
    applyHeadColor(bucketHatInst, bucketHatIndices);

    const applyArmColor = (inst: THREE.InstancedMesh | null, list: ArmInstanceMeta[]) => {
      if (!inst) return;
      for (let k = 0; k < list.length; k++) {
        inst.setColorAt(k, _tmpColor.setHex(crowdPeople[list[k].personIndex].topColor));
      }
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    };
    applyArmColor(armDownInst, armDownList);
    applyArmColor(armUpInst, armUpList);
    applyArmColor(armPhoneInst, armPhoneList);

    crowdNeedsInitialPose = true;
    lastCrowdAnimWall = -1;
    if (swayZBuf.length < total) {
      swayZBuf = new Float32Array(total);
      bobYBuf = new Float32Array(total);
      bassNodBuf = new Float32Array(total);
    }
  };

  let crowdNeedsInitialPose = true;
  let lastCrowdAnimWall = -1;
  let swayZBuf = new Float32Array(0);
  let bobYBuf = new Float32Array(0);
  let bassNodBuf = new Float32Array(0);

  return {
    syncBlocks(blocks: VoxelBlock[]) {
      syncStaticBlocks(blocks);
      syncCrowdBlocks(blocks);
    },
    updateCrowd(
      wallNow: number,
      consoleState: ConsoleState,
      primaryColor: THREE.Color,
      secondaryColor: THREE.Color
    ) {
      const total = crowdPeople.length;
      if (total === 0 || !torsoInst || !headInst || !pantsInst || !shoesInst) return;

      updateSharedCrowdRimLight(consoleState, primaryColor, secondaryColor, wallNow);

      // Throttle crowd skeleton updates cleanly (~30Hz when large crowd, ~12Hz when power OFF after initial pose)
      const isDarkIdle = !consoleState.masterPower || consoleState.momentaryBlackoutHold;
      const minStep = isDarkIdle ? 0.08 : total > 60 ? 0.033 : 0;
      if (!crowdNeedsInitialPose && minStep > 0 && wallNow - lastCrowdAnimWall < minStep) {
        return;
      }
      crowdNeedsInitialPose = false;
      lastCrowdAnimWall = wallNow;

      // Base body transforms (compute per-person sway/bob/nod once into scratch buffers)
      for (let i = 0; i < total; i++) {
        const p = crowdPeople[i];
        const swayZ = Math.sin(wallNow * p.swaySpeed + p.phase) * 0.042;
        const bobY = Math.abs(Math.sin(wallNow * p.swaySpeed * 1.35 + p.phase)) * 0.026;
        const bassNod = Math.sin(wallNow * p.swaySpeed * 2.1 + p.phase) * 0.045;
        swayZBuf[i] = swayZ;
        bobYBuf[i] = bobY;
        bassNodBuf[i] = bassNod;

        // Legs stay planted while upper torso/head groove
        _pos.set(p.wx, p.wy, p.wz);
        _euler.set(0, p.worldYaw, swayZ * 0.25);
        _quat.setFromEuler(_euler);
        _scale.set(p.scaleXZ, p.scaleY, p.scaleXZ);
        _mat4.compose(_pos, _quat, _scale);
        pantsInst.setMatrixAt(i, _mat4);

        _pos.set(p.wx, p.wy + bobY * 0.7, p.wz);
        _euler.set(0.03 * Math.cos(wallNow * 1.15 + p.phase) + bassNod * 0.35, p.worldYaw, swayZ);
        _quat.setFromEuler(_euler);
        _mat4.compose(_pos, _quat, _scale);
        torsoInst.setMatrixAt(i, _mat4);

        // Head nods subtly to the beat
        _euler.set(bassNod, p.worldYaw, swayZ * 0.9);
        _quat.setFromEuler(_euler);
        _mat4.compose(_pos, _quat, _scale);
        headInst.setMatrixAt(i, _mat4);
      }

      const updateHeadwear = (inst: THREE.InstancedMesh | null, indices: number[]) => {
        if (!inst) return;
        for (let k = 0; k < indices.length; k++) {
          const pIdx = indices[k];
          const p = crowdPeople[pIdx];
          _pos.set(p.wx, p.wy + bobYBuf[pIdx] * 0.7, p.wz);
          _euler.set(bassNodBuf[pIdx], p.worldYaw, swayZBuf[pIdx] * 0.9);
          _quat.setFromEuler(_euler);
          _scale.set(p.scaleXZ, p.scaleY, p.scaleXZ);
          _mat4.compose(_pos, _quat, _scale);
          inst.setMatrixAt(k, _mat4);
        }
        inst.instanceMatrix.needsUpdate = true;
      };
      updateHeadwear(hairShortInst, hairShortIndices);
      updateHeadwear(hairVolInst, hairVolIndices);
      updateHeadwear(capInst, capIndices);
      updateHeadwear(bucketHatInst, bucketHatIndices);

      const updateArms = (
        inst: THREE.InstancedMesh | null,
        list: ArmInstanceMeta[],
        syncPhones = false
      ) => {
        if (!inst) return;
        for (let k = 0; k < list.length; k++) {
          const meta = list[k];
          const pIdx = meta.personIndex;
          const p = crowdPeople[pIdx];
          const swayZ = swayZBuf[pIdx];
          const bobY = bobYBuf[pIdx];

          const localSideX = meta.sideSign * 0.215 * p.scaleXZ;
          const localSideZ = -0.01;
          const armWx = p.wx + localSideX * p.cosYaw + localSideZ * p.sinYaw;
          const armWz = p.wz - localSideX * p.sinYaw + localSideZ * p.cosYaw;

          if (meta.kind === 'up') {
            const pump = Math.sin(wallNow * (p.swaySpeed * 1.65) + p.armPhase);
            _pos.set(armWx, p.wy + 1.37 * p.scaleY + bobY + pump * 0.045, armWz);
            _euler.set(
              -0.18 + pump * 0.14,
              p.worldYaw,
              -meta.sideSign * 0.14 + swayZ * 1.3
            );
          } else if (meta.kind === 'phone') {
            _pos.set(armWx, p.wy + 1.35 * p.scaleY + bobY * 0.5, armWz);
            _euler.set(
              -0.06 + Math.sin(wallNow * 0.9 + p.phase) * 0.03,
              p.worldYaw - meta.sideSign * 0.18,
              -meta.sideSign * 0.05 + swayZ * 0.4
            );
          } else {
            _pos.set(armWx, p.wy + 1.37 * p.scaleY + bobY * 0.7, armWz);
            _euler.set(
              Math.sin(wallNow * p.swaySpeed + p.armPhase) * 0.1,
              p.worldYaw,
              -meta.sideSign * 0.09 + swayZ
            );
          }
          _quat.setFromEuler(_euler);
          _scale.set(p.scaleXZ, p.scaleY, p.scaleXZ);
          _mat4.compose(_pos, _quat, _scale);
          inst.setMatrixAt(k, _mat4);
          if (syncPhones && phoneInst) {
            phoneInst.setMatrixAt(k, _mat4);
          }
        }
        inst.instanceMatrix.needsUpdate = true;
        if (syncPhones && phoneInst) {
          phoneInst.instanceMatrix.needsUpdate = true;
        }
      };

      updateArms(armDownInst, armDownList);
      updateArms(armUpInst, armUpList);
      updateArms(armPhoneInst, armPhoneList, true);

      pantsInst.instanceMatrix.needsUpdate = true;
      torsoInst.instanceMatrix.needsUpdate = true;
      headInst.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      for (const entry of staticBatches.values()) {
        disposeStaticBatch(entry);
      }
      staticBatches.clear();
      disposeCrowdMeshes();
      for (const g of Object.values(geos)) {
        g.dispose();
      }
      scene.remove(staticGroup);
      scene.remove(crowdGroup);
    },
  };
}
