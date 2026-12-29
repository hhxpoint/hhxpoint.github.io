# 2026-12-29 新增游戏 LUDUS VIII《蟹蟹你》（借殼逃生海岸番外）开发记录

> 上游脉络：《鹈鹕再上路》与《蟹蟹你》都源自 `fuzeliang1` 的《借殼逃生》。本次基于我的 fork `hhxpoint/-` 延伸出独立番外仓 `hhxpoint/xiexieni`（公开），并把完整可玩本体、15 秒实机片、图版画廊与来源说明同步进个人站 `/games/xiexieni/` 与 `/play/xiexieni/`。

## 1. 番外边界与仓库

- **只加海岸第 11 章，原作零改动核心**：原作海底 10 区、50 关（1-1..10-5）、第 10 章鱼王 Boss、无尽模式 10 区池、每日挑战与锁关规则全部原样保留。新增 `11-1`..`11-5`（idx 50–54，生态区 `surf / tide / dune / pier / glow`）挂在 `G.ZONES[10..14]`。
- **原作文件仅改 3 行只读导出**：`audio.js` 导出 `G.AUDIO_KIT`、`track.js` 导出 `G.LOOK`、`world.js` 导出 `G.WORLD_DECOR`；其余原作逻辑通过 `js/xiexie.js` 与 `js/xiexie-main.js` 两个外挂脚本包装接入。
- **首屏五站胶囊与 `?stage=` 直达**：`xiexie-main.js` 接管 `game.play`（只对 `stage.xx` 绕过原作 idx 锁，不动 `save.open`）、`game.next`（11-5 通关回标题海岸）与 `game.toTitle`（首屏海岸展示背景 `stageTitleBackdrop`，首次进入读 `?stage=11-x` 自动起跑，验证过后缀直达与根路径标题均正常）。
- **授权如实声明**：上游《借殼逃生》仓库无 LICENSE，番外 README、网页 `originNote` / `repoNote` / `platformNote` 均明确标注 `fuzeliang1` 原作、`hhxpoint/-` fork、Chiron GoRound TC OFL 1.1 字体，不宣称上游版权、不加 MIT。

## 2. 美术与着色器扩展

- 复用原作岸景管线：五个新区设 `land: true` 与 `profile: 'beach' | 'dusk'`，包装 `L_.build` / `L_.scatter` 时临时切换 `z.id` 到 profile 并在 `finally` 恢复本次调用的 `savedId`（处理 `beach.js` 内部嵌套调用 `L_.scatter` 的情况，不污染 `G.ZONES` id 表，E2E 断言 15 个 zone id 顺序不变）。
- `uMirror`（潮间镜沙湿沙反射天空 + 卵石水洼）与 `uBio`（蓝眼泪海发光藻斑、蓝色月夜、星点涟漪与 `xx-footprints` 步伐光环、浮游光点粒子）两个 uniform 按 zone 平滑插值，离开海岸自动衰减归零。
- 芒草穗（顶点风摆 `sway`）、海玻璃、镜池、花簇、发光石、晶珊瑚等全部用原作 `G.paint.Build` 纯程序几何生成，零 AI 位图、零外部模型。
- 配乐沿用原作 `audio.js` 实时合成器新增海岸 Kit（无音频文件）。

## 3. 个人站集成与媒体

- `src/data/games.ts` 追加第 8 项 `slug: 'xiexieni'`（`order: '08'`、`roman: 'VIII'`、`scheda: 'LUDUS VIII'`），含 15 秒 `video`、`quickModes`（`?stage=11-1` / `11-2` / `11-5`）、7 张 `gallery`（主图 `xiexieni-sunset` 同时作 `image` 与 Tab. A，因 `[slug].astro` 有 `video` 时只渲染 `gallery`）、6 条 `highlights` 与按 `main.js:433-456` 核对的 `controls`（去掉了早期 README 误写的 `Z/C`，游戏仓 README 已同步修正）。
- 可玩本体复制到 `public/play/xiexieni/`（`index.html`、`xiexie.css`、21 个 `js/*.js`、`lib/three.min.js`、`fonts/` 三个字文件，共 27 个文件，全部相对路径）。`astro.config.mjs` 的 `publicDirectoryIndex` 正则 `play/[a-z0-9_-]+` 与 `tsconfig.json` 的 `exclude: ["public"]` 已通用覆盖，无需改动。
- 宣传片：Chrome CDP `Page.captureScreenshot` 逐帧采集 `XX.manual(true)` 固定步进画面（3 段 × 150 帧：11-2 → 11-4 → 11-5，段间硬切），ffmpeg `libx264 -preset slow -crf 22 -pix_fmt yuv420p -colorspace/-color_primaries/-color_trc bt709`（带 `scale=out_color_matrix=bt709:out_range=tv` 保证矩阵与标签一致）+ `-movflags +faststart`。`ffprobe -count_frames` 核验 `duration=15.000000`、`nb_read_frames=450`、无黑场淡入。
- 图版：7 张 1280×720 WebP（quality 88，每张约 70–199 KB）进 `src/assets/games/xiexieni-*.webp`，海报 `public/media/games/xiexieni-poster.jpg`。
- `src/pages/games/index.astro`：meta description 更新为八款清单，`NOTA III` 的「六款 3D 作品」改为「七款 3D 作品」并补 `?stage=` 直达说明。
- `src/styles/games.css`：快速索引格由 `repeat(6, ...)` 改为桌面 `repeat(4, ...)` 两行四列（`4n+1` 去左边框、`n+5` 加上边框），≤1120px 与 ≤640px 均为两列并正确清掉首行上边框与奇数列左边框。
- `scripts/make-brand.mjs`：`gameOgList` 加入 VIII；总览 OG 文案改 `08 playable worlds` /「八款游戏本体」，8 张小卡步进由 `150` 改为 `132`、宽 `124`、字号按字数微调，保证最右一张右边界 `1120 < 1128` 不越框。`npm run brand` 重跑后旧 OG 与 favicon 文件零 diff。
- `scripts/verify-site.mjs`：`required` 增加 `xiexieni` 展签/OG/本体路径与 mp4、poster、关键 js/css/字体。

## 4. 验证与上线门禁

- 本地：`npm run check`（0 errors / 0 warnings）、`npm run build`、`npm run verify` 全过。
- 本地 `dist/` E2E（自建带 HTTP Range 206 的静态服务器）：`/games/` 8 卡渲染与布局截图 → 点击进展签 → 视频 metadata 15s、`play()` 推进 `currentTime` 无错 → 图版图片全部解码加载 → 点「立即进入游戏」进 `/play/xiexieni/` 标题、五站胶囊点击起跑、`?stage=11-5` 直达 run → 手机 390×844 无横向溢出，0 `pageerror`。
- 远端：推送 `main` 后核对 GitHub Actions `Deploy site` 对应 `head_sha` 的 run `status === 'completed'` 且 `conclusion === 'success'`，再实测线上三个 URL 与 mp4 Range 206。
