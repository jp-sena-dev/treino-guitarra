"use client";

import Link from "next/link";
import { AppPage } from "@/components/app-page";
import { Button } from "@/components/button";
import { PlayIcon } from "@/components/icons";
import { practicePaths } from "@/utils/practice-paths";
import { CalibrationCard } from "./calibration-card";
import { MetronomeCard } from "./metronome-card";
import { MicrophoneCard } from "./microphone-card";
import { ModeCard } from "./mode-card";
import { TempoCard } from "./tempo-card";

export function SetupScreen() {
  return (
    <AppPage title="Configurar" activeTab="setup">
      {(settings) => (
        <div className="space-y-4">
          <TempoCard settings={settings} />
          <ModeCard mode={settings.mode} />
          <MetronomeCard settings={settings} />
          <MicrophoneCard settings={settings} />
          <CalibrationCard settings={settings} />
          <Button asChild variant="accent" className="min-h-16 w-full text-xl">
            <Link href={practicePaths.game}>
              <PlayIcon />
              Ir para o treino
            </Link>
          </Button>
        </div>
      )}
    </AppPage>
  );
}
