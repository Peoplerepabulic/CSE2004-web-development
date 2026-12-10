export type SoundTime = "day" | "dusk" | "night";

/** Relative bus levels; the existing master volume still controls every sound. */
export function soundscapeLevels(time: SoundTime, rain: boolean) {
  const base = time === "day" ? 0.8 : time === "dusk" ? 0.65 : 0.55;
  return {
    waterfall: base * (rain ? 1.55 : 1),
    birds: time === "day" && !rain ? 0.55 : 0,
    owl: time === "night" ? 0.68 : 0,
  };
}

export const OWL_FIRST_CALL_DELAY = 6.5;
export const OWL_CALL_GAPS = [26, 39, 31, 45] as const;

/** Original soft hoots, not a looping recording. No network audio is fetched. */
export function createOwlPhrase(context: BaseAudioContext, variation: number) {
  const buffer = context.createBuffer(
    2,
    Math.ceil(context.sampleRate * 3.2),
    context.sampleRate,
  );
  const notes =
    variation % 2 === 0
      ? [
          [0, 0.52, 390, 350],
          [0.91, 0.93, 365, 320],
        ]
      : [
          [0, 0.45, 375, 345],
          [0.73, 0.36, 390, 360],
          [1.39, 0.88, 355, 310],
        ];
  const left = buffer.getChannelData(0),
    right = buffer.getChannelData(1);
  for (const [offset, duration, from, to] of notes) {
    let phase = 0;
    const length = Math.floor(duration * context.sampleRate);
    for (let i = 0; i < length; i++) {
      const progress = i / (length - 1),
        t = i / context.sampleRate;
      const breath = Math.sin(Math.PI * progress) ** 1.2;
      const frequency =
        from + (to - from) * progress + Math.sin(t * Math.PI * 10) * breath * 4;
      phase += (Math.PI * 2 * frequency) / context.sampleRate;
      const sample =
        (Math.sin(phase) +
          0.16 * Math.sin(phase * 2) +
          0.035 * Math.sin(phase * 3)) *
        breath *
        0.13;
      const at = Math.floor(offset * context.sampleRate) + i;
      left[at] += sample * 0.82;
      right[at] += sample;
    }
  }
  return buffer;
}

/** Original, short synthesized calls, with breath-shaped envelopes and pitch bends.
 * They are scheduled sparsely, rather than looping a continuous bird chorus. */
export function createBirdPhrase(context: BaseAudioContext, variation: number) {
  const buffer = context.createBuffer(
    2,
    Math.ceil(context.sampleRate * 1.25),
    context.sampleRate,
  );
  const notes =
    variation === 0
      ? [
          [0, 0.17, 2300, 3400, 2550],
          [0.23, 0.12, 3100, 3700, 2800],
          [0.53, 0.24, 2700, 3200, 1850],
        ]
      : [
          [0, 0.24, 1950, 2900, 2300],
          [0.34, 0.15, 2450, 3300, 2650],
          [0.64, 0.12, 2900, 3400, 2450],
        ];
  const left = buffer.getChannelData(0),
    right = buffer.getChannelData(1);
  for (const [offset, duration, from, peak, to] of notes) {
    let phase = 0;
    const length = Math.floor(duration * context.sampleRate);
    for (let i = 0; i < length; i++) {
      const t = i / context.sampleRate,
        progress = i / length;
      const frequency =
        progress < 0.38
          ? from + ((peak - from) * progress) / 0.38
          : peak + ((to - peak) * (progress - 0.38)) / 0.62;
      phase +=
        (Math.PI * 2 * (frequency + Math.sin(t * 170) * 38)) /
        context.sampleRate;
      const envelope = Math.sin(Math.PI * progress) ** 1.8;
      const sample =
        (Math.sin(phase) + Math.sin(phase * 2) * 0.055) * envelope * 0.075;
      const at = Math.floor(offset * context.sampleRate) + i;
      left[at] += sample * (variation ? 0.62 : 1);
      right[at] += sample * (variation ? 1 : 0.65);
    }
  }
  return buffer;
}

/** A little low-frequency body, aerated hiss and tiny soft bubbling transients. */
export function fillWaterNoise(
  data: Float32Array,
  sampleRate: number,
  channel: number,
) {
  let brown = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    brown = (brown + white * 0.025) / 1.025;
    const t = i / sampleRate;
    const swirl =
      0.76 + 0.12 * Math.sin(t * 2.7 + channel) + 0.08 * Math.sin(t * 5.3);
    const bubbleTime = (t + channel * 0.21) % 0.73;
    const bubble =
      bubbleTime < 0.14
        ? Math.sin(2 * Math.PI * (610 * bubbleTime - 900 * bubbleTime ** 2)) *
          Math.sin((Math.PI * bubbleTime) / 0.14) *
          Math.exp(-bubbleTime * 29) *
          0.045
        : 0;
    data[i] = (brown * 1.9 + white * 0.16) * swirl + bubble;
  }
}
