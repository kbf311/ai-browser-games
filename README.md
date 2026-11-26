# ai-browser-games

Astro 製のブラウザゲームコレクションサイト。

> **AI エージェント向け注意**: 新規ゲームの追加や移植を行う際、本ドキュメントに必要な規約とテンプレートをすべて記載しています。既存ゲーム（`src/games/*`, `src/pages/games/*`）や `astro.config.mjs` を探索・読み込みする必要はありません。編集対象は下記の **3 箇所のみ** です（`src/pages/index.astro` は先頭の `games` 配列のみ確認してください）。

---

## 技術スタック・前提

- **フレームワーク**: Astro 7 + Vite + Tailwind CSS v4（一覧ページ用）
- **利用可能なパッケージ**: `three`（`^0.170.0`、3D ゲーム用）
- **ビルド出力**: 静的サイト（`npm run build` → `dist/`）
- **既存ファイル補足**: `dev/` は試作コピー用であり本番ビルド対象外。新規ゲーム追加時に `dev/` へ配置する必要はない。

---

## ゲーム追加手順（全 3 ステップ）

ゲーム識別子 `<slug>` は **kebab-case**（例: `my-new-game`）で統一する。

### 1. ゲーム本体を `src/games/<slug>/` に配置

ロジック・スタイル・アセットをまとめる（構成は自由）。

```text
src/games/<slug>/
├── style.css        # ゲーム専用CSS（グローバルリセット含め独立記述可）
├── audio.js         # 音声・Web Audio API（任意）
├── game.js          # ゲームロジック（複数ファイル可、js/ サブディレクトリも可）
└── assets/          # 画像・フォント等（必要な場合のみ）
```

### 2. ページ `src/pages/games/<slug>/index.astro` を作成

- `src/layouts/Layout.astro` は**使わない**（Tailwind やトップページ用スタイルと干渉させないため、完全な `<!DOCTYPE html>` を記述する）。
- `<head>` に共通ファビコンを含める。
- スクリプト読み込みはゲームの構成に応じて **方式 A** または **方式 B** を選ぶ。

#### 方式 A: `?raw` + `<script is:inline>`（標準・2D Canvas / ノベルゲーム向け）

複数 JS ファイル間でグローバル変数・クラスを共有する従来型ブラウザゲーム向け。
`astro.config.mjs` の `minifyRawJs` プラグインにより、本番ビルド時に `.js?raw` はトップレベル識別子を維持（`mangle: { toplevel: false }`）したまま自動 minify される。

```astro
---
import '../../../games/<slug>/style.css';
import audioJs from '../../../games/<slug>/audio.js?raw';
import gameJs from '../../../games/<slug>/game.js?raw';
---

<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="icon" href="/favicon.ico" />
  <title>ゲームタイトル</title>
</head>
<body>
  <!-- ゲーム用 HTML / Canvas / HUD -->

  <!-- 依存順にインライン展開 -->
  <script is:inline set:html={audioJs}></script>
  <script is:inline set:html={gameJs}></script>
</body>
</html>
```

#### 方式 B: ES モジュールバンドル（`three` 等の npm パッケージや `import`/`export` 分割向け）

ES Modules 構成（例: `import * as THREE from 'three'`）の場合は `?raw` を使わず通常の `<script>` からエントリポイントを `import` する（Vite が自動バンドル・minify する）。

```astro
---
import '../../../games/<slug>/style.css';
---

<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="icon" href="/favicon.ico" />
  <title>ゲームタイトル</title>
</head>
<body>
  <div id="game-container"></div>

  <script>
    import '../../../games/<slug>/js/main.js';
  </script>
</body>
</html>
```

#### アセットを使う場合（画像・ローカルフォント）

- **画像（CG・スプライト等）**: `astro:assets` の `getImage` で WebP 化し、HTML からは `gameAssets.xxx`、方式 A の JS からは `window.__GAME_ASSETS__` 経由で参照する。
  ```astro
  ---
  import { getImage } from 'astro:assets';
  import cgTitle from '../../../games/<slug>/assets/cg_title.png';

  const [titleImg] = await Promise.all([
    getImage({ src: cgTitle, format: 'webp' }),
  ]);
  const gameAssets = { title: titleImg.src };
  ---
  <!-- <body> 末尾、ゲーム本体 script の前に配置 -->
  <script is:inline define:vars={{ gameAssets }}>
    window.__GAME_ASSETS__ = gameAssets;
  </script>
  ```
- **ローカルフォント**: `src/games/<slug>/assets/fonts/*.woff2` に置き、CSS 内から相対パス `url('../assets/fonts/xxx.woff2')` で `@font-face` を定義して `index.astro` でその CSS を `import` する。

### 3. `src/pages/index.astro` の `games` 配列にエントリを追加

`src/pages/index.astro` 内の `const games = [ ... ];` の**先頭**に追加する（URL `/games/${slug}/` と新しいタブ遷移は自動生成される）。

```js
{
	slug: '<slug>',
	title: 'ゲームタイトル',
	genre: 'ARCADE SHOOTER', // 大文字英語のジャンル名
	description: 'どんなゲームかをシンプルに1文で記載。',
	badgeClass: 'text-cyan-300 bg-cyan-400/15 border-cyan-400/35',
	hoverClass: 'hover:border-cyan-400 hover:shadow-[0_12px_30px_-12px_rgba(34,211,238,0.45)] focus-visible:border-cyan-400',
	accentTextClass: 'text-cyan-300',
	iconHoverClass: 'group-hover:text-cyan-300 group-focus-visible:text-cyan-300',
},
```

> **Tailwind CSS v4 注意**: クラス名はビルド時の静的解析対象になるため、テンプレート文字列等で動的組み立てせず、完全なクラス文字列をリテラルで記述すること。色バリエーションは `cyan` / `amber` / `sky` / `rose` / `emerald` / `orange` / `fuchsia` 等を適宜選択（`hoverClass` の `rgba(...)` も同系色に合わせる）。

---

## スタンドアロン HTML ゲームからの移植チェックリスト

既存の `index.html` + `style.css` + `*.js` を組み込む場合:

1. `style.css`・`*.js`・アセットを `src/games/<slug>/` へ移動。
2. `index.html` の内容を `src/pages/games/<slug>/index.astro` に移す。
3. `<link rel="stylesheet" href="style.css">` を削除し、フロントマターで `import '../../../games/<slug>/style.css';` に置換。
4. `<script src="...">` を **方式 A**（`?raw` + `<script is:inline set:html={...}>`）または **方式 B**（ES Module `<script>`）に置換。
5. 画像パス直書きがあれば `getImage` + `window.__GAME_ASSETS__` に変換。
6. `src/pages/index.astro` の `games` 配列先頭へ登録。

---

## 検証コマンド

ゲーム追加後は必ずビルドチェックを実行し、Astro / Vite および `minifyRawJs` のエラーがないことを確認する。

```bash
# 本番ビルド検証（必須）
npm run build

# 開発サーバー（バックグラウンド管理）
npx astro dev --background
npx astro dev status
npx astro dev logs
npx astro dev stop
```
