import { useGardenStore } from "../../store/useGardenStore";
import type { useFirstPlantGuide } from "../../hooks/useFirstPlantGuide";
import { GardenIcon } from "./GardenIcon";
import { focusGarden } from "./gardenFocus";

export function FirstPlantGuide({ guide }: {
  guide: ReturnType<typeof useFirstPlantGuide>;
}) {
  const mode = useGardenStore((state) => state.editingMode);
  const graphics = useGardenStore((state) => state.graphicsAvailable);
  const step = guide.complete ? "done" : guide.plantedId ? "water" :
    mode.type === "plant" ? "place" : "choose";
  const text = step === "done" ? "A little life, planted by you. Keep growing."
    : step === "choose" ? "Open Seeds. Choose something you like."
    : step === "place" ? graphics === false
      ? "Use Find an open spot to plant your seed."
      : "Select a clear patch of grass to plant."
    : graphics === false ? "Choose Water, then Water all."
    : mode.type === "water" ? "Select your new plant to help it grow."
    : "Choose Water, then your new plant.";
  return (
    <aside className="first-plant-guide" aria-label="First planting tips" data-step={step}>
      <p role="status" aria-live="polite" aria-atomic="true">
        <span className="guide-step" aria-label={step === "done" ? "Complete" :
          `Step ${step === "choose" ? 1 : step === "place" ? 2 : 3} of 3`}>
          {step === "done" ? <GardenIcon name="water" /> :
            `${step === "choose" ? 1 : step === "place" ? 2 : 3} / 3`}
        </span>
        <span>{text}</span>
      </p>
      <button type="button" aria-label="Dismiss planting tips"
        onClick={() => { guide.dismiss(); focusGarden(); }}>
        <GardenIcon name="close" />
      </button>
    </aside>
  );
}
