import { clientEntry, on, type Handle } from "remix/component";
import CountdownTimer from "./CountdownTimer.tsx";
import SectionLabel from "./SectionLabel.tsx";
import { memberList, type Member, tokutenItems, payments, notes } from "./data.ts";

const scheduleList = [
  {
    time: "10:30",
    title: "生写真販売 開始",
    note: "",
    start: "2026-05-30T10:30:00+09:00",
    end: "2026-05-30T16:00:00+09:00",
  },
  {
    time: "16:00",
    title: "ミニライブ",
    note: "観覧無料・目標 3,000人 (速報動員数 2,833人)",
    start: "2026-05-30T16:00:00+09:00",
    end: "2026-05-30T17:30:00+09:00",
  },
  {
    time: "17:30",
    title: "特典会 開始",
    note: "",
    start: "2026-05-30T17:30:00+09:00",
    end: "2026-05-30T21:00:00+09:00", // 仮の終了時間
  },
];

const getTimelineProgress = (startStr: string, endStr: string, now: Date) => {
  const start = new Date(startStr).getTime();
  const end = new Date(endStr).getTime();
  const current = now.getTime();

  if (current < start) return { status: "future" as const, progress: 0 };
  if (current >= end) return { status: "past" as const, progress: 100 };

  const total = end - start;
  const elapsed = current - start;
  const progress = Math.min(Math.max((elapsed / total) * 100, 0), 100);
  return { status: "current" as const, progress };
};

export const Iwsp = clientEntry(import.meta.url, function Iwsp(handle: Handle) {
  const state = {
    currentTime: new Date(),
    selectedMember: null as Member | null,
    photoType: "official" as "official" | "special",
    showQRCode: false,
  };

  handle.queueTask((signal) => {
    const timer = setInterval(() => {
      state.currentTime = new Date();
      void handle.update();
    }, 10000);

    signal.addEventListener("abort", () => clearInterval(timer), { once: true });
  });

  function set<K extends keyof typeof state>(key: K, value: (typeof state)[K]) {
    state[key] = value;
    void handle.update();
  }

  return () => (
    <div className="page">
      {/* <SiteHeader /> */}
      {/* ════════════════════════════════
              HERO
          ════════════════════════════════ */}
      <section className="hero">
        <div className="hero-bg-anim" />

        {/* logo image */}
        <div className="hero-logo-wrap">
          <img
            src="/iwsp/char.png"
            alt="I.W.S.P. IKEBUKURO WHITE SCORPION PROJECT"
            className="hero-logo-img"
          />
        </div>

        <div className="hero-body">
          {/* left: event info */}
          <div className="hero-brand">
            <div className="hero-event-label">
              <span className="event-label-line">WHITE SCORPION 8TH DIGITAL SINGLE</span>
              <span className="event-label-dash">—</span>
              <span className="event-label-line">RELEASE EVENT</span>
            </div>
            <h1 className="hero-title">『7秒のレジスタンス』</h1>
            <p className="hero-release-sub">リリースイベント</p>
            <CountdownTimer />
          </div>

          {/* right: flyer */}
          <div className="hero-poster">
            <img src="/iwsp/flyer.jpg" alt="IWSP Flyer" className="flyer-img" />
          </div>
        </div>
      </section>

      {/* ════════════════════════════════
              ARTIST STRIP
          ════════════════════════════════ */}
      <div className="artist-strip">
        <img src="/iwsp/artist.jpg" alt="WHITE SCORPION" />
        <div className="artist-strip-fade bottom" />
      </div>

      {/* ════════════════════════════════
              MAIN CONTENT
          ════════════════════════════════ */}
      <main className="main">
        {/* ── DATE & SCHEDULE ── */}
        <section className="section">
          <SectionLabel>DATE &amp; SCHEDULE</SectionLabel>

          <div className="schedule-row">
            <div className="schedule-date-block">
              <span className="s-month">May</span>
              <span className="s-day">30</span>
            </div>
            <div className="schedule-info">
              <p className="s-year-dow">
                <span className="s-year">2026</span>
                <span className="s-dow">土曜日</span>
              </p>
              <p className="s-venue">池袋西口公園野外劇場（グローバルリング シアター）</p>
            </div>
          </div>

          <div className="timeline">
            {scheduleList.map((item, index) => {
              const { status, progress } = getTimelineProgress(
                item.start,
                item.end,
                state.currentTime,
              );

              return (
                <div key={index} className={`tl-item ${status}`}>
                  <span className="tl-time">{item.time}</span>

                  {/* 進行度バーのインジケーター（進行中の間のみドットが移動） */}
                  {status === "current" && (
                    <div className="tl-progress-bar">
                      <div className="tl-progress-fill" style={{ height: `${progress}%` }} />
                      <span className="tl-progress-dot" style={{ top: `${progress}%` }} />
                    </div>
                  )}
                  {status === "past" && (
                    <div className="tl-progress-bar full">
                      <div className="tl-progress-fill" style={{ height: "100%" }} />
                    </div>
                  )}

                  <div className="tl-content">
                    <span className="tl-title">
                      {item.title}
                      {status === "current" && <span className="tl-status-tag active">進行中</span>}
                      {status === "past" && <span className="tl-status-tag past">✓ 終了</span>}
                    </span>
                    {item.note && <span className="tl-note">{item.note}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <hr className="rule" />

        {/* ── 来場者特典 ── */}
        <section className="section">
          <SectionLabel accent>来場者特典</SectionLabel>
          <ul className="diamond-list">
            <li>
              来場者全員に撮り下ろし限定L判ハーフサイズ生写真（約1,000種）をランダムで1枚プレゼント
            </li>
            <li>5月6日 豊洲リリイベの引換券持参者は2枚</li>
            <li>
              友だち招待キャンペーン参加で招待者・友だち全員に「全員ハイタッチ会参加券」を1枚配布
            </li>
          </ul>
        </section>

        <hr className="rule" />

        {/* ── ミニライブ入場エリア ── */}
        <section className="section">
          <SectionLabel accent>ミニライブ入場エリアについて</SectionLabel>
          <div className="entry-area-container">
            <div className="entry-card">
              <h3 className="entry-card-title">優先入場整理券について</h3>
              <div className="entry-card-body">
                <p>
                  10:30より、特典券付き生写真当日販売購入の際に<strong>ランダム配布</strong>
                  いたします。
                </p>
                <p>
                  ※着席観覧・立見観覧エリアでのご観覧には、優先入場整理券が必要となります。
                  <br />
                  ※優先入場整理券は無くなり次第終了となります。また、お一人様1枚のお渡しになりますので予めご了承下さい。
                </p>
              </div>
            </div>

            <div className="entry-card">
              <h3 className="entry-card-title">ステージ案内図</h3>
              <div className="entry-card-body">
                <div className="stage-map-wrap">
                  <img
                    src="https://whitescorpion.jp/wp-content/uploads/2026/05/ステージ案内図-1-1800x1272.jpg"
                    alt="ステージ案内図"
                    className="stage-map-img"
                    loading="lazy"
                  />
                </div>
              </div>
            </div>

            <div className="entry-card">
              <h3 className="entry-card-title">優先入場エリア集合時間</h3>
              <div className="entry-card-body">
                <p>整理券の番号に応じて、以下の時間に集合してください。</p>
                <div className="entry-times-grid">
                  <div className="entry-time-item">
                    <span className="entry-time-range">1 ～ 300番</span>
                    <span className="entry-time-value">14:30</span>
                  </div>
                  <div className="entry-time-item">
                    <span className="entry-time-range">301 ～ 600番</span>
                    <span className="entry-time-value">14:50</span>
                  </div>
                  <div className="entry-time-item">
                    <span className="entry-time-range">601 ～ 1200番</span>
                    <span className="entry-time-value">15:10</span>
                  </div>
                  <div className="entry-time-item">
                    <span className="entry-time-range">1201 ～ 2000番</span>
                    <span className="entry-time-value">15:25</span>
                  </div>
                  <div className="entry-time-item" style={{ gridColumn: "1 / -1" }}>
                    <span className="entry-time-range">2001番 ～</span>
                    <span className="entry-time-value">15:40 ～</span>
                  </div>
                </div>
                <p style={{ marginTop: "12px", fontSize: "12px", color: "var(--text-dim)" }}>
                  ※観覧エリア入場開始：15:50～
                  <br />
                  ※必ず集合時間にお集まりくださいますようお願いいたします。
                </p>
              </div>
            </div>

            <div className="entry-card">
              <h3 className="entry-card-title">エリア入場についての注意事項</h3>
              <div className="entry-card-body">
                <ul className="diamond-list" style={{ gap: "8px" }}>
                  <li>着席観覧／立見観覧エリアでのご観覧には、優先入場整理券が必要となります。</li>
                  <li>着席観覧エリアでは、スタンディングはご遠慮いただいております。</li>
                  <li>
                    ファミリーエリアは、保護者が優先入場券お持ちの方のみご入場いただけます。未就学児のみ、優先入場整理券は不要でファミリーエリアにご入場いただけます。
                  </li>
                  <li>
                    後方のフリー観覧エリアは、当日現地で配布する「無料観覧券」をお持ちの方のみご入場いただけます。
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <hr className="rule" />

        {/* ── 特典会参加メンバー ── */}
        <section className="section">
          <SectionLabel accent>特典会参加メンバー</SectionLabel>
          <div className="member-grid">
            {memberList.map((member) => (
              <div
                key={member.name}
                className={`member-card ${member.inactive ? "inactive" : ""}`}
                style={{ "--col": member.color }}
                mix={on("click", () => {
                  state.selectedMember = member;
                  state.photoType = "official";
                  void handle.update();
                })}
              >
                <div className="member-card-img-wrap">
                  <img src={member.image} alt={member.name} loading="lazy" />
                  {member.inactive && <span className="inactive-badge">休養中</span>}
                  <span
                    className="member-card-pref"
                    style={{ backgroundColor: `${member.color}cc` }}
                  >
                    {member.birthplace}
                  </span>
                </div>
                <div className="member-card-info">
                  <span className="member-card-name" style={{ color: member.color }}>
                    {member.name}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <hr className="rule" />

        {/* ── 対象商品 ── */}
        <section className="section">
          <SectionLabel accent>対象商品</SectionLabel>
          <div className="product-card">
            <div className="product-left">
              <p className="product-name">ランダム生写真【8th衣装】</p>
              <p className="product-note">各5枚1セット・特典券1枚付き・当日商品・交換不可</p>
            </div>
            <div className="product-price">¥1,650</div>
          </div>
          <div className="product-card">
            <div className="product-left">
              <p className="product-name">ランダム生写真【花柄】</p>
              <p className="product-note">各5枚1セット・特典券1枚付き・当日商品・交換不可</p>
            </div>
            <div className="product-price">¥1,650</div>
          </div>
          <div className="product-card">
            <div className="product-left">
              <p className="product-name">
                ランダム生写真【ドット】
                <span className="product-new-badge">NEW</span>
              </p>
              <p className="product-note">各5枚1セット・特典券1枚付き・当日商品・交換不可</p>
            </div>
            <div className="product-price">¥1,650</div>
          </div>
        </section>

        <hr className="rule" />

        {/* ── 特典会内容 ── */}
        <section className="section">
          <SectionLabel accent>特典会内容</SectionLabel>
          <div className="tokuten-grid">
            {tokutenItems.map((item) => (
              <div key={item.title} className="tokuten-card">
                {item.ticket && <span className="tokuten-ticket">{item.ticket}</span>}
                <p className="tokuten-title">{item.title}</p>
                <p className="tokuten-body">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <hr className="rule" />

        {/* ── お支払い方法 ── */}
        <section className="section">
          <SectionLabel accent>お支払い方法</SectionLabel>
          <div className="payment-row">
            {payments.map((p) => (
              <span key={p} className="payment-chip">
                {p}
              </span>
            ))}
          </div>
          <p className="payment-note">
            ※ QR決済はPayPayのみ対応&emsp;※ 当日の電波状況等によりキャッシュレス不可の場合あり
          </p>
        </section>

        <hr className="rule" />

        {/* ── 注意事項 ── */}
        <section className="section">
          <SectionLabel accent>注意事項</SectionLabel>
          <ul className="notes-list">
            {notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </section>

        <hr className="rule" />

        {/* ── 参考リンク ── */}
        <section className="section">
          <SectionLabel accent>公式お知らせ</SectionLabel>
          <div className="ref-links">
            <a
              href="https://whitescorpion.jp/news/2026/04/23/9831/"
              target="_blank"
              rel="noreferrer"
              className="ref-link"
            >
              <span className="ref-link-date">2026.04.23</span>
              <span className="ref-link-label">イベント概要・特典会詳細</span>
              <span className="ref-link-arrow">詳しくはこちら →</span>
            </a>
            <a
              href="https://whitescorpion.jp/news/2026/05/12/10094/"
              target="_blank"
              rel="noreferrer"
              className="ref-link"
            >
              <span className="ref-link-date">2026.05.12</span>
              <span className="ref-link-label">追加・変更情報</span>
              <span className="ref-link-arrow">詳しくはこちら →</span>
            </a>
            <a
              href="https://whitescorpion.jp/news/2026/05/26/10160/"
              target="_blank"
              rel="noreferrer"
              className="ref-link"
            >
              <span className="ref-link-date">2026.05.26</span>
              <span className="ref-link-label">ミニライブ入場エリアについて</span>
              <span className="ref-link-arrow">詳しくはこちら →</span>
            </a>
          </div>
        </section>

        <hr className="rule" />

        {/* ── アンケート（有志企画） ── */}
        <section className="section survey-section">
          <SectionLabel accent>アンケート</SectionLabel>
          <div className="survey-card">
            <div className="survey-badge-wrap">
              <span className="survey-badge">有志・応援団企画</span>
            </div>
            <h3 className="survey-title">来場者アンケートご協力のお願い</h3>
            <p className="survey-desc">
              本日はイベントにご来場いただきありがとうございました！
              <br />
              今後の有志活動の参考や、ファン同士の交流・応援を盛り上げるため、アンケートへのご協力をお願いいたします。
            </p>
            <div className="survey-disclaimer">
              <span className="disclaimer-icon">⚠️</span>
              <p className="disclaimer-text">
                本アンケートはファン有志・応援団が独自に実施している非公式のものです。WHITE
                SCORPION公式（運営事務局・所属事務所等）とは一切関係ありません。
              </p>
            </div>
            <div className="survey-btn-wrap">
              <a
                href="https://forms.gle/r8ca8kFakCG7dLXA8"
                target="_blank"
                rel="noreferrer"
                className="survey-btn"
              >
                アンケートに回答する
              </a>
            </div>
          </div>
        </section>

        <hr className="rule" />

        {/* ── お問い合わせ ── */}
        <section className="section contact-section">
          <SectionLabel accent>お問い合わせ</SectionLabel>
          <a
            href="https://whitescorpion.jp"
            target="_blank"
            rel="noreferrer"
            className="contact-url"
          >
            whitescorpion.jp
          </a>
          <p className="contact-note">
            公式サイトのお問い合わせフォームからのみ受付（電話対応なし）
          </p>
          <p className="contact-note">土日祝・夜間のお問い合わせは翌営業日以降の返信</p>
        </section>
      </main>

      {/* ════════════════════════════════
              FOOTER
          ════════════════════════════════ */}
      <footer className="footer">
        <button className="qr-open-btn" mix={on("click", () => set("showQRCode", true))}>
          📱 ページをスマホで共有 (QRコード)
        </button>
        <p className="footer-logo">I.W.S.P.</p>
        <p className="footer-copy">© IKEBUKURO WHITE SCORPION PROJECT / MMM</p>
      </footer>

      {/* ── プロフィールモーダル ── */}
      {state.selectedMember && (
        <div className="profile-modal-overlay" mix={on("click", () => set("selectedMember", null))}>
          <div className="profile-modal-content" mix={on("click", (e) => e.stopPropagation())}>
            <button
              className="profile-modal-close"
              mix={on("click", () => set("selectedMember", null))}
            >
              ✕
            </button>
            <div className="profile-modal-body">
              <div className="profile-modal-image-wrap">
                <img
                  src={
                    state.photoType === "official"
                      ? state.selectedMember.image
                      : state.selectedMember.specialImage
                  }
                  alt={state.selectedMember.name}
                  className="modal-profile-img"
                />
                {state.selectedMember.inactive && (
                  <span className="modal-inactive-badge">休養中</span>
                )}

                <div className="photo-switcher">
                  <button
                    className={`switcher-btn ${state.photoType === "official" ? "active" : ""}`}
                    mix={on("click", () => set("photoType", "official"))}
                    style={{ "--col": state.selectedMember.color }}
                  >
                    7秒のレジスタンス
                  </button>
                  <button
                    className={`switcher-btn ${state.photoType === "special" ? "active" : ""}`}
                    mix={on("click", () => set("photoType", "special"))}
                    style={{ "--col": state.selectedMember.color }}
                  >
                    Corner of my heart
                  </button>
                </div>
              </div>
              <div className="profile-modal-info">
                <h3 className="profile-modal-name" style={{ color: state.selectedMember.color }}>
                  {state.selectedMember.name}
                </h3>
                <div className="profile-modal-meta">
                  <div className="meta-item">
                    <span className="meta-label">誕生日</span>
                    <span className="meta-value">{state.selectedMember.birthday}</span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">出身地</span>
                    <span
                      className="meta-value pref-badge"
                      style={{
                        backgroundColor: `${state.selectedMember.color}22`,
                        color: state.selectedMember.color,
                        borderColor: state.selectedMember.color,
                      }}
                    >
                      📍 {state.selectedMember.birthplace}
                    </span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">メンバーカラー</span>
                    <span className="meta-value" style={{ color: state.selectedMember.color }}>
                      {state.selectedMember.colorName}
                    </span>
                  </div>
                </div>
                <div className="profile-modal-message-box">
                  <span className="message-title">MESSAGE</span>
                  <p className="profile-modal-message">{state.selectedMember.message}</p>
                </div>
                <div className="profile-modal-sns">
                  {state.selectedMember.sns.x && (
                    <a
                      href={state.selectedMember.sns.x}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sns-btn x"
                    >
                      X
                    </a>
                  )}
                  {state.selectedMember.sns.instagram && (
                    <a
                      href={state.selectedMember.sns.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sns-btn instagram"
                    >
                      Instagram
                    </a>
                  )}
                  {state.selectedMember.sns.tiktok && (
                    <a
                      href={state.selectedMember.sns.tiktok}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sns-btn tiktok"
                    >
                      TikTok
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── QRコードモーダル ── */}
      {state.showQRCode && (
        <div className="qr-modal-overlay" mix={on("click", () => set("showQRCode", false))}>
          <div className="qr-modal-content" mix={on("click", (e) => e.stopPropagation())}>
            <button className="qr-modal-close" mix={on("click", () => set("showQRCode", false))}>
              ✕
            </button>
            <div className="qr-modal-body">
              <h3 className="qr-modal-title">スマホでアクセス</h3>
              <p className="qr-modal-desc">
                QRコードをスキャンして、スマートフォンで本サイトを閲覧・応援カウンターへ参加できます。
              </p>
              <div className="qr-code-wrap">
                <img
                  src="https://api.qrserver.com/v1/create-qr-code/?size=250x250&color=000000&bgcolor=ffffff&data=https://iwsp.vercel.app"
                  alt="https://iwsp.vercel.app"
                  className="qr-code-img"
                  loading="lazy"
                />
              </div>
              <p className="qr-url">iwsp.vercel.app</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
