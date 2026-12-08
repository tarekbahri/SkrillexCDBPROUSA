import test from 'node:test';
import assert from 'node:assert/strict';
import type { AppLanguage } from '../i18n/translations';
import type { VoxelBlock } from '../types/stage';
import {
  SHOWREEL_SCENES,
  SHOWREEL_TOTAL_DURATION,
  formatShowreelTime,
  getActiveShowreelState,
  getShowreelSceneStartSec,
} from './showreelMeta';
import { computeHomeStudioRigSummary, HOME_QUICK_PRESETS } from './homeSummaryHelpers';
import {
  SHOWREEL_DUBSTEP_BPM,
  SHOWREEL_DUBSTEP_STEPS,
  SHOWREEL_PROMO_AUDIO_SRC,
  SHOWREEL_PROMO_TRACK_TITLE,
  getDubstepStepPattern,
} from '../audio/showreelDubstepAudio';
import { getDefaultGraphicsQualityForEnv } from '../utils/builderProTools';

const LANGS: AppLanguage[] = ['en', 'fr', 'de', 'ar'];

test('SHOWREEL_SCENES covers all 8 CDBPRO chapters across 2:00 (120s) in 4 languages', () => {
  assert.equal(SHOWREEL_SCENES.length, 8);
  const ids = SHOWREEL_SCENES.map((s) => s.id);
  assert.deepEqual(ids, [
    'stage_truss',
    'hardware_rig',
    'lasers_mirrors',
    'led_video_walls',
    'timecode_timeline',
    'console_crowd',
    'pyro_cryo',
    'sunset_venues',
  ]);

  for (const scene of SHOWREEL_SCENES) {
    assert.equal(scene.durationSec, 15);
    for (const lang of LANGS) {
      assert.ok(scene.chapter[lang].trim().length > 0, `Missing chapter for ${scene.id}.${lang}`);
      assert.ok(scene.title[lang].trim().length > 0, `Missing title for ${scene.id}.${lang}`);
      assert.ok(scene.subtitle[lang].trim().length > 0, `Missing subtitle for ${scene.id}.${lang}`);
    }
  }
});

test('showreel timeline helpers resolve 2-minute boundaries, wraparound, and time formatting', () => {
  assert.equal(SHOWREEL_TOTAL_DURATION, 120);
  assert.equal(getShowreelSceneStartSec(0), 0);
  assert.equal(getShowreelSceneStartSec(1), 15);
  assert.equal(getShowreelSceneStartSec(4), 60);
  assert.equal(getShowreelSceneStartSec(7), 105);

  const tcState = getActiveShowreelState(62.5);
  assert.equal(tcState.scene.id, 'timecode_timeline');
  assert.equal(tcState.sceneIndex, 4);
  assert.equal(tcState.sceneLocalSec, 2.5);

  const wrappedState = getActiveShowreelState(SHOWREEL_TOTAL_DURATION + 1.2);
  assert.equal(wrappedState.scene.id, 'stage_truss');
  assert.ok(Math.abs(wrappedState.sceneLocalSec - 1.2) < 1e-6);

  assert.equal(formatShowreelTime(0), '0:00');
  assert.equal(formatShowreelTime(9.8), '0:09');
  assert.equal(formatShowreelTime(60), '1:00');
  assert.equal(formatShowreelTime(120), '2:00');
});

test('Dubstep sequencer & promo audio track reference uploaded Skrillex & Nitepunk MP3', () => {
  assert.equal(SHOWREEL_DUBSTEP_BPM, 140);
  assert.equal(SHOWREEL_DUBSTEP_STEPS, 32);
  assert.equal(
    SHOWREEL_PROMO_AUDIO_SRC,
    '/assets/aistudio/Skrillex___Nitepunk_-_Soma_MP3_160K__877345d6.mp3'
  );
  assert.ok(SHOWREEL_PROMO_TRACK_TITLE.includes('Soma'));

  // Phrase 0: deadmau5 Minor9 pluck intro with rising cutoff
  const mau5Intro = getDubstepStepPattern(0);
  assert.equal(mau5Intro.section, 'mau5_pluck');
  assert.equal(mau5Intro.kick, true);
  assert.ok(mau5Intro.pluckNotesHz && mau5Intro.pluckNotesHz.length === 5);
  assert.equal(mau5Intro.growlType, null);

  // Phrase 3 (step 96..127): snare acceleration & rising cutoff buildup
  const buildTail = getDubstepStepPattern(3 * 32 + 30);
  assert.equal(buildTail.section, 'riser_build');
  assert.equal(buildTail.snare, true);
  assert.equal(buildTail.hatRoll, true);

  // Phrase 4 (step 128..159): Skrillex 140 BPM half-time brostep growl drop
  const dropDownbeat = getDubstepStepPattern(4 * 32 + 0);
  assert.equal(dropDownbeat.section, 'skrillex_drop');
  assert.equal(dropDownbeat.kick, true);
  assert.equal(dropDownbeat.growlType, 'yoy');
  assert.ok(dropDownbeat.wobbleHz !== null && dropDownbeat.wobbleLfoHz > 3);

  const dropSnareBeat3 = getDubstepStepPattern(4 * 32 + 8);
  assert.equal(dropSnareBeat3.snare, true);
  assert.equal(dropSnareBeat3.snareHeavy, true);

  const dropScreech = getDubstepStepPattern(4 * 32 + 26);
  assert.equal(dropScreech.growlType, 'screech');

  // Phrase 6: hybrid deadmau5 plucks + Skrillex dubstep wobble
  const hybrid = getDubstepStepPattern(6 * 32 + 0);
  assert.equal(hybrid.section, 'hybrid_climax');
  assert.ok(hybrid.pluckNotesHz && hybrid.pluckNotesHz.length === 5);
  assert.equal(hybrid.growlType, 'yoy');
});

test('getDefaultGraphicsQualityForEnv auto-tunes Huawei / mobile Android to low and desktop to medium', () => {
  assert.equal(
    getDefaultGraphicsQualityForEnv({
      userAgent: 'Mozilla/5.0 (Linux; Android 9; JKM-LX1 Build/HUAWEIJKM-LX1) AppleWebKit/537.36',
      maxTouchPoints: 5,
      minScreenDim: 360,
      deviceMemory: 4,
      hardwareConcurrency: 8,
    }),
    'low'
  );
  assert.equal(
    getDefaultGraphicsQualityForEnv({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/128.0.0.0',
      maxTouchPoints: 0,
      minScreenDim: 900,
      deviceMemory: 16,
      hardwareConcurrency: 8,
    }),
    'medium'
  );
});

test('HOME_QUICK_PRESETS includes 4 translated festival presets', () => {
  assert.equal(HOME_QUICK_PRESETS.length, 4);
  for (const preset of HOME_QUICK_PRESETS) {
    for (const lang of LANGS) {
      assert.ok(preset.label[lang].trim().length > 0);
    }
  }
});

test('computeHomeStudioRigSummary aggregates active powered fixtures and wattage cleanly', () => {
  const empty = computeHomeStudioRigSummary([]);
  assert.equal(empty.blockCount, 0);
  assert.equal(empty.poweredFixtureCount, 0);
  assert.equal(empty.totalWatts, 0);
  assert.equal(empty.totalKwLabel, '0.0 kW');

  const sampleBlocks: VoxelBlock[] = [
    { id: '1', type: 'stage_block', gx: 0, gy: 0, gz: 0, rotY: 0 },
    { id: '2', type: 'truss_horizontal', gx: 0, gy: 4, gz: 0, rotY: 0 },
    { id: '3', type: 'beam_mover', gx: -2, gy: 4, gz: 0, rotY: 0 },
    { id: '4', type: 'dj_deck', gx: 0, gy: 1, gz: 0, rotY: 0 },
    { id: '5', type: 'led_wall', gx: 0, gy: 2, gz: -3, rotY: 0 },
  ];

  const summary = computeHomeStudioRigSummary(sampleBlocks);
  assert.equal(summary.blockCount, 5);
  assert.equal(summary.poweredFixtureCount, 3);
  assert.ok(summary.totalWatts > 1500);
  assert.match(summary.totalKwLabel, /^\d+(\.\d)? kW$/);
});
