import {
  BufferGeometry,
  Color,
  CubicBezierCurve3,
  Float32BufferAttribute,
  LatheGeometry,
  Quaternion,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import type { Vec3 } from "../../data/gardenTypes";

export const UP = new Vector3(0, 1, 0);
export type Pieces = BufferGeometry[];

/** A closed, curved, flattened lathe: softly cupped surfaces with visible facets. */
export function makeLeaf(
  length: number,
  width: number,
  cup = 0.08,
  round = false,
) {
  const profile = round
    ? [
        [0, 0],
        [0.45, 0.08],
        [0.9, 0.28],
        [1, 0.52],
        [0.88, 0.78],
        [0.4, 0.96],
        [0, 1],
      ]
    : [
        [0, 0],
        [0.35, 0.17],
        [0.8, 0.38],
        [1, 0.57],
        [0.67, 0.8],
        [0.22, 0.95],
        [0, 1],
      ];
  const geometry = new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    6,
  );
  const positions = geometry.getAttribute("position");
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    positions.setXYZ(
      i,
      positions.getX(i) * width * 0.5,
      y * length,
      positions.getZ(i) * width * 0.09 + cup * y * y,
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** One merged colored mesh per plant; no material/draw-call per petal. */
export function add(
  pieces: Pieces,
  geometry: BufferGeometry,
  color: string,
  at: Vec3 = [0, 0, 0],
) {
  geometry.translate(...at);
  const surface = geometry.index ? geometry.toNonIndexed() : geometry;
  if (surface !== geometry) geometry.dispose();
  surface.deleteAttribute("uv");
  surface.computeVertexNormals();
  const tint = new Color(color);
  const colors = new Float32Array(surface.getAttribute("position").count * 3);
  for (let i = 0; i < colors.length; i += 3)
    colors.set([tint.r, tint.g, tint.b], i);
  surface.setAttribute("color", new Float32BufferAttribute(colors, 3));
  pieces.push(surface);
}

export function leaf(
  pieces: Pieces,
  at: Vec3,
  direction: Vec3,
  length: number,
  width: number,
  color: string,
  round = false,
) {
  const geometry = makeLeaf(length, width, length * 0.16, round);
  geometry.applyQuaternion(
    new Quaternion().setFromUnitVectors(
      UP,
      new Vector3(...direction).normalize(),
    ),
  );
  add(pieces, geometry, color, at);
}

export function stem(
  pieces: Pieces,
  from: Vec3,
  to: Vec3,
  radius: number,
  color = "#68845b",
  bend = 0.1,
) {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const path = new CubicBezierCurve3(
    a,
    a
      .clone()
      .lerp(b, 0.32)
      .add(new Vector3(-bend, 0, bend * 0.25)),
    a
      .clone()
      .lerp(b, 0.72)
      .add(new Vector3(bend * 0.7, 0, -bend * 0.4)),
    b,
  );
  const geometry = new TubeGeometry(path, 8, radius, 5, false);
  // Taper toward the tip without changing the Bezier centerline.
  const positions = geometry.getAttribute("position");
  for (let row = 0; row <= 8; row++) {
    const center = path.getPointAt(row / 8);
    for (let side = 0; side <= 5; side++) {
      const index = row * 6 + side;
      const point = new Vector3()
        .fromBufferAttribute(positions, index)
        .sub(center)
        .multiplyScalar(1 - (row / 8) * 0.5)
        .add(center);
      positions.setXYZ(index, point.x, point.y, point.z);
    }
  }
  add(pieces, geometry, color);
  return path;
}
