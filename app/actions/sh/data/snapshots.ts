import type { ScoreHistorySnapshot, ShowroomGiftRankingResponse } from "../types.ts";
import { getDbClient } from "./db.ts";

const DEFAULT_HISTORY_LIMIT = 1_000;
let tableReady: Promise<void> | null = null;

export function resetSnapshotsTableCache(): void {
  tableReady = null;
}

export function ensureSnapshotsTable(): Promise<void> {
  if (!tableReady) {
    tableReady = (async () => {
      await getDbClient().batch([
        `CREATE TABLE IF NOT EXISTS showroom_snapshots (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          event_id TEXT NOT NULL,
          captured_at INTEGER NOT NULL,
          total_score INTEGER NOT NULL,
          scores TEXT NOT NULL,
          names TEXT,
          ranks TEXT
        )`,
        `CREATE INDEX IF NOT EXISTS idx_showroom_snapshots_event_time
          ON showroom_snapshots (event_id, captured_at)`,
      ]);
    })().catch((err) => {
      tableReady = null;
      throw err;
    });
  }
  return tableReady;
}

function parseScoreRecord(raw: unknown): Record<string, number> | null {
  if (typeof raw !== "string" || raw.length === 0) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return null;
    }

    const clean: Record<string, number> = Object.create(null) as Record<string, number>;
    for (const [key, value] of Object.entries(parsed)) {
      if (key === "__proto__" || key === "constructor" || key === "prototype") {
        continue;
      }
      if (typeof value === "number" && Number.isFinite(value)) {
        clean[key] = value;
      }
    }
    return { ...clean };
  } catch {
    return null;
  }
}

export async function saveSnapshot(
  eventId: string,
  data: ShowroomGiftRankingResponse,
  capturedAt = Date.now(),
): Promise<boolean> {
  await ensureSnapshotsTable();

  const scores: Record<string, number> = {};
  const names: Record<string, string> = {};
  const ranks: Record<string, number> = {};

  for (const item of data.ranking_list) {
    const key = String(item.room_id);
    scores[key] = item.score;
    names[key] = item.room.name;
    ranks[key] = item.rank;
  }

  const scoresJson = JSON.stringify(scores);
  const namesJson = JSON.stringify(names);
  const ranksJson = JSON.stringify(ranks);

  // Fast-path read before acquiring a write transaction when scores are unchanged.
  const latestRead = await getDbClient().execute({
    sql: `SELECT scores FROM showroom_snapshots
          WHERE event_id = ?
          ORDER BY captured_at DESC
          LIMIT 1`,
    args: [eventId],
  });
  const latestScores = latestRead.rows[0]?.scores;
  if (latestScores !== undefined && String(latestScores) === scoresJson) {
    return false;
  }

  const tx = await getDbClient().transaction("write");
  try {
    const prev = await tx.execute({
      sql: `SELECT scores FROM showroom_snapshots
            WHERE event_id = ?
            ORDER BY captured_at DESC
            LIMIT 1`,
      args: [eventId],
    });

    const prevScores = prev.rows[0]?.scores;
    if (prevScores !== undefined && String(prevScores) === scoresJson) {
      await tx.commit();
      return false;
    }

    await tx.execute({
      sql: `INSERT INTO showroom_snapshots
            (event_id, captured_at, total_score, scores, names, ranks)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: [eventId, capturedAt, data.total_score, scoresJson, namesJson, ranksJson],
    });

    await tx.commit();
    return true;
  } finally {
    tx.close();
  }
}

export interface GetScoreHistoryOptions {
  readonly limit?: number;
  readonly sinceTimestamp?: number;
}

export async function getScoreHistory(
  eventId: string,
  options: GetScoreHistoryOptions = {},
): Promise<ScoreHistorySnapshot[]> {
  await ensureSnapshotsTable();

  const limit = Math.max(1, Math.min(options.limit ?? DEFAULT_HISTORY_LIMIT, 5_000));
  const result =
    typeof options.sinceTimestamp === "number" && Number.isFinite(options.sinceTimestamp)
      ? await getDbClient().execute({
          sql: `SELECT captured_at, scores
                FROM showroom_snapshots
                WHERE event_id = ? AND captured_at >= ?
                ORDER BY captured_at DESC
                LIMIT ?`,
          args: [eventId, options.sinceTimestamp, limit],
        })
      : await getDbClient().execute({
          sql: `SELECT captured_at, scores
                FROM showroom_snapshots
                WHERE event_id = ?
                ORDER BY captured_at DESC
                LIMIT ?`,
          args: [eventId, limit],
        });

  const snapshots: ScoreHistorySnapshot[] = [];
  for (const row of result.rows) {
    const timestamp = Number(row.captured_at);
    const scores = parseScoreRecord(row.scores);
    if (!Number.isFinite(timestamp) || !scores) {
      continue;
    }
    snapshots.push({ timestamp, scores });
  }

  // Reverse so callers receive snapshots sorted ascending by captured_at.
  return snapshots.reverse();
}