import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { AppProviders } from "@/components/app-providers";
import "./globals.css";

const schibstedGrotesk = Schibsted_Grotesk({
  variable: "--font-schibsted-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Tô no tempo?", template: "%s · Tô no tempo?" },
  description:
    "O metrônomo toca, o microfone escuta sua guitarra e mostra se cada nota veio no tempo.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#0b0a0c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${schibstedGrotesk.variable} antialiased`}>
      <body className="font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
