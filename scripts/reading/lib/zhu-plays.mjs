import fs from "node:fs"
import path from "node:path"
const VOL_NAMES = ['一', '二', '三', '四', '五', '六']
const ACT_CN = ['一', '二', '三', '四', '五']
const CN_D = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }

function cnNum(s) {
  if (CN_D[s]) return CN_D[s]
  if (s === '十') return 10
  if (s.startsWith('十')) return 10 + (CN_D[s.slice(1)] || 0)
  if (s.endsWith('十')) return (CN_D[s[0]] || 0) * 10
  const k = s.indexOf('十')
  if (k > 0) return (CN_D[s.slice(0, k)] || 0) * 10 + (CN_D[s.slice(k + 1)] || 0)
  return 0
}

const CIRCLED_RE = /[\u2460-\u2473\u2474-\u249b\u24ea-\u24ff\u3251-\u32bf]/g
const PUA_RE = /[\uE000-\uF8FF]/g

function toHalf(s) {
  return s.replace(/[Ａ-Ｚａ-ｚ０-９　]/g, ch => {
    const code = ch.charCodeAt(0)
    if (code === 0x3000) return ' '
    return String.fromCharCode(code - 0xFEE0)
  })
}

function stripCircled(s) {
  return s.replace(CIRCLED_RE, '')
}

function normT(s) {
  return String(s || '').replace(/[《》\s?？·・―—－\-]/g, '')
}

function isAdLine(l) {
  if (!l) return true
  const t = l.trim()
  const nospace = t.replace(/\s+/g, '')
  if (/^（?莎士比亚全集[一二三四五六七八九十]/.test(nospace)) return true
  const compact = t.replace(/[^a-zA-Z0-9一-龥]/g, '').toLowerCase()
  if (!compact) return t.length <= 12
  if (compact.includes('xiaoshuo')) return true
  if (compact.includes('查看《')) return true
  if (compact.includes('小说') && (compact.includes('txt') || compact.includes('com') || compact.includes('天堂') || compact.includes('网'))) return true
  if (compact.includes('小说') && compact.length <= 12) return true
  if (/www/.test(compact) && compact.length < 45) return true
  if (compact.length < 40 && /(^com)|(\.com)|(com$)/.test(compact) && !/[一-龥]/.test(compact)) return true
  if (/^[a-z0-9]{1,7}$/i.test(t)) return true
  if (/^[,，.。．|｜_\-—－―~～*+\/\\【】\[\]()（）]+$/.test(t)) return true
  return false
}

function cleanBodyText(s) {
  let t = stripCircled(s).replace(PUA_RE, '').replace(/〔[0-9]{1,3}〕/g, '')
  t = t.replace(/[（(]\s*\d{1,3}\s*[）)]/g, '')
  t = t.replace(/([一-龥])\?(?=[一-龥])/g, '$1·')
  t = t.replace(/([一-龥·])\?/g, '$1·')
  t = t.replace(/\?/g, '？')
  t = t.replace(/\s+/g, '')
  return t
}

const GROUP_LABELS = new Set(['众人', '众', '群臣', '众臣', '众贵族', '众市民', '众兵士', '兵士', '侍从', '仆人', '卫士', '内侍', '宫女', '侍女', '太监', '内声', '幕后', '致辞者', '歌者', '唱', '合唱', '水手', '乐工', '市民', '骑士', '众骑士', '群众', '众人声', '内白', '人声'])

const LABEL_STOP = new Set(['剧中人物', '人物', '角色', '地点', '时代', '场景', '序幕', '楔子', '注释', '注', '序曲', '终曲'])

function extractLabel(l) {
  let m = l.match(/^([一-龥·]{1,8})((?:（[^）]{1,12}）)?)[ \t]+(\S.*)$/)
  if (m) return { s: m[1].replace(/\s/g, ''), tag: m[2] || '', x: m[3] }
  m = l.match(/^([一-龥·]{1,8})((?:（[^）]{1,12}）)?)[：:]\s*(\S.*)$/)
  if (m) return { s: m[1].replace(/\s/g, ''), tag: m[2] || '', x: m[3] }
  if (/^[一-龥·]{1,7}$/.test(l)) return { s: l, tag: '', x: '', alone: true }
  return null
}

function labelOk(s) {
  return s.length >= 1 && s.length <= 8 && !LABEL_STOP.has(s) && !/^第[一二三四五六七八九十]+[幕场]$/.test(s) && !/^注/.test(s)
}

function isActHeaderLine(l) {
  const c = l.replace(/\s+/g, '')
  const m = c.match(/^第([一二三四五])幕/)
  if (!m) return null
  if (c.length > 30 || /[，。！？]/.test(c)) return null
  return { act: CN_D[m[1]], tail: l.replace(/^\s*第\s*[一二三四五]\s*幕\s*/, '').trim() }
}

function matchScenePrefix(l) {
  const c = l.replace(/\s+/g, '')
  const m = c.match(/^第([一二三四五六七八九十]+)场/)
  if (!m) return null
  return { cn: m[1], sn: cnNum(m[1]), len: l.length }
}


const volCache = new Map()

function loadVol(sourcesRoot, vName) {
  const key = path.resolve(sourcesRoot) + '|' + vName
  if (volCache.has(key)) return volCache.get(key)
  const file = path.join(sourcesRoot, `shakes-vol-${vName}.txt`)
  const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r/g, '')
  const items = []
  for (const rl of raw.split('\n')) {
    let t = toHalf(stripCircled(rl)).replace(/〔[0-9]{1,3}〕/g, '').trim()
    const c = t.replace(/\s+/g, '')
    const pageHead = c.match(/^莎士比亚全集[一二三四五六七八九十]+(序幕|楔子)$/)
    if (pageHead) t = pageHead[1]
    if (!t || isAdLine(t)) continue
    items.push({ text: t, circledStart: /^\s*[①-⑳㉑-㉟]/.test(rl) && t.length >= 10 })
  }
  const cis = []
  items.forEach((it, i) => {
    if (it.text.replace(/\s+/g, '') === '剧中人物') cis.push(i)
  })
  const anchors = cis.map((ci, k) => findTitleNear(items, ci, cis[k + 1] || items.length)).map((a, k) => ({ ...a, ci: cis[k], nextCi: cis[k + 1] || items.length }))
  const res = { items, anchors, volName: vName }
  volCache.set(key, res)
  return res
}

function findTitleNear(items, ci, nextCi) {
  for (let j = ci - 1; j >= Math.max(0, ci - 35); j--) {
    const l = items[j].text
    const c = l.replace(/\s+/g, '')
    if (/^第[一二三四五]幕/.test(c) || /^第[一二三四五六七八九十]+场/.test(c)) break
    const m = l.match(/^《([^》]{2,32})》/)
    if (m && !/莎士比亚|全集/.test(m[1])) return { titleLine: l, titleIdx: j }
  }
  for (let j = ci - 1; j >= Math.max(0, ci - 12); j--) {
    const l = items[j].text
    const c = l.replace(/\s+/g, '')
    if (/^第/.test(c) || /^注/.test(c) || /^剧/.test(c) || /^（/.test(c)) continue
    if (/^[一-龥?·―—]{2,20}(?:[上中下]篇)?$/.test(c) && l.length <= 24) {
      return { titleLine: l, titleIdx: j }
    }
  }
  for (let j = ci + 1; j <= Math.min(nextCi - 1, ci + 15); j++) {
    const m = items[j].text.match(/^《([^》]{2,32})》/)
    if (m && !/莎士比亚|全集/.test(m[1])) return { titleLine: items[j].text, titleIdx: j }
  }
  return { titleLine: '', titleIdx: -1 }
}

function locateSlice(items, ci, nextCi) {
  let act5Idx = -1
  for (let i = ci; i < nextCi; i++) {
    const a = isActHeaderLine(items[i].text)
    if (a && a.act === 5) { act5Idx = i; break }
  }
  const scanStart = (act5Idx >= 0 ? act5Idx : ci) + 5
  let nextTitleIdx = -1
  for (let j = scanStart; j < nextCi; j++) {
    const l = items[j].text
    const c = l.replace(/s+/g, "")
    const isTitle = /^《[^》]{2,30}》([上中下]篇)?$/.test(c) && !/莎士比亚|全集|圣经|旧约|新约/.test(l)
    const isCastList = /人物列表$/.test(c) && c.length < 24
    if (isTitle || isCastList) {
      let hasCastSoon = isCastList
      for (let k = j + 1; k < Math.min(nextCi, j + 45) && !hasCastSoon; k++) {
        const ck = items[k].text.replace(/s+/g, "")
        if (ck === "剧中人物" || /人物列表$/.test(ck)) hasCastSoon = true
        if (isActHeaderLine(items[k].text)) break
      }
      if (hasCastSoon) { nextTitleIdx = j; break }
    }
  }
  const upperEnd = Math.min(nextCi, nextTitleIdx > 0 ? nextTitleIdx : nextCi)
  const noteStart = act5Idx >= 0 ? act5Idx + 1 : ci + 20
  let noteIdx = -1
  for (let j = noteStart; j < upperEnd; j++) {
    const c = items[j].text.replace(/s+/g, "")
    if (c.startsWith("注释") || c === "注" || c.startsWith("注：") || c.startsWith("注:")) { noteIdx = j; break }
  }
  const searchEnd = noteIdx >= 0 ? noteIdx : upperEnd
  const minCurtain = act5Idx >= 0 ? act5Idx : ci + 100
  let curtainIdx = -1
  for (let j = searchEnd - 1; j > minCurtain; j--) {
    const t = items[j].text
    if (/（[^）]{0,80}下[^）]{0,30}）[。s]*$/.test(t) || /（[^）]{0,60}(?:退场|下场)[^）]{0,20}）[。s]*$/.test(t) || /全剧终|剧终s*$/.test(t)) {
      curtainIdx = j
      break
    }
  }
  let endIdx = upperEnd
  if (curtainIdx >= 0) endIdx = curtainIdx + 1
  else if (noteIdx >= 0) endIdx = noteIdx
  return { start: ci, end: endIdx, act5Idx, noteIdx, curtainIdx, nextTitleIdx }
}

const SCENE_PLACE_TAILS = [
  '另一室', '一室', '外室', '内室', '前厅', '后厅', '大厅', '正厅', '偏厅', '厅堂', '会客厅', '议事厅', '宴会厅', '卧室', '闺房', '书房', '餐室', '饭厅',
  '内宫', '寝宫', '正殿', '偏殿', '大殿', '金銮殿', '宫殿', '露台', '阳台', '走廊', '回廊', '外廊', '长廊', '门厅', '过厅',
  '庭院', '院子', '院落', '天井', '花园', '后花园', '前花园', '园径', '园路', '果园', '公园', '国会花园', '苑囿',
  '森林', '树林', '林地', '林中', '林间', '林内', '林边', '荒林', '丛林', '松林', '橡林', '林苑',
  '荒原', '旷野', '平原', '原野', '平地', '山坡', '山腰', '山脚', '山顶', '山巅', '山岗', '高岗', '山野', '山谷', '岗上', '旷地',
  '战场', '战地', '阵地', '营地', '军营', '营中', '营内', '帐前', '帐后', '帐旁', '帐外', '帐内', '帐中', '营帐', '军帐', '帐幕', '行辕', '军中', '营前',
  '街道', '街市', '街头', '街口', '街心', '街上', '街旁', '街角', '街衢', '巷口', '巷中', '巷内', '小巷', '大路', '小路', '公路', '大路旁', '路上', '路旁', '路边', '道旁', '途中', '通衢', '甬道', '过道',
  '城门口', '城门前', '城门', '城墙上', '城墙', '城堡前', '城堡上', '城堡内', '城堡中', '城堡', '城下', '城前', '城边', '城里', '城内', '城外', '城头', '城楼', '城垛',
  '宫门前', '宫门外', '宫殿前', '宫前', '宫后', '宫旁', '宫门', '宫墙外', '宫外', '府门前', '府门外', '府前', '府后', '府旁', '府门', '宅门前', '宅前', '宅后', '宅旁', '宅门',
  '家门前', '家门口', '家门', '门前', '门口', '门外', '门旁', '门边', '窗下', '窗前', '帘外', '帘内', '台后', '后台', '台前',
  '河边', '河旁', '河岸', '河畔', '河堤', '海滨', '海边', '海口', '海岸', '海滩', '滩头', '滩上', '港外', '港内', '港口', '海港', '码头', '船上', '甲板', '船舱', '舱中', '船头', '船尾', '渡头', '渡口',
  '桥头', '桥边', '桥上', '桥下', '桥畔', '礼拜堂', '教堂内部', '教堂内', '教堂前', '教堂外', '教堂中', '教堂', '寺院', '庙宇', '神庙', '神殿', '神坛前', '祭坛前', '祭台前', '寺内', '寺中', '寺前', '寺后', '庵中', '庵内', '庵前', '尼庵', '观内', '观中', '庵院',
  '墓前', '墓地', '坟场', '坟前', '墓旁', '陵前', '冢前', '碑前', '树下', '树旁', '石下', '石旁', '岩石间', '岩石旁', '岩窟', '岩洞', '山洞', '洞穴', '洞内', '洞前', '洞口', '石窟',
  '井边', '井旁', '湖边', '湖畔', '溪边', '溪畔', '池边', '池畔', '塘边', '泽畔', '沼地', '沼泽',
  '沙地', '沙滩', '荒地', '草地', '草坪', '牧场上', '牧场', '村舍', '村边', '村口', '村中', '村前', '村后', '田庄', '乡间', '乡村', '郊野', '郊外', '荒野', '野外', '荒郊', '荒村', '荒岛', '野地', '野地中',
  '楼上', '楼下', '楼前', '楼内', '阁内', '塔上', '塔内', '塔顶', '塔前', '塔后', '房内', '室内', '屋里', '屋外', '室中', '堂内', '堂上', '堂前', '殿内', '殿上', '殿前', '殿中',
  '店中', '店内', '店前', '酒店前', '酒店中', '酒店内', '旅馆', '旅店', '客店', '客栈', '酒馆内', '市场', '广场', '竞技场', '比武场', '剧场', '戏台', '台上', '台下',
  '同前', '同一地点', '原处', '另一处', '又一处', '某处', '某地', '地窖', '地下室', '密室', '闺阁', '内房', '套房',
  '法院', '法庭', '法堂', '公堂', '大堂', '审判厅', '衙门', '官府', '监狱', '牢狱', '牢中', '牢内', '狱中', '狱内', '囚室', '地牢',
  '床边', '榻前', '榻旁', '桌旁', '桌前', '案前', '宝座前', '王座前', '御座前', '御前', '阶前',
  '王宫', '宫廷', '皇宫', '朝廷', '朝堂', '寝殿', '正宫', '内殿', '大厅内', '庭院中', '园子里', '住宅', '公馆', '邸宅', '官邸', '寓所', '宅第', '茅屋', '草屋', '木屋', '小屋', '篷车', '营帐前', '城墙下', '城楼下', '城门下',
  '宫中', '宫内', '府中', '家中', '宅中', '殿中', '堂中',
].sort((a, b) => b.length - a.length)
const SCENE_SINGLE_TAILS = new Set(['厅', '堂', '室', '房', '屋', '院', '园', '场', '道', '街', '桥', '岸', '滩', '港', '城', '营', '帐', '原', '野', '郊', '村', '庄', '林', '岗', '井', '泉', '湖', '河', '店', '栈', '舍', '苑', '陵', '墓', '坟', '台', '馆', '牢', '狱', '堡', '寨', '驿', '亭'])

function scenePlaceEndsAt(s, i) {
  for (const w of SCENE_PLACE_TAILS) {
    if (i >= w.length && s.startsWith(w, i - w.length)) return true
  }
  if (i >= 1 && SCENE_SINGLE_TAILS.has(s[i - 1])) {
    const prev = i >= 2 ? s[i - 2] : ''
    if (prev && !/[的、，。与和及]/.test(prev)) return true
  }
  return false
}

const SCENE_GROUP_START_RE = /^(?:众|二人|三人|四人|五人|六人|七人|八人|若干|许多|一群|一队|两|侍从|仆人|仆役|奴仆|卫士|兵士|兵丁|兵卒|兵|差役|捕快|捕役|衙役|宫女|侍女|婢女|内侍|太监|大臣|群臣|百姓|民众|群众|市民|水手|船夫|渔夫|牧人|牧童|农夫|村民|猎户|猎人|军人|卫兵|哨兵|骑兵|步兵|军官|将领|士兵|甲士|武士|旗手|鼓手|号手|传令官|使者|信使|报信人|使臣|官员|官吏|贵族|骑士|绅士|淑女|贵妇|妇女|女人|男子|男人|老人|少年|小孩|孩子|婴儿|小儿|鬼魂|幽灵|精灵|仙女|小仙|仙人|女神|乐队|乐工|歌者|优伶|丑角|小丑|乡人|村夫|村妇|老妇|老翁|厨子|侍者|酒保|店主|商人|书记|法官|律师|狱吏|狱卒|看守|僧侣|僧人|修道士|修女|神父|牧师|主教|教士|尼姑|道士|祭司|预言者|巫师|巫婆|医生|医师|学者|先生|太太|夫人|小姐|公主|王子|国王|王后|女王|太子|亲王|公爵|侯爵|伯爵|子爵|男爵|勋爵|邻居|路人|行人|随从|跟班|手下|宾客|客人|来宾|观众)/

const SCENE_SFX_START_RE = /^(?:[（(]|号角|内声|鼓声|乐声|音乐|炮声|雷声|钟声|喇叭|军号|叫嚣|喧哗|歌声|呼喊|喊声|哭声|笑声|掌声|人声|嘈杂声|喧哗声|马蹄声|脚步声|敲门声|呐喊声)/

function extraStartsLikeStage(rest, speakers) {
  if (!rest) return false
  if (SCENE_SFX_START_RE.test(rest)) return true
  if (speakers) {
    for (const name of speakers) {
      if (name.length < 2) continue
      for (const pre of ['', '唐·']) {
        const head = pre + name
        if (rest.startsWith(head)) {
          const next = rest[head.length] || ''
          if (!next || '、，,及与和偕率引抱持扶带押陪随同作穿披立坐自上向从或等。'.includes(next)) return true
        }
      }
    }
  }
  return SCENE_GROUP_START_RE.test(rest)
}

function formatSceneH(sceneCn, rawLine, speakers) {
  const label = `第${sceneCn}场`
  const rem = rawLine.replace(/^\s*第\s*[一二三四五六七八九十]+\s*场\s*/, '').trim()
  const bare = cleanBodyText(rem)
  if (!bare) return { hText: label, extra: '' }
  const s = bare.replace(/[。．]+$/, '')

  // Pure place heading (possibly with `城名。建筑` separator, without entrance/stage direction)
  const hasStage = /(?:上|入|出场|登场)[。，；！]?$/.test(s) || /[、；！]/.test(s)
  if (!hasStage && s.length <= 28 && s.length >= 2) {
    const lastSeg = s.slice(s.lastIndexOf('。') + 1)
    if ((lastSeg.length >= 2 && scenePlaceEndsAt(s, s.length)) || s === '同前') {
      return { hText: `${label} · ${s.replace(/。/g, ' · ')}`, extra: '' }
    }
  }

  // Mixed heading: cut right after a place noun where a cast list / stage direction begins.
  // Always slice by exact index so place + extra never drops a character.
  for (let i = s.length - 2; i >= 2; i--) {
    if (!scenePlaceEndsAt(s, i)) continue
    const rest = s.slice(i)
    if (!extraStartsLikeStage(rest, speakers)) continue
    const segStart = s.lastIndexOf('。', i - 1) + 1
    const seg = s.slice(segStart, i)
    if (seg.length < 2 && s.slice(0, i) !== '同前') continue
    if (/[的与和及]$/.test(seg)) continue
    const place = s.slice(0, i).replace(/。/g, ' · ')
    let extra = s.slice(i)
    if (!/[。！？]$/.test(extra)) extra += '。'
    return { hText: `${label} · ${place}`, extra }
  }

  // Unsure where place ends: keep `h` clean (`第X场`) and keep full stage line in `q` without loss
  return { hText: label, extra: bare }
}


function isStageLine(l) {
  if (/^[（(]/.test(l) && /[)）]\s*$/.test(l)) {
    if (/^(?:[（(][^（）()]*[)）])+$/.test(l)) return true
    if (l.lastIndexOf('）') === l.length - 1 || l.lastIndexOf(')') === l.length - 1) return true
  }
  if (l.length <= 26 && /^[一-龥、，]{1,24}(?:上|下|同下|各下|俱下)[。．]?$/.test(l)) return true
  return false
}

function buildSpeakers(cutTexts, castEnd) {
  const castSet = new Set()
  for (let i = 1; i < castEnd; i++) {
    const l = cutTexts[i]
    if (l.replace(/\s+/g, '') === '剧中人物') continue
    const parts = l.split(/\s{2,}/)[0].split(/[、，,]/)
    for (const p of parts) {
      const t = p.replace(/\s+/g, '')
      if (/^[一-龥·]{1,8}$/.test(t) && !LABEL_STOP.has(t) && !/[。，：]/.test(t) && !/国王$|公爵$|侯爵$|伯爵$|之女$|之子$|长子$|次子$|女儿$|父亲$|母亲$/.test(t)) {
        castSet.add(t)
      }
    }
  }
  const freq = new Map()
  for (let i = castEnd; i < cutTexts.length; i++) {
    const l = cutTexts[i]
    if (isActHeaderLine(l)) continue
    const sp = matchScenePrefix(l)
    if (sp && sp.len < 120) continue
    const m = extractLabel(l)
    if (m && labelOk(m.s)) freq.set(m.s, (freq.get(m.s) || 0) + 1)
  }
  const speakers = new Set()
  for (const [s, f] of freq) {
    if ((castSet.has(s) && f >= 1) || f >= 5 || (GROUP_LABELS.has(s) && f >= 2)) speakers.add(s)
  }
  return speakers
}

function parseMainSlice(cutItems, spec) {
  const cutTexts = cutItems.map(it => it.text)
  const n = cutTexts.length
  let bodyStart = 1
  for (let i = 1; i < n; i++) {
    const l = cutTexts[i]
    const c = l.replace(/\s+/g, '')
    const sp = matchScenePrefix(l)
    if (isActHeaderLine(l) || (sp && sp.sn === 1 && sp.len < 120) || c === '序幕' || c === '楔子') { bodyStart = i; break }
  }
  const speakers = buildSpeakers(cutTexts, bodyStart)

  const chapters = []
  let curCh = null
  let curActNum = 0
  let lastScene = 0
  let curD = null
  const preBlocks = []
  const wedgeHolder = { blocks: preBlocks, _actNum: -2 }
  const badScenes = []
  let circledPrefixLines = 0
  const titleNorm = normT(spec.zhTitle)

  function pushBlock(b) {
    if (curCh) curCh.blocks.push(b)
  }

  function openAct(num, tail) {
    const ch = { title: `第${ACT_CN[num - 1]}幕`, blocks: [], _actNum: num, _sceneNums: [] }
    if (num === 1 && preBlocks.length) ch.blocks.push(...preBlocks.splice(0))
    chapters.push(ch)
    curCh = ch
    curActNum = num
    lastScene = 0
    curD = null
    if (tail) {
      const tx = cleanBodyText(tail)
      if (tx) ch.blocks.push({ t: 'q', x: tx })
    }
  }

  function addScene(l, cn, sn) {
    const { hText, extra } = formatSceneH(cn, l, speakers)
    curCh.blocks.push({ t: 'h', x: hText })
    curCh._sceneNums.push(sn)
    if (extra) curCh.blocks.push({ t: 'q', x: extra })
    lastScene = sn
    curD = null
  }

  for (let i = bodyStart; i < n; i++) {
    const rawIt = cutItems[i]
    const l = cutTexts[i]
    const c = l.replace(/\s+/g, '')
    if (rawIt.circledStart) circledPrefixLines++

    if (c === '剧中人物' || /人物列表$/.test(c)) { curD = null; continue }
    if (/^《[^》]+》([上中下]篇)?$/.test(c) && normT(c) === titleNorm) continue

    const ah = isActHeaderLine(l)
    if (ah) {
      if (curCh && curCh._actNum === ah.act && lastScene === 0) continue
      openAct(ah.act, ah.tail)
      continue
    }

    if (c === '序幕') {
      curCh = { title: '序幕', blocks: [], _actNum: 0, _sceneNums: [] }
      chapters.push(curCh)
      curActNum = 0
      lastScene = 0
      curD = null
      continue
    }

    if (c === '楔子' || (c.startsWith('楔子') && c.length <= 10)) {
      curCh = wedgeHolder
      lastScene = 0
      curD = null
      if (preBlocks.length === 0 || preBlocks[preBlocks.length - 1].x !== '楔子') preBlocks.push({ t: 'q', x: '楔子' })
      continue
    }

    if (c === '终曲' || c === '尾声' || c === '剧终') {
      pushBlock({ t: 'q', x: c })
      curD = null
      continue
    }

    if (c.startsWith('序曲') && l.length < 60) {
      if (curActNum === 4 && lastScene >= 1 && curCh && curCh._actNum === 4) {
        let hasS1 = false
        for (let k = i + 1; k < Math.min(n, i + 14); k++) {
          const ck = cutTexts[k].replace(/\s+/g, '')
          if (ck.startsWith('第五幕')) break
          const spk = matchScenePrefix(cutTexts[k])
          if (spk && spk.sn === 1 && spk.len < 120) { hasS1 = true; break }
        }
        if (hasS1) openAct(5, '')
      }
      if (!curCh) curCh = wedgeHolder
      curCh.blocks.push({ t: 'q', x: '序曲' })
      curD = null
      const tail = cleanBodyText(l.replace(/^\s*序\s*曲\s*/, ''))
      if (tail) curCh.blocks.push({ t: 'q', x: tail })
      continue
    }

    const sp = matchScenePrefix(l)
    if (sp && sp.len < 120 && sp.sn >= 1) {
      if (!curCh || curCh === wedgeHolder) openAct(1, '')
      if (sp.sn === lastScene + 1) {
        addScene(l, sp.cn, sp.sn)
      } else if (sp.sn === 1 && lastScene >= 2 && curActNum >= 1 && curActNum < 5) {
        openAct(curActNum + 1, '')
        addScene(l, sp.cn, sp.sn)
      } else {
        badScenes.push(`${i}:${l.slice(0, 40)}`)
        const qx = cleanBodyText(l)
        if (l.length < 80 && qx) pushBlock({ t: 'q', x: qx })
        else if (curD) curD.x += qx
        curD = null
      }
      continue
    }

    if (isStageLine(l)) {
      const x = cleanBodyText(l)
      if (x) pushBlock({ t: 'q', x })
      curD = null
      continue
    }

    const ms = extractLabel(l)
    if (ms && speakers.has(ms.s)) {
      curD = { t: 'd', s: ms.s, x: cleanBodyText((ms.tag || '') + (ms.x || '')) }
      pushBlock(curD)
      continue
    }

    const x = cleanBodyText(l)
    if (!x) continue
    if (curD && curD.t === 'd') curD.x += x
    else pushBlock({ t: (x.startsWith('（') || x.startsWith('(')) ? 'q' : 'p', x })
  }

  const out = []
  const meta = []
  for (const ch of chapters) {
    const blocks = ch.blocks.filter(b => b && b.x)
    if (!blocks.length) continue
    const tocChildren = blocks.filter(b => b.t === 'h').map(b => b.x)
    out.push({ title: ch.title, sub: `${tocChildren.length} 场`, blocks, tocChildren })
    meta.push({ actNum: ch._actNum, sceneNums: ch._sceneNums })
  }
  return { chapters: out, meta, diag: { badScenes, circledPrefixLines, bodyStart, sliceLen: n } }
}


const brCache = new Map()

function loadBrItems(sourcesRoot, fileName) {
  const key = path.resolve(sourcesRoot) + '|' + fileName
  if (brCache.has(key)) return brCache.get(key)
  const raw = fs.readFileSync(path.join(sourcesRoot, fileName), 'utf8').replace(/^\uFEFF/, '').replace(/\r/g, '')
  const items = []
  for (const rl of raw.split('\n')) {
    let t = toHalf(stripCircled(rl)).replace(/^\s*正文\s*/, '').trim()
    if (!t || isAdLine(t)) continue
    items.push({ text: t, circledStart: /^\s*[①-⑳㉑-㉟]/.test(rl) && t.length >= 10 })
  }
  brCache.set(key, items)
  return items
}

function parseBrSlice(items, spec) {
  let bodyStart = 0
  for (let i = 0; i < items.length; i++) {
    if (isActHeaderLine(items[i].text)) { bodyStart = i; break }
  }
  let noteIdx = -1
  for (let i = bodyStart + 10; i < items.length; i++) {
    const c = items[i].text.replace(/\s+/g, '')
    if (c.startsWith('注释') || c === '注') { noteIdx = i; break }
  }
  const endIdx = noteIdx >= 0 ? noteIdx : items.length

  const freq = new Map()
  for (let i = bodyStart; i < endIdx; i++) {
    const l = items[i].text
    if (/^[一-龥·]{1,7}$/.test(l) && !LABEL_STOP.has(l)) freq.set(l, (freq.get(l) || 0) + 1)
  }
  const speakers = new Set()
  for (const [s, f] of freq) if (f >= 2 && labelOk(s)) speakers.add(s)

  const chapters = []
  let curCh = null
  let curActNum = 0
  let lastScene = 0
  let curD = null
  const badScenes = []
  let circledPrefixLines = 0

  function openAct(num) {
    curCh = { title: `第${ACT_CN[num - 1]}幕`, blocks: [], _actNum: num, _sceneNums: [] }
    chapters.push(curCh)
    curActNum = num
    lastScene = 0
    curD = null
  }

  for (let i = bodyStart; i < endIdx; i++) {
    const it = items[i]
    const l = it.text
    if (it.circledStart) circledPrefixLines++
    const ah = isActHeaderLine(l)
    if (ah) { openAct(ah.act); continue }
    const sp = matchScenePrefix(l)
    if (sp && sp.len < 120) {
      if (!curCh) openAct(1)
      if (sp.sn === lastScene + 1) {
        const { hText, extra } = formatSceneH(sp.cn, l, speakers)
        curCh.blocks.push({ t: 'h', x: hText })
        curCh._sceneNums.push(sp.sn)
        if (extra) curCh.blocks.push({ t: 'q', x: extra })
        lastScene = sp.sn
        curD = null
      } else if (sp.sn === 1 && lastScene >= 2 && curActNum >= 1 && curActNum < 5) {
        openAct(curActNum + 1)
        const { hText, extra } = formatSceneH(sp.cn, l, speakers)
        curCh.blocks.push({ t: 'h', x: hText })
        curCh._sceneNums.push(sp.sn)
        if (extra) curCh.blocks.push({ t: 'q', x: extra })
        lastScene = sp.sn
      } else {
        badScenes.push(`${i}:${l.slice(0, 40)}`)
      }
      continue
    }
    const isBrStage = (/^[（(].*[)）]$/.test(l) && !/^（旁白）/.test(l) && l.length <= 60)
      || (/^[一-龥、，]{2,32}(?:上|下)[。．]$/.test(l) && (l.includes('、') || l.length <= 14))
      || /^(?:喇叭|号角|音乐|鼓声|内声)[^。]{0,20}。/.test(l)
    if (isBrStage) {
      const x = cleanBodyText(l)
      if (x) curCh.blocks.push({ t: 'q', x })
      curD = null
      continue
    }
    if (/^[一-龥·]{1,7}$/.test(l) && speakers.has(l)) {
      curD = { t: 'd', s: l, x: '' }
      curCh.blocks.push(curD)
      continue
    }
    const x = cleanBodyText(l)
    if (!x) continue
    if (curD && curD.t === 'd') curD.x += x
    else curCh.blocks.push({ t: 'p', x })
  }

  const out = []
  const meta = []
  for (const ch of chapters) {
    const blocks = ch.blocks.filter(b => b && b.x)
    if (!blocks.length) continue
    out.push({ title: ch.title, blocks, tocChildren: blocks.filter(b => b.t === 'h').map(b => b.x) })
    meta.push({ actNum: ch._actNum, sceneNums: ch._sceneNums })
  }
  return { chapters: out, meta, diag: { badScenes, circledPrefixLines, sliceLen: endIdx - bodyStart } }
}

const LATIN_PAREN_RE = /[（(][a-zA-Z][a-zA-Z\s\.\-．]{3,}[)）]/g
const TAIL_OK_RE = /[。！？…”）]$/

function blockChars(b) {
  const s = b.t === 'v' ? (b.lines || []).join('') : (b.x || '')
  return s.replace(/\s+/g, '').length
}

function chapterChars(ch) {
  return ch.blocks.reduce((sum, b) => sum + blockChars(b), 0)
}

function validatePlay(parsed, spec) {
  const { chapters, meta, diag } = parsed
  const reasons = []
  const mainIdx = []
  meta.forEach((m, i) => { if (m.actNum >= 1) mainIdx.push(i) })
  const actNums = mainIdx.map(i => meta[i].actNum)
  if (actNums.join(',') !== '1,2,3,4,5') reasons.push(`幕序列异常：${actNums.join(',') || '无'}`)
  const sceneCounts = []
  for (const idx of mainIdx) {
    const sns = meta[idx].sceneNums || []
    const ch = chapters[idx]
    const hCount = ch.blocks.filter(b => b.t === 'h').length
    let cont = sns.length === hCount && sns.length >= 1
    for (let k = 0; k < sns.length; k++) if (sns[k] !== k + 1) cont = false
    if (!cont) reasons.push(`${ch.title}场号不连续（${sns.join(',')}，h=${hCount}）`)
    sceneCounts.push(sns.length)
  }
  for (let i = 0; i < meta.length; i++) {
    if (meta[i].actNum === 0) {
      if (i !== 0 || mainIdx[0] !== 1) reasons.push('序幕位置异常')
      const sns = meta[i].sceneNums || []
      const hCount = chapters[i].blocks.filter(b => b.t === 'h').length
      let ok = sns.length === hCount
      for (let k = 0; k < sns.length; k++) if (sns[k] !== k + 1) ok = false
      if (!ok || sns.length === 0) reasons.push('序幕场号异常')
    }
  }
  let dCount = 0
  let latinCount = 0
  const latinSamples = []
  let totalChars = 0
  let minChChars = Infinity
  for (const ch of chapters) {
    let cc = 0
    for (const b of ch.blocks) {
      const s = b.t === 'v' ? (b.lines || []).join('') : (b.x || '')
      if (b.t === 'd') dCount++
      if (b.t === 'title') reasons.push('出现 title 块')
      if (s.includes('\n') || s.includes('\r')) reasons.push('块内包含换行符')
      const m = s.match(LATIN_PAREN_RE)
      if (m) { latinCount += m.length; if (latinSamples.length < 2) latinSamples.push(m[0]) }
      const len = s.replace(/\s+/g, '').length
      cc += len
    }
    totalChars += cc
    if (cc < minChChars) minChChars = cc
  }
  if (dCount < 120) reasons.push(`d 块过少（${dCount}）`)
  if (latinCount > 0) reasons.push(`正文夹带英文括号注释（${latinCount}处，如 ${latinSamples.join('、')}）`)
  if (diag.circledPrefixLines >= 4) reasons.push(`行首圈码注文混入严重（${diag.circledPrefixLines}行）`)
  const lastCh = chapters[chapters.length - 1]
  const lastB = lastCh && lastCh.blocks[lastCh.blocks.length - 1]
  const tailText = lastB ? (lastB.t === 'v' ? lastB.lines.join('') : lastB.x) : ''
  if (!TAIL_OK_RE.test(tailText)) reasons.push('末章结尾非收尾标点')
  if (totalChars < 20000) reasons.push(`总字数偏少（${totalChars}）`)
  if (spec.slug === 'king-john' && sceneCounts.join(',') !== '1,1,4,3,7') reasons.push(`约翰王场数非1,1,4,3,7（${sceneCounts.join(',')}）`)

  return {
    ok: reasons.length === 0,
    reasons,
    stats: {
      actNums, sceneCounts, chapterCount: chapters.length, wordCount: totalChars,
      minChChars: minChChars === Infinity ? 0 : minChChars, dCount,
      hasPrologue: meta.some(m => m.actNum === 0),
      badSceneCount: diag.badScenes.length, badSceneSample: diag.badScenes.slice(0, 5),
      circledPrefixLines: diag.circledPrefixLines,
      tailSample: tailText.slice(-45),
    },
  }
}


export const TARGET_SPECS = [
  {
    "zhTitle": "一报还一报",
    "slug": "measure-for-measure"
  },
  {
    "zhTitle": "无事生非",
    "slug": "much-ado-about-nothing"
  },
  {
    "zhTitle": "冬天的故事",
    "slug": "the-winters-tale"
  },
  {
    "zhTitle": "仲夏夜之梦",
    "slug": "a-midsummer-nights-dream"
  },
  {
    "zhTitle": "约翰王",
    "slug": "king-john"
  },
  {
    "zhTitle": "驯悍记",
    "slug": "the-taming-of-the-shrew"
  },
  {
    "zhTitle": "亨利四世上篇",
    "slug": "henry-iv-part-1"
  },
  {
    "zhTitle": "亨利四世下篇",
    "slug": "henry-iv-part-2"
  },
  {
    "zhTitle": "亨利五世",
    "slug": "henry-v"
  },
  {
    "zhTitle": "亨利六世上篇",
    "slug": "henry-vi-part-1"
  },
  {
    "zhTitle": "亨利六世中篇",
    "slug": "henry-vi-part-2"
  },
  {
    "zhTitle": "亨利六世下篇",
    "slug": "henry-vi-part-3"
  },
  {
    "zhTitle": "亨利八世",
    "slug": "henry-viii"
  },
  {
    "zhTitle": "李尔王",
    "slug": "king-lear"
  },
  {
    "zhTitle": "辛白林",
    "slug": "cymbeline"
  },
  {
    "zhTitle": "麦克白",
    "slug": "macbeth"
  },
  {
    "zhTitle": "终成眷属",
    "slug": "alls-well-that-ends-well"
  },
  {
    "zhTitle": "皆大欢喜",
    "slug": "as-you-like-it"
  },
  {
    "zhTitle": "科利奥兰纳斯",
    "slug": "coriolanus"
  },
  {
    "zhTitle": "泰尔亲王配力克里斯",
    "slug": "pericles"
  },
  {
    "zhTitle": "泰特斯安德洛尼克斯",
    "slug": "titus-andronicus"
  },
  {
    "zhTitle": "爱的徒劳",
    "slug": "loves-labours-lost"
  },
  {
    "zhTitle": "特洛伊罗斯与克瑞西达",
    "slug": "troilus-and-cressida"
  },
  {
    "zhTitle": "理查二世",
    "slug": "richard-ii"
  },
  {
    "zhTitle": "理查三世",
    "slug": "richard-iii"
  },
  {
    "zhTitle": "第十二夜",
    "slug": "twelfth-night"
  },
  {
    "zhTitle": "奥瑟罗",
    "slug": "othello"
  },
  {
    "zhTitle": "温莎的风流娘儿们",
    "slug": "the-merry-wives-of-windsor"
  },
  {
    "zhTitle": "雅典的泰门",
    "slug": "timon-of-athens"
  },
  {
    "zhTitle": "裘力斯凯撒",
    "slug": "julius-caesar"
  },
  {
    "zhTitle": "错误的喜剧",
    "slug": "the-comedy-of-errors"
  },
  {
    "zhTitle": "暴风雨",
    "slug": "the-tempest"
  }
]

export const ZHU_PLAYS = TARGET_SPECS

const BR_FALLBACK = {
  'king-lear': 'br-lear.txt',
  'titus-andronicus': 'br-titus.txt',
  'the-comedy-of-errors': 'br-errors.txt',
  'the-winters-tale': 'br-winter.txt',
}

const EXCLUDED_SLUGS = new Set(['hamlet', 'romeo-and-juliet', 'the-merchant-of-venice'])
const resultCache = new Map()

function scoreTitle(titleLine, zhTitle) {
  const tn = normT(titleLine)
  const sn = normT(zhTitle)
  if (!tn || !sn) return 0
  if (tn === sn) return 100
  if (tn.includes(sn)) return 60
  if (tn.length >= 4 && sn.includes(tn)) return 40
  return 0
}

function buildAll(sourcesRoot) {
  const key = path.resolve(sourcesRoot)
  if (resultCache.has(key)) return resultCache.get(key)

  const vols = VOL_NAMES.map(v => loadVol(sourcesRoot, v))
  const plays = {}
  const rejected = []
  const notesBySlug = {}
  const statsBySlug = {}

  for (const spec of TARGET_SPECS) {
    if (EXCLUDED_SLUGS.has(spec.slug)) continue
    const cands = []
    for (const vol of vols) {
      for (const a of vol.anchors) {
        const sc = scoreTitle(a.titleLine, spec.zhTitle)
        if (sc > 0) cands.push({ vol, a, score: sc })
      }
    }
    cands.sort((x, y) => y.score - x.score)

    let best = null
    const triedReasons = []
    for (const cand of cands.slice(0, 4)) {
      const loc = locateSlice(cand.vol.items, cand.a.ci, cand.a.nextCi, cand.a.titleIdx)
      const cutItems = cand.vol.items.slice(loc.start, loc.end)
      const parsed = parseMainSlice(cutItems, spec)
      const val = validatePlay(parsed, spec)
      if (val.ok) {
        best = { source: `第${cand.vol.volName}卷`, fileName: '', chapters: parsed.chapters, val, loc }
        break
      }
      triedReasons.push(`${cand.vol.volName}卷切片不合格（${val.reasons.slice(0, 2).join('；')}）`)
      if (!best) best = { source: `第${cand.vol.volName}卷`, failed: true }
    }

    if (!best || best.failed) {
      const brFile = BR_FALLBACK[spec.slug]
      if (brFile) {
        try {
          const items = loadBrItems(sourcesRoot, brFile)
          const parsed = parseBrSlice(items, spec)
          const val = validatePlay(parsed, spec)
          if (val.ok) {
            const extra = triedReasons.length ? `；卷内切片未采用（${triedReasons[0]}）` : ''
            best = { source: `单文件 ${brFile}`, fileName: brFile, chapters: parsed.chapters, val, noteExtra: extra }
          } else {
            triedReasons.push(`${brFile} 亦不合格（${val.reasons.slice(0, 2).join('；')}）`)
            best = null
          }
        } catch (e) {
          triedReasons.push(`${brFile} 读取失败：${e.message}`)
          best = null
        }
      }
    }

    if (!best || best.failed || !best.chapters) {
      let reason = '未能在 6 卷中定位该剧人物表锚点'
      if (triedReasons.length) reason = triedReasons[0]
      rejected.push({ slug: spec.slug, zhTitle: spec.zhTitle, reason })
      continue
    }

    const val = best.val
    let notes = `朱生豪译本（${best.source}），已剥圈码、去广告并截除卷末注释`
    if (val.stats.hasPrologue) notes += '；有序幕，单列第 0 章并保留场 h'
    if (best.fileName === 'br-lear.txt') notes += '；人名独立成行格式，按“人名→续行台词”解析'
    if (best.noteExtra) notes += best.noteExtra
    if (val.stats.badSceneCount > 0) notes += `；正文疑似场行未采纳 ${val.stats.badSceneCount} 处（不影响幕场连续）`

    plays[spec.slug] = best.chapters
    notesBySlug[spec.slug] = notes
    statsBySlug[spec.slug] = val.stats
  }

  const res = { plays, rejected, notesBySlug, statsBySlug }
  resultCache.set(key, res)
  return res
}

export function parseZhuPlays(sourcesRoot, slug) {
  const all = buildAll(sourcesRoot)
  if (slug !== undefined && slug !== null) return all.plays[slug] || null
  return all.plays
}

export function getZhuDiagnostics(sourcesRoot) {
  const all = buildAll(sourcesRoot)
  return { rejected: all.rejected, notesBySlug: all.notesBySlug, statsBySlug: all.statsBySlug }
}
