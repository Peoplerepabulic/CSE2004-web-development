import assert from "node:assert/strict";
import { test } from "node:test";
import { plantCatalog, GROWTH_STAGES } from "../src/data/plantCatalog.ts";
import {
  getPlantRenderScale,
  getPlantVisualHeight,
} from "../src/data/plantAppearance.ts";
import { buildOrganicPlant } from "../src/components/canvas/organicPlantGeometry.ts";
import { meadowRocks, steppingStones } from "../src/data/gardenDecor.ts";
import { isOpenRainGround } from "../src/data/weatherEffects.ts";

test("all catalog forms receive the same additional 1.6x presentation scale without altering catalog data", () => {
  const before = JSON.stringify(plantCatalog);
  for (const plant of plantCatalog) {
    const previous = plant.scale * (plant.kind === "seedling" ? 1.6 : 1);
    assert.equal(getPlantRenderScale(plant), previous * 1.6);
    for (const { stage } of GROWTH_STAGES)
      assert.ok(
        Number.isFinite(getPlantVisualHeight(plant, stage)) &&
          getPlantVisualHeight(plant, stage) > 0,
      );
    for (const flowering of [false, true]) {
      const geometry = buildOrganicPlant(plant.id, flowering);
      const actualTop =
        (geometry.boundingBox!.max.y + (plant.kind === "seedling" ? 0.5 : 0)) *
        getPlantRenderScale(plant);
      assert.ok(
        getPlantVisualHeight(plant, flowering ? "bloom" : "mature") >=
          actualTop,
        `${plant.id} label and watering height must clear the scaled model`,
      );
      geometry.dispose();
    }
  }
  assert.equal(JSON.stringify(plantCatalog), before);
});

test("rain ripples do not appear through the stepping stones or new meadow rocks", () => {
  for (const [x, z] of [...steppingStones, ...meadowRocks])
    assert.equal(isOpenRainGround(x, z, [], 0.02), false);
});
