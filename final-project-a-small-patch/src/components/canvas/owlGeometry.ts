import { BufferGeometry, ConeGeometry, IcosahedronGeometry } from "three";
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

/** Original tawny owl, split only where breathing, head turns and blinking need it. */
export function createOwlGeometry() {
  const body: Pieces = [],
    head: Pieces = [],
    eyes: Pieces = [],
    feet: Pieces = [];
  oval(body, [0, 0.28, 0], [0.19, 0.245, 0.15], "#9b9685");
  oval(body, [0, 0.255, 0.104], [0.135, 0.185, 0.065], "#c3baa1");
  for (const side of [-1, 1]) {
    const wing = makeLeaf(0.32, 0.14, 0.025, true);
    wing.rotateZ(side * 0.23 + Math.PI);
    wing.rotateY(side * 0.85);
    add(body, wing, "#7f8174", [side * 0.145, 0.4, 0.006]);
    // Tiny toes straddle the sign instead of a floating oval body.
    stem(
      feet,
      [side * 0.075, 0.075, 0],
      [side * 0.075, 0.014, 0.025],
      0.014,
      "#aa976f",
      0,
    );
    for (const spread of [-1, 0, 1])
      stem(
        feet,
        [side * 0.075, 0.016, 0.02],
        [side * 0.075 + spread * 0.022, 0, 0.075],
        0.009,
        "#aa976f",
        0,
      );
  }
  const tail = makeLeaf(0.2, 0.105, 0.018);
  tail.rotateX(Math.PI + 0.5);
  add(body, tail, "#7f8174", [0, 0.18, -0.09]);
  for (let i = 0; i < 5; i++) {
    const feather = makeLeaf(0.055, 0.024, 0.003);
    feather.rotateZ(Math.PI);
    add(body, feather, "#a19c87", [
      ((i % 3) - 1) * 0.055,
      0.31 - Math.floor(i / 3) * 0.08,
      0.162,
    ]);
  }

  // Head and eye geometry are relative to the head pivot at y = 0.51.
  oval(head, [0, 0, 0], [0.207, 0.17, 0.16], "#93917f");
  for (const side of [-1, 1]) {
    oval(head, [side * 0.083, 0.018, 0.134], [0.113, 0.118, 0.048], "#d0c7ac");
    const tuft = makeLeaf(0.095, 0.065, 0.015);
    tuft.rotateZ(side * -0.3);
    add(head, tuft, "#858878", [side * 0.145, 0.116, -0.025]);
    oval(eyes, [side * 0.085, 0, 0.181], [0.043, 0.048, 0.017], "#c7b77b");
    oval(eyes, [side * 0.085, 0, 0.196], [0.023, 0.032, 0.009], "#293e38");
    oval(
      eyes,
      [side * 0.085 - 0.008, 0.012, 0.203],
      [0.006, 0.008, 0.003],
      "#eee6cb",
    );
  }
  const beak = new ConeGeometry(0.029, 0.07, 4);
  beak.rotateX(Math.PI);
  add(head, beak, "#bca46e", [0, -0.046, 0.18]);
  return {
    body: merge(body),
    head: merge(head),
    eyes: merge(eyes),
    feet: merge(feet),
  };
}
