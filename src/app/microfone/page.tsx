import type { Metadata } from "next";
import { MicrophoneScreen } from "./_components/microphone-screen";

export const metadata: Metadata = { title: "Ajuste do microfone" };

export default function Page() {
  return <MicrophoneScreen />;
}
