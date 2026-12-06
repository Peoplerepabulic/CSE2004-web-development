export interface WeatherLocation {
  id: string;
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface WeatherReport {
  locationId: string;
  temperatureC: number;
  condition: string;
  /** Provider sample time and local fetch completion time, both Unix milliseconds. */
  observedAt: number;
  fetchedAt: number;
  timezone: string;
  timeOfDay: "day" | "dusk" | "night";
  /** Rendering capability, not a substitute for the actual condition label. */
  weather: "clear" | "rain";
  cloudCover: number;
  sceneNote: string | null;
}

export const ST_LOUIS_LOCATION: Readonly<WeatherLocation> = Object.freeze({
  id: "st-louis-mo-us",
  name: "St. Louis",
  region: "Missouri",
  country: "United States",
  latitude: 38.627,
  longitude: -90.1994,
});
export const WEATHER_MAX_AGE_MS = 60 * 60_000;
export const WEATHER_FUTURE_TOLERANCE_MS = 5 * 60_000;
export const WEATHER_REQUEST_TIMEOUT_MS = 10_000;

type WeatherErrorCode =
  | "input"
  | "network"
  | "timeout"
  | "http"
  | "invalid-response"
  | "stale-response";
export class WeatherError extends Error {
  constructor(
    readonly code: WeatherErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "WeatherError";
  }
}

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const finiteBetween = (
  value: unknown,
  min: number,
  max: number,
): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= min &&
  value <= max;
const text = (value: unknown, max = 120, empty = false): value is string =>
  typeof value === "string" &&
  value.length <= max &&
  (empty || value.trim().length > 0) &&
  !/[\u0000-\u001f\u007f]/.test(value);
const invalidResponse = () =>
  new WeatherError(
    "invalid-response",
    "Open-Meteo returned incomplete or unreadable weather data. Please try again.",
  );
const cancelled = () =>
  new DOMException("Weather request cancelled.", "AbortError");

/** Validate persisted locations without coercing nulls, strings, or coordinates. */
export function isWeatherLocation(value: unknown): value is WeatherLocation {
  return (
    object(value) &&
    text(value.id, 80) &&
    /^[A-Za-z0-9_-]+$/.test(value.id) &&
    text(value.name) &&
    text(value.region, 120, true) &&
    text(value.country) &&
    finiteBetween(value.latitude, -90, 90) &&
    finiteBetween(value.longitude, -180, 180)
  );
}

/** Include coordinates so a replaced location cannot accept an older response. */
export function locationKey(location: WeatherLocation): string {
  if (!isWeatherLocation(location))
    throw new WeatherError("input", "Choose a valid location first.");
  return `${location.id}:${location.latitude.toFixed(5)},${location.longitude.toFixed(5)}`;
}

export function parseWeatherLocations(payload: unknown): WeatherLocation[] {
  if (!object(payload) || payload.error === true) throw invalidResponse();
  // An empty geocoder result omits results, but still includes generation time.
  if (
    payload.results === undefined &&
    finiteBetween(payload.generationtime_ms, 0, 600_000)
  )
    return [];
  if (!Array.isArray(payload.results)) throw invalidResponse();
  const results: WeatherLocation[] = [];
  const seen = new Set<string>();
  let cityCandidates = 0;
  for (const item of payload.results) {
    if (!object(item)) throw invalidResponse();
    // City search should not offer mountains with the same name.
    if (
      typeof item.feature_code === "string" &&
      !item.feature_code.startsWith("PPL")
    )
      continue;
    cityCandidates++;
    if (!Number.isSafeInteger(item.id) || (item.id as number) <= 0)
      throw invalidResponse();
    const location = {
      id: String(item.id),
      name: item.name,
      region: item.admin1 ?? "",
      country: item.country ?? item.country_code,
      latitude: item.latitude,
      longitude: item.longitude,
    };
    if (!isWeatherLocation(location)) throw invalidResponse();
    const normalized = {
      ...location,
      name: location.name.trim(),
      region: location.region.trim(),
      country: location.country.trim(),
    };
    const key = locationKey(normalized);
    if (!seen.has(key)) {
      seen.add(key);
      results.push(normalized);
    }
    if (results.length === 5) break;
  }
  if (cityCandidates && !results.length) throw invalidResponse();
  return results;
}

// Open-Meteo WMO interpretation table: https://open-meteo.com/en/docs
const CONDITIONS: Readonly<Record<number, string>> = {
  0: "Clear sky",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Freezing fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Heavy drizzle",
  56: "Light freezing drizzle",
  57: "Heavy freezing drizzle",
  61: "Light rain",
  63: "Moderate rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Heavy freezing rain",
  71: "Light snow",
  73: "Moderate snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Light rain showers",
  81: "Moderate rain showers",
  82: "Heavy rain showers",
  85: "Light snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with light hail",
  97: "Heavy thunderstorm",
  99: "Thunderstorm with heavy hail",
};
const LIQUID_CODES = new Set([
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82,
]);
const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);
const timestamp = (value: unknown): value is number =>
  finiteBetween(value, 1, 8_640_000_000_000) && Number.isSafeInteger(value);

function solarTimestamp(value: unknown): number | null {
  if (value === null) return null; // Polar day/night can have no solar event.
  if (!timestamp(value)) throw invalidResponse();
  return value * 1000;
}

export function parseCurrentWeather(
  payload: unknown,
  location: WeatherLocation,
  nowMs = Date.now(),
): WeatherReport {
  const key = locationKey(location);
  if (
    !object(payload) ||
    payload.error === true ||
    !object(payload.current) ||
    !object(payload.current_units) ||
    !object(payload.daily) ||
    !object(payload.daily_units) ||
    !text(payload.timezone, 100)
  )
    throw invalidResponse();
  const current = payload.current;
  const units = payload.current_units;
  const daily = payload.daily;
  if (
    units.time !== "unixtime" ||
    units.temperature_2m !== "°C" ||
    units.cloud_cover !== "%" ||
    units.rain !== "mm" ||
    units.showers !== "mm" ||
    units.snowfall !== "cm" ||
    units.is_day !== "" ||
    units.weather_code !== "wmo code" ||
    payload.daily_units.time !== "unixtime" ||
    payload.daily_units.sunrise !== "unixtime" ||
    payload.daily_units.sunset !== "unixtime"
  )
    throw invalidResponse();
  if (
    !timestamp(current.time) ||
    !finiteBetween(current.temperature_2m, -100, 70) ||
    (current.is_day !== 0 && current.is_day !== 1) ||
    !finiteBetween(current.cloud_cover, 0, 100) ||
    !finiteBetween(current.rain, 0, 2000) ||
    !finiteBetween(current.showers, 0, 2000) ||
    !finiteBetween(current.snowfall, 0, 2000) ||
    typeof current.weather_code !== "number" ||
    !Number.isInteger(current.weather_code) ||
    !Object.hasOwn(CONDITIONS, current.weather_code) ||
    !Number.isFinite(nowMs)
  )
    throw invalidResponse();
  const observedAt = current.time * 1000;
  if (
    nowMs - observedAt > WEATHER_MAX_AGE_MS ||
    observedAt - nowMs > WEATHER_FUTURE_TOLERANCE_MS
  ) {
    throw new WeatherError(
      "stale-response",
      "Open-Meteo returned a sample outside the current time window. Refresh to try again.",
    );
  }
  try {
    new Intl.DateTimeFormat("en", { timeZone: payload.timezone }).format(
      observedAt,
    );
  } catch {
    throw invalidResponse();
  }
  if (
    !Array.isArray(daily.time) ||
    daily.time.length !== 1 ||
    !timestamp(daily.time[0]) ||
    !Array.isArray(daily.sunrise) ||
    daily.sunrise.length !== 1 ||
    !Array.isArray(daily.sunset) ||
    daily.sunset.length !== 1
  )
    throw invalidResponse();
  const dayStart = daily.time[0] * 1000;
  if (Math.abs(observedAt - dayStart) > 26 * 60 * 60_000)
    throw invalidResponse();
  const sunrise = solarTimestamp(daily.sunrise[0]);
  const sunset = solarTimestamp(daily.sunset[0]);
  for (const solar of [sunrise, sunset]) {
    if (
      solar !== null &&
      (solar < dayStart || solar > dayStart + 26 * 60 * 60_000)
    )
      throw invalidResponse();
  }
  if (sunrise !== null && sunset !== null && sunrise >= sunset)
    throw invalidResponse();
  let timeOfDay: WeatherReport["timeOfDay"] =
    current.is_day === 0 ? "night" : "day";
  if (current.is_day === 1 && sunset !== null) {
    if (observedAt >= sunset) timeOfDay = "night";
    else if (sunset - observedAt <= 45 * 60_000) timeOfDay = "dusk";
  }
  const code = current.weather_code;
  const snow = SNOW_CODES.has(code) || current.snowfall > 0;
  const liquid =
    LIQUID_CODES.has(code) || current.rain > 0 || current.showers > 0;
  let condition = CONDITIONS[code];
  let sceneNote: string | null = null;
  if (snow) {
    if (!SNOW_CODES.has(code)) condition += " · snow reported";
    sceneNote =
      "Snow is reported. Snowfall is not rendered, and garden rain is paused.";
  } else if (code === 96 || code === 99) {
    sceneNote = liquid
      ? "Hail and lightning are not rendered; reported rain is shown."
      : "Hail and lightning are not rendered. No liquid precipitation was reported for this sample.";
  } else if (code === 95 || code === 97) {
    sceneNote = liquid
      ? "Lightning is not rendered; reported rain is shown."
      : "Lightning is not rendered. No liquid precipitation was reported for this sample.";
  } else if (code === 45 || code === 48) {
    sceneNote = "Fog is reported; the garden does not render fog.";
  } else if (liquid && !LIQUID_CODES.has(code)) {
    sceneNote =
      "Garden rain reflects liquid precipitation in the sample's recent interval.";
  }
  return {
    locationId: key,
    temperatureC: current.temperature_2m,
    condition,
    observedAt,
    fetchedAt: nowMs,
    timezone: payload.timezone,
    timeOfDay,
    weather: !snow && liquid ? "rain" : "clear",
    cloudCover: current.cloud_cover,
    sceneNote,
  };
}

async function requestJson(url: URL, signal?: AbortSignal): Promise<unknown> {
  if (signal?.aborted) throw cancelled();
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, WEATHER_REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!response.ok)
      throw new WeatherError(
        "http",
        response.status === 429
          ? "Open-Meteo is receiving too many requests. Try again shortly."
          : "Open-Meteo is unavailable right now. Please try again.",
      );
    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      if (controller.signal.aborted) throw error;
      throw invalidResponse();
    }
    if (controller.signal.aborted) throw cancelled();
    return payload;
  } catch (error) {
    if (signal?.aborted) throw cancelled();
    if (timedOut)
      throw new WeatherError(
        "timeout",
        "Open-Meteo took too long to respond. Please try again.",
      );
    if (error instanceof WeatherError) throw error;
    throw new WeatherError(
      "network",
      "Could not reach Open-Meteo. Check your connection and try again.",
    );
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", cancel);
  }
}

export async function searchWeatherLocations(
  query: string,
  signal?: AbortSignal,
): Promise<WeatherLocation[]> {
  if (signal?.aborted) throw cancelled();
  if (!text(query, 100) || query.trim().length < 2)
    throw new WeatherError(
      "input",
      "Enter at least two characters to search for a city.",
    );
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({
    name: query.trim(),
    count: "5",
    language: "en",
    format: "json",
  }).toString();
  const payload = await requestJson(url, signal);
  if (signal?.aborted) throw cancelled();
  return parseWeatherLocations(payload);
}

export async function fetchCurrentWeather(
  location: WeatherLocation,
  signal?: AbortSignal,
): Promise<WeatherReport> {
  if (signal?.aborted) throw cancelled();
  locationKey(location);
  // Copy before awaiting: caller mutation cannot relabel a response for another city.
  const requested = { ...location };
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(requested.latitude),
    longitude: String(requested.longitude),
    current:
      "temperature_2m,is_day,weather_code,cloud_cover,rain,showers,snowfall",
    daily: "sunrise,sunset",
    temperature_unit: "celsius",
    precipitation_unit: "mm",
    timeformat: "unixtime",
    timezone: "auto",
    forecast_days: "1",
  }).toString();
  const payload = await requestJson(url, signal);
  if (signal?.aborted) throw cancelled();
  return parseCurrentWeather(payload, requested);
}
