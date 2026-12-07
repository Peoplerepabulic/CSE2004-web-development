import { useMemo } from "react";
import { BufferGeometry, Color, Float32BufferAttribute } from "three";

import { steppingStones, meadowRocks } from "../../data/gardenDecor";
import { getPlantFootprint } from "../../data/gardenEditing";
import { useGardenStore } from "../../store/useGardenStore";

const POINTS = 18;
const EDGE = [
  1, 1.015, 0.98, 1.02, 0.97, 1.01, 1, 0.96, 1.025, 1, 0.985, 1.02, 0.98, 1.01,
  0.975, 1.02, 0.99, 1,
];

function islandGeometry() {
  const positions: number[] = [];
  const colors: number[] = [];
  const palette = ["#ba927b", "#c69c7f", "#d2ab8a", "#b68c77", "#c39a80"];
  const rings = [
    { y: 0.09, x: 5.5, z: 4 },
    { y: -0.65, x: 5.25, z: 3.8 },
    { y: -1.95, x: 3.75, z: 2.7 },
    { y: -2.72, x: 1.75, z: 1.3 },
  ];
  const point = (ring: number, index: number) => {
    const angle = ((index % POINTS) * Math.PI * 2) / POINTS;
    const r = rings[ring];
    const variation = EDGE[index % POINTS];
    return [
      Math.cos(angle) * r.x * variation,
      r.y,
      Math.sin(angle) * r.z * variation,
    ];
  };
  const face = (vertices: number[][], color: string) => {
    const c = new Color(color);
    for (const vertex of vertices) {
      positions.push(...vertex);
      colors.push(c.r, c.g, c.b);
    }
  };
  for (let ring = 0; ring < rings.length - 1; ring++) {
    for (let i = 0; i < POINTS; i++) {
      const a = point(ring, i);
      const b = point(ring, i + 1);
      const c = point(ring + 1, i);
      const d = point(ring + 1, i + 1);
      face([a, b, c], palette[(i + ring * 2) % palette.length]);
      face([b, d, c], palette[(i + ring * 2 + 1) % palette.length]);
    }
  }
  for (let i = 0; i < POINTS; i++)
    face([point(3, i), point(3, i + 1), [0, -2.85, 0]], "#a98573");
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export default function IslandBase() {
  const geometry = useMemo(islandGeometry, []);
  const placements = useGardenStore((state) => state.placements);
  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.96} flatShading />
      </mesh>
      <mesh position={[0, 0.1, 0]} scale={[5.5, 1, 4]} receiveShadow castShadow>
        <cylinderGeometry args={[1, 0.994, 0.16, POINTS]} />
        <meshStandardMaterial color="#9fb88b" roughness={1} flatShading />
      </mesh>
      <mesh
        position={[-1.3, 0.189, -0.35]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[3.7, 2.7, 1]}
        receiveShadow
      >
        <circleGeometry args={[1, 18]} />
        <meshStandardMaterial color="#abc298" roughness={1} />
      </mesh>
      {steppingStones.map(([x, z, sx, sz], i) => (
        <mesh
          key={i}
          position={[x, 0.216, z]}
          rotation={[0, i * 0.53, 0]}
          scale={[sx, 1, sz]}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[1, 1.02, 0.055, 6]} />
          <meshStandardMaterial
            color={i % 3 === 0 ? "#eedac0" : "#e8d3b7"}
            roughness={0.98}
            flatShading
          />
        </mesh>
      ))}
      {meadowRocks.map(([x, z, radius, height], i) => {
        // Decorations yield to existing/new plants instead of invalidating saves.
        if (
          placements.some(
            (plant) =>
              Math.hypot(x - plant.position[0], z - plant.position[2]) <
              radius + getPlantFootprint(plant.plantId) + 0.3,
          )
        )
          return null;
        return (
          <mesh
            key={`meadow-rock-${i}`}
            position={[x, 0.18 + height * 0.45, z]}
            scale={[radius, height, radius * 0.8]}
            rotation={[0.12, i * 1.7, 0.16]}
            castShadow
            receiveShadow
            raycast={() => null}
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={i % 2 ? "#b4b9a7" : "#c6c8b5"}
              roughness={0.95}
              flatShading
            />
          </mesh>
        );
      })}
      {[-3.9, -2.95, -2, -1.05, -0.1].map((x, i) => (
        <group key={x} position={[x, 0.18, -2.72]}>
          <mesh position={[0, 0.37, 0]} castShadow>
            <boxGeometry args={[0.1, 0.74 + (i % 2) * 0.06, 0.1]} />
            <meshStandardMaterial color="#e4d5b7" roughness={0.95} />
          </mesh>
          {i < 4 &&
            [0.26, 0.56].map((y) => (
              <mesh key={y} position={[0.48, y, 0]} castShadow>
                <boxGeometry args={[0.96, 0.08, 0.065]} />
                <meshStandardMaterial color="#e9dec5" roughness={0.95} />
              </mesh>
            ))}
        </group>
      ))}
      {[
        [-4.5, -0.3, 1.2],
        [4.45, -0.3, 0.95],
        [0.2, -1.35, 3.2],
        [-2.9, -1.4, 2.45],
      ].map((p, i) => (
        <mesh
          key={i}
          position={p as [number, number, number]}
          scale={[0.43, 0.29, 0.3]}
          rotation={[0.2, i * 0.6, 0.2]}
          castShadow
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color={i % 2 ? "#c5b29b" : "#d7c3a9"}
            roughness={1}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
}
