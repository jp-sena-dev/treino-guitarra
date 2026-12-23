import { getToleranceMs, type JudgedTempo } from "@/utils/practice-grid";

const MINIMUM_RANGE_MS = 60;

/** From the middle to the edge of the charts, with room around the tolerance. */
export const getChartRangeMs = (tempo: JudgedTempo) =>
  Math.max(
    MINIMUM_RANGE_MS,
    Math.ceil((getToleranceMs(tempo, 0) * 1.5) / 10) * 10,
  );
