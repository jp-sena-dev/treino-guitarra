"use client";

import { Button } from "@/components/button";
import { PanelCard } from "@/components/panel-card";
import { SegmentedControl } from "@/components/segmented-control";
import { SliderField } from "@/components/slider-field";
import { useChangeSettings } from "@/hooks/use-settings";
import type {
  PracticeSettings,
  PracticeView,
  Subdivision,
} from "@/types/practice";
import {
  capitalize,
  formatCounting,
  formatTolerance,
  subdivisionNames,
} from "@/utils/formatting";
import {
  getViewTolerance,
  MAXIMUM_BPM,
  MINIMUM_BPM,
} from "@/utils/practice-grid";

const bpmSteps = [-5, -1, 1, 5];
const subdivisions: Subdivision[] = [1, 2, 3, 4];

const subdivisionOptions = subdivisions.map((subdivision) => ({
  value: String(subdivision),
  label: capitalize(subdivisionNames[subdivision]),
}));

/** What each one is and how to feel it. */
const subdivisionGuides: Record<Subdivision, string> = {
  1: `Uma nota por tempo, junto com o clique. Conte ${formatCounting(1)}.`,
  2: `Duas notas iguais por tempo. Conte ${formatCounting(2)}: o número cai no clique, e o “e”, bem no meio.`,
  3: `Três notas iguais por tempo. Conte ${formatCounting(3)} e acentue o número. Cuidado para não correr: as três têm o mesmo tamanho.`,
  4: `Quatro notas iguais por tempo. Conte ${formatCounting(4)} e acentue o número.`,
};

export function TempoCard({ settings }: { settings: PracticeSettings }) {
  const changeSettings = useChangeSettings();
  const { bpm, subdivision } = settings;
  const changeBpm = (newBpm: number) =>
    changeSettings({
      bpm: Math.min(MAXIMUM_BPM, Math.max(MINIMUM_BPM, newBpm)),
    });
  const getViewToleranceText = (view: PracticeView) =>
    formatTolerance({
      ...settings,
      tolerancePercent: getViewTolerance(view, settings),
    });
  return (
    <PanelCard title="Andamento">
      <p className="mt-1 text-center text-6xl font-extrabold tracking-tight">
        {bpm} <span className="text-xl font-bold text-muted">BPM</span>
      </p>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {bpmSteps.map((step) => (
          <Button
            key={step}
            variant="secondary"
            className="px-0! text-lg"
            aria-label={`${step < 0 ? "Diminuir" : "Aumentar"} ${Math.abs(step)} BPM`}
            onClick={() => changeBpm(bpm + step)}
          >
            {step < 0 ? "−" : "+"}
            {Math.abs(step)}
          </Button>
        ))}
      </div>
      <div className="mt-4">
        <SliderField
          label="BPM"
          value={bpm}
          minimum={MINIMUM_BPM}
          maximum={MAXIMUM_BPM}
          onValueChange={changeBpm}
        />
      </div>
      <p className="mt-3 mb-1.5 font-semibold">Subdivisão</p>
      <SegmentedControl
        label="Subdivisão"
        value={String(subdivision)}
        options={subdivisionOptions}
        onValueChange={(value) =>
          changeSettings({ subdivision: Number(value) as Subdivision })
        }
      />
      <p className="mt-3">{subdivisionGuides[subdivision]}</p>
      <p className="mt-2 text-sm text-muted">
        No Jogo, vale errar até {getViewToleranceText("game")}. Nos Gráficos, até{" "}
        {getViewToleranceText("charts")}: dá para mudar nos três pontinhos de lá.
        Quanto mais rápido, menor a margem.
      </p>
    </PanelCard>
  );
}
