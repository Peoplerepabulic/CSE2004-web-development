import { WATER_IMPACT_SECONDS } from "../../data/interactionTiming";
import { GardenIcon } from "./GardenIcon";
import { useEffect, useId, useRef, useState } from "react";
import { useGardenStore } from "../../store/useGardenStore";
import {
  createGardenAudio,
  DEFAULT_GARDEN_VOLUME,
} from "../../audio/gardenAudio";
import type { GardenAudioSnapshot } from "../../audio/gardenAudio";

export function WaterSoundToggle() {
  const [open, setOpen] = useState(false);
  const [audio, setAudio] = useState<GardenAudioSnapshot>({
    enabled: false,
    pending: false,
    running: false,
    volume: DEFAULT_GARDEN_VOLUME,
    error: null,
  });
  const raining = useGardenStore((state) => state.weather === "rain");
  const daylight = useGardenStore((state) => state.timeOfDay === "day");
  const night = useGardenStore((state) => state.timeOfDay === "night");
  const engine = useRef<ReturnType<typeof createGardenAudio> | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const toggleButton = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const volumeId = useId();
  useEffect(() => {
    const sound = createGardenAudio({ onChange: setAudio });
    engine.current = sound;
    sound.setRain(useGardenStore.getState().weather === "rain");
    sound.setTimeOfDay(useGardenStore.getState().timeOfDay);
    sound.setVisible(!document.hidden);
    const unsubscribe = useGardenStore.subscribe((state, previous) => {
      if (state.weather !== previous.weather)
        sound.setRain(state.weather === "rain");
      if (state.timeOfDay !== previous.timeOfDay)
        sound.setTimeOfDay(state.timeOfDay);
      if (state.wateringEvent && state.wateringEvent !== previous.wateringEvent)
        sound.playWater(WATER_IMPACT_SECONDS);
      else if (!state.wateringEvent && previous.wateringEvent)
        sound.cancelWater();
    });
    const visibility = () => sound.setVisible(!document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", visibility);
      sound.dispose();
      if (engine.current === sound) engine.current = null;
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    toggleButton.current?.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };
  const status = !audio.enabled
    ? "Sounds are off. Water, birds, an owl and rain are optional."
    : audio.pending
      ? "Starting garden sounds…"
      : !audio.running
        ? document.hidden
          ? "Sounds are paused while this tab is away."
          : "Sounds are paused. Mute and enable them again to retry."
        : audio.volume === 0
          ? "Volume is zero. Raise it to hear your garden."
          : night
            ? raining
              ? "Soft rain, a fuller waterfall and an occasional owl hoot. Watering chimes are on."
              : "A quiet waterfall and occasional owl hoots from the entrance. Watering chimes are on."
            : raining
              ? "Soft rain and a fuller waterfall. Watering adds a gentle chime."
              : daylight
                ? "A gentle waterfall with occasional birdsong. Watering chimes are on."
                : "A quiet waterfall. The birds are resting. Watering chimes are on.";
  return (
    <div
      className="garden-audio"
      ref={root}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
    >
      <button
        type="button"
        className="water-sound-toggle"
        aria-label={
          audio.enabled ? "Mute garden sounds" : "Enable garden sounds"
        }
        title="Toggle garden sounds"
        aria-pressed={audio.enabled}
        data-enabled={audio.enabled && audio.volume > 0}
        onClick={() => {
          const sound = engine.current;
          if (sound) void sound.setEnabled(!sound.getSnapshot().enabled);
        }}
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
          {audio.enabled && audio.volume > 0 ? (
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
      <button
        type="button"
        ref={trigger}
        className="sound-options-toggle"
        aria-label="Sound settings"
        title="Sound settings"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="m3 4.5 3 3 3-3"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
      {open && (
        <section
          className="garden-audio-panel"
          id={panelId}
          aria-label="Garden sounds"
        >
          <div className="garden-audio-heading">
            <h2>Garden sounds</h2>
            <button
              type="button"
              className="garden-audio-close"
              aria-label="Close garden sounds"
              onClick={close}
            >
              <GardenIcon name="close" />
            </button>
          </div>
          <p className="garden-audio-description">
            Flowing water, daytime birds, a nighttime owl &amp; soft rain.
          </p>
          <button
            type="button"
            className="garden-audio-enable"
            ref={toggleButton}
            aria-pressed={audio.enabled}
            onClick={() => {
              const sound = engine.current;
              if (sound) void sound.setEnabled(!sound.getSnapshot().enabled);
            }}
          >
            {audio.enabled ? "Mute garden sounds" : "Enable garden sounds"}
          </button>
          <div className="garden-audio-volume">
            <label htmlFor={volumeId}>Volume</label>
            <output htmlFor={volumeId}>
              {Math.round(audio.volume * 100)}%
            </output>
          </div>
          <input
            id={volumeId}
            type="range"
            min="0"
            max="100"
            step="5"
            value={Math.round(audio.volume * 100)}
            aria-valuetext={`${Math.round(audio.volume * 100)} percent`}
            onChange={(event) =>
              engine.current?.setVolume(Number(event.target.value) / 100)
            }
          />
          <p className="garden-audio-status" role="status">
            {status}
          </p>
          {audio.error && <p className="garden-audio-error">{audio.error}</p>}
        </section>
      )}
      <span className="sr-only" role="status">
        {audio.error ?? ""}
      </span>
    </div>
  );
}
