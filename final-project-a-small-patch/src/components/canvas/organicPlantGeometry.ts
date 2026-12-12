import {
  BufferGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  Quaternion,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { PlantId } from "../../data/plantCatalog";
import type { Vec3 } from "../../data/gardenTypes";
import {
  UP,
  add,
  leaf,
  stem,
  makeLeaf,
  type Pieces,
} from "./plantGeometryPrimitives";
import { mistWillow, ivoryBells, featherFern } from "./newPlantGeometry";
import { mistPine, duskHydrangea, splitleaf } from "./secondPlantGeometry";
export { makeLeaf } from "./plantGeometryPrimitives";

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
    case "mist-pine":
      mistPine(pieces, flowering);
      break;
    case "dusk-hydrangea":
      duskHydrangea(pieces, flowering);
      break;
    case "splitleaf":
      splitleaf(pieces, flowering);
      break;
    case "mist-willow":
      mistWillow(pieces, flowering);
      break;
    case "ivory-bells":
      ivoryBells(pieces, flowering);
      break;
    case "feather-fern":
      featherFern(pieces, flowering);
      break;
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
