"use client";

import { countHeard, type TuningRecording } from "@/audio";
import { LoadingMessage } from "@/components/feedback-messages";
import { PanelCard } from "@/components/panel-card";
import { useTuningEvaluation } from "@/hooks/use-microphone-tuning";
import type { PracticeSettings } from "@/types/practice";

/** Louder than this, the soft notes start to disappear in it. */
const NOISY_ROOM_DB = -50;

export function TuningResultCard({
  settings,
  recording,
}: {
  settings: PracticeSettings;
  recording: TuningRecording;
}) {
  const { data: evaluation } = useTuningEvaluation(recording, settings);
  const noiseDb = settings.microphoneTuning?.noiseDb ?? -Infinity;
  if (!evaluation) return <LoadingMessage />;

  const { softNotes, strongNotes, extraCount } = evaluation;
  const playedCount = softNotes.length + strongNotes.length;
  const heardCount = countHeard(evaluation);
  const isNoisy = noiseDb > NOISY_ROOM_DB;
  return (
    <PanelCard title="Resultado">
      <p
        aria-live="polite"
        className="mt-1 text-[2rem] leading-tight font-extrabold tracking-tight"
      >
        Ouvi {heardCount} de {playedCount} notas
      </p>
      <p className="text-muted">
        {extraCount === 0
          ? "Nenhuma nota a mais."
          : extraCount === 1
            ? "Apareceu 1 nota que você não tocou."
            : `Apareceram ${extraCount} notas que você não tocou.`}
      </p>
      <div className="mt-4 space-y-3">
        <NoteRow label="Fracas" notes={softNotes} />
        <NoteRow label="Fortes" notes={strongNotes} />
      </div>
      <p className="mt-4 text-sm text-muted">
        Ruído do ambiente: {isNoisy ? "alto" : "baixo"}.{" "}
        {heardCount < playedCount || extraCount > 0
          ? isNoisy
            ? "Tente num lugar mais silencioso."
            : "Chegue o microfone mais perto das cordas e refaça, ou ajuste na mão."
          : "O ajuste já está salvo."}
      </p>
    </PanelCard>
  );
}

function NoteRow({ label, notes }: { label: string; notes: boolean[] }) {
  const heardCount = notes.filter(Boolean).length;
  return (
    <div className="flex items-center gap-3">
      <span className="w-16 font-semibold">{label}</span>
      <span
        role="img"
        aria-label={`${heardCount} de ${notes.length} ouvidas`}
        className="flex gap-2"
      >
        {notes.map((isHeard, index) => (
          <span
            key={index}
            className={`size-6 rounded-full border-2 ${isHeard ? "border-ink bg-ink" : "border-outline"}`}
          />
        ))}
      </span>
      <span className="ml-auto tabular-nums">
        {heardCount}/{notes.length}
      </span>
    </div>
  );
}
