import { expect, test } from "vitest";
import type { Subdivision } from "@/types/practice";
import { getCount } from "./formatting";

test("counts the notes as they are said out loud", () => {
  const countBeat = (subdivision: Subdivision) =>
    Array.from({ length: subdivision }, (_, i) =>
      getCount(subdivision + i, subdivision),
    ).join(" ");
  expect(countBeat(1)).toBe("2");
  expect(countBeat(2)).toBe("2 e");
  expect(countBeat(3)).toBe("2 e a");
  expect(countBeat(4)).toBe("2 e & a");
});
