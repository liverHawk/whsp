import type { Handle } from "remix/component";

import type { ShowroomRankingItem } from "../types.ts";
import { buildShowroomRoomUrl, sanitizeImageUrl } from "./url.ts";

function renderPodiumCard(
  item: ShowroomRankingItem,
  options: {
    rankClass: string;
    pillText: string;
    scoreLabel: string;
    showCrown?: boolean;
    footer: string;
    isWinner?: boolean;
  },
) {
  const imageUrl = sanitizeImageUrl(item.room.image_url);
  const roomUrl = buildShowroomRoomUrl(item.room.url_key);

  return (
    <article className={`member-top3 ${options.rankClass}`}>
      {options.showCrown && (
        <div className="podium-crown" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M2 18h20l-2-11-5 4-3-6-3 6-5-4-2 11z" />
          </svg>
        </div>
      )}
      <div className="podium-avatar-wrap">
        <div className="podium-avatar-frame">
          {imageUrl && <img alt={item.room.name} src={imageUrl} className="podium-thumb" />}
        </div>
        <span className="podium-rank-circle">{item.rank}</span>
      </div>
      <span className="podium-rank-pill">{options.pillText}</span>
      <h3 className="podium-name">
        {roomUrl ? (
          <a
            href={roomUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="podium-name-link"
          >
            {item.room.name}
            <span className="podium-ext" aria-hidden="true">
              ↗
            </span>
          </a>
        ) : (
          <span className="podium-name-link">{item.room.name}</span>
        )}
      </h3>
      <div className="podium-score-box">
        <p className="podium-score-label">{options.scoreLabel}</p>
        <p className="podium-score-value">
          {item.score.toLocaleString("ja-JP")}
          <span className="podium-score-unit">pt</span>
        </p>
        <p className={options.isWinner ? "podium-winner-tag" : "podium-diff"}>{options.footer}</p>
      </div>
    </article>
  );
}

export function ResultPanel(
  handle: Handle<{
    ranking: readonly ShowroomRankingItem[];
    isLive?: boolean;
    description?: string;
  }>,
) {
  return () => {
    const { ranking, isLive = false, description } = handle.props;
    const first = ranking.find((item) => item.rank === 1);
    const second = ranking.find((item) => item.rank === 2);
    const third = ranking.find((item) => item.rank === 3);

    if (!first) return null;

    const diff1to2 = second ? first.score - second.score : null;
    const diff2to3 = second && third ? second.score - third.score : null;

    const eyebrowText = isLive
      ? "イベント開催中 ・ リアルタイム結果 (LIVE)"
      : "イベント終了 ・ 最終確定結果 (FINAL RESULTS)";
    const headingText = isLive ? "現在の TOP 3" : "TOP 3 表彰台";
    const descText =
      description ??
      (isLive
        ? "現在のリアルタイム集計結果です（再読込で最新スコアを取得します）。"
        : "2026年9月24日 22:00 終了（22:01 確定）。激戦を戦い抜いた上位メンバーの栄誉を称えます！");
    const scoreLabel = isLive ? "現在の獲得ポイント" : "最終確定ポイント";

    return (
      <section
        id="final-result"
        className="sh-podium-section"
        aria-label={isLive ? "現在の TOP 3" : "最終結果 表彰台"}
      >
        <div className="sh-podium-glow is-left" aria-hidden="true" />
        <div className="sh-podium-glow is-right" aria-hidden="true" />

        <div className="sh-podium-header">
          <div className="sh-podium-eyebrow">
            <span>{isLive ? "📡" : "✨"}</span>
            <span>{eyebrowText}</span>
            <span>{isLive ? "📡" : "✨"}</span>
          </div>
          <h2 className="sh-podium-title">{headingText}</h2>
          <p className="sh-podium-desc">{descText}</p>
        </div>

        <div className="sh-podium-grid">
          {renderPodiumCard(first, {
            rankClass: "rank-1",
            pillText: isLive ? "🏆 現在 1位" : "🏆 第1位 (優勝)",
            scoreLabel,
            showCrown: true,
            footer: isLive ? "👑 現在トップ" : "👑 イベント勝者",
            isWinner: true,
          })}
          {second &&
            renderPodiumCard(second, {
              rankClass: "rank-2",
              pillText: isLive ? "🥈 現在 2位" : "🥈 第2位 (準優勝)",
              scoreLabel,
              footer:
                diff1to2 !== null ? `1位との差: -${diff1to2.toLocaleString("ja-JP")} pt` : "",
            })}
          {third &&
            renderPodiumCard(third, {
              rankClass: "rank-3",
              pillText: isLive ? "🥉 現在 3位" : "🥉 第3位 (入賞)",
              scoreLabel,
              footer:
                diff2to3 !== null ? `2位との差: -${diff2to3.toLocaleString("ja-JP")} pt` : "",
            })}
        </div>
      </section>
    );
  };
}
