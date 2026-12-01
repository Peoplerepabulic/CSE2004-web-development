export type EntryVector = [number, number, number];

export const ENTRY_GARDEN_OFFSET: EntryVector = [0.34, 0, -9];
export const ENTRY_DURATION_SECONDS = 5.7;
export const ENTRY_DOORWAY = {
  minX: -0.0295,
  maxX: 0.715,
  minY: 0.08,
  maxY: 1.3,
  frontZ: 0.91,
  rearZ: -0.86,
};

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));
const smooth = (value: number) => value * value * (3 - 2 * value);
const mix = (a: EntryVector, b: EntryVector, t: number): EntryVector =>
  a.map((value, index) => value + (b[index] - value) * t) as EntryVector;

function bezier(
  a: EntryVector,
  b: EntryVector,
  c: EntryVector,
  d: EntryVector,
  t: number,
): EntryVector {
  const s = 1 - t;
  return a.map(
    (value, i) =>
      s * s * s * value +
      3 * s * s * t * b[i] +
      3 * s * t * t * c[i] +
      t * t * t * d[i],
  ) as EntryVector;
}

/** Advance only visible motion, without catching up after a suspended tab. */
export function advanceEntryJourney(
  elapsed: number,
  delta: number,
  motion: boolean,
) {
  const previous = Number.isFinite(elapsed)
    ? clamp(elapsed, 0, ENTRY_DURATION_SECONDS)
    : 0;
  const step = motion && Number.isFinite(delta) ? clamp(delta, 0, 0.1) : 0;
  return Math.min(ENTRY_DURATION_SECONDS, previous + step);
}

/** The camera passes both actual openings at x=.34, y=.72, after the door opens. */
export function sampleEntryJourney(
  elapsedSeconds: number,
  startPosition: EntryVector = [4.9, 3.25, 7.2],
  startTarget: EntryVector = [0, 1, 0.12],
) {
  const t = Number.isFinite(elapsedSeconds)
    ? clamp(elapsedSeconds, 0, ENTRY_DURATION_SECONDS)
    : 0;
  let position: EntryVector;
  let target: EntryVector;
  if (t <= 0.35) {
    position = [...startPosition];
    target = [...startTarget];
  } else if (t < 2.25) {
    const phase = (t - 0.35) / 1.9;
    position = bezier(
      startPosition,
      [2.8, 2, 5.4],
      [0.34, 0.72, 2.03],
      [0.34, 0.72, 1.35],
      phase * phase,
    );
    target = mix(startTarget, [0.34, 0.72, 0.7], smooth(phase));
  } else if (t < 3.5) {
    const phase = (t - 2.25) / 1.25;
    position = [0.34, 0.72, 1.35 - phase * 2.7];
    // Keep the same forward direction while moving the focus beyond the rear door.
    target = [0.34, 0.72, 0.7 - phase * 9.7];
  } else {
    const phase = clamp((t - 3.5) / 2.2);
    position = bezier(
      [0.34, 0.72, -1.35],
      [0.34, 0.72, -2.93],
      [5.34, 5, -2],
      [5.34, 5, -2],
      phase,
    );
    target = [0.34, 0.72 - smooth(phase) * 0.22, -9];
  }
  return {
    position,
    target,
    doorProgress: clamp(t),
    complete: t >= ENTRY_DURATION_SECONDS,
  };
}

/** Rebase camera and model together; their relative transform never changes. */
export function rebaseEntryPosition(point: EntryVector): EntryVector {
  return point.map(
    (value, index) => value - ENTRY_GARDEN_OFFSET[index],
  ) as EntryVector;
}
