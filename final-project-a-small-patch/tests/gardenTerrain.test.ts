import test from "node:test";
import assert from "node:assert/strict";
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { getLawnHeight, visualGroundPosition } from "../src/data/gardenTerrain";
import { createTurfGeometry } from "../src/components/canvas/islandGeometry";
import { createInitialPlacements } from "../src/data/gardenEditing";
import { steppingStones } from "../src/data/gardenDecor";

test("visual ground adapter exactly matches terrain raycasts, keeps legacy coordinates immutable", () => {
  const mesh = new Mesh(createTurfGeometry(), new MeshBasicMaterial());
  mesh.updateMatrixWorld();
  const ray = new Raycaster();
  let high = 0;
  for (let x = -4.6; x < 4.6; x += 0.37)
    for (let z = -3.2; z < 3.2; z += 0.31) {
      if (Math.hypot(x / 5, z / 3.5) > 1) continue;
      ray.set(new Vector3(x, 4, z), new Vector3(0, -1, 0));
      const hit = ray.intersectObject(mesh)[0];
      const height = getLawnHeight(x, z);
      high = Math.max(high, height);
      assert.ok(
        Math.abs(height - hit.point.y) < 1e-6,
        `Grounded at ${x}, ${z}`,
      );
      assert.ok(height >= 0.179999 && height <= 0.51);
    }
  assert.ok(high > 0.35, "Mounds are actually present");
  const saved = createInitialPlacements(),
    before = JSON.stringify(saved);
  saved.forEach((p) => visualGroundPosition(p.position));
  assert.equal(JSON.stringify(saved), before);
  assert.deepEqual(visualGroundPosition([2.4, 0.27, -0.5]), [2.4, 0.27, -0.5]);
  for (const [x, z] of steppingStones)
    assert.ok(
      Math.abs(getLawnHeight(x, z) - 0.18) < 0.012,
      "Stone foundation remains flat",
    );
  mesh.geometry.dispose();
  (mesh.material as MeshBasicMaterial).dispose();
});
