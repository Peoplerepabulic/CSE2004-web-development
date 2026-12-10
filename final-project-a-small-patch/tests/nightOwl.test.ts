import assert from "node:assert/strict";
import { test } from "node:test";
import { owlPose, OWL_PERCH, OWL_SCALE, OWL_HEAD_HEIGHT } from "../src/data/nightOwl";
import { createOwlGeometry } from "../src/components/canvas/owlGeometry";

test("the owl remains small, finite and grounded on the entrance sign with a bounded mesh budget", () => {
  const parts = createOwlGeometry();
  let triangles = 0;
  for (const geometry of Object.values(parts)) {
    const positions = geometry.getAttribute("position");
    triangles += positions.count / 3;
    for (const name of ["position", "normal", "color"])
      assert.ok(
        Array.from(geometry.getAttribute(name).array).every(Number.isFinite),
      );
    assert.ok(
      geometry.boundingBox!.max.x < 0.35 && geometry.boundingBox!.min.x > -0.35,
    );
  }
  assert.ok(triangles < 1900);
  assert.ok(
    Math.abs(OWL_PERCH[1] + OWL_SCALE * parts.feet.boundingBox!.min.y - 0.21) < 0.002,
    "toes meet the 0.21-high board edge",
  );
  assert.ok(
    OWL_SCALE * (OWL_HEAD_HEIGHT + parts.head.boundingBox!.max.y) < 0.4,
    "the perched owl stays shorter than the sign board is tall",
  );
  const headWidth = parts.head.boundingBox!.max.x - parts.head.boundingBox!.min.x;
  const bodyWidth = parts.body.boundingBox!.max.x - parts.body.boundingBox!.min.x;
  assert.ok(headWidth <= bodyWidth, "the head must not exceed the folded-wing silhouette");
  Object.values(parts).forEach((geometry) => geometry.dispose());
});

test("owl motion is restrained, blinks briefly and reduces to a still pose when motion is disabled", () => {
  let blinking = 0,
    turning = 0;
  for (let t = 0; t < 60; t += 0.02) {
    const pose = owlPose(t);
    assert.ok(pose.breath >= 0.988 && pose.breath <= 1.012);
    assert.ok(pose.eyeOpen >= 0.06 && pose.eyeOpen <= 1);
    assert.ok(pose.headTurn >= 0 && pose.headTurn <= 0.26);
    if (pose.eyeOpen < 0.5) blinking++;
    if (pose.headTurn > 0.1) turning++;
    assert.deepEqual(owlPose(t, false), {
      breath: 1,
      eyeOpen: 1,
      headTurn: 0,
      headTilt: 0,
    });
  }
  assert.ok(blinking > 0 && blinking < 100);
  assert.ok(turning > 0 && turning < 1200);
  assert.deepEqual(owlPose(NaN), owlPose(0, false));
});
