import type { ShowroomGiftRankingResponse, ShowroomRankingItem } from "../types.ts";

export interface CurrentEvent {
  readonly eventId: string;
  readonly label: string;
  readonly title: string;
}

const EVENT_ID_PATTERN = /^\d+$/;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024; // 2 MiB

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

export function isValidEventId(eventId: string): boolean {
  return EVENT_ID_PATTERN.test(eventId);
}

export function getCurrentEvent(eventId: string): CurrentEvent | undefined {
  return CURRENT_EVENTS.find((event) => event.eventId === eventId);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function validateRankingItem(value: unknown): ShowroomRankingItem | null {
  if (!isPlainObject(value) || !isPlainObject(value.room)) {
    return null;
  }
  const room = value.room;
  if (
    !isFiniteNumber(value.room_id) ||
    !isFiniteNumber(value.rank) ||
    !isFiniteNumber(value.score) ||
    typeof room.name !== "string"
  ) {
    return null;
  }
  return {
    room_id: value.room_id,
    rank: value.rank,
    score: value.score,
    order_no: isFiniteNumber(value.order_no) ? value.order_no : value.rank,
    room: {
      id: isFiniteNumber(room.id) ? room.id : value.room_id,
      name: room.name,
      url_key: typeof room.url_key === "string" ? room.url_key : "",
      image_url: typeof room.image_url === "string" ? room.image_url : "",
      description: typeof room.description === "string" ? room.description : "",
      follower_num: isFiniteNumber(room.follower_num) ? room.follower_num : 0,
      is_live: Boolean(room.is_live),
      is_party: Boolean(room.is_party),
      next_live_schedule: isFiniteNumber(room.next_live_schedule) ? room.next_live_schedule : 0,
    },
  };
}

function validateGiftRankingResponse(raw: unknown): ShowroomGiftRankingResponse {
  if (!isPlainObject(raw) || !isFiniteNumber(raw.total_score) || !Array.isArray(raw.ranking_list)) {
    throw new Error("SHOWROOM API returned an unexpected payload");
  }

  const rankingList: ShowroomRankingItem[] = [];
  for (const item of raw.ranking_list) {
    const validated = validateRankingItem(item);
    if (validated) {
      rankingList.push(validated);
    }
  }

  return {
    total_score: raw.total_score,
    ranking_list: rankingList,
  };
}

async function readResponseTextWithLimit(res: Response, maxBytes: number): Promise<string> {
  const contentLength = res.headers.get("content-length");
  if (contentLength) {
    const length = Number.parseInt(contentLength, 10);
    if (Number.isFinite(length) && length > maxBytes) {
      throw new Error("SHOWROOM API response exceeded size limit");
    }
  }

  if (!res.body) {
    const text = await res.text();
    if (new TextEncoder().encode(text).byteLength > maxBytes) {
      throw new Error("SHOWROOM API response exceeded size limit");
    }
    return text;
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      throw new Error("SHOWROOM API response exceeded size limit");
    }
    chunks.push(value);
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder().decode(merged);
}

export async function fetchCurrentGiftRanking(
  eventId: string,
): Promise<ShowroomGiftRankingResponse> {
  if (!isValidEventId(eventId)) {
    throw new Error("Invalid eventId");
  }

  const url = new URL(
    `https://public-api.showroom-cdn.com/gift_ranking/${encodeURIComponent(eventId)}`,
  );
  url.searchParams.set("limit", "500");
  url.searchParams.set("_t", String(Date.now()));

  const res = await fetch(url, {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });

  if (!res.ok) {
    throw new Error(`SHOWROOM API error: ${res.status}`);
  }

  const text = await readResponseTextWithLimit(res, MAX_RESPONSE_BYTES);
  const parsed: unknown = JSON.parse(text);
  return validateGiftRankingResponse(parsed);
}