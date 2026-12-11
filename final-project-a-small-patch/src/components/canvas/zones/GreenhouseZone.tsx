import { useMemo } from "react";
import { getLawnHeight } from "../../../data/gardenTerrain";
import { createGroundedBlock } from "../groundedGeometry";
import GardenMaterial from "../GardenMaterial";
import type { GardenModel } from "../../../data/gardenData";
import ModelSlot from "../ModelSlot";
import GreenhouseLamp from "../GreenhouseLamp";
import { Beam, GlassPanel, Pot, Sprout } from "../GardenPrimitives";

function Greenhouse() {
  const base = getLawnHeight(-1.2, -1.1);
  const foundation = useMemo(() => createGroundedBlock(-1.2, -1.1, 3.17, 2.56, base + .18), [base]);
  const steps = useMemo(() => [1.42, 1.67, 1.92, 2.17, 2.42, 2.67].map((z, i) =>
    createGroundedBlock(-1.2, z - 1.1, 1.03 + i * .025, .27, base + .13 - i * .24, -1.2, -1.1)), [base]);
  const x = 1.48;
  const z = 1.18;
  const eave = 1.85;
  const ridge = 2.7;
  return (
    <group>
      <mesh geometry={foundation} castShadow receiveShadow>
        <GardenMaterial role="stone" color="#b7ab92" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0, 0.19, 0]} receiveShadow>
        <boxGeometry args={[2.87, 0.035, 2.25]} />
        <GardenMaterial color="#ead8ba" roughness={0.95} />
      </mesh>
      {[-x, x].map((side) => (
        <group key={side}>
          {[-z, 0, z].map((depth) => (
            <Beam
              key={depth}
              from={[side, 0.18, depth]}
              to={[side, eave, depth]}
            />
          ))}
          {[0.25, 0.93, eave].map((y) => (
            <Beam key={y} from={[side, y, -z]} to={[side, y, z]} />
          ))}
          <GlassPanel
            corners={[
              [side, 0.25, -z],
              [side, eave, -z],
              [side, eave, z],
              [side, 0.25, z],
            ]}
          />
          <GlassPanel
            corners={[
              [side, eave, -z],
              [0, ridge, -z],
              [0, ridge, z],
              [side, eave, z],
            ]}
          />
        </group>
      ))}
      {[-z, 0, z].map((depth) => (
        <group key={depth}>
          <Beam from={[-x, eave, depth]} to={[0, ridge, depth]} />
          <Beam from={[0, ridge, depth]} to={[x, eave, depth]} />
        </group>
      ))}
      <Beam
        from={[0, ridge, -z - 0.09]}
        to={[0, ridge, z + 0.09]}
        width={0.09}
      />
      <Beam from={[-x, eave, -z]} to={[x, eave, -z]} />
      <Beam from={[-x, 0.93, -z]} to={[x, 0.93, -z]} />
      <Beam from={[0, 0.18, -z]} to={[0, ridge, -z]} />
      <GlassPanel
        corners={[
          [-x, 0.25, -z],
          [-x, eave, -z],
          [x, eave, -z],
          [x, 0.25, -z],
        ]}
      />
      <Beam from={[-x, eave, z]} to={[x, eave, z]} />
      {[-0.46, 0.46].map((side) => (
        <Beam
          key={side}
          from={[side, 0.18, z]}
          to={[side, eave, z]}
          color="#729480"
          width={0.085}
        />
      ))}
      <GlassPanel
        corners={[
          [-x, 0.25, z],
          [-x, eave, z],
          [-0.46, eave, z],
          [-0.46, 0.25, z],
        ]}
      />
      <GlassPanel
        corners={[
          [0.46, 0.25, z],
          [0.46, eave, z],
          [x, eave, z],
          [x, 0.25, z],
        ]}
      />
      <group position={[0.48, 0, z + 0.01]} rotation={[0, -0.3, 0]}>
        <Beam from={[0, 0.22, 0]} to={[0, 1.77, 0]} color="#729480" />
        <Beam from={[0.78, 0.22, 0]} to={[0.78, 1.77, 0]} color="#729480" />
        {[0.22, 0.95, 1.77].map((y) => (
          <Beam key={y} from={[0, y, 0]} to={[0.78, y, 0]} color="#729480" />
        ))}
        <GlassPanel
          corners={[
            [0.04, 0.26, 0],
            [0.04, 1.73, 0],
            [0.74, 1.73, 0],
            [0.74, 0.26, 0],
          ]}
        />
        <mesh position={[0.65, 0.98, 0.06]}>
          <sphereGeometry args={[0.055, 8, 6]} />
          <GardenMaterial
            color="#a48553"
            roughness={0.5}
            metalness={0.35}
          />
        </mesh>
      </group>
      {[-0.95, -0.72, -0.49].map((x, index) => (
        <mesh key={x} position={[x, 0.66, -0.15]} castShadow receiveShadow>
          <boxGeometry args={[0.215, 0.09, 1.5]} />
          <GardenMaterial
            color={index % 2 ? "#b69c78" : "#bea481"}
            roughness={0.95}
          />
        </mesh>
      ))}
      {[-0.68, 0.42].map((depth) => (
        <group key={depth}>
          <Beam
            from={[-0.92, 0.2, depth]}
            to={[-0.92, 0.64, depth]}
            color="#a98f6e"
          />
          <Pot position={[-0.72, 0.71, depth]} size={0.55} color="#ce947c" />
          <group position={[-0.72, 0.985, depth]} scale={0.65}>
            <Sprout color="#8eab80" height={0.65} />
          </group>
        </group>
      ))}
      <Pot position={[0.7, 0.21, -0.55]} size={0.88} color="#bd957b" />
      <group position={[0.7, 0.65, -0.55]}>
        <Sprout color="#6f956f" height={1.1} />
      </group>
      {/* A small used watering can stays inside the non-plantable room. */}
      <group position={[0.9, 0.21, 0.55]} rotation={[0, -0.45, 0]}>
        <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.16, 0.19, 0.32, 10]} />
          <GardenMaterial color="#91a99b" roughness={0.9} flatShading />
        </mesh>
        <mesh position={[-0.19, 0.2, 0]} rotation={[0, 0, 0.6]} castShadow>
          <cylinderGeometry args={[0.045, 0.07, 0.36, 6]} />
          <GardenMaterial color="#91a99b" roughness={0.9} flatShading />
        </mesh>
        <mesh position={[0.18, 0.2, 0]} castShadow>
          <torusGeometry args={[0.13, 0.023, 4, 12]} />
          <GardenMaterial color="#6d8d7e" roughness={0.9} flatShading />
        </mesh>
      </group>
      {steps.map((geometry, i) => (
        <mesh key={i} geometry={geometry} castShadow receiveShadow>
          <GardenMaterial role="stone" color={i % 2 ? "#c6b89d" : "#d3c3a5"} roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  );
}

export default function GreenhouseZone({
  model,
}: {
  model?: GardenModel;
} = {}) {
  return (
    <group>
      <ModelSlot model={model}>
        <Greenhouse />
      </ModelSlot>
      <GreenhouseLamp />
    </group>
  );
}
