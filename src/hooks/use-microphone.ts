import { useMutation } from "@tanstack/react-query";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  getAudioEngine,
  MICROPHONE_OFF,
  MicrophoneError,
  type ListeningOptions,
  type MicrophoneErrorCode,
} from "@/audio";

const errorMessages: Record<MicrophoneErrorCode, string> = {
  unsupported:
    "Este navegador não libera o microfone aqui. Abra o site por HTTPS num navegador atualizado, como Chrome ou Safari.",
  blocked:
    "O microfone está bloqueado. Libere nas permissões do site, no navegador, e tente de novo.",
  "not-found":
    "Não achei essa entrada de áudio. Confira se está conectada ou escolha outra.",
};

export function getMicrophoneErrorMessage(error: unknown): string {
  return error instanceof MicrophoneError
    ? errorMessages[error.code]
    : "Não deu para ligar o áudio. Recarregue a página e tente de novo.";
}

export function useMicrophone() {
  const engine = getAudioEngine();
  return useSyncExternalStore(
    engine.subscribe,
    engine.getMicrophoneState,
    () => MICROPHONE_OFF,
  );
}

/** Takes the id of the input. Has to start from a tap or click. */
export function useOpenMicrophone() {
  return useMutation({
    mutationFn: (inputDeviceId: string) =>
      getAudioEngine().openMicrophone(inputDeviceId),
  });
}

/** How many notes were heard since the options last changed. */
export function useHeardNotes({
  sensitivity,
  noiseMarginDb,
  output,
}: ListeningOptions): number {
  const { active } = useMicrophone();
  const [heardCount, setHeardCount] = useState(0);
  useEffect(() => {
    if (!active) return;
    return getAudioEngine().watchNotes(
      { sensitivity, noiseMarginDb, output },
      () => setHeardCount((count) => count + 1),
    );
  }, [active, sensitivity, noiseMarginDb, output]);
  return heardCount;
}
