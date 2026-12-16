import { cameraDefaults } from "../../data/gardenData";
import type { CameraView, Vec3 } from "../../data/gardenData";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const distance = (a: Vec3, b: Vec3) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const halfSpan = (degrees: number) => Math.tan((degrees * Math.PI) / 360);
const degreesForSpan = (span: number) => (Math.atan(span) * 360) / Math.PI;
const referenceWidth = halfSpan(38) * 0.85;

/** Keep one horizontal field of view as the window narrows. Postcards keep
 * their original preset projections, independent of any garden controls. */
export function getCameraFov(aspect: number, postcard: boolean) {
  const ratio = Number.isFinite(aspect) ? Math.max(0.001, aspect) : 1.5;
  if (postcard && ratio >= 0.85) return ratio < 1.15 ? 34 : 28;
  return clamp(degreesForSpan(referenceWidth / ratio), 28, 100);
}

export interface GardenProjection {
  fov: number;
  offsetY: number;
}

/** Fit the opening silhouette without changing the saved camera target, zoom
 * limits or angle. The phone canvas can already sit entirely inside the HUD. */
export function getOverviewProjection(
  canvas: { width: number; height: number; top: number },
  viewportWidth: number,
  viewportHeight: number,
): GardenProjection {
  const h = Math.max(1, canvas.height);
  const insetBelow = Math.max(0, viewportHeight - canvas.top - h);
  const short = viewportHeight <= 540 && viewportWidth > viewportHeight;
  // On landscape phones the roof sits between the left/right button groups.
  const top = Math.max(6, (short ? 12 : 94) - canvas.top);
  const bottom = Math.max(0, (short ? 124 : 184) - insetBelow);

  // At the original 28° lens the crown reaches 44% of the canvas height above
  // the target and the rock tip reaches 37% below. Leave the waterfall free
  // to continue past this box. Limit the retreat on very short viewports.
  const crown = 0.44;
  const rock = 0.37;
  const available = Math.max(0.48 * h, h - top - bottom);
  const scale = Math.min(0.93, available / ((crown + rock) * h));
  const fov = Math.max(
    getCameraFov(canvas.width / h, false),
    degreesForSpan(halfSpan(28) / scale),
  );
  const span = (h * halfSpan(28)) / halfSpan(fov);
  const minCenter = top + crown * span;
  const maxCenter = h - bottom - rock * span;
  const center =
    minCenter > maxCenter
      ? (minCenter + maxCenter) / 2
      : clamp(h / 2, minCenter, maxCenter);
  return { fov, offsetY: h / 2 - center };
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
