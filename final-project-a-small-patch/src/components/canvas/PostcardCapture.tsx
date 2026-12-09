import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import {
  PerspectiveCamera,
  SRGBColorSpace,
  Vector4,
  WebGLRenderTarget,
} from "three";
import { getCameraFov } from "./cameraTransition";

export type CaptureGarden = (size: {
  width: number;
  height: number;
}) => Promise<Blob>;
export type CaptureRegistration = (capture: CaptureGarden | null) => void;

/** A temporary render target gives both postcard formats their own clean framing.
 * The live camera and renderer state are restored; there is no persistent buffer. */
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
          const target = new WebGLRenderTarget(w, h, { depthBuffer: true });
          target.texture.colorSpace = SRGBColorSpace;
          target.samples = Math.min(2, gl.capabilities.maxSamples);
          const previousTarget = gl.getRenderTarget();
          const previousViewport = gl.getViewport(new Vector4());
          const previousScissor = gl.getScissor(new Vector4());
          const previousScissorTest = gl.getScissorTest();
          try {
            const shot = camera.clone();
            shot.aspect = w / h;
            shot.fov = getCameraFov(shot.aspect, true);
            shot.updateProjectionMatrix();
            gl.setRenderTarget(target);
            gl.setScissorTest(false);
            gl.render(scene, shot);
            const pixels = new Uint8Array(w * h * 4);
            gl.readRenderTargetPixels(target, 0, 0, w, h, pixels);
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
            gl.setRenderTarget(previousTarget);
            gl.setViewport(previousViewport);
            gl.setScissor(previousScissor);
            gl.setScissorTest(previousScissorTest);
            target.dispose();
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
