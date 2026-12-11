import test from "node:test";
import assert from "node:assert/strict";
import { scheduleStatusExpiry, STATUS_DURATION_MS } from "../src/data/gardenStatus";
import { createGardenStore } from "../src/store/useGardenStore";

test("a replacement toast cancels the old expiry and disappears within three seconds", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let text = "old";
  const cancel = scheduleStatusExpiry(() => { text = ""; });
  t.mock.timers.tick(2000);
  cancel(); text = "new";
  scheduleStatusExpiry(() => { text = ""; });
  t.mock.timers.tick(1000);
  assert.equal(text, "new");
  t.mock.timers.tick(STATUS_DURATION_MS - 1000);
  assert.equal(text, "");
  assert.ok(STATUS_DURATION_MS <= 3000);
});

test("repeated identical rejections reset the toast without changing history or saved data", () => {
  const store=createGardenStore();
  const before=store.getState().exportGarden();
  const past=store.getState().past;
  store.getState().announceStatus("Leave a little space around the garden props.");
  const first=store.getState().statusRevision;
  store.getState().announceStatus("Leave a little space around the garden props.");
  assert.equal(store.getState().statusRevision, first+1);
  assert.equal(store.getState().past,past);
  assert.deepEqual(store.getState().exportGarden(),before);
});
