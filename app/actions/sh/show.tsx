import type { Handle } from "remix/component";
import { routes } from "../../routes.ts";
import type { ShArchive } from "./data/archives.ts";
import { Document } from "../document.tsx";
import { ResultPanel } from "./ui/Result.tsx";
import { RankList } from "./ui/RankList.tsx";
import { ScoreTrendChart } from "./public/ScoreTrendChart.tsx";

export function ShowPage(handle: Handle<{ archive: ShArchive }>) {
  return () => {
    const { archive } = handle.props;
    const { confirmedData, historyData } = archive;
    const { ranking_list: ranking, total_score: totalScore } = confirmedData.data;
    const firstScore = ranking[0]?.score ?? 0;

    return (
      <Document
        title={`${archive.title} | WHSP`}
        description={`${archive.title} の最終確定結果（確定日時: ${archive.confirmedAtLabel}）`}
        ogUrl={routes.sh.show.href({ season: archive.slug })}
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
                    <h1 className="sh-title">{archive.title}</h1>
                    <span className="sh-status-pill is-final">🏆 最終結果 (確定)</span>
                  </div>
                  <div className="sh-meta-row">
                    <p className="sh-meta-text">確定日時: {archive.confirmedAtLabel}</p>
                    <span className="sh-status-pill is-stopped">外部API停止・DB削除完了</span>
                  </div>
                </div>
              </div>

              <div className="sh-actions">
                <a href={routes.sh.index.href()} className="sh-btn">
                  ← アーカイブ一覧
                </a>
                <button type="button" className="sh-btn is-active">
                  📈 推移グラフ 表示中
                </button>
                <button type="button" className="sh-btn">
                  ↻ 確定データ再読込
                </button>
                <div
                  className="sh-btn is-locked"
                  title="イベントは22:01に確定し、外部API通信およびDBは完全停止・削除済みです"
                >
                  🔒 更新停止 (確定済)
                </div>
                <button type="button" className="sh-btn" title="確定JSONデータを確認">
                  &lt;/&gt; JSON
                </button>
              </div>
            </div>
          </header>

          <main className="sh-main">
            <ResultPanel
              ranking={ranking}
              description={`確定日時: ${archive.confirmedAtLabel}。激戦を戦い抜いた上位メンバーの栄誉を称えます！`}
            />

            <ScoreTrendChart
              key={archive.slug}
              history={historyData}
              rankingList={ranking.map((item) => ({
                room_id: item.room_id,
                rank: item.rank,
                score: item.score,
                room: { name: item.room.name },
              }))}
              lastUpdatedLabel={archive.lastUpdatedLabel}
              currentUnchangedMinutes={confirmedData.currentUnchangedMinutes}
              isFinalResult={confirmedData.isFinalResult}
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
                  <p className="sh-stat-label">イベント総獲得スコア (最終確定)</p>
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
                  <p className="sh-stat-label">優勝（第1位獲得スコア）</p>
                  <p className="sh-stat-value is-gold">
                    {firstScore.toLocaleString("ja-JP")}
                    <span className="sh-stat-unit">pt</span>
                  </p>
                </div>
              </div>
            </section>

            <RankList ranking={ranking} />
          </main>
        </div>
      </Document>
    );
  };
}
