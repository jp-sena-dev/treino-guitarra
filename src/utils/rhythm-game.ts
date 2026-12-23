import type { PracticeGrid } from "@/types/practice";
import {
  getMatchWindowMs,
  getNoteInterval,
  getNoteTiming,
  placeNote,
  type JudgedTempo,
  type NoteTiming,
} from "./practice-grid";

/** Time to detect a note, besides the latency, before calling it missed. */
const DETECTION_SECONDS = 0.2;

/** Enough for the last bars in any subdivision. */
const RECENT_HITS = 64;

export interface TargetHit {
  slot: number;
  timing: NoteTiming;
  deviationMs: number;
  /** When it lit up, for the animation (performance.now). */
  litAt: number;
}

/** What each target of the track shows, and the streak of notes in time. */
export class RhythmGame {
  readonly matchWindowMs: number;
  readonly noteInterval: number;
  private readonly tempo: JudgedTempo;
  combo = 0;
  private readonly hits = new Map<number, TargetHit>();
  /** Every place before this one was already played or missed. */
  private nextSlot = 0;

  constructor(
    readonly grid: PracticeGrid,
    private readonly latencyMs: number,
    tolerancePercent: number,
  ) {
    this.tempo = { ...grid, tolerancePercent };
    this.matchWindowMs = getMatchWindowMs(grid);
    this.noteInterval = getNoteInterval(grid);
  }

  getHit(slot: number): TargetHit | undefined {
    return this.hits.get(slot);
  }

  /** Oldest first. */
  getRecentHits(): TargetHit[] {
    return [...this.hits.values()].slice(-RECENT_HITS);
  }

  /** Where in the grid the music is: 4.5 is halfway from the 5th to the 6th. */
  getPosition(time: number): number {
    return (time - this.grid.startTime) / this.noteInterval;
  }

  /** Null for a note of the count-in, or between two places. */
  addNote(time: number, now: number): TargetHit | null {
    if (time < this.grid.startTime - this.matchWindowMs / 1000) return null;
    const { slot, deviationMs, isMatched } = placeNote(time, this.grid);
    if (!isMatched) {
      this.combo = 0;
      return null;
    }
    const current = this.hits.get(slot);
    // As in the summary, of two notes for the same place the closest counts.
    if (current && Math.abs(current.deviationMs) <= Math.abs(deviationMs))
      return current;

    this.missUntil(slot);
    this.nextSlot = Math.max(this.nextSlot, slot + 1);
    const timing = getNoteTiming({ slot, deviationMs }, this.tempo);
    const hit = { slot, timing, deviationMs, litAt: now };
    this.hits.set(slot, hit);
    if (timing !== "on-time") this.combo = 0;
    else if (!current) this.combo++;
    return hit;
  }

  /** Breaks the combo when a note that should have been heard was not. */
  checkMissedNotes(time: number) {
    const heardUntil =
      time -
      DETECTION_SECONDS -
      this.latencyMs / 1000 -
      this.matchWindowMs / 1000;
    this.missUntil(Math.floor(this.getPosition(heardUntil)) + 1);
  }

  private missUntil(slot: number) {
    if (slot <= this.nextSlot) return;
    this.combo = 0;
    this.nextSlot = slot;
  }
}
