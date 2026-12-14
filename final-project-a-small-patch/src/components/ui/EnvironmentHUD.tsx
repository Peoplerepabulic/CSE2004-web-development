import { GardenIcon } from "./GardenIcon";
import { WeatherShortcut } from "./WeatherShortcut";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useGardenStore } from "../../store/useGardenStore";
import { searchWeatherLocations, locationKey } from "../../data/weather";
import type { WeatherLocation } from "../../data/weather";
import type { useRealWeather } from "../../hooks/useRealWeather";

const times = [
  { id: "day", label: "Daylight" },
  { id: "dusk", label: "Sunset" },
  { id: "night", label: "Night" },
] as const;

function placeDetail(location: WeatherLocation) {
  return [location.region, location.country].filter(Boolean).join(", ");
}

function LocationSearch({
  onChoose,
}: {
  onChoose: (place: WeatherLocation) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<WeatherLocation[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">(
    "idle",
  );
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const sequence = useRef(0);

  useEffect(
    () => () => {
      sequence.current++;
      request.current?.abort();
    },
    [],
  );

  const search = async (event: FormEvent) => {
    event.preventDefault();
    request.current?.abort();
    const id = ++sequence.current;
    const controller = new AbortController();
    request.current = controller;
    setResults([]);
    setError("");
    setStatus("loading");
    try {
      const places = await searchWeatherLocations(
        query.trim(),
        controller.signal,
      );
      if (id !== sequence.current || controller.signal.aborted) return;
      setResults(places);
      setStatus("ready");
    } catch (cause) {
      if (id !== sequence.current || controller.signal.aborted) return;
      setError(
        cause instanceof Error
          ? cause.message
          : "Places could not be loaded. Try again.",
      );
      setStatus("error");
    }
  };

  return (
    <div className="weather-search">
      <form onSubmit={(event) => void search(event)}>
        <label htmlFor="weather-city">Find a city</label>
        <div className="weather-search-row">
          <input
            id="weather-city"
            type="search"
            autoComplete="off"
            placeholder="City or postal code"
            minLength={2}
            maxLength={80}
            required
            value={query}
            onChange={(event) => {
              sequence.current++;
              request.current?.abort();
              setQuery(event.target.value);
              setResults([]);
              setStatus("idle");
              setError("");
            }}
          />
          <button
            type="submit"
            className="weather-action"
            disabled={status === "loading"}
          >
            {status === "loading" ? "Searching…" : "Search"}
          </button>
        </div>
      </form>
      <p className="weather-search-status" role="status">
        {status === "loading"
          ? "Looking for places…"
          : status === "error"
            ? error
            : status === "ready"
              ? results.length
                ? "Choose the place you mean."
                : "No matching cities. Try another name or a nearby city."
              : "Search terms and your chosen city are sent to the weather service. No GPS needed."}
      </p>
      {results.length > 0 && (
        <ul className="weather-results" aria-label="Matching cities">
          {results.map((place) => (
            <li key={locationKey(place)}>
              <button
                type="button"
                onClick={() => {
                  onChoose(place);
                  setResults([]);
                  setQuery("");
                  setStatus("idle");
                }}
              >
                <strong>{place.name}</strong>
                <span>{placeDetail(place)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function EnvironmentHUD({
  realWeather,
}: {
  realWeather: ReturnType<typeof useRealWeather>;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const placeHeading = useRef<HTMLHeadingElement>(null);
  const time = useGardenStore((state) => state.timeOfDay);
  const weather = useGardenStore((state) => state.weather);
  const mode = useGardenStore((state) => state.atmosphereMode);
  const location = useGardenStore((state) => state.weatherLocation);
  const setMode = useGardenStore((state) => state.setAtmosphereMode);
  const setLocation = useGardenStore((state) => state.setWeatherLocation);
  const setTime = useGardenStore((state) => state.setTimeOfDay);
  const setWeather = useGardenStore((state) => state.setWeather);
  const { report, status, error, refresh, canRefresh } = realWeather;

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  return (
    <div
      className="environment-hud weather-entry-hud"
      ref={root}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        type="button"
        className="extras-button atmosphere-trigger"
        aria-expanded={open}
        aria-controls="environment-panel"
        onClick={(event) => {
          trigger.current = event.currentTarget;
          setOpen(!open);
        }}
      >
        <span className="atmosphere-symbol" aria-hidden="true">
          <GardenIcon name={time} />
        </span>
        Atmosphere
      </button>
      <WeatherShortcut
        realWeather={realWeather}
        open={open}
        onToggle={(button) => {
          trigger.current = button;
          setOpen(!open);
        }}
      />
      {open && (
        <section
          className="environment-panel"
          id="environment-panel"
          aria-label="Garden atmosphere"
        >
          <div className="environment-heading">
            <div>
              <span className="eyebrow-small">A CHANGE OF SCENE</span>
              <h2>Set the mood.</h2>
            </div>
            <button
              type="button"
              className="panel-close"
              aria-label="Close atmosphere"
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              <GardenIcon name="close" />
            </button>
          </div>
          <fieldset>
            <legend>Atmosphere source</legend>
            <div className="environment-options weather-options">
              {(
                [
                  ["manual", "Manual"],
                  ["live", "Real weather"],
                ] as const
              ).map(([id, label]) => (
                <label key={id}>
                  <input
                    type="radio"
                    name="atmosphere-source"
                    value={id}
                    checked={mode === id}
                    onChange={() => setMode(id)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {mode === "live" ? (
            <>
              <div className="weather-report" aria-busy={status === "loading"}>
                <span className="weather-report-kicker">THE WORLD OUTSIDE</span>
                <h3 ref={placeHeading} tabIndex={-1}>
                  {location.name}
                </h3>
                <p className="weather-place-detail">{placeDetail(location)}</p>
                {report && (
                  <>
                    <div className="weather-reading">
                      <strong>
                        {Math.round(report.temperatureC)}
                        <span>°C</span>
                      </strong>
                      <div>
                        <p>{report.condition}</p>
                        <span>
                          {
                            times.find((item) => item.id === report.timeOfDay)
                              ?.label
                          }{" "}
                          · {Math.round(report.cloudCover)}% cloud cover
                        </span>
                      </div>
                    </div>
                    <p className="weather-timestamp">
                      Weather for{" "}
                      {new Intl.DateTimeFormat("en-US", {
                        timeZone: report.timezone,
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      }).format(report.observedAt)}{" "}
                      · {report.timezone.replaceAll("_", " ")}
                    </p>
                    {report.sceneNote && (
                      <p className="weather-scene-note">{report.sceneNote}</p>
                    )}
                  </>
                )}
                <p
                  className={`weather-status${status === "error" ? " is-error" : ""}`}
                  role="status"
                >
                  {status === "error"
                    ? error
                    : status === "loading"
                      ? report
                        ? "Updating the weather…"
                        : "Fetching the weather. Your manual scene stays until it arrives."
                      : report
                        ? "Your garden is following this weather."
                        : "Connecting to the weather…"}
                </p>
                <button
                  type="button"
                  className="weather-action"
                  disabled={!canRefresh}
                  onClick={refresh}
                >
                  {status === "error" ? "Retry weather" : "Refresh weather"}
                </button>
                {!canRefresh && status !== "loading" && (
                  <span className="weather-refresh-note">
                    Refresh becomes available when connected and the short
                    cooldown ends.
                  </span>
                )}
              </div>
              <LocationSearch
                onChoose={(place) => {
                  setLocation(place);
                  placeHeading.current?.focus({ preventScroll: true });
                  placeHeading.current?.scrollIntoView({
                    block: "nearest",
                    behavior: "instant",
                  });
                }}
              />
              <p className="weather-credit">
                Weather model data from{" "}
                <a
                  href="https://open-meteo.com/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open-Meteo
                </a>
                . Places from{" "}
                <a
                  href="https://www.geonames.org/"
                  target="_blank"
                  rel="noreferrer"
                >
                  GeoNames
                </a>
                .{" "}
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noreferrer"
                >
                  CC BY 4.0
                </a>
                . Scene effects are simplified. Updates every 15 minutes while
                this page is visible.
              </p>
              <p className="environment-note">
                Rain gently waters your garden. Choose Manual to return to your
                own atmosphere.
              </p>
            </>
          ) : (
            <>
              <fieldset>
                <legend>Time of day</legend>
                <div className="environment-options">
                  {times.map((item) => (
                    <label key={item.id}>
                      <input
                        type="radio"
                        name="garden-time"
                        value={item.id}
                        checked={time === item.id}
                        onChange={() => setTime(item.id)}
                      />
                      <span>
                        <span aria-hidden="true">
                          <GardenIcon name={item.id} />
                        </span>
                        {item.label}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend>Weather</legend>
                <div className="environment-options weather-options">
                  {(
                    [
                      ["clear", "Clear skies"],
                      ["rain", "Gentle rain"],
                    ] as const
                  ).map(([id, label]) => (
                    <label key={id}>
                      <input
                        type="radio"
                        name="garden-weather"
                        value={id}
                        checked={weather === id}
                        onChange={() => setWeather(id)}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <p className="environment-note">
                {weather === "rain"
                  ? "Rain slowly waters every plant while you're here."
                  : "A quiet sky. Water your plants whenever you like."}
              </p>
              <p className="weather-manual-hint">
                Let the world set the mood. Real weather follows a city of your
                choice.
              </p>
            </>
          )}
          {weather === "rain" && (
            <p className="weather-manual-hint">
              Open Garden sounds to listen to the rain. Sound starts only when
              you turn it on.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
