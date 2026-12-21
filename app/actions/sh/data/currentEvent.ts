import type { ShowroomGiftRankingResponse } from "../types.ts";

export interface CurrentEvent {
  readonly eventId: string;
  readonly label: string;
  readonly title: string;
}

export const CURRENT_EVENTS: readonly CurrentEvent[] = [
  {
    eventId: "1381",
    label: "Cute",
    title: "W Queen決定戦！",
  },
  {
    eventId: "1382",
    label: "Cool",
    title: "W Queen決定戦！",
  },
];

export function getCurrentEvent(eventId: string): CurrentEvent | undefined {
  return CURRENT_EVENTS.find((event) => event.eventId === eventId);
}

export async function fetchCurrentGiftRanking(
  eventId: string,
): Promise<ShowroomGiftRankingResponse> {
  const url = new URL(`https://public-api.showroom-cdn.com/gift_ranking/${eventId}`);
  url.searchParams.set("limit", "500");
  url.searchParams.set("_t", String(Date.now()));

  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });

  if (!res.ok) {
    throw new Error(`SHOWROOM API error: ${res.status}`);
  }

  return (await res.json()) as ShowroomGiftRankingResponse;
}