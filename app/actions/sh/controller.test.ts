import * as assert from "remix/assert";
import { afterEach, beforeEach, describe, it } from "remix/test";

import { router } from "../../router.ts";
import { resetDbClient } from "./data/db.ts";
import { clearLiveEventCache } from "./data/liveCache.ts";
import { resetLiveSessionsTableCache } from "./data/liveSessions.ts";
import { resetSnapshotsTableCache } from "./data/snapshots.ts";

describe("sh controller", () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env.TURSO_DATABASE_URL;
  const originalToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    clearLiveEventCache();
    resetDbClient();
    resetSnapshotsTableCache();
    resetLiveSessionsTableCache();
    process.env.TURSO_DATABASE_URL = ":memory:";
    delete process.env.TURSO_AUTH_TOKEN;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearLiveEventCache();
    resetDbClient();
    resetSnapshotsTableCache();
    resetLiveSessionsTableCache();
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
                image_url: "https://static.showroom-live.com/image/room/cover/hanna.png",
                description: "SECRET_SHOULD_NOT_BE_IN_HYDRATION_PAYLOAD",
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
      assert.equal(res.headers.get("X-Content-Type-Options"), "nosniff");
      assert.equal(res.headers.get("X-Frame-Options"), "DENY");
      assert.equal(res.headers.get("Referrer-Policy"), "strict-origin-when-cross-origin");
      const html = await res.text();
      assert.match(html, /Cute/);
      assert.match(html, /HANNA/);
      assert.match(html, /現在順位: 1位/);
      assert.match(html, /現在スコア/);
      assert.equal(html.includes("SECRET_SHOULD_NOT_BE_IN_HYDRATION_PAYLOAD"), false);
      assert.match(html, /https:\/\/static\.showroom-live\.com\/image\/room\/cover\/hanna\.png/);
    }

    // Subsequent request within TTL reuses cache without another API call
    const cachedRes = await router.fetch(new URL("/sh/live/1381", "http://localhost"));
    assert.equal(cachedRes.status, 200);
    assert.equal(apiCalls, 1);
  });

  it("GET /sh renders index with Cute, Cool, and archive links", async () => {
    const response = await router.fetch(new URL("/sh", "http://localhost"));
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /\/sh\/live\/1381/);
    assert.match(html, /\/sh\/live\/1382/);
    assert.match(html, /\/sh\/2026-09/);
    assert.match(html, /Cute/);
    assert.match(html, /Cool/);
  });

  it("GET /sh/live/1382 renders Cool event with Cache-Control", async () => {
    globalThis.fetch = (async (input) => {
      const url = String(input);
      if (url.includes("public-api.showroom-cdn.com/gift_ranking/1382")) {
        return Response.json({
          total_score: 17427,
          ranking_list: [
            {
              room_id: 513587,
              rank: 1,
              score: 17144,
              order_no: 1,
              room: {
                id: 513587,
                name: "NATSU （WHITE SCORPION）",
                url_key: "NATSU_whsp",
                image_url: "https://example.com/natsu.png",
                description: "",
                follower_num: 3000,
                is_live: true,
                is_party: false,
                next_live_schedule: 0,
              },
            },
          ],
        });
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    }) as typeof fetch;

    const response = await router.fetch(new URL("/sh/live/1382", "http://localhost"));
    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("Cache-Control"),
      "public, s-maxage=5, stale-while-revalidate=10",
    );
    const html = await response.text();
    assert.match(html, /Cool/);
    assert.match(html, /NATSU/);
  });

  it("GET /sh/live/1381 handles empty ranking_list and missing TURSO_DATABASE_URL", async () => {
    delete process.env.TURSO_DATABASE_URL;
    const originalError = console.error;
    console.error = () => {};

    try {
      globalThis.fetch = (async () =>
        Response.json({ total_score: 0, ranking_list: [] })) as unknown as typeof fetch;

      const response = await router.fetch(new URL("/sh/live/1381", "http://localhost"));
      assert.equal(response.status, 200);
      const html = await response.text();
      assert.match(html, /Cute/);
      assert.match(html, /0<span class="sh-stat-unit">ルーム<\/span>/);
    } finally {
      console.error = originalError;
    }
  });

  it("GET /sh/live/1381 returns 502 when upstream SHOWROOM API fails", async () => {
    const originalError = console.error;
    console.error = () => {};

    try {
      globalThis.fetch = (async () =>
        new Response("Upstream Error", { status: 500 })) as unknown as typeof fetch;

      const response = await router.fetch(new URL("/sh/live/1381", "http://localhost"));
      assert.equal(response.status, 502);
    } finally {
      console.error = originalError;
    }
  });

  it("GET /sh/2026-09 and /sh/2026-11 render archive labels and unknown season returns 404", async () => {
    const archiveRes = await router.fetch(new URL("/sh/2026-09", "http://localhost"));
    assert.equal(archiveRes.status, 200);
    const html = await archiveRes.text();
    assert.match(html, /最終順位: 1位 確定/);
    assert.match(html, /最終確定スコア/);

    const archiveNovRes = await router.fetch(new URL("/sh/2026-11", "http://localhost"));
    assert.equal(archiveNovRes.status, 200);
    const novHtml = await archiveNovRes.text();
    assert.match(novHtml, /SHOWROOM13周年キャンペーン/);
    assert.match(novHtml, /2026\/11\/25\(水\) 21:59/);
    assert.match(novHtml, /ALLY/);

    const missingRes = await router.fetch(new URL("/sh/unknown-season", "http://localhost"));
    assert.equal(missingRes.status, 404);
  });

  it("GET /sh/live/:eventId/stream returns SSE headers and sends initial update event", async () => {
    globalThis.fetch = (async () =>
      Response.json({
        total_score: 1234,
        ranking_list: [
          {
            room_id: 513585,
            rank: 1,
            score: 1234,
            order_no: 1,
            room: {
              id: 513585,
              name: "HANNA （WHITE SCORPION）",
              url_key: "HANNA_whsp",
              image_url: "https://static.showroom-live.com/image/room/cover/hanna.png",
              description: "OMITTED_FROM_SSE",
              follower_num: 1000,
              is_live: true,
              is_party: false,
              next_live_schedule: 0,
            },
          },
        ],
      })) as unknown as typeof fetch;

    const controller = new AbortController();
    const res = await router.fetch(
      new Request("http://localhost/sh/live/1381/stream", { signal: controller.signal }),
    );
    assert.equal(res.status, 200);
    assert.match(res.headers.get("Content-Type") ?? "", /text\/event-stream/);
    assert.match(res.headers.get("Cache-Control") ?? "", /no-store/);

    const reader = res.body!.getReader();
    const { value } = await reader.read();
    const chunk = new TextDecoder().decode(value);
    assert.match(chunk, /event: update/);
    assert.match(chunk, /"total_score":1234/);
    assert.equal(chunk.includes("OMITTED_FROM_SSE"), false);

    controller.abort();
    await reader.cancel().catch(() => {});

    const badRes = await router.fetch(new URL("/sh/live/9999/stream", "http://localhost"));
    assert.equal(badRes.status, 404);
  });
});
