import * as THREE from 'three';
import type { ExpandedScenicId, VoxelBlock } from '../types/stage';
import type { VoxelBlockInstance } from './fixtureBuilders';
import {
  SHARED_ALUMINUM_TRUSS_MAT,
  SHARED_BODY_MAT,
  SHARED_DARK_MAT,
  SHARED_STEEL_MAT,
  SHARED_UNIT_BOX_GEO,
  SHARED_UNIT_WIRE_GEO,
} from './sharedMaterials';

// Distinct realistic PBR scenic finishes (stone, wood, bronze, marble, lacquer, foliage, obsidian, gold)
const MAT_BRONZE = new THREE.MeshStandardMaterial({
  color: 0x9a7138,
  roughness: 0.34,
  metalness: 0.84,
});
const MAT_AGED_GOLD = new THREE.MeshStandardMaterial({
  color: 0xd4a44a,
  roughness: 0.28,
  metalness: 0.88,
});
const MAT_LIMESTONE = new THREE.MeshStandardMaterial({
  color: 0x9b9282,
  roughness: 0.88,
  metalness: 0.04,
});
const MAT_DARK_STONE = new THREE.MeshStandardMaterial({
  color: 0x3b3e46,
  roughness: 0.86,
  metalness: 0.08,
});
const MAT_MARBLE = new THREE.MeshStandardMaterial({
  color: 0xe2dfd7,
  roughness: 0.38,
  metalness: 0.05,
});
const MAT_VERMILION = new THREE.MeshStandardMaterial({
  color: 0xb91c1c,
  roughness: 0.42,
  metalness: 0.12,
});
const MAT_BARK = new THREE.MeshStandardMaterial({
  color: 0x4b3828,
  roughness: 0.92,
  metalness: 0.02,
});
const MAT_PALM_TRUNK = new THREE.MeshStandardMaterial({
  color: 0x6b533b,
  roughness: 0.9,
  metalness: 0.02,
});
const MAT_FOLIAGE = new THREE.MeshStandardMaterial({
  color: 0x245d36,
  roughness: 0.72,
  metalness: 0.04,
  side: THREE.DoubleSide,
});
const MAT_FOLIAGE_LIGHT = new THREE.MeshStandardMaterial({
  color: 0x3a8248,
  roughness: 0.68,
  metalness: 0.04,
  side: THREE.DoubleSide,
});
const MAT_BASALT = new THREE.MeshStandardMaterial({
  color: 0x1b1e24,
  roughness: 0.84,
  metalness: 0.14,
});
const MAT_PEARL_PETAL = new THREE.MeshStandardMaterial({
  color: 0xf1ece6,
  roughness: 0.36,
  metalness: 0.12,
  side: THREE.DoubleSide,
});
const MAT_COPPER = new THREE.MeshStandardMaterial({
  color: 0xb8653b,
  roughness: 0.32,
  metalness: 0.86,
});
const MAT_OWL_PLUMAGE = new THREE.MeshStandardMaterial({
  color: 0x5c5145,
  roughness: 0.72,
  metalness: 0.24,
});
const MAT_MIRROR_DARK = new THREE.MeshStandardMaterial({
  color: 0x050811,
  roughness: 0.06,
  metalness: 0.96,
});

const _tmpCol = new THREE.Color();

export function getExpandedScenicDims(type: ExpandedScenicId): { w: number; h: number; d: number } {
  switch (type) {
    case 'scenic_lotus_bloom':
      return { w: 4.8, h: 3.6, d: 4.8 };
    case 'scenic_phoenix_wings':
      return { w: 7.4, h: 4.8, d: 1.6 };
    case 'scenic_clockwork_rose':
      return { w: 4.6, h: 4.9, d: 1.3 };
    case 'scenic_crystal_cluster':
      return { w: 3.4, h: 4.5, d: 3.0 };
    case 'scenic_mayan_pyramid':
      return { w: 5.4, h: 4.2, d: 5.0 };
    case 'scenic_torii_gate':
      return { w: 6.2, h: 5.2, d: 1.8 };
    case 'scenic_gothic_rose_arch':
      return { w: 5.6, h: 6.0, d: 1.5 };
    case 'scenic_desert_palm':
      return { w: 4.0, h: 5.8, d: 4.0 };
    case 'scenic_volcanic_pillar':
      return { w: 2.3, h: 5.2, d: 2.3 };
    case 'scenic_roman_column':
      return { w: 1.5, h: 5.2, d: 1.5 };
    case 'scenic_owl_totem':
      return { w: 3.6, h: 5.0, d: 2.4 };
    case 'scenic_kinetic_fan':
      return { w: 5.4, h: 3.4, d: 1.1 };
    case 'scenic_water_fountain':
      return { w: 4.2, h: 4.4, d: 4.2 };
    case 'scenic_infinity_mirror':
      return { w: 4.2, h: 4.4, d: 1.2 };
    case 'scenic_tree_of_life':
      return { w: 5.8, h: 5.8, d: 4.8 };
  }
}

function addMesh(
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

function makeEmissiveMat(
  baseHex: number,
  disposables: Array<{ dispose: () => void }>,
  roughness = 0.22,
  metalness = 0.15,
  doubleSide = false,
  transparent = false,
  opacity = 1
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: baseHex,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness,
    metalness,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    transparent,
    opacity,
  });
  disposables.push(m);
  return m;
}

function createPetalGeometry(width: number, height: number, curveDepth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(width * 0.68, height * 0.24, width * 0.56, height * 0.72, 0, height);
  shape.bezierCurveTo(-width * 0.56, height * 0.72, -width * 0.68, height * 0.24, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Cup the petal inward along Z using Y height
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, y / height));
    const cup = (x * x) * 0.18 + Math.sin(t * Math.PI) * curveDepth;
    pos.setZ(i, z - cup);
  }
  geo.computeVertexNormals();
  return geo;
}

function createGearGeometry(outerR: number, innerR: number, teeth: number, thickness: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const toothDepth = (outerR - innerR) * 0.36;
  const rootR = outerR - toothDepth;
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.2;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.66;
    const a4 = a0 + step * 0.78;
    const pts: Array<[number, number]> = [
      [Math.cos(a0) * rootR, Math.sin(a0) * rootR],
      [Math.cos(a1) * rootR, Math.sin(a1) * rootR],
      [Math.cos(a2) * outerR, Math.sin(a2) * outerR],
      [Math.cos(a3) * outerR, Math.sin(a3) * outerR],
      [Math.cos(a4) * rootR, Math.sin(a4) * rootR],
    ];
    for (let p = 0; p < pts.length; p++) {
      if (i === 0 && p === 0) shape.moveTo(pts[p][0], pts[p][1]);
      else shape.lineTo(pts[p][0], pts[p][1]);
    }
  }
  shape.closePath();
  if (innerR > 0.08) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 10,
  });
  geo.translate(0, 0, -thickness / 2);
  return geo;
}

export function buildExpandedScenicInstance(
  type: ExpandedScenicId,
  data: VoxelBlock
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];
  const dims = getExpandedScenicDims(type);
  let onUpdate: VoxelBlockInstance['update'] = () => {};

  switch (type) {
    // 1. Giant Kinetic Lotus Bloom (3-tier articulated petals + glowing stamen core + pond plinth)
    case 'scenic_lotus_bloom': {
      addMesh(root, new THREE.CylinderGeometry(2.1, 2.35, 0.34, 16), MAT_DARK_STONE, disposables, 0, 0.17, 0);
      addMesh(root, new THREE.TorusGeometry(2.05, 0.075, 8, 28), MAT_AGED_GOLD, disposables, 0, 0.34, 0, Math.PI / 2, 0, 0);
      const waterMat = makeEmissiveMat(0x0c2438, disposables, 0.1, 0.55);
      addMesh(root, new THREE.CylinderGeometry(1.96, 1.96, 0.04, 24), waterMat, disposables, 0, 0.35, 0);

      const coreMat = makeEmissiveMat(0xfff4d6, disposables, 0.15, 0.1);
      addMesh(root, new THREE.CylinderGeometry(0.56, 0.72, 0.42, 14), MAT_AGED_GOLD, disposables, 0, 0.56, 0);
      const orb = addMesh(root, new THREE.SphereGeometry(0.42, 18, 14), coreMat, disposables, 0, 1.05, 0);

      const veinMat = makeEmissiveMat(0xf8fafc, disposables, 0.25, 0.2);
      const outerPivots: THREE.Group[] = [];
      const midPivots: THREE.Group[] = [];
      const innerPivots: THREE.Group[] = [];

      const outerGeo = createPetalGeometry(1.1, 2.35, 0.22);
      const midGeo = createPetalGeometry(0.86, 1.95, 0.18);
      const innerGeo = createPetalGeometry(0.62, 1.48, 0.15);
      disposables.push(outerGeo, midGeo, innerGeo);

      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const wrap = new THREE.Group();
        wrap.rotation.y = a;
        root.add(wrap);
        const piv = new THREE.Group();
        piv.position.set(0, 0.42, 0.85);
        piv.rotation.x = 0.92;
        wrap.add(piv);
        const m = new THREE.Mesh(outerGeo, MAT_PEARL_PETAL);
        piv.add(m);
        addMesh(piv, new THREE.BoxGeometry(0.055, 1.85, 0.04), veinMat, disposables, 0, 0.98, 0.04);
        outerPivots.push(piv);
      }
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) / 8) * Math.PI * 2;
        const wrap = new THREE.Group();
        wrap.rotation.y = a;
        root.add(wrap);
        const piv = new THREE.Group();
        piv.position.set(0, 0.56, 0.62);
        piv.rotation.x = 0.58;
        wrap.add(piv);
        piv.add(new THREE.Mesh(midGeo, MAT_PEARL_PETAL));
        addMesh(piv, new THREE.BoxGeometry(0.045, 1.45, 0.04), MAT_AGED_GOLD, disposables, 0, 0.78, 0.04);
        midPivots.push(piv);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const wrap = new THREE.Group();
        wrap.rotation.y = a;
        root.add(wrap);
        const piv = new THREE.Group();
        piv.position.set(0, 0.7, 0.42);
        piv.rotation.x = 0.28;
        wrap.add(piv);
        piv.add(new THREE.Mesh(innerGeo, MAT_PEARL_PETAL));
        innerPivots.push(piv);
      }

      // Golden stamen filaments circling the heart
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        addMesh(root, new THREE.CylinderGeometry(0.015, 0.018, 0.65, 6), MAT_AGED_GOLD, disposables, Math.cos(a) * 0.52, 0.96, Math.sin(a) * 0.52, Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28);
        addMesh(root, new THREE.SphereGeometry(0.045, 8, 6), veinMat, disposables, Math.cos(a) * 0.62, 1.28, Math.sin(a) * 0.62);
      }

      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        const breath = on ? 0.14 * Math.sin(time * 1.4) + audio.bass * 0.2 : 0;
        for (const p of outerPivots) p.rotation.x = 0.88 + breath;
        for (const p of midPivots) p.rotation.x = 0.52 + breath * 0.85;
        for (const p of innerPivots) p.rotation.x = 0.24 + breath * 0.6;
        orb.position.y = 1.05 + (on ? Math.sin(time * 2.2) * 0.08 + audio.beatPulse * 0.1 : 0);
        coreMat.emissive.copy(secondary);
        coreMat.emissiveIntensity = on ? (1.4 + audio.bass * 1.6) * dim : 0;
        veinMat.emissive.copy(primary);
        veinMat.emissiveIntensity = on ? (1.1 + audio.mid * 1.2) * dim : 0;
        waterMat.emissive.copy(primary);
        waterMat.emissiveIntensity = on ? 0.38 * dim : 0;
      };
      break;
    }

    // 2. Mechanical Phoenix Wings Backdrop (layered bronze/gold swept feathers + radiant crest)
    case 'scenic_phoenix_wings': {
      // Sculpted armored pedestal base & central breastplate core
      addMesh(root, new THREE.BoxGeometry(2.1, 0.42, 1.35), MAT_DARK_STONE, disposables, 0, 0.21, 0);
      addMesh(root, new THREE.CylinderGeometry(0.45, 0.72, 1.9, 8), MAT_BRONZE, disposables, 0, 1.32, 0);
      addMesh(root, new THREE.OctahedronGeometry(0.62, 1), MAT_AGED_GOLD, disposables, 0, 2.35, 0.08);
      const heartMat = makeEmissiveMat(0xffd7a0, disposables, 0.14, 0.2);
      const edgeMat = makeEmissiveMat(0xfff1d6, disposables, 0.18, 0.25);
      addMesh(root, new THREE.OctahedronGeometry(0.36, 0), heartMat, disposables, 0, 2.38, 0.46);
      // Halo crown rings behind center spine
      addMesh(root, new THREE.TorusGeometry(0.96, 0.048, 8, 24), MAT_AGED_GOLD, disposables, 0, 2.45, -0.18);
      addMesh(root, new THREE.TorusGeometry(1.32, 0.028, 7, 28), edgeMat, disposables, 0, 2.45, -0.22);

      // Left & Right articulated wing assemblies with 3 feather tiers
      const leftWing = new THREE.Group();
      leftWing.position.set(-0.42, 2.18, -0.05);
      const rightWing = new THREE.Group();
      rightWing.position.set(0.42, 2.18, -0.05);
      root.add(leftWing, rightWing);

      const featherGeo = new THREE.BoxGeometry(0.24, 1.0, 0.065);
      disposables.push(featherGeo);
      for (const side of [-1, 1]) {
        const wg = side < 0 ? leftWing : rightWing;
        // Main swept arm spar
        addMesh(wg, new THREE.BoxGeometry(1.85, 0.16, 0.18), MAT_BRONZE, disposables, side * 0.88, 0.55, 0, 0, 0, side * 0.56);
        // Primary long outer feathers (9 per wing)
        for (let i = 0; i < 9; i++) {
          const t = i / 8;
          const len = 1.65 + t * 1.65;
          const ang = side * (0.28 + t * 1.18);
          const fGroup = new THREE.Group();
          fGroup.position.set(side * (0.35 + t * 1.48), 0.12 + Math.sin(t * Math.PI * 0.7) * 0.88, -0.06 - t * 0.12);
          fGroup.rotation.z = -ang;
          wg.add(fGroup);
          const fMesh = new THREE.Mesh(featherGeo, i % 2 === 0 ? MAT_AGED_GOLD : MAT_BRONZE);
          fMesh.scale.set(0.95 + (1 - t) * 0.35, len, 1);
          fMesh.position.y = len * 0.48;
          fGroup.add(fMesh);
          // Glowing LED rib along each feather spine
          addMesh(fGroup, new THREE.BoxGeometry(0.05, len * 0.88, 0.085), edgeMat, disposables, 0, len * 0.5, 0.01);
        }
        // Secondary mid-tier copper plumes (6 per wing)
        for (let i = 0; i < 6; i++) {
          const t = i / 5;
          const len = 0.95 + t * 0.9;
          const ang = side * (0.55 + t * 1.25);
          const fMesh = new THREE.Mesh(featherGeo, MAT_COPPER);
          fMesh.scale.set(1.15, len, 1.1);
          fMesh.position.set(side * (0.38 + t * 1.2), -0.18 + t * 0.45, 0.12);
          fMesh.rotation.z = -ang;
          wg.add(fMesh);
        }
      }

      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        const flap = on ? Math.sin(time * 1.6) * 0.06 + audio.bass * 0.12 : 0;
        leftWing.rotation.z = -flap;
        rightWing.rotation.z = flap;
        leftWing.rotation.y = flap * 0.45;
        rightWing.rotation.y = -flap * 0.45;
        heartMat.emissive.copy(secondary);
        heartMat.emissiveIntensity = on ? (1.7 + audio.beatPulse * 1.5) * dim : 0;
        edgeMat.emissive.copy(primary);
        edgeMat.emissiveIntensity = on ? (1.2 + audio.high * 1.1) * dim : 0;
      };
      break;
    }

    // 3. Steampunk Clockwork Astrolabe Rose (counter-rotating bronze/gold gears + glowing bezel)
    case 'scenic_clockwork_rose': {
      // Heavy riveted steel A-frame cradle base
      addMesh(root, new THREE.BoxGeometry(3.1, 0.34, 1.15), MAT_DARK_STONE, disposables, 0, 0.17, 0);
      addMesh(root, new THREE.BoxGeometry(0.28, 2.3, 0.42), SHARED_DARK_MAT, disposables, -1.25, 1.35, 0, 0, 0, -0.22);
      addMesh(root, new THREE.BoxGeometry(0.28, 2.3, 0.42), SHARED_DARK_MAT, disposables, 1.25, 1.35, 0, 0, 0, 0.22);

      const cy = 2.65;
      // Outer stationary astrolabe ring with 12 Roman-clock gold indices
      addMesh(root, new THREE.TorusGeometry(2.05, 0.11, 10, 40), MAT_BRONZE, disposables, 0, cy, 0);
      const glowMat = makeEmissiveMat(0xffeed4, disposables, 0.16, 0.2);
      const accentMat = makeEmissiveMat(0xdbeafe, disposables, 0.16, 0.2);
      addMesh(root, new THREE.TorusGeometry(1.9, 0.032, 8, 40), glowMat, disposables, 0, cy, 0.1);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        addMesh(root, new THREE.BoxGeometry(0.08, 0.26, 0.14), MAT_AGED_GOLD, disposables, Math.cos(a) * 1.98, cy + Math.sin(a) * 1.98, 0.06, 0, 0, a - Math.PI / 2);
      }

      // 3 counter-rotating precision-cut spur gears
      const gearOuter = addMesh(root, createGearGeometry(1.76, 1.32, 24, 0.1), MAT_COPPER, disposables, 0, cy, -0.14);
      const gearMid = addMesh(root, createGearGeometry(1.22, 0.78, 18, 0.11), MAT_AGED_GOLD, disposables, 0, cy, 0.02);
      const gearInner = addMesh(root, createGearGeometry(0.72, 0.34, 12, 0.12), MAT_BRONZE, disposables, 0, cy, 0.16);
      // 4 satellite planetary gears inside the ring
      const satGears: THREE.Mesh[] = [];
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        const sg = addMesh(root, createGearGeometry(0.42, 0.16, 10, 0.09), MAT_AGED_GOLD, disposables, Math.cos(a) * 1.32, cy + Math.sin(a) * 1.32, 0.18);
        satGears.push(sg);
      }
      // Glowing astrolabe compass star core
      const coreStar = addMesh(root, new THREE.OctahedronGeometry(0.32, 0), accentMat, disposables, 0, cy, 0.22);

      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        const spd = on ? 0.35 + audio.bass * 0.4 : 0.04;
        gearOuter.rotation.z = time * spd * 0.55;
        gearMid.rotation.z = -time * spd * 0.95;
        gearInner.rotation.z = time * spd * 1.45;
        for (let i = 0; i < satGears.length; i++) {
          satGears[i].rotation.z = -time * spd * 1.8 * (i % 2 === 0 ? 1 : -1);
        }
        coreStar.rotation.y = time * 1.1;
        coreStar.rotation.z = time * 0.7;
        glowMat.emissive.copy(primary);
        glowMat.emissiveIntensity = on ? (1.25 + audio.mid * 1.1) * dim : 0;
        accentMat.emissive.copy(secondary);
        accentMat.emissiveIntensity = on ? (1.6 + audio.beatPulse * 1.4) * dim : 0;
      };
      break;
    }

    // 4. Giant Glowing Quartz Crystal Cluster (faceted 6-sided translucent spires on basalt mound)
    case 'scenic_crystal_cluster': {
      // Rugged terraced basalt rock base
      addMesh(root, new THREE.DodecahedronGeometry(1.42, 0), MAT_BASALT, disposables, 0, 0.42, 0, 0.2, 0.5, 0.1);
      addMesh(root, new THREE.CylinderGeometry(1.55, 1.72, 0.46, 9), MAT_DARK_STONE, disposables, 0, 0.23, 0);
      addMesh(root, new THREE.DodecahedronGeometry(0.75, 0), MAT_BASALT, disposables, -0.95, 0.4, 0.55, 0.5, 0.2, 0.3);
      addMesh(root, new THREE.DodecahedronGeometry(0.68, 0), MAT_BASALT, disposables, 0.92, 0.38, -0.45, 0.1, 0.9, 0.4);

      const crystalSpecs = [
        { x: 0, z: 0, r: 0.44, h: 3.6, rx: 0.04, rz: -0.05 },
        { x: -0.68, z: 0.28, r: 0.32, h: 2.75, rx: 0.18, rz: 0.28 },
        { x: 0.66, z: 0.22, r: 0.34, h: 2.9, rx: 0.14, rz: -0.26 },
        { x: -0.42, z: -0.62, r: 0.28, h: 2.4, rx: -0.28, rz: 0.16 },
        { x: 0.52, z: -0.58, r: 0.3, h: 2.55, rx: -0.24, rz: -0.22 },
        { x: 0.1, z: 0.78, r: 0.24, h: 1.85, rx: 0.36, rz: -0.06 },
        { x: -1.05, z: -0.18, r: 0.22, h: 1.65, rx: -0.08, rz: 0.48 },
        { x: 1.08, z: 0.05, r: 0.23, h: 1.75, rx: 0.08, rz: -0.46 },
        { x: -0.22, z: 0.55, r: 0.17, h: 1.32, rx: 0.42, rz: 0.24 },
      ];

      const crysMats: THREE.MeshStandardMaterial[] = [];
      for (let i = 0; i < crystalSpecs.length; i++) {
        const sp = crystalSpecs[i];
        const m = new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? 0xdbeafe : 0xf3e8ff,
          emissive: 0x000000,
          emissiveIntensity: 0,
          roughness: 0.12,
          metalness: 0.24,
          transparent: true,
          opacity: 0.88,
          flatShading: true,
        });
        disposables.push(m);
        crysMats.push(m);
        const grp = new THREE.Group();
        grp.position.set(sp.x, 0.38, sp.z);
        grp.rotation.set(sp.rx, i * 0.7, sp.rz);
        root.add(grp);
        // Hexagonal prism shaft + faceted pyramid tip
        const shaftH = sp.h * 0.76;
        const tipH = sp.h * 0.28;
        addMesh(grp, new THREE.CylinderGeometry(sp.r * 0.94, sp.r, shaftH, 6), m, disposables, 0, shaftH / 2, 0);
        addMesh(grp, new THREE.ConeGeometry(sp.r * 0.94, tipH, 6), m, disposables, 0, shaftH + tipH / 2, 0);
      }

      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        for (let i = 0; i < crysMats.length; i++) {
          const wave = 0.65 + 0.35 * Math.sin(time * 2.1 + i * 0.9);
          crysMats[i].emissive.copy(i % 2 === 0 ? primary : secondary);
          crysMats[i].emissiveIntensity = on ? (0.85 + audio.bass * 1.1 + audio.high * 0.5) * wave * dim : 0.04;
        }
      };
      break;
    }

    // 5. Mayan Stepped Temple Pyramid (carved tiers, twin grand staircases, braziers & glowing sun gate)
    case 'scenic_mayan_pyramid': {
      const tiers = [
        { w: 5.2, d: 4.8, h: 0.68, y: 0.34 },
        { w: 4.35, d: 4.0, h: 0.65, y: 1.0 },
        { w: 3.55, d: 3.25, h: 0.62, y: 1.63 },
        { w: 2.8, d: 2.55, h: 0.58, y: 2.23 },
        { w: 2.15, d: 1.95, h: 0.54, y: 2.79 },
      ];
      const glyphMat = makeEmissiveMat(0xfde68a, disposables, 0.25, 0.15);
      for (let i = 0; i < tiers.length; i++) {
        const t = tiers[i];
        addMesh(root, new THREE.BoxGeometry(t.w, t.h, t.d), i % 2 === 0 ? MAT_LIMESTONE : MAT_DARK_STONE, disposables, 0, t.y, 0);
        // Carved stone lip cornice + illuminated inlay band
        addMesh(root, new THREE.BoxGeometry(t.w + 0.09, 0.08, t.d + 0.09), MAT_LIMESTONE, disposables, 0, t.y + t.h / 2 - 0.04, 0);
        addMesh(root, new THREE.BoxGeometry(t.w + 0.03, 0.055, t.d + 0.03), glyphMat, disposables, 0, t.y, 0);
      }
      // Front grand stepped staircase + flanking balustrade walls
      const steps = 14;
      for (let s = 0; s < steps; s++) {
        const f = s / (steps - 1);
        addMesh(root, new THREE.BoxGeometry(1.18, 0.22, 0.28), MAT_LIMESTONE, disposables, 0, 0.11 + f * 2.85, 2.38 - f * 1.48);
      }
      for (const sx of [-0.68, 0.68]) {
        addMesh(root, new THREE.BoxGeometry(0.18, 0.34, 3.25), MAT_DARK_STONE, disposables, sx, 1.56, 1.64, 1.08, 0, 0);
        addMesh(root, new THREE.BoxGeometry(0.34, 0.42, 0.42), MAT_BRONZE, disposables, sx, 0.24, 2.46);
      }
      // Summit sanctuary temple & glowing solar doorway
      addMesh(root, new THREE.BoxGeometry(1.68, 0.96, 1.38), MAT_LIMESTONE, disposables, 0, 3.54, 0);
      addMesh(root, new THREE.BoxGeometry(1.88, 0.16, 1.56), MAT_AGED_GOLD, disposables, 0, 4.06, 0);
      const portalMat = makeEmissiveMat(0xffedd5, disposables, 0.1, 0.1);
      addMesh(root, new THREE.BoxGeometry(0.76, 0.74, 0.08), portalMat, disposables, 0, 3.45, 0.69);
      // Corner summit bronze fire braziers
      for (const sx of [-0.95, 0.95]) {
        addMesh(root, new THREE.CylinderGeometry(0.18, 0.11, 0.26, 8), MAT_BRONZE, disposables, sx, 3.2, 0.72);
        addMesh(root, new THREE.ConeGeometry(0.14, 0.32, 7), portalMat, disposables, sx, 3.46, 0.72);
      }

      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        glyphMat.emissive.copy(primary);
        glyphMat.emissiveIntensity = on ? (0.85 + audio.mid * 0.9) * dim : 0;
        portalMat.emissive.copy(secondary);
        portalMat.emissiveIntensity = on ? (1.5 + Math.sin(time * 5.2) * 0.25 + audio.bass * 1.4) * dim : 0;
      };
      break;
    }

    // 6. Grand Vermilion Japanese Torii Gate (curved kasagi beam, twin stone plinths & hanging paper lanterns)
    case 'scenic_torii_gate': {
      for (const sx of [-2.05, 2.05]) {
        // Granite nemaki plinth collars
        addMesh(root, new THREE.CylinderGeometry(0.42, 0.48, 0.68, 12), MAT_DARK_STONE, disposables, sx, 0.34, 0);
        // Twin tapered vermilion hashira pillars
        addMesh(root, new THREE.CylinderGeometry(0.24, 0.29, 4.25, 14), MAT_VERMILION, disposables, sx, 2.55, 0, 0, 0, sx < 0 ? -0.025 : 0.025);
        // Fore/aft stabilizing chigo-bashira side struts
        for (const sz of [-0.62, 0.62]) {
          addMesh(root, new THREE.CylinderGeometry(0.12, 0.14, 2.1, 10), MAT_VERMILION, disposables, sx, 1.05, sz);
          addMesh(root, new THREE.BoxGeometry(0.22, 0.16, 0.75), MAT_DARK_STONE, disposables, sx, 1.98, sz * 0.5);
        }
      }
      // Lower tie beam (nuki) with black end wedges
      addMesh(root, new THREE.BoxGeometry(5.15, 0.28, 0.22), MAT_VERMILION, disposables, 0, 3.68, 0);
      for (const sx of [-2.6, 2.6]) {
        addMesh(root, new THREE.BoxGeometry(0.16, 0.34, 0.26), SHARED_DARK_MAT, disposables, sx, 3.68, 0);
      }
      // Center tablet plaque (gakuzuka) with gold trim
      addMesh(root, new THREE.BoxGeometry(0.56, 0.78, 0.18), SHARED_DARK_MAT, disposables, 0, 4.18, 0);
      const plaqueMat = makeEmissiveMat(0xfef08a, disposables, 0.2, 0.3);
      addMesh(root, new THREE.BoxGeometry(0.4, 0.58, 0.21), plaqueMat, disposables, 0, 4.18, 0);

      // Swept upper kasagi lintel (center + upturned outer wings) + dark slate cap (shimaki)
      addMesh(root, new THREE.BoxGeometry(4.8, 0.34, 0.42), MAT_VERMILION, disposables, 0, 4.62, 0);
      addMesh(root, new THREE.BoxGeometry(4.9, 0.18, 0.58), SHARED_DARK_MAT, disposables, 0, 4.86, 0);
      for (const side of [-1, 1]) {
        addMesh(root, new THREE.BoxGeometry(1.05, 0.32, 0.44), MAT_VERMILION, disposables, side * 2.75, 4.74, 0, 0, 0, side * 0.24);
        addMesh(root, new THREE.BoxGeometry(1.15, 0.18, 0.62), SHARED_DARK_MAT, disposables, side * 2.78, 4.98, 0, 0, 0, side * 0.24);
      }
      // 4 warm glowing hanging chochin paper lanterns
      const lanternMat = makeEmissiveMat(0xffedd5, disposables, 0.45, 0.02);
      const lanterns: THREE.Group[] = [];
      for (const lx of [-1.22, -0.52, 0.52, 1.22]) {
        const lg = new THREE.Group();
        lg.position.set(lx, 3.54, 0.16);
        root.add(lg);
        addMesh(lg, new THREE.CylinderGeometry(0.014, 0.014, 0.26, 6), SHARED_DARK_MAT, disposables, 0, -0.13, 0);
        addMesh(lg, new THREE.SphereGeometry(0.2, 12, 10), lanternMat, disposables, 0, -0.4, 0);
        addMesh(lg, new THREE.CylinderGeometry(0.11, 0.11, 0.06, 10), SHARED_DARK_MAT, disposables, 0, -0.22, 0);
        addMesh(lg, new THREE.CylinderGeometry(0.1, 0.1, 0.06, 10), SHARED_DARK_MAT, disposables, 0, -0.58, 0);
        lanterns.push(lg);
      }

      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        for (let i = 0; i < lanterns.length; i++) {
          lanterns[i].rotation.z = Math.sin(time * 1.6 + i * 1.1) * 0.06;
        }
        lanternMat.emissive.copy(secondary);
        lanternMat.emissiveIntensity = on ? (1.35 + audio.bass * 0.9) * dim : 0;
        plaqueMat.emissive.copy(primary);
        plaqueMat.emissiveIntensity = on ? (1.1 + audio.mid * 0.95) * dim : 0;
      };
      break;
    }

    // 7. Gothic Cathedral Rose Window Arch (pointed stone lancet ribs + stained-glass mandala)
    case 'scenic_gothic_rose_arch': {
      for (const sx of [-2.3, 2.3]) {
        addMesh(root, new THREE.BoxGeometry(0.86, 0.55, 1.25), MAT_DARK_STONE, disposables, sx, 0.275, 0);
        // Bundled cathedral stone piers (central shaft + 4 slender colonnettes)
        addMesh(root, new THREE.CylinderGeometry(0.32, 0.36, 3.2, 10), MAT_LIMESTONE, disposables, sx, 2.05, 0);
        for (const [ox, oz] of [[-0.26, 0.24], [0.26, 0.24], [-0.26, -0.24], [0.26, -0.24]]) {
          addMesh(root, new THREE.CylinderGeometry(0.085, 0.095, 3.25, 8), MAT_MARBLE, disposables, sx + ox, 2.05, oz);
        }
        // Finial spire pinnacles atop buttresses
        addMesh(root, new THREE.ConeGeometry(0.28, 1.1, 6), MAT_LIMESTONE, disposables, sx, 4.35, 0);
      }
      // Pointed gothic lancet arch segments
      const segs = 12;
      for (const side of [-1, 1]) {
        for (let s = 0; s < segs; s++) {
          const t = (s + 0.5) / segs;
          const x = side * (2.3 * Math.cos(t * Math.PI * 0.5));
          const y = 3.45 + 2.35 * Math.pow(Math.sin(t * Math.PI * 0.5), 0.78);
          const ang = side * (0.28 + t * 0.85);
          addMesh(root, new THREE.BoxGeometry(0.54, 0.42, 0.82), MAT_LIMESTONE, disposables, x, y, 0, 0, 0, -ang);
        }
      }
      // Illuminated stained-glass rose window mandala nested inside arch peak
      const roseY = 4.05;
      addMesh(root, new THREE.TorusGeometry(1.18, 0.1, 8, 28), MAT_DARK_STONE, disposables, 0, roseY, 0);
      addMesh(root, new THREE.TorusGeometry(0.52, 0.06, 7, 20), MAT_DARK_STONE, disposables, 0, roseY, 0);
      const glassMatA = makeEmissiveMat(0xbae6fd, disposables, 0.15, 0.1, true, true, 0.86);
      const glassMatB = makeEmissiveMat(0xf5d0fe, disposables, 0.15, 0.1, true, true, 0.86);
      addMesh(root, new THREE.CircleGeometry(1.12, 24), glassMatA, disposables, 0, roseY, 0);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        addMesh(root, new THREE.BoxGeometry(0.055, 2.24, 0.12), MAT_DARK_STONE, disposables, 0, roseY, 0, 0, 0, a);
        addMesh(root, new THREE.TorusGeometry(0.22, 0.03, 6, 12), glassMatB, disposables, Math.cos(a) * 0.82, roseY + Math.sin(a) * 0.82, 0.04);
      }

      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        const pulse = 0.85 + 0.15 * Math.sin(time * 2.4);
        glassMatA.emissive.copy(primary);
        glassMatA.emissiveIntensity = on ? (1.05 + audio.bass * 1.1) * pulse * dim : 0;
        glassMatB.emissive.copy(secondary);
        glassMatB.emissiveIntensity = on ? (1.45 + audio.high * 1.2) * dim : 0;
      };
      break;
    }

    // 8. Illuminated Desert Festival Palm (Coachella-style curved ringed trunk + uplights + arching fronds)
    case 'scenic_desert_palm': {
      addMesh(root, new THREE.CylinderGeometry(0.72, 0.88, 0.28, 12), MAT_DARK_STONE, disposables, 0, 0.14, 0);
      // Curved segmented palm trunk (14 stacked ringed sections)
      let topX = 0;
      let topY = 0.25;
      for (let i = 0; i < 14; i++) {
        const t = i / 13;
        const r = 0.26 * (1 - t * 0.42);
        const cx = Math.sin(t * Math.PI * 0.65) * 0.58;
        const cy = 0.28 + i * 0.34;
        addMesh(root, new THREE.CylinderGeometry(r * 1.08, r * 0.9, 0.36, 9), MAT_PALM_TRUNK, disposables, cx, cy, 0, 0, i * 0.3, -Math.cos(t * Math.PI * 0.65) * 0.14);
        topX = cx;
        topY = cy + 0.22;
      }
      // Crown coconuts + glowing LED uplight collar
      const uplightMat = makeEmissiveMat(0xffffff, disposables, 0.2, 0.1);
      addMesh(root, new THREE.TorusGeometry(0.24, 0.04, 7, 16), uplightMat, disposables, topX, topY - 0.18, 0, Math.PI / 2, 0, 0);
      for (let c = 0; c < 4; c++) {
        const a = (c * Math.PI) / 2;
        addMesh(root, new THREE.SphereGeometry(0.11, 8, 7), MAT_BARK, disposables, topX + Math.cos(a) * 0.18, topY - 0.08, Math.sin(a) * 0.18);
      }
      // 11 arching layered palm fronds with subtle wind sway
      const crown = new THREE.Group();
      crown.position.set(topX, topY, 0);
      root.add(crown);
      const frondRibMat = makeEmissiveMat(0xa7f3d0, disposables, 0.35, 0.05);
      for (let f = 0; f < 11; f++) {
        const a = (f / 11) * Math.PI * 2 + (f % 2) * 0.14;
        const tier = f % 2;
        const fg = new THREE.Group();
        fg.rotation.y = a;
        crown.add(fg);
        // 4 curved leaflet segments per frond
        for (let s = 0; s < 4; s++) {
          const dist = 0.38 + s * 0.44;
          const drop = tier * 0.25 + s * 0.08 - s * s * 0.11;
          const pitch = -0.35 + tier * 0.22 + s * 0.36;
          const w = 0.44 * (1 - s * 0.18);
          addMesh(fg, new THREE.BoxGeometry(w, 0.035, 0.48), tier === 0 ? MAT_FOLIAGE : MAT_FOLIAGE_LIGHT, disposables, 0, drop, dist, pitch, 0, 0);
        }
        addMesh(fg, new THREE.BoxGeometry(0.035, 0.04, 1.55), frondRibMat, disposables, 0, tier * 0.22 - 0.06, 0.85, 0.25, 0, 0);
      }
      // Base ground uplight cans
      for (let u = 0; u < 3; u++) {
        const a = (u / 3) * Math.PI * 2;
        addMesh(root, new THREE.CylinderGeometry(0.08, 0.09, 0.16, 8), SHARED_DARK_MAT, disposables, Math.cos(a) * 0.56, 0.32, Math.sin(a) * 0.56);
        addMesh(root, new THREE.CircleGeometry(0.07, 8), uplightMat, disposables, Math.cos(a) * 0.56, 0.405, Math.sin(a) * 0.56, -Math.PI / 2, 0, 0);
      }

      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        crown.rotation.z = Math.sin(time * 0.9) * 0.05;
        crown.rotation.x = Math.cos(time * 0.7) * 0.04;
        uplightMat.emissive.copy(secondary);
        uplightMat.emissiveIntensity = on ? (1.45 + audio.bass * 1.1) * dim : 0;
        frondRibMat.emissive.copy(primary);
        frondRibMat.emissiveIntensity = on ? (0.75 + audio.mid * 0.75) * dim : 0;
      };
      break;
    }

    // 9. Volcanic Basalt Monolith Pillar (hexagonal cracked columns + magma energy fissures)
    case 'scenic_volcanic_pillar': {
      addMesh(root, new THREE.CylinderGeometry(0.98, 1.22, 0.45, 7), MAT_BASALT, disposables, 0, 0.225, 0);
      // Deep charred-ember magma albedo so crevices read as molten obsidian fissures (never flat white)
      const lavaMat = makeEmissiveMat(0x451208, disposables, 0.28, 0.08);
      lavaMat.emissive.setHex(0xc2410c);
      // Central glowing magma core encased by tightly stacked split hexagonal basalt drums
      addMesh(root, new THREE.CylinderGeometry(0.39, 0.49, 4.25, 6), lavaMat, disposables, 0, 2.4, 0);
      for (let i = 0; i < 6; i++) {
        const y = 0.66 + i * 0.68;
        const r = 0.68 - i * 0.042;
        addMesh(root, new THREE.CylinderGeometry(r * 0.96, r, 0.6, 6), MAT_BASALT, disposables, (i % 2 === 0 ? 1 : -1) * 0.035, y, (i % 3 === 0 ? 0.035 : -0.025), 0, i * 0.26, 0);
      }
      // Surrounding staggered Giant's Causeway basalt hex columns (varied obsidian clusters)
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const h = 1.55 + ((k * 37) % 10) * 0.24;
        addMesh(root, new THREE.CylinderGeometry(0.24, 0.28, h, 6), MAT_BASALT, disposables, Math.cos(a) * 0.78, h / 2, Math.sin(a) * 0.78);
        addMesh(root, new THREE.CylinderGeometry(0.14, 0.16, h * 0.62, 6), MAT_DARK_STONE, disposables, Math.cos(a + 0.48) * 0.98, h * 0.31, Math.sin(a + 0.48) * 0.98);
      }
      // Floating obsidian capstone hovering over summit vent
      const cap = addMesh(root, new THREE.OctahedronGeometry(0.46, 0), MAT_BASALT, disposables, 0, 4.88, 0);
      addMesh(cap, new THREE.TorusGeometry(0.52, 0.028, 6, 18), lavaMat, disposables, 0, 0, 0, Math.PI / 2, 0, 0);

      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        cap.position.y = 4.84 + Math.sin(time * 1.9) * 0.08;
        cap.rotation.y = time * 0.6;
        if (on) {
          _tmpCol.copy(secondary).lerp(primary, 0.25 + 0.25 * Math.sin(time * 2.5));
          lavaMat.emissive.copy(_tmpCol);
          lavaMat.emissiveIntensity = (1.65 + audio.bass * 1.85) * dim;
        } else {
          lavaMat.emissive.setHex(0xb91c1c);
          lavaMat.emissiveIntensity = 0.28;
        }
      };
      break;
    }

    // 10. Classical Fluted Roman Column (marble plinth, torus base, 12 flutes, Corinthian gold capital + bowl)
    case 'scenic_roman_column': {
      addMesh(root, new THREE.BoxGeometry(1.38, 0.28, 1.38), MAT_MARBLE, disposables, 0, 0.14, 0);
      addMesh(root, new THREE.CylinderGeometry(0.58, 0.64, 0.22, 16), MAT_MARBLE, disposables, 0, 0.39, 0);
      addMesh(root, new THREE.TorusGeometry(0.52, 0.075, 8, 22), MAT_AGED_GOLD, disposables, 0, 0.54, 0, Math.PI / 2, 0, 0);
      // Tapered shaft + 12 vertical raised ribs creating classical fluting relief
      addMesh(root, new THREE.CylinderGeometry(0.39, 0.45, 3.7, 18), MAT_MARBLE, disposables, 0, 2.42, 0);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        addMesh(root, new THREE.CylinderGeometry(0.036, 0.042, 3.65, 6), MAT_MARBLE, disposables, Math.cos(a) * 0.41, 2.42, Math.sin(a) * 0.41);
      }
      // Ornate Corinthian capital with gold acanthus collar & abacus slab
      addMesh(root, new THREE.TorusGeometry(0.43, 0.055, 8, 20), MAT_AGED_GOLD, disposables, 0, 4.28, 0, Math.PI / 2, 0, 0);
      addMesh(root, new THREE.CylinderGeometry(0.58, 0.4, 0.42, 12), MAT_MARBLE, disposables, 0, 4.52, 0);
      for (let c = 0; c < 4; c++) {
        const a = (c * Math.PI) / 2 + Math.PI / 4;
        addMesh(root, new THREE.TorusGeometry(0.11, 0.035, 7, 12), MAT_AGED_GOLD, disposables, Math.cos(a) * 0.56, 4.66, Math.sin(a) * 0.56, 0, -a, 0);
      }
      addMesh(root, new THREE.BoxGeometry(1.32, 0.18, 1.32), MAT_MARBLE, disposables, 0, 4.82, 0);
      // Illuminated summit bronze torch urn
      addMesh(root, new THREE.CylinderGeometry(0.34, 0.18, 0.24, 12), MAT_BRONZE, disposables, 0, 5.02, 0);
      const ringMat = makeEmissiveMat(0xfffbeb, disposables, 0.18, 0.15);
      addMesh(root, new THREE.SphereGeometry(0.24, 12, 10), ringMat, disposables, 0, 5.14, 0);
      addMesh(root, new THREE.TorusGeometry(0.56, 0.025, 6, 20), ringMat, disposables, 0, 0.29, 0, Math.PI / 2, 0, 0);

      onUpdate = (_t, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        ringMat.emissive.copy(secondary).lerp(primary, 0.35);
        ringMat.emissiveIntensity = on ? (1.35 + audio.bass * 1.15) * dim : 0;
      };
      break;
    }

    // 11. Geometric Festival Owl Totem (EDC-inspired sculpted armored owl with glowing amber/cyan eyes & chest!)
    case 'scenic_owl_totem': {
      // Tiered temple perch plinth
      addMesh(root, new THREE.BoxGeometry(2.6, 0.44, 1.9), MAT_DARK_STONE, disposables, 0, 0.22, 0);
      addMesh(root, new THREE.CylinderGeometry(0.88, 1.1, 0.52, 8), MAT_BRONZE, disposables, 0, 0.7, 0);
      // Sculpted armored torso & layered chevron chest feathers
      addMesh(root, new THREE.CylinderGeometry(0.92, 0.78, 2.35, 10), MAT_OWL_PLUMAGE, disposables, 0, 2.08, 0);
      const glowMat = makeEmissiveMat(0xffffff, disposables, 0.14, 0.2);
      const eyeMat = makeEmissiveMat(0xfff7ed, disposables, 0.08, 0.1);
      for (let r = 0; r < 5; r++) {
        addMesh(root, new THREE.BoxGeometry(1.1 - r * 0.12, 0.18, 0.22), r % 2 === 0 ? MAT_AGED_GOLD : MAT_BRONZE, disposables, 0, 1.35 + r * 0.34, 0.76 - r * 0.02, 0.2, 0, 0);
      }
      addMesh(root, new THREE.OctahedronGeometry(0.32, 0), glowMat, disposables, 0, 2.32, 0.88);
      // Folded armored side wings
      for (const side of [-1, 1]) {
        for (let f = 0; f < 4; f++) {
          addMesh(root, new THREE.BoxGeometry(0.32, 1.65 - f * 0.22, 0.72), f % 2 === 0 ? MAT_BRONZE : MAT_OWL_PLUMAGE, disposables, side * (0.98 + f * 0.16), 2.15 - f * 0.18, -0.05 - f * 0.1, 0, side * 0.18, side * (0.14 + f * 0.08));
        }
        // Golden talons gripping perch
        for (const tx of [-0.14, 0, 0.14]) {
          addMesh(root, new THREE.CylinderGeometry(0.045, 0.03, 0.36, 6), MAT_AGED_GOLD, disposables, side * 0.44 + tx, 0.92, 0.65, 0.9, 0, 0);
        }
      }
      // Articulated owl head with facial discs, golden beak & swept ear tufts
      const head = new THREE.Group();
      head.position.set(0, 3.68, 0.08);
      root.add(head);
      addMesh(head, new THREE.CylinderGeometry(0.86, 0.82, 1.05, 10), MAT_OWL_PLUMAGE, disposables, 0, 0.15, 0);
      addMesh(head, new THREE.SphereGeometry(0.84, 12, 8), MAT_BRONZE, disposables, 0, 0.56, -0.04);
      // Twin facial eye discs + bright expressive glowing eyes
      for (const side of [-1, 1]) {
        addMesh(head, new THREE.TorusGeometry(0.34, 0.06, 8, 18), MAT_AGED_GOLD, disposables, side * 0.38, 0.22, 0.66);
        addMesh(head, new THREE.CylinderGeometry(0.28, 0.28, 0.08, 14), SHARED_DARK_MAT, disposables, side * 0.38, 0.22, 0.64, Math.PI / 2, 0, 0);
        addMesh(head, new THREE.SphereGeometry(0.2, 12, 10), eyeMat, disposables, side * 0.38, 0.22, 0.7);
        // Swept horned ear feather tufts
        addMesh(head, new THREE.ConeGeometry(0.24, 0.88, 5), MAT_AGED_GOLD, disposables, side * 0.66, 0.92, 0.08, -0.15, 0, -side * 0.42);
      }
      // Sharp sculpted golden beak
      addMesh(head, new THREE.ConeGeometry(0.18, 0.48, 4), MAT_AGED_GOLD, disposables, 0, -0.02, 0.86, Math.PI * 0.68, Math.PI / 4, 0);

      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        head.rotation.y = on ? Math.sin(time * 0.75) * 0.22 : 0;
        eyeMat.emissive.copy(secondary);
        eyeMat.emissiveIntensity = on ? (1.85 + audio.beatPulse * 1.4) * dim : 0;
        glowMat.emissive.copy(primary);
        glowMat.emissiveIntensity = on ? (1.35 + audio.bass * 1.2) * dim : 0;
      };
      break;
    }

    // 12. Kinetic Peacock LED Fan (13 articulated sunburst ribs with synchronized color wave)
    case 'scenic_kinetic_fan': {
      addMesh(root, new THREE.BoxGeometry(2.1, 0.32, 0.92), SHARED_DARK_MAT, disposables, 0, 0.16, 0);
      addMesh(root, new THREE.CylinderGeometry(0.55, 0.65, 0.42, 16), MAT_AGED_GOLD, disposables, 0, 0.52, 0, Math.PI / 2, 0, 0);
      const bladeCount = 13;
      const bladeGroups: THREE.Group[] = [];
      const bladeMats: THREE.MeshStandardMaterial[] = [];
      for (let i = 0; i < bladeCount; i++) {
        const t = (i / (bladeCount - 1)) * 2 - 1;
        const bg = new THREE.Group();
        bg.position.set(0, 0.54, (i % 2 === 0 ? 0.05 : -0.05));
        bg.rotation.z = -t * 1.28;
        root.add(bg);
        const len = 2.65 - Math.abs(t) * 0.35;
        addMesh(bg, new THREE.BoxGeometry(0.14, len, 0.06), SHARED_ALUMINUM_TRUSS_MAT, disposables, 0, len / 2, 0);
        const bm = makeEmissiveMat(0xf8fafc, disposables, 0.18, 0.15);
        bladeMats.push(bm);
        addMesh(bg, new THREE.BoxGeometry(0.08, len * 0.88, 0.085), bm, disposables, 0, len * 0.52, 0.02);
        // Sculpted golden diamond feather medallion at tip
        addMesh(bg, new THREE.TorusGeometry(0.18, 0.032, 6, 8), MAT_AGED_GOLD, disposables, 0, len + 0.1, 0);
        addMesh(bg, new THREE.OctahedronGeometry(0.11, 0), bm, disposables, 0, len + 0.1, 0.03);
        bladeGroups.push(bg);
      }

      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        const spread = on ? 1.15 + 0.22 * Math.sin(time * 1.3) + audio.bass * 0.14 : 1.18;
        for (let i = 0; i < bladeGroups.length; i++) {
          const t = (i / (bladeGroups.length - 1)) * 2 - 1;
          bladeGroups[i].rotation.z = -t * spread;
          const wave = 0.5 + 0.5 * Math.sin(time * 4.2 - Math.abs(t) * 4.5);
          _tmpCol.copy(primary).lerp(secondary, wave);
          bladeMats[i].emissive.copy(_tmpCol);
          bladeMats[i].emissiveIntensity = on ? (0.85 + wave * 1.15 + audio.high * 0.7) * dim : 0;
        }
      };
      break;
    }

    // 13. Illuminated Multi-Jet Water Fountain Basin (carved slate pool + bronze trim + copper nozzles + pulsing water plumes)
    case 'scenic_water_fountain': {
      addMesh(root, new THREE.CylinderGeometry(2.04, 2.18, 0.22, 24), MAT_BASALT, disposables, 0, 0.11, 0);
      addMesh(root, new THREE.CylinderGeometry(1.94, 2.02, 0.36, 24), MAT_DARK_STONE, disposables, 0, 0.24, 0);
      addMesh(root, new THREE.TorusGeometry(1.9, 0.15, 10, 28), MAT_DARK_STONE, disposables, 0, 0.4, 0, Math.PI / 2, 0, 0);
      addMesh(root, new THREE.TorusGeometry(1.76, 0.042, 8, 28), MAT_BRONZE, disposables, 0, 0.44, 0, Math.PI / 2, 0, 0);
      const poolMat = makeEmissiveMat(0x0369a1, disposables, 0.06, 0.52, false, true, 0.88);
      addMesh(root, new THREE.CylinderGeometry(1.76, 1.76, 0.06, 24), poolMat, disposables, 0, 0.35, 0);
      // Submerged bronze LED ring + dual-tier sculpted stone & bronze pedestal bowl
      addMesh(root, new THREE.TorusGeometry(1.18, 0.032, 6, 24), MAT_BRONZE, disposables, 0, 0.37, 0, Math.PI / 2, 0, 0);
      addMesh(root, new THREE.CylinderGeometry(0.46, 0.62, 0.22, 14), MAT_DARK_STONE, disposables, 0, 0.45, 0);
      addMesh(root, new THREE.CylinderGeometry(0.28, 0.4, 0.72, 12), MAT_BRONZE, disposables, 0, 0.84, 0);
      addMesh(root, new THREE.CylinderGeometry(0.88, 0.28, 0.24, 16), MAT_DARK_STONE, disposables, 0, 1.2, 0);
      addMesh(root, new THREE.TorusGeometry(0.88, 0.045, 8, 22), MAT_AGED_GOLD, disposables, 0, 1.31, 0, Math.PI / 2, 0, 0);
      addMesh(root, new THREE.CylinderGeometry(0.48, 0.18, 0.18, 12), MAT_BRONZE, disposables, 0, 1.54, 0);

      const jetMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposables.push(jetMat);
      const centerJet = addMesh(root, new THREE.CylinderGeometry(0.14, 0.05, 1.0, 10, 1, true), jetMat, disposables, 0, 1.8, 0);
      const ringJets: THREE.Mesh[] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        addMesh(root, new THREE.CylinderGeometry(0.04, 0.05, 0.18, 8), MAT_COPPER, disposables, Math.cos(a) * 1.18, 0.38, Math.sin(a) * 1.18);
        const j = addMesh(root, new THREE.CylinderGeometry(0.08, 0.03, 1.0, 8, 1, true), jetMat, disposables, Math.cos(a) * 1.05, 1.0, Math.sin(a) * 1.05, Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22);
        ringJets.push(j);
      }

      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        const cH = on ? 1.65 + audio.bass * 1.45 + Math.sin(time * 4.5) * 0.22 : 0.45;
        centerJet.scale.set(1, cH, 1);
        centerJet.position.y = 1.25 + cH * 0.5;
        for (let i = 0; i < ringJets.length; i++) {
          const rH = on ? 1.05 + audio.mid * 1.1 + 0.45 * Math.sin(time * 5.2 + i * 0.78) : 0.3;
          ringJets[i].scale.set(1, Math.max(0.25, rH), 1);
          ringJets[i].position.y = 0.38 + Math.max(0.25, rH) * 0.5;
        }
        poolMat.emissive.copy(primary);
        poolMat.emissiveIntensity = on ? (0.85 + audio.bass * 0.8) * dim : 0.05;
        _tmpCol.copy(primary).lerp(secondary, 0.4).lerp(new THREE.Color(0xffffff), 0.35);
        jetMat.color.copy(on ? _tmpCol : new THREE.Color(0x94a3b8));
        jetMat.opacity = on ? Math.min(0.82, (0.45 + audio.bass * 0.35) * dim) : 0.22;
      };
      break;
    }

    // 14. Hexagonal Infinity Mirror Portal (anodized frame + 8 cascading neon-depth tunnel rings)
    case 'scenic_infinity_mirror': {
      addMesh(root, new THREE.BoxGeometry(3.4, 0.34, 1.15), SHARED_DARK_MAT, disposables, 0, 0.17, 0);
      addMesh(root, new THREE.BoxGeometry(0.45, 0.55, 0.72), SHARED_STEEL_MAT, disposables, -1.1, 0.52, 0);
      addMesh(root, new THREE.BoxGeometry(0.45, 0.55, 0.72), SHARED_STEEL_MAT, disposables, 1.1, 0.52, 0);
      const cy = 2.38;
      // Heavy chamfered outer steel hexagonal housing
      addMesh(root, new THREE.TorusGeometry(1.96, 0.18, 6, 6), SHARED_BODY_MAT, disposables, 0, cy, 0, 0, 0, Math.PI / 6);
      addMesh(root, new THREE.TorusGeometry(2.06, 0.045, 6, 6), SHARED_ALUMINUM_TRUSS_MAT, disposables, 0, cy, 0.14, 0, 0, Math.PI / 6);
      // Deep obsidian semi-reflective back mirror plate
      addMesh(root, new THREE.CircleGeometry(1.88, 6), MAT_MIRROR_DARK, disposables, 0, cy, -0.34, 0, 0, Math.PI / 6);

      // 8 receding stepped LED tunnel rings creating an unmistakable optical infinity depth effect
      const ringMats: THREE.MeshStandardMaterial[] = [];
      for (let i = 0; i < 8; i++) {
        const t = i / 7;
        const r = 1.76 - t * 1.24;
        const z = 0.15 - t * 0.44;
        const rm = makeEmissiveMat(0xffffff, disposables, 0.12, 0.1);
        ringMats.push(rm);
        addMesh(root, new THREE.TorusGeometry(r, 0.036 * (1 - t * 0.35), 6, 6), rm, disposables, 0, cy, z, 0, 0, Math.PI / 6 + t * 0.08);
      }

      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        for (let i = 0; i < ringMats.length; i++) {
          const wave = Math.sin(time * 5.0 - i * 0.72) * 0.5 + 0.5;
          _tmpCol.copy(primary).lerp(secondary, i / 7);
          ringMats[i].emissive.copy(_tmpCol);
          const falloff = 1 - (i / 8) * 0.42;
          ringMats[i].emissiveIntensity = on ? (0.45 + wave * 1.65 + audio.beatPulse * 0.8) * falloff * dim : 0;
        }
      };
      break;
    }

    // 15. Sculpted Glowing Tree of Life (twisted sculptural roots/trunk, wide boughs & bioluminescent canopy + hanging orbs)
    case 'scenic_tree_of_life': {
      addMesh(root, new THREE.CylinderGeometry(1.75, 2.1, 0.34, 14), MAT_DARK_STONE, disposables, 0, 0.17, 0);
      // Intertwined multi-strand organic trunk & flared roots
      for (let s = 0; s < 5; s++) {
        const a = (s / 5) * Math.PI * 2;
        addMesh(root, new THREE.CylinderGeometry(0.16, 0.34, 3.1, 8), MAT_BARK, disposables, Math.cos(a) * 0.24, 1.68, Math.sin(a) * 0.24, Math.sin(a) * 0.08, a, -Math.cos(a) * 0.08);
        // Spreading ground roots
        addMesh(root, new THREE.CylinderGeometry(0.12, 0.22, 1.35, 7), MAT_BARK, disposables, Math.cos(a) * 0.85, 0.36, Math.sin(a) * 0.85, Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15);
      }
      // 7 sweeping gnarled boughs radiating into wide flattened layered organic foliage canopy
      const veinMat = makeEmissiveMat(0xfde68a, disposables, 0.22, 0.12);
      const blossomMat = makeEmissiveMat(0x134e4a, disposables, 0.35, 0.12);
      const orbs: THREE.Mesh[] = [];
      for (let b = 0; b < 7; b++) {
        const a = (b / 7) * Math.PI * 2;
        const bx = Math.cos(a) * 1.42;
        const bz = Math.sin(a) * 1.18;
        addMesh(root, new THREE.CylinderGeometry(0.09, 0.21, 2.45, 7), MAT_BARK, disposables, bx * 0.62, 3.38, bz * 0.62, Math.sin(a) * 0.78, 0, -Math.cos(a) * 0.78);
        // Secondary forked twig branch
        const a2 = a + 0.36;
        addMesh(root, new THREE.CylinderGeometry(0.055, 0.11, 1.35, 6), MAT_BARK, disposables, Math.cos(a2) * 1.25, 3.92, Math.sin(a2) * 1.05, Math.sin(a2) * 0.92, 0, -Math.cos(a2) * 0.92);
        // Sculpted flattened organic leaf bough cluster (never toy spheres!)
        const pod = addMesh(root, new THREE.DodecahedronGeometry(0.92, 0), b % 2 === 0 ? MAT_FOLIAGE : MAT_FOLIAGE_LIGHT, disposables, bx * 1.28, 4.22 + (b % 3) * 0.2, bz * 1.24, 0.18 * (b % 2), a, -0.14);
        pod.scale.set(1.38, 0.52, 1.18);
        const subPod = addMesh(root, new THREE.DodecahedronGeometry(0.64, 0), b % 2 === 0 ? MAT_FOLIAGE_LIGHT : MAT_FOLIAGE, disposables, Math.cos(a2) * 1.55, 4.46 + (b % 2) * 0.18, Math.sin(a2) * 1.32, -0.12, a2, 0.15);
        subPod.scale.set(1.28, 0.46, 1.14);
        const bl = addMesh(root, new THREE.OctahedronGeometry(0.32, 0), blossomMat, disposables, bx * 1.48, 4.38, bz * 1.42);
        bl.scale.set(1.35, 0.45, 1.2);
        // Dual hanging bioluminescent firefly vine tendrils under each bough
        addMesh(root, new THREE.CylinderGeometry(0.011, 0.008, 1.25, 5), MAT_AGED_GOLD, disposables, bx * 1.32, 3.4, bz * 1.28);
        const orbY = 2.74 - (b % 2) * 0.3;
        const orb = addMesh(root, new THREE.OctahedronGeometry(0.095, 0), veinMat, disposables, bx * 1.32, orbY, bz * 1.28);
        orb.userData.baseY = orbY;
        orbs.push(orb);
        addMesh(root, new THREE.CylinderGeometry(0.009, 0.006, 0.9, 4), MAT_AGED_GOLD, disposables, Math.cos(a2) * 1.58, 3.8, Math.sin(a2) * 1.38);
        const orb2 = addMesh(root, new THREE.OctahedronGeometry(0.072, 0), veinMat, disposables, Math.cos(a2) * 1.58, 3.32, Math.sin(a2) * 1.38);
        orb2.userData.baseY = 3.32;
        orbs.push(orb2);
      }
      // Tiered wide spreading crown canopy (bonsai/festival centerpiece silhouette) + glowing trunk heart rune
      const crownLow = addMesh(root, new THREE.DodecahedronGeometry(1.48, 0), MAT_FOLIAGE, disposables, 0, 4.68, 0, 0.08, 0.4, -0.06);
      crownLow.scale.set(1.42, 0.46, 1.28);
      const crownTop = addMesh(root, new THREE.DodecahedronGeometry(1.06, 0), MAT_FOLIAGE_LIGHT, disposables, 0.12, 5.18, -0.08, -0.06, 1.1, 0.08);
      crownTop.scale.set(1.32, 0.42, 1.22);
      const crownGlow = addMesh(root, new THREE.OctahedronGeometry(0.54, 0), blossomMat, disposables, 0, 4.92, 0);
      crownGlow.scale.set(1.5, 0.38, 1.4);
      addMesh(root, new THREE.TorusGeometry(0.28, 0.04, 7, 16), veinMat, disposables, 0, 1.95, 0.42);

      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        const dim = on ? cs.masterDimmer : 0;
        for (let i = 0; i < orbs.length; i++) {
          const baseY = (orbs[i].userData.baseY as number) ?? 2.75;
          orbs[i].position.y = baseY + Math.sin(time * 2.1 + i * 1.2) * 0.06;
        }
        blossomMat.emissive.copy(primary);
        blossomMat.emissiveIntensity = on ? (0.95 + audio.mid * 0.95) * dim : 0;
        veinMat.emissive.copy(secondary);
        veinMat.emissiveIntensity = on ? (1.55 + audio.bass * 1.25) * dim : 0;
      };
      break;
    }
  }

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

  return {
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
    update: onUpdate,
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
