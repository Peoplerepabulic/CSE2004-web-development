import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Color, Fog, MathUtils } from "three";
import type { DirectionalLight, HemisphereLight, PointLight } from "three";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useSceneActive } from "../../hooks/useSceneActive";
import { useGardenStore } from "../../store/useGardenStore";
import type { TimeOfDay } from "../../store/useGardenStore";
import { getScenePalette } from "./scenePalettes";

export default function Lighting({ timeOfDay }: { timeOfDay?: TimeOfDay }) {
  const storedTime = useGardenStore((state) => state.timeOfDay);
  const weather = useGardenStore((state) => state.weather);
  const cloudCover = useGardenStore((state) => state.liveCloudCover);
  const palette = useMemo(
    () => getScenePalette(timeOfDay ?? storedTime, weather, cloudCover),
    [timeOfDay, storedTime, weather, cloudCover],
  );
  const initial = useRef(palette).current;
  const sky = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const fill = useRef<DirectionalLight>(null);
  const lamp = useRef<PointLight>(null);
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);
  const active = useSceneActive();
  const reduced = useReducedMotion();
  const transitioning = useRef(false);
  const elapsed = useRef(0);
  const background = useMemo(() => new Color(initial.background), [initial]);
  const haze = useMemo(() => new Fog(initial.background, 35, 70), [initial]);
  const target = useMemo(
    () => ({
      background: new Color(palette.background),
      sky: new Color(palette.sky),
      ground: new Color(palette.ground),
      sun: new Color(palette.sun),
      fill: new Color(palette.fill),
    }),
    [palette],
  );

  const apply = useCallback(
    (amount: number) => {
      if (!sky.current || !sun.current || !fill.current || !lamp.current)
        return;
      background.lerp(target.background, amount);
      haze.color.copy(background);
      sky.current.color.lerp(target.sky, amount);
      sky.current.groundColor.lerp(target.ground, amount);
      sun.current.color.lerp(target.sun, amount);
      fill.current.color.lerp(target.fill, amount);
      sky.current.intensity = MathUtils.lerp(
        sky.current.intensity,
        palette.ambient,
        amount,
      );
      sun.current.intensity = MathUtils.lerp(
        sun.current.intensity,
        palette.sunlight,
        amount,
      );
      fill.current.intensity = MathUtils.lerp(
        fill.current.intensity,
        palette.fillLight,
        amount,
      );
      lamp.current.intensity = MathUtils.lerp(
        lamp.current.intensity,
        palette.greenhouse,
        amount,
      );
    },
    [background, haze, palette, target],
  );

  useLayoutEffect(() => {
    const previous = scene.background;
    const previousFog = scene.fog;
    // This is an actual, opaque WebGL background, including the first export.
    scene.background = background;
    scene.fog = haze;
    return () => {
      if (scene.background === background) scene.background = previous;
      if (scene.fog === haze) scene.fog = previousFog;
    };
  }, [scene, background, haze]);

  useLayoutEffect(() => {
    elapsed.current = 0;
    transitioning.current = !reduced;
    if (reduced) apply(1);
    invalidate();
  }, [apply, reduced, invalidate]);

  useLayoutEffect(() => {
    if (active) invalidate();
  }, [active, invalidate]);

  useFrame((_, delta) => {
    if (!active || document.hidden || !transitioning.current) return;
    const dt = Number.isFinite(delta) ? Math.min(0.05, Math.max(0, delta)) : 0;
    elapsed.current += dt;
    const done = reduced || elapsed.current >= 1.4;
    apply(done ? 1 : 1 - Math.exp(-4.8 * dt));
    transitioning.current = !done;
    if (!done) invalidate();
  });

  return (
    <>
      <hemisphereLight
        ref={sky}
        args={[initial.sky, initial.ground, initial.ambient]}
      />
      <directionalLight
        ref={sun}
        position={[-5, 10, 7]}
        color={initial.sun}
        intensity={initial.sunlight}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-camera-near={0.5}
        shadow-camera-far={35}
        shadow-normalBias={0.045}
        shadow-bias={-0.0001}
        shadow-radius={3}
      />
      <directionalLight
        ref={fill}
        position={[5, 5, -7]}
        color={initial.fill}
        intensity={initial.fillLight}
      />
      <pointLight
        ref={lamp}
        position={[-1.2, 1.65, -1.1]}
        color="#ffd0a0"
        intensity={initial.greenhouse}
        distance={5}
        decay={2}
      />
    </>
  );
}
