const MINIMUM_COMBO = 3;

/** Shows up when notes in time come one after the other. */
export function ComboCounter({ combo }: { combo: number }) {
  if (combo < MINIMUM_COMBO) return null;
  return (
    <p
      // Another element for each number, so that every one of them pops.
      key={combo}
      className="animate-pop text-right leading-none font-extrabold text-brand"
    >
      <span className="block text-5xl tracking-tight tabular-nums">
        {combo}
      </span>
      <span className="text-sm">combo</span>
    </p>
  );
}
