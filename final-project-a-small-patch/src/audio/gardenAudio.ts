import {
  createBirdPhrase,
  createOwlPhrase,
  fillWaterNoise,
  OWL_FIRST_CALL_DELAY,
  OWL_CALL_GAPS,
  soundscapeLevels,
} from "./gardenSoundscape";
import type { SoundTime } from "./gardenSoundscape";

export const DEFAULT_GARDEN_VOLUME = 0.4;
export const RAIN_FADE_SECONDS = 0.45;
export interface GardenAudioSnapshot {
  enabled: boolean;
  pending: boolean;
  running: boolean;
  volume: number;
  error: string | null;
}
interface Voice {
  tone: OscillatorNode;
  gain: GainNode;
}
interface Graph {
  context: AudioContext;
  master: GainNode;
  rain: GainNode;
  waterfall: GainNode;
  birds: GainNode;
  birdBuffers: AudioBuffer[];
  bird: AudioBufferSourceNode | null;
  birdIndex: number;
  owl: GainNode;
  owlBuffers: AudioBuffer[];
  owlCall: AudioBufferSourceNode | null;
  owlIndex: number;
  sources: AudioBufferSourceNode[];
  nodes: AudioNode[];
  voices: Set<Voice>;
  onStateChange: () => void;
}
const unavailableMessage =
  "Garden sounds could not start. Try enabling them again, or keep gardening quietly.";

/** Native audio only. No context or buffer exists until an explicit enable action. */
export function createGardenAudio(
  options: {
    createContext?: () => AudioContext;
    onChange?: (state: GardenAudioSnapshot) => void;
  } = {},
) {
  let snapshot: GardenAudioSnapshot = {
    enabled: false,
    pending: false,
    running: false,
    volume: DEFAULT_GARDEN_VOLUME,
    error: null,
  };
  let graph: Graph | null = null;
  let visible = true;
  let raining = false;
  let timeOfDay: SoundTime = "day";
  let disposed = false;
  let generation = 0;
  function publish(patch: Partial<GardenAudioSnapshot>) {
    if (disposed) return;
    const next = { ...snapshot, ...patch };
    if (
      (Object.keys(next) as (keyof GardenAudioSnapshot)[]).every(
        (key) => next[key] === snapshot[key],
      )
    )
      return;
    snapshot = next;
    options.onChange?.(snapshot);
  }
  function setGain(
    param: AudioParam,
    value: number,
    context: AudioContext,
    fade = 0,
  ) {
    param.cancelScheduledValues(context.currentTime);
    if (fade) param.setTargetAtTime(value, context.currentTime, fade);
    else param.setValueAtTime(value, context.currentTime);
  }
  function stopVoices(current: Graph) {
    for (const voice of current.voices) {
      voice.tone.onended = null;
      try {
        voice.tone.stop();
      } catch {
        /* Already stopped by the browser. */
      }
      voice.tone.disconnect();
      voice.gain.disconnect();
    }
    current.voices.clear();
  }
  function silence(current: Graph) {
    setGain(current.master.gain, 0, current.context);
    setGain(current.rain.gain, 0, current.context);
    setGain(current.waterfall.gain, 0, current.context);
    setGain(current.birds.gain, 0, current.context);
    setGain(current.owl.gain, 0, current.context);
    stopBird(current);
    stopOwl(current);
    stopVoices(current);
  }
  function release() {
    const current = graph;
    graph = null;
    if (!current) return;
    current.context.removeEventListener("statechange", current.onStateChange);
    silence(current);
    for (const source of current.sources) {
      try {
        source.stop();
      } catch {
        /* A failed start still needs cleanup. */
      }
    }
    current.nodes.forEach((node) => node.disconnect());
    if (current.context.state !== "closed")
      void current.context.close().catch(() => undefined);
  }
  function applyGains() {
    if (
      !graph ||
      !snapshot.enabled ||
      !visible ||
      graph.context.state !== "running"
    )
      return;
    setGain(graph.master.gain, snapshot.volume, graph.context, 0.035);
    setGain(graph.rain.gain, raining ? 1 : 0, graph.context, RAIN_FADE_SECONDS);
    const levels = soundscapeLevels(timeOfDay, raining);
    setGain(graph.waterfall.gain, levels.waterfall, graph.context, 0.35);
    setGain(graph.birds.gain, levels.birds, graph.context, 0.12);
    if (levels.birds > 0 && snapshot.volume > 0) queueBird(graph);
    else stopBird(graph);
    setGain(graph.owl.gain, levels.owl, graph.context, 0.12);
    if (levels.owl > 0 && snapshot.volume > 0) queueOwl(graph);
    else stopOwl(graph);
  }
  function stopOwl(current: Graph) {
    const call = current.owlCall;
    current.owlCall = null;
    if (!call) return;
    call.onended = null;
    try {
      call.stop();
    } catch {
      /* Already ended. */
    }
    call.disconnect();
  }
  function queueOwl(current: Graph, delay = OWL_FIRST_CALL_DELAY) {
    if (
      current.owlCall ||
      graph !== current ||
      disposed ||
      !visible ||
      !snapshot.enabled ||
      snapshot.volume <= 0 ||
      current.context.state !== "running" ||
      !soundscapeLevels(timeOfDay, raining).owl
    )
      return;
    const source = current.context.createBufferSource();
    source.buffer = current.owlBuffers[current.owlIndex % 2];
    current.owlIndex++;
    current.owlCall = source;
    source.connect(current.owl);
    source.onended = () => {
      source.disconnect();
      if (current.owlCall !== source) return;
      current.owlCall = null;
      queueOwl(
        current,
        OWL_CALL_GAPS[(current.owlIndex - 1) % OWL_CALL_GAPS.length],
      );
    };
    source.start(current.context.currentTime + delay);
  }
  function stopBird(current: Graph) {
    const bird = current.bird;
    current.bird = null;
    if (!bird) return;
    bird.onended = null;
    try {
      bird.stop();
    } catch {
      /* An already-ended call still needs cleanup. */
    }
    bird.disconnect();
  }
  function queueBird(current: Graph, delay = 4.2) {
    if (
      current.bird ||
      graph !== current ||
      disposed ||
      !visible ||
      !snapshot.enabled ||
      snapshot.volume <= 0 ||
      current.context.state !== "running" ||
      !soundscapeLevels(timeOfDay, raining).birds
    )
      return;
    const source = current.context.createBufferSource();
    source.buffer = current.birdBuffers[current.birdIndex % 2];
    current.birdIndex++;
    current.bird = source;
    source.connect(current.birds);
    source.onended = () => {
      source.disconnect();
      if (current.bird !== source) return;
      current.bird = null;
      queueBird(current, [12.5, 17, 10.8][current.birdIndex % 3]);
    };
    source.start(current.context.currentTime + delay);
  }
  function makeGraph() {
    const context = options.createContext?.() ?? new AudioContext();
    const nodes: AudioNode[] = [];
    const sources: AudioBufferSourceNode[] = [];
    try {
      const master = context.createGain();
      nodes.push(master);
      master.gain.value = 0;
      master.connect(context.destination);
      const rain = context.createGain();
      nodes.push(rain);
      rain.gain.value = 0;
      rain.connect(master);
      const waterfall = context.createGain(),
        birds = context.createGain();
      nodes.push(waterfall, birds);
      waterfall.gain.value = 0;
      birds.gain.value = 0;
      waterfall.connect(master);
      birds.connect(master);
      const owl = context.createGain();
      nodes.push(owl);
      owl.gain.value = 0;
      owl.connect(master);
      // Independent stereo loops: a soft low/mid body plus quieter fine rain.
      for (const layer of [
        {
          seconds: 3.7,
          frequency: 680,
          type: "lowpass",
          gain: 0.23,
          water: false,
        },
        {
          seconds: 4.3,
          frequency: 2200,
          type: "bandpass",
          gain: 0.055,
          water: false,
        },
        {
          seconds: 5.3,
          frequency: 900,
          type: "lowpass",
          gain: 0.22,
          water: true,
        },
        {
          seconds: 6.1,
          frequency: 1650,
          type: "bandpass",
          gain: 0.065,
          water: true,
        },
      ] as const) {
        const buffer = context.createBuffer(
          2,
          Math.ceil(context.sampleRate * layer.seconds),
          context.sampleRate,
        );
        for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
          const data = buffer.getChannelData(channel);
          if (layer.water) fillWaterNoise(data, context.sampleRate, channel);
          else
            for (let index = 0; index < data.length; index++)
              data[index] = Math.random() * 2 - 1;
          const seam = Math.min(128, Math.floor(data.length / 2));
          for (let index = 0; index < seam; index++) {
            const weight = Math.sin(((index / seam) * Math.PI) / 2);
            data[index] *= weight;
            data[data.length - 1 - index] *= weight;
          }
        }
        const source = context.createBufferSource();
        sources.push(source);
        nodes.push(source);
        source.buffer = buffer;
        source.loop = true;
        const filter = context.createBiquadFilter();
        nodes.push(filter);
        filter.type = layer.type;
        filter.frequency.value = layer.frequency;
        filter.Q.value = 0.55;
        const level = context.createGain();
        nodes.push(level);
        level.gain.value = layer.gain;
        source
          .connect(filter)
          .connect(level)
          .connect(layer.water ? waterfall : rain);
        source.start();
      }
      const current: Graph = {
        context,
        master,
        rain,
        waterfall,
        birds,
        birdBuffers: [
          createBirdPhrase(context, 0),
          createBirdPhrase(context, 1),
        ],
        bird: null,
        birdIndex: 0,
        owl,
        owlBuffers: [createOwlPhrase(context, 0), createOwlPhrase(context, 1)],
        owlCall: null,
        owlIndex: 0,
        sources,
        nodes,
        voices: new Set(),
        onStateChange: () => {
          if (disposed || graph !== current) return;
          const running =
            context.state === "running" && snapshot.enabled && visible;
          if (running) applyGains();
          else silence(current);
          if (!visible && context.state === "running")
            void context.suspend().catch(() => undefined);
          publish({ running });
        },
      };
      context.addEventListener("statechange", current.onStateChange);
      return current;
    } catch (error) {
      for (const source of sources) {
        try {
          source.stop();
        } catch {
          /* Not yet started. */
        }
      }
      nodes.forEach((node) => node.disconnect());
      void context.close().catch(() => undefined);
      throw error;
    }
  }
  async function resume() {
    if (disposed || !snapshot.enabled || !visible || !graph) return;
    const current = graph;
    const ticket = ++generation;
    publish({ pending: true, error: null });
    try {
      // Called directly inside the enable gesture, before the first await.
      await current.context.resume();
      if (disposed || graph !== current || ticket !== generation) return;
      if (!snapshot.enabled || !visible) return;
      if (current.context.state !== "running")
        throw new Error("Audio did not start");
      applyGains();
      publish({ pending: false, running: true });
    } catch {
      if (disposed || graph !== current || ticket !== generation) return;
      release();
      publish({
        enabled: false,
        pending: false,
        running: false,
        error: unavailableMessage,
      });
    }
  }
  async function setEnabled(enabled: boolean) {
    if (disposed) return;
    if (!enabled) {
      generation++;
      release();
      publish({ enabled: false, pending: false, running: false, error: null });
      return;
    }
    if (snapshot.enabled || !visible) return;
    publish({ enabled: true, error: null });
    try {
      graph = makeGraph();
    } catch {
      publish({
        enabled: false,
        pending: false,
        running: false,
        error: unavailableMessage,
      });
      return;
    }
    await resume();
  }
  function setVisible(next: boolean) {
    if (disposed || next === visible) return;
    visible = next;
    generation++;
    if (!graph || !snapshot.enabled) return;
    if (visible) {
      void resume();
      return;
    }
    const current = graph;
    silence(current);
    publish({ running: false, pending: false });
    void current.context
      .suspend()
      .then(() => {
        // A quick hide/show may finish suspension after the newer resume.
        if (
          !disposed &&
          graph === current &&
          visible &&
          snapshot.enabled &&
          current.context.state !== "running"
        )
          void resume();
      })
      .catch(() => undefined);
  }
  function setRain(next: boolean) {
    if (disposed || next === raining) return;
    raining = next;
    applyGains();
  }
  function setTimeOfDay(next: SoundTime) {
    if (disposed || next === timeOfDay) return;
    timeOfDay = next;
    applyGains();
  }
  function setVolume(volume: number) {
    if (disposed || !Number.isFinite(volume)) return;
    const next = Math.min(1, Math.max(0, volume));
    if (next === snapshot.volume) return;
    publish({ volume: next });
    applyGains();
  }
  function playWater(delaySeconds = 0) {
    if (
      disposed ||
      !graph ||
      !snapshot.enabled ||
      !visible ||
      snapshot.volume <= 0 ||
      graph.context.state !== "running"
    )
      return;
    const current = graph;
    stopVoices(current);
    const delay = Number.isFinite(delaySeconds)
      ? Math.max(0, Math.min(1, delaySeconds))
      : 0;
    for (const [index, offset] of [0, 0.09].entries()) {
      const start = current.context.currentTime + delay + offset;
      const tone = current.context.createOscillator();
      const gain = current.context.createGain();
      const voice = { tone, gain };
      tone.type = "sine";
      tone.frequency.setValueAtTime(index ? 920 : 650, start);
      tone.frequency.exponentialRampToValueAtTime(
        index ? 510 : 350,
        start + 0.18,
      );
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.035, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
      tone.connect(gain).connect(current.master);
      tone.onended = () => {
        current.voices.delete(voice);
        tone.disconnect();
        gain.disconnect();
      };
      current.voices.add(voice);
      tone.start(start);
      tone.stop(start + 0.22);
    }
  }
  return {
    getSnapshot: () => snapshot,
    setEnabled,
    setVisible,
    setRain,
    setTimeOfDay,
    setVolume,
    playWater,
    cancelWater: () => {
      if (graph) stopVoices(graph);
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      generation++;
      release();
    },
  };
}
