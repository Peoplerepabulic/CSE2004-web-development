import { gardenZones } from "../../data/gardenData";
import { useGardenStore } from "../../store/useGardenStore";
import { focusGarden } from "./gardenFocus";

export function ZoneOverview() {
  const visitZone = useGardenStore((s) => s.visitZone);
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
                visitZone(zone.id);
                focusGarden();
              }}
            >
              <span
                className={`zone-symbol zone-symbol--${zone.id}`}
                aria-hidden="true"
              />
              <span>
                <strong className="block text-sm font-semibold">
                  {zone.label}
                </strong>
                <span className="zone-description mt-1 block text-sm leading-relaxed text-slate">
                  {zone.description}
                </span>
                <span className="zone-explore">Explore area</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
