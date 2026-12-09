/** Stable, visual-only differences: no randomness, save fields, or growing rules. */
export function getPlantPersonality(instanceId: string) {
  let hash = 2166136261;
  for (const character of instanceId) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
  }
  const unit = (shift: number) => ((hash >>> shift) & 255) / 255;
  return {
    // Stay inside existing placement footprints and conservative height bounds.
    width: 0.94 + unit(0) * 0.06,
    height: 0.94 + unit(8) * 0.06,
    yaw: (unit(16) - 0.5) * 0.32,
    phase: unit(24) * Math.PI * 2,
  };
}
