import * as THREE from "three";

/** Original grayscale atlas: veins, petal fibres, stem grain and seed stipple.
 * Vertex colours keep the species palette; this supplies tiny surface variation.
 */
function createBotanicalSurface() {
  const size = 256;
  const pigment = new Uint8Array(size * size * 4);
  const relief = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const slot = Math.floor(x / 64);
      const u = ((x % 64) + 0.5) / 64;
      const v = (y + 0.5) / size;
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const grain = hash - Math.floor(hash);
      const centre = Math.exp(-Math.pow((u - 0.5) * 42, 2));
      const branches = Math.pow(
        Math.max(0, Math.cos((v * 8 - Math.abs(u - 0.5) * 3.4) * Math.PI * 2)),
        22,
      );
      const fibres = Math.sin(u * 94 + Math.sin(v * 12) * 1.3);
      const mottling = Math.sin(u * 19 + v * 23) * Math.cos(v * 37 - u * 7);
      const detail =
        slot === 0
          ? centre * 0.7 + branches * 0.25
          : slot === 1
            ? fibres * 0.22
            : slot === 2
              ? Math.sin(u * 67 + v * 4) * 0.22
              : Math.pow(grain, 3) * 0.5;
      const colour = Math.round(232 + grain * 15 + mottling * 4 - detail * 13);
      const height = Math.round(100 + grain * 24 + detail * 66);
      const matte = Math.round(232 + grain * 20 - detail * 8);
      const offset = (y * size + x) * 4;
      for (const [target, value] of [
        [pigment, colour],
        [relief, height],
        [roughness, matte],
      ] as const) {
        target[offset] = target[offset + 1] = target[offset + 2] = value;
        target[offset + 3] = 255;
      }
    }
  }
  const texture = (data: Uint8Array, colour = false) => {
    const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    map.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    return map;
  };
  return {
    map: texture(pigment, true),
    bumpMap: texture(relief),
    roughnessMap: texture(roughness),
  };
}

// One shared, small atlas for every planting group, with no network dependency.
export const botanicalSurface = createBotanicalSurface();
