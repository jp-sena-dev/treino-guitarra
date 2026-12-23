"use client";

import { useState } from "react";
import { PanelCard } from "@/components/panel-card";
import { SelectablePlot } from "@/components/selectable-plot";
import type { PracticeSummary } from "@/utils/practice-summary";

/** Share of notes in time in each bar. */
export function BarsCard({ summary }: { summary: PracticeSummary }) {
  const { bars } = summary;
  const [selectedIndex, setSelectedIndex] = useState(0);
  if (bars.length === 0) return null;

  const { onTimeCount, expectedCount } = bars[selectedIndex];
  const value = `${onTimeCount} de ${expectedCount} notas no tempo`;
  return (
    <PanelCard
      title="Compasso a compasso"
      description="Nota perdida conta como fora do tempo."
    >
      <p className="mt-3 font-bold">Compasso {selectedIndex + 1}</p>
      <p className="mb-3 text-sm text-muted">{value}</p>
      <SelectablePlot
        label="Compasso a compasso"
        itemCount={bars.length}
        selectedIndex={selectedIndex}
        selectedDescription={`Compasso ${selectedIndex + 1}: ${value}`}
        className="h-28 border-b border-outline"
        onSelect={setSelectedIndex}
      >
        <div className="flex h-full items-end">
          {bars.map((bar, index) => (
            <span key={index} className="flex h-full flex-1 items-end px-px">
              <span
                className="mx-auto w-full max-w-6 rounded-t bg-on-time"
                style={{
                  height: `${(bar.onTimeCount / bar.expectedCount) * 100}%`,
                }}
              />
            </span>
          ))}
        </div>
      </SelectablePlot>
    </PanelCard>
  );
}
