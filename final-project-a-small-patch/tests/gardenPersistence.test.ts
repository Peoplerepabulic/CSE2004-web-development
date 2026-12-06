import assert from "node:assert/strict";
import { test } from "node:test";
import { createGardenStore } from "../src/store/useGardenStore.ts";
import {
  createInitialPlacements,
  findOpenPosition,
} from "../src/data/gardenEditing.ts";
import {
  GARDEN_STORAGE_KEY,
  GARDEN_STORAGE_VERSION,
  validateSavedGarden,
} from "../src/store/gardenPersistence.ts";
import type { GardenStorage } from "../src/store/gardenPersistence.ts";
import { ST_LOUIS_LOCATION } from "../src/data/weather.ts";

class MemoryStorage implements GardenStorage {
  values = new Map<string, string>();
  writes = 0;
  failReads = false;
  failWrites = false;
  getItem(key: string) {
    if (this.failReads) throw new Error("Storage blocked");
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.writes++;
    if (this.failWrites) throw new Error("Quota exceeded");
    this.values.set(key, value);
  }
  removeItem(key: string) {
    this.values.delete(key);
  }
}
const savedState = () => ({
  placements: createInitialPlacements(),
  timeOfDay: "night",
  weather: "clear",
  atmosphereMode: "manual",
  weatherLocation: { ...ST_LOUIS_LOCATION },
  selectedPlantId: "golden-flowers",
});
const envelope = (state: unknown, version: number = GARDEN_STORAGE_VERSION) =>
  JSON.stringify({ state, version });

function exerciseWithoutReplacing(store: ReturnType<typeof createGardenStore>) {
  store.getState().selectNode("coral-flowers");
  store.getState().closeDrawer();
  store.getState().setViewMode("list");
  store.getState().setTimeOfDay("night");
  store.getState().beginPlanting("golden-flowers");
  store.getState().cancelEditing();
  store.getState().rotatePlant("coral-flowers", 0.2);
  store.getState().undo();
  store.getState().redo();
}

test("persist restores a fresh store's layout, rotations, time and chosen seed without transient UI state", () => {
  const storage = new MemoryStorage();
  const store = createGardenStore(storage);
  assert.equal(store.getState().persistenceStatus, "ready");
  assert.equal(storage.writes, 0);
  store.getState().beginPlanting("golden-flowers");
  store.getState().addToOpenSpot("golden-flowers");
  const cloneId = store.getState().selectedNodeId!;
  store.getState().rotatePlant(cloneId, Math.PI / 3);
  store.getState().setTimeOfDay("night");
  store.getState().setViewMode("list");
  store.getState().selectNode(cloneId);
  const restored = createGardenStore(storage).getState();
  assert.deepEqual(restored.placements, store.getState().placements);
  assert.equal(restored.timeOfDay, "night");
  assert.equal(restored.selectedPlantId, "golden-flowers");
  assert.equal(restored.selectedNodeId, null);
  assert.equal(restored.isDrawerOpen, false);
  assert.deepEqual(restored.editingMode, { type: "browse" });
  assert.equal(restored.viewMode, "garden");
  assert.deepEqual(restored.cameraView, {
    position: [12, 11, 16],
    target: [0, 0, 0],
  });
  assert.deepEqual(restored.past, []);
  assert.deepEqual(restored.future, []);
  assert.equal(restored.canUndo, false);
  assert.equal(restored.persistenceStatus, "saved");
  assert.match(restored.persistenceMessage, /restored/i);
  const raw = JSON.parse(storage.getItem(GARDEN_STORAGE_KEY)!);
  assert.equal(raw.version, GARDEN_STORAGE_VERSION);
  assert.deepEqual(Object.keys(raw.state).sort(), [
    "atmosphereMode",
    "placements",
    "selectedPlantId",
    "timeOfDay",
    "weather",
    "weatherLocation",
  ]);
});

test("empty gardens are valid saves and the isolated factory never reads browser storage", () => {
  const storage = new MemoryStorage();
  const store = createGardenStore(storage);
  for (const placement of [...store.getState().placements])
    store.getState().removePlant(placement.id);
  assert.deepEqual(createGardenStore(storage).getState().placements, []);
  assert.equal(createGardenStore().getState().placements.length, 6);
  assert.equal(createGardenStore().getState().persistenceStatus, "ready");
});

test("camera, drawer, mode and status-only updates do not rewrite or alter save notices", () => {
  const storage = new MemoryStorage();
  const store = createGardenStore(storage);
  store.getState().selectNode("coral-flowers");
  store.getState().resetOverview();
  store.getState().setViewMode("list");
  assert.equal(storage.writes, 0);
  assert.equal(store.getState().persistenceStatus, "ready");
  store.getState().rotatePlant("coral-flowers", 0.2);
  const writes = storage.writes;
  const notice = store.getState().persistenceMessage;
  const timestamp = store.getState().lastSavedAt;
  store.getState().closeDrawer();
  store.getState().selectNode("nursery");
  store.getState().movePlant("coral-flowers", NaN, 2);
  store.getState().setViewMode("garden");
  assert.equal(storage.writes, writes);
  assert.equal(store.getState().persistenceMessage, notice);
  assert.equal(store.getState().lastSavedAt, timestamp);
  assert.ok(timestamp);
});

test("malformed and unsupported-version saves remain byte-for-byte intact across every automatic update", () => {
  for (const raw of [
    "{broken",
    "null",
    "[]",
    envelope(savedState(), 99),
    JSON.stringify({ state: savedState() }),
    envelope({ ...savedState(), placements: "invalid" }),
  ]) {
    const storage = new MemoryStorage();
    storage.values.set(GARDEN_STORAGE_KEY, raw);
    storage.values.set("a-small-patch:v1", "legacy untouched");
    const store = createGardenStore(storage);
    assert.equal(store.getState().persistenceStatus, "recovery");
    assert.equal(store.getState().placements.length, 6);
    exerciseWithoutReplacing(store);
    assert.equal(store.getState().persistenceStatus, "recovery");
    assert.equal(storage.getItem(GARDEN_STORAGE_KEY), raw);
    assert.equal(storage.writes, 0);
    assert.equal(storage.getItem("a-small-patch:v1"), "legacy untouched");
    store.persist.clearStorage();
    assert.equal(storage.getItem(GARDEN_STORAGE_KEY), raw);
  }
});

test("validation rejects unknown catalog entries, duplicate/zone IDs, overlap, heights, boundaries and nonfinite data", () => {
  const mutations = [
    (s: ReturnType<typeof savedState>) => {
      s.placements[0].plantId = "unknown";
    },
    (s: ReturnType<typeof savedState>) => {
      s.placements[1].id = s.placements[0].id;
    },
    (s: ReturnType<typeof savedState>) => {
      s.placements[0].id = "greenhouse";
    },
    (s: ReturnType<typeof savedState>) => {
      s.placements[1].position = [...s.placements[0].position];
    },
    (s: ReturnType<typeof savedState>) => {
      s.placements[0].position[1] = 90;
    },
    (s: ReturnType<typeof savedState>) => {
      s.placements[0].position = [-1.2, 0.18, -1.1];
    },
    (s: ReturnType<typeof savedState>) => {
      s.placements[0].position[0] = 99;
    },
    (s: ReturnType<typeof savedState>) => {
      s.placements[0].position[0] = NaN;
    },
    (s: ReturnType<typeof savedState>) => {
      s.placements[0].rotation = Infinity;
    },
    (s: ReturnType<typeof savedState>) => {
      s.placements[0].rotation = -1;
    },
    (s: ReturnType<typeof savedState>) => {
      s.selectedPlantId = "unknown";
    },
    (s: ReturnType<typeof savedState>) => {
      s.placements = Array.from({ length: 25 }, () => s.placements[0]);
    },
  ];
  for (const mutate of mutations) {
    const state = savedState();
    mutate(state);
    assert.equal(validateSavedGarden(state), null);
    const storage = new MemoryStorage();
    const raw = envelope(state);
    storage.values.set(GARDEN_STORAGE_KEY, raw);
    const store = createGardenStore(storage);
    assert.equal(store.getState().persistenceStatus, "recovery");
    store.getState().setTimeOfDay("night");
    assert.equal(storage.getItem(GARDEN_STORAGE_KEY), raw);
  }
});

test("explicit recovery replacement writes the current garden only when the labelled retry action is called", () => {
  const storage = new MemoryStorage();
  storage.values.set(GARDEN_STORAGE_KEY, "bad original");
  const store = createGardenStore(storage);
  store.getState().rotatePlant("coral-flowers", 0.4);
  assert.equal(storage.getItem(GARDEN_STORAGE_KEY), "bad original");
  assert.equal(store.getState().retrySave(), true);
  assert.equal(store.getState().persistenceStatus, "saved");
  assert.equal(
    createGardenStore(storage).getState().placements[0].rotation,
    store.getState().placements[0].rotation,
  );
});

test("quota failures preserve the previous save, never claim success and retry without recursive writes", () => {
  const storage = new MemoryStorage();
  const store = createGardenStore(storage);
  store.getState().setTimeOfDay("night");
  const raw = storage.getItem(GARDEN_STORAGE_KEY);
  storage.failWrites = true;
  const priorWrites = storage.writes;
  store.getState().rotatePlant("coral-flowers", 0.3);
  assert.equal(storage.writes, priorWrites + 1);
  assert.equal(storage.getItem(GARDEN_STORAGE_KEY), raw);
  assert.equal(store.getState().persistenceStatus, "unavailable");
  store.getState().closeDrawer();
  store.getState().rotatePlant("coral-flowers", 0.1);
  assert.equal(storage.writes, priorWrites + 1);
  assert.equal(store.getState().retrySave(), false);
  assert.equal(store.getState().persistenceStatus, "unavailable");
  storage.failWrites = false;
  assert.equal(store.getState().retrySave(), true);
  assert.equal(store.getState().persistenceStatus, "saved");
  assert.deepEqual(
    createGardenStore(storage).getState().placements,
    store.getState().placements,
  );
});

test("blocked reads preserve unknown originals until retry can inspect them", () => {
  const storage = new MemoryStorage();
  storage.values.set(GARDEN_STORAGE_KEY, "unreadable original");
  storage.failReads = true;
  const store = createGardenStore(storage);
  assert.equal(store.getState().persistenceStatus, "unavailable");
  store.getState().rotatePlant("coral-flowers", 0.1);
  assert.equal(storage.writes, 0);
  assert.equal(store.getState().retrySave(), false);
  storage.failReads = false;
  assert.equal(store.getState().retrySave(), false);
  assert.equal(store.getState().persistenceStatus, "recovery");
  assert.equal(storage.getItem(GARDEN_STORAGE_KEY), "unreadable original");
  assert.equal(store.getState().retrySave(), true);
  assert.equal(store.getState().persistenceStatus, "saved");
});

test("hydration strips injected transient keys and adding after reload never reuses an existing ID", () => {
  const storage = new MemoryStorage();
  const original = createGardenStore(storage);
  original.getState().addToOpenSpot("golden-flowers");
  const envelopeValue = JSON.parse(storage.getItem(GARDEN_STORAGE_KEY)!);
  Object.assign(envelopeValue.state, {
    isDrawerOpen: true,
    selectedNodeId: "bad",
    editingMode: { type: "move", placementId: "bad" },
    cameraView: { position: [99, 99, 99] },
    past: ["bad"],
  });
  storage.values.set(GARDEN_STORAGE_KEY, JSON.stringify(envelopeValue));
  const restored = createGardenStore(storage);
  assert.equal(restored.getState().isDrawerOpen, false);
  assert.equal(restored.getState().selectedNodeId, null);
  assert.deepEqual(restored.getState().editingMode, { type: "browse" });
  restored.getState().addToOpenSpot("golden-flowers");
  const ids = restored.getState().placements.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("undo and redo persist the resulting layouts, not the undo stacks", () => {
  const storage = new MemoryStorage();
  const store = createGardenStore(storage);
  const initial = structuredClone(store.getState().placements);
  store.getState().addToOpenSpot("golden-flowers");
  const added = structuredClone(store.getState().placements);
  store.getState().undo();
  assert.deepEqual(createGardenStore(storage).getState().placements, initial);
  store.getState().redo();
  const restored = createGardenStore(storage).getState();
  assert.deepEqual(restored.placements, added);
  assert.deepEqual(restored.past, []);
  assert.deepEqual(restored.future, []);
});

test("continuous seed placement keeps the chosen seed and camera while persisting each successful plant", () => {
  const storage = new MemoryStorage();
  const store = createGardenStore(storage);
  store.getState().beginPlanting("golden-flowers");
  const camera = store.getState().cameraView;
  const revision = store.getState().overviewRevision;
  for (let i = 0; i < 2; i++) {
    const spot = findOpenPosition(
      "golden-flowers",
      store.getState().placements,
    )!;
    assert.equal(store.getState().placeAt(spot[0], spot[2]), true);
    assert.deepEqual(store.getState().editingMode, {
      type: "plant",
      plantId: "golden-flowers",
    });
    assert.equal(store.getState().isDrawerOpen, false);
    assert.equal(store.getState().selectedNodeId, null);
    assert.equal(store.getState().cameraView, camera);
    assert.equal(store.getState().overviewRevision, revision);
  }
  assert.equal(store.getState().placements.length, 8);
  assert.equal(store.getState().past.length, 2);
  const restored = createGardenStore(storage).getState();
  assert.equal(restored.placements.length, 8);
  assert.equal(restored.selectedPlantId, "golden-flowers");
  assert.deepEqual(restored.editingMode, { type: "browse" });
});

test("v1 layouts migrate to mature plants in memory without touching raw bytes until an actual change", () => {
  const storage = new MemoryStorage();
  const old = savedState();
  const legacy = {
    ...old,
    placements: old.placements.map(
      ({ growth: _growth, moisture: _moisture, ...placement }) => placement,
    ),
  };
  const raw = JSON.stringify({ state: legacy, version: 1 }, null, 2);
  storage.values.set(GARDEN_STORAGE_KEY, raw);
  const store = createGardenStore(storage);
  assert.equal(store.getState().persistenceStatus, "saved");
  for (const placement of store.getState().placements) {
    assert.equal(placement.growth, 1);
    assert.equal(placement.moisture, 0);
    const original = legacy.placements.find(
      (item) => item.id === placement.id,
    )!;
    assert.deepEqual(placement.position, original.position);
    assert.equal(placement.rotation, original.rotation);
  }
  store.getState().selectNode("coral-flowers");
  store.getState().closeDrawer();
  store.getState().beginWatering();
  store.getState().advanceGrowth(99999);
  assert.equal(storage.writes, 0);
  assert.equal(storage.getItem(GARDEN_STORAGE_KEY), raw);
  store.getState().waterPlant("coral-flowers", 0);
  assert.equal(
    JSON.parse(storage.getItem(GARDEN_STORAGE_KEY)!).version,
    GARDEN_STORAGE_VERSION,
  );
  assert.equal(createGardenStore(storage).getState().placements[0].moisture, 1);
  const empty = new MemoryStorage();
  empty.values.set(
    GARDEN_STORAGE_KEY,
    envelope({ placements: [], timeOfDay: "day" }, 1),
  );
  assert.deepEqual(createGardenStore(empty).getState().placements, []);
  assert.equal(empty.writes, 0);
});

test("current saves restore exact vitality without offline catch-up, cooldowns or watering effects", () => {
  const storage = new MemoryStorage();
  const store = createGardenStore(storage);
  store.getState().addToOpenSpot("golden-flowers");
  const id = store.getState().selectedNodeId!;
  store.getState().waterPlant(id, 0);
  store.getState().advanceGrowth(2);
  const life = structuredClone(
    store.getState().placements.find((item) => item.id === id)!,
  );
  const restored = createGardenStore(storage);
  assert.deepEqual(
    restored.getState().placements.find((item) => item.id === id),
    life,
  );
  assert.equal(restored.getState().wateringEvent, null);
  assert.deepEqual(restored.getState().editingMode, { type: "browse" });
  assert.deepEqual(restored.getState().past, []);
  const serialized = JSON.parse(storage.getItem(GARDEN_STORAGE_KEY)!);
  assert.deepEqual(Object.keys(serialized.state).sort(), [
    "atmosphereMode",
    "placements",
    "selectedPlantId",
    "timeOfDay",
    "weather",
    "weatherLocation",
  ]);
  assert.equal(restored.getState().waterPlant(id, 0), true);
  assert.equal(restored.getState().wateringEvent?.sequence, 1);
});

test("v2 vitality fields are required finite unit values and invalid originals survive growth and watering", () => {
  for (const field of ["growth", "moisture"] as const) {
    for (const invalid of [
      undefined,
      null,
      "0.5",
      NaN,
      Infinity,
      -0.01,
      1.01,
    ]) {
      const value = savedState();
      (value.placements[0] as unknown as Record<string, unknown>)[field] =
        invalid;
      assert.equal(validateSavedGarden(value), null);
      const raw = envelope(value, 2);
      const storage = new MemoryStorage();
      storage.values.set(GARDEN_STORAGE_KEY, raw);
      const store = createGardenStore(storage);
      assert.equal(store.getState().persistenceStatus, "recovery");
      store.getState().waterPlant("coral-flowers", 0);
      store.getState().advanceGrowth(2);
      assert.equal(storage.getItem(GARDEN_STORAGE_KEY), raw);
      assert.equal(storage.writes, 0);
    }
  }
});

test("failed migration write preserves the complete v1 original until explicit retry succeeds", () => {
  const storage = new MemoryStorage();
  const legacy = {
    ...savedState(),
    placements: savedState().placements.map(
      ({ growth: _growth, moisture: _moisture, ...plant }) => plant,
    ),
  };
  const raw = envelope(legacy, 1);
  storage.values.set(GARDEN_STORAGE_KEY, raw);
  const store = createGardenStore(storage);
  storage.failWrites = true;
  store.getState().waterPlant("coral-flowers", 0);
  assert.equal(store.getState().persistenceStatus, "unavailable");
  assert.equal(storage.getItem(GARDEN_STORAGE_KEY), raw);
  store.getState().advanceGrowth(2);
  assert.equal(storage.getItem(GARDEN_STORAGE_KEY), raw);
  storage.failWrites = false;
  assert.equal(store.getState().retrySave(), true);
  assert.equal(
    JSON.parse(storage.getItem(GARDEN_STORAGE_KEY)!).version,
    GARDEN_STORAGE_VERSION,
  );
  assert.deepEqual(
    createGardenStore(storage).getState().placements,
    store.getState().placements,
  );
});
