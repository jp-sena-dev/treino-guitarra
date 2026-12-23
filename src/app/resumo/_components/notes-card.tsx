"use client";

import { useState } from "react";
import { PanelCard } from "@/components/panel-card";
import { SelectablePlot } from "@/components/selectable-plot";
import { TimingLegend } from "@/components/timing-legend";
import { ToleranceBand } from "@/components/tolerance-band";
import { formatSignedMs } from "@/utils/formatting";
import { getNoteTiming } from "@/utils/practice-grid";
import {
  describeNotePlace,
  getMovingAverage,
  type PracticeSummary,
} from "@/utils/practice-summary";

/** Early below the middle, late above it. */
export function NotesCard({ summary }: { summary: PracticeSummary }) {
  const { notes, toleranceMs } = summary;
  const [selectedIndex, setSelectedIndex] = useState(notes.length - 1);
  if (notes.length === 0) return null;

  const deviations = notes.map(({ deviationMs }) => deviationMs);
  const range = Math.max(toleranceMs * 2, ...deviations.map(Math.abs)) * 1.1;
  const getX = (index: number) => ((index + 0.5) / notes.length) * 100;
  const getY = (deviationMs: number) => 50 - (deviationMs / range) * 50;

  const averagePath = getMovingAverage(deviations)
    .map((average, i) => `${i ? "L" : "M"}${getX(i)} ${getY(average)}`)
    .join("");
  const selected = notes[selectedIndex];
  const selectedPlace = describeNotePlace(selected.slot, summary);
  const selectedDeviation = formatSignedMs(selected.deviationMs);

  return (
    <PanelCard
      title="Nota a nota"
      description="Acima da linha do meio, atrasada; abaixo, adiantada."
    >
      <p className="mt-3 text-[1.75rem] leading-tight font-extrabold tracking-tight">
        {selectedDeviation}
      </p>
      <p className="mb-3 text-sm text-muted">{selectedPlace}</p>
      <div className="flex gap-2 text-xs text-muted">
        <div aria-hidden className="relative w-9 shrink-0">
          {[toleranceMs, 0, -toleranceMs].map((tick) => (
            <span
              key={tick}
              className="absolute right-0 -translate-y-1/2 whitespace-nowrap"
              style={{ top: `${getY(tick)}%` }}
            >
              {formatSignedMs(tick).replace(" ms", "")}
            </span>
          ))}
        </div>
        <SelectablePlot
          label="Nota a nota"
          itemCount={notes.length}
          selectedIndex={selectedIndex}
          selectedDescription={`${selectedPlace}: ${selectedDeviation}`}
          className="h-52 flex-1"
          onSelect={setSelectedIndex}
        >
          <ToleranceBand
            tempo={summary}
            rangeMs={range}
            direction="vertical"
          />
          <span className="absolute inset-x-0 top-1/2 h-px bg-outline" />
          <svg className="absolute inset-0 size-full overflow-visible">
            {notes.map((note, index) => (
              <circle
                key={note.slot}
                cx={`${getX(index)}%`}
                cy={`${getY(note.deviationMs)}%`}
                r={index === selectedIndex ? 6 : 4}
                className={
                  getNoteTiming(note, summary) === "on-time"
                    ? "fill-on-time"
                    : "fill-off-time"
                }
              />
            ))}
          </svg>
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible fill-none stroke-ink"
          >
            <path
              d={averagePath}
              strokeWidth="2"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </SelectablePlot>
      </div>
      <TimingLegend />
      <p className="mt-2 text-sm text-muted">
        A linha branca é a média das últimas notas: se ela sobe ou desce, você
        foi mudando o andamento.
      </p>
    </PanelCard>
  );
}
