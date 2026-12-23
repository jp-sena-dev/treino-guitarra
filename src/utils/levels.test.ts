import { describe, expect, test } from "vitest";
import type { Subdivision } from "@/types/practice";
import {
  getLevelResult,
  isUnlocked,
  type LevelProgress,
} from "./levels";
import { summarizePractice } from "./practice-summary";

/** `onTime` of `played` notes in time, the rest clearly late. */
function practice({
  bpm = 60,
  subdivision = 3,
  expected = 100,
  played = expected,
  onTime = played,
}: {
  bpm?: number;
  subdivision?: Subdivision;
  expected?: number;
  played?: number;
  onTime?: number;
}) {
  const interval = 60 / bpm / subdivision;
  const noteTimes = Array.from({ length: played }, (_, i) => {
    // Skips the ones before the last, so that the length stays the same.
    const slot = i === played - 1 ? expected - 1 : i;
    return 10 + slot * interval + (i < onTime ? 0 : interval * 0.3);
  });
  return summarizePractice({
    grid: { startTime: 10, bpm, subdivision, beatsPerBar: 4 },
    noteTimes,
    endTime: 10 + expected * interval,
    mode: "live",
    tolerancePercent: 8,
    finishedAt: 0,
  });
}

describe("stars", () => {
  test.each([
    [79, 0],
    [80, 1],
    [89, 1],
    [90, 2],
    [94, 2],
    [95, 3],
    [100, 3],
  ])("%i%% in time gives %i", (onTime, stars) => {
    expect(getLevelResult({}, practice({ onTime }))?.stars).toBe(stars);
  });

  test("need at least four bars", () => {
    expect(getLevelResult({}, practice({ expected: 47 }))).toMatchObject({
      stars: 0,
      problem: "too-short",
    });
    expect(getLevelResult({}, practice({ expected: 48 }))?.stars).toBe(3);
  });

  test("need nearly every note to be played", () => {
    expect(getLevelResult({}, practice({ played: 89 }))).toMatchObject({
      stars: 0,
      problem: "skipped-notes",
    });
    expect(getLevelResult({}, practice({ played: 90 }))?.stars).toBe(3);
  });

  test("are never lost in a worse practice", () => {
    const result = getLevelResult({ "3-60": 2 }, practice({ onTime: 50 }));
    expect(result).toMatchObject({ stars: 0, bestStars: 2 });
  });
});

describe("the next level", () => {
  test("opens with three stars, once", () => {
    expect(getLevelResult({}, practice({}))?.unlockedLevel).toEqual({
      subdivision: 3,
      bpm: 70,
    });
    expect(getLevelResult({ "3-60": 3 }, practice({}))?.unlockedLevel).toBeNull();
    expect(getLevelResult({}, practice({ onTime: 94 }))?.unlockedLevel).toBeNull();
  });

  test("depends only on its own subdivision", () => {
    const progress: LevelProgress = { "3-60": 3, "2-60": 2 };
    expect(isUnlocked(progress, { subdivision: 3, bpm: 70 })).toBe(true);
    expect(isUnlocked(progress, { subdivision: 3, bpm: 80 })).toBe(false);
    expect(isUnlocked(progress, { subdivision: 2, bpm: 70 })).toBe(false);
    expect(isUnlocked(progress, { subdivision: 4, bpm: 60 })).toBe(true);
  });

  test("does not exist after the last tempo", () => {
    const result = getLevelResult({ "3-170": 3 }, practice({ bpm: 180 }));
    expect(result).toMatchObject({ stars: 3, unlockedLevel: null });
  });

  test("free practice gives nothing", () => {
    expect(getLevelResult({}, practice({ bpm: 72 }))).toBeNull();
    expect(getLevelResult({}, practice({ bpm: 90 }))).toBeNull();
  });
});
