import { useEffect, useRef, useState } from "react";
import { useGardenStore } from "../../store/useGardenStore";

const times = [
  { id: "day", label: "Daylight", symbol: "☀" },
  { id: "dusk", label: "Sunset", symbol: "◒" },
  { id: "night", label: "Night", symbol: "☾" },
] as const;

export function EnvironmentHUD() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const time = useGardenStore((state) => state.timeOfDay);
  const weather = useGardenStore((state) => state.weather);
  const setTime = useGardenStore((state) => state.setTimeOfDay);
  const setWeather = useGardenStore((state) => state.setWeather);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  return (
    <div
      className="environment-hud"
      ref={root}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        type="button"
        ref={trigger}
        className="extras-button"
        aria-expanded={open}
        aria-controls="environment-panel"
        onClick={() => setOpen(!open)}
      >
        <span className="atmosphere-symbol" aria-hidden="true">
          {times.find((item) => item.id === time)?.symbol}
        </span>
        Atmosphere
      </button>
      {open && (
        <section
          className="environment-panel"
          id="environment-panel"
          aria-label="Garden atmosphere"
        >
          <div className="environment-heading">
            <div>
              <span className="eyebrow-small">A CHANGE OF SCENE</span>
              <h2>Set the mood.</h2>
            </div>
            <button
              type="button"
              className="panel-close"
              aria-label="Close atmosphere"
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              ×
            </button>
          </div>
          <fieldset>
            <legend>Time of day</legend>
            <div className="environment-options">
              {times.map((item) => (
                <label key={item.id}>
                  <input
                    type="radio"
                    name="garden-time"
                    value={item.id}
                    checked={time === item.id}
                    onChange={() => setTime(item.id)}
                  />
                  <span>
                    <span aria-hidden="true">{item.symbol}</span>
                    {item.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Weather</legend>
            <div className="environment-options weather-options">
              {(
                [
                  ["clear", "Clear skies"],
                  ["rain", "Gentle rain"],
                ] as const
              ).map(([id, label]) => (
                <label key={id}>
                  <input
                    type="radio"
                    name="garden-weather"
                    value={id}
                    checked={weather === id}
                    onChange={() => setWeather(id)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className="environment-note">
            {weather === "rain"
              ? "Rain slowly waters every plant while you're here."
              : "A quiet sky. Water your plants whenever you like."}
          </p>
        </section>
      )}
    </div>
  );
}
