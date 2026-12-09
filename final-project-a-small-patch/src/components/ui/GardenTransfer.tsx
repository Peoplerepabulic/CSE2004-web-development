import { useEffect, useRef, useState } from "react";
import {
  MAX_GARDEN_FILE_BYTES,
  parseGardenFile,
  serializeGarden,
} from "../../data/gardenTransfer";
import { useGardenStore } from "../../store/useGardenStore";
import { GardenIcon } from "./GardenIcon";

export function GardenTransfer() {
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const downloadUrl = useRef<string | null>(null);
  const [download, setDownload] = useState<{
    url: string;
    name: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(
    () => () => {
      request.current++;
      if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current);
    },
    [],
  );

  const exportFile = () => {
    setError("");
    try {
      const date = new Date();
      const json = serializeGarden(
        useGardenStore.getState().exportGarden(),
        date,
      );
      if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current);
      const url = URL.createObjectURL(
        new Blob([json], { type: "application/json" }),
      );
      downloadUrl.current = url;
      const name = `a-small-patch-${date.toISOString().slice(0, 10)}.json`;
      setDownload({ url, name });
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      document.body.append(link);
      link.click();
      link.remove();
      setNotice(
        "Your garden file is ready. If the download did not start, use the link below.",
      );
    } catch {
      setError("The garden file could not be created. Please try again.");
    }
  };
  const importFile = async (file: File) => {
    const id = ++request.current;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (file.size > MAX_GARDEN_FILE_BYTES)
        throw new Error("Choose a garden file smaller than 256 KB.");
      const garden = parseGardenFile(await file.text());
      if (id !== request.current) return;
      if (!useGardenStore.getState().importGarden(garden))
        throw new Error(
          "This garden could not be imported. Your current garden is unchanged.",
        );
      setNotice(
        "Garden imported. Choose Undo to restore your previous garden.",
      );
    } catch (cause) {
      if (id === request.current)
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not read this file. Try another garden file.",
        );
    } finally {
      if (id === request.current) setBusy(false);
    }
  };
  return (
    <section
      className="garden-transfer"
      aria-labelledby="transfer-title"
      aria-busy={busy}
    >
      <div>
        <h3 id="transfer-title">A garden to keep.</h3>
        <p id="transfer-help">
          Export a backup to this device. Import replaces your garden and can be
          undone. Nothing is uploaded.
        </p>
      </div>
      <div className="transfer-actions">
        <button
          type="button"
          className="garden-button secondary"
          onClick={exportFile}
          disabled={busy}
        >
          <GardenIcon name="download" />
          Export garden
        </button>
        <button
          type="button"
          className="garden-button secondary"
          onClick={() => input.current?.click()}
          disabled={busy}
          aria-describedby="transfer-help"
        >
          <GardenIcon name="upload" />
          {busy ? "Importing…" : "Import garden"}
        </button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label="Import garden JSON"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void importFile(file);
          }}
        />
      </div>
      <p className="transfer-notice" role="status">
        {notice}
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {download && (
        <a
          className="garden-download"
          href={download.url}
          download={download.name}
        >
          Download garden JSON
        </a>
      )}
    </section>
  );
}
