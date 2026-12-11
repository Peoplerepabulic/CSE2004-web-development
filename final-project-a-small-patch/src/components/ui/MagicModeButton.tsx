import { useGardenStore } from "../../store/useGardenStore";

export function MagicModeButton() {
  const magic = useGardenStore((s) => s.magicMode);
  const toggle = useGardenStore((s) => s.toggleMagicMode);
  const unavailable = useGardenStore((s) => s.graphicsAvailable === false);
  return <button type="button" className="magic-mode-button" aria-pressed={magic}
    aria-label="Magic mode: Starry Night" disabled={unavailable}
    title={unavailable ? "Starry Night needs the 3D preview." : magic ? "Return to your garden colors" : "Magic mode: Starry Night"}
    onClick={toggle}>
    <svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true" fill="none">
      <rect width="44" height="44" rx="10" fill="#0B1E4B" />
      <path d="M-2 30C9 14 24 36 35 22S30 6 24 13s7 15 10 5" stroke="#3E63C8" strokeWidth="7" />
      <path d="M-2 27C10 13 24 33 33 21s-3-12-7-7 4 10 6 5" stroke="#F7E08B" strokeWidth="1.7" strokeLinecap="round" />
      <g fill="#F2C230" stroke="#F7E08B" strokeWidth=".6">
        <circle cx="11" cy="10" r="2.4" /><circle cx="36" cy="8" r="1.7" /><circle cx="32" cy="35" r="2" />
      </g>
      <g stroke="#F7E08B" opacity=".3"><circle cx="11" cy="10" r="4.3" /><circle cx="32" cy="35" r="3.8" /></g>
    </svg>
  </button>;
}
