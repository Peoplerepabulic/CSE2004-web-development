import test from "node:test";
import assert from "node:assert/strict";
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { getLawnHeight, visualGroundPosition } from "../src/data/gardenTerrain";
import { createTurfGeometry } from "../src/components/canvas/islandGeometry";
import { createInitialPlacements } from "../src/data/gardenEditing";
import { createGroundedStone } from "../src/components/canvas/groundedGeometry";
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
      assert.ok(height >= 0.179999 && height <= 0.940001);
    }
  assert.ok(high - getLawnHeight(1.5, 2.7) >= 0.6 && high - getLawnHeight(1.5, 2.7) <= 0.9, "Terrace is 0.6–0.9 units above the low lawn");
  const saved = createInitialPlacements(),
    before = JSON.stringify(saved);
  saved.forEach((p) => visualGroundPosition(p.position));
  assert.equal(JSON.stringify(saved), before);
  assert.ok(Math.abs(visualGroundPosition([2.4, 0.27, -0.5])[1] - getLawnHeight(2.4, -0.5) - 0.09) < 1e-12);
  for (const [index, [x, z, rx, rz]] of steppingStones.entries()) {
    const stone = createGroundedStone(x, z, rx, rz, index * 0.53);
    const positions = stone.getAttribute("position");
    for (let i=0; i<positions.count; i++) {
      const clearance = positions.getY(i) - getLawnHeight(positions.getX(i), positions.getZ(i));
      assert.ok(clearance > 0.008 && clearance < 0.065, "Every stone vertex follows its local slope");
    }
    stone.dispose();
  }
  for (const [cx, cz, rx, rz] of [[-1.2,-1.1,1.585,1.28], [2.4,-0.5,1.65,.65]]) {
    for (const dx of [-1,1]) for (const dz of [-1,1]) {
      assert.ok(Math.abs(getLawnHeight(cx+dx*rx,cz+dz*rz)-getLawnHeight(cx,cz)) < 0.01, "Rigid foundation corners stay seated");
    }
  }
  mesh.geometry.dispose();
  (mesh.material as MeshBasicMaterial).dispose();
});
