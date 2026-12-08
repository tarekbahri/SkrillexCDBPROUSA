export type DevicePerformanceTier = 'software' | 'low_mobile' | 'mobile' | 'desktop';

export interface DeviceProbeInput {
  userAgent: string;
  maxTouchPoints: number;
  minViewportDim: number;
  devicePixelRatio: number;
  hardwareConcurrency: number;
  deviceMemory?: number;
  glRenderer: string;
  hwMaxAnisotropy: number;
  isSoftwareGl: boolean;
}

export interface DevicePerformanceProfile {
  tier: DevicePerformanceTier;
  isSoftwareGl: boolean;
  isMobile: boolean;
  pixelRatio: number;
  enableComposer: boolean;
  bloomResolutionScale: number;
  enableRoomEnv: boolean;
  reducedPointLights: boolean;
  maxAnisotropy: number;
  idleSleepDelayMs: number;
}

export interface RenderDemandState {
  activeOutput: boolean;
  cinemaOrbit: boolean;
  cameraGoalActive: boolean;
  isOrbiting: boolean;
  activePointerCount: number;
  hasActiveFx: boolean;
  dropPunchTimer: number;
  audioPlaying: boolean;
  ledVideoPlaying: boolean;
  nowMs: number;
  awakeUntilMs: number;
}

const MOBILE_UA_RE = /Android|iPhone|iPad|iPod|Mobile/i;
const ANDROID_UA_RE = /Android/i;
const LOW_END_MOBILE_GPU_RE =
  /Mali-G51|Mali-G52|Mali-G31|Mali-T\d+|Adreno\s*\(TM\)\s*[345]\d\d|PowerVR/i;

export function detectDevicePerformanceProfile(
  input: DeviceProbeInput
): DevicePerformanceProfile {
  if (input.isSoftwareGl) {
    return {
      tier: 'software',
      isSoftwareGl: true,
      isMobile: false,
      pixelRatio: 1,
      enableComposer: false,
      bloomResolutionScale: 0.5,
      enableRoomEnv: true,
      reducedPointLights: false,
      maxAnisotropy: 1,
      idleSleepDelayMs: 450,
    };
  }

  const isMobile =
    MOBILE_UA_RE.test(input.userAgent) ||
    (input.maxTouchPoints > 1 && input.minViewportDim <= 1024);

  const isLowGpu = LOW_END_MOBILE_GPU_RE.test(input.glRenderer);
  const isAndroid = ANDROID_UA_RE.test(input.userAgent);
  const lowMemory =
    typeof input.deviceMemory === 'number' &&
    input.deviceMemory > 0 &&
    input.deviceMemory <= 4;
  const lowCores =
    input.hardwareConcurrency > 0 && input.hardwareConcurrency <= 4;

  if (isMobile && (isLowGpu || (isAndroid && (lowMemory || lowCores)))) {
    return {
      tier: 'low_mobile',
      isSoftwareGl: false,
      isMobile: true,
      pixelRatio: 1,
      enableComposer: false,
      bloomResolutionScale: 0.5,
      enableRoomEnv: false,
      reducedPointLights: true,
      maxAnisotropy: 1,
      idleSleepDelayMs: 450,
    };
  }

  const safeDpr = Math.max(1, Number.isFinite(input.devicePixelRatio) ? input.devicePixelRatio : 1);

  if (isMobile) {
    return {
      tier: 'mobile',
      isSoftwareGl: false,
      isMobile: true,
      pixelRatio: Math.min(safeDpr, 1.15),
      enableComposer: true,
      bloomResolutionScale: 0.5,
      enableRoomEnv: true,
      reducedPointLights: false,
      maxAnisotropy: 1,
      idleSleepDelayMs: 550,
    };
  }

  return {
    tier: 'desktop',
    isSoftwareGl: false,
    isMobile: false,
    pixelRatio: Math.min(safeDpr, 1.5),
    enableComposer: true,
    bloomResolutionScale: 1,
    enableRoomEnv: true,
    reducedPointLights: false,
    maxAnisotropy: Math.min(4, Math.max(1, input.hwMaxAnisotropy || 1)),
    idleSleepDelayMs: 700,
  };
}

export function shouldKeepLoopAwake(state: RenderDemandState): boolean {
  return (
    state.activeOutput ||
    state.cinemaOrbit ||
    state.cameraGoalActive ||
    state.isOrbiting ||
    state.activePointerCount > 0 ||
    state.hasActiveFx ||
    state.dropPunchTimer > 0 ||
    state.audioPlaying ||
    state.ledVideoPlaying ||
    state.nowMs < state.awakeUntilMs
  );
}
