"use client";

import { AppPage } from "@/components/app-page";
import { LoadingMessage } from "@/components/feedback-messages";
import { useProgress } from "@/hooks/use-practice-results";
import {
  LEVEL_SUBDIVISIONS,
  MAXIMUM_STARS,
  MINIMUM_LEVEL_BARS,
  MINIMUM_PLAYED_PERCENT,
  STAR_SCORES,
} from "@/utils/levels";
import { LevelMap } from "./level-map";

const starRules = new Intl.ListFormat("pt-BR").format(
  STAR_SCORES.map((score, index) => `${index + 1} com ${score}%`),
);

export function LevelsScreen() {
  const { data: progress } = useProgress();
  return (
    <AppPage
      title="Fases"
      description={`Estrelas pelas notas no tempo: ${starRules}. Com ${MAXIMUM_STARS} estrelas, abre a próxima.`}
      activeTab="levels"
    >
      {(settings) =>
        progress ? (
          <div className="space-y-4">
            {LEVEL_SUBDIVISIONS.map((subdivision) => (
              <LevelMap
                key={subdivision}
                subdivision={subdivision}
                progress={progress}
                selectedLevel={settings}
              />
            ))}
            <p className="text-sm text-muted">
              Para valer, toque pelo menos {MINIMUM_LEVEL_BARS} compassos e{" "}
              {MINIMUM_PLAYED_PERCENT}% das notas.
            </p>
          </div>
        ) : (
          <LoadingMessage />
        )
      }
    </AppPage>
  );
}
