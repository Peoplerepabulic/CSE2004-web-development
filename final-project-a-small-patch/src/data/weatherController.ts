import { locationKey, WEATHER_MAX_AGE_MS, WeatherError } from "./weather";
import type { WeatherLocation, WeatherReport } from "./weather";

export const WEATHER_REFRESH_INTERVAL_MS = 15 * 60_000;
export const WEATHER_REFRESH_COOLDOWN_MS = 30_000;

export interface RealWeatherSnapshot {
  status: "idle" | "loading" | "ready" | "error";
  report: WeatherReport | null;
  error: string | null;
  canRefresh: boolean;
  /** Unix milliseconds; zero before this location's first request. */
  retryAvailableAt: number;
}

export interface WeatherSelection {
  atmosphereMode: "manual" | "live";
  weatherLocation: WeatherLocation;
}

export interface WeatherControllerDependencies {
  getSelection: () => WeatherSelection;
  subscribeSelection: (listener: () => void) => () => void;
  fetchWeather: (
    location: WeatherLocation,
    signal: AbortSignal,
  ) => Promise<WeatherReport>;
  applyReport: (key: string, report: WeatherReport) => boolean;
  resetAtmosphere: () => void;
  isVisible: () => boolean;
  isOnline: () => boolean;
  subscribeEnvironment: (listener: () => void) => () => void;
  now: () => number;
  setTimer: (callback: () => void, delay: number) => unknown;
  clearTimer: (timer: unknown) => void;
}

const offlineMessage =
  "You are offline. Your manual atmosphere is in use. Live weather will retry when you reconnect.";
const expiredMessage =
  "Weather data has expired. Your manual atmosphere is in use while fresh weather is requested.";
const unavailableMessage =
  "Live weather is unavailable. Your manual atmosphere is in use. Please try again.";

/** Pure lifecycle controller: the hook supplies browser events and the store. */
export function createWeatherController(deps: WeatherControllerDependencies) {
  let snapshot: RealWeatherSnapshot = {
    status: "idle",
    report: null,
    error: null,
    canRefresh: false,
    retryAvailableAt: 0,
  };
  const listeners = new Set<() => void>();
  let running = false;
  let selection: WeatherSelection | null = null;
  let selectedKey: string | null = null;
  let selectedLocationReference: WeatherLocation | null = null;
  let generation = 0;
  let request: AbortController | null = null;
  let timer: unknown = null;
  let nextRefreshAt = Infinity;
  let unsubscribeSelection: (() => void) | null = null;
  let unsubscribeEnvironment: (() => void) | null = null;

  const live = () => running && selection?.atmosphereMode === "live";
  const refreshAllowed = () =>
    Boolean(
      live() &&
        deps.isVisible() &&
        deps.isOnline() &&
        !request &&
        deps.now() >= snapshot.retryAvailableAt,
    );
  function publish(patch: Partial<RealWeatherSnapshot> = {}) {
    const next = { ...snapshot, ...patch };
    next.canRefresh = refreshAllowed();
    if (
      (Object.keys(next) as (keyof RealWeatherSnapshot)[]).every(
        (key) => next[key] === snapshot[key],
      )
    )
      return;
    snapshot = next;
    listeners.forEach((listener) => listener());
  }
  function clearTimer() {
    if (timer !== null) deps.clearTimer(timer);
    timer = null;
  }
  function cancelRequest() {
    generation++;
    request?.abort();
    request = null;
  }
  function expiresAt(report: WeatherReport) {
    // A fresh fetch of an old provider observation must not renew its lifetime.
    return Math.min(report.fetchedAt, report.observedAt) + WEATHER_MAX_AGE_MS;
  }
  function clearReport(message: string) {
    deps.resetAtmosphere();
    publish({
      report: null,
      status: request ? "loading" : "error",
      error: message,
    });
  }
  function expireReport() {
    if (snapshot.report && deps.now() >= expiresAt(snapshot.report)) {
      clearReport(expiredMessage);
      nextRefreshAt = Math.min(nextRefreshAt, deps.now());
    }
  }
  function isCurrent(expectedGeneration: number, key: string) {
    const current = deps.getSelection();
    return (
      running &&
      generation === expectedGeneration &&
      current.atmosphereMode === "live" &&
      locationKey(current.weatherLocation) === key
    );
  }
  function schedule() {
    clearTimer();
    if (!live()) return;
    const now = deps.now();
    const deadlines: number[] = [];
    if (snapshot.report) deadlines.push(expiresAt(snapshot.report));
    if (deps.isVisible() && deps.isOnline()) {
      if (!request) deadlines.push(nextRefreshAt);
      if (snapshot.retryAvailableAt > now)
        deadlines.push(snapshot.retryAvailableAt);
    }
    const next = Math.min(...deadlines);
    if (Number.isFinite(next))
      timer = deps.setTimer(tick, Math.max(1, next - now));
  }
  function fetchReport() {
    if (!live() || !selection || !deps.isVisible() || !deps.isOnline()) return;
    cancelRequest();
    const controller = new AbortController();
    request = controller;
    const requestGeneration = generation;
    const location = { ...selection.weatherLocation };
    const key = locationKey(location);
    const startedAt = deps.now();
    nextRefreshAt = startedAt + WEATHER_REFRESH_INTERVAL_MS;
    publish({
      status: "loading",
      error: null,
      retryAvailableAt: startedAt + WEATHER_REFRESH_COOLDOWN_MS,
    });
    schedule();
    void (async () => {
      try {
        const report = await deps.fetchWeather(location, controller.signal);
        if (!isCurrent(requestGeneration, key)) return;
        request = null;
        if (
          report.locationId !== key ||
          !Number.isFinite(report.fetchedAt) ||
          !Number.isFinite(report.observedAt) ||
          deps.now() >= expiresAt(report)
        )
          throw new Error(unavailableMessage);
        if (!deps.applyReport(key, report)) {
          // Store guards also reject manual/location changes between delivery
          // and application. Never publish an old location's rejected report.
          reconcileSelection();
          if (!isCurrent(requestGeneration, key)) return;
          throw new Error(unavailableMessage);
        }
        if (!isCurrent(requestGeneration, key)) return;
        publish({ status: "ready", report, error: null });
        schedule();
      } catch (cause) {
        if (!isCurrent(requestGeneration, key)) return;
        request = null;
        clearReport(
          cause instanceof WeatherError
            ? `${cause.message} Your manual atmosphere is in use.`
            : unavailableMessage,
        );
        schedule();
      }
    })();
  }
  function tick() {
    timer = null;
    if (!live()) return;
    expireReport();
    if (
      !request &&
      deps.isVisible() &&
      deps.isOnline() &&
      deps.now() >= nextRefreshAt
    )
      fetchReport();
    publish();
    schedule();
  }
  function environmentChanged() {
    if (!live()) return;
    expireReport();
    if (!deps.isOnline()) {
      cancelRequest();
      nextRefreshAt = deps.now();
      clearReport(offlineMessage);
    } else if (!deps.isVisible()) {
      cancelRequest();
      publish({
        status: snapshot.report ? "ready" : snapshot.error ? "error" : "idle",
      });
    } else {
      // A hidden/aborted first load or an offline fallback should recover as
      // soon as permitted, without rapid visibility toggles bypassing cooldown.
      if (!request && !snapshot.report)
        nextRefreshAt = Math.max(deps.now(), snapshot.retryAvailableAt);
      if (!request && deps.now() >= nextRefreshAt) fetchReport();
    }
    publish();
    schedule();
  }
  function reconcileSelection() {
    if (!running) return;
    const current = deps.getSelection();
    const key = locationKey(current.weatherLocation);
    if (
      selection?.atmosphereMode === current.atmosphereMode &&
      selectedKey === key
    ) {
      // Preserve a fresh report if a caller replaces an equivalent location
      // object, without issuing a redundant network request.
      if (selectedLocationReference !== current.weatherLocation) {
        selectedLocationReference = current.weatherLocation;
        selection = {
          ...current,
          weatherLocation: { ...current.weatherLocation },
        };
        expireReport();
        if (live() && snapshot.report) deps.applyReport(key, snapshot.report);
        schedule();
      }
      return;
    }
    cancelRequest();
    clearTimer();
    selection = { ...current, weatherLocation: { ...current.weatherLocation } };
    selectedKey = key;
    selectedLocationReference = current.weatherLocation;
    nextRefreshAt = Infinity;
    publish({ status: "idle", report: null, error: null, retryAvailableAt: 0 });
    if (!live()) return;
    deps.resetAtmosphere();
    nextRefreshAt = deps.now();
    environmentChanged();
  }

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    refresh: () => {
      if (!refreshAllowed()) return;
      expireReport();
      fetchReport();
    },
    start: () => {
      if (running) return;
      running = true;
      unsubscribeSelection = deps.subscribeSelection(reconcileSelection);
      unsubscribeEnvironment = deps.subscribeEnvironment(environmentChanged);
      reconcileSelection();
    },
    stop: () => {
      running = false;
      cancelRequest();
      clearTimer();
      unsubscribeSelection?.();
      unsubscribeEnvironment?.();
      unsubscribeSelection = null;
      unsubscribeEnvironment = null;
      selection = null;
      selectedKey = null;
      selectedLocationReference = null;
    },
  };
}
