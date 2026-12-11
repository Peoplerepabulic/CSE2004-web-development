import GardenMaterial from "../GardenMaterial";
import { useMemo } from "react";
import { BufferGeometry, Float32BufferAttribute } from "three";
import { getLawnHeight, lawnTriangles } from "../../../data/gardenTerrain";
export default function FlowerbedsZone() {
  const base = getLawnHeight(-2.8, 1.5);
  const bed = useMemo(() => {
    // Reuse the exact lawn triangles; a broad cylinder cap bridges slopes and hovers.
    const geometry = new BufferGeometry();
    const vertices: number[] = [];
    for (const face of lawnTriangles()) {
      const x = face.reduce((v,p) => v+p[0],0)/3, z = face.reduce((v,p) => v+p[2],0)/3;
      if (Math.hypot((x+2.9)/1.75,(z-1.75)/1.35)>1) continue;
      for (const point of face) vertices.push(point[0]+2.8,point[1]-base+.006,point[2]-1.5);
    }
    geometry.setAttribute("position", new Float32BufferAttribute(vertices,3));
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
            <GardenMaterial role="stone"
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
