import type { FluxFrame } from "./flux-meter";
import type { Onset } from "./onset";

const THRESHOLD_FRAMES = 200;
const FRAMES_BEFORE_PEAK = 4;
const FRAMES_AFTER_PEAK = 2;
/**
 * Nearly all the power of a click is in its own band. A note, even one played
 * together with a click, has at least this much outside of it.
 */
const MINIMUM_NOTE_TO_CLICK_DB = -11;

/**
 * Close to where a note is expected, a much weaker attack is enough. It still
 * has to beat the noise heard in the count-in, when nobody plays: otherwise the
 * noise itself would pass for notes in time.
 */
const EXPECTED_THRESHOLD_RATIO = 0.2;
/** More than this misses weak notes; less lets the noise in. */
const COUNT_IN_NOISE_RATIO = 0.7;
const EXPECTED_WINDOW_SECONDS = 0.025;
/** At fast tempos the window shrinks, or it would cover everything. */
const EXPECTED_WINDOW_SHARE = 0.2;

/** The first moments, while the background noise is still being learned. */
const SETTLE_FRAMES = 60;

/** When the notes should be heard, in seconds on the audio clock. */
export interface ExpectedNotes {
  firstTime: number;
  interval: number;
}

export interface PeakPickerOptions {
  /** 1 to 10. */
  sensitivity: number;
  /** Two onsets closer than this are one note: the stronger one stays. */
  minimumGapSeconds: number;
  /** Null when there is no metronome to follow, or the latency is unknown. */
  expectedNotes: ExpectedNotes | null;
}

/**
 * Finds the attacks: peaks of flux above the recent median. Of the peaks closer
 * than the minimum gap, only the strongest one stays.
 */
export class PeakPicker {
  /** How far above the median a peak has to be. */
  private readonly threshold: number;
  private readonly minimumGapSeconds: number;

  private readonly recentFlux = new Float32Array(THRESHOLD_FRAMES);
  private recentFluxIndex = 0;
  private medianFlux = 0;
  /** Loudest noise of the count-in. */
  private noiseFlux = 0;
  private frameCount = 0;

  private frames: FluxFrame[] = [];
  /** Strongest peak so far, kept until the minimum gap passes. */
  private candidate: Onset | null = null;
  private lastOnsetTime = -Infinity;

  constructor(private readonly options: PeakPickerOptions) {
    this.threshold = 8 * (12 - options.sensitivity);
    this.minimumGapSeconds = options.minimumGapSeconds;
  }

  process(frame: FluxFrame): Onset | null {
    this.measureNoise(frame);
    this.recentFlux[this.recentFluxIndex] = frame.flux;
    this.recentFluxIndex = (this.recentFluxIndex + 1) % THRESHOLD_FRAMES;
    if (this.recentFluxIndex % 4 === 0)
      this.medianFlux = this.recentFlux.slice().sort()[THRESHOLD_FRAMES >> 1];

    this.frames.push(frame);
    if (this.frames.length > FRAMES_BEFORE_PEAK + 1 + FRAMES_AFTER_PEAK)
      this.frames.shift();
    if (this.frames.length <= 1 + FRAMES_AFTER_PEAK) return null;
    return this.pickPeak(this.frames[this.frames.length - 1 - FRAMES_AFTER_PEAK]);
  }

  flush(): Onset | null {
    const { candidate } = this;
    this.candidate = null;
    return candidate;
  }

  private pickPeak(frame: FluxFrame): Onset | null {
    let confirmed: Onset | null = null;
    if (
      this.candidate &&
      frame.time - this.candidate.time >= this.minimumGapSeconds
    ) {
      confirmed = this.candidate;
      this.lastOnsetTime = confirmed.time;
      this.candidate = null;
    }

    const isPeak =
      frame.flux >= this.medianFlux + this.getThreshold(frame.time) &&
      this.frames.every((other) => other.flux <= frame.flux);
    if (
      isPeak &&
      frame.time - this.lastOnsetTime >= this.minimumGapSeconds &&
      !this.isClick()
    ) {
      if (!this.candidate || frame.flux > this.candidate.strength)
        this.candidate = { time: frame.time, strength: frame.flux };
    }
    return confirmed;
  }

  private measureNoise(frame: FluxFrame) {
    const { expectedNotes } = this.options;
    if (!expectedNotes || ++this.frameCount < SETTLE_FRAMES) return;
    const { firstTime, interval } = expectedNotes;
    if (frame.time > firstTime - interval / 2) return;
    if (isMostlyClick(frame.notePower, frame.clickPower)) return;
    this.noiseFlux = Math.max(this.noiseFlux, frame.flux);
  }

  private getThreshold(time: number): number {
    const { expectedNotes } = this.options;
    if (!expectedNotes) return this.threshold;
    const { firstTime, interval } = expectedNotes;
    const position = (time - firstTime) / interval;
    const distance = Math.abs(position - Math.round(position)) * interval;
    const window = Math.min(
      EXPECTED_WINDOW_SECONDS,
      interval * EXPECTED_WINDOW_SHARE,
    );
    if (position < -0.5 || distance > window) return this.threshold;
    return Math.min(
      this.threshold,
      Math.max(
        this.threshold * EXPECTED_THRESHOLD_RATIO,
        this.noiseFlux * COUNT_IN_NOISE_RATIO,
      ),
    );
  }

  /** Compares how much the power rose inside and outside the click's band. */
  private isClick(): boolean {
    const getRise = (powers: number[]) =>
      Math.max(...powers) - Math.min(...powers);
    const clickRise = getRise(this.frames.map((frame) => frame.clickPower));
    const noteRise = getRise(this.frames.map((frame) => frame.notePower));
    return isMostlyClick(noteRise, clickRise);
  }
}

const isMostlyClick = (notePower: number, clickPower: number) =>
  notePower < clickPower * 10 ** (MINIMUM_NOTE_TO_CLICK_DB / 10);
