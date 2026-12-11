import test from "node:test";
import assert from "node:assert/strict";
import {
  birdFlight,
  BIRD_CYCLE_SECONDS,
  NIGHT_MOON_UV, createNightStars,
} from "../src/data/skyLife";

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

test("normal night has a frame-bounded moon and a dense field in every overview", () => {
  for (const aspect of [1440/900,390/844,441/654]) {
    const [x,y]=NIGHT_MOON_UV, radius=.031;
    assert.ok(x-radius/aspect>0.05 && x+radius/aspect<.95);
    assert.ok(y-radius>.1 && y+radius<.9);
  }
  for(const count of [110,230]) {
    const stars=createNightStars(count);
    assert.equal(stars.length/3,count);
    for(let i=0;i<count;i++) {
      assert.ok(Math.abs(stars[i*3])<1 && Math.abs(stars[i*3+1])<1);
    }
  }
});
