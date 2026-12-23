import type { Metadata } from "next";
import { ChartsScreen } from "./_components/charts-screen";

export const metadata: Metadata = { title: "Gráficos" };

export default function Page() {
  return <ChartsScreen />;
}
