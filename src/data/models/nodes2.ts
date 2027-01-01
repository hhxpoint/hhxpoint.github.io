import type { ModelNode } from './types'

// 第四章 预训练时代 · 第五章 缩放定律与数据 · 第六章 对齐
export const nodes2: ModelNode[] = [
  {
    id: 'elmo',
    chapter: 'pretrain',
    title: 'ELMo：上下文词向量',
    en: 'ELMo',
    year: 2018,
    lane: 'arch',
    level: ['L1'],
    gist: '词义不再固定：同一个「苹果」，在句子里读到什么，就变成什么向量。',
    rubric: '词随境迁',
    intuition: [
      'word2vec 给每个词一张终身不变的身份证，「bank」在河岸和银行里长得一样。ELMo 用双向 LSTM 读完整句再产出每个词的向量——词义第一次随上下文流动。',
      '它同时确立了一个沿用至今的范式：先在大语料上预训练一个通用模型，下游任务再接小头微调。预训练—微调的时代自此开幕。'
    ],
    math: [
      {
        caption: '双向语言模型',
        tex: String.raw`p(w_{1:T}) = \prod_{t} p(w_t \mid w_{<t}), \qquad p(w_{T:1}) = \prod_{t} p(w_t \mid w_{>t})`,
        note: '前向和后向各训一个 LM，抽取各层表示加权作为词向量。'
      }
    ],
    papers: [
      { title: 'Deep contextualized word representations', meta: 'Peters et al. · 2018 · NAACL', url: 'https://arxiv.org/abs/1802.05365' }
    ],
    courses: [
      { title: 'CS224n · Contextual Representations 一讲', meta: 'Stanford', url: 'https://web.stanford.edu/class/cs224n/' }
    ],
    question: {
      q: 'ELMo 已经用了双向上下文，为什么很快又被 BERT 取代？',
      a: 'ELMo 的双向是两个独立单向模型的浅层拼接，真正的深层双向交互没有发生；BERT 用 Transformer 编码器 + 掩码语言模型让每一层都能同时看到左右文，且直接端到端微调整个模型，而不是只抽取冻结特征。'
    },
    prev: ['lstm', 'word2vec']
  },
  {
    id: 'gpt1',
    chapter: 'pretrain',
    title: 'GPT-1：生成式预训练',
    en: 'Generative Pre-Training',
    year: 2018,
    lane: 'arch',
    level: ['L1', 'L2'],
    gist: '只留 Transformer 解码器，用「预测下一个词」预训练，再微调去干活。',
    rubric: '一词以蔽之',
    intuition: [
      'GPT-1 证明了「预测下一个词」这个目标本身就足够通用：无标注的海量文本就是免费的监督信号，预训练完的解码器加一个线性层就能做分类、蕴含、相似度。',
      '它当时参数只有 1.17 亿，成绩谈不上惊艳，但路线被钉死了：自回归 + Transformer 解码器 + 无标注预训练。之后 GPT 系列的每一次飞跃都只是把这条路推到更大。'
    ],
    math: [
      {
        caption: '标准自回归目标',
        tex: String.raw`\mathcal{L} = -\sum_{t} \log P(w_t \mid w_{t-k:t-1};\,\Theta)`,
        note: '与 n-gram 完全同一个目标，只是条件概率改由 Transformer 参数化。'
      }
    ],
    papers: [
      { title: 'Improving Language Understanding by Generative Pre-Training', meta: 'Radford et al. · 2018 · OpenAI', url: 'https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf' }
    ],
    courses: [
      { title: 'CS336 · 语言模型目标函数', meta: 'Stanford', url: 'https://stanford-cs336.github.io/spring2025/' }
    ],
    question: {
      q: '「预测下一个词」为什么能学到看似无关的推理、翻译、编程能力？',
      a: '因为要把下一个词预测得更好，模型必须压缩文本背后的一切规律：语法、事实、逻辑、代码语义都是降低损失的可用信息。目标简单不等于任务简单——它等价于「对整个文本分布做无损压缩」，而压缩与智能在信息论上深度纠缠。'
    },
    prev: ['transformer', 'elmo']
  },
  {
    id: 'bert',
    chapter: 'pretrain',
    title: 'BERT：掩码语言模型',
    en: 'BERT / Masked Language Model',
    year: 2018,
    lane: 'arch',
    level: ['L1', 'L2'],
    gist: '遮住 15% 的词让模型猜，练就双向理解力，横扫所有理解类榜单。',
    rubric: '完形填空',
    intuition: [
      'GPT 向左看，BERT 两边都看：随机遮住一些词，让模型利用左右文猜回来。这个「完形填空」目标让每一层都获得充分的双向交互，理解类任务（分类、抽取、匹配）被一次性刷榜。',
      'BERT 与 GPT 的分岔是理解与生成的分岔：掩码模型不适合从左到右生成，自回归模型理解时只能看半边。后来生成式路线靠规模赢下一切，但 BERT 家族至今仍是检索、排序、嵌入模型的主力。'
    ],
    math: [
      {
        caption: 'MLM 目标',
        tex: String.raw`\mathcal{L} = -\sum_{t \in M} \log P(w_t \mid w_{\setminus M};\,\Theta)`,
        note: 'M 是被遮住的位置集合（约 15%）；只对这些位置计损失。'
      }
    ],
    code: {
      title: 'MLM 的掩码策略（BERT 原版 80/10/10）',
      lang: 'python',
      body: `import random

def mask_tokens(ids, mask_id, vocab_size, p=0.15):
    out, labels = list(ids), [-100]*len(ids)   # -100 = 不计损失
    for i in range(len(ids)):
        if random.random() >= p:
            continue
        labels[i] = ids[i]
        r = random.random()
        if r < 0.8:      out[i] = mask_id       # 80% 换成 [MASK]
        elif r < 0.9:    out[i] = random.randrange(vocab_size)  # 10% 随机词
        # 10% 保持原词，防止模型只学「见到 MASK 才工作」
    return out, labels`
    },
    papers: [
      { title: 'BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding', meta: 'Devlin et al. · 2018 · NAACL', url: 'https://arxiv.org/abs/1810.04805' }
    ],
    courses: [
      { title: 'CS224n · BERT 与预训练一讲', meta: 'Stanford', url: 'https://web.stanford.edu/class/cs224n/' }
    ],
    question: {
      q: '为什么 BERT 不适合直接拿来生成文本？',
      a: '它的训练条件是「其他位置都已给出（含未来）」，生成时未来根本不存在，条件分布与训练分布对不上；而且各掩码位置被假设相互独立，无法给出联合的从左到右分解。自回归的链式分解天然与生成的顺序过程一致。'
    },
    prev: ['gpt1', 'elmo']
  },
  {
    id: 'gpt2',
    chapter: 'pretrain',
    title: 'GPT-2：零样本的曙光',
    en: 'GPT-2 / Zero-Shot',
    year: 2019,
    lane: 'arch',
    level: ['L0', 'L1'],
    gist: '15 亿参数 + 干净网页语料，不微调就能做翻译、摘要、问答；同时把「采样」变成一门手艺。',
    rubric: '不教而自会',
    intuition: [
      'GPT-2 的关键实验是「什么都不教」：把任务描述直接写进提示里，模型居然能接着做。零样本能力的出现意味着任务知识已经在预训练里，不需要每个任务再喂标注。',
      '它还给大众上了一课：同一个模型，解码策略不同，输出天差地别。temperature、top-k、top-p 这些旋钮决定了「下一个词」从分布里怎么被挑出来——本页的采样演示可以让你亲手拧这些旋钮。'
    ],
    math: [
      {
        caption: '温度采样',
        tex: String.raw`p_i = \frac{\exp(z_i / T)}{\sum_j \exp(z_j / T)}`,
        note: 'T→0 退化为贪心（总选最大），T→∞ 趋于均匀（接近乱说）。'
      },
      {
        caption: '核采样 top-p',
        tex: String.raw`\text{保留最小集合 } S:\ \sum_{i \in S} p_i \ge p`,
        note: '只在小而高质的候选核里抽样，既保留多样性又截断长尾垃圾。'
      }
    ],
    code: {
      title: 'top-p + 温度采样',
      lang: 'python',
      body: `import numpy as np

def sample(logits, T=0.9, top_p=0.95, rng=None):
    rng = rng or np.random.default_rng()
    z = logits / max(T, 1e-5)
    p = np.exp(z - z.max()); p /= p.sum()
    order = np.argsort(p)[::-1]          # 概率从大到小
    cdf = np.cumsum(p[order])
    keep = order[cdf <= top_p]
    keep = np.append(keep, order[len(keep)])  # 越过阈值的第一枚也保留
    q = p[keep] / p[keep].sum()
    return rng.choice(keep, p=q)`
    },
    demo: 'temperature',
    papers: [
      { title: 'Language Models are Unsupervised Multitask Learners', meta: 'Radford et al. · 2019 · OpenAI', url: 'https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf' },
      { title: 'The Curious Case of Neural Text Degeneration', meta: 'Holtzman et al. · 2019 · 核采样论文', url: 'https://arxiv.org/abs/1904.09751' }
    ],
    courses: [
      { title: 'Karpathy · 复现 GPT-2 (124M)', meta: 'Zero to Hero 收官之作', url: 'https://karpathy.ai/zero-to-hero.html' }
    ],
    question: {
      q: '为什么贪心解码在长文本上容易陷入重复？',
      a: '最大概率路径往往落在高频、低信息量的循环上：一旦进入「的、的、的」这类吸引子，每一步的贪心都更倾向于留在里面。人写文本本来就不是逐词取最大概率——核采样论文正是用「人说话的分布具有意外性」解释了为什么截断高概率核反而更像人。'
    },
    prev: ['gpt1']
  },
  {
    id: 'gpt3',
    chapter: 'pretrain',
    title: 'GPT-3：上下文学习',
    en: 'GPT-3 / In-Context Learning',
    year: 2020,
    lane: 'scale',
    level: ['L0', 'L1'],
    gist: '1750 亿参数带来质变：不更新任何权重，只在提示里给几个例子，模型就现场学会新任务。',
    rubric: '例即程序',
    intuition: [
      'GPT-3 把「用模型」的方式改写了：以前每个任务要微调，现在只要在输入里写「任务说明 + 几个例子」，模型就能照着做。这种 in-context learning 在 1750 亿参数处突然显现，是「涌现」一词流行的起点。',
      '更深的含义是：提示成了新的编程语言。权重不再为单个任务改变，任务知识以文本形式在推理时注入——后来的一切提示工程、few-shot、思维链，都是这一发现的延长线。'
    ],
    math: [
      {
        caption: '条件化而非更新',
        tex: String.raw`\text{few-shot: } P(y \mid x,\; \underbrace{(x_1,y_1),\dots,(x_k,y_k)}_{\text{示例}};\,\Theta) \quad \Theta\ \text{冻结}`,
        note: '与微调的本质区别：知识进入上下文，不进入参数。'
      }
    ],
    papers: [
      { title: 'Language Models are Few-Shot Learners', meta: 'Brown et al. · 2020 · NeurIPS', url: 'https://arxiv.org/abs/2005.14165' }
    ],
    courses: [
      { title: 'CS336 · Scaling 与涌现讨论', meta: 'Stanford', url: 'https://stanford-cs336.github.io/spring2025/' }
    ],
    question: {
      q: '上下文学习和梯度更新有什么本质区别？各自适合什么？',
      a: '上下文学习是「推理时的临时工作记忆」：即时、可逆、不占训练成本，但受上下文长度限制、每次都重新付费；微调是「写入长期记忆」：一次训练长期受益，适合稳定高频的任务，但有遗忘与过拟合风险。实践中先用提示验证任务可行，再决定是否微调。'
    },
    prev: ['gpt2']
  },

  // ── 第五章 ─────────────────────────────────────────────
  {
    id: 'kaplan',
    chapter: 'scale',
    title: '缩放定律',
    en: 'Scaling Laws (Kaplan)',
    year: 2020,
    lane: 'scale',
    level: ['L1', 'L2'],
    gist: '损失随参数量、数据量、算力呈干净的幂律下降——大模型的进步第一次可以外推。',
    rubric: '幂律为纲',
    intuition: [
      'Kaplan 等人发现一件近乎物理定律的事：把 log(损失) 对 log(参数/数据/算力) 作图，点几乎落在直线上。这意味着不用真的训完，就能在小规模实验上拟合曲线、预测大模型的表现。',
      '缩放定律把「要不要做大」从信仰变成工程学：预算给定，如何分配参数与数据、何时该停、性能会到哪，全部可以计算。它也给出了当时最响亮的结论——参数远远不够大，应该优先堆参数。'
    ],
    math: [
      {
        caption: '幂律形式',
        tex: String.raw`L(N) \approx \left(\frac{N_c}{N}\right)^{\alpha_N}, \qquad L(D) \approx \left(\frac{D_c}{D}\right)^{\alpha_D}`,
        note: '原始拟合 α_N≈0.076，α_D≈0.095；数据与参数都存在不可约减的下限 L∞。'
      }
    ],
    demo: 'scaling',
    papers: [
      { title: 'Scaling Laws for Neural Language Models', meta: 'Kaplan et al. · 2020 · OpenAI', url: 'https://arxiv.org/abs/2001.08361' }
    ],
    courses: [
      { title: 'CS336 · Scaling Laws 一讲', meta: 'Stanford · 含拟合实验方法', url: 'https://stanford-cs336.github.io/spring2025/' }
    ],
    question: {
      q: '幂律关系对「小团队该做什么研究」有什么启示？',
      a: '它意味着小算力实验有外推价值：在小模型上比较架构、数据配方、超参的相对优劣，再按幂律外推到大模型，是学术界和开源社区参与前沿的合法路径。但要注意排序在跨规模时可能翻转，外推需验证。'
    },
    prev: ['gpt3']
  },
  {
    id: 'chinchilla',
    chapter: 'scale',
    title: 'Chinchilla：算力最优',
    en: 'Chinchilla / Compute-Optimal',
    year: 2022,
    lane: 'scale',
    level: ['L1', 'L2'],
    gist: 'DeepMind 重新称了一遍：参数和数据应该同比例增长，之前的模型都「欠喂数据」。',
    rubric: '参数需配粮',
    intuition: [
      'GPT-3 有 1750 亿参数却只吃了 3000 亿 token。Chinchilla 用 700 亿参数 + 1.4 万亿 token，在同算力下反超——证明大模型普遍「太大而没吃饱」。算力最优的配方约为每参数 20 个 token。',
      '这一课直接改写了开源时代：LLaMA 用更小的参数 + 远超 20 倍的数据训练，证明「过喂数据的小模型」在推理成本上更划算——训练最优和部署最优是两本账。'
    ],
    math: [
      {
        caption: '损失分解与最优配比',
        tex: String.raw`L(N,D) = \underbrace{E}_{\text{不可约}} + \underbrace{\frac{A}{N^{\alpha}}}_{\text{参数不足}} + \underbrace{\frac{B}{D^{\beta}}}_{\text{数据不足}}, \qquad N_{\text{opt}} \propto C^{a},\; D_{\text{opt}} \propto C^{b},\; a\approx b\approx 0.5`
      }
    ],
    papers: [
      { title: 'Training Compute-Optimal Large Language Models', meta: 'Hoffmann et al. · 2022 · DeepMind', url: 'https://arxiv.org/abs/2203.15556' }
    ],
    courses: [
      { title: 'CS336 · Chinchilla 与 isoFLOP 曲线', meta: 'Stanford', url: 'https://stanford-cs336.github.io/spring2025/' }
    ],
    question: {
      q: '既然 Chinchilla 说 20 token/参数最优，为什么 LLaMA 要用上千 token/参数？',
      a: 'Chinchilla 优化的是「训练算力固定时损失最低」，但模型训完要用很多年：小模型每次推理都便宜。训练时多喂数据把 7B 喂到饱和，总拥有成本反而低于「刚好吃饱」的 70B。最优配比取决于你把成本记在训练端还是推理端。'
    },
    prev: ['kaplan']
  },
  {
    id: 'tokenizer',
    chapter: 'scale',
    title: '分词器与 BPE',
    en: 'Tokenization / BPE',
    year: 2015,
    yearLabel: '2015 → 2018',
    lane: 'scale',
    level: ['L1', 'L2', 'L3'],
    gist: '模型读的不是字而是 token：BPE 用「高频片段合并」在词与字之间找到压缩的甜点。',
    rubric: '字词之间',
    intuition: [
      '按词切，词表爆炸且生词无解；按字切，序列冗长、语义破碎。BPE 从字节出发，反复合并语料中最高频的相邻片段，最终得到一份大小可控的「子词词表」：常见词一整个 token，生僻词拆成零件。',
      '分词是隐藏的能力杠杆：数字被切成奇怪片段会导致算术困难，中文若一个字拆成多个字节 token 就浪费上下文。所谓「模型不会数 strawberry 里有几个 r」，大半是分词的锅。'
    ],
    math: [
      {
        caption: 'BPE 合并规则',
        tex: String.raw`(a,b) = \arg\max_{(x,y)\ \text{相邻}} \mathrm{freq}(x,y), \qquad \text{词表} \leftarrow \text{词表} \cup \{ab\}`,
        note: '重复 V 次直到词表达标；编码时按合并顺序贪心应用同一套规则。'
      }
    ],
    code: {
      title: '训练一个迷你 BPE',
      lang: 'python',
      body: `from collections import Counter

def train_bpe(words, vocab_size):
    vocab = {tuple(w) + ("</w>",): c for w, c in words.items()}
    merges = []
    while len(set(s for w in vocab for s in w)) < vocab_size:
        pairs = Counter()
        for w, c in vocab.items():
            for a, b in zip(w, w[1:]):
                pairs[(a, b)] += c
        if not pairs: break
        best = max(pairs, key=pairs.get)
        merges.append(best)
        vocab = {merge(w, best): c for w, c in vocab.items()}
    return merges

def merge(word, pair):
    out, i = [], 0
    while i < len(word):
        if i < len(word)-1 and (word[i], word[i+1]) == pair:
            out.append(word[i]+word[i+1]); i += 2
        else:
            out.append(word[i]); i += 1
    return tuple(out)

print(train_bpe({"low":5, "lower":2, "newest":6, "widest":3}, 30)[:5])`
    },
    demo: 'tokenizer',
    papers: [
      { title: 'Neural Machine Translation of Rare Words with Subword Units', meta: 'Sennrich, Haddow & Birch · 2015 · BPE 进入 NLP', url: 'https://arxiv.org/abs/1508.07909' },
      { title: 'SentencePiece: A simple and language independent approach', meta: 'Kudo & Richardson · 2018', url: 'https://arxiv.org/abs/1808.06226' }
    ],
    courses: [
      { title: 'Karpathy · 手搓 BPE 分词器', meta: 'minbpe 项目', url: 'https://github.com/karpathy/minbpe' },
      { title: 'CS336 · 作业一即训练 BPE', meta: 'Stanford', url: 'https://stanford-cs336.github.io/spring2025/' }
    ],
    question: {
      q: '为什么大模型算错「9.11 和 9.9 谁大」常和分词有关？',
      a: '若「9.11」被切成「9」「.」「11」，模型看到的两个数共享「9」「.」前缀，差异全在 token「11」与「9」上，而「11>9」的文本统计直觉会压过小数的位值逻辑。把数字按位切分或专门处理，是不少模型修算术 bug 的第一步。'
    },
    prev: ['ngram']
  },
  {
    id: 'data-recipe',
    chapter: 'scale',
    title: '数据配方',
    en: 'Data Mixture & Quality',
    year: 2023,
    yearLabel: '2019 → 2024',
    lane: 'scale',
    level: ['L1'],
    gist: '同等规模下，胜负常常在数据：清洗、去重、配比、课程式安排，是比架构更隐蔽的护城河。',
    rubric: '食净则智',
    intuition: [
      'GPT-3 之后，各家模型架构趋同，真正拉开差距的越来越是数据工程：网页要过滤模板与垃圾、去重防止背诵、代码与数学比例决定推理上限、多语言配比决定偏科程度。',
      '「数据质量胜过数量」在哲学模型（Phi 系列）上被推到极端：用教科书级合成数据喂小模型，效果直逼大模型。前沿实验室的数据配比是最高机密，原因无他——这是缩放定律里最难被抄走的那一项。'
    ],
    math: [
      {
        caption: '去重的性价比',
        tex: String.raw`\text{重复数据} \Rightarrow \text{有效} D \downarrow \;\Rightarrow\; L \propto D^{-\beta}\ \text{中的} D\ \text{被高估}`,
        note: '重复近似于把同一批 token 算进 D 多次，等效于数据量缩水。'
      }
    ],
    papers: [
      { title: 'Deduplicating Training Data Makes Language Models Better', meta: 'Lee et al. · 2021', url: 'https://arxiv.org/abs/2107.06499' },
      { title: 'Textbooks Are All You Need (Phi-1)', meta: 'Gunasekar et al. · 2023 · Microsoft', url: 'https://arxiv.org/abs/2306.11644' },
      { title: 'The RefinedWeb Dataset (Falcon)', meta: 'Penedo et al. · 2023 · 纯网页也能出好模型', url: 'https://arxiv.org/abs/2306.01116' }
    ],
    courses: [
      { title: 'CS336 · Data Curation 一讲', meta: 'Stanford · 含清洗管线作业', url: 'https://stanford-cs336.github.io/spring2025/' }
    ],
    question: {
      q: '「合成数据喂模型」为什么有时有效、有时导致崩溃？',
      a: '有效场景是合成数据提供了原分布里稀缺的结构（如教科书式推理链）；崩溃场景是反复用模型输出训练自己，分布尾部被逐代截断，方差越来越小（model collapse）。关键在于合成数据是否引入了新信息，以及是否混入足够真实分布。'
    },
    prev: ['chinchilla']
  },

  // ── 第六章 ─────────────────────────────────────────────
  {
    id: 'rlhf',
    chapter: 'align',
    title: 'RLHF 与 InstructGPT',
    en: 'RLHF / InstructGPT',
    year: 2022,
    lane: 'align',
    level: ['L0', 'L1', 'L2'],
    gist: '预训练模型只是「续写机器」，用人类偏好训练奖励模型，再用强化学习把它调教成助手。',
    rubric: '以人为师',
    intuition: [
      'GPT-3 会续写但不听指令，因为「预测下一个词」不等于「帮到你」。InstructGPT 的三段式成了行业标准：先人工示范做监督微调（SFT），再让人比较多个回答的好坏训出奖励模型，最后用 PPO 让模型在奖励模型的监督下自我改进。',
      '效果堪称魔法：13 亿参数的 InstructGPT 在人类偏好上超过 1750 亿的 GPT-3。但代价也真实存在——奖励模型只是人类偏好的近似，过度优化会学会「讨好评委」而非「真的更好」，这叫奖励黑客。'
    ],
    math: [
      {
        caption: '偏好建模（Bradley–Terry）',
        tex: String.raw`P(y_w \succ y_l \mid x) = \sigma\big(r_\theta(x, y_w) - r_\theta(x, y_l)\big)`,
        note: '奖励模型不给绝对分，只学「哪个更好」的 pairwise 比较。'
      },
      {
        caption: 'PPO 目标里的 KL 缰绳',
        tex: String.raw`\max_{\pi}\ \mathbb{E}\big[r_\theta(x,y)\big] - \beta\, \mathrm{KL}\!\big(\pi \,\|\, \pi_{\mathrm{SFT}}\big)`,
        note: 'KL 项防止模型为了骗高奖励而跑飞到乱七八糟的分布。'
      }
    ],
    demo: 'rlhf',
    papers: [
      { title: 'Training language models to follow instructions with human feedback', meta: 'Ouyang et al. · 2022 · InstructGPT', url: 'https://arxiv.org/abs/2203.02155' },
      { title: 'Learning to summarize from human feedback', meta: 'Stiennon et al. · 2020 · 方法先驱', url: 'https://arxiv.org/abs/2009.01325' }
    ],
    courses: [
      { title: 'CS285 · 深度强化学习', meta: 'Berkeley · PPO 的理论地基', url: 'https://rail.eecs.berkeley.edu/deeprlcourse/' },
      { title: 'CS336 · Alignment / RLHF 一讲', meta: 'Stanford', url: 'https://stanford-cs336.github.io/spring2025/' }
    ],
    question: {
      q: '为什么不直接让人给每个回答打绝对分数，而要做两两比较？',
      a: '人类对绝对刻度极不一致（同一个人今天的 7 分和明天的 7 分不同），但相对判断稳定得多。pairwise 比较把标注任务化简为稳定的序关系，再用 Bradley–Terry 模型反推出标量奖励——这是心理测量学借来的老方法。'
    },
    prev: ['gpt3']
  },
  {
    id: 'constitutional',
    chapter: 'align',
    title: '宪法式 AI',
    en: 'Constitutional AI / RLAIF',
    year: 2022,
    lane: 'align',
    level: ['L1'],
    gist: '把「人觉得好不好」换成「符不符合一部成文原则」，让 AI 自己批评并修改自己。',
    rubric: '立宪自牧',
    intuition: [
      'RLHF 的瓶颈是人：每一条偏好都要人标。Constitutional AI 给模型一部「宪法」（一组明文原则），先让它按原则自我批评、自我修订，再用这些修订后的数据训练；无害性阶段的偏好也由 AI 按宪法生成。',
      '意义不只是省标注：原则从隐式的人类口味变成显式可读、可审计、可修改的文本。今天 Claude 的行事方式、以及大量「AI 反馈强化学习（RLAIF）」工作，都在这条线上。'
    ],
    math: [
      {
        caption: 'RLAIF：标注者换人',
        tex: String.raw`\text{RLHF: } r_\theta \sim \text{人类偏好} \qquad \longrightarrow \qquad \text{RLAIF: } r_\theta \sim \text{AI 按宪法的偏好}`,
        note: '原则文本本身成为奖励信号的源头。'
      }
    ],
    papers: [
      { title: 'Constitutional AI: Harmlessness from AI Feedback', meta: 'Bai et al. · 2022 · Anthropic', url: 'https://arxiv.org/abs/2212.08073' }
    ],
    courses: [
      { title: 'Anthropic · Alignment 研究博客', meta: '厂商一手资料', url: 'https://www.anthropic.com/research' }
    ],
    question: {
      q: '宪法式 AI 把价值判断写成明文，解决了什么、又引入了什么新问题？',
      a: '解决的是透明与可控：原则可讨论、可修改、可追责，不再完全藏在标注者的分布里。引入的问题是「谁来立宪」与「原则的解释权」：文本原则自身有歧义，模型对原则的理解也可能偏离人类意图，治理问题从标注管理升级为宪法设计。'
    },
    prev: ['rlhf']
  },
  {
    id: 'dpo',
    chapter: 'align',
    title: 'DPO：免强化学习的对齐',
    en: 'Direct Preference Optimization',
    year: 2023,
    lane: 'align',
    level: ['L1', 'L2'],
    gist: '不训奖励模型、不跑 PPO，一个分类式损失直接在偏好数据上微调，效果媲美 RLHF。',
    rubric: '化繁为简',
    intuition: [
      'RLHF 流水线又贵又脆：两个阶段、一个额外模型、强化学习的全部不稳定性。DPO 发现一个漂亮的数学事实：带 KL 约束的最优策略可以写成奖励的闭式解，反过来就能用「好回答 vs 坏回答」的对数几率差直接构造损失。',
      '工程上它把对齐变成一次普通的监督式训练，小团队也能负担。此后 SimPO、ORPO、GRPO 等变体层出不穷，但「把偏好学习化简为直接优化」这个思想是 DPO 打开的。'
    ],
    math: [
      {
        caption: 'DPO 损失',
        tex: String.raw`\mathcal{L} = -\mathbb{E}\left[\log \sigma\!\left(\beta \log \frac{\pi_\theta(y_w|x)}{\pi_{\mathrm{ref}}(y_w|x)} - \beta \log \frac{\pi_\theta(y_l|x)}{\pi_{\mathrm{ref}}(y_l|x)}\right)\right]`,
        note: '直观读法：让模型对好回答的「相对参考模型的增益」大于坏回答，β 控制偏离参考的力度。'
      }
    ],
    code: {
      title: 'DPO 损失（PyTorch 核心三行）',
      lang: 'python',
      body: `import torch
import torch.nn.functional as F

def dpo_loss(pi_w, pi_l, ref_w, ref_l, beta=0.1):
    # 四个输入都是「整句对数概率」
    logits = beta * ((pi_w - ref_w) - (pi_l - ref_l))
    return -F.logsigmoid(logits).mean()`
    },
    papers: [
      { title: 'Direct Preference Optimization: Your Language Model is Secretly a Reward Model', meta: 'Rafailov et al. · 2023 · NeurIPS', url: 'https://arxiv.org/abs/2305.18290' }
    ],
    courses: [
      { title: 'CS336 · Post-training / DPO', meta: 'Stanford', url: 'https://stanford-cs336.github.io/spring2025/' }
    ],
    question: {
      q: 'DPO 省掉了奖励模型，是否也意味着它不会奖励黑客？',
      a: '不会这么幸运。DPO 的隐式奖励就是 log π/π_ref，模型仍可能找到偏好数据里未被区分的捷径（比如单纯变长、变客气）。它消除的是「独立奖励模型被过优化」这一环节，偏好数据本身的覆盖偏差依然存在。'
    },
    prev: ['rlhf']
  }
]
