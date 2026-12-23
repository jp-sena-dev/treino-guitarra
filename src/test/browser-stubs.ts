import { vi } from "vitest";

/** What the rhythm track needs and jsdom does not have. */
export function stubCanvas() {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
}
