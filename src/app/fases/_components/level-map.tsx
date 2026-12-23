"use client";

import { LockIcon } from "@/components/icons";
import { PanelCard } from "@/components/panel-card";
import { Stars } from "@/components/stars";
import { useStartLevel } from "@/hooks/use-start-level";
import type { Subdivision } from "@/types/practice";
import { capitalize, subdivisionNames } from "@/utils/formatting";
import {
  getStars,
  isUnlocked,
  LEVEL_BPMS,
  MAXIMUM_STARS,
  type Level,
  type LevelProgress,
} from "@/utils/levels";

/** All the tempos of a subdivision, in the order they open. */
export function LevelMap({
  subdivision,
  progress,
  selectedLevel,
}: {
  subdivision: Subdivision;
  progress: LevelProgress;
  selectedLevel: Level;
}) {
  const startLevel = useStartLevel();
  const levels = LEVEL_BPMS.map((bpm) => ({ subdivision, bpm }));
  const earnedStars = levels.reduce(
    (sum, level) => sum + getStars(progress, level),
    0,
  );
  return (
    <PanelCard
      title={capitalize(subdivisionNames[subdivision])}
      description={`${earnedStars} de ${levels.length * MAXIMUM_STARS} estrelas`}
    >
      <ol className="mt-3 grid grid-cols-4 gap-2">
        {levels.map((level) => {
          const isOpen = isUnlocked(progress, level);
          const isSelected =
            level.bpm === selectedLevel.bpm &&
            level.subdivision === selectedLevel.subdivision;
          return (
            <li key={level.bpm}>
              <button
                type="button"
                disabled={!isOpen}
                aria-current={isOpen && isSelected ? "true" : undefined}
                onClick={() => startLevel(level)}
                className="flex min-h-18 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-transparent bg-soft disabled:cursor-default disabled:bg-transparent disabled:text-muted aria-[current=true]:border-brand"
              >
                <span className="text-xl leading-none font-extrabold">
                  {level.bpm}
                </span>
                {isOpen ? (
                  <Stars count={getStars(progress, level)} />
                ) : (
                  <>
                    <LockIcon className="size-4" />
                    <span className="sr-only">Fechada</span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </PanelCard>
  );
}
