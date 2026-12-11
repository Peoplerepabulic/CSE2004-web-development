import { getLawnHeight } from "../../../data/gardenTerrain";
import GardenMaterial from "../GardenMaterial";
import type { GardenModel } from "../../../data/gardenData";
import ModelSlot from "../ModelSlot";
import { Beam, Leaf } from "../GardenPrimitives";

function WelcomeMarker() {
  const base = getLawnHeight(1.5, 2.7);
  const signY = getLawnHeight(1.93, 2.7) - base;
  const mailY = getLawnHeight(.9, 2.52) - base;
  return (
    <group>
      <Beam
        from={[0.43, signY - .09, 0]}
        to={[0.43, signY + 1.04, 0]}
        width={0.105}
        color="#a78b68"
      />
      <group position={[0.43, signY + 0.95, 0]} rotation={[0, -0.15, -0.025]}>
        <mesh castShadow>
          <boxGeometry args={[0.98, 0.42, 0.09]} />
          <GardenMaterial color="#deb28a" roughness={0.94} />
        </mesh>
        <mesh position={[0, 0, 0.051]}>
          <boxGeometry args={[0.81, 0.29, 0.018]} />
          <GardenMaterial color="#edcf9f" roughness={1} />
        </mesh>
        <Leaf
          position={[0.03, 0.025, 0.09]}
          rotation={[0, 0, -0.55]}
          size={0.43}
          color="#799475"
        />
        <group
          position={[0, 0, -0.052]}
          rotation={[0, Math.PI, 0]}

        >
          <mesh position={[0, 0, 0.003]}>
            <boxGeometry args={[0.81, 0.29, 0.006]} />
            <GardenMaterial color="#edcf9f" roughness={1} />
          </mesh>
          <Leaf
            position={[0.03, 0.025, 0.01]}
            rotation={[0, 0, -0.55]}
            size={0.43}
            color="#799475"
          />
          <Beam
            from={[-0.12, -0.12, 0]}
            to={[0.12, 0.12, 0]}
            width={0.018}
            color="#799475"
          />
        </group>
        <Beam
          from={[-0.12, -0.12, 0.09]}
          to={[0.12, 0.12, 0.09]}
          width={0.018}
          color="#789371"
        />
      </group>
      <group position={[-0.6, mailY, -0.18]} rotation={[0, -0.15, 0]}>
        <Beam from={[0, -.09, 0]} to={[0, 0.83, 0]} width={0.09} color="#a98d6b" />
        <mesh position={[0, 0.92, 0]} castShadow>
          <boxGeometry args={[0.46, 0.29, 0.57]} />
          <GardenMaterial color="#b77f72" roughness={0.86} />
        </mesh>
        <mesh position={[0, 1.06, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry
            args={[0.23, 0.23, 0.57, 8, 1, false, 0, Math.PI]}
          />
          <GardenMaterial color="#cd9682" roughness={0.88} flatShading />
        </mesh>
        <mesh position={[0, 0.965, 0.291]}>
          <boxGeometry args={[0.24, 0.022, 0.012]} />
          <GardenMaterial color="#795e54" roughness={1} />
        </mesh>
        <Beam
          from={[0.25, 0.92, 0]}
          to={[0.25, 1.27, 0]}
          width={0.025}
          color="#a5b599"
        />
        <mesh position={[0.34, 1.24, 0]} castShadow>
          <boxGeometry args={[0.2, 0.12, 0.04]} />
          <GardenMaterial color="#92a98b" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}

export default function WelcomeZone({
  model,
}: {
  model?: GardenModel;
} = {}) {
  return (
    <group>
      <ModelSlot model={model}>
        <WelcomeMarker />
      </ModelSlot>
    </group>
  );
}
