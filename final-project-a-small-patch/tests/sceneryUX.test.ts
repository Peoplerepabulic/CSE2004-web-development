import test from "node:test";
import assert from "node:assert/strict";
import {
  CAMERA_IDLE_MS,
  IDLE_RETURN_SECONDS,
  canReturnCamera,
  idleCameraView,
} from "../src/components/canvas/cameraIdle";
import { supportsWebGL2 } from "../src/components/canvas/webglSupport";
import { createGardenStore } from "../src/store/useGardenStore";
import { getOverviewCameraView } from "../src/data/gardenData";

test("inspection and editing never allow an idle return; overview waits two minutes", () => {
  const state = {
    editingMode: { type: "browse" },
    selectedNodeId: null,
    isDrawerOpen: false,
    isPostcardMode: false,
  };
  assert.ok(CAMERA_IDLE_MS >= 120_000);
  assert.ok(IDLE_RETURN_SECONDS >= 2);
  assert.equal(canReturnCamera(state), true);
  assert.equal(
    canReturnCamera({ ...state, selectedNodeId: "coral-flowers" }),
    false,
  );
  assert.equal(
    canReturnCamera({ ...state, editingMode: { type: "water" } }),
    false,
  );
  assert.equal(canReturnCamera({ ...state, isPostcardMode: true }), false);
  assert.equal(canReturnCamera({ ...state, isDrawerOpen: true }), false);
  const start = {
    position: [8, 7, 4] as [number, number, number],
    target: [0, 0.2, 0] as [number, number, number],
  };
  const goal = getOverviewCameraView();
  assert.notDeepEqual(
    idleCameraView(start, goal, 2),
    idleCameraView(start, goal, 2.4),
  );
  assert.deepEqual(
    idleCameraView(start, goal, 2.4),
    idleCameraView(start, goal, 3),
  );
});

test("growth and weather changes do not replace an inspection camera", () => {
  const store = createGardenStore();
  store.getState().selectNode("coral-flowers");
  const camera = store.getState().cameraView;
  for (let i = 0; i < 130; i++) store.getState().advanceGrowth(1);
  assert.equal(store.getState().cameraView, camera);
  assert.equal(store.getState().selectedNodeId, "coral-flowers");
});

test("blocked or throwing WebGL context fails cleanly; successful probe releases its context", () => {
  const factory = (getContext: () => unknown) => () =>
    ({ getContext }) as unknown as HTMLCanvasElement;
  assert.equal(supportsWebGL2(factory(() => null)), false);
  assert.equal(
    supportsWebGL2(
      factory(() => {
        throw new Error("blocked");
      }),
    ),
    false,
  );
  let released = false;
  assert.equal(
    supportsWebGL2(
      factory(() => ({
        getExtension: () => ({
          loseContext: () => {
            released = true;
          },
        }),
      })),
    ),
    true,
  );
  assert.equal(released, true);
});
