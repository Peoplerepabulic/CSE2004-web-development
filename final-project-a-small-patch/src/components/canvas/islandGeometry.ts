import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import type { Vec3 } from "../../data/gardenTypes";

import { ISLAND_EDGE, LAWN_SECTORS, lawnTriangles } from "../../data/gardenTerrain";
export { ISLAND_EDGE } from "../../data/gardenTerrain";

interface Ring {
  y: number;
  x: number;
  z: number;
  offsetX?: number;
  offsetZ?: number;
  relief?: number;
}
export const TURF_RINGS: readonly Ring[] = [
  { y: 0.18, x: 5.5, z: 4 },
  { y: 0.085, x: 5.6, z: 4.08 },
  { y: -0.24, x: 5.55, z: 4.04 },
];
export const ROCK_RINGS: readonly Ring[] = [
  // A closed, slightly enlarged upper rim is embedded 0.16 units into the turf.
  { y: -0.08, x: 5.56, z: 4.045 },
  { y: -0.95, x: 5.15, z: 3.75, offsetX: 0.06, offsetZ: -0.03, relief: 0.12 },
  { y: -2.2, x: 4.1, z: 3.05, offsetX: 0.2, offsetZ: 0.08, relief: 0.18 },
  { y: -3.3, x: 2.3, z: 1.7, offsetX: -0.25, offsetZ: 0.12, relief: 0.14 },
];
export function islandRingPoint(ring: Ring, index: number): Vec3 {
  const i = index % ISLAND_EDGE.length;
  const angle = (i * Math.PI * 2) / ISLAND_EDGE.length;
  return [
    (ring.offsetX ?? 0) + Math.cos(angle) * ring.x * ISLAND_EDGE[i],
    ring.y + Math.sin(i * 2.37) * (ring.relief ?? 0),
    (ring.offsetZ ?? 0) + Math.sin(angle) * ring.z * ISLAND_EDGE[i],
  ];
}

/** Closed, outward-wound triangle shells: no open rim or transparent seams. */
function shell(
  rings: readonly Ring[],
  top: string,
  sides: readonly (readonly string[])[],
  bottom: Vec3,
  lawn = false,
) {
  const positions: number[] = [],
    colors: number[] = [];
  const face = (a: Vec3, b: Vec3, c: Vec3, color: string) => {
    const tint = new Color(color);
    for (const point of [a, b, c]) {
      positions.push(...point);
      colors.push(tint.r, tint.g, tint.b);
    }
  };
  const count = lawn ? LAWN_SECTORS : ISLAND_EDGE.length;
  const point = (ring: Ring, index: number): Vec3 => {
    const coarse = index * ISLAND_EDGE.length / count;
    const a = islandRingPoint(ring, Math.floor(coarse));
    const b = islandRingPoint(ring, Math.floor(coarse) + 1);
    return a.map((value, axis) => value + (b[axis] - value) * (coarse % 1)) as Vec3;
  };
  for (let i = 0; i < count; i++) {
    if (!lawn)
      face(
        [0, rings[0].y, 0],
        point(rings[0], i + 1),
        point(rings[0], i),
        top,
      );
    for (let band = 0; band < rings.length - 1; band++) {
      const a = point(rings[band], i),
        b = point(rings[band], i + 1);
      const c = point(rings[band + 1], i),
        d = point(rings[band + 1], i + 1);
      const palette = sides[Math.min(band, sides.length - 1)];
      const shade = (n: number) => palette[(i + n) % palette.length];
      if (i % 2) {
        face(a, b, d, shade(0));
        face(a, d, c, shade(1));
      } else {
        face(a, b, c, shade(0));
        face(b, d, c, shade(1));
      }
    }
    face(
      point(rings.at(-1)!, i),
      point(rings.at(-1)!, i + 1),
      bottom,
      sides.at(-1)!.at(-1)!,
    );
  }
  if (lawn)
    for (const [a, b, c] of lawnTriangles()) {
      const tint = (point: Vec3) => {
        const [x, , z] = point;
        const variation =
          0.5 +
          0.25 * Math.sin(x * 1.45 + z * 0.7) +
          0.25 * Math.cos(z * 2.1 - x * 0.55);
        return new Color("#8fa77c").lerp(new Color("#b5c79a"), variation);
      };
      for (const point of [a, b, c]) {
        positions.push(...point);
        const color = tint(point);
        colors.push(color.r, color.g, color.b);
      }
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
export const createTurfGeometry = () =>
  shell(
    TURF_RINGS,
    "#9fb88b",
    [["#9fb88b", "#96ad82", "#8fa77c"]],
    [0, -0.24, 0],
    true,
  );
export const createRockGeometry = () =>
  shell(
    ROCK_RINGS,
    "#ba927b",
    [
      ["#ad866c", "#b58c72", "#a57e68"],
      ["#bcaa8d", "#c4b398", "#b6a38b"],
      ["#8c8174", "#9b8c7b", "#958675"],
    ],
    [-0.65, -3.95, 0.15],
  );
