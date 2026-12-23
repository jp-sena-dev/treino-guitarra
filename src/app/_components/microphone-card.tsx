"use client";

import Link from "next/link";
import { Button } from "@/components/button";
import { ErrorMessage } from "@/components/feedback-messages";
import { MicrophoneCheck } from "@/components/microphone-check";
import { PanelCard } from "@/components/panel-card";
import { SegmentedControl } from "@/components/segmented-control";
import { SelectField } from "@/components/select-field";
import { SensitivityField } from "@/components/sensitivity-field";
import {
  getMicrophoneErrorMessage,
  useMicrophone,
  useOpenMicrophone,
} from "@/hooks/use-microphone";
import { useChangeSettings } from "@/hooks/use-settings";
import type { ListeningOutput, PracticeSettings } from "@/types/practice";

/** The select does not accept an empty value. */
const DEFAULT_INPUT = "default";

const outputOptions: { value: ListeningOutput; label: string }[] = [
  { value: "headphones", label: "Fone" },
  { value: "speaker", label: "Alto-falante" },
];

const outputDescriptions: Record<ListeningOutput, string> = {
  headphones:
    "Com fio é o mais preciso. Bluetooth atrasa o clique de um jeito que varia: evite.",
  speaker:
    "O app separa o clique da guitarra, mas a precisão cai. Se puder, use fone com fio.",
};

export function MicrophoneCard({ settings }: { settings: PracticeSettings }) {
  const { inputDeviceId, output, microphoneTuning, sensitivity } = settings;
  const changeSettings = useChangeSettings();
  const { active, inputs } = useMicrophone();
  const openMicrophone = useOpenMicrophone();

  function changeInput(value: string) {
    const newDeviceId = value === DEFAULT_INPUT ? "" : value;
    changeSettings({ inputDeviceId: newDeviceId });
    openMicrophone.mutate(newDeviceId);
  }

  const isKnownInput = inputs.some(
    ({ deviceId }) => deviceId === inputDeviceId,
  );
  const isTuningOutdated =
    microphoneTuning !== null &&
    (microphoneTuning.inputDeviceId !== inputDeviceId ||
      microphoneTuning.output !== output);

  return (
    <PanelCard title="Microfone">
      <div className="mt-3 space-y-5">
        <MicrophoneCheck settings={settings} />
        {active && (
          <SelectField
            label="Entrada"
            value={isKnownInput ? inputDeviceId : DEFAULT_INPUT}
            options={[
              { value: DEFAULT_INPUT, label: "Padrão do aparelho" },
              ...inputs.map(({ deviceId, label }) => ({
                value: deviceId,
                label,
              })),
            ]}
            onValueChange={changeInput}
          />
        )}
        {active && openMicrophone.isError && (
          <ErrorMessage>
            {getMicrophoneErrorMessage(openMicrophone.error)}
          </ErrorMessage>
        )}
        <div>
          <p className="mb-1.5 font-semibold">Ouvir o metrônomo no</p>
          <SegmentedControl
            label="Ouvir o metrônomo no"
            value={output}
            options={outputOptions}
            onValueChange={(newOutput) => changeSettings({ output: newOutput })}
          />
          <p className="mt-2 text-sm text-muted">
            {outputDescriptions[output]}
          </p>
        </div>
        <SensitivityField sensitivity={sensitivity} />
        <div>
          <Button asChild variant="secondary" className="w-full">
            <Link href="/microfone">Ajustar para o meu som</Link>
          </Button>
          <p className="mt-2 text-sm text-muted">
            {microphoneTuning === null
              ? "Recomendado com a guitarra desligada ou no microfone do celular."
              : isTuningOutdated
                ? "O último ajuste foi com outra entrada ou saída. Vale refazer."
                : `Último ajuste: ouviu ${microphoneTuning.heardCount} de ${microphoneTuning.playedCount} notas.`}
          </p>
        </div>
      </div>
    </PanelCard>
  );
}
