import test from "node:test";
import assert from "node:assert/strict";
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { getLawnHeight, visualGroundPosition } from "../src/data/gardenTerrain";
import { createTurfGeometry } from "../src/components/canvas/islandGeometry";
import { createInitialPlacements } from "../src/data/gardenEditing";
import { createGroundedStone, createGroundedBlock } from "../src/components/canvas/groundedGeometry";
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
      assert.ok(height >= 0.179999 && height <= 1.380001);
    }
  assert.ok(high - getLawnHeight(1.5, 2.7) >= 1.1 && high - getLawnHeight(1.5, 2.7) <= 1.25, "Terrace is 1.1–1.25 units above the low lawn");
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
      assert.ok(clearance > -0.023 && clearance < 0.033, "Every stone vertex follows its local slope");
    }
    stone.dispose();
  }
  mesh.geometry.dispose();
  (mesh.material as MeshBasicMaterial).dispose();
});


test("terrace foundations and steps are flat above, buried below, at every perimeter vertex", () => {
  const base = getLawnHeight(-1.2, -1.1);
  const blocks = [createGroundedBlock(-1.2,-1.1,3.17,2.56,base+.18),
    ...[1.42,1.67,1.92,2.17,2.42,2.67].map((z,i) => createGroundedBlock(-1.2,z-1.1,1.03+i*.025,.27,base+.13-i*.24,-1.2,-1.1))];
  blocks.forEach((block,i) => {
    const top = base + (i === 0 ? .18 : .13-(i-1)*.24);
    const p = block.getAttribute("position");
    let buried=0;
    for(let n=0;n<p.count;n++) {
      const y=p.getY(n)+base, ground=getLawnHeight(p.getX(n)-1.2,p.getZ(n)-1.1);
      if(Math.abs(y-top)<1e-6) assert.ok(y >= ground, "Top does not disappear into the lawn");
      else { assert.ok(y < ground-.069, "Skirt embeds at least .069 into ground"); buried++; }
    }
    assert.ok(buried>20); block.dispose();
  });
});
