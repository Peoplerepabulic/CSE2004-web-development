import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ST_LOUIS_LOCATION,
  WeatherError,
  WEATHER_MAX_AGE_MS,
  WEATHER_FUTURE_TOLERANCE_MS,
  fetchCurrentWeather,
  searchWeatherLocations,
  isWeatherLocation,
  locationKey,
  parseCurrentWeather,
  parseWeatherLocations,
} from "../src/data/weather.ts";

const NOW = Date.UTC(2026, 11, 6, 18);
const seconds = (ms: number) => ms / 1000;
const fixture = () => ({
  timezone: "America/Chicago",
  current_units: {
    time: "unixtime",
    interval: "seconds",
    temperature_2m: "°C",
    is_day: "",
    weather_code: "wmo code",
    cloud_cover: "%",
    rain: "mm",
    showers: "mm",
    snowfall: "cm",
  },
  current: {
    time: seconds(NOW),
    temperature_2m: 13,
    is_day: 1,
    weather_code: 3,
    cloud_cover: 100,
    rain: 0,
    showers: 0,
    snowfall: 0,
  },
  daily_units: { time: "unixtime", sunrise: "unixtime", sunset: "unixtime" },
  daily: {
    time: [seconds(Date.UTC(2026, 11, 6, 6))],
    sunrise: [seconds(Date.UTC(2026, 11, 6, 13))] as (number | null)[],
    sunset: [seconds(Date.UTC(2026, 11, 6, 23))] as (number | null)[],
  },
});
const response = (payload: unknown) =>
  new Response(JSON.stringify(payload), {
    headers: { "Content-Type": "application/json" },
  });
const hasCode = (code: WeatherError["code"]) => (error: unknown) =>
  error instanceof WeatherError && error.code === code;
const city = (overrides = {}) => ({
  id: 1,
  name: "Sample city",
  admin1: "Sample region",
  country: "Sample country",
  latitude: 40,
  longitude: -90,
  feature_code: "PPL",
  ...overrides,
});

test("default location is immutable and persisted locations reject unsafe or missing fields", () => {
  assert.equal(Object.isFrozen(ST_LOUIS_LOCATION), true);
  assert.equal(isWeatherLocation({ ...ST_LOUIS_LOCATION }), true);
  assert.equal(isWeatherLocation({ ...ST_LOUIS_LOCATION, region: "" }), true);
  for (const invalid of [
    null,
    [],
    {},
    { ...ST_LOUIS_LOCATION, latitude: NaN },
    { ...ST_LOUIS_LOCATION, longitude: 181 },
    { ...ST_LOUIS_LOCATION, latitude: "38" },
    { ...ST_LOUIS_LOCATION, id: "bad\nid" },
    { ...ST_LOUIS_LOCATION, name: " " },
    { ...ST_LOUIS_LOCATION, country: null },
    { ...ST_LOUIS_LOCATION, region: "x".repeat(121) },
  ]) {
    assert.equal(isWeatherLocation(invalid), false);
  }
  assert.notEqual(
    locationKey(ST_LOUIS_LOCATION),
    locationKey({ ...ST_LOUIS_LOCATION, longitude: -91 }),
  );
});

test("geocoder returns at most five distinct populated places, excluding mountains", () => {
  const parsed = parseWeatherLocations({
    results: [
      city({ id: 9, feature_code: "MT" }),
      city(),
      city(),
      ...Array.from({ length: 7 }, (_, i) => city({ id: i + 2 })),
    ],
  });
  assert.equal(parsed.length, 5);
  assert.deepEqual(
    parsed.map((item) => item.id),
    ["1", "2", "3", "4", "5"],
  );
  assert.deepEqual(
    parseWeatherLocations({
      results: [
        city({ admin1: undefined, country: undefined, country_code: "US" }),
      ],
    })[0].region,
    "",
  );
});

test("real empty geocoding is distinct from malformed data", () => {
  assert.deepEqual(parseWeatherLocations({ generationtime_ms: 0.5 }), []);
  assert.deepEqual(parseWeatherLocations({ results: [] }), []);
  assert.deepEqual(
    parseWeatherLocations({ results: [city({ feature_code: "MT" })] }),
    [],
  );
  for (const payload of [
    {},
    null,
    { error: true },
    { results: null },
    { results: [city({ latitude: null })] },
    { results: [city({ id: "1" })] },
  ]) {
    assert.throws(
      () => parseWeatherLocations(payload),
      hasCode("invalid-response"),
    );
  }
});

test("sample times are converted from seconds once, with source condition and cloud cover retained", () => {
  const parsed = parseCurrentWeather(fixture(), ST_LOUIS_LOCATION, NOW);
  assert.deepEqual(parsed, {
    locationId: locationKey(ST_LOUIS_LOCATION),
    temperatureC: 13,
    condition: "Overcast",
    observedAt: NOW,
    fetchedAt: NOW,
    timezone: "America/Chicago",
    timeOfDay: "day",
    weather: "clear",
    cloudCover: 100,
    sceneNote: null,
  });
});

test("dusk uses the provider sunset and daylight flag, with night winning at sunset", () => {
  const payload = fixture();
  const sunset = payload.daily.sunset[0]! * 1000;
  for (const [offset, expected] of [
    [-46 * 60_000, "day"],
    [-45 * 60_000, "dusk"],
    [-1_000, "dusk"],
    [0, "night"],
    [1_000, "night"],
  ] as const) {
    payload.current.time = seconds(sunset + offset);
    assert.equal(
      parseCurrentWeather(payload, ST_LOUIS_LOCATION, sunset + offset)
        .timeOfDay,
      expected,
    );
  }
  payload.current.time = seconds(sunset - 30 * 60_000);
  payload.current.is_day = 0;
  assert.equal(
    parseCurrentWeather(payload, ST_LOUIS_LOCATION, payload.current.time * 1000)
      .timeOfDay,
    "night",
  );
});

test("polar solar nulls use is_day and never invent a sunset", () => {
  const payload = fixture();
  payload.daily.sunrise = [null];
  payload.daily.sunset = [null];
  assert.equal(
    parseCurrentWeather(payload, ST_LOUIS_LOCATION, NOW).timeOfDay,
    "day",
  );
  payload.current.is_day = 0;
  assert.equal(
    parseCurrentWeather(payload, ST_LOUIS_LOCATION, NOW).timeOfDay,
    "night",
  );
});

test("freshness permits exact boundaries but rejects stale and future samples beyond them", () => {
  for (const offset of [-WEATHER_MAX_AGE_MS, WEATHER_FUTURE_TOLERANCE_MS]) {
    const payload = fixture();
    payload.current.time = seconds(NOW + offset);
    assert.doesNotThrow(() =>
      parseCurrentWeather(payload, ST_LOUIS_LOCATION, NOW),
    );
  }
  for (const offset of [
    -WEATHER_MAX_AGE_MS - 1000,
    WEATHER_FUTURE_TOLERANCE_MS + 1000,
  ]) {
    const payload = fixture();
    payload.current.time = seconds(NOW + offset);
    assert.throws(
      () => parseCurrentWeather(payload, ST_LOUIS_LOCATION, NOW),
      hasCode("stale-response"),
    );
  }
});

test("nulls, unknown codes, invalid units and solar arrays are rejected rather than coerced", () => {
  const cases: unknown[] = [null, {}, { ...fixture(), timezone: "Not/A_Zone" }];
  for (const [field, value] of [
    ["temperature_2m", null],
    ["temperature_2m", Infinity],
    ["is_day", 2],
    ["weather_code", 4],
    ["weather_code", "3"],
    ["cloud_cover", 101],
    ["rain", -1],
    ["showers", undefined],
    ["snowfall", "0"],
    ["time", "today"],
  ]) {
    const payload = fixture();
    Object.assign(payload.current, { [field as string]: value });
    cases.push(payload);
  }
  cases.push({
    ...fixture(),
    current_units: { ...fixture().current_units, temperature_2m: "°F" },
  });
  cases.push({ ...fixture(), daily: { ...fixture().daily, sunset: [] } });
  cases.push({ ...fixture(), daily: { ...fixture().daily, sunset: [0] } });
  cases.push({
    ...fixture(),
    daily: { ...fixture().daily, sunrise: fixture().daily.sunset },
  });
  for (const payload of cases)
    assert.throws(
      () => parseCurrentWeather(payload, ST_LOUIS_LOCATION, NOW),
      hasCode("invalid-response"),
    );
});

test("liquid precipitation activates rain, while every snow code and mixed snow take precedence", () => {
  for (const code of [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82]) {
    const payload = fixture();
    payload.current.weather_code = code;
    assert.equal(
      parseCurrentWeather(payload, ST_LOUIS_LOCATION, NOW).weather,
      "rain",
    );
  }
  for (const code of [71, 73, 75, 77, 85, 86]) {
    const payload = fixture();
    Object.assign(payload.current, {
      weather_code: code,
      rain: 0.2,
      showers: 0.1,
    });
    const result = parseCurrentWeather(payload, ST_LOUIS_LOCATION, NOW);
    assert.equal(result.weather, "clear");
    assert.match(result.condition, /snow/i);
    assert.match(result.sceneNote!, /not rendered/);
  }
  const mixed = fixture();
  Object.assign(mixed.current, { weather_code: 61, rain: 1, snowfall: 0.2 });
  const result = parseCurrentWeather(mixed, ST_LOUIS_LOCATION, NOW);
  assert.equal(result.weather, "clear");
  assert.match(result.condition, /snow reported/);
});

test("thunderstorm rain requires reported liquid and unsupported hail/fog remain explicit", () => {
  for (const code of [95, 96, 97, 99]) {
    const payload = fixture();
    payload.current.weather_code = code;
    assert.equal(
      parseCurrentWeather(payload, ST_LOUIS_LOCATION, NOW).weather,
      "clear",
    );
    payload.current.showers = 0.3;
    const result = parseCurrentWeather(payload, ST_LOUIS_LOCATION, NOW);
    assert.equal(result.weather, "rain");
    assert.match(result.condition, /thunderstorm/i);
    assert.ok(result.sceneNote);
  }
  const fog = fixture();
  fog.current.weather_code = 45;
  assert.match(
    parseCurrentWeather(fog, ST_LOUIS_LOCATION, NOW).sceneNote!,
    /fog/,
  );
});

test("clients request English city results and explicit forecast units without credentials", async (t) => {
  t.mock.method(Date, "now", () => NOW);
  const calls: URL[] = [];
  t.mock.method(globalThis, "fetch", async (input: URL, init?: RequestInit) => {
    const url = new URL(input);
    calls.push(url);
    assert.equal(init?.credentials, "omit");
    assert.equal(init?.referrerPolicy, "no-referrer");
    assert.equal(init?.cache, "no-store");
    assert.ok(init?.signal instanceof AbortSignal);
    return response(
      url.hostname.startsWith("geocoding") ? { results: [city()] } : fixture(),
    );
  });
  assert.equal((await searchWeatherLocations(" Tokyo ")).length, 1);
  const result = await fetchCurrentWeather(ST_LOUIS_LOCATION);
  assert.equal(result.observedAt, NOW);
  assert.equal(calls[0].origin, "https://geocoding-api.open-meteo.com");
  assert.equal(calls[0].searchParams.get("name"), "Tokyo");
  assert.equal(calls[0].searchParams.get("count"), "5");
  assert.equal(calls[0].searchParams.get("language"), "en");
  assert.equal(calls[1].origin, "https://api.open-meteo.com");
  for (const [key, value] of Object.entries({
    temperature_unit: "celsius",
    precipitation_unit: "mm",
    timeformat: "unixtime",
    timezone: "auto",
    forecast_days: "1",
    daily: "sunrise,sunset",
  }))
    assert.equal(calls[1].searchParams.get(key), value);
  assert.equal(
    calls[1].searchParams.get("current"),
    "temperature_2m,is_day,weather_code,cloud_cover,rain,showers,snowfall",
  );
});

test("request location is copied before awaiting, and invalid input never fetches", async (t) => {
  t.mock.method(Date, "now", () => NOW);
  const input = { ...ST_LOUIS_LOCATION };
  const expectedKey = locationKey(input);
  const fetchMock = t.mock.method(globalThis, "fetch", async () => {
    input.longitude = 100;
    return response(fixture());
  });
  assert.equal((await fetchCurrentWeather(input)).locationId, expectedKey);
  await assert.rejects(searchWeatherLocations("a"), hasCode("input"));
  await assert.rejects(
    fetchCurrentWeather({ ...input, latitude: 100 }),
    hasCode("input"),
  );
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("network, HTTP, malformed JSON, and provider errors remain distinct from empty success", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () => {
    throw new TypeError("network internals");
  });
  await assert.rejects(searchWeatherLocations("Tokyo"), hasCode("network"));
  mock.mock.mockImplementation(
    async () => new Response("unavailable", { status: 503 }),
  );
  await assert.rejects(searchWeatherLocations("Tokyo"), hasCode("http"));
  mock.mock.mockImplementation(
    async () => new Response("<html>failure</html>"),
  );
  await assert.rejects(
    searchWeatherLocations("Tokyo"),
    hasCode("invalid-response"),
  );
  mock.mock.mockImplementation(async () =>
    response({ error: true, reason: "bad upstream" }),
  );
  await assert.rejects(
    searchWeatherLocations("Tokyo"),
    hasCode("invalid-response"),
  );
});

test("already-aborted requests do not fetch, and active cancellation aborts the transport", async (t) => {
  let requestSignal: AbortSignal | null | undefined;
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    (_url: URL, init?: RequestInit) => {
      requestSignal = init?.signal;
      return new Promise<Response>((_resolve, reject) =>
        requestSignal?.addEventListener(
          "abort",
          () => reject(new DOMException("Aborted", "AbortError")),
          { once: true },
        ),
      );
    },
  );
  const aborted = new AbortController();
  aborted.abort();
  await assert.rejects(searchWeatherLocations("Tokyo", aborted.signal), {
    name: "AbortError",
  });
  assert.equal(fetchMock.mock.callCount(), 0);
  const controller = new AbortController();
  const pending = fetchCurrentWeather(ST_LOUIS_LOCATION, controller.signal);
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(requestSignal?.aborted, true);
});

test("a stalled request is aborted at ten seconds with a retryable timeout", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let requestSignal: AbortSignal | null | undefined;
  t.mock.method(globalThis, "fetch", (_url: URL, init?: RequestInit) => {
    requestSignal = init?.signal;
    return new Promise<Response>((_resolve, reject) =>
      requestSignal?.addEventListener(
        "abort",
        () => reject(new DOMException("Aborted", "AbortError")),
        { once: true },
      ),
    );
  });
  const pending = fetchCurrentWeather(ST_LOUIS_LOCATION);
  t.mock.timers.tick(9999);
  assert.equal(requestSignal?.aborted, false);
  t.mock.timers.tick(1);
  await assert.rejects(pending, hasCode("timeout"));
  assert.equal(requestSignal?.aborted, true);
});

test("late cancellation between body completion and client continuation still rejects", async (t) => {
  const controller = new AbortController();
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      ({
        ok: true,
        json: () =>
          new Promise((resolve) => {
            resolve({ results: [city()] });
            queueMicrotask(() => queueMicrotask(() => controller.abort()));
          }),
      }) as Response,
  );
  await assert.rejects(searchWeatherLocations("Tokyo", controller.signal), {
    name: "AbortError",
  });
});

test("timeout remains active during response body parsing", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: URL, init?: RequestInit) =>
      ({
        ok: true,
        json: () =>
          new Promise((_resolve, reject) =>
            init?.signal?.addEventListener(
              "abort",
              () => reject(new DOMException("Aborted", "AbortError")),
              { once: true },
            ),
          ),
      }) as Response,
  );
  const pending = searchWeatherLocations("Tokyo");
  await Promise.resolve(); // Let the resolved headers start body parsing.
  t.mock.timers.tick(10_000);
  await assert.rejects(pending, hasCode("timeout"));
});
