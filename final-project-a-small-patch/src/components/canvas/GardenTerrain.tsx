import IslandBase from "./IslandBase";
import { PlacementGround } from "./GardenInteractions";

/** Visible terrain and its validated planting plane share one scene boundary. */
export default function GardenTerrain() {
  return (
    <>
      <IslandBase />
      <PlacementGround />
    </>
  );
}
