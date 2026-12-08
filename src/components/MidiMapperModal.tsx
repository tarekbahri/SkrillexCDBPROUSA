import React from 'react';
import {
  Cable,
  Keyboard,
  Play,
  Radio,
  RotateCcw,
  Usb,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import {
  formatMidiAddress,
  isWebMidiSupported,
  type MidiBinding,
  type MidiTargetAction,
} from '../utils/midiController';

interface MidiMapperModalProps {
  open: boolean;
  connectedDevices: string[];
  midiError: string | null;
  midiConnected: boolean;
  bindings: readonly MidiBinding[];
  learningAction: MidiTargetAction | null;
  lastMidiMessageLabel: string | null;
  onClose: () => void;
  onConnectMidi: () => void;
  onStartLearn: (action: MidiTargetAction | null) => void;
  onResetDefaults: () => void;
  onTestAction: (action: MidiTargetAction) => void;
}

const SHORTCUTS = [
  { key: 'P / Space', en: 'Power ON / Blackout (in console)', ar: 'تشغيل / إطفاء الإضاءة' },
  { key: 'H', en: 'Hide / Show Builder HUD', ar: 'إخفاء / إظهار أزرار البناء' },
  { key: 'R', en: 'Rotate next block +45°', ar: 'تدوير القطعة +45°' },
  { key: 'M', en: 'Toggle Mirror Build (L↔R)', ar: 'تفعيل البناء المتناظر' },
  { key: 'G', en: 'Toggle 3D Move Gizmo', ar: 'تفعيل أسهم التحريك 3D' },
  { key: 'Ctrl + Z', en: 'Undo last stage edit', ar: 'تراجع عن آخر تعديل' },
];

export const MidiMapperModal: React.FC<MidiMapperModalProps> = ({
  open,
  connectedDevices,
  midiError,
  midiConnected,
  bindings,
  learningAction,
  lastMidiMessageLabel,
  onClose,
  onConnectMidi,
  onStartLearn,
  onResetDefaults,
  onTestAction,
}) => {
  const { language } = useI18n();
  const isAr = language === 'ar';
  const supported = isWebMidiSupported();

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Web MIDI Controller Setup"
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88dvh] rounded-xl bg-[#0a0f18] border border-white/15 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#0d1422] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Usb className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>{isAr ? 'ربط كونسول MIDI حقيقي (USB)' : 'Web MIDI Hardware Controller'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isAr
                ? 'اربط Akai APC Mini أو Launchpad أو Pioneer وخصّص الفيدرات والأزرار بضغطة واحدة.'
                : 'Plug in Akai APC Mini, Launchpad, or any USB-MIDI console and map faders & pads with MIDI Learn.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close MIDI Setup"
            className="h-8 w-8 rounded-lg bg-white/8 hover:bg-rose-500/25 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Connect Bar */}
        <div className="px-4 sm:px-6 py-3 bg-[#080c14] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <button
              type="button"
              onClick={onConnectMidi}
              disabled={!supported}
              className={`h-8 px-3 rounded-lg font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                !supported
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : midiConnected
                    ? 'bg-emerald-500/20 border border-emerald-400/60 text-emerald-200'
                    : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
              }`}
            >
              <Cable className="w-3.5 h-3.5" />
              <span>
                {!supported
                  ? isAr ? 'المتصفح لا يدعم Web MIDI' : 'Web MIDI Unavailable'
                  : midiConnected
                    ? isAr ? `متصل (${connectedDevices.length})` : `Connected (${connectedDevices.length})`
                    : isAr ? 'اتصال بجهاز USB-MIDI' : 'Connect USB-MIDI'}
              </span>
            </button>

            {connectedDevices.length > 0 && (
              <span className="text-emerald-300 font-medium truncate max-w-[260px]">
                {connectedDevices.join(', ')}
              </span>
            )}
            {midiConnected && connectedDevices.length === 0 && (
              <span className="text-amber-300">
                {isAr ? 'جاهز — أوصل جهاز MIDI بالـUSB ليظهر فوراً' : 'Listening — plug in a USB-MIDI controller'}
              </span>
            )}
            {lastMidiMessageLabel && (
              <span dir="ltr" className="font-mono-tabular text-[11px] px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-200 border border-cyan-400/30">
                IN: {lastMidiMessageLabel}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onResetDefaults}
            className="h-8 px-2.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/12 text-slate-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{isAr ? 'الإعداد الافتراضي' : 'Reset'}</span>
          </button>
        </div>

        {midiError && (
          <div className="px-4 sm:px-6 py-2 bg-rose-950/60 border-b border-rose-500/35 text-xs text-rose-200">
            {midiError}
          </div>
        )}

        {/* Mappings List */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 flex flex-col gap-5 console-scroll">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {bindings.map((b) => {
              const isLearning = learningAction === b.action;
              return (
                <div
                  key={b.action}
                  className={`px-3 py-2 rounded-lg border flex items-center justify-between gap-2 transition-colors ${
                    isLearning
                      ? 'bg-amber-500/15 border-amber-400 text-white'
                      : 'bg-[#0f1625] border-white/10 text-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {isAr ? b.labelAr : b.label}
                    </div>
                    <div className="text-[10.5px] font-mono-tabular text-slate-400 mt-0.5" dir="ltr">
                      {isLearning ? 'Move a fader or press a pad...' : formatMidiAddress(b)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onStartLearn(isLearning ? null : b.action)}
                      className={`h-7 px-2 rounded text-[10.5px] font-bold flex items-center gap-1 cursor-pointer border ${
                        isLearning
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-white/6 hover:bg-cyan-500/20 border-white/12 text-cyan-200'
                      }`}
                    >
                      <Radio className="w-3 h-3" />
                      <span>{isLearning ? (isAr ? 'إلغاء' : 'Cancel') : 'Learn'}</span>
                    </button>
                    {b.mode !== 'fader' && (
                      <button
                        type="button"
                        onClick={() => onTestAction(b.action)}
                        title={isAr ? 'تجربة فورية' : 'Test Trigger'}
                        aria-label={`Test ${b.label}`}
                        className="h-7 w-7 rounded bg-white/6 hover:bg-emerald-500/25 border border-white/12 text-emerald-300 flex items-center justify-center cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Keyboard Shortcut Reference */}
          <div className="pt-3 border-t border-white/10">
            <h3 className="text-xs font-display font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 mb-2.5">
              <Keyboard className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isAr ? 'اختصارات لوحة المفاتيح السريعة' : 'Pro Keyboard Shortcuts'}</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
              {SHORTCUTS.map((s) => (
                <div
                  key={s.key}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-white/4 border border-white/8"
                >
                  <span className="text-slate-300">{isAr ? s.ar : s.en}</span>
                  <kbd
                    dir="ltr"
                    className="px-1.5 py-0.5 rounded bg-black/60 border border-white/20 font-mono-tabular text-[10.5px] text-cyan-200 shrink-0"
                  >
                    {s.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
