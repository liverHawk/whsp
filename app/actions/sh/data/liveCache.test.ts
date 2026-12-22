import * as assert from "remix/assert";
import { beforeEach, describe, it } from "remix/test";

import type { ShowroomGiftRankingResponse } from "../types.ts";
import { clearLiveEventCache, getLiveEventSnapshot } from "./liveCache.ts";

function makeRanking(score: number): ShowroomGiftRankingResponse {
  return {
    total_score: score,
    ranking_list: [
      {
        room_id: 513585,
        rank: 1,
        score,
        order_no: 1,
        room: {
          id: 513585,
          name: "HANNA （WHITE SCORPION）",
          url_key: "HANNA_whsp",
          image_url: "https://static.showroom-live.com/image/room/cover/hanna.png",
          description: "",
          follower_num: 1000,
          is_live: false,
          is_party: false,
          next_live_schedule: 0,
        },
      },
    ],
  };
}

describe("getLiveEventSnapshot", () => {
  beforeEach(() => {
    clearLiveEventCache();
  });

  it("shares a single API/DB call across concurrent requests", async () => {
    let fetchCalls = 0;
    let saveCalls = 0;
    let historyCalls = 0;
    let clock = 1_000_000;

    const options = {
      ttlMs: 5_000,
      now: () => clock,
      fetchRanking: async () => {
        fetchCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return makeRanking(1000);
      },
      save: async () => {
        saveCalls += 1;
        return true;
      },
      getHistory: async () => {
        historyCalls += 1;
        return [{ timestamp: clock, scores: { "513585": 1000 } }];
      },
      recordSessions: async () => undefined,
    };

    const results = await Promise.all([
      getLiveEventSnapshot("1381", options),
      getLiveEventSnapshot("1381", options),
      getLiveEventSnapshot("1381", options),
      getLiveEventSnapshot("1381", options),
      getLiveEventSnapshot("1381", options),
    ]);

    assert.equal(fetchCalls, 1);
    assert.equal(saveCalls, 1);
    assert.equal(historyCalls, 1);
    for (const r of results) {
      assert.equal(r.data.total_score, 1000);
      assert.equal(r.fetchedAt, 1_000_000);
    }
  });

  it("reuses cache within TTL and refetches after TTL expires", async () => {
    let fetchCalls = 0;
    let saveCalls = 0;
    let historyCalls = 0;
    let clock = 1_000_000;

    const options = {
      ttlMs: 5_000,
      now: () => clock,
      fetchRanking: async () => {
        fetchCalls += 1;
        return makeRanking(fetchCalls * 100);
      },
      save: async () => {
        saveCalls += 1;
        return true;
      },
      getHistory: async () => {
        historyCalls += 1;
        return [];
      },
    };

    const first = await getLiveEventSnapshot("1381", options);
    assert.equal(first.data.total_score, 100);

    clock += 4_999;
    const second = await getLiveEventSnapshot("1381", options);
    assert.equal(second.data.total_score, 100);
    assert.equal(fetchCalls, 1);
    assert.equal(saveCalls, 1);
    assert.equal(historyCalls, 1);

    clock += 1; // TTL boundary reached
    const third = await getLiveEventSnapshot("1381", options);
    assert.equal(third.data.total_score, 200);
    assert.equal(fetchCalls, 2);
    assert.equal(saveCalls, 2);
    assert.equal(historyCalls, 2);
  });

  it("caches different eventIds independently", async () => {
    const calledEvents: string[] = [];

    const options = {
      ttlMs: 5_000,
      fetchRanking: async (eventId: string) => {
        calledEvents.push(eventId);
        return makeRanking(eventId === "1381" ? 1000 : 2000);
      },
      save: async () => true,
      getHistory: async () => [],
    };

    const [cute, cool, cuteCached] = await Promise.all([
      getLiveEventSnapshot("1381", options),
      getLiveEventSnapshot("1382", options),
      getLiveEventSnapshot("1381", options),
    ]);

    assert.equal(cute.data.total_score, 1000);
    assert.equal(cool.data.total_score, 2000);
    assert.equal(cuteCached.data.total_score, 1000);
    assert.deepEqual(calledEvents, ["1381", "1382"]);
  });

  it("does not cache failed fetches and allows subsequent retries", async () => {
    let attempts = 0;

    const options = {
      ttlMs: 5_000,
      fetchRanking: async () => {
        attempts += 1;
        if (attempts === 1) {
          throw new Error("temporary network error");
        }
        return makeRanking(3000);
      },
      save: async () => true,
      getHistory: async () => [],
    };

    await assert.rejects(
      () => getLiveEventSnapshot("1381", options),
      /temporary network error/,
    );

    const recovered = await getLiveEventSnapshot("1381", options);
    assert.equal(attempts, 2);
    assert.equal(recovered.data.total_score, 3000);
  });

  it("falls back to empty history when DB fails without failing the response", async () => {
    let fetchCalls = 0;
    let clock = 2_000_000;
    const originalError = console.error;
    console.error = () => {};

    try {
      const options = {
        ttlMs: 5_000,
        now: () => clock,
        fetchRanking: async () => {
          fetchCalls += 1;
          return makeRanking(4200);
        },
        save: async () => {
          throw new Error("DB down");
        },
        getHistory: async () => {
          throw new Error("should not be reached");
        },
      };

      const first = await getLiveEventSnapshot("1381", options);
      assert.equal(first.data.total_score, 4200);
      assert.deepEqual(first.history, []);

      clock += 1_000;
      const second = await getLiveEventSnapshot("1381", options);
      assert.equal(fetchCalls, 1);
      assert.deepEqual(second.history, []);
    } finally {
      console.error = originalError;
    }
  });

  it("rejects invalid eventIds", async () => {
    await assert.rejects(() => getLiveEventSnapshot("../bad"), /Invalid eventId/);
  });

  it("retains previously cached history when DB temporarily fails after TTL", async () => {
    let clock = 3_000_000;
    let shouldFailDb = false;
    const originalError = console.error;
    console.error = () => {};

    try {
      const options = {
        ttlMs: 5_000,
        now: () => clock,
        fetchRanking: async () => makeRanking(shouldFailDb ? 5500 : 5000),
        save: async () => {
          if (shouldFailDb) throw new Error("DB timeout");
          return true;
        },
        getHistory: async () => [{ timestamp: 3_000_000, scores: { "513585": 5000 } }],
      };

      const first = await getLiveEventSnapshot("1381", options);
      assert.equal(first.history.length, 1);

      clock += 6_000;
      shouldFailDb = true;
      const second = await getLiveEventSnapshot("1381", options);
      assert.equal(second.data.total_score, 5500);
      assert.equal(second.history.length, 1);
    } finally {
      console.error = originalError;
    }
  });
});
