import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  browserGardenStorage,
  createGardenPersistence,
  GARDEN_STORAGE_KEY,
  GARDEN_STORAGE_VERSION,
  validateSavedGarden,
} from "./gardenPersistence";
import type {
  GardenStorage,
  PersistenceNotice,
  SavedGarden,
} from "./gardenPersistence";
import {
  gardenPlants,
  gardenZones,
  getNodeCameraView,
  getOverviewCameraView,
} from "../data/gardenData";
import type { CameraView, GardenPlacement, Vec3 } from "../data/gardenData";
import {
  ST_LOUIS_LOCATION,
  isWeatherLocation,
  locationKey,
} from "../data/weather";
import type { WeatherLocation } from "../data/weather";
import {
  WATER_COOLDOWN_MS,
  WATER_GROWTH_BOOST,
  growPlacement,
  restoreLayoutWithVitality,
} from "../data/plantGrowth";
import {
  HISTORY_LIMIT,
  MAX_GARDEN_PLANTS,
  clonePlacements,
  createInitialPlacements,
  findOpenPosition,
  getGroundHeight,
  validatePlacement,
} from "../data/gardenEditing";

export type TimeOfDay = "day" | "dusk" | "night";
export type Weather = "clear" | "rain";
export type AtmosphereMode = "manual" | "live";
export interface LiveAtmosphere {
  timeOfDay: TimeOfDay;
  weather: Weather;
  cloudCover: number;
}
export type ViewMode = "garden" | "list";
export type EditingMode =
  | { type: "browse" }
  | { type: "plant"; plantId: string }
  | { type: "move"; placementId: string }
  | { type: "water" };

export interface WateringEvent {
  sequence: number;
  /** The live placement instance ID, not a catalog ID. */
  plantId: string;
  position: Vec3;
}

export interface PlantingEvent extends WateringEvent {
  startedAt: number;
}

export interface GardenStore extends PersistenceNotice {
  magicMode: boolean;
  toggleMagicMode: () => void;
  plantingEvent: PlantingEvent | null;
  selectedPlantId: string | null;
  wateringEvent: WateringEvent | null;
  beginWatering: () => void;
  waterPlant: (id: string, nowMs?: number) => boolean;
  waterAll: () => boolean;
  exportGarden: () => SavedGarden;
  importGarden: (garden: unknown) => boolean;
  graphicsAvailable: boolean | null;
  setGraphicsAvailable: (available: boolean | null) => void;
  visitZone: (id: string) => void;
  advanceGrowth: (deltaSeconds: number) => void;
  retrySave: () => boolean;
  placements: GardenPlacement[];
  editingMode: EditingMode;
  statusMessage: string;
  statusRevision: number;
  announceStatus: (message: string) => void;
  past: GardenPlacement[][];
  future: GardenPlacement[][];
  canUndo: boolean;
  canRedo: boolean;
  selectedNodeId: string | null;
  cameraView: CameraView;
  timeOfDay: TimeOfDay;
  weather: Weather;
  manualTimeOfDay: TimeOfDay;
  manualWeather: Weather;
  atmosphereMode: AtmosphereMode;
  weatherLocation: WeatherLocation;
  liveCloudCover: number | null;
  isPostcardMode: boolean;
  viewMode: ViewMode;
  isDrawerOpen: boolean;
  overviewRevision: number;
  selectNode: (id: string) => void;
  closeDrawer: () => void;
  resetOverview: () => void;
  setTimeOfDay: (time: TimeOfDay) => void;
  setWeather: (weather: Weather) => void;
  setAtmosphereMode: (mode: AtmosphereMode) => void;
  setWeatherLocation: (location: WeatherLocation) => void;
  applyLiveAtmosphere: (key: string, atmosphere: LiveAtmosphere) => boolean;
  resetLiveAtmosphere: () => void;
  enterPostcard: () => void;
  exitPostcard: () => void;
  setViewMode: (mode: ViewMode) => void;
  beginPlanting: (plantId: string) => void;
  beginMoving: (id: string) => void;
  cancelEditing: () => void;
  placeAt: (x: number, z: number) => boolean;
  addToOpenSpot: (plantId: string) => boolean;
  movePlant: (id: string, x: number, z: number) => boolean;
  /** Apply a rotation delta, in radians. */
  rotatePlant: (id: string, radians: number) => boolean;
  removePlant: (id: string) => boolean;
  undo: () => void;
  redo: () => void;
}

/** Independent instances keep tests isolated; the app uses the singleton below. */
export function createGardenStore(storage: GardenStorage | null = null) {
  let nextId = 1;
  let wateringSequence = 0;
  let plantingSequence = 0;
  const lastWatered = new Map<string, number>();
  // Metadata stays attached to the existing, bounded history snapshots. Ordinary
  // layout edits retain live vitality; explicit care/import transactions opt in.
  type HistoryEffect =
    | { type: "water"; ids: string[] }
    | { type: "import"; settings: Omit<SavedGarden, "placements"> };
  const historyEffects = new WeakMap<GardenPlacement[], HistoryEffect>();
  const persistence = createGardenPersistence(storage);
  // Live conditions are transient; save the visitor's retained manual choices.
  const partialize = (state: GardenStore): SavedGarden => ({
    placements: state.placements,
    timeOfDay: state.manualTimeOfDay,
    weather: state.manualWeather,
    atmosphereMode: state.atmosphereMode,
    weatherLocation: state.weatherLocation,
    selectedPlantId: state.selectedPlantId,
  });
  const creator = persist<GardenStore, [], [], SavedGarden>(
    (set, get) => {
      const fail = (message: string) => {
        set((state) => ({ statusMessage: message, statusRevision: state.statusRevision + 1 }));
        return false;
      };
      const overviewState = () => ({
        selectedNodeId: null,
        isDrawerOpen: false,
        cameraView: getOverviewCameraView(),
        editingMode: { type: "browse" } as EditingMode,
        overviewRevision: get().overviewRevision + 1,
      });
      const resetOverview = () =>
        set({ ...overviewState(), statusMessage: "Garden overview restored." });
      const snapshot = (state: GardenStore, effect?: HistoryEffect) => {
        const placements = clonePlacements(state.placements);
        if (effect) historyEffects.set(placements, effect);
        return placements;
      };
      const savedSettings = (state: GardenStore) => {
        const { placements: _placements, ...settings } = partialize(state);
        return {
          ...settings,
          weatherLocation: { ...settings.weatherLocation },
        };
      };
      const travelHistory = (direction: "undo" | "redo") => {
        const state = get();
        if (state.isPostcardMode) return;
        const target =
          direction === "undo" ? state.past.at(-1) : state.future[0];
        if (!target) return;
        const effect = historyEffects.get(target);
        let placements =
          effect?.type === "import"
            ? clonePlacements(target)
            : restoreLayoutWithVitality(target, state.placements);
        if (effect?.type === "water") {
          const moisture = new Map(
            target.map((plant) => [plant.id, plant.moisture]),
          );
          placements = placements.map((plant) =>
            effect.ids.includes(plant.id)
              ? { ...plant, moisture: moisture.get(plant.id)! }
              : plant,
          );
        }
        const inverse = snapshot(
          state,
          effect?.type === "import"
            ? { type: "import", settings: savedSettings(state) }
            : effect,
        );
        const past =
          direction === "undo"
            ? state.past.slice(0, -1)
            : [...state.past, inverse].slice(-HISTORY_LIMIT);
        const future =
          direction === "redo"
            ? state.future.slice(1)
            : [inverse, ...state.future].slice(0, HISTORY_LIMIT);
        const cameraView = state.selectedNodeId
          ? getNodeCameraView(state.selectedNodeId, placements)
          : null;
        if (effect?.type === "import") lastWatered.clear();
        set({
          ...overviewState(),
          ...(effect?.type === "import"
            ? {
                ...effect.settings,
                manualTimeOfDay: effect.settings.timeOfDay,
                manualWeather: effect.settings.weather,
                liveCloudCover: null,
              }
            : {}),
          ...(state.isDrawerOpen && cameraView
            ? {
                selectedNodeId: state.selectedNodeId,
                cameraView,
                isDrawerOpen: true,
                overviewRevision: state.overviewRevision,
              }
            : {}),
          placements,
          past,
          future,
          wateringEvent: null,
          plantingEvent: null,
          canUndo: past.length > 0,
          canRedo: future.length > 0,
          statusMessage:
            direction === "undo"
              ? "Undid the last change."
              : "Redid the last change.",
        });
      };
      const finishSelection = (id: string, message: string) => {
        const cameraView = getNodeCameraView(id, get().placements);
        if (!cameraView) return false;
        set({
          selectedNodeId: id,
          cameraView,
          isDrawerOpen: true,
          editingMode: { type: "browse" },
          statusMessage: message,
        });
        return true;
      };
      const commit = (
        placements: GardenPlacement[],
        selectedId: string | null,
        message: string,
        continuousPlantId?: string,
        planted?: GardenPlacement,
      ) => {
        const state = get();
        const cameraView = selectedId
          ? getNodeCameraView(selectedId, placements)
          : null;
        set({
          placements,
          plantingEvent: planted
            ? {
                sequence: ++plantingSequence,
                plantId: planted.id,
                position: [...planted.position],
                startedAt: performance.now(),
              }
            : null,
          past: [...state.past, clonePlacements(state.placements)].slice(
            -HISTORY_LIMIT,
          ),
          future: [],
          canUndo: true,
          canRedo: false,
          editingMode: continuousPlantId
            ? { type: "plant", plantId: continuousPlantId }
            : { type: "browse" },
          statusMessage: message,
          selectedNodeId: cameraView ? selectedId : null,
          cameraView: continuousPlantId
            ? state.cameraView
            : (cameraView ?? getOverviewCameraView()),
          isDrawerOpen: Boolean(cameraView),
          overviewRevision:
            state.overviewRevision + (cameraView || continuousPlantId ? 0 : 1),
        });
      };
      const add = (
        plantId: string,
        x: number,
        z: number,
        continuous = false,
      ) => {
        const state = get();
        const validation = validatePlacement(plantId, x, z, state.placements);
        if (!validation.valid) return fail(validation.reason!);
        const plant = gardenPlants.find((item) => item.id === plantId)!;
        let id: string;
        do {
          id = `${plantId}-${nextId++}`;
        } while (state.placements.some((item) => item.id === id));
        const placement: GardenPlacement = {
          id,
          plantId,
          position: [x, getGroundHeight(x, z), z],
          rotation: 0,
          growth: 0,
          moisture: 0,
        };
        commit(
          [...state.placements, placement],
          continuous ? null : id,
          continuous
            ? `${plant.label} planted. Choose another open spot or cancel.`
            : `${plant.label} planted.`,
          continuous ? plantId : undefined,
          placement,
        );
        return true;
      };

      return {
        ...persistence.notice,
        magicMode: false,
        toggleMagicMode: () => set({ magicMode: !get().magicMode }),
        selectedPlantId: null,
        wateringEvent: null,
        plantingEvent: null,
        graphicsAvailable: null,
        setGraphicsAvailable: (available) =>
          set({
            graphicsAvailable: available,
            ...(available === false && { isPostcardMode: false }),
          }),
        visitZone: (id) => {
          const zone = gardenZones.find((item) => item.id === id);
          if (!zone || get().isPostcardMode) return;
          finishSelection(id, `${zone.label}. ${zone.description}`);
          if (get().graphicsAvailable === false) set({ isDrawerOpen: false });
        },
        exportGarden: () => {
          const state = partialize(get());
          return {
            ...state,
            placements: clonePlacements(state.placements),
            weatherLocation: { ...state.weatherLocation },
          };
        },
        importGarden: (value) => {
          const state = get();
          if (state.isPostcardMode) return false;
          const saved = validateSavedGarden(value);
          if (!saved) return false;
          const previous = snapshot(state, {
            type: "import",
            settings: savedSettings(state),
          });
          lastWatered.clear();
          set({
            ...overviewState(),
            ...saved,
            manualTimeOfDay: saved.timeOfDay,
            manualWeather: saved.weather,
            liveCloudCover: null,
            wateringEvent: null,
            plantingEvent: null,
            past: [...state.past, previous].slice(-HISTORY_LIMIT),
            future: [],
            canUndo: true,
            canRedo: false,
            statusMessage:
              "Garden imported. Undo restores your previous garden.",
          });
          return true;
        },
        retrySave: () => persistence.retry(partialize(get())),
        placements: createInitialPlacements(),
        editingMode: { type: "browse" },
        statusMessage: "",
        statusRevision: 0,
        announceStatus: (message) => { fail(message); },
        past: [],
        future: [],
        canUndo: false,
        canRedo: false,
        selectedNodeId: null,
        cameraView: getOverviewCameraView(),
        timeOfDay: "day",
        weather: "clear",
        manualTimeOfDay: "day",
        manualWeather: "clear",
        atmosphereMode: "manual",
        weatherLocation: { ...ST_LOUIS_LOCATION },
        liveCloudCover: null,
        isPostcardMode: false,
        viewMode: "garden",
        isDrawerOpen: false,
        overviewRevision: 0,
        selectNode: (id) => {
          if (get().isPostcardMode) return;
          finishSelection(id, "");
        },
        closeDrawer: resetOverview,
        resetOverview,
        setTimeOfDay: (time) => {
          const state = get();
          if (
            (time !== "day" && time !== "dusk" && time !== "night") ||
            (state.atmosphereMode === "manual" &&
              time === state.manualTimeOfDay)
          )
            return;
          set({
            atmosphereMode: "manual",
            manualTimeOfDay: time,
            timeOfDay: time,
            weather: state.manualWeather,
            liveCloudCover: null,
          });
        },
        setWeather: (weather) => {
          const state = get();
          if (
            (weather !== "clear" && weather !== "rain") ||
            (state.atmosphereMode === "manual" &&
              weather === state.manualWeather)
          )
            return;
          set({
            atmosphereMode: "manual",
            manualWeather: weather,
            weather,
            timeOfDay: state.manualTimeOfDay,
            liveCloudCover: null,
          });
        },
        setAtmosphereMode: (mode) => {
          const state = get();
          if (
            (mode !== "manual" && mode !== "live") ||
            mode === state.atmosphereMode
          )
            return;
          set({
            atmosphereMode: mode,
            timeOfDay:
              mode === "manual" ? state.timeOfDay : state.manualTimeOfDay,
            weather: mode === "manual" ? state.weather : state.manualWeather,
            ...(mode === "manual"
              ? {
                  manualTimeOfDay: state.timeOfDay,
                  manualWeather: state.weather,
                }
              : {}),
            liveCloudCover: null,
          });
        },
        setWeatherLocation: (location) => {
          if (!isWeatherLocation(location)) return;
          const state = get();
          if (
            state.atmosphereMode === "live" &&
            locationKey(location) === locationKey(state.weatherLocation)
          )
            return;
          const { id, name, region, country, latitude, longitude } = location;
          set({
            weatherLocation: { id, name, region, country, latitude, longitude },
            atmosphereMode: "live",
            timeOfDay: state.manualTimeOfDay,
            weather: state.manualWeather,
            liveCloudCover: null,
          });
        },
        applyLiveAtmosphere: (key, atmosphere) => {
          const state = get();
          if (
            state.atmosphereMode !== "live" ||
            key !== locationKey(state.weatherLocation) ||
            !atmosphere ||
            !["day", "dusk", "night"].includes(atmosphere.timeOfDay) ||
            !["clear", "rain"].includes(atmosphere.weather) ||
            !Number.isFinite(atmosphere.cloudCover) ||
            atmosphere.cloudCover < 0 ||
            atmosphere.cloudCover > 100
          )
            return false;
          if (
            state.timeOfDay !== atmosphere.timeOfDay ||
            state.weather !== atmosphere.weather ||
            state.liveCloudCover !== atmosphere.cloudCover
          )
            set({
              timeOfDay: atmosphere.timeOfDay,
              weather: atmosphere.weather,
              liveCloudCover: atmosphere.cloudCover,
            });
          return true;
        },
        resetLiveAtmosphere: () => {
          const state = get();
          if (
            state.timeOfDay === state.manualTimeOfDay &&
            state.weather === state.manualWeather &&
            state.liveCloudCover === null
          )
            return;
          set({
            timeOfDay: state.manualTimeOfDay,
            weather: state.manualWeather,
            liveCloudCover: null,
          });
        },
        enterPostcard: () => {
          if (get().isPostcardMode || get().graphicsAvailable === false) return;
          set({ ...overviewState(), isPostcardMode: true, statusMessage: "" });
        },
        exitPostcard: () => {
          if (get().isPostcardMode) set({ isPostcardMode: false });
        },
        setViewMode: (mode) => {
          if ((mode !== "garden" && mode !== "list") || mode === get().viewMode)
            return;
          set({ ...overviewState(), viewMode: mode, statusMessage: "" });
        },
        beginPlanting: (plantId) => {
          if (get().isPostcardMode) return;
          const plant = gardenPlants.find((item) => item.id === plantId);
          if (!plant) {
            fail("Choose a plant from the nursery first.");
            return;
          }
          if (get().placements.length >= MAX_GARDEN_PLANTS) {
            fail(
              "Your garden has room for 24 plants. Remove one to make space.",
            );
            return;
          }
          set({
            ...overviewState(),
            selectedPlantId: plantId,
            editingMode: { type: "plant", plantId },
            statusMessage: `Choose a spot for ${plant.label.toLowerCase()}.`,
          });
        },
        beginMoving: (id) => {
          if (get().isPostcardMode) return;
          const placement = get().placements.find((item) => item.id === id);
          if (!placement) {
            fail("That plant is no longer in the garden.");
            return;
          }
          set({
            ...overviewState(),
            editingMode: { type: "move", placementId: id },
            statusMessage:
              "Choose a new spot. Your plant stays in place until you confirm.",
          });
        },
        beginWatering: () => {
          if (get().isPostcardMode) return;
          set({
            ...overviewState(),
            editingMode: { type: "water" },
            statusMessage: "Choose a plant to water.",
          });
        },
        waterPlant: (id, nowMs = performance.now()) => {
          const state = get();
          if (state.isPostcardMode) return false;
          const placement = state.placements.find((item) => item.id === id);
          if (!placement) return fail("That plant is no longer in the garden.");
          if (!Number.isFinite(nowMs) || nowMs < 0)
            return fail("Try watering this plant again.");
          const previous = lastWatered.get(id);
          if (previous !== undefined && nowMs - previous < WATER_COOLDOWN_MS)
            return fail("Give this plant a moment before watering again.");
          lastWatered.set(id, nowMs);
          const label =
            gardenPlants.find((plant) => plant.id === placement.plantId)
              ?.label ?? "Plant";
          set({
            placements: state.placements.map((item) =>
              item.id === id
                ? {
                    ...item,
                    growth: Math.min(1, item.growth + WATER_GROWTH_BOOST),
                    moisture: 1,
                  }
                : item,
            ),
            wateringEvent: {
              sequence: ++wateringSequence,
              plantId: id,
              position: [...placement.position],
            },
            statusMessage: `${label} watered.`,
          });
          return true;
        },
        waterAll: () => {
          const state = get();
          if (state.isPostcardMode) return false;
          const thirsty = state.placements.filter(
            (plant) => plant.moisture < 1,
          );
          if (!thirsty.length) return false;
          const previous = snapshot(state, {
            type: "water",
            ids: thirsty.map((plant) => plant.id),
          });
          set({
            placements: state.placements.map((plant) =>
              plant.moisture < 1 ? { ...plant, moisture: 1 } : plant,
            ),
            past: [...state.past, previous].slice(-HISTORY_LIMIT),
            future: [],
            canUndo: true,
            canRedo: false,
            wateringEvent: {
              sequence: ++wateringSequence,
              plantId: thirsty[0].id,
              position: [...thirsty[0].position],
            },
            statusMessage: `${thirsty.length} ${thirsty.length === 1 ? "plant" : "plants"} watered. Undo can restore the previous moisture.`,
          });
          return true;
        },
        advanceGrowth: (deltaSeconds) => {
          if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return;
          const { placements, weather } = get();
          const next = placements.map((placement) =>
            growPlacement(placement, deltaSeconds, weather === "rain"),
          );
          if (next.some((placement, index) => placement !== placements[index]))
            set({ placements: next });
        },
        cancelEditing: () => {
          if (get().editingMode.type === "browse") return;
          set({
            ...overviewState(),
            statusMessage:
              get().editingMode.type === "water"
                ? "Watering finished."
                : "Planting change cancelled.",
          });
        },
        placeAt: (x, z) => {
          if (get().isPostcardMode) return false;
          const mode = get().editingMode;
          if (mode.type === "plant") return add(mode.plantId, x, z, true);
          if (mode.type === "move")
            return get().movePlant(mode.placementId, x, z);
          if (mode.type === "water") return false;
          return fail("Choose a plant or start a move before choosing a spot.");
        },
        addToOpenSpot: (plantId) => {
          if (get().isPostcardMode) return false;
          if (!gardenPlants.some((plant) => plant.id === plantId))
            return fail("Choose a plant from the nursery first.");
          if (get().placements.length >= MAX_GARDEN_PLANTS)
            return fail(
              "Your garden has room for 24 plants. Remove one to make space.",
            );
          const position = findOpenPosition(plantId, get().placements);
          if (!position)
            return fail(
              "No clear spot fits this plant. Move or remove a plant to make space.",
            );
          return add(plantId, position[0], position[2]);
        },
        movePlant: (id, x, z) => {
          const state = get();
          if (state.isPostcardMode) return false;
          const placement = state.placements.find((item) => item.id === id);
          if (!placement) return fail("That plant is no longer in the garden.");
          const validation = validatePlacement(
            placement.plantId,
            x,
            z,
            state.placements,
            id,
          );
          if (!validation.valid) return fail(validation.reason!);
          if (placement.position[0] === x && placement.position[2] === z)
            return finishSelection(id, "Plant kept in its current spot.");
          const next = state.placements.map((item) =>
            item.id === id
              ? {
                  ...item,
                  position: [x, getGroundHeight(x, z), z] as [
                    number,
                    number,
                    number,
                  ],
                }
              : item,
          );
          commit(next, id, "Plant moved.");
          return true;
        },
        rotatePlant: (id, radians) => {
          const state = get();
          if (state.isPostcardMode) return false;
          const placement = state.placements.find((item) => item.id === id);
          if (!placement) return fail("That plant is no longer in the garden.");
          if (!Number.isFinite(radians))
            return fail("Choose a valid rotation.");
          const tau = Math.PI * 2;
          const rotation =
            (((placement.rotation + (radians % tau)) % tau) + tau) % tau;
          if (Math.abs(rotation - placement.rotation) < 1e-10) return true;
          commit(
            state.placements.map((item) =>
              item.id === id ? { ...item, rotation } : item,
            ),
            id,
            "Plant rotated.",
          );
          return true;
        },
        removePlant: (id) => {
          const state = get();
          if (state.isPostcardMode) return false;
          if (!state.placements.some((item) => item.id === id))
            return fail("That plant is no longer in the garden.");
          commit(
            state.placements.filter((item) => item.id !== id),
            state.selectedNodeId === id ? null : state.selectedNodeId,
            "Plant removed. You can undo this change.",
          );
          return true;
        },
        undo: () => travelHistory("undo"),
        redo: () => travelHistory("redo"),
      };
    },
    {
      name: GARDEN_STORAGE_KEY,
      version: GARDEN_STORAGE_VERSION,
      storage: persistence.adapter,
      partialize,
      merge: (saved, current) => {
        const restored = validateSavedGarden(saved);
        return {
          ...current,
          ...(restored
            ? {
                ...restored,
                manualTimeOfDay: restored.timeOfDay,
                manualWeather: restored.weather,
                liveCloudCover: null,
              }
            : {}),
          ...persistence.notice,
        };
      },
    },
  );
  // Connect persistence notices to the original Zustand setter, outside the
  // middleware wrapper, so status changes never trigger recursive save attempts.
  const withNotices: typeof creator = (set, get, api) => {
    const state = creator(set, get, api);
    persistence.connect((notice) => set(notice));
    return state;
  };
  const store = create<GardenStore>()(withNotices);
  persistence.prime(partialize(store.getState()));
  return store;
}

export const useGardenStore = createGardenStore(browserGardenStorage());
