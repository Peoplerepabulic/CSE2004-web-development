import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, DoubleSide, MathUtils, Vector4 } from "three";
import type { ShaderMaterial } from "three";
import { cameraDefaults } from "../../data/gardenData";
import type { TimeOfDay } from "../../store/useGardenStore";
import { buildSkyIslands, placeSkyIslands } from "./skyIslandGeometry";

const { position, target } = cameraDefaults;
const overviewYaw = Math.atan2(position[0] - target[0], position[2] - target[2]);
const timeTints: Record<TimeOfDay, string> = {
  day: "#ffffff",
  dusk: "#ffc6aa",
  night: "#47668d",
};

interface SkyIslandsProps {
  active: boolean;
  reduced: boolean;
  magic: boolean;
  time: TimeOfDay;
  rain: boolean;
  cloudCover: number;
}

// Both islands share a draw call. As the camera orbits, shrink scenery
// out of view before it can pass between the camera and the garden.
const vertexShader = `
  attribute float aIsland;
  uniform vec4 uPine, uGarden;
  uniform vec3 uTint, uSky;
  uniform float uHaze;
  varying vec3 vColor;
  void main() {
    vec4 pose = mix(uPine, uGarden, aIsland);
    vec4 center = modelViewMatrix * vec4(pose.xyz, 1.);
    float behind = modelViewMatrix[3].z - center.z;
    float size = pose.w * smoothstep(1., 6., behind);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position * size + pose.xyz, 1.);
    float mist = min(.9, uHaze + .4 * smoothstep(40., 68., -center.z));
    vColor = mix(color * uTint, uSky, mist);
  }
`;
const fragmentShader = `
  varying vec3 vColor;
  void main() {
    gl_FragColor = vec4(vColor, 1.);
    #include <colorspace_fragment>
  }
`;

export default function SkyIslands({
  active, reduced, magic, time, rain, cloudCover,
}: SkyIslandsProps) {
  const geometry = useMemo(buildSkyIslands, []);
  const tint = useMemo(
    () => new Color(magic ? "#476eca" : timeTints[time]),
    [magic, time],
  );
  const clearHaze = time === "night" ? 0.48 : 0.28 + cloudCover * 0.0015;
  const haze = magic ? 0.37 : rain ? 0.46 : clearHaze;
  const material = useRef<ShaderMaterial>(null);
  const elapsed = useRef(0);
  const painted = useRef(Number(magic));
  const [uniforms] = useState(() => ({
    uPine: { value: new Vector4() },
    uGarden: { value: new Vector4() },
    uSky: { value: new Color() },
    uTint: { value: tint.clone() },
    uHaze: { value: haze },
  }));

  useFrame((_, delta) => {
    if (!active || document.hidden || !material.current) return;
    const dt = Math.min(delta, 0.05);
    if (!reduced) elapsed.current += dt;
    const amount = reduced ? 1 : 1 - Math.exp(-4.8 * dt);
    const u = material.current.uniforms;
    u.uTint.value.lerp(tint, amount);
    u.uHaze.value = MathUtils.lerp(u.uHaze.value, haze, amount);
    painted.current = MathUtils.lerp(painted.current, Number(magic), amount);
  });

  return (
    <mesh
      name="DistantGardens"
      rotation-y={overviewYaw}
      frustumCulled={false}
      raycast={() => null}
      onBeforeRender={(_, scene, camera) => {
        // Postcards can have a different lens from the interactive view.
        if (!material.current) return;
        const u = material.current.uniforms;
        const m = camera.projectionMatrix.elements;
        placeSkyIslands(
          u.uPine.value, u.uGarden.value,
          1 / m[0], m[5] / m[0],
          elapsed.current, painted.current,
        );
        if (scene.fog) u.uSky.value.copy(scene.fog.color);
        material.current.uniformsNeedUpdate = true;
      }}
    >
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[geometry.position, 3]} />
        <bufferAttribute attach="attributes-color" args={[geometry.color, 3]} />
        <bufferAttribute attach="attributes-aIsland" args={[geometry.island, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        side={DoubleSide}
        vertexColors
        toneMapped={false}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
      />
    </mesh>
  );
}
