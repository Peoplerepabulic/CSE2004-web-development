import { useGardenStore } from "../../store/useGardenStore";
import GardenMaterial from "./GardenMaterial";
import { useMemo } from "react";
import {
  BufferGeometry,
  CubicBezierCurve3,
  DoubleSide,
  Float32BufferAttribute,
  Quaternion,
  Vector2,
  Vector3,
} from "three";
import type { Vec3 } from "../../data/gardenData";
import { makeLeaf } from "./organicPlantGeometry";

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
      <GardenMaterial color={color} roughness={0.85} />
    </mesh>
  );
}

export function GlassPanel({ corners }: { corners: [Vec3, Vec3, Vec3, Vec3] }) {
  const magic = useGardenStore((state) => state.magicMode);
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
      <GardenMaterial role="glass"
        color="#c7e8e0"
        transparent
        opacity={magic ? 0.36 : 0.16}
        toneMapped={!magic}
        roughness={0.45}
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
  const geometry = useMemo(() => makeLeaf(0.55, 0.24, 0.08), []);
  return (
    <mesh
      position={position}
      rotation={rotation}
      scale={size}
      geometry={geometry}
      castShadow
    >
      <GardenMaterial role="foliage" color={color} roughness={0.88} flatShading />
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
  const profile = useMemo(
    () =>
      [
        [0, 0],
        [0.23, 0],
        [0.25, 0.09],
        [0.3, 0.39],
        [0.335, 0.42],
        [0.335, 0.48],
        [0.28, 0.48],
        [0.28, 0.42],
      ].map(([r, y]) => new Vector2(r, y)),
    [],
  );
  return (
    <group position={position} scale={size}>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[profile, 10]} />
        <GardenMaterial color={color} roughness={0.89} flatShading />
      </mesh>
      <mesh position={[0, 0.47, 0]} receiveShadow>
        <cylinderGeometry args={[0.281, 0.281, 0.016, 10]} />
        <GardenMaterial color="#77634c" roughness={1} />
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
  const curve = useMemo(
    () =>
      new CubicBezierCurve3(
        new Vector3(0, 0, 0),
        new Vector3(-0.06, height * 0.3, 0.02),
        new Vector3(0.06, height * 0.75, 0),
        new Vector3(0, height, 0),
      ),
    [height],
  );
  return (
    <group>
      <mesh castShadow>
        <tubeGeometry args={[curve, 8, 0.024, 5, false]} />
        <GardenMaterial color="#69805c" roughness={0.9} flatShading />
      </mesh>
      <Leaf
        position={[-0.01, height * 0.55, 0]}
        rotation={[0.2, 0, 0.8]}
        size={0.65}
        color={color}
      />
      <Leaf
        position={[0.02, height * 0.78, 0]}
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
