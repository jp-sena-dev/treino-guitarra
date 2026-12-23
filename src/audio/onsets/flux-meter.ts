import { Fft } from "../dsp/fft";

const WINDOW_SECONDS = 0.021;
const LOWEST_HZ = 80;
const HIGHEST_HZ = 9000;
/** The metronome click lives here, so the guitar is judged without it. */
const CLICK_BAND_HZ = [2000, 4000] as const;

const FRAMES_PER_NOISE_BLOCK = 20;
const NOISE_BLOCKS = 20;

export interface FluxFrame {
  /** Center of the window. */
  time: number;
  /** How many dB the bins rose since the previous frame, added up. */
  flux: number;
  /** Power inside and outside the band of the metronome click. */
  clickPower: number;
  notePower: number;
}

/**
 * Turns audio into spectral flux. Every ~5 ms it takes the spectrum of a ~21 ms
 * window and adds up how much each frequency rose. The background noise is
 * measured all the time, so what counts follows the room.
 */
export class FluxMeter {
  private readonly sampleRate: number;
  private readonly noiseMarginDb: number;

  private readonly fft: Fft;
  private readonly hopSize: number;
  private readonly window: Float32Array;
  private readonly samples: Float32Array;
  private sampleCount = 0;
  private readonly real: Float32Array;
  private readonly imaginary: Float32Array;

  /** Bins that take part in the flux. */
  private readonly bins: number[] = [];
  private readonly clickBins: number[] = [];
  private previousDb: Float32Array;
  private currentDb: Float32Array;

  private readonly noiseFloorDb: Float32Array;
  private readonly noiseBlockSum: Float32Array;
  private noiseBlocks: Float32Array[] = [];
  private framesInNoiseBlock = 0;

  /**
   * `noiseMarginDb` is how far above the background noise a frequency has to be
   * to count.
   */
  constructor(sampleRate: number, noiseMarginDb: number) {
    this.sampleRate = sampleRate;
    this.noiseMarginDb = noiseMarginDb;

    const size = 2 ** Math.round(Math.log2(sampleRate * WINDOW_SECONDS));
    this.fft = new Fft(size);
    this.hopSize = size / 4;
    this.samples = new Float32Array(size);
    this.real = new Float32Array(size);
    this.imaginary = new Float32Array(size);
    this.window = Float32Array.from(
      { length: size },
      (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size),
    );

    const binCount = size / 2;
    this.previousDb = new Float32Array(binCount).fill(-200);
    this.currentDb = new Float32Array(binCount);
    this.noiseFloorDb = new Float32Array(binCount).fill(-200);
    this.noiseBlockSum = new Float32Array(binCount);

    const binHz = sampleRate / size;
    for (let bin = 1; bin < binCount - 1; bin++) {
      const hz = bin * binHz;
      const isClick =
        hz > CLICK_BAND_HZ[0] - binHz && hz < CLICK_BAND_HZ[1] + binHz;
      if (isClick) this.clickBins.push(bin);
      else if (hz >= LOWEST_HZ && hz <= HIGHEST_HZ) this.bins.push(bin);
    }
  }

  process(samples: Float32Array, startTime: number): FluxFrame[] {
    const frames: FluxFrame[] = [];
    const size = this.fft.size;
    for (let i = 0; i < samples.length; i++) {
      this.samples[this.sampleCount++] = samples[i];
      if (this.sampleCount < size) continue;
      const endTime = startTime + (i + 1) / this.sampleRate;
      frames.push({
        time: endTime - size / 2 / this.sampleRate,
        flux: this.measureFlux(),
        clickPower: this.sumPower(this.clickBins),
        notePower: this.sumPower(this.bins),
      });
      this.samples.copyWithin(0, this.hopSize);
      this.sampleCount = size - this.hopSize;
    }
    return frames;
  }

  private measureFlux(): number {
    const { real, imaginary, samples, window, previousDb, currentDb } = this;
    for (let i = 0; i < samples.length; i++) real[i] = samples[i] * window[i];
    imaginary.fill(0);
    this.fft.transform(real, imaginary);

    for (let bin = 0; bin < currentDb.length; bin++) {
      const power = real[bin] ** 2 + imaginary[bin] ** 2;
      currentDb[bin] = 10 * Math.log10(power + 1e-20);
      this.noiseBlockSum[bin] += currentDb[bin];
    }

    let flux = 0;
    // Until the background noise is known, everything would look like a note.
    if (this.noiseBlocks.length > 0) {
      for (const bin of this.bins) {
        // Comparing with the neighbors too keeps vibrato and bends quiet.
        const before = Math.max(
          previousDb[bin - 1],
          previousDb[bin],
          previousDb[bin + 1],
        );
        const rise = currentDb[bin] - before;
        const isAboveNoise =
          currentDb[bin] > this.noiseFloorDb[bin] + this.noiseMarginDb;
        if (rise > 0 && isAboveNoise) flux += rise;
      }
    }

    if (++this.framesInNoiseBlock >= FRAMES_PER_NOISE_BLOCK)
      this.updateNoiseFloor();
    this.previousDb = currentDb;
    this.currentDb = previousDb;
    return flux;
  }

  private sumPower(bins: number[]): number {
    let power = 0;
    for (const bin of bins)
      power += this.real[bin] ** 2 + this.imaginary[bin] ** 2;
    return power;
  }

  /** Second quietest ~100 ms of the last ~2 s, bin by bin. */
  private updateNoiseFloor() {
    this.noiseBlocks.push(
      this.noiseBlockSum.map((sum) => sum / this.framesInNoiseBlock),
    );
    if (this.noiseBlocks.length > NOISE_BLOCKS) this.noiseBlocks.shift();
    this.noiseBlockSum.fill(0);
    this.framesInNoiseBlock = 0;

    const useSecond = this.noiseBlocks.length > 3;
    for (let bin = 0; bin < this.noiseFloorDb.length; bin++) {
      let lowest = Infinity;
      let secondLowest = Infinity;
      for (const block of this.noiseBlocks) {
        const level = block[bin];
        if (level < lowest) {
          secondLowest = lowest;
          lowest = level;
        } else if (level < secondLowest) secondLowest = level;
      }
      this.noiseFloorDb[bin] = useSecond ? secondLowest : lowest;
    }
  }
}
