# Claude Showreel 2026

15秒・6つの場面でできたモーショングラフィックスのショーリールです。

- `claude-showreel.mp4` … 書き出した動画（1920×1080、30fps、H.264、音つき）
- `index.html` … 動画の元になっているページ。ブラウザで開くと、その場で描いて再生します（一時停止・場面ジャンプあり）
- `render.mjs` … `index.html` を1コマずつ描いて MP4 にするスクリプト。効果音もこの中で合成しています
- `fonts/` … 使っているフォント（Bricolage Grotesque、IBM Plex Mono。どちらも SIL Open Font License）

## 場面

| 時間 | 場面 |
| --- | --- |
| 0.0–1.8 秒 | カウントダウン |
| 1.8–4.4 秒 | 動く文字（MOTION / DESIGN） |
| 4.4–7.2 秒 | 動きのグラフで図形が変わる |
| 7.2–9.8 秒 | 1,296個の点の波 → FLOW |
| 9.8–12.0 秒 | アニメーションの12のルール（7つ） |
| 12.0–15.0 秒 | エンドカード |

## 作り直すとき

```sh
node showreel/render.mjs            # showreel/claude-showreel.mp4 を上書き
node showreel/render.mjs out.mp4    # 別の名前で保存
```

Playwright（Chromium）と ffmpeg が必要です。ffmpeg は `FFMPEG` 環境変数、`imageio-ffmpeg` に入っているもの、PATH 上のものの順に探します。
