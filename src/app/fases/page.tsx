import type { Metadata } from "next";
import { LevelsScreen } from "./_components/levels-screen";

export const metadata: Metadata = { title: "Fases" };

export default function Page() {
  return <LevelsScreen />;
}
