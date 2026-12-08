import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CINEMA_MAX_DURATION_SEC,
  CINEMA_MAX_KEYFRAMES,
  CINEMA_MIN_DURATION_SEC,
  CINEMA_MIN_KEYFRAMES,
  addCinemaKeyframe,
  clampCinemaDuration,
  clampCinemaSpeed,
  createDefaultCinemaPath,
  evaluateCinemaPathPose,
  getWaypointPose,
  normalizeCinemaPath,
  removeCinemaKeyframe,
  updateCinemaKeyframe,
  type StageCameraAnchors,
} from './cinemaPath.ts';
import {
  FX_QUICK_GROUPS,
  HAZE_SCATTER_FACTOR,
  HOME_AIM_RESET_PATCH,
  NEUTRAL_HAZE_RGB,
  clampBuilderCoord,
  computeHazeScatterRgb,
  dmxGroupToButtonNumber,
  evaluateDoubleTap,
  filterBlocksByFxTab,
  getFxSimpleTabForType,
  isWithinBuilderGrid,
} from './fxSetupHelpers.ts';
import * as THREE from 'three';
import { remapLedWallTargetsUvs, type LedScreenTarget } from './ledWallUvMapper.ts';
import type { VoxelBlock } from '../types/stage.ts';

const ANCHORS: StageCameraAnchors = {
  stageCenter: [0, 2.2, -3],
  djFocus: [0, 2.4, -2.5],
};

test('createDefaultCinemaPath produces 4 valid keyframes with 360 orbit tail', () => {
  const path = createDefaultCinemaPath();
  assert.equal(path.keyframes.length, 4);
  assert.equal(path.loopOrbit360, true);
  assert.equal(path.keyframes[0].preset, 'wide_arena');
  assert.equal(path.keyframes[1].preset, 'dive_stage');
  assert.equal(path.keyframes[2].preset, 'high_overhead');
});

test('cinema path clamps keyframe count between 2 and 4', () => {
  let path = createDefaultCinemaPath();
  // Adding beyond 4 is a no-op
  const extra = addCinemaKeyframe(path);
  assert.equal(extra.keyframes.length, CINEMA_MAX_KEYFRAMES);

  // Removing down to 2 succeeds, removing below 2 is blocked
  path = removeCinemaKeyframe(path, path.keyframes[3].id);
  path = removeCinemaKeyframe(path, path.keyframes[2].id);
  assert.equal(path.keyframes.length, CINEMA_MIN_KEYFRAMES);

  const blocked = removeCinemaKeyframe(path, path.keyframes[0].id);
  assert.equal(blocked.keyframes.length, CINEMA_MIN_KEYFRAMES);

  const addedBack = addCinemaKeyframe(blocked);
  assert.equal(addedBack.keyframes.length, 3);
});

test('cinema duration and transition speed clamp strictly to allowed bounds', () => {
  assert.equal(clampCinemaDuration(0.5), CINEMA_MIN_DURATION_SEC);
  assert.equal(clampCinemaDuration(15), CINEMA_MAX_DURATION_SEC);
  assert.equal(clampCinemaDuration(5.5), 5.5);

  assert.equal(clampCinemaSpeed(0.1), 0.5);
  assert.equal(clampCinemaSpeed(5.0), 2.0);
  assert.equal(clampCinemaSpeed(1.24), 1.2);

  const updated = updateCinemaKeyframe(createDefaultCinemaPath(), 'kf-1', {
    durationSec: 20,
    transitionSpeed: 0.1,
    preset: 'crowd_rail',
  });
  assert.equal(updated.keyframes[0].durationSec, 8);
  assert.equal(updated.keyframes[0].transitionSpeed, 0.5);
  assert.equal(updated.keyframes[0].preset, 'crowd_rail');

  const normalized = normalizeCinemaPath({
    keyframes: [{ id: 'only-1', preset: 'dive_stage', durationSec: 99, transitionSpeed: 9 }],
  });
  assert.equal(normalized.keyframes.length, 2);
  assert.equal(normalized.keyframes[0].durationSec, 8);
  assert.equal(normalized.keyframes[0].transitionSpeed, 2);
});

test('evaluateCinemaPathPose interpolates smoothly without NaNs across full cycle + 360 orbit', () => {
  const path = createDefaultCinemaPath();
  const wide = getWaypointPose('wide_arena', ANCHORS, 0);
  const dive = getWaypointPose('dive_stage', ANCHORS, 0);
  assert.ok(wide.pos[2] > dive.pos[2], 'Wide arena sits farther back than dive_stage');

  const out = {
    pos: [0, 0, 0] as [number, number, number],
    look: [0, 0, 0] as [number, number, number],
    followLambda: 0,
    activeStepIndex: -1,
  };

  for (let t = 0; t <= 28; t += 1.5) {
    const res = evaluateCinemaPathPose(path, t, ANCHORS, out);
    assert.equal(res, out);
    assert.ok(res.pos.every(Number.isFinite));
    assert.ok(res.look.every(Number.isFinite));
    assert.ok(res.followLambda > 0);
  }
});

test('FX Setup simple tabs classify Lasers, Lights, and LED Screen cleanly', () => {
  assert.equal(getFxSimpleTabForType('kvant_spectrum'), 'lasers');
  assert.equal(getFxSimpleTabForType('kvant_logolas'), 'lasers');
  assert.equal(getFxSimpleTabForType('beam_mover'), 'lights');
  assert.equal(getFxSimpleTabForType('glp_jdc1'), 'lights');
  assert.equal(getFxSimpleTabForType('led_wall'), 'led');

  const sampleBlocks: VoxelBlock[] = [
    { id: '1', type: 'kvant_spectrum', gx: 0, gy: 2, gz: 0, rotY: 0 },
    { id: '2', type: 'beam_mover', gx: 2, gy: 2, gz: 0, rotY: 0 },
    { id: '3', type: 'led_wall', gx: 0, gy: 3, gz: -4, rotY: 0 },
    { id: '4', type: 'stage_block', gx: 0, gy: 0, gz: 0, rotY: 0 },
  ];

  assert.deepEqual(
    filterBlocksByFxTab(sampleBlocks, 'lasers').map((b) => b.id),
    ['1']
  );
  assert.deepEqual(
    filterBlocksByFxTab(sampleBlocks, 'lights').map((b) => b.id),
    ['2']
  );
  assert.deepEqual(
    filterBlocksByFxTab(sampleBlocks, 'led').map((b) => b.id),
    ['3']
  );

  assert.equal(FX_QUICK_GROUPS.length, 4);
  assert.equal(dmxGroupToButtonNumber('A'), 1);
  assert.equal(dmxGroupToButtonNumber('D'), 4);
});

test('Expanded 60x60 builder bounds helper accepts +-30 coordinates', () => {
  assert.equal(isWithinBuilderGrid(28, -28, 30), true);
  assert.equal(isWithinBuilderGrid(30, 30, 30), true);
  assert.equal(isWithinBuilderGrid(31, 0, 30), false);
  assert.equal(clampBuilderCoord(42, 30), 30);
  assert.equal(clampBuilderCoord(-42, 30), -30);
});

test('computeHazeScatterRgb blends 15% stage light color scatter onto silver-white haze', () => {
  assert.equal(HAZE_SCATTER_FACTOR, 0.15);
  const neutral = computeHazeScatterRgb(1, 0, 0, false);
  assert.deepEqual(neutral, [NEUTRAL_HAZE_RGB[0], NEUTRAL_HAZE_RGB[1], NEUTRAL_HAZE_RGB[2]]);

  const redScatter = computeHazeScatterRgb(1, 0, 0, true);
  assert.ok(Math.abs(redScatter[0] - (NEUTRAL_HAZE_RGB[0] + (1 - NEUTRAL_HAZE_RGB[0]) * 0.15)) < 1e-6);
  assert.ok(Math.abs(redScatter[1] - NEUTRAL_HAZE_RGB[1] * 0.85) < 1e-6);
  assert.ok(Math.abs(redScatter[2] - NEUTRAL_HAZE_RGB[2] * 0.85) < 1e-6);
});

test('evaluateDoubleTap toggles cleanly on rapid double tap and ignores drags or slow taps', () => {
  const empty = { lastTime: 0, lastX: 0, lastY: 0 };

  // First tap records state without triggering
  const tap1 = evaluateDoubleTap(empty, 200, 300, 1000, 2, 90);
  assert.equal(tap1.triggered, false);

  // Second tap within 420ms & 40px triggers and clears state
  const tap2 = evaluateDoubleTap(tap1.next, 210, 305, 1220, 1, 80);
  assert.equal(tap2.triggered, true);
  assert.equal(tap2.next.lastTime, 0);

  // Third tap immediately after does NOT double-trigger
  const tap3 = evaluateDoubleTap(tap2.next, 210, 305, 1340, 1, 60);
  assert.equal(tap3.triggered, false);

  // Slow tap (> 420ms) does not trigger
  const slow2 = evaluateDoubleTap(tap1.next, 205, 300, 1550, 2, 70);
  assert.equal(slow2.triggered, false);

  // Drag gesture (>= 12px move) does not trigger and resets tracker
  const drag = evaluateDoubleTap(tap1.next, 250, 300, 1150, 24, 100);
  assert.equal(drag.triggered, false);
  assert.equal(drag.next.lastTime, 0);
});

test('HOME_AIM_RESET_PATCH restores XY Aim, Rotation, and Spread to center', () => {
  assert.deepEqual(HOME_AIM_RESET_PATCH, {
    moverPanOffset: 0,
    moverTiltOffset: 0,
    patternRotate: 0,
    beamSpread: 0.5,
    beamZoom: 1.0,
  });
});

test('remapLedWallTargetsUvs maps multi-panel arrays seamlessly in unified mode and restores in per_panel mode', () => {
  const makePanel = (gx: number, gy: number, w: number, h: number): LedScreenTarget => {
    const root = new THREE.Group();
    root.position.set(gx, gy, -4);
    const geo = new THREE.PlaneGeometry(w, h);
    geo.userData.baseUv = new Float32Array(geo.attributes.uv.array as ArrayLike<number>);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uAspect: { value: w / h } },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, h / 2, 0.095);
    root.add(mesh);
    return { root, mesh, mat, baseAspect: w / h };
  };

  // 2x2 grid of 4x2m panels => total 8m x 4m combined screen
  const bottomLeft = makePanel(-2, 0, 4, 2);
  const bottomRight = makePanel(2, 0, 4, 2);
  const topLeft = makePanel(-2, 2, 4, 2);
  const topRight = makePanel(2, 2, 4, 2);
  const panels = [bottomLeft, bottomRight, topLeft, topRight];

  remapLedWallTargetsUvs(panels, 'unified');

  // PlaneGeometry vertex order: 0=top-left, 1=top-right, 2=bottom-left, 3=bottom-right
  const blUv = bottomLeft.mesh.geometry.attributes.uv as THREE.BufferAttribute;
  assert.ok(Math.abs(blUv.getX(2) - 0.0) < 1e-5);
  assert.ok(Math.abs(blUv.getY(2) - 0.0) < 1e-5);
  assert.ok(Math.abs(blUv.getX(1) - 0.5) < 1e-5);
  assert.ok(Math.abs(blUv.getY(1) - 0.5) < 1e-5);

  const trUv = topRight.mesh.geometry.attributes.uv as THREE.BufferAttribute;
  assert.ok(Math.abs(trUv.getX(2) - 0.5) < 1e-5);
  assert.ok(Math.abs(trUv.getY(2) - 0.5) < 1e-5);
  assert.ok(Math.abs(trUv.getX(1) - 1.0) < 1e-5);
  assert.ok(Math.abs(trUv.getY(1) - 1.0) < 1e-5);
  assert.ok(Math.abs(topRight.mat.uniforms.uAspect.value - 2.0) < 1e-5);

  // Toggling to per_panel restores each panel to full 0..1 UVs
  remapLedWallTargetsUvs(panels, 'per_panel');
  assert.ok(Math.abs(blUv.getX(1) - 1.0) < 1e-5);
  assert.ok(Math.abs(blUv.getY(1) - 1.0) < 1e-5);
  assert.ok(Math.abs(trUv.getX(2) - 0.0) < 1e-5);
  assert.ok(Math.abs(trUv.getY(2) - 0.0) < 1e-5);
});

import { STAGE_TEMPLATES, instantiateStageTemplate, type StageTemplateId } from './stageTemplates.ts';

test('One-Click DJ Festival Stage Presets include trusses, LED walls, movers, lasers, and pyro within bounds', () => {
  const djPresetIds: StageTemplateId[] = [
    'mainstage_festival',
    'underground_warehouse_rave',
    'club_arena',
  ];

  for (const id of djPresetIds) {
    const meta = STAGE_TEMPLATES.find((t) => t.id === id);
    assert.ok(meta, `Preset ${id} should exist in STAGE_TEMPLATES`);

    const { blocks } = instantiateStageTemplate(id, 1);
    assert.ok(blocks.length >= 40, `Preset ${id} should be richly populated`);

    const hasTruss = blocks.some((b) => b.type.startsWith('truss_'));
    const hasLed = blocks.some((b) => b.type === 'led_wall');
    const hasMover = blocks.some((b) => b.type === 'beam_mover' || b.type === 'wash_mover');
    const hasLaser = blocks.some(
      (b) =>
        b.type.startsWith('kvant_') ||
        b.type === 'beambar_10r' ||
        b.type === 'tarm_20' ||
        b.type === 'pl_10000' ||
        b.type === 'ivl_photon' ||
        b.type === 'scorpion_dual'
    );
    const hasPyro = blocks.some(
      (b) =>
        b.type === 'flame_jet' ||
        b.type === 'flame_cannon' ||
        b.type === 'cryo_jet' ||
        b.type === 'spark_fountain'
    );
    const hasDjDeck = blocks.some((b) => b.type === 'dj_deck');

    assert.equal(hasTruss, true, `${id} must include trusses`);
    assert.equal(hasLed, true, `${id} must include LED walls`);
    assert.equal(hasMover, true, `${id} must include moving heads`);
    assert.equal(hasLaser, true, `${id} must include pro lasers`);
    assert.equal(hasPyro, true, `${id} must include pyro/cryo jets`);
    assert.equal(hasDjDeck, true, `${id} must include a DJ deck`);

    for (const blk of blocks) {
      assert.ok(isWithinBuilderGrid(blk.gx, blk.gz, 30), `${id} block (${blk.gx},${blk.gz}) out of +-30 grid`);
      assert.ok(Number.isFinite(blk.gy) && blk.gy >= 0, `${id} block gy must be finite non-negative`);
    }
  }
});


