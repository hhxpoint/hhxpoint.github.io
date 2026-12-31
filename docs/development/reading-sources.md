# 围炉（/reading/）书目与文本来源说明

本文件记录「围炉」共 146 部公版名著的来源、版权依据与本地数据生成方式。

- 生成脚本：`node scripts/reading/build-books.mjs`（仅本地离线整理用，CI 构建直接读取已提交到 `public/reading-data/` 的静态 JSON，不发起任何网络取书请求）。
- 原始文本不入库，统一放在本地 `sources/raw/`（可用环境变量 `READING_SOURCES` 覆盖）。
- 生成时强制断言：章节数、字数下限、无日文假名残留、无私用区字符（PUA）、无注释编号 `〔n〕` 残留、无「作者原注」「（原刊」及网站水印残留；中文书另强制断言无注音符号 `ㄅ-ㄹ` 与「译注：/【语译】/【注释】/【译文】」标签残留。
- 繁简统一：繁体底本经 OpenCC `t2s` 转换。底本电子文本缺字以 `?` 或 `囗` 表示者，统一规范为 `□` 如实存缺，不臆造补字。
- 删注原则：现代整理者的注释、语译、前言、赏析、篇末注码（含 1981 年《鲁迅全集》编者注、现代《庄子》语译与注释、现代英文译序等）一律剥离，只保留作者/译者本人的正文与自序。古代已入公版的原文评点仅在底本清晰时保留并在表内注明。
- 朱生豪译本（译者 1944 年逝世）与鲁迅（1936 年逝世）、柔石（1931 年逝世）、许地山（1941 年逝世）、老舍（1966 年逝世）等已过著作权保护期的作者作品属公有领域；英文底本均取自 Project Gutenberg 公版电子书，并剔除其版权头尾与插图说明。

## 全部书目与公版权属

| 书架 | 书名 | 作者 / 译者 | 年份 | 底本与删注说明 | 来源 |
|---|---|---|---|---|---|
| zh-modern | 呐喊 | 鲁迅 | 1923 | 鲁迅 1923 年小说集（1923 年初版 15 篇），正文据 Project Gutenberg #27166 与公共底本校订；鲁迅 1936 年逝世，已过著作权保护期。 | https://www.gutenberg.org/ebooks/27166 |
| zh-modern | 彷徨 | 鲁迅 | 1926 | 鲁迅 1926 年小说集，11 篇全本。鲁迅 1936 年逝世，已进入公有领域。 | https://github.com/Ac-heron/luxun |
| zh-modern | 朝花夕拾 | 鲁迅 | 1928 | 鲁迅散文集，1928 年初版 10 篇加小引、后记共 12 篇。鲁迅 1936 年逝世，已进入公有领域。 | https://github.com/Ac-heron/luxun |
| zh-modern | 野草 | 鲁迅 | 1927 | 鲁迅散文诗集，1927 年北新书局初版。题辞、英文译本序与 23 篇散文诗全收。鲁迅 1936 年逝世，已进入公有领域。 | https://github.com/Ac-heron/luxun |
| zh-modern | 故事新编 | 鲁迅 | 1936 | 鲁迅 1936 年历史小说集，8 篇加序言全收。鲁迅 1936 年逝世，已进入公有领域。 | https://github.com/Ac-heron/luxun |
| zh-modern | 骆驼祥子 | 老舍 | 1936 | 老舍 1936–1937 年连载长篇小说。老舍 1966 年逝世，按中国著作权法逝世后 50 年（2016 年底届满），文本已进入公有领域；所据为其 1936 年小说正文及作者自序。 | https://www.gutenberg.org/ |
| zh-modern | 欧游杂记 | 朱自清 | 1934 | 朱自清 1934 年游记集，10 篇全本。朱自清 1948 年逝世，已进入公有领域。文本据 Project Gutenberg #24110 繁简转换并校订。 | https://www.gutenberg.org/ebooks/24110 |
| zh-modern | 沉沦 | 郁达夫 | 1921 | 郁达夫 1921 年小说集同名首篇，郁达夫 1945 年逝世，已进入公有领域。文本据 Project Gutenberg #27636 校订。 | https://www.gutenberg.org/ebooks/27636 |
| zh-modern | 猛虎集 | 徐志摩 | 1931 | 徐志摩 1931 年诗集，序文与 41 首诗全收。徐志摩 1931 年逝世，已进入公有领域。 | https://github.com/shjwudp/shu |
| zh-trans | 哈姆雷特 | 威廉·莎士比亚 / 朱生豪 译 | 约 1601 | 莎士比亚原著（约 1601）；朱生豪译本（朱生豪 1944 年逝世，已过逝世后 50 年保护期，译者身份公版）。 | 本地公版底本 |
| zh-trans | 罗密欧与朱丽叶 | 威廉·莎士比亚 / 朱生豪 译 | 约 1595 | 莎士比亚原著（约 1595）；朱生豪译本（译者 1944 年逝世，公版）。 | 本地公版底本 |
| zh-trans | 威尼斯商人 | 威廉·莎士比亚 / 朱生豪 译 | 约 1596 | 莎士比亚原著（约 1596）；朱生豪译本（译者 1944 年逝世，公版）。 | 本地公版底本 |
| zh-poetry | 唐诗三百首 | 蘅塘退士 编 | 1763 | 蘅塘退士 1763 年编选；正文据 Project Gutenberg #52323（公版古籍文本）校订并转为简体。 | https://www.gutenberg.org/ebooks/52323 |
| zh-poetry | 宋词三百首 | 上彊村民 编 | 1924 | 据上彊村民《宋词三百首》通行选本体系辑录 280 阕（词作均为宋代公版作品，文本据 chinese-poetry 开源词集整理）。 | 本地公版底本 |
| zh-classic | 红楼梦 | 曹雪芹 | 1791 | 曹雪芹原著一百二十回程甲本系统通行本，公有领域古籍文本（chinese-poetry 公版库底本）。底本 39 处缺字符号“?”统一规范为“□”如实存缺；底本 11 处将“丫（鬟）/幺（骰牌幺、小幺儿）”误植为注音符号“ㄚ/ㄠ”的字形错讹已据上下文正字校改，其余字句照底本。 | https://github.com/shjwudp/shu |
| en-classic | A Christmas Carol | Charles Dickens | 1841 | Charles Dickens, 1841. Public domain text from Project Gutenberg ebook #46. | https://www.gutenberg.org/ebooks/46 |
| en-classic | Pride and Prejudice | Jane Austen | 1813 | Jane Austen, 1813. Public domain text from Project Gutenberg ebook #1342. | https://www.gutenberg.org/ebooks/1342 |
| en-classic | Jane Eyre | Charlotte Brontë | 1847 | Charlotte Brontë, 1847. Public domain text from Project Gutenberg ebook #1260. | https://www.gutenberg.org/ebooks/1260 |
| en-classic | Wuthering Heights | Emily Brontë | 1847 | Emily Brontë, 1847. Public domain text from Project Gutenberg ebook #768. | https://www.gutenberg.org/ebooks/768 |
| en-classic | Alice’s Adventures in Wonderland | Lewis Carroll | 1865 | Lewis Carroll, 1865. Public domain text from Project Gutenberg ebook #11. | https://www.gutenberg.org/ebooks/11 |
| en-classic | The Picture of Dorian Gray | Oscar Wilde | 1890 | Oscar Wilde, 1890. Public domain text from Project Gutenberg ebook #174. | https://www.gutenberg.org/ebooks/174 |
| en-classic | The Happy Prince, and Other Tales | Oscar Wilde | 1888 | Oscar Wilde, 1888. Public domain text from Project Gutenberg ebook #902 (The Happy Prince, and Other Tales). | https://www.gutenberg.org/ebooks/902 |
| en-classic | The Great Gatsby | F. Scott Fitzgerald | 1925 | F. Scott Fitzgerald, 1925. Published 1925, entered US public domain on 1 Jan 2021. Text from Project Gutenberg ebook #64317. | https://www.gutenberg.org/ebooks/64317 |
| en-classic | Anne of Green Gables | L. M. Montgomery | 1908 | L. M. Montgomery, 1908. Published 1908, public domain worldwide (author died 1942). Text from Project Gutenberg ebook #45. | https://www.gutenberg.org/ebooks/45 |
| zh-think | 论语 | 孔子弟子及再传弟子 辑录 | 春秋末期 | 通行本《论语》二十篇全，纯经文。底本为汉典古籍《论语》HTML，仅取正文段落，无现代注释或语译混入。 | 本地公版底本 |
| zh-think | 孟子 | 孟轲 | 战国 | 《孟子》七篇各分上下共十四篇全，纯经文。底本为汉典古籍《孟子》HTML，无现代注释或语译混入。 | 本地公版底本 |
| zh-think | 荀子 | 荀况 | 战国 | 《荀子》三十二篇全，纯经文。底本为汉典古籍《荀子》HTML，仅取经文段落。 | 本地公版底本 |
| zh-think | 墨子 | 墨翟及弟子 | 战国 | 《墨子》底本实存五十一篇（原七十一篇，阙二十篇底本不存，不补写）。底本为汉典古籍《墨子》HTML，仅取经文段落。 | 本地公版底本 |
| zh-think | 孙子兵法 | 孙武 | 春秋末期 | 《孙子》十三篇全，纯经文。底本为汉典古籍《孙子》HTML。 | 本地公版底本 |
| zh-think | 礼记 | 戴圣 编 | 西汉 | 《礼记》郑玄注本系统通行四十九篇全，纯经文。底本为汉典古籍《礼记》HTML。 | 本地公版底本 |
| zh-think | 庄子 | 庄周 | 战国 | 《庄子》三十三篇全（内篇七、外篇十五、杂篇十一）。底本为汉典古籍《庄子》HTML；只取经文段落，剥除段末注号，剔除古注及现代语译、注释段落。 | 本地公版底本 |
| zh-think | 尚书 | 上古至周代史官 汇编 | 先秦 | 《尚书》五十八篇正文及《尚书序》（兼收百篇书序）共五十九章。底本为汉典古籍《尚书》HTML，剔除篇前小序与现代说明段，仅留经文。 | 本地公版底本 |
| zh-think | 左传 | 相传左丘明 撰 | 春秋 | 《左传》自隐公元年至哀公二十七年共二百五十五年传文全，按十二公分十二章。底本为汉典古籍《左传》HTML，剥除卦象内嵌图片等标签，不附现代译注。 | 本地公版底本 |
| zh-poetry | 诗经 | 周代无名氏 歌咏 | 周代 | 《诗经》三十卷，底本实标 303 个正诗题（南陔、白华、华黍、由庚、崇丘、由仪六首笙诗底本标「今佚」未立正诗题，故篇数与通行 305 题口径相差此六首，如实存 303 题不补诗）。底本为汉典古籍《诗经》HTML，按边界状态提取：每题仅取诗题后连续无 class 的纯诗句段，遇毛诗小序、章句统计、语译、注释、注音或括号 span 段即截止该首正文，彻底剥离现代语译、注音与注释。 | 本地公版底本 |
| zh-poetry | 楚辞 | 屈原、宋玉等 | 战国 | 《楚辞》六十五篇全（原十七大类合并为十二章：离骚、九歌、天问、九章等）。底本为 chinese-poetry 开源公版古籍库楚辞 JSON，转为简体，不附现代注释。 | https://github.com/chinese-poetry/chinese-poetry |
| zh-poetry | 幽梦影 | 张潮 | 1696 | 张潮《幽梦影》219 则全，并保留底本所附曹秋岳、张竹坡、余淡心等清代文人评语（皆清代公版作品，个别底本刻字讹误照底本保留）。底本为 chinese-poetry 开源库 JSON，分为六辑。 | https://github.com/chinese-poetry/chinese-poetry |
| zh-classic | 聊斋志异 | 蒲松龄 | 约 1740 | 《聊斋志异》汉典底本自序一篇加正文 498 篇（前 24 辑各 20 篇、末辑 18 篇），按辑分为 25 章加自序共 26 章。公有领域古籍文本，转为简体，辑内同名篇目加序号区分。 | 本地公版底本 |
| zh-modern | 热风 | 鲁迅 | 1925 | 鲁迅 1925 年杂文集《热风》全 42 篇（题记按写作时间置前，其余按发表日期排序）。鲁迅 1936 年逝世，已进入公有领域。底本清理了文后注区、注码与原刊括注，极个别底本缺字以圆括号标示。 | https://github.com/Ac-heron/luxun |
| zh-modern | 坟 | 鲁迅 | 1927 | 鲁迅杂文集《坟》非附录部分 20 篇全。鲁迅 1936 年逝世，已进入公有领域。底本剔除现代编者文后注与原刊说明，仅留鲁迅正文、题记及自署日期。 | https://github.com/Ac-heron/luxun |
| zh-modern | 华盖集 | 鲁迅 | 1926 | 鲁迅《华盖集》33 篇全。鲁迅 1936 年逝世，已进入公有领域。剔除文后注与原刊注，仅留正文与题记。 | https://github.com/Ac-heron/luxun |
| zh-modern | 华盖集续编 | 鲁迅 | 1927 | 鲁迅《华盖集续编》28 篇全。鲁迅 1936 年逝世，已进入公有领域。剔除文后注与原刊注。 | https://github.com/Ac-heron/luxun |
| zh-modern | 而已集 | 鲁迅 | 1928 | 鲁迅《而已集》底本 30 篇中收 29 篇：篇目《略谈香港》因底本粤语引文成段录入乱码不补、不凑字，如实剔除；其余 29 篇全。鲁迅 1936 年逝世，公版。 | https://github.com/Ac-heron/luxun |
| zh-modern | 三闲集 | 鲁迅 | 1932 | 鲁迅《三闲集》底本 34 篇中收 33 篇：《〈小彼得〉译本序》因底本末段严重乱码剔除；其余 33 篇全。鲁迅 1936 年逝世，公版。 | https://github.com/Ac-heron/luxun |
| zh-modern | 二心集 | 鲁迅 | 1932 | 鲁迅《二心集》底本 39 篇中收 36 篇：《〈艺术论〉译本序》《上海文艺之一瞥》《现代电影与有产阶级》三篇因底本严重乱码或夹入页眉注文剔除；其余 36 篇全。鲁迅 1936 年逝世，公版。 | https://github.com/Ac-heron/luxun |
| zh-modern | 二月 | 柔石 | 1929 | 柔石中篇小说《二月》二十四章全。柔石 1931 年逝世，已过著作权保护期，作品属公有领域。 | 本地公版底本 |
| zh-modern | 空山灵雨 | 许地山 | 1925 | 许地山《空山灵雨》散文小品集。许地山 1941 年逝世，已过保护期。底本 57 块中，末尾《造成伟大民族的条件》《民国一世》《礼俗与民生》《国粹与国学》四篇系后期讲演与论文混入本集，已剔除；其余 53 篇按原序分五辑收录。 | 本地公版底本 |
| zh-think | 列子 | 列御寇（传） | 战国 | Project Gutenberg 公版古籍文本（底本 #7341）。收正集八卷正文，剔除底本制作信息行，底本句读圆点规范为句号。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/7341 |
| zh-think | 梦溪笔谈 | 沈括 | 1088 | Project Gutenberg 公版古籍文本（底本 #27292）。正集二十六卷（不含补笔谈、续笔谈），按段首缩进分段，私有区字符已剔除，底本原有 14 处“□”缺字符保留。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/27292 |
| zh-poetry | 古文观止 | 吴楚材、吴调侯 编 | 1695 | Project Gutenberg 公版古籍文本（底本 #25225）。收卷一至卷十二实际通行 222 篇（底本后附附录 A、附录 B 不收），出处单列 q 块，残留注码已剥除。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/25225 |
| zh-poetry | 菜根谭 | 洪应明 | 约 1590 | Project Gutenberg 公版古籍文本（底本 #24050）。底本原始空行分段 230 块（含制作信息块），剔制作行与书名作者行后实收正文 227 则（底本无自序），按 57/57/57/56 分四辑。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/24050 |
| zh-poetry | 围炉夜话 | 王永彬 | 1854 | Project Gutenberg 公版古籍文本（底本 #25421）。底本原始 226 个空行块剔制作信息块与书名作者行后，自序正文与落款单独成第 1 章，余下 222 则分四辑收录。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/25421 |
| zh-poetry | 陶庵梦忆 | 张岱 | 约 1647 | Project Gutenberg 公版古籍文本（底本 #25401）。底本实收 108 篇（含自序，少于通行八卷本全目，照底本如实收录不臆补），分八辑收录，粘连篇名已校订。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/25401 |
| zh-poetry | 西湖梦寻 | 张岱 | 约 1697 | Project Gutenberg 公版古籍文本（底本 #27165）。实收自序及正文 72 篇（含西湖总记——明圣二湖），自序收入第 1 辑共 5 辑，行内页眉字样已剔除，缺字以“□”标示。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/27165 |
| zh-classic | 琵琶记 | 高明 | 约 1355 | Project Gutenberg 公版古籍文本（底本 #25246）。四十二出全本，11 处私有区字符已剔除，曲牌科介与唱词说白按底本自然段保留。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/25246 |
| zh-classic | 牡丹亭 | 汤显祖 | 1598 | Project Gutenberg 公版古籍文本（底本 #23849）。五十五出。底本本身有删节残缺（第 11、13、15、38 出仅余下场诗等短段，单出最短 41 字），忠实保留底本文字不补；第 40 出与第 39 出底本行序颠倒已按出号复原，第 34 出缺目据通行本补“诇药”、第 52 出重题“榜下”正为“索元”，缺字以“□”标示。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/23849 |
| zh-classic | 窦娥冤 | 关汉卿 | 约 1290 | Project Gutenberg 公版古籍文本（底本 #52276）。收楔子及第一至第四折共 5 章，独立科介提示行作 q 块、唱词道白作正文段落，底本 1 处“□”保留。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/52276 |
| zh-think | 道德经 | 老子 | 前 6 世纪 | Project Gutenberg 公版古籍文本（底本 #7337）。收底本八十一章，按道经第 1–37 章、德经第 38–81 章分 2 章，章序作小标题并设目录子项，剥除章间卷次提示行。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/7337 |
| zh-think | 世说新语 | 刘义庆 编 | 约 430 | Project Gutenberg 公版古籍文本（底本 #24047）。从《德行第一》正文起收通行 36 门，跳过卷首序目；底本异体字门名已规范，阿拉伯条目序号删去；底本不夹刘孝标注，无现代译注。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/24047 |
| zh-poetry | 文心雕龙 | 刘勰 | 约 501 | Project Gutenberg 公版古籍文本（底本 #23822）。收通行 50 篇原文，无现代注释段混入；第 15 篇底本题作“谐”据通行补“隐”字、第 32 篇“熔裁”正为“镕裁”，6 处“□”缺字保留。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/23822 |
| zh-poetry | 浮生六记 | 沈复 | 约 1808 | Project Gutenberg 公版古籍文本（底本 #25192）。通行四卷本（后二卷《中山记历》《养生记道》系托名伪作，不录），底本硬折行已按满行与短行恢复段落。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/25192 |
| zh-poetry | 人间词话 | 王国维 | 1908 | Project Gutenberg 公版古籍文本（底本 #24112）。跳过卷首现代作者简介，核对底本 64 则序号分 4 辑各 16 则，剥除各则后附引文出处与校勘注释段及行内注码，只留王国维词话原文与末则落款。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/24112 |
| zh-think | 商君书 | 商鞅（及后学） | 前 3 世纪 | Project Gutenberg 公版古籍文本（底本 #23833）。底本尖括号篇名共 26 目，正文无现代注译；实收正文 24 篇每篇一章，《刑约》《御盗》底本仅存“佚”字属文阙篇目，不作残章收录。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/23833 |
| zh-think | 天工开物 | 宋应星 | 1637 | Project Gutenberg 公版古籍文本（底本 #25273）。自序加十八篇共 19 章，第六篇底本仅题“甘嗜”未标篇次已补为“甘嗜第六”；正文无现代注译，小节短题作目录子标题。 底本公有领域，繁简及标点按底本规范整理。 | https://www.gutenberg.org/ebooks/25273 |
| zh-classic | 隋唐演义 | 褚人获 | 1700 | Project Gutenberg #23835 公版古籍底本。底本一百回本，正文第一回至第一百回连续完整（100回，严格连续数值1至100，剔除越界回目候选）；底本囗缺字90处已转为□，无半角问号缺字。 | https://www.gutenberg.org/ebooks/23835 |
| zh-classic | 儿女英雄传 | 文康 | 约 1878 | Project Gutenberg #25327 公版古籍底本。底本含缘起首回与第一回至第四十回，共41章连续完整；首章title为缘起首回。正文半角问号缺字4处经上下文核对均为缺字，已替换为□。 | https://www.gutenberg.org/ebooks/25327 |
| zh-classic | 老残游记 | 刘鹗 | 1903 | Project Gutenberg #25124 公版古籍底本。底本正集第一回至第二十回，连续20回（续集未含）；原囗81处与半角问号缺字2处均已转为□（共83处□），另剔除PUA私有区字符1个。 | https://www.gutenberg.org/ebooks/25124 |
| zh-classic | 孽海花 | 曾朴 | 1905 | Project Gutenberg #25128 公版古籍底本。初刊三十五回本（第一回至第三十五回严格连续35回）；半角问号缺字68处（含连续双缺按1:1逐字对应）均已转为□，连同底本原有10处□，正文共78处□标缺。 | https://www.gutenberg.org/ebooks/25128 |
| zh-classic | 二十年目睹之怪现状 | 吴趼人 | 1910 | Project Gutenberg #24099 公版古籍底本。底本一百零八回本，第一回至第一百零八回连续完整108回（回号含逐位数字写法如第一○六回，已解析数值并统一规范title汉字数字）；第一回回目后“楔子”字样置于sub。底本原有□2处照录，无问号或囗缺字。 | https://www.gutenberg.org/ebooks/24099 |
| zh-classic | 子不语 | 袁枚 | 1788 | Project Gutenberg #25245 公版古籍底本。正集二十四卷（续集未收）：第一卷至第二十四卷严格连续24卷，每卷含若干故事条目；卷前自序与分隔横线未并入，sub取该卷首则故事短篇名。无问号或囗缺字。 | https://www.gutenberg.org/ebooks/25245 |
| zh-classic | 搜神记 | 干宝 | 约 350 | Project Gutenberg #25362 公版古籍底本。底本二十卷本，第一卷至第二十卷严格连续20卷，每卷包含若干故事条目（条末古书出处括号属底本原有辑校内容照录）。已找到并删除唯一一处条内括号注文（注：中平当为中元……，系年号考订注），无独立注释段或注码残留；卷前自序未并入，无问号或囗缺字。 | https://www.gutenberg.org/ebooks/25362 |
| zh-classic | 阅微草堂笔记 | 纪昀 | 1800 | Project Gutenberg #23817 公版古籍底本。底本二十四卷（滦阳消夏录、如是我闻、槐西杂志、姑妄听之、滦阳续录五集），第一卷至第二十四卷严格连续24卷；title为规范卷号，sub为卷号后的子集名（如滦阳消夏录一）。卷前诸序未混入，无问号或囗缺字；第九卷照录底本行内小注1处（原注：客问镇肉事…出《梦溪笔谈》）。 | https://www.gutenberg.org/ebooks/23817 |
| zh-classic | 水浒传 | 施耐庵 | 明代 | Project Gutenberg #23863 公版古籍底本。七十回本（金圣叹评点本系统的正文，不含评语；楔子加第一回至第七十回共71章连续，70回为卢俊义惊恶梦结局）。抽查第1回、第10回及全书括号文本：第1、10回括号均为0处，全书仅5处普通叙事小括号（如交代地名或前情复述），无（妙）类金圣叹短评夹注；底本原有PUA私有区排版字符12个已按规则剔除（位于折行处，剔除后文句连贯），无问号或囗缺字。 | https://www.gutenberg.org/ebooks/23863 |
| zh-classic | 三国演义 | 罗贯中 | 明代 | Project Gutenberg #23950 公版古籍底本。底本一百二十回本，正文第一回至第一百二十回严格连续120回（源文含逐位数字回号如第一二○回，已解析数值并规范title），冒号后回目对句置sub。无问号或囗缺字；8个混于字间的PUA排版空格类私有区字符已剔除，文句连贯。 | https://www.gutenberg.org/ebooks/23950 |
| zh-classic | 西游记 | 吴承恩 | 明代 | Project Gutenberg #23962 公版古籍底本。底本一百回本，第一回至第一百回严格连续100回（原书混用第一〇回、第一七回、第一〇〇回等逐位数字回号，已统一规范title为第一回至第一百回），对句置sub。正文72处半角问号已逐一核查上下文（前后12字以上）：71处为古籍缺字（如木筏、崔珏、𫖯首等），均1:1替换为□（共71处□）；另1处在「勾当?何为稀罕」中系句内半角问号而非缺字或英文夹注，已规范为全角「？」。全文无英文句内问号或成段乱码，无囗或PUA残留。 | https://www.gutenberg.org/ebooks/23962 |
| zh-classic | 儒林外史 | 吴敬梓 | 1750 | 汉典《儒林外史》公版古籍底本（.txt），五十五回本全，繁转简，每回独立成章。 | 本地公版底本 |
| zh-classic | 封神演义 | 许仲琳（传） | 明代 | 汉典《封神演义》公版古籍底本（.txt），一百回本全，繁转简，每回独立成章。 | 本地公版底本 |
| zh-classic | 喻世明言 | 冯梦龙 编 | 1621 | 汉典“三言”公版古籍底本（.txt）四十卷全，繁转简，卷题作章名、篇名作副题。 | 本地公版底本 |
| zh-classic | 警世通言 | 冯梦龙 编 | 1624 | 汉典“三言”公版古籍底本（.txt）四十卷全，繁转简，卷题作章名、篇名作副题。 | 本地公版底本 |
| zh-classic | 醒世恒言 | 冯梦龙 编 | 1627 | 汉典公版古籍底本（.txt）四十卷全，繁转简；底本题名“醒世恒言”（“恒”为避清讳字），照底本保留，搜索亦兼容通行写法“醒世恒言”。 | 本地公版底本 |
| zh-classic | 初刻拍案惊奇 | 凌濛初 | 1628 | 汉典公版古籍底本（.txt）。底本文件实缺卷二十三（卷二十二与卷二十四各自独立完整），故实收 39 卷而非全 40 卷，章名保留底本原卷号直至第四十卷；繁转简。 | 本地公版底本 |
| zh-classic | 二刻拍案惊奇 | 凌濛初 | 1632 | 汉典公版古籍底本（.txt）四十卷全（末卷为附收杂剧《宋公明闹元宵》，内文戏曲曲牌标记【】属原文），繁转简。 | 本地公版底本 |
| zh-trans | 一报还一报 | 威廉·莎士比亚 / 朱生豪 译 | 约 1604 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 无事生非 | 威廉·莎士比亚 / 朱生豪 译 | 约 1598 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 冬天的故事 | 威廉·莎士比亚 / 朱生豪 译 | 约 1610 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 仲夏夜之梦 | 威廉·莎士比亚 / 朱生豪 译 | 约 1595 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 约翰王 | 威廉·莎士比亚 / 朱生豪 译 | 约 1596 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 驯悍记 | 威廉·莎士比亚 / 朱生豪 译 | 约 1592 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。序幕加五幕共六章。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 亨利四世上篇 | 威廉·莎士比亚 / 朱生豪 译 | 约 1597 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 亨利四世下篇 | 威廉·莎士比亚 / 朱生豪 译 | 约 1598 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 亨利五世 | 威廉·莎士比亚 / 朱生豪 译 | 约 1599 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 亨利六世上篇 | 威廉·莎士比亚 / 朱生豪 译 | 约 1591 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 亨利六世中篇 | 威廉·莎士比亚 / 朱生豪 译 | 约 1591 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 亨利六世下篇 | 威廉·莎士比亚 / 朱生豪 译 | 约 1591 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 亨利八世 | 威廉·莎士比亚 / 朱生豪 译 | 约 1613 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 李尔王 | 威廉·莎士比亚 / 朱生豪 译 | 约 1606 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 辛白林 | 威廉·莎士比亚 / 朱生豪 译 | 约 1610 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 麦克白 | 威廉·莎士比亚 / 朱生豪 译 | 约 1606 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 终成眷属 | 威廉·莎士比亚 / 朱生豪 译 | 约 1604 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 皆大欢喜 | 威廉·莎士比亚 / 朱生豪 译 | 约 1599 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 科利奥兰纳斯 | 威廉·莎士比亚 / 朱生豪 译 | 约 1608 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 泰尔亲王配力克里斯 | 威廉·莎士比亚 / 朱生豪 译 | 约 1608 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 泰特斯安德洛尼克斯 | 威廉·莎士比亚 / 朱生豪 译 | 约 1592 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 爱的徒劳 | 威廉·莎士比亚 / 朱生豪 译 | 约 1595 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 特洛伊罗斯与克瑞西达 | 威廉·莎士比亚 / 朱生豪 译 | 约 1602 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 理查二世 | 威廉·莎士比亚 / 朱生豪 译 | 约 1595 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 理查三世 | 威廉·莎士比亚 / 朱生豪 译 | 约 1592 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 第十二夜 | 威廉·莎士比亚 / 朱生豪 译 | 约 1601 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 奥瑟罗 | 威廉·莎士比亚 / 朱生豪 译 | 约 1604 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 温莎的风流娘儿们 | 威廉·莎士比亚 / 朱生豪 译 | 约 1597 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 雅典的泰门 | 威廉·莎士比亚 / 朱生豪 译 | 约 1606 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 裘力斯凯撒 | 威廉·莎士比亚 / 朱生豪 译 | 约 1599 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| zh-trans | 错误的喜剧 | 威廉·莎士比亚 / 朱生豪 译 | 约 1594 | 朱生豪译本（译者 1944 年逝世，按中国著作权法逝世后 50 年保护期已于 1994 年底届满，译本属公有领域）；莎士比亚原著公版。五幕全本，按幕分章、按场设目录子项。 底本圈码注号、注区与电子书广告已剥离，曲直（舞台提示）与对白分行排版。 | 本地公版底本 |
| en-classic | The Adventures of Sherlock Holmes | Arthur Conan Doyle | 1892 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/1661 |
| en-classic | Walden | Henry David Thoreau | 1854 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/205 |
| en-classic | The Strange Case of Dr. Jekyll and Mr. Hyde | Robert Louis Stevenson | 1886 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/43 |
| en-classic | Essays, First Series | Ralph Waldo Emerson | 1841 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/2944 |
| en-classic | Meditations | Marcus Aurelius / George Long | 1862 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/2680 |
| en-classic | The Schoolmistress, and Other Stories | Anton Chekhov / Constance Garnett | 1919 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/1732 |
| en-classic | Grimms’ Fairy Tales | Jacob Grimm and Wilhelm Grimm / Edgar Taylor and Marian Edwardes | 1823 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/2591 |
| en-classic | The Importance of Being Earnest | Oscar Wilde | 1895 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/844 |
| en-classic | Lady Windermere’s Fan | Oscar Wilde | 1892 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/790 |
| en-classic | An Ideal Husband | Oscar Wilde | 1895 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/885 |
| en-classic | A Woman of No Importance | Oscar Wilde | 1893 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/854 |
| en-classic | The Time Machine | H. G. Wells | 1895 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/35 |
| en-classic | The War of the Worlds | H. G. Wells | 1898 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/36 |
| en-classic | The Adventures of Tom Sawyer | Mark Twain | 1876 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/74 |
| en-classic | Adventures of Huckleberry Finn | Mark Twain | 1884 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/76 |
| en-classic | Frankenstein | Mary Shelley | 1818 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/84 |
| en-classic | A Tale of Two Cities | Charles Dickens | 1859 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/98 |
| en-classic | Persuasion | Jane Austen | 1818 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/105 |
| en-classic | Emma | Jane Austen | 1815 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/158 |
| en-classic | Sense and Sensibility | Jane Austen | 1811 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/161 |
| en-classic | The Secret Garden | Frances Hodgson Burnett | 1911 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/113 |
| en-classic | Treasure Island | Robert Louis Stevenson | 1883 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/120 |
| en-classic | The Call of the Wild | Jack London | 1903 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/215 |
| en-classic | White Fang | Jack London | 1906 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/910 |
| en-classic | A Study in Scarlet | Arthur Conan Doyle | 1887 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/244 |
| en-classic | The Hound of the Baskervilles | Arthur Conan Doyle | 1902 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/2852 |
| en-classic | Dracula | Bram Stoker | 1897 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/345 |
| en-classic | Silas Marner | George Eliot | 1861 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/550 |
| en-classic | Utilitarianism | John Stuart Mill | 1863 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/11224 |
| en-classic | On Liberty | John Stuart Mill | 1859 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/34901 |
| en-classic | The Republic | Plato / Benjamin Jowett | 1871 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/1497 |
| en-classic | Crime and Punishment | Fyodor Dostoevsky / Constance Garnett | 1914 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/2554 |
| en-classic | Anna Karenina | Leo Tolstoy / Constance Garnett | 1901 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/1399 |
| en-classic | Around the World in Eighty Days | Jules Verne / George M. Towle | 1873 | undefined Public domain in the US (pre-1923 publication basis verified by Project Gutenberg); no modern copyrighted translation used. | https://www.gutenberg.org/ebooks/103 |

## 明确拒用的文本

- 傅雷译《欧也妮·葛朗台》及其他当代仍在保护期内的外文译本（傅雷 1966 年逝世）→ 不采用；外文经典只收公版原文或已过保护期的译本。
- 萧红《呼兰河传》某电子底本混入骆宾基 1946 年序文（骆宾基 1994 年逝世，未过保护期）→ 不采用。
- 1981 年版《鲁迅全集》编者注与原刊说明（注释整理者享有汇编/注释版权）→ 全部剥离，只留鲁迅原文与鲁迅本人写的小引/序言。
- 现代《庄子》陈鼓应、严灵峰等今注今译（style3 / style7 等带 class 段落）、《诗经》现代译注与篇前说明、王尔德剧本以外的现代编者导言（如《沉思录》现代英译导言）→ 一律剔除。
- 莎剧网络版中混入的非朱生豪译本（如《哈姆雷特――王子复仇记》他译本）、对白中内嵌英文校注或拉丁文校注无法剥离干净的剧目，以及幕场不全、首尾残缺、正文夹带电子书广告且无法清理的底本 → 整部不收录。
- 骆宾基序、《傅雷家书》、当代书评摘要、网站广告行与 Gutenberg 版权页眉页脚 → 全部拒绝入库。
