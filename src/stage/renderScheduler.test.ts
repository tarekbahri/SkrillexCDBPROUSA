import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectDevicePerformanceProfile,
  shouldKeepLoopAwake,
  type RenderDemandState,
} from './renderScheduler.ts';

function baseDemand(overrides: Partial<RenderDemandState> = {}): RenderDemandState {
  return {
    activeOutput: false,
    cinemaOrbit: false,
    cameraGoalActive: false,
    isOrbiting: false,
    activePointerCount: 0,
    hasActiveFx: false,
    dropPunchTimer: 0,
    audioPlaying: false,
    ledVideoPlaying: false,
    nowMs: 2000,
    awakeUntilMs: 1000,
    ...overrides,
  };
}

test('detectDevicePerformanceProfile classifies Huawei Y9 2019 (Mali-G51) as low_mobile', () => {
  const profile = detectDevicePerformanceProfile({
    userAgent: 'Mozilla/5.0 (Linux; Android 9; JKM-LX1) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
    maxTouchPoints: 5,
    minViewportDim: 360,
    devicePixelRatio: 3,
    hardwareConcurrency: 8,
    deviceMemory: 4,
    glRenderer: 'ARM -- Mali-G51',
    hwMaxAnisotropy: 16,
    isSoftwareGl: false,
  });

  assert.equal(profile.tier, 'low_mobile');
  assert.equal(profile.isMobile, true);
  assert.equal(profile.pixelRatio, 1);
  assert.equal(profile.enableComposer, false);
  assert.equal(profile.enableRoomEnv, false);
  assert.equal(profile.reducedPointLights, true);
  assert.equal(profile.maxAnisotropy, 1);
});

test('detectDevicePerformanceProfile caps iPhone fullscreen mobile DPR and half-res bloom', () => {
  const profile = detectDevicePerformanceProfile({
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
    maxTouchPoints: 5,
    minViewportDim: 390,
    devicePixelRatio: 3,
    hardwareConcurrency: 6,
    glRenderer: 'Apple GPU',
    hwMaxAnisotropy: 16,
    isSoftwareGl: false,
  });

  assert.equal(profile.tier, 'mobile');
  assert.equal(profile.isMobile, true);
  assert.equal(profile.pixelRatio, 1.15);
  assert.equal(profile.enableComposer, true);
  assert.equal(profile.bloomResolutionScale, 0.5);
  assert.equal(profile.enableRoomEnv, true);
  assert.equal(profile.maxAnisotropy, 1);
});

test('detectDevicePerformanceProfile preserves desktop quality and handles software WebGL', () => {
  const desktop = detectDevicePerformanceProfile({
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/124.0.0.0 Safari/537.36',
    maxTouchPoints: 0,
    minViewportDim: 900,
    devicePixelRatio: 2,
    hardwareConcurrency: 12,
    deviceMemory: 16,
    glRenderer: 'ANGLE (NVIDIA RTX 4070)',
    hwMaxAnisotropy: 16,
    isSoftwareGl: false,
  });
  assert.equal(desktop.tier, 'desktop');
  assert.equal(desktop.pixelRatio, 1.5);
  assert.equal(desktop.bloomResolutionScale, 1);
  assert.equal(desktop.maxAnisotropy, 4);

  const software = detectDevicePerformanceProfile({
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/124.0.0.0',
    maxTouchPoints: 0,
    minViewportDim: 900,
    devicePixelRatio: 2,
    hardwareConcurrency: 4,
    glRenderer: 'Google SwiftShader',
    hwMaxAnisotropy: 1,
    isSoftwareGl: true,
  });
  assert.equal(software.tier, 'software');
  assert.equal(software.pixelRatio, 1);
  assert.equal(software.enableComposer, false);
  assert.equal(software.enableRoomEnv, true);
});

test('shouldKeepLoopAwake sleeps when static in Builder/Blackout and wakes on activity', () => {
  assert.equal(shouldKeepLoopAwake(baseDemand()), false);
  assert.equal(shouldKeepLoopAwake(baseDemand({ activeOutput: true })), true);
  assert.equal(shouldKeepLoopAwake(baseDemand({ cinemaOrbit: true })), true);
  assert.equal(shouldKeepLoopAwake(baseDemand({ cameraGoalActive: true })), true);
  assert.equal(shouldKeepLoopAwake(baseDemand({ isOrbiting: true })), true);
  assert.equal(shouldKeepLoopAwake(baseDemand({ activePointerCount: 1 })), true);
  assert.equal(shouldKeepLoopAwake(baseDemand({ hasActiveFx: true })), true);
  assert.equal(shouldKeepLoopAwake(baseDemand({ audioPlaying: true })), true);
  assert.equal(shouldKeepLoopAwake(baseDemand({ ledVideoPlaying: true })), true);
  assert.equal(shouldKeepLoopAwake(baseDemand({ nowMs: 1000, awakeUntilMs: 1500 })), true);
});
