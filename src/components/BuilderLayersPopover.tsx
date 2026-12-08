import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Box,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Image as ImageIcon,
  Layers,
  Lock,
  Move3d,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import {
  BUILDER_LAYERS,
  type BuilderLayerId,
  type LayerFlags,
} from '../utils/builderProTools';
import type { CustomGlbAsset } from '../stage/customAssets';

interface BuilderLayersPopoverProps {
  open: boolean;
  onToggleOpen: () => void;
  mirrorBuild: boolean;
  onToggleMirrorBuild: () => void;
  gizmoEnabled: boolean;
  onToggleGizmo: () => void;
  layerVisibility: LayerFlags;
  layerLocks: LayerFlags;
  layerCounts: Record<BuilderLayerId, number>;
  onToggleLayerVisible: (id: BuilderLayerId) => void;
  onToggleLayerLock: (id: BuilderLayerId) => void;
  onShowAllLayers: () => void;
  customGlbAssets: CustomGlbAsset[];
  activeGlbId: string | null;
  onImportGlb: (file: File) => void;
  onSelectGlbForPlace: (id: string) => void;
  customLogoName: string | null;
  onImportLogo: (file: File) => void;
  onClearLogo: () => void;
}

export const BuilderLayersPopover: React.FC<BuilderLayersPopoverProps> = ({
  open,
  onToggleOpen,
  mirrorBuild,
  onToggleMirrorBuild,
  gizmoEnabled,
  onToggleGizmo,
  layerVisibility,
  layerLocks,
  layerCounts,
  onToggleLayerVisible,
  onToggleLayerLock,
  onShowAllLayers,
  customGlbAssets,
  activeGlbId,
  onImportGlb,
  onSelectGlbForPlace,
  customLogoName,
  onImportLogo,
  onClearLogo,
}) => {
  const { language } = useI18n();
  const isAr = language === 'ar';
  const glbInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const hiddenCount = BUILDER_LAYERS.filter((l) => !layerVisibility[l.id]).length;
  const lockedCount = BUILDER_LAYERS.filter((l) => layerLocks[l.id]).length;

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={open}
        aria-label="Builder Layers & 3D Imports"
        title="Layers (Show/Hide/Lock), Mirror Build, 3D Gizmo & GLB/Logo Import"
        className={`flex items-center gap-1 px-1.5 h-7 rounded-md border text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
          open || hiddenCount > 0 || lockedCount > 0
            ? 'bg-violet-500/25 border-violet-400/75 text-violet-100'
            : 'bg-white/8 border-white/12 text-slate-200 hover:bg-white/15'
        }`}
      >
        <Layers className="w-3 h-3 text-violet-300 shrink-0" />
        <span className="hidden xl:inline">{isAr ? 'الطبقات' : 'Layers'}</span>
        {(hiddenCount > 0 || lockedCount > 0) && (
          <span className="font-mono-tabular text-[9.5px] px-1 rounded bg-violet-400/30 text-white">
            {hiddenCount + lockedCount}
          </span>
        )}
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <div
              aria-hidden="true"
              onClick={onToggleOpen}
              className="fixed inset-0 z-40"
            />
            <div
              role="dialog"
              aria-label="Layers and Pro Build Tools"
              className="fixed left-2 right-2 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 top-[90px] z-50 sm:w-[340px] max-h-[72dvh] overflow-y-auto console-scroll rounded-xl bg-[#0a0f18] border border-cyan-400/35 shadow-[0_18px_50px_rgba(0,0,0,0.85)] p-3 flex flex-col gap-3 pointer-events-auto"
            >
          {/* Pro Build Mode Toggles */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onToggleMirrorBuild}
              aria-pressed={mirrorBuild}
              className={`px-2 py-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                mirrorBuild
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                  : 'bg-white/5 border-white/12 text-slate-300 hover:text-white'
              }`}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'تناظر L↔R' : 'Mirror L↔R'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleGizmo}
              aria-pressed={gizmoEnabled}
              className={`px-2 py-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                gizmoEnabled
                  ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                  : 'bg-white/5 border-white/12 text-slate-300 hover:text-white'
              }`}
              title="Enable 3D drag arrows on a selected fixture"
            >
              <Move3d className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'أسهم 3D' : '3D Gizmo'}</span>
            </button>
          </div>

          {/* Layer Visibility & Lock List */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10.5px] font-display font-bold uppercase tracking-wider text-slate-400">
              <span>{isAr ? 'طبقات المسرح (Layers)' : 'Stage Layers'}</span>
              {(hiddenCount > 0 || lockedCount > 0) && (
                <button
                  type="button"
                  onClick={onShowAllLayers}
                  className="text-cyan-300 hover:text-cyan-200 cursor-pointer normal-case font-semibold"
                >
                  {isAr ? 'إظهار الكل' : 'Reset all'}
                </button>
              )}
            </div>
            <div className="flex flex-col gap-1 mt-0.5">
              {BUILDER_LAYERS.map((layer) => {
                const visible = layerVisibility[layer.id];
                const locked = layerLocks[layer.id];
                const count = layerCounts[layer.id] ?? 0;
                const label =
                  language === 'ar'
                    ? layer.labelAr
                    : language === 'fr'
                      ? layer.labelFr
                      : language === 'de'
                        ? layer.labelDe
                        : layer.label;
                return (
                  <div
                    key={layer.id}
                    className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border text-xs ${
                      visible
                        ? 'bg-[#101724] border-white/10 text-slate-100'
                        : 'bg-black/40 border-white/6 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: layer.dotColor, opacity: visible ? 1 : 0.3 }}
                      />
                      <span className="truncate font-medium">{label}</span>
                      <span className="font-mono-tabular text-[10px] text-slate-400 shrink-0">
                        {count}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleLayerVisible(layer.id)}
                        aria-label={`${visible ? 'Hide' : 'Show'} ${layer.label}`}
                        aria-pressed={!visible}
                        className={`w-6 h-6 rounded flex items-center justify-center cursor-pointer ${
                          visible
                            ? 'text-slate-300 hover:bg-white/10 hover:text-white'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleLayerLock(layer.id)}
                        aria-label={`${locked ? 'Unlock' : 'Lock'} ${layer.label}`}
                        aria-pressed={locked}
                        className={`w-6 h-6 rounded flex items-center justify-center cursor-pointer ${
                          locked
                            ? 'bg-amber-500/25 text-amber-300'
                            : 'text-slate-400 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Custom 3D GLB/GLTF Importer */}
          <div className="pt-2 border-t border-white/10 flex flex-col gap-1.5">
            <div className="text-[10.5px] font-display font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Box className="w-3 h-3 text-pink-400" />
              <span>{isAr ? 'استيراد مجسّم 3D (.GLB/.GLTF)' : 'Import 3D Model (.GLB/.GLTF)'}</span>
            </div>
            <input
              ref={glbInputRef}
              type="file"
              accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) onImportGlb(file);
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => glbInputRef.current?.click()}
              className="w-full h-8 rounded-lg bg-pink-500/18 hover:bg-pink-500/28 border border-pink-400/50 text-pink-100 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isAr ? 'رفع ملف GLB / GLTF' : 'Upload .GLB / .GLTF Prop'}</span>
            </button>
            {customGlbAssets.length > 0 && (
              <div className="flex flex-col gap-1 max-h-24 overflow-y-auto console-scroll">
                {customGlbAssets.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onSelectGlbForPlace(a.id)}
                    className={`px-2 py-1 rounded text-[11px] text-left border flex items-center justify-between cursor-pointer ${
                      activeGlbId === a.id
                        ? 'bg-pink-500/25 border-pink-400 text-white font-bold'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span className="truncate">{a.name}</span>
                    <span className="font-mono-tabular text-[9.5px] text-slate-400 shrink-0 ms-1" dir="ltr">
                      {a.dims.w}×{a.dims.h}m
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Transparent Artist PNG Logo Importer */}
          <div className="pt-2 border-t border-white/10 flex flex-col gap-1.5">
            <div className="text-[10.5px] font-display font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <ImageIcon className="w-3 h-3 text-cyan-400" />
              <span>{isAr ? 'لوغو الفنان الشفاف (.PNG)' : 'Artist Stage Logo (.PNG / .SVG)'}</span>
            </div>
            <input
              ref={logoInputRef}
              type="file"
              accept=".png,.webp,.svg,image/png,image/webp,image/svg+xml"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) onImportLogo(file);
              }}
              className="hidden"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="flex-1 h-8 rounded-lg bg-cyan-500/18 hover:bg-cyan-500/28 border border-cyan-400/50 text-cyan-100 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span className="truncate">
                  {customLogoName
                    ? customLogoName
                    : isAr ? 'رفع لوغو شفاف' : 'Upload Transparent Logo'}
                </span>
              </button>
              {customLogoName && (
                <button
                  type="button"
                  onClick={onClearLogo}
                  aria-label="Remove custom artist logo"
                  className="h-8 w-8 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          </div>
          </>,
          document.body
        )}
    </div>
  );
};
