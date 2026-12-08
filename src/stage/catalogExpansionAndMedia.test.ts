import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  CATALOG_ITEMS,
  EXPANDED_LED_SCREEN_MODELS,
  EXPANDED_LIGHTING_FX_MODELS,
  EXPANDED_PRO_LASER_MODELS,
  EXPANDED_SCENIC_MODELS,
  EXPANDED_STAGE_DECK_MODELS,
  EXPANDED_TRUSS_TYPES,
  RIGGING_HARDWARE_MODELS,
  TRUSS_SUBMENU_ITEMS,
  getDefaultDmxGroup,
  isAnyLedWallType,
  isProLaserType,
  isStageScenicType,
  isTrussType,
  type VoxelBlock,
} from '../types/stage';
import { getFxSimpleTabForType } from './fxSetupHelpers';
import { buildExpandedTrussTemplate, getExpandedTrussDims, getExpandedTrussLocalPorts } from './trussExpansion';
import { getTrussLocalPorts } from './trussBuilders';
import { buildRiggingHardwareInstance, getRiggingHardwareDims } from './riggingExpansion';
import { buildExpandedScenicInstance, getExpandedScenicDims } from './scenicExpansion';
import {
  buildExpandedLedScreenInstance,
  buildExpandedStageDeckInstance,
  getExpandedLedScreenDims,
  getExpandedStageDeckDims,
} from './stageLedExpansion';
import { buildExpandedLaserInstance, getExpandedLaserDims, isCustomExpandedLaser } from './laserExpansion';
import { buildExpandedLightingFxInstance, getExpandedLightingFxDims } from './lightingFxExpansion';
import {
  DUAL_MEDIA_CHUNK_BYTES,
  LED_MEDIA_FILE_ACCEPT,
  classifyLedMediaFile,
  computeMediaChunkCount,
  formatMediaFileSize,
  inferVideoMimeType,
} from '../utils/ledMediaHelpers';

function makeBlock(type: VoxelBlock['type']): VoxelBlock {
  return {
    id: `test_${type}`,
    type,
    gx: 0,
    gy: 0,
    gz: 0,
    rotY: 0,
  };
}

test('exactly 15 new items exist in each of the 6 requested categories (90 total, unique IDs)', () => {
  assert.equal(EXPANDED_TRUSS_TYPES.length, 15, 'Truss should have 15 new items');
  assert.equal(RIGGING_HARDWARE_MODELS.length, 15, 'Rigging should have 15 new items');
  assert.equal(EXPANDED_PRO_LASER_MODELS.length, 15, 'Pro Lasers should have 15 new items');
  assert.equal(EXPANDED_LIGHTING_FX_MODELS.length, 15, 'Lighting & FX should have 15 new items');
  assert.equal(EXPANDED_SCENIC_MODELS.length, 15, 'Festival Scenic should have 15 new items');
  assert.equal(
    EXPANDED_LED_SCREEN_MODELS.length + EXPANDED_STAGE_DECK_MODELS.length,
    15,
    'Stage & LED should have 15 new items (10 LED + 5 stage decks)'
  );

  const allNew = [
    ...EXPANDED_TRUSS_TYPES,
    ...RIGGING_HARDWARE_MODELS,
    ...EXPANDED_PRO_LASER_MODELS,
    ...EXPANDED_LIGHTING_FX_MODELS,
    ...EXPANDED_SCENIC_MODELS,
    ...EXPANDED_LED_SCREEN_MODELS,
    ...EXPANDED_STAGE_DECK_MODELS,
  ];
  assert.equal(allNew.length, 90);
  assert.equal(new Set(allNew).size, 90, 'All 90 new IDs must be unique');

  const catalogByType = new Map(CATALOG_ITEMS.map((c) => [c.type, c]));
  for (const id of allNew) {
    assert.ok(catalogByType.has(id), `Missing CATALOG_ITEMS entry for ${id}`);
  }
});

test('all 15 new Festival Scenic items contain ZERO skulls', () => {
  const catalogByType = new Map(CATALOG_ITEMS.map((c) => [c.type, c]));
  for (const id of EXPANDED_SCENIC_MODELS) {
    assert.ok(isStageScenicType(id), `${id} must satisfy isStageScenicType`);
    assert.ok(!/skull/i.test(id), `${id} ID must not be a skull`);
    const item = catalogByType.get(id)!;
    assert.ok(!/skull/i.test(item.label), `${id} label must not contain skull`);
    assert.ok(!/skull/i.test(item.description), `${id} description must not contain skull`);
  }
});

test('all 15 new trusses have TRUSS_SUBMENU_ITEMS entries, snap ports, and non-empty merged geometry templates', () => {
  const submenuSet = new Set(TRUSS_SUBMENU_ITEMS.map((i) => i.type));
  for (const id of EXPANDED_TRUSS_TYPES) {
    assert.ok(isTrussType(id), `${id} must satisfy isTrussType`);
    assert.ok(submenuSet.has(id), `${id} missing from TRUSS_SUBMENU_ITEMS`);
    const dims = getExpandedTrussDims(id);
    assert.ok(dims.w > 0 && dims.h > 0 && dims.d > 0);
    const ports = getTrussLocalPorts(id);
    assert.ok(ports.length >= 2, `${id} must expose snap ports`);
    assert.deepEqual(ports, getExpandedTrussLocalPorts(id));
    const tmpl = buildExpandedTrussTemplate(id, `test_${id}`, makeBlock(id));
    assert.ok(tmpl.layers.length > 0, `${id} must produce at least one merged geometry layer`);
    for (const layer of tmpl.layers) {
      assert.ok(layer.geometry.attributes.position.count > 0);
      layer.geometry.dispose();
    }
  }
});

test('all new non-truss 3D builders instantiate with positive dims and dispose cleanly', () => {
  const dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);

  for (const id of RIGGING_HARDWARE_MODELS) {
    const d = getRiggingHardwareDims(id);
    assert.ok(d.w > 0 && d.h > 0 && d.d > 0);
    const inst = buildRiggingHardwareInstance(id, makeBlock(id));
    assert.ok(inst.root.children.length > 1);
    inst.dispose();
  }

  for (const id of EXPANDED_SCENIC_MODELS) {
    const d = getExpandedScenicDims(id);
    assert.ok(d.w > 0 && d.h > 0 && d.d > 0);
    const inst = buildExpandedScenicInstance(id, makeBlock(id));
    assert.ok(inst.root.children.length > 2);
    inst.dispose();
  }

  for (const id of EXPANDED_LED_SCREEN_MODELS) {
    assert.ok(isAnyLedWallType(id));
    assert.equal(getFxSimpleTabForType(id), 'led');
    const d = getExpandedLedScreenDims(id);
    assert.ok(d.w > 0 && d.h > 0 && d.d > 0);
    const inst = buildExpandedLedScreenInstance(id, makeBlock(id));
    assert.ok(inst.root.children.length > 2);
    inst.dispose();
  }

  for (const id of EXPANDED_STAGE_DECK_MODELS) {
    const d = getExpandedStageDeckDims(id);
    assert.ok(d.w > 0 && d.h > 0 && d.d > 0);
    const inst = buildExpandedStageDeckInstance(id, makeBlock(id));
    assert.ok(inst.root.children.length > 2);
    inst.dispose();
  }

  for (const id of EXPANDED_LIGHTING_FX_MODELS) {
    assert.equal(getFxSimpleTabForType(id), 'lights');
    const grp = getDefaultDmxGroup(id);
    assert.ok(['A', 'B', 'C', 'D'].includes(grp));
    const d = getExpandedLightingFxDims(id);
    assert.ok(d.w > 0 && d.h > 0 && d.d > 0);
    const inst = buildExpandedLightingFxInstance(id, makeBlock(id), dummyTex);
    assert.ok(inst.root.children.length > 2);
    inst.dispose();
  }

  for (const id of EXPANDED_PRO_LASER_MODELS) {
    assert.ok(isProLaserType(id));
    assert.equal(getFxSimpleTabForType(id), 'lasers');
    if (isCustomExpandedLaser(id)) {
      const d = getExpandedLaserDims(id);
      assert.ok(d.w > 0 && d.h > 0 && d.d > 0);
      const inst = buildExpandedLaserInstance(id, makeBlock(id), dummyTex);
      assert.ok(inst.root.children.length > 2);
      inst.dispose();
    }
  }

  dummyTex.dispose();
});

test('unlimited LED video upload helpers handle empty MIME types, diverse containers, and multi-GB files', () => {
  assert.ok(LED_MEDIA_FILE_ACCEPT.includes('.mp4'));
  assert.ok(LED_MEDIA_FILE_ACCEPT.includes('.mov'));
  assert.ok(LED_MEDIA_FILE_ACCEPT.includes('.mkv'));
  assert.ok(LED_MEDIA_FILE_ACCEPT.includes('.webm'));

  // Empty MIME & application/octet-stream mobile/desktop cases
  assert.equal(classifyLedMediaFile({ name: 'festival_4k_set.MP4', type: '' }), 'video');
  assert.equal(classifyLedMediaFile({ name: 'visuals_prores.mov', type: 'application/octet-stream' }), 'video');
  assert.equal(classifyLedMediaFile({ name: 'aftermovie.mkv', type: '' }), 'video');
  assert.equal(classifyLedMediaFile({ name: 'loop.m4v', type: '' }), 'video');
  assert.equal(classifyLedMediaFile({ name: 'clip.webm', type: 'video/webm' }), 'video');
  assert.equal(classifyLedMediaFile({ name: 'backdrop.jpg', type: '' }), 'image');
  assert.equal(classifyLedMediaFile({ name: 'logo.webp', type: 'image/webp' }), 'image');

  assert.equal(inferVideoMimeType({ name: 'show.mov', type: '' }), 'video/quicktime');
  assert.equal(inferVideoMimeType({ name: 'show.mkv', type: 'application/octet-stream' }), 'video/x-matroska');
  assert.equal(inferVideoMimeType({ name: 'show.mp4', type: '' }), 'video/mp4');

  // Huge multi-GB video files have zero cap and produce valid chunk counts + labels
  const fiveGb = 5 * 1024 * 1024 * 1024;
  const twelveGb = 12.5 * 1024 * 1024 * 1024;
  assert.equal(formatMediaFileSize(fiveGb), '5.0 GB');
  assert.equal(formatMediaFileSize(twelveGb), '12.5 GB');
  assert.equal(formatMediaFileSize(450 * 1024 * 1024), '450 MB');
  assert.equal(computeMediaChunkCount(fiveGb), Math.ceil(fiveGb / DUAL_MEDIA_CHUNK_BYTES));
  assert.equal(computeMediaChunkCount(twelveGb), Math.ceil(twelveGb / DUAL_MEDIA_CHUNK_BYTES));
  assert.equal(computeMediaChunkCount(0), 0);
});
