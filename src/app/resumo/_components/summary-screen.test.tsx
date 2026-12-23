import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { AppProviders } from "@/components/app-providers";
import { savePractice } from "@/services/practice-results-service";
import type { PracticeView } from "@/types/practice";
import { summarizePractice } from "@/utils/practice-summary";
import { SummaryScreen } from "./summary-screen";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

/** 16 beats of triplets at 60 BPM, all of them late by the same time. */
async function finishPractice(lateMs: number, view: PracticeView = "game") {
  await savePractice({
    view,
    summary: summarizePractice({
      grid: { startTime: 0, bpm: 60, subdivision: 3, beatsPerBar: 4 },
      noteTimes: Array.from({ length: 48 }, (_, i) => i / 3 + lateMs / 1000),
      endTime: 16,
      mode: "live",
      tolerancePercent: 8,
      finishedAt: Date.now(),
    }),
  });
}

const renderScreen = () =>
  render(
    <AppProviders>
      <SummaryScreen />
    </AppProviders>,
  );

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

// Comes first: the storage also keeps a copy in memory, which stays.
test("without a practice, it leads to one", async () => {
  renderScreen();
  expect(await screen.findByText("Nenhum treino por aqui")).toBeTruthy();
});

test("three stars open the next level", async () => {
  await finishPractice(2);
  renderScreen();
  expect(await screen.findByText("Fase liberada!")).toBeTruthy();
  expect(screen.getByText("Tercina a 70 BPM")).toBeTruthy();
  expect(screen.getAllByText("100%").length).toBeGreaterThan(0);
});

test("a practice out of time opens nothing and says what is missing", async () => {
  await finishPractice(60);
  renderScreen();
  expect(await screen.findByText(/Faltou chegar a 80%/)).toBeTruthy();
  expect(screen.queryByText("Fase liberada!")).toBeNull();
  expect(screen.getAllByText("+60 ms").length).toBeGreaterThan(0);
});

test.each([
  ["game", "/treino"],
  ["charts", "/graficos"],
] as const)("practicing again goes back to the same page (%s)", async (view, path) => {
  await finishPractice(2, view);
  renderScreen();
  const link = await screen.findByRole("link", { name: "Treinar de novo" });
  expect(link.getAttribute("href")).toMatch(new RegExp(`^${path}/?$`));
});

test("the chart can be read note by note with the keyboard", async () => {
  await finishPractice(2);
  renderScreen();
  const slider = await screen.findByRole("slider", { name: "Nota a nota" });
  fireEvent.change(slider, { target: { value: "4" } });
  expect(slider.getAttribute("aria-valuetext")).toBe(
    "Compasso 1, batida 2, 2ª nota: +2 ms",
  );
});
