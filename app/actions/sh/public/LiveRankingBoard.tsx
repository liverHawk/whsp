import { clientEntry, type Handle } from "remix/component";
import type { ScoreHistorySnapshot, ShowroomGiftRankingResponse } from "../types.ts";
import { RankList } from "../ui/RankList.tsx";
import { ResultPanel } from "../ui/Result.tsx";
import { ScoreTrendChartView } from "./ScoreTrendChart.tsx";

export interface LiveRankingBoardProps {
  eventId: string;
  eventLabel: string;
  pageTitle: string;
  indexHref: string;
  streamHref: string;
  eventLinks: readonly { readonly eventId: string; readonly label: string; readonly href: string }[];
  initialData: ShowroomGiftRankingResponse;
  initialHistory: readonly ScoreHistorySnapshot[];
  initialFetchedAt: number;
}

function formatJstDateTime(timestamp: number): string {
  return (
    new Date(timestamp).toLocaleString("ja-JP", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }) + " (JST)"
  );
}

function formatJstTime(timestamp: number): string {
  return (
    new Date(timestamp).toLocaleTimeString("ja-JP", {
      timeZone: "Asia/Tokyo",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }) + " (JST)"
  );
}

let activeEventSource: EventSource | null = null;

export const LiveRankingBoard = clientEntry(
  import.meta.url,
  function LiveRankingBoard(handle: Handle<LiveRankingBoardProps>) {
    let currentEventId = handle.props.eventId;
    let data = handle.props.initialData;
    let history = handle.props.initialHistory;
    let fetchedAt = handle.props.initialFetchedAt;
    let connectionState: "connecting" | "connected" | "reconnecting" = "connecting";

    handle.queueTask(() => {
      const componentSignal = handle.signal;
      if (typeof EventSource === "undefined" || componentSignal.aborted) return;

      // Close any previous SSE connection so HMR/re-mounts never leave duplicates open.
      if (activeEventSource) {
        activeEventSource.close();
        activeEventSource = null;
      }

      const source = new EventSource(handle.props.streamHref);
      activeEventSource = source;

      const onOpen = () => {
        if (componentSignal.aborted || activeEventSource !== source) return;
        connectionState = "connected";
        handle.update();
      };

      const onUpdate = (event: MessageEvent<string>) => {
        if (componentSignal.aborted || activeEventSource !== source) return;
        try {
          const payload = JSON.parse(event.data) as {
            eventId?: string;
            fetchedAt?: number;
            data?: ShowroomGiftRankingResponse;
            history?: readonly ScoreHistorySnapshot[];
          };
          if (payload.eventId && payload.eventId !== handle.props.eventId) return;
          if (!payload.data || !Array.isArray(payload.data.ranking_list)) return;
          data = payload.data;
          if (Array.isArray(payload.history)) {
            history = payload.history;
          }
          if (typeof payload.fetchedAt === "number" && Number.isFinite(payload.fetchedAt)) {
            fetchedAt = payload.fetchedAt;
          }
          connectionState = "connected";
          handle.update();
        } catch {
          // ignore malformed event payload
        }
      };

      const onError = () => {
        if (componentSignal.aborted || activeEventSource !== source) return;
        connectionState = "reconnecting";
        handle.update();
      };

      source.addEventListener("open", onOpen);
      source.addEventListener("update", onUpdate as EventListener);
      source.addEventListener("error", onError);

      componentSignal.addEventListener(
        "abort",
        () => {
          source.removeEventListener("open", onOpen);
          source.removeEventListener("update", onUpdate as EventListener);
          source.removeEventListener("error", onError);
          source.close();
          if (activeEventSource === source) {
            activeEventSource = null;
          }
        },
        { once: true },
      );
    });

    return () => {
      const { eventId, pageTitle, indexHref, eventLinks } = handle.props;
      if (eventId !== currentEventId) {
        currentEventId = eventId;
        data = handle.props.initialData;
        history = handle.props.initialHistory;
        fetchedAt = handle.props.initialFetchedAt;
      }

      const { ranking_list: ranking, total_score: totalScore } = data;
      const firstScore = ranking[0]?.score ?? 0;
      const fetchedAtLabel = formatJstDateTime(fetchedAt);
      const lastUpdatedLabel = formatJstTime(fetchedAt);

      const lastSnapshot = history[history.length - 1];
      const currentUnchangedMinutes = lastSnapshot
        ? Math.max(1, Math.floor((fetchedAt - lastSnapshot.timestamp) / 60_000))
        : 1;
      const lastAnchorTs = lastSnapshot
        ? Math.max(
            lastSnapshot.timestamp,
            lastSnapshot.lastCheckedTimestamp ?? lastSnapshot.timestamp,
          )
        : 0;
      const chartHistory: readonly ScoreHistorySnapshot[] =
        lastSnapshot && fetchedAt > lastAnchorTs + 60_000
          ? [
              ...history,
              {
                timestamp: fetchedAt,
                scores: lastSnapshot.scores,
                unchangedMinutes: currentUnchangedMinutes,
              },
            ]
          : history;

      const statusText =
        connectionState === "connected"
          ? "● LIVE 自動更新中"
          : connectionState === "reconnecting"
            ? "● LIVE 再接続中"
            : "● LIVE 開催中";

      return (
        <div className="sh-page">
          <header className="sh-header">
            <div className="sh-header-inner">
              <div className="sh-brand">
                <div className="sh-brand-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M2 18h20l-2-11-5 4-3-6-3 6-5-4-2 11z" />
                    <path d="M2 21h20" />
                  </svg>
                </div>
                <div className="sh-title-group">
                  <div className="sh-title-row">
                    <h1 className="sh-title">{pageTitle}</h1>
                    <span className="sh-status-pill is-final">{statusText}</span>
                  </div>
                  <div className="sh-meta-row">
                    <p className="sh-meta-text">最終取得: {fetchedAtLabel}</p>
                    <span className="sh-status-pill is-stopped">イベントID: {eventId}</span>
                  </div>
                </div>
              </div>

              <div className="sh-actions">
                <a href={indexHref} className="sh-btn">
                  ← 一覧へ戻る
                </a>
                {eventLinks.map((item) => (
                  <a
                    key={item.eventId}
                    href={item.href}
                    className={`sh-btn ${item.eventId === eventId ? "is-active" : ""}`.trim()}
                    aria-current={item.eventId === eventId ? "page" : undefined}
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            </div>
          </header>

          <main className="sh-main">
            <ResultPanel ranking={ranking} isLive />

            <ScoreTrendChartView
              key={eventId}
              history={chartHistory}
              rankingList={ranking.map((item) => ({
                room_id: item.room_id,
                rank: item.rank,
                score: item.score,
                room: { name: item.room.name },
              }))}
              lastUpdatedLabel={lastUpdatedLabel}
              currentUnchangedMinutes={currentUnchangedMinutes}
              changePointCount={history.length}
              isFinalResult={false}
            />

            <section id="filter-toolbar" className="sh-toolbar">
              <div className="sh-search-wrap">
                <svg
                  className="sh-search-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  className="sh-search-input"
                  placeholder="ルーム名やキーワードで絞り込み..."
                  aria-label="ルーム名やキーワードで絞り込み"
                />
              </div>
              <div className="sh-toolbar-controls">
                <button type="button" className="sh-filter-btn">
                  📡 配信中のみ
                </button>
                <div className="sh-select-wrap">
                  <select className="sh-sort-select" aria-label="並び替え">
                    <option value="rank">順位 (昇順)</option>
                    <option value="score-desc">スコア (高い順)</option>
                    <option value="score-asc">スコア (低い順)</option>
                    <option value="followers">フォロワー数 (多い順)</option>
                    <option value="name">ルーム名 (五十音順)</option>
                  </select>
                </div>
              </div>
            </section>

            <section id="stats-summary" className="sh-stats-grid" aria-label="イベントサマリー">
              <div className="sh-stat-card">
                <div className="sh-stat-icon is-indigo" aria-hidden="true">
                  🏆
                </div>
                <div>
                  <p className="sh-stat-label">イベント総獲得スコア (現在)</p>
                  <p className="sh-stat-value">
                    {totalScore.toLocaleString("ja-JP")}
                    <span className="sh-stat-unit">pt</span>
                  </p>
                </div>
              </div>

              <div className="sh-stat-card">
                <div className="sh-stat-icon is-emerald" aria-hidden="true">
                  👥
                </div>
                <div>
                  <p className="sh-stat-label">参加ルーム数</p>
                  <p className="sh-stat-value">
                    {ranking.length}
                    <span className="sh-stat-unit">ルーム</span>
                  </p>
                </div>
              </div>

              <div className="sh-stat-card">
                <div className="sh-stat-icon is-amber" aria-hidden="true">
                  🏅
                </div>
                <div>
                  <p className="sh-stat-label">現在の第1位スコア</p>
                  <p className="sh-stat-value is-gold">
                    {firstScore.toLocaleString("ja-JP")}
                    <span className="sh-stat-unit">pt</span>
                  </p>
                </div>
              </div>
            </section>

            <RankList ranking={ranking} isLive />
          </main>
        </div>
      );
    };
  },
);
