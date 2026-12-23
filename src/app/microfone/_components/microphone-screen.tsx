"use client";

import Link from "next/link";
import { AppPage } from "@/components/app-page";
import { Button } from "@/components/button";
import { ErrorMessage } from "@/components/feedback-messages";
import { PanelCard } from "@/components/panel-card";
import { useMicrophoneTuning } from "@/hooks/use-microphone-tuning";
import type { PracticeSettings } from "@/types/practice";
import { practicePaths } from "@/utils/practice-paths";
import { ManualTuningCard } from "./manual-tuning-card";
import { TuningResultCard } from "./tuning-result-card";
import { TuningScriptCard } from "./tuning-script-card";

export function MicrophoneScreen() {
  return (
    <AppPage
      title="Ajuste do microfone"
      description="O app ouve o seu ambiente e a sua guitarra e acerta a detecção sozinho."
      backLink={{ href: "/", label: "Configurar" }}
    >
      {(settings) => <MicrophoneTuning settings={settings} />}
    </AppPage>
  );
}

function MicrophoneTuning({ settings }: { settings: PracticeSettings }) {
  const { status, recording, heardCount, errorMessage, start, cancel } =
    useMicrophoneTuning(settings);

  if (status !== "idle")
    return (
      <div className="space-y-4">
        <TuningScriptCard
          isAnalyzing={status === "analyzing"}
          heardCount={heardCount}
        />
        <Button variant="secondary" className="w-full" onClick={cancel}>
          Cancelar
        </Button>
      </div>
    );

  return (
    <div className="space-y-4">
      {errorMessage && <ErrorMessage>{errorMessage}</ErrorMessage>}
      {recording ? (
        <TuningResultCard settings={settings} recording={recording} />
      ) : (
        <PanelCard title="Como funciona">
          <ol className="mt-2 list-decimal space-y-1.5 pl-5">
            <li>Fique em silêncio uns 4 segundos.</li>
            <li>Toque 5 notas fracas, uma a cada vez que o círculo acender.</li>
            <li>Toque 5 notas fortes, do mesmo jeito.</li>
          </ol>
          <p className="mt-3 text-sm text-muted">
            Leva 22 segundos. Deixe o aparelho onde ele fica quando você treina.
          </p>
        </PanelCard>
      )}
      <Button
        variant={recording ? "secondary" : "accent"}
        className="min-h-16 w-full text-lg"
        onClick={start}
      >
        {recording ? "Refazer o ajuste" : "Começar o ajuste"}
      </Button>
      <ManualTuningCard settings={settings} />
      {recording && (
        <Button asChild variant="accent" className="min-h-16 w-full text-lg">
          <Link href={practicePaths.game}>Usar no treino</Link>
        </Button>
      )}
    </div>
  );
}
