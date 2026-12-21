import type { Handle } from "remix/component";
import type { ShowroomRankingItem } from "../types.ts";
import { buildShowroomRoomUrl, sanitizeImageUrl } from "./url.ts";

export function RankListItem(
  handle: Handle<{ member: ShowroomRankingItem; top: ShowroomRankingItem; isLive?: boolean }>,
) {
  return () => {
    const { member, top, isLive = false } = handle.props;
    const isTop3 = member.rank <= 3;
    const rankTier = isTop3 ? `is-rank-${member.rank}` : "";
    const diffFromFirst = top.score - member.score;
    const imageUrl = sanitizeImageUrl(member.room.image_url);
    const roomUrl = buildShowroomRoomUrl(member.room.url_key);

    return (
      <article className={`member-point ${rankTier}`.trim()}>
        <div className="member">
          <div className="rank-col">
            <p className="rank">{member.rank}</p>
          </div>

          <div className="rank-avatar-wrap">
            {imageUrl && <img alt={member.room.name} src={imageUrl} className="rank-image" />}
            {member.room.is_live && <span className="rank-live-dot" aria-label="配信中" />}
          </div>

          <div className="member-info">
            <div className="member-badges">
              <span className="badge badge-confirmed">
                {isLive ? `現在順位: ${member.rank}位` : `最終順位: ${member.rank}位 確定`}
              </span>
              {isTop3 && <span className="badge badge-podium">🏆 入賞</span>}
              {member.room.is_live && <span className="badge badge-live">● LIVE</span>}
            </div>

            <div className="member-name-row">
              <h3 className="member-name">{member.room.name}</h3>
              {roomUrl && (
                <a
                  href={roomUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="member-ext-link"
                  title="SHOWROOMで開く"
                  aria-label={`${member.room.name}をSHOWROOMで開く`}
                >
                  ↗
                </a>
              )}
            </div>

            <div className="member sub">
              <p>👥 {member.room.follower_num.toLocaleString("ja-JP")} フォロワー</p>
              <span className="sh-dot-sep">•</span>
              <p className="member-id">ID: {member.room.id}</p>
            </div>
          </div>
        </div>

        <hr className="member-divider" />

        <div className="member-score-col">
          <p className="score-label">{isLive ? "現在スコア" : "最終確定スコア"}</p>
          <p className="score-value">
            {member.score.toLocaleString("ja-JP")}
            <span className="score-unit">pt</span>
          </p>
          {member.rank > 1 && (
            <p className="score-diff">
              1位と{" "}
              <span className="score-diff-num">-{diffFromFirst.toLocaleString("ja-JP")} pt</span>
            </p>
          )}
        </div>
      </article>
    );
  };
}
