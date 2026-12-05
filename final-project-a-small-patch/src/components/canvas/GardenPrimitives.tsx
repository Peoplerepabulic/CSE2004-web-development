import { useMemo } from "react";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Quaternion,
  Vector3,
} from "three";
import type { Vec3 } from "../../data/gardenData";

export function Beam({
  from,
  to,
  width = 0.07,
  color = "#637f70",
}: {
  from: Vec3;
  to: Vec3;
  width?: number;
  color?: string;
}) {
  const shape = useMemo(() => {
    const a = new Vector3(...from);
    const b = new Vector3(...to);
    const direction = b.clone().sub(a);
    return {
      center: a.add(b).multiplyScalar(0.5),
      length: direction.length(),
      rotation: new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        direction.normalize(),
      ),
    };
  }, [from, to]);
  return (
    <mesh
      position={shape.center}
      quaternion={shape.rotation}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[width, shape.length, width]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}

export function GlassPanel({ corners }: { corners: [Vec3, Vec3, Vec3, Vec3] }) {
  const geometry = useMemo(() => {
    const surface = new BufferGeometry();
    surface.setAttribute(
      "position",
      new Float32BufferAttribute(corners.flat(), 3),
    );
    surface.setIndex([0, 1, 2, 0, 2, 3]);
    surface.computeVertexNormals();
    return surface;
  }, [corners]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color="#c7e8e0"
        transparent
        opacity={0.23}
        roughness={0.22}
        side={DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

export function Leaf({
  position,
  rotation = [0, 0, 0],
  color = "#739878",
  size = 1,
}: {
  position: Vec3;
  rotation?: Vec3;
  color?: string;
  size?: number;
}) {
  return (
    <mesh
      position={position}
      rotation={rotation}
      scale={[0.14 * size, 0.32 * size, 0.065 * size]}
      castShadow
    >
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color={color} roughness={0.95} flatShading />
    </mesh>
  );
}

export function Pot({
  position = [0, 0, 0],
  color = "#ce957d",
  size = 1,
}: {
  position?: Vec3;
  color?: string;
  size?: number;
}) {
  return (
    <group position={position} scale={size}>
      <mesh position={[0, 0.23, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.31, 0.23, 0.46, 10]} />
        <meshStandardMaterial color={color} roughness={0.93} flatShading />
      </mesh>
      <mesh position={[0, 0.44, 0]} castShadow>
        <cylinderGeometry args={[0.335, 0.335, 0.09, 10]} />
        <meshStandardMaterial color={color} roughness={0.93} flatShading />
      </mesh>
      <mesh position={[0, 0.493, 0]} receiveShadow>
        <cylinderGeometry args={[0.281, 0.281, 0.016, 10]} />
        <meshStandardMaterial color="#77634c" roughness={1} />
      </mesh>
    </group>
  );
}

export function Sprout({
  color = "#88a787",
  height = 0.6,
}: {
  color?: string;
  height?: number;
}) {
  return (
    <group>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.032, height, 5]} />
        <meshStandardMaterial color="#69805c" roughness={1} />
      </mesh>
      <Leaf
        position={[-0.12, height * 0.55, 0]}
        rotation={[0.2, 0, 0.8]}
        size={0.65}
        color={color}
      />
      <Leaf
        position={[0.11, height * 0.78, 0.02]}
        rotation={[-0.3, 0.6, -0.8]}
        size={0.75}
        color={color}
      />
      <Leaf
        position={[0, height + 0.06, 0]}
        rotation={[0.15, 0.2, -0.15]}
        size={0.58}
        color={color}
      />
    </group>
  );
}
