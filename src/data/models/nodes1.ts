import type { ModelNode } from './types'

// 第一章 前史 · 第二章 神经网络基本功 · 第三章 Transformer
export const nodes1: ModelNode[] = [
  {
    id: 'perceptron',
    chapter: 'ante',
    title: '感知机',
    en: 'Perceptron',
    year: 1958,
    lane: 'found',
    level: ['L0', 'L1', 'L2'],
    gist: '第一台会学习的机器：给输入加权求和，超过阈值就点火，错了就调权重。',
    rubric: '万物由此始',
    intuition: [
      '把一台感知机想成一位只会计分的评委：每个特征是一张选票，权重是选票的份量，加起来过了线就举牌。它只会一件事——在特征空间里画一条直线（高维里是一个超平面），把两类点分开。',
      '真正革命的不是这条直线，而是「错了就改」的规则：分错的样本会让权重朝正确方向挪一小步。只要数据线性可分，这个笨拙的过程数学上保证收敛。1969 年 Minsky 指出它连 XOR 都学不会，第一次寒冬随之而来——问题不在学习规则，而在单层表示太穷。'
    ],
    math: [
      {
        caption: '加权求和 + 阶跃',
        tex: String.raw`y = \mathbb{1}\!\left[\sum_{i} w_i x_i + b \ge 0\right]`,
        note: '一个超平面 w·x+b=0 把空间切成两半。'
      },
      {
        caption: '感知机学习规则',
        tex: String.raw`w \leftarrow w + \eta\,(y - \hat{y})\,x`,
        note: '分对不动，分错就把权重往标签方向推 η 步。'
      }
    ],
    code: {
      title: '30 行实现一个会学 AND 的感知机',
      lang: 'python',
      body: `import numpy as np

X = np.array([[0,0],[0,1],[1,0],[1,1]], dtype=float)
y = np.array([0, 0, 0, 1])              # AND
w, b, lr = np.zeros(2), 0.0, 0.1

for epoch in range(20):
    errors = 0
    for xi, yi in zip(X, y):
        pred = int(w @ xi + b >= 0)     # 阶跃
        delta = yi - pred
        w += lr * delta * xi            # 错了才更新
        b += lr * delta
        errors += abs(delta)
    if errors == 0:
        break

print("epochs:", epoch + 1, "w:", w, "b:", b)
print([int(w @ xi + b >= 0) for xi in X])  # [0 0 0 1]`
    },
    papers: [
      { title: 'The Perceptron: A Probabilistic Model for Information Storage and Organization in the Brain', meta: 'Rosenblatt · 1958 · Psychological Review', url: 'https://doi.org/10.1037/h0042519' }
    ],
    courses: [
      { title: 'CS231n · 神经网络简史部分', meta: 'Stanford · 公开课', url: 'https://cs231n.stanford.edu/' },
      { title: '动手学深度学习 · 多层感知机章节', meta: 'D2L · 中文可读', url: 'https://d2l.ai' }
    ],
    question: {
      q: '为什么单层感知机学不会 XOR？加深一层为什么就行了？',
      a: 'XOR 的四点分布不存在任何一条直线能把正负类分开，而感知机的全部表达能力就是一个超平面。加一层隐藏层后，第一层的多个超平面把空间切成若干区域，第二层再对这些区域做组合，等于把「折线/分段」引入了决策边界，XOR 自然可分。这就是「深度=组合简单边界」的最初直觉。'
    }
  },
  {
    id: 'ngram',
    chapter: 'ante',
    title: 'n-gram 语言模型',
    en: 'n-gram Language Model',
    year: 1948,
    yearLabel: '1948–2003',
    lane: 'found',
    level: ['L0', 'L1', 'L2'],
    gist: '语言模型的第一种形态：数清「前面 n−1 个词后面常跟什么」，用频率当概率。',
    rubric: '计数即智能',
    intuition: [
      '香农在 1948 年把通信看成「猜下一个符号」的游戏，这正是今天所有大模型的原始定义。n-gram 的做法朴素到底：把语料里所有长度为 n 的片段数一遍，下一个词的概率就是条件频率。',
      '它的天花板也同样朴素：n 稍大，绝大多数片段从未出现过（数据稀疏），只能靠平滑硬撑；n 稍小，又记不住长距离依赖。大模型并没有推翻这个目标函数，只是把「数频率」换成了「用神经网络学条件概率」。'
    ],
    math: [
      {
        caption: '链式法则 + 马尔可夫近似',
        tex: String.raw`P(w_{1:T}) = \prod_{t=1}^{T} P(w_t \mid w_{t-n+1:t-1}), \qquad P(w_t \mid \cdot) = \frac{C(w_{t-n+1:t})}{C(w_{t-n+1:t-1})}`
      },
      {
        caption: '加一平滑（Laplace）',
        tex: String.raw`P(w_t \mid \cdot) = \frac{C(\cdot, w_t) + 1}{C(\cdot) + V}`,
        note: 'V 是词表大小；没见过的组合也分一点概率，避免整句归零。'
      }
    ],
    code: {
      title: '一个能接龙的 bigram',
      lang: 'python',
      body: `from collections import defaultdict, Counter
import random

text = "the cat sat on the mat the cat ate the rat"
words = text.split()
table = defaultdict(Counter)
for a, b in zip(words, words[1:]):
    table[a][b] += 1

def step(word):
    cand = table[word]
    return random.choices(list(cand), weights=cand.values())[0]

w, out = "the", ["the"]
for _ in range(8):
    w = step(w)
    out.append(w)
print(" ".join(out))`
    },
    demo: 'ngram',
    papers: [
      { title: 'A Mathematical Theory of Communication', meta: 'Shannon · 1948 · Bell System Technical Journal', url: 'https://doi.org/10.1002/j.1538-7305.1948.tb01338.x' }
    ],
    courses: [
      { title: 'CS224n · 第一讲 Language Models', meta: 'Stanford · 从 n-gram 讲起', url: 'https://web.stanford.edu/class/cs224n/' }
    ],
    question: {
      q: '既然 n-gram 和 GPT 优化的是同一个目标，为什么 GPT 强这么多？',
      a: '差别在条件概率的估计方式。n-gram 把每种上下文当成独立类别去数频率，泛化能力为零；神经网络把上下文压缩成连续向量，语义相近的上下文共享参数，没见过「猫追狗」也能借「猫追兔」的经验。目标没变，估计器从查表变成了泛化。'
    },
    prev: ['perceptron']
  },
  {
    id: 'word2vec',
    chapter: 'ante',
    title: '词向量 word2vec',
    en: 'word2vec / Distributed Representations',
    year: 2013,
    lane: 'found',
    level: ['L0', 'L1', 'L2', 'L3'],
    gist: '让「意思」变成坐标：词被嵌入连续空间，语义关系成了向量之间的方向。',
    rubric: '语义成几何',
    intuition: [
      '在 one-hot 里，「猫」和「狗」的距离和「猫」与「微积分」一样远——词表里没有语义。word2vec 用一个极简单的任务逼出了语义：用一个词预测它周围的词（Skip-gram），能共享上下文的词就被挤到向量的近邻。',
      '副产物震惊了整个领域：king − man + woman ≈ queen。词与词的关系被编码成了方向。从此「先把离散符号嵌进连续空间」成了所有模态的标准开场，Transformer 的第一层仍然是它。'
    ],
    math: [
      {
        caption: 'Skip-gram 的 softmax 目标',
        tex: String.raw`\max \frac{1}{T}\sum_{t=1}^{T}\sum_{-c\le j\le c,\ j\ne 0} \log \frac{\exp(v_{w_{t+j}}'^{\top} v_{w_t})}{\sum_{w\in V}\exp(v_w'^{\top} v_{w_t})}`
      },
      {
        caption: '负采样：把大 softmax 拆成小 logistic',
        tex: String.raw`\log \sigma(v_{w_O}'^{\top} v_{w_I}) + \sum_{k=1}^{K} \mathbb{E}_{w_k \sim P_n}\left[\log \sigma(-v_{w_k}'^{\top} v_{w_I})\right]`,
        note: '每次只把 1 个正样本推高、K 个负样本压低，免去全词表归一化。'
      }
    ],
    code: {
      title: '用 NumPy 写 Skip-gram 负采样（骨架）',
      lang: 'python',
      body: `import numpy as np

V, D, K = 1000, 64, 5
E  = np.random.randn(V, D) * 0.01   # 输入嵌入
E2 = np.zeros((V, D))               # 输出嵌入

def sgns_step(center, outside, negs, lr=0.05):
    v, u = E[center], E2[outside]
    # 正样本: maximize log sigmoid(u·v)
    g = 1 / (1 + np.exp(-u @ v))
    grad_v = (1 - g) * u
    for n in negs:                  # 负样本: maximize log sigmoid(-un·v)
        un = E2[n]
        gn = 1 / (1 + np.exp(un @ v))
        grad_v -= gn * un
        E2[n] -= lr * (-gn * v)
    E2[outside] += lr * (1 - g) * v
    E[center]  += lr * grad_v`
    },
    demo: 'embed',
    papers: [
      { title: 'Efficient Estimation of Word Representations in Vector Space', meta: 'Mikolov et al. · 2013', url: 'https://arxiv.org/abs/1301.3781' },
      { title: 'Distributed Representations of Words and Phrases and their Compositionality', meta: 'Mikolov et al. · 2013 · 负采样与高频词亚采样', url: 'https://arxiv.org/abs/1310.4546' }
    ],
    courses: [
      { title: 'CS224n · 第 1–2 讲 Word Vectors', meta: 'Stanford · 含推导', url: 'https://web.stanford.edu/class/cs224n/' }
    ],
    question: {
      q: '为什么「预测上下文」这么简单的任务能产出语义？',
      a: '因为任务的可解性依赖语义：要把「猫」的上下文预测好，模型必须把与猫共享语境的词（狗、宠物、毛）映射到相近方向，否则损失降不下去。 embedding 不是被教了语义，而是语义是完成该任务的最省参数的编码方式。'
    },
    prev: ['ngram']
  },

  // ── 第二章 ─────────────────────────────────────────────
  {
    id: 'backprop',
    chapter: 'nn',
    title: '反向传播',
    en: 'Backpropagation',
    year: 1986,
    lane: 'found',
    level: ['L1', 'L2', 'L3'],
    gist: '让「深度」可训练的那台发动机：把误差沿计算图逐层分摊给每个参数。',
    rubric: '错各有责',
    intuition: [
      '一个网络有几百万个旋钮，输出错了一位，该怪谁？反向传播给出的答案是链式法则：损失对任何参数的梯度，都等于「损失对它下游的梯度」乘「它下游对它的梯度」，从输出端一路乘回输入端。',
      '它和自动微分是同一件事的两面：前向时把每个中间量记下来，反向时按相反顺序把梯度退回去。深度学习之后的每一次架构爆炸——CNN、RNN、Transformer——都站在这条算法上；它不生产智能，它让一切结构可以被训练。'
    ],
    math: [
      {
        caption: '链式法则（向量版）',
        tex: String.raw`\frac{\partial \mathcal{L}}{\partial W^{(l)}} = \delta^{(l+1)}\,(a^{(l)})^{\top}, \qquad \delta^{(l)} = \big(W^{(l+1)}\big)^{\top}\delta^{(l+1)} \odot \sigma'(z^{(l)})`
      },
      {
        caption: '计算量直觉',
        tex: String.raw`\text{cost(backward)} \approx 2 \times \text{cost(forward)}`,
        note: '一次前向 + 一次反向 ≈ 3 倍前向开销，却换来全部参数的梯度——这是它能规模化的原因。'
      }
    ],
    code: {
      title: '手写两层 MLP 的前向与反向',
      lang: 'python',
      body: `import numpy as np

def init(d=2, h=16):
    rng = np.random.default_rng(0)
    return dict(W1=rng.normal(0,.5,(d,h)), b1=np.zeros(h),
                W2=rng.normal(0,.5,(h,1)), b2=np.zeros(1))

def forward(p, X):
    z1 = X @ p['W1'] + p['b1']
    a1 = np.tanh(z1)
    z2 = a1 @ p['W2'] + p['b2']
    return z1, a1, 1/(1+np.exp(-z2))     # 二分类概率

def backward(p, X, y, lr=.5):
    z1, a1, prob = forward(p, X)
    n = len(X)
    dz2 = (prob - y.reshape(-1,1)) / n    # BCE + sigmoid 的合体梯度
    p['W2'] -= lr * (a1.T @ dz2)
    p['b2'] -= lr * dz2.sum(0)
    da1 = dz2 @ p['W2'].T
    dz1 = da1 * (1 - np.tanh(z1)**2)      # 逐层回传
    p['W1'] -= lr * (X.T @ dz1)
    p['b1'] -= lr * dz1.sum(0)
    return -(y*np.log(prob.ravel()+1e-9)
             +(1-y)*np.log(1-prob.ravel()+1e-9)).mean()`
    },
    demo: 'mlp',
    papers: [
      { title: 'Learning representations by back-propagating errors', meta: 'Rumelhart, Hinton & Williams · 1986 · Nature', url: 'https://doi.org/10.1038/323533a0' }
    ],
    courses: [
      { title: 'Karpathy · Zero to Hero 第 1 集 micrograd', meta: '手搓自动微分，最推荐', url: 'https://karpathy.ai/zero-to-hero.html' },
      { title: 'CS231n · Backpropagation 讲义', meta: 'Stanford · 计算图视角', url: 'https://cs231n.stanford.edu/' }
    ],
    question: {
      q: '为什么深层网络会梯度消失？',
      a: '因为梯度是一串雅可比矩阵的连乘。若每层的奇异值平均小于 1（比如 sigmoid 导数最大只有 0.25），连乘几十次后梯度指数级衰减到 0；反之则爆炸。残差连接、归一化、合适的初始化，本质上都是在让这串连乘的「有效增益」维持在 1 附近。'
    },
    prev: ['perceptron']
  },
  {
    id: 'lenet',
    chapter: 'nn',
    title: '卷积网络 LeNet',
    en: 'Convolutional Networks / LeNet-5',
    year: 1998,
    yearLabel: '1989–2012',
    lane: 'found',
    level: ['L1', 'L2'],
    gist: '把「局部 + 平移不变」写进结构：小窗口扫图，同一组权重到处复用。',
    rubric: '归纳偏置',
    intuition: [
      '全连接网络看一张图，等于假设像素之间毫无结构；卷积则把两条先验直接焊进架构：相关性是局部的（先看小窗口），特征是平移不变的（同一个边缘检测器扫全图）。参数因此暴减，泛化因此变好。',
      'LeNet 在手写邮编上商用成功，2012 年 AlexNet 靠 GPU + 大数据把同一思想引爆到 ImageNet。给今天的大模型留下的遗产是：架构的价值在于把正确的先验变成参数效率，Transformer 里的卷积变体、多模态编码器仍在这条线上。'
    ],
    math: [
      {
        caption: '离散卷积（严格说是互相关）',
        tex: String.raw`(I * K)_{i,j} = \sum_{u}\sum_{v} I_{i+u,\,j+v}\,K_{u,v}`,
        note: '同一个 K 在所有 (i,j) 上复用——参数共享是省参数的真正来源。'
      }
    ],
    code: {
      title: '一个 3×3 卷积的直白实现',
      lang: 'python',
      body: `import numpy as np

def conv2d(img, kernel):
    H, W = img.shape
    kh, kw = kernel.shape
    out = np.zeros((H-kh+1, W-kw+1))
    for i in range(out.shape[0]):
        for j in range(out.shape[1]):
            patch = img[i:i+kh, j:j+kw]
            out[i, j] = (patch * kernel).sum()
    return out

edge = np.array([[-1,-1,-1],
                 [ 0, 0, 0],
                 [ 1, 1, 1]])          # 水平边缘检测器
img = np.random.randint(0, 255, (8, 8))
print(conv2d(img.astype(float), edge).shape)  # (6, 6)`
    },
    papers: [
      { title: 'Gradient-Based Learning Applied to Document Recognition', meta: 'LeCun et al. · 1998 · Proceedings of the IEEE', url: 'https://ieeexplore.ieee.org/document/726791' },
      { title: 'ImageNet Classification with Deep Convolutional Neural Networks', meta: 'Krizhevsky, Sutskever & Hinton · 2012 · AlexNet', url: 'https://arxiv.org/abs/1102.0183' }
    ],
    courses: [
      { title: 'CS231n · Convolutional Networks 全章', meta: 'Stanford · 这门课的主线', url: 'https://cs231n.stanford.edu/' }
    ],
    question: {
      q: 'Transformer 没有卷积的归纳偏置，为什么反而赢了？',
      a: '归纳偏置是「数据少时的免费午餐，数据多时的枷锁」。当数据和算力足够大，让模型自己学出「该看哪里」比预先规定「只看局部」上限更高。ViT 用大数据训出的注意力图会自发长出类似卷积的局部模式——先验可以被学出来，而不是必须被写死。'
    },
    prev: ['backprop']
  },
  {
    id: 'lstm',
    chapter: 'nn',
    title: 'RNN 与 LSTM',
    en: 'Recurrent Networks / LSTM',
    year: 1997,
    yearLabel: '1986–2014',
    lane: 'found',
    level: ['L1', 'L2'],
    gist: '让网络带上记忆：边读边维护一个隐状态，门控决定记什么、忘什么。',
    rubric: '以态载忆',
    intuition: [
      'RNN 读句子像人读书：每读一个词就更新一次脑内状态 h。理论上 h 能携带整段历史，但朴素 RNN 的梯度要在时间上连乘几十次，长句子后半段的误差传不回开头。',
      'LSTM 的解法是一条「记忆传送带」：细胞状态 c 可以几乎无衰减地贯穿时间，再由输入门、遗忘门、输出门三个 sigmoid 开关决定写入多少、保留多少、露出多少。它统治了 1997–2017 年的序列建模，也留下了挥之不去的瓶颈——必须逐词串行。'
    ],
    math: [
      {
        caption: 'LSTM 的六个方程',
        tex: String.raw`\begin{aligned} f_t &= \sigma(W_f[x_t;h_{t-1}]+b_f), \quad i_t = \sigma(W_i[\cdot]), \quad o_t = \sigma(W_o[\cdot])\\ \tilde{c}_t &= \tanh(W_c[\cdot]), \qquad c_t = f_t \odot c_{t-1} + i_t \odot \tilde{c}_t\\ h_t &= o_t \odot \tanh(c_t) \end{aligned}`,
        note: 'c_t 的更新是加法而非矩阵连乘，梯度有了直通车道。'
      }
    ],
    code: {
      title: '一个 LSTM 时间步的 NumPy 实现',
      lang: 'python',
      body: `import numpy as np
sig = lambda x: 1/(1+np.exp(-x))

class LSTMStep:
    def __init__(self, d, h):
        rng = np.random.default_rng(0)
        self.W = rng.normal(0, .1, (d+h, 4*h))  # i,f,o,g 一次算出
        self.b = np.zeros(4*h)
    def __call__(self, x, h, c):
        H = h.shape[-1]
        z = np.concatenate([x, h]) @ self.W + self.b
        i, f, o, g = np.split(z, 4, axis=-1)
        i, f, o, g = sig(i), sig(f), sig(o), np.tanh(g)
        c = f*c + i*g
        return o*np.tanh(c), c`
    },
    papers: [
      { title: 'Long Short-Term Memory', meta: 'Hochreiter & Schmidhuber · 1997 · Neural Computation', url: 'https://doi.org/10.1162/neco.1997.9.8.1735' }
    ],
    courses: [
      { title: 'Karpathy · Zero to Hero 第 2–4 集', meta: '从 bigram 到手写 RNN', url: 'https://karpathy.ai/zero-to-hero.html' },
      { title: 'CS224n · RNN/LSTM 两讲', meta: 'Stanford', url: 'https://web.stanford.edu/class/cs224n/' }
    ],
    question: {
      q: 'LSTM 解决了梯度问题，为什么还是被 Transformer 取代？',
      a: '两个瓶颈：串行——第 t 步必须等第 t−1 步算完，GPU 的并行能力用不上；瓶颈通道——无论句子多长，所有历史都要压进固定维度的 h。注意力让任意两个位置直接通信且整句并行，这两个瓶颈同时消失。'
    },
    prev: ['backprop']
  },
  {
    id: 'bahdanau',
    chapter: 'nn',
    title: '注意力的萌芽',
    en: 'Bahdanau Attention / Seq2Seq',
    year: 2014,
    yearLabel: '2014–2015',
    lane: 'arch',
    level: ['L1', 'L2'],
    gist: '翻译时不再只盯最后一个隐状态，而是学会「回头看」源句子的每个词。',
    rubric: '回首一望',
    intuition: [
      '早期 seq2seq 把整句英文压进一个向量再逐词生成法文，长句必崩——一个向量装不下。Bahdanau 的改进直觉得近乎朴素：生成每个目标词时，给源句所有隐状态打分，按分数加权求和，当作这一步的「参考资料」。',
      '这一步把「对齐」从人工规则变成了可学习参数，也第一次展示出注意力的全部要素：query（我要生成什么）、key（源句各词的索引）、value（各词的内容）。三年后，把循环拿掉、只留这套打分机制，就是 Transformer。'
    ],
    math: [
      {
        caption: '对齐打分与加权上下文',
        tex: String.raw`e_{ij} = a(s_{i-1}, h_j), \qquad \alpha_{ij} = \frac{\exp(e_{ij})}{\sum_k \exp(e_{ik})}, \qquad c_i = \sum_j \alpha_{ij} h_j`
      }
    ],
    code: {
      title: '加性注意力（Bahdanau）',
      lang: 'python',
      body: `import numpy as np

def additive_attention(s, H, Wa, Ua, va):
    # s: (d,) 解码器状态  H: (T,d) 编码器所有隐状态
    e = va @ np.tanh(H @ Ua.T + s @ Wa.T)   # (T,)
    alpha = np.exp(e - e.max())
    alpha /= alpha.sum()
    return alpha @ H, alpha                 # 上下文向量 + 注意力权重`
    },
    papers: [
      { title: 'Neural Machine Translation by Jointly Learning to Align and Translate', meta: 'Bahdanau, Cho & Bengio · 2014', url: 'https://arxiv.org/abs/1409.0473' },
      { title: 'Sequence to Sequence Learning with Neural Networks', meta: 'Sutskever, Vinyals & Le · 2014', url: 'https://arxiv.org/abs/1409.3215' }
    ],
    courses: [
      { title: 'CS224n · NMT with Attention', meta: 'Stanford', url: 'https://web.stanford.edu/class/cs224n/' }
    ],
    question: {
      q: '注意力里的 query / key / value 分别对应这里的什么？',
      a: '解码器状态 s 是 query，编码器隐状态 h 既当 key（被打分）又当 value（被加权求和）。Transformer 只是把「打分用的一份 h、求和用的一份 h」拆成两组独立投影，让同一个词能以不同身份参与匹配与被取用。'
    },
    prev: ['lstm']
  },

  // ── 第三章 ─────────────────────────────────────────────
  {
    id: 'self-attention',
    chapter: 'transformer',
    title: '自注意力',
    en: 'Self-Attention / Scaled Dot-Product',
    year: 2017,
    lane: 'arch',
    level: ['L0', 'L1', 'L2', 'L3'],
    gist: '句子里每个词都向所有词发问：「谁对我重要？」然后按重要性取回信息。',
    rubric: '万物互联',
    intuition: [
      '把一句话的每个词想成一间摊位：它举着一张写着需求的牌子（query），其他摊位挂着自家招牌（key）和货物（value）。拿 query 和所有 key 做点积，就得到「匹配度」；softmax 之后按权重把 value 搬回来。所有摊位同时做这件事，就是自注意力。',
      '它一举解决两件事：任意两个词的距离都变成 1（长程依赖不再靠记忆压缩），且整句的计算可以一次性矩阵乘完（GPU 狂喜）。代价是 n² 的配对数量——后面十年的效率工程，大半在和这个平方较劲。'
    ],
    math: [
      {
        caption: '缩放点积注意力',
        tex: String.raw`\mathrm{Attention}(Q,K,V) = \mathrm{softmax}\!\left(\frac{QK^{\top}}{\sqrt{d_k}}\right)V`,
        note: 'QKᵀ 是 n×n 的「谁看谁」矩阵；除以 √d_k 防止点积过大把 softmax 压成 one-hot。'
      },
      {
        caption: '多头：同时看好几种关系',
        tex: String.raw`\mathrm{MultiHead}(X) = \mathrm{Concat}(\mathrm{head}_1,\dots,\mathrm{head}_h)\,W^{O}`,
        note: '每头独立学 Q/K/V 投影：一头看语法，一头看指代，一头看位置邻近。'
      }
    ],
    code: {
      title: '自注意力，15 行 NumPy',
      lang: 'python',
      body: `import numpy as np

def self_attention(X, Wq, Wk, Wv, mask=None):
    Q, K, V = X @ Wq, X @ Wk, X @ Wv
    scores = Q @ K.T / np.sqrt(Q.shape[-1])   # (n,n)
    if mask is not None:                      # 因果掩码：不许看未来
        scores = np.where(mask, scores, -1e9)
    scores -= scores.max(axis=-1, keepdims=True)
    A = np.exp(scores)
    A /= A.sum(axis=-1, keepdims=True)        # softmax
    return A @ V, A

n, d, dk = 6, 32, 16
rng = np.random.default_rng(0)
X = rng.normal(size=(n, d))
W = [rng.normal(0, .2, (d, dk)) for _ in range(3)]
mask = np.tril(np.ones((n, n), dtype=bool))
out, A = self_attention(X, *W, mask=mask)
print(out.shape, A[0].round(3))`
    },
    demo: 'attention',
    papers: [
      { title: 'Attention Is All You Need', meta: 'Vaswani et al. · 2017 · 自注意力的正典', url: 'https://arxiv.org/abs/1706.03762' },
      { title: 'The Illustrated Transformer', meta: 'Jay Alammar · 最好的图解', url: 'https://jalammar.github.io/illustrated-transformer/' }
    ],
    courses: [
      { title: 'Karpathy · Zero to Hero 第 7 集', meta: '从零写出 GPT 的注意力', url: 'https://karpathy.ai/zero-to-hero.html' },
      { title: 'CS336 · Transformer 架构与注意力', meta: 'Stanford · LLM from scratch', url: 'https://stanford-cs336.github.io/spring2025/' }
    ],
    question: {
      q: '为什么要除以 √d_k？不除会怎样？',
      a: '若 q、k 各分量近似独立、方差为 1，则点积的方差约为 d_k。维度越大，点积绝对值越大，softmax 越饱和，梯度越接近 0。除以 √d_k 把方差拉回约 1，让 softmax 留在「软」的区间，训练才稳定。'
    },
    prev: ['bahdanau']
  },
  {
    id: 'transformer',
    chapter: 'transformer',
    title: 'Transformer 整体架构',
    en: 'The Transformer',
    year: 2017,
    lane: 'arch',
    level: ['L1', 'L2', 'L3'],
    gist: '把循环彻底拿掉：注意力 + 前馈 + 残差 + 归一化堆成塔，成为之后所有大模型的通用骨架。',
    rubric: '自此一统',
    intuition: [
      '一个 Transformer block 只做两件事：token 之间交换信息（注意力），每个 token 独自加工信息（前馈网络）。残差连接让梯度有高速公路，层归一化让每层的输入分布稳定，几十层就这样叠了起来。',
      '原论文是编码器—解码器结构做翻译；GPT 只留解码器、加因果掩码做「预测下一个词」，BERT 只留编码器做「理解」。同一块积木，三种读法，之后七年的所有大模型都只是在这个骨架上加规模、加数据、加训练技巧。'
    ],
    math: [
      {
        caption: '一个 block（Pre-LN 现代写法）',
        tex: String.raw`\begin{aligned} X &\leftarrow X + \mathrm{MHA}(\mathrm{LN}(X))\\ X &\leftarrow X + \mathrm{FFN}(\mathrm{LN}(X)), \qquad \mathrm{FFN}(x) = W_2\,\phi(W_1 x) \end{aligned}`,
        note: 'φ 原来是 ReLU，现代模型多用 GELU/SwiGLU；Pre-LN 比原版 Post-LN 更易训练深层。'
      },
      {
        caption: '参数量速算',
        tex: String.raw`\text{FFN 参数} \approx 2 \times d \times 4d = 8d^2 \;\gg\; \text{MHA 参数} \approx 4d^2`,
        note: '一个 block 里约 2/3 的参数在 FFN——它才是「知识仓库」，注意力更像「信息路由」。'
      }
    ],
    code: {
      title: '最小 decoder block（PyTorch）',
      lang: 'python',
      body: `import torch.nn as nn

class Block(nn.Module):
    def __init__(self, d, heads, mult=4):
        super().__init__()
        self.ln1, self.ln2 = nn.LayerNorm(d), nn.LayerNorm(d)
        self.attn = nn.MultiheadAttention(d, heads, batch_first=True)
        self.ffn = nn.Sequential(
            nn.Linear(d, mult*d), nn.GELU(), nn.Linear(mult*d, d))
    def forward(self, x):
        n = x.shape[1]
        mask = nn.Transformer.generate_square_subsequent_mask(n, x.device)
        h = self.ln1(x)
        a, _ = self.attn(h, h, h, attn_mask=mask, need_weights=False)
        x = x + a
        return x + self.ffn(self.ln2(x))`
    },
    papers: [
      { title: 'Attention Is All You Need', meta: 'Vaswani et al. · 2017', url: 'https://arxiv.org/abs/1706.03762' },
      { title: 'The Annotated Transformer', meta: 'Harvard NLP · 逐行带代码', url: 'https://nlp.seas.harvard.edu/annotated-transformer/' }
    ],
    courses: [
      { title: 'CS336 · 作业一：手写 Transformer', meta: 'Stanford · 从零实现并训练', url: 'https://stanford-cs336.github.io/spring2025/' },
      { title: 'Karpathy · nanoGPT', meta: '300 行可复现 GPT-2', url: 'https://github.com/karpathy/nanoGPT' }
    ],
    question: {
      q: '为什么 Transformer 比 LSTM 更容易「做大」？',
      a: '三点：训练时整句并行，硬件利用率随规模线性受益；残差 + 归一化让上百层可优化；注意力的参数与计算解耦——序列变长主要涨计算不涨参数，便于用同一份权重处理任意上下文。规模化不是它的附属品，而是它天生的性质。'
    },
    prev: ['self-attention']
  },
  {
    id: 'rope',
    chapter: 'transformer',
    title: '位置编码与 RoPE',
    en: 'Positional Encoding / RoPE',
    year: 2021,
    yearLabel: '2017 → 2021',
    lane: 'arch',
    level: ['L1', 'L2'],
    gist: '注意力本身看不见顺序，必须额外告诉它「谁在第几位」；RoPE 用旋转把位置写进向量。',
    rubric: '序从何来',
    intuition: [
      '把句子打乱，自注意力的输出集合不变——它对顺序完全免疫。最早的做法是给每个位置生成一个正弦/余弦向量加到 embedding 上，像给每个词盖一枚「第几号」的钢印。',
      'RoPE 换了个更优雅的角度：不给向量加位置，而是把 query 和 key 按位置旋转一个角度。两个向量点积只感知相对转角，于是「相对位置」天然进入了注意力分数，外推到更长上下文也更稳。今天主流开源模型几乎清一色用它。'
    ],
    math: [
      {
        caption: '二维旋转（每两个维度一组）',
        tex: String.raw`\begin{pmatrix} q_1' \\ q_2' \end{pmatrix} = \begin{pmatrix} \cos m\theta_i & -\sin m\theta_i \\ \sin m\theta_i & \cos m\theta_i \end{pmatrix} \begin{pmatrix} q_1 \\ q_2 \end{pmatrix}, \qquad \theta_i = 10000^{-2i/d}`
      },
      {
        caption: '点积自动变成相对位置',
        tex: String.raw`\langle R_m q,\; R_n k \rangle = q^{\top} R_{n-m}\, k`,
        note: '旋转矩阵满足 R_mᵀR_n = R_{n−m}，所以注意力分数只依赖距离 n−m。'
      }
    ],
    code: {
      title: 'RoPE 的 NumPy 实现',
      lang: 'python',
      body: `import numpy as np

def rope(x, base=10000.0):
    # x: (n, d) 每行一个位置的 q 或 k
    n, d = x.shape
    pos = np.arange(n)[:, None]
    inv = base ** (-np.arange(0, d, 2) / d)   # (d/2,)
    ang = pos * inv                            # (n, d/2)
    cos, sin = np.cos(ang), np.sin(ang)
    x1, x2 = x[:, 0::2], x[:, 1::2]
    out = np.empty_like(x)
    out[:, 0::2] = x1*cos - x2*sin
    out[:, 1::2] = x1*sin + x2*cos
    return out`
    },
    demo: 'rope',
    papers: [
      { title: 'RoFormer: Enhanced Transformer with Rotary Position Embedding', meta: 'Su et al. · 2021', url: 'https://arxiv.org/abs/2104.09864' }
    ],
    courses: [
      { title: 'CS336 · 位置编码一节', meta: 'Stanford', url: 'https://stanford-cs336.github.io/spring2025/' }
    ],
    question: {
      q: '为什么 RoPE 比「加性绝对位置」更适合长上下文？',
      a: '加性编码把位置和内容混在一起，且第 N 位的编码在训练长度之外从未见过；RoPE 只把相对距离注入注意力分数，模型学到的是「相隔 k 个位置该如何衰减/匹配」的函数，配合位置插值等技巧可以比较体面地外推到数倍训练长度。'
    },
    prev: ['transformer']
  }
]
