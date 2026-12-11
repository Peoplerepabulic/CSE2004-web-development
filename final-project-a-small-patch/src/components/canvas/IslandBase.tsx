import GardenMaterial from "./GardenMaterial";
import { createGroundedStone } from "./groundedGeometry";
import { Beam } from "./GardenPrimitives";
import { getLawnHeight } from "../../data/gardenTerrain";
import MeadowCover from "./MeadowCover";
import IslandRim from "./IslandRim";
import { useMemo } from "react";
import { createRockGeometry, createTurfGeometry } from "./islandGeometry";
import { IslandPebbles } from "./IslandPebbles";

import { steppingStones, meadowRocks } from "../../data/gardenDecor";
import { getPlantFootprint } from "../../data/gardenEditing";
import { useGardenStore } from "../../store/useGardenStore";

export default function IslandBase() {
  const geometry = useMemo(createRockGeometry, []);
  const turf = useMemo(createTurfGeometry, []);
  const path = useMemo(() => steppingStones.map(([x, z, sx, sz], i) => createGroundedStone(x, z, sx, sz, i * 0.53)), []);
  const placements = useGardenStore((state) => state.placements);
  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <GardenMaterial role="rock" vertexColors roughness={0.96} flatShading />
      </mesh>
      <mesh geometry={turf} receiveShadow castShadow>
        <GardenMaterial role="ground" vertexColors roughness={1} flatShading />
      </mesh>
      <IslandPebbles />
      <MeadowCover />
      <IslandRim />
      {path.map((stone, i) => (
        <mesh
          key={i}
          geometry={stone}
          castShadow
          receiveShadow
        >
          <GardenMaterial role="stone"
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
            position={[x, getLawnHeight(x, z) + height * 0.45, z]}
            scale={[radius, height, radius * 0.8]}
            rotation={[0.12, i * 1.7, 0.16]}
            castShadow
            receiveShadow
            raycast={() => null}
          >
            <dodecahedronGeometry args={[1, 0]} />
            <GardenMaterial role="stone"
              color={i % 2 ? "#b4b9a7" : "#c6c8b5"}
              roughness={0.95}
              flatShading
            />
          </mesh>
        );
      })}
      {[-3.9, -2.95, -2, -1.05, -0.1].map((x, i) => (
        <group key={x} position={[x, getLawnHeight(x, -2.72), -2.72]}>
          <mesh position={[0, 0.32, 0]} castShadow>
            <boxGeometry args={[0.1, 0.84 + (i % 2) * 0.06, 0.1]} />
            <GardenMaterial color="#e4d5b7" roughness={0.95} />
          </mesh>
          {i < 4 &&
            [0.26, 0.56].map((y) => (
              <Beam key={y} from={[0, y, 0]}
                to={[0.95, y + getLawnHeight(x + 0.95, -2.72) - getLawnHeight(x, -2.72), 0]}
                width={0.08} color="#e9dec5" />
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
          <GardenMaterial role="rock"
            color={i % 2 ? "#c5b29b" : "#d7c3a9"}
            roughness={1}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
}
