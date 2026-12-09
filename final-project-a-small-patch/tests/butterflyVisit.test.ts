import assert from "node:assert/strict";
import { test } from "node:test";
import { butterflyLanding } from "../src/data/butterflyVisit.ts";

test("butterfly visits include a quiet rest and continuous bounded approaches", () => {
  for (const t of [18, 19, 20, 21, 22, 23])
    assert.equal(butterflyLanding(t), 1);
  for (const t of [0, 5, 10, 14, 27, 28]) assert.equal(butterflyLanding(t), 0);
  for (let t = 0; t < 56; t += 0.05) {
    const blend = butterflyLanding(t);
    assert.ok(blend >= 0 && blend <= 1);
    assert.ok(Math.abs(blend - butterflyLanding(t + 0.05)) < 0.02);
  }
  assert.equal(butterflyLanding(NaN), 0);
  assert.equal(butterflyLanding(19, Infinity), 0);
});
