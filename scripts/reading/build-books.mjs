import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  readLuxunProse, readLuxunDrama, parseCamel, parseOuYou, parseChenLun, parseMengHuji,
  parseShakeSameLine, parseRomeo, parseEnglishBook,
} from './lib/sources.mjs'
import { parseTang300, parseSong300, parseHongLouMeng } from './lib/classics.mjs'
import { buildExtraChapters } from './lib/extra-parsers.mjs'
import { EXTRA_BOOKS_META, EXTRA_EXPECTED_COUNTS, EXTRA_MIN_CHARS, EXTRA_SOURCE_NOTES } from './lib/extra-meta.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SITE_ROOT = path.resolve(__dirname, '../..')
const SOURCES = process.env.READING_SOURCES || path.resolve(SITE_ROOT, '../sources/raw')
const OUT_DIR = path.join(SITE_ROOT, 'public/reading-data')

if (!fs.existsSync(SOURCES)) throw new Error('Sources directory missing: ' + SOURCES)

const BOOKS_META = [
  // 现代中文
  { slug: 'nahan', title: '呐喊', author: '鲁迅', yearLabel: '1923', category: 'zh-modern', color: '#a63a2b', pattern: 1, spineFactor: 1.05, intro: '从狂人、孔乙己到故乡的闰土，中国新文学的第一声呐喊。鲁迅写尽了旧世里的看客、麻木与不甘沉没的微弱光亮。' },
  { slug: 'panghuang', title: '彷徨', author: '鲁迅', yearLabel: '1926', category: 'zh-modern', color: '#3e5266', pattern: 2, spineFactor: 1.0, intro: '祝福的门槛、酒楼的微雪、伤逝的手记。十一篇小说写的是五四退潮后，知识者与底层人共同的无处可走。' },
  { slug: 'zhaohuaxishi', title: '朝花夕拾', author: '鲁迅', yearLabel: '1928', category: 'zh-modern', color: '#7a6b47', pattern: 3, spineFactor: 1.0, intro: '四十岁时回望童年：百草园的泥墙、长妈妈的山海经、藤野先生的讲义。温情与批判，都在午后炉火边的回忆里。' },
  { slug: 'yecao', title: '野草', author: '鲁迅', yearLabel: '1927', category: 'zh-modern', color: '#3f4f3b', pattern: 4, spineFactor: 0.82, intro: '在我自己，我以为我绝望了，然而我毕竟不能止于绝望。二十三篇散文诗与两篇序，是鲁迅最幽深也最真实的内心独白。' },
  { slug: 'gushixinxian', title: '故事新编', author: '鲁迅', yearLabel: '1936', category: 'zh-modern', color: '#8f4b32', pattern: 5, spineFactor: 1.0, intro: '补天、奔月、铸剑、理水——上古神话与先秦诸子被请进现代口语，庄严里翻出荒诞，悲凉里生出侠气。' },
  { slug: 'luotuoxiangzi', title: '骆驼祥子', author: '老舍', yearLabel: '1936', category: 'zh-modern', color: '#6e4b3a', pattern: 0, spineFactor: 1.2, intro: '一个要强的北平车夫，只想拥有一辆自己的洋车。三起三落，北平的风沙与暑热里，一个体面人怎样被磨碎。' },
  { slug: 'ouyouzaji', title: '欧游杂记', author: '朱自清', yearLabel: '1934', category: 'zh-modern', color: '#4e6370', pattern: 1, spineFactor: 0.92, intro: '威尼斯的水、罗马的废墟、莱茵河的晚钟。朱自清带着白话文的洁净笔意走过欧洲十城，像把远方带回了书桌前。' },
  { slug: 'chenlun', title: '沉沦', author: '郁达夫', yearLabel: '1921', category: 'zh-modern', color: '#55524e', pattern: 2, spineFactor: 0.9, intro: '海外孤灯下青年的敏感、苦闷与自嘲。中国现代文学第一部短篇小说集，写尽了向内深渊的坦白。' },
  { slug: 'menghuji', title: '猛虎集', author: '徐志摩', yearLabel: '1931', category: 'zh-modern', color: '#8b6f3d', pattern: 3, spineFactor: 0.95, intro: '再别康桥、雪花的快乐、猛虎的斑纹。徐志摩生前自编的最后一部诗集，四十首短章，轻灵里藏着时代的困兽。' },

  // 朱生豪译莎剧
  { slug: 'hamlet', title: '哈姆雷特', originalTitle: 'Hamlet', author: '威廉·莎士比亚', translator: '朱生豪 译', yearLabel: '约 1601', category: 'zh-trans', color: '#2f3e4e', pattern: 4, spineFactor: 1.12, intro: '生存还是毁灭？丹麦王子在幽灵与权谋之间徘徊。朱生豪先生的译本以诗入诗，华语世界半个世纪不曾褪色的经典。' },
  { slug: 'romeo-juliet', title: '罗密欧与朱丽叶', originalTitle: 'Romeo and Juliet', author: '威廉·莎士比亚', translator: '朱生豪 译', yearLabel: '约 1595', category: 'zh-trans', color: '#9e4438', pattern: 5, spineFactor: 1.05, intro: '阳台下的月光、草药师的晚钟与家族世仇。最炽烈的爱，落在最短暂的夏日里。' },
  { slug: 'merchant-of-venice', title: '威尼斯商人', originalTitle: 'The Merchant of Venice', author: '威廉·莎士比亚', translator: '朱生豪 译', yearLabel: '约 1596', category: 'zh-trans', color: '#596548', pattern: 0, spineFactor: 1.08, intro: '一磅肉的契约，三匣藏铅的考验。喜剧的笑声里，莎翁把人情的冷暖与偏见的刀刃写得淋漓尽致。' },

  // 古典书香
  { slug: 'tangshi-sanbaishou', title: '唐诗三百首', author: '蘅塘退士 编', yearLabel: '1763', category: 'zh-poetry', color: '#9a3b2c', pattern: 1, spineFactor: 1.0, intro: '三百二十首五言七言、古体近体，李白、杜甫、王维、李商隐。中国人千年来的共同诗心，最适合一页五首地慢慢翻。' },
  { slug: 'songci-sanbaishou', title: '宋词三百首', author: '上彊村民 编', yearLabel: '1924', category: 'zh-poetry', color: '#3e5c58', pattern: 2, spineFactor: 0.96, subtitle: '辑录二百八十阕', intro: '大江东去与小楼昨夜，豪放与婉约在二百八十阕里交辉围炉读词，最适合冬日长夜。' },
  { slug: 'hongloumeng', title: '红楼梦', author: '曹雪芹', yearLabel: '1791', category: 'zh-classic', color: '#8c2f28', pattern: 3, spineFactor: 1.35, intro: '满纸荒唐言，一把辛酸泪。一百二十回全本，从甄士隐梦幻识通灵，到白茫茫大地真干净。一部可以读一辈子的书。' },

  // 英文原著
  { slug: 'christmas-carol', title: 'A Christmas Carol', subtitle: '圣诞颂歌', author: 'Charles Dickens', lang: 'en', yearLabel: '1841', category: 'en-classic', color: '#8f2d24', pattern: 4, spineFactor: 1.1, intro: '三幽灵之夜的炉火与圣诞布丁。狄更斯用一本小书教会了世界什么是 Christmas Spirit，也最配围炉夜读。' },
  { slug: 'pride-and-prejudice', title: 'Pride and Prejudice', subtitle: '傲慢与偏见', author: 'Jane Austen', lang: 'en', yearLabel: '1813', category: 'en-classic', color: '#5a6b53', pattern: 5, spineFactor: 1.1, intro: '六十一节乡村舞会、书房与误会。奥斯汀在小小的社交半径里，写出了最锋利的婚姻与人性观察。' },
  { slug: 'jane-eyre', title: 'Jane Eyre', subtitle: '简·爱', author: 'Charlotte Brontë', lang: 'en', yearLabel: '1847', category: 'en-classic', color: '#394959', pattern: 0, spineFactor: 1.15, intro: '我贫穷、卑微、不美，但当我们的灵魂穿过坟墓来到上帝面前，我们都是平等的。桑菲尔德庄园的炉火与疯女人的笑声。' },
  { slug: 'wuthering-heights', title: 'Wuthering Heights', subtitle: '呼啸山庄', author: 'Emily Brontë', lang: 'en', yearLabel: '1847', category: 'en-classic', color: '#4c4640', pattern: 1, spineFactor: 1.08, intro: '荒原上的狂风、石楠与不肯安息的执念。英国小说中最暴烈也最纯粹的一部爱恨之书。' },
  { slug: 'alice-in-wonderland', title: 'Alice’s Adventures in Wonderland', subtitle: '爱丽丝漫游奇境', author: 'Lewis Carroll', lang: 'en', yearLabel: '1865', category: 'en-classic', color: '#496b7a', pattern: 2, spineFactor: 1.02, intro: '跳下兔子洞之后，逻辑开始倒立，柴郡猫在树上微笑。一本连大人也永远读不腻的奇书。' },
  { slug: 'dorian-gray', title: 'The Picture of Dorian Gray', subtitle: '道林·格雷的画像', author: 'Oscar Wilde', lang: 'en', yearLabel: '1890', category: 'en-classic', color: '#4c3b52', pattern: 3, spineFactor: 1.08, intro: '画像替人老去，青春永不凋谢。王尔德最华丽也最阴郁的长篇，关于美、享乐与良知的交易。' },
  { slug: 'happy-prince', title: 'The Happy Prince, and Other Tales', subtitle: '快乐王子及其他童话', author: 'Oscar Wilde', lang: 'en', yearLabel: '1888', category: 'en-classic', color: '#b08435', pattern: 4, spineFactor: 0.92, intro: '金箔与燕子、自私的巨人与夜莺的玫瑰。五个写给成人看的童话，每一篇都美得让人心里发疼。' },
  { slug: 'the-great-gatsby', title: 'The Great Gatsby', subtitle: '了不起的盖茨比', author: 'F. Scott Fitzgerald', lang: 'en', yearLabel: '1925', category: 'en-classic', color: '#2c4a5e', pattern: 5, spineFactor: 0.96, intro: '长岛西卵的绿灯、爵士时代的奢华派对。爵士乐散尽之后，所有人都是那条逆流的小船。' },
  { slug: 'anne-of-green-gables', title: 'Anne of Green Gables', subtitle: '绿山墙的安妮', author: 'L. M. Montgomery', lang: 'en', yearLabel: '1908', category: 'en-classic', color: '#7a4f3a', pattern: 0, spineFactor: 1.06, intro: '红发、雀斑与绿山墙农舍的白苹果树。最治愈的成长故事：一个想象力的女孩，把平凡的日子过成了诗。' },
]

function buildLuxunStoryChapters(dir, names) {
  return names.map(entry => {
    const [file, label, sub] = Array.isArray(entry) ? entry : [entry, entry, undefined]
    return { title: label, sub: '', ...readLuxunProse(SOURCES, `${dir}/${file}.md`, label === '阿Q正传' ? '阿Q正传' : file) }
  })
}

function buildYeCao() {
  const pieces = [
    ['《野草》题辞.md', '题辞'],
    ['《野草》英文译本序.md', '《野草》英文译本序'],
    ['秋夜.md', '秋夜'], ['影的告别.md', '影的告别'], ['求乞者.md', '求乞者'], ['我的失恋.md', '我的失恋'],
    ['复仇.md', '复仇'], ['复仇〔其二〕.md', '复仇（其二）'], ['希望.md', '希望'], ['雪.md', '雪'],
    ['风筝.md', '风筝'], ['好的故事.md', '好的故事'], ['过客.md', '过客'], ['死火.md', '死火'],
    ['狗的驳诘.md', '狗的驳诘'], ['失掉的好地狱.md', '失掉的好地狱'], ['墓碣文.md', '墓碣文'],
    ['颓败线的颤动.md', '颓败线的颤动'], ['立论.md', '立论'], ['死后.md', '死后'], ['这样的战士.md', '这样的战士'],
    ['聪明人和傻子和奴才.md', '聪明人和傻子和奴才'], ['腊叶.md', '腊叶'], ['淡淡的血痕中.md', '淡淡的血痕中'], ['一觉.md', '一觉'],
  ]
  const readPiece = ([file, label]) => {
    const r = label === '过客' ? readLuxunDrama(SOURCES, `野草/${file}`) : readLuxunProse(SOURCES, `野草/${file}`, file.replace('.md', ''))
    return { label, blocks: r.blocks }
  }
  const all = pieces.map(readPiece)
  const chapters = [{
    title: "题辞",
    sub: "",
    blocks: [
      ...all[0].blocks,
      { t: "h", x: "《野草》英文译本序" },
      ...all[1].blocks,
    ],
  }]
  const poemPool = all.slice(2)
  const cuts = [[0, 5], [5, 10], [10, 15], [15, 19], [19, poemPool.length]]
  const nums = ["一", "二", "三", "四", "五"]
  cuts.forEach(([a, b], k) => {
    const slice = poemPool.slice(a, b)
    chapters.push({
      title: "辑" + nums[k] + " · " + slice[0].label,
      sub: slice.map(x => x.label).join(" · "),
      tocChildren: slice.map(x => x.label),
      blocks: slice.flatMap(x => [{ t: "h", x: x.label }, ...x.blocks]),
    })
  })
  return chapters
}

function buildMengChapters() {
  return parseMengHuji(SOURCES).map(c => {
    const blocks = [...c.blocks]
    if (c.poemList) {
      // insert h headers between poems using blocks groups
      const grouped = []
      return { ...c, sub: c.poemList.length + " 首 · " + c.poemList.slice(0, 3).join(" · ") + " 等", tocChildren: c.poemList, blocks }
    }
    return { ...c, blocks: c.blocks.map(b => b.t === 'p' ? b : b) }
  })
}

const chaptersMap = {}
chaptersMap.nahan = buildLuxunStoryChapters('呐喊', [
  ['《呐喊》自序', '自序'], '狂人日记', '孔乙己', '药', '明天', '一件小事', '头发的故事', '风波', '故乡',
  ['阿Ｑ正传', '阿Q正传'], '端午节', '白光', '兔和猫', '鸭的喜剧', '社戏',
]).map(c => ({ ...c, title: c.title === '《呐喊》自序' ? '自序' : c.title }))
chaptersMap.panghuang = buildLuxunStoryChapters('彷徨', ['祝福', '在酒楼上', '幸福的家庭', '肥皂', '长明灯', '示众', '高老夫子', '孤独者', '弟兄', '离婚', '伤逝'])
chaptersMap.zhaohuaxishi = buildLuxunStoryChapters('朝花夕拾', [
  ['《朝花夕拾》小引', '小引'], '狗·猫·鼠', ['阿长与山海经', '阿长与《山海经》'], '二十四孝图', '五猖会', '无常',
  '从百草园到三味书屋', '父亲的病', '琐记', '藤野先生', '范爱农', '后记',
])
chaptersMap.yecao = buildYeCao()
chaptersMap.gushixinxian = buildLuxunStoryChapters('故事新编', ['序言', '补天', '奔月', '理水', '采薇', '铸剑', '出关', '非攻'])
// add drama 起死
chaptersMap.gushixinxian.push({ title: '起死', sub: '', ...readLuxunDrama(SOURCES, '故事新编/起死.md') })

chaptersMap.luotuoxiangzi = parseCamel(SOURCES)
chaptersMap.ouyouzaji = parseOuYou(SOURCES)
chaptersMap.chenlun = parseChenLun(SOURCES)
chaptersMap.menghuji = buildMengChapters()

chaptersMap.hamlet = parseShakeSameLine(SOURCES, 'br-hamlet.txt', true)
chaptersMap['romeo-juliet'] = parseRomeo(SOURCES)
chaptersMap['merchant-of-venice'] = parseShakeSameLine(SOURCES, 'br-venice.txt', false)

chaptersMap['tangshi-sanbaishou'] = parseTang300(SOURCES)
chaptersMap['songci-sanbaishou'] = parseSong300(SOURCES)
chaptersMap.hongloumeng = parseHongLouMeng(SOURCES)

const enSpecs = [
  { slug: 'christmas-carol', file: 'pg-46.txt', kind: 'stave', expected: 5 },
  { slug: 'pride-and-prejudice', file: 'pg-1342.txt', kind: 'chapter', expected: 61 },
  { slug: 'jane-eyre', file: 'pg-1260.txt', kind: 'chapter', expected: 38 },
  { slug: 'wuthering-heights', file: 'pg-768.txt', kind: 'chapter', expected: 34 },
  { slug: 'alice-in-wonderland', file: 'pg-11.txt', kind: 'chapter', expected: 12 },
  { slug: 'dorian-gray', file: 'pg-174.txt', kind: 'chapter', expected: 20 },
  { slug: 'happy-prince', file: 'pg-902.txt', kind: 'happy' },
  { slug: 'the-great-gatsby', file: 'pg-64317.txt', kind: 'bareRoman', expected: 9 },
  { slug: 'anne-of-green-gables', file: 'pg-45.txt', kind: 'chapter', expected: 38 },
]
for (const sp of enSpecs) chaptersMap[sp.slug] = parseEnglishBook(SOURCES, sp)

Object.assign(chaptersMap, buildExtraChapters(SOURCES))
BOOKS_META.push(...EXTRA_BOOKS_META)

const EXPECTED_COUNTS = {
  nahan: 15, panghuang: 11, zhaohuaxishi: 12, yecao: 6, gushixinxian: 9,
  luotuoxiangzi: 25, ouyouzaji: 10, chenlun: 8, menghuji: 5,
  hamlet: 5, 'romeo-juliet': 5, 'merchant-of-venice': 5,
  'tangshi-sanbaishou': 6, 'songci-sanbaishou': 6, hongloumeng: 120,
  'christmas-carol': 5, 'pride-and-prejudice': 61, 'jane-eyre': 38, 'wuthering-heights': 34,
  'alice-in-wonderland': 12, 'dorian-gray': 20, 'happy-prince': 5, 'the-great-gatsby': 9, 'anne-of-green-gables': 38,
}
const MIN_CHARS = {
  nahan: 60000, panghuang: 62000, zhaohuaxishi: 36000, yecao: 17000, gushixinxian: 48000,
  luotuoxiangzi: 120000, ouyouzaji: 33000, chenlun: 18000, menghuji: 11000,
  hamlet: 52000, "romeo-juliet": 42000, "merchant-of-venice": 37000,
  "tangshi-sanbaishou": 20000, "songci-sanbaishou": 26000, hongloumeng: 800000,
  "christmas-carol": 25000, "pride-and-prejudice": 110000, "jane-eyre": 170000, "wuthering-heights": 105000,
  "alice-in-wonderland": 24000, "dorian-gray": 70000, "happy-prince": 14000, "the-great-gatsby": 44000, "anne-of-green-gables": 95000,
}

Object.assign(EXPECTED_COUNTS, EXTRA_EXPECTED_COUNTS)
Object.assign(MIN_CHARS, EXTRA_MIN_CHARS)

const SOURCE_NOTES = {
  nahan: { note: '鲁迅 1923 年小说集（1923 年初版 15 篇），正文据 Project Gutenberg #27166 与公共底本校订；鲁迅 1936 年逝世，已过著作权保护期。', url: 'https://www.gutenberg.org/ebooks/27166' },
  panghuang: { note: '鲁迅 1926 年小说集，11 篇全本。鲁迅 1936 年逝世，已进入公有领域。', url: 'https://github.com/Ac-heron/luxun' },
  zhaohuaxishi: { note: '鲁迅散文集，1928 年初版 10 篇加小引、后记共 12 篇。鲁迅 1936 年逝世，已进入公有领域。', url: 'https://github.com/Ac-heron/luxun' },
  yecao: { note: '鲁迅散文诗集，1927 年北新书局初版。题辞、英文译本序与 23 篇散文诗全收。鲁迅 1936 年逝世，已进入公有领域。', url: 'https://github.com/Ac-heron/luxun' },
  gushixinxian: { note: '鲁迅 1936 年历史小说集，8 篇加序言全收。鲁迅 1936 年逝世，已进入公有领域。', url: 'https://github.com/Ac-heron/luxun' },
  luotuoxiangzi: { note: '老舍 1936–1937 年连载长篇小说。老舍 1966 年逝世，按中国著作权法逝世后 50 年（2016 年底届满），文本已进入公有领域；所据为其 1936 年小说正文及作者自序。', url: 'https://www.gutenberg.org/' },
  ouyouzaji: { note: '朱自清 1934 年游记集，10 篇全本。朱自清 1948 年逝世，已进入公有领域。文本据 Project Gutenberg #24110 繁简转换并校订。', url: 'https://www.gutenberg.org/ebooks/24110' },
  chenlun: { note: '郁达夫 1921 年小说集同名首篇，郁达夫 1945 年逝世，已进入公有领域。文本据 Project Gutenberg #27636 校订。', url: 'https://www.gutenberg.org/ebooks/27636' },
  menghuji: { note: '徐志摩 1931 年诗集，序文与 41 首诗全收。徐志摩 1931 年逝世，已进入公有领域。', url: 'https://github.com/shjwudp/shu' },
  hamlet: { note: '莎士比亚原著（约 1601）；朱生豪译本（朱生豪 1944 年逝世，已过逝世后 50 年保护期，译者身份公版）。', url: null },
  'romeo-juliet': { note: '莎士比亚原著（约 1595）；朱生豪译本（译者 1944 年逝世，公版）。', url: null },
  'merchant-of-venice': { note: '莎士比亚原著（约 1596）；朱生豪译本（译者 1944 年逝世，公版）。', url: null },
  'tangshi-sanbaishou': { note: '蘅塘退士 1763 年编选；正文据 Project Gutenberg #52323（公版古籍文本）校订并转为简体。', url: 'https://www.gutenberg.org/ebooks/52323' },
  'songci-sanbaishou': { note: '据上彊村民《宋词三百首》通行选本体系辑录 280 阕（词作均为宋代公版作品，文本据 chinese-poetry 开源词集整理）。', url: null },
  hongloumeng: { note: '曹雪芹原著一百二十回程甲本系统通行本，公有领域古籍文本（chinese-poetry 公版库底本）。底本 39 处缺字符号“?”统一规范为“□”如实存缺；底本 11 处将“丫（鬟）/幺（骰牌幺、小幺儿）”误植为注音符号“ㄚ/ㄠ”的字形错讹已据上下文正字校改，其余字句照底本。', url: 'https://github.com/shjwudp/shu' },
  'christmas-carol': { note: 'Charles Dickens, 1841. Public domain text from Project Gutenberg ebook #46.', url: 'https://www.gutenberg.org/ebooks/46' },
  'pride-and-prejudice': { note: 'Jane Austen, 1813. Public domain text from Project Gutenberg ebook #1342.', url: 'https://www.gutenberg.org/ebooks/1342' },
  'jane-eyre': { note: 'Charlotte Brontë, 1847. Public domain text from Project Gutenberg ebook #1260.', url: 'https://www.gutenberg.org/ebooks/1260' },
  'wuthering-heights': { note: 'Emily Brontë, 1847. Public domain text from Project Gutenberg ebook #768.', url: 'https://www.gutenberg.org/ebooks/768' },
  'alice-in-wonderland': { note: 'Lewis Carroll, 1865. Public domain text from Project Gutenberg ebook #11.', url: 'https://www.gutenberg.org/ebooks/11' },
  'dorian-gray': { note: 'Oscar Wilde, 1890. Public domain text from Project Gutenberg ebook #174.', url: 'https://www.gutenberg.org/ebooks/174' },
  'happy-prince': { note: 'Oscar Wilde, 1888. Public domain text from Project Gutenberg ebook #902 (The Happy Prince, and Other Tales).', url: 'https://www.gutenberg.org/ebooks/902' },
  'the-great-gatsby': { note: 'F. Scott Fitzgerald, 1925. Published 1925, entered US public domain on 1 Jan 2021. Text from Project Gutenberg ebook #64317.', url: 'https://www.gutenberg.org/ebooks/64317' },
  'anne-of-green-gables': { note: 'L. M. Montgomery, 1908. Published 1908, public domain worldwide (author died 1942). Text from Project Gutenberg ebook #45.', url: 'https://www.gutenberg.org/ebooks/45' },
}

Object.assign(SOURCE_NOTES, EXTRA_SOURCE_NOTES)

for (const k of Object.keys(chaptersMap)) {
  if (!BOOKS_META.some(m => m.slug === k)) console.warn(`[warn] chaptersMap has ${k} not listed in BOOKS_META (not written)`)
}

// Validate & write
fs.rmSync(OUT_DIR, { recursive: true, force: true })
fs.mkdirSync(OUT_DIR, { recursive: true })

const catalogBooks = []
const errors = []
const shaNotes = []

const seenSlugs = new Set()
for (const meta of BOOKS_META) {
  if (seenSlugs.has(meta.slug)) { errors.push(`duplicate slug in BOOKS_META: ${meta.slug}`); continue }
  seenSlugs.add(meta.slug)
  const chapters = chaptersMap[meta.slug]
  if (!chapters) { errors.push(`${meta.slug}: missing chapters`); continue }
  if (!SOURCE_NOTES[meta.slug]) { errors.push(`${meta.slug}: missing SOURCE_NOTES`); continue }
  if (chapters.length !== EXPECTED_COUNTS[meta.slug]) errors.push(`${meta.slug}: chapter count ${chapters.length} != ${EXPECTED_COUNTS[meta.slug]}`)

  const lang = meta.lang || 'zh'
  const dir = path.join(OUT_DIR, meta.slug)
  fs.mkdirSync(dir, { recursive: true })

  let wordCount = 0
  const manifestChapters = []
  const toc = []

  chapters.forEach((c, i) => {
    const blocks = [{ t: 'title', x: c.title, ...(c.sub ? { sub: c.sub } : {}) }, ...c.blocks]
    let textLen = 0
    const tocChildren = c.tocChildren || []
    blocks.slice(1).forEach(b => {
      const s = b.t === 'v' ? b.lines.join('') : b.x
      if (typeof s !== 'string') errors.push(`${meta.slug} ch${i}: non-string text ${b.t}`)
      if (lang === 'zh') {
        textLen += (s || '').replace(/\s/g, '').length
      } else {
        textLen += ((s || '').match(/[A-Za-z’']+/g) || []).length
      }
      if (/[ぁ-ん]/.test(s)) errors.push(`${meta.slug} ch${i}: kana found`)
      if (/[\uE000-\uF8FF]/.test(s)) errors.push(`${meta.slug} ch${i}: PUA found`)
      if (/〔[0-9０-９]+〕|作者原注|（原刊|xiaoshuo/i.test(toAscii(s))) errors.push(`${meta.slug} ch${i}: residue ${(s.match(/.{0,8}(?:〔\d+〕|作者原注|xiaoshuo).{0,8}/i) || [''])[0]}`)
      if (lang === 'zh') {
        if (/[\u3100-\u312f]/.test(s)) errors.push(`${meta.slug} ch${i}: bopomofo residue ${(s.match(/.{0,10}[\u3100-\u312f].{0,10}/) || [''])[0]}`)
        if (/译注[：:]|【语译】|【注释】|【译文】/.test(s)) errors.push(`${meta.slug} ch${i}: modern translation/notes label ${(s.match(/.{0,10}(?:译注[：:]|【语译】|【注释】|【译文】).{0,10}/) || [''])[0]}`)
      }
    })
    wordCount += textLen
    const file = `ch-${i}.json`
    fs.writeFileSync(path.join(dir, file), JSON.stringify({ i, title: c.title, sub: c.sub || '', blocks }))

    const children = []
    if (c.tocChildren) {
      // map child title to block index in this chapter's blocks array
      blocks.slice(1).forEach((b, bi) => {
        const key = b.t === 'v' ? b.title : (b.t === 'h' ? b.x : null)
        if (key && tocChildren.some(tc => tc.startsWith(key) || key === tc)) {
          children.push({ label: key, ch: i, b: bi + 1 })
        }
      })
    } else if (meta.category === 'zh-trans') {
      blocks.slice(1).forEach((b, bi) => {
        if (b.t === 'h' && /^第.+场/.test(b.x)) children.push({ label: b.x.split(' ')[0], ch: i, b: bi + 1 })
      })
    }
    manifestChapters.push({ i, title: c.title, sub: c.sub || '', file, blocksCount: blocks.length, chars: lang === 'zh' ? textLen : sLen(blocks) })
    toc.push({ label: c.title, ...(c.sub ? { sub: c.sub } : {}), ch: i, b: 0, ...(children.length ? { children } : {}) })
  })

  if (wordCount < MIN_CHARS[meta.slug]) errors.push(`${meta.slug}: wordCount ${wordCount} < min ${MIN_CHARS[meta.slug]}`)

  const readMinutes = Math.max(1, Math.round(wordCount / (lang === 'zh' ? 350 : 200)))
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({
    slug: meta.slug, title: meta.title, author: meta.author, lang,
    chapters: manifestChapters,
  }))
  catalogBooks.push({
    slug: meta.slug, title: meta.title,
    ...(meta.originalTitle ? { originalTitle: meta.originalTitle } : {}),
    subtitle: meta.subtitle || (lang === 'en' ? meta.author : ''),
    author: meta.author, ...(meta.translator ? { translator: meta.translator } : {}),
    lang, category: meta.category, yearLabel: meta.yearLabel,
    intro: meta.intro, color: meta.color, pattern: meta.pattern, spineFactor: meta.spineFactor,
    wordCount, chapterCount: chapters.length, readMinutes,
    sourceNote: SOURCE_NOTES[meta.slug].note, ...(SOURCE_NOTES[meta.slug].url ? { sourceUrl: SOURCE_NOTES[meta.slug].url } : {}),
    toc,
  })
  console.log(`${meta.slug.padEnd(22)} ch=${String(chapters.length).padStart(3)} count=${wordCount} min=${readMinutes} first=${chapters[0].title} last=${chapters[chapters.length - 1].title}`)
}

function sLen(blocks) {
  return blocks.reduce((a, b) => a + (b.t === 'v' ? b.lines.join('').length : (b.x || '').length), 0)
}
function toAscii(s) {
  return String(s).replace(/[Ａ-Ｚａ-ｚ０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
}


fs.writeFileSync(path.join(OUT_DIR, 'catalog.json'), JSON.stringify({ version: 1, books: catalogBooks }))

// provenance doc
const docLines = [
  '# 围炉（/reading/）书目与文本来源说明',
  '',
  `本文件记录「围炉」共 ${catalogBooks.length} 部公版名著的来源、版权依据与本地数据生成方式。`,
  '',
  '- 生成脚本：`node scripts/reading/build-books.mjs`（仅本地离线整理用，CI 构建直接读取已提交到 `public/reading-data/` 的静态 JSON，不发起任何网络取书请求）。',
  '- 原始文本不入库，统一放在本地 `sources/raw/`（可用环境变量 `READING_SOURCES` 覆盖）。',
  '- 生成时强制断言：章节数、字数下限、无日文假名残留、无私用区字符（PUA）、无注释编号 `〔n〕` 残留、无「作者原注」「（原刊」及网站水印残留；中文书另强制断言无注音符号 `ㄅ-ㄹ` 与「译注：/【语译】/【注释】/【译文】」标签残留。',
  '- 繁简统一：繁体底本经 OpenCC `t2s` 转换。底本电子文本缺字以 `?` 或 `囗` 表示者，统一规范为 `□` 如实存缺，不臆造补字。',
  '- 删注原则：现代整理者的注释、语译、前言、赏析、篇末注码（含 1981 年《鲁迅全集》编者注、现代《庄子》语译与注释、现代英文译序等）一律剥离，只保留作者/译者本人的正文与自序。古代已入公版的原文评点仅在底本清晰时保留并在表内注明。',
  '- 朱生豪译本（译者 1944 年逝世）与鲁迅（1936 年逝世）、柔石（1931 年逝世）、许地山（1941 年逝世）、老舍（1966 年逝世）等已过著作权保护期的作者作品属公有领域；英文底本均取自 Project Gutenberg 公版电子书，并剔除其版权头尾与插图说明。',
  '',
  '## 全部书目与公版权属',
  '',
  '| 书架 | 书名 | 作者 / 译者 | 年份 | 底本与删注说明 | 来源 |',
  '|---|---|---|---|---|---|',
]
for (const b of catalogBooks) {
  docLines.push(`| ${b.category} | ${b.title} | ${b.author}${b.translator ? ' / ' + b.translator : ''} | ${b.yearLabel} | ${b.sourceNote.replace(/\|/g, '/')} | ${b.sourceUrl || '本地公版底本'} |`)
}
docLines.push('', '## 明确拒用的文本', '',
  '- 傅雷译《欧也妮·葛朗台》及其他当代仍在保护期内的外文译本（傅雷 1966 年逝世）→ 不采用；外文经典只收公版原文或已过保护期的译本。',
  '- 萧红《呼兰河传》某电子底本混入骆宾基 1946 年序文（骆宾基 1994 年逝世，未过保护期）→ 不采用。',
  '- 1981 年版《鲁迅全集》编者注与原刊说明（注释整理者享有汇编/注释版权）→ 全部剥离，只留鲁迅原文与鲁迅本人写的小引/序言。',
  '- 现代《庄子》陈鼓应、严灵峰等今注今译（style3 / style7 等带 class 段落）、《诗经》现代译注与篇前说明、王尔德剧本以外的现代编者导言（如《沉思录》现代英译导言）→ 一律剔除。',
  '- 莎剧网络版中混入的非朱生豪译本（如《哈姆雷特――王子复仇记》他译本）、对白中内嵌英文校注或拉丁文校注无法剥离干净的剧目，以及幕场不全、首尾残缺、正文夹带电子书广告且无法清理的底本 → 整部不收录。',
  '- 骆宾基序、《傅雷家书》、当代书评摘要、网站广告行与 Gutenberg 版权页眉页脚 → 全部拒绝入库。', '')
fs.writeFileSync(path.join(SITE_ROOT, 'docs/development/reading-sources.md'), docLines.join('\n'))

if (errors.length) {
  console.error('\nVALIDATION ERRORS (' + errors.length + '):')
  for (const e of errors.slice(0, 200)) console.error('  ' + e)
  process.exit(1)
}
console.log(`\nOK: ${catalogBooks.length} books written to ${OUT_DIR}`)
