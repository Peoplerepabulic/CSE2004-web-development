import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Color, MathUtils, Object3D, Vector4 } from "three";
import type { InstancedMesh, ShaderMaterial } from "three";
import { useGardenStore } from "../../store/useGardenStore";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useSceneActive } from "../../hooks/useSceneActive";
import { getScenePalette } from "./scenePalettes";
import { NIGHT_MOON_UV, createNightStars } from "../../data/skyLife";

/** Backdrop only: one Points field, one moon, two batched distant silhouettes. */
export default function SkyBackdrop() {
  const magic = useGardenStore((s) => s.magicMode);
  const time = useGardenStore((s) => s.timeOfDay),
    weather = useGardenStore((s) => s.weather),
    cover = useGardenStore((s) => s.liveCloudCover);
  const compact = useThree((s) => s.size.width <= 700),
    invalidate = useThree((s) => s.invalidate);
  const active = useSceneActive(),
    reduced = useReducedMotion();
  const target = magic ? 0.09 :
    !magic && time !== "night"
      ? 0
      : weather === "rain"
        ? 0.32
        : 1.0 * (1 - (cover ?? 0) / 210);
  const fade = useRef(target);
  const starsMaterial = useRef<ShaderMaterial>(null),
    moonMaterial = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uOpacity: { value: 0 }, uAspect: { value: 1 }, uDpr: { value: 1 } }), []);
  const viewport = useMemo(() => new Vector4(), []);
  const palette = getScenePalette(time, weather, cover, magic);
  const islands = useRef<InstancedMesh>(null),
    caps = useRef<InstancedMesh>(null);
  const starPositions = useMemo(() => createNightStars(compact ? 110 : 230), [compact]);
  useLayoutEffect(() => {
    if (reduced) {
      fade.current = target;
      uniforms.uOpacity.value = target;
    }
    invalidate();
  }, [target, reduced, invalidate, uniforms]);
  useFrame((_, delta) => {
    if (!active || document.hidden) return;
    const settled = reduced || Math.abs(fade.current - target) < 0.001;
    fade.current = settled
      ? target
      : MathUtils.damp(fade.current, target, 4, Math.min(0.05, delta));
    // Write actual material uniforms; React can reapply their initial props on UI updates.
    for (const material of [starsMaterial.current, moonMaterial.current]) {
      if (material) material.uniforms.uOpacity.value = fade.current;
    }
    if (!settled) invalidate();
  });
  useLayoutEffect(() => {
    if (!islands.current || !caps.current) return;
    const stamp = new Object3D();
    [
      [-17, -3, -9, 1.1],
      [1, -3, -18, 0.72],
    ].forEach(([x, y, z, size], i) => {
      // In the painted sky, lower distant silhouettes below the painted moon.
      const depthOffset = magic ? 4.2 : 0;
      stamp.position.set(x, y - size * 0.7 - depthOffset, z);
      stamp.rotation.set(0.03, i * 0.6, 0.02);
      stamp.scale.set(size, size * 0.8, size * 0.68);
      stamp.updateMatrix();
      islands.current!.setMatrixAt(i, stamp.matrix);
      stamp.position.y = y + size * 0.64 - depthOffset;
      stamp.scale.set(size, size * 0.13, size * 0.68);
      stamp.updateMatrix();
      caps.current!.setMatrixAt(i, stamp.matrix);
    });
    islands.current.instanceMatrix.needsUpdate = true;
    caps.current.instanceMatrix.needsUpdate = true;
  }, [magic]);
  const rockTint = new Color(palette.background).lerp(
    new Color(magic ? "#0E2A33" : time === "night" ? "#3c5055" : "#82988d"),
    weather === "rain" ? 0.16 : 0.27,
  );
  const grassTint = new Color(palette.background).lerp(
    new Color(magic ? "#1D3A8F" : "#7d967c"),
    weather === "rain" ? 0.18 : 0.32,
  );
  return (
    <>
      <points
        name="NightStars" renderOrder={-900}
        onBeforeRender={(renderer) => {
          if (starsMaterial.current) {
            starsMaterial.current.uniforms.uDpr.value = Math.min(2, renderer.getPixelRatio());
            starsMaterial.current.uniformsNeedUpdate = true;
          }
        }}
        visible={magic || time === "night"}
        frustumCulled={false}
        raycast={() => null}
      >
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[starPositions, 3]}
          />
        </bufferGeometry>
        <shaderMaterial
          ref={starsMaterial}
          uniforms={uniforms}
          transparent
          depthTest
          depthWrite={false}
          toneMapped={false}
          vertexShader={`uniform float uDpr; varying float vBright; void main(){ vBright=.62+.38*fract(position.x*13.7); gl_Position=vec4(position.xy, .9998, 1.); gl_PointSize=(1.6+vBright*1.5)*uDpr; }`}
          fragmentShader={`uniform float uOpacity; varying float vBright; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=(1.-smoothstep(.1,1.,d))*uOpacity*vBright; if(a<.005) discard; gl_FragColor=vec4(.94,.96,.88,a); }`}
        />
      </points>
      <mesh name="NightMoon" visible={!magic && time === "night"} renderOrder={-890}
        frustumCulled={false} raycast={() => null}
        onBeforeRender={(renderer) => {
          renderer.getCurrentViewport(viewport);
          if (moonMaterial.current) {
            moonMaterial.current.uniforms.uAspect.value = viewport.z / Math.max(1, viewport.w);
            moonMaterial.current.uniformsNeedUpdate = true;
          }
        }}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial ref={moonMaterial} uniforms={uniforms} transparent depthTest
          depthWrite={false} toneMapped={false}
          vertexShader={`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,.9998,1.); }`}
          fragmentShader={`uniform float uOpacity; uniform float uAspect; varying vec2 vUv;
            void main(){
              vec2 p=(vUv-vec2(${NIGHT_MOON_UV[0]},${NIGHT_MOON_UV[1]}))*vec2(uAspect,1.)/.031;
              float body=1.-smoothstep(.85,.90,length(p));
              float bite=smoothstep(.73,.78,length(p-vec2(.35,.16)));
              float halo=exp(-dot(p,p)*1.1)*.07;
              float a=(body*bite+halo)*uOpacity;
              if(a<.002)discard;
              gl_FragColor=vec4(.96,.93,.78,a);
            }`} />
      </mesh>
      <instancedMesh
        ref={islands}
        args={[undefined, undefined, 2]}
        frustumCulled={false}
        raycast={() => null}
      >
        <cylinderGeometry args={[2.5, 0.12, 3.35, 7]} />
        <meshStandardMaterial color={rockTint} roughness={1} flatShading fog
          transparent={magic} opacity={magic ? .16 : 1} depthWrite={!magic}
          emissive={magic ? "#23405c" : "#000000"} emissiveIntensity={magic ? .5 : 0} />
      </instancedMesh>
      <instancedMesh
        ref={caps}
        args={[undefined, undefined, 2]}
        frustumCulled={false}
        raycast={() => null}
      >
        <cylinderGeometry args={[2.25, 2.5, 1, 7]} />
        <meshStandardMaterial color={grassTint} roughness={1} flatShading fog
          transparent={magic} opacity={magic ? .12 : 1} depthWrite={!magic}
          emissive={magic ? "#23405c" : "#000000"} emissiveIntensity={magic ? .5 : 0} />
      </instancedMesh>
    </>
  );
}
