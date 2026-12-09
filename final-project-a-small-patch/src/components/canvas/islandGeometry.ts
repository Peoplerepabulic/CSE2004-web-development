import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import type { Vec3 } from "../../data/gardenTypes";

// Both shells use the exact same angular origin and irregular perimeter.
export const ISLAND_EDGE = [
  1, 1.015, 0.98, 1.02, 0.97, 1.01, 1, 0.96, 1.025, 1, 0.985, 1.02, 0.98, 1.01,
  0.975, 1.02, 0.99, 1,
];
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
  sides: readonly string[],
  bottom: Vec3,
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
  const count = ISLAND_EDGE.length;
  for (let i = 0; i < count; i++) {
    face(
      [0, rings[0].y, 0],
      islandRingPoint(rings[0], i + 1),
      islandRingPoint(rings[0], i),
      top,
    );
    for (let band = 0; band < rings.length - 1; band++) {
      const a = islandRingPoint(rings[band], i),
        b = islandRingPoint(rings[band], i + 1);
      const c = islandRingPoint(rings[band + 1], i),
        d = islandRingPoint(rings[band + 1], i + 1);
      const shade = (n: number) => sides[(i + band * 2 + n) % sides.length];
      if (i % 2) {
        face(a, b, d, shade(0));
        face(a, d, c, shade(1));
      } else {
        face(a, b, c, shade(0));
        face(b, d, c, shade(1));
      }
    }
    face(
      islandRingPoint(rings.at(-1)!, i),
      islandRingPoint(rings.at(-1)!, i + 1),
      bottom,
      sides.at(-1)!,
    );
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
    ["#9fb88b", "#96ad82", "#8fa77c"],
    [0, -0.24, 0],
  );
export const createRockGeometry = () =>
  shell(
    ROCK_RINGS,
    "#ba927b",
    ["#ba927b", "#c69c7f", "#d2ab8a", "#b68c77", "#c39a80", "#a98573"],
    [-0.65, -3.95, 0.15],
  );
