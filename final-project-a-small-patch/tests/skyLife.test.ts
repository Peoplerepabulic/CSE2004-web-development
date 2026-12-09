import test from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import {
  birdFlight,
  BIRD_CYCLE_SECONDS,
  MOON_POSITION,
} from "../src/data/skyLife";
import { cameraDefaults } from "../src/data/gardenData";
import { getCameraFov } from "../src/components/canvas/cameraTransition";

test("distant birds leave most of each cycle empty and fade smoothly at the boundaries", () => {
  let visible = 0;
  for (let t = 0; t < BIRD_CYCLE_SECONDS; t += 0.1) {
    const flight = birdFlight(t, 0);
    if (flight.visible) visible++;
    assert.ok(flight.opacity >= 0 && flight.opacity <= 0.68);
    assert.ok(flight.position.every(Number.isFinite));
    assert.ok(flight.position[2] < -3, "Birds remain behind the planting area");
  }
  assert.ok(visible > 90 && visible < 120);
  assert.equal(birdFlight(3, 0).opacity, 0);
  assert.equal(birdFlight(14, 0).opacity, 0);
  assert.notEqual(birdFlight(8, 0).heading, birdFlight(46, 0).heading);
});

test("the raised moon sits visibly above the greenhouse in desktop and portrait overviews", () => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [441, 654],
  ]) {
    const camera = new PerspectiveCamera(
      getCameraFov(width / height, false),
      width / height,
      0.1,
      70,
    );
    camera.position.set(...cameraDefaults.position);
    camera.lookAt(...cameraDefaults.target);
    camera.updateMatrixWorld();
    const moon = new Vector3(...MOON_POSITION).project(camera);
    const roof = new Vector3(-1.2, 2.88, -1.1).project(camera);
    assert.ok(moon.y > roof.y);
    assert.ok(
      moon.y < 0.9 && moon.y > -0.9,
      "Moon remains inside the overview frame",
    );
    assert.ok(
      Math.abs(moon.x - roof.x) < 0.2,
      "Moon is over the greenhouse, not off beside it",
    );
  }
});
