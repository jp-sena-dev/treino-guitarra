import type {
  PracticeGrid,
  PracticeMode,
  Subdivision,
} from "@/types/practice";
import { formatOrdinal } from "./formatting";
import {
  getMatchWindowMs,
  getNoteInterval,
  getNoteTiming,
  getPositionInBeat,
  getUsualToleranceMs,
  placeNote,
  type PlacedNote,
} from "./practice-grid";

/** With fewer notes than this, percentages say nothing. */
export const MINIMUM_NOTES_TO_JUDGE = 8;

export interface PracticeSummary {
  finishedAt: number;
  mode: PracticeMode;
  bpm: number;
  subdivision: Subdivision;
  beatsPerBar: number;
  tolerancePercent: number;
  /** Of most notes; the ones on the beat have a little more. */
  toleranceMs: number;
  /** One per place in the grid, in order. */
  notes: PlacedNote[];
  expectedCount: number;
  missedCount: number;
  extraCount: number;
  /** Share of the played notes inside the tolerance. */
  scorePercent: number;
  /** Negative rushes, positive drags. */
  meanMs: number;
  /** Standard deviation: the lower, the more regular. */
  variationMs: number;
  positions: { noteCount: number; meanMs: number }[];
  /** Missed notes count as out of time here. */
  bars: { expectedCount: number; onTimeCount: number }[];
}

export function summarizePractice({
  grid,
  noteTimes,
  endTime,
  mode,
  tolerancePercent,
  finishedAt,
}: {
  grid: PracticeGrid;
  noteTimes: number[];
  endTime: number;
  mode: PracticeMode;
  tolerancePercent: number;
  finishedAt: number;
}): PracticeSummary {
  const { bpm, subdivision, beatsPerBar, startTime } = grid;
  const tempo = { bpm, subdivision, tolerancePercent };
  const matchWindow = getMatchWindowMs(grid) / 1000;

  // Notes during the count-in are ignored.
  const played = noteTimes.filter((time) => time >= startTime - matchWindow);
  const notesBySlot = new Map<number, PlacedNote>();
  let extraCount = 0;
  for (const note of played.map((time) => placeNote(time, grid))) {
    const current = notesBySlot.get(note.slot);
    if (!note.isMatched) extraCount++;
    else if (!current) notesBySlot.set(note.slot, note);
    else {
      extraCount++;
      if (Math.abs(note.deviationMs) < Math.abs(current.deviationMs))
        notesBySlot.set(note.slot, note);
    }
  }
  const notes = [...notesBySlot.values()].sort((a, b) => a.slot - b.slot);

  // It ends at the last note played, not when the button was reached.
  const lastTime = Math.min(
    endTime,
    played.length > 0 ? Math.max(...played.slice(-20)) + matchWindow : endTime,
  );
  const interval = getNoteInterval(grid);
  const lastSlot = Math.floor((lastTime - startTime) / interval + 1e-9);
  const expectedCount = Math.max(0, lastSlot + 1, (notes.at(-1)?.slot ?? -1) + 1);

  const deviations = notes.map((note) => note.deviationMs);
  const onTimeNotes = notes.filter(
    (note) => getNoteTiming(note, tempo) === "on-time",
  );
  const notesPerBar = subdivision * beatsPerBar;

  return {
    finishedAt,
    mode,
    bpm,
    subdivision,
    beatsPerBar,
    tolerancePercent,
    toleranceMs: getUsualToleranceMs(tempo),
    notes,
    expectedCount,
    missedCount: expectedCount - notes.length,
    extraCount,
    scorePercent:
      notes.length > 0
        ? Math.round((onTimeNotes.length / notes.length) * 100)
        : 0,
    meanMs: getMean(deviations),
    variationMs: getStandardDeviation(deviations),
    positions: Array.from({ length: subdivision }, (_, position) => {
      const positionDeviations = notes
        .filter((note) => getPositionInBeat(note.slot, subdivision) === position)
        .map((note) => note.deviationMs);
      return {
        noteCount: positionDeviations.length,
        meanMs: getMean(positionDeviations),
      };
    }),
    bars: Array.from(
      { length: Math.ceil(expectedCount / notesPerBar) },
      (_, bar) => ({
        expectedCount: Math.min(notesPerBar, expectedCount - bar * notesPerBar),
        onTimeCount: onTimeNotes.filter(
          (note) => Math.floor(note.slot / notesPerBar) === bar,
        ).length,
      }),
    ),
  };
}

export function getMean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function getStandardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = getMean(values);
  const squares = values.reduce((sum, value) => sum + (value - mean) ** 2, 0);
  return Math.sqrt(squares / (values.length - 1));
}

/** Compasso 3, batida 2, 1ª nota */
export function describeNotePlace(
  slot: number,
  { subdivision, beatsPerBar }: PracticeSummary,
): string {
  const beat = Math.floor(slot / subdivision);
  const place = `Compasso ${Math.floor(beat / beatsPerBar) + 1}, batida ${(beat % beatsPerBar) + 1}`;
  return subdivision === 1
    ? place
    : `${place}, ${formatOrdinal(getPositionInBeat(slot, subdivision))} nota`;
}

/** Each value with the ones just before it, enough to show the trend. */
export function getMovingAverage(values: number[]): number[] {
  const size = Math.max(3, Math.min(12, values.length >> 2));
  return values.map((_, index) =>
    getMean(values.slice(Math.max(0, index - size + 1), index + 1)),
  );
}
