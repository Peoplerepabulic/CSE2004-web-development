export const LIBRARY_OPEN_EVENT = "garden:open-library";
export const LIBRARY_CLOSE_EVENT = "garden:close-library";

export function focusGarden() {
  window.dispatchEvent(new Event(LIBRARY_CLOSE_EVENT));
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

export function focusPlantLibrary(section = "planting-title") {
  window.dispatchEvent(
    new CustomEvent(LIBRARY_OPEN_EVENT, { detail: section }),
  );
}
