import type { Handle } from "remix/component";
import type { ShowroomRankingItem } from "../types.ts";
import { RankListItem } from "./RankListItem.tsx";

export function RankList(
  handle: Handle<{ ranking: readonly ShowroomRankingItem[]; isLive?: boolean }>,
) {
  return () => {
    const { ranking, isLive = false } = handle.props;
    return (
      <section className="rank-list" aria-label="ランキング一覧">
        {ranking.map((member) => (
          <RankListItem
            key={member.room.id}
            member={member}
            top={ranking[0]}
            isLive={isLive}
          />
        ))}
      </section>
    );
  };
}
