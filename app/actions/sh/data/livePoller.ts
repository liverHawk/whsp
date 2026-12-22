import { CURRENT_EVENTS } from "./currentEvent.ts";
import { getLiveEventSnapshot } from "./liveCache.ts";
import { publishLiveEvent, toSlimRankingPayload } from "./liveStream.ts";

export interface LiveEventPollerOptions {
  readonly intervalMs?: number;
  readonly eventIds?: readonly string[];
  readonly runImmediately?: boolean;
  readonly pollEvent?: (eventId: string) => Promise<unknown>;
}

export interface LiveEventPoller {
  stop(): void;
}

const DEFAULT_INTERVAL_MS = 60_000;

export function startLiveEventPoller(options: LiveEventPollerOptions = {}): LiveEventPoller {
  const intervalMs = options.intervalMs ?? DEFAULT_INTERVAL_MS;
  const eventIds = options.eventIds ?? CURRENT_EVENTS.map((event) => event.eventId);
  const runImmediately = options.runImmediately ?? true;
  const pollEvent =
    options.pollEvent ??
    (async (eventId) => {
      const snapshot = await getLiveEventSnapshot(eventId);
      publishLiveEvent(eventId, {
        eventId,
        fetchedAt: snapshot.fetchedAt,
        data: toSlimRankingPayload(snapshot.data),
        history: snapshot.history,
      });
    });

  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const scheduleNext = () => {
    if (stopped) return;
    timer = setTimeout(() => {
      void runOnce();
    }, intervalMs);
    timer.unref?.();
  };

  const runOnce = async () => {
    for (const eventId of eventIds) {
      if (stopped) return;
      try {
        await pollEvent(eventId);
      } catch (err) {
        console.error(
          `Live poller error (${eventId}):`,
          err instanceof Error ? err.message : String(err),
        );
      }
    }
    scheduleNext();
  };

  if (runImmediately) {
    void runOnce();
  } else {
    scheduleNext();
  }

  return {
    stop() {
      stopped = true;
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    },
  };
}
