export function focusGarden() {
  document.querySelector<HTMLElement>(".garden-stage")?.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth",
    block: "start",
  });
  document
    .querySelector<HTMLElement>(".garden-scene, .scene-fallback")
    ?.focus({ preventScroll: true });
}

export function focusPlantLibrary() {
  document.getElementById("planting-title")?.focus({ preventScroll: true });
  document.getElementById("garden-workbench")?.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth",
    block: "start",
  });
}
