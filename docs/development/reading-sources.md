# 围炉（/reading/）书目与文本来源说明

本文件记录「围炉」24 部公版名著的来源、版权依据与本地数据生成方式。

- 生成脚本：`node scripts/reading/build-books.mjs`（仅本地离线整理用，CI 构建直接读取已提交到 `public/reading-data/` 的静态 JSON，不发起任何网络取书请求）。
- 原始文本不入库，统一放在本地 `sources/raw/`（可用环境变量 `READING_SOURCES` 覆盖）。
- 生成时强制断言：章节数、字数下限、无日文假名残留、无私用区字符（PUA）、无注释编号 `〔n〕` 残留、无网站水印残留。
- 繁简统一：繁体底本经 OpenCC `t2s` 转换；版权/公版信息清理：删除 1981 年《鲁迅全集》编者注释与原刊说明、网络电子书站的广告行、Gutenberg 版权头尾与出版商尾注、老舍《骆驼祥子》脚注行。

## 24 部书目与公版权属

| 书架 | 书名 | 作者 / 译者 | 年份 | 公版依据 | 来源 |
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
| zh-trans | 哈姆雷特 | 威廉·莎士比亚 / 朱生豪 译 | 约 1601 | 莎士比亚原著（约 1601）；朱生豪译本（朱生豪 1944 年逝世，已过逝世后 50 年保护期，译者身份公版）。 | undefined |
| zh-trans | 罗密欧与朱丽叶 | 威廉·莎士比亚 / 朱生豪 译 | 约 1595 | 莎士比亚原著（约 1595）；朱生豪译本（译者 1944 年逝世，公版）。 | undefined |
| zh-trans | 威尼斯商人 | 威廉·莎士比亚 / 朱生豪 译 | 约 1596 | 莎士比亚原著（约 1596）；朱生豪译本（译者 1944 年逝世，公版）。 | undefined |
| zh-classic | 唐诗三百首 | 蘅塘退士 编 | 1763 | 蘅塘退士 1763 年编选；正文据 Project Gutenberg #52323（公版古籍文本）校订并转为简体。 | https://www.gutenberg.org/ebooks/52323 |
| zh-classic | 宋词三百首 | 上彊村民 编 | 1924 | 据上彊村民《宋词三百首》通行选本体系辑录 280 阕（词作均为宋代公版作品，文本据 chinese-poetry 开源词集整理）。 | undefined |
| zh-classic | 红楼梦 | 曹雪芹 | 1791 | 曹雪芹原著一百二十回程甲本系统通行本，公有领域古籍文本。 | https://github.com/shjwudp/shu |
| en-classic | A Christmas Carol | Charles Dickens | 1841 | Charles Dickens, 1841. Public domain text from Project Gutenberg ebook #46. | https://www.gutenberg.org/ebooks/46 |
| en-classic | Pride and Prejudice | Jane Austen | 1813 | Jane Austen, 1813. Public domain text from Project Gutenberg ebook #1342. | https://www.gutenberg.org/ebooks/1342 |
| en-classic | Jane Eyre | Charlotte Brontë | 1847 | Charlotte Brontë, 1847. Public domain text from Project Gutenberg ebook #1260. | https://www.gutenberg.org/ebooks/1260 |
| en-classic | Wuthering Heights | Emily Brontë | 1847 | Emily Brontë, 1847. Public domain text from Project Gutenberg ebook #768. | https://www.gutenberg.org/ebooks/768 |
| en-classic | Alice’s Adventures in Wonderland | Lewis Carroll | 1865 | Lewis Carroll, 1865. Public domain text from Project Gutenberg ebook #11. | https://www.gutenberg.org/ebooks/11 |
| en-classic | The Picture of Dorian Gray | Oscar Wilde | 1890 | Oscar Wilde, 1890. Public domain text from Project Gutenberg ebook #174. | https://www.gutenberg.org/ebooks/174 |
| en-classic | The Happy Prince, and Other Tales | Oscar Wilde | 1888 | Oscar Wilde, 1888. Public domain text from Project Gutenberg ebook #902 (The Happy Prince, and Other Tales). | https://www.gutenberg.org/ebooks/902 |
| en-classic | The Great Gatsby | F. Scott Fitzgerald | 1925 | F. Scott Fitzgerald, 1925. Published 1925, entered US public domain on 1 Jan 2021. Text from Project Gutenberg ebook #64317. | https://www.gutenberg.org/ebooks/64317 |
| en-classic | Anne of Green Gables | L. M. Montgomery | 1908 | L. M. Montgomery, 1908. Published 1908, public domain worldwide (author died 1942). Text from Project Gutenberg ebook #45. | https://www.gutenberg.org/ebooks/45 |

## 明确拒用的文本

- 傅雷译《欧也妮·葛朗台》（傅雷 1966 年逝世，1981 年《傅雷译文集》底本相关当代整理/译本仍存在版权争议，且所找到文本为袁树仁当代译本）→ 改用莎士比亚朱生豪译本补足翻译书架。
- 萧红《呼兰河传》某电子底本混入骆宾基 1946 年序文（骆宾基 1994 年逝世，未过保护期）→ 不采用该书。
- 1981 年版《鲁迅全集》编者注（注释整理者享有汇编/注释版权）→ 全部剥离，只留鲁迅原文与鲁迅本人写的小引/序言。
- 骆宾基序、《傅雷家书》、当代译本、微信读书书评摘要等均拒绝入库。
