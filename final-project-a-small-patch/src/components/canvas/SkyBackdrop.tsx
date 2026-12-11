import { useLayoutEffect, useMemo, useRef } from "react";
import { Billboard } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Color, MathUtils, Object3D } from "three";
import type { InstancedMesh, ShaderMaterial } from "three";
import { useGardenStore } from "../../store/useGardenStore";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useSceneActive } from "../../hooks/useSceneActive";
import { getScenePalette } from "./scenePalettes";
import { MOON_POSITION } from "../../data/skyLife";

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
  const target =
    !magic && time !== "night"
      ? 0
      : weather === "rain"
        ? 0.32
        : 1.0 * (1 - (cover ?? 0) / 210);
  const fade = useRef(target);
  const starsMaterial = useRef<ShaderMaterial>(null),
    moonMaterial = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uOpacity: { value: target } }), [target]);
  const palette = getScenePalette(time, weather, cover, magic);
  const islands = useRef<InstancedMesh>(null),
    caps = useRef<InstancedMesh>(null);
  const starPositions = useMemo(() => {
    const count = compact ? 240 : 420,
      values = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = i * 2.399963,
        radius = 29 + (i % 5) * 2;
      values.set(
        [
          Math.cos(angle) * radius,
          -9 + ((i * 17) % 43) * 0.65,
          Math.sin(angle) * radius,
        ],
        i * 3,
      );
    }
    return values;
  }, [compact]);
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
      stamp.position.set(x, y - size * 0.7, z);
      stamp.rotation.set(0.03, i * 0.6, 0.02);
      stamp.scale.set(size, size * 0.8, size * 0.68);
      stamp.updateMatrix();
      islands.current!.setMatrixAt(i, stamp.matrix);
      stamp.position.y = y + size * 0.64;
      stamp.scale.set(size, size * 0.13, size * 0.68);
      stamp.updateMatrix();
      caps.current!.setMatrixAt(i, stamp.matrix);
    });
    islands.current.instanceMatrix.needsUpdate = true;
    caps.current.instanceMatrix.needsUpdate = true;
  }, []);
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
          depthWrite={false}
          toneMapped={false}
          vertexShader={`varying float vBright; void main(){ vBright=.55+.45*fract(position.x*13.7); vec4 view=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*view; gl_PointSize=2.4+vBright*2.4; }`}
          fragmentShader={`uniform float uOpacity; varying float vBright; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=(1.-smoothstep(.1,1.,d))*uOpacity*vBright; if(a<.005) discard; gl_FragColor=vec4(.94,.96,.88,a); }`}
        />
      </points>
      <Billboard visible={!magic && time === "night"} position={MOON_POSITION}>
        <mesh raycast={() => null}>
          <planeGeometry args={[1.35, 1.35]} />
          <shaderMaterial
            ref={moonMaterial}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            toneMapped={false}
            vertexShader={`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
            fragmentShader={`uniform float uOpacity; varying vec2 vUv; void main(){ vec2 p=(vUv-.5)*2.; float body=1.-smoothstep(.83,.86,length(p)); float bite=smoothstep(.74,.77,length(p-vec2(.35,.16))); float a=body*bite*uOpacity; if(a<.005)discard; gl_FragColor=vec4(.96,.93,.78,a); }`}
          />
        </mesh>
      </Billboard>
      <instancedMesh
        ref={islands}
        args={[undefined, undefined, 2]}
        frustumCulled={false}
        raycast={() => null}
      >
        <cylinderGeometry args={[2.5, 0.12, 3.35, 7]} />
        <meshStandardMaterial color={rockTint} roughness={1} flatShading fog />
      </instancedMesh>
      <instancedMesh
        ref={caps}
        args={[undefined, undefined, 2]}
        frustumCulled={false}
        raycast={() => null}
      >
        <cylinderGeometry args={[2.25, 2.5, 1, 7]} />
        <meshStandardMaterial color={grassTint} roughness={1} flatShading fog />
      </instancedMesh>
    </>
  );
}
