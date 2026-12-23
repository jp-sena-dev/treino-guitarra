import type { Subdivision } from "@/types/practice";
import type { PracticeSummary } from "./practice-summary";

/** Each subdivision at each of these tempos is a level. */
export const LEVEL_SUBDIVISIONS: Subdivision[] = [1, 2, 3, 4];
const FIRST_BPM = 60;
const LAST_BPM = 180;
const BPM_STEP = 10;
export const LEVEL_BPMS = Array.from(
  { length: (LAST_BPM - FIRST_BPM) / BPM_STEP + 1 },
  (_, i) => FIRST_BPM + i * BPM_STEP,
);

/** Share of notes in time for one, two and three stars. */
export const STAR_SCORES = [80, 90, 95];
export const MAXIMUM_STARS = STAR_SCORES.length;

/** A few lucky notes are not enough to pass. */
export const MINIMUM_LEVEL_BARS = 4;
/** Nor is skipping the hard ones. */
export const MINIMUM_PLAYED_PERCENT = 90;

export interface Level {
  subdivision: Subdivision;
  bpm: number;
}

/** Best number of stars of each level played, by its key. */
export type LevelProgress = Record<string, number>;

export const getLevelKey = ({ subdivision, bpm }: Level) =>
  `${subdivision}-${bpm}`;

export const getStars = (progress: LevelProgress, level: Level) =>
  progress[getLevelKey(level)] ?? 0;

export const isLevel = ({ bpm }: Level) => LEVEL_BPMS.includes(bpm);

export const getNextLevel = ({ subdivision, bpm }: Level): Level | null =>
  bpm < LAST_BPM ? { subdivision, bpm: bpm + BPM_STEP } : null;

/** The first one is always open; the others need three stars on the previous. */
export const isUnlocked = (progress: LevelProgress, level: Level) =>
  level.bpm === FIRST_BPM ||
  getStars(progress, { ...level, bpm: level.bpm - BPM_STEP }) === MAXIMUM_STARS;

export interface LevelResult {
  level: Level;
  stars: number;
  /** Counting this practice. */
  bestStars: number;
  /** Only when this practice was the one that opened it. */
  unlockedLevel: Level | null;
  /** Why there are no stars, whatever the score was. */
  problem: "too-short" | "skipped-notes" | null;
}

/** Null when it was not a level, or one that is still locked. */
export function getLevelResult(
  progress: LevelProgress,
  summary: PracticeSummary,
): LevelResult | null {
  const level = { subdivision: summary.subdivision, bpm: summary.bpm };
  if (!isLevel(level) || !isUnlocked(progress, level)) return null;

  const problem = findProblem(summary);
  const stars = problem
    ? 0
    : STAR_SCORES.filter((score) => summary.scorePercent >= score).length;
  const previousStars = getStars(progress, level);
  const isPassedNow = stars === MAXIMUM_STARS && previousStars < MAXIMUM_STARS;
  return {
    level,
    stars,
    bestStars: Math.max(stars, previousStars),
    unlockedLevel: isPassedNow ? getNextLevel(level) : null,
    problem,
  };
}

function findProblem(summary: PracticeSummary): LevelResult["problem"] {
  const { notes, expectedCount, subdivision, beatsPerBar } = summary;
  if (expectedCount < MINIMUM_LEVEL_BARS * beatsPerBar * subdivision)
    return "too-short";
  if (notes.length < (expectedCount * MINIMUM_PLAYED_PERCENT) / 100)
    return "skipped-notes";
  return null;
}
