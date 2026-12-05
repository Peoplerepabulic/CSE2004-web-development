import { Component } from "react";
import type { ReactNode } from "react";

export function SceneFallback() {
  return (
    <div className="scene-fallback" role="status" tabIndex={-1}>
      <strong>The garden preview is unavailable.</strong>
      <p>
        Your browser could not open the 3D scene. You can still use the plant
        palette, Find an open spot, and position fields below. Try reloading in
        a browser with WebGL enabled to see your garden.
      </p>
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
