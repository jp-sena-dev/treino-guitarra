const TURN_MS = 30;

/** Goes through a long list in short turns, so the page keeps responding. */
export async function workInTurns<Item>(
  items: Iterable<Item>,
  work: (item: Item) => void,
) {
  let turnEnd = performance.now() + TURN_MS;
  for (const item of items) {
    work(item);
    if (performance.now() < turnEnd) continue;
    await new Promise((resolve) => setTimeout(resolve));
    turnEnd = performance.now() + TURN_MS;
  }
}
