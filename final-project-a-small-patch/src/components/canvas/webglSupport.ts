/** Probe once per preview attempt; a canvas fallback child is always in the DOM. */
export function supportsWebGL2(
  createCanvas: () => HTMLCanvasElement = () =>
    document.createElement("canvas"),
) {
  try {
    const gl = createCanvas().getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}
