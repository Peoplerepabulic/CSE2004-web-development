import assert from "node:assert/strict";
import { test } from "node:test";
import { createInitialPlacements } from "../src/data/gardenEditing.ts";
import {
  MAX_RIPPLE_RADIUS,
  buildRippleSites,
  cloudDensity,
  cloudSightlineOpacity,
  isOpenRainGround,
  weatherFrameDelta,
} from "../src/data/weatherEffects.ts";
import type { GardenPlacement, Vec3 } from "../src/data/gardenTypes.ts";

test("ripple sites exclude structures, stepping stones, raised beds, fixed pots and edges", () => {
  const blocked: [number, number][] = [
    [-1.2, -1.1],
    [-1.2, 0.43],
    [2.4, -0.5],
    [-2, -2.72],
    [-2.9, 1.75],
    [3.95, 0.22],
    [1.93, 2.7],
    [0.9, 2.52],
    [0.85, 2.43],
    [1.63, 0.84],
    [4.95, 0],
    [0, -3.45],
  ];
  for (const [x, z] of blocked)
    assert.equal(
      isOpenRainGround(x, z, []),
      false,
      `Blocked surface ${x},${z}`,
    );
  assert.equal(isOpenRainGround(NaN, 0, []), false);
  assert.equal(isOpenRainGround(0, Infinity, []), false);
});

test("deterministic ripple rings remain on grass with their whole radius inside the island", () => {
  const placements = createInitialPlacements();
  const sites = buildRippleSites(placements, 42);
  assert.ok(sites.length >= 18 && sites.length <= 42);
  assert.deepEqual(buildRippleSites(placements, 42), sites);
  for (const [x, y, z] of sites) {
    assert.ok(isOpenRainGround(x, z, placements));
    assert.ok(y === 0.197 || y === 0.188);
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 12)
      assert.ok(
        Math.hypot(
          (x + Math.cos(angle) * MAX_RIPPLE_RADIUS) / 5.4,
          (z + Math.sin(angle) * MAX_RIPPLE_RADIUS) / 3.9,
        ) < 1,
      );
  }
});

test("planting or moving onto a ripple site removes it while vitality alone preserves the pattern", () => {
  const placements = createInitialPlacements();
  const sites = buildRippleSites(placements, 42);
  const target = sites[0];
  const planted: GardenPlacement = {
    id: "rain-test",
    plantId: "nursery-coral",
    position: [...target],
    rotation: 0,
    growth: 0,
    moisture: 0,
  };
  const next = buildRippleSites([...placements, planted], 42);
  assert.ok(
    !next.some(
      (site) =>
        Math.hypot(site[0] - target[0], site[2] - target[2]) <=
        0.24 + 0.12 + MAX_RIPPLE_RADIUS,
    ),
  );
  const changedVitality = placements.map((plant) => ({
    ...plant,
    growth: 0.4,
    moisture: 0.8,
  }));
  assert.deepEqual(buildRippleSites(changedVitality, 42), sites);
});

test("mobile ripple count is bounded and an entirely occupied garden safely produces no sites", () => {
  assert.equal(buildRippleSites([], 0).length, 0);
  assert.ok(buildRippleSites([], 18).length <= 18);
  assert.ok(buildRippleSites([], 10_000).length <= 64);
  const occupied: GardenPlacement[] = [];
  for (let x = -5; x <= 5; x += 0.45)
    for (let z = -3.5; z <= 3.5; z += 0.45)
      occupied.push({
        id: `${x}:${z}`,
        plantId: "coral-flowers",
        position: [x, 0.18, z],
        rotation: 0,
        growth: 1,
        moisture: 0,
      });
  assert.deepEqual(buildRippleSites(occupied, 42), []);
});

test("real zero cloud cover stays clear, manual clear has light clouds, rain thickens them", () => {
  assert.deepEqual(cloudDensity("clear", 0, false), { density: 0, count: 0 });
  assert.equal(cloudDensity("clear", null, false).count, 3);
  assert.equal(cloudDensity("clear", 100, false).count, 5);
  assert.ok(cloudDensity("rain", 0, false).density >= 0.76);
  let previous = 0;
  for (let cover = 0; cover <= 100; cover++) {
    const desktop = cloudDensity("clear", cover, false);
    const mobile = cloudDensity("clear", cover, true);
    assert.ok(desktop.density >= previous);
    assert.ok(mobile.count <= desktop.count / 2);
    previous = desktop.density;
  }
});

test("cloud cover clamps safely and mobile rain cuts cluster count by at least half", () => {
  assert.equal(cloudDensity("clear", -5, false).count, 0);
  assert.equal(cloudDensity("clear", 150, false).density, 1);
  assert.equal(cloudDensity("clear", NaN, false).count, 3);
  const desktop = cloudDensity("rain", null, false);
  const mobile = cloudDensity("rain", null, true);
  assert.ok(mobile.count <= desktop.count / 2);
});

test("foreground clouds fade off the island sightline from every orbit direction", () => {
  for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
    const camera: Vec3 = [Math.cos(angle) * 18, 10, Math.sin(angle) * 18];
    const halfway: Vec3 = [
      camera[0] * 0.5,
      (camera[1] + 0.7) * 0.5,
      camera[2] * 0.5,
    ];
    assert.equal(cloudSightlineOpacity(halfway, camera), 0);
    const behind: Vec3 = [
      -camera[0] * 0.4,
      0.7 - (camera[1] - 0.7) * 0.4,
      -camera[2] * 0.4,
    ];
    assert.equal(cloudSightlineOpacity(behind, camera), 1);
  }
});

test("effect time pauses when inactive or reduced and does not catch up a suspended frame", () => {
  assert.equal(weatherFrameDelta(1 / 60, true, false), 1 / 60);
  assert.equal(weatherFrameDelta(5, true, false), 0.05);
  assert.equal(weatherFrameDelta(1, false, false), 0);
  assert.equal(weatherFrameDelta(1, true, true), 0);
  assert.equal(weatherFrameDelta(NaN, true, false), 0);
  assert.equal(weatherFrameDelta(-1, true, false), 0);
});
