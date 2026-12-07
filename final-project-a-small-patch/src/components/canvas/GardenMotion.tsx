import { createContext, useContext, useLayoutEffect, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils } from "three";
import type { Group } from "three";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useSceneActive } from "../../hooks/useSceneActive";
import { useGardenStore } from "../../store/useGardenStore";

interface Motion {
  time: number;
  enabled: boolean;
}
const idle = { current: { time: 0, enabled: false } };
const MotionContext = createContext<RefObject<Motion>>(idle);
export const useGardenMotion = () => useContext(MotionContext);

/** Visual translation only. Terrain, raycast plane, plants and water move together.
 * Saved positions and camera targets remain in the original garden coordinates. */
export default function GardenMotion({ children }: { children: ReactNode }) {
  const group = useRef<Group>(null);
  const motion = useRef<Motion>({ time: 0, enabled: false });
  const reduced = useReducedMotion();
  const active = useSceneActive();
  const invalidate = useThree((state) => state.invalidate);
  const width = useThree((state) => state.size.width);
  const mode = useGardenStore((state) => state.editingMode.type);
  const drawer = useGardenStore((state) => state.isDrawerOpen);
  const postcard = useGardenStore((state) => state.isPostcardMode);
  useLayoutEffect(() => {
    motion.current.enabled = active && !reduced;
    if (reduced && group.current) group.current.position.y = 0;
    if (active) invalidate();
  }, [active, reduced, invalidate]);
  useFrame((_, delta) => {
    if (!active || document.hidden || reduced || !group.current) return;
    const dt = Number.isFinite(delta) ? Math.min(0.05, Math.max(0, delta)) : 0;
    motion.current.time += dt;
    const floating = mode === "browse" && !drawer && !postcard;
    const target = floating
      ? Math.sin(motion.current.time * 0.34) * (width <= 700 ? 0.025 : 0.045)
      : 0;
    group.current.position.y = MathUtils.damp(
      group.current.position.y,
      target,
      4,
      dt,
    );
    invalidate();
  }, -2);
  return (
    <MotionContext.Provider value={motion}>
      <group ref={group}>{children}</group>
    </MotionContext.Provider>
  );
}
