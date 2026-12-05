import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Html } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { animated, useSpring } from "@react-spring/three";
import { MathUtils } from "three";
import type { Group } from "three";
import type { GardenPlacement, Vec3 } from "../../data/gardenTypes";
import { getCatalogPlant } from "../../data/plantCatalog";
import type { PlantDefinition } from "../../data/plantCatalog";
import { getPlantFootprint } from "../../data/gardenEditing";
import { getGrowthStage } from "../../data/plantGrowth";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useGardenStore } from "../../store/useGardenStore";
import GardenPlant from "./GardenPlant";

interface TapGesture {
  users: number;
  pointers: Set<number>;
  start: { x: number; y: number } | null;
  blocked: boolean;
  detach: (() => void) | null;
}
const tapGestures = new WeakMap<HTMLCanvasElement, TapGesture>();

/** One native gesture guard per Canvas, shared by every selectable node. */
function useTapGesture(element: HTMLCanvasElement) {
  const gesture = useMemo(() => {
    let record = tapGestures.get(element);
    if (!record) {
      record = {
        users: 0,
        pointers: new Set(),
        start: null,
        blocked: false,
        detach: null,
      };
      tapGestures.set(element, record);
    }
    return record;
  }, [element]);
  useEffect(() => {
    gesture.users++;
    if (gesture.users === 1) {
      const down = (event: PointerEvent) => {
        if (!gesture.pointers.size) {
          gesture.start = { x: event.clientX, y: event.clientY };
          gesture.blocked = event.button !== 0;
        }
        gesture.pointers.add(event.pointerId);
        if (gesture.pointers.size > 1) gesture.blocked = true;
      };
      const move = (event: PointerEvent) => {
        if (
          gesture.pointers.size &&
          gesture.start &&
          Math.hypot(
            event.clientX - gesture.start.x,
            event.clientY - gesture.start.y,
          ) > 5
        )
          gesture.blocked = true;
      };
      const up = (event: PointerEvent) => {
        gesture.pointers.delete(event.pointerId);
      };
      const cancel = () => {
        gesture.blocked = true;
        gesture.pointers.clear();
        gesture.start = null;
      };
      element.addEventListener("pointerdown", down, true);
      element.addEventListener("pointermove", move, true);
      element.addEventListener("pointercancel", cancel);
      element.addEventListener("pointerleave", cancel);
      window.addEventListener("pointerup", up);
      gesture.detach = () => {
        element.removeEventListener("pointerdown", down, true);
        element.removeEventListener("pointermove", move, true);
        element.removeEventListener("pointercancel", cancel);
        element.removeEventListener("pointerleave", cancel);
        window.removeEventListener("pointerup", up);
        cancel();
      };
    }
    return () => {
      gesture.users--;
      if (!gesture.users) {
        gesture.detach?.();
        gesture.detach = null;
      }
    };
  }, [element, gesture]);
  return gesture;
}

function GroundRing({
  radius,
  color = "#bd9f53",
  opacity = 0.9,
}: {
  radius: number;
  color?: string;
  opacity?: number;
}) {
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.045, 0]}
      raycast={() => null}
    >
      <ringGeometry args={[radius, radius + 0.035, 48]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-1}
      />
    </mesh>
  );
}

export function SelectableNode({
  id,
  label,
  position,
  labelHeight,
  rotation = 0,
  radius,
  isPlant = false,
  onActivated,
  onHoverImpulse,
  onHoverEnd,
  children,
}: {
  id: string;
  label: string;
  position: Vec3;
  labelHeight: number;
  rotation?: number;
  radius: number;
  isPlant?: boolean;
  onActivated?: () => void;
  onHoverImpulse?: (dx: number, dy: number) => void;
  onHoverEnd?: () => void;
  children: ReactNode;
}) {
  const [hovered, setHovered] = useState(false);
  const selected = useGardenStore((state) => state.selectedNodeId === id);
  const mode = useGardenStore((state) => state.editingMode.type);
  const postcard = useGardenStore((state) => state.isPostcardMode);
  const interactive =
    !postcard && (mode === "browse" || (isPlant && mode === "water"));
  const gl = useThree((state) => state.gl);
  const gesture = useTapGesture(gl.domElement);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!interactive) {
      setHovered(false);
      pointer.current = null;
      onHoverEnd?.();
    }
  }, [interactive, onHoverEnd]);
  useEffect(() => {
    if (!hovered || !interactive) return;
    gl.domElement.style.cursor = "pointer";
    return () => {
      if (gl.domElement.style.cursor === "pointer")
        gl.domElement.style.cursor =
          useGardenStore.getState().editingMode.type === "browse"
            ? "grab"
            : "crosshair";
    };
  }, [hovered, interactive, gl]);
  const choose = (event: ThreeEvent<MouseEvent>) => {
    const state = useGardenStore.getState();
    if (state.isPostcardMode) return;
    const water = isPlant && state.editingMode.type === "water";
    if (state.editingMode.type !== "browse" && !water) return;
    event.stopPropagation();
    if (event.delta > 5 || gesture.blocked || !gesture.start) return;
    if (water) state.waterPlant(id);
    else {
      state.selectNode(id);
      onActivated?.();
    }
  };
  return (
    <group
      position={position}
      onClick={choose}
      onPointerOver={(event) => {
        if (!interactive || event.pointerType === "touch") return;
        event.stopPropagation();
        pointer.current = { x: event.clientX, y: event.clientY };
        setHovered(true);
      }}
      onPointerMove={(event) => {
        if (!interactive || event.pointerType === "touch" || event.buttons)
          return;
        event.stopPropagation();
        if (pointer.current)
          onHoverImpulse?.(
            event.clientX - pointer.current.x,
            event.clientY - pointer.current.y,
          );
        pointer.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerOut={() => {
        setHovered(false);
        pointer.current = null;
        onHoverEnd?.();
      }}
    >
      <group rotation={[0, rotation, 0]}>{children}</group>
      {!postcard && selected && mode === "browse" && (
        <GroundRing radius={radius} />
      )}
      {!postcard && hovered && mode === "water" && isPlant && (
        <GroundRing radius={radius} color="#6b9eae" opacity={0.7} />
      )}
      {hovered && interactive && (
        <Html
          center
          position={[0, labelHeight, 0]}
          zIndexRange={[20, 10]}
          style={{ pointerEvents: "none" }}
        >
          <span className="canvas-node-label" aria-hidden="true">
            {mode === "water" ? `Water ${label}` : label}
          </span>
        </Html>
      )}
    </group>
  );
}

function LivingPlant({
  placement,
  plant,
}: {
  placement: GardenPlacement;
  plant: PlantDefinition;
}) {
  const stage = getGrowthStage(placement.growth);
  const reduced = useReducedMotion();
  const invalidate = useThree((state) => state.invalidate);
  const sway = useRef<Group>(null);
  const tilt = useRef({ x: 0, z: 0, vx: 0, vz: 0, active: false });
  const previousStage = useRef(stage);
  const watering = useGardenStore((state) =>
    state.wateringEvent?.plantId === placement.id ? state.wateringEvent : null,
  );
  // Restored/remounted instances must not replay the last transient event.
  const observedWater = useRef(
    useGardenStore.getState().wateringEvent?.sequence ?? 0,
  );
  const growthScale =
    stage === "seed"
      ? 0.9 + placement.growth * 0.5
      : stage === "sprout"
        ? 0.85 + ((placement.growth - 0.2) / 0.35) * 0.15
        : stage === "mature"
          ? 0.9 + ((placement.growth - 0.55) / 0.45) * 0.1
          : 1;
  const [spring, springApi] = useSpring(
    () => ({
      growthScale,
      bounce: 0,
      config: { mass: 0.7, tension: 230, friction: 21 },
      onStart: () => invalidate(),
      onChange: () => invalidate(),
    }),
    [invalidate],
  );

  useEffect(() => {
    if (previousStage.current !== stage && !reduced)
      springApi.set({ growthScale: growthScale * 0.88 });
    previousStage.current = stage;
    void springApi.start({ growthScale, immediate: reduced });
    if (reduced) {
      springApi.stop(true);
      springApi.set({ growthScale, bounce: 0 });
      tilt.current = { x: 0, z: 0, vx: 0, vz: 0, active: false };
      if (sway.current) {
        sway.current.rotation.x = 0;
        sway.current.rotation.z = 0;
      }
      invalidate();
    }
  }, [stage, growthScale, reduced, springApi, invalidate]);

  const bounce = useCallback(() => {
    if (reduced) return;
    void springApi.start({
      from: { bounce: 0 },
      to: [{ bounce: 1 }, { bounce: 0 }],
      immediate: false,
    });
    invalidate();
  }, [reduced, springApi, invalidate]);
  useEffect(() => {
    if (!watering || watering.sequence <= observedWater.current) return;
    observedWater.current = watering.sequence;
    bounce();
  }, [watering, bounce]);
  useEffect(
    () => () => {
      springApi.stop(true);
    },
    [springApi],
  );

  const impulse = useCallback(
    (dx: number, dy: number) => {
      if (reduced || (!dx && !dy)) return;
      tilt.current.vz -= MathUtils.clamp(dx, -18, 18) * 0.012;
      tilt.current.vx += MathUtils.clamp(dy, -18, 18) * 0.008;
      tilt.current.active = true;
      invalidate();
    },
    [reduced, invalidate],
  );
  const settle = useCallback(() => {
    if (tilt.current.active) invalidate();
  }, [invalidate]);
  useFrame((_, delta) => {
    const motion = tilt.current;
    if (!motion.active || reduced || !sway.current) return;
    const dt = Math.min(0.04, Math.max(0, delta));
    motion.vx += (-65 * motion.x - 13 * motion.vx) * dt;
    motion.vz += (-65 * motion.z - 13 * motion.vz) * dt;
    motion.x = MathUtils.clamp(motion.x + motion.vx * dt, -0.065, 0.065);
    motion.z = MathUtils.clamp(motion.z + motion.vz * dt, -0.085, 0.085);
    if (
      Math.abs(motion.x) +
        Math.abs(motion.z) +
        Math.abs(motion.vx) +
        Math.abs(motion.vz) <
      0.0008
    ) {
      motion.x = 0;
      motion.z = 0;
      motion.active = false;
    }
    sway.current.rotation.x = motion.x;
    sway.current.rotation.z = motion.z;
    if (motion.active) invalidate();
  });

  const grownHeight =
    (plant.kind === "tree" ? 3.1 : plant.kind === "seedling" ? 1.4 : 1.65) *
    plant.scale;
  const small = stage === "seed" || stage === "sprout";
  const proxyHeight =
    stage === "seed" ? (plant.kind === "seedling" ? 0.65 : 0.3) : 0.9;
  const labelHeight = small ? Math.max(0.6, proxyHeight + 0.15) : grownHeight;
  return (
    <SelectableNode
      id={placement.id}
      label={plant.label}
      position={placement.position}
      rotation={placement.rotation}
      labelHeight={labelHeight}
      radius={getPlantFootprint(plant.id) + 0.06}
      isPlant
      onActivated={bounce}
      onHoverImpulse={impulse}
      onHoverEnd={settle}
    >
      <animated.group scale={spring.growthScale}>
        <animated.group
          position-y={spring.bounce.to((amount) => amount * 0.09)}
          scale-y={spring.bounce.to((amount) => 1 + amount * 0.045)}
        >
          <group ref={sway}>
            <GardenPlant plant={plant} stage={stage} />
          </group>
        </animated.group>
      </animated.group>
      {small && (
        <mesh position={[0, proxyHeight / 2, 0]}>
          <cylinderGeometry
            args={[
              getPlantFootprint(plant.id) + 0.025,
              getPlantFootprint(plant.id) + 0.025,
              proxyHeight,
              8,
            ]}
          />
          <meshBasicMaterial
            transparent
            opacity={0}
            depthWrite={false}
            colorWrite={false}
          />
        </mesh>
      )}
    </SelectableNode>
  );
}

export default function PlantInstance({
  placement,
}: {
  placement: GardenPlacement;
}) {
  const plant = getCatalogPlant(placement.plantId);
  return plant ? <LivingPlant placement={placement} plant={plant} /> : null;
}

/** Low-detail placement guide only: no model loading, shadows, state or ray hits.
 * Declarative geometry/materials are owned and disposed by the R3F tree. */
export function PlantGhost({ plant }: { plant: PlantDefinition }) {
  const material = (
    <meshBasicMaterial
      color="#64855e"
      transparent
      opacity={0.28}
      depthWrite={false}
      toneMapped={false}
    />
  );
  const scale = plant.kind === "seedling" ? plant.scale * 1.6 : plant.scale;
  return (
    <group scale={scale}>
      {plant.kind === "tree" ? (
        <>
          <mesh position={[0, 0.85, 0]} raycast={() => null}>
            <cylinderGeometry args={[0.08, 0.11, 1.7, 5]} />
            {material}
          </mesh>
          {(
            [
              [
                [0, 1.98, 0],
                [0.76, 0.7, 0.7],
              ],
              [
                [-0.43, 1.65, 0.1],
                [0.53, 0.5, 0.5],
              ],
              [
                [0.45, 1.75, 0],
                [0.53, 0.52, 0.5],
              ],
            ] as [Vec3, Vec3][]
          ).map(([position, size], index) => (
            <mesh
              key={index}
              position={position}
              scale={size}
              raycast={() => null}
            >
              <icosahedronGeometry args={[1, 0]} />
              {material}
            </mesh>
          ))}
        </>
      ) : plant.kind === "seedling" ? (
        <>
          <mesh position={[0, 0.24, 0]} raycast={() => null}>
            <cylinderGeometry args={[0.32, 0.23, 0.48, 8]} />
            {material}
          </mesh>
          <mesh position={[0, 0.77, 0]} raycast={() => null}>
            <cylinderGeometry args={[0.027, 0.033, 0.58, 5]} />
            {material}
          </mesh>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * 0.11, 0.83 + side * 0.1, 0]}
              rotation={[0.2, 0, -side * 0.7]}
              scale={[0.13, 0.27, 0.06]}
              raycast={() => null}
            >
              <octahedronGeometry args={[1, 0]} />
              {material}
            </mesh>
          ))}
        </>
      ) : (
        <>
          {[-0.22, 0, 0.22].map((x, index) => {
            const height = [0.62, 0.87, 0.73][index];
            const spire = plant.id === "violet-flowers";
            return (
              <group key={x} position={[x, 0, index === 1 ? -0.12 : 0.1]}>
                <mesh position={[0, height / 2, 0]} raycast={() => null}>
                  <cylinderGeometry args={[0.025, 0.03, height, 5]} />
                  {material}
                </mesh>
                <mesh
                  position={[0, height + (spire ? 0.16 : 0), 0]}
                  scale={spire ? [0.14, 0.35, 0.14] : [0.23, 0.09, 0.23]}
                  raycast={() => null}
                >
                  <icosahedronGeometry args={[1, 0]} />
                  {material}
                </mesh>
              </group>
            );
          })}
        </>
      )}
    </group>
  );
}
