import type { ScoreHistorySnapshot, ShowroomGiftRankingResponse } from "../types.ts";

export interface LiveStreamPayload {
  readonly eventId: string;
  readonly fetchedAt: number;
  readonly data: ShowroomGiftRankingResponse;
  readonly history: readonly ScoreHistorySnapshot[];
}

type Listener = (payload: LiveStreamPayload) => void;

const listenersByEvent = new Map<string, Set<Listener>>();

export function subscribeLiveEvent(eventId: string, listener: Listener): () => void {
  let listeners = listenersByEvent.get(eventId);
  if (!listeners) {
    listeners = new Set();
    listenersByEvent.set(eventId, listeners);
  }
  listeners.add(listener);

  return () => {
    const current = listenersByEvent.get(eventId);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      listenersByEvent.delete(eventId);
    }
  };
}

export function publishLiveEvent(eventId: string, payload: LiveStreamPayload): void {
  const listeners = listenersByEvent.get(eventId);
  if (!listeners || listeners.size === 0) return;

  for (const listener of listeners) {
    try {
      listener(payload);
    } catch (err) {
      console.error("Live event listener error:", err instanceof Error ? err.message : String(err));
    }
  }
}

export function toSlimRankingPayload(
  data: ShowroomGiftRankingResponse,
): ShowroomGiftRankingResponse {
  return {
    total_score: data.total_score,
    ranking_list: data.ranking_list.map((item) => ({
      room_id: item.room_id,
      rank: item.rank,
      score: item.score,
      order_no: item.order_no,
      room: {
        id: item.room.id,
        name: item.room.name,
        url_key: item.room.url_key,
        image_url: item.room.image_url,
        description: "",
        follower_num: item.room.follower_num,
        is_live: item.room.is_live,
        is_party: item.room.is_party,
        next_live_schedule: item.room.next_live_schedule,
      },
    })),
  };
}
