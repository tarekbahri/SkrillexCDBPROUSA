import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface CustomGlbAsset {
  id: string;
  name: string;
  sizeBytes: number;
  prototype: THREE.Group;
  dims: { w: number; h: number; d: number };
}

export interface CustomLogoAsset {
  name: string;
  dataUrl: string;
  texture: THREE.Texture;
  aspect: number;
}

const glbRegistry = new Map<string, CustomGlbAsset>();
let activeLogoAsset: CustomLogoAsset | null = null;
let registryVersion = 0;

export function getCustomAssetsVersion(): number {
  return registryVersion;
}

export function listCustomGlbAssets(): CustomGlbAsset[] {
  return Array.from(glbRegistry.values());
}

export function getCustomGlbAsset(id?: string): CustomGlbAsset | null {
  if (id && glbRegistry.has(id)) return glbRegistry.get(id) ?? null;
  const first = glbRegistry.values().next();
  return first.done ? null : first.value;
}

export function getCustomLogoAsset(): CustomLogoAsset | null {
  return activeLogoAsset;
}

/**
 * Loads a local .glb or .gltf File into an auto-normalized, grounded THREE.Group prototype.
 */
export async function importCustomGlbFile(file: File): Promise<CustomGlbAsset> {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
    throw new Error('Please choose a .glb or .gltf 3D model file.');
  }
  const url = URL.createObjectURL(file);
  const loader = new GLTFLoader();
  try {
    const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });
    const raw = gltf.scene;
    raw.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(raw);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxSpan = Math.max(size.x, size.y, size.z, 0.001);
    const targetSpan = 2.6; // sensible ~2.6m concert stage prop scale
    const scale = targetSpan / maxSpan;

    const proto = new THREE.Group();
    raw.scale.setScalar(scale);
    raw.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    raw.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    proto.add(raw);
    proto.updateMatrixWorld(true);

    const normBox = new THREE.Box3().setFromObject(proto);
    const normSize = new THREE.Vector3();
    normBox.getSize(normSize);

    const id = `glb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const asset: CustomGlbAsset = {
      id,
      name: file.name.replace(/\.(glb|gltf)$/i, '').slice(0, 40),
      sizeBytes: file.size,
      prototype: proto,
      dims: {
        w: Math.max(0.6, Math.round(normSize.x * 100) / 100),
        h: Math.max(0.6, Math.round(normSize.y * 100) / 100),
        d: Math.max(0.6, Math.round(normSize.z * 100) / 100),
      },
    };
    glbRegistry.set(id, asset);
    registryVersion++;
    return asset;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function cloneCustomGlbForStage(id?: string): {
  group: THREE.Group;
  dims: { w: number; h: number; d: number };
  label: string;
} {
  const asset = getCustomGlbAsset(id);
  if (asset) {
    const clone = asset.prototype.clone(true);
    return { group: clone, dims: asset.dims, label: asset.name };
  }
  // Clean holographic plinth fallback if a saved stage references an un-reloaded local GLB
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.75,
    roughness: 0.3,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 1.6), baseMat);
  base.position.y = 0.125;
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0xf472b6,
    wireframe: true,
    transparent: true,
    opacity: 0.75,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), wireMat);
  crystal.position.y = 1.25;
  group.add(base, crystal);
  return { group, dims: { w: 1.6, h: 2.1, d: 1.6 }, label: 'Custom 3D Slot' };
}

/**
 * Loads a transparent PNG / WebP / SVG artist logo image as a crisp Three.js texture.
 */
export async function importCustomLogoFile(file: File): Promise<CustomLogoAsset> {
  if (!file.type.startsWith('image/') && !/\.(png|webp|svg|jpg|jpeg)$/i.test(file.name)) {
    throw new Error('Please choose a PNG, WebP, or SVG logo image.');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read logo image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid logo image file.'));
    el.src = dataUrl;
  });

  if (activeLogoAsset) {
    activeLogoAsset.texture.dispose();
  }

  const texture = new THREE.Texture(img);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;

  const aspect = Math.max(0.35, Math.min(4.5, (img.naturalWidth || 1) / Math.max(1, img.naturalHeight || 1)));
  activeLogoAsset = {
    name: file.name.slice(0, 40),
    dataUrl,
    texture,
    aspect,
  };
  registryVersion++;
  return activeLogoAsset;
}

export function clearCustomLogoAsset(): void {
  if (activeLogoAsset) {
    activeLogoAsset.texture.dispose();
    activeLogoAsset = null;
    registryVersion++;
  }
}
