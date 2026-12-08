const PREFERRED_ENGLISH_VOICE_NAMES = [
  'Google US English',
  'Google UK English Female',
  'Google UK English Male',
  'Samantha',
  'Ava',
  'Allison',
  'Daniel',
  'Arthur',
  'Serena',
  'Karen',
  'Microsoft Aria',
  'Microsoft Jenny',
  'Microsoft Guy',
];

let welcomeAudioCtx: AudioContext | null = null;
let sessionPlayed = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!welcomeAudioCtx || welcomeAudioCtx.state === 'closed') {
    welcomeAudioCtx = new Ctor({ latencyHint: 'interactive' });
  }
  return welcomeAudioCtx;
}

export function selectSmoothEnglishVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;
  for (const preferred of PREFERRED_ENGLISH_VOICE_NAMES) {
    const exact = voices.find(
      (v) => v.name.toLowerCase().includes(preferred.toLowerCase()) && v.lang.toLowerCase().startsWith('en')
    );
    if (exact) return exact;
  }
  const enNatural = voices.find(
    (v) => v.lang.toLowerCase().startsWith('en') && !v.name.toLowerCase().includes('espeak')
  );
  if (enNatural) return enNatural;
  return voices.find((v) => v.lang.toLowerCase().startsWith('en')) ?? null;
}

function makePanner(ctx: AudioContext, panVal: number): AudioNode {
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-0.9, Math.min(0.9, panVal));
    return p;
  }
  return ctx.createGain();
}

/**
 * Lush ~4.6s cinematic mainstage festival intro:
 * - Warm stereo bus compressor + shimmering stereo ping-pong delay
 * - Deep analog sub-bass drone progression (D2 -> A1 -> D2)
 * - Detuned stereo supersaw / brass chord swell with resonant LP sweep (Dmin9 -> Bbmaj7 -> Dmaj9)
 * - Crystalline 16th-note arpeggiator cascade with glassy harmonics
 * - Filtered white-noise tension riser -> warm punchy sub impact drop
 */
export function playSynthChimeAndWhoosh(inputCtx?: AudioContext): void {
  const ctx = inputCtx ?? getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {
      // ignore autoplay restriction
    });
  }
  const now = ctx.currentTime + 0.03;

  // Master bus with gentle festival mastering compressor
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-14, now);
  compressor.knee.setValueAtTime(18, now);
  compressor.ratio.setValueAtTime(3.2, now);
  compressor.attack.setValueAtTime(0.012, now);
  compressor.release.setValueAtTime(0.22, now);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(0.42, now + 0.08);
  master.gain.setValueAtTime(0.42, now + 3.4);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 4.75);

  master.connect(compressor);
  compressor.connect(ctx.destination);

  // Stereo Ping-Pong Delay for massive stadium space
  const delayL = ctx.createDelay(0.6);
  const delayR = ctx.createDelay(0.6);
  delayL.delayTime.setValueAtTime(0.24, now);
  delayR.delayTime.setValueAtTime(0.36, now);

  const fbL = ctx.createGain();
  const fbR = ctx.createGain();
  fbL.gain.setValueAtTime(0.36, now);
  fbR.gain.setValueAtTime(0.34, now);

  const toneL = ctx.createBiquadFilter();
  toneL.type = 'lowpass';
  toneL.frequency.setValueAtTime(3600, now);
  const toneR = ctx.createBiquadFilter();
  toneR.type = 'lowpass';
  toneR.frequency.setValueAtTime(3100, now);

  const panL = makePanner(ctx, -0.68);
  const panR = makePanner(ctx, 0.68);

  delayL.connect(toneL);
  toneL.connect(fbL);
  fbL.connect(delayR);
  toneL.connect(panL);
  panL.connect(master);

  delayR.connect(toneR);
  toneR.connect(fbR);
  fbR.connect(delayL);
  toneR.connect(panR);
  panR.connect(master);

  const wetSend = ctx.createGain();
  wetSend.gain.setValueAtTime(0.34, now);
  wetSend.connect(delayL);

  // 1. Deep Warm Sub-Bass Drone (D2 73.42 -> Bb1 58.27 -> D2 73.42)
  const subOsc = ctx.createOscillator();
  const subHarm = ctx.createOscillator();
  const subGain = ctx.createGain();
  const subHarmGain = ctx.createGain();
  subOsc.type = 'sine';
  subHarm.type = 'triangle';

  subOsc.frequency.setValueAtTime(73.42, now);
  subOsc.frequency.setValueAtTime(73.42, now + 1.05);
  subOsc.frequency.exponentialRampToValueAtTime(58.27, now + 1.25);
  subOsc.frequency.setValueAtTime(58.27, now + 2.05);
  subOsc.frequency.exponentialRampToValueAtTime(73.42, now + 2.25);

  subHarm.frequency.setValueAtTime(146.83, now);
  subHarm.frequency.exponentialRampToValueAtTime(116.54, now + 1.25);
  subHarm.frequency.exponentialRampToValueAtTime(146.83, now + 2.25);
  subHarmGain.gain.setValueAtTime(0.16, now);

  subGain.gain.setValueAtTime(0.0001, now);
  subGain.gain.linearRampToValueAtTime(0.34, now + 0.45);
  subGain.gain.setValueAtTime(0.32, now + 2.65);
  subGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.35);

  subOsc.connect(subGain);
  subHarm.connect(subHarmGain);
  subHarmGain.connect(subGain);
  subGain.connect(master);
  subOsc.start(now);
  subHarm.start(now);
  subOsc.stop(now + 4.45);
  subHarm.stop(now + 4.45);

  // 2. Detuned Stereo Supersaw / Cinematic Brass Chord Swell (Dmin9 -> Bbmaj7 -> Dmaj9)
  const chordProg: Array<{ at: number; dur: number; freqs: number[]; peak: number; bright: number }> = [
    { at: 0.04, dur: 1.35, freqs: [146.83, 220.0, 261.63, 329.63, 349.23], peak: 0.14, bright: 1550 },
    { at: 1.15, dur: 1.25, freqs: [116.54, 174.61, 220.0, 293.66, 349.23], peak: 0.18, bright: 2400 },
    { at: 2.15, dur: 2.35, freqs: [146.83, 220.0, 293.66, 369.99, 440.0, 659.25], peak: 0.23, bright: 3900 },
  ];

  for (const ch of chordProg) {
    const startAt = now + ch.at;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.setValueAtTime(2.1, startAt);
    lp.frequency.setValueAtTime(260, startAt);
    lp.frequency.exponentialRampToValueAtTime(ch.bright, startAt + Math.min(0.85, ch.dur * 0.45));
    lp.frequency.exponentialRampToValueAtTime(520, startAt + ch.dur);

    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, startAt);
    cg.gain.linearRampToValueAtTime(ch.peak / Math.sqrt(ch.freqs.length), startAt + 0.24);
    cg.gain.exponentialRampToValueAtTime(0.0001, startAt + ch.dur);

    lp.connect(cg);
    cg.connect(master);
    cg.connect(wetSend);

    for (let i = 0; i < ch.freqs.length; i++) {
      const f = ch.freqs[i];
      for (const det of [-8, 0, 8]) {
        const osc = ctx.createOscillator();
        osc.type = det === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(f, startAt);
        osc.detune.setValueAtTime(det + (i % 2 === 0 ? 1.5 : -1.5), startAt);
        const p = makePanner(ctx, det === -8 ? -0.58 : det === 8 ? 0.58 : 0);
        osc.connect(p);
        p.connect(lp);
        osc.start(startAt);
        osc.stop(startAt + ch.dur + 0.08);
      }
    }
  }

  // 3. Airy Filtered Noise Tension Riser (0.15s -> 2.18s)
  const noiseLen = Math.floor(ctx.sampleRate * 2.25);
  const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) {
    nd[i] = (Math.random() * 2 - 1) * 0.42;
  }
  const riserSrc = ctx.createBufferSource();
  riserSrc.buffer = noiseBuf;
  const riserFilter = ctx.createBiquadFilter();
  riserFilter.type = 'bandpass';
  riserFilter.Q.setValueAtTime(2.8, now);
  riserFilter.frequency.setValueAtTime(180, now + 0.12);
  riserFilter.frequency.exponentialRampToValueAtTime(4800, now + 2.12);

  const riserGain = ctx.createGain();
  riserGain.gain.setValueAtTime(0.0001, now + 0.12);
  riserGain.gain.exponentialRampToValueAtTime(0.16, now + 2.08);
  riserGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);

  riserSrc.connect(riserFilter);
  riserFilter.connect(riserGain);
  riserGain.connect(master);
  riserGain.connect(wetSend);
  riserSrc.start(now + 0.12);
  riserSrc.stop(now + 2.35);

  // 4. Warm Stadium Sub Impact Drop at 2.14s (hits right on heroic Dmaj9 chord!)
  const impAt = now + 2.14;
  const impOsc = ctx.createOscillator();
  const impGain = ctx.createGain();
  impOsc.type = 'sine';
  impOsc.frequency.setValueAtTime(156, impAt);
  impOsc.frequency.exponentialRampToValueAtTime(34, impAt + 0.48);
  impGain.gain.setValueAtTime(0.0001, impAt);
  impGain.gain.linearRampToValueAtTime(0.46, impAt + 0.014);
  impGain.gain.exponentialRampToValueAtTime(0.0001, impAt + 0.92);
  impOsc.connect(impGain);
  impGain.connect(master);
  impOsc.start(impAt);
  impOsc.stop(impAt + 0.96);

  // 5. Shimmering Crystalline 16th-Note Arpeggiator Cascade
  const arpNotes = [
    587.33, 659.25, 880.0, 1046.5,
    587.33, 880.0, 1174.66, 1318.51,
    587.33, 739.99, 880.0, 1174.66,
    1479.98, 1760.0, 2349.32,
  ];
  for (let i = 0; i < arpNotes.length; i++) {
    const startAt = now + 0.34 + i * 0.135;
    const freq = arpNotes[i];
    const isFinal = i === arpNotes.length - 1;
    const dur = isFinal ? 1.85 : 0.62;
    const amp = isFinal ? 0.16 : 0.08 + (i / arpNotes.length) * 0.05;

    const osc = ctx.createOscillator();
    const bell = ctx.createOscillator();
    const bellG = ctx.createGain();
    const ng = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startAt);
    bell.type = 'triangle';
    bell.frequency.setValueAtTime(freq * 2, startAt);
    bellG.gain.setValueAtTime(0.18, startAt);

    ng.gain.setValueAtTime(0.0001, startAt);
    ng.gain.linearRampToValueAtTime(amp, startAt + 0.012);
    ng.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    const p = makePanner(ctx, ((i % 2 === 0 ? -1 : 1) * (0.28 + (i % 3) * 0.16)));
    osc.connect(ng);
    bell.connect(bellG);
    bellG.connect(ng);
    ng.connect(p);
    p.connect(master);
    p.connect(wetSend);

    osc.start(startAt);
    bell.start(startAt);
    osc.stop(startAt + dur + 0.05);
    bell.stop(startAt + dur + 0.05);
  }
}

function speakWelcomePhrase(phrase = 'Welcome to BEYOND3D'): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const speakNow = () => {
      const utter = new SpeechSynthesisUtterance(phrase);
      const voices = synth.getVoices();
      const chosen = selectSmoothEnglishVoice(voices);
      if (chosen) utter.voice = chosen;
      utter.lang = 'en-US';
      utter.rate = 0.96;
      utter.pitch = 0.98;
      utter.volume = 0.92;
      synth.speak(utter);
    };

    if (synth.getVoices().length === 0) {
      let spoken = false;
      const onVoices = () => {
        if (spoken) return;
        spoken = true;
        synth.removeEventListener?.('voiceschanged', onVoices);
        speakNow();
      };
      synth.addEventListener?.('voiceschanged', onVoices);
      window.setTimeout(() => {
        if (!spoken) {
          spoken = true;
          synth.removeEventListener?.('voiceschanged', onVoices);
          speakNow();
        }
      }, 220);
    } else {
      window.setTimeout(speakNow, 150);
    }
  } catch {
    // ignore speechSynthesis restrictions in headless/unsupported browsers
  }
}

export async function playWelcomeIntro(options?: {
  force?: boolean;
  phrase?: string;
}): Promise<boolean> {
  if (!options?.force && sessionPlayed) return true;

  const ctx = getAudioContext();
  if (!ctx) return false;

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }

  if (ctx.state !== 'running') {
    return false;
  }

  sessionPlayed = true;
  playSynthChimeAndWhoosh(ctx);
  speakWelcomePhrase(options?.phrase ?? 'Welcome to BEYOND3D');
  return true;
}

export function resetWelcomeIntroSession(): void {
  sessionPlayed = false;
}
