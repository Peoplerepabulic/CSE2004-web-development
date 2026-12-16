import { InputHint } from "./InputHint";
import { composePostcard } from "./composePostcard";
import { getPostcardLayout, postcardTitle } from "../../data/postcardLayout";
import type { PostcardFormat } from "../../data/postcardLayout";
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
  const magic = useGardenStore((s) => s.magicMode);
  const time = useGardenStore((state) => state.timeOfDay);
  const weather = useGardenStore((state) => state.weather);
  const [name, setName] = useState("My small patch");
  const [format, setFormat] = useState<PostcardFormat>("landscape");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [download, setDownload] = useState<{
    url: string;
    name: string;
    title: string;
    atmosphere: string;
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
      const layout = getPostcardLayout(format);
      const atmosphere = `${magic ? "Starry Night" : time === "day" ? "Daylight" : time === "dusk" ? "Sunset" : "Night"} · ${weather === "rain" ? "Gentle rain" : "Clear skies"}`;
      const scene = await capture.current({
        width: layout.imageWidth,
        height: layout.imageHeight,
      });
      if (!active.current) return;
      const blob = await composePostcard(
        scene,
        format,
        name,
        atmosphere,
        new Date(),
      );
      if (!active.current) return;
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setDownload({
        url,
        name: `a-small-patch-${format}-${time}-${weather}.png`,
        title: postcardTitle(name),
        atmosphere,
      });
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

  const clearPreview = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setDownload(null);
  };
  return (
    <aside className="postcard-controls" aria-label="Postcard controls">
      {download && (
        <figure className="postcard-preview">
          <img
            src={download.url}
            alt={`${download.title}. A miniature garden postcard in ${download.atmosphere.toLowerCase()}.`}
          />
          <figcaption>This is the image that will be saved.</figcaption>
        </figure>
      )}
      <div className="postcard-caption">
        <span className="eyebrow-small">A SMALL PATCH · POSTCARD</span>
        <p>
          {download ? "A little moment to keep." : "Find your favorite angle."}
        </p>
        <small>
          <InputHint
            pointer="Drag to turn · Scroll to zoom"
            touch="Drag to turn · Pinch to zoom"
          />{" "}
          · These controls stay out of the image.
        </small>
      </div>
      <div className="postcard-fields">
        <label>
          Garden name
          <input
            value={name}
            maxLength={48}
            disabled={busy}
            onChange={(event) => {
              setName(event.target.value);
              clearPreview();
            }}
          />
        </label>
        <label>
          Format
          <select
            value={format}
            disabled={busy}
            onChange={(event) => {
              setFormat(event.target.value as PostcardFormat);
              clearPreview();
            }}
          >
            <option value="landscape">Landscape · 3:2</option>
            <option value="square">Square · 1:1</option>
          </select>
        </label>
      </div>
      <div className="postcard-actions">
        <button
          type="button"
          ref={saveButton}
          className="garden-button primary"
          onClick={() => void save()}
          disabled={!ready || busy}
        >
          {busy
            ? "Creating postcard…"
            : download
              ? "Refresh preview"
              : "Preview postcard"}
        </button>
        {download && (
          <a
            className="garden-button primary"
            href={download.url}
            download={download.name}
          >
            Download PNG
          </a>
        )}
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
        <button
          className="postcard-download"
          type="button"
          onClick={clearPreview}
        >
          Back to framing
        </button>
      )}
    </aside>
  );
}
