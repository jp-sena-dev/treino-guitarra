import { expect, test } from "vitest";
import type { ClickPattern, Subdivision } from "@/types/practice";
import { getClickAt } from "./click-pattern";

/** One letter for each note: Accent, Beat, subdivision or silence. */
function writeBars(
  clickPattern: ClickPattern,
  subdivision: Subdivision,
  barCount: number,
  accentFirstBeat = true,
) {
  const letters = { accent: "A", beat: "B", subdivision: "s" };
  const ticksPerBar = subdivision * 4;
  return Array.from({ length: barCount }, (_, bar) =>
    Array.from({ length: ticksPerBar }, (_, i) => {
      const click = getClickAt(bar * ticksPerBar + i, {
        subdivision,
        beatsPerBar: 4,
        accentFirstBeat,
        clickPattern,
      });
      return click ? letters[click] : ".";
    }).join(""),
  );
}

test("on every note, the ones between the beats are weaker", () => {
  expect(writeBars("notes", 3, 2)).toEqual(["AssBssBssBss", "AssBssBssBss"]);
});

test("on every beat, with or without the accent", () => {
  expect(writeBars("beats", 2, 1)).toEqual(["A.B.B.B."]);
  expect(writeBars("beats", 2, 1, false)).toEqual(["B.B.B.B."]);
});

test("on 2 and 4, after a whole count-in", () => {
  expect(writeBars("backbeat", 1, 3)).toEqual(["ABBB", ".B.B", ".B.B"]);
});

test("one bar with clicks and one without", () => {
  expect(writeBars("gaps", 1, 5)).toEqual([
    "ABBB",
    "ABBB",
    "....",
    "ABBB",
    "....",
  ]);
});
