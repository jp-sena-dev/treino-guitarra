import { describe, expect, test } from "vitest";
import { createGuitarSignal, createRandom } from "@/test/synthetic-guitar";
import {
  countHeard,
  evaluateDetection,
  findBestDetection,
  getTuningMoment,
  measureNoiseDb,
  TUNING_SECONDS,
  type TuningRecording,
} from "./microphone-tuning";

/** Someone following the script, a little late, five soft and five strong. */
function record({
  soft,
  strong,
  noiseLevel,
}: {
  soft: number;
  strong: number;
  noiseLevel: number;
}): TuningRecording {
  const sampleRate = 48000;
  const random = createRandom(5);
  const cues: number[] = [];
  let previous: string | null = null;
  for (let time = 0; time < TUNING_SECONDS; time += 0.01) {
    const moment = getTuningMoment(time);
    if (!moment || moment.part === "silence" || moment.noteIndex === null)
      continue;
    const cue = `${moment.part}${moment.noteIndex}`;
    if (cue !== previous) cues.push(time);
    previous = cue;
  }
  const signal = createGuitarSignal({
    sampleRate,
    seconds: TUNING_SECONDS + 0.3,
    pluckTimes: cues.map((time) => time + 0.1 + random() * 0.3),
    strength: (i) => (i < 5 ? soft : strong),
    noiseLevel,
  });
  const startFrame = 48000 * 30;
  const blocks = [];
  for (let i = 0; i < signal.length; i += 1024)
    blocks.push({
      firstFrame: startFrame + i,
      samples: signal.subarray(i, i + 1024),
    });
  return { blocks, sampleRate, startTime: startFrame / sampleRate };
}

test("the script asks for silence, five soft and five strong notes", () => {
  expect(getTuningMoment(1)?.part).toBe("silence");
  expect(getTuningMoment(5)).toMatchObject({ part: "soft", noteIndex: null });
  expect(getTuningMoment(7.1)).toMatchObject({ part: "soft", noteIndex: 0 });
  expect(getTuningMoment(TUNING_SECONDS - 0.1)).toMatchObject({
    part: "strong",
    noteIndex: 4,
  });
  expect(getTuningMoment(TUNING_SECONDS)).toBeNull();
});

describe("the automatic adjustment", () => {
  test("hears every note of a clean sound", async () => {
    const recording = record({ soft: 0.05, strong: 0.4, noiseLevel: 0.0005 });
    const { evaluation } = await findBestDetection(recording);
    expect(countHeard(evaluation)).toBe(10);
    expect(evaluation.extraCount).toBe(0);
  });

  test("beats the default on a phone with an unplugged guitar", async () => {
    // The soft notes barely come out of the noise.
    const recording = record({ soft: 0.006, strong: 0.03, noiseLevel: 0.004 });
    const standard = await evaluateDetection(recording, {
      sensitivity: 7,
      noiseMarginDb: 12,
    });
    const { evaluation } = await findBestDetection(recording);
    expect(countHeard(evaluation)).toBeGreaterThanOrEqual(
      countHeard(standard) + 3,
    );
    expect(evaluation.extraCount).toBeLessThanOrEqual(1);
  });

  test("shows what was lost when the sound is hopeless", async () => {
    const recording = record({ soft: 0.0005, strong: 0.05, noiseLevel: 0.01 });
    const { evaluation } = await findBestDetection(recording);
    expect(evaluation.softNotes.filter(Boolean).length).toBeLessThan(3);
    expect(evaluation.strongNotes).toEqual([true, true, true, true, true]);
  });

  test("measures the noise of the room", () => {
    const quiet = record({ soft: 0.1, strong: 0.3, noiseLevel: 0.0005 });
    const noisy = record({ soft: 0.1, strong: 0.3, noiseLevel: 0.05 });
    // Uniform noise is about 4.8 dB below its peak.
    expect(measureNoiseDb(quiet)).toBeCloseTo(-70.8, 0);
    expect(measureNoiseDb(noisy)).toBeCloseTo(-30.8, 0);
  });
});
