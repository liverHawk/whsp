import type { Handle } from "remix/component";
import { routes } from "../../routes.ts";
import { Document } from "../document.tsx";
import { CURRENT_EVENTS, type CurrentEvent } from "./data/currentEvent.ts";
import { ScoreTrendChart } from "./public/ScoreTrendChart.tsx";
import type { ScoreHistorySnapshot, ShowroomGiftRankingResponse } from "./types.ts";
import { RankList } from "./ui/RankList.tsx";
import { ResultPanel } from "./ui/Result.tsx";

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
    const { ranking_list: ranking, total_score: totalScore } = data;
    const firstScore = ranking[0]?.score ?? 0;
    const fetchedAtLabel = formatJstDateTime(fetchedAt);
    const lastUpdatedLabel = formatJstTime(fetchedAt);
    const pageTitle = `${event.title}（${event.label}）`;
    const lastSnapshot = history[history.length - 1];
    const currentUnchangedMinutes = lastSnapshot
      ? Math.max(1, Math.floor((fetchedAt - lastSnapshot.timestamp) / 60_000))
      : 1;
    const lastAnchorTs = lastSnapshot
      ? Math.max(lastSnapshot.timestamp, lastSnapshot.lastCheckedTimestamp ?? lastSnapshot.timestamp)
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

    return (
      <Document
        title={`${pageTitle} | SHOWROOM ライブランキング`}
        description={`${pageTitle} のリアルタイムランキングとスコア推移（1分おき自動更新）`}
        ogUrl={routes.sh.liveEvent.href({ eventId: event.eventId })}
        head={<link rel="stylesheet" href="/sh/app.css" />}
      >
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
                    <span className="sh-status-pill is-final">● LIVE 開催中</span>
                  </div>
                  <div className="sh-meta-row">
                    <p className="sh-meta-text">最終取得: {fetchedAtLabel}</p>
                    <span className="sh-status-pill is-stopped">
                      イベントID: {event.eventId}
                    </span>
                  </div>
                </div>
              </div>

              <div className="sh-actions">
                <a href={routes.sh.index.href()} className="sh-btn">
                  ← 一覧へ戻る
                </a>
                {CURRENT_EVENTS.map((item) => (
                  <a
                    key={item.eventId}
                    href={routes.sh.liveEvent.href({ eventId: item.eventId })}
                    className={`sh-btn ${item.eventId === event.eventId ? "is-active" : ""}`.trim()}
                    aria-current={item.eventId === event.eventId ? "page" : undefined}
                  >
                    {item.label}
                  </a>
                ))}
                <a
                  href={routes.sh.liveEvent.href({ eventId: event.eventId })}
                  className="sh-btn"
                >
                  ↻ 最新データを再読込
                </a>
              </div>
            </div>
          </header>

          <main className="sh-main">
            <ResultPanel ranking={ranking} isLive />

            <ScoreTrendChart
              key={event.eventId}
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
      </Document>
    );
  };
}