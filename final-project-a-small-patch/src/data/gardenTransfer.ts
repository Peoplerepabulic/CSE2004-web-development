import {
  GARDEN_STORAGE_VERSION,
  validateSavedGarden,
} from "../store/gardenPersistence";
import type { SavedGarden } from "../store/gardenPersistence";

export const MAX_GARDEN_FILE_BYTES = 256 * 1024;
const FORMAT = "a-small-patch.garden";

export function serializeGarden(
  garden: SavedGarden,
  date = new Date(),
): string {
  const state = validateSavedGarden(garden);
  if (!state)
    throw new Error("This garden could not be exported. Please try again.");
  return JSON.stringify(
    {
      format: FORMAT,
      version: GARDEN_STORAGE_VERSION,
      exportedAt: date.toISOString(),
      state,
    },
    null,
    2,
  );
}

export function parseGardenFile(text: string): SavedGarden {
  if (new TextEncoder().encode(text).byteLength > MAX_GARDEN_FILE_BYTES)
    throw new Error("Choose a garden file smaller than 256 KB.");
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error(
      "This file is not valid JSON. Choose an exported garden file.",
    );
  }
  if (
    !file ||
    typeof file !== "object" ||
    !("format" in file) ||
    file.format !== FORMAT
  )
    throw new Error("This is not an A Small Patch garden file.");
  if (!("version" in file) || file.version !== GARDEN_STORAGE_VERSION)
    throw new Error(
      "This garden file uses an unsupported version. Export it again from the current app.",
    );
  const state = "state" in file ? validateSavedGarden(file.state) : null;
  if (!state)
    throw new Error(
      "This garden contains invalid plants, positions or settings. Your current garden is unchanged.",
    );
  return state;
}
