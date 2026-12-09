import { visualGroundPosition } from "../../data/gardenTerrain";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Object3D } from "three";
import type { InstancedMesh } from "three";
import { useGardenStore } from "../../store/useGardenStore";
import { getPlantFootprint, MAX_PLANTS } from "../../data/gardenEditing";

/** Soft root contact in one draw call, without another light or shadow pass. */
export default function PlantContactShadows() {
  const plants = useGardenStore((state) => state.placements);
  const mesh = useRef<InstancedMesh>(null);
  const stamp = useMemo(() => new Object3D(), []);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    mesh.current.count = plants.length;
    plants.forEach((plant, index) => {
      const radius =
        getPlantFootprint(plant.plantId) * (plant.growth < 0.2 ? 0.5 : 0.85);
      stamp.position.set(
        plant.position[0],
        visualGroundPosition(plant.position)[1] + 0.013,
        plant.position[2],
      );
      stamp.rotation.set(-Math.PI / 2, 0, 0);
      stamp.scale.set(radius * 2, radius * 2, 1);
      stamp.updateMatrix();
      mesh.current!.setMatrixAt(index, stamp.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [plants, stamp]);
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, MAX_PLANTS]}
      frustumCulled={false}
      raycast={() => null}
    >
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-1}
        vertexShader={`varying vec2 vUv; void main() { vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0); }`}
        fragmentShader={`varying vec2 vUv; void main() { float d=length((vUv-0.5)*2.0); float shade=1.0-smoothstep(0.08,1.0,d); gl_FragColor=vec4(0.16,0.23,0.16,shade*0.19); }`}
      />
    </instancedMesh>
  );
}
