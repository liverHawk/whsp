import { css } from "remix/component";

import { routes } from "../routes.ts";
import { Document } from "./document.tsx";
import { SH_ARCHIVES } from "./sh/data/archives.ts";

export function HomePage() {
  return () => {
    const latestArchive = SH_ARCHIVES[0];

    return (
      <Document
        title="WHSP Archive"
        head={
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link
              rel="stylesheet"
              href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap"
            />
          </>
        }
      >
        <main
          mix={css({
            "--bg": "#f4f6fa",
            "--surface": "#ffffff",
            "--surface-subtle": "#f8fafc",
            "--text": "#0f172a",
            "--text-muted": "#475569",
            "--text-subtle": "#64748b",
            "--border": "#e2e8f0",
            "--accent": "#2563eb",
            "--accent-soft": "rgba(37, 99, 235, 0.1)",
            "--accent-border": "rgba(37, 99, 235, 0.28)",
            "--shadow-sm": "0 1px 2px rgba(15, 23, 42, 0.05)",
            "--shadow-md": "0 10px 28px -10px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.04)",
            "@media (prefers-color-scheme: dark)": {
              "--bg": "#0b0e14",
              "--surface": "#131823",
              "--surface-subtle": "#1a2130",
              "--text": "#f1f5f9",
              "--text-muted": "#cbd5e1",
              "--text-subtle": "#94a3b8",
              "--border": "rgba(148, 163, 184, 0.16)",
              "--accent": "#60a5fa",
              "--accent-soft": "rgba(96, 165, 250, 0.14)",
              "--accent-border": "rgba(96, 165, 250, 0.34)",
              "--shadow-sm": "0 1px 2px rgba(0, 0, 0, 0.35)",
              "--shadow-md": "0 12px 30px -10px rgba(0, 0, 0, 0.55)",
            },
            "& *, & *::before, & *::after": { boxSizing: "border-box" },
            minHeight: "100svh",
            padding: "48px 20px 64px",
            backgroundColor: "var(--bg)",
            backgroundImage:
              "radial-gradient(ellipse 80% 45% at 50% -10%, var(--accent-soft), transparent 70%)",
            color: "var(--text)",
            fontFamily:
              "'Inter', 'Hiragino Kaku Gothic ProN', 'Hiragino Sans', 'Noto Sans JP', system-ui, -apple-system, sans-serif",
            lineHeight: 1.6,
            WebkitFontSmoothing: "antialiased",
            display: "grid",
            placeItems: "center",
          })}
        >
          <div
            mix={css({
              width: "100%",
              maxWidth: "760px",
              display: "grid",
              gap: "32px",
            })}
          >
            <header mix={css({ display: "grid", gap: "10px", textAlign: "center" })}>
              <p
                mix={css({
                  margin: 0,
                  fontSize: "12px",
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "var(--accent)",
                })}
              >
                WHITE SCORPION Unofficial Archive
              </p>
              <h1
                mix={css({
                  margin: 0,
                  fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
                  fontWeight: 700,
                  letterSpacing: "-0.02em",
                  lineHeight: 1.2,
                })}
              >
                WHSP Archive
              </h1>
              <p
                mix={css({
                  margin: 0,
                  fontSize: "0.95rem",
                  color: "var(--text-muted)",
                })}
              >
                イベント記録・SHOWROOM ギフトランキングのアーカイブ一覧
              </p>
            </header>

            <section
              aria-label="コンテンツ一覧"
              mix={css({
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: "16px",
              })}
            >
              <a href={routes.sh.index.href()} mix={cardStyle}>
                <span mix={badgeStyle}>SHOWROOM</span>
                <h2 mix={cardTitleStyle}>ギフトランキング アーカイブ</h2>
                <p mix={cardDescStyle}>
                  過去の確定済みランキング結果とスコア推移グラフをまとめて確認できます。
                </p>
                {latestArchive && (
                  <p mix={cardMetaStyle}>
                    最新: {latestArchive.slug}（{latestArchive.confirmedAtLabel}）
                  </p>
                )}
              </a>

              <a href={routes.iwsp.href()} mix={cardStyle}>
                <span mix={badgeStyle}>EVENT</span>
                <h2 mix={cardTitleStyle}>IWSP 特設ページ</h2>
                <p mix={cardDescStyle}>
                  2026年5月30日開催イベントのスケジュール・特典・メモのアーカイブ。
                </p>
                <p mix={cardMetaStyle}>2026/05/30 (土)</p>
              </a>
            </section>

            {latestArchive && (
              <section
                aria-label="最新アーカイブへのショートカット"
                mix={css({
                  display: "flex",
                  justifyContent: "center",
                })}
              >
                <a
                  href={routes.sh.show.href({ season: latestArchive.slug })}
                  mix={css({
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "10px 18px",
                    borderRadius: "999px",
                    border: "1px solid var(--accent-border)",
                    background: "var(--accent-soft)",
                    color: "var(--accent)",
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    textDecoration: "none",
                    transition: "transform 150ms ease, opacity 150ms ease",
                    "&:hover": { transform: "translateY(-1px)", opacity: 0.9 },
                    "&:focus-visible": { outline: "2px solid var(--accent)", outlineOffset: "2px" },
                  })}
                >
                  最新のランキング（{latestArchive.slug}）を見る →
                </a>
              </section>
            )}
          </div>
        </main>
      </Document>
    );
  };
}

const cardStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: "10px",
  padding: "22px",
  background: "var(--surface)",
  border: "1px solid var(--border)",
  borderRadius: "16px",
  boxShadow: "var(--shadow-sm)",
  color: "inherit",
  textDecoration: "none",
  transition: "border-color 150ms ease, box-shadow 150ms ease, transform 150ms ease",
  "&:hover": {
    borderColor: "var(--accent-border)",
    boxShadow: "var(--shadow-md)",
    transform: "translateY(-2px)",
  },
  "&:focus-visible": {
    outline: "2px solid var(--accent)",
    outlineOffset: "2px",
  },
});

const badgeStyle = css({
  alignSelf: "flex-start",
  padding: "3px 10px",
  borderRadius: "999px",
  background: "var(--accent-soft)",
  border: "1px solid var(--accent-border)",
  color: "var(--accent)",
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "0.06em",
});

const cardTitleStyle = css({
  margin: 0,
  fontSize: "1.12rem",
  fontWeight: 700,
  lineHeight: 1.35,
});

const cardDescStyle = css({
  margin: 0,
  fontSize: "0.88rem",
  color: "var(--text-muted)",
  flexGrow: 1,
});

const cardMetaStyle = css({
  margin: "4px 0 0",
  paddingTop: "10px",
  borderTop: "1px solid var(--border)",
  fontSize: "0.8rem",
  color: "var(--text-subtle)",
});
