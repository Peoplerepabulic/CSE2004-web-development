import { useGardenStore } from "../../store/useGardenStore";
import { WaterSoundToggle } from "./WaterSoundToggle";

export function GardenHeader() {
  const resetOverview = useGardenStore((state) => state.resetOverview);

  return (
    <header className="garden-header flex items-center justify-between gap-4">
      <a
        href="#main-content"
        className="brand-link flex items-center gap-3 rounded-lg"
        aria-label="A Small Patch, garden overview"
      >
        <svg
          className="brand-mark"
          width="38"
          height="38"
          viewBox="0 0 40 40"
          fill="none"
          aria-hidden="true"
        >
          <path d="M7 26 20 33 33 26 20 19Z" fill="#c7d8a8" />
          <path d="M7 26v4l13 7 13-7v-4l-13 7Z" fill="#729373" />
          <path
            d="M20 24V12m0 5c-7 0-11-4-10-10 7 0 11 4 10 10Z"
            stroke="#426d5c"
            strokeWidth="1.7"
            strokeLinejoin="round"
            fill="#86a97b"
          />
          <path
            d="M20 19c0-7 5-11 11-10 0 7-5 11-11 10Z"
            fill="#b2c991"
            stroke="#426d5c"
            strokeWidth="1.7"
          />
        </svg>
        <span className="brand-name text-lg font-semibold tracking-tight">
          a small patch<span className="text-clay">.</span>
        </span>
      </a>
      <div className="header-actions flex items-center gap-3">
        <span className="header-note text-xs text-slate">
          A garden, in the making
        </span>
        <WaterSoundToggle />
        <button
          type="button"
          onClick={resetOverview}
          className="reset-view flex min-h-11 items-center gap-2 rounded-full border border-ink/15 bg-white/60 px-4 text-sm font-medium backdrop-blur-md transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-moss"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M4 6v4h4M4.3 9.3a6 6 0 1 1 .8 4.3"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Reset view
        </button>
      </div>
    </header>
  );
}
