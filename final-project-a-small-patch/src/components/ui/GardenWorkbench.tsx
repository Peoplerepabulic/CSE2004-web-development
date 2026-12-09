import { GardenTransfer } from "./GardenTransfer";
import { WaterAllButton } from "./WaterAllButton";
import { GardenIcon } from "./GardenIcon";
import { gardenPlants } from "../../data/gardenData";
import { MAX_PLANTS } from "../../data/gardenEditing";
import { getGrowthStage, getGrowthStageLabel } from "../../data/plantGrowth";
import { useGardenStore } from "../../store/useGardenStore";
import { focusGarden } from "./gardenFocus";
import { PlantSymbol } from "./PlantSymbol";
import { SaveStatus } from "./SaveStatus";

export function GardenWorkbench() {
  const placements = useGardenStore((s) => s.placements);
  const selectedNodeId = useGardenStore((s) => s.selectedNodeId);
  const editingMode = useGardenStore((s) => s.editingMode);
  const beginPlanting = useGardenStore((s) => s.beginPlanting);
  const selectNode = useGardenStore((s) => s.selectNode);
  const undo = useGardenStore((s) => s.undo);
  const redo = useGardenStore((s) => s.redo);
  const canUndo = useGardenStore((s) => s.canUndo);
  const canRedo = useGardenStore((s) => s.canRedo);

  return (
    <section
      id="garden-workbench"
      className="garden-workbench"
      aria-labelledby="planting-title"
    >
      <div className="workbench-heading">
        <div>
          <p className="eyebrow-small">A LITTLE ROOM FOR YOUR IDEAS</p>
          <h2 id="planting-title" tabIndex={-1}>
            Make it yours.
          </h2>
          <p>Choose a plant, then find it a spot on the island.</p>
        </div>
        <div className="history-controls" aria-label="Garden care and history">
          <WaterAllButton />
          <button
            className="garden-button secondary"
            type="button"
            onClick={undo}
            disabled={!canUndo}
          >
            Undo
          </button>
          <button
            className="garden-button secondary"
            type="button"
            onClick={redo}
            disabled={!canRedo}
          >
            Redo
          </button>
        </div>
      </div>
      <div className="workbench-columns">
        <div className="plant-library">
          <h3 className="library-heading">
            Plant palette{" "}
            <span>{gardenPlants.length} little possibilities</span>
          </h3>
          <ul className="plant-palette">
            {gardenPlants.map((plant) => {
              const active =
                editingMode.type === "plant" &&
                editingMode.plantId === plant.id;
              return (
                <li key={plant.id}>
                  <button
                    type="button"
                    className="palette-option"
                    aria-pressed={active}
                    aria-label={`Plant ${plant.label}`}
                    disabled={placements.length >= MAX_PLANTS}
                    onClick={() => {
                      beginPlanting(plant.id);
                      focusGarden();
                    }}
                  >
                    <PlantSymbol plant={plant} />
                    <span>
                      <strong>{plant.label}</strong>
                      <small>
                        {active
                          ? "Choose a spot on the island"
                          : "Add to your garden"}
                      </small>
                    </span>
                    <span className="palette-add" aria-hidden="true">
                      <GardenIcon name="plus" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {placements.length >= MAX_PLANTS && (
            <p className="editing-help">
              Your island has room for {MAX_PLANTS} plants. Remove one to make
              space.
            </p>
          )}
        </div>
        <div className="placed-library">
          <h3 className="library-heading" id="planted-title">
            In your garden{" "}
            <span>
              {placements.length} / {MAX_PLANTS}
            </span>
          </h3>
          {placements.length ? (
            <ul className="placed-plants" aria-labelledby="planted-title">
              {placements.map((placement, index) => {
                const plant = gardenPlants.find(
                  (p) => p.id === placement.plantId,
                );
                if (!plant) return null;
                const stageLabel = getGrowthStageLabel(
                  plant,
                  getGrowthStage(placement.growth),
                );
                return (
                  <li key={placement.id}>
                    <button
                      type="button"
                      className="placed-plant"
                      aria-pressed={selectedNodeId === placement.id}
                      aria-label={`Inspect ${plant.label}, plant ${index + 1}, ${stageLabel} stage`}
                      onClick={() => {
                        selectNode(placement.id);
                        focusGarden();
                      }}
                    >
                      <PlantSymbol plant={plant} />
                      <span>
                        <strong>{plant.label}</strong>
                        <small>
                          Plant {String(index + 1).padStart(2, "0")} ·{" "}
                          {stageLabel}
                        </small>
                      </span>
                      <span className="placed-plant-edit">Edit</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="empty-garden">
              A fresh start. Choose something from the palette to plant your
              first idea.
            </p>
          )}
        </div>
      </div>
      <SaveStatus />
      <GardenTransfer />
    </section>
  );
}
