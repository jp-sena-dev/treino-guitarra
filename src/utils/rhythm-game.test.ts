import { expect, test } from "vitest";
import { RhythmGame } from "./rhythm-game";

// Eighth notes at 60 BPM: one every 500 ms, tolerance of 40 ms.
const createGame = (latencyMs = 0) =>
  new RhythmGame(
    { startTime: 10, bpm: 60, subdivision: 2, beatsPerBar: 4 },
    latencyMs,
    8,
  );

test("lights each target by how the note was played", () => {
  const game = createGame();
  expect(game.addNote(10.01, 0)?.timing).toBe("on-time");
  expect(game.addNote(10.44, 0)?.timing).toBe("early");
  expect(game.addNote(11.06, 0)?.timing).toBe("late");
  expect(game.getHit(1)?.deviationMs).toBeCloseTo(-60);
  expect(game.getHit(3)).toBeUndefined();
});

test("is more tolerant with the note on the beat, as the summary is", () => {
  const game = createGame();
  expect(game.addNote(10.045, 0)?.timing).toBe("on-time");
  expect(game.addNote(10.545, 0)?.timing).toBe("late");
});

test("the combo grows in time and goes back to zero on a mistake", () => {
  const game = createGame();
  for (const time of [10, 10.5, 11.02]) game.addNote(time, 0);
  expect(game.combo).toBe(3);
  game.addNote(11.57, 0);
  expect(game.combo).toBe(0);
  game.addNote(12, 0);
  expect(game.combo).toBe(1);
});

test("a note between two places breaks the combo", () => {
  const game = createGame();
  game.addNote(10, 0);
  expect(game.addNote(10.25, 0)).toBeNull();
  expect(game.combo).toBe(0);
});

test("a missed note breaks the combo, but only after it could be heard", () => {
  const game = createGame(100);
  game.addNote(10, 0);
  // Due at 10.5; up to 120 ms late, plus the latency and the detection.
  game.checkMissedNotes(10.9);
  expect(game.combo).toBe(1);
  game.checkMissedNotes(10.93);
  expect(game.combo).toBe(0);
});

test("skipping a note breaks the combo when the next one arrives", () => {
  const game = createGame();
  game.addNote(10, 0);
  game.addNote(11, 0);
  expect(game.combo).toBe(1);
});

test("a repeated note does not count twice", () => {
  const game = createGame();
  game.addNote(10, 0);
  game.addNote(10.09, 0);
  expect(game.combo).toBe(1);
  expect(game.getHit(0)?.timing).toBe("on-time");
});

test("notes of the count-in are ignored", () => {
  const game = createGame();
  expect(game.addNote(9, 0)).toBeNull();
  game.addNote(10, 0);
  expect(game.combo).toBe(1);
});
