import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import type { PracticeOptions } from "@/audio";
import { ChartsScreen } from "@/app/graficos/_components/charts-screen";
import { GameScreen } from "@/app/treino/_components/game-screen";
import { AppProviders } from "@/components/app-providers";
import { stubCanvas } from "@/test/browser-stubs";
import type { PracticeGrid } from "@/types/practice";

const { push, engine } = vi.hoisted(() => ({
  push: vi.fn(),
  engine: {
    subscribe: () => () => {},
    getMicrophoneState: vi.fn(),
    openMicrophone: vi.fn(),
    startPractice: vi.fn(),
    stopPractice: vi.fn(),
    cancelPractice: vi.fn(),
    getHeardTime: () => 0,
  },
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/audio", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/audio")>()),
  getAudioEngine: () => engine,
}));

const grid: PracticeGrid = {
  startTime: 0,
  bpm: 60,
  subdivision: 3,
  beatsPerBar: 4,
};
const microphone = { active: { deviceId: "", label: "" }, inputs: [] };

async function startPractice(
  Screen: ComponentType = GameScreen,
): Promise<PracticeOptions> {
  render(
    <AppProviders>
      <Screen />
    </AppProviders>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Começar" }));
  await screen.findByRole("button", { name: "Parar" });
  return engine.startPractice.mock.lastCall![0];
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem(
    "treino-guitarra:settings",
    JSON.stringify({ bpm: 60, subdivision: 3 }),
  );
  stubCanvas();
  engine.getMicrophoneState.mockReturnValue(microphone);
  engine.startPractice.mockResolvedValue(grid);
});

test("tells how each note went and counts the ones in time", async () => {
  const { onNote } = await startPractice();
  const play = (...times: number[]) =>
    act(() => times.forEach((time) => onNote?.(time)));

  play(0.005, 1 / 3, 2 / 3);
  expect(screen.getByText("No tempo")).toBeTruthy();
  expect(screen.getByText("combo").parentElement?.textContent).toBe("3combo");

  play(1.09);
  expect(screen.getByText("Atrasada")).toBeTruthy();
  expect(screen.getByText("90 ms")).toBeTruthy();
  expect(screen.queryByText("combo")).toBeNull();

  play(4 / 3 - 0.08);
  expect(screen.getByText("Adiantada")).toBeTruthy();
});

test("the same note is fine in the game and late in the charts", async () => {
  const { onNote } = await startPractice();
  act(() => onNote?.(1 / 3 + 0.045));
  expect(screen.getByText("No tempo")).toBeTruthy();
});

test("the charts page shows the last note in numbers, without the track", async () => {
  const { onNote } = await startPractice(ChartsScreen);
  act(() => onNote?.(1 / 3 + 0.045));
  expect(screen.getByText("+45 ms")).toBeTruthy();
  expect(screen.getByText("Atrasada · 2ª nota da batida")).toBeTruthy();
  expect(screen.queryByRole("img", { name: /Pista de ritmo/ })).toBeNull();
});

test("the charts can record, and the game stays live", async () => {
  const chartsPage = render(
    <AppProviders>
      <ChartsScreen />
    </AppProviders>,
  );
  fireEvent.click(await screen.findByRole("radio", { name: "Gravar" }));
  fireEvent.click(await screen.findByRole("button", { name: "Gravar" }));
  await screen.findByRole("button", { name: "Parar e analisar" });
  expect(engine.startPractice.mock.lastCall![0].mode).toBe("recording");
  // Not in the middle of a recording.
  expect(screen.queryByRole("radio", { name: "Ao vivo" })).toBeNull();
  chartsPage.unmount();

  expect((await startPractice(GameScreen)).mode).toBe("live");
});

test("the tolerance of the charts can be changed, and only there", async () => {
  localStorage.setItem(
    "treino-guitarra:settings",
    JSON.stringify({ bpm: 60, subdivision: 3, chartsTolerancePercent: 14 }),
  );
  const { onNote } = await startPractice(ChartsScreen);
  // Not in the middle of a practice.
  const findMenu = () =>
    screen.queryByRole("button", { name: "Ajustar a tolerância" });
  expect(findMenu()).toBeNull();
  // 47 ms is the limit, instead of 27.
  act(() => onNote?.(1 / 3 + 0.045));
  expect(screen.getByText("No tempo · 2ª nota da batida")).toBeTruthy();

  engine.stopPractice.mockResolvedValue({ grid, noteTimes: [], endTime: 2 });
  fireEvent.click(screen.getByRole("button", { name: "Parar" }));
  await vi.waitFor(() => expect(findMenu()).toBeTruthy());
  fireEvent.click(findMenu()!);
  const slider = await screen.findByRole("slider", { name: "Tolerância" });
  expect(slider.getAttribute("aria-valuetext")).toBe("47 ms");
  fireEvent.click(screen.getByRole("button", { name: "Voltar ao padrão" }));
  await vi.waitFor(() =>
    expect(slider.getAttribute("aria-valuetext")).toBe("27 ms"),
  );
  expect(localStorage.getItem("treino-guitarra:settings")).toContain(
    '"chartsTolerancePercent":8',
  );
});

test("each page has its own tab", async () => {
  await startPractice(ChartsScreen);
  const getTab = (name: string) => screen.getByRole("link", { name });
  expect(getTab("Gráficos").getAttribute("aria-current")).toBe("page");
  expect(getTab("Jogo").getAttribute("aria-current")).toBeNull();
});

test("goes to the summary, saved with its stars", async () => {
  await startPractice();
  engine.stopPractice.mockResolvedValue({
    grid,
    noteTimes: Array.from({ length: 48 }, (_, i) => i / 3),
    endTime: 16,
  });
  fireEvent.click(screen.getByRole("button", { name: "Parar" }));
  await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/resumo"));
  expect(localStorage.getItem("treino-guitarra:progress")).toBe('{"3-60":3}');
});

test("explains when no note was heard, instead of an empty summary", async () => {
  await startPractice();
  engine.stopPractice.mockResolvedValue({ grid, noteTimes: [], endTime: 16 });
  fireEvent.click(screen.getByRole("button", { name: "Parar" }));
  expect(await screen.findByText(/Não ouvi nenhuma nota/)).toBeTruthy();
  expect(push).not.toHaveBeenCalled();
});
