import type { Handle } from "remix/component";

import type { ShowroomRankingItem } from "../types.ts";

export function ResultPanel(handle: Handle<{ ranking: readonly ShowroomRankingItem[] }>) {
  return () => {
    const { ranking } = handle.props;
    const first = ranking.find((item) => item.rank === 1);
    const second = ranking.find((item) => item.rank === 2);
    const third = ranking.find((item) => item.rank === 3);

    if (!first) return null;

    const diff1to2 = second ? first.score - second.score : null;
    const diff2to3 = second && third ? second.score - third.score : null;

    return (
      <section id="final-result" className="sh-podium-section" aria-label="最終結果 表彰台">
        <div className="sh-podium-glow is-left" aria-hidden="true" />
        <div className="sh-podium-glow is-right" aria-hidden="true" />

        <div className="sh-podium-header">
          <div className="sh-podium-eyebrow">
            <span>✨</span>
            <span>イベント終了 ・ 最終確定結果 (FINAL RESULTS)</span>
            <span>✨</span>
          </div>
          <h2 className="sh-podium-title">TOP 3 表彰台</h2>
          <p className="sh-podium-desc">
            2026年9月24日 22:00 終了（22:01 確定）。激戦を戦い抜いた上位メンバーの栄誉を称えます！
          </p>
        </div>

        <div className="sh-podium-grid">
          {/* 1st Place */}
          <article className="member-top3 rank-1">
            <div className="podium-crown" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M2 18h20l-2-11-5 4-3-6-3 6-5-4-2 11z" />
              </svg>
            </div>
            <div className="podium-avatar-wrap">
              <div className="podium-avatar-frame">
                <img alt={first.room.name} src={first.room.image_url} className="podium-thumb" />
              </div>
              <span className="podium-rank-circle">1</span>
            </div>
            <span className="podium-rank-pill">🏆 第1位 (優勝)</span>
            <h3 className="podium-name">
              <a
                href={`https://www.showroom-live.com/r/${first.room.url_key}`}
                target="_blank"
                rel="noopener noreferrer"
                className="podium-name-link"
              >
                {first.room.name}
                <span className="podium-ext" aria-hidden="true">
                  ↗
                </span>
              </a>
            </h3>
            <div className="podium-score-box">
              <p className="podium-score-label">最終確定ポイント</p>
              <p className="podium-score-value">
                {first.score.toLocaleString("ja-JP")}
                <span className="podium-score-unit">pt</span>
              </p>
              <p className="podium-winner-tag">👑 イベント勝者</p>
            </div>
          </article>

          {/* 2nd Place */}
          {second && (
            <article className="member-top3 rank-2">
              <div className="podium-avatar-wrap">
                <div className="podium-avatar-frame">
                  <img
                    alt={second.room.name}
                    src={second.room.image_url}
                    className="podium-thumb"
                  />
                </div>
                <span className="podium-rank-circle">2</span>
              </div>
              <span className="podium-rank-pill">🥈 第2位 (準優勝)</span>
              <h3 className="podium-name">
                <a
                  href={`https://www.showroom-live.com/r/${second.room.url_key}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="podium-name-link"
                >
                  {second.room.name}
                  <span className="podium-ext" aria-hidden="true">
                    ↗
                  </span>
                </a>
              </h3>
              <div className="podium-score-box">
                <p className="podium-score-label">最終確定ポイント</p>
                <p className="podium-score-value">
                  {second.score.toLocaleString("ja-JP")}
                  <span className="podium-score-unit">pt</span>
                </p>
                {diff1to2 !== null && (
                  <p className="podium-diff">1位との差: -{diff1to2.toLocaleString("ja-JP")} pt</p>
                )}
              </div>
            </article>
          )}

          {/* 3rd Place */}
          {third && (
            <article className="member-top3 rank-3">
              <div className="podium-avatar-wrap">
                <div className="podium-avatar-frame">
                  <img alt={third.room.name} src={third.room.image_url} className="podium-thumb" />
                </div>
                <span className="podium-rank-circle">3</span>
              </div>
              <span className="podium-rank-pill">🥉 第3位 (入賞)</span>
              <h3 className="podium-name">
                <a
                  href={`https://www.showroom-live.com/r/${third.room.url_key}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="podium-name-link"
                >
                  {third.room.name}
                  <span className="podium-ext" aria-hidden="true">
                    ↗
                  </span>
                </a>
              </h3>
              <div className="podium-score-box">
                <p className="podium-score-label">最終確定ポイント</p>
                <p className="podium-score-value">
                  {third.score.toLocaleString("ja-JP")}
                  <span className="podium-score-unit">pt</span>
                </p>
                {diff2to3 !== null && (
                  <p className="podium-diff">2位との差: -{diff2to3.toLocaleString("ja-JP")} pt</p>
                )}
              </div>
            </article>
          )}
        </div>
      </section>
    );
  };
}
