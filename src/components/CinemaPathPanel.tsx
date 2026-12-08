import React from 'react';
import { Play, Plus, RotateCcw, Square, Trash2, X } from 'lucide-react';
import {
  CINEMA_MAX_DURATION_SEC,
  CINEMA_MAX_KEYFRAMES,
  CINEMA_MAX_SPEED,
  CINEMA_MIN_DURATION_SEC,
  CINEMA_MIN_KEYFRAMES,
  CINEMA_MIN_SPEED,
  CINEMA_WAYPOINT_PRESETS,
  addCinemaKeyframe,
  createDefaultCinemaPath,
  normalizeCinemaPath,
  removeCinemaKeyframe,
  updateCinemaKeyframe,
  type CinemaPathConfig,
  type CinemaWaypointPreset,
} from '../stage/cinemaPath';

interface CinemaPathPanelProps {
  isOpen: boolean;
  cinemaPath: CinemaPathConfig | undefined;
  cinemaOrbit: boolean;
  onChangePath: (nextPath: CinemaPathConfig) => void;
  onLaunchFlight: () => void;
  onStopFlight: () => void;
  onClose: () => void;
}

export const CinemaPathPanel: React.FC<CinemaPathPanelProps> = ({
  isOpen,
  cinemaPath,
  cinemaOrbit,
  onChangePath,
  onLaunchFlight,
  onStopFlight,
  onClose,
}) => {
  if (!isOpen) return null;

  const path = normalizeCinemaPath(cinemaPath);
  const canAdd = path.keyframes.length < CINEMA_MAX_KEYFRAMES;
  const canRemove = path.keyframes.length > CINEMA_MIN_KEYFRAMES;

  const totalSec =
    path.keyframes.reduce((sum, kf) => sum + kf.durationSec, 0) +
    (path.loopOrbit360 ? 8 : 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-label="Cinema Camera Path Setup"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0b0f18]/95 border border-cyan-400/35 shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]">
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-black/35">
          <div className="flex items-center gap-2 min-w-0">
            <span aria-hidden="true" className="text-base">
              🎥
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold tracking-wider text-white uppercase truncate">
                Cam Path Setup
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Pre-show camera flight ({path.keyframes.length} steps · {totalSec}s loop)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Cam Path Setup"
            className="p-1.5 rounded-lg bg-white/8 hover:bg-white/18 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Keyframes List */}
        <div className="p-3.5 overflow-y-auto console-scroll flex flex-col gap-2.5">
          {path.keyframes.map((kf, idx) => (
            <div
              key={kf.id}
              className="p-2.5 rounded-xl bg-white/[0.04] border border-white/12 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 font-mono-tabular text-[10.5px] font-bold text-cyan-200 shrink-0">
                    Step {idx + 1}
                  </span>
                  <select
                    aria-label={`Step ${idx + 1} camera waypoint`}
                    value={kf.preset}
                    onChange={(e) =>
                      onChangePath(
                        updateCinemaKeyframe(path, kf.id, {
                          preset: e.target.value as CinemaWaypointPreset,
                        })
                      )
                    }
                    className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-[#06090f] border border-white/15 text-xs font-semibold text-white outline-none focus:border-cyan-400 cursor-pointer"
                  >
                    {CINEMA_WAYPOINT_PRESETS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {canRemove && (
                  <button
                    type="button"
                    onClick={() => onChangePath(removeCinemaKeyframe(path, kf.id))}
                    aria-label={`Remove step ${idx + 1}`}
                    title="Remove step"
                    className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/35 border border-rose-400/30 text-rose-200 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <span>Duration</span>
                    <span className="font-mono-tabular font-bold text-cyan-300">
                      {kf.durationSec}s
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={`Step ${idx + 1} duration`}
                    min={CINEMA_MIN_DURATION_SEC}
                    max={CINEMA_MAX_DURATION_SEC}
                    step={0.5}
                    value={kf.durationSec}
                    onChange={(e) =>
                      onChangePath(
                        updateCinemaKeyframe(path, kf.id, {
                          durationSec: parseFloat(e.target.value),
                        })
                      )
                    }
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <span>Transition Speed</span>
                    <span className="font-mono-tabular font-bold text-amber-300">
                      {kf.transitionSpeed.toFixed(1)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={`Step ${idx + 1} transition speed`}
                    min={CINEMA_MIN_SPEED}
                    max={CINEMA_MAX_SPEED}
                    step={0.1}
                    value={kf.transitionSpeed}
                    onChange={(e) =>
                      onChangePath(
                        updateCinemaKeyframe(path, kf.id, {
                          transitionSpeed: parseFloat(e.target.value),
                        })
                      )
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          ))}

          {/* Add Step + 360° Orbit Loop Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => onChangePath(addCinemaKeyframe(path))}
              disabled={!canAdd}
              className="px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 disabled:opacity-35 border border-white/15 text-xs font-semibold text-slate-100 flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-cyan-300" />
              <span>Add Keyframe ({path.keyframes.length}/{CINEMA_MAX_KEYFRAMES})</span>
            </button>

            <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={path.loopOrbit360}
                onChange={(e) =>
                  onChangePath({ ...path, loopOrbit360: e.target.checked })
                }
                className="accent-cyan-400 cursor-pointer"
              />
              <span>End with 360° Orbit</span>
            </label>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 border-t border-white/10 bg-black/40 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onChangePath(createDefaultCinemaPath())}
            className="px-3 py-2 rounded-lg bg-white/8 hover:bg-white/16 border border-white/15 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-300" />
            <span>Reset Path</span>
          </button>

          <div className="flex items-center gap-2">
            {cinemaOrbit && (
              <button
                type="button"
                onClick={onStopFlight}
                className="px-3 py-2 rounded-lg bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/50 text-xs font-bold text-rose-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop Flight</span>
              </button>
            )}
            <button
              type="button"
              onClick={onLaunchFlight}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-[0_0_16px_rgba(34,211,238,0.35)] cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Launch Cinema Flight</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
