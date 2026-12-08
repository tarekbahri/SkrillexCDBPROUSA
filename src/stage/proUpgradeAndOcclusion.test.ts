import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  FLOOR_OCCLUSION_Y,
  buildSolidColliderObb,
  computeTapTempoBpm,
  createLaserOcclusionHit,
  isLaserOccludingBlockType,
  raycastLaserOcclusion,
} from './laserOcclusion';
import {
  ARENA_FLOOR_PRESETS,
  ARENA_SKY_MOODS,
  BONUS_AUDIO_MODELS,
  BONUS_LASER_MODELS,
  BONUS_LED_MODELS,
  BONUS_PRO_MODELS,
  BONUS_PYRO_FX_MODELS,
  BONUS_SCENIC_MODELS,
  BONUS_VENUE_RIG_MODELS,
  CATALOG_ITEMS,
  getArenaFloorPreset,
  getArenaSkyMood,
  isAnyLedWallType,
  isBonusProModel,
  isFireworkMortarType,
  type AudioMetrics,
  type ConsoleState,
  type VoxelBlock,
} from '../types/stage';
import { createArenaFloorPresetTextures } from './stageTextures';
import { buildBonusProModelInstance, getBonusProModelDims } from './proBonusExpansion';

function makeTestConsoleState(): ConsoleState {
  return {
    masterPower: true,
    activeGroups: {
      allLasers: true,
      ivlCurtains: true,
      skyLasers: true,
      beamBars: true,
      movingHeads: true,
      ledWall: true,
    },
    dmxGroups: { A: true, B: true, C: true, D: true },
    laserPattern: 'fan',
    movementPreset: 'sweep',
    masterDimmer: 1.0,
    manualTiltHeight: 0.5,
    beamSpread: 0.5,
    patternRotate: 0,
    movementSpeed: 0.5,
    hazeDensity: 0.5,
    bpm: 128,
    bloomStrength: 0.8,
    beamZoom: 0.5,
    ivlCurtainTilt: 0,
    ledBrightness: 1,
    colorPalette: 'cyan',
    customColor: '#00f0ff',
    secondaryCustomColor: '#ff007f',
    dualColorSplit: false,
    rainbowSpeed: 0.5,
    laserColorPalette: 'cyber_cyan',
    laserDualSplit: false,
    lightColorPalette: 'ice_blue',
    ledColorPalette: 'original',
    logoLasText: 'BEYOND3D',
    laserGroups: {},
    modelCalibrations: {},
    savedCues: [],
    activeCueId: null,
    moverPanOffset: 0,
    moverTiltOffset: 0,
    manualTiltHold: false,
    verticalSweep: false,
    horizontalPanScan: false,
    beamTwist: false,
    prismGobo: false,
    chopShutter: false,
    cinemaOrbit: false,
    laserOverdriveHold: false,
    manualBlinderHold: false,
    manualStrobeHold: false,
    cryoBurst: true,
    sparksBurst: false,
    flamesBurst: false,
    megaSmokeActive: false,
    fireworksSeq: 1,
    fakeoutHold: false,
    momentaryBlackoutHold: false,
    bassShakeEnabled: false,
    ledBrandBanner: false,
    laserOcclusion: true,
    floorPreset: 'wet_asphalt',
    skyMood: 'night',
    beatSensitivity: 0.5,
    kickSyncEnabled: true,
    snareSyncEnabled: true,
    verticalTiltRange: 0.5,
    audioSyncOffsetMs: 0,
  };
}

test('raycastLaserOcclusion hits axis-aligned OBB, excludes self, and ignores rear obstacles', () => {
  const wall = buildSolidColliderObb('wall-1', 0, 0, 10, 0, -3, 0, -0.5, 3, 6, 0.5);
  const rearWall = buildSolidColliderObb('wall-rear', 0, 0, -8, 0, -3, 0, -0.5, 3, 6, 0.5);
  assert.ok(wall && rearWall);

  const hit = createLaserOcclusionHit();
  const dist = raycastLaserOcclusion(0, 2, 0, 0, 0, 1, 30, 'laser-1', [wall, rearWall], hit);
  assert.equal(hit.hit, true);
  assert.equal(hit.hitBlockId, 'wall-1');
  assert.equal(hit.isFloor, false);
  assert.ok(Math.abs(dist - 9.5) < 1e-3, `Expected ~9.5m hit distance, got ${dist}`);
  assert.ok(hit.nz < -0.9, `Expected normal facing -Z, got ${hit.nz}`);

  // Self exclusion: ray emitted by wall-1 passes through wall-1
  const selfDist = raycastLaserOcclusion(0, 2, 0, 0, 0, 1, 30, 'wall-1', [wall], hit);
  assert.equal(hit.hit, false);
  assert.equal(selfDist, 30);

  // Aim away from rearWall (+X miss)
  const missDist = raycastLaserOcclusion(0, 2, 0, 1, 0, 0, 25, 'laser-1', [wall, rearWall], hit);
  assert.equal(hit.hit, false);
  assert.equal(missDist, 25);
});

test('raycastLaserOcclusion handles 45-degree yaw-rotated OBB accurately', () => {
  const rot = Math.PI / 4;
  // Thin wide box centered at (0, 2, 10), half-extents (4, 2, 0.2) rotated 45 deg around Y
  const obb = buildSolidColliderObb('diag-1', 0, 0, 10, rot, -4, 0, -0.2, 4, 4, 0.2);
  assert.ok(obb);

  const hit = createLaserOcclusionHit();
  // Ray along +Z at x = 0 intersects the tilted wall slightly before z = 10 (at 10 - 0.2*sqrt(2))
  const dCenter = raycastLaserOcclusion(0, 2, 0, 0, 0, 1, 30, 'laser-a', [obb], hit);
  assert.equal(hit.hit, true);
  assert.ok(Math.abs(dCenter - (10 - 0.2 * Math.SQRT2)) < 0.02, `got ${dCenter}`);

  // Offset ray at x = 2 hits farther or closer due to 45 deg slant
  const dOff = raycastLaserOcclusion(2, 2, 0, 0, 0, 1, 30, 'laser-a', [obb], hit);
  assert.equal(hit.hit, true);
  assert.ok(Math.abs(dOff - dCenter) > 1.5, `Expected rotated slant shift, got center=${dCenter}, off=${dOff}`);
});

test('raycastLaserOcclusion clips downward beams against arena floor plane', () => {
  const hit = createLaserOcclusionHit();
  const invSqrt2 = 1 / Math.SQRT2;
  const dist = raycastLaserOcclusion(0, 4.02, 0, 0, -invSqrt2, invSqrt2, 30, 'laser-1', [], hit, true);
  assert.equal(hit.hit, true);
  assert.equal(hit.isFloor, true);
  assert.ok(Math.abs(hit.hy - FLOOR_OCCLUSION_Y) < 1e-3);
  assert.ok(Math.abs(dist - 4 * Math.SQRT2) < 1e-2, `got ${dist}`);
});

test('isLaserOccludingBlockType classifies solid walls vs open trusses/lasers correctly', () => {
  assert.equal(isLaserOccludingBlockType('led_wall'), true);
  assert.equal(isLaserOccludingBlockType('led_ribbon_wave'), true);
  assert.equal(isLaserOccludingBlockType('stage_block'), true);
  assert.equal(isLaserOccludingBlockType('scenic_ferris_wheel'), true);
  assert.equal(isLaserOccludingBlockType('audio_cardioid_sub_stack'), true);
  assert.equal(isLaserOccludingBlockType('rig_vip_skybox'), true);
  assert.equal(isLaserOccludingBlockType('stage_roof'), true);

  assert.equal(isLaserOccludingBlockType('led_transparent_mesh'), false);
  assert.equal(isLaserOccludingBlockType('truss_column'), false);
  assert.equal(isLaserOccludingBlockType('laser_matrix_wall_16'), false);
});

test('computeTapTempoBpm computes accurate BPM, clamps range, and ignores outliers', () => {
  assert.equal(computeTapTempoBpm([]), null);
  assert.equal(computeTapTempoBpm([1000]), null);
  // 120 BPM = 500ms interval
  assert.equal(computeTapTempoBpm([0, 500, 1000, 1500]), 120);
  // 145 BPM ≈ 413.79ms
  assert.equal(computeTapTempoBpm([0, 414, 828, 1241]), 145);
  // Clamping high (>200 BPM, 250ms = 240 BPM -> 200)
  assert.equal(computeTapTempoBpm([0, 250, 500, 750]), 200);
  // Clamping low (<60 BPM, 1500ms = 40 BPM -> 60)
  assert.equal(computeTapTempoBpm([0, 1500, 3000]), 60);
  // Outlier (>1800ms pause) ignored
  assert.equal(computeTapTempoBpm([0, 5000, 5500, 6000]), 120);
});

test('all 10 arena floor presets and 5 sky moods have unique IDs and Node-safe textures', () => {
  assert.equal(ARENA_FLOOR_PRESETS.length, 10);
  assert.equal(new Set(ARENA_FLOOR_PRESETS.map((p) => p.id)).size, 10);
  assert.equal(ARENA_SKY_MOODS.length, 5);
  assert.equal(new Set(ARENA_SKY_MOODS.map((m) => m.id)).size, 5);

  for (const p of ARENA_FLOOR_PRESETS) {
    assert.equal(getArenaFloorPreset(p.id).id, p.id);
    const tex = createArenaFloorPresetTextures(p.id, 4);
    assert.ok(tex.map && tex.roughnessMap && tex.bumpMap);
    tex.map.dispose();
    tex.roughnessMap.dispose();
    tex.bumpMap.dispose();
  }
  assert.equal(getArenaFloorPreset('nonexistent_id').id, ARENA_FLOOR_PRESETS[0].id);

  for (const m of ARENA_SKY_MOODS) {
    assert.equal(getArenaSkyMood(m.id).id, m.id);
  }
  assert.equal(getArenaSkyMood('nonexistent_sky').id, ARENA_SKY_MOODS[0].id);
});

test('all 24 bonus pro models are unique, skull-free, cataloged, buildable, updatable, and disposable in Node', () => {
  assert.equal(BONUS_LASER_MODELS.length, 3);
  assert.equal(BONUS_PYRO_FX_MODELS.length, 6);
  assert.equal(BONUS_SCENIC_MODELS.length, 6);
  assert.equal(BONUS_AUDIO_MODELS.length, 5);
  assert.equal(BONUS_VENUE_RIG_MODELS.length, 3);
  assert.equal(BONUS_LED_MODELS.length, 1);
  assert.equal(BONUS_PRO_MODELS.length, 24);
  assert.equal(new Set(BONUS_PRO_MODELS).size, 24);

  assert.equal(isAnyLedWallType('led_ribbon_wave'), true);
  assert.equal(isFireworkMortarType('pyro_mortar_rack'), true);
  assert.equal(isFireworkMortarType('pyro_mine_box'), true);

  const catalogByType = new Map(CATALOG_ITEMS.map((c) => [c.type, c]));
  const glowTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  const cs = makeTestConsoleState();
  const audio: AudioMetrics = {
    bass: 0.7,
    mid: 0.5,
    high: 0.4,
    energy: 0.65,
    beatPulse: 0.8,
    kickPulse: 0.9,
    snarePulse: 0.2,
    kickLift: 0.4,
    snareDip: 0.1,
    kickHit: true,
    snareHit: false,
    snareSnapStep: 0,
  };
  const c1 = new THREE.Color('#00f0ff');
  const c2 = new THREE.Color('#ff007f');

  for (const modelId of BONUS_PRO_MODELS) {
    assert.equal(/skull/i.test(modelId), false, `Bonus model must not be a skull: ${modelId}`);
    assert.equal(isBonusProModel(modelId), true);

    const catItem = catalogByType.get(modelId);
    assert.ok(catItem, `Missing CATALOG_ITEMS entry for ${modelId}`);
    assert.equal(/skull/i.test(catItem.label), false, `Catalog label must not contain skull: ${catItem.label}`);

    const dims = getBonusProModelDims(modelId);
    assert.ok(dims.w > 0 && dims.h > 0 && dims.d > 0, `Invalid dims for ${modelId}`);

    const block: VoxelBlock = {
      id: `test-${modelId}`,
      type: modelId,
      gx: 4.5,
      gy: 1.25,
      gz: -7.5,
      rotY: 0.4,
    };
    const inst = buildBonusProModelInstance(modelId, block, glowTex);
    assert.ok(inst.root instanceof THREE.Group);
    assert.equal(inst.root.position.x, 4.5, `Root X mismatch for ${modelId}`);
    assert.equal(inst.root.position.y, 1.25, `Root Y mismatch for ${modelId}`);
    assert.equal(inst.root.position.z, -7.5, `Root Z mismatch for ${modelId}`);
    assert.equal(inst.hitBox.userData.isCollider, true, `Missing isCollider on ${modelId}`);
    assert.ok(inst.root.userData.localSolidBox, `Missing localSolidBox on ${modelId}`);

    inst.update(1.25, 0.016, cs, audio, c1, c2, 0, 1, null, false);
    inst.setEraserHover(true);
    inst.setEraserHover(false);
    inst.dispose();
  }
  glowTex.dispose();
});
