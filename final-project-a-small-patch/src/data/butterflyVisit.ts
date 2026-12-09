/** A quiet 28-second visit: approach, rest on a bloom, and drift away. */
export function butterflyLanding(elapsed: number, phase = 0) {
  if (!Number.isFinite(elapsed) || !Number.isFinite(phase)) return 0;
  const t = (((elapsed + phase) % 28) + 28) % 28;
  const smooth = (value: number) => {
    const x = Math.max(0, Math.min(1, value));
    return x * x * (3 - 2 * x);
  };
  return smooth((t - 14) / 4) * (1 - smooth((t - 23) / 4));
}
