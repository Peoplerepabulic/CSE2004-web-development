import { GardenIcon } from "./GardenIcon";
import { useEffect, useLayoutEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { gardenPlants, gardenZones } from "../../data/gardenData";
import type { GardenPlant, GardenPlacement } from "../../data/gardenData";
import { getGrowthStage, getGrowthStageLabel } from "../../data/plantGrowth";
import { useGardenStore } from "../../store/useGardenStore";
import { focusGarden, focusPlantLibrary } from "./gardenFocus";
import { PlantSymbol } from "./PlantSymbol";

const growthStages = ["seed", "sprout", "mature", "bloom"] as const;

function PlantCare({
  plant,
  placement,
}: {
  plant: GardenPlant;
  placement: GardenPlacement;
}) {
  const progressId = useId();
  const waterPlant = useGardenStore((state) => state.waterPlant);
  const stage = getGrowthStage(placement.growth);
  const currentStage = growthStages.indexOf(stage);
  const growthPercent = Math.floor(placement.growth * 100);
  const moisturePercent = Math.ceil(placement.moisture * 100);

  return (
    <section
      className="plant-care"
      aria-label={`${plant.label} growth and moisture`}
    >
      <label className="growth-heading" htmlFor={progressId}>
        <span>Growth</span>
        <strong>
          {getGrowthStageLabel(plant, stage)} · {growthPercent}%
        </strong>
      </label>
      <progress
        id={progressId}
        className="growth-progress"
        max={100}
        value={placement.growth * 100}
      >
        {growthPercent}%
      </progress>
      <ol className="growth-stages" aria-label="Growth stages">
        {growthStages.map((item, index) => (
          <li
            key={item}
            aria-current={item === stage ? "step" : undefined}
            data-stage={
              index < currentStage
                ? "complete"
                : item === stage
                  ? "current"
                  : "upcoming"
            }
          >
            <span className="growth-stage-mark" aria-hidden="true" />
            {getGrowthStageLabel(plant, item)}
            {index < currentStage && (
              <span className="sr-only">, complete</span>
            )}
          </li>
        ))}
      </ol>
      <div className="plant-water-row">
        <p className="plant-moisture">
          <span>Moisture</span>
          <strong>
            {moisturePercent > 0 ? `${moisturePercent}% · Watered` : "Dry"}
          </strong>
        </p>
        <button
          className="garden-button primary water-plant-button"
          type="button"
          onClick={() => waterPlant(placement.id)}
        >
          Water this plant
        </button>
      </div>
      <p className="plant-care-note">
        Grows while you're here and watered; never dies when dry.
      </p>
    </section>
  );
}

function PositionEditor({ placement }: { placement: GardenPlacement }) {
  const movePlant = useGardenStore((s) => s.movePlant);
  const [across, setAcross] = useState(
    String(Number(placement.position[0].toFixed(2))),
  );
  const [depth, setDepth] = useState(
    String(Number(placement.position[2].toFixed(2))),
  );
  const [error, setError] = useState("");
  useLayoutEffect(() => {
    setAcross(String(Number(placement.position[0].toFixed(2))));
    setDepth(String(Number(placement.position[2].toFixed(2))));
    setError("");
  }, [placement.id, placement.position[0], placement.position[2]]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (
      !across.trim() ||
      !depth.trim() ||
      !Number.isFinite(Number(across)) ||
      !Number.isFinite(Number(depth))
    ) {
      setError("Enter a number in both position fields.");
      return;
    }
    const changed = movePlant(placement.id, Number(across), Number(depth));
    setError(changed ? "" : useGardenStore.getState().statusMessage);
  };
  return (
    <form className="position-editor" onSubmit={submit}>
      <fieldset>
        <legend>Set a precise position</legend>
        <div className="position-fields">
          <label>
            Across <small>West − / East +</small>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              required
              value={across}
              onChange={(e) => {
                setAcross(e.target.value);
                setError("");
              }}
              aria-describedby={error ? "position-error" : undefined}
              aria-invalid={!!error}
            />
          </label>
          <label>
            Depth <small>North − / South +</small>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              required
              value={depth}
              onChange={(e) => {
                setDepth(e.target.value);
                setError("");
              }}
              aria-describedby={error ? "position-error" : undefined}
              aria-invalid={!!error}
            />
          </label>
        </div>
      </fieldset>
      {error && (
        <p id="position-error" className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="garden-button secondary" type="submit">
        Apply position
      </button>
    </form>
  );
}

function PlantDetails({
  plant,
  placement,
}: {
  plant: GardenPlant;
  placement: GardenPlacement;
}) {
  const beginMoving = useGardenStore((s) => s.beginMoving);
  const rotate = useGardenStore((s) => s.rotatePlant);
  const remove = useGardenStore((s) => s.removePlant);
  return (
    <>
      <PlantCare plant={plant} placement={placement} />
      <div className="drawer-plant-art">
        <PlantSymbol plant={plant} />
      </div>
      <p className="drawer-description">{plant.description}</p>
      <dl className="plant-facts">
        <div>
          <dt>Shape</dt>
          <dd>
            {plant.kind === "tree"
              ? plant.id === "mist-willow"
                ? "Weeping tree"
                : plant.id === "mist-pine"
                  ? "Pine tree"
                  : "Blossom tree"
              : plant.kind === "flower"
                ? "Flowering cluster"
                : plant.id === "splitleaf"
                  ? "Potted foliage"
                  : "Potted seedling"}
          </dd>
        </div>
        <div>
          <dt>Rotation</dt>
          <dd>{Math.round((placement.rotation * 180) / Math.PI)}°</dd>
        </div>
      </dl>
      <div className="drawer-edit-actions">
        <button
          className="garden-button primary"
          type="button"
          onClick={() => {
            beginMoving(placement.id);
            focusGarden();
          }}
        >
          Move on the island
        </button>
        <button
          className="garden-button secondary"
          type="button"
          onClick={() => rotate(placement.id, Math.PI / 4)}
        >
          Rotate 45°
        </button>
      </div>
      <PositionEditor key={placement.id} placement={placement} />
      <div className="drawer-remove">
        <button
          className="garden-button danger"
          type="button"
          onClick={() => remove(placement.id)}
        >
          Remove plant
        </button>
        <small>You can bring it back with Undo.</small>
      </div>
    </>
  );
}

function DrawerContents({
  selectedId,
  placement,
}: {
  selectedId: string;
  placement?: GardenPlacement;
}) {
  const close = useGardenStore((s) => s.closeDrawer);
  const plant = placement
    ? gardenPlants.find((p) => p.id === placement.plantId)
    : undefined;
  const zone = gardenZones.find((z) => z.id === selectedId);
  const heading = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [selectedId]);
  return (
    <motion.aside
      className="plant-drawer"
      aria-labelledby="drawer-title"
      initial={{ opacity: 0, x: reduced ? 0 : 28 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: reduced ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="drawer-heading">
        <div>
          <p className="eyebrow-small">
            {plant ? "IN YOUR GARDEN" : "A PLACE TO GROW"}
          </p>
          <h2 id="drawer-title" ref={heading} tabIndex={-1}>
            {plant?.label ?? zone?.label}
          </h2>
        </div>
        <button
          type="button"
          className="drawer-close"
          onClick={close}
          aria-label="Close details"
        >
          <GardenIcon name="close" />
        </button>
      </div>
      {plant && placement ? (
        <PlantDetails plant={plant} placement={placement} />
      ) : (
        <>
          <span
            className={`zone-symbol zone-symbol--${zone?.id} drawer-zone-art`}
            aria-hidden="true"
          />
          <p className="drawer-description">{zone?.description}</p>
          <p className="zone-drawer-note">
            Make this little island your own. Choose a plant from the palette,
            find it an open spot, then move or turn it until the arrangement
            feels right.
          </p>
          <button
            type="button"
            className="garden-button primary"
            onClick={() => {
              close();
              focusPlantLibrary();
            }}
          >
            Choose a plant
          </button>
        </>
      )}
    </motion.aside>
  );
}

export function PlantDrawer() {
  const open = useGardenStore((s) => s.isDrawerOpen);
  const selectedId = useGardenStore((s) => s.selectedNodeId);
  const placements = useGardenStore((s) => s.placements);
  const wasOpen = useRef(false);
  const returnFocus = useRef<HTMLElement | null>(null);
  useEffect(
    () =>
      useGardenStore.subscribe((state, previous) => {
        if (
          state.isDrawerOpen &&
          (!previous.isDrawerOpen ||
            state.selectedNodeId !== previous.selectedNodeId)
        ) {
          const active = document.activeElement;
          if (
            active instanceof HTMLElement &&
            !active.closest(".plant-drawer")
          ) {
            returnFocus.current =
              active.closest<HTMLElement>(".garden-scene") ?? active;
          }
        }
      }),
    [],
  );
  useEffect(() => {
    if (!open && wasOpen.current) {
      const active = document.activeElement;
      if (
        active === document.body ||
        (active instanceof HTMLElement && active.closest(".plant-drawer"))
      ) {
        const target = returnFocus.current;
        if (target?.isConnected && !target.matches(":disabled")) {
          target.focus({ preventScroll: true });
          target.scrollIntoView({ block: "nearest", behavior: "instant" });
        } else {
          focusGarden();
        }
      }
    }
    wasOpen.current = open;
  }, [open]);
  const placement = placements.find((plant) => plant.id === selectedId);
  if (
    !open ||
    !selectedId ||
    (!placement && !gardenZones.some((zone) => zone.id === selectedId))
  )
    return null;
  return <DrawerContents selectedId={selectedId} placement={placement} />;
}
