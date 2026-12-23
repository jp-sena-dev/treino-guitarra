import type { ClickPattern, Subdivision } from "@/types/practice";
import type { ClickEmphasis } from "./click-sound";

export interface ClickPatternOptions {
  subdivision: Subdivision;
  beatsPerBar: number;
  /** Makes the first beat of the bar higher than the others. */
  accentFirstBeat: boolean;
  clickPattern: ClickPattern;
}

/**
 * What the metronome plays at each note of the subdivision, counting from the
 * start of the count-in. The count-in always has every beat. Null is silence.
 */
export function getClickAt(
  tick: number,
  {
    subdivision,
    beatsPerBar,
    accentFirstBeat,
    clickPattern,
  }: ClickPatternOptions,
): ClickEmphasis | null {
  if (tick % subdivision !== 0)
    return clickPattern === "notes" ? "subdivision" : null;

  const beat = tick / subdivision;
  const beatInBar = beat % beatsPerBar;
  const bar = Math.floor(beat / beatsPerBar);
  const isCountIn = bar === 0;
  if (!isCountIn && clickPattern === "backbeat" && beatInBar % 2 === 0)
    return null;
  // The first bar after the count-in has clicks, the second one does not.
  if (!isCountIn && clickPattern === "gaps" && bar % 2 === 0) return null;
  return accentFirstBeat && beatInBar === 0 ? "accent" : "beat";
}
