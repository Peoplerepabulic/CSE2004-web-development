import { GardenIcon } from "./GardenIcon";
import { useEffect, useRef } from "react";
import { GardenWorkbench } from "./GardenWorkbench";
import { ZoneOverview } from "./ZoneOverview";
import { LIBRARY_CLOSE_EVENT, LIBRARY_OPEN_EVENT } from "./gardenFocus";

/** Native modal keeps the full keyboard editor without a second page to scroll. */
export function GardenLibrary() {
  const dialog = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const backdropDown = useRef(false);
  const close = (restore = true) => {
    if (!dialog.current?.open) return;
    dialog.current.close();
    if (restore && returnFocus.current?.isConnected)
      returnFocus.current.focus({ preventScroll: true });
  };

  useEffect(() => {
    const open = (event?: Event) => {
      const element = dialog.current;
      if (!element) return;
      if (!element.open) {
        returnFocus.current =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        element.showModal();
      }
      const id = event instanceof CustomEvent ? event.detail : "planting-title";
      const target = document.getElementById(id);
      target?.focus({ preventScroll: true });
      const body = element.querySelector<HTMLElement>(
        ".garden-library-content",
      );
      if (id === "planting-title" || id === "garden-workbench") {
        if (body) body.scrollTop = 0;
      } else target?.scrollIntoView({ block: "start", behavior: "instant" });
    };
    const leave = () => close(false);
    const hash = () => {
      if (
        ["#garden-workbench", "#editing-note", "#garden-spaces"].includes(
          location.hash,
        )
      )
        open(
          new CustomEvent(LIBRARY_OPEN_EVENT, {
            detail: location.hash.slice(1),
          }),
        );
    };
    window.addEventListener(LIBRARY_OPEN_EVENT, open);
    window.addEventListener(LIBRARY_CLOSE_EVENT, leave);
    window.addEventListener("hashchange", hash);
    hash();
    return () => {
      window.removeEventListener(LIBRARY_OPEN_EVENT, open);
      window.removeEventListener(LIBRARY_CLOSE_EVENT, leave);
      window.removeEventListener("hashchange", hash);
      dialog.current?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="garden-library-dialog"
      aria-label="Your garden workbench"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
      onPointerDown={(event) => {
        backdropDown.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (backdropDown.current && event.target === event.currentTarget)
          close();
        backdropDown.current = false;
      }}
    >
      <div className="garden-library-sheet">
        <div className="garden-library-top">
          <span>Your garden workbench</span>
          <button
            type="button"
            className="garden-button secondary"
            onClick={() => close()}
            aria-label="Close plant library"
          >
            Back to garden{" "}
            <span aria-hidden="true">
              <GardenIcon name="close" />
            </span>
          </button>
        </div>
        <div className="garden-library-content">
          <GardenWorkbench />
          <ZoneOverview />
        </div>
      </div>
    </dialog>
  );
}
