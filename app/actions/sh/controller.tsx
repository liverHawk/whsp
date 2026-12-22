import { createController } from "remix/router";

import { CURRENT_EVENTS, getCurrentEvent } from "./data/currentEvent.ts";
import { getLiveEventSnapshot } from "./data/liveCache.ts";
import {
  subscribeLiveEvent,
  toSlimRankingPayload,
  type LiveStreamPayload,
} from "./data/liveStream.ts";
import { LivePage } from "./live.tsx";
import { routes } from "../../routes.ts";
import { getShArchive } from "./data/archives.ts";
import { IndexPage } from "./index.tsx";
import { ShowPage } from "./show.tsx";


export default createController(routes.sh, {
  actions: {
    index(context) {
      return context.render(<IndexPage />);
    },
    show(context) {
      let { season } = context.params;
      let archive = getShArchive(season);

      if (!archive) {
        return new Response("Archive not found", { status: 404 });
      }

      return context.render(<ShowPage archive={archive} />);
    },
    live() {
      const defaultEvent = CURRENT_EVENTS[0];
      return new Response(null, {
        status: 302,
        headers: {
          Location: routes.sh.liveEvent.href({ eventId: defaultEvent.eventId }),
        },
      });
    },
    liveEventStream(context) {
      const { eventId } = context.params;
      const event = getCurrentEvent(eventId);

      if (!event) {
        return new Response("Event not found", { status: 404 });
      }

      const encoder = new TextEncoder();
      let unsubscribe: (() => void) | null = null;
      let keepAliveTimer: ReturnType<typeof setInterval> | null = null;
      let closed = false;

      const cleanup = () => {
        if (closed) return;
        closed = true;
        if (unsubscribe) {
          unsubscribe();
          unsubscribe = null;
        }
        if (keepAliveTimer !== null) {
          clearInterval(keepAliveTimer);
          keepAliveTimer = null;
        }
      };

      const formatEvent = (payload: LiveStreamPayload): Uint8Array => {
        const safeJson = JSON.stringify(payload);
        return encoder.encode(`event: update\ndata: ${safeJson}\n\n`);
      };

      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          const send = (chunk: Uint8Array) => {
            if (closed) return;
            try {
              controller.enqueue(chunk);
            } catch {
              cleanup();
            }
          };

          // Push current cached snapshot shortly after connecting.
          void getLiveEventSnapshot(event.eventId)
            .then((snapshot) => {
              send(
                formatEvent({
                  eventId: event.eventId,
                  fetchedAt: snapshot.fetchedAt,
                  data: toSlimRankingPayload(snapshot.data),
                  history: snapshot.history,
                }),
              );
            })
            .catch((err) => {
              console.error(
                "SSE initial snapshot error:",
                err instanceof Error ? err.message : String(err),
              );
            });

          unsubscribe = subscribeLiveEvent(event.eventId, (payload) => {
            send(formatEvent(payload));
          });

          keepAliveTimer = setInterval(() => {
            send(encoder.encode(": keepalive\n\n"));
          }, 20_000);
          keepAliveTimer.unref?.();

          context.request.signal.addEventListener("abort", () => {
            cleanup();
            try {
              controller.close();
            } catch {
              // already closed
            }
          });
        },
        cancel() {
          cleanup();
        },
      });

      return new Response(stream, {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-store, no-cache, must-revalidate, no-transform",
          Connection: "keep-alive",
          "X-Accel-Buffering": "no",
        },
      });
    },
    async liveEvent(context) {
      const { eventId } = context.params;
      const event = getCurrentEvent(eventId);

      if (!event) {
        return new Response("Event not found", { status: 404 });
      }

      try {
        const snapshot = await getLiveEventSnapshot(event.eventId);
        const response = await context.render(
          <LivePage
            event={event}
            data={snapshot.data}
            history={snapshot.history}
            fetchedAt={snapshot.fetchedAt}
          />,
        );
        response.headers.set(
          "Cache-Control",
          "public, s-maxage=5, stale-while-revalidate=10",
        );
        return response;
      } catch (err) {
        console.error(
          "Failed to load live ranking:",
          err instanceof Error ? err.message : String(err),
        );
        return new Response("Failed to fetch ranking", { status: 502 });
      }
    },
  },
});
