import type { GardenPlant as PlantData, Vec3 } from "../../data/gardenData";
import type { GrowthStage } from "../../data/plantGrowth";
import ModelSlot from "./ModelSlot";
import { Beam, Leaf, Pot, Sprout } from "./GardenPrimitives";

function BlossomTree({
  color,
  flowering = true,
}: {
  color: string;
  flowering?: boolean;
}) {
  const crowns: { position: Vec3; scale: Vec3; color: string }[] = [
    { position: [0, 1.93, 0], scale: [0.77, 0.65, 0.72], color },
    {
      position: [-0.43, 1.65, 0.12],
      scale: [0.54, 0.5, 0.5],
      color: "#dfa38e",
    },
    {
      position: [0.47, 1.73, 0.03],
      scale: [0.55, 0.53, 0.5],
      color: "#e4ac95",
    },
    {
      position: [-0.1, 1.68, -0.43],
      scale: [0.55, 0.5, 0.5],
      color: "#c58679",
    },
    {
      position: [0.05, 2.32, -0.04],
      scale: [0.49, 0.4, 0.48],
      color: "#e8b39d",
    },
  ];
  return (
    <group>
      <Beam
        from={[0, 0, 0]}
        to={[0.02, 1.85, 0]}
        width={0.16}
        color="#94765b"
      />
      <Beam
        from={[0, 0.9, 0]}
        to={[-0.48, 1.7, 0.08]}
        width={0.09}
        color="#94765b"
      />
      <Beam
        from={[0, 1.12, 0]}
        to={[0.48, 1.78, 0]}
        width={0.085}
        color="#94765b"
      />
      {crowns.map((crown, i) => (
        <mesh
          key={i}
          position={crown.position}
          scale={crown.scale}
          castShadow
          receiveShadow
        >
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            color={
              flowering
                ? crown.color
                : ["#82a274", "#98b17e", "#a5bc87", "#78956a", "#b1c58d"][i]
            }
            roughness={0.98}
            flatShading
          />
        </mesh>
      ))}
      {flowering &&
        [
          [0.3, 2.02, 0.6],
          [-0.42, 1.86, 0.48],
          [0.64, 1.9, 0.24],
          [-0.14, 2.46, 0.23],
          [0.18, 1.54, 0.65],
        ].map((p, i) => (
          <mesh key={i} position={p as Vec3} scale={[0.1, 0.08, 0.1]}>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#f8d7ba" roughness={1} flatShading />
          </mesh>
        ))}
      <Leaf
        position={[-0.13, 0.2, 0.08]}
        rotation={[0.3, 0, 0.6]}
        color="#78976b"
      />
      <Leaf
        position={[0.16, 0.15, -0.1]}
        rotation={[0.3, 1, -0.7]}
        color="#8ca77a"
      />
    </group>
  );
}

function FlowerCluster({
  color,
  spires,
  flowering = true,
}: {
  color: string;
  spires: boolean;
  flowering?: boolean;
}) {
  const stems: [number, number, number][] = [
    [-0.28, 0.04, 0.66],
    [0.05, -0.2, 0.9],
    [0.3, 0.06, 0.75],
    [-0.07, 0.25, 0.58],
    [-0.19, -0.25, 0.77],
  ];
  return (
    <group>
      {stems.map(([x, z, height], i) => (
        <group
          key={i}
          position={[x, 0, z]}
          rotation={[0, i * 1.1, (i - 2) * 0.035]}
        >
          <mesh position={[0, height / 2, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.033, height, 5]} />
            <meshStandardMaterial color="#718c65" roughness={1} />
          </mesh>
          <Leaf
            position={[-0.1, height * 0.36, 0]}
            rotation={[0.2, 0, 0.75]}
            size={0.57}
          />
          <Leaf
            position={[0.1, height * 0.57, 0.02]}
            rotation={[-0.4, 0.6, -0.8]}
            size={0.6}
            color="#8fa87b"
          />
          {!flowering ? (
            <group>
              <Leaf
                position={[0.09, height * 0.78, 0]}
                rotation={[0.1, 1, -0.6]}
                size={0.65}
                color="#8aa979"
              />
              <mesh
                position={[0, height + 0.045, 0]}
                scale={[0.065, spires ? 0.17 : 0.1, 0.065]}
                castShadow
              >
                <icosahedronGeometry args={[1, 0]} />
                <meshStandardMaterial
                  color="#a5b97c"
                  roughness={0.95}
                  flatShading
                />
              </mesh>
            </group>
          ) : spires ? (
            <group position={[0, height, 0]}>
              {[0, 1, 2, 3].map((tier) => (
                <mesh
                  key={tier}
                  position={[0, tier * 0.12, 0]}
                  scale={[0.12 - tier * 0.018, 0.13, 0.12 - tier * 0.018]}
                  rotation={[0, tier * 0.5, 0]}
                  castShadow
                >
                  <icosahedronGeometry args={[1, 0]} />
                  <meshStandardMaterial
                    color={tier % 2 ? "#beb1d7" : color}
                    roughness={0.95}
                    flatShading
                  />
                </mesh>
              ))}
            </group>
          ) : (
            <group position={[0, height, 0]} rotation={[0.13, 0, 0.12]}>
              {Array.from({ length: 7 }, (_, petal) => {
                const angle = (petal * Math.PI * 2) / 7;
                return (
                  <mesh
                    key={petal}
                    position={[
                      Math.cos(angle) * 0.14,
                      0,
                      Math.sin(angle) * 0.14,
                    ]}
                    rotation={[0, -angle, 0]}
                    scale={[0.14, 0.045, 0.08]}
                    castShadow
                  >
                    <octahedronGeometry args={[1, 1]} />
                    <meshStandardMaterial
                      color={color}
                      roughness={0.9}
                      flatShading
                    />
                  </mesh>
                );
              })}
              <mesh position={[0, 0.035, 0]} castShadow>
                <sphereGeometry args={[0.09, 8, 5]} />
                <meshStandardMaterial
                  color="#a67b4b"
                  roughness={1}
                  flatShading
                />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

function PlantForm({
  plant,
  flowering = true,
}: {
  plant: PlantData;
  flowering?: boolean;
}) {
  if (plant.kind === "tree")
    return <BlossomTree color={plant.color} flowering={flowering} />;
  if (plant.kind === "seedling") {
    return (
      <group>
        <Pot color={plant.id.includes("coral") ? "#cf947c" : "#d6b49a"} />
        <group position={[0, 0.5, 0]}>
          <Sprout
            color={flowering ? plant.color : "#80a477"}
            height={flowering ? 0.6 : 0.48}
          />
          {flowering && (
            <group position={[0.12, 0, -0.06]} rotation={[0, 1, -0.2]}>
              <Sprout color="#8caa82" height={0.38} />
            </group>
          )}
        </group>
      </group>
    );
  }
  return (
    <FlowerCluster
      color={plant.color}
      spires={plant.id === "violet-flowers"}
      flowering={flowering}
    />
  );
}

function SeedMound({ potted }: { potted: boolean }) {
  return (
    <group>
      {potted && <Pot color="#d6b49a" />}
      <mesh
        position={[0, potted ? 0.51 : 0.07, 0]}
        scale={potted ? [0.19, 0.055, 0.16] : [0.25, 0.11, 0.21]}
        castShadow
        receiveShadow
      >
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#967a58" roughness={1} flatShading />
      </mesh>
      <mesh
        position={[0.025, potted ? 0.57 : 0.16, 0.01]}
        rotation={[0.2, 0.4, 0.3]}
        scale={[0.065, 0.035, 0.045]}
        castShadow
      >
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#d6bb88" roughness={0.95} flatShading />
      </mesh>
    </group>
  );
}

function YoungSprout({ plant }: { plant: PlantData }) {
  const potted = plant.kind === "seedling";
  return (
    <group>
      {potted && (
        <Pot color={plant.id.includes("coral") ? "#cf947c" : "#d6b49a"} />
      )}
      <group position={[0, potted ? 0.5 : 0.03, 0]}>
        <Sprout color="#9ebd83" height={plant.kind === "tree" ? 0.58 : 0.35} />
      </group>
    </group>
  );
}

export default function GardenPlant({
  plant,
  stage = "bloom",
}: {
  plant: PlantData;
  stage?: GrowthStage;
}) {
  return (
    <group scale={plant.kind === "seedling" ? plant.scale * 1.6 : plant.scale}>
      {stage === "seed" ? (
        <SeedMound potted={plant.kind === "seedling"} />
      ) : stage === "sprout" ? (
        <YoungSprout plant={plant} />
      ) : stage === "mature" ? (
        <PlantForm plant={plant} flowering={false} />
      ) : (
        <ModelSlot model={plant.model}>
          <PlantForm plant={plant} />
        </ModelSlot>
      )}
    </group>
  );
}
