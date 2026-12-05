import { useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import type { CaptureGarden } from "../canvas/PostcardCapture";
import { useGardenStore } from "../../store/useGardenStore";

export function PostcardControls({
  capture,
  ready,
}: {
  capture: MutableRefObject<CaptureGarden | null>;
  ready: boolean;
}) {
  const exit = useGardenStore((state) => state.exitPostcard);
  const time = useGardenStore((state) => state.timeOfDay);
  const weather = useGardenStore((state) => state.weather);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [download, setDownload] = useState<{
    url: string;
    name: string;
  } | null>(null);
  const active = useRef(true);
  const busyRef = useRef(false);
  const urlRef = useRef<string | null>(null);
  const saveButton = useRef<HTMLButtonElement>(null);
  const returnButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    active.current = true;
    (saveButton.current?.disabled
      ? returnButton.current
      : saveButton.current
    )?.focus({ preventScroll: true });
    return () => {
      active.current = false;
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  const save = async () => {
    if (!capture.current || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const blob = await capture.current();
      if (!active.current) return;
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      const name = `a-small-patch-${time}-${weather}.png`;
      setDownload({ url, name });
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      document.body.append(link);
      link.click();
      link.remove();
    } catch (cause) {
      if (active.current)
        setError(
          cause instanceof Error
            ? cause.message
            : "The postcard could not be created. Try again.",
        );
    } finally {
      busyRef.current = false;
      if (active.current) setBusy(false);
    }
  };

  return (
    <aside className="postcard-controls" aria-label="Postcard controls">
      <div className="postcard-caption">
        <span className="eyebrow-small">A SMALL PATCH · POSTCARD</span>
        <p>Find your favorite angle.</p>
        <small>
          Drag to turn · Scroll to zoom · These controls stay out of the image.
        </small>
      </div>
      <div className="postcard-actions">
        <button
          type="button"
          ref={saveButton}
          className="garden-button primary"
          onClick={() => void save()}
          disabled={!ready || busy}
        >
          {busy ? "Creating postcard…" : "Save PNG"}
        </button>
        <button
          type="button"
          ref={returnButton}
          className="garden-button secondary"
          onClick={exit}
        >
          Return to garden
        </button>
      </div>
      <p className="postcard-message" role="status">
        {error ||
          (!ready
            ? "The 3D preview needs to be ready before you can save a postcard."
            : download
              ? "Your postcard is ready."
              : "Your garden keeps growing. Escape returns to editing.")}
      </p>
      {download && (
        <a
          className="postcard-download"
          href={download.url}
          download={download.name}
        >
          Download postcard again
        </a>
      )}
    </aside>
  );
}
