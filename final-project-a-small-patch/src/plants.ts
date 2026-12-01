import type { Species, SpeciesId } from "./types";

// Missouri Botanical Garden species profiles; see docs/BOTANICAL-SOURCES.md.
// `spacing` retains the shared contract name but reports mature spread, not a
// planting-distance prescription. The illustrated scene is not to scale.
export const PLANTS: Species[] = [
  {
    id: "coneflower",
    name: "Purple coneflower",
    scientificName: "Echinacea purpurea",
    color: "#b76392",
    description:
      "Rosy petals fall away from a coppery cone. Leave the seed heads standing for visiting birds.",
    bloom: [6, 7, 8],
    sun: ["full", "part"],
    moisture: ["dry", "medium"],
    height: "2–5 ft",
    spacing: "1½–2 ft mature spread",
    note: "Flowers best in full sun. Choose well-drained soil; seed heads can remain through winter.",
    sourceUrl:
      "https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=277422",
  },
  {
    id: "bergamot",
    name: "Wild bergamot",
    scientificName: "Monarda fistulosa",
    color: "#a784c1",
    description:
      "Loose lavender flower heads rise above aromatic leaves, drawing bees and butterflies through summer.",
    bloom: [7, 8, 9],
    sun: ["full", "part"],
    moisture: ["dry", "medium"],
    height: "2–4 ft",
    spacing: "2–3 ft mature spread",
    note: "Give the stems room for air to move. Crowding can encourage powdery mildew; plants may self-seed.",
    sourceUrl:
      "https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=281404",
  },
  {
    id: "milkweed",
    name: "Butterfly milkweed",
    scientificName: "Asclepias tuberosa",
    color: "#ed8c41",
    description:
      "Bright orange clusters bring a low, warm accent. This milkweed can feed monarch caterpillars.",
    bloom: [6, 7, 8],
    sun: ["full"],
    moisture: ["dry", "medium"],
    height: "1–2½ ft",
    spacing: "1–1½ ft mature spread",
    note: "Needs sun and good drainage. Slow to establish: plants grown from seed may take 2–3 years to flower.",
    sourceUrl:
      "https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=276924",
  },
  {
    id: "columbine",
    name: "Eastern red columbine",
    scientificName: "Aquilegia canadensis",
    color: "#cc7158",
    description:
      "Red and yellow bells hang above delicate leaves, bringing spring color to the patch.",
    bloom: [4, 5],
    sun: ["full", "part"],
    moisture: ["medium"],
    height: "2–3 ft",
    spacing: "1–1½ ft mature spread",
    note: "Needs good drainage. Even moisture after flowering helps its foliage last; plants can self-seed.",
    sourceUrl:
      "https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=286069",
  },
  {
    id: "aster",
    name: "New England aster",
    scientificName: "Symphyotrichum novae-angliae",
    color: "#9871b5",
    description:
      "Purple daisies with golden centers rise on tall stems for late-summer and early-autumn color.",
    bloom: [8, 9],
    sun: ["full"],
    moisture: ["medium"],
    height: "3–6 ft",
    spacing: "2–3 ft mature spread",
    note: "Choose full sun and well-drained soil. Leave room for airflow; tall stems may need support.",
    sourceUrl:
      "https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=292654",
  },
  {
    id: "bluestem",
    name: "Little bluestem",
    scientificName: "Schizachyrium scoparium",
    color: "#809989",
    description:
      "Blue-green blades turn bronze-orange in fall, with silvery seed heads that can remain into winter.",
    // MBG describes August flowers followed by seed heads; its August–February
    // display window must not become a claim of flowering throughout winter.
    bloom: [8],
    seasonalInterest: [1, 2, 8, 9, 10, 11, 12],
    bloomNote:
      "August marks the documented flower onset. Seed-head interest may continue through February; this is not continuous bloom.",
    sun: ["full"],
    moisture: ["dry", "medium"],
    height: "2–4 ft",
    spacing: "1½–2 ft mature spread",
    note: "Needs sun and good drainage. Cut standing stems back in late winter or early spring.",
    sourceUrl:
      "https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=285323",
  },
];

export function getSpecies(id: SpeciesId): Species {
  const species = PLANTS.find((plant) => plant.id === id);
  if (!species) throw new Error(`Unknown plant species: ${String(id)}`);
  return species;
}
