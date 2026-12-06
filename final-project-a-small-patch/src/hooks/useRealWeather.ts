import { useEffect, useState, useSyncExternalStore } from "react";
import { fetchCurrentWeather } from "../data/weather";
import { createWeatherController } from "../data/weatherController";
import { useGardenStore } from "../store/useGardenStore";

/** Mount once in App; UI consumers receive this hook's snapshot through props. */
export function useRealWeather() {
  const [controller] = useState(() =>
    createWeatherController({
      getSelection: () => useGardenStore.getState(),
      subscribeSelection: (listener) => useGardenStore.subscribe(listener),
      fetchWeather: fetchCurrentWeather,
      applyReport: (key, report) =>
        useGardenStore.getState().applyLiveAtmosphere(key, {
          timeOfDay: report.timeOfDay,
          weather: report.weather,
          cloudCover: report.cloudCover,
        }),
      resetAtmosphere: () => useGardenStore.getState().resetLiveAtmosphere(),
      isVisible: () => typeof document === "undefined" || !document.hidden,
      isOnline: () => typeof navigator === "undefined" || navigator.onLine,
      subscribeEnvironment: (listener) => {
        document.addEventListener("visibilitychange", listener);
        window.addEventListener("online", listener);
        window.addEventListener("offline", listener);
        return () => {
          document.removeEventListener("visibilitychange", listener);
          window.removeEventListener("online", listener);
          window.removeEventListener("offline", listener);
        };
      },
      now: Date.now,
      setTimer: (callback, delay) => window.setTimeout(callback, delay),
      clearTimer: (timer) => window.clearTimeout(timer as number),
    }),
  );
  const snapshot = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot,
  );
  useEffect(() => {
    controller.start();
    return controller.stop;
  }, [controller]);
  return { ...snapshot, refresh: controller.refresh };
}
