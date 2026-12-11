import { BoxGeometry, CylinderGeometry } from "three";
import { getLawnHeight } from "../../data/gardenTerrain";

/** Each stone follows the same triangular surface as plants and the visible lawn. */
export function createGroundedStone(x: number, z: number, sx: number, sz: number, yaw: number) {
  const geometry = new CylinderGeometry(1, 1.02, 0.055, 6);
  geometry.scale(sx, 1, sz);
  geometry.rotateY(yaw);
  const positions = geometry.getAttribute("position");
  for (let i = 0; i < positions.count; i++) {
    const px = x + positions.getX(i), pz = z + positions.getZ(i);
    positions.setXYZ(i, px, positions.getY(i) + getLawnHeight(px, pz) + 0.005, pz);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Flat top, slope-following buried bottom: a closed foundation, not a hovering slab.
 * Coordinates are local to a zone whose origin already follows the lawn. */
export function createGroundedBlock(cx: number, cz: number, width: number, depth: number, top: number, originX = cx, originZ = cz) {
  const geometry = new BoxGeometry(width, 1, depth, 12, 1, 10);
  const base = getLawnHeight(originX, originZ);
  const positions = geometry.getAttribute("position");
  for (let i = 0; i < positions.count; i++) {
    const x = cx + positions.getX(i), z = cz + positions.getZ(i);
    const bottom = Math.min(top - 0.07, getLawnHeight(x, z) - 0.07);
    positions.setXYZ(i, x - originX, (positions.getY(i) > 0 ? top : bottom) - base, z - originZ);
  }
  geometry.computeVertexNormals();
  return geometry;
}
