import assert from "node:assert/strict";
import { test } from "node:test";
import { buildOrganicPlant } from "../src/components/canvas/organicPlantGeometry.ts";
import { plantCatalog } from "../src/data/plantCatalog.ts";
import {
  createInitialPlacements,
  getPlantFootprint,
} from "../src/data/gardenEditing.ts";
import {
  validateSavedGarden,
  GARDEN_STORAGE_VERSION,
} from "../src/store/gardenPersistence.ts";
import { ST_LOUIS_LOCATION } from "../src/data/weather.ts";

test("all organic forms have finite, bounded geometry and stay within the existing viewing envelope", () => {
  for (const plant of plantCatalog) {
    for (const flowering of [false, true]) {
      const geometry = buildOrganicPlant(plant.id, flowering);
      const position = geometry.getAttribute("position");
      const normal = geometry.getAttribute("normal");
      const color = geometry.getAttribute("color");
      assert.ok(
        position.count > 0 && position.count < 30000,
        `${plant.id}: vertex budget`,
      );
      assert.equal(position.count, normal.count);
      assert.equal(position.count, color.count);
      for (const attribute of [position, normal, color])
        assert.ok(
          Array.from(attribute.array).every(Number.isFinite),
          `${plant.id}: finite attributes`,
        );
      const bounds = geometry.boundingBox!;
      const maxHeight =
        plant.kind === "tree" ? 2.9 : plant.kind === "flower" ? 1.65 : 0.95;
      const maxRadius =
        plant.kind === "tree"
          ? 1.15
          : plant.kind === "flower"
            ? 0.65
            : plant.id === "feather-fern"
              ? 0.78
              : plant.id === "splitleaf"
                ? 0.61
                : 0.48;
      assert.ok(
        bounds.max.y < maxHeight && bounds.min.y > -0.12,
        `${plant.id}: height envelope`,
      );
      assert.ok(
        Math.max(
          Math.abs(bounds.min.x),
          Math.abs(bounds.max.x),
          Math.abs(bounds.min.z),
          Math.abs(bounds.max.z),
        ) < maxRadius,
        `${plant.id}: lateral envelope`,
      );
      geometry.dispose();
    }
  }
});

test("new visuals leave an existing six-plant save byte-equivalent, including partial growth and rotation", () => {
  const placements = createInitialPlacements().map((plant, index) => ({
    ...plant,
    growth: [0.03, 0.3, 0.7, 1, 0.6, 1][index],
    moisture: index / 6,
    rotation: index * 0.4,
  }));
  const saved = {
    placements,
    timeOfDay: "dusk",
    weather: "clear",
    atmosphereMode: "manual",
    weatherLocation: { ...ST_LOUIS_LOCATION },
    selectedPlantId: "nursery-coral",
  };
  const original = JSON.stringify(saved);
  for (const plant of plantCatalog) buildOrganicPlant(plant.id).dispose();
  assert.ok(validateSavedGarden(saved));
  assert.equal(JSON.stringify(saved), original);
  assert.equal(GARDEN_STORAGE_VERSION, 4);
  assert.deepEqual(
    plantCatalog
      .filter((plant) => plant.starter !== false)
      .map((plant) => getPlantFootprint(plant.id)),
    [0.5, 0.3, 0.3, 0.24, 0.24, 0.24],
  );
});
