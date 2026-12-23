export type BiquadType = "lowpass" | "highpass" | "bandpass";

/** Second-order filter that runs one sample at a time. */
export class Biquad {
  private readonly b0: number;
  private readonly b1: number;
  private readonly b2: number;
  private readonly a1: number;
  private readonly a2: number;
  private z1 = 0;
  private z2 = 0;

  constructor(
    type: BiquadType,
    frequency: number,
    quality: number,
    sampleRate: number,
  ) {
    const angle = (2 * Math.PI * frequency) / sampleRate;
    const cos = Math.cos(angle);
    const alpha = Math.sin(angle) / (2 * quality);
    const a0 = 1 + alpha;
    const [b0, b1, b2] = {
      lowpass: [(1 - cos) / 2, 1 - cos, (1 - cos) / 2],
      highpass: [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2],
      bandpass: [alpha, 0, -alpha],
    }[type];
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = (-2 * cos) / a0;
    this.a2 = (1 - alpha) / a0;
  }

  process(input: number): number {
    const output = this.b0 * input + this.z1;
    this.z1 = this.b1 * input - this.a1 * output + this.z2;
    this.z2 = this.b2 * input - this.a2 * output;
    return output;
  }
}
