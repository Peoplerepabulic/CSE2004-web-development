import assert from "node:assert/strict";
import { test } from "node:test";
import { createGardenStore } from "../src/store/useGardenStore";
import {
  GARDEN_STORAGE_KEY,
  GARDEN_STORAGE_VERSION,
  type GardenStorage,
} from "../src/store/gardenPersistence";
import { plantCatalog, getCatalogPlant } from "../src/data/plantCatalog";
import { findOpenPosition } from "../src/data/gardenEditing";
import { getGrowthStage, getGrowthStageLabel } from "../src/data/plantGrowth";
import { parseGardenFile, serializeGarden } from "../src/data/gardenTransfer";
import { buildOrganicPlant } from "../src/components/canvas/organicPlantGeometry";
import { makeBellCup } from "../src/components/canvas/newPlantGeometry";
import { ST_LOUIS_LOCATION } from "../src/data/weather";

const additions = ["mist-willow", "ivory-bells", "feather-fern"] as const;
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

// Fixed pre-expansion fixture: it must not derive its plants from today's catalog.
const legacyPlacements = [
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
];

test("all four old save versions restore six plants without inserting catalog additions", () => {
  assert.equal(GARDEN_STORAGE_VERSION, 4);
  assert.equal(plantCatalog.length, 9);
  for (const version of [1, 2, 3, 4]) {
    const storage = new MemoryStorage();
    const state = {
      placements: legacyPlacements,
      timeOfDay: version >= 3 ? "dusk" : "night",
      weather: "rain",
      atmosphereMode: "manual",
      weatherLocation: ST_LOUIS_LOCATION,
      selectedPlantId: "nursery-coral",
    };
    const raw = JSON.stringify({ version, state });
    storage.setItem(GARDEN_STORAGE_KEY, raw);
    const store = createGardenStore(storage);
    assert.equal(store.getState().persistenceStatus, "saved");
    assert.deepEqual(
      store.getState().placements,
      version === 1
        ? legacyPlacements.map((p) => ({ ...p, growth: 1, moisture: 0 }))
        : legacyPlacements,
    );
    assert.equal(
      storage.getItem(GARDEN_STORAGE_KEY),
      raw,
      "opening a save never rewrites it",
    );
  }
});

for (const id of additions) {
  test(`${id}: planting, four growth stages, movement, history and saved restoration`, () => {
    const storage = new MemoryStorage();
    const store = createGardenStore(storage);
    const original = store.getState().exportGarden();
    assert.equal(store.getState().addToOpenSpot(id), true);
    const instanceId = store.getState().selectedNodeId!;
    const current = () =>
      store.getState().placements.find((p) => p.id === instanceId)!;
    assert.equal(getGrowthStage(current().growth), "seed");
    assert.equal(store.getState().waterPlant(instanceId), true);
    assert.equal(getGrowthStage(current().growth), "sprout");
    store.getState().setWeather("rain");
    const stages = new Set(["seed", getGrowthStage(current().growth)]);
    for (let tick = 0; tick < 100; tick++) {
      store.getState().advanceGrowth(2);
      stages.add(getGrowthStage(current().growth));
    }
    assert.deepEqual([...stages], ["seed", "sprout", "mature", "bloom"]);
    const previous = structuredClone(current());
    const spot = findOpenPosition(id, store.getState().placements)!;
    assert.ok(spot);
    store.getState().beginMoving(instanceId);
    assert.equal(store.getState().placeAt(spot[0], spot[2]), true);
    assert.deepEqual(current().position, spot);
    store.getState().undo();
    assert.deepEqual(current(), previous);
    store.getState().redo();
    assert.deepEqual(current().position, spot);
    store.getState().rotatePlant(instanceId, Math.PI / 4);
    const beforeRemoval = store.getState().exportGarden();
    assert.equal(store.getState().removePlant(instanceId), true);
    assert.equal(store.getState().isDrawerOpen, false);
    store.getState().undo();
    assert.deepEqual(store.getState().exportGarden(), beforeRemoval);
    assert.deepEqual(
      createGardenStore(storage).getState().placements,
      beforeRemoval.placements,
    );
    const file = serializeGarden(beforeRemoval);
    const importing = createGardenStore();
    assert.equal(
      importing.getState().importGarden(parseGardenFile(file)),
      true,
    );
    assert.deepEqual(importing.getState().exportGarden(), beforeRemoval);
    importing.getState().undo();
    assert.deepEqual(importing.getState().exportGarden(), original);
  });
}

test("all nine varieties coexist and survive JSON export/import with partial growth", () => {
  const store = createGardenStore();
  for (const id of additions) assert.ok(store.getState().addToOpenSpot(id));
  const garden = store.getState().exportGarden();
  garden.placements.forEach((p, i) => {
    p.growth = i / 9;
    p.moisture = (9 - i) / 9;
    p.rotation = i * 0.4;
  });
  assert.deepEqual(parseGardenFile(serializeGarden(garden)), garden);
  const restored = createGardenStore();
  assert.ok(restored.getState().importGarden(garden));
  restored.getState().waterAll();
  assert.ok(restored.getState().placements.every((p) => p.moisture === 1));
  restored.getState().undo();
  assert.deepEqual(restored.getState().placements, garden.placements);
});

test("new final-stage wording distinguishes foliage without changing saved stage identity", () => {
  assert.equal(
    getGrowthStageLabel(getCatalogPlant("mist-willow")!, "bloom"),
    "Flourish",
  );
  assert.equal(
    getGrowthStageLabel(getCatalogPlant("feather-fern")!, "bloom"),
    "Flourish",
  );
  assert.equal(
    getGrowthStageLabel(getCatalogPlant("ivory-bells")!, "bloom"),
    "Bloom",
  );
  assert.equal(
    getGrowthStageLabel(getCatalogPlant("nursery-sage")!, "bloom"),
    "Bloom",
  );
});

test("new models stay below 6000 triangles each and have distinct mature and final geometry", () => {
  for (const id of additions) {
    const mature = buildOrganicPlant(id, false),
      full = buildOrganicPlant(id, true);
    assert.ok(full.getAttribute("position").count / 3 < 6000);
    assert.notEqual(
      mature.getAttribute("position").count,
      full.getAttribute("position").count,
    );
    mature.dispose();
    full.dispose();
  }
});

test("bell cups have outward-facing walls and inward-facing hollow interiors", () => {
  const cup = makeBellCup(),
    positions = cup.getAttribute("position"),
    normals = cup.getAttribute("normal");
  let outer = 0,
    inner = 0;
  for (let i = 0; i < positions.count; i++) {
    const r = Math.hypot(positions.getX(i), positions.getZ(i));
    if (Math.abs(positions.getY(i) - 0.1) > 1e-6) continue;
    const dot =
      normals.getX(i) * positions.getX(i) + normals.getZ(i) * positions.getZ(i);
    if (Math.abs(r - 0.11) < 1e-6) {
      assert.ok(dot > 0);
      outer++;
    }
    if (Math.abs(r - 0.09) < 1e-6) {
      assert.ok(dot < 0);
      inner++;
    }
  }
  assert.ok(outer > 0 && inner > 0);
  cup.dispose();
});
