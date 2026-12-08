import React, { useEffect, useState } from 'react';
import { Monitor, Radio, Sliders, Smartphone, Wifi, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { DualConnectionStatus, DualScreenRole } from '../sync/DualScreenPeer';

interface DualScreenModalProps {
  open: boolean;
  role: DualScreenRole;
  status: DualConnectionStatus;
  roomCode: string;
  error: string | null;
  onClose: () => void;
  onStartDisplay: () => void;
  onConnectController: (code: string) => void;
  onDisconnect: () => void;
}

export const DualScreenModal: React.FC<DualScreenModalProps> = ({
  open,
  role,
  status,
  roomCode,
  error,
  onClose,
  onStartDisplay,
  onConnectController,
  onDisconnect,
}) => {
  const { t } = useI18n();
  const [inputCode, setInputCode] = useState('');

  useEffect(() => {
    if (open && role === 'controller' && roomCode) {
      setInputCode(roomCode);
    }
  }, [open, role, roomCode]);

  if (!open) return null;

  const isBusy = status === 'initializing' || status === 'connecting';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConnectController(inputCode);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Dual-Screen Link"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0b0e16] border border-cyan-400/30 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-black/40">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-cyan-400" />
            <h2 className="font-display text-sm sm:text-base font-bold tracking-wide text-white">
              {t.dualTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-xs text-slate-300 leading-relaxed">{t.dualDesc}</p>

          {error && (
            <div
              className={`p-2.5 rounded-xl border text-xs ${
                status === 'connecting'
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                  : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
              }`}
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Mode A: Stage Display (iPhone Receiver) */}
            <div className="rounded-xl bg-white/5 border border-white/12 p-3.5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-cyan-300 font-display text-sm font-bold">
                  <Monitor className="w-4 h-4" />
                  <span>Stage Display</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-300 leading-snug">
                  iPhone Receiver. Hides all menus for a 100% unobstructed full-screen 3D stage and
                  shows a 4-digit Room Code.
                </p>
              </div>

              <button
                type="button"
                onClick={onStartDisplay}
                disabled={isBusy}
                className="w-full py-2.5 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>
                  {status === 'initializing' ? '...' : t.dualStartDisplay}
                </span>
              </button>
            </div>

            {/* Mode B: Remote Controller (Huawei Sender) */}
            <form
              onSubmit={handleSubmit}
              className="rounded-xl bg-white/5 border border-white/12 p-3.5 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2 text-amber-300 font-display text-sm font-bold">
                  <Sliders className="w-4 h-4" />
                  <span>Remote Controller</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-300 leading-snug">
                  Sender phone. Pauses heavy 3D rendering to save battery and turns your screen into
                  a live Pro Lighting Console.
                </p>
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="4-digit code (e.g. 5924)"
                  aria-label="4-digit Room Code"
                  className="w-full h-10 px-3 rounded-xl bg-black/65 border border-white/20 text-center font-mono-tabular text-base font-bold tracking-[0.3em] text-white placeholder:text-slate-500 placeholder:text-xs placeholder:tracking-normal outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={inputCode.length !== 4 || isBusy}
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Wifi className="w-3.5 h-3.5" />
                  <span>{status === 'connecting' ? '...' : t.dualConnect}</span>
                </button>
              </div>
            </form>
          </div>

          {role !== 'none' && (
            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-300 font-mono-tabular">
                Active: {role === 'display' ? 'Stage Display' : 'Remote Controller'} · Room{' '}
                {roomCode || '----'} ({status})
              </span>
              <button
                type="button"
                onClick={onDisconnect}
                className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-xs font-semibold text-rose-200 cursor-pointer"
              >
                {isBusy ? 'Cancel' : 'Disconnect'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
