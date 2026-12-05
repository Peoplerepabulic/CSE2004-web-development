import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, Color } from "three";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useSceneActive } from "../../hooks/useSceneActive";
import { useGardenStore } from "../../store/useGardenStore";

const rainVertex = `
  uniform float uTime;
  attribute float aPhase;
  attribute float aTip;
  varying float vFade;
  void main() {
    float height = mod(aPhase - uTime * (4.8 + aPhase * 0.16), 5.8);
    vec3 p = position;
    p.y = height + 0.2 - aTip * 0.25;
    p.x += height * 0.12 - aTip * 0.03;
    vFade = smoothstep(0.0, 0.45, height) * (1.0 - aTip * 0.5);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const rainFragment = `
  uniform vec3 uColor;
  varying float vFade;
  void main() {
    gl_FragColor = vec4(uColor, vFade * 0.46);
    #include <colorspace_fragment>
  }
`;
const fireflyVertex = `
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vGlow;
  void main() {
    float phase = position.x * 2.1 + position.z * 3.7;
    vec3 p = position;
    p.x += sin(uTime * 0.38 + phase) * 0.18;
    p.y += sin(uTime * 0.53 + phase * 1.3) * 0.13;
    p.z += cos(uTime * 0.31 + phase) * 0.15;
    vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
    vGlow = 0.42 + 0.58 * pow(0.5 + 0.5 * sin(uTime * 1.1 + phase), 2.0);
    gl_PointSize = clamp(125.0 * uPixelRatio / -viewPosition.z, 2.0, 12.0 * uPixelRatio);
    gl_Position = projectionMatrix * viewPosition;
  }
`;
const fireflyFragment = `
  uniform vec3 uColor;
  varying float vGlow;
  void main() {
    float radius = length(gl_PointCoord - vec2(0.5)) * 2.0;
    if (radius > 1.0) discard;
    float halo = exp(-radius * radius * 5.0) * (1.0 - radius);
    float core = 1.0 - smoothstep(0.03, 0.28, radius);
    gl_FragColor = vec4(uColor, (halo * 0.55 + core * 0.5) * vGlow);
    #include <colorspace_fragment>
  }
`;

function fraction(value: number) {
  return value - Math.floor(value);
}

/** One draw call for all rain; geometry stays fixed and the shader moves it. */
function Rain({ count, active }: { count: number; active: boolean }) {
  const invalidate = useThree((state) => state.invalidate);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new Color("#b4d8e5") },
    }),
    [],
  );
  const attributes = useMemo(() => {
    const positions = new Float32Array(count * 2 * 3);
    const phases = new Float32Array(count * 2);
    const tips = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const angle = i * 2.3999632297;
      const radius = Math.sqrt((i + 0.5) / count);
      for (let end = 0; end < 2; end++) {
        const index = i * 2 + end;
        positions[index * 3] = Math.cos(angle) * radius * 5.3;
        positions[index * 3 + 2] = Math.sin(angle) * radius * 3.8;
        phases[index] = fraction((i + 1) * 0.754877666) * 5.8;
        tips[index] = end;
      }
    }
    return { positions, phases, tips };
  }, [count]);
  useEffect(() => {
    if (active) invalidate();
  }, [active, invalidate]);
  useFrame((_, delta) => {
    if (!active || document.hidden) return;
    uniforms.uTime.value += Number.isFinite(delta)
      ? Math.min(0.05, Math.max(0, delta))
      : 0;
    invalidate();
  });
  return (
    <lineSegments frustumCulled={false} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[attributes.positions, 3]}
        />
        <bufferAttribute
          attach="attributes-aPhase"
          args={[attributes.phases, 1]}
        />
        <bufferAttribute attach="attributes-aTip" args={[attributes.tips, 1]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={rainVertex}
        fragmentShader={rainFragment}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </lineSegments>
  );
}

/** Soft radial point sprites, with no texture fetch or external assets. */
function Fireflies({ count, active }: { count: number; active: boolean }) {
  const invalidate = useThree((state) => state.invalidate);
  const pixelRatio = useThree((state) => state.viewport.dpr);
  const elapsed = useRef(0);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uColor: { value: new Color("#e7e9a0") },
    }),
    [pixelRatio],
  );
  const positions = useMemo(() => {
    const result = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = i * 2.3999632297;
      const radius = Math.sqrt((i + 0.5) / count);
      result[i * 3] = Math.cos(angle) * radius * 4.6;
      result[i * 3 + 1] = 0.55 + fraction((i + 1) * 0.618033989) * 1.8;
      result[i * 3 + 2] = Math.sin(angle) * radius * 3.0;
    }
    return result;
  }, [count]);
  useEffect(() => {
    if (active) invalidate();
  }, [active, invalidate]);
  useFrame((_, delta) => {
    if (!active || document.hidden) return;
    elapsed.current += Number.isFinite(delta)
      ? Math.min(0.05, Math.max(0, delta))
      : 0;
    uniforms.uTime.value = elapsed.current;
    invalidate();
  });
  return (
    <points frustumCulled={false} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={fireflyVertex}
        fragmentShader={fireflyFragment}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

export default function WeatherParticles() {
  const weather = useGardenStore((state) => state.weather);
  const timeOfDay = useGardenStore((state) => state.timeOfDay);
  const width = useThree((state) => state.size.width);
  const reduced = useReducedMotion();
  const active = useSceneActive();
  if (reduced) return null;
  if (weather === "rain")
    return <Rain count={width <= 700 ? 40 : 92} active={active} />;
  if (timeOfDay === "night")
    return <Fireflies count={width <= 700 ? 18 : 38} active={active} />;
  return null;
}
