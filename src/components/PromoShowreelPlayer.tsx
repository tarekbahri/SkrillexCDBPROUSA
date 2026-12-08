import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import promoStageTrussImg from '../assets/images/promo_stage_truss_1796581198067.jpg';
import promoHardwareImg from '../assets/images/promo_hardware_dj_rig_1796579951259.jpg';
import promoMainstageImg from '../assets/images/promo_mainstage_lasers_1796432517698.jpg';
import promoLedWallsImg from '../assets/images/promo_led_video_walls_1796581198218.jpg';
import promoTimecodeImg from '../assets/images/promo_timecode_previs_1796579951656.jpg';
import promoConsoleImg from '../assets/images/promo_console_arena_1796432519170.jpg';
import promoPyroCryoImg from '../assets/images/promo_pyro_cryo_finale_1796579952652.jpg';
import promoSunsetImg from '../assets/images/promo_sunset_lagoon_1796432520181.jpg';
import type { AppLanguage } from '../i18n/translations';
import {
  SHOWREEL_PROMO_TRACK_TITLE,
  createShowreelTrackPlayer,
  type ShowreelDubstepPlayer,
} from '../audio/showreelDubstepAudio';
import {
  SHOWREEL_SCENES,
  SHOWREEL_TOTAL_DURATION,
  formatShowreelTime,
  getActiveShowreelState,
  getShowreelSceneStartSec,
  type ShowreelSceneId,
} from './showreelMeta';

const SCENE_IMAGE_MAP: Record<ShowreelSceneId, string> = {
  stage_truss: promoStageTrussImg,
  hardware_rig: promoHardwareImg,
  lasers_mirrors: promoMainstageImg,
  led_video_walls: promoLedWallsImg,
  timecode_timeline: promoTimecodeImg,
  console_crowd: promoConsoleImg,
  pyro_cryo: promoPyroCryoImg,
  sunset_venues: promoSunsetImg,
};

interface PromoShowreelPlayerProps {
  language: AppLanguage;
  accentHex: string;
}

export const PromoShowreelPlayer: React.FC<PromoShowreelPlayerProps> = ({
  language,
  accentHex,
}) => {
  const [playing, setPlaying] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [prevSceneIdx, setPrevSceneIdx] = useState<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playingRef = useRef(playing);
  const elapsedRef = useRef(elapsed);
  const dubstepPlayerRef = useRef<ShowreelDubstepPlayer | null>(null);
  const lastSceneIdxRef = useRef(0);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  // Preload next & adjacent showreel assets cleanly without stacking 8 composited DOM <img> layers
  useEffect(() => {
    const imgs: HTMLImageElement[] = [];
    Object.values(SCENE_IMAGE_MAP).forEach((src) => {
      const img = new Image();
      img.src = src;
      imgs.push(img);
    });
    return () => {
      imgs.length = 0;
    };
  }, []);

  // Skrillex & Nitepunk - Soma track player (falls back to Web Audio synth if needed)
  useEffect(() => {
    if (!dubstepPlayerRef.current) {
      dubstepPlayerRef.current = createShowreelTrackPlayer();
    }
    const player = dubstepPlayerRef.current;
    if (soundEnabled && playing) {
      player.start();
    } else {
      player.stop();
    }
  }, [soundEnabled, playing]);

  useEffect(() => {
    return () => {
      dubstepPlayerRef.current?.dispose();
      dubstepPlayerRef.current = null;
    };
  }, []);

  const { scene: activeScene, sceneIndex, sceneLocalSec } = getActiveShowreelState(elapsed);

  // Track single previous scene index briefly for smooth crossfade without keeping all 8 DOM imgs mounted
  useEffect(() => {
    if (lastSceneIdxRef.current !== sceneIndex) {
      setPrevSceneIdx(lastSceneIdxRef.current);
      lastSceneIdxRef.current = sceneIndex;
      const tid = window.setTimeout(() => setPrevSceneIdx(null), 260);
      return () => window.clearTimeout(tid);
    }
    return undefined;
  }, [sceneIndex]);

  // Live Canvas FX overlay customized per chapter (throttled to ~30fps on mobile to keep Huawei cool)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isCoarseMobile =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches ||
        /Android|Mobile/i.test(navigator.userAgent));

    let rafId = 0;
    let lastTs = performance.now();
    let lastPaintTs = 0;
    let uiTick = 0;
    const minPaintGapMs = isCoarseMobile ? 32 : 16;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = isCoarseMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.35);
      canvas.width = Math.max(320, Math.floor(rect.width * dpr));
      canvas.height = Math.max(180, Math.floor(rect.height * dpr));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const drawFrame = (now: number) => {
      const dt = Math.min(0.08, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      if (playingRef.current && !reducedMotion) {
        elapsedRef.current = (elapsedRef.current + dt) % SHOWREEL_TOTAL_DURATION;
        uiTick += dt;
        if (uiTick >= 0.1) {
          uiTick = 0;
          setElapsed(elapsedRef.current);
        }
      }

      if (now - lastPaintTs < minPaintGapMs) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }
      lastPaintTs = now;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const state = getActiveShowreelState(elapsedRef.current);
      const sc = state.scene;
      const localT = state.sceneLocalSec;
      const norm = state.normalizedSceneProgress;
      const t = elapsedRef.current;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      if (sc.fxMode === 'hardware_blueprint') {
        const scanY = (0.18 + ((norm * 1.1) % 0.62)) * h;
        const scanGrad = ctx.createLinearGradient(0, scanY - 12, 0, scanY + 12);
        scanGrad.addColorStop(0, 'rgba(56,189,248,0)');
        scanGrad.addColorStop(0.5, 'rgba(56,189,248,0.18)');
        scanGrad.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = scanGrad;
        ctx.fillRect(0, scanY - 12, w, 24);

        const nodes = [
          [w * 0.25, h * 0.36],
          [w * 0.5, h * 0.68],
          [w * 0.75, h * 0.36],
        ];
        nodes.forEach(([nx, ny], i) => {
          const pulse = 0.35 + 0.35 * Math.sin(t * 2.8 + i * 1.3);
          ctx.strokeStyle = `rgba(56,189,248,${pulse.toFixed(3)})`;
          ctx.lineWidth = Math.max(1, w * 0.0014);
          const r = w * 0.014;
          ctx.beginPath();
          ctx.moveTo(nx - r, ny);
          ctx.lineTo(nx + r, ny);
          ctx.moveTo(nx, ny - r);
          ctx.lineTo(nx, ny + r);
          ctx.stroke();
        });

        for (let b = 0; b < 4; b++) {
          const ox = w * (0.28 + b * 0.14);
          const oy = h * 0.24;
          const ang = Math.PI / 2 + Math.sin(t * 1.2 + b * 0.6) * 0.25;
          const tx = ox + Math.cos(ang) * h * 0.48;
          const ty = oy + Math.sin(ang) * h * 0.48;
          const g = ctx.createLinearGradient(ox, oy, tx, ty);
          g.addColorStop(0, 'rgba(186,230,253,0.22)');
          g.addColorStop(1, 'rgba(186,230,253,0)');
          ctx.strokeStyle = g;
          ctx.lineWidth = Math.max(4, w * 0.0085);
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }
      } else if (sc.fxMode === 'dj_foh_meters') {
        // Subtle live mixer VU meter bars + rotary jog ring shimmer synced to 140 BPM
        const beatPhase = (t * (140 / 60)) % 1;
        const beatPulse = Math.pow(1 - beatPhase, 2.2);
        const meterCount = 16;
        const mStartX = w * 0.32;
        const mW = (w * 0.36) / meterCount;
        for (let m = 0; m < meterCount; m++) {
          const amp = 0.25 + 0.72 * beatPulse * (0.55 + 0.45 * Math.sin(m * 0.9 + t * 4));
          const mh = h * 0.09 * amp;
          const mx = mStartX + m * mW;
          const my = h * 0.62 - mh;
          ctx.fillStyle = m > 12 ? 'rgba(251,191,36,0.42)' : 'rgba(14,165,233,0.38)';
          ctx.fillRect(mx, my, Math.max(2, mW * 0.65), mh);
        }
        // Subtle twin CDJ platter rotation highlights
        for (const jx of [w * 0.36, w * 0.64]) {
          const jy = h * 0.66;
          const jr = w * 0.025;
          ctx.strokeStyle = `rgba(56,189,248,${(0.24 + beatPulse * 0.25).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.2, w * 0.0018);
          ctx.beginPath();
          ctx.arc(jx, jy, jr, t * 2.5, t * 2.5 + Math.PI * 1.15);
          ctx.stroke();
        }
      } else if (sc.fxMode === 'lasers_mirror_led') {
        const origins = [
          [w * 0.28, h * 0.63],
          [w * 0.72, h * 0.63],
        ];
        origins.forEach(([ox, oy], oi) => {
          const beamCount = isCoarseMobile ? 5 : 7;
          for (let b = 0; b < beamCount; b++) {
            const frac = (b / (beamCount - 1)) * 2 - 1;
            const sway = Math.sin(t * 1.65 + oi * 1.4 + b * 0.25) * 0.22;
            const angle = -Math.PI / 2 + frac * 0.72 + sway + (oi === 0 ? 0.16 : -0.16);
            const len = Math.max(w, h) * 0.9;
            const tx = ox + Math.cos(angle) * len;
            const ty = oy + Math.sin(angle) * len;
            const grad = ctx.createLinearGradient(ox, oy, tx, ty);
            const col = b % 2 === 0 ? '34,211,238' : '16,185,129';
            grad.addColorStop(0, `rgba(${col}, 0.42)`);
            grad.addColorStop(0.5, `rgba(${col}, 0.14)`);
            grad.addColorStop(1, `rgba(${col}, 0)`);
            ctx.strokeStyle = grad;
            ctx.lineWidth = Math.max(1.5, w * 0.0022);
            ctx.beginPath();
            ctx.moveTo(ox, oy);
            ctx.lineTo(tx, ty);
            ctx.stroke();
          }
        });
      } else if (sc.fxMode === 'led_matrix_scan') {
        // Vertical pixel sweep + hexagonal neon pulse along LED walls
        const sweepX = ((t * 0.28) % 1) * w;
        const grad = ctx.createLinearGradient(sweepX - w * 0.06, 0, sweepX + w * 0.06, 0);
        grad.addColorStop(0, 'rgba(236,72,153,0)');
        grad.addColorStop(0.5, 'rgba(56,189,248,0.18)');
        grad.addColorStop(1, 'rgba(236,72,153,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(sweepX - w * 0.06, h * 0.14, w * 0.12, h * 0.52);

        const beatPhase = (t * (140 / 60)) % 1;
        const pulse = Math.pow(1 - beatPhase, 2.0);
        for (const [hx, hy] of [
          [w * 0.18, h * 0.36],
          [w * 0.82, h * 0.36],
          [w * 0.5, h * 0.28],
        ]) {
          ctx.strokeStyle = `rgba(236,72,153,${(0.18 + pulse * 0.28).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.5, w * 0.002);
          ctx.beginPath();
          ctx.arc(hx, hy, w * (0.025 + pulse * 0.015), 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (sc.fxMode === 'timecode_tracks') {
        for (let b = 0; b < 5; b++) {
          const ox = w * (0.34 + b * 0.08);
          const oy = h * 0.19;
          const ang = Math.PI / 2 + Math.sin(t * 1.5 + b * 0.8) * 0.38;
          const tx = ox + Math.cos(ang) * h * 0.42;
          const ty = oy + Math.sin(ang) * h * 0.42;
          const g = ctx.createLinearGradient(ox, oy, tx, ty);
          g.addColorStop(0, b % 2 === 0 ? 'rgba(34,211,238,0.28)' : 'rgba(251,191,36,0.24)');
          g.addColorStop(1, 'rgba(34,211,238,0)');
          ctx.strokeStyle = g;
          ctx.lineWidth = Math.max(4, w * 0.008);
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }

        ctx.restore();
        ctx.save();
        const boxX = w * 0.16;
        const boxW = w * 0.68;
        const boxY = h * 0.16;
        const boxH = h * 0.25;
        ctx.fillStyle = 'rgba(6, 11, 20, 0.64)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = Math.max(1, w * 0.0012);
        ctx.beginPath();
        ctx.roundRect?.(boxX, boxY, boxW, boxH, Math.max(6, w * 0.006));
        ctx.fill();
        ctx.stroke();

        const waveBars = isCoarseMobile ? 32 : 48;
        const waveTop = boxY + boxH * 0.12;
        const waveH = boxH * 0.24;
        const barW = (boxW - boxW * 0.04) / waveBars;
        for (let i = 0; i < waveBars; i++) {
          const bx = boxX + boxW * 0.02 + i * barW;
          const amp =
            0.28 +
            0.68 *
              Math.abs(Math.sin(i * 0.42 + t * 1.4)) *
              (0.5 + 0.5 * Math.cos(i * 0.23 - t * 0.8));
          const bh = waveH * amp;
          const passed = i / waveBars <= norm;
          ctx.fillStyle = passed ? 'rgba(34, 211, 238, 0.85)' : 'rgba(148, 163, 184, 0.35)';
          ctx.fillRect(bx, waveTop + (waveH - bh) * 0.5, Math.max(1.5, barW * 0.65), bh);
        }

        const trackSpecs: Array<{ y: number; color: string; clips: Array<[number, number]> }> = [
          {
            y: boxY + boxH * 0.44,
            color: 'rgba(245, 158, 11, 0.78)',
            clips: [
              [0.04, 0.28],
              [0.34, 0.68],
              [0.72, 0.95],
            ],
          },
          {
            y: boxY + boxH * 0.62,
            color: 'rgba(34, 211, 238, 0.78)',
            clips: [
              [0.1, 0.45],
              [0.5, 0.88],
            ],
          },
          {
            y: boxY + boxH * 0.8,
            color: 'rgba(244, 63, 94, 0.8)',
            clips: [
              [0.24, 0.42],
              [0.64, 0.86],
            ],
          },
        ];
        const laneH = boxH * 0.12;
        for (const lane of trackSpecs) {
          for (const [s, e] of lane.clips) {
            const cx = boxX + boxW * (0.02 + s * 0.96);
            const cw = boxW * (e - s) * 0.96;
            ctx.fillStyle = lane.color;
            ctx.fillRect(cx, lane.y, cw, laneH);
          }
        }

        const headX = boxX + boxW * (0.02 + norm * 0.96);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = Math.max(1.5, w * 0.0018);
        ctx.beginPath();
        ctx.moveTo(headX, boxY + 4);
        ctx.lineTo(headX, boxY + boxH - 4);
        ctx.stroke();
      } else if (sc.fxMode === 'console_wristbands') {
        const wavePhase = t * 2.4;
        const count = isCoarseMobile ? 24 : 40;
        for (let i = 0; i < count; i++) {
          const rx = ((Math.sin(i * 17.31) * 43758.5453) % 1 + 1) % 1;
          const ry = 0.5 + (((Math.sin(i * 73.17) * 19283.11) % 1 + 1) % 1) * 0.24;
          const pulse = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(wavePhase - rx * 6.2)), 2);
          const col = i % 2 === 0 ? '244,63,94' : '251,191,36';
          ctx.fillStyle = `rgba(${col}, ${(pulse * 0.55).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(rx * w, ry * h, Math.max(1.8, w * 0.0026 * (0.6 + pulse * 0.6)), 0, Math.PI * 2);
          ctx.fill();
        }
        for (let b = 0; b < 5; b++) {
          const ox = w * (0.48 + (b - 2) * 0.065);
          const oy = h * 0.24;
          const ang = Math.PI / 2 + Math.sin(t * 1.2 + b * 0.7) * 0.45 - 0.15;
          const tx = ox + Math.cos(ang) * h * 0.55;
          const ty = oy + Math.sin(ang) * h * 0.55;
          const g = ctx.createLinearGradient(ox, oy, tx, ty);
          g.addColorStop(0, 'rgba(255,255,255,0.28)');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.strokeStyle = g;
          ctx.lineWidth = Math.max(5, w * 0.011);
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }
      } else if (sc.fxMode === 'pyro_cryo_fireworks') {
        const sparkCount = isCoarseMobile ? 20 : 34;
        for (let i = 0; i < sparkCount; i++) {
          const rx = 0.34 + (((Math.sin(i * 23.7) * 8192.4) % 1 + 1) % 1) * 0.32;
          const rise = (t * 0.85 + i * 0.11) % 1;
          const sy = h * (0.72 - rise * 0.28);
          const a = (1 - rise) * 0.62;
          ctx.fillStyle = `rgba(251, 146, 60, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(rx * w + Math.sin(t * 5 + i) * 3, sy, Math.max(1.5, w * 0.0022), 0, Math.PI * 2);
          ctx.fill();
        }
        for (const wx of [0.19, 0.26, 0.76, 0.82]) {
          const pulse = 0.55 + 0.45 * Math.sin(t * 3.1 + wx * 12);
          const grad = ctx.createLinearGradient(wx * w, h * 0.72, wx * w, h * 0.38);
          grad.addColorStop(0, `rgba(224,242,254,${(0.28 * pulse).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(224,242,254,0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = Math.max(8, w * 0.016);
          ctx.beginPath();
          ctx.moveTo(wx * w, h * 0.72);
          ctx.lineTo(wx * w, h * 0.4);
          ctx.stroke();
        }
        const cycle = (localT * 0.6) % 1;
        const fx = w * 0.52;
        const fy = h * 0.19;
        const fr = cycle * h * 0.2;
        const fa = Math.max(0, 1 - cycle * 1.1) * 0.55;
        if (fa > 0.02) {
          const rays = isCoarseMobile ? 16 : 24;
          for (let k = 0; k < rays; k++) {
            const ang = (k / rays) * Math.PI * 2;
            ctx.strokeStyle = `rgba(254, 240, 138, ${fa.toFixed(3)})`;
            ctx.lineWidth = Math.max(1.1, w * 0.0014);
            ctx.beginPath();
            ctx.moveTo(fx + Math.cos(ang) * fr * 0.7, fy + Math.sin(ang) * fr * 0.7);
            ctx.lineTo(fx + Math.cos(ang) * fr, fy + Math.sin(ang) * fr + cycle * h * 0.05);
            ctx.stroke();
          }
        }
      } else {
        const count = isCoarseMobile ? 24 : 42;
        for (let i = 0; i < count; i++) {
          const sx = w * (0.33 + (((Math.sin(i * 41.7) * 9182.3) % 1 + 1) % 1) * 0.11);
          const fall = (t * 0.65 + i * 0.09) % 1;
          const sy = h * (0.42 + fall * 0.16);
          const aFall = (1 - fall) * 0.55;
          ctx.fillStyle = `rgba(255, 222, 130, ${aFall.toFixed(3)})`;
          ctx.fillRect(sx, sy, Math.max(1.5, w * 0.0018), Math.max(5, h * 0.018));
          const rsy = h * (0.76 - fall * 0.14);
          ctx.fillStyle = `rgba(255, 204, 102, ${(aFall * 0.42).toFixed(3)})`;
          ctx.fillRect(
            sx + Math.sin(t * 4 + i) * 2,
            rsy,
            Math.max(2, w * 0.0022),
            Math.max(4, h * 0.014)
          );
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const jumpToScene = (idx: number) => {
    const wrappedIdx = (idx + SHOWREEL_SCENES.length) % SHOWREEL_SCENES.length;
    const start = getShowreelSceneStartSec(wrappedIdx);
    elapsedRef.current = start;
    setElapsed(start);
  };

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const target = frac * SHOWREEL_TOTAL_DURATION;
    elapsedRef.current = target;
    setElapsed(target);
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      jumpToScene(sceneIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      jumpToScene(sceneIndex - 1);
    } else if (e.key === ' ') {
      e.preventDefault();
      setPlaying((p) => !p);
    }
  };

  const progressPct = (elapsed / SHOWREEL_TOTAL_DURATION) * 100;
  const isAr = language === 'ar';

  const reelLabel: Record<AppLanguage, string> = {
    en: 'CDBPRO Full 2-Min Showreel',
    fr: 'Showreel Complet CDBPRO 2 Min',
    de: 'CDBPRO 2-Minuten-Showreel',
    ar: 'الفيديو الإعلاني الشامل CDBPRO · دقيقتان',
  };

  const prevLabel: Record<AppLanguage, string> = {
    en: 'Previous chapter',
    fr: 'Chapitre précédent',
    de: 'Vorheriges Kapitel',
    ar: 'الفصل السابق',
  };

  const nextLabel: Record<AppLanguage, string> = {
    en: 'Next chapter',
    fr: 'Chapitre suivant',
    de: 'Nächstes Kapitel',
    ar: 'الفصل التالي',
  };

  const soundBadgeLabel: Record<AppLanguage, string> = {
    en: soundEnabled ? 'Soma · Playing' : 'Play Soma (Dubstep)',
    fr: soundEnabled ? 'Soma · Actif' : 'Jouer Soma (Dubstep)',
    de: soundEnabled ? 'Soma · Läuft' : 'Soma (Dubstep)',
    ar: soundEnabled ? 'Soma شغّالة' : 'شغّل Soma (Dubstep)',
  };

  // Mount at most 2 scene images (active + fading previous) to save mobile GPU RAM
  const visibleSceneIndices =
    prevSceneIdx !== null && prevSceneIdx !== sceneIndex
      ? [prevSceneIdx, sceneIndex]
      : [sceneIndex];

  return (
    <div className="relative w-full overflow-hidden rounded-xl bg-black border border-white/12 shadow-2xl select-none">
      {/* 16:9 / cinematic responsive stage */}
      <div className="relative w-full aspect-[16/9] min-h-[244px] sm:min-h-0 max-h-[42dvh] overflow-hidden">
        <div className="absolute inset-0 z-0">
          {visibleSceneIndices.map((idx) => {
            const sc = SHOWREEL_SCENES[idx];
            const isActive = idx === sceneIndex;
            const zoom = isActive ? 1.02 + (sceneLocalSec / sc.durationSec) * 0.065 : 1.085;
            const panX = isActive
              ? (idx % 2 === 0 ? -1 : 1) * (sceneLocalSec / sc.durationSec - 0.5) * 2.2
              : 0;
            return (
              <img
                key={sc.id}
                src={SCENE_IMAGE_MAP[sc.id]}
                alt={sc.title[language]}
                draggable={false}
                loading="eager"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ease-out"
                style={{
                  opacity: isActive ? 1 : 0,
                  zIndex: isActive ? 2 : 1,
                  transform: `scale(${zoom.toFixed(4)}) translateX(${panX.toFixed(2)}%)`,
                  transitionProperty: 'opacity',
                }}
              />
            );
          })}
        </div>

        {/* Live Volumetric Laser / Timecode / Pyro / Cryo / Wristband Canvas Overlay */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] w-full h-full"
        />

        {/* Editorial dark scrim strictly for crisp typography legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[3]"
          style={{
            background:
              'linear-gradient(180deg, rgba(2,6,14,0.38) 0%, rgba(2,6,14,0.04) 38%, rgba(2,6,14,0.72) 74%, rgba(2,6,14,0.96) 100%)',
          }}
        />

        {/* Top-left quiet unboxed kicker + top-right chapter/transport buttons */}
        <div className="absolute top-3 inset-x-3 sm:top-4 sm:inset-x-5 z-10 flex items-center justify-between gap-2">
          <div className="min-w-0 truncate text-[11px] sm:text-xs font-display font-semibold tracking-wider uppercase text-slate-200/95 drop-shadow">
            <span className="sm:hidden" style={{ color: accentHex }}>
              {activeScene.chapter[language]}
            </span>
            <span className="hidden sm:inline">{reelLabel[language]}</span>
            <span className="hidden sm:inline mx-2 text-white/40" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline" style={{ color: accentHex }}>
              {activeScene.chapter[language]}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
            <button
              type="button"
              onClick={() => jumpToScene(isAr ? sceneIndex + 1 : sceneIndex - 1)}
              aria-label={prevLabel[language]}
              title={prevLabel[language]}
              className="w-8 h-8 rounded-lg bg-black/75 hover:bg-black/95 border border-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => jumpToScene(isAr ? sceneIndex - 1 : sceneIndex + 1)}
              aria-label={nextLabel[language]}
              title={nextLabel[language]}
              className="w-8 h-8 rounded-lg bg-black/75 hover:bg-black/95 border border-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? 'Mute preview audio' : 'Play preview dubstep music'}
              aria-pressed={soundEnabled}
              title={SHOWREEL_PROMO_TRACK_TITLE}
              className="h-8 px-2.5 rounded-lg bg-black/75 hover:bg-black/95 border border-white/20 text-white flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              style={
                soundEnabled
                  ? { borderColor: accentHex, color: accentHex }
                  : undefined
              }
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 shrink-0" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-300 shrink-0" />
              )}
              <span className="hidden sm:inline text-[11px] font-display font-semibold whitespace-nowrap">
                {soundBadgeLabel[language]}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause preview reel' : 'Play preview reel'}
              aria-pressed={playing}
              className="w-8 h-8 rounded-lg bg-black/75 hover:bg-black/95 border border-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Bottom overlay: Editorial headline, capability summary, interactive scrubbable 8 chapters */}
        <div className="absolute bottom-0 inset-x-0 z-10 px-3.5 pb-3 sm:px-6 sm:pb-4 flex flex-col gap-2">
          <div className="max-w-4xl">
            <h2 className="font-display text-base sm:text-xl lg:text-2xl font-bold tracking-tight text-white leading-tight drop-shadow">
              {activeScene.title[language]}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-200/90 leading-snug line-clamp-2 sm:line-clamp-none">
              {activeScene.subtitle[language]}
            </p>
          </div>

          {/* Scrubbable 2:00 looping timeline + 8 chapter jump tabs */}
          <div className="flex flex-col gap-1.5">
            <div
              role="slider"
              tabIndex={0}
              aria-label="Showreel progress"
              aria-valuemin={0}
              aria-valuemax={Math.round(SHOWREEL_TOTAL_DURATION)}
              aria-valuenow={Math.round(elapsed)}
              onClick={handleScrub}
              onKeyDown={handleSliderKeyDown}
              className="w-full h-2 py-0.5 cursor-pointer flex items-center group"
            >
              <div className="w-full h-1 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full transition-[width] duration-75"
                  style={{ width: `${progressPct.toFixed(2)}%`, backgroundColor: accentHex }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] font-display">
              <div className="flex items-center gap-1.5 sm:gap-3 lg:gap-4 min-w-0 overflow-x-auto no-scrollbar">
                {SHOWREEL_SCENES.map((sc, idx) => {
                  const active = idx === sceneIndex;
                  const shortCode = `0${idx + 1}`;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => jumpToScene(idx)}
                      aria-label={sc.chapter[language]}
                      aria-current={active ? 'step' : undefined}
                      className={`whitespace-nowrap cursor-pointer transition-colors px-0.5 pb-0.5 border-b shrink-0 ${
                        active
                          ? 'text-white font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      style={{ borderColor: active ? accentHex : 'transparent' }}
                    >
                      <span className="hidden lg:inline">{sc.chapter[language]}</span>
                      <span className="hidden sm:inline lg:hidden">
                        {active ? sc.chapter[language] : shortCode}
                      </span>
                      <span className="sm:hidden">{shortCode}</span>
                    </button>
                  );
                })}
              </div>

              <span className="font-mono-tabular text-slate-300 shrink-0" dir="ltr">
                {formatShowreelTime(elapsed)} / {formatShowreelTime(SHOWREEL_TOTAL_DURATION)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
