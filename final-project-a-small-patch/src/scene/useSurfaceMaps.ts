import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

type Surface = "soil" | "wood" | "stone";
interface SurfaceMaps {
  map: THREE.Texture | null;
  normalMap: THREE.Texture | null;
  roughnessMap: THREE.Texture | null;
  metalnessMap: THREE.Texture | null;
  aoMap: THREE.Texture | null;
}
const EMPTY_MAPS: SurfaceMaps = {
  map: null,
  normalMap: null,
  roughnessMap: null,
  metalnessMap: null,
  aoMap: null,
};

/** r181 uses uv1 for texture channel 1; keep AO separate from the primary UV. */
export function addAOCoordinates(geometry: THREE.BufferGeometry) {
  const uv = geometry.getAttribute("uv");
  if (uv && !geometry.getAttribute("uv1"))
    geometry.setAttribute("uv1", uv.clone());
}

/** Each missing map falls back independently; texture errors never suspend the garden. */
export function useSurfaceMaps(
  surface: Surface,
  repeatX = 1,
  repeatY = 1,
): SurfaceMaps {
  const [maps, setMaps] = useState<SurfaceMaps>(EMPTY_MAPS);
  const { gl, invalidate } = useThree();
  useEffect(() => {
    let cancelled = false;
    const resources = new Set<THREE.Texture>();
    const loader = new THREE.TextureLoader();
    const base = (import.meta as ImportMeta & { env: { BASE_URL: string } }).env
      .BASE_URL;
    setMaps(EMPTY_MAPS);
    for (const kind of ["albedo", "normal", "arm"] as const) {
      const texture = loader.load(
        `${base}textures/${surface}-${kind}.webp`,
        (loaded) => {
          if (cancelled) {
            loaded.dispose();
            return;
          }
          loaded.colorSpace =
            kind === "albedo" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          loaded.wrapS = loaded.wrapT = THREE.RepeatWrapping;
          loaded.repeat.set(repeatX, repeatY);
          loaded.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
          loaded.needsUpdate = true;
          if (kind === "arm") {
            const ao = loaded.clone();
            ao.channel = 1;
            ao.needsUpdate = true;
            resources.add(ao);
            setMaps((current) => ({
              ...current,
              roughnessMap: loaded,
              metalnessMap: loaded,
              aoMap: ao,
            }));
          } else
            setMaps((current) => ({
              ...current,
              [kind === "albedo" ? "map" : "normalMap"]: loaded,
            }));
          invalidate();
        },
        undefined,
        () => {
          // A flat material remains usable if this optional local image is missing.
          if (!cancelled) invalidate();
        },
      );
      resources.add(texture);
    }
    return () => {
      cancelled = true;
      resources.forEach((texture) => texture.dispose());
    };
  }, [surface, repeatX, repeatY, gl, invalidate]);
  return maps;
}
