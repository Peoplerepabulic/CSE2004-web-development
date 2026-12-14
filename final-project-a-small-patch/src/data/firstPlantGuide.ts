import type { GardenStore } from "../store/useGardenStore";
import { GARDEN_STORAGE_KEY } from "../store/gardenPersistence";

export const GUIDE_STORAGE_KEY = "a-small-patch:first-plant-guide:v1";
type PreferenceStorage = Pick<Storage, "getItem" | "setItem">;
export interface PlantGuideProgress {
  active: boolean;
  plantedId: string | null;
  complete: boolean;
}
export const freshPlantGuide = (): PlantGuideProgress => ({
  active: true, plantedId: null, complete: false,
});

/** An existing or unreadable garden is never treated as a new visitor. */
export function shouldOfferPlantGuide(storage: PreferenceStorage | null): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(GUIDE_STORAGE_KEY) === null &&
      storage.getItem(GARDEN_STORAGE_KEY) === null;
  } catch {
    return false;
  }
}

export function rememberPlantGuide(storage: PreferenceStorage | null) {
  try { storage?.setItem(GUIDE_STORAGE_KEY, "seen"); } catch {
    // A blocked preference must never interrupt planting or overwrite a save.
  }
}

type GuideGarden = Pick<GardenStore, "placements" | "plantingEvent" | "wateringEvent">;

/** Observe successful actions only. Undo/import/growth cannot fake a new planting. */
export function advancePlantGuide(
  progress: PlantGuideProgress,
  next: GuideGarden,
  previous: GuideGarden,
): PlantGuideProgress {
  if (!progress.active || progress.complete) return progress;
  let plantedId = progress.plantedId;
  const event = next.plantingEvent;
  if (event && event !== previous.plantingEvent &&
      !previous.placements.some((plant) => plant.id === event.plantId) &&
      next.placements.some((plant) => plant.id === event.plantId)) {
    plantedId = event.plantId;
  }
  const plant = next.placements.find((item) => item.id === plantedId);
  if (!plant) plantedId = null;
  const was = previous.placements.find((item) => item.id === plantedId);
  const watered = Boolean(plant && next.wateringEvent &&
    next.wateringEvent !== previous.wateringEvent &&
    (next.wateringEvent.plantId === plantedId ||
      (was && plant.moisture > was.moisture)));
  if (plantedId === progress.plantedId && !watered) return progress;
  return { ...progress, plantedId, complete: watered };
}
