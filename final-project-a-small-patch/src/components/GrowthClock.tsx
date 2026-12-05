import { useEffect } from "react";
import { useGardenStore } from "../store/useGardenStore";

/** One clock for the garden. Hidden time never becomes catch-up growth. */
export function GrowthClock() {
  const active = useGardenStore(
    (state) =>
      (state.weather === "rain" && state.placements.length > 0) ||
      state.placements.some((plant) => plant.moisture > 0),
  );

  useEffect(() => {
    if (!active) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    let previous = 0;
    const stop = () => {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
    };
    const syncVisibility = () => {
      stop();
      if (document.hidden) return;
      previous = performance.now();
      timer = setInterval(() => {
        const now = performance.now();
        const elapsed = Math.min(2, Math.max(0, (now - previous) / 1000));
        previous = now;
        if (!document.hidden) useGardenStore.getState().advanceGrowth(elapsed);
      }, 1000);
    };
    document.addEventListener("visibilitychange", syncVisibility);
    syncVisibility();
    return () => {
      stop();
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, [active]);
  return null;
}
