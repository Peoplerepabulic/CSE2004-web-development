import assert from "node:assert/strict";
import { test } from "node:test";
import { trackCanvasTaps } from "../src/components/canvas/useTapGesture.ts";

function harness() {
  const canvas = new EventTarget() as HTMLCanvasElement;
  const view = new EventTarget() as Window;
  const guard = trackCanvasTaps(canvas, view);
  const send = (type: string, overrides: Partial<PointerEvent> = {}) => {
    const target = ["pointerup", "pointercancel", "blur"].includes(type)
      ? view
      : canvas;
    target.dispatchEvent(
      Object.assign(new Event(type), {
        pointerId: 1,
        isPrimary: true,
        button: 0,
        clientX: 120,
        clientY: 200,
        ...overrides,
      }),
    );
  };
  const click = (delta = 0) =>
    guard.consume({ clientX: 120, clientY: 200, delta });
  const tap = () => {
    send("pointerdown");
    send("pointerup");
    return click();
  };
  return { send, click, tap, dispose: guard.dispose };
}

test("a touch release followed by pointerleave still activates exactly one target", () => {
  const { send, click } = harness();
  send("pointerdown");
  send("pointermove", { clientX: 122 });
  send("pointerup");
  send("pointerleave");
  assert.equal(click(), true);
  assert.equal(click(), false);
});

test("a pinch never plants or selects, even if the primary finger lifts last", () => {
  const { send, click, tap } = harness();
  send("pointerdown");
  send("pointerdown", { pointerId: 2, isPrimary: false });
  send("pointerup", { pointerId: 2, isPrimary: false });
  send("pointerleave", { pointerId: 2, isPrimary: false });
  send("pointerup");
  assert.equal(click(), false);
  assert.equal(tap(), true);
});

test("a drag out and back, release far away, or large R3F delta rejects the click", () => {
  const { send, click, tap } = harness();
  send("pointerdown");
  send("pointermove", { clientX: 126 });
  send("pointermove");
  send("pointerup");
  assert.equal(click(), false);
  send("pointerdown");
  send("pointerup", { clientY: 212 });
  assert.equal(click(), false);
  send("pointerdown");
  send("pointerup");
  assert.equal(click(6), false);
  assert.equal(tap(), true);
});

test("a cancelled or interrupted press does not block the next tap", () => {
  for (const interruption of ["pointercancel", "pointerleave", "blur"]) {
    const { send, click, tap } = harness();
    send("pointerdown");
    send(interruption);
    if (interruption === "pointerleave") send("pointerup");
    assert.equal(click(), false, interruption);
    assert.equal(tap(), true, interruption);
  }
});

test("secondary buttons and detached listeners never activate a target", () => {
  const { send, click, tap, dispose } = harness();
  send("pointerdown", { button: 2 });
  send("pointerup", { button: 2 });
  assert.equal(click(), false);
  assert.equal(tap(), true);
  dispose();
  assert.equal(tap(), false);
});
