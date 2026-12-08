import { loadAppAudioSettings } from './appAudioSettings';

let fwAudioCtx: AudioContext | null = null;
let fwNoiseBuffer: AudioBuffer | null = null;
let lastLaunchSoundMs = 0;
let lastBoomSoundMs = 0;

function ensureFireworkAudio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const settings = loadAppAudioSettings();
  if (!settings.startupSoundEnabled && settings.ambientVolume <= 0.01) {
    return null;
  }
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!fwAudioCtx || fwAudioCtx.state === 'closed') {
    try {
      fwAudioCtx = new Ctor({ latencyHint: 'interactive' });
    } catch {
      return null;
    }
  }
  if (fwAudioCtx.state === 'suspended') {
    fwAudioCtx.resume().catch(() => {
      // Ignore autoplay blocks until user interacts
    });
    return null;
  }
  if (!fwNoiseBuffer || fwNoiseBuffer.sampleRate !== fwAudioCtx.sampleRate) {
    const len = Math.floor(fwAudioCtx.sampleRate * 1.4);
    const buf = fwAudioCtx.createBuffer(1, len, fwAudioCtx.sampleRate);
    const ch = buf.getChannelData(0);
    // Warm pink-tinted noise for realistic open-air fireworks rumble & crackle
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      ch[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.22) * 1.8));
    }
    fwNoiseBuffer = buf;
  }
  return fwAudioCtx;
}

function getPanNode(ctx: AudioContext, panVal: number): AudioNode {
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-0.85, Math.min(0.85, panVal));
    p.connect(ctx.destination);
    return p;
  }
  return ctx.destination;
}

/**
 * Plays a crisp, distant mortar tube launch thump + subtle ascending whistle tail.
 */
export function playMortarLaunchSound(worldX: number, withWhistle = false): void {
  const nowMs = typeof performance !== 'undefined' ? performance.now() : 0;
  if (nowMs - lastLaunchSoundMs < 75) return;
  lastLaunchSoundMs = nowMs;

  const ctx = ensureFireworkAudio();
  if (!ctx || !fwNoiseBuffer) return;

  try {
    const now = ctx.currentTime + 0.005;
    const out = getPanNode(ctx, worldX / 18);

    // 1. Pneumatic mortar thump
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118 + Math.random() * 24, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.16);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.24);

    // 2. Short propellant puff
    const puff = ctx.createBufferSource();
    puff.buffer = fwNoiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(620, now);
    lp.Q.setValueAtTime(1.1, now);
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.0001, now);
    pg.gain.linearRampToValueAtTime(0.09, now + 0.015);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    puff.connect(lp);
    lp.connect(pg);
    pg.connect(out);
    puff.start(now, Math.random() * 0.4, 0.28);

    // 3. Optional subtle ascending comet whistle
    if (withWhistle) {
      const w = ctx.createOscillator();
      const wg = ctx.createGain();
      w.type = 'triangle';
      const baseF = 1150 + Math.random() * 420;
      w.frequency.setValueAtTime(baseF, now + 0.04);
      w.frequency.exponentialRampToValueAtTime(baseF * 1.95, now + 0.72);
      wg.gain.setValueAtTime(0.0001, now + 0.04);
      wg.gain.linearRampToValueAtTime(0.018, now + 0.14);
      wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
      w.connect(wg);
      wg.connect(out);
      w.start(now + 0.04);
      w.stop(now + 0.8);
    }
  } catch {
    // Silent fallback if browser blocks Web Audio node scheduling
  }
}

/**
 * Plays a realistic open-air aerial firework shell detonation boom + rolling rumble + titanium crackle.
 */
export function playShellDetonationSound(
  worldX: number,
  options?: { heavy?: boolean; crackle?: boolean }
): void {
  const nowMs = typeof performance !== 'undefined' ? performance.now() : 0;
  if (nowMs - lastBoomSoundMs < 65) return;
  lastBoomSoundMs = nowMs;

  const ctx = ensureFireworkAudio();
  if (!ctx || !fwNoiseBuffer) return;

  try {
    const now = ctx.currentTime + 0.008;
    const out = getPanNode(ctx, worldX / 18);
    const gainScale = options?.heavy ? 1.18 : 0.88;

    // 1. Sub-pressure chest thump
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92 + Math.random() * 18, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.34);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.24 * gainScale, now + 0.01);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);
    sub.connect(sg);
    sg.connect(out);
    sub.start(now);
    sub.stop(now + 0.48);

    // 2. Open-air rolling detonation boom (sweeping low-pass noise)
    const boom = ctx.createBufferSource();
    boom.buffer = fwNoiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600, now);
    lp.frequency.exponentialRampToValueAtTime(190, now + 1.05);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, now);
    bg.gain.linearRampToValueAtTime(0.22 * gainScale, now + 0.012);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
    boom.connect(lp);
    lp.connect(bg);
    bg.connect(out);
    boom.start(now, Math.random() * 0.2, 1.2);

    // 3. Optional crisp titanium strobe / crossette crackle pops
    if (options?.crackle) {
      const pops = 5 + Math.floor(Math.random() * 4);
      for (let i = 0; i < pops; i++) {
        const at = now + 0.14 + Math.random() * 0.65;
        const pop = ctx.createBufferSource();
        pop.buffer = fwNoiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.setValueAtTime(2400 + Math.random() * 2600, at);
        hp.Q.setValueAtTime(2.4, at);
        const pg = ctx.createGain();
        pg.gain.setValueAtTime(0.0001, at);
        pg.gain.linearRampToValueAtTime(0.055 * (0.6 + Math.random() * 0.5), at + 0.003);
        pg.gain.exponentialRampToValueAtTime(0.0001, at + 0.055);
        pop.connect(hp);
        hp.connect(pg);
        pg.connect(out);
        pop.start(at, Math.random() * 0.8, 0.065);
      }
    }
  } catch {
    // Ignore audio scheduling failures
  }
}
