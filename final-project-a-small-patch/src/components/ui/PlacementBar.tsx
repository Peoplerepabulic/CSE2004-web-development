import { WaterAllButton } from "./WaterAllButton";
import { gardenPlants } from "../../data/gardenData";
import { useGardenStore } from "../../store/useGardenStore";
import { focusGarden } from "./gardenFocus";
import { InputHint } from "./InputHint";

export function PlacementBar() {
  const mode = useGardenStore((s) => s.editingMode);
  const placements = useGardenStore((s) => s.placements);
  const graphicsAvailable = useGardenStore((s) => s.graphicsAvailable);
  const cancel = useGardenStore((s) => s.cancelEditing);
  const addToOpenSpot = useGardenStore((s) => s.addToOpenSpot);
  if (mode.type === "browse") return null;
  const plantId =
    mode.type === "plant"
      ? mode.plantId
      : mode.type === "move"
        ? placements.find((p) => p.id === mode.placementId)?.plantId
        : undefined;
  const plant = gardenPlants.find((p) => p.id === plantId);
  return (
    <div
      className="placement-bar"
      role="region"
      aria-label={mode.type === "water" ? "Watering" : "Plant placement"}
    >
      <div>
        <strong>
          {mode.type === "water"
            ? "Water your garden"
            : `${mode.type === "plant" ? "Plant" : "Move"} ${plant?.label.toLowerCase() ?? "plant"}`}
        </strong>
        <p>
          {mode.type === "water"
            ? graphicsAvailable === false
              ? "Use Water all, or open Plants to water one at a time."
              : <InputHint pointer="Click a plant to water. Observe or Escape to finish." touch="Tap a plant to water. Choose Observe to finish." />
            : mode.type === "plant"
              ? graphicsAvailable === false
                ? "Use Find an open spot to plant. Choose Cancel to finish."
                : <InputHint pointer="Click the grass to keep planting. Observe or Escape to finish." touch="Tap the grass to keep planting. Choose Observe to finish." />
              : "Choose a new spot. A green preview marks a clear patch."}
        </p>
      </div>
      <div className="placement-actions">
        {mode.type === "water" && <WaterAllButton />}
        {mode.type === "plant" && (
          <button
            type="button"
            className="garden-button primary"
            onClick={() => addToOpenSpot(mode.plantId)}
          >
            Find an open spot
          </button>
        )}
        <button
          type="button"
          className="garden-button secondary"
          onClick={() => {
            cancel();
            focusGarden();
          }}
        >
          {mode.type === "water" ? "Finish watering" : "Cancel"}
        </button>
      </div>
    </div>
  );
}
