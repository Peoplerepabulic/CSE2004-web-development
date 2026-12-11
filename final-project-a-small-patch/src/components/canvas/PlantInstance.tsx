import { visualGroundPosition } from "../../data/gardenTerrain";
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
import SeedMarker from "./SeedMarker";
import GardenPlant from "./GardenPlant";
import { buildOrganicPlant } from "./organicPlantGeometry";
import {
  getPlantRenderScale,
  getPlantVisualHeight,
} from "../../data/plantAppearance";

import {
  WATER_IMPACT_SECONDS,
  FEEDBACK_COOLDOWN_MS,
} from "../../data/interactionTiming";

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
    if (
      !isPlant &&
      (id === "greenhouse" || id === "welcome") &&
      (state.editingMode.type === "plant" || state.editingMode.type === "move")
    ) {
      event.stopPropagation();
      if (event.delta <= 5 && !gesture.blocked && gesture.start)
        useGardenStore.setState({
          statusMessage: "Leave a little space around the garden props.",
        });
      return;
    }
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
  const justPlanted = useRef(
    (() => {
      const event = useGardenStore.getState().plantingEvent;
      return (
        event?.plantId === placement.id &&
        performance.now() - event.startedAt < 500
      );
    })(),
  );
  const lastBounce = useRef(-Infinity);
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
      entryScale: justPlanted.current && !reduced ? 0.55 : 1,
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
    void springApi.start({ growthScale, entryScale: 1, immediate: reduced });
    if (reduced) {
      springApi.stop(true);
      springApi.set({ growthScale, entryScale: 1, bounce: 0 });
      tilt.current = { x: 0, z: 0, vx: 0, vz: 0, active: false };
      if (sway.current) {
        sway.current.rotation.x = 0;
        sway.current.rotation.z = 0;
      }
      invalidate();
    }
  }, [stage, growthScale, reduced, springApi, invalidate]);

  const bounce = useCallback(
    (delay = 0) => {
      const now = performance.now();
      if (reduced || now - lastBounce.current < FEEDBACK_COOLDOWN_MS) return;
      lastBounce.current = now;
      springApi.stop(true, "bounce");
      void springApi.start({
        delay,
        to: [{ bounce: 1 }, { bounce: 0 }],
        immediate: false,
      });
      invalidate();
    },
    [reduced, springApi, invalidate],
  );
  useEffect(() => {
    if (!watering) {
      springApi.stop(true, "bounce");
      springApi.set({ bounce: 0 });
      return;
    }
    if (watering.sequence <= observedWater.current) return;
    observedWater.current = watering.sequence;
    bounce(WATER_IMPACT_SECONDS * 1000);
  }, [watering, bounce, springApi]);
  useEffect(
    () => () => {
      springApi.stop(true);
    },
    [springApi],
  );

  const impulse = useCallback(
    (dx: number, dy: number) => {
      if (reduced || (!dx && !dy)) return;
      tilt.current.vz = MathUtils.clamp(
        tilt.current.vz - MathUtils.clamp(dx, -18, 18) * 0.012,
        -0.45,
        0.45,
      );
      tilt.current.vx = MathUtils.clamp(
        tilt.current.vx + MathUtils.clamp(dy, -18, 18) * 0.008,
        -0.35,
        0.35,
      );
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

  const small = stage === "seed" || stage === "sprout";
  const pickRadius = small
    ? getPlantFootprint(plant.id) + 0.025
    : plant.kind === "tree"
      ? 1.22 * getPlantRenderScale(plant)
      : getPlantFootprint(plant.id) + 0.1;
  const proxyHeight = getPlantVisualHeight(plant, stage);
  const labelHeight = Math.max(0.6, proxyHeight + 0.2);
  return (
    <SelectableNode
      id={placement.id}
      label={plant.label}
      position={visualGroundPosition(placement.position)}
      rotation={placement.rotation}
      labelHeight={labelHeight}
      radius={getPlantFootprint(plant.id) + 0.06}
      isPlant
      onActivated={bounce}
      onHoverImpulse={impulse}
      onHoverEnd={settle}
    >
      <animated.group scale={spring.entryScale}>
        <animated.group scale={spring.growthScale}>
          <animated.group
            position-y={spring.bounce.to((amount) => amount * 0.09)}
            scale-y={spring.bounce.to((amount) => 1 + amount * 0.045)}
          >
            <group ref={sway}>
              <GardenPlant
                plant={plant}
                stage={stage}
                instanceId={placement.id}
              />
            </group>
          </animated.group>
        </animated.group>
      </animated.group>
      {stage === "seed" && <SeedMarker height={proxyHeight} />}
      {(small || plant.kind !== "tree"
        ? [{ y: proxyHeight / 2, height: proxyHeight, radius: pickRadius }]
        : [
            { y: proxyHeight * 0.29, height: proxyHeight * 0.58, radius: 0.22 },
            {
              y: proxyHeight * 0.72,
              height: proxyHeight * 0.56,
              radius: pickRadius,
            },
          ]
      ).map((volume, index) => (
        <mesh key={index} position={[0, volume.y, 0]}>
          <cylinderGeometry
            args={[volume.radius, volume.radius, volume.height, 10]}
          />
          <meshBasicMaterial
            transparent
            opacity={0}
            depthWrite={false}
            colorWrite={false}
          />
        </mesh>
      ))}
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

/** The mature silhouette is shared with the visible model, with no ray hits. */
export function PlantGhost({ plant }: { plant: PlantDefinition }) {
  const geometry = useMemo(() => buildOrganicPlant(plant.id), [plant.id]);
  const potted = plant.kind === "seedling";
  const material = (
    <meshBasicMaterial
      color="#64855e"
      transparent
      opacity={0.25}
      depthWrite={false}
      toneMapped={false}
    />
  );
  return (
    <group scale={getPlantRenderScale(plant)}>
      {potted && (
        <mesh position={[0, 0.24, 0]} raycast={() => null}>
          <cylinderGeometry args={[0.32, 0.23, 0.48, 10]} />
          {material}
        </mesh>
      )}
      <mesh
        geometry={geometry}
        position={[0, potted ? 0.5 : 0, 0]}
        raycast={() => null}
      >
        {material}
      </mesh>
    </group>
  );
}
