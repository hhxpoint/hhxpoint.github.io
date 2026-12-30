export interface VenueDossier {
  id: string
  abbr: string
  ccfKey: string
  groupZh: string
  latin: string
  motto: string
  position: string
  whatToRead: string
  tagNote: string
  pdfNote: string
  extraNote?: string
  home: string
  proceedingsLabel: string
  proceedingsUrl: string
  awardsLabel?: string
  awardsUrl?: string
  proceedingsPattern?: string
}

export const VENUE_GROUPS = [
  { key: 'ml', label: '机器学习与综合智能', ids: ['neurips', 'icml', 'iclr', 'aaai', 'ijcai'] },
  { key: 'cv', label: '计算机视觉', ids: ['cvpr', 'iccv', 'eccv'] },
  { key: 'nlp', label: '自然语言处理', ids: ['acl', 'emnlp', 'naacl'] },
  { key: 'dm', label: '数据挖掘、多媒体与图形学', ids: ['kdd', 'www', 'acmmm', 'siggraph'] }
] as const

export const VENUE_DOSSIERS: VenueDossier[] = [
  {
    id: 'neurips',
    abbr: 'NeurIPS',
    ccfKey: 'NeurIPS',
    groupZh: '机器学习与综合智能',
    latin: 'Tabula optimorum',
    motto: '全年神经网络方法论的集散地。',
    position: '与 ICML、ICLR 并称机器学习三大旗舰，覆盖表征学习、优化、概率建模、强化学习与 AI4Science。',
    whatToRead: '优先看 Spotlight / Oral 与 Outstanding Paper；想抓新方向，按 area 看 Efficient ML、Foundation Models 与 Robustness 聚类标题。',
    tagNote: 'Oral / Spotlight 取自官方虚拟日程与 proceedings 合并结果；Test of Time、Best Paper 仅按规范化题名精确挂靠已录用论文。2026 年主基线取自官方虚拟日程 Accept 条目（含 Spotlight/Oral 决策）。',
    pdfNote: '优先 arXiv 直读 PDF（免验证）；未上 arXiv 的走 proceedings.neurips.cc 官方 PDF，同样直开无门槛。',
    extraNote: '主会 proceedings 与虚拟日程合并；2018–2019 补 PaperCopilot 社区摘要。',
    home: 'https://neurips.cc/',
    proceedingsLabel: 'NeurIPS Proceedings',
    proceedingsUrl: 'https://proceedings.neurips.cc/paper_files/paper/2025',
    awardsLabel: '官方 Awards',
    awardsUrl: 'https://neurips.cc/virtual/2025/awards_detail'
  },
  {
    id: 'icml',
    abbr: 'ICML',
    ccfKey: 'ICML',
    groupZh: '机器学习与综合智能',
    latin: 'Institutio machinalis',
    motto: '理论、统计学习与大规模训练最密集的一册。',
    position: '机器学习理论与方法核心会场，PMLR 论文集公开、审稿流程稳定，优化与泛化理论文章占比高。',
    whatToRead: 'PMLR 官方分册页自带完整作者列表与摘要页；先看各年 Awards 列表中的 Outstanding Paper，再按关键词跟进方向。',
    tagNote: '基线全部来自 PMLR 官方分册（p 默认 Poster，由官方虚拟日程把 Oral / Spotlight 升级合并，绝不把 Poster 误标为 Oral）。2017–2019 补早期 PC 摘要。',
    pdfNote: '优先 arXiv 直读 PDF；未匹配 arXiv 的回退 PMLR 官方托管 PDF（proceedings.mlr.press / mlresearch），直开无验证。',
    home: 'https://icml.cc/',
    proceedingsLabel: 'PMLR Proceedings',
    proceedingsUrl: 'https://proceedings.mlr.press/',
    awardsLabel: '官方 Awards',
    awardsUrl: 'https://icml.cc/virtual/2025/awards_detail'
  },
  {
    id: 'iclr',
    abbr: 'ICLR',
    ccfKey: 'ICLR',
    groupZh: '机器学习与综合智能',
    latin: 'Repraesentatio doctrinalis',
    motto: '大模型时代风向标，评审意见完全公开。',
    position: 'CCF 第七版新晋 A 类。以 OpenReview 公开评审著称，表征学习、LLM、生成模型与智能体论文最密集。',
    whatToRead: '先筛 Oral 与 Outstanding Paper，再看 Notable Top 5%；每条目的 OpenReview 主页可直接读审稿意见与 rebuttal。',
    tagNote: 'CCF 第七版新入选 A 类（第六版未收录）。标签严格区分：Oral / Spotlight、Notable Top 5%（并入 Spotlight 并保留 pr 备注）与 Top 25%（保留 Poster，pr 标 Notable Top 25%）。社区列表里 status 为 Workshop / Reject / Withdraw / Desk Reject 的一律剔除。',
    pdfNote: 'ICLR 预印本大多在 arXiv：已映射的优先 arXiv 直读免验证；未映射的走 OpenReview 官方链接（偶有验证页）。',
    extraNote: '基线为 PaperCopilot 严格白名单筛选 + ICLR 官方虚拟日程交叉补 Oral/Top 5% 与摘要；2022–2026 奖项另核对 ICLR 官方博客。',
    home: 'https://iclr.cc/',
    proceedingsLabel: 'OpenReview ICLR',
    proceedingsUrl: 'https://openreview.net/group?id=ICLR.cc',
    awardsLabel: '官方 Awards',
    awardsUrl: 'https://iclr.cc/virtual/2025/awards_detail'
  },
  {
    id: 'cvpr',
    abbr: 'CVPR',
    ccfKey: 'CVPR',
    groupZh: '计算机视觉',
    latin: 'Visio artificiosa',
    motto: '计算机视觉最大规模的年度正刊级会议。',
    position: '视觉领域体量最大、工业界最关注的旗舰会议；三维视觉、多模态生成与视频理解新工作往往首发于此。',
    whatToRead: 'Best Paper / Best Student Paper / Honorable Mention 一年只有十余篇，适合直接精读；其余用 Highlight 或 Oral 收窄范围。',
    tagNote: 'Highlight 是 CVPR 官方入选等级（约占 10%–13%），记入报告类型 p=Highlight 而不冒充学术奖项；Best Paper、Best Student Paper 及两类 Honorable Mention 严格从 CVPR 官方新闻页抽取并挂靠 CVF 正式论文，不混入 Demo / AI Art 奖。',
    pdfNote: '优先 arXiv 直读 PDF；未匹配项提供 openaccess.thecvf.com 官方 PDF（直开无门槛）。',
    extraNote: 'CVPR 2018–2020 因老站不支持 day=all 参数，按官方会议日期逐日合并抓取。',
    home: 'https://cvpr.thecvf.com/',
    proceedingsLabel: 'CVF Open Access',
    proceedingsUrl: 'https://openaccess.thecvf.com/menu',
    awardsLabel: 'CVPR 2025 Awards',
    awardsUrl: 'https://cvpr.thecvf.com/Conferences/2025/News/Awards_Press',
    proceedingsPattern: 'https://openaccess.thecvf.com/CVPR{year}?day=all'
  },
  {
    id: 'iccv',
    abbr: 'ICCV',
    ccfKey: 'ICCV',
    groupZh: '计算机视觉',
    latin: 'Tabula visus',
    motto: '奇数年视觉旗舰，与 CVPR/ECCV 构成视觉三大会。',
    position: '逢奇数年举办，视觉三大会之一；相比 CVPR 体量略小，代表作密度高。',
    whatToRead: '优先用 Highlight 筛选（ICCV Highlight 为官方名单），再看 Best Paper 与 Honorable Mention。',
    tagNote: '收录奇数届正式录用论文（2019、2021、2023、2025）；Highlight 取官方名单写入 p，奖项只挂接精确题名匹配的 Best/HM。',
    pdfNote: '优先 arXiv 直读 PDF；未匹配项提供 CVF Open Access 官方 PDF（直开无门槛）。',
    home: 'https://iccv.thecvf.com/',
    proceedingsLabel: 'ICCV Open Access',
    proceedingsUrl: 'https://openaccess.thecvf.com/menu',
    awardsUrl: 'https://iccv.thecvf.com/',
    proceedingsPattern: 'https://openaccess.thecvf.com/ICCV{year}?day=all'
  },
  {
    id: 'eccv',
    abbr: 'ECCV',
    ccfKey: 'ECCV',
    groupZh: '计算机视觉',
    latin: 'Europa visio',
    motto: '欧洲视觉旗舰，偶数年与 ICCV 交替。',
    position: 'CCF-B 但学术认可度稳居视觉第一梯队；Springer LNCS 正式出版，ECVA 开放获取版本齐全。',
    whatToRead: '2024 年交叉合并官方虚拟日程补 Oral / Spotlight；2026 年取自官方虚拟日程已录用条目。',
    tagNote: '2018–2024 基线取自 ECVA 官方开放目录（剔除 supplementary 与旧年份串档），Oral/Spotlight 由虚拟日程合并；2026 基线直接来自官方虚拟日程，保留 Spotlight 标签。',
    pdfNote: '优先 arXiv 直读 PDF；未匹配项提供 ECVA 官方 PDF，DOI 指向 Springer LNCS。',
    home: 'https://eccv.ecva.net/',
    proceedingsLabel: 'ECVA Papers',
    proceedingsUrl: 'https://www.ecva.net/papers.php'
  },
  {
    id: 'acl',
    abbr: 'ACL',
    ccfKey: 'ACL',
    groupZh: '自然语言处理',
    latin: 'Lingua computata',
    motto: 'NLP 第一旗舰，软工式公开评审与大模型主战场。',
    position: '计算语言学旗舰，大模型训练、对齐、评测与多语种研究的核心发表地；ACL Anthology 全文永久开放。',
    whatToRead: '默认「仅主轨道」看 Long / Short；Findings 与 Industry Track 体量很大，按需勾选；奖项直接取自 Anthology 官方 <award> 字段与 Jeff Huang 汇编核对。',
    tagNote: 'XML 原生 volume 精确映射：long/short/main 为无 tr 的主轨道，industry / demo 打 tr（Industry Track / Demo Track），Findings 单独打 tr=Findings（严格用边界正则区分 ACL 与 NAACL volume，绝不串会）。SRW、Tutorial、Front Matter 全部排除。',
    pdfNote: '优先 arXiv 直读 PDF（避免个别新卷尚未收录导致的 404）；未匹配项走 aclanthology.org 官方 PDF，另附 10.18653 DOI。',
    home: 'https://aclanthology.org/venues/acl/',
    proceedingsLabel: 'ACL Anthology',
    proceedingsUrl: 'https://aclanthology.org/venues/acl/',
    awardsLabel: 'ACL Best Paper',
    awardsUrl: 'https://aclanthology.org/awards/'
  },
  {
    id: 'emnlp',
    abbr: 'EMNLP',
    ccfKey: 'EMNLP',
    groupZh: '自然语言处理',
    latin: 'Methodi empiricae',
    motto: '实证 NLP 重镇，体量最大、方向最杂。',
    position: 'CCF-B（实力接近 A 类口碑），实证方法、评测基准与应用驱动工作占比高。',
    whatToRead: '用「仅主轨道」过滤掉 Findings 与 Industry/Demo 后可把范围从三四千篇收回到约一千八百篇；按 Oral / Best Paper 精筛更高效。',
    tagNote: '与 ACL 同口径：2025 年主卷 volume id 为 main，显式映射为主轨道（tr 缺省），Industry Track / Demo Track / Findings 均如实打 tr。',
    pdfNote: '优先 arXiv 直读 PDF；未匹配项走 aclanthology.org 官方 PDF（开放直链）。',
    home: 'https://2025.emnlp.org/',
    proceedingsLabel: 'EMNLP Anthology',
    proceedingsUrl: 'https://aclanthology.org/venues/emnlp/'
  },
  {
    id: 'naacl',
    abbr: 'NAACL',
    ccfKey: 'NAACL',
    groupZh: '自然语言处理',
    latin: 'Boreas lingualis',
    motto: '北美计算语言学旗舰，ACL 同门姊妹会。',
    position: 'CCF-B，北美国际计算语言学会旗舰会议；评审标准与 ACL 同源。',
    whatToRead: '以 Long / Short 主轨道为主；部分年份官方 XML 未标 award 字段时以 Jeff Huang 汇编精确题名补 Best Paper。',
    tagNote: '与 ACL 同口径区分主轨道、Industry / Demo Track 与 Findings（Findings 仅取 NAACL volume，不混入 ACL 或 EMNLP）。2023 年未单独办会故不列。',
    pdfNote: '优先 arXiv 直读 PDF；未匹配项走 aclanthology.org 官方 PDF（开放直链）。',
    home: 'https://2025.naacl.org/',
    proceedingsLabel: 'NAACL Anthology',
    proceedingsUrl: 'https://aclanthology.org/venues/naacl/'
  },
  {
    id: 'aaai',
    abbr: 'AAAI',
    ccfKey: 'AAAI',
    groupZh: '机器学习与综合智能',
    latin: 'Intellectus artificialis',
    motto: '老牌综合 AI 旗舰，符号、规划与机器学习兼收。',
    position: 'CCF-A，覆盖面比三大 ML 会更宽：知识表示、规划调度、约束优化、多智能体与博弈论是传统强项。',
    whatToRead: '量大，建议按领域关键词 + 奖项筛选；Best Paper 以官方公布名单与 Jeff Huang 汇编精确题名交叉挂靠。',
    tagNote: '基线来自 Crossref 前缀 10.1609 严格匹配 `aaai.v{vol}i{N}.{id}` 正式正刊 DOI（自动排除 OJS 上的 Letter、Special Track 前言、勘误等非正刊条目），p 标 Main。',
    pdfNote: '优先 arXiv 直读 PDF 绕开 OJS 人机验证；未上 arXiv 的走 ojs.aaai.org 官方 OJS 链接（首次访问偶有验证）。',
    home: 'https://aaai.org/conference/aaai/',
    proceedingsLabel: 'AAAI OJS Archive',
    proceedingsUrl: 'https://ojs.aaai.org/index.php/AAAI/issue/archive'
  },
  {
    id: 'ijcai',
    abbr: 'IJCAI',
    ccfKey: 'IJCAI',
    groupZh: '机器学习与综合智能',
    latin: 'Consilium artis',
    motto: '综合 AI 老牌会场，逻辑推理与机器学习并重。',
    position: 'CCF 第七版由 A 调整为 B（第六版曾为 A）；KR、规划、博弈论与机器学习交叉方向底蕴深厚。',
    whatToRead: 'Main Track 之外还有 AI and Social Good、AI4Tech 等专题轨道，默认全部展示并标注轨道名，可用「仅主轨道」一键收敛。',
    tagNote: '基线全部来自 ijcai.org 官方 proceedings HTML，剔除嵌套学科子 section 的重复遍历；Sister Conferences Best Papers（往届转载，非本届新录用）、Journal Track、Doctoral Consortium、Workshop 一律排除。特殊研究轨道如实写入 tr。',
    pdfNote: '优先 arXiv 直读 PDF；未匹配项提供 ijcai.org 官方 PDF 与 10.24963 DOI。',
    home: 'https://www.ijcai.org/',
    proceedingsLabel: 'IJCAI Proceedings',
    proceedingsUrl: 'https://www.ijcai.org/proceedings/'
  },
  {
    id: 'kdd',
    abbr: 'KDD',
    ccfKey: 'SIGKDD',
    groupZh: '数据挖掘、多媒体与图形学',
    latin: 'Scientia datorum',
    motto: '数据挖掘与推荐、搜索、图学习旗舰。',
    position: 'CCF-A（目录中列名 SIGKDD），工业界推荐系统、图神经网络与数据挖掘最核心的发表地。',
    whatToRead: '2025 抓官网三大轨道目录；2026 解析官网 papers 页双轮名单（Research / ADS / Datasets & Benchmarks / AI for Sciences / Blue Sky Ideas）；2023–2024 来自社区已录用列表并补 Crossref DOI。',
    tagNote: '默认展示全部轨道（特殊轨道如实写入 tr），开「仅主轨道」只留 Research/Main。Blue Sky Ideas、AI for Sciences 等非传统主轨道不会混进主轨道统计。',
    pdfNote: 'KDD 部分论文已上 arXiv，优先 arXiv 免 Cloudflare 直读；未上 arXiv 的走 ACM DL 官方 PDF（dl.acm.org/doi/pdf/...，可能需一次 Cloudflare 验证）或主页。',
    extraNote: '当前覆盖 2023–2026。更早年份轨道拆分名单尚未稳定数字化核对，宁可少收不滥收。',
    home: 'https://kdd.org/',
    proceedingsLabel: 'ACM KDD Proceedings',
    proceedingsUrl: 'https://dl.acm.org/conference/kdd'
  },
  {
    id: 'www',
    abbr: 'WWW',
    ccfKey: 'WWW',
    groupZh: '数据挖掘、多媒体与图形学',
    latin: 'Tela mundialis',
    motto: 'Web 科学、社交网络与信息检索交叉旗舰。',
    position: 'CCF-A（The Web Conference，原 WWW），搜索、推荐、图挖掘与 Web 安全方向核心会场。',
    whatToRead: '当前收录官方可核验的近年主会论文；与 SIGIR 区分——WWW 偏 Web 生态、社交网络与图挖掘。',
    tagNote: '仅收 track=main 的正式录用条目；PDF 与 DOI 来自列表记录与 Crossref 标题精确匹配补全。',
    pdfNote: '优先 arXiv 直读 PDF；未匹配项提供 OpenReview 或 ACM DL 官方链接（ACM DL 首次点击可能需浏览器验证）。',
    extraNote: '当前覆盖 2024–2025；后续随每日任务核验来源可扩展年份。',
    home: 'https://thewebconf.org/',
    proceedingsLabel: 'ACM WWW Proceedings',
    proceedingsUrl: 'https://dl.acm.org/conference/www'
  },
  {
    id: 'acmmm',
    abbr: 'ACM MM',
    ccfKey: 'ACM MM',
    groupZh: '数据挖掘、多媒体与图形学',
    latin: 'Multimedia varia',
    motto: '多媒体理解、生成与检索旗舰。',
    position: 'CCF-A，视频理解、多模态检索、AIGC 视觉生成方向热度高。',
    whatToRead: '当前收录可核验的主轨道论文；建议按年份选择后配合关键词检索具体方向。',
    tagNote: '仅收 track=main 的正式录用条目；缺失 DOI 通过 Crossref 标题完全相等才采信（宁缺毋滥）。',
    pdfNote: '优先 arXiv 直读 PDF 避开验证；未上 arXiv 的提供 ACM DL 官方 PDF（dl.acm.org/doi/pdf/...，首次访问可能需 Cloudflare 验证）。',
    extraNote: '当前覆盖 2024 届（2023 与更早届官方与社区 track 标签口径不一致，待核验后扩充）。',
    home: 'https://acmmm.org/',
    proceedingsLabel: 'ACM MM Proceedings',
    proceedingsUrl: 'https://dl.acm.org/conference/mm'
  },
  {
    id: 'siggraph',
    abbr: 'SIGGRAPH',
    ccfKey: 'SIGGRAPH',
    groupZh: '数据挖掘、多媒体与图形学',
    latin: 'Forma et lux',
    motto: '图形学最高殿堂，TOG 年度论文正刊。',
    position: 'CCF-A，计算机图形学最高级别会议，正式论文同时刊于 ACM Transactions on Graphics（TOG）。',
    whatToRead: '渲染、几何处理、物理仿真与神经渲染的代表作集中于此；Best Paper 标签来自官方获奖名单与汇编精确匹配。',
    tagNote: '收录 status=Technical Paper 的正式主会论文（p 标 Main，pr 保留 Technical Paper 原始标注），排除 Poster-only 与 Courses。',
    pdfNote: '优先 arXiv 直读 PDF；ACM SIGGRAPH 部分论文未发 arXiv，提供 ACM DL 官方 PDF 或项目/出版方主页入口。',
    home: 'https://www.siggraph.org/',
    proceedingsLabel: 'ACM SIGGRAPH Proceedings',
    proceedingsUrl: 'https://dl.acm.org/conference/siggraph'
  }
]
