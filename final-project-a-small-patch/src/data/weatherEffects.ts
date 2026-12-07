import {
  GARDEN_BOUNDS,
  GREENHOUSE_BOUNDS,
  NURSERY_DECK,
  getPlantFootprint,
} from "./gardenEditing";
import type { GardenPlacement, Vec3 } from "./gardenTypes";

export const MAX_RIPPLE_RADIUS = 0.24;
// Conservative circles enclose the rotated stepping stones in IslandBase.
const stones = [
  [1.55, 3.45, 0.43],
  [1.2, 2.95, 0.44],
  [0.85, 2.43, 0.47],
  [0.48, 1.92, 0.43],
  [0.02, 1.46, 0.45],
  [-0.42, 1.04, 0.45],
  [-0.84, 0.66, 0.4],
  [-1.18, 0.32, 0.43],
  [1.04, 1.25, 0.4],
  [1.63, 0.84, 0.43],
  [2.12, 0.33, 0.42],
];

function outsideRectangle(
  x: number,
  z: number,
  cx: number,
  cz: number,
  halfX: number,
  halfZ: number,
  radius: number,
) {
  return (
    Math.hypot(
      Math.max(0, Math.abs(x - cx) - halfX),
      Math.max(0, Math.abs(z - cz) - halfZ),
    ) > radius
  );
}

/** Keep the complete expanding ring on unobstructed grass, not only its center. */
export function isOpenRainGround(
  x: number,
  z: number,
  placements: readonly GardenPlacement[],
  radius = MAX_RIPPLE_RADIUS,
) {
  if (![x, z, radius].every(Number.isFinite) || radius < 0) return false;
  if (
    Math.hypot(
      x / (GARDEN_BOUNDS.radiusX - radius),
      z / (GARDEN_BOUNDS.radiusZ - radius),
    ) >= 1
  )
    return false;
  if (
    !outsideRectangle(
      x,
      z,
      GREENHOUSE_BOUNDS.x,
      GREENHOUSE_BOUNDS.z,
      GREENHOUSE_BOUNDS.halfX + 0.12,
      GREENHOUSE_BOUNDS.halfZ + 0.12,
      radius,
    )
  )
    return false;
  if (!outsideRectangle(x, z, -1.2, 0.43, 0.6, 0.3, radius)) return false;
  if (
    !outsideRectangle(
      x,
      z,
      NURSERY_DECK.x,
      NURSERY_DECK.z,
      NURSERY_DECK.halfX,
      NURSERY_DECK.halfZ,
      radius,
    )
  )
    return false;
  if (!outsideRectangle(x, z, -2, -2.72, 2.05, 0.12, radius)) return false;
  // Raised flowerbed, nursery pot, welcome sign and mailbox.
  if (
    Math.hypot((x + 2.9) / (1.82 + radius), (z - 1.75) / (1.42 + radius)) <= 1
  )
    return false;
  if (
    [
      [3.95, 0.22, 0.38],
      [1.93, 2.7, 0.58],
      [0.9, 2.52, 0.46],
    ].some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) <= r + radius)
  )
    return false;
  if (stones.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) <= r + radius))
    return false;
  return !placements.some(
    (plant) =>
      Math.hypot(x - plant.position[0], z - plant.position[2]) <=
      getPlantFootprint(plant.plantId) + 0.12 + radius,
  );
}

export function buildRippleSites(
  placements: readonly GardenPlacement[],
  count: number,
): Vec3[] {
  const result: Vec3[] = [];
  const limit = Math.max(0, Math.min(64, Math.floor(count)));
  for (let i = 0; i < 720 && result.length < limit; i++) {
    const angle = i * 2.3999632297;
    const radius = Math.sqrt(((i * 0.754877666) % 1) * 0.94);
    const x = Math.cos(angle) * radius * GARDEN_BOUNDS.radiusX;
    const z = Math.sin(angle) * radius * GARDEN_BOUNDS.radiusZ;
    if (!isOpenRainGround(x, z, placements)) continue;
    if (result.some((site) => Math.hypot(x - site[0], z - site[2]) < 0.43))
      continue;
    const raisedGrass = Math.hypot((x + 1.3) / 3.7, (z + 0.35) / 2.7) < 1;
    result.push([x, raisedGrass ? 0.197 : 0.188, z]);
  }
  return result;
}

export function cloudDensity(
  weather: "clear" | "rain",
  cloudCover: number | null,
  mobile: boolean,
) {
  const cover =
    cloudCover !== null && Number.isFinite(cloudCover)
      ? Math.max(0, Math.min(100, cloudCover)) / 100
      : 0.22;
  const density = weather === "rain" ? Math.max(0.76, cover) : cover;
  const desktopCount = density === 0 ? 0 : 3 + Math.floor(density * 2);
  return {
    density,
    count: mobile ? Math.floor(desktopCount / 2) : desktopCount,
  };
}

/** Fade foreground clouds near the island's sightline, independent of orbit angle. */
export function cloudSightlineOpacity(center: Vec3, camera: Vec3) {
  const direction = [-camera[0], 0.7 - camera[1], -camera[2]];
  const lengthSquared = direction.reduce(
    (sum, value) => sum + value * value,
    0,
  );
  if (!lengthSquared) return 1;
  const toCloud = center.map((value, i) => value - camera[i]);
  const t =
    toCloud.reduce((sum, value, i) => sum + value * direction[i], 0) /
    lengthSquared;
  if (t >= 1.12 || t <= 0) return 1;
  const distance = Math.hypot(
    ...toCloud.map((value, i) => value - direction[i] * t),
  );
  const side = Math.max(0, Math.min(1, (distance - 3.1) / 2.2));
  const behind = Math.max(0, Math.min(1, (t - 0.98) / 0.14));
  return Math.max(side * side * (3 - 2 * side), behind);
}

export function weatherFrameDelta(
  delta: number,
  active: boolean,
  reduced: boolean,
) {
  return active && !reduced && Number.isFinite(delta)
    ? Math.min(0.05, Math.max(0, delta))
    : 0;
}
