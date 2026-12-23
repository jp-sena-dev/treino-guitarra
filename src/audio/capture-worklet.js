// Runs on the audio thread. Copies the microphone in blocks and sends along the
// number of the first sample, which is the audio clock.
const BLOCK_SIZE = 1024;

class CaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(BLOCK_SIZE);
    this.length = 0;
    this.firstFrame = 0;
  }

  process(inputs) {
    const samples = inputs[0]?.[0];
    if (!samples) return true;
    // A gap in the input (or no room left) closes the current block.
    const hasGap = currentFrame !== this.firstFrame + this.length;
    if (hasGap || this.length + samples.length > BLOCK_SIZE) this.send();
    if (this.length === 0) this.firstFrame = currentFrame;
    this.block.set(samples, this.length);
    this.length += samples.length;
    if (this.length === BLOCK_SIZE) this.send();
    return true;
  }

  send() {
    if (this.length === 0) return;
    const samples = this.block.slice(0, this.length);
    this.port.postMessage({ firstFrame: this.firstFrame, samples }, [
      samples.buffer,
    ]);
    this.length = 0;
  }
}

registerProcessor("capture", CaptureProcessor);
