import { useGardenStore } from "../../store/useGardenStore";
import type { useRealWeather } from "../../hooks/useRealWeather";
import { GardenIcon } from "./GardenIcon";
import { QuickWeather } from "./QuickWeather";

const timeLabel = { day: "Daylight", dusk: "Sunset", night: "Night" };

/** Opening the settings is separate from choosing to send a city to the API. */
export function WeatherShortcut({
  realWeather,
  open,
  onToggle,
}: {
  realWeather: ReturnType<typeof useRealWeather>;
  open: boolean;
  onToggle: (button: HTMLButtonElement) => void;
}) {
  const live = useGardenStore((state) => state.atmosphereMode === "live");
  const location = useGardenStore((state) => state.weatherLocation);
  const time = useGardenStore((state) => state.timeOfDay);
  const weather = useGardenStore((state) => state.weather);
  const { report, status } = realWeather;
  const failed = live && status === "error";
  const scene = timeLabel[time];
  const conditions = weather === "rain" ? "Gentle rain" : "Clear skies";
  const current = live && !failed && report;
  let label = scene;
  let detail = "Real weather";
  if (failed) {
    label = "Weather unavailable";
    detail = "Using manual settings";
  } else if (current) {
    label = `${location.name} · ${Math.round(current.temperatureC)}°C`;
    detail = status === "loading" ? "Updating…" : `Live · ${current.condition}`;
  } else if (live) {
    label = "Real weather";
    detail = "Connecting…";
  }
  const description = `${live ? scene + " · " : ""}${conditions}. Open atmosphere settings.`;

  return (
    <div className="weather-control">
      <button
        type="button"
        className="weather-shortcut"
        data-live={Boolean(current)}
        data-weather-error={failed}
        title={`${label} · ${detail}. ${description}`}
        aria-expanded={open}
        aria-controls={open ? "environment-panel" : undefined}
        onClick={(event) => onToggle(event.currentTarget)}
      >
        <GardenIcon name={time} />
        <span className="weather-summary">
          <span className="weather-shortcut-label">{label}</span>
          <span className="weather-shortcut-detail">{detail}</span>
        </span>
        <span className="sr-only"> {description}</span>
        <svg
          className="weather-shortcut-chevron"
          width="14"
          height="14"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <path d="m6 8 4 4 4-4" />
        </svg>
      </button>
      {!live && <QuickWeather />}
    </div>
  );
}
