import { STARRY_PALETTE } from "./magicPalette";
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

/** One local, shadow-free amber light; emissive surfaces carry the visible glow. */
export const GREENHOUSE_LAMP = { distance: 4.2, decay: 2, color: "#ffcf7a" };
export function greenhouseLampLevels(strength: number) {
  const value = Number.isFinite(strength)
    ? Math.min(5.5, Math.max(0, strength))
    : 0;
  return {
    intensity: value * 0.75,
    bulb: Math.min(1.6, value * 0.3),
    shade: value * 0.035,
    glow: value / 5.5,
  };
}

/** Shared with the page surround so an opaque postcard has the same atmosphere. */
export const SCENE_PALETTES: Record<
  TimeOfDay,
  Record<Weather, ScenePalette>
> = {
  day: {
    clear: {
      background: "#e8f3f8",
      sky: "#eff5ef",
      ground: "#a7bda8",
      sun: "#fff1d2",
      fill: "#d0e6ed",
      ambient: 1.65,
      sunlight: 2.3,
      fillLight: 0.45,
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
      greenhouse: 3.8,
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

function blendColor(from: string, to: string, amount: number) {
  const channels = [1, 3, 5].map((start) => {
    const a = parseInt(from.slice(start, start + 2), 16);
    const b = parseInt(to.slice(start, start + 2), 16);
    return Math.round(a + (b - a) * amount)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

/** Cloud cover softens the sky and sunlight without inventing precipitation. */
export function getScenePalette(
  timeOfDay: TimeOfDay,
  weather: Weather,
  cloudCover: number | null = null,
  magic = false,
): ScenePalette {
  if (magic) return STARRY_PALETTE;
  const base = SCENE_PALETTES[timeOfDay][weather];
  if (cloudCover === null || !Number.isFinite(cloudCover) || weather === "rain")
    return base;
  const amount = Math.min(100, Math.max(0, cloudCover)) / 100;
  const overcast = SCENE_PALETTES[timeOfDay].rain;
  return {
    background: blendColor(base.background, overcast.background, amount),
    sky: blendColor(base.sky, overcast.sky, amount),
    ground: blendColor(base.ground, overcast.ground, amount),
    sun: blendColor(base.sun, overcast.sun, amount),
    fill: blendColor(base.fill, overcast.fill, amount),
    ambient: base.ambient + (overcast.ambient - base.ambient) * amount,
    sunlight: base.sunlight + (overcast.sunlight - base.sunlight) * amount,
    fillLight: base.fillLight + (overcast.fillLight - base.fillLight) * amount,
    greenhouse:
      base.greenhouse + (overcast.greenhouse - base.greenhouse) * amount,
  };
}
