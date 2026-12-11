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
    group.current?.scale.setScalar(1 + pulse * 0.09);
    if (ring.current) ring.current.opacity = 0.48 + pulse * 0.12;
  });
  if (postcard) return null;
  return (
    <Billboard position={[0, height + 0.32, 0]}>
      <group ref={group}>
        <mesh raycast={() => null}>
          <ringGeometry args={[0.23, 0.255, 24]} />
          <meshBasicMaterial
            ref={ring}
            color="#d2a765"
            transparent
            opacity={0.48}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh
          scale={[0.72, 1, 1]}
          rotation={[0, 0, -0.45]}
          raycast={() => null}
        >
          <circleGeometry args={[0.175, 4]} />
          <meshBasicMaterial color={magic ? "#F2C230" : "#fff5db"} toneMapped={false} />
        </mesh>
      </group>
    </Billboard>
  );
}
