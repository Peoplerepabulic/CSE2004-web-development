import GardenMaterial from "../GardenMaterial";
import { Beam, Pot } from "../GardenPrimitives";

export default function NurseryZone() {
  return (
    <group>
      <mesh position={[0, 0.035, 0]} receiveShadow castShadow>
        <boxGeometry args={[3.3, 0.07, 1.3]} />
        <GardenMaterial color="#dbc6a5" roughness={0.98} />
      </mesh>
      {[-0.43, -0.21, 0.01, 0.23, 0.45].map((z) => (
        <mesh key={z} position={[0, 0.077, z]} receiveShadow>
          <boxGeometry args={[3.24, 0.017, 0.18]} />
          <GardenMaterial color="#e6d4b7" roughness={1} />
        </mesh>
      ))}
      <Beam
        from={[-1.42, 0.07, -0.48]}
        to={[-1.42, 0.92, -0.48]}
        color="#b79d79"
        width={0.055}
      />
      <Beam
        from={[1.42, 0.07, -0.48]}
        to={[1.42, 0.92, -0.48]}
        color="#b79d79"
        width={0.055}
      />
      <Beam
        from={[-1.42, 0.92, -0.48]}
        to={[1.42, 0.92, -0.48]}
        color="#b79d79"
        width={0.045}
      />
      {[-0.95, 0, 0.95].map((x, i) => (
        <mesh
          key={x}
          position={[x, 0.78, -0.475]}
          rotation={[0, 0, (i - 1) * 0.08]}
          castShadow
        >
          <boxGeometry args={[0.22, 0.17, 0.025]} />
          <GardenMaterial
            color={["#d9a18b", "#a9b995", "#e1c78f"][i]}
            roughness={0.95}
          />
        </mesh>
      ))}
      <Pot position={[1.55, 0.01, 0.72]} size={0.6} color="#c48e76" />
    </group>
  );
}
