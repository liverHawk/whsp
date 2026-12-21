import * as assert from "remix/assert";
import { afterEach, beforeEach, describe, it } from "remix/test";

import { router } from "../../router.ts";
import { resetDbClient } from "./data/db.ts";
import { clearLiveEventCache } from "./data/liveCache.ts";
import { resetSnapshotsTableCache } from "./data/snapshots.ts";

describe("sh controller", () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env.TURSO_DATABASE_URL;
  const originalToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    clearLiveEventCache();
    resetDbClient();
    resetSnapshotsTableCache();
    process.env.TURSO_DATABASE_URL = ":memory:";
    delete process.env.TURSO_AUTH_TOKEN;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearLiveEventCache();
    resetDbClient();
    resetSnapshotsTableCache();
    if (originalUrl === undefined) {
      delete process.env.TURSO_DATABASE_URL;
    } else {
      process.env.TURSO_DATABASE_URL = originalUrl;
    }
    if (originalToken === undefined) {
      delete process.env.TURSO_AUTH_TOKEN;
    } else {
      process.env.TURSO_AUTH_TOKEN = originalToken;
    }
  });

  it("GET /sh groups live above archive and removes header archive badge", async () => {
    const response = await router.fetch(new URL("/sh", "http://localhost"));
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.doesNotMatch(html, /アーカイブ一覧/);
    const liveIndex = html.indexOf('id="sh-live-heading"');
    const archiveIndex = html.indexOf('id="sh-archive-heading"');
    assert.ok(liveIndex !== -1, "live heading should exist");
    assert.ok(archiveIndex !== -1, "archive heading should exist");
    assert.ok(liveIndex < archiveIndex, "live section should appear before archive section");
  });

  it("GET /sh/live redirects to /sh/live/1381", async () => {
    const response = await router.fetch(new URL("/sh/live", "http://localhost"));
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("Location"), "/sh/live/1381");
  });

  it("GET /sh/live/:unknown returns 404", async () => {
    const response = await router.fetch(new URL("/sh/live/9999", "http://localhost"));
    assert.equal(response.status, 404);
  });

  it("GET /sh/live/1381 sets Cache-Control and deduplicates concurrent API calls", async () => {
    let apiCalls = 0;
    globalThis.fetch = (async (input) => {
      const url = String(input);
      if (url.includes("public-api.showroom-cdn.com/gift_ranking/1381")) {
        apiCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return Response.json({
          total_score: 5000,
          ranking_list: [
            {
              room_id: 513585,
              rank: 1,
              score: 5000,
              order_no: 1,
              room: {
                id: 513585,
                name: "HANNA （WHITE SCORPION）",
                url_key: "HANNA_whsp",
                image_url: "https://example.com/hanna.png",
                description: "",
                follower_num: 1000,
                is_live: false,
                is_party: false,
                next_live_schedule: 0,
              },
            },
          ],
        });
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    }) as typeof fetch;

    const responses = await Promise.all([
      router.fetch(new URL("/sh/live/1381", "http://localhost")),
      router.fetch(new URL("/sh/live/1381", "http://localhost")),
      router.fetch(new URL("/sh/live/1381", "http://localhost")),
      router.fetch(new URL("/sh/live/1381", "http://localhost")),
      router.fetch(new URL("/sh/live/1381", "http://localhost")),
    ]);

    assert.equal(apiCalls, 1);
    for (const res of responses) {
      assert.equal(res.status, 200);
      assert.equal(
        res.headers.get("Cache-Control"),
        "public, s-maxage=5, stale-while-revalidate=10",
      );
      const html = await res.text();
      assert.match(html, /Cute/);
      assert.match(html, /HANNA/);
    }
  });
});
