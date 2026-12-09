import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getPostcardLayout,
  postcardTitle,
} from "../src/data/postcardLayout.ts";

test("postcard presets are bounded and leave a caption below the uncropped render", () => {
  for (const format of ["landscape", "square"] as const) {
    const p = getPostcardLayout(format);
    assert.equal(p.width / p.height, format === "square" ? 1 : 1.5);
    assert.ok(p.width <= 1200 && p.height <= 1200);
    assert.equal(p.imageWidth + p.border * 2, p.width);
    assert.equal(p.imageHeight + p.border * 2 + p.footer, p.height);
  }
});
test("postcard titles have a readable default and bounded length", () => {
  assert.equal(postcardTitle("  "), "My small patch");
  assert.equal(postcardTitle("  Quiet  \n garden "), "Quiet garden");
  assert.equal(postcardTitle("a".repeat(90)).length, 48);
});
