/** The start of a note (or of a click), in seconds on the audio clock. */
export interface Onset {
  time: number;
  strength: number;
}

export interface OnsetDetector {
  /** Feeds samples in order; `startTime` is the time of the first one. */
  process(samples: Float32Array, startTime: number): Onset[];
  /** Hands over what was still waiting for more audio. */
  flush(): Onset[];
}
