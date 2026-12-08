import type { AudioMetrics, AudioSourceType } from '../types/stage';
import { AutoDjAnalyzer } from './autoDjAnalyzer';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private detectorBus: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private spatialFilter: BiquadFilterNode | null = null;
  private spatialGain: GainNode | null = null;
  private localSpeakerGain: GainNode | null = null;
  private micGain: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;

  // Isolated Kick Drum Channel (45Hz - 115Hz)
  private kickAnalyser: AnalyserNode | null = null;
  private kickTimeBuf: Float32Array<ArrayBuffer> | null = null;

  // Isolated Snare Drum Channels (180Hz - 350Hz body + 1.5kHz - 4.5kHz snap)
  private snareBodyAnalyser: AnalyserNode | null = null;
  private snareSnapAnalyser: AnalyserNode | null = null;
  private snareBodyBuf: Float32Array<ArrayBuffer> | null = null;
  private snareSnapBuf: Float32Array<ArrayBuffer> | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private objectUrl: string | null = null;

  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;

  private remoteStream: MediaStream | null = null;
  private remoteSource: MediaStreamAudioSourceNode | null = null;
  private localMuted = false;

  private source: AudioSourceType = 'none';
  private isPlaying = false;
  private trackName = '';

  // Smoothed spectrum & drum transient state
  private smoothBass = 0;
  private smoothMid = 0;
  private smoothHigh = 0;
  private beatPulse = 0;
  private beatSensitivity = 0.65;

  private kickAvg = 0;
  private prevKickRms = 0;
  private lastKickTimeMs = 0;
  private kickPulse = 0;

  private snareAvg = 0;
  private snareSnapAvg = 0;
  private prevSnareEnergy = 0;
  private lastSnareTimeMs = 0;
  private snarePulse = 0;
  private snareSnapStep = 0;
  private autoDj = new AutoDjAnalyzer();
  private lastMetricsTimeMs = 0;

  private metricsSnapshot: AudioMetrics = {
    bass: 0,
    mid: 0,
    high: 0,
    energy: 0,
    beatPulse: 0,
    kickPulse: 0,
    snarePulse: 0,
    kickLift: 0,
    snareDip: 0,
    kickHit: false,
    snareHit: false,
    snareSnapStep: 0,
    detectedBpm: 0,
    buildupLevel: 0,
    dropDetected: false,
  };

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.72;

      this.detectorBus = this.ctx.createGain();
      this.detectorBus.gain.value = 1;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;

      this.spatialFilter = this.ctx.createBiquadFilter();
      this.spatialFilter.type = 'lowpass';
      this.spatialFilter.frequency.value = 20000;
      this.spatialFilter.Q.value = 0.65;

      this.spatialGain = this.ctx.createGain();
      this.spatialGain.gain.value = 1;

      this.localSpeakerGain = this.ctx.createGain();
      this.localSpeakerGain.gain.value = this.localMuted ? 0 : 1;

      this.micGain = this.ctx.createGain();
      this.micGain.gain.value = 1;

      this.streamDest = this.ctx.createMediaStreamDestination();
      const streamTrack = this.streamDest.stream.getAudioTracks()[0];
      if (streamTrack && 'contentHint' in streamTrack) {
        try {
          streamTrack.contentHint = 'music';
        } catch {
          // ignore unsupported contentHint
        }
      }

      // General spectrum analyser
      this.detectorBus.connect(this.analyser);

      // KICK Channel: 40Hz highpass -> dual 120Hz lowpass (24dB/oct isolation) -> kickAnalyser
      const kickHp = this.ctx.createBiquadFilter();
      kickHp.type = 'highpass';
      kickHp.frequency.value = 40;
      kickHp.Q.value = 0.707;

      const kickLp1 = this.ctx.createBiquadFilter();
      kickLp1.type = 'lowpass';
      kickLp1.frequency.value = 120;
      kickLp1.Q.value = 1.0;

      const kickLp2 = this.ctx.createBiquadFilter();
      kickLp2.type = 'lowpass';
      kickLp2.frequency.value = 120;
      kickLp2.Q.value = 1.0;

      this.kickAnalyser = this.ctx.createAnalyser();
      this.kickAnalyser.fftSize = 256;
      this.kickAnalyser.smoothingTimeConstant = 0.15;

      this.detectorBus.connect(kickHp);
      kickHp.connect(kickLp1);
      kickLp1.connect(kickLp2);
      kickLp2.connect(this.kickAnalyser);

      // SNARE Channel A (Body 150Hz - 400Hz)
      const snareBodyBp = this.ctx.createBiquadFilter();
      snareBodyBp.type = 'bandpass';
      snareBodyBp.frequency.value = 250;
      snareBodyBp.Q.value = 1.0;

      this.snareBodyAnalyser = this.ctx.createAnalyser();
      this.snareBodyAnalyser.fftSize = 256;
      this.snareBodyAnalyser.smoothingTimeConstant = 0.15;

      this.detectorBus.connect(snareBodyBp);
      snareBodyBp.connect(this.snareBodyAnalyser);

      // SNARE Channel B (Snap/Crack 1.5kHz - 4.5kHz)
      const snareSnapBp = this.ctx.createBiquadFilter();
      snareSnapBp.type = 'bandpass';
      snareSnapBp.frequency.value = 2650;
      snareSnapBp.Q.value = 0.88;

      this.snareSnapAnalyser = this.ctx.createAnalyser();
      this.snareSnapAnalyser.fftSize = 256;
      this.snareSnapAnalyser.smoothingTimeConstant = 0.15;

      this.detectorBus.connect(snareSnapBp);
      snareSnapBp.connect(this.snareSnapAnalyser);

      // File & synth go to detectorBus, spatial local speakers, and PeerJS stream destination
      this.masterGain.connect(this.detectorBus);
      this.masterGain.connect(this.spatialFilter);
      this.spatialFilter.connect(this.spatialGain);
      this.spatialGain.connect(this.localSpeakerGain);
      this.localSpeakerGain.connect(this.ctx.destination);
      this.masterGain.connect(this.streamDest);

      // Mic goes to detectorBus and PeerJS stream destination only (never local speakers to avoid feedback)
      this.micGain.connect(this.detectorBus);
      this.micGain.connect(this.streamDest);

      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      this.kickTimeBuf = new Float32Array(this.kickAnalyser.fftSize);
      this.snareBodyBuf = new Float32Array(this.snareBodyAnalyser.fftSize);
      this.snareSnapBuf = new Float32Array(this.snareSnapAnalyser.fftSize);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setBeatSensitivity(sensitivity: number) {
    this.beatSensitivity = Math.max(0.1, Math.min(1.0, sensitivity));
  }

  public setBpm(_bpm: number) {
    // Kept as no-op compatibility hook
  }

  public setLocalMuted(muted: boolean) {
    this.localMuted = muted;
    if (this.localSpeakerGain && this.ctx) {
      this.localSpeakerGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.015);
    }
  }

  public setSpatialParams(lowpassHz: number, gainMul: number) {
    if (!this.ctx || !this.spatialFilter || !this.spatialGain) return;
    const freq = Math.max(800, Math.min(20000, Number.isFinite(lowpassHz) ? lowpassHz : 20000));
    const gain = Math.max(0.2, Math.min(1.15, Number.isFinite(gainMul) ? gainMul : 1));
    const now = this.ctx.currentTime;
    this.spatialFilter.frequency.setTargetAtTime(freq, now, 0.08);
    this.spatialGain.gain.setTargetAtTime(gain, now, 0.08);
  }

  public getOutboundStream(): MediaStream | null {
    this.ensureContext();
    return this.streamDest?.stream ?? null;
  }

  public isContextSuspended(): boolean {
    return !this.ctx || this.ctx.state !== 'running';
  }

  public async unlockContext(): Promise<void> {
    this.ensureContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  public attachRemoteStream(stream: MediaStream) {
    this.stopAll();
    this.ensureContext();
    if (!this.ctx || !this.detectorBus) return;

    this.remoteStream = stream;
    this.remoteSource = this.ctx.createMediaStreamSource(stream);
    // Feed detectorBus (AnalyserNode + Kick/Snare channels) only — hidden <audio> element handles speaker playback
    this.remoteSource.connect(this.detectorBus);

    this.source = 'remote';
    this.isPlaying = true;
    this.trackName = 'Live Remote Audio';
  }

  public detachRemoteStream() {
    if (this.source === 'remote' || this.remoteSource || this.remoteStream) {
      if (this.remoteSource) {
        try {
          this.remoteSource.disconnect();
        } catch {
          // ignore
        }
        this.remoteSource = null;
      }
      this.remoteStream = null;
      if (this.source === 'remote') {
        this.source = 'none';
        this.isPlaying = false;
        this.trackName = '';
      }
    }
  }

  public hasLiveRemoteStream(): boolean {
    return this.source === 'remote' && this.isPlaying && Boolean(this.remoteStream);
  }

  public stopAll() {
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }

    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }

    if (this.remoteSource) {
      try {
        this.remoteSource.disconnect();
      } catch {
        // ignore
      }
      this.remoteSource = null;
    }
    this.remoteStream = null;

    this.source = 'none';
    this.isPlaying = false;
    this.trackName = '';
    this.lastMetricsTimeMs = 0;
    this.autoDj.reset();
  }

  public async loadAudioFile(file: File): Promise<string> {
    this.stopAll();
    this.ensureContext();
    if (!this.ctx || !this.masterGain) throw new Error('AudioContext unavailable');

    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }

    this.objectUrl = URL.createObjectURL(file);

    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.loop = true;
      this.audioEl.crossOrigin = 'anonymous';
      (this.audioEl as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
      this.audioEl.setAttribute('playsinline', 'true');
      this.mediaSource = this.ctx.createMediaElementSource(this.audioEl);
      this.mediaSource.connect(this.masterGain);
    }

    this.audioEl.src = this.objectUrl;
    await this.audioEl.play();

    this.source = 'file';
    this.isPlaying = true;
    this.trackName = file.name;
    return file.name;
  }

  public async startMicrophone(): Promise<void> {
    this.stopAll();
    this.ensureContext();
    if (!this.ctx || !this.micGain) throw new Error('AudioContext unavailable');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Microphone API is not supported in this browser.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    this.micStream = stream;
    this.micSource = this.ctx.createMediaStreamSource(stream);
    this.micSource.connect(this.micGain);

    this.source = 'mic';
    this.isPlaying = true;
    this.trackName = 'Live Microphone Input';
  }

  public togglePlayPause(): boolean {
    if (this.source === 'none') {
      return false;
    }

    if (this.source === 'file' && this.audioEl) {
      if (this.isPlaying) {
        this.audioEl.pause();
        this.isPlaying = false;
      } else {
        this.ensureContext();
        void this.audioEl.play().catch(() => {});
        this.isPlaying = true;
      }
      return this.isPlaying;
    }

    if (this.source === 'mic') {
      this.stopAll();
      return false;
    }

    return this.isPlaying;
  }

  public getPlaybackProgress(): { currentTime: number; duration: number } {
    if (this.source !== 'file' || !this.audioEl) {
      return { currentTime: 0, duration: 0 };
    }
    const currentTime = Number.isFinite(this.audioEl.currentTime) ? this.audioEl.currentTime : 0;
    const duration = Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : 0;
    return { currentTime, duration };
  }

  public seekTo(seconds: number): number {
    if (this.source !== 'file' || !this.audioEl) return 0;
    const duration = Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : 0;
    if (duration <= 0) return 0;
    const clamped = Math.max(0, Math.min(duration, seconds));
    this.audioEl.currentTime = clamped;
    return clamped;
  }

  public getSource(): AudioSourceType {
    return this.source;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public getTrackName(): string {
    return this.trackName;
  }

  private computeRms(analyser: AnalyserNode, buf: Float32Array<ArrayBuffer>): number {
    analyser.getFloatTimeDomainData(buf);
    let sumSq = 0;
    for (let i = 0; i < buf.length; i++) {
      const s = buf[i];
      sumSq += s * s;
    }
    return Math.sqrt(sumSq / buf.length);
  }

  public getMetrics(delta: number): AudioMetrics {
    if (
      !this.analyser ||
      !this.freqData ||
      !this.kickAnalyser ||
      !this.kickTimeBuf ||
      !this.snareBodyAnalyser ||
      !this.snareSnapAnalyser ||
      !this.snareBodyBuf ||
      !this.snareSnapBuf ||
      !this.isPlaying ||
      this.source === 'none'
    ) {
      const decay = Math.exp(-10 * delta);
      this.smoothBass *= decay;
      this.smoothMid *= decay;
      this.smoothHigh *= decay;
      this.beatPulse *= decay;
      this.kickPulse *= Math.exp(-14 * delta);
      this.snarePulse *= Math.exp(-18 * delta);
      this.kickAvg *= decay;
      this.snareAvg *= decay;
      this.snareSnapAvg *= decay;
      const out = this.metricsSnapshot;
      out.bass = this.smoothBass;
      out.mid = this.smoothMid;
      out.high = this.smoothHigh;
      out.energy = 0;
      out.beatPulse = this.beatPulse;
      out.kickPulse = this.kickPulse;
      out.snarePulse = this.snarePulse;
      out.kickLift = this.kickPulse;
      out.snareDip = this.snarePulse;
      out.kickHit = false;
      out.snareHit = false;
      out.snareSnapStep = this.snareSnapStep;
      out.detectedBpm = 0;
      out.buildupLevel = 0;
      out.dropDetected = false;
      return out;
    }

    this.analyser.getByteFrequencyData(this.freqData);
    const len = this.freqData.length;

    let bassSum = 0;
    for (let i = 0; i < 6; i++) bassSum += this.freqData[i];
    const rawBass = Math.min(1, (bassSum / (6 * 255)) * 1.35);

    let midSum = 0;
    for (let i = 6; i < 32; i++) midSum += this.freqData[i];
    const rawMid = Math.min(1, (midSum / (26 * 255)) * 1.5);

    let highSum = 0;
    for (let i = 32; i < Math.min(110, len); i++) highSum += this.freqData[i];
    const rawHigh = Math.min(1, (highSum / (78 * 255)) * 2.1);

    const alphaUp = 1 - Math.exp(-26 * delta);
    const alphaDown = 1 - Math.exp(-10 * delta);

    this.smoothBass += (rawBass - this.smoothBass) * (rawBass > this.smoothBass ? alphaUp : alphaDown);
    this.smoothMid += (rawMid - this.smoothMid) * (rawMid > this.smoothMid ? alphaUp : alphaDown);
    this.smoothHigh += (rawHigh - this.smoothHigh) * (rawHigh > this.smoothHigh ? alphaUp : alphaDown);

    // 1. KICK Channel (45Hz - 115Hz) rolling energy average + dynamic peak threshold + 120ms cooldown
    const nowMs = performance.now();
    if (this.lastMetricsTimeMs > 0 && nowMs - this.lastMetricsTimeMs < 3) {
      return this.metricsSnapshot;
    }
    this.lastMetricsTimeMs = nowMs;
    const kickRms = this.computeRms(this.kickAnalyser, this.kickTimeBuf);
    const kickThresholdMult = 2.15 - this.beatSensitivity * 0.9; // 1.25 .. 2.06
    const kickMinFloor = 0.032 - this.beatSensitivity * 0.022; // 0.010 .. 0.030

    let kickHit = false;
    if (
      nowMs - this.lastKickTimeMs >= 120 &&
      kickRms > Math.max(kickMinFloor, this.kickAvg * kickThresholdMult) &&
      kickRms > this.prevKickRms * 1.05
    ) {
      kickHit = true;
      this.lastKickTimeMs = nowMs;
      this.kickPulse = 1.0;
    } else {
      this.kickPulse *= Math.exp(-13 * delta);
    }
    this.kickAvg += (kickRms - this.kickAvg) * (1 - Math.exp(-3.4 * delta));
    this.prevKickRms = kickRms;

    // 2. SNARE Channel (180-350Hz body + 1.5-4.5kHz snap) + dynamic peak threshold + 100ms cooldown
    const snareBodyRms = this.computeRms(this.snareBodyAnalyser, this.snareBodyBuf);
    const snareSnapRms = this.computeRms(this.snareSnapAnalyser, this.snareSnapBuf);
    const snareEnergy = snareSnapRms * 0.68 + snareBodyRms * 0.32;

    const snareThresholdMult = 2.35 - this.beatSensitivity * 1.0; // 1.35 .. 2.25
    const snareMinFloor = 0.024 - this.beatSensitivity * 0.016; // 0.008 .. 0.022

    let snareHit = false;
    if (
      nowMs - this.lastSnareTimeMs >= 100 &&
      snareEnergy > Math.max(snareMinFloor, this.snareAvg * snareThresholdMult) &&
      snareSnapRms > Math.max(snareMinFloor * 0.7, this.snareSnapAvg * (snareThresholdMult * 0.92)) &&
      snareEnergy > this.prevSnareEnergy * 1.1
    ) {
      snareHit = true;
      this.lastSnareTimeMs = nowMs;
      this.snarePulse = 1.0;
      this.snareSnapStep += 1;
    } else {
      this.snarePulse *= Math.exp(-18 * delta);
    }
    const snareAvgAlpha = 1 - Math.exp(-4.2 * delta);
    this.snareAvg += (snareEnergy - this.snareAvg) * snareAvgAlpha;
    this.snareSnapAvg += (snareSnapRms - this.snareSnapAvg) * snareAvgAlpha;
    this.prevSnareEnergy = snareEnergy;

    // Fuse sub-bass spectrum + isolated kick channel into AutoDjAnalyzer for BPM & Drop detection
    const fusedSubBass = Math.min(1, Math.max(rawBass, kickRms * 2.4));
    const autoDjRes = this.autoDj.processFrame({
      delta,
      timeMs: nowMs,
      rawSubBass: fusedSubBass,
      rawMid,
      rawHigh,
      sensitivity: this.beatSensitivity,
      externalKickHit: kickHit,
      externalSnareHit: snareHit,
    });

    this.beatPulse = Math.max(this.kickPulse, autoDjRes.beatPulse, this.snarePulse * 0.85);
    const effectiveBass = Math.max(this.smoothBass, autoDjRes.subBass);
    const effectiveMid = Math.max(this.smoothMid, autoDjRes.mid);
    const effectiveHigh = Math.max(this.smoothHigh, autoDjRes.high);
    const energy = Math.min(1, effectiveBass * 0.5 + effectiveMid * 0.3 + effectiveHigh * 0.2);

    const out = this.metricsSnapshot;
    out.bass = effectiveBass;
    out.mid = effectiveMid;
    out.high = effectiveHigh;
    out.energy = energy;
    out.beatPulse = this.beatPulse;
    out.kickPulse = Math.max(this.kickPulse, autoDjRes.beatPulse);
    out.snarePulse = Math.max(this.snarePulse, autoDjRes.snarePulse);
    out.kickLift = out.kickPulse;
    out.snareDip = out.snarePulse;
    out.kickHit = kickHit || autoDjRes.beatHit;
    out.snareHit = snareHit || autoDjRes.snareHit;
    out.snareSnapStep = this.snareSnapStep;
    out.detectedBpm = autoDjRes.detectedBpm;
    out.buildupLevel = autoDjRes.buildupLevel;
    out.dropDetected = autoDjRes.dropDetected;
    return out;
  }

  public dispose() {
    this.stopAll();
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
