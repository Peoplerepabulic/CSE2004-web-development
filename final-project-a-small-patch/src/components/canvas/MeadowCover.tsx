import { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Object3D,
  Color,
  DoubleSide,
} from "three";
import type { InstancedMesh } from "three";
import { useGardenStore } from "../../store/useGardenStore";
import {
  getLawnHeight,
  lawnVertex,
  LAWN_RINGS,
} from "../../data/gardenTerrain";
import { getPlantFootprint } from "../../data/gardenEditing";
import { steppingStones } from "../../data/gardenDecor";
import { isWaterfallMouth } from "./waterfallGeometry";

export function createTuftGeometry() {
  const vertices: number[] = [];
  for (let blade = 0; blade < 3; blade++) {
    const angle = (blade * Math.PI) / 3;
    const dx = Math.cos(angle) * 0.055,
      dz = Math.sin(angle) * 0.055;
    vertices.push(
      -dx,
      0,
      -dz,
      dx,
      0,
      dz,
      dx * 0.6,
      0.19 + blade * 0.035,
      dz * 0.6,
    );
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}
const fraction = (n: number) => n - Math.floor(n);
const random = (i: number, k: number) =>
  fraction(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453);
/** Grass and flower heads use two draw calls, including the uneven rim silhouette. */
export default function MeadowCover() {
  const placements = useGardenStore((state) => state.placements);
  const layout = placements
    .map((p) => `${p.id}:${p.position[0]}:${p.position[2]}`)
    .join("|");
  const compact = useThree((state) => state.size.width <= 700);
  const grass = useRef<InstancedMesh>(null),
    flowers = useRef<InstancedMesh>(null);
  const geometry = useMemo(createTuftGeometry, []);
  const sites = useMemo(() => {
    const result: {
      x: number;
      z: number;
      size: number;
      yaw: number;
      flower: boolean;
    }[] = [];
    const wanted = compact ? 125 : 220;
    for (let i = 1; i < 2500 && result.length < wanted; i++) {
      const x = (random(i, 1) * 2 - 1) * 5.2,
        z = (random(i, 2) * 2 - 1) * 3.8;
      if (Math.hypot(x / 5.1, z / 3.65) > 0.98) continue;
      if (isWaterfallMouth(x, z)) continue;
      if (Math.abs(x + 1.2) < 1.8 && Math.abs(z + 1.1) < 1.45) continue;
      if (Math.abs(x - 2.4) < 1.85 && Math.abs(z + 0.5) < 0.85) continue;
      const pathDistance = Math.min(
        ...steppingStones.map(([px, pz, r]) => Math.hypot(x - px, z - pz) - r),
      );
      if (pathDistance < 0.07) continue;
      if (
        placements.some(
          (p) =>
            Math.hypot(x - p.position[0], z - p.position[2]) <
            getPlantFootprint(p.plantId) + 0.12,
        )
      )
        continue;
      const clustered =
        pathDistance < 0.65 ||
        Math.hypot(x + 3.1, z - 0.9) < 2.1 ||
        (z < 0.6 && x < 0.7);
      if (!clustered && random(i, 3) > 0.34) continue;
      result.push({
        x,
        z,
        size: 0.55 + random(i, 4) * 0.65,
        yaw: random(i, 5) * Math.PI * 2,
        flower: clustered && random(i, 6) > 0.8,
      });
    }
    // Rooted just inside the exact polygon edge; blades lean beyond its outline.
    for (let i = 0; i < (compact ? 32 : 52); i++) {
      const sector = (i * 18) / (compact ? 32 : 52),
        a = lawnVertex(Math.floor(sector), LAWN_RINGS),
        b = lawnVertex(Math.floor(sector) + 1, LAWN_RINGS),
        t = sector % 1;
      result.push({
        x: (a[0] + (b[0] - a[0]) * t) * 0.985,
        z: (a[2] + (b[2] - a[2]) * t) * 0.985,
        size: 0.8 + random(i, 7) * 0.7,
        yaw: sector,
        flower: false,
      });
    }
    return result.filter((site) => !isWaterfallMouth(site.x, site.z));
  }, [layout, compact]);
  useLayoutEffect(() => {
    if (!grass.current || !flowers.current) return;
    const stamp = new Object3D(),
      color = new Color();
    let bloom = 0;
    grass.current.count = sites.length;
    sites.forEach((site, i) => {
      stamp.position.set(site.x, getLawnHeight(site.x, site.z) - 0.008, site.z);
      stamp.rotation.set(0, site.yaw, 0);
      stamp.scale.setScalar(site.size);
      stamp.updateMatrix();
      grass.current!.setMatrixAt(i, stamp.matrix);
      grass.current!.setColorAt(
        i,
        color.set(
          i % 3 === 0 ? "#849e70" : i % 3 === 1 ? "#738b61" : "#a6b987",
        ),
      );
      if (site.flower) {
        stamp.position.y += 0.17 * site.size;
        stamp.scale.set(0.032, 0.026, 0.032);
        stamp.updateMatrix();
        flowers.current!.setMatrixAt(bloom, stamp.matrix);
        flowers.current!.setColorAt(
          bloom,
          color.set(i % 2 ? "#e2c5a1" : "#d9dcb7"),
        );
        bloom++;
      }
    });
    flowers.current.count = bloom;
    for (const mesh of [grass.current, flowers.current]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }, [sites]);
  return (
    <>
      <instancedMesh
        ref={grass}
        geometry={geometry}
        args={[undefined, undefined, 280]}
        frustumCulled={false}
        raycast={() => null}
      >
        <meshStandardMaterial
          roughness={1}
          flatShading
          side={DoubleSide}
          forceSinglePass
        />
      </instancedMesh>
      <instancedMesh
        ref={flowers}
        args={[undefined, undefined, 80]}
        frustumCulled={false}
        raycast={() => null}
      >
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={1} flatShading />
      </instancedMesh>
    </>
  );
}
