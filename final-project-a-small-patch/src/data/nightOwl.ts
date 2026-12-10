/** Local coordinates inside the tilted entrance sign: feet meet its top edge. */
export const OWL_PERCH = [0.12, 0.213, 0] as const;
/** A small visitor: about 0.37 units tall beside the 0.98-unit-wide sign. */
export const OWL_SCALE = 0.58;
export const OWL_HEAD_HEIGHT = 0.505;

/** Slow, bounded idle poses; the caller supplies the shared active scene clock. */
export function owlPose(time: number, moving = true) {
  if (!moving || !Number.isFinite(time))
    return { breath: 1, headTurn: 0, headTilt: 0, eyeOpen: 1 };
  const t = Math.max(0, time);
  const blinkTime = t % 11.7;
  const blink =
    blinkTime > 9.5 && blinkTime < 9.82
      ? Math.sin(((blinkTime - 9.5) / 0.32) * Math.PI) ** 2
      : 0;
  const glance = (t % 29) / 29;
  const turn =
    glance > 0.58 && glance < 0.88
      ? Math.sin(((glance - 0.58) / 0.3) * Math.PI) ** 2
      : 0;
  return {
    breath: 1 + Math.sin(t * 1.1) * 0.012,
    headTurn: turn * 0.26,
    headTilt: turn * -0.065,
    eyeOpen: 1 - blink * 0.94,
  };
}
