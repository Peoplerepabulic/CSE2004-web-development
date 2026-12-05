import { useEffect } from "react";
import { useThree } from "@react-three/fiber";

export type CaptureGarden = () => Promise<Blob>;
export type CaptureRegistration = (capture: CaptureGarden | null) => void;

/** Render and read in the same task: no permanent preserveDrawingBuffer cost. */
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
      () =>
        new Promise<Blob>((resolve, reject) => {
          if (
            !alive ||
            gl.getContext().isContextLost() ||
            !gl.domElement.width ||
            !gl.domElement.height
          ) {
            reject(
              new Error("The garden preview is not ready. Please try again."),
            );
            return;
          }
          try {
            gl.render(scene, camera);
            gl.domElement.toBlob((blob) => {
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
                "This browser could not export the garden. Try again with the built-in plants.",
              ),
            );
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
