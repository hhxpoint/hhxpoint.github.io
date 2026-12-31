import fs from 'node:fs';
import path from 'node:path';
import { t2s } from './sources.mjs';

// ---------------------------------------------------------------------------
// 汉典（HC HTML）公版典籍与 chinese-poetry（CP JSON）解析模块
// 所有函数签名均为 (sourcesRoot) => chaptersArray
// 返回 [{ title, sub?, blocks, tocChildren? }]，块类型为 h/p/q/n/v
// ---------------------------------------------------------------------------

const textCache = new Map();
const jsonCache = new Map();
const resultCache = new Map();

function readText(filePath) {
  const key = path.resolve(filePath);
  if (!textCache.has(key)) textCache.set(key, fs.readFileSync(key, 'utf8'));
  return textCache.get(key);
}

function readJson(filePath) {
  const key = path.resolve(filePath);
  if (!jsonCache.has(key)) {
    jsonCache.set(key, JSON.parse(readText(key).replace(/^﻿/, '')));
  }
  return jsonCache.get(key);
}

export function decodeEntities(s) {
  return String(s)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/gi, '&');
}

function stripTags(html) {
  return String(html)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<img\b[^>]*>/gi, '')
    .replace(/<[^>]+>/g, '');
}

function cleanInline(html) {
  const plain = decodeEntities(stripTags(html)).replace(/\s+/g, ' ').trim();
  return t2s(plain).replace(/\s+/g, ' ').trim();
}

function hcFiles(sourcesRoot, dirName, excludeFn) {
  const dir = path.join(sourcesRoot, 'hc', dirName);
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith('.html') && !(excludeFn && excludeFn(f)))
    .sort();
}

function h2Titles(html) {
  return [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => cleanInline(m[1]));
}

// cls: null 表示无 class 的 plain <p>；class="plain" 之类原样保留 class 名
function parseParas(html) {
  const normalized = String(html).replace(/<p\b[^>]*\/>/gi, '');
  const out = [];
  const re = /<p(?:\s+class=(?:"([^"]*)"|'([^']*)'))?[^>]*>([\s\S]*?)<\/p>/gi;
  let m;
  while ((m = re.exec(normalized))) {
    const cls = m[1] ?? m[2] ?? null;
    out.push({ cls, html: m[3], txt: cleanInline(m[3]) });
  }
  return out;
}

// 标题去重：重复项加 （二）、（三）…，保证与返回值/块标题严格同步且互不重复
function dedupeTitles(titles) {
  const used = new Set();
  return titles.map((raw) => {
    const base = String(raw).trim();
    let cand = base;
    let n = 2;
    const nums = ['二', '三', '四', '五', '六', '七', '八', '九', '十'];
    while (used.has(cand)) {
      const suffix = n <= 10 ? nums[n - 2] : String(n);
      cand = `${base}（${suffix}）`;
      n += 1;
    }
    used.add(cand);
    return cand;
  });
}

function plainPBlocks(html, transformText) {
  const blocks = [];
  for (const p of parseParas(html)) {
    if (p.cls !== null || !p.txt) continue;
    const x = transformText ? transformText(p.txt).trim() : p.txt;
    if (x) blocks.push({ t: 'p', x });
  }
  return blocks;
}

function makePlainBookParser(dirName) {
  return (sourcesRoot) => hcFiles(sourcesRoot, dirName).map((f) => {
    const html = readText(path.join(sourcesRoot, 'hc', dirName, f));
    const h2s = h2Titles(html);
    return {
      title: h2s[h2s.length - 1] || t2s(f.replace(/\.html$/, '')),
      sub: '',
      blocks: plainPBlocks(html),
    };
  });
}

export const parseLunyu = makePlainBookParser('論語');
export const parseMengzi = makePlainBookParser('孟子');
export const parseXunzi = makePlainBookParser('荀子');
export const parseMozi = makePlainBookParser('墨子');
export const parseSunzi = makePlainBookParser('孫子');
export const parseLiji = makePlainBookParser('禮記');

export function parseZhuangzi(sourcesRoot) {
  return hcFiles(sourcesRoot, '莊子').map((f) => {
    const stem = f.replace(/\.html$/, '').replace(/^\d+\s*/, '');
    const parts = stem.split(/\s*‧\s*/);
    const sub = t2s(parts[0].trim());
    const title = t2s((parts[1] || parts[0]).trim());
    const html = readText(path.join(sourcesRoot, 'hc', '莊子', f));
    const blocks = plainPBlocks(html, (txt) => txt.replace(/[﹝〔]\s*注[^﹞〕]*[﹞〕]/g, '').trim());
    return { title, sub, blocks };
  });
}

export function parseShangshu(sourcesRoot) {
  const out = [];
  for (const f of hcFiles(sourcesRoot, '尚書')) {
    const html = readText(path.join(sourcesRoot, 'hc', '尚書', f));
    const blocks = plainPBlocks(html);
    if (!blocks.length) continue; // 无经文段的文件（若纯网站说明）跳过
    const stem = f.replace(/\.html$/, '').replace(/^\d+\s*/, '');
    let title;
    let sub = '';
    if (stem.includes('‧')) {
      const parts = stem.split(/\s*‧\s*/);
      sub = t2s(parts[0].trim());
      title = t2s(parts.slice(1).join('‧').trim());
    } else {
      title = t2s(stem.trim());
    }
    out.push(sub ? { title, sub, blocks } : { title, blocks });
  }
  return out;
}

const GONGS = ['隱公', '桓公', '莊公', '閔公', '僖公', '文公', '宣公', '成公', '襄公', '昭公', '定公', '哀公'];

export function parseZuozhuan(sourcesRoot) {
  const groups = Object.fromEntries(GONGS.map((g) => [g, []]));
  for (const f of hcFiles(sourcesRoot, '左傳')) {
    const g = GONGS.find((name) => f.includes(name));
    if (!g) throw new Error(`左传文件名未匹配公名: ${f}`);
    const html = readText(path.join(sourcesRoot, 'hc', '左傳', f));
    const h2s = h2Titles(html);
    groups[g].push({ h: h2s[h2s.length - 1], blocks: plainPBlocks(html) });
  }
  return GONGS.map((g) => {
    const items = groups[g];
    const rawTitles = items.map((it) => it.h);
    const titles = dedupeTitles(rawTitles);
    const gSimp = t2s(g);
    const blocks = [];
    items.forEach((it, i) => {
      blocks.push({ t: 'h', x: titles[i] });
      for (const b of it.blocks) blocks.push(b);
    });
    const firstYear = titles[0].startsWith(gSimp) ? titles[0].slice(gSimp.length) : titles[0];
    const lastTitle = titles[titles.length - 1];
    const lastYear = lastTitle.startsWith(gSimp) ? lastTitle.slice(gSimp.length) : lastTitle;
    return {
      title: gSimp,
      sub: `${firstYear} – ${lastYear}（共 ${items.length} 篇）`,
      blocks,
      tocChildren: titles,
    };
  });
}

export function parseShijing(sourcesRoot) {
  return hcFiles(sourcesRoot, '詩經', (f) => f.includes('略說')).map((f) => {
    const html = readText(path.join(sourcesRoot, 'hc', '詩經', f));
    const ps = parseParas(html);
    const poems = [];
    let cur = null;
    let started = false;
    let ended = false;
    for (const p of ps) {
      if (p.cls === 'style6') {
        if (cur && cur.lines.length) poems.push(cur);
        cur = { title: p.txt, lines: [] };
        started = false;
        ended = false;
        continue;
      }
      if (!cur) continue;
      if (!ended && (p.cls !== null || p.html.includes('<span'))) {
        if (started) ended = true;
        continue;
      }
      if (ended || !p.txt) continue;
      if (p.txt.includes('今佚') || p.txt.startsWith('○')) continue;
      if (p.txt.startsWith('【')) {
        if (started) ended = true;
        continue;
      }
      cur.lines.push(p.txt);
      started = true;
    }
    if (cur && cur.lines.length) poems.push(cur);
    const nonEmpty = poems.filter((x) => x.lines.length > 0);
    const titles = dedupeTitles(nonEmpty.map((x) => x.title));
    const blocks = nonEmpty.map((x, i) => ({ t: 'v', title: titles[i], lines: x.lines }));
    const stem = f.replace(/\.html$/, '').replace(/^\d+\s*/, '');
    const title = t2s(stem.split(/\s*‧\s*/).map((s) => s.trim()).join(' · '));
    return { title, blocks, tocChildren: titles };
  });
}

const CN_NUMS = [
  '一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '二十一', '二十二', '二十三', '二十四', '二十五', '二十六', '二十七', '二十八', '二十九', '三十',
];

export function parseLiaozhai(sourcesRoot) {
  const files = hcFiles(sourcesRoot, '聊齋志異');
  const chapters = [];
  // 第 0 文件为自序
  const firstHtml = readText(path.join(sourcesRoot, 'hc', '聊齋志異', files[0]));
  chapters.push({ title: '自序', sub: '', blocks: plainPBlocks(firstHtml) });

  // 其余 498 篇按每辑 20 篇（末辑 18 篇）分 25 辑
  const entries = files.slice(1).map((f) => {
    const html = readText(path.join(sourcesRoot, 'hc', '聊齋志異', f));
    const h2s = h2Titles(html);
    return { title: h2s[h2s.length - 1], blocks: plainPBlocks(html) };
  });
  const perGroup = 20;
  const groupCount = Math.ceil(entries.length / perGroup);
  for (let g = 0; g < groupCount; g += 1) {
    const slice = entries.slice(g * perGroup, (g + 1) * perGroup);
    const titles = dedupeTitles(slice.map((e) => e.title));
    const blocks = [];
    slice.forEach((e, i) => {
      blocks.push({ t: 'h', x: titles[i] });
      for (const b of e.blocks) blocks.push(b);
    });
    chapters.push({
      title: `第${CN_NUMS[g]}辑`,
      sub: titles.slice(0, 3).join(' · '),
      blocks,
      tocChildren: titles,
    });
  }
  return chapters;
}

const CHUCI_GROUPS = [
  { title: '离骚', sections: ['离骚'] },
  { title: '九歌', sections: ['九歌'] },
  { title: '天问', sections: ['天问'] },
  { title: '九章', sections: ['九章'] },
  { title: '远游 · 卜居 · 渔父', sections: ['远游', '卜居', '渔父'] },
  { title: '九辩', sections: ['九辩'] },
  { title: '招魂 · 大招', sections: ['招魂', '大招'] },
  { title: '惜誓 · 招隐士 · 哀时命', sections: ['惜誓', '招隐士', '哀时命'] },
  { title: '七谏', sections: ['七谏'] },
  { title: '九怀', sections: ['九怀'] },
  { title: '九叹', sections: ['九叹'] },
  { title: '九思', sections: ['九思'] },
];

export function parseChuci(sourcesRoot) {
  const data = readJson(path.join(sourcesRoot, 'cp', '楚辞', 'chuci.json'));
  return CHUCI_GROUPS.map((grp) => {
    const items = [];
    for (const sec of grp.sections) {
      for (const item of data.filter((d) => d.section === sec)) items.push(item);
    }
    const titles = dedupeTitles(items.map((it) => t2s(String(it.title || '')).trim()));
    const blocks = items.map((it, i) => {
      const lines = (it.content || [])
        .map((line) => t2s(String(line)).replace(/\?/g, '？').replace(/\s+/g, ' ').trim())
        .filter(Boolean);
      const by = it.author ? t2s(String(it.author)).trim() : '';
      const v = { t: 'v', title: titles[i], lines };
      if (by) v.by = by;
      return v;
    });
    return {
      title: t2s(grp.title),
      sub: `${items.length} 篇`,
      blocks,
      tocChildren: titles,
    };
  });
}

export function parseYoumengying(sourcesRoot) {
  const data = readJson(path.join(sourcesRoot, 'cp', '幽梦影', 'youmengying.json'));
  const bounds = [0, 37, 74, 111, 148, 185, data.length];
  const out = [];
  for (let i = 0; i < 6; i += 1) {
    const slice = data.slice(bounds[i], bounds[i + 1]);
    const lines = [];
    for (const item of slice) {
      const x = t2s(String(item.content || '')).replace(/\s+/g, ' ').trim();
      if (x) lines.push({ t: 'p', x });
      for (const c of item.comment || []) {
        const q = t2s(String(c)).replace(/\s+/g, ' ').trim();
        if (q) lines.push({ t: 'q', x: q });
      }
    }
    out.push({ title: `第${CN_NUMS[i]}辑`, sub: slice.length ? t2s(slice[0].content).slice(0, 12) : '', blocks: lines });
  }
  return out;
}

export const HC_CLASSICS_INFO = {
  lunyu: { fn: 'parseLunyu', zhTitle: '论语', notes: '底本为汉典《论语》HTML，20 篇全（学而第一至尧曰第二十），纯经文段落，无现代译注混入，共 20 章。' },
  mengzi: { fn: 'parseMengzi', zhTitle: '孟子', notes: '底本为汉典《孟子》HTML，14 篇全（梁惠王上下至尽心上下），纯经文段落，共 14 章。' },
  xunzi: { fn: 'parseXunzi', zhTitle: '荀子', notes: '底本为汉典《荀子》HTML，32 篇全（劝学篇第一至尧问篇第三十二），仅收无 class 的经文段（篇内极个别 style11 强调字保留其文字），共 32 章。' },
  mozi: { fn: 'parseMozi', zhTitle: '墨子', notes: '底本为汉典《墨子》HTML，底本实存 51 篇（原 71 篇，阙 20 篇不补），纯经文段落，共 51 章。' },
  sunzi: { fn: 'parseSunzi', zhTitle: '孙子', notes: '底本为汉典《孙子》HTML，13 篇全（始计第一至用间第十三），纯经文段落，共 13 章。' },
  liji: { fn: 'parseLiji', zhTitle: '礼记', notes: '底本为汉典《礼记》HTML，49 篇全（曲礼上至丧服四制），纯经文段落，共 49 章。' },
  zhuangzi: { fn: 'parseZhuangzi', zhTitle: '庄子', notes: '底本为汉典《庄子》HTML，33 篇全（内篇 7、外篇 15、杂篇 11），仅收无 class 的经文段并剥除段末﹝注…﹞注号，剔除 style3 古注、style7 现代语译、style11 注释等带 class 段落；篇内 style11 小标范围之经文文字随剥标签保留。' },
  shangshu: { fn: 'parseShangshu', zhTitle: '尚书', notes: '底本为汉典《尚书》HTML，仅收无 class 的经文段，剔除 style15 小序与 style7 现代说明；底本 59 个 HTML 均含经文段（58 篇正文含古文尚书诸篇，另加第 59 个文件《尚书序》兼收百篇书序），实得 59 章无跳过。' },
  zuozhuan: { fn: 'parseZuozhuan', zhTitle: '左传', notes: '底本为汉典《左传》HTML，255 篇全（隐公元年至哀公二十七年），按十二公分 12 章（隐 11、桓 18、庄 32、闵 2、僖 33、文 18、宣 18、成 18、襄 31、昭 32、定 15、哀 27），篇内卦象图片等内嵌标签剥除不留残字，目录子项为各年篇名。' },
  shijing: { fn: "parseShijing", zhTitle: "诗经", notes: "汉典《诗经》30 卷 HTML（排除略说诗经），style6 立诗题共 303 题；每题仅收诗题后连续无 class 纯诗句段，started/ended 边界遇毛诗小序、章句统计、语译、注释、注音段即截停，剔除 6 首今佚笙诗标记，纯诗句零现代注译混入。" },
  liaozhai: { fn: 'parseLiaozhai', zhTitle: '聊斋志异', notes: '据汉典《聊斋志异》HTML 底本 498 篇本（正文 498 篇，另有 000 自序单独为第 1 章）；自序文件含双 h2 时取末位篇名，其余 498 篇顺次分为 25 辑（前 24 辑各 20 篇、第 25 辑 18 篇），连自序共 26 章，辑内篇名去重（重复篇名加“（二）”等后缀）并设目录子项。' },
  chuci: { fn: 'parseChuci', zhTitle: '楚辞', notes: '底本为 chinese-poetry 仓库楚辞 JSON（共 65 项，原 17 个 section）；因单篇 section 较碎，按相邻逻辑大类合并为 12 章：离骚、九歌、天问、九章、九辩、七谏、九怀、九叹、九思各按同名 section 独立成章，远游/卜居/渔父、招魂/大招、惜誓/招隐士/哀时命三组各合为一章；每项为 v 块并附作者 by，内容行已繁转简并剔空行，篇名章内去重。' },
  youmengying: { fn: 'parseYoumengying', zhTitle: '幽梦影', notes: '底本为 chinese-poetry 幽梦影 JSON（219 则），按前 5 章各 37 则、第 6 章 34 则切为 6 辑；正文为张潮原著清言，comment 经抽查均为曹秋岳、张竹坡、余淡心等清代文人评语（个别底本 OCR 将“曰”作“日”者照底本保留），正文作 p 块、清人评语作 q 块，不设目录子项。' },
};

export function parseHcClassics(sourcesRoot) {
  const key = path.resolve(sourcesRoot);
  if (resultCache.has(key)) return resultCache.get(key);
  const fns = {
    lunyu: parseLunyu,
    mengzi: parseMengzi,
    xunzi: parseXunzi,
    mozi: parseMozi,
    sunzi: parseSunzi,
    liji: parseLiji,
    zhuangzi: parseZhuangzi,
    shangshu: parseShangshu,
    zuozhuan: parseZuozhuan,
    shijing: parseShijing,
    liaozhai: parseLiaozhai,
    chuci: parseChuci,
    youmengying: parseYoumengying,
  };
  const out = {};
  for (const [slug, fn] of Object.entries(fns)) out[slug] = fn(sourcesRoot);
  resultCache.set(key, out);
  return out;
}
