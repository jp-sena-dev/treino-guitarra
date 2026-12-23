import type { PracticeMode, Subdivision } from "@/types/practice";
import {
  BEATS_PER_BAR,
  getPositionInBeat,
  getToleranceMs,
  getUsualToleranceMs,
  type JudgedTempo,
  type NoteTiming,
} from "./practice-grid";

export const subdivisionNames: Record<Subdivision, string> = {
  1: "semínima",
  2: "colcheia",
  3: "tercina",
  4: "semicolcheia",
};

export const modeNames: Record<PracticeMode, string> = {
  live: "ao vivo",
  recording: "gravação",
};

export const timingNames: Record<NoteTiming, string> = {
  "on-time": "No tempo",
  early: "Adiantada",
  late: "Atrasada",
};

export const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

export const formatMs = (milliseconds: number) =>
  `${Math.round(Math.abs(milliseconds))} ms`;

/** +12 ms, −8 ms or 0 ms. */
export function formatSignedMs(milliseconds: number): string {
  const rounded = Math.round(milliseconds);
  const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
  return `${sign}${formatMs(rounded)}`;
}

/** 20 ms, ou 26 ms na cabeça do tempo */
export function formatTolerance(tempo: JudgedTempo): string {
  const usualMs = getUsualToleranceMs(tempo);
  const beatMs = getToleranceMs(tempo, 0);
  return usualMs === beatMs
    ? formatMs(usualMs)
    : `${formatMs(usualMs)}, ou ${formatMs(beatMs)} na cabeça do tempo`;
}

/** Said between the number of a beat and the next one. */
const syllablesBetweenBeats: Record<Subdivision, string[]> = {
  1: [],
  2: ["e"],
  3: ["e", "a"],
  4: ["e", "&", "a"],
};

/** How the note is counted out loud: the number of the beat, or a syllable. */
export function getCount(slot: number, subdivision: Subdivision): string {
  const position = getPositionInBeat(slot, subdivision);
  const beat = Math.floor(slot / subdivision) % BEATS_PER_BAR;
  return position === 0
    ? String(beat + 1)
    : syllablesBetweenBeats[subdivision][position - 1];
}

/** “1 e a, 2 e a” */
export function formatCounting(subdivision: Subdivision): string {
  const beats = Array.from({ length: subdivision === 1 ? 4 : 2 }, (_, beat) =>
    [beat + 1, ...syllablesBetweenBeats[subdivision]].join(" "),
  );
  return `“${beats.join(", ")}”`;
}

export const formatOrdinal = (index: number) => `${index + 1}ª`;

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = String(Math.floor(seconds % 60)).padStart(2, "0");
  return `${minutes}:${rest}`;
}

const dateTimeFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export const formatDateTime = (timestamp: number) =>
  dateTimeFormat.format(timestamp).replace(",", "");
