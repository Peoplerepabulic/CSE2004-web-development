import assert from "node:assert/strict";
import { test } from "node:test";
import { getPlantPersonality } from "../src/data/plantPersonality.ts";
import { createGardenStore } from "../src/store/useGardenStore.ts";

test("visual differences are deterministic, distinct and contained by placement bounds", () => {
  const variants = Array.from({ length: 24 }, (_, i) =>
    getPlantPersonality(`golden-flowers-${i}`),
  );
  assert.ok(new Set(variants.map(JSON.stringify)).size > 20);
  for (let i = 0; i < variants.length; i++) {
    assert.deepEqual(variants[i], getPlantPersonality(`golden-flowers-${i}`));
    assert.ok(variants[i].height >= 0.94 && variants[i].height <= 1);
    assert.ok(variants[i].width >= 0.94 && variants[i].width <= 1);
    assert.ok(Math.abs(variants[i].yaw) <= 0.16);
  }
});

test("plant individuality survives export/import without changing the saved schema", () => {
  const source = createGardenStore();
  source.getState().addToOpenSpot("nursery-sage");
  const saved = source.getState().exportGarden();
  const restored = createGardenStore();
  assert.equal(restored.getState().importGarden(saved), true);
  assert.deepEqual(restored.getState().placements, saved.placements);
  assert.deepEqual(
    restored.getState().placements.map((p) => getPlantPersonality(p.id)),
    saved.placements.map((p) => getPlantPersonality(p.id)),
  );
});
