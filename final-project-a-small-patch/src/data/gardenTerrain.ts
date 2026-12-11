import type { Vec3 } from "./gardenTypes";

export const ISLAND_EDGE = [
  1, 1.015, 0.98, 1.02, 0.97, 1.01, 1, 0.96, 1.025, 1, 0.985, 1.02, 0.98, 1.01,
  0.975, 1.02, 0.99, 1,
];
export const LAWN_RINGS = 40;
export const LAWN_SECTORS = 72;
const smooth = (n: number) => {
  const t = Math.max(0, Math.min(1, n));
  return t * t * (3 - 2 * t);
};
const boxDistance = (
  x: number,
  z: number,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
) =>
  Math.hypot(
    Math.max(0, Math.abs(x - cx) - rx),
    Math.max(0, Math.abs(z - cz) - rz),
  );
/** Broad mounds, flat foundations and a soft return to the watertight rim. */
function moundHeight(x: number, z: number) {
  const bump = (cx: number, cz: number, rx: number, rz: number) =>
    Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
  // A distinct greenhouse knoll above the low front lawn; masonry seats the
  // rigid room on the slope instead of flattening most of the island.
  const greenhouse = 1.2 * (1 - smooth(boxDistance(x, z, -1.2, -1.1, 1.25, 1.0) / 1.2));
  const nursery = 1 - smooth(boxDistance(x, z, 2.4, -0.5, 1.74, 0.8) / 0.24);
  const ridge = 0.56 * bump(0.95, -2.75, 1.35, 1.05)
    + 0.22 * bump(3.75, 1.1, 1.3, 1.35);
  const edge = smooth((1 - Math.hypot(x / 5.45, z / 3.93)) / 0.15);
  const height = Math.max(greenhouse, ridge);
  return 0.18 + (height * (1 - nursery) + 0.46 * nursery) * edge;
}
export function lawnVertex(sector: number, ring: number): Vec3 {
  const i = ((sector % LAWN_SECTORS) + LAWN_SECTORS) % LAWN_SECTORS;
  const coarse = i / (LAWN_SECTORS / ISLAND_EDGE.length);
  const a = Math.floor(coarse), b = (a + 1) % ISLAND_EDGE.length, t = coarse - a;
  const angleA = a * Math.PI * 2 / ISLAND_EDGE.length;
  const angleB = b * Math.PI * 2 / ISLAND_EDGE.length;
  const r = ring / LAWN_RINGS;
  const x = (Math.cos(angleA) * ISLAND_EDGE[a] * (1-t) + Math.cos(angleB) * ISLAND_EDGE[b] * t) * 5.5 * r;
  const z = (Math.sin(angleA) * ISLAND_EDGE[a] * (1-t) + Math.sin(angleB) * ISLAND_EDGE[b] * t) * 4 * r;
  return [x, ring === LAWN_RINGS ? 0.18 : moundHeight(x, z), z];
}
export function lawnTriangles(): [Vec3, Vec3, Vec3][] {
  const faces: [Vec3, Vec3, Vec3][] = [];
  for (let s = 0; s < LAWN_SECTORS; s++)
    for (let r = 1; r <= LAWN_RINGS; r++) {
      const a = lawnVertex(s, r - 1),
        b = lawnVertex(s + 1, r - 1),
        c = lawnVertex(s, r),
        d = lawnVertex(s + 1, r);
      if (r > 1) faces.push([a, b, d]);
      faces.push([a, d, c]);
    }
  return faces;
}
function triangleHeight(x: number, z: number, a: Vec3, b: Vec3, c: Vec3) {
  const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
  const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
  const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
  return u * a[1] + v * b[1] + (1 - u - v) * c[1];
}
/** Exact barycentric height of the rendered triangles, not an approximate sine surface. */
export function getLawnHeight(x: number, z: number) {
  if (!Number.isFinite(x + z)) return 0.18;
  const angle = (Math.atan2(z / 4, x / 5.5) + Math.PI * 2) % (Math.PI * 2);
  // Subdivisions follow the original polygon edge, so select by its barycentric ratio.
  const coarse = Math.min(17, Math.floor(angle / (Math.PI * 2) * 18));
  const first = lawnVertex(coarse * 4, LAWN_RINGS), last = lawnVertex((coarse + 1) * 4, LAWN_RINGS);
  const determinant = first[0] * last[2] - last[0] * first[2];
  const ca = (x * last[2] - last[0] * z) / determinant;
  const cb = (first[0] * z - x * first[2]) / determinant;
  const sector = coarse * 4 + Math.min(3, Math.max(0, Math.floor(cb / (ca + cb || 1) * 4)));
  const a = lawnVertex(sector, LAWN_RINGS),
    b = lawnVertex(sector + 1, LAWN_RINGS);
  const det = a[0] * b[2] - b[0] * a[2];
  const u = (x * b[2] - b[0] * z) / det,
    v = (a[0] * z - x * a[2]) / det;
  const radial = u + v;
  if (radial >= 1) return 0.18;
  if (radial < 1e-9) return moundHeight(0, 0);
  const r = Math.max(1, Math.ceil(radial * LAWN_RINGS));
  const inner = (r - 1) / LAWN_RINGS,
    outer = r / LAWN_RINGS;
  const ia = lawnVertex(sector, r - 1),
    ib = lawnVertex(sector + 1, r - 1),
    oa = lawnVertex(sector, r),
    ob = lawnVertex(sector + 1, r);
  return r > 1 && u / inner + v / outer <= 1
    ? triangleHeight(x, z, ia, ib, ob)
    : triangleHeight(x, z, ia, ob, oa);
}
/** Saved Y values remain canonical (.18 lawn / .27 nursery); only rendering adapts. */
export function visualGroundPosition([x, y, z]: Vec3): Vec3 {
  return [x, getLawnHeight(x, z) + Math.max(0, y - 0.18), z];
}
