import { ModeSelector } from "@/components/mode-selector";
import { PanelCard } from "@/components/panel-card";
import type { PracticeMode } from "@/types/practice";

const modeDescriptions: Record<PracticeMode, string> = {
  live: "Mostra cada nota na hora em que você toca.",
  recording:
    "Grava o trecho com o clique e analisa quando você parar. É o mais preciso.",
};

export function ModeCard({ mode }: { mode: PracticeMode }) {
  return (
    <PanelCard
      title="Modo dos Gráficos"
      description="O Jogo é sempre ao vivo."
    >
      <div className="mt-3">
        <ModeSelector mode={mode} />
      </div>
      <p className="mt-3 text-sm text-muted">{modeDescriptions[mode]}</p>
    </PanelCard>
  );
}
