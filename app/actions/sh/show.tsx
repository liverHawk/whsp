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
        <header className="sh-header">
          <div className="sh-header-inner">
            <div className="sh-title-group">
              <div className="sh-title-row">
                <h1 className="sh-title">SHOWROOM ギフトランキング</h1>
                <span className="sh-status-pill is-final">最終結果</span>
              </div>
              <div className="sh-meta-row">
                <p className="sh-meta-text">確定日時: Time</p>
                <span className="sh-status-pill is-stopped">API停止</span>
              </div>
            </div>
            <div className="sh-actions">
              <button type="button" className="sh-btn is-active">
                グラフ表示中
              </button>
              <button type="button" className="sh-btn">
                再読み込み
              </button>
              <button type="button" className="sh-btn">
                更新停止
              </button>
              <button type="button" className="sh-btn">
                JSON
              </button>
            </div>
          </div>
        </header>
        <main className="sh-main">
          <ResultPanel ranking={ranking} />
          <section id="graph" className="sh-card sh-placeholder">
            <p>graph space</p>
          </section>
          <section className="sh-card sh-search sh-placeholder">
            <p>search</p>
          </section>

          <RankList ranking={ranking} />
        </main>
      </Document>
    );
  }
}