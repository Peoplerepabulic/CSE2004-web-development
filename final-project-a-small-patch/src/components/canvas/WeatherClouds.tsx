import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Color, InstancedBufferAttribute, Object3D } from "three";
import type { InstancedMesh } from "three";
import type { Vec3 } from "../../data/gardenTypes";
import {
  cloudDensity,
  cloudSightlineOpacity,
  weatherFrameDelta,
} from "../../data/weatherEffects";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useSceneActive } from "../../hooks/useSceneActive";
import { useGardenStore } from "../../store/useGardenStore";

const cloudVertex = `
  attribute float aOpacity;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vOpacity;
  void main() {
    vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vec3 scales = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    vNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * (normal / (scales * scales)));
    vView = cameraPosition - world.xyz;
    vOpacity = aOpacity;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;
const cloudFragment = `
  uniform vec3 uLight;
  uniform vec3 uShade;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    float light = clamp(dot(n, normalize(vec3(-0.35, 0.9, 0.3))) * 0.5 + 0.55, 0.0, 1.0);
    float rim = smoothstep(0.0, 0.27, abs(dot(n, normalize(vView))));
    float alpha = uOpacity * vOpacity * rim;
    if (alpha < 0.015) discard;
    gl_FragColor = vec4(mix(uShade, uLight, light), alpha);
    #include <colorspace_fragment>
  }
`;
const centers: Vec3[] = [
  [-6.1, 3.25, -0.7],
  [4.7, 3.65, -4.7],
  [-2.8, 4.15, -5.5],
  [6.5, 3.35, 1.3],
  [-4.4, 3.4, 4.7],
];
const puffs = [
  [0, 0, 0, 1.2, 0.5, 0.65],
  [-0.9, -0.04, 0.06, 0.75, 0.42, 0.54],
  [0.9, -0.02, 0.03, 0.78, 0.44, 0.56],
  [-0.42, 0.29, -0.07, 0.68, 0.56, 0.54],
  [0.42, 0.32, -0.11, 0.72, 0.58, 0.56],
  [0.02, 0.12, 0.35, 0.74, 0.4, 0.5],
];
const colors = {
  day: { clear: ["#fffdf4", "#c7d9df"], rain: ["#dbe4e9", "#879eaa"] },
  dusk: { clear: ["#f7d3bb", "#b99cae"], rain: ["#d6c4d2", "#8f829e"] },
  night: { clear: ["#9bb8d1", "#445f7b"], rain: ["#879db4", "#354e68"] },
};

/** Volumetric ellipsoid clusters: shared geometry/material, one draw call. */
export default function WeatherClouds() {
  const weather = useGardenStore((state) => state.weather);
  const timeOfDay = useGardenStore((state) => state.timeOfDay);
  const cover = useGardenStore((state) => state.liveCloudCover);
  const width = useThree((state) => state.size.width);
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const active = useSceneActive();
  const reduced = useReducedMotion();
  const mesh = useRef<InstancedMesh>(null);
  const elapsed = useRef(0);
  const { density, count } = cloudDensity(weather, cover, width <= 700);
  const puffCount = width <= 700 ? 4 : puffs.length;
  const instances = count * puffCount;
  const dummy = useMemo(() => new Object3D(), []);
  const opacities = useMemo(
    () => new InstancedBufferAttribute(new Float32Array(instances).fill(1), 1),
    [instances],
  );
  const uniforms = useMemo(
    () => ({
      uLight: { value: new Color(colors[timeOfDay][weather][0]) },
      uShade: { value: new Color(colors[timeOfDay][weather][1]) },
      uOpacity: { value: 0.55 + density * 0.24 },
    }),
    [timeOfDay, weather, density],
  );
  const update = useCallback(() => {
    if (!mesh.current) return;
    const time = reduced ? 0 : elapsed.current;
    const scale = 0.83 + density * 0.31;
    for (let cloud = 0; cloud < count; cloud++) {
      const base = centers[cloud];
      const center: Vec3 = [
        base[0] + Math.sin(time * 0.045 + cloud * 1.7) * 0.34,
        base[1] + Math.sin(time * 0.03 + cloud) * 0.06,
        base[2] + Math.cos(time * 0.037 + cloud) * 0.2,
      ];
      const opacity = cloudSightlineOpacity(center, [
        camera.position.x,
        camera.position.y,
        camera.position.z,
      ]);
      for (let puff = 0; puff < puffCount; puff++) {
        const part = puffs[puff];
        const index = cloud * puffCount + puff;
        dummy.position.set(
          center[0] + part[0] * scale,
          center[1] + part[1] * scale,
          center[2] + part[2] * scale,
        );
        dummy.scale.set(part[3] * scale, part[4] * scale, part[5] * scale);
        dummy.rotation.set(0, cloud * 0.37, 0);
        dummy.updateMatrix();
        mesh.current.setMatrixAt(index, dummy.matrix);
        opacities.setX(index, opacity);
      }
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    opacities.needsUpdate = true;
  }, [camera, count, density, dummy, opacities, puffCount, reduced]);
  useLayoutEffect(() => {
    update();
    invalidate();
  }, [update, uniforms, active, invalidate]);
  useFrame((_, delta) => {
    if (!active || document.hidden) return;
    elapsed.current += weatherFrameDelta(delta, active, reduced);
    update();
    if (!reduced && count) invalidate();
  });
  if (!instances) return null;
  return (
    <instancedMesh
      key={instances}
      ref={mesh}
      args={[undefined, undefined, instances]}
      frustumCulled={false}
      raycast={() => null}
    >
      <icosahedronGeometry args={[1, 2]}>
        <primitive attach="attributes-aOpacity" object={opacities} />
      </icosahedronGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={cloudVertex}
        fragmentShader={cloudFragment}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </instancedMesh>
  );
}
