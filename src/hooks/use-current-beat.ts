import { useState } from "react";
import { getAudioEngine } from "@/audio";
import type { RhythmGame } from "@/utils/rhythm-game";
import { useAnimationFrame } from "./use-animation-frame";

/**
 * Beat being heard, counting from zero after the count-in, which is negative.
 * Null while stopped.
 */
export function useCurrentBeat(game: RhythmGame | null): number | null {
  const [beat, setBeat] = useState<number | null>(null);
  useAnimationFrame(() => {
    if (!game) return;
    const position = game.getPosition(getAudioEngine().getHeardTime());
    setBeat(Math.floor(position / game.grid.subdivision));
  }, game !== null);
  return game ? beat : null;
}
