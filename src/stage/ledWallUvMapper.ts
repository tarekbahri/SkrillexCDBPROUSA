import * as THREE from 'three';
import type { LedMappingMode } from '../types/stage';

export interface LedScreenTarget {
  root: THREE.Object3D;
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  baseAspect: number;
}

const _vWorld = new THREE.Vector3();

function restoreBaseUvs(targets: LedScreenTarget[]): void {
  for (const target of targets) {
    const geo = target.mesh.geometry as THREE.BufferGeometry;
    const uvAttr = geo.attributes.uv as THREE.BufferAttribute | undefined;
    const baseUv = geo.userData?.baseUv as Float32Array | undefined;
    if (uvAttr && baseUv && uvAttr.array.length === baseUv.length) {
      (uvAttr.array as Float32Array).set(baseUv);
      uvAttr.needsUpdate = true;
    }
    if (target.mat.uniforms?.uAspect) {
      target.mat.uniforms.uAspect.value = target.baseAspect;
    }
  }
}

export function remapLedWallTargetsUvs(
  targets: LedScreenTarget[],
  mappingMode: LedMappingMode = 'unified'
): void {
  if (targets.length === 0) return;
  if (mappingMode === 'per_panel' || targets.length <= 1) {
    restoreBaseUvs(targets);
    return;
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const target of targets) {
    target.root.updateWorldMatrix(true, true);
    const geo = target.mesh.geometry as THREE.BufferGeometry;
    const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
    if (!posAttr) continue;
    const mw = target.mesh.matrixWorld;
    for (let i = 0; i < posAttr.count; i++) {
      _vWorld.fromBufferAttribute(posAttr, i).applyMatrix4(mw);
      if (_vWorld.x < minX) minX = _vWorld.x;
      if (_vWorld.x > maxX) maxX = _vWorld.x;
      if (_vWorld.y < minY) minY = _vWorld.y;
      if (_vWorld.y > maxY) maxY = _vWorld.y;
      if (_vWorld.z < minZ) minZ = _vWorld.z;
      if (_vWorld.z > maxZ) maxZ = _vWorld.z;
    }
  }

  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const spanZ = maxZ - minZ;

  const hAxis: 'x' | 'z' | null = spanX >= 0.05 ? 'x' : spanZ >= 0.05 ? 'z' : null;
  const vAxis: 'y' | 'z' | null = spanY >= 0.05 ? 'y' : spanZ >= 0.05 ? 'z' : null;

  if (!hAxis || !vAxis) {
    restoreBaseUvs(targets);
    return;
  }

  const minH = hAxis === 'x' ? minX : minZ;
  const spanH = hAxis === 'x' ? spanX : spanZ;
  const minV = vAxis === 'y' ? minY : minZ;
  const spanV = vAxis === 'y' ? spanY : spanZ;
  const combinedAspect = Math.max(0.25, spanH / Math.max(0.25, spanV));

  for (const target of targets) {
    const geo = target.mesh.geometry as THREE.BufferGeometry;
    const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
    const uvAttr = geo.attributes.uv as THREE.BufferAttribute | undefined;
    if (!posAttr || !uvAttr) continue;
    const mw = target.mesh.matrixWorld;
    for (let i = 0; i < posAttr.count; i++) {
      _vWorld.fromBufferAttribute(posAttr, i).applyMatrix4(mw);
      const hCoord = hAxis === 'x' ? _vWorld.x : _vWorld.z;
      const vCoord = vAxis === 'y' ? _vWorld.y : _vWorld.z;
      const u = THREE.MathUtils.clamp((hCoord - minH) / spanH, 0, 1);
      const v = THREE.MathUtils.clamp((vCoord - minV) / spanV, 0, 1);
      uvAttr.setXY(i, u, v);
    }
    uvAttr.needsUpdate = true;
    if (target.mat.uniforms?.uAspect) {
      target.mat.uniforms.uAspect.value = combinedAspect;
    }
  }
}
