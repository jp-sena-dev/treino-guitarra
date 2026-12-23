import { describe, expect, test } from "vitest";
import type { ClickSound } from "@/types/practice";
import { createGuitarSignal, createRandom } from "@/test/synthetic-guitar";
import { synthesizeClick } from "../click-sound";
import { OnsetAnalyzer, type AnalyzerOptions } from "./onset-analyzer";

const guitar = {
  source: "guitar",
  sampleRate: 48000,
  sensitivity: 7,
  noiseMarginDb: 12,
  minimumGapSeconds: 0.06,
  expectedNotes: null,
  speakerMode: false,
} as const;

function findOnsets(signal: Float32Array, options: AnalyzerOptions, first = 0) {
  const analyzer = new OnsetAnalyzer(options);
  const onsets = [];
  for (let i = 0; i < signal.length; i += 1024)
    onsets.push(...analyzer.feed(signal.subarray(i, i + 1024), first + i));
  return [...onsets, ...analyzer.flush()];
}

/** Notes every `interval`, each one up to `jitter` out of place. */
function createTimes(count: number, interval: number, jitter = 0) {
  const random = createRandom(3);
  return Array.from(
    { length: count },
    (_, i) => 1 + i * interval + (random() * 2 - 1) * jitter,
  );
}

/** Every note found, nothing else, and nearly all within `ms`. */
function expectSameTimes(
  found: { time: number }[],
  expected: number[],
  ms: number,
) {
  expect(found).toHaveLength(expected.length);
  const errors = found
    .map(({ time }, i) => Math.abs(time - expected[i]) * 1000)
    .sort((a, b) => a - b);
  expect(errors[Math.floor(errors.length * 0.9)]).toBeLessThan(ms);
  expect(errors.at(-1)).toBeLessThan(10);
}

describe("guitar notes", () => {
  test.each([44100, 48000])("are found to within 3 ms at %i Hz", (sampleRate) => {
    const pluckTimes = createTimes(40, 0.25, 0.03);
    const signal = createGuitarSignal({ sampleRate, seconds: 12, pluckTimes });
    expectSameTimes(findOnsets(signal, { ...guitar, sampleRate }), pluckTimes, 3);
  });

  test("are found in fast sixteenth notes (160 BPM)", () => {
    const interval = 60 / 160 / 4;
    const pluckTimes = createTimes(60, interval, 0.008);
    const signal = createGuitarSignal({ seconds: 8, pluckTimes });
    const onsets = findOnsets(signal, {
      ...guitar,
      minimumGapSeconds: Math.min(0.06, interval * 0.45),
    });
    expectSameTimes(onsets, pluckTimes, 3);
  });

  test("are as precise on the speaker", () => {
    const pluckTimes = createTimes(30, 0.3, 0.03);
    const signal = createGuitarSignal({ seconds: 11, pluckTimes });
    expectSameTimes(findOnsets(signal, { ...guitar, speakerMode: true }), pluckTimes, 3);
  });

  test("keep the time of the audio clock when the capture starts late", () => {
    const signal = createGuitarSignal({ seconds: 3, pluckTimes: [1, 1.5, 2] });
    const onsets = findOnsets(signal, guitar, 48000 * 100);
    expectSameTimes(onsets, [101, 101.5, 102], 3);
  });

  test("too close together count once, and the stronger one stays", () => {
    // A light brush of the string 35 ms before the real attack.
    const real = [1, 1.5, 2, 2.5, 3];
    const pluckTimes = real.flatMap((time) => [time - 0.035, time]);
    const signal = createGuitarSignal({
      seconds: 4,
      pluckTimes,
      strength: (i) => (i % 2 === 0 ? 0.01 : 0.4),
    });
    expectSameTimes(findOnsets(signal, guitar), real, 5);
  });

  test("are not invented in a quiet room", () => {
    const signal = createGuitarSignal({ seconds: 10, noiseLevel: 0.003 });
    expect(findOnsets(signal, guitar)).toEqual([]);
  });
});

describe.each<ClickSound>(["woodblock", "click", "soft"])("the %s sound", (sound) => {
  const times = Array.from({ length: 16 }, (_, i) => 1 + i * 0.5);

  test.each(["accent", "beat", "subdivision"] as const)("is not taken for a note on the speaker (%s)", (emphasis) => {
    for (const gain of [1, 0.3, 0.05]) {
      const signal = createGuitarSignal({
        seconds: 10,
        clicks: { times, samples: synthesizeClick(sound, emphasis, 48000), gain },
      });
      expect(findOnsets(signal, { ...guitar, speakerMode: true })).toEqual([]);
    }
  });

  test("leaking from the headphones is not taken for a note", () => {
    const signal = createGuitarSignal({
      seconds: 10,
      clicks: { times, samples: synthesizeClick(sound, "accent", 48000), gain: 0.02 },
    });
    expect(findOnsets(signal, guitar)).toEqual([]);
  });

  test("does not disturb the notes played with it on the speaker", () => {
    const pluckTimes = times.map((time, i) => time + (i % 2 ? 0.02 : -0.02));
    const signal = createGuitarSignal({
      seconds: 10,
      pluckTimes,
      clicks: { times, samples: synthesizeClick(sound, "beat", 48000), gain: 0.3 },
    });
    expectSameTimes(findOnsets(signal, { ...guitar, speakerMode: true }), pluckTimes, 3);
  });
});

test("the calibration click is heard to within 1.5 ms", () => {
  const times = Array.from({ length: 14 }, (_, i) => 0.5 + i * 0.5 + 0.0373);
  for (const gain of [0.5, 0.05]) {
    const signal = createGuitarSignal({
      seconds: 8,
      clicks: { times, samples: synthesizeClick("click", "accent", 48000), gain },
    });
    const onsets = findOnsets(signal, { source: "click", sampleRate: 48000 });
    expectSameTimes(onsets, times, 1.5);
  }
});

describe("with the metronome telling where to expect the notes", () => {
  // Triplets at 80 BPM after a count-in of 2 s.
  const interval = 0.25;
  const count = 60;
  const expectedNotes = { firstTime: 2, interval };
  const beats = Array.from({ length: 28 }, (_, i) => i * 0.75 + 0.05);
  const countHits = (options: AnalyzerOptions, signal: Float32Array) => {
    const times = findOnsets(signal, options).map(({ time }) => time);
    return Array.from({ length: count }, (_, i) => 2 + i * interval).filter(
      (expected) => times.some((time) => Math.abs(time - expected) < 0.06),
    ).length;
  };

  test("weak notes on a phone are heard far more often", () => {
    const random = createRandom(4);
    const pluckTimes = Array.from(
      { length: count },
      (_, i) => 2 + i * interval + (random() * 2 - 1) * 0.02,
    );
    const signal = createGuitarSignal({
      seconds: 18,
      pluckTimes,
      strength: (i) => (i % 3 ? 0.006 : 0.008),
      noiseLevel: 0.004,
    });
    const before = countHits(guitar, signal) / count;
    const after = countHits({ ...guitar, expectedNotes }, signal) / count;
    expect(before).toBeLessThan(0.6);
    expect(after).toBeGreaterThan(0.8);
  });

  test.each([0, 0.3])("silence is seldom taken for notes in time (click at %d)", (gain) => {
    const signal = createGuitarSignal({
      seconds: 18,
      noiseLevel: 0.004,
      clicks: { times: beats, samples: synthesizeClick("woodblock", "beat", 48000), gain },
    });
    const hits = countHits({ ...guitar, speakerMode: true, expectedNotes }, signal);
    expect(hits / count).toBeLessThan(0.3);
  });

  test.each(["woodblock", "click", "soft"] as const)("a click on every note of the speaker does not pull the notes to it (%s)", (sound) => {
    const gridTimes = Array.from({ length: 80 }, (_, i) => i * interval + 0.05);
    // Late by 25 ms, out of what is in time: it has to be heard like that.
    const pluckTimes = gridTimes.slice(8, 68).map((time) => time + 0.025);
    const signal = createGuitarSignal({
      seconds: 18,
      pluckTimes,
      strength: () => 0.2,
      noiseLevel: 0.001,
      clicks: { times: gridTimes, samples: synthesizeClick(sound, "beat", 48000), gain: 0.3 },
    });
    const times = findOnsets(signal, {
      ...guitar,
      speakerMode: true,
      expectedNotes: { firstTime: gridTimes[8], interval },
    }).map(({ time }) => time);
    const errors = pluckTimes.map((pluck) =>
      Math.min(...times.map((time) => Math.abs(time - pluck) * 1000)),
    );
    expect(errors.filter((error) => error < 5).length).toBeGreaterThan(56);
    expect(times.length).toBeLessThan(pluckTimes.length + 4);
  });
});
