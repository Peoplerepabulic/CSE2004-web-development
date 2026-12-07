import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { DoubleSide } from "three";
import type { Group } from "three";
import type { GardenPlacement } from "../../data/gardenTypes";
import { useGardenStore } from "../../store/useGardenStore";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useGardenMotion } from "./GardenMotion";
import { makeLeaf } from "./organicPlantGeometry";
import { getCatalogPlant } from "../../data/plantCatalog";
import { getPlantVisualHeight } from "../../data/plantAppearance";

function Butterfly({
  plant,
  index,
}: {
  plant: GardenPlacement;
  index: number;
}) {
  const flight = useRef<Group>(null);
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const motion = useGardenMotion();
  const flowerHeight = getPlantVisualHeight(
    getCatalogPlant(plant.plantId)!,
    "bloom",
  );
  const wing = useMemo(() => {
    const shape = makeLeaf(0.15, 0.11, 0.018, true);
    shape.rotateZ(-Math.PI / 2);
    return shape;
  }, []);
  useFrame(() => {
    if (!flight.current || !left.current || !right.current) return;
    const t = motion.current.time;
    const angle = t * 0.48 + index * 2.3;
    flight.current.position.set(
      plant.position[0] + Math.cos(angle) * 0.52,
      plant.position[1] + flowerHeight + Math.sin(t * 0.7 + index) * 0.2,
      plant.position[2] + Math.sin(angle * 1.3) * 0.35,
    );
    flight.current.rotation.y = -angle;
    const flap = 0.35 + Math.sin(t * 11 + index) * 0.55;
    left.current.rotation.z = flap;
    right.current.rotation.z = -flap;
  });
  return (
    <group ref={flight}>
      <group ref={left}>
        <mesh geometry={wing} raycast={() => null}>
          <meshStandardMaterial
            color={index ? "#d9a57e" : "#f0d6a0"}
            roughness={0.9}
            side={DoubleSide}
            flatShading
          />
        </mesh>
      </group>
      <group ref={right} rotation={[0, Math.PI, 0]}>
        <mesh geometry={wing} raycast={() => null}>
          <meshStandardMaterial
            color={index ? "#e8bb96" : "#f7e2b5"}
            roughness={0.9}
            side={DoubleSide}
            flatShading
          />
        </mesh>
      </group>
    </group>
  );
}

/** Two quiet visitors at most; never obstruct picking or appear in rain/night. */
export default function GardenButterflies() {
  const placements = useGardenStore((state) => state.placements);
  const weather = useGardenStore((state) => state.weather);
  const time = useGardenStore((state) => state.timeOfDay);
  const width = useThree((state) => state.size.width);
  const reduced = useReducedMotion();
  if (reduced || weather === "rain" || time === "night") return null;
  const flowers = placements
    .filter(
      (plant) =>
        plant.growth === 1 &&
        (plant.plantId === "golden-flowers" ||
          plant.plantId === "violet-flowers"),
    )
    .slice(0, width <= 700 ? 1 : 2);
  return flowers.map((plant, index) => (
    <Butterfly key={plant.id} plant={plant} index={index} />
  ));
}
