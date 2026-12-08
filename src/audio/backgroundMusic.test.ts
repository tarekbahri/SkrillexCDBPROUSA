import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKGROUND_MUSIC_SRC,
  BACKGROUND_MUSIC_VOLUME,
  clampBackgroundVolume,
  classifyPlayError,
  isAudioEffectivelyMuted,
  loadBgmMutedPreference,
  resolveBackgroundMusicUiState,
  saveBgmMutedPreference,
  shouldAttemptInitialAutoplay,
  shouldAutoStartBackgroundMusic,
  shouldShowLandingMusic,
} from './backgroundMusic';

test('background music constants point directly to /song/milytary.mp3 at 0.4 volume', () => {
  assert.equal(BACKGROUND_MUSIC_SRC, '/song/milytary.mp3');
  assert.equal(BACKGROUND_MUSIC_VOLUME, 0.4);
});

test('shouldShowLandingMusic is true only on unauthenticated ready landing page', () => {
  assert.equal(shouldShowLandingMusic({ loading: false, hasSession: false }), true);
  assert.equal(shouldShowLandingMusic({ loading: true, hasSession: false }), false);
  assert.equal(shouldShowLandingMusic({ loading: false, hasSession: true }), false);
  assert.equal(shouldShowLandingMusic({ loading: true, hasSession: true }), false);
});

test('classifyPlayError categorizes browser DOMException error names', () => {
  assert.equal(classifyPlayError({ name: 'NotAllowedError' }), 'blocked');
  assert.equal(classifyPlayError({ name: 'NotSupportedError' }), 'unsupported');
  assert.equal(classifyPlayError({ name: 'AbortError' }), 'aborted');
  assert.equal(classifyPlayError(new Error('network')), 'other');
  assert.equal(classifyPlayError(null), 'other');
});

test('shouldAttemptInitialAutoplay blocks redundant, muted, active, or blocked attempts', () => {
  assert.equal(
    shouldAttemptInitialAutoplay({
      isMuted: false,
      isPlaying: false,
      autoplayBlocked: false,
      inFlight: false,
    }),
    true
  );
  assert.equal(
    shouldAttemptInitialAutoplay({
      isMuted: true,
      isPlaying: false,
      autoplayBlocked: false,
      inFlight: false,
    }),
    false
  );
  assert.equal(
    shouldAttemptInitialAutoplay({
      isMuted: false,
      isPlaying: true,
      autoplayBlocked: false,
      inFlight: false,
    }),
    false
  );
  assert.equal(
    shouldAttemptInitialAutoplay({
      isMuted: false,
      isPlaying: false,
      autoplayBlocked: true,
      inFlight: false,
    }),
    false
  );
  assert.equal(
    shouldAttemptInitialAutoplay({
      isMuted: false,
      isPlaying: false,
      autoplayBlocked: false,
      inFlight: true,
    }),
    false
  );
});

test('isAudioEffectivelyMuted handles muted flag and zero volume', () => {
  assert.equal(isAudioEffectivelyMuted({ muted: true, volume: 0.4 }), true);
  assert.equal(isAudioEffectivelyMuted({ muted: false, volume: 0 }), true);
  assert.equal(isAudioEffectivelyMuted({ muted: false, volume: 0.4 }), false);
});

test('shouldAutoStartBackgroundMusic respects mute, playing, and toggle button clicks', () => {
  assert.equal(
    shouldAutoStartBackgroundMusic({
      isMuted: false,
      isPlaying: false,
      isTargetInsideToggle: false,
    }),
    true
  );
  assert.equal(
    shouldAutoStartBackgroundMusic({
      isMuted: true,
      isPlaying: false,
      isTargetInsideToggle: false,
    }),
    false
  );
  assert.equal(
    shouldAutoStartBackgroundMusic({
      isMuted: false,
      isPlaying: true,
      isTargetInsideToggle: false,
    }),
    false
  );
  assert.equal(
    shouldAutoStartBackgroundMusic({
      isMuted: false,
      isPlaying: false,
      isTargetInsideToggle: true,
    }),
    false
  );
});

test('resolveBackgroundMusicUiState returns muted > playing > idle priority', () => {
  assert.equal(resolveBackgroundMusicUiState({ isMuted: true, isPlaying: true }), 'muted');
  assert.equal(resolveBackgroundMusicUiState({ isMuted: true, isPlaying: false }), 'muted');
  assert.equal(resolveBackgroundMusicUiState({ isMuted: false, isPlaying: true }), 'playing');
  assert.equal(resolveBackgroundMusicUiState({ isMuted: false, isPlaying: false }), 'idle');
});

test('clampBackgroundVolume guards invalid values and bounds 0..1', () => {
  assert.equal(clampBackgroundVolume(0.4), 0.4);
  assert.equal(clampBackgroundVolume(-0.2), 0);
  assert.equal(clampBackgroundVolume(2.5), 1);
  assert.equal(clampBackgroundVolume(Number.NaN), 0.4);
});

test('mute preference saves and loads safely with mock storage', () => {
  const map = new Map<string, string>();
  const store = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };

  assert.equal(loadBgmMutedPreference(store), false);
  saveBgmMutedPreference(true, store);
  assert.equal(loadBgmMutedPreference(store), true);
  saveBgmMutedPreference(false, store);
  assert.equal(loadBgmMutedPreference(store), false);
});
