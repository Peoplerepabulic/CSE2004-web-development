import type { CameraView, Vec3 } from "../../data/gardenTypes";
import { boundCameraView } from "./cameraTransition";

export const CAMERA_IDLE_MS = 120_000;
export const IDLE_RETURN_SECONDS = 2.4;
export function canReturnCamera(state: {
  editingMode: { type: string };
  selectedNodeId: string | null;
  isDrawerOpen: boolean;
  isPostcardMode: boolean;
}) {
  return (
    state.editingMode.type === "browse" &&
    !state.selectedNodeId &&
    !state.isDrawerOpen &&
    !state.isPostcardMode
  );
}
/** Fixed-duration smoothstep: unlike exponential damping, cannot finish early. */
export function idleCameraView(
  from: CameraView,
  to: CameraView,
  elapsed: number,
): CameraView {
  const t = Math.min(1, Math.max(0, elapsed / IDLE_RETURN_SECONDS));
  const ease = t * t * (3 - 2 * t);
  const mix = (a: Vec3, b: Vec3) =>
    a.map((v, i) => v + (b[i] - v) * ease) as Vec3;
  return boundCameraView({
    position: mix(from.position, to.position),
    target: mix(from.target, to.target),
  });
}
