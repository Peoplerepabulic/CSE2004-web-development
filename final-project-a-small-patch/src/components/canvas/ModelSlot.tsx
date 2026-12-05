import { Component, Suspense, useMemo } from "react";
import type { ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import type { GardenModel } from "../../data/gardenData";

class ModelBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function LoadedModel({ model }: { model: GardenModel }) {
  const gltf = useGLTF(model.url);
  const scene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((object) => {
      object.castShadow = true;
      object.receiveShadow = true;
    });
    return clone;
  }, [gltf.scene]);
  return (
    <primitive
      object={scene}
      scale={model.scale ?? 1}
      rotation={model.rotation ?? [0, 0, 0]}
      dispose={null}
    />
  );
}

/** Procedural art stays visible while an optional replacement loads or fails. */
export default function ModelSlot({
  model,
  children,
}: {
  model?: GardenModel;
  children: ReactNode;
}) {
  if (!model) return <>{children}</>;
  return (
    <ModelBoundary key={model.url} fallback={children}>
      <Suspense fallback={children}>
        <LoadedModel model={model} />
      </Suspense>
    </ModelBoundary>
  );
}
