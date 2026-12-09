import { useGardenStore } from "../../store/useGardenStore";
import { GardenIcon } from "./GardenIcon";

export function WaterAllButton() {
  const count = useGardenStore(
    (state) => state.placements.filter((plant) => plant.moisture < 1).length,
  );
  const waterAll = useGardenStore((state) => state.waterAll);
  const postcard = useGardenStore((state) => state.isPostcardMode);
  return (
    <button
      type="button"
      className="garden-button secondary water-all-button"
      disabled={!count || postcard}
      onClick={waterAll}
      title={
        count
          ? "Refill moisture. One Undo restores the previous moisture."
          : "All plants are watered."
      }
    >
      <GardenIcon name="water" /> Water all
    </button>
  );
}
