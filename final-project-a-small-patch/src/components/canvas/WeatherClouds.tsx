import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Color, InstancedBufferAttribute, Object3D } from "three";
import type { InstancedMesh } from "three";
import { createCloudGeometry } from "./cloudGeometry";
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
    float rim = smoothstep(0.0, 0.16, abs(dot(n, normalize(vView))));
    float alpha = uOpacity * vOpacity * rim;
    if (alpha < 0.015) discard;
    gl_FragColor = vec4(mix(uShade, uLight, 0.3 + light * 0.7), alpha);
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
const distantCenters: Vec3[] = [
  [-14, 1.5, -10],
  [5, 1, -16],
  [-17, 3, -20],
  [12, 2, -23],
];
const colors = {
  day: { clear: ["#fffdf4", "#c7d9df"], rain: ["#dbe4e9", "#879eaa"] },
  dusk: { clear: ["#f7d3bb", "#b99cae"], rain: ["#d6c4d2", "#8f829e"] },
  night: { clear: ["#9bb8d1", "#445f7b"], rain: ["#879db4", "#354e68"] },
};

/** One closed shell per cloud: shared geometry/material and one draw call. */
export default function WeatherClouds() {
  const magic = useGardenStore((s) => s.magicMode);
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
  const farCount = width <= 700 ? 2 : 4;
  const instances = count + farCount;
  const geometry = useMemo(createCloudGeometry, []);
  const dummy = useMemo(() => new Object3D(), []);
  const opacities = useMemo(
    () => new InstancedBufferAttribute(new Float32Array(instances).fill(1), 1),
    [instances],
  );
  const uniforms = useMemo(
    () => ({
      uLight: { value: new Color(magic ? "#3E63C8" : colors[timeOfDay][weather][0]) },
      uShade: { value: new Color(magic ? "#0B1E4B" : colors[timeOfDay][weather][1]) },
      uOpacity: { value: magic ? 0.26 : 0.76 + density * 0.16 },
    }),
    [timeOfDay, weather, density, magic],
  );
  const update = useCallback(() => {
    if (!mesh.current) return;
    const time = reduced ? 0 : elapsed.current;
    const scale = 0.83 + density * 0.31;
    for (let cloud = 0; cloud < instances; cloud++) {
      const far = cloud >= count;
      const base = far ? distantCenters[cloud - count] : centers[cloud];
      const speed = far ? 0.3 : 1;
      const center: Vec3 = [
        base[0] + Math.sin(time * speed * 0.045 + cloud * 1.7) * 0.34,
        base[1] + Math.sin(time * speed * 0.03 + cloud) * 0.06,
        base[2] + Math.cos(time * speed * 0.037 + cloud) * 0.2,
      ];
      const opacity = cloudSightlineOpacity(center, [
        camera.position.x,
        camera.position.y,
        camera.position.z,
      ]);
      dummy.position.set(...center);
      if (far) dummy.scale.set(1.8, 0.45, 0.95);
      else dummy.scale.setScalar(scale);
      dummy.rotation.set(0, cloud * 0.37, 0);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(cloud, dummy.matrix);
      opacities.setX(cloud, opacity * (far ? 0.38 : 1));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    opacities.needsUpdate = true;
  }, [camera, count, instances, density, dummy, opacities, reduced]);
  useLayoutEffect(() => {
    geometry.setAttribute("aOpacity", opacities);
    update();
    invalidate();
  }, [update, uniforms, active, invalidate, geometry, opacities]);
  useFrame((_, delta) => {
    if (!active || document.hidden) return;
    elapsed.current += weatherFrameDelta(delta, active, reduced);
    update();
    if (!reduced && instances) invalidate();
  });
  if (!instances) return null;
  return (
    <instancedMesh
      key={instances}
      ref={mesh}
      geometry={geometry}
      args={[undefined, undefined, instances]}
      frustumCulled={false}
      raycast={() => null}
    >
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={cloudVertex}
        fragmentShader={cloudFragment}
        transparent
        depthWrite
        toneMapped={false}
      />
    </instancedMesh>
  );
}
