import { FluxMeter } from "./flux-meter";
import type { Onset, OnsetDetector } from "./onset";
import { PeakPicker, type PeakPickerOptions } from "./peak-picker";

export interface SpectralFluxOptions extends PeakPickerOptions {
  sampleRate: number;
  noiseMarginDb: number;
}

/** Finds the attacks of the guitar. */
export class SpectralFluxDetector implements OnsetDetector {
  private readonly fluxMeter: FluxMeter;
  private readonly peakPicker: PeakPicker;

  constructor(options: SpectralFluxOptions) {
    this.fluxMeter = new FluxMeter(options.sampleRate, options.noiseMarginDb);
    this.peakPicker = new PeakPicker(options);
  }

  process(samples: Float32Array, startTime: number): Onset[] {
    return this.fluxMeter
      .process(samples, startTime)
      .map((frame) => this.peakPicker.process(frame))
      .filter((onset) => onset !== null);
  }

  flush(): Onset[] {
    const onset = this.peakPicker.flush();
    return onset ? [onset] : [];
  }
}
