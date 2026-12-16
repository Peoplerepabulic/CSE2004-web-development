import { Color, MathUtils } from "three";
import type { Vector4 } from "three";

type Point = [number, number, number];
type Island = 0 | 1;

/**
 * These coordinates use the default camera's horizontal axes. Positive Z
 * points toward the viewer. Use the actual lens for both play and postcards.
 * Each output packs a translation and a uniform scale for a whole island.
 */
export function placeSkyIslands(
  pine: Vector4,
  garden: Vector4,
  halfWidth: number,
  aspect: number,
  seconds: number,
  painted: number,
) {
  const wide = MathUtils.smoothstep(halfWidth, 0.29, 0.44);
  const portrait = 1 - MathUtils.smoothstep(aspect, 0.74, 1.18);
  const lift = portrait * (1 - wide);
  const small = 1 - wide;
  const cycle = seconds * 2 * Math.PI;
  // In tall views the pine sits in open sky above the blossom tree.
  pine.set(
    -Math.min(12.2, halfWidth * 29.4),
    -5 + 1.3 * small + 5.6 * lift + 0.115 * Math.sin(cycle / 19),
    -15.4 - 4 * small,
    0.58 + 0.42 * wide,
  );
  garden.set(
    Math.min(12.8, halfWidth * 31),
    -6 + 0.8 * small + 3 * lift - 3.6 * painted + 0.1 * Math.sin(cycle / 27 + 1.8),
    -15.4 - 1.8 * small,
    0.5 + 0.36 * wide,
  );
}

/** All triangles share one color buffer and one material. No textures or lights. */
export function buildSkyIslands() {
  const positions: number[] = [];
  const colors: number[] = [];
  const islands: number[] = [];
  const tint = new Color();
  let island: Island = 0;
  const face = (a: Point, b: Point, c: Point, color: string, shade = 1) => {
    positions.push(...a, ...b, ...c);
    tint.set(color).multiplyScalar(shade);
    for (let j = 0; j < 3; j++) colors.push(tint.r, tint.g, tint.b);
    islands.push(island, island, island);
  };

  function ring(
    [x, y, z]: Point,
    rx: number,
    rz: number,
    count: number,
    phase: number,
    roughness = 0.12,
  ): Point[] {
    return Array.from({ length: count }, (_, i) => {
      const angle = phase + (i * Math.PI * 2) / count;
      const radius = 1 + Math.sin(i * 8.3 + phase * 5) * roughness;
      return [x + rx * radius * Math.cos(angle), y, z + rz * radius * Math.sin(angle)];
    });
  }

  function fan(edge: Point[], tip: Point, color: string) {
    edge.forEach((a, i) => {
      const next = edge[(i + 1) % edge.length];
      face(a, next, tip, color, 0.89 + 0.19 * Math.sin(i * 2.6));
    });
  }

  function belt(top: Point[], base: Point[], color: string) {
    top.forEach((a, i) => {
      const j = (i + 1) % top.length;
      const light = 0.84 + Math.cos(2.4 * i) * 0.15;
      face(a, top[j], base[i], color, light);
      face(base[i], top[j], base[j], color, light * 0.82);
    });
  }

  function crag(phase: number) {
    const rim = ring([0, 0, 0], 2, 1.44, 10, phase);
    const turf = rim.map<Point>(([x, , z], i) => [
      x * 1.03, -0.26 + 0.08 * Math.sin(i * 3.7), z * 1.03,
    ]);
    const shelf = ring([0.09, -0.94, -0.08], 1.61, 1.16, 10, phase + 0.15, 0.2);
    shelf.forEach((point, i) => { point[1] += 0.17 * Math.sin(i * 2.2); });
    const keel = ring([-0.27, -1.71, 0.1], 0.85, 0.64, 10, phase - 0.04, 0.29);
    fan(rim, [0, 0.12, 0], "#97b58a");
    belt(rim, turf, "#71936d");
    belt(turf, shelf, "#988173");
    belt(shelf, keel, "#796c67");
    fan(keel, [island ? -0.64 : 0.12, -2.14, 0.19], "#645d5c");
  }

  function stone([x, y, z]: Point, r: number, color = "#afab91") {
    const edge = ring([x, y, z], r, 0.8 * r, 5, x);
    fan(edge, [x - r * 0.27, y + 0.85 * r, z], color);
    fan(edge, [x + r * 0.34, y - 1.1 * r, z], color);
  }

  function blades(x: number, z: number, height: number) {
    for (const lean of [-0.65, 0.09, 0.74]) {
      face(
        [x - height * 0.21, 0, z],
        [x + height * 0.21, 0, z + 0.055],
        [x + height * lean, height * (1 - 0.38 * Math.abs(lean)), z + lean * 0.13],
        lean > 0.5 ? "#78995f" : "#5d855d",
      );
    }
  }

  function fir() {
    const x = -0.3;
    const foot = ring([x, 0, -0.16], 0.15, 0.14, 5, 0.3);
    fan(foot, [x + 0.07, 1.95, -0.16], "#755942");
    // A skirt of drooping boughs and an off-centre leader on each tier.
    for (const [base, width, height, color] of [
      [0.54, 0.96, 1.43, "#487765"],
      [1.07, 0.74, 1.37, "#548669"],
      [1.63, 0.53, 1.24, "#6a986e"],
    ] as const) {
      const boughs = ring([x, base, -0.16], width, width * 0.8, 9, base, 0.16);
      boughs.forEach((point, i) => { point[1] += Math.sin(i * 4) * 0.105; });
      fan(boughs, [x + 0.12, base + height, -0.2], color);
      fan(boughs, [x, base - 0.13, -0.16], "#3d685d");
    }
  }

  function rosette(x: number, z: number, h: number, color: string) {
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.4;
      const spread = h * (0.42 + 0.065 * i);
      const dx = Math.cos(angle) * spread;
      const dz = Math.sin(angle) * spread;
      const tip: Point = [x + dx, h * (1 - i * 0.094), z + dz];
      const root: Point = [x, 0.025, z];
      const mid: Point = [x + dx * 0.49, tip[1] * 0.78, z + dz * 0.49];
      for (const side of [-1, 1]) {
        const edge: Point = [mid[0] - side * 0.27 * dz, mid[1] - h * 0.1, mid[2] + side * 0.27 * dx];
        const shade = 0.9 + side * 0.13;
        face(root, edge, mid, color, shade);
        face(mid, edge, tip, color, shade * 1.14);
      }
    }
  }

  function trailingStem(x: number, z: number, length: number) {
    let start: Point = [x, 0.02, z];
    for (let i = 1; i <= 6; i++) {
      const next: Point = [x + Math.sin(i * 1.2) * 0.07, -length * i / 6, z + 0.21];
      const side = i % 2 ? 1 : -1;
      face(start, next, [next[0] - 0.055, next[1], next[2]], "#48705a");
      face(start, next, [start[0] + 0.18 * side, next[1] - 0.08, next[2]], "#5f9360");
      start = next;
    }
  }

  crag(0.21);
  fir();
  stone([0.93, 0.1, -0.02], 0.4);
  stone([1.24, 0.05, 0.22], 0.21);
  stone([-1.36, 0.08, 0.28], 0.22);
  blades(-1.03, 0.16, 0.51);
  blades(0.65, 0.44, 0.49);
  blades(-0.33, 0.91, 0.32);
  stone([-1.65, -1.55, 0.18], 0.16, "#8b7e72");

  island = 1;
  crag(0.43);
  rosette(-0.63, 0.09, 0.92, "#89a55f");
  rosette(0.57, -0.1, 1.39, "#51896b");
  blades(-1.35, -0.21, 0.36);
  blades(1.23, 0.42, 0.46);
  stone([-0.1, 0.11, 0.77], 0.26);
  trailingStem(0.62, 1.26, 1.28);
  trailingStem(0.94, 1.13, 0.83);
  stone([1.56, -1.53, 0.17], 0.22, "#806b5a");
  stone([1.82, -1.94, 0.1], 0.13, "#867868");

  return {
    position: new Float32Array(positions),
    color: new Float32Array(colors),
    island: new Float32Array(islands),
  };
}
