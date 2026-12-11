import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createTurfGeometry } from "./islandGeometry";
import { visualGroundPosition } from "../../data/gardenTerrain";
import { Html } from "@react-three/drei";
import type { ReactNode } from "react";
import { useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { Mesh, MeshBasicMaterial } from "three";
import type { Group } from "three";
import { getCatalogPlant } from "../../data/plantCatalog";
import type { GardenZone } from "../../data/gardenTypes";
import {
  getGroundHeight,
  getPlantFootprint,
  validatePlacement,
} from "../../data/gardenEditing";
import { useGardenStore } from "../../store/useGardenStore";
import PlantInstance, { PlantGhost, SelectableNode } from "./PlantInstance";

export function SelectableZone({
  zone,
  children,
}: {
  zone: GardenZone;
  children: ReactNode;
}) {
  const dimensions = {
    greenhouse: { height: 3.05, radius: 1.75 },
    flowerbeds: { height: 0.6, radius: 1.25 },
    nursery: { height: 1.55, radius: 1.25 },
    welcome: { height: 1.65, radius: 0.65 },
  }[zone.id];
  return (
    <SelectableNode
      id={zone.id}
      label={zone.label}
      position={visualGroundPosition(zone.position)}
      labelHeight={dimensions.height}
      radius={dimensions.radius}
    >
      {children}
    </SelectableNode>
  );
}

export function PlacedPlants() {
  const placements = useGardenStore((state) => state.placements);
  return (
    <>
      {placements.map((placement) => (
        <PlantInstance key={placement.id} placement={placement} />
      ))}
    </>
  );
}

export function PlacementGround() {
  const terrain = useMemo(createTurfGeometry, []);
  const mode = useGardenStore((state) => state.editingMode);
  const status = useGardenStore((state) => state.statusMessage);
  const placements = useGardenStore((state) => state.placements);
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const preview = useRef<Group>(null);
  const ghost = useRef<Group>(null);
  const lastPoint = useRef<{ x: number; z: number } | null>(null);
  const ringMaterial = useRef<MeshBasicMaterial>(null);
  const fillMaterial = useRef<MeshBasicMaterial>(null);
  const [placementHint, setPlacementHint] = useState("Plant here");
  const [previewShown, setPreviewShown] = useState(false);
  const downPoint = useRef<{ x: number; y: number; pointerId: number } | null>(
    null,
  );
  const pointers = useRef(new Set<number>());
  const multitouch = useRef(false);
  const active = mode.type === "plant" || mode.type === "move";
  const moving =
    mode.type === "move"
      ? placements.find((placement) => placement.id === mode.placementId)
      : null;
  const plantId = mode.type === "plant" ? mode.plantId : moving?.plantId;
  const plant = plantId ? getCatalogPlant(plantId) : undefined;
  const radius = plantId ? getPlantFootprint(plantId) : 0.3;
  const modeKey =
    mode.type === "plant"
      ? `plant:${mode.plantId}`
      : mode.type === "move"
        ? `move:${mode.placementId}`
        : mode.type;

  const updatePreview = useCallback(
    (x: number, z: number) => {
      if (!plantId) return;
      setPreviewShown(true);
      const validation = validatePlacement(
        plantId,
        x,
        z,
        useGardenStore.getState().placements,
        moving?.id,
      );
      if (preview.current) {
        preview.current.position.set(
          ...visualGroundPosition([x, getGroundHeight(x, z), z]),
        );
        preview.current.position.y += 0.035;
        preview.current.rotation.y = moving?.rotation ?? 0;
        preview.current.visible = true;
      }
      const color = validation.valid ? "#64855e" : "#bf6859";
      setPlacementHint(
        validation.valid
          ? moving
            ? "Move here"
            : "Plant here"
          : (validation.reason ?? "Choose another spot"),
      );
      ringMaterial.current?.color.set(color);
      fillMaterial.current?.color.set(color);
      ghost.current?.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];
        for (const material of materials) {
          if (material instanceof MeshBasicMaterial) material.color.set(color);
        }
      });
      invalidate();
    },
    [plantId, moving?.id, moving?.rotation, invalidate],
  );

  useEffect(() => {
    const element = gl.domElement;
    element.style.cursor = active || modeKey === "water" ? "crosshair" : "grab";
    if (preview.current) preview.current.visible = false;
    setPreviewShown(false);
    lastPoint.current = null;
    downPoint.current = null;
    pointers.current.clear();
    multitouch.current = false;
    const pointerDown = (event: PointerEvent) => {
      if (!pointers.current.size) multitouch.current = false;
      pointers.current.add(event.pointerId);
      if (pointers.current.size > 1) {
        multitouch.current = true;
        downPoint.current = null;
      }
    };
    const pointerUp = (event: PointerEvent) => {
      pointers.current.delete(event.pointerId);
    };
    const clear = () => {
      downPoint.current = null;
      pointers.current.clear();
      lastPoint.current = null;
      if (preview.current) preview.current.visible = false;
      setPreviewShown(false);
      invalidate();
    };
    element.addEventListener("pointerdown", pointerDown, true);
    window.addEventListener("pointerup", pointerUp);
    element.addEventListener("pointerleave", clear);
    element.addEventListener("pointercancel", clear);
    invalidate();
    return () => {
      element.removeEventListener("pointerleave", clear);
      element.removeEventListener("pointercancel", clear);
      element.removeEventListener("pointerdown", pointerDown, true);
      window.removeEventListener("pointerup", pointerUp);
      element.style.cursor = "";
      if (preview.current) preview.current.visible = false;
      lastPoint.current = null;
    };
  }, [active, modeKey, gl, invalidate]);

  useEffect(() => {
    lastPoint.current = null;
    if (preview.current) preview.current.visible = false;
    setPreviewShown(false);
  }, [status]);

  // Revalidate after external layout edits. A committed click clears lastPoint first,
  // so its success toast cannot compete with a now-occupied preview hint.
  useEffect(() => {
    if (lastPoint.current)
      updatePreview(lastPoint.current.x, lastPoint.current.z);
  }, [placements, updatePreview]);

  if (!active || !plant) return null;
  const showPreview = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    lastPoint.current = { x: event.point.x, z: event.point.z };
    updatePreview(event.point.x, event.point.z);
  };
  return (
    <group>
      <mesh
        geometry={terrain}
        onPointerMove={showPreview}
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary || multitouch.current)
            return;
          downPoint.current = {
            x: event.clientX,
            y: event.clientY,
            pointerId: event.pointerId,
          };
        }}
        onClick={(event) => {
          event.stopPropagation();
          const down = downPoint.current;
          downPoint.current = null;
          if (
            !down ||
            multitouch.current ||
            event.delta > 5 ||
            Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5
          )
            return;
          lastPoint.current = null;
          if (preview.current) preview.current.visible = false;
          setPreviewShown(false);
          useGardenStore.getState().placeAt(event.point.x, event.point.z);
        }}
      >
        <meshBasicMaterial
          transparent
          opacity={0}
          depthWrite={false}
          colorWrite={false}
        />
      </mesh>
      <group ref={preview} visible={false}>
        {previewShown && (
          <Html
            center
            position={[0, 0.14, 0]}
            zIndexRange={[15, 5]}
            style={{ pointerEvents: "none" }}
          >
            <span className="canvas-node-label" aria-hidden="true">
              {placementHint}
            </span>
          </Html>
        )}
        <group ref={ghost}>
          <PlantGhost plant={plant} />
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <ringGeometry args={[radius, radius + 0.045, 48]} />
          <meshBasicMaterial
            ref={ringMaterial}
            color="#64855e"
            transparent
            opacity={0.95}
            depthWrite={false}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <circleGeometry args={[radius, 40]} />
          <meshBasicMaterial
            ref={fillMaterial}
            color="#64855e"
            transparent
            opacity={0.18}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
