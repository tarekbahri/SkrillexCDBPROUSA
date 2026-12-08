import * as THREE from 'three';
import type { VoxelBlock } from '../types/stage';
import {
  SHARED_UNIT_BOX_GEO,
  SHARED_UNIT_WIRE_GEO,
} from './sharedMaterials';
import type { VoxelBlockInstance } from './fixtureBuilders';

const _glowColor = new THREE.Color();

function attachScenicHitbox(
  root: THREE.Group,
  id: string,
  w: number,
  h: number,
  d: number
) {
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitBox = new THREE.Mesh(SHARED_UNIT_BOX_GEO, hitMat);
  hitBox.scale.set(w, h, d);
  hitBox.position.set(0, h / 2, 0);
  hitBox.userData.blockId = id;
  hitBox.userData.isCollider = true;
  hitBox.userData.excludeFromBounds = true;
  root.add(hitBox);

  const wireMat = new THREE.LineBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.95,
  });
  const highlightWire = new THREE.LineSegments(SHARED_UNIT_WIRE_GEO, wireMat);
  highlightWire.scale.set(w * 1.02, h * 1.02, d * 1.02);
  highlightWire.position.set(0, h / 2, 0);
  highlightWire.visible = false;
  highlightWire.userData.excludeFromBounds = true;
  root.add(highlightWire);

  return { hitBox, highlightWire, hitMat, wireMat };
}

/**
 * Colossal Prehistoric Horned Skull Monolith ("Lost Lands" festival aesthetic)
 * Composite multi-part procedural sculpture (~2.4m W x 2.7m H x 2.2m D) with matte volcanic
 * basalt, weathered ivory-bone cranium, bronze trim, and power/audio-reactive glowing eye sockets.
 */
export function buildSkullMonument(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x1e2028,
    roughness: 0.88,
    metalness: 0.08,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0x9c8e78,
    roughness: 0.64,
    metalness: 0.06,
  });
  const fangMat = new THREE.MeshStandardMaterial({
    color: 0xd6cbb8,
    roughness: 0.42,
    metalness: 0.08,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x8f6632,
    roughness: 0.34,
    metalness: 0.72,
  });
  const cavityMat = new THREE.MeshStandardMaterial({
    color: 0x090a0e,
    roughness: 0.92,
    metalness: 0.04,
  });
  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: 0x2a1408,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.25,
    metalness: 0.1,
  });

  disposables.push(stoneMat, boneMat, fangMat, bronzeMat, cavityMat, eyeGlowMat);

  // 1. Stepped Volcanic Basalt Plinth Base (grounded at y = 0)
  const plinthLowerGeo = new THREE.BoxGeometry(2.15, 0.32, 1.95);
  const plinthLower = new THREE.Mesh(plinthLowerGeo, stoneMat);
  plinthLower.position.set(0, 0.16, 0);

  const plinthUpperGeo = new THREE.BoxGeometry(1.72, 0.28, 1.56);
  const plinthUpper = new THREE.Mesh(plinthUpperGeo, stoneMat);
  plinthUpper.position.set(0, 0.46, 0.04);

  const altarRuneGeo = new THREE.BoxGeometry(1.42, 0.06, 0.08);
  const altarRune = new THREE.Mesh(altarRuneGeo, eyeGlowMat);
  altarRune.position.set(0, 0.46, 0.83);

  // 2. Neck Spine Column & Sculpted Lower Mandible Jaw
  const neckGeo = new THREE.CylinderGeometry(0.46, 0.62, 0.56, 8);
  const neck = new THREE.Mesh(neckGeo, stoneMat);
  neck.position.set(0, 0.86, -0.18);

  const jawGeo = new THREE.BoxGeometry(0.92, 0.28, 1.18);
  const jaw = new THREE.Mesh(jawGeo, boneMat);
  jaw.position.set(0, 0.96, 0.28);
  jaw.rotation.x = 0.08;

  // 3. Massive Sculpted Cranium + Cheekbones + Snout Bridge
  const craniumGeo = new THREE.DodecahedronGeometry(0.68, 1);
  const cranium = new THREE.Mesh(craniumGeo, boneMat);
  cranium.scale.set(1.06, 0.94, 1.08);
  cranium.position.set(0, 1.62, -0.02);

  const snoutGeo = new THREE.BoxGeometry(0.84, 0.44, 0.88);
  const snout = new THREE.Mesh(snoutGeo, boneMat);
  snout.position.set(0, 1.38, 0.54);
  snout.rotation.x = 0.14;

  const browRidgeGeo = new THREE.BoxGeometry(1.16, 0.18, 0.48);
  const browRidge = new THREE.Mesh(browRidgeGeo, boneMat);
  browRidge.position.set(0, 1.84, 0.36);
  browRidge.rotation.x = 0.16;

  // 4. Triceratops/Ceratopsian Crown Shield Frill behind cranium with Bronze Medallions
  const frillGeo = new THREE.CylinderGeometry(1.08, 0.86, 0.18, 9, 1, false, -Math.PI * 0.42, Math.PI * 0.84);
  const frill = new THREE.Mesh(frillGeo, boneMat);
  frill.rotation.set(Math.PI * 0.36, 0, 0);
  frill.position.set(0, 2.08, -0.44);

  const frillTrimGeo = new THREE.TorusGeometry(0.98, 0.045, 6, 14, Math.PI * 0.92);
  const frillTrim = new THREE.Mesh(frillTrimGeo, bronzeMat);
  frillTrim.position.set(0, 2.08, -0.34);
  frillTrim.rotation.set(-0.22, 0, -Math.PI * 0.46 + Math.PI * 0.5);

  // 5. Recessed Dark Eye Sockets & Emissive Glowing Cores
  const socketGeo = new THREE.SphereGeometry(0.22, 10, 8);
  const eyeCoreGeo = new THREE.SphereGeometry(0.145, 10, 8);
  for (const sx of [-1, 1] as const) {
    const socket = new THREE.Mesh(socketGeo, cavityMat);
    socket.scale.set(1.05, 0.88, 0.72);
    socket.position.set(sx * 0.36, 1.62, 0.52);
    socket.rotation.y = sx * 0.28;

    const eyeCore = new THREE.Mesh(eyeCoreGeo, eyeGlowMat);
    eyeCore.scale.set(1.0, 0.82, 0.78);
    eyeCore.position.set(sx * 0.37, 1.62, 0.58);
    eyeCore.rotation.y = sx * 0.28;

    root.add(socket, eyeCore);
  }

  // Nasal glowing slit & dark mouth maw interior
  const mawInteriorGeo = new THREE.BoxGeometry(0.68, 0.26, 0.55);
  const mawInterior = new THREE.Mesh(mawInteriorGeo, cavityMat);
  mawInterior.position.set(0, 1.12, 0.44);

  const mawCoreGeo = new THREE.BoxGeometry(0.54, 0.12, 0.38);
  const mawCore = new THREE.Mesh(mawCoreGeo, eyeGlowMat);
  mawCore.position.set(0, 1.12, 0.46);

  // 6. Sculpted Fangs along Snout & Lower Jaw
  const fangGeo = new THREE.ConeGeometry(0.055, 0.2, 6);
  for (const fx of [-0.3, -0.15, 0, 0.15, 0.3]) {
    const upperTooth = new THREE.Mesh(fangGeo, fangMat);
    upperTooth.rotation.x = Math.PI;
    upperTooth.position.set(fx, 1.14, 0.84 - Math.abs(fx) * 0.45);
    root.add(upperTooth);

    const lowerTooth = new THREE.Mesh(fangGeo, fangMat);
    lowerTooth.scale.setScalar(0.8);
    lowerTooth.position.set(fx, 1.09, 0.78 - Math.abs(fx) * 0.45);
    root.add(lowerTooth);
  }

  // 7. Twin Swept Curved Temple Horns + Nasal Crown Horn + Bronze Horn Collars
  const hornBaseGeo = new THREE.ConeGeometry(0.14, 0.72, 10);
  const hornTipGeo = new THREE.ConeGeometry(0.088, 0.58, 10);
  const hornCollarGeo = new THREE.TorusGeometry(0.145, 0.03, 6, 12);
  for (const sx of [-1, 1] as const) {
    const hornGrp = new THREE.Group();
    hornGrp.position.set(sx * 0.48, 1.94, 0.2);
    hornGrp.rotation.set(0.74, sx * 0.22, -sx * 0.32);

    const hCollar = new THREE.Mesh(hornCollarGeo, bronzeMat);
    hCollar.rotation.x = Math.PI / 2;

    const hBase = new THREE.Mesh(hornBaseGeo, fangMat);
    hBase.position.set(0, 0.34, 0);

    const hTip = new THREE.Mesh(hornTipGeo, fangMat);
    hTip.position.set(-sx * 0.04, 0.78, 0.18);
    hTip.rotation.set(0.46, 0, sx * 0.14);

    hornGrp.add(hCollar, hBase, hTip);
    root.add(hornGrp);
  }

  const nasalHornGeo = new THREE.ConeGeometry(0.11, 0.42, 8);
  const nasalHorn = new THREE.Mesh(nasalHornGeo, fangMat);
  nasalHorn.position.set(0, 1.66, 0.88);
  nasalHorn.rotation.x = 0.38;

  root.add(
    plinthLower,
    plinthUpper,
    altarRune,
    neck,
    jaw,
    cranium,
    snout,
    browRidge,
    frill,
    frillTrim,
    mawInterior,
    mawCore,
    nasalHorn
  );

  disposables.push(
    plinthLowerGeo,
    plinthUpperGeo,
    altarRuneGeo,
    neckGeo,
    jawGeo,
    craniumGeo,
    snoutGeo,
    browRidgeGeo,
    frillGeo,
    frillTrimGeo,
    socketGeo,
    eyeCoreGeo,
    mawInteriorGeo,
    mawCoreGeo,
    fangGeo,
    hornBaseGeo,
    hornTipGeo,
    hornCollarGeo,
    nasalHornGeo
  );

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-1.1, 0, -0.98),
    new THREE.Vector3(1.1, 2.75, 1.05)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachScenicHitbox(
    root,
    data.id,
    2.2,
    2.75,
    2.05
  );
  disposables.push(hitMat, wireMat);

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 2.2,
    boxH: 2.75,
    boxD: 2.05,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, _delta, consoleState, audio, primaryColor, secondaryColor, idx) {
      const powerOn =
        consoleState.masterPower &&
        !consoleState.momentaryBlackoutHold &&
        consoleState.masterDimmer > 0.01;

      if (!powerOn) {
        if (eyeGlowMat.emissiveIntensity !== 0) {
          eyeGlowMat.color.setHex(0x2a1408);
          eyeGlowMat.emissive.setHex(0x000000);
          eyeGlowMat.emissiveIntensity = 0;
        }
        return;
      }

      const wallNow = performance.now() * 0.001;
      const strobeGate = consoleState.manualStrobeHold
        ? Math.sin(wallNow * 44 + idx) > 0
          ? 1.7
          : 0.08
        : 1.0;
      const bassBoost = 1.0 + audio.bass * 1.15 + audio.beatPulse * 0.85;
      const breath = 0.85 + 0.15 * Math.sin(time * 2.2 + idx * 0.9);
      const tgt = idx % 2 === 0 ? primaryColor : secondaryColor;
      // Blend slightly toward warm magma orange when primary is neutral white
      _glowColor.copy(tgt);
      if (_glowColor.r > 0.85 && _glowColor.g > 0.85 && _glowColor.b > 0.85) {
        _glowColor.setHex(0xff6b1a);
      }
      eyeGlowMat.color.copy(_glowColor);
      eyeGlowMat.emissive.copy(_glowColor);
      eyeGlowMat.emissiveIntensity =
        2.2 * consoleState.masterDimmer * bassBoost * breath * strobeGate;
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

/**
 * Ancient Monumental Ceremonial Temple Vase / Sacred Brazier Urn
 * Composite LatheGeometry amphora + stone pedestal + bronze rings + glowing ember core (~1.4m W x 2.4m H x 1.4m D)
 */
export function buildCeremonialVase(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x1c1f26,
    roughness: 0.86,
    metalness: 0.08,
  });
  const clayStoneMat = new THREE.MeshStandardMaterial({
    color: 0x2d241e,
    roughness: 0.72,
    metalness: 0.12,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xa17034,
    roughness: 0.3,
    metalness: 0.76,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0x291108,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.28,
    metalness: 0.1,
  });
  disposables.push(stoneMat, clayStoneMat, bronzeMat, emberMat);

  // 1. Stepped Temple Stone Plinth
  const pedBaseGeo = new THREE.BoxGeometry(1.18, 0.28, 1.18);
  const pedBase = new THREE.Mesh(pedBaseGeo, stoneMat);
  pedBase.position.set(0, 0.14, 0);

  const pedTopGeo = new THREE.CylinderGeometry(0.46, 0.54, 0.22, 12);
  const pedTop = new THREE.Mesh(pedTopGeo, stoneMat);
  pedTop.position.set(0, 0.39, 0);

  // 2. LatheGeometry Carved Temple Amphora Vessel Body (y = 0.50 .. 2.15)
  const lathePoints: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.50),
    new THREE.Vector2(0.36, 0.50),
    new THREE.Vector2(0.28, 0.68),
    new THREE.Vector2(0.56, 1.02),
    new THREE.Vector2(0.62, 1.32),
    new THREE.Vector2(0.54, 1.56),
    new THREE.Vector2(0.32, 1.78),
    new THREE.Vector2(0.34, 1.96),
    new THREE.Vector2(0.54, 2.14),
    new THREE.Vector2(0.46, 2.18),
    new THREE.Vector2(0.30, 1.98),
    new THREE.Vector2(0.01, 1.88),
  ];
  const vesselGeo = new THREE.LatheGeometry(lathePoints, 18);
  const vessel = new THREE.Mesh(vesselGeo, clayStoneMat);

  // 3. Bronze Decorative Belly & Rim Collars
  const lowerRingGeo = new THREE.TorusGeometry(0.58, 0.036, 8, 20);
  const lowerRing = new THREE.Mesh(lowerRingGeo, bronzeMat);
  lowerRing.rotation.x = Math.PI / 2;
  lowerRing.position.set(0, 1.1, 0);

  const upperRingGeo = new THREE.TorusGeometry(0.53, 0.034, 8, 20);
  const upperRing = new THREE.Mesh(upperRingGeo, bronzeMat);
  upperRing.rotation.x = Math.PI / 2;
  upperRing.position.set(0, 1.56, 0);

  const lipRingGeo = new THREE.TorusGeometry(0.50, 0.038, 8, 20);
  const lipRing = new THREE.Mesh(lipRingGeo, bronzeMat);
  lipRing.rotation.x = Math.PI / 2;
  lipRing.position.set(0, 2.14, 0);

  // 4. Twin Sculpted Temple Lug Handles on Left/Right Sides
  const handleArmGeo = new THREE.BoxGeometry(0.24, 0.11, 0.14);
  const handlePostGeo = new THREE.BoxGeometry(0.11, 0.52, 0.14);
  for (const sx of [-1, 1] as const) {
    const armTop = new THREE.Mesh(handleArmGeo, bronzeMat);
    armTop.position.set(sx * 0.54, 1.84, 0);
    const armBot = new THREE.Mesh(handleArmGeo, bronzeMat);
    armBot.position.set(sx * 0.62, 1.38, 0);
    const post = new THREE.Mesh(handlePostGeo, bronzeMat);
    post.position.set(sx * 0.68, 1.61, 0);
    post.rotation.z = sx * 0.14;
    root.add(armTop, armBot, post);
  }

  // 5. Glowing Carved Tribal Rune Band + Sacred Volcanic Ember Core Inside Rim
  const runeBandGeo = new THREE.CylinderGeometry(0.618, 0.618, 0.14, 18, 1, true);
  const runeBand = new THREE.Mesh(runeBandGeo, emberMat);
  runeBand.position.set(0, 1.33, 0);

  const emberCoreGeo = new THREE.SphereGeometry(0.32, 12, 8);
  const emberCore = new THREE.Mesh(emberCoreGeo, emberMat);
  emberCore.scale.set(1.0, 0.72, 1.0);
  emberCore.position.set(0, 2.04, 0);

  const emberCrownGeo = new THREE.ConeGeometry(0.24, 0.42, 7);
  const emberCrown = new THREE.Mesh(emberCrownGeo, emberMat);
  emberCrown.position.set(0, 2.26, 0);

  root.add(
    pedBase,
    pedTop,
    vessel,
    lowerRing,
    upperRing,
    lipRing,
    runeBand,
    emberCore,
    emberCrown
  );

  disposables.push(
    pedBaseGeo,
    pedTopGeo,
    vesselGeo,
    lowerRingGeo,
    upperRingGeo,
    lipRingGeo,
    handleArmGeo,
    handlePostGeo,
    runeBandGeo,
    emberCoreGeo,
    emberCrownGeo
  );

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.74, 0, -0.62),
    new THREE.Vector3(0.74, 2.46, 0.62)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachScenicHitbox(
    root,
    data.id,
    1.48,
    2.46,
    1.24
  );
  disposables.push(hitMat, wireMat);

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 1.48,
    boxH: 2.46,
    boxD: 1.24,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, _delta, consoleState, audio, primaryColor, secondaryColor, idx) {
      const powerOn =
        consoleState.masterPower &&
        !consoleState.momentaryBlackoutHold &&
        consoleState.masterDimmer > 0.01;

      if (!powerOn) {
        if (emberMat.emissiveIntensity !== 0) {
          emberMat.color.setHex(0x291108);
          emberMat.emissive.setHex(0x000000);
          emberMat.emissiveIntensity = 0;
        }
        emberCrown.scale.set(1, 0.25, 1);
        return;
      }

      const flicker =
        0.82 + 0.18 * Math.sin(time * 9.5 + idx * 1.4) + audio.bass * 0.65;
      const tgt = idx % 2 === 0 ? primaryColor : secondaryColor;
      _glowColor.copy(tgt);
      if (_glowColor.r > 0.85 && _glowColor.g > 0.85 && _glowColor.b > 0.85) {
        _glowColor.setHex(0xff7b1a);
      }
      emberMat.color.copy(_glowColor);
      emberMat.emissive.copy(_glowColor);
      emberMat.emissiveIntensity = 2.0 * consoleState.masterDimmer * flicker;
      const flameLift = 0.85 + audio.bass * 0.8 + Math.sin(time * 7.2 + idx) * 0.16;
      emberCrown.scale.set(1.0, flameLift, 1.0);
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

/**
 * Colossal T-Rex Apex Fossil Skull ("Lost Lands 2025" central centerpiece)
 * ~4.6m W x 4.2m H x 2.8m D — Wide brow crests, jaw-open serrated fangs, deep magma sockets & ribbed halo frame.
 */
export function buildRexSkull(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const fossilBoneMat = new THREE.MeshStandardMaterial({
    color: 0xc2ab84,
    roughness: 0.62,
    metalness: 0.05,
  });
  const weatheredBoneMat = new THREE.MeshStandardMaterial({
    color: 0x8e795c,
    roughness: 0.74,
    metalness: 0.06,
  });
  const fangMat = new THREE.MeshStandardMaterial({
    color: 0xe6decb,
    roughness: 0.36,
    metalness: 0.08,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x16181f,
    roughness: 0.78,
    metalness: 0.35,
  });
  const cavityMat = new THREE.MeshStandardMaterial({
    color: 0x07080c,
    roughness: 0.94,
    metalness: 0.02,
  });
  const magmaGlowMat = new THREE.MeshStandardMaterial({
    color: 0x3b1206,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.25,
    metalness: 0.08,
  });

  disposables.push(
    fossilBoneMat,
    weatheredBoneMat,
    fangMat,
    darkIronMat,
    cavityMat,
    magmaGlowMat
  );

  // Outer spiky rigging halo frame behind the T-Rex cranium (matches Lost Lands 2025 backlit crown ring)
  const haloRingGeo = new THREE.TorusGeometry(1.78, 0.09, 8, 28, Math.PI * 1.35);
  const haloRing = new THREE.Mesh(haloRingGeo, darkIronMat);
  haloRing.position.set(0, 2.35, -0.56);
  haloRing.rotation.z = -Math.PI * 0.175;
  root.add(haloRing);

  const haloSpikeGeo = new THREE.ConeGeometry(0.11, 0.56, 6);
  const haloLedGeo = new THREE.BoxGeometry(0.24, 0.08, 0.09);
  for (let s = 0; s < 13; s++) {
    const a = -Math.PI * 0.16 + (s / 12) * Math.PI * 1.32;
    const rx = Math.cos(a) * 1.78;
    const ry = 2.35 + Math.sin(a) * 1.78;
    const spike = new THREE.Mesh(haloSpikeGeo, darkIronMat);
    spike.position.set(Math.cos(a) * 2.02, 2.35 + Math.sin(a) * 2.02, -0.56);
    spike.rotation.z = a - Math.PI / 2;
    root.add(spike);

    const ledBar = new THREE.Mesh(haloLedGeo, magmaGlowMat);
    ledBar.position.set(rx * 0.96, 2.35 + (ry - 2.35) * 0.96, -0.45);
    ledBar.rotation.z = a;
    root.add(ledBar);
  }

  // Cranial assembly angled forward like a roaring overhead predator
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 2.25, 0.05);
  headPivot.rotation.x = 0.16;
  root.add(headPivot);

  const craniumGeo = new THREE.DodecahedronGeometry(1.12, 1);
  const cranium = new THREE.Mesh(craniumGeo, fossilBoneMat);
  cranium.scale.set(1.22, 0.92, 1.05);
  cranium.position.set(0, 0.42, -0.25);

  const skullPlateGeo = new THREE.BoxGeometry(1.96, 0.36, 1.25);
  const skullPlate = new THREE.Mesh(skullPlateGeo, weatheredBoneMat);
  skullPlate.position.set(0, 0.96, -0.1);
  skullPlate.rotation.x = 0.08;

  const upperSnoutGeo = new THREE.BoxGeometry(1.38, 0.68, 1.56);
  const upperSnout = new THREE.Mesh(upperSnoutGeo, fossilBoneMat);
  upperSnout.position.set(0, 0.32, 0.72);
  upperSnout.rotation.x = 0.09;

  const snoutTipGeo = new THREE.BoxGeometry(1.06, 0.56, 0.72);
  const snoutTip = new THREE.Mesh(snoutTipGeo, fossilBoneMat);
  snoutTip.position.set(0, 0.2, 1.48);
  snoutTip.rotation.x = 0.14;

  const nasalRidgeGeo = new THREE.BoxGeometry(0.46, 0.24, 1.32);
  const nasalRidge = new THREE.Mesh(nasalRidgeGeo, weatheredBoneMat);
  nasalRidge.position.set(0, 0.74, 0.85);
  nasalRidge.rotation.x = 0.12;

  headPivot.add(cranium, skullPlate, upperSnout, snoutTip, nasalRidge);

  // Heavy Brow Crests, Cheekbones, Dark Fenestrae & Magma Eye Sockets
  const browGeo = new THREE.BoxGeometry(0.68, 0.28, 1.04);
  const cheekGeo = new THREE.BoxGeometry(0.32, 0.62, 1.12);
  const socketGeo = new THREE.SphereGeometry(0.36, 10, 8);
  const eyeCoreGeo = new THREE.SphereGeometry(0.22, 10, 8);
  const hornBossGeo = new THREE.ConeGeometry(0.22, 0.54, 7);

  for (const sx of [-1, 1] as const) {
    const brow = new THREE.Mesh(browGeo, fossilBoneMat);
    brow.position.set(sx * 0.76, 0.84, 0.36);
    brow.rotation.set(0.14, sx * 0.18, -sx * 0.16);

    const hornBoss = new THREE.Mesh(hornBossGeo, weatheredBoneMat);
    hornBoss.position.set(sx * 0.98, 1.08, -0.05);
    hornBoss.rotation.set(-0.35, 0, -sx * 0.48);

    const cheek = new THREE.Mesh(cheekGeo, weatheredBoneMat);
    cheek.position.set(sx * 0.86, 0.12, 0.28);
    cheek.rotation.z = sx * 0.18;

    const socket = new THREE.Mesh(socketGeo, cavityMat);
    socket.scale.set(0.95, 1.12, 0.84);
    socket.position.set(sx * 0.68, 0.5, 0.62);
    socket.rotation.y = sx * 0.26;

    const eyeCore = new THREE.Mesh(eyeCoreGeo, magmaGlowMat);
    eyeCore.scale.set(0.9, 1.0, 0.76);
    eyeCore.position.set(sx * 0.68, 0.5, 0.72);
    eyeCore.rotation.y = sx * 0.26;

    const nostril = new THREE.Mesh(socketGeo, cavityMat);
    nostril.scale.set(0.45, 0.52, 0.55);
    nostril.position.set(sx * 0.32, 0.42, 1.56);

    headPivot.add(brow, hornBoss, cheek, socket, eyeCore, nostril);
  }

  // Dark Mouth Throat Cavity & Glowing Magma Palate Core
  const throatGeo = new THREE.BoxGeometry(1.12, 0.96, 1.08);
  const throat = new THREE.Mesh(throatGeo, cavityMat);
  throat.position.set(0, -0.42, 0.36);
  const palateGlowGeo = new THREE.BoxGeometry(0.84, 0.24, 0.88);
  const palateGlow = new THREE.Mesh(palateGlowGeo, magmaGlowMat);
  palateGlow.position.set(0, -0.45, 0.28);
  headPivot.add(throat, palateGlow);

  // Wide Open Hinged Lower Jaw Mandible
  const lowerJawGroup = new THREE.Group();
  lowerJawGroup.position.set(0, -0.42, -0.05);
  lowerJawGroup.rotation.x = 0.42;
  headPivot.add(lowerJawGroup);

  const mandibleGeo = new THREE.BoxGeometry(1.24, 0.36, 1.54);
  const mandible = new THREE.Mesh(mandibleGeo, weatheredBoneMat);
  mandible.position.set(0, -0.34, 0.72);
  const chinGeo = new THREE.BoxGeometry(0.92, 0.32, 0.62);
  const chin = new THREE.Mesh(chinGeo, fossilBoneMat);
  chin.position.set(0, -0.3, 1.46);
  lowerJawGroup.add(mandible, chin);

  // Curved Serrated T-Rex Fangs (Upper & Lower Jaws)
  const fangGeo = new THREE.ConeGeometry(0.072, 0.32, 6);
  for (let i = -3; i <= 3; i++) {
    const xPos = i * 0.165;
    const zCurve = 1.62 - Math.abs(i) * 0.24;
    const scaleY = i === 0 ? 0.88 : 1.08 - Math.abs(i) * 0.08;

    const uFang = new THREE.Mesh(fangGeo, fangMat);
    uFang.rotation.set(Math.PI + 0.08, 0, 0);
    uFang.scale.set(1, scaleY, 1);
    uFang.position.set(xPos, -0.1, zCurve);
    headPivot.add(uFang);

    const lFang = new THREE.Mesh(fangGeo, fangMat);
    lFang.scale.set(0.85, scaleY * 0.88, 0.85);
    lFang.position.set(xPos * 0.9, -0.04, zCurve - 0.1);
    lowerJawGroup.add(lFang);
  }

  // Structural Rear Spine Support Pylon (connects cleanly to stage floor only when placed at ground level; omitted when suspended above LED screens)
  const isFloorMounted = (data.gy ?? 0) < 1.2;
  if (isFloorMounted) {
    const spineGeo = new THREE.CylinderGeometry(0.32, 0.56, 1.65, 8);
    const spine = new THREE.Mesh(spineGeo, darkIronMat);
    spine.position.set(0, 0.82, -0.62);
    const footGeo = new THREE.BoxGeometry(1.65, 0.24, 1.45);
    const foot = new THREE.Mesh(footGeo, darkIronMat);
    foot.position.set(0, 0.12, -0.55);
    root.add(spine, foot);
    disposables.push(spineGeo, footGeo);
  }

  disposables.push(
    haloRingGeo,
    haloSpikeGeo,
    haloLedGeo,
    craniumGeo,
    skullPlateGeo,
    upperSnoutGeo,
    snoutTipGeo,
    nasalRidgeGeo,
    browGeo,
    cheekGeo,
    socketGeo,
    eyeCoreGeo,
    hornBossGeo,
    throatGeo,
    palateGlowGeo,
    mandibleGeo,
    chinGeo,
    fangGeo
  );

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-2.3, isFloorMounted ? 0 : 0.85, -1.35),
    new THREE.Vector3(2.3, 4.35, 1.45)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachScenicHitbox(
    root,
    data.id,
    4.6,
    4.35,
    2.8
  );
  disposables.push(hitMat, wireMat);

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 4.6,
    boxH: 4.35,
    boxD: 2.8,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, _delta, consoleState, audio, primaryColor, secondaryColor, idx) {
      const powerOn =
        consoleState.masterPower &&
        !consoleState.momentaryBlackoutHold &&
        consoleState.masterDimmer > 0.01;

      if (!powerOn) {
        if (magmaGlowMat.emissiveIntensity !== 0) {
          magmaGlowMat.color.setHex(0x3b1206);
          magmaGlowMat.emissive.setHex(0x000000);
          magmaGlowMat.emissiveIntensity = 0;
        }
        return;
      }

      const wallNow = performance.now() * 0.001;
      const strobeGate = consoleState.manualStrobeHold
        ? Math.sin(wallNow * 44 + idx) > 0
          ? 1.75
          : 0.06
        : 1.0;
      const pulse = 1.0 + audio.bass * 1.2 + audio.beatPulse * 0.9;
      const tgt = idx % 2 === 0 ? primaryColor : secondaryColor;
      _glowColor.copy(tgt);
      if (_glowColor.r > 0.84 && _glowColor.g > 0.84 && _glowColor.b > 0.84) {
        _glowColor.setHex(0xff5212);
      }
      magmaGlowMat.color.copy(_glowColor);
      magmaGlowMat.emissive.copy(_glowColor);
      magmaGlowMat.emissiveIntensity =
        (2.1 + 0.35 * Math.sin(time * 3.1 + idx)) * consoleState.masterDimmer * pulse * strobeGate;
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

/**
 * Prehistoric Bone Horn Arch Wing ("Lost Lands 2025" flanking fossil archwings)
 * ~6.4m W x 5.6m H x 1.8m D — Sweeps gracefully from outer canyon base (-X, y=0) up to inner apex (+X, y=5.6).
 * Symmetric front/back faces so rotY=0 (Left Wing) & rotY=PI (Right Wing) mirror seamlessly around Rex Skull!
 */
export function buildDinoHornArch(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const canyonRockMat = new THREE.MeshStandardMaterial({
    color: 0x3b3532,
    roughness: 0.9,
    metalness: 0.04,
  });
  const fossilBoneMat = new THREE.MeshStandardMaterial({
    color: 0xc4a472,
    roughness: 0.62,
    metalness: 0.05,
  });
  const hornTipMat = new THREE.MeshStandardMaterial({
    color: 0xdccaa5,
    roughness: 0.45,
    metalness: 0.07,
  });
  const darkSoffitMat = new THREE.MeshStandardMaterial({
    color: 0x111319,
    roughness: 0.82,
    metalness: 0.25,
  });
  const ribLedMat = new THREE.MeshStandardMaterial({
    color: 0x3a0f08,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.25,
    metalness: 0.1,
  });

  disposables.push(canyonRockMat, fossilBoneMat, hornTipMat, darkSoffitMat, ribLedMat);

  // 1. Canyon Rock Footing Buttress at Outer End (x = -2.75, y = 0..1.55)
  const baseRockGeo = new THREE.DodecahedronGeometry(1.18, 1);
  const baseRock = new THREE.Mesh(baseRockGeo, canyonRockMat);
  baseRock.scale.set(1.25, 1.15, 0.82);
  baseRock.position.set(-2.65, 0.82, 0);

  const basePlinthGeo = new THREE.BoxGeometry(2.25, 0.34, 1.6);
  const basePlinth = new THREE.Mesh(basePlinthGeo, canyonRockMat);
  basePlinth.position.set(-2.55, 0.17, 0);
  root.add(baseRock, basePlinth);

  // 2. Five Overlapping Swept Fossil Bone Armor Segments + Curved Upward Horn Spikes
  const segSpecs: Array<{
    x: number;
    y: number;
    w: number;
    h: number;
    d: number;
    tiltZ: number;
    spikeH: number;
    spikeR: number;
    spikeTilt: number;
  }> = [
    { x: -2.4, y: 1.45, w: 1.38, h: 1.18, d: 1.32, tiltZ: 0.82, spikeH: 1.55, spikeR: 0.36, spikeTilt: 0.24 },
    { x: -1.42, y: 2.65, w: 1.46, h: 1.16, d: 1.24, tiltZ: 0.64, spikeH: 1.75, spikeR: 0.38, spikeTilt: 0.18 },
    { x: -0.22, y: 3.62, w: 1.54, h: 1.14, d: 1.18, tiltZ: 0.45, spikeH: 1.95, spikeR: 0.40, spikeTilt: 0.08 },
    { x: 1.05, y: 4.28, w: 1.52, h: 1.1, d: 1.12, tiltZ: 0.28, spikeH: 2.15, spikeR: 0.42, spikeTilt: -0.05 },
    { x: 2.28, y: 4.58, w: 1.42, h: 1.02, d: 1.06, tiltZ: 0.12, spikeH: 2.45, spikeR: 0.44, spikeTilt: -0.22 },
  ];

  const armorSegGeo = new THREE.BoxGeometry(1, 1, 1);
  const ridgeCapGeo = new THREE.DodecahedronGeometry(0.62, 1);
  const spikeLowerGeo = new THREE.ConeGeometry(1, 1, 8);
  const ledStripGeo = new THREE.BoxGeometry(0.42, 0.09, 0.09);

  for (let i = 0; i < segSpecs.length; i++) {
    const s = segSpecs[i];
    const segGrp = new THREE.Group();
    segGrp.position.set(s.x, s.y, 0);
    segGrp.rotation.z = s.tiltZ;

    // Dark ribbed steel soffit frame under bone plate
    const soffit = new THREE.Mesh(armorSegGeo, darkSoffitMat);
    soffit.scale.set(s.w * 1.05, s.h * 0.52, s.d * 0.82);
    soffit.position.set(0, -s.h * 0.36, 0);

    // Sculpted overlapping fossil bone plate
    const plate = new THREE.Mesh(armorSegGeo, fossilBoneMat);
    plate.scale.set(s.w, s.h * 0.72, s.d);

    const boss = new THREE.Mesh(ridgeCapGeo, weatheredBoneMatFallback(fossilBoneMat));
    boss.scale.set(s.w * 0.72, s.h * 0.56, s.d * 0.86);
    boss.position.set(0, s.h * 0.14, 0);

    // Tall pointed bone horn curving skyward (matches Photo 1 & 2 serrated wing silhouette)
    const hornLower = new THREE.Mesh(spikeLowerGeo, fossilBoneMat);
    hornLower.scale.set(s.spikeR, s.spikeH * 0.58, s.spikeR * 0.85);
    hornLower.position.set(0, s.h * 0.4 + s.spikeH * 0.26, 0);
    hornLower.rotation.z = s.spikeTilt;

    const hornUpper = new THREE.Mesh(spikeLowerGeo, hornTipMat);
    hornUpper.scale.set(s.spikeR * 0.58, s.spikeH * 0.54, s.spikeR * 0.52);
    hornUpper.position.set(
      -Math.sin(s.spikeTilt) * s.spikeH * 0.42,
      s.h * 0.4 + s.spikeH * 0.68,
      0
    );
    hornUpper.rotation.z = s.spikeTilt * 1.45;

    // Glowing Red/Amber LED rib bars along both front & back under-ribs (stays visible regardless of mirror rotY)
    for (const sz of [-1, 1] as const) {
      for (const lx of [-0.28, 0.28]) {
        const rib = new THREE.Mesh(ledStripGeo, ribLedMat);
        rib.position.set(lx, -s.h * 0.48, sz * (s.d * 0.44));
        segGrp.add(rib);
      }
    }

    segGrp.add(soffit, plate, boss, hornLower, hornUpper);
    root.add(segGrp);
  }

  // Far outer accent mini-horn spur near ground edge (x = -3.1, y = 0..1.7) matching far-outer Photo 2 horns
  const outerSpur = new THREE.Mesh(spikeLowerGeo, hornTipMat);
  outerSpur.scale.set(0.28, 1.55, 0.26);
  outerSpur.position.set(-3.12, 1.15, 0);
  outerSpur.rotation.z = 0.26;
  root.add(outerSpur);

  disposables.push(baseRockGeo, basePlinthGeo, armorSegGeo, ridgeCapGeo, spikeLowerGeo, ledStripGeo);

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-3.35, 0, -0.9),
    new THREE.Vector3(3.15, 5.8, 0.9)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachScenicHitbox(
    root,
    data.id,
    6.5,
    5.8,
    1.8
  );
  disposables.push(hitMat, wireMat);

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 6.5,
    boxH: 5.8,
    boxD: 1.8,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, _delta, consoleState, audio, primaryColor, secondaryColor, idx) {
      const powerOn =
        consoleState.masterPower &&
        !consoleState.momentaryBlackoutHold &&
        consoleState.masterDimmer > 0.01;

      if (!powerOn) {
        if (ribLedMat.emissiveIntensity !== 0) {
          ribLedMat.color.setHex(0x3a0f08);
          ribLedMat.emissive.setHex(0x000000);
          ribLedMat.emissiveIntensity = 0;
        }
        return;
      }

      const wallNow = performance.now() * 0.001;
      const strobeGate = consoleState.manualStrobeHold
        ? Math.sin(wallNow * 44 + idx) > 0
          ? 1.75
          : 0.08
        : 1.0;
      const pulse = 1.0 + audio.bass * 1.1 + audio.beatPulse * 0.8;
      const tgt = idx % 2 === 0 ? primaryColor : secondaryColor;
      _glowColor.copy(tgt);
      if (_glowColor.r > 0.85 && _glowColor.g > 0.85 && _glowColor.b > 0.85) {
        _glowColor.setHex(0xff3d14);
      }
      ribLedMat.color.copy(_glowColor);
      ribLedMat.emissive.copy(_glowColor);
      ribLedMat.emissiveIntensity =
        (1.8 + 0.3 * Math.sin(time * 2.6 + idx * 0.8)) * consoleState.masterDimmer * pulse * strobeGate;
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

function weatheredBoneMatFallback(mat: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  return mat;
}

/**
 * Towering Kaiju Magma Dinosaur Monster ("Building mode monster preset")
 * ~2.4m W x 3.5m H x 2.5m D — Volcanic obsidian armor, glowing dorsal spine plates, clawed arms, horned roaring head & tail.
 */
export function buildKaijuMonster(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e28,
    roughness: 0.82,
    metalness: 0.16,
  });
  const armorScaleMat = new THREE.MeshStandardMaterial({
    color: 0x2b303f,
    roughness: 0.62,
    metalness: 0.24,
  });
  const clawBoneMat = new THREE.MeshStandardMaterial({
    color: 0xd9cdb6,
    roughness: 0.38,
    metalness: 0.08,
  });
  const cavityMat = new THREE.MeshStandardMaterial({
    color: 0x08090d,
    roughness: 0.94,
    metalness: 0.04,
  });
  const magmaCoreMat = new THREE.MeshStandardMaterial({
    color: 0x3b1206,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.24,
    metalness: 0.1,
  });

  disposables.push(obsidianMat, armorScaleMat, clawBoneMat, cavityMat, magmaCoreMat);

  // 1. Stepped Volcanic Plinth Base
  const baseGeo = new THREE.BoxGeometry(2.15, 0.28, 2.25);
  const base = new THREE.Mesh(baseGeo, obsidianMat);
  base.position.set(0, 0.14, 0);
  root.add(base);

  // 2. Massive Muscular Hind Legs + 3-Toe Bone Claws
  const legGeo = new THREE.CylinderGeometry(0.28, 0.38, 1.05, 8);
  const footGeo = new THREE.BoxGeometry(0.56, 0.22, 0.72);
  const clawGeo = new THREE.ConeGeometry(0.065, 0.26, 6);
  for (const sx of [-1, 1] as const) {
    const leg = new THREE.Mesh(legGeo, obsidianMat);
    leg.position.set(sx * 0.56, 0.78, -0.05);
    leg.rotation.z = -sx * 0.08;
    const foot = new THREE.Mesh(footGeo, armorScaleMat);
    foot.position.set(sx * 0.58, 0.34, 0.14);
    root.add(leg, foot);

    for (const cx of [-0.16, 0, 0.16]) {
      const toeClaw = new THREE.Mesh(clawGeo, clawBoneMat);
      toeClaw.rotation.x = Math.PI / 2 - 0.15;
      toeClaw.position.set(sx * 0.58 + cx, 0.34, 0.58);
      root.add(toeClaw);
    }
  }

  // 3. Hunched Torso, Rib Armor & Glowing Chest Magma Core
  const torsoGeo = new THREE.DodecahedronGeometry(0.86, 1);
  const torso = new THREE.Mesh(torsoGeo, obsidianMat);
  torso.scale.set(1.05, 1.24, 0.94);
  torso.position.set(0, 1.72, -0.04);
  torso.rotation.x = 0.22;

  const chestGlowGeo = new THREE.BoxGeometry(0.58, 0.78, 0.22);
  const chestGlow = new THREE.Mesh(chestGlowGeo, magmaCoreMat);
  chestGlow.position.set(0, 1.76, 0.58);
  chestGlow.rotation.x = 0.22;

  const shoulderPadGeo = new THREE.BoxGeometry(0.54, 0.42, 0.62);
  for (const sx of [-1, 1] as const) {
    const pad = new THREE.Mesh(shoulderPadGeo, armorScaleMat);
    pad.position.set(sx * 0.82, 2.22, 0.08);
    pad.rotation.z = sx * 0.26;
    root.add(pad);
  }
  root.add(torso, chestGlow);

  // 4. Sweeping Armored Tail & Glowing Dorsal Spine Plates
  const tailSegGeo = new THREE.ConeGeometry(0.38, 1.15, 8);
  const tail = new THREE.Mesh(tailSegGeo, obsidianMat);
  tail.position.set(0, 0.92, -0.88);
  tail.rotation.x = -Math.PI * 0.36;
  root.add(tail);

  const dorsalFinGeo = new THREE.ConeGeometry(0.18, 0.56, 5);
  for (let i = 0; i < 5; i++) {
    const fin = new THREE.Mesh(dorsalFinGeo, magmaCoreMat);
    const t = i / 4;
    fin.scale.setScalar(1.15 - t * 0.35);
    fin.position.set(0, 2.58 - t * 0.95, -0.58 - t * 0.48);
    fin.rotation.x = -0.68 - t * 0.35;
    root.add(fin);
  }

  // 5. Clawed Forearms Raised Forward
  const armGeo = new THREE.CylinderGeometry(0.16, 0.14, 0.78, 8);
  for (const sx of [-1, 1] as const) {
    const armGrp = new THREE.Group();
    armGrp.position.set(sx * 0.84, 1.98, 0.36);
    armGrp.rotation.set(-0.68, sx * 0.16, -sx * 0.24);
    const arm = new THREE.Mesh(armGeo, armorScaleMat);
    arm.position.set(0, -0.28, 0.18);
    armGrp.add(arm);

    for (const cx of [-0.08, 0, 0.08]) {
      const handClaw = new THREE.Mesh(clawGeo, clawBoneMat);
      handClaw.scale.setScalar(0.95);
      handClaw.rotation.x = Math.PI * 0.62;
      handClaw.position.set(cx, -0.66, 0.34);
      armGrp.add(handClaw);
    }
    root.add(armGrp);
  }

  // 6. Snarling Horned Kaiju Head with Twin Ram Horns & Molten Jaw
  const headGrp = new THREE.Group();
  headGrp.position.set(0, 2.74, 0.42);
  headGrp.rotation.x = 0.08;
  root.add(headGrp);

  const headGeo = new THREE.BoxGeometry(0.84, 0.56, 0.94);
  const head = new THREE.Mesh(headGeo, obsidianMat);
  const snoutGeo = new THREE.BoxGeometry(0.64, 0.32, 0.62);
  const snout = new THREE.Mesh(snoutGeo, armorScaleMat);
  snout.position.set(0, 0.05, 0.56);

  const lowerJawGeo = new THREE.BoxGeometry(0.58, 0.18, 0.64);
  const lowerJaw = new THREE.Mesh(lowerJawGeo, obsidianMat);
  lowerJaw.position.set(0, -0.28, 0.42);
  lowerJaw.rotation.x = 0.34;

  const mawCoreGeo = new THREE.BoxGeometry(0.46, 0.18, 0.46);
  const mawCore = new THREE.Mesh(mawCoreGeo, magmaCoreMat);
  mawCore.position.set(0, -0.1, 0.48);

  const eyeGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const hornGeo = new THREE.ConeGeometry(0.13, 0.68, 7);
  for (const sx of [-1, 1] as const) {
    const eye = new THREE.Mesh(eyeGeo, magmaCoreMat);
    eye.position.set(sx * 0.34, 0.14, 0.46);
    const horn = new THREE.Mesh(hornGeo, clawBoneMat);
    horn.position.set(sx * 0.36, 0.46, -0.12);
    horn.rotation.set(-0.56, sx * 0.18, -sx * 0.34);
    headGrp.add(eye, horn);
  }

  const fangMiniGeo = new THREE.ConeGeometry(0.04, 0.16, 5);
  for (const fx of [-0.2, -0.07, 0.07, 0.2]) {
    const tf = new THREE.Mesh(fangMiniGeo, clawBoneMat);
    tf.rotation.x = Math.PI;
    tf.position.set(fx, -0.12, 0.78);
    headGrp.add(tf);
  }

  headGrp.add(head, snout, lowerJaw, mawCore);

  disposables.push(
    baseGeo,
    legGeo,
    footGeo,
    clawGeo,
    torsoGeo,
    chestGlowGeo,
    shoulderPadGeo,
    tailSegGeo,
    dorsalFinGeo,
    armGeo,
    headGeo,
    snoutGeo,
    lowerJawGeo,
    mawCoreGeo,
    eyeGeo,
    hornGeo,
    fangMiniGeo
  );

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-1.2, 0, -1.25),
    new THREE.Vector3(1.2, 3.55, 1.25)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachScenicHitbox(
    root,
    data.id,
    2.4,
    3.55,
    2.5
  );
  disposables.push(hitMat, wireMat);

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 2.4,
    boxH: 3.55,
    boxD: 2.5,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, _delta, consoleState, audio, primaryColor, secondaryColor, idx) {
      const powerOn =
        consoleState.masterPower &&
        !consoleState.momentaryBlackoutHold &&
        consoleState.masterDimmer > 0.01;

      if (!powerOn) {
        if (magmaCoreMat.emissiveIntensity !== 0) {
          magmaCoreMat.color.setHex(0x3b1206);
          magmaCoreMat.emissive.setHex(0x000000);
          magmaCoreMat.emissiveIntensity = 0;
        }
        return;
      }

      const wallNow = performance.now() * 0.001;
      const strobeGate = consoleState.manualStrobeHold
        ? Math.sin(wallNow * 44 + idx) > 0
          ? 1.75
          : 0.08
        : 1.0;
      const roarBoost = 1.0 + audio.bass * 1.25 + audio.beatPulse * 0.85;
      const tgt = idx % 2 === 0 ? primaryColor : secondaryColor;
      _glowColor.copy(tgt);
      if (_glowColor.r > 0.85 && _glowColor.g > 0.85 && _glowColor.b > 0.85) {
        _glowColor.setHex(0xff5a12);
      }
      magmaCoreMat.color.copy(_glowColor);
      magmaCoreMat.emissive.copy(_glowColor);
      magmaCoreMat.emissiveIntensity =
        (2.0 + 0.3 * Math.sin(time * 3.8 + idx)) * consoleState.masterDimmer * roarBoost * strobeGate;
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

/**
 * Dimensional Cyber Totem Portal Arch ("Festival Scenic" flagship centerpiece)
 * ~5.2m W x 6.4m H x 2.0m D — Obsidian & brushed-gold monumental gateway with
 * 3 counter-rotating glowing runic rings and an animated GLSL plasma energy iris field.
 */
export function buildKineticPortalGate(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x111520,
    roughness: 0.58,
    metalness: 0.42,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x262e3f,
    roughness: 0.36,
    metalness: 0.72,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xc9963b,
    roughness: 0.26,
    metalness: 0.84,
  });
  const runeGlowMat = new THREE.MeshStandardMaterial({
    color: 0x0a1c2e,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.22,
    metalness: 0.12,
  });
  const runeAltMat = new THREE.MeshStandardMaterial({
    color: 0x1e0e2e,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.22,
    metalness: 0.12,
  });
  disposables.push(obsidianMat, titaniumMat, goldMat, runeGlowMat, runeAltMat);

  // 1. Stepped Base Plinths + Illuminated Threshold Bridge
  const thresholdGeo = new THREE.BoxGeometry(5.1, 0.26, 1.88);
  const threshold = new THREE.Mesh(thresholdGeo, obsidianMat);
  threshold.position.set(0, 0.13, 0);

  const thresholdStripGeo = new THREE.BoxGeometry(3.4, 0.08, 0.22);
  const thresholdStrip = new THREE.Mesh(thresholdStripGeo, runeGlowMat);
  thresholdStrip.position.set(0, 0.27, 0.72);
  const thresholdStripBack = new THREE.Mesh(thresholdStripGeo, runeGlowMat);
  thresholdStripBack.position.set(0, 0.27, -0.72);
  root.add(threshold, thresholdStrip, thresholdStripBack);

  const pedGeo = new THREE.BoxGeometry(1.36, 0.42, 1.72);
  const pillarGeo = new THREE.BoxGeometry(0.92, 4.35, 1.18);
  const armorPlateGeo = new THREE.BoxGeometry(0.98, 1.12, 1.24);
  const goldTrimGeo = new THREE.BoxGeometry(0.14, 4.15, 1.26);
  const runeRailGeo = new THREE.BoxGeometry(0.12, 3.9, 0.1);
  const buttressGeo = new THREE.BoxGeometry(0.56, 2.2, 1.44);

  for (const sx of [-1, 1] as const) {
    const ped = new THREE.Mesh(pedGeo, titaniumMat);
    ped.position.set(sx * 1.98, 0.46, 0);

    const pillar = new THREE.Mesh(pillarGeo, obsidianMat);
    pillar.position.set(sx * 1.95, 2.68, 0);
    pillar.rotation.z = sx * 0.065;

    const buttress = new THREE.Mesh(buttressGeo, titaniumMat);
    buttress.position.set(sx * 2.28, 1.56, 0);
    buttress.rotation.z = sx * 0.16;

    const goldEdge = new THREE.Mesh(goldTrimGeo, goldMat);
    goldEdge.position.set(sx * 1.54, 2.68, 0);
    goldEdge.rotation.z = sx * 0.065;

    root.add(ped, pillar, buttress, goldEdge);

    for (const py of [1.45, 2.75, 4.05]) {
      const plate = new THREE.Mesh(armorPlateGeo, titaniumMat);
      plate.position.set(sx * (1.98 - (py - 2.68) * 0.065), py, 0);
      plate.rotation.z = sx * 0.065;
      root.add(plate);
    }

    for (const sz of [-0.62, 0.62]) {
      const rail = new THREE.Mesh(runeRailGeo, runeGlowMat);
      rail.position.set(sx * 1.66, 2.68, sz);
      rail.rotation.z = sx * 0.065;
      root.add(rail);
    }
  }

  // 2. Vaulted Crown Arch & Apex Spire Crest (y = 4.6 .. 6.4)
  const archFrameGeo = new THREE.TorusGeometry(2.02, 0.28, 8, 18, Math.PI);
  const archFrame = new THREE.Mesh(archFrameGeo, obsidianMat);
  archFrame.position.set(0, 4.18, 0);

  const archGoldGeo = new THREE.TorusGeometry(1.76, 0.075, 8, 22, Math.PI);
  const archGoldFront = new THREE.Mesh(archGoldGeo, goldMat);
  archGoldFront.position.set(0, 4.18, 0.24);
  const archGoldBack = new THREE.Mesh(archGoldGeo, goldMat);
  archGoldBack.position.set(0, 4.18, -0.24);

  const crownCapGeo = new THREE.BoxGeometry(1.9, 0.44, 1.32);
  const crownCap = new THREE.Mesh(crownCapGeo, titaniumMat);
  crownCap.position.set(0, 5.98, 0);

  const crownSpireGeo = new THREE.ConeGeometry(0.24, 0.96, 6);
  const crownSpire = new THREE.Mesh(crownSpireGeo, goldMat);
  crownSpire.position.set(0, 6.42, 0);

  const wingFinGeo = new THREE.BoxGeometry(0.84, 0.18, 0.44);
  for (const sx of [-1, 1] as const) {
    const fin = new THREE.Mesh(wingFinGeo, goldMat);
    fin.position.set(sx * 1.32, 5.65, 0);
    fin.rotation.z = sx * 0.42;
    root.add(fin);
  }
  root.add(archFrame, archGoldFront, archGoldBack, crownCap, crownSpire);

  // 3. Three Counter-Rotating Glowing Runic Concentric Rings (centered at y = 3.25)
  const portalCenter = new THREE.Group();
  portalCenter.position.set(0, 3.25, 0);
  root.add(portalCenter);

  const outerRingGeo = new THREE.TorusGeometry(1.54, 0.058, 8, 32);
  const outerRing = new THREE.Mesh(outerRingGeo, goldMat);
  const outerLedGeo = new THREE.TorusGeometry(1.48, 0.028, 8, 32);
  const outerLed = new THREE.Mesh(outerLedGeo, runeGlowMat);
  const outerGroup = new THREE.Group();
  outerGroup.add(outerRing, outerLed);

  const midRingGeo = new THREE.TorusGeometry(1.22, 0.045, 6, 8);
  const midRing = new THREE.Mesh(midRingGeo, titaniumMat);
  const midNodeGeo = new THREE.BoxGeometry(0.14, 0.14, 0.18);
  const midGroup = new THREE.Group();
  midGroup.add(midRing);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const node = new THREE.Mesh(midNodeGeo, runeAltMat);
    node.position.set(Math.cos(a) * 1.22, Math.sin(a) * 1.22, 0);
    node.rotation.z = a;
    midGroup.add(node);
  }

  const innerRingGeo = new THREE.TorusGeometry(0.88, 0.036, 8, 24);
  const innerRing = new THREE.Mesh(innerRingGeo, runeGlowMat);
  const innerGroup = new THREE.Group();
  innerGroup.add(innerRing);

  portalCenter.add(outerGroup, midGroup, innerGroup);

  // 4. Animated GLSL Plasma Energy Iris Field inside Portal (AdditiveBlending)
  const irisGeo = new THREE.CircleGeometry(1.46, 36);
  const irisMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBass: { value: 0 },
      uPower: { value: 0 },
      uDimmer: { value: 1 },
      uPrimary: { value: new THREE.Color(0x00f0ff) },
      uSecondary: { value: new THREE.Color(0xd946ef) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uBass;
      uniform float uPower;
      uniform float uDimmer;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      varying vec2 vUv;

      void main() {
        if (uPower <= 0.01) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);

        float swirl = sin(ang * 5.0 - uTime * 2.6 + r * 9.0) * 0.5 + 0.5;
        float rings = sin(r * 18.0 - uTime * (4.2 + uBass * 4.5)) * 0.5 + 0.5;
        float core = smoothstep(0.65, 0.0, r);
        float rim = smoothstep(0.55, 0.94, r) * (1.0 - smoothstep(0.94, 1.0, r));

        vec3 col = mix(uPrimary, uSecondary, swirl * 0.72 + rings * 0.28);
        float energy = (core * 0.42 + rim * 0.95 + rings * swirl * 0.58) * (0.75 + uBass * 0.95);
        float alpha = clamp(energy * uDimmer * uPower * (1.0 - smoothstep(0.88, 1.0, r)), 0.0, 0.92);
        gl_FragColor = vec4(col * (1.25 + uBass * 0.7), alpha);
      }
    `,
  });
  const irisMesh = new THREE.Mesh(irisGeo, irisMat);
  irisMesh.userData.excludeFromBounds = true;
  portalCenter.add(irisMesh);

  disposables.push(
    thresholdGeo,
    thresholdStripGeo,
    pedGeo,
    pillarGeo,
    armorPlateGeo,
    goldTrimGeo,
    runeRailGeo,
    buttressGeo,
    archFrameGeo,
    archGoldGeo,
    crownCapGeo,
    crownSpireGeo,
    wingFinGeo,
    outerRingGeo,
    outerLedGeo,
    midRingGeo,
    midNodeGeo,
    innerRingGeo,
    irisGeo,
    irisMat
  );

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-2.6, 0, -0.98),
    new THREE.Vector3(2.6, 6.45, 0.98)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachScenicHitbox(
    root,
    data.id,
    5.2,
    6.45,
    1.96
  );
  disposables.push(hitMat, wireMat);

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 5.2,
    boxH: 6.45,
    boxD: 1.96,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, _delta, consoleState, audio, primaryColor, secondaryColor, idx) {
      const powerOn =
        consoleState.masterPower &&
        !consoleState.momentaryBlackoutHold &&
        consoleState.masterDimmer > 0.01;

      if (!powerOn) {
        irisMat.uniforms.uPower.value = 0;
        irisMesh.visible = false;
        if (runeGlowMat.emissiveIntensity !== 0) {
          runeGlowMat.color.setHex(0x0a1c2e);
          runeGlowMat.emissive.setHex(0x000000);
          runeGlowMat.emissiveIntensity = 0;
          runeAltMat.color.setHex(0x1e0e2e);
          runeAltMat.emissive.setHex(0x000000);
          runeAltMat.emissiveIntensity = 0;
        }
        return;
      }

      irisMesh.visible = true;
      const spinSpeed = 0.65 + consoleState.movementSpeed * 1.4 + audio.bass * 0.9;
      outerGroup.rotation.z = time * spinSpeed * 0.45 + idx * 0.3;
      midGroup.rotation.z = -time * spinSpeed * 0.85;
      midGroup.rotation.y = Math.sin(time * 0.9 + idx) * 0.22;
      innerGroup.rotation.z = time * spinSpeed * 1.35;
      innerGroup.rotation.x = Math.cos(time * 1.1 + idx) * 0.25;

      const wallNow = performance.now() * 0.001;
      const strobeGate = consoleState.manualStrobeHold
        ? Math.sin(wallNow * 44 + idx) > 0
          ? 1.75
          : 0.08
        : 1.0;
      const pulse = 1.0 + audio.bass * 1.15 + audio.beatPulse * 0.85;

      _glowColor.copy(primaryColor);
      if (_glowColor.r > 0.9 && _glowColor.g > 0.9 && _glowColor.b > 0.9) {
        _glowColor.setHex(0x00f0ff);
      }
      runeGlowMat.color.copy(_glowColor);
      runeGlowMat.emissive.copy(_glowColor);
      runeGlowMat.emissiveIntensity = 2.1 * consoleState.masterDimmer * pulse * strobeGate;

      runeAltMat.color.copy(secondaryColor);
      runeAltMat.emissive.copy(secondaryColor);
      runeAltMat.emissiveIntensity = 2.2 * consoleState.masterDimmer * pulse * strobeGate;

      irisMat.uniforms.uTime.value = time;
      irisMat.uniforms.uBass.value = Math.max(audio.bass, audio.beatPulse * 0.85);
      irisMat.uniforms.uPower.value = 1.0;
      irisMat.uniforms.uDimmer.value = Math.min(1.6, consoleState.masterDimmer * strobeGate);
      irisMat.uniforms.uPrimary.value.copy(_glowColor);
      irisMat.uniforms.uSecondary.value.copy(secondaryColor);
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

/**
 * Towering Mecha Titan Colossus ("Festival Scenic" armored cyber guardian)
 * ~2.8m W x 4.6m H x 2.2m D — Titanium & brushed copper-gold armor plates, hydraulic legs,
 * spinning arc-reactor chest core, shoulder beacon emitters, and glowing cyber visor slit.
 */
export function buildMechGuardian(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x12151e,
    roughness: 0.72,
    metalness: 0.52,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x353f52,
    roughness: 0.34,
    metalness: 0.76,
  });
  const copperGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd48a3b,
    roughness: 0.26,
    metalness: 0.85,
  });
  const reactorMat = new THREE.MeshStandardMaterial({
    color: 0x0a1c28,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.2,
    metalness: 0.15,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x2a0f18,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.18,
    metalness: 0.12,
  });
  const shoulderBeamMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposables.push(frameMat, titaniumMat, copperGoldMat, reactorMat, visorMat, shoulderBeamMat);

  // 1. Armored Plinth Base
  const plinthGeo = new THREE.BoxGeometry(2.48, 0.28, 2.04);
  const plinth = new THREE.Mesh(plinthGeo, frameMat);
  plinth.position.set(0, 0.14, 0);
  const plinthTrimGeo = new THREE.BoxGeometry(2.24, 0.08, 0.14);
  const plinthTrim = new THREE.Mesh(plinthTrimGeo, reactorMat);
  plinthTrim.position.set(0, 0.22, 1.0);
  root.add(plinth, plinthTrim);

  // 2. Heavy Hydraulic Legs & Armored Knee Guards
  const footGeo = new THREE.BoxGeometry(0.62, 0.24, 0.88);
  const shinGeo = new THREE.BoxGeometry(0.46, 0.92, 0.54);
  const kneeGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.52, 8);
  kneeGeo.rotateZ(Math.PI / 2);
  const thighGeo = new THREE.BoxGeometry(0.52, 0.88, 0.58);
  const pistonGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.92, 8);

  for (const sx of [-1, 1] as const) {
    const foot = new THREE.Mesh(footGeo, titaniumMat);
    foot.position.set(sx * 0.62, 0.4, 0.12);
    const shin = new THREE.Mesh(shinGeo, frameMat);
    shin.position.set(sx * 0.62, 0.95, 0.02);
    shin.rotation.x = -0.08;
    const knee = new THREE.Mesh(kneeGeo, copperGoldMat);
    knee.position.set(sx * 0.62, 1.38, 0.26);
    const thigh = new THREE.Mesh(thighGeo, titaniumMat);
    thigh.position.set(sx * 0.58, 1.78, 0.0);
    thigh.rotation.z = sx * 0.08;
    const piston = new THREE.Mesh(pistonGeo, copperGoldMat);
    piston.position.set(sx * 0.84, 1.18, -0.14);
    root.add(foot, shin, knee, thigh, piston);
  }

  // 3. Pelvis & Armored Cyber Torso
  const pelvisGeo = new THREE.BoxGeometry(1.38, 0.42, 0.92);
  const pelvis = new THREE.Mesh(pelvisGeo, frameMat);
  pelvis.position.set(0, 2.18, 0);

  const chestGeo = new THREE.BoxGeometry(1.66, 1.18, 1.08);
  const chest = new THREE.Mesh(chestGeo, titaniumMat);
  chest.position.set(0, 2.94, 0.04);

  const sternumPlateGeo = new THREE.BoxGeometry(1.24, 0.96, 0.22);
  const sternumPlate = new THREE.Mesh(sternumPlateGeo, frameMat);
  sternumPlate.position.set(0, 2.94, 0.56);

  // Back Jet Thruster Fins
  const thrusterGeo = new THREE.BoxGeometry(0.42, 0.94, 0.44);
  for (const sx of [-1, 1] as const) {
    const thruster = new THREE.Mesh(thrusterGeo, frameMat);
    thruster.position.set(sx * 0.48, 3.05, -0.62);
    thruster.rotation.set(-0.22, 0, sx * 0.16);
    root.add(thruster);
  }
  root.add(pelvis, chest, sternumPlate);

  // 4. Spinning Audio-Reactive Arc-Reactor Chest Core (y = 2.96, z = 0.69)
  const reactorRingGeo = new THREE.TorusGeometry(0.32, 0.045, 8, 18);
  const reactorRing = new THREE.Mesh(reactorRingGeo, copperGoldMat);
  reactorRing.position.set(0, 2.96, 0.69);

  const turbineGroup = new THREE.Group();
  turbineGroup.position.set(0, 2.96, 0.71);
  const vaneGeo = new THREE.BoxGeometry(0.06, 0.5, 0.05);
  for (let k = 0; k < 4; k++) {
    const vane = new THREE.Mesh(vaneGeo, reactorMat);
    vane.rotation.z = (k * Math.PI) / 4;
    turbineGroup.add(vane);
  }
  const reactorOrbGeo = new THREE.SphereGeometry(0.17, 12, 10);
  const reactorOrb = new THREE.Mesh(reactorOrbGeo, reactorMat);
  turbineGroup.add(reactorOrb);
  root.add(reactorRing, turbineGroup);

  // 5. Flared Copper-Gold Shoulder Pauldrons & Micro Shoulder Beam Emitters
  const pauldronGeo = new THREE.BoxGeometry(0.74, 0.58, 0.88);
  const paulFinGeo = new THREE.ConeGeometry(0.18, 0.52, 4);
  const emitterPodGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.28, 10);
  const shoulderConeGeo = new THREE.CylinderGeometry(0.46, 0.09, 4.2, 12, 1, true);
  shoulderConeGeo.translate(0, 2.1, 0);
  const shoulderBeams: THREE.Mesh[] = [];

  for (const sx of [-1, 1] as const) {
    const pGrp = new THREE.Group();
    pGrp.position.set(sx * 1.12, 3.36, 0.06);
    pGrp.rotation.z = -sx * 0.24;

    const pMain = new THREE.Mesh(pauldronGeo, titaniumMat);
    const pTrim = new THREE.Mesh(paulFinGeo, copperGoldMat);
    pTrim.position.set(sx * 0.24, 0.42, 0);
    pTrim.rotation.z = -sx * 0.35;

    const emitter = new THREE.Mesh(emitterPodGeo, frameMat);
    emitter.position.set(0, 0.38, 0.2);
    emitter.rotation.x = 0.45;

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.095, 10), reactorMat);
    lens.rotation.x = -Math.PI / 2;
    lens.position.set(0, 0.145, 0);
    emitter.add(lens);
    disposables.push(lens.geometry);

    const sBeam = new THREE.Mesh(shoulderConeGeo, shoulderBeamMat);
    sBeam.position.set(0, 0.15, 0);
    sBeam.visible = false;
    sBeam.userData.excludeFromBounds = true;
    emitter.add(sBeam);
    shoulderBeams.push(sBeam);

    pGrp.add(pMain, pTrim, emitter);
    root.add(pGrp);
  }

  // 6. Cyber Gauntlet Arms
  const upperArmGeo = new THREE.CylinderGeometry(0.18, 0.16, 0.72, 8);
  const forearmGeo = new THREE.BoxGeometry(0.42, 0.86, 0.46);
  for (const sx of [-1, 1] as const) {
    const armGrp = new THREE.Group();
    armGrp.position.set(sx * 1.14, 2.86, 0.18);
    armGrp.rotation.set(-0.54, 0, sx * 0.16);
    const uArm = new THREE.Mesh(upperArmGeo, frameMat);
    uArm.position.set(0, -0.34, 0);
    const fArm = new THREE.Mesh(forearmGeo, titaniumMat);
    fArm.position.set(0, -0.82, 0.26);
    fArm.rotation.x = -0.45;
    const fTrim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.48), copperGoldMat);
    fTrim.position.set(0, -1.16, 0.42);
    fTrim.rotation.x = -0.45;
    disposables.push(fTrim.geometry);
    armGrp.add(uArm, fArm, fTrim);
    root.add(armGrp);
  }

  // 7. Angular Mecha Helmet Head, V-Crest Horns & Glowing Cyber Visor Slit
  const neckGeo = new THREE.CylinderGeometry(0.24, 0.3, 0.36, 8);
  const neck = new THREE.Mesh(neckGeo, frameMat);
  neck.position.set(0, 3.66, 0.08);

  const headGrp = new THREE.Group();
  headGrp.position.set(0, 4.02, 0.16);
  const helmGeo = new THREE.BoxGeometry(0.72, 0.64, 0.78);
  const helm = new THREE.Mesh(helmGeo, titaniumMat);
  const jawPlateGeo = new THREE.BoxGeometry(0.56, 0.26, 0.66);
  const jawPlate = new THREE.Mesh(jawPlateGeo, frameMat);
  jawPlate.position.set(0, -0.24, 0.08);

  const visorGeo = new THREE.BoxGeometry(0.64, 0.13, 0.12);
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 0.04, 0.38);

  const crestGeo = new THREE.ConeGeometry(0.11, 0.68, 4);
  for (const sx of [-1, 1] as const) {
    const crest = new THREE.Mesh(crestGeo, copperGoldMat);
    crest.position.set(sx * 0.28, 0.44, 0.14);
    crest.rotation.set(-0.24, 0, -sx * 0.52);
    headGrp.add(crest);
  }
  headGrp.add(helm, jawPlate, visor);
  root.add(neck, headGrp);

  disposables.push(
    plinthGeo,
    plinthTrimGeo,
    footGeo,
    shinGeo,
    kneeGeo,
    thighGeo,
    pistonGeo,
    pelvisGeo,
    chestGeo,
    sternumPlateGeo,
    thrusterGeo,
    reactorRingGeo,
    vaneGeo,
    reactorOrbGeo,
    pauldronGeo,
    paulFinGeo,
    emitterPodGeo,
    shoulderConeGeo,
    upperArmGeo,
    forearmGeo,
    neckGeo,
    helmGeo,
    jawPlateGeo,
    visorGeo,
    crestGeo
  );

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-1.42, 0, -1.05),
    new THREE.Vector3(1.42, 4.65, 1.05)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachScenicHitbox(
    root,
    data.id,
    2.84,
    4.65,
    2.1
  );
  disposables.push(hitMat, wireMat);

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 2.84,
    boxH: 4.65,
    boxD: 2.1,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, _delta, consoleState, audio, primaryColor, secondaryColor, idx) {
      const powerOn =
        consoleState.masterPower &&
        !consoleState.momentaryBlackoutHold &&
        consoleState.masterDimmer > 0.01;

      if (!powerOn) {
        for (const sb of shoulderBeams) sb.visible = false;
        if (reactorMat.emissiveIntensity !== 0) {
          reactorMat.color.setHex(0x0a1c28);
          reactorMat.emissive.setHex(0x000000);
          reactorMat.emissiveIntensity = 0;
          visorMat.color.setHex(0x2a0f18);
          visorMat.emissive.setHex(0x000000);
          visorMat.emissiveIntensity = 0;
        }
        return;
      }

      const wallNow = performance.now() * 0.001;
      const strobeGate = consoleState.manualStrobeHold
        ? Math.sin(wallNow * 44 + idx) > 0
          ? 1.75
          : 0.08
        : 1.0;
      const bassBoost = 1.0 + audio.bass * 1.25 + audio.beatPulse * 0.9;

      turbineGroup.rotation.z = time * (2.4 + audio.bass * 6.0) * (idx % 2 === 0 ? 1 : -1);
      headGrp.rotation.y = Math.sin(time * 0.85 + idx * 1.4) * 0.16;

      _glowColor.copy(primaryColor);
      if (_glowColor.r > 0.9 && _glowColor.g > 0.9 && _glowColor.b > 0.9) {
        _glowColor.setHex(0x00e5ff);
      }

      reactorMat.color.copy(_glowColor);
      reactorMat.emissive.copy(_glowColor);
      reactorMat.emissiveIntensity = 2.4 * consoleState.masterDimmer * bassBoost * strobeGate;

      visorMat.color.copy(secondaryColor);
      visorMat.emissive.copy(secondaryColor);
      visorMat.emissiveIntensity = 2.3 * consoleState.masterDimmer * bassBoost * strobeGate;

      shoulderBeamMat.color.copy(_glowColor);
      shoulderBeamMat.opacity = Math.min(
        0.34,
        (0.14 + audio.bass * 0.18) * consoleState.masterDimmer * strobeGate
      );
      for (const sb of shoulderBeams) {
        sb.visible = consoleState.masterDimmer > 0.05;
      }
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}

/**
 * Tesla Plasma Obelisk ("Festival Scenic" levitating energy totem)
 * ~1.9m W x 4.3m H x 1.9m D — Obsidian obelisk cradle with 4 copper containment pylons,
 * levitating geodesic Tesla plasma orb, 2 counter-tilted gyroscope rings & plasma arc spikes.
 */
export function buildPlasmaOrbTotem(data: VoxelBlock): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x10131c,
    roughness: 0.62,
    metalness: 0.36,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xc97b38,
    roughness: 0.28,
    metalness: 0.86,
  });
  const plasmaMat = new THREE.MeshStandardMaterial({
    color: 0x0b1630,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.16,
    metalness: 0.1,
  });
  const latticeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.35,
  });
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(obsidianMat, copperMat, plasmaMat, latticeMat, auraMat);

  // 1. Hexagonal Obsidian Plinth & Glowing Energy Conduit Collar
  const base1Geo = new THREE.CylinderGeometry(0.86, 0.96, 0.28, 8);
  const base1 = new THREE.Mesh(base1Geo, obsidianMat);
  base1.position.set(0, 0.14, 0);

  const base2Geo = new THREE.CylinderGeometry(0.66, 0.82, 0.24, 8);
  const base2 = new THREE.Mesh(base2Geo, obsidianMat);
  base2.position.set(0, 0.38, 0);

  const baseRingGeo = new THREE.TorusGeometry(0.72, 0.032, 8, 24);
  const baseRing = new THREE.Mesh(baseRingGeo, plasmaMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.set(0, 0.49, 0);

  // 2. Tapered Central Obelisk Column
  const colGeo = new THREE.CylinderGeometry(0.32, 0.5, 1.85, 8);
  const col = new THREE.Mesh(colGeo, obsidianMat);
  col.position.set(0, 1.38, 0);

  const emitterCupGeo = new THREE.CylinderGeometry(0.46, 0.24, 0.32, 8);
  const emitterCup = new THREE.Mesh(emitterCupGeo, copperMat);
  emitterCup.position.set(0, 2.38, 0);

  root.add(base1, base2, baseRing, col, emitterCup);

  // 3. Four Copper-Gold Containment Pylons Reaching Around the Levitating Core
  const pylonGeo = new THREE.BoxGeometry(0.16, 1.88, 0.22);
  const coilGeo = new THREE.TorusGeometry(0.16, 0.024, 6, 12);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4;
    const pGrp = new THREE.Group();
    pGrp.rotation.y = a;

    const pylon = new THREE.Mesh(pylonGeo, obsidianMat);
    pylon.position.set(0, 2.95, 0.68);
    pylon.rotation.x = 0.12;

    const coil = new THREE.Mesh(coilGeo, copperMat);
    coil.position.set(0, 3.62, 0.62);
    coil.rotation.x = Math.PI / 2;

    pGrp.add(pylon, coil);
    root.add(pGrp);
  }

  // 4. Levitating Geodesic Tesla Orb + Orbiting Gyroscope Rings + Spikes
  const orbAnchor = new THREE.Group();
  orbAnchor.position.set(0, 3.28, 0);
  root.add(orbAnchor);

  const orbCoreGeo = new THREE.IcosahedronGeometry(0.42, 1);
  const orbCore = new THREE.Mesh(orbCoreGeo, plasmaMat);

  const orbLatticeGeo = new THREE.IcosahedronGeometry(0.5, 1);
  const orbLattice = new THREE.Mesh(orbLatticeGeo, latticeMat);

  const orbAuraGeo = new THREE.SphereGeometry(0.76, 16, 12);
  const orbAura = new THREE.Mesh(orbAuraGeo, auraMat);
  orbAura.userData.excludeFromBounds = true;

  const gyroOuterGeo = new THREE.TorusGeometry(0.74, 0.032, 8, 28);
  const gyroOuter = new THREE.Mesh(gyroOuterGeo, copperMat);
  const gyroInnerGeo = new THREE.TorusGeometry(0.6, 0.026, 8, 24);
  const gyroInner = new THREE.Mesh(gyroInnerGeo, plasmaMat);

  const arcSpikeGeo = new THREE.ConeGeometry(0.055, 0.36, 5);
  const arcSpikes: THREE.Mesh[] = [];
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2;
    const sp = new THREE.Mesh(arcSpikeGeo, plasmaMat);
    sp.position.set(Math.cos(a) * 0.44, 0, Math.sin(a) * 0.44);
    sp.rotation.z = -Math.PI / 2;
    sp.rotation.y = -a;
    orbCore.add(sp);
    arcSpikes.push(sp);
  }

  orbAnchor.add(orbCore, orbLattice, orbAura, gyroOuter, gyroInner);

  // 5. Top Lightning Spire Finial (y = 4.05 .. 4.35)
  const topCrownGeo = new THREE.TorusGeometry(0.32, 0.035, 8, 16);
  const topCrown = new THREE.Mesh(topCrownGeo, copperMat);
  topCrown.rotation.x = Math.PI / 2;
  topCrown.position.set(0, 4.02, 0);
  const spireGeo = new THREE.ConeGeometry(0.09, 0.42, 6);
  const spire = new THREE.Mesh(spireGeo, plasmaMat);
  spire.position.set(0, 4.18, 0);
  root.add(topCrown, spire);

  disposables.push(
    base1Geo,
    base2Geo,
    baseRingGeo,
    colGeo,
    emitterCupGeo,
    pylonGeo,
    coilGeo,
    orbCoreGeo,
    orbLatticeGeo,
    orbAuraGeo,
    gyroOuterGeo,
    gyroInnerGeo,
    arcSpikeGeo,
    topCrownGeo,
    spireGeo
  );

  root.userData.localSolidBox = new THREE.Box3(
    new THREE.Vector3(-0.96, 0, -0.96),
    new THREE.Vector3(0.96, 4.38, 0.96)
  );

  const { hitBox, highlightWire, hitMat, wireMat } = attachScenicHitbox(
    root,
    data.id,
    1.92,
    4.38,
    1.92
  );
  disposables.push(hitMat, wireMat);

  return {
    data,
    root,
    hitBox,
    highlightWire,
    boxW: 1.92,
    boxH: 4.38,
    boxD: 1.92,
    setEraserHover(h) {
      highlightWire.visible = h;
    },
    update(time, _delta, consoleState, audio, primaryColor, secondaryColor, idx) {
      const powerOn =
        consoleState.masterPower &&
        !consoleState.momentaryBlackoutHold &&
        consoleState.masterDimmer > 0.01;

      if (!powerOn) {
        orbAura.visible = false;
        latticeMat.opacity = 0.22;
        if (plasmaMat.emissiveIntensity !== 0) {
          plasmaMat.color.setHex(0x0b1630);
          plasmaMat.emissive.setHex(0x000000);
          plasmaMat.emissiveIntensity = 0;
        }
        return;
      }

      const wallNow = performance.now() * 0.001;
      const strobeGate = consoleState.manualStrobeHold
        ? Math.sin(wallNow * 44 + idx) > 0
          ? 1.75
          : 0.08
        : 1.0;

      orbAnchor.position.y = 3.28 + Math.sin(time * 2.2 + idx) * 0.08;
      orbCore.rotation.y = time * 1.4;
      orbCore.rotation.x = time * 0.65;
      orbLattice.rotation.y = -time * 0.9;

      gyroOuter.rotation.x = time * 1.35 + idx;
      gyroOuter.rotation.y = time * 0.85;
      gyroInner.rotation.z = -time * 1.85;
      gyroInner.rotation.x = Math.PI * 0.35 + Math.cos(time * 1.2) * 0.4;

      const spikeScale = 0.85 + audio.high * 0.95 + audio.beatPulse * 0.65;
      for (const sp of arcSpikes) {
        sp.scale.set(1, spikeScale, 1);
      }

      const tgt = idx % 2 === 0 ? primaryColor : secondaryColor;
      _glowColor.copy(tgt);
      if (_glowColor.r > 0.9 && _glowColor.g > 0.9 && _glowColor.b > 0.9) {
        _glowColor.setHex(0x38bdf8);
      }

      const pulse = 1.0 + audio.bass * 1.25 + audio.beatPulse * 0.85;
      plasmaMat.color.copy(_glowColor);
      plasmaMat.emissive.copy(_glowColor);
      plasmaMat.emissiveIntensity = 2.4 * consoleState.masterDimmer * pulse * strobeGate;

      latticeMat.color.copy(secondaryColor);
      latticeMat.opacity = Math.min(0.9, (0.45 + audio.high * 0.45) * consoleState.masterDimmer);

      orbAura.visible = true;
      auraMat.color.copy(_glowColor);
      auraMat.opacity = Math.min(0.42, (0.16 + audio.bass * 0.2) * consoleState.masterDimmer * strobeGate);
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
