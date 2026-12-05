import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Object3D } from "three";
import type { InstancedMesh } from "three";
import type { Vec3 } from "../../data/gardenTypes";
import { getCatalogPlant } from "../../data/plantCatalog";
import { getGrowthStage } from "../../data/plantGrowth";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useSceneActive } from "../../hooks/useSceneActive";
import { useGardenStore } from "../../store/useGardenStore";

interface Burst {
  sequence: number;
  position: Vec3;
  height: number;
}

function DropletBurst({
  burst,
  count,
  onComplete,
  active,
}: {
  burst: Burst;
  count: number;
  onComplete: () => void;
  active: boolean;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const elapsed = useRef(0);
  const complete = useRef(false);
  const particle = useMemo(() => new Object3D(), []);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    if (active) invalidate();
  }, [active, invalidate]);
  useFrame((_, delta) => {
    if (!active || document.hidden || !mesh.current || complete.current) return;
    elapsed.current += Number.isFinite(delta)
      ? Math.min(0.05, Math.max(0, delta))
      : 0;
    for (let i = 0; i < count; i++) {
      const age = (elapsed.current - i * 0.018) / 0.82;
      if (age < 0 || age >= 1) {
        particle.scale.setScalar(0);
      } else {
        const angle = i * 2.39996 + burst.sequence * 0.37;
        const radius = 0.07 + age * (0.2 + (i % 3) * 0.055);
        particle.position.set(
          Math.cos(angle) * radius,
          Math.max(
            0.025,
            burst.height + 0.65 - (burst.height + 0.72) * age * age,
          ),
          Math.sin(angle) * radius,
        );
        const fade = Math.min(1, (1 - age) * 4);
        particle.scale.set(0.05 * fade, 0.11 * fade, 0.05 * fade);
      }
      particle.updateMatrix();
      mesh.current.setMatrixAt(i, particle.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (elapsed.current >= 1.08) {
      complete.current = true;
      onComplete();
    } else invalidate();
  });
  return (
    <group position={burst.position}>
      <instancedMesh
        ref={mesh}
        args={[undefined, undefined, count]}
        frustumCulled={false}
        raycast={() => null}
      >
        <sphereGeometry args={[1, 6, 4]} />
        <meshBasicMaterial
          color="#5f9fbc"
          transparent
          opacity={0.9}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  );
}

/** One replaceable, transient burst; it never becomes a garden instance. */
export default function WaterDroplets() {
  const event = useGardenStore((state) => state.wateringEvent);
  const postcard = useGardenStore((state) => state.isPostcardMode);
  const width = useThree((state) => state.size.width);
  const reduced = useReducedMotion();
  const active = useSceneActive();
  const observed = useRef(event?.sequence ?? 0);
  const [burst, setBurst] = useState<Burst | null>(null);
  useEffect(() => {
    if (reduced || postcard) setBurst(null);
    if (!event || event.sequence <= observed.current) return;
    observed.current = event.sequence;
    if (reduced || postcard) return;
    const placement = useGardenStore
      .getState()
      .placements.find((item) => item.id === event.plantId);
    const plant = placement ? getCatalogPlant(placement.plantId) : undefined;
    if (!placement || !plant) return;
    const stage = getGrowthStage(placement.growth);
    const height =
      stage === "seed"
        ? 0.2
        : stage === "sprout"
          ? 0.6
          : (plant.kind === "tree"
              ? 2.5
              : plant.kind === "seedling"
                ? 1
                : 1.15) * plant.scale;
    setBurst({
      sequence: event.sequence,
      position: [...event.position],
      height,
    });
  }, [event, reduced, postcard]);
  if (reduced || postcard || !burst) return null;
  return (
    <DropletBurst
      key={burst.sequence}
      burst={burst}
      active={active}
      count={width <= 700 ? 6 : 12}
      onComplete={() =>
        setBurst((current) =>
          current?.sequence === burst.sequence ? null : current,
        )
      }
    />
  );
}
