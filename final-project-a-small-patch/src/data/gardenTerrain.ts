import type { Vec3 } from "./gardenTypes";
import { steppingStones } from "./gardenDecor";

export const ISLAND_EDGE = [
  1, 1.015, 0.98, 1.02, 0.97, 1.01, 1, 0.96, 1.025, 1, 0.985, 1.02, 0.98, 1.01,
  0.975, 1.02, 0.99, 1,
];
export const LAWN_RINGS = 16;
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
  let clearance = Math.min(
    boxDistance(x, z, -1.2, -1.1, 1.75, 1.4),
    boxDistance(x, z, 2.4, -0.5, 1.85, 0.85),
    boxDistance(x, z, 1.5, 2.7, 0.95, 0.35),
    boxDistance(x, z, -2, -2.72, 2.05, 0.17),
    Math.max(0, (Math.hypot((x + 2.9) / 1.85, (z - 1.75) / 1.5) - 1) * 1.5),
  );
  for (const [sx, sz, rx, rz] of steppingStones)
    clearance = Math.min(
      clearance,
      Math.max(0, Math.hypot(x - sx, z - sz) - Math.max(rx, rz) - 0.28),
    );
  const edge = smooth((1 - Math.hypot(x / 5.1, z / 3.7)) / 0.15);
  const rise =
    0.3 * bump(3.8, 1.25, 1.3, 1.5) +
    0.24 * bump(-0.45, 2.6, 1.2, 0.9) +
    0.25 * bump(0.9, -2.7, 1.25, 0.9);
  return 0.18 + Math.min(0.33, rise) * edge * smooth(clearance / 0.4);
}
export function lawnVertex(sector: number, ring: number): Vec3 {
  const i = ((sector % 18) + 18) % 18;
  const a = (i * Math.PI * 2) / 18,
    r = ring / LAWN_RINGS;
  const x = Math.cos(a) * 5.5 * ISLAND_EDGE[i] * r;
  const z = Math.sin(a) * 4 * ISLAND_EDGE[i] * r;
  return [x, moundHeight(x, z), z];
}
export function lawnTriangles(): [Vec3, Vec3, Vec3][] {
  const faces: [Vec3, Vec3, Vec3][] = [];
  for (let s = 0; s < 18; s++)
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
  const sector = Math.min(17, Math.floor((angle / (Math.PI * 2)) * 18));
  const a = lawnVertex(sector, LAWN_RINGS),
    b = lawnVertex(sector + 1, LAWN_RINGS);
  const det = a[0] * b[2] - b[0] * a[2];
  const u = (x * b[2] - b[0] * z) / det,
    v = (a[0] * z - x * a[2]) / det;
  const radial = u + v;
  if (radial >= 1 || radial < 1e-9) return 0.18;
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
  return [x, y > 0.180001 ? y : getLawnHeight(x, z), z];
}
