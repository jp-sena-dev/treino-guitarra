import type { CalibrationMethod } from "@/types/practice";
import { median } from "./dsp/median";

interface CalibrationPlan {
  /** Clicks to listen to before the ones that count. */
  countInClicks: number;
  measuredClicks: number;
  secondsBetweenClicks: number;
  /** Fewer than this and the result is not reliable. */
  minimumHeard: number;
  /** Above this the measurements disagree and it is worth repeating. */
  steadySpreadMs: number;
}

export const CALIBRATION_PLANS: Record<CalibrationMethod, CalibrationPlan> = {
  click: {
    countInClicks: 0,
    measuredClicks: 14,
    secondsBetweenClicks: 0.5,
    minimumHeard: 8,
    steadySpreadMs: 4,
  },
  playing: {
    countInClicks: 4,
    measuredClicks: 16,
    secondsBetweenClicks: 0.75,
    minimumHeard: 10,
    steadySpreadMs: 15,
  },
};

const MAXIMUM_LATENCY_SECONDS = 0.3;

export type LatencyMeasurement = {
  heardCount: number;
  clickCount: number;
} & (
  | { succeeded: true; latencyMs: number; spreadMs: number; isSteady: boolean }
  | { succeeded: false }
);

/** Compares when each click was scheduled with when it (or the note) was heard. */
export function measureLatency(
  method: CalibrationMethod,
  clickTimes: number[],
  heardTimes: number[],
): LatencyMeasurement {
  const plan = CALIBRATION_PLANS[method];
  const delays: number[] = [];
  for (const clickTime of clickTimes) {
    const candidates = heardTimes
      .map((heardTime) => heardTime - clickTime)
      // A click is never heard before it plays; a person may play before it.
      .filter(
        (delay) =>
          delay <= MAXIMUM_LATENCY_SECONDS &&
          delay >= (method === "click" ? -0.005 : -MAXIMUM_LATENCY_SECONDS),
      );
    if (candidates.length === 0) continue;
    delays.push(
      method === "click"
        ? Math.min(...candidates)
        : candidates.reduce((closest, delay) =>
            Math.abs(delay) < Math.abs(closest) ? delay : closest,
          ),
    );
  }

  const counts = { heardCount: delays.length, clickCount: clickTimes.length };
  if (delays.length < plan.minimumHeard) return { ...counts, succeeded: false };

  const latency = median(delays);
  const spreadMs =
    median(delays.map((delay) => Math.abs(delay - latency))) * 1000;
  return {
    ...counts,
    succeeded: true,
    latencyMs: latency * 1000,
    spreadMs,
    isSteady: spreadMs <= plan.steadySpreadMs,
  };
}
