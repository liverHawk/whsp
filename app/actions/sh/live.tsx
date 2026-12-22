import type { Handle } from "remix/component";
import { routes } from "../../routes.ts";
import { Document } from "../document.tsx";
import { CURRENT_EVENTS, type CurrentEvent } from "./data/currentEvent.ts";
import { toSlimRankingPayload } from "./data/liveStream.ts";
import { LiveRankingBoard } from "./public/LiveRankingBoard.tsx";
import type { ScoreHistorySnapshot, ShowroomGiftRankingResponse } from "./types.ts";

export function LivePage(
  handle: Handle<{
    event: CurrentEvent;
    data: ShowroomGiftRankingResponse;
    history: readonly ScoreHistorySnapshot[];
    fetchedAt: number;
  }>,
) {
  return () => {
    const { event, data, history, fetchedAt } = handle.props;
    const pageTitle = `${event.title}（${event.label}）`;
    const eventLinks = CURRENT_EVENTS.map((item) => ({
      eventId: item.eventId,
      label: item.label,
      href: routes.sh.liveEvent.href({ eventId: item.eventId }),
    }));

    return (
      <Document
        title={`${pageTitle} | SHOWROOM ライブランキング`}
        description={`${pageTitle} のリアルタイムランキングとスコア推移（1分おき自動更新）`}
        ogUrl={routes.sh.liveEvent.href({ eventId: event.eventId })}
        head={<link rel="stylesheet" href="/sh/app.css" />}
      >
        <LiveRankingBoard
          key={event.eventId}
          eventId={event.eventId}
          eventLabel={event.label}
          pageTitle={pageTitle}
          indexHref={routes.sh.index.href()}
          streamHref={routes.sh.liveEventStream.href({ eventId: event.eventId })}
          eventLinks={eventLinks}
          initialData={toSlimRankingPayload(data)}
          initialHistory={history}
          initialFetchedAt={fetchedAt}
        />
      </Document>
    );
  };
}