import React, { useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Scale,
  X,
  Zap,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { VoxelBlock } from '../types/stage';
import { BUILDER_LAYERS, classifyBlockLayer, type BuilderLayerId } from '../utils/builderProTools';
import {
  buildDmxPatchCsv,
  buildPrintableStagePlotHtml,
  buildStagePlotReport,
} from '../utils/stagePlotReport';
import { sanitizeDownloadName, triggerBlobDownload } from '../utils/showRecorder';

interface StagePlotModalProps {
  open: boolean;
  blocks: readonly VoxelBlock[];
  projectName: string;
  djName: string;
  onClose: () => void;
}

type PlotTab = 'top' | 'front' | 'patch' | 'power';

const LAYER_COLORS: Record<BuilderLayerId, string> = {
  stage_led: '#38bdf8',
  rigging: '#94a3b8',
  lasers: '#22d3ee',
  lighting_fx: '#f59e0b',
  audio: '#a78bfa',
  crowd: '#34d399',
  custom_3d: '#f472b6',
};

const InteractiveStagePlotSvg: React.FC<{
  blocks: readonly VoxelBlock[];
  view: 'top' | 'front';
}> = ({ blocks, view }) => {
  const W = 760;
  const H = 370;
  const pad = 42;

  const halfX = Math.max(14, ...blocks.map((b) => Math.abs(b.gx) + 3));
  const minZ = Math.min(-12, ...blocks.map((b) => b.gz - 3));
  const maxZ = Math.max(12, ...blocks.map((b) => b.gz + 3));
  const maxY = Math.max(12, ...blocks.map((b) => b.gy + 3));

  const mapX = (x: number) => pad + ((x + halfX) / (halfX * 2)) * (W - pad * 2);
  const mapZ = (z: number) => pad + ((z - minZ) / Math.max(1, maxZ - minZ)) * (H - pad * 2);
  const mapY = (y: number) => H - pad - (y / Math.max(1, maxY)) * (H - pad * 2);

  const xTicks: number[] = [];
  for (let gx = -Math.ceil(halfX / 4) * 4; gx <= halfX; gx += 4) xTicks.push(gx);

  const vTicks: number[] = [];
  if (view === 'top') {
    for (let gz = Math.ceil(minZ / 4) * 4; gz <= maxZ; gz += 4) vTicks.push(gz);
  } else {
    for (let gy = 0; gy <= maxY; gy += 3) vTicks.push(gy);
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto rounded-lg border border-white/12 bg-[#070b13]"
      role="img"
      aria-label={view === 'top' ? '2D Top Stage Plan' : '2D Front Elevation Plan'}
    >
      <rect x={pad} y={pad} width={W - pad * 2} height={H - pad * 2} fill="none" stroke="rgba(56,189,248,0.4)" strokeWidth={1} />
      {xTicks.map((gx) => {
        const px = mapX(gx);
        const isCenter = gx === 0;
        return (
          <g key={`x-${gx}`}>
            <line
              x1={px}
              y1={pad}
              x2={px}
              y2={H - pad}
              stroke={isCenter ? 'rgba(56,189,248,0.45)' : 'rgba(148,163,184,0.14)'}
              strokeWidth={isCenter ? 1.4 : 0.8}
              strokeDasharray={isCenter ? '5 4' : undefined}
            />
            <text x={px} y={H - pad + 14} textAnchor="middle" fontSize={9} fontFamily="monospace" fill="#94a3b8">
              {gx}m
            </text>
          </g>
        );
      })}
      {vTicks.map((val) => {
        const py = view === 'top' ? mapZ(val) : mapY(val);
        const isZero = val === 0;
        return (
          <g key={`v-${val}`}>
            <line
              x1={pad}
              y1={py}
              x2={W - pad}
              y2={py}
              stroke={isZero ? 'rgba(56,189,248,0.5)' : 'rgba(148,163,184,0.14)'}
              strokeWidth={isZero ? 1.5 : 0.8}
            />
            <text x={pad - 6} y={py + 3} textAnchor="end" fontSize={9} fontFamily="monospace" fill="#94a3b8">
              {val}m
            </text>
          </g>
        );
      })}
      <text x={W / 2} y={pad - 14} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#cbd5e1">
        {view === 'top' ? 'UPSTAGE / BACKDROP (-Z)' : 'FRONT ELEVATION — TRIM HEIGHTS (Y)'}
      </text>
      {view === 'top' && (
        <text x={W / 2} y={H - 8} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#cbd5e1">
          AUDIENCE / FOH (+Z)
        </text>
      )}
      {blocks.map((b) => {
        const layer = classifyBlockLayer(b.type);
        const col = LAYER_COLORS[layer];
        const px = mapX(b.gx);
        const py = view === 'top' ? mapZ(b.gz) : mapY(b.gy);
        const tip = `${b.type} (X:${b.gx.toFixed(1)}m Y:${b.gy.toFixed(1)}m Z:${b.gz.toFixed(1)}m)`;
        if (layer === 'lasers') {
          return (
            <polygon
              key={b.id}
              points={`${px},${py - 5.5} ${px + 5.5},${py + 4.5} ${px - 5.5},${py + 4.5}`}
              fill={col}
              fillOpacity={0.92}
              stroke="#070b13"
              strokeWidth={0.9}
            >
              <title>{tip}</title>
            </polygon>
          );
        }
        if (layer === 'stage_led') {
          const rw = b.type === 'stage_block' ? 14 : 11;
          const rh = b.type === 'stage_block' ? 10 : 6;
          return (
            <rect
              key={b.id}
              x={px - rw / 2}
              y={py - rh / 2}
              width={rw}
              height={rh}
              rx={1.5}
              fill={col}
              fillOpacity={0.75}
              stroke={col}
              strokeWidth={1}
            >
              <title>{tip}</title>
            </rect>
          );
        }
        if (layer === 'rigging') {
          return (
            <rect
              key={b.id}
              x={px - 4}
              y={py - 4}
              width={8}
              height={8}
              fill="none"
              stroke={col}
              strokeWidth={1.5}
            >
              <title>{tip}</title>
            </rect>
          );
        }
        return (
          <circle
            key={b.id}
            cx={px}
            cy={py}
            r={layer === 'crowd' ? 3.2 : 4.2}
            fill={col}
            fillOpacity={0.9}
            stroke="#070b13"
            strokeWidth={0.8}
          >
            <title>{tip}</title>
          </circle>
        );
      })}
    </svg>
  );
};

export const StagePlotModal: React.FC<StagePlotModalProps> = ({
  open,
  blocks,
  projectName,
  djName,
  onClose,
}) => {
  const { language } = useI18n();
  const isAr = language === 'ar';
  const [tab, setTab] = useState<PlotTab>('top');
  const [printFeedback, setPrintFeedback] = useState<string | null>(null);

  const report = useMemo(
    () => buildStagePlotReport({ blocks, projectName, djName }),
    [blocks, projectName, djName]
  );

  if (!open) return null;

  const baseName = sanitizeDownloadName(projectName || 'beyond3d-stage');

  const handleDownloadHtml = () => {
    const html = buildPrintableStagePlotHtml(report, blocks);
    triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), `${baseName}-stage-plot.html`);
    setPrintFeedback(isAr ? 'تم تحميل الملف التقني بنجاح' : 'Downloaded printable technical sheet (.html).');
  };

  const handleDownloadCsv = () => {
    const csv = buildDmxPatchCsv(report);
    triggerBlobDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${baseName}-dmx-patch.csv`);
    setPrintFeedback(isAr ? 'تم تحميل جدول DMX بصيغة CSV' : 'Downloaded DMX patch list (.csv).');
  };

  const handlePrintPdf = () => {
    try {
      const html = buildPrintableStagePlotHtml(report, blocks);
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);
      iframe.onload = () => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {
          handleDownloadHtml();
        }
        setTimeout(() => iframe.remove(), 2500);
      };
      iframe.srcdoc = html;
      setPrintFeedback(isAr ? 'تم فتح نافذة الطباعة / حفظ PDF' : 'Print dialog opened — choose "Save as PDF".');
    } catch {
      handleDownloadHtml();
    }
  };

  const tabItems: Array<{ id: PlotTab; label: string }> = [
    { id: 'top', label: isAr ? 'مخطط علوي 2D' : '2D Top Plan' },
    { id: 'front', label: isAr ? 'واجهة أمامية 2D' : 'Front Elevation' },
    { id: 'patch', label: isAr ? `جدول DMX (${report.dmxPatch.length})` : `DMX Patch (${report.dmxPatch.length})` },
    { id: 'power', label: isAr ? 'الكهرباء والوزن' : 'Power & Weight' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Technical Stage Plot & Production Sheet"
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90dvh] rounded-xl bg-[#0a0f18] border border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#0d1422] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="truncate">
                {isAr ? 'الدوسيي التقني ومخطط المسرح (Stage Plot)' : 'Technical Production Sheet & Stage Plot'}
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 truncate">
              {report.projectName} · {report.footprintWidthM}m × {report.footprintDepthM}m · H {report.maxHeightM}m
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="h-8 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isAr ? 'طباعة / PDF' : 'Print / PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="h-8 px-2.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>HTML</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="h-8 px-2.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
              <span>DMX CSV</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Stage Plot"
              className="h-8 w-8 rounded-lg bg-white/8 hover:bg-rose-500/25 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* KPI Summary Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 px-4 sm:px-6 py-3 bg-[#080c14] border-b border-white/10">
          <div className="rounded-lg bg-[#0f1625] border border-white/10 px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              {isAr ? 'مجموع المعدّات' : 'Total Fixtures'}
            </div>
            <div className="font-mono-tabular text-lg font-bold text-white mt-0.5">
              {report.totalBlocks}{' '}
              <span className="text-[11px] font-normal text-slate-400">
                ({report.riggedCount} {isAr ? 'معلّق' : 'flown'})
              </span>
            </div>
          </div>
          <div className="rounded-lg bg-[#0f1625] border border-amber-400/25 px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-amber-300 flex items-center gap-1">
              <Zap className="w-3 h-3" />
              <span>{isAr ? 'استهلاك الكهرباء' : 'Est. Power Load'}</span>
            </div>
            <div className="font-mono-tabular text-lg font-bold text-white mt-0.5" dir="ltr">
              {report.totalKw} kW{' '}
              <span className="text-[11px] font-normal text-amber-200/80">
                ({report.ampsThreePhase230V}A 3Φ)
              </span>
            </div>
          </div>
          <div className="rounded-lg bg-[#0f1625] border border-sky-400/25 px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-sky-300 flex items-center gap-1">
              <Scale className="w-3 h-3" />
              <span>{isAr ? 'الوزن التقريبي' : 'Est. Rig Weight'}</span>
            </div>
            <div className="font-mono-tabular text-lg font-bold text-white mt-0.5" dir="ltr">
              {report.totalWeightKg} kg{' '}
              <span className="text-[11px] font-normal text-sky-200/80">
                ({report.suspendedWeightKg} kg↑)
              </span>
            </div>
          </div>
          <div className="rounded-lg bg-[#0f1625] border border-cyan-400/25 px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-cyan-300">
              {isAr ? 'عالم الـDMX' : 'DMX Universes'}
            </div>
            <div className="font-mono-tabular text-lg font-bold text-white mt-0.5">
              {report.universeCount}{' '}
              <span className="text-[11px] font-normal text-slate-400">
                ({report.dmxPatch.length} {isAr ? 'مرقّم' : 'patched'})
              </span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-4 sm:px-6 pt-2.5 flex items-center gap-1.5 border-b border-white/10 overflow-x-auto no-scrollbar">
          {tabItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-2 text-xs font-display font-bold border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'border-cyan-400 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          {printFeedback && (
            <span className="ms-auto text-[11px] text-emerald-300 whitespace-nowrap pb-1">
              {printFeedback}
            </span>
          )}
        </div>

        {/* Tab Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 console-scroll">
          {(tab === 'top' || tab === 'front') && (
            <div className="flex flex-col gap-3">
              <InteractiveStagePlotSvg blocks={blocks} view={tab} />
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
                {BUILDER_LAYERS.map((l) => (
                  <span key={l.id} className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: l.dotColor }}
                    />
                    <span>{isAr ? l.labelAr : l.label}</span>
                    <span className="font-mono-tabular text-slate-500">
                      ({report.layerTotals[l.id].count})
                    </span>
                  </span>
                ))}
              </div>
              {blocks.length === 0 && (
                <p className="text-xs text-amber-300">
                  {isAr
                    ? 'المسرح فارغ حالياً — ضع بعض المعدّات أو حمّل ستيج جاهز ليظهر المخطط.'
                    : 'No fixtures placed yet — load a Stage Set or place blocks in Builder to populate the plot.'}
                </p>
              )}
            </div>
          )}

          {tab === 'patch' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/15 text-[10.5px] uppercase text-slate-400">
                    <th className="py-2 px-2">#</th>
                    <th className="py-2 px-2">{isAr ? 'المعدّة' : 'Fixture'}</th>
                    <th className="py-2 px-2">{isAr ? 'عنوان DMX' : 'DMX Address'}</th>
                    <th className="py-2 px-2 text-right">{isAr ? 'قنوات' : 'Mode'}</th>
                    <th className="py-2 px-2">{isAr ? 'الموقع' : 'Stage Coords'}</th>
                    <th className="py-2 px-2 text-right">{isAr ? 'طاقة' : 'Load'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {report.dmxPatch.map((row) => (
                    <tr key={row.id} className="hover:bg-white/4">
                      <td className="py-1.5 px-2 font-mono-tabular text-slate-400">{row.index}</td>
                      <td className="py-1.5 px-2 font-medium text-white">{row.label}</td>
                      <td className="py-1.5 px-2 font-mono-tabular text-cyan-300" dir="ltr">
                        {row.formatted}
                      </td>
                      <td className="py-1.5 px-2 font-mono-tabular text-right text-slate-300">
                        {row.footprint}ch
                      </td>
                      <td className="py-1.5 px-2 font-mono-tabular text-slate-400" dir="ltr">
                        {row.posLabel}
                      </td>
                      <td className="py-1.5 px-2 font-mono-tabular text-right text-amber-200" dir="ltr">
                        {row.watts} W
                      </td>
                    </tr>
                  ))}
                  {report.dmxPatch.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        {isAr ? 'لا توجد أجهزة DMX مضافة بعد.' : 'No DMX-addressable fixtures placed yet.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'power' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-lg bg-[#0f1625] border border-white/10">
                  <div className="text-slate-400">400V / 230V 3-Phase (PF 0.92)</div>
                  <div className="font-mono-tabular text-base font-bold text-amber-300 mt-1" dir="ltr">
                    {report.ampsThreePhase230V} A / phase
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#0f1625] border border-white/10">
                  <div className="text-slate-400">230V Single-Phase (EU/TN)</div>
                  <div className="font-mono-tabular text-base font-bold text-white mt-1" dir="ltr">
                    {report.ampsSinglePhase230V} A
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#0f1625] border border-white/10">
                  <div className="text-slate-400">120V Single-Phase (US)</div>
                  <div className="font-mono-tabular text-base font-bold text-white mt-1" dir="ltr">
                    {report.ampsSinglePhase120V} A
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/15 text-[10.5px] uppercase text-slate-400">
                      <th className="py-2 px-2">{isAr ? 'المعدّة' : 'Equipment'}</th>
                      <th className="py-2 px-2 text-right">{isAr ? 'العدد' : 'Qty'}</th>
                      <th className="py-2 px-2 text-right">{isAr ? 'واط/قطعة' : 'Unit W'}</th>
                      <th className="py-2 px-2 text-right">{isAr ? 'المجموع kW' : 'Total kW'}</th>
                      <th className="py-2 px-2 text-right">{isAr ? 'الوزن kg' : 'Total kg'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {report.inventory.map((row) => (
                      <tr key={row.type} className="hover:bg-white/4">
                        <td className="py-1.5 px-2 font-medium text-white">{row.label}</td>
                        <td className="py-1.5 px-2 font-mono-tabular text-right text-cyan-300 font-bold">
                          ×{row.count}
                        </td>
                        <td className="py-1.5 px-2 font-mono-tabular text-right text-slate-400" dir="ltr">
                          {row.unitWatts} W
                        </td>
                        <td className="py-1.5 px-2 font-mono-tabular text-right text-amber-200" dir="ltr">
                          {(row.totalWatts / 1000).toFixed(2)} kW
                        </td>
                        <td className="py-1.5 px-2 font-mono-tabular text-right text-sky-200" dir="ltr">
                          {row.totalWeightKg} kg
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-slate-500">
                {isAr
                  ? 'ملاحظة: حسابات الكهرباء والوزن تقديرية للتخطيط الأولي — تأكّد دائماً مع مهندس تقني معتمد قبل التركيب الفعلي.'
                  : 'Note: Power and rigging load figures are touring-grade planning estimates; verify final safety factors with a certified rigger.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
