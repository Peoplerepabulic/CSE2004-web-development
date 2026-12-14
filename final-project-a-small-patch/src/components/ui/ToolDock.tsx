import { GardenIcon } from "./GardenIcon";
import { useEffect, useRef, useState } from "react";
import { gardenPlants } from "../../data/gardenData";
import { MAX_PLANTS } from "../../data/gardenEditing";
import { useGardenStore } from "../../store/useGardenStore";
import { focusGarden, focusPlantLibrary } from "./gardenFocus";
import { PlantSymbol } from "./PlantSymbol";
import type { PlantVisualKind } from "../../data/plantCatalog";
import "../../seed-categories.css";

type SeedCategory = PlantVisualKind | "all";
const seedCategories: { id: SeedCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "tree", label: "Trees" },
  { id: "flower", label: "Flowers" },
  { id: "seedling", label: "Foliage" },
];

type ToolIconName = "observe" | "seeds" | "water" | "plants" | "undo" | "redo";
function ToolIcon({ name }: { name: ToolIconName }) {
  const paths = {
    observe:
      "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
    seeds:
      "M7 3h10l2 18H5L7 3Zm0 4h10M12 17v-5m0 2c-4 0-5-2-4-4 3 0 4 2 4 4Zm0-2c0-3 2-4 4-3 0 2-1 3-4 3Z",
    water:
      "M12 2.5S5.5 10 5.5 14a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5ZM8.5 14.5a3.5 3.5 0 0 0 3.5 3.5",
    plants:
      "M5 15h14l-2 6H7l-2-6Zm7 0V7m0 4C6 11 4 8 5 4c5 0 7 3 7 7Zm0-3c0-4 3-6 7-5 0 4-3 6-7 5Z",
    undo: "M8 5 3 10l5 5M3 10h10a6 6 0 0 1 6 6v3",
    redo: "m16 5 5 5-5 5m5-5H11a6 6 0 0 0-6 6v3",
  };
  return (
    <svg
      width="23"
      height="23"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d={paths[name]}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ToolDock() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [category, setCategory] = useState<SeedCategory>("all");
  const root = useRef<HTMLDivElement>(null);
  const seedButton = useRef<HTMLButtonElement>(null);
  const mode = useGardenStore((state) => state.editingMode);
  const placements = useGardenStore((state) => state.placements);
  const graphicsAvailable = useGardenStore((state) => state.graphicsAvailable);
  const beginPlanting = useGardenStore((state) => state.beginPlanting);
  const beginWatering = useGardenStore((state) => state.beginWatering);
  const resetOverview = useGardenStore((state) => state.resetOverview);
  const canUndo = useGardenStore((state) => state.canUndo);
  const canRedo = useGardenStore((state) => state.canRedo);
  const undo = useGardenStore((state) => state.undo);
  const redo = useGardenStore((state) => state.redo);
  const full = placements.length >= MAX_PLANTS;
  const filteredPlants = gardenPlants.filter(
    (plant) => category === "all" || plant.kind === category,
  );

  useEffect(() => {
    if (!paletteOpen) return;
    root.current
      ?.querySelector<HTMLElement>("#seed-tray-title")
      ?.focus({ preventScroll: true });
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setPaletteOpen(false);
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setPaletteOpen(false);
      seedButton.current?.focus();
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", onEscape, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", onEscape, true);
    };
  }, [paletteOpen]);

  return (
    <div
      className="tool-dock-wrap"
      ref={root}
      onKeyDown={(event) => {
        if (event.key === "Escape" && paletteOpen) {
          event.preventDefault();
          event.stopPropagation();
          setPaletteOpen(false);
          seedButton.current?.focus();
        }
      }}
    >
      {paletteOpen && (
        <section
          className="seed-tray"
          id="seed-tray"
          aria-labelledby="seed-tray-title"
        >
          <div className="seed-tray-heading">
            <div>
              <h2 id="seed-tray-title" tabIndex={-1}>
                A little room to grow.
              </h2>
              <p>
                {full
                  ? "Your garden is full. Remove a plant to make room."
                  : graphicsAvailable === false
                    ? "Choose a plant, then use Find an open spot."
                    : "Choose a plant, then select a patch of grass."}
              </p>
            </div>
            <button
              type="button"
              className="tray-close"
              aria-label="Close seed palette"
              onClick={() => {
                setPaletteOpen(false);
                seedButton.current?.focus();
              }}
            >
              <GardenIcon name="close" />
            </button>
          </div>
          <div
            className="seed-categories"
            role="group"
            aria-label="Plant categories"
          >
            {seedCategories.map(({ id, label }) => {
              const count = gardenPlants.filter(
                (plant) => id === "all" || plant.kind === id,
              ).length;
              return (
                <button
                  key={id}
                  type="button"
                  className="seed-category"
                  aria-pressed={category === id}
                  aria-controls="seed-tray-plants"
                  aria-label={`${label}, ${count} varieties`}
                  onClick={() => setCategory(id)}
                >
                  <span>{label}</span>
                  <span className="seed-category-count" aria-hidden="true">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="sr-only" role="status" aria-live="polite">
            {filteredPlants.length} plant varieties shown.
          </p>
          <ul className="seed-tray-grid" id="seed-tray-plants">
            {filteredPlants.map((plant) => (
              <li key={plant.id}>
                <button
                  type="button"
                  className="seed-choice"
                  aria-label={`Choose ${plant.label}`}
                  disabled={full}
                  aria-pressed={
                    mode.type === "plant" && mode.plantId === plant.id
                  }
                  onClick={() => {
                    beginPlanting(plant.id);
                    setPaletteOpen(false);
                    focusGarden();
                  }}
                >
                  <PlantSymbol plant={plant} />
                  <span>{plant.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <nav className="tool-dock" aria-label="Garden tools">
        <button
          type="button"
          className="dock-tool"
          aria-pressed={mode.type === "browse" && !paletteOpen}
          onClick={() => {
            setPaletteOpen(false);
            resetOverview();
            focusGarden();
          }}
        >
          <ToolIcon name="observe" />
          <span>Observe</span>
        </button>
        <button
          type="button"
          ref={seedButton}
          className="dock-tool"
          data-guide-tool="seeds"
          aria-expanded={paletteOpen}
          aria-controls="seed-tray"
          aria-pressed={mode.type === "plant" || paletteOpen}
          onClick={() => {
            if (!paletteOpen) focusGarden();
            setPaletteOpen((open) => !open);
          }}
        >
          <ToolIcon name="seeds" />
          <span>Seeds</span>
        </button>
        <button
          type="button"
          className="dock-tool"
          data-guide-tool="water"
          aria-pressed={mode.type === "water" && !paletteOpen}
          onClick={() => {
            setPaletteOpen(false);
            beginWatering();
            focusGarden();
          }}
        >
          <ToolIcon name="water" />
          <span>Water</span>
        </button>
        <button
          type="button"
          className="dock-tool"
          onClick={() => {
            setPaletteOpen(false);
            focusPlantLibrary();
          }}
        >
          <ToolIcon name="plants" />
          <span>Plants</span>
        </button>
        <span className="dock-divider" aria-hidden="true" />
        <button
          type="button"
          className="dock-tool"
          disabled={!canUndo}
          onClick={undo}
        >
          <ToolIcon name="undo" />
          <span>Undo</span>
        </button>
        <button
          type="button"
          className="dock-tool"
          disabled={!canRedo}
          onClick={redo}
        >
          <ToolIcon name="redo" />
          <span>Redo</span>
        </button>
      </nav>
    </div>
  );
}
