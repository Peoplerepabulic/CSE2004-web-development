import GardenMaterial from "../GardenMaterial";
import { useMemo } from "react";
import { CylinderGeometry } from "three";
import { getLawnHeight } from "../../../data/gardenTerrain";
export default function FlowerbedsZone() {
  const base = getLawnHeight(-2.8, 1.5);
  const bed = useMemo(() => {
    const geometry = new CylinderGeometry(1, 1.02, 0.05, 24, 3);
    geometry.scale(1.75, 1, 1.35);
    const p = geometry.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - 0.1, z = p.getZ(i) + 0.25;
      p.setXYZ(i, x, p.getY(i) + 0.025 + getLawnHeight(x - 2.8, z + 1.5) - base, z);
    }
    geometry.computeVertexNormals();
    return geometry;
  }, [base]);
  return (
    <group>
      <mesh
        geometry={bed}
        receiveShadow
      >
        <GardenMaterial role="ground" color="#8aa47b" roughness={1} flatShading />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => {
        const angle = Math.PI * (0.12 + i * 0.095);
        return (
          <mesh
            key={i}
            position={[
              Math.cos(angle) * 1.75 - 0.1,
              0.075 + getLawnHeight(Math.cos(angle) * 1.75 - 2.9, Math.sin(angle) * 1.32 + 1.75) - base,
              Math.sin(angle) * 1.32 + 0.25,
            ]}
            scale={[0.17, 0.09, 0.13]}
            rotation={[0, i * 0.4, 0]}
            castShadow
          >
            <dodecahedronGeometry args={[1, 0]} />
            <GardenMaterial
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
