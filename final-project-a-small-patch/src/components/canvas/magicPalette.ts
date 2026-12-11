import { CanvasTexture, SRGBColorSpace, RepeatWrapping } from "three";
import type { ScenePalette } from "./scenePalettes";

export const STARRY_PALETTE: ScenePalette = {
  background: "#0B1E4B", sky: "#b1c3ef", ground: "#163c52",
  sun: "#c7d5fa", fill: "#779ae7", ambient: 1.55,
  sunlight: 1.5, fillLight: 0.7, greenhouse: 5.5,
};

let brushTexture: CanvasTexture | undefined;
/** One cached 512² canvas, deterministic curved marks flowing around the terrace. */
export function getBrushTexture() {
  if (brushTexture) return brushTexture;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The garden texture could not be prepared.");
  context.fillStyle = "#163c50";
  context.fillRect(0, 0, 512, 512);
  let seed = 741;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const colors = ["#285977", "#386d81", "#345b84", "#426f91", "#1d4859", "#75949e"];
  for (let i = 0; i < 1900; i++) {
    const x = random() * 512, y = random() * 512;
    const angle = Math.atan2(y - 190, (x - 200) * 0.7) + Math.PI / 2;
    const length = 7 + random() * 17;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.lineCap = "round";
    context.strokeStyle = colors[i % colors.length];
    context.globalAlpha = 0.25 + random() * 0.45;
    context.lineWidth = 1.4 + random() * 2.5;
    context.beginPath();
    context.moveTo(-length / 2, 0);
    context.quadraticCurveTo(0, -2.5, length / 2, 0);
    context.stroke();
    context.restore();
  }
  brushTexture = new CanvasTexture(canvas);
  brushTexture.colorSpace = SRGBColorSpace;
  brushTexture.wrapS = brushTexture.wrapT = RepeatWrapping;
  brushTexture.anisotropy = 2;
  return brushTexture;
}
