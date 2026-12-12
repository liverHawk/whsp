import type { Handle } from "remix/component";

import type { ShowroomRankingItem } from "../types.ts";

export function ResultPanel(handle: Handle<{ ranking: readonly ShowroomRankingItem[] }>) {
  return () => {
    const { ranking } = handle.props;
    return (
      <div id="final-result">
        <p>イベント終了・最終確定結果</p>
        <h3>TOP3 表彰台</h3>
        <p>2026.09.24</p>
        {
          ranking.map((member: any) => {
            if (member.rank > 3) return;
            return (
              <div className="member-top3">
                <img alt={member.room.name} src={member.room.image_url} />
                <p>{member.rank}</p>
                <p>{member.room.name}</p>
                <div style={"padding: 10px;"}>
                  <p>point</p>
                  <p>{member.score}</p>
                  <p>winner</p>
                </div>
              </div>
            )
          })
        }
        
      </div>
    );
  }
}