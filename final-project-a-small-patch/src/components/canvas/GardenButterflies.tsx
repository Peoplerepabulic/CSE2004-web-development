import GardenMaterial from "./GardenMaterial";
import { visualGroundPosition } from "../../data/gardenTerrain";
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { DoubleSide, Euler, Vector3 } from "three";
import type { Group } from "three";
import type { GardenPlacement } from "../../data/gardenTypes";
import { useGardenStore } from "../../store/useGardenStore";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useGardenMotion } from "./GardenMotion";
import { makeLeaf } from "./organicPlantGeometry";
import { getCatalogPlant } from "../../data/plantCatalog";
import { getPlantRenderScale } from "../../data/plantAppearance";
import { getPlantPersonality } from "../../data/plantPersonality";
import { butterflyLanding } from "../../data/butterflyVisit";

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
  const definition = getCatalogPlant(plant.plantId)!;
  const size = getPlantRenderScale(definition);
  const personality = getPlantPersonality(plant.id);
  const tip = useMemo(() => new Vector3(), []);
  const wind = useMemo(() => new Euler(), []);
  const up = useMemo(() => new Vector3(0, 1, 0), []);
  const wing = useMemo(() => {
    const shape = makeLeaf(0.15, 0.11, 0.018, true);
    shape.rotateZ(-Math.PI / 2);
    return shape;
  }, []);
  useFrame(() => {
    if (!flight.current || !left.current || !right.current) return;
    const t = motion.current.time;
    const phase = personality.phase;
    const angle = t * 0.48 + phase;
    const landing = butterflyLanding(t, phase * 3);
    const flying = 1 - landing;
    // Match the actual flower's tip, instance proportions, yaw and quiet wind.
    tip.fromArray(
      plant.plantId === "golden-flowers"
        ? [0.03, 1.035, -0.16]
        : [0.08, 1.5, -0.13],
    );
    wind.set(
      Math.sin(t * 0.61 + phase * 1.7) * 0.018 * 0.55,
      0,
      Math.sin(t * 0.82 + phase) * 0.018,
    );
    tip.applyEuler(wind);
    tip.x *= personality.width;
    tip.y *= personality.height;
    tip.z *= personality.width;
    tip
      .applyAxisAngle(up, plant.rotation + personality.yaw)
      .multiplyScalar(size);
    flight.current.position.set(
      plant.position[0] + tip.x + Math.cos(angle) * 0.52 * flying,
      visualGroundPosition(plant.position)[1] +
        tip.y +
        (0.22 + Math.sin(t * 0.7 + phase) * 0.16) * flying,
      plant.position[2] + tip.z + Math.sin(angle * 1.3) * 0.35 * flying,
    );
    const facing = Math.atan2(Math.sin(-angle), Math.cos(-angle));
    flight.current.rotation.y = facing * flying + plant.rotation * landing;
    const flap =
      (0.35 + Math.sin(t * 11 + phase) * 0.55) * flying +
      (1.12 + Math.sin(t * 1.3 + phase) * 0.08) * landing;
    left.current.rotation.z = flap;
    right.current.rotation.z = -flap;
  });
  return (
    <group ref={flight}>
      <group ref={left}>
        <mesh geometry={wing} raycast={() => null}>
          <GardenMaterial
            color={index ? "#d9a57e" : "#f0d6a0"}
            roughness={0.9}
            side={DoubleSide}
            flatShading
          />
        </mesh>
      </group>
      <group ref={right} rotation={[0, Math.PI, 0]}>
        <mesh geometry={wing} raycast={() => null}>
          <GardenMaterial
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

/** Two visitors at most, landing only on live blooms; absent in rain/night. */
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
