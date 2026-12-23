import type { PracticeFeedback } from "@/hooks/use-practice";
import { formatMs, timingNames } from "@/utils/formatting";

/** How the last note went, large enough to read with the guitar in hand. */
export function NoteFeedback({
  feedback,
  placeholder,
}: {
  feedback: PracticeFeedback | null;
  placeholder: string;
}) {
  const timing = feedback?.lastHit?.timing;
  const title = timing ? timingNames[timing] : feedback && "Fora do lugar";
  const markClassName = !timing
    ? "bg-outline"
    : timing === "on-time"
      ? "bg-on-time"
      : "bg-off-time";
  return (
    <p className="flex min-h-14 items-center justify-center gap-3 text-center">
      {title ? (
        <>
          <span
            aria-hidden
            className={`size-6 shrink-0 rounded-full ${markClassName}`}
          />
          <span className="text-[2rem] leading-none font-extrabold tracking-tight">
            {title}
          </span>
          {feedback?.lastHit && (
            <span className="text-xl font-semibold text-muted tabular-nums">
              {formatMs(feedback.lastHit.deviationMs)}
            </span>
          )}
        </>
      ) : (
        <span className="text-muted">{placeholder}</span>
      )}
    </p>
  );
}
