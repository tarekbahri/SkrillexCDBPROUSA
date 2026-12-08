export type CinemaWaypointPreset =
  | 'wide_arena'
  | 'dive_stage'
  | 'high_overhead'
  | 'crowd_rail'
  | 'side_flyby';

export interface CinemaWaypointMeta {
  id: CinemaWaypointPreset;
  label: string;
  shortLabel: string;
  description: string;
}

export const CINEMA_WAYPOINT_PRESETS: CinemaWaypointMeta[] = [
  {
    id: 'wide_arena',
    label: '1. Wide Arena',
    shortLabel: 'Wide Arena',
    description: 'Full festival floor & wide stage panorama',
  },
  {
    id: 'dive_stage',
    label: '2. Dive Straight to Stage/DJ',
    shortLabel: 'Dive to Stage/DJ',
    description: 'Zoom straight down the center into the DJ booth & laser beams',
  },
  {
    id: 'high_overhead',
    label: '3. Sweep High Overhead',
    shortLabel: 'High Overhead',
    description: 'Soar above the top trusses looking down over the arena',
  },
  {
    id: 'crowd_rail',
    label: '4. Crowd Rail Low-Angle',
    shortLabel: 'Crowd Rail',
    description: 'Dramatic low-angle hero view from the front barricade',
  },
  {
    id: 'side_flyby',
    label: '5. Side Truss Flyby',
    shortLabel: 'Side Flyby',
    description: 'Sweeping side-wing pass across PA arrays & truss towers',
  },
];

export const CINEMA_MIN_KEYFRAMES = 2;
export const CINEMA_MAX_KEYFRAMES = 4;
export const CINEMA_MIN_DURATION_SEC = 2;
export const CINEMA_MAX_DURATION_SEC = 8;
export const CINEMA_MIN_SPEED = 0.5;
export const CINEMA_MAX_SPEED = 2.0;

export interface CinemaKeyframe {
  id: string;
  preset: CinemaWaypointPreset;
  durationSec: number;
  transitionSpeed: number;
}

export interface CinemaPathConfig {
  keyframes: CinemaKeyframe[];
  loopOrbit360: boolean;
}

export interface StageCameraAnchors {
  stageCenter: [number, number, number];
  djFocus: [number, number, number];
}

export interface CinemaPoseResult {
  pos: [number, number, number];
  look: [number, number, number];
  followLambda: number;
  activeStepIndex: number;
}

const VALID_PRESET_SET = new Set<CinemaWaypointPreset>([
  'wide_arena',
  'dive_stage',
  'high_overhead',
  'crowd_rail',
  'side_flyby',
]);

export function clampCinemaDuration(sec: number): number {
  if (!Number.isFinite(sec)) return 4;
  return Math.max(CINEMA_MIN_DURATION_SEC, Math.min(CINEMA_MAX_DURATION_SEC, Math.round(sec * 2) / 2));
}

export function clampCinemaSpeed(speed: number): number {
  if (!Number.isFinite(speed)) return 1.0;
  return Math.max(CINEMA_MIN_SPEED, Math.min(CINEMA_MAX_SPEED, Math.round(speed * 10) / 10));
}

export function createDefaultCinemaPath(): CinemaPathConfig {
  return {
    keyframes: [
      { id: 'kf-1', preset: 'wide_arena', durationSec: 4, transitionSpeed: 1.0 },
      { id: 'kf-2', preset: 'dive_stage', durationSec: 4, transitionSpeed: 1.2 },
      { id: 'kf-3', preset: 'high_overhead', durationSec: 4, transitionSpeed: 1.0 },
      { id: 'kf-4', preset: 'side_flyby', durationSec: 5, transitionSpeed: 1.0 },
    ],
    loopOrbit360: true,
  };
}

export function normalizeCinemaPath(raw?: Partial<CinemaPathConfig> | null): CinemaPathConfig {
  const def = createDefaultCinemaPath();
  if (!raw || !Array.isArray(raw.keyframes) || raw.keyframes.length === 0) {
    return def;
  }

  const cleaned: CinemaKeyframe[] = [];
  for (let i = 0; i < raw.keyframes.length && cleaned.length < CINEMA_MAX_KEYFRAMES; i++) {
    const k = raw.keyframes[i];
    if (!k) continue;
    const preset: CinemaWaypointPreset = VALID_PRESET_SET.has(k.preset)
      ? k.preset
      : def.keyframes[cleaned.length % def.keyframes.length].preset;
    cleaned.push({
      id: typeof k.id === 'string' && k.id.trim() ? k.id : `kf-${i + 1}`,
      preset,
      durationSec: clampCinemaDuration(k.durationSec),
      transitionSpeed: clampCinemaSpeed(k.transitionSpeed),
    });
  }

  while (cleaned.length < CINEMA_MIN_KEYFRAMES) {
    const fallback = def.keyframes[cleaned.length];
    cleaned.push({ ...fallback, id: `kf-${cleaned.length + 1}` });
  }

  return {
    keyframes: cleaned,
    loopOrbit360: raw.loopOrbit360 !== false,
  };
}

export function addCinemaKeyframe(path: CinemaPathConfig): CinemaPathConfig {
  const norm = normalizeCinemaPath(path);
  if (norm.keyframes.length >= CINEMA_MAX_KEYFRAMES) return norm;
  const fallbackPresets: CinemaWaypointPreset[] = [
    'wide_arena',
    'dive_stage',
    'high_overhead',
    'crowd_rail',
    'side_flyby',
  ];
  const nextPreset =
    fallbackPresets.find((p) => !norm.keyframes.some((k) => k.preset === p)) ?? 'crowd_rail';
  const nextId = `kf-${Date.now().toString(36).slice(-4)}-${norm.keyframes.length + 1}`;
  return {
    ...norm,
    keyframes: [
      ...norm.keyframes,
      { id: nextId, preset: nextPreset, durationSec: 4, transitionSpeed: 1.0 },
    ],
  };
}

export function removeCinemaKeyframe(path: CinemaPathConfig, id: string): CinemaPathConfig {
  const norm = normalizeCinemaPath(path);
  if (norm.keyframes.length <= CINEMA_MIN_KEYFRAMES) return norm;
  const filtered = norm.keyframes.filter((k) => k.id !== id);
  if (filtered.length < CINEMA_MIN_KEYFRAMES) return norm;
  return { ...norm, keyframes: filtered };
}

export function updateCinemaKeyframe(
  path: CinemaPathConfig,
  id: string,
  patch: Partial<Omit<CinemaKeyframe, 'id'>>
): CinemaPathConfig {
  const norm = normalizeCinemaPath(path);
  return {
    ...norm,
    keyframes: norm.keyframes.map((k) => {
      if (k.id !== id) return k;
      return {
        ...k,
        preset: patch.preset && VALID_PRESET_SET.has(patch.preset) ? patch.preset : k.preset,
        durationSec:
          patch.durationSec !== undefined ? clampCinemaDuration(patch.durationSec) : k.durationSec,
        transitionSpeed:
          patch.transitionSpeed !== undefined
            ? clampCinemaSpeed(patch.transitionSpeed)
            : k.transitionSpeed,
      };
    }),
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function getWaypointPose(
  preset: CinemaWaypointPreset,
  anchors: StageCameraAnchors,
  phaseSec: number,
  outPos: [number, number, number] = [0, 0, 0],
  outLook: [number, number, number] = [0, 0, 0]
): { pos: [number, number, number]; look: [number, number, number] } {
  const [sx, sy, sz] = anchors.stageCenter;
  const [dx, dy, dz] = anchors.djFocus;
  const sway = Math.sin(phaseSec * 0.45);

  switch (preset) {
    case 'wide_arena':
      outPos[0] = sx + sway * 4.5;
      outPos[1] = 8.4 + Math.sin(phaseSec * 0.35) * 0.7;
      outPos[2] = sz + 18.5;
      outLook[0] = sx;
      outLook[1] = sy + 0.4;
      outLook[2] = sz;
      break;

    case 'dive_stage':
      outPos[0] = dx + sway * 1.4;
      outPos[1] = Math.max(2.6, dy + 0.9);
      outPos[2] = dz + 5.8;
      outLook[0] = dx;
      outLook[1] = dy + 0.2;
      outLook[2] = dz - 1.5;
      break;

    case 'high_overhead':
      outPos[0] = sx + Math.sin(phaseSec * 0.38) * 6.5;
      outPos[1] = 16.5;
      outPos[2] = sz + 9.5;
      outLook[0] = sx;
      outLook[1] = sy - 0.5;
      outLook[2] = sz + 1.0;
      break;

    case 'crowd_rail':
      outPos[0] = sx + sway * 3.8;
      outPos[1] = 1.65;
      outPos[2] = sz + 8.6;
      outLook[0] = dx;
      outLook[1] = Math.max(3.6, dy + 1.4);
      outLook[2] = dz - 1.5;
      break;

    case 'side_flyby':
      outPos[0] = sx + 14.5;
      outPos[1] = 5.4 + Math.sin(phaseSec * 0.4) * 1.1;
      outPos[2] = sz + 6.5 - sway * 3.5;
      outLook[0] = sx;
      outLook[1] = sy + 0.5;
      outLook[2] = sz;
      break;
  }

  return { pos: outPos, look: outLook };
}

const _poseA_pos: [number, number, number] = [0, 0, 0];
const _poseA_look: [number, number, number] = [0, 0, 0];
const _poseB_pos: [number, number, number] = [0, 0, 0];
const _poseB_look: [number, number, number] = [0, 0, 0];

export function evaluateCinemaPathPose(
  rawPath: CinemaPathConfig | undefined | null,
  elapsedSec: number,
  anchors: StageCameraAnchors,
  out?: CinemaPoseResult
): CinemaPoseResult {
  const result: CinemaPoseResult = out ?? {
    pos: [0, 0, 0],
    look: [0, 0, 0],
    followLambda: 3.0,
    activeStepIndex: 0,
  };

  const path = normalizeCinemaPath(rawPath);
  const kfs = path.keyframes;
  const orbitDuration = path.loopOrbit360 ? 8.0 : 0.0;

  let totalDuration = orbitDuration;
  for (let i = 0; i < kfs.length; i++) {
    totalDuration += kfs[i].durationSec;
  }
  if (totalDuration <= 0.001) totalDuration = 8.0;

  const tLoop = ((elapsedSec % totalDuration) + totalDuration) % totalDuration;

  let accum = 0;
  let stepIndex = 0;
  let inOrbitSegment = false;
  let localT = 0;
  let activeSpeed = 1.0;

  for (let i = 0; i < kfs.length; i++) {
    const dur = kfs[i].durationSec;
    if (tLoop < accum + dur) {
      stepIndex = i;
      localT = (tLoop - accum) / dur;
      activeSpeed = kfs[i].transitionSpeed;
      break;
    }
    accum += dur;
    if (i === kfs.length - 1) {
      inOrbitSegment = path.loopOrbit360;
      stepIndex = kfs.length - 1;
      localT = orbitDuration > 0 ? (tLoop - accum) / orbitDuration : 1;
      activeSpeed = kfs[i].transitionSpeed;
    }
  }

  if (inOrbitSegment) {
    // Seamless 360° orbit leg starting from last keyframe angle & returning toward first keyframe
    const lastKf = kfs[kfs.length - 1];
    const firstKf = kfs[0];
    getWaypointPose(lastKf.preset, anchors, elapsedSec, _poseA_pos, _poseA_look);
    getWaypointPose(firstKf.preset, anchors, elapsedSec, _poseB_pos, _poseB_look);

    const [sx, sy, sz] = anchors.stageCenter;
    const dx0 = _poseA_pos[0] - sx;
    const dz0 = _poseA_pos[2] - sz;
    const startAngle = Math.atan2(dx0, dz0);
    const startRadius = Math.max(9.5, Math.hypot(dx0, dz0));

    const dx1 = _poseB_pos[0] - sx;
    const dz1 = _poseB_pos[2] - sz;
    const endRadius = Math.max(10.5, Math.hypot(dx1, dz1));

    const easeT = smoothstep01(localT);
    const orbitAngle = startAngle + localT * Math.PI * 2;
    const radius = lerp(startRadius, endRadius, easeT);
    const orbitY = lerp(_poseA_pos[1], _poseB_pos[1], easeT) + Math.sin(localT * Math.PI) * 2.2;

    result.pos[0] = sx + Math.sin(orbitAngle) * radius;
    result.pos[1] = orbitY;
    result.pos[2] = sz + Math.cos(orbitAngle) * radius;

    result.look[0] = lerp(_poseA_look[0], _poseB_look[0], easeT);
    result.look[1] = lerp(_poseA_look[1], sy + 0.3, Math.sin(localT * Math.PI));
    result.look[2] = lerp(_poseA_look[2], _poseB_look[2], easeT);
    result.followLambda = 2.4 + activeSpeed * 1.4;
    result.activeStepIndex = kfs.length - 1;
    return result;
  }

  const currKf = kfs[stepIndex];
  const nextKf =
    stepIndex < kfs.length - 1
      ? kfs[stepIndex + 1]
      : path.loopOrbit360
      ? currKf
      : kfs[0];

  getWaypointPose(currKf.preset, anchors, elapsedSec, _poseA_pos, _poseA_look);
  getWaypointPose(nextKf.preset, anchors, elapsedSec, _poseB_pos, _poseB_look);

  // Transition curve shaped by step transitionSpeed (higher speed = brisker move into next keyframe + hold)
  const scaledProgress = Math.min(1, localT * (0.65 + activeSpeed * 0.5));
  const blend = smoothstep01(scaledProgress);

  result.pos[0] = lerp(_poseA_pos[0], _poseB_pos[0], blend);
  result.pos[1] = lerp(_poseA_pos[1], _poseB_pos[1], blend);
  result.pos[2] = lerp(_poseA_pos[2], _poseB_pos[2], blend);

  result.look[0] = lerp(_poseA_look[0], _poseB_look[0], blend);
  result.look[1] = lerp(_poseA_look[1], _poseB_look[1], blend);
  result.look[2] = lerp(_poseA_look[2], _poseB_look[2], blend);
  result.followLambda = 1.8 + activeSpeed * 1.9;
  result.activeStepIndex = stepIndex;
  return result;
}
