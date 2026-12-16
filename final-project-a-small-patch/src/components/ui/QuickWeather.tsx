import { useGardenStore } from "../../store/useGardenStore";

/** A single press switches between the two manual weather settings. */
export function QuickWeather() {
  const raining = useGardenStore((state) => state.weather === "rain");
  const setWeather = useGardenStore((state) => state.setWeather);
  return (
    <button
      className="rain-toggle"
      type="button"
      aria-label="Gentle rain"
      aria-pressed={raining}
      title={raining ? "Switch to clear skies" : "Switch to gentle rain"}
      onClick={() => setWeather(raining ? "clear" : "rain")}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 15a4 4 0 0 1 0-8 6 6 0 0 1 11.5-1A4.5 4.5 0 0 1 18 15M8 17l-1 3m6-3-1 3m6-3-1 3" />
      </svg>
    </button>
  );
}
