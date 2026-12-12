import type { Handle } from "remix/component";
import type { ShowroomRankingItem } from "../types.ts";

export function RankListItem(handle: Handle<{ member: ShowroomRankingItem, top: ShowroomRankingItem }>) {
  return () => {
    const { member, top } = handle.props;
    return (
      <div key={member.room.id} className="demospace member-point">
        <div className="member">
          <p className="rank">{member.rank}</p>
          <img alt={member.room.name} src={member.room.image_url} className="rank-image" />
          <div className="member-info">
            <div className="member">
              <p className="badge">top</p>
              <p className="badge">badge</p>
            </div>
            <h3>{member.room.name}</h3>
            <div className="member sub">
              <p>follower: {member.room.follower_num}</p>
              <p>ID: {member.room.id}</p>
            </div>
          </div>
        </div>
        <hr />
        <div>
          <p>最終確定スコア</p>
          <p>{member.score.toLocaleString("ja-JP")} pt</p>
          {
            member.rank > 1 && (
              <p>1位と -{(top.score - member.score).toLocaleString("ja-JP")} pt</p>
            )
          }
        </div>
      </div>
    )
  }
}