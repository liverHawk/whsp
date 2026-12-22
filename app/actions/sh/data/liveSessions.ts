import type { ShowroomGiftRankingResponse } from "../types.ts";
import { getDbClient } from "./db.ts";

export interface RoomLiveSession {
  readonly id: number;
  readonly eventId: string;
  readonly roomId: number;
  readonly roomName: string;
  readonly startedAt: number;
  readonly endedAt: number | null;
  readonly startScore: number | null;
  readonly endScore: number | null;
}

const DEFAULT_SESSION_LIMIT = 500;
let tableReady: Promise<void> | null = null;

export function resetLiveSessionsTableCache(): void {
  tableReady = null;
}

export function ensureLiveSessionsTable(): Promise<void> {
  if (!tableReady) {
    tableReady = (async () => {
      await getDbClient().batch([
        `CREATE TABLE IF NOT EXISTS room_live_sessions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          event_id TEXT NOT NULL,
          room_id INTEGER NOT NULL,
          room_name TEXT NOT NULL,
          started_at INTEGER NOT NULL,
          ended_at INTEGER,
          start_score INTEGER,
          end_score INTEGER
        )`,
        `CREATE INDEX IF NOT EXISTS idx_room_live_sessions_event_started
          ON room_live_sessions (event_id, started_at)`,
        `CREATE INDEX IF NOT EXISTS idx_room_live_sessions_event_open
          ON room_live_sessions (event_id, ended_at)`,
      ]);
    })().catch((err) => {
      tableReady = null;
      throw err;
    });
  }
  return tableReady;
}

export interface RecordLiveSessionsResult {
  readonly startedCount: number;
  readonly endedCount: number;
}

export async function recordLiveSessions(
  eventId: string,
  data: ShowroomGiftRankingResponse,
  checkedAt = Date.now(),
): Promise<RecordLiveSessionsResult> {
  await ensureLiveSessionsTable();

  const db = getDbClient();
  const openResult = await db.execute({
    sql: `SELECT id, room_id
          FROM room_live_sessions
          WHERE event_id = ? AND ended_at IS NULL`,
    args: [eventId],
  });

  const openByRoomId = new Map<number, number>();
  for (const row of openResult.rows) {
    openByRoomId.set(Number(row.room_id), Number(row.id));
  }

  let startedCount = 0;
  let endedCount = 0;

  for (const item of data.ranking_list) {
    const roomId = item.room_id;
    const isLive = Boolean(item.room.is_live);
    const openSessionId = openByRoomId.get(roomId);

    if (isLive && openSessionId === undefined) {
      await db.execute({
        sql: `INSERT INTO room_live_sessions
              (event_id, room_id, room_name, started_at, ended_at, start_score, end_score)
              VALUES (?, ?, ?, ?, NULL, ?, NULL)`,
        args: [eventId, roomId, item.room.name, checkedAt, item.score],
      });
      startedCount += 1;
    } else if (!isLive && openSessionId !== undefined) {
      await db.execute({
        sql: `UPDATE room_live_sessions
              SET ended_at = ?, end_score = ?
              WHERE id = ? AND ended_at IS NULL`,
        args: [checkedAt, item.score, openSessionId],
      });
      endedCount += 1;
    }
  }

  return { startedCount, endedCount };
}

export interface GetLiveSessionsOptions {
  readonly limit?: number;
}

export async function getLiveSessions(
  eventId: string,
  options: GetLiveSessionsOptions = {},
): Promise<RoomLiveSession[]> {
  await ensureLiveSessionsTable();

  const limit = Math.max(1, Math.min(options.limit ?? DEFAULT_SESSION_LIMIT, 2_000));
  const result = await getDbClient().execute({
    sql: `SELECT id, event_id, room_id, room_name, started_at, ended_at, start_score, end_score
          FROM room_live_sessions
          WHERE event_id = ?
          ORDER BY started_at DESC
          LIMIT ?`,
    args: [eventId, limit],
  });

  return result.rows
    .map((row) => ({
      id: Number(row.id),
      eventId: String(row.event_id),
      roomId: Number(row.room_id),
      roomName: String(row.room_name),
      startedAt: Number(row.started_at),
      endedAt: row.ended_at !== null && row.ended_at !== undefined ? Number(row.ended_at) : null,
      startScore:
        row.start_score !== null && row.start_score !== undefined ? Number(row.start_score) : null,
      endScore:
        row.end_score !== null && row.end_score !== undefined ? Number(row.end_score) : null,
    }))
    .reverse();
}
