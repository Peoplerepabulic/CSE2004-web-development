import assert from "node:assert/strict";
import { test } from "node:test";
import { createGardenStore } from "../src/store/useGardenStore.ts";
import type {
  AtmosphereMode,
  LiveAtmosphere,
} from "../src/store/useGardenStore.ts";
import { ST_LOUIS_LOCATION, locationKey } from "../src/data/weather.ts";
import type { WeatherLocation } from "../src/data/weather.ts";
import { createInitialPlacements } from "../src/data/gardenEditing.ts";
import {
  GARDEN_STORAGE_KEY,
  GARDEN_STORAGE_VERSION,
  validateSavedGarden,
} from "../src/store/gardenPersistence.ts";
import type { GardenStorage } from "../src/store/gardenPersistence.ts";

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
const liveRain: LiveAtmosphere = {
  timeOfDay: "night",
  weather: "rain",
  cloudCover: 85,
};
const near = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-10, `${a} ≠ ${b}`);
const currentSave = () => ({
  placements: createInitialPlacements(),
  timeOfDay: "dusk",
  weather: "clear",
  selectedPlantId: null,
  atmosphereMode: "live",
  weatherLocation: { ...ST_LOUIS_LOCATION },
});

test("manual defaults are isolated and live mode uses the retained pair until a matching report arrives", () => {
  const store = createGardenStore();
  const other = createGardenStore();
  assert.equal(store.getState().atmosphereMode, "manual");
  assert.equal(store.getState().manualTimeOfDay, "day");
  assert.equal(store.getState().manualWeather, "clear");
  assert.equal(store.getState().liveCloudCover, null);
  assert.deepEqual(store.getState().weatherLocation, ST_LOUIS_LOCATION);
  assert.notEqual(
    store.getState().weatherLocation,
    other.getState().weatherLocation,
  );
  store.getState().setTimeOfDay("dusk");
  store.getState().setAtmosphereMode("live");
  assert.equal(store.getState().timeOfDay, "dusk");
  assert.equal(store.getState().weather, "clear");
  assert.equal(
    store
      .getState()
      .applyLiveAtmosphere(locationKey(ST_LOUIS_LOCATION), liveRain),
    true,
  );
  assert.equal(store.getState().timeOfDay, "night");
  assert.equal(store.getState().weather, "rain");
  assert.equal(store.getState().liveCloudCover, 85);
  assert.equal(store.getState().manualTimeOfDay, "dusk");
  assert.equal(store.getState().manualWeather, "clear");
  store.getState().setAtmosphereMode("manual");
  assert.equal(store.getState().timeOfDay, "night");
  assert.equal(store.getState().weather, "rain");
  assert.equal(store.getState().manualTimeOfDay, "night");
  assert.equal(store.getState().manualWeather, "rain");
  assert.equal(store.getState().liveCloudCover, null);
  const before = store.getState();
  store.getState().setAtmosphereMode("manual");
  store.getState().setAtmosphereMode("auto" as AtmosphereMode);
  assert.equal(store.getState(), before);
});

test("explicit manual controls override live mode even when choosing its current effective value", () => {
  const store = createGardenStore();
  store.getState().setTimeOfDay("dusk");
  store.getState().setAtmosphereMode("live");
  store
    .getState()
    .applyLiveAtmosphere(locationKey(ST_LOUIS_LOCATION), liveRain);
  store.getState().setTimeOfDay("night");
  assert.equal(store.getState().atmosphereMode, "manual");
  assert.equal(store.getState().manualTimeOfDay, "night");
  assert.equal(store.getState().timeOfDay, "night");
  assert.equal(store.getState().weather, "clear");
  assert.equal(store.getState().liveCloudCover, null);
  store.getState().setTimeOfDay("dusk");
  store.getState().setAtmosphereMode("live");
  store
    .getState()
    .applyLiveAtmosphere(locationKey(ST_LOUIS_LOCATION), liveRain);
  store.getState().setWeather("rain");
  assert.equal(store.getState().atmosphereMode, "manual");
  assert.equal(store.getState().manualWeather, "rain");
  assert.equal(store.getState().weather, "rain");
  assert.equal(store.getState().timeOfDay, "dusk");
  assert.equal(store.getState().liveCloudCover, null);
  const before = store.getState();
  assert.equal(
    store
      .getState()
      .applyLiveAtmosphere(locationKey(ST_LOUIS_LOCATION), liveRain),
    false,
  );
  assert.equal(store.getState(), before);
});

test("location changes copy only validated fields and reject stale reports including same-ID coordinate collisions", () => {
  const store = createGardenStore();
  store.getState().setAtmosphereMode("live");
  const oldKey = locationKey(ST_LOUIS_LOCATION);
  store.getState().applyLiveAtmosphere(oldKey, liveRain);
  const location = {
    ...ST_LOUIS_LOCATION,
    latitude: ST_LOUIS_LOCATION.latitude + 1,
    providerPayload: { private: true },
  };
  store.getState().setWeatherLocation(location);
  const selected = store.getState().weatherLocation;
  assert.equal(store.getState().atmosphereMode, "live");
  assert.equal(store.getState().timeOfDay, "day");
  assert.equal(store.getState().weather, "clear");
  assert.equal(store.getState().liveCloudCover, null);
  assert.notEqual(selected, location);
  assert.equal("providerPayload" in selected, false);
  location.name = "Changed externally";
  assert.notEqual(selected.name, location.name);
  assert.equal(store.getState().applyLiveAtmosphere(oldKey, liveRain), false);
  assert.equal(
    store.getState().applyLiveAtmosphere(locationKey(selected), liveRain),
    true,
  );
  const before = store.getState();
  for (const value of [
    null,
    {},
    { ...ST_LOUIS_LOCATION, latitude: NaN },
    { ...ST_LOUIS_LOCATION, longitude: 181 },
  ])
    store.getState().setWeatherLocation(value as WeatherLocation);
  assert.equal(store.getState(), before);
});

test("reselecting the current live city preserves its report, while the same city in manual mode enables live", () => {
  const storage = new MemoryStorage();
  const store = createGardenStore(storage);
  store.getState().setTimeOfDay("dusk");
  store.getState().setWeatherLocation({ ...ST_LOUIS_LOCATION });
  store
    .getState()
    .applyLiveAtmosphere(locationKey(ST_LOUIS_LOCATION), liveRain);
  const before = store.getState();
  const writes = storage.writes;
  store.getState().setWeatherLocation({ ...ST_LOUIS_LOCATION });
  assert.equal(store.getState(), before);
  assert.equal(storage.writes, writes);
  store.getState().setAtmosphereMode("manual");
  store.getState().setWeatherLocation({ ...ST_LOUIS_LOCATION });
  assert.equal(store.getState().atmosphereMode, "live");
  assert.equal(store.getState().timeOfDay, "night");
  assert.equal(store.getState().weather, "rain");
  assert.equal(store.getState().liveCloudCover, null);
});

test("invalid reports never change state; repeated valid reports and fallback are idempotent", () => {
  const store = createGardenStore();
  store.getState().setAtmosphereMode("live");
  const key = locationKey(ST_LOUIS_LOCATION);
  const before = store.getState();
  for (const report of [
    null,
    {},
    { ...liveRain, timeOfDay: "noon" },
    { ...liveRain, weather: "snow" },
    ...[NaN, Infinity, -1, 101, "50", null].map((cloudCover) => ({
      ...liveRain,
      cloudCover,
    })),
  ])
    assert.equal(
      store.getState().applyLiveAtmosphere(key, report as LiveAtmosphere),
      false,
    );
  assert.equal(store.getState(), before);
  store.getState().applyLiveAtmosphere(key, liveRain);
  const applied = store.getState();
  assert.equal(
    store.getState().applyLiveAtmosphere(key, { ...liveRain }),
    true,
  );
  assert.equal(store.getState(), applied);
  store.getState().resetLiveAtmosphere();
  assert.equal(store.getState().atmosphereMode, "live");
  assert.equal(store.getState().weather, "clear");
  assert.equal(store.getState().timeOfDay, "day");
  assert.equal(store.getState().liveCloudCover, null);
  const reset = store.getState();
  store.getState().resetLiveAtmosphere();
  assert.equal(store.getState(), reset);
});

test("live atmosphere changes preserve edits, camera, history, selection and postcard state", () => {
  const store = createGardenStore();
  store.getState().rotatePlant("coral-flowers", 0.2);
  store.getState().rotatePlant("coral-flowers", 0.2);
  store.getState().undo();
  store.getState().beginMoving("coral-flowers");
  const assertUnchanged = (before: ReturnType<typeof store.getState>) => {
    for (const key of [
      "placements",
      "editingMode",
      "cameraView",
      "selectedNodeId",
      "isDrawerOpen",
      "past",
      "future",
      "canUndo",
      "canRedo",
      "overviewRevision",
      "statusMessage",
      "isPostcardMode",
    ] as const)
      assert.equal(store.getState()[key], before[key], key);
  };
  let before = store.getState();
  store.getState().setAtmosphereMode("live");
  store
    .getState()
    .applyLiveAtmosphere(locationKey(ST_LOUIS_LOCATION), liveRain);
  store.getState().resetLiveAtmosphere();
  store.getState().setWeatherLocation({ ...ST_LOUIS_LOCATION });
  assertUnchanged(before);
  store.getState().enterPostcard();
  before = store.getState();
  store
    .getState()
    .applyLiveAtmosphere(locationKey(ST_LOUIS_LOCATION), liveRain);
  store.getState().setAtmosphereMode("manual");
  assertUnchanged(before);
});

test("only effective live rain hydrates plants and fallback stops rain while retained moisture dries normally", () => {
  const store = createGardenStore();
  store.getState().addToOpenSpot("golden-flowers");
  store.getState().setAtmosphereMode("live");
  store
    .getState()
    .applyLiveAtmosphere(locationKey(ST_LOUIS_LOCATION), liveRain);
  store.getState().advanceGrowth(2);
  const rainy = store.getState().placements.at(-1)!;
  near(rainy.moisture, 2 / 45);
  near(rainy.growth, 2 / 90);
  assert.equal(store.getState().wateringEvent, null);
  store.getState().resetLiveAtmosphere();
  store.getState().advanceGrowth(1);
  const clearing = store.getState().placements.at(-1)!;
  near(clearing.moisture, rainy.moisture - 1 / 60);
  near(clearing.growth, rainy.growth + 1 / 90);
  assert.equal(store.getState().atmosphereMode, "live");
  assert.equal(store.getState().manualWeather, "clear");
});

test("live reports and fallback never rewrite storage; reload restores retained manual choices pending a fresh report", () => {
  const storage = new MemoryStorage();
  const store = createGardenStore(storage);
  store.getState().setTimeOfDay("dusk");
  store.getState().setAtmosphereMode("live");
  const writes = storage.writes;
  store
    .getState()
    .applyLiveAtmosphere(locationKey(ST_LOUIS_LOCATION), liveRain);
  store.getState().resetLiveAtmosphere();
  store
    .getState()
    .applyLiveAtmosphere(locationKey(ST_LOUIS_LOCATION), liveRain);
  assert.equal(storage.writes, writes);
  const saved = JSON.parse(storage.raw!);
  assert.equal(saved.version, 4);
  assert.equal(saved.state.timeOfDay, "dusk");
  assert.equal(saved.state.weather, "clear");
  assert.equal(saved.state.atmosphereMode, "live");
  assert.deepEqual(Object.keys(saved.state).sort(), [
    "atmosphereMode",
    "placements",
    "selectedPlantId",
    "timeOfDay",
    "weather",
    "weatherLocation",
  ]);
  const restored = createGardenStore(storage).getState();
  assert.equal(restored.atmosphereMode, "live");
  assert.equal(restored.timeOfDay, "dusk");
  assert.equal(restored.manualTimeOfDay, "dusk");
  assert.equal(restored.weather, "clear");
  assert.equal(restored.manualWeather, "clear");
  assert.equal(restored.liveCloudCover, null);
  assert.equal(storage.writes, writes);
});

test("v1-v3 migration preserves layout/life/manual atmosphere and leaves original bytes untouched until mutation", () => {
  for (const version of [1, 2, 3]) {
    const storage = new MemoryStorage();
    const placements = createInitialPlacements().map((p) => ({
      ...p,
      growth: 0.4,
      moisture: 0.5,
    }));
    const state = {
      placements:
        version === 1
          ? placements.map(({ growth: _g, moisture: _m, ...p }) => p)
          : placements,
      timeOfDay: version === 3 ? "dusk" : "night",
      ...(version === 3 ? { weather: "rain" } : {}),
      selectedPlantId: "golden-flowers",
    };
    const raw = JSON.stringify({ state, version }, null, 2);
    storage.raw = raw;
    const store = createGardenStore(storage);
    assert.equal(store.getState().persistenceStatus, "saved");
    assert.equal(store.getState().atmosphereMode, "manual");
    assert.deepEqual(store.getState().weatherLocation, ST_LOUIS_LOCATION);
    assert.equal(store.getState().manualTimeOfDay, state.timeOfDay);
    assert.equal(
      store.getState().manualWeather,
      version === 3 ? "rain" : "clear",
    );
    assert.deepEqual(
      store.getState().placements,
      version === 1 ? createInitialPlacements() : placements,
    );
    store.getState().selectNode("coral-flowers");
    store.getState().enterPostcard();
    store.getState().resetLiveAtmosphere();
    assert.equal(storage.raw, raw);
    assert.equal(storage.writes, 0);
    store.getState().setAtmosphereMode("live");
    assert.equal(JSON.parse(storage.raw!).version, GARDEN_STORAGE_VERSION);
  }
});

test("invalid v4 locations/modes and future envelopes preserve raw bytes through live changes and growth", () => {
  const initial = currentSave();
  for (const state of [
    { ...initial, atmosphereMode: undefined },
    { ...initial, atmosphereMode: "auto" },
    ...[
      undefined,
      null,
      {},
      { ...ST_LOUIS_LOCATION, latitude: 91 },
      { ...ST_LOUIS_LOCATION, longitude: NaN },
    ].map((weatherLocation) => ({ ...initial, weatherLocation })),
  ]) {
    assert.equal(validateSavedGarden(state), null);
    const storage = new MemoryStorage();
    storage.raw = JSON.stringify({ state, version: 4 });
    const raw = storage.raw;
    const store = createGardenStore(storage);
    assert.equal(store.getState().persistenceStatus, "recovery");
    store.getState().setAtmosphereMode("live");
    store
      .getState()
      .applyLiveAtmosphere(locationKey(ST_LOUIS_LOCATION), liveRain);
    store.getState().advanceGrowth(2);
    assert.equal(storage.raw, raw);
    assert.equal(storage.writes, 0);
  }
  assert.equal(validateSavedGarden(initial, 5), null);
});

test("v4 normalization strips injected transient data and preserves a valid empty live garden", () => {
  const storage = new MemoryStorage();
  storage.raw = JSON.stringify({
    state: {
      ...currentSave(),
      placements: [],
      liveCloudCover: 99,
      manualTimeOfDay: "night",
      manualWeather: "rain",
      weatherLocation: {
        ...ST_LOUIS_LOCATION,
        response: { credentials: "not a saved field" },
      },
    },
    version: 4,
  });
  const raw = storage.raw;
  const store = createGardenStore(storage);
  assert.deepEqual(store.getState().placements, []);
  assert.equal(store.getState().manualTimeOfDay, "dusk");
  assert.equal(store.getState().manualWeather, "clear");
  assert.equal(store.getState().liveCloudCover, null);
  assert.equal("response" in store.getState().weatherLocation, false);
  assert.equal(storage.raw, raw);
  assert.equal(storage.writes, 0);
  store
    .getState()
    .applyLiveAtmosphere(locationKey(ST_LOUIS_LOCATION), liveRain);
  store.getState().advanceGrowth(99999);
  assert.equal(storage.writes, 0);
});

test("failed v3 migration retains its original and retry writes manual preferences rather than live conditions", () => {
  const storage = new MemoryStorage();
  storage.raw = JSON.stringify({
    state: {
      placements: createInitialPlacements(),
      timeOfDay: "dusk",
      weather: "clear",
    },
    version: 3,
  });
  const raw = storage.raw;
  const store = createGardenStore(storage);
  storage.failWrites = true;
  store.getState().setAtmosphereMode("live");
  store
    .getState()
    .applyLiveAtmosphere(locationKey(ST_LOUIS_LOCATION), liveRain);
  assert.equal(storage.raw, raw);
  assert.equal(storage.writes, 1);
  assert.equal(store.getState().persistenceStatus, "unavailable");
  storage.failWrites = false;
  assert.equal(store.getState().retrySave(), true);
  const saved = JSON.parse(storage.raw!);
  assert.equal(saved.version, 4);
  assert.equal(saved.state.atmosphereMode, "live");
  assert.equal(saved.state.timeOfDay, "dusk");
  assert.equal(saved.state.weather, "clear");
});
