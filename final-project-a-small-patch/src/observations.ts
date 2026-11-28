export type Observation = {
  id: number;
  /** Display-ready event date, retaining the source's year/month/day precision. */
  date: string;
  locality: string;
  publisher: string;
  url: string;
};

export type ObservationResult = {
  records: Observation[];
  /** GBIF's total matching occurrence records, never a count of plants. */
  total: number;
  fetchedAt: string;
};

type ObservationErrorCode =
  "input" | "network" | "timeout" | "http" | "invalid-response";

export class ObservationError extends Error {
  readonly code: ObservationErrorCode;

  constructor(code: ObservationErrorCode, message: string) {
    super(message);
    this.name = "ObservationError";
    this.code = code;
  }
}

const API_URL = "https://api.gbif.org/v1/occurrence/search";
const REQUEST_TIMEOUT_MS = 10_000;
const RECORD_LIMIT = 6;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readableText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return text ? text.slice(0, 200) : undefined;
}

function calendarDate(value: string): string | undefined {
  // Ignore the time of day without changing the source's calendar date or
  // converting through the reader's time zone. Do not invent missing precision.
  const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?(?:T[^/]+)?$/.exec(value);
  if (!match) return undefined;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  if (year < 1) return undefined;
  if (!monthText) return yearText;
  const month = Number(monthText);
  if (month < 1 || month > 12) return undefined;
  if (!dayText) return `${yearText}-${monthText}`;
  const day = Number(dayText);
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (day < 1 || day > days[month - 1]) return undefined;
  return `${yearText}-${monthText}-${dayText}`;
}

function observationDate(record: Record<string, unknown>): string {
  const eventDate = readableText(record.eventDate);
  if (eventDate) {
    const parts = eventDate.split("/");
    const dates = parts.map(calendarDate);
    if (parts.length <= 2 && dates.every((date) => date !== undefined)) {
      return dates.join(" – ");
    }
  }
  if (typeof record.year === "number" && Number.isInteger(record.year)) {
    const year = record.year;
    if (year > 0 && year <= 9999) {
      let date = String(year).padStart(4, "0");
      if (typeof record.month === "number" && Number.isInteger(record.month)) {
        date += `-${String(record.month).padStart(2, "0")}`;
        if (typeof record.day === "number" && Number.isInteger(record.day)) {
          date += `-${String(record.day).padStart(2, "0")}`;
        }
      }
      const valid = calendarDate(date);
      if (valid) return valid;
    }
  }
  return "Date not supplied";
}

/** Validate the external response before any fields reach the UI. */
export function parseObservationResponse(
  payload: unknown,
): Omit<ObservationResult, "fetchedAt"> {
  if (
    !isObject(payload) ||
    !Array.isArray(payload.results) ||
    typeof payload.count !== "number" ||
    !Number.isSafeInteger(payload.count) ||
    payload.count < 0 ||
    payload.count < payload.results.length
  ) {
    throw new ObservationError(
      "invalid-response",
      "GBIF returned an unreadable response. Please try again.",
    );
  }

  const records: Observation[] = [];
  const seen = new Set<number>();
  for (const item of payload.results) {
    if (
      !isObject(item) ||
      typeof item.key !== "number" ||
      !Number.isSafeInteger(item.key) ||
      item.key <= 0 ||
      seen.has(item.key)
    )
      continue;
    seen.add(item.key);

    const locality =
      readableText(item.municipality) ??
      readableText(item.county) ??
      readableText(item.locality) ??
      readableText(item.stateProvince) ??
      "Missouri · locality not supplied";

    records.push({
      id: item.key,
      date: observationDate(item),
      locality,
      // A dataset title or institution code is not necessarily the publisher.
      // When the API omits a publisher name, the linked GBIF page carries it.
      publisher: readableText(item.publisher) ?? "Publisher listed on GBIF",
      url: `https://www.gbif.org/occurrence/${item.key}`,
    });
    if (records.length === RECORD_LIMIT) break;
  }

  if (payload.count > 0 && records.length === 0) {
    throw new ObservationError(
      "invalid-response",
      "GBIF returned records we could not display. Please try again.",
    );
  }
  return { records, total: payload.count };
}

/**
 * Public, state-wide GBIF records. No API key, user location, or account is used.
 * Success may be genuinely empty; failures reject so the UI can show a retry
 * state instead of presenting an outage as zero records. A caller cancellation
 * rejects with AbortError and should be ignored by an unmounted/stale UI.
 */
export async function fetchObservations(
  scientificName: string,
  signal?: AbortSignal,
): Promise<ObservationResult> {
  if (signal?.aborted)
    throw new DOMException("Observation request cancelled.", "AbortError");
  const name = typeof scientificName === "string" ? scientificName.trim() : "";
  if (!name || name.length > 200) {
    throw new ObservationError(
      "input",
      "Choose a plant before looking for records.",
    );
  }

  const url = new URL(API_URL);
  url.search = new URLSearchParams({
    scientificName: name,
    country: "US",
    stateProvince: "Missouri",
    occurrenceStatus: "PRESENT",
    limit: String(RECORD_LIMIT),
  }).toString();

  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!response.ok) {
      throw new ObservationError(
        "http",
        "GBIF is unavailable right now. Please try again.",
      );
    }
    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      if (controller.signal.aborted) throw error;
      throw new ObservationError(
        "invalid-response",
        "GBIF returned an unreadable response. Please try again.",
      );
    }
    if (controller.signal.aborted)
      throw new DOMException("Request aborted.", "AbortError");
    return {
      ...parseObservationResponse(payload),
      fetchedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (signal?.aborted)
      throw new DOMException("Observation request cancelled.", "AbortError");
    if (timedOut)
      throw new ObservationError(
        "timeout",
        "GBIF took too long to respond. Please try again.",
      );
    if (error instanceof ObservationError) throw error;
    throw new ObservationError(
      "network",
      "Could not reach GBIF. Check your connection and try again.",
    );
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", cancel);
  }
}
