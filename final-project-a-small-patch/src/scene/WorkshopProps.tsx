import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { addAOCoordinates, useSurfaceMaps } from "./useSurfaceMaps";

const NO_RAYCAST = () => undefined;
const GOLD = "#b69a5d";
const ELLIPSE = 1.58 / 2.52;
const FLAME_GLOW = new THREE.Color().setRGB(3.8, 1.5, 0.32);
const FLAME_CORE = new THREE.Color().setRGB(5.5, 3.4, 1.0);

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
  const maps = useSurfaceMaps("wood", 3.2, 1.8);
  return (
    <group>
      <mesh
        position={[0, -0.455, 0]}
        scale={[1, 1, 0.66]}
        receiveShadow
        castShadow
        raycast={NO_RAYCAST}
      >
        <cylinderGeometry
          args={[2.86, 2.82, 0.11, 80]}
          onUpdate={addAOCoordinates}
        />
        <meshStandardMaterial
          {...maps}
          color={maps.map ? "#d7c3a6" : "#62442e"}
          roughness={0.95}
          normalScale={[0.75, 0.75]}
          aoMapIntensity={0.75}
          metalness={maps.metalnessMap ? 1 : 0}
        />
      </mesh>
      <mesh
        position={[0, -0.514, 0]}
        scale={[1, 1, 0.66]}
        castShadow
        raycast={NO_RAYCAST}
      >
        <cylinderGeometry
          args={[2.79, 2.77, 0.035, 80]}
          onUpdate={addAOCoordinates}
        />
        <meshStandardMaterial
          {...maps}
          color={maps.map ? "#a28a6b" : "#392d23"}
          roughness={0.95}
          normalScale={[0.6, 0.6]}
          aoMapIntensity={0.75}
          metalness={maps.metalnessMap ? 1 : 0}
        />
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
    <group position={[x, -0.395, z]} rotation={[0, 0, x < 0 ? -0.025 : 0.035]}>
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
            color={FLAME_GLOW}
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
          <meshBasicMaterial color={FLAME_CORE} toneMapped={false} />
        </mesh>
      </group>
      <pointLight
        position={[0, tip + 0.06, 0]}
        intensity={1.3}
        distance={2.4}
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
    <group
      position={[x, -0.395, z]}
      scale={scale}
      rotation={[0.015, x * 0.12, x < 0 ? -0.045 : 0.025]}
    >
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

function Lantern() {
  return (
    <group position={[-2.43, -0.395, 0.48]} rotation={[0, 0.25, -0.045]}>
      <mesh position={[0, 0.025, 0]} castShadow raycast={NO_RAYCAST}>
        <cylinderGeometry args={[0.135, 0.16, 0.05, 6]} />
        <meshStandardMaterial
          color="#504631"
          roughness={0.72}
          metalness={0.55}
        />
      </mesh>
      <mesh position={[0, 0.235, 0]} raycast={NO_RAYCAST}>
        <cylinderGeometry args={[0.075, 0.085, 0.3, 6]} />
        <meshBasicMaterial
          color={FLAME_GLOW}
          toneMapped={false}
          transparent
          opacity={0.82}
        />
      </mesh>
      {[0, 1, 2, 3].map((index) => {
        const angle = (index * Math.PI) / 2 + Math.PI / 4;
        return (
          <mesh
            key={index}
            position={[Math.cos(angle) * 0.115, 0.25, Math.sin(angle) * 0.115]}
            castShadow
            raycast={NO_RAYCAST}
          >
            <cylinderGeometry args={[0.009, 0.012, 0.4, 5]} />
            <meshStandardMaterial
              color="#726044"
              roughness={0.65}
              metalness={0.6}
            />
          </mesh>
        );
      })}
      <mesh position={[0, 0.46, 0]} castShadow raycast={NO_RAYCAST}>
        <coneGeometry args={[0.16, 0.13, 6]} />
        <meshStandardMaterial
          color="#665339"
          roughness={0.67}
          metalness={0.55}
        />
      </mesh>
      <mesh position={[0, 0.565, 0]} raycast={NO_RAYCAST}>
        <torusGeometry args={[0.045, 0.008, 5, 12]} />
        <meshStandardMaterial
          color="#9c8152"
          roughness={0.62}
          metalness={0.55}
        />
      </mesh>
      <pointLight
        position={[0, 0.29, 0.06]}
        color="#ffb25f"
        intensity={2.1}
        distance={3.4}
        decay={2}
      />
    </group>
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
      <HerbBottle x={1.38} z={-1.6} color="#5c454e" scale={0.72} />
      <Lantern />
    </group>
  );
}
