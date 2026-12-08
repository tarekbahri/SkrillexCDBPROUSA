import * as THREE from 'three';
import type { ExpandedLightingFxId, VoxelBlock } from '../types/stage';
import { resolveEffectiveCalibration } from './calibration';
import type { VoxelBlockInstance } from './fixtureBuilders';
import {
  attachOpticalReflectorLens,
  attachPressureManifold,
  attachRearNeutrikPanel,
  attachRiggingClamps,
  attachTouringSideHandles,
  createBeveledChassisGeometry,
  createSculptedYokeArmGeometry,
  SHARED_ANODIZED_BLACK_MAT,
  SHARED_BRUSHED_ALU_MAT,
  SHARED_CHROME_REFLECTOR_MAT,
  SHARED_POWDER_COAT_MAT,
  SHARED_RUBBER_MAT,
} from './hardwareReplicas';
import {
  SHARED_ALUMINUM_TRUSS_MAT,
  SHARED_BODY_MAT,
  SHARED_DARK_MAT,
  SHARED_HEATSINK_MAT,
  SHARED_STEEL_MAT,
  SHARED_UNIT_BOX_GEO,
  SHARED_UNIT_WIRE_GEO,
  createLightweightBeamConeMaterial,
} from './sharedMaterials';
import { createDmxOledTexture } from './stageTextures';

const MAT_GOLD_REFLECTOR = new THREE.MeshStandardMaterial({
  color: 0xd9a441,
  roughness: 0.2,
  metalness: 0.92,
});
const MAT_COPPER_BODY = new THREE.MeshStandardMaterial({
  color: 0x3b2a20,
  roughness: 0.45,
  metalness: 0.72,
});
const MAT_CHROME_MIRROR = new THREE.MeshStandardMaterial({
  color: 0xf1f5f9,
  roughness: 0.06,
  metalness: 0.98,
  flatShading: true,
});
const _tmpCol = new THREE.Color();
const _warmAmber = new THREE.Color(0xffb44c);
const _whiteHot = new THREE.Color(0xffffff);
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3(1, 1, 1);

export function getExpandedLightingFxDims(type: ExpandedLightingFxId): { w: number; h: number; d: number } {
  switch (type) {
    case 'robe_megapointe':
      return { w: 0.56, h: 0.76, d: 0.48 };
    case 'martin_mac_ultra':
      return { w: 0.68, h: 0.9, d: 0.58 };
    case 'claypaky_sharpy_x':
      return { w: 0.52, h: 0.72, d: 0.46 };
    case 'ayrton_perseo_beam':
      return { w: 0.62, h: 0.82, d: 0.52 };
    case 'retro_sunstrip_8':
      return { w: 1.15, h: 0.18, d: 0.18 };
    case 'portman_p1_retro':
      return { w: 1.08, h: 1.28, d: 0.34 };
    case 'astera_pixelbrick':
      return { w: 0.28, h: 0.28, d: 0.24 };
    case 'chauvet_nexus_5x5':
      return { w: 0.84, h: 0.84, d: 0.24 };
    case 'elation_chorus_line':
      return { w: 1.24, h: 0.4, d: 0.28 };
    case 'chauvet_color_strike_m':
      return { w: 0.58, h: 0.46, d: 0.26 };
    case 'acme_tornado_5':
      return { w: 1.18, h: 0.42, d: 0.28 };
    case 'kinetic_led_ring':
      return { w: 1.65, h: 0.34, d: 1.65 };
    case 'mirror_disco_ball':
      return { w: 1.12, h: 1.48, d: 1.12 };
    case 'confetti_stadium_blower':
      return { w: 0.78, h: 0.92, d: 0.88 };
    case 'low_fog_chiller':
      return { w: 0.86, h: 0.68, d: 0.64 };
  }
}

function addPart(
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

function makeEmissive(
  baseHex: number,
  disposables: Array<{ dispose: () => void }>,
  roughness = 0.16
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: baseHex,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness,
    metalness: 0.15,
  });
  disposables.push(m);
  return m;
}

export function isExpandedMoverFixture(type: ExpandedLightingFxId): boolean {
  return (
    type === 'robe_megapointe' ||
    type === 'martin_mac_ultra' ||
    type === 'claypaky_sharpy_x' ||
    type === 'ayrton_perseo_beam' ||
    type === 'acme_tornado_5' ||
    type === 'elation_chorus_line'
  );
}

export function buildExpandedLightingFxInstance(
  type: ExpandedLightingFxId,
  data: VoxelBlock,
  _glowTexture: THREE.Texture
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];
  const dims = getExpandedLightingFxDims(type);
  let onUpdate: VoxelBlockInstance['update'] = () => {};

  switch (type) {
    // 1–4. Flagship Touring Moving Heads (MegaPointe, MAC Ultra, Sharpy X Frame, Perseo Beam)
    case 'robe_megapointe':
    case 'martin_mac_ultra':
    case 'claypaky_sharpy_x':
    case 'ayrton_perseo_beam': {
      const cfg =
        type === 'martin_mac_ultra'
          ? { s: 1.18, trim: 0x38bdf8, lensR: 0.155, beamLen: 24, beamR: 1.35, sharp: false }
          : type === 'claypaky_sharpy_x'
          ? { s: 0.94, trim: 0xf59e0b, lensR: 0.115, beamLen: 26, beamR: 0.62, sharp: true }
          : type === 'ayrton_perseo_beam'
          ? { s: 1.06, trim: 0x22c55e, lensR: 0.135, beamLen: 28, beamR: 0.72, sharp: true }
          : { s: 1.0, trim: 0xef4444, lensR: 0.125, beamLen: 25, beamR: 0.82, sharp: true };

      const trimMat = new THREE.MeshStandardMaterial({ color: cfg.trim, roughness: 0.28, metalness: 0.72 });
      const dmxTex = createDmxOledTexture('ADDR 001 • RDM');
      const dmxMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: dmxTex,
        emissiveMap: dmxTex,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.75,
      });
      disposables.push(trimMat, dmxTex, dmxMat);
      // Touring beveled base box with OLED menu LCD, Omega clamps, Neutrik bay & carry handles
      addPart(root, createBeveledChassisGeometry(0.44 * cfg.s, 0.15 * cfg.s, 0.38 * cfg.s, 0.014), SHARED_POWDER_COAT_MAT, disposables, 0, 0.075 * cfg.s, 0);
      addPart(root, new THREE.PlaneGeometry(0.14 * cfg.s, 0.055 * cfg.s), dmxMat, disposables, 0, 0.078 * cfg.s, 0.192 * cfg.s);
      attachRiggingClamps(root, [-0.14 * cfg.s, 0.14 * cfg.s], 0.005, 0, disposables, true);
      attachRearNeutrikPanel(root, 0.30 * cfg.s, 0.075 * cfg.s, -0.192 * cfg.s, disposables, cfg.s * 0.85);
      attachTouringSideHandles(root, 0.22 * cfg.s, 0.075 * cfg.s, 0);

      const yoke = new THREE.Group();
      yoke.position.set(0, 0.15 * cfg.s, 0);
      root.add(yoke);
      addPart(yoke, createBeveledChassisGeometry(0.42 * cfg.s, 0.068 * cfg.s, 0.18 * cfg.s, 0.01), SHARED_ANODIZED_BLACK_MAT, disposables, 0, 0.032 * cfg.s, 0);
      const sculptedArmGeo = createSculptedYokeArmGeometry(0.15 * cfg.s, 0.36 * cfg.s, 0.07 * cfg.s);
      disposables.push(sculptedArmGeo);
      for (const sx of [-0.18 * cfg.s, 0.18 * cfg.s]) {
        const arm = new THREE.Mesh(sculptedArmGeo, SHARED_POWDER_COAT_MAT);
        arm.position.set(sx, 0.035 * cfg.s, 0);
        yoke.add(arm);
        addPart(yoke, new THREE.BoxGeometry(0.08 * cfg.s, 0.045 * cfg.s, 0.095 * cfg.s), trimMat, disposables, sx, 0.25 * cfg.s, 0);
      }

      const head = new THREE.Group();
      head.position.set(0, 0.42 * cfg.s, 0);
      yoke.add(head);
      addPart(head, new THREE.CylinderGeometry(cfg.lensR * 1.14, cfg.lensR * 1.24, 0.42 * cfg.s, 16), SHARED_POWDER_COAT_MAT, disposables, 0, 0, 0, Math.PI / 2, 0, 0);
      addPart(head, new THREE.CylinderGeometry(cfg.lensR * 1.28, cfg.lensR * 1.28, 0.12 * cfg.s, 16), SHARED_HEATSINK_MAT, disposables, 0, 0, -0.14 * cfg.s, Math.PI / 2, 0, 0);
      addPart(head, new THREE.TorusGeometry(cfg.lensR * 1.08, 0.018, 8, 20), trimMat, disposables, 0, 0, 0.21 * cfg.s);
      attachOpticalReflectorLens(head, cfg.lensR * 1.02, 0, 0, 0.205 * cfg.s, Math.PI / 2, false, disposables);
      const lensMat = makeEmissive(0x111827, disposables, 0.08);
      addPart(head, new THREE.CircleGeometry(cfg.lensR * 0.88, 16), lensMat, disposables, 0, 0, 0.198 * cfg.s);

      // Volumetric beam cone (origin at lens -> shoots along +Z)
      const coneGeo = new THREE.CylinderGeometry(cfg.lensR * 0.9, cfg.beamR, cfg.beamLen, 14, 1, true);
      coneGeo.translate(0, -cfg.beamLen / 2, 0);
      coneGeo.rotateX(-Math.PI / 2);
      const coneMat = createLightweightBeamConeMaterial(cfg.sharp);
      const cone = addPart(head, coneGeo, coneMat, disposables, 0, 0, 0.22 * cfg.s);
      cone.userData.excludeFromBounds = true;
      disposables.push(coneMat);

      onUpdate = (time, _d, cs, audio, primary, secondary, idx) => {
        const cal = resolveEffectiveCalibration(data, cs);
        const dmxOn = cs.dmxGroups ? cs.dmxGroups[cal.dmxGroup] !== false : true;
        const active =
          cs.masterPower &&
          !cs.momentaryBlackoutHold &&
          cs.activeGroups.movingHeads &&
          dmxOn &&
          cs.masterDimmer > 0.01;
        const wallNow = performance.now() * 0.001;
        const strobe = cs.manualStrobeHold ? (Math.sin(wallNow * 44) > 0 ? 1.5 : 0) : 1.0;

        const spd = 0.75 + (cs.movementSpeed ?? 0.45) * 1.5;
        const panRaw = Math.sin(time * spd * 0.7 + idx * 0.7) * 0.72 + cs.moverPanOffset * 0.95 + cal.panOffset * 1.1;
        const tiltRaw = 0.15 + Math.cos(time * spd * 0.52 + idx * 0.5) * 0.42 + cs.moverTiltOffset * 0.65 - cal.tiltOffset * 0.75;
        yoke.rotation.y = cal.invertPan ? -panRaw : panRaw;
        head.rotation.x = cal.invertTilt ? -tiltRaw : tiltRaw;

        cone.visible = active && strobe > 0.01;
        if (!active || strobe <= 0.01) {
          lensMat.emissiveIntensity = 0;
          return;
        }
        const col = idx % 2 === 0 ? primary : secondary;
        if (cs.manualBlinderHold) _tmpCol.copy(_whiteHot);
        else _tmpCol.copy(col);
        lensMat.emissive.copy(_tmpCol);
        lensMat.emissiveIntensity = (1.7 + audio.bass * 1.2) * cs.masterDimmer * strobe;
        (coneMat.uniforms.uColor.value as THREE.Color).copy(_tmpCol);
        const zoom = Math.max(0.45, Math.min(2.2, (cs.beamZoom ?? 1.0) * (cal.beamThickness ?? 1.0)));
        cone.scale.set(zoom, zoom, 1);
        coneMat.uniforms.uIntensity.value =
          Math.min(0.68, (0.28 + audio.bass * 0.24 + (cs.hazeDensity ?? 0.42) * 0.22) * cs.masterDimmer * strobe);
      };
      break;
    }

    // 5. Showtec Sunstrip Active 8-Cell Halogen Warm Blinder Bar
    case 'retro_sunstrip_8': {
      addPart(root, createBeveledChassisGeometry(1.12, 0.125, 0.145, 0.01), SHARED_POWDER_COAT_MAT, disposables, 0, 0.09, 0);
      addPart(root, new THREE.BoxGeometry(1.06, 0.09, 0.02), SHARED_HEATSINK_MAT, disposables, 0, 0.09, -0.075);
      attachRiggingClamps(root, [-0.42, 0.42], 0.155, 0, disposables, false);
      attachRearNeutrikPanel(root, 0.42, 0.09, -0.082, disposables, 0.8);
      const cellMats: THREE.MeshStandardMaterial[] = [];
      for (let i = 0; i < 8; i++) {
        const x = -0.47 + (i / 7) * 0.94;
        addPart(root, new THREE.CylinderGeometry(0.052, 0.036, 0.042, 12), MAT_GOLD_REFLECTOR, disposables, x, 0.09, 0.068, Math.PI / 2, 0, 0);
        addPart(root, new THREE.TorusGeometry(0.053, 0.006, 6, 12), SHARED_BRUSHED_ALU_MAT, disposables, x, 0.09, 0.086);
        const cm = makeEmissive(0x2a1f10, disposables, 0.12);
        cellMats.push(cm);
        addPart(root, new THREE.SphereGeometry(0.032, 8, 6), cm, disposables, x, 0.09, 0.078);
      }
      onUpdate = (time, _d, cs, audio, primary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.activeGroups.movingHeads && cs.masterDimmer > 0.01;
        const blinder = cs.manualBlinderHold ? 2.4 : 1.0;
        for (let i = 0; i < 8; i++) {
          const chase = 0.5 + 0.5 * Math.sin(time * (4.0 + (cs.movementSpeed ?? 0.45) * 6.0) - i * 0.72);
          _tmpCol.copy(_warmAmber).lerp(primary, 0.22);
          cellMats[i].emissive.copy(_tmpCol);
          cellMats[i].emissiveIntensity = on ? (0.35 + chase * 1.45 + audio.bass * 0.9) * blinder * cs.masterDimmer : 0;
        }
      };
      break;
    }

    // 6. Portman P1 Retro 7-Hex Tungsten Halogen Honeycomb Lamp (iconic festival stage light!)
    case 'portman_p1_retro': {
      // Heavy steel baseplate + tubular upright fork arms + Neutrik power box
      addPart(root, createBeveledChassisGeometry(0.70, 0.058, 0.32, 0.01), SHARED_POWDER_COAT_MAT, disposables, 0, 0.03, 0);
      addPart(root, new THREE.CylinderGeometry(0.026, 0.03, 0.54, 10), SHARED_BRUSHED_ALU_MAT, disposables, -0.33, 0.29, 0);
      addPart(root, new THREE.CylinderGeometry(0.026, 0.03, 0.54, 10), SHARED_BRUSHED_ALU_MAT, disposables, 0.33, 0.29, 0);
      attachRearNeutrikPanel(root, 0.32, 0.035, -0.162, disposables, 0.85);
      const cy = 0.76;
      const cellCoords: Array<[number, number]> = [[0, 0]];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        cellCoords.push([Math.cos(a) * 0.34, Math.sin(a) * 0.34]);
      }
      const bulbMats: THREE.MeshStandardMaterial[] = [];
      for (const [cx, oy] of cellCoords) {
        addPart(root, new THREE.CylinderGeometry(0.188, 0.15, 0.22, 6), MAT_COPPER_BODY, disposables, cx, cy + oy, 0, Math.PI / 2, 0, 0);
        addPart(root, new THREE.CylinderGeometry(0.168, 0.09, 0.14, 6), MAT_GOLD_REFLECTOR, disposables, cx, cy + oy, 0.05, Math.PI / 2, 0, 0);
        addPart(root, new THREE.TorusGeometry(0.16, 0.008, 6, 6), SHARED_ANODIZED_BLACK_MAT, disposables, cx, cy + oy, 0.11);
        const bm = makeEmissive(0x3b2410, disposables, 0.1);
        bulbMats.push(bm);
        addPart(root, new THREE.SphereGeometry(0.068, 10, 8), bm, disposables, cx, cy + oy, 0.09);
      }
      onUpdate = (time, _d, cs, audio, primary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.activeGroups.movingHeads && cs.masterDimmer > 0.01;
        const boost = cs.manualBlinderHold ? 2.5 : 1.0;
        for (let i = 0; i < bulbMats.length; i++) {
          const wave = i === 0 ? 0.9 + audio.bass * 0.8 : 0.45 + 0.55 * Math.sin(time * 3.4 + i * 1.05);
          _tmpCol.copy(_warmAmber).lerp(primary, 0.15);
          bulbMats[i].emissive.copy(_tmpCol);
          bulbMats[i].emissiveIntensity = on ? wave * 1.85 * boost * cs.masterDimmer : 0;
        }
      };
      break;
    }

    // 7. Astera PixelBrick Wireless IP65 Accent Cube
    case 'astera_pixelbrick': {
      addPart(root, createBeveledChassisGeometry(0.24, 0.22, 0.18, 0.012), SHARED_ANODIZED_BLACK_MAT, disposables, 0, 0.12, 0);
      addPart(root, new THREE.BoxGeometry(0.26, 0.03, 0.2), SHARED_BRUSHED_ALU_MAT, disposables, 0, 0.015, 0);
      const faceMat = makeEmissive(0x1e293b, disposables, 0.22);
      addPart(root, new THREE.BoxGeometry(0.21, 0.19, 0.05), faceMat, disposables, 0, 0.12, 0.095);
      onUpdate = (time, _d, cs, audio, primary, secondary, idx) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        _tmpCol.copy(primary).lerp(secondary, 0.5 + 0.5 * Math.sin(time * 2.5 + idx));
        faceMat.emissive.copy(_tmpCol);
        faceMat.emissiveIntensity = on ? (1.5 + audio.mid * 1.1) * cs.masterDimmer : 0;
      };
      break;
    }

    // 8. Chauvet Nexus 5x5 RGBW Matrix Blinder Panel (25 pixel cells!)
    case 'chauvet_nexus_5x5': {
      addPart(root, createBeveledChassisGeometry(0.82, 0.82, 0.16, 0.014), SHARED_POWDER_COAT_MAT, disposables, 0, 0.42, 0);
      addPart(root, new THREE.BoxGeometry(0.84, 0.04, 0.18), SHARED_BRUSHED_ALU_MAT, disposables, 0, 0.83, 0);
      attachRiggingClamps(root, [-0.28, 0.28], 0.85, 0, disposables, false);
      attachRearNeutrikPanel(root, 0.42, 0.42, -0.084, disposables, 0.9);
      const cells: THREE.MeshStandardMaterial[] = [];
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          const x = -0.3 + c * 0.15;
          const y = 0.12 + r * 0.15;
          addPart(root, new THREE.BoxGeometry(0.13, 0.13, 0.018), SHARED_CHROME_REFLECTOR_MAT, disposables, x, y, 0.078);
          const m = makeEmissive(0x141821, disposables, 0.14);
          cells.push(m);
          addPart(root, new THREE.BoxGeometry(0.11, 0.11, 0.032), m, disposables, x, y, 0.088);
        }
      }
      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.activeGroups.movingHeads && cs.masterDimmer > 0.01;
        for (let i = 0; i < 25; i++) {
          const r = Math.floor(i / 5);
          const c = i % 5;
          const d = Math.hypot(r - 2, c - 2);
          const wave = Math.sin(time * 5.2 - d * 1.35) * 0.5 + 0.5;
          _tmpCol.copy(primary).lerp(secondary, wave);
          if (cs.manualBlinderHold) _tmpCol.copy(_whiteHot);
          cells[i].emissive.copy(_tmpCol);
          cells[i].emissiveIntensity = on ? (0.4 + wave * 1.7 + audio.bass * 0.8) * cs.masterDimmer : 0;
        }
      };
      break;
    }

    // 9. Elation Chorus Line 16 Motorized Tilt Pixel Batten
    case 'elation_chorus_line': {
      addPart(root, createBeveledChassisGeometry(1.18, 0.09, 0.22, 0.01), SHARED_POWDER_COAT_MAT, disposables, 0, 0.045, 0);
      attachRiggingClamps(root, [-0.36, 0.36], 0.004, 0, disposables, true);
      const yokeArmGeo = createSculptedYokeArmGeometry(0.12, 0.24, 0.055);
      disposables.push(yokeArmGeo);
      for (const sx of [-0.56, 0.56]) {
        const arm = new THREE.Mesh(yokeArmGeo, SHARED_ANODIZED_BLACK_MAT);
        arm.position.set(sx, 0.045, 0);
        root.add(arm);
      }
      const bar = new THREE.Group();
      bar.position.set(0, 0.26, 0);
      root.add(bar);
      addPart(bar, createBeveledChassisGeometry(1.08, 0.14, 0.18, 0.012), SHARED_POWDER_COAT_MAT, disposables, 0, 0, 0);
      addPart(bar, new THREE.BoxGeometry(1.02, 0.11, 0.03), SHARED_HEATSINK_MAT, disposables, 0, 0, -0.095);
      attachRearNeutrikPanel(bar, 0.44, 0, -0.11, disposables, 0.85);
      const pixMats: THREE.MeshStandardMaterial[] = [];
      for (let i = 0; i < 12; i++) {
        const x = -0.49 + (i / 11) * 0.98;
        addPart(bar, new THREE.TorusGeometry(0.038, 0.006, 6, 12), SHARED_BRUSHED_ALU_MAT, disposables, x, 0, 0.092);
        const pm = makeEmissive(0x111827, disposables, 0.12);
        pixMats.push(pm);
        addPart(bar, new THREE.CylinderGeometry(0.034, 0.034, 0.03, 10), pm, disposables, x, 0, 0.095, Math.PI / 2, 0, 0);
      }
      const sheetGeo = new THREE.PlaneGeometry(1.04, 14.0);
      sheetGeo.translate(0, -7.0, 0);
      sheetGeo.rotateX(-Math.PI / 2);
      const sheetMat = createLightweightBeamConeMaterial(false);
      const sheet = addPart(bar, sheetGeo, sheetMat, disposables, 0, 0, 0.11);
      sheet.userData.excludeFromBounds = true;
      disposables.push(sheetMat);
      onUpdate = (time, _d, cs, audio, primary, secondary, idx) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.activeGroups.movingHeads && cs.masterDimmer > 0.01;
        bar.rotation.x = Math.sin(time * (1.2 + (cs.movementSpeed ?? 0.45)) + idx * 0.5) * 0.55 + cs.moverTiltOffset * 0.6;
        sheet.visible = on;
        for (let i = 0; i < pixMats.length; i++) {
          const w = 0.5 + 0.5 * Math.sin(time * 4.5 + i * 0.55);
          _tmpCol.copy(primary).lerp(secondary, w);
          pixMats[i].emissive.copy(_tmpCol);
          pixMats[i].emissiveIntensity = on ? (0.8 + w * 1.4 + audio.high * 0.8) * cs.masterDimmer : 0;
        }
        (sheetMat.uniforms.uColor.value as THREE.Color).copy(primary);
        sheetMat.uniforms.uIntensity.value = on ? (0.22 + audio.bass * 0.22) * cs.masterDimmer : 0;
      };
      break;
    }

    // 10. Chauvet Color Strike M Motorized IP65 Strobe/Wash
    case 'chauvet_color_strike_m': {
      addPart(root, createBeveledChassisGeometry(0.52, 0.08, 0.22, 0.01), SHARED_POWDER_COAT_MAT, disposables, 0, 0.04, 0);
      attachRiggingClamps(root, [-0.18, 0.18], 0.004, 0, disposables, true);
      const strikeArm = createSculptedYokeArmGeometry(0.12, 0.28, 0.055);
      disposables.push(strikeArm);
      for (const sx of [-0.25, 0.25]) {
        const arm = new THREE.Mesh(strikeArm, SHARED_ANODIZED_BLACK_MAT);
        arm.position.set(sx, 0.04, 0);
        root.add(arm);
      }
      const tilt = new THREE.Group();
      tilt.position.set(0, 0.28, 0);
      root.add(tilt);
      addPart(tilt, createBeveledChassisGeometry(0.46, 0.28, 0.16, 0.012), SHARED_POWDER_COAT_MAT, disposables, 0, 0, 0);
      addPart(tilt, new THREE.BoxGeometry(0.42, 0.24, 0.025), SHARED_HEATSINK_MAT, disposables, 0, 0, -0.085);
      attachRearNeutrikPanel(tilt, 0.3, 0, -0.098, disposables, 0.8);
      const washMat = makeEmissive(0x111827, disposables, 0.18);
      const tubeMat = makeEmissive(0x1f2937, disposables, 0.08);
      addPart(tilt, new THREE.BoxGeometry(0.42, 0.085, 0.025), washMat, disposables, 0, 0.085, 0.082);
      addPart(tilt, new THREE.BoxGeometry(0.42, 0.085, 0.025), washMat, disposables, 0, -0.085, 0.082);
      addPart(tilt, new THREE.BoxGeometry(0.43, 0.052, 0.018), SHARED_CHROME_REFLECTOR_MAT, disposables, 0, 0, 0.076);
      addPart(tilt, new THREE.BoxGeometry(0.42, 0.036, 0.032), tubeMat, disposables, 0, 0, 0.088);
      onUpdate = (time, _d, cs, audio, primary, secondary, idx) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.activeGroups.movingHeads && cs.masterDimmer > 0.01;
        tilt.rotation.x = Math.sin(time * 1.4 + idx) * 0.45 + cs.moverTiltOffset * 0.5;
        washMat.emissive.copy(idx % 2 === 0 ? primary : secondary);
        washMat.emissiveIntensity = on ? (1.2 + audio.mid * 1.1) * cs.masterDimmer : 0;
        const flash = cs.manualStrobeHold
          ? Math.sin(performance.now() * 0.045) > 0 ? 3.2 : 0
          : audio.beatPulse > 0.5 ? 2.4 : 0.25;
        tubeMat.emissive.copy(_whiteHot);
        tubeMat.emissiveIntensity = on ? flash * cs.masterDimmer : 0;
      };
      break;
    }

    // 11. ACME Tornado 5-Head Independent Moving Beam Bar
    case 'acme_tornado_5': {
      addPart(root, createBeveledChassisGeometry(1.14, 0.12, 0.24, 0.012), SHARED_POWDER_COAT_MAT, disposables, 0, 0.06, 0);
      attachRiggingClamps(root, [-0.4, 0.4], 0.005, 0, disposables, true);
      attachRearNeutrikPanel(root, 0.48, 0.06, -0.122, disposables, 0.85);
      const heads: THREE.Group[] = [];
      const lensMats: THREE.MeshStandardMaterial[] = [];
      const coneMats: THREE.ShaderMaterial[] = [];
      const cones: THREE.Mesh[] = [];
      const cGeo = new THREE.CylinderGeometry(0.055, 0.36, 17, 10, 1, true);
      cGeo.translate(0, -8.5, 0);
      cGeo.rotateX(-Math.PI / 2);
      disposables.push(cGeo);
      for (let i = 0; i < 5; i++) {
        const x = -0.44 + i * 0.22;
        addPart(root, createBeveledChassisGeometry(0.14, 0.14, 0.1, 0.01), SHARED_ANODIZED_BLACK_MAT, disposables, x, 0.18, 0);
        const h = new THREE.Group();
        h.position.set(x, 0.26, 0);
        root.add(h);
        addPart(h, new THREE.CylinderGeometry(0.072, 0.078, 0.18, 12), SHARED_POWDER_COAT_MAT, disposables, 0, 0, 0, Math.PI / 2, 0, 0);
        attachOpticalReflectorLens(h, 0.068, 0, 0, 0.09, Math.PI / 2, false, disposables);
        const lm = makeEmissive(0x111827, disposables, 0.1);
        lensMats.push(lm);
        addPart(h, new THREE.CircleGeometry(0.056, 12), lm, disposables, 0, 0, 0.088);
        const cm = createLightweightBeamConeMaterial(true);
        disposables.push(cm);
        coneMats.push(cm);
        const cone = new THREE.Mesh(cGeo, cm);
        cone.position.set(0, 0, 0.1);
        cone.userData.excludeFromBounds = true;
        h.add(cone);
        cones.push(cone);
        heads.push(h);
      }
      onUpdate = (time, _d, cs, audio, primary, secondary, idx) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.activeGroups.movingHeads && cs.masterDimmer > 0.01;
        for (let i = 0; i < 5; i++) {
          heads[i].rotation.x = Math.sin(time * (1.8 + (cs.movementSpeed ?? 0.45) * 1.4) + i * 0.6 + idx) * 0.52 + cs.moverTiltOffset * 0.5;
          heads[i].rotation.y = (i - 2) * 0.12 * cs.beamSpread + Math.cos(time * 1.3 + i) * 0.18;
          cones[i].visible = on;
          const col = i % 2 === 0 ? primary : secondary;
          lensMats[i].emissive.copy(col);
          lensMats[i].emissiveIntensity = on ? (1.6 + audio.bass) * cs.masterDimmer : 0;
          (coneMats[i].uniforms.uColor.value as THREE.Color).copy(col);
          coneMats[i].uniforms.uIntensity.value = on ? (0.28 + audio.bass * 0.24) * cs.masterDimmer : 0;
        }
      };
      break;
    }

    // 12. Motorized Kinetic LED Winch Halo Ring (1.65m double-sided glowing ring on 3 steel winch cables)
    case 'kinetic_led_ring': {
      const ringWrap = new THREE.Group();
      ringWrap.position.set(0, 0.18, 0);
      root.add(ringWrap);
      addPart(ringWrap, new THREE.TorusGeometry(0.76, 0.048, 10, 32), SHARED_DARK_MAT, disposables, 0, 0, 0, Math.PI / 2, 0, 0);
      const glowMat = makeEmissive(0xf8fafc, disposables, 0.14);
      addPart(ringWrap, new THREE.TorusGeometry(0.76, 0.036, 8, 32), glowMat, disposables, 0, -0.032, 0, Math.PI / 2, 0, 0);
      addPart(ringWrap, new THREE.TorusGeometry(0.76, 0.028, 8, 32), glowMat, disposables, 0, 0.032, 0, Math.PI / 2, 0, 0);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        addPart(ringWrap, new THREE.CylinderGeometry(0.008, 0.008, 1.8, 5), SHARED_STEEL_MAT, disposables, Math.cos(a) * 0.76, 0.9, Math.sin(a) * 0.76);
      }
      onUpdate = (time, _d, cs, audio, primary, secondary, idx) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        if (on) {
          ringWrap.position.y = 0.18 + Math.sin(time * 1.4 + idx * 0.85) * 0.45;
          ringWrap.rotation.x = Math.sin(time * 0.9 + idx) * 0.28;
          ringWrap.rotation.z = Math.cos(time * 1.1 + idx) * 0.24;
        }
        _tmpCol.copy(primary).lerp(secondary, 0.5 + 0.5 * Math.sin(time * 2.2 + idx));
        glowMat.emissive.copy(_tmpCol);
        glowMat.emissiveIntensity = on ? (1.7 + audio.bass * 1.2) * cs.masterDimmer : 0;
      };
      break;
    }

    // 13. Giant 1m Club Mirror Disco Ball (rotating faceted chrome sphere + sparkling light rays!)
    case 'mirror_disco_ball': {
      addPart(root, new THREE.CylinderGeometry(0.14, 0.16, 0.18, 12), SHARED_DARK_MAT, disposables, 0, 1.38, 0);
      addPart(root, new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8), SHARED_ALUMINUM_TRUSS_MAT, disposables, 0, 1.15, 0);
      const ball = new THREE.Group();
      ball.position.set(0, 0.62, 0);
      root.add(ball);
      addPart(ball, new THREE.SphereGeometry(0.5, 22, 16), MAT_CHROME_MIRROR, disposables);
      const rayMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposables.push(rayMat);
      const raysGroup = new THREE.Group();
      raysGroup.userData.excludeFromBounds = true;
      ball.add(raysGroup);
      const rayGeo = new THREE.ConeGeometry(0.14, 9.5, 5, 1, true);
      rayGeo.translate(0, -4.75, 0);
      disposables.push(rayGeo);
      for (let i = 0; i < 18; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / 18);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const dir = new THREE.Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
        const r = new THREE.Mesh(rayGeo, rayMat);
        r.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
        raysGroup.add(r);
      }
      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        ball.rotation.y = time * (on ? 0.55 + (cs.movementSpeed ?? 0.45) * 0.4 : 0.08);
        raysGroup.visible = on;
        _tmpCol.copy(_whiteHot).lerp(primary, 0.35).lerp(secondary, 0.2 * Math.sin(time * 2));
        rayMat.color.copy(_tmpCol);
        rayMat.opacity = on ? Math.min(0.45, (0.18 + audio.high * 0.22) * cs.masterDimmer) : 0;
      };
      break;
    }

    // 14. Stadium Confetti Blower Cannon (MagicFX-style flightcase blower + fluttering metallic confetti!)
    case 'confetti_stadium_blower': {
      addPart(root, createBeveledChassisGeometry(0.68, 0.42, 0.64, 0.014), SHARED_POWDER_COAT_MAT, disposables, 0, 0.21, 0);
      addPart(root, new THREE.BoxGeometry(0.7, 0.04, 0.66), SHARED_BRUSHED_ALU_MAT, disposables, 0, 0.42, 0);
      addPart(root, new THREE.BoxGeometry(0.7, 0.036, 0.66), SHARED_BRUSHED_ALU_MAT, disposables, 0, 0.025, 0);
      attachTouringSideHandles(root, 0.34, 0.21, 0);
      attachRearNeutrikPanel(root, 0.38, 0.21, -0.322, disposables, 0.9);
      attachPressureManifold(root, -0.22, 0.44, 0.18, disposables, -0.2);
      // Angled launch barrel + flange collar + hopper intake funnel
      addPart(root, new THREE.CylinderGeometry(0.15, 0.17, 0.72, 16), SHARED_BRUSHED_ALU_MAT, disposables, 0, 0.62, 0.14, 0.65, 0, 0);
      addPart(root, new THREE.TorusGeometry(0.156, 0.014, 8, 18), SHARED_ANODIZED_BLACK_MAT, disposables, 0, 0.9, 0.35, 0.65, 0, 0);
      addPart(root, new THREE.CylinderGeometry(0.19, 0.11, 0.24, 12), SHARED_ANODIZED_BLACK_MAT, disposables, 0, 0.66, -0.18);

      const COUNT = 48;
      const pGeo = new THREE.PlaneGeometry(0.12, 0.06);
      const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
      const instMesh = new THREE.InstancedMesh(pGeo, pMat, COUNT);
      instMesh.frustumCulled = false;
      instMesh.userData.excludeFromBounds = true;
      const palette = [0x38bdf8, 0xf43f5e, 0xfbbf24, 0x34d399, 0xe879f9, 0xffffff];
      const seeds = Array.from({ length: COUNT }, (_, i) => ({
        phase: (i / COUNT) * 3.0,
        vx: ((i * 73) % 100) / 50 - 1,
        vz: 0.6 + ((i * 37) % 100) / 70,
        spin: 3 + (i % 5) * 1.4,
      }));
      for (let i = 0; i < COUNT; i++) {
        _tmpCol.setHex(palette[i % palette.length]);
        instMesh.setColorAt(i, _tmpCol);
      }
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
      root.add(instMesh);
      disposables.push(pGeo, pMat);

      onUpdate = (time, _d, cs, audio) => {
        const fire =
          cs.masterPower &&
          !cs.momentaryBlackoutHold &&
          (cs.sparksBurst || cs.cryoBurst || cs.manualBlinderHold || audio.beatPulse > 0.42);
        instMesh.visible = Boolean(cs.masterPower && !cs.momentaryBlackoutHold);
        if (!instMesh.visible) return;
        const boost = fire ? 1.35 : 0.78;
        for (let i = 0; i < COUNT; i++) {
          const s = seeds[i];
          const age = (time * 0.9 * boost + s.phase) % 2.4;
          const x = s.vx * age * 1.45 + Math.sin(time * 3.2 + i) * 0.25;
          const y = 0.78 + age * 3.6 - age * age * 1.35;
          const z = 0.4 + s.vz * age * 1.85;
          _pos.set(x, Math.max(0.05, y), z);
          _euler.set(time * s.spin + i, time * s.spin * 0.7, i * 0.5);
          _quat.setFromEuler(_euler);
          const sc = fire ? 1.15 : 0.7;
          _scale.set(sc, sc, sc);
          _mat4.compose(_pos, _quat, _scale);
          instMesh.setMatrixAt(i, _mat4);
        }
        instMesh.instanceMatrix.needsUpdate = true;
      };
      break;
    }

    // 15. Low-Lying Heavy Dry-Ice Fog Chiller (touring flightcase + ribbed flex duct + rolling floor cloud)
    case 'low_fog_chiller': {
      addPart(root, createBeveledChassisGeometry(0.82, 0.54, 0.58, 0.014), SHARED_POWDER_COAT_MAT, disposables, 0, 0.3, 0);
      addPart(root, new THREE.BoxGeometry(0.85, 0.04, 0.61), SHARED_BRUSHED_ALU_MAT, disposables, 0, 0.58, 0);
      addPart(root, new THREE.BoxGeometry(0.85, 0.04, 0.61), SHARED_BRUSHED_ALU_MAT, disposables, 0, 0.06, 0);
      addPart(root, new THREE.BoxGeometry(0.54, 0.14, 0.025), SHARED_HEATSINK_MAT, disposables, -0.08, 0.44, 0.295);
      addPart(root, new THREE.CylinderGeometry(0.11, 0.11, 0.28, 14), SHARED_ANODIZED_BLACK_MAT, disposables, 0, 0.22, 0.36, Math.PI / 2, 0, 0);
      addPart(root, new THREE.TorusGeometry(0.114, 0.012, 8, 16), SHARED_BRUSHED_ALU_MAT, disposables, 0, 0.22, 0.49);
      attachTouringSideHandles(root, 0.41, 0.3, 0);
      attachRearNeutrikPanel(root, 0.4, 0.3, -0.292, disposables, 0.9);
      attachPressureManifold(root, -0.28, 0.3, 0.292, disposables, -0.18);
      const ledMat = makeEmissive(0x0ea5e9, disposables, 0.2);
      addPart(root, new THREE.BoxGeometry(0.16, 0.06, 0.02), ledMat, disposables, 0.22, 0.44, 0.3);

      const fogMat = new THREE.MeshBasicMaterial({
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      });
      disposables.push(fogMat);
      const puffs: THREE.Mesh[] = [];
      const puffGeo = new THREE.SphereGeometry(0.65, 10, 7);
      puffGeo.scale(1.8, 0.28, 1.5);
      disposables.push(puffGeo);
      for (let i = 0; i < 6; i++) {
        const p = new THREE.Mesh(puffGeo, fogMat);
        p.userData.excludeFromBounds = true;
        root.add(p);
        puffs.push(p);
      }
      onUpdate = (time, _d, cs, audio, primary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && ((cs.hazeDensity ?? 0.42) > 0.08 || cs.cryoBurst);
        ledMat.emissive.setHex(on ? 0x38bdf8 : 0x000000);
        ledMat.emissiveIntensity = on ? 1.4 : 0;
        const vis = Boolean(on);
        for (let i = 0; i < puffs.length; i++) {
          puffs[i].visible = vis;
          if (!vis) continue;
          const age = (time * 0.42 + i / puffs.length) % 1.0;
          puffs[i].position.set(
            Math.sin(i * 1.9 + time * 0.5) * age * 1.8,
            0.14 + age * 0.16,
            0.65 + age * 3.8
          );
          const sc = 0.65 + age * 1.45;
          puffs[i].scale.set(sc, 0.8 + age * 0.5, sc);
        }
        _tmpCol.setHex(0xe2e8f0).lerp(primary, 0.24);
        fogMat.color.copy(_tmpCol);
        fogMat.opacity = on ? Math.min(0.36, 0.14 + (cs.hazeDensity ?? 0.4) * 0.22 + (cs.cryoBurst ? 0.12 : 0) + audio.bass * 0.05) : 0;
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
