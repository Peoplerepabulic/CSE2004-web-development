import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useProgress } from "@react-three/drei";
import Cottage from "./Cottage";
import { Fireflies } from "./DuskEffects";

export interface CottageSceneProps {
  motion: boolean;
  opening: boolean;
  doorProgress: RefObject<number>;
  onReady: () => void;
  onEnter: () => void;
}

function ReadyAfterRender({ onReady }: { onReady: () => void }) {
  const { active, loaded, total } = useProgress();
  const { invalidate, gl } = useThree();
  const settledFrames = useRef(0);
  const delivered = useRef(false);
  useEffect(() => {
    invalidate();
  }, [active, loaded, total, invalidate]);
  // The persistent canvas's compositor renders at priority 1. Wait for two
  // complete frames after all local texture requests (including failures) settle.
  useFrame(() => {
    const progress = useProgress.getState();
    const settled =
      progress.total > 0 &&
      !progress.active &&
      progress.loaded === progress.total;
    settledFrames.current = settled ? settledFrames.current + 1 : 0;
    if (
      !delivered.current &&
      settledFrames.current >= 2 &&
      !gl.getContext().isContextLost()
    ) {
      delivered.current = true;
      onReady();
    }
    if (!delivered.current && settled) invalidate();
  }, 2);
  return null;
}

/** Lazy entry world only: camera, render loop and compositor belong to GardenScene. */
export default function CottageScene({ onReady, ...props }: CottageSceneProps) {
  return (
    <>
      <Cottage {...props} />
      <group position={[0, 0.25, 0.65]}>
        <Fireflies motion={props.motion} />
      </group>
      <ReadyAfterRender onReady={onReady} />
    </>
  );
}
