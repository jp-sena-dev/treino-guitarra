import { useEffect, useEffectEvent } from "react";

/** Runs on every frame of the screen, while active. */
export function useAnimationFrame(onFrame: () => void, isActive = true) {
  const runFrame = useEffectEvent(onFrame);
  useEffect(() => {
    if (!isActive) return;
    let frame = requestAnimationFrame(function loop() {
      runFrame();
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [isActive]);
}
