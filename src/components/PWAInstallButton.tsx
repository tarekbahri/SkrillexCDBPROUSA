import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        title="Install CDBPRO as a full-screen standalone app"
        className="flex items-center gap-1 px-2 h-7 rounded-md text-[11px] font-semibold bg-cyan-500/15 border border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/25 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3 h-3 shrink-0" />
        <span className="hidden lg:inline">Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="Install Borderless iPhone App"
          className="flex items-center gap-1 px-2 h-7 rounded-md text-[11px] font-semibold bg-cyan-500/15 border border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/25 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Share className="w-3 h-3 shrink-0" />
          <span className="hidden md:inline">iOS App</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#0d1018] border border-cyan-400/35 p-5 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-base font-bold text-white">
                  Borderless iPhone Setup
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg bg-white/8 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Launch <strong className="text-white">CDBPRO</strong> completely borderless with zero Safari bars:
              </p>
              <ol className="mt-3 space-y-2 text-xs text-slate-200 list-decimal list-inside">
                <li>
                  Tap the <strong className="text-cyan-300">Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong className="text-cyan-300">Add to Home Screen</strong>.
                </li>
                <li>
                  Open <strong className="text-white">CDBPRO</strong> from your Home Screen for pure edge-to-edge 3D visuals.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
