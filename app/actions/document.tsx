import type { Handle, RemixNode } from "remix/component";
import { css } from "remix/component";
import { ImportMap } from "remix/component/server";

import { scriptEntry } from "../assets.ts";

export interface DocumentProps {
  children?: RemixNode;
  head?: RemixNode;
  title?: string;
  description?: string;
  ogImage?: string;
  ogType?: string;
  ogUrl?: string;
  siteName?: string;
}

const DEFAULT_TITLE = "WHSP | イベント・ランキング";
const DEFAULT_DESCRIPTION =
  "SHOWROOM ギフトランキングのリアルタイム集計・スコア推移・過去アーカイブまとめ";
const DEFAULT_SITE_NAME = "WHSP";
const DEFAULT_OG_IMAGE = "/ogp.svg";
const DEFAULT_ORIGIN = "https://whsp.fly.dev";

function toAbsoluteUrl(pathOrUrl: string): string {
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return pathOrUrl;
  }
  const origin = process.env.PUBLIC_ORIGIN || DEFAULT_ORIGIN;
  return new URL(pathOrUrl, origin).toString();
}

export function Document(handle: Handle<DocumentProps>) {
  return () => {
    let {
      children,
      head,
      title = DEFAULT_TITLE,
      description = DEFAULT_DESCRIPTION,
      ogImage = DEFAULT_OG_IMAGE,
      ogType = "website",
      ogUrl,
      siteName = DEFAULT_SITE_NAME,
    } = handle.props;
    let { href, importMap, preloads } = scriptEntry;
    let absoluteOgImage = toAbsoluteUrl(ogImage);
    let absoluteOgUrl = ogUrl ? toAbsoluteUrl(ogUrl) : undefined;

    return (
      <html lang="ja">
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="color-scheme" content="light dark" />
          <meta name="description" content={description} />
          <meta property="og:site_name" content={siteName} />
          <meta property="og:type" content={ogType} />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description} />
          <meta property="og:image" content={absoluteOgImage} />
          {absoluteOgUrl && <meta property="og:url" content={absoluteOgUrl} />}
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content={title} />
          <meta name="twitter:description" content={description} />
          <meta name="twitter:image" content={absoluteOgImage} />
          <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
          <title>{title}</title>
          {head}
          <ImportMap value={importMap} />
          {preloads.map((preloadHref) => (
            <link key={preloadHref} rel="modulepreload" href={preloadHref} />
          ))}
          <script type="module" src={href}></script>
        </head>
        <body mix={css({ margin: 0 })}>{children}</body>
      </html>
    );
  };
}
