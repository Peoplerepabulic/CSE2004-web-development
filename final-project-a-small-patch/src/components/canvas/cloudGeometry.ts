import { IcosahedronGeometry, Vector3 } from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// Six lobes describe one surface; they are never rendered as overlapping spheres.
const lobes = [
  [0, 0, 0, 1.2, 0.5, 0.65],
  [-0.9, -0.04, 0.06, 0.75, 0.42, 0.54],
  [0.9, -0.02, 0.03, 0.78, 0.44, 0.56],
  [-0.42, 0.29, -0.07, 0.68, 0.56, 0.54],
  [0.42, 0.32, -0.11, 0.72, 0.58, 0.56],
  [0.02, 0.12, 0.35, 0.74, 0.4, 0.5],
];
function cloudSurface(x: number, y: number, z: number) {
  let distance = Infinity;
  const softness = 0.17;
  for (const [cx, cy, cz, rx, ry, rz] of lobes) {
    const next =
      (Math.hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rz) - 1) *
      Math.min(rx, ry, rz);
    const blend = Math.max(softness - Math.abs(distance - next), 0) / softness;
    distance = Math.min(distance, next) - blend * blend * softness * 0.25;
  }
  return distance;
}

/** Radial smooth union, generated once on the CPU. 320 triangles per cloud. */
export function createCloudGeometry() {
  const source = new IcosahedronGeometry(1, 3);
  const positions = source.getAttribute("position");
  const direction = new Vector3();
  for (let i = 0; i < positions.count; i++) {
    direction.fromBufferAttribute(positions, i).normalize();
    let inside = 0,
      outside = 2.6;
    for (let step = 0; step < 18; step++) {
      const radius = (inside + outside) / 2;
      if (
        cloudSurface(
          direction.x * radius,
          direction.y * radius,
          direction.z * radius,
        ) < 0
      )
        inside = radius;
      else outside = radius;
    }
    positions.setXYZ(
      i,
      direction.x * outside,
      direction.y * outside,
      direction.z * outside,
    );
  }
  // Weld the shell before smoothing; duplicated lobe surfaces do not exist.
  source.deleteAttribute("normal");
  source.deleteAttribute("uv");
  const geometry = mergeVertices(source, 1e-5);
  source.dispose();
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
