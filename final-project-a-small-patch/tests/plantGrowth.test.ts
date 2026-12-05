import assert from "node:assert/strict";
import { test } from "node:test";
import { createGardenStore } from "../src/store/useGardenStore.ts";
import {
  createInitialPlacements,
  findOpenPosition,
} from "../src/data/gardenEditing.ts";
import { getCatalogPlant } from "../src/data/plantCatalog.ts";
import {
  getGrowthStage,
  growPlacement,
  WATER_COOLDOWN_MS,
  WATER_GROWTH_BOOST,
} from "../src/data/plantGrowth.ts";

const near = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} ≠ ${expected}`);
function seedGarden() {
  const store = createGardenStore();
  assert.equal(store.getState().addToOpenSpot("golden-flowers"), true);
  return { store, id: store.getState().selectedNodeId! };
}

test("growth stage boundaries match the catalog's four simulation stages", () => {
  for (const [growth, stage] of [
    [0, "seed"],
    [0.199999, "seed"],
    [0.2, "sprout"],
    [0.549999, "sprout"],
    [0.55, "mature"],
    [0.999999, "mature"],
    [1, "bloom"],
  ] as const)
    assert.equal(getGrowthStage(growth), stage);
  assert.equal(getGrowthStage(NaN), "seed");
  assert.equal(getGrowthStage(-1), "seed");
  assert.equal(getGrowthStage(2), "bloom");
});

test("initial plants retain their flowered appearance while newly planted instances begin as dry seeds", () => {
  assert.ok(
    createInitialPlacements().every(
      (plant) => plant.growth === 1 && plant.moisture === 0,
    ),
  );
  const { store, id } = seedGarden();
  const plant = store.getState().placements.find((item) => item.id === id)!;
  assert.equal(plant.growth, 0);
  assert.equal(plant.moisture, 0);
  assert.equal(getGrowthStage(plant.growth), "seed");
});

test("watering boosts only the requested instance and emits exactly one event per successful cooldown", () => {
  const { store, id } = seedGarden();
  const before = store.getState();
  assert.equal(store.getState().waterPlant(id, 0), true);
  let state = store.getState();
  const plant = state.placements.find((item) => item.id === id)!;
  assert.equal(plant.growth, WATER_GROWTH_BOOST);
  assert.equal(plant.moisture, 1);
  assert.equal(state.wateringEvent?.plantId, id);
  assert.equal(state.wateringEvent?.sequence, 1);
  assert.deepEqual(state.wateringEvent?.position, plant.position);
  assert.notEqual(state.wateringEvent?.position, plant.position);
  assert.equal(state.past, before.past);
  assert.equal(state.future, before.future);
  assert.equal(state.cameraView, before.cameraView);
  assert.equal(state.isDrawerOpen, before.isDrawerOpen);
  const event = state.wateringEvent;
  const placements = state.placements;
  assert.equal(store.getState().waterPlant(id, WATER_COOLDOWN_MS - 1), false);
  assert.equal(store.getState().waterPlant(id, -1), false);
  assert.equal(store.getState().waterPlant(id, NaN), false);
  assert.equal(store.getState().waterPlant("missing", 9999), false);
  assert.equal(store.getState().wateringEvent, event);
  assert.equal(store.getState().placements, placements);
  assert.equal(store.getState().waterPlant("coral-flowers", 1), true);
  assert.equal(store.getState().wateringEvent?.sequence, 2);
  assert.equal(store.getState().waterPlant(id, WATER_COOLDOWN_MS), true);
  state = store.getState();
  near(state.placements.find((item) => item.id === id)!.growth, 0.44);
  assert.equal(state.wateringEvent?.sequence, 3);
});

test("watering mode closes inspection, never invokes ground placement, and remains active after watering", () => {
  const { store, id } = seedGarden();
  store.getState().beginWatering();
  assert.deepEqual(store.getState().editingMode, { type: "water" });
  assert.equal(store.getState().selectedNodeId, null);
  assert.equal(store.getState().isDrawerOpen, false);
  const before = store.getState();
  assert.equal(store.getState().placeAt(0, 2.5), false);
  assert.equal(store.getState(), before);
  store.getState().waterPlant(id, 0);
  assert.deepEqual(store.getState().editingMode, { type: "water" });
  assert.equal(store.getState().placements.length, before.placements.length);
  store.getState().cancelEditing();
  assert.deepEqual(store.getState().editingMode, { type: "browse" });
});

test("growth is bounded active time, pauses while dry, and does not announce or add history", () => {
  const { store, id } = seedGarden();
  const dry = store.getState();
  store.getState().advanceGrowth(2);
  assert.equal(store.getState(), dry);
  store.getState().waterPlant(id, 0);
  const watered = store.getState();
  for (const delta of [0, -1, NaN, Infinity]) {
    store.getState().advanceGrowth(delta);
    assert.equal(store.getState(), watered);
  }
  store.getState().advanceGrowth(100000);
  const state = store.getState();
  const plant = state.placements.find((item) => item.id === id)!;
  near(plant.growth, 0.22 + 2 / 90);
  near(plant.moisture, 1 - 2 / 60);
  assert.equal(state.statusMessage, watered.statusMessage);
  assert.equal(state.wateringEvent, watered.wateringEvent);
  assert.equal(state.past, watered.past);
  assert.equal(state.future, watered.future);
  assert.equal(state.cameraView, watered.cameraView);
});

test("growth uses catalog durations and only the wet fraction of an elapsed step", () => {
  for (const initial of createInitialPlacements()) {
    const plant = { ...initial, growth: 0.3, moisture: 0.01 };
    const grown = growPlacement(plant, 2);
    near(
      grown.growth,
      0.3 + 0.6 / getCatalogPlant(plant.plantId)!.growth.durationSeconds,
    );
    assert.equal(grown.moisture, 0);
    assert.equal(growPlacement(grown, 2), grown);
  }
  const initial = {
    ...createInitialPlacements()[1],
    growth: 0.22,
    moisture: 1,
  };
  const oneStep = growPlacement(initial, 2);
  const twoSteps = growPlacement(growPlacement(initial, 1), 1);
  near(oneStep.growth, twoSteps.growth);
  near(oneStep.moisture, twoSteps.moisture);
});

test("plants never regress or die when dry, and watering/growth never exceeds bloom", () => {
  const { store, id } = seedGarden();
  for (let i = 0; i < 6; i++)
    store.getState().waterPlant(id, i * WATER_COOLDOWN_MS);
  assert.equal(
    store.getState().placements.find((item) => item.id === id)!.growth,
    1,
  );
  for (let i = 0; i < 40; i++) store.getState().advanceGrowth(2);
  const plant = store.getState().placements.find((item) => item.id === id)!;
  assert.equal(plant.growth, 1);
  assert.equal(plant.moisture, 0);
  const dry = store.getState();
  store.getState().advanceGrowth(99999);
  assert.equal(store.getState(), dry);
});

test("undo and redo of layout changes preserve live growth and moisture without clearing redo", () => {
  const { store, id } = seedGarden();
  const originalPosition = [
    ...store.getState().placements.find((item) => item.id === id)!.position,
  ];
  const destination = findOpenPosition(
    "golden-flowers",
    store.getState().placements,
  )!;
  store.getState().movePlant(id, destination[0], destination[2]);
  store.getState().waterPlant(id, 0);
  store.getState().advanceGrowth(2);
  const live = store.getState().placements.find((item) => item.id === id)!;
  store.getState().undo();
  let restored = store.getState().placements.find((item) => item.id === id)!;
  assert.deepEqual(restored.position, originalPosition);
  assert.equal(restored.growth, live.growth);
  assert.equal(restored.moisture, live.moisture);
  const future = store.getState().future;
  store.getState().advanceGrowth(1);
  store.getState().waterPlant(id, WATER_COOLDOWN_MS);
  assert.equal(store.getState().future, future);
  assert.equal(store.getState().canRedo, true);
  const grown = store.getState().placements.find((item) => item.id === id)!;
  store.getState().redo();
  restored = store.getState().placements.find((item) => item.id === id)!;
  assert.deepEqual(restored.position, destination);
  assert.equal(restored.growth, grown.growth);
  assert.equal(restored.moisture, grown.moisture);
  store.getState().rotatePlant(id, Math.PI / 4);
  store.getState().advanceGrowth(1);
  const rotatedGrowth = store
    .getState()
    .placements.find((item) => item.id === id)!.growth;
  store.getState().undo();
  assert.equal(
    store.getState().placements.find((item) => item.id === id)!.rotation,
    0,
  );
  assert.equal(
    store.getState().placements.find((item) => item.id === id)!.growth,
    rotatedGrowth,
  );
});

test("undo removal restores that plant's own vitality snapshot and event sequence stays monotonic", () => {
  const { store, id } = seedGarden();
  store.getState().waterPlant(id, 0);
  store.getState().advanceGrowth(2);
  const removed = structuredClone(
    store.getState().placements.find((item) => item.id === id)!,
  );
  store.getState().removePlant(id);
  store.getState().advanceGrowth(2);
  store.getState().undo();
  assert.deepEqual(
    store.getState().placements.find((item) => item.id === id),
    removed,
  );
  store.getState().waterPlant(id, WATER_COOLDOWN_MS);
  assert.equal(store.getState().wateringEvent?.sequence, 2);
});
