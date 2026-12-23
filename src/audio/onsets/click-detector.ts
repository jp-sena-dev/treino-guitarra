import { Biquad } from "../dsp/biquad";
import { median } from "../dsp/median";
import type { Onset, OnsetDetector } from "./onset";

const CLICK_HZ = 2900;
const STEP_SECONDS = 0.001;
/** The energy rise is measured across this many steps. */
const RISE_STEPS = 8;
const THRESHOLD_DB = 19.5;
const NOISE_GATE_DB = 6;
const MINIMUM_GAP_SECONDS = 0.06;
const MAXIMUM_PEAK_SECONDS = 0.02;
const STEPS_PER_NOISE_BLOCK = 50;
const NOISE_BLOCKS = 40;

/** Finds the metronome's own click in the microphone, to measure the latency. */
export class ClickDetector implements OnsetDetector {
  private readonly sampleRate: number;
  private readonly filter: Biquad;
  private readonly smoothing: number;
  private readonly samplesPerStep: number;
  private energy = 0;
  private sampleCount = 0;

  private levels: number[] = new Array(RISE_STEPS).fill(-120);
  private noiseBlocks: number[] = [];
  private noiseBlockLowest = Infinity;
  private stepsInNoiseBlock = 0;
  /** Infinite until it is known, so that nothing counts before that. */
  private noiseFloorDb = Infinity;

  private recentRises = new Float32Array(400);
  private recentRisesIndex = 0;
  private medianRise = 0;
  private trail: { time: number; rise: number }[] = [];

  private peak: { time: number; rise: number; startTime: number } | null = null;
  private lastOnsetTime = -Infinity;

  constructor(sampleRate: number) {
    this.sampleRate = sampleRate;
    this.filter = new Biquad("bandpass", CLICK_HZ, 2, sampleRate);
    this.smoothing = 1 - Math.exp(-1 / (0.003 * sampleRate));
    this.samplesPerStep = Math.max(1, Math.round(sampleRate * STEP_SECONDS));
  }

  process(samples: Float32Array, startTime: number): Onset[] {
    const onsets: Onset[] = [];
    for (let i = 0; i < samples.length; i++) {
      const filtered = this.filter.process(samples[i]);
      this.energy += (filtered * filtered - this.energy) * this.smoothing;
      if (++this.sampleCount < this.samplesPerStep) continue;
      this.sampleCount = 0;
      const onset = this.processStep(startTime + (i + 1) / this.sampleRate);
      if (onset) onsets.push(onset);
    }
    return onsets;
  }

  flush(): Onset[] {
    return [];
  }

  private processStep(time: number): Onset | null {
    const level = 10 * Math.log10(this.energy + 1e-14);
    this.updateNoiseFloor(level);
    const rawRise = level - this.levels[0];
    this.levels.push(level);
    this.levels.shift();
    const rise =
      rawRise > 0 && level > this.noiseFloorDb + NOISE_GATE_DB ? rawRise : 0;

    this.recentRises[this.recentRisesIndex] = rise;
    this.recentRisesIndex =
      (this.recentRisesIndex + 1) % this.recentRises.length;
    if (this.recentRisesIndex % 8 === 0)
      this.medianRise = median(this.recentRises);

    this.trail.push({ time, rise });
    if (this.trail.length > 40) this.trail.shift();

    if (!this.peak) {
      const isLoudEnough = rise > this.medianRise + THRESHOLD_DB;
      if (isLoudEnough && time - this.lastOnsetTime >= MINIMUM_GAP_SECONDS)
        this.peak = { time, rise, startTime: time };
      return null;
    }
    if (rise > this.peak.rise) {
      this.peak = { ...this.peak, time, rise };
      return null;
    }
    const isOver =
      rise < this.peak.rise * 0.7 ||
      time - this.peak.startTime > MAXIMUM_PEAK_SECONDS;
    if (!isOver) return null;

    // The click starts where the rise first reached half of its peak.
    const { peak } = this;
    this.peak = null;
    const start = this.trail.find(
      (step) =>
        step.time >= peak.time - 0.025 && step.rise >= peak.rise * 0.5,
    );
    this.lastOnsetTime = start?.time ?? peak.time;
    return { time: this.lastOnsetTime, strength: peak.rise };
  }

  private updateNoiseFloor(level: number) {
    this.noiseBlockLowest = Math.min(this.noiseBlockLowest, level);
    if (++this.stepsInNoiseBlock < STEPS_PER_NOISE_BLOCK) return;
    this.noiseBlocks.push(this.noiseBlockLowest);
    if (this.noiseBlocks.length > NOISE_BLOCKS) this.noiseBlocks.shift();
    this.noiseFloorDb = Math.min(...this.noiseBlocks);
    this.noiseBlockLowest = Infinity;
    this.stepsInNoiseBlock = 0;
  }
}
