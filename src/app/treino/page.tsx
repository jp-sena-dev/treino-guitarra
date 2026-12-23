import type { Metadata } from "next";
import { GameScreen } from "./_components/game-screen";

export const metadata: Metadata = { title: "Jogo" };

export default function Page() {
  return <GameScreen />;
}
