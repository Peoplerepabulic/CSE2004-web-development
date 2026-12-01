import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_PLAN,
  buildPlantingNotes,
  clampPosition,
  getBloomCoverage,
  getMismatches,
  loadPlan,
  sanitizePlan,
  savePlan,
} from "../src/model.ts";

test("validates saved plans without dropping invalid or duplicate plants", () => {
  const valid = sanitizePlan(DEFAULT_PLAN);
  assert.equal(valid?.plants.length, 7);
  assert.notEqual(valid, DEFAULT_PLAN);
  const plant = DEFAULT_PLAN.plants[0];
  for (const value of [
    null,
    [],
    {},
    { ...DEFAULT_PLAN, name: " " },
    { ...DEFAULT_PLAN, name: "a".repeat(49) },
    { ...DEFAULT_PLAN, sun: "shade" },
    { ...DEFAULT_PLAN, moisture: "wet" },
    { ...DEFAULT_PLAN, plants: [plant, plant] },
    { ...DEFAULT_PLAN, plants: [{ ...plant, species: "rose" }] },
    { ...DEFAULT_PLAN, plants: [{ ...plant, x: NaN }] },
    { ...DEFAULT_PLAN, plants: [{ ...plant, z: Infinity }] },
    { ...DEFAULT_PLAN, plants: [{ ...plant, rotation: "1" }] },
    {
      ...DEFAULT_PLAN,
      plants: Array.from({ length: 19 }, (_, i) => ({ ...plant, id: `${i}` })),
    },
  ])
    assert.equal(sanitizePlan(value), null);
  assert.equal(sanitizePlan({ ...DEFAULT_PLAN, plants: [] })?.plants.length, 0);
  assert.equal(
    sanitizePlan({
      ...DEFAULT_PLAN,
      name: "a".repeat(48),
      plants: Array.from({ length: 18 }, (_, i) => ({ ...plant, id: `${i}` })),
    })?.plants.length,
    18,
  );
});

test("clamps positions to the ellipse, including extreme inputs", () => {
  assert.deepEqual(clampPosition(0.5, -0.4), { x: 0.5, z: -0.4 });
  for (const [x, z] of [
    [100, -100],
    [Number.MAX_VALUE, Number.MAX_VALUE],
    [Infinity, NaN],
  ]) {
    const position = clampPosition(x, z);
    assert.ok(Number.isFinite(position.x) && Number.isFinite(position.z));
    assert.ok(
      Math.hypot(position.x / 2.2, position.z / 1.35) <= 1 + Number.EPSILON,
    );
  }
  const plan = sanitizePlan({
    ...DEFAULT_PLAN,
    plants: [{ ...DEFAULT_PLAN.plants[0], x: 100, z: 100, rotation: -1 }],
  });
  assert.ok(
    plan &&
      plan.plants[0].rotation >= 0 &&
      plan.plants[0].rotation < Math.PI * 2,
  );
  assert.ok(
    plan &&
      Math.hypot(plan.plants[0].x / 2.2, plan.plants[0].z / 1.35) <=
        1 + Number.EPSILON,
  );
});

test("counts actual placements across twelve months and identifies site mismatches", () => {
  assert.deepEqual(getBloomCoverage(DEFAULT_PLAN), [
    { month: 1, count: 0 },
    { month: 2, count: 0 },
    { month: 3, count: 0 },
    { month: 4, count: 0 },
    { month: 5, count: 0 },
    { month: 6, count: 5 },
    { month: 7, count: 7 },
    { month: 8, count: 7 },
    { month: 9, count: 2 },
    { month: 10, count: 0 },
    { month: 11, count: 0 },
    { month: 12, count: 0 },
  ]);
  assert.deepEqual(getMismatches(DEFAULT_PLAN), []);
  assert.deepEqual(
    getMismatches({ ...DEFAULT_PLAN, sun: "part" }).map(({ id }) => id),
    ["milk-1", "milk-2"],
  );
  const mismatches = getMismatches({
    ...DEFAULT_PLAN,
    sun: "part",
    moisture: "moist",
  });
  assert.equal(mismatches.length, 7);
  assert.equal(mismatches.find(({ id }) => id === "milk-1")?.reasons.length, 2);
});

test("exports useful counts, scientific attribution, and the scene scale limitation", () => {
  const notes = buildPlantingNotes(DEFAULT_PLAN);
  assert.match(notes, /3 × Purple coneflower \(Echinacea purpurea\)/);
  assert.match(notes, /2 × Wild bergamot/);
  assert.match(notes, /2 × Butterfly milkweed/);
  assert.match(notes, /https:\/\/plantfinder\.mobot\.org\//);
  assert.match(notes, /mature spread/);
  assert.match(notes, /not a spacing guarantee/);
});

test("round-trips storage and recovers from corrupt or blocked storage", () => {
  const items = new Map<string, string>();
  const storage = {
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
    getItem: (key: string) => items.get(key) ?? null,
  };
  assert.equal(savePlan(DEFAULT_PLAN, storage), true);
  assert.ok(items.has("small-patch:plan:v1"));
  assert.deepEqual(loadPlan(storage), sanitizePlan(DEFAULT_PLAN));
  items.set("small-patch:plan:v1", "{broken");
  assert.equal(loadPlan(storage), null);
  assert.equal(
    savePlan(DEFAULT_PLAN, {
      setItem() {
        throw new Error("Denied");
      },
    }),
    false,
  );
  assert.equal(
    loadPlan({
      getItem() {
        throw new Error("Denied");
      },
    }),
    null,
  );

  const descriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage",
  );
  try {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new Error("Access denied");
      },
    });
    assert.equal(savePlan(DEFAULT_PLAN), false);
    assert.equal(loadPlan(), null);
  } finally {
    if (descriptor)
      Object.defineProperty(globalThis, "localStorage", descriptor);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
