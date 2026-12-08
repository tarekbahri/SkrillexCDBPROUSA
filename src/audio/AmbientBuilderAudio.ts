import { clampAmbientVolume } from './appAudioSettings';

interface PadVoice {
  oscs: OscillatorNode[];
  gains: GainNode[];
}

// Deep, relaxing lo-fi / ambient electronic chord progression:
// Dm9 -> Bbmaj7 -> Gm9 -> Asus4
const CHORD_PROGRESSION: number[][] = [
  [146.83, 220.0, 261.63, 329.63, 440.0], // Dm9 (D3, A3, C4, E4, A4)
  [116.54, 174.61, 220.0, 293.66, 349.23], // Bbmaj7 (Bb2, F3, A3, D4, F4)
  [98.0, 146.83, 220.0, 233.08, 349.23], // Gm9 (G2, D3, A3, Bb3, F4)
  [110.0, 164.81, 220.0, 293.66, 329.63], // Asus4 (A2, E3, A3, D4, E4)
];

const CHORD_INTERVAL_MS = 4800;

export class AmbientBuilderAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private activeVoices: PadVoice[] = [];
  private chordTimer: number | null = null;
  private stopFadeTimer: number | null = null;
  private chordIdx = 0;
  private isPlaying = false;
  private volume = 0.35;

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx || this.ctx.state === 'closed') {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor({ latencyHint: 'playback' });

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;

      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.value = 640;
      this.filterNode.Q.value = 0.7;

      // Soft stereo-style delay tail for deep ambient space
      const delay = this.ctx.createDelay(1.0);
      delay.delayTime.value = 0.38;
      const delayFb = this.ctx.createGain();
      delayFb.gain.value = 0.32;
      const delayTone = this.ctx.createBiquadFilter();
      delayTone.type = 'lowpass';
      delayTone.frequency.value = 1100;

      this.filterNode.connect(this.masterGain);
      this.filterNode.connect(delay);
      delay.connect(delayTone);
      delayTone.connect(delayFb);
      delayFb.connect(delay);
      delayTone.connect(this.masterGain);

      this.masterGain.connect(this.ctx.destination);

      // Slow breathing LFO on the lowpass cutoff (12-second cycle)
      this.lfoOsc = this.ctx.createOscillator();
      this.lfoOsc.type = 'sine';
      this.lfoOsc.frequency.value = 0.085;
      this.lfoGain = this.ctx.createGain();
      this.lfoGain.gain.value = 210;
      this.lfoOsc.connect(this.lfoGain);
      this.lfoGain.connect(this.filterNode.frequency);
      this.lfoOsc.start();
    }
    return this.ctx;
  }

  private clearChordVoices() {
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    const now = this.ctx?.currentTime ?? 0;
    for (const voice of this.activeVoices) {
      for (const g of voice.gains) {
        try {
          g.gain.cancelScheduledValues(now);
          g.gain.setTargetAtTime(0.0001, now, 0.12);
        } catch {
          // ignore
        }
      }
      for (const osc of voice.oscs) {
        try {
          osc.stop(now + 0.45);
        } catch {
          // ignore
        }
      }
    }
    this.activeVoices = [];
  }

  private triggerChord(freqs: number[]) {
    if (!this.ctx || !this.filterNode) return;
    const now = this.ctx.currentTime;
    const voice: PadVoice = { oscs: [], gains: [] };

    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.filterNode) return;
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const voiceGain = this.ctx.createGain();

      // Root uses deep warm sine; upper voices use detuned warm triangle pads
      oscA.type = idx === 0 ? 'sine' : 'triangle';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(freq, now);
      oscB.frequency.setValueAtTime(freq, now);
      oscA.detune.setValueAtTime(idx === 0 ? 0 : -6, now);
      oscB.detune.setValueAtTime(idx === 0 ? 3 : 7, now);

      const amp = idx === 0 ? 0.18 : 0.075;
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(amp, now + 1.35);
      voiceGain.gain.setTargetAtTime(0.0001, now + 4.3, 0.75);

      oscA.connect(voiceGain);
      oscB.connect(voiceGain);
      voiceGain.connect(this.filterNode);

      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + 6.4);
      oscB.stop(now + 6.4);

      voice.oscs.push(oscA, oscB);
      voice.gains.push(voiceGain);
    });

    this.activeVoices.push(voice);
    if (this.activeVoices.length > 3) {
      this.activeVoices.shift();
    }
  }

  public setVolume(nextVol: number) {
    this.volume = clampAmbientVolume(nextVol);
    if (this.ctx && this.masterGain && this.isPlaying) {
      const target = Math.max(0.0001, this.volume * 0.42);
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
    }
  }

  public async start(volume?: number): Promise<boolean> {
    if (volume !== undefined) {
      this.volume = clampAmbientVolume(volume);
    }
    if (this.stopFadeTimer !== null) {
      window.clearTimeout(this.stopFadeTimer);
      this.stopFadeTimer = null;
    }

    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain) return false;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    if (ctx.state !== 'running') return false;

    const target = Math.max(0.0001, this.volume * 0.42);
    this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
    this.masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.35);

    if (!this.isPlaying) {
      this.isPlaying = true;
      this.clearChordVoices();
      this.triggerChord(CHORD_PROGRESSION[this.chordIdx % CHORD_PROGRESSION.length]);
      this.chordIdx = (this.chordIdx + 1) % CHORD_PROGRESSION.length;
      this.chordTimer = window.setInterval(() => {
        if (!this.isPlaying) return;
        this.triggerChord(CHORD_PROGRESSION[this.chordIdx % CHORD_PROGRESSION.length]);
        this.chordIdx = (this.chordIdx + 1) % CHORD_PROGRESSION.length;
      }, CHORD_INTERVAL_MS);
    }
    return true;
  }

  public stop(fadeMs = 450) {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, Math.max(0.06, fadeMs / 3000));
    }
    if (this.stopFadeTimer !== null) {
      window.clearTimeout(this.stopFadeTimer);
    }
    this.stopFadeTimer = window.setTimeout(() => {
      this.stopFadeTimer = null;
      if (!this.isPlaying) {
        this.clearChordVoices();
      }
    }, fadeMs);
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public dispose() {
    this.stop(80);
    if (this.stopFadeTimer !== null) {
      window.clearTimeout(this.stopFadeTimer);
      this.stopFadeTimer = null;
    }
    this.clearChordVoices();
    if (this.lfoOsc) {
      try {
        this.lfoOsc.stop();
      } catch {
        // ignore
      }
      this.lfoOsc = null;
    }
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
    }
    this.ctx = null;
  }
}
