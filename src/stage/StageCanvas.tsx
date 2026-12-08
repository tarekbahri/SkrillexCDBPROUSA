import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  GRAPHICS_QUALITY_PRESETS,
  classifyBlockLayer,
  type GraphicsQualityTier,
  type LayerFlags,
} from '../utils/builderProTools';
import { getCustomLogoAsset } from './customAssets';
import {
  CAMERA_PRESETS,
  COLOR_PALETTES,
  GRID_HALF_EXTENT,
  LASER_COLOR_BANKS,
  LED_COLOR_BANKS,
  LIGHT_COLOR_BANKS,
  getArenaSkyMood,
  getPitchFlipAngles,
  isAnyLedWallType,
  isBarrierBlockType,
  isBonusProModel,
  isCalibratableType,
  isControlSystemType,
  isExpandedLightingFxType,
  isExpandedStageDeckType,
  isFireworkMortarType,
  isHybridStrobeType,
  isKineticSystemType,
  isPixelBarType,
  isProLaserType,
  isRiggingHardwareType,
  isStageScenicType,
  isTrussType,
  type AppMode,
  type ArenaFloorId,
  type ArenaSkyMoodId,
  type AudioMetrics,
  type BlockType,
  type CameraPresetId,
  type ConsoleState,
  type DmxGroupId,
  type LedWallConfig,
  type PitchFlipMode,
  type StageBlockConfig,
  type TrussConfig,
  type VoxelBlock,
} from '../types/stage';
import { resolveEffectiveCalibration } from './calibration';
import { buildStageEnvironment } from './stageEnvironment';
import { createGlowSpriteTexture } from './stageTextures';
import { getBarrierLocalPorts } from './crowdBuilders';
import {
  computeSolidWorldBox,
  createForwardDirectionArrow,
  createGhostPreviewGroup,
  createVoxelBlockInstance,
  remapLedWallGroupUvs,
  type VoxelBlockInstance,
} from './fixtureBuilders';
import {
  evaluateCinemaPathPose,
  type CinemaPoseResult,
  type StageCameraAnchors,
} from './cinemaPath';
import { getTrussLocalPorts } from './trussBuilders';
import { createInstancedStageBatcher } from './instancedStageBatcher';
import { createArenaFxSystems, type MortarAnchor } from './arenaFxSystems';
import {
  beginLaserOcclusionFrame,
  buildSolidColliderObb,
  createLaserBounceBeamPool,
  createLaserHitSpotPool,
  endLaserOcclusionFrame,
  isLaserOccludingBlockType,
  type SolidColliderObb,
} from './laserOcclusion';
import {
  computeSpatialAudioParams,
  createProAtmosphereFx,
  evaluateKineticWaveOffset,
  selectNextAutoCamPreset,
} from './proAtmosphereFx';
import { updateSharedHardwareLeds } from './sharedMaterials';
import type { AudioEngine } from '../audio/AudioEngine';
import type { LedMediaManager } from './LedMediaManager';
import { isExpandedMoverFixture } from './lightingFxExpansion';
import {
  HAZE_SCATTER_FACTOR,
  evaluateDoubleTap,
  type DoubleTapTrackerState,
} from './fxSetupHelpers';
import {
  detectDevicePerformanceProfile,
  shouldKeepLoopAwake,
} from './renderScheduler';

interface StageCanvasProps {
  mode: AppMode;
  blocks: VoxelBlock[];
  selectedBlockType: BlockType;
  stageConfig: StageBlockConfig;
  ledConfig: LedWallConfig;
  trussConfig: TrussConfig;
  workLightEnabled: boolean;
  smartSnapEnabled: boolean;
  buildRotY: number;
  buildPitchFlip: PitchFlipMode;
  eraserMode: boolean;
  selectMode: boolean;
  selectedBlockIds: string[];
  selectedFxBlockId?: string | null;
  activeFxChannel?: DmxGroupId | null;
  consoleState: ConsoleState;
  liveConsoleRef?: React.MutableRefObject<ConsoleState>;
  cameraPresetRequest: { id: CameraPresetId; seq: number } | null;
  audioEngine: AudioEngine;
  ledMediaManager: LedMediaManager;
  onPlaceBlock: (
    gx: number,
    gy: number,
    gz: number,
    rotX: number,
    rotY: number,
    rotZ: number
  ) => void;
  onDeleteBlock: (id: string) => void;
  onToggleSelectBlock: (id: string) => void;
  onSelectFxBlock?: (id: string | null) => void;
  onCanvasDoubleTap?: () => void;
  onAudioMetricsFrame: (metrics: AudioMetrics) => void;
  onAutoDjDrop?: () => void;
  onAutoDjBpmChange?: (bpm: number) => void;
  compactPreview?: boolean;
  paused?: boolean;
  displayPureMode?: boolean;
  remoteAudioRef?: React.MutableRefObject<{ metrics: AudioMetrics; receivedAt: number } | null>;
  remoteBeatTriggerRef?: React.MutableRefObject<{ kickSeq: number; snareSeq: number }>;
  // Pro Suite additions
  layerVisibility?: LayerFlags;
  layerLocks?: LayerFlags;
  gizmoEnabled?: boolean;
  onMoveBlock?: (id: string, gx: number, gy: number, gz: number) => void;
  graphicsQuality?: GraphicsQualityTier;
  customLogoVersion?: number;
  canvasHandleRef?: React.MutableRefObject<StageCanvasHandle | null>;
}

export interface StageCanvasHandle {
  getCanvas: () => HTMLCanvasElement | null;
  captureSnapshot: (scale?: 1 | 2) => Promise<string | null>;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _laserPrimary = new THREE.Color();
const _laserSecondary = new THREE.Color();
const _lightPrimary = new THREE.Color();
const _lightSecondary = new THREE.Color();
const _ledPrimary = new THREE.Color();
const _ledSecondary = new THREE.Color();
const _djNeutralPrimary = new THREE.Color(0x38bdf8);
const _djNeutralSecondary = new THREE.Color(0xe2e8f0);
const _smokeNeutralColor = new THREE.Color(0xe2e8f0);
const _hazeScatterColor = new THREE.Color(0xe2e8f0);
const _bounceColor = new THREE.Color();
const _crowdPrimary = new THREE.Color();
const _crowdSecondary = new THREE.Color();
const _pointer = new THREE.Vector2();
const _normal = new THREE.Vector3();
const _existingBox = new THREE.Box3();
const _unrotatedPreviewBox = new THREE.Box3();
const _exWorldPos = new THREE.Vector3();
const _exWorldNorm = new THREE.Vector3();
const _newRotPos = new THREE.Vector3();
const _newRotNorm = new THREE.Vector3();
const _cursorPt = new THREE.Vector3();
const _yAxis = new THREE.Vector3(0, 1, 0);
const _rotEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _rotMat = new THREE.Matrix4();
const _rotatedPreviewBox = new THREE.Box3();
const _cinemaPoseOut: CinemaPoseResult = {
  pos: [0, 0, 0],
  look: [0, 0, 0],
  followLambda: 3.0,
  activeStepIndex: 0,
};
const _cinemaAnchorsTmp: StageCameraAnchors = {
  stageCenter: [0, 2.2, -3],
  djFocus: [0, 2.4, -2.5],
};

function isRigFixtureType(type: BlockType): boolean {
  return (
    isProLaserType(type) ||
    isPixelBarType(type) ||
    isHybridStrobeType(type) ||
    isKineticSystemType(type) ||
    isControlSystemType(type) ||
    isExpandedLightingFxType(type) ||
    isAnyLedWallType(type) ||
    type === 'rig_spreader_beam' ||
    type === 'rig_bridle_apex' ||
    type === 'rig_pa_bumper' ||
    type === 'rig_chain_bag' ||
    type === 'rig_clamp_t_bar' ||
    type === 'beam_mover' ||
    type === 'wash_mover' ||
    type === 'gyro_orb_mover' ||
    type === 'blinder' ||
    type === 'cryo_jet' ||
    type === 'aurora_cryo_gantry' ||
    type === 'spark_fountain' ||
    type === 'plasma_spark_wheel' ||
    type === 'flame_jet' ||
    type === 'flame_cannon' ||
    type === 'haze_machine' ||
    type === 'co2_cryo_bazooka' ||
    type === 'bubble_snow_machine' ||
    type === 'line_array' ||
    type === 'chain_hoist'
  );
}

function isSideClampMover(type: BlockType): boolean {
  return (
    type === 'beam_mover' ||
    type === 'wash_mover' ||
    type === 'gyro_orb_mover' ||
    (isExpandedLightingFxType(type) && isExpandedMoverFixture(type))
  );
}

function isUnderHangFlippable(type: BlockType): boolean {
  return (
    isProLaserType(type) ||
    isPixelBarType(type) ||
    isHybridStrobeType(type) ||
    (isExpandedLightingFxType(type) &&
      type !== 'confetti_stadium_blower' &&
      type !== 'low_fog_chiller') ||
    type === 'kinetic_winch' ||
    type === 'kinetic_truss_tri' ||
    type === 'beam_mover' ||
    type === 'wash_mover' ||
    type === 'gyro_orb_mover' ||
    type === 'blinder' ||
    type === 'cryo_jet' ||
    type === 'co2_cryo_bazooka' ||
    type === 'bubble_snow_machine' ||
    type === 'aurora_cryo_gantry' ||
    type === 'spark_fountain' ||
    type === 'plasma_spark_wheel' ||
    type === 'flame_jet' ||
    type === 'flame_cannon' ||
    type === 'haze_machine'
  );
}

function computeRotatedPreviewBox(
  unrotBox: THREE.Box3,
  rotX: number,
  rotY: number,
  rotZ: number,
  outBox: THREE.Box3
) {
  _rotEuler.set(rotX, rotY, rotZ, 'YXZ');
  _rotMat.makeRotationFromEuler(_rotEuler);
  outBox.copy(unrotBox).applyMatrix4(_rotMat);
}

function resolveSurfaceRotation(
  type: BlockType,
  rx: number,
  ry: number,
  rz: number,
  hitBlockType: BlockType,
  userYaw: number,
  userPitchFlip: PitchFlipMode
): [number, number, number] {
  const pitchRot = getPitchFlipAngles(userPitchFlip);

  if (ry > 0 || (rx === 0 && ry === 0 && rz === 0)) {
    return [pitchRot.rotX, userYaw, pitchRot.rotZ];
  }

  if (ry < 0) {
    if (isUnderHangFlippable(type)) {
      const rotZ = userPitchFlip === 'flip_180' ? 0 : Math.PI;
      return [pitchRot.rotX, userYaw, rotZ];
    }
    return [pitchRot.rotX, userYaw, pitchRot.rotZ];
  }

  if (isSideClampMover(type) && isTrussType(hitBlockType)) {
    if (rx > 0) return [0, 0, -Math.PI / 2];
    if (rx < 0) return [0, 0, Math.PI / 2];
    if (rz > 0) return [Math.PI / 2, 0, 0];
    return [-Math.PI / 2, 0, 0];
  }

  if (isRigFixtureType(type)) {
    let faceYaw = 0;
    if (rx > 0) faceYaw = Math.PI / 2;
    else if (rx < 0) faceYaw = -Math.PI / 2;
    else if (rz > 0) faceYaw = 0;
    else if (rz < 0) faceYaw = Math.PI;
    const totalYaw = (faceYaw + userYaw) % (Math.PI * 2);
    return [pitchRot.rotX, totalYaw, pitchRot.rotZ];
  }

  return [pitchRot.rotX, userYaw, pitchRot.rotZ];
}

type HighlightKind =
  | 'none'
  | 'eraser'
  | 'select_hover'
  | 'selected'
  | 'fx_idle_outline'
  | 'fx_hover'
  | 'fx_selected'
  | 'fx_channel';

const FX_CHANNEL_COLORS: Record<DmxGroupId, number> = {
  A: 0x22d3ee,
  B: 0xfbbf24,
  C: 0x34d399,
  D: 0xe879f9,
};

function applyInstanceHighlight(
  inst: VoxelBlockInstance,
  kind: HighlightKind,
  channelColor?: number
) {
  const wireMat = inst.highlightWire.material as THREE.LineBasicMaterial;
  const hitMat = inst.hitBox.material as THREE.MeshBasicMaterial;

  if (kind === 'eraser') {
    wireMat.color.setHex(0xf43f5e);
    wireMat.opacity = 0.95;
    inst.highlightWire.visible = true;
    hitMat.visible = false;
  } else if (kind === 'selected') {
    wireMat.color.setHex(0x22d3ee);
    wireMat.opacity = 0.95;
    inst.highlightWire.visible = true;
    hitMat.color.setHex(0x06b6d4);
    hitMat.transparent = true;
    hitMat.opacity = 0.16;
    hitMat.depthWrite = false;
    hitMat.visible = true;
  } else if (kind === 'select_hover') {
    wireMat.color.setHex(0x67e8f9);
    wireMat.opacity = 0.95;
    inst.highlightWire.visible = true;
    hitMat.color.setHex(0x22d3ee);
    hitMat.transparent = true;
    hitMat.opacity = 0.08;
    hitMat.depthWrite = false;
    hitMat.visible = true;
  } else if (kind === 'fx_selected') {
    wireMat.color.setHex(0xa78bfa);
    wireMat.opacity = 0.95;
    inst.highlightWire.visible = true;
    hitMat.color.setHex(0x8b5cf6);
    hitMat.transparent = true;
    hitMat.opacity = 0.18;
    hitMat.depthWrite = false;
    hitMat.visible = true;
  } else if (kind === 'fx_hover') {
    wireMat.color.setHex(0xc4b5fd);
    wireMat.opacity = 0.95;
    inst.highlightWire.visible = true;
    hitMat.color.setHex(0xa78bfa);
    hitMat.transparent = true;
    hitMat.opacity = 0.09;
    hitMat.depthWrite = false;
    hitMat.visible = true;
  } else if (kind === 'fx_channel') {
    const col = channelColor ?? 0x22d3ee;
    wireMat.color.setHex(col);
    wireMat.opacity = 0.95;
    inst.highlightWire.visible = true;
    hitMat.color.setHex(col);
    hitMat.transparent = true;
    hitMat.opacity = 0.08;
    hitMat.depthWrite = false;
    hitMat.visible = true;
  } else if (kind === 'fx_idle_outline') {
    wireMat.color.setHex(0x38bdf8);
    wireMat.opacity = 0.24;
    inst.highlightWire.visible = true;
    hitMat.visible = false;
  } else {
    wireMat.opacity = 0.95;
    inst.highlightWire.visible = false;
    hitMat.visible = false;
  }

  // Show bright 3D glowing cyan/orange forward-facing direction arrow on selected & hovered items in Builder
  let dirArrow = inst.root.userData.__dirArrow as THREE.Group | undefined;
  if (kind === 'selected' || kind === 'select_hover') {
    if (!dirArrow) {
      dirArrow = createForwardDirectionArrow();
      inst.root.userData.__dirArrow = dirArrow;
      inst.root.add(dirArrow);
    }
    const localSolid = inst.root.userData?.localSolidBox as THREE.Box3 | undefined;
    const frontZ =
      localSolid instanceof THREE.Box3 && !localSolid.isEmpty()
        ? localSolid.max.z
        : inst.boxD * 0.5;
    const centerY = inst.hitBox ? inst.hitBox.position.y : inst.boxH * 0.5;
    dirArrow.position.set(0, centerY, frontZ);
    dirArrow.visible = true;
  } else if (dirArrow) {
    dirArrow.visible = false;
  }
}

export const StageCanvas: React.FC<StageCanvasProps> = ({
  mode,
  blocks,
  selectedBlockType,
  stageConfig,
  ledConfig,
  trussConfig,
  workLightEnabled,
  smartSnapEnabled,
  buildRotY,
  buildPitchFlip,
  eraserMode,
  selectMode,
  selectedBlockIds,
  selectedFxBlockId = null,
  activeFxChannel = null,
  consoleState,
  liveConsoleRef,
  cameraPresetRequest,
  audioEngine,
  ledMediaManager,
  onPlaceBlock,
  onDeleteBlock,
  onToggleSelectBlock,
  onSelectFxBlock,
  onCanvasDoubleTap,
  onAudioMetricsFrame,
  onAutoDjDrop,
  onAutoDjBpmChange,
  compactPreview = false,
  paused = false,
  displayPureMode = false,
  remoteAudioRef,
  remoteBeatTriggerRef,
  layerVisibility,
  layerLocks,
  gizmoEnabled = false,
  onMoveBlock,
  graphicsQuality = 'medium',
  customLogoVersion = 0,
  canvasHandleRef,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const modeRef = useRef(mode);
  const blocksRef = useRef(blocks);
  const selectedTypeRef = useRef(selectedBlockType);
  const stageCfgRef = useRef(stageConfig);
  const ledCfgRef = useRef(ledConfig);
  const trussCfgRef = useRef(trussConfig);
  const workLightRef = useRef(workLightEnabled);
  const smartSnapRef = useRef(smartSnapEnabled);
  const buildRotYRef = useRef(buildRotY);
  const buildPitchFlipRef = useRef(buildPitchFlip);
  const eraserModeRef = useRef(eraserMode);
  const selectModeRef = useRef(selectMode);
  const selectedIdSetRef = useRef<Set<string>>(new Set(selectedBlockIds));
  const selectedBlockIdsRef = useRef<string[]>(selectedBlockIds);
  const selectedFxIdRef = useRef<string | null>(selectedFxBlockId);
  const activeFxChannelRef = useRef<DmxGroupId | null>(activeFxChannel);
  const pausedRef = useRef(paused);
  const displayPureRef = useRef(displayPureMode);
  const compactPreviewRef = useRef(compactPreview);
  const remoteAudioPropRef = useRef(remoteAudioRef);
  const remoteBeatPropRef = useRef(remoteBeatTriggerRef);
  const layerVisRef = useRef<LayerFlags | undefined>(layerVisibility);
  const layerLocksRef = useRef<LayerFlags | undefined>(layerLocks);
  const gizmoEnabledRef = useRef<boolean>(gizmoEnabled);
  const gfxQualityRef = useRef<GraphicsQualityTier>(graphicsQuality);
  const customLogoVersionRef = useRef<number>(customLogoVersion);
  const canvasHandlePropRef = useRef(canvasHandleRef);
  const consoleRef = useRef(consoleState);
  const liveConsolePropRef = useRef(liveConsoleRef);
  const audioEngineRef = useRef(audioEngine);
  const ledMediaRef = useRef(ledMediaManager);
  const callbacksRef = useRef({
    onPlaceBlock,
    onDeleteBlock,
    onToggleSelectBlock,
    onSelectFxBlock,
    onCanvasDoubleTap,
    onAudioMetricsFrame,
    onAutoDjDrop,
    onAutoDjBpmChange,
    onMoveBlock,
  });

  modeRef.current = mode;
  blocksRef.current = blocks;
  selectedTypeRef.current = selectedBlockType;
  stageCfgRef.current = stageConfig;
  ledCfgRef.current = ledConfig;
  trussCfgRef.current = trussConfig;
  workLightRef.current = workLightEnabled;
  smartSnapRef.current = smartSnapEnabled;
  buildRotYRef.current = buildRotY;
  buildPitchFlipRef.current = buildPitchFlip;
  eraserModeRef.current = eraserMode;
  selectModeRef.current = selectMode;
  selectedIdSetRef.current = new Set(selectedBlockIds);
  selectedBlockIdsRef.current = selectedBlockIds;
  selectedFxIdRef.current = selectedFxBlockId;
  activeFxChannelRef.current = activeFxChannel;
  pausedRef.current = paused;
  displayPureRef.current = displayPureMode;
  compactPreviewRef.current = compactPreview;
  remoteAudioPropRef.current = remoteAudioRef;
  remoteBeatPropRef.current = remoteBeatTriggerRef;
  layerVisRef.current = layerVisibility;
  layerLocksRef.current = layerLocks;
  gizmoEnabledRef.current = gizmoEnabled;
  gfxQualityRef.current = graphicsQuality;
  customLogoVersionRef.current = customLogoVersion;
  canvasHandlePropRef.current = canvasHandleRef;
  consoleRef.current = consoleState;
  liveConsolePropRef.current = liveConsoleRef;
  audioEngineRef.current = audioEngine;
  ledMediaRef.current = ledMediaManager;
  callbacksRef.current = {
    onPlaceBlock,
    onDeleteBlock,
    onToggleSelectBlock,
    onSelectFxBlock,
    onCanvasDoubleTap,
    onAudioMetricsFrame,
    onAutoDjDrop,
    onAutoDjBpmChange,
    onMoveBlock,
  };

  const cameraGoalRef = useRef<{
    active: boolean;
    pos: [number, number, number];
    target: [number, number, number];
  }>({
    active: false,
    pos: CAMERA_PRESETS.front.position,
    target: CAMERA_PRESETS.front.target,
  });

  const stageAnchorsRef = useRef<{
    stageCenter: [number, number, number];
    djFocus: [number, number, number];
  }>({
    stageCenter: [0, 2.35, 0.5],
    djFocus: [0, 2.3, 0.4],
  });

  useEffect(() => {
    if (!cameraPresetRequest) return;
    const preset = CAMERA_PRESETS[cameraPresetRequest.id];
    cameraGoalRef.current = {
      active: true,
      pos: preset.position,
      target: preset.target,
    };
  }, [cameraPresetRequest]);

  useEffect(() => {
    let djX = 0;
    let djY = 0;
    let djZ = 0;
    let djCount = 0;

    let stageX = 0;
    let stageY = 0;
    let stageZ = 0;
    let stageCount = 0;

    for (const b of blocks) {
      if (b.type === 'dj_deck') {
        djX += b.gx;
        djY += b.gy;
        djZ += b.gz;
        djCount++;
      } else if (b.type === 'stage_block' || b.type === 'led_wall') {
        stageX += b.gx;
        stageY += b.gy;
        stageZ += b.gz;
        stageCount++;
      }
    }

    const avgStageX = stageCount > 0 ? stageX / stageCount : 0;
    const avgStageY = stageCount > 0 ? Math.min(3.4, Math.max(1.8, stageY / stageCount + 1.2)) : 2.35;
    const avgStageZ = stageCount > 0 ? Math.max(-4.5, Math.min(3.5, stageZ / stageCount + 0.8)) : 0.5;

    const focusDjX = djCount > 0 ? djX / djCount : avgStageX;
    const focusDjY = djCount > 0 ? Math.max(1.6, djY / djCount + 1.15) : avgStageY + 0.15;
    const focusDjZ = djCount > 0 ? djZ / djCount + 1.1 : avgStageZ + 0.4;

    stageAnchorsRef.current = {
      stageCenter: [avgStageX, avgStageY, avgStageZ],
      djFocus: [focusDjX, focusDjY, focusDjZ],
    };
  }, [blocks]);

  const syncBlocksFnRef = useRef<(() => void) | null>(null);
  const syncVisualsFnRef = useRef<(() => void) | null>(null);
  const remapLedUvsFnRef = useRef<(() => void) | null>(null);
  const syncGhostShapeFnRef = useRef<(() => void) | null>(null);
  const resumeLoopFnRef = useRef<(() => void) | null>(null);
  const wakeDemandFnRef = useRef<(() => void) | null>(null);
  const resizeFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    syncBlocksFnRef.current?.();
    wakeDemandFnRef.current?.();
  }, [blocks, layerVisibility]);

  useEffect(() => {
    syncVisualsFnRef.current?.();
    wakeDemandFnRef.current?.();
  }, [layerLocks, gizmoEnabled, graphicsQuality, customLogoVersion]);

  useEffect(() => {
    syncVisualsFnRef.current?.();
    wakeDemandFnRef.current?.();
  }, [
    mode,
    eraserMode,
    selectMode,
    selectedBlockIds,
    selectedFxBlockId,
    activeFxChannel,
    consoleState.modelCalibrations,
    consoleState.laserSafetyEnabled,
    consoleState.laserSafetyHeight,
    displayPureMode,
    workLightEnabled,
    consoleState.masterPower,
    consoleState.floorPreset,
    consoleState.skyMood,
    cameraPresetRequest,
  ]);

  useEffect(() => {
    remapLedUvsFnRef.current?.();
    wakeDemandFnRef.current?.();
  }, [ledConfig.mappingMode]);

  useEffect(() => {
    syncGhostShapeFnRef.current?.();
    wakeDemandFnRef.current?.();
  }, [
    selectedBlockType,
    stageConfig,
    ledConfig.width,
    ledConfig.height,
    trussConfig,
    buildRotY,
    buildPitchFlip,
    mode,
    eraserMode,
    selectMode,
    displayPureMode,
  ]);

  useEffect(() => {
    resizeFnRef.current?.();
    wakeDemandFnRef.current?.();
    const timer = window.setTimeout(() => resizeFnRef.current?.(), 90);
    return () => window.clearTimeout(timer);
  }, [displayPureMode]);

  useEffect(() => {
    if (!paused) {
      wakeDemandFnRef.current?.();
      resumeLoopFnRef.current?.();
    }
  }, [paused]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const gpuProbe = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return { glRenderer: 'software', isSoftwareGl: true };
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return {
          glRenderer: gpu,
          isSoftwareGl: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu),
        };
      } catch {
        return { glRenderer: 'software', isSoftwareGl: true };
      }
    })();
    const isSoftwareGl = gpuProbe.isSoftwareGl;

    const initRect = container.getBoundingClientRect();
    const width = Math.max(1, Math.round(initRect.width || container.clientWidth || window.innerWidth));
    const height = Math.max(1, Math.round(initRect.height || container.clientHeight || window.innerHeight));

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: isSoftwareGl ? 'default' : 'high-performance',
      });
    } catch {
      try {
        renderer = new THREE.WebGLRenderer({ antialias: false });
      } catch (err) {
        setWebglError(
          err instanceof Error
            ? err.message
            : 'WebGL graphics context could not be initialized on this device.'
        );
        return;
      }
    }
    const navProbe = typeof navigator !== 'undefined' ? navigator : undefined;
    const hwMaxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const deviceProfile = detectDevicePerformanceProfile({
      userAgent: navProbe?.userAgent ?? '',
      maxTouchPoints: navProbe?.maxTouchPoints ?? 0,
      minViewportDim: Math.min(window.innerWidth || width, window.innerHeight || height),
      devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
      hardwareConcurrency: navProbe?.hardwareConcurrency ?? 4,
      deviceMemory: (navProbe as unknown as { deviceMemory?: number } | undefined)?.deviceMemory,
      glRenderer: gpuProbe.glRenderer,
      hwMaxAnisotropy,
      isSoftwareGl,
    });
    const initPreset = GRAPHICS_QUALITY_PRESETS[gfxQualityRef.current];
    let activePixelRatio = isSoftwareGl
      ? 1
      : Math.min(deviceProfile.pixelRatio, initPreset.maxDpr);
    setWebglError(null);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(activePixelRatio);
    renderer.setSize(width, height, false);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.shadowMap.enabled = false;
    container.appendChild(renderer.domElement);

    // Pitch-dark concert hall base with subtle procedural studio PMREM env map (skipped on low_mobile Huawei GPUs)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030305);
    scene.fog = new THREE.FogExp2(0x030305, 0.0085);

    let envRT: THREE.WebGLRenderTarget | null = null;
    if (deviceProfile.enableRoomEnv) {
      try {
        const pmremGenerator = new THREE.PMREMGenerator(renderer);
        const roomEnv = new RoomEnvironment();
        envRT = pmremGenerator.fromScene(roomEnv, 0.04);
        scene.environment = envRT.texture;
        scene.environmentIntensity = 0.55;
        roomEnv.dispose();
        pmremGenerator.dispose();
      } catch {
        // Proceed without PMREM environment if GPU/driver rejects float render targets
      }
    }

    const camera = new THREE.PerspectiveCamera(54, width / height, 0.1, 450);
    camera.position.set(...CAMERA_PRESETS.front.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.front.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.zoomSpeed = 1.5;
    controls.rotateSpeed = 0.85;
    controls.screenSpacePanning = true;
    controls.enablePan = true;
    controls.panSpeed = 0.9;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.minDistance = 1.5;
    controls.maxDistance = 150;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.update();

    // 3D Transform Gizmo for dragging a single selected fixture along X / Y / Z
    const transformControls = new TransformControls(camera, renderer.domElement);
    transformControls.setMode('translate');
    transformControls.setSize(0.75);
    const transformHelper = transformControls.getHelper();
    transformHelper.visible = false;
    transformHelper.userData.excludeFromBounds = true;
    scene.add(transformHelper);
    let isGizmoDragging = false;
    let attachedGizmoId: string | null = null;
    transformControls.addEventListener('dragging-changed', (ev) => {
      const dragging = Boolean((ev as { value?: unknown }).value);
      isGizmoDragging = dragging;
      controls.enabled = !dragging;
      if (!dragging && attachedGizmoId && transformControls.object) {
        const obj = transformControls.object;
        const step = smartSnapRef.current ? 0.5 : 0.1;
        const snap = (v: number) => Math.round(v / step) * step;
        const nx = Math.max(-GRID_HALF_EXTENT, Math.min(GRID_HALF_EXTENT, snap(obj.position.x)));
        const ny = Math.max(0, Math.min(28, snap(obj.position.y)));
        const nz = Math.max(-GRID_HALF_EXTENT, Math.min(GRID_HALF_EXTENT, snap(obj.position.z)));
        obj.position.set(nx, ny, nz);
        callbacksRef.current.onMoveBlock?.(attachedGizmoId, nx, ny, nz);
      }
    });

    // Dynamic Stage Key Shadow Light (active on Medium / Ultra hardware WebGL)
    const stageShadowKey = new THREE.DirectionalLight(0xdbeafe, 0.35);
    stageShadowKey.position.set(14, 28, 18);
    stageShadowKey.castShadow = false;
    stageShadowKey.shadow.camera.left = -26;
    stageShadowKey.shadow.camera.right = 26;
    stageShadowKey.shadow.camera.top = 26;
    stageShadowKey.shadow.camera.bottom = -26;
    stageShadowKey.shadow.camera.near = 2;
    stageShadowKey.shadow.camera.far = 85;
    stageShadowKey.shadow.bias = -0.0006;
    scene.add(stageShadowKey);
    let appliedGfxTier: GraphicsQualityTier | null = null;

    // Soft Volumetric Ground-Haze Sheets reacting to stage lighting colors (Med / Ultra)
    const createGroundFogTex = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      if (ctx) {
        const g = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
        g.addColorStop(0, 'rgba(255,255,255,0.42)');
        g.addColorStop(0.45, 'rgba(255,255,255,0.16)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 256);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    };
    const groundFogTex = createGroundFogTex();
    const groundFogGeo = new THREE.PlaneGeometry(46, 32);
    const groundFogMatA = new THREE.MeshBasicMaterial({
      map: groundFogTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const groundFogMatB = new THREE.MeshBasicMaterial({
      map: groundFogTex,
      color: 0xf472b6,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const groundFogMeshA = new THREE.Mesh(groundFogGeo, groundFogMatA);
    groundFogMeshA.rotation.x = -Math.PI / 2;
    groundFogMeshA.position.set(0, 0.24, 4);
    groundFogMeshA.visible = false;
    groundFogMeshA.userData.excludeFromBounds = true;
    const groundFogMeshB = new THREE.Mesh(groundFogGeo, groundFogMatB);
    groundFogMeshB.rotation.x = -Math.PI / 2;
    groundFogMeshB.position.set(0, 0.58, 7);
    groundFogMeshB.visible = false;
    groundFogMeshB.userData.excludeFromBounds = true;
    scene.add(groundFogMeshA, groundFogMeshB);

    // Floating Custom Transparent Artist PNG/SVG Logo Crest
    const logoPlaneGeo = new THREE.PlaneGeometry(7.2, 2.8);
    const logoPlaneMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const stageLogoMesh = new THREE.Mesh(logoPlaneGeo, logoPlaneMat);
    stageLogoMesh.position.set(0, 10.6, -6.2);
    stageLogoMesh.visible = false;
    stageLogoMesh.userData.excludeFromBounds = true;
    scene.add(stageLogoMesh);
    let syncedLogoVersion = -1;

    // Pending clean PNG snapshot callback executed right after a fresh frame render
    let pendingSnapshot: { scale: 1 | 2; resolve: (url: string | null) => void } | null = null;
    const canvasHandle: StageCanvasHandle = {
      getCanvas: () => renderer.domElement,
      captureSnapshot: (scale = 1) =>
        new Promise((resolve) => {
          if (disposed) {
            resolve(null);
            return;
          }
          pendingSnapshot = { scale, resolve };
          if (!loopRunning && resumeLoopFnRef.current) {
            resumeLoopFnRef.current();
          }
        }),
    };
    if (canvasHandlePropRef.current) {
      canvasHandlePropRef.current.current = canvasHandle;
    }

    let isOrbiting = false;
    let wheelPauseUntil = 0;
    controls.addEventListener('start', () => {
      isOrbiting = true;
      cameraGoalRef.current.active = false;
      ghost.group.visible = false;
      wakeDemandFnRef.current?.();
    });
    controls.addEventListener('end', () => {
      isOrbiting = false;
      wakeDemandFnRef.current?.();
    });

    // Builder Work-Light (intensity: 0.6 active only in Builder mode with Work-Light ON & Power OFF)
    const workHemi = new THREE.HemisphereLight(0xf1f5f9, 0x1e293b, 0.6);
    const workKey = new THREE.DirectionalLight(0xf8fafc, 0.55);
    workKey.position.set(12, 24, 16);
    scene.add(workHemi, workKey);

    let appliedFloorPreset: ArenaFloorId = consoleRef.current.floorPreset ?? 'arena_marley';
    let appliedSkyMood: ArenaSkyMoodId = consoleRef.current.skyMood ?? 'night';
    const stageEnv = buildStageEnvironment(
      deviceProfile.maxAnisotropy,
      appliedFloorPreset,
      appliedSkyMood
    );
    scene.add(stageEnv.group);

    // Subtle outdoor/twilight sky mood ambient hemisphere light
    const initSky = getArenaSkyMood(appliedSkyMood);
    const skyAmbientHemi = new THREE.HemisphereLight(
      initSky.ambientSkyHex,
      initSky.ambientGroundHex,
      initSky.ambientIntensity
    );
    scene.add(skyAmbientHemi);
    (scene.background as THREE.Color).setHex(initSky.bgHex);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.setHex(initSky.fogHex);
    }

    // Subtle Audience Laser Safety Horizon Plane (shown only in Config FX & Rig when enabled)
    const safetyHorizonGroup = new THREE.Group();
    safetyHorizonGroup.position.set(0, 1.8, 10.0);
    safetyHorizonGroup.visible = false;
    const safetyPlaneGeo = new THREE.PlaneGeometry(40, 22);
    const safetyPlaneMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const safetyPlaneMesh = new THREE.Mesh(safetyPlaneGeo, safetyPlaneMat);
    safetyPlaneMesh.rotation.x = -Math.PI / 2;
    const safetyGrid = new THREE.GridHelper(22, 11, 0xfbbf24, 0xbe123c);
    safetyGrid.scale.set(40 / 22, 1, 1);
    safetyGrid.position.y = 0.004;
    const safetyGridMats = Array.isArray(safetyGrid.material)
      ? safetyGrid.material
      : [safetyGrid.material];
    for (const m of safetyGridMats) {
      m.transparent = true;
      m.opacity = 0.42;
    }
    const safetyEdgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(40, 0.02, 22));
    const safetyEdgeMat = new THREE.LineBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.72,
    });
    const safetyEdge = new THREE.LineSegments(safetyEdgeGeo, safetyEdgeMat);
    safetyHorizonGroup.add(safetyPlaneMesh, safetyGrid, safetyEdge);
    scene.add(safetyHorizonGroup);

    // Subtle architectural truss reflection + unified stage/crowd/flame/LED bounce PointLights (lean count for fast PBR shading)
    const focalTrussBounce = new THREE.PointLight(0x1e5eff, 0, 36, 1.35);
    focalTrussBounce.position.set(0, 6.2, -1.4);
    const stageBounceHemi = new THREE.HemisphereLight(0x00f0ff, 0x04060a, 0);
    // Stage-to-Crowd spill & blinder wash light (0 intensity when blackout/power off so crowd stays pitch dark)
    const crowdStageWash = new THREE.PointLight(0x00f0ff, 0, 42, 1.18);
    crowdStageWash.position.set(0, 4.4, 1.8);
    const flameWashLight = new THREE.PointLight(0xff7722, 0, 56, 1.05);
    flameWashLight.position.set(0, 3.6, 1.4);
    const ledWallBounce = new THREE.PointLight(0x00f0ff, 0, 34, 1.3);
    ledWallBounce.position.set(0, 3.8, -3.5);
    scene.add(
      focalTrussBounce,
      stageBounceHemi,
      crowdStageWash,
      flameWashLight,
      ledWallBounce
    );

    const glowTexture = createGlowSpriteTexture();

    const ghost = createGhostPreviewGroup();
    const cachedPreviewBox = new THREE.Box3();
    const unrotBoxCache = new Map<string, THREE.Box3>();

    const getCachedUnrotBox = (): THREE.Box3 => {
      const bType = selectedTypeRef.current;
      const st = stageCfgRef.current;
      const ld = ledCfgRef.current;
      const tr = trussCfgRef.current;
      const sig = `${bType}|${st.shape}|${st.scaleW}|${st.scaleH}|${ld.width}|${ld.height}|${tr.spanLength}|${tr.whiteCanopy ? 1 : 0}`;
      let box = unrotBoxCache.get(sig);
      if (!box) {
        const tmp = createVoxelBlockInstance(
          {
            id: '__preview__',
            type: bType,
            gx: 0,
            gy: 0,
            gz: 0,
            rotY: 0,
            shape: st.shape,
            scaleW: st.scaleW,
            scaleH: st.scaleH,
            ledW: ld.width,
            ledH: ld.height,
            trussLen: tr.spanLength,
            whiteCanopy: tr.whiteCanopy,
          },
          glowTexture
        );
        box = new THREE.Box3();
        computeSolidWorldBox(tmp.root, box);
        tmp.dispose();
        unrotBoxCache.set(sig, box);
      }
      _unrotatedPreviewBox.copy(box);
      return _unrotatedPreviewBox;
    };

    const computePreviewBounds = (): THREE.Box3 => {
      const unrot = getCachedUnrotBox();
      const pitchRot = getPitchFlipAngles(buildPitchFlipRef.current);
      computeRotatedPreviewBox(
        unrot,
        pitchRot.rotX,
        buildRotYRef.current,
        pitchRot.rotZ,
        cachedPreviewBox
      );
      return unrot;
    };

    const initialUnrot = computePreviewBounds();
    ghost.setShape(
      selectedTypeRef.current,
      stageCfgRef.current,
      ledCfgRef.current,
      trussCfgRef.current,
      initialUnrot
    );
    ghost.group.visible = false;
    scene.add(ghost.group);

    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (deviceProfile.enableComposer && !isSoftwareGl) {
      try {
        composer = new EffectComposer(renderer);
        composer.setPixelRatio(activePixelRatio);
        composer.setSize(width, height);
        composer.addPass(new RenderPass(scene, camera));

        const bloomResFactor = 0.5 * deviceProfile.bloomResolutionScale;
        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(
            Math.max(1, Math.floor(width * bloomResFactor)),
            Math.max(1, Math.floor(height * bloomResFactor))
          ),
          consoleRef.current.bloomStrength,
          0.6,
          0.85
        );
        composer.addPass(bloomPass);
        composer.addPass(new OutputPass());
      } catch {
        composer?.dispose();
        composer = null;
        bloomPass = null;
      }
    }

    const instancedBatcher = createInstancedStageBatcher(scene);
    const arenaFx = createArenaFxSystems(scene, glowTexture);
    const hitSpotPool = createLaserHitSpotPool(scene, glowTexture);
    const bounceBeamPool = createLaserBounceBeamPool(scene);
    const proAtmo = createProAtmosphereFx(scene, glowTexture);
    let kineticWaveWasActive = false;
    let projectionMappingWasActive = false;
    let autoCamTimer = 0;
    let autoCamCurrent: CameraPresetId = 'front';
    let fpvWasActive = false;
    const projMapOriginals = new WeakMap<
      THREE.MeshStandardMaterial,
      { emissiveMap: THREE.Texture | null; emissiveHex: number; emissiveIntensity: number }
    >();
    const solidColliders: SolidColliderObb[] = [];
    const blockMap = new Map<string, VoxelBlockInstance>();
    const blocksGroup = new THREE.Group();
    scene.add(blocksGroup);
    const hitBoxesCache: THREE.Object3D[] = [];

    const syncSelectionAndModeVisuals = () => {
      const inBuilder = modeRef.current === 'builder' && !displayPureRef.current;
      const inFxSetup = modeRef.current === 'fx_setup' && !displayPureRef.current;
      const selectedSet = selectedIdSetRef.current;
      const fxSelectedId = selectedFxIdRef.current;
      const activeChannel = activeFxChannelRef.current;

      for (const [id, inst] of blockMap.entries()) {
        if (inBuilder && selectedSet.has(id)) {
          applyInstanceHighlight(inst, 'selected');
        } else if (inFxSetup && fxSelectedId === id) {
          applyInstanceHighlight(inst, 'fx_selected');
        } else if (inFxSetup && isCalibratableType(inst.data.type)) {
          if (activeChannel) {
            const cal = resolveEffectiveCalibration(inst.data, consoleRef.current);
            if (cal.dmxGroup === activeChannel) {
              applyInstanceHighlight(inst, 'fx_channel', FX_CHANNEL_COLORS[cal.dmxGroup]);
              continue;
            }
          }
          applyInstanceHighlight(inst, 'fx_idle_outline');
        } else {
          applyInstanceHighlight(inst, 'none');
        }
      }

      stageEnv.setGridVisible(inBuilder || inFxSetup);
      if (!inBuilder || eraserModeRef.current || selectModeRef.current) {
        ghost.group.visible = false;
      }
    };

    const syncBlocks = () => {
      const nextList = blocksRef.current;
      const nextIds = new Set(nextList.map((b) => b.id));

      for (const [id, inst] of blockMap.entries()) {
        if (!nextIds.has(id)) {
          blocksGroup.remove(inst.root);
          inst.dispose();
          blockMap.delete(id);
        }
      }

      for (const item of nextList) {
        let inst = blockMap.get(item.id);
        if (!inst) {
          inst = createVoxelBlockInstance(item, glowTexture);
          inst.root.position.set(item.gx, item.gy, item.gz);
          inst.root.rotation.order = 'YXZ';
          inst.root.rotation.set(item.rotX ?? 0, item.rotY, item.rotZ ?? 0);
          blocksGroup.add(inst.root);
          blockMap.set(item.id, inst);
        } else {
          inst.data = item;
          inst.root.position.set(item.gx, item.gy, item.gz);
          inst.root.rotation.order = 'YXZ';
          inst.root.rotation.set(item.rotX ?? 0, item.rotY, item.rotZ ?? 0);
        }
      }

      hitBoxesCache.length = 0;
      for (const inst of blockMap.values()) {
        if (inst.hitBox.userData?.isCollider === true) {
          hitBoxesCache.push(inst.hitBox);
        }
      }

      const visFlags = layerVisRef.current;
      for (const inst of blockMap.values()) {
        if (visFlags) {
          inst.root.visible = visFlags[classifyBlockLayer(inst.data.type)] !== false;
        }
      }
      const visibleBatchBlocks = visFlags
        ? nextList.filter((b) => visFlags[classifyBlockLayer(b.type)] !== false)
        : nextList;
      instancedBatcher.syncBlocks(visibleBatchBlocks);

      remapLedWallGroupUvs(blockMap.values(), ledCfgRef.current.mappingMode ?? 'unified');

      // Link live pyro flame cannon emitters strictly to placed flame_cannon blocks
      // & link aerial firework mortar racks / mine boxes + rebuild real-time solid laser OBB colliders
      const placedFlameCannons: Array<{
        x: number;
        y: number;
        z: number;
        dirX: number;
        dirY: number;
        dirZ: number;
      }> = [];
      const placedMortars: MortarAnchor[] = [];
      solidColliders.length = 0;

      for (const b of nextList) {
        if (b.type === 'flame_cannon') {
          _rotEuler.set(b.rotX ?? 0, b.rotY, b.rotZ ?? 0, 'YXZ');
          _rotMat.makeRotationFromEuler(_rotEuler);
          _newRotPos.set(0, 0.58, 0).applyMatrix4(_rotMat);
          _newRotNorm.set(0, 1, 0).applyMatrix4(_rotMat).normalize();
          placedFlameCannons.push({
            x: b.gx + _newRotPos.x,
            y: b.gy + _newRotPos.y,
            z: b.gz + _newRotPos.z,
            dirX: _newRotNorm.x,
            dirY: _newRotNorm.y,
            dirZ: _newRotNorm.z,
          });
        } else if (isFireworkMortarType(b.type)) {
          _rotEuler.set(b.rotX ?? 0, b.rotY, b.rotZ ?? 0, 'YXZ');
          _rotMat.makeRotationFromEuler(_rotEuler);
          const launchLocalY = b.type === 'pyro_mine_box' ? 0.48 : 1.06;
          _newRotPos.set(0, launchLocalY, 0).applyMatrix4(_rotMat);
          _newRotNorm.set(0, 1, 0).applyMatrix4(_rotMat).normalize();
          placedMortars.push({
            x: b.gx + _newRotPos.x,
            y: b.gy + _newRotPos.y,
            z: b.gz + _newRotPos.z,
            dirX: _newRotNorm.x,
            dirY: _newRotNorm.y,
            dirZ: _newRotNorm.z,
            isMine: b.type === 'pyro_mine_box',
          });
        }

        if (isLaserOccludingBlockType(b.type)) {
          const inst = blockMap.get(b.id);
          if (inst) {
            const localBox = inst.root.userData?.localSolidBox as THREE.Box3 | undefined;
            const minX = localBox ? localBox.min.x : -inst.boxW * 0.5;
            let minY = localBox ? localBox.min.y : 0;
            const minZ = localBox ? localBox.min.z : -inst.boxD * 0.5;
            const maxX = localBox ? localBox.max.x : inst.boxW * 0.5;
            const maxY = localBox ? localBox.max.y : inst.boxH;
            const maxZ = localBox ? localBox.max.z : inst.boxD * 0.5;

            // Overhead stage roof canopies only occlude lasers at their top canopy slab, not empty air underneath
            if (b.type === 'stage_roof' || b.type === 'truss_pyramid_roof') {
              minY = Math.max(minY, maxY - Math.min(0.45, (maxY - minY) * 0.35));
            }
            const obb = buildSolidColliderObb(
              b.id,
              b.gx,
              b.gy,
              b.gz,
              b.rotY,
              minX,
              minY,
              minZ,
              maxX,
              maxY,
              maxZ
            );
            if (obb) {
              if (b.type === 'laser_bounce_mirror') {
                obb.isMirror = true;
              }
              solidColliders.push(obb);
            }
          }
        }
      }
      arenaFx.setFlameCannonAnchors(placedFlameCannons);
      arenaFx.setMortarAnchors(placedMortars);

      syncSelectionAndModeVisuals();
    };

    const syncGhostShape = () => {
      const unrot = computePreviewBounds();
      ghost.setShape(
        selectedTypeRef.current,
        stageCfgRef.current,
        ledCfgRef.current,
        trussCfgRef.current,
        unrot
      );
      const pitchRot = getPitchFlipAngles(buildPitchFlipRef.current);
      ghost.group.rotation.order = 'YXZ';
      ghost.group.rotation.set(pitchRot.rotX, buildRotYRef.current, pitchRot.rotZ);
      if (modeRef.current !== 'builder' || displayPureRef.current || eraserModeRef.current || selectModeRef.current) {
        ghost.group.visible = false;
      }
    };

    syncBlocksFnRef.current = syncBlocks;
    syncVisualsFnRef.current = syncSelectionAndModeVisuals;
    remapLedUvsFnRef.current = () => {
      remapLedWallGroupUvs(blockMap.values(), ledCfgRef.current.mappingMode ?? 'unified');
    };
    syncGhostShapeFnRef.current = syncGhostShape;
    syncBlocks();

    const raycaster = new THREE.Raycaster();
    const activePointers = new Set<number>();
    let multiTouchGesture = false;
    let pointerDownState = { x: 0, y: 0, time: 0, pointerId: -1 };
    let hoveredBlockId: string | null = null;

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const resolveVoxelTarget = (
      clientX: number,
      clientY: number
    ): {
      hitBlockId: string | null;
      placePos: [number, number, number] | null;
      placeRot: [number, number, number];
      snapLocked: boolean;
    } => {
      const pitchRot = getPitchFlipAngles(buildPitchFlipRef.current);
      const defaultRot: [number, number, number] = [
        pitchRot.rotX,
        buildRotYRef.current,
        pitchRot.rotZ,
      ];

      updatePointer(clientX, clientY);
      raycaster.setFromCamera(_pointer, camera);

      const visibleHitBoxes = layerVisRef.current
        ? hitBoxesCache.filter((hb) => {
            const bid = hb.userData.blockId as string | undefined;
            const inst = bid ? blockMap.get(bid) : undefined;
            if (!inst) return false;
            return layerVisRef.current?.[classifyBlockLayer(inst.data.type)] !== false;
          })
        : hitBoxesCache;
      const blockHits = raycaster.intersectObjects(visibleHitBoxes, false);
      const floorHits = blockHits.length === 0 ? raycaster.intersectObject(stageEnv.floorTarget, false) : [];

      if (blockHits.length === 0 && floorHits.length === 0) {
        return { hitBlockId: null, placePos: null, placeRot: defaultRot, snapLocked: false };
      }

      const hasBlockHit = blockHits.length > 0;
      const hit = hasBlockHit ? blockHits[0] : null;
      const hitId = hit ? (hit.object.userData.blockId as string) : null;
      const hitInst = hitId ? blockMap.get(hitId) ?? null : null;
      _cursorPt.copy(hit ? hit.point : floorHits[0].point);

      const hasHitFace = Boolean(hit && hit.face);
      if (hit && hit.face) {
        _normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).normalize();
      }

      // 1. Truss-to-Truss End-Point Magnetic Snap (when Smart Snap is ON)
      if (smartSnapRef.current && isTrussType(selectedTypeRef.current)) {
        const newPorts = getTrussLocalPorts(selectedTypeRef.current, trussCfgRef.current.spanLength);
        const rotY = buildRotYRef.current;
        let bestSnap: { x: number; y: number; z: number; score: number } | null = null;

        for (const exInst of blockMap.values()) {
          if (!isTrussType(exInst.data.type)) continue;
          const isHitInst = hitInst === exInst;
          const maxDist = isHitInst ? 2.8 : 1.7;
          const exPorts = getTrussLocalPorts(exInst.data.type, exInst.data.trussLen ?? 1);

          for (let i = 0; i < exPorts.length; i++) {
            const ep = exPorts[i];
            _exWorldPos
              .set(ep.pos[0], ep.pos[1], ep.pos[2])
              .applyAxisAngle(_yAxis, exInst.data.rotY)
              .add(exInst.root.position);
            _exWorldNorm
              .set(ep.normal[0], ep.normal[1], ep.normal[2])
              .applyAxisAngle(_yAxis, exInst.data.rotY)
              .normalize();

            const dist = _exWorldPos.distanceTo(_cursorPt);
            if (dist > maxDist) continue;
            const faceAlign = hasHitFace ? _exWorldNorm.dot(_normal) : 0;

            for (let j = 0; j < newPorts.length; j++) {
              const np = newPorts[j];
              _newRotNorm
                .set(np.normal[0], np.normal[1], np.normal[2])
                .applyAxisAngle(_yAxis, rotY)
                .normalize();
              if (_exWorldNorm.dot(_newRotNorm) > -0.75) continue;

              _newRotPos
                .set(np.pos[0], np.pos[1], np.pos[2])
                .applyAxisAngle(_yAxis, rotY);

              const nx = Number((_exWorldPos.x - _newRotPos.x).toFixed(4));
              const ny = Number((_exWorldPos.y - _newRotPos.y).toFixed(4));
              const nz = Number((_exWorldPos.z - _newRotPos.z).toFixed(4));

              if (
                Math.abs(nx) > GRID_HALF_EXTENT ||
                Math.abs(nz) > GRID_HALF_EXTENT ||
                ny + cachedPreviewBox.min.y < -0.02 ||
                ny > 24
              ) {
                continue;
              }

              const occupied = blocksRef.current.some(
                (b) =>
                  Math.abs(b.gx - nx) < 0.08 &&
                  Math.abs(b.gy - ny) < 0.08 &&
                  Math.abs(b.gz - nz) < 0.08
              );
              if (occupied) continue;

              let score = dist;
              if (isHitInst && faceAlign > 0.65) score -= 2.0;
              else if (isHitInst) score -= 0.4;
              if (ep.kind === 'end' && np.kind === 'end') score -= 0.35;

              if (!bestSnap || score < bestSnap.score) {
                bestSnap = { x: nx, y: ny, z: nz, score };
              }
            }
          }
        }

        if (bestSnap) {
          return {
            hitBlockId: hitId,
            placePos: [bestSnap.x, bestSnap.y, bestSnap.z],
            placeRot: [0, buildRotYRef.current, 0],
            snapLocked: true,
          };
        }
      }

      // 1b. Mojo Barrier End-to-End Hinge Snap (straight runs, 45° angles & VIP pens)
      if (smartSnapRef.current && isBarrierBlockType(selectedTypeRef.current)) {
        const newPorts = getBarrierLocalPorts(selectedTypeRef.current);
        const rotY = buildRotYRef.current;
        const floorFlushY = Number((-cachedPreviewBox.min.y).toFixed(4));
        let bestSnap: { x: number; y: number; z: number; score: number } | null = null;

        for (const exInst of blockMap.values()) {
          if (!isBarrierBlockType(exInst.data.type)) continue;
          const isHitInst = hitInst === exInst;
          const maxDist = isHitInst ? 2.4 : 1.45;
          const exPorts = getBarrierLocalPorts(exInst.data.type);

          for (let i = 0; i < exPorts.length; i++) {
            const ep = exPorts[i];
            _exWorldPos
              .set(ep.pos[0], ep.pos[1], ep.pos[2])
              .applyAxisAngle(_yAxis, exInst.data.rotY)
              .add(exInst.root.position);
            _exWorldNorm
              .set(ep.normal[0], ep.normal[1], ep.normal[2])
              .applyAxisAngle(_yAxis, exInst.data.rotY)
              .normalize();

            const dist = _exWorldPos.distanceTo(_cursorPt);
            if (dist > maxDist) continue;

            for (let j = 0; j < newPorts.length; j++) {
              const np = newPorts[j];
              _newRotNorm
                .set(np.normal[0], np.normal[1], np.normal[2])
                .applyAxisAngle(_yAxis, rotY)
                .normalize();
              // Allow straight 0° (-1.0) and ±45° angled hinges (-0.707)
              if (_exWorldNorm.dot(_newRotNorm) > -0.45) continue;

              _newRotPos
                .set(np.pos[0], np.pos[1], np.pos[2])
                .applyAxisAngle(_yAxis, rotY);

              const nx = Number((_exWorldPos.x - _newRotPos.x).toFixed(4));
              const ny = floorFlushY;
              const nz = Number((_exWorldPos.z - _newRotPos.z).toFixed(4));

              if (Math.abs(nx) > GRID_HALF_EXTENT || Math.abs(nz) > GRID_HALF_EXTENT) {
                continue;
              }

              const occupied = blocksRef.current.some(
                (b) =>
                  isBarrierBlockType(b.type) &&
                  Math.abs(b.gx - nx) < 0.25 &&
                  Math.abs(b.gy - ny) < 0.25 &&
                  Math.abs(b.gz - nz) < 0.25
              );
              if (occupied) continue;

              const score = dist - (isHitInst ? 0.5 : 0);
              if (!bestSnap || score < bestSnap.score) {
                bestSnap = { x: nx, y: ny, z: nz, score };
              }
            }
          }
        }

        if (bestSnap) {
          return {
            hitBlockId: hitId,
            placePos: [bestSnap.x, bestSnap.y, bestSnap.z],
            placeRot: [0, buildRotYRef.current, 0],
            snapLocked: true,
          };
        }
      }

      // 2. Multi-Face Surface Rigging & Exact THREE.Box3 Attachment (Top +Y, Bottom -Y Under-Hung, Sides ±X/±Z)
      if (hit && hitInst && hasHitFace) {
        computeSolidWorldBox(hitInst.root, _existingBox);

        const ax = Math.abs(_normal.x);
        const ay = Math.abs(_normal.y);
        const az = Math.abs(_normal.z);
        let rx = 0;
        let ry = 0;
        let rz = 0;
        if (ay >= ax && ay >= az) ry = _normal.y >= 0 ? 1 : -1;
        else if (ax >= az) rx = _normal.x >= 0 ? 1 : -1;
        else rz = _normal.z >= 0 ? 1 : -1;

        const [attRotX, attRotY, attRotZ] = resolveSurfaceRotation(
          selectedTypeRef.current,
          rx,
          ry,
          rz,
          hitInst.data.type,
          buildRotYRef.current,
          buildPitchFlipRef.current
        );
        computeRotatedPreviewBox(_unrotatedPreviewBox, attRotX, attRotY, attRotZ, _rotatedPreviewBox);

        const exCenterX = (_existingBox.min.x + _existingBox.max.x) / 2;
        const exCenterZ = (_existingBox.min.z + _existingBox.max.z) / 2;
        const exW = _existingBox.max.x - _existingBox.min.x;
        const exH = _existingBox.max.y - _existingBox.min.y;
        const exD = _existingBox.max.z - _existingBox.min.z;
        const newW = _rotatedPreviewBox.max.x - _rotatedPreviewBox.min.x;
        const newH = _rotatedPreviewBox.max.y - _rotatedPreviewBox.min.y;
        const newD = _rotatedPreviewBox.max.z - _rotatedPreviewBox.min.z;
        const newOffX = (_rotatedPreviewBox.min.x + _rotatedPreviewBox.max.x) / 2;
        const newOffY = (_rotatedPreviewBox.min.y + _rotatedPreviewBox.max.y) / 2;
        const newOffZ = (_rotatedPreviewBox.min.z + _rotatedPreviewBox.max.z) / 2;
        const stepFactorX = newW <= 1.2 ? 2 : 1;
        const stepFactorZ = newD <= 1.2 ? 2 : 1;
        const minFloorY = Number((-_rotatedPreviewBox.min.y).toFixed(4));

        let nx = hitInst.data.gx;
        let ny = hitInst.data.gy;
        let nz = hitInst.data.gz;

        if (ry > 0) {
          // Top (+Y) face: upright on top
          ny = Number((_existingBox.max.y - _rotatedPreviewBox.min.y).toFixed(4));
          nx =
            exW > 1.15
              ? Number(
                  (
                    exCenterX +
                    Math.round((hit.point.x - exCenterX) * stepFactorX) / stepFactorX -
                    newOffX
                  ).toFixed(4)
                )
              : Number((exCenterX - newOffX).toFixed(4));
          nz =
            exD > 1.15
              ? Number(
                  (
                    exCenterZ +
                    Math.round((hit.point.z - exCenterZ) * stepFactorZ) / stepFactorZ -
                    newOffZ
                  ).toFixed(4)
                )
              : Number((exCenterZ - newOffZ).toFixed(4));
        } else if (ry < 0) {
          // Bottom (-Y) face: under-hung flush beneath overhead horizontal trusses
          ny = Math.max(
            minFloorY,
            Number((_existingBox.min.y - _rotatedPreviewBox.max.y).toFixed(4))
          );
          nx =
            exW > 1.15
              ? Number(
                  (
                    exCenterX +
                    Math.round((hit.point.x - exCenterX) * stepFactorX) / stepFactorX -
                    newOffX
                  ).toFixed(4)
                )
              : Number((exCenterX - newOffX).toFixed(4));
          nz =
            exD > 1.15
              ? Number(
                  (
                    exCenterZ +
                    Math.round((hit.point.z - exCenterZ) * stepFactorZ) / stepFactorZ -
                    newOffZ
                  ).toFixed(4)
                )
              : Number((exCenterZ - newOffZ).toFixed(4));
        } else if (rx !== 0) {
          // Left/Right (±X) side faces: flush against face with zero gap
          nx =
            rx > 0
              ? Number((_existingBox.max.x - _rotatedPreviewBox.min.x).toFixed(4))
              : Number((_existingBox.min.x - _rotatedPreviewBox.max.x).toFixed(4));
          if (isRigFixtureType(selectedTypeRef.current)) {
            const rawTargetCy =
              exH > newH + 0.15
                ? Math.round(hit.point.y * 4) / 4
                : (_existingBox.min.y + _existingBox.max.y) / 2;
            const clampedCy =
              exH > newH + 0.15
                ? Math.min(
                    _existingBox.max.y - newH * 0.25,
                    Math.max(_existingBox.min.y + newH * 0.25, rawTargetCy)
                  )
                : (_existingBox.min.y + _existingBox.max.y) / 2;
            ny = Math.max(minFloorY, Number((clampedCy - newOffY).toFixed(4)));
          } else {
            ny = Math.max(
              minFloorY,
              Number((_existingBox.min.y - _rotatedPreviewBox.min.y).toFixed(4))
            );
          }
          nz =
            exD > 1.15
              ? Number(
                  (
                    exCenterZ +
                    Math.round((hit.point.z - exCenterZ) * stepFactorZ) / stepFactorZ -
                    newOffZ
                  ).toFixed(4)
                )
              : Number((exCenterZ - newOffZ).toFixed(4));
        } else if (rz !== 0) {
          // Front/Back (±Z) side faces: flush against face with zero gap
          nz =
            rz > 0
              ? Number((_existingBox.max.z - _rotatedPreviewBox.min.z).toFixed(4))
              : Number((_existingBox.min.z - _rotatedPreviewBox.max.z).toFixed(4));
          if (isRigFixtureType(selectedTypeRef.current)) {
            const rawTargetCy =
              exH > newH + 0.15
                ? Math.round(hit.point.y * 4) / 4
                : (_existingBox.min.y + _existingBox.max.y) / 2;
            const clampedCy =
              exH > newH + 0.15
                ? Math.min(
                    _existingBox.max.y - newH * 0.25,
                    Math.max(_existingBox.min.y + newH * 0.25, rawTargetCy)
                  )
                : (_existingBox.min.y + _existingBox.max.y) / 2;
            ny = Math.max(minFloorY, Number((clampedCy - newOffY).toFixed(4)));
          } else {
            ny = Math.max(
              minFloorY,
              Number((_existingBox.min.y - _rotatedPreviewBox.min.y).toFixed(4))
            );
          }
          nx =
            exW > 1.15
              ? Number(
                  (
                    exCenterX +
                    Math.round((hit.point.x - exCenterX) * stepFactorX) / stepFactorX -
                    newOffX
                  ).toFixed(4)
                )
              : Number((exCenterX - newOffX).toFixed(4));
        }

        const valid =
          Math.abs(nx) <= GRID_HALF_EXTENT &&
          Math.abs(nz) <= GRID_HALF_EXTENT &&
          ny + _rotatedPreviewBox.min.y >= -0.02 &&
          ny <= 24;
        return {
          hitBlockId: hitId,
          placePos: valid ? [nx, ny, nz] : null,
          placeRot: [attRotX, attRotY, attRotZ],
          snapLocked: false,
        };
      }

      if (hitId) {
        return { hitBlockId: hitId, placePos: null, placeRot: defaultRot, snapLocked: false };
      }

      // 3. Floor Placement (exact Box3 bottom flush to y = 0.00, facing +Z by default)
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        const gx = Math.round(pt.x);
        const gz = Math.round(pt.z);
        const gy = Number((-cachedPreviewBox.min.y).toFixed(4));
        if (Math.abs(gx) <= GRID_HALF_EXTENT && Math.abs(gz) <= GRID_HALF_EXTENT) {
          return { hitBlockId: null, placePos: [gx, gy, gz], placeRot: defaultRot, snapLocked: false };
        }
      }

      return { hitBlockId: null, placePos: null, placeRot: defaultRot, snapLocked: false };
    };

    const restoreBlockHighlight = (id: string) => {
      const inst = blockMap.get(id);
      if (!inst) return;
      const isBuilderSel = modeRef.current === 'builder' && selectedIdSetRef.current.has(id);
      if (isBuilderSel) {
        applyInstanceHighlight(inst, 'selected');
        return;
      }
      if (modeRef.current === 'fx_setup' && !displayPureRef.current) {
        if (selectedFxIdRef.current === id) {
          applyInstanceHighlight(inst, 'fx_selected');
          return;
        }
        if (isCalibratableType(inst.data.type)) {
          const activeChannel = activeFxChannelRef.current;
          if (activeChannel) {
            const cal = resolveEffectiveCalibration(inst.data, consoleRef.current);
            if (cal.dmxGroup === activeChannel) {
              applyInstanceHighlight(inst, 'fx_channel', FX_CHANNEL_COLORS[cal.dmxGroup]);
              return;
            }
          }
          applyInstanceHighlight(inst, 'fx_idle_outline');
          return;
        }
      }
      applyInstanceHighlight(inst, 'none');
    };

    const updateHoverVisuals = (clientX: number, clientY: number) => {
      if (isOrbiting || activePointers.size > 0 || multiTouchGesture || performance.now() < wheelPauseUntil) {
        ghost.group.visible = false;
        return;
      }
      if (modeRef.current === 'fx_setup' && !displayPureRef.current) {
        ghost.group.visible = false;
        updatePointer(clientX, clientY);
        raycaster.setFromCamera(_pointer, camera);
        const hits = raycaster.intersectObjects(hitBoxesCache, false);
        const rawHitId = hits.length > 0 ? (hits[0].object.userData.blockId as string) : null;
        const hitInst = rawHitId ? blockMap.get(rawHitId) : null;
        const validFxId = hitInst && isCalibratableType(hitInst.data.type) ? rawHitId : null;

        if (hoveredBlockId !== validFxId) {
          if (hoveredBlockId) restoreBlockHighlight(hoveredBlockId);
          hoveredBlockId = validFxId;
          if (hoveredBlockId) {
            const inst = blockMap.get(hoveredBlockId);
            if (inst) {
              const isSelected = selectedFxIdRef.current === hoveredBlockId;
              applyInstanceHighlight(inst, isSelected ? 'fx_selected' : 'fx_hover');
            }
          }
        }
        renderer.domElement.style.cursor = validFxId ? 'pointer' : 'grab';
        return;
      }

      if (modeRef.current !== 'builder' || displayPureRef.current) {
        ghost.group.visible = false;
        if (hoveredBlockId) {
          restoreBlockHighlight(hoveredBlockId);
          hoveredBlockId = null;
        }
        renderer.domElement.style.cursor = 'grab';
        return;
      }

      const { hitBlockId, placePos, placeRot, snapLocked } = resolveVoxelTarget(clientX, clientY);

      if (eraserModeRef.current) {
        ghost.group.visible = false;
        if (hoveredBlockId !== hitBlockId) {
          if (hoveredBlockId) restoreBlockHighlight(hoveredBlockId);
          hoveredBlockId = hitBlockId;
          if (hoveredBlockId) {
            const inst = blockMap.get(hoveredBlockId);
            if (inst) applyInstanceHighlight(inst, 'eraser');
          }
        }
        renderer.domElement.style.cursor = hitBlockId ? 'not-allowed' : 'grab';
      } else if (selectModeRef.current) {
        ghost.group.visible = false;
        if (hoveredBlockId !== hitBlockId) {
          if (hoveredBlockId) restoreBlockHighlight(hoveredBlockId);
          hoveredBlockId = hitBlockId;
          if (hoveredBlockId) {
            const inst = blockMap.get(hoveredBlockId);
            if (inst) {
              const isSelected = selectedIdSetRef.current.has(hoveredBlockId);
              applyInstanceHighlight(inst, isSelected ? 'selected' : 'select_hover');
            }
          }
        }
        renderer.domElement.style.cursor = hitBlockId ? 'pointer' : 'grab';
      } else {
        if (hoveredBlockId) {
          restoreBlockHighlight(hoveredBlockId);
          hoveredBlockId = null;
        }
        if (placePos) {
          ghost.group.visible = true;
          ghost.setSnapLock(snapLocked);
          ghost.group.position.set(placePos[0], placePos[1], placePos[2]);
          ghost.group.rotation.order = 'YXZ';
          ghost.group.rotation.set(placeRot[0], placeRot[1], placeRot[2]);
          renderer.domElement.style.cursor = 'crosshair';
        } else {
          ghost.group.visible = false;
          renderer.domElement.style.cursor = 'grab';
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      wakeDemandFnRef.current?.();
      activePointers.add(e.pointerId);
      if (activePointers.size > 1) {
        multiTouchGesture = true;
        return;
      }
      if (e.isPrimary) {
        multiTouchGesture = false;
        pointerDownState = {
          x: e.clientX,
          y: e.clientY,
          time: performance.now(),
          pointerId: e.pointerId,
        };
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      wakeDemandFnRef.current?.();
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        multiTouchGesture = false;
        isOrbiting = false;
      }
    };

    let displayTapTracker: DoubleTapTrackerState = { lastTime: 0, lastX: 0, lastY: 0 };
    let lastDoubleTapAt = 0;

    const onPointerUp = (e: PointerEvent) => {
      wakeDemandFnRef.current?.();
      activePointers.delete(e.pointerId);
      const wasMulti = multiTouchGesture;
      if (activePointers.size === 0) {
        multiTouchGesture = false;
        isOrbiting = false;
      }

      if (displayPureRef.current) {
        if (!wasMulti && e.isPrimary && e.pointerId === pointerDownState.pointerId) {
          const now = performance.now();
          const moveDist = Math.hypot(e.clientX - pointerDownState.x, e.clientY - pointerDownState.y);
          const duration = now - pointerDownState.time;
          const res = evaluateDoubleTap(
            displayTapTracker,
            e.clientX,
            e.clientY,
            now,
            moveDist,
            duration
          );
          displayTapTracker = res.next;
          if (res.triggered) {
            lastDoubleTapAt = now;
            callbacksRef.current.onCanvasDoubleTap?.();
          }
        }
        return;
      }
      if (wasMulti || !e.isPrimary || e.pointerId !== pointerDownState.pointerId) return;

      const moveDist = Math.hypot(e.clientX - pointerDownState.x, e.clientY - pointerDownState.y);
      const duration = performance.now() - pointerDownState.time;
      if (moveDist >= 8 || duration >= 250) return;

      if (modeRef.current === 'fx_setup') {
        updatePointer(e.clientX, e.clientY);
        raycaster.setFromCamera(_pointer, camera);
        const hits = raycaster.intersectObjects(hitBoxesCache, false);
        const rawHitId = hits.length > 0 ? (hits[0].object.userData.blockId as string) : null;
        const hitInst = rawHitId ? blockMap.get(rawHitId) : null;
        if (hitInst && isCalibratableType(hitInst.data.type)) {
          callbacksRef.current.onSelectFxBlock?.(rawHitId);
        } else {
          callbacksRef.current.onSelectFxBlock?.(null);
        }
        return;
      }

      if (modeRef.current !== 'builder' || isGizmoDragging) return;

      const { hitBlockId, placePos, placeRot } = resolveVoxelTarget(e.clientX, e.clientY);
      const isHitLocked = (() => {
        if (!hitBlockId || !layerLocksRef.current) return false;
        const inst = blockMap.get(hitBlockId);
        if (!inst) return false;
        return Boolean(layerLocksRef.current[classifyBlockLayer(inst.data.type)]);
      })();

      if (eraserModeRef.current) {
        if (hitBlockId && !isHitLocked) {
          callbacksRef.current.onDeleteBlock(hitBlockId);
        }
        return;
      }

      if (selectModeRef.current) {
        if (hitBlockId && !isHitLocked) {
          callbacksRef.current.onToggleSelectBlock(hitBlockId);
        }
        return;
      }

      if (placePos) {
        callbacksRef.current.onPlaceBlock(
          placePos[0],
          placePos[1],
          placePos[2],
          placeRot[0],
          placeRot[1],
          placeRot[2]
        );
      }
    };

    let pendingHoverX = 0;
    let pendingHoverY = 0;
    let hoverRafId = 0;
    const flushHover = () => {
      hoverRafId = 0;
      if (
        isOrbiting ||
        activePointers.size > 0 ||
        multiTouchGesture ||
        performance.now() < wheelPauseUntil
      ) {
        ghost.group.visible = false;
        return;
      }
      updateHoverVisuals(pendingHoverX, pendingHoverY);
    };

    const onPointerMove = (e: PointerEvent) => {
      wakeDemandFnRef.current?.();
      if (
        isOrbiting ||
        e.pointerType === 'touch' ||
        activePointers.size > 0 ||
        multiTouchGesture ||
        performance.now() < wheelPauseUntil
      ) {
        ghost.group.visible = false;
        return;
      }
      pendingHoverX = e.clientX;
      pendingHoverY = e.clientY;
      if (!hoverRafId) {
        hoverRafId = window.requestAnimationFrame(flushHover);
      }
    };

    const onWheel = () => {
      wakeDemandFnRef.current?.();
      wheelPauseUntil = performance.now() + 180;
      ghost.group.visible = false;
    };

    const onDblClick = () => {
      wakeDemandFnRef.current?.();
      if (!displayPureRef.current) return;
      const now = performance.now();
      if (now - lastDoubleTapAt < 250) return;
      lastDoubleTapAt = now;
      displayTapTracker = { lastTime: 0, lastX: 0, lastY: 0 };
      callbacksRef.current.onCanvasDoubleTap?.();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('dblclick', onDblClick);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

    let contextLost = false;
    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
      startLoop();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    if (!isSoftwareGl) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // Non-fatal; shaders will compile on demand
      }
    }

    const orientTimers: number[] = [];
    const handleResize = () => {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width || container.clientWidth || window.innerWidth));
      const h = Math.max(1, Math.round(rect.height || container.clientHeight || window.innerHeight));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      composer?.setSize(w, h);
      const bloomResFactor = 0.5 * deviceProfile.bloomResolutionScale;
      bloomPass?.resolution.set(
        Math.max(1, Math.floor(w * bloomResFactor)),
        Math.max(1, Math.floor(h * bloomResFactor))
      );
      wakeDemandFnRef.current?.();
    };
    const handleOrientationResize = () => {
      handleResize();
      orientTimers.push(window.setTimeout(handleResize, 60));
      orientTimers.push(window.setTimeout(handleResize, 260));
    };
    resizeFnRef.current = handleResize;
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientationResize);
    document.addEventListener('fullscreenchange', handleOrientationResize);
    window.visualViewport?.addEventListener('resize', handleResize);

    let frameId = 0;
    let idleWakeTimerId = 0;
    let awakeUntilMs = performance.now() + deviceProfile.idleSleepDelayMs;
    let loopRunning = false;
    let disposed = false;
    const clock = new THREE.Clock();
    let showTime = 0;
    let cinemaWasActive = false;
    let cinemaTime = 0;
    let cinemaBlend = 0;
    const cinemaPosCurrent = new THREE.Vector3();
    const cinemaLookCurrent = new THREE.Vector3();
    const effectiveConsoleState: ConsoleState = { ...consoleRef.current };
    let lastSyncedCamSeq = consoleRef.current.camPresetSeq ?? 0;
    let lastDropSeq = consoleRef.current.heavyDropSeq ?? 0;
    let dropPunchTimer = 0;
    const shakeOffset = new THREE.Vector3();
    let shakeApplied = false;

    const laserModelTotals = new Map<string, number>();
    const laserModelCursor = new Map<string, number>();
    const _blinderTint = new THREE.Color();

    // Adaptive FPS guard: steps DPR / bloom down smoothly on lower-power devices when sustained <28fps
    let prevPerfMs = performance.now();
    let avgFrameMs = 16.7;
    let slowStreak = 0;
    let fastStreak = 0;
    let dprDowngraded = false;
    let adaptiveBloomBypass = false;
    let lastReportedBpm = -1;
    let lastBpmReportMs = 0;

    const handleDemandWake = () => {
      awakeUntilMs = performance.now() + deviceProfile.idleSleepDelayMs;
      if (idleWakeTimerId) {
        window.clearTimeout(idleWakeTimerId);
        idleWakeTimerId = 0;
      }
      if (!loopRunning && !disposed && !pausedRef.current && !contextLost) {
        resumeLoopFnRef.current?.();
      }
    };
    wakeDemandFnRef.current = handleDemandWake;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as Partial<WebGL2RenderingContext> | null;
      if (!gl || typeof gl.fenceSync !== 'function' || typeof gl.SYNC_GPU_COMMANDS_COMPLETE !== 'number') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush?.();
      const poll = () => {
        if (disposed || contextLost) {
          gl.deleteSync?.(sync);
          return;
        }
        const state = gl.getSyncParameter?.(sync, gl.SYNC_STATUS!);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync?.(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed || pausedRef.current || contextLost) {
        loopRunning = false;
        return;
      }
      loopRunning = true;

      const nowPerfMs = performance.now();
      const rawDeltaMs = nowPerfMs - prevPerfMs;
      prevPerfMs = nowPerfMs;
      if (rawDeltaMs > 0 && rawDeltaMs < 160) {
        avgFrameMs = avgFrameMs * 0.9 + rawDeltaMs * 0.1;
        if (avgFrameMs > 35) {
          slowStreak++;
          fastStreak = 0;
          if (slowStreak > 45 && !dprDowngraded && !isSoftwareGl && activePixelRatio > 0.85) {
            dprDowngraded = true;
            slowStreak = 0;
            activePixelRatio = Math.min(0.82, activePixelRatio * 0.72);
            renderer.setPixelRatio(activePixelRatio);
            composer?.setPixelRatio(activePixelRatio);
            handleResize();
          } else if (slowStreak > 60 && dprDowngraded && !adaptiveBloomBypass) {
            adaptiveBloomBypass = true;
            slowStreak = 0;
          }
        } else if (avgFrameMs < 20) {
          slowStreak = 0;
          fastStreak++;
          if (fastStreak > 180 && adaptiveBloomBypass) {
            adaptiveBloomBypass = false;
            fastStreak = 0;
          }
        } else {
          slowStreak = Math.max(0, slowStreak - 1);
          fastStreak = 0;
        }
      }

      const delta = Math.min(0.05, clock.getDelta());
      const cState = liveConsolePropRef.current?.current ?? consoleRef.current;

      // Remove previous frame's bass shake offset before updating camera/OrbitControls so zero drift occurs
      if (shakeApplied) {
        camera.position.sub(shakeOffset);
        shakeApplied = false;
      }

      // Sync remote camera angle selection from Console -> Stage Display in real time
      const incomingCamSeq = cState.camPresetSeq ?? 0;
      if (incomingCamSeq !== lastSyncedCamSeq) {
        lastSyncedCamSeq = incomingCamSeq;
        if (
          !cState.cinemaOrbit &&
          cState.activeCamPreset &&
          CAMERA_PRESETS[cState.activeCamPreset]
        ) {
          const preset = CAMERA_PRESETS[cState.activeCamPreset];
          cameraGoalRef.current = {
            active: true,
            pos: preset.position,
            target: preset.target,
          };
        }
      }

      const effSens = cState.autoDjEnabled
        ? cState.autoDjSensitivity ?? cState.beatSensitivity
        : cState.beatSensitivity;
      audioEngineRef.current.setBeatSensitivity(effSens);
      const remoteAudioSnap = remoteAudioPropRef.current?.current;
      const audioMetrics =
        remoteAudioSnap && performance.now() - remoteAudioSnap.receivedAt < 400
          ? remoteAudioSnap.metrics
          : audioEngineRef.current.getMetrics(delta);
      callbacksRef.current.onAudioMetricsFrame(audioMetrics);

      if (cState.autoDjEnabled) {
        const bpmNow = audioMetrics.detectedBpm ?? 0;
        if (bpmNow !== lastReportedBpm && nowPerfMs - lastBpmReportMs >= 300) {
          lastReportedBpm = bpmNow;
          lastBpmReportMs = nowPerfMs;
          callbacksRef.current.onAutoDjBpmChange?.(bpmNow);
        }
        if (cState.autoDjDropMacrosEnabled !== false && audioMetrics.dropDetected) {
          callbacksRef.current.onAutoDjDrop?.();
        }
      }

      // Advance show clock by SPEED fader + live Auto-DJ beat/bass acceleration
      const autoDjSpeedMult = cState.autoDjEnabled
        ? 0.52 +
          audioMetrics.bass * 1.35 +
          audioMetrics.beatPulse * 1.4 +
          (audioMetrics.detectedBpm ? (audioMetrics.detectedBpm / 128) * 0.38 : 0)
        : 1.0;
      const baseSpeed = cState.autoDjEnabled
        ? Math.max(0.32, cState.movementSpeed * 2.2)
        : cState.movementSpeed * 2.2;
      showTime += delta * baseSpeed * autoDjSpeedMult;
      const elapsed = showTime;
      const wallNow = performance.now() * 0.001;

      // Live Calibration Beam Preview while inside 2. FX SETUP (local & synced to Stage Display)
      const inFxPreview =
        (!displayPureRef.current && modeRef.current === 'fx_setup') ||
        Boolean(cState.calibrationPreview);
      const activeOutput = (cState.masterPower || inFxPreview) && !cState.momentaryBlackoutHold;
      Object.assign(effectiveConsoleState, cState);
      if (inFxPreview && !cState.masterPower) {
        effectiveConsoleState.masterPower = true;
        effectiveConsoleState.masterDimmer = Math.max(0.82, cState.masterDimmer);
        effectiveConsoleState.hazeDensity = Math.max(0.45, cState.hazeDensity);
        effectiveConsoleState.momentaryBlackoutHold = false;
        if (effectiveConsoleState.laserPattern === 'blackout') {
          effectiveConsoleState.laserPattern = 'fan';
        }
      }
      const fakeoutScale = cState.fakeoutHold ? 0.05 : 1.0;
      if (cState.fakeoutHold && effectiveConsoleState.masterDimmer > 0.01) {
        effectiveConsoleState.masterDimmer = Math.max(
          0.025,
          effectiveConsoleState.masterDimmer * 0.05
        );
      }

      // Builder Mode Work-Light + Config FX & Rig Studio Illumination:
      // Ensures trusses, fixtures, LEDs & scenic pieces remain clearly readable in Config/Rig mode even if Master Power is ON or OFF.
      const inFxSetupMode = !displayPureRef.current && modeRef.current === 'fx_setup';
      const workActive =
        inFxSetupMode ||
        (!displayPureRef.current &&
          !cState.masterPower &&
          modeRef.current === 'builder' &&
          workLightRef.current);
      const workIntensity = inFxSetupMode ? (cState.masterPower ? 0.28 : 0.56) : 0.6;
      workHemi.intensity = workActive ? workIntensity : 0.0;
      workKey.intensity = workActive ? workIntensity * 0.9 : 0.0;
      scene.environmentIntensity = workActive ? Math.max(0.36, workIntensity * 0.95) : activeOutput ? 0.22 : 0.12;

      // Update Audience Laser Safety Horizon plane in Config FX & Rig mode
      safetyHorizonGroup.visible = inFxSetupMode && Boolean(cState.laserSafetyEnabled);
      if (safetyHorizonGroup.visible) {
        safetyHorizonGroup.position.y = Math.max(0.5, Math.min(5.0, cState.laserSafetyHeight ?? 1.8));
      }

      // Live Dynamic Arena Floor Surface & Sky Atmosphere Mood sync
      const targetFloor: ArenaFloorId = cState.floorPreset ?? 'arena_marley';
      if (targetFloor !== appliedFloorPreset) {
        appliedFloorPreset = targetFloor;
        stageEnv.applyFloorPreset(targetFloor);
      }
      const targetSky: ArenaSkyMoodId = cState.skyMood ?? 'night';
      const activeSkyMood = getArenaSkyMood(targetSky);
      if (targetSky !== appliedSkyMood) {
        appliedSkyMood = targetSky;
        stageEnv.applySkyMood(targetSky);
        skyAmbientHemi.color.setHex(activeSkyMood.ambientSkyHex);
        skyAmbientHemi.groundColor.setHex(activeSkyMood.ambientGroundHex);
      }
      const bgTargetHex = workActive && targetSky === 'night' ? activeSkyMood.workLightBgHex : activeSkyMood.bgHex;
      if (scene.background instanceof THREE.Color) {
        scene.background.setHex(bgTargetHex);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(targetSky === 'night' && workActive ? activeSkyMood.workLightBgHex : activeSkyMood.fogHex);
        scene.fog.density = activeSkyMood.fogBaseDensity + effectiveConsoleState.hazeDensity * 0.0165;
      }
      skyAmbientHemi.intensity = workActive
        ? Math.max(activeSkyMood.ambientIntensity, 0.24)
        : targetSky === 'night'
          ? Math.max(activeSkyMood.ambientIntensity, 0.14)
          : Math.max(activeSkyMood.ambientIntensity, 0.36);
      stageEnv.update(elapsed);

      const canCinemaOrbit = Boolean(cState.cinemaOrbit);
      const fpvActive = Boolean(cState.fpvDroneCam) && !canCinemaOrbit;

      if (canCinemaOrbit) {
        ghost.group.visible = false;
        if (fpvWasActive) fpvWasActive = false;
        if (!cinemaWasActive) {
          cinemaWasActive = true;
          cinemaTime = 0;
          cinemaBlend = 0;
          cinemaPosCurrent.copy(camera.position);
          cinemaLookCurrent.copy(controls.target);
          cameraGoalRef.current.active = false;
          controls.enabled = false;
        }

        cinemaTime += delta;
        cinemaBlend = Math.min(1, cinemaBlend + delta * 0.55);

        const anchors = stageAnchorsRef.current;
        _cinemaAnchorsTmp.stageCenter[0] = anchors.stageCenter[0];
        _cinemaAnchorsTmp.stageCenter[1] = anchors.stageCenter[1];
        _cinemaAnchorsTmp.stageCenter[2] = anchors.stageCenter[2];
        _cinemaAnchorsTmp.djFocus[0] = anchors.djFocus[0];
        _cinemaAnchorsTmp.djFocus[1] = anchors.djFocus[1];
        _cinemaAnchorsTmp.djFocus[2] = anchors.djFocus[2];

        evaluateCinemaPathPose(
          cState.cinemaPath,
          cinemaTime,
          _cinemaAnchorsTmp,
          _cinemaPoseOut
        );

        _camTargetPos.set(
          _cinemaPoseOut.pos[0],
          _cinemaPoseOut.pos[1],
          _cinemaPoseOut.pos[2]
        );
        _camTargetLook.set(
          _cinemaPoseOut.look[0],
          _cinemaPoseOut.look[1],
          _cinemaPoseOut.look[2]
        );

        // Exponential damping ramps smoothly from entry pose -> custom Cinema Path flight (zero OrbitControls fighting = zero jitter)
        const followLambda = THREE.MathUtils.lerp(
          1.6,
          _cinemaPoseOut.followLambda,
          cinemaBlend
        );
        cinemaPosCurrent.x = THREE.MathUtils.damp(cinemaPosCurrent.x, _camTargetPos.x, followLambda, delta);
        cinemaPosCurrent.y = THREE.MathUtils.damp(cinemaPosCurrent.y, _camTargetPos.y, followLambda, delta);
        cinemaPosCurrent.z = THREE.MathUtils.damp(cinemaPosCurrent.z, _camTargetPos.z, followLambda, delta);

        cinemaLookCurrent.x = THREE.MathUtils.damp(cinemaLookCurrent.x, _camTargetLook.x, followLambda, delta);
        cinemaLookCurrent.y = THREE.MathUtils.damp(cinemaLookCurrent.y, _camTargetLook.y, followLambda, delta);
        cinemaLookCurrent.z = THREE.MathUtils.damp(cinemaLookCurrent.z, _camTargetLook.z, followLambda, delta);

        camera.position.copy(cinemaPosCurrent);
        camera.lookAt(cinemaLookCurrent);
      } else if (fpvActive) {
        ghost.group.visible = false;
        if (!fpvWasActive) {
          fpvWasActive = true;
          cameraGoalRef.current.active = false;
          controls.enabled = false;
        }
        // Smooth cinematic FPV drone figure-8 swoop diving over the audience pit & stage wings
        const ft = elapsed * 0.48;
        const dx = Math.sin(ft) * 14.5;
        const dy = 5.4 + Math.sin(ft * 2.0) * 3.1 + Math.cos(ft * 0.7) * 1.1;
        const dz = 11.2 + Math.cos(ft * 2.0) * 5.8;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, dx, 2.8, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, dy, 2.8, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, dz, 2.8, delta);
        const lx = Math.sin(ft * 0.5) * 2.4;
        const ly = 2.6 + Math.sin(ft * 1.3) * 0.6;
        controls.target.set(lx, ly, -1.8);
        camera.lookAt(controls.target);
      } else {
        if (cinemaWasActive) {
          cinemaWasActive = false;
          controls.target.copy(cinemaLookCurrent);
          controls.enabled = true;
          controls.update();
        }
        if (fpvWasActive) {
          fpvWasActive = false;
          controls.enabled = true;
          controls.update();
        }

        // Live Broadcast Multi-Cam Auto-Cut Switcher
        if (cState.multiCamAuto) {
          autoCamTimer += delta;
          if (autoCamTimer >= 5.5) {
            autoCamTimer = 0;
            autoCamCurrent = selectNextAutoCamPreset(autoCamCurrent, 1);
            const preset = CAMERA_PRESETS[autoCamCurrent];
            if (preset) {
              cameraGoalRef.current = {
                active: true,
                pos: [...preset.position] as [number, number, number],
                target: [...preset.target] as [number, number, number],
              };
            }
          }
        } else {
          autoCamTimer = 0;
        }

        if (cameraGoalRef.current.active) {
          _camTargetPos.set(...cameraGoalRef.current.pos);
          _camTargetLook.set(...cameraGoalRef.current.target);

          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 5.5, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 5.5, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 5.5, delta);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, _camTargetLook.x, 5.5, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _camTargetLook.y, 5.5, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _camTargetLook.z, 5.5, delta);

          if (
            camera.position.distanceToSquared(_camTargetPos) < 0.004 &&
            controls.target.distanceToSquared(_camTargetLook) < 0.004
          ) {
            cameraGoalRef.current.active = false;
          }
        }

        controls.update();
      }

      // Subwoofer Bass Camera Shake & Heavy Drop Bass Punch
      const curDropSeq = cState.heavyDropSeq ?? 0;
      if (curDropSeq !== lastDropSeq) {
        lastDropSeq = curDropSeq;
        dropPunchTimer = 0.55;
      } else if (dropPunchTimer > 0) {
        dropPunchTimer = Math.max(0, dropPunchTimer - delta);
      }

      const bassShakeTrigger =
        Boolean(cState.bassShakeEnabled) &&
        activeOutput &&
        !cState.fakeoutHold &&
        (cState.laserOverdriveHold ||
          cState.cryoBurst ||
          cState.flamesBurst ||
          cState.flameCannonHold ||
          dropPunchTimer > 0);
      if (bassShakeTrigger) {
        const punchAmt = dropPunchTimer > 0 ? (dropPunchTimer / 0.55) * 0.17 : 0;
        const sustainAmt =
          (cState.laserOverdriveHold ? 0.05 : 0) +
          (cState.flamesBurst ? 0.06 : 0) +
          (cState.flameCannonHold ? 0.08 : 0) +
          (cState.cryoBurst ? 0.04 : 0);
        const shakeMag = Math.min(0.22, punchAmt + sustainAmt);
        shakeOffset.set(
          (Math.sin(wallNow * 53.0) * 0.75 + Math.cos(wallNow * 31.0) * 0.25) * shakeMag,
          (Math.sin(wallNow * 67.0) * 0.9 + Math.cos(wallNow * 41.0) * 0.3) * shakeMag,
          Math.cos(wallNow * 47.0) * 0.45 * shakeMag
        );
        camera.position.add(shakeOffset);
        shakeApplied = true;
      }

      const laserPalId = cState.laserColorPalette;
      const laserDualSplit = cState.laserDualSplit ?? cState.dualColorSplit;
      if (laserPalId) {
        if (laserPalId === 'rainbow') {
          const h1 = (elapsed * (0.14 * cState.rainbowSpeed)) % 1;
          const h2 = laserDualSplit ? (h1 + 0.45) % 1 : h1;
          _laserPrimary.setHSL(h1, 1.0, 0.54);
          _laserSecondary.setHSL(h2, 1.0, 0.54);
        } else {
          const bank = LASER_COLOR_BANKS[laserPalId] ?? LASER_COLOR_BANKS.cyber_cyan;
          _laserPrimary.set(bank.primary);
          _laserSecondary.set(laserDualSplit ? bank.secondary : bank.primary);
        }
      } else if (cState.colorPalette === 'rainbow') {
        const h1 = (elapsed * (0.14 * cState.rainbowSpeed)) % 1;
        const h2 = laserDualSplit ? (h1 + 0.45) % 1 : h1;
        _laserPrimary.setHSL(h1, 1.0, 0.54);
        _laserSecondary.setHSL(h2, 1.0, 0.54);
      } else if (cState.colorPalette === 'custom') {
        _laserPrimary.set(cState.customColor || '#00f0ff');
        if (laserDualSplit) {
          _laserSecondary.set(cState.secondaryCustomColor || '#ff1ead');
        } else {
          _laserSecondary.copy(_laserPrimary);
        }
      } else {
        const palette = COLOR_PALETTES[cState.colorPalette] ?? COLOR_PALETTES.cyan;
        _laserPrimary.set(palette.primary);
        _laserSecondary.set(laserDualSplit ? palette.secondary : palette.primary);
      }

      const lightPalId = cState.lightColorPalette ?? 'pure_white';
      if (lightPalId === 'color_chase') {
        const lh1 = (elapsed * (0.22 * (0.55 + cState.movementSpeed))) % 1;
        const lh2 = (lh1 + 0.38) % 1;
        _lightPrimary.setHSL(lh1, 0.95, 0.56);
        _lightSecondary.setHSL(lh2, 0.95, 0.56);
      } else {
        const lBank = LIGHT_COLOR_BANKS[lightPalId] ?? LIGHT_COLOR_BANKS.pure_white;
        _lightPrimary.set(lBank.primary);
        _lightSecondary.set(lBank.secondary);
      }

      const ledPalId = cState.ledColorPalette ?? 'original';
      if (ledPalId === 'rgb_spectrum') {
        const eh1 = (elapsed * 0.2) % 1;
        const eh2 = (eh1 + 0.42) % 1;
        _ledPrimary.setHSL(eh1, 0.95, 0.55);
        _ledSecondary.setHSL(eh2, 0.95, 0.55);
      } else {
        const ledBank = LED_COLOR_BANKS[ledPalId] ?? LED_COLOR_BANKS.original;
        _ledPrimary.set(ledBank.primary);
        _ledSecondary.set(ledBank.secondary);
      }

      laserModelTotals.clear();
      laserModelCursor.clear();
      let moverCount = 0;
      let blinderCount = 0;
      let pixelBarCount = 0;
      let hybridStrobeCount = 0;
      let kineticCount = 0;
      let hasMadrixController = false;
      let flameCount = 0;
      let flameSumX = 0;
      let flameSumY = 0;
      let flameSumZ = 0;
      let flameCannonCount = 0;
      let flameCannonSumX = 0;
      let flameCannonSumY = 0;
      let flameCannonSumZ = 0;
      let ledWallCount = 0;
      let ledWallSumX = 0;
      let ledWallSumY = 0;
      let ledWallSumZ = 0;
      for (const inst of blockMap.values()) {
        const t = inst.data.type;
        if (isProLaserType(t)) {
          laserModelTotals.set(t, (laserModelTotals.get(t) ?? 0) + 1);
        } else if (
          t === 'beam_mover' ||
          t === 'wash_mover' ||
          t === 'gyro_orb_mover' ||
          (isExpandedLightingFxType(t) && isExpandedMoverFixture(t))
        ) moverCount++;
        else if (t === 'blinder') blinderCount++;
        else if (isPixelBarType(t) || isExpandedLightingFxType(t)) pixelBarCount++;
        else if (isHybridStrobeType(t)) hybridStrobeCount++;
        else if (t === 'kinetic_winch' || t === 'kinetic_truss_tri') kineticCount++;
        else if (t === 'madrix_pixel_ctrl') hasMadrixController = true;
        else if (t === 'flame_jet') {
          flameCount++;
          flameSumX += inst.data.gx;
          flameSumY += inst.data.gy;
          flameSumZ += inst.data.gz;
        } else if (t === 'flame_cannon') {
          flameCannonCount++;
          flameCannonSumX += inst.data.gx;
          flameCannonSumY += inst.data.gy;
          flameCannonSumZ += inst.data.gz;
        } else if (isAnyLedWallType(t)) {
          ledWallCount++;
          ledWallSumX += inst.data.gx;
          ledWallSumY += inst.data.gy;
          ledWallSumZ += inst.data.gz;
        }
      }

      effectiveConsoleState.madrixActive = hasMadrixController;

      let mIdx = 0;
      let bIdx = 0;
      let pIdx = 0;
      let oIdx = 0;
      const ledTex = ledMediaRef.current.getTexture();
      const useLedMedia = ledCfgRef.current.useMedia;

      const pixelTotal = Math.max(1, pixelBarCount + hybridStrobeCount + kineticCount);

      const lightsActive =
        activeOutput &&
        ((cState.activeGroups.movingHeads &&
          (moverCount > 0 || pixelBarCount > 0 || hybridStrobeCount > 0 || kineticCount > 0)) ||
          (blinderCount > 0 && (cState.manualBlinderHold || cState.manualStrobeHold)));
      const ledActive = activeOutput && cState.activeGroups.ledWall && ledWallCount > 0;

      // Subtle 15% volumetric scatter tint for stage haze from active Stage Lights (rear LED wall stays un-tinted)
      _hazeScatterColor.copy(_smokeNeutralColor);
      if (lightsActive && effectiveConsoleState.masterDimmer > 0.01) {
        _hazeScatterColor.lerp(_lightPrimary, HAZE_SCATTER_FACTOR);
      }

      // Activate per-frame real-time 3D laser beam occlusion + surface hit-spot & bounce beam pools
      const occlusionEnabled = effectiveConsoleState.laserOcclusion !== false;
      beginLaserOcclusionFrame(occlusionEnabled, solidColliders, hitSpotPool, bounceBeamPool);

      const kineticWaveOn = Boolean(cState.kineticWaveActive) && activeOutput;
      const projMappingOn = Boolean(cState.projectionMapping) && activeOutput;

      for (const inst of blockMap.values()) {
        const t = inst.data.type;
        // Apply Builder Layer visibility smoothly
        if (layerVisRef.current) {
          const layerId = classifyBlockLayer(t);
          const vis = layerVisRef.current[layerId] !== false;
          if (inst.root.visible !== vis) inst.root.visible = vis;
          if (!vis) continue;
        } else if (!inst.root.visible) {
          inst.root.visible = true;
        }
        // Kinetic Winch Wave Height Automation on suspended/overhead fixtures
        if (
          kineticWaveOn &&
          (t === 'kinetic_winch' ||
            t === 'kinetic_truss_tri' ||
            t === 'kinetic_led_ring' ||
            t === 'laser_drone_pod' ||
            t === 'led_floating_cube' ||
            t === 'mirror_disco_ball' ||
            t === 'circular_halo_360' ||
            (inst.data.gy >= 3.2 && (t === 'truss_circle_ring' || t === 'truss_hex_pod' || t === 'truss_octa_ring')))
        ) {
          const dy = evaluateKineticWaveOffset(
            inst.data.gx,
            inst.data.gz,
            elapsed,
            effectiveConsoleState.movementSpeed,
            0.78,
            audioMetrics.bass
          );
          inst.root.position.y = Math.max(0.2, inst.data.gy + dy);
        } else if (kineticWaveWasActive) {
          inst.root.position.y = inst.data.gy;
        }
        if (isProLaserType(t)) {
          const cur = laserModelCursor.get(t) ?? 0;
          laserModelCursor.set(t, cur + 1);
          inst.update(
            elapsed,
            delta,
            effectiveConsoleState,
            audioMetrics,
            _laserPrimary,
            _laserSecondary,
            cur,
            laserModelTotals.get(t) ?? 1,
            ledTex,
            useLedMedia
          );
        } else if (
          t === 'beam_mover' ||
          t === 'wash_mover' ||
          t === 'gyro_orb_mover' ||
          (isExpandedLightingFxType(t) && isExpandedMoverFixture(t))
        ) {
          inst.update(
            elapsed,
            delta,
            effectiveConsoleState,
            audioMetrics,
            _lightPrimary,
            _lightSecondary,
            mIdx++,
            moverCount,
            ledTex,
            useLedMedia
          );
        } else if (t === 'blinder') {
          inst.update(
            elapsed,
            delta,
            effectiveConsoleState,
            audioMetrics,
            _lightPrimary,
            _lightSecondary,
            bIdx++,
            blinderCount,
            ledTex,
            useLedMedia
          );
        } else if (
          isPixelBarType(t) ||
          isHybridStrobeType(t) ||
          isExpandedLightingFxType(t) ||
          t === 'kinetic_winch' ||
          t === 'kinetic_truss_tri'
        ) {
          inst.update(
            elapsed,
            delta,
            effectiveConsoleState,
            audioMetrics,
            _lightPrimary,
            _lightSecondary,
            pIdx++,
            pixelTotal,
            ledTex,
            useLedMedia
          );
        } else if (isAnyLedWallType(t)) {
          inst.update(
            elapsed,
            delta,
            effectiveConsoleState,
            audioMetrics,
            _ledPrimary,
            _ledSecondary,
            oIdx++,
            ledWallCount || 1,
            ledTex,
            useLedMedia
          );
        } else if (t === 'dj_deck' || t === 'madrix_pixel_ctrl' || isControlSystemType(t)) {
          inst.update(
            elapsed,
            delta,
            effectiveConsoleState,
            audioMetrics,
            _djNeutralPrimary,
            _djNeutralSecondary,
            oIdx++,
            1,
            ledTex,
            useLedMedia
          );
        } else if (t === 'haze_machine') {
          inst.update(
            elapsed,
            delta,
            effectiveConsoleState,
            audioMetrics,
            _hazeScatterColor,
            _smokeNeutralColor,
            oIdx++,
            1,
            ledTex,
            useLedMedia
          );
        } else if (
          isStageScenicType(t) ||
          isExpandedStageDeckType(t) ||
          isRiggingHardwareType(t) ||
          isBonusProModel(t) ||
          t === 'aurora_cryo_gantry' ||
          t === 'plasma_spark_wheel'
        ) {
          inst.update(
            elapsed,
            delta,
            effectiveConsoleState,
            audioMetrics,
            _lightPrimary,
            _lightSecondary,
            oIdx++,
            1,
            ledTex,
            useLedMedia
          );
        } else if (t === 'laser_bounce_mirror') {
          inst.update(
            elapsed,
            delta,
            effectiveConsoleState,
            audioMetrics,
            _laserPrimary,
            _laserSecondary,
            oIdx++,
            1,
            ledTex,
            useLedMedia
          );
        } else {
          inst.update(
            elapsed,
            delta,
            effectiveConsoleState,
            audioMetrics,
            _smokeNeutralColor,
            _smokeNeutralColor,
            oIdx++,
            1,
            ledTex,
            useLedMedia
          );
        }

        // 3D Projection Mapping overlay onto major scenic monoliths
        if (isStageScenicType(t) && (projMappingOn || projectionMappingWasActive)) {
          inst.root.traverse((obj) => {
            if (!(obj as THREE.Mesh).isMesh) return;
            const mat = (obj as THREE.Mesh).material;
            if (!(mat instanceof THREE.MeshStandardMaterial)) return;
            if (projMappingOn) {
              if (!projMapOriginals.has(mat)) {
                projMapOriginals.set(mat, {
                  emissiveMap: mat.emissiveMap,
                  emissiveHex: mat.emissive.getHex(),
                  emissiveIntensity: mat.emissiveIntensity,
                });
              }
              if (ledTex && useLedMedia && mat.emissiveMap !== ledTex) {
                mat.emissiveMap = ledTex;
                mat.needsUpdate = true;
              }
              mat.emissive.copy(_ledPrimary).lerp(_ledSecondary, 0.5 + 0.5 * Math.sin(elapsed * 1.9 + inst.data.gx * 0.4));
              mat.emissiveIntensity = Math.max(0.42, (0.55 + audioMetrics.beatPulse * 0.55) * effectiveConsoleState.masterDimmer);
            } else {
              const orig = projMapOriginals.get(mat);
              if (orig) {
                if (mat.emissiveMap !== orig.emissiveMap) {
                  mat.emissiveMap = orig.emissiveMap;
                  mat.needsUpdate = true;
                }
                mat.emissive.setHex(orig.emissiveHex);
                mat.emissiveIntensity = orig.emissiveIntensity;
                projMapOriginals.delete(mat);
              }
            }
          });
        }
      }
      kineticWaveWasActive = kineticWaveOn;
      projectionMappingWasActive = projMappingOn;

      // Commit accumulated laser termination hit-spots & reflected bounce beams to GPU InstancedMeshes
      endLaserOcclusionFrame();

      // Update Batch-2 Pro Atmosphere FX (LED wristbands, waterfall pyro, streamers, balloons, venue shells, sunset cycle, gobos)
      const skyOverride = proAtmo.update(
        elapsed,
        delta,
        effectiveConsoleState,
        audioMetrics,
        lightsActive ? _lightPrimary : _laserPrimary,
        lightsActive ? _lightSecondary : _laserSecondary
      );
      if (skyOverride) {
        if (scene.background instanceof THREE.Color) {
          scene.background.setHex(skyOverride.bgHex);
        }
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(skyOverride.fogHex);
          scene.fog.density = 0.0042 + effectiveConsoleState.hazeDensity * 0.014;
        }
        skyAmbientHemi.color.setHex(skyOverride.ambientSkyHex);
        skyAmbientHemi.groundColor.setHex(skyOverride.ambientGroundHex);
        skyAmbientHemi.intensity = Math.max(skyOverride.ambientIntensity, workActive ? 0.35 : 0.16);
      }

      // Spatial 3D Distance Audio attenuation (air absorption lowpass + proximity gain)
      if (cState.spatialAudioEnabled) {
        const dist = camera.position.length();
        const sp = computeSpatialAudioParams(dist);
        audioEngine.setSpatialParams(sp.lowpassHz, sp.gainMul);
      } else {
        audioEngine.setSpatialParams(20000, 1);
      }

      // Strict color isolation: crowd wash/rim derives ONLY from Stage Lights or LED Wall (never Laser Color)
      if (lightsActive) {
        _crowdPrimary.copy(_lightPrimary);
        _crowdSecondary.copy(_lightSecondary);
      } else if (ledActive) {
        if ((ledPalId === 'original' || Boolean(ledTex?.userData?.isLiveVjStream)) && useLedMedia) {
          _crowdPrimary.copy(_smokeNeutralColor);
          _crowdSecondary.copy(_smokeNeutralColor);
        } else {
          _crowdPrimary.copy(_ledPrimary);
          _crowdSecondary.copy(_ledSecondary);
        }
      } else {
        _crowdPrimary.copy(_smokeNeutralColor);
        _crowdSecondary.copy(_smokeNeutralColor);
      }

      instancedBatcher.updateCrowd(wallNow, effectiveConsoleState, _crowdPrimary, _crowdSecondary);
      updateSharedHardwareLeds(effectiveConsoleState);

      const fxRes = arenaFx.update({
        delta,
        wallNow,
        viewportHeight: renderer.domElement.height || window.innerHeight * activePixelRatio,
        consoleState: effectiveConsoleState,
        fakeoutScale,
        stageLightColor: _lightPrimary,
        stageLightsActive: lightsActive,
      });

      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.density =
          activeSkyMood.fogBaseDensity +
          effectiveConsoleState.hazeDensity * 0.0165 +
          fxRes.smokeDensityBoost;
      }

      // Dynamic LED & Stage Light Bounce on overhead metallic trusses & crowd (low subtle intensity)
      if (activeOutput && effectiveConsoleState.masterDimmer > 0.01 && (lightsActive || ledActive)) {
        const bounceStrobeGate = cState.manualStrobeHold ? (Math.sin(wallNow * 44) > 0 ? 1.35 : 0.06) : 1.0;
        const ledHasTint =
          ledActive &&
          !((ledPalId === 'original' || Boolean(ledTex?.userData?.isLiveVjStream)) && useLedMedia);
        if (lightsActive && ledHasTint) {
          _bounceColor.copy(_ledPrimary).lerp(_lightPrimary, 0.55);
        } else if (lightsActive) {
          _bounceColor.copy(_lightPrimary);
        } else if (ledHasTint) {
          _bounceColor.copy(_ledPrimary);
        } else {
          _bounceColor.setHex(0x7cc4fa);
        }

        const bounceStrength = (ledActive ? 0.45 : 0) + (lightsActive ? 0.55 : 0);
        stageBounceHemi.color.copy(_bounceColor);
        stageBounceHemi.groundColor.setHex(0x04060a);
        stageBounceHemi.intensity =
          (0.11 + 0.14 * bounceStrength) *
          effectiveConsoleState.masterDimmer *
          bounceStrobeGate *
          fakeoutScale;

        focalTrussBounce.color.copy(_bounceColor);
        focalTrussBounce.position.set(
          ledWallCount > 0 ? ledWallSumX / ledWallCount : 0,
          6.2,
          ledWallCount > 0 ? ledWallSumZ / ledWallCount + 2.8 : -1.4
        );
        focalTrussBounce.intensity =
          (1.15 + 1.35 * bounceStrength) *
          effectiveConsoleState.masterDimmer *
          bounceStrobeGate *
          fakeoutScale;
      } else {
        stageBounceHemi.intensity = 0;
        focalTrussBounce.intensity = 0;
      }

      // Stage-to-crowd rim/wash spill + Warm Stage Flame Thrower point illumination
      if (activeOutput && effectiveConsoleState.masterDimmer > 0.01) {
        const strobeGate = cState.manualStrobeHold ? (Math.sin(wallNow * 44) > 0 ? 1.4 : 0.05) : 1.0;
        const ledSpill = ledActive ? 2.4 : 0.0;
        const moverSpill =
          cState.activeGroups.movingHeads &&
          (moverCount > 0 || pixelBarCount > 0 || hybridStrobeCount > 0 || kineticCount > 0)
            ? 2.8
            : 0.0;

        const hasBlinderWash =
          cState.manualBlinderHold ||
          ((blinderCount > 0 || hybridStrobeCount > 0) && cState.manualStrobeHold);
        const blinderIntensity = hasBlinderWash
          ? 16.0 * effectiveConsoleState.masterDimmer * strobeGate * fakeoutScale
          : blinderCount > 0
          ? 1.8 * effectiveConsoleState.masterDimmer * fakeoutScale
          : 0;
        const baseCrowdWash =
          (ledSpill + moverSpill) * effectiveConsoleState.masterDimmer * strobeGate * fakeoutScale;

        crowdStageWash.color.copy(_crowdPrimary);
        if (blinderIntensity > 0.01) {
          _blinderTint.copy(_lightPrimary);
          const blend = blinderIntensity / (baseCrowdWash + blinderIntensity);
          crowdStageWash.color.lerp(_blinderTint, blend);
        }
        crowdStageWash.position.set(cState.moverPanOffset * 4.5, 4.4, 1.8);
        crowdStageWash.intensity = baseCrowdWash + blinderIntensity;

        const flameJetActive = !deviceProfile.reducedPointLights && cState.flamesBurst && flameCount > 0;
        const cannonGlowActive = !deviceProfile.reducedPointLights && fxRes.flameCannonGlow > 0.02;
        if (flameJetActive || cannonGlowActive) {
          const flameFlicker =
            0.84 + 0.22 * Math.sin(wallNow * 34.0) + 0.1 * Math.cos(wallNow * 51.0);
          if (cannonGlowActive && flameCannonCount > 0) {
            flameWashLight.position.set(
              flameCannonSumX / flameCannonCount,
              flameCannonSumY / flameCannonCount + 3.2,
              flameCannonSumZ / flameCannonCount + 0.8
            );
          } else if (flameJetActive) {
            flameWashLight.position.set(
              flameSumX / flameCount,
              flameSumY / flameCount + 2.8,
              flameSumZ / flameCount + 0.8
            );
          } else {
            flameWashLight.position.set(0, 4.2, 0.8);
          }
          const cannonInt = fxRes.flameCannonGlow * 38.0;
          const jetInt = flameJetActive ? Math.min(34, 14 + flameCount * 2.4) : 0;
          flameWashLight.intensity =
            Math.max(jetInt, cannonInt) *
            effectiveConsoleState.masterDimmer *
            flameFlicker *
            fakeoutScale;
        } else {
          flameWashLight.intensity = 0;
        }
        if (ledActive && !deviceProfile.reducedPointLights) {
          if ((ledPalId === 'original' || Boolean(ledTex?.userData?.isLiveVjStream)) && useLedMedia) {
            ledWallBounce.color.copy(_smokeNeutralColor);
          } else {
            ledWallBounce.color.copy(_ledPrimary);
          }
          ledWallBounce.position.set(
            ledWallSumX / ledWallCount,
            Math.max(1.8, ledWallSumY / ledWallCount),
            ledWallSumZ / ledWallCount + 1.8
          );
          ledWallBounce.intensity =
            (3.2 + cState.ledBrightness * 2.4) *
            effectiveConsoleState.masterDimmer *
            strobeGate *
            fakeoutScale;
        } else {
          ledWallBounce.intensity = 0;
        }
      } else {
        crowdStageWash.intensity = 0;
        flameWashLight.intensity = 0;
        ledWallBounce.intensity = 0;
      }

      const inBuilderMode = modeRef.current === 'builder' && !displayPureRef.current;
      const useBloom =
        !adaptiveBloomBypass &&
        !inBuilderMode &&
        !isSoftwareGl &&
        deviceProfile.enableComposer &&
        composer !== null &&
        bloomPass !== null &&
        activeOutput &&
        effectiveConsoleState.masterDimmer > 0.01 &&
        (cState.bloomStrength > 0.02 ||
          cState.manualStrobeHold ||
          cState.manualBlinderHold ||
          cState.laserOverdriveHold ||
          cState.flamesBurst ||
          cState.flameCannonHold ||
          fxRes.flameCannonGlow > 0.02 ||
          fxRes.fireworkFlashBoost > 0.01);

      // Apply Graphics Quality tier adjustments clamped by hardware device profile (DPR, shadows, volumetric ground fog)
      const desiredTier = gfxQualityRef.current;
      const gfxPreset = GRAPHICS_QUALITY_PRESETS[desiredTier];
      if (appliedGfxTier !== desiredTier) {
        appliedGfxTier = desiredTier;
        if (!isSoftwareGl) {
          const nextDpr = Math.min(
            window.devicePixelRatio || 1,
            gfxPreset.maxDpr,
            deviceProfile.pixelRatio
          );
          const allowShadows =
            deviceProfile.tier !== 'low_mobile' && gfxPreset.enableShadows;
          activePixelRatio = nextDpr;
          renderer.setPixelRatio(nextDpr);
          composer?.setPixelRatio(nextDpr);
          renderer.shadowMap.enabled = allowShadows;
          renderer.shadowMap.type = THREE.PCFSoftShadowMap;
          stageShadowKey.castShadow = allowShadows;
          stageShadowKey.shadow.mapSize.set(gfxPreset.shadowMapSize, gfxPreset.shadowMapSize);
          stageEnv.floorTarget.receiveShadow = allowShadows;
        }
      }

      // Update soft drifting volumetric ground fog tinted by primary / secondary stage lights
      const showLive = cState.masterPower && !cState.momentaryBlackoutHold;
      if (gfxPreset.enableGroundFog && cState.hazeDensity > 0.05 && showLive) {
        const hazeAmt = cState.hazeDensity * cState.masterDimmer * gfxPreset.groundFogOpacity;
        groundFogMeshA.visible = true;
        groundFogMeshB.visible = true;
        groundFogMeshA.position.x = Math.sin(elapsed * 0.22) * 3.8;
        groundFogMeshA.position.z = 4.5 + Math.cos(elapsed * 0.17) * 2.1;
        groundFogMatA.color.copy(_lightPrimary);
        groundFogMatA.opacity = Math.min(0.42, hazeAmt * (0.65 + audioMetrics.bass * 0.55));
        groundFogMeshB.position.x = Math.cos(elapsed * 0.19) * -4.2;
        groundFogMeshB.position.z = 7.5 + Math.sin(elapsed * 0.15) * 2.4;
        groundFogMatB.color.copy(_laserPrimary);
        groundFogMatB.opacity = Math.min(0.36, hazeAmt * 0.85 * (0.6 + audioMetrics.energy * 0.5));
      } else {
        groundFogMeshA.visible = false;
        groundFogMeshB.visible = false;
      }

      // Sync optional floating transparent Artist PNG/SVG Logo crest
      if (syncedLogoVersion !== customLogoVersionRef.current) {
        syncedLogoVersion = customLogoVersionRef.current;
        const logoAsset = getCustomLogoAsset();
        if (logoAsset) {
          logoPlaneMat.map = logoAsset.texture;
          logoPlaneMat.needsUpdate = true;
          const h = 3.0;
          const w = Math.max(2.2, Math.min(12.5, h * logoAsset.aspect));
          stageLogoMesh.scale.set(w / 7.2, h / 2.8, 1);
          stageLogoMesh.visible = true;
        } else {
          logoPlaneMat.map = null;
          stageLogoMesh.visible = false;
        }
      }
      if (stageLogoMesh.visible) {
        const logoPulse = showLive ? 1 + audioMetrics.beatPulse * 0.045 : 1;
        logoPlaneMat.opacity = showLive ? Math.min(1, 0.72 + cState.ledBrightness * 0.28) : 0.45;
        stageLogoMesh.position.y = 10.6 + Math.sin(elapsed * 1.1) * 0.12 * logoPulse;
      }

      // Attach / detach 3D Transform Gizmo for single-selected fixture in Builder Select Mode
      const shouldShowGizmo =
        gizmoEnabledRef.current &&
        modeRef.current === 'builder' &&
        selectModeRef.current &&
        selectedBlockIdsRef.current.length === 1;
      const targetGizmoId = shouldShowGizmo ? selectedBlockIdsRef.current[0] : null;
      if (targetGizmoId !== attachedGizmoId) {
        const targetInst = targetGizmoId ? blockMap.get(targetGizmoId) : undefined;
        const targetLocked =
          targetInst && layerLocksRef.current
            ? Boolean(layerLocksRef.current[classifyBlockLayer(targetInst.data.type)])
            : false;
        if (targetInst && targetInst.root.visible && !targetLocked) {
          transformControls.attach(targetInst.root);
          transformHelper.visible = true;
          attachedGizmoId = targetGizmoId;
        } else {
          transformControls.detach();
          transformHelper.visible = false;
          attachedGizmoId = null;
        }
      }

      if (bloomPass && useBloom) {
        const strobeGate = cState.manualStrobeHold ? (Math.sin(wallNow * 44) > 0 ? 0.22 : 0) : 0;
        const blinderBoost = cState.manualBlinderHold ? 0.18 : 0;
        const overdriveBoost = cState.laserOverdriveHold ? 0.22 : 0;
        const flameBloom =
          cState.flamesBurst || cState.flameCannonHold
            ? 0.16
            : fxRes.flameCannonGlow * 0.14;
        bloomPass.strength =
          (cState.bloomStrength +
            strobeGate +
            blinderBoost +
            overdriveBoost +
            flameBloom +
            fxRes.fireworkFlashBoost) *
          gfxPreset.bloomScale *
          fakeoutScale;
      }

      if (isSoftwareGl || !composer) {
        renderer.render(scene, camera);
      } else if (useBloom) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      // Handle queued HUD-free HD / 4K PNG snapshot immediately after render
      if (pendingSnapshot) {
        const req = pendingSnapshot;
        pendingSnapshot = null;
        const prevHelperVis = transformHelper.visible;
        transformHelper.visible = false;
        try {
          if (req.scale === 2 && !isSoftwareGl) {
            const origPr = renderer.getPixelRatio();
            const hiPr = Math.min(3, Math.max(origPr * 1.8, 2.2));
            renderer.setPixelRatio(hiPr);
            composer?.setPixelRatio(hiPr);
            if (composer && useBloom) composer.render();
            else renderer.render(scene, camera);
            const dataUrl = renderer.domElement.toDataURL('image/png');
            renderer.setPixelRatio(origPr);
            composer?.setPixelRatio(origPr);
            req.resolve(dataUrl);
          } else {
            if (prevHelperVis) {
              if (!isSoftwareGl && composer && useBloom) composer.render();
              else renderer.render(scene, camera);
            }
            req.resolve(renderer.domElement.toDataURL('image/png'));
          }
        } catch {
          req.resolve(null);
        } finally {
          transformHelper.visible = prevHelperVis;
        }
      }

      const keepLoopAwakeNow = shouldKeepLoopAwake({
        activeOutput,
        cinemaOrbit: canCinemaOrbit || fpvActive || Boolean(cState.multiCamAuto),
        cameraGoalActive: cameraGoalRef.current.active,
        isOrbiting,
        activePointerCount: activePointers.size,
        hasActiveFx:
          fxRes.flameCannonGlow > 0.01 ||
          fxRes.fireworkFlashBoost > 0.01 ||
          Boolean(
            cState.manualStrobeHold ||
              cState.manualBlinderHold ||
              cState.laserOverdriveHold ||
              cState.cryoBurst ||
              cState.flamesBurst ||
              cState.flameCannonHold ||
              cState.sparksBurst ||
              cState.kineticWaveActive ||
              cState.autoDjEnabled
          ),
        dropPunchTimer,
        audioPlaying: audioEngineRef.current.getIsPlaying?.() ?? false,
        ledVideoPlaying: Boolean(ledTex?.userData?.isLiveVjStream && useLedMedia),
        nowMs: nowPerfMs,
        awakeUntilMs,
      });

      if (isSoftwareGl) {
        afterDraw(tick);
      } else if (!keepLoopAwakeNow && !pendingSnapshot) {
        loopRunning = false;
        idleWakeTimerId = window.setTimeout(() => {
          idleWakeTimerId = 0;
          if (!disposed && !pausedRef.current && !contextLost && !loopRunning) {
            startLoop();
          }
        }, 160);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    const startLoop = () => {
      if (disposed || loopRunning || pausedRef.current) return;
      clock.getDelta();
      prevPerfMs = performance.now();
      if (isSoftwareGl) {
        tick();
      } else {
        loopRunning = true;
        frameId = requestAnimationFrame(tick);
      }
    };
    resumeLoopFnRef.current = startLoop;
    startLoop();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(hoverRafId);
      clearTimeout(frameId);
      if (idleWakeTimerId) {
        clearTimeout(idleWakeTimerId);
      }
      wakeDemandFnRef.current = null;
      unrotBoxCache.clear();
      for (const tid of orientTimers) window.clearTimeout(tid);
      resizeObserver.disconnect();
      resizeFnRef.current = null;
      syncVisualsFnRef.current = null;
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationResize);
      document.removeEventListener('fullscreenchange', handleOrientationResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('dblclick', onDblClick);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      for (const inst of blockMap.values()) inst.dispose();
      blockMap.clear();
      hitBoxesCache.length = 0;
      instancedBatcher.dispose();
      arenaFx.dispose();
      hitSpotPool.dispose();
      bounceBeamPool.dispose();
      proAtmo.dispose();
      solidColliders.length = 0;
      ghost.dispose();
      stageEnv.dispose();
      safetyPlaneGeo.dispose();
      safetyPlaneMat.dispose();
      safetyGrid.geometry.dispose();
      for (const m of safetyGridMats) m.dispose();
      safetyEdgeGeo.dispose();
      safetyEdgeMat.dispose();
      glowTexture.dispose();
      groundFogTex.dispose();
      groundFogGeo.dispose();
      groundFogMatA.dispose();
      groundFogMatB.dispose();
      logoPlaneGeo.dispose();
      logoPlaneMat.dispose();
      transformControls.detach();
      transformControls.dispose();
      if (canvasHandlePropRef.current?.current === canvasHandle) {
        canvasHandlePropRef.current.current = null;
      }
      envRT?.dispose();
      controls.dispose();
      composer?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={
        displayPureMode
          ? 'fixed inset-0 w-screen h-dvh bg-[#030305] touch-none overflow-hidden'
          : 'w-full h-full relative bg-[#030305] touch-none'
      }
      aria-label="3D Concert Production Stage Viewport"
    >
      {webglError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center p-6 bg-black/90 text-center">
          <div className="max-w-sm rounded-xl bg-[#0d1018] border border-rose-500/40 p-5 space-y-2">
            <p className="font-display text-sm font-bold text-white">3D Viewport Unavailable</p>
            <p className="text-xs text-slate-300">{webglError}</p>
          </div>
        </div>
      )}
    </div>
  );
};
