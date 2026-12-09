import {
  BufferGeometry,
  CubicBezierCurve3,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  Quaternion,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import type { Vec3 } from "../../data/gardenTypes";
import {
  UP,
  add,
  leaf,
  makeLeaf,
  stem,
  type Pieces,
} from "./plantGeometryPrimitives";

const SAGE = ["#8ca68b", "#9eae84", "#7f9b7b", "#91a986"];

/** Closed eight-triangle leaflet: a raised center vein, no transparent planes. */
function leaflet(
  pieces: Pieces,
  at: Vector3,
  direction: Vector3,
  length: number,
  width: number,
  tint: string,
  faceUp = false,
) {
  const shape = new BufferGeometry();
  shape.setAttribute(
    "position",
    new Float32BufferAttribute(
      [
        0,
        0,
        0,
        -width / 2,
        length * 0.43,
        length * 0.06,
        0,
        length,
        length * 0.12,
        width / 2,
        length * 0.43,
        length * 0.06,
        0,
        length * 0.44,
        width * 0.13 + length * 0.06,
        0,
        length * 0.44,
        -width * 0.09 + length * 0.06,
      ],
      3,
    ),
  );
  shape.setIndex([
    0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0, 0, 1, 5, 1, 2, 5, 2, 3, 5, 3, 0, 5,
  ]);
  const axis = direction.clone().normalize();
  if (faceUp) {
    const widthAxis = axis.clone().cross(UP).normalize();
    const normal = widthAxis.clone().cross(axis).normalize();
    shape.applyMatrix4(new Matrix4().makeBasis(widthAxis, axis, normal));
  } else {
    shape.applyQuaternion(new Quaternion().setFromUnitVectors(UP, axis));
  }
  add(pieces, shape, tint, at.toArray() as Vec3);
}

function curvedStem(
  pieces: Pieces,
  curve: CubicBezierCurve3,
  radius: number,
  tint: string,
  segments = 8,
) {
  add(pieces, new TubeGeometry(curve, segments, radius, 5, false), tint);
}

export function mistWillow(pieces: Pieces, full: boolean) {
  stem(pieces, [0, 0, 0], [0.1, 2.12, -0.02], 0.105, "#a58a6a", 0.22);
  for (let root = 0; root < 4; root++) {
    const a = root * 1.71;
    stem(
      pieces,
      [0, 0.08, 0],
      [Math.cos(a) * 0.25, 0.02, Math.sin(a) * 0.22],
      0.045,
      "#a58a6a",
      0.02,
    );
  }
  // Uneven branch fans and pendent sprays make open windows, rather than a solid crown.
  for (let branch = 0; branch < (full ? 10 : 7); branch++) {
    const angle = branch * 2.39996 + 0.35;
    const radial = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const reach = 0.66 + (branch % 3) * 0.105;
    const high = 2.28 + (branch % 3) * 0.14;
    const top = radial.clone().multiplyScalar(reach);
    top.y = high - 0.12;
    const branchCurve = new CubicBezierCurve3(
      new Vector3(0.08, 1.55 + (branch % 3) * 0.2, 0),
      new Vector3(radial.x * 0.22, high + 0.12, radial.z * 0.22),
      new Vector3(radial.x * reach * 0.8, high + 0.08, radial.z * reach * 0.8),
      top,
    );
    curvedStem(pieces, branchCurve, 0.021, "#9c8c6b");
    const length = 0.8 + (branch % 4) * 0.19;
    const curtain = new CubicBezierCurve3(
      top,
      top
        .clone()
        .add(radial.clone().multiplyScalar(0.14))
        .add(new Vector3(0, -0.17, 0)),
      top
        .clone()
        .add(radial.clone().multiplyScalar(0.03))
        .add(new Vector3(0, -length * 0.65, 0)),
      top.clone().add(new Vector3(-radial.z * 0.06, -length, radial.x * 0.06)),
    );
    curvedStem(pieces, curtain, 0.009, "#7f936d");
    const tangent = new Vector3(-radial.z, 0, radial.x);
    for (let tier = 0; tier < 8; tier++) {
      const t = tier / 8;
      for (const side of [-1, 1]) {
        const at = curtain.getPoint(t + (side === 1 ? 0.025 : 0));
        const direction = tangent
          .clone()
          .multiplyScalar(side * 0.4)
          .addScaledVector(radial, 0.12);
        direction.y = -0.9;
        leaflet(
          pieces,
          at,
          direction,
          0.24 - t * 0.055,
          0.07 - t * 0.025,
          SAGE[(branch + tier) % SAGE.length],
        );
      }
    }
    // Young leaves follow the arch too, connecting the hanging sprays to the crown.
    for (let tip = 2; tip < 6; tip++) {
      const at = branchCurve.getPoint(tip / 6);
      for (const side of [-1, 1]) {
        leaflet(
          pieces,
          at,
          radial
            .clone()
            .addScaledVector(tangent, side * 0.6)
            .add(new Vector3(0, -0.5, 0)),
          0.26,
          0.085,
          SAGE[(branch + tip) % 4],
        );
      }
    }
  }
}

/** A continuous inner and outer cup, joined at a five-lobed lip. No alpha sorting. */
export function makeBellCup() {
  const shape = new LatheGeometry(
    [
      new Vector2(0, 0),
      new Vector2(0.055, 0.025),
      new Vector2(0.11, 0.1),
      new Vector2(0.14, 0.19),
      new Vector2(0.18, 0.26),
      new Vector2(0.16, 0.26),
      new Vector2(0.12, 0.19),
      new Vector2(0.09, 0.1),
      new Vector2(0.035, 0.035),
      new Vector2(0, 0.035),
    ],
    20,
  );
  const points = shape.getAttribute("position");
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i);
    const theta = Math.atan2(points.getX(i), points.getZ(i));
    const petal = Math.pow(Math.max(0, (y - 0.17) / 0.09), 2);
    const lobe = Math.cos(theta * 5);
    points.setXYZ(
      i,
      points.getX(i) * (1 + petal * lobe * 0.11),
      y + petal * lobe * 0.026,
      points.getZ(i) * (1 + petal * lobe * 0.11),
    );
  }
  shape.computeVertexNormals();
  return shape;
}

export function ivoryBells(pieces: Pieces, flowering: boolean) {
  const tops: Vec3[] = [
    [-0.23, 1.13, 0.04],
    [0.02, 1.46, -0.12],
    [0.24, 1.2, 0.08],
    [-0.08, 0.94, 0.24],
  ];
  tops.forEach((top, i) => {
    const path = stem(
      pieces,
      [top[0] * 0.2, 0, top[2] * 0.3],
      top,
      0.018,
      "#7f956d",
      (i % 2 ? 1 : -1) * 0.1,
    );
    for (let j = 0; j < (i < 2 ? 2 : 1); j++) {
      const joint = path.getPointAt(0.98 - j * 0.23);
      const angle = i * 2.4 + j * 1.9 + 0.3;
      const axis = new Vector3(
        Math.cos(angle) * 0.8,
        -0.7,
        Math.sin(angle) * 0.8,
      ).normalize();
      const at = joint
        .clone()
        .add(new Vector3(axis.x * 0.1, 0.015, axis.z * 0.1));
      stem(
        pieces,
        joint.toArray() as Vec3,
        at.toArray() as Vec3,
        0.01,
        "#7f956d",
        0.02,
      );
      const orient = new Quaternion().setFromUnitVectors(UP, axis);
      const cup = flowering
        ? makeBellCup()
        : makeLeaf(0.18, 0.105, 0.015, true);
      cup.applyQuaternion(orient);
      add(
        pieces,
        cup,
        flowering ? (i % 2 ? "#eee9d8" : "#e5e4cf") : "#b0bd96",
        at.toArray() as Vec3,
      );
      if (flowering) {
        // Short stamens stop inside the mouth, visible when viewing a nodding flower.
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI * 2) / 3;
          const end = new Vector3(
            Math.cos(a) * 0.035,
            0.235,
            Math.sin(a) * 0.035,
          )
            .applyQuaternion(orient)
            .add(at);
          stem(
            pieces,
            at.toArray() as Vec3,
            end.toArray() as Vec3,
            0.011,
            "#c2b885",
            0,
          );
        }
      }
    }
    const at = path.getPointAt(0.45).toArray() as Vec3;
    leaf(pieces, at, [i % 2 ? 0.7 : -0.7, 0.8, 0.2], 0.29, 0.105, "#8ca68b");
  });
  for (let i = 0; i < 7; i++) {
    const a = i * 2.39996;
    leaf(
      pieces,
      [0, 0.02, 0],
      [Math.cos(a), 0.85, Math.sin(a)],
      0.36,
      0.13,
      SAGE[i % 4],
    );
  }
}

export function featherFern(pieces: Pieces, full: boolean) {
  for (let i = 0; i < (full ? 9 : 6); i++) {
    const a = i * 2.39996;
    const radial = new Vector3(Math.cos(a), 0, Math.sin(a));
    const sideVector = new Vector3(-radial.z, 0, radial.x);
    const length = 0.57 + (i % 3) * 0.035;
    const height = 0.46 + (i % 3) * 0.055;
    const curve = new CubicBezierCurve3(
      new Vector3(0, 0.02, 0),
      new Vector3(radial.x * 0.04, height * 0.7, radial.z * 0.04),
      new Vector3(
        radial.x * length * 0.72,
        height * 1.1,
        radial.z * length * 0.72,
      ),
      new Vector3(radial.x * length, height * 0.73, radial.z * length),
    );
    curvedStem(pieces, curve, 0.007, "#718b66");
    for (let tier = 1; tier <= 8; tier++) {
      const t = 0.18 + tier * 0.085;
      const at = curve.getPoint(t);
      for (const side of [-1, 1]) {
        const direction = sideVector
          .clone()
          .multiplyScalar(side)
          .addScaledVector(radial, 0.55);
        direction.y = 0.16;
        leaflet(
          pieces,
          at,
          direction,
          0.18 * Math.sin(t * Math.PI) + 0.025,
          0.055 * Math.sin(t * Math.PI) + 0.008,
          SAGE[(i + tier) % 4],
          true,
        );
      }
    }
    leaflet(
      pieces,
      curve.getPoint(0.91),
      curve.getTangent(0.91),
      0.08,
      0.034,
      "#a4b78e",
      true,
    );
  }
  // The coiled fiddlehead is a real curve, not a sphere perched on a stem.
  stem(pieces, [0.025, 0, 0], [0.025, 0.57, 0], 0.012, "#8ba578", 0.025);
  const curl = new CubicBezierCurve3(
    new Vector3(0.025, 0.57, 0),
    new Vector3(0.11, 0.76, 0),
    new Vector3(-0.13, 0.73, 0),
    new Vector3(-0.025, 0.62, 0),
  );
  curvedStem(pieces, curl, 0.014, "#a4b78e", 10);
}
