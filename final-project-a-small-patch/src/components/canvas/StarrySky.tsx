import { SRGBColorSpace, TextureLoader, Vector4 } from "three";
import type { ShaderMaterial, Texture } from "three";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useSceneActive } from "../../hooks/useSceneActive";
import { useGardenStore } from "../../store/useGardenStore";
import { paintingStarryFragment, proceduralStarryFragment } from "./starrySkyShaders";

const vertex = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy, .9999, 1.); }`;

/** Same WebGL backdrop in the live garden and exported postcard. No CSS overlay. */
export default function StarrySky() {
  const magic = useGardenStore((s) => s.magicMode);
  const reduced = useReducedMotion(), active = useSceneActive();
  const invalidate = useThree((s) => s.invalidate);
  const material = useRef<ShaderMaterial>(null);
  const viewport = useMemo(() => new Vector4(), []);
  const clock = useRef(0);
  const [painting, setPainting] = useState<Texture | null>(null);
  // Load only after first use, retaining it when the visitor toggles modes.
  const [requested, setRequested] = useState(false);
  useEffect(() => { if (magic) setRequested(true); }, [magic]);
  useEffect(() => {
    if (!requested) return;
    let disposed = false;
    const texture = new TextureLoader().load(
      `${import.meta.env.BASE_URL}textures/starry-night-sky.jpg`,
      (loaded) => {
        if (disposed) return;
        loaded.colorSpace = SRGBColorSpace;
        loaded.anisotropy = 1;
        setPainting(loaded);
        invalidate();
      },
      undefined,
      () => { if (!disposed) invalidate(); }, // The procedural sky is already visible.
    );
    return () => { disposed = true; texture.dispose(); };
  }, [requested, invalidate]);
  const uniforms = useMemo(() => ({
    uTime: { value: clock.current }, uAspect: { value: 1 }, uPainting: { value: painting },
  }), [painting]);
  useFrame((_, delta) => {
    if (!magic || reduced || !active || document.hidden) return;
    clock.current += Math.min(.05, Math.max(0, delta));
    if (material.current) material.current.uniforms.uTime.value = clock.current;
    invalidate();
  });
  if (!magic) return null;
  return <mesh name={painting ? "StarryNightPainting" : "StarryNightFallback"}
    renderOrder={-1000} frustumCulled={false} raycast={() => null}
    onBeforeRender={(renderer) => {
      renderer.getCurrentViewport(viewport);
      if (material.current) {
        material.current.uniforms.uAspect.value = viewport.z / Math.max(1, viewport.w);
        material.current.uniforms.uTime.value = clock.current;
        material.current.uniformsNeedUpdate = true;
      }
    }}>
    <planeGeometry args={[2, 2]} />
    <shaderMaterial key={painting ? "painting" : "fallback"} ref={material}
      vertexShader={vertex} fragmentShader={painting ? paintingStarryFragment : proceduralStarryFragment}
      uniforms={uniforms} depthTest={false} depthWrite={false} toneMapped={false} />
  </mesh>;
}
