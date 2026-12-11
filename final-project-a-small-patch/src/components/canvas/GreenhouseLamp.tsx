import { useLayoutEffect, useMemo, useRef } from "react";
import { Billboard } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, MathUtils } from "three";
import type { MeshStandardMaterial, PointLight } from "three";
import { useGardenStore } from "../../store/useGardenStore";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useSceneActive } from "../../hooks/useSceneActive";
import {
  getScenePalette,
  greenhouseLampLevels,
  GREENHOUSE_LAMP,
} from "./scenePalettes";

/** One small, visible lantern moves with the island and warms its glass room. */
export default function GreenhouseLamp() {
  const time = useGardenStore((state) => state.timeOfDay);
  const magic = useGardenStore((s) => s.magicMode);
  const weather = useGardenStore((state) => state.weather);
  const cloudCover = useGardenStore((state) => state.liveCloudCover);
  const target = getScenePalette(time, weather, cloudCover, magic).greenhouse;
  const light = useRef<PointLight>(null);
  const bulb = useRef<MeshStandardMaterial>(null);
  const shade = useRef<MeshStandardMaterial>(null);
  const initial = useRef(greenhouseLampLevels(target)).current;
  const current = useRef(target);
  const elapsed = useRef(2);
  const uniforms = useMemo(() => ({ uGlow: { value: target / 5.5 } }), []);
  const invalidate = useThree((state) => state.invalidate);
  const reduced = useReducedMotion();
  const active = useSceneActive();

  const apply = (value: number) => {
    current.current = value;
    const levels = greenhouseLampLevels(value);
    if (light.current) light.current.intensity = levels.intensity;
    if (bulb.current) bulb.current.emissiveIntensity = levels.bulb;
    if (shade.current) shade.current.emissiveIntensity = levels.shade;
    uniforms.uGlow.value = levels.glow;
  };
  useLayoutEffect(() => {
    elapsed.current = 0;
    if (reduced) apply(target);
    invalidate();
  }, [target, reduced, active, invalidate]);
  useFrame((_, delta) => {
    if (!active || document.hidden || elapsed.current >= 1.4) return;
    const dt = Math.min(0.05, delta);
    elapsed.current += dt;
    apply(
      reduced || elapsed.current >= 1.4
        ? target
        : MathUtils.damp(current.current, target, 4.8, dt),
    );
    if (!reduced && elapsed.current < 1.4) invalidate();
  });

  return (
    <group position={[0.18, 1.85, 0.12]}>
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.84, 6]} />
        <meshStandardMaterial color="#73684f" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.11, 0]} castShadow>
        <coneGeometry args={[0.26, 0.17, 8]} />
        <meshStandardMaterial
          ref={shade}
          color="#b99250"
          emissive="#e9a94f"
          emissiveIntensity={initial.shade}
          roughness={0.8}
          metalness={0.15}
          flatShading
        />
      </mesh>
      {/* Let the bulb peek below the shade without enlarging the light halo. */}
      <mesh position={[0, -0.08, 0]}>
        <sphereGeometry args={[0.105, 10, 8]} />
        <meshStandardMaterial
          ref={bulb}
          color="#fff1c7"
          emissive="#ffd274"
          emissiveIntensity={initial.bulb}
          roughness={0.85}
          toneMapped={false}
        />
      </mesh>
      <pointLight
        ref={light}
        position={[0, -0.22, 0]}
        color={GREENHOUSE_LAMP.color}
        intensity={initial.intensity}
        distance={GREENHOUSE_LAMP.distance}
        decay={GREENHOUSE_LAMP.decay}
        castShadow={false}
      />
      <Billboard position={[0, -0.08, 0]}>
        <mesh raycast={() => null}>
          <planeGeometry args={[1.65, 1.65]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
            uniforms={uniforms}
            vertexShader={`varying vec2 vUv; void main() { vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`}
            fragmentShader={`varying vec2 vUv; uniform float uGlow; void main() { float d=length(vUv-0.5)*2.0; float glow=pow(max(0.0,1.0-d),3.0); gl_FragColor=vec4(1.0,0.65,0.24,glow*uGlow*0.32); }`}
          />
        </mesh>
      </Billboard>
    </group>
  );
}
