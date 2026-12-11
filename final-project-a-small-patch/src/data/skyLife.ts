import type { Vec3 } from "./gardenTypes";

/** Camera-independent background coordinates: the moon cannot orbit out of frame. */
export const NIGHT_MOON_UV = [0.74, 0.80] as const;
export function createNightStars(count: number) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const x = ((i * .61803398875 + .13) % 1) * .96 + .02;
    const y = ((i * .41421356237 + .27) % 1) * .89 + .08;
    positions.set([x * 2 - 1, y * 2 - 1, 0], i * 3);
  }
  return positions;
}
export const BIRD_PASS_SECONDS = 11;
export const BIRD_CYCLE_SECONDS = 38;

/** A brief distant visit, followed by a long empty sky. No random per-frame work. */
export function birdFlight(time: number, index: number) {
  const cycle = Math.floor(Math.max(0, time) / BIRD_CYCLE_SECONDS);
  const elapsed = (Math.max(0, time) % BIRD_CYCLE_SECONDS) - 3 - index * 0.38;
  const progress = Math.max(0, Math.min(1, elapsed / BIRD_PASS_SECONDS));
  const direction = cycle % 2 ? -1 : 1;
  const distance = (progress * 22 - 11) * direction;
  const edge = Math.min(progress / 0.14, (1 - progress) / 0.14, 1);
  return {
    visible: elapsed > 0 && elapsed < BIRD_PASS_SECONDS,
    opacity: Math.max(0, edge) * 0.68,
    position: [
      -8 + distance * 0.8,
      -0.15 + Math.sin(progress * Math.PI) * 0.25 + index * 0.12,
      -10 - distance * 0.6 + index * 0.18,
    ] as Vec3,
    heading: Math.atan2(direction * 0.8, direction * -0.6),
    flap: Math.sin(time * 7.8 + index * 1.7) * 0.38,
  };
}
