import test from "node:test";
import assert from "node:assert/strict";
import {
  createWaterfallGeometry,
  waterfallFlow,
  WATERFALL_END_Y,
  WATERFALL_SEGMENTS,
} from "../src/components/canvas/waterfallGeometry";
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { createTurfGeometry } from "../src/components/canvas/islandGeometry";

test("waterfall starts above the actual rim, falls below the island, and stays outside the planting area", () => {
  const geometry = createWaterfallGeometry();
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  const turf = new Mesh(createTurfGeometry(), new MeshBasicMaterial());
  turf.updateMatrixWorld();
  const ray = new Raycaster();
  let previousY = Infinity;
  for (let row = 0; row <= WATERFALL_SEGMENTS; row++) {
    const i = row * 11;
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    assert.ok(y <= previousY + 0.00001, "Stream travels continuously downhill");
    assert.ok(
      Math.hypot(x / 5, z / 3.5) > 1,
      "No existing planting surface is covered",
    );
    assert.equal(uv.getY(i), Math.fround(row / WATERFALL_SEGMENTS));
    if (row === 0) {
      ray.set(new Vector3(x, 2, z), new Vector3(0, -1, 0));
      const hit = ray.intersectObject(turf)[0];
      assert.ok(
        hit && y > hit.point.y && y - hit.point.y < 0.08,
        "Mouth is grounded on the turf rim",
      );
    }
    previousY = y;
  }
  assert.ok(Math.abs(previousY - WATERFALL_END_Y) < 0.001);
  assert.ok(previousY < -4.5);
  assert.ok(
    geometry.index!.count / 3 < 800,
    "Stream has a bounded, small triangle budget",
  );
  // Outward normals retain a visible water column from either side of the island.
  const normals = geometry.getAttribute("normal");
  assert.ok(normals.getX(11 * 16) > 0, "Right edge faces outward");
  assert.ok(normals.getX(11 * 16 + 5) < 0, "Left edge faces outward");
  geometry.dispose();
  turf.geometry.dispose();
  (turf.material as MeshBasicMaterial).dispose();
});

test("rain increases both volume and speed while clear weather keeps a flowing waterfall", () => {
  const clear = waterfallFlow(0),
    rain = waterfallFlow(1),
    between = waterfallFlow(0.5);
  assert.ok(clear.width > 0 && clear.speed > 0);
  assert.ok(rain.width > clear.width * 1.5);
  assert.ok(rain.speed > clear.speed * 1.4);
  assert.ok(between.width > clear.width && between.width < rain.width);
  assert.deepEqual(waterfallFlow(-1), clear);
  assert.deepEqual(waterfallFlow(2), rain);
});
