"use client";

import type { LatencyMeasurement } from "@/audio";
import { Button } from "@/components/button";
import { ErrorMessage, NoticeMessage } from "@/components/feedback-messages";
import { PanelCard } from "@/components/panel-card";
import { useCalibration } from "@/hooks/use-calibration";
import { getMicrophoneErrorMessage } from "@/hooks/use-microphone";
import type { CalibrationMethod, PracticeSettings } from "@/types/practice";

const instructions: Record<CalibrationMethod, string> = {
  click: "Medindo por uns 8 segundos. Fique em silêncio…",
  playing:
    "Ouça 4 cliques e depois toque uma nota curta junto com cada um, 16 vezes…",
};

const failureTips: Record<CalibrationMethod, string> = {
  click:
    "Aumente o volume e deixe o som sair no alto-falante, ou encoste o fone no microfone.",
  playing: "Aumente a sensibilidade ou chegue o microfone mais perto.",
};

export function CalibrationCard({ settings }: { settings: PracticeSettings }) {
  const { calibration, inputDeviceId } = settings;
  const calibrate = useCalibration(settings);
  const isFromOtherInput =
    calibration !== null && calibration.inputDeviceId !== inputDeviceId;
  return (
    <PanelCard
      title="Latência"
      description="Microfone e navegador atrasam o som. O app mede esse atraso uma vez e desconta."
    >
      <p className="mt-3 text-3xl font-extrabold tracking-tight">
        {calibration
          ? `${Math.round(calibration.latencyMs)} ms`
          : "Não calibrada"}
      </p>
      {isFromOtherInput && (
        <p className="text-sm text-muted">
          Medida com outra entrada de áudio. Calibre de novo.
        </p>
      )}
      <div className="mt-3 grid gap-2">
        <Button
          variant="secondary"
          disabled={calibrate.isPending}
          onClick={() => calibrate.mutate("click")}
        >
          Calibrar pelo som do clique
        </Button>
        <Button
          variant="secondary"
          disabled={calibrate.isPending}
          onClick={() => calibrate.mutate("playing")}
        >
          Calibrar tocando
        </Button>
      </div>
      <p className="mt-3 text-sm text-muted">
        Pelo clique é automático e mais exato: o som precisa sair no
        alto-falante, ou com o fone encostado no microfone.
      </p>
      <div className="mt-3 empty:hidden">
        {calibrate.isPending && (
          <NoticeMessage>{instructions[calibrate.variables]}</NoticeMessage>
        )}
        {calibrate.isError && (
          <ErrorMessage>
            {getMicrophoneErrorMessage(calibrate.error)}
          </ErrorMessage>
        )}
        {calibrate.data && (
          <CalibrationResult
            method={calibrate.variables}
            measurement={calibrate.data}
          />
        )}
      </div>
    </PanelCard>
  );
}

function CalibrationResult({
  method,
  measurement,
}: {
  method: CalibrationMethod;
  measurement: LatencyMeasurement;
}) {
  const { heardCount, clickCount } = measurement;
  if (!measurement.succeeded)
    return (
      <ErrorMessage>
        Só ouvi {heardCount} de {clickCount}. {failureTips[method]}
      </ErrorMessage>
    );
  return (
    <NoticeMessage>
      Pronto: ouvi {heardCount} de {clickCount}.
      {!measurement.isSteady && " A medida variou bastante, vale repetir."}
      {method === "playing" &&
        " Este jeito inclui a sua própria tendência; se der, use o som do clique."}
    </NoticeMessage>
  );
}
