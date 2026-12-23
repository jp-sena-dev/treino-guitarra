import { useEffect } from "react";

/** Keeps the phone from turning the screen off while the hands are busy. */
export function useWakeLock(isActive: boolean) {
  useEffect(() => {
    if (!isActive || !("wakeLock" in navigator)) return;
    // Refused on low battery, for example: the practice goes on anyway.
    const request = navigator.wakeLock.request("screen").catch(() => null);
    return () => {
      void request.then((lock) => lock?.release());
    };
  }, [isActive]);
}
