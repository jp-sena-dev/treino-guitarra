"use client";

import { Popover } from "radix-ui";
import { Button } from "@/components/button";
import { MoreIcon } from "@/components/icons";
import { SliderField } from "@/components/slider-field";
import { useChangeSettings } from "@/hooks/use-settings";
import { formatMs, formatTolerance } from "@/utils/formatting";
import {
  CHARTS_TOLERANCE_RANGE,
  getUsualToleranceMs,
  PRECISE_TOLERANCE_PERCENT,
  type JudgedTempo,
} from "@/utils/practice-grid";

/** How far off a note can be in the charts, for whoever wants it easier. */
export function ToleranceMenu({ tempo }: { tempo: JudgedTempo }) {
  const changeSettings = useChangeSettings();
  const { bpm, tolerancePercent } = tempo;
  const changeTolerance = (chartsTolerancePercent: number) =>
    changeSettings({ chartsTolerancePercent });

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label="Ajustar a tolerância"
        className="grid size-11 cursor-pointer place-items-center rounded-full hover:bg-soft"
      >
        <MoreIcon />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          collisionPadding={16}
          aria-label="Tolerância"
          className="z-40 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-4 shadow-xl"
        >
          <SliderField
            label="Tolerância"
            value={tolerancePercent}
            valueLabel={formatMs(getUsualToleranceMs(tempo))}
            minimum={CHARTS_TOLERANCE_RANGE.minimum}
            maximum={CHARTS_TOLERANCE_RANGE.maximum}
            hint={`A ${bpm} BPM, vale errar até ${formatTolerance(tempo)}. Se você mudar o BPM, a margem acompanha.`}
            onValueChange={changeTolerance}
          />
          {tolerancePercent !== PRECISE_TOLERANCE_PERCENT && (
            <Button
              variant="text"
              className="mt-1"
              onClick={() => changeTolerance(PRECISE_TOLERANCE_PERCENT)}
            >
              Voltar ao padrão
            </Button>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
