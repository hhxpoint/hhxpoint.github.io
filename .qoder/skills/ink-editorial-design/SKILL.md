---
name: ink-editorial-design
description: Pen-and-ink natural-history plate and letterpress editorial design system and workflow: warm paper, iron-gall ink and cinnabar vermilion annotations, deterministic pure-code SVG sketching, botanical/lineage trees with painter's algorithm and tonal hatching, optical prisms, field notebook pages, archival specimen cards, SCHEDA AUCTORIS about pages, letterpress resume/tool shells, and Playwright screenshot, A4 print and mobile QA loops. Use when designing or polishing editorial personal sites, portfolios, about/work/resume pages, scientific notebook or museum plate aesthetics, pure-code SVG replication of sketches/engravings without AI bitmaps, or ink-and-paper UI shells. Triggers: 博物学手稿, 达尔文手绘图版, 钢笔画素描插图, 钢笔排线明暗, 纸墨朱砂, 活字工坊, 自然志/标本签, 铜版蚀刻, 编辑设计感排版, 纯代码拟真复刻, 朱批印章, 首字下沉, pen-and-ink illustration, botanical sketch, letterpress aesthetic.
---

# 纸墨朱砂 · 博物学手稿与活字编辑设计（Ink Editorial Design）

## Overview

Design editorial pages and pure-code SVG illustrations that look like a 19th-century naturalist's annotated folio and a letterpress workshop — warm paper, iron-gall ink hatching, sparse cinnabar rubrication, real physical logic, and print-clean output. Generate every illustration with deterministic code; never paste AI bitmaps or stock art into a plate.

## 不可妥协的底线（Non-negotiables）

- Generate all plate illustrations in pure SVG code (paths, hatch, stipple, bezier curves). Do not call image generation tools for replication/sketch tasks, and do not drop generic UI icons or emoji inside an illustration.
- Keep the palette to paper (`#f5efe1`), highlight paper (`#fbf7ee`), iron-gall ink (`#2a241b`), soft ink (`#5a4f40`), sepia (`#6e6250`) and cinnabar (`#b73519`). Keep cinnabar at **3–6% of ink area** — for margin notes, `Fig.` numbers, seals and at most one surviving lineage. Never fill banners or gradients with it.
- Respect font roles: Chinese headings and branch labels in `'Noto Serif SC'` **upright**; Latin words, numbers, years and glosses in `'Instrument Serif'` **italic**; Chinese rubricated notes (4–8 characters only, tilted -2° to -5°) in `'Ma Shan Zheng'`; eyebrows and catalog numbers in mono (`'JetBrains Mono'`, uppercase, letter-spacing 1.2–2px).
- Avoid ruler-flat digital polish on paper: draw frames and rules with `sline()`, use double hairlines (outer ~0.9px, inner ~0.4px inset 4px), replace gray fill blocks with `hatch()` strokes, and never use glassmorphism (`backdrop-blur`) or colorful drop shadows inside plates.
- Give every plate a **physical truth** (optics non-crossing and red least-deviated on top, child branch emerging from inside parent body, leaf petiole buried into twig, screw shank unsectioned in mechanical detail). Accuracy is what creates the hand-drawn authority.
- Verify visually in a real browser (screenshots and exported PDF read page by page) before claiming completion. Code correctness is not visual quality.

## 标准工作流（Workflow）

### 1. 先写图版叙事与物理隐喻，再写坐标
- Write down one sentence for the plate's thesis and one Latin gloss (e.g. thesis「拆开黑盒才看得清」→ prism dispersion plate → gloss `de compositione lucis`). Translate abstract software features into physical instruments (local notes → magnifying glass over paper fibers; review-before-write → compass and screw thread; quotas → communicating capillary tubes).
- Compose the page around asymmetric editorial grids: main plate + side archival dossier card (prism/figure on top, `dl` facts, motto + signature + square seal at bottom), chapter rails (`01 / Why I build / Causa operandi`), punched specimen cards (`No. 01`, hole circle, bottom `obs. verificata`), drop cap once per page, timeline letters `a. b. c. d.`, colophon fleuron line.
- Read `references/aesthetics.md` now for exact hex tokens, font packages, margins, paper-grain filter values, and motif recipes. Read `references/case-study.md` when building work, about, or resume-workshop pages — it contains three complete blueprints and an iteration failure→fix table.

### 2. 定色板、字体与纸面滤镜
- Set CSS custom properties for paper/ink/line-alpha and load self-hosted fonts via `@fontsource/instrument-serif` (`400.css` and `400-italic.css`), `@fontsource/noto-serif-sc` (400/700 — watch bundle size, import only needed subsets), `@fontsource/ma-shan-zheng` (400), `@fontsource-variable/jetbrains-mono`.
- Apply the restrained paper filter (`feTurbulence` baseFrequency `0.82`, alpha `0.045`) and warm radial vignette (`0` → `0.13`) inside `<defs>`. Keep filter IDs prefixed with a `uid` prop so multiple instances on one page never collide.

### 3. 用可复用脚本写纯代码 SVG 图版
- Use `scripts/sketch.mjs` directly (zero-dependency ESM; works in Node or imported by Astro/Vite):
  - Strokes & shading: `sline`, `hatch` / `hatchSvg` (two pen-pressure buckets, end-trim, slight bow), `stipplePath`, `scircle`, `gearD`.
  - Manuscript texture: `handRow` (straight cursive scribble with word gaps), `curveRow` (cursive following a curved page baseline `yAt(x)`).
  - Geometry: `bez3`, `cubicPts`, `samplePoly`, `tangentAt`, `smoothOpen`, `pointInPoly`.
  - Branching limbs with painter's algorithm: `makeLimb(rawPts, w0, w1, seed, id?)` returns full polygon + shadow bands + hatch groups + stipple; `inkLimb(g, drawnBefore, laterLimbs)` returns trimmed contour strings (`fillD`, `upperD`, `lowerD`, `tipD`, `retraceD`) for rendering typed `<path>` elements in Astro/React; `renderLimbSvg` returns a self-contained `<g>` string (render via `<Fragment set:html={...} />` in Astro).
- Draw items in painter order: roots → trunk → main branches → crown twigs (sorted left-to-right by start x) → extinct twigs. Draw each item's `PAPER` fill first, then its clipped hatching/stipple, then its trimmed contours.
- Run `node <skill>/scripts/sketch.mjs --self-test` after editing the helper script, and `--demo out.svg` to generate a reference plate.
- Read `references/svg-plates.md` before writing tree/prism/book/instrument geometry — it documents exact hatch angles, band offsets, `trimLeading` bisection, `backOff` width continuity, non-crossing prism fans, `paint-order:stroke` label halos, and Astro/JSX template pitfalls (template-literal `url(#${uid}-...)`, `HatchGroup[]` must be mapped to `<path>` not assigned to `d`).

### 4. 用真实浏览器做截图自比闭环（至少 3 轮）
- Run screenshots in a **separate Bash call AFTER all Edit/Write calls finish** (never batch an Edit to CSS with a Bash screenshot command that reads it).
- Use `scripts/shot.mjs` (resolves `playwright-core` from `--cwd` or current project, auto-detects local Chrome/Edge, waits `load` + `document.fonts.ready`, hides `astro-dev-toolbar`, disables smooth scroll and screenshot animations):
  - Desktop: `--url ... --out D:/tmp/plate --width 1440 --height 1000 --selector .plate-svg`
  - Wide check: repeat with `--width 1920 --height 1080`
  - Mobile: repeat with `--width 390 --height 844 --dpr 2 --full` (also test 360 if text-heavy)
- Read the PNGs with the Read tool and compare against the reference or intended look. Check `audit.overflowPx`, `offenders` (ignores SVG inside intended horizontal scrollers) and `pageerrors` in stdout. Also verify CTA bounding boxes (`cta.right <= innerWidth`) — buttons clipped inside `overflow-x: auto` rows do not increase document `scrollWidth`.
- Distinguish real bugs from Playwright `locator.screenshot()` fixed/sticky stitching artifacts by checking `getBoundingClientRect()` and full-viewport screenshots before changing CSS. See `references/qa-print-mobile.md` for the full checklist and iteration questions.

### 5. 做 A4 打印分页与移动端适配
- For dossier/about/download pages, follow `references/qa-print-mobile.md` Section 2 (including **打印五条铁律**):
  - In `@media print`, reset `html, body { background: #fff !important; min-height: 0 !important }`, hide `body::after` paper grain, set SVG `filter: none !important` **and `.page svg rect[filter] { display: none !important }`** (otherwise filterless grain `<rect>` defaults to black fill and covers the plate), shrink section `padding-block` to 8–12px. Put `break-inside: avoid !important` on **every** card class and short grid rows, `break-after: avoid` on headings/group labels.
  - Make all narrow-viewport breakpoints `@media screen and (max-width: ...)` — native A4 `page.pdf()` evaluates media width at the paper width `793.7px` (not the `695.4px` printable width), so bare `max-width: 820px/860px` rules leak mobile grids into print.
  - Never call `page.emulateMedia({ media: 'print' })` on a page you will export to PDF with (even switching back to `screen` afterwards makes `page.pdf()` rasterize every page into repeated `846×1241` bitmaps, 35–50 MB). Measure on a separate throwaway page; export PDF on a clean page via native `page.pdf()`, which fires `beforeprint`/`afterprint` (use those to expand closed `<details>`, reset filters to all for print and restore afterwards, plus pure-CSS `[hidden]` print fallbacks). `shot.mjs --pdf` already uses a fresh clean page for this.
  - Measure block heights with `node <skill>/scripts/shot.mjs --url ... --out /tmp/x --measure-print` (`794×1123` viewport, printable height `1024.25px` at 13mm top/bottom margins, `1020.47px` at `13mm 13mm 14mm`). Place explicit `break-before: page` at chapter boundaries so each page group stays **≤ 960px** with breathing room; use `break-after: avoid` on headings.
  - Keep inline tag lists unbroken per item with `display: inline-block; white-space: nowrap` (never bare `nowrap` on inline spans, which merges items across columns).
  - Export PDF with `node <skill>/scripts/shot.mjs --url ... --out /tmp/p --pdf D:/tmp/page.pdf` (defaults to `format: 'A4'`, `preferCSSPageSize: false`, so CSS `@page` margins apply without falling back to Letter). Check reported `pages` and `bytes` and **Read the PDF pages visually** (DOM checks alone missed black plates, rail overlap, and sliced cards).
- For tool shells (editor/resume/preview apps) on `max-width: 820px`: wrap header with primary CTA on its own full-width row (`flex: 1 1 100%`), remove `100vh` / `68vh` nested scroll traps into natural column flow, auto-fit paper preview scale via `matchMedia` (`clientWidth - 24`), hide crop marks, and remove left/right directional wording. Print mode hides the shell and prints only the paper at 1:1 scale.

### 6. 类型、构建与部署前验证
- Run the project's **full CI check command** locally (e.g. `npm run check` which runs `astro check`, not just `tsc --noEmit` — `tsc` misses `.astro` template errors like `HatchGroup[]` passed to `d`), plus `build` and `verify`/`link-check`. Make sure sub-app lockfiles are in sync with `package.json`.
- If a standalone Vite/React app is served from `public/<dir>/` with `base: '/<dir>/'`: verify it at `/<dir>/` both on a static server over `dist/` and on the dev server. Astro dev 404s directory URLs, and `trailingSlash: 'always'` 404s extensionless URLs inside `astro:server`'s post hook via `stack.unshift` — use a dev-only plugin in `astro.config.mjs` with `enforce: 'post'` and a **returned post hook** that calls `server.middlewares.stack.unshift` (lands above `trailingSlashMiddleware`) to serve `public/<dir>/index.html` for `/<dir>/` and 301 `/<dir>` → `/<dir>/`. Never create `src/pages/<dir>.astro` (collides with `dist/<dir>/index.html` on build). Verify by **clicking the real nav link** `a[href="/<dir>/"]` in Playwright, locally and again on the live URL after deploy (green CI alone is not proof: on GitHub Pages a separate same-named repo `<owner>/<dir>` with Pages enabled shadows `/<dir>/` over the user site's `dist/<dir>/` — check `gh api repos/<owner>/<dir>/pages`, unpublish the unused project Pages with `gh api -X DELETE`, then re-deploy the user site to reclaim the route).
- Grep for deprecated domains or leftover placeholders across `src`, `public` and `dist`; confirm zero matches. Do not commit `public/<dir>/` build outputs or temp screenshots if gitignored.

### 7. 交付汇报
- Report concisely in plain language (Chinese by default): what changed, where it is live, what was verified with real numbers (widths, overflow=0, PDF page count, CI run status, live URL HTTP 200), and how to invoke/reuse the skill or scripts next time.

## Resources

- `scripts/sketch.mjs` — Deterministic pen-and-ink primitives (`rng`, `sline`, `hatch`, `hatchSvg`, `stipplePath`, `handRow`, `curveRow`, `scircle`, `gearD`, `bez3`, `cubicPts`, `smoothOpen`, `pointInPoly`) plus botanical limb geometry and painter's algorithm (`makeLimb`, `inkLimb`, `renderLimbSvg`). CLI: `--self-test` and `--demo out.svg`.
- `scripts/shot.mjs` — Playwright real-browser QA: viewport/full/selector screenshots, horizontal overflow & offender audit (skips SVG and internal scrollers), `pageerror` capture, print-media block height measurement (`--measure-print`), and A4 PDF export with page count & byte size (`--pdf file.pdf`, exports from a fresh non-emulated page so PDFs stay vector-light and fire `beforeprint`). Pass `--cwd <projectRoot>` so it finds the project's `playwright-core`.
- `references/aesthetics.md` — Exact hex palette, tool-shell CSS variables, font-role table, layout motif recipes (double frames, specimen tags, rails, drop caps, timeline, rubricated annotations, callouts, colophon), paper-grain/vignette filter parameters, motion and do/don't rules.
- `references/svg-plates.md` — Deep reference for pen-pressure hatching, two-layer clipPath shadow bands, painter's algorithm rules (polygons, `trimLeading` bisection, `tipD` occlusion, width continuity), leaves/buds, prism dispersion non-crossing geometry and Fraunhofer marks, curved book text via `bezMapper`, glass highlights, label halos, and Astro/JSX SVG gotchas.
- `references/qa-print-mobile.md` — Playwright self-comparison discipline and pitfalls, screenshot artifact diagnosis, A4 fixed pagination method, the five hard-won print iron rules (emulateMedia rasterization trap, 793.7px media width vs 695.4px content width, `rect[filter]` black-plate trap, `beforeprint`/`afterprint` state restore + CSS fallbacks, card grid slicing), PDF page verification, mobile 390 tool-shell fixes, and `public/` sub-app `/resume/` dev vs production routing fix.
- `references/case-study.md` — Four verified case blueprints: Work `TABULA I` (four quadrants of physical instruments), About `SCHEDA AUCTORIS` (prism dossier card + Arbor skills tree + 3-page print iteration failure→fix table), the letterpress resume workshop shell (pre-launch bugs fixed and test lessons), and Case D downloads `TABULA TRADITIONIS` + four `SCHEDA I–IV` product folios (`TraditioPlate` 4-step delivery plate, four `MechanismPlate` physical metaphors, shared `DownloadBlock` ledger with real SHA-256 and `[data-copy]` contract, honest Qiye browser ledger, and the full print/OG failure→fix table).
- `references/games-and-promos.md` — Game catalog three-tier URLs (`/games/` → `/games/<slug>/` → `/play/<slug>/`), lively 3D upgrades (surrounding water-wall surge, `wrapT` + UV aspect, ink-line torii lantern gates, HDR bloom & instancing budgets), classic/ 2D/3D dual-build SW scope isolation, deterministic 15s promo recording (fixed-step vs virtual rAF clock, 15fps sampling speedup for heavy HDR scenes, BT.709 H.264 exact 15.00s), clean-still frame selection pitfalls, and `tsconfig` `public` exclusion to avoid `astro check` heap OOM.
