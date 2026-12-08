import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  CircleDot,
  Square,
  Video,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { formatRecordingClock, pickSupportedVideoFormat } from '../utils/showRecorder';

interface ShowRecorderModalProps {
  open: boolean;
  isRecording: boolean;
  recordingSeconds: number;
  lastSavedMessage: string | null;
  errorMessage: string | null;
  onClose: () => void;
  onStartRecording: (opts: { includeAudio: boolean; hideHud: boolean; bitrateMbps: number }) => void;
  onStopRecording: () => void;
  onCaptureSnapshot: (scale: 1 | 2) => void;
}

export const ShowRecorderModal: React.FC<ShowRecorderModalProps> = ({
  open,
  isRecording,
  recordingSeconds,
  lastSavedMessage,
  errorMessage,
  onClose,
  onStartRecording,
  onStopRecording,
  onCaptureSnapshot,
}) => {
  const { language } = useI18n();
  const isAr = language === 'ar';
  const [includeAudio, setIncludeAudio] = useState(true);
  const [hideHud, setHideHud] = useState(true);
  const [bitrateMbps, setBitrateMbps] = useState<number>(10);

  if (!open) return null;

  const fmt = pickSupportedVideoFormat();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Show Video Recorder & Snapshot Render"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl bg-[#0a0f18] border border-white/15 shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-5 py-3.5 border-b border-white/10 bg-[#0d1422] flex items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Video className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{isAr ? 'تسجيل العرض وصور رندر للعملاء' : 'Show Recorder & Render Export'}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Recorder"
            className="h-8 w-8 rounded-lg bg-white/8 hover:bg-rose-500/25 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {/* Video Recorder Section */}
          <div className="rounded-lg bg-[#0f1625] border border-white/10 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-display font-bold uppercase tracking-wider text-slate-200">
                {isAr ? 'تسجيل فيديو 3D نظيف' : 'Clean 3D Video Capture'}
              </span>
              <span dir="ltr" className="text-[10.5px] font-mono-tabular text-cyan-300">
                .{fmt.extension.toUpperCase()} · 30fps
              </span>
            </div>

            <div className="flex flex-col gap-2 text-xs text-slate-300">
              <label className="flex items-center justify-between cursor-pointer">
                <span>{isAr ? 'تضمين صوت الأغنية / المايك' : 'Include track / mic audio'}</span>
                <input
                  type="checkbox"
                  checked={includeAudio}
                  disabled={isRecording}
                  onChange={(e) => setIncludeAudio(e.target.checked)}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>{isAr ? 'إخفاء أزرار الواجهة أثناء التسجيل' : 'Auto-hide Builder HUD while recording'}</span>
                <input
                  type="checkbox"
                  checked={hideHud}
                  disabled={isRecording}
                  onChange={(e) => setHideHud(e.target.checked)}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span>{isAr ? 'جودة الفيديو' : 'Video Bitrate'}</span>
                <div className="flex items-center gap-1">
                  {[
                    { mbps: 5, label: '720p' },
                    { mbps: 10, label: '1080p' },
                    { mbps: 18, label: 'Ultra' },
                  ].map((opt) => (
                    <button
                      key={opt.mbps}
                      type="button"
                      disabled={isRecording}
                      onClick={() => setBitrateMbps(opt.mbps)}
                      className={`px-2 py-1 rounded text-[10.5px] font-bold border cursor-pointer ${
                        bitrateMbps === opt.mbps
                          ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                          : 'bg-white/5 border-white/12 text-slate-300 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {isRecording ? (
              <button
                type="button"
                onClick={onStopRecording}
                className="w-full h-10 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-display font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>
                  {isAr ? 'إيقاف وحفظ الفيديو' : 'STOP & SAVE VIDEO'} ({formatRecordingClock(recordingSeconds)})
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onStartRecording({ includeAudio, hideHud, bitrateMbps });
                  onClose();
                }}
                className="w-full h-10 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-display font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <CircleDot className="w-4 h-4" />
                <span>{isAr ? 'بدء تسجيل الفيديو' : 'START RECORDING'}</span>
              </button>
            )}
          </div>

          {/* Clean Still Render Section */}
          <div className="rounded-lg bg-[#0f1625] border border-white/10 p-4 flex flex-col gap-2.5">
            <span className="text-xs font-display font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isAr ? 'صورة رندر نظيفة بلا أزرار (PNG)' : 'Clean Stage Render Snapshot (PNG)'}</span>
            </span>
            <p className="text-[11px] text-slate-400">
              {isAr
                ? 'يلتقط صورة صافية مباشرة من مشهد الـ3D مع الإضاءة والليزر جاهزة للعملاء.'
                : 'Captures directly from the 3D WebGL frame with zero UI overlays, ready for client pitches.'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onCaptureSnapshot(1)}
                className="h-9 rounded-lg bg-white/8 hover:bg-white/16 border border-white/15 text-white text-xs font-bold cursor-pointer"
              >
                {isAr ? 'صورة HD (1×)' : 'HD Render (1×)'}
              </button>
              <button
                type="button"
                onClick={() => onCaptureSnapshot(2)}
                className="h-9 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                {isAr ? 'صورة 4K (2×)' : 'Hi-Res 4K (2×)'}
              </button>
            </div>
          </div>

          {lastSavedMessage && (
            <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{lastSavedMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs">
              {errorMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
