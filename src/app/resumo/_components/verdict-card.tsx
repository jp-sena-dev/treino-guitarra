import { Card } from "@/components/card";
import {
  capitalize,
  formatMs,
  formatSignedMs,
  formatTolerance,
  modeNames,
  subdivisionNames,
} from "@/utils/formatting";
import { getVerdict } from "@/utils/practice-feedback";
import type { PracticeSummary } from "@/utils/practice-summary";

export function VerdictCard({ summary }: { summary: PracticeSummary }) {
  const { title, tendency, regularity } = getVerdict(summary);
  const { bpm, subdivision, mode, notes, expectedCount } = summary;
  const figures = [
    { term: "Média", value: formatSignedMs(summary.meanMs) },
    { term: "Variação", value: formatMs(summary.variationMs) },
    { term: "Notas ouvidas", value: `${notes.length} de ${expectedCount}` },
    {
      term: "Perdidas / a mais",
      value: `${summary.missedCount} / ${summary.extraCount}`,
    },
  ];
  return (
    <Card>
      <p className="text-sm text-muted">
        {capitalize(subdivisionNames[subdivision])} · {bpm} BPM ·{" "}
        {modeNames[mode]}
      </p>
      <p className="mt-1 text-7xl leading-none font-extrabold tracking-tight">
        {summary.scorePercent}%
      </p>
      <p className="mt-1 text-muted">
        das notas no tempo (erro de até {formatTolerance(summary)})
      </p>
      <h2 className="mt-4 text-[1.625rem] leading-tight font-extrabold tracking-tight">
        {title}
      </h2>
      <p className="mt-1">
        {tendency}. {regularity}.
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-2">
        {figures.map(({ term, value }) => (
          <div key={term} className="rounded-2xl bg-soft p-3.5">
            <dt className="text-sm text-muted">{term}</dt>
            <dd className="text-xl font-extrabold tracking-tight">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
