import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { getLawnHeight } from "../src/data/gardenTerrain.ts";
import { createRockGeometry } from "../src/components/canvas/islandGeometry.ts";
import { cameraDefaults } from "../src/data/gardenData.ts";
import type { CameraView } from "../src/data/gardenData.ts";
import {
  boundCameraView,
  getCameraFov,
  getOverviewProjection,
  stepCameraTransition,
} from "../src/components/canvas/cameraTransition.ts";

const start: CameraView = { position: [12, 11, 16], target: [0, 0, 0] };
const destination: CameraView = {
  position: [3.4, 5.68, 8.7],
  target: [-2.8, 0.18, 1.5],
};
const gap = (a: number[], b: number[]) =>
  Math.hypot(...a.map((value, i) => value - b[i]));

test("portrait fullscreen and postcard projections preserve the reference horizontal frustum", () => {
  const horizontalSpan = (fov: number, aspect: number) =>
    Math.tan((fov * Math.PI) / 360) * aspect;
  const referenceSpan = horizontalSpan(38, 0.85);
  for (const aspect of [0.4, 390 / 844, 0.7, 0.849]) {
    assert.ok(
      Math.abs(
        horizontalSpan(getCameraFov(aspect, true), aspect) - referenceSpan,
      ) < 1e-12,
    );
  }
  assert.ok(getCameraFov(390 / 844, true) > 60);
  assert.equal(getCameraFov(390 / 844, false), getCameraFov(390 / 844, true));
});

test("postcards retain their original framing and extreme ratios stay bounded", () => {
  for (const [aspect, expected] of [
    [0.85, 34],
    [1, 34],
    [1.15, 28],
    [2, 28],
  ]) {
    assert.equal(getCameraFov(aspect, true), expected);
  }
  for (const aspect of [0, 0.01, -1, NaN, Infinity]) {
    const fov = getCameraFov(aspect, true);
    assert.ok(Number.isFinite(fov) && fov >= 28 && fov <= 100);
  }
});

test("live camera projection is continuous across the old aspect thresholds", () => {
  for (const ratio of [0.85, 1.15]) {
    const left = getCameraFov(ratio - 0.0001, false);
    const right = getCameraFov(ratio + 0.0001, false);
    assert.ok(Math.abs(left - right) < 0.01);
  }
  assert.equal(getCameraFov(2, false), 28);
});

test("portrait canvas insets do not count the header or dock twice", () => {
  const canvas = { width: 390, height: 586, top: 108 };
  const frame = getOverviewProjection(canvas, 390, 844);
  assert.equal(frame.fov, getCameraFov(390 / 586, true));
  assert.equal(frame.offsetY, 0);
});

test("default roof and rock stay clear of the controls across screen sizes", () => {
  const rock = createRockGeometry();
  const points = rock.getAttribute("position");
  const p = new Vector3();
  for (const [width, height, inset] of [
    [1440, 900, 0],
    [1101, 667, 0],
    [1101, 541, 0],
    [1280, 720, 0],
    [844, 390, 0],
    [667, 375, 66],
    [568, 320, 66],
  ]) {
    const h = height - 2 * inset;
    const { fov, offsetY } = getOverviewProjection(
      { width, height: h, top: inset },
      width,
      height,
    );
    const camera = new PerspectiveCamera(fov, width / h, 0.1, 70);
    camera.position.set(...cameraDefaults.position);
    camera.lookAt(...cameraDefaults.target);
    camera.updateMatrixWorld();
    camera.setViewOffset(width, h, 0, offsetY, width, h);
    const screenY = () => inset + ((1 - p.project(camera).y) * h) / 2;

    // Back ridge of GreenhouseZone, including its beam and float amplitude.
    p.set(-1.2, getLawnHeight(-1.2, -1.1) + 2.7 + 0.09, -2.37);
    const short = height <= 540;
    assert.ok(screenY() >= (short ? inset + 6 : 95));
    let lowest = 0;
    for (let i = 0; i < points.count; i++) {
      p.fromBufferAttribute(points, i);
      p.y -= 0.045;
      lowest = Math.max(lowest, screenY());
    }
    assert.ok(height - lowest >= (short ? 120 : 180));
    assert.ok(lowest > height * 0.5);
  }
  rock.dispose();
});

test("camera approach is frame-rate independent and converges to the bounded destination", () => {
  const run = (frames: number, delta: number) => {
    let view = start;
    for (let i = 0; i < frames; i++)
      view = stepCameraTransition(view, destination, delta).view;
    return view;
  };
  assert.ok(gap(run(30, 1 / 30).position, run(60, 1 / 60).position) < 1e-8);
  let result = stepCameraTransition(start, destination, 1 / 60);
  for (let i = 0; i < 300 && !result.settled; i++)
    result = stepCameraTransition(result.view, destination, 1 / 60);
  assert.equal(result.settled, true);
  assert.deepEqual(result.view, boundCameraView(destination));
});

test("reduced motion snaps while hidden-tab deltas and invalid deltas remain bounded", () => {
  assert.deepEqual(stepCameraTransition(start, destination, 0, true), {
    view: boundCameraView(destination),
    settled: true,
  });
  assert.deepEqual(
    stepCameraTransition(start, destination, 50),
    stepCameraTransition(start, destination, 0.1),
  );
  for (const delta of [-1, NaN, Infinity]) {
    const result = stepCameraTransition(start, destination, delta);
    assert.ok(gap(result.view.position, start.position) < 1e-12);
    assert.deepEqual(result.view.target, start.target);
  }
});

test("retargeting starts from the actual pose and every intermediate pose respects orbit bounds", () => {
  let view = stepCameraTransition(start, destination, 0.1).view;
  const previous = view;
  const nextGoal: CameraView = { target: [3, 0.27, -1], position: [3, 40, -1] };
  view = stepCameraTransition(view, nextGoal, 1 / 60).view;
  assert.ok(
    gap(view.position, previous.position) <
      gap(boundCameraView(nextGoal).position, previous.position),
  );
  for (let i = 0; i < 180; i++) {
    view = stepCameraTransition(view, nextGoal, 1 / 60).view;
    const [x, y, z] = view.position.map(
      (value, axis) => value - view.target[axis],
    );
    const radius = Math.hypot(x, y, z);
    const phi = Math.atan2(Math.hypot(x, z), y);
    assert.ok(
      radius >= cameraDefaults.minDistance - 1e-9 &&
        radius <= cameraDefaults.maxDistance + 1e-9,
    );
    assert.ok(
      phi >= cameraDefaults.minPolarAngle - 1e-9 &&
        phi <= cameraDefaults.maxPolarAngle + 1e-9,
    );
  }
});
