import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { getAudioEngine } from "@/audio";
import type { CalibrationMethod, PracticeSettings } from "@/types/practice";
import { useChangeSettings } from "./use-settings";

/** Measures the latency and saves it when it works. */
export function useCalibration(settings: PracticeSettings) {
  const changeSettings = useChangeSettings();
  const [abortController, setAbortController] =
    useState<AbortController | null>(null);
  useEffect(() => () => abortController?.abort(), [abortController]);

  return useMutation({
    mutationFn: async (method: CalibrationMethod) => {
      const { inputDeviceId } = settings;
      const controller = new AbortController();
      setAbortController(controller);
      const engine = getAudioEngine();
      await engine.openMicrophone(inputDeviceId);
      const measurement = await engine.calibrate(
        method,
        settings,
        controller.signal,
      );
      if (measurement?.succeeded)
        changeSettings({
          calibration: {
            latencyMs: measurement.latencyMs,
            spreadMs: measurement.spreadMs,
            method,
            inputDeviceId,
            measuredAt: Date.now(),
          },
        });
      return measurement;
    },
  });
}
