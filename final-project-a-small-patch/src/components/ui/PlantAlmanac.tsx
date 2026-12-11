import { GardenIcon } from "./GardenIcon";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CSSProperties, MouseEvent, PointerEvent } from "react";
import { GROWTH_STAGES, plantCatalog } from "../../data/plantCatalog";
import type { PlantId, PlantVisualKind } from "../../data/plantCatalog";
import { getGrowthStage, getGrowthStageLabel } from "../../data/plantGrowth";
import { MAX_PLANTS } from "../../data/gardenEditing";
import { useGardenStore } from "../../store/useGardenStore";
import { focusGarden } from "./gardenFocus";
import { PlantSymbol } from "./PlantSymbol";

const formLabels: Record<PlantVisualKind, string> = {
  tree: "Tree",
  flower: "Flowers",
  seedling: "Potted foliage",
};

export function PlantAlmanac({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const focusDetail = useRef(false);
  const backdropDown = useRef(false);
  const titleId = useId();
  const descriptionId = useId();
  const detailId = useId();
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<PlantVisualKind | "all">("all");
  const [selectedId, setSelectedId] = useState<PlantId>(plantCatalog[0].id);
  const placements = useGardenStore((state) => state.placements);
  const postcard = useGardenStore((state) => state.isPostcardMode);
  const filtered = useMemo(() => {
    const text = query.trim().toLocaleLowerCase();
    return plantCatalog.filter(
      (plant) =>
        (form === "all" || plant.kind === form) &&
        plant.label.toLocaleLowerCase().includes(text),
    );
  }, [query, form]);
  const selected =
    filtered.find((plant) => plant.id === selectedId) ?? filtered[0];
  const selectedPlacements = selected
    ? placements.filter((placement) => placement.plantId === selected.id)
    : [];
  const full = placements.length >= MAX_PLANTS;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      returnFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      element.showModal();
      search.current?.focus({ preventScroll: true });
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  useEffect(() => {
    const element = dialog.current;
    return () => {
      if (element?.open) element.close();
    };
  }, []);

  const showDetails = () => {
    if (!dialog.current?.open) return;
    detailHeading.current?.focus({ preventScroll: true });
    detailHeading.current?.scrollIntoView({
      block: "start",
      behavior: "instant",
    });
  };

  useLayoutEffect(() => {
    if (!focusDetail.current) return;
    focusDetail.current = false;
    showDetails();
  }, [selectedId]);

  const close = (intent: "return" | "plant" = "return") => {
    const element = dialog.current;
    element?.close();
    onClose();
    queueMicrotask(() => {
      if (element?.open) return;
      if (intent === "plant") {
        focusGarden();
        return;
      }
      const target = returnFocus.current;
      if (
        target?.isConnected &&
        !target.matches(":disabled") &&
        !target.closest("[inert]")
      ) {
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "nearest", behavior: "instant" });
      } else {
        focusGarden();
      }
    });
  };

  const isBackdrop = (
    event: MouseEvent<HTMLDialogElement> | PointerEvent<HTMLDialogElement>,
  ) => {
    if (event.target !== event.currentTarget) return false;
    const bounds = event.currentTarget.getBoundingClientRect();
    return (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    );
  };

  return (
    <dialog
      ref={dialog}
      className="plant-almanac"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
      onClose={onClose}
      onPointerDown={(event) => {
        backdropDown.current = isBackdrop(event);
      }}
      onPointerCancel={() => {
        backdropDown.current = false;
      }}
      onClick={(event) => {
        const dismiss = backdropDown.current && isBackdrop(event);
        backdropDown.current = false;
        if (dismiss) close();
      }}
    >
      <header className="almanac-header">
        <div>
          <p className="almanac-eyebrow">THE GARDEN COLLECTION</p>
          <h2 id={titleId}>Plant almanac</h2>
          <p id={descriptionId}>
            {plantCatalog.length} illustrated varieties. A little possibility in
            each one.
          </p>
        </div>
        <button
          className="almanac-close"
          type="button"
          onClick={() => close()}
          aria-label="Close plant almanac"
        >
          <GardenIcon name="close" />
        </button>
      </header>

      <div className="almanac-toolbar">
        <label className="almanac-search">
          <span className="sr-only">Search plants by name</span>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="10.5"
              cy="10.5"
              r="6.5"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="m16 16 5 5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <input
            ref={search}
            type="search"
            placeholder="Find a plant"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="almanac-filter">
          <span className="sr-only">Filter by plant form</span>
          <select
            value={form}
            onChange={(event) =>
              setForm(event.target.value as PlantVisualKind | "all")
            }
          >
            <option value="all">All forms</option>
            <option value="tree">Trees</option>
            <option value="flower">Flowers</option>
            <option value="seedling">Potted foliage</option>
          </select>
        </label>
      </div>

      <div className={`almanac-body${selected ? "" : " is-empty"}`}>
        <section className="almanac-collection" aria-label="Plant collection">
          <p className="almanac-results" role="status" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? "variety" : "varieties"}{" "}
            · {placements.length} in your garden
          </p>
          {filtered.length ? (
            <ul className="almanac-grid">
              {filtered.map((plant) => {
                const count = placements.filter(
                  (placement) => placement.plantId === plant.id,
                ).length;
                return (
                  <li key={plant.id}>
                    <button
                      className="almanac-card"
                      type="button"
                      aria-pressed={selected?.id === plant.id}
                      aria-controls={detailId}
                      style={
                        {
                          "--almanac-plant-color": plant.color,
                        } as CSSProperties
                      }
                      onClick={() => {
                        if (selectedId === plant.id) showDetails();
                        else {
                          focusDetail.current = true;
                          setSelectedId(plant.id);
                        }
                      }}
                    >
                      <span className="almanac-card-art">
                        <PlantSymbol plant={plant} />
                      </span>
                      <strong>{plant.label}</strong>
                      <span className="almanac-card-form">
                        {formLabels[plant.kind]}
                      </span>
                      <span className="almanac-count">
                        {count ? `${count} in your garden` : "Not planted yet"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="almanac-empty">
              <h3>No plants found</h3>
              <p>Try another name or explore the whole collection.</p>
              <button
                className="garden-button secondary"
                type="button"
                onClick={() => {
                  setQuery("");
                  setForm("all");
                  search.current?.focus();
                }}
              >
                Clear search and filters
              </button>
            </div>
          )}
        </section>

        {selected && (
          <article
            id={detailId}
            className="almanac-detail"
            style={{ "--almanac-plant-color": selected.color } as CSSProperties}
          >
            <div className="almanac-detail-art">
              <PlantSymbol plant={selected} />
            </div>
            <p className="almanac-detail-form">{formLabels[selected.kind]}</p>
            <h3 ref={detailHeading} tabIndex={-1}>
              {selected.label}
            </h3>
            <p className="almanac-description">{selected.description}</p>
            <div className="almanac-stages-heading">
              <h4>Its four stages</h4>
              <span>{selectedPlacements.length} planted</span>
            </div>
            <ol
              className="almanac-stages"
              aria-label={`${selected.label} growth stages and live counts`}
            >
              {GROWTH_STAGES.map(({ stage }, index) => {
                const count = selectedPlacements.filter(
                  (placement) => getGrowthStage(placement.growth) === stage,
                ).length;
                return (
                  <li key={stage}>
                    <span className="almanac-stage-number" aria-hidden="true">
                      {index + 1}
                    </span>
                    <strong>{getGrowthStageLabel(selected, stage)}</strong>
                    <small>{count} in garden</small>
                  </li>
                );
              })}
            </ol>
            <div className="almanac-pace">
              <h4>Illustrated growth pace</h4>
              <p>
                {selected.growth.durationSeconds} seconds of watered time for a
                full growth cycle, before watering boosts.
              </p>
              <small>A playful simulation, not a real growing guide.</small>
            </div>
            <button
              className="garden-button primary almanac-plant"
              type="button"
              disabled={full || postcard}
              onClick={() => {
                const state = useGardenStore.getState();
                if (
                  state.placements.length >= MAX_PLANTS ||
                  state.isPostcardMode
                )
                  return;
                close("plant");
                state.beginPlanting(selected.id);
              }}
            >
              Plant this variety
            </button>
            {full && (
              <p className="almanac-limit">
                Your garden has {MAX_PLANTS} plants. Remove one to make room.
              </p>
            )}
            {postcard && !full && (
              <p className="almanac-limit">
                Return from the postcard view to plant.
              </p>
            )}
          </article>
        )}
      </div>
      <footer className="almanac-art-credit">
        <a href="https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg" target="_blank" rel="noreferrer">
          Sky after Vincent van Gogh, The Starry Night (1889), public domain.
        </a>
      </footer>
    </dialog>
  );
}
