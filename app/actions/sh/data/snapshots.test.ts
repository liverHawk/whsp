import * as assert from "remix/assert";
import { afterEach, beforeEach, describe, it } from "remix/test";

import type { ShowroomGiftRankingResponse } from "../types.ts";
import { getDbClient, resetDbClient } from "./db.ts";
import {
  ensureSnapshotsTable,
  getScoreHistory,
  resetSnapshotsTableCache,
  saveSnapshot,
} from "./snapshots.ts";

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

  it("skips duplicate inserts when scores are unchanged, updates last_checked_at, and inserts when changed", async () => {
    const first = await saveSnapshot("1381", makeRanking(1000), 1_000);
    const dup = await saveSnapshot("1381", makeRanking(1000), 181_000);
    const changed = await saveSnapshot("1381", makeRanking(1500), 241_000);

    assert.equal(first, true);
    assert.equal(dup, false);
    assert.equal(changed, true);

    const history = await getScoreHistory("1381");
    assert.equal(history.length, 2);
    assert.equal(history[0].timestamp, 1_000);
    assert.equal(history[0].lastCheckedTimestamp, 181_000);
    assert.equal(history[0].unchangedMinutes, 3);
    assert.equal(history[0].scores["513585"], 1000);
    assert.equal(history[1].timestamp, 241_000);
    assert.equal(history[1].lastCheckedTimestamp, 241_000);
    assert.equal(history[1].unchangedMinutes, 1);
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

  it("returns history sorted ascending by captured_at even if inserted out of order", async () => {
    await saveSnapshot("1381", makeRanking(3000), 3_000);
    await saveSnapshot("1381", makeRanking(1000), 1_000);
    await saveSnapshot("1381", makeRanking(2000), 2_000);

    const history = await getScoreHistory("1381");
    assert.deepEqual(
      history.map((h) => h.timestamp),
      [1_000, 2_000, 3_000],
    );
    assert.deepEqual(
      history.map((h) => h.scores["513585"]),
      [1000, 2000, 3000],
    );
  });

  it("skips duplicate insert when ranking_list order changes but scores are identical", async () => {
    const roomA = makeRanking(1000).ranking_list[0];
    const roomB = {
      ...roomA,
      room_id: 513586,
      rank: 2,
      score: 1000,
      order_no: 2,
      room: { ...roomA.room, id: 513586, name: "MOMO （WHITE SCORPION）" },
    };

    const first = await saveSnapshot(
      "1381",
      { total_score: 2000, ranking_list: [roomA, roomB] },
      1_000,
    );
    const reordered = await saveSnapshot(
      "1381",
      { total_score: 2000, ranking_list: [roomB, roomA] },
      2_000,
    );

    assert.equal(first, true);
    assert.equal(reordered, false);
    const history = await getScoreHistory("1381");
    assert.equal(history.length, 1);
  });

  it("handles empty ranking_list without throwing", async () => {
    const saved = await saveSnapshot("1381", { total_score: 0, ranking_list: [] }, 1_000);
    assert.equal(saved, true);

    const history = await getScoreHistory("1381");
    assert.equal(history.length, 1);
    assert.deepEqual(history[0].scores, {});
  });

  it("retries ensureSnapshotsTable after an initial failure", async () => {
    resetDbClient();
    resetSnapshotsTableCache();
    delete process.env.TURSO_DATABASE_URL;

    await assert.rejects(() => ensureSnapshotsTable(), /TURSO_DATABASE_URL is not set/);

    process.env.TURSO_DATABASE_URL = ":memory:";
    await ensureSnapshotsTable();
    const saved = await saveSnapshot("1381", makeRanking(500), 1_000);
    assert.equal(saved, true);
  });

  it("skips corrupted score rows and enforces limit/sinceTimestamp", async () => {
    await saveSnapshot("1381", makeRanking(100), 1_000);
    await saveSnapshot("1381", makeRanking(200), 2_000);
    await saveSnapshot("1381", makeRanking(300), 3_000);

    await getDbClient().execute({
      sql: `INSERT INTO showroom_snapshots
            (event_id, captured_at, total_score, scores, names, ranks)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: ["1381", 2_500, 0, "{broken-json", null, null],
    });

    const filtered = await getScoreHistory("1381", { sinceTimestamp: 2_000, limit: 10 });
    assert.deepEqual(
      filtered.map((h) => h.timestamp),
      [2_000, 3_000],
    );

    const limited = await getScoreHistory("1381", { limit: 1 });
    assert.deepEqual(
      limited.map((h) => h.timestamp),
      [3_000],
    );
  });
});
