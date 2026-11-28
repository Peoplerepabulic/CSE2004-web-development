import assert from "node:assert/strict";
import { test } from "node:test";
import {
  fetchObservations,
  ObservationError,
  parseObservationResponse,
} from "../src/observations.ts";

const response = (payload: unknown) =>
  new Response(JSON.stringify(payload), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

test("keeps the provider count, source attribution, and safe record links", () => {
  const result = parseObservationResponse({
    count: 210,
    results: [
      {
        key: 1234,
        eventDate: "2024-02-29T00:00:00Z",
        county: "Boone",
        publisher: "Example herbarium",
      },
    ],
  });
  assert.equal(result.total, 210);
  assert.deepEqual(result.records, [
    {
      id: 1234,
      date: "2024-02-29",
      locality: "Boone",
      publisher: "Example herbarium",
      url: "https://www.gbif.org/occurrence/1234",
    },
  ]);
});

test("accepts a real empty response but does not manufacture zero for malformed data", () => {
  assert.deepEqual(parseObservationResponse({ count: 0, results: [] }), {
    records: [],
    total: 0,
  });
  for (const payload of [
    null,
    [],
    {},
    { count: "0", results: [] },
    { count: -1, results: [] },
    { count: 1.5, results: [] },
    { count: 0, results: [{ key: 1 }] },
    { count: 5, results: [] },
    { count: 1, results: [{ key: "123" }] },
  ]) {
    assert.throws(
      () => parseObservationResponse(payload),
      (error: unknown) =>
        error instanceof ObservationError && error.code === "invalid-response",
    );
  }
});

test("skips unsafe IDs, deduplicates records, and does not treat a dataset title as a publisher", () => {
  const result = parseObservationResponse({
    count: 8,
    results: [
      null,
      { key: -1 },
      { key: Number.MAX_SAFE_INTEGER + 1 },
      { key: "javascript:alert(1)" },
      { key: 2, locality: { bad: true }, datasetName: "Not a publisher" },
      { key: 2 },
    ],
  });
  assert.equal(result.records.length, 1);
  assert.deepEqual(result.records[0], {
    id: 2,
    date: "Date not supplied",
    locality: "Missouri · locality not supplied",
    publisher: "Publisher listed on GBIF",
    url: "https://www.gbif.org/occurrence/2",
  });
  assert.equal(result.total, 8);
});

test("retains date precision and rejects impossible calendar dates", () => {
  const result = parseObservationResponse({
    count: 6,
    results: [
      { key: 1, eventDate: "1996" },
      { key: 2, eventDate: "2024-06" },
      { key: 3, eventDate: "2024-06-01/2024-06-30" },
      { key: 4, eventDate: "2023-02-29" },
      { key: 5, year: 2024, month: 7 },
      { key: 6, eventDate: {}, year: "2020" },
    ],
  });
  assert.deepEqual(
    result.records.map((record) => record.date),
    [
      "1996",
      "2024-06",
      "2024-06-01 – 2024-06-30",
      "Date not supplied",
      "2024-07",
      "Date not supplied",
    ],
  );
});

test("uses a species-specific public Missouri request without user-location fields", async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async (input: URL, init?: RequestInit) => {
      const url = new URL(input);
      assert.equal(url.origin, "https://api.gbif.org");
      assert.equal(url.pathname, "/v1/occurrence/search");
      assert.equal(
        url.searchParams.get("scientificName"),
        "Echinacea purpurea",
      );
      assert.equal(url.searchParams.get("stateProvince"), "Missouri");
      assert.equal(url.searchParams.get("country"), "US");
      assert.equal(url.searchParams.get("occurrenceStatus"), "PRESENT");
      assert.equal(url.searchParams.get("limit"), "6");
      assert.equal(url.searchParams.has("decimalLatitude"), false);
      assert.equal(url.searchParams.has("decimalLongitude"), false);
      assert.equal(init?.credentials, "omit");
      assert.equal(init?.referrerPolicy, "no-referrer");
      assert.ok(init?.signal instanceof AbortSignal);
      return response({ count: 0, results: [] });
    },
  );
  const result = await fetchObservations("  Echinacea purpurea  ");
  assert.equal(fetchMock.mock.callCount(), 1);
  assert.equal(result.total, 0);
  assert.deepEqual(result.records, []);
  assert.ok(Number.isFinite(Date.parse(result.fetchedAt)));
});

test("rejects empty input before issuing a broad occurrence query", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    response({ count: 0, results: [] }),
  );
  await assert.rejects(
    fetchObservations(" "),
    (error: unknown) =>
      error instanceof ObservationError && error.code === "input",
  );
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("turns a network failure into a recoverable error without logging or inventing records", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw new TypeError("Failed to fetch");
  });
  const consoleMock = t.mock.method(console, "error", () => {});
  await assert.rejects(
    fetchObservations("Monarda fistulosa"),
    (error: unknown) =>
      error instanceof ObservationError && error.code === "network",
  );
  assert.equal(consoleMock.mock.callCount(), 0);
});

test("handles non-success HTTP responses separately from empty data", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("Service unavailable", { status: 503 }),
  );
  await assert.rejects(
    fetchObservations("Monarda fistulosa"),
    (error: unknown) =>
      error instanceof ObservationError && error.code === "http",
  );
});

test("handles malformed JSON without exposing parser details", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("<html>upstream error</html>"),
  );
  await assert.rejects(
    fetchObservations("Asclepias tuberosa"),
    (error: unknown) =>
      error instanceof ObservationError &&
      error.code === "invalid-response" &&
      !error.message.includes("<html>"),
  );
});

test("honors an already-aborted caller without starting a request", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    response({ count: 0, results: [] }),
  );
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    fetchObservations("Monarda fistulosa", controller.signal),
    { name: "AbortError" },
  );
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("propagates caller cancellation to the active fetch", async (t) => {
  let requestSignal: AbortSignal | null | undefined;
  t.mock.method(globalThis, "fetch", (_input: URL, init?: RequestInit) => {
    requestSignal = init?.signal;
    return new Promise<Response>((_resolve, reject) => {
      requestSignal?.addEventListener(
        "abort",
        () => reject(new DOMException("Aborted", "AbortError")),
        { once: true },
      );
    });
  });
  const controller = new AbortController();
  const pending = fetchObservations("Monarda fistulosa", controller.signal);
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(requestSignal?.aborted, true);
});

test("aborts a stalled request after ten seconds and exposes a retryable timeout", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let requestSignal: AbortSignal | null | undefined;
  t.mock.method(globalThis, "fetch", (_input: URL, init?: RequestInit) => {
    requestSignal = init?.signal;
    return new Promise<Response>((_resolve, reject) => {
      requestSignal?.addEventListener(
        "abort",
        () => reject(new DOMException("Aborted", "AbortError")),
        { once: true },
      );
    });
  });
  const pending = fetchObservations("Asclepias tuberosa");
  t.mock.timers.tick(9_999);
  assert.equal(requestSignal?.aborted, false);
  t.mock.timers.tick(1);
  await assert.rejects(
    pending,
    (error: unknown) =>
      error instanceof ObservationError && error.code === "timeout",
  );
  assert.equal(requestSignal?.aborted, true);
});
