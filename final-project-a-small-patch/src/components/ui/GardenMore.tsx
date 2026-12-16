import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { dismissOnOutside } from "./gardenFocus";

const wideScreen = "(min-width: 1101px) and (min-height: 541px)";

function subscribeWidth(update: () => void) {
  const query = window.matchMedia(wideScreen);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

/** One copy of the collection controls moves into the menu on narrow screens. */
export function GardenMore({
  collection,
  children,
}: {
  collection: ReactNode;
  children: ReactNode;
}) {
  const wide = useSyncExternalStore(
    subscribeWidth,
    () => window.matchMedia(wideScreen).matches,
    () => false,
  );
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    return dismissOnOutside(root.current, () => setOpen(false));
  }, [open]);
  return (
    <>
      {wide && collection}
      <div
        className="garden-more"
        ref={root}
        onClick={(event) => {
          if (!(event.target instanceof Element)) return;
          const action = event.target.closest("[data-close-garden-options]");
          if (!action) return;
          setOpen(false);
          if (action.matches(".reset-view"))
            trigger.current?.focus({ preventScroll: true });
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open && !event.defaultPrevented) {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
            trigger.current?.focus();
          }
        }}
        data-open={open}
      >
        <button
          type="button"
          className="extras-button garden-more-trigger"
          ref={trigger}
          title="Garden options"
          aria-label="Garden options"
          aria-expanded={open}
          aria-controls="garden-more-panel"
          onClick={() => setOpen(!open)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="5" cy="12" r="1.75" />
            <circle cx="12" cy="12" r="1.75" />
            <circle cx="19" cy="12" r="1.75" />
          </svg>
        </button>
        <div className="garden-more-panel" id="garden-more-panel" hidden={!open}>
          {!wide && collection}
          {children}
        </div>
      </div>
    </>
  );
}
