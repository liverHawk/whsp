import type { Handle } from "remix/component";
import type { ShowroomRankingItem } from "../types.ts";
import { RankListItem } from "./RankListItem.tsx";

export function RankList(handle: Handle<{ ranking: readonly ShowroomRankingItem[]}>) {
  return () => {
    const { ranking } = handle.props; 
    return (
      <>
        {
          ranking.map((member) => (
            <RankListItem member={member} top={ranking[0]} />
          ))
        }
      </>
    )
  }
} 