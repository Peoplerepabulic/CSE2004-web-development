import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import {
  PerspectiveCamera,
  Vector2,
  Vector4,
} from "three";
import { getCameraFov } from "./cameraTransition";

export type CaptureGarden = (size: {
  width: number;
  height: number;
}) => Promise<Blob>;
export type CaptureRegistration = (capture: CaptureGarden | null) => void;

/** Render both postcard formats through the same display/color pipeline as the
 * live canvas. Resize and restore synchronously before the browser can paint;
 * no persistent buffer, second renderer, or offscreen tone-mapping mismatch. */
export default function PostcardCapture({
  onReady,
}: {
  onReady: CaptureRegistration;
}) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    let alive = true;
    onReady(
      ({ width, height }) =>
        new Promise<Blob>((resolve, reject) => {
          if (
            !alive ||
            gl.getContext().isContextLost() ||
            !(camera instanceof PerspectiveCamera)
          ) {
            reject(
              new Error("The garden preview is not ready. Please try again."),
            );
            return;
          }
          // Sizes come from the postcard presets; cap allocation even for a bad caller.
          const w = Math.min(1600, Math.max(1, Math.round(width) || 1));
          const h = Math.min(1600, Math.max(1, Math.round(height) || 1));
          const previousSize = gl.getSize(new Vector2());
          const previousPixelRatio = gl.getPixelRatio();
          const previousTarget = gl.getRenderTarget();
          const previousViewport = gl.getViewport(new Vector4());
          const previousScissor = gl.getScissor(new Vector4());
          const previousScissorTest = gl.getScissorTest();
          try {
            const shot = camera.clone();
            shot.aspect = w / h;
            shot.fov = getCameraFov(shot.aspect, true);
            shot.updateProjectionMatrix();
            gl.setRenderTarget(null);
            gl.setDrawingBufferSize(w, h, 1);
            gl.setScissorTest(false);
            gl.render(scene, shot);
            const pixels = new Uint8Array(w * h * 4);
            const webgl = gl.getContext();
            webgl.readPixels(0, 0, w, h, webgl.RGBA, webgl.UNSIGNED_BYTE, pixels);
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const context = canvas.getContext("2d");
            if (!context) throw new Error("Canvas export unavailable");
            const data = context.createImageData(w, h);
            for (let row = 0; row < h; row++)
              data.data.set(
                pixels.subarray((h - row - 1) * w * 4, (h - row) * w * 4),
                row * w * 4,
              );
            context.putImageData(data, 0, 0);
            canvas.toBlob((blob) => {
              if (!alive || !blob)
                reject(
                  new Error(
                    "The postcard could not be created. Please try again.",
                  ),
                );
              else resolve(blob);
            }, "image/png");
          } catch {
            reject(
              new Error(
                "This browser could not export the garden. Please try again.",
              ),
            );
          } finally {
            gl.setDrawingBufferSize(
              previousSize.x,
              previousSize.y,
              previousPixelRatio,
            );
            gl.setRenderTarget(previousTarget);
            gl.setViewport(previousViewport);
            gl.setScissor(previousScissor);
            gl.setScissorTest(previousScissorTest);
            if (alive && !gl.getContext().isContextLost()) gl.render(scene, camera);
          }
        }),
    );
    return () => {
      alive = false;
      onReady(null);
    };
  }, [gl, scene, camera, onReady]);
  return null;
}
