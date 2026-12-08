import {
  CATALOG_ITEMS,
  isAnyLedWallType,
  isControlSystemType,
  isCrowdOrBarrierType,
  isExpandedLightingFxType,
  isExpandedStageDeckType,
  isExpandedTrussType,
  isFireworkMortarType,
  isHybridStrobeType,
  isKineticSystemType,
  isPixelBarType,
  isProLaserType,
  isRiggingHardwareType,
  isStageScenicType,
  isTrussType,
  type BlockType,
  type VoxelBlock,
} from '../types/stage';
import { computeDmxPatchMap } from '../stage/fxSetupHelpers';
import { classifyBlockLayer, type BuilderLayerId } from './builderProTools';

export interface FixturePowerWeightSpec {
  watts: number;
  weightKg: number;
}

const CATALOG_LABEL_MAP = new Map<BlockType, string>(
  CATALOG_ITEMS.map((c) => [c.type, c.label || c.shortLabel])
);

/**
 * Realistic touring-grade power (W) & weight (kg) estimates per fixture family.
 */
export function estimateFixtureSpec(type: BlockType): FixturePowerWeightSpec {
  const s = type as string;
  if (s === 'custom_glb_prop') return { watts: 0, weightKg: 45 };
  if (isCrowdOrBarrierType(type)) {
    if (s.includes('barrier')) return { watts: 0, weightKg: 110 };
    return { watts: 0, weightKg: 0 };
  }
  if (type === 'laser_bounce_mirror') return { watts: 25, weightKg: 18 };
  if (type === 'circular_halo_360') return { watts: 2400, weightKg: 145 };
  if (isProLaserType(type)) {
    if (s.includes('500') || s.includes('270')) return { watts: 3800, weightKg: 95 };
    if (s.includes('100') || s.includes('120') || s.includes('80')) return { watts: 1900, weightKg: 48 };
    if (s.includes('60') || s.includes('50') || s.includes('58')) return { watts: 1250, weightKg: 34 };
    if (s.includes('40') || s.includes('42') || s.includes('45')) return { watts: 950, weightKg: 26 };
    if (s.includes('30') || s.includes('33')) return { watts: 720, weightKg: 21 };
    if (s.includes('ivl')) return { watts: 680, weightKg: 24 };
    return { watts: 480, weightKg: 16 };
  }
  if (isAnyLedWallType(type) || type === 'led_ribbon_wave') return { watts: 850, weightKg: 42 };
  if (isTrussType(type) || isExpandedTrussType(type)) return { watts: 0, weightKg: 38 };
  if (isRiggingHardwareType(type)) {
    if (s.includes('ballast')) return { watts: 0, weightKg: 1000 };
    if (s.includes('hoist')) return { watts: 1500, weightKg: 62 };
    if (s.includes('power_distro')) return { watts: 0, weightKg: 54 };
    return { watts: 0, weightKg: 44 };
  }
  if (type === 'stage_block' || isExpandedStageDeckType(type)) return { watts: 0, weightKg: 68 };
  if (isStageScenicType(type)) return { watts: 320, weightKg: 180 };
  if (type === 'beam_mover' || type === 'wash_mover' || type === 'gyro_orb_mover') {
    return { watts: 580, weightKg: 23 };
  }
  if (type === 'blinder') return { watts: 2600, weightKg: 14 };
  if (isHybridStrobeType(type)) return { watts: 1450, weightKg: 13 };
  if (isPixelBarType(type)) return { watts: 360, weightKg: 11 };
  if (isKineticSystemType(type)) return { watts: 420, weightKg: 19 };
  if (isFireworkMortarType(type)) return { watts: 120, weightKg: 32 };
  if (isExpandedLightingFxType(type)) {
    if (s.includes('mac_ultra') || s.includes('megapointe')) return { watts: 1200, weightKg: 36 };
    if (s.includes('haze') || s.includes('fog')) return { watts: 1600, weightKg: 22 };
    return { watts: 650, weightKg: 17 };
  }
  if (s.includes('line_array')) return { watts: 1800, weightKg: 64 };
  if (s.includes('sub')) return { watts: 2400, weightKg: 98 };
  if (s.includes('dj_booth')) return { watts: 900, weightKg: 135 };
  if (s.includes('monitor')) return { watts: 600, weightKg: 24 };
  if (isControlSystemType(type)) return { watts: 280, weightKg: 28 };
  return { watts: 350, weightKg: 18 };
}

export interface InventoryRow {
  type: BlockType;
  label: string;
  layer: BuilderLayerId;
  count: number;
  unitWatts: number;
  totalWatts: number;
  unitWeightKg: number;
  totalWeightKg: number;
}

export interface DmxPatchRow {
  id: string;
  index: number;
  type: BlockType;
  label: string;
  universe: number;
  channel: number;
  footprint: number;
  formatted: string;
  posLabel: string;
  watts: number;
  weightKg: number;
}

export interface StagePlotReport {
  projectName: string;
  djName: string;
  generatedIso: string;
  totalBlocks: number;
  riggedCount: number;
  footprintWidthM: number;
  footprintDepthM: number;
  maxHeightM: number;
  totalWatts: number;
  totalKw: number;
  ampsThreePhase230V: number;
  ampsSinglePhase230V: number;
  ampsSinglePhase120V: number;
  totalWeightKg: number;
  suspendedWeightKg: number;
  universeCount: number;
  inventory: InventoryRow[];
  dmxPatch: DmxPatchRow[];
  layerTotals: Record<BuilderLayerId, { count: number; watts: number; weightKg: number }>;
  bounds: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number };
}

export function buildStagePlotReport(options: {
  blocks: readonly VoxelBlock[];
  projectName?: string;
  djName?: string;
}): StagePlotReport {
  const blocks = [...options.blocks];
  const counts = new Map<BlockType, number>();
  const layerTotals: Record<BuilderLayerId, { count: number; watts: number; weightKg: number }> = {
    stage_led: { count: 0, watts: 0, weightKg: 0 },
    rigging: { count: 0, watts: 0, weightKg: 0 },
    lasers: { count: 0, watts: 0, weightKg: 0 },
    lighting_fx: { count: 0, watts: 0, weightKg: 0 },
    audio: { count: 0, watts: 0, weightKg: 0 },
    crowd: { count: 0, watts: 0, weightKg: 0 },
    custom_3d: { count: 0, watts: 0, weightKg: 0 },
  };

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = 0;
  let maxY = 0;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let totalWatts = 0;
  let totalWeightKg = 0;
  let suspendedWeightKg = 0;
  let riggedCount = 0;

  for (const b of blocks) {
    counts.set(b.type, (counts.get(b.type) ?? 0) + 1);
    const layer = classifyBlockLayer(b.type);
    const spec = estimateFixtureSpec(b.type);
    layerTotals[layer].count += 1;
    layerTotals[layer].watts += spec.watts;
    layerTotals[layer].weightKg += spec.weightKg;
    totalWatts += spec.watts;
    totalWeightKg += spec.weightKg;

    if (b.gy >= 2.2) {
      suspendedWeightKg += spec.weightKg;
      riggedCount += 1;
    }

    if (b.gx < minX) minX = b.gx;
    if (b.gx > maxX) maxX = b.gx;
    if (b.gy < minY) minY = b.gy;
    if (b.gy > maxY) maxY = b.gy;
    if (b.gz < minZ) minZ = b.gz;
    if (b.gz > maxZ) maxZ = b.gz;
  }

  if (blocks.length === 0) {
    minX = -10;
    maxX = 10;
    minZ = -10;
    maxZ = 10;
  }

  const inventory: InventoryRow[] = Array.from(counts.entries())
    .map(([type, count]) => {
      const spec = estimateFixtureSpec(type);
      const label =
        (type as string) === 'custom_glb_prop'
          ? 'Custom 3D Prop (GLB)'
          : CATALOG_LABEL_MAP.get(type) ?? type;
      return {
        type,
        label,
        layer: classifyBlockLayer(type),
        count,
        unitWatts: spec.watts,
        totalWatts: spec.watts * count,
        unitWeightKg: spec.weightKg,
        totalWeightKg: spec.weightKg * count,
      };
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  const patchMap = computeDmxPatchMap(blocks);
  const blockById = new Map(blocks.map((b) => [b.id, b]));
  const dmxPatch: DmxPatchRow[] = [];
  let maxUniverse = 0;
  let idx = 1;
  for (const [id, assign] of patchMap.entries()) {
    const b = blockById.get(id);
    if (!b) continue;
    if (assign.universe > maxUniverse) maxUniverse = assign.universe;
    const spec = estimateFixtureSpec(b.type);
    dmxPatch.push({
      id,
      index: idx++,
      type: b.type,
      label: CATALOG_LABEL_MAP.get(b.type) ?? b.type,
      universe: assign.universe,
      channel: assign.channel,
      footprint: assign.footprint,
      formatted: assign.formatted,
      posLabel: `X:${b.gx.toFixed(1)}m · Y:${b.gy.toFixed(1)}m · Z:${b.gz.toFixed(1)}m`,
      watts: spec.watts,
      weightKg: spec.weightKg,
    });
  }

  const totalKw = Math.round((totalWatts / 1000) * 100) / 100;
  // Standard touring power math (PF ~0.92)
  const pf = 0.92;
  const ampsThreePhase230V = totalWatts > 0 ? Math.round((totalWatts / (3 * 230 * pf)) * 10) / 10 : 0;
  const ampsSinglePhase230V = totalWatts > 0 ? Math.round((totalWatts / (230 * pf)) * 10) / 10 : 0;
  const ampsSinglePhase120V = totalWatts > 0 ? Math.round((totalWatts / (120 * pf)) * 10) / 10 : 0;

  return {
    projectName: (options.projectName || 'BEYOND3D Mainstage').trim(),
    djName: (options.djName || 'BEYOND3D').trim(),
    generatedIso: new Date().toISOString(),
    totalBlocks: blocks.length,
    riggedCount,
    footprintWidthM: blocks.length ? Math.round((maxX - minX + 2) * 10) / 10 : 0,
    footprintDepthM: blocks.length ? Math.round((maxZ - minZ + 2) * 10) / 10 : 0,
    maxHeightM: blocks.length ? Math.round((maxY + 2) * 10) / 10 : 0,
    totalWatts,
    totalKw,
    ampsThreePhase230V,
    ampsSinglePhase230V,
    ampsSinglePhase120V,
    totalWeightKg: Math.round(totalWeightKg),
    suspendedWeightKg: Math.round(suspendedWeightKg),
    universeCount: maxUniverse,
    inventory,
    dmxPatch,
    layerTotals,
    bounds: { minX, maxX, minY, maxY, minZ, maxZ },
  };
}

export function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const LAYER_PLOT_COLORS: Record<BuilderLayerId, string> = {
  stage_led: '#0284c7',
  rigging: '#64748b',
  lasers: '#06b6d4',
  lighting_fx: '#d97706',
  audio: '#7c3aed',
  crowd: '#059669',
  custom_3d: '#db2777',
};

export function renderStagePlotSvg(
  blocks: readonly VoxelBlock[],
  view: 'top' | 'front',
  theme: 'dark' | 'print' = 'dark'
): string {
  const W = 760;
  const H = 400;
  const pad = 42;
  const bg = theme === 'print' ? '#ffffff' : '#090d16';
  const gridCol = theme === 'print' ? '#e2e8f0' : 'rgba(148,163,184,0.16)';
  const axisCol = theme === 'print' ? '#94a3b8' : 'rgba(56,189,248,0.45)';
  const textCol = theme === 'print' ? '#334155' : '#94a3b8';

  const halfX = Math.max(
    14,
    ...blocks.map((b) => Math.abs(b.gx) + 3)
  );
  const minZ = Math.min(-12, ...blocks.map((b) => b.gz - 3));
  const maxZ = Math.max(12, ...blocks.map((b) => b.gz + 3));
  const maxY = Math.max(12, ...blocks.map((b) => b.gy + 3));

  const mapX = (x: number) => pad + ((x + halfX) / (halfX * 2)) * (W - pad * 2);
  const mapZ = (z: number) => pad + ((z - minZ) / Math.max(1, maxZ - minZ)) * (H - pad * 2);
  const mapY = (y: number) => H - pad - (y / Math.max(1, maxY)) * (H - pad * 2);

  const lines: string[] = [];
  // Grid lines every 4m
  for (let gx = -Math.ceil(halfX / 4) * 4; gx <= halfX; gx += 4) {
    const px = mapX(gx);
    const isCenter = gx === 0;
    lines.push(
      `<line x1="${px.toFixed(1)}" y1="${pad}" x2="${px.toFixed(1)}" y2="${H - pad}" stroke="${isCenter ? axisCol : gridCol}" stroke-width="${isCenter ? 1.4 : 0.8}" ${isCenter ? 'stroke-dasharray="5 4"' : ''} />`
    );
    lines.push(
      `<text x="${px.toFixed(1)}" y="${H - pad + 14}" text-anchor="middle" font-size="9" font-family="monospace" fill="${textCol}">${gx}m</text>`
    );
  }

  if (view === 'top') {
    for (let gz = Math.ceil(minZ / 4) * 4; gz <= maxZ; gz += 4) {
      const py = mapZ(gz);
      const isCenter = gz === 0;
      lines.push(
        `<line x1="${pad}" y1="${py.toFixed(1)}" x2="${W - pad}" y2="${py.toFixed(1)}" stroke="${isCenter ? axisCol : gridCol}" stroke-width="${isCenter ? 1.4 : 0.8}" />`
      );
      lines.push(
        `<text x="${pad - 6}" y="${(py + 3).toFixed(1)}" text-anchor="end" font-size="9" font-family="monospace" fill="${textCol}">${gz}m</text>`
      );
    }
    lines.push(
      `<text x="${W / 2}" y="${pad - 14}" text-anchor="middle" font-size="10" font-weight="bold" font-family="sans-serif" fill="${textCol}">UPSTAGE / BACKDROP (-Z)</text>`
    );
    lines.push(
      `<text x="${W / 2}" y="${H - 8}" text-anchor="middle" font-size="10" font-weight="bold" font-family="sans-serif" fill="${textCol}">AUDIENCE / FOH (+Z)</text>`
    );
  } else {
    for (let gy = 0; gy <= maxY; gy += 3) {
      const py = mapY(gy);
      lines.push(
        `<line x1="${pad}" y1="${py.toFixed(1)}" x2="${W - pad}" y2="${py.toFixed(1)}" stroke="${gy === 0 ? axisCol : gridCol}" stroke-width="${gy === 0 ? 1.8 : 0.8}" />`
      );
      lines.push(
        `<text x="${pad - 6}" y="${(py + 3).toFixed(1)}" text-anchor="end" font-size="9" font-family="monospace" fill="${textCol}">${gy}m</text>`
      );
    }
    lines.push(
      `<text x="${W / 2}" y="${pad - 14}" text-anchor="middle" font-size="10" font-weight="bold" font-family="sans-serif" fill="${textCol}">FRONT ELEVATION (TRIM HEIGHTS Y)</text>`
    );
  }

  const shapes: string[] = [];
  for (const b of blocks) {
    const layer = classifyBlockLayer(b.type);
    const col = LAYER_PLOT_COLORS[layer];
    const px = mapX(b.gx);
    const py = view === 'top' ? mapZ(b.gz) : mapY(b.gy);
    if (layer === 'lasers') {
      shapes.push(
        `<polygon points="${px.toFixed(1)},${(py - 5.5).toFixed(1)} ${(px + 5.5).toFixed(1)},${(py + 4.5).toFixed(1)} ${(px - 5.5).toFixed(1)},${(py + 4.5).toFixed(1)}" fill="${col}" fill-opacity="0.9" stroke="${bg}" stroke-width="0.9" />`
      );
    } else if (layer === 'stage_led') {
      const rw = b.type === 'stage_block' ? 14 : 11;
      const rh = b.type === 'stage_block' ? 10 : 6;
      shapes.push(
        `<rect x="${(px - rw / 2).toFixed(1)}" y="${(py - rh / 2).toFixed(1)}" width="${rw}" height="${rh}" rx="1.5" fill="${col}" fill-opacity="0.72" stroke="${col}" stroke-width="1" />`
      );
    } else if (layer === 'rigging') {
      shapes.push(
        `<rect x="${(px - 4).toFixed(1)}" y="${(py - 4).toFixed(1)}" width="8" height="8" fill="none" stroke="${col}" stroke-width="1.5" />`
      );
    } else {
      const r = layer === 'crowd' ? 3.2 : 4.2;
      shapes.push(
        `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r}" fill="${col}" fill-opacity="0.88" stroke="${bg}" stroke-width="0.8" />`
      );
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="auto" role="img" aria-label="${view === 'top' ? '2D Top Stage Plan' : '2D Front Elevation Plan'}">
    <rect x="0" y="0" width="${W}" height="${H}" rx="8" fill="${bg}" />
    <rect x="${pad}" y="${pad}" width="${W - pad * 2}" height="${H - pad * 2}" fill="none" stroke="${axisCol}" stroke-width="1" />
    ${lines.join('\n')}
    ${shapes.join('\n')}
  </svg>`;
}

export function buildDmxPatchCsv(report: StagePlotReport): string {
  const header = ['Index', 'Fixture', 'Universe', 'Channel', 'Footprint', 'Address', 'Position', 'Watts', 'Weight_kg'];
  const rows = report.dmxPatch.map((r) => [
    String(r.index),
    `"${r.label.replace(/"/g, '""')}"`,
    String(r.universe),
    String(r.channel),
    String(r.footprint),
    `"${r.formatted}"`,
    `"${r.posLabel}"`,
    String(r.watts),
    String(r.weightKg),
  ]);
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function buildPrintableStagePlotHtml(
  report: StagePlotReport,
  blocks: readonly VoxelBlock[]
): string {
  const topSvg = renderStagePlotSvg(blocks, 'top', 'print');
  const frontSvg = renderStagePlotSvg(blocks, 'front', 'print');
  const safeName = escapeHtml(report.projectName);
  const safeDj = escapeHtml(report.djName);
  const dateStr = escapeHtml(report.generatedIso.slice(0, 10));

  const invRows = report.inventory
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.label)}</td><td>${escapeHtml(r.layer)}</td><td class="num">${r.count}</td><td class="num">${r.unitWatts} W</td><td class="num">${(r.totalWatts / 1000).toFixed(2)} kW</td><td class="num">${r.totalWeightKg} kg</td></tr>`
    )
    .join('');

  const patchRows = report.dmxPatch
    .map(
      (r) =>
        `<tr><td class="num">${r.index}</td><td>${escapeHtml(r.label)}</td><td class="mono">${escapeHtml(r.formatted)}</td><td class="num">${r.footprint}ch</td><td class="mono">${escapeHtml(r.posLabel)}</td><td class="num">${r.watts} W</td></tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${safeName} — Technical Production Sheet</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: system-ui, -apple-system, Segoe UI, sans-serif; color: #0f172a; margin: 24px; background: #fff; }
  h1 { margin: 0; font-size: 22px; letter-spacing: 0.02em; }
  h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.08em; color: #0284c7; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 4px; margin: 20px 0 10px; }
  .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0f172a; padding-bottom: 10px; }
  .meta { font-size: 12px; color: #475569; text-align: right; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 14px 0; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; background: #f8fafc; }
  .kpi .lbl { font-size: 10px; text-transform: uppercase; color: #64748b; }
  .kpi .val { font-size: 18px; font-weight: 700; margin-top: 2px; }
  .plot { border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px; margin-bottom: 12px; page-break-inside: avoid; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 6px; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; }
  th { background: #f1f5f9; font-weight: 700; text-transform: uppercase; font-size: 10px; color: #334155; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .mono { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 10.5px; }
  .legend { display: flex; flex-wrap: wrap; gap: 12px; font-size: 10.5px; color: #334155; margin: 6px 0 10px; }
  .dot { display: inline-block; width: 9px; height: 9px; border-radius: 2px; margin-right: 4px; vertical-align: middle; }
  @media print { body { margin: 12px; } .page-break { page-break-before: always; } }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>BEYOND3D · ${safeName}</h1>
      <div style="font-size:12px;color:#475569;margin-top:2px;">Technical Rider · Stage Plot, DMX Patch, Power &amp; Rigging Sheet</div>
    </div>
    <div class="meta">
      <div><strong>Artist / Brand:</strong> ${safeDj}</div>
      <div><strong>Date:</strong> ${dateStr}</div>
      <div><strong>Footprint:</strong> ${report.footprintWidthM}m × ${report.footprintDepthM}m × H ${report.maxHeightM}m</div>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><div class="lbl">Total Fixtures</div><div class="val">${report.totalBlocks}</div></div>
    <div class="kpi"><div class="lbl">Estimated Power</div><div class="val">${report.totalKw} kW <span style="font-size:11px;font-weight:500;color:#475569;">(${report.ampsThreePhase230V}A 3Φ)</span></div></div>
    <div class="kpi"><div class="lbl">Total Rig Weight</div><div class="val">${report.totalWeightKg} kg <span style="font-size:11px;font-weight:500;color:#475569;">(${report.suspendedWeightKg} kg flown)</span></div></div>
    <div class="kpi"><div class="lbl">DMX Universes</div><div class="val">${report.universeCount} <span style="font-size:11px;font-weight:500;color:#475569;">(${report.dmxPatch.length} patched)</span></div></div>
  </div>

  <div class="legend">
    <span><span class="dot" style="background:#0284c7"></span>Stage &amp; LED</span>
    <span><span class="dot" style="background:#64748b"></span>Truss &amp; Rigging</span>
    <span><span class="dot" style="background:#06b6d4"></span>Pro Lasers (▲)</span>
    <span><span class="dot" style="background:#d97706"></span>Lights &amp; Pyro FX</span>
    <span><span class="dot" style="background:#7c3aed"></span>Audio &amp; Control</span>
    <span><span class="dot" style="background:#059669"></span>Crowd &amp; Barriers</span>
  </div>

  <h2>1. 2D Top Stage Plan</h2>
  <div class="plot">${topSvg}</div>

  <h2>2. 2D Front Elevation (Trim Heights)</h2>
  <div class="plot">${frontSvg}</div>

  <div class="page-break"></div>
  <h2>3. Gear Inventory, Power &amp; Weight Summary</h2>
  <p style="font-size:11px;color:#475569;margin:4px 0 8px;">Power estimates assume PF 0.92: <strong>${report.ampsThreePhase230V} A / phase</strong> (400V/230V 3-phase) · <strong>${report.ampsSinglePhase230V} A</strong> (230V 1Φ) · <strong>${report.ampsSinglePhase120V} A</strong> (120V 1Φ). Always verify final rigging loads with a certified structural engineer.</p>
  <table>
    <thead><tr><th>Equipment</th><th>Layer</th><th class="num">Qty</th><th class="num">Unit W</th><th class="num">Total kW</th><th class="num">Total kg</th></tr></thead>
    <tbody>${invRows || '<tr><td colspan="6">No stage blocks placed yet.</td></tr>'}</tbody>
  </table>

  <h2>4. DMX Address Patch List (${report.dmxPatch.length} Fixtures)</h2>
  <table>
    <thead><tr><th class="num">#</th><th>Fixture</th><th>DMX Address</th><th class="num">Mode</th><th>Stage Position</th><th class="num">Load</th></tr></thead>
    <tbody>${patchRows || '<tr><td colspan="6">No DMX-patched fixtures placed yet.</td></tr>'}</tbody>
  </table>
</body>
</html>`;
}
