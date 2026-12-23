"use client";

import {
  getMicrophoneErrorMessage,
  useHeardNotes,
  useMicrophone,
  useOpenMicrophone,
} from "@/hooks/use-microphone";
import type { PracticeSettings } from "@/types/practice";
import { Button } from "./button";
import { ErrorMessage } from "./feedback-messages";
import { HeardNotesIndicator } from "./heard-notes-indicator";
import { MicrophoneIcon } from "./icons";
import { InputLevelMeter } from "./input-level-meter";

/** Turns the microphone on and shows, live, what it hears. */
export function MicrophoneCheck({ settings }: { settings: PracticeSettings }) {
  const { active } = useMicrophone();
  const openMicrophone = useOpenMicrophone();
  const heardCount = useHeardNotes(settings);
  if (active)
    return (
      <div className="space-y-3">
        <InputLevelMeter />
        <HeardNotesIndicator count={heardCount} />
      </div>
    );
  return (
    <div className="space-y-3">
      <Button
        variant="secondary"
        className="w-full"
        disabled={openMicrophone.isPending}
        onClick={() => openMicrophone.mutate(settings.inputDeviceId)}
      >
        <MicrophoneIcon />
        Ligar o microfone
      </Button>
      {openMicrophone.isError && (
        <ErrorMessage>
          {getMicrophoneErrorMessage(openMicrophone.error)}
        </ErrorMessage>
      )}
    </div>
  );
}
