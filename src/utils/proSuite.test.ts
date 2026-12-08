import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILDER_LAYERS,
  FADE_TIME_OPTIONS,
  GRAPHICS_QUALITY_PRESETS,
  classifyBlockLayer,
  computeMirroredPlacement,
  createDefaultLayerLocks,
  createDefaultLayerVisibility,
  interpolateConsoleCrossfade,
  normalizeGraphicsQuality,
  smoothstepEase,
} from './builderProTools';
import {
  FX_QUICK_PRESETS,
  buildPresetFestivalIntroShow,
  createDefaultClipForTrack,
  createFxPresetClip,
  evaluateActiveTimelineStateAtTime,
  extractShowTimelineComponents,
  extractWaveformPeaksFromChannel,
  findTriggeredCuesInStep,
  formatMusicalBeatTime,
  formatSmpteTimecode,
  formatTimecode,
  generateSyntheticWaveformBars,
  getBeatGridMarks,
  isTrackActiveInShow,
  isTrackLockedInShow,
  parseTimecodeShowJson,
  resolveEffectiveConsolePatchForCue,
  snapTimeToBeat,
  sortTimelineCues,
  splitTimelineCueAtPlayhead,
  type TimecodeShow,
} from './timecodeEngine';
import {
  DEFAULT_MIDI_BINDINGS,
  formatMidiAddress,
  matchMidiBinding,
  midiCcToNormalized,
  parseMidiMessage,
} from './midiController';
import {
  buildDmxPatchCsv,
  buildPrintableStagePlotHtml,
  buildStagePlotReport,
  escapeHtml,
  renderStagePlotSvg,
} from './stagePlotReport';
import {
  formatRecordingClock,
  sanitizeDownloadName,
} from './showRecorder';
import type { ConsoleState, VoxelBlock } from '../types/stage';

describe('Pro Suite — Builder Ergonomics, Fade & Graphics Quality', () => {
  it('mirrors X-coordinate & yaw across centerline and deduplicates centerline blocks', () => {
    const offCenter = computeMirroredPlacement({
      gx: 4.5,
      gy: 2,
      gz: -3,
      rotX: 0,
      rotY: Math.PI / 4,
      rotZ: 0,
    });
    assert.ok(offCenter !== null);
    assert.equal(offCenter.gx, -4.5);
    assert.equal(offCenter.gy, 2);
    assert.equal(offCenter.gz, -3);
    assert.ok(Math.abs(offCenter.rotY - (Math.PI * 7) / 4) < 0.01);

    const onCenter = computeMirroredPlacement({
      gx: 0.02,
      gy: 1,
      gz: 0,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
    });
    assert.equal(onCenter, null);
  });

  it('classifies representative fixture types into the 7 builder layers', () => {
    assert.equal(BUILDER_LAYERS.length, 7);
    assert.equal(classifyBlockLayer('stage_block'), 'stage_led');
    assert.equal(classifyBlockLayer('led_wall'), 'stage_led');
    assert.equal(classifyBlockLayer('truss_horizontal'), 'rigging');
    assert.equal(classifyBlockLayer('laser_bounce_mirror'), 'lasers');
    assert.equal(classifyBlockLayer('beam_mover'), 'lighting_fx');
    assert.equal(classifyBlockLayer('line_array'), 'audio');
    assert.equal(classifyBlockLayer('custom_glb_prop'), 'custom_3d');

    const vis = createDefaultLayerVisibility();
    const locks = createDefaultLayerLocks();
    assert.equal(vis.stage_led, true);
    assert.equal(locks.stage_led, false);
  });

  it('smoothly interpolates fadeable numeric console fields via smoothstep', () => {
    assert.deepEqual([...FADE_TIME_OPTIONS], [0, 0.5, 1.5, 3, 5]);
    assert.equal(smoothstepEase(0), 0);
    assert.equal(smoothstepEase(0.5), 0.5);
    assert.equal(smoothstepEase(1), 1);

    const from = {
      masterDimmer: 0,
      hazeDensity: 0.2,
      colorPalette: 'cyan',
    } as ConsoleState;
    const target: Partial<ConsoleState> = {
      masterDimmer: 1,
      hazeDensity: 0.8,
      colorPalette: 'gold',
    };

    const early = interpolateConsoleCrossfade(from, target, 0.1);
    assert.ok((early.masterDimmer ?? 0) > 0 && (early.masterDimmer ?? 1) < 0.1);
    assert.equal(early.colorPalette, undefined);

    const mid = interpolateConsoleCrossfade(from, target, 0.5);
    assert.equal(mid.masterDimmer, 0.5);
    assert.equal(mid.hazeDensity, 0.5);
    assert.equal(mid.colorPalette, 'gold');

    const done = interpolateConsoleCrossfade(from, target, 1);
    assert.equal(done.masterDimmer, 1);
    assert.equal(done.hazeDensity, 0.8);
  });

  it('normalizes graphics quality tiers with ascending DPR caps', () => {
    assert.equal(normalizeGraphicsQuality('low'), 'low');
    assert.equal(normalizeGraphicsQuality('ultra'), 'ultra');
    assert.equal(normalizeGraphicsQuality('invalid'), 'medium');
    assert.ok(GRAPHICS_QUALITY_PRESETS.low.maxDpr < GRAPHICS_QUALITY_PRESETS.medium.maxDpr);
    assert.ok(GRAPHICS_QUALITY_PRESETS.medium.maxDpr < GRAPHICS_QUALITY_PRESETS.ultra.maxDpr);
  });
});

describe('Pro Suite — Timecode Show Timeline Engine', () => {
  it('snaps timestamps to BPM beat grid and formats timecode', () => {
    // At 120 BPM, 1 beat = 0.5s
    assert.equal(snapTimeToBeat(1.22, 120, 1), 1);
    assert.equal(snapTimeToBeat(1.3, 120, 1), 1.5);
    assert.equal(formatTimecode(0), '00:00.0');
    assert.equal(formatTimecode(65.4), '01:05.4');
  });

  it('triggers cues strictly once per forward step and ignores large scrubs', () => {
    const show = buildPresetFestivalIntroShow();
    assert.ok(show.cues.length >= 20);
    assert.equal(show.durationSec, 32);

    const startHits = findTriggeredCuesInStep(show.cues, -1, 0.05);
    assert.ok(startHits.some((c) => c.action === 'power_on'));
    assert.ok(startHits.every((c) => c.timeSec <= 0.05));

    // Stepping past same window returns nothing
    const repeatHits = findTriggeredCuesInStep(show.cues, 0.05, 0.1);
    assert.equal(repeatHits.length, 0);

    // Manual scrub jump (> 1.5s) does not flood all intermediate cues
    const scrubHits = findTriggeredCuesInStep(show.cues, 0.1, 20.0);
    assert.equal(scrubHits.length, 0);

    // Drop step hits cues at 16s
    const dropHits = findTriggeredCuesInStep(show.cues, 15.8, 16.05);
    assert.ok(dropHits.some((c) => c.action === 'fireworks'));
  });

  it('parses & sanitizes exported timeline JSON and extracts waveform peaks', () => {
    const preset = buildPresetFestivalIntroShow();
    const sorted = sortTimelineCues([...preset.cues].reverse());
    assert.ok(sorted[0].timeSec <= sorted[sorted.length - 1].timeSec);

    const roundTrip = parseTimecodeShowJson(JSON.stringify(preset));
    assert.ok(roundTrip !== null);
    assert.equal(roundTrip.cues.length, preset.cues.length);
    assert.equal(parseTimecodeShowJson('{not-json'), null);

    const synth = generateSyntheticWaveformBars(64, 128, 32);
    assert.equal(synth.length, 64);
    assert.ok(synth.every((v) => v >= 0.08 && v <= 1));

    const pcm = new Float32Array(1024);
    pcm[100] = 0.5;
    pcm[500] = -1.0;
    const peaks = extractWaveformPeaksFromChannel(pcm, 32);
    assert.equal(peaks.length, 32);
    assert.ok(Math.max(...peaks) === 1);
  });

  it('extracts placed show components and preserves CapCut consolePatch clips across JSON', () => {
    const stageBlocks: VoxelBlock[] = [
      { id: 'l1', type: 'kvant_clubmax_10', gx: -3, gy: 5, gz: -4, rotY: 0 },
      { id: 'l2', type: 'ivl_photon', gx: 3, gy: 5, gz: -4, rotY: 0 },
      { id: 'm1', type: 'beam_mover', gx: -2, gy: 6, gz: -4, rotY: 0 },
      { id: 'w1', type: 'led_wall', gx: 0, gy: 2, gz: -6, rotY: 0 },
      { id: 'f1', type: 'flame_jet', gx: -4, gy: 1, gz: -1, rotY: 0 },
      { id: 'c1', type: 'crowd_row', gx: 0, gy: 0, gz: 4, rotY: 0 },
    ];
    const summary = extractShowTimelineComponents(stageBlocks);
    const lasers = summary.find((s) => s.trackId === 'lasers');
    const lighting = summary.find((s) => s.trackId === 'lighting');
    const led = summary.find((s) => s.trackId === 'led');
    const fx = summary.find((s) => s.trackId === 'fx');
    const crowd = summary.find((s) => s.trackId === 'crowd');
    assert.equal(lasers?.inShow, true);
    assert.equal(lasers?.blockCount, 2);
    assert.equal(lighting?.blockCount, 1);
    assert.equal(led?.blockCount, 1);
    assert.equal(fx?.blockCount, 1);
    assert.equal(crowd?.blockCount, 1);

    const mockConsole = {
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
      laserPattern: 'tunnel',
      movementPreset: 'sweep',
      masterDimmer: 0.9,
      manualTiltHeight: 0.5,
      beamSpread: 0.6,
      patternRotate: 0.25,
      movementSpeed: 0.7,
      hazeDensity: 0.4,
      bpm: 128,
      bloomStrength: 0.8,
      beamZoom: 1,
      ivlCurtainTilt: 0,
      ledBrightness: 1,
      colorPalette: 'cyan',
      customColor: '#00f0ff',
      secondaryCustomColor: '#ff1ead',
      dualColorSplit: false,
      rainbowSpeed: 0.5,
      laserColorPalette: 'crimson_red',
      laserDualSplit: true,
      lightColorPalette: 'amber',
      ledColorPalette: 'cyber_cyan',
      logoLasText: 'CDBPRO',
      laserGroups: {},
      modelCalibrations: {},
      savedCues: [],
      activeCueId: null,
      moverPanOffset: 0.2,
      moverTiltOffset: -0.1,
      manualTiltHold: false,
      verticalSweep: true,
      horizontalPanScan: false,
      beamTwist: false,
      prismGobo: true,
      chopShutter: false,
      cinemaOrbit: false,
      laserOverdriveHold: false,
      manualBlinderHold: false,
      manualStrobeHold: false,
      cryoBurst: false,
      sparksBurst: false,
      flamesBurst: false,
      megaSmokeActive: false,
      fakeoutHold: false,
      momentaryBlackoutHold: false,
      bassShakeEnabled: true,
      ledBrandBanner: true,
      beatSensitivity: 0.65,
      kickSyncEnabled: true,
      snareSyncEnabled: true,
      verticalTiltRange: 0.8,
      audioSyncOffsetMs: 0,
    } as unknown as ConsoleState;

    const laserClip = createDefaultClipForTrack('lasers', 4.5, mockConsole, false, 'fr');
    assert.equal(laserClip.track, 'lasers');
    assert.equal(laserClip.action, 'console_patch');
    assert.equal(laserClip.consolePatch?.laserPattern, 'tunnel');
    assert.equal(laserClip.consolePatch?.laserColorPalette, 'crimson_red');
    assert.equal(laserClip.consolePatch?.laserDualSplit, true);

    const resolved = resolveEffectiveConsolePatchForCue(laserClip);
    assert.equal(resolved.laserPattern, 'tunnel');
    assert.equal(resolved.laserColorPalette, 'crimson_red');

    const serialized = JSON.stringify({
      v: 1,
      name: 'CapCut Test Show',
      bpm: 128,
      durationSec: 32,
      cues: [laserClip],
    });
    const parsed = parseTimecodeShowJson(serialized);
    assert.ok(parsed !== null);
    assert.equal(parsed.cues[0].durationSec, 3);
    assert.equal(parsed.cues[0].consolePatch?.laserPattern, 'tunnel');
    assert.equal(parsed.cues[0].consolePatch?.laserColorPalette, 'crimson_red');

    // 1-tap FX preset clips arm fire & cryo cleanly
    assert.ok(FX_QUICK_PRESETS.length >= 8);
    const fireClip = createFxPresetClip('flames', 10.0, mockConsole, 'ar');
    assert.equal(fireClip.track, 'fx');
    assert.equal(fireClip.consolePatch?.masterPower, true);
    assert.equal(fireClip.consolePatch?.flamesBurst, true);
    assert.equal(fireClip.consolePatch?.flameCannonHold, true);

    const fwClip = createFxPresetClip('fireworks', 12.0, mockConsole, 'fr');
    assert.equal(fwClip.triggerFireworks, true);

    // Split clip at playhead
    const split = splitTimelineCueAtPlayhead(laserClip, 6.0);
    assert.ok(split !== null);
    assert.equal(split[0].timeSec, 4.5);
    assert.equal(split[0].durationSec, 1.5);
    assert.equal(split[1].timeSec, 6.0);
    assert.equal(split[1].durationSec, 1.5);
    assert.equal(splitTimelineCueAtPlayhead(laserClip, 4.55), null);

    // Scrub evaluator turns momentary fire ON during clip span and OFF after it
    const evalShow = {
      v: 1 as const,
      name: 'FX Scrub',
      bpm: 128,
      durationSec: 32,
      cues: [laserClip, fireClip],
    };
    const duringFire = evaluateActiveTimelineStateAtTime(evalShow, 10.5, mockConsole);
    assert.equal(duringFire.patch.flamesBurst, true);
    assert.equal(duringFire.patch.flameCannonHold, true);
    assert.equal(duringFire.patch.laserPattern, 'tunnel');
    assert.ok(duringFire.patch.activeGroups?.movingHeads === true);

    const afterFire = evaluateActiveTimelineStateAtTime(evalShow, 14.0, mockConsole);
    assert.equal(afterFire.patch.flamesBurst, false);
    assert.equal(afterFire.patch.flameCannonHold, false);
    assert.equal(afterFire.patch.laserPattern, 'tunnel');

    // Pro DAW / grandMA3 SMPTE, Musical Beats, Mute/Solo/Lock & Markers
    assert.equal(formatSmpteTimecode(0), '00:00:00:00');
    assert.equal(formatSmpteTimecode(65.5, 30), '00:01:05:15');
    assert.equal(formatMusicalBeatTime(0, 120), '001.1.1');
    assert.equal(formatMusicalBeatTime(2.0, 120), '002.1.1');

    const grid1x = getBeatGridMarks(32, 120, 1);
    const grid2x = getBeatGridMarks(32, 120, 2);
    assert.ok(grid1x.bars.length >= 16);
    assert.equal(grid1x.beats.length, 0);
    assert.ok(grid2x.beats.length > 0);

    const mutedEvalShow: TimecodeShow = {
      ...evalShow,
      mutedTracks: ['fx'],
      soloTracks: [],
      lockedTracks: ['lasers'],
      markers: [{ id: 'm1', timeSec: 8, label: 'DROP', color: '#f43f5e' }],
    };
    assert.equal(isTrackActiveInShow(mutedEvalShow, 'fx'), false);
    assert.equal(isTrackActiveInShow(mutedEvalShow, 'lasers'), true);
    assert.equal(isTrackLockedInShow(mutedEvalShow, 'lasers'), true);
    const mutedFire = evaluateActiveTimelineStateAtTime(mutedEvalShow, 10.5, mockConsole);
    assert.equal(mutedFire.patch.flamesBurst, false);

    // Solo isolates strictly to soloed tracks
    const soloEvalShow: TimecodeShow = { ...mutedEvalShow, soloTracks: ['fx'] };
    assert.equal(isTrackActiveInShow(soloEvalShow, 'fx'), true);
    assert.equal(isTrackActiveInShow(soloEvalShow, 'lasers'), false);

    // Roundtrip markers and track states through JSON
    const rtWithPro = parseTimecodeShowJson(JSON.stringify(mutedEvalShow));
    assert.ok(rtWithPro !== null);
    assert.equal(rtWithPro.markers?.length, 1);
    assert.equal(rtWithPro.markers?.[0].label, 'DROP');
    assert.deepEqual(rtWithPro.mutedTracks, ['fx']);
    assert.deepEqual(rtWithPro.lockedTracks, ['lasers']);
  });
});

describe('Pro Suite — Web MIDI Controller Mapping', () => {
  it('parses CC, Note On, Note Off, and velocity-0 Note On messages', () => {
    const cc = parseMidiMessage([0xb0, 48, 127]);
    assert.deepEqual(cc, { kind: 'cc', channel: 1, control: 48, value: 127 });

    const noteOn = parseMidiMessage([0x92, 36, 100]);
    assert.deepEqual(noteOn, { kind: 'note_on', channel: 3, control: 36, value: 100 });

    const noteZero = parseMidiMessage([0x92, 36, 0]);
    assert.deepEqual(noteZero, { kind: 'note_off', channel: 3, control: 36, value: 0 });

    const noteOff = parseMidiMessage([0x80, 36, 0]);
    assert.deepEqual(noteOff, { kind: 'note_off', channel: 1, control: 36, value: 0 });

    assert.equal(parseMidiMessage([0xf8]), null);
  });

  it('matches default MIDI bindings and normalizes CC 0..127 values', () => {
    const ccMsg = parseMidiMessage([0xb0, 48, 64])!;
    const hit = matchMidiBinding(DEFAULT_MIDI_BINDINGS, ccMsg);
    assert.equal(hit?.action, 'master_dimmer');
    assert.ok(Math.abs(midiCcToNormalized(64) - 0.5039) < 0.001);
    assert.equal(midiCcToNormalized(0), 0);
    assert.equal(midiCcToNormalized(127), 1);
    assert.equal(formatMidiAddress({ kind: 'cc', channel: 0, control: 48 }), 'CC 48 · ALL');
    assert.equal(formatMidiAddress({ kind: 'note', channel: 2, control: 36 }), 'NOTE 36 · CH2');
  });
});

describe('Pro Suite — Stage Plot Report, DMX CSV & Recorder Helpers', () => {
  const sampleBlocks: VoxelBlock[] = [
    { id: 'b1', type: 'stage_block', gx: 0, gy: 0, gz: -4, rotY: 0 },
    { id: 'b2', type: 'led_wall', gx: 0, gy: 2, gz: -6, rotY: 0 },
    { id: 'b3', type: 'truss_horizontal', gx: 0, gy: 7, gz: -4, rotY: 0 },
    { id: 'b4', type: 'beam_mover', gx: -3, gy: 7, gz: -4, rotY: 0 },
    { id: 'b5', type: 'beam_mover', gx: 3, gy: 7, gz: -4, rotY: 0 },
    { id: 'b6', type: 'line_array', gx: -6, gy: 5, gz: -3, rotY: 0 },
    { id: 'b7', type: 'custom_glb_prop', gx: 2, gy: 1, gz: -2, rotY: 0 },
  ];

  it('computes realistic power load, three-phase amps, weight and DMX patch', () => {
    const report = buildStagePlotReport({
      blocks: sampleBlocks,
      projectName: 'Apex <Tour>',
      djName: 'DJ "Nova"',
    });
    assert.equal(report.totalBlocks, sampleBlocks.length);
    assert.ok(report.totalWatts > 1000);
    assert.ok(report.totalKw > 1);
    assert.ok(report.ampsThreePhase230V > 0);
    assert.ok(report.ampsSinglePhase230V > report.ampsThreePhase230V);
    assert.ok(report.totalWeightKg > 100);
    assert.ok(report.suspendedWeightKg > 0 && report.suspendedWeightKg <= report.totalWeightKg);

    const svgTop = renderStagePlotSvg(sampleBlocks, 'top');
    assert.ok(svgTop.startsWith('<svg') && svgTop.includes('</svg>'));
    const svgFront = renderStagePlotSvg(sampleBlocks, 'front');
    assert.ok(svgFront.startsWith('<svg') && svgFront.includes('</svg>'));

    const csv = buildDmxPatchCsv(report);
    assert.ok(csv.split('\n')[0].includes('Universe'));

    // Escapes user-provided strings in printable HTML sheet
    const html = buildPrintableStagePlotHtml(report, sampleBlocks);
    assert.equal(escapeHtml('<script>'), '&lt;script&gt;');
    assert.ok(!html.includes('Apex <Tour>'));
    assert.ok(html.includes('Apex &lt;Tour&gt;'));
  });

  it('formats recording clock and sanitizes download filenames', () => {
    assert.equal(formatRecordingClock(0), '00:00');
    assert.equal(formatRecordingClock(125), '02:05');
    assert.equal(sanitizeDownloadName('  My Stage #1 / Live! '), 'my-stage-1-live');
    assert.equal(sanitizeDownloadName('!!!', 'fallback'), 'fallback');
  });
});
