"use client";

import { useRef } from "react";
import { getAudioEngine } from "@/audio";
import { useAnimationFrame } from "@/hooks/use-animation-frame";

const LOWEST_DB = -70;
/** How much of the bar stays from one frame to the next. */
const FALL_RATIO = 0.92;

/** Moves without React: it changes on every frame. */
export function InputLevelMeter() {
  const barRef = useRef<HTMLSpanElement>(null);
  const shareRef = useRef(0);
  useAnimationFrame(() => {
    const level = getAudioEngine().readInputLevel();
    const decibels = 20 * Math.log10(level + 1e-6);
    const share = Math.min(1, Math.max(0, 1 - decibels / LOWEST_DB));
    shareRef.current = Math.max(share, shareRef.current * FALL_RATIO);
    if (barRef.current)
      barRef.current.style.transform = `scaleX(${shareRef.current})`;
  });
  return (
    <div
      role="img"
      aria-label="Nível do microfone"
      className="h-4 overflow-hidden rounded-full bg-line"
    >
      <span
        ref={barRef}
        className="block size-full origin-left scale-x-0 rounded-full bg-ink"
      />
    </div>
  );
}
