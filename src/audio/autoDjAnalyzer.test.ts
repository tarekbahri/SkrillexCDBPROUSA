import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AutoDjAnalyzer,
  clampSensitivity,
  computeClusteredMedianBpm,
  foldBpmToDjRange,
} from './autoDjAnalyzer.ts';

test('foldBpmToDjRange normalizes half/double time tempos into DJ 75-175 BPM window', () => {
  assert.equal(foldBpmToDjRange(64), 128);
  assert.equal(foldBpmToDjRange(256), 128);
  assert.equal(foldBpmToDjRange(140), 140);
  assert.equal(foldBpmToDjRange(10), null);
});

test('computeClusteredMedianBpm rejects stray outlier intervals cleanly', () => {
  const bpm = computeClusteredMedianBpm([128, 128, 129, 127, 94, 128, 128]);
  assert.equal(bpm, 128);
});

test('clampSensitivity stays within [0.1, 1.0]', () => {
  assert.equal(clampSensitivity(0), 0.1);
  assert.equal(clampSensitivity(2), 1.0);
  assert.equal(clampSensitivity(0.65), 0.65);
});

test('AutoDjAnalyzer locks onto 128 BPM kick pulse train and drives beatPulse', () => {
  const analyzer = new AutoDjAnalyzer();
  const dt = 1 / 60; // ~16.67ms
  const beatIntervalMs = 60000 / 128; // 468.75ms
  let hits = 0;
  let lastBpm = 0;

  for (let step = 0; step < 360; step++) {
    const timeMs = step * (1000 / 60);
    const phaseInBeat = (timeMs % beatIntervalMs) / beatIntervalMs;
    const isKick = phaseInBeat < 0.11;
    const res = analyzer.processFrame({
      delta: dt,
      timeMs,
      rawSubBass: isKick ? 0.55 : 0.05,
      rawMid: 0.18,
      rawHigh: 0.12,
      sensitivity: 0.65,
    });
    if (res.beatHit) hits++;
    lastBpm = res.detectedBpm;
  }

  assert.ok(hits >= 10, `expected >= 10 kick hits, got ${hits}`);
  assert.ok(
    lastBpm >= 125 && lastBpm <= 131,
    `expected detected BPM near 128, got ${lastBpm}`
  );
});

test('AutoDjAnalyzer sensitivity adapts cleanly between bedroom quiet signal and loud PA signal', () => {
  const quietBedroomSignal = {
    delta: 0.016,
    timeMs: 1000,
    rawSubBass: 0.075,
    rawMid: 0.04,
    rawHigh: 0.03,
  };

  const lowSens = new AutoDjAnalyzer();
  const highSens = new AutoDjAnalyzer();

  // Warm up baseline silence
  for (let i = 0; i < 30; i++) {
    lowSens.processFrame({ ...quietBedroomSignal, timeMs: i * 16, rawSubBass: 0.01, sensitivity: 0.15 });
    highSens.processFrame({ ...quietBedroomSignal, timeMs: i * 16, rawSubBass: 0.01, sensitivity: 0.95 });
  }

  const lowRes = lowSens.processFrame({ ...quietBedroomSignal, sensitivity: 0.15 });
  const highRes = highSens.processFrame({ ...quietBedroomSignal, sensitivity: 0.95 });

  assert.equal(lowRes.beatHit, false, 'low sensitivity should ignore quiet noise floor');
  assert.equal(highRes.beatHit, true, 'high sensitivity should catch bedroom-level bass pulse');
  assert.ok(highRes.subBass > lowRes.subBass * 2.5);
});

test('AutoDjAnalyzer triggers dropDetected once after a quiet/filtered buildup followed by sudden bass spike', () => {
  const analyzer = new AutoDjAnalyzer();
  const dt = 0.02; // 20ms steps
  let tMs = 0;

  // Phase 1: Establish active groove (1.2s)
  for (let i = 0; i < 60; i++) {
    tMs += 20;
    analyzer.processFrame({
      delta: dt,
      timeMs: tMs,
      rawSubBass: i % 24 < 4 ? 0.52 : 0.12,
      rawMid: 0.25,
      rawHigh: 0.2,
      sensitivity: 0.65,
    });
  }

  // Phase 2: Quiet / high-pass buildup (1.3s with suppressed sub-bass and rising snare/highs)
  let buildupPeak = 0;
  for (let i = 0; i < 65; i++) {
    tMs += 20;
    const res = analyzer.processFrame({
      delta: dt,
      timeMs: tMs,
      rawSubBass: 0.02,
      rawMid: 0.28 + (i / 65) * 0.25,
      rawHigh: 0.35 + (i / 65) * 0.35,
      sensitivity: 0.65,
    });
    assert.equal(res.dropDetected, false, 'should not fire drop during buildup');
    if (res.buildupLevel > buildupPeak) buildupPeak = res.buildupLevel;
  }
  assert.ok(buildupPeak > 0.6, `expected buildupLevel > 0.6, got ${buildupPeak}`);

  // Phase 3: Sudden Heavy Drop sub-bass slam!
  let dropCount = 0;
  for (let i = 0; i < 20; i++) {
    tMs += 20;
    const res = analyzer.processFrame({
      delta: dt,
      timeMs: tMs,
      rawSubBass: 0.78,
      rawMid: 0.45,
      rawHigh: 0.4,
      sensitivity: 0.65,
    });
    if (res.dropDetected) dropCount++;
  }

  assert.equal(dropCount, 1, 'drop should trigger exactly once on the initial heavy slam');
});
