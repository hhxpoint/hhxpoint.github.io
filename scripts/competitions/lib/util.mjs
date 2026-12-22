import * as cheerio from 'cheerio'

export const FX_TO_CNY = {
  CNY: 1,
  RMB: 1,
  USD: 7.2,
  EUR: 7.8,
  GBP: 9.2,
  HKD: 0.92,
  SGD: 5.3,
  AUD: 4.7,
  CAD: 5.2,
  JPY: 0.048,
  CHF: 8.0,
  INR: 0.086
}

export const TRACK_DEFS = {
  llm: { label: '大模型', en: 'LLM' },
  agent: { label: 'Agent 智能体', en: 'Agents' },
  multimodal: { label: '多模态', en: 'Multimodal' },
  cv: { label: '计算机视觉', en: 'Vision' },
  nlp: { label: '自然语言', en: 'NLP' },
  speech: { label: '语音声学', en: 'Speech' },
  aigc: { label: 'AIGC 创作', en: 'AIGC' },
  rec: { label: '推荐系统', en: 'Recsys' },
  rl: { label: '强化学习/博弈', en: 'RL & Games' },
  embodied: { label: '具身智能', en: 'Embodied' },
  science: { label: 'AI4Science', en: 'AI4Science' },
  timeseries: { label: '时序与量化', en: 'Time Series' },
  tabular: { label: '数据挖掘', en: 'Tabular' },
  security: { label: 'AI 安全', en: 'Safety & Sec' },
  general: { label: '综合算法', en: 'General ML' }
}

const TRACK_RULES = [
  ['agent', /agent|智能体|tool use|tool-use|工具调用|mcp\b/i],
  ['llm', /大模型|大语言|llm|gpt|qwen|deepseek|prompt|预训练|微调|sft|lora|语言模型|instruct/i],
  ['multimodal', /多模态|multimodal|vlm|视觉语言|图文|video[- ]language/i],
  ['embodied', /具身|机器人|机械臂|robot|embodied|无人机|自动驾驶|autonomous|manipulat/i],
  ['cv', /视觉|图像|图片|视频理解|目标检测|分割|检测|识别|ocr|人脸|遥感|医学影像|图像重建|cv\b|image|vision|segmentation|detection|yolo|point cloud|点云/i],
  ['speech', /语音|声学|声纹|音频|speech|audio|speaker|asr\b|tts\b|music.*(gen|recog)/i],
  ['aigc', /aigc|文生图|文生视频|ai绘画|ai视频|ai创作|视频创作|图像生成|图片生成|stable diffusion|flux\b|comfyui|lora风格|海报设计/i],
  ['rec', /推荐系统|推荐算法|recommend|ctr预估|ctr\b|召回|排序学习/i],
  ['rl', /强化学习|reinforcement|\brl\b|博弈|棋类|围棋|象棋|游戏智能|game agent|game[- ]playing|poker|麻将|policy gradient|nfl|sports analytics/i],
  ['security', /安全|攻防|漏洞|对抗样本|adversarial|安全护栏|越狱|jailbreak|隐私|safety|红队|malware|后门/i],
  ['science', /科学智能|ai4science|ai4s|蛋白|药物|分子|基因|材料|气象|气候|天气|量子|天文|天体|astro|physics|protein|molecule|drug|climate|weather|medical|med.\b|biolog|病理|生理|cad\b|工程图|cancer|clinical|myocard|lesion|lesions/i],
  ['timeseries', /时序|时间序列|预测|forecast|量化|\bquant\b|quantitative|交易|金融|股票|期货|外汇|trading|负荷|功率|电价/i],
  ['tabular', /数据挖掘|结构化|表格|tabular|机器学习建模|数据分析|统计建模|特征工程|风控|信贷|欺诈检测/i],
  ['nlp', /自然语言|文本分类|信息抽取|机器翻译|翻译|nlp|文本生成|语义|情感分析|实体识别|摘要生成|问答系统/i]
]

const EXCLUDE_TITLE =
  /征文|征稿|论文征集|论文投稿|评选|评奖|申报指南|项目申报|开放申报|招生|招生公告|冬令营|夏令营|冬季学校|夏季学校|研习社|训练营|bootcamp|训练营|勋章|权益申领|开发者日|线下沙龙|沙龙活动|点映礼|发布会|圆桌|研讨会|学术会议征稿|招聘会|工作坊\s*报名|^workshop|黑客松报名指南|课程学习营|测试专用|【测试|测试比赛/i

export function cleanContestTitle(value) {
  return cleanText(value, 180)
    .replace(/[\s\u3000]*(?:正式(?:开启|启动)(?:招募|报名|开赛)?|开启(?:招募|报名))[！!。~～]*[\s\u3000]*$/, '')
    .trim()
}

export function isZeroPrizeText(value) {
  return /^(?:¥|￥)?\s*0(?:\.0+)?$/.test(String(value || '').trim())
}

export function cleanText(value, maxLength = 4000) {
  if (value == null) return ''
  let text = String(value)
  if (text.includes('<'))
    text = text.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
  const $ = cheerio.load(`<div>${text.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n')}</div>`)
  text = $('div').text()
  text = text
    .replace(/\u00a0/g, ' ')
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  if (text.length > maxLength) text = text.slice(0, maxLength).trim() + '…'
  return text
}

export function htmlToParagraphs(html, maxParas = 8, maxLength = 350) {
  if (!html || !String(html).includes('</')) {
    const clean = cleanText(html, maxLength * 3)
    return clean ? splitSentences(clean, maxParas, maxLength) : []
  }
  const $ = cheerio.load(`<div>${html}</div>`)
  const blocks = []
  $('div').children('p, h1, h2, h3, h4, li, blockquote').each((_, el) => {
    const t = $(el).text().replace(/\s+/g, ' ').trim()
    if (t.length >= 12) blocks.push(t.slice(0, maxLength))
  })
  if (!blocks.length) {
    const t = $('div').text().replace(/\s+/g, ' ').trim()
    if (t) blocks.push(...splitSentences(t, maxParas, maxLength))
  }
  return [...new Set(blocks)].slice(0, maxParas)
}

function splitSentences(text, maxParas, maxLength) {
  const parts = text.split(/(?<=[。！？.!?])\s*/).map((s) => s.trim()).filter((s) => s.length > 8)
  const out = []
  let buffer = ''
  for (const part of parts) {
    buffer = buffer ? `${buffer}${part}` : part
    if (buffer.length >= maxLength * 0.5) {
      out.push(buffer.slice(0, maxLength))
      buffer = ''
      if (out.length >= maxParas) break
    }
  }
  if (buffer && out.length < maxParas) out.push(buffer.slice(0, maxLength))
  return out
}

export function hashString(input) {
  let h = 0x811c9dc5
  const s = String(input)
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

export function toIso(value) {
  if (!value) return undefined
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return undefined
  return d.toISOString()
}

export function fromUnixSec(value) {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return undefined
  return new Date(n * 1000).toISOString()
}

export function fromBeijingDateTime(str) {
  if (!str || typeof str !== 'string') return undefined
  const m = str.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/)
  if (!m) return undefined
  const [, y, mo, d, h, mi, s = '00'] = m
  return new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}+08:00`).toISOString()
}

const MONTHS = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
}

export function fromEnglishDate(value, endOfDay = true) {
  if (!value || typeof value !== 'string') return undefined
  const s = value.trim()
  if (/^tbd|tba|待定|unknown|null/i.test(s)) return undefined
  const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (isoMatch) {
    const [, y, mo, d] = isoMatch
    return new Date(
      `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}T${endOfDay ? '23:59:59' : '00:00:00'}Z`
    ).toISOString()
  }
  const m = s.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/)
  if (m) {
    const month = MONTHS[m[2].slice(0, 3).toLowerCase()]
    if (!month) return undefined
    const y = Number(m[3])
    const d = String(Number(m[1])).padStart(2, '0')
    return new Date(`${y}-${String(month).padStart(2, '0')}-${d}T${endOfDay ? '23:59:59' : '00:00:00'}Z`).toISOString()
  }
  return toIso(s)
}

export function fromYmdCompact(compact, endOfDay = true) {
  const s = String(compact || '')
  if (!/^\d{8}$/.test(s)) return undefined
  return new Date(
    `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T${endOfDay ? '23:59:59' : '00:00:00'}Z`
  ).toISOString()
}

export function isExcludedActivity(title, summary = '') {
  const t = `${title} ${title.length < 8 ? summary : ''}`
  return EXCLUDE_TITLE.test(t)
}

export function isContestLike(title, summary = '') {
  const t = `${title} ${summary}`
  return /赛|大赛|竞赛|挑战|黑客松|公开赛|杯|争霸|锦标|擂台|challenge|contest|competition|cup\b|hackathon|bounty/i.test(
    t
  )
}

export function isHackathon(title, summary = '', category = '') {
  return category === 'hackathon' || /黑客松|hackathon|hack\s*day/i.test(`${title} ${summary}`)
}

export function inferTracks(text, extraTags = []) {
  const haystack = `${text || ''} ${(extraTags || []).join(' ')}`
  const found = []
  for (const [key, regex] of TRACK_RULES) {
    if (regex.test(haystack)) found.push(key)
  }
  if (!found.length) found.push('general')
  return [...new Set(found)].slice(0, 4)
}

export function normalizeUrl(rawUrl) {
  if (!rawUrl) return ''
  try {
    const u = new URL(rawUrl)
    u.hash = ''
    u.hostname = u.hostname.toLowerCase().replace(/^www\./, '')
    for (const key of [...u.searchParams.keys()]) {
      if (/^(utm_|ref$|spm$|from$|source$|_channel)/i.test(key)) u.searchParams.delete(key)
    }
    let out = u.toString().replace(/\?$/u, '')
    if (out.endsWith('/') && !u.search) out = out.slice(0, -1)
    return out
  } catch {
    return String(rawUrl).trim()
  }
}

export function parsePrize(text, currencyHintRaw) {
  const currencyHint =
    currencyHintRaw && typeof currencyHintRaw === 'object' ? currencyHintRaw.currencyHint : currencyHintRaw
  const raw = String(text ?? '').trim()
  if (!raw) return {}
  const currencyMatch = raw.match(/USD|EUR|GBP|HKD|SGD|AUD|CAD|JPY|CNY|RMB|\$|€|£|¥|元|美元|美金/i)
  let currency = currencyHint || ''
  if (currencyMatch) {
    const c = currencyMatch[0].toUpperCase()
    currency =
      { $: 'USD', '¥': 'CNY', '€': 'EUR', '£': 'GBP', 元: 'CNY', RMB: 'CNY', 美元: 'USD', 美金: 'USD' }[c] ||
      c
  } else if (!currency) currency = 'CNY'

  const numMatch = raw.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(万|w|k|million|m)?/i)
  let amount
  if (numMatch) {
    amount = Number(numMatch[1])
    const unit = (numMatch[2] || '').toLowerCase()
    if (unit === '万' || unit === 'w') amount *= 10000
    else if (unit === 'k') amount *= 1000
    else if (unit === 'm' || unit === 'million') amount *= 1000000
  }
  const rate = FX_TO_CNY[currency] ?? FX_TO_CNY[currencyHint] ?? 1
  const result = { prizeText: raw, currency: currency || 'CNY' }
  if (amount !== undefined && Number.isFinite(amount) && amount > 0) {
    result.prizeAmount = amount
    result.prizeCny = Math.round(amount * rate)
  }
  return result
}

export function extractMsContentText(content, maxParagraphs = 8) {
  if (!content || typeof content !== 'string') return []
  try {
    const parsed = JSON.parse(content)
    const trees = Array.isArray(parsed)
      ? parsed.map((s) => s?.content).filter((c) => Array.isArray(c))
      : [parsed]
    const texts = []
    const inlineText = (node) => {
      if (typeof node === 'string') return node
      if (!Array.isArray(node)) return ''
      return node.slice(2).map(inlineText).join('')
    }
    const collectBlocks = (node) => {
      if (!Array.isArray(node)) return
      const tag = node[0]
      if (typeof tag === 'string' && ['p', 'h1', 'h2', 'h3', 'h4', 'li'].includes(tag)) {
        const t = inlineText(node).replace(/\s+/g, ' ').trim()
        if (t.length >= 12) texts.push(t.slice(0, 360))
        return
      }
      for (const child of node) {
        if (Array.isArray(child)) collectBlocks(child)
      }
    }
    trees.forEach(collectBlocks)
    return [...new Set(texts)].slice(0, maxParagraphs)
  } catch {
    return htmlToParagraphs(content, maxParagraphs)
  }
}

export function dedupeStrings(list, max = 8) {
  return [...new Set((list || []).map((x) => String(x || '').trim()).filter(Boolean))].slice(0, max)
}
