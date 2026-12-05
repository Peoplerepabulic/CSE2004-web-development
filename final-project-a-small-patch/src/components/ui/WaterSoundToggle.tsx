import { useEffect, useRef, useState } from "react";
import { useGardenStore } from "../../store/useGardenStore";

/** Optional, gesture-enabled water chimes. No downloads or microphone access. */
export function WaterSoundToggle() {
  const [enabled, setEnabled] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const context = useRef<AudioContext | null>(null);
  const voices = useRef(new Set<OscillatorNode>());
  const enabledRef = useRef(false);
  const mounted = useRef(true);

  const stopVoices = () => {
    for (const tone of voices.current) tone.stop();
    voices.current.clear();
  };

  useEffect(() => {
    mounted.current = true;
    const unsubscribe = useGardenStore.subscribe((state, previous) => {
      if (
        !state.wateringEvent ||
        state.wateringEvent === previous.wateringEvent ||
        !enabledRef.current ||
        document.hidden
      )
        return;
      const audio = context.current;
      if (!audio) return;
      const play = () => {
        if (!enabledRef.current || audio.state !== "running" || document.hidden)
          return;
        // Two quiet sine drops, with envelopes that end at silence.
        [0, 0.09].forEach((offset, index) => {
          const start = audio.currentTime + offset;
          const tone = audio.createOscillator();
          const gain = audio.createGain();
          tone.type = "sine";
          tone.frequency.setValueAtTime(index ? 920 : 650, start);
          tone.frequency.exponentialRampToValueAtTime(
            index ? 510 : 350,
            start + 0.18,
          );
          gain.gain.setValueAtTime(0, start);
          gain.gain.linearRampToValueAtTime(0.035, start + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
          tone.connect(gain).connect(audio.destination);
          tone.onended = () => {
            voices.current.delete(tone);
            tone.disconnect();
            gain.disconnect();
          };
          voices.current.add(tone);
          tone.start(start);
          tone.stop(start + 0.22);
        });
      };
      if (audio.state === "suspended")
        void audio
          .resume()
          .then(play)
          .catch(() => undefined);
      else play();
    });
    const pause = () => {
      if (document.hidden && context.current?.state === "running") {
        stopVoices();
        void context.current.suspend().catch(() => undefined);
      }
    };
    document.addEventListener("visibilitychange", pause);
    return () => {
      mounted.current = false;
      enabledRef.current = false;
      unsubscribe();
      document.removeEventListener("visibilitychange", pause);
      stopVoices();
      const audio = context.current;
      context.current = null;
      if (audio && audio.state !== "closed")
        void audio.close().catch(() => undefined);
    };
  }, []);

  const toggle = async () => {
    if (enabledRef.current) {
      enabledRef.current = false;
      setEnabled(false);
      stopVoices();
      if (context.current)
        await context.current.suspend().catch(() => undefined);
      return;
    }
    try {
      if (!window.AudioContext) throw new Error("Audio unavailable");
      const audio = context.current ?? new AudioContext();
      context.current = audio;
      await audio.resume();
      if (!mounted.current || audio.state !== "running") return;
      enabledRef.current = true;
      setEnabled(true);
      setUnavailable(false);
    } catch {
      if (mounted.current) setUnavailable(true);
    }
  };

  return (
    <>
      <button
        type="button"
        className="water-sound-toggle"
        onClick={() => {
          void toggle();
        }}
        aria-pressed={enabled}
        aria-label={enabled ? "Mute water sounds" : "Enable water sounds"}
        title={enabled ? "Mute water sounds" : "Enable water sounds"}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="m11 5-5 4H3v6h3l5 4V5Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {enabled ? (
            <path
              d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="m16 9 6 6m0-6-6 6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          )}
        </svg>
      </button>
      <span className="sr-only" role="status">
        {unavailable
          ? "Water sounds are unavailable in this browser. You can keep gardening without sound."
          : ""}
      </span>
    </>
  );
}
