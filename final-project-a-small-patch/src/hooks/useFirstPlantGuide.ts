import { useCallback, useEffect, useState } from "react";
import { useGardenStore } from "../store/useGardenStore";
import {
  advancePlantGuide, freshPlantGuide, rememberPlantGuide, shouldOfferPlantGuide,
} from "../data/firstPlantGuide";

function preferenceStorage() {
  try { return window.localStorage; } catch { return null; }
}

export function useFirstPlantGuide() {
  const [progress, setProgress] = useState(() => ({
    ...freshPlantGuide(), active: shouldOfferPlantGuide(preferenceStorage()),
  }));
  useEffect(() => useGardenStore.subscribe((next, previous) => {
    setProgress((current) => advancePlantGuide(current, next, previous));
  }), []);
  const dismiss = useCallback(() => {
    rememberPlantGuide(preferenceStorage());
    setProgress((current) => ({ ...current, active: false }));
  }, []);
  const restart = useCallback(() => setProgress(freshPlantGuide()), []);
  useEffect(() => {
    if (!progress.complete) return;
    rememberPlantGuide(preferenceStorage());
    const timer = window.setTimeout(dismiss, 4500);
    return () => window.clearTimeout(timer);
  }, [progress.complete, dismiss]);
  return { ...progress, dismiss, restart };
}
