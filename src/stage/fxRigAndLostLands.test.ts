import test from 'node:test';
import assert from 'node:assert/strict';
import {
  beamThicknessToAngleDeg,
  computeAlignmentPatchForBlocks,
  computeAutoPatchUpdates,
  computeDmxPatchMap,
  computeGroupCounts,
  computeSafeLaserMinPitch,
  findMirroredBlockIds,
  formatDmxAddress,
  getFixtureDmxFootprint,
  panOffsetToDegrees,
  tiltOffsetToDegrees,
} from './fxSetupHelpers';
import { instantiateStageTemplate, STAGE_TEMPLATES } from './stageTemplates';
import {
  CATALOG_ITEMS,
  TRUSS_SUBMENU_ITEMS,
  TRUSS_TYPES,
  getDefaultDmxGroup,
  isCalibratableType,
  isKineticSystemType,
  isStageScenicType,
  isTrussType,
  type VoxelBlock,
} from '../types/stage';

function makeBlock(
  id: string,
  type: VoxelBlock['type'],
  gx: number,
  gy: number,
  gz: number
): VoxelBlock {
  return { id, type, gx, gy, gz, rotY: 0 };
}

test('computeDmxPatchMap & computeAutoPatchUpdates format addresses and wrap at 512 channels', () => {
  assert.equal(formatDmxAddress(1, 1), 'U1 • CH 001');
  assert.equal(formatDmxAddress(2, 49), 'U2 • CH 049');

  const manyLasers: VoxelBlock[] = Array.from({ length: 24 }, (_, idx) =>
    makeBlock(`las-${idx}`, 'kvant_spectrum', -10 + idx, 3, -2)
  );
  const updates = computeAutoPatchUpdates(manyLasers);
  assert.equal(updates.length, 24);
  assert.equal(updates[0].dmxUniverse, 1);
  assert.equal(updates[0].dmxChannel, 1);
  // 21 lasers * 24 ch = 504 -> 22nd wraps cleanly to U2 CH 001
  assert.equal(updates[21].dmxUniverse, 2);
  assert.equal(updates[21].dmxChannel, 1);

  const patched = manyLasers.map((b, i) => ({
    ...b,
    calibration: { dmxUniverse: updates[i].dmxUniverse, dmxChannel: updates[i].dmxChannel },
  }));
  const map = computeDmxPatchMap(patched);
  assert.equal(map.get('las-21')?.formatted, 'U2 • CH 001');
});

test('computeAlignmentPatchForBlocks produces symmetric pan/tilt alignments', () => {
  const blocks: VoxelBlock[] = [
    makeBlock('l1', 'kvant_spectrum', -6, 3, -2),
    makeBlock('r1', 'kvant_spectrum', 6, 3, -2),
    makeBlock('c1', 'kvant_spectrum', 0, 3, -2),
  ];

  const parallel = computeAlignmentPatchForBlocks(blocks, 'lasers', 'parallel');
  assert.ok(parallel.every((p) => p.panOffset === 0 && p.tiltOffset === 0));

  const fan = computeAlignmentPatchForBlocks(blocks, 'lasers', 'fan_out');
  const fanLeft = fan.find((p) => p.id === 'l1')!;
  const fanRight = fan.find((p) => p.id === 'r1')!;
  assert.ok(fanLeft.panOffset < 0 && fanRight.panOffset > 0);
  assert.equal(Number((-fanLeft.panOffset).toFixed(3)), Number(fanRight.panOffset.toFixed(3)));

  const cross = computeAlignmentPatchForBlocks(blocks, 'lasers', 'cross_aim');
  const crossLeft = cross.find((p) => p.id === 'l1')!;
  const crossRight = cross.find((p) => p.id === 'r1')!;
  assert.ok(crossLeft.panOffset > 0 && crossRight.panOffset < 0);
  assert.equal(Number((-crossLeft.panOffset).toFixed(3)), Number(crossRight.panOffset.toFixed(3)));

  const centerFocus = computeAlignmentPatchForBlocks(blocks, 'lasers', 'center_focus');
  assert.equal(centerFocus.find((p) => p.id === 'c1')?.panOffset, 0);
});

test('findMirroredBlockIds matches opposite-X stage counterparts reliably', () => {
  const left = makeBlock('left-m', 'beam_mover', -6, 4.5, -1);
  const right = makeBlock('right-m', 'beam_mover', 6, 4.5, -1);
  const center = makeBlock('center-m', 'beam_mover', 0, 4.5, -1);
  const unrelated = makeBlock('far-l', 'beam_mover', 10, 1.0, 4);

  const mirrored = findMirroredBlockIds(left, [left, right, center, unrelated]);
  assert.deepEqual(mirrored, ['right-m']);
  assert.deepEqual(findMirroredBlockIds(center, [left, right, center, unrelated]), []);
});

test('computeSafeLaserMinPitch enforces crowd horizon safety when enabled', () => {
  assert.equal(computeSafeLaserMinPitch(4.0, false, 2.5), -Infinity);
  const lowHorizonMin = computeSafeLaserMinPitch(4.0, true, 1.0);
  const highHorizonMin = computeSafeLaserMinPitch(4.0, true, 3.2);
  assert.ok(highHorizonMin > lowHorizonMin, 'Raising safety horizon lifts minimum safe pitch');
});

test('degree formatting and group counts helpers report accurate hardware values', () => {
  assert.equal(panOffsetToDegrees(0.5), 30);
  assert.equal(tiltOffsetToDegrees(-1), -45);
  assert.equal(beamThicknessToAngleDeg(0.4), 12);
  assert.equal(beamThicknessToAngleDeg(2.2), 65);

  const blocks: VoxelBlock[] = [
    { ...makeBlock('a', 'kvant_spectrum', -4, 3, 0), calibration: { dmxGroup: 'A' } },
    { ...makeBlock('b', 'beam_mover', 4, 3, 0), calibration: { dmxGroup: 'B' } },
    makeBlock('c', 'led_wall', 0, 2, -3),
  ];
  const counts = computeGroupCounts(blocks);
  assert.equal(counts.A, 1);
  assert.equal(counts.B, 1);
  assert.equal(counts.C, 1);
});

test('Lost Lands stage presets instantiate prehistoric horned skulls and glowing ceremonial vases', () => {
  const craterMeta = STAGE_TEMPLATES.find((t) => t.id === 'lost_lands_crater');
  const canyonMeta = STAGE_TEMPLATES.find((t) => t.id === 'lost_lands_canyon');
  assert.ok(craterMeta && canyonMeta, 'Lost Lands presets registered in STAGE_TEMPLATES');

  const craterRes = instantiateStageTemplate('lost_lands_crater');
  const canyonRes = instantiateStageTemplate('lost_lands_canyon');
  const craterBlocks = craterRes.blocks;
  const canyonBlocks = canyonRes.blocks;

  assert.ok(craterBlocks.filter((b) => b.type === 'skull_monument').length >= 3);
  assert.ok(craterBlocks.filter((b) => b.type === 'ceremonial_vase').length >= 8);
  assert.ok(craterBlocks.some((b) => b.type === 'kvant_spectrum' || b.type === 'kvant_architect'));
  assert.ok(craterBlocks.some((b) => b.type === 'flame_cannon' || b.type === 'flame_jet'));

  assert.ok(canyonBlocks.filter((b) => b.type === 'skull_monument').length >= 3);
  assert.ok(canyonBlocks.filter((b) => b.type === 'ceremonial_vase').length >= 8);
  assert.ok(canyonBlocks.some((b) => b.type === 'beambar_10r'));
});

test('Lost Lands 2025 & 360 Halo Arena presets instantiate T-Rex skull, twin horn arches, kaiju beasts & circular_halo_360', () => {
  const apexMeta = STAGE_TEMPLATES.find((t) => t.id === 'lost_lands_2025');
  const haloMeta = STAGE_TEMPLATES.find((t) => t.id === 'circular_halo_arena');
  assert.ok(apexMeta && haloMeta, 'New photo-matched stage presets registered');

  const apexBlocks = instantiateStageTemplate('lost_lands_2025').blocks;
  assert.equal(apexBlocks.filter((b) => b.type === 'rex_skull').length, 1);
  assert.equal(apexBlocks.filter((b) => b.type === 'dino_horn_arch').length, 2);
  assert.equal(apexBlocks.filter((b) => b.type === 'kaiju_monster').length, 2);
  assert.ok(apexBlocks.some((b) => b.type === 'led_wall' && b.ledIsMainCenter));
  assert.ok(apexBlocks.filter((b) => b.type === 'spark_fountain').length >= 8);

  const haloBlocks = instantiateStageTemplate('circular_halo_arena').blocks;
  assert.equal(haloBlocks.filter((b) => b.type === 'circular_halo_360').length, 1);
  assert.ok(haloBlocks.some((b) => b.type === 'dj_deck'));
  assert.ok(haloBlocks.every((b) => Math.abs(b.gx) <= 30 && Math.abs(b.gz) <= 30));
});

test('Cyber Apex preset & new Scenic, Truss, and FX catalog types are fully wired', () => {
  for (const scenic of ['kinetic_portal_gate', 'mech_guardian', 'plasma_orb_totem'] as const) {
    assert.ok(isStageScenicType(scenic), `${scenic} is classified as StageScenic`);
    assert.ok(CATALOG_ITEMS.some((c) => c.type === scenic && c.subGroup === 'Festival Scenic'));
  }

  for (const truss of ['truss_circle_ring', 'truss_hex_pod', 'truss_curved_wing'] as const) {
    assert.ok(TRUSS_TYPES.includes(truss), `${truss} is in TRUSS_TYPES`);
    assert.ok(isTrussType(truss), `${truss} passes isTrussType`);
    assert.ok(TRUSS_SUBMENU_ITEMS.some((s) => s.type === truss));
  }

  assert.ok(isKineticSystemType('kinetic_truss_tri'));
  assert.ok(isCalibratableType('kinetic_truss_tri'));
  assert.ok(isCalibratableType('gyro_orb_mover'));
  assert.equal(getFixtureDmxFootprint('kinetic_truss_tri'), 26);
  assert.equal(getFixtureDmxFootprint('gyro_orb_mover'), 26);
  assert.equal(getDefaultDmxGroup('gyro_orb_mover'), 'B');
  assert.equal(getDefaultDmxGroup('kinetic_truss_tri'), 'B');

  for (const fx of [
    'kinetic_truss_tri',
    'gyro_orb_mover',
    'plasma_spark_wheel',
    'aurora_cryo_gantry',
  ] as const) {
    assert.ok(CATALOG_ITEMS.some((c) => c.type === fx && c.category === 'Lighting & FX'));
  }

  const cyberMeta = STAGE_TEMPLATES.find((t) => t.id === 'cyber_future_apex');
  assert.ok(cyberMeta, 'cyber_future_apex registered in STAGE_TEMPLATES');
  const cyberBlocks = instantiateStageTemplate('cyber_future_apex').blocks;
  assert.equal(cyberBlocks.filter((b) => b.type === 'kinetic_portal_gate').length, 1);
  assert.equal(cyberBlocks.filter((b) => b.type === 'mech_guardian').length, 2);
  assert.equal(cyberBlocks.filter((b) => b.type === 'plasma_orb_totem').length, 4);
  assert.equal(cyberBlocks.filter((b) => b.type === 'truss_circle_ring').length, 1);
  assert.equal(cyberBlocks.filter((b) => b.type === 'truss_hex_pod').length, 2);
  assert.equal(cyberBlocks.filter((b) => b.type === 'truss_curved_wing').length, 2);
  assert.equal(cyberBlocks.filter((b) => b.type === 'kinetic_truss_tri').length, 2);
  assert.equal(cyberBlocks.filter((b) => b.type === 'gyro_orb_mover').length, 6);
  assert.equal(cyberBlocks.filter((b) => b.type === 'plasma_spark_wheel').length, 4);
  assert.equal(cyberBlocks.filter((b) => b.type === 'aurora_cryo_gantry').length, 4);
  assert.ok(cyberBlocks.every((b) => Math.abs(b.gx) <= 30 && Math.abs(b.gz) <= 30));
});

