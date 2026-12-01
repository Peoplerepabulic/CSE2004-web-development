import { useCallback, useEffect, useId, useRef } from "react";

interface IntroOverlayProps {
  ready: boolean;
  leaving: boolean;
  waiting: boolean;
  onSkip: () => void;
  onExited: () => void;
}

/** A lightweight loading cover; the parent owns readiness and the minimum stay. */
export function IntroOverlay({
  ready,
  leaving,
  waiting,
  onSkip,
  onExited,
}: IntroOverlayProps) {
  const titleId = useId();
  const skipButton = useRef<HTMLButtonElement>(null);
  const skipRequested = useRef(false);
  const exitReported = useRef(false);
  const exitCallback = useRef(onExited);

  useEffect(() => {
    exitCallback.current = onExited;
  }, [onExited]);

  useEffect(() => {
    skipButton.current?.focus({ preventScroll: true });
  }, []);

  const finishExit = useCallback(() => {
    if (exitReported.current) return;
    exitReported.current = true;
    exitCallback.current();
  }, []);

  useEffect(() => {
    if (!leaving) return;
    // transitionend may not fire when a tab is hidden or motion is reduced.
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timeout = window.setTimeout(finishExit, reduced ? 0 : 650);
    return () => window.clearTimeout(timeout);
  }, [leaving, finishExit]);

  const requestSkip = useCallback(() => {
    if (leaving || skipRequested.current) return;
    skipRequested.current = true;
    onSkip();
  }, [leaving, onSkip]);

  return (
    <section
      className={`intro-overlay${leaving ? " is-leaving" : ""}${waiting ? " is-waiting" : ""}`}
      aria-labelledby={titleId}
      onClick={requestSkip}
      onKeyDown={(event) => {
        if (event.key === "Escape") requestSkip();
      }}
      onTransitionEnd={(event) => {
        if (
          leaving &&
          event.target === event.currentTarget &&
          event.propertyName === "opacity"
        ) {
          finishExit();
        }
      }}
    >
      <div className="intro-fireflies" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="intro-main" aria-busy={!ready}>
        <div className="intro-moonrise" aria-hidden="true">
          <span className="intro-moon" />
          <span className="intro-horizon" />
        </div>
        <p className="intro-overline">A LITTLE ROOM FOR POSSIBILITY</p>
        <h1 id={titleId} className="intro-title">
          A Small Patch
        </h1>
        <p className="intro-subtitle">Make room for something wild.</p>
      </div>
      <div className="intro-footer">
        <p
          className="intro-status"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {waiting
            ? "The cottage is still getting ready…"
            : ready
              ? "A little garden awaits."
              : "Preparing the cottage…"}
        </p>
        <button
          ref={skipButton}
          type="button"
          className="intro-skip"
          disabled={leaving}
          onClick={(event) => {
            event.stopPropagation();
            requestSkip();
          }}
        >
          Skip
        </button>
      </div>
    </section>
  );
}

export default IntroOverlay;
