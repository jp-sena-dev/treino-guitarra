import {
  getToleranceMs,
  getUsualToleranceMs,
  type JudgedTempo,
} from "@/utils/practice-grid";

/**
 * Where a note counts as in time, around the middle of a chart. The extra
 * tolerance of the notes on the beat is in a lighter shade.
 */
export function ToleranceBand({
  tempo,
  rangeMs,
  direction,
}: {
  tempo: JudgedTempo;
  /** From the middle to the edge of the chart. */
  rangeMs: number;
  /** Which way the deviation grows. */
  direction: "horizontal" | "vertical";
}) {
  return [getToleranceMs(tempo, 0), getUsualToleranceMs(tempo)].map(
    (toleranceMs, index) => {
      const inset = `${50 - (toleranceMs / rangeMs) * 50}%`;
      return (
        <span
          key={index}
          className="absolute bg-on-time/12"
          style={{
            inset: direction === "vertical" ? `${inset} 0` : `0 ${inset}`,
          }}
        />
      );
    },
  );
}
