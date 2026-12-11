import GardenMaterial from "./GardenMaterial";
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Color, MathUtils, Object3D } from "three";
import type { InstancedMesh, ShaderMaterial } from "three";
import { useGardenStore } from "../../store/useGardenStore";
import { useGardenMotion } from "./GardenMotion";
import {
  createWaterfallGeometry,
  WATERFALL_X,
  waterfallFlow,
} from "./waterfallGeometry";

const vertex = `
  uniform float uWidth;
  attribute float aCenterX;
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * vec3(normal.x / uWidth, normal.yz));
    vec3 p = position;
    p.x = aCenterX + (p.x - aCenterX) * uWidth;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const fragment = `
  uniform float uFlow;
  uniform float uRain;
  uniform vec3 uWater;
  uniform vec3 uShade;
  uniform vec3 uFoam;
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    float lane = 0.5 + 0.5 * cos(vUv.x * 6.283185);
    // UV.y increases DOWN the fall. Subtracting time moves every ripple downstream.
    float travel = vUv.y * 10.0 - uFlow * 1.5;
    float ripple = sin(travel * 6.283185 + lane * 11.0 + sin(lane * 19.0) * 1.8);
    float threads = pow(0.5 + 0.5 * sin(lane * 43.0 + sin(travel * 1.7) * 0.7), 10.0);
    float streaks = threads * smoothstep(-0.3, 0.65, ripple) * (0.46 + uRain * 0.2);
    float light = 0.5 + 0.5 * dot(normalize(vNormal), normalize(vec3(-0.4, 0.7, 0.8)));
    vec3 color = mix(uShade, uWater, 0.4 + light * 0.6);
    color = mix(color, uFoam, clamp(streaks + smoothstep(0.74, 0.98, ripple) * 0.12, 0.0, 0.8));
    // The falling veil breaks into air instead of ending in a horizontal cut.
    float end = 0.88 + 0.06 * sin(lane * 18.0 + uFlow * 1.1);
    float fade = 1.0 - smoothstep(0.7, end + 0.12, vUv.y);
    float alpha = (0.83 + 0.12 * threads + uRain * 0.05) * fade;
    if (alpha < 0.015) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

const palette = {
  day: ["#93c5c2", "#5c9ba6", "#edf5e9"],
  dusk: ["#9bbdba", "#668f9c", "#f0dfcd"],
  night: ["#6b9fae", "#3d657f", "#b7d6dd"],
};

/** Three small batches: flowing water, fine spray, and stone banks.
 * No textures, extra lights, shadow maps, timers or changes to the saved garden. */
export default function IslandWaterfall() {
  const magic = useGardenStore((state) => state.magicMode);
  const weather = useGardenStore((state) => state.weather);
  const timeOfDay = useGardenStore((state) => state.timeOfDay);
  const compact = useThree((state) => state.size.width <= 700);
  const invalidate = useThree((state) => state.invalidate);
  const motion = useGardenMotion();
  const water = useRef<ShaderMaterial>(null);
  const initialized = useRef(false);
  const spray = useRef<InstancedMesh>(null);
  const banks = useRef<InstancedMesh>(null);
  const rain = useRef(weather === "rain" ? 1 : 0);
  const flowTime = useRef(0),
    lastTime = useRef(motion.current.time);
  const geometry = useMemo(createWaterfallGeometry, []);
  const stamp = useMemo(() => new Object3D(), []);
  const targets = useMemo(
    () => (magic ? ["#7b8cd3", "#374695", "#efe5ac"] : palette[timeOfDay]).map((color) => new Color(color)),
    [timeOfDay, magic],
  );
  const uniforms = useMemo(
    () => ({
      uWidth: { value: 1 },
      uFlow: { value: 0 },
      uRain: { value: 0 },
      uWater: { value: new Color(palette.day[0]) },
      uShade: { value: new Color(palette.day[1]) },
      uFoam: { value: new Color(palette.day[2]) },
    }),
    [],
  );

  useLayoutEffect(() => {
    if (!banks.current) return;
    [
      [-0.56, 0.22, 3.64, 0.23, 0.13, 0.28],
      [0.53, 0.22, 3.72, 0.19, 0.11, 0.26],
      [-0.65, 0.14, 3.96, 0.22, 0.18, 0.22],
      [0.61, 0.12, 4.01, 0.19, 0.15, 0.24],
    ].forEach(([x, y, z, sx, sy, sz], i) => {
      stamp.position.set(WATERFALL_X + x, y, z);
      stamp.rotation.set(i * 0.12, i * 1.35, i * 0.2);
      stamp.scale.set(sx, sy, sz);
      stamp.updateMatrix();
      banks.current!.setMatrixAt(i, stamp.matrix);
    });
    banks.current.instanceMatrix.needsUpdate = true;
  }, [stamp]);

  useLayoutEffect(() => {
    // Seed the actual material as well as the refs for static/reduced-motion views.
    if (!water.current) return;
    if (!motion.current.enabled) rain.current = weather === "rain" ? 1 : 0;
    const u = water.current.uniforms;
    u.uWidth.value = waterfallFlow(rain.current).width;
    u.uRain.value = rain.current;
    if (!initialized.current || !motion.current.enabled) {
      ["uWater", "uShade", "uFoam"].forEach((key, i) =>
        u[key].value.copy(targets[i]),
      );
      initialized.current = true;
    }
    invalidate();
  }, [weather, targets, motion, invalidate]);

  useFrame(() => {
    if (!water.current || !spray.current) return;
    const dt = Math.min(
      0.05,
      Math.max(0, motion.current.time - lastTime.current),
    );
    lastTime.current = motion.current.time;
    rain.current = motion.current.enabled
      ? MathUtils.damp(rain.current, weather === "rain" ? 1 : 0, 2.8, dt)
      : weather === "rain"
        ? 1
        : 0;
    const flow = waterfallFlow(rain.current);
    flowTime.current += dt * flow.speed;
    const u = water.current.uniforms;
    u.uWidth.value = flow.width;
    u.uRain.value = rain.current;
    u.uFlow.value = flowTime.current;
    const amount = motion.current.enabled ? 1 - Math.exp(-4.8 * dt) : 1;
    ["uWater", "uShade", "uFoam"].forEach((key, i) =>
      u[key].value.lerp(targets[i], amount),
    );
    // Drops dissolve below the island; the shared clock freezes them for reduced motion.
    const count = Math.round(
      (compact ? 7 : 12) + rain.current * (compact ? 7 : 18),
    );
    spray.current.count = count;
    for (let i = 0; i < count; i++) {
      const phase = (flowTime.current * 0.27 + i * 0.618034) % 1;
      const spread = 0.22 + phase * 0.33;
      stamp.position.set(
        WATERFALL_X + Math.sin(i * 2.4) * spread * flow.width,
        -2.1 - phase * 3.35,
        4.5 + phase * 0.34 + Math.cos(i * 1.7) * 0.1,
      );
      const size = Math.sin(phase * Math.PI) * (0.018 + rain.current * 0.006);
      stamp.scale.set(size, size * (2.2 + phase), size);
      stamp.rotation.set(0, 0, Math.sin(i) * 0.06);
      stamp.updateMatrix();
      spray.current.setMatrixAt(i, stamp.matrix);
    }
    spray.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <mesh geometry={geometry} frustumCulled={false} raycast={() => null}>
        <shaderMaterial
          ref={water}
          uniforms={uniforms}
          vertexShader={vertex}
          fragmentShader={fragment}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <instancedMesh
        ref={spray}
        args={[undefined, undefined, 30]}
        frustumCulled={false}
        raycast={() => null}
      >
        <icosahedronGeometry args={[1, 0]} />
        <meshBasicMaterial
          color={magic ? "#efe5ac" : palette[timeOfDay][2]}
          transparent
          opacity={0.62}
          depthWrite={false}
        />
      </instancedMesh>
      <instancedMesh
        ref={banks}
        args={[undefined, undefined, 4]}
        raycast={() => null}
        receiveShadow
      >
        <icosahedronGeometry args={[1, 0]} />
        <GardenMaterial role="stone" color="#b0b8a6" roughness={1} flatShading />
      </instancedMesh>
    </group>
  );
}
