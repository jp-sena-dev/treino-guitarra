import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  getAudioEngine,
  MAXIMUM_RECORDING_SECONDS,
  type PracticeResult,
} from "@/audio";
import type { PracticeSettings, PracticeView } from "@/types/practice";
import { BEATS_PER_BAR, getViewTolerance } from "@/utils/practice-grid";
import { summarizePractice } from "@/utils/practice-summary";
import { RhythmGame, type TargetHit } from "@/utils/rhythm-game";
import { getMicrophoneErrorMessage, useMicrophone } from "./use-microphone";
import { useSavePractice } from "./use-practice-results";
import { useWakeLock } from "./use-wake-lock";

export type PracticeStatus = "idle" | "starting" | "running" | "finishing";

const MISSED_NOTES_CHECK_MS = 50;

export interface PracticeFeedback {
  /** Null when the last note was between two places. */
  lastHit: TargetHit | null;
  combo: number;
  /** Oldest first. */
  recentHits: TargetHit[];
}

const getFeedback = (
  game: RhythmGame,
  lastHit: TargetHit | null,
): PracticeFeedback => ({
  lastHit,
  combo: game.combo,
  recentHits: game.getRecentHits(),
});

/** Runs a practice from the first click to the summary. */
export function usePractice(settings: PracticeSettings, view: PracticeView) {
  const router = useRouter();
  const savePractice = useSavePractice();
  const { active: activeMicrophone } = useMicrophone();
  const [status, setStatus] = useState<PracticeStatus>("idle");
  const [game, setGame] = useState<RhythmGame | null>(null);
  const [feedback, setFeedback] = useState<PracticeFeedback | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const isRunning = status === "running";
  const tolerancePercent = getViewTolerance(view, settings);

  useWakeLock(isRunning);
  // Leaving the screen stops everything, without a summary.
  useEffect(() => () => getAudioEngine().cancelPractice(), []);

  useEffect(() => {
    if (!isRunning || !game || settings.mode !== "live") return;
    const timer = setInterval(() => {
      const comboBefore = game.combo;
      game.checkMissedNotes(getAudioEngine().getHeardTime());
      if (game.combo !== comboBefore)
        setFeedback(getFeedback(game, null));
    }, MISSED_NOTES_CHECK_MS);
    return () => clearInterval(timer);
  }, [isRunning, game, settings.mode]);

  async function start() {
    const engine = getAudioEngine();
    const latencyMs = settings.calibration?.latencyMs ?? null;
    let newGame: RhythmGame | null = null;
    setMessage(null);
    setFeedback(null);
    setStatus("starting");
    try {
      await engine.openMicrophone(settings.inputDeviceId);
      const grid = await engine.startPractice({
        ...settings,
        beatsPerBar: BEATS_PER_BAR,
        latencyMs,
        onNote: (time) => {
          if (!newGame) return;
          const lastHit = newGame.addNote(time, performance.now());
          // Before the first beat there is nothing to say yet.
          if (lastHit || time > newGame.grid.startTime)
            setFeedback(getFeedback(newGame, lastHit));
        },
        onRecordingFull: () => {
          setMessage(
            `A gravação chegou ao limite de ${MAXIMUM_RECORDING_SECONDS / 60} minutos.`,
          );
          void finish();
        },
      });
      newGame = new RhythmGame(grid, latencyMs ?? 0, tolerancePercent);
      setGame(newGame);
      setStatus("running");
    } catch (error) {
      setMessage(getMicrophoneErrorMessage(error));
      setStatus("idle");
    }
  }

  async function finish() {
    setStatus("finishing");
    const result = await getAudioEngine().stopPractice();
    if (!result) return;
    setGame(null);
    setFeedback(null);
    if (await saveResult(result)) router.push("/resumo");
    else setStatus("idle");
  }

  async function saveResult(result: PracticeResult): Promise<boolean> {
    const summary = summarizePractice({
      ...result,
      mode: settings.mode,
      tolerancePercent,
      finishedAt: Date.now(),
    });
    if (summary.notes.length === 0) {
      setMessage(
        "Não ouvi nenhuma nota depois da contagem. Se você tocou, ajuste o microfone na tela Configurar.",
      );
      return false;
    }
    await savePractice.mutateAsync({ summary, view });
    return true;
  }

  const hasLostMicrophone = isRunning && !activeMicrophone;
  return {
    status,
    game,
    feedback,
    message: hasLostMicrophone
      ? "O microfone foi desconectado. Pare e comece de novo."
      : message,
    start,
    finish,
  };
}
