import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  countHeard,
  evaluateDetection,
  findBestDetection,
  getAudioEngine,
  measureNoiseDb,
  TUNING_NOTES_PER_PART,
  type TuningRecording,
} from "@/audio";
import type { DetectionSettings, PracticeSettings } from "@/types/practice";
import { getMicrophoneErrorMessage } from "./use-microphone";
import { queryKeys } from "./query-keys";
import { useChangeSettings } from "./use-settings";

type TuningStatus = "idle" | "recording" | "analyzing";

/** Records the script, finds the best detection for it and saves it. */
export function useMicrophoneTuning(settings: PracticeSettings) {
  const changeSettings = useChangeSettings();
  const [status, setStatus] = useState<TuningStatus>("idle");
  const [recording, setRecording] = useState<TuningRecording | null>(null);
  const [heardCount, setHeardCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [abortController, setAbortController] =
    useState<AbortController | null>(null);
  useEffect(() => () => abortController?.abort(), [abortController]);

  async function start() {
    const { inputDeviceId, output } = settings;
    const controller = new AbortController();
    setAbortController(controller);
    setErrorMessage(null);
    setHeardCount(0);
    setRecording(null);
    try {
      const engine = getAudioEngine();
      await engine.openMicrophone(inputDeviceId);
      setStatus("recording");
      const newRecording = await engine.recordTuning(
        settings,
        () => setHeardCount((count) => count + 1),
        controller.signal,
      );
      if (!newRecording) return;
      setStatus("analyzing");
      const { sensitivity, noiseMarginDb, evaluation } =
        await findBestDetection(newRecording);
      if (controller.signal.aborted) return;
      changeSettings({
        sensitivity,
        noiseMarginDb,
        microphoneTuning: {
          noiseDb: measureNoiseDb(newRecording),
          heardCount: countHeard(evaluation),
          playedCount: TUNING_NOTES_PER_PART * 2,
          inputDeviceId,
          output,
          tunedAt: Date.now(),
        },
      });
      setRecording(newRecording);
    } catch (error) {
      setErrorMessage(getMicrophoneErrorMessage(error));
    } finally {
      setStatus("idle");
    }
  }

  function cancel() {
    abortController?.abort();
  }

  return { status, recording, heardCount, errorMessage, start, cancel };
}

/** What the current settings would hear in a recording, to adjust by hand. */
export function useTuningEvaluation(
  recording: TuningRecording,
  { sensitivity, noiseMarginDb }: DetectionSettings,
) {
  return useQuery({
    queryKey: [
      ...queryKeys.tuningEvaluation,
      recording.startTime,
      sensitivity,
      noiseMarginDb,
    ],
    queryFn: () =>
      evaluateDetection(recording, { sensitivity, noiseMarginDb }),
    placeholderData: keepPreviousData,
  });
}
