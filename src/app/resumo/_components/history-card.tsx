"use client";

import { PanelCard } from "@/components/panel-card";
import { useHistory } from "@/hooks/use-practice-results";
import {
  capitalize,
  formatDateTime,
  formatSignedMs,
  subdivisionNames,
} from "@/utils/formatting";

export function HistoryCard() {
  const { data: history = [] } = useHistory();
  if (history.length === 0) return null;
  return (
    <PanelCard title="Últimos treinos">
      <ul className="mt-1 divide-y divide-line">
        {history.map((entry) => (
          <li
            key={entry.finishedAt}
            className="flex min-h-14 items-center justify-between gap-3 py-2"
          >
            <span>
              <span className="block font-semibold">
                {capitalize(subdivisionNames[entry.subdivision])} · {entry.bpm}{" "}
                BPM
              </span>
              <span className="text-sm text-muted">
                {formatDateTime(entry.finishedAt)} · média{" "}
                {formatSignedMs(entry.meanMs)}
              </span>
            </span>
            <span className="text-xl font-extrabold tabular-nums">
              {entry.scorePercent}%
            </span>
          </li>
        ))}
      </ul>
    </PanelCard>
  );
}
