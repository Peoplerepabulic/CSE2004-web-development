import { useRef } from "react";
import { Billboard } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { Group, MeshBasicMaterial } from "three";
import { useGardenMotion } from "./GardenMotion";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useGardenStore } from "../../store/useGardenStore";

/** Visual reassurance only: no hits, saved state, timers, lights or extra loops. */
export default function SeedMarker({ height }: { height: number }) {
  const group = useRef<Group>(null);
  const ring = useRef<MeshBasicMaterial>(null);
  const motion = useGardenMotion();
  const reduced = useReducedMotion();
  const magic = useGardenStore((s) => s.magicMode);
  const postcard = useGardenStore((state) => state.isPostcardMode);
  useFrame(() => {
    const pulse =
      !reduced && motion.current.enabled && !document.hidden
        ? Math.sin(motion.current.time * 1.7)
        : 0;
    if (group.current) {
      group.current.scale.setScalar(1 + pulse * 0.06);
      group.current.position.y = pulse * .065;
    }
    if (ring.current) ring.current.opacity = 0.75 + pulse * 0.08;
  });
  if (postcard) return null;
  return (
    <Billboard position={[0, height + 0.43, 0]}>
      <group ref={group}>
        <mesh raycast={() => null}>
          <ringGeometry args={[0.29, 0.325, 24]} />
          <meshBasicMaterial
            ref={ring}
            color={magic ? "#f2cf65" : "#7d431e"}
            transparent
            opacity={0.75}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh
          scale={[0.72, 1, 1]}
          rotation={[0, 0, -0.45]}
          raycast={() => null}
        >
          <circleGeometry args={[0.25, 4]} />
          <meshBasicMaterial color={magic ? "#F2C230" : "#e99126"} toneMapped={false} />
        </mesh>
      </group>
    </Billboard>
  );
}
