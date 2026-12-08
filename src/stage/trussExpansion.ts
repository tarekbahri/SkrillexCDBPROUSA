import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ExpandedTrussSubType, VoxelBlock } from '../types/stage';
import type { BatchedBlockTemplate, BatchedLayerTemplate } from './mergedTemplates';
import {
  SHARED_ALUMINUM_TRUSS_MAT,
  SHARED_CANOPY_WHITE_MAT,
  SHARED_DARK_MAT,
  SHARED_STEEL_MAT,
} from './sharedMaterials';
import type { TrussPort } from './trussBuilders';

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _uAxis = new THREE.Vector3();
const _vAxis = new THREE.Vector3();
const _ref = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _euler = new THREE.Euler();
const _one = new THREE.Vector3(1, 1, 1);

function prepGeo(geo: THREE.BufferGeometry, matrix?: THREE.Matrix4): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (matrix) g.applyMatrix4(matrix);
  for (const attr of Object.keys(g.attributes)) {
    if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') {
      g.deleteAttribute(attr);
    }
  }
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv && g.attributes.position) {
    const pos = g.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = pos.getX(i) * 0.5 + 0.5;
      uvs[i * 2 + 1] = pos.getY(i) * 0.5 + 0.5;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  geo.dispose();
  return g;
}

function mergeBucket(list: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  if (list.length === 0) return null;
  if (list.length === 1) return list[0];
  const merged = mergeGeometries(list, false);
  for (const g of list) g.dispose();
  return merged;
}

function addBox(
  list: THREE.BufferGeometry[],
  w: number,
  h: number,
  d: number,
  px = 0,
  py = 0,
  pz = 0,
  rx = 0,
  ry = 0,
  rz = 0
) {
  _euler.set(rx, ry, rz);
  _quat.setFromEuler(_euler);
  _mid.set(px, py, pz);
  _mat4.compose(_mid, _quat, _one);
  list.push(prepGeo(new THREE.BoxGeometry(w, h, d), _mat4));
}

function addCyl(
  list: THREE.BufferGeometry[],
  rTop: number,
  rBot: number,
  len: number,
  segs: number,
  px = 0,
  py = 0,
  pz = 0,
  rx = 0,
  ry = 0,
  rz = 0
) {
  _euler.set(rx, ry, rz);
  _quat.setFromEuler(_euler);
  _mid.set(px, py, pz);
  _mat4.compose(_mid, _quat, _one);
  list.push(prepGeo(new THREE.CylinderGeometry(rTop, rBot, len, segs), _mat4));
}

function addStrut(
  list: THREE.BufferGeometry[],
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  segs = 6
) {
  _dir.copy(b).sub(a);
  const len = _dir.length();
  if (len < 0.008) return;
  _dir.divideScalar(len);
  _mid.copy(a).add(b).multiplyScalar(0.5);
  _quat.setFromUnitVectors(_up, _dir);
  _mat4.compose(_mid, _quat, _one);
  list.push(prepGeo(new THREE.CylinderGeometry(radius, radius, len, segs), _mat4));
}

function buildFrameAxes(dir: THREE.Vector3, outU: THREE.Vector3, outV: THREE.Vector3) {
  if (Math.abs(dir.y) > 0.92) _ref.set(0, 0, 1);
  else _ref.set(0, 1, 0);
  outU.crossVectors(dir, _ref).normalize();
  outV.crossVectors(outU, dir).normalize();
}

function addBoxTrussSpan(
  alu: THREE.BufferGeometry[],
  steel: THREE.BufferGeometry[],
  a: THREE.Vector3,
  b: THREE.Vector3,
  hw = 0.21,
  hh = 0.21,
  bays = 4,
  chordR = 0.028,
  braceR = 0.011,
  withCouplers = true
) {
  const spanDir = b.clone().sub(a);
  const len = spanDir.length();
  if (len < 0.02) return;
  spanDir.divideScalar(len);
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  buildFrameAxes(spanDir, u, v);

  const offsets: Array<[number, number]> = [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ];

  const pt = (t: number, ox: number, oy: number) =>
    a
      .clone()
      .lerp(b, t)
      .addScaledVector(u, ox)
      .addScaledVector(v, oy);

  // 4 main chords + conical coupler collars
  for (const [ox, oy] of offsets) {
    const p0 = pt(0, ox, oy);
    const p1 = pt(1, ox, oy);
    addStrut(alu, p0, p1, chordR, 7);
    if (withCouplers) {
      addStrut(steel, p0, pt(Math.min(0.08, 0.05 / len), ox, oy), chordR * 1.28, 7);
      addStrut(steel, pt(Math.max(0.92, 1 - 0.05 / len), ox, oy), p1, chordR * 1.28, 7);
    }
  }

  // End frames + diagonal zigzag bracing on all 4 sides
  for (let i = 0; i <= bays; i++) {
    const t = i / bays;
    if (i === 0 || i === bays || i % 2 === 0) {
      for (let c = 0; c < 4; c++) {
        const [ox0, oy0] = offsets[c];
        const [ox1, oy1] = offsets[(c + 1) % 4];
        addStrut(alu, pt(t, ox0, oy0), pt(t, ox1, oy1), braceR * 1.15, 5);
      }
    }
    if (i < bays) {
      const tNext = (i + 1) / bays;
      for (let c = 0; c < 4; c++) {
        const [ox0, oy0] = offsets[c];
        const [ox1, oy1] = offsets[(c + 1) % 4];
        if ((i + c) % 2 === 0) {
          addStrut(alu, pt(t, ox0, oy0), pt(tNext, ox1, oy1), braceR, 5);
        } else {
          addStrut(alu, pt(t, ox1, oy1), pt(tNext, ox0, oy0), braceR, 5);
        }
      }
    }
  }
}

function finalizeExpandedTemplate(
  key: string,
  buckets: Array<{ mat: THREE.Material; geos: THREE.BufferGeometry[] }>,
  fbW: number,
  fbH: number,
  fbD: number
): BatchedBlockTemplate {
  const layers: BatchedLayerTemplate[] = [];
  const localBox = new THREE.Box3();

  for (const b of buckets) {
    const merged = mergeBucket(b.geos);
    if (merged) {
      merged.computeBoundingBox();
      if (merged.boundingBox) localBox.union(merged.boundingBox);
      layers.push({ material: b.mat, geometry: merged });
    }
  }

  if (localBox.isEmpty()) {
    localBox.set(
      new THREE.Vector3(-fbW / 2, 0, -fbD / 2),
      new THREE.Vector3(fbW / 2, fbH, fbD / 2)
    );
  }

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  localBox.getSize(size);
  localBox.getCenter(center);

  return {
    key,
    layers,
    localBox,
    hitCenter: [center.x, center.y, center.z],
    boxW: Math.max(0.3, size.x),
    boxH: Math.max(0.25, size.y),
    boxD: Math.max(0.3, size.z),
  };
}

export function getExpandedTrussDims(type: ExpandedTrussSubType): { w: number; h: number; d: number } {
  switch (type) {
    case 'truss_tri_span':
      return { w: 2.0, h: 0.65, d: 0.65 };
    case 'truss_ladder_bar':
      return { w: 2.0, h: 0.55, d: 0.25 };
    case 'truss_t_junction':
      return { w: 1.2, h: 0.72, d: 1.0 };
    case 'truss_cross_4way':
      return { w: 1.2, h: 0.72, d: 1.2 };
    case 'truss_l_corner_90':
      return { w: 1.15, h: 1.15, d: 0.62 };
    case 'truss_octa_ring':
      return { w: 4.5, h: 0.58, d: 4.5 };
    case 'truss_diamond_frame':
      return { w: 3.7, h: 3.7, d: 0.65 };
    case 'truss_pyramid_roof':
      return { w: 4.2, h: 1.85, d: 4.2 };
    case 'truss_cantilever_arm':
      return { w: 3.1, h: 1.25, d: 0.65 };
    case 'truss_spiral_tower':
      return { w: 0.9, h: 3.25, d: 0.9 };
    case 'truss_semi_arch':
      return { w: 2.8, h: 2.8, d: 0.62 };
    case 'truss_heavy_spine':
      return { w: 4.0, h: 0.92, d: 0.72 };
    case 'truss_hinge_book':
      return { w: 1.45, h: 0.95, d: 0.62 };
    case 'truss_star_hub':
      return { w: 4.7, h: 0.55, d: 4.7 };
    case 'truss_dome_rib':
      return { w: 4.9, h: 2.15, d: 4.9 };
  }
}

export function getExpandedTrussLocalPorts(type: ExpandedTrussSubType): TrussPort[] {
  const H = 0.24;
  switch (type) {
    case 'truss_tri_span':
      return [
        { pos: [-1.0, 0.34, 0], normal: [-1, 0, 0], kind: 'end' },
        { pos: [1.0, 0.34, 0], normal: [1, 0, 0], kind: 'end' },
        { pos: [0, 0.56, 0], normal: [0, 1, 0], kind: 'side' },
        { pos: [0, 0.12, 0], normal: [0, -1, 0], kind: 'side' },
      ];
    case 'truss_ladder_bar':
      return [
        { pos: [-1.0, 0.3, 0], normal: [-1, 0, 0], kind: 'end' },
        { pos: [1.0, 0.3, 0], normal: [1, 0, 0], kind: 'end' },
        { pos: [0, 0.48, 0], normal: [0, 1, 0], kind: 'side' },
        { pos: [0, 0.12, 0], normal: [0, -1, 0], kind: 'side' },
      ];
    case 'truss_t_junction':
      return [
        { pos: [-0.6, 0.5, 0], normal: [-1, 0, 0], kind: 'end' },
        { pos: [0.6, 0.5, 0], normal: [1, 0, 0], kind: 'end' },
        { pos: [0, 0.5, 0.6], normal: [0, 0, 1], kind: 'end' },
        { pos: [0, 0.5 + H, 0], normal: [0, 1, 0], kind: 'side' },
        { pos: [0, 0.5 - H, 0], normal: [0, -1, 0], kind: 'side' },
      ];
    case 'truss_cross_4way':
      return [
        { pos: [-0.6, 0.5, 0], normal: [-1, 0, 0], kind: 'end' },
        { pos: [0.6, 0.5, 0], normal: [1, 0, 0], kind: 'end' },
        { pos: [0, 0.5, -0.6], normal: [0, 0, -1], kind: 'end' },
        { pos: [0, 0.5, 0.6], normal: [0, 0, 1], kind: 'end' },
      ];
    case 'truss_l_corner_90':
      return [
        { pos: [0, 0, 0], normal: [0, -1, 0], kind: 'end' },
        { pos: [0.85, 0.85, 0], normal: [1, 0, 0], kind: 'end' },
      ];
    case 'truss_octa_ring':
      return [
        { pos: [-2.1, 0.45, 0], normal: [0, 1, 0], kind: 'side' },
        { pos: [2.1, 0.45, 0], normal: [0, 1, 0], kind: 'side' },
        { pos: [0, 0.45, -2.1], normal: [0, 1, 0], kind: 'side' },
        { pos: [0, 0.45, 2.1], normal: [0, 1, 0], kind: 'side' },
      ];
    case 'truss_diamond_frame':
      return [
        { pos: [0, 0.0, 0], normal: [0, -1, 0], kind: 'end' },
        { pos: [0, 3.6, 0], normal: [0, 1, 0], kind: 'end' },
        { pos: [-1.8, 1.8, 0], normal: [-1, 0, 0], kind: 'side' },
        { pos: [1.8, 1.8, 0], normal: [1, 0, 0], kind: 'side' },
      ];
    case 'truss_pyramid_roof':
      return [
        { pos: [-1.95, 0.0, -1.95], normal: [0, -1, 0], kind: 'end' },
        { pos: [1.95, 0.0, -1.95], normal: [0, -1, 0], kind: 'end' },
        { pos: [1.95, 0.0, 1.95], normal: [0, -1, 0], kind: 'end' },
        { pos: [-1.95, 0.0, 1.95], normal: [0, -1, 0], kind: 'end' },
        { pos: [0, 1.8, 0], normal: [0, 1, 0], kind: 'side' },
      ];
    case 'truss_cantilever_arm':
      return [
        { pos: [-1.5, 0.5, 0], normal: [-1, 0, 0], kind: 'end' },
        { pos: [1.5, 0.35, 0], normal: [0, -1, 0], kind: 'side' },
      ];
    case 'truss_spiral_tower':
      return [
        { pos: [0, 0, 0], normal: [0, -1, 0], kind: 'end' },
        { pos: [0, 3.2, 0], normal: [0, 1, 0], kind: 'end' },
      ];
    case 'truss_semi_arch':
      return [
        { pos: [-1.2, 0, 0], normal: [0, -1, 0], kind: 'end' },
        { pos: [1.3, 2.55, 0], normal: [1, 0, 0], kind: 'end' },
      ];
    case 'truss_heavy_spine':
      return [
        { pos: [-2.0, 0.45, 0], normal: [-1, 0, 0], kind: 'end' },
        { pos: [2.0, 0.45, 0], normal: [1, 0, 0], kind: 'end' },
        { pos: [0, 0.85, 0], normal: [0, 1, 0], kind: 'side' },
        { pos: [0, 0.05, 0], normal: [0, -1, 0], kind: 'side' },
      ];
    case 'truss_hinge_book':
      return [
        { pos: [-0.65, 0.35, 0], normal: [-1, 0, 0], kind: 'end' },
        { pos: [0.58, 0.78, 0], normal: [0.707, 0.707, 0], kind: 'end' },
      ];
    case 'truss_star_hub':
      return [
        { pos: [0, 0.45, 0], normal: [0, 1, 0], kind: 'side' },
        { pos: [0, 0.05, 0], normal: [0, -1, 0], kind: 'side' },
      ];
    case 'truss_dome_rib':
      return [
        { pos: [-2.3, 0, 0], normal: [0, -1, 0], kind: 'end' },
        { pos: [2.3, 0, 0], normal: [0, -1, 0], kind: 'end' },
        { pos: [0, 0, -2.3], normal: [0, -1, 0], kind: 'end' },
        { pos: [0, 0, 2.3], normal: [0, -1, 0], kind: 'end' },
      ];
  }
}

export function buildExpandedTrussTemplate(
  type: ExpandedTrussSubType,
  key: string,
  data: VoxelBlock
): BatchedBlockTemplate {
  const alu: THREE.BufferGeometry[] = [];
  const steel: THREE.BufferGeometry[] = [];
  const dark: THREE.BufferGeometry[] = [];
  const canopy: THREE.BufferGeometry[] = [];
  const dims = getExpandedTrussDims(type);

  switch (type) {
    // 1. Triangular F33 Span Beam (equilateral 3-chord with zigzag bracing & conical spigots)
    case 'truss_tri_span': {
      const len = 2.0;
      const r = 0.24;
      const cy = 0.34;
      const triPts: Array<[number, number]> = [
        [cy + r, 0],
        [cy - r * 0.5, -r * 0.866],
        [cy - r * 0.5, r * 0.866],
      ];
      for (const [py, pz] of triPts) {
        addStrut(alu, new THREE.Vector3(-len / 2, py, pz), new THREE.Vector3(len / 2, py, pz), 0.028, 7);
        addCyl(steel, 0.036, 0.026, 0.09, 7, -len / 2 - 0.02, py, pz, 0, 0, Math.PI / 2);
        addCyl(steel, 0.026, 0.036, 0.09, 7, len / 2 + 0.02, py, pz, 0, 0, Math.PI / 2);
      }
      const bays = 8;
      for (let i = 0; i <= bays; i++) {
        const x = -len / 2 + (i / bays) * len;
        if (i === 0 || i === bays || i % 2 === 0) {
          for (let c = 0; c < 3; c++) {
            const [y0, z0] = triPts[c];
            const [y1, z1] = triPts[(c + 1) % 3];
            addStrut(alu, new THREE.Vector3(x, y0, z0), new THREE.Vector3(x, y1, z1), 0.013, 5);
          }
        }
        if (i < bays) {
          const xn = -len / 2 + ((i + 1) / bays) * len;
          for (let c = 0; c < 3; c++) {
            const [y0, z0] = triPts[c];
            const [y1, z1] = triPts[(c + 1) % 3];
            addStrut(
              alu,
              new THREE.Vector3(i % 2 === 0 ? x : xn, y0, z0),
              new THREE.Vector3(i % 2 === 0 ? xn : x, y1, z1),
              0.011,
              5
            );
          }
        }
      }
      break;
    }

    // 2. 2-Chord Ladder Drop Truss (F32 touring ladder bar with diagonal + straight rungs)
    case 'truss_ladder_bar': {
      const len = 2.0;
      const yBot = 0.14;
      const yTop = 0.48;
      addStrut(alu, new THREE.Vector3(-len / 2, yBot, 0), new THREE.Vector3(len / 2, yBot, 0), 0.03, 8);
      addStrut(alu, new THREE.Vector3(-len / 2, yTop, 0), new THREE.Vector3(len / 2, yTop, 0), 0.03, 8);
      for (const sx of [-len / 2, len / 2]) {
        addCyl(steel, 0.04, 0.04, 0.07, 8, sx, yBot, 0, 0, 0, Math.PI / 2);
        addCyl(steel, 0.04, 0.04, 0.07, 8, sx, yTop, 0, 0, 0, Math.PI / 2);
      }
      const rungs = 8;
      for (let i = 0; i <= rungs; i++) {
        const x = -len / 2 + (i / rungs) * len;
        addStrut(alu, new THREE.Vector3(x, yBot, 0), new THREE.Vector3(x, yTop, 0), 0.014, 6);
        if (i < rungs) {
          const xn = -len / 2 + ((i + 1) / rungs) * len;
          addStrut(
            alu,
            new THREE.Vector3(x, i % 2 === 0 ? yBot : yTop, 0),
            new THREE.Vector3(xn, i % 2 === 0 ? yTop : yBot, 0),
            0.011,
            5
          );
        }
      }
      // Twin top half-coupler clamp collars
      for (const cx of [-0.55, 0.55]) {
        addBox(dark, 0.08, 0.09, 0.09, cx, yTop + 0.055, 0);
        addCyl(steel, 0.018, 0.018, 0.11, 6, cx, yTop + 0.11, 0);
      }
      break;
    }

    // 3. 3-Way T-Junction Block
    case 'truss_t_junction': {
      addBoxTrussSpan(alu, steel, new THREE.Vector3(-0.6, 0.5, 0), new THREE.Vector3(0.6, 0.5, 0), 0.22, 0.22, 3, 0.028, 0.012);
      addBoxTrussSpan(alu, steel, new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(0, 0.5, 0.6), 0.22, 0.22, 2, 0.028, 0.012);
      // Machined center steel gusset plates
      addBox(steel, 0.48, 0.028, 0.48, 0, 0.72, 0);
      addBox(steel, 0.48, 0.028, 0.48, 0, 0.28, 0);
      break;
    }

    // 4. 4-Way Cross Grid Node
    case 'truss_cross_4way': {
      addBoxTrussSpan(alu, steel, new THREE.Vector3(-0.6, 0.5, 0), new THREE.Vector3(0.6, 0.5, 0), 0.22, 0.22, 3, 0.028, 0.012);
      addBoxTrussSpan(alu, steel, new THREE.Vector3(0, 0.5, -0.6), new THREE.Vector3(0, 0.5, 0.6), 0.22, 0.22, 3, 0.028, 0.012);
      // Center cross plate + lifting eye lug
      addBox(steel, 0.5, 0.03, 0.5, 0, 0.73, 0);
      addBox(steel, 0.5, 0.03, 0.5, 0, 0.27, 0);
      addCyl(dark, 0.055, 0.055, 0.09, 8, 0, 0.78, 0);
      break;
    }

    // 5. 90° L-Corner Elbow Truss
    case 'truss_l_corner_90': {
      addBoxTrussSpan(alu, steel, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.86, 0), 0.22, 0.22, 2, 0.028, 0.012);
      addBoxTrussSpan(alu, steel, new THREE.Vector3(0, 0.86, 0), new THREE.Vector3(0.86, 0.86, 0), 0.22, 0.22, 2, 0.028, 0.012);
      // Inner mitered steel corner brace
      addStrut(steel, new THREE.Vector3(0.22, 0.3, -0.22), new THREE.Vector3(0.56, 0.64, -0.22), 0.022, 6);
      addStrut(steel, new THREE.Vector3(0.22, 0.3, 0.22), new THREE.Vector3(0.56, 0.64, 0.22), 0.022, 6);
      break;
    }

    // 6. Octagonal Arena Halo Truss (4.4m 8-sided ring with 8 coupler hubs + inner spokes)
    case 'truss_octa_ring': {
      const R = 2.15;
      const sides = 8;
      const y = 0.28;
      const verts: THREE.Vector3[] = [];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 + Math.PI / 8;
        verts.push(new THREE.Vector3(Math.cos(a) * R, y, Math.sin(a) * R));
      }
      for (let i = 0; i < sides; i++) {
        const p0 = verts[i];
        const p1 = verts[(i + 1) % sides];
        addBoxTrussSpan(alu, steel, p0, p1, 0.19, 0.19, 4, 0.026, 0.011, true);
        // Corner junction collar cylinder
        addCyl(steel, 0.22, 0.22, 0.44, 8, p0.x, y, p0.z);
        addBox(dark, 0.09, 0.1, 0.09, p0.x, y + 0.26, p0.z);
      }
      // Subtle steel suspension bridle crossbars
      for (let i = 0; i < 4; i++) {
        const p0 = verts[i * 2];
        const p1 = verts[(i * 2 + 4) % 8];
        addStrut(steel, new THREE.Vector3(p0.x, y + 0.14, p0.z), new THREE.Vector3(p1.x, y + 0.14, p1.z), 0.014, 5);
      }
      addCyl(steel, 0.26, 0.26, 0.18, 10, 0, y + 0.14, 0);
      break;
    }

    // 7. Diamond Portal Truss Frame (3.6m vertical 45° diamond centerpiece)
    case 'truss_diamond_frame': {
      const R = 1.78;
      const cy = 1.85;
      const top = new THREE.Vector3(0, cy + R, 0);
      const right = new THREE.Vector3(R, cy, 0);
      const bot = new THREE.Vector3(0, cy - R + 0.12, 0);
      const left = new THREE.Vector3(-R, cy, 0);
      addBoxTrussSpan(alu, steel, bot, right, 0.18, 0.18, 5, 0.026, 0.011);
      addBoxTrussSpan(alu, steel, right, top, 0.18, 0.18, 5, 0.026, 0.011);
      addBoxTrussSpan(alu, steel, top, left, 0.18, 0.18, 5, 0.026, 0.011);
      addBoxTrussSpan(alu, steel, left, bot, 0.18, 0.18, 5, 0.026, 0.011);
      // Corner junction cubes
      for (const p of [top, right, bot, left]) {
        addBox(steel, 0.42, 0.42, 0.42, p.x, p.y, p.z, 0, 0, Math.PI / 4);
      }
      // Heavy grounded steel saddle base
      addBox(steel, 1.5, 0.08, 0.9, 0, 0.04, 0);
      addStrut(dark, new THREE.Vector3(-0.62, 0.08, 0), new THREE.Vector3(-0.35, 0.52, 0), 0.032, 6);
      addStrut(dark, new THREE.Vector3(0.62, 0.08, 0), new THREE.Vector3(0.35, 0.52, 0), 0.032, 6);
      break;
    }

    // 8. Pyramid Canopy Roof Truss (4m x 4m 4-slope pitched festival roof + optional canopy)
    case 'truss_pyramid_roof': {
      const H = 1.95;
      const yBase = 0.22;
      const apex = new THREE.Vector3(0, 1.75, 0);
      const corners = [
        new THREE.Vector3(-H, yBase, -H),
        new THREE.Vector3(H, yBase, -H),
        new THREE.Vector3(H, yBase, H),
        new THREE.Vector3(-H, yBase, H),
      ];
      for (let i = 0; i < 4; i++) {
        const c0 = corners[i];
        const c1 = corners[(i + 1) % 4];
        addBoxTrussSpan(alu, steel, c0, c1, 0.16, 0.16, 6, 0.024, 0.01);
        addBoxTrussSpan(alu, steel, c0, apex, 0.14, 0.14, 5, 0.022, 0.009);
        addBox(steel, 0.42, 0.42, 0.42, c0.x, yBase, c0.z);
      }
      // Apex machined hub + lightning finial
      addCyl(steel, 0.28, 0.36, 0.28, 8, 0, 1.75, 0);
      addCyl(alu, 0.018, 0.03, 0.35, 6, 0, 2.02, 0);
      if (data.whiteCanopy !== false) {
        const pyrGeo = new THREE.ConeGeometry(H * 1.44, 1.48, 4, 1, true);
        _euler.set(0, Math.PI / 4, 0);
        _quat.setFromEuler(_euler);
        _mid.set(0, 1.12, 0);
        _mat4.compose(_mid, _quat, _one);
        canopy.push(prepGeo(pyrGeo, _mat4));
      }
      break;
    }

    // 9. Heavy Cantilever Outrigger Boom (3m tapered PA/video boom + diagonal tie-rod)
    case 'truss_cantilever_arm': {
      addBoxTrussSpan(alu, steel, new THREE.Vector3(-1.48, 0.5, 0), new THREE.Vector3(1.48, 0.5, 0), 0.22, 0.22, 7, 0.028, 0.011);
      // Heavy rear vertical king-post mast + flange plate
      addBox(steel, 0.08, 1.25, 0.62, -1.5, 0.62, 0);
      addBoxTrussSpan(alu, steel, new THREE.Vector3(-1.32, 0.08, 0), new THREE.Vector3(-1.32, 1.18, 0), 0.16, 0.16, 3, 0.024, 0.01, false);
      // Dual diagonal tension steel tie-rods from mast top to boom tip
      for (const sz of [-0.18, 0.18]) {
        addStrut(steel, new THREE.Vector3(-1.32, 1.18, sz), new THREE.Vector3(1.28, 0.72, sz), 0.018, 6);
        addCyl(dark, 0.032, 0.032, 0.18, 6, 0.0, 0.95, sz, 0, 0, Math.PI / 2 - 0.18);
      }
      // Under-slung shackle pickup bar at tip
      addBox(dark, 0.45, 0.07, 0.36, 1.22, 0.24, 0);
      addCyl(steel, 0.035, 0.035, 0.14, 8, 1.32, 0.16, 0, Math.PI / 2, 0, 0);
      break;
    }

    // 10. Twisted Helix Totem Tower (3.2m sculptural twisted-chord aluminum totem)
    case 'truss_spiral_tower': {
      // Heavy steel baseplate + top fixture plate
      addBox(steel, 0.88, 0.06, 0.88, 0, 0.03, 0);
      addBox(dark, 0.62, 0.05, 0.62, 0, 0.085, 0);
      addBox(steel, 0.68, 0.05, 0.68, 0, 3.18, 0);

      const segs = 16;
      const H = 3.12;
      const R = 0.26;
      const totalTwist = Math.PI * 0.75; // 135° graceful helical twist
      const ringPts = (s: number): THREE.Vector3[] => {
        const t = s / segs;
        const y = 0.08 + t * H;
        const angOff = t * totalTwist;
        const rHere = R * (1 - 0.14 * Math.sin(t * Math.PI));
        return [0, 1, 2, 3].map((c) => {
          const a = angOff + (c * Math.PI) / 2 + Math.PI / 4;
          return new THREE.Vector3(Math.cos(a) * rHere, y, Math.sin(a) * rHere);
        });
      };

      let prev = ringPts(0);
      for (let s = 1; s <= segs; s++) {
        const curr = ringPts(s);
        for (let c = 0; c < 4; c++) {
          addStrut(alu, prev[c], curr[c], 0.026, 6);
          addStrut(alu, curr[c], curr[(c + 1) % 4], 0.011, 5);
          addStrut(alu, prev[c], curr[(c + 1) % 4], 0.01, 5);
        }
        if (s % 4 === 0) {
          for (let c = 0; c < 4; c++) {
            addCyl(steel, 0.035, 0.035, 0.05, 6, curr[c].x, curr[c].y, curr[c].z);
          }
        }
        prev = curr;
      }
      break;
    }

    // 11. Quarter-Arc Swept Leg (2.8m 90° sweeping stadium arch segment)
    case 'truss_semi_arch': {
      const segs = 8;
      const R = 2.45;
      const ox = 1.25;
      const oy = 0.08;
      addBox(steel, 0.72, 0.07, 0.72, ox - R, 0.035, 0);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segs; i++) {
        const a = Math.PI - (i / segs) * (Math.PI / 2);
        pts.push(new THREE.Vector3(ox + Math.cos(a) * R, oy + Math.sin(a) * R, 0));
      }
      for (let i = 0; i < segs; i++) {
        addBoxTrussSpan(alu, steel, pts[i], pts[i + 1], 0.19, 0.19, 2, 0.026, 0.011, i === 0 || i === segs - 1);
      }
      break;
    }

    // 12. HD Heavy-Duty Spine Truss (4m deep 0.8m stadium mothergrid with double-X lacing)
    case 'truss_heavy_spine': {
      const len = 4.0;
      const hw = 0.28;
      const yBot = 0.08;
      const yTop = 0.84;
      const chords: Array<[number, number]> = [
        [yBot, -hw],
        [yBot, hw],
        [yTop, hw],
        [yTop, -hw],
      ];
      for (const [py, pz] of chords) {
        addStrut(alu, new THREE.Vector3(-len / 2, py, pz), new THREE.Vector3(len / 2, py, pz), 0.038, 8);
        addCyl(steel, 0.05, 0.05, 0.12, 8, -len / 2 + 0.05, py, pz, 0, 0, Math.PI / 2);
        addCyl(steel, 0.05, 0.05, 0.12, 8, len / 2 - 0.05, py, pz, 0, 0, Math.PI / 2);
      }
      const bays = 8;
      for (let i = 0; i <= bays; i++) {
        const x = -len / 2 + (i / bays) * len;
        for (let c = 0; c < 4; c++) {
          const [y0, z0] = chords[c];
          const [y1, z1] = chords[(c + 1) % 4];
          addStrut(alu, new THREE.Vector3(x, y0, z0), new THREE.Vector3(x, y1, z1), 0.016, 6);
        }
        if (i < bays) {
          const xn = -len / 2 + ((i + 1) / bays) * len;
          // Double-X bracing on tall vertical sides for authentic stadium mothergrid silhouette
          for (const sz of [-hw, hw]) {
            addStrut(alu, new THREE.Vector3(x, yBot, sz), new THREE.Vector3(xn, yTop, sz), 0.014, 5);
            addStrut(alu, new THREE.Vector3(x, yTop, sz), new THREE.Vector3(xn, yBot, sz), 0.014, 5);
          }
          // Zigzag on top & bottom planes
          for (const sy of [yBot, yTop]) {
            addStrut(
              alu,
              new THREE.Vector3(x, sy, i % 2 === 0 ? -hw : hw),
              new THREE.Vector3(xn, sy, i % 2 === 0 ? hw : -hw),
              0.013,
              5
            );
          }
        }
      }
      // End fork-end steel plates
      for (const ex of [-len / 2, len / 2]) {
        addBox(steel, 0.04, yTop - yBot + 0.06, hw * 2 + 0.06, ex, (yTop + yBot) / 2, 0);
      }
      break;
    }

    // 13. 45° Hinged Book-Corner
    case 'truss_hinge_book': {
      addBoxTrussSpan(alu, steel, new THREE.Vector3(-0.68, 0.32, 0), new THREE.Vector3(0.0, 0.32, 0), 0.21, 0.21, 2, 0.027, 0.011);
      addBoxTrussSpan(alu, steel, new THREE.Vector3(0.06, 0.36, 0), new THREE.Vector3(0.62, 0.86, 0), 0.21, 0.21, 2, 0.027, 0.011);
      // Dual heavy clevis hinge pins & plates
      for (const sz of [-0.21, 0.21]) {
        addCyl(dark, 0.052, 0.052, 0.11, 10, 0.02, 0.54, sz, Math.PI / 2, 0, 0);
        addCyl(steel, 0.022, 0.022, 0.16, 8, 0.02, 0.54, sz, Math.PI / 2, 0, 0);
        addCyl(dark, 0.052, 0.052, 0.11, 10, 0.04, 0.12, sz, Math.PI / 2, 0, 0);
        addCyl(steel, 0.022, 0.022, 0.16, 8, 0.04, 0.12, sz, Math.PI / 2, 0, 0);
      }
      break;
    }

    // 14. 5-Point Star Overhead Grid (4.6m dramatic festival star truss pod)
    case 'truss_star_hub': {
      const outerR = 2.3;
      const innerR = 0.92;
      const y = 0.26;
      const starPts: THREE.Vector3[] = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        starPts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      }
      for (let i = 0; i < 10; i++) {
        addBoxTrussSpan(alu, steel, starPts[i], starPts[(i + 1) % 10], 0.14, 0.15, 3, 0.022, 0.009, false);
        addCyl(steel, i % 2 === 0 ? 0.16 : 0.19, i % 2 === 0 ? 0.16 : 0.19, 0.34, 8, starPts[i].x, y, starPts[i].z);
      }
      // Inner pentagon stiffening ring
      for (let i = 0; i < 5; i++) {
        const p0 = starPts[i * 2 + 1];
        const p1 = starPts[((i + 1) % 5) * 2 + 1];
        addStrut(steel, new THREE.Vector3(p0.x, y, p0.z), new THREE.Vector3(p1.x, y, p1.z), 0.022, 6);
      }
      addCyl(dark, 0.22, 0.22, 0.22, 10, 0, y, 0);
      break;
    }

    // 15. Geodesic Dome Rib Canopy (4.8m intersecting dual-arch geodesic dome frame)
    case 'truss_dome_rib': {
      const R = 2.35;
      const peakH = 2.05;
      const steps = 8;
      // 2 perpendicular primary arched box-truss ribs + 2 diagonal steel secondary ribs
      for (const yaw of [0, Math.PI / 2]) {
        const ribPts: THREE.Vector3[] = [];
        for (let i = 0; i <= steps; i++) {
          const t = (i / steps) * 2 - 1; // -1..1
          const localX = t * R;
          const localY = Math.sqrt(Math.max(0, 1 - t * t)) * peakH + 0.08;
          ribPts.push(
            new THREE.Vector3(
              localX * Math.cos(yaw),
              localY,
              localX * Math.sin(yaw)
            )
          );
        }
        for (let i = 0; i < steps; i++) {
          addBoxTrussSpan(alu, steel, ribPts[i], ribPts[i + 1], 0.14, 0.14, 2, 0.022, 0.009, false);
        }
      }
      // Mid-height & base octagonal perimeter tension rings
      for (const level of [
        { r: R, y: 0.16, rad: 0.026 },
        { r: R * 0.72, y: peakH * 0.68, rad: 0.02 },
      ]) {
        for (let i = 0; i < 12; i++) {
          const a0 = (i / 12) * Math.PI * 2;
          const a1 = ((i + 1) / 12) * Math.PI * 2;
          addStrut(
            alu,
            new THREE.Vector3(Math.cos(a0) * level.r, level.y, Math.sin(a0) * level.r),
            new THREE.Vector3(Math.cos(a1) * level.r, level.y, Math.sin(a1) * level.r),
            level.rad,
            6
          );
        }
      }
      // Crown apex hub + 4 corner steel shoes
      addCyl(steel, 0.34, 0.38, 0.28, 12, 0, peakH + 0.08, 0);
      for (const [fx, fz] of [
        [-R, 0],
        [R, 0],
        [0, -R],
        [0, R],
      ]) {
        addBox(steel, 0.45, 0.08, 0.45, fx, 0.04, fz);
      }
      break;
    }
  }

  return finalizeExpandedTemplate(
    key,
    [
      { mat: SHARED_ALUMINUM_TRUSS_MAT, geos: alu },
      { mat: SHARED_STEEL_MAT, geos: steel },
      { mat: SHARED_DARK_MAT, geos: dark },
      { mat: SHARED_CANOPY_WHITE_MAT, geos: canopy },
    ],
    dims.w,
    dims.h,
    dims.d
  );
}
