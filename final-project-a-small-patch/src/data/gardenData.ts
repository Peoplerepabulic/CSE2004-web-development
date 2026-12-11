import { visualGroundPosition } from "./gardenTerrain";
import { plantCatalog as gardenPlants } from "./plantCatalog";
import type { GardenPlant } from "./plantCatalog";
import { getPlantVisualHeight } from "./plantAppearance";
import { getGrowthStage } from "./plantGrowth";
import type {
  CameraView,
  GardenPlacement,
  GardenZone,
  Vec3,
} from "./gardenTypes";

export { plantCatalog as gardenPlants } from "./plantCatalog";
export type { GardenPlant } from "./plantCatalog";
export type {
  CameraView,
  GardenModel,
  GardenPlacement,
  GardenZone,
  Vec3,
  ZoneId,
} from "./gardenTypes";

export type GardenNode = GardenZone | GardenPlant;

export const cameraDefaults: CameraView & {
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
} = {
  position: [12, 11, 16],
  target: [0, 0, 0],
  minDistance: 10,
  maxDistance: 25,
  minPolarAngle: 0.35,
  maxPolarAngle: 1.25,
};

export const gardenPalette = {
  background: "#e8f3f8",
  ground: "#bdc8a2",
  grass: "#9eae84",
  soil: "#8d755e",
  path: "#d4c7ab",
  stone: "#c4c0ad",
  wood: "#a58a6a",
  foliage: "#7f9b7b",
  greenhouse: "#c6d9d0",
  brass: "#c2a16c",
};

export const gardenZones: GardenZone[] = [
  {
    id: "greenhouse",
    label: "Greenhouse",
    description: "A sheltered corner for green things and quiet moments.",
    position: [-1.2, 0.18, -1.1],
    cameraOffset: [8, 7, 9],
  },
  {
    id: "flowerbeds",
    label: "Flowerbeds",
    description: "A patch of color, texture and room for new ideas.",
    position: [-2.8, 0.18, 1.5],
    cameraOffset: [7.5, 6.5, 8.5],
  },
  {
    id: "nursery",
    label: "Nursery",
    description: "Little pots, new leaves and small beginnings.",
    position: [2.4, 0.18, -0.5],
    cameraOffset: [7, 6, 8],
  },
  {
    id: "welcome",
    label: "Garden entrance",
    description: "A winding path that brings everything together.",
    position: [1.5, 0.18, 2.7],
    cameraOffset: [8, 6, 9],
  },
];

export function getGardenNode(id: string): GardenNode | undefined {
  return (
    gardenZones.find((zone) => zone.id === id) ??
    gardenPlants.find((plant) => plant.id === id)
  );
}

export function getNodeCameraView(
  id: string,
  placements?: readonly GardenPlacement[],
): CameraView | null {
  if (placements && !gardenZones.some((zone) => zone.id === id)) {
    const placement = placements.find((item) => item.id === id);
    const plant = gardenPlants.find((item) => item.id === placement?.plantId);
    if (!placement || !plant) return null;
    const target: Vec3 = visualGroundPosition(placement.position);
    target[1] +=
      getPlantVisualHeight(plant, getGrowthStage(placement.growth)) * 0.45;
    return {
      target,
      position: target.map(
        (value, index) => value + plant.cameraOffset[index],
      ) as Vec3,
    };
  }
  const node = getGardenNode(id);
  if (!node) return null;
  let target: Vec3 = visualGroundPosition(node.position);
  if ("zoneId" in node) {
    const zone = gardenZones.find((candidate) => candidate.id === node.zoneId);
    if (!zone) return null;
    target = [
      zone.position[0] + node.position[0],
      zone.position[1] + node.position[1],
      zone.position[2] + node.position[2],
    ];
    target = visualGroundPosition(target);
    target[1] += getPlantVisualHeight(node, "bloom") * 0.45;
  }
  return {
    target,
    position: [
      target[0] + node.cameraOffset[0],
      target[1] + node.cameraOffset[1],
      target[2] + node.cameraOffset[2],
    ],
  };
}

export function getOverviewCameraView(): CameraView {
  return {
    position: [...cameraDefaults.position],
    target: [...cameraDefaults.target],
  };
}
