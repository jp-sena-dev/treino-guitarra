"use client";

import Link from "next/link";
import { AppPage } from "@/components/app-page";
import { Button } from "@/components/button";
import { LoadingMessage } from "@/components/feedback-messages";
import { PanelCard } from "@/components/panel-card";
import { useLastPractice } from "@/hooks/use-practice-results";
import type { FinishedPractice } from "@/services/practice-results-service";
import type { PracticeView } from "@/types/practice";
import { getTips } from "@/utils/practice-feedback";
import { practicePaths } from "@/utils/practice-paths";
import { BarsCard } from "./bars-card";
import { HistoryCard } from "./history-card";
import { LevelResultCard } from "./level-result-card";
import { NotesCard } from "./notes-card";
import { NotesTable } from "./notes-table";
import { PositionsCard } from "./positions-card";
import { VerdictCard } from "./verdict-card";

export function SummaryScreen() {
  const { data: lastPractice, isPending } = useLastPractice();
  return (
    <AppPage title="Resumo">
      {() => {
        if (isPending) return <LoadingMessage />;
        if (!lastPractice) return <NoPractice />;
        return <Summary {...lastPractice} />;
      }}
    </AppPage>
  );
}

function Summary({ summary, levelResult, view }: FinishedPractice) {
  return (
    <div className="space-y-4">
      <LevelResultCard result={levelResult} />
      <VerdictCard summary={summary} />
      <PracticeAgainButton view={view} />
      <PanelCard title="O que treinar agora">
        <ul className="mt-2 list-disc space-y-2 pl-5">
          {getTips(summary).map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </PanelCard>
      <NotesCard summary={summary} />
      <BarsCard summary={summary} />
      <PositionsCard summary={summary} />
      <NotesTable summary={summary} />
      <HistoryCard />
    </div>
  );
}

function PracticeAgainButton({ view = "game" }: { view?: PracticeView }) {
  return (
    <Button asChild variant="accent" className="min-h-16 w-full text-lg">
      <Link href={practicePaths[view]}>Treinar de novo</Link>
    </Button>
  );
}

function NoPractice() {
  return (
    <div className="space-y-4">
      <PanelCard
        title="Nenhum treino por aqui"
        description="Termine um treino para ver a análise."
      >
        <div className="mt-4">
          <PracticeAgainButton />
        </div>
      </PanelCard>
      <HistoryCard />
    </div>
  );
}
