"use client";

import { useChangeSettings } from "@/hooks/use-settings";
import type { PracticeMode } from "@/types/practice";
import { SegmentedControl } from "./segmented-control";

const modeOptions: { value: PracticeMode; label: string }[] = [
  { value: "live", label: "Ao vivo" },
  { value: "recording", label: "Gravar" },
];

export function ModeSelector({ mode }: { mode: PracticeMode }) {
  const changeSettings = useChangeSettings();
  return (
    <SegmentedControl
      label="Modo"
      value={mode}
      options={modeOptions}
      onValueChange={(newMode) => changeSettings({ mode: newMode })}
    />
  );
}
