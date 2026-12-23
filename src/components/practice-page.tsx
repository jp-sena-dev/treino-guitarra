"use client";

import type { ReactNode } from "react";
import { usePractice, type PracticeStatus } from "@/hooks/use-practice";
import { useProgress } from "@/hooks/use-practice-results";
import type {
  PracticeMode,
  PracticeSettings,
  PracticeView,
} from "@/types/practice";
import {
  capitalize,
  modeNames,
  subdivisionNames,
} from "@/utils/formatting";
import { getStars, isLevel, isUnlocked } from "@/utils/levels";
import { getViewTolerance, type JudgedTempo } from "@/utils/practice-grid";
import { AppPage } from "./app-page";
import { Button } from "./button";
import { ComboCounter } from "./combo-counter";
import { NoticeMessage } from "./feedback-messages";
import { PlayIcon, StopIcon } from "./icons";
import { Stars } from "./stars";

export interface PracticeViewProps
  extends Pick<ReturnType<typeof usePractice>, "game" | "feedback"> {
  settings: PracticeSettings;
  tempo: JudgedTempo;
  /** Only then the way of practicing can change. */
  isIdle: boolean;
  /** What to say while there is no note to show. */
  placeholder: string;
}

interface PracticePageProps {
  title: string;
  view: PracticeView;
  /** Above the button. */
  renderView: (props: PracticeViewProps) => ReactNode;
  /** Below it. */
  renderDetails?: (props: PracticeViewProps) => ReactNode;
}

const buttonLabels: Record<PracticeMode, { start: string; stop: string }> = {
  live: { start: "Começar", stop: "Parar" },
  recording: { start: "Gravar", stop: "Parar e analisar" },
};

/** Everything about practicing, apart from how the notes are shown. */
export function PracticePage(props: PracticePageProps) {
  return (
    <AppPage title={props.title} isTitleHidden activeTab={props.view}>
      {(settings) => (
        <Practice
          {...props}
          // A game has to answer to each note.
          settings={
            props.view === "game" ? { ...settings, mode: "live" } : settings
          }
        />
      )}
    </AppPage>
  );
}

function Practice({
  settings,
  view,
  renderView,
  renderDetails,
}: PracticePageProps & { settings: PracticeSettings }) {
  const { status, game, feedback, message, start, finish } = usePractice(
    settings,
    view,
  );
  const isRunning = status === "running";
  const viewProps: PracticeViewProps = {
    game,
    feedback,
    settings,
    tempo: {
      ...settings,
      tolerancePercent: getViewTolerance(view, settings),
    },
    isIdle: status === "idle",
    placeholder: getPlaceholder(status, settings.mode),
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <PracticeDescription settings={settings} />
        <ComboCounter combo={feedback?.combo ?? 0} />
      </div>
      {renderView(viewProps)}
      <Button
        variant={isRunning ? "primary" : "accent"}
        className="min-h-20 w-full text-2xl"
        disabled={status === "starting" || status === "finishing"}
        onClick={isRunning ? finish : start}
      >
        {isRunning ? (
          <StopIcon className="size-7" />
        ) : (
          <PlayIcon className="size-7" />
        )}
        {buttonLabels[settings.mode][isRunning ? "stop" : "start"]}
      </Button>
      {message && <NoticeMessage>{message}</NoticeMessage>}
      {!settings.calibration && !isRunning && (
        <NoticeMessage>
          Falta calibrar a latência em Configurar. Sem isso, todas as notas
          parecem atrasadas.
        </NoticeMessage>
      )}
      {renderDetails?.(viewProps)}
    </div>
  );
}

function getPlaceholder(status: PracticeStatus, mode: PracticeMode): string {
  if (status === "finishing") return "Analisando…";
  if (mode === "recording")
    return status === "running"
      ? "Gravando: o resultado sai quando você parar"
      : "Grava você com o clique e analisa no fim";
  return status === "running"
    ? "Toque depois da contagem"
    : "Um compasso de contagem e valendo";
}

function PracticeDescription({ settings }: { settings: PracticeSettings }) {
  const { data: progress } = useProgress();
  return (
    <div>
      <p className="text-xl leading-tight font-extrabold tracking-tight">
        {capitalize(subdivisionNames[settings.subdivision])} · {settings.bpm}{" "}
        BPM
      </p>
      <p className="mt-1 flex items-center gap-2 text-sm text-muted">
        {progress && isLevel(settings) && isUnlocked(progress, settings) ? (
          <Stars count={getStars(progress, settings)} />
        ) : (
          "Treino livre"
        )}
        <span>{modeNames[settings.mode]}</span>
      </p>
    </div>
  );
}
