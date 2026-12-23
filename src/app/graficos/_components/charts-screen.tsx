"use client";

import { ModeSelector } from "@/components/mode-selector";
import { PracticePage } from "@/components/practice-page";
import { useLastPractice } from "@/hooks/use-practice-results";
import type { JudgedTempo } from "@/utils/practice-grid";
import type { TargetHit } from "@/utils/rhythm-game";
import { NoteGauge } from "./note-gauge";
import { RecentNotesCard } from "./recent-notes-card";

export function ChartsScreen() {
  return (
    <PracticePage
      title="Gráficos"
      view="charts"
      renderView={(props) => (
        <>
          {props.isIdle && <ModeSelector mode={props.settings.mode} />}
          <NoteGauge {...props} />
        </>
      )}
      renderDetails={({ game, feedback, tempo }) => (
        <PracticeCharts
          tempo={tempo}
          recentHits={game ? (feedback?.recentHits ?? []) : null}
        />
      )}
    />
  );
}

/** While stopped, the last practice stays there to be looked at. */
function PracticeCharts({
  tempo,
  recentHits,
}: {
  tempo: JudgedTempo;
  recentHits: TargetHit[] | null;
}) {
  const { data: lastPractice } = useLastPractice();
  if (recentHits || !lastPractice)
    return (
      <RecentNotesCard
        title="Últimas notas"
        tempo={tempo}
        notes={recentHits ?? []}
      />
    );
  const { summary } = lastPractice;
  return (
    <RecentNotesCard
      title="Fim do último treino"
      // Follows the tolerance chosen now, to see what it changes.
      tempo={{ ...summary, tolerancePercent: tempo.tolerancePercent }}
      notes={summary.notes}
    />
  );
}
