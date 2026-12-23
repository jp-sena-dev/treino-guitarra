import { MAXIMUM_STARS } from "@/utils/levels";
import { StarIcon } from "./icons";

export function Stars({
  count,
  isAnimated = false,
  className = "size-4",
}: {
  count: number;
  /** Makes the earned ones show up one after the other. */
  isAnimated?: boolean;
  /** Size of each star. */
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label={`${count} de ${MAXIMUM_STARS} estrelas`}
      className="inline-flex gap-0.5"
    >
      {Array.from({ length: MAXIMUM_STARS }, (_, index) => {
        const isEarned = index < count;
        return (
          <span key={index} className="relative">
            <StarIcon className={`${className} text-line`} />
            {isEarned && (
              <StarIcon
                className={`${className} absolute inset-0 text-brand ${isAnimated ? "animate-star" : ""}`}
                style={{ animationDelay: `${0.3 + index * 0.35}s` }}
              />
            )}
          </span>
        );
      })}
    </span>
  );
}
