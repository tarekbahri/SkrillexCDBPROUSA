import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  APP_THEMES,
  getAppTheme,
  normalizeAppTheme,
} from '../theme/appTheme';
import {
  decodeStageShareHash,
  encodeStageShareHash,
} from '../utils/stageShare';
import {
  beginLaserOcclusionFrame,
  buildSolidColliderObb,
  clipLocalLaserRay,
  computeLaserReflectionDir,
  createLaserBounceBeamPool,
  createLaserHitSpotPool,
  createLaserOcclusionHit,
  endLaserOcclusionFrame,
  isLaserOccludingBlockType,
  raycastLaserOcclusion,
} from './laserOcclusion';
import {
  computeSpatialAudioParams,
  createProAtmosphereFx,
  evaluateKineticWaveOffset,
  evaluateTimeOfDaySky,
  evaluateWristbandPattern,
  selectNextAutoCamPreset,
} from './proAtmosphereFx';
import {
  createVoxelBlockInstance,
  getBlockDimensions,
} from './fixtureBuilders';
import {
  GOBO_PATTERNS,
  VENUE_SURROUNDINGS,
  WRISTBAND_MODES,
  type AudioMetrics,
  type ConsoleState,
  type VoxelBlock,
} from '../types/stage';

function makeDummyTexture(): THREE.DataTexture {
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

const dummyAudio: AudioMetrics = {
  bass: 0.6,
  mid: 0.4,
  high: 0.5,
  energy: 0.55,
  beatPulse: 0.7,
  kickPulse: 0.8,
  snarePulse: 0.3,
  kickLift: 0.4,
  snareDip: 0.2,
  kickHit: false,
  snareHit: false,
  snareSnapStep: 0,
};

const dummyConsole = {
  masterPower: true,
  momentaryBlackoutHold: false,
  masterDimmer: 0.9,
  movementSpeed: 0.5,
  beamZoom: 1.0,
  hazeDensity: 0.35,
  venueSurrounding: 'none',
  timeOfDay: 1,
  autoSunsetCycle: false,
  wristbandMode: 'wave',
  goboPattern: 'star',
  waterfallPyroActive: true,
  streamersSeq: 0,
  arenaBalloonsActive: true,
} as unknown as ConsoleState;

describe('App Studio Themes', () => {
  it('defines 5 distinct themes including true light mode', () => {
    assert.equal(APP_THEMES.length, 5);
    const ids = new Set(APP_THEMES.map((t) => t.id));
    assert.equal(ids.size, 5);
    assert.equal(getAppTheme('studio_light').isLight, true);
    assert.equal(getAppTheme('cyber_cyan').isLight, false);
  });

  it('normalizes unknown theme values safely to cyber_cyan', () => {
    assert.equal(normalizeAppTheme('royal_gold'), 'royal_gold');
    assert.equal(normalizeAppTheme('invalid_theme'), 'cyber_cyan');
    assert.equal(normalizeAppTheme(null), 'cyber_cyan');
  });
});

describe('Instant Shareable Stage Link (#stage=...)', () => {
  it('round-trips blocks, floor, sky, surrounding, and theme', () => {
    const blocks: VoxelBlock[] = [
      { id: 'b1', type: 'stage_block', gx: 0, gy: 0, gz: -4, rotY: 0 },
      { id: 'b2', type: 'laser_bounce_mirror', gx: 4.5, gy: 1, gz: 2.25, rotY: 0.785 },
      { id: 'b3', type: 'kvant_spectrum', gx: -3, gy: 4, gz: -4, rotY: 0.1 },
    ];
    const hash = encodeStageShareHash({
      name: 'Mainstage Tunis',
      djName: 'DJ APEX',
      floorPreset: 'water_mirror',
      skyMood: 'twilight',
      venueSurrounding: 'mountains',
      theme: 'royal_gold',
      blocks,
    });
    assert.ok(hash.startsWith('#stage='));

    const decoded = decodeStageShareHash(`https://example.com/${hash}`);
    assert.ok(decoded);
    assert.equal(decoded.name, 'Mainstage Tunis');
    assert.equal(decoded.djName, 'DJ APEX');
    assert.equal(decoded.floorPreset, 'water_mirror');
    assert.equal(decoded.skyMood, 'twilight');
    assert.equal(decoded.venueSurrounding, 'mountains');
    assert.equal(decoded.theme, 'royal_gold');
    assert.equal(decoded.blocks.length, 3);
    assert.equal(decoded.blocks[1].type, 'laser_bounce_mirror');
    assert.equal(decoded.blocks[1].gx, 4.5);
  });

  it('clamps out-of-range coordinates and rejects corrupt hashes', () => {
    const hash = encodeStageShareHash({
      name: 'Clamped',
      blocks: [{ id: 'x', type: 'stage_block', gx: 999, gy: -50, gz: -999, rotY: 0 }],
    });
    const decoded = decodeStageShareHash(hash);
    assert.ok(decoded);
    assert.equal(decoded.blocks[0].gx, 30);
    assert.equal(decoded.blocks[0].gy, 0);
    assert.equal(decoded.blocks[0].gz, -30);

    assert.equal(decodeStageShareHash(''), null);
    assert.equal(decodeStageShareHash('#stage=!!!not-valid-base64!!!'), null);
  });
});

describe('Optical Laser Bounce Mirrors & Reflection Physics', () => {
  it('computes exact specular reflection vectors', () => {
    // 90° bounce off a 45° diagonal mirror (normal pointing (-1,0,-1)/sqrt2)
    const inv = Math.SQRT1_2;
    const r90 = computeLaserReflectionDir(0, 0, 1, -inv, 0, -inv);
    assert.ok(Math.abs(r90.rx + 1) < 1e-5);
    assert.ok(Math.abs(r90.ry) < 1e-5);
    assert.ok(Math.abs(r90.rz) < 1e-5);

    // Normal incidence flips straight back (180°)
    const r180 = computeLaserReflectionDir(0, 0, 1, 0, 0, -1);
    assert.ok(Math.abs(r180.rx) < 1e-5);
    assert.ok(Math.abs(r180.rz + 1) < 1e-5);
  });

  it('marks laser_bounce_mirror as occluding and spawns a secondary reflected beam', () => {
    assert.equal(isLaserOccludingBlockType('laser_bounce_mirror'), true);

    const scene = new THREE.Scene();
    const tex = makeDummyTexture();
    const spotPool = createLaserHitSpotPool(scene, tex);
    const bouncePool = createLaserBounceBeamPool(scene);

    const mirrorObb = buildSolidColliderObb(
      'mirror-1',
      0,
      0,
      5,
      Math.PI / 4, // 45 deg yaw -> reflects +Z beam toward +X/-X
      -0.88,
      0,
      -0.18,
      0.88,
      2.08,
      0.18
    );
    assert.ok(mirrorObb);
    mirrorObb.isMirror = true;

    const hit = createLaserOcclusionHit();
    const t = raycastLaserOcclusion(0, 1.2, 0, 0, 0, 1, 20, 'laser-1', [mirrorObb], hit, true);
    assert.equal(hit.hit, true);
    assert.equal(hit.isMirrorHit, true);
    assert.ok(t > 4.4 && t < 5.2);

    // Clip through active frame bridge -> should emit hit-spot AND 1 reflected beam
    beginLaserOcclusionFrame(true, [mirrorObb], spotPool, bouncePool);
    const identity = new THREE.Matrix4();
    const clipped = clipLocalLaserRay(
      identity,
      0,
      1.2,
      0,
      0,
      0,
      1,
      22,
      'laser-1',
      0,
      1,
      1,
      0.9
    );
    endLaserOcclusionFrame();

    assert.ok(clipped < 5.5);
    assert.equal(bouncePool.getCount(), 1);
    assert.ok(spotPool.getCount() >= 1);

    spotPool.dispose();
    bouncePool.dispose();
    tex.dispose();
  });

  it('builds composite laser_bounce_mirror 3D instance with valid collider & transform', () => {
    const dims = getBlockDimensions('laser_bounce_mirror');
    assert.ok(dims.w > 1 && dims.h > 1 && dims.d > 0.2);

    const tex = makeDummyTexture();
    const inst = createVoxelBlockInstance(
      { id: 'm-1', type: 'laser_bounce_mirror', gx: 3, gy: 1, gz: -2, rotY: 0.5 },
      tex
    );
    assert.equal(inst.root.position.x, 3);
    assert.equal(inst.root.position.y, 1);
    assert.equal(inst.root.position.z, -2);
    assert.equal(inst.hitBox.userData.isCollider, true);
    assert.ok(inst.root.userData.localSolidBox instanceof THREE.Box3);

    inst.update(1.5, 0.016, dummyConsole, dummyAudio, new THREE.Color(0x00f0ff), new THREE.Color(0xff00aa), 0, 1, null, false);
    inst.dispose();
    tex.dispose();
  });
});

describe('Pro Atmosphere FX (Wristbands, Sunset Cycle, Kinetic Wave, Gobos, Venue Shells)', () => {
  it('evaluates all wristband modes cleanly in [0, 1]', () => {
    assert.equal(WRISTBAND_MODES.length, 5);
    for (const m of WRISTBAND_MODES) {
      const s = evaluateWristbandPattern(m.id, 3.5, 14.2, 2.4, 0.75);
      assert.ok(s.intensity >= 0 && s.intensity <= 1, `mode ${m.id} intensity out of range`);
      assert.ok(s.colorMix >= 0 && s.colorMix <= 1, `mode ${m.id} colorMix out of range`);
    }
    assert.equal(evaluateWristbandPattern('off', 0, 10, 1, 1).intensity, 0);
  });

  it('interpolates Day -> Golden Hour -> Midnight with rising stars at night', () => {
    const day = evaluateTimeOfDaySky(0);
    const sunset = evaluateTimeOfDaySky(0.45);
    const night = evaluateTimeOfDaySky(1);
    assert.equal(day.isDaylight, true);
    assert.equal(day.starOpacity, 0);
    assert.ok(sunset.sunY < day.sunY);
    assert.equal(night.isDaylight, false);
    assert.ok(night.starOpacity > 0.8);
  });

  it('evaluates kinetic wave offset, auto-cam sequence, and spatial audio curve', () => {
    const dy = evaluateKineticWaveOffset(2, -4, 1.25, 0.7, 0.8, 0.5);
    assert.ok(Number.isFinite(dy) && Math.abs(dy) <= 1.5);

    assert.equal(selectNextAutoCamPreset('front'), 'crowd');
    assert.equal(selectNextAutoCamPreset('rail'), 'front');

    const near = computeSpatialAudioParams(6);
    const far = computeSpatialAudioParams(48);
    assert.ok(near.lowpassHz > far.lowpassHz);
    assert.ok(near.gainMul > far.gainMul);
  });

  it('switches all 6 venue surroundings, fires streamers, updates gobos & disposes cleanly in headless Node', () => {
    const scene = new THREE.Scene();
    const tex = makeDummyTexture();
    const fx = createProAtmosphereFx(scene, tex);
    const pCol = new THREE.Color(0x00f0ff);
    const sCol = new THREE.Color(0xf472b6);

    for (const v of VENUE_SURROUNDINGS) {
      const state = {
        ...dummyConsole,
        venueSurrounding: v.id,
        timeOfDay: 0.44,
        streamersSeq: v.id === 'stadium' ? 1 : 0,
      } as ConsoleState;
      const sky = fx.update(1.2, 0.016, state, dummyAudio, pCol, sCol);
      assert.equal(fx.getActiveSurrounding(), v.id);
      assert.ok(sky !== null);
    }

    for (const g of GOBO_PATTERNS) {
      const state = { ...dummyConsole, goboPattern: g.id, timeOfDay: 1 } as ConsoleState;
      const sky = fx.update(2.4, 0.016, state, dummyAudio, pCol, sCol);
      assert.equal(sky, null);
    }

    fx.dispose();
    tex.dispose();
  });
});
