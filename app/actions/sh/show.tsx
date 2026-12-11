import type { Handle } from "remix/component";
import { FINAL_CONFIRMED_DATA } from "./data/finalArchive.ts";
import { Document } from "../document.tsx";

export function ShowPage(handle: Handle<{ season: string }>) {
  const ranking = FINAL_CONFIRMED_DATA.data.ranking_list;
  return () => {
    let { season } = handle.props;
    return (
      <Document
        head={
          <>
            <link rel="stylesheet" href="/sh/app.css" />
          </>
        }
      >
        <header>
          <div>
            <h1>SHOWROOM ギフトランキング</h1>
            <p>最終結果</p>
          </div>
          <div>
            <p>確定日時: Time</p>
            <div>
              <p>API停止</p>
            </div>
          </div>
          <div>
            <button>グラフ表示中</button>
            <button>再読み込み</button>
            <button>更新停止</button>
            <button>JSON</button>
          </div>
        </header>
        <main>
          <div id="graph">
            <p>graph space</p>
          </div>
          <div className="demospace search">
            <p>search</p>
          </div>
          <p>This is show page.</p>
          <p>{season}</p>

          {
            ranking.map((member) => (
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
                      <p>1位と -{(ranking[0].score - member.score).toLocaleString("ja-JP")} pt</p>
                    )
                  }
                </div>
              </div>
            ))
          }
          
        </main>
      </Document>
    );
  }
}