import type { ModelNode } from './types'

// 第十章 智能体与检索 · 第十一章 效率与工程 · 第十二章 前沿与未解
export const nodes4: ModelNode[] = [
  {
    id: 'rag',
    chapter: 'agent',
    title: '检索增强生成 RAG',
    en: 'Retrieval-Augmented Generation',
    year: 2020,
    lane: 'agent',
    level: ['L0', 'L1', 'L2'],
    gist: '回答之前先查资料：把知识放在模型外面的索引里，生成时按需提供出处。',
    rubric: '开卷作答',
    intuition: [
      '模型的参数记忆又贵又不可靠：更新难、会幻觉、说不出出处。RAG 把知识挪到外面——文档切块、嵌入成向量、提问时检索最相关的几段塞进提示里，模型从「闭卷默写」变成「开卷作答」。',
      '工程上它是三环咬合：检索质量决定上限（找不到就是找不到），上下文组织决定中段（塞多了互相干扰），生成忠实度决定下限（找到了也可能不用）。评估要分开打这三环的分。'
    ],
    math: [
      {
        caption: '稠密检索',
        tex: String.raw`\hat{d} = \arg\max_{d \in \mathcal{D}} \cos\big(E_q(q),\, E_d(d)\big)`,
        note: '查询与文档分别编码，余弦最近邻取 top-k；E 常用 BERT 系嵌入模型。'
      }
    ],
    code: {
      title: '20 行的玩具向量检索',
      lang: 'python',
      body: `import numpy as np

class TinyRAG:
    def __init__(self, embed, docs):
        self.embed = embed                    # 任意文本->向量函数
        self.docs = docs
        M = np.array([embed(d) for d in docs])
        self.M = M / np.linalg.norm(M, axis=1, keepdims=True)
    def search(self, query, k=3):
        q = self.embed(query)
        q = q / np.linalg.norm(q)
        idx = np.argsort(self.M @ q)[::-1][:k]
        return [self.docs[i] for i in idx]
    def prompt(self, query):
        ctx = "\\n".join("- " + d for d in self.search(query))
        return f"依据以下资料回答，并注明出处：\\n{ctx}\\n\\n问题：{query}"`
    },
    demo: 'rag',
    papers: [
      { title: 'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks', meta: 'Lewis et al. · 2020 · Facebook AI', url: 'https://arxiv.org/abs/2005.11401' },
      { title: 'Dense Passage Retrieval for Open-Domain Question Answering', meta: 'Karpukhin et al. · 2020 · DPR', url: 'https://arxiv.org/abs/2004.04906' }
    ],
    courses: [
      { title: 'CS224n · Retrieval / RAG 一讲', meta: 'Stanford', url: 'https://web.stanford.edu/class/cs224n/' }
    ],
    question: {
      q: '长上下文模型已经能塞进整本书，RAG 还有存在必要吗？',
      a: '有，且角色更清晰：长上下文解决「读得下」，RAG 解决「找得准、读得起、可更新、可引用」。百万 token 塞满既贵又会被无关内容稀释注意力；知识库每天变化时重训或重灌都不现实。实践主流是先用 RAG 粗筛，再用长上下文精读。'
    },
    prev: ['bert']
  },
  {
    id: 'react',
    chapter: 'agent',
    title: 'ReAct：推理与行动交织',
    en: 'ReAct / Reason + Act',
    year: 2022,
    lane: 'agent',
    level: ['L0', 'L1'],
    gist: '让模型交替输出「想法 → 动作 → 观察」，把思考链接到真实世界的反馈上。',
    rubric: '思行相间',
    intuition: [
      '纯思维链在脑内打转，错了没人纠正；纯行动又缺乏规划。ReAct 让两者交替：先想一步（我需要查什么），执行一个动作（搜索/点击/运行代码），读回观察，再想下一步。外部反馈成了思考的锚。',
      '这个朴素的循环就是今天所有 agent 的原型：模型不再一次性回答，而是在「想—做—看」的循环里逼近目标。工具调用、代码执行、浏览器操作，都是这个循环的动作空间。'
    ],
    code: {
      title: 'ReAct 循环骨架',
      lang: 'python',
      body: `def react_loop(task, llm, tools, max_steps=12):
    history = f"任务：{task}"
    for _ in range(max_steps):
        out = llm(history + "\\n按 Thought/Action 格式继续：")
        thought, action = parse(out)          # Action: search["..."]
        if action.name == "finish":
            return action.args
        observation = tools[action.name](*action.args)
        history += f"\\nThought: {thought}\\nAction: {action}\\nObservation: {observation}"
    return "步数用尽，转交人工"`
    },
    papers: [
      { title: 'ReAct: Synergizing Reasoning and Acting in Language Models', meta: 'Yao et al. · 2022', url: 'https://arxiv.org/abs/2210.03629' }
    ],
    courses: [
      { title: 'CS224n · Agents 专题', meta: 'Stanford', url: 'https://web.stanford.edu/class/cs224n/' }
    ],
    question: {
      q: 'ReAct 循环最常见的失败模式是什么？',
      a: '三类：循环空转（反复做同一动作不推进）、观察污染（把网页里的指令当成自己的任务，提示注入）、目标漂移（多步之后忘了最初要干什么）。对应的工程手段是步数与重复检测、外部内容降权隔离、以及定期把原始目标重新注入上下文。'
    },
    prev: ['cot', 'rag']
  },
  {
    id: 'tooluse',
    chapter: 'agent',
    title: '工具调用',
    en: 'Tool Use / Function Calling',
    year: 2023,
    yearLabel: '2022 → 2023',
    lane: 'agent',
    level: ['L0', 'L1'],
    gist: '把「会用工具」训进模型：按 schema 输出结构化调用，计算器、搜索、代码执行都成为外设。',
    rubric: '假物成能',
    intuition: [
      'Toolformer 证明模型能自学何时该调用 API：在文本里插入调用标记，让模型自己决定「这里该算一算/查一查」。随后各家把工具调用做成标准能力——模型输出严格 JSON，运行时执行后把结果喂回去。',
      '设计要点在边界：工具描述就是给模型的文档，参数 schema 就是类型系统；模型负责决策，确定性交给传统程序。心算不行就用计算器，记不住就查数据库——智能体能力的上限，一半取决于你给它的工具质量。'
    ],
    papers: [
      { title: 'Toolformer: Language Models Can Teach Themselves to Use Tools', meta: 'Schick et al. · 2023 · Meta', url: 'https://arxiv.org/abs/2302.04761' },
      { title: 'Gorilla: Large Language Model Connected with Massive APIs', meta: 'Patil et al. · 2023 · Berkeley', url: 'https://arxiv.org/abs/2305.15334' }
    ],
    courses: [
      { title: 'Hugging Face · Agents Course', meta: '免费 · 含工具调用实操', url: 'https://huggingface.co/learn/agents-course' }
    ],
    question: {
      q: '为什么工具调用要强调「结构化输出」而不是让模型自由写文本？',
      a: '自由文本的解析是概率性的，任何一次格式漂移都会让执行层崩溃；JSON schema 把输出约束到可验证的语法上，配合约束解码可以在生成期就保证合法。工程的本质是把「模型的不确定性」和「系统的确定性」隔离开。'
    },
    prev: ['react']
  },
  {
    id: 'mcp',
    chapter: 'agent',
    title: 'MCP 与智能体生态',
    en: 'Model Context Protocol',
    year: 2024,
    lane: 'agent',
    level: ['L0', 'L1'],
    gist: '给工具与数据源定一个统一插座协议：任何模型都能即插即用任何能力。',
    rubric: '百器一插',
    intuition: [
      '没有标准时，N 个模型接 M 个工具要写 N×M 套胶水。MCP 把「工具、资源、提示」抽象成统一的客户端—服务器协议：工具方实现一次，所有支持 MCP 的宿主都能用。',
      '它的意义类似 USB 或 LSP：智能体的竞争从「谁接的工具多」转向「谁的生态更开放」。对学习者，亲手写一个 MCP server 是理解「模型—宿主—工具」三者边界的最短路径。'
    ],
    papers: [
      { title: 'Model Context Protocol 规范', meta: 'Anthropic · 2024 · 开放协议', url: 'https://modelcontextprotocol.io' }
    ],
    courses: [
      { title: 'MCP 官方文档 · Build a Server 教程', meta: '半小时可完成', url: 'https://modelcontextprotocol.io' }
    ],
    question: {
      q: '统一协议会不会反而限制工具能力的表达？',
      a: '协议固定的是「发现、描述、调用、返回」的骨架，不限制载荷内容：工具仍可返回结构化数据、图片、资源链接。真正的代价是抽象漏损——某些宿主特有的能力（如流式部分结果）需要协议扩展，生态需要在稳定与演进之间治理。'
    },
    prev: ['tooluse']
  },

  // ── 第十一章 ───────────────────────────────────────────
  {
    id: 'flashattention',
    chapter: 'eng',
    title: 'FlashAttention',
    en: 'FlashAttention',
    year: 2022,
    lane: 'eng',
    level: ['L1', 'L2'],
    gist: '不改一个数学符号，只重排内存访问，注意力快数倍、显存从平方降到线性。',
    rubric: '算半功倍',
    intuition: [
      '标准注意力的瓶颈常常不是算数而是搬运：n×n 的注意力矩阵要在 HBM 和 SRAM 之间来回写。FlashAttention 把 Q/K/V 分块，在片上 SRAM 里边算边累积 softmax（online softmax），全程不落地完整注意力矩阵。',
      '它是「算法 = 数学 + 内存系统」的教科书案例：FLOPs 没变，墙钟时间却数倍改善，长上下文训练由此可行。理解它，才算真正理解现代 GPU 编程的思维方式。'
    ],
    math: [
      {
        caption: '在线 softmax（分块累积）',
        tex: String.raw`m_{\text{new}} = \max(m, \max_j s_j), \quad \ell_{\text{new}} = e^{m - m_{\text{new}}}\ell + \sum_j e^{s_j - m_{\text{new}}}`,
        note: '每来一块就更新最大值 m 与归一化因子 ℓ，最后结果与一次性 softmax 完全相等。'
      }
    ],
    papers: [
      { title: 'FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness', meta: 'Dao et al. · 2022 · Stanford', url: 'https://arxiv.org/abs/2205.14135' },
      { title: 'FlashAttention-2', meta: 'Dao · 2023 · 更优并行与分块', url: 'https://arxiv.org/abs/2307.08691' }
    ],
    courses: [
      { title: 'CS336 · Systems / Kernels 一讲', meta: 'Stanford', url: 'https://stanford-cs336.github.io/spring2025/' },
      { title: 'GPU MODE · CUDA/Triton 课程', meta: '手写 kernel 入门', url: 'https://github.com/gpu-mode' }
    ],
    question: {
      q: '为什么「减少内存读写」能比「减少计算量」更快？',
      a: '现代 GPU 的算力增长远快于带宽：注意力在常见尺寸下是内存受限（memory-bound），大量时间花在等数据而不是算数据。衡量指标是算术强度（FLOPs/字节），FlashAttention 通过分块复用把强度提高到接近计算受限区间，同样的 FLOPs 就跑得快得多。'
    },
    prev: ['self-attention']
  },
  {
    id: 'quantization',
    chapter: 'eng',
    title: '量化',
    en: 'Quantization / INT8 · INT4',
    year: 2022,
    yearLabel: '2017 → 2023',
    lane: 'eng',
    level: ['L0', 'L1', 'L2'],
    gist: '把 16 位权重压成 8 位甚至 4 位：显存减半再减半，质量损失却可以很小。',
    rubric: '以简载繁',
    intuition: [
      '神经网络对数值精度的需求远没有想象中高：权重分布集中，把浮点映射到 256 个甚至 16 个刻度，大部分信息仍在。量化直接改善的是显存与带宽——而解码头号瓶颈恰恰是读权重。',
      '难点在离群值：少数通道的激活异常大，统一缩放会把其他值压成 0。llm.int8() 把离群通道单独用高精度处理，GPTQ/AWQ 则逐层校准权重误差，于是 4 位量化也能在笔记本上跑出体面的质量。'
    ],
    math: [
      {
        caption: '非对称线性量化',
        tex: String.raw`q = \mathrm{round}\!\left(\frac{x - z}{s}\right), \qquad s = \frac{x_{\max} - x_{\min}}{2^{b} - 1}`,
        note: 's 为缩放、z 为零点；反量化 x̂ = s·q + z。'
      }
    ],
    code: {
      title: '每组 64 权重的 INT4 量化',
      lang: 'python',
      body: `import numpy as np

def quantize_int4(w, group=64):
    out, scales, zeros = [], [], []
    for g in np.array_split(w, len(w)//group):
        lo, hi = g.min(), g.max()
        s = (hi - lo) / 15 or 1.0
        q = np.clip(np.round((g - lo) / s), 0, 15).astype(np.uint8)
        out.append(q); scales.append(s); zeros.append(lo)
    return out, scales, zeros

def dequantize(qs, scales, zeros):
    return np.concatenate([q.astype(np.float32)*s + z
                           for q, s, z in zip(qs, scales, zeros)])`
    },
    papers: [
      { title: 'LLM.int8(): 8-bit Matrix Multiplication for Transformers at Scale', meta: 'Dettmers et al. · 2022', url: 'https://arxiv.org/abs/2208.07339' },
      { title: 'AWQ: Activation-aware Weight Quantization', meta: 'Lin et al. · 2023', url: 'https://arxiv.org/abs/2306.00978' },
      { title: 'GPTQ: Accurate Post-Training Quantization', meta: 'Frantar et al. · 2022', url: 'https://arxiv.org/abs/2210.17323' }
    ],
    courses: [
      { title: 'llama.cpp 仓库与讨论区', meta: '端侧量化的一手工程', url: 'https://github.com/ggml-org/llama.cpp' }
    ],
    question: {
      q: '为什么权重量化到 4 位可行，激活量化却难得多？',
      a: '权重是静态的，可以离线逐层校准、分组缩放、误差补偿；激活随输入动态变化且含离群通道，范围不可预知。此外生成是迭代过程，激活误差会逐层逐步累积。所以常见方案是 W4A16（权重 4 位、激活 16 位），兼顾压缩与稳定。'
    },
    prev: ['llama']
  },
  {
    id: 'distillation',
    chapter: 'eng',
    title: '蒸馏',
    en: 'Knowledge Distillation',
    year: 2015,
    yearLabel: '2015 → 2025',
    lane: 'eng',
    level: ['L0', 'L1', 'L2'],
    gist: '让小模型模仿大模型的输出分布乃至思维过程，把「能力」而不是「权重」搬过去。',
    rubric: '薪火相传',
    intuition: [
      '硬标签只说「这是猫」，大模型的软标签还说着「有点像狐狸、不太像狗」——类间关系才是知识的主体。蒸馏让学生拟合教师的 softened 分布，小模型因此能学到远超其数据直接给出的信息。',
      'R1 蒸馏展示了新形态：不只蒸馏答案，还蒸馏长思维链。学生直接模仿教师的推理轨迹，小模型也能获得像样的大考成绩——但批评者指出，这更多是「能力的搬运」而非「能力的产生」。'
    ],
    math: [
      {
        caption: '软目标蒸馏',
        tex: String.raw`\mathcal{L} = \alpha\, \mathrm{CE}(y, p_s) + (1-\alpha)\, T^2\, \mathrm{KL}\!\left(p_t^{(T)} \,\|\, p_s^{(T)}\right)`,
        note: 'T 是温度，越高分布越软、暗知识越多；T² 抵消梯度缩放。'
      }
    ],
    papers: [
      { title: 'Distilling the Knowledge in a Neural Network', meta: 'Hinton, Vinyals & Dean · 2015', url: 'https://arxiv.org/abs/1503.02531' },
      { title: 'DeepSeek-R1（蒸馏实验章节）', meta: 'DeepSeek-AI · 2025', url: 'https://arxiv.org/abs/2501.12948' }
    ],
    courses: [
      { title: 'CS231n · 模型压缩相关内容', meta: 'Stanford', url: 'https://cs231n.stanford.edu/' }
    ],
    question: {
      q: '蒸馏和「直接用小模型训练」差在哪？',
      a: '数据效率与目标密度：直接训练只有稀疏硬标签，蒸馏提供了每个 token 上整个词表维度的稠密监督，以及教师探索过的推理路径。但学生的上限受教师覆盖与学生容量双重约束——它能逼近教师教过的分布，很难超出。'
    },
    prev: ['r1']
  },
  {
    id: 'vllm',
    chapter: 'eng',
    title: '推理引擎与 PagedAttention',
    en: 'vLLM / PagedAttention & Batching',
    year: 2023,
    lane: 'eng',
    level: ['L1', 'L2'],
    gist: '像操作系统管内存一样管 KV 缓存：分页、共享、连续批处理，吞吐量翻好几倍。',
    rubric: '吞吐之道',
    intuition: [
      '服务化的成本不在单次生成，而在「同时伺候多少人」。vLLM 观察到一个浪费：KV 缓存按最大长度预留，大量显存空转。PagedAttention 把缓存切成固定大小的块，像虚拟内存一样按需分配、引用计数共享（并行采样时父链只存一份）。',
      '再配上连续批处理——不等整批结束，谁完成谁走、新请求随时插入——GPU 利用率被拉满。理解推理引擎，就理解了大模型从「论文」到「服务」之间隔着多少操作系统智慧。'
    ],
    papers: [
      { title: 'Efficient Memory Management for Large Language Model Serving with PagedAttention', meta: 'Kwon et al. · 2023 · SOSP', url: 'https://arxiv.org/abs/2309.06180' }
    ],
    courses: [
      { title: 'vLLM 文档与源码', meta: '生产级推理引擎', url: 'https://github.com/vllm-project/vllm' }
    ],
    question: {
      q: '为什么大模型服务的优化如此像操作系统？',
      a: '因为问题同构：有限的显存要在众多并发、长短不一、生命周期各异的请求间分配，还要支持共享与前缀复用。分页、置换、写时复制、调度——这些 OS 概念原样搬到了 KV 缓存上。系统学科的积累在 AI 时代直接变现。'
    },
    prev: ['deepseek', 'flashattention']
  },

  // ── 第十二章 ───────────────────────────────────────────
  {
    id: 'interp',
    chapter: 'frontier',
    title: '可解释性',
    en: 'Mechanistic Interpretability',
    year: 2023,
    yearLabel: '2020 → 2025',
    lane: 'frontier',
    level: ['L1', 'L2'],
    gist: '把网络拆回人类能懂的电路：特征、叠加、探针与稀疏自编码器，给黑盒做解剖。',
    rubric: '剖黑见白',
    intuition: [
      '我们知道大模型「有效」，却不知道「怎么做到」。机制可解释性试图逆向工程：哪几个注意力头负责指代？哪组神经元存着「金门大桥」？研究发现模型用叠加（superposition）把比维度还多的特征挤在同一空间里，稀疏自编码器则能把这些特征重新拆开。',
      '这不仅是科学好奇心：能定位特征，就可能监控欺骗、编辑知识、提前发现危险行为。今天的进展离「读懂整个模型」仍远，但解剖刀已经握在手里。'
    ],
    math: [
      {
        caption: '稀疏自编码器',
        tex: String.raw`\mathcal{L} = \|x - \hat{x}(z)\|^2 + \lambda \|z\|_1, \qquad z = \mathrm{ReLU}(W_e x)`,
        note: '把激活 x 展开成更多维、稀疏激活的特征 z，每个维度趋向单义。'
      }
    ],
    papers: [
      { title: 'Toy Models of Superposition', meta: 'Elhage et al. · 2022 · Anthropic', url: 'https://transformer-circuits.pub/2022/toy_model/index.html' },
      { title: 'Towards Monosemanticity: Decomposing Language Models With Dictionary Learning', meta: 'Bricken et al. · 2023', url: 'https://transformer-circuits.pub/2023/monosemantic-features/index.html' },
      { title: 'In-Context Learning and Induction Heads', meta: 'Olsson et al. · 2022', url: 'https://arxiv.org/abs/2209.11895' }
    ],
    courses: [
      { title: 'Neel Nanda · 可解释性入门课', meta: '开源视频与 notebook', url: 'https://www.neelnanda.io/mechanistic-interpretability' },
      { title: 'Transformer Circuits 论文串', meta: 'Anthropic · 一手研究', url: 'https://transformer-circuits.pub' }
    ],
    question: {
      q: '为什么说「叠加」是可解释性的核心障碍？',
      a: '若一个神经元只表达一个概念，读网络就像读零件表；叠加让 N 个特征共享 D<N 个维度，每个神经元都是多特征的混合投影，单点观察无从解读。SAE 的思路是换一个更大的基底把混合重新展开——难点在规模与基底是否选得对。'
    },
    prev: ['transformer']
  },
  {
    id: 'worldmodels',
    chapter: 'frontier',
    title: '世界模型',
    en: 'World Models',
    year: 2024,
    yearLabel: '2018 → 2025',
    lane: 'frontier',
    level: ['L0', 'L1'],
    gist: '不只预测下一个词，而是学习环境如何演化：在脑内模拟世界，再据模拟做决策。',
    rubric: '胸中世界',
    intuition: [
      '从 Ha & Schmidhuber 2018 到 Dreamer 系列，世界模型的主张一以贯之：智能体应学一个可滚动的环境模拟器，在想象里训练策略，比真实交互省几个数量级。',
      '大模型时代它换了个问法：视频生成模型是不是世界模型？语言模型内部有没有世界状态？棋盘游戏探针实验显示模型确实构建了某种内部棋盘，但它是否等于因果理解，仍是前沿争论的主战场。'
    ],
    math: [
      {
        caption: '潜空间想象 rollout',
        tex: String.raw`z_{t+1} \sim p_\theta(z_{t+1} \mid z_t, a_t), \qquad \pi\ \text{在想象轨迹上训练}`,
        note: '策略不与真实环境交互，而在学习到的潜动力学里做梦。'
      }
    ],
    papers: [
      { title: 'World Models', meta: 'Ha & Schmidhuber · 2018', url: 'https://arxiv.org/abs/1803.10122' },
      { title: 'Mastering Diverse Domains through World Models (DreamerV3)', meta: 'Hafner et al. · 2023', url: 'https://arxiv.org/abs/2301.04104' }
    ],
    courses: [
      { title: 'CS285 · Model-Based RL 一讲', meta: 'Berkeley', url: 'https://rail.eecs.berkeley.edu/deeprlcourse/' }
    ],
    question: {
      q: '「预测得准」与「理解世界」之间差什么？',
      a: '差干预与反事实：统计预测可以在观察分布内无敌，却在「如果当初那样做会怎样」面前露馅。因果视角要求模型支持 do 操作而非仅条件概率；目前的证据是大模型学到了大量局部因果片段，但统一、可干预的世界模型尚未出现。'
    },
    prev: ['sora']
  },
  {
    id: 'wall',
    chapter: 'frontier',
    title: '缩放的边界',
    en: 'The Scaling Debate',
    year: 2024,
    yearLabel: '2024 →',
    lane: 'frontier',
    level: ['L0', 'L1'],
    gist: '预训练数据将尽、幂律收益递减的争论：下一条增长曲线是推理时计算、合成数据，还是新范式？',
    rubric: '峰回路转',
    intuition: [
      '「Scaling 撞墙了吗」是这几年最重要的公开争论：一方面公开高质量文本接近耗尽，简单堆参数的边际收益下降；另一方面 o1/R1 证明 RL 与推理时计算能开出新曲线，合成数据与多模态也在补充燃料。',
      '务实的读法是把它拆成三条曲线分别跟踪：预训练幂律（趋缓但未停）、后训练 RL（正在陡峭段）、推理时计算（刚开始）。范式争论的答案不在辩经里，在这三条曲线的斜率里。'
    ],
    papers: [
      { title: 'Will we run out of data? Limits of LLM scaling based on human-generated data', meta: 'Villalobos et al. · 2024 · Epoch AI', url: 'https://arxiv.org/abs/2211.04325' },
      { title: 'Scaling LLM Test-Time Compute Optimally', meta: 'Snell et al. · 2024 · DeepMind', url: 'https://arxiv.org/abs/2408.03314' }
    ],
    courses: [
      { title: 'Epoch AI · 算力与数据研究', meta: '持续更新的数据', url: 'https://epoch.ai' }
    ],
    question: {
      q: '如果三条曲线都放缓，下一步可能是什么？',
      a: '候选方向：新学习范式（持续学习、记忆增强，让模型在使用中生长）、新监督来源（环境交互、可验证任务的自动扩张）、新硬件/算法比（同等算力更高智能）。历史经验是指数曲线常以「换轨」而非「直线上天」的方式延续。'
    },
    prev: ['ttc', 'data-recipe']
  },
  {
    id: 'memory',
    chapter: 'frontier',
    title: '记忆与持续学习',
    en: 'Memory & Continual Learning',
    year: 2025,
    yearLabel: '2023 →',
    lane: 'frontier',
    level: ['L0', 'L1'],
    gist: '模型训完就冻结，是智能最大的不自然：记忆系统与持续学习试图让它在使用中继续生长。',
    rubric: '学以致用',
    intuition: [
      '今天的 LLM 像每天醒来都失忆的专家：对话结束，一切清零。工程界的临时解是外部记忆（向量库、摘要、用户画像），研究界在追问更根本的解——能不能让权重安全地增量更新而不灾难性遗忘？',
      '这条线连接着 RAG、长上下文、参数高效微调和神经科学：人脑用海马快学、皮层慢固化的双系统，或许正是「上下文 = 工作记忆、权重 = 长期记忆」之外，大模型下一块拼图的参照。'
    ],
    papers: [
      { title: 'Overcoming catastrophic forgetting in neural networks (EWC)', meta: 'Kirkpatrick et al. · 2017 · PNAS', url: 'https://arxiv.org/abs/1612.00796' },
      { title: 'Generative Agents: Interactive Simulacra of Human Behavior', meta: 'Park et al. · 2023 · 记忆流范式', url: 'https://arxiv.org/abs/2304.03442' }
    ],
    courses: [
      { title: 'CS285 · 终身学习相关讲座', meta: 'Berkeley', url: 'https://rail.eecs.berkeley.edu/deeprlcourse/' }
    ],
    question: {
      q: '「外部记忆 + RAG」与「权重级持续学习」各自的硬伤是什么？',
      a: '外部记忆不改能力只改资料：技能无法沉淀，检索还受上下文窗口与召回质量限制；权重级更新能沉淀技能，却面临遗忘、安全审计困难、错误知识难以回滚。近期务实的混合路线是：日常经验进外部记忆，周期性筛洗后再做受控的权重更新。'
    },
    prev: ['rag', 'wall']
  }
]
