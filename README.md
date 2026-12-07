# 籠城日和

昼は物資集めと家の補強、夜は押し寄せるゾンビから家を守る一人用ゲーム。AIなし、スマホ縦画面のPWA。

公開先：https://zenithextremers.github.io/rojo-biyori/

## ファイル
- `js/data.js`：数値（ゾンビ・補強・武器・物資・知恵・ランク）。難しさの調整はここ
- `js/game.js`：進行と描画（朝→昼→夕方→夜→夜明け）、保存
- `js/world.js`：町の自動生成と建物・家の絵
- `js/sprites.js`：人・ゾンビ・道具のドット絵（コードで描画）
- `js/audio.js`：BGMと効果音（その場で合成）
- `js/main.js`：画面のボタン、指の操作、更新の確認
- `sw.js`：オフライン対応と更新

## 公開するとき
1. `js/data.js` の `VERSION` と `sw.js` の `VER` を上げる
2. 画面の文字を増やしたら `tools/font.py` で字体を作り直す（元は npm の `@fontsource/dotgothic16`）
3. main に push する

新しい版は開いたときに自動で取り込む。遊んでいる途中は読み込み直さず、次の朝かタイトルで切り替わる。

## 確認用
`?debug` を付けて開くと `window.RB` から状態を触れる。

## 保存
端末の localStorage（`rb_run`＝その日の朝、`rb_meta`＝記録と知恵）。

字体：DotGothic16（SIL Open Font License、`fonts/OFL.txt`）
