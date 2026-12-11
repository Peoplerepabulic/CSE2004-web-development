import { useGardenStore } from "../../store/useGardenStore";

export function QuickWeather() {
  const time = useGardenStore((state) => state.timeOfDay);
  const weather = useGardenStore((state) => state.weather);
  const live = useGardenStore((state) => state.atmosphereMode === "live");
  const overridden =
    "Following real weather. Choose Manual in Atmosphere to change the weather.";
  const setWeather = useGardenStore((state) => state.setWeather);
  return (
    <div
      className="quick-weather"
      role="group"
      aria-label={live ? overridden : "Quick weather controls"}
    >
      <button
        type="button"
        aria-label={time === "day" ? "Sunny weather" : "Clear skies"}
        title={live ? overridden : "Clear skies · manual weather"}
        disabled={live}
        aria-pressed={!live && weather === "clear"}
        onClick={() => setWeather("clear")}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          {time === "night" ? <path d="M18 16A8 8 0 0 1 8 5a8.3 8.3 0 1 0 10 11Z" /> : <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" />
          </>}
        </svg>
      </button>
      <button
        type="button"
        aria-label="Rainy weather"
        title={live ? overridden : "Gentle rain · manual weather"}
        disabled={live}
        aria-pressed={!live && weather === "rain"}
        onClick={() => setWeather("rain")}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M6 15a4 4 0 0 1 0-8 6 6 0 0 1 11.5-1A4.5 4.5 0 0 1 18 15M8 17l-1 3m6-3-1 3m6-3-1 3" />
        </svg>
      </button>
    </div>
  );
}
