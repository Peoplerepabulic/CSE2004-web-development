import { useGardenStore } from "../../store/useGardenStore";
import type { useFirstPlantGuide } from "../../hooks/useFirstPlantGuide";
import { GardenIcon } from "./GardenIcon";
import { focusGarden } from "./gardenFocus";

export function FirstPlantGuide({
  guide,
}: {
  guide: ReturnType<typeof useFirstPlantGuide>;
}) {
  const mode = useGardenStore((state) => state.editingMode);
  const graphics = useGardenStore((state) => state.graphicsAvailable);
  const step = guide.complete
    ? "done"
    : guide.plantedId
      ? "water"
      : mode.type === "plant"
        ? "place"
        : "choose";
  const stepNumber = step === "choose" ? 1 : step === "place" ? 2 : 3;
  const tips = {
    choose: "Open Seeds to start.",
    place: graphics === false ? "Use Find an open spot." : "Select a patch of grass.",
    water: graphics === false
      ? "Choose Water, then Water all."
      : mode.type === "water"
        ? "Select your new plant."
        : "Water your new plant.",
    done: "Your first plant is growing!",
  };

  return (
    <aside
      className="first-plant-guide"
      aria-label="First planting tips"
      data-step={step}
    >
      <p role="status" aria-live="polite" aria-atomic="true">
        <span className="sr-only">
          {step === "done" ? "Complete. " : `Step ${stepNumber} of 3. `}
        </span>
        <span className="guide-step" aria-hidden="true">
          {step === "done" ? <GardenIcon name="water" /> : `${stepNumber} / 3`}
        </span>
        <span>{tips[step]}</span>
      </p>
      <button
        type="button"
        aria-label="Dismiss planting tips"
        onClick={() => {
          guide.dismiss();
          focusGarden();
        }}
      >
        <GardenIcon name="close" />
      </button>
    </aside>
  );
}
