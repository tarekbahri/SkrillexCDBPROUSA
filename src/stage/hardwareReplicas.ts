import * as THREE from 'three';
import {
  SHARED_ANODIZED_BLACK_MAT,
  SHARED_BRASS_MAT,
  SHARED_BRUSHED_ALU_MAT,
  SHARED_CHROME_REFLECTOR_MAT,
  SHARED_COPPER_MAT,
  SHARED_DARK_MAT,
  SHARED_DICHROIC_GLASS_MAT,
  SHARED_HEATSINK_MAT,
  SHARED_OPTICAL_GLASS_MAT,
  SHARED_POWDER_COAT_MAT,
  SHARED_RUBBER_MAT,
  SHARED_STEEL_MAT,
} from './sharedMaterials';

export type DisposableItem = { dispose: () => void };

// Cached reusable micro-hardware geometries (NEVER added to per-instance disposables)
const _geoCache = new Map<string, THREE.BufferGeometry>();

function cachedGeo(key: string, factory: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = _geoCache.get(key);
  if (!g) {
    g = factory();
    _geoCache.set(key, g);
  }
  return g;
}

const _sharedPowerInMat = new THREE.MeshStandardMaterial({
  color: 0x0284c7,
  roughness: 0.35,
  metalness: 0.25,
});
const _sharedPowerOutMat = new THREE.MeshStandardMaterial({
  color: 0xe2e8f0,
  roughness: 0.35,
  metalness: 0.25,
});
const _sharedEtherMat = new THREE.MeshStandardMaterial({
  color: 0x10b981,
  roughness: 0.35,
  metalness: 0.45,
});
const _sharedValveRedMat = new THREE.MeshStandardMaterial({
  color: 0xdc2626,
  roughness: 0.38,
  metalness: 0.42,
});
const _sharedGaugeFaceMat = new THREE.MeshStandardMaterial({
  color: 0xf8fafc,
  emissive: 0x1e293b,
  emissiveIntensity: 0.25,
  roughness: 0.32,
  metalness: 0.1,
});

/**
 * Creates a chamfered/beveled box chassis centered at origin.
 */
export function createBeveledChassisGeometry(
  w: number,
  h: number,
  d: number,
  bevel = 0.014
): THREE.BufferGeometry {
  const b = Math.min(bevel, w * 0.18, h * 0.22, d * 0.18);
  const iw = Math.max(0.01, w - b * 2);
  const ih = Math.max(0.01, h - b * 2);
  const id = Math.max(0.01, d - b * 2);

  const shape = new THREE.Shape();
  const hw = iw * 0.5;
  const hd = id * 0.5;
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: ih,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: b,
    bevelThickness: b,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

/**
 * Creates a sculpted tapering moving-head yoke arm oriented along +Y from y=0 to y=height.
 */
export function createSculptedYokeArmGeometry(
  width: number,
  height: number,
  depth: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hwBot = width * 0.5;
  const hwTop = width * 0.36;
  shape.moveTo(-hwBot, 0);
  shape.lineTo(hwBot, 0);
  shape.bezierCurveTo(hwBot * 1.05, height * 0.36, hwTop * 1.15, height * 0.72, hwTop, height);
  shape.arc(0, 0, hwTop, 0, Math.PI, false);
  shape.bezierCurveTo(-hwTop * 1.15, height * 0.72, -hwBot * 1.05, height * 0.36, -hwBot, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, depth * 0.78),
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: Math.min(0.01, depth * 0.12),
    bevelThickness: Math.min(0.01, depth * 0.12),
  });
  // Extrude runs along +Z; center Z and rotate Y so arm profile faces outward/inward cleanly
  geo.translate(0, 0, -Math.max(0.02, depth * 0.78) * 0.5);
  geo.rotateY(Math.PI / 2);
  return geo;
}

/**
 * Attaches realistic Omega quick-lock brackets + aluminum half-coupler C-clamps + safety cable loop.
 */
export function attachRiggingClamps(
  parent: THREE.Object3D,
  xPositions: number[],
  y: number,
  z: number,
  _disposables?: DisposableItem[],
  pointingDown = true
): void {
  const omegaGeo = cachedGeo('omega_bar', () => new THREE.BoxGeometry(0.036, 0.016, 0.11));
  const clampCGeo = cachedGeo(
    'c_clamp_ring',
    () => new THREE.TorusGeometry(0.028, 0.0085, 6, 12, Math.PI * 1.48)
  );
  const screwGeo = cachedGeo('clamp_bolt', () => new THREE.CylinderGeometry(0.006, 0.006, 0.036, 8));
  const knobGeo = cachedGeo('clamp_wing', () => new THREE.BoxGeometry(0.028, 0.009, 0.009));
  const safetyGeo = cachedGeo(
    'safety_cable_loop',
    () => new THREE.TorusGeometry(0.042, 0.0028, 5, 14, Math.PI * 1.15)
  );

  const dir = pointingDown ? -1 : 1;

  for (const x of xPositions) {
    const bracket = new THREE.Mesh(omegaGeo, SHARED_BRUSHED_ALU_MAT);
    bracket.position.set(x, y + dir * 0.008, z);
    parent.add(bracket);

    const clamp = new THREE.Mesh(clampCGeo, SHARED_ALUMINUM_TRUSS_MAT_REF());
    clamp.rotation.y = Math.PI / 2;
    clamp.rotation.z = pointingDown ? -Math.PI * 0.74 : Math.PI * 0.26;
    clamp.position.set(x, y + dir * 0.04, z);
    parent.add(clamp);

    const bolt = new THREE.Mesh(screwGeo, SHARED_STEEL_MAT);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(x + 0.034, y + dir * 0.04, z);
    parent.add(bolt);

    const wing = new THREE.Mesh(knobGeo, SHARED_BRASS_MAT);
    wing.position.set(x + 0.052, y + dir * 0.04, z);
    parent.add(wing);
  }

  // Braided steel safety wire loop near center
  const safety = new THREE.Mesh(safetyGeo, SHARED_STEEL_MAT);
  safety.position.set(0, y + dir * 0.025, z - 0.03);
  safety.rotation.x = Math.PI * 0.16;
  parent.add(safety);
}

function SHARED_ALUMINUM_TRUSS_MAT_REF() {
  return SHARED_BRUSHED_ALU_MAT;
}

/**
 * Attaches an authentic rear Neutrik connector bay (PowerCON TRUE1 Blue/White, 5-pin XLR, EtherCON).
 */
export function attachRearNeutrikPanel(
  parent: THREE.Object3D,
  panelW: number,
  y: number,
  backZ: number,
  _disposables?: DisposableItem[],
  scale = 1
): void {
  const plateGeo = cachedGeo('neutrik_plate', () => new THREE.BoxGeometry(1, 1, 1));
  const socketGeo = cachedGeo('neutrik_socket', () => new THREE.CylinderGeometry(0.015, 0.015, 0.016, 10));
  const pinHoleGeo = cachedGeo('neutrik_inner', () => new THREE.CylinderGeometry(0.009, 0.009, 0.018, 8));

  const pw = Math.min(panelW, 0.24 * scale);
  const ph = 0.068 * scale;

  const plate = new THREE.Mesh(plateGeo, SHARED_ANODIZED_BLACK_MAT);
  plate.scale.set(pw, ph, 0.012);
  plate.position.set(0, y, backZ);
  parent.add(plate);

  const offsets = [-0.36, -0.14, 0.1, 0.34];
  const mats = [_sharedPowerInMat, _sharedPowerOutMat, SHARED_STEEL_MAT, _sharedEtherMat];
  for (let i = 0; i < offsets.length; i++) {
    const sx = offsets[i] * pw;
    const sock = new THREE.Mesh(socketGeo, mats[i]);
    sock.rotation.x = Math.PI / 2;
    sock.scale.setScalar(scale);
    sock.position.set(sx, y, backZ - 0.006);
    parent.add(sock);

    const inner = new THREE.Mesh(pinHoleGeo, SHARED_DARK_MAT);
    inner.rotation.x = Math.PI / 2;
    inner.scale.setScalar(scale);
    inner.position.set(sx, y, backZ - 0.008);
    parent.add(inner);
  }
}

/**
 * Attaches a recessed chrome parabolic reflector cone, bolted aluminum bezel ring,
 * and curved convex glass optical dome on moving heads, beam projectors, or blinders.
 */
export function attachOpticalReflectorLens(
  parent: THREE.Object3D,
  radius: number,
  x: number,
  y: number,
  z: number,
  rotX = Math.PI / 2,
  dichroic = false,
  disposables?: DisposableItem[]
): { dome: THREE.Mesh; reflector: THREE.Mesh } {
  const dishGeo = cachedGeo('parabolic_dish_unit', () => {
    const pts = [
      new THREE.Vector2(0.08, -0.45),
      new THREE.Vector2(0.45, -0.34),
      new THREE.Vector2(0.76, -0.16),
      new THREE.Vector2(0.96, 0.02),
    ];
    return new THREE.LatheGeometry(pts, 16);
  });
  const bezelGeo = cachedGeo('optical_bezel_unit', () => new THREE.TorusGeometry(1.0, 0.09, 8, 20));
  const fresnelRingGeo = cachedGeo('fresnel_ring_unit', () => new THREE.TorusGeometry(0.62, 0.032, 6, 16));
  const domeGeo = cachedGeo(
    'optical_dome_unit',
    () => new THREE.SphereGeometry(0.95, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.44)
  );

  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  holder.rotation.x = rotX;
  parent.add(holder);

  const reflector = new THREE.Mesh(dishGeo, SHARED_CHROME_REFLECTOR_MAT);
  reflector.scale.setScalar(radius);
  holder.add(reflector);

  const bezel = new THREE.Mesh(bezelGeo, SHARED_BRUSHED_ALU_MAT);
  bezel.rotation.x = Math.PI / 2;
  bezel.scale.setScalar(radius * 0.98);
  bezel.position.y = radius * 0.04;
  holder.add(bezel);

  const fresnel = new THREE.Mesh(fresnelRingGeo, SHARED_STEEL_MAT);
  fresnel.rotation.x = Math.PI / 2;
  fresnel.scale.setScalar(radius);
  fresnel.position.y = -radius * 0.08;
  holder.add(fresnel);

  const dome = new THREE.Mesh(domeGeo, dichroic ? SHARED_DICHROIC_GLASS_MAT : SHARED_OPTICAL_GLASS_MAT);
  dome.scale.set(radius, radius * 0.45, radius);
  dome.position.y = -radius * 0.08;
  holder.add(dome);

  // Subtle 4-bolt bezel rivets
  const boltGeo = cachedGeo('bezel_bolt', () => new THREE.CylinderGeometry(0.06, 0.06, 0.08, 6));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const b = new THREE.Mesh(boltGeo, SHARED_STEEL_MAT);
    b.scale.setScalar(radius);
    b.position.set(Math.cos(a) * radius * 0.96, radius * 0.06, Math.sin(a) * radius * 0.96);
    holder.add(b);
  }

  void disposables;
  return { dome, reflector };
}

/**
 * Attaches physical extruded CNC cooling fins onto a housing surface.
 */
export function attachHeatsinkFins(
  parent: THREE.Object3D,
  width: number,
  finHeight: number,
  depth: number,
  count: number,
  x: number,
  y: number,
  z: number,
  vertical = false
): void {
  const finGeo = cachedGeo('unit_fin_box', () => new THREE.BoxGeometry(1, 1, 1));
  const finThick = Math.min(0.008, (vertical ? width : depth) / (count * 2.2));
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    const fin = new THREE.Mesh(finGeo, SHARED_HEATSINK_MAT);
    if (vertical) {
      fin.scale.set(finThick, finHeight, depth);
      fin.position.set(x + t * (width - finThick * 2), y, z);
    } else {
      fin.scale.set(width, finHeight, finThick);
      fin.position.set(x, y, z + t * (depth - finThick * 2));
    }
    parent.add(fin);
  }
}

/**
 * Attaches a brass pressurized gauge dial, shutoff valve wheel, and braided high-pressure hose
 * for Pyro, Flame, Cryo CO2, and Haze units.
 */
export function attachPressureManifold(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  disposables: DisposableItem[],
  hoseDropY = -0.18
): void {
  const brassStemGeo = cachedGeo('gauge_stem', () => new THREE.CylinderGeometry(0.012, 0.014, 0.045, 10));
  const gaugeBodyGeo = cachedGeo('gauge_body', () => new THREE.CylinderGeometry(0.036, 0.036, 0.022, 16));
  const gaugeFaceGeo = cachedGeo('gauge_face', () => new THREE.CircleGeometry(0.029, 14));
  const needleGeo = cachedGeo('gauge_needle', () => new THREE.BoxGeometry(0.003, 0.02, 0.002));
  const valveWheelGeo = cachedGeo('valve_wheel', () => new THREE.TorusGeometry(0.024, 0.0045, 6, 12));

  const stem = new THREE.Mesh(brassStemGeo, SHARED_BRASS_MAT);
  stem.position.set(x, y + 0.02, z);
  parent.add(stem);

  const body = new THREE.Mesh(gaugeBodyGeo, SHARED_BRASS_MAT);
  body.rotation.x = Math.PI / 2;
  body.position.set(x, y + 0.05, z);
  parent.add(body);

  const face = new THREE.Mesh(gaugeFaceGeo, _sharedGaugeFaceMat);
  face.position.set(x, y + 0.05, z + 0.012);
  parent.add(face);

  const needle = new THREE.Mesh(needleGeo, _sharedValveRedMat);
  needle.rotation.z = -Math.PI * 0.25;
  needle.position.set(x + 0.005, y + 0.054, z + 0.014);
  parent.add(needle);

  const valve = new THREE.Mesh(valveWheelGeo, _sharedValveRedMat);
  valve.rotation.y = Math.PI / 2;
  valve.position.set(x + 0.048, y + 0.012, z);
  parent.add(valve);

  // Braided stainless intake hose curving down into base
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x - 0.015, y, z),
    new THREE.Vector3(x - 0.055, y + hoseDropY * 0.45, z - 0.02),
    new THREE.Vector3(x - 0.02, y + hoseDropY, z - 0.045),
  ]);
  const hoseGeo = new THREE.TubeGeometry(curve, 10, 0.011, 7, false);
  disposables.push(hoseGeo);
  const hose = new THREE.Mesh(hoseGeo, SHARED_STEEL_MAT);
  parent.add(hose);
}

/**
 * Adds corner shock-mount rubber bumpers and recessed spring carry handles onto touring boxes.
 */
export function attachTouringSideHandles(
  parent: THREE.Object3D,
  halfWidth: number,
  y: number,
  z: number
): void {
  const recessGeo = cachedGeo('handle_recess', () => new THREE.BoxGeometry(0.016, 0.055, 0.11));
  const barGeo = cachedGeo('handle_bar', () => new THREE.CylinderGeometry(0.007, 0.007, 0.095, 8));
  for (const sx of [-1, 1]) {
    const recess = new THREE.Mesh(recessGeo, SHARED_DARK_MAT);
    recess.position.set(sx * (halfWidth - 0.004), y, z);
    parent.add(recess);

    const bar = new THREE.Mesh(barGeo, SHARED_RUBBER_MAT);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(sx * (halfWidth + 0.008), y, z);
    parent.add(bar);
  }
}

export {
  SHARED_ANODIZED_BLACK_MAT,
  SHARED_BRASS_MAT,
  SHARED_BRUSHED_ALU_MAT,
  SHARED_CHROME_REFLECTOR_MAT,
  SHARED_COPPER_MAT,
  SHARED_POWDER_COAT_MAT,
  SHARED_RUBBER_MAT,
};
