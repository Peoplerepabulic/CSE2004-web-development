import assert from "node:assert/strict";
import { test } from "node:test";
import { createGardenStore } from "../src/store/useGardenStore.ts";
import type { TimeOfDay, Weather } from "../src/store/useGardenStore.ts";
import { createInitialPlacements } from "../src/data/gardenEditing.ts";
import {
  growPlacement,
  RAIN_MOISTURE_PER_SECOND,
} from "../src/data/plantGrowth.ts";
import { getCatalogPlant } from "../src/data/plantCatalog.ts";
import {
  GARDEN_STORAGE_KEY,
  GARDEN_STORAGE_VERSION,
  validateSavedGarden,
} from "../src/store/gardenPersistence.ts";
import type { GardenStorage } from "../src/store/gardenPersistence.ts";

const near = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} ≠ ${expected}`);

class MemoryStorage implements GardenStorage {
  raw: string | null = null;
  writes = 0;
  failWrites = false;
  getItem(key: string) {
    assert.equal(key, GARDEN_STORAGE_KEY);
    return this.raw;
  }
  setItem(key: string, value: string) {
    assert.equal(key, GARDEN_STORAGE_KEY);
    this.writes++;
    if (this.failWrites) throw new Error("Quota exceeded");
    this.raw = value;
  }
  removeItem() {
    this.raw = null;
  }
}

test("weather and dusk preserve edits, camera, selection and both layout history stacks", () => {
  const store = createGardenStore();
  store.getState().rotatePlant("coral-flowers", 0.25);
  store.getState().rotatePlant("coral-flowers", 0.25);
  store.getState().undo();
  store.getState().beginMoving("coral-flowers");
  const before = store.getState();
  store.getState().setWeather("rain");
  store.getState().setTimeOfDay("dusk");
  const after = store.getState();
  assert.equal(after.weather, "rain");
  assert.equal(after.timeOfDay, "dusk");
  for (const key of [
    "placements",
    "editingMode",
    "cameraView",
    "selectedNodeId",
    "isDrawerOpen",
    "past",
    "future",
    "overviewRevision",
    "statusMessage",
  ] as const)
    assert.equal(after[key], before[key], key);
  assert.equal(after.canUndo, true);
  assert.equal(after.canRedo, true);
  store.getState().setWeather("rain");
  store.getState().setTimeOfDay("dusk");
  store.getState().setWeather("snow" as Weather);
  store.getState().setTimeOfDay("sunrise" as TimeOfDay);
  assert.equal(store.getState(), after);
});

test("rain hydrates every plant with bounded active time and normal growth, without manual watering events", () => {
  const store = createGardenStore();
  store.getState().addToOpenSpot("golden-flowers");
  const seed = store.getState().placements.at(-1)!;
  store.getState().setWeather("rain");
  const before = store.getState();
  for (const delta of [0, -1, NaN, Infinity])
    store.getState().advanceGrowth(delta);
  assert.equal(store.getState(), before);
  store.getState().advanceGrowth(60000);
  const after = store.getState();
  for (const plant of after.placements)
    near(plant.moisture, 2 * RAIN_MOISTURE_PER_SECOND);
  near(
    after.placements.at(-1)!.growth,
    2 / getCatalogPlant(seed.plantId)!.growth.durationSeconds,
  );
  assert.equal(after.wateringEvent, null);
  assert.equal(after.statusMessage, before.statusMessage);
  assert.equal(after.past, before.past);
  assert.equal(after.future, before.future);
  assert.equal(after.cameraView, before.cameraView);
  assert.equal(after.isDrawerOpen, before.isDrawerOpen);
  store.getState().setWeather("clear");
  const wet = store.getState().placements.at(-1)!;
  store.getState().advanceGrowth(1);
  const drying = store.getState().placements.at(-1)!;
  near(drying.moisture, wet.moisture - 1 / 60);
  assert.ok(drying.growth > wet.growth);
});

test("rain has consistent small steps, saturates without regression, and keeps layout redo valid", () => {
  const dry = { ...createInitialPlacements()[1], growth: 0, moisture: 0 };
  const single = growPlacement(dry, 2, true);
  const split = growPlacement(growPlacement(dry, 1, true), 1, true);
  near(single.growth, split.growth);
  near(single.moisture, split.moisture);
  let living = dry;
  for (let i = 0; i < 100; i++) living = growPlacement(living, 2, true);
  assert.equal(living.growth, 1);
  assert.equal(living.moisture, 1);
  assert.equal(growPlacement(living, 2, true), living);
  const store = createGardenStore();
  store.getState().rotatePlant("coral-flowers", 0.4);
  store.getState().undo();
  const future = store.getState().future;
  store.getState().setWeather("rain");
  store.getState().advanceGrowth(2);
  const moisture = store.getState().placements[0].moisture;
  assert.equal(store.getState().future, future);
  store.getState().redo();
  near(store.getState().placements[0].rotation, 0.4);
  assert.equal(store.getState().placements[0].moisture, moisture);
});

test("postcard entry cancels only transient work and exit preserves camera and history", () => {
  const store = createGardenStore();
  store.getState().rotatePlant("coral-flowers", 0.3);
  store.getState().beginMoving("coral-flowers");
  const before = store.getState();
  store.getState().enterPostcard();
  const postcard = store.getState();
  assert.equal(postcard.isPostcardMode, true);
  assert.equal(postcard.isDrawerOpen, false);
  assert.equal(postcard.selectedNodeId, null);
  assert.deepEqual(postcard.editingMode, { type: "browse" });
  assert.deepEqual(postcard.cameraView, {
    position: [12, 11, 16],
    target: [0, 0, 0],
  });
  assert.equal(postcard.overviewRevision, before.overviewRevision + 1);
  assert.equal(postcard.placements, before.placements);
  assert.equal(postcard.past, before.past);
  store.getState().enterPostcard();
  assert.equal(store.getState(), postcard);
  store.getState().exitPostcard();
  const after = store.getState();
  assert.equal(after.isPostcardMode, false);
  assert.equal(after.cameraView, postcard.cameraView);
  assert.equal(after.overviewRevision, postcard.overviewRevision);
  assert.equal(after.past, before.past);
  store.getState().exitPostcard();
  assert.equal(store.getState(), after);
});

test("losing the 3D preview exits postcard mode and preserves undo history", () => {
  const store = createGardenStore();
  store.getState().setGraphicsAvailable(true);
  store.getState().rotatePlant("coral-flowers", 0.3);
  const before = store.getState();
  store.getState().enterPostcard();
  assert.equal(store.getState().isPostcardMode, true);
  store.getState().setGraphicsAvailable(false);
  assert.equal(store.getState().isPostcardMode, false);
  store.getState().enterPostcard();
  assert.equal(store.getState().isPostcardMode, false);
  assert.equal(store.getState().placements, before.placements);
  assert.equal(store.getState().past, before.past);
  store.getState().undo();
  assert.equal(store.getState().canRedo, true);
  store.getState().setGraphicsAvailable(true);
  store.getState().enterPostcard();
  assert.equal(store.getState().isPostcardMode, true);
});

test("postcard rejects stale selection and manual editing callbacks while rain keeps growing", () => {
  const store = createGardenStore();
  store.getState().addToOpenSpot("golden-flowers");
  store.getState().rotatePlant("coral-flowers", 0.2);
  store.getState().undo();
  store.getState().enterPostcard();
  const before = store.getState();
  store.getState().selectNode("coral-flowers");
  store.getState().beginPlanting("golden-flowers");
  store.getState().beginMoving("coral-flowers");
  store.getState().beginWatering();
  store.getState().undo();
  store.getState().redo();
  assert.equal(store.getState().placeAt(0, 2), false);
  assert.equal(store.getState().addToOpenSpot("golden-flowers"), false);
  assert.equal(store.getState().movePlant("coral-flowers", 0, 2), false);
  assert.equal(store.getState().rotatePlant("coral-flowers", 0.2), false);
  assert.equal(store.getState().removePlant("coral-flowers"), false);
  assert.equal(store.getState().waterPlant("coral-flowers", 0), false);
  assert.equal(store.getState(), before);
  store.getState().setWeather("rain");
  store.getState().advanceGrowth(1);
  assert.equal(store.getState().isPostcardMode, true);
  assert.ok(store.getState().placements.at(-1)!.growth > 0);
  assert.equal(store.getState().wateringEvent, null);
});

test("v1 and v2 migration retains raw bytes until a persisted change and defaults weather to clear", () => {
  for (const version of [1, 2]) {
    const storage = new MemoryStorage();
    const initial = createInitialPlacements().map((p) => ({
      ...p,
      growth: 0.37,
      moisture: 0.6,
    }));
    const placements =
      version === 1
        ? initial.map(({ growth: _growth, moisture: _moisture, ...p }) => p)
        : initial;
    const legacy = {
      placements,
      timeOfDay: "night",
      selectedPlantId: "golden-flowers",
    };
    const raw = JSON.stringify({ state: legacy, version }, null, 2);
    storage.raw = raw;
    const store = createGardenStore(storage);
    assert.equal(store.getState().persistenceStatus, "saved");
    assert.equal(store.getState().weather, "clear");
    assert.equal(store.getState().timeOfDay, "night");
    assert.deepEqual(
      store.getState().placements,
      version === 1 ? createInitialPlacements() : initial,
    );
    store.getState().selectNode("coral-flowers");
    store.getState().enterPostcard();
    store.getState().exitPostcard();
    store.getState().setWeather("clear");
    assert.equal(storage.raw, raw);
    assert.equal(storage.writes, 0);
    store.getState().setWeather("rain");
    const saved = JSON.parse(storage.raw!);
    assert.equal(saved.version, GARDEN_STORAGE_VERSION);
    assert.equal(saved.state.weather, "rain");
    assert.deepEqual(saved.state.placements, store.getState().placements);
  }
});

test("current saves persist atmosphere and life but never postcard mode or transient work", () => {
  const storage = new MemoryStorage();
  const store = createGardenStore(storage);
  store.getState().setTimeOfDay("dusk");
  store.getState().setWeather("rain");
  store.getState().advanceGrowth(2);
  const writes = storage.writes;
  store.getState().enterPostcard();
  assert.equal(storage.writes, writes);
  const raw = JSON.parse(storage.raw!);
  assert.equal(raw.version, GARDEN_STORAGE_VERSION);
  assert.deepEqual(Object.keys(raw.state).sort(), [
    "atmosphereMode",
    "placements",
    "selectedPlantId",
    "timeOfDay",
    "weather",
    "weatherLocation",
  ]);
  raw.state.isPostcardMode = true;
  storage.raw = JSON.stringify(raw);
  const restored = createGardenStore(storage).getState();
  assert.equal(restored.timeOfDay, "dusk");
  assert.equal(restored.weather, "rain");
  assert.equal(restored.isPostcardMode, false);
  assert.deepEqual(restored.placements, store.getState().placements);
  assert.equal(restored.wateringEvent, null);
});

test("empty v2 and v3 layouts survive reload and rain ticks without resurrecting plants", () => {
  for (const version of [2, 3]) {
    const storage = new MemoryStorage();
    const state = {
      placements: [],
      timeOfDay: "day",
      ...(version === 3 ? { weather: "rain" } : {}),
    };
    storage.raw = JSON.stringify({ state, version });
    const store = createGardenStore(storage);
    assert.deepEqual(store.getState().placements, []);
    store.getState().setWeather("rain");
    const before = store.getState();
    store.getState().advanceGrowth(60000);
    assert.equal(store.getState(), before);
    assert.deepEqual(createGardenStore(storage).getState().placements, []);
  }
});

test("malformed atmosphere and unsupported saves remain untouched by rain, time and postcard updates", () => {
  const state = {
    placements: createInitialPlacements(),
    timeOfDay: "day",
    weather: "clear",
  };
  for (const value of [
    { state: { ...state, weather: undefined }, version: 3 },
    { state: { ...state, weather: "snow" }, version: 3 },
    { state: { ...state, timeOfDay: "noon" }, version: 3 },
    { state: { ...state, timeOfDay: "dusk" }, version: 2 },
    { state, version: 99 },
  ]) {
    assert.equal(validateSavedGarden(value.state, value.version), null);
    const storage = new MemoryStorage();
    storage.raw = JSON.stringify(value);
    const original = storage.raw;
    const store = createGardenStore(storage);
    assert.equal(store.getState().persistenceStatus, "recovery");
    store.getState().setWeather("rain");
    store.getState().setTimeOfDay("dusk");
    store.getState().enterPostcard();
    store.getState().advanceGrowth(2);
    assert.equal(storage.raw, original);
    assert.equal(storage.writes, 0);
  }
});

test("failed v2 migration writes preserve the original and explicit retry saves current rain growth", () => {
  const storage = new MemoryStorage();
  storage.raw = JSON.stringify({
    state: { placements: createInitialPlacements(), timeOfDay: "night" },
    version: 2,
  });
  const original = storage.raw;
  const store = createGardenStore(storage);
  storage.failWrites = true;
  store.getState().setWeather("rain");
  store.getState().advanceGrowth(2);
  assert.equal(storage.raw, original);
  assert.equal(storage.writes, 1);
  assert.equal(store.getState().persistenceStatus, "unavailable");
  storage.failWrites = false;
  assert.equal(store.getState().retrySave(), true);
  const restored = createGardenStore(storage).getState();
  assert.equal(restored.weather, "rain");
  assert.deepEqual(restored.placements, store.getState().placements);
  assert.equal(JSON.parse(storage.raw!).version, GARDEN_STORAGE_VERSION);
});
