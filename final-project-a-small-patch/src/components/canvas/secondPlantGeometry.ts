import {
  BufferGeometry,
  CatmullRomCurve3,
  CubicBezierCurve3,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LineCurve3,
  Matrix4,
  Path,
  Quaternion,
  Shape,
  TetrahedronGeometry,
  TubeGeometry,
  Vector3,
  type Curve,
} from "three";
import type { Vec3 } from "../../data/gardenTypes";
import { UP, add, leaf, stem, type Pieces } from "./plantGeometryPrimitives";

const PINE = ["#78968e", "#8ca68b", "#617f76", "#9aaf92"];
const SAGE = ["#8ca68b", "#71917b", "#9ab198", "#7f9b7b"];

/** Eight closed facets keep narrow needles and broad petals visible from either side. */
function foldedKite(length: number, width: number, fold: number) {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(
      [
        0, 0, 0,
        -width / 2, length * 0.47, length * 0.055,
        0, length, length * 0.12,
        width / 2, length * 0.47, length * 0.055,
        0, length * 0.46, fold + length * 0.055,
        0, length * 0.46, -fold * 0.45 + length * 0.055,
      ],
      3,
    ),
  );
  geometry.setIndex([
    0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0,
    0, 1, 5, 1, 2, 5, 2, 3, 5, 3, 0, 5,
  ]);
  return geometry;
}

function taperedBranch(
  pieces: Pieces,
  path: Curve<Vector3>,
  radius: number,
  tint: string,
  segments = 6,
) {
  const geometry = new TubeGeometry(path, segments, radius, 5, false);
  const positions = geometry.getAttribute("position");
  for (let row = 0; row <= segments; row++) {
    const t = row / segments;
    const center = path.getPointAt(t);
    for (let side = 0; side <= 5; side++) {
      const index = row * 6 + side;
      const point = new Vector3()
        .fromBufferAttribute(positions, index)
        .sub(center)
        .multiplyScalar(1 - t * 0.65)
        .add(center);
      positions.setXYZ(index, point.x, point.y, point.z);
    }
  }
  add(pieces, geometry, tint);
}

function needleTuft(
  pieces: Pieces,
  at: Vector3,
  outward: Vector3,
  size: number,
  seed: number,
  full: boolean,
) {
  const side = new Vector3(-outward.z, 0, outward.x);
  const count = full ? 13 : 9;
  for (let i = 0; i < count; i++) {
    const fan = (i / (count - 1) - 0.5) * 1.9;
    const direction = outward.clone().multiplyScalar(0.6 + (i % 3) * 0.2);
    direction.addScaledVector(side, fan);
    direction.y = 0.45 + ((i * 3 + seed) % 7) * 0.11;
    const needle = foldedKite(
      size * (0.8 + ((i + seed) % 4) * 0.09),
      size * 0.2,
      size * 0.025,
    );
    needle.applyQuaternion(new Quaternion().setFromUnitVectors(UP, direction.normalize()));
    add(pieces, needle, PINE[(i + seed) % PINE.length], at.toArray() as Vec3);
  }
}

/** Open, uneven branch pads preserve the approved pine's bonsai-like silhouette. */
export function mistPine(pieces: Pieces, full: boolean) {
  const trunk = new CatmullRomCurve3([
    new Vector3(0, 0, 0),
    new Vector3(0.12, 0.58, 0.025),
    new Vector3(-0.015, 1.03, 0),
    new Vector3(0.14, 1.46, -0.025),
    new Vector3(0.065, 1.88, 0.015),
    new Vector3(0.14, 2.25, -0.005),
    new Vector3(0.1, 2.43, 0.01),
  ]);
  taperedBranch(pieces, trunk, 0.095, "#9b8b76", 12);
  const branches = [
    [0.19, 2.9, 0.63],
    [0.29, 0.15, 0.58],
    [0.43, 3.65, 0.55],
    [0.5, 1.3, 0.44],
    [0.62, -0.25, 0.47],
    [0.72, 2.8, 0.39],
    [0.84, 0.65, 0.32],
    [0.92, 3.7, 0.23],
  ];
  branches.forEach(([t, angle, reach], i) => {
    if (!full && (i === 3 || i === 7)) return;
    const start = trunk.getPointAt(t);
    const radial = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const tip = start.clone().addScaledVector(radial, reach).add(new Vector3(0, 0.14, 0));
    const path = new CubicBezierCurve3(
      start,
      start.clone().addScaledVector(radial, reach * 0.35).add(new Vector3(0, 0.04, 0)),
      tip.clone().addScaledVector(radial, -0.17).add(new Vector3(0, -0.07, 0)),
      tip,
    );
    taperedBranch(pieces, path, 0.032 - t * 0.012, "#9d8e79");
    needleTuft(pieces, tip, radial, 0.38 - t * 0.085, i, full);
    const joint = path.getPointAt(0.58);
    const forkDirection = radial.clone().applyAxisAngle(UP, i % 2 ? 0.7 : -0.7);
    const forkTip = joint.clone().addScaledVector(forkDirection, reach * 0.32).add(new Vector3(0, 0.09, 0));
    stem(pieces, joint.toArray() as Vec3, forkTip.toArray() as Vec3, 0.012, "#9d8e79", 0.025);
    needleTuft(pieces, forkTip, forkDirection, 0.31 - t * 0.045, i + 2, full);
    if (full) {
      needleTuft(pieces, path.getPointAt(0.4), radial, 0.25 - t * 0.035, i + 1, true);
    }
  });
  needleTuft(pieces, trunk.getPointAt(1), new Vector3(0.15, 0.8, 0.03), 0.33, 3, full);
}

/** Six outline corners and a shallow fold give a rounded petal without smooth shading. */
function roundedPetal(length: number, width: number) {
  const outline = [
    [0, 0], [-width * 0.5, length * 0.36],
    [-width * 0.36, length * 0.83], [0, length],
    [width * 0.36, length * 0.83], [width * 0.5, length * 0.36],
  ];
  const positions = outline.flatMap(([x, y]) => [x, y, length * 0.05 * y / length]);
  positions.push(0, length * 0.48, length * 0.105, 0, length * 0.48, -length * 0.035);
  const indices: number[] = [];
  for (let i = 0; i < outline.length; i++) {
    const next = (i + 1) % outline.length;
    indices.push(i, 6, next, i, next, 7);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  return geometry;
}

function hydrangeaFloret(pieces: Pieces, at: Vector3, normal: Vector3, size: number, tint: string, twist: number) {
  const orientation = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal);
  for (let i = 0; i < 4; i++) {
    const petal = roundedPetal(size, size * 1.08);
    petal.translate(0, -size * 0.03, 0);
    petal.rotateZ(i * Math.PI / 2 + twist);
    petal.applyQuaternion(orientation);
    add(pieces, petal, tint, at.toArray() as Vec3);
  }
  add(pieces, new TetrahedronGeometry(size * 0.09), "#d8d6ba", at.clone().addScaledVector(normal, size * 0.1).toArray() as Vec3);
}

export function duskHydrangea(pieces: Pieces, full: boolean) {
  const heads: [Vec3, number, number, string[]][] = [
    [[-0.24, 1.06, 0.09], 0.235, 25, ["#9cabbc", "#b3bdcc", "#a7b7c8"]],
    [[0.12, 1.3, -0.13], 0.24, 25, ["#a49acb", "#beb3d3", "#b4a8c9"]],
    [[0.25, 0.9, 0.2], 0.22, 23, ["#b6a9c9", "#a49acb", "#c0b6cf"]],
    [[-0.025, 0.72, -0.24], 0.145, 11, ["#9cabbc", "#abbac5", "#b3bdcc"]],
  ];
  heads.forEach(([position, radius, count, colors], index) => {
    const center = new Vector3(...position);
    const branch = stem(pieces, [index * 0.018 - 0.03, 0, 0], position, 0.023, "#7b906d", index % 2 ? -0.08 : 0.07);
    for (let pair = 0; pair < 2; pair++) {
      const at = branch.getPointAt(0.31 + pair * 0.24);
      const angle = index * 2.18 + pair * 1.1;
      for (const side of [-1, 1]) {
        const direction: Vec3 = [Math.cos(angle) * side, 0.45, Math.sin(angle) * side];
        leaf(pieces, at.toArray() as Vec3, direction, 0.3 - pair * 0.04, 0.19, SAGE[(index + pair) % SAGE.length]);
      }
    }
    // Individual florets cover a rounded head. No solid ball or transparent petal cards.
    const floretCount = full ? count : 9;
    const headRadius = full ? radius : radius * 0.35;
    for (let i = 0; i < floretCount; i++) {
      const y = 1 - 2 * (i + 0.5) / floretCount;
      const around = Math.sqrt(1 - y * y);
      const a = i * 2.399963 + index * 0.7;
      const normal = new Vector3(Math.cos(a) * around, y, Math.sin(a) * around);
      const at = center.clone().addScaledVector(normal, headRadius);
      if (full) {
        hydrangeaFloret(pieces, at, normal, radius * 0.48, colors[i % colors.length], a * 0.4);
      } else {
        // Every bud grows from a short pedicel joined to the main stem tip.
        add(
          pieces,
          new TubeGeometry(new LineCurve3(center, at), 2, 0.005, 3, false),
          "#8da17e",
        );
        const bud = foldedKite(0.065, 0.05, 0.017);
        bud.applyQuaternion(new Quaternion().setFromUnitVectors(UP, normal));
        add(pieces, bud, i % 2 ? "#aebc9b" : "#93aa91", at.toArray() as Vec3);
      }
    }
  });
}

/** A thin solid leaf: edge splits and inner openings are actual geometry, not alpha. */
export function makeSplitLeaf(length: number, width: number, fenestrated = true) {
  const outline = [
    [0, 0], [-0.18, -0.055], [-0.37, 0.015], [-0.49, 0.16],
    [-0.47, 0.3], [-0.25, 0.235], [-0.2, 0.285],
    [-0.425, 0.41], [-0.365, 0.56], [-0.2, 0.435], [-0.155, 0.485],
    [-0.31, 0.68], [-0.23, 0.8], [-0.12, 0.635], [-0.085, 0.68],
    [-0.15, 0.91], [0, 1], [0.17, 0.89],
    [0.095, 0.68], [0.125, 0.625], [0.25, 0.79], [0.33, 0.66],
    [0.165, 0.485], [0.21, 0.43], [0.39, 0.545], [0.45, 0.39],
    [0.21, 0.28], [0.25, 0.225], [0.49, 0.285], [0.5, 0.145],
    [0.35, 0.01], [0.17, -0.05],
  ];
  const shape = new Shape();
  shape.moveTo(outline[0][0] * width, outline[0][1] * length);
  for (const [x, y] of outline.slice(1)) shape.lineTo(x * width, y * length);
  shape.closePath();
  if (fenestrated) {
    const opening = new Path();
    for (let i = 0; i < 8; i++) {
      const angle = i / 8 * Math.PI * 2;
      const x = (0.08 + Math.cos(angle) * 0.026) * width;
      const y = (0.32 + Math.sin(angle) * 0.055) * length;
      if (i === 0) opening.moveTo(x, y);
      else opening.lineTo(x, y);
    }
    opening.closePath();
    shape.holes.push(opening);
  }
  const geometry = new ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: false, steps: 1, curveSegments: 1 });
  const points = geometry.getAttribute("position");
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i) / width;
    const y = points.getY(i) / length;
    const fold = (1 - Math.abs(x) * 1.7) * Math.sin(Math.max(0, y) * Math.PI) * length * 0.065;
    points.setZ(i, points.getZ(i) + fold + length * 0.09 * y * y);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function splitleaf(pieces: Pieces, full: boolean) {
  const leaves = [
    [0.1, 0.79, 0.56, 0.55],
    [1.5, 0.73, 0.58, 0.57],
    [-0.65, 0.51, 0.49, 0.49],
    [2.3, 0.43, 0.47, 0.48],
    [4.4, 0.54, 0.5, 0.49],
  ];
  leaves.forEach(([angle, height, length, width], index) => {
    if (!full && index === 4) return;
    const radial = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const attachmentRadius = [0.12, 0.15, 0.19, 0.18, 0.14][index];
    const at = radial.clone().multiplyScalar(attachmentRadius);
    at.y = height;
    const base: Vec3 = [radial.x * 0.025, 0, radial.z * 0.025];
    stem(pieces, base, at.toArray() as Vec3, 0.014, "#7e986f", (index % 2 ? 1 : -1) * 0.055);
    const direction = radial.clone().multiplyScalar(0.68).add(new Vector3(0, -0.73, 0)).normalize();
    const widthAxis = direction.clone().cross(UP).normalize();
    const normal = widthAxis.clone().cross(direction).normalize();
    const geometry = makeSplitLeaf(length * (full ? 1 : 0.9), width * (full ? 1 : 0.9), full && index < 3);
    geometry.applyMatrix4(new Matrix4().makeBasis(widthAxis, direction, normal));
    add(pieces, geometry, SAGE[index % SAGE.length], at.toArray() as Vec3);
  });
  const emerging = new Vector3(0.035, full ? 0.72 : 0.59, -0.03);
  stem(pieces, [0, 0, 0], emerging.toArray() as Vec3, 0.012, "#8ca178", -0.04);
  leaf(pieces, emerging.toArray() as Vec3, [-0.2, 1, 0.15], 0.18, 0.12, "#a3b58e", true);
}
