export type GardenIconName =
  | "day"
  | "dusk"
  | "night"
  | "close"
  | "plus"
  | "download"
  | "upload"
  | "water"
  | "arrow";

/** Decorative icons inherit their button's accessible label and color. */
export function GardenIcon({ name }: { name: GardenIconName }) {
  return (
    <svg
      className="garden-icon"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {name === "day" && (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
        </>
      )}
      {name === "dusk" && (
        <>
          <path d="M6 16a6 6 0 0 1 12 0M3 16h18M5 20h14M12 3v3M4 8l2 2m12 0 2-2" />
        </>
      )}
      {name === "night" && (
        <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />
      )}
      {name === "close" && <path d="m6 6 12 12M6 18 18 6" />}
      {name === "plus" && <path d="M12 5v14M5 12h14" />}
      {name === "arrow" && <path d="M4 12h15m-5-5 5 5-5 5" />}
      {name === "water" && (
        <path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11Zm-3 11a3 3 0 0 0 3 3" />
      )}
      {(name === "download" || name === "upload") && (
        <>
          <path d="M4 16v4h16v-4" />
          {name === "download" ? (
            <path d="M12 3v12m-4-4 4 4 4-4" />
          ) : (
            <path d="M12 15V3M8 7l4-4 4 4" />
          )}
        </>
      )}
    </svg>
  );
}
