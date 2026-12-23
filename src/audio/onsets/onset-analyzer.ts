import { Biquad } from "../dsp/biquad";
import { median } from "../dsp/median";
import { ClickDetector } from "./click-detector";
import type { Onset, OnsetDetector } from "./onset";
import {
  SpectralFluxDetector,
  type SpectralFluxOptions,
} from "./spectral-flux-detector";

const HISTORY_SECONDS = 0.6;
const LOOK_BACK_SECONDS = 0.05;
const LOOK_AHEAD_SECONDS = 0.025;
/** The note starts when the envelope passes this share of its rise. */
const ATTACK_SHARE = 0.2;
/** How many times louder than the moment before a clear attack is. */
const CLEAR_ATTACK_RATIO = 1.5;

export interface GuitarAnalyzerOptions extends SpectralFluxOptions {
  source: "guitar";
  speakerMode: boolean;
}

export type AnalyzerOptions =
  | { source: "click"; sampleRate: number }
  | GuitarAnalyzerOptions;

/** The recent samples of a range of frequencies. */
interface AttackBand {
  filters: Biquad[];
  history: Float32Array;
}

/**
 * A detector plus a second look at each onset: detectors are only as precise as
 * their frames, so this goes back to the samples to find where the attack began.
 * Times come from the sample number (audio clock), never from the browser clock.
 */
export class OnsetAnalyzer {
  private readonly sampleRate: number;
  private readonly detector: OnsetDetector;
  /** Best one first; the next is for when the attack is not clear in it. */
  private readonly attackBands: AttackBand[];
  /** Number, on the audio clock, of the next sample expected. */
  private nextFrame = 0;
  private pending: Onset[] = [];

  constructor(options: AnalyzerOptions) {
    const { sampleRate } = options;
    this.sampleRate = sampleRate;
    this.detector =
      options.source === "click"
        ? new ClickDetector(sampleRate)
        : new SpectralFluxDetector(options);
    this.attackBands = createAttackFilters(options).map((filters) => ({
      filters,
      history: new Float32Array(Math.round(sampleRate * HISTORY_SECONDS)),
    }));
  }

  /** `firstFrame` is the number of the first sample on the audio clock. */
  feed(samples: Float32Array, firstFrame: number): Onset[] {
    for (const { filters, history } of this.attackBands) {
      for (let i = 0; i < samples.length; i++) {
        let sample = samples[i];
        for (const filter of filters) sample = filter.process(sample);
        history[(firstFrame + i) % history.length] = sample;
      }
    }
    this.nextFrame = firstFrame + samples.length;
    this.pending.push(
      ...this.detector.process(samples, firstFrame / this.sampleRate),
    );

    const lookAheadFrames = LOOK_AHEAD_SECONDS * this.sampleRate;
    const readyCount = this.pending.filter(
      (onset) =>
        this.nextFrame - onset.time * this.sampleRate >= lookAheadFrames,
    ).length;
    return this.pending.splice(0, readyCount).map((onset) => this.refine(onset));
  }

  flush(): Onset[] {
    this.pending.push(...this.detector.flush());
    return this.pending.splice(0).map((onset) => this.refine(onset));
  }

  private refine(onset: Onset): Onset {
    const attacks = this.attackBands
      .map(({ history }) => this.findAttack(onset, history))
      .filter((attack) => attack !== null);
    const attack = attacks.find(({ isClear }) => isClear) ?? attacks.at(-1);
    return attack ? { ...onset, time: attack.time } : onset;
  }

  private findAttack(
    onset: Onset,
    history: Float32Array,
  ): { time: number; isClear: boolean } | null {
    const { sampleRate } = this;
    const toFrames = (seconds: number) => Math.round(seconds * sampleRate);
    const detectedFrame = toFrames(onset.time);
    const firstFrame = Math.max(
      0,
      detectedFrame - toFrames(LOOK_BACK_SECONDS),
      this.nextFrame - history.length + 1,
    );
    const lastFrame = Math.min(
      this.nextFrame - 1,
      detectedFrame + toFrames(LOOK_AHEAD_SECONDS),
    );
    if (lastFrame - firstFrame < toFrames(0.02)) return null;

    // Envelope: rises almost at once, falls slowly.
    const attack = 1 - Math.exp(-1 / (0.0003 * sampleRate));
    const release = Math.exp(-1 / (0.004 * sampleRate));
    const envelope = new Float32Array(lastFrame - firstFrame + 1);
    let level = 0;
    for (let i = 0; i < envelope.length; i++) {
      const amplitude = Math.abs(history[(firstFrame + i) % history.length]);
      level =
        amplitude > level
          ? level + (amplitude - level) * attack
          : level * release;
      envelope[i] = level;
    }

    const detectedIndex = detectedFrame - firstFrame;
    let peakIndex = Math.max(0, detectedIndex - toFrames(0.015));
    for (let i = peakIndex; i < envelope.length; i++)
      if (envelope[i] > envelope[peakIndex]) peakIndex = i;

    const quietStart = Math.max(0, detectedIndex - toFrames(0.05));
    const quietEnd = Math.max(quietStart + 1, detectedIndex - toFrames(0.03));
    const quietLevel = median(envelope.subarray(quietStart, quietEnd));
    const threshold =
      quietLevel + ATTACK_SHARE * (envelope[peakIndex] - quietLevel);

    let startIndex = peakIndex;
    while (startIndex > 0 && envelope[startIndex - 1] > threshold) startIndex--;
    // Too far from the detection: this is the tail of something else.
    if (detectedIndex - startIndex > toFrames(0.03)) return null;
    return {
      time: (firstFrame + startIndex) / sampleRate,
      isClear: envelope[peakIndex] > quietLevel * CLEAR_ATTACK_RATIO,
    };
  }
}

/** One list of filters for each band, best one first. */
function createAttackFilters(options: AnalyzerOptions): Biquad[][] {
  const { sampleRate } = options;
  const create = (type: "lowpass" | "highpass", frequency: number) =>
    new Biquad(type, frequency, 0.707, sampleRate);

  if (options.source === "click")
    return [[create("highpass", 2000), create("highpass", 2000)]];
  // The pick noise that marks the exact instant is in the highs.
  if (!options.speakerMode)
    return [[create("highpass", 2500), create("highpass", 2500)]];
  // On the speaker the click is in the way: look above it, or else below it.
  return [
    [
      create("highpass", 5500),
      create("highpass", 5500),
      create("highpass", 5500),
    ],
    [
      create("highpass", 80),
      create("lowpass", 1500),
      create("lowpass", 1500),
      create("lowpass", 1500),
    ],
  ];
}
