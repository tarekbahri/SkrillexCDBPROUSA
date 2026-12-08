export const SHOWREEL_DUBSTEP_BPM = 140;
export const SHOWREEL_DUBSTEP_STEPS = 32; // 2 bars of 16th notes at 140 BPM half-time
export const SHOWREEL_STEP_SEC = 60 / SHOWREEL_DUBSTEP_BPM / 4;
export const SHOWREEL_PROMO_AUDIO_SRC =
  '/assets/aistudio/Skrillex___Nitepunk_-_Soma_MP3_160K__877345d6.mp3';
export const SHOWREEL_PROMO_TRACK_TITLE = 'Skrillex & Nitepunk — Soma';

export type ShowreelDubstepSection =
  | 'mau5_pluck'
  | 'riser_build'
  | 'skrillex_drop'
  | 'hybrid_climax';

export type DubstepGrowlType = 'yoy' | 'wobble' | 'screech';

export interface DubstepStepEvent {
  step: number;
  phraseIdx: number;
  section: ShowreelDubstepSection;
  kick: boolean;
  snare: boolean;
  snareHeavy: boolean;
  hat: boolean;
  hatRoll: boolean;
  subHz: number | null;
  wobbleHz: number | null;
  wobbleLfoHz: number;
  growlType: DubstepGrowlType | null;
  pluckNotesHz: readonly number[] | null;
  pluckCutoffHz: number;
  leadArpHz: number | null;
  stabNotesHz: readonly number[] | null;
}

// Em -> C -> D -> Bm / Eb festival harmonic progression (sub bass fundamentals in Hz)
const PROGRESSION_ROOT_HZ = [
  41.203, // E1
  32.703, // C1
  36.708, // D1
  38.891, // D#1 / Eb1 tension lift
] as const;

// Lush deadmau5-inspired minor9 / maj9 chord voicings (Hz)
const MAU5_CHORDS: Record<number, readonly number[]> = {
  0: [164.81, 246.94, 293.66, 369.99, 493.88], // Em9
  1: [130.81, 196.0, 246.94, 329.63, 392.0],  // Cmaj9
  2: [146.83, 220.0, 261.63, 329.63, 440.0],  // Dm9
  3: [155.56, 233.08, 293.66, 392.0, 466.16], // Ebmaj9
};

// Classic deadmau5 syncopated 16th-note pluck rhythm (3+3+3+3+4 feel per bar)
const MAU5_PLUCK_STEPS = new Set([0, 3, 6, 9, 12, 16, 19, 22, 25, 28]);

// Melodic E-minor / harmonic lead arp used in Skrillex glitch fills & deadmau5 hybrid climax
const GLITCH_ARP_HZ = [
  659.25, // E5
  783.99, // G5
  987.77, // B5
  739.99, // F#5
  1174.66, // D6
  987.77, // B5
  783.99, // G5
  587.33, // D5
] as const;

/**
 * Resolves the current structural section across an 8-phrase (16-bar) DJ arrangement:
 * Phrases 0..1: deadmau5 progressive pluck intro
 * Phrases 2..3: rising filter cutoff + snare roll buildup
 * Phrases 4..5: Skrillex heavy half-time FM growl / screech dubstep drop
 * Phrases 6..7: Hybrid deadmau5 harmonic plucks over heavy dubstep wobble drop
 */
export function getDubstepSectionForPhrase(phraseIdx: number): ShowreelDubstepSection {
  const cyclePhrase = ((Math.floor(phraseIdx) % 8) + 8) % 8;
  if (cyclePhrase < 2) return 'mau5_pluck';
  if (cyclePhrase < 4) return 'riser_build';
  if (cyclePhrase < 6) return 'skrillex_drop';
  return 'hybrid_climax';
}

/**
 * Pure deterministic step resolver blending deadmau5 progressive plucks & builds
 * with Skrillex 140 BPM half-time FM growls, formant wobbles & glitch fills.
 */
export function getDubstepStepPattern(rawStep: number): DubstepStepEvent {
  const safeStep = Math.max(0, Math.floor(rawStep));
  const step = safeStep % SHOWREEL_DUBSTEP_STEPS;
  const phraseIdx = Math.floor(safeStep / SHOWREEL_DUBSTEP_STEPS) % 8;
  const chordIdx = phraseIdx % PROGRESSION_ROOT_HZ.length;
  const rootHz = PROGRESSION_ROOT_HZ[chordIdx];
  const section = getDubstepSectionForPhrase(phraseIdx);
  const isSecondBarInSection = phraseIdx % 2 === 1;

  let kick = false;
  let snare = false;
  let snareHeavy = false;
  let hat = false;
  let hatRoll = false;
  let subHz: number | null = null;
  let wobbleHz: number | null = null;
  let wobbleLfoHz = 4.66;
  let growlType: DubstepGrowlType | null = null;
  let pluckNotesHz: readonly number[] | null = null;
  let pluckCutoffHz = 950;
  let leadArpHz: number | null = null;

  if (section === 'mau5_pluck') {
    // 4-on-the-floor progressive pulse + crisp deadmau5 minor9 plucks gradually opening
    kick = step % 4 === 0;
    snare = step === 8 || step === 24;
    hat = step % 4 === 2;
    subHz = kick ? rootHz : null;
    if (MAU5_PLUCK_STEPS.has(step)) {
      pluckNotesHz = MAU5_CHORDS[chordIdx];
      const progress = (phraseIdx * SHOWREEL_DUBSTEP_STEPS + step) / 64;
      pluckCutoffHz = 620 + progress * 1950;
    }
    if (step % 4 === 0) {
      leadArpHz = GLITCH_ARP_HZ[(step / 4) % GLITCH_ARP_HZ.length] * 0.5;
    }
  } else if (section === 'riser_build') {
    // Rising progressive chords + accelerating snare build (8th -> 16th -> 32nd fill)
    kick = !isSecondBarInSection && step % 4 === 0;
    if (!isSecondBarInSection) {
      snare = step % 4 === 0;
    } else if (step < 16) {
      snare = step % 2 === 0;
    } else {
      snare = true;
      snareHeavy = step >= 28;
      hatRoll = step >= 24;
    }
    hat = step % 2 === 0;
    if (MAU5_PLUCK_STEPS.has(step) || (isSecondBarInSection && step % 2 === 0)) {
      pluckNotesHz = MAU5_CHORDS[chordIdx];
      const buildProg = ((phraseIdx - 2) * SHOWREEL_DUBSTEP_STEPS + step) / 64;
      pluckCutoffHz = 1800 + buildProg * 4200;
    }
    if (isSecondBarInSection && step >= 24) {
      // Pre-drop vocal-like laser screech teaser
      if (step === 26) {
        wobbleHz = rootHz * 4;
        wobbleLfoHz = 9.33;
        growlType = 'screech';
      }
    }
  } else if (section === 'skrillex_drop') {
    // Heavy 140 BPM half-time Skrillex brostep drop: huge kick on 1, massive clap-snare on 3
    kick = step === 0 || step === 10 || step === 16 || step === 22;
    snare = step === 8 || step === 24;
    snareHeavy = snare;
    hatRoll = step === 15 || step === 30 || step === 31;
    hat = hatRoll || step % 2 === 0;

    if (kick || step === 4 || step === 12 || step === 20 || step === 26) {
      subHz = step === 10 || step === 22 ? rootHz * 1.122 : rootHz;
    }

    // Alternating FM formant YOY growl, fast machine-gun wobble, and screech turnarounds
    if (step === 0 || step === 16) {
      wobbleHz = rootHz * 2;
      wobbleLfoHz = 4.66; // aggressive quarter-triplet growl
      growlType = 'yoy';
    } else if (step === 4 || step === 20) {
      wobbleHz = rootHz * 2.996;
      wobbleLfoHz = 7.0; // fast dubstep wobble
      growlType = 'wobble';
    } else if (step === 12) {
      wobbleHz = rootHz * 2.378;
      wobbleLfoHz = 9.33;
      growlType = 'yoy';
    } else if (step === 26) {
      wobbleHz = rootHz * 4.0;
      wobbleLfoHz = 14.0; // rapid Skrillex high-pitch screech burst
      growlType = 'screech';
    }

    // Glitchy chiptune/bell ear-candy arps between growls
    if (step === 6 || step === 14 || step === 28 || step === 30) {
      leadArpHz = GLITCH_ARP_HZ[step % GLITCH_ARP_HZ.length];
    }
  } else {
    // hybrid_climax: deadmau5 euphoric Minor9 plucks soaring over half-time Skrillex dubstep bass
    kick = step === 0 || step === 6 || step === 10 || step === 16 || step === 22;
    snare = step === 8 || step === 24 || (isSecondBarInSection && step === 30);
    snareHeavy = step === 8 || step === 24;
    hatRoll = step === 14 || step === 15 || step === 31;
    hat = hatRoll || step % 2 === 0;

    if (kick || step === 12 || step === 26) {
      subHz = step === 10 ? rootHz * 1.122 : rootHz;
    }

    if (step === 0 || step === 16) {
      wobbleHz = rootHz * 2;
      wobbleLfoHz = 4.66;
      growlType = 'yoy';
    } else if (step === 12 || step === 26) {
      wobbleHz = rootHz * 2.378;
      wobbleLfoHz = step === 26 ? 9.33 : 7.0;
      growlType = step === 26 ? 'screech' : 'wobble';
    }

    if (MAU5_PLUCK_STEPS.has(step)) {
      pluckNotesHz = MAU5_CHORDS[chordIdx];
      pluckCutoffHz = 3600;
    }
    if (step % 2 === 1) {
      leadArpHz = GLITCH_ARP_HZ[step % GLITCH_ARP_HZ.length];
    }
  }

  const stabNotesHz =
    step === 0 || step === 16 ? MAU5_CHORDS[chordIdx].slice(0, 4) : null;

  return {
    step,
    phraseIdx,
    section,
    kick,
    snare,
    snareHeavy,
    hat,
    hatRoll,
    subHz,
    wobbleHz,
    wobbleLfoHz,
    growlType,
    pluckNotesHz,
    pluckCutoffHz,
    leadArpHz,
    stabNotesHz,
  };
}

export interface ShowreelDubstepPlayer {
  start: () => void;
  stop: () => void;
  dispose: () => void;
  isPlaying: () => boolean;
}

function createNoiseBuffer(ctx: AudioContext, durationSec = 0.28): AudioBuffer {
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

function createSoftClipCurve(drive = 22): Float32Array<ArrayBuffer> {
  const n = 512;
  const buf = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buf);
  const k = Math.max(1, drive);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

/**
 * Lightweight Web Audio Dubstep synthesizer blending deadmau5 progressive Minor9 plucks
 * with Skrillex 140 BPM half-time FM formant growls, wobble bass, and heavy snares.
 */
export function createShowreelDubstepPlayer(): ShowreelDubstepPlayer {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let compressor: DynamicsCompressorNode | null = null;
  let noiseBuf: AudioBuffer | null = null;
  let clipCurve: Float32Array<ArrayBuffer> | null = null;
  let timerId: number | null = null;
  let active = false;
  let stepCounter = 0;
  let nextStepTime = 0;

  const ensureGraph = (): boolean => {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!ctx || ctx.state === 'closed') {
      ctx = new AudioCtx();
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      compressor.knee.setValueAtTime(10, ctx.currentTime);
      compressor.ratio.setValueAtTime(8, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.11, ctx.currentTime);

      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.3, ctx.currentTime);

      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);
      noiseBuf = createNoiseBuffer(ctx, 0.3);
      clipCurve = createSoftClipCurve(26);
    }

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return true;
  };

  const triggerDubstepKick = (t: number, punchSubHz: number) => {
    if (!ctx || !compressor) return;
    // Fast Skrillex-style transient click + chest-punch sine thump
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(195, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(42, punchSubHz), t + 0.045);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.92, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

    osc.connect(gain);
    gain.connect(compressor);
    osc.start(t);
    osc.stop(t + 0.26);
  };

  const triggerSubBass = (t: number, subHz: number) => {
    if (!ctx || !compressor) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.max(30, subHz), t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.56, t + 0.015);
    gain.gain.setValueAtTime(0.48, t + SHOWREEL_STEP_SEC * 2.2);
    gain.gain.exponentialRampToValueAtTime(0.001, t + SHOWREEL_STEP_SEC * 3.9);

    osc.connect(gain);
    gain.connect(compressor);
    osc.start(t);
    osc.stop(t + SHOWREEL_STEP_SEC * 4.1);
  };

  const triggerDubstepSnare = (t: number, heavy: boolean) => {
    if (!ctx || !compressor || !noiseBuf) return;
    // Heavy 200Hz dubstep snare punch
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(heavy ? 240 : 210, t);
    body.frequency.exponentialRampToValueAtTime(125, t + 0.07);
    bodyGain.gain.setValueAtTime(heavy ? 0.58 : 0.34, t);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.16 : 0.1));
    body.connect(bodyGain);
    bodyGain.connect(compressor);
    body.start(t);
    body.stop(t + 0.18);

    // Wide crisp white-noise snap/tail
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(heavy ? 2600 : 2200, t);
    bp.Q.setValueAtTime(0.65, t);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(heavy ? 0.62 : 0.32, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.24 : 0.12));
    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(compressor);
    src.start(t);
    src.stop(t + 0.26);
  };

  const triggerHiHat = (t: number, roll: boolean) => {
    if (!ctx || !compressor || !noiseBuf) return;
    const offsets = roll ? [0, SHOWREEL_STEP_SEC / 3, (SHOWREEL_STEP_SEC * 2) / 3] : [0];
    for (let i = 0; i < offsets.length; i++) {
      const ht = t + offsets[i];
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(roll ? 8600 : 7400, ht);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(roll ? 0.13 : 0.1, ht);
      gain.gain.exponentialRampToValueAtTime(0.001, ht + (roll ? 0.035 : 0.06));
      src.connect(hp);
      hp.connect(gain);
      gain.connect(compressor);
      src.start(ht);
      src.stop(ht + 0.07);
    }
  };

  /**
   * deadmau5 signature detuned sawtooth chord plucks with snappy 24dB lowpass filter envelope
   */
  const triggerMau5Pluck = (t: number, notes: readonly number[], cutoffHz: number) => {
    if (!ctx || !compressor) return;
    const dur = SHOWREEL_STEP_SEC * 2.1;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.setValueAtTime(2.6, t);
    lp.frequency.setValueAtTime(Math.min(6800, cutoffHz), t);
    lp.frequency.exponentialRampToValueAtTime(240, t + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.16, t + 0.007);
    env.gain.exponentialRampToValueAtTime(0.001, t + dur);

    lp.connect(env);
    env.connect(compressor);

    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(notes[i] * (i % 2 === 0 ? 0.997 : 1.003), t);
      osc.connect(lp);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
  };

  /**
   * Skrillex FM formant YOY growl / wobble / screech synth using prebuilt waveshaper
   */
  const triggerSkrillexGrowl = (
    t: number,
    freqHz: number,
    lfoRateHz: number,
    growlType: DubstepGrowlType
  ) => {
    if (!ctx || !compressor || !clipCurve) return;
    const dur = growlType === 'screech' ? SHOWREEL_STEP_SEC * 2.4 : SHOWREEL_STEP_SEC * 3.85;

    // FM carrier + gritty harmonic modulator
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();

    carrier.type = growlType === 'screech' ? 'sawtooth' : 'square';
    mod.type = 'sawtooth';

    const carrierBaseHz = growlType === 'screech' ? freqHz * 2 : freqHz;
    carrier.frequency.setValueAtTime(carrierBaseHz, t);
    if (growlType === 'screech') {
      carrier.frequency.exponentialRampToValueAtTime(carrierBaseHz * 1.38, t + dur);
    }

    // Harmonic FM ratio creates classic metallic vocal "YOY / YAI" spectrum
    mod.frequency.setValueAtTime(carrierBaseHz * (growlType === 'yoy' ? 2 : 3), t);
    modGain.gain.setValueAtTime(growlType === 'yoy' ? 280 : 190, t);
    mod.connect(modGain);
    modGain.connect(carrier.frequency);

    // Waveshaper saturation for heavy brostep grit
    const shaper = ctx.createWaveShaper();
    shaper.curve = clipCurve;
    shaper.oversample = 'none'; // Fast mobile performance

    // Sweeping formant bandpass / lowpass filter driven by LFO
    const formant = ctx.createBiquadFilter();
    formant.type = growlType === 'wobble' ? 'lowpass' : 'bandpass';
    formant.frequency.setValueAtTime(growlType === 'yoy' ? 680 : 950, t);
    formant.Q.setValueAtTime(growlType === 'yoy' ? 4.8 : 3.6, t);

    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(lfoRateHz, t);
    lfoDepth.gain.setValueAtTime(growlType === 'screech' ? 1150 : 880, t);
    lfo.connect(lfoDepth);
    lfoDepth.connect(formant.frequency);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(growlType === 'screech' ? 0.28 : 0.34, t + 0.014);
    env.gain.setValueAtTime(0.3, t + dur * 0.72);
    env.gain.exponentialRampToValueAtTime(0.001, t + dur);

    carrier.connect(shaper);
    shaper.connect(formant);
    formant.connect(env);
    env.connect(compressor);

    carrier.start(t);
    mod.start(t);
    lfo.start(t);
    carrier.stop(t + dur + 0.02);
    mod.stop(t + dur + 0.02);
    lfo.stop(t + dur + 0.02);
  };

  /**
   * Bright glitch ear-candy / deadmau5 lead bell note
   */
  const triggerGlitchLead = (t: number, hz: number) => {
    if (!ctx || !compressor) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hz, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, t + SHOWREEL_STEP_SEC * 1.4);
    osc.connect(gain);
    gain.connect(compressor);
    osc.start(t);
    osc.stop(t + SHOWREEL_STEP_SEC * 1.5);
  };

  const scheduleAhead = () => {
    if (!active || !ctx) return;
    const horizon = ctx.currentTime + 0.14;
    while (nextStepTime < horizon) {
      const ev = getDubstepStepPattern(stepCounter);
      if (ev.kick) {
        triggerDubstepKick(nextStepTime, ev.subHz ?? 46);
      }
      if (ev.subHz) {
        triggerSubBass(nextStepTime, ev.subHz);
      }
      if (ev.snare) {
        triggerDubstepSnare(nextStepTime, ev.snareHeavy);
      }
      if (ev.hat) {
        triggerHiHat(nextStepTime, ev.hatRoll);
      }
      if (ev.pluckNotesHz) {
        triggerMau5Pluck(nextStepTime, ev.pluckNotesHz, ev.pluckCutoffHz);
      }
      if (ev.wobbleHz && ev.growlType) {
        triggerSkrillexGrowl(nextStepTime, ev.wobbleHz, ev.wobbleLfoHz, ev.growlType);
      }
      if (ev.leadArpHz) {
        triggerGlitchLead(nextStepTime, ev.leadArpHz);
      }
      nextStepTime += SHOWREEL_STEP_SEC;
      stepCounter++;
    }
  };

  const start = () => {
    if (active) return;
    if (!ensureGraph() || !ctx) return;
    active = true;
    nextStepTime = ctx.currentTime + 0.03;
    if (masterGain) {
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.3, ctx.currentTime, 0.03);
    }
    scheduleAhead();
    timerId = window.setInterval(scheduleAhead, 32);
  };

  const stop = () => {
    active = false;
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    if (ctx && masterGain && ctx.state === 'running') {
      masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02);
    }
  };

  const dispose = () => {
    stop();
    if (ctx && ctx.state !== 'closed') {
      void ctx.close().catch(() => {});
    }
    ctx = null;
    masterGain = null;
    compressor = null;
    noiseBuf = null;
    clipCurve = null;
  };

  return {
    start,
    stop,
    dispose,
    isPlaying: () => active,
  };
}

/**
 * Primary Showreel audio player backed by the user-selected MP3 track
 * ("Skrillex & Nitepunk - Soma"), using lazy `preload="none"` for low Huawei RAM/CPU
 * and falling back automatically to the Web Audio synth if media playback is blocked.
 */
export function createShowreelTrackPlayer(
  audioSrc: string = SHOWREEL_PROMO_AUDIO_SRC
): ShowreelDubstepPlayer {
  let audio: HTMLAudioElement | null = null;
  let fallbackSynth: ShowreelDubstepPlayer | null = null;
  let usingFallback = false;
  let active = false;

  const activateFallback = () => {
    usingFallback = true;
    if (!fallbackSynth) {
      fallbackSynth = createShowreelDubstepPlayer();
    }
    if (active) {
      fallbackSynth.start();
    }
  };

  const ensureAudio = (): HTMLAudioElement | null => {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!audio) {
      const el = new Audio(audioSrc);
      el.loop = true;
      el.preload = 'none';
      el.volume = 0.65;
      el.addEventListener('error', () => {
        if (active && !usingFallback) {
          activateFallback();
        }
      });
      audio = el;
    }
    return audio;
  };

  const start = () => {
    if (active) return;
    active = true;
    if (usingFallback) {
      fallbackSynth?.start();
      return;
    }
    const el = ensureAudio();
    if (!el) {
      activateFallback();
      return;
    }
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err: unknown) => {
        if (!active) return;
        const name =
          err && typeof err === 'object' && 'name' in err
            ? String((err as { name?: unknown }).name)
            : '';
        if (name === 'AbortError') return;
        activateFallback();
      });
    }
  };

  const stop = () => {
    active = false;
    if (audio && !audio.paused) {
      audio.pause();
    }
    fallbackSynth?.stop();
  };

  const dispose = () => {
    stop();
    if (audio) {
      audio.removeAttribute('src');
      audio.load();
      audio = null;
    }
    fallbackSynth?.dispose();
    fallbackSynth = null;
  };

  return {
    start,
    stop,
    dispose,
    isPlaying: () => active,
  };
}

