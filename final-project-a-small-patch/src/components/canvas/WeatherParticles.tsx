import { getLawnHeight } from "../../data/gardenTerrain";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, Color, DoubleSide } from "three";
import {
  buildRippleSites,
  MAX_RIPPLE_RADIUS,
  weatherFrameDelta,
} from "../../data/weatherEffects";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useSceneActive } from "../../hooks/useSceneActive";
import { useGardenStore } from "../../store/useGardenStore";

const rainVertex = `
  uniform float uTime;
  attribute float aPhase;
  attribute vec2 aCorner;
  varying float vFade;
  varying vec2 vCorner;
  void main() {
    float height = mod(aPhase * 6.2 - uTime * (5.6 + aPhase), 6.2);
    vec3 p = position;
    float length = 0.38 + aPhase * 0.22;
    p += vec3(height * 0.18, height + 0.24, height * 0.035);
    p += vec3(-0.18, -1.0, -0.035) * aCorner.y * length;
    vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
    viewPosition.x += aCorner.x * (0.007 + aPhase * 0.003);
    vFade = smoothstep(0.0, 0.65, height) * (0.92 - aCorner.y * 0.5);
    vCorner = aCorner;
    gl_Position = projectionMatrix * viewPosition;
  }
`;
const rainFragment = `
  uniform vec3 uColor;
  varying float vFade;
  varying vec2 vCorner;
  void main() {
    float edge = 1.0 - smoothstep(0.15, 1.0, abs(vCorner.x));
    gl_FragColor = vec4(uColor, vFade * edge * 0.42);
    #include <colorspace_fragment>
  }
`;
const rippleVertex = `
  attribute vec2 aCorner;
  attribute float aPhase;
  varying vec2 vCorner;
  varying float vPhase;
  void main() {
    vCorner = aCorner;
    vPhase = aPhase;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const rippleFragment = `
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vCorner;
  varying float vPhase;
  void main() {
    float phase = fract(uTime * 0.9 + vPhase);
    float radius = 0.08 + phase * 0.83;
    float distance = length(vCorner);
    float ring = 1.0 - smoothstep(0.025, 0.065, abs(distance - radius));
    float alpha = ring * pow(1.0 - phase, 1.25) * smoothstep(0.0, 0.06, phase) * 0.72;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(uColor, alpha);
    #include <colorspace_fragment>
  }
`;
const quad = [
  [-1, 0],
  [1, 0],
  [-1, 1],
  [-1, 1],
  [1, 0],
  [1, 1],
];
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

/** Camera-facing narrow triangles retain visible width on WebGL/mobile. */
function Rain({
  count,
  active,
  color,
}: {
  count: number;
  active: boolean;
  color: string;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new Color(color) },
    }),
    [color],
  );
  const attributes = useMemo(() => {
    const positions = new Float32Array(count * 6 * 3);
    const phases = new Float32Array(count * 6);
    const corners = new Float32Array(count * 6 * 2);
    for (let i = 0; i < count; i++) {
      const angle = i * 2.3999632297;
      const radius = Math.sqrt((i + 0.5) / count);
      for (let end = 0; end < 6; end++) {
        const index = i * 6 + end;
        positions[index * 3] = Math.cos(angle) * radius * 5.3;
        positions[index * 3 + 2] = Math.sin(angle) * radius * 3.8;
        positions[index * 3 + 1] = getLawnHeight(positions[index * 3], positions[index * 3 + 2]);
        phases[index] = fraction((i + 1) * 0.754877666);
        corners[index * 2] = quad[end][0];
        corners[index * 2 + 1] = quad[end][1];
      }
    }
    return { positions, phases, corners };
  }, [count]);
  useEffect(() => {
    if (active) invalidate();
  }, [active, invalidate]);
  useFrame((_, delta) => {
    if (!active || document.hidden) return;
    uniforms.uTime.value += weatherFrameDelta(delta, active, false);
    invalidate();
  });
  return (
    <mesh frustumCulled={false} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[attributes.positions, 3]}
        />
        <bufferAttribute
          attach="attributes-aPhase"
          args={[attributes.phases, 1]}
        />
        <bufferAttribute
          attach="attributes-aCorner"
          args={[attributes.corners, 2]}
        />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={rainVertex}
        fragmentShader={rainFragment}
        side={DoubleSide}
        forceSinglePass
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

/** One grass-level batch; layout changes rebuild sites, growth ticks do not. */
function RainRipples({
  count,
  active,
  color,
}: {
  count: number;
  active: boolean;
  color: string;
}) {
  const placements = useGardenStore((state) => state.placements);
  const layoutKey = placements
    .map(
      (plant) =>
        `${plant.id}:${plant.plantId}:${plant.position[0]}:${plant.position[2]}`,
    )
    .join("|");
  const invalidate = useThree((state) => state.invalidate);
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uColor: { value: new Color(color) } }),
    [color],
  );
  const attributes = useMemo(() => {
    const sites = buildRippleSites(placements, count);
    const positions = new Float32Array(sites.length * 18);
    const corners = new Float32Array(sites.length * 12);
    const phases = new Float32Array(sites.length * 6);
    sites.forEach((site, i) => {
      for (let vertex = 0; vertex < 6; vertex++) {
        const index = i * 6 + vertex;
        const x = quad[vertex][0];
        const z = quad[vertex][1] * 2 - 1;
        positions.set(
          [
            site[0] + x * MAX_RIPPLE_RADIUS,
            getLawnHeight(
              site[0] + x * MAX_RIPPLE_RADIUS,
              site[2] + z * MAX_RIPPLE_RADIUS,
            ) + 0.018,
            site[2] + z * MAX_RIPPLE_RADIUS,
          ],
          index * 3,
        );
        corners.set([x, z], index * 2);
        phases[index] = fraction((i + 1) * 0.618033989);
      }
    });
    return { positions, corners, phases };
    // Vitality updates preserve positions and must not move the ripple field.
  }, [layoutKey, count]);
  useEffect(() => {
    if (active) invalidate();
  }, [active, attributes, invalidate]);
  useFrame((_, delta) => {
    if (!active || document.hidden) return;
    uniforms.uTime.value += weatherFrameDelta(delta, active, false);
    invalidate();
  });
  return (
    <mesh frustumCulled={false} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[attributes.positions, 3]}
        />
        <bufferAttribute
          attach="attributes-aCorner"
          args={[attributes.corners, 2]}
        />
        <bufferAttribute
          attach="attributes-aPhase"
          args={[attributes.phases, 1]}
        />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={rippleVertex}
        fragmentShader={rippleFragment}
        side={DoubleSide}
        forceSinglePass
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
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
  const magic = useGardenStore((s) => s.magicMode);
  const weather = useGardenStore((state) => state.weather);
  const timeOfDay = useGardenStore((state) => state.timeOfDay);
  const width = useThree((state) => state.size.width);
  const reduced = useReducedMotion();
  const active = useSceneActive();

  if (weather === "rain")
    return (
      <>
        <Rain
          count={width <= 700 ? 80 : 180}
          active={active && !reduced}
          color={
            magic ? "#b8cef7" : timeOfDay === "day"
              ? "#7199b4"
              : timeOfDay === "dusk"
                ? "#b3c5de"
                : "#bed6e5"
          }
        />
        <RainRipples
          count={width <= 700 ? 18 : 42}
          active={active && !reduced}
          color={timeOfDay === "night" ? "#9ebed2" : "#6d9ba9"}
        />
      </>
    );
  if (timeOfDay === "night" && !reduced)
    return <Fireflies count={width <= 700 ? 18 : 38} active={active && !reduced} />;
  return null;
}
