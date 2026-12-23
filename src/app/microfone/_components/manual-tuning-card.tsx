"use client";

import { MicrophoneCheck } from "@/components/microphone-check";
import { PanelCard } from "@/components/panel-card";
import { SensitivityField } from "@/components/sensitivity-field";
import { SliderField } from "@/components/slider-field";
import { useChangeSettings } from "@/hooks/use-settings";
import { NOISE_MARGIN_RANGE } from "@/services/settings-service";
import type { PracticeSettings } from "@/types/practice";

export function ManualTuningCard({ settings }: { settings: PracticeSettings }) {
  const changeSettings = useChangeSettings();
  return (
    <PanelCard
      title="Ajustar na mão"
      description="Toque à vontade e veja se cada nota é ouvida uma vez."
    >
      <div className="mt-4 space-y-5">
        <MicrophoneCheck settings={settings} />
        <SensitivityField sensitivity={settings.sensitivity} />
        <SliderField
          label="Limite acima do ruído"
          value={settings.noiseMarginDb}
          valueLabel={`${settings.noiseMarginDb} dB`}
          {...NOISE_MARGIN_RANGE}
          hint="O ruído é medido o tempo todo, e o limite acompanha. Diminua para ouvir notas mais fracas; aumente se o ambiente atrapalhar."
          onValueChange={(noiseMarginDb) => changeSettings({ noiseMarginDb })}
        />
      </div>
    </PanelCard>
  );
}
