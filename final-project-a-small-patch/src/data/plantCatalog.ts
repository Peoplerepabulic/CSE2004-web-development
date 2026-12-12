import type { GardenModel, Vec3, ZoneId } from "./gardenTypes";

export type PlantId =
  | "coral-flowers"
  | "golden-flowers"
  | "violet-flowers"
  | "nursery-sage"
  | "nursery-coral"
  | "nursery-gold"
  | "mist-willow"
  | "ivory-bells"
  | "feather-fern"
  | "mist-pine"
  | "dusk-hydrangea"
  | "splitleaf";
export type PlantVisualKind = "tree" | "flower" | "seedling";
export type GrowthStageId = "seed" | "sprout" | "mature" | "bloom";

export interface GrowthStageConfig {
  stage: GrowthStageId;
  /** Fraction of an illustrative simulation, never a biological estimate. */
  startsAt: number;
  scale: number;
}

export interface PlantGrowthConfig {
  kind: "illustrative-simulation";
  /** Active watered growth time in this illustrative simulation. */
  durationSeconds: number;
  stages: readonly GrowthStageConfig[];
}

export interface PlantDefinition {
  id: PlantId;
  zoneId: ZoneId;
  label: string;
  description: string;
  /** Initial position relative to the owning zone; live instances use world coordinates. */
  position: Vec3;
  cameraOffset: Vec3;
  kind: PlantVisualKind;
  color: `#${string}`;
  scale: number;
  /** Catalog-only additions never populate existing or starter gardens. */
  starter?: false;
  /** Non-flowering silhouettes keep the same persisted final-stage ID. */
  finalStageLabel?: "Flourish";
  /** Optional .glb replacement; the procedural silhouette remains the fallback. */
  model?: GardenModel;
  growth: PlantGrowthConfig;
}

export type GardenPlant = PlantDefinition;

export const GROWTH_STAGES: readonly GrowthStageConfig[] = [
  { stage: "seed", startsAt: 0, scale: 0.12 },
  { stage: "sprout", startsAt: 0.2, scale: 0.3 },
  { stage: "mature", startsAt: 0.55, scale: 0.9 },
  { stage: "bloom", startsAt: 1, scale: 1 },
];
const growthConfig = (durationSeconds: number): PlantGrowthConfig => ({
  kind: "illustrative-simulation",
  durationSeconds,
  stages: GROWTH_STAGES,
});

// Decorative visual forms, not identified botanical species. The durations
// below are simulation design values, not botanical growth advice.
export const plantCatalog: PlantDefinition[] = [
  {
    id: "coral-flowers",
    zoneId: "flowerbeds",
    label: "Coral blossom tree",
    description:
      "A small tree with rounded coral blossoms and a branching silhouette.",
    position: [-1.05, 0, -0.45],
    cameraOffset: [6.2, 5.5, 7.2],
    kind: "tree",
    color: "#cf877a",
    scale: 1,
    growth: growthConfig(180),
  },
  {
    id: "golden-flowers",
    zoneId: "flowerbeds",
    label: "Golden flower cluster",
    description:
      "A cluster of warm golden flowers with a low, open silhouette.",
    position: [0, 0, 0.15],
    cameraOffset: [6.2, 5.5, 7.2],
    kind: "flower",
    color: "#d5b86f",
    scale: 0.9,
    growth: growthConfig(90),
  },
  {
    id: "violet-flowers",
    zoneId: "flowerbeds",
    label: "Violet flower spires",
    description: "Upright violet flowers add a taller rhythm to the bed.",
    position: [0.9, 0, 0.9],
    cameraOffset: [6.2, 5.5, 7.2],
    kind: "flower",
    color: "#a49acb",
    scale: 1.05,
    growth: growthConfig(105),
  },
  {
    id: "nursery-sage",
    zoneId: "nursery",
    label: "Sage coinleaf",
    description:
      "Round, coin-like leaves fan outward on gently curved stems. A soft, spreading shape for a quiet corner.",
    position: [-0.95, 0, 0],
    cameraOffset: [6.2, 5.5, 7.2],
    kind: "seedling",
    color: "#8ca68b",
    scale: 0.55,
    growth: growthConfig(60),
  },
  {
    id: "nursery-coral",
    zoneId: "nursery",
    label: "Copper sprig",
    description:
      "Slender copper stems carry small paired leaves. Its upright, airy silhouette contrasts with rounder plants.",
    position: [0, 0, 0],
    cameraOffset: [6.2, 5.5, 7.2],
    kind: "seedling",
    color: "#c99180",
    scale: 0.62,
    growth: growthConfig(75),
  },
  {
    id: "nursery-gold",
    zoneId: "nursery",
    label: "Golden rosette",
    description:
      "A low rosette of overlapping, pointed leaves, shaded from sage to muted gold. Compact and sculptural.",
    position: [0.95, 0, 0],
    cameraOffset: [6.2, 5.5, 7.2],
    kind: "seedling",
    color: "#b7ad74",
    scale: 0.5,
    growth: growthConfig(60),
  },
  {
    id: "mist-willow",
    zoneId: "flowerbeds",
    label: "Mist willow",
    description:
      "A gently bent trunk carries an airy curtain of sage leaves. Long, hanging sprays leave little windows of sky between the branches.",
    position: [0.3, 0, -0.5],
    cameraOffset: [6.2, 5.5, 7.2],
    kind: "tree",
    color: "#8ca68b",
    scale: 0.95,
    starter: false,
    finalStageLabel: "Flourish",
    growth: growthConfig(180),
  },
  {
    id: "ivory-bells",
    zoneId: "flowerbeds",
    label: "Ivory bells",
    description:
      "Ivory bell-shaped flowers nod from curved stems, with tiny golden centers and a collar of sage leaves. A delicate, open silhouette beside fuller blooms.",
    position: [1.5, 0, 0.45],
    cameraOffset: [6.2, 5.5, 7.2],
    kind: "flower",
    color: "#eee9d8",
    scale: 0.95,
    starter: false,
    growth: growthConfig(100),
  },
  {
    id: "feather-fern",
    zoneId: "nursery",
    label: "Feather fern",
    description:
      "Feathery fronds arch out from a terracotta pot, each lined with tiny paired leaflets. A curled new frond rises from its soft green center.",
    position: [0.5, 0, 1.3],
    cameraOffset: [6.2, 5.5, 7.2],
    kind: "seedling",
    color: "#7f9b7b",
    scale: 0.58,
    starter: false,
    finalStageLabel: "Flourish",
    growth: growthConfig(80),
  },
  {
    id: "mist-pine",
    zoneId: "flowerbeds",
    label: "Mist pine",
    description:
      "A gently bending trunk carries staggered sprays of blue-green needles. Open spaces between the branches give this little pine a quiet, sculptural silhouette.",
    position: [-0.8, 0, 0.8],
    cameraOffset: [6.2, 5.5, 7.2],
    kind: "tree",
    color: "#78968e",
    scale: 0.95,
    starter: false,
    finalStageLabel: "Flourish",
    growth: growthConfig(180),
  },
  {
    id: "dusk-hydrangea",
    zoneId: "flowerbeds",
    label: "Dusk hydrangea",
    description:
      "Rounded clusters of dusty blue and lilac florets sit at different heights above broad, folded sage leaves. A soft, full shape for the edge of a garden path.",
    position: [1.1, 0, 0.6],
    cameraOffset: [6.2, 5.5, 7.2],
    kind: "flower",
    color: "#9cabbc",
    scale: 0.95,
    starter: false,
    growth: growthConfig(110),
  },
  {
    id: "splitleaf",
    zoneId: "nursery",
    label: "Splitleaf",
    description:
      "Broad heart-shaped leaves open into sculpted splits on gently curved stems. A small emerging leaf and a warm terracotta pot complete this leafy companion.",
    position: [-0.4, 0, 1.2],
    cameraOffset: [6.2, 5.5, 7.2],
    kind: "seedling",
    color: "#71917b",
    scale: 0.58,
    starter: false,
    finalStageLabel: "Flourish",
    growth: growthConfig(85),
  },
];

export function getCatalogPlant(id: string): PlantDefinition | undefined {
  return plantCatalog.find((plant) => plant.id === id);
}
