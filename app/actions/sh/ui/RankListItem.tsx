import type { Handle } from "remix/component";
import type { ShowroomRankingItem } from "../types.ts";

export function RankListItem(
  handle: Handle<{ member: ShowroomRankingItem; top: ShowroomRankingItem }>,
) {
  return () => {
    const { member, top } = handle.props;
    const rankTier = member.rank <= 3 ? `is-rank-${member.rank}` : "";
    return (
      <article className={`member-point ${rankTier}`.trim()}>
        <div className="member">
          <div className="rank-col">
            <p className="rank">{member.rank}</p>
          </div>
          <img alt={member.room.name} src={member.room.image_url} className="rank-image" />
          <div className="member-info">
            <div className="member-badges">
              {member.rank === 1 && <span className="badge badge-top">TOP</span>}
              {member.rank <= 3 && <span className="badge badge-podium">TOP 3</span>}
            </div>
            <h3 className="member-name">{member.room.name}</h3>
            <div className="member sub">
              <p>フォロワー {member.room.follower_num.toLocaleString("ja-JP")}</p>
              <p>ID: {member.room.id}</p>
            </div>
          </div>
        </div>
        <hr className="member-divider" />
        <div className="member-score-col">
          <p className="score-label">最終確定スコア</p>
          <p className="score-value">
            {member.score.toLocaleString("ja-JP")}
            <span className="score-unit">pt</span>
          </p>
          {member.rank > 1 && (
            <p className="score-diff">
              1位と -{(top.score - member.score).toLocaleString("ja-JP")} pt
            </p>
          )}
        </div>
      </article>
    );
  };
}