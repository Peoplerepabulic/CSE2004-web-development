import { useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import BotanicalPlant from "./BotanicalPlant";
import { addAOCoordinates, useSurfaceMaps } from "./useSurfaceMaps";

const NO_RAYCAST = () => undefined;
const WINDOW_GLOW = new THREE.Color().setRGB(2.8, 1.02, 0.25);
const LANTERN_GLOW = new THREE.Color().setRGB(3.8, 1.5, 0.35);
const OPEN_ANGLE = (-100 * Math.PI) / 180;
type Triple = [number, number, number];

export interface CottageProps {
  motion: boolean;
  opening: boolean;
  doorProgress: RefObject<number>;
  onEnter: () => void;
}

function makeRoofShingles() {
  const pieces: THREE.BufferGeometry[] = [];
  for (let side = 0; side < 2; side++) {
    const eave = new THREE.Vector2(side ? 1.62 : -1.6, side ? 1.64 : 1.6);
    const ridge = new THREE.Vector2(-0.12, 2.77);
    const direction = ridge.clone().sub(eave);
    const angle = Math.atan2(direction.y, direction.x);
    const normal = new THREE.Vector2(
      -Math.sin(angle),
      Math.cos(angle),
    ).multiplyScalar(side ? -1 : 1);
    for (let row = 0; row < 7; row++) {
      for (let column = 0; column < 8; column++) {
        const center = eave
          .clone()
          .addScaledVector(direction, (row + 0.5) / 7)
          .addScaledVector(normal, 0.055);
        const tile = new THREE.BoxGeometry(
          direction.length() / 7 + 0.055,
          0.043,
          0.31,
        );
        tile.rotateZ(angle + Math.sin(row * 3.2 + column) * 0.008);
        tile.translate(
          center.x,
          center.y + Math.sin(column * 2.1 + row) * 0.009,
          -1.08 + column * 0.3,
        );
        pieces.push(tile);
      }
    }
  }
  const geometry = mergeGeometries(pieces);
  pieces.forEach((piece) => piece.dispose());
  addAOCoordinates(geometry);
  return geometry;
}

interface BlockProps {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  position: Triple;
  scale: Triple;
  rotation?: Triple;
}

function Block({ geometry, material, position, scale, rotation }: BlockProps) {
  return (
    <mesh
      geometry={geometry}
      material={material}
      position={position}
      scale={scale}
      rotation={rotation}
      castShadow
      receiveShadow
      raycast={NO_RAYCAST}
    />
  );
}

function Window({
  position,
  rotation = [0, 0, 0],
  frame,
  geometry,
  small = false,
}: {
  position: Triple;
  rotation?: Triple;
  frame: THREE.Material;
  geometry: THREE.BufferGeometry;
  small?: boolean;
}) {
  const width = small ? 0.42 : 0.59;
  const height = small ? 0.53 : 0.72;
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, 0.008]} raycast={NO_RAYCAST}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial color={WINDOW_GLOW} toneMapped={false} />
      </mesh>
      {[-1, 1].map((side) => (
        <Block
          key={`vertical-${side}`}
          geometry={geometry}
          material={frame}
          position={[side * (width / 2 + 0.035), 0, 0.045]}
          scale={[0.07, height + 0.15, 0.1]}
        />
      ))}
      {[-1, 1].map((side) => (
        <Block
          key={`horizontal-${side}`}
          geometry={geometry}
          material={frame}
          position={[0, side * (height / 2 + 0.035), 0.045]}
          scale={[width + 0.15, 0.07, 0.11]}
        />
      ))}
      <Block
        geometry={geometry}
        material={frame}
        position={[0, 0, 0.055]}
        scale={[0.035, height, 0.07]}
      />
      <Block
        geometry={geometry}
        material={frame}
        position={[0, -0.03, 0.055]}
        scale={[width, 0.035, 0.07]}
      />
      <Block
        geometry={geometry}
        material={frame}
        position={[0, -height / 2 - 0.09, 0.08]}
        scale={[width + 0.25, 0.075, 0.28]}
      />
      {!small && (
        <Block
          geometry={geometry}
          material={frame}
          position={[-width / 2 - 0.18, 0, 0.08]}
          scale={[0.2, height + 0.12, 0.055]}
          rotation={[0, -0.4, -0.035]}
        />
      )}
      <pointLight
        position={[0, 0, 0.3]}
        color="#ffb766"
        intensity={small ? 0.8 : 1.4}
        distance={2.7}
        decay={2}
      />
    </group>
  );
}

function HangingLantern() {
  return (
    <group position={[1.04, 1.0, 1.02]} rotation={[0, 0, -0.035]}>
      <mesh
        position={[0, 0.4, -0.02]}
        rotation={[Math.PI / 2, 0, 0]}
        raycast={NO_RAYCAST}
      >
        <cylinderGeometry args={[0.017, 0.017, 0.3, 6]} />
        <meshStandardMaterial color="#685b3d" metalness={0.5} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.28, 0.12]} raycast={NO_RAYCAST}>
        <torusGeometry args={[0.045, 0.008, 5, 12]} />
        <meshStandardMaterial
          color="#9b8051"
          roughness={0.65}
          metalness={0.45}
        />
      </mesh>
      <mesh position={[0, 0.09, 0.12]} raycast={NO_RAYCAST}>
        <cylinderGeometry args={[0.066, 0.075, 0.22, 6]} />
        <meshBasicMaterial color={LANTERN_GLOW} toneMapped={false} />
      </mesh>
      {[-0.072, 0.072].flatMap((x) =>
        [-0.052, 0.052].map((z) => (
          <mesh
            key={`${x}-${z}`}
            position={[x, 0.09, 0.12 + z]}
            raycast={NO_RAYCAST}
          >
            <cylinderGeometry args={[0.007, 0.008, 0.28, 5]} />
            <meshStandardMaterial
              color="#655237"
              roughness={0.7}
              metalness={0.5}
            />
          </mesh>
        )),
      )}
      <mesh position={[0, 0.24, 0.12]} raycast={NO_RAYCAST}>
        <coneGeometry args={[0.11, 0.09, 6]} />
        <meshStandardMaterial
          color="#77603b"
          roughness={0.7}
          metalness={0.45}
        />
      </mesh>
      <mesh position={[0, -0.06, 0.12]} raycast={NO_RAYCAST}>
        <cylinderGeometry args={[0.1, 0.11, 0.035, 6]} />
        <meshStandardMaterial
          color="#77603b"
          roughness={0.7}
          metalness={0.45}
        />
      </mesh>
      <pointLight
        position={[0, 0.08, 0.3]}
        color="#ffc17a"
        intensity={1.7}
        distance={3.2}
        decay={2}
      />
    </group>
  );
}

function Door({
  motion,
  opening,
  doorProgress,
  onEnter,
  geometry,
  material,
}: CottageProps & {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}) {
  const pivot = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const time = useRef(0);
  const requested = useRef(false);
  const [hovered, setHovered] = useState(false);
  const { gl, invalidate } = useThree();
  useEffect(() => {
    if (!opening) {
      requested.current = false;
    }
    if (opening) {
      setHovered(false);
      gl.domElement.style.cursor = "default";
    }
    invalidate();
  }, [opening, gl, invalidate]);
  useEffect(
    () => () => {
      gl.domElement.style.cursor = "default";
    },
    [gl],
  );
  useFrame((_, delta) => {
    if (motion) time.current += Math.min(delta, 0.1);
    const ease = 1 - Math.pow(1 - doorProgress.current, 3);
    if (pivot.current) pivot.current.rotation.y = OPEN_ANGLE * ease;
    if (light.current) {
      const invitation =
        hovered && !opening
          ? motion
            ? 0.18 + Math.sin(time.current * 1.8) * 0.08
            : 0.22
          : 0;
      light.current.intensity = 0.42 + ease * 3.2 + invitation;
    }
  });
  return (
    <>
      <pointLight
        ref={light}
        position={[0.34, 0.73, 1.06]}
        color="#ffb367"
        intensity={0.42}
        distance={4.0}
        decay={2}
      />
      <group
        ref={pivot}
        position={[-0.04, 0, 0.91]}
        onPointerOver={(event) => {
          event.stopPropagation();
          if (!opening) {
            setHovered(true);
            gl.domElement.style.cursor = "pointer";
          }
        }}
        onPointerOut={() => {
          setHovered(false);
          gl.domElement.style.cursor = "default";
        }}
        onClick={(event) => {
          event.stopPropagation();
          if (!opening && !requested.current) {
            requested.current = true;
            setHovered(false);
            onEnter();
          }
        }}
      >
        <mesh
          geometry={geometry}
          material={material}
          position={[0.38, 0.65, 0]}
          scale={[0.76, 1.3, 0.075]}
          castShadow
          receiveShadow
        />
        {[0.24, 1.02].map((y) => (
          <Block
            key={y}
            geometry={geometry}
            material={material}
            position={[0.38, y, 0.052]}
            scale={[0.68, 0.065, 0.035]}
          />
        ))}
        <Block
          geometry={geometry}
          material={material}
          position={[0.38, 0.64, 0.055]}
          scale={[0.82, 0.055, 0.035]}
          rotation={[0, 0, -0.86]}
        />
        {[0.28, 1.0].map((y) => (
          <mesh key={y} position={[0.065, y, 0.06]} raycast={NO_RAYCAST}>
            <boxGeometry args={[0.11, 0.065, 0.018]} />
            <meshStandardMaterial
              color="#62624a"
              roughness={0.7}
              metalness={0.55}
            />
          </mesh>
        ))}
        <mesh position={[0.65, 0.64, 0.079]} raycast={NO_RAYCAST}>
          <sphereGeometry args={[0.028, 10, 8]} />
          <meshStandardMaterial
            color="#b89a59"
            roughness={0.5}
            metalness={0.65}
          />
        </mesh>
      </group>
      {hovered && !opening && (
        <Html
          position={[0.34, 1.61, 1.02]}
          center
          zIndexRange={[5, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div aria-hidden="true" className="cottage-hint">
            Open the door
          </div>
        </Html>
      )}
    </>
  );
}

export default function Cottage({
  motion,
  opening,
  doorProgress,
  onEnter,
}: CottageProps) {
  const stoneMaps = useSurfaceMaps("stone", 1.4, 1.4);
  const woodMaps = useSurfaceMaps("wood", 1.2, 1.3);
  const soilMaps = useSurfaceMaps("soil", 4, 3.2);
  const herbs = useRef<THREE.Group>(null);
  const block = useMemo(() => {
    const result = new RoundedBoxGeometry(1, 1, 1, 2, 0.045);
    addAOCoordinates(result);
    return result;
  }, []);
  const roof = useMemo(makeRoofShingles, []);
  const gable = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.325, 1.68);
    shape.lineTo(-0.12, 2.67);
    shape.lineTo(1.325, 1.7);
    shape.closePath();
    const geometry = new THREE.ShapeGeometry(shape);
    addAOCoordinates(geometry);
    return geometry;
  }, []);
  const stone = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        ...stoneMaps,
        color: stoneMaps.map ? "#ddd8c9" : "#76796c",
        roughness: 0.96,
        normalScale: new THREE.Vector2(0.8, 0.8),
        aoMapIntensity: 0.75,
        metalness: stoneMaps.metalnessMap ? 1 : 0,
      }),
    [stoneMaps],
  );
  const wood = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        ...woodMaps,
        color: woodMaps.map ? "#b8a381" : "#705b3e",
        roughness: 0.94,
        normalScale: new THREE.Vector2(0.65, 0.65),
        aoMapIntensity: 0.75,
        metalness: woodMaps.metalnessMap ? 1 : 0,
      }),
    [woodMaps],
  );
  const roofMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        ...woodMaps,
        color: woodMaps.map ? "#968369" : "#5f503b",
        roughness: 1,
        normalScale: new THREE.Vector2(0.9, 0.9),
        aoMapIntensity: 0.7,
        metalness: woodMaps.metalnessMap ? 1 : 0,
      }),
    [woodMaps],
  );
  useEffect(
    () => () => {
      block.dispose();
      roof.dispose();
      gable.dispose();
    },
    [block, roof, gable],
  );
  useEffect(() => () => stone.dispose(), [stone]);
  useEffect(() => () => wood.dispose(), [wood]);
  useEffect(() => () => roofMaterial.dispose(), [roofMaterial]);
  useEffect(() => {
    herbs.current?.traverse((object) => {
      if (object instanceof THREE.Mesh) object.raycast = NO_RAYCAST;
    });
  }, []);
  return (
    <group>
      <mesh
        position={[0, -0.075, 0.15]}
        scale={[1, 1, 0.82]}
        receiveShadow
        raycast={NO_RAYCAST}
      >
        <cylinderGeometry
          args={[3.1, 3.05, 0.12, 64]}
          onUpdate={addAOCoordinates}
        />
        <meshStandardMaterial
          {...soilMaps}
          color={soilMaps.map ? "#c6c1a7" : "#555a42"}
          roughness={1}
          normalScale={[0.8, 0.8]}
          aoMapIntensity={0.8}
          metalness={soilMaps.metalnessMap ? 1 : 0}
        />
      </mesh>
      {/* Stone walls are split around the open doorway rather than masking it. */}
      <Block
        geometry={block}
        material={stone}
        position={[-0.677, 0.86, 0.79]}
        scale={[1.295, 1.72, 0.17]}
      />
      <Block
        geometry={block}
        material={stone}
        position={[1.02, 0.86, 0.79]}
        scale={[0.61, 1.72, 0.17]}
      />
      <Block
        geometry={block}
        material={stone}
        position={[0.34, 1.52, 0.79]}
        scale={[0.77, 0.4, 0.17]}
      />
      {[-1.29, 1.29].map((x) => (
        <Block
          key={x}
          geometry={block}
          material={stone}
          position={[x, 0.86, -0.05]}
          scale={[0.17, 1.72, 1.72]}
        />
      ))}
      {/* Matching rear opening makes this a traversable cottage, not a facade. */}
      {[
        { position: [-0.677, 0.86, -0.86], scale: [1.295, 1.72, 0.16] },
        { position: [1.02, 0.86, -0.86], scale: [0.61, 1.72, 0.16] },
        { position: [0.34, 1.52, -0.86], scale: [0.77, 0.4, 0.16] },
      ].map(({ position, scale }, index) => (
        <Block
          key={index}
          geometry={block}
          material={stone}
          position={position as Triple}
          scale={scale as Triple}
        />
      ))}
      <Block
        geometry={block}
        material={wood}
        position={[0, 0.025, -0.02]}
        scale={[2.4, 0.05, 1.7]}
      />
      {/* Side shelves stay outside the clear central walking line. */}
      {[-0.94, 1.04].map((x) => (
        <group key={x}>
          <Block
            geometry={block}
            material={wood}
            position={[x, 0.48, -0.12]}
            scale={[0.34, 0.07, 1.2]}
          />
          {[-0.55, 0.3].map((z) => (
            <mesh key={z} position={[x, 0.62, z]} raycast={NO_RAYCAST}>
              <cylinderGeometry args={[0.06, 0.09, 0.22, 8]} />
              <meshStandardMaterial
                color={x < 0 ? "#4b6352" : "#805f3f"}
                roughness={0.75}
              />
            </mesh>
          ))}
        </group>
      ))}
      <pointLight
        position={[-0.75, 1.3, -0.08]}
        color="#ffc17a"
        intensity={1.1}
        distance={3}
        decay={2}
      />
      <mesh
        geometry={gable}
        material={stone}
        position={[0, 0, 0.8]}
        castShadow
        receiveShadow
        raycast={NO_RAYCAST}
      />
      <mesh
        geometry={gable}
        material={stone}
        position={[0, 0, -0.87]}
        rotation={[0, Math.PI, 0]}
        castShadow
        receiveShadow
        raycast={NO_RAYCAST}
      />
      {[-1.34, 1.34].map((x) => (
        <Block
          key={x}
          geometry={block}
          material={wood}
          position={[x, 0.86, 0.89]}
          scale={[0.105, 1.79, 0.12]}
          rotation={[0, 0, x * 0.008]}
        />
      ))}
      <Block
        geometry={block}
        material={wood}
        position={[0, 1.73, 0.91]}
        scale={[2.84, 0.11, 0.14]}
        rotation={[0, 0, 0.01]}
      />
      <Block
        geometry={block}
        material={wood}
        position={[-0.12, 2.08, 0.86]}
        scale={[0.09, 0.75, 0.1]}
      />
      <mesh
        geometry={roof}
        material={roofMaterial}
        castShadow
        receiveShadow
        raycast={NO_RAYCAST}
      />
      <Block
        geometry={block}
        material={roofMaterial}
        position={[-0.86, 2.17, -0.03]}
        scale={[1.9, 0.09, 2.42]}
        rotation={[0, 0, 0.666]}
      />
      <Block
        geometry={block}
        material={roofMaterial}
        position={[0.75, 2.205, -0.03]}
        scale={[2.08, 0.09, 2.42]}
        rotation={[0, 0, -0.575]}
      />
      <mesh
        position={[-0.12, 2.8, -0.03]}
        rotation={[Math.PI / 2, 0, 0]}
        raycast={NO_RAYCAST}
      >
        <cylinderGeometry args={[0.062, 0.075, 2.5, 7]} />
        <meshStandardMaterial color="#746044" roughness={1} />
      </mesh>
      {/* A lower side room and a leaning chimney break the symmetry. */}
      <Block
        geometry={block}
        material={stone}
        position={[1.66, 0.6, -0.25]}
        scale={[0.72, 1.2, 1.43]}
      />
      <Block
        geometry={block}
        material={roofMaterial}
        position={[1.72, 1.35, -0.25]}
        scale={[1.08, 0.13, 1.77]}
        rotation={[0, 0, -0.38]}
      />
      <Window
        position={[2.03, 0.72, -0.15]}
        rotation={[0, Math.PI / 2, 0]}
        frame={wood}
        geometry={block}
        small
      />
      <group position={[0.66, 2.33, -0.49]} rotation={[0.015, 0.01, 0.035]}>
        <Block
          geometry={block}
          material={stone}
          position={[0, 0.34, 0]}
          scale={[0.32, 0.93, 0.38]}
        />
        <Block
          geometry={block}
          material={stone}
          position={[0, 0.83, 0]}
          scale={[0.43, 0.1, 0.49]}
        />
        <mesh
          position={[0, 0.887, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={NO_RAYCAST}
        >
          <planeGeometry args={[0.23, 0.27]} />
          <meshBasicMaterial color="#17201d" />
        </mesh>
      </group>
      <Window position={[-0.78, 1.02, 0.889]} frame={wood} geometry={block} />
      {[-0.12, 0.8].map((x) => (
        <Block
          key={x}
          geometry={block}
          material={wood}
          position={[x, 0.69, 0.91]}
          scale={[0.12, 1.44, 0.15]}
        />
      ))}
      <Block
        geometry={block}
        material={wood}
        position={[0.34, 1.4, 0.91]}
        scale={[1.04, 0.14, 0.17]}
        rotation={[0, 0, 0.016]}
      />
      <Block
        geometry={block}
        material={stone}
        position={[0.34, 0.035, 1.03]}
        scale={[1.02, 0.09, 0.48]}
      />
      <Door
        motion={motion}
        opening={opening}
        doorProgress={doorProgress}
        onEnter={onEnter}
        geometry={block}
        material={wood}
      />
      <HangingLantern />
      {Array.from({ length: 7 }, (_, index) => (
        <Block
          key={index}
          geometry={block}
          material={stone}
          position={[
            0.34 + Math.sin(index * 1.3) * 0.11,
            -0.001 + (index % 2) * 0.006,
            1.31 + index * 0.23,
          ]}
          scale={[0.52 + Math.sin(index) * 0.065, 0.07, 0.28]}
          rotation={[0, Math.sin(index * 2) * 0.15, 0]}
        />
      ))}
      {[-2.68, -2.12, -1.55, -0.96, -0.39, 1.34, 1.93, 2.5].map((x, index) => (
        <Block
          key={x}
          geometry={block}
          material={wood}
          position={[x, 0.35, -1.61]}
          scale={[0.11, 0.76 + Math.sin(index * 2.4) * 0.13, 0.11]}
          rotation={[0.02, 0, Math.sin(index * 1.6) * 0.065]}
        />
      ))}
      {[0.24, 0.53].flatMap((y) =>
        [-1.5, 1.88].map((x) => (
          <Block
            key={`${x}-${y}`}
            geometry={block}
            material={wood}
            position={[x, y, -1.57]}
            scale={[x < 0 ? 2.7 : 1.64, 0.085, 0.07]}
            rotation={[0, 0, -0.012]}
          />
        )),
      )}
      <group ref={herbs}>
        <group position={[-1.8, 0.01, 0.95]} scale={0.62}>
          <BotanicalPlant species="coneflower" month={8} seed={551} />
        </group>
        <group position={[2.33, 0.01, 0.85]} scale={0.57}>
          <BotanicalPlant species="bergamot" month={8} seed={781} />
        </group>
        <group position={[-2.35, 0.01, -0.64]} scale={0.65}>
          <BotanicalPlant species="bergamot" month={8} seed={923} />
        </group>
        <group position={[1.12, 0.01, 1.53]} scale={0.46}>
          <BotanicalPlant species="milkweed" month={8} seed={249} />
        </group>
      </group>
      {[-1.53, -1.98].map((x, index) => (
        <group
          key={x}
          position={[x, 0.02, 1.36 - index * 0.06]}
          scale={index ? 0.75 : 1}
          rotation={[0, index, index ? -0.05 : 0.025]}
        >
          <mesh position={[0, 0.12, 0]} castShadow raycast={NO_RAYCAST}>
            <cylinderGeometry args={[0.14, 0.095, 0.24, 12, 1, true]} />
            <meshStandardMaterial
              color={index ? "#77654c" : "#975f40"}
              roughness={1}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh
            position={[0, 0.23, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={NO_RAYCAST}
          >
            <circleGeometry args={[0.126, 12]} />
            <meshStandardMaterial color="#31372a" roughness={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
