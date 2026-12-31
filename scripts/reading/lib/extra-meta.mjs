// 新增书目的展示元数据、目录字数下限与来源版权说明（由 build-books.mjs 合并）

export const EXTRA_BOOKS_META = [
  // 诸子与经史典籍（汉典底本）
  { slug: 'lunyu', title: '论语', author: '孔子弟子及再传弟子 辑录', yearLabel: '春秋末期', category: 'zh-think', color: '#8c3b2b', pattern: 0, spineFactor: 0.92, intro: '半部论语治天下，其实翻开不过是师徒之间一问一答的家常话。二十篇里，有颜回的箪食瓢饮，也有孔子闻韶不知肉味的欢喜。' },
  { slug: 'mengzi', title: '孟子', author: '孟轲', yearLabel: '战国', category: 'zh-think', color: '#43594f', pattern: 1, spineFactor: 1.0, intro: '生于忧患，死于安乐；五十步笑百步，缘木求鱼。孟子说话好辩而气盛，滔滔雄辩里始终站着一个要安顿百姓的人。' },
  { slug: 'xunzi', title: '荀子', author: '荀况', yearLabel: '战国', category: 'zh-think', color: '#46525e', pattern: 2, spineFactor: 1.05, intro: '青，取之于蓝，而青于蓝。《劝学》一篇便值得反复读，三十二篇里讲礼法、讲积渐，也讲一个普通人怎样凭学习走到很远。' },
  { slug: 'mozi', title: '墨子', author: '墨翟及弟子', yearLabel: '战国', category: 'zh-think', color: '#3c3a37', pattern: 3, spineFactor: 1.05, intro: '兼相爱，交相利；非攻，节用。这位摩顶放踵的思想家带着弟子奔走止战，也把光学、力学和逻辑写进了最早的学问里。' },
  { slug: 'sunzi', title: '孙子兵法', originalTitle: '孙子', author: '孙武', yearLabel: '春秋末期', category: 'zh-think', color: '#5b4432', pattern: 4, spineFactor: 0.82, intro: '知己知彼，百战不殆；不战而屈人之兵。短短十三篇说的却是庙算、形势与分寸，两千多年后仍被人当作兵法与处事之书读。' },
  { slug: 'liji', title: '礼记', author: '戴圣 编', yearLabel: '西汉', category: 'zh-think', color: '#7b6545', pattern: 5, spineFactor: 1.12, intro: '四十九篇里，有《曲礼》的洒扫应对，也有《大学》《中庸》与《礼运》大同。古人怎样饮食、起居、入学、丧祭，都落在这些细密的规矩中。' },
  { slug: 'zhuangzi', title: '庄子', author: '庄周', yearLabel: '战国', category: 'zh-think', color: '#364e59', pattern: 0, spineFactor: 1.08, intro: '北冥有鱼，其名为鲲；子非鱼，安知鱼之乐。内篇七篇汪洋恣肆，外杂篇诸家手笔参差，这里只收经文本身，不夹后人的语译。' },
  { slug: 'shangshu', title: '尚书', author: '上古至周代史官 汇编', yearLabel: '先秦', category: 'zh-think', color: '#6d5137', pattern: 1, spineFactor: 0.96, intro: '中国最早的一部政书与诰誓汇编：尧舜禅让、大禹治水、盘庚迁都、牧野誓师。文字佶屈聱牙，却留着三千年前的呼吸。' },
  { slug: 'zuozhuan', title: '左传', author: '相传左丘明 撰', yearLabel: '春秋', category: 'zh-think', color: '#55432e', pattern: 2, spineFactor: 1.2, intro: '编年起于鲁隐公元年，讫于哀公二十七年，按十二公分十二章。曹刿论战、城濮之战、烛之武退秦师，春秋二百余年的刀光与辞令都在这里。' },

  // 诗文小品
  { slug: 'shijing', title: '诗经', author: '周代无名氏 歌咏', yearLabel: '周代', category: 'zh-poetry', color: '#5d7046', pattern: 3, spineFactor: 1.02, intro: '关关雎鸠，在河之洲；蒹葭苍苍，白露为霜。三百零三篇风雅颂，从田埂、婚宴、戍边一直唱到庙堂祭祀，两千年后读来还是活的。' },
  { slug: 'chuci', title: '楚辞', author: '屈原、宋玉等', yearLabel: '战国', category: 'zh-poetry', color: '#3f5d4c', pattern: 4, spineFactor: 0.98, intro: '路漫漫其修远兮，吾将上下而求索。离骚、九歌、天问、九章俱在其中，香草美人、巫觋祭祀与楚地山川，蒸腾着南方特有的浪漫。' },
  { slug: 'youmengying', title: '幽梦影', author: '张潮', yearLabel: '1696', category: 'zh-poetry', color: '#84543b', pattern: 0, spineFactor: 0.9, intro: '花之宜于目而复宜于鼻者，梅也、菊也、兰也、水仙也。二百一十九则清言小品，附曹秋岳、张竹坡等清人的随声唱和，最宜炉边随手翻几条。' },

  // 古典小说
  { slug: 'liaozhai', title: '聊斋志异', author: '蒲松龄', yearLabel: '约 1740', category: 'zh-classic', color: '#3d3b52', pattern: 5, spineFactor: 1.3, intro: '写鬼写妖高人一等，刺贪刺虐入骨三分。聂小倩、婴宁、画皮、促织……四百九十八篇狐鬼花妖的故事，照见的全是人间冷暖。' },

  // 现代中文（杂文与散文小说）
  { slug: 'refeng', title: '热风', author: '鲁迅', yearLabel: '1925', category: 'zh-modern', color: '#b54a33', pattern: 2, spineFactor: 0.88, intro: '一九一八到一九二四年的随感录与杂感。鲁迅说自己这本小集子只是微微的热风，可那些对旧礼教与麻木灵魂的发问，到今天仍觉滚烫。' },
  { slug: 'fen', title: '坟', author: '鲁迅', yearLabel: '1927', category: 'zh-modern', color: '#4a453e', pattern: 3, spineFactor: 0.96, intro: '娜拉走后怎样、我之节烈观、论“费厄泼赖”应该缓行。鲁迅早年杂文的深厚功力都在这一座“坟”里：犀利、周密，又带着不肯妥协的悲凉。' },
  { slug: 'huagaiji', title: '华盖集', author: '鲁迅', yearLabel: '1926', category: 'zh-modern', color: '#57616b', pattern: 4, spineFactor: 0.9, intro: '运交华盖欲何求。写于女师大与三一八前后的三十三篇短章，与正人君子们短兵相接，处处见出鲁迅杂文锋利的骨力。' },
  { slug: 'huagaiji-xubian', title: '华盖集续编', author: '鲁迅', yearLabel: '1927', category: 'zh-modern', color: '#6b5344', pattern: 5, spineFactor: 0.92, intro: '记念刘和珍君、狗·猫·鼠的余绪与无花的蔷薇。风雨如晦的年头里，鲁迅把愤怒与哀伤都压进了短促的句子。' },
  { slug: 'eryiji', title: '而已集', author: '鲁迅', yearLabel: '1928', category: 'zh-modern', color: '#6e3d35', pattern: 0, spineFactor: 0.88, intro: '革命文学论争正酣时的二十九篇杂感。“而已”二字是自谦也是反讽，笔锋掠过时代的热闹与寒冽。' },
  { slug: 'sanxianji', title: '三闲集', author: '鲁迅', yearLabel: '1932', category: 'zh-modern', color: '#3f5c57', pattern: 1, spineFactor: 0.9, intro: '别人说他的作品“有闲”，他便名之曰“三闲”。看鲁迅怎样从容应战，又怎样在吵嚷里冷静分辨真伪。' },
  { slug: 'erxinji', title: '二心集', author: '鲁迅', yearLabel: '1932', category: 'zh-modern', color: '#8a5b34', pattern: 2, spineFactor: 0.92, intro: '中年以后思想最为峻急深广的一部杂文集。非左非右之讥、御用文人与新月派论争，都在字里行间见出骨头。' },
  { slug: 'eryue', title: '二月', author: '柔石', yearLabel: '1929', category: 'zh-modern', color: '#4b6a72', pattern: 3, spineFactor: 0.96, intro: '青年萧涧秋从南方到上海，又转入芙蓉镇的一二月间。柔石笔下的人道主义理想、迷茫与爱情纠葛，像春寒里化不开的雾。' },
  { slug: 'kongshanlingyu', title: '空山灵雨', author: '许地山', yearLabel: '1925', category: 'zh-modern', color: '#586649', pattern: 4, spineFactor: 1.0, intro: '空山不见人，但闻人语响。蝉、蛇、落花生、债与信仰底哀伤——许地山用佛门般的空明与慈悲，写极短的散文诗与人生寓言。' },
]

export const EXTRA_EXPECTED_COUNTS = {
  lunyu: 20, mengzi: 14, xunzi: 32, mozi: 51, sunzi: 13, liji: 49, zhuangzi: 33,
  shangshu: 59, zuozhuan: 12, shijing: 30, liaozhai: 26, chuci: 12, youmengying: 6,
  refeng: 42, fen: 20, huagaiji: 33, 'huagaiji-xubian': 28, eryiji: 29, sanxianji: 33, erxinji: 36, eryue: 24, kongshanlingyu: 5,
}

export const EXTRA_MIN_CHARS = {
  lunyu: 13000, mengzi: 27000, xunzi: 54000, mozi: 56000, sunzi: 4400, liji: 73000, zhuangzi: 47000,
  shangshu: 20000, zuozhuan: 152000, shijing: 22000, liaozhai: 290000, chuci: 19000, youmengying: 15000,
  refeng: 21000, fen: 38000, huagaiji: 35000, 'huagaiji-xubian': 38000, eryiji: 32000, sanxianji: 35000, erxinji: 35000, eryue: 40000, kongshanlingyu: 32000,
}

export const EXTRA_SOURCE_NOTES = {
  lunyu: { note: '通行本《论语》二十篇全，纯经文。底本为汉典古籍《论语》HTML，仅取正文段落，无现代注释或语译混入。', url: null },
  mengzi: { note: '《孟子》七篇各分上下共十四篇全，纯经文。底本为汉典古籍《孟子》HTML，无现代注释或语译混入。', url: null },
  xunzi: { note: '《荀子》三十二篇全，纯经文。底本为汉典古籍《荀子》HTML，仅取经文段落。', url: null },
  mozi: { note: '《墨子》底本实存五十一篇（原七十一篇，阙二十篇底本不存，不补写）。底本为汉典古籍《墨子》HTML，仅取经文段落。', url: null },
  sunzi: { note: '《孙子》十三篇全，纯经文。底本为汉典古籍《孙子》HTML。', url: null },
  liji: { note: '《礼记》郑玄注本系统通行四十九篇全，纯经文。底本为汉典古籍《礼记》HTML。', url: null },
  zhuangzi: { note: '《庄子》三十三篇全（内篇七、外篇十五、杂篇十一）。底本为汉典古籍《庄子》HTML；只取经文段落，剥除段末注号，剔除古注及现代语译、注释段落。', url: null },
  shangshu: { note: '《尚书》五十八篇正文及《尚书序》（兼收百篇书序）共五十九章。底本为汉典古籍《尚书》HTML，剔除篇前小序与现代说明段，仅留经文。', url: null },
  zuozhuan: { note: '《左传》自隐公元年至哀公二十七年共二百五十五年传文全，按十二公分十二章。底本为汉典古籍《左传》HTML，剥除卦象内嵌图片等标签，不附现代译注。', url: null },
  shijing: { note: '《诗经》三十卷，底本实标 303 个正诗题（南陔、白华、华黍、由庚、崇丘、由仪六首笙诗底本标「今佚」未立正诗题，故篇数与通行 305 题口径相差此六首，如实存 303 题不补诗）。底本为汉典古籍《诗经》HTML，按边界状态提取：每题仅取诗题后连续无 class 的纯诗句段，遇毛诗小序、章句统计、语译、注释、注音或括号 span 段即截止该首正文，彻底剥离现代语译、注音与注释。', url: null },
  liaozhai: { note: '《聊斋志异》汉典底本自序一篇加正文 498 篇（前 24 辑各 20 篇、末辑 18 篇），按辑分为 25 章加自序共 26 章。公有领域古籍文本，转为简体，辑内同名篇目加序号区分。', url: null },
  chuci: { note: '《楚辞》六十五篇全（原十七大类合并为十二章：离骚、九歌、天问、九章等）。底本为 chinese-poetry 开源公版古籍库楚辞 JSON，转为简体，不附现代注释。', url: 'https://github.com/chinese-poetry/chinese-poetry' },

  refeng: { note: '鲁迅 1925 年杂文集《热风》全 42 篇（题记按写作时间置前，其余按发表日期排序）。鲁迅 1936 年逝世，已进入公有领域。底本清理了文后注区、注码与原刊括注，极个别底本缺字以圆括号标示。', url: 'https://github.com/Ac-heron/luxun' },
  fen: { note: '鲁迅杂文集《坟》非附录部分 20 篇全。鲁迅 1936 年逝世，已进入公有领域。底本剔除现代编者文后注与原刊说明，仅留鲁迅正文、题记及自署日期。', url: 'https://github.com/Ac-heron/luxun' },
  huagaiji: { note: '鲁迅《华盖集》33 篇全。鲁迅 1936 年逝世，已进入公有领域。剔除文后注与原刊注，仅留正文与题记。', url: 'https://github.com/Ac-heron/luxun' },
  'huagaiji-xubian': { note: '鲁迅《华盖集续编》28 篇全。鲁迅 1936 年逝世，已进入公有领域。剔除文后注与原刊注。', url: 'https://github.com/Ac-heron/luxun' },
  eryiji: { note: '鲁迅《而已集》底本 30 篇中收 29 篇：篇目《略谈香港》因底本粤语引文成段录入乱码不补、不凑字，如实剔除；其余 29 篇全。鲁迅 1936 年逝世，公版。', url: 'https://github.com/Ac-heron/luxun' },
  sanxianji: { note: '鲁迅《三闲集》底本 34 篇中收 33 篇：《〈小彼得〉译本序》因底本末段严重乱码剔除；其余 33 篇全。鲁迅 1936 年逝世，公版。', url: 'https://github.com/Ac-heron/luxun' },
  erxinji: { note: '鲁迅《二心集》底本 39 篇中收 36 篇：《〈艺术论〉译本序》《上海文艺之一瞥》《现代电影与有产阶级》三篇因底本严重乱码或夹入页眉注文剔除；其余 36 篇全。鲁迅 1936 年逝世，公版。', url: 'https://github.com/Ac-heron/luxun' },
  eryue: { note: '柔石中篇小说《二月》二十四章全。柔石 1931 年逝世，已过著作权保护期，作品属公有领域。', url: null },
  kongshanlingyu: { note: '许地山《空山灵雨》散文小品集。许地山 1941 年逝世，已过保护期。底本 57 块中，末尾《造成伟大民族的条件》《民国一世》《礼俗与民生》《国粹与国学》四篇系后期讲演与论文混入本集，已剔除；其余 53 篇按原序分五辑收录。', url: null },
  youmengying: { note: '张潮《幽梦影》219 则全，并保留底本所附曹秋岳、张竹坡、余淡心等清代文人评语（皆清代公版作品，个别底本刻字讹误照底本保留）。底本为 chinese-poetry 开源库 JSON，分为六辑。', url: 'https://github.com/chinese-poetry/chinese-poetry' },
}

// ---- 追加批次：Project Gutenberg 中文典籍与小说、汉典三言二拍等、朱生豪莎剧扩充、英文经典扩充 ----
EXTRA_BOOKS_META.push(...[
  {
    "slug": "liezi",
    "title": "列子",
    "author": "列御寇（传）",
    "yearLabel": "战国",
    "category": "zh-think",
    "color": "#495b47",
    "pattern": 1,
    "spineFactor": 0.92,
    "intro": "愚公移山、夸父逐日、纪昌学射、两小儿辩日——许多从小就听过的故事，最早的出处都在《列子》里。清通玄远，笑谈之间自有天地。"
  },
  {
    "slug": "mengxi-bitan",
    "title": "梦溪笔谈",
    "author": "沈括",
    "yearLabel": "1088",
    "category": "zh-think",
    "color": "#4f5d6b",
    "pattern": 2,
    "spineFactor": 1.05,
    "intro": "毕昇活字、地磁偏角、石油之名、唐宋音律与民俗异闻。沈括晚居润州梦溪园，把毕生所见所闻写成了这部博物笔记宝库（正集二十六卷）。"
  },
  {
    "slug": "guwen-guanzhi",
    "title": "古文观止",
    "author": "吴楚材、吴调侯 编",
    "yearLabel": "1695",
    "category": "zh-poetry",
    "color": "#7a4a36",
    "pattern": 0,
    "spineFactor": 1.1,
    "intro": "从先秦到明末，十二卷二百二十二篇，几乎就是一部浓缩的中国古典散文史。《陋室铭》《阿房宫赋》《赤壁赋》，篇篇传诵了三百年。"
  },
  {
    "slug": "caigentan",
    "title": "菜根谭",
    "author": "洪应明",
    "yearLabel": "约 1590",
    "category": "zh-poetry",
    "color": "#65704c",
    "pattern": 1,
    "spineFactor": 0.78,
    "intro": "宠辱不惊，闲看庭前花开花落；去留无意，漫随天外云卷云舒。二百二十七则清言，儒家的入世、道家的清逸与佛家的空明都在其中。"
  },
  {
    "slug": "weilu-yehua",
    "title": "围炉夜话",
    "author": "王永彬",
    "yearLabel": "1854",
    "category": "zh-poetry",
    "color": "#9a4a30",
    "pattern": 2,
    "spineFactor": 0.78,
    "intro": "寒夜围炉，温酒谈天。王永彬在炉边与晚辈讲为人处世的二百二十则心得——这本书的名字，正暗合我们这座书房的心意。"
  },
  {
    "slug": "taoan-mengyi",
    "title": "陶庵梦忆",
    "author": "张岱",
    "yearLabel": "约 1647",
    "category": "zh-poetry",
    "color": "#5c6d78",
    "pattern": 3,
    "spineFactor": 0.9,
    "intro": "国破之后，张岱把前尘旧梦一一拾起：湖心亭的雪、扬州的灯、茶与橘塔与旧戏班。底本实收 108 篇（含自序，少于通行全目，如实照录），字字是繁华落尽后的眷恋。"
  },
  {
    "slug": "xihu-mengxun",
    "title": "西湖梦寻",
    "author": "张岱",
    "yearLabel": "约 1697",
    "category": "zh-poetry",
    "color": "#4c6b62",
    "pattern": 4,
    "spineFactor": 0.96,
    "intro": "又一部梦回旧山河的书。张岱沿着西湖的一山一水、一亭一寺走回旧时光，自序与正文七十二篇，把明末杭州的山水与烟火写得如在目前。"
  },
  {
    "slug": "pipaji",
    "title": "琵琶记",
    "author": "高明",
    "yearLabel": "约 1355",
    "category": "zh-classic",
    "color": "#7d4b3c",
    "pattern": 5,
    "spineFactor": 1.02,
    "intro": "南戏之祖。蔡伯喈入赘牛相府，赵五娘背着琵琶一路弹唱进京寻夫。四十二出全本，一出团圆戏里写尽功名与孝道撕扯下的民间苦楚。"
  },
  {
    "slug": "mudanting",
    "title": "牡丹亭",
    "author": "汤显祖",
    "yearLabel": "1598",
    "category": "zh-classic",
    "color": "#8b4656",
    "pattern": 0,
    "spineFactor": 1.06,
    "intro": "情不知所起，一往而深。杜丽娘因一场春梦而死，又因深情复生。五十五出传奇全录（底本个别出目有删节短段，照底本如实保留），戏曲舞台上永不凋谢的春天。"
  },
  {
    "slug": "doueyuan",
    "title": "窦娥冤",
    "author": "关汉卿",
    "yearLabel": "约 1290",
    "category": "zh-classic",
    "color": "#4a3f3a",
    "pattern": 1,
    "spineFactor": 0.76,
    "intro": "地也，你不分好歹何为地；天也，你错勘贤愚枉做天！一个弱小女子临刑前的三桩誓愿感天动地。楔子加四折全本，元杂剧最撼人心魄的悲剧。"
  },
  {
    "slug": "daodejing",
    "title": "道德经",
    "author": "老子",
    "yearLabel": "前 6 世纪",
    "category": "zh-think",
    "color": "#3f464d",
    "pattern": 2,
    "spineFactor": 0.68,
    "intro": "道可道，非常道；上善若水，水善利万物而不争。道经三十七章、德经四十四章共八十一章，短到极致，也被世人读了两千多年。"
  },
  {
    "slug": "shishuo-xinyu",
    "title": "世说新语",
    "author": "刘义庆 编",
    "yearLabel": "约 430",
    "category": "zh-think",
    "color": "#5f684c",
    "pattern": 3,
    "spineFactor": 1,
    "intro": "魏晋名士的仪态、清谈、任诞与风骨，全在一则则百来字的小故事里。通行三十六门正文，底本无刘孝标注，只留最干净的魏晋剪影。"
  },
  {
    "slug": "wenxin-diaolong",
    "title": "文心雕龙",
    "author": "刘勰",
    "yearLabel": "约 501",
    "category": "zh-poetry",
    "color": "#763b32",
    "pattern": 4,
    "spineFactor": 0.98,
    "intro": "操千曲而后晓声，观千剑而后识器。五十篇骈体写成的文学理论巨著，从《原道》《神思》讲到《知音》，字字锦绣，句句有法。"
  },
  {
    "slug": "fusheng-liuji",
    "title": "浮生六记",
    "author": "沈复",
    "yearLabel": "约 1808",
    "category": "zh-poetry",
    "color": "#6d5b45",
    "pattern": 5,
    "spineFactor": 0.88,
    "intro": "沈复与芸娘把清贫日子过成了诗：沧浪亭赏月、插瓶造园、游湖消夏。只收底本可靠的前四卷（后二卷托名伪作不录），平淡里有最深的情意。"
  },
  {
    "slug": "renjian-cihua",
    "title": "人间词话",
    "author": "王国维",
    "yearLabel": "1908",
    "category": "zh-poetry",
    "color": "#3e5352",
    "pattern": 0,
    "spineFactor": 0.7,
    "intro": "古今成大事业、大学问者，必经过三种之境界。王国维以六十四则短评立起“境界”二字；剥去后附引文出处与校勘注，只读词话原文。"
  },
  {
    "slug": "shangjunshu",
    "title": "商君书",
    "author": "商鞅（及后学）",
    "yearLabel": "前 3 世纪",
    "category": "zh-think",
    "color": "#55493b",
    "pattern": 1,
    "spineFactor": 0.84,
    "intro": "变法家的冷峻盘算：更法、垦令、农战、开塞，主张以农战立国、以法治民。底本二十六目中两篇仅存“佚”字，故如实收录现存二十四篇正文。"
  },
  {
    "slug": "tiangong-kaiwu",
    "title": "天工开物",
    "author": "宋应星",
    "yearLabel": "1637",
    "category": "zh-think",
    "color": "#7b5e39",
    "pattern": 2,
    "spineFactor": 1.04,
    "intro": "乃粒、乃服、彰施、粹精、作咸、甘嗜……十八篇把明代农业与手工业的造物智慧写得细密周详，是中国人写器物与生计的百科全书。"
  },
  {
    "slug": "suitang-yanyi",
    "title": "隋唐演义",
    "author": "褚人获",
    "yearLabel": "1700",
    "category": "zh-classic",
    "color": "#8c3f2c",
    "pattern": 1,
    "spineFactor": 1.28,
    "intro": "秦琼卖马、程咬金三板斧、十八路反王、隋炀帝下扬州与唐太宗定天下。一百回从隋初写到安史之乱，是中国人最熟悉的隋唐英雄民间长卷。"
  },
  {
    "slug": "ernu-yingxiongzhuan",
    "title": "儿女英雄传",
    "author": "文康",
    "yearLabel": "约 1878",
    "category": "zh-classic",
    "color": "#5c3d58",
    "pattern": 1,
    "spineFactor": 1.26,
    "intro": "安公子千里投亲，十三妹何玉凤红装侠气、弹弓退贼，后来又成了安家媳妇。缘起首回加四十回，地道京味白话里的侠义与儿女家常。"
  },
  {
    "slug": "laocan-youji",
    "title": "老残游记",
    "author": "刘鹗",
    "yearLabel": "1903",
    "category": "zh-classic",
    "color": "#445d6b",
    "pattern": 0,
    "spineFactor": 0.9,
    "intro": "江湖郎中老残摇着串铃走山东，大明湖的残荷、白妞黑妞的梨花大鼓、清官酷吏的冤狱都收进眼底。正集二十回全（续集未收），缺字以“□”存底本原貌。"
  },
  {
    "slug": "niehaihua",
    "title": "孽海花",
    "author": "曾朴",
    "yearLabel": "1905",
    "category": "zh-classic",
    "color": "#7c4252",
    "pattern": 3,
    "spineFactor": 1.12,
    "intro": "晚清三十年朝野文化的倒影：金雯青状元及第、傅彩云风月倾城，从上海名妓的妆阁一路写到柏林使馆。初刊三十五回本，缺字以“□”标示。"
  },
  {
    "slug": "guai-xianzhuang",
    "title": "二十年目睹之怪现状",
    "originalTitle": "二十年目睹之怪现状",
    "author": "吴趼人",
    "yearLabel": "1910",
    "category": "zh-classic",
    "color": "#5a5442",
    "pattern": 3,
    "spineFactor": 1.3,
    "intro": "一个叫“九死一生”的人，用二十年的见闻告诉你清末官场与商场里的骗局、裙带与荒唐怎样层出不穷。一百零八回全本。"
  },
  {
    "slug": "zibuyu",
    "title": "子不语",
    "author": "袁枚",
    "yearLabel": "1788",
    "category": "zh-classic",
    "color": "#434c5e",
    "pattern": 0,
    "spineFactor": 1.06,
    "intro": "子曰“不语怪力乱神”，袁枚偏偏把鬼神狐妖、冤报奇闻写了个遍。正集二十四卷（续集未收），篇幅短小、笔调俏皮，最宜炉边一条一条读。"
  },
  {
    "slug": "soushenji",
    "title": "搜神记",
    "author": "干宝",
    "yearLabel": "约 350",
    "category": "zh-classic",
    "color": "#4b5a45",
    "pattern": 3,
    "spineFactor": 0.94,
    "intro": "干宝修史之余采集古今神异：李寄斩蛇、干将莫邪、董永遇仙、紫玉与韩重。二十卷全本，中国志怪小说的源头活水。"
  },
  {
    "slug": "yuewei",
    "title": "阅微草堂笔记",
    "author": "纪昀",
    "yearLabel": "1800",
    "category": "zh-classic",
    "color": "#6a573f",
    "pattern": 0,
    "spineFactor": 1.06,
    "intro": "《四库全书》总纂官纪昀晚年的笔记，滦阳消夏录、如是我闻等五集共二十四卷。文字简淡隽永，狐鬼也通人情，每每借鬼狐之口针砭世态人心。"
  },
  {
    "slug": "shuihuzhuan",
    "title": "水浒传",
    "author": "施耐庵",
    "yearLabel": "明代",
    "category": "zh-classic",
    "color": "#8e3829",
    "pattern": 5,
    "spineFactor": 1.3,
    "intro": "梁山一百零八将聚义厅的公道与江湖。收纯净七十回本正文（楔子加七十回，以卢俊义惊恶梦作结），无金圣叹评语夹注。"
  },
  {
    "slug": "sanguo-yanyi",
    "title": "三国演义",
    "author": "罗贯中",
    "yearLabel": "明代",
    "category": "zh-classic",
    "color": "#3d4f65",
    "pattern": 0,
    "spineFactor": 1.34,
    "intro": "滚滚长江东逝水，浪花淘尽英雄。从桃园三结义到三分归晋，一百二十回把东汉末年的群雄逐鹿与庙堂权谋写成了一部史诗。"
  },
  {
    "slug": "xiyouji",
    "title": "西游记",
    "author": "吴承恩",
    "yearLabel": "明代",
    "category": "zh-classic",
    "color": "#4d6b58",
    "pattern": 1,
    "spineFactor": 1.32,
    "intro": "花果山上的石猴，五行山下的取经人，九九八十一难路向西天。一百回全本，读神魔变化，也读那颗要收得住的“心猿意马”。"
  },
  {
    "slug": "rulin-waishi",
    "category": "zh-classic",
    "title": "儒林外史",
    "author": "吴敬梓",
    "yearLabel": "1750",
    "color": "#6b5539",
    "pattern": 0,
    "spineFactor": 1.18,
    "expect": 55,
    "intro": "范进中举后疯癫的那一记耳光，严监生临死伸着的两根灯草。五十五回白描群像，把科举功名场里读书人的酸腐、势利与执念写得入木三分。",
    "note": "汉典《儒林外史》公版古籍底本（.txt），五十五回本全，繁转简，每回独立成章。"
  },
  {
    "slug": "fengshen-yanyi",
    "category": "zh-classic",
    "title": "封神演义",
    "author": "许仲琳（传）",
    "yearLabel": "明代",
    "color": "#435a72",
    "pattern": 1,
    "spineFactor": 1.32,
    "expect": 100,
    "intro": "纣王女娲宫题诗，姜子牙下山封神。哪吒闹海、杨戬玄功、诛仙阵与万仙阵，一百回神魔斗法，热闹得让人停不下来。",
    "note": "汉典《封神演义》公版古籍底本（.txt），一百回本全，繁转简，每回独立成章。"
  },
  {
    "slug": "yushi-mingyan",
    "category": "zh-classic",
    "title": "喻世明言",
    "author": "冯梦龙 编",
    "yearLabel": "1621",
    "color": "#7e4b34",
    "pattern": 2,
    "spineFactor": 1.14,
    "expect": 40,
    "intro": "“三言”里的第一部。蒋兴哥重会珍珠衫、陈御史巧勘金钗钿、沈小霞相会出师表……四十卷市井奇闻与儿女情长，写尽晚明街巷里的人心算计与信义。",
    "note": "汉典“三言”公版古籍底本（.txt）四十卷全，繁转简，卷题作章名、篇名作副题。"
  },
  {
    "slug": "jingshi-tongyan",
    "category": "zh-classic",
    "title": "警世通言",
    "author": "冯梦龙 编",
    "yearLabel": "1624",
    "color": "#3f5e5b",
    "pattern": 3,
    "spineFactor": 1.14,
    "expect": 40,
    "intro": "杜十娘怒沉百宝箱、俞伯牙摔琴谢知音、玉堂春落难逢夫。“三言”第二部四十卷，字字都在“警世”二字里藏着对人情的凉薄与温情。",
    "note": "汉典“三言”公版古籍底本（.txt）四十卷全，繁转简，卷题作章名、篇名作副题。"
  },
  {
    "slug": "xingshi-hengyan",
    "category": "zh-classic",
    "title": "醒世恒言",
    "originalTitle": "醒世恒言",
    "author": "冯梦龙 编",
    "yearLabel": "1627",
    "color": "#6e443d",
    "pattern": 4,
    "spineFactor": 1.16,
    "expect": 40,
    "intro": "“三言”收官之作，底本题作《醒世恒言》（“恒”系清代避讳字，即通行《醒世恒言》，书名照底本并兼可搜通行名）。卖油郎独占花魁、灌园叟晚逢仙女等四十卷名篇俱在其中。",
    "note": "汉典公版古籍底本（.txt）四十卷全，繁转简；底本题名“醒世恒言”（“恒”为避清讳字），照底本保留，搜索亦兼容通行写法“醒世恒言”。"
  },
  {
    "slug": "chuke-paian",
    "category": "zh-classic",
    "title": "初刻拍案惊奇",
    "author": "凌濛初",
    "yearLabel": "1628",
    "color": "#595c43",
    "pattern": 5,
    "spineFactor": 1.14,
    "expect": 39,
    "intro": "“二拍”之第一部。“转运汉遇巧洞庭红”的时运翻覆、“姚滴珠避羞惹羞”的阴差阳错。底本缺卷二十三，实收三十九卷（卷号照底本原号保留至第四十卷）。",
    "note": "汉典公版古籍底本（.txt）。底本文件实缺卷二十三（卷二十二与卷二十四各自独立完整），故实收 39 卷而非全 40 卷，章名保留底本原卷号直至第四十卷；繁转简。"
  },
  {
    "slug": "erke-paian",
    "category": "zh-classic",
    "title": "二刻拍案惊奇",
    "author": "凌濛初",
    "yearLabel": "1632",
    "color": "#465264",
    "pattern": 0,
    "spineFactor": 1.14,
    "expect": 40,
    "intro": "“二拍”之第二部。小道人一着饶天下、神偷寄兴一枝梅……四十卷（末卷附收杂剧《宋公明闹元宵》），把江南市井的机巧、贪心与侠气写得活灵活现。",
    "note": "汉典公版古籍底本（.txt）四十卷全（末卷为附收杂剧《宋公明闹元宵》，内文戏曲曲牌标记【】属原文），繁转简。"
  },
  {
    "slug": "measure-for-measure",
    "title": "一报还一报",
    "originalTitle": "Measure for Measure",
    "yearLabel": "约 1604",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#5a3b35",
    "pattern": 0,
    "spineFactor": 0.86,
    "intro": "维也纳公爵假意离城，摄政安哲鲁严苛执法却道貌岸然，伊莎贝拉为弟求情。公理与慈悲如何相称，是莎翁最冷峻的一出“问题喜剧”。"
  },
  {
    "slug": "much-ado-about-nothing",
    "title": "无事生非",
    "originalTitle": "Much Ado About Nothing",
    "yearLabel": "约 1598",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#364b5e",
    "pattern": 1,
    "spineFactor": 0.91,
    "intro": "贝特丽丝与培尼狄克唇枪舌剑互不相让，却被亲友设局推入爱河；希罗与克劳狄奥的婚礼则险些毁于恶意构陷。口是心非与真心相见，只隔一层薄纱。"
  },
  {
    "slug": "the-winters-tale",
    "title": "冬天的故事",
    "originalTitle": "The Winter's Tale",
    "yearLabel": "约 1610",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#4b5d43",
    "pattern": 2,
    "spineFactor": 0.95,
    "intro": "西西里国王无端的嫉妒毁掉了一个家，十六年后，牧羊女潘狄塔的身份与一尊会呼吸的雕像把冬天重新暖成了春天。"
  },
  {
    "slug": "a-midsummer-nights-dream",
    "title": "仲夏夜之梦",
    "originalTitle": "A Midsummer Night's Dream",
    "yearLabel": "约 1595",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#6b4b2f",
    "pattern": 3,
    "spineFactor": 0.99,
    "intro": "雅典城外的森林里，花汁错点了情人的眼睛，仙王仙后斗气，六个拙劣的戏班匠人排练着最离奇的戏。月光、薄雾与一场不愿醒来的梦。"
  },
  {
    "slug": "king-john",
    "title": "约翰王",
    "originalTitle": "King John",
    "yearLabel": "约 1596",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#523c5b",
    "pattern": 4,
    "spineFactor": 1.04,
    "intro": "英格兰王朝最棘手的继承之争，私生子庶子菲利普的机锋与勇武格外耀眼。王位、诺言与背盟在封建诸侯的刀尖上反复翻转。"
  },
  {
    "slug": "the-taming-of-the-shrew",
    "title": "驯悍记",
    "originalTitle": "The Taming of the Shrew",
    "yearLabel": "约 1592",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#7a3f34",
    "pattern": 5,
    "spineFactor": 1.08,
    "intro": "凯瑟丽娜与彼特鲁乔的一场婚姻角力，前面还垫着醉汉斯赖的戏中戏。笑声痛快，也留着旧时代婚姻观让人不安的棱角。"
  },
  {
    "slug": "henry-iv-part-1",
    "title": "亨利四世上篇",
    "originalTitle": "Henry IV, Part 1",
    "yearLabel": "约 1597",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#3d5552",
    "pattern": 0,
    "spineFactor": 1.13,
    "intro": "福斯塔夫在野猪头酒店里吹牛耍赖，哈尔王子在酒肆与宫廷之间游荡成长；霍茨波高举反叛大旗，直到什鲁斯伯里的平原上刀兵相见。"
  },
  {
    "slug": "henry-iv-part-2",
    "title": "亨利四世下篇",
    "originalTitle": "Henry IV, Part 2",
    "yearLabel": "约 1598",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#63543b",
    "pattern": 1,
    "spineFactor": 0.86,
    "intro": "老国王的病榻与未熄的内乱，福斯塔夫继续在不靠谱的许诺里发福；哈尔终于戴上王冠，也不得不与旧日的酒肉岁月告别。"
  },
  {
    "slug": "henry-v",
    "title": "亨利五世",
    "originalTitle": "Henry V",
    "yearLabel": "约 1599",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#5a3b35",
    "pattern": 2,
    "spineFactor": 0.91,
    "intro": "阿金库尔雨夜，英军兵力悬殊，亨利五世微服巡视军营。战场上的雄辩与荣光之后，还有王位、国界与一颗法兰西公主的心。"
  },
  {
    "slug": "henry-vi-part-1",
    "title": "亨利六世上篇",
    "originalTitle": "Henry VI, Part 1",
    "yearLabel": "约 1591",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#364b5e",
    "pattern": 3,
    "spineFactor": 0.95,
    "intro": "亨利五世留下的孤儿国王与争权的叔伯，法国少女贞德举旗而来。玫瑰战争的种子，在红白玫瑰党争与宫廷猜忌里悄悄发芽。"
  },
  {
    "slug": "henry-vi-part-2",
    "title": "亨利六世中篇",
    "originalTitle": "Henry VI, Part 2",
    "yearLabel": "约 1591",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#4b5d43",
    "pattern": 4,
    "spineFactor": 0.99,
    "intro": "优柔寡断的亨利六世夹在约克派与兰开斯特派之间，权臣相继沉浮。圣奥尔本斯的炮声，正式拉开玫瑰战争的序幕。"
  },
  {
    "slug": "henry-vi-part-3",
    "title": "亨利六世下篇",
    "originalTitle": "Henry VI, Part 3",
    "yearLabel": "约 1591",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#6b4b2f",
    "pattern": 5,
    "spineFactor": 1.04,
    "intro": "约克家族与兰开斯特家族的残杀愈演愈烈，仁慈软弱的亨利六世只想退居林间牧羊，却眼睁睁看着王冠与亲情化为尘土。"
  },
  {
    "slug": "henry-viii",
    "title": "亨利八世",
    "originalTitle": "Henry VIII",
    "yearLabel": "约 1613",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#523c5b",
    "pattern": 0,
    "spineFactor": 1.08,
    "intro": "沃尔西红衣主教的骄横与倾覆，凯瑟琳王后的尊严申诉，安·波琳的加冕与伊丽莎白公主的诞生。华美的宫廷盛典下，命运翻覆只在一瞬。"
  },
  {
    "slug": "king-lear",
    "title": "李尔王",
    "originalTitle": "King Lear",
    "yearLabel": "约 1606",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#7a3f34",
    "pattern": 1,
    "spineFactor": 1.13,
    "intro": "年迈的李尔把国土分给甜言蜜语的两位长女，却赶走了唯一说真话的小女儿考狄利娅。暴风雨的荒原上，疯王终于看清赤裸的人间。"
  },
  {
    "slug": "cymbeline",
    "title": "辛白林",
    "originalTitle": "Cymbeline",
    "yearLabel": "约 1610",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#3d5552",
    "pattern": 2,
    "spineFactor": 0.86,
    "intro": "伊莫金的私婚触怒父亲辛白林，一段被恶人篡改的口信引出嫉妒与逃亡。失散的王子、山洞里的岁月与罗马和英国的战事，在结尾一一解开。"
  },
  {
    "slug": "macbeth",
    "title": "麦克白",
    "originalTitle": "Macbeth",
    "yearLabel": "约 1606",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#63543b",
    "pattern": 3,
    "spineFactor": 0.91,
    "intro": "三个女巫的预言和夫人手里的匕首，把一位立了战功的将军推向弑君与深渊。直到勃南森林在黎明移动，麦克白才听见命运最后的嘲讽。"
  },
  {
    "slug": "alls-well-that-ends-well",
    "title": "终成眷属",
    "originalTitle": "All's Well That Ends Well",
    "yearLabel": "约 1604",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#5a3b35",
    "pattern": 4,
    "spineFactor": 0.95,
    "intro": "平民孤女海丽娜医好国王的顽疾，求得了心上人的婚约，新郎却负心出走并提出苛刻条件。她用智慧设下一局，去赢一场未必稳固的婚姻。"
  },
  {
    "slug": "as-you-like-it",
    "title": "皆大欢喜",
    "originalTitle": "As You Like It",
    "yearLabel": "约 1599",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#364b5e",
    "pattern": 5,
    "spineFactor": 0.99,
    "intro": "被放逐的罗瑟琳女扮男装逃进亚登森林，遇见了同样避难的奥兰多。森林温柔地化解了所有人的傲慢与忧郁，“人生不过是一个舞台”的名段便出自此剧。"
  },
  {
    "slug": "coriolanus",
    "title": "科利奥兰纳斯",
    "originalTitle": "Coriolanus",
    "yearLabel": "约 1608",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#4b5d43",
    "pattern": 0,
    "spineFactor": 1.04,
    "intro": "罗马悍将马歇斯战功盖世，却学不会讨好平民与应付政敌。当他转身引敌军兵临城下，只有母亲与妻子的眼泪能挡住他的剑。"
  },
  {
    "slug": "pericles",
    "title": "泰尔亲王配力克里斯",
    "originalTitle": "Pericles, Prince of Tyre",
    "yearLabel": "约 1608",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#6b4b2f",
    "pattern": 1,
    "spineFactor": 1.08,
    "intro": "泰尔亲王为躲避追杀漂泊四海，娶得贤妻又几经海难离散。十六年的风暴与远行，换来神庙里失而复得的一家人。"
  },
  {
    "slug": "titus-andronicus",
    "title": "泰特斯安德洛尼克斯",
    "originalTitle": "Titus Andronicus",
    "yearLabel": "约 1592",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#523c5b",
    "pattern": 2,
    "spineFactor": 1.13,
    "intro": "罗马老将泰特斯一生征战，换来的却是皇室无情的加害与家族惨祸。莎士比亚早期最血腥、最赤裸的一部复仇悲剧。"
  },
  {
    "slug": "loves-labours-lost",
    "title": "爱的徒劳",
    "originalTitle": "Love's Labour's Lost",
    "yearLabel": "约 1595",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#7a3f34",
    "pattern": 3,
    "spineFactor": 0.86,
    "intro": "那瓦国王与三位臣子立誓三年不近女色、专心读书，法国公主与三位侍女却偏偏带着笑声来访。誓言终究敌不过春天与爱情。"
  },
  {
    "slug": "troilus-and-cressida",
    "title": "特洛伊罗斯与克瑞西达",
    "originalTitle": "Troilus and Cressida",
    "yearLabel": "约 1602",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#3d5552",
    "pattern": 4,
    "spineFactor": 0.91,
    "intro": "特洛伊城墙下打了七年的战争，成了英雄们争风与算计的泥潭。战士的爱情在营垒之间摇摆，热烈而又荒凉。"
  },
  {
    "slug": "richard-ii",
    "title": "理查二世",
    "originalTitle": "Richard II",
    "yearLabel": "约 1595",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#63543b",
    "pattern": 5,
    "spineFactor": 0.95,
    "intro": "理查二世废黜博林布鲁克，反被夺去王冠。这位沉湎于言辞与仪式的国王，在城堡的石地上用独白走完了最后的日子。"
  },
  {
    "slug": "richard-iii",
    "title": "理查三世",
    "originalTitle": "Richard III",
    "yearLabel": "约 1592",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#5a3b35",
    "pattern": 0,
    "spineFactor": 0.99,
    "intro": "驼背的理查为了戴上王冠，在伦敦塔的阴影里布下一场场谋杀。他算尽了所有人，却算漏了人心与命运的反噬。"
  },
  {
    "slug": "twelfth-night",
    "title": "第十二夜",
    "originalTitle": "Twelfth Night",
    "yearLabel": "约 1601",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#364b5e",
    "pattern": 1,
    "spineFactor": 1.04,
    "intro": "薇奥拉女扮男装做了公爵的侍童，却惹得公爵爱上的伯爵小姐对她倾心。一场充满歌声、误会与黄袜子恶作剧的爱情狂想曲。"
  },
  {
    "slug": "othello",
    "title": "奥瑟罗",
    "originalTitle": "Othello",
    "yearLabel": "约 1604",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#4b5d43",
    "pattern": 2,
    "spineFactor": 1.08,
    "intro": "摩尔人将军奥瑟罗娶了苔丝狄蒙娜，旗官伊阿古却用一枚手帕和几句半真半假的话，把最勇武的战士织进嫉妒的罗网。"
  },
  {
    "slug": "the-merry-wives-of-windsor",
    "title": "温莎的风流娘儿们",
    "originalTitle": "The Merry Wives of Windsor",
    "yearLabel": "约 1597",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#6b4b2f",
    "pattern": 3,
    "spineFactor": 1.13,
    "intro": "福斯塔夫欠了一屁股债，给温莎两位太太写了两封一模一样的情书。他万万没想到，自己会被装进洗衣篓丢进河里，再挨一顿好打。"
  },
  {
    "slug": "timon-of-athens",
    "title": "雅典的泰门",
    "originalTitle": "Timon of Athens",
    "yearLabel": "约 1606",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#523c5b",
    "pattern": 4,
    "spineFactor": 0.86,
    "intro": "雅典富豪泰门慷慨好客，散尽家财后才发现昔日宾客全成了陌路。他愤然躲进树林，从泥土里挖出的黄金也买不回人心。"
  },
  {
    "slug": "julius-caesar",
    "title": "裘力斯凯撒",
    "originalTitle": "Julius Caesar",
    "yearLabel": "约 1599",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#7a3f34",
    "pattern": 5,
    "spineFactor": 0.91,
    "intro": "元老院里的二十三把匕首，布鲁图斯的荣誉与安东尼那段扭转乾坤的演说。刺杀了一个凯撒之后，罗马反而滑向内战的血海。"
  },
  {
    "slug": "the-comedy-of-errors",
    "title": "错误的喜剧",
    "originalTitle": "The Comedy of Errors",
    "yearLabel": "约 1594",
    "category": "zh-trans",
    "author": "威廉·莎士比亚",
    "translator": "朱生豪 译",
    "color": "#3d5552",
    "pattern": 0,
    "spineFactor": 0.95,
    "intro": "一对失散多年的孪生兄弟，加上一对同样失散的孪生仆人，同一天走进以弗所的街道。认错人、讨错债、表错情，误会一路叠到了尽头。"
  },
  {
    "slug": "sherlock-adventures",
    "title": "The Adventures of Sherlock Holmes",
    "subtitle": "福尔摩斯冒险史",
    "author": "Arthur Conan Doyle",
    "lang": "en",
    "yearLabel": "1892",
    "category": "en-classic",
    "color": "#6b4b2f",
    "pattern": 0,
    "spineFactor": 0.88,
    "intro": "贝克街 221B 号的第一组十二桩奇案。《波希米亚丑闻》里的艾琳·艾德勒、《红发会》与《斑点带子案》，推理小说黄金时代的起点。"
  },
  {
    "slug": "walden",
    "title": "Walden",
    "subtitle": "瓦尔登湖",
    "author": "Henry David Thoreau",
    "lang": "en",
    "yearLabel": "1854",
    "category": "en-classic",
    "color": "#523c5b",
    "pattern": 1,
    "spineFactor": 0.92,
    "intro": "梭罗在瓦尔登湖畔自己伐木、筑屋、种豆，过了两年多的简朴生活。另附《论公民的不服从》，独处与自然里最清醒的声音。"
  },
  {
    "slug": "jekyll-and-hyde",
    "title": "The Strange Case of Dr. Jekyll and Mr. Hyde",
    "subtitle": "化身博士",
    "author": "Robert Louis Stevenson",
    "lang": "en",
    "yearLabel": "1886",
    "category": "en-classic",
    "color": "#7a3f34",
    "pattern": 2,
    "spineFactor": 0.96,
    "intro": "伦敦雾气沉沉的夜里，温厚高尚的杰基尔医生与面目可憎的海德先生交替出现。史蒂文森写人格分裂的怪谈，刺中的是每个人心里的暗面。"
  },
  {
    "slug": "emerson-essays-1",
    "title": "Essays, First Series",
    "subtitle": "爱默生散文集第一辑",
    "author": "Ralph Waldo Emerson",
    "lang": "en",
    "yearLabel": "1841",
    "category": "en-classic",
    "color": "#3d5552",
    "pattern": 3,
    "spineFactor": 1,
    "intro": "爱默生《散文集》第一辑十二篇：《历史》《自立》《补偿》《精神法则》。“相信你自己”，美国超验主义最响亮的宣言。"
  },
  {
    "slug": "meditations",
    "title": "Meditations",
    "subtitle": "沉思录",
    "author": "Marcus Aurelius",
    "translator": "George Long",
    "lang": "en",
    "yearLabel": "1862",
    "category": "en-classic",
    "color": "#63543b",
    "pattern": 4,
    "spineFactor": 1.04,
    "intro": "罗马皇帝马可·奥勒留在军营与案牍劳形之间写给自己的笔记。George Long 1862 年公版英译，不含后人导言；万千烦恼，终归一句：做好眼前这一件事。"
  },
  {
    "slug": "chekhov-stories",
    "title": "The Schoolmistress, and Other Stories",
    "subtitle": "契诃夫短篇小说选",
    "author": "Anton Chekhov",
    "translator": "Constance Garnett",
    "lang": "en",
    "yearLabel": "1919",
    "category": "en-classic",
    "color": "#5a3b35",
    "pattern": 5,
    "spineFactor": 1.08,
    "intro": "康斯坦丝·加尼特公版英译（1919 年本）收契诃夫二十一篇小说：《带阁楼的房子》《苦恼》《渴睡》等，平淡日常里突然刺来的辛酸与光亮。"
  },
  {
    "slug": "grimm-fairy-tales",
    "title": "Grimms’ Fairy Tales",
    "subtitle": "格林童话",
    "author": "Jacob Grimm and Wilhelm Grimm",
    "translator": "Edgar Taylor and Marian Edwardes",
    "lang": "en",
    "yearLabel": "1823",
    "category": "en-classic",
    "color": "#364b5e",
    "pattern": 0,
    "spineFactor": 1.12,
    "intro": "格林兄弟童话英文公版译本六十二篇：《金鸟》《渔夫和他的妻子》《白雪公主与红玫瑰》。比后来净化的绘本更粗粝，也更像民间故事原本的样子。"
  },
  {
    "slug": "importance-of-being-earnest",
    "title": "The Importance of Being Earnest",
    "subtitle": "不可儿戏",
    "author": "Oscar Wilde",
    "lang": "en",
    "yearLabel": "1895",
    "category": "en-classic",
    "color": "#4b5d43",
    "pattern": 1,
    "spineFactor": 1.16,
    "intro": "王尔德三幕喜剧，两个年轻人同时假借“欧内斯特”之名谈恋爱，却被布兰达姑妈一句话问穿家底。机智妙语密得像连珠炮。"
  },
  {
    "slug": "lady-windermeres-fan",
    "title": "Lady Windermere’s Fan",
    "subtitle": "温德米尔夫人的扇子",
    "author": "Oscar Wilde",
    "lang": "en",
    "yearLabel": "1892",
    "category": "en-classic",
    "color": "#6b4b2f",
    "pattern": 2,
    "spineFactor": 0.88,
    "intro": "温德米尔夫人遗落的扇子，母亲与女儿在不知情的误会里彼此试探。王尔德四幕社会喜剧，关于名声、宽容与说不出口的爱。"
  },
  {
    "slug": "an-ideal-husband",
    "title": "An Ideal Husband",
    "subtitle": "理想丈夫",
    "author": "Oscar Wilde",
    "lang": "en",
    "yearLabel": "1895",
    "category": "en-classic",
    "color": "#523c5b",
    "pattern": 3,
    "spineFactor": 0.92,
    "intro": "罗伯特·切尔滕汉姆爵士前程似锦、家庭美满，直到旧日的敲诈者找上门来。王尔德四幕剧追问：一个好人能不能有不可告人的过去？"
  },
  {
    "slug": "a-woman-of-no-importance",
    "title": "A Woman of No Importance",
    "subtitle": "无足轻重的女人",
    "author": "Oscar Wilde",
    "lang": "en",
    "yearLabel": "1893",
    "category": "en-classic",
    "color": "#7a3f34",
    "pattern": 4,
    "spineFactor": 0.96,
    "intro": "贵妇们的下午茶闲谈，比法庭更锋利地审判着一个女人的过往。王尔德四幕喜剧，漂亮话底下是对维多利亚伪善社会的冷嘲。"
  },
  {
    "slug": "the-time-machine",
    "title": "The Time Machine",
    "subtitle": "时间机器",
    "author": "H. G. Wells",
    "lang": "en",
    "yearLabel": "1895",
    "category": "en-classic",
    "color": "#3d5552",
    "pattern": 5,
    "spineFactor": 1,
    "intro": "时间旅行者乘着机器直奔八十万年后的地球，却发现未来的人类分成了地上无忧的爱洛伊与地下穴居的莫洛克。威尔斯短篇科幻的不朽之作。"
  },
  {
    "slug": "the-war-of-the-worlds",
    "title": "The War of the Worlds",
    "subtitle": "世界大战",
    "author": "H. G. Wells",
    "lang": "en",
    "yearLabel": "1898",
    "category": "en-classic",
    "color": "#63543b",
    "pattern": 0,
    "spineFactor": 1.04,
    "intro": "火星人乘着圆筒舱降落英伦三岛，热射线与黑雾横扫人类军队。威尔斯 1898 年的“世界大战”，写尽了文明自信一夜崩塌的恐惧。"
  },
  {
    "slug": "tom-sawyer",
    "title": "The Adventures of Tom Sawyer",
    "subtitle": "汤姆·索亚历险记",
    "author": "Mark Twain",
    "lang": "en",
    "yearLabel": "1876",
    "category": "en-classic",
    "color": "#5a3b35",
    "pattern": 1,
    "spineFactor": 1.08,
    "intro": "刷栅栏也能刷成赚钱的买卖，扮海盗跑到杰克逊岛，在墓地里撞见凶案……马克·吐温笔下的密西西比河少年，淘气里全是自由的光。"
  },
  {
    "slug": "huckleberry-finn",
    "title": "Adventures of Huckleberry Finn",
    "subtitle": "哈克贝利·费恩历险记",
    "author": "Mark Twain",
    "lang": "en",
    "yearLabel": "1884",
    "category": "en-classic",
    "color": "#364b5e",
    "pattern": 2,
    "spineFactor": 1.12,
    "intro": "哈克和逃亡黑奴吉姆乘着木筏顺密西西比河漂流而下，两岸的“文明”一个比一个荒唐。美国小说史上最重要的一条大河。"
  },
  {
    "slug": "frankenstein",
    "title": "Frankenstein",
    "subtitle": "弗兰肯斯坦",
    "author": "Mary Shelley",
    "lang": "en",
    "yearLabel": "1818",
    "category": "en-classic",
    "color": "#4b5d43",
    "pattern": 3,
    "spineFactor": 1.16,
    "intro": "维克多·弗兰肯斯坦用死者的肢体拼出生命，又因恐惧抛弃了自己的造物。玛丽·雪莱十八岁写下的哥特科幻开山之作：怪物究竟是被谁造就的？"
  },
  {
    "slug": "a-tale-of-two-cities",
    "title": "A Tale of Two Cities",
    "subtitle": "双城记",
    "author": "Charles Dickens",
    "lang": "en",
    "yearLabel": "1859",
    "category": "en-classic",
    "color": "#6b4b2f",
    "pattern": 4,
    "spineFactor": 0.88,
    "intro": "“那是最好的年月，那是最坏的年月。”巴黎与伦敦双城之间，马内特一家的恩怨与法国大革命的绞刑架交错，卡顿最后的献身令人泪下。"
  },
  {
    "slug": "persuasion",
    "title": "Persuasion",
    "subtitle": "劝导",
    "author": "Jane Austen",
    "lang": "en",
    "yearLabel": "1818",
    "category": "en-classic",
    "color": "#523c5b",
    "pattern": 5,
    "spineFactor": 0.92,
    "intro": "安妮·艾略特十九岁时屈从家人劝说放弃了温特沃斯舰长，八年后故人归来。奥斯汀生前出版的最后一部小说，写尽克制、懊悔与第二次开口的勇气。"
  },
  {
    "slug": "emma",
    "title": "Emma",
    "subtitle": "爱玛",
    "author": "Jane Austen",
    "lang": "en",
    "yearLabel": "1815",
    "category": "en-classic",
    "color": "#7a3f34",
    "pattern": 0,
    "spineFactor": 0.96,
    "intro": "爱玛·伍德豪斯有钱、漂亮、聪明，最爱替别人做媒，却把自己的心事弄得一团糟。三卷五十五章（合并为三卷章、附 55 节子目录），奥斯汀最精妙的人物喜剧。"
  },
  {
    "slug": "sense-and-sensibility",
    "title": "Sense and Sensibility",
    "subtitle": "理智与情感",
    "author": "Jane Austen",
    "lang": "en",
    "yearLabel": "1811",
    "category": "en-classic",
    "color": "#3d5552",
    "pattern": 1,
    "spineFactor": 1,
    "intro": "达什伍德家两姐妹：埃丽诺把理智藏在心里，玛丽安把情感写在脸上。五十章写尽失恋、流言与体面生活背后的艰难权衡。"
  },
  {
    "slug": "the-secret-garden",
    "title": "The Secret Garden",
    "subtitle": "秘密花园",
    "author": "Frances Hodgson Burnett",
    "lang": "en",
    "yearLabel": "1911",
    "category": "en-classic",
    "color": "#63543b",
    "pattern": 2,
    "spineFactor": 1.04,
    "intro": "孤僻的小姑娘玛丽来到荒原边的庄园，发现一个被锁了十年的花园。钥匙、三个孤独的孩子与一只知更鸟，花园和人心一起活了过来。"
  },
  {
    "slug": "treasure-island",
    "title": "Treasure Island",
    "subtitle": "金银岛",
    "author": "Robert Louis Stevenson",
    "lang": "en",
    "yearLabel": "1883",
    "category": "en-classic",
    "color": "#5a3b35",
    "pattern": 3,
    "spineFactor": 1.08,
    "intro": "少年吉姆在老海盗的箱子里翻到一张藏宝图，登上“希斯帕尼奥拉号”远航金银岛。高个约翰·西尔弗的鹦鹉和假腿，是冒险文学最经典的形象。"
  },
  {
    "slug": "the-call-of-the-wild",
    "title": "The Call of the Wild",
    "subtitle": "野性的呼唤",
    "author": "Jack London",
    "lang": "en",
    "yearLabel": "1903",
    "category": "en-classic",
    "color": "#364b5e",
    "pattern": 4,
    "spineFactor": 1.12,
    "intro": "家犬巴克从温暖的南方庭院被拐卖到阿拉斯加雪橇队，在棍棒与严寒里听见远古荒野的召唤。杰克·伦敦写尽的野性回归。"
  },
  {
    "slug": "white-fang",
    "title": "White Fang",
    "subtitle": "白牙",
    "author": "Jack London",
    "lang": "en",
    "yearLabel": "1906",
    "category": "en-classic",
    "color": "#4b5d43",
    "pattern": 5,
    "spineFactor": 1.16,
    "intro": "《野性的呼唤》的反向故事：一半狼血的“白牙”从荒野走进人的世界，先学会仇恨与搏斗，最后在加州阳光下学会信任与温柔。"
  },
  {
    "slug": "a-study-in-scarlet",
    "title": "A Study in Scarlet",
    "subtitle": "血字的研究",
    "author": "Arthur Conan Doyle",
    "lang": "en",
    "yearLabel": "1887",
    "category": "en-classic",
    "color": "#6b4b2f",
    "pattern": 0,
    "spineFactor": 0.88,
    "intro": "华生第一次推开贝克街 221B 的门，遇见正在做实验的福尔摩斯。血字谋杀，把伦敦的雾和美国西部的往事连成一线。"
  },
  {
    "slug": "hound-of-the-baskervilles",
    "title": "The Hound of the Baskervilles",
    "subtitle": "巴斯克维尔的猎犬",
    "author": "Arthur Conan Doyle",
    "lang": "en",
    "yearLabel": "1902",
    "category": "en-classic",
    "color": "#523c5b",
    "pattern": 1,
    "spineFactor": 0.92,
    "intro": "巴斯克维尔家族世代被一头地狱猎犬的诅咒纠缠，继承人在达特穆尔荒原的泥沼与磷火之间步步惊心。福尔摩斯探案里最阴森迷人的一部。"
  },
  {
    "slug": "dracula",
    "title": "Dracula",
    "subtitle": "德古拉",
    "author": "Bram Stoker",
    "lang": "en",
    "yearLabel": "1897",
    "category": "en-classic",
    "color": "#7a3f34",
    "pattern": 2,
    "spineFactor": 0.96,
    "intro": "乔纳森·哈克去特兰西瓦尼亚的德古拉城堡办地产手续，从此日记、剪报、书信与航海日志拼成一场围猎。斯托克书信体哥特小说的巅峰。"
  },
  {
    "slug": "silas-marner",
    "title": "Silas Marner",
    "subtitle": "织工马南传",
    "author": "George Eliot",
    "lang": "en",
    "yearLabel": "1861",
    "category": "en-classic",
    "color": "#3d5552",
    "pattern": 3,
    "spineFactor": 1,
    "intro": "织工马南被好友陷害偷钱，独自在石屋纺线积金，金子却被偷走了——换来一个雪地里的金发小女孩。乔治·艾略特写尽孤独与重生。"
  },
  {
    "slug": "utilitarianism",
    "title": "Utilitarianism",
    "subtitle": "功利主义",
    "author": "John Stuart Mill",
    "lang": "en",
    "yearLabel": "1863",
    "category": "en-classic",
    "color": "#63543b",
    "pattern": 4,
    "spineFactor": 1.04,
    "intro": "约翰·斯图亚特·密尔为功利主义辩护的经典五章：幸福既包括数量也包括质量，做一个不满足的人，比做一头满足的猪更好。"
  },
  {
    "slug": "on-liberty",
    "title": "On Liberty",
    "subtitle": "论自由",
    "author": "John Stuart Mill",
    "lang": "en",
    "yearLabel": "1859",
    "category": "en-classic",
    "color": "#5a3b35",
    "pattern": 5,
    "spineFactor": 1.08,
    "intro": "“若全体人类只有一个人持有不同意见，人类也没有正当理由让他沉默。”密尔论思想自由、个性与群己权界，五章全本（去现代编者导言）。"
  },
  {
    "slug": "the-republic",
    "title": "The Republic",
    "subtitle": "理想国",
    "author": "Plato",
    "translator": "Benjamin Jowett",
    "lang": "en",
    "yearLabel": "1871",
    "category": "en-classic",
    "color": "#364b5e",
    "pattern": 0,
    "spineFactor": 1.12,
    "intro": "苏格拉底与朋友们从“什么是正义”一路追问到城邦、教育、哲学王与洞穴寓言。柏拉图十卷对话，Benjamin Jowett 1871 年公版英译（不含其长篇导言）。"
  },
  {
    "slug": "crime-and-punishment",
    "title": "Crime and Punishment",
    "subtitle": "罪与罚",
    "author": "Fyodor Dostoevsky",
    "translator": "Constance Garnett",
    "lang": "en",
    "yearLabel": "1914",
    "category": "en-classic",
    "color": "#4b5d43",
    "pattern": 1,
    "spineFactor": 1.16,
    "intro": "穷大学生拉斯柯尔尼科夫杀人后，真正惩罚他的不是法庭，而是自己的灵魂。加尼特 1914 年公版英译六部加尾声，陀思妥耶夫斯基最紧张的心理深渊。"
  },
  {
    "slug": "anna-karenina",
    "title": "Anna Karenina",
    "subtitle": "安娜·卡列尼娜",
    "author": "Leo Tolstoy",
    "translator": "Constance Garnett",
    "lang": "en",
    "yearLabel": "1901",
    "category": "en-classic",
    "color": "#6b4b2f",
    "pattern": 2,
    "spineFactor": 0.88,
    "intro": "“幸福的家庭都是相似的，不幸的家庭各有各的不幸。”安娜走向铁轨，列文则在乡村土地上寻找信仰。加尼特 1901 年公版英译八卷全本，239 个子章标题尽收目录。"
  },
  {
    "slug": "around-the-world-in-80-days",
    "title": "Around the World in Eighty Days",
    "subtitle": "八十天环游地球",
    "author": "Jules Verne",
    "translator": "George M. Towle",
    "lang": "en",
    "yearLabel": "1873",
    "category": "en-classic",
    "color": "#523c5b",
    "pattern": 3,
    "spineFactor": 0.92,
    "intro": "福格先生和牌友打赌两万镑，带着仆人路路通八十天环游地球：火车、大象、快帆船和热气球一路追赶，还要甩掉紧追不舍的侦探菲克斯。Towle 1873 年首版公版英译。"
  }
])
Object.assign(EXTRA_EXPECTED_COUNTS, {
  "liezi": 8,
  "mengxi-bitan": 26,
  "guwen-guanzhi": 12,
  "caigentan": 4,
  "weilu-yehua": 5,
  "taoan-mengyi": 8,
  "xihu-mengxun": 5,
  "pipaji": 42,
  "mudanting": 55,
  "doueyuan": 5,
  "daodejing": 2,
  "shishuo-xinyu": 36,
  "wenxin-diaolong": 50,
  "fusheng-liuji": 4,
  "renjian-cihua": 4,
  "shangjunshu": 24,
  "tiangong-kaiwu": 19,
  "suitang-yanyi": 100,
  "ernu-yingxiongzhuan": 41,
  "laocan-youji": 20,
  "niehaihua": 35,
  "guai-xianzhuang": 108,
  "zibuyu": 24,
  "soushenji": 20,
  "yuewei": 24,
  "shuihuzhuan": 71,
  "sanguo-yanyi": 120,
  "xiyouji": 100,
  "rulin-waishi": 55,
  "fengshen-yanyi": 100,
  "yushi-mingyan": 40,
  "jingshi-tongyan": 40,
  "xingshi-hengyan": 40,
  "chuke-paian": 39,
  "erke-paian": 40,
  "measure-for-measure": 5,
  "much-ado-about-nothing": 5,
  "the-winters-tale": 5,
  "a-midsummer-nights-dream": 5,
  "king-john": 5,
  "the-taming-of-the-shrew": 6,
  "henry-iv-part-1": 5,
  "henry-iv-part-2": 5,
  "henry-v": 5,
  "henry-vi-part-1": 5,
  "henry-vi-part-2": 5,
  "henry-vi-part-3": 5,
  "henry-viii": 5,
  "king-lear": 5,
  "cymbeline": 5,
  "macbeth": 5,
  "alls-well-that-ends-well": 5,
  "as-you-like-it": 5,
  "coriolanus": 5,
  "pericles": 5,
  "titus-andronicus": 5,
  "loves-labours-lost": 5,
  "troilus-and-cressida": 5,
  "richard-ii": 5,
  "richard-iii": 5,
  "twelfth-night": 5,
  "othello": 5,
  "the-merry-wives-of-windsor": 5,
  "timon-of-athens": 5,
  "julius-caesar": 5,
  "the-comedy-of-errors": 5,
  "sherlock-adventures": 12,
  "walden": 19,
  "jekyll-and-hyde": 10,
  "emerson-essays-1": 12,
  "meditations": 12,
  "chekhov-stories": 21,
  "grimm-fairy-tales": 62,
  "importance-of-being-earnest": 3,
  "lady-windermeres-fan": 4,
  "an-ideal-husband": 4,
  "a-woman-of-no-importance": 4,
  "the-time-machine": 17,
  "the-war-of-the-worlds": 2,
  "tom-sawyer": 35,
  "huckleberry-finn": 43,
  "frankenstein": 25,
  "a-tale-of-two-cities": 45,
  "persuasion": 24,
  "emma": 3,
  "sense-and-sensibility": 50,
  "the-secret-garden": 27,
  "treasure-island": 6,
  "the-call-of-the-wild": 7,
  "white-fang": 5,
  "a-study-in-scarlet": 2,
  "hound-of-the-baskervilles": 15,
  "dracula": 27,
  "silas-marner": 22,
  "utilitarianism": 5,
  "on-liberty": 5,
  "the-republic": 10,
  "crime-and-punishment": 7,
  "anna-karenina": 8,
  "around-the-world-in-80-days": 37
})
Object.assign(EXTRA_MIN_CHARS, {
  "liezi": 23000,
  "mengxi-bitan": 62000,
  "guwen-guanzhi": 82000,
  "caigentan": 5600,
  "weilu-yehua": 5500,
  "taoan-mengyi": 22000,
  "xihu-mengxun": 31000,
  "pipaji": 43000,
  "mudanting": 35000,
  "doueyuan": 9400,
  "daodejing": 4200,
  "shishuo-xinyu": 47000,
  "wenxin-diaolong": 29000,
  "fusheng-liuji": 22000,
  "renjian-cihua": 3200,
  "shangjunshu": 15000,
  "tiangong-kaiwu": 35000,
  "suitang-yanyi": 371858,
  "ernu-yingxiongzhuan": 327959,
  "laocan-youji": 65237,
  "niehaihua": 151316,
  "guai-xianzhuang": 326041,
  "zibuyu": 160165,
  "soushenji": 43495,
  "yuewei": 223664,
  "shuihuzhuan": 312748,
  "sanguo-yanyi": 354614,
  "xiyouji": 428756,
  "rulin-waishi": 190000,
  "fengshen-yanyi": 350000,
  "yushi-mingyan": 210000,
  "jingshi-tongyan": 220000,
  "xingshi-hengyan": 310000,
  "chuke-paian": 230000,
  "erke-paian": 250000,
  "measure-for-measure": 27663,
  "much-ado-about-nothing": 29442,
  "the-winters-tale": 32348,
  "a-midsummer-nights-dream": 22327,
  "king-john": 29081,
  "the-taming-of-the-shrew": 28093,
  "henry-iv-part-1": 34255,
  "henry-iv-part-2": 35277,
  "henry-v": 38455,
  "henry-vi-part-1": 30113,
  "henry-vi-part-2": 35910,
  "henry-vi-part-3": 33718,
  "henry-viii": 34063,
  "king-lear": 37673,
  "cymbeline": 41032,
  "macbeth": 24394,
  "alls-well-that-ends-well": 30894,
  "as-you-like-it": 28188,
  "coriolanus": 38947,
  "pericles": 25705,
  "titus-andronicus": 29170,
  "loves-labours-lost": 29462,
  "troilus-and-cressida": 36813,
  "richard-ii": 32102,
  "richard-iii": 38182,
  "twelfth-night": 25754,
  "othello": 36708,
  "the-merry-wives-of-windsor": 30026,
  "timon-of-athens": 25468,
  "julius-caesar": 27759,
  "the-comedy-of-errors": 18416,
  "sherlock-adventures": 58061,
  "walden": 64255,
  "jekyll-and-hyde": 14131,
  "emerson-essays-1": 41073,
  "meditations": 31565,
  "chekhov-stories": 35104,
  "grimm-fairy-tales": 56764,
  "importance-of-being-earnest": 10770,
  "lady-windermeres-fan": 10101,
  "an-ideal-husband": 15541,
  "a-woman-of-no-importance": 11390,
  "the-time-machine": 17956,
  "the-war-of-the-worlds": 33234,
  "tom-sawyer": 39042,
  "huckleberry-finn": 61570,
  "frankenstein": 41369,
  "a-tale-of-two-cities": 75406,
  "persuasion": 45988,
  "emma": 88601,
  "sense-and-sensibility": 65933,
  "the-secret-garden": 44620,
  "treasure-island": 37767,
  "the-call-of-the-wild": 17648,
  "white-fang": 40101,
  "a-study-in-scarlet": 24041,
  "hound-of-the-baskervilles": 32696,
  "dracula": 88935,
  "silas-marner": 39624,
  "utilitarianism": 14656,
  "on-liberty": 25755,
  "the-republic": 65467,
  "crime-and-punishment": 112556,
  "anna-karenina": 193579,
  "around-the-world-in-80-days": 34504
})
Object.assign(EXTRA_SOURCE_NOTES, {
  "liezi": {
    "note": "Project Gutenberg 公版古籍文本（底本 #7341）。收正集八卷正文，剔除底本制作信息行，底本句读圆点规范为句号。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/7341"
  },
  "mengxi-bitan": {
    "note": "Project Gutenberg 公版古籍文本（底本 #27292）。正集二十六卷（不含补笔谈、续笔谈），按段首缩进分段，私有区字符已剔除，底本原有 14 处“□”缺字符保留。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/27292"
  },
  "guwen-guanzhi": {
    "note": "Project Gutenberg 公版古籍文本（底本 #25225）。收卷一至卷十二实际通行 222 篇（底本后附附录 A、附录 B 不收），出处单列 q 块，残留注码已剥除。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/25225"
  },
  "caigentan": {
    "note": "Project Gutenberg 公版古籍文本（底本 #24050）。底本原始空行分段 230 块（含制作信息块），剔制作行与书名作者行后实收正文 227 则（底本无自序），按 57/57/57/56 分四辑。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/24050"
  },
  "weilu-yehua": {
    "note": "Project Gutenberg 公版古籍文本（底本 #25421）。底本原始 226 个空行块剔制作信息块与书名作者行后，自序正文与落款单独成第 1 章，余下 222 则分四辑收录。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/25421"
  },
  "taoan-mengyi": {
    "note": "Project Gutenberg 公版古籍文本（底本 #25401）。底本实收 108 篇（含自序，少于通行八卷本全目，照底本如实收录不臆补），分八辑收录，粘连篇名已校订。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/25401"
  },
  "xihu-mengxun": {
    "note": "Project Gutenberg 公版古籍文本（底本 #27165）。实收自序及正文 72 篇（含西湖总记——明圣二湖），自序收入第 1 辑共 5 辑，行内页眉字样已剔除，缺字以“□”标示。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/27165"
  },
  "pipaji": {
    "note": "Project Gutenberg 公版古籍文本（底本 #25246）。四十二出全本，11 处私有区字符已剔除，曲牌科介与唱词说白按底本自然段保留。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/25246"
  },
  "mudanting": {
    "note": "Project Gutenberg 公版古籍文本（底本 #23849）。五十五出。底本本身有删节残缺（第 11、13、15、38 出仅余下场诗等短段，单出最短 41 字），忠实保留底本文字不补；第 40 出与第 39 出底本行序颠倒已按出号复原，第 34 出缺目据通行本补“诇药”、第 52 出重题“榜下”正为“索元”，缺字以“□”标示。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/23849"
  },
  "doueyuan": {
    "note": "Project Gutenberg 公版古籍文本（底本 #52276）。收楔子及第一至第四折共 5 章，独立科介提示行作 q 块、唱词道白作正文段落，底本 1 处“□”保留。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/52276"
  },
  "daodejing": {
    "note": "Project Gutenberg 公版古籍文本（底本 #7337）。收底本八十一章，按道经第 1–37 章、德经第 38–81 章分 2 章，章序作小标题并设目录子项，剥除章间卷次提示行。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/7337"
  },
  "shishuo-xinyu": {
    "note": "Project Gutenberg 公版古籍文本（底本 #24047）。从《德行第一》正文起收通行 36 门，跳过卷首序目；底本异体字门名已规范，阿拉伯条目序号删去；底本不夹刘孝标注，无现代译注。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/24047"
  },
  "wenxin-diaolong": {
    "note": "Project Gutenberg 公版古籍文本（底本 #23822）。收通行 50 篇原文，无现代注释段混入；第 15 篇底本题作“谐”据通行补“隐”字、第 32 篇“熔裁”正为“镕裁”，6 处“□”缺字保留。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/23822"
  },
  "fusheng-liuji": {
    "note": "Project Gutenberg 公版古籍文本（底本 #25192）。通行四卷本（后二卷《中山记历》《养生记道》系托名伪作，不录），底本硬折行已按满行与短行恢复段落。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/25192"
  },
  "renjian-cihua": {
    "note": "Project Gutenberg 公版古籍文本（底本 #24112）。跳过卷首现代作者简介，核对底本 64 则序号分 4 辑各 16 则，剥除各则后附引文出处与校勘注释段及行内注码，只留王国维词话原文与末则落款。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/24112"
  },
  "shangjunshu": {
    "note": "Project Gutenberg 公版古籍文本（底本 #23833）。底本尖括号篇名共 26 目，正文无现代注译；实收正文 24 篇每篇一章，《刑约》《御盗》底本仅存“佚”字属文阙篇目，不作残章收录。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/23833"
  },
  "tiangong-kaiwu": {
    "note": "Project Gutenberg 公版古籍文本（底本 #25273）。自序加十八篇共 19 章，第六篇底本仅题“甘嗜”未标篇次已补为“甘嗜第六”；正文无现代注译，小节短题作目录子标题。 底本公有领域，繁简及标点按底本规范整理。",
    "url": "https://www.gutenberg.org/ebooks/25273"
  },
  "suitang-yanyi": {
    "note": "Project Gutenberg #23835 公版古籍底本。底本一百回本，正文第一回至第一百回连续完整（100回，严格连续数值1至100，剔除越界回目候选）；底本囗缺字90处已转为□，无半角问号缺字。",
    "url": "https://www.gutenberg.org/ebooks/23835"
  },
  "ernu-yingxiongzhuan": {
    "note": "Project Gutenberg #25327 公版古籍底本。底本含缘起首回与第一回至第四十回，共41章连续完整；首章title为缘起首回。正文半角问号缺字4处经上下文核对均为缺字，已替换为□。",
    "url": "https://www.gutenberg.org/ebooks/25327"
  },
  "laocan-youji": {
    "note": "Project Gutenberg #25124 公版古籍底本。底本正集第一回至第二十回，连续20回（续集未含）；原囗81处与半角问号缺字2处均已转为□（共83处□），另剔除PUA私有区字符1个。",
    "url": "https://www.gutenberg.org/ebooks/25124"
  },
  "niehaihua": {
    "note": "Project Gutenberg #25128 公版古籍底本。初刊三十五回本（第一回至第三十五回严格连续35回）；半角问号缺字68处（含连续双缺按1:1逐字对应）均已转为□，连同底本原有10处□，正文共78处□标缺。",
    "url": "https://www.gutenberg.org/ebooks/25128"
  },
  "guai-xianzhuang": {
    "note": "Project Gutenberg #24099 公版古籍底本。底本一百零八回本，第一回至第一百零八回连续完整108回（回号含逐位数字写法如第一○六回，已解析数值并统一规范title汉字数字）；第一回回目后“楔子”字样置于sub。底本原有□2处照录，无问号或囗缺字。",
    "url": "https://www.gutenberg.org/ebooks/24099"
  },
  "zibuyu": {
    "note": "Project Gutenberg #25245 公版古籍底本。正集二十四卷（续集未收）：第一卷至第二十四卷严格连续24卷，每卷含若干故事条目；卷前自序与分隔横线未并入，sub取该卷首则故事短篇名。无问号或囗缺字。",
    "url": "https://www.gutenberg.org/ebooks/25245"
  },
  "soushenji": {
    "note": "Project Gutenberg #25362 公版古籍底本。底本二十卷本，第一卷至第二十卷严格连续20卷，每卷包含若干故事条目（条末古书出处括号属底本原有辑校内容照录）。已找到并删除唯一一处条内括号注文（注：中平当为中元……，系年号考订注），无独立注释段或注码残留；卷前自序未并入，无问号或囗缺字。",
    "url": "https://www.gutenberg.org/ebooks/25362"
  },
  "yuewei": {
    "note": "Project Gutenberg #23817 公版古籍底本。底本二十四卷（滦阳消夏录、如是我闻、槐西杂志、姑妄听之、滦阳续录五集），第一卷至第二十四卷严格连续24卷；title为规范卷号，sub为卷号后的子集名（如滦阳消夏录一）。卷前诸序未混入，无问号或囗缺字；第九卷照录底本行内小注1处（原注：客问镇肉事…出《梦溪笔谈》）。",
    "url": "https://www.gutenberg.org/ebooks/23817"
  },
  "shuihuzhuan": {
    "note": "Project Gutenberg #23863 公版古籍底本。七十回本（金圣叹评点本系统的正文，不含评语；楔子加第一回至第七十回共71章连续，70回为卢俊义惊恶梦结局）。抽查第1回、第10回及全书括号文本：第1、10回括号均为0处，全书仅5处普通叙事小括号（如交代地名或前情复述），无（妙）类金圣叹短评夹注；底本原有PUA私有区排版字符12个已按规则剔除（位于折行处，剔除后文句连贯），无问号或囗缺字。",
    "url": "https://www.gutenberg.org/ebooks/23863"
  },
  "sanguo-yanyi": {
    "note": "Project Gutenberg #23950 公版古籍底本。底本一百二十回本，正文第一回至第一百二十回严格连续120回（源文含逐位数字回号如第一二○回，已解析数值并规范title），冒号后回目对句置sub。无问号或囗缺字；8个混于字间的PUA排版空格类私有区字符已剔除，文句连贯。",
    "url": "https://www.gutenberg.org/ebooks/23950"
  },
  "xiyouji": {
    "note": "Project Gutenberg #23962 公版古籍底本。底本一百回本，第一回至第一百回严格连续100回（原书混用第一〇回、第一七回、第一〇〇回等逐位数字回号，已统一规范title为第一回至第一百回），对句置sub。正文72处半角问号已逐一核查上下文（前后12字以上）：71处为古籍缺字（如木筏、崔珏、𫖯首等），均1:1替换为□（共71处□）；另1处在「勾当?何为稀罕」中系句内半角问号而非缺字或英文夹注，已规范为全角「？」。全文无英文句内问号或成段乱码，无囗或PUA残留。",
    "url": "https://www.gutenberg.org/ebooks/23962"
  },
  "rulin-waishi": {
    "note": "汉典《儒林外史》公版古籍底本（.txt），五十五回本全，繁转简，每回独立成章。",
    "url": null
  },
  "fengshen-yanyi": {
    "note": "汉典《封神演义》公版古籍底本（.txt），一百回本全，繁转简，每回独立成章。",
    "url": null
  },
  "yushi-mingyan": {
    "note": "汉典“三言”公版古籍底本（.txt）四十卷全，繁转简，卷题作章名、篇名作副题。",
    "url": null
  },
  "jingshi-tongyan": {
    "note": "汉典“三言”公版古籍底本（.txt）四十卷全，繁转简，卷题作章名、篇名作副题。",
    "url": null
  },
  "xingshi-hengyan": {
    "note": "汉典公版古籍底本（.txt）四十卷全，繁转简；底本题名“醒世恒言”（“恒”为避清讳字），照底本保留，搜索亦兼容通行写法“醒世恒言”。",
    "url": null
  },
  "chuke-paian": {
    "note": "汉典公版古籍底本（.txt）。底本文件实缺卷二十三（卷二十二与卷二十四各自独立完整），故实收 39 卷而非全 40 卷，章名保留底本原卷号直至第四十卷；繁转简。",
    "url": null
  },
  "erke-paian": {
    "note": "汉典公版古籍底本（.txt）四十卷全（末卷为附收杂剧《宋公明闹元宵》，内文戏曲曲牌标记【】属原文），繁转简。",
    "url": null
  },
  "measure-for-measure": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "much-ado-about-nothing": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "the-winters-tale": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "a-midsummer-nights-dream": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "king-john": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "the-taming-of-the-shrew": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。序幕加五幕共六章。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "henry-iv-part-1": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "henry-iv-part-2": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "henry-v": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "henry-vi-part-1": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "henry-vi-part-2": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "henry-vi-part-3": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "henry-viii": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "king-lear": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "cymbeline": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "macbeth": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "alls-well-that-ends-well": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "as-you-like-it": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "coriolanus": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "pericles": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "titus-andronicus": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "loves-labours-lost": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "troilus-and-cressida": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "richard-ii": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "richard-iii": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "twelfth-night": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "othello": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "the-merry-wives-of-windsor": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "timon-of-athens": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "julius-caesar": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "the-comedy-of-errors": {
    "note": "朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。",
    "url": null
  },
  "sherlock-adventures": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/1661"
  },
  "walden": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/205"
  },
  "jekyll-and-hyde": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/43"
  },
  "emerson-essays-1": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/2944"
  },
  "meditations": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/2680"
  },
  "chekhov-stories": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/1732"
  },
  "grimm-fairy-tales": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/2591"
  },
  "importance-of-being-earnest": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/844"
  },
  "lady-windermeres-fan": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/790"
  },
  "an-ideal-husband": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/885"
  },
  "a-woman-of-no-importance": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/854"
  },
  "the-time-machine": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/35"
  },
  "the-war-of-the-worlds": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/36"
  },
  "tom-sawyer": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/74"
  },
  "huckleberry-finn": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/76"
  },
  "frankenstein": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/84"
  },
  "a-tale-of-two-cities": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/98"
  },
  "persuasion": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/105"
  },
  "emma": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/158"
  },
  "sense-and-sensibility": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/161"
  },
  "the-secret-garden": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/113"
  },
  "treasure-island": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/120"
  },
  "the-call-of-the-wild": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/215"
  },
  "white-fang": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/910"
  },
  "a-study-in-scarlet": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/244"
  },
  "hound-of-the-baskervilles": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/2852"
  },
  "dracula": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/345"
  },
  "silas-marner": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/550"
  },
  "utilitarianism": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/11224"
  },
  "on-liberty": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/34901"
  },
  "the-republic": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/1497"
  },
  "crime-and-punishment": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/2554"
  },
  "anna-karenina": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/1399"
  },
  "around-the-world-in-80-days": {
    "note": "undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used.",
    "url": "https://www.gutenberg.org/ebooks/103"
  }
})
