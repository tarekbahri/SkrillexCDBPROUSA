import type { AppMode } from '../types/stage';
import type { DualScreenRole } from '../sync/DualScreenPeer';

export interface FullscreenCapableElement {
  requestFullscreen?: () => Promise<void> | void;
  webkitRequestFullscreen?: () => Promise<void> | void;
}

export interface FullscreenCapableDocument {
  fullscreenElement?: Element | null;
  webkitFullscreenElement?: Element | null;
  documentElement?: FullscreenCapableElement | null;
  exitFullscreen?: () => Promise<void> | void;
  webkitExitFullscreen?: () => Promise<void> | void;
}

export interface OrientationLockableScreen {
  orientation?: {
    lock?: (orientation: string) => Promise<void> | void;
    unlock?: () => void;
  } | null;
}

export interface LiveScreenAttemptResult {
  fullscreenAttempted: boolean;
  orientationAttempted: boolean;
}

function swallowPromiseRejection(maybePromise: unknown): void {
  if (
    maybePromise &&
    typeof (maybePromise as Promise<unknown>).catch === 'function'
  ) {
    void (maybePromise as Promise<unknown>).catch(() => {});
  }
}

/**
 * Safely requests fullscreen on documentElement and locks orientation to landscape
 * inside try/catch blocks so unsupported platforms (such as iOS Safari) fail gracefully.
 */
export function enterLiveScreenMode(
  doc: FullscreenCapableDocument | undefined = typeof document !== 'undefined'
    ? (document as FullscreenCapableDocument)
    : undefined,
  winScreen: OrientationLockableScreen | undefined = typeof screen !== 'undefined'
    ? (screen as unknown as OrientationLockableScreen)
    : undefined
): LiveScreenAttemptResult {
  let fullscreenAttempted = false;
  let orientationAttempted = false;

  try {
    const alreadyFs = Boolean(
      doc?.fullscreenElement || doc?.webkitFullscreenElement
    );
    const root = doc?.documentElement;
    if (!alreadyFs && root) {
      if (typeof root.requestFullscreen === 'function') {
        fullscreenAttempted = true;
        swallowPromiseRejection(root.requestFullscreen());
      } else if (typeof root.webkitRequestFullscreen === 'function') {
        fullscreenAttempted = true;
        swallowPromiseRejection(root.webkitRequestFullscreen());
      }
    }
  } catch {
    // Graceful fallback: layout still fills 100vw x 100dvh
  }

  try {
    const orientation = winScreen?.orientation;
    if (orientation && typeof orientation.lock === 'function') {
      orientationAttempted = true;
      swallowPromiseRejection(orientation.lock('landscape'));
    }
  } catch {
    // Graceful fallback on iOS Safari and browsers that restrict orientation.lock
  }

  return { fullscreenAttempted, orientationAttempted };
}

/**
 * Safely unlocks screen orientation and exits fullscreen when leaving Live Mode.
 */
export function exitLiveScreenMode(
  doc: FullscreenCapableDocument | undefined = typeof document !== 'undefined'
    ? (document as FullscreenCapableDocument)
    : undefined,
  winScreen: OrientationLockableScreen | undefined = typeof screen !== 'undefined'
    ? (screen as unknown as OrientationLockableScreen)
    : undefined
): void {
  try {
    const orientation = winScreen?.orientation;
    if (orientation && typeof orientation.unlock === 'function') {
      orientation.unlock();
    }
  } catch {
    // Ignore unsupported orientation unlock
  }

  try {
    const currentlyFs = Boolean(
      doc?.fullscreenElement || doc?.webkitFullscreenElement
    );
    if (currentlyFs && doc) {
      if (typeof doc.exitFullscreen === 'function') {
        swallowPromiseRejection(doc.exitFullscreen());
      } else if (typeof doc.webkitExitFullscreen === 'function') {
        swallowPromiseRejection(doc.webkitExitFullscreen());
      }
    }
  } catch {
    // Ignore exitFullscreen errors
  }
}

export function shouldShowStandaloneLiveMode(params: {
  mode: AppMode;
  dualRole: DualScreenRole;
  isControllerLinked: boolean;
}): boolean {
  return params.dualRole !== 'display' && (params.mode === 'console' || params.isControllerLinked);
}
