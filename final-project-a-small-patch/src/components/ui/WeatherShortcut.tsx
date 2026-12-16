import { useGardenStore } from "../../store/useGardenStore";
import type { useRealWeather } from "../../hooks/useRealWeather";
import "../../weather-shortcut.css";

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
  const manualScene = `${time === "day" ? "Daylight" : time === "dusk" ? "Sunset" : "Night"} · ${weather === "rain" ? "Gentle rain" : "Clear skies"}`;
  const failed = live && status === "error";
  const label = !live
    ? "Real weather"
    : failed
      ? "Weather unavailable"
      : report
        ? `${location.name} · ${Math.round(report.temperatureC)}°C`
        : "Connecting to weather…";
  const detail = !live
    ? manualScene
    : failed
      ? "Manual scene"
      : status === "loading" && report
        ? "Updating…"
        : report?.condition ?? "Manual scene until connected";
  const liveBadge = live && !failed && Boolean(report);
  const tooltip = `${live ? "Real weather: " : ""}${label}${liveBadge ? " Live" : ""} ${detail}. Open atmosphere settings.`;

  return (
    <button
      type="button"
      className="weather-shortcut"
      data-live={liveBadge}
      data-weather-error={failed}
      title={tooltip}
      aria-expanded={open}
      aria-controls={open ? "environment-panel" : undefined}
      onClick={(event) => onToggle(event.currentTarget)}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9Z" />
      </svg>
      {live && <span className="sr-only">Real weather </span>}
      <span className="weather-shortcut-label">{label}</span>
      {liveBadge && (
        <span className="weather-shortcut-live">Live</span>
      )}
      <span className="weather-shortcut-detail" aria-hidden="true">{detail}</span>
      <span className="sr-only"> {detail}. Open atmosphere settings</span>
      <svg
        className="weather-shortcut-chevron"
        width="14"
        height="14"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
        focusable="false"
      >
        <path d="m6 8 4 4 4-4" />
      </svg>
    </button>
  );
}
