import type { ScoreHistorySnapshot, ShowroomGiftRankingResponse } from "../types.ts";
import { fetchCurrentGiftRanking, isValidEventId } from "./currentEvent.ts";
import { recordLiveSessions } from "./liveSessions.ts";
import { getScoreHistory, saveSnapshot } from "./snapshots.ts";

export interface LiveEventSnapshot {
  readonly data: ShowroomGiftRankingResponse;
  readonly history: readonly ScoreHistorySnapshot[];
  readonly fetchedAt: number;
}

export interface LiveEventCacheOptions {
  readonly ttlMs?: number;
  readonly now?: () => number;
  readonly fetchRanking?: (eventId: string) => Promise<ShowroomGiftRankingResponse>;
  readonly save?: (
    eventId: string,
    data: ShowroomGiftRankingResponse,
    fetchedAt: number,
  ) => Promise<boolean>;
  readonly getHistory?: (eventId: string) => Promise<ScoreHistorySnapshot[]>;
  readonly recordSessions?: (
    eventId: string,
    data: ShowroomGiftRankingResponse,
    fetchedAt: number,
  ) => Promise<unknown>;
}

const DEFAULT_TTL_MS = 5_000;
const MAX_CACHE_ENTRIES = 50;

interface CacheEntry {
  readonly value: LiveEventSnapshot;
  readonly expiresAt: number;
}

const valueCache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<LiveEventSnapshot>>();

export function clearLiveEventCache(): void {
  valueCache.clear();
  inFlight.clear();
}

function pruneExpiredCacheEntries(currentTs: number): void {
  for (const [key, entry] of valueCache) {
    if (currentTs >= entry.expiresAt) {
      valueCache.delete(key);
    }
  }
  while (valueCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = valueCache.keys().next().value;
    if (oldestKey === undefined) break;
    valueCache.delete(oldestKey);
  }
}

export async function getLiveEventSnapshot(
  eventId: string,
  options: LiveEventCacheOptions = {},
): Promise<LiveEventSnapshot> {
  if (!isValidEventId(eventId)) {
    throw new Error("Invalid eventId");
  }

  const ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;
  const now = options.now ?? Date.now;
  const fetchRanking = options.fetchRanking ?? fetchCurrentGiftRanking;
  const save = options.save ?? saveSnapshot;
  const getHistory = options.getHistory ?? getScoreHistory;
  const recordSessions = options.recordSessions ?? recordLiveSessions;

  const currentTs = now();
  const cached = valueCache.get(eventId);
  if (cached && currentTs < cached.expiresAt) {
    return cached.value;
  }

  const pending = inFlight.get(eventId);
  if (pending) {
    return pending;
  }

  const promise = (async (): Promise<LiveEventSnapshot> => {
    const data = await fetchRanking(eventId);
    const fetchedAt = now();
    let history: readonly ScoreHistorySnapshot[] = cached?.value.history ?? [];

    try {
      await save(eventId, data, fetchedAt);
      history = await getHistory(eventId);
    } catch (dbErr) {
      console.error("Snapshot DB error:", dbErr instanceof Error ? dbErr.message : String(dbErr));
    }

    try {
      await recordSessions(eventId, data, fetchedAt);
    } catch (sessionErr) {
      console.error(
        "Live session DB error:",
        sessionErr instanceof Error ? sessionErr.message : String(sessionErr),
      );
    }

    const snapshot: LiveEventSnapshot = { data, history, fetchedAt };
    pruneExpiredCacheEntries(fetchedAt);
    valueCache.set(eventId, { value: snapshot, expiresAt: fetchedAt + ttlMs });
    return snapshot;
  })().finally(() => {
    inFlight.delete(eventId);
  });

  inFlight.set(eventId, promise);
  return promise;
}
