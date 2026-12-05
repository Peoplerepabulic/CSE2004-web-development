export type Vec3 = [number, number, number];
export type ZoneId = "greenhouse" | "flowerbeds" | "nursery" | "welcome";

export interface CameraView {
  position: Vec3;
  target: Vec3;
}

export interface GardenModel {
  url: string;
  scale?: number;
  rotation?: Vec3;
}

export interface GardenZone {
  id: ZoneId;
  label: string;
  description: string;
  position: Vec3;
  cameraOffset: Vec3;
}

export interface GardenPlacement {
  id: string;
  plantId: string;
  /** World-space position, including the surface height. */
  position: Vec3;
  rotation: number;
  /** Progress in the garden's illustrative growth simulation, from 0 to 1. */
  growth: number;
  moisture: number;
}
