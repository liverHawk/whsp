// import type { Handle } from "remix/component";
import { FINAL_CONFIRMED_DATA } from "./data/finalArchive.ts";
import { Document } from "../document.tsx";
import { ResultPanel } from "./ui/Result.tsx";
import { RankList } from "./ui/RankList.tsx";

export function ShowPage(/*handle: Handle<{ season: string }>*/) {
  const ranking = FINAL_CONFIRMED_DATA.data.ranking_list;
  return () => {
    // let { season } = handle.props;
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
          <ResultPanel ranking={ranking} />
          <div id="graph">
            <p>graph space</p>
          </div>
          <div className="demospace search">
            <p>search</p>
          </div>

          <RankList ranking={ranking} />
          
        </main>
      </Document>
    );
  }
}