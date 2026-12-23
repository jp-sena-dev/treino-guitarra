import type { PracticeView } from "@/types/practice";

/** Each way of practicing has its own page. */
export const practicePaths: Record<PracticeView, string> = {
  game: "/treino",
  charts: "/graficos",
};
