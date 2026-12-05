import type { TimeOfDay, Weather } from "../../store/useGardenStore";

export interface ScenePalette {
  background: string;
  sky: string;
  ground: string;
  sun: string;
  fill: string;
  ambient: number;
  sunlight: number;
  fillLight: number;
  greenhouse: number;
}

/** Shared with the page surround so an opaque postcard has the same atmosphere. */
export const SCENE_PALETTES: Record<
  TimeOfDay,
  Record<Weather, ScenePalette>
> = {
  day: {
    clear: {
      background: "#e8f3f8",
      sky: "#fff5dc",
      ground: "#a7bda8",
      sun: "#fff1d2",
      fill: "#d0e6ed",
      ambient: 2.4,
      sunlight: 2.7,
      fillLight: 0.65,
      greenhouse: 0,
    },
    rain: {
      background: "#c6d5dc",
      sky: "#dce8ee",
      ground: "#829a91",
      sun: "#d0dce5",
      fill: "#bfdae1",
      ambient: 2.0,
      sunlight: 1.2,
      fillLight: 0.55,
      greenhouse: 0.2,
    },
  },
  dusk: {
    clear: {
      background: "#e6bdac",
      sky: "#f4ccb0",
      ground: "#8d9a88",
      sun: "#ffba83",
      fill: "#b7bfdc",
      ambient: 1.7,
      sunlight: 2.1,
      fillLight: 0.55,
      greenhouse: 3.8,
    },
    rain: {
      background: "#b9b0bc",
      sky: "#d6c9d5",
      ground: "#7f8c85",
      sun: "#e2b89e",
      fill: "#b5bfdb",
      ambient: 1.5,
      sunlight: 1.1,
      fillLight: 0.55,
      greenhouse: 4.2,
    },
  },
  night: {
    clear: {
      background: "#253f55",
      sky: "#bacfe6",
      ground: "#526e71",
      sun: "#b2c9ef",
      fill: "#829fca",
      ambient: 1.15,
      sunlight: 0.95,
      fillLight: 0.4,
      greenhouse: 5.2,
    },
    rain: {
      background: "#283e50",
      sky: "#afc4d8",
      ground: "#50666b",
      sun: "#9db6d2",
      fill: "#7e9db8",
      ambient: 1.05,
      sunlight: 0.65,
      fillLight: 0.38,
      greenhouse: 5.5,
    },
  },
};

export function getScenePalette(timeOfDay: TimeOfDay, weather: Weather) {
  return SCENE_PALETTES[timeOfDay][weather];
}
