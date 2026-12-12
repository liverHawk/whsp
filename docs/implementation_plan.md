# SHOWROOM ランキング（ライブ更新 ＋ 静的アーカイブ）改訂設計計画

## Goal Description

ユーザーからの要件確定を受けて、SHOWROOM ランキング機能（`/sh` 配下）を以下の 3 系統の役割に整理し、**バックエンド単一ポーラー（5 秒間隔・キャッシュなし）＋ SSE Push 配信** と **ビルド時静的固定アーカイブ** を両立する構成を設計する。

| パス          | 役割                                       | データソース / レンダリング方式                                                                                       |
| ------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `/sh`         | **目次ページ**                             | 開催中ライブ（`/sh/live`）と過去シーズン一覧（`/sh/:season`）へのリンク集                                             |
| `/sh/live`    | **開催中イベントのリアルタイムランキング** | バックエンドが 5 秒間隔・キャッシュなしで SHOWROOM API を取得 → 加工 → SSE (`/sh/live/stream`) でフロントへ Push 更新 |
| `/sh/:season` | **過去シーズンのアーカイブ**               | **ビルド時に静的 HTML として固定生成**（外部 API 通信なし・SSR 負荷ゼロ）                                             |

---

## デプロイ先のおすすめ（一番いい方法）

現在のアプリは `bun server.ts`（`remix/node-fetch-server`）で動作する **常駐 HTTP サーバー** であり、「5 秒間隔のバックエンド単一ポーラー ＋ SSE 接続維持」を最もシンプルかつ低コストに動かせるのは **単一常駐インスタンスのコンテナ PaaS** である。

### 第1候補：Fly.io（東京リージョン `nrt`） または Railway（★一番おすすめ）

- **なぜ一番良いか**:
  - 現在の `server.ts`（Bun 常駐サーバー）を **コード書き換えなし** でそのままデプロイできる。
  - **単一インスタンス常駐** のため、閲覧者が何百人いても SHOWROOM API へのアクセスは **5 秒に 1 回だけ** で済む。
  - SSE（長時間 HTTP ストリーム）が制限なく安定動作する。
  - ビルド時（`Dockerfile` の `RUN` フェーズ）に `/sh/:season` の静的 HTML をプリレンダリングしてイメージ内に焼き込める。
- **Fly.io vs Railway の選び方**:
  - **Fly.io**: 東京リージョン（`nrt`）を指定でき、SHOWROOM API との通信・日本の視聴者からのアクセスともに超低遅延。`auto_stop_machines = "off"` で常駐可能。CLI 操作に抵抗がなければ最有力。
  - **Railway**: GitHub 連携だけで自動デプロイでき、管理画面が直感的で導入が一番楽。Bun 対応もスムーズ。

### 参考：Cloudflare Workers を使わない理由（現時点）

- Cloudflare Workers は静的配信やエッジ性能が優秀だが、通常の Workers はリクエストをまたぐ常駐ポーラーを持てず、長時間 SSE にも制約があるため、実現するには **Durable Objects** の導入とサーバーアダプターの書き換えが必要になる。
- まずは **Fly.io または Railway** でシンプルに立ち上げ、将来的に同時接続数が数千人規模になった段階で Cloudflare Workers + Durable Objects（あるいはフロント前に Cloudflare CDN を挟む構成）へ拡張するのが最も現実的。

---

## Architecture Overview

```mermaid
flowchart TB
    subgraph Build["ビルド時 (Dockerfile / npm run build)"]
        ArchiveData["アーカイブ定義<br/>app/actions/sh/data/archives.ts"] --> Prerender["静的生成スクリプト<br/>scripts/prerender-archives.ts"]
        Prerender --> StaticHTML["dist/sh/:season.html<br/>(静的HTMLとして固定)"]
    end

    subgraph Runtime["本番ランタイム (Bun 常駐サーバー: Fly.io / Railway)"]
        SR["SHOWROOM API<br/>/gift_ranking/1365?limit=500&_t=..."]
        Poller["LiveRankingStore (単一ポーラー)<br/>5秒間隔 / no-store / キャッシュバスター"]
        Router["Remix Router"]

        SR -- "5秒毎 (直列setTimeout)" --> Poller
        Poller -- "加工済みスナップショット通知" --> Router
        StaticHTML -- "ファイルそのまま返却" --> Router
    end

    subgraph Browser["ブラウザ"]
        Index["/sh (目次)"]
        Live["/sh/live (LiveRankingBoard)<br/>EventSource で受信 → handle.update()"]
        Archive["/sh/:season (静的アーカイブ)"]
    end

    Router --> Index
    Router -- "SSR + SSE (/sh/live/stream)" --> Live
    Router -- "静的HTML (immutableキャッシュ)" --> Archive
```

---

## Key Technical Design Details

### 1. ルーティング設計（`/sh/live` と `/sh/:season` の衝突回避）

`app/actions/sh/routes.ts` で静的ルートを先に定義する：

```ts
import { get, route } from "remix/routes";

export const showroomRoutes = route({
  index: get("/"), // /sh -> 目次ページ
  live: get("/live"), // /sh/live -> リアルタイムランキング
  liveStream: get("/live/stream"), // /sh/live/stream -> SSE エンドポイント
  show: get("/:season"), // /sh/:season -> 静的アーカイブ
});
```

### 2. バックエンド単一ポーラー（5 秒間隔・キャッシュなし）

`app/actions/sh/server/live-ranking-store.ts`（サーバー専用モジュール）に以下を集約する：

- **キャッシュ完全無効化フェッチ**:
  ```ts
  const url = new URL("https://public-api.showroom-cdn.com/gift_ranking/1365");
  url.searchParams.set("limit", "500");
  url.searchParams.set("_t", String(Date.now())); // CDN キャッシュバスター

  const res = await fetch(url, {
    cache: "no-store",
    headers: {
      "Cache-Control": "no-cache, no-store, max-age=0",
      Pragma: "no-cache",
    },
    signal: AbortSignal.timeout(4000),
  });
  ```
- **5 秒間隔の直列スケジュール**:
  - `setInterval` ではなく、1 回の `fetch`＋加工が完了してから **5,000ms 後に次を実行**（または前回開始時刻基準で最低 5 秒空ける）直列ループにすることで、API 遅延時の多重リクエスト・応答順序逆転を防止する。
- **バックエンドでのデータ加工**:
  - 長大な `room.description` や未使用項目を削除してペイロードを大幅軽量化。
  - 前回値との比較により以下を算出：
    - `scoreDiff`（直前からの増加 pt）、`rankDiff`（順位の上下）
    - `lastScoreChangedAt`・`unchangedMinutes`（既存 `types.ts` と整合）
    - `ScoreHistorySnapshot[]`（推移グラフ用のインメモリ履歴。最大件数上限を設けてメモリリークを防止）
    - `fetchedAt`（JST フォーマット時刻）
  - スコア・順位・配信状態に変化がない回は、軽量な `heartbeat`（`fetchedAt` と `unchangedMinutes` のみ）を送り、変化があった回に `ranking` イベントで全量を送る設計により通信量を抑える。
- **エラー時の挙動**:
  - SHOWROOM API がエラーやタイムアウトを返した場合も直前の正常スナップショットを保持し、フロントには `status: "degraded"` を通知してリトライを継続する。
- **稼働制御（オンデマンド vs 常時）**:
  - デフォルトは **購読者 >= 1 で起動、0 人になって 30 秒後に自動停止** とし、無駄な API コールを防ぐ（もしイベント開催中に閲覧者 0 人でも推移グラフを途切れさせたくない場合は、環境変数 `SH_LIVE_ALWAYS_POLL=1` で常時稼働に切り替えられるようにする）。

### 3. SSE 配信エンドポイント（`/sh/live/stream`）

- レスポンスヘッダー：
  - `Content-Type: text/event-stream; charset=utf-8`
  - `Cache-Control: no-store, no-cache, must-revalidate, no-transform`
  - `X-Accel-Buffering: no`
- 接続直後に最新スナップショットを 1 回即時送信（SSR 時点とのギャップを埋める）。
- 15〜20 秒ごとに `: keepalive\n\n` コメントを送り、プロキシやロードバランサの無通信切断を防止。
- `context.request.signal` の `abort` と `ReadableStream` の `cancel` の両方で購読解除し、リークを防止。
- `server.ts` の `shutdown()` 時に `liveRankingStore.stopAll()` を呼び、全 SSE 接続とタイマーを即座に閉じてスムーズに終了できるようにする。

### 4. フロントエンドの更新と `app/assets.ts` の注意点

> [!IMPORTANT]
> `app/assets.ts` を確認したところ、ブラウザから読み込めるファイルは `allowFiles: ["app/routes.ts", "app/**/public/**"]` に制限されています。

- ライブ画面の `clientEntry`（`app/actions/sh/public/LiveRankingBoard.tsx`）から `RankList` / `RankListItem` / `ResultPanel` を描画する場合、それらもブラウザ配信対象にする必要があるため、共有 UI コンポーネントを `app/actions/sh/public/` 配下に配置（または `allowFiles` に `app/actions/sh/ui/**` を追加）する。
- `LiveRankingBoard` のライフサイクル：
  - 初回は SSR で渡された `initialState` をそのまま描画（画面チラつきなし）。
  - `handle.queueTask(() => { ... })` で `EventSource(handle.props.streamHref)` を開始し、`handle.signal` で `abort` 時に `eventSource.close()`。
  - `ranking` / `heartbeat` / `status` イベントを受け取ったらセットアップローカル変数を更新し、`handle.update()` を呼ぶ。
  - 検索キーワード・ソート順・`配信中のみ` フィルタ・自動更新一時停止トグルはローカル変数で保持するため、5 秒ごとにランキングが更新されてもユーザーの操作状態が失われない。

### 5. `/sh/:season` のビルド時静的固定（プリレンダリング）

Remix 3 の `app/assets.ts` は `NODE_ENV=production` 時にフィンガープリント付きアセット URL（`<ImportMap>`）を生成する仕組みのため、以下の手順で **ビルド時に完全な静的 HTML を固定生成** する：

1. **アーカイブ定義レジストリ（`app/actions/sh/data/archives.ts`）**:
   - シーズンキー（例: `"2026-09"`）、タイトル、開催日時、確定データ・履歴データを一覧管理する。
   - `/sh`（目次ページ）もこのレジストリを参照して過去シーズン一覧を自動生成する。
2. **ビルド時プリレンダリングスクリプト（`scripts/prerender-archives.ts`）**:
   - `NODE_ENV=production bun scripts/prerender-archives.ts` で実行。
   - `router.fetch(new Request(\`http://localhost/sh/${season}\`))` を全アーカイブ分実行し、生成された完全な HTML（`<ImportMap>` や `ScoreTrendChart` のハイドレーション情報込み）を `dist/sh/${season}.html` に書き出す。
3. **リクエスト時の配信（`app/actions/sh/controller.tsx`）**:
   - 存在しない `season` は `404 Not Found` を返す。
   - **本番 (`NODE_ENV=production`)**: 起動時に `dist/sh/${season}.html` を読み込み（または `Bun.file` で配信）、`Cache-Control: public, max-age=86400, stale-while-revalidate=604800` 付きで即座に返す（SSR 処理ゼロ・外部 API 通信ゼロ）。
   - **開発 (`NODE_ENV=development`)**: ビルド不要で開発できるよう、同じ静的データから直接描画する。

---

## Proposed Changes（承認後の実装ファイル一覧）

※現在は設計段階のため、ファイルは一切編集していません。

### 1. アーカイブ定義 & 静的生成

- #### [NEW] `app/actions/sh/data/archives.ts`
  - 過去シーズンのメタデータ・確定データレジストリ（既存の `finalArchive.ts` を登録）
- #### [NEW] `scripts/prerender-archives.ts`
  - ビルド時に全 `/sh/:season` の HTML を `dist/sh/<season>.html` へ静的出力するスクリプト
- #### [MODIFY] `package.json`
  - `"build:archives": "NODE_ENV=production bun scripts/prerender-archives.ts"` スクリプト追加

### 2. バックエンド 5 秒ポーラー & ルート・SSE

- #### [NEW] `app/actions/sh/server/live-ranking-store.ts`
  - 5 秒間隔・キャッシュなし（`no-store` + `&_t=`）の単一ポーラー、データ軽量化・差分計算・履歴保持・SSE 購読管理
- #### [MODIFY] `app/actions/sh/routes.ts`
  - `index` (`/`)、`live` (`/live`)、`liveStream` (`/live/stream`)、`show` (`/:season`) を定義
- #### [MODIFY] `app/actions/sh/controller.tsx`
  - 目次 (`index`)、ライブ SSR (`live`)、SSE 配信 (`liveStream`)、静的アーカイブ配信 (`show`) を実装
- #### [MODIFY] `server.ts`
  - `shutdown()` に `liveRankingStore.stopAll()` を組み込み、SSE 接続を綺麗にクローズ

### 3. UI（目次・ライブ画面・共有コンポーネント）

- #### [MODIFY] `app/actions/sh/index.tsx`
  - `/sh` 目次ページ（開催中 `/sh/live` カード ＋ `archives.ts` からの過去シーズン一覧）
- #### [NEW] `app/actions/sh/live.tsx`
  - `/sh/live` ページシェル（SSR で初期データを `LiveRankingBoard` に渡す）
- #### [NEW] `app/actions/sh/public/LiveRankingBoard.tsx`
  - `clientEntry` コンポーネント。`EventSource` で 5 秒ごとの更新を受信し、ランキング・サマリー・表彰台・推移グラフをリアルタイム更新（検索・ソート・配信中フィルタ・一時停止機能付き）
- #### [MODIFY] `app/assets.ts`（または共有 UI の配置調整）
  - `LiveRankingBoard` から `RankList` / `RankListItem` / `ResultPanel` を利用できるようブラウザ配信対象を整合
- #### [MODIFY] `app/actions/sh/show.tsx`
  - 指定された `season` のアーカイブデータを描画するよう対応

---

## Verification Plan（実装後）

### Automated Tests

- `npm test`（`remix test`）
  - `live-ranking-store.ts`: 5 秒間隔直列ポーリング、`cache: "no-store"` + `_t` 付与、不要フィールド除去、差分/継続時間計算、エラー時フォールバックの単体テスト
  - ルーティングテスト: `/sh`、`/sh/live`、`/sh/live/stream`（SSE ヘッダー・イベント配信・`AbortController` 切断）、`/sh/<valid-season>`、`/sh/<unknown-season>` (404)
- `npm run build:archives` で静的 HTML が `dist/sh/<season>.html` に生成されることを確認
- `npm run typecheck` および `npm run lint`

### Manual Verification

- `npm run hmr` で起動し、以下をブラウザで確認：
  1. `/sh` から `/sh/live` およびアーカイブ `/sh/:season` へ遷移できること
  2. `/sh/live` で DevTools の Network (EventStream) に 5 秒間隔で更新イベントが届き、画面がリロードなしで更新されること
  3. 検索・ソート・配信中フィルタを操作した状態のまま次の 5 秒更新が来ても、フィルタ状態が維持されること
  4. タブを閉じるとサーバー側の購読者数が 0 に戻り、一定時間後に外部 API ポーリングが自動停止すること
