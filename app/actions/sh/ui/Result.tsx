import type { Handle } from "remix/component";

import type { ShowroomRankingItem } from "../types.ts";

export function ResultPanel(handle: Handle<{ ranking: readonly ShowroomRankingItem[] }>) {
  return () => {
    const { ranking } = handle.props;
    const top3 = ranking.filter((member) => member.rank <= 3);
    return (
      <section id="final-result" className="sh-podium-section">
        <div className="sh-podium-header">
          <p className="sh-podium-eyebrow">イベント終了・最終確定結果</p>
          <h2 className="sh-podium-title">TOP3 表彰台</h2>
          <p className="sh-podium-date">2026.09.24</p>
        </div>
        <div className="sh-podium-grid">
          {top3.map((member) => (
            <article key={member.room.id} className={`member-top3 rank-${member.rank}`}>
              <div className="podium-rank-badge">
                <span className="podium-rank-num">{member.rank}</span>
                <span className="podium-rank-unit">位</span>
              </div>
              <div className="podium-thumb-wrap">
                <img
                  alt={member.room.name}
                  src={member.room.image_url}
                  className="podium-thumb"
                />
              </div>
              <h3 className="podium-name">{member.room.name}</h3>
              <div className="podium-score-box">
                <p className="podium-score-label">FINAL SCORE</p>
                <p className="podium-score-value">
                  {member.score.toLocaleString("ja-JP")}
                  <span className="podium-score-unit">pt</span>
                </p>
                {member.rank === 1 && <p className="podium-winner-tag">WINNER</p>}
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  };
}