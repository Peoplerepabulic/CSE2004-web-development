import {
  BufferGeometry,
  Color,
  CubicBezierCurve3,
  Float32BufferAttribute,
  IcosahedronGeometry,
  LatheGeometry,
  Quaternion,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { PlantId } from "../../data/plantCatalog";
import type { Vec3 } from "../../data/gardenTypes";

const UP = new Vector3(0, 1, 0);
type Pieces = BufferGeometry[];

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
function add(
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

function leaf(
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

function stem(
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

function canopy(
  pieces: Pieces,
  at: Vec3,
  size: Vec3,
  color: string,
  seed: number,
) {
  const shape = new IcosahedronGeometry(1, 2);
  const positions = shape.getAttribute("position");
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      y = positions.getY(i),
      z = positions.getZ(i);
    // Position-based deformation keeps coincident triangle vertices watertight.
    const r = 1 + 0.09 * Math.sin(x * 7 + seed) * Math.cos(z * 5 + y * 4);
    positions.setXYZ(i, x * size[0] * r, y * size[1] * r, z * size[2] * r);
  }
  add(pieces, shape, color, at);
}

function blossom(
  pieces: Pieces,
  at: Vec3,
  size: number,
  color: string,
  seed: number,
) {
  const direction = new Vector3(
    Math.sin(seed) * 0.26,
    1,
    Math.cos(seed) * 0.3,
  ).normalize();
  const tilt = new Quaternion().setFromUnitVectors(UP, direction);
  for (let i = 0; i < 7; i++) {
    const petal = makeLeaf(
      size * (0.92 + Math.sin(i * 3 + seed) * 0.09),
      size * 0.64,
      size * 0.2,
      true,
    );
    petal.rotateX(Math.PI / 2 - 0.18);
    petal.translate(0, 0, size * 0.16);
    petal.rotateY((i * Math.PI * 2) / 7);
    petal.applyQuaternion(tilt);
    add(pieces, petal, i % 3 ? color : "#eed098", at);
  }
  const heart = new LatheGeometry(
    [
      new Vector2(0, -0.01),
      new Vector2(size * 0.33, 0),
      new Vector2(size * 0.35, size * 0.13),
      new Vector2(0, size * 0.22),
    ],
    8,
  );
  heart.applyQuaternion(tilt);
  add(pieces, heart, "#9c7347", at);
}

function tree(pieces: Pieces, flowering: boolean) {
  stem(pieces, [0, 0, 0], [0.11, 1.95, -0.06], 0.11, "#8b6e52", 0.19);
  stem(pieces, [-0.04, 0.8, 0], [-0.53, 1.58, 0.13], 0.062, "#997858", 0.09);
  stem(pieces, [0.03, 1.12, 0], [0.57, 1.78, 0.02], 0.054, "#997858", -0.08);
  const crowns: [Vec3, Vec3, string][] = [
    [[-0.48, 1.75, 0.11], [0.5, 0.41, 0.46], "#dfa38e"],
    [[0.52, 1.92, 0.04], [0.48, 0.46, 0.43], "#cf877a"],
    [[0.02, 2.3, -0.12], [0.57, 0.47, 0.5], "#e5ac98"],
    [[-0.13, 2.03, -0.46], [0.42, 0.36, 0.35], "#c98d7e"],
  ];
  crowns.forEach(([at, size, color], i) =>
    canopy(
      pieces,
      at,
      size,
      flowering ? color : ["#8daa79", "#75986d", "#a4b986", "#7f9b70"][i],
      i * 1.7,
    ),
  );
  if (flowering) {
    [
      [-0.51, 1.98, 0.42],
      [0.64, 2.1, 0.36],
      [-0.1, 2.55, 0.25],
      [0.3, 2.4, 0.24],
    ].forEach((p, i) => blossom(pieces, p as Vec3, 0.075, "#f4dbc7", i));
  }
  leaf(pieces, [0, 0.1, 0], [-1, 0.8, 0.5], 0.32, 0.15, "#7b976b");
  leaf(pieces, [0, 0.08, 0], [1, 0.7, -0.2], 0.29, 0.13, "#91aa79");
}

function flowers(pieces: Pieces, spires: boolean, flowering: boolean) {
  const tops: Vec3[] = spires
    ? [
        [-0.2, 0.91, 0.08],
        [0.08, 1.16, -0.13],
        [0.24, 0.81, 0.16],
      ]
    : [
        [-0.25, 0.73, 0.03],
        [0.03, 0.98, -0.16],
        [0.28, 0.8, 0.05],
        [-0.08, 0.62, 0.24],
        [-0.23, 0.84, -0.2],
      ];
  tops.forEach((top, i) => {
    stem(
      pieces,
      [top[0] * 0.23, 0, top[2] * 0.23],
      top,
      0.025,
      "#728a60",
      (i % 2 ? -1 : 1) * 0.09,
    );
    leaf(
      pieces,
      [top[0] * 0.5, top[1] * 0.39, top[2]],
      [i % 2 ? 1 : -1, 0.6, 0.3],
      0.27,
      0.11,
      "#8ba474",
    );
    if (!flowering) {
      const bud = makeLeaf(spires ? 0.21 : 0.12, 0.09, 0.035, true);
      add(pieces, bud, "#a8b980", top);
    } else if (!spires) {
      blossom(pieces, top, 0.23, "#d5b86f", i * 1.3);
    } else {
      for (let floret = 0; floret < 11; floret++) {
        const t = floret / 11;
        const angle = floret * 2.4;
        const floretShape = makeLeaf(
          0.16 - t * 0.07,
          0.14 - t * 0.07,
          0.03,
          true,
        );
        floretShape.rotateZ(-0.4);
        floretShape.rotateY(angle);
        add(pieces, floretShape, floret % 3 ? "#a49acb" : "#c2b4d9", [
          top[0] + Math.cos(angle) * (0.065 - t * 0.035),
          top[1] - 0.16 + t * 0.46,
          top[2] + Math.sin(angle) * 0.06,
        ]);
      }
    }
  });
  for (let i = 0; i < 7; i++) {
    const a = i * 2.39996;
    leaf(
      pieces,
      [0, 0.025, 0],
      [Math.cos(a), 0.75 + (i % 2) * 0.3, Math.sin(a)],
      spires ? 0.44 : 0.37,
      spires ? 0.12 : 0.16,
      i % 2 ? "#859e70" : "#6e8d62",
    );
  }
}

function roundLeaves(pieces: Pieces, flowering: boolean) {
  const count = flowering ? 7 : 5;
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996;
    const height = 0.34 + (i % 3) * 0.12;
    const at: Vec3 = [Math.cos(a) * 0.17, height, Math.sin(a) * 0.16];
    stem(pieces, [0, 0, 0], at, 0.018, "#7b946b", 0.05);
    leaf(
      pieces,
      at,
      [Math.cos(a) * 0.6, 0.7, Math.sin(a) * 0.6],
      0.29,
      0.3,
      i % 2 ? "#9fb78a" : "#8ca68b",
      true,
    );
  }
  leaf(pieces, [0, 0.43, 0], [0.1, 1, 0.1], 0.17, 0.11, "#b6c397", true);
}

function fern(pieces: Pieces, flowering: boolean) {
  for (let i = 0; i < (flowering ? 5 : 3); i++) {
    const angle = i * 2.39996;
    const height = 0.52 + (i % 3) * 0.08;
    const path = stem(
      pieces,
      [0, 0, 0],
      [Math.cos(angle) * 0.25, height, Math.sin(angle) * 0.25],
      0.014,
      "#a38369",
      0.05,
    );
    for (let tier = 1; tier <= 4; tier++) {
      const at = path.getPointAt(tier / 5).toArray() as Vec3;
      for (const side of [-1, 1]) {
        const a = angle + side * 1.0;
        leaf(
          pieces,
          at,
          [Math.cos(a), 0.7, Math.sin(a)],
          0.23 - tier * 0.024,
          0.14 - tier * 0.012,
          tier === 4 ? "#adba8e" : i % 2 ? "#c99180" : "#d7a08a",
        );
      }
    }
  }
}

function succulent(pieces: Pieces, flowering: boolean) {
  for (let layer = 0; layer < 2; layer++) {
    const count = layer ? 5 : flowering ? 9 : 7;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count + layer * 0.45;
      const shape = makeLeaf(layer ? 0.24 : 0.32, layer ? 0.13 : 0.18, 0.075);
      shape.scale(1, 1, 1.8);
      shape.applyQuaternion(
        new Quaternion().setFromUnitVectors(
          UP,
          new Vector3(Math.cos(a), layer ? 1.8 : 0.68, Math.sin(a)).normalize(),
        ),
      );
      add(pieces, shape, layer ? "#cad197" : i % 2 ? "#b7ad74" : "#a5ae79", [
        0,
        layer * 0.1,
        0,
      ]);
    }
  }
}

/** Catalog identity, placement scale and all saved growth values stay outside art. */
export function buildOrganicPlant(
  id: PlantId,
  flowering = true,
): BufferGeometry {
  const pieces: Pieces = [];
  switch (id) {
    case "coral-flowers":
      tree(pieces, flowering);
      break;
    case "golden-flowers":
      flowers(pieces, false, flowering);
      break;
    case "violet-flowers":
      flowers(pieces, true, flowering);
      break;
    case "nursery-sage":
      roundLeaves(pieces, flowering);
      break;
    case "nursery-coral":
      fern(pieces, flowering);
      break;
    case "nursery-gold":
      succulent(pieces, flowering);
      break;
  }
  const geometry = mergeGeometries(pieces);
  pieces.forEach((piece) => piece.dispose());
  if (!geometry) throw new Error(`Unable to build plant form: ${id}`);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
