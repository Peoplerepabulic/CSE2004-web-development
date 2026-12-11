import GardenMaterial from "./GardenMaterial";
import { visualGroundPosition } from "../../data/gardenTerrain";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Object3D } from "three";
import type { InstancedMesh } from "three";
import { useGardenStore } from "../../store/useGardenStore";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useSceneActive } from "../../hooks/useSceneActive";

/** A single short-lived, instanced soil puff; nothing is saved or raycast. */
export default function PlantingDust() {
  const event = useGardenStore((state) => state.plantingEvent);
  const postcard = useGardenStore((state) => state.isPostcardMode);
  const reduced = useReducedMotion();
  const active = useSceneActive();
  const width = useThree((state) => state.size.width);
  const invalidate = useThree((state) => state.invalidate);
  const mesh = useRef<InstancedMesh>(null);
  const particle = useMemo(() => new Object3D(), []);
  const seen = useRef(event?.sequence ?? 0);
  const elapsed = useRef(1);
  const count = width <= 700 ? 6 : 10;
  useEffect(() => {
    if (!event || event.sequence <= seen.current) return;
    seen.current = event.sequence;
    elapsed.current = reduced || postcard ? 1 : 0;
    invalidate();
  }, [event, reduced, postcard, invalidate]);
  useFrame((_, delta) => {
    if (!mesh.current) return;
    if (!active || document.hidden) return;
    elapsed.current += Math.min(0.05, Math.max(0, delta));
    const age = elapsed.current / 0.65;
    mesh.current.visible = !!event && age < 1 && !reduced && !postcard;
    if (!mesh.current.visible) return;
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996;
      const radius = 0.06 + age * (0.24 + (i % 3) * 0.04);
      particle.position.set(
        Math.cos(angle) * radius,
        0.04 + Math.sin(age * Math.PI) * (0.1 + (i % 3) * 0.035),
        Math.sin(angle) * radius,
      );
      particle.rotation.set(age * 2, angle, age);
      particle.scale.setScalar(0.025 * (1 - age));
      particle.updateMatrix();
      mesh.current.setMatrixAt(i, particle.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    invalidate();
  });
  return (
    <instancedMesh
      ref={mesh}
      visible={false}
      position={event ? visualGroundPosition(event.position) : undefined}
      args={[undefined, undefined, count]}
      frustumCulled={false}
      raycast={() => null}
    >
      <tetrahedronGeometry args={[1]} />
      <GardenMaterial color="#a18464" roughness={1} flatShading />
    </instancedMesh>
  );
}
