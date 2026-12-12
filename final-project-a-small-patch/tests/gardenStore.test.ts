import { visualGroundPosition } from "../src/data/gardenTerrain";
import assert from "node:assert/strict";
import { getPlantVisualHeight } from "../src/data/plantAppearance.ts";
import { test } from "node:test";
import {
  cameraDefaults,
  gardenPlants,
  gardenZones,
  getNodeCameraView,
} from "../src/data/gardenData.ts";
import { createGardenStore } from "../src/store/useGardenStore.ts";
import type { TimeOfDay, ViewMode } from "../src/store/useGardenStore.ts";
import { getGroundHeight } from "../src/data/gardenEditing.ts";

const overview = () => ({ position: [12, 11, 16], target: [0, 0, 0] });

test("twelve-variety garden nodes have unique stable IDs, valid zone ownership and usable focus positions", () => {
  const nodes = [...gardenZones, ...gardenPlants];
  assert.deepEqual(
    gardenZones.map((zone) => zone.id),
    ["greenhouse", "flowerbeds", "nursery", "welcome"],
  );
  assert.equal(gardenPlants.length, 12);
  assert.equal(
    gardenPlants.filter((plant) => plant.kind === "seedling").length,
    5,
  );
  assert.equal(new Set(nodes.map((node) => node.id)).size, nodes.length);
  for (const plant of gardenPlants) {
    assert.ok(gardenZones.some((zone) => zone.id === plant.zoneId));
    assert.ok(plant.scale > 0);
  }
  for (const node of nodes) {
    const view = getNodeCameraView(node.id);
    assert.ok(view);
    assert.ok([...view.position, ...view.target].every(Number.isFinite));
    const distance = Math.hypot(
      ...view.position.map((value, i) => value - view.target[i]),
    );
    assert.ok(
      distance >= cameraDefaults.minDistance &&
        distance <= cameraDefaults.maxDistance,
    );
  }
  assert.equal(getNodeCameraView("unknown"), null);
});

test("initial state starts in a closed day garden overview with independent camera vectors", () => {
  const first = createGardenStore().getState();
  const second = createGardenStore().getState();
  assert.equal(first.selectedNodeId, null);
  assert.equal(first.isDrawerOpen, false);
  assert.equal(first.timeOfDay, "day");
  assert.equal(first.viewMode, "garden");
  assert.equal(first.overviewRevision, 0);
  assert.deepEqual(first.cameraView, overview());
  assert.notEqual(first.cameraView.position, cameraDefaults.position);
  assert.notEqual(first.cameraView.target, second.cameraView.target);
});

test("selecting a zone opens its drawer and focuses on its world anchor", () => {
  const store = createGardenStore();
  store.getState().selectNode("greenhouse");
  const state = store.getState();
  assert.equal(state.selectedNodeId, "greenhouse");
  assert.equal(state.isDrawerOpen, true);
  const target = visualGroundPosition([-1.2, 0.18, -1.1]);
  assert.deepEqual(state.cameraView.target, target);
  assert.deepEqual(state.cameraView.position, target.map((value, i) => value + [8,7,9][i]));
  assert.equal(state.overviewRevision, 0);
});

test("plant focus centers the enlarged canopy above its world position before applying the camera offset", () => {
  const store = createGardenStore();
  for (const id of ["coral-flowers", "nursery-gold"]) {
    const plant = gardenPlants.find((entry) => entry.id === id)!;
    const zone = gardenZones.find((entry) => entry.id === plant.zoneId)!;
    store.getState().selectNode(id);
    const state = store.getState();
    const target = zone.position.map(
      (value, index) => value + plant.position[index],
    );
    target[1] =
      visualGroundPosition([target[0], getGroundHeight(target[0], target[2]), target[2]])[1] +
      getPlantVisualHeight(plant, "bloom") * 0.45;
    assert.equal(state.selectedNodeId, id);
    assert.equal(state.isDrawerOpen, true);
    assert.deepEqual(state.cameraView.target, target);
    assert.deepEqual(
      state.cameraView.position,
      target.map((value, index) => value + plant.cameraOffset[index]),
    );
    assert.notEqual(state.cameraView.target, plant.position);
    assert.notEqual(state.cameraView.target, zone.position);
  }
});

test("unknown node IDs cannot replace a valid selection or open an empty drawer", () => {
  const store = createGardenStore();
  const initial = store.getState();
  store.getState().selectNode("unknown");
  assert.equal(store.getState(), initial);
  store.getState().selectNode("violet-flowers");
  const selected = store.getState();
  for (const id of ["", " greenhouse ", "__proto__", "missing-plant"]) {
    store.getState().selectNode(id);
    assert.equal(store.getState(), selected);
  }
});

test("closing and resetting atomically restore overview while retaining display preferences", () => {
  const store = createGardenStore();
  store.getState().setTimeOfDay("night");
  store.getState().setViewMode("list");
  const initialRevision = store.getState().overviewRevision;
  for (const action of ["closeDrawer", "resetOverview"] as const) {
    store.getState().selectNode("golden-flowers");
    const priorRevision = store.getState().overviewRevision;
    store.getState()[action]();
    const state = store.getState();
    assert.equal(state.selectedNodeId, null);
    assert.equal(state.isDrawerOpen, false);
    assert.deepEqual(state.cameraView, overview());
    assert.equal(state.timeOfDay, "night");
    assert.equal(state.viewMode, "list");
    assert.equal(state.overviewRevision, priorRevision + 1);
  }
  store.getState().resetOverview();
  assert.equal(store.getState().overviewRevision, initialRevision + 3);
});

test("view changes clear selection and camera focus; selecting the current view is a no-op", () => {
  const store = createGardenStore();
  for (const mode of ["list", "garden"] as const) {
    store.getState().selectNode("nursery-sage");
    const priorRevision = store.getState().overviewRevision;
    store.getState().setViewMode(mode);
    const state = store.getState();
    assert.equal(state.viewMode, mode);
    assert.equal(state.selectedNodeId, null);
    assert.equal(state.isDrawerOpen, false);
    assert.deepEqual(state.cameraView, overview());
    assert.equal(state.overviewRevision, priorRevision + 1);
    store.getState().selectNode("welcome");
    const selected = store.getState();
    store.getState().setViewMode(mode);
    assert.equal(store.getState(), selected);
  }
});

test("time changes preserve focus and invalid display modes cannot corrupt state", () => {
  const store = createGardenStore();
  store.getState().selectNode("nursery");
  const selected = store.getState();
  store.getState().setTimeOfDay("night");
  const night = store.getState();
  assert.equal(night.timeOfDay, "night");
  assert.equal(night.selectedNodeId, selected.selectedNodeId);
  assert.equal(night.cameraView, selected.cameraView);
  assert.equal(night.isDrawerOpen, true);
  assert.equal(night.overviewRevision, selected.overviewRevision);
  store.getState().setTimeOfDay("sunrise" as TimeOfDay);
  store.getState().setViewMode("unknown" as ViewMode);
  assert.equal(store.getState(), night);
});
