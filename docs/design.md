# Design System & Theme Specification (Themes 1–9)

[color.md](./color.md) で定義された ①〜⑨ の9つのビジュアルテーマを、**テーマのランダム切り替え・任意切り替えを前提とした Web サイト**でそのまま実装できるよう、共通のデザイントークン（CSS カスタムプロパティ）および UI コンポーネント仕様として体系化したドキュメントです。

全テーマにおいて **WCAG 2.1 AA 基準**（通常テキスト・ボタン文字・リンク: **4.5:1 以上**、UI コントロール境界・フォーカス枠: **3.0:1 以上**）を満たすようにチューニングされています。

---

## 1. アーキテクチャ方針

### テーマ切り替え方式

`<html>` または `<body>` に `data-theme="<theme-id>"` 属性を付与し、セマンティックな CSS 変数を差し替えることで、コンポーネント側のスタイルを変更せずに9テーマすべてをシームレスに切り替えられる設計とします。

| No. | `data-theme`      | テーマ名        | 明暗区分 | 系統（統合案）   | 主な用途・世界観                       |
| :-: | :---------------- | :-------------- | :------- | :--------------- | :------------------------------------- |
|  ①  | `industrial-mode` | Industrial Mode | Light    | Industrial White | ミニマル・建築的・モノクロ             |
|  ②  | `urban-street`    | Urban Street    | Dark     | Urban Black      | ストリート・グラフィティ・シアン差し色 |
|  ③  | `theater-red`     | Theater Red     | Dark     | Dark Red         | 舞台・ドラマ・深紺×赤                  |
|  ④  | `neo-future`      | Neo Future      | Light    | Future Silver    | SF・テクノロジー・透明感               |
|  ⑤  | `summer-pop`      | Summer Pop      | Light    | 特設（夏曲）     | 青空・開放的・マルチカラー             |
|  ⑥  | `modern-uniform`  | Modern Uniform  | Light    | Industrial White | 清潔感・端正・Web 親和性高             |
|  ⑦  | `silver-luxe`     | Silver Luxe     | Light    | Future Silver    | 高級感・銀箔・上質                     |
|  ⑧  | `crimson-gothic`  | Crimson Gothic  | Dark     | Dark Red         | ゴシック・重厚・深紅                   |
|  ⑨  | `black-rose`      | Black Rose      | Dark     | Dark Red         | 高コントラスト・モード・ライブ感       |

> **運用メモ**: ランダム切り替えの対象を統一感のあるトーンに絞りたい場合は、⑤（`summer-pop`）を夏曲・特設ページ専用とし、①〜④・⑥〜⑨の8テーマ（または4系統代表）をローテーション対象にする構成が推奨されます。

---

## 2. 共通セマンティックトークン一覧

各テーマは以下の CSS 変数セットを必ず定義します。コンポーネントは原則として生のカラーコードではなく、これらのセマンティックトークンのみを参照します。

| カテゴリ               | CSS 変数名              | 用途                                                           |
| :--------------------- | :---------------------- | :------------------------------------------------------------- |
| **背景**               | `--bg-base`             | ページ全体のベース背景                                         |
|                        | `--bg-subtle`           | セクション区切り・サブ背景                                     |
|                        | `--bg-card`             | カード・モーダル・パネル背景                                   |
|                        | `--bg-card-hover`       | ホバー可能なカードの背景                                       |
| **枠線**               | `--border-subtle`       | カード・区切り線などの装飾的な枠線                             |
|                        | `--border-control`      | 入力欄・チェックボックスなど UI 部品の境界線（3.0:1 以上保証） |
|                        | `--border-strong`       | フォーカス・選択状態の強調ボーダー（3.0:1 以上保証）           |
| **文字**               | `--text-primary`        | 見出し・本文のメインテキスト（4.5:1 以上保証）                 |
|                        | `--text-muted`          | キャプション・注釈・補助テキスト（4.5:1 以上保証）             |
| **アクセント・リンク** | `--accent`              | ブランド／テーマのキーカラー                                   |
|                        | `--link-default`        | テキストリンクの通常色（4.5:1 以上保証）                       |
|                        | `--link-hover`          | テキストリンクのホバー色（4.5:1 以上保証）                     |
| **ボタン (Primary)**   | `--btn-primary-bg`      | 主要ボタンの背景色                                             |
|                        | `--btn-primary-text`    | 主要ボタンの文字色（4.5:1 以上保証）                           |
|                        | `--btn-primary-hover`   | 主要ボタンのホバー時背景色（4.5:1 以上保証）                   |
| **ボタン (Secondary)** | `--btn-secondary-bg`    | 補助ボタンの背景色                                             |
|                        | `--btn-secondary-text`  | 補助ボタンの文字色（4.5:1 以上保証）                           |
|                        | `--btn-secondary-hover` | 補助ボタンのホバー時背景色（4.5:1 以上保証）                   |
| **グラデーション**     | `--grad-hero`           | ヒーローセクション・背景演出用                                 |
|                        | `--grad-accent`         | バッジ・強調カード・ボーダー演出用                             |
| **状態・影**           | `--focus-ring`          | キーボードフォーカスリング色                                   |
|                        | `--shadow-card`         | カードのドロップシャドウ                                       |

---

## 3. テーマ別トークン定義（①〜⑨）

### ① Industrial Mode (`data-theme="industrial-mode"`)

足場＋白背景の無機質で洗練されたモノクロームテーマ。

- **印象**: AURALEE / Yohji Yamamoto / Apple
- **カラー設計**:
  - 背景: `#FFFFFF` / サブ背景: `#F2F2F2` / カード: `#FFFFFF`（ホバー: `#F2F2F2`）
  - 文字: `#222222` / 補助文字: `#59606D`
  - 枠線: 装飾 `#B5B5B5` / UI境界 `#767676` / 強調 `#222222`
  - Primary ボタン: `#222222`（文字 `#FFFFFF` / ホバー `#3F3F46`）
  - リンク: `#222222`（ホバー `#59606D`）
  - グラデーション: `linear-gradient(135deg, #FFFFFF 0%, #F2F2F2 100%)`

### ② Urban Street (`data-theme="urban-street"`)

ダークなコンクリート調に鮮やかなシアンブルーを効かせたストリートテーマ。

- **印象**: DAZED / Hypebeast / Nike
- **カラー設計**:
  - 背景: `#121212` / サブ背景: `#1B1C1F` / カード: `#2F3136`（ホバー: `#383B42`）
  - 文字: `#E5E5E5` / 補助文字: `#A3AAB4`
  - 枠線: 装飾 `#3E4147` / UI境界 `#7C828D` / 強調 `#3BA4FF`
  - Primary ボタン: `#3BA4FF`（文字 `#0B1117` / ホバー `#60B6FF`）
  - リンク: `#3BA4FF`（ホバー `#7CC3FF`）
  - グラデーション: `linear-gradient(135deg, #121212 0%, #2F3136 100%)` / アクセント `linear-gradient(135deg, #3BA4FF 0%, #1D6FD6 100%)`

### ③ Theater Red (`data-theme="theater-red"`)

深いネイビー（青幕）と情熱的な赤衣装のコントラストが際立つ舞台調テーマ。

- **印象**: 舞台 / ドラマ / 物語性
- **カラー設計**:
  - 背景: `#0B1635` / サブ背景: `#11204A` / カード: `#162757`（ホバー: `#1D326E`）
  - 文字: `#F5F5F5` / 補助文字: `#B8C2DC`
  - 枠線: 装飾 `#2D3F73` / UI境界 `#6A7CB2` / 強調 `#D64045`
  - Primary ボタン: `#A31631`（文字 `#F5F5F5` / ホバー `#C42537`）
  - リンク: `#F26B6F`（ホバー `#FF9497`）
  - グラデーション: `linear-gradient(135deg, #0B1635 0%, #241438 55%, #A31631 100%)`

### ④ Neo Future (`data-theme="neo-future"`)

発光ラインをイメージした、澄んだブルーグレーと白の近未来テーマ。アクセントの青 `#6A8ACD` を主役に保ちつつ、ボタン文字を濃紺 `#111827` にして可読性を確保しています。

- **印象**: SF / テクノロジー / AI
- **カラー設計**:
  - 背景: `#FDFDFD` / サブ背景: `#F2F6FC` / カード: `#DDE5F2`（ホバー: `#CFD9EB`）
  - 文字: `#111827` / 補助文字: `#4B5563`
  - 枠線: 装飾 `#B9C7E6` / UI境界 `#5D7DC2` / 強調 `#4667B0`
  - Primary ボタン: `#6A8ACD`（文字 `#111827` / ホバー `#819ED9`）
  - リンク: `#3B5BA5`（ホバー `#284382`）
  - グラデーション: `linear-gradient(135deg, #FDFDFD 0%, #DDE5F2 60%, #B9C7E6 100%)`

### ⑤ Summer Pop (`data-theme="summer-pop"`)

青空と太陽、ビビッドな差し色で構成された開放的なサマーテーマ。ピンク `#FF5996` やイエロー `#FFD43B` のボタンには濃紺 `#102A43` の文字を載せることで、鮮やかな発色と高い視認性を両立しています。

- **印象**: 明るい / 開放的 / フェス感
- **カラー設計**:
  - 背景: `#FFFFFF` / サブ背景: `#EAF5FF` / カード: `#FFFFFF`（ホバー: `#F0F8FF`）
  - 文字: `#102A43` / 補助文字: `#486581`
  - 枠線: 装飾 `#6CB8FF` / UI境界 `#2185E0` / 強調 `#D6296B`
  - Primary ボタン: `#FF5996`（文字 `#102A43` / ホバー `#FF7AA9`）
  - Secondary ボタン: `#FFD43B`（文字 `#102A43` / ホバー `#FFE066`）
  - リンク: `#0967C2`（ホバー `#B81D5B`）
  - グラデーション: `linear-gradient(135deg, #6CB8FF 0%, #A9D6FF 55%, #FFFFFF 100%)` / ポップ `linear-gradient(135deg, #FF5996 0%, #FFD43B 100%)`

### ⑥ Modern Uniform (`data-theme="modern-uniform"`)

制服の端正なグレーを基調とした、最も汎用性と可読性が高いクリーンテーマ。

- **印象**: 櫻坂46 / MUJI / ミニマル
- **カラー設計**:
  - 背景: `#F4F6F8` / サブ背景: `#EAEEF2` / カード: `#FFFFFF`（ホバー: `#E8ECEF`）
  - 文字: `#111827` / 補助文字: `#4A5568`
  - 枠線: 装飾 `#D8DDE3` / UI境界 `#767F8A` / 強調 `#111827`
  - Primary ボタン: `#111827`（文字 `#FFFFFF` / ホバー `#374151`）
  - リンク: `#111827`（ホバー `#4A5568`）
  - グラデーション: `linear-gradient(135deg, #F4F6F8 0%, #D8DDE3 100%)`

### ⑦ Silver Luxe (`data-theme="silver-luxe"`)

銀箔のような無彩色の階調で上質さと未来感を表現するラグジュアリーテーマ。

- **印象**: 高級感 / 未来感 / 上品
- **カラー設計**:
  - 背景: `#F8F8F8` / サブ背景: `#EFEFEF` / カード: `#DCDCDC`（ホバー: `#D0D0D0`）
  - 文字: `#1F2937` / 補助文字: `#4B515C`
  - 枠線: 装飾 `#BEBEBE` / UI境界 `#717680` / 強調 `#1F2937`
  - Primary ボタン: `#1F2937`（文字 `#F8F8F8` / ホバー `#374151`）
  - リンク: `#1F2937`（ホバー `#4B515C`）
  - グラデーション: `linear-gradient(135deg, #F8F8F8 0%, #DCDCDC 55%, #BEBEBE 100%)`

### ⑧ Crimson Gothic (`data-theme="crimson-gothic"`)

漆黒に近いベースに深紅とワインレッドを重ねた重厚なゴシックテーマ。

- **印象**: ゴシック / ダークファンタジー / 強い世界観
- **カラー設計**:
  - 背景: `#090909` / サブ背景: `#16070A` / カード: `#3A0B14`（ホバー: `#4D101C`）
  - 文字: `#F3F3F3` / 補助文字: `#C4A5AC`
  - 枠線: 装飾 `#6D1221` / UI境界 `#B84459` / 強調 `#CC294D`
  - Primary ボタン: `#B11E3F`（文字 `#F3F3F3` / ホバー `#961733`）
  - リンク: `#E05272`（ホバー `#F3839B`）
  - グラデーション: `linear-gradient(135deg, #090909 0%, #3A0B14 60%, #6D1221 100%)`

### ⑨ Black Rose (`data-theme="black-rose"`)

暗闇の中に鮮やかな赤が鋭く浮かび上がる、高コントラストでライブ感のあるテーマ。

- **印象**: 高コントラスト / モード / ライブ感
- **カラー設計**:
  - 背景: `#120A0A` / サブ背景: `#1E0B0B` / カード: `#2A0D0D`（ホバー: `#3B1212`）
  - 文字: `#FFFFFF` / 補助文字: `#CBB2B2`
  - 枠線: 装飾 `#5E181A` / UI境界 `#A84446` / 強調 `#E53935`
  - Primary ボタン: `#A11217`（文字 `#FFFFFF` / ホバー `#C92320`）
  - リンク: `#F4625E`（ホバー `#FF8A87`）
  - グラデーション: `linear-gradient(135deg, #120A0A 0%, #2A0D0D 55%, #A11217 100%)`

---

## 4. 実装用 CSS 変数定義

```css
/* ==========================================================================
   Base / Fallback (① Industrial Mode)
   ========================================================================== */
:root,
[data-theme="industrial-mode"] {
  color-scheme: light;
  --bg-base: #ffffff;
  --bg-subtle: #f2f2f2;
  --bg-card: #ffffff;
  --bg-card-hover: #f2f2f2;
  --border-subtle: #b5b5b5;
  --border-control: #767676;
  --border-strong: #222222;
  --text-primary: #222222;
  --text-muted: #59606d;
  --accent: #222222;
  --link-default: #222222;
  --link-hover: #59606d;
  --btn-primary-bg: #222222;
  --btn-primary-text: #ffffff;
  --btn-primary-hover: #3f3f46;
  --btn-secondary-bg: #f2f2f2;
  --btn-secondary-text: #222222;
  --btn-secondary-hover: #e5e5e5;
  --grad-hero: linear-gradient(135deg, #ffffff 0%, #f2f2f2 100%);
  --grad-accent: linear-gradient(135deg, #222222 0%, #59606d 100%);
  --focus-ring: rgba(34, 34, 34, 0.35);
  --shadow-card: 0 2px 10px rgba(0, 0, 0, 0.04);
}

/* ② Urban Street */
[data-theme="urban-street"] {
  color-scheme: dark;
  --bg-base: #121212;
  --bg-subtle: #1b1c1f;
  --bg-card: #2f3136;
  --bg-card-hover: #383b42;
  --border-subtle: #3e4147;
  --border-control: #7c828d;
  --border-strong: #3ba4ff;
  --text-primary: #e5e5e5;
  --text-muted: #a3aab4;
  --accent: #3ba4ff;
  --link-default: #3ba4ff;
  --link-hover: #7cc3ff;
  --btn-primary-bg: #3ba4ff;
  --btn-primary-text: #0b1117;
  --btn-primary-hover: #60b6ff;
  --btn-secondary-bg: #2f3136;
  --btn-secondary-text: #e5e5e5;
  --btn-secondary-hover: #3e4147;
  --grad-hero: linear-gradient(135deg, #121212 0%, #2f3136 100%);
  --grad-accent: linear-gradient(135deg, #3ba4ff 0%, #1d6fd6 100%);
  --focus-ring: rgba(59, 164, 255, 0.45);
  --shadow-card: 0 8px 24px rgba(0, 0, 0, 0.4);
}

/* ③ Theater Red */
[data-theme="theater-red"] {
  color-scheme: dark;
  --bg-base: #0b1635;
  --bg-subtle: #11204a;
  --bg-card: #162757;
  --bg-card-hover: #1d326e;
  --border-subtle: #2d3f73;
  --border-control: #6a7cb2;
  --border-strong: #d64045;
  --text-primary: #f5f5f5;
  --text-muted: #b8c2dc;
  --accent: #d64045;
  --link-default: #f26b6f;
  --link-hover: #ff9497;
  --btn-primary-bg: #a31631;
  --btn-primary-text: #f5f5f5;
  --btn-primary-hover: #c42537;
  --btn-secondary-bg: #162757;
  --btn-secondary-text: #f5f5f5;
  --btn-secondary-hover: #243975;
  --grad-hero: linear-gradient(135deg, #0b1635 0%, #241438 55%, #a31631 100%);
  --grad-accent: linear-gradient(135deg, #a31631 0%, #c42537 100%);
  --focus-ring: rgba(214, 64, 69, 0.45);
  --shadow-card: 0 10px 28px rgba(5, 10, 26, 0.5);
}

/* ④ Neo Future */
[data-theme="neo-future"] {
  color-scheme: light;
  --bg-base: #fdfdfd;
  --bg-subtle: #f2f6fc;
  --bg-card: #dde5f2;
  --bg-card-hover: #cfd9eb;
  --border-subtle: #b9c7e6;
  --border-control: #5d7dc2;
  --border-strong: #4667b0;
  --text-primary: #111827;
  --text-muted: #4b5563;
  --accent: #6a8acd;
  --link-default: #3b5ba5;
  --link-hover: #284382;
  --btn-primary-bg: #6a8acd;
  --btn-primary-text: #111827;
  --btn-primary-hover: #819ed9;
  --btn-secondary-bg: #dde5f2;
  --btn-secondary-text: #111827;
  --btn-secondary-hover: #b9c7e6;
  --grad-hero: linear-gradient(135deg, #fdfdfd 0%, #dde5f2 60%, #b9c7e6 100%);
  --grad-accent: linear-gradient(135deg, #6a8acd 0%, #9ab3e8 100%);
  --focus-ring: rgba(70, 103, 176, 0.4);
  --shadow-card: 0 6px 20px rgba(106, 138, 205, 0.14);
}

/* ⑤ Summer Pop */
[data-theme="summer-pop"] {
  color-scheme: light;
  --bg-base: #ffffff;
  --bg-subtle: #eaf5ff;
  --bg-card: #ffffff;
  --bg-card-hover: #f0f8ff;
  --border-subtle: #6cb8ff;
  --border-control: #2185e0;
  --border-strong: #d6296b;
  --text-primary: #102a43;
  --text-muted: #486581;
  --accent: #ff5996;
  --link-default: #0967c2;
  --link-hover: #b81d5b;
  --btn-primary-bg: #ff5996;
  --btn-primary-text: #102a43;
  --btn-primary-hover: #ff7aa9;
  --btn-secondary-bg: #ffd43b;
  --btn-secondary-text: #102a43;
  --btn-secondary-hover: #ffe066;
  --grad-hero: linear-gradient(135deg, #6cb8ff 0%, #a9d6ff 55%, #ffffff 100%);
  --grad-accent: linear-gradient(135deg, #ff5996 0%, #ffd43b 100%);
  --focus-ring: rgba(214, 41, 107, 0.35);
  --shadow-card: 0 8px 20px rgba(108, 184, 255, 0.22);
}

/* ⑥ Modern Uniform */
[data-theme="modern-uniform"] {
  color-scheme: light;
  --bg-base: #f4f6f8;
  --bg-subtle: #eaeef2;
  --bg-card: #ffffff;
  --bg-card-hover: #e8ecef;
  --border-subtle: #d8dde3;
  --border-control: #767f8a;
  --border-strong: #111827;
  --text-primary: #111827;
  --text-muted: #4a5568;
  --accent: #111827;
  --link-default: #111827;
  --link-hover: #4a5568;
  --btn-primary-bg: #111827;
  --btn-primary-text: #ffffff;
  --btn-primary-hover: #374151;
  --btn-secondary-bg: #d8dde3;
  --btn-secondary-text: #111827;
  --btn-secondary-hover: #c5ccd4;
  --grad-hero: linear-gradient(135deg, #f4f6f8 0%, #d8dde3 100%);
  --grad-accent: linear-gradient(135deg, #4a5568 0%, #111827 100%);
  --focus-ring: rgba(17, 24, 39, 0.3);
  --shadow-card: 0 2px 8px rgba(17, 24, 39, 0.05);
}

/* ⑦ Silver Luxe */
[data-theme="silver-luxe"] {
  color-scheme: light;
  --bg-base: #f8f8f8;
  --bg-subtle: #efefef;
  --bg-card: #dcdcdc;
  --bg-card-hover: #d0d0d0;
  --border-subtle: #bebebe;
  --border-control: #717680;
  --border-strong: #1f2937;
  --text-primary: #1f2937;
  --text-muted: #4b515c;
  --accent: #8a8f98;
  --link-default: #1f2937;
  --link-hover: #4b515c;
  --btn-primary-bg: #1f2937;
  --btn-primary-text: #f8f8f8;
  --btn-primary-hover: #374151;
  --btn-secondary-bg: #dcdcdc;
  --btn-secondary-text: #1f2937;
  --btn-secondary-hover: #bebebe;
  --grad-hero: linear-gradient(135deg, #f8f8f8 0%, #dcdcdc 55%, #bebebe 100%);
  --grad-accent: linear-gradient(135deg, #bebebe 0%, #8a8f98 100%);
  --focus-ring: rgba(31, 41, 55, 0.3);
  --shadow-card: 0 6px 18px rgba(31, 41, 55, 0.08);
}

/* ⑧ Crimson Gothic */
[data-theme="crimson-gothic"] {
  color-scheme: dark;
  --bg-base: #090909;
  --bg-subtle: #16070a;
  --bg-card: #3a0b14;
  --bg-card-hover: #4d101c;
  --border-subtle: #6d1221;
  --border-control: #b84459;
  --border-strong: #cc294d;
  --text-primary: #f3f3f3;
  --text-muted: #c4a5ac;
  --accent: #b11e3f;
  --link-default: #e05272;
  --link-hover: #f3839b;
  --btn-primary-bg: #b11e3f;
  --btn-primary-text: #f3f3f3;
  --btn-primary-hover: #961733;
  --btn-secondary-bg: #3a0b14;
  --btn-secondary-text: #f3f3f3;
  --btn-secondary-hover: #6d1221;
  --grad-hero: linear-gradient(135deg, #090909 0%, #3a0b14 60%, #6d1221 100%);
  --grad-accent: linear-gradient(135deg, #6d1221 0%, #b11e3f 100%);
  --focus-ring: rgba(204, 41, 77, 0.5);
  --shadow-card: 0 10px 28px rgba(0, 0, 0, 0.65);
}

/* ⑨ Black Rose */
[data-theme="black-rose"] {
  color-scheme: dark;
  --bg-base: #120a0a;
  --bg-subtle: #1e0b0b;
  --bg-card: #2a0d0d;
  --bg-card-hover: #3b1212;
  --border-subtle: #5e181a;
  --border-control: #a84446;
  --border-strong: #e53935;
  --text-primary: #ffffff;
  --text-muted: #cbb2b2;
  --accent: #e53935;
  --link-default: #f4625e;
  --link-hover: #ff8a87;
  --btn-primary-bg: #a11217;
  --btn-primary-text: #ffffff;
  --btn-primary-hover: #c92320;
  --btn-secondary-bg: #2a0d0d;
  --btn-secondary-text: #ffffff;
  --btn-secondary-hover: #471515;
  --grad-hero: linear-gradient(135deg, #120a0a 0%, #2a0d0d 55%, #a11217 100%);
  --grad-accent: linear-gradient(135deg, #a11217 0%, #e53935 100%);
  --focus-ring: rgba(229, 57, 53, 0.5);
  --shadow-card: 0 10px 28px rgba(0, 0, 0, 0.6);
}
```

---

## 5. UI コンポーネント・レイアウト指針

全テーマで崩れず統一感とアクセシビリティを保つための基本設計ルールです。

### タイポグラフィ・スペーシング・角丸・モーション

```css
:root {
  --font-sans: "Inter", "Noto Sans JP", system-ui, -apple-system, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, monospace;

  --radius-sm: 6px;
  --radius-md: 12px;
  --radius-lg: 18px;
  --radius-full: 9999px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --space-12: 48px;

  --transition-fast: 150ms cubic-bezier(0.2, 0.8, 0.2, 1);
  --transition-theme: 300ms ease;
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --transition-fast: 0ms;
    --transition-theme: 0ms;
  }
}
```

### 基本コンポーネントの適用例

- **ページ全体 (`body`)**: `background: var(--bg-base); color: var(--text-primary); transition: background-color var(--transition-theme), color var(--transition-theme);`
- **カード**: `background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); box-shadow: var(--shadow-card);`（ホバー時は `--bg-card-hover` / `--border-strong` へ遷移）
- **フォーム入力欄 (`input`, `select`, `textarea`)**: `border: 1px solid var(--border-control);` を使用して 3.0:1 以上の境界コントラストを確保
- **Primary ボタン**: `background: var(--btn-primary-bg); color: var(--btn-primary-text); border-radius: var(--radius-sm);`（ホバー時は `--btn-primary-hover`）
- **テキストリンク**: `color: var(--link-default); text-decoration: underline; text-underline-offset: 3px;`（ホバー時は `--link-hover`、色のみに依存しない識別性を確保）
- **フォーカス表示**: `:focus-visible { outline: 2px solid var(--border-strong); outline-offset: 2px; box-shadow: 0 0 0 4px var(--focus-ring); }`

---

## 6. テーマ切り替えロジック例（TypeScript）

ランダム切り替えおよび手動切り替えを行う場合の型定義とヘルパー例です。

```ts
export const THEMES = [
  "industrial-mode",
  "urban-street",
  "theater-red",
  "neo-future",
  "summer-pop",
  "modern-uniform",
  "silver-luxe",
  "crimson-gothic",
  "black-rose",
] as const;

export type ThemeId = (typeof THEMES)[number];

/** 特設ページ向けテーマ（⑤）を除外した通常ローテーション候補 */
export const ROTATION_THEMES: readonly ThemeId[] = THEMES.filter((theme) => theme !== "summer-pop");

export function pickRandomTheme(pool: readonly ThemeId[] = ROTATION_THEMES): ThemeId {
  return pool[Math.floor(Math.random() * pool.length)];
}

export function applyTheme(theme: ThemeId): void {
  document.documentElement.dataset.theme = theme;
}
```
