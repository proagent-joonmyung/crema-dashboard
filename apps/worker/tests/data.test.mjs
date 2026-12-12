import test from "node:test";
import assert from "node:assert/strict";
import snapshot from "../src/sample.json" with { type: "json" };
import { legacy } from "../src/data.ts";
import { layout } from "../src/layout.ts";
import { quote } from "../src/finance.ts";
const sample = {
  ...snapshot,
  markets: Array.from({ length: 6 }, (_, i) => ({
    name: String(i),
    value: null,
    error: true,
  })),
  schedule: { state: "locked", events: [] },
};
test("old APK accepts complete and missing data", () => {
  for (const data of [
    sample,
    { ...sample, forecast: { value: null, error: true } },
  ]) {
    const line = legacy(data);
    assert.equal(line.split("|").length, 16);
    assert.ok(line.length <= 1600);
    assert.ok(!line.includes("\n"));
    assert.ok(
      layout(data).every(([, ...coords]) => coords.every(Number.isFinite)),
    );
  }
});
test("previous close ignores gaps and invalid quotes fail", () => {
  assert.throws(() => quote({}));
  assert.equal(
    quote({
      chart: {
        result: [
          {
            meta: { regularMarketPrice: 12, regularMarketTime: 2 },
            indicators: { quote: [{ close: [8, null, 12] }] },
          },
        ],
      },
    }).change,
    50,
  );
});
import { cached } from "../src/cache.ts";
test("stale value survives upstream outage without repeated calls", async (t) => {
  const store = new Map();
  globalThis.caches = {
    default: {
      match: async (key) => store.get(key)?.clone(),
      put: async (k, v) => store.set(k, v),
    },
  };
  t.after(() => delete globalThis.caches);
  const now = t.mock.method(Date, "now", () => 1000);
  const upstream = t.mock.method(globalThis, "fetch", async () =>
    Response.json(42),
  );
  const read = () => cached("test", "https://example.org", (v) => v);
  assert.equal((await read()).value, 42);
  now.mock.mockImplementation(() => 1900000);
  upstream.mock.mockImplementation(
    async () => new Response(null, { status: 503 }),
  );
  assert.equal((await read()).error, true);
  assert.equal((await read()).value, 42);
  assert.equal(upstream.mock.callCount(), 2);
});
import { agenda } from "../src/calendar.ts";
test("calendar stays private and returns only KST time and title", async (t) => {
  const key = "a".repeat(32);
  const env = {
    GOOGLE_CLIENT_ID: "id",
    GOOGLE_CLIENT_SECRET: "secret",
    GOOGLE_REFRESH_TOKEN: "refresh",
    CREMA_DEVICE_KEY: key,
  };
  const upstream = t.mock.method(globalThis, "fetch", async (url) => {
    if (url.includes("oauth2"))
      return Response.json({ access_token: "temporary" });
    assert.match(url, /primary\/events/);
    return Response.json({
      items: [
        {
          summary: "meeting",
          start: { dateTime: "2026-12-12T23:00:00Z" },
          description: "private",
        },
      ],
    });
  });
  assert.equal((await agenda(env)).state, "locked");
  assert.equal((await agenda(env, "Bearer wrong")).state, "denied");
  assert.equal(upstream.mock.callCount(), 0);
  assert.deepEqual((await agenda(env, "Bearer " + key)).events, [
    { title: "meeting", start: "2026-12-13T08:00", allDay: false },
  ]);
});
