import { GROWTH_STAGES, getCatalogPlant } from "./plantCatalog";
import type { GrowthStageId, PlantDefinition } from "./plantCatalog";
import type { GardenPlacement } from "./gardenTypes";

export type GrowthStage = GrowthStageId;
export const GROWTH_STAGE_LABELS: Record<GrowthStage, string> = {
  seed: "Seed",
  sprout: "Sprout",
  mature: "Mature",
  bloom: "Bloom",
};
/** Display only: saved growth still uses the original numeric value and stage IDs. */
export function getGrowthStageLabel(
  plant: PlantDefinition,
  stage: GrowthStage,
): string {
  return stage === "bloom" && plant.finalStageLabel
    ? plant.finalStageLabel
    : GROWTH_STAGE_LABELS[stage];
}

export const WATER_GROWTH_BOOST = 0.22;
export const WATER_COOLDOWN_MS = 1500;
export const MOISTURE_DURATION_SECONDS = 60;
export const MAX_GROWTH_DELTA_SECONDS = 2;
// Illustrative rain gradually refills a dry plant over 45 active seconds.
export const RAIN_MOISTURE_PER_SECOND = 1 / 45;

export function getGrowthStage(growth: number): GrowthStage {
  const progress = Number.isFinite(growth)
    ? Math.max(0, Math.min(1, growth))
    : 0;
  return (
    [...GROWTH_STAGES].reverse().find((stage) => progress >= stage.startsAt)
      ?.stage ?? "seed"
  );
}

/** Advance only the supplied active time; no wall clock or offline catch-up. */
export function growPlacement(
  placement: GardenPlacement,
  deltaSeconds: number,
  raining = false,
): GardenPlacement {
  if (
    !Number.isFinite(deltaSeconds) ||
    deltaSeconds <= 0 ||
    (!raining && placement.moisture <= 0)
  )
    return placement;
  const duration = getCatalogPlant(placement.plantId)?.growth.durationSeconds;
  if (!duration || !Number.isFinite(duration) || duration <= 0)
    return placement;
  const delta = Math.min(MAX_GROWTH_DELTA_SECONDS, deltaSeconds);
  const wetSeconds = raining
    ? delta
    : Math.min(delta, placement.moisture * MOISTURE_DURATION_SECONDS);
  const moisture = raining
    ? Math.min(1, placement.moisture + delta * RAIN_MOISTURE_PER_SECOND)
    : Math.max(0, placement.moisture - delta / MOISTURE_DURATION_SECONDS);
  const growth = Math.min(1, placement.growth + wetSeconds / duration);
  return growth === placement.growth && moisture === placement.moisture
    ? placement
    : { ...placement, growth, moisture };
}

/** Layout history restores poses; surviving plants keep their current vitality. */
export function restoreLayoutWithVitality(
  snapshot: readonly GardenPlacement[],
  current: readonly GardenPlacement[],
): GardenPlacement[] {
  const living = new Map(current.map((placement) => [placement.id, placement]));
  return snapshot.map((placement) => {
    const live = living.get(placement.id);
    return {
      ...placement,
      position: [...placement.position],
      growth:
        live?.plantId === placement.plantId ? live.growth : placement.growth,
      moisture:
        live?.plantId === placement.plantId
          ? live.moisture
          : placement.moisture,
    };
  });
}
