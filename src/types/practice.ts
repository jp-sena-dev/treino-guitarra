/** Notes per beat. */
export type Subdivision = 1 | 2 | 3 | 4;

/** "live" shows each note as it is played; "recording" analyzes after stopping. */
export type PracticeMode = "live" | "recording";

/** "game" is the track with the ball; "charts" is about the numbers. */
export type PracticeView = "game" | "charts";

/** Where the metronome is heard, which decides what the microphone can trust. */
export type ListeningOutput = "headphones" | "speaker";

export type ClickSound = "woodblock" | "click" | "soft";

/**
 * Where the metronome is heard: on every note, on every beat, only on 2 and 4,
 * or on every other bar.
 */
export type ClickPattern = "notes" | "beats" | "backbeat" | "gaps";

export type CalibrationMethod = "click" | "playing";

export interface Calibration {
  latencyMs: number;
  /** Median distance of each measurement from the result. */
  spreadMs: number;
  method: CalibrationMethod;
  /** The input it was measured with: another one has another latency. */
  inputDeviceId: string;
  measuredAt: number;
}

/** What counts as a note. Both follow the noise of the room by themselves. */
export interface DetectionSettings {
  /** 1 (only strong attacks) to 10 (picks up everything). */
  sensitivity: number;
  /** How far above the background noise a sound has to be, in dB. */
  noiseMarginDb: number;
}

/** What the automatic adjustment of the microphone found. */
export interface MicrophoneTuning {
  noiseDb: number;
  heardCount: number;
  playedCount: number;
  /** It only holds for the same input and the same output. */
  inputDeviceId: string;
  output: ListeningOutput;
  tunedAt: number;
}

export interface PracticeSettings extends DetectionSettings {
  bpm: number;
  subdivision: Subdivision;
  mode: PracticeMode;
  clickSound: ClickSound;
  /** Makes the first beat of the bar higher than the others. */
  accentFirstBeat: boolean;
  clickPattern: ClickPattern;
  /** Of the space between two notes. The game has its own. */
  chartsTolerancePercent: number;
  /** Empty for the system default. */
  inputDeviceId: string;
  output: ListeningOutput;
  calibration: Calibration | null;
  microphoneTuning: MicrophoneTuning | null;
}

/** Where every note should land, in seconds on the audio clock. */
export interface PracticeGrid {
  /** First beat after the count-in. */
  startTime: number;
  bpm: number;
  subdivision: Subdivision;
  beatsPerBar: number;
}
