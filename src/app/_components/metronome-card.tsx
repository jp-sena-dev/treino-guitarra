"use client";

import { getAudioEngine } from "@/audio";
import { PanelCard } from "@/components/panel-card";
import { SegmentedControl } from "@/components/segmented-control";
import { SwitchField } from "@/components/switch-field";
import { useChangeSettings } from "@/hooks/use-settings";
import type {
  ClickPattern,
  ClickSound,
  PracticeSettings,
} from "@/types/practice";
import { BEATS_PER_BAR } from "@/utils/practice-grid";

const soundOptions: { value: ClickSound; label: string }[] = [
  { value: "woodblock", label: "Madeira" },
  { value: "click", label: "Clique" },
  { value: "soft", label: "Suave" },
];

const patternOptions: { value: ClickPattern; label: string }[] = [
  { value: "notes", label: "Cada nota" },
  { value: "beats", label: "Cada tempo" },
  { value: "backbeat", label: "Só 2 e 4" },
  { value: "gaps", label: "Com pausas" },
];

const patternDescriptions: Record<ClickPattern, string> = {
  notes:
    "Forte no tempo e fraco nas outras notas. Bom para aprender a subdivisão.",
  beats: "O clique marca os tempos, e a subdivisão fica por sua conta.",
  backbeat: "O clique cai onde bate a caixa da bateria. O 1 é com você.",
  gaps: "Um compasso com clique e um em silêncio, para testar seu tempo interno.",
};

type MetronomeSettings = Pick<
  PracticeSettings,
  "clickSound" | "accentFirstBeat" | "clickPattern"
>;

export function MetronomeCard({ settings }: { settings: PracticeSettings }) {
  const { clickSound, accentFirstBeat, clickPattern, output } = settings;
  const changeSettings = useChangeSettings();

  /** Every change plays one bar, to hear what was chosen. */
  function changeAndPlay(changes: Partial<MetronomeSettings>) {
    changeSettings(changes);
    void getAudioEngine().previewClick({
      ...settings,
      beatsPerBar: BEATS_PER_BAR,
      ...changes,
    });
  }

  return (
    <PanelCard title="Metrônomo">
      <div className="mt-3 space-y-3">
        <SegmentedControl
          label="Som do metrônomo"
          value={clickSound}
          options={soundOptions}
          onValueChange={(newSound) => changeAndPlay({ clickSound: newSound })}
        />
        <SwitchField
          label="Acentuar o primeiro tempo"
          hint="Deixa o começo do compasso mais agudo."
          isOn={accentFirstBeat}
          onChange={(isOn) => changeAndPlay({ accentFirstBeat: isOn })}
        />
        <div>
          <p className="mb-1.5 font-semibold">Onde o clique toca</p>
          <SegmentedControl
            label="Onde o clique toca"
            value={clickPattern}
            options={patternOptions}
            onValueChange={(newPattern) =>
              changeAndPlay({ clickPattern: newPattern })
            }
          />
          <p className="mt-3 text-sm text-muted">
            {patternDescriptions[clickPattern]}
            {clickPattern === "notes" &&
              output === "speaker" &&
              " Use fone: no alto-falante, o clique em cima de cada nota pode esconder algumas."}
          </p>
        </div>
      </div>
    </PanelCard>
  );
}
