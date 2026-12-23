import type { DetectionSettings } from "@/types/practice";
import type { AudioBlock } from "./microphone";
import { FluxMeter, type FluxFrame } from "./onsets/flux-meter";
import type { Onset } from "./onsets/onset";
import { PeakPicker } from "./onsets/peak-picker";
import { workInTurns } from "./work-in-turns";

/** The recording follows a script, so the app knows what was really played. */
const SCRIPT = {
  /** The tap on the button is still ringing at the start. */
  settleSeconds: 0.5,
  silenceSeconds: 4,
  /** To read what comes next and get the hands in place. */
  getReadySeconds: 2.5,
  notesPerPart: 5,
  secondsBetweenNotes: 1.2,
};
/** People play a little before or well after the light. */
const EARLIEST_NOTE_SECONDS = -0.25;

const { settleSeconds, silenceSeconds, getReadySeconds } = SCRIPT;
const { notesPerPart, secondsBetweenNotes } = SCRIPT;
const SILENCE_END = settleSeconds + silenceSeconds;
const SOFT_START = SILENCE_END + getReadySeconds;
const SOFT_END = SOFT_START + notesPerPart * secondsBetweenNotes;
const STRONG_START = SOFT_END + getReadySeconds;
const STRONG_END = STRONG_START + notesPerPart * secondsBetweenNotes;

export const TUNING_SECONDS = STRONG_END;
export const TUNING_NOTES_PER_PART = notesPerPart;

export type TuningMoment =
  | { part: "silence"; secondsLeft: number }
  | {
      part: "soft" | "strong";
      /** Null while getting ready. */
      noteIndex: number | null;
      /** Until the first note, then until the next one. */
      secondsLeft: number;
    };

/** What the person should be doing at this point of the recording. */
export function getTuningMoment(elapsed: number): TuningMoment | null {
  if (elapsed < 0 || elapsed >= STRONG_END) return null;
  if (elapsed < SILENCE_END)
    return { part: "silence", secondsLeft: SILENCE_END - elapsed };
  const isSoft = elapsed < SOFT_END;
  const part = isSoft ? "soft" : "strong";
  const sincePartStart = elapsed - (isSoft ? SOFT_START : STRONG_START);
  if (sincePartStart < 0)
    return { part, noteIndex: null, secondsLeft: -sincePartStart };
  const noteIndex = Math.floor(sincePartStart / secondsBetweenNotes);
  return {
    part,
    noteIndex,
    secondsLeft: (noteIndex + 1) * secondsBetweenNotes - sincePartStart,
  };
}

export interface TuningRecording {
  blocks: AudioBlock[];
  sampleRate: number;
  /** When the script started, on the audio clock. */
  startTime: number;
}

export interface TuningEvaluation {
  /** Whether each note of the script was heard. */
  softNotes: boolean[];
  strongNotes: boolean[];
  /** Heard twice, or heard in the silence. */
  extraCount: number;
}

const SENSITIVITIES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const NOISE_MARGINS_DB = [6, 10, 14];
const MINIMUM_GAP_SECONDS = 0.06;

/** Loudness of the silence, in dB below the maximum. */
export function measureNoiseDb(recording: TuningRecording): number {
  let sum = 0;
  let count = 0;
  for (const { samples, firstFrame } of recording.blocks) {
    const time = firstFrame / recording.sampleRate - recording.startTime;
    if (time < settleSeconds || time > SILENCE_END - 0.1) continue;
    for (const sample of samples) sum += sample * sample;
    count += samples.length;
  }
  return 10 * Math.log10(sum / Math.max(1, count) + 1e-12);
}

export async function evaluateDetection(
  recording: TuningRecording,
  { sensitivity, noiseMarginDb }: DetectionSettings,
): Promise<TuningEvaluation> {
  const frames = await measureFlux(recording, noiseMarginDb);
  return evaluateSensitivity(recording, frames, sensitivity);
}

/**
 * Tries every setting on the recording. Many usually work, so it stays in the
 * middle of them, where a slightly different day still works too.
 */
export async function findBestDetection(
  recording: TuningRecording,
): Promise<DetectionSettings & { evaluation: TuningEvaluation }> {
  let best: {
    score: number;
    size: number;
    result: DetectionSettings & { evaluation: TuningEvaluation };
  } | null = null;

  for (const noiseMarginDb of NOISE_MARGINS_DB) {
    const frames = await measureFlux(recording, noiseMarginDb);
    const attempts = SENSITIVITIES.map((sensitivity) => {
      const evaluation = evaluateSensitivity(recording, frames, sensitivity);
      return { sensitivity, evaluation, score: getScore(evaluation) };
    });
    for (const group of groupByEqualScore(attempts)) {
      const { sensitivity, evaluation, score } = group[group.length >> 1];
      const isBetter =
        !best ||
        score > best.score ||
        (score === best.score && group.length > best.size);
      if (isBetter)
        best = {
          score,
          size: group.length,
          result: { sensitivity, noiseMarginDb, evaluation },
        };
    }
  }
  return best!.result;
}

export const countHeard = ({ softNotes, strongNotes }: TuningEvaluation) =>
  [...softNotes, ...strongNotes].filter(Boolean).length;

/** A note that was not played bothers as much as one that was not heard. */
const getScore = (evaluation: TuningEvaluation) =>
  countHeard(evaluation) - evaluation.extraCount;

function groupByEqualScore<Attempt extends { score: number }>(
  attempts: Attempt[],
): Attempt[][] {
  const groups: Attempt[][] = [];
  for (const attempt of attempts) {
    const group = groups.at(-1);
    if (group?.[0].score === attempt.score) group.push(attempt);
    else groups.push([attempt]);
  }
  return groups;
}

async function measureFlux(
  { blocks, sampleRate }: TuningRecording,
  noiseMarginDb: number,
): Promise<FluxFrame[]> {
  const meter = new FluxMeter(sampleRate, noiseMarginDb);
  const frames: FluxFrame[] = [];
  await workInTurns(blocks, ({ samples, firstFrame }) => {
    frames.push(...meter.process(samples, firstFrame / sampleRate));
  });
  return frames;
}

function evaluateSensitivity(
  { startTime }: TuningRecording,
  frames: FluxFrame[],
  sensitivity: number,
): TuningEvaluation {
  const picker = new PeakPicker({
    sensitivity,
    minimumGapSeconds: MINIMUM_GAP_SECONDS,
    expectedNotes: null,
  });
  const onsets: (Onset | null)[] = frames.map((frame) => picker.process(frame));
  const times = [...onsets, picker.flush()]
    .filter((onset) => onset !== null)
    .map((onset) => onset.time - startTime);

  const countBetween = (start: number, end: number) =>
    times.filter((time) => time >= start && time < end).length;
  const countByNote = (partStart: number) =>
    Array.from({ length: notesPerPart }, (_, i) => {
      const start =
        partStart + i * secondsBetweenNotes + EARLIEST_NOTE_SECONDS;
      return countBetween(start, start + secondsBetweenNotes);
    });

  const softCounts = countByNote(SOFT_START);
  const strongCounts = countByNote(STRONG_START);
  const repeatedCount = [...softCounts, ...strongCounts].reduce(
    (sum, count) => sum + Math.max(0, count - 1),
    0,
  );
  return {
    softNotes: softCounts.map((count) => count > 0),
    strongNotes: strongCounts.map((count) => count > 0),
    extraCount: repeatedCount + countBetween(settleSeconds, SILENCE_END),
  };
}
