import { createController } from "remix/router";

import { CURRENT_EVENTS, getCurrentEvent } from "./data/currentEvent.ts";
import { getLiveEventSnapshot } from "./data/liveCache.ts";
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
