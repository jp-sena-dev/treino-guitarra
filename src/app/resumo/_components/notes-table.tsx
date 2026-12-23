import { formatSignedMs } from "@/utils/formatting";
import {
  describeNotePlace,
  type PracticeSummary,
} from "@/utils/practice-summary";

/** The same numbers as the charts, for whoever prefers to read them. */
export function NotesTable({ summary }: { summary: PracticeSummary }) {
  return (
    <details className="rounded-[1.375rem] bg-soft px-5">
      <summary className="flex min-h-13 cursor-pointer items-center justify-between font-bold">
        Ver as notas em tabela
        <span aria-hidden>+</span>
      </summary>
      <div className="max-h-96 overflow-y-auto pb-4">
        <table className="w-full text-sm tabular-nums">
          <thead className="text-left text-muted">
            <tr className="[&>th]:py-2 [&>th]:font-semibold">
              <th scope="col">Nota</th>
              <th scope="col" className="text-right">
                Desvio
              </th>
            </tr>
          </thead>
          <tbody>
            {summary.notes.map(({ slot, deviationMs }) => (
              <tr key={slot} className="border-t border-line [&>td]:py-2">
                <td>{describeNotePlace(slot, summary)}</td>
                <td className="text-right">{formatSignedMs(deviationMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
