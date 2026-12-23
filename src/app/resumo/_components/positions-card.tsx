import { PanelCard } from "@/components/panel-card";
import { TimingLegend } from "@/components/timing-legend";
import { formatOrdinal, formatSignedMs } from "@/utils/formatting";
import { getNoteTiming } from "@/utils/practice-grid";
import type { PracticeSummary } from "@/utils/practice-summary";

/** Whether some note of the beat always comes early or late. */
export function PositionsCard({ summary }: { summary: PracticeSummary }) {
  const { positions, toleranceMs } = summary;
  const range = Math.max(
    toleranceMs * 1.5,
    ...positions.map(({ meanMs }) => Math.abs(meanMs)),
  );
  return (
    <PanelCard
      title="Cada nota da batida"
      description="Média: para a esquerda, adiantada; para a direita, atrasada."
    >
      <ul className="mt-4 space-y-3">
        {positions.map(({ noteCount, meanMs }, position) => {
          const width = (Math.abs(meanMs) / range) * 50;
          const isOnTime = getNoteTiming({ slot: position, deviationMs: meanMs }, summary) ===
            "on-time";
          return (
            <li key={position} className="flex items-center gap-3">
              <span className="w-14 font-semibold">
                {formatOrdinal(position)} nota
              </span>
              <span
                aria-hidden
                className="relative h-6 flex-1 rounded-md bg-soft"
              >
                <span className="absolute inset-y-0 left-1/2 w-px bg-outline" />
                {noteCount > 0 && (
                  <span
                    className={`absolute inset-y-1 ${meanMs < 0 ? "rounded-l" : "rounded-r"} ${isOnTime ? "bg-on-time" : "bg-off-time"}`}
                    style={{
                      left: `${meanMs < 0 ? 50 - width : 50}%`,
                      width: `${width}%`,
                    }}
                  />
                )}
              </span>
              <span className="w-16 text-right tabular-nums">
                {noteCount > 0 ? formatSignedMs(meanMs) : "–"}
              </span>
            </li>
          );
        })}
      </ul>
      <TimingLegend />
    </PanelCard>
  );
}
