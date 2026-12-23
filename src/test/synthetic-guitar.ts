import { Biquad } from "@/audio/dsp/biquad";

/** Same numbers every run, so a failing test fails again. */
export function createRandom(seed: number) {
  let state = seed;
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
}

/**
 * Plucked strings (Karplus-Strong) with pick noise, over a quiet room noise.
 * `clicks` mixes in another sound, such as the metronome leaking in.
 */
export function createGuitarSignal({
  sampleRate = 48000,
  seconds,
  pluckTimes = [],
  strength = () => 0.3,
  noiseLevel = 0.0005,
  clicks,
}: {
  sampleRate?: number;
  seconds: number;
  pluckTimes?: number[];
  strength?: (index: number) => number;
  noiseLevel?: number;
  clicks?: { times: number[]; samples: Float32Array; gain: number };
}): Float32Array {
  const random = createRandom(7);
  const signal = Float32Array.from(
    { length: Math.round(seconds * sampleRate) },
    () => (random() * 2 - 1) * noiseLevel,
  );
  const frequencies = [110, 146.8, 196, 130.8, 164.8];

  pluckTimes.forEach((time, index) => {
    const start = Math.round(time * sampleRate);
    const period = Math.round(
      sampleRate / frequencies[index % frequencies.length],
    );
    const string = Float32Array.from(
      { length: period },
      () => random() * 2 - 1,
    );
    const nextStart = Math.round(
      (pluckTimes[index + 1] ?? time + 1) * sampleRate,
    );
    const brightness = new Biquad("lowpass", 6000, 0.707, sampleRate);
    for (let i = 0; start + i < signal.length; i++) {
      const position = i % period;
      const value = string[position];
      string[position] =
        0.498 * (value + string[(position + 1) % period]);
      // The next note mutes this one.
      const mute = Math.min(1, Math.exp(-(start + i - nextStart) / 200));
      if (mute < 0.001) break;
      signal[start + i] += brightness.process(value) * strength(index) * mute;
    }
  });

  for (const time of clicks?.times ?? []) {
    const start = Math.round(time * sampleRate);
    clicks!.samples.forEach((sample, i) => {
      if (start + i < signal.length) signal[start + i] += sample * clicks!.gain;
    });
  }
  return signal;
}
