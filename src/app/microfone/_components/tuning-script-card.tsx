"use client";

import { useState } from "react";
import {
  getAudioEngine,
  TUNING_NOTES_PER_PART,
  type TuningMoment,
} from "@/audio";
import { Card } from "@/components/card";
import { HeardNotesIndicator } from "@/components/heard-notes-indicator";
import { InputLevelMeter } from "@/components/input-level-meter";
import { useAnimationFrame } from "@/hooks/use-animation-frame";

const partTitles: Record<TuningMoment["part"], string> = {
  silence: "Fique em silêncio",
  soft: "Toque fraco",
  strong: "Toque forte",
};

/** Conducts the recording: what to do now, and when to play each note. */
export function TuningScriptCard({
  isAnalyzing,
  heardCount,
}: {
  isAnalyzing: boolean;
  heardCount: number;
}) {
  const moment = useTuningMoment();
  const noteIndex =
    moment && moment.part !== "silence" ? moment.noteIndex : null;
  const title = isAnalyzing
    ? "Analisando…"
    : moment
      ? partTitles[moment.part]
      : "Preparando…";
  return (
    <Card className="space-y-5 text-center">
      <h2
        aria-live="assertive"
        className="text-[1.75rem] leading-tight font-extrabold tracking-tight"
      >
        {title}
      </h2>
      <div
        // Another element for each note, so that every one of them lights up.
        key={noteIndex}
        className={`mx-auto grid size-40 place-items-center rounded-full text-5xl font-extrabold tabular-nums ${
          noteIndex === null
            ? "border-4 border-line text-muted"
            : "animate-pop bg-ink text-canvas"
        }`}
      >
        {!isAnalyzing &&
          (noteIndex === null
            ? Math.ceil(moment?.secondsLeft ?? 0)
            : noteIndex + 1)}
      </div>
      <p className="min-h-6 text-muted">
        {!isAnalyzing &&
          moment &&
          (moment.part === "silence"
            ? "Medindo o ruído do ambiente."
            : noteIndex === null
              ? `Prepare ${TUNING_NOTES_PER_PART} notas: uma cada vez que o círculo acender.`
              : `Nota ${noteIndex + 1} de ${TUNING_NOTES_PER_PART}`)}
      </p>
      <InputLevelMeter />
      <div className="flex justify-center">
        <HeardNotesIndicator count={heardCount} />
      </div>
    </Card>
  );
}

/** Follows the audio clock, but only renders when what is shown changes. */
function useTuningMoment(): TuningMoment | null {
  const [moment, setMoment] = useState<TuningMoment | null>(null);
  useAnimationFrame(() => {
    const newMoment = getAudioEngine().getTuningMoment();
    if (describe(newMoment) !== describe(moment)) setMoment(newMoment);
  });
  return moment;
}

function describe(moment: TuningMoment | null): string {
  if (!moment) return "";
  const noteIndex = moment.part === "silence" ? null : moment.noteIndex;
  return `${moment.part} ${noteIndex ?? `in ${Math.ceil(moment.secondsLeft)}`}`;
}
