import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera, Vector3, Vector4 } from "three";
import { cameraDefaults } from "../src/data/gardenData.ts";
import { getPostcardLayout } from "../src/data/postcardLayout.ts";
import { NIGHT_MOON_UV } from "../src/data/skyLife.ts";
import {
  getCameraFov,
  getOverviewProjection,
} from "../src/components/canvas/cameraTransition.ts";
import {
  buildSkyIslands,
  placeSkyIslands,
} from "../src/components/canvas/skyIslandGeometry.ts";

const data = buildSkyIslands();

test("sky islands share a deterministic, finite triangle buffer under 400 faces", () => {
  assert.deepEqual(data, buildSkyIslands());
  assert.equal(data.position.length, data.color.length);
  assert.equal(data.position.length, 3 * data.island.length);
  assert.ok(data.position.every(Number.isFinite) && data.color.every(Number.isFinite));
  assert.ok(data.position.length / 9 < 400);
  assert.deepEqual(new Set(data.island), new Set([0, 1]));
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (let i = 0; i < data.island.length; i += 3) {
    assert.equal(data.island[i], data.island[i + 1]);
    assert.equal(data.island[i], data.island[i + 2]);
    a.fromArray(data.position, i * 3);
    b.fromArray(data.position, i * 3 + 3);
    c.fromArray(data.position, i * 3 + 6);
    assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-12);
  }
});

test("each garden drifts on a different cycle without changing its footprint", () => {
  const pine = new Vector4(), garden = new Vector4();
  const at = (seconds: number) => placeSkyIslands(pine, garden, 0.5, 1.6, seconds, 0);
  at(0);
  const start = [pine.clone(), garden.clone()];
  at(19);
  assert.ok(Math.abs(pine.y - start[0].y) < 1e-8);
  assert.ok(Math.abs(garden.y - start[1].y) > 0.05);
  at(27);
  assert.ok(Math.abs(garden.y - start[1].y) < 1e-8);
  for (let t = 0; t < 54; t += 0.5) {
    at(t);
    [pine, garden].forEach((pose, i) => {
      const { x, y, z, w } = start[i];
      assert.deepEqual([pose.x, pose.z, pose.w], [x, z, w]);
      assert.ok(Math.abs(pose.y - y) <= 0.21);
    });
  }
});

function checkFrame(width: number, height: number, fov: number, offsetY: number) {
  const camera = new PerspectiveCamera(fov, width / height, 0.1, 70);
  camera.position.set(...cameraDefaults.position);
  camera.lookAt(...cameraDefaults.target);
  camera.updateMatrixWorld();
  camera.setViewOffset(width, height, 0, offsetY, width, height);
  const m = camera.projectionMatrix.elements;
  const poses = [new Vector4(), new Vector4()];
  const axis = new Vector3(0, 1, 0), vertex = new Vector3();
  const yaw = Math.atan2(camera.position.x, camera.position.z);
  for (const t of [0, 5, 8, 14, 20]) {
    for (const painted of [0, 1]) {
      placeSkyIslands(poses[0], poses[1], 1 / m[0], width / height, t, painted);
      data.island.forEach((id, i) => {
        const { x, y, z, w } = poses[id];
        vertex.fromArray(data.position, i * 3).multiplyScalar(w);
        vertex.x += x;
        vertex.y += y;
        vertex.z += z;
        vertex.applyAxisAngle(axis, yaw).project(camera);
        const label = `${width}×${height} island ${id}`;
        assert.ok(Math.abs(vertex.x) < 0.99 && Math.abs(vertex.y) < 0.99, label);
        if (!painted) {
          const dx = (0.5 * vertex.x + 0.5 - NIGHT_MOON_UV[0]) * width / height;
          const dy = 0.5 * vertex.y + 0.5 - NIGHT_MOON_UV[1];
          assert.ok(Math.hypot(dx, dy) > 0.045, label + " near moon");
        }
      });
    }
  }
}

test("default skyline stays in frame and clear of the crescent on phones and desktops", () => {
  for (const [width, height, top, bottom] of [
    [1440, 900, 0, 0], [1101, 667, 0, 0], [844, 390, 0, 0], [568, 320, 66, 66],
    [390, 844, 108, 150], [320, 568, 108, 150], [1024, 768, 0, 0],
  ]) {
    const h = height - top - bottom;
    const view = getOverviewProjection({ width, height: h, top }, width, height);
    checkFrame(width, h, view.fov, view.offsetY);
  }
});

test("both islands fit the landscape and square postcard image areas", () => {
  for (const format of ["landscape", "square"] as const) {
    const { imageWidth: w, imageHeight: h } = getPostcardLayout(format);
    checkFrame(w, h, getCameraFov(w / h, true), 0);
  }
});
