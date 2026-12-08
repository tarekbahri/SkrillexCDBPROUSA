import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';

interface IntroSplashScreenProps {
  onComplete: () => void;
  onFadeStart?: () => void;
  onUserInteract?: () => void;
}

const INTRO_DURATION_MS = 5000;
const FADE_OUT_MS = 700;

interface HazePuff {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  hue: 'cyan' | 'purple' | 'amber';
  alpha: number;
  phase: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

type HueKey = 'cyan' | 'purple' | 'amber';

const COLORS: Record<HueKey, { r: number; g: number; b: number; beam: string; core: string }> = {
  cyan: { r: 0, g: 240, b: 255, beam: '0, 240, 255', core: '207, 250, 254' },
  purple: { r: 168, g: 85, b: 247, beam: '168, 85, 247', core: '243, 232, 255' },
  amber: { r: 245, g: 158, b: 11, beam: '245, 158, 11', core: '254, 243, 199' },
};

function createRadialSprite(rgb: { r: number; g: number; b: number }, size: number, coreHot: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d');
  if (!gctx) return c;
  const half = size * 0.5;
  const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
  if (coreHot) {
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.28, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.75)`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else {
    grad.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 1)`);
    grad.addColorStop(0.55, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.35)`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  }
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, size, size);
  return c;
}

export const IntroSplashScreen: React.FC<IntroSplashScreenProps> = ({
  onComplete,
  onFadeStart,
  onUserInteract,
}) => {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const progressLabelRef = useRef<HTMLSpanElement | null>(null);
  const [fadingOut, setFadingOut] = useState<boolean>(false);
  const [useCustomVideo, setUseCustomVideo] = useState<boolean>(false);
  const [logoVisible, setLogoVisible] = useState<boolean>(false);
  const completedRef = useRef<boolean>(false);
  const fadeTimerRef = useRef<number | null>(null);
  const onFadeStartRef = useRef(onFadeStart);
  onFadeStartRef.current = onFadeStart;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const triggerExit = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setFadingOut(true);
    onFadeStartRef.current?.();
    fadeTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current();
    }, FADE_OUT_MS);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => setLogoVisible(true), 60);
    return () => {
      window.clearTimeout(t);
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, []);

  // Optional /intro.mp4 detection (only activates if a real video file exists in public/)
  useEffect(() => {
    let cancelled = false;
    fetch('/intro.mp4', { method: 'HEAD' })
      .then((res) => {
        if (cancelled) return;
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && ct.startsWith('video/')) {
          setUseCustomVideo(true);
        }
      })
      .catch(() => {
        // Fallback silently to built-in 3D laser & smoke show
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 5-second progress timer + auto fade-out (updates DOM refs directly to avoid 60fps React re-renders)
  useEffect(() => {
    let rafId = 0;
    const start = performance.now();
    let lastPctInt = -1;

    const tick = (now: number) => {
      if (completedRef.current) return;
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / INTRO_DURATION_MS) * 100);
      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${pct.toFixed(1)}%`;
      }
      const pctInt = Math.round(pct);
      if (pctInt !== lastPctInt) {
        lastPctInt = pctInt;
        if (progressLabelRef.current) {
          progressLabelRef.current.textContent = `${pctInt}%`;
        }
      }
      if (elapsed >= INTRO_DURATION_MS) {
        triggerExit();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [triggerExit]);

  // Built-in 60fps 3D Concert Stage, Sweeping Cyan/Purple/Amber Lasers & Arena Haze Canvas
  useEffect(() => {
    if (useCustomVideo) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const isCoarseMobile =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches ||
        /Android|Mobile/i.test(navigator.userAgent));

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = isCoarseMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);

    let bgGrad: CanvasGradient | null = null;
    let floorGlow: CanvasGradient | null = null;
    let deckGrad: CanvasGradient | null = null;
    let horizonY = height * 0.64;
    let vanishX = width * 0.5;
    let floorH = height - horizonY;
    let deckW = Math.min(width * 0.56, 680);

    const hazeSprites: Record<HueKey, HTMLCanvasElement> = {
      cyan: createRadialSprite(COLORS.cyan, 128, false),
      purple: createRadialSprite(COLORS.purple, 128, false),
      amber: createRadialSprite(COLORS.amber, 128, false),
    };
    const flareSprites: Record<HueKey, HTMLCanvasElement> = {
      cyan: createRadialSprite(COLORS.cyan, 64, true),
      purple: createRadialSprite(COLORS.purple, 64, true),
      amber: createRadialSprite(COLORS.amber, 64, true),
    };

    const rebuildCachedGradients = () => {
      horizonY = height * 0.64;
      vanishX = width * 0.5;
      floorH = height - horizonY;
      deckW = Math.min(width * 0.56, 680);

      bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.42,
        10,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78
      );
      bgGrad.addColorStop(0, '#09111e');
      bgGrad.addColorStop(0.45, '#05070d');
      bgGrad.addColorStop(1, '#000000');

      floorGlow = ctx.createLinearGradient(0, horizonY, 0, height);
      floorGlow.addColorStop(0, 'rgba(0, 240, 255, 0.14)');
      floorGlow.addColorStop(0.35, 'rgba(168, 85, 247, 0.06)');
      floorGlow.addColorStop(1, 'rgba(0, 0, 0, 0.95)');

      deckGrad = ctx.createLinearGradient(vanishX - deckW / 2, 0, vanishX + deckW / 2, 0);
      deckGrad.addColorStop(0, 'rgba(0, 240, 255, 0)');
      deckGrad.addColorStop(0.25, 'rgba(0, 240, 255, 0.55)');
      deckGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.7)');
      deckGrad.addColorStop(0.75, 'rgba(245, 158, 11, 0.55)');
      deckGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = isCoarseMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildCachedGradients();
    };
    resize();
    window.addEventListener('resize', resize);

    const puffCount = isCoarseMobile ? 7 : 12;
    const hazePuffs: HazePuff[] = Array.from({ length: puffCount }, (_, i) => ({
      x: (i / puffCount) * width,
      y: height * (0.28 + ((i * 37) % 52) / 100),
      r: Math.max(width, height) * (0.16 + ((i * 19) % 14) / 100),
      vx: (i % 2 === 0 ? 1 : -1) * (10 + (i % 5) * 4),
      vy: ((i % 3) - 1) * 3,
      hue: i % 3 === 0 ? 'cyan' : i % 3 === 1 ? 'purple' : 'amber',
      alpha: 0.055 + (i % 4) * 0.016,
      phase: i * 0.9,
    }));

    const moteCount = isCoarseMobile ? 22 : 48;
    const dustMotes: DustMote[] = Array.from({ length: moteCount }, (_, i) => ({
      x: ((i * 73) % 100) * 0.01 * width,
      y: ((i * 41) % 100) * 0.01 * height,
      vx: ((i % 5) - 2) * 5,
      vy: -6 - (i % 6) * 2.5,
      size: 0.8 + (i % 3) * 0.65,
      alpha: 0.25 + (i % 5) * 0.12,
      phase: i * 0.7,
    }));

    const drawLaserBeam = (
      sx: number,
      sy: number,
      angle: number,
      length: number,
      spread: number,
      rgb: { beam: string; core: string },
      intensity: number
    ) => {
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const ex = sx + cosA * length;
      const ey = sy + sinA * length;
      const perpX = -sinA;
      const perpY = cosA;
      const halfEndW = Math.max(4, Math.tan(spread) * length);

      // Volumetric outer haze cone (single flat additive polygon — zero per-frame gradient allocation)
      ctx.fillStyle = `rgba(${rgb.beam}, ${(0.13 * intensity).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(sx - perpX * 2, sy - perpY * 2);
      ctx.lineTo(sx + perpX * 2, sy + perpY * 2);
      ctx.lineTo(ex + perpX * halfEndW, ey + perpY * halfEndW);
      ctx.lineTo(ex - perpX * halfEndW, ey - perpY * halfEndW);
      ctx.closePath();
      ctx.fill();

      // Mid-beam glow envelope
      ctx.strokeStyle = `rgba(${rgb.beam}, ${(0.34 * intensity).toFixed(3)})`;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Hot laser core ray
      ctx.strokeStyle = `rgba(${rgb.core}, ${(0.78 * intensity).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    };

    let rafId = 0;
    const startTime = performance.now();
    let prevTime = startTime;
    let lastDrawTime = 0;
    const minFrameGapMs = isCoarseMobile ? 32 : 0;

    const render = (now: number) => {
      if (minFrameGapMs > 0 && now - lastDrawTime < minFrameGapMs) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      lastDrawTime = now;
      const dt = Math.min(0.06, (now - prevTime) / 1000);
      prevTime = now;
      const t = (now - startTime) / 1000;

      // 1. Deep Obsidian Arena Backdrop (cached gradient)
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      if (bgGrad) {
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. 3D Perspective Concert Stage Floor Grid & Deck Horizon
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, horizonY, width, floorH);
      ctx.clip();

      if (floorGlow) {
        ctx.fillStyle = floorGlow;
        ctx.fillRect(0, horizonY, width, floorH);
      }

      // Perspective radial lines (batched single path)
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.17)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = -14; i <= 14; i++) {
        ctx.moveTo(vanishX + i * (width * 0.032), horizonY);
        ctx.lineTo(vanishX + i * (width * 0.145), height + 10);
      }
      ctx.stroke();

      // Receding horizontal grid lines
      for (let row = 0; row < 10; row++) {
        const norm = (row + ((t * 0.55) % 1)) / 10;
        const y = horizonY + Math.pow(norm, 2.05) * floorH;
        ctx.strokeStyle = `rgba(34, 211, 238, ${(0.06 + norm * 0.22).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();

      // Stage Truss Silhouette & Horizon Rim
      const trussY = Math.max(height * 0.14, 72);
      const trussLeft = width * 0.14;
      const trussRight = width * 0.86;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(trussLeft, trussY);
      ctx.lineTo(trussRight, trussY);
      ctx.moveTo(trussLeft, trussY - 12);
      ctx.lineTo(trussRight, trussY - 12);
      ctx.stroke();

      // Upstage deck glowing trim
      if (deckGrad) {
        ctx.fillStyle = deckGrad;
        ctx.fillRect(vanishX - deckW / 2, horizonY - 1.5, deckW, 3);
      }

      // 3. Drifting Volumetric Arena Haze / Smoke Clouds (Pre-rendered offscreen sprites)
      ctx.globalCompositeOperation = 'lighter';
      for (const puff of hazePuffs) {
        puff.x += puff.vx * dt;
        puff.y += Math.sin(t * 0.7 + puff.phase) * 6 * dt + puff.vy * dt;
        if (puff.x < -puff.r) puff.x = width + puff.r;
        if (puff.x > width + puff.r) puff.x = -puff.r;

        const pulse = 0.8 + 0.2 * Math.sin(t * 1.1 + puff.phase);
        ctx.globalAlpha = puff.alpha * pulse;
        ctx.drawImage(
          hazeSprites[puff.hue],
          puff.x - puff.r,
          puff.y - puff.r,
          puff.r * 2,
          puff.r * 2
        );
      }
      ctx.globalAlpha = 1;

      // 4. Sweeping Overhead Moving-Head & Laser Array Beams (Cyan, Purple, Amber)
      const beamLen = Math.max(width, height) * 1.15;
      const overheadEmitters = [
        { x: width * 0.2, y: trussY, hue: 'cyan' as const, base: Math.PI * 0.42, amp: 0.46, speed: 1.35, phase: 0.0 },
        { x: width * 0.35, y: trussY, hue: 'purple' as const, base: Math.PI * 0.47, amp: 0.42, speed: 1.55, phase: 1.1 },
        { x: width * 0.5, y: trussY, hue: 'amber' as const, base: Math.PI * 0.5, amp: 0.48, speed: 1.15, phase: 2.0 },
        { x: width * 0.65, y: trussY, hue: 'purple' as const, base: Math.PI * 0.53, amp: 0.42, speed: 1.55, phase: 3.1 },
        { x: width * 0.8, y: trussY, hue: 'cyan' as const, base: Math.PI * 0.58, amp: 0.46, speed: 1.35, phase: 4.2 },
      ];

      for (const em of overheadEmitters) {
        const rgb = COLORS[em.hue];
        const sweep = Math.sin(t * em.speed + em.phase) * em.amp;
        for (let ray = -2; ray <= 2; ray++) {
          const rayAngle = em.base + sweep + ray * 0.065 * (0.7 + 0.3 * Math.cos(t * 2.2 + em.phase));
          const rayAlpha = ray === 0 ? 0.95 : 0.62;
          drawLaserBeam(em.x, em.y, rayAngle, beamLen, 0.022, rgb, rayAlpha);
        }
        ctx.drawImage(flareSprites[em.hue], em.x - 26, em.y - 26, 52, 52);
      }

      // 5. Upstage Floor Laser Fans Sweeping Skyward (Cyan + Amber + Purple)
      const stageEmitters = [
        { x: width * 0.24, y: horizonY, hue: 'amber' as const, phase: 0.3 },
        { x: width * 0.5, y: horizonY, hue: 'cyan' as const, phase: 1.7 },
        { x: width * 0.76, y: horizonY, hue: 'purple' as const, phase: 2.9 },
      ];

      for (const em of stageEmitters) {
        const rgb = COLORS[em.hue];
        const fanTilt = Math.sin(t * 1.45 + em.phase) * 0.45;
        for (let k = -3; k <= 3; k++) {
          const angle = -Math.PI / 2 + fanTilt + k * 0.11;
          drawLaserBeam(em.x, em.y, angle, beamLen * 0.85, 0.016, rgb, k === 0 ? 0.88 : 0.52);
        }
        ctx.drawImage(flareSprites[em.hue], em.x - 22, em.y - 22, 44, 44);
      }

      // 6. Floating Illuminated Haze Dust Particles
      for (const mote of dustMotes) {
        mote.x += mote.vx * dt;
        mote.y += mote.vy * dt;
        if (mote.y < -10) mote.y = height + 10;
        if (mote.x < -10) mote.x = width + 10;
        if (mote.x > width + 10) mote.x = -10;

        const twinkle = 0.55 + 0.45 * Math.sin(t * 3.1 + mote.phase);
        ctx.fillStyle = `rgba(186, 230, 253, ${(mote.alpha * twinkle).toFixed(3)})`;
        ctx.fillRect(mote.x - mote.size, mote.y - mote.size, mote.size * 2, mote.size * 2);
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [useCustomVideo]);

  return (
    <div
      role="dialog"
      aria-label="CDBPRO Intro Show"
      onPointerDown={() => onUserInteract?.()}
      className={`fixed inset-0 z-50 bg-black overflow-hidden select-none transition-opacity duration-700 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Optional /intro.mp4 Video or Built-in 3D Animated Laser & Haze Canvas */}
      {useCustomVideo ? (
        <video
          src="/intro.mp4"
          autoPlay
          muted
          playsInline
          onEnded={triggerExit}
          onError={() => setUseCustomVideo(false)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full block"
        />
      )}

      {/* Atmospheric Dark Vignette for Contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_25%,rgba(0,0,0,0.72)_100%)] pointer-events-none"
      />

      {/* Subtle Pro Live-Production Corner Viewfinder Hairlines */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-4 sm:inset-7 z-10">
        <span className="absolute top-0 left-0 w-5 h-5 border-t border-l border-cyan-400/45" />
        <span className="absolute top-0 right-0 w-5 h-5 border-t border-r border-cyan-400/45" />
        <span className="absolute bottom-0 left-0 w-5 h-5 border-b border-l border-amber-400/40" />
        <span className="absolute bottom-0 right-0 w-5 h-5 border-b border-r border-amber-400/40" />
      </div>

      {/* Top-Right Audio Unmute/Replay & Skip Intro Controls */}
      <div className="fixed safe-area-top-right z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            onUserInteract?.();
          }}
          aria-label="Enable Intro Sound"
          title="Play cinematic intro sound"
          className="px-2.5 py-1.5 min-h-[36px] rounded-md bg-[#080c14]/90 hover:bg-cyan-500/20 border border-white/20 hover:border-cyan-400/60 text-xs font-display font-semibold tracking-wider text-cyan-200 hover:text-white transition-colors cursor-pointer shadow-lg"
        >
          ♪
        </button>
        <button
          type="button"
          onClick={() => {
            onUserInteract?.();
            triggerExit();
          }}
          className="px-3.5 py-1.5 min-h-[36px] rounded-md bg-[#080c14]/90 hover:bg-cyan-500/20 border border-white/20 hover:border-cyan-400/60 text-xs font-display font-semibold tracking-wider text-slate-100 hover:text-cyan-200 transition-colors cursor-pointer shadow-lg"
        >
          {t.skipIntro}
        </button>
      </div>

      {/* Center Glowing 3D-Style BEYOND3D Logo Reveal */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center px-6 text-center pointer-events-none">
        <div
          className={`transition-all duration-1000 ease-out ${
            logoVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-90 translate-y-3'
          }`}
        >
          {/* Ambient Multi-Color Laser Halo */}
          <div className="relative inline-block">
            <div
              aria-hidden="true"
              className="absolute -inset-x-10 -inset-y-6 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,240,255,0.28),rgba(168,85,247,0.18)_45%,transparent_72%)] blur-2xl"
            />
            <h1 className="relative font-display text-5xl sm:text-7xl md:text-8xl font-bold tracking-[0.14em] text-white drop-shadow-[0_4px_24px_rgba(0,240,255,0.55)]">
              <span className="bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
                CDB
              </span>
              <span className="bg-gradient-to-b from-cyan-300 via-cyan-400 to-violet-400 bg-clip-text text-transparent drop-shadow-[0_0_28px_rgba(34,211,238,0.8)]">
                PRO
              </span>
            </h1>
          </div>

          <div className="mt-3 flex items-center justify-center gap-3">
            <span className="hidden sm:block w-12 h-px bg-gradient-to-r from-transparent to-cyan-400/80" />
            <p className="font-display text-[11px] sm:text-sm md:text-base font-semibold tracking-[0.28em] uppercase text-cyan-200/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              {t.introTagline}
            </p>
            <span className="hidden sm:block w-12 h-px bg-gradient-to-l from-transparent to-amber-400/80" />
          </div>
        </div>
      </div>

      {/* Bottom 5-Second Progress Bar (0% to 100%) */}
      <div className="fixed bottom-6 sm:bottom-9 left-1/2 -translate-x-1/2 z-20 w-[min(420px,84vw)] pointer-events-none safe-area-bottom">
        <div className="flex items-center justify-between text-[10px] font-mono-tabular uppercase tracking-widest text-slate-300/90 mb-1.5 px-0.5">
          <span className="text-cyan-300">{t.introLoading}</span>
          <span ref={progressLabelRef}>0%</span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-[#0c111a]/90 border border-white/15 overflow-hidden">
          <div
            ref={progressBarRef}
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-violet-500 to-amber-400 shadow-[0_0_12px_rgba(34,211,238,0.8)]"
            style={{ width: '0%' }}
          />
        </div>
      </div>
    </div>
  );
};
