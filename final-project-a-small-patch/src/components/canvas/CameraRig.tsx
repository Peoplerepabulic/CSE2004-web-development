import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import type { MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import {
  CAMERA_IDLE_MS,
  IDLE_RETURN_SECONDS,
  canReturnCamera,
  idleCameraView,
} from "./cameraIdle";
import { cameraDefaults, getOverviewCameraView } from "../../data/gardenData";
import type { CameraView, Vec3 } from "../../data/gardenData";
import { useGardenStore } from "../../store/useGardenStore";
import {
  boundCameraView,
  getCameraFov,
  getOverviewProjection,
  stepCameraTransition,
  type GardenProjection,
} from "./cameraTransition";

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(callback: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

export type CameraKeyboard = MutableRefObject<
  ((key: string) => boolean) | null
>;

export default function CameraRig({ keyboard }: { keyboard: CameraKeyboard }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const animation = useRef<CameraView | null>(null);
  const idleAnimation = useRef<{ from: CameraView; elapsed: number } | null>(
    null,
  );
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const destination = useGardenStore((state) => state.cameraView);
  const revision = useGardenStore((state) => state.overviewRevision);
  const postcard = useGardenStore((state) => state.isPostcardMode);
  const inspecting = useGardenStore((state) => state.selectedNodeId !== null);
  const projection = useRef<GardenProjection | null>(null);
  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(motionQuery).matches,
    () => true,
  );

  const cancelTransition = useCallback(() => {
    animation.current = null;
    idleAnimation.current = null;
    if (controls.current) {
      controls.current.enabled = true;
      controls.current.enableDamping = !reduced;
    }
  }, [reduced]);
  const cancelRef = useRef(cancelTransition);
  cancelRef.current = cancelTransition;

  const applyProjection = useCallback(
    (fov: number, offsetY: number) => {
      if (!(camera instanceof PerspectiveCamera)) return;
      const { width, height } = size;
      camera.fov = fov;
      if (offsetY === 0) camera.clearViewOffset();
      else camera.setViewOffset(width, height, 0, offsetY, width, height);
    },
    [camera, size],
  );

  useLayoutEffect(() => {
    if (!size.width || !size.height) return;
    const frame =
      postcard || inspecting
        ? { fov: getCameraFov(size.width / size.height, postcard), offsetY: 0 }
        : getOverviewProjection(size, window.innerWidth, window.innerHeight);
    // The postcard capture clones this camera. Clear any HUD offset before
    // capture becomes available, including when switching mid-transition.
    if (!projection.current || reduced || postcard)
      applyProjection(frame.fov, frame.offsetY);
    projection.current = frame;
    invalidate();
  }, [size, postcard, inspecting, reduced, applyProjection, invalidate]);

  useFrame((_, delta) => {
    const frame = projection.current;
    if (!frame || !(camera instanceof PerspectiveCamera)) return;
    const y = camera.view?.enabled ? camera.view.offsetY : 0;
    if (camera.fov === frame.fov && y === frame.offsetY) return;
    if (
      Math.abs(y - frame.offsetY) < 0.1 &&
      Math.abs(camera.fov - frame.fov) < 0.01
    ) {
      applyProjection(frame.fov, frame.offsetY);
      return;
    }
    const dt = Math.min(delta, 0.1);
    applyProjection(
      MathUtils.damp(camera.fov, frame.fov, 10, dt),
      MathUtils.damp(y, frame.offsetY, 10, dt),
    );
    invalidate();
  });

  useLayoutEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    // Stop residual damping before the rig becomes the sole camera writer.
    orbit.enableDamping = false;
    orbit.update();
    idleAnimation.current = null;
    const goal = boundCameraView(destination);
    if (reduced) {
      animation.current = null;
      camera.position.set(...goal.position);
      orbit.target.set(...goal.target);
      orbit.update();
      orbit.enabled = true;
    } else {
      animation.current = goal;
      orbit.enabled = false;
    }
    invalidate();
  }, [camera, destination, revision, reduced, invalidate]);

  useFrame((_, delta) => {
    const orbit = controls.current;
    const goal = animation.current;
    if (!orbit || !goal) return;
    const current: CameraView = {
      position: camera.position.toArray() as Vec3,
      target: orbit.target.toArray() as Vec3,
    };
    const idle = idleAnimation.current;
    if (document.hidden) return;
    if (idle) idle.elapsed += Math.min(0.05, Math.max(0, delta));
    const next = idle
      ? {
          view: idleCameraView(idle.from, goal, idle.elapsed),
          settled: idle.elapsed >= IDLE_RETURN_SECONDS,
        }
      : stepCameraTransition(current, goal, delta, reduced);
    camera.position.set(...next.view.position);
    orbit.target.set(...next.view.target);
    orbit.update();
    if (next.settled) cancelTransition();
    else invalidate();
  });

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const restart = () => {
      clearTimeout(timeout);
      if (idleAnimation.current) cancelRef.current();
      if (
        reduced ||
        document.hidden ||
        !canReturnCamera(useGardenStore.getState())
      )
        return;
      timeout = setTimeout(() => {
        const orbit = controls.current;
        if (
          !orbit ||
          document.hidden ||
          !canReturnCamera(useGardenStore.getState())
        )
          return;
        idleAnimation.current = {
          from: {
            position: camera.position.toArray() as Vec3,
            target: orbit.target.toArray() as Vec3,
          },
          elapsed: 0,
        };
        animation.current = boundCameraView(getOverviewCameraView());
        orbit.enableDamping = false;
        orbit.enabled = false;
        invalidate();
      }, CAMERA_IDLE_MS);
    };
    const events = ["pointerdown", "pointermove", "wheel", "keydown"] as const;
    events.forEach((event) =>
      window.addEventListener(event, restart, { passive: true }),
    );
    document.addEventListener("visibilitychange", restart);
    const unsubscribe = useGardenStore.subscribe((state, previous) => {
      // Growth ticks and live-weather refreshes must never retarget the camera.
      if (
        state.selectedNodeId !== previous.selectedNodeId ||
        state.editingMode !== previous.editingMode ||
        state.isDrawerOpen !== previous.isDrawerOpen ||
        state.isPostcardMode !== previous.isPostcardMode
      )
        restart();
    });
    restart();
    return () => {
      clearTimeout(timeout);
      unsubscribe();
      events.forEach((event) => window.removeEventListener(event, restart));
      document.removeEventListener("visibilitychange", restart);
    };
  }, [camera, invalidate, reduced]);

  useEffect(() => {
    const element = gl.domElement;
    // Capture phase restores OrbitControls before its own pointer/wheel listener.
    const interrupt = () => {
      if (animation.current) cancelRef.current();
    };
    element.addEventListener("pointerdown", interrupt, true);
    element.addEventListener("wheel", interrupt, {
      capture: true,
      passive: true,
    });
    return () => {
      element.removeEventListener("pointerdown", interrupt, true);
      element.removeEventListener("wheel", interrupt, true);
      animation.current = null;
    };
  }, [gl]);

  useEffect(() => {
    keyboard.current = (key) => {
      const orbit = controls.current;
      if (!orbit) return false;
      if (
        key === "Escape" &&
        useGardenStore.getState().editingMode.type !== "browse"
      ) {
        useGardenStore.getState().cancelEditing();
        return true;
      }
      if (
        ![
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "+",
          "=",
          "-",
          "_",
          "Home",
        ].includes(key)
      )
        return false;
      if (key === "Home") {
        useGardenStore.getState().resetOverview();
        return true;
      }
      cancelTransition();
      orbit.enableDamping = false;
      orbit.update();
      if (key === "ArrowLeft" || key === "ArrowRight") {
        orbit.setAzimuthalAngle(
          orbit.getAzimuthalAngle() + (key === "ArrowLeft" ? 0.14 : -0.14),
        );
      } else if (key === "ArrowUp" || key === "ArrowDown") {
        orbit.setPolarAngle(
          MathUtils.clamp(
            orbit.getPolarAngle() + (key === "ArrowUp" ? -0.1 : 0.1),
            cameraDefaults.minPolarAngle,
            cameraDefaults.maxPolarAngle,
          ),
        );
      } else {
        const offset = new Vector3().subVectors(camera.position, orbit.target);
        const radius = MathUtils.clamp(
          offset.length() * (key === "+" || key === "=" ? 0.9 : 1.1),
          cameraDefaults.minDistance,
          cameraDefaults.maxDistance,
        );
        camera.position.copy(orbit.target).add(offset.setLength(radius));
      }
      orbit.update();
      orbit.enableDamping = !reduced;
      invalidate();
      return true;
    };
    return () => {
      keyboard.current = null;
    };
  }, [camera, invalidate, keyboard, cancelTransition, reduced]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      minDistance={cameraDefaults.minDistance}
      maxDistance={cameraDefaults.maxDistance}
      minPolarAngle={cameraDefaults.minPolarAngle}
      maxPolarAngle={cameraDefaults.maxPolarAngle}
      enablePan={false}
      enableDamping={!reduced}
      dampingFactor={0.075}
      rotateSpeed={0.65}
      zoomSpeed={0.75}
      autoRotate={false}
    />
  );
}
