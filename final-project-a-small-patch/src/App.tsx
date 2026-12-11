import { useGardenStatusExpiry } from "./hooks/useGardenStatusExpiry";
import { MagicModeButton } from "./components/ui/MagicModeButton";
import { SceneLoading } from "./components/ui/SceneLoading";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties } from "react";
import { MotionConfig } from "framer-motion";
import { GardenHeader, GardenResetButton } from "./components/ui/GardenHeader";
import { GardenLibrary } from "./components/ui/GardenLibrary";
import { GardenMore } from "./components/ui/GardenMore";
import { QuickWeather } from "./components/ui/QuickWeather";
import { WaterSoundToggle } from "./components/ui/WaterSoundToggle";
import { SceneRecoveryContext } from "./components/ui/SceneRecovery";
import { PreviewBoundary } from "./components/ui/PreviewBoundary";
import { PlantDrawer } from "./components/ui/PlantDrawer";
import { PlacementBar } from "./components/ui/PlacementBar";
import { ToolDock } from "./components/ui/ToolDock";
import { SaveStatus } from "./components/ui/SaveStatus";
import { useGardenStore } from "./store/useGardenStore";
import { focusGarden, focusPlantLibrary } from "./components/ui/gardenFocus";
import { GrowthClock } from "./components/GrowthClock";
import { EnvironmentHUD } from "./components/ui/EnvironmentHUD";
import { PlantAlmanac } from "./components/ui/PlantAlmanac";
import { PostcardControls } from "./components/ui/PostcardControls";
import type { CaptureGarden } from "./components/canvas/PostcardCapture";
import { useRealWeather } from "./hooks/useRealWeather";
import { getScenePalette } from "./components/canvas/scenePalettes";

const makeScene = () => lazy(() => import("./components/canvas/Scene"));

export default function App() {
  useGardenStatusExpiry();
  const [Scene, setScene] = useState(makeScene);
  const [sceneRevision, setSceneRevision] = useState(0);
  const recovering = useRef(false);
  const open = useGardenStore((state) => state.isDrawerOpen);
  const editingMode = useGardenStore((state) => state.editingMode);
  const plantedCount = useGardenStore((state) => state.placements.length);
  const [introCompact, setIntroCompact] = useState(plantedCount > 0);
  useEffect(() => {
    if (plantedCount > 0) setIntroCompact(true);
  }, [plantedCount]);
  const graphicsAvailable = useGardenStore((state) => state.graphicsAvailable);
  const statusMessage = useGardenStore((state) => state.statusMessage);
  const magic = useGardenStore((s) => s.magicMode);
  const timeOfDay = useGardenStore((state) => state.timeOfDay);
  const weather = useGardenStore((state) => state.weather);
  const atmosphereMode = useGardenStore((state) => state.atmosphereMode);
  const cloudCover = useGardenStore((state) => state.liveCloudCover);
  const weatherLocation = useGardenStore((state) => state.weatherLocation);
  const realWeather = useRealWeather();
  const postcard = useGardenStore((state) => state.isPostcardMode);
  const enterPostcard = useGardenStore((state) => state.enterPostcard);
  const [almanacOpen, setAlmanacOpen] = useState(false);
  const [captureReady, setCaptureReady] = useState(false);
  const capture = useRef<CaptureGarden | null>(null);
  const postcardTrigger = useRef<HTMLButtonElement>(null);
  const wasPostcard = useRef(false);
  const registerCapture = useCallback((handler: CaptureGarden | null) => {
    capture.current = handler;
    setCaptureReady(handler !== null);
  }, []);
  const graphicsUnavailable = useCallback(
    () => registerCapture(null),
    [registerCapture],
  );
  const retryScene = useCallback(() => {
    registerCapture(null);
    recovering.current = true;
    useGardenStore.getState().setGraphicsAvailable(null);
    setScene(makeScene);
    setSceneRevision((value) => value + 1);
  }, [registerCapture]);
  useEffect(() => {
    if (recovering.current && graphicsAvailable === true) {
      recovering.current = false;
      focusGarden();
    }
  }, [graphicsAvailable]);
  useEffect(() => {
    if (!postcard && wasPostcard.current)
      postcardTrigger.current?.focus({ preventScroll: true });
    wasPostcard.current = postcard;
  }, [postcard]);
  const editing = editingMode.type !== "browse";
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const state = useGardenStore.getState();
      if (state.isPostcardMode) {
        event.preventDefault();
        state.exitPostcard();
      } else if (state.editingMode.type !== "browse") {
        event.preventDefault();
        state.cancelEditing();
        focusGarden();
      } else if (state.isDrawerOpen) {
        event.preventDefault();
        state.closeDrawer();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`garden-app zen-garden immersive-garden text-ink${postcard ? " is-postcard" : ""}`}
        data-time={timeOfDay}
        data-magic={magic}
        data-weather={weather}
        data-intro-compact={introCompact}
        data-graphics={graphicsAvailable === false ? "unavailable" : "ready"}
        style={
          cloudCover === null
            ? undefined
            : ({
                "--atmosphere-sky": getScenePalette(
                  timeOfDay,
                  weather,
                  cloudCover,
                ).background,
              } as CSSProperties)
        }
      >
        <GrowthClock />
        <div className="garden-chrome" hidden={postcard}>
          <a
            className="skip-link"
            href="#garden-workbench"
            onClick={(event) => {
              event.preventDefault();
              focusPlantLibrary();
            }}
          >
            Skip to planting controls
          </a>
          <GardenHeader />
          <nav
            className="garden-extras"
            aria-label="Garden atmosphere and collection"
          >
            <span className="atmosphere-summary">
              {atmosphereMode === "live" ? (
                realWeather.report ? (
                  `${weatherLocation.name} · ${realWeather.report.condition} · ${Math.round(realWeather.report.temperatureC)}°C`
                ) : realWeather.status === "error" ? (
                  "Weather unavailable · Manual scene"
                ) : (
                  "Connecting to real weather…"
                )
              ) : (
                <>
                  {timeOfDay === "day"
                    ? "Daylight"
                    : timeOfDay === "dusk"
                      ? "Sunset"
                      : "Night"}{" "}
                  · {weather === "rain" ? "Gentle rain" : "Clear skies"}
                </>
              )}
            </span>
            <MagicModeButton />
            <WaterSoundToggle />
            <GardenMore>
              <QuickWeather />
              <EnvironmentHUD realWeather={realWeather} />
              <button
                type="button"
                className="extras-button"
                onClick={() => setAlmanacOpen(true)}
                aria-haspopup="dialog"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                </svg>
                Almanac
              </button>
              <button
                type="button"
                ref={postcardTrigger}
                className="extras-button postcard-trigger"
                onClick={() => {
                  setAlmanacOpen(false);
                  enterPostcard();
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 6h16v13H4V6Zm0 10 5-5 4 4 3-3 4 4M16 9h.01"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Postcard
              </button>
              <GardenResetButton />
            </GardenMore>
          </nav>
        </div>
        <PlantAlmanac
          open={almanacOpen && !postcard}
          onClose={() => setAlmanacOpen(false)}
        />

        <GardenLibrary />
        <main id="main-content">
          <section
            className={`garden-stage${open ? " has-drawer" : ""}${editing ? " is-editing" : ""}`}
            aria-labelledby="garden-title"
          >
            <div className="stage-chrome" hidden={postcard}>
              <div
                className="garden-intro"
                aria-hidden={open || editing}
                inert={open || editing}
              >
                <h1 id="garden-title" className="garden-title">
                  A little space to just be.
                </h1>
                <p className="garden-description text-slate">
                  Open the seed tray. Plant something. Take your time.
                </p>
              </div>

              <SaveStatus compact />
              <PlantDrawer />
              <PlacementBar />
              <ToolDock />
            </div>

            <div className="scene-viewport">
              <SceneRecoveryContext.Provider value={retryScene}>
                <PreviewBoundary key={sceneRevision}>
                  <Suspense fallback={<SceneLoading />}>
                    <Scene
                      onUnavailable={graphicsUnavailable}
                      onCaptureReady={registerCapture}
                    />
                  </Suspense>
                </PreviewBoundary>
              </SceneRecoveryContext.Provider>
            </div>

            {postcard && (
              <PostcardControls capture={capture} ready={captureReady} />
            )}
            <div className="stage-chrome" hidden={postcard}>
              <div
                className="scene-instructions pointer-events-none"
                id="scene-instructions"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M9 6H5v4m0-4 5 5m5 7h4v-4m0 4-5-5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <p>
                  {editingMode.type === "water"
                    ? "Click a plant to water · Escape to finish"
                    : editing
                      ? "Click to place · Escape to cancel"
                      : "Select a plant · Drag to explore · Scroll to zoom"}
                </p>
              </div>
              <p
                className="garden-status"
                role="status"
                aria-live="polite"
                aria-atomic="true"
              >
                {statusMessage}
              </p>
            </div>
          </section>
        </main>
      </div>
    </MotionConfig>
  );
}
