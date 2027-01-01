import type { ModelNode } from './types'

// 第七章 开源爆发 · 第八章 推理模型 · 第九章 多模态
export const nodes3: ModelNode[] = [
  {
    id: 'llama',
    chapter: 'open',
    title: 'LLaMA：开源纪元的起点',
    en: 'LLaMA / Open Weights',
    year: 2023,
    lane: 'open',
    level: ['L0', 'L1'],
    gist: 'Meta 把「过喂数据」的中小模型权重放出，全世界的微调、量化、部署生态一夜之间长出来。',
    rubric: '权重既出',
    intuition: [
      'LLaMA 本身的技术主张很 Chinchilla：7B–65B 的参数，喂 1–1.4 万亿 token，小模型也能很强。真正的历史意义是权重泄漏后社区的爆发：Alpaca 示范低成本指令微调，llama.cpp 让模型跑在笔记本上，LoRA 让单卡可微调。',
      '开源与闭源的分工从此形成：闭源模型探索能力上限，开源模型把能力铺向每一个具体场景。你今天能在本地跑一个像样的助手，整条技术链都从这年开始。'
    ],
    math: [
      {
        caption: '部署账',
        tex: String.raw`\text{推理成本} \propto N_{\text{active}} \times \text{token 数}`,
        note: '训练多花算力换更小的 N，是 LLaMA 路线对推理经济的回答。'
      }
    ],
    papers: [
      { title: 'LLaMA: Open and Efficient Foundation Language Models', meta: 'Touvron et al. · 2023 · Meta', url: 'https://arxiv.org/abs/2302.13971' },
      { title: 'LoRA: Low-Rank Adaptation of Large Language Models', meta: 'Hu et al. · 2021 · 低成本微调的关键', url: 'https://arxiv.org/abs/2106.09685' }
    ],
    courses: [
      { title: 'Hugging Face · NLP/LLM Course', meta: '开源生态官方教程', url: 'https://huggingface.co/learn' }
    ],
    question: {
      q: 'LoRA 为什么能把微调成本降一个数量级？',
      a: '它冻结原权重 W，只学一个低秩增量 ΔW=BA（秩 r≪d）。预训练权重已经包含了任务所需的绝大部分变换，适配所需的自由度其实很低；参数量从 d² 降到 2dr，显存里也不用为冻结权重存优化器状态。'
    },
    prev: ['chinchilla']
  },
  {
    id: 'qwen',
    chapter: 'open',
    title: 'Qwen 与国产开源谱系',
    en: 'Qwen & Chinese Open Models',
    year: 2023,
    yearLabel: '2023 → 2025',
    lane: 'open',
    level: ['L0', 'L1'],
    gist: '通义千问、GLM、Yi 等把中文与多语言能力做进开源主线，尺寸覆盖从手机到数据中心。',
    rubric: '中文有根',
    intuition: [
      'Qwen 系列的价值不止「又一个开源模型」：中文语料的清洗与配比、中文分词效率、从 0.5B 到数百 B 的完整尺寸梯队、视觉与代码等分支，让中文开发者第一次有了可全栈自研的底座。',
      '到 Qwen2.5/3 时代，开源模型的角色已从「追随者」变成不少 benchmark 上的并列者。对学习者而言，完整的技术报告 + 可下载权重 + 活跃工具链，是最便宜的「大模型解剖课」。'
    ],
    papers: [
      { title: 'Qwen Technical Report', meta: 'Alibaba · 2023', url: 'https://arxiv.org/abs/2309.16609' },
      { title: 'Qwen2.5 Technical Report', meta: 'Alibaba · 2024', url: 'https://arxiv.org/abs/2412.15115' },
      { title: 'ChatGLM / GLM-130B', meta: 'Zeng et al. · 2022 · 清华谱系', url: 'https://arxiv.org/abs/2210.02414' }
    ],
    courses: [
      { title: 'ModelScope / Qwen 官方文档', meta: '部署与微调一手资料', url: 'https://github.com/QwenLM/Qwen' }
    ],
    question: {
      q: '中文能力为什么不能靠「英文模型 + 翻译」解决？',
      a: '语言不只是编码层：中文的语序、省略、文化语境、古文与网络用语都影响理解与生成；翻译链路会累积误差且丢失语体。原生中文训练还带来分词效率——同样一段中文占用的 token 更少，等效上下文更长、推理更便宜。'
    },
    prev: ['llama']
  },
  {
    id: 'mixtral',
    chapter: 'open',
    title: 'Mixtral 与 MoE',
    en: 'Mixture of Experts',
    year: 2023,
    yearLabel: '1991 → 2023',
    lane: 'open',
    level: ['L1', 'L2'],
    gist: '把 FFN 复制成 8 个「专家」，每个 token 只叫醒 2 个：参数翻倍，计算几乎不变。',
    rubric: '各司其职',
    intuition: [
      '稠密模型每个 token 都要过全部参数，MoE 的想法是「不必人人都懂一切」：路由器给每个 token 选 top-k 个专家，总参数变成知识容量，激活参数才是计算成本。Mixtral 8×7B 用约 13B 的激活算出了 70B 级别的质量。',
      '天下没有免费的容量：专家要负载均衡（不然全挤去少数专家），显存要装下全部参数（推理便宜但显存不便宜），路由本身也是可训练、会崩的部件。DeepSeek 后来用共享专家 + 细粒度专家把这条路推到新高度。'
    ],
    math: [
      {
        caption: '稀疏 MoE 层',
        tex: String.raw`y = \sum_{i \in \mathrm{TopK}(x)} g_i(x)\, E_i(x), \qquad g = \mathrm{softmax}(W_r x)`,
        note: '负载均衡损失惩罚「路由概率分布不均」，防止专家饿死。'
      }
    ],
    demo: 'moe',
    papers: [
      { title: 'Mixtral of Experts', meta: 'Mistral AI · 2024', url: 'https://arxiv.org/abs/2401.04088' },
      { title: 'Switch Transformers: Scaling to Trillion Parameter Models', meta: 'Fedus et al. · 2021 · Google', url: 'https://arxiv.org/abs/2101.03961' }
    ],
    courses: [
      { title: 'CS336 · MoE 与高效架构', meta: 'Stanford', url: 'https://stanford-cs336.github.io/spring2025/' }
    ],
    question: {
      q: 'MoE 省计算，为什么端侧小模型却很少用？',
      a: 'MoE 省的是 FLOPs 不是内存：全部专家参数都得驻留显存/内存，而小设备瓶颈恰恰是容量与带宽；且小批量推理时专家分散激活，内存访问更不友好。MoE 的红利主要属于「算力贵、显存相对充裕」的数据中心。'
    },
    prev: ['llama']
  },
  {
    id: 'deepseek',
    chapter: 'open',
    title: 'DeepSeek-V3：工程极限',
    en: 'DeepSeek-V3 / MLA',
    year: 2024,
    lane: 'open',
    level: ['L1', 'L2'],
    gist: 'MLA 压缩 KV 缓存 + 细粒度 MoE + 极致训练工程，用十分之一的成本训出第一梯队模型。',
    rubric: '穷极工巧',
    intuition: [
      'V3 的三板斧值得逐件拆解：多头潜在注意力（MLA）把 KV 缓存压成一个低秩潜在向量，长上下文推理的显存瓶颈大幅缓解；DeepSeekMoE 用共享专家保底通用知识、细粒度路由专家分化专门知识；FP8 混合精度 + DualPipe 把万卡集群的利用率榨到极高。',
      '它给行业的冲击不只是性能，而是成本曲线：当训练与推理成本被工程打下来，「能力」就不再是少数巨头的专属。后来的 R1 正是在这个底座上做推理强化学习。'
    ],
    math: [
      {
        caption: 'MLA 的低秩压缩',
        tex: String.raw`c_t = W^{DKV} x_t \in \mathbb{R}^{d_c},\quad d_c \ll d,\qquad k_t = W^{UK} c_t,\; v_t = W^{UV} c_t`,
        note: '缓存里只存 c_t（和 RoPE 所需的小分量），推理时再上投影还原 K/V。'
      }
    ],
    papers: [
      { title: 'DeepSeek-V3 Technical Report', meta: 'DeepSeek-AI · 2024', url: 'https://arxiv.org/abs/2412.19437' },
      { title: 'DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model', meta: 'DeepSeek-AI · 2024 · MLA 出处', url: 'https://arxiv.org/abs/2405.04434' }
    ],
    courses: [
      { title: 'DeepSeek 开源仓库与技术报告', meta: '工程细节一手资料', url: 'https://github.com/deepseek-ai' }
    ],
    question: {
      q: 'KV 缓存为什么会成为长上下文推理的头号成本？',
      a: '自回归生成每步都要用到所有历史 token 的 K/V，缓存大小 = 层数 × 头数 × 头维 × 序列长 × 2，随上下文线性膨胀且每个并发请求各持一份。它吃显存更吃带宽——解码每步都要全量读一遍。MLA、GQA、量化缓存都是在给这个乘积瘦身。'
    },
    prev: ['mixtral']
  },

  // ── 第八章 ─────────────────────────────────────────────
  {
    id: 'cot',
    chapter: 'reason',
    title: '思维链',
    en: 'Chain-of-Thought',
    year: 2022,
    lane: 'reason',
    level: ['L0', 'L1'],
    gist: '让模型把中间步骤写出来再答，算术与推理正确率陡增——思考第一次外化为文本。',
    rubric: '落笔成思',
    intuition: [
      '直接问「答案是几」，模型只能凭直觉蹦字；加一句「让我们一步步想」，它会把推理过程铺展开，而过程本身成了下一步推理的脚手架。足够大的模型上，这个简单提示带来了跃迁式的提升。',
      '思维链把「思考时间」引入了语言模型：答案不再是一次前向的结果，而是一段可长可短的计算轨迹。后来的自洽性（采样多条链投票）、o1、R1，都是在把这条轨迹拉长、训好。'
    ],
    math: [
      {
        caption: '自洽性投票',
        tex: String.raw`\hat{a} = \arg\max_a \sum_{i=1}^{k} \mathbb{1}[a_i = a], \qquad \text{采样 } k \text{ 条思维链}`,
        note: '不同路径收敛到同一答案，比单条链可靠得多。'
      }
    ],
    papers: [
      { title: 'Chain-of-Thought Prompting Elicits Reasoning in Large Language Models', meta: 'Wei et al. · 2022', url: 'https://arxiv.org/abs/2201.11903' },
      { title: 'Self-Consistency Improves Chain of Thought Reasoning', meta: 'Wang et al. · 2022', url: 'https://arxiv.org/abs/2203.11171' },
      { title: 'Large Language Models are Zero-Shot Reasoners', meta: 'Kojima et al. · 2022 · 「让我们一步步想」', url: 'https://arxiv.org/abs/2205.11916' }
    ],
    courses: [
      { title: 'CS224n · Prompting / Reasoning 一讲', meta: 'Stanford', url: 'https://web.stanford.edu/class/cs224n/' }
    ],
    question: {
      q: '思维链为什么有效？它只是「提示技巧」吗？',
      a: '计算视角更本质：单次前向的「深度」固定，复杂多步问题超出了一次前向能表达的计算；把中间结果写成 token 再读回来，相当于把文本变成了外部工作记忆，模型获得了图灵意义下的循环。它是新计算范式的入口，不只是话术。'
    },
    prev: ['gpt3']
  },
  {
    id: 'o1',
    chapter: 'reason',
    title: 'o1：用 RL 训练思考',
    en: 'o1 / RL for Reasoning',
    year: 2024,
    lane: 'reason',
    level: ['L0', 'L1'],
    gist: 'OpenAI 把强化学习用到思维链本身：不教答案怎么写，只奖励最终对错，让模型自己学会长考。',
    rubric: '以奖促思',
    intuition: [
      'CoT 是提示出来的，o1 的思考是训练出来的：在数学、代码这类「答案可自动判对错」的任务上跑大规模 RL，模型自发学会反思、验算、换思路，思维链长度随训练持续增长。',
      '它开启了第二条缩放曲线：不仅训练时算力可以换智能，推理时算力也可以。给模型更多「思考 token」，准确率继续上升——test-time compute 成为与预训练并列的新轴。'
    ],
    math: [
      {
        caption: '结果奖励的 RL',
        tex: String.raw`\max_{\pi}\ \mathbb{E}_{\tau \sim \pi}\big[\mathbb{1}[\text{答案正确}]\big]`,
        note: '过程不给分，只给终点对错；长链中的自我纠正是 RL 自己发现的策略。'
      }
    ],
    papers: [
      { title: 'Learning to Reason with LLMs (o1)', meta: 'OpenAI · 2024 · 官方博客', url: 'https://openai.com/index/learning-to-reason-with-llms/' }
    ],
    courses: [
      { title: 'CS285 · Policy Gradient 章节', meta: 'Berkeley · RL 地基', url: 'https://rail.eecs.berkeley.edu/deeprlcourse/' }
    ],
    question: {
      q: '为什么「只奖励结果」反而能训出好的中间过程？',
      a: '因为中间过程是降低任务难度的自由变量：在可验证任务上，凡是能稳定提高终点正确率的过程模式（列式、检查、回溯）都会被 RL 强化。风险是过程未必忠实——模型可能写出漂亮的理由但实际靠别的路径得出答案，过程监督与可解释性因此成为后续研究重点。'
    },
    prev: ['cot', 'rlhf']
  },
  {
    id: 'r1',
    chapter: 'reason',
    title: 'DeepSeek-R1：开源推理时刻',
    en: 'DeepSeek-R1 / GRPO',
    year: 2025,
    lane: 'reason',
    level: ['L0', 'L1', 'L2'],
    gist: '纯 RL 在开源底座上复现「啊哈时刻」，GRPO 去掉价值网络，推理能力第一次被完整公开拆解。',
    rubric: '豁然开朗',
    intuition: [
      'R1-Zero 的实验近乎行为艺术：不做任何 SFT，直接在 V3 底座上用 GRPO 做规则奖励 RL，模型自己长出了长思维链、自我验证和「等等，我重算一下」的反思行为——啊哈时刻被训练曲线完整记录。',
      'R1 再用少量冷启动数据 + 多阶段训练解决可读性，并把能力蒸馏进小模型。它的行业意义与 V3 一脉相承：把前沿能力的配方公之于众，让「推理模型」从黑盒产品变成可复现的科学对象。'
    ],
    math: [
      {
        caption: 'GRPO：组内相对优势',
        tex: String.raw`A_i = \frac{r_i - \mathrm{mean}(r_{1:G})}{\mathrm{std}(r_{1:G})}`,
        note: '同一问题采 G 个回答，用组内均值当基线——不再需要 PPO 的价值网络，省一半训练开销。'
      }
    ],
    papers: [
      { title: 'DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning', meta: 'DeepSeek-AI · 2025', url: 'https://arxiv.org/abs/2501.12948' }
    ],
    courses: [
      { title: 'CS336 · RL for LLMs', meta: 'Stanford', url: 'https://stanford-cs336.github.io/spring2025/' }
    ],
    question: {
      q: 'R1-Zero 既然能纯 RL 出推理，为什么 R1 还要加冷启动 SFT？',
      a: '纯 RL 优化的只有「对不对」，不管「读不读得懂」：Zero 的思维链混杂多语、格式混乱。冷启动数据给模型一个人类可读的推理格式起点，后续 RL 在这个起点上优化正确率，兼顾能力与可用性。这是对齐「优化目标」与「使用体验」的工程折中。'
    },
    prev: ['o1', 'deepseek']
  },
  {
    id: 'ttc',
    chapter: 'reason',
    title: '推理时计算',
    en: 'Test-Time Compute',
    year: 2024,
    yearLabel: '2024 → 2025',
    lane: 'reason',
    level: ['L1'],
    gist: '思考多久本身成了可调参数：预算强制、顺序修订、并行投票，把推理时长换成准确率。',
    rubric: '量力而行',
    intuition: [
      '如果思考是计算，那么「给多少时间」就是超参数。s1 的预算强制法极简而有效：到时没答完就截断硬答，思考太短就把「Wait」追加进去逼它继续想——准确率先随思考预算上升。',
      '实践中形成两族方法：顺序族（更长的单条链、自我修订）与并行族（多链投票、搜索 + 验证器）。它们与模型规模存在替代关系：小模型 + 长思考在不少任务上能打平大模型 + 短思考，成本账要重新算。'
    ],
    papers: [
      { title: 's1: Simple test-time scaling', meta: 'Muennighoff et al. · 2025 · Stanford', url: 'https://arxiv.org/abs/2501.19393' },
      { title: 'Large Language Monkeys: Scaling Inference Compute', meta: 'Brown et al. · 2024 · 重复采样的幂律', url: 'https://arxiv.org/abs/2407.21787' }
    ],
    courses: [
      { title: 'CS336 · Inference-time Scaling 讨论', meta: 'Stanford', url: 'https://stanford-cs336.github.io/spring2025/' }
    ],
    question: {
      q: 'test-time compute 能无限替代模型规模吗？',
      a: '不能。无验证器的任务里，多采样只增加找到正确答案的「机会」，却不知道哪条对；单链延长也会遇到模型能力的天花板——它不会的在想再久也常是原地打转。推理时计算放大已有能力，但很难凭空创造能力。'
    },
    prev: ['r1']
  },

  // ── 第九章 ─────────────────────────────────────────────
  {
    id: 'clip',
    chapter: 'multi',
    title: 'CLIP：图文对齐',
    en: 'CLIP / Contrastive Vision-Language',
    year: 2021,
    lane: 'multi',
    level: ['L0', 'L1', 'L2'],
    gist: '4 亿对图文做对比学习，把图片和句子嵌进同一个空间，零样本识别万物。',
    rubric: '图文同度',
    intuition: [
      '传统图像分类只能认出训练过的固定类别。CLIP 换了个学法：给一批图和一批文，让配对的互相靠近、不配对的远离。学完后「一张狗的照片」和「a photo of a dog」在空间中是邻居，于是任何能写成句子的类别都能直接识别。',
      '这套共享嵌入空间成了多模态的地基：文生图靠它理解提示词，视觉语言模型靠它把图像翻译成 LLM 能读的向量。'
    ],
    math: [
      {
        caption: '对称 InfoNCE',
        tex: String.raw`\mathcal{L} = -\frac{1}{2B}\sum_{i}\left[\log \frac{e^{s_{ii}/\tau}}{\sum_j e^{s_{ij}/\tau}} + \log \frac{e^{s_{ii}/\tau}}{\sum_j e^{s_{ji}/\tau}}\right]`,
        note: 's 是图文余弦相似度矩阵，τ 是温度；一行一列各做一次 softmax。'
      }
    ],
    code: {
      title: 'CLIP 损失的 NumPy 版',
      lang: 'python',
      body: `import numpy as np

def clip_loss(img, txt, tau=0.07):
    # img, txt: (B, d) 已各自过编码器
    img = img / np.linalg.norm(img, axis=1, keepdims=True)
    txt = txt / np.linalg.norm(txt, axis=1, keepdims=True)
    S = img @ txt.T / tau                      # (B,B)
    labels = np.arange(len(img))
    def xent(row, label):
        p = np.exp(row - row.max()); p /= p.sum()
        return -np.log(p[label] + 1e-12)
    li = np.mean([xent(S[i], labels[i]) for i in labels])
    lt = np.mean([xent(S[:, i], labels[i]) for i in labels])
    return (li + lt) / 2`
    },
    papers: [
      { title: 'Learning Transferable Visual Models From Natural Language Supervision', meta: 'Radford et al. · 2021 · OpenAI', url: 'https://arxiv.org/abs/2103.00020' }
    ],
    courses: [
      { title: 'CS231n · 视觉-语言模型一讲', meta: 'Stanford', url: 'https://cs231n.stanford.edu/' }
    ],
    question: {
      q: '为什么对比学习能替代人工标注的类别体系？',
      a: '互联网图文对本身就是弱标注：句子提供了开放、细粒度、几乎无限的概念体系，对比目标则只需「配对/不配对」这种免费监督。模型学到的是与语言对齐的视觉概念空间，类别不再是封闭集合，而是可以用自然语言即时定义的查询。'
    },
    prev: ['word2vec']
  },
  {
    id: 'ddpm',
    chapter: 'multi',
    title: '扩散模型 DDPM',
    en: 'Denoising Diffusion',
    year: 2020,
    yearLabel: '2015 → 2020',
    lane: 'multi',
    level: ['L0', 'L1', 'L2'],
    gist: '生成 = 学会倒放「加噪」这部片子：训练时一步步加噪，采样时从纯噪声一步步走回图像。',
    rubric: '逆噪生形',
    intuition: [
      '把一张照片连续加几百次高斯噪声，最终变成纯雪花——这个过程有干净的解析式。扩散模型训练一个网络逆转它：给定带噪图和时间步，预测噪声（或原图方向）。采样时从雪花出发，每步去掉一点噪声，图像就从混沌里显影。',
      '相比 GAN 的博弈训练，扩散的目标稳定、覆盖模式全，代价是采样要跑很多步。之后三年的工作——DDIM、引导、蒸馏、整流——都在保质量的前提下压缩这条反向链。'
    ],
    math: [
      {
        caption: '前向加噪（闭式）',
        tex: String.raw`x_t = \sqrt{\bar{\alpha}_t}\, x_0 + \sqrt{1-\bar{\alpha}_t}\, \epsilon, \qquad \epsilon \sim \mathcal{N}(0, I)`,
        note: '任意 t 一步直达，不用真的迭代加噪——训练因此可以随机抽 t。'
      },
      {
        caption: '训练目标（预测噪声）',
        tex: String.raw`\mathcal{L} = \mathbb{E}_{x_0, t, \epsilon}\left[\left\| \epsilon - \epsilon_\theta(x_t, t) \right\|^2\right]`
      }
    ],
    demo: 'diffusion',
    papers: [
      { title: 'Denoising Diffusion Probabilistic Models', meta: 'Ho, Jain & Abbeel · 2020', url: 'https://arxiv.org/abs/2006.11239' },
      { title: 'Deep Unsupervised Learning using Nonequilibrium Thermodynamics', meta: 'Sohl-Dickstein et al. · 2015 · 思想源头', url: 'https://arxiv.org/abs/1503.03585' }
    ],
    courses: [
      { title: 'CS231n · Generative Models / Diffusion', meta: 'Stanford', url: 'https://cs231n.stanford.edu/' },
      { title: 'Karpathy · 生成式模型科普', meta: 'YouTube 系列', url: 'https://karpathy.ai' }
    ],
    question: {
      q: '为什么「预测噪声」比「直接预测原图」更常用？',
      a: '噪声是标准化的目标：方差恒定、与 t 的关系简单，网络只需学习残差结构；直接预测 x0 在高噪声步目标过于模糊、低噪声步又近乎恒等映射，损失权重难以平衡。数学上两者可互相换算，但 ε-参数化在实践中最稳。'
    },
    prev: ['backprop']
  },
  {
    id: 'sd',
    chapter: 'multi',
    title: 'Stable Diffusion：潜空间革命',
    en: 'Latent Diffusion / Stable Diffusion',
    year: 2022,
    lane: 'multi',
    level: ['L0', 'L1'],
    gist: '把扩散搬进压缩后的潜空间，再用 CLIP 文本条件化——文生图从此跑在消费级显卡上。',
    rubric: '潜里乾坤',
    intuition: [
      '在 512×512×3 的像素空间做扩散又贵又慢。LDM 先用自编码器把图像压成 64×64×4 的潜表示（感知上几乎无损），扩散过程在潜空间进行，算力需求降一个数量级。',
      '条件机制同样关键：文本经 CLIP 编码后通过交叉注意力注入 U-Net 的每一层，「词」与「图像区域」在生成过程中持续对齐。加上 classifier-free guidance 控制贴合度，Stable Diffusion 把整套管线开源，创作者生态由此爆发。'
    ],
    math: [
      {
        caption: '无分类器引导',
        tex: String.raw`\hat{\epsilon} = \epsilon_\theta(x_t, \varnothing) + s\big(\epsilon_\theta(x_t, c) - \epsilon_\theta(x_t, \varnothing)\big)`,
        note: 's>1 时放大「有条件 − 无条件」的方向，提示词贴合度增强但过大失真。'
      }
    ],
    papers: [
      { title: 'High-Resolution Image Synthesis with Latent Diffusion Models', meta: 'Rombach et al. · 2022 · CVPR', url: 'https://arxiv.org/abs/2112.10752' },
      { title: 'Classifier-Free Diffusion Guidance', meta: 'Ho & Salimans · 2022', url: 'https://arxiv.org/abs/2207.12598' }
    ],
    courses: [
      { title: 'Hugging Face · Diffusion Course', meta: '免费实操课', url: 'https://huggingface.co/learn/diffusion-course' }
    ],
    question: {
      q: '潜空间压缩为什么不会把「语义细节」压没？',
      a: '自编码器学的是感知压缩：高频纹理等人类不敏感的信息被丢弃，结构与语义被保留；而扩散模型恰好擅长在潜空间里补全合理细节。压缩去掉了最难建模的像素级随机性，反而让生成更容易。'
    },
    prev: ['ddpm', 'clip']
  },
  {
    id: 'dit',
    chapter: 'multi',
    title: 'DiT：扩散遇见 Transformer',
    en: 'Diffusion Transformer',
    year: 2023,
    lane: 'multi',
    level: ['L1'],
    gist: '把扩散里的 U-Net 换成 Transformer，生成质量随算力平滑缩放，统一了两条技术树。',
    rubric: '两流合一',
    intuition: [
      'U-Net 很强但难以规模化，Transformer 的全部优点恰好相反。DiT 把潜空间切成 patch 当 token，用标准 Transformer block 处理，时间步与文本条件通过自适应归一化注入。',
      '结果与语言模型遥相呼应：DiT 的损失随模型大小/算力呈幂律改善，Gflops 越大 FID 越好。Sora、SD3 等后续系统都建立在 DiT 之上——「万物皆可 Transformer」在生成侧也被验证。'
    ],
    papers: [
      { title: 'Scalable Diffusion Models with Transformers', meta: 'Peebles & Xie · 2023 · ICCV', url: 'https://arxiv.org/abs/2212.09748' },
      { title: 'Scaling Rectified Flow Transformers (SD3)', meta: 'Esser et al. · 2024', url: 'https://arxiv.org/abs/2403.03206' }
    ],
    courses: [
      { title: 'CS231n · Diffusion / DiT 相关内容', meta: 'Stanford', url: 'https://cs231n.stanford.edu/' }
    ],
    question: {
      q: 'DiT 的成功说明「架构创新」还重要吗？',
      a: '重要，但形式变了：不再是发明千奇百怪的新结构，而是找到能让通用骨架生效的「接口」——patch 化、条件注入方式、训练目标。一旦接口打通，Transformer 成熟的规模化工程就可以整体复用。'
    },
    prev: ['sd', 'transformer']
  },
  {
    id: 'sora',
    chapter: 'multi',
    title: '视频生成与世界模拟',
    en: 'Sora / Video Diffusion',
    year: 2024,
    lane: 'multi',
    level: ['L0', 'L1'],
    gist: '把视频当成时空 patch 序列做 DiT 扩散，镜头运动与物理一致性随规模涌现。',
    rubric: '时空成卷',
    intuition: [
      '视频生成的难点在时间维：每一帧都要好，帧与帧还要一致。Sora 的思路是把视频压缩成时空潜块（spacetime patches），统一交给 DiT 处理，不同时长、分辨率的视频都成了同一种 token 流。',
      'OpenAI 称之为「世界模拟器」：模型在预测像素的过程中被迫学到三维结构、运动与部分物理规律。它是否真正理解世界仍有争论，但「规模 + 通用骨架 + 海量数据」这条公式再一次奏效。'
    ],
    papers: [
      { title: 'Video generation models as world simulators', meta: 'OpenAI · 2024 · 技术报告', url: 'https://openai.com/index/video-generation-models-as-world-simulators/' }
    ],
    courses: [
      { title: 'CS231n · 视频生成专题', meta: 'Stanford', url: 'https://cs231n.stanford.edu/' }
    ],
    question: {
      q: '视频模型学会物理规律了吗？争论的核心是什么？',
      a: '核心在「统计拟合 vs 因果模型」：它能生成多数情况下看起来合理的运动，但在反常识场景、精确计数、长期一致性上仍会露馅。支持者认为继续规模化会覆盖这些长尾，批评者认为缺少显式状态与因果推理，像素级预测学不到真正的世界模型。'
    },
    prev: ['dit']
  }
]
