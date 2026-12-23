// What came out of the practices: the last one, a short history and the stars.
import { z } from "zod";
import type { PracticeView } from "@/types/practice";
import {
  getLevelKey,
  getLevelResult,
  MAXIMUM_STARS,
  type LevelProgress,
  type LevelResult,
} from "@/utils/levels";
import { canJudge } from "@/utils/practice-feedback";
import type { PracticeSummary } from "@/utils/practice-summary";
import { readStoredValue, writeStoredValue } from "./browser-storage";

const HISTORY_STORAGE_KEY = "treino-guitarra:history";
const PROGRESS_STORAGE_KEY = "treino-guitarra:progress";
const LAST_PRACTICE_STORAGE_KEY = "treino-guitarra:last-practice";

const MAXIMUM_HISTORY_ENTRIES = 6;

const historyEntrySchema = z.object({
  finishedAt: z.number(),
  mode: z.enum(["live", "recording"]),
  bpm: z.number(),
  subdivision: z.literal([1, 2, 3, 4]),
  scorePercent: z.number(),
  meanMs: z.number(),
});

export type HistoryEntry = z.infer<typeof historyEntrySchema>;

const historySchema = z.array(historyEntrySchema).catch([]);

const progressSchema: z.ZodType<LevelProgress> = z
  .record(z.string(), z.int().min(0).max(MAXIMUM_STARS))
  .catch({});

export interface FinishedPractice {
  summary: PracticeSummary;
  /** Where to go to practice again. */
  view: PracticeView;
  /** Null when it was free practice, outside the levels. */
  levelResult: LevelResult | null;
}

/** One saved by an older version may lack what the summary needs: it is dropped. */
const finishedPracticeSchema = z
  .looseObject({
    view: z.enum(["game", "charts"]),
    summary: z.looseObject({ tolerancePercent: z.number() }),
  })
  .nullable()
  .catch(null) as unknown as z.ZodType<FinishedPractice | null>;

/** Newest first. */
export async function getHistory(): Promise<HistoryEntry[]> {
  return historySchema.parse(readStoredValue(HISTORY_STORAGE_KEY));
}

export async function getProgress(): Promise<LevelProgress> {
  return progressSchema.parse(readStoredValue(PROGRESS_STORAGE_KEY));
}

/** Lasts until the tab is closed: enough to come back to the summary. */
export async function getLastPractice(): Promise<FinishedPractice | null> {
  return finishedPracticeSchema.parse(
    readStoredValue(LAST_PRACTICE_STORAGE_KEY, "session"),
  );
}

export async function savePractice({
  summary,
  view,
}: Pick<FinishedPractice, "summary" | "view">): Promise<void> {
  const progress = await getProgress();
  const levelResult = getLevelResult(progress, summary);
  if (levelResult)
    writeStoredValue(PROGRESS_STORAGE_KEY, {
      ...progress,
      [getLevelKey(levelResult.level)]: levelResult.bestStars,
    });

  // Too short a practice would only get in the way of the others.
  if (canJudge(summary)) {
    const { finishedAt, mode, bpm, subdivision, scorePercent } = summary;
    const entry: HistoryEntry = {
      finishedAt,
      mode,
      bpm,
      subdivision,
      scorePercent,
      meanMs: summary.meanMs,
    };
    const history = [entry, ...(await getHistory())];
    writeStoredValue(
      HISTORY_STORAGE_KEY,
      history.slice(0, MAXIMUM_HISTORY_ENTRIES),
    );
  }

  const finishedPractice: FinishedPractice = { summary, view, levelResult };
  writeStoredValue(LAST_PRACTICE_STORAGE_KEY, finishedPractice, "session");
}
