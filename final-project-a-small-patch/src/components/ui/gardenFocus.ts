export const LIBRARY_OPEN_EVENT = "garden:open-library";
export const LIBRARY_CLOSE_EVENT = "garden:close-library";

/** Dismiss a popover on both pointer interaction and keyboard focus leaving it. */
export function dismissOnOutside(root: HTMLElement | null, close: () => void) {
  const dismiss = (event: Event) => {
    if (event.target instanceof Node && !root?.contains(event.target)) close();
  };
  document.addEventListener("pointerdown", dismiss);
  document.addEventListener("focusin", dismiss);
  return () => {
    document.removeEventListener("pointerdown", dismiss);
    document.removeEventListener("focusin", dismiss);
  };
}

function focusVisible(target: HTMLElement | null) {
  if (
    !target?.isConnected ||
    target === document.body ||
    target.matches(":disabled") ||
    target.closest("[hidden], [inert], dialog:not([open])") ||
    !target.getClientRects().length
  )
    return false;
  target.focus({ preventScroll: true });
  return document.activeElement === target;
}

/** A trigger can disappear when a mobile menu collapses or a plant is removed. */
export function restoreGardenFocus(target: HTMLElement | null) {
  if (document.querySelector("dialog[open]")) return;
  if (focusVisible(target)) {
    target?.scrollIntoView({ block: "nearest", behavior: "instant" });
    return;
  }
  if (
    target?.closest(".garden-more-panel") &&
    focusVisible(document.querySelector<HTMLElement>(".garden-more-trigger"))
  )
    return;
  focusGarden();
}

export function focusGarden() {
  window.dispatchEvent(new Event(LIBRARY_CLOSE_EVENT));
  document.querySelector<HTMLElement>(".garden-stage")?.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth",
    block: "start",
  });
  if (focusVisible(document.querySelector<HTMLElement>(".garden-scene"))) return;
  // In the text fallback, entering an editing mode hides the preview. Wait for
  // the new controls to mount before focusing the primary placement action.
  queueMicrotask(() => {
    if (document.querySelector("dialog[open], .plant-drawer, .seed-tray")) return;
    if (!focusVisible(document.querySelector<HTMLElement>(".scene-fallback")))
      focusVisible(
        document.querySelector<HTMLElement>(".placement-bar button:enabled"),
      );
  });
}

export function focusPlantLibrary(section = "planting-title") {
  window.dispatchEvent(
    new CustomEvent(LIBRARY_OPEN_EVENT, { detail: section }),
  );
}
