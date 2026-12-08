export interface AutoDjFrameInput {
  delta: number;
  timeMs: number;
  rawSubBass: number;
  rawMid: number;
  rawHigh: number;
  sensitivity: number;
  externalKickHit?: boolean;
  externalSnareHit?: boolean;
}

export interface AutoDjFrameOutput {
  subBass: number;
  mid: number;
  high: number;
  energy: number;
  beatHit: boolean;
  beatPulse: number;
  snareHit: boolean;
  snarePulse: number;
  detectedBpm: number;
  buildupLevel: number;
  dropDetected: boolean;
}

export function clampSensitivity(value: number): number {
  if (!Number.isFinite(value)) return 0.65;
  return Math.max(0.1, Math.min(1.0, value));
}

export function foldBpmToDjRange(rawBpm: number): number | null {
  if (!Number.isFinite(rawBpm) || rawBpm <= 25 || rawBpm >= 420) return null;
  let bpm = rawBpm;
  while (bpm < 75) bpm *= 2;
  while (bpm > 175) bpm /= 2;
  if (bpm < 75 || bpm > 175) return null;
  return bpm;
}

export function computeClusteredMedianBpm(samples: number[]): number {
  if (samples.length === 0) return 0;
  if (samples.length === 1) return Math.round(samples[0]);

  let bestCenter = samples[0];
  let bestScore = -1;
  for (let i = 0; i < samples.length; i++) {
    const candidate = samples[i];
    let score = 0;
    for (let j = 0; j < samples.length; j++) {
      const diff = Math.abs(samples[j] - candidate);
      if (diff <= 5.5) {
        score += 1 - diff / 7.0;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestCenter = candidate;
    }
  }

  const inliers = samples
    .filter((s) => Math.abs(s - bestCenter) <= 6.5)
    .sort((a, b) => a - b);
  if (inliers.length === 0) return Math.round(bestCenter);

  let sum = 0;
  for (let i = 0; i < inliers.length; i++) sum += inliers[i];
  return Math.round(sum / inliers.length);
}

export class AutoDjAnalyzer {
  private smoothBass = 0;
  private smoothMid = 0;
  private smoothHigh = 0;
  private shortBass = 0;
  private longBassAvg = 0;
  private longEnergyAvg = 0;
  private snareAvg = 0;
  private midHighTension = 0;

  private beatPulse = 0;
  private snarePulse = 0;
  private prevScaledBass = 0;
  private prevScaledSnare = 0;

  private lastBeatMs = -10000;
  private lastSnareMs = -10000;
  private lastDropMs = -10000;
  private lastActiveSignalMs = -10000;

  private buildupSec = 0;
  private quietBassFloor = 1.0;

  private bpmSamples: number[] = [];
  private detectedBpm = 0;

  public reset(): void {
    this.smoothBass = 0;
    this.smoothMid = 0;
    this.smoothHigh = 0;
    this.shortBass = 0;
    this.longBassAvg = 0;
    this.longEnergyAvg = 0;
    this.snareAvg = 0;
    this.midHighTension = 0;
    this.beatPulse = 0;
    this.snarePulse = 0;
    this.prevScaledBass = 0;
    this.prevScaledSnare = 0;
    this.lastBeatMs = -10000;
    this.lastSnareMs = -10000;
    this.lastDropMs = -10000;
    this.lastActiveSignalMs = -10000;
    this.buildupSec = 0;
    this.quietBassFloor = 1.0;
    this.bpmSamples = [];
    this.detectedBpm = 0;
  }

  public processFrame(input: AutoDjFrameInput): AutoDjFrameOutput {
    const dt = Math.min(0.1, Math.max(0.001, Number.isFinite(input.delta) ? input.delta : 0.016));
    const nowMs = Number.isFinite(input.timeMs) ? input.timeMs : 0;
    const sens = clampSensitivity(input.sensitivity);

    // Gain curve: gentle headroom for loud PA at low sensitivity (~0.6x), boosted for bedroom at high sensitivity (~3.2x)
    const gain = 0.45 + Math.pow(sens, 1.3) * 2.8;
    const scaledBass = Math.min(1, Math.max(0, input.rawSubBass * gain));
    const scaledMid = Math.min(1, Math.max(0, input.rawMid * gain));
    const scaledHigh = Math.min(1, Math.max(0, input.rawHigh * gain));

    const alphaUp = 1 - Math.exp(-28 * dt);
    const alphaDown = 1 - Math.exp(-10 * dt);
    this.smoothBass += (scaledBass - this.smoothBass) * (scaledBass > this.smoothBass ? alphaUp : alphaDown);
    this.smoothMid += (scaledMid - this.smoothMid) * (scaledMid > this.smoothMid ? alphaUp : alphaDown);
    this.smoothHigh += (scaledHigh - this.smoothHigh) * (scaledHigh > this.smoothHigh ? alphaUp : alphaDown);

    const energy = Math.min(1, this.smoothBass * 0.5 + this.smoothMid * 0.3 + this.smoothHigh * 0.2);

    if (energy > 0.025 || scaledBass > 0.03) {
      this.lastActiveSignalMs = nowMs;
    } else if (nowMs - this.lastActiveSignalMs > 4500) {
      this.bpmSamples = [];
      this.detectedBpm = 0;
      this.buildupSec = Math.max(0, this.buildupSec - dt * 2.0);
    }

    // Beat / Kick onset detection
    const minBeatFloor = 0.24 - sens * 0.17; // 0.07 at high sens, 0.22 at low sens
    const beatMult = 1.62 - sens * 0.42; // 1.20 .. 1.58
    const risingEdge = scaledBass > this.prevScaledBass * 1.04;
    const spectralBeat =
      nowMs - this.lastBeatMs >= 260 &&
      scaledBass >= minBeatFloor &&
      scaledBass > Math.max(minBeatFloor, this.longBassAvg * beatMult) &&
      risingEdge;

    let beatHit = false;
    if (spectralBeat || (input.externalKickHit && nowMs - this.lastBeatMs >= 260)) {
      beatHit = true;
      const ibi = nowMs - this.lastBeatMs;
      this.lastBeatMs = nowMs;
      this.beatPulse = 1.0;

      if (ibi >= 280 && ibi <= 1400) {
        const folded = foldBpmToDjRange(60000 / ibi);
        if (folded !== null) {
          this.bpmSamples.push(folded);
          if (this.bpmSamples.length > 14) this.bpmSamples.shift();
          if (this.bpmSamples.length >= 3) {
            const targetBpm = computeClusteredMedianBpm(this.bpmSamples);
            if (this.detectedBpm === 0) {
              this.detectedBpm = targetBpm;
            } else {
              this.detectedBpm = Math.round(this.detectedBpm * 0.65 + targetBpm * 0.35);
            }
          }
        }
      }
    } else {
      this.beatPulse *= Math.exp(-12.5 * dt);
    }

    // Snare / High-transient onset detection
    const snareEnergy = scaledMid * 0.48 + scaledHigh * 0.52;
    const minSnareFloor = 0.2 - sens * 0.14;
    const snareMult = 1.68 - sens * 0.44;
    const spectralSnare =
      nowMs - this.lastSnareMs >= 160 &&
      snareEnergy >= minSnareFloor &&
      snareEnergy > Math.max(minSnareFloor, this.snareAvg * snareMult) &&
      snareEnergy > this.prevScaledSnare * 1.06;

    let snareHit = false;
    if (spectralSnare || (input.externalSnareHit && nowMs - this.lastSnareMs >= 160)) {
      snareHit = true;
      this.lastSnareMs = nowMs;
      this.snarePulse = 1.0;
    } else {
      this.snarePulse *= Math.exp(-16.0 * dt);
    }
    this.snareAvg += (snareEnergy - this.snareAvg) * (1 - Math.exp(-3.8 * dt));

    // Buildup & Heavy Drop State Machine
    const prevShortBass = this.shortBass;
    this.shortBass += (scaledBass - this.shortBass) * (1 - Math.exp(-8.0 * dt));

    const prevLongBass = this.longBassAvg;
    const tensionNow = scaledMid * 0.45 + scaledHigh * 0.55;
    this.midHighTension += (tensionNow - this.midHighTension) * (1 - Math.exp(-3.2 * dt));

    const isQuietBreakdown =
      scaledBass < 0.22 &&
      (this.longEnergyAvg > 0.14 || this.midHighTension > 0.08 || scaledBass < prevLongBass * 0.6);
    const isHighTensionBuildup =
      scaledBass < 0.28 && this.midHighTension > Math.max(0.14, scaledBass * 1.35);

    if (isQuietBreakdown || isHighTensionBuildup) {
      this.buildupSec = Math.min(5.0, this.buildupSec + dt);
      this.quietBassFloor = Math.min(this.quietBassFloor, scaledBass);
    } else if (scaledBass > 0.34) {
      // Strong bass decays buildup only gradually over ~0.35s so the first kick frame can trigger drop
      this.buildupSec = Math.max(0, this.buildupSec - dt * 2.6);
    } else {
      this.buildupSec = Math.max(0, this.buildupSec - dt * 0.9);
      if (this.buildupSec <= 0.05) {
        this.quietBassFloor = 1.0;
      }
    }

    const dropCooldownReady = nowMs - this.lastDropMs >= 6000;
    const dropThreshold = 0.46 - sens * 0.12; // ~0.34 at high sens, ~0.45 at low sens
    const spikeJump = scaledBass - Math.min(prevShortBass, this.quietBassFloor);

    let dropDetected = false;
    if (
      dropCooldownReady &&
      this.buildupSec >= 0.75 &&
      scaledBass >= dropThreshold &&
      spikeJump >= 0.22 &&
      scaledBass > Math.max(0.18, this.quietBassFloor * 2.1)
    ) {
      dropDetected = true;
      this.lastDropMs = nowMs;
      this.buildupSec = 0;
      this.quietBassFloor = 1.0;
    }

    this.longBassAvg += (scaledBass - this.longBassAvg) * (1 - Math.exp(-0.9 * dt));
    this.longEnergyAvg += (energy - this.longEnergyAvg) * (1 - Math.exp(-0.85 * dt));
    this.prevScaledBass = scaledBass;
    this.prevScaledSnare = snareEnergy;

    return {
      subBass: this.smoothBass,
      mid: this.smoothMid,
      high: this.smoothHigh,
      energy,
      beatHit,
      beatPulse: this.beatPulse,
      snareHit,
      snarePulse: this.snarePulse,
      detectedBpm: this.detectedBpm,
      buildupLevel: Math.max(0, Math.min(1, this.buildupSec / 1.4)),
      dropDetected,
    };
  }
}
