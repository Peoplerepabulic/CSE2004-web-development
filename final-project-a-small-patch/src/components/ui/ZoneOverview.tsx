import { gardenZones } from "../../data/gardenData";
import { useGardenStore } from "../../store/useGardenStore";
import { focusGarden } from "./gardenFocus";

export function ZoneOverview() {
  const selectNode = useGardenStore((s) => s.selectNode);
  const selected = useGardenStore((s) => s.selectedNodeId);
  return (
    <section
      id="garden-spaces"
      className="zone-overview"
      aria-labelledby="spaces-title"
      tabIndex={-1}
    >
      <div className="zone-overview-heading">
        <p className="text-xs font-semibold tracking-[0.14em] text-moss">
          THE LAY OF THE LAND
        </p>
        <h2
          id="spaces-title"
          className="mt-2 text-xl font-medium tracking-tight"
        >
          Four places to begin.
        </h2>
      </div>
      <ul className="zone-list">
        {gardenZones.map((zone) => (
          <li key={zone.id}>
            <button
              type="button"
              className="zone-summary zone-button"
              aria-pressed={selected === zone.id}
              onClick={() => {
                selectNode(zone.id);
                focusGarden();
              }}
            >
              <span
                className={`zone-symbol zone-symbol--${zone.id}`}
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm font-semibold">{zone.label}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate">
                  {zone.description}
                </p>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
