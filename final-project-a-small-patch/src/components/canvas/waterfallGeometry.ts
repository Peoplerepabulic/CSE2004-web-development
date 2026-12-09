import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Vector3,
} from "three";

/** The spring sits in the non-plantable rim, between Flowerbeds and Welcome.
 * All coordinates are visual only; saved terrain and plant positions stay intact. */
export const WATERFALL_X = -0.85;
export const WATERFALL_START_Z = 3.52;
export const WATERFALL_END_Y = -5.25;
export const WATERFALL_SEGMENTS = 36;
const SIDES = 10;

export const waterfallFlow = (wetness: number) => {
  const rain = Math.max(0, Math.min(1, wetness));
  return { width: 1 + rain * 0.55, speed: 1 + rain * 0.42 };
};

export function isWaterfallMouth(x: number, z: number) {
  return Math.abs(x - WATERFALL_X) < 0.75 && z > WATERFALL_START_Z - 0.04;
}

/** A shallow oval stream curls over the turf, then falls clear of the rock.
 * Its closed cross-section keeps water visible when the camera orbits sideways. */
export function createWaterfallGeometry() {
  const curve = new CatmullRomCurve3([
    new Vector3(WATERFALL_X, 0.245, WATERFALL_START_Z),
    new Vector3(WATERFALL_X, 0.215, 3.8),
    new Vector3(WATERFALL_X, 0.14, 4.02),
    new Vector3(WATERFALL_X - 0.01, -0.14, 4.2),
    new Vector3(WATERFALL_X - 0.025, -0.75, 4.3),
    new Vector3(WATERFALL_X - 0.035, -1.8, 4.4),
    new Vector3(WATERFALL_X - 0.02, -3.15, 4.55),
    new Vector3(WATERFALL_X + 0.03, WATERFALL_END_Y, 4.78),
  ]);
  const positions: number[] = [],
    uvs: number[] = [],
    centers: number[] = [],
    indices: number[] = [];
  for (let row = 0; row <= WATERFALL_SEGMENTS; row++) {
    const v = row / WATERFALL_SEGMENTS;
    const center = curve.getPointAt(v),
      tangent = curve.getTangentAt(v);
    const width = 0.36 * (1 - 0.16 * Math.sin(v * Math.PI) + 0.2 * v * v);
    const thickness = 0.025 + 0.045 * v;
    for (let side = 0; side <= SIDES; side++) {
      const angle = (side / SIDES) * Math.PI * 2;
      const cross = Math.sin(angle) * thickness;
      positions.push(
        center.x + Math.cos(angle) * width,
        center.y + cross * tangent.z,
        center.z - cross * tangent.y,
      );
      uvs.push(side / SIDES, v);
      centers.push(center.x);
      if (row < WATERFALL_SEGMENTS && side < SIDES) {
        const a = row * (SIDES + 1) + side,
          b = a + SIDES + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("aCenterX", new Float32BufferAttribute(centers, 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
