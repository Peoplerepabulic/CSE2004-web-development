import { cameraDefaults } from "../../data/gardenData";
import type { CameraView, Vec3 } from "../../data/gardenData";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const distance = (a: Vec3, b: Vec3) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Portrait postcards retain the overview's horizontal span without moving it. */
export function getCameraFov(aspect: number, postcard: boolean) {
  const ratio = Number.isFinite(aspect) ? Math.max(0.001, aspect) : 1.5;
  if (postcard && ratio < 0.85) {
    const referenceHalfAngle = (38 * Math.PI) / 360;
    return Math.min(
      100,
      (Math.atan((Math.tan(referenceHalfAngle) * 0.85) / ratio) * 360) /
        Math.PI,
    );
  }
  return ratio < 0.85 ? 38 : ratio < 1.15 ? 34 : 28;
}

/** Camera and controls share bounds, including intermediate animation frames. */
export function boundCameraView(view: CameraView): CameraView {
  const target: Vec3 = view.target.every(Number.isFinite)
    ? [...view.target]
    : [...cameraDefaults.target];
  const source = view.position.every(Number.isFinite)
    ? view.position
    : cameraDefaults.position;
  const dx = source[0] - target[0];
  const dy = source[1] - target[1];
  const dz = source[2] - target[2];
  const radius = clamp(
    Math.hypot(dx, dy, dz),
    cameraDefaults.minDistance,
    cameraDefaults.maxDistance,
  );
  const theta = Math.atan2(dx, dz);
  const phi = clamp(
    Math.atan2(Math.hypot(dx, dz), dy),
    cameraDefaults.minPolarAngle,
    cameraDefaults.maxPolarAngle,
  );
  return {
    target,
    position: [
      target[0] + radius * Math.sin(phi) * Math.sin(theta),
      target[1] + radius * Math.cos(phi),
      target[2] + radius * Math.sin(phi) * Math.cos(theta),
    ],
  };
}

export function stepCameraTransition(
  current: CameraView,
  destination: CameraView,
  delta: number,
  reducedMotion = false,
): { view: CameraView; settled: boolean } {
  const goal = boundCameraView(destination);
  if (reducedMotion) return { view: goal, settled: true };
  const elapsed = Number.isFinite(delta) ? clamp(delta, 0, 0.1) : 0;
  const blend = 1 - Math.exp(-6 * elapsed);
  const mix = (a: Vec3, b: Vec3): Vec3 =>
    a.map((value, i) => value + (b[i] - value) * blend) as Vec3;
  const origin = boundCameraView(current);
  const view = boundCameraView({
    position: mix(origin.position, goal.position),
    target: mix(origin.target, goal.target),
  });
  const settled =
    distance(view.position, goal.position) < 0.008 &&
    distance(view.target, goal.target) < 0.008;
  return { view: settled ? goal : view, settled };
}
