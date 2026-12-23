"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { getAudioEngine } from "@/audio";
import { useAnimationFrame } from "@/hooks/use-animation-frame";
import type { Subdivision } from "@/types/practice";
import { BEATS_PER_BAR } from "@/utils/practice-grid";
import type { RhythmGame } from "@/utils/rhythm-game";
import { drawRhythmTrack, readTrackTheme } from "./draw-rhythm-track";

/** More than this only costs battery. */
const MAXIMUM_PIXEL_RATIO = 2;
/** Share of the difference corrected on each frame. */
const CLOCK_CORRECTION = 0.1;
const MAXIMUM_CLOCK_DRIFT_SECONDS = 0.1;

/**
 * One bar, in two lines: a ball runs along it with the beat, and each target
 * lights up when its note is played. It is all drawn in a canvas, outside of
 * React, to stay smooth on a phone.
 */
export function RhythmTrack({
  game,
  subdivision,
}: {
  /** Null while stopped. */
  game: RhythmGame | null;
  subdivision: Subdivision;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const themeRef = useRef<ReturnType<typeof readTrackTheme>>(null);
  /** Audio clock minus screen clock, in seconds. */
  const clockOffsetRef = useRef<number | null>(null);

  /** The audio clock moves in steps; following it slowly hides them. */
  function getSmoothTime(now: number): number {
    const offset = getAudioEngine().getHeardTime() - now / 1000;
    const previous = clockOffsetRef.current;
    clockOffsetRef.current =
      previous === null ||
      Math.abs(offset - previous) > MAXIMUM_CLOCK_DRIFT_SECONDS
        ? offset
        : previous + (offset - previous) * CLOCK_CORRECTION;
    return now / 1000 + clockOffsetRef.current;
  }

  function draw() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    themeRef.current ??= readTrackTheme(canvas);
    const pixelRatio = Math.min(MAXIMUM_PIXEL_RATIO, window.devicePixelRatio);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * pixelRatio)) {
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
    }
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    const now = performance.now();
    drawRhythmTrack(context, {
      width,
      height,
      theme: themeRef.current,
      subdivision,
      beatsPerBar: BEATS_PER_BAR,
      position: game ? game.getPosition(getSmoothTime(now)) : null,
      noteInterval: game?.noteInterval ?? 1,
      getHit: (slot) => game?.getHit(slot),
      now,
    });
  }

  useAnimationFrame(draw, game !== null);

  // While stopped, it is only drawn again when something changes.
  const drawOnce = useEffectEvent(draw);
  useEffect(() => {
    drawOnce();
    const observer = new ResizeObserver(() => drawOnce());
    if (canvasRef.current) observer.observe(canvasRef.current);
    return () => observer.disconnect();
  }, [game, subdivision]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Pista de ritmo: a bolinha corre com a batida e cada alvo é uma nota"
      className="block h-64 w-full rounded-[1.375rem] bg-surface"
    />
  );
}
