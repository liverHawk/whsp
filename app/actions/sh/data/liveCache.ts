import type { ScoreHistorySnapshot, ShowroomGiftRankingResponse } from "../types.ts";
import { fetchCurrentGiftRanking } from "./currentEvent.ts";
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
}

const DEFAULT_TTL_MS = 5_000;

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

export async function getLiveEventSnapshot(
  eventId: string,
  options: LiveEventCacheOptions = {},
): Promise<LiveEventSnapshot> {
  const ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;
  const now = options.now ?? Date.now;
  const fetchRanking = options.fetchRanking ?? fetchCurrentGiftRanking;
  const save = options.save ?? saveSnapshot;
  const getHistory = options.getHistory ?? getScoreHistory;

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
    let history: ScoreHistorySnapshot[] = [];

    try {
      await save(eventId, data, fetchedAt);
      history = await getHistory(eventId);
    } catch (dbErr) {
      console.error("Snapshot DB error:", dbErr);
    }

    const snapshot: LiveEventSnapshot = { data, history, fetchedAt };
    valueCache.set(eventId, { value: snapshot, expiresAt: fetchedAt + ttlMs });
    return snapshot;
  })().finally(() => {
    inFlight.delete(eventId);
  });

  inFlight.set(eventId, promise);
  return promise;
}
