# 2026-12-25 游戏图录 `/games/`、灵动 3D 升级与 `/papers/` 头部改版开发记录

> 状态说明：本批与下载中心批次（`02e680f`）及合并 `origin/main` 的 `5b017e7` 一并提交、通过代理推送 `main` 并部署到唯一源站 `https://hhxpoint.github.io`。全站没有 `.io` 短域名；`hhxpoint/resume` 同名仓库 Pages 全程保持关闭（上线前后均用 `gh api` 核验）。

## 1. 需求与最终格局

1. `/papers/`：去掉两侧竖排水印（`.folio-margin`），头部参照 `/competitions/`（AI 赛事雷达）做得大气协调，整体版式与打印稳健。
2. 新增游戏图录三层结构：
   - `/games/` 总览图录（与作品图录同一视觉语言）；
   - `/games/<slug>/` 展签页（纯代码图版、15 秒实机宣传片、图版画廊、键位、快捷模式、源码与运行说明）；
   - `/play/<slug>/` 同源挂载游戏本体，点击即玩，不跳外链、不装模拟器。
3. **核心硬指标**：多款游戏要达到《借殼逃生》那种灵动的 3D 画面与手感，结合《飞鸟和蝉》的开发经验改进，稳健做好。

最终五款格局：

| 图录编号 | 游戏 | slug | 技术形态与挂载 | 15s 实机片 | 源码仓可见性（`gh api` 核实） |
| --- | --- | --- | --- | --- | --- |
| LUDUS I | 飞鸟和蝉 | `bird-cicada` | Three.js 3D 旗舰跑酷 + 本地 Pyodide WASM Python 判题（Web Worker） | 有（带配乐，原有） | 私有仓（`repoUrl: null`，本体与判题运行时公开挂本站） |
| LUDUS II | 一路向晚 | `toward-dusk` | Three.js r162 + 手写 GLSL 手绘风无尽跑酷，精修灯串暮色版 | 有（15.00s，无音轨） | 公开仓（MIT，文案注明本站挂载精修升级版） |
| LUDUS III | 鹈鹕再上路 | `pelican-back-on-the-road` | 自研 Three.js 3D 海岸单车跑酷 + 完整保留的原手绘 2D `classic/` 双本体 | 有（15.00s，无音轨） | 公开仓为原手绘 2D 版，`repoNote` 如实写明，本站挂 3D + 2D 双版 |
| LUDUS IV | 小王子 · 星旅 | `petit-prince-starlight` | Three.js r170 + TypeScript + 自定义 GLSL 注入 + HalfFloat HDR 泛光，球形重力星球漫游 | 有（15.00s，无音轨） | 公开仓（文案注明本站挂载精修 3D 渲染升级版） |
| LUDUS V | 糖葫芦历险记 | `tanghulu-adventure` | 微信小游戏同源 Canvas 2D + 轻量 `web-wx.js` 兼容壳实时运行 | 无（竖屏原生图版展位） | 如实标注同源代码与浏览器兼容壳，不冒充 3D |

## 2. 页面与设计实现

- **数据层** `src/data/games.ts`：五款游戏的 genre、tech、facts、tags、image/imageAlt/caption、`video`（src/poster/durationLabel/caption）、`quickModes`、`gallery`、`highlights`、`controls`、`platformNote`、`originNote`、`repoNote`。所有参数都来自源码或运行时实测（例如向晚 `speedStart 8.6`、携光上限 40、5 光点一盏灯、每盏灯推后 `0.86 h`、滑翔 6s/磁力 10s/护盾 30s/顺风 5s；鹈鹕 `ZONE_LEN 560`、四字狂潮 `7.4s` × `1.28` 速度、连击窗 `3.4s` 最高 ×8、`COMBO` 阶梯、滑道 `0.64s`）。
- **总览** `src/pages/games/index.astro` + `src/styles/games.css` + `src/components/LudusSketch.astro`（纯代码 SVG 图版，遵守纸墨朱砂字体与配色纪律）。五款快速索引卡、交错图版条目、四条 `NOTAE HONESTAE` 游玩手记（同源路径、Pyodide 预热、3D 着色器编译与鹈鹕双版本、私有仓与 wx 同源说明）。
- **详情** 复用 `src/pages/games/[slug].astro`（注意：有 `video` 时只渲染 `game.gallery`，主图必须同时放进 `gallery`）。
- **导航与 OG**：`src/data/site.ts` 加入游戏入口；`scripts/make-brand.mjs` 的 `gameOgList` 更新四款 3D 的 tagline/meta/图版，`npm run brand` 生成 `public/og/games.png` 与 5 张 `games-<slug>.png`，全部 Read 目检中文宋体、朱砂与斜体拉丁正常。
- **dev 路由**：`astro.config.mjs` 把原 `resume` 专用 dev 中间件泛化为 `publicDirectoryIndex`（白名单 `resume|papers|play/<slug>`，非 `/` 结尾 301 且保留 query），本地 `astro dev` 与 GitHub Pages 行为一致。
- **类型检查边界**：`tsconfig.json` 的 `exclude` 增加 `"public"`。此前 `include: ["**/*"]` 让 `astro check` 检查 `public/play/` 原生游戏 JS，产生数百条 `ts(6133)` warning 并触发 V8 默认 4GB 堆 OOM；排除后 `astro check` 回到 0 errors / 0 warnings（仅历史文件 32 条 hint）。
- **`/papers/` 改造**：`public/papers/index.html` 移除两侧 `.folio-margin` 竖排水印 DOM 与样式，头部按赛事页尺度放大标题与版心层级，重排首屏留白与信息节奏，保留原有目录索引、筛选与 `.ics` 下载。

## 3. 灵动 3D 升级要点（借殼级手感与画面）

### 3.1 鹈鹕再上路（3D 主版自研）
- 路面正圆青海波扇纹地章：修复 `CanvasTexture` 只设 `wrapS` 未设 `wrapT` 导致纵向夹边的问题，并用 `512×2048` 画布匹配长条路面 UV 纵横比，正圆不再拉成椭圆。
- 借殼水道式巨浪走廊：巨浪不是身后的背景板，而是从两侧横向包夹赛道的绿松石竖丝水墙（竖向水丝 GLSL、底部白沫水雾、窄厚浪唇口），追焦镜头两侧推进。
- 街机灵动细节：二段振翅（`FLAP_V`）、按住展翼低重力滑翔、冲浪跳台保底翱翔、四字「乘風逐浪」7.4 秒狂潮（1.28 倍速撞碎得分）、果冻/大闸蟹弹跳机关、四字连击倍率、四海域每 560m 循环换景。
- 键位严格按源码核对（去掉了未绑定的 `R` 与 `Shift` 键位宣称），URL `?auto=1` 同时直达开局并开启 Bot 自动驾驶。

### 3.2 一路向晚（灯串暮色精修版）
- 吉卜力墨线 + 朱色鸟居灯拱、成排暖灯笼、彩旗、花带与远山天色连续插值；暖光晕与速度径向模糊；相机横滚与落地回弹。
- 光即时间机制：拾光攒提灯，够 5 光点亮石灯推后目标时刻 0.86h；`hour` 平滑追踪 `targetHour`（可改 `game.targetHour` 推进天色而不冻结；URL `?hour=` 调 `forceHour` 冻结天空，故快捷入口文案明确标注「固定金晚霞时刻」）。

### 3.3 小王子 · 星旅（渲染升级版）
- Three r170 + TypeScript（Vite 6 构建）字节级镜像 `dist/` 到 `public/play/petit-prince-starlight/`。
- `onBeforeCompile` GLSL 风摆/暖色轮廓光/HDR 自发光；弧形实例草（balanced 约 8.2k）与五瓣花、蝴蝶 InstancedMesh、玻璃罩暖灯串；合并静态网格使 draw calls 约 128–206。
- HalfFloat HDR bloom（threshold 1.05）+ ACES + 速度径向模糊；临界阻尼相机弹簧与落地回弹。公开链接不清空已有本地存档。
- 星球调试 id 真实列表为 `["b612","lamplighter","merchant","king"]`（`lamplighter` 在界面上对应 B-329 点灯人星球）。

## 4. 15s 宣传片与纯净图版制作

- 四支新/核宣传片中三支新录（向晚、鹈鹕、小王子）均用静态伺服 `public/`（或构建产物）+ Playwright Chrome（D3D11 硬件加速 flag）录制 PNG 序列，再用 ffmpeg 编码：
  - 统一 `libx264 -preset slow -crf 20`、BT.709 色彩矩阵与标记、`yuv420p`、30fps 输出、`-frames:v 450`、`+faststart`，无首帧淡入。
  - 向晚与鹈鹕：虚拟 rAF 时钟 / `__PG` fixed-step（1/30 s 步长），450 帧原生步进。
  - 小王子：HalfFloat HDR + bloom 在虚拟时钟下逐帧渲染很慢（450 帧需 20–30 分钟），改用 `960×540` + `?quality=balanced` + 15fps 步进只录 225 帧（约 2.5 分钟），ffmpeg `-framerate 15` 输入 + `-vf "fps=30,scale=1280:720:flags=lanczos,format=yuv420p"` 输出 450 帧 30fps，三段切 B-612 黄昏 / B-612 星夜 / 点灯人星球。
  - `ffmpeg -i` stderr 实测四支（含原有鸟蝉）均为 `Duration: 00:00:15.00`、H.264、`yuv420p(tv, bt709)`、1280×720、30 fps。三支无音轨新片在 caption 中均未宣称配乐。
- 图版教训与处理：
  - 海域大字横幅与提示横幅（`#banner`）显示 2.4 秒，且 Bot 会撞网/落水/跳台造成大字遮挡。干净图版隐藏瞬时 `#banner` toast，并按仿真状态（`hp===3`、`!flying`、`stumbleT<=0`、`y<0.2`）扫描多 seed 挑帧，再逐张 Read 目检。
  - 小王子 debug 跳图默认有 0.8s 过渡且 HUD 会滞后（曾出现 B-612 画面配 B-329 19:19 左上 HUD 的错配），最终选用子智能体已核验 HUD 与场景一致的四张真机图（卷首地平线、17:15 黄昏花田、21:17 星夜灯串萤火星座、B-329 19:20 点灯人）。
  - 图注全部按选定 PNG 的真实画面修订（如蓝调渔火写暖灯彩旗与白帆剪影、午后图版不虚构远山风车）。11 张新 webp 用 sharp `quality:84` 生成到 `src/assets/games/`（糖葫芦 3 张竖屏图不动）。

## 5. 双版本共存与 SW 隔离

- `/play/pelican-back-on-the-road/classic/` 完整保留原手绘 2D（水粉 gouache 画风与 3/4 拍代码华尔兹），3D 封面有「经典手绘 2D 版 →」，classic 左上角有固定回跳 3D 链接。
- `classic/sw.js` 缓存名 `pelican-road-classic-v2`，只拦截 `classic/` 前缀路径的 `fetch`，作用域不越界到 3D 版。

## 6. 验证与上线记录

### 静态检查、构建与仓库卫生

- `npm run check`：`astro check` **0 errors / 0 warnings**（32 条历史 hints 全部来自既有文件，新组件 `LudusSketch.astro` 的 1 条未用变量 hint 已顺手清理），`resume` 子项目 `tsc --noEmit` 通过。
- `npm run build`：**99 页**构建成功（含 resume Vite 子构建）；`npm run verify`：**5215 条内部链接**与 **55 个必需文件**（含 4 支 mp4、4 张 poster、5 个本体 `index.html`、classic `index.html`、6 张 OG）全部存在。
- 全站没有 `.io` 短域名；`hhxpoint/resume` 同名仓库 Pages 上线前后均保持 404 关闭状态。

### 本地 `dist/` Playwright 真机 E2E（Chrome + D3D11，支持 HTTP Range 的静态伺服）

- **点击链路**：首页导航点击「游戏」→ `/games/` → 点击条目进 `/games/toward-dusk/` → 点击「直接开玩」→ `/play/toward-dusk/` 全程真实跳转成功，无外链、无模拟器。
- **15 秒宣传片**：鸟蝉、向晚、鹈鹕、小王子四支 mp4 在详情页实测 `duration === 15` 且 muted `play()` 后 `currentTime > 0`，全部正常播放；0 媒体 404。
- **鸟蝉本地 Pyodide 离线判题**：
  - `judgeStatus` 显示 `Python 就绪 · 本地离线判题`（带 `ready` class）；
  - 参考解 `pz.ref` 5/5 `ok:true`（约 133ms），初始模板 `pz.starter` 5/5 `ok:false`（约 48ms），证明真实跑断言而非写死结果；
  - 真实点击 `#btnRunJudge` 按钮后 `ui.duel.lastResults` 更新、界面出现「通过」seal 并写入 localStorage；
  - 全程请求 **100% 同源**，**0 外部 CDN 请求**、**0 pageerror**、**0 HTTP ≥ 400**。
- **实玩与键鼠输入**：
  - 向晚 `?autoplay=1&seed=4242`：`state:"run"`，奔跑距离 `18 → 24` 持续推进，`__td.errors` 为 0；
  - 鹈鹕 `?auto=1`：`state:"run"`，得分 `81.8 → 92.0` 推进，按 `d` 后 `lane` 由 `0 → 1`；classic 的 Service Worker scope 严格只有 `.../play/pelican-back-on-the-road/classic/`，不劫持 3D；classic 左上角 `../` 回跳链接与 3D 封面链接均经真实点击验证双向互通；
  - 小王子 `?play=1&instant=1`：`phase:"playing"`，按住 `w` 键角色实体 `game.prince.group.position` 两次实测位移分别 `dx=-1.0857, dz=4.3002` 与 `dx=-2.3438, dz=3.0768`（球形重力下真实移动）；`?planet=lamplighter&play=1` 正确落到 `activePlanet:"lamplighter"`；
  - 糖葫芦试玩壳：点击 canvas 与方向键/空格后 0 pageerror，localStorage 写入 `tanghulu-web:tanghulu_save`；屏外 `loading="lazy"` 竖屏图滚动到位后 `complete:true, naturalWidth:239` 正常加载（全页截图里未滚到的浅框只是 lazy 截屏时序现象）。
- **溢出与版式**：`/games/`、5 个详情页、`/papers/` 在 **1440 / 1920 / 390** 三档宽度下 `scrollWidth - innerWidth` 全部为 **0**；`/papers/` DOM 中 `.folio-margin` 数量为 **0**，桌面 `h1` 字号 **74.88px**，大于 `/competitions/` 的 **67.68px**。`npm run brand` 重出 6 张 `games*.png` OG 并逐张目检字体与朱砂合格；`npm run capture` 更新 README 截图（含 `games.png`、`papers.png`）。

### A4 打印 PDF 逐页目检闭环（本轮额外打磨）

首轮导出的 PDF 存在「跳到正文」黑块每页重复、原生 `<video>` 播放控制条上纸、纸纹伪元素 `mix-blend-mode` 导致整页栅格化（图录 30.25MB / 22–41 页、论文历 65.9MB）、竖屏展位文字被挤成单字竖排跨页溢出、「玩法与键位」标题孤悬页底等问题。经 `@media print` 专项治理（隐藏 `body::before/after` 与 SVG `filter`、`beforeprint` 移除 `video[controls]`、竖屏展位改单列并限高 280px、标题 `break-after: avoid` 与单卡片 `break-inside: avoid`、论文历十馆名录打印只留紧凑表头而完整保留 98 张标本卡），最终导出并逐页 Read 目检通过：

- `/games/` 总览：**7 页，1.41 MB** 纯矢量 A4（封面与索引 + 五款各一整页图版 + 手记卡片）；
- `/games/pelican-back-on-the-road/` 详情：**3 页，2.09 MB** 纯矢量 A4（键位表与图文无截断）；
- `/papers/`：**22 页，1.36 MB** 纯矢量 A4（98 张标本卡双列零截断、白底干净、无菜单/筛选按钮混入）。

### 上线与 CI

- 本批与下载中心批次 `02e680f`、合并 `origin/main` 的 `5b017e7` 一并推送 `main`；`Deploy site`（`check → build → verify → deploy-pages`）与线上 `https://hhxpoint.github.io` 实测结果随提交记录与项目 memory 归档。
- 经验已同步沉淀到 `.qoder/skills/ink-editorial-design/references/games-and-promos.md`（并字节同步用户级 skill），新增第 7 节「图录与论文历 A4 打印实测坑」。
