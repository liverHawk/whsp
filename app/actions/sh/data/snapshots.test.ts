import * as assert from "remix/assert";
import { afterEach, beforeEach, describe, it } from "remix/test";

import type { ShowroomGiftRankingResponse } from "../types.ts";
import { resetDbClient } from "./db.ts";
import { getScoreHistory, resetSnapshotsTableCache, saveSnapshot } from "./snapshots.ts";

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
          image_url: "https://example.com/hanna.png",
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

describe("snapshots (SQLite in-memory)", () => {
  const originalUrl = process.env.TURSO_DATABASE_URL;
  const originalToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    resetDbClient();
    resetSnapshotsTableCache();
    process.env.TURSO_DATABASE_URL = ":memory:";
    delete process.env.TURSO_AUTH_TOKEN;
  });

  afterEach(() => {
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

  it("skips duplicate inserts when scores are unchanged and inserts when changed", async () => {
    const first = await saveSnapshot("1381", makeRanking(1000), 1_000);
    const dup = await saveSnapshot("1381", makeRanking(1000), 2_000);
    const changed = await saveSnapshot("1381", makeRanking(1500), 3_000);

    assert.equal(first, true);
    assert.equal(dup, false);
    assert.equal(changed, true);

    const history = await getScoreHistory("1381");
    assert.equal(history.length, 2);
    assert.equal(history[0].timestamp, 1_000);
    assert.equal(history[0].scores["513585"], 1000);
    assert.equal(history[1].timestamp, 3_000);
    assert.equal(history[1].scores["513585"], 1500);
  });

  it("keeps snapshots separated by event_id", async () => {
    await saveSnapshot("1381", makeRanking(1000), 1_000);
    await saveSnapshot("1382", makeRanking(2000), 1_000);

    const cuteHistory = await getScoreHistory("1381");
    const coolHistory = await getScoreHistory("1382");

    assert.equal(cuteHistory.length, 1);
    assert.equal(cuteHistory[0].scores["513585"], 1000);
    assert.equal(coolHistory.length, 1);
    assert.equal(coolHistory[0].scores["513585"], 2000);
  });
});
