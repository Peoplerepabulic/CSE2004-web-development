import { getLawnHeight } from "../src/data/gardenTerrain";
import test from "node:test";
import assert from "node:assert/strict";
import {
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
  IcosahedronGeometry,
} from "three";
import type { BufferGeometry } from "three";
import {
  createTurfGeometry,
  createRockGeometry,
  TURF_RINGS,
  ROCK_RINGS,
  islandRingPoint,
} from "../src/components/canvas/islandGeometry";
import { createCloudGeometry } from "../src/components/canvas/cloudGeometry";
import {
  getScenePalette,
  greenhouseLampLevels,
  GREENHOUSE_LAMP,
} from "../src/components/canvas/scenePalettes";

function triangleCount(geometry: BufferGeometry) {
  return (geometry.index?.count ?? geometry.getAttribute("position").count) / 3;
}
function assertClosed(geometry: BufferGeometry) {
  const vertices = geometry.getAttribute("position");
  const indices = geometry.index;
  const edges = new Map<string, number>();
  const point = (index: number) =>
    [vertices.getX(index), vertices.getY(index), vertices.getZ(index)]
      .map((n) => n.toFixed(5))
      .join(",");
  for (let i = 0; i < (indices?.count ?? vertices.count); i += 3) {
    const triangle = [0, 1, 2].map((j) =>
      point(indices ? indices.getX(i + j) : i + j),
    );
    assert.equal(new Set(triangle).size, 3, "No degenerate face");
    for (let j = 0; j < 3; j++) {
      const key = [triangle[j], triangle[(j + 1) % 3]].sort().join("|");
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  }
  for (const count of edges.values())
    assert.equal(count, 2, "Every edge belongs to two faces");
}

test("turf and rock are closed outward-facing shells and retain the planting plane", () => {
  const turf = createTurfGeometry(),
    rock = createRockGeometry();
  assertClosed(turf);
  assertClosed(rock);
  turf.computeBoundingBox();
  rock.computeBoundingBox();
  assert.ok(turf.boundingBox!.max.y > 1.3 && turf.boundingBox!.max.y <= 1.39);
  assert.ok(turf.boundingBox!.min.y < -0.2);
  assert.ok(rock.boundingBox!.min.y < -3.9);
  assert.ok(ROCK_RINGS[0].y > TURF_RINGS.at(-1)!.y);
  const ray = new Raycaster(new Vector3(0, 5, 0), new Vector3(0, -1, 0));
  const mesh = new Mesh(turf, new MeshBasicMaterial());
  mesh.updateMatrixWorld();
  assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y - getLawnHeight(0, 0)) < 1e-6);
  turf.dispose();
  rock.dispose();
});

test("the complete rock rim is buried inside the turf skirt with a positive overlap", () => {
  const upper = TURF_RINGS[1],
    lower = TURF_RINGS[2];
  const mix = (ROCK_RINGS[0].y - upper.y) / (lower.y - upper.y);
  for (let i = 0; i < 18; i++) {
    const a = islandRingPoint(upper, i),
      b = islandRingPoint(lower, i),
      r = islandRingPoint(ROCK_RINGS[0], i);
    const turfRadius = Math.hypot(
      a[0] + (b[0] - a[0]) * mix,
      a[2] + (b[2] - a[2]) * mix,
    );
    assert.ok(turfRadius > Math.hypot(r[0], r[2]) + 0.005);
  }
});

test("no sky leaks across the full seam band from 360 orbit directions", () => {
  const geometries = [createTurfGeometry(), createRockGeometry()];
  const material = new MeshBasicMaterial();
  const meshes = geometries.map((geometry) => new Mesh(geometry, material));
  meshes.forEach((mesh) => mesh.updateMatrixWorld());
  const ray = new Raycaster();
  for (let degrees = 0; degrees < 360; degrees++) {
    const angle = (degrees * Math.PI) / 180;
    for (let y = -0.35; y < 0.18; y += 0.025) {
      ray.set(
        new Vector3(Math.cos(angle) * 9, y, Math.sin(angle) * 9),
        new Vector3(-Math.cos(angle), 0, -Math.sin(angle)),
      );
      assert.ok(
        ray.intersectObjects(meshes).length,
        `Closed seam at ${degrees}°, y=${y}`,
      );
    }
  }
  geometries.forEach((geometry) => geometry.dispose());
  material.dispose();
});

test("cloud has one closed manifold shell and fewer triangles than the previous puffs", () => {
  const cloud = createCloudGeometry(),
    puff = new IcosahedronGeometry(1, 2);
  assertClosed(cloud);
  assert.ok(triangleCount(cloud) <= 320);
  assert.ok(
    triangleCount(cloud) < triangleCount(puff) * 4,
    "Cheaper even than the old mobile puff group",
  );
  cloud.computeBoundingBox();
  assert.ok(cloud.boundingBox!.max.x > 1.4);
  assert.ok(cloud.boundingBox!.max.y < 1.1);
  const positions = cloud.getAttribute("position"),
    normals = cloud.getAttribute("normal");
  for (let i = 0; i < positions.count; i++) {
    const p = new Vector3().fromBufferAttribute(positions, i);
    const n = new Vector3().fromBufferAttribute(normals, i);
    assert.ok(Number.isFinite(p.length()) && Math.abs(n.length() - 1) < 1e-5);
    assert.ok(p.dot(n) > 0, "Outward cloud normals");
  }
  cloud.dispose();
  puff.dispose();
});

test("local lamp switches from off in clear daylight to restrained amber in rain, dusk and night", () => {
  assert.deepEqual(
    greenhouseLampLevels(getScenePalette("day", "clear").greenhouse),
    { intensity: 0, bulb: 0, shade: 0, glow: 0 },
  );
  for (const [time, weather] of [
    ["day", "rain"],
    ["dusk", "clear"],
    ["night", "clear"],
    ["night", "rain"],
  ] as const) {
    const lamp = greenhouseLampLevels(
      getScenePalette(time, weather).greenhouse,
    );
    assert.ok(lamp.intensity > 0 && lamp.intensity <= 4.125);
    assert.ok(lamp.bulb > 0 && lamp.bulb <= 1.6);
    assert.ok(lamp.shade > 0 && lamp.shade < 0.2);
  }
  assert.equal(greenhouseLampLevels(NaN).intensity, 0);
  assert.ok(GREENHOUSE_LAMP.distance < 4.5);
  assert.equal(GREENHOUSE_LAMP.decay, 2);
});
