import assert from "node:assert/strict";
import test from "node:test";
import {
  advancePlantGuide,
  freshPlantGuide,
  GUIDE_STORAGE_KEY,
  rememberPlantGuide,
  shouldOfferPlantGuide,
} from "../src/data/firstPlantGuide";
import type { PlantGuideProgress } from "../src/data/firstPlantGuide";
import { findOpenPosition } from "../src/data/gardenEditing";
import { createGardenStore } from "../src/store/useGardenStore";
import { GARDEN_STORAGE_KEY } from "../src/store/gardenPersistence";

class MemoryStorage {
  values = new Map<string, string>();
  writes: string[] = [];
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) {
    this.writes.push(key);
    this.values.set(key, value);
  }
  removeItem(key: string) { this.values.delete(key); }
}

function watchGuide(
  store: ReturnType<typeof createGardenStore>,
  initial: PlantGuideProgress = freshPlantGuide(),
) {
  let progress = initial;
  const stop = store.subscribe((next, previous) => {
    progress = advancePlantGuide(progress, next, previous);
  });
  return { read: () => progress, stop };
}

function plantInOpenSpot(store: ReturnType<typeof createGardenStore>) {
  assert.equal(store.getState().addToOpenSpot("ivory-bells"), true);
  const id = store.getState().plantingEvent?.plantId;
  assert.ok(id);
  return id;
}

test("the guide is automatically offered only on a readable, unused device", () => {
  const storage = new MemoryStorage();
  assert.equal(shouldOfferPlantGuide(storage), true);
  assert.deepEqual(storage.writes, []);
  rememberPlantGuide(storage);
  assert.equal(shouldOfferPlantGuide(storage), false);
  assert.equal(shouldOfferPlantGuide(null), false);
  assert.equal(shouldOfferPlantGuide({
    getItem: () => { throw new Error("Storage blocked"); },
    setItem: () => {},
  }), false);
});

test("existing saves, including damaged or older saves, suppress the automatic guide without rewriting them", () => {
  const storage = new MemoryStorage();
  const saved = createGardenStore(storage);
  saved.getState().setTimeOfDay("night");
  const currentSave = storage.getItem(GARDEN_STORAGE_KEY)!;
  for (const raw of [currentSave, '{"version":1,"state":{}}', "{damaged", ""]) {
    storage.values.set(GARDEN_STORAGE_KEY, raw);
    storage.writes = [];
    assert.equal(shouldOfferPlantGuide(storage), false);
    assert.equal(storage.getItem(GARDEN_STORAGE_KEY), raw);
    assert.deepEqual(storage.writes, []);
  }
});

test("remembering or dismissing the guide writes only its independent preference and tolerates blocked writes", () => {
  const storage = new MemoryStorage();
  const store = createGardenStore(storage);
  plantInOpenSpot(store);
  const gardenBefore = storage.getItem(GARDEN_STORAGE_KEY);
  storage.writes = [];
  rememberPlantGuide(storage);
  assert.deepEqual(storage.writes, [GUIDE_STORAGE_KEY]);
  assert.equal(storage.getItem(GARDEN_STORAGE_KEY), gardenBefore);
  assert.deepEqual(createGardenStore(storage).getState().placements, store.getState().placements);
  assert.doesNotThrow(() => rememberPlantGuide(null));
  assert.doesNotThrow(() => rememberPlantGuide({
    getItem: () => null,
    setItem: () => { throw new Error("Quota exceeded"); },
  }));
});

test("choosing a seed and invalid terrain do not advance the guide; successful planting and watering do", (t) => {
  const store = createGardenStore();
  const guide = watchGuide(store);
  t.after(guide.stop);
  store.getState().beginPlanting("ivory-bells");
  assert.equal(guide.read().plantedId, null);
  assert.equal(store.getState().placeAt(100, 100), false);
  assert.equal(guide.read().plantedId, null);
  const spot = findOpenPosition("ivory-bells", store.getState().placements);
  assert.ok(spot);
  assert.equal(store.getState().placeAt(spot[0], spot[2]), true);
  const plantedId = store.getState().plantingEvent!.plantId;
  assert.equal(guide.read().plantedId, plantedId);
  assert.equal(guide.read().complete, false);
  store.getState().beginWatering();
  assert.equal(guide.read().complete, false);
  assert.equal(store.getState().waterPlant(plantedId, 1000), true);
  assert.equal(guide.read().complete, true);
  assert.ok(store.getState().placements.find((plant) => plant.id === plantedId)!.growth > 0);
});

test("the non-WebGL open-spot action follows the same planting and watering guide", (t) => {
  const store = createGardenStore();
  store.getState().setGraphicsAvailable(false);
  const guide = watchGuide(store);
  t.after(guide.stop);
  const id = plantInOpenSpot(store);
  assert.equal(guide.read().plantedId, id);
  assert.equal(store.getState().waterPlant(id, 1000), true);
  assert.equal(guide.read().complete, true);
});

test("watering an existing plant or another plant cannot finish the new-plant guide", (t) => {
  const store = createGardenStore();
  const guide = watchGuide(store);
  t.after(guide.stop);
  const existingId = store.getState().placements[0].id;
  store.getState().waterPlant(existingId, 1000);
  assert.equal(guide.read().plantedId, null);
  assert.equal(guide.read().complete, false);
  const id = plantInOpenSpot(store);
  store.getState().waterPlant(existingId, 5000);
  assert.equal(guide.read().plantedId, id);
  assert.equal(guide.read().complete, false);
  assert.equal(store.getState().waterPlant("missing-plant", 6000), false);
  assert.equal(guide.read().complete, false);
});

test("rain and simulated growth do not count as the visitor watering their plant", (t) => {
  const store = createGardenStore();
  const guide = watchGuide(store);
  t.after(guide.stop);
  const id = plantInOpenSpot(store);
  // Keep an unrelated watering event in state while rain advances every plant.
  store.getState().waterPlant(store.getState().placements[0].id, 1000);
  store.getState().setWeather("rain");
  for (let second = 0; second < 40; second++) store.getState().advanceGrowth(1);
  const plant = store.getState().placements.find((item) => item.id === id)!;
  assert.ok(plant.moisture > 0);
  assert.ok(plant.growth > 0);
  assert.equal(guide.read().plantedId, id);
  assert.equal(guide.read().complete, false);
});

test("Water all completes the guide even when its particle event belongs to another plant", (t) => {
  const store = createGardenStore();
  const guide = watchGuide(store);
  t.after(guide.stop);
  const id = plantInOpenSpot(store);
  assert.equal(store.getState().waterAll(), true);
  assert.notEqual(store.getState().wateringEvent!.plantId, id);
  assert.equal(guide.read().plantedId, id);
  assert.equal(guide.read().complete, true);
});

test("Undo or removal of the guide's plant returns it to waiting for a successful planting", (t) => {
  for (const action of ["undo", "remove"] as const) {
    const store = createGardenStore();
    const guide = watchGuide(store);
    t.after(guide.stop);
    const id = plantInOpenSpot(store);
    if (action === "undo") store.getState().undo();
    else assert.equal(store.getState().removePlant(id), true);
    assert.equal(guide.read().plantedId, null);
    assert.equal(guide.read().complete, false);
    const replacement = plantInOpenSpot(store);
    assert.equal(guide.read().plantedId, replacement);
    assert.equal(store.getState().waterPlant(replacement, 1000), true);
    assert.equal(guide.read().complete, true);
  }
});

test("redoing or importing plants cannot impersonate a new planting action", (t) => {
  const store = createGardenStore();
  const guide = watchGuide(store);
  t.after(guide.stop);
  const id = plantInOpenSpot(store);
  store.getState().undo();
  store.getState().redo();
  assert.ok(store.getState().placements.some((plant) => plant.id === id));
  assert.equal(guide.read().plantedId, null);
  store.getState().waterPlant(id, 1000);
  assert.equal(guide.read().complete, false);
  const source = createGardenStore();
  plantInOpenSpot(source);
  assert.equal(store.getState().importGarden(source.getState().exportGarden()), true);
  assert.equal(guide.read().plantedId, null);
  store.getState().waterAll();
  assert.equal(guide.read().complete, false);
});

test("dismissed and completed guides stay settled through later gardening and history actions", (t) => {
  for (const initial of [
    { ...freshPlantGuide(), active: false },
    { ...freshPlantGuide(), plantedId: "finished-plant", complete: true },
  ]) {
    const store = createGardenStore();
    const guide = watchGuide(store, initial);
    t.after(guide.stop);
    const id = plantInOpenSpot(store);
    store.getState().waterPlant(id, 1000);
    store.getState().removePlant(id);
    store.getState().undo();
    store.getState().redo();
    assert.deepEqual(guide.read(), initial);
  }
});
