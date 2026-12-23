// How the person practices; a preference of this device.
import { z } from "zod";
import type { PracticeSettings } from "@/types/practice";
import {
  CHARTS_TOLERANCE_RANGE,
  MAXIMUM_BPM,
  MINIMUM_BPM,
  PRECISE_TOLERANCE_PERCENT,
} from "@/utils/practice-grid";
import { readStoredValue, writeStoredValue } from "./browser-storage";

const SETTINGS_STORAGE_KEY = "treino-guitarra:settings";

export const SENSITIVITY_RANGE = { minimum: 1, maximum: 10 };
export const NOISE_MARGIN_RANGE = { minimum: 4, maximum: 24 };

const wholeNumber = (minimum: number, maximum: number) =>
  z.int().min(minimum).max(maximum);
const listeningOutput = z.enum(["headphones", "speaker"]);

const calibrationSchema = z.object({
  latencyMs: z.number(),
  spreadMs: z.number(),
  method: z.enum(["click", "playing"]),
  inputDeviceId: z.string(),
  measuredAt: z.number(),
});

const microphoneTuningSchema = z.object({
  noiseDb: z.number(),
  heardCount: z.number(),
  playedCount: z.number(),
  inputDeviceId: z.string(),
  output: listeningOutput,
  tunedAt: z.number(),
});

/** Whatever is missing or no longer valid goes back to the default. */
const settingsSchema: z.ZodType<PracticeSettings> = z.object({
  bpm: wholeNumber(MINIMUM_BPM, MAXIMUM_BPM).catch(80),
  subdivision: z.literal([1, 2, 3, 4]).catch(2),
  mode: z.enum(["live", "recording"]).catch("live"),
  clickSound: z.enum(["woodblock", "click", "soft"]).catch("woodblock"),
  accentFirstBeat: z.boolean().catch(true),
  clickPattern: z.enum(["notes", "beats", "backbeat", "gaps"]).catch("beats"),
  chartsTolerancePercent: wholeNumber(
    CHARTS_TOLERANCE_RANGE.minimum,
    CHARTS_TOLERANCE_RANGE.maximum,
  ).catch(PRECISE_TOLERANCE_PERCENT),
  sensitivity: wholeNumber(
    SENSITIVITY_RANGE.minimum,
    SENSITIVITY_RANGE.maximum,
  ).catch(7),
  noiseMarginDb: wholeNumber(
    NOISE_MARGIN_RANGE.minimum,
    NOISE_MARGIN_RANGE.maximum,
  ).catch(12),
  inputDeviceId: z.string().catch(""),
  output: listeningOutput.catch("headphones"),
  calibration: calibrationSchema.nullable().catch(null),
  microphoneTuning: microphoneTuningSchema.nullable().catch(null),
});

export async function getSettings(): Promise<PracticeSettings> {
  return settingsSchema.parse(readStoredValue(SETTINGS_STORAGE_KEY) ?? {});
}

export async function saveSettings(settings: PracticeSettings): Promise<void> {
  writeStoredValue(SETTINGS_STORAGE_KEY, settings);
}
