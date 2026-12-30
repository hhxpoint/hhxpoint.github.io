# 《蟹蟹你》简体化、展签物料重制与小程序分包移植

2026-12-30

- 简体化：仓库文案、展签 `src/data/games.ts`、内嵌运行包 `public/play/xiexieni/` 与上游 `xiexieni` 仓 `js/`、`index.html`、`xiexie.css` 全部由繁体转为简体中文；`game-600.woff2` / `game-900.woff2` 按简体字表重新子集化（Chiron GoRound TC，OFL 1.1，`OFL.txt` 随字体保留）。
- 展签物料：7 张实拍画廊图（`xiexie-*.webp`）与海报 `xiexieni-poster.jpg` 重新截取简体画面（「沿着灯笼和烟火跑进夕阳」等字句已简体）；15 秒 1280×720 宣传视频 `xiexieni-promo.mp4` 重新录制为简体 UI。
- 验证：`npm run check && npm run build && npm run verify` 通过；`work/e2e-dist.mjs` 对 `dist` 实测 `FAILURES []`（海报与画廊加载、宣传视频时长 15s 正常播放、Range 请求 206、`/play/xiexieni/` 标题与 11-2 胶囊、11-5 直达、手机详情页与列表无横向溢出）。
- 微信小程序移植：新增 `xiexieni` 仓 `mp/`（`dom-shim.js`、`mp-ui.js`、`entry.js`）与 `tools/build-miniprogram.mjs`，原生 `<canvas type="webgl">`（WebGL2）竖版分包 `packageCrab` 同步进「一路向晚」所在小程序项目 `answer` 的 `1.64.7`。
