import { Component, useEffect } from "react";
import type { ReactNode } from "react";
import { useGardenStore } from "../../store/useGardenStore";
import { gardenZones } from "../../data/gardenData";
import { focusPlantLibrary } from "./gardenFocus";
import { WaterAllButton } from "./WaterAllButton";

export function SceneFallback() {
  const selectedId = useGardenStore((state) => state.selectedNodeId);
  const zone = gardenZones.find((item) => item.id === selectedId);
  useEffect(() => {
    useGardenStore.getState().setGraphicsAvailable(false);
  }, []);
  return (
    <div className="scene-fallback" role="status" tabIndex={-1}>
      <strong>The garden preview is unavailable.</strong>
      <p>
        Your browser could not open the 3D scene. You can still use the plant
        palette, Find an open spot, and position fields in the workbench. Try
        reloading in a browser with WebGL enabled to see your garden.
      </p>
      {zone && (
        <p className="fallback-zone">
          <strong>{zone.label}</strong> {zone.description}
        </p>
      )}
      <div className="fallback-actions">
        <button
          type="button"
          className="garden-button primary"
          onClick={() => focusPlantLibrary()}
        >
          Open workbench
        </button>
        <WaterAllButton />
      </div>
    </div>
  );
}

/** Keeps the page readable even if the lazy 3D bundle cannot be downloaded. */
export class PreviewBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <SceneFallback /> : this.props.children;
  }
}
