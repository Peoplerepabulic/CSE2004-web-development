import assert from "node:assert/strict";
import { test } from "node:test";
import { buildOrganicPlant } from "../src/components/canvas/organicPlantGeometry";
import {
  createInitialPlacements,
  findOpenPosition,
} from "../src/data/gardenEditing";
import { parseGardenFile, serializeGarden } from "../src/data/gardenTransfer";
import { getCatalogPlant, plantCatalog } from "../src/data/plantCatalog";
import { getGrowthStage, getGrowthStageLabel } from "../src/data/plantGrowth";
import { ST_LOUIS_LOCATION } from "../src/data/weather";
import {
  GARDEN_STORAGE_KEY,
  GARDEN_STORAGE_VERSION,
  type GardenStorage,
  type SavedGarden,
} from "../src/store/gardenPersistence";
import { createGardenStore } from "../src/store/useGardenStore";

const additions = ["mist-pine", "dusk-hydrangea", "splitleaf"] as const;

class MemoryStorage implements GardenStorage {
  values = new Map<string, string>();
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
  removeItem(key: string) {
    this.values.delete(key);
  }
}

// A fixed version-30 garden. Do not construct this fixture from today's catalog
// or placement helper: it must catch accidental changes to existing save data.
const previousGarden: SavedGarden = {
  placements: [
    {
      id: "coral-flowers",
      plantId: "coral-flowers",
      position: [-3.85, 0.18, 1.05],
      rotation: 0.3,
      growth: 0.7,
      moisture: 0.2,
    },
    {
      id: "golden-flowers",
      plantId: "golden-flowers",
      position: [-2.8, 0.18, 1.65],
      rotation: 0.6,
      growth: 0.15,
      moisture: 0,
    },
    {
      id: "violet-flowers",
      plantId: "violet-flowers",
      position: [-1.9, 0.18, 2.4],
      rotation: 0,
      growth: 1,
      moisture: 0.5,
    },
    {
      id: "nursery-sage",
      plantId: "nursery-sage",
      position: [1.45, 0.27, -0.5],
      rotation: 0.9,
      growth: 0.3,
      moisture: 0.9,
    },
    {
      id: "nursery-coral",
      plantId: "nursery-coral",
      position: [2.4, 0.27, -0.5],
      rotation: 1.8,
      growth: 0.8,
      moisture: 0.1,
    },
    {
      id: "nursery-gold",
      plantId: "nursery-gold",
      position: [3.35, 0.27, -0.5],
      rotation: 2.1,
      growth: 1,
      moisture: 0,
    },
    {
      id: "mist-willow-1",
      plantId: "mist-willow",
      position: [-3.6, 0.18, 0],
      rotation: 0.5,
      growth: 0.46,
      moisture: 0.7,
    },
    {
      id: "ivory-bells-2",
      plantId: "ivory-bells",
      position: [-0.9, 0.18, 2.25],
      rotation: 1.5,
      growth: 0.81,
      moisture: 0.3,
    },
    {
      id: "feather-fern-3",
      plantId: "feather-fern",
      position: [2.9, 0.18, 0.8],
      rotation: 2.5,
      growth: 0.05,
      moisture: 0.6,
    },
  ],
  timeOfDay: "dusk",
  weather: "rain",
  atmosphereMode: "manual",
  weatherLocation: { ...ST_LOUIS_LOCATION },
  selectedPlantId: "feather-fern",
};

test("twelve-variety catalog preserves the six-plant starter and an untouched nine-variety save", () => {
  assert.equal(plantCatalog.length, 12);
  assert.equal(new Set(plantCatalog.map((plant) => plant.id)).size, 12);
  assert.equal(GARDEN_STORAGE_VERSION, 4);
  assert.deepEqual(
    createInitialPlacements().map((plant) => plant.plantId),
    [
      "coral-flowers",
      "golden-flowers",
      "violet-flowers",
      "nursery-sage",
      "nursery-coral",
      "nursery-gold",
    ],
  );
  const storage = new MemoryStorage();
  const raw = JSON.stringify({ version: 4, state: previousGarden });
  storage.setItem(GARDEN_STORAGE_KEY, raw);
  const restored = createGardenStore(storage);
  assert.equal(restored.getState().persistenceStatus, "saved");
  assert.deepEqual(restored.getState().exportGarden(), previousGarden);
  assert.equal(storage.getItem(GARDEN_STORAGE_KEY), raw);
  assert.deepEqual(
    parseGardenFile(serializeGarden(previousGarden)),
    previousGarden,
  );
});

for (const plantId of additions) {
  test(`${plantId}: fallback planting, growth, edits, history and save round trip`, () => {
    const storage = new MemoryStorage();
    const store = createGardenStore(storage);
    const original = store.getState().exportGarden();
    store.getState().setGraphicsAvailable(false);
    assert.equal(store.getState().addToOpenSpot(plantId), true);
    const instanceId = store.getState().selectedNodeId!;
    const current = () =>
      store.getState().placements.find((plant) => plant.id === instanceId)!;
    assert.equal(getGrowthStage(current().growth), "seed");
    assert.equal(store.getState().waterPlant(instanceId), true);
    const stages = new Set(["seed", getGrowthStage(current().growth)]);
    const editsBeforeGrowth = store.getState().past.length;
    store.getState().setWeather("rain");
    for (let tick = 0; tick < 200 && current().growth < 1; tick++) {
      store.getState().advanceGrowth(2);
      stages.add(getGrowthStage(current().growth));
    }
    assert.deepEqual([...stages], ["seed", "sprout", "mature", "bloom"]);
    assert.equal(store.getState().past.length, editsBeforeGrowth);

    const beforeMove = structuredClone(current());
    const destination = findOpenPosition(plantId, store.getState().placements);
    assert.ok(destination, "an alternative open position is available");
    store.getState().beginMoving(instanceId);
    assert.equal(store.getState().placeAt(destination[0], destination[2]), true);
    assert.deepEqual(current().position, destination);
    store.getState().undo();
    assert.deepEqual(current(), beforeMove);
    store.getState().redo();
    assert.deepEqual(current().position, destination);

    store.getState().rotatePlant(instanceId, Math.PI / 4);
    assert.equal(current().rotation, Math.PI / 4);
    store.getState().undo();
    assert.equal(current().rotation, 0);
    store.getState().redo();
    assert.equal(current().rotation, Math.PI / 4);

    const completed = store.getState().exportGarden();
    assert.equal(store.getState().removePlant(instanceId), true);
    assert.equal(store.getState().isDrawerOpen, false);
    assert.equal(store.getState().selectedNodeId, null);
    store.getState().undo();
    assert.deepEqual(store.getState().exportGarden(), completed);
    store.getState().redo();
    assert.equal(current(), undefined);
    store.getState().undo();
    assert.deepEqual(
      createGardenStore(storage).getState().exportGarden(),
      completed,
    );

    const imported = createGardenStore();
    assert.ok(
      imported.getState().importGarden(parseGardenFile(serializeGarden(completed))),
    );
    assert.deepEqual(imported.getState().exportGarden(), completed);
    imported.getState().undo();
    assert.deepEqual(imported.getState().exportGarden(), original);
    imported.getState().redo();
    assert.deepEqual(imported.getState().exportGarden(), completed);
  });
}

test("all twelve varieties round-trip together and Water all remains one reversible action", () => {
  const store = createGardenStore();
  assert.ok(store.getState().importGarden(previousGarden));
  for (const id of additions) assert.ok(store.getState().addToOpenSpot(id));
  const garden = store.getState().exportGarden();
  assert.equal(garden.placements.length, 12);
  garden.placements.forEach((plant, index) => {
    plant.growth = index / 12;
    plant.moisture = index === 11 ? 1 : index / 15;
  });
  assert.deepEqual(parseGardenFile(serializeGarden(garden)), garden);
  assert.ok(store.getState().importGarden(garden));
  store.getState().setGraphicsAvailable(false);
  const previousHistoryLength = store.getState().past.length;
  assert.equal(store.getState().waterAll(), true);
  assert.equal(store.getState().past.length, previousHistoryLength + 1);
  const watered = store.getState().exportGarden();
  assert.ok(watered.placements.every((plant) => plant.moisture === 1));
  assert.deepEqual(
    watered.placements.map((plant) => plant.growth),
    garden.placements.map((plant) => plant.growth),
  );
  assert.equal(store.getState().waterAll(), false);
  assert.equal(store.getState().past.length, previousHistoryLength + 1);
  store.getState().undo();
  assert.deepEqual(store.getState().exportGarden(), garden);
  store.getState().redo();
  assert.deepEqual(store.getState().exportGarden(), watered);
});

test("new tree and foliage finish at Flourish while hydrangea flowers finish at Bloom", () => {
  for (const id of additions) {
    const plant = getCatalogPlant(id)!;
    assert.equal(plant.starter, false);
    assert.equal(
      getGrowthStageLabel(plant, "bloom"),
      id === "dusk-hydrangea" ? "Bloom" : "Flourish",
    );
    assert.equal(getGrowthStageLabel(plant, "mature"), "Mature");
  }
});

test("second plant batch uses lightweight distinct mature and final forms", () => {
  for (const id of additions) {
    const mature = buildOrganicPlant(id, false);
    const full = buildOrganicPlant(id, true);
    assert.ok(
      full.getAttribute("position").count / 3 < 6000,
      `${id}: triangle budget`,
    );
    assert.notDeepEqual(
      mature.getAttribute("position").array,
      full.getAttribute("position").array,
      `${id}: visible final growth`,
    );
    mature.dispose();
    full.dispose();
  }
});
