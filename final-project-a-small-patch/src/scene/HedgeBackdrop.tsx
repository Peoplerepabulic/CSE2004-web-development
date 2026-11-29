import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { addAOCoordinates, useSurfaceMaps } from "./useSurfaceMaps";

const NO_RAYCAST = () => undefined;
const WINDOW_GLOW = new THREE.Color().setRGB(3.2, 1.05, 0.24);

function DriedHerbs({ x, y, scale }: { x: number; y: number; scale: number }) {
  const leaf = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.033, 0.045, 0, 0.105);
    shape.quadraticCurveTo(-0.023, 0.045, 0, 0);
    return new THREE.ShapeGeometry(shape, 4);
  }, []);
  useEffect(() => () => leaf.dispose(), [leaf]);
  return (
    <group
      position={[x, y, -1.97]}
      scale={scale}
      rotation={[0.05, x * 0.15, x * 0.08]}
    >
      <mesh position={[0, -0.08, 0]} raycast={NO_RAYCAST}>
        <cylinderGeometry args={[0.007, 0.006, 0.16, 5]} />
        <meshStandardMaterial color="#a68a5c" roughness={1} />
      </mesh>
      {[0, 1, 2, 3, 4].map((index) => (
        <group
          key={index}
          rotation={[0.08 * (index - 2), index * 2.4, (index - 2) * 0.055]}
        >
          <mesh position={[0, -0.235, 0]} raycast={NO_RAYCAST}>
            <cylinderGeometry args={[0.004, 0.003, 0.31, 4]} />
            <meshStandardMaterial color="#6e7350" roughness={1} />
          </mesh>
          {[0, 1, 2].map((row) => (
            <mesh
              key={row}
              geometry={leaf}
              position={[0, -0.15 - row * 0.072, 0]}
              rotation={[0.3, index, Math.PI + (row % 2 ? 0.7 : -0.7)]}
              raycast={NO_RAYCAST}
            >
              <meshStandardMaterial
                color={index % 2 ? "#737951" : "#8a8058"}
                roughness={1}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
          <mesh
            position={[0, -0.405, 0]}
            scale={[0.018, 0.043, 0.018]}
            raycast={NO_RAYCAST}
          >
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={index % 2 ? "#756979" : "#8c7a78"}
              roughness={1}
            />
          </mesh>
        </group>
      ))}
      <mesh
        position={[0, -0.125, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={NO_RAYCAST}
      >
        <torusGeometry args={[0.025, 0.005, 4, 10]} />
        <meshStandardMaterial color="#ba9b68" roughness={1} />
      </mesh>
    </group>
  );
}

export default function HedgeBackdrop() {
  const stoneMaps = useSurfaceMaps("stone", 1.4, 1);
  const woodMaps = useSurfaceMaps("wood", 1, 2.5);
  const block = useMemo(() => {
    const geometry = new RoundedBoxGeometry(1, 1, 1, 2, 0.06);
    addAOCoordinates(geometry);
    return geometry;
  }, []);
  const stone = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        ...stoneMaps,
        color: stoneMaps.map ? "#d5d3c9" : "#626860",
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.95,
        metalness: stoneMaps.metalnessMap ? 1 : 0,
        aoMapIntensity: 0.75,
      }),
    [stoneMaps],
  );
  const wood = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        ...woodMaps,
        color: woodMaps.map ? "#d1c4ae" : "#635344",
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.94,
        metalness: woodMaps.metalnessMap ? 1 : 0,
        aoMapIntensity: 0.75,
      }),
    [woodMaps],
  );
  useEffect(() => () => block.dispose(), [block]);
  useEffect(() => () => stone.dispose(), [stone]);
  useEffect(() => () => wood.dispose(), [wood]);

  return (
    <group>
      {/* A low boundary stays behind the editable bed, leaving the flowers clear. */}
      {[0, 1].flatMap((row) =>
        Array.from({ length: 9 }, (_, index) => {
          const x = -2.35 + index * 0.57 + row * 0.12;
          const width = 0.54 + Math.sin(index * 2.1 + row) * 0.045;
          return (
            <mesh
              key={`${row}-${index}`}
              geometry={block}
              material={stone}
              position={[
                x,
                -0.43 + row * 0.345,
                -2.04 + Math.sin(index * 2.9) * 0.035,
              ]}
              scale={[width, 0.32 + Math.sin(index) * 0.025, 0.32]}
              rotation={[
                0,
                Math.sin(index) * 0.035,
                Math.cos(index * 2) * 0.025,
              ]}
              castShadow
              receiveShadow
              raycast={NO_RAYCAST}
            />
          );
        }),
      )}
      {Array.from({ length: 8 }, (_, index) => (
        <mesh
          key={index}
          geometry={block}
          material={stone}
          position={[
            -2.22 + index * 0.64,
            0.13 + Math.sin(index * 1.5) * 0.018,
            -2.02,
          ]}
          scale={[0.62, 0.13, 0.39]}
          rotation={[0.025, Math.sin(index) * 0.045, 0]}
          castShadow
          receiveShadow
          raycast={NO_RAYCAST}
        />
      ))}

      {/* Crooked battens and a hand-tied herb rail, rather than a room wall. */}
      {[0.52, 0.89, 1.25, 1.64, 2.02, 2.39].map((x, index) => {
        const height = 0.88 + Math.sin(index * 1.8) * 0.14;
        return (
          <mesh
            key={x}
            geometry={block}
            material={wood}
            position={[x, height / 2 - 0.14, -2.12]}
            scale={[0.12 + (index % 2) * 0.025, height, 0.1]}
            rotation={[0.035, 0, Math.sin(index * 2.3) * 0.065]}
            castShadow
            receiveShadow
            raycast={NO_RAYCAST}
          />
        );
      })}
      {[0.25, 0.62].map((y, index) => (
        <mesh
          key={y}
          geometry={block}
          material={wood}
          position={[1.44, y, -2.055]}
          scale={[2.15, 0.095, 0.075]}
          rotation={[0, 0, index ? 0.035 : -0.028]}
          castShadow
          receiveShadow
          raycast={NO_RAYCAST}
        />
      ))}
      <mesh
        position={[1.43, 0.91, -1.99]}
        rotation={[0, 0, Math.PI / 2 + 0.035]}
        raycast={NO_RAYCAST}
      >
        <cylinderGeometry args={[0.005, 0.005, 1.88, 5]} />
        <meshStandardMaterial color="#9a8057" roughness={1} />
      </mesh>
      <DriedHerbs x={0.84} y={0.94} scale={0.8} />
      <DriedHerbs x={1.43} y={0.91} scale={1.05} />
      <DriedHerbs x={2.06} y={0.89} scale={0.9} />

      {/* A small lit window forms a warm anchor behind the garden. */}
      <group position={[-1.48, 0.72, -2.08]} rotation={[0, 0.035, -0.035]}>
        <mesh
          geometry={block}
          material={wood}
          scale={[1.06, 1.28, 0.14]}
          castShadow
          receiveShadow
          raycast={NO_RAYCAST}
        />
        <mesh position={[0, 0.04, 0.078]} raycast={NO_RAYCAST}>
          <planeGeometry args={[0.66, 0.87]} />
          <meshBasicMaterial color={WINDOW_GLOW} toneMapped={false} />
        </mesh>
        {[-0.37, 0.37].map((x) => (
          <mesh
            key={x}
            geometry={block}
            material={wood}
            position={[x, 0.04, 0.13]}
            scale={[0.085, 1.03, 0.1]}
            castShadow
            raycast={NO_RAYCAST}
          />
        ))}
        {[-0.46, 0.53].map((y) => (
          <mesh
            key={y}
            geometry={block}
            material={wood}
            position={[0, y, 0.13]}
            scale={[0.87, 0.09, 0.12]}
            castShadow
            raycast={NO_RAYCAST}
          />
        ))}
        <mesh
          geometry={block}
          material={wood}
          position={[0, 0.04, 0.14]}
          scale={[0.045, 0.92, 0.07]}
          castShadow
          raycast={NO_RAYCAST}
        />
        <mesh
          geometry={block}
          material={wood}
          position={[0, 0.035, 0.14]}
          scale={[0.73, 0.045, 0.07]}
          castShadow
          raycast={NO_RAYCAST}
        />
        <mesh
          geometry={block}
          material={wood}
          position={[-0.56, 0.04, 0.16]}
          rotation={[0, -0.48, -0.02]}
          scale={[0.25, 1.02, 0.08]}
          castShadow
          raycast={NO_RAYCAST}
        />
        <mesh
          geometry={block}
          material={wood}
          position={[0, 0.73, 0.05]}
          rotation={[0.18, 0, -0.025]}
          scale={[1.3, 0.095, 0.48]}
          castShadow
          raycast={NO_RAYCAST}
        />
        <mesh
          geometry={block}
          material={wood}
          position={[0, -0.51, 0.2]}
          scale={[0.95, 0.1, 0.36]}
          castShadow
          receiveShadow
          raycast={NO_RAYCAST}
        />
        <pointLight
          position={[0, 0.05, 0.55]}
          color="#ffb766"
          intensity={3.0}
          distance={4.2}
          decay={2}
        />
      </group>
    </group>
  );
}
