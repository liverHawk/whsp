import * as assert from "remix/assert";
import { afterEach, beforeEach, describe, it } from "remix/test";

import type { ShowroomGiftRankingResponse } from "../types.ts";
import { resetDbClient } from "./db.ts";
import {
  getLiveSessions,
  recordLiveSessions,
  resetLiveSessionsTableCache,
} from "./liveSessions.ts";

function makeRanking(isLive: boolean, score: number): ShowroomGiftRankingResponse {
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
          is_live: isLive,
          is_party: false,
          next_live_schedule: 0,
        },
      },
    ],
  };
}

describe("liveSessions (SQLite in-memory)", () => {
  const originalUrl = process.env.TURSO_DATABASE_URL;
  const originalToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    resetDbClient();
    resetLiveSessionsTableCache();
    process.env.TURSO_DATABASE_URL = ":memory:";
    delete process.env.TURSO_AUTH_TOKEN;
  });

  afterEach(() => {
    resetDbClient();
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

  it("tracks start, ongoing, end, and subsequent live sessions", async () => {
    const idle = await recordLiveSessions("1381", makeRanking(false, 100), 1_000);
    assert.deepEqual(idle, { startedCount: 0, endedCount: 0 });

    const start1 = await recordLiveSessions("1381", makeRanking(true, 100), 2_000);
    assert.deepEqual(start1, { startedCount: 1, endedCount: 0 });

    // Still live: should not create a duplicate row
    const stillLive = await recordLiveSessions("1381", makeRanking(true, 350), 3_000);
    assert.deepEqual(stillLive, { startedCount: 0, endedCount: 0 });

    const end1 = await recordLiveSessions("1381", makeRanking(false, 500), 4_000);
    assert.deepEqual(end1, { startedCount: 0, endedCount: 1 });

    // Second live stream later
    const start2 = await recordLiveSessions("1381", makeRanking(true, 600), 5_000);
    assert.deepEqual(start2, { startedCount: 1, endedCount: 0 });

    const sessions = await getLiveSessions("1381");
    assert.equal(sessions.length, 2);
    assert.equal(sessions[0].startedAt, 2_000);
    assert.equal(sessions[0].endedAt, 4_000);
    assert.equal(sessions[0].startScore, 100);
    assert.equal(sessions[0].endScore, 500);
    assert.equal(sessions[1].startedAt, 5_000);
    assert.equal(sessions[1].endedAt, null);
    assert.equal(sessions[1].startScore, 600);
    assert.equal(sessions[1].endScore, null);
  });

  it("keeps live sessions separated by event_id", async () => {
    await recordLiveSessions("1381", makeRanking(true, 100), 1_000);
    await recordLiveSessions("1382", makeRanking(true, 200), 2_000);

    const cute = await getLiveSessions("1381");
    const cool = await getLiveSessions("1382");
    assert.equal(cute.length, 1);
    assert.equal(cute[0].startScore, 100);
    assert.equal(cool.length, 1);
    assert.equal(cool[0].startScore, 200);
  });
});
