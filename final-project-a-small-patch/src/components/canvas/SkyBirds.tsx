import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  Object3D,
} from "three";
import type { InstancedMesh } from "three";
import { useGardenStore } from "../../store/useGardenStore";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useGardenMotion } from "./GardenMotion";
import { birdFlight } from "../../data/skyLife";

/** Three small silhouettes (two on mobile), in a single unlit draw call. */
export default function SkyBirds() {
  const daylight = useGardenStore(
    (s) => s.timeOfDay === "day" && s.weather === "clear",
  );
  const compact = useThree((s) => s.size.width <= 700);
  const reduced = useReducedMotion();
  const motion = useGardenMotion();
  const mesh = useRef<InstancedMesh>(null);
  const count = compact ? 2 : 3;
  const stamp = useMemo(() => new Object3D(), []);
  const geometry = useMemo(() => {
    const shape = new BufferGeometry();
    shape.setAttribute(
      "position",
      new Float32BufferAttribute(
        [
          0, 0, 0.12, -0.33, 0, -0.05, -0.13, 0, -0.12, 0, 0, 0.12, -0.13, 0,
          -0.12, 0, 0, -0.06, 0, 0, 0.12, 0.13, 0, -0.12, 0.33, 0, -0.05, 0, 0,
          0.12, 0, 0, -0.06, 0.13, 0, -0.12, -0.035, 0.025, -0.1, 0, 0.025,
          0.18, 0.035, 0.025, -0.1, 0, 0, -0.06, -0.06, 0, -0.23, 0.06, 0,
          -0.23,
        ],
        3,
      ),
    );
    shape.setAttribute(
      "aFlap",
      new InstancedBufferAttribute(new Float32Array(3), 1),
    );
    shape.setAttribute(
      "aOpacity",
      new InstancedBufferAttribute(new Float32Array(3), 1),
    );
    return shape;
  }, []);
  useFrame(() => {
    if (!mesh.current) return;
    const flaps = geometry.getAttribute("aFlap"),
      opacity = geometry.getAttribute("aOpacity");
    let flying = false;
    for (let i = 0; i < count; i++) {
      const flight = birdFlight(motion.current.time, i);
      flying ||= flight.visible;
      stamp.position.set(...flight.position);
      stamp.rotation.set(0, flight.heading, 0);
      stamp.scale.setScalar(1 - i * 0.1);
      stamp.updateMatrix();
      mesh.current.setMatrixAt(i, stamp.matrix);
      flaps.setX(i, flight.flap);
      opacity.setX(i, flight.visible ? flight.opacity : 0);
    }
    mesh.current.visible = flying;
    mesh.current.instanceMatrix.needsUpdate = true;
    flaps.needsUpdate = true;
    opacity.needsUpdate = true;
  });
  if (!daylight || reduced) return null;
  return (
    <instancedMesh
      ref={mesh}
      geometry={geometry}
      args={[undefined, undefined, count]}
      frustumCulled={false}
      raycast={() => null}
    >
      <shaderMaterial
        transparent
        depthWrite={false}
        toneMapped={false}
        side={DoubleSide}
        forceSinglePass
        vertexShader={`attribute float aFlap; attribute float aOpacity; varying float vOpacity; void main(){vec3 p=position; p.y += abs(p.x)*aFlap; vOpacity=aOpacity; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}`}
        fragmentShader={`varying float vOpacity; void main(){if(vOpacity<.01)discard;gl_FragColor=vec4(.33,.41,.40,vOpacity);}`}
      />
    </instancedMesh>
  );
}
