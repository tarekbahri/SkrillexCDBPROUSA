import * as THREE from 'three';
import {
  LED_COLOR_BANKS,
  type AudioMetrics,
  type ConsoleState,
  type ExpandedLedScreenId,
  type ExpandedStageDeckId,
  type VoxelBlock,
} from '../types/stage';
import { resolveEffectiveCalibration } from './calibration';
import { createLedWallShaderMaterial, type VoxelBlockInstance } from './fixtureBuilders';
import {
  attachRearNeutrikPanel,
  attachTouringSideHandles,
  createBeveledChassisGeometry,
  SHARED_ANODIZED_BLACK_MAT,
  SHARED_BRUSHED_ALU_MAT,
  SHARED_POWDER_COAT_MAT,
} from './hardwareReplicas';
import {
  SHARED_ALUMINUM_TRUSS_MAT,
  SHARED_BODY_MAT,
  SHARED_DARK_MAT,
  SHARED_ROE_REAR_MAT,
  SHARED_STAGE_DECK_MAT,
  SHARED_STEEL_MAT,
  SHARED_UNIT_BOX_GEO,
  SHARED_UNIT_WIRE_GEO,
} from './sharedMaterials';
import { createCdj3000ScreenTexture, createDjmA9ScreenTexture } from './stageTextures';

const MAT_ANTI_SLIP = new THREE.MeshStandardMaterial({
  color: 0x161a22,
  roughness: 0.72,
  metalness: 0.16,
});
const MAT_BRUSHED_TRIM = new THREE.MeshStandardMaterial({
  color: 0xcbd5e1,
  roughness: 0.3,
  metalness: 0.82,
});
const MAT_NOSING_YELLOW = new THREE.MeshStandardMaterial({
  color: 0xeab308,
  roughness: 0.44,
  metalness: 0.18,
});

export function getExpandedLedScreenDims(type: ExpandedLedScreenId): { w: number; h: number; d: number } {
  switch (type) {
    case 'led_curved_wall':
      return { w: 6.2, h: 3.4, d: 1.5 };
    case 'led_cylinder_column':
      return { w: 1.5, h: 4.5, d: 1.5 };
    case 'led_transparent_mesh':
      return { w: 4.2, h: 3.0, d: 0.28 };
    case 'led_floating_cube':
      return { w: 2.2, h: 2.2, d: 2.2 };
    case 'led_hex_totem':
      return { w: 1.7, h: 4.2, d: 1.7 };
    case 'led_diamond_screen':
      return { w: 3.2, h: 3.2, d: 0.34 };
    case 'led_arch_portal':
      return { w: 5.8, h: 4.4, d: 0.85 };
    case 'led_floor_tile':
      return { w: 4.0, h: 0.16, d: 4.0 };
    case 'led_ceiling_canopy':
      return { w: 5.2, h: 0.34, d: 3.4 };
    case 'led_dj_facade':
      return { w: 3.8, h: 1.32, d: 1.35 };
  }
}

export function getExpandedStageDeckDims(type: ExpandedStageDeckId): { w: number; h: number; d: number } {
  switch (type) {
    case 'stage_stairs_pro':
      return { w: 1.8, h: 1.25, d: 2.1 };
    case 'stage_catwalk_runway':
      return { w: 2.2, h: 1.0, d: 4.0 };
    case 'stage_round_riser':
      return { w: 3.6, h: 0.72, d: 3.6 };
    case 'stage_hex_deck':
      return { w: 3.4, h: 0.9, d: 3.0 };
    case 'stage_guardrail_bar':
      return { w: 2.4, h: 1.12, d: 0.16 };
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

function updateSharedLedShaderUniforms(
  mats: THREE.ShaderMaterial[],
  data: VoxelBlock,
  time: number,
  consoleState: ConsoleState,
  audio: AudioMetrics,
  primaryColor: THREE.Color,
  secondaryColor: THREE.Color,
  ledTex: THREE.Texture | null,
  useLedMedia: boolean
) {
  const cal = resolveEffectiveCalibration(data, consoleState);
  const dmxOn = consoleState.dmxGroups ? consoleState.dmxGroups[cal.dmxGroup] !== false : true;
  const powerOn =
    consoleState.masterPower &&
    !consoleState.momentaryBlackoutHold &&
    consoleState.activeGroups.ledWall &&
    dmxOn;
  const wallNow = performance.now() * 0.001;
  const strobeOff = consoleState.manualStrobeHold && Math.sin(wallNow * 44) <= 0;
  const ledBright = THREE.MathUtils.clamp(
    cal.ledBrightness * (consoleState.ledBrightness ?? 1.0),
    0.1,
    2.4
  );
  const ledPalId = consoleState.ledColorPalette ?? 'original';
  const ledBank = LED_COLOR_BANKS[ledPalId] ?? LED_COLOR_BANKS.original;
  const isLiveStream = Boolean(useLedMedia && ledTex?.userData?.isLiveVjStream);
  const autoDjPulse = consoleState.autoDjEnabled
    ? 1.0 + audio.beatPulse * 0.42 + audio.bass * 0.26
    : 1.0;

  for (let i = 0; i < mats.length; i++) {
    const m = mats[i];
    m.uniforms.uPower.value = powerOn && !strobeOff ? 1.0 : 0.0;
    m.uniforms.uTime.value = time;
    (m.uniforms.uColorA.value as THREE.Color).copy(primaryColor);
    (m.uniforms.uColorB.value as THREE.Color).copy(secondaryColor);
    m.uniforms.uTintStrength.value = isLiveStream ? 0.0 : ledBank.tintStrength;
    m.uniforms.uBass.value = Math.max(
      0.25,
      consoleState.autoDjEnabled ? audio.bass * 1.45 + audio.beatPulse * 0.4 : audio.bass
    );
    m.uniforms.uMid.value = Math.max(
      0.35,
      consoleState.autoDjEnabled ? audio.mid * 1.25 : audio.mid
    );
    m.uniforms.uHigh.value = Math.max(
      0.25,
      consoleState.autoDjEnabled ? audio.high * 1.3 : audio.high
    );
    m.uniforms.uDimmer.value = consoleState.masterDimmer * ledBright * autoDjPulse;

    if (useLedMedia && ledTex) {
      m.uniforms.uHasMedia.value = 1.0;
      m.uniforms.uIsLiveStream.value = isLiveStream ? 1.0 : 0.0;
      m.uniforms.uMediaTex.value = ledTex;
    } else {
      m.uniforms.uHasMedia.value = 0.0;
      m.uniforms.uIsLiveStream.value = 0.0;
      m.uniforms.uMediaTex.value = null;
    }
  }
}

function buildCurvedStripGeometry(
  radius: number,
  height: number,
  arcAngle: number,
  segs: number,
  concaveFacingPlusZ: boolean
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const a = -arcAngle / 2 + u * arcAngle;
    const x = Math.sin(a) * radius;
    const z = concaveFacingPlusZ
      ? radius - Math.cos(a) * radius
      : Math.cos(a) * radius - radius;
    positions.push(x, 0, z);
    uvs.push(u, 0);
    positions.push(x, height, z);
    uvs.push(u, 1);
  }

  for (let i = 0; i < segs; i++) {
    const b = i * 2;
    indices.push(b, b + 2, b + 1);
    indices.push(b + 1, b + 2, b + 3);
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildExpandedLedScreenInstance(
  type: ExpandedLedScreenId,
  data: VoxelBlock
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];
  const scrMats: THREE.ShaderMaterial[] = [];
  const dims = getExpandedLedScreenDims(type);

  const makeScreenMat = (aspect: number, doubleSide = true) => {
    const m = createLedWallShaderMaterial();
    m.uniforms.uAspect.value = aspect;
    if (doubleSide) m.side = THREE.DoubleSide;
    scrMats.push(m);
    disposables.push(m);
    return m;
  };

  switch (type) {
    // 1. Concave Curved Arena LED Video Wall (ROE Black Pearl curved touring frame)
    case 'led_curved_wall': {
      const radius = 5.4;
      const height = 3.1;
      const arc = 1.18;
      const segs = 18;
      const scrMat = makeScreenMat(2.0);
      const faceGeo = buildCurvedStripGeometry(radius, height, arc, segs, true);
      addPart(root, faceGeo, scrMat, disposables, 0, 0.22, -0.42);
      // Solid ROE-textured curved cabinet backing + vertical spine ribs + Neutrik hubs
      const backGeo = buildCurvedStripGeometry(radius + 0.16, height + 0.12, arc + 0.02, segs, true);
      const bUv = backGeo.attributes.uv;
      for (let i = 0; i < bUv.count; i++) {
        bUv.setXY(i, bUv.getX(i) * 6, bUv.getY(i) * 3);
      }
      addPart(root, backGeo, SHARED_ROE_REAR_MAT, disposables, 0, 0.16, -0.58);
      for (let i = 0; i <= 6; i++) {
        const a = -arc / 2 + (i / 6) * arc;
        const x = Math.sin(a) * (radius + 0.22);
        const z = radius - Math.cos(a) * (radius + 0.22) - 0.56;
        addPart(root, new THREE.BoxGeometry(0.11, height + 0.24, 0.2), SHARED_ALUMINUM_TRUSS_MAT, disposables, x, 0.18 + height / 2, z, 0, -a, 0);
        // Bottom ground-support outrigger bumper
        addPart(root, new THREE.BoxGeometry(0.24, 0.14, 0.55), SHARED_POWDER_COAT_MAT, disposables, x, 0.07, z - 0.12, 0, -a, 0);
      }
      attachRearNeutrikPanel(root, 0.44, 0.45, -0.76, disposables, 1.0);
      break;
    }

    // 2. 360° Cylindrical LED Video Pillar Column
    case 'led_cylinder_column': {
      const r = 0.68;
      const h = 4.12;
      const scrMat = makeScreenMat(1.1, false);
      addPart(root, new THREE.CylinderGeometry(r + 0.09, r + 0.12, 0.2, 24), SHARED_DARK_MAT, disposables, 0, 0.1, 0);
      addPart(root, new THREE.CylinderGeometry(r, r, h, 28, 1, true), scrMat, disposables, 0, 0.2 + h / 2, 0);
      addPart(root, new THREE.CylinderGeometry(r + 0.08, r + 0.08, 0.18, 24), SHARED_STEEL_MAT, disposables, 0, 0.2 + h + 0.09, 0);
      addPart(root, new THREE.TorusGeometry(r + 0.05, 0.032, 7, 24), MAT_BRUSHED_TRIM, disposables, 0, 0.22, 0, Math.PI / 2, 0, 0);
      addPart(root, new THREE.TorusGeometry(r + 0.05, 0.032, 7, 24), MAT_BRUSHED_TRIM, disposables, 0, 0.2 + h, 0, Math.PI / 2, 0, 0);
      // 4 top rigging shackles
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        addPart(root, new THREE.TorusGeometry(0.06, 0.016, 6, 12), SHARED_ALUMINUM_TRUSS_MAT, disposables, Math.cos(a) * 0.52, 4.46, Math.sin(a) * 0.52);
      }
      break;
    }

    // 3. Transparent See-Through Mesh / Vanish LED Curtain (slatted horizontal louvers with full UV slice!)
    case 'led_transparent_mesh': {
      const w = 4.0;
      const h = 2.75;
      const scrMat = makeScreenMat(w / h);
      // Perimeter lightweight carbon/aluminum fly frame
      addPart(root, new THREE.BoxGeometry(w + 0.18, 0.1, 0.18), SHARED_STEEL_MAT, disposables, 0, 0.05, 0);
      addPart(root, new THREE.BoxGeometry(w + 0.18, 0.12, 0.2), SHARED_ALUMINUM_TRUSS_MAT, disposables, 0, h + 0.16, 0);
      for (const sx of [-w / 2 - 0.05, 0, w / 2 + 0.05]) {
        addPart(root, new THREE.BoxGeometry(0.075, h + 0.12, 0.14), SHARED_DARK_MAT, disposables, sx, 0.1 + h / 2, 0);
      }
      // 18 see-through horizontal LED louver bars mapped seamlessly to 0..1 video UVs
      const bars = 18;
      const geo = new THREE.BufferGeometry();
      const pos: number[] = [];
      const uvs: number[] = [];
      const idx: number[] = [];
      const barStep = h / bars;
      const barH = barStep * 0.56; // 44% see-through openness for lasers/beams behind!
      for (let b = 0; b < bars; b++) {
        const y0 = 0.12 + b * barStep;
        const y1 = y0 + barH;
        const v0 = b / bars;
        const v1 = (b + 0.56) / bars;
        const base = b * 4;
        pos.push(-w / 2, y0, 0.03, w / 2, y0, 0.03, -w / 2, y1, 0.03, w / 2, y1, 0.03);
        uvs.push(0, v0, 1, v0, 0, v1, 1, v1);
        idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      addPart(root, geo, scrMat, disposables);
      break;
    }

    // 4. 4-Sided Floating Arena Jumbotron Video Cube (with chamfered edge armor & hoist shackles)
    case 'led_floating_cube': {
      const s = 2.02;
      const scrMat = makeScreenMat(1.0, false);
      addPart(root, new THREE.BoxGeometry(s - 0.08, s - 0.08, s - 0.08), SHARED_DARK_MAT, disposables, 0, 1.1, 0);
      // 4 side LED screens + optional bottom down-screen for crowd directly below
      const pGeo = new THREE.PlaneGeometry(s - 0.14, s - 0.14);
      disposables.push(pGeo);
      for (let f = 0; f < 4; f++) {
        const a = (f * Math.PI) / 2;
        const m = new THREE.Mesh(pGeo, scrMat);
        m.position.set(Math.sin(a) * (s / 2), 1.1, Math.cos(a) * (s / 2));
        m.rotation.y = a;
        root.add(m);
      }
      // Corner aluminum extrusion bumpers & top truss spider
      for (const sx of [-s / 2, s / 2]) {
        for (const sz of [-s / 2, s / 2]) {
          addPart(root, new THREE.BoxGeometry(0.11, s + 0.06, 0.11), SHARED_ALUMINUM_TRUSS_MAT, disposables, sx, 1.1, sz);
          addPart(root, new THREE.TorusGeometry(0.065, 0.018, 6, 12), SHARED_STEEL_MAT, disposables, sx * 0.72, 2.16, sz * 0.72);
        }
      }
      addPart(root, new THREE.BoxGeometry(s + 0.08, 0.09, s + 0.08), SHARED_STEEL_MAT, disposables, 0, 0.09, 0);
      addPart(root, new THREE.BoxGeometry(s + 0.08, 0.09, s + 0.08), SHARED_STEEL_MAT, disposables, 0, 2.11, 0);
      break;
    }

    // 5. 6-Sided Hexagonal LED Video Totem Tower
    case 'led_hex_totem': {
      const r = 0.76;
      const h = 3.85;
      const scrMat = makeScreenMat(0.85, false);
      addPart(root, new THREE.CylinderGeometry(r + 0.1, r + 0.14, 0.2, 6), SHARED_DARK_MAT, disposables, 0, 0.1, 0);
      addPart(root, new THREE.CylinderGeometry(r, r, h, 6, 1, true), scrMat, disposables, 0, 0.2 + h / 2, 0);
      addPart(root, new THREE.CylinderGeometry(r + 0.08, r + 0.08, 0.16, 6), SHARED_ALUMINUM_TRUSS_MAT, disposables, 0, 0.2 + h + 0.08, 0);
      // 6 vertical chamfer edge trim rails
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addPart(root, new THREE.BoxGeometry(0.065, h + 0.08, 0.065), MAT_BRUSHED_TRIM, disposables, Math.sin(a) * r, 0.2 + h / 2, Math.cos(a) * r, 0, a, 0);
      }
      break;
    }

    // 6. Rotated Diamond Rhombus LED Pod Screen
    case 'led_diamond_screen': {
      const s = 2.12;
      const cy = 1.62;
      const scrMat = makeScreenMat(1.0);
      const grp = new THREE.Group();
      grp.position.set(0, cy, 0);
      grp.rotation.z = Math.PI / 4;
      root.add(grp);
      addPart(grp, new THREE.BoxGeometry(s + 0.18, s + 0.18, 0.2), SHARED_DARK_MAT, disposables, 0, 0, -0.02);
      addPart(grp, new THREE.PlaneGeometry(s, s), scrMat, disposables, 0, 0, 0.09);
      addPart(grp, new THREE.PlaneGeometry(s, s), scrMat, disposables, 0, 0, -0.13, 0, Math.PI, 0);
      // Perimeter aluminum bezel bars
      for (const side of [-s / 2 - 0.06, s / 2 + 0.06]) {
        addPart(grp, new THREE.BoxGeometry(s + 0.24, 0.09, 0.24), SHARED_ALUMINUM_TRUSS_MAT, disposables, 0, side, -0.02);
        addPart(grp, new THREE.BoxGeometry(0.09, s + 0.24, 0.24), SHARED_ALUMINUM_TRUSS_MAT, disposables, side, 0, -0.02);
      }
      // Low floor cradle saddle at bottom vertex
      addPart(root, new THREE.BoxGeometry(1.15, 0.14, 0.58), SHARED_STEEL_MAT, disposables, 0, 0.07, 0);
      break;
    }

    // 7. LED Ribbon Archway Portal (continuous video strip wrapping left leg, curved arch, right leg)
    case 'led_arch_portal': {
      const scrMat = makeScreenMat(2.2);
      const innerR = 2.05;
      const outerR = 2.75;
      const legH = 1.6;
      const segs = 16;

      // Left & right vertical LED leg cabinets
      for (const side of [-1, 1]) {
        addPart(root, new THREE.BoxGeometry(0.82, 0.18, 0.85), SHARED_STEEL_MAT, disposables, side * 2.4, 0.09, 0);
        addPart(root, new THREE.BoxGeometry(0.7, legH, 0.56), SHARED_DARK_MAT, disposables, side * 2.4, 0.18 + legH / 2, -0.04);
        const legGeo = new THREE.PlaneGeometry(0.66, legH);
        const uv = legGeo.attributes.uv;
        for (let i = 0; i < uv.count; i++) {
          const u = uv.getX(i);
          uv.setX(i, side < 0 ? u * 0.2 : 0.8 + u * 0.2);
          uv.setY(i, uv.getY(i) * 0.48);
        }
        addPart(root, legGeo, scrMat, disposables, side * 2.4, 0.18 + legH / 2, 0.25);
      }
      // Front arched ribbon video face
      const archGeo = new THREE.BufferGeometry();
      const pos: number[] = [];
      const uvs: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const a = Math.PI - t * Math.PI;
        pos.push(Math.cos(a) * innerR, legH + 0.18 + Math.sin(a) * innerR, 0.25);
        uvs.push(t, 0.4);
        pos.push(Math.cos(a) * outerR, legH + 0.18 + Math.sin(a) * outerR, 0.25);
        uvs.push(t, 1.0);
        // Segmented rear steel housing rib
        if (i < segs) {
          const am = Math.PI - ((i + 0.5) / segs) * Math.PI;
          const rm = (innerR + outerR) / 2;
          addPart(root, new THREE.BoxGeometry(0.55, 0.72, 0.54), SHARED_DARK_MAT, disposables, Math.cos(am) * rm, legH + 0.18 + Math.sin(am) * rm, -0.04, 0, 0, am - Math.PI / 2);
        }
      }
      for (let i = 0; i < segs; i++) {
        const b = i * 2;
        idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
      archGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      archGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      archGeo.setIndex(idx);
      archGeo.computeVertexNormals();
      addPart(root, archGeo, scrMat, disposables);
      break;
    }

    // 8. Walkable 4x4m Interactive LED Dance Floor Panel (tempered glass grid + brushed beveled ramp trim)
    case 'led_floor_tile': {
      const s = 3.92;
      const scrMat = makeScreenMat(1.0, false);
      addPart(root, new THREE.BoxGeometry(s, 0.11, s), SHARED_DARK_MAT, disposables, 0, 0.055, 0);
      addPart(root, new THREE.PlaneGeometry(s - 0.16, s - 0.16), scrMat, disposables, 0, 0.12, 0, -Math.PI / 2, 0, 0);
      // Subtle 4x4 panel seam grid mullions
      for (const offset of [-0.94, 0, 0.94]) {
        addPart(root, new THREE.BoxGeometry(s - 0.14, 0.008, 0.02), SHARED_BODY_MAT, disposables, 0, 0.126, offset);
        addPart(root, new THREE.BoxGeometry(0.02, 0.008, s - 0.14), SHARED_BODY_MAT, disposables, offset, 0.126, 0);
      }
      // Beveled aluminum edge ramp framing
      for (const side of [-s / 2, s / 2]) {
        addPart(root, new THREE.BoxGeometry(s + 0.14, 0.09, 0.12), MAT_BRUSHED_TRIM, disposables, 0, 0.06, side);
        addPart(root, new THREE.BoxGeometry(0.12, 0.09, s + 0.14), MAT_BRUSHED_TRIM, disposables, side, 0.06, 0);
      }
      break;
    }

    // 9. Overhead LED Video Ceiling Canopy (5.2x3.4m downward-facing video ceiling + ROE top spine)
    case 'led_ceiling_canopy': {
      const w = 5.0;
      const d = 3.2;
      const scrMat = makeScreenMat(w / d);
      const canopyFrame = new THREE.BoxGeometry(w + 0.16, 0.14, d + 0.16);
      const uv = canopyFrame.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 3);
      addPart(root, canopyFrame, SHARED_ROE_REAR_MAT, disposables, 0, 0.14, 0);
      // Downward-facing LED video plane (double-sided so visible from top-down camera too)
      addPart(root, new THREE.PlaneGeometry(w - 0.08, d - 0.08), scrMat, disposables, 0, 0.06, 0, Math.PI / 2, 0, 0);
      // Top aluminum structural spreader rails & 6 rigging pickup points
      for (const sx of [-2.1, 0, 2.1]) {
        addPart(root, new THREE.BoxGeometry(0.1, 0.12, d + 0.18), SHARED_BRUSHED_ALU_MAT, disposables, sx, 0.25, 0);
        for (const sz of [-1.25, 1.25]) {
          addPart(root, new THREE.TorusGeometry(0.055, 0.015, 6, 12), SHARED_STEEL_MAT, disposables, sx, 0.34, sz);
        }
      }
      break;
    }

    // 10. Curved Front LED DJ Booth Facade (convex video wrap + full CDJ-3000 & DJM-A9 cockpit)
    case 'led_dj_facade': {
      const radius = 3.6;
      const h = 1.14;
      const arc = 0.96;
      const scrMat = makeScreenMat(2.8);
      // Convex front video strip facing audience (+Z)
      const faceGeo = buildCurvedStripGeometry(radius, h, arc, 16, false);
      addPart(root, faceGeo, scrMat, disposables, 0, 0.1, 0.52);
      // Booth chassis, side cheek panels & StageDex tabletop
      addPart(root, new THREE.BoxGeometry(3.55, 0.1, 1.12), SHARED_ANODIZED_BLACK_MAT, disposables, 0, 0.05, -0.02);
      addPart(root, new THREE.BoxGeometry(3.45, 0.96, 0.84), SHARED_POWDER_COAT_MAT, disposables, 0, 0.56, -0.06);
      attachTouringSideHandles(root, 1.72, 0.56, -0.06);
      attachRearNeutrikPanel(root, 0.48, 0.42, -0.49, disposables, 1.0);
      addPart(root, new THREE.BoxGeometry(3.68, 0.075, 1.18), SHARED_STAGE_DECK_MAT, disposables, 0, 1.08, -0.02);
      addPart(root, new THREE.BoxGeometry(3.7, 0.04, 0.06), SHARED_BRUSHED_ALU_MAT, disposables, 0, 1.26, 0.44);

      // Center DJM-A9 4-Channel Mixer with live FX display & brushed fader caps
      addPart(root, createBeveledChassisGeometry(0.56, 0.08, 0.46, 0.008), SHARED_ANODIZED_BLACK_MAT, disposables, 0, 1.15, -0.06);
      const djmTex = createDjmA9ScreenTexture();
      const djmMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: djmTex,
        emissiveMap: djmTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.9,
        roughness: 0.14,
      });
      disposables.push(djmTex, djmMat);
      addPart(root, new THREE.PlaneGeometry(0.16, 0.095), djmMat, disposables, 0.14, 1.2, -0.15, -1.32, 0, 0);
      for (let f = 0; f < 4; f++) {
        addPart(root, new THREE.BoxGeometry(0.022, 0.018, 0.032), SHARED_BRUSHED_ALU_MAT, disposables, -0.15 + f * 0.065, 1.198, 0.06);
      }

      // Twin CDJ-3000 Players with real angled waveform displays & jog rings
      const cdjTex = createCdj3000ScreenTexture();
      const cdjMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: cdjTex,
        emissiveMap: cdjTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.95,
        roughness: 0.14,
      });
      disposables.push(cdjTex, cdjMat);
      for (const sx of [-0.72, 0.72]) {
        addPart(root, createBeveledChassisGeometry(0.44, 0.08, 0.44, 0.008), SHARED_ANODIZED_BLACK_MAT, disposables, sx, 1.15, -0.06);
        addPart(root, new THREE.CylinderGeometry(0.145, 0.145, 0.026, 20), SHARED_BRUSHED_ALU_MAT, disposables, sx, 1.2, 0.02);
        addPart(root, new THREE.TorusGeometry(0.15, 0.008, 6, 20), SHARED_STEEL_MAT, disposables, sx, 1.202, 0.02, Math.PI / 2, 0, 0);
        addPart(root, new THREE.BoxGeometry(0.28, 0.022, 0.16), SHARED_POWDER_COAT_MAT, disposables, sx, 1.21, -0.17, 0.25, 0, 0);
        addPart(root, new THREE.PlaneGeometry(0.24, 0.13), cdjMat, disposables, sx, 1.224, -0.168, -1.32, 0, 0);
      }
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

  const inst: VoxelBlockInstance = {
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
    update(time, _d, consoleState, audio, primaryColor, secondaryColor, _i, _t, ledTex, useLedMedia) {
      updateSharedLedShaderUniforms(
        scrMats,
        inst.data,
        time,
        consoleState,
        audio,
        primaryColor,
        secondaryColor,
        ledTex,
        useLedMedia
      );
    },
    dispose() {
      for (const m of scrMats) m.uniforms.uMediaTex.value = null;
      for (const d of disposables) d.dispose();
    },
  };
  return inst;
}

export function buildExpandedStageDeckInstance(
  type: ExpandedStageDeckId,
  data: VoxelBlock
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];
  const dims = getExpandedStageDeckDims(type);
  let onUpdate: VoxelBlockInstance['update'] = () => {};

  switch (type) {
    // 1. Pro Touring Stage Access Stairs (5 anti-slip treads, yellow nosings & dual steel handrails)
    case 'stage_stairs_pro': {
      const w = 1.66;
      const steps = 5;
      const totalH = 1.0;
      const totalD = 1.95;
      const stepH = totalH / steps;
      const stepD = totalD / steps;
      for (let i = 0; i < steps; i++) {
        const y = (i + 1) * stepH;
        const z = totalD / 2 - (i + 0.5) * stepD;
        addPart(root, new THREE.BoxGeometry(w, 0.055, stepD + 0.02), MAT_ANTI_SLIP, disposables, 0, y - 0.028, z);
        // Yellow anti-slip safety tread nosing strip
        addPart(root, new THREE.BoxGeometry(w, 0.018, 0.045), MAT_NOSING_YELLOW, disposables, 0, y + 0.002, z + stepD * 0.45);
      }
      // Twin diagonal steel stringers + vertical support legs + safety handrails
      for (const sx of [-w / 2 - 0.04, w / 2 + 0.04]) {
        addPart(root, new THREE.BoxGeometry(0.06, 0.14, 2.25), SHARED_ALUMINUM_TRUSS_MAT, disposables, sx, 0.48, 0, 0.47, 0, 0);
        addPart(root, new THREE.CylinderGeometry(0.028, 0.028, 0.96, 8), SHARED_STEEL_MAT, disposables, sx, 0.48, -totalD / 2 + 0.12);
        // Handrail balusters + sloped top rail
        addPart(root, new THREE.CylinderGeometry(0.02, 0.02, 0.96, 8), MAT_BRUSHED_TRIM, disposables, sx, 0.58, totalD / 2 - 0.15);
        addPart(root, new THREE.CylinderGeometry(0.02, 0.02, 0.96, 8), MAT_BRUSHED_TRIM, disposables, sx, 1.02, 0);
        addPart(root, new THREE.CylinderGeometry(0.02, 0.02, 0.96, 8), MAT_BRUSHED_TRIM, disposables, sx, 1.44, -totalD / 2 + 0.15);
        addPart(root, new THREE.CylinderGeometry(0.022, 0.022, 2.15, 8), MAT_BRUSHED_TRIM, disposables, sx, 1.48, 0, 1.1, 0, 0);
      }
      break;
    }

    // 2. Arena Catwalk Runway Extension (2.2x4m gloss deck + telescoping legs + glowing edge LED strips)
    case 'stage_catwalk_runway': {
      const w = 2.18;
      const d = 3.96;
      const h = 1.0;
      addPart(root, new THREE.BoxGeometry(w, 0.12, d), SHARED_STAGE_DECK_MAT, disposables, 0, h - 0.06, 0);
      addPart(root, new THREE.BoxGeometry(w + 0.04, 0.14, d + 0.04), SHARED_ALUMINUM_TRUSS_MAT, disposables, 0, h - 0.14, 0);
      // Black pleated stage skirt core recessed slightly behind truss legs
      addPart(root, new THREE.BoxGeometry(w - 0.14, h - 0.18, d - 0.14), SHARED_DARK_MAT, disposables, 0, (h - 0.18) / 2, 0);
      for (const sx of [-w / 2 + 0.06, w / 2 - 0.06]) {
        for (const sz of [-1.82, 0, 1.82]) {
          addPart(root, new THREE.CylinderGeometry(0.032, 0.032, h - 0.1, 8), SHARED_ALUMINUM_TRUSS_MAT, disposables, sx, (h - 0.1) / 2, sz);
        }
      }
      const edgeMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x000000,
        emissiveIntensity: 0,
        roughness: 0.2,
      });
      disposables.push(edgeMat);
      for (const sx of [-w / 2 - 0.025, w / 2 + 0.025]) {
        addPart(root, new THREE.BoxGeometry(0.025, 0.045, d - 0.04), edgeMat, disposables, sx, h - 0.03, 0);
      }
      onUpdate = (_t, _d, cs, audio, primary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        edgeMat.emissive.copy(primary);
        edgeMat.emissiveIntensity = on ? (1.1 + audio.bass * 1.1) * cs.masterDimmer : 0;
      };
      break;
    }

    // 3. Round Revolving Performance Riser (2-step circular turntable drum/DJ riser + neon edge ring)
    case 'stage_round_riser': {
      addPart(root, new THREE.CylinderGeometry(1.78, 1.82, 0.32, 32), SHARED_DARK_MAT, disposables, 0, 0.16, 0);
      addPart(root, new THREE.CylinderGeometry(1.76, 1.76, 0.06, 32), MAT_BRUSHED_TRIM, disposables, 0, 0.33, 0);
      addPart(root, new THREE.CylinderGeometry(1.38, 1.42, 0.34, 32), SHARED_BODY_MAT, disposables, 0, 0.51, 0);
      const topDisc = addPart(root, new THREE.CylinderGeometry(1.36, 1.36, 0.06, 32), SHARED_STAGE_DECK_MAT, disposables, 0, 0.69, 0);
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x000000,
        emissiveIntensity: 0,
        roughness: 0.18,
      });
      disposables.push(ringMat);
      addPart(root, new THREE.TorusGeometry(1.79, 0.028, 7, 36), ringMat, disposables, 0, 0.35, 0, Math.PI / 2, 0, 0);
      addPart(root, new THREE.TorusGeometry(1.4, 0.028, 7, 36), ringMat, disposables, 0, 0.71, 0, Math.PI / 2, 0, 0);
      onUpdate = (time, _d, cs, audio, primary, secondary) => {
        const on = cs.masterPower && !cs.momentaryBlackoutHold && cs.masterDimmer > 0.01;
        if (on) topDisc.rotation.y = time * 0.22;
        ringMat.emissive.copy(secondary).lerp(primary, 0.5);
        ringMat.emissiveIntensity = on ? (1.15 + audio.mid * 0.95) * cs.masterDimmer : 0;
      };
      break;
    }

    // 4. Modular Hexagonal DJ/Drum Platform Deck (Steeldeck frame + aluminum edge profile + 6 legs)
    case 'stage_hex_deck': {
      const r = 1.66;
      const h = 0.9;
      addPart(root, new THREE.CylinderGeometry(r, r, 0.09, 6), SHARED_STAGE_DECK_MAT, disposables, 0, h - 0.045, 0);
      addPart(root, new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.09, 6), MAT_BRUSHED_TRIM, disposables, 0, h - 0.12, 0);
      addPart(root, new THREE.CylinderGeometry(r - 0.12, r - 0.12, h - 0.18, 6), SHARED_DARK_MAT, disposables, 0, (h - 0.18) / 2, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addPart(root, new THREE.CylinderGeometry(0.036, 0.036, h - 0.1, 8), SHARED_ALUMINUM_TRUSS_MAT, disposables, Math.sin(a) * (r - 0.08), (h - 0.1) / 2, Math.cos(a) * (r - 0.08));
        addPart(root, new THREE.CylinderGeometry(0.08, 0.08, 0.03, 8), SHARED_STEEL_MAT, disposables, Math.sin(a) * (r - 0.08), 0.015, Math.cos(a) * (r - 0.08));
      }
      break;
    }

    // 5. Pro Stage Safety Edge Guardrail (2.4m horizontal steel railing + vertical pickets + deck clamps)
    case 'stage_guardrail_bar': {
      const len = 2.38;
      // Top & mid rails + toeboard kick-plate
      addPart(root, new THREE.CylinderGeometry(0.024, 0.024, len, 10), SHARED_DARK_MAT, disposables, 0, 1.08, 0, 0, 0, Math.PI / 2);
      addPart(root, new THREE.CylinderGeometry(0.018, 0.018, len, 8), SHARED_DARK_MAT, disposables, 0, 0.56, 0, 0, 0, Math.PI / 2);
      addPart(root, new THREE.BoxGeometry(len, 0.12, 0.028), SHARED_STEEL_MAT, disposables, 0, 0.08, 0);
      // 3 main stanchions with deck mounting clamp brackets
      for (const sx of [-1.14, 0, 1.14]) {
        addPart(root, new THREE.CylinderGeometry(0.024, 0.024, 1.08, 8), SHARED_DARK_MAT, disposables, sx, 0.54, 0);
        addPart(root, new THREE.BoxGeometry(0.12, 0.05, 0.14), SHARED_ALUMINUM_TRUSS_MAT, disposables, sx, 0.025, 0);
      }
      // Vertical safety pickets
      for (let i = -5; i <= 5; i++) {
        if (i === 0 || Math.abs(i) === 5) continue;
        addPart(root, new THREE.CylinderGeometry(0.01, 0.01, 0.94, 6), SHARED_STEEL_MAT, disposables, i * 0.21, 0.58, 0);
      }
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
