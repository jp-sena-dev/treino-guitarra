import { expect, test } from "vitest";
import { getSlotOfTarget, getTargetShift } from "./draw-rhythm-track";

test("a target keeps its result for half a bar and is clean half a bar before", () => {
  // Eight targets; the ball is on the 3rd note of the 2nd bar (position 10).
  expect(getSlotOfTarget(2, 10, 8)).toBe(10);
  expect(getSlotOfTarget(0, 10, 8)).toBe(8);
  expect(getSlotOfTarget(5, 10, 8)).toBe(13);
  expect(getSlotOfTarget(7, 10, 8)).toBe(7);
});

test("the count-in shows no note that was already played", () => {
  expect(getSlotOfTarget(0, -8, 8)).toBe(-8);
  expect(getSlotOfTarget(6, -1, 8)).toBe(-2);
});

test("early notes go to the left, late ones to the right", () => {
  const shift = (timing: "early" | "late" | "on-time", deviationMs: number) =>
    getTargetShift({ timing, deviationMs }, 0.25, 50);
  expect(shift("early", -75)).toBeCloseTo(-15);
  expect(shift("late", 75)).toBeCloseTo(15);
  expect(shift("late", 21)).toBe(7);
  expect(shift("on-time", 15)).toBe(0);
});
