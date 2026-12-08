import type { ArenaFloorId, ArenaSkyMoodId, VoxelBlock } from '../types/stage';
import type { AppThemeId } from '../theme/appTheme';

export interface ShareableStagePayload {
  v: 1;
  name: string;
  dj?: string;
  floor?: ArenaFloorId;
  sky?: ArenaSkyMoodId;
  surrounding?: string;
  theme?: AppThemeId;
  blocks: Array<{
    t: string;
    x: number;
    y: number;
    z: number;
    ry?: number;
    rx?: number;
    w?: number;
    h?: number;
    s?: string;
  }>;
}

const SHARE_PREFIX = '#stage=';

function toBase64Url(utf8: string): string {
  const bytes = new TextEncoder().encode(utf8);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(bin)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(encoded: string): string {
  const padLen = (4 - (encoded.length % 4)) % 4;
  const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(b64, 'base64').toString('utf8');
}

export function encodeStageShareHash(input: {
  name: string;
  djName?: string;
  floorPreset?: ArenaFloorId;
  skyMood?: ArenaSkyMoodId;
  venueSurrounding?: string;
  theme?: AppThemeId;
  blocks: readonly VoxelBlock[];
}): string {
  const compactBlocks = input.blocks.slice(0, 180).map((b) => {
    const row: ShareableStagePayload['blocks'][number] = {
      t: b.type,
      x: Math.round(b.gx * 100) / 100,
      y: Math.round(b.gy * 100) / 100,
      z: Math.round(b.gz * 100) / 100,
    };
    if (b.rotY) row.ry = Math.round(b.rotY * 1000) / 1000;
    if (b.rotX) row.rx = Math.round(b.rotX * 1000) / 1000;
    if (b.scaleW) row.w = b.scaleW;
    if (b.scaleH) row.h = b.scaleH;
    if (b.shape) row.s = b.shape;
    return row;
  });

  const payload: ShareableStagePayload = {
    v: 1,
    name: (input.name || 'Shared Stage').slice(0, 64),
    dj: input.djName?.slice(0, 32),
    floor: input.floorPreset,
    sky: input.skyMood,
    surrounding: input.venueSurrounding,
    theme: input.theme,
    blocks: compactBlocks,
  };

  return `${SHARE_PREFIX}${toBase64Url(JSON.stringify(payload))}`;
}

export interface DecodedStageShare {
  name: string;
  djName?: string;
  floorPreset?: ArenaFloorId;
  skyMood?: ArenaSkyMoodId;
  venueSurrounding?: string;
  theme?: AppThemeId;
  blocks: VoxelBlock[];
}

export function decodeStageShareHash(hashOrUrl: string): DecodedStageShare | null {
  try {
    const idx = hashOrUrl.indexOf(SHARE_PREFIX);
    if (idx === -1) return null;
    const raw = hashOrUrl.slice(idx + SHARE_PREFIX.length).trim();
    if (!raw || raw.length > 60000) return null;
    const json = fromBase64Url(raw);
    const parsed = JSON.parse(json) as Partial<ShareableStagePayload>;
    if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.blocks)) return null;

    const blocks: VoxelBlock[] = [];
    for (let i = 0; i < parsed.blocks.length; i++) {
      const r = parsed.blocks[i];
      if (!r || typeof r.t !== 'string') continue;
      if (!Number.isFinite(r.x) || !Number.isFinite(r.y) || !Number.isFinite(r.z)) continue;
      const clampedX = Math.max(-30, Math.min(30, r.x));
      const clampedY = Math.max(0, Math.min(28, r.y));
      const clampedZ = Math.max(-30, Math.min(30, r.z));
      const block: VoxelBlock = {
        id: `sh-${i}-${Date.now().toString(36)}`,
        type: r.t as VoxelBlock['type'],
        gx: clampedX,
        gy: clampedY,
        gz: clampedZ,
        rotY: Number.isFinite(r.ry) ? (r.ry as number) : 0,
      };
      if (Number.isFinite(r.rx)) block.rotX = r.rx as number;
      if (r.w === 1 || r.w === 2 || r.w === 4) block.scaleW = r.w;
      if (r.h === 0.5 || r.h === 1 || r.h === 2) block.scaleH = r.h;
      if (r.s === 'cube' || r.s === 'wedge' || r.s === 'ramp' || r.s === 'cylinder' || r.s === 'triangle') {
        block.shape = r.s;
      }
      blocks.push(block);
    }

    if (blocks.length === 0) return null;
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim().slice(0, 64) : 'Shared Stage',
      djName: typeof parsed.dj === 'string' ? parsed.dj.slice(0, 32) : undefined,
      floorPreset: parsed.floor,
      skyMood: parsed.sky,
      venueSurrounding: typeof parsed.surrounding === 'string' ? parsed.surrounding : undefined,
      theme: parsed.theme,
      blocks,
    };
  } catch {
    return null;
  }
}
