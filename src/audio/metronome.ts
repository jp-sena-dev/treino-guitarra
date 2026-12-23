import type { ClickSound } from "@/types/practice";
import { getClickAt, type ClickPatternOptions } from "./click-pattern";
import { scheduleClick } from "./click-sound";

const START_DELAY_SECONDS = 0.15;
/** Clicks are handed to the audio clock this long before they sound. */
const LOOK_AHEAD_SECONDS = 0.12;
const CHECK_INTERVAL_MS = 25;

export interface MetronomeOptions extends ClickPatternOptions {
  bpm: number;
  clickSound: ClickSound;
}

/**
 * Timers in the browser are late and irregular, so they only decide *when to
 * schedule*. Each click is scheduled at its exact time on the audio clock.
 */
export class Metronome {
  private readonly output: GainNode;
  private readonly firstBeatTime: number;
  private readonly beatSeconds: number;
  /** Counted in notes of the subdivision. */
  private nextTick = 0;
  private readonly timer: ReturnType<typeof setInterval>;

  constructor(
    private readonly context: AudioContext,
    private readonly options: MetronomeOptions,
  ) {
    this.output = context.createGain();
    this.output.connect(context.destination);
    this.beatSeconds = 60 / options.bpm;
    this.firstBeatTime = context.currentTime + START_DELAY_SECONDS;
    this.timer = setInterval(() => this.scheduleClicks(), CHECK_INTERVAL_MS);
    this.scheduleClicks();
  }

  getBeatTime(beatNumber: number): number {
    return this.firstBeatTime + beatNumber * this.beatSeconds;
  }

  stop() {
    clearInterval(this.timer);
    // Also silences the clicks that were already scheduled.
    this.output.disconnect();
  }

  private scheduleClicks() {
    const { currentTime } = this.context;
    const { subdivision, clickSound } = this.options;
    const getTickTime = (tick: number) => this.getBeatTime(tick / subdivision);
    while (getTickTime(this.nextTick) < currentTime + LOOK_AHEAD_SECONDS) {
      const time = getTickTime(this.nextTick);
      const emphasis = getClickAt(this.nextTick, this.options);
      // If the page froze, skip what was missed instead of playing it at once.
      if (emphasis && time >= currentTime)
        scheduleClick(this.context, this.output, time, {
          sound: clickSound,
          emphasis,
        });
      this.nextTick++;
    }
  }
}
