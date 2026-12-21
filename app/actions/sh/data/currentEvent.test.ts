import * as assert from "remix/assert";
import { afterEach, describe, it } from "remix/test";

import { fetchCurrentGiftRanking, getCurrentEvent } from "./currentEvent.ts";

describe("currentEvent", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("resolves known current events and returns undefined for unknown IDs", () => {
    const cute = getCurrentEvent("1381");
    const cool = getCurrentEvent("1382");
    const unknown = getCurrentEvent("9999");

    assert.equal(cute?.eventId, "1381");
    assert.equal(cute?.label, "Cute");
    assert.equal(cool?.eventId, "1382");
    assert.equal(cool?.label, "Cool");
    assert.equal(unknown, undefined);
  });

  it("requests SHOWROOM gift_ranking API with limit=500, cache buster, and no-store", async () => {
    let capturedUrl: URL | null = null;
    let capturedInit: RequestInit | undefined;

    globalThis.fetch = (async (input, init) => {
      capturedUrl = input instanceof URL ? input : new URL(String(input));
      capturedInit = init;
      return Response.json({ total_score: 1234, ranking_list: [] });
    }) as typeof fetch;

    const data = await fetchCurrentGiftRanking("1382");

    assert.equal(data.total_score, 1234);
    assert.equal(capturedUrl!.origin, "https://public-api.showroom-cdn.com");
    assert.equal(capturedUrl!.pathname, "/gift_ranking/1382");
    assert.equal(capturedUrl!.searchParams.get("limit"), "500");
    assert.match(capturedUrl!.searchParams.get("_t") ?? "", /^\d+$/);
    assert.equal(capturedInit?.cache, "no-store");
    assert.equal(capturedInit?.redirect, "error");
  });

  it("rejects invalid eventIds before making any network call", async () => {
    let called = false;
    globalThis.fetch = (async () => {
      called = true;
      return Response.json({ total_score: 0, ranking_list: [] });
    }) as unknown as typeof fetch;

    await assert.rejects(() => fetchCurrentGiftRanking("../etc"), /Invalid eventId/);
    await assert.rejects(() => fetchCurrentGiftRanking("1381?foo=bar"), /Invalid eventId/);
    assert.equal(called, false);
  });

  it("rejects malformed API payloads", async () => {
    globalThis.fetch = (async () =>
      Response.json({ unexpected: true })) as unknown as typeof fetch;

    await assert.rejects(
      () => fetchCurrentGiftRanking("1381"),
      /unexpected payload/,
    );
  });

  it("throws when the API returns a non-OK status", async () => {
    globalThis.fetch = (async () =>
      new Response("Not Found", { status: 404 })) as unknown as typeof fetch;

    await assert.rejects(
      () => fetchCurrentGiftRanking("1381"),
      /SHOWROOM API error: 404/,
    );
  });
});
