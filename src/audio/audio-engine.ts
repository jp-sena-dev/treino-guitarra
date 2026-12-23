import type {
  CalibrationMethod,
  DetectionSettings,
  ListeningOutput,
  PracticeGrid,
  PracticeMode,
} from "@/types/practice";
import { getNoteInterval } from "@/utils/practice-grid";
import { getClickAt } from "./click-pattern";
import { scheduleClick } from "./click-sound";
import {
  CALIBRATION_PLANS,
  measureLatency,
  type LatencyMeasurement,
} from "./latency-calibration";
import { Metronome, type MetronomeOptions } from "./metronome";
import {
  listAudioInputs,
  Microphone,
  type AudioBlock,
  type AudioInput,
} from "./microphone";
import {
  getTuningMoment,
  TUNING_SECONDS,
  type TuningMoment,
  type TuningRecording,
} from "./microphone-tuning";
import { OnsetAnalyzer, type GuitarAnalyzerOptions } from "./onsets/onset-analyzer";
import { analyzeRecording } from "./recording-analysis";

const MAXIMUM_GAP_SECONDS = 0.06;
/** The gap also has to fit between two notes at fast tempos. */
const GAP_SHARE_OF_INTERVAL = 0.45;
/** Time for the last blocks of the microphone to arrive after stopping. */
const CAPTURE_TAIL_MS = 300;
/** Tapping "Parar" on a phone makes a sound that would count as a note. */
const STOP_TAP_SECONDS = 0.15;
const PREVIEW_BEAT_SECONDS = 0.45;
export const MAXIMUM_RECORDING_SECONDS = 600;

export interface ListeningOptions extends DetectionSettings {
  output: ListeningOutput;
}

export interface PracticeOptions extends ListeningOptions, MetronomeOptions {
  mode: PracticeMode;
  /** Null if it was never measured. */
  latencyMs: number | null;
  /** Only in live mode. The latency is already taken out of the time. */
  onNote: (time: number) => void;
  onRecordingFull: () => void;
}

export interface PracticeResult {
  grid: PracticeGrid;
  /** When each note was played, with the latency taken out. */
  noteTimes: number[];
  endTime: number;
}

export interface MicrophoneState {
  /** Null while the microphone is off. */
  active: { deviceId: string; label: string } | null;
  inputs: AudioInput[];
}

interface RunningPractice {
  options: PracticeOptions;
  grid: PracticeGrid;
  metronome: Metronome;
  noteTimes: number[];
  recording: AudioBlock[];
}

export const MICROPHONE_OFF: MicrophoneState = { active: null, inputs: [] };

/** Everything about sound. Knows nothing about React or about the screens. */
export class AudioEngine {
  private context: AudioContext | null = null;
  private microphone: Microphone | null = null;
  private opening: Promise<unknown> = Promise.resolve();
  private microphoneState = MICROPHONE_OFF;
  private readonly listeners = new Set<() => void>();

  /** Gets each block of the microphone; what it does depends on the moment. */
  private handleBlock: ((block: AudioBlock) => void) | null = null;
  private practice: RunningPractice | null = null;
  private inputLevel = 0;
  private previewOutput: GainNode | null = null;
  private tuningStartTime: number | null = null;

  // ----- Microphone -----

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getMicrophoneState = () => this.microphoneState;

  /** Does nothing if that input is already open. */
  openMicrophone(deviceId: string): Promise<void> {
    const opening = this.opening
      .catch(() => {})
      .then(() => this.openInput(deviceId));
    this.opening = opening;
    return opening;
  }

  /** Loudest sample since the last call, from 0 to 1. */
  readInputLevel(): number {
    const level = this.inputLevel;
    this.inputLevel = 0;
    return level;
  }

  /**
   * Reports each note while nothing else is using the microphone, to try the
   * sensitivity. Returns how to stop.
   */
  watchNotes(options: ListeningOptions, onNote: () => void): () => void {
    const { context } = this;
    if (!context || this.handleBlock) return () => {};
    const analyzer = new OnsetAnalyzer(
      getGuitarOptions(context, options),
    );
    const handleBlock = (block: AudioBlock) => {
      if (analyzer.feed(block.samples, block.firstFrame).length > 0) onNote();
    };
    this.handleBlock = handleBlock;
    return () => {
      if (this.handleBlock === handleBlock) this.handleBlock = null;
    };
  }

  // ----- Microphone tuning -----

  /**
   * Records the silence and the notes of the tuning script. The microphone has
   * to be open. Null if it was canceled.
   */
  async recordTuning(
    options: ListeningOptions,
    onNote: () => void,
    signal: AbortSignal,
  ): Promise<TuningRecording | null> {
    this.cancelPractice();
    this.previewOutput?.disconnect();
    const context = await this.getRunningContext();
    if (signal.aborted) return null;
    const analyzer = new OnsetAnalyzer(
      getGuitarOptions(context, options),
    );
    const recording: TuningRecording = {
      blocks: [],
      sampleRate: context.sampleRate,
      startTime: context.currentTime,
    };
    const handleBlock = (block: AudioBlock) => {
      recording.blocks.push(block);
      if (analyzer.feed(block.samples, block.firstFrame).length > 0) onNote();
    };
    this.handleBlock = handleBlock;
    this.tuningStartTime = recording.startTime;

    await waitUnlessAborted(TUNING_SECONDS * 1000 + CAPTURE_TAIL_MS, signal);
    if (this.handleBlock === handleBlock) {
      this.handleBlock = null;
      this.tuningStartTime = null;
    }
    return signal.aborted ? null : recording;
  }

  getTuningMoment(): TuningMoment | null {
    if (!this.context || this.tuningStartTime === null) return null;
    return getTuningMoment(this.context.currentTime - this.tuningStartTime);
  }

  // ----- Practice -----

  /** The microphone has to be open. */
  async startPractice(options: PracticeOptions): Promise<PracticeGrid> {
    this.cancelPractice();
    this.previewOutput?.disconnect();
    const context = await this.getRunningContext();
    const { bpm, subdivision, beatsPerBar } = options;

    const metronome = new Metronome(context, options);
    const grid: PracticeGrid = {
      // One bar of count-in.
      startTime: metronome.getBeatTime(beatsPerBar),
      bpm,
      subdivision,
      beatsPerBar,
    };
    const practice: RunningPractice = {
      options,
      grid,
      metronome,
      noteTimes: [],
      recording: [],
    };
    this.practice = practice;
    this.handleBlock =
      options.mode === "recording"
        ? this.createRecorder(practice, context)
        : this.createLiveListener(practice, context);
    return grid;
  }

  /**
   * The time, on the audio clock, of the sound leaving the speaker right now.
   * What moves on the screen follows this one, to match what is heard.
   */
  getHeardTime(): number {
    if (!this.context) return 0;
    const { currentTime, outputLatency } = this.context;
    return currentTime - (outputLatency || 0);
  }

  /** Null if there was nothing running or if it was canceled meanwhile. */
  async stopPractice(): Promise<PracticeResult | null> {
    const { practice, context } = this;
    if (!practice || !context) return null;
    const { options, grid, metronome, recording } = practice;
    const latency = (options.latencyMs ?? 0) / 1000;
    const endTime = context.currentTime - latency - STOP_TAP_SECONDS;
    metronome.stop();

    await new Promise((resolve) => setTimeout(resolve, CAPTURE_TAIL_MS));
    if (this.practice !== practice) return null;
    this.handleBlock = null;

    let { noteTimes } = practice;
    if (options.mode === "recording") {
      const onsets = await analyzeRecording(
        recording,
        getPracticeOptions(context, practice),
      );
      if (this.practice !== practice) return null;
      noteTimes = onsets.map((onset) => onset.time - latency);
    }
    this.practice = null;
    return {
      grid,
      noteTimes: noteTimes.filter((time) => time <= endTime),
      endTime,
    };
  }

  cancelPractice() {
    if (!this.practice) return;
    this.practice.metronome.stop();
    this.practice = null;
    this.handleBlock = null;
  }

  /** Plays one quick bar, to choose the sound and the pattern. */
  async previewClick(options: Omit<MetronomeOptions, "bpm">) {
    const context = await this.getRunningContext();
    this.previewOutput?.disconnect();
    const output = context.createGain();
    output.connect(context.destination);
    this.previewOutput = output;
    const startTime = context.currentTime + 0.05;
    const { subdivision, beatsPerBar, clickSound } = options;
    const ticksPerBar = subdivision * beatsPerBar;
    for (let tick = 0; tick < ticksPerBar; tick++) {
      // The bar after the count-in is the one that shows the pattern.
      const emphasis = getClickAt(ticksPerBar + tick, options);
      if (!emphasis) continue;
      scheduleClick(
        context,
        output,
        startTime + (tick / subdivision) * PREVIEW_BEAT_SECONDS,
        { sound: clickSound, emphasis },
      );
    }
  }

  // ----- Calibration -----

  /** The microphone has to be open. Null if it was canceled. */
  async calibrate(
    method: CalibrationMethod,
    options: ListeningOptions,
    signal: AbortSignal,
  ): Promise<LatencyMeasurement | null> {
    this.cancelPractice();
    this.previewOutput?.disconnect();
    const context = await this.getRunningContext();
    if (signal.aborted) return null;
    const plan = CALIBRATION_PLANS[method];
    const analyzer = new OnsetAnalyzer(
      method === "click"
        ? { source: "click", sampleRate: context.sampleRate }
        : getGuitarOptions(context, options),
    );
    const heardTimes: number[] = [];
    const handleBlock = (block: AudioBlock) => {
      const onsets = analyzer.feed(block.samples, block.firstFrame);
      heardTimes.push(...onsets.map((onset) => onset.time));
    };
    this.handleBlock = handleBlock;

    const output = context.createGain();
    output.connect(context.destination);
    const firstClickTime = context.currentTime + 0.3;
    const clickCount = plan.countInClicks + plan.measuredClicks;
    const clickTimes = Array.from(
      { length: clickCount },
      (_, i) => firstClickTime + i * plan.secondsBetweenClicks,
    );
    // Always the driest sound: the sharper the attack, the better the measure.
    clickTimes.forEach((time, i) =>
      scheduleClick(context, output, time, {
        sound: "click",
        emphasis: i >= plan.countInClicks ? "accent" : "beat",
      }),
    );

    const totalSeconds = 0.3 + clickCount * plan.secondsBetweenClicks + 0.6;
    await waitUnlessAborted(totalSeconds * 1000, signal);
    output.disconnect();
    if (this.handleBlock === handleBlock) this.handleBlock = null;
    if (signal.aborted) return null;
    return measureLatency(
      method,
      clickTimes.slice(plan.countInClicks),
      heardTimes,
    );
  }

  // ----- Internals -----

  private async openInput(deviceId: string) {
    const context = await this.getRunningContext();
    if (this.microphone?.deviceId === deviceId) return;
    this.closeMicrophone();
    const microphone = await Microphone.open(context, deviceId, {
      onBlock: (block) => this.receiveBlock(block),
      onLost: () => {
        if (this.microphone === microphone) this.closeMicrophone();
      },
    });
    this.microphone = microphone;
    this.setMicrophoneState({
      active: { deviceId, label: microphone.label },
      inputs: await listAudioInputs().catch(() => []),
    });
  }

  private closeMicrophone() {
    if (!this.microphone) return;
    this.microphone.close();
    this.microphone = null;
    this.setMicrophoneState({ ...this.microphoneState, active: null });
  }

  private setMicrophoneState(state: MicrophoneState) {
    this.microphoneState = state;
    for (const listener of this.listeners) listener();
  }

  /** Browsers only let sound start from a tap or click. */
  private async getRunningContext(): Promise<AudioContext> {
    this.context ??= new AudioContext({ latencyHint: "interactive" });
    if (this.context.state !== "running") await this.context.resume();
    return this.context;
  }

  private receiveBlock(block: AudioBlock) {
    for (const sample of block.samples)
      this.inputLevel = Math.max(this.inputLevel, Math.abs(sample));
    this.handleBlock?.(block);
  }

  private createLiveListener(practice: RunningPractice, context: AudioContext) {
    const { options } = practice;
    const latency = (options.latencyMs ?? 0) / 1000;
    const analyzer = new OnsetAnalyzer(getPracticeOptions(context, practice));
    return (block: AudioBlock) => {
      for (const onset of analyzer.feed(block.samples, block.firstFrame)) {
        const time = onset.time - latency;
        practice.noteTimes.push(time);
        options.onNote(time);
      }
    };
  }

  private createRecorder(practice: RunningPractice, context: AudioContext) {
    const { recording, options } = practice;
    let isFull = false;
    return (block: AudioBlock) => {
      if (isFull) return;
      recording.push(block);
      const recordedFrames = block.firstFrame - recording[0].firstFrame;
      isFull =
        recordedFrames >= MAXIMUM_RECORDING_SECONDS * context.sampleRate;
      if (isFull) options.onRecordingFull();
    };
  }
}

function getGuitarOptions(
  { sampleRate }: AudioContext,
  { sensitivity, noiseMarginDb, output }: ListeningOptions,
): GuitarAnalyzerOptions {
  return {
    source: "guitar",
    sampleRate,
    sensitivity,
    noiseMarginDb,
    minimumGapSeconds: MAXIMUM_GAP_SECONDS,
    expectedNotes: null,
    speakerMode: output === "speaker",
  };
}

/** In a practice the metronome tells where to expect each note. */
function getPracticeOptions(
  context: AudioContext,
  { options, grid }: RunningPractice,
): GuitarAnalyzerOptions {
  const interval = getNoteInterval(grid);
  return {
    ...getGuitarOptions(context, options),
    minimumGapSeconds: Math.min(
      MAXIMUM_GAP_SECONDS,
      interval * GAP_SHARE_OF_INTERVAL,
    ),
    // Without the latency, the notes would be expected at the wrong time.
    expectedNotes:
      options.latencyMs === null
        ? null
        : { firstTime: grid.startTime + options.latencyMs / 1000, interval },
  };
}

function waitUnlessAborted(milliseconds: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(finish, milliseconds);
    signal.addEventListener("abort", finish);
    function finish() {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      resolve();
    }
  });
}

let sharedEngine: AudioEngine | null = null;

/** One per page: the microphone stays open from one screen to the next. */
export function getAudioEngine(): AudioEngine {
  return (sharedEngine ??= new AudioEngine());
}
