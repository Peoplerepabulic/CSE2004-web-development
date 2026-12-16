import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { dismissOnOutside } from "./gardenFocus";

/** The same controls stay inline on desktop and become a compact mobile menu. */
export function GardenMore({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    return dismissOnOutside(root.current, () => setOpen(false));
  }, [open]);
  return (
    <div
      className="garden-more"
      ref={root}
      data-open={open}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest("[data-close-garden-options]")
        ) {
          setOpen(false);
          if (open && event.target.closest(".reset-view"))
            trigger.current?.focus({ preventScroll: true });
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open && !event.defaultPrevented) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        type="button"
        className="extras-button garden-more-trigger"
        ref={trigger}
        aria-label="Garden options"
        aria-expanded={open}
        aria-controls="garden-more-panel"
        onClick={() => setOpen(!open)}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M5 6h14M5 12h14M5 18h14"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <div className="garden-more-panel" id="garden-more-panel">
        {children}
      </div>
    </div>
  );
}
