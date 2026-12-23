"use client";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { Stars } from "@/components/stars";
import { useStartLevel } from "@/hooks/use-start-level";
import { capitalize, subdivisionNames } from "@/utils/formatting";
import {
  MAXIMUM_STARS,
  MINIMUM_LEVEL_BARS,
  MINIMUM_PLAYED_PERCENT,
  STAR_SCORES,
  type Level,
  type LevelResult,
} from "@/utils/levels";

const formatLevel = ({ subdivision, bpm }: Level) =>
  `${capitalize(subdivisionNames[subdivision])} a ${bpm} BPM`;

/** The stars of this practice and, with all of them, the level that opened. */
export function LevelResultCard({ result }: { result: LevelResult | null }) {
  if (!result)
    return (
      <p className="text-sm text-muted">
        Treino livre, sem estrelas: este andamento não é uma fase aberta.
      </p>
    );
  const { level, stars, unlockedLevel } = result;
  return (
    <Card className="text-center">
      <p className="font-semibold text-muted">{formatLevel(level)}</p>
      <div className="mt-2">
        <Stars isAnimated count={stars} className="size-14" />
      </div>
      <p className="mt-2 font-semibold">{getMessage(result)}</p>
      {unlockedLevel && <UnlockedLevel level={unlockedLevel} />}
    </Card>
  );
}

function UnlockedLevel({ level }: { level: Level }) {
  const startLevel = useStartLevel();
  return (
    <div
      role="status"
      // After the last star.
      className="mt-4 animate-unlock rounded-2xl bg-brand-soft p-4 [animation-delay:1.4s]"
    >
      <p className="text-xl font-extrabold tracking-tight">Fase liberada!</p>
      <p>{formatLevel(level)}</p>
      <Button
        variant="accent"
        className="mt-3 w-full"
        onClick={() => startLevel(level)}
      >
        Jogar a próxima fase
      </Button>
    </div>
  );
}

function getMessage({ stars, bestStars, problem }: LevelResult): string {
  if (problem === "too-short")
    return `Para ganhar estrelas, toque pelo menos ${MINIMUM_LEVEL_BARS} compassos.`;
  if (problem === "skipped-notes")
    return `Para ganhar estrelas, toque pelo menos ${MINIMUM_PLAYED_PERCENT}% das notas.`;
  if (stars === MAXIMUM_STARS) return "Fase completa!";
  const goal = `Faltou chegar a ${STAR_SCORES[stars]}% das notas no tempo.`;
  return bestStars > stars
    ? `${goal} Seu recorde continua: ${bestStars} de ${MAXIMUM_STARS}.`
    : goal;
}
