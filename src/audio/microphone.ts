export interface AudioInput {
  deviceId: string;
  label: string;
}

export interface AudioBlock {
  /** Number of the first sample on the audio clock. */
  firstFrame: number;
  samples: Float32Array;
}

export type MicrophoneErrorCode = "unsupported" | "blocked" | "not-found";

export class MicrophoneError extends Error {
  constructor(readonly code: MicrophoneErrorCode) {
    super(`Microphone unavailable: ${code}`);
    this.name = "MicrophoneError";
  }
}

const contextsWithWorklet = new WeakSet<BaseAudioContext>();

/** Opens an input and delivers its samples numbered by the audio clock. */
export class Microphone {
  private constructor(
    readonly deviceId: string,
    readonly label: string,
    private readonly stream: MediaStream,
    private readonly nodes: AudioNode[],
    private readonly captureNode: AudioWorkletNode,
  ) {}

  static async open(
    context: AudioContext,
    deviceId: string,
    handlers: {
      onBlock: (block: AudioBlock) => void;
      /** The input was unplugged or the permission was taken back. */
      onLost: () => void;
    },
  ): Promise<Microphone> {
    // Both are missing when the page is not served over HTTPS (or localhost).
    if (!navigator.mediaDevices?.getUserMedia || !context.audioWorklet)
      throw new MicrophoneError("unsupported");

    if (!contextsWithWorklet.has(context)) {
      await context.audioWorklet.addModule(
        // Written like this, the build copies the file as it is.
        new URL("./capture-worklet.js", import.meta.url).href,
      );
      contextsWithWorklet.add(context);
    }

    const stream = await requestStream(deviceId);
    const sourceNode = context.createMediaStreamSource(stream);
    const captureNode = new AudioWorkletNode(context, "capture", {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      channelCount: 1,
      channelCountMode: "explicit",
    });
    captureNode.port.onmessage = (event: MessageEvent<AudioBlock>) =>
      handlers.onBlock(event.data);
    // Browsers only run nodes that reach the output, so it goes there silent.
    const silentNode = context.createGain();
    silentNode.gain.value = 0;
    sourceNode.connect(captureNode).connect(silentNode);
    silentNode.connect(context.destination);

    const [track] = stream.getAudioTracks();
    track?.addEventListener("ended", handlers.onLost);
    return new Microphone(
      deviceId,
      track?.label || "Entrada padrão",
      stream,
      [sourceNode, captureNode, silentNode],
      captureNode,
    );
  }

  close() {
    this.captureNode.port.onmessage = null;
    for (const node of this.nodes) node.disconnect();
    // Stopping a track here does not fire its "ended" event.
    for (const track of this.stream.getTracks()) track.stop();
  }
}

async function requestStream(deviceId: string): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: {
        // Made for calls: they would erase or reshape the attack of the notes.
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        ...(deviceId && { deviceId: { exact: deviceId } }),
      },
    });
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    throw new MicrophoneError(
      name === "NotFoundError" || name === "OverconstrainedError"
        ? "not-found"
        : "blocked",
    );
  }
}

/** Names only show up after the person allows the microphone. */
export async function listAudioInputs(): Promise<AudioInput[]> {
  const devices = (await navigator.mediaDevices?.enumerateDevices?.()) ?? [];
  return devices
    .filter(
      (device) =>
        device.kind === "audioinput" &&
        device.deviceId &&
        device.deviceId !== "default",
    )
    .map((device) => ({
      deviceId: device.deviceId,
      label: device.label || "Entrada de áudio",
    }));
}
