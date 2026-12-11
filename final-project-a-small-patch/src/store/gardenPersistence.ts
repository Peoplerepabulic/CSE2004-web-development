import type { PersistStorage } from "zustand/middleware";
import { gardenPlants, gardenZones } from "../data/gardenData";
import type { GardenPlacement } from "../data/gardenData";
import { ST_LOUIS_LOCATION, isWeatherLocation } from "../data/weather";
import type { WeatherLocation } from "../data/weather";
import {
  MAX_PLANTS,
  getGroundHeight,
  validatePlacement,
} from "../data/gardenEditing";

export const GARDEN_STORAGE_KEY = "a-small-patch:zen-garden:v1";
// Keep the isolated key stable so existing v1 gardens can be read in place.
export const GARDEN_STORAGE_VERSION = 4;
export type PersistenceStatus = "ready" | "saved" | "unavailable" | "recovery";
export interface PersistenceNotice {
  persistenceStatus: PersistenceStatus;
  persistenceMessage: string;
  lastSavedAt: number | null;
}
export interface SavedGarden {
  placements: GardenPlacement[];
  timeOfDay: "day" | "dusk" | "night";
  weather: "clear" | "rain";
  atmosphereMode: "manual" | "live";
  weatherLocation: WeatherLocation;
  selectedPlantId: string | null;
}
/** Synchronous LocalStorage contract; tests can supply an isolated in-memory store. */
export interface GardenStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const unit = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= 1;

export function validateSavedGarden(
  value: unknown,
  version = GARDEN_STORAGE_VERSION,
): SavedGarden | null {
  if (
    version !== 1 &&
    version !== 2 &&
    version !== 3 &&
    version !== GARDEN_STORAGE_VERSION
  )
    return null;
  if (
    !record(value) ||
    !Array.isArray(value.placements) ||
    value.placements.length > MAX_PLANTS ||
    (value.timeOfDay !== "day" &&
      value.timeOfDay !== "night" &&
      !(version >= 3 && value.timeOfDay === "dusk")) ||
    (version >= 3 && value.weather !== "clear" && value.weather !== "rain") ||
    (version === 4 &&
      ((value.atmosphereMode !== "manual" && value.atmosphereMode !== "live") ||
        !isWeatherLocation(value.weatherLocation)))
  )
    return null;
  if (
    value.selectedPlantId != null &&
    !gardenPlants.some((plant) => plant.id === value.selectedPlantId)
  )
    return null;
  const ids = new Set<string>();
  const placements: GardenPlacement[] = [];
  for (const item of value.placements) {
    if (
      !record(item) ||
      typeof item.id !== "string" ||
      !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(item.id) ||
      ids.has(item.id) ||
      gardenZones.some((zone) => zone.id === item.id) ||
      typeof item.plantId !== "string" ||
      !gardenPlants.some((plant) => plant.id === item.plantId) ||
      !Array.isArray(item.position) ||
      item.position.length !== 3 ||
      !item.position.every(Number.isFinite) ||
      typeof item.rotation !== "number" ||
      !Number.isFinite(item.rotation) ||
      item.rotation < 0 ||
      item.rotation >= Math.PI * 2
    )
      return null;
    if ((version >= 2 || "growth" in item) && !unit(item.growth)) return null;
    if ((version >= 2 || "moisture" in item) && !unit(item.moisture))
      return null;
    const [x, y, z] = item.position as [number, number, number];
    if (Math.abs(y - getGroundHeight(x, z)) > 1e-6) return null;
    ids.add(item.id);
    placements.push({
      id: item.id,
      plantId: item.plantId,
      position: [x, y, z],
      rotation: item.rotation,
      growth: version === 1 ? 1 : (item.growth as number),
      moisture: version === 1 ? 0 : (item.moisture as number),
    });
  }
  if (
    placements.some(
      (item) =>
        !validatePlacement(
          item.plantId,
          item.position[0],
          item.position[2],
          placements,
          item.id,
          false, // Existing layouts predate prop clearance; keep them readable.
        ).valid,
    )
  )
    return null;
  const location =
    version === 4
      ? (value.weatherLocation as WeatherLocation)
      : ST_LOUIS_LOCATION;
  const { id, name, region, country, latitude, longitude } = location;
  return {
    placements,
    timeOfDay: value.timeOfDay,
    weather: version >= 3 ? (value.weather as "clear" | "rain") : "clear",
    atmosphereMode:
      version === 4 ? (value.atmosphereMode as "manual" | "live") : "manual",
    weatherLocation: { id, name, region, country, latitude, longitude },
    selectedPlantId:
      typeof value.selectedPlantId === "string" ? value.selectedPlantId : null,
  };
}

function readEnvelope(raw: string): SavedGarden | null {
  try {
    const envelope: unknown = JSON.parse(raw);
    return record(envelope) &&
      (envelope.version === 1 ||
        envelope.version === 2 ||
        envelope.version === 3 ||
        envelope.version === GARDEN_STORAGE_VERSION)
      ? validateSavedGarden(envelope.state, envelope.version)
      : null;
  } catch {
    return null;
  }
}
const serialize = (state: SavedGarden) =>
  JSON.stringify({ state, version: GARDEN_STORAGE_VERSION });

/** Guards middleware IO: invalid originals survive every automatic state update. */
export function createGardenPersistence(storage: GardenStorage | null = null) {
  let notice: PersistenceNotice = {
    persistenceStatus: "ready",
    persistenceMessage: storage ? "Your garden will save on this device." : "",
    lastSavedAt: null,
  };
  let blocked: "recovery" | "unavailable" | null = null;
  let lastSerialized: string | null = null;
  let notify: ((notice: PersistenceNotice) => void) | undefined;
  const report = (
    status: PersistenceStatus,
    message: string,
    timestamp = notice.lastSavedAt,
  ) => {
    notice = {
      persistenceStatus: status,
      persistenceMessage: message,
      lastSavedAt: timestamp,
    };
    notify?.(notice);
  };
  const recovery = () => {
    blocked = "recovery";
    report(
      "recovery",
      "The saved garden could not be read. It has been kept unchanged. Replace the unreadable save only if you want to save this garden instead.",
      null,
    );
  };
  const unavailable = () => {
    blocked = "unavailable";
    report(
      "unavailable",
      "This garden could not be saved on this device. Your changes are still available here; retry saving before you leave.",
    );
  };
  const write = (state: SavedGarden, force = false): boolean => {
    if (!storage) return false;
    if (blocked && !force) return false;
    const serialized = serialize(state);
    if (!force && serialized === lastSerialized) return true;
    try {
      storage.setItem(GARDEN_STORAGE_KEY, serialized);
      lastSerialized = serialized;
      blocked = null;
      report("saved", "Garden saved on this device.", Date.now());
      return true;
    } catch {
      unavailable();
      return false;
    }
  };
  const adapter: PersistStorage<SavedGarden> = {
    getItem: () => {
      if (!storage) return null;
      try {
        const raw = storage.getItem(GARDEN_STORAGE_KEY);
        if (raw === null) {
          blocked = null;
          lastSerialized = null;
          report("ready", "Your garden will save on this device.", null);
          return null;
        }
        const state = readEnvelope(raw);
        if (!state) {
          recovery();
          return null;
        }
        blocked = null;
        lastSerialized = serialize(state);
        report("saved", "Your saved garden has been restored.", null);
        return { state, version: GARDEN_STORAGE_VERSION };
      } catch {
        unavailable();
        return null;
      }
    },
    setItem: (_key, value) => {
      write(value.state);
    },
    // Only explicit retrySave may replace a recovery save. Middleware clearing
    // must not delete raw data that the app cannot interpret.
    removeItem: () => undefined,
  };
  return {
    adapter,
    get notice() {
      return notice;
    },
    connect(listener: (notice: PersistenceNotice) => void) {
      notify = listener;
    },
    prime(state: SavedGarden) {
      // The first visit starts clean without writing on camera/UI-only updates.
      if (lastSerialized === null && !blocked)
        lastSerialized = serialize(state);
    },
    retry(state: SavedGarden): boolean {
      if (!storage) {
        unavailable();
        return false;
      }
      // After a read error, inspect the original before allowing overwrite. A
      // newly discovered unreadable save requires the separately labelled action.
      if (blocked !== "recovery") {
        try {
          const raw = storage.getItem(GARDEN_STORAGE_KEY);
          if (raw !== null && !readEnvelope(raw)) {
            recovery();
            return false;
          }
        } catch {
          unavailable();
          return false;
        }
      }
      return write(state, true);
    },
  };
}

export function browserGardenStorage(): GardenStorage | null {
  if (typeof window === "undefined") return null;
  // Access inside each guarded operation: blocked storage must not break import,
  // and a later explicit retry can succeed if the browser makes storage available.
  return {
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
    removeItem: (key) => window.localStorage.removeItem(key),
  };
}
