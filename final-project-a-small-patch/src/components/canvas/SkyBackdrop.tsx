import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, Vector4 } from "three";
import type { ShaderMaterial } from "three";
import { useGardenStore } from "../../store/useGardenStore";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useSceneActive } from "../../hooks/useSceneActive";
import SkyIslands from "./SkyIslands";
import { NIGHT_MOON_UV, createNightStars } from "../../data/skyLife";

/** Backdrop only: one Points field, one moon, one distant island mesh. */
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
      <SkyIslands
        active={active}
        reduced={reduced}
        magic={magic}
        time={time}
        rain={weather === "rain"}
        cloudCover={cover ?? 0}
      />
    </>
  );
}
