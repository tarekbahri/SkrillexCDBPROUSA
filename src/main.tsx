import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { AuthProvider } from './auth/AuthContext.tsx';
import { I18nProvider } from './i18n/I18nContext.tsx';
import './index.css';

if ('serviceWorker' in navigator) {
  const isTopLevelProd = import.meta.env.PROD && window.self === window.top;
  if (isTopLevelProd) {
    try {
      registerSW({ immediate: true });
    } catch {
      // Ignore SW registration failure in restricted contexts
    }
  } else {
    void navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .catch(() => {});
    if ('caches' in window) {
      void caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((k) => k.includes('workbox') || k.includes('precache'))
              .map((k) => caches.delete(k))
          )
        )
        .catch(() => {});
    }
  }
}

interface ErrorBoundaryState {
  error: Error | null;
}

class RootErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('BEYOND3D runtime error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="w-screen h-dvh flex items-center justify-center bg-black text-slate-100 p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#0d1018] border border-rose-500/40 p-6 text-center space-y-3">
            <h1 className="font-display text-lg font-bold text-white">
              BEYOND3D Initialization Error
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              {this.state.error.message || 'An unexpected rendering error occurred.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    <I18nProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </I18nProvider>
  </RootErrorBoundary>
);
