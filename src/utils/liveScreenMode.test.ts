import test from 'node:test';
import assert from 'node:assert/strict';
import {
  enterLiveScreenMode,
  exitLiveScreenMode,
  shouldShowStandaloneLiveMode,
  type FullscreenCapableDocument,
  type OrientationLockableScreen,
} from './liveScreenMode';

test('enterLiveScreenMode invokes requestFullscreen and orientation.lock safely', () => {
  let fsCalled = 0;
  let lockedOrientation = '';

  const doc: FullscreenCapableDocument = {
    fullscreenElement: null,
    documentElement: {
      requestFullscreen: () => {
        fsCalled += 1;
        return Promise.resolve();
      },
    },
  };
  const scr: OrientationLockableScreen = {
    orientation: {
      lock: (orientation: string) => {
        lockedOrientation = orientation;
        return Promise.resolve();
      },
    },
  };

  const result = enterLiveScreenMode(doc, scr);
  assert.deepEqual(result, {
    fullscreenAttempted: true,
    orientationAttempted: true,
  });
  assert.equal(fsCalled, 1);
  assert.equal(lockedOrientation, 'landscape');
});

test('enterLiveScreenMode swallows synchronous throws and async rejections (iOS Safari fallback)', async () => {
  const doc: FullscreenCapableDocument = {
    fullscreenElement: null,
    documentElement: {
      requestFullscreen: () => Promise.reject(new Error('NotAllowedError')),
    },
  };
  const scr: OrientationLockableScreen = {
    orientation: {
      lock: () => {
        throw new Error('orientation.lock is not supported on iOS Safari');
      },
    },
  };

  const result = enterLiveScreenMode(doc, scr);
  assert.equal(result.fullscreenAttempted, true);
  assert.equal(result.orientationAttempted, true);

  // Also handles async rejection in orientation.lock without unhandled rejection
  const scrAsyncReject: OrientationLockableScreen = {
    orientation: {
      lock: () => Promise.reject(new Error('NotSupportedError')),
    },
  };
  const result2 = enterLiveScreenMode({ fullscreenElement: {} as Element }, scrAsyncReject);
  assert.equal(result2.fullscreenAttempted, false);
  assert.equal(result2.orientationAttempted, true);

  await new Promise((r) => setTimeout(r, 10));
});

test('exitLiveScreenMode unlocks orientation and exits active fullscreen safely', () => {
  let unlocked = false;
  let exited = false;

  const doc: FullscreenCapableDocument = {
    fullscreenElement: {} as Element,
    exitFullscreen: () => {
      exited = true;
      return Promise.resolve();
    },
  };
  const scr: OrientationLockableScreen = {
    orientation: {
      unlock: () => {
        unlocked = true;
      },
    },
  };

  exitLiveScreenMode(doc, scr);
  assert.equal(unlocked, true);
  assert.equal(exited, true);
});

test('shouldShowStandaloneLiveMode distinguishes console/controller from display/builder', () => {
  assert.equal(
    shouldShowStandaloneLiveMode({ mode: 'console', dualRole: 'none', isControllerLinked: false }),
    true
  );
  assert.equal(
    shouldShowStandaloneLiveMode({ mode: 'builder', dualRole: 'controller', isControllerLinked: true }),
    true
  );
  assert.equal(
    shouldShowStandaloneLiveMode({ mode: 'console', dualRole: 'display', isControllerLinked: false }),
    false
  );
  assert.equal(
    shouldShowStandaloneLiveMode({ mode: 'builder', dualRole: 'none', isControllerLinked: false }),
    false
  );
});
