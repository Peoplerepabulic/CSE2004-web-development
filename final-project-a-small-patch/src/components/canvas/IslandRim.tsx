import GardenMaterial from "./GardenMaterial";
import { useLayoutEffect, useMemo, useRef } from "react";
import { CatmullRomCurve3, TubeGeometry, Vector3, Object3D } from "three";
import type { InstancedMesh } from "three";
import { lawnVertex, LAWN_RINGS } from "../../data/gardenTerrain";
import { createTuftGeometry } from "./MeadowCover";

/** Static silhouettes: three batches, no textures, lights, shadows or frame work. */
export default function IslandRim() {
  const roots = useRef<InstancedMesh>(null),
    leaves = useRef<InstancedMesh>(null),
    crystals = useRef<InstancedMesh>(null);
  const root = useMemo(
    () =>
      new TubeGeometry(
        new CatmullRomCurve3([
          new Vector3(0, 0, 0),
          new Vector3(0.07, -0.3, 0.05),
          new Vector3(-0.06, -0.72, 0.13),
          new Vector3(0.06, -1.1, 0.09),
        ]),
        7,
        0.025,
        4,
        false,
      ),
    [],
  );
  const leaf = useMemo(createTuftGeometry, []);
  useLayoutEffect(() => {
    if (!roots.current || !leaves.current || !crystals.current) return;
    const stamp = new Object3D();
    let foliage = 0;
    [0, 2, 3, 6, 7, 9, 11, 14, 16].forEach((sector, i) => {
      const point = lawnVertex(sector, LAWN_RINGS);
      stamp.position.set(point[0] * 0.99, 0.14, point[2] * 0.99);
      stamp.rotation.set(0, (sector * Math.PI) / 9, 0);
      stamp.scale.setScalar(0.65 + (i % 3) * 0.27);
      stamp.updateMatrix();
      roots.current!.setMatrixAt(i, stamp.matrix);
      if (i % 2 === 0)
        for (let j = 0; j < 3; j++) {
          stamp.position.set(
            point[0] * 1.005,
            -0.13 - j * 0.24,
            point[2] * 1.005,
          );
          stamp.rotation.set(0, sector, -1.1);
          stamp.scale.setScalar(0.72 - j * 0.12);
          stamp.updateMatrix();
          leaves.current!.setMatrixAt(foliage++, stamp.matrix);
        }
    });
    leaves.current.count = foliage;
    [
      [-5, -0.5, 0.6],
      [4.65, -0.75, 1.4],
      [0.9, -0.95, 3.5],
    ].forEach(([x, y, z], i) => {
      for (let j = 0; j < 3; j++) {
        stamp.position.set(
          x + (j - 1) * 0.12,
          y - (j % 2) * 0.09,
          z + Math.sin(j * 3) * 0.1,
        );
        stamp.rotation.set(Math.PI, 0, (j - 1) * 0.24);
        stamp.scale.set(0.08, 0.25 + (j % 2) * 0.12, 0.08);
        stamp.updateMatrix();
        crystals.current!.setMatrixAt(i * 3 + j, stamp.matrix);
      }
    });
    for (const mesh of [roots.current, leaves.current, crystals.current])
      mesh.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <>
      <instancedMesh
        ref={roots}
        args={[root, undefined, 9]}
        frustumCulled={false}
        raycast={() => null}
      >
        <GardenMaterial color="#766b4c" roughness={1} flatShading />
      </instancedMesh>
      <instancedMesh
        ref={leaves}
        args={[leaf, undefined, 15]}
        frustumCulled={false}
        raycast={() => null}
      >
        <GardenMaterial
          color="#7d966f"
          roughness={1}
          flatShading
          side={2}
          forceSinglePass
        />
      </instancedMesh>
      <instancedMesh
        ref={crystals}
        args={[undefined, undefined, 9]}
        frustumCulled={false}
        raycast={() => null}
      >
        <coneGeometry args={[1, 1, 5]} />
        <GardenMaterial role="crystal"
          color="#c4d4c5"
          emissive="#bddbcf"
          emissiveIntensity={0.1}
          roughness={0.85}
          flatShading
        />
      </instancedMesh>
    </>
  );
}
