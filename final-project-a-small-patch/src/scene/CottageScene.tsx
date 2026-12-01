import { Component, useCallback, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useProgress } from "@react-three/drei";
import * as THREE from "three";
import Cottage from "./Cottage";
import { DuskCompositor, Fireflies } from "./DuskEffects";

export interface CottageSceneProps {
  motion: boolean;
  opening: boolean;
  onReady: () => void;
  onEnter: () => void;
  onUnavailable: () => void;
}

class CottageBoundary extends Component<
  { children: ReactNode; onUnavailable: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onUnavailable();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function ReadyAfterRender({ onReady }: { onReady: () => void }) {
  const { active, loaded, total } = useProgress();
  const { invalidate, gl } = useThree();
  const frames = useRef(0);
  const delivered = useRef(false);
  useEffect(() => {
    invalidate();
  }, [active, loaded, total, invalidate]);
  // Priority 2 runs after the shared compositor (priority 1), so readiness
  // means a real scene frame is present, not just that Canvas was created.
  useFrame(() => {
    frames.current += 1;
    const progress = useProgress.getState();
    if (
      !delivered.current &&
      frames.current >= 2 &&
      progress.total > 0 &&
      !progress.active &&
      progress.loaded === progress.total &&
      !gl.getContext().isContextLost()
    ) {
      delivered.current = true;
      onReady();
    }
    if (frames.current < 2) invalidate();
  }, 2);
  return null;
}

function CottageWorld({
  motion,
  opening,
  onReady,
  onEnter,
  onUnavailable,
}: CottageSceneProps) {
  const { camera, size, gl, invalidate } = useThree();
  const elapsed = useRef(0);
  useEffect(() => {
    camera.position.set(4.9, 3.25, 7.2);
    camera.lookAt(0, 1.0, 0.12);
    invalidate();
  }, [camera, invalidate]);
  useEffect(() => {
    camera.zoom = Math.min(1.12, size.width / Math.max(size.height, 1) / 1.12);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, size.height, invalidate]);
  useEffect(() => {
    if (!motion) return;
    const timer = window.setInterval(invalidate, 1000 / 24);
    return () => window.clearInterval(timer);
  }, [motion, invalidate]);
  useEffect(() => {
    const lost = () => onUnavailable();
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => gl.domElement.removeEventListener("webglcontextlost", lost);
  }, [gl, onUnavailable]);
  useFrame((_, delta) => {
    if (!motion) return;
    elapsed.current += Math.min(delta, 0.1);
    const azimuth =
      Math.atan2(4.9, 7.2) + Math.sin(elapsed.current * 0.16) * 0.02;
    const radius = Math.hypot(4.9, 7.2);
    camera.position.set(
      Math.sin(azimuth) * radius,
      3.25,
      Math.cos(azimuth) * radius,
    );
    camera.lookAt(0, 1.0, 0.12);
  });
  return (
    <>
      <color attach="background" args={["#101b21"]} />
      <fogExp2 attach="fog" args={["#101b21", 0.047]} />
      <ambientLight intensity={0.18} color="#b8c8d9" />
      <hemisphereLight args={["#829eb9", "#223327", 0.22]} />
      <directionalLight
        position={[-3, 6, -4]}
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
      <directionalLight position={[4, 3, 6]} intensity={0.85} color="#9cbbd2" />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.14, 0]}
        receiveShadow
        raycast={() => undefined}
      >
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#182723" roughness={1} />
      </mesh>
      <Cottage motion={motion} opening={opening} onEnter={onEnter} />
      <group position={[0, 0.25, 0.65]}>
        <Fireflies motion={motion} />
      </group>
      <DuskCompositor />
      <ReadyAfterRender onReady={onReady} />
    </>
  );
}

export default function CottageScene(props: CottageSceneProps) {
  const failed = useRef(false);
  const onUnavailable = useCallback(() => {
    if (failed.current) return;
    failed.current = true;
    props.onUnavailable();
  }, [props.onUnavailable]);
  return (
    <CottageBoundary onUnavailable={onUnavailable}>
      <Canvas
        shadows="soft"
        frameloop="demand"
        dpr={[1, 1.5]}
        camera={{ position: [4.9, 3.25, 7.2], fov: 36, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: false, powerPreference: "low-power" }}
        onCreated={({ gl }) => {
          gl.setClearColor("#101b21", 1);
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
        style={{ width: "100%", height: "100%", touchAction: "pan-y" }}
        fallback={<p>Opening your garden…</p>}
      >
        <CottageWorld {...props} onUnavailable={onUnavailable} />
      </Canvas>
    </CottageBoundary>
  );
}
