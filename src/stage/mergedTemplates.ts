import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isExpandedTrussType, type BlockType, type VoxelBlock } from '../types/stage';
import { buildExpandedTrussTemplate } from './trussExpansion';
import {
  SHARED_ALUMINUM_TRUSS_MAT,
  SHARED_BODY_MAT,
  SHARED_BRASS_MAT,
  SHARED_BRUSHED_ALU_MAT,
  SHARED_CANOPY_WHITE_MAT,
  SHARED_DARK_MAT,
  SHARED_HEATSINK_MAT,
  SHARED_HEX_GRILLE_MAT,
  SHARED_MOJO_ALU_MAT,
  SHARED_MOJO_PIN_MAT,
  SHARED_MOJO_TREAD_MAT,
  SHARED_POLYUREA_MAT,
  SHARED_POWDER_COAT_MAT,
  SHARED_SPEAKER_LED_MAT,
  SHARED_STAGE_DECK_MAT,
  SHARED_STEEL_MAT,
} from './sharedMaterials';

export interface BatchedLayerTemplate {
  material: THREE.Material;
  geometry: THREE.BufferGeometry;
}

export interface BatchedBlockTemplate {
  key: string;
  layers: BatchedLayerTemplate[];
  localBox: THREE.Box3;
  hitCenter: [number, number, number];
  boxW: number;
  boxH: number;
  boxD: number;
}

const templateCache = new Map<string, BatchedBlockTemplate>();

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _uAxis = new THREE.Vector3();
const _vAxis = new THREE.Vector3();
const _ref = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _euler = new THREE.Euler();
const _scaleVec = new THREE.Vector3(1, 1, 1);

const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _cA = new THREE.Vector3();
const _cB = new THREE.Vector3();
const _cC = new THREE.Vector3();
const _cD = new THREE.Vector3();

function prepareGeo(geo: THREE.BufferGeometry, matrix?: THREE.Matrix4): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (matrix) g.applyMatrix4(matrix);
  for (const attrName of Object.keys(g.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
      g.deleteAttribute(attrName);
    }
  }
  if (!g.attributes.normal) {
    g.computeVertexNormals();
  }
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

function mergeList(geos: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  if (geos.length === 0) return null;
  if (geos.length === 1) return geos[0];
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  return merged;
}

function pushTransformedBox(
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
  const geo = new THREE.BoxGeometry(w, h, d);
  _euler.set(rx, ry, rz);
  _quat.setFromEuler(_euler);
  _mid.set(px, py, pz);
  _mat4.compose(_mid, _quat, _scaleVec);
  list.push(prepareGeo(geo, _mat4));
}

function pushTransformedCyl(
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
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, segs);
  _euler.set(rx, ry, rz);
  _quat.setFromEuler(_euler);
  _mid.set(px, py, pz);
  _mat4.compose(_mid, _quat, _scaleVec);
  list.push(prepareGeo(geo, _mat4));
}

function pushStrut(
  list: THREE.BufferGeometry[],
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  radialSegments = 7
) {
  _dir.copy(b).sub(a);
  const len = _dir.length();
  if (len < 0.005) return;
  _dir.divideScalar(len);
  _mid.copy(a).add(b).multiplyScalar(0.5);
  _quat.setFromUnitVectors(_up, _dir);
  _mat4.compose(_mid, _quat, _scaleVec);
  const geo = new THREE.CylinderGeometry(radius, radius, len, radialSegments);
  list.push(prepareGeo(geo, _mat4));
}

function pushOpenBoxTrussSpan(
  list: THREE.BufferGeometry[],
  pStart: THREE.Vector3,
  pEnd: THREE.Vector3,
  halfWidth: number,
  bays: number,
  chordRadius = 0.032,
  braceRadius = 0.014
) {
  _dir.copy(pEnd).sub(pStart);
  const totalLen = _dir.length();
  if (totalLen < 0.01) return;
  _dir.divideScalar(totalLen);

  if (Math.abs(_dir.y) > 0.92) {
    _ref.set(0, 0, 1);
  } else {
    _ref.set(0, 1, 0);
  }
  _uAxis.crossVectors(_dir, _ref).normalize();
  _vAxis.crossVectors(_dir, _uAxis).normalize();

  const signs: Array<[number, number]> = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];

  for (const [su, sv] of signs) {
    _cA.copy(pStart).addScaledVector(_uAxis, su * halfWidth).addScaledVector(_vAxis, sv * halfWidth);
    _cB.copy(pEnd).addScaledVector(_uAxis, su * halfWidth).addScaledVector(_vAxis, sv * halfWidth);
    pushStrut(list, _cA, _cB, chordRadius, 8);
  }

  const safeBays = Math.max(1, bays);
  for (let b = 0; b <= safeBays; b++) {
    const t0 = b / safeBays;
    _p0.copy(pStart).lerp(pEnd, t0);

    if (b === 0 || b === safeBays) {
      for (let f = 0; f < 4; f++) {
        const [su0, sv0] = signs[f];
        const [su1, sv1] = signs[(f + 1) % 4];
        _cA.copy(_p0).addScaledVector(_uAxis, su0 * halfWidth).addScaledVector(_vAxis, sv0 * halfWidth);
        _cB.copy(_p0).addScaledVector(_uAxis, su1 * halfWidth).addScaledVector(_vAxis, sv1 * halfWidth);
        pushStrut(list, _cA, _cB, braceRadius * 1.25, 6);
      }
    }

    if (b < safeBays) {
      const t1 = (b + 1) / safeBays;
      _p1.copy(pStart).lerp(pEnd, t1);
      for (let f = 0; f < 4; f++) {
        const [su0, sv0] = signs[f];
        const [su1, sv1] = signs[(f + 1) % 4];
        const flip = (b + f) % 2 === 0;
        const fromBase = flip ? _p0 : _p1;
        const toBase = flip ? _p1 : _p0;

        _cA.copy(fromBase).addScaledVector(_uAxis, su0 * halfWidth).addScaledVector(_vAxis, sv0 * halfWidth);
        _cB.copy(toBase).addScaledVector(_uAxis, su1 * halfWidth).addScaledVector(_vAxis, sv1 * halfWidth);
        pushStrut(list, _cA, _cB, braceRadius, 5);

        _cC.copy(toBase).addScaledVector(_uAxis, su0 * halfWidth).addScaledVector(_vAxis, sv0 * halfWidth);
        _cD.copy(fromBase).addScaledVector(_uAxis, su1 * halfWidth).addScaledVector(_vAxis, sv1 * halfWidth);
        pushStrut(list, _cC, _cD, braceRadius * 0.9, 5);
      }
    }
  }
}

function finalizeTemplate(
  key: string,
  layerInputs: Array<{ material: THREE.Material; geos: THREE.BufferGeometry[] }>,
  boxW: number,
  boxH: number,
  boxD: number,
  hitCenterY?: number
): BatchedBlockTemplate {
  const layers: BatchedLayerTemplate[] = [];
  const localBox = new THREE.Box3();

  for (const inp of layerInputs) {
    const merged = mergeList(inp.geos);
    if (merged) {
      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      if (merged.boundingBox) {
        localBox.union(merged.boundingBox);
      }
      layers.push({ material: inp.material, geometry: merged });
    }
  }

  if (localBox.isEmpty()) {
    localBox.set(
      new THREE.Vector3(-boxW / 2, 0, -boxD / 2),
      new THREE.Vector3(boxW / 2, boxH, boxD / 2)
    );
  }

  const tmpl: BatchedBlockTemplate = {
    key,
    layers,
    localBox,
    hitCenter: [0, hitCenterY ?? boxH / 2, 0],
    boxW,
    boxH,
    boxD,
  };
  templateCache.set(key, tmpl);
  return tmpl;
}

export function getBatchKeyForBlock(data: VoxelBlock): string | null {
  switch (data.type) {
    case 'truss_vertical':
      return data.gy <= 0.05 ? 'truss_vertical_base' : 'truss_vertical_air';
    case 'truss_horizontal':
      return `truss_horizontal_${data.trussLen ?? 1}`;
    case 'truss_corner':
      return 'truss_corner';
    case 'truss_arch':
      return 'truss_arch';
    case 'truss_gable':
      return data.whiteCanopy !== false ? 'truss_gable_canopy' : 'truss_gable_open';
    case 'truss_flybar':
      return 'truss_flybar';
    case 'truss_circle_ring':
      return 'truss_circle_ring';
    case 'truss_hex_pod':
      return 'truss_hex_pod';
    case 'truss_curved_wing':
      return 'truss_curved_wing';
    case 'mojo_barrier':
      return 'mojo_barrier';
    case 'stage_block': {
      const shape = data.shape ?? 'cube';
      const w = data.scaleW ?? 1;
      const h = data.scaleH ?? 1;
      return `stage_${shape}_${w}_${h}`;
    }
    case 'stage_roof':
      return 'stage_roof';
    case 'chain_hoist':
      return 'chain_hoist';
    case 'line_array':
      return 'line_array';
    case 'subwoofer':
      return 'subwoofer';
    case 'monitor_wedge':
      return 'monitor_wedge';
    default:
      if (isExpandedTrussType(data.type)) {
        if (data.type === 'truss_pyramid_roof') {
          return data.whiteCanopy !== false ? 'truss_pyramid_roof_canopy' : 'truss_pyramid_roof_open';
        }
        return data.type;
      }
      return null;
  }
}

export function isBatchedStaticBlockType(type: BlockType): boolean {
  return (
    type === 'truss_vertical' ||
    type === 'truss_horizontal' ||
    type === 'truss_corner' ||
    type === 'truss_arch' ||
    type === 'truss_gable' ||
    type === 'truss_flybar' ||
    type === 'truss_circle_ring' ||
    type === 'truss_hex_pod' ||
    type === 'truss_curved_wing' ||
    type === 'mojo_barrier' ||
    type === 'stage_block' ||
    type === 'stage_roof' ||
    type === 'chain_hoist' ||
    type === 'line_array' ||
    type === 'subwoofer' ||
    type === 'monitor_wedge' ||
    isExpandedTrussType(type)
  );
}

export function getOrBuildBatchedTemplate(data: VoxelBlock): BatchedBlockTemplate | null {
  const key = getBatchKeyForBlock(data);
  if (!key) return null;
  const cached = templateCache.get(key);
  if (cached) return cached;

  if (isExpandedTrussType(data.type)) {
    const tmpl = buildExpandedTrussTemplate(data.type, key, data);
    templateCache.set(key, tmpl);
    return tmpl;
  }

  if (data.type === 'truss_vertical') {
    const isBase = data.gy <= 0.05;
    const aluGeos: THREE.BufferGeometry[] = [];
    const steelGeos: THREE.BufferGeometry[] = [];

    if (isBase) {
      pushTransformedBox(steelGeos, 0.82, 0.055, 0.82, 0, 0.028, 0);
      for (const [ox, oz] of [
        [-0.48, -0.48],
        [0.48, -0.48],
        [-0.48, 0.48],
        [0.48, 0.48],
      ]) {
        pushTransformedCyl(steelGeos, 0.075, 0.085, 0.04, 10, ox, 0.02, oz);
        pushStrut(
          steelGeos,
          new THREE.Vector3(ox * 0.45, 0.32, oz * 0.45),
          new THREE.Vector3(ox, 0.04, oz),
          0.022,
          7
        );
        pushStrut(
          steelGeos,
          new THREE.Vector3(0, 0.04, 0),
          new THREE.Vector3(ox, 0.04, oz),
          0.02,
          7
        );
      }
    }

    pushOpenBoxTrussSpan(
      aluGeos,
      new THREE.Vector3(0, isBase ? 0.06 : 0.0, 0),
      new THREE.Vector3(0, 1.0, 0),
      0.24,
      2
    );

    return finalizeTemplate(
      key,
      [
        { material: SHARED_ALUMINUM_TRUSS_MAT, geos: aluGeos },
        { material: SHARED_STEEL_MAT, geos: steelGeos },
      ],
      1,
      1,
      1
    );
  }

  if (data.type === 'truss_horizontal') {
    const len = data.trussLen ?? 1;
    const aluGeos: THREE.BufferGeometry[] = [];
    pushOpenBoxTrussSpan(
      aluGeos,
      new THREE.Vector3(-len / 2, 0.5, 0),
      new THREE.Vector3(len / 2, 0.5, 0),
      0.24,
      len * 2
    );
    return finalizeTemplate(key, [{ material: SHARED_ALUMINUM_TRUSS_MAT, geos: aluGeos }], len, 1, 1);
  }

  if (data.type === 'truss_corner') {
    const aluGeos: THREE.BufferGeometry[] = [];
    const h = 0.24;
    const cy = 0.5;
    const corners = [
      new THREE.Vector3(-h, cy - h, -h),
      new THREE.Vector3(h, cy - h, -h),
      new THREE.Vector3(h, cy - h, h),
      new THREE.Vector3(-h, cy - h, h),
      new THREE.Vector3(-h, cy + h, -h),
      new THREE.Vector3(h, cy + h, -h),
      new THREE.Vector3(h, cy + h, h),
      new THREE.Vector3(-h, cy + h, h),
    ];
    const edges: Array<[number, number]> = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    for (const [a, b] of edges) {
      pushStrut(aluGeos, corners[a], corners[b], 0.032, 8);
    }
    const faceDiags: Array<[number, number]> = [
      [0, 5], [1, 4],
      [3, 6], [2, 7],
      [1, 6], [2, 5],
      [0, 7], [3, 4],
      [4, 6], [5, 7],
      [0, 2], [1, 3],
    ];
    for (const [a, b] of faceDiags) {
      pushStrut(aluGeos, corners[a], corners[b], 0.014, 5);
    }
    for (const [sx, sy] of [[-h, -h], [h, -h], [h, h], [-h, h]]) {
      for (const dirSign of [-1, 1]) {
        pushTransformedCyl(aluGeos, 0.022, 0.032, 0.06, 7, dirSign * (h + 0.002), cy + sy, sx, 0, 0, Math.PI / 2);
        pushTransformedCyl(aluGeos, 0.022, 0.032, 0.06, 7, sx, cy + dirSign * (h + 0.002), sy);
        pushTransformedCyl(aluGeos, 0.022, 0.032, 0.06, 7, sx, cy + sy, dirSign * (h + 0.002), Math.PI / 2, 0, 0);
      }
    }
    return finalizeTemplate(key, [{ material: SHARED_ALUMINUM_TRUSS_MAT, geos: aluGeos }], 1, 1, 1);
  }

  if (data.type === 'truss_arch') {
    const aluGeos: THREE.BufferGeometry[] = [];
    const steelGeos: THREE.BufferGeometry[] = [];
    const halfW = 0.2;
    const radius = 1.65;
    const legTopY = 1.15;

    for (const sideX of [-radius, radius]) {
      pushTransformedBox(steelGeos, 0.65, 0.05, 0.65, sideX, 0.025, 0);
      pushOpenBoxTrussSpan(
        aluGeos,
        new THREE.Vector3(sideX, 0.05, 0),
        new THREE.Vector3(sideX, legTopY, 0),
        halfW,
        2,
        0.028,
        0.012
      );
    }

    const SEGS = 10;
    for (let s = 0; s < SEGS; s++) {
      const a0 = Math.PI - (s / SEGS) * Math.PI;
      const a1 = Math.PI - ((s + 1) / SEGS) * Math.PI;
      const rIn = radius - halfW;
      const rOut = radius + halfW;
      const ring0 = [
        new THREE.Vector3(Math.cos(a0) * rIn, legTopY + Math.sin(a0) * rIn, -halfW),
        new THREE.Vector3(Math.cos(a0) * rOut, legTopY + Math.sin(a0) * rOut, -halfW),
        new THREE.Vector3(Math.cos(a0) * rOut, legTopY + Math.sin(a0) * rOut, halfW),
        new THREE.Vector3(Math.cos(a0) * rIn, legTopY + Math.sin(a0) * rIn, halfW),
      ];
      const ring1 = [
        new THREE.Vector3(Math.cos(a1) * rIn, legTopY + Math.sin(a1) * rIn, -halfW),
        new THREE.Vector3(Math.cos(a1) * rOut, legTopY + Math.sin(a1) * rOut, -halfW),
        new THREE.Vector3(Math.cos(a1) * rOut, legTopY + Math.sin(a1) * rOut, halfW),
        new THREE.Vector3(Math.cos(a1) * rIn, legTopY + Math.sin(a1) * rIn, halfW),
      ];
      for (let f = 0; f < 4; f++) {
        pushStrut(aluGeos, ring0[f], ring1[f], 0.028, 7);
        const nf = (f + 1) % 4;
        pushStrut(aluGeos, ring0[f], ring1[nf], 0.012, 5);
        pushStrut(aluGeos, ring0[nf], ring1[f], 0.012, 5);
      }
    }

    return finalizeTemplate(
      key,
      [
        { material: SHARED_ALUMINUM_TRUSS_MAT, geos: aluGeos },
        { material: SHARED_STEEL_MAT, geos: steelGeos },
      ],
      4,
      3,
      1
    );
  }

  if (data.type === 'truss_gable') {
    const aluGeos: THREE.BufferGeometry[] = [];
    const canopyGeos: THREE.BufferGeometry[] = [];
    const halfW = 0.16;
    const eaveY = 0.35;
    const peakY = 1.55;
    const zFront = 0.78;
    const zBack = -0.78;

    for (const zPos of [zFront, zBack]) {
      pushOpenBoxTrussSpan(
        aluGeos,
        new THREE.Vector3(-1.95, eaveY, zPos),
        new THREE.Vector3(0, peakY, zPos),
        halfW,
        3,
        0.024,
        0.011
      );
      pushOpenBoxTrussSpan(
        aluGeos,
        new THREE.Vector3(0, peakY, zPos),
        new THREE.Vector3(1.95, eaveY, zPos),
        halfW,
        3,
        0.024,
        0.011
      );
      pushOpenBoxTrussSpan(
        aluGeos,
        new THREE.Vector3(-1.95, eaveY, zPos),
        new THREE.Vector3(1.95, eaveY, zPos),
        halfW * 0.85,
        4,
        0.022,
        0.01
      );
    }

    for (const [px, py] of [
      [-1.9, eaveY],
      [0, peakY],
      [1.9, eaveY],
    ]) {
      pushOpenBoxTrussSpan(
        aluGeos,
        new THREE.Vector3(px, py, zBack),
        new THREE.Vector3(px, py, zFront),
        halfW * 0.8,
        2,
        0.022,
        0.01
      );
    }

    if (data.whiteCanopy !== false) {
      const slopeLen = Math.hypot(2.05, peakY - eaveY);
      const slopeAngle = Math.atan2(peakY - eaveY, 2.05);
      pushTransformedBox(
        canopyGeos,
        slopeLen,
        0.035,
        2.02,
        -1.0,
        (eaveY + peakY) / 2 + 0.17,
        0,
        0,
        0,
        slopeAngle
      );
      pushTransformedBox(
        canopyGeos,
        slopeLen,
        0.035,
        2.02,
        1.0,
        (eaveY + peakY) / 2 + 0.17,
        0,
        0,
        0,
        -slopeAngle
      );
    }

    return finalizeTemplate(
      key,
      [
        { material: SHARED_ALUMINUM_TRUSS_MAT, geos: aluGeos },
        { material: SHARED_CANOPY_WHITE_MAT, geos: canopyGeos },
      ],
      4,
      1.8,
      2
    );
  }

  if (data.type === 'truss_flybar') {
    const aluGeos: THREE.BufferGeometry[] = [];
    const steelGeos: THREE.BufferGeometry[] = [];

    pushTransformedBox(steelGeos, 0.14, 0.62, 0.62, -0.92, 0.62, 0);
    pushOpenBoxTrussSpan(
      aluGeos,
      new THREE.Vector3(-0.88, 0.62, 0),
      new THREE.Vector3(0.95, 0.62, 0),
      0.2,
      3,
      0.028,
      0.012
    );
    pushStrut(
      aluGeos,
      new THREE.Vector3(-0.85, 0.96, 0),
      new THREE.Vector3(0.82, 0.65, 0),
      0.02,
      7
    );
    const shackleGeo = new THREE.TorusGeometry(0.08, 0.022, 8, 14);
    _mat4.makeTranslation(0.78, 0.34, 0);
    steelGeos.push(prepareGeo(shackleGeo, _mat4));
    pushTransformedBox(steelGeos, 0.36, 0.06, 0.44, 0.78, 0.22, 0);

    return finalizeTemplate(
      key,
      [
        { material: SHARED_ALUMINUM_TRUSS_MAT, geos: aluGeos },
        { material: SHARED_STEEL_MAT, geos: steelGeos },
      ],
      2,
      1,
      1
    );
  }

  if (data.type === 'truss_circle_ring') {
    const aluGeos: THREE.BufferGeometry[] = [];
    const steelGeos: THREE.BufferGeometry[] = [];
    const radius = 1.85;
    const halfW = 0.2;
    const rIn = radius - halfW;
    const rOut = radius + halfW;
    const yBot = 0.05;
    const yTop = 0.45;
    const SEGS = 16;

    for (let s = 0; s < SEGS; s++) {
      const a0 = (s / SEGS) * Math.PI * 2;
      const a1 = ((s + 1) / SEGS) * Math.PI * 2;
      const ring0 = [
        new THREE.Vector3(Math.cos(a0) * rIn, yBot, Math.sin(a0) * rIn),
        new THREE.Vector3(Math.cos(a0) * rOut, yBot, Math.sin(a0) * rOut),
        new THREE.Vector3(Math.cos(a0) * rOut, yTop, Math.sin(a0) * rOut),
        new THREE.Vector3(Math.cos(a0) * rIn, yTop, Math.sin(a0) * rIn),
      ];
      const ring1 = [
        new THREE.Vector3(Math.cos(a1) * rIn, yBot, Math.sin(a1) * rIn),
        new THREE.Vector3(Math.cos(a1) * rOut, yBot, Math.sin(a1) * rOut),
        new THREE.Vector3(Math.cos(a1) * rOut, yTop, Math.sin(a1) * rOut),
        new THREE.Vector3(Math.cos(a1) * rIn, yTop, Math.sin(a1) * rIn),
      ];
      for (let f = 0; f < 4; f++) {
        pushStrut(aluGeos, ring0[f], ring1[f], 0.03, 7);
        const nf = (f + 1) % 4;
        pushStrut(aluGeos, ring0[f], ring0[nf], 0.015, 5);
        pushStrut(aluGeos, ring0[f], ring1[nf], 0.013, 5);
        pushStrut(aluGeos, ring0[nf], ring1[f], 0.013, 5);
      }
    }

    // 4 Cardinal steel rigging shackle brackets + tie-ring collars
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const px = Math.cos(a) * radius;
      const pz = Math.sin(a) * radius;
      pushTransformedBox(steelGeos, 0.24, 0.07, 0.44, px, yTop + 0.04, pz, 0, -a, 0);
      const lug = new THREE.TorusGeometry(0.068, 0.018, 7, 12);
      _euler.set(0, -a, 0);
      _quat.setFromEuler(_euler);
      _mid.set(px, yTop + 0.13, pz);
      _mat4.compose(_mid, _quat, _scaleVec);
      steelGeos.push(prepareGeo(lug, _mat4));
    }

    return finalizeTemplate(
      key,
      [
        { material: SHARED_ALUMINUM_TRUSS_MAT, geos: aluGeos },
        { material: SHARED_STEEL_MAT, geos: steelGeos },
      ],
      4.2,
      0.65,
      4.2
    );
  }

  if (data.type === 'truss_hex_pod') {
    const aluGeos: THREE.BufferGeometry[] = [];
    const steelGeos: THREE.BufferGeometry[] = [];
    const radius = 1.65;
    const cy = 0.25;
    const verts: THREE.Vector3[] = [];
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      verts.push(new THREE.Vector3(Math.cos(a) * radius, cy, Math.sin(a) * radius));
    }
    const centerPt = new THREE.Vector3(0, cy, 0);

    for (let k = 0; k < 6; k++) {
      const a = verts[k];
      const b = verts[(k + 1) % 6];
      pushOpenBoxTrussSpan(aluGeos, a, b, 0.17, 3, 0.026, 0.012);
      pushOpenBoxTrussSpan(aluGeos, centerPt, a, 0.14, 2, 0.022, 0.01);

      // Corner steel coupler block + hoisting shackle
      const ang = (k * Math.PI) / 3;
      pushTransformedCyl(steelGeos, 0.21, 0.21, 0.42, 6, a.x, cy, a.z, 0, ang, 0);
      const shackle = new THREE.TorusGeometry(0.06, 0.016, 7, 12);
      _euler.set(0, -ang, 0);
      _quat.setFromEuler(_euler);
      _mid.set(a.x, cy + 0.27, a.z);
      _mat4.compose(_mid, _quat, _scaleVec);
      steelGeos.push(prepareGeo(shackle, _mat4));
    }

    // Center 6-way steel mothergrid hub
    pushTransformedCyl(steelGeos, 0.34, 0.34, 0.44, 6, 0, cy, 0);
    const centerRing = new THREE.TorusGeometry(0.085, 0.022, 8, 14);
    _mat4.makeTranslation(0, cy + 0.29, 0);
    steelGeos.push(prepareGeo(centerRing, _mat4));

    return finalizeTemplate(
      key,
      [
        { material: SHARED_ALUMINUM_TRUSS_MAT, geos: aluGeos },
        { material: SHARED_STEEL_MAT, geos: steelGeos },
      ],
      3.6,
      0.65,
      3.2
    );
  }

  if (data.type === 'truss_curved_wing') {
    const aluGeos: THREE.BufferGeometry[] = [];
    const steelGeos: THREE.BufferGeometry[] = [];
    const halfW = 0.18;

    // Heavy floor baseplate + 4 outrigger pads
    pushTransformedBox(steelGeos, 0.92, 0.06, 0.84, -1.22, 0.03, 0);
    for (const [ox, oz] of [
      [-1.58, -0.34],
      [-0.86, -0.34],
      [-1.58, 0.34],
      [-0.86, 0.34],
    ]) {
      pushTransformedCyl(steelGeos, 0.065, 0.075, 0.045, 10, ox, 0.022, oz);
    }

    const SEGS = 10;
    const rings: THREE.Vector3[][] = [];
    for (let i = 0; i <= SEGS; i++) {
      const t = i / SEGS;
      const cx = -1.22 + 2.55 * Math.pow(t, 1.38);
      const cy = 0.06 + 3.36 * Math.sin(t * Math.PI * 0.5);
      // Tangent derivative
      const dt = 0.01;
      const t2 = Math.min(1, t + dt);
      const t1 = Math.max(0, t - dt);
      const dx = (-1.22 + 2.55 * Math.pow(t2, 1.38)) - (-1.22 + 2.55 * Math.pow(t1, 1.38));
      const dy = (0.06 + 3.36 * Math.sin(t2 * Math.PI * 0.5)) - (0.06 + 3.36 * Math.sin(t1 * Math.PI * 0.5));
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      rings.push([
        new THREE.Vector3(cx - nx * halfW, cy - ny * halfW, -halfW),
        new THREE.Vector3(cx + nx * halfW, cy + ny * halfW, -halfW),
        new THREE.Vector3(cx + nx * halfW, cy + ny * halfW, halfW),
        new THREE.Vector3(cx - nx * halfW, cy - ny * halfW, halfW),
      ]);
    }

    for (let s = 0; s < SEGS; s++) {
      const r0 = rings[s];
      const r1 = rings[s + 1];
      for (let f = 0; f < 4; f++) {
        pushStrut(aluGeos, r0[f], r1[f], 0.028, 7);
        const nf = (f + 1) % 4;
        pushStrut(aluGeos, r0[f], r0[nf], 0.015, 5);
        pushStrut(aluGeos, r0[f], r1[nf], 0.012, 5);
        pushStrut(aluGeos, r0[nf], r1[f], 0.012, 5);
      }
    }
    // End ring cap
    for (let f = 0; f < 4; f++) {
      pushStrut(aluGeos, rings[SEGS][f], rings[SEGS][(f + 1) % 4], 0.016, 5);
    }

    // Top cantilevered head plate + twin rigging shackles
    pushTransformedBox(steelGeos, 0.56, 0.065, 0.52, 1.33, 3.45, 0);
    for (const sz of [-0.14, 0.14]) {
      const sh = new THREE.TorusGeometry(0.055, 0.015, 7, 12);
      _mat4.makeTranslation(1.33, 3.53, sz);
      steelGeos.push(prepareGeo(sh, _mat4));
    }

    return finalizeTemplate(
      key,
      [
        { material: SHARED_ALUMINUM_TRUSS_MAT, geos: aluGeos },
        { material: SHARED_STEEL_MAT, geos: steelGeos },
      ],
      3.2,
      3.6,
      0.8
    );
  }

  if (data.type === 'mojo_barrier') {
    const aluGeos: THREE.BufferGeometry[] = [];
    const treadGeos: THREE.BufferGeometry[] = [];
    const pinGeos: THREE.BufferGeometry[] = [];

    // Kick-plate & lip
    pushTransformedBox(aluGeos, 0.98, 0.042, 0.56, 0, 0.065, 0.28, 0.16, 0, 0);
    pushTransformedBox(treadGeos, 0.98, 0.024, 0.12, 0, 0.014, 0.54);

    // Wall group matrix: translate(0, 0.08, 0.04) * rotateX(0.08)
    const wallMat = new THREE.Matrix4()
      .makeTranslation(0, 0.08, 0.04)
      .multiply(new THREE.Matrix4().makeRotationX(0.08));
    const localMat = new THREE.Matrix4();

    const addWallGeo = (list: THREE.BufferGeometry[], g: THREE.BufferGeometry, px: number, py: number, pz: number) => {
      localMat.makeTranslation(px, py, pz);
      localMat.premultiply(wallMat);
      list.push(prepareGeo(g, localMat));
    };

    addWallGeo(aluGeos, new THREE.BoxGeometry(0.052, 1.0, 0.056), -0.468, 0.5, 0);
    addWallGeo(aluGeos, new THREE.BoxGeometry(0.052, 1.0, 0.056), 0.468, 0.5, 0);
    addWallGeo(aluGeos, new THREE.BoxGeometry(0.98, 0.065, 0.055), 0, 0.04, 0);
    addWallGeo(aluGeos, new THREE.BoxGeometry(0.92, 0.042, 0.045), 0, 0.5, 0);

    const bullnoseGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.99, 10);
    bullnoseGeo.rotateZ(Math.PI / 2);
    addWallGeo(aluGeos, bullnoseGeo, 0, 1.01, 0.02);

    for (let i = 0; i < 9; i++) {
      const x = -0.38 + (i / 8) * 0.76;
      addWallGeo(aluGeos, new THREE.CylinderGeometry(0.011, 0.011, 0.92, 6), x, 0.51, 0);
    }

    for (const sx of [-0.49, 0.49]) {
      for (const py of [0.28, 0.76]) {
        addWallGeo(pinGeos, new THREE.CylinderGeometry(0.022, 0.022, 0.08, 7), sx, py, 0);
      }
    }

    pushTransformedBox(treadGeos, 0.94, 0.042, 0.42, 0, 0.19, -0.25);
    for (const sx of [-0.45, 0.45]) {
      pushTransformedBox(aluGeos, 0.055, 0.04, 0.48, sx, 0.02, -0.24);
      pushTransformedBox(aluGeos, 0.04, 0.78, 0.04, sx, 0.46, -0.22, -0.56, 0, 0);
    }

    return finalizeTemplate(
      key,
      [
        { material: SHARED_MOJO_ALU_MAT, geos: aluGeos },
        { material: SHARED_MOJO_TREAD_MAT, geos: treadGeos },
        { material: SHARED_MOJO_PIN_MAT, geos: pinGeos },
      ],
      1.0,
      1.14,
      1.08,
      0.57
    );
  }

  if (data.type === 'stage_block') {
    const shape = data.shape ?? 'cube';
    const w = data.scaleW ?? 1;
    const h = data.scaleH ?? 1;
    let d = 1;
    if (shape === 'cylinder') d = w;
    else if (shape === 'wedge') d = Math.max(1, w * 0.5);
    else if (shape === 'ramp') d = Math.max(1.4, Math.min(2.4, w * 0.7));
    else if (shape === 'triangle') d = Math.max(1, w * 0.85);

    const darkGeos: THREE.BufferGeometry[] = [];
    const bodyGeos: THREE.BufferGeometry[] = [];
    const aluGeos: THREE.BufferGeometry[] = [];
    const steelGeos: THREE.BufferGeometry[] = [];

    const deckT = Math.min(0.08, h * 0.2);

    if (shape === 'cube') {
      // Phenolic hex-grip StageDex top surface + extruded aluminum perimeter edge rails
      pushTransformedBox(bodyGeos, w - 0.03, deckT, d - 0.03, 0, h - deckT * 0.5, 0);
      const railH = Math.min(0.1, h * 0.25);
      const railY = h - railH * 0.5;
      pushTransformedBox(aluGeos, w, railH, 0.025, 0, railY, d / 2 - 0.0125);
      pushTransformedBox(aluGeos, w, railH, 0.025, 0, railY, -d / 2 + 0.0125);
      pushTransformedBox(aluGeos, 0.025, railH, d - 0.05, -w / 2 + 0.0125, railY, 0);
      pushTransformedBox(aluGeos, 0.025, railH, d - 0.05, w / 2 - 0.0125, railY, 0);

      if (h > 0.36) {
        // Tall StageDex platform: upper under-frame beam + 4 telescopic steel legs + X-bracing + footpads
        const frameH = Math.min(0.14, h * 0.24);
        pushTransformedBox(darkGeos, w - 0.06, frameH, d - 0.06, 0, h - frameH * 0.5 - 0.01, 0);
        const legH = Math.max(0.12, h - frameH);
        const lx = Math.max(0.18, w / 2 - 0.11);
        const lz = Math.max(0.18, d / 2 - 0.11);
        const corners: Array<[number, number]> = [
          [-lx, -lz],
          [lx, -lz],
          [-lx, lz],
          [lx, lz],
        ];
        for (const [cx, cz] of corners) {
          pushTransformedCyl(steelGeos, 0.028, 0.028, legH, 8, cx, legH * 0.5, cz);
          pushTransformedCyl(aluGeos, 0.044, 0.044, 0.05, 8, cx, h - frameH - 0.025, cz);
          pushTransformedCyl(darkGeos, 0.052, 0.056, 0.024, 8, cx, 0.012, cz);
        }
        // Horizontal ledger & diagonal cross-brace tubes when tall enough
        if (legH >= 0.35) {
          const bTop = legH * 0.85;
          const bBot = Math.max(0.08, legH * 0.16);
          pushStrut(steelGeos, _p0.set(-lx, bBot, lz), _p1.set(lx, bTop, lz), 0.013, 6);
          pushStrut(steelGeos, _p0.set(lx, bBot, lz), _p1.set(-lx, bTop, lz), 0.013, 6);
          pushStrut(steelGeos, _p0.set(-lx, bBot, -lz), _p1.set(lx, bTop, -lz), 0.013, 6);
          pushStrut(steelGeos, _p0.set(lx, bBot, -lz), _p1.set(-lx, bTop, -lz), 0.013, 6);
          pushStrut(steelGeos, _p0.set(-lx, bBot, -lz), _p1.set(-lx, bTop, lz), 0.013, 6);
          pushStrut(steelGeos, _p0.set(lx, bBot, -lz), _p1.set(lx, bTop, lz), 0.013, 6);
        }
      } else {
        pushTransformedBox(darkGeos, w - 0.03, Math.max(0.04, h - deckT * 0.5), d - 0.03, 0, (h - deckT * 0.5) * 0.5, 0);
      }
    } else if (shape === 'cylinder') {
      const r = w * 0.49;
      pushTransformedCyl(bodyGeos, r, r, Math.min(0.07, h * 0.18), 24, 0, h - Math.min(0.035, h * 0.09), 0);
      pushTransformedCyl(aluGeos, r + 0.012, r + 0.012, Math.min(0.08, h * 0.2), 24, 0, h - Math.min(0.04, h * 0.1), 0);
      if (h > 0.36) {
        const frameH = Math.min(0.14, h * 0.24);
        pushTransformedCyl(darkGeos, r * 0.94, r * 0.94, frameH, 20, 0, h - frameH * 0.5 - 0.01, 0);
        const legH = Math.max(0.12, h - frameH);
        const lr = r * 0.74;
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
          const cx = Math.cos(a) * lr;
          const cz = Math.sin(a) * lr;
          pushTransformedCyl(steelGeos, 0.026, 0.026, legH, 8, cx, legH * 0.5, cz);
          pushTransformedCyl(darkGeos, 0.048, 0.052, 0.024, 8, cx, 0.012, cz);
        }
      } else {
        pushTransformedCyl(darkGeos, r - 0.01, r - 0.01, h, 24, 0, h / 2, 0);
      }
    } else if (shape === 'wedge') {
      const s = new THREE.Shape();
      const hw = w / 2;
      const hd = d / 2;
      s.moveTo(-hw, -hd);
      s.lineTo(hw, -hd);
      s.quadraticCurveTo(hw * 0.65, hd, 0, hd);
      s.quadraticCurveTo(-hw * 0.65, hd, -hw, -hd);
      const extGeo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 14 });
      extGeo.rotateX(-Math.PI / 2);
      bodyGeos.push(prepareGeo(extGeo));
      pushTransformedBox(aluGeos, w, Math.min(0.07, h * 0.2), 0.025, 0, h - Math.min(0.035, h * 0.1), -hd + 0.012);
    } else if (shape === 'triangle') {
      const s = new THREE.Shape();
      const hw = w / 2;
      const hd = d / 2;
      s.moveTo(-hw, -hd);
      s.lineTo(hw, -hd);
      s.lineTo(0, hd);
      s.closePath();
      const extGeo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
      extGeo.rotateX(-Math.PI / 2);
      bodyGeos.push(prepareGeo(extGeo));
      pushTransformedBox(aluGeos, w, Math.min(0.07, h * 0.2), 0.025, 0, h - Math.min(0.035, h * 0.1), -hd + 0.012);
    } else if (shape === 'ramp') {
      const steps = h <= 0.6 ? 3 : h <= 1.2 ? 4 : 6;
      const stepH = h / steps;
      const stepD = d / steps;
      for (let i = 0; i < steps; i++) {
        const curH = stepH * (i + 1);
        const cz = d / 2 - stepD * (i + 0.5);
        pushTransformedBox(
          i % 2 === 0 ? darkGeos : bodyGeos,
          w - 0.02,
          curH,
          stepD + 0.01,
          0,
          curH / 2,
          cz
        );
        // Brushed aluminum stair-step nosing strip for grip & visibility
        pushTransformedBox(aluGeos, w, 0.022, 0.032, 0, curH - 0.01, cz + stepD * 0.45);
      }
    }

    return finalizeTemplate(
      key,
      [
        { material: SHARED_DARK_MAT, geos: darkGeos },
        { material: SHARED_STAGE_DECK_MAT, geos: bodyGeos },
        { material: SHARED_BRUSHED_ALU_MAT, geos: aluGeos },
        { material: SHARED_STEEL_MAT, geos: steelGeos },
      ],
      w,
      h,
      d
    );
  }

  if (data.type === 'stage_roof') {
    const aluGeos: THREE.BufferGeometry[] = [];
    const darkGeos: THREE.BufferGeometry[] = [];
    const bodyGeos: THREE.BufferGeometry[] = [];
    for (const zOff of [-0.9, 0.9]) pushTransformedBox(aluGeos, 2.0, 0.16, 0.16, 0, 0.12, zOff);
    for (const xOff of [-0.9, 0.9]) pushTransformedBox(aluGeos, 0.16, 0.16, 1.96, xOff, 0.12, 0);
    pushTransformedBox(darkGeos, 2.02, 0.08, 1.08, 0, 0.56, 0.48, 0.28, 0, 0);
    pushTransformedBox(bodyGeos, 2.02, 0.08, 1.08, 0, 0.56, -0.48, -0.28, 0, 0);
    return finalizeTemplate(
      key,
      [
        { material: SHARED_ALUMINUM_TRUSS_MAT, geos: aluGeos },
        { material: SHARED_DARK_MAT, geos: darkGeos },
        { material: SHARED_BODY_MAT, geos: bodyGeos },
      ],
      2,
      0.85,
      2
    );
  }

  if (data.type === 'chain_hoist') {
    const motorGeos: THREE.BufferGeometry[] = [];
    const bodyGeos: THREE.BufferGeometry[] = [];
    const aluGeos: THREE.BufferGeometry[] = [];
    const brassGeos: THREE.BufferGeometry[] = [];
    pushTransformedCyl(motorGeos, 0.18, 0.18, 0.42, 14, 0, 0.45, 0, 0, 0, Math.PI / 2);
    pushTransformedBox(bodyGeos, 0.46, 0.24, 0.24, 0, 0.45, 0);
    pushTransformedCyl(aluGeos, 0.022, 0.022, 0.55, 8, 0, 0.72, 0);
    const hookGeo = new THREE.TorusGeometry(0.08, 0.022, 8, 14, Math.PI * 1.4);
    _mat4.makeTranslation(0, 0.16, 0);
    brassGeos.push(prepareGeo(hookGeo, _mat4));
    return finalizeTemplate(
      key,
      [
        { material: SHARED_HEATSINK_MAT, geos: motorGeos },
        { material: SHARED_POWDER_COAT_MAT, geos: bodyGeos },
        { material: SHARED_BRUSHED_ALU_MAT, geos: aluGeos },
        { material: SHARED_BRASS_MAT, geos: brassGeos },
      ],
      1,
      1,
      1
    );
  }

  if (data.type === 'line_array') {
    const aluGeos: THREE.BufferGeometry[] = [];
    const steelGeos: THREE.BufferGeometry[] = [];
    const polyGeos: THREE.BufferGeometry[] = [];
    const grilleGeos: THREE.BufferGeometry[] = [];
    const darkGeos: THREE.BufferGeometry[] = [];
    const ledGeos: THREE.BufferGeometry[] = [];

    // Heavy-duty Pro Rigging Fly-Frame Bumper (top spreader beam, side rails & shackles)
    pushTransformedBox(steelGeos, 0.84, 0.045, 0.14, 0, 0.94, 0);
    pushTransformedBox(steelGeos, 0.1, 0.055, 0.64, 0, 0.95, 0);
    pushTransformedBox(aluGeos, 0.045, 0.05, 0.56, -0.38, 0.94, 0);
    pushTransformedBox(aluGeos, 0.045, 0.05, 0.56, 0.38, 0.94, 0);
    for (const sz of [-0.22, 0.22]) {
      const shackle = new THREE.TorusGeometry(0.036, 0.011, 6, 10);
      _mat4.makeTranslation(0, 0.985, sz);
      aluGeos.push(prepareGeo(shackle, _mat4));
    }

    const cabMat = new THREE.Matrix4();
    const partMat = new THREE.Matrix4();
    const addCabPart = (
      list: THREE.BufferGeometry[],
      geo: THREE.BufferGeometry,
      px: number,
      py: number,
      pz: number,
      rx = 0,
      ry = 0,
      rz = 0
    ) => {
      _euler.set(rx, ry, rz);
      _quat.setFromEuler(_euler);
      _mid.set(px, py, pz);
      partMat.compose(_mid, _quat, _scaleVec).premultiply(cabMat);
      list.push(prepareGeo(geo, partMat));
    };

    for (let i = 0; i < 4; i++) {
      const angle = i * 0.115;
      cabMat
        .makeRotationX(angle)
        .setPosition(0, 0.78 - i * 0.195, 0.02 + Math.sin(angle) * 0.09);

      // Textured Matte-Black Polyurea Main Cabinet
      addCabPart(polyGeos, new THREE.BoxGeometry(0.76, 0.172, 0.44), 0, 0, 0);
      // Side Bumper Rails + Recessed Carry Handles
      for (const sx of [-0.385, 0.385]) {
        addCabPart(darkGeos, new THREE.BoxGeometry(0.025, 0.095, 0.16), sx, 0, -0.02);
        addCabPart(aluGeos, new THREE.BoxGeometry(0.028, 0.155, 0.065), sx, 0, 0.15);
        // Splay rigging pins
        addCabPart(
          aluGeos,
          new THREE.CylinderGeometry(0.012, 0.012, 0.045, 7),
          sx + (sx > 0 ? 0.016 : -0.016),
          0.045,
          0.16,
          0,
          0,
          Math.PI / 2
        );
      }
      // Perforated Hex-Mesh Steel Front Grille
      addCabPart(grilleGeos, new THREE.BoxGeometry(0.68, 0.148, 0.032), 0, 0, 0.215);
      // Subtle Front & Rear Power/Signal Status LEDs
      addCabPart(ledGeos, new THREE.BoxGeometry(0.024, 0.014, 0.014), 0.31, -0.056, 0.232);
      addCabPart(ledGeos, new THREE.BoxGeometry(0.024, 0.014, 0.014), 0.29, 0.045, -0.224);
    }

    return finalizeTemplate(
      key,
      [
        { material: SHARED_ALUMINUM_TRUSS_MAT, geos: aluGeos },
        { material: SHARED_STEEL_MAT, geos: steelGeos },
        { material: SHARED_POLYUREA_MAT, geos: polyGeos },
        { material: SHARED_HEX_GRILLE_MAT, geos: grilleGeos },
        { material: SHARED_DARK_MAT, geos: darkGeos },
        { material: SHARED_SPEAKER_LED_MAT, geos: ledGeos },
      ],
      1,
      1,
      1
    );
  }

  if (data.type === 'subwoofer') {
    const polyGeos: THREE.BufferGeometry[] = [];
    const darkGeos: THREE.BufferGeometry[] = [];
    const grilleGeos: THREE.BufferGeometry[] = [];
    const aluGeos: THREE.BufferGeometry[] = [];
    const steelGeos: THREE.BufferGeometry[] = [];
    const ledGeos: THREE.BufferGeometry[] = [];

    // Textured Matte-Black Polyurea Dual-18" Touring Enclosure
    pushTransformedBox(polyGeos, 0.94, 0.94, 0.86, 0, 0.47, -0.01);
    // Protective corner bumper rails & acoustic port trim
    for (const bx of [-0.45, 0.45]) {
      pushTransformedBox(darkGeos, 0.06, 0.95, 0.88, bx, 0.47, -0.01);
      // Dual recessed carry handles per side
      for (const hy of [0.28, 0.66]) {
        pushTransformedBox(darkGeos, 0.025, 0.12, 0.22, bx * 1.045, hy, 0);
        pushTransformedBox(aluGeos, 0.018, 0.024, 0.16, bx * 1.055, hy, 0);
      }
      // Side steel rigging link plates & pins
      pushTransformedBox(steelGeos, 0.02, 0.18, 0.09, bx * 1.045, 0.82, 0.34);
      pushTransformedCyl(aluGeos, 0.014, 0.014, 0.05, 7, bx * 1.07, 0.82, 0.34, 0, 0, Math.PI / 2);
    }

    // Recessed Dual 18" Woofer Cones & Aluminum Dustcaps behind Hex Grille
    for (const dy of [0.27, 0.67]) {
      pushTransformedCyl(darkGeos, 0.195, 0.115, 0.075, 16, 0, dy, 0.4, Math.PI / 2, 0, 0);
      const capGeo = new THREE.SphereGeometry(0.062, 10, 6);
      _mat4.makeTranslation(0, dy, 0.422);
      aluGeos.push(prepareGeo(capGeo, _mat4));
    }

    // Perforated Hex-Mesh Steel Front Grille
    pushTransformedBox(grilleGeos, 0.84, 0.78, 0.024, 0, 0.47, 0.434);
    // Bass-reflex vent trim top/bottom
    pushTransformedBox(darkGeos, 0.86, 0.05, 0.05, 0, 0.9, 0.425);
    pushTransformedBox(darkGeos, 0.86, 0.05, 0.05, 0, 0.04, 0.425);

    // Top M20 pole mount socket + Rear Amplifier Plate
    pushTransformedCyl(steelGeos, 0.055, 0.055, 0.02, 12, 0, 0.945, 0);
    pushTransformedBox(steelGeos, 0.46, 0.34, 0.025, 0, 0.42, -0.445);

    // Subtle Front & Rear Green/Blue Power Status LEDs
    pushTransformedBox(ledGeos, 0.032, 0.016, 0.016, 0.38, 0.88, 0.45);
    pushTransformedBox(ledGeos, 0.032, 0.016, 0.016, 0.16, 0.52, -0.462);

    return finalizeTemplate(
      key,
      [
        { material: SHARED_POLYUREA_MAT, geos: polyGeos },
        { material: SHARED_DARK_MAT, geos: darkGeos },
        { material: SHARED_HEX_GRILLE_MAT, geos: grilleGeos },
        { material: SHARED_ALUMINUM_TRUSS_MAT, geos: aluGeos },
        { material: SHARED_STEEL_MAT, geos: steelGeos },
        { material: SHARED_SPEAKER_LED_MAT, geos: ledGeos },
      ],
      1,
      1,
      1
    );
  }

  if (data.type === 'monitor_wedge') {
    const polyGeos: THREE.BufferGeometry[] = [];
    const grilleGeos: THREE.BufferGeometry[] = [];
    const darkGeos: THREE.BufferGeometry[] = [];
    const aluGeos: THREE.BufferGeometry[] = [];
    const ledGeos: THREE.BufferGeometry[] = [];
    const wMat = new THREE.Matrix4().makeRotationX(-0.45).setPosition(0, 0.19, 0);
    polyGeos.push(prepareGeo(new THREE.BoxGeometry(0.76, 0.34, 0.54), wMat));
    const gMat = new THREE.Matrix4().makeTranslation(0, 0.172, 0).premultiply(wMat);
    grilleGeos.push(prepareGeo(new THREE.BoxGeometry(0.68, 0.036, 0.46), gMat));
    for (const sx of [-0.385, 0.385]) {
      const hMat = new THREE.Matrix4().makeTranslation(sx, 0, 0).premultiply(wMat);
      darkGeos.push(prepareGeo(new THREE.BoxGeometry(0.02, 0.12, 0.18), hMat));
      const barMat = new THREE.Matrix4().makeTranslation(sx * 1.02, 0, 0).premultiply(wMat);
      aluGeos.push(prepareGeo(new THREE.BoxGeometry(0.018, 0.024, 0.14), barMat));
    }
    const nlMat = new THREE.Matrix4().makeTranslation(0, -0.02, -0.275).premultiply(wMat);
    aluGeos.push(prepareGeo(new THREE.BoxGeometry(0.16, 0.11, 0.015), nlMat));
    const lMat = new THREE.Matrix4().makeTranslation(0.31, 0.18, 0.21).premultiply(wMat);
    ledGeos.push(prepareGeo(new THREE.BoxGeometry(0.022, 0.012, 0.012), lMat));
    return finalizeTemplate(
      key,
      [
        { material: SHARED_POLYUREA_MAT, geos: polyGeos },
        { material: SHARED_HEX_GRILLE_MAT, geos: grilleGeos },
        { material: SHARED_DARK_MAT, geos: darkGeos },
        { material: SHARED_BRUSHED_ALU_MAT, geos: aluGeos },
        { material: SHARED_SPEAKER_LED_MAT, geos: ledGeos },
      ],
      1,
      1,
      1
    );
  }

  return null;
}
