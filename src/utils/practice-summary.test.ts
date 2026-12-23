import { describe, expect, test } from "vitest";
import type { PracticeGrid, Subdivision } from "@/types/practice";
import { getTips, getVerdict } from "./practice-feedback";
import {
  getMatchWindowMs,
  getToleranceMs,
  getUsualToleranceMs,
  getViewTolerance,
} from "./practice-grid";
import { summarizePractice } from "./practice-summary";

const grid: PracticeGrid = {
  startTime: 10,
  bpm: 60,
  subdivision: 2,
  beatsPerBar: 4,
};
const interval = 0.5;

/** `deviation` in ms for each note; null skips it. */
function practice(
  count: number,
  deviation: (i: number) => number | null,
  extraTimes: number[] = [],
  tolerancePercent = 8,
) {
  const times = Array.from({ length: count }, (_, i) => {
    const deviationMs = deviation(i);
    return deviationMs === null
      ? null
      : 10 + i * interval + deviationMs / 1000;
  }).filter((time) => time !== null);
  return summarizePractice({
    grid,
    noteTimes: [...times, ...extraTimes].sort((a, b) => a - b),
    endTime: 10 + count * interval - 0.1,
    mode: "live",
    tolerancePercent,
    finishedAt: 0,
  });
}

test.each<[number, Subdivision, number, number]>([
  [80, 3, 20, 26],
  [80, 4, 15, 20],
  [100, 2, 24, 31],
  [200, 4, 10, 13],
  [60, 2, 40, 50],
])("at %i BPM with %i notes per beat, %i ms are fine, and %i on the beat", (bpm, subdivision, ms, beatMs) => {
  const tempo = { bpm, subdivision, tolerancePercent: 8 };
  expect(getToleranceMs(tempo, 1)).toBe(ms);
  expect(getToleranceMs(tempo, 0)).toBe(beatMs);
  expect(getToleranceMs(tempo, subdivision * 7)).toBe(beatMs);
});

test.each<[number, Subdivision, number, number]>([
  [80, 3, 38, 49],
  [80, 2, 56, 73],
  [60, 1, 80, 80],
  [120, 3, 30, 39],
  [160, 3, 26, 34],
  [160, 4, 23, 30],
  [180, 4, 21, 27],
  [260, 4, 14, 19],
])("the game forgives more, but less as it gets faster (%i BPM, %i per beat)", (bpm, subdivision, ms, beatMs) => {
  const settings = { bpm, subdivision, chartsTolerancePercent: 8 };
  const tolerancePercent = getViewTolerance("game", settings);
  const tempo = { bpm, subdivision, tolerancePercent };
  expect(getUsualToleranceMs(tempo)).toBe(ms);
  expect(getToleranceMs(tempo, 0)).toBe(beatMs);
  // There is always room left for a note to be early or late.
  expect(beatMs).toBeLessThan(getMatchWindowMs(tempo));
});

test("a faster tempo never has a larger tolerance, and the charts are never easier", () => {
  for (const subdivision of [1, 2, 3, 4] as const) {
    let previousMs = Infinity;
    for (let bpm = 30; bpm <= 260; bpm++) {
      const settings = { bpm, subdivision, chartsTolerancePercent: 15 };
      const [gameMs, chartsMs] = (["game", "charts"] as const).map((view) =>
        getUsualToleranceMs({
          bpm,
          subdivision,
          tolerancePercent: getViewTolerance(view, settings),
        }),
      );
      expect(gameMs).toBeLessThanOrEqual(previousMs);
      expect(chartsMs).toBeLessThanOrEqual(gameMs);
      previousMs = gameMs;
    }
  }
});

describe("the summary", () => {
  test("scores the notes inside the tolerance", () => {
    const summary = practice(20, (i) => (i < 15 ? 10 : 60));
    expect(summary).toMatchObject({
      scorePercent: 75,
      expectedCount: 20,
      missedCount: 0,
      extraCount: 0,
      toleranceMs: 40,
    });
  });

  test("is more tolerant with the note on the beat", () => {
    // 45 ms late: fine on the beat (50 ms), not between beats (40 ms).
    const { scorePercent, bars } = practice(16, () => 45);
    expect(scorePercent).toBe(50);
    expect(bars[0]).toEqual({ expectedCount: 8, onTimeCount: 4 });
  });

  test("after the game the score is kinder, but the advice is the same", () => {
    const play = (tolerancePercent: number) =>
      practice(20, () => -45, [], tolerancePercent);
    expect(play(8).scorePercent).toBe(50);
    expect(play(15).scorePercent).toBe(100);
    expect(getVerdict(play(15)).tendency).toBe(
      getVerdict(play(8)).tendency,
    );
  });

  test("tells rushing from dragging", () => {
    expect(getVerdict(practice(20, () => -30)).tendency).toContain("correu");
    expect(getVerdict(practice(20, () => 30)).tendency).toContain("arrastou");
    expect(getVerdict(practice(20, () => 2)).tendency).toContain("Não correu");
  });

  test("measures regularity apart from the tendency", () => {
    expect(practice(20, () => -30).variationMs).toBeCloseTo(0);
    expect(practice(20, (i) => (i % 2 ? 20 : -20)).variationMs).toBeCloseTo(20.5, 1);
  });

  test("averages each position in the beat", () => {
    const { positions } = practice(20, (i) => (i % 2 ? 24 : -4));
    expect(positions.map(({ meanMs }) => Math.round(meanMs))).toEqual([-4, 24]);
  });

  test("counts missed and extra notes", () => {
    const summary = practice(16, (i) => (i === 3 ? null : 0), [12.25, 12.03]);
    expect(summary).toMatchObject({ missedCount: 1, extraCount: 2 });
    expect(summary.notes).toHaveLength(15);
  });

  test("a last incomplete bar is measured by its own notes", () => {
    const { bars } = practice(10, () => 0);
    expect(bars).toEqual([
      { expectedCount: 8, onTimeCount: 8 },
      { expectedCount: 2, onTimeCount: 2 },
    ]);
  });

  test("does not count as missed what comes after the last note", () => {
    const summary = practice(40, (i) => (i < 20 ? 0 : null));
    expect(summary).toMatchObject({ expectedCount: 20, missedCount: 0 });
  });

  test("survives a practice with no notes", () => {
    const summary = summarizePractice({
      grid,
      noteTimes: [],
      endTime: 8,
      mode: "live",
      tolerancePercent: 8,
      finishedAt: 0,
    });
    expect(summary).toMatchObject({ expectedCount: 0, scorePercent: 0, bars: [] });
    expect(getVerdict(summary).title).toBe("Poucas notas para avaliar");
  });
});

describe("the tips", () => {
  const joinTips = (summary: ReturnType<typeof practice>) =>
    getTips(summary).join(" ");

  test("say when to speed up, stay or slow down", () => {
    expect(joinTips(practice(20, () => 0))).toContain("subir para 65 BPM");
    expect(joinTips(practice(20, (i) => (i < 13 ? 0 : 60)))).toContain("Fique em 60 BPM");
    expect(joinTips(practice(20, () => 70))).toContain("Desça para 50 BPM");
  });

  test("point to the note of the beat that is off", () => {
    expect(joinTips(practice(20, (i) => (i % 2 ? 50 : 0)))).toContain("A 2ª nota da batida");
  });

  test("notice the tempo drifting", () => {
    expect(joinTips(practice(40, (i) => -i * 1.5))).toContain("você foi adiantando");
  });

  test("suspect the microphone when many notes are missing", () => {
    expect(joinTips(practice(20, (i) => (i % 3 ? 0 : null)))).toContain("não ouviu");
  });
});
