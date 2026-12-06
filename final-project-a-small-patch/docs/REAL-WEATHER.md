# Real weather for ZenGarden

This extension, dated **2026-12-06**, connects the active garden to Open-Meteo. In Atmosphere → Real weather, a chosen city drives the scene's time of day, cloud-softened light, and liquid rain. Rain participates in the existing illustrative care simulation. Manual mode remains available and restores the visitor's retained settings.

## Data and attribution

Weather comes from the [Open-Meteo Forecast API](https://open-meteo.com/en/docs), and city search uses its [Geocoding API](https://open-meteo.com/en/docs/geocoding-api), based on [GeoNames](https://www.geonames.org/). Current conditions are weather-model data with a provider sample time, not a local station reading. The UI displays that time in the returned location timezone.

Open-Meteo distributes API data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); see its [licence and attribution instructions](https://open-meteo.com/en/licence). The atmosphere panel credits Open-Meteo and GeoNames. The app transforms numeric weather codes into readable labels and simplifies conditions into lighting/rain effects; those scene effects and growth rates are design choices, not a scientific weather or plant-growth forecast.

St. Louis is the initial city. A visitor can search for another city or postal code and choose a result. No GPS or operating-system location permission is requested. Search text goes to the geocoding service, and the chosen coordinates go to the forecast service. Requests omit credentials and the referrer. The app needs no account, email, API key, or new dependency for this integration.

## Source boundaries

| File                                                     | Responsibility                                                                                                             |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `src/data/weather.ts`                                    | Typed client, location validation, strict response decoding, condition mapping, timeout/cancellation, and sample freshness |
| `src/data/weatherController.ts`                          | Request generations, visible/online polling, cooldown, expiration, stale-response suppression, and manual fallback         |
| `src/hooks/useRealWeather.ts`                            | One controller mounted in App, browser lifecycle subscriptions, and store application                                      |
| `src/components/ui/EnvironmentHUD.tsx`                   | Manual/live controls, city search, current report/time, retry, source links, and limitation notes                          |
| `src/store/useGardenStore.ts`                            | Retained manual choices, selected mode/city, transient effective conditions, and guarded application                       |
| `src/store/gardenPersistence.ts`                         | Validated v4 preference persistence and safe v1–v3 migration                                                               |
| `src/components/canvas/Lighting.tsx`, `scenePalettes.ts` | Cloud-cover lighting alongside the existing day/dusk/night palettes                                                        |

## Client contract

```ts
searchWeatherLocations(query: string, signal?: AbortSignal): Promise<WeatherLocation[]>
fetchCurrentWeather(location: WeatherLocation, signal?: AbortSignal): Promise<WeatherReport>
locationKey(location: WeatherLocation): string
isWeatherLocation(value: unknown): value is WeatherLocation
```

`WeatherLocation` contains `id`, `name`, `region`, `country`, `latitude`, and `longitude`. Coordinates must be finite and geographically bounded. The frozen default is copied before becoming mutable store state. Canonical keys combine the ID and coordinates rounded to five decimal places; a same-name city cannot accept another city's delayed report.

`WeatherReport` contains `locationId`, `temperatureC`, `condition`, `observedAt`, `fetchedAt`, `timezone`, `timeOfDay`, `weather`, `cloudCover`, and nullable `sceneNote`. Both timestamps are Unix **milliseconds**; the client converts provider epoch seconds once. It copies the requested location before awaiting the response.

Geocoding requests `count=5`, `language=en`, and JSON. Duplicate results and non-populated geographic features such as mountains are excluded, so fewer than five city choices may remain. A documented empty response stays empty; malformed data becomes a recoverable error.

Forecast requests explicitly use Celsius, millimetres, `timeformat=unixtime`, `timezone=auto`, and `forecast_days=1`. Current fields are `temperature_2m`, `is_day`, `weather_code`, `cloud_cover`, `rain`, `showers`, and `snowfall`; daily fields are `sunrise` and `sunset`. Response units, finite numeric bounds, known weather codes, timezone, and one-day solar arrays are checked before use. The client rejects samples over **60 minutes old** or over **5 minutes ahead**. It does not replace missing values with zero or invent a temperature.

Each request has a **10-second timeout**, including body reading. Caller cancellation rejects with `AbortError`. `WeatherError` distinguishes invalid input, network/HTTP failure, timeout, malformed data, and stale/future samples. Pure parsing exports support fixtures without changing the public client signatures.

## Scene interpretation

- `is_day=0` produces Night. During daylight, the final **45 minutes before the returned sunset** produce Sunset; the instant of sunset and later produce Night. Nullable polar solar events fall back to `is_day`. The device timezone does not determine this classification.
- Cloud cover remains a 0–100 value and softens the sky and sunlight. Overcast skies alone do not trigger rain or watering.
- Rain/drizzle/shower codes, or positive liquid rain/showers in the sample, activate the rain effect. Thunderstorm codes require reported liquid precipitation; hail/lightning are not drawn.
- Snow codes or positive snowfall take precedence, including mixed snow/rain. The actual snow description remains visible, a limitation note explains the missing snow rendering, and garden rain is paused. Fog also retains its actual label and an explicit visual limitation.
- Internal `weather: "clear"` means the available non-rain scene, not a claim that the provider reported clear skies. The panel displays the actual condition string.

## Request lifecycle and saved data

One controller requests weather on entering live mode or changing city, then every **15 minutes** while the page is visible and online. Refresh has a **30-second cooldown** and cannot overlap an active request. Hidden/offline transitions cancel requests; mode/city changes and unmount also abort and invalidate the request generation. An old success or failure cannot replace a newer city's state.

An already-fresh report may remain during an ordinary refresh. A fetch error, offline state, or report expiration restores the retained manual atmosphere and shows a status message. Expiration is based on `min(fetchedAt, observedAt) + 60 minutes`, so fetching an old sample again cannot prolong its rain indefinitely. Visibility restoration checks expiry before applying or requesting data. Returning to Manual restores the saved manual choices immediately.

The storage key stays `a-small-patch:zen-garden:v1`; the envelope is now **version 4**. It saves the existing garden and seed preference, retained manual time/weather, `atmosphereMode`, and an allowlisted copy of the chosen city. Reports, temperatures, effective live time/weather, cloud cover, request status, and timers are transient. Live updates alone do not become persisted weather snapshots. Reload uses the manual scene until fresh live data arrives.

Valid v1–v3 saves migrate in memory to Manual mode and a copied St. Louis location, retaining their supported layout/vitality/preferences. Reading does not overwrite the original. The next genuine persisted change writes v4. Malformed saves remain protected by the existing explicit recovery flow.

## Verification — 2026-12-06

All **140 automated tests pass**: the 95 existing cases plus 17 weather-client, 16 lifecycle-controller, and 12 live-weather store/persistence cases. Client tests cover schema/units, empty search results, sunset/polar/freshness boundaries, mixed snow/rain, request parameters, mutation isolation, late cancellation, and transport/body timeouts. Controller/store fixtures exercise offline, hidden, expiration, superseded responses, manual fallback, reload, and migration behavior. These are simulated conditions.

The final production build, including the attribution text adjustment, passed strict TypeScript and Vite compilation. Direct live HTTP requests also returned St. Louis current weather and Tokyo geocoding results, with units and solar timestamps matching the decoder.

Localhost browser checks on port 4196 observed:

| Check                  | Observed result                                                                                                                                                                                                                                                                                       |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Existing garden        | The previous v3 save restored all 11 plants.                                                                                                                                                                                                                                                          |
| Real city data         | St. Louis displayed Overcast, 13°C, 100% clouds, Night, and 4 AM America/Chicago; Tokyo displayed 13°C, 98% clouds, Night, and 7 PM Asia/Tokyo; London displayed 9°C, 96% clouds, Daylight, and 10 AM Europe/London. These are the samples shown during this check, not fixed expected future values. |
| City search            | Tokyo and London results supplied region/country disambiguation. Query `zzzzzzqxxzz` displayed “No matching cities.”                                                                                                                                                                                  |
| Manual restoration     | Switching from live weather restored the chosen manual Sunset + Rain settings; those manual choices also survived reload.                                                                                                                                                                             |
| Live preference reload | London and Real weather mode were retained after reloading, followed by a fresh report.                                                                                                                                                                                                               |
| Plant care             | A new Green seedling became plant 12 at Seed/0%; watering advanced it to Sprout. Subsequent observations showed Mature/83% with 50% moisture after reopening the tab, and then Bloom. This is an observed care flow, not an assertion of offline growth.                                              |
| Editing continuity     | Toggling live weather during Move preserved the pending move. Escape closed the weather panel without cancelling Move. Rotate 45° and Undo continued to work.                                                                                                                                         |
| Postcard               | Save PNG became ready and produced a blob download link. This revision did not visually inspect the generated PNG or verify its native filesystem delivery.                                                                                                                                           |
| Mobile                 | The atmosphere panel fit at 390px. At 320px, document width and scroll width were both 320px; panel client width and scroll width were both 290px.                                                                                                                                                    |
| Console                | The newest checked tab contained zero errors and zero warnings.                                                                                                                                                                                                                                       |

Screenshots: [St. Louis night — 1440px](qa/real-weather-desktop-1440.jpg), [London mobile — 390px](qa/real-weather-mobile-390.jpg), and [London daylight garden with 12 plants — 1440px](qa/real-weather-garden-1440.jpg).

Publication status is confirmed separately by the Sites deployment result. Real-browser offline/failure injection was unavailable; offline, stale-data, and request-race claims come from automated fixtures. Physical touch, real OS reduced motion, deployed-origin persistence, and a complete 15-minute real-time browser polling cycle were not verified. No GPS feature is implemented or claimed.

The preceding local-atmosphere/almanac/postcard checks, including the inspected v3 PNG file, remain [historical v3 evidence](ISLAND-GARDEN.md#historical-zengarden-phase-3-evidence-v3). They are not substituted for current export or deployment verification.
