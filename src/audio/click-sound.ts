import type { ClickSound } from "@/types/practice";
import { Biquad } from "./dsp/biquad";

const DURATION_SECONDS = 0.12;
/**
 * On the speaker the microphone hears the metronome too. The note detector knows
 * it by its power being between 2 and 4 kHz, so every sound has to stay there.
 */
const LOWEST_HZ = 1900;
const HIGHEST_HZ = 4000;
/** First beat of the bar, the other beats and the notes between them. */
export type ClickEmphasis = "accent" | "beat" | "subdivision";

const EMPHASES: Record<ClickEmphasis, { pitch: number; gain: number }> = {
  // About a major third higher.
  accent: { pitch: 1.24, gain: 1.2 },
  beat: { pitch: 1, gain: 1 },
  subdivision: { pitch: 1, gain: 0.4 },
};

interface SoundRecipe {
  /** Each one is a tone that starts together and fades on its own. */
  partials: { hz: number; gain: number; decaySeconds: number }[];
  /** The short "tac" at the start. */
  noise: { gain: number; decaySeconds: number };
  attackSeconds: number;
  peak: number;
}

const RECIPES: Record<ClickSound, SoundRecipe> = {
  woodblock: {
    partials: [
      { hz: 2080, gain: 1, decaySeconds: 0.013 },
      { hz: 2950, gain: 0.55, decaySeconds: 0.007 },
    ],
    noise: { gain: 0.35, decaySeconds: 0.0015 },
    attackSeconds: 0.0004,
    peak: 0.6,
  },
  click: {
    partials: [{ hz: 2650, gain: 0.7, decaySeconds: 0.0035 }],
    noise: { gain: 0.5, decaySeconds: 0.0025 },
    attackSeconds: 0.0003,
    peak: 0.7,
  },
  soft: {
    partials: [{ hz: 2150, gain: 1, decaySeconds: 0.022 }],
    noise: { gain: 0, decaySeconds: 0.001 },
    attackSeconds: 0.003,
    peak: 0.45,
  },
};

export function synthesizeClick(
  sound: ClickSound,
  emphasis: ClickEmphasis,
  sampleRate: number,
): Float32Array<ArrayBuffer> {
  const { partials, noise, attackSeconds, peak } = RECIPES[sound];
  const { pitch, gain: emphasisGain } = EMPHASES[emphasis];
  const filters = [
    new Biquad("highpass", LOWEST_HZ, 0.707, sampleRate),
    new Biquad("highpass", LOWEST_HZ, 0.707, sampleRate),
    new Biquad("lowpass", HIGHEST_HZ, 0.707, sampleRate),
    new Biquad("lowpass", HIGHEST_HZ, 0.707, sampleRate),
  ];
  const samples = new Float32Array(Math.round(sampleRate * DURATION_SECONDS));
  let noiseSeed = 1;
  let loudest = 0;
  for (let i = 0; i < samples.length; i++) {
    const time = i / sampleRate;
    let sample = 0;
    for (const { hz, gain, decaySeconds } of partials)
      sample +=
        gain *
        Math.sin(2 * Math.PI * hz * pitch * time) *
        Math.exp(-time / decaySeconds);
    // The same noise every time, so that every click is identical.
    noiseSeed = (noiseSeed * 48271) % 2147483647;
    sample +=
      noise.gain *
      ((noiseSeed / 2147483647) * 2 - 1) *
      Math.exp(-time / noise.decaySeconds);
    sample *= Math.min(1, time / attackSeconds);
    for (const filter of filters) sample = filter.process(sample);
    samples[i] = sample;
    loudest = Math.max(loudest, Math.abs(sample));
  }
  const gain = (peak * emphasisGain) / loudest;
  return samples.map((sample) => sample * gain);
}

const buffers = new Map<string, AudioBuffer>();

function getClickBuffer(
  sound: ClickSound,
  emphasis: ClickEmphasis,
  sampleRate: number,
): AudioBuffer {
  const key = `${sound}:${emphasis}:${sampleRate}`;
  let buffer = buffers.get(key);
  if (!buffer) {
    const samples = synthesizeClick(sound, emphasis, sampleRate);
    buffer = new AudioBuffer({ length: samples.length, sampleRate });
    buffer.copyToChannel(samples, 0);
    buffers.set(key, buffer);
  }
  return buffer;
}

/** Schedules a click at an exact time of the audio clock. */
export function scheduleClick(
  context: BaseAudioContext,
  destination: AudioNode,
  time: number,
  { sound, emphasis }: { sound: ClickSound; emphasis: ClickEmphasis },
) {
  const source = context.createBufferSource();
  source.buffer = getClickBuffer(sound, emphasis, context.sampleRate);
  source.connect(destination);
  source.start(time);
}
