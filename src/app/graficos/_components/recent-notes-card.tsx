import { PanelCard } from "@/components/panel-card";
import { TimingLegend } from "@/components/timing-legend";
import { ToleranceBand } from "@/components/tolerance-band";
import {
  BEATS_PER_BAR,
  getNoteInterval,
  getNoteTiming,
  type JudgedTempo,
  type PlacedNote,
} from "@/utils/practice-grid";
import { getChartRangeMs } from "./chart-range";

const DEVIATION_COUNT = 32;
const BAR_COUNT = 4;

type Note = Pick<PlacedNote, "slot" | "deviationMs">;

const getColor = (note: Note, tempo: JudgedTempo) =>
  getNoteTiming(note, tempo) === "on-time" ? "bg-on-time" : "bg-off-time";

/** The latest notes: how far off each one was, and where it fell in the bar. */
export function RecentNotesCard({
  title,
  tempo,
  notes,
}: {
  title: string;
  tempo: JudgedTempo;
  /** Oldest first. */
  notes: Note[];
}) {
  return (
    <PanelCard
      title={title}
      description="Cada barra é uma nota: para cima, atrasada; para baixo, adiantada."
    >
      <DeviationBars tempo={tempo} notes={notes.slice(-DEVIATION_COUNT)} />
      <p className="mt-4 text-sm text-muted">
        Onde cada nota caiu nos últimos compassos.
      </p>
      <BarRows tempo={tempo} notes={notes} />
      <TimingLegend />
    </PanelCard>
  );
}

function DeviationBars({ tempo, notes }: { tempo: JudgedTempo; notes: Note[] }) {
  const rangeMs = getChartRangeMs(tempo);
  return (
    <div
      aria-hidden
      className="relative mt-3 h-32 overflow-hidden rounded-lg bg-soft"
    >
      <ToleranceBand tempo={tempo} rangeMs={rangeMs} direction="vertical" />
      <span className="absolute inset-x-0 top-1/2 h-px bg-outline" />
      {notes.map((note, index) => {
        const size =
          (Math.min(rangeMs, Math.abs(note.deviationMs)) / rangeMs) * 50;
        return (
          <span
            key={note.slot}
            // Even a note right on time has to be seen.
            className={`absolute min-h-0.5 rounded-sm ${getColor(note, tempo)}`}
            style={{
              left: `${((index + 0.15) / DEVIATION_COUNT) * 100}%`,
              width: `${(0.7 / DEVIATION_COUNT) * 100}%`,
              height: `${size}%`,
              [note.deviationMs > 0 ? "bottom" : "top"]: "50%",
            }}
          />
        );
      })}
    </div>
  );
}

function BarRows({ tempo, notes }: { tempo: JudgedTempo; notes: Note[] }) {
  const notesPerBar = tempo.subdivision * BEATS_PER_BAR;
  const lastBar = Math.floor((notes.at(-1)?.slot ?? 0) / notesPerBar);
  const firstBar = Math.max(0, lastBar - BAR_COUNT + 1);
  const interval = getNoteInterval(tempo) * 1000;
  /** Each place is the middle of its cell, so early notes also fit. */
  const getLeft = (place: number) => `${((place + 0.5) / notesPerBar) * 100}%`;

  return (
    <ol aria-hidden className="mt-2 space-y-1">
      {Array.from({ length: BAR_COUNT }, (_, row) => {
        const bar = firstBar + row;
        return (
          <li key={bar} className="flex items-center gap-2">
            <span className="w-6 text-right text-xs text-muted tabular-nums">
              {bar + 1}
            </span>
            <span className="relative h-8 flex-1">
              {Array.from({ length: notesPerBar }, (_, place) => (
                <span
                  key={place}
                  className={`absolute inset-y-1 -translate-x-1/2 ${place % tempo.subdivision ? "w-px bg-line" : "w-0.5 bg-outline"}`}
                  style={{ left: getLeft(place) }}
                />
              ))}
              {notes
                .filter(({ slot }) => Math.floor(slot / notesPerBar) === bar)
                .map((note) => (
                  <span
                    key={note.slot}
                    className={`absolute top-1/2 size-3 -translate-1/2 rounded-full ${getColor(note, tempo)}`}
                    style={{
                      left: getLeft(
                        (note.slot % notesPerBar) + note.deviationMs / interval,
                      ),
                    }}
                  />
                ))}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
