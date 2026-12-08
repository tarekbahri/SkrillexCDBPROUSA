import test from 'node:test';
import assert from 'node:assert/strict';
import { clampAmbientVolume, shouldAmbientPlay } from './appAudioSettings';
import { selectSmoothEnglishVoice } from './welcomeAudio';

test('shouldAmbientPlay plays only when enabled in builder/setup and not live-performing', () => {
  assert.equal(
    shouldAmbientPlay({
      ambientEnabled: true,
      mode: 'builder',
      autoDjEnabled: false,
      trackPlaying: false,
      dualRole: 'none',
    }),
    true
  );

  // Automatically pauses in 3. LIVE CONSOLE
  assert.equal(
    shouldAmbientPlay({
      ambientEnabled: true,
      mode: 'console',
      autoDjEnabled: false,
      trackPlaying: false,
      dualRole: 'none',
    }),
    false
  );

  // Automatically pauses when AUTO-DJ / MIC SYNC is enabled
  assert.equal(
    shouldAmbientPlay({
      ambientEnabled: true,
      mode: 'builder',
      autoDjEnabled: true,
      trackPlaying: false,
      dualRole: 'none',
    }),
    false
  );

  // Automatically pauses when user plays an MP3 track or runs as Display screen
  assert.equal(
    shouldAmbientPlay({
      ambientEnabled: true,
      mode: 'builder',
      autoDjEnabled: false,
      trackPlaying: true,
      dualRole: 'none',
    }),
    false
  );
  assert.equal(
    shouldAmbientPlay({
      ambientEnabled: true,
      mode: 'builder',
      autoDjEnabled: false,
      trackPlaying: false,
      dualRole: 'display',
    }),
    false
  );
});

test('clampAmbientVolume keeps volume within [0, 1]', () => {
  assert.equal(clampAmbientVolume(-0.4), 0);
  assert.equal(clampAmbientVolume(0.35), 0.35);
  assert.equal(clampAmbientVolume(1.8), 1);
  assert.equal(clampAmbientVolume(Number.NaN), 0.35);
});

test('selectSmoothEnglishVoice prefers natural high-quality English voice', () => {
  const voices = [
    { name: 'espeak en', lang: 'en-GB' },
    { name: 'Samantha', lang: 'en-US' },
    { name: 'Thomas', lang: 'fr-FR' },
  ] as SpeechSynthesisVoice[];
  assert.equal(selectSmoothEnglishVoice(voices)?.name, 'Samantha');
  assert.equal(selectSmoothEnglishVoice([]), null);
});
