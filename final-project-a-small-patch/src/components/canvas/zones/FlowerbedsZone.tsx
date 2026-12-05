export default function FlowerbedsZone() {
  return (
    <group>
      <mesh
        position={[-0.1, 0.025, 0.25]}
        scale={[1.75, 1, 1.35]}
        receiveShadow
      >
        <cylinderGeometry args={[1, 1.02, 0.05, 12]} />
        <meshStandardMaterial color="#8aa47b" roughness={1} flatShading />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => {
        const angle = Math.PI * (0.12 + i * 0.095);
        return (
          <mesh
            key={i}
            position={[
              Math.cos(angle) * 1.75 - 0.1,
              0.075,
              Math.sin(angle) * 1.32 + 0.25,
            ]}
            scale={[0.17, 0.09, 0.13]}
            rotation={[0, i * 0.4, 0]}
            castShadow
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={i % 2 ? "#dfd0b3" : "#d1c5af"}
              roughness={1}
              flatShading
            />
          </mesh>
        );
      })}
    </group>
  );
}
