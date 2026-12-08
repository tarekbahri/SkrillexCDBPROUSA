import * as THREE from 'three';
import type { RiggingHardwareId, VoxelBlock } from '../types/stage';
import type { VoxelBlockInstance } from './fixtureBuilders';
import {
  attachTouringSideHandles,
  SHARED_ANODIZED_BLACK_MAT,
  SHARED_BRASS_MAT,
  SHARED_BRUSHED_ALU_MAT,
  SHARED_POWDER_COAT_MAT,
} from './hardwareReplicas';
import {
  SHARED_ALUMINUM_TRUSS_MAT,
  SHARED_BODY_MAT,
  SHARED_DARK_MAT,
  SHARED_HEATSINK_MAT,
  SHARED_STEEL_MAT,
  SHARED_UNIT_BOX_GEO,
  SHARED_UNIT_WIRE_GEO,
} from './sharedMaterials';
import { createDmxOledTexture } from './stageTextures';

// Shared distinct PBR rigging hardware finishes (varied roughness & metalness)
const SAFETY_YELLOW_MAT = new THREE.MeshStandardMaterial({
  color: 0xeab308,
  roughness: 0.42,
  metalness: 0.22,
});
const SAFETY_ORANGE_MAT = new THREE.MeshStandardMaterial({
  color: 0xea580c,
  roughness: 0.4,
  metalness: 0.32,
});
const GALV_STEEL_MAT = new THREE.MeshStandardMaterial({
  color: 0x94a3b8,
  roughness: 0.36,
  metalness: 0.84,
});
const RUBBER_MAT = new THREE.MeshStandardMaterial({
  color: 0x16181d,
  roughness: 0.88,
  metalness: 0.05,
});
const CANVAS_BAG_MAT = new THREE.MeshStandardMaterial({
  color: 0x1f242c,
  roughness: 0.92,
  metalness: 0.02,
});
const IBC_TANK_MAT = new THREE.MeshStandardMaterial({
  color: 0xd8e2ec,
  roughness: 0.52,
  metalness: 0.04,
  transparent: true,
  opacity: 0.86,
});
const FLIGHT_CASE_MAT = new THREE.MeshStandardMaterial({
  color: 0x11151d,
  roughness: 0.62,
  metalness: 0.18,
});

export function getRiggingHardwareDims(type: RiggingHardwareId): { w: number; h: number; d: number } {
  switch (type) {
    case 'rig_sleeve_block':
      return { w: 0.92, h: 0.78, d: 0.92 };
    case 'rig_top_head_block':
      return { w: 0.78, h: 0.95, d: 0.78 };
    case 'rig_outrigger_base':
      return { w: 2.35, h: 0.48, d: 2.35 };
    case 'rig_water_ballast':
      return { w: 1.25, h: 1.18, d: 1.08 };
    case 'rig_genie_lift':
      return { w: 1.65, h: 4.2, d: 1.65 };
    case 'rig_spreader_beam':
      return { w: 2.65, h: 0.62, d: 0.34 };
    case 'rig_bridle_apex':
      return { w: 2.2, h: 1.45, d: 0.3 };
    case 'rig_pa_bumper':
      return { w: 1.4, h: 0.42, d: 1.1 };
    case 'rig_chain_bag':
      return { w: 1.15, h: 1.15, d: 0.52 };
    case 'rig_scaff_tower':
      return { w: 2.1, h: 3.2, d: 1.6 };
    case 'rig_cable_bridge':
      return { w: 1.1, h: 0.12, d: 0.62 };
    case 'rig_catwalk_grate':
      return { w: 3.0, h: 1.15, d: 0.96 };
    case 'rig_gantry_goal':
      return { w: 3.6, h: 3.25, d: 1.5 };
    case 'rig_clamp_t_bar':
      return { w: 1.85, h: 1.55, d: 0.32 };
    case 'rig_distro_rack':
      return { w: 0.88, h: 1.28, d: 0.76 };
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
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(px, py, pz);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  disposables.push(geo);
  return mesh;
}

function addBeamBetween(
  parent: THREE.Object3D,
  a: THREE.Vector3,
  b: THREE.Vector3,
  r: number,
  mat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
  segs = 7
) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  if (len < 0.005) return;
  const geo = new THREE.CylinderGeometry(r, r, len, segs);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(mesh);
  disposables.push(geo);
}

export function buildRiggingHardwareInstance(
  type: RiggingHardwareId,
  data: VoxelBlock
): VoxelBlockInstance {
  const root = new THREE.Group();
  root.position.set(data.gx, data.gy, data.gz);
  root.rotation.order = 'YXZ';
  root.rotation.set(data.rotX ?? 0, data.rotY, data.rotZ ?? 0);

  const disposables: Array<{ dispose: () => void }> = [];
  const dims = getRiggingHardwareDims(type);
  let onUpdate: VoxelBlockInstance['update'] = () => {};

  switch (type) {
    // 1. Tower Sleeve Block (rolling 4-sided steel carriage + nylon guide rollers + face couplers)
    case 'rig_sleeve_block': {
      const s = 0.64;
      const h = 0.72;
      // 4 corner steel channel columns
      for (const sx of [-s / 2, s / 2]) {
        for (const sz of [-s / 2, s / 2]) {
          addPart(root, new THREE.BoxGeometry(0.09, h, 0.09), SHARED_DARK_MAT, disposables, sx, h / 2, sz);
          // Upper & lower nylon guide roller wheels
          for (const ry of [0.12, h - 0.12]) {
            addPart(root, new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), SAFETY_YELLOW_MAT, disposables, sx * 0.78, ry, sz * 0.78, 0, 0, Math.PI / 2);
          }
        }
      }
      // Top & bottom welded perimeter plates
      for (const py of [0.06, h - 0.06]) {
        addPart(root, new THREE.BoxGeometry(s + 0.1, 0.055, 0.08), SHARED_STEEL_MAT, disposables, 0, py, -s / 2);
        addPart(root, new THREE.BoxGeometry(s + 0.1, 0.055, 0.08), SHARED_STEEL_MAT, disposables, 0, py, s / 2);
        addPart(root, new THREE.BoxGeometry(0.08, 0.055, s + 0.1), SHARED_STEEL_MAT, disposables, -s / 2, py, 0);
        addPart(root, new THREE.BoxGeometry(0.08, 0.055, s + 0.1), SHARED_STEEL_MAT, disposables, s / 2, py, 0);
      }
      // 4-face truss receiver bolts + safety orange lock pins
      for (let f = 0; f < 4; f++) {
        const a = (f * Math.PI) / 2;
        const g = new THREE.Group();
        g.rotation.y = a;
        root.add(g);
        addPart(g, new THREE.BoxGeometry(0.56, 0.56, 0.04), SHARED_BODY_MAT, disposables, 0, h / 2, s / 2 + 0.02);
        for (const ox of [-0.19, 0.19]) {
          for (const oy of [-0.19, 0.19]) {
            addPart(g, new THREE.CylinderGeometry(0.032, 0.024, 0.11, 8), SHARED_ALUMINUM_TRUSS_MAT, disposables, ox, h / 2 + oy, s / 2 + 0.09, Math.PI / 2, 0, 0);
          }
        }
        addPart(g, new THREE.CylinderGeometry(0.016, 0.016, 0.16, 6), SAFETY_ORANGE_MAT, disposables, 0, h / 2, s / 2 + 0.06, 0, 0, Math.PI / 2);
      }
      break;
    }

    // 2. Pulley Top-Section Head Block
    case 'rig_top_head_block': {
      // Base adapter plate + 4 conical socket legs
      addPart(root, new THREE.BoxGeometry(0.62, 0.06, 0.62), GALV_STEEL_MAT, disposables, 0, 0.03, 0);
      for (const sx of [-0.22, 0.22]) {
        for (const sz of [-0.22, 0.22]) {
          addPart(root, new THREE.CylinderGeometry(0.035, 0.035, 0.56, 8), SHARED_ALUMINUM_TRUSS_MAT, disposables, sx, 0.34, sz);
        }
      }
      // Twin side cheek plates
      for (const sz of [-0.14, 0.14]) {
        addPart(root, new THREE.BoxGeometry(0.74, 0.34, 0.035), SHARED_DARK_MAT, disposables, 0, 0.72, sz);
      }
      // Dual heavy machined hoist sheaves (pulley wheels) + steel axle shafts
      for (const sx of [-0.2, 0.2]) {
        addPart(root, new THREE.TorusGeometry(0.125, 0.032, 8, 18), SAFETY_YELLOW_MAT, disposables, sx, 0.72, 0);
        addPart(root, new THREE.CylinderGeometry(0.09, 0.09, 0.07, 12), GALV_STEEL_MAT, disposables, sx, 0.72, 0, Math.PI / 2, 0, 0);
        addPart(root, new THREE.CylinderGeometry(0.024, 0.024, 0.36, 8), SAFETY_ORANGE_MAT, disposables, sx, 0.72, 0, Math.PI / 2, 0, 0);
      }
      // Load chain loop over top sheaves
      addPart(root, new THREE.BoxGeometry(0.42, 0.025, 0.025), SHARED_STEEL_MAT, disposables, 0, 0.87, 0);
      addPart(root, new THREE.CylinderGeometry(0.015, 0.015, 0.68, 6), SHARED_STEEL_MAT, disposables, -0.32, 0.38, 0);
      addPart(root, new THREE.CylinderGeometry(0.015, 0.015, 0.68, 6), SHARED_STEEL_MAT, disposables, 0.32, 0.38, 0);
      break;
    }

    // 3. Steel Outrigger Tower Base (4 telescoping stabilizer legs + leveling screw jacks)
    case 'rig_outrigger_base': {
      addPart(root, new THREE.BoxGeometry(0.76, 0.14, 0.76), SHARED_DARK_MAT, disposables, 0, 0.1, 0);
      addPart(root, new THREE.BoxGeometry(0.62, 0.05, 0.62), GALV_STEEL_MAT, disposables, 0, 0.19, 0);
      // 4 truss spigot stubs pointing up
      for (const sx of [-0.22, 0.22]) {
        for (const sz of [-0.22, 0.22]) {
          addPart(root, new THREE.CylinderGeometry(0.028, 0.036, 0.22, 8), SHARED_ALUMINUM_TRUSS_MAT, disposables, sx, 0.32, sz);
        }
      }
      // 4 diagonal outrigger stabilizer arms + screw jacks + rubber pads
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        const g = new THREE.Group();
        g.rotation.y = a;
        root.add(g);
        addPart(g, new THREE.BoxGeometry(1.15, 0.09, 0.09), SHARED_BODY_MAT, disposables, 0.86, 0.13, 0);
        addPart(g, new THREE.BoxGeometry(0.32, 0.098, 0.098), SAFETY_YELLOW_MAT, disposables, 1.24, 0.13, 0);
        // Vertical screw jack spindle + wing handle + footpad
        addPart(g, new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8), GALV_STEEL_MAT, disposables, 1.44, 0.22, 0);
        addPart(g, new THREE.CylinderGeometry(0.014, 0.014, 0.22, 6), SAFETY_ORANGE_MAT, disposables, 1.44, 0.41, 0, 0, 0, Math.PI / 2);
        addPart(g, new THREE.BoxGeometry(0.24, 0.035, 0.24), RUBBER_MAT, disposables, 1.44, 0.018, 0);
      }
      break;
    }

    // 4. IBC Water / Concrete Festival Ballast Tank (1000kg wind counterweight in galvanized cage)
    case 'rig_water_ballast': {
      // Heavy steel pallet base
      addPart(root, new THREE.BoxGeometry(1.22, 0.12, 1.04), GALV_STEEL_MAT, disposables, 0, 0.06, 0);
      for (const sx of [-0.46, 0, 0.46]) {
        addPart(root, new THREE.BoxGeometry(0.14, 0.1, 1.04), SHARED_DARK_MAT, disposables, sx, 0.05, 0);
      }
      // Inner translucent HDPE tank + visible water line fill
      addPart(root, new THREE.BoxGeometry(1.12, 0.96, 0.94), IBC_TANK_MAT, disposables, 0, 0.6, 0);
      addPart(root, new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12), SAFETY_ORANGE_MAT, disposables, 0, 1.11, 0);
      // Galvanized steel grid cage rails
      for (const py of [0.22, 0.46, 0.72, 0.98, 1.09]) {
        addPart(root, new THREE.BoxGeometry(1.18, 0.024, 0.024), GALV_STEEL_MAT, disposables, 0, py, -0.5);
        addPart(root, new THREE.BoxGeometry(1.18, 0.024, 0.024), GALV_STEEL_MAT, disposables, 0, py, 0.5);
        addPart(root, new THREE.BoxGeometry(0.024, 0.024, 1.02), GALV_STEEL_MAT, disposables, -0.58, py, 0);
        addPart(root, new THREE.BoxGeometry(0.024, 0.024, 1.02), GALV_STEEL_MAT, disposables, 0.58, py, 0);
      }
      for (const sx of [-0.58, -0.29, 0, 0.29, 0.58]) {
        for (const sz of [-0.5, 0.5]) {
          addPart(root, new THREE.BoxGeometry(0.024, 0.98, 0.024), GALV_STEEL_MAT, disposables, sx, 0.6, sz);
        }
      }
      // Yellow ratchet tie-down straps & front ID placard
      addPart(root, new THREE.BoxGeometry(0.07, 1.02, 1.05), SAFETY_YELLOW_MAT, disposables, -0.35, 0.61, 0);
      addPart(root, new THREE.BoxGeometry(0.07, 1.02, 1.05), SAFETY_YELLOW_MAT, disposables, 0.35, 0.61, 0);
      addPart(root, new THREE.BoxGeometry(0.42, 0.26, 0.02), SHARED_BODY_MAT, disposables, 0, 0.64, 0.515);
      // Drain valve
      addPart(root, new THREE.CylinderGeometry(0.04, 0.04, 0.14, 8), SHARED_DARK_MAT, disposables, 0, 0.21, 0.54, Math.PI / 2, 0, 0);
      break;
    }

    // 5. Telescopic Crank Lift Tower (Genie ST-style 4.2m multi-stage aluminum mast)
    case 'rig_genie_lift': {
      // Base carriage + 4 angled telescoping stabilizer legs
      addPart(root, new THREE.BoxGeometry(0.46, 0.28, 0.46), SHARED_DARK_MAT, disposables, 0, 0.18, 0);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        const g = new THREE.Group();
        g.rotation.y = a;
        root.add(g);
        addBeamBetween(g, new THREE.Vector3(0.18, 0.45, 0), new THREE.Vector3(0.95, 0.06, 0), 0.032, SHARED_STEEL_MAT, disposables);
        addPart(g, new THREE.BoxGeometry(0.88, 0.055, 0.055), SHARED_BODY_MAT, disposables, 0.55, 0.08, 0);
        addPart(g, new THREE.BoxGeometry(0.18, 0.035, 0.18), RUBBER_MAT, disposables, 0.98, 0.018, 0);
      }
      // 4 nested telescoping aluminum mast sections
      const stages = [
        { s: 0.26, y0: 0.2, h: 1.3 },
        { s: 0.21, y0: 1.4, h: 1.15 },
        { s: 0.16, y0: 2.45, h: 1.0 },
        { s: 0.12, y0: 3.35, h: 0.78 },
      ];
      for (const st of stages) {
        addPart(root, new THREE.BoxGeometry(st.s, st.h, st.s), SHARED_ALUMINUM_TRUSS_MAT, disposables, 0, st.y0 + st.h / 2, 0);
        addPart(root, new THREE.BoxGeometry(st.s + 0.04, 0.07, st.s + 0.04), SAFETY_YELLOW_MAT, disposables, 0, st.y0 + st.h, 0);
      }
      // Hand crank winch drum + handle
      addPart(root, new THREE.BoxGeometry(0.24, 0.24, 0.22), SHARED_DARK_MAT, disposables, 0, 1.05, 0.24);
      addPart(root, new THREE.CylinderGeometry(0.085, 0.085, 0.14, 12), GALV_STEEL_MAT, disposables, 0, 1.05, 0.34, 0, 0, Math.PI / 2);
      addPart(root, new THREE.BoxGeometry(0.03, 0.28, 0.03), SAFETY_ORANGE_MAT, disposables, 0.15, 1.14, 0.34);
      addPart(root, new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), RUBBER_MAT, disposables, 0.21, 1.26, 0.34, 0, 0, Math.PI / 2);
      // Top T-fork truss cradle
      addPart(root, new THREE.BoxGeometry(0.72, 0.07, 0.16), SHARED_DARK_MAT, disposables, 0, 4.14, 0);
      addPart(root, new THREE.BoxGeometry(0.06, 0.14, 0.18), SAFETY_ORANGE_MAT, disposables, -0.32, 4.19, 0);
      addPart(root, new THREE.BoxGeometry(0.06, 0.14, 0.18), SAFETY_ORANGE_MAT, disposables, 0.32, 4.19, 0);
      break;
    }

    // 6. Safety-Yellow Steel Spreader Lifting Beam (2.6m H-beam + forged bow shackles)
    case 'rig_spreader_beam': {
      // H-beam flanges + central web
      addPart(root, new THREE.BoxGeometry(2.56, 0.036, 0.22), SAFETY_YELLOW_MAT, disposables, 0, 0.42, 0);
      addPart(root, new THREE.BoxGeometry(2.56, 0.036, 0.22), SAFETY_YELLOW_MAT, disposables, 0, 0.22, 0);
      addPart(root, new THREE.BoxGeometry(2.56, 0.18, 0.045), SAFETY_YELLOW_MAT, disposables, 0, 0.32, 0);
      // Black industrial hazard stiffener ribs
      for (const sx of [-1.1, -0.55, 0, 0.55, 1.1]) {
        addPart(root, new THREE.BoxGeometry(0.04, 0.21, 0.23), SHARED_DARK_MAT, disposables, sx, 0.32, 0);
      }
      // Top center + twin lower forged bow shackles (orange pins)
      for (const [sx, sy] of [
        [-0.95, 0.48],
        [0, 0.48],
        [0.95, 0.48],
        [-1.18, 0.14],
        [1.18, 0.14],
      ]) {
        addPart(root, new THREE.BoxGeometry(0.12, 0.09, 0.04), SHARED_DARK_MAT, disposables, sx, sy, 0);
        addPart(root, new THREE.TorusGeometry(0.055, 0.016, 7, 14), GALV_STEEL_MAT, disposables, sx, sy + (sy > 0.3 ? 0.06 : -0.06), 0);
        addPart(root, new THREE.CylinderGeometry(0.013, 0.013, 0.11, 6), SAFETY_ORANGE_MAT, disposables, sx, sy + (sy > 0.3 ? 0.02 : -0.02), 0, Math.PI / 2, 0, 0);
      }
      break;
    }

    // 7. V-Bridle Steel Wire-Rope Sling
    case 'rig_bridle_apex': {
      const apex = new THREE.Vector3(0, 1.28, 0);
      const left = new THREE.Vector3(-1.02, 0.12, 0);
      const right = new THREE.Vector3(1.02, 0.12, 0);
      addBeamBetween(root, apex, left, 0.018, GALV_STEEL_MAT, disposables);
      addBeamBetween(root, apex, right, 0.018, GALV_STEEL_MAT, disposables);
      // Forged master O-ring + steel deck plate at apex
      addPart(root, new THREE.TorusGeometry(0.095, 0.024, 8, 18), SAFETY_ORANGE_MAT, disposables, 0, 1.36, 0);
      addPart(root, new THREE.BoxGeometry(0.18, 0.14, 0.06), SHARED_DARK_MAT, disposables, 0, 1.23, 0);
      // Lower turnbuckles + bow shackles
      for (const sx of [-1.02, 1.02]) {
        addPart(root, new THREE.CylinderGeometry(0.032, 0.032, 0.16, 8), SHARED_DARK_MAT, disposables, sx * 0.85, 0.28, 0, 0, 0, sx < 0 ? -0.68 : 0.68);
        addPart(root, new THREE.TorusGeometry(0.062, 0.018, 7, 14), GALV_STEEL_MAT, disposables, sx, 0.09, 0);
        addPart(root, new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6), SAFETY_ORANGE_MAT, disposables, sx, 0.05, 0, Math.PI / 2, 0, 0);
      }
      break;
    }

    // 8. Line Array Fly Bumper Frame (touring PA rigging grid)
    case 'rig_pa_bumper': {
      addPart(root, new THREE.BoxGeometry(1.36, 0.09, 0.12), SHARED_DARK_MAT, disposables, 0, 0.16, -0.46);
      addPart(root, new THREE.BoxGeometry(1.36, 0.09, 0.12), SHARED_DARK_MAT, disposables, 0, 0.16, 0.46);
      addPart(root, new THREE.BoxGeometry(0.12, 0.09, 1.04), SHARED_DARK_MAT, disposables, -0.62, 0.16, 0);
      addPart(root, new THREE.BoxGeometry(0.12, 0.09, 1.04), SHARED_DARK_MAT, disposables, 0.62, 0.16, 0);
      // Central perforated angle-adjustment pickup spine
      addPart(root, new THREE.BoxGeometry(0.075, 0.2, 1.06), SHARED_BODY_MAT, disposables, 0, 0.24, 0);
      for (let i = -4; i <= 4; i++) {
        addPart(root, new THREE.CylinderGeometry(0.016, 0.016, 0.1, 6), GALV_STEEL_MAT, disposables, 0, 0.29, i * 0.1, 0, 0, Math.PI / 2);
      }
      // Dual pickup shackles & corner quick-lock safety pins
      for (const pz of [-0.32, 0.32]) {
        addPart(root, new THREE.TorusGeometry(0.052, 0.015, 7, 14), SAFETY_YELLOW_MAT, disposables, 0, 0.36, pz, 0, Math.PI / 2, 0);
      }
      for (const sx of [-0.62, 0.62]) {
        for (const sz of [-0.42, 0.42]) {
          addPart(root, new THREE.BoxGeometry(0.07, 0.16, 0.07), GALV_STEEL_MAT, disposables, sx, 0.07, sz);
          addPart(root, new THREE.CylinderGeometry(0.014, 0.014, 0.12, 6), SAFETY_ORANGE_MAT, disposables, sx, 0.04, sz, 0, 0, Math.PI / 2);
        }
      }
      break;
    }

    // 9. Dual 2-Ton Motor & Canvas Chain Collection Bags
    case 'rig_chain_bag': {
      // Twin spreader bar header
      addPart(root, new THREE.BoxGeometry(1.12, 0.08, 0.14), SHARED_BRUSHED_ALU_MAT, disposables, 0, 1.04, 0);
      for (const sx of [-0.36, 0.36]) {
        // Vertical load chain
        addPart(root, new THREE.CylinderGeometry(0.016, 0.016, 0.44, 8), SHARED_STEEL_MAT, disposables, sx, 0.82, 0);
        // Lodestar-style ribbed electric chain hoist housing
        addPart(root, new THREE.CylinderGeometry(0.145, 0.145, 0.38, 14), SHARED_HEATSINK_MAT, disposables, sx, 0.56, 0, 0, 0, Math.PI / 2);
        addPart(root, new THREE.BoxGeometry(0.24, 0.28, 0.26), SHARED_POWDER_COAT_MAT, disposables, sx, 0.56, 0);
        addPart(root, new THREE.BoxGeometry(0.18, 0.05, 0.28), SAFETY_YELLOW_MAT, disposables, sx, 0.65, 0);
        // Hanging heavy canvas chain bag
        addPart(root, new THREE.CylinderGeometry(0.12, 0.16, 0.38, 10), CANVAS_BAG_MAT, disposables, sx + (sx < 0 ? -0.14 : 0.14), 0.26, 0);
        // Lower forged brass/steel load hook
        addPart(root, new THREE.TorusGeometry(0.055, 0.017, 7, 14, Math.PI * 1.45), SHARED_BRASS_MAT, disposables, sx, 0.28, 0, 0, 0, Math.PI * 0.75);
      }
      break;
    }

    // 10. Layher Modular Galvanized Scaffold Bay (3.2m tall)
    case 'rig_scaff_tower': {
      const hw = 0.96;
      const hd = 0.72;
      const H = 3.15;
      // 4 vertical standards with rosette discs every 0.75m
      for (const sx of [-hw, hw]) {
        for (const sz of [-hd, hd]) {
          addPart(root, new THREE.BoxGeometry(0.18, 0.035, 0.18), SHARED_DARK_MAT, disposables, sx, 0.018, sz);
          addPart(root, new THREE.CylinderGeometry(0.028, 0.028, H, 8), GALV_STEEL_MAT, disposables, sx, H / 2, sz);
          for (let ry = 0.3; ry <= H; ry += 0.75) {
            addPart(root, new THREE.CylinderGeometry(0.062, 0.062, 0.016, 10), SHARED_STEEL_MAT, disposables, sx, ry, sz);
          }
        }
      }
      // Horizontal ledgers + checkered aluminum steel deck at mid & top
      for (const py of [0.3, 1.8, 3.05]) {
        addPart(root, new THREE.CylinderGeometry(0.022, 0.022, hw * 2, 7), GALV_STEEL_MAT, disposables, 0, py, -hd, 0, 0, Math.PI / 2);
        addPart(root, new THREE.CylinderGeometry(0.022, 0.022, hw * 2, 7), GALV_STEEL_MAT, disposables, 0, py, hd, 0, 0, Math.PI / 2);
        addPart(root, new THREE.CylinderGeometry(0.022, 0.022, hd * 2, 7), GALV_STEEL_MAT, disposables, -hw, py, 0, Math.PI / 2, 0, 0);
        addPart(root, new THREE.CylinderGeometry(0.022, 0.022, hd * 2, 7), GALV_STEEL_MAT, disposables, hw, py, 0, Math.PI / 2, 0, 0);
      }
      addPart(root, new THREE.BoxGeometry(hw * 1.94, 0.055, hd * 1.92), SHARED_ALUMINUM_TRUSS_MAT, disposables, 0, 1.84, 0);
      addPart(root, new THREE.BoxGeometry(hw * 1.94, 0.055, hd * 1.92), SHARED_ALUMINUM_TRUSS_MAT, disposables, 0, 3.08, 0);
      // Diagonal ledger braces
      addBeamBetween(root, new THREE.Vector3(-hw, 0.3, -hd), new THREE.Vector3(hw, 1.8, -hd), 0.019, GALV_STEEL_MAT, disposables);
      addBeamBetween(root, new THREE.Vector3(hw, 1.8, -hd), new THREE.Vector3(-hw, 3.05, -hd), 0.019, GALV_STEEL_MAT, disposables);
      addBeamBetween(root, new THREE.Vector3(-hw, 0.3, hd), new THREE.Vector3(-hw, 1.8, -hd), 0.019, GALV_STEEL_MAT, disposables);
      addBeamBetween(root, new THREE.Vector3(hw, 0.3, -hd), new THREE.Vector3(hw, 1.8, hd), 0.019, GALV_STEEL_MAT, disposables);
      // Yellow toe kick-boards on top deck
      addPart(root, new THREE.BoxGeometry(hw * 1.98, 0.12, 0.025), SAFETY_YELLOW_MAT, disposables, 0, 3.16, -hd);
      break;
    }

    // 11. 5-Channel Heavy Floor Cable Ramp (Yellow Jacket style)
    case 'rig_cable_bridge': {
      // Base rubber tray
      addPart(root, new THREE.BoxGeometry(1.06, 0.065, 0.34), RUBBER_MAT, disposables, 0, 0.033, 0);
      // Sloped side tread ramps
      for (const sz of [-0.23, 0.23]) {
        addPart(root, new THREE.BoxGeometry(1.06, 0.048, 0.19), RUBBER_MAT, disposables, 0, 0.024, sz, sz < 0 ? 0.22 : -0.22, 0, 0);
      }
      // Safety-yellow hinged lid with raised traction diamond ribs
      addPart(root, new THREE.BoxGeometry(1.04, 0.026, 0.32), SAFETY_YELLOW_MAT, disposables, 0, 0.078, 0);
      for (let i = -4; i <= 4; i++) {
        addPart(root, new THREE.BoxGeometry(0.035, 0.008, 0.28), SHARED_DARK_MAT, disposables, i * 0.11, 0.092, 0);
      }
      // Interlocking T-connectors on ends
      for (const sz of [-0.12, 0.12]) {
        addPart(root, new THREE.BoxGeometry(0.08, 0.04, 0.07), RUBBER_MAT, disposables, 0.56, 0.025, sz);
      }
      break;
    }

    // 12. Overhead Perforated Rigging Catwalk (3m walkway + safety handrails)
    case 'rig_catwalk_grate': {
      const len = 3.0;
      const w = 0.88;
      // Twin side stringer I-beams + perforated deck slats
      for (const sz of [-w / 2, w / 2]) {
        addPart(root, new THREE.BoxGeometry(len, 0.12, 0.05), GALV_STEEL_MAT, disposables, 0, 0.08, sz);
        // Yellow toe kick-plate
        addPart(root, new THREE.BoxGeometry(len, 0.12, 0.022), SAFETY_YELLOW_MAT, disposables, 0, 0.2, sz * 0.98);
        // Top & mid tubular safety handrails
        addPart(root, new THREE.CylinderGeometry(0.02, 0.02, len, 7), SHARED_ALUMINUM_TRUSS_MAT, disposables, 0, 1.08, sz, 0, 0, Math.PI / 2);
        addPart(root, new THREE.CylinderGeometry(0.017, 0.017, len, 7), SHARED_ALUMINUM_TRUSS_MAT, disposables, 0, 0.62, sz, 0, 0, Math.PI / 2);
        // Vertical stanchions
        for (const sx of [-1.42, -0.48, 0.48, 1.42]) {
          addPart(root, new THREE.CylinderGeometry(0.02, 0.02, 1.04, 7), GALV_STEEL_MAT, disposables, sx, 0.58, sz);
        }
      }
      // Cross grating planks
      for (let i = -7; i <= 7; i++) {
        addPart(root, new THREE.BoxGeometry(0.14, 0.028, w - 0.04), SHARED_STEEL_MAT, disposables, i * 0.195, 0.13, 0);
      }
      break;
    }

    // 13. Motorized Steel A-Frame Lift Gantry (3.6m span + chain trolley)
    case 'rig_gantry_goal': {
      const span = 3.45;
      const H = 3.1;
      for (const sx of [-span / 2, span / 2]) {
        // Wheeled base beam with locking casters
        addPart(root, new THREE.BoxGeometry(0.16, 0.12, 1.42), SAFETY_YELLOW_MAT, disposables, sx, 0.12, 0);
        for (const sz of [-0.58, 0.58]) {
          addPart(root, new THREE.CylinderGeometry(0.075, 0.075, 0.055, 10), RUBBER_MAT, disposables, sx, 0.075, sz, 0, 0, Math.PI / 2);
        }
        // A-frame angled legs
        addBeamBetween(root, new THREE.Vector3(sx, 0.16, -0.58), new THREE.Vector3(sx, H, -0.06), 0.046, SAFETY_YELLOW_MAT, disposables);
        addBeamBetween(root, new THREE.Vector3(sx, 0.16, 0.58), new THREE.Vector3(sx, H, 0.06), 0.046, SAFETY_YELLOW_MAT, disposables);
        addPart(root, new THREE.BoxGeometry(0.12, 0.06, 0.68), SHARED_DARK_MAT, disposables, sx, 1.5, 0);
      }
      // Top I-beam runway
      addPart(root, new THREE.BoxGeometry(span + 0.36, 0.04, 0.24), SAFETY_YELLOW_MAT, disposables, 0, H + 0.14, 0);
      addPart(root, new THREE.BoxGeometry(span + 0.36, 0.04, 0.24), SAFETY_YELLOW_MAT, disposables, 0, H - 0.08, 0);
      addPart(root, new THREE.BoxGeometry(span + 0.36, 0.2, 0.045), SHARED_DARK_MAT, disposables, 0, H + 0.03, 0);
      // Center geared chain trolley + hook
      addPart(root, new THREE.BoxGeometry(0.32, 0.26, 0.32), SHARED_DARK_MAT, disposables, 0, H - 0.06, 0);
      addPart(root, new THREE.CylinderGeometry(0.016, 0.016, 0.65, 6), GALV_STEEL_MAT, disposables, 0, H - 0.5, 0);
      addPart(root, new THREE.TorusGeometry(0.065, 0.02, 7, 14, Math.PI * 1.45), SAFETY_ORANGE_MAT, disposables, 0, H - 0.86, 0, 0, 0, Math.PI * 0.75);
      break;
    }

    // 14. Schedule-40 Drop Pipe & 6-Way T-Bar
    case 'rig_clamp_t_bar': {
      // Vertical Schedule-40 pipe
      addPart(root, new THREE.CylinderGeometry(0.026, 0.026, 1.44, 10), SHARED_ALUMINUM_TRUSS_MAT, disposables, 0, 0.78, 0);
      // Heavy top swivel half-coupler clamp
      addPart(root, new THREE.TorusGeometry(0.048, 0.016, 7, 14), GALV_STEEL_MAT, disposables, 0, 1.5, 0, Math.PI / 2, 0, 0);
      addPart(root, new THREE.BoxGeometry(0.09, 0.08, 0.09), SHARED_DARK_MAT, disposables, 0, 1.45, 0);
      // Horizontal 6-point fixture T-bar + wingnut mounts
      addPart(root, new THREE.CylinderGeometry(0.026, 0.026, 1.82, 10), SHARED_DARK_MAT, disposables, 0, 0.14, 0, 0, 0, Math.PI / 2);
      addPart(root, new THREE.BoxGeometry(0.14, 0.12, 0.1), GALV_STEEL_MAT, disposables, 0, 0.14, 0);
      for (let i = 0; i < 6; i++) {
        const x = -0.78 + i * 0.312;
        addPart(root, new THREE.CylinderGeometry(0.036, 0.036, 0.055, 8), SHARED_ALUMINUM_TRUSS_MAT, disposables, x, 0.14, 0, 0, 0, Math.PI / 2);
        addPart(root, new THREE.CylinderGeometry(0.012, 0.012, 0.08, 6), SAFETY_ORANGE_MAT, disposables, x, 0.09, 0);
      }
      // Safety bond wire loop
      addPart(root, new THREE.TorusGeometry(0.08, 0.008, 6, 14), GALV_STEEL_MAT, disposables, 0.06, 1.38, 0);
      break;
    }

    // 15. 400A 3-Phase Power Distro Flight-Case Rack (with live glowing phase meters & OLED voltage telemetry)
    case 'rig_distro_rack': {
      // Touring casters
      for (const sx of [-0.34, 0.34]) {
        for (const sz of [-0.28, 0.28]) {
          addPart(root, new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10), RUBBER_MAT, disposables, sx, 0.055, sz, 0, 0, Math.PI / 2);
        }
      }
      // Main laminated birch road-case shell + aluminum extrusion corner edges + recessed side handles
      addPart(root, new THREE.BoxGeometry(0.84, 1.12, 0.72), FLIGHT_CASE_MAT, disposables, 0, 0.67, 0);
      attachTouringSideHandles(root, 0.42, 0.67, 0);
      for (const sx of [-0.42, 0.42]) {
        for (const sz of [-0.36, 0.36]) {
          addPart(root, new THREE.BoxGeometry(0.045, 1.15, 0.045), SHARED_BRUSHED_ALU_MAT, disposables, sx, 0.67, sz);
        }
      }
      for (const py of [0.12, 1.22]) {
        addPart(root, new THREE.BoxGeometry(0.87, 0.04, 0.75), SHARED_BRUSHED_ALU_MAT, disposables, 0, py, 0);
      }
      // Recessed front anodized rack panel & brushed 19" rack ears
      addPart(root, new THREE.BoxGeometry(0.74, 0.98, 0.03), SHARED_ANODIZED_BLACK_MAT, disposables, 0, 0.67, 0.355);
      for (const sx of [-0.35, 0.35]) {
        addPart(root, new THREE.BoxGeometry(0.04, 0.96, 0.035), SHARED_BRUSHED_ALU_MAT, disposables, sx, 0.67, 0.358);
      }
      // Power Telemetry OLED Display
      const distroTex = createDmxOledTexture('400A • 3-PHASE');
      const distroOledMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: distroTex,
        emissiveMap: distroTex,
        emissive: 0x000000,
        emissiveIntensity: 0,
        roughness: 0.16,
      });
      disposables.push(distroTex, distroOledMat);
      addPart(root, new THREE.PlaneGeometry(0.38, 0.14), distroOledMat, disposables, -0.1, 0.85, 0.376);

      // 3-phase Powerlock cam-lok inputs (L1 Brown/Red, L2 Black/Yellow, L3 Grey/Blue, N, PE Green) + brass collars
      const camColors = [0xdc2626, 0xeab308, 0x2563eb, 0xf1f5f9, 0x16a34a];
      for (let i = 0; i < 5; i++) {
        const cm = new THREE.MeshStandardMaterial({ color: camColors[i], roughness: 0.42, metalness: 0.15 });
        disposables.push(cm);
        addPart(root, new THREE.CylinderGeometry(0.042, 0.042, 0.022, 12), SHARED_STEEL_MAT, disposables, -0.26 + i * 0.13, 0.32, 0.37, Math.PI / 2, 0, 0);
        addPart(root, new THREE.CylinderGeometry(0.036, 0.036, 0.05, 10), cm, disposables, -0.26 + i * 0.13, 0.32, 0.38, Math.PI / 2, 0, 0);
      }
      // Rows of Socapex 19-pin outputs & MCB breaker toggles
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          addPart(root, new THREE.CylinderGeometry(0.032, 0.032, 0.04, 12), SHARED_BRUSHED_ALU_MAT, disposables, -0.24 + c * 0.16, 0.52 + r * 0.14, 0.38, Math.PI / 2, 0, 0);
        }
      }
      // Emergency STOP mushroom button
      addPart(root, new THREE.BoxGeometry(0.11, 0.11, 0.03), SAFETY_YELLOW_MAT, disposables, 0.27, 0.98, 0.38);
      addPart(root, new THREE.CylinderGeometry(0.038, 0.034, 0.045, 12), SAFETY_ORANGE_MAT, disposables, 0.27, 0.98, 0.41, Math.PI / 2, 0, 0);

      // 3 live glowing LED voltage/amp phase indicators (brighten on Power ON)
      const meterMats = [0xef4444, 0xfbbf24, 0x38bdf8].map((hex) => {
        const m = new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          emissive: hex,
          emissiveIntensity: 0.25,
          roughness: 0.2,
        });
        disposables.push(m);
        return m;
      });
      for (let i = 0; i < 3; i++) {
        addPart(root, new THREE.BoxGeometry(0.14, 0.065, 0.025), meterMats[i], disposables, -0.24 + i * 0.16, 1.03, 0.375);
      }
      onUpdate = (time, _d, cs, audio) => {
        const boost = cs.masterPower ? 1.15 + audio.bass * 0.9 : 0.22;
        distroOledMat.emissive.setHex(cs.masterPower ? 0x38bdf8 : 0x000000);
        distroOledMat.emissiveIntensity = cs.masterPower ? 1.05 : 0;
        for (let i = 0; i < 3; i++) {
          meterMats[i].emissiveIntensity = boost * (0.85 + 0.15 * Math.sin(time * 4 + i * 1.4));
        }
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
