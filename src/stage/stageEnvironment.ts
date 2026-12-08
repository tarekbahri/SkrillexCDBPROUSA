import * as THREE from 'three';
import {
  GRID_HALF_EXTENT,
  getArenaFloorPreset,
  getArenaSkyMood,
  type ArenaFloorId,
  type ArenaSkyMoodId,
} from '../types/stage';
import {
  createArenaFloorPresetTextures,
  type ArenaFloorTextureSet,
} from './stageTextures';

export interface StageEnvironmentHandle {
  group: THREE.Group;
  floorTarget: THREE.Mesh;
  gridHelper: THREE.GridHelper;
  subGridHelper: THREE.GridHelper;
  setGridVisible: (visible: boolean) => void;
  applyFloorPreset: (presetId: ArenaFloorId) => void;
  applySkyMood: (moodId: ArenaSkyMoodId) => void;
  update: (time: number) => void;
  dispose: () => void;
}

export function buildStageEnvironment(
  maxAnisotropy: number,
  initialFloor: ArenaFloorId = 'arena_marley',
  initialSky: ArenaSkyMoodId = 'night'
): StageEnvironmentHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const texCache = new Map<ArenaFloorId, ArenaFloorTextureSet>();

  const getOrCreateFloorTextures = (presetId: ArenaFloorId): ArenaFloorTextureSet => {
    const existing = texCache.get(presetId);
    if (existing) return existing;
    const preset = getArenaFloorPreset(presetId);
    const created = createArenaFloorPresetTextures(presetId, maxAnisotropy, preset.repeat);
    texCache.set(presetId, created);
    return created;
  };

  let activeFloorId: ArenaFloorId = initialFloor;
  let activeSkyId: ArenaSkyMoodId = initialSky;
  let isWaterAnimated = false;

  const initPreset = getArenaFloorPreset(initialFloor);
  const initTextures = getOrCreateFloorTextures(initialFloor);

  // 1. Dynamic Procedural PBR Arena Ground Floor (10 selectable surfaces: Marley, Grass, Desert, Concrete, Asphalt, Water, Turf, Wood, Snow, Marble)
  // Remember: set material.color to 0xffffff whenever a color map is bound so albedo texture renders true-to-life!
  const floorGeo = new THREE.PlaneGeometry(360, 360);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: initTextures.map,
    roughnessMap: initTextures.roughnessMap,
    bumpMap: initTextures.bumpMap,
    bumpScale: initPreset.bumpScale,
    roughness: initPreset.roughness,
    metalness: initPreset.metalness,
    envMapIntensity: initPreset.envMapIntensity,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0;
  floorMesh.name = 'venue-floor';
  group.add(floorMesh);
  disposables.push(floorGeo, floorMat);

  // 2. Indoor Concert Hall Perimeter Walls (auto-hidden for outdoor grounds/skies so festivals open into horizon fog!)
  const wallsGroup = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x0d0e13,
    roughness: 0.94,
    metalness: 0.06,
  });
  const backWallGeo = new THREE.PlaneGeometry(160, 36);
  const backWall = new THREE.Mesh(backWallGeo, wallMat);
  backWall.position.set(0, 18, -58);

  const sideWallGeo = new THREE.PlaneGeometry(150, 36);
  const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
  leftWall.position.set(-64, 18, 0);
  leftWall.rotation.y = Math.PI / 2;

  const rightWall = new THREE.Mesh(sideWallGeo, wallMat);
  rightWall.position.set(64, 18, 0);
  rightWall.rotation.y = -Math.PI / 2;

  wallsGroup.add(backWall, leftWall, rightWall);
  group.add(wallsGroup);
  disposables.push(wallMat, backWallGeo, sideWallGeo);

  // 3. Subtle Horizon Starfield Dome for Outdoor Night / Twilight / Alpine Festivals
  const starCount = 320;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = ((Math.sin(i * 19.31) * 43758.5453) % 1) * Math.PI * 2;
    const elev = 0.14 + Math.abs((Math.sin(i * 71.17) * 19283.17) % 1) * 0.78;
    const rad = 165;
    starPos[i * 3] = Math.cos(theta) * Math.cos(elev) * rad;
    starPos[i * 3 + 1] = Math.sin(elev) * rad;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(elev) * rad;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xdbeafe,
    size: 1.05,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    fog: false,
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  starPoints.frustumCulled = false;
  starPoints.visible = false;
  group.add(starPoints);
  disposables.push(starGeo, starMat);

  // 4. Builder Mode Snap-Grid (60x60 units; slightly offset above y=0 to avoid Z-fighting)
  const gridSize = GRID_HALF_EXTENT * 2;
  const gridHelper = new THREE.GridHelper(gridSize, gridSize, 0x22d3ee, 0x164e63);
  gridHelper.position.set(0.5, 0.012, 0.5);
  const gridMats = Array.isArray(gridHelper.material)
    ? gridHelper.material
    : [gridHelper.material];
  for (const m of gridMats) {
    m.transparent = true;
    m.opacity = 0.36;
    disposables.push(m);
  }
  disposables.push(gridHelper.geometry);
  group.add(gridHelper);

  const subGridHelper = new THREE.GridHelper(gridSize, 12, 0x38bdf8, 0x0e7490);
  subGridHelper.position.set(0.5, 0.016, 0.5);
  const subMats = Array.isArray(subGridHelper.material)
    ? subGridHelper.material
    : [subGridHelper.material];
  for (const m of subMats) {
    m.transparent = true;
    m.opacity = 0.24;
    disposables.push(m);
  }
  disposables.push(subGridHelper.geometry);
  group.add(subGridHelper);

  const syncOutdoorVisibility = () => {
    const floorPreset = getArenaFloorPreset(activeFloorId);
    const skyMood = getArenaSkyMood(activeSkyId);
    const isOutdoor = floorPreset.outdoor || !skyMood.showIndoorWalls;
    wallsGroup.visible = !isOutdoor;
    wallMat.color.setHex(skyMood.wallColorHex);
    starPoints.visible = isOutdoor;
    // Lower grid opacity slightly on bright snow/sand so realistic ground textures shine through
    const brightFloor = floorPreset.id === 'snow_ice' || floorPreset.id === 'desert_sand';
    for (const m of gridMats) m.opacity = brightFloor ? 0.22 : 0.34;
    for (const m of subMats) m.opacity = brightFloor ? 0.16 : 0.24;
  };

  syncOutdoorVisibility();
  isWaterAnimated = Boolean(initPreset.animatedWater);

  return {
    group,
    floorTarget: floorMesh,
    gridHelper,
    subGridHelper,
    setGridVisible(visible: boolean) {
      gridHelper.visible = visible;
      subGridHelper.visible = visible;
    },
    applyFloorPreset(presetId: ArenaFloorId) {
      if (activeFloorId === presetId && floorMat.map) return;
      activeFloorId = presetId;
      const preset = getArenaFloorPreset(presetId);
      const tex = getOrCreateFloorTextures(presetId);
      floorMat.map = tex.map;
      floorMat.roughnessMap = tex.roughnessMap;
      floorMat.bumpMap = tex.bumpMap;
      floorMat.bumpScale = preset.bumpScale;
      floorMat.roughness = preset.roughness;
      floorMat.metalness = preset.metalness;
      floorMat.envMapIntensity = preset.envMapIntensity;
      floorMat.needsUpdate = true;
      isWaterAnimated = Boolean(preset.animatedWater);
      if (!isWaterAnimated) {
        tex.map.offset.set(0, 0);
        tex.bumpMap.offset.set(0, 0);
        tex.roughnessMap.offset.set(0, 0);
      }
      syncOutdoorVisibility();
    },
    applySkyMood(moodId: ArenaSkyMoodId) {
      activeSkyId = moodId;
      syncOutdoorVisibility();
    },
    update(time: number) {
      if (!isWaterAnimated) return;
      const tex = texCache.get('water_mirror');
      if (!tex) return;
      // Gentle dual-direction shimmer across lagoon mirror water
      const ox = (time * 0.018) % 1;
      const oy = Math.sin(time * 0.22) * 0.04 + ((time * 0.011) % 1);
      tex.map.offset.set(ox, oy);
      tex.bumpMap.offset.set(-ox * 0.85, oy * 1.15);
      tex.roughnessMap.offset.set(ox * 0.6, -oy * 0.7);
    },
    dispose() {
      for (const tex of texCache.values()) {
        tex.map.dispose();
        tex.roughnessMap.dispose();
        tex.bumpMap.dispose();
      }
      texCache.clear();
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
