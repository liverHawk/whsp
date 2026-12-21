import type { ScoreHistorySnapshot, ShowroomGiftRankingResponse } from "../types.ts";
import { getDbClient } from "./db.ts";

let tableReady: Promise<void> | null = null;

export function resetSnapshotsTableCache(): void {
  tableReady = null;
}

export function ensureSnapshotsTable(): Promise<void> {
  if (!tableReady) {
    tableReady = getDbClient()
      .batch([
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
      ])
      .then(() => undefined)
      .catch((err) => {
        tableReady = null;
        throw err;
      });
  }
  return tableReady;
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

export async function getScoreHistory(eventId: string): Promise<ScoreHistorySnapshot[]> {
  await ensureSnapshotsTable();

  const result = await getDbClient().execute({
    sql: `SELECT captured_at, scores, names, ranks
          FROM showroom_snapshots
          WHERE event_id = ?
          ORDER BY captured_at ASC`,
    args: [eventId],
  });

  return result.rows.map((row) => ({
    timestamp: Number(row.captured_at),
    scores: JSON.parse(String(row.scores)) as Readonly<Record<string, number>>,
    names: row.names
      ? (JSON.parse(String(row.names)) as Readonly<Record<string, string>>)
      : undefined,
    ranks: row.ranks
      ? (JSON.parse(String(row.ranks)) as Readonly<Record<string, number>>)
      : undefined,
  }));
}