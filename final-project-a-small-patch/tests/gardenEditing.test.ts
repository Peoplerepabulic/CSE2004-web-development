import { visualGroundPosition } from "../src/data/gardenTerrain";
import { getPlantVisualHeight } from "../src/data/plantAppearance.ts";
import { getGrowthStage } from "../src/data/plantGrowth.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { gardenPlants, getNodeCameraView } from "../src/data/gardenData.ts";
import {
  HISTORY_LIMIT,
  MAX_PLANTS,
  createInitialPlacements,
  findOpenPosition,
  getGroundHeight,
  validatePlacement,
} from "../src/data/gardenEditing.ts";
import { createGardenStore } from "../src/store/useGardenStore.ts";

const overview = { position: [12, 11, 16], target: [0, 0, 0] };

function assertEditingUnchanged(
  before: ReturnType<ReturnType<typeof createGardenStore>["getState"]>,
  after: ReturnType<ReturnType<typeof createGardenStore>["getState"]>,
) {
  assert.equal(after.placements, before.placements);
  assert.equal(after.past, before.past);
  assert.equal(after.future, before.future);
  assert.equal(after.editingMode, before.editingMode);
  assert.equal(after.cameraView, before.cameraView);
  assert.equal(after.selectedNodeId, before.selectedNodeId);
  assert.equal(after.isDrawerOpen, before.isDrawerOpen);
  assert.equal(after.canUndo, before.canUndo);
  assert.equal(after.canRedo, before.canRedo);
}

test("all six initial placements are valid, independently cloned and at the correct surface height", () => {
  const placements = createInitialPlacements();
  const other = createInitialPlacements();
  assert.equal(placements.length, 6);
  assert.deepEqual(
    placements.map((item) => item.id),
    gardenPlants
      .filter((item) => item.starter !== false)
      .map((item) => item.id),
  );
  for (const placement of placements) {
    assert.equal(
      validatePlacement(
        placement.plantId,
        placement.position[0],
        placement.position[2],
        placements,
        placement.id,
      ).valid,
      true,
      placement.id,
    );
    assert.equal(
      placement.position[1],
      placement.id.startsWith("nursery-") ? 0.27 : 0.18,
    );
    assert.notEqual(
      placement.position,
      other.find((item) => item.id === placement.id)!.position,
    );
  }
  assert.equal(getGroundHeight(2.4, -0.5), 0.27);
  assert.equal(getGroundHeight(2.4, 0.2), 0.18);
});

test("spatial validation rejects invalid coordinates, island edges and greenhouse clearance", () => {
  for (const [x, z] of [
    [NaN, 0],
    [0, Infinity],
    [-Infinity, NaN],
    [1e300, 0],
  ]) {
    const result = validatePlacement("golden-flowers", x, z, []);
    assert.equal(result.valid, false);
    assert.ok(result.reason);
  }
  for (const [x, z] of [
    [5, 0],
    [0, 3.5],
    [4, 2.4],
    [-1.2, -1.1],
    [0.7, -1.1],
  ])
    assert.equal(validatePlacement("golden-flowers", x, z, []).valid, false);
  assert.equal(validatePlacement("coral-flowers", 4.6, 0, []).valid, false);
  assert.equal(validatePlacement("golden-flowers", 4.6, 0, []).valid, true);
  assert.equal(validatePlacement("golden-flowers", 0.9, -1.1, []).valid, true);
  assert.equal(validatePlacement("unknown", 0, 2, []).valid, false);
});

test("overlap checks account for both plant footprints and ignore only the moved instance", () => {
  const placements = createInitialPlacements();
  const tree = placements[0];
  const [x, , z] = tree.position;
  assert.equal(
    validatePlacement("nursery-sage", x + 0.6, z, placements).valid,
    false,
  );
  assert.equal(validatePlacement(tree.plantId, x, z, placements).valid, false);
  assert.equal(
    validatePlacement(tree.plantId, x, z, placements, tree.id).valid,
    true,
  );
  assert.equal(
    validatePlacement(tree.plantId, x, z, placements, "missing").valid,
    false,
  );
});

test("open-spot search is deterministic, returns a valid world position and never mutates input", () => {
  const placements = createInitialPlacements();
  const snapshot = structuredClone(placements);
  for (const plant of gardenPlants) {
    const spot = findOpenPosition(plant.id, placements);
    assert.ok(spot);
    assert.deepEqual(findOpenPosition(plant.id, placements), spot);
    assert.equal(
      validatePlacement(plant.id, spot[0], spot[2], placements).valid,
      true,
    );
    assert.equal(spot[1], getGroundHeight(spot[0], spot[2]));
  }
  assert.deepEqual(placements, snapshot);
  assert.equal(findOpenPosition("unknown", placements), null);
});

test("beginning, changing and cancelling edit modes do not alter committed plants or history", () => {
  const store = createGardenStore();
  store.getState().selectNode("coral-flowers");
  const committed = store.getState().placements;
  store.getState().beginPlanting("golden-flowers");
  assert.deepEqual(store.getState().editingMode, {
    type: "plant",
    plantId: "golden-flowers",
  });
  assert.equal(store.getState().selectedNodeId, null);
  assert.equal(store.getState().isDrawerOpen, false);
  assert.deepEqual(store.getState().cameraView, overview);
  store.getState().beginMoving("coral-flowers");
  assert.deepEqual(store.getState().editingMode, {
    type: "move",
    placementId: "coral-flowers",
  });
  store.getState().cancelEditing();
  assert.deepEqual(store.getState().editingMode, { type: "browse" });
  assert.equal(store.getState().placements, committed);
  assert.equal(store.getState().past.length, 0);
  assert.equal(store.getState().future.length, 0);
  assert.equal(store.getState().canUndo, false);
  store.getState().beginPlanting("golden-flowers");
  store.getState().selectNode("nursery");
  assert.deepEqual(store.getState().editingMode, { type: "browse" });
  assert.equal(store.getState().selectedNodeId, "nursery");
});

test("failed add and move preserve every editing field except the helpful status message", () => {
  const store = createGardenStore();
  store.getState().beginPlanting("golden-flowers");
  let before = store.getState();
  assert.equal(store.getState().placeAt(-1.2, -1.1), false);
  assertEditingUnchanged(before, store.getState());
  assert.match(store.getState().statusMessage, /greenhouse/i);
  store.getState().beginMoving("coral-flowers");
  before = store.getState();
  assert.equal(store.getState().placeAt(NaN, 2), false);
  assertEditingUnchanged(before, store.getState());
  assert.equal(store.getState().movePlant("coral-flowers", 50, 50), false);
  assertEditingUnchanged(before, store.getState());
  assert.equal(store.getState().rotatePlant("coral-flowers", Infinity), false);
  assertEditingUnchanged(before, store.getState());
  assert.equal(store.getState().rotatePlant("missing", 1), false);
  assertEditingUnchanged(before, store.getState());
});

test("continuous planting clones catalog entries with unique IDs and one atomic undo step", () => {
  const store = createGardenStore();
  const original = structuredClone(gardenPlants);
  const initial = structuredClone(store.getState().placements);
  store.getState().beginPlanting("golden-flowers");
  const spot = findOpenPosition("golden-flowers", initial)!;
  assert.equal(store.getState().placeAt(spot[0], spot[2]), true);
  const added = store.getState().placements.at(-1)!;
  assert.notEqual(added.id, added.plantId);
  assert.equal(added.plantId, "golden-flowers");
  assert.equal(store.getState().selectedNodeId, null);
  assert.equal(store.getState().isDrawerOpen, false);
  assert.deepEqual(store.getState().editingMode, {
    type: "plant",
    plantId: "golden-flowers",
  });
  assert.deepEqual(store.getState().cameraView.target, [0, 0, 0]);
  assert.equal(store.getState().past.length, 1);
  store.getState().undo();
  assert.deepEqual(store.getState().placements, initial);
  assert.equal(store.getState().selectedNodeId, null);
  assert.equal(store.getState().isDrawerOpen, false);
  store.getState().redo();
  assert.equal(store.getState().placements.at(-1)!.id, added.id);
  store.getState().addToOpenSpot("golden-flowers");
  assert.equal(
    store.getState().selectedNodeId,
    store.getState().placements.at(-1)!.id,
  );
  assert.equal(store.getState().isDrawerOpen, true);
  assert.deepEqual(store.getState().editingMode, { type: "browse" });
  assert.equal(
    new Set(store.getState().placements.map((item) => item.id)).size,
    initial.length + 2,
  );
  assert.deepEqual(gardenPlants, original);
});

test("moving preserves instance identity, uses live world focus and commits exactly one step", () => {
  const store = createGardenStore();
  const plant = store
    .getState()
    .placements.find((item) => item.id === "nursery-gold")!;
  const before = structuredClone(plant);
  const spot = findOpenPosition(plant.plantId, store.getState().placements)!;
  store.getState().beginMoving(plant.id);
  assert.equal(store.getState().placeAt(spot[0], spot[2]), true);
  const moved = store
    .getState()
    .placements.find((item) => item.id === plant.id)!;
  assert.equal(moved.plantId, before.plantId);
  assert.equal(moved.rotation, before.rotation);
  assert.deepEqual(moved.position, spot);
  assert.equal(store.getState().past.length, 1);
  assert.deepEqual(
    store.getState().cameraView,
    getNodeCameraView(plant.id, store.getState().placements),
  );
  const height = getPlantVisualHeight(
    gardenPlants.find((item) => item.id === moved.plantId)!,
    getGrowthStage(moved.growth),
  );
  assert.deepEqual(store.getState().cameraView.target, [
    spot[0],
    visualGroundPosition(spot)[1] + height * 0.45,
    spot[2],
  ]);
  store.getState().undo();
  assert.deepEqual(
    store.getState().placements.find((item) => item.id === plant.id),
    before,
  );
});

test("a no-op move ends edit mode without adding history and rotation deltas stay normalized", () => {
  const store = createGardenStore();
  const plant = store.getState().placements[0];
  store.getState().beginMoving(plant.id);
  assert.equal(
    store.getState().placeAt(plant.position[0], plant.position[2]),
    true,
  );
  assert.equal(store.getState().past.length, 0);
  assert.equal(store.getState().selectedNodeId, plant.id);
  assert.deepEqual(store.getState().editingMode, { type: "browse" });
  assert.equal(store.getState().rotatePlant(plant.id, -Math.PI / 2), true);
  assert.equal(store.getState().placements[0].rotation, Math.PI * 1.5);
  assert.equal(store.getState().past.length, 1);
  assert.equal(store.getState().rotatePlant(plant.id, Math.PI * 2), true);
  assert.equal(store.getState().past.length, 1);
  store.getState().undo();
  assert.equal(store.getState().placements[0].rotation, 0);
});

test("removing a selected instance closes stale details; undo and redo restore coherent states", () => {
  const store = createGardenStore();
  store.getState().selectNode("coral-flowers");
  const original = structuredClone(store.getState().placements);
  assert.equal(store.getState().removePlant("coral-flowers"), true);
  assert.equal(store.getState().selectedNodeId, null);
  assert.equal(store.getState().isDrawerOpen, false);
  assert.deepEqual(store.getState().cameraView, overview);
  const afterRemoval = store.getState();
  store.getState().selectNode("coral-flowers");
  assert.equal(store.getState(), afterRemoval);
  store.getState().undo();
  assert.deepEqual(store.getState().placements, original);
  assert.equal(store.getState().selectedNodeId, null);
  assert.equal(store.getState().isDrawerOpen, false);
  store.getState().selectNode("coral-flowers");
  assert.equal(store.getState().isDrawerOpen, true);
  store.getState().redo();
  assert.equal(
    store.getState().placements.some((item) => item.id === "coral-flowers"),
    false,
  );
  assert.equal(store.getState().selectedNodeId, null);
});

test("capacity blocks additions while an existing plant can still be moved at the limit", () => {
  const store = createGardenStore();
  while (store.getState().placements.length < MAX_PLANTS)
    assert.equal(store.getState().addToOpenSpot("nursery-sage"), true);
  const full = store.getState();
  assert.equal(store.getState().addToOpenSpot("nursery-sage"), false);
  assertEditingUnchanged(full, store.getState());
  assert.equal(findOpenPosition("nursery-sage", full.placements), null);
  const placement = full.placements[0];
  assert.equal(
    validatePlacement(
      placement.plantId,
      placement.position[0],
      placement.position[2],
      full.placements,
      placement.id,
    ).valid,
    true,
  );
  store.getState().beginMoving(placement.id);
  assert.equal(
    store.getState().placeAt(placement.position[0], placement.position[2]),
    true,
  );
  assert.equal(store.getState().placements.length, MAX_PLANTS);
});

test("undo history is bounded and a new edit discards redo without reusing a prior clone ID", () => {
  const store = createGardenStore();
  for (let i = 0; i < HISTORY_LIMIT + 5; i++)
    store.getState().rotatePlant("coral-flowers", Math.PI / 8);
  assert.equal(store.getState().past.length, HISTORY_LIMIT);
  for (let i = 0; i < HISTORY_LIMIT; i++) store.getState().undo();
  assert.equal(store.getState().canUndo, false);
  assert.equal(store.getState().canRedo, true);
  assert.equal(store.getState().future.length, HISTORY_LIMIT);
  assert.ok(
    Math.abs(store.getState().placements[0].rotation - (5 * Math.PI) / 8) <
      1e-10,
  );
  store.getState().addToOpenSpot("golden-flowers");
  const oldId = store.getState().selectedNodeId;
  assert.equal(store.getState().canRedo, false);
  store.getState().undo();
  store.getState().addToOpenSpot("golden-flowers");
  assert.notEqual(store.getState().selectedNodeId, oldId);
  assert.equal(store.getState().future.length, 0);
});

test("undo snapshots do not share coordinate arrays and display preferences survive undo", () => {
  const store = createGardenStore();
  store.getState().setTimeOfDay("night");
  store.getState().setViewMode("list");
  store.getState().rotatePlant("coral-flowers", 0.4);
  assert.notEqual(
    store.getState().past[0][0].position,
    store.getState().placements[0].position,
  );
  store.getState().undo();
  assert.equal(store.getState().timeOfDay, "night");
  assert.equal(store.getState().viewMode, "list");
  assert.deepEqual(
    store.getState().cameraView,
    getNodeCameraView("coral-flowers", store.getState().placements),
  );
});

test("invalid IDs and invalid rotations cannot create placements or undo entries", () => {
  const store = createGardenStore();
  const before = store.getState();
  assert.equal(store.getState().addToOpenSpot("missing"), false);
  assert.equal(store.getState().removePlant("missing"), false);
  assert.equal(store.getState().movePlant("missing", 0, 2), false);
  assert.equal(store.getState().rotatePlant("golden-flowers", NaN), false);
  store.getState().beginPlanting("missing");
  store.getState().beginMoving("missing");
  assertEditingUnchanged(before, store.getState());
  assert.equal(store.getState().placements.length, 6);
});
