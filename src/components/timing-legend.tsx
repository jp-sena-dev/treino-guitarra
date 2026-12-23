/** What the colors of the notes mean. */
export function TimingLegend() {
  return (
    <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="size-2.5 rounded-full bg-on-time" />
        No tempo
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="size-2.5 rounded-full bg-off-time" />
        Adiantada ou atrasada
      </li>
    </ul>
  );
}
