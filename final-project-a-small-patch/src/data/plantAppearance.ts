import type { GrowthStageId, PlantDefinition } from "./plantCatalog";

/** Presentation scale only: never change catalog identity or persisted footprints. */
export const PLANT_DISPLAY_MULTIPLIER = 1.6;

export function getPlantRenderScale(plant: PlantDefinition) {
  const originalScale = plant.scale * (plant.kind === "seedling" ? 1.6 : 1);
  return originalScale * PLANT_DISPLAY_MULTIPLIER;
}

/** Conservative top of the visible form, used by labels, picking and watering. */
export function getPlantVisualHeight(
  plant: PlantDefinition,
  stage: GrowthStageId,
) {
  const height =
    stage === "seed"
      ? plant.kind === "seedling"
        ? 0.62
        : 0.24
      : stage === "sprout"
        ? plant.kind === "seedling"
          ? 1.15
          : plant.kind === "tree"
            ? 0.95
            : 0.72
        : {
            "coral-flowers": 2.85,
            "golden-flowers": 1.2,
            "violet-flowers": 1.55,
            "nursery-sage": 1.4,
            "nursery-coral": 1.25,
            "nursery-gold": 0.9,
            "mist-willow": 2.85,
            "ivory-bells": 1.6,
            "feather-fern": 1.35,
            "mist-pine": 2.9,
            "dusk-hydrangea": 1.65,
            splitleaf: 1.5,
          }[plant.id];
  return height * getPlantRenderScale(plant);
}
