import GardenMaterial from "./GardenMaterial";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import type { GardenPlant as PlantData } from "../../data/gardenData";
import type { GrowthStage } from "../../data/plantGrowth";
import ModelSlot from "./ModelSlot";
import { getPlantRenderScale } from "../../data/plantAppearance";
import { Pot, Sprout } from "./GardenPrimitives";
import { buildOrganicPlant } from "./organicPlantGeometry";
import { useGardenMotion } from "./GardenMotion";

import { getPlantPersonality } from "../../data/plantPersonality";

function potColor(plant: PlantData) {
  return plant.id === "feather-fern" || plant.id === "splitleaf"
    ? "#b78d7c"
    : plant.id === "nursery-coral"
      ? "#cf947c"
      : "#d6b49a";
}

function PlantForm({
  plant,
  flowering = true,
  instanceId,
}: {
  plant: PlantData;
  flowering?: boolean;
  instanceId?: string;
}) {
  const geometry = useMemo(
    () => buildOrganicPlant(plant.id, flowering),
    [plant.id, flowering],
  );
  const foliage = useRef<Group>(null);
  const motion = useGardenMotion();
  const phase = getPlantPersonality(instanceId ?? plant.id).phase;
  const potted = plant.kind === "seedling";
  useFrame(() => {
    if (!foliage.current) return;
    const time = motion.current.time;
    const amount = motion.current.enabled
      ? plant.kind === "tree"
        ? 0.008
        : 0.018
      : 0;
    foliage.current.rotation.z = Math.sin(time * 0.82 + phase) * amount;
    foliage.current.rotation.x =
      Math.sin(time * 0.61 + phase * 1.7) * amount * 0.55;
  });
  return (
    <group>
      {potted && <Pot color={potColor(plant)} />}
      <group ref={foliage} position={[0, potted ? 0.5 : 0, 0]}>
        <mesh geometry={geometry} castShadow receiveShadow>
          <GardenMaterial
            role={
              plant.id === "coral-flowers"
                ? "cypress"
                : plant.id === "mist-pine"
                  ? "foliage"
                  : "plant"
            }
            vertexColors
            roughness={0.88}
            metalness={0}
            flatShading
          />
        </mesh>
      </group>
    </group>
  );
}

function SeedMound({ plant }: { plant: PlantData }) {
  const potted = plant.kind === "seedling";
  return (
    <group>
      {potted && (
        <Pot
          color={
            plant.id === "feather-fern" || plant.id === "splitleaf"
              ? potColor(plant)
              : "#d6b49a"
          }
        />
      )}
      <mesh
        position={[0, potted ? 0.51 : 0.07, 0]}
        scale={potted ? [0.19, 0.055, 0.16] : [0.25, 0.11, 0.21]}
        castShadow
        receiveShadow
      >
        <icosahedronGeometry args={[1, 1]} />
        <GardenMaterial color="#967a58" roughness={1} flatShading />
      </mesh>
      <mesh
        position={[0.025, potted ? 0.57 : 0.16, 0.01]}
        rotation={[0.2, 0.4, 0.3]}
        scale={[0.065, 0.035, 0.045]}
        castShadow
      >
        <icosahedronGeometry args={[1, 1]} />
        <GardenMaterial color="#d6bb88" roughness={0.95} flatShading />
      </mesh>
    </group>
  );
}

function YoungSprout({ plant }: { plant: PlantData }) {
  const potted = plant.kind === "seedling";
  return (
    <group>
      {potted && <Pot color={potColor(plant)} />}
      <group position={[0, potted ? 0.5 : 0.03, 0]}>
        <Sprout color="#9ebd83" height={plant.kind === "tree" ? 0.58 : 0.35} />
      </group>
    </group>
  );
}

export default function GardenPlant({
  plant,
  stage = "bloom",
  instanceId,
}: {
  plant: PlantData;
  stage?: GrowthStage;
  instanceId?: string;
}) {
  const personality = getPlantPersonality(instanceId ?? plant.id);
  return (
    <group scale={getPlantRenderScale(plant)}>
      <group
        rotation={[0, personality.yaw, 0]}
        scale={[personality.width, personality.height, personality.width]}
      >
        {stage === "seed" ? (
          <SeedMound plant={plant} />
        ) : stage === "sprout" ? (
          <YoungSprout plant={plant} />
        ) : stage === "mature" ? (
          <PlantForm plant={plant} flowering={false} instanceId={instanceId} />
        ) : (
          <ModelSlot model={plant.model}>
            <PlantForm plant={plant} instanceId={instanceId} />
          </ModelSlot>
        )}
      </group>
    </group>
  );
}
