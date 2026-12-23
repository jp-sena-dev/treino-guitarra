/** Blinks on every note heard. */
export function HeardNotesIndicator({ count }: { count: number }) {
  return (
    <p className="flex items-center gap-2.5">
      <span
        key={count}
        aria-hidden
        className={`size-4 rounded-full ${count > 0 ? "animate-pop bg-ink" : "bg-line"}`}
      />
      <span>
        Notas ouvidas: <b className="tabular-nums">{count}</b>
      </span>
    </p>
  );
}
