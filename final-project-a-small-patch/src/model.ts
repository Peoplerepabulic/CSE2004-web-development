import { PLANTS, getSpecies } from "./plants";
import type {
  GardenPlan,
  Moisture,
  PlantInstance,
  SpeciesId,
  Sun,
} from "./types";

const STORAGE_KEY = "small-patch:plan:v1";
const MAX_PLANTS = 18;
const TAU = Math.PI * 2;
export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const SUN_LABELS: Record<Sun, string> = { full: "Full sun", part: "Part sun" };
const MOISTURE_LABELS: Record<Moisture, string> = {
  dry: "Dry",
  medium: "Medium",
  moist: "Moist",
};

export const DEFAULT_PLAN: GardenPlan = {
  name: "My little meadow",
  sun: "full",
  moisture: "medium",
  plants: [
    { id: "cone-1", species: "coneflower", x: -1.3, z: -0.3, rotation: 0.2 },
    { id: "cone-2", species: "coneflower", x: 0, z: -0.65, rotation: 1.3 },
    { id: "cone-3", species: "coneflower", x: 1.25, z: 0.08, rotation: 2.4 },
    { id: "berg-1", species: "bergamot", x: -0.72, z: 0.32, rotation: 0.8 },
    { id: "berg-2", species: "bergamot", x: 0.8, z: -0.64, rotation: 2.1 },
    { id: "milk-1", species: "milkweed", x: -0.1, z: 0.7, rotation: 1.8 },
    { id: "milk-2", species: "milkweed", x: 0.83, z: 0.68, rotation: 3.2 },
  ],
};

/** Keep a marker inside the bed without changing its direction from the center. */
export function clampPosition(x: number, z: number): { x: number; z: number } {
  const safeX = Number.isFinite(x) ? x : 0;
  const safeZ = Number.isFinite(z) ? z : 0;
  const distance = Math.hypot(safeX / 2.2, safeZ / 1.35);
  return distance > 1
    ? { x: safeX / distance, z: safeZ / distance }
    : { x: safeX, z: safeZ };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Reject invalid saved plans as a whole; never silently lose their plants. */
export function sanitizePlan(value: unknown): GardenPlan | null {
  if (!isRecord(value) || typeof value.name !== "string") return null;
  const name = value.name.trim();
  if (!name || name.length > 48) return null;
  if (value.sun !== "full" && value.sun !== "part") return null;
  if (
    value.moisture !== "dry" &&
    value.moisture !== "medium" &&
    value.moisture !== "moist"
  )
    return null;
  if (!Array.isArray(value.plants) || value.plants.length > MAX_PLANTS)
    return null;

  const ids = new Set<string>();
  const plants: PlantInstance[] = [];
  for (const plant of value.plants) {
    if (
      !isRecord(plant) ||
      typeof plant.id !== "string" ||
      !plant.id.trim() ||
      plant.id.length > 128 ||
      ids.has(plant.id) ||
      typeof plant.species !== "string" ||
      !PLANTS.some(({ id }) => id === plant.species) ||
      typeof plant.x !== "number" ||
      !Number.isFinite(plant.x) ||
      typeof plant.z !== "number" ||
      !Number.isFinite(plant.z) ||
      typeof plant.rotation !== "number" ||
      !Number.isFinite(plant.rotation)
    )
      return null;
    ids.add(plant.id);
    plants.push({
      id: plant.id,
      species: plant.species as SpeciesId,
      ...clampPosition(plant.x, plant.z),
      rotation: ((plant.rotation % TAU) + TAU) % TAU,
    });
  }
  return { name, sun: value.sun, moisture: value.moisture, plants };
}

export function getBloomCoverage(
  plan: GardenPlan,
): { month: number; count: number }[] {
  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    return {
      month,
      count: plan.plants.filter((plant) =>
        getSpecies(plant.species).bloom.includes(month),
      ).length,
    };
  });
}

export interface ConditionConflict {
  species: SpeciesId;
  condition: "sun" | "moisture";
  plantIds: string[];
  reason: string;
  sourceUrl: string;
}

/** One conflict per species and condition, regardless of duplicate placements. */
export function getConditionConflicts(plan: GardenPlan): ConditionConflict[] {
  return PLANTS.flatMap((species) => {
    const plantIds = plan.plants
      .filter((p) => p.species === species.id)
      .map((p) => p.id);
    if (!plantIds.length) return [];
    const conflicts: ConditionConflict[] = [];
    if (!species.sun.includes(plan.sun)) {
      conflicts.push({
        species: species.id,
        condition: "sun",
        plantIds,
        reason: `${species.name} needs ${species.sun.map((sun) => SUN_LABELS[sun].toLowerCase()).join(" or ")}; your patch is set to ${SUN_LABELS[plan.sun].toLowerCase()}.`,
        sourceUrl: species.sourceUrl,
      });
    }
    if (!species.moisture.includes(plan.moisture)) {
      conflicts.push({
        species: species.id,
        condition: "moisture",
        plantIds,
        reason: `${species.name} prefers ${species.moisture.map((moisture) => MOISTURE_LABELS[moisture].toLowerCase()).join(" or ")} soil moisture; your patch is set to ${MOISTURE_LABELS[plan.moisture].toLowerCase()} soil.`,
        sourceUrl: species.sourceUrl,
      });
    }
    return conflicts;
  });
}

export function getGardenReview(plan: GardenPlan) {
  const coverage = getBloomCoverage(plan);
  const conflicts = getConditionConflicts(plan);
  const coveredMonths = coverage.filter((m) => m.count > 0).map((m) => m.month);
  const seasons = [
    { name: "Spring", months: [3, 4, 5] },
    { name: "Summer", months: [6, 7, 8] },
    { name: "Autumn", months: [9, 10, 11] },
  ].map((season) => ({
    ...season,
    covered: season.months.some((month) => coveredMonths.includes(month)),
  }));
  return {
    coverage,
    coveredMonths,
    conflicts,
    seasons,
    goalMet:
      seasons.every((season) => season.covered) && conflicts.length === 0,
    summary: `Flowering coverage ${coveredMonths.length}/12 months · ${conflicts.length} condition ${conflicts.length === 1 ? "conflict" : "conflicts"}`,
  };
}

/** Suggestions never claim a bloom window or suitability outside the source data. */
export function getMonthSuggestions(plan: GardenPlan, month: number) {
  return PLANTS.filter(
    (species) =>
      species.bloom.includes(month) &&
      species.sun.includes(plan.sun) &&
      species.moisture.includes(plan.moisture) &&
      !plan.plants.some((plant) => plant.species === species.id),
  );
}

export function getMismatches(
  plan: GardenPlan,
): { id: string; reasons: string[] }[] {
  const conflicts = getConditionConflicts(plan);
  return plan.plants.flatMap((plant) => {
    const reasons = conflicts
      .filter((conflict) => conflict.plantIds.includes(plant.id))
      .map((conflict) => conflict.reason);
    return reasons.length ? [{ id: plant.id, reasons }] : [];
  });
}

export function buildPlantingNotes(plan: GardenPlan): string {
  const lines = [
    plan.name,
    "A Small Patch · Planting notes",
    "",
    `Conditions: ${SUN_LABELS[plan.sun]} · ${MOISTURE_LABELS[plan.moisture]} soil moisture`,
    `Planned plants: ${plan.plants.length}`,
    getGardenReview(plan).summary,
    `Planning aim: ${getGardenReview(plan).goalMet ? "met" : "still growing"} — flowering represented in spring, summer and autumn, with no light or moisture conflicts. This is a design checklist, not an ecological score.`,
    `Months with flowers: ${
      getGardenReview(plan)
        .coveredMonths.map((month) => MONTHS[month - 1])
        .join(", ") || "None yet"
    }`,
    "",
  ];
  for (const species of PLANTS) {
    const count = plan.plants.filter(
      (plant) => plant.species === species.id,
    ).length;
    if (!count) continue;
    lines.push(
      `${count} × ${species.name} (${species.scientificName})`,
      `Typical bloom: ${species.bloom.map((month) => MONTHS[month - 1]).join(", ")}`,
      ...(species.bloomNote ? [species.bloomNote] : []),
      `Mature height: ${species.height}; ${species.spacing}.`,
      species.note,
      `Source: Missouri Botanical Garden — ${species.sourceUrl}`,
      "",
    );
  }
  if (!plan.plants.length) lines.push("No plants added yet.", "");
  const warnings = getConditionConflicts(plan);
  if (warnings.length)
    lines.push(
      "Conditions to review:",
      ...warnings.map(
        (conflict) =>
          `• ${conflict.reason}\n  Source: Missouri Botanical Garden — ${conflict.sourceUrl}`,
      ),
      "",
    );
  lines.push(
    "Flowering coverage is the union of typical flower months for the selected species, not a prediction. Seed heads and winter structure are not counted as flowers. Conflicts count each species/condition pair once, not each planted group. Winter bloom gaps are expected in this collection.",
    "This scene is conceptual and not to scale. Illustrated stems do not represent additional plants. Mature spread describes a species at maturity; it is not a spacing guarantee. Confirm planting distances for your actual site. Bloom timing varies with local conditions.",
  );
  return lines.join("\n");
}

export function savePlan(
  plan: GardenPlan,
  storage?: Pick<Storage, "setItem">,
): boolean {
  try {
    const validPlan = sanitizePlan(plan);
    if (!validPlan) return false;
    // Access can itself throw in private or restricted browser contexts.
    const target = storage ?? globalThis.localStorage;
    if (!target) return false;
    target.setItem(STORAGE_KEY, JSON.stringify(validPlan));
    return true;
  } catch {
    return false;
  }
}

export function loadPlan(
  storage?: Pick<Storage, "getItem">,
): GardenPlan | null {
  try {
    const target = storage ?? globalThis.localStorage;
    if (!target) return null;
    const raw = target.getItem(STORAGE_KEY);
    if (!raw || raw.length > 64_000) return null;
    return sanitizePlan(JSON.parse(raw));
  } catch {
    return null;
  }
}
