# 灵动 3D 游戏升级、双版本共存与 15s 实机宣传片工作流

沉淀自游戏图录 `TABULA LUDORUM`（`/games/` → `/games/<slug>/` → `/play/<slug>/`）批次（2026-12-24 至 2026-12-25）。适用于：把平铺/2D 小游戏升级到「借殼逃生级」灵动 3D、把 HTML 游戏本体同源挂进静态站并在展签页放 15s 实机片与纯净图版。

## 1. 游戏图录的三层 URL 与纯代码展签

- 三层路径固定：`/games/` 总览图录（像作品图录 `TABULA I` 一样展览）→ `/games/<slug>/` 展签（图版、15s 宣传片、键位表、快捷模式、源码诚实说明）→ `/play/<slug>/` 同源可玩本体。
- 展签视觉与站内容器分离：外层页面严守纸墨朱砂（暖纸 `#f5efe1`、铁胆墨 `#2a241b`、朱砂 `#b73519` 3–6%，中文直立 Noto Serif SC 400/600，拉丁与数字 Instrument Serif 斜体），页内首图可用纯代码 SVG 器物图版（本批 `LudusSketch.astro` 画飞鸟/纸飞机/竹阵等线条图版）；进入 `/play/` 后游戏内部 UI 保持自己的活泼街机风，不强行套手稿滤镜。
- Astro 详情页若写成 `const galleryItems = game.video ? game.gallery : [{主图}, ...game.gallery]`，有视频的条目就**只渲染 `gallery`**——主图 import 必须同时放进 `gallery[0]`，否则详情页画廊漏掉主图。
- OG 样板用纯代码 SVG/Sharp 批量出：每张改 `gameOgList` 的 tagline、meta、image、caption，`npm run brand` 后**必须 Read 全部生成的 PNG** 目检中文是否豆腐块、拉丁是否斜体、裁切是否切掉角色。
- `public/<dir>/` 独立 HTML 在 dev 下的目录索引统一走 `astro.config.mjs` 里的 `publicDirectoryIndex` 插件（`enforce: 'post'` + 返回的 post hook 内 `server.middlewares.stack.unshift` 到 index 0，白名单正则 `^(?:resume|papers|play\/[a-z0-9_-]+)$` 且检查 `public/<dir>/index.html` 存在才接管，支持 `/dir` → `/dir/` 301 保留 query）。绝不为它建 `src/pages/<dir>.astro`（与 `dist/<dir>/index.html` 冲突）。

## 2. 「借殼逃生」级灵动 3D 改进清单（按实测有效的收益排序）

1. **环境水体与浪要有体积包围感**：巨浪/潮水不要放玩家身后当背景板，而要做横向包夹赛道的绿松石竖丝水墙——竖向奔涌水丝（GLSL 条纹滚动）、底部白沫水雾与窄厚白色浪唇口，追焦在镜头两侧推进。
2. **程序化贴图的两个隐形坑**：
   - `CanvasTexture` 用 `wrapS = RepeatWrapping` 时**必须同时设 `wrapT = RepeatWrapping`**（如青海波正圆扇纹地章），否则纵向被夹边拉伸。
   - 画布像素尺寸比例要匹配世界 UV 矩形纵横比（例如路面长条区用 `512 × 2048` 画布），否则正圆变椭圆。
3. **手绘感与墨色笔触**：顶点着色器或 `onBeforeCompile` 注入风摆（草叶/花冠按高度加权摆动）、手绘感色带断层（stepped color ramp）与暖色轮廓光；吉卜力感靠朱色鸟居灯拱 + 成排暖灯笼 + 彩旗 + 暖光晕 + 速度径向模糊叠出来，而不是单靠后期泛光。
4. **HDR 后期与实例化预算**：HalfFloat render target + threshold ≈1.05 的 bloom + ACES tone mapping；草花蝴蝶用 InstancedMesh（约 8.2k 草 balanced / 12k high），合并静态网格控制 draw calls 在 130–210 区间；检测不到独显或移动端自动降档 `balanced`。
5. **镜头手感**：临界阻尼弹簧跟随 + 横滚（lean）+ 落地回弹，让角色有「重量与回弹」；有固定步长接口（如 `stepFixed(dt)`）的游戏手感稳定且极易自动化截图。
6. **诚实的数据与仓库可见性**：源码仓是 2D 旧版而站上挂 3D 升级版时，`repoNote`/`originNote` 明确写「公开源码仓为原 2D 版 · 本站挂载 3D 升级版」，不伪造「源码已同步」；GitHub 私有仓 `repoUrl` 设 `null`，不挂 404 外链。

## 3. 双版本共存与 Service Worker 作用域隔离

- 原 2D 版完整保留在子目录 `/play/<slug>/classic/`，新版放 `/play/<slug>/`，两边各放固定切换入口（3D 封面按钮「经典手绘 2D 版 →」、classic 左上角固定「← 新版 3D」）。
- **SW 隔离三件套**（缺一不可）：
  1. `classic/sw.js` 的 `fetch` 拦截里判断 `new URL(event.request.url).pathname.startsWith('/play/<slug>/classic/')`，非子路径直接 `return` 不响应；
  2. Cache Storage 缓存名加 `-classic-` 独立后缀并 bump 版本（如 `...-classic-v2`），activate 清理旧 classic 缓存时不动其他缓存；
  3. 3D 页内若注册过 SW 或 classic 注册 SW，验证 `navigator.serviceWorker.getRegistrations()` 的 scope 只含 `.../classic/`，不劫持同级 3D 请求。

## 4. 15 秒实机宣传片录制管线

### 4.1 统一编码规格
- 输出：MP4 H.264 High、`yuv420p`、BT.709 色彩标记、1280×720、30 fps、精确 **15.00 s**（`-frames:v 450`）、`+faststart`、无首帧黑淡入。
- ffmpeg 命令模板：
  ```
  ffmpeg -y -framerate 30 -i dir/f_%04d.png -frames:v 450 \
    -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
    -c:v libx264 -preset slow -crf 20 \
    -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart out.mp4
  ```
- 无 ffprobe 时用 `ffmpeg -i out.mp4` 的 stderr 检查 `Duration: 00:00:15.00` 与 Stream 参数。工具链没有 ffprobe 不代表要装新依赖。

### 4.2 两种驱动方式（按游戏接口选）
- **内置 fixed-step 优先**：例如 `__PG.setFixedMode(true)` + `__PG.stepFixed(1/30)`，若 `renderer` 开了 `preserveDrawingBuffer: true`，步进后直接 `page.screenshot` 即可稳定拿到帧，无需覆写 rAF。
- **无 fixed-step 的 Three 游戏用虚拟 rAF 时钟**：在 `page.addInitScript` 注入：
  ```js
  let vnow = 1000; const q = [];
  performance.now = () => vnow;
  window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
  window.cancelAnimationFrame = () => {};
  window.__stepRAF = (dtMs) => { vnow += dtMs; const b = q.splice(0, q.length); for (const cb of b) cb(vnow); };
  ```
  注意两点：
  - 初始化/boot 阶段每个步进循环之间要插真实 `await page.evaluate(() => new Promise(r => setTimeout(r, 25)))`，让 `compileAsync`、动态 import 与 Promise microtask 真正跑完（虚拟时钟只推进 `performance.now` 和 rAF，不会替你跑事件循环）。
  - **重 HDR 场景降采样提速**：HalfFloat HDR + bloom 在虚拟时钟逐帧步进下每帧可达 1.2–5 s，硬录 450 帧要 20–30 分钟。改为 `960×540` 视口 + `?quality=balanced` + 按 `1000/15` ms 步进只录 **225 帧**，ffmpeg 输入 `-framerate 15` 配合 `-vf "fps=30,scale=1280:720:flags=lanczos,format=yuv420p"` 输出 450 帧，2 分多钟录完且画面流畅。

### 4.3 模拟按键细节
- 看源码监听的是 `e.code` 还是 `e.key.toLowerCase()`：监听 `e.key` 的游戏派发 `new KeyboardEvent('keydown', { key: 'w', bubbles: true })`，传 `code: 'KeyW'` 无效。用 `page.keyboard.press` 或手动 dispatch 前先核对源码。

## 5. 纯净图版选帧陷阱（最容易翻车的一步）

- **瞬时横幅 toast 寿命**：中央大字横幅（如海域名、跳台提示）常显示 2.4 s 仿真时间，120 帧@60fps（2.0 s）时还没退。纯净摄影图版可以直接 `document.getElementById('banner').style.display = 'none'` 隐藏这条瞬时 toast（保留比分、心、倍率等常驻 HUD），这比干等帧数可靠。
- **Bot 自动演示会撞车/落水/跳台**：用 Bot 跑出来的自动帧不能闭眼直接用——鹈鹕 Bot 在 3.1 s 左右会撞渔网触发「渔网缠住了！」、跌进水洼或踩冲浪跳台飞到高空。**按真实仿真状态筛选帧**：`hp === 3 && !flying && stumbleT <= 0 && y < 0.2`（巨浪图额外要求 `surgeOn`），不满足就换 seed 重跑（每次 10 个 seed 几秒跑完），截完**必须逐张 Read 目检**。
- **debug 跳图后的 HUD 与过渡滞后**：小王子 `debugPlanet(id)` 默认有 `0.8 s` 传送过渡，`debugHour(h)` 的覆盖值可能在过渡结束时被重置，导致「画面已到 B-612 玫瑰园，左上 HUD 仍显示 B-329 19:19」。解法：URL 带 `?instant=1`（或 `game.instant = true`）或跳图后连续步进 ≥90 帧让过渡和 HUD 同步，并核对左上地名/时刻与右侧心愿清单是否属于该星球。
- **sharp 只有异步 API**：`sharp(...).jpeg({quality:90}).toFile(p)` 返回 Promise，没有 `toFileSync`（写 `toFileSync` 会抛错，但前面已执行的 mp4 编码不会回滚，排查时容易误判为整脚本失败）。
- **抽帧查片**：成片后从 `frames-*` 里抽首/中/尾多张 PNG Read，检查是否有黑帧、严重穿模、与图注不符的时刻/地名，再把选中的 PNG 转 webp（`quality: 82–85`），并据真实画面微调图注文字（不要在图注里写画面里看不见的风车、灯塔光束或错误时刻）。

## 6. 上线前 CI 与静态站构建的硬教训

- **`astro check` 的 OOM 与海量 warning 根因**：`tsconfig.json` 若写 `"include": [".astro/types.d.ts", "**/*"]`，`public/play/` 下成百上千行独立浏览器游戏 JS（非 TS、非 Astro 模块）会被拉进类型检查，产生数百条 `ts(6133)` 未用变量 warning，并把 V8 默认 4 GB 堆撑爆（Mark-Compact heap OOM）。修法：`tsconfig.json` 的 `exclude` 加上 `"public"`（与 `"dist"` 同理，独立静态本体不经 Astro 编译）。构建时若资源大也可设 `NODE_OPTIONS=--max-old-space-size=6144`。
- **`verify-site.mjs` 扩展 `required`**：除 5 个 `play/<slug>/index.html`、详情页与 OG 外，把 4 支 mp4、4 张 poster jpg、`classic/index.html` 全列进 `required`，CI 时防止漏拷二进制媒体。
- **静态伺服 E2E 必须支持 HTTP Range**：`<video>` 读 `duration` 和 `play()` 前进依赖 206 Partial Content；测试服务器收到 `Range: bytes=...` 要返回 `206` + `Content-Range` + `Accept-Ranges: bytes`。
- **鸟蝉本地 Pyodide 判题 E2E 判真**：`worker/judge.js` 用 `new URL('../vendor/', import.meta.url)` 加载本地 WASM 与 `python_stdlib.zip`（Web Worker 内）。E2E 拦截全部请求确认 0 外部域名请求，并同时跑 `pz.ref`（参考解，应全过）与 `pz.starter`（初始模板，应判错）两次 `__BC.judge.judge(...)`，证明不是写死假结果，再点真实 `#btnRunJudge` 按钮验证 UI 链路无 pageerror。

## 7. 图录与论文历 A4 打印实测坑（2026-12-25 实测闭环）

- **纸纹伪元素不隐藏 = 整页栅格化成 3MB/页**：`body::before` / `body::after` 若带 `mix-blend-mode: multiply` 或噪点背景，`@media print` 只改 `body { background: #fff }` 不够，Chromium 会把每一页栅格化成大图（22 页 65.9 MB、41 页 122 MB）。必须同时写 `body::before, body::after { display: none !important }` 并去掉 SVG `filter`（含 `svg rect[filter] { display: none !important }`）。修好后同样页面降到 1.36–2.09 MB 纯矢量 PDF。
- **原生 `<video controls>` 与跳转链接**：`beforeprint` 移除 `controls`、`afterprint` 恢复，海报帧干净输出且无黑色播放控制条；全局 `@media print` 隐藏 `.skip-link`（fixed 定位的跳转链接会在每页左下重复印出黑块）。
- **嵌套 `minmax(0,1fr) auto` 挤压**：卡片右半栏里再套 `1fr auto`（如竖屏展位左说明 + 右 360px 高手机图），打印半栏只剩 ~330px 宽时左文字会被挤成 1 字/列竖排并把行撑到近一页高。打印下改为 `1fr` 单列、隐藏重复说明段、限图片 `height`（约 280px）+ `margin: auto`。
- **大 grid 容器 `break-inside: avoid` 孤儿标题**：多卡片/多列长网格整体 avoid 会把内容整块推到下一页、把标题留在上一页底部；改为标题 `break-after: avoid` + 只对单个卡片（`.card` / `.game-highlight` / `.games-appendix__item`）设 `break-inside: avoid`。论文历打印用 `.hall-body { display: none !important }` 把折叠名录只留紧凑表头，正文完整保留 98 张标本卡。
