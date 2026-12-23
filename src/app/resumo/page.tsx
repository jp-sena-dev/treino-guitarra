import type { Metadata } from "next";
import { SummaryScreen } from "./_components/summary-screen";

export const metadata: Metadata = { title: "Resumo" };

export default function Page() {
  return <SummaryScreen />;
}
