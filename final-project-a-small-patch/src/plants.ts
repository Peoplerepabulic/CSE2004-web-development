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
];

export function getSpecies(id: SpeciesId): Species {
  const species = PLANTS.find((plant) => plant.id === id);
  if (!species) throw new Error(`Unknown plant species: ${String(id)}`);
  return species;
}
