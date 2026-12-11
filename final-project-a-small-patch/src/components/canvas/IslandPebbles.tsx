import GardenMaterial from "./GardenMaterial";
import { createTuftGeometry } from "./MeadowCover";
import { useLayoutEffect, useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { useGardenMotion } from "./GardenMotion";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useGardenStore } from "../../store/useGardenStore";

const pebbles = [
  { position: [5.25, -1.7, -0.2] as const, scale: [0.55, 0.5, 0.46] as const },
  { position: [6, -2.25, 0.05] as const, scale: [0.26, 0.34, 0.3] as const },
  { position: [5.8, -1.55, 0.85] as const, scale: [0.22, 0.3, 0.2] as const },
];
/** 60 triangles in total; reuses the island clock, without another render loop. */
export function IslandPebbles() {
  const tuft = useMemo(createTuftGeometry, []);
  const group = useRef<Group>(null);
  const motion = useGardenMotion();
  const reduced = useReducedMotion();
  const postcard = useGardenStore((state) => state.isPostcardMode);
  useLayoutEffect(() => {
    group.current?.children.forEach((child) => {
      child.position.y = 0;
    });
  }, [reduced, postcard]);
  useFrame(() => {
    if (!motion.current.enabled || reduced || postcard || document.hidden)
      return;
    group.current?.children.forEach((child, i) => {
      child.position.y = Math.sin(motion.current.time * 0.42 + i * 2.1) * 0.025;
    });
  });
  return (
    <group ref={group}>
      {pebbles.map((pebble, i) => (
        <group key={i}>
          {i === 0 && (
            <mesh
              geometry={tuft}
              position={[5.25, -1.28, -0.2]}
              scale={1.5}
              raycast={() => null}
            >
              <GardenMaterial role="rock"
                color="#8fa77c"
                side={2}
                roughness={1}
                flatShading
                forceSinglePass
              />
            </mesh>
          )}
          <mesh
            position={[...pebble.position]}
            scale={[...pebble.scale]}
            rotation={[0.2, i * 0.8, 0.3]}
            raycast={() => null}
          >
            <icosahedronGeometry args={[1, 0]} />
            <GardenMaterial role="rock"
              color={i % 2 ? "#b68c77" : "#c39a80"}
              roughness={1}
              flatShading
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
