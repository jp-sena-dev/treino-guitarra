"use client";

import { useChangeSettings } from "@/hooks/use-settings";
import { SENSITIVITY_RANGE } from "@/services/settings-service";
import { SliderField } from "./slider-field";

export function SensitivityField({ sensitivity }: { sensitivity: number }) {
  const changeSettings = useChangeSettings();
  return (
    <SliderField
      label="Sensibilidade"
      value={sensitivity}
      {...SENSITIVITY_RANGE}
      hint="Faltam notas? Aumente. Aparecem notas que você não tocou? Diminua."
      onValueChange={(newSensitivity) =>
        changeSettings({ sensitivity: newSensitivity })
      }
    />
  );
}
