import { CylinderGeometry } from "three";
import { getLawnHeight } from "../../data/gardenTerrain";

/** Each stone follows the same triangular surface as plants and the visible lawn. */
export function createGroundedStone(x: number, z: number, sx: number, sz: number, yaw: number) {
  const geometry = new CylinderGeometry(1, 1.02, 0.055, 6);
  geometry.scale(sx, 1, sz);
  geometry.rotateY(yaw);
  const positions = geometry.getAttribute("position");
  for (let i = 0; i < positions.count; i++) {
    const px = x + positions.getX(i), pz = z + positions.getZ(i);
    positions.setXYZ(i, px, positions.getY(i) + getLawnHeight(px, pz) + 0.036, pz);
  }
  geometry.computeVertexNormals();
  return geometry;
}
