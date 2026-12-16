import { useGardenStore } from "../../store/useGardenStore";
import { focusPlantLibrary } from "./gardenFocus";

export function SaveStatus({ compact = false }: { compact?: boolean }) {
  const status = useGardenStore((state) => state.persistenceStatus);
  const message = useGardenStore((state) => state.persistenceMessage);
  const retrySave = useGardenStore((state) => state.retrySave);
  const problem = status === "unavailable" || status === "recovery";
  const label =
    status === "saved"
      ? "Saved on this device"
      : status === "ready"
        ? "Autosave ready"
        : status === "recovery"
          ? "Saved garden needs attention"
          : "Changes aren't saved";

  if (compact) {
    return (
      <a
        className={`save-badge${problem ? " needs-attention" : ""}`}
        href="#editing-note"
        data-save-state={status}
        title={label}
        onClick={(event) => {
          event.preventDefault();
          focusPlantLibrary("editing-note");
        }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M5 3.5h9l2 2V17H4V3.5h1Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d={problem ? "M10 7v4m0 2v.5" : "m7 10 2 2 4-4"}
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>{label}</span>
      </a>
    );
  }

  return (
    <div
      id="editing-note"
      tabIndex={-1}
      className={`save-note${problem ? " needs-attention" : ""}`}
    >
      <div role="status" aria-live="polite" aria-atomic="true">
        <strong>{label}</strong>
        <p>{message}</p>
      </div>
      {problem && (
        <button
          type="button"
          className="garden-button secondary"
          onClick={retrySave}
        >
          {status === "recovery"
            ? "Replace unreadable save with this garden"
            : "Retry saving"}
        </button>
      )}
      <small>
        Stored only in this browser, on this device. Clearing browser data
        removes your saved garden.
      </small>
    </div>
  );
}
