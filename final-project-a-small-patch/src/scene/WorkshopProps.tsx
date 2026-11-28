import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const NO_RAYCAST = () => undefined;
const GOLD = "#b69a5d";
const ELLIPSE = 1.58 / 2.52;

function EllipticalBand({
  radius,
  height,
  thickness = 0.018,
}: {
  radius: number;
  height: number;
  thickness?: number;
}) {
  return (
    <mesh
      position={[0, height, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      scale={[1, ELLIPSE, 1]}
      raycast={NO_RAYCAST}
    >
      <torusGeometry args={[radius, thickness, 6, 96]} />
      <meshStandardMaterial color={GOLD} roughness={0.48} metalness={0.58} />
    </mesh>
  );
}

function CultivatingVessel() {
  const profile = useMemo(
    () =>
      [
        [0, -0.39],
        [2.25, -0.39],
        [2.43, -0.33],
        [2.59, -0.17],
        [2.65, -0.045],
        [2.65, -0.018],
        [2.58, -0.018],
        [2.5, -0.2],
        [2.34, -0.3],
        [0, -0.3],
      ].map(([radius, height]) => new THREE.Vector2(radius, height)),
    [],
  );
  return (
    <group>
      <mesh
        scale={[1, 1, ELLIPSE]}
        receiveShadow
        castShadow
        raycast={NO_RAYCAST}
      >
        <latheGeometry args={[profile, 96]} />
        <meshStandardMaterial
          color="#243e33"
          roughness={0.62}
          metalness={0.16}
        />
      </mesh>
      <EllipticalBand radius={2.625} height={-0.006} thickness={0.026} />
      <EllipticalBand radius={2.48} height={-0.29} thickness={0.012} />
      {Array.from({ length: 22 }, (_, index) => {
        const angle = (index / 22) * Math.PI * 2;
        return (
          <mesh
            key={index}
            position={[
              Math.cos(angle) * 2.6,
              -0.145,
              Math.sin(angle) * 2.6 * ELLIPSE,
            ]}
            rotation={[0, -angle + Math.PI / 2, 0]}
            scale={[0.022, 0.043, 0.008]}
            raycast={NO_RAYCAST}
          >
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color="#a98c51"
              roughness={0.65}
              metalness={0.45}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function WoodenStand() {
  return (
    <group>
      <mesh
        position={[0, -0.455, 0]}
        scale={[1, 1, 0.66]}
        receiveShadow
        castShadow
        raycast={NO_RAYCAST}
      >
        <cylinderGeometry args={[2.86, 2.82, 0.11, 80]} />
        <meshStandardMaterial color="#62442e" roughness={0.95} />
      </mesh>
      <mesh
        position={[0, -0.514, 0]}
        scale={[1, 1, 0.66]}
        castShadow
        raycast={NO_RAYCAST}
      >
        <cylinderGeometry args={[2.79, 2.77, 0.035, 80]} />
        <meshStandardMaterial color="#392d23" roughness={0.9} />
      </mesh>
      {[2.7, 2.76, 2.82].map((radius, index) => (
        <mesh
          key={radius}
          position={[0.008 * index, -0.398, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[1, 0.66, 1]}
          raycast={NO_RAYCAST}
        >
          <ringGeometry args={[radius, radius + 0.004, 80]} />
          <meshBasicMaterial
            color="#b68c57"
            transparent
            opacity={0.28}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {[-1.72, 1.72].flatMap((x) =>
        [-0.74, 0.74].map((z) => (
          <group key={`${x}-${z}`} position={[x, -0.58, z]}>
            <mesh castShadow raycast={NO_RAYCAST}>
              <cylinderGeometry args={[0.11, 0.085, 0.13, 8]} />
              <meshStandardMaterial color="#453526" roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.055, 0]} raycast={NO_RAYCAST}>
              <cylinderGeometry args={[0.087, 0.1, 0.035, 10]} />
              <meshStandardMaterial
                color={GOLD}
                roughness={0.6}
                metalness={0.5}
              />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
}

function Candle({
  x,
  z,
  height,
  motion,
}: {
  x: number;
  z: number;
  height: number;
  motion: boolean;
}) {
  const flame = useRef<THREE.Group>(null);
  const waxBase = 0.27;
  const tip = waxBase + height;
  useFrame(({ clock }) => {
    if (!motion || !flame.current) return;
    const phase = clock.elapsedTime * ((Math.PI * 2) / 3.6) + (x > 0 ? 1.4 : 0);
    flame.current.rotation.z = Math.sin(phase) * 0.045;
    flame.current.scale.y = 1 + Math.sin(phase + 0.6) * 0.035;
  });
  return (
    <group position={[x, -0.395, z]}>
      <mesh castShadow raycast={NO_RAYCAST}>
        <cylinderGeometry args={[0.105, 0.13, 0.04, 20]} />
        <meshStandardMaterial
          color="#8d7446"
          roughness={0.57}
          metalness={0.64}
        />
      </mesh>
      <mesh position={[0, 0.12, 0]} castShadow raycast={NO_RAYCAST}>
        <cylinderGeometry args={[0.025, 0.04, 0.22, 12]} />
        <meshStandardMaterial color={GOLD} roughness={0.5} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.245, 0]} castShadow raycast={NO_RAYCAST}>
        <cylinderGeometry args={[0.085, 0.055, 0.05, 18]} />
        <meshStandardMaterial color={GOLD} roughness={0.55} metalness={0.6} />
      </mesh>
      <mesh
        position={[0, waxBase + height / 2, 0]}
        castShadow
        raycast={NO_RAYCAST}
      >
        <cylinderGeometry args={[0.048, 0.055, height, 16]} />
        <meshStandardMaterial color="#dbcd9e" roughness={0.95} />
      </mesh>
      {[0.3, 2.4, 4.5].map((angle, index) => (
        <mesh
          key={angle}
          position={[
            Math.cos(angle) * 0.047,
            tip - 0.055 - index * 0.015,
            Math.sin(angle) * 0.047,
          ]}
          scale={[0.009, 0.05 + index * 0.01, 0.009]}
          raycast={NO_RAYCAST}
        >
          <sphereGeometry args={[1, 6, 6]} />
          <meshStandardMaterial color="#e1d4ab" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, tip + 0.014, 0]} raycast={NO_RAYCAST}>
        <cylinderGeometry args={[0.004, 0.004, 0.03, 5]} />
        <meshBasicMaterial color="#4b3524" />
      </mesh>
      <group ref={flame} position={[0, tip + 0.02, 0]}>
        <mesh
          position={[0, 0.045, 0]}
          scale={[0.025, 0.067, 0.025]}
          raycast={NO_RAYCAST}
        >
          <sphereGeometry args={[1, 10, 10]} />
          <meshBasicMaterial
            color="#f6b657"
            toneMapped={false}
            transparent
            opacity={0.86}
            depthWrite={false}
          />
        </mesh>
        <mesh
          position={[0, 0.024, 0.004]}
          scale={[0.012, 0.036, 0.012]}
          raycast={NO_RAYCAST}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial color="#ffe4a1" toneMapped={false} />
        </mesh>
      </group>
      <pointLight
        position={[0, tip + 0.06, 0]}
        intensity={0.55}
        distance={1.7}
        decay={2}
        color="#ffb75b"
      />
    </group>
  );
}

function HerbBottle({
  x,
  z,
  color,
  scale = 1,
}: {
  x: number;
  z: number;
  color: string;
  scale?: number;
}) {
  const profile = useMemo(
    () =>
      [
        [0, 0],
        [0.09, 0],
        [0.13, 0.035],
        [0.13, 0.22],
        [0.115, 0.26],
        [0.055, 0.32],
        [0.05, 0.42],
        [0.065, 0.425],
        [0.065, 0.445],
        [0, 0.445],
      ].map(([radius, height]) => new THREE.Vector2(radius, height)),
    [],
  );
  return (
    <group position={[x, -0.395, z]} scale={scale}>
      <mesh castShadow receiveShadow raycast={NO_RAYCAST}>
        <latheGeometry args={[profile, 20]} />
        <meshStandardMaterial color={color} roughness={0.38} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0.153, 0]} raycast={NO_RAYCAST}>
        <cylinderGeometry args={[0.132, 0.132, 0.13, 20, 1, true]} />
        <meshStandardMaterial
          color="#c8b790"
          roughness={1}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0.463, 0]} raycast={NO_RAYCAST}>
        <cylinderGeometry args={[0.053, 0.05, 0.067, 10]} />
        <meshStandardMaterial color="#a68b61" roughness={1} />
      </mesh>
      <mesh
        position={[0, 0.337, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={NO_RAYCAST}
      >
        <torusGeometry args={[0.055, 0.005, 5, 16]} />
        <meshStandardMaterial color={GOLD} roughness={0.65} metalness={0.3} />
      </mesh>
      <group position={[0, 0.15, 0.134]} rotation={[0, 0, -0.18]}>
        <mesh raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.002, 0.002, 0.08, 4]} />
          <meshBasicMaterial color="#4b5940" />
        </mesh>
        {[-1, 1].flatMap((side) =>
          [0, 1].map((row) => (
            <mesh
              key={`${side}-${row}`}
              position={[side * 0.011, row * 0.027 - 0.012, 0]}
              rotation={[0, 0, side * -0.85]}
              scale={[0.006, 0.016, 0.0015]}
              raycast={NO_RAYCAST}
            >
              <sphereGeometry args={[1, 6, 5]} />
              <meshBasicMaterial color="#4b5940" />
            </mesh>
          )),
        )}
      </group>
    </group>
  );
}

function GoldenMotes({ motion }: { motion: boolean }) {
  const particles = useRef<THREE.Points>(null);
  const origins = useMemo(
    () =>
      new Float32Array([
        -1.75, 0.72, 0.15, -0.8, 1.28, -0.55, 0.22, 1.48, -0.25, 1.55, 0.66,
        -0.55, 0.85, 0.96, 0.9, -0.3, 0.48, 1.15,
      ]),
    [],
  );
  const geometry = useMemo(() => {
    const result = new THREE.BufferGeometry();
    result.setAttribute(
      "position",
      new THREE.BufferAttribute(origins.slice(), 3),
    );
    return result;
  }, [origins]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock }) => {
    if (!motion || !particles.current) return;
    const positions = geometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    for (let index = 0; index < 6; index++) {
      const phase = clock.elapsedTime * 0.26 + index * 1.7;
      positions.setXYZ(
        index,
        origins[index * 3] + Math.sin(phase) * 0.045,
        origins[index * 3 + 1] + Math.cos(phase * 0.8) * 0.035,
        origins[index * 3 + 2],
      );
    }
    positions.needsUpdate = true;
  });
  return (
    <points ref={particles} geometry={geometry} raycast={NO_RAYCAST}>
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={`void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = 5.0; }`}
        fragmentShader={`void main() { float d = length(gl_PointCoord - vec2(0.5)); float glow = 1.0 - smoothstep(0.0, 0.5, d); gl_FragColor = vec4(1.0, 0.72, 0.31, glow * glow * 0.64); }`}
      />
    </points>
  );
}

export default function WorkshopProps({ motion }: { motion: boolean }) {
  return (
    <group>
      <WoodenStand />
      <CultivatingVessel />
      <Candle x={-2.5} z={-0.7} height={0.35} motion={motion} />
      <Candle x={2.5} z={0.7} height={0.26} motion={motion} />
      <HerbBottle x={1.75} z={-1.4} color="#36564a" scale={1.13} />
      <HerbBottle x={-1.6} z={-1.45} color="#775132" scale={0.95} />
      <GoldenMotes motion={motion} />
    </group>
  );
}
