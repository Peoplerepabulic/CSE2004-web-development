import assert from "node:assert/strict";
import { test } from "node:test";
import { gardenPlants } from "../src/data/gardenData.ts";
import { plantCatalog, getCatalogPlant } from "../src/data/plantCatalog.ts";
import { createInitialPlacements } from "../src/data/gardenEditing.ts";

test("catalog extraction preserves legacy identities and does not leak metadata into saved instances", () => {
  assert.equal(gardenPlants, plantCatalog);
  assert.deepEqual(
    plantCatalog
      .filter((plant) => plant.starter !== false)
      .map((plant) => plant.id),
    [
      "coral-flowers",
      "golden-flowers",
      "violet-flowers",
      "nursery-sage",
      "nursery-coral",
      "nursery-gold",
    ],
  );
  assert.equal(getCatalogPlant("coral-flowers")?.label, "Coral blossom tree");
  assert.equal(getCatalogPlant("missing-seed"), undefined);
  for (const placement of createInitialPlacements()) {
    assert.ok(getCatalogPlant(placement.plantId));
    assert.deepEqual(Object.keys(placement).sort(), [
      "growth",
      "id",
      "moisture",
      "plantId",
      "position",
      "rotation",
    ]);
  }
});

test("growth metadata is explicitly a simulation and has ordered finite stages", () => {
  for (const plant of plantCatalog) {
    assert.equal(plant.growth.kind, "illustrative-simulation");
    assert.ok(
      Number.isFinite(plant.growth.durationSeconds) &&
        plant.growth.durationSeconds > 0,
    );
    assert.deepEqual(
      plant.growth.stages.map((stage) => stage.stage),
      ["seed", "sprout", "mature", "bloom"],
    );
    assert.equal(plant.growth.stages[0].startsAt, 0);
    assert.equal(plant.growth.stages.at(-1)?.startsAt, 1);
    plant.growth.stages.forEach((stage, index, stages) => {
      assert.ok(
        Number.isFinite(stage.scale) && stage.scale > 0 && stage.scale <= 1,
      );
      if (index) assert.ok(stage.startsAt > stages[index - 1].startsAt);
    });
  }
});
