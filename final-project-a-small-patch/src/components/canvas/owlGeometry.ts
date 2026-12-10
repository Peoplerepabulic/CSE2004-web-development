import {
  BufferGeometry,
  ConeGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  Vector2,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Vec3 } from "../../data/gardenTypes";
import { add, makeLeaf, stem, type Pieces } from "./plantGeometryPrimitives";

function oval(pieces: Pieces, at: Vec3, scale: Vec3, color: string) {
  const geometry = new IcosahedronGeometry(1, 1);
  geometry.scale(...scale);
  add(pieces, geometry, color, at);
}

function merge(pieces: Pieces): BufferGeometry {
  const result = mergeGeometries(pieces);
  pieces.forEach((piece) => piece.dispose());
  if (!result) throw new Error("Unable to build the night owl");
  result.computeBoundingBox();
  result.computeBoundingSphere();
  return result;
}

/** A compact, naturally proportioned owl; only moving parts need separate meshes. */
export function createOwlGeometry() {
  const body: Pieces = [],
    head: Pieces = [],
    eyes: Pieces = [],
    feet: Pieces = [];

  // A tapered feathered body, with shoulders blending into the smaller round head.
  // The front is gently flattened so the chest reads as plumage, not a second ball.
  const torso = new LatheGeometry(
    [
      [0, 0.045], [0.068, 0.062], [0.112, 0.13], [0.145, 0.25],
      [0.151, 0.35], [0.127, 0.445], [0.085, 0.495], [0, 0.515],
    ].map(([radius, height]) => new Vector2(radius, height)),
    10,
  );
  torso.scale(1, 1, 0.8);
  add(body, torso, "#969184");
  // A shallow cream breast follows the body instead of projecting forward.
  const breast = makeLeaf(0.32, 0.19, 0.016, true);
  breast.rotateZ(Math.PI);
  add(body, breast, "#b3aa95", [0, 0.405, 0.102]);

  for (const side of [-1, 1]) {
    const wing = makeLeaf(0.39, 0.17, 0.027);
    wing.rotateZ(Math.PI - side * 0.13);
    wing.rotateY(side * 1.12);
    add(body, wing, "#797b70", [side * 0.126, 0.438, -0.005]);
    // Short tarsi emerge from the belly; fine toes curl across the board edge.
    stem(feet, [side * 0.055, 0.064, 0.007], [side * 0.055, 0.012, 0.022], 0.009, "#9e9074", 0);
    for (const spread of [-1, 0, 1])
      stem(feet, [side * 0.055, 0.015, 0.018], [side * 0.055 + spread * 0.016, -0.003, 0.064], 0.005, "#9e9074", 0);
  }
  const tail = makeLeaf(0.23, 0.09, 0.012);
  tail.rotateX(Math.PI + 0.38);
  add(body, tail, "#797b70", [0, 0.195, -0.082]);

  // Rounded crown without oversized ear tufts. Facial discs are shallow and inset.
  // All head parts use the shared OWL_HEAD_HEIGHT pivot in NightOwl.
  oval(head, [0, 0, 0], [0.153, 0.135, 0.12], "#8b887b");
  for (const side of [-1, 1]) {
    oval(head, [side * 0.062, -0.012, 0.101], [0.079, 0.085, 0.021], "#bcb39c");
    oval(eyes, [side * 0.063, 0, 0.121], [0.027, 0.029, 0.006], "#9a8b62");
    oval(eyes, [side * 0.063, 0, 0.127], [0.018, 0.021, 0.004], "#283630");
    oval(eyes, [side * 0.063 - 0.005, 0.007, 0.131], [0.003, 0.0035, 0.0015], "#d4cbb5");
  }
  const beak = new ConeGeometry(0.016, 0.045, 4);
  beak.rotateX(Math.PI);
  add(head, beak, "#857858", [0, -0.046, 0.125]);
  return {
    body: merge(body),
    head: merge(head),
    eyes: merge(eyes),
    feet: merge(feet),
  };
}
