"use client";

import { Card } from "@/components/card";
import type { PracticeViewProps } from "@/components/practice-page";
import { ToleranceBand } from "@/components/tolerance-band";
import { useCurrentBeat } from "@/hooks/use-current-beat";
import type { PracticeSettings } from "@/types/practice";
import {
  formatOrdinal,
  formatSignedMs,
  timingNames,
} from "@/utils/formatting";
import { BEATS_PER_BAR, getPositionInBeat } from "@/utils/practice-grid";
import type { TargetHit } from "@/utils/rhythm-game";
import { getChartRangeMs } from "./chart-range";
import { ToleranceMenu } from "./tolerance-menu";

/** The last note in large numbers, with a needle from early to late. */
export function NoteGauge({
  game,
  settings,
  tempo,
  feedback,
  isIdle,
  placeholder,
}: PracticeViewProps) {
  const beat = useCurrentBeat(game);
  const lastHit = feedback?.lastHit;
  const deviationMs = lastHit?.deviationMs ?? 0;
  const rangeMs = getChartRangeMs(tempo);
  const needle =
    50 + (Math.max(-rangeMs, Math.min(rangeMs, deviationMs)) / rangeMs) * 50;

  return (
    <Card className="relative">
      {/* Only while stopped: a practice is judged the same way until its end. */}
      {isIdle && (
        <div className="absolute top-2 right-2">
          <ToleranceMenu tempo={tempo} />
        </div>
      )}
      <BeatLights beat={beat} />
      <p
        className={`mt-3 text-center text-7xl leading-none font-extrabold tracking-tight tabular-nums ${getColor(lastHit)}`}
      >
        {beat !== null && beat < 0
          ? Math.min(BEATS_PER_BAR, -beat)
          : lastHit
            ? formatSignedMs(deviationMs)
            : "–"}
      </p>
      <p className="mt-2 text-center font-semibold">
        {lastHit
          ? describeHit(lastHit, settings)
          : feedback
            ? "Fora do lugar"
            : placeholder}
      </p>
      <div
        aria-hidden
        className="relative mt-4 h-9 overflow-hidden rounded-lg bg-soft"
      >
        <ToleranceBand
          tempo={tempo}
          rangeMs={rangeMs}
          direction="horizontal"
        />
        <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-outline" />
        <span
          className="absolute inset-y-1 w-2 -translate-x-1/2 rounded-full bg-ink transition-[left] duration-75 motion-reduce:transition-none"
          style={{ left: `${needle}%` }}
        />
      </div>
      <p
        aria-hidden
        className="mt-1.5 flex justify-between text-sm text-muted"
      >
        <span>−{rangeMs} adiantada</span>
        <span>atrasada +{rangeMs}</span>
      </p>
    </Card>
  );
}

function BeatLights({ beat }: { beat: number | null }) {
  const beatInBar =
    beat === null ? null : (beat + BEATS_PER_BAR) % BEATS_PER_BAR;
  return (
    <div aria-hidden className="flex h-5 items-center justify-center gap-2.5">
      {Array.from({ length: BEATS_PER_BAR }, (_, index) => (
        <span
          key={index}
          className={`rounded-full ${index === 0 ? "size-5" : "size-4"} ${index === beatInBar ? "bg-ink" : "bg-line"}`}
        />
      ))}
    </div>
  );
}

function getColor(hit: TargetHit | null | undefined): string {
  if (!hit) return "";
  return hit.timing === "on-time" ? "text-on-time" : "text-off-time";
}

function describeHit(
  { slot, timing }: TargetHit,
  { subdivision }: PracticeSettings,
): string {
  return subdivision === 1
    ? timingNames[timing]
    : `${timingNames[timing]} · ${formatOrdinal(getPositionInBeat(slot, subdivision))} nota da batida`;
}
