import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_PLAN,
  buildPlantingNotes,
  getConditionConflicts,
  getGardenReview,
  getMonthSuggestions,
  getMismatches,
  loadPlan,
  sanitizePlan,
  savePlan,
} from "../src/model.ts";
import { PLANTS, getSpecies } from "../src/plants.ts";
import type { GardenPlan, SpeciesId } from "../src/types.ts";

function planWith(
  species: SpeciesId[],
  settings: Partial<Pick<GardenPlan, "sun" | "moisture">> = {},
): GardenPlan {
  return {
    name: "My seasonal patch",
    sun: "full",
    moisture: "medium",
    ...settings,
    plants: species.map((species, index) => ({
      id: `plant-${index + 1}`,
      species,
      x: index * 0.1,
      z: 0,
      rotation: 0,
    })),
  };
}

test("duplicate placements do not inflate covered months or species-condition conflicts", () => {
  const base = planWith(["columbine", "coneflower", "aster"], {
    sun: "part",
    moisture: "dry",
  });
  const repeated = {
    ...base,
    plants: [
      ...base.plants,
      ...base.plants.map((plant) => ({ ...plant, id: `${plant.id}-copy` })),
    ],
  };
  const original = getGardenReview(base);
  const duplicate = getGardenReview(repeated);
  assert.deepEqual(original.coveredMonths, [4, 5, 6, 7, 8, 9]);
  assert.deepEqual(duplicate.coveredMonths, original.coveredMonths);
  assert.deepEqual(duplicate.seasons, original.seasons);
  assert.equal(duplicate.summary, original.summary);
  assert.equal(duplicate.conflicts.length, 3);
  assert.ok(
    duplicate.conflicts.every((conflict) => conflict.plantIds.length === 2),
  );
  // Per-month placement counts remain useful for the existing scene UI.
  assert.equal(original.coverage.find((entry) => entry.month === 8)?.count, 2);
  assert.equal(duplicate.coverage.find((entry) => entry.month === 8)?.count, 4);
});

test("conflicts identify each affected species and setting with its actual source", () => {
  const plan = planWith(
    ["milkweed", "milkweed", "aster", "aster", "columbine"],
    {
      sun: "part",
      moisture: "dry",
    },
  );
  const conflicts = getConditionConflicts(plan);
  assert.deepEqual(
    conflicts.map(({ species, condition, plantIds, sourceUrl }) => ({
      species,
      condition,
      plantIds,
      sourceUrl,
    })),
    [
      {
        species: "milkweed",
        condition: "sun",
        plantIds: ["plant-1", "plant-2"],
        sourceUrl:
          "https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=276924",
      },
      {
        species: "columbine",
        condition: "moisture",
        plantIds: ["plant-5"],
        sourceUrl:
          "https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=286069",
      },
      {
        species: "aster",
        condition: "sun",
        plantIds: ["plant-3", "plant-4"],
        sourceUrl:
          "https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=292654",
      },
      {
        species: "aster",
        condition: "moisture",
        plantIds: ["plant-3", "plant-4"],
        sourceUrl:
          "https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=292654",
      },
    ],
  );
  for (const conflict of conflicts) {
    assert.ok(conflict.reason.includes(getSpecies(conflict.species).name));
    if (conflict.condition === "sun") {
      assert.match(
        conflict.reason,
        /needs full sun; your patch is set to part sun/,
      );
    } else {
      assert.match(
        conflict.reason,
        /prefers medium soil moisture; your patch is set to dry soil/,
      );
    }
  }
  const mismatches = getMismatches(plan);
  assert.equal(mismatches.length, 5);
  assert.equal(
    mismatches.find((entry) => entry.id === "plant-3")?.reasons.length,
    2,
  );
});

test("an empty patch cannot satisfy the seasonal aim despite having no conflicts", () => {
  const review = getGardenReview(planWith([]));
  assert.equal(review.goalMet, false);
  assert.deepEqual(review.coveredMonths, []);
  assert.equal(review.conflicts.length, 0);
  assert.equal(review.coverage.length, 12);
  assert.ok(review.coverage.every((entry) => entry.count === 0));
  assert.ok(review.seasons.every((season) => !season.covered));
  assert.equal(
    review.summary,
    "Flowering coverage 0/12 months · 0 condition conflicts",
  );
});

test("the aim needs spring, summer and autumn flowers together with compatible conditions", () => {
  const complete = planWith(["columbine", "coneflower", "aster"]);
  const review = getGardenReview(complete);
  assert.deepEqual(
    review.seasons.map(({ name, covered }) => ({ name, covered })),
    [
      { name: "Spring", covered: true },
      { name: "Summer", covered: true },
      { name: "Autumn", covered: true },
    ],
  );
  assert.equal(review.goalMet, true);
  assert.equal(review.conflicts.length, 0);
  assert.equal(
    getGardenReview(planWith(["coneflower", "aster"])).goalMet,
    false,
  );
  assert.equal(
    getGardenReview(planWith(["columbine", "coneflower"])).goalMet,
    false,
  );
  const incompatible = getGardenReview({ ...complete, sun: "part" });
  assert.ok(incompatible.seasons.every((season) => season.covered));
  assert.equal(incompatible.conflicts.length, 1);
  assert.equal(incompatible.goalMet, false);
  const legacy = getGardenReview(DEFAULT_PLAN);
  assert.deepEqual(legacy.coveredMonths, [6, 7, 8, 9]);
  assert.equal(legacy.conflicts.length, 0);
  assert.equal(legacy.goalMet, false);
});

test("grass seed-head interest never becomes autumn or winter flowering coverage", () => {
  const grass = getSpecies("bluestem");
  assert.ok(grass.seasonalInterest?.includes(1));
  assert.ok(grass.seasonalInterest?.includes(10));
  assert.deepEqual(getGardenReview(planWith(["bluestem"])).coveredMonths, [8]);
  const all = getGardenReview(planWith(PLANTS.map((plant) => plant.id)));
  assert.deepEqual(all.coveredMonths, [4, 5, 6, 7, 8, 9]);
  for (const month of [1, 2, 3, 10, 11, 12]) {
    assert.equal(all.coverage.find((entry) => entry.month === month)?.count, 0);
  }
  assert.equal(
    all.summary,
    "Flowering coverage 6/12 months · 0 condition conflicts",
  );
});

test("month suggestions include only absent species that flower and fit the actual settings", () => {
  const ids = (plan: GardenPlan, month: number) =>
    getMonthSuggestions(plan, month).map((species) => species.id);
  const empty = planWith([]);
  assert.deepEqual(ids(empty, 4), ["columbine"]);
  assert.deepEqual(ids(empty, 8), [
    "coneflower",
    "bergamot",
    "milkweed",
    "aster",
    "bluestem",
  ]);
  assert.deepEqual(ids(empty, 9), ["bergamot", "aster"]);
  assert.deepEqual(ids(planWith([], { sun: "part" }), 8), [
    "coneflower",
    "bergamot",
  ]);
  assert.deepEqual(ids(planWith([], { moisture: "dry" }), 4), []);
  assert.deepEqual(ids(planWith([], { moisture: "dry" }), 9), ["bergamot"]);
  assert.deepEqual(ids(planWith(["coneflower", "bergamot"]), 8), [
    "milkweed",
    "aster",
    "bluestem",
  ]);
  assert.deepEqual(ids(planWith([], { moisture: "moist" }), 8), []);
  const all = planWith(PLANTS.map((plant) => plant.id));
  for (let month = 1; month <= 12; month += 1) {
    assert.deepEqual(ids(all, month), []);
  }
  for (const month of [1, 2, 3, 10, 11, 12]) {
    assert.deepEqual(
      ids(empty, month),
      [],
      `No documented flowers to suggest in month ${month}`,
    );
  }
});

test("old and six-species gardens round-trip through the unchanged v1 storage shape", () => {
  const items = new Map<string, string>([
    ["small-patch:plan:v1", JSON.stringify(DEFAULT_PLAN)],
  ]);
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
  const old = loadPlan(storage);
  assert.deepEqual(old, sanitizePlan(DEFAULT_PLAN));
  assert.equal(old?.plants.length, 7);
  assert.deepEqual(
    [...new Set(old?.plants.map((plant) => plant.species))],
    ["coneflower", "bergamot", "milkweed"],
  );
  const expanded = planWith(PLANTS.map((plant) => plant.id));
  expanded.name = "Six plants, one v1 patch";
  assert.equal(savePlan(expanded, storage), true);
  assert.deepEqual([...items.keys()], ["small-patch:plan:v1"]);
  assert.deepEqual(loadPlan(storage), expanded);
  const stored = JSON.parse(items.get("small-patch:plan:v1")!);
  assert.deepEqual(Object.keys(stored).sort(), [
    "moisture",
    "name",
    "plants",
    "sun",
  ]);
  assert.equal(stored.plants.length, 6);
  assert.ok(
    stored.plants.every(
      (plant: object) =>
        Object.keys(plant).sort().join(",") === "id,rotation,species,x,z",
    ),
  );
});

test("planting notes agree with the review and retain sources and the grass flowering caveat", () => {
  const all = planWith(PLANTS.map((plant) => plant.id));
  const notes = buildPlantingNotes(all);
  const summary = getGardenReview(all).summary;
  assert.equal(notes.split("\n").filter((line) => line === summary).length, 1);
  assert.match(notes, /Planning aim: met/);
  assert.match(
    notes,
    /Months with flowers: April, May, June, July, August, September\n/,
  );
  for (const species of PLANTS) {
    assert.ok(
      notes.includes(`1 × ${species.name} (${species.scientificName})`),
    );
    assert.ok(
      notes.includes(
        `Source: Missouri Botanical Garden — ${species.sourceUrl}`,
      ),
    );
  }
  assert.ok(notes.includes(getSpecies("bluestem").bloomNote!));
  const grassSection = notes.split(
    "1 × Little bluestem (Schizachyrium scoparium)",
  )[1];
  assert.match(grassSection, /^\nTypical bloom: August\n/);
  assert.match(
    notes,
    /Seed heads and winter structure are not counted as flowers/,
  );
  assert.match(notes, /not an ecological score/);

  const conflictPlan = planWith(["milkweed", "milkweed"], {
    sun: "part",
    moisture: "moist",
  });
  const conflictNotes = buildPlantingNotes(conflictPlan);
  assert.ok(conflictNotes.includes(getGardenReview(conflictPlan).summary));
  assert.equal(
    conflictNotes.split("\n").filter((line) => line.startsWith("• ")).length,
    2,
  );
  for (const conflict of getConditionConflicts(conflictPlan)) {
    assert.ok(
      conflictNotes.includes(
        `• ${conflict.reason}\n  Source: Missouri Botanical Garden — ${conflict.sourceUrl}`,
      ),
    );
  }
  const emptyNotes = buildPlantingNotes(planWith([]));
  assert.match(emptyNotes, /Planning aim: still growing/);
  assert.match(emptyNotes, /Months with flowers: None yet/);
});
