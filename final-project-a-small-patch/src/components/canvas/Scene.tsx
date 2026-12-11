import StarrySky from "./StarrySky";
import { Component, useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { supportsWebGL2 } from "./webglSupport";
import { SceneLoading } from "../ui/SceneLoading";
import { cameraDefaults, gardenZones } from "../../data/gardenData";
import { useGardenStore } from "../../store/useGardenStore";
import GardenTerrain from "./GardenTerrain";
import Lighting from "./Lighting";
import CameraRig from "./CameraRig";
import PlantContactShadows from "./PlantContactShadows";
import PlantingDust from "./PlantingDust";
import WaterDroplets from "./WaterDroplets";
import WeatherParticles from "./WeatherParticles";
import SkyBackdrop from "./SkyBackdrop";
import SkyBirds from "./SkyBirds";
import WeatherClouds from "./WeatherClouds";
import GardenMotion from "./GardenMotion";
import GardenButterflies from "./GardenButterflies";
import IslandWaterfall from "./IslandWaterfall";
import PostcardCapture from "./PostcardCapture";
import type { CaptureRegistration } from "./PostcardCapture";
import type { CameraKeyboard } from "./CameraRig";
import { PlacedPlants, SelectableZone } from "./GardenInteractions";
import GreenhouseZone from "./zones/GreenhouseZone";
import FlowerbedsZone from "./zones/FlowerbedsZone";
import NurseryZone from "./zones/NurseryZone";
import WelcomeZone from "./zones/WelcomeZone";
import { SceneFallback } from "../ui/PreviewBoundary";

class SceneErrorBoundary extends Component<
  { children: ReactNode; onUnavailable?: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onUnavailable?.();
  }
  render() {
    return this.state.failed ? <SceneFallback /> : this.props.children;
  }
}

function GraphicsHealth({ onUnavailable }: { onUnavailable: () => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    useGardenStore.getState().setGraphicsAvailable(true);
    const element = gl.domElement;
    element.tabIndex = -1;
    const lost = (event: Event) => {
      event.preventDefault();
      onUnavailable();
    };
    element.addEventListener("webglcontextlost", lost);
    return () => element.removeEventListener("webglcontextlost", lost);
  }, [gl, onUnavailable]);
  return null;
}

function GardenWorld({ keyboard }: { keyboard: CameraKeyboard }) {
  const timeOfDay = useGardenStore((state) => state.timeOfDay);
  return (
    <>
      <Lighting timeOfDay={timeOfDay} />
      <GardenMotion>
        <GardenTerrain />
        <IslandWaterfall />
        {gardenZones.map((zone) => (
          <SelectableZone key={zone.id} zone={zone}>
            {zone.id === "greenhouse" ? (
              <GreenhouseZone />
            ) : zone.id === "flowerbeds" ? (
              <FlowerbedsZone />
            ) : zone.id === "nursery" ? (
              <NurseryZone />
            ) : (
              <WelcomeZone />
            )}
          </SelectableZone>
        ))}
        <PlantContactShadows />
        <PlacedPlants />
        <WaterDroplets />
        <PlantingDust />
        <WeatherParticles />
        <GardenButterflies />
        <SkyBirds />
      </GardenMotion>
      <StarrySky />
      <SkyBackdrop />
      <WeatherClouds />
      <CameraRig keyboard={keyboard} />
    </>
  );
}

export default function Scene({
  onUnavailable,
  onCaptureReady,
}: {
  onUnavailable?: () => void;
  onCaptureReady: CaptureRegistration;
}) {
  const [unavailable, setUnavailable] = useState(false);
  const [checked, setChecked] = useState(false);
  const postcard = useGardenStore((state) => state.isPostcardMode);
  const keyboard = useRef<((key: string) => boolean) | null>(null);
  const handleUnavailable = useCallback(() => {
    setUnavailable(true);
    onUnavailable?.();
  }, [onUnavailable]);
  useEffect(() => {
    if (!supportsWebGL2()) handleUnavailable();
    setChecked(true);
  }, [handleUnavailable]);
  if (!checked) return <SceneLoading />;
  if (unavailable) return <SceneFallback />;
  return (
    <SceneErrorBoundary onUnavailable={onUnavailable}>
      <div
        className="garden-scene"
        role="group"
        tabIndex={0}
        aria-label={
          postcard
            ? "Garden postcard preview. Arrow keys rotate, plus and minus zoom, Home resets the view, and Escape returns to gardening."
            : "Interactive garden island. Select a plant to inspect or water it with the active tool. Arrow keys rotate, plus and minus zoom, Home resets, and Escape cancels the active tool."
        }
        onKeyDown={(event) => {
          const target = event.target as HTMLElement;
          if (
            target.isContentEditable ||
            target.closest("input, textarea, select, button")
          )
            return;
          if (
            !event.altKey &&
            !event.ctrlKey &&
            !event.metaKey &&
            keyboard.current?.(event.key)
          )
            event.preventDefault();
        }}
      >
        <Canvas
          frameloop="demand"
          // Keep native resolution below 1× and cap high-DPR displays at 1.5×.
          dpr={[0, 1.5]}
          shadows
          camera={{
            position: cameraDefaults.position,
            fov: 28,
            near: 0.1,
            far: 70,
          }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
          aria-hidden="true"
        >
          <GraphicsHealth onUnavailable={handleUnavailable} />
          <GardenWorld keyboard={keyboard} />
          <PostcardCapture onReady={onCaptureReady} />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
