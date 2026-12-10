import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createGardenAudio,
  DEFAULT_GARDEN_VOLUME,
  RAIN_FADE_SECONDS,
} from "../src/audio/gardenAudio.ts";
import type { GardenAudioSnapshot } from "../src/audio/gardenAudio.ts";
import {
  createOwlPhrase,
  OWL_FIRST_CALL_DELAY,
} from "../src/audio/gardenSoundscape.ts";

class Param {
  value = 0;
  calls: { kind: string; value?: number; time: number; constant?: number }[] =
    [];
  cancelScheduledValues(time: number) {
    this.calls.push({ kind: "cancel", time });
  }
  setValueAtTime(value: number, time: number) {
    this.value = value;
    this.calls.push({ kind: "set", value, time });
  }
  setTargetAtTime(value: number, time: number, constant: number) {
    this.value = value;
    this.calls.push({ kind: "target", value, time, constant });
  }
  linearRampToValueAtTime(value: number, time: number) {
    this.value = value;
    this.calls.push({ kind: "linear", value, time });
  }
  exponentialRampToValueAtTime(value: number, time: number) {
    this.value = value;
    this.calls.push({ kind: "exponential", value, time });
  }
}
class Node {
  connections: Node[] = [];
  disconnected = 0;
  connect(node: Node) {
    this.connections.push(node);
    return node;
  }
  disconnect() {
    this.disconnected++;
    this.connections = [];
  }
}
class Gain extends Node {
  gain = new Param();
}
class Filter extends Node {
  type = "";
  frequency = new Param();
  Q = new Param();
}
class Source extends Node {
  onended: (() => void) | null = null;
  buffer: ReturnType<Context["createBuffer"]> | null = null;
  loop = false;
  started: number[] = [];
  stopped: (number | undefined)[] = [];
  failStart = false;
  start(time = 0) {
    if (this.failStart) throw new Error("start failed");
    this.started.push(time);
  }
  stop(time?: number) {
    this.stopped.push(time);
  }
}
class Tone extends Source {
  type = "";
  frequency = new Param();
}
class Context {
  state: AudioContextState = "suspended";
  currentTime = 10;
  sampleRate = 8000;
  destination = new Node();
  nodes: Node[] = [];
  gains: Gain[] = [];
  filters: Filter[] = [];
  sources: Source[] = [];
  tones: Tone[] = [];
  listeners = new Set<() => void>();
  resumeCalls = 0;
  suspendCalls = 0;
  closeCalls = 0;
  deferResume = false;
  deferSuspend = false;
  rejectResume = false;
  failSecondSource = false;
  resumes: { resolve: () => void; reject: () => void }[] = [];
  suspends: (() => void)[] = [];
  emit(state: AudioContextState) {
    this.state = state;
    [...this.listeners].forEach((fn) => fn());
  }
  addEventListener(_name: string, listener: () => void) {
    this.listeners.add(listener);
  }
  removeEventListener(_name: string, listener: () => void) {
    this.listeners.delete(listener);
  }
  createGain() {
    const node = new Gain();
    this.gains.push(node);
    this.nodes.push(node);
    return node;
  }
  createBiquadFilter() {
    const node = new Filter();
    this.filters.push(node);
    this.nodes.push(node);
    return node;
  }
  createBufferSource() {
    const node = new Source();
    node.failStart = this.failSecondSource && this.sources.length === 1;
    this.sources.push(node);
    this.nodes.push(node);
    return node;
  }
  createOscillator() {
    const node = new Tone();
    this.tones.push(node);
    this.nodes.push(node);
    return node;
  }
  createBuffer(channels: number, length: number, sampleRate: number) {
    const data = Array.from(
      { length: channels },
      () => new Float32Array(length),
    );
    return {
      numberOfChannels: channels,
      length,
      sampleRate,
      getChannelData: (channel: number) => data[channel],
    };
  }
  resume() {
    this.resumeCalls++;
    if (this.rejectResume) return Promise.reject(new Error("NotAllowedError"));
    if (this.deferResume)
      return new Promise<void>((resolve, reject) =>
        this.resumes.push({
          resolve: () => {
            if (this.state !== "closed") this.emit("running");
            resolve();
          },
          reject: () => reject(new Error("NotAllowedError")),
        }),
      );
    this.emit("running");
    return Promise.resolve();
  }
  suspend() {
    this.suspendCalls++;
    if (this.deferSuspend)
      return new Promise<void>((resolve) =>
        this.suspends.push(() => {
          this.emit("suspended");
          resolve();
        }),
      );
    this.emit("suspended");
    return Promise.resolve();
  }
  close() {
    this.closeCalls++;
    this.emit("closed");
    return Promise.resolve();
  }
}
function fixture(configure: (context: Context) => void = () => undefined) {
  const contexts: Context[] = [];
  const notices: GardenAudioSnapshot[] = [];
  const sound = createGardenAudio({
    createContext: () => {
      const context = new Context();
      configure(context);
      contexts.push(context);
      return context as unknown as AudioContext;
    },
    onChange: (value) => notices.push(value),
  });
  return { sound, contexts, notices };
}
const settle = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

test("audio is lazy and muted by default, with 40 percent volume and no visibility autoplay", async () => {
  const { sound, contexts } = fixture();
  assert.deepEqual(sound.getSnapshot(), {
    enabled: false,
    pending: false,
    running: false,
    volume: DEFAULT_GARDEN_VOLUME,
    error: null,
  });
  sound.setRain(true);
  sound.setTimeOfDay("night");
  sound.playWater();
  sound.setVisible(false);
  sound.setVisible(true);
  assert.equal(contexts.length, 0);
  sound.setVisible(false);
  await sound.setEnabled(true);
  assert.equal(
    contexts.length,
    0,
    "a hidden invocation cannot create or authorize sound",
  );
  sound.dispose();
});

test("explicit enable creates quiet rain and waterfall loops with tapered seams and a shared volume", async () => {
  const { sound, contexts } = fixture();
  sound.setRain(true);
  await sound.setEnabled(true);
  const context = contexts[0];
  assert.equal(contexts.length, 1);
  assert.equal(context.resumeCalls, 1);
  assert.equal(sound.getSnapshot().running, true);
  assert.equal(sound.getSnapshot().pending, false);
  assert.equal(context.sources.length, 4);
  assert.deepEqual(
    context.filters.map((f) => f.type),
    ["lowpass", "bandpass", "lowpass", "bandpass"],
  );
  assert.ok(
    context.filters[0].frequency.value < context.filters[1].frequency.value,
  );
  assert.equal(context.gains[0].gain.value, 0.4);
  assert.equal(context.gains[1].gain.value, 1);
  assert.ok(
    context.gains[1].gain.calls.some(
      (call) => call.kind === "target" && call.constant === RAIN_FADE_SECONDS,
    ),
  );
  for (const source of context.sources) {
    assert.equal(source.loop, true);
    assert.equal(source.started.length, 1);
    assert.equal(source.buffer!.numberOfChannels, 2);
    for (let channel = 0; channel < 2; channel++) {
      const data = source.buffer!.getChannelData(channel);
      assert.equal(Math.abs(data[0]), 0);
      assert.equal(Math.abs(data.at(-1)!), 0);
      assert.ok(
        data.every((value) => Number.isFinite(value) && Math.abs(value) <= 1),
      );
      assert.ok(data.some((value) => Math.abs(value) > 0.2));
    }
  }
  sound.dispose();
});

test("weather changes fade the rain bus without generating watering chimes or restarting noise", async () => {
  const { sound, contexts } = fixture();
  await sound.setEnabled(true);
  const context = contexts[0];
  sound.setRain(true);
  assert.equal(context.gains[1].gain.calls.at(-1)!.value, 1);
  sound.setRain(false);
  assert.equal(context.gains[1].gain.calls.at(-1)!.value, 0);
  assert.equal(context.gains[1].gain.calls.at(-1)!.kind, "target");
  const count = context.gains[1].gain.calls.length;
  sound.setRain(false);
  assert.equal(context.gains[1].gain.calls.length, count);
  assert.equal(context.sources.filter((source) => source.loop).length, 4);
  assert.equal(context.tones.length, 0);
  sound.dispose();
});

test("volume clamps safely, scales both sounds and suppresses chimes at zero", async () => {
  const { sound, contexts } = fixture();
  await sound.setEnabled(true);
  const context = contexts[0];
  sound.setVolume(0);
  sound.playWater();
  assert.equal(context.tones.length, 0);
  assert.equal(context.gains[0].gain.value, 0);
  sound.setVolume(NaN);
  assert.equal(sound.getSnapshot().volume, 0);
  sound.setVolume(2);
  assert.equal(sound.getSnapshot().volume, 1);
  sound.setVolume(0.65);
  sound.playWater();
  assert.equal(context.gains[0].gain.value, 0.65);
  assert.equal(context.tones.length, 2);
  assert.ok(context.tones[1].started[0] > context.tones[0].started[0]);
  assert.equal(
    context.tones[0].connections[0].connections[0],
    context.gains[0],
  );
  context.tones.forEach((tone) => tone.onended?.());
  assert.ok(context.tones.every((tone) => tone.disconnected === 1));
  sound.setVolume(-1);
  assert.equal(sound.getSnapshot().volume, 0);
  sound.dispose();
});

test("mute stops and disconnects noise and unfinished chimes then closes the context", async () => {
  const { sound, contexts } = fixture();
  await sound.setEnabled(true);
  sound.playWater();
  await sound.setEnabled(false);
  const context = contexts[0];
  assert.equal(sound.getSnapshot().enabled, false);
  assert.equal(sound.getSnapshot().running, false);
  assert.equal(context.closeCalls, 1);
  assert.equal(context.listeners.size, 0);
  assert.ok(context.nodes.every((node) => node.disconnected > 0));
  assert.ok(
    context.sources.every((source) => source.stopped.includes(undefined)),
  );
  assert.ok(
    context.tones.every(
      (tone) => tone.stopped.includes(undefined) && tone.onended === null,
    ),
  );
  sound.setVisible(false);
  sound.setVisible(true);
  sound.playWater();
  assert.equal(context.resumeCalls, 1);
  sound.dispose();
  assert.equal(context.closeCalls, 1);
});

test("mute during pending resume cannot be undone by its late success or failure", async () => {
  for (const result of ["resolve", "reject"] as const) {
    const { sound, contexts } = fixture((context) => {
      context.deferResume = true;
    });
    const enabling = sound.setEnabled(true);
    assert.equal(sound.getSnapshot().pending, true);
    await sound.setEnabled(false);
    contexts[0].resumes[0][result]();
    await enabling;
    assert.equal(sound.getSnapshot().enabled, false);
    assert.equal(sound.getSnapshot().running, false);
    assert.equal(sound.getSnapshot().error, null);
    assert.equal(contexts[0].closeCalls, 1);
    sound.dispose();
  }
});

test("rapid enable-mute-enable gives the new graph ownership and ignores old resume rejection", async () => {
  const { sound, contexts } = fixture((context) => {
    context.deferResume = true;
  });
  const first = sound.setEnabled(true);
  await sound.setEnabled(false);
  const second = sound.setEnabled(true);
  contexts[1].resumes[0].resolve();
  await second;
  contexts[0].resumes[0].reject();
  await first;
  assert.equal(sound.getSnapshot().enabled, true);
  assert.equal(sound.getSnapshot().running, true);
  assert.equal(sound.getSnapshot().error, null);
  assert.equal(contexts[0].closeCalls, 1);
  assert.equal(contexts[1].closeCalls, 0);
  sound.dispose();
});

test("hidden tabs suspend, discard chime tails, and resume only the already-enabled graph", async () => {
  const { sound, contexts } = fixture();
  sound.setRain(true);
  await sound.setEnabled(true);
  sound.playWater();
  const context = contexts[0];
  sound.setVisible(false);
  await settle();
  assert.equal(context.state, "suspended");
  assert.equal(sound.getSnapshot().running, false);
  assert.equal(context.gains[0].gain.value, 0);
  assert.ok(context.tones.every((tone) => tone.stopped.includes(undefined)));
  sound.playWater();
  assert.equal(context.tones.length, 2);
  sound.setVisible(true);
  await settle();
  assert.equal(contexts.length, 1);
  assert.equal(context.sources.filter((source) => source.loop).length, 4);
  assert.equal(
    context.tones.length,
    2,
    "return does not replay previous watering",
  );
  assert.equal(sound.getSnapshot().running, true);
  assert.equal(context.gains[1].gain.value, 1);
  sound.dispose();
});

test("a resume completing after hide is immediately silenced and suspended again", async () => {
  const { sound, contexts } = fixture((context) => {
    context.deferResume = true;
  });
  const enabling = sound.setEnabled(true);
  const context = contexts[0];
  sound.setVisible(false);
  context.resumes[0].resolve();
  await enabling;
  await settle();
  assert.equal(context.state, "suspended");
  assert.equal(sound.getSnapshot().running, false);
  assert.equal(context.gains[0].gain.value, 0);
  sound.dispose();
});

test("a delayed hide suspension cannot leave a returned authorized tab silent", async () => {
  const { sound, contexts } = fixture();
  await sound.setEnabled(true);
  const context = contexts[0];
  context.deferSuspend = true;
  sound.setVisible(false);
  sound.setVisible(true);
  await settle();
  context.suspends[0]();
  await settle();
  assert.equal(context.state, "running");
  assert.equal(sound.getSnapshot().running, true);
  sound.dispose();
});

test("rejected autoplay gives a friendly retry state and releases the failed graph", async () => {
  let reject = true;
  const { sound, contexts } = fixture((context) => {
    context.rejectResume = reject;
  });
  await sound.setEnabled(true);
  assert.equal(sound.getSnapshot().enabled, false);
  assert.match(sound.getSnapshot().error!, /could not start.*again/i);
  assert.equal(contexts[0].closeCalls, 1);
  reject = false;
  await sound.setEnabled(true);
  assert.equal(sound.getSnapshot().running, true);
  assert.equal(sound.getSnapshot().error, null);
  sound.dispose();
});

test("partial graph setup failure releases every created node and context", async () => {
  const { sound, contexts } = fixture((context) => {
    context.failSecondSource = true;
  });
  await sound.setEnabled(true);
  assert.equal(sound.getSnapshot().enabled, false);
  assert.ok(sound.getSnapshot().error);
  assert.equal(contexts[0].closeCalls, 1);
  assert.ok(contexts[0].nodes.every((node) => node.disconnected > 0));
  sound.dispose();
});

test("dispose is terminal, clears listeners/nodes, and ignores pending async work", async () => {
  const { sound, contexts, notices } = fixture((context) => {
    context.deferResume = true;
  });
  const enabling = sound.setEnabled(true);
  sound.dispose();
  sound.dispose();
  const noticeCount = notices.length;
  contexts[0].resumes[0].resolve();
  await enabling;
  sound.setRain(true);
  sound.setVisible(false);
  sound.setVisible(true);
  sound.setVolume(1);
  sound.playWater();
  await sound.setEnabled(true);
  assert.equal(notices.length, noticeCount);
  assert.equal(contexts.length, 1);
  assert.equal(contexts[0].listeners.size, 0);
  assert.equal(contexts[0].closeCalls, 1);
  assert.ok(contexts[0].nodes.every((node) => node.disconnected > 0));
});

test("reported running status follows actual browser context state", async () => {
  const { sound, contexts } = fixture();
  await sound.setEnabled(true);
  contexts[0].emit("suspended");
  assert.equal(sound.getSnapshot().running, false);
  assert.equal(sound.getSnapshot().enabled, true);
  contexts[0].emit("running");
  assert.equal(sound.getSnapshot().running, true);
  sound.dispose();
});

test("watering chimes share the visual impact delay and replace or cancel pending voices", async () => {
  const { sound, contexts } = fixture();
  await sound.setEnabled(true);
  const context = contexts[0];
  sound.playWater(0.32);
  assert.equal(context.tones[0].started[0], context.currentTime + 0.32);
  sound.playWater(0.32);
  assert.ok(
    context.tones.slice(0, 2).every((tone) => tone.stopped.includes(undefined)),
  );
  sound.cancelWater();
  assert.ok(context.tones.every((tone) => tone.disconnected > 0));
  sound.dispose();
});

test("rain swells the waterfall bus, night rests birds, and the master still controls the entire mix", async () => {
  const { sound, contexts } = fixture();
  await sound.setEnabled(true);
  const context = contexts[0];
  const waterfall = context.gains[2],
    birds = context.gains[3];
  assert.equal(waterfall.gain.value, 0.8);
  assert.equal(birds.gain.value, 0.55);
  sound.setRain(true);
  assert.ok(Math.abs(waterfall.gain.value - 1.24) < 1e-12);
  assert.equal(waterfall.gain.calls.at(-1)!.kind, "target");
  assert.equal(birds.gain.value, 0);
  sound.setRain(false);
  assert.equal(waterfall.gain.value, 0.8);
  sound.setTimeOfDay("night");
  assert.equal(waterfall.gain.value, 0.55);
  assert.equal(birds.gain.value, 0);
  sound.setVolume(0);
  assert.equal(context.gains[0].gain.value, 0);
  assert.ok(
    context.sources
      .filter((source) => !source.loop)
      .every((source) => source.disconnected > 0),
  );
  assert.equal(context.sources.filter((source) => source.loop).length, 4);
  sound.dispose();
});

test("sparse bird calls own one pending source and cannot survive rain, hide, mute or disposal", async () => {
  for (const action of ["rain", "night", "hide", "mute", "dispose"] as const) {
    const { sound, contexts } = fixture();
    await sound.setEnabled(true);
    const context = contexts[0];
    const first = context.sources.find((source) => !source.loop)!;
    assert.equal(first.started[0], context.currentTime + 4.2);
    assert.equal(first.buffer!.length, context.sampleRate * 1.25);
    const tail = first.onended!;
    context.currentTime += 6;
    tail();
    const next = context.sources.at(-1)!;
    assert.notEqual(next, first);
    assert.ok(next.started[0] - context.currentTime >= 10);
    assert.ok(first.disconnected > 0);
    const stale = next.onended!;
    if (action === "rain") sound.setRain(true);
    if (action === "night") sound.setTimeOfDay("night");
    if (action === "hide") sound.setVisible(false);
    if (action === "mute") await sound.setEnabled(false);
    if (action === "dispose") sound.dispose();
    const count = context.sources.length;
    assert.ok(next.stopped.includes(undefined));
    assert.equal(next.onended, null);
    stale();
    assert.equal(
      context.sources.length,
      count,
      "A late ended event must never restart birds",
    );
    sound.dispose();
  }
});

test("watering and Undo cancel only watering voices, leaving the ambient bird schedule intact", async () => {
  const { sound, contexts } = fixture();
  await sound.setEnabled(true);
  const bird = contexts[0].sources.find((source) => !source.loop)!;
  sound.playWater();
  sound.cancelWater();
  assert.equal(bird.stopped.length, 0);
  assert.equal(bird.disconnected, 0);
  assert.equal(contexts[0].tones.length, 2);
  sound.dispose();
});

test("the nighttime owl owns one sparse call, shares volume and remains during gentle rain", async () => {
  const { sound, contexts } = fixture();
  sound.setTimeOfDay("night");
  await sound.setEnabled(true);
  const context = contexts[0];
  const first = context.sources.find((source) => !source.loop)!;
  assert.equal(first.started[0], context.currentTime + OWL_FIRST_CALL_DELAY);
  assert.equal(first.buffer!.length, context.sampleRate * 3.2);
  assert.equal(first.connections[0].connections[0], context.gains[0]);
  const count = context.sources.length;
  sound.setRain(true);
  sound.setVolume(0.3);
  sound.playWater();
  sound.cancelWater();
  assert.equal(
    context.sources.length,
    count,
    "rain, volume and watering must not duplicate calls",
  );
  assert.equal(first.stopped.length, 0);
  context.currentTime += 10;
  first.onended?.();
  const next = context.sources.at(-1)!;
  assert.equal(next.started[0] - context.currentTime, 26);
  assert.notEqual(next.buffer, first.buffer);
  context.currentTime += 30;
  next.onended?.();
  assert.equal(context.sources.at(-1)!.started[0] - context.currentTime, 39);
  assert.equal(context.sources.filter((source) => source.loop).length, 4);
  sound.dispose();
});

test("owl calls cannot survive day, sunset, zero volume, hide, mute or disposal", async () => {
  for (const action of [
    "day",
    "dusk",
    "zero",
    "hide",
    "mute",
    "dispose",
  ] as const) {
    const { sound, contexts } = fixture();
    sound.setTimeOfDay("night");
    await sound.setEnabled(true);
    const context = contexts[0];
    const owl = context.sources.find((source) => !source.loop)!;
    const staleEnd = owl.onended!;
    if (action === "day" || action === "dusk") sound.setTimeOfDay(action);
    if (action === "zero") sound.setVolume(0);
    if (action === "hide") sound.setVisible(false);
    if (action === "mute") await sound.setEnabled(false);
    if (action === "dispose") sound.dispose();
    assert.ok(owl.stopped.includes(undefined));
    assert.equal(owl.onended, null);
    assert.ok(owl.disconnected > 0);
    const count = context.sources.length;
    staleEnd();
    assert.equal(
      context.sources.length,
      count,
      "stale callbacks cannot resurrect a hoot",
    );
    sound.dispose();
  }
});

test("returning to a night garden schedules a fresh owl call without replaying a hidden tail", async () => {
  const { sound, contexts } = fixture();
  sound.setTimeOfDay("night");
  await sound.setEnabled(true);
  const context = contexts[0];
  const first = context.sources.at(-1)!;
  sound.setVisible(false);
  await settle();
  assert.equal(context.state, "suspended");
  context.currentTime += 100;
  sound.setVisible(true);
  await settle();
  assert.equal(contexts.length, 1);
  const fresh = context.sources.at(-1)!;
  assert.notEqual(fresh, first);
  assert.equal(fresh.started[0], context.currentTime + OWL_FIRST_CALL_DELAY);
  assert.equal(first.onended, null);
  sound.dispose();
});

test("original owl phrases are finite, quiet stereo buffers with silent gaps and tapered ends", () => {
  const context = new Context() as unknown as BaseAudioContext;
  for (const variant of [0, 1]) {
    const phrase = createOwlPhrase(context, variant);
    assert.equal(phrase.numberOfChannels, 2);
    for (const channel of [0, 1]) {
      const data = phrase.getChannelData(channel);
      assert.equal(data[0], 0);
      assert.equal(data.at(-1), 0);
      assert.ok(
        data.every(
          (sample) => Number.isFinite(sample) && Math.abs(sample) < 0.16,
        ),
      );
      assert.ok(data.some((sample) => Math.abs(sample) > 0.05));
      assert.ok(
        data.filter((sample) => sample === 0).length > data.length * 0.45,
      );
    }
  }
});
