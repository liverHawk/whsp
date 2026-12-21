import { routes } from "../../routes.ts";
import { Document } from "../document.tsx";
import { SH_ARCHIVES } from "./data/archives.ts";
import { CURRENT_EVENTS } from "./data/currentEvent.ts";

export function IndexPage() {
  return () => (
    <Document
      title="SHOWROOM ギフトランキング | WHSP"
      description="開催中イベントのリアルタイムランキングと過去アーカイブの一覧"
      ogUrl={routes.sh.index.href()}
      head={<link rel="stylesheet" href="/sh/app.css" />}
    >
      <div className="sh-page">
        <header className="sh-header">
          <div className="sh-header-inner">
            <div className="sh-brand">
              <div className="sh-brand-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M2 18h20l-2-11-5 4-3-6-3 6-5-4-2 11z" />
                  <path d="M2 21h20" />
                </svg>
              </div>
              <div className="sh-title-group">
                <div className="sh-title-row">
                  <h1 className="sh-title">SHOWROOM ギフトランキング</h1>
                </div>
                <div className="sh-meta-row">
                  <p className="sh-meta-text">開催中イベントと過去の確定済みイベント結果</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="sh-main">
          <section className="sh-archive-section" aria-labelledby="sh-live-heading">
            <div className="sh-section-header">
              <h2 id="sh-live-heading" className="sh-section-title">
                <span className="sh-pulse-dot" aria-hidden="true" />
                ライブ
              </h2>
              <span className="sh-section-count">{CURRENT_EVENTS.length} 件</span>
            </div>
            <ul className="sh-archive-list">
              {CURRENT_EVENTS.map((event) => (
                <li key={event.eventId} className="sh-archive-item">
                  <a
                    href={routes.sh.liveEvent.href({ eventId: event.eventId })}
                    className="sh-archive-card"
                  >
                    <div className="sh-archive-card-head">
                      <span className="sh-archive-slug">
                        live / {event.label}（ID: {event.eventId}）
                      </span>
                      <span className="sh-status-pill is-final">● LIVE 開催中</span>
                    </div>
                    <h3 className="sh-archive-title">
                      {event.title}（{event.label}）
                    </h3>
                    <p className="sh-archive-meta">現在のリアルタイムランキングを表示</p>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section className="sh-archive-section" aria-labelledby="sh-archive-heading">
            <div className="sh-section-header">
              <h2 id="sh-archive-heading" className="sh-section-title">
                アーカイブ
              </h2>
              <span className="sh-section-count">{SH_ARCHIVES.length} 件</span>
            </div>
            <ul className="sh-archive-list">
              {SH_ARCHIVES.map((archive) => {
                const ranking = archive.confirmedData.data.ranking_list;
                const totalScore = archive.confirmedData.data.total_score;
                const first = ranking[0];

                return (
                  <li key={archive.slug} className="sh-archive-item">
                    <a
                      href={routes.sh.show.href({ season: archive.slug })}
                      className="sh-archive-card"
                    >
                      <div className="sh-archive-card-head">
                        <span className="sh-archive-slug">{archive.slug}</span>
                        <span className="sh-status-pill is-stopped">最終確定</span>
                      </div>
                      <h3 className="sh-archive-title">{archive.title}</h3>
                      <p className="sh-archive-meta">確定日時: {archive.confirmedAtLabel}</p>

                      <dl className="sh-archive-stats">
                        <div>
                          <dt>総獲得スコア</dt>
                          <dd>{totalScore.toLocaleString("ja-JP")} pt</dd>
                        </div>
                        <div>
                          <dt>参加ルーム</dt>
                          <dd>{ranking.length} ルーム</dd>
                        </div>
                        {first && (
                          <div>
                            <dt>第1位</dt>
                            <dd>{first.room.name}</dd>
                          </div>
                        )}
                      </dl>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        </main>
      </div>
    </Document>
  );
}
