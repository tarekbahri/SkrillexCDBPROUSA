import React from 'react';
import { Camera } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { CAMERA_PRESETS, type CameraPresetId } from '../types/stage';

interface CameraBarProps {
  activePreset: CameraPresetId;
  onSelectPreset: (id: CameraPresetId) => void;
  showCinemaOrbit?: boolean;
  cinemaOrbit?: boolean;
  onToggleCinemaOrbit?: () => void;
  onOpenCamPathSetup?: () => void;
  embedded?: boolean;
}

const PRESET_ORDER: CameraPresetId[] = ['front', 'top', 'dj', 'rail', 'crowd'];

export const CameraBar: React.FC<CameraBarProps> = ({
  activePreset,
  onSelectPreset,
  showCinemaOrbit = false,
  cinemaOrbit = false,
  onToggleCinemaOrbit,
  onOpenCamPathSetup,
  embedded = false,
}) => {
  const { t } = useI18n();
  const presetLabels: Record<CameraPresetId, string> = {
    front: t.camFront,
    top: t.camTop,
    dj: t.camStageView,
    rail: t.camFrontRail,
    crowd: t.camAngle,
  };

  return (
    <div
      className={
        embedded
          ? 'flex flex-nowrap items-center gap-0.5 p-0.5 rounded-lg bg-black/70 backdrop-blur-md border border-white/15 shadow-xl max-w-full overflow-x-auto whitespace-nowrap no-scrollbar h-8'
          : 'absolute top-2 right-2 z-20 flex flex-nowrap items-center gap-0.5 p-0.5 rounded-lg bg-[#0b0f17]/90 backdrop-blur-md border border-white/15 shadow-xl max-w-[calc(100vw-16px)] overflow-x-auto whitespace-nowrap no-scrollbar h-8'
      }
      role="group"
      aria-label="Camera Presets"
    >
      <span className="hidden sm:flex items-center px-1.5 text-slate-400 shrink-0">
        <Camera className="w-3 h-3" />
      </span>
      {PRESET_ORDER.map((id) => {
        const isActive = !cinemaOrbit && activePreset === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectPreset(id)}
            className={`px-1.5 h-7 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isActive
                ? 'bg-white/15 text-white border border-white/25'
                : 'text-slate-300 hover:text-white hover:bg-white/8 border border-transparent'
            }`}
          >
            {presetLabels[id] ?? CAMERA_PRESETS[id].label}
          </button>
        );
      })}

      {showCinemaOrbit && onOpenCamPathSetup && (
        <>
          <span className="w-px h-4 bg-white/15 mx-0.5 shrink-0" />
          <button
            type="button"
            onClick={onOpenCamPathSetup}
            title={t.camPathSetup}
            className="px-1.5 h-7 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 border bg-white/5 text-cyan-200 hover:text-white hover:bg-cyan-500/20 border-cyan-400/30"
          >
            <span aria-hidden="true">🎥</span>
            <span>{t.camPathSetup}</span>
          </button>
        </>
      )}

      {showCinemaOrbit && onToggleCinemaOrbit && (
        <button
          type="button"
          onClick={onToggleCinemaOrbit}
          aria-pressed={cinemaOrbit}
          title={t.camCinemaOrbit}
          className={`px-1.5 h-7 rounded-md text-[11px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 border ${
            cinemaOrbit
              ? 'bg-cyan-500/25 text-cyan-100 border-cyan-400/60 shadow-[0_0_12px_rgba(34,211,238,0.25)]'
              : 'bg-white/5 text-slate-300 hover:text-white hover:bg-white/10 border-white/10'
          }`}
        >
          <span aria-hidden="true">🎬</span>
          <span>{t.camCinemaOrbit}</span>
        </button>
      )}
    </div>
  );
};
