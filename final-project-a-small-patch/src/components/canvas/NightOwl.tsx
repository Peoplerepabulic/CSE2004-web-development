import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group, Mesh } from "three";
import { useGardenStore } from "../../store/useGardenStore";
import { owlPose, OWL_PERCH, OWL_SCALE, OWL_HEAD_HEIGHT } from "../../data/nightOwl";
import { useGardenMotion } from "./GardenMotion";
import { createOwlGeometry } from "./owlGeometry";

function PerchedOwl() {
  const geometry = useMemo(createOwlGeometry, []);
  const body = useRef<Mesh>(null),
    head = useRef<Group>(null),
    eyes = useRef<Mesh>(null);
  const motion = useGardenMotion();
  useFrame(() => {
    const pose = owlPose(motion.current.time, motion.current.enabled);
    if (body.current) body.current.scale.y = pose.breath;
    if (head.current) {
      head.current.rotation.y = pose.headTurn;
      head.current.rotation.z = pose.headTilt;
    }
    if (eyes.current) eyes.current.scale.y = pose.eyeOpen;
  });
  const material = (
    <meshStandardMaterial vertexColors roughness={0.93} flatShading />
  );
  return (
    <group position={[...OWL_PERCH]} rotation={[0, 0.65, 0]} scale={OWL_SCALE} name="night-owl">
      <mesh geometry={geometry.feet} castShadow raycast={() => null}>
        {material}
      </mesh>
      <mesh ref={body} geometry={geometry.body} castShadow raycast={() => null}>
        {material}
      </mesh>
      <group ref={head} position={[0, OWL_HEAD_HEIGHT, 0]}>
        <mesh geometry={geometry.head} castShadow raycast={() => null}>
          {material}
        </mesh>
        <mesh
          ref={eyes}
          geometry={geometry.eyes}
          raycast={() => null}
        >
          {material}
        </mesh>
      </group>
    </group>
  );
}

export default function NightOwl() {
  const night = useGardenStore((state) => state.timeOfDay === "night");
  return night ? <PerchedOwl /> : null;
}
