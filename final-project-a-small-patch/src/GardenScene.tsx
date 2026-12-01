import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsInstance } from "three-stdlib";
import type { GardenSceneProps, PlantInstance } from "./types";
import BotanicalPlant from "./scene/BotanicalPlant";
import WorkshopProps from "./scene/WorkshopProps";
import HedgeBackdrop from "./scene/HedgeBackdrop";
import { DuskCompositor, Fireflies } from "./scene/DuskEffects";
import { addAOCoordinates, useSurfaceMaps } from "./scene/useSurfaceMaps";
import {
  ENTRY_GARDEN_OFFSET,
  advanceEntryJourney,
  rebaseEntryPosition,
  sampleEntryJourney,
} from "./scene/entryJourney";
import type { EntryVector } from "./scene/entryJourney";

const LazyCottage = lazy(() => import("./scene/CottageScene"));

const UP = new THREE.Vector3(0, 1, 0);
const GROUND = new THREE.Plane(UP, 0);
const BED_X = 2.2;
const BED_Z = 1.35;
const NO_RAYCAST = () => undefined;

function random(seed: number) {
  let value = seed | 0;
  return () => {
    value = (Math.imul(1664525, value) + 1013904223) | 0;
    return (value >>> 0) / 4294967296;
  };
}

function seedFromId(value: string) {
  let seed = 2166136261;
  for (const letter of value)
    seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619);
  return seed >>> 0;
}

function constrain(x: number, z: number) {
  const radius = Math.hypot(x / BED_X, z / BED_Z);
  const scale = radius > 1 ? 1 / radius : 1;
  return { x: x * scale, z: z * scale };
}

function createBedGeometry() {
  const segments = 80;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const rng = random(928);
  const soil = new THREE.Color();
  const rings = [
    { radius: 0, height: 0.006, color: "#6f7052" },
    { radius: 0.36, height: 0.007, color: "#777256" },
    { radius: 0.7, height: 0.004, color: "#75684d" },
    { radius: 1, height: 0, color: "#756348" },
    { radius: 1.007, height: -0.07, color: "#66543e" },
    { radius: 0.99, height: -0.2, color: "#584832" },
    { radius: 0.965, height: -0.255, color: "#4d402f" },
  ];
  rings.forEach((ring, ringIndex) => {
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const wobble =
        1 + 0.014 * Math.sin(angle * 7 + 1) + 0.009 * Math.sin(angle * 11);
      const x = Math.cos(angle) * 2.52 * ring.radius * wobble;
      const z = Math.sin(angle) * 1.58 * ring.radius * wobble;
      positions.push(x, ring.height, z);
      uvs.push(x / 5.04 + 0.5, z / 3.16 + 0.5);
      soil
        .set(ring.color)
        .offsetHSL(
          (rng() - 0.5) * 0.025,
          (rng() - 0.5) * 0.025,
          (rng() - 0.5) * (ringIndex > 3 ? 0.08 : 0.055),
        );
      colors.push(soil.r, soil.g, soil.b);
      if (ringIndex > 0) {
        const a = (ringIndex - 1) * segments + i;
        const b = (ringIndex - 1) * segments + ((i + 1) % segments);
        const c = ringIndex * segments + i;
        const d = ringIndex * segments + ((i + 1) % segments);
        indices.push(a, b, c, b, d, c);
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  addAOCoordinates(geometry);
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createGrassGeometry() {
  const rng = random(49361);
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const color = new THREE.Color();
  const shades = ["#74855a", "#8c9968", "#b1ae79", "#a1ac77", "#788867"];
  // Fine ribbons, grouped into little tussocks, leave the planting area readable.
  for (let clump = 0; clump < 90; clump++) {
    const angle = rng() * Math.PI * 2;
    const radius = clump < 55 ? 0.83 + rng() * 0.13 : Math.sqrt(rng()) * 0.9;
    const x = Math.cos(angle) * 2.42 * radius;
    const z = Math.sin(angle) * 1.48 * radius;
    for (let blade = 0; blade < 5; blade++) {
      const direction = rng() * Math.PI * 2;
      const length = 0.045 + rng() * 0.13;
      const width = 0.005 + rng() * 0.009;
      const lean = 0.025 + rng() * 0.045;
      const offset = positions.length / 3;
      color.set(shades[Math.floor(rng() * shades.length)]);
      for (let step = 0; step < 4; step++) {
        const t = step / 3;
        const bend = t * t * lean;
        const half = (width * (1 - t)) / 2;
        const cx = x + Math.cos(direction) * bend;
        const cz = z + Math.sin(direction) * bend;
        for (const side of [-1, 1]) {
          positions.push(
            cx + Math.sin(direction) * half * side,
            0.01 + t * length,
            cz - Math.cos(direction) * half * side,
          );
          colors.push(
            color.r * (0.92 + t * 0.08),
            color.g * (0.92 + t * 0.08),
            color.b * (0.92 + t * 0.08),
          );
        }
        if (step < 3) {
          const i = offset + step * 2;
          indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function Stones() {
  const maps = useSurfaceMaps("stone");
  const mesh = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    if (!mesh.current) return;
    const rng = random(1421);
    const transform = new THREE.Object3D();
    const shades = ["#bfc3c7", "#afb3b7", "#d1ccc5", "#a9a4a1", "#c5c5c1"];
    for (let i = 0; i < 110; i++) {
      const angle = rng() * Math.PI * 2;
      const radius = i < 24 ? 0.88 + rng() * 0.1 : Math.sqrt(rng()) * 0.95;
      const size = i < 9 ? 0.08 + rng() * 0.055 : 0.012 + rng() * 0.025;
      transform.position.set(
        Math.cos(angle) * 2.48 * radius,
        size * 0.25,
        Math.sin(angle) * 1.53 * radius,
      );
      transform.rotation.set(rng() * 0.3, rng() * Math.PI, rng() * 0.3);
      transform.scale.set(size * (1.1 + rng()), size * 0.65, size);
      transform.updateMatrix();
      mesh.current.setMatrixAt(i, transform.matrix);
      mesh.current.setColorAt(
        i,
        new THREE.Color(shades[Math.floor(rng() * shades.length)]),
      );
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor)
      mesh.current.instanceColor.needsUpdate = true;
  }, []);
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, 110]}
      castShadow
      receiveShadow
      raycast={NO_RAYCAST}
    >
      <dodecahedronGeometry args={[1, 0]} onUpdate={addAOCoordinates} />
      <meshStandardMaterial
        {...maps}
        roughness={1}
        normalScale={[0.55, 0.55]}
        aoMapIntensity={0.65}
        metalness={maps.metalnessMap ? 1 : 0}
        flatShading
      />
    </instancedMesh>
  );
}

function SeedGrasses() {
  const stems = useMemo(() => {
    const rng = random(891);
    return Array.from({ length: 15 }, (_, index) => {
      const cluster = index % 3;
      const baseX = [-1.8, 1.5, 0.45][cluster] + (rng() - 0.5) * 0.22;
      const baseZ = [0.4, -0.65, -1.23][cluster] + (rng() - 0.5) * 0.12;
      const height = 0.33 + rng() * 0.29;
      const lean = (rng() - 0.5) * 0.25;
      return {
        baseX,
        baseZ,
        height,
        lean,
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(lean * 0.2, height * 0.55, 0.01),
          new THREE.Vector3(lean, height, 0.03),
        ]),
      };
    });
  }, []);
  return (
    <group raycast={NO_RAYCAST}>
      {stems.map((stem, index) => (
        <group key={index} position={[stem.baseX, 0.01, stem.baseZ]}>
          <mesh raycast={NO_RAYCAST}>
            <tubeGeometry args={[stem.curve, 5, 0.004, 3, false]} />
            <meshStandardMaterial color="#92945f" roughness={1} />
          </mesh>
          {[0, 1, 2, 3].map((seed) => (
            <mesh
              key={seed}
              raycast={NO_RAYCAST}
              position={[
                stem.lean + (seed % 2 ? 0.017 : -0.017),
                stem.height - seed * 0.022,
                0.03,
              ]}
              rotation={[0, 0, seed % 2 ? -0.38 : 0.38]}
              scale={[0.009, 0.027, 0.007]}
            >
              <octahedronGeometry args={[1, 0]} />
              <meshStandardMaterial
                color={seed % 2 ? "#c9bd85" : "#d9c99a"}
                roughness={1}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function GardenBed({
  onClick,
}: {
  onClick: (event: ThreeEvent<MouseEvent>) => void;
}) {
  const maps = useSurfaceMaps("soil", 3.8, 2.5);
  const bed = useMemo(createBedGeometry, []);
  const grass = useMemo(createGrassGeometry, []);
  useEffect(
    () => () => {
      bed.dispose();
      grass.dispose();
    },
    [bed, grass],
  );
  return (
    <group>
      <mesh geometry={bed} receiveShadow castShadow onClick={onClick}>
        <meshStandardMaterial
          {...maps}
          vertexColors={!maps.map}
          color={maps.map ? "#e5dfcf" : "#ffffff"}
          normalScale={[0.85, 0.85]}
          aoMapIntensity={0.8}
          metalness={maps.metalnessMap ? 1 : 0}
          roughness={0.98}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={grass} raycast={NO_RAYCAST}>
        <meshStandardMaterial
          vertexColors
          roughness={1}
          side={THREE.DoubleSide}
        />
      </mesh>
      <Stones />
      <SeedGrasses />
    </group>
  );
}

interface SpecimenProps {
  interactive: boolean;
  plant: PlantInstance;
  month: number;
  selected: boolean;
  mode: GardenSceneProps["mode"];
  motion: boolean;
  onSelect: GardenSceneProps["onSelect"];
  onMove: GardenSceneProps["onMove"];
  setDragging: (value: boolean) => void;
}

function Specimen({
  interactive,
  plant,
  month,
  selected,
  mode,
  motion,
  onSelect,
  onMove,
  setDragging,
}: SpecimenProps) {
  const group = useRef<THREE.Group>(null);
  const foliage = useRef<THREE.Group>(null);
  const drag = useRef<{
    offsetX: number;
    offsetZ: number;
    moved: boolean;
    x: number;
    z: number;
    startX: number;
    startZ: number;
    pointerId: number;
    target: Pick<Element, "hasPointerCapture" | "releasePointerCapture">;
  } | null>(null);
  const point = useMemo(() => new THREE.Vector3(), []);
  const { gl, invalidate } = useThree();
  const seed = useMemo(() => seedFromId(plant.id), [plant.id]);
  const finishDrag = useCallback(
    (cancel = false) => {
      if (!drag.current) return;
      const result = drag.current;
      drag.current = null;
      setDragging(false);
      gl.domElement.style.cursor =
        selected && mode === "plant" ? "grab" : "default";
      if (result.target.hasPointerCapture(result.pointerId))
        result.target.releasePointerCapture(result.pointerId);
      if (result.moved && !cancel) onMove(plant.id, result.x, result.z);
      else group.current?.position.set(result.startX, 0.012, result.startZ);
      invalidate();
    },
    [gl, mode, onMove, plant.id, selected, setDragging, invalidate],
  );

  useEffect(() => {
    // Native cancellation can happen when a phone begins scrolling, or the
    // browser loses focus; finish the gesture so its state never gets stuck.
    const cancel = () => finishDrag(true);
    let lostCaptureFrame = 0;
    // Some browsers dispatch lost capture before the final pointer-up. Let
    // that normal commit finish first, then recover any genuinely lost drag.
    const lostCapture = () => {
      cancelAnimationFrame(lostCaptureFrame);
      lostCaptureFrame = requestAnimationFrame(cancel);
    };
    gl.domElement.addEventListener("pointercancel", cancel);
    gl.domElement.addEventListener("lostpointercapture", lostCapture);
    window.addEventListener("blur", cancel);
    return () => {
      gl.domElement.removeEventListener("pointercancel", cancel);
      gl.domElement.removeEventListener("lostpointercapture", lostCapture);
      cancelAnimationFrame(lostCaptureFrame);
      window.removeEventListener("blur", cancel);
    };
  }, [gl, finishDrag]);

  useEffect(() => {
    if (foliage.current && !motion) {
      foliage.current.rotation.z = 0;
      foliage.current.rotation.x = 0;
      invalidate();
    }
  }, [motion, invalidate]);
  useFrame(({ clock }) => {
    if (motion && foliage.current) {
      const t = clock.elapsedTime;
      foliage.current.rotation.z = Math.sin(t * 0.75 + (seed % 21)) * 0.009;
      foliage.current.rotation.x = Math.cos(t * 0.55 + (seed % 13)) * 0.005;
    }
  });

  return (
    <group
      ref={group}
      position={[plant.x, 0.012, plant.z]}
      onClick={(event) => {
        if (!interactive) return;
        event.stopPropagation();
        if (event.delta < 5) onSelect(plant.id);
      }}
      onPointerOver={(event) => {
        if (!interactive) return;
        event.stopPropagation();
        gl.domElement.style.cursor =
          mode === "plant" && selected ? "grab" : "pointer";
      }}
      onPointerOut={() => {
        if (!interactive) return;
        if (!drag.current)
          gl.domElement.style.cursor = mode === "view" ? "grab" : "crosshair";
      }}
      onPointerDown={(event) => {
        if (!interactive) return;
        if (event.button !== 0 || mode !== "plant" || drag.current) return;
        event.stopPropagation();
        if (!event.ray.intersectPlane(GROUND, point)) return;
        if (!selected) onSelect(plant.id);
        drag.current = {
          offsetX: plant.x - point.x,
          offsetZ: plant.z - point.z,
          moved: false,
          x: plant.x,
          z: plant.z,
          startX: plant.x,
          startZ: plant.z,
          pointerId: event.pointerId,
          target: event.target as Element,
        };
        (event.target as Element).setPointerCapture(event.pointerId);
        gl.domElement.style.cursor = "grabbing";
        setDragging(true);
      }}
      onPointerMove={(event) => {
        if (
          !drag.current ||
          !group.current ||
          drag.current.pointerId !== event.pointerId
        )
          return;
        event.stopPropagation();
        if (!event.ray.intersectPlane(GROUND, point)) return;
        const next = constrain(
          point.x + drag.current.offsetX,
          point.z + drag.current.offsetZ,
        );
        drag.current.moved ||=
          Math.hypot(next.x - plant.x, next.z - plant.z) > 0.025;
        drag.current.x = next.x;
        drag.current.z = next.z;
        group.current.position.set(next.x, 0.012, next.z);
        invalidate();
      }}
      onPointerUp={(event) => {
        if (drag.current?.pointerId === event.pointerId) {
          event.stopPropagation();
          finishDrag();
        }
      }}
      onPointerCancel={() => finishDrag(true)}
    >
      <group ref={foliage} rotation={[0, plant.rotation, 0]}>
        <BotanicalPlant species={plant.species} month={month} seed={seed} />
      </group>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.23, 0.27, 0.98, 7]} />
        <meshBasicMaterial
          transparent
          opacity={0}
          depthWrite={false}
          colorWrite={false}
        />
      </mesh>
      {selected && (
        <group position={[0, 0.009, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.27, 0.291, 48]} />
            <meshBasicMaterial
              color="#cfb16f"
              transparent
              opacity={0.95}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.268, 40]} />
            <meshBasicMaterial
              color="#cfb16f"
              transparent
              opacity={0.12}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

class EntryBoundary extends Component<
  { children: ReactNode; onUnavailable?: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onUnavailable?.();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function SceneContents(props: GardenSceneProps) {
  const controls = useRef<OrbitControlsInstance>(null);
  const world = useRef<THREE.Group>(null);
  const cottage = useRef<THREE.Group>(null);
  const lighting = useRef<THREE.Group>(null);
  const lightTarget = useMemo(() => new THREE.Object3D(), []);
  const savedRaycasts = useMemo(
    () => new WeakMap<THREE.Object3D, THREE.Object3D["raycast"]>(),
    [],
  );
  const { camera, gl, invalidate, size } = useThree();
  const [dragging, setDragging] = useState(false);
  const [arrived, setArrived] = useState(false);
  const entryActive = (props.entryStage ?? "garden") !== "garden" && !arrived;
  const doorProgress = useRef(0);
  const idleTime = useRef(0);
  const journey = useRef({
    elapsed: 0,
    started: false,
    pending: false,
    delivered: false,
    startPosition: [4.9, 3.25, 7.2] as EntryVector,
    startTarget: [0, 1, 0.12] as EntryVector,
    startZoom: 1,
  });
  const fitGarden = Math.min(1, size.width / Math.max(size.height, 1) / 1.1);
  const fitCottage = Math.min(
    1.12,
    size.width / Math.max(size.height, 1) / 1.12,
  );

  useLayoutEffect(() => {
    if (entryActive) {
      camera.position.set(4.9, 3.25, 7.2);
      camera.lookAt(0, 1, 0.12);
      if (camera instanceof THREE.PerspectiveCamera) camera.fov = 36;
    } else {
      lighting.current?.position.set(0, 0, 0);
      camera.position.set(5, 5, 7);
      camera.lookAt(0, 0.5, 0);
      if (camera instanceof THREE.PerspectiveCamera) camera.fov = 31;
      controls.current?.target.set(0, 0.5, 0);
      controls.current?.update();
    }
    camera.updateProjectionMatrix();
    invalidate();
  }, [entryActive, camera, invalidate]);

  useEffect(() => {
    if (entryActive) return;
    camera.position.set(5, 5, 7);
    camera.lookAt(0, 0.5, 0);
    controls.current?.target.set(0, 0.5, 0);
    controls.current?.update();
    invalidate();
  }, [props.resetKey, entryActive, camera, invalidate]);

  useLayoutEffect(() => {
    if (entryActive && props.entryOpening) return;
    camera.zoom = entryActive ? fitCottage : fitGarden;
    camera.updateProjectionMatrix();
    invalidate();
  }, [
    camera,
    fitCottage,
    fitGarden,
    entryActive,
    props.entryOpening,
    invalidate,
  ]);

  useLayoutEffect(() => {
    // The translated garden is visible through the passage but cannot receive
    // editor events until it is rebased to its original model coordinates.
    world.current?.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      if (entryActive) {
        if (!savedRaycasts.has(object))
          savedRaycasts.set(object, object.raycast);
        object.raycast = NO_RAYCAST;
      } else {
        const original = savedRaycasts.get(object);
        if (original) object.raycast = original;
      }
    });
  }, [entryActive, props.plants, savedRaycasts]);

  useEffect(() => {
    gl.domElement.style.cursor = entryActive
      ? "default"
      : props.mode === "view"
        ? "grab"
        : props.activeSpecies
          ? "crosshair"
          : "default";
  }, [entryActive, props.mode, props.activeSpecies, gl]);

  useEffect(() => {
    if (!props.motion) return;
    // One clock drives the doorway, camera, breeze, flames and fireflies.
    // Hidden tabs / reduced motion stop invalidation rather than catching up.
    const timer = window.setInterval(invalidate, 1000 / 24);
    return () => window.clearInterval(timer);
  }, [props.motion, invalidate]);

  useFrame((_, delta) => {
    if (!entryActive || journey.current.delivered) return;
    if (!props.entryOpening) {
      if (props.motion) idleTime.current += Math.min(delta, 0.1);
      const azimuth =
        Math.atan2(4.9, 7.2) + Math.sin(idleTime.current * 0.16) * 0.02;
      const radius = Math.hypot(4.9, 7.2);
      camera.position.set(
        Math.sin(azimuth) * radius,
        3.25,
        Math.cos(azimuth) * radius,
      );
      camera.lookAt(0, 1, 0.12);
      return;
    }
    const state = journey.current;
    if (!state.started) {
      state.started = true;
      state.startPosition = camera.position.toArray() as EntryVector;
      state.startZoom = camera.zoom;
    }
    state.elapsed = advanceEntryJourney(state.elapsed, delta, props.motion);
    const frame = sampleEntryJourney(
      state.elapsed,
      state.startPosition,
      state.startTarget,
    );
    doorProgress.current = frame.doorProgress;
    // Reveal the distant plot only once the cottage fills the view. It is
    // already mounted and ready when it comes into view through the doorway.
    if (world.current) world.current.visible = state.elapsed >= 1.8;
    camera.position.fromArray(frame.position);
    camera.lookAt(...frame.target);
    const approach = THREE.MathUtils.smoothstep(state.elapsed, 0.35, 2.25);
    const arrival = THREE.MathUtils.smoothstep(state.elapsed, 3.5, 5.7);
    camera.zoom = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(state.startZoom, 1, approach),
      fitGarden,
      arrival,
    );
    if (camera instanceof THREE.PerspectiveCamera)
      camera.fov = THREE.MathUtils.lerp(36, 31, arrival);
    camera.updateProjectionMatrix();
    lighting.current?.position.set(
      ENTRY_GARDEN_OFFSET[0] * arrival,
      0,
      ENTRY_GARDEN_OFFSET[2] * arrival,
    );
    if (frame.complete && !state.pending) {
      // Rebase all world-space participants together before this frame renders.
      // The garden/camera relative transform is identical on both sides.
      world.current?.position.set(0, 0, 0);
      lighting.current?.position.set(0, 0, 0);
      if (cottage.current) cottage.current.visible = false;
      camera.position.fromArray(rebaseEntryPosition(frame.position));
      camera.lookAt(...rebaseEntryPosition(frame.target));
      state.pending = true;
    }
  }, -1);

  useFrame(() => {
    // Runs after DuskCompositor, so the parent receives an actual rendered
    // arrival, never a wall-clock timeout or Canvas creation notification.
    const state = journey.current;
    if (state.pending && !state.delivered && !gl.getContext().isContextLost()) {
      state.delivered = true;
      setArrived(true);
      props.onEntryComplete?.();
      invalidate();
    }
  }, 2);

  const place = (event: ThreeEvent<MouseEvent>) => {
    if (entryActive) return;
    event.stopPropagation();
    if (
      props.mode !== "plant" ||
      !props.activeSpecies ||
      event.delta > 5 ||
      dragging
    )
      return;
    if (Math.hypot(event.point.x / BED_X, event.point.z / BED_Z) > 1) return;
    const next = constrain(event.point.x, event.point.z);
    props.onPlace(next.x, next.z);
  };

  return (
    <>
      <color attach="background" args={["#101b21"]} />
      <fogExp2 attach="fog" args={["#101b21", 0.047]} />
      <ambientLight intensity={0.18} color="#b8c8d9" />
      <hemisphereLight args={["#829eb9", "#223327", 0.22]} />
      <group ref={lighting}>
        <primitive object={lightTarget} />
        <directionalLight
          position={[-3, 6, -4]}
          target={lightTarget}
          intensity={2.15}
          color="#9cbbec"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-4}
          shadow-camera-right={4}
          shadow-camera-top={4}
          shadow-camera-bottom={-4}
          shadow-camera-near={1}
          shadow-camera-far={18}
          shadow-normalBias={0.025}
          shadow-bias={-0.0001}
          shadow-radius={4}
        />
        <directionalLight
          position={[4, 3, 6]}
          target={lightTarget}
          intensity={0.85}
          color="#9cbbd2"
        />
      </group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.665, 0]}
        receiveShadow
        raycast={NO_RAYCAST}
      >
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#182723" roughness={1} />
      </mesh>
      <group
        ref={world}
        visible={!entryActive}
        position={entryActive ? ENTRY_GARDEN_OFFSET : [0, 0, 0]}
      >
        <GardenBed onClick={place} />
        <WorkshopProps motion={props.motion} />
        <HedgeBackdrop />
        <Fireflies motion={props.motion} />
        {props.plants.map((plant) => (
          <Specimen
            key={plant.id}
            interactive={!entryActive}
            plant={plant}
            month={props.month}
            selected={props.selectedId === plant.id}
            mode={props.mode}
            motion={props.motion}
            onSelect={props.onSelect}
            onMove={props.onMove}
            setDragging={setDragging}
          />
        ))}
      </group>
      {entryActive && (
        <group ref={cottage}>
          <EntryBoundary onUnavailable={props.onEntryUnavailable}>
            <Suspense fallback={null}>
              <LazyCottage
                motion={props.motion}
                opening={Boolean(props.entryOpening)}
                doorProgress={doorProgress}
                onReady={() => props.onEntryReady?.()}
                onEnter={() => props.onEnter?.()}
              />
            </Suspense>
          </EntryBoundary>
        </group>
      )}
      {!entryActive && (
        <OrbitControls
          ref={controls}
          makeDefault
          enabled={props.mode === "view" && !dragging}
          enablePan={false}
          enableZoom={false}
          enableDamping={props.motion}
          dampingFactor={0.09}
          rotateSpeed={0.55}
          minPolarAngle={0.45}
          maxPolarAngle={1.18}
          minAzimuthAngle={-0.9}
          maxAzimuthAngle={1.35}
          target={[0, 0.5, 0]}
        />
      )}
      <DuskCompositor />
    </>
  );
}

export default function GardenScene(props: GardenSceneProps) {
  const [contextLost, setContextLost] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasReadyRef = useRef(props.onCanvasReady);
  canvasReadyRef.current = props.onCanvasReady;
  const unavailableRef = useRef(props.onEntryUnavailable);
  unavailableRef.current = props.onEntryUnavailable;
  const handleContextLost = useCallback(() => {
    setContextLost(true);
    canvasReadyRef.current?.(null);
    unavailableRef.current?.();
  }, []);
  useEffect(
    () => () =>
      canvasRef.current?.removeEventListener(
        "webglcontextlost",
        handleContextLost,
      ),
    [handleContextLost],
  );
  const fallback = (
    <div className="scene-fallback">
      <p>Your browser could not open the 3D garden.</p>
      <p>Your plant list and saved designs remain available below.</p>
    </div>
  );
  if (contextLost) return fallback;
  return (
    <Canvas
      shadows="soft"
      frameloop="demand"
      resize={{ offsetSize: true }}
      dpr={[1, 1.5]}
      camera={{ position: [5, 5, 7], fov: 31, near: 0.05, far: 60 }}
      gl={{
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: "low-power",
      }}
      onCreated={({ gl }) => {
        gl.setClearColor("#101b21", 1);
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        canvasRef.current = gl.domElement;
        gl.domElement.addEventListener("webglcontextlost", handleContextLost);
        props.onCanvasReady?.(gl.domElement);
      }}
      style={{
        width: "100%",
        height: "100%",
        touchAction: props.mode === "view" ? "pan-y" : "auto",
      }}
      fallback={fallback}
    >
      <SceneContents {...props} />
    </Canvas>
  );
}
