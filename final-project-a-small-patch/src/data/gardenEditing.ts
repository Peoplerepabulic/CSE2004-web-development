import { gardenPlants, gardenZones } from "./gardenData";
import type { GardenPlacement, Vec3 } from "./gardenData";

import { meadowRocks, steppingStones } from "./gardenDecor";

export const MAX_GARDEN_PLANTS = 24;
export const MAX_PLANTS = MAX_GARDEN_PLANTS;
export const HISTORY_LIMIT = 30;
export const GARDEN_BOUNDS = { radiusX: 5, radiusZ: 3.5 };
export const GREENHOUSE_BOUNDS = {
  x: -1.2,
  z: -1.1,
  halfX: 1.6,
  halfZ: 1.3,
  margin: 0.1,
};
export const NURSERY_DECK = {
  x: 2.4,
  z: -0.5,
  halfX: 1.65,
  halfZ: 0.65,
  height: 0.27,
};

export function getGroundHeight(x: number, z: number): number {
  return Math.abs(x - NURSERY_DECK.x) <= NURSERY_DECK.halfX &&
    Math.abs(z - NURSERY_DECK.z) <= NURSERY_DECK.halfZ
    ? NURSERY_DECK.height
    : 0.18;
}

export function getPlantFootprint(plantId: string): number {
  const plant = gardenPlants.find((item) => item.id === plantId);
  return plant?.kind === "tree" ? 0.5 : plant?.kind === "flower" ? 0.3 : 0.24;
}

export function clonePlacements(
  placements: readonly GardenPlacement[],
): GardenPlacement[] {
  return placements.map((placement) => ({
    ...placement,
    position: [...placement.position],
  }));
}

export function createInitialPlacements(): GardenPlacement[] {
  return gardenPlants
    .filter((plant) => plant.starter !== false)
    .map((plant) => {
      const zone = gardenZones.find(
        (candidate) => candidate.id === plant.zoneId,
      )!;
      const x = zone.position[0] + plant.position[0];
      const z = zone.position[2] + plant.position[2];
      return {
        id: plant.id,
        plantId: plant.id,
        position: [x, getGroundHeight(x, z), z],
        rotation: 0,
        growth: 1,
        moisture: 0,
      };
    });
}

export interface PlacementValidation {
  valid: boolean;
  reason: string | null;
}

export function validatePlacement(
  plantId: string,
  x: number,
  z: number,
  placements: readonly GardenPlacement[],
  ignoreId?: string,
  checkProps = true,
): PlacementValidation {
  const invalid = (reason: string): PlacementValidation => ({
    valid: false,
    reason,
  });
  if (!gardenPlants.some((plant) => plant.id === plantId))
    return invalid("Choose a plant from the nursery first.");
  if (!Number.isFinite(x) || !Number.isFinite(z))
    return invalid("Choose a spot on the island.");
  const neighbors = placements.filter((placement) => placement.id !== ignoreId);
  if (neighbors.length >= MAX_GARDEN_PLANTS)
    return invalid(
      "Your garden has room for 24 plants. Remove one to make space.",
    );
  const radius = getPlantFootprint(plantId);
  if (
    Math.hypot(
      x / (GARDEN_BOUNDS.radiusX - radius),
      z / (GARDEN_BOUNDS.radiusZ - radius),
    ) > 1
  )
    return invalid("Keep the plant inside the island edge.");
  // Circle-to-rectangle clearance keeps rounded plant footprints away from
  // the glasshouse walls without unnecessarily excluding its diagonal corners.
  const dx = Math.max(
    0,
    Math.abs(x - GREENHOUSE_BOUNDS.x) - GREENHOUSE_BOUNDS.halfX,
  );
  const dz = Math.max(
    0,
    Math.abs(z - GREENHOUSE_BOUNDS.z) - GREENHOUSE_BOUNDS.halfZ,
  );
  if (Math.hypot(dx, dz) < radius + GREENHOUSE_BOUNDS.margin)
    return invalid("Leave a little room around the greenhouse.");
  if (checkProps) {
    const nearBox = (cx: number, cz: number, halfX: number, halfZ: number) =>
      Math.hypot(Math.max(0, Math.abs(x - cx) - halfX), Math.max(0, Math.abs(z - cz) - halfZ)) < radius + 0.08;
    const nearStone = steppingStones.some(([sx, sz, rx, rz]) =>
      Math.hypot(x - sx, z - sz) < Math.max(rx, rz) + radius + 0.06);
    const nearRock = meadowRocks.some(([rx, rz, size]) =>
      Math.hypot(x - rx, z - rz) < size + radius + 0.08);
    if (nearBox(0.9, 2.52, 0.28, 0.33) || nearBox(1.93, 2.7, 0.5, 0.12)
      || nearBox(-2, -2.72, 2.05, 0.08) || nearBox(-1.2, .945, .59, .76) || nearStone || nearRock)
      return invalid("Leave a little space around the props, rocks and stepping stones.");
  }
  if (
    neighbors.some(
      (placement) =>
        Math.hypot(x - placement.position[0], z - placement.position[2]) <
        radius + getPlantFootprint(placement.plantId) + 0.06,
    )
  )
    return invalid("Leave a little space between plants.");
  return { valid: true, reason: null };
}

/** A deterministic accessible alternative to pointing at the scene. */
export function findOpenPosition(
  plantId: string,
  placements: readonly GardenPlacement[],
  ignoreId?: string,
): Vec3 | null {
  const plant = gardenPlants.find((item) => item.id === plantId);
  if (!plant) return null;
  const zone = gardenZones.find((item) => item.id === plant.zoneId)!;
  const preferredX = zone.position[0] + plant.position[0];
  const preferredZ = zone.position[2] + plant.position[2];
  const candidates: [number, number][] = [[preferredX, preferredZ]];
  for (let column = -10; column <= 10; column++)
    for (let row = -7; row <= 7; row++)
      candidates.push([column * 0.45, row * 0.45]);
  candidates.sort(
    (a, b) =>
      Math.hypot(a[0] - preferredX, a[1] - preferredZ) -
      Math.hypot(b[0] - preferredX, b[1] - preferredZ),
  );
  for (const [x, z] of candidates)
    if (validatePlacement(plantId, x, z, placements, ignoreId).valid)
      return [x, getGroundHeight(x, z), z];
  return null;
}
