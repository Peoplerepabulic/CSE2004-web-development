import { useCallback, useEffect } from "react";

const TAP_SLOP = 5;
type CanvasClick = Pick<MouseEvent, "clientX" | "clientY"> & { delta: number };

/** Track the entire path. A drag can end right back where it started. */
export function trackCanvasTaps(element: HTMLCanvasElement, view: Window) {
  const active = new Set<number>();
  let start: { x: number; y: number; id: number } | null = null;

  const down = (event: PointerEvent) => {
    start =
      active.size === 0 && event.isPrimary && event.button === 0
        ? { x: event.clientX, y: event.clientY, id: event.pointerId }
        : null;
    active.add(event.pointerId);
  };
  const move = (event: PointerEvent) => {
    if (
      start &&
      active.has(event.pointerId) &&
      Math.hypot(event.clientX - start.x, event.clientY - start.y) > TAP_SLOP
    )
      start = null;
  };
  const up = (event: PointerEvent) => {
    move(event);
    active.delete(event.pointerId);
  };
  const leave = (event: PointerEvent) => {
    // Touch browsers may send pointerup → pointerleave → click. Only a
    // departure during the press cancels the tap waiting for R3F's click.
    if (active.has(event.pointerId)) start = null;
  };
  const cancel = (event: PointerEvent) => {
    active.delete(event.pointerId);
    if (start?.id === event.pointerId) start = null;
  };
  const reset = () => {
    active.clear();
    start = null;
  };

  const capture = { capture: true };
  element.addEventListener("pointerdown", down, capture);
  element.addEventListener("pointermove", move, capture);
  element.addEventListener("pointerleave", leave);
  view.addEventListener("pointerup", up, capture);
  view.addEventListener("pointercancel", cancel, capture);
  view.addEventListener("blur", reset);

  return {
    consume(event: CanvasClick) {
      const tap = start;
      start = null;
      return (
        tap !== null &&
        active.size === 0 &&
        event.delta <= TAP_SLOP &&
        Math.hypot(event.clientX - tap.x, event.clientY - tap.y) <= TAP_SLOP
      );
    },
    dispose() {
      element.removeEventListener("pointerdown", down, capture);
      element.removeEventListener("pointermove", move, capture);
      element.removeEventListener("pointerleave", leave);
      view.removeEventListener("pointerup", up, capture);
      view.removeEventListener("pointercancel", cancel, capture);
      view.removeEventListener("blur", reset);
      reset();
    },
  };
}

const guards = new WeakMap<
  HTMLCanvasElement,
  { users: number; taps: ReturnType<typeof trackCanvasTaps> }
>();

/** Terrain, plants and props share one set of native listeners per canvas. */
export function useTapGesture(element: HTMLCanvasElement) {
  useEffect(() => {
    const guard = guards.get(element) ?? {
      users: 0,
      taps: trackCanvasTaps(element, window),
    };
    guards.set(element, guard);
    guard.users++;
    return () => {
      if (--guard.users === 0) {
        guard.taps.dispose();
        guards.delete(element);
      }
    };
  }, [element]);
  return useCallback(
    (event: CanvasClick) => guards.get(element)?.taps.consume(event) ?? false,
    [element],
  );
}
