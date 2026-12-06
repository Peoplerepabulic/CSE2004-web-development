import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createWeatherController,
  WEATHER_REFRESH_COOLDOWN_MS,
  WEATHER_REFRESH_INTERVAL_MS,
} from "../src/data/weatherController.ts";
import {
  locationKey,
  ST_LOUIS_LOCATION,
  WEATHER_MAX_AGE_MS,
} from "../src/data/weather.ts";
import type { WeatherLocation, WeatherReport } from "../src/data/weather.ts";
import { createGardenStore } from "../src/store/useGardenStore.ts";

function harness(
  options: { live?: boolean; visible?: boolean; online?: boolean } = {},
) {
  let now = 1_800_000_000_000;
  let visible = options.visible ?? true;
  let online = options.online ?? true;
  let timerSequence = 0;
  let selectionSubscriptions = 0;
  const timers = new Map<number, { at: number; callback: () => void }>();
  const environmentListeners = new Set<() => void>();
  const store = createGardenStore();
  store.getState().setTimeOfDay("dusk");
  if (options.live !== false) store.getState().setAtmosphereMode("live");
  const requests: {
    location: WeatherLocation;
    signal: AbortSignal;
    resolve: (report: WeatherReport) => void;
    reject: (error: Error) => void;
  }[] = [];
  const controller = createWeatherController({
    getSelection: store.getState,
    subscribeSelection: (listener) => {
      selectionSubscriptions++;
      const unsubscribe = store.subscribe(listener);
      return () => {
        selectionSubscriptions--;
        unsubscribe();
      };
    },
    fetchWeather: (location, signal) =>
      new Promise((resolve, reject) => {
        requests.push({ location, signal, resolve, reject });
      }),
    applyReport: (key, report) =>
      store.getState().applyLiveAtmosphere(key, report),
    resetAtmosphere: () => store.getState().resetLiveAtmosphere(),
    isVisible: () => visible,
    isOnline: () => online,
    subscribeEnvironment: (listener) => {
      environmentListeners.add(listener);
      return () => environmentListeners.delete(listener);
    },
    now: () => now,
    setTimer: (callback, delay) => {
      const id = ++timerSequence;
      timers.set(id, { at: now + delay, callback });
      return id;
    },
    clearTimer: (id) => {
      timers.delete(id as number);
    },
  });
  const emitEnvironment = () =>
    environmentListeners.forEach((listener) => listener());
  function advance(ms: number) {
    const target = now + ms;
    let iterations = 0;
    while (true) {
      const next = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next || next[1].at > target) break;
      assert.ok(++iterations < 1000, "Controller must not spin expired timers");
      now = next[1].at;
      timers.delete(next[0]);
      next[1].callback();
    }
    now = target;
  }
  const report = (
    index = requests.length - 1,
    patch: Partial<WeatherReport> = {},
  ): WeatherReport => ({
    locationId: locationKey(requests[index].location),
    temperatureC: 12,
    condition: "Light rain",
    observedAt: now,
    fetchedAt: now,
    timezone: "America/Chicago",
    timeOfDay: "night",
    weather: "rain",
    cloudCover: 90,
    sceneNote: null,
    ...patch,
  });
  return {
    controller,
    store,
    requests,
    timers,
    report,
    advance,
    now: () => now,
    jump: (ms: number) => {
      now += ms;
    },
    visible: (value: boolean) => {
      visible = value;
      emitEnvironment();
    },
    online: (value: boolean) => {
      online = value;
      emitEnvironment();
    },
    subscriptions: () => [selectionSubscriptions, environmentListeners.size],
    settle: async (
      index = requests.length - 1,
      patch: Partial<WeatherReport> = {},
    ) => {
      const value = report(index, patch);
      requests[index].resolve(value);
      await Promise.resolve();
      return value;
    },
    fail: async (index = requests.length - 1) => {
      requests[index].reject(new Error("Fixture network failure"));
      await Promise.resolve();
    },
  };
}

test("manual mode never fetches or polls, including unrelated garden edits", () => {
  const h = harness({ live: false });
  h.controller.start();
  h.controller.refresh();
  h.store.getState().beginWatering();
  h.advance(2 * WEATHER_MAX_AGE_MS);
  assert.equal(h.requests.length, 0);
  assert.equal(h.timers.size, 0);
  assert.equal(h.controller.getSnapshot().status, "idle");
  assert.equal(h.controller.getSnapshot().canRefresh, false);
  h.controller.stop();
  assert.deepEqual(h.subscriptions(), [0, 0]);
});

test("live entry loads once and a 15-minute refresh retains the fresh scene", async () => {
  const h = harness();
  h.controller.start();
  h.controller.start();
  assert.equal(h.requests.length, 1);
  assert.equal(h.controller.getSnapshot().status, "loading");
  const first = await h.settle();
  assert.equal(h.store.getState().weather, "rain");
  assert.equal(h.store.getState().timeOfDay, "night");
  assert.equal(h.controller.getSnapshot().canRefresh, false);
  h.advance(WEATHER_REFRESH_COOLDOWN_MS - 1);
  h.controller.refresh();
  assert.equal(h.requests.length, 1);
  h.advance(1);
  assert.equal(h.controller.getSnapshot().canRefresh, true);
  h.advance(WEATHER_REFRESH_INTERVAL_MS - WEATHER_REFRESH_COOLDOWN_MS);
  assert.equal(h.requests.length, 2);
  assert.equal(h.controller.getSnapshot().status, "loading");
  assert.equal(h.controller.getSnapshot().report, first);
  assert.equal(h.store.getState().weather, "rain");
  h.controller.refresh();
  assert.equal(h.requests.length, 2);
  await h.settle();
  assert.equal(h.controller.getSnapshot().status, "ready");
  h.controller.stop();
});

test("location changes abort and reject out-of-order responses, including changed coordinates", async () => {
  const h = harness();
  h.controller.start();
  const changed = { ...ST_LOUIS_LOCATION, latitude: 39 };
  h.store.getState().setWeatherLocation(changed);
  assert.equal(h.requests[0].signal.aborted, true);
  assert.equal(h.requests.length, 2);
  await h.settle(0);
  assert.equal(h.controller.getSnapshot().report, null);
  assert.equal(h.store.getState().weather, "clear");
  const latest = await h.settle(1);
  assert.equal(h.controller.getSnapshot().report, latest);
  assert.equal(latest.locationId, locationKey(changed));
  h.controller.stop();
});

test("a synchronous manual override cancels a pending response and all polling", async () => {
  const h = harness();
  h.controller.start();
  h.store.getState().setWeather("clear");
  assert.equal(h.requests[0].signal.aborted, true);
  await h.settle();
  h.advance(2 * WEATHER_MAX_AGE_MS);
  assert.equal(h.requests.length, 1);
  assert.equal(h.store.getState().atmosphereMode, "manual");
  assert.equal(h.store.getState().weather, "clear");
  assert.equal(h.controller.getSnapshot().report, null);
  assert.equal(h.controller.getSnapshot().status, "idle");
  assert.equal(h.timers.size, 0);
  h.controller.stop();
});

test("failure clears an applied report, restores the manual pair, and keeps live selection", async () => {
  const h = harness();
  h.controller.start();
  await h.settle();
  h.advance(WEATHER_REFRESH_COOLDOWN_MS);
  h.controller.refresh();
  assert.equal(h.controller.getSnapshot().report?.weather, "rain");
  await h.fail();
  const state = h.store.getState();
  assert.equal(state.weather, "clear");
  assert.equal(state.timeOfDay, "dusk");
  assert.equal(state.atmosphereMode, "live");
  assert.equal(h.controller.getSnapshot().report, null);
  assert.equal(h.controller.getSnapshot().status, "error");
  assert.match(h.controller.getSnapshot().error!, /manual atmosphere/);
  h.controller.refresh();
  assert.equal(h.requests.length, 2);
  h.advance(WEATHER_REFRESH_COOLDOWN_MS);
  h.controller.refresh();
  assert.equal(h.requests.length, 3);
  await h.settle();
  assert.equal(h.controller.getSnapshot().error, null);
  h.controller.stop();
});

test("offline startup makes no request and reconnecting recovers automatically", async () => {
  const h = harness({ online: false });
  h.controller.start();
  h.controller.refresh();
  assert.equal(h.requests.length, 0);
  assert.equal(h.controller.getSnapshot().canRefresh, false);
  assert.match(h.controller.getSnapshot().error!, /offline/);
  h.online(true);
  assert.equal(h.requests.length, 1);
  await h.settle();
  assert.equal(h.controller.getSnapshot().status, "ready");
  h.online(false);
  assert.equal(h.controller.getSnapshot().report, null);
  assert.equal(h.store.getState().weather, "clear");
  assert.equal(h.timers.size, 0);
  h.controller.stop();
});

test("going offline aborts requests and late results cannot replace the fallback", async () => {
  const h = harness();
  h.controller.start();
  h.online(false);
  assert.equal(h.requests[0].signal.aborted, true);
  await h.settle();
  assert.equal(h.store.getState().weather, "clear");
  h.online(true);
  assert.equal(h.requests.length, 1, "Reconnect respects the request cooldown");
  h.advance(WEATHER_REFRESH_COOLDOWN_MS);
  assert.equal(h.requests.length, 2);
  await h.settle();
  assert.equal(h.store.getState().weather, "rain");
  h.controller.stop();
});

test("hidden startup does not fetch; a first visible visit starts loading", () => {
  const h = harness({ visible: false });
  h.controller.start();
  h.advance(2 * WEATHER_MAX_AGE_MS);
  h.controller.refresh();
  assert.equal(h.requests.length, 0);
  assert.equal(h.timers.size, 0);
  h.visible(true);
  assert.equal(h.requests.length, 1);
  h.controller.stop();
});

test("hiding during a request aborts it and resumption cannot revive its response", async () => {
  const h = harness();
  h.controller.start();
  h.visible(false);
  assert.equal(h.requests[0].signal.aborted, true);
  await h.settle();
  assert.equal(h.controller.getSnapshot().report, null);
  h.visible(true);
  assert.equal(h.requests.length, 1);
  h.advance(WEATHER_REFRESH_COOLDOWN_MS);
  assert.equal(h.requests.length, 2);
  await h.settle();
  assert.equal(h.controller.getSnapshot().status, "ready");
  h.controller.stop();
});

test("hidden fresh reports do not poll and refresh when visible after their due time", async () => {
  const h = harness();
  h.controller.start();
  const first = await h.settle();
  h.visible(false);
  h.advance(WEATHER_REFRESH_INTERVAL_MS + 1);
  assert.equal(h.requests.length, 1);
  assert.equal(h.controller.getSnapshot().report, first);
  h.visible(true);
  assert.equal(h.requests.length, 2);
  assert.equal(h.store.getState().weather, "rain");
  h.controller.stop();
});

test("60-minute expiry removes rain even while hidden, without a hidden request", async () => {
  const h = harness();
  h.controller.start();
  await h.settle();
  h.visible(false);
  h.advance(WEATHER_MAX_AGE_MS);
  assert.equal(h.requests.length, 1);
  assert.equal(h.controller.getSnapshot().report, null);
  assert.equal(h.store.getState().weather, "clear");
  assert.equal(h.store.getState().timeOfDay, "dusk");
  h.visible(true);
  assert.equal(h.requests.length, 2);
  h.controller.stop();
});

test("resume checks expiry even when the browser suspended all background timers", async () => {
  const h = harness();
  h.controller.start();
  await h.settle();
  h.visible(false);
  h.jump(WEATHER_MAX_AGE_MS + 1);
  h.visible(true);
  assert.equal(h.controller.getSnapshot().report, null);
  assert.equal(h.store.getState().weather, "clear");
  assert.equal(h.requests.length, 2);
  h.controller.stop();
});

test("an old observation expires by observation time despite a recent fetch", async () => {
  const h = harness();
  h.controller.start();
  await h.settle(0, { observedAt: h.now() - WEATHER_MAX_AGE_MS + 60_000 });
  h.advance(WEATHER_REFRESH_COOLDOWN_MS);
  h.controller.refresh();
  assert.equal(h.store.getState().weather, "rain");
  h.advance(30_000);
  assert.equal(h.controller.getSnapshot().report, null);
  assert.equal(h.store.getState().weather, "clear");
  assert.equal(
    h.requests.length,
    2,
    "Expiry must not duplicate an in-flight refresh",
  );
  await h.settle();
  assert.equal(h.store.getState().weather, "rain");
  h.controller.stop();
});

test("wrong-location and already-expired reports are never applied", async () => {
  for (const patch of [
    { locationId: "a-different-city" },
    { observedAt: 1_800_000_000_000 - WEATHER_MAX_AGE_MS },
  ]) {
    const h = harness();
    h.controller.start();
    await h.settle(0, patch);
    assert.equal(h.controller.getSnapshot().status, "error");
    assert.equal(h.controller.getSnapshot().report, null);
    assert.equal(h.store.getState().weather, "clear");
    h.controller.stop();
  }
});

test("reselecting the same city preserves live weather without a duplicate request", async () => {
  const h = harness();
  h.controller.start();
  const first = await h.settle();
  h.store.getState().setWeatherLocation({ ...ST_LOUIS_LOCATION });
  assert.equal(h.requests.length, 1);
  assert.equal(h.controller.getSnapshot().report, first);
  assert.equal(h.store.getState().weather, "rain");
  h.controller.stop();
});

test("Strict Mode style setup-cleanup-setup leaves one subscription and ignores the first request", async () => {
  const h = harness();
  h.controller.start();
  h.controller.stop();
  assert.deepEqual(h.subscriptions(), [0, 0]);
  assert.equal(h.timers.size, 0);
  assert.equal(h.requests[0].signal.aborted, true);
  h.controller.start();
  assert.deepEqual(h.subscriptions(), [1, 1]);
  assert.equal(h.requests.length, 2);
  await h.settle(0);
  assert.equal(h.controller.getSnapshot().report, null);
  await h.settle(1);
  assert.equal(h.controller.getSnapshot().status, "ready");
  h.advance(WEATHER_REFRESH_COOLDOWN_MS);
  h.controller.refresh();
  h.controller.stop();
  assert.equal(h.requests[2].signal.aborted, true);
  await h.fail(2);
  h.advance(2 * WEATHER_MAX_AGE_MS);
  assert.deepEqual(h.subscriptions(), [0, 0]);
  assert.equal(h.timers.size, 0);
  assert.equal(h.requests.length, 3);
});
