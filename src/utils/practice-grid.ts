import type {
  PracticeGrid,
  PracticeSettings,
  PracticeView,
  Subdivision,
} from "@/types/practice";

export const BEATS_PER_BAR = 4;
export const MINIMUM_BPM = 30;
export const MAXIMUM_BPM = 260;

/**
 * Share of the space between two notes that still counts as in time, so the
 * tolerance shrinks as the tempo goes up.
 */
export const PRECISE_TOLERANCE_PERCENT = 8;
/** Forgives more, to keep the game going. */
const GAME_TOLERANCE_PERCENT = 15;
/**
 * The hand does not get more precise at the same pace as the notes get closer.
 * From triplets at 80 BPM on, the game's tolerance shrinks more slowly than the
 * space between the notes, so fast levels are still playable.
 */
const FAST_INTERVAL_SECONDS = 0.25;
const FAST_SHRINKING_RATIO = 0.6;
/** Past this there would be no room for a note to be early or late. */
const MAXIMUM_GAME_TOLERANCE_PERCENT = 25;
/** Never easier than the game: both of them give stars. */
export const CHARTS_TOLERANCE_RANGE = {
  minimum: 5,
  maximum: GAME_TOLERANCE_PERCENT,
};
/** Below this the measurement itself is not precise enough. */
const MINIMUM_TOLERANCE_MS = 10;
/** Above this anyone hears that the note is off, however slow the tempo. */
const MAXIMUM_TOLERANCE_MS = 80;
/** Slow tempos stop earlier than that when the tolerance is small. */
const MAXIMUM_MS_PER_PERCENT = 6.25;
/** The note on the beat is usually accented, which moves the hand a little. */
const BEAT_TOLERANCE_RATIO = 1.3;

export type Tempo = Pick<PracticeGrid, "bpm" | "subdivision">;

/** A tempo and how strict to be with it. */
export interface JudgedTempo extends Tempo {
  tolerancePercent: number;
}

type ToleranceSettings = Tempo &
  Pick<PracticeSettings, "chartsTolerancePercent">;

export const getViewTolerance = (
  view: PracticeView,
  settings: ToleranceSettings,
) =>
  view === "game"
    ? getGameTolerance(settings)
    : settings.chartsTolerancePercent;

function getGameTolerance(tempo: Tempo): number {
  const speed = FAST_INTERVAL_SECONDS / getNoteInterval(tempo);
  if (speed <= 1) return GAME_TOLERANCE_PERCENT;
  return Math.min(
    MAXIMUM_GAME_TOLERANCE_PERCENT,
    GAME_TOLERANCE_PERCENT *
      (FAST_SHRINKING_RATIO + (1 - FAST_SHRINKING_RATIO) * speed),
  );
}

/** Seconds between two notes. */
export const getNoteInterval = ({ bpm, subdivision }: Tempo) =>
  60 / bpm / subdivision;

/** How far from its place a note is still in time; a bit more on the beat. */
export function getToleranceMs(tempo: JudgedTempo, slot: number): number {
  const { tolerancePercent } = tempo;
  const toleranceMs = Math.max(
    MINIMUM_TOLERANCE_MS,
    getNoteInterval(tempo) * 10 * tolerancePercent,
  );
  const maximumMs = Math.min(
    MAXIMUM_TOLERANCE_MS,
    tolerancePercent * MAXIMUM_MS_PER_PERCENT,
  );
  const isOnBeat = getPositionInBeat(slot, tempo.subdivision) === 0;
  return Math.round(
    Math.min(maximumMs, toleranceMs * (isOnBeat ? BEAT_TOLERANCE_RATIO : 1)),
  );
}

/**
 * The tolerance of most notes: the ones between the beats, or the beats
 * themselves when there is nothing between them.
 */
export const getUsualToleranceMs = (tempo: JudgedTempo) =>
  getToleranceMs(tempo, tempo.subdivision - 1);

/** Farther than this from its place, the note belongs to none. */
export const getMatchWindowMs = (tempo: Tempo) =>
  Math.min(120, getNoteInterval(tempo) * 1000 * 0.4);

export interface PlacedNote {
  /** Which note of the grid it is closest to, counting from zero. */
  slot: number;
  /** Negative is early, positive is late. */
  deviationMs: number;
  /** False when it is too far from any place, or a repeated one. */
  isMatched: boolean;
}

export function placeNote(time: number, grid: PracticeGrid): PlacedNote {
  const interval = getNoteInterval(grid);
  const slot = Math.round((time - grid.startTime) / interval);
  const deviationMs = (time - grid.startTime - slot * interval) * 1000;
  return {
    slot,
    deviationMs,
    isMatched: slot >= 0 && Math.abs(deviationMs) <= getMatchWindowMs(grid),
  };
}

export type NoteTiming = "early" | "on-time" | "late";

export function getNoteTiming(
  { slot, deviationMs }: Pick<PlacedNote, "slot" | "deviationMs">,
  tempo: JudgedTempo,
): NoteTiming {
  if (Math.abs(deviationMs) <= getToleranceMs(tempo, slot)) return "on-time";
  return deviationMs < 0 ? "early" : "late";
}

/** Zero is the note on the beat. */
export const getPositionInBeat = (slot: number, subdivision: Subdivision) =>
  slot % subdivision;
