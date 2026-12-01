import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ENTRY_DOORWAY,
  ENTRY_DURATION_SECONDS,
  ENTRY_GARDEN_OFFSET,
  advanceEntryJourney,
  rebaseEntryPosition,
  sampleEntryJourney,
} from "../src/scene/entryJourney.ts";
import type { EntryVector } from "../src/scene/entryJourney.ts";

function distance(a: EntryVector, b: EntryVector) {
  return Math.hypot(...a.map((value, index) => value - b[index]));
}

function nearVector(actual: EntryVector, expected: EntryVector) {
  assert.ok(
    distance(actual, expected) < 1e-10,
    `Expected ${actual.join(", ")} to match ${expected.join(", ")}`,
  );
}

test("entry starts from the captured camera pose without snapping during the door invitation", () => {
  const position: EntryVector = [4.82, 3.25, 7.25];
  const target: EntryVector = [0.04, 1, 0.12];
  const first = sampleEntryJourney(0, position, target);
  const invitation = sampleEntryJourney(0.25, position, target);
  nearVector(first.position, position);
  nearVector(first.target, target);
  nearVector(invitation.position, position);
  nearVector(invitation.target, target);
  assert.ok(invitation.doorProgress > first.doorProgress);
  assert.equal(invitation.complete, false);
  assert.ok(
    distance(sampleEntryJourney(1, position, target).position, position) > 0.1,
  );
});

test("camera crosses both real door openings with clearance after the door is open", () => {
  const pending = [ENTRY_DOORWAY.frontZ, ENTRY_DOORWAY.rearZ];
  let previousTime = 0;
  let previous = sampleEntryJourney(previousTime);
  const crossingTimes: number[] = [];

  for (let time = 1 / 240; time <= ENTRY_DURATION_SECONDS; time += 1 / 240) {
    const current = sampleEntryJourney(time);
    const plane = pending[0];
    if (
      plane !== undefined &&
      previous.position[2] > plane &&
      current.position[2] <= plane
    ) {
      const fraction =
        (previous.position[2] - plane) /
        (previous.position[2] - current.position[2]);
      const crossingTime = previousTime + fraction * (time - previousTime);
      const crossing = sampleEntryJourney(crossingTime);
      const [x, y, z] = crossing.position;
      const clearance = 0.1;
      assert.ok(
        x > ENTRY_DOORWAY.minX + clearance &&
          x < ENTRY_DOORWAY.maxX - clearance,
      );
      assert.ok(
        y > ENTRY_DOORWAY.minY + clearance &&
          y < ENTRY_DOORWAY.maxY - clearance,
      );
      assert.ok(Math.abs(z - plane) < 1e-8);
      assert.equal(crossing.doorProgress, 1);
      assert.ok(
        crossing.target[2] < z,
        "The camera keeps looking through the opening",
      );
      assert.equal(crossing.complete, false);
      crossingTimes.push(crossingTime);
      pending.shift();
    }
    previous = current;
    previousTime = time;
  }

  assert.equal(
    pending.length,
    0,
    "The camera must pass the front and rear doorway planes",
  );
  assert.ok(crossingTimes[1] > crossingTimes[0]);
});

test("the whole journey translates continuously with finite camera and target positions", () => {
  let previous = sampleEntryJourney(0);
  for (
    let frame = 1;
    frame <= Math.ceil(ENTRY_DURATION_SECONDS * 240);
    frame += 1
  ) {
    const current = sampleEntryJourney(frame / 240);
    assert.ok(
      [...current.position, ...current.target, current.doorProgress].every(
        Number.isFinite,
      ),
    );
    assert.ok(
      distance(current.position, previous.position) < 0.08,
      "Camera position must not jump between path segments",
    );
    assert.ok(
      distance(current.target, previous.target) < 0.08,
      "Look target must not jump between path segments",
    );
    assert.ok(
      distance(current.position, current.target) > 0.1,
      "Look direction remains defined",
    );
    assert.ok(
      current.doorProgress >= previous.doorProgress &&
        current.doorProgress <= 1,
    );
    previous = current;
  }
  assert.ok(
    distance(sampleEntryJourney(0).position, previous.position) > 8,
    "Entry uses actual camera translation",
  );
});

test("arrival aligns exactly with the existing garden camera while preserving relative geometry", () => {
  const arrival = sampleEntryJourney(ENTRY_DURATION_SECONDS);
  const camera = rebaseEntryPosition(arrival.position);
  const target = rebaseEntryPosition(arrival.target);
  nearVector(camera, [5, 5, 7]);
  nearVector(target, [0, 0.5, 0]);

  for (const localPlant of [
    [0, 0, 0],
    [1.2, 0.4, -0.7],
    [-1.7, 1.1, 0.8],
  ] as EntryVector[]) {
    const worldPlant = localPlant.map(
      (value, index) => value + ENTRY_GARDEN_OFFSET[index],
    ) as EntryVector;
    const before = worldPlant.map(
      (value, index) => value - arrival.position[index],
    ) as EntryVector;
    const after = rebaseEntryPosition(worldPlant).map(
      (value, index) => value - camera[index],
    ) as EntryVector;
    nearVector(before, after);
  }
  assert.equal(arrival.complete, true);
});

test("pausing preserves progress and resuming cannot catch up a suspended tab in one frame", () => {
  let elapsed = 2.7;
  const pausedPose = sampleEntryJourney(elapsed);
  for (const delta of [1 / 24, 5, 3600]) {
    elapsed = advanceEntryJourney(elapsed, delta, false);
    assert.equal(elapsed, 2.7);
    assert.deepEqual(sampleEntryJourney(elapsed), pausedPose);
  }
  elapsed = advanceEntryJourney(elapsed, 3600, true);
  assert.ok(Math.abs(elapsed - 2.8) < 1e-10);
  elapsed = advanceEntryJourney(elapsed, 1 / 24, true);
  assert.ok(Math.abs(elapsed - (2.8 + 1 / 24)) < 1e-10);
});

test("invalid or reverse deltas cannot corrupt or rewind the journey clock", () => {
  for (const delta of [-1, Number.NaN, Infinity, -Infinity]) {
    assert.equal(advanceEntryJourney(1.2, delta, true), 1.2);
  }
  for (const invalidElapsed of [Number.NaN, Infinity, -Infinity, -10]) {
    const recovered = advanceEntryJourney(invalidElapsed, 0, false);
    assert.equal(recovered, 0);
    const pose = sampleEntryJourney(invalidElapsed);
    assert.ok(
      [...pose.position, ...pose.target, pose.doorProgress].every(
        Number.isFinite,
      ),
    );
    assert.equal(pose.complete, false);
  }
});

test("completion is terminal without overshooting or returning to the cottage pose", () => {
  const before = advanceEntryJourney(ENTRY_DURATION_SECONDS - 0.02, 0.01, true);
  assert.equal(sampleEntryJourney(before).complete, false);
  const finished = advanceEntryJourney(before, 0.1, true);
  assert.equal(finished, ENTRY_DURATION_SECONDS);
  const arrival = sampleEntryJourney(finished);
  assert.equal(arrival.complete, true);
  assert.deepEqual(sampleEntryJourney(ENTRY_DURATION_SECONDS + 100), arrival);
  assert.equal(advanceEntryJourney(finished, 1, true), finished);
  assert.equal(advanceEntryJourney(finished, 1, false), finished);
});
