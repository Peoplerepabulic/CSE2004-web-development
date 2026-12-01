export type SpeciesId =
  | "coneflower"
  | "bergamot"
  | "milkweed"
  | "columbine"
  | "aster"
  | "bluestem";
export type Sun = "full" | "part";
export type Moisture = "dry" | "medium" | "moist";
export interface PlantInstance {
  id: string;
  species: SpeciesId;
  x: number;
  z: number;
  rotation: number;
}
export interface GardenPlan {
  name: string;
  plants: PlantInstance[];
  sun: Sun;
  moisture: Moisture;
}
export interface Species {
  id: SpeciesId;
  name: string;
  scientificName: string;
  color: string;
  description: string;
  bloom: number[];
  seasonalInterest?: number[];
  bloomNote?: string;
  sun: Sun[];
  moisture: Moisture[];
  height: string;
  spacing: string;
  note: string;
  sourceUrl: string;
}
export interface GardenSceneProps {
  entryStage?: "intro" | "cottage" | "garden";
  entryOpening?: boolean;
  onEntryReady?: () => void;
  onEntryComplete?: () => void;
  onEntryUnavailable?: () => void;
  onEnter?: () => void;
  plants: PlantInstance[];
  month: number;
  selectedId: string | null;
  activeSpecies: SpeciesId | null;
  mode: "plant" | "view";
  motion: boolean;
  resetKey: number;
  onSelect: (id: string) => void;
  onPlace: (x: number, z: number) => void;
  onMove: (id: string, x: number, z: number) => void;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}
