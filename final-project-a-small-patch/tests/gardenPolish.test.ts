import { visualGroundPosition } from "../src/data/gardenTerrain";
import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createGardenStore, useGardenStore } from "../src/store/useGardenStore";
import { GARDEN_STORAGE_KEY } from "../src/store/gardenPersistence";
import {
  parseGardenFile,
  serializeGarden,
  MAX_GARDEN_FILE_BYTES,
} from "../src/data/gardenTransfer";
import { gardenZones } from "../src/data/gardenData";
import { SceneFallback } from "../src/components/ui/PreviewBoundary";
import { GardenWorkbench } from "../src/components/ui/GardenWorkbench";

const create = () => createGardenStore();

test("Water all is one reversible moisture transaction without instant growth", () => {
  const store = create();
  const before = store.getState().exportGarden();
  store.getState().beginWatering();
  assert.equal(store.getState().waterAll(), true);
  assert.equal(store.getState().past.length, 1);
  assert.equal(store.getState().editingMode.type, "water");
  assert.ok(store.getState().placements.every((p) => p.moisture === 1));
  assert.deepEqual(
    store.getState().placements.map((p) => p.growth),
    before.placements.map((p) => p.growth),
  );
  assert.equal(store.getState().waterAll(), false);
  assert.equal(store.getState().past.length, 1);
  store.getState().advanceGrowth(2);
  const growing = store.getState().placements.map((p) => p.growth);
  store.getState().undo();
  assert.deepEqual(
    store.getState().placements.map((p) => p.moisture),
    before.placements.map((p) => p.moisture),
  );
  assert.deepEqual(
    store.getState().placements.map((p) => p.growth),
    growing,
  );
  store.getState().redo();
  assert.ok(store.getState().placements.every((p) => p.moisture > 0.9));
  assert.deepEqual(
    store.getState().placements.map((p) => p.growth),
    growing,
  );
});

test("bulk care and layout history compose while ongoing growth keeps its original semantics", () => {
  const store = create();
  const id = store.getState().placements[0].id;
  store.getState().rotatePlant(id, Math.PI / 4);
  store.getState().waterAll();
  store.getState().rotatePlant(id, Math.PI / 4);
  store.getState().advanceGrowth(2);
  const growth = store.getState().placements[0].growth;
  store.getState().undo();
  assert.ok(store.getState().placements[0].moisture > 0.9);
  store.getState().undo();
  assert.equal(store.getState().placements[0].moisture, 0);
  store.getState().undo();
  assert.equal(store.getState().placements[0].rotation, 0);
  assert.equal(store.getState().placements[0].growth, growth);
  store.getState().redo();
  store.getState().redo();
  store.getState().redo();
  assert.equal(store.getState().placements[0].rotation, Math.PI / 2);
  assert.ok(store.getState().placements[0].moisture > 0.9);
});

test("Water all undo does not rewind moisture of already-full plants", () => {
  const store = create();
  const id = store.getState().placements[0].id;
  store.getState().waterPlant(id, 2000);
  store.getState().waterAll();
  store.getState().advanceGrowth(2);
  const fullPlantMoisture = store.getState().placements[0].moisture;
  store.getState().undo();
  assert.equal(store.getState().placements[0].moisture, fullPlantMoisture);
  assert.equal(store.getState().placements[1].moisture, 0);
});

test("history keeps existing selection fresh and removes a deleted selection synchronously", () => {
  const store = create();
  const id = store.getState().placements[0].id;
  store.getState().rotatePlant(id, Math.PI / 4);
  store.getState().undo();
  assert.equal(store.getState().isDrawerOpen, true);
  assert.equal(store.getState().selectedNodeId, id);
  assert.equal(store.getState().placements[0].rotation, 0);
  store.getState().redo();
  assert.equal(store.getState().isDrawerOpen, true);
  assert.equal(store.getState().addToOpenSpot("golden-flowers"), true);
  assert.equal(store.getState().isDrawerOpen, true);
  store.getState().undo();
  assert.equal(store.getState().isDrawerOpen, false);
  assert.equal(store.getState().selectedNodeId, null);
});

test("rain hydrates silently without recording history, even without WebGL", () => {
  const store = create();
  store.getState().setGraphicsAvailable(false);
  store.getState().setWeather("rain");
  const status = store.getState().statusMessage;
  for (let i = 0; i < 30; i++) store.getState().advanceGrowth(1);
  assert.ok(store.getState().placements.every((p) => p.moisture > 0.5));
  assert.equal(store.getState().past.length, 0);
  assert.equal(store.getState().statusMessage, status);
});

test("all four regions have camera targets and a lightweight fallback selection", () => {
  const store = create();
  for (const zone of gardenZones) {
    store.getState().setGraphicsAvailable(true);
    store.getState().visitZone(zone.id);
    assert.equal(store.getState().selectedNodeId, zone.id);
    assert.deepEqual(store.getState().cameraView.target, visualGroundPosition(zone.position));
    assert.equal(store.getState().isDrawerOpen, true);
    store.getState().setGraphicsAvailable(false);
    store.getState().visitZone(zone.id);
    assert.equal(store.getState().isDrawerOpen, false);
    assert.ok(store.getState().statusMessage.includes(zone.label));
  }
});

test("JSON round trip restores exactly the saved data and excludes temporary UI/history state", () => {
  const store = create();
  store.getState().setTimeOfDay("night");
  store.getState().waterAll();
  const json = serializeGarden(store.getState().exportGarden());
  assert.deepEqual(parseGardenFile(json), store.getState().exportGarden());
  assert.equal(JSON.parse(json).state.past, undefined);
  assert.equal(JSON.parse(json).state.wateringEvent, undefined);
});

test("invalid, oversized, future-version, overlapping and unknown-plant imports are rejected", () => {
  assert.throws(() => parseGardenFile("{"), /valid JSON/);
  assert.throws(() => parseGardenFile("{}"), /not an A Small Patch/);
  assert.throws(
    () => parseGardenFile(" ".repeat(MAX_GARDEN_FILE_BYTES + 1)),
    /256 KB/,
  );
  const envelope = JSON.parse(
    serializeGarden(create().getState().exportGarden()),
  );
  assert.throws(
    () => parseGardenFile(JSON.stringify({ ...envelope, version: 999 })),
    /unsupported version/,
  );
  for (const alter of [
    (state: any) => {
      state.placements[0].plantId = "not-a-plant";
    },
    (state: any) => {
      state.placements[0].moisture = -1;
    },
    (state: any) => {
      state.placements[1].position = [...state.placements[0].position];
    },
    (state: any) => {
      state.placements[1].id = state.placements[0].id;
    },
  ]) {
    const file = structuredClone(envelope);
    alter(file.state);
    assert.throws(
      () => parseGardenFile(JSON.stringify(file)),
      /invalid plants/,
    );
    const store = create();
    const before = store.getState();
    assert.equal(store.getState().importGarden(file.state), false);
    assert.equal(store.getState(), before);
  }
});

test("import is a single undoable transaction including settings, vitality and persistence", () => {
  const saved = new Map<string, string>();
  const storage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => {
      saved.set(key, value);
    },
    removeItem: (key: string) => {
      saved.delete(key);
    },
  };
  const store = createGardenStore(storage);
  const before = store.getState().exportGarden();
  const other = create();
  other.getState().setTimeOfDay("night");
  other.getState().setWeather("rain");
  other.getState().removePlant(other.getState().placements[0].id);
  other.getState().waterAll();
  const imported = other.getState().exportGarden();
  assert.equal(store.getState().importGarden(imported), true);
  assert.equal(store.getState().past.length, 1);
  assert.deepEqual(store.getState().exportGarden(), imported);
  store.getState().undo();
  assert.deepEqual(store.getState().exportGarden(), before);
  assert.deepEqual(JSON.parse(saved.get(GARDEN_STORAGE_KEY)!).state, before);
  store.getState().redo();
  assert.deepEqual(store.getState().exportGarden(), imported);
  assert.deepEqual(
    createGardenStore(storage).getState().exportGarden(),
    imported,
  );
  store.getState().undo();
  store.getState().waterAll();
  assert.equal(store.getState().canRedo, false);
});

test("exported objects are independent of live state and history", () => {
  const store = create();
  const copy = store.getState().exportGarden();
  copy.placements[0].position[0] = 999;
  copy.weatherLocation.name = "changed";
  assert.notEqual(store.getState().placements[0].position[0], 999);
  assert.notEqual(store.getState().weatherLocation.name, "changed");
});

test("care and import obey postcard guard and the existing bounded history", () => {
  const store = create();
  for (let i = 0; i < 40; i++) {
    store.getState().waterAll();
    store.getState().advanceGrowth(1);
  }
  assert.equal(store.getState().past.length, 30);
  store.getState().enterPostcard();
  const before = store.getState();
  assert.equal(store.getState().waterAll(), false);
  assert.equal(
    store.getState().importGarden(create().getState().exportGarden()),
    false,
  );
  assert.equal(store.getState(), before);
});

test("fallback and workbench render usable care and archive controls without a 3D renderer", () => {
  const fallback = renderToStaticMarkup(createElement(SceneFallback));
  assert.match(fallback, /Open workbench/);
  assert.match(fallback, /Water all/);
  const workbench = renderToStaticMarkup(createElement(GardenWorkbench));
  assert.match(workbench, /Water all/);
  assert.match(workbench, /Export garden/);
  assert.match(workbench, /Import garden/);
  assert.equal(useGardenStore.getState().graphicsAvailable, null);
});

test("planting feedback identifies only the new instance and never survives history or export", () => {
  const store = createGardenStore();
  assert.equal(store.getState().plantingEvent, null);
  assert.equal(store.getState().addToOpenSpot("golden-flowers"), true);
  const state = store.getState();
  const event = state.plantingEvent!;
  assert.equal(event.plantId, state.placements.at(-1)!.id);
  assert.deepEqual(event.position, state.placements.at(-1)!.position);
  assert.notEqual(event.position, state.placements.at(-1)!.position);
  assert.ok(Number.isFinite(event.startedAt));
  assert.equal("plantingEvent" in state.exportGarden(), false);
  state.undo();
  assert.equal(store.getState().plantingEvent, null);
  store.getState().redo();
  assert.equal(store.getState().plantingEvent, null);
  assert.equal(store.getState().placements.at(-1)!.id, event.plantId);
  store.getState().addToOpenSpot("nursery-gold");
  assert.ok(store.getState().plantingEvent!.sequence > event.sequence);
  store.getState().importGarden(store.getState().exportGarden());
  assert.equal(store.getState().plantingEvent, null);
});

test("graphics loss and retry preserve edits, selection, weather, and undo history", () => {
  const store = createGardenStore();
  store.getState().addToOpenSpot("nursery-gold");
  store.getState().setTimeOfDay("night");
  const before = store.getState();
  for (const available of [false, null, true, false] as const) {
    store.getState().setGraphicsAvailable(available);
    const state = store.getState();
    assert.equal(state.placements, before.placements);
    assert.equal(state.past, before.past);
    assert.equal(state.selectedNodeId, before.selectedNodeId);
    assert.equal(state.timeOfDay, "night");
    assert.deepEqual(state.exportGarden(), before.exportGarden());
  }
  store.getState().undo();
  assert.equal(
    store.getState().placements.length,
    before.placements.length - 1,
  );
});
