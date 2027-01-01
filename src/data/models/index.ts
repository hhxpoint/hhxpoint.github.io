import type { Chapter, Lane, ModelNode } from './types'
import { nodes1 } from './nodes1'
import { nodes2 } from './nodes2'
import { nodes3 } from './nodes3'
import { nodes4 } from './nodes4'

export type { ModelNode, Chapter, Lane } from './types'

export const chapters: Chapter[] = [
  { id: 'ante', no: '01', title: '前史：智能的两种原型', latin: 'Ante Transformer', rubric: '追本溯源', intro: '在注意力统治世界之前，智能已经有两种原型：会调权重的感知机，与会数频率的语言模型。今天的大模型，正是这两支血脉的合流。' },
  { id: 'nn', no: '02', title: '神经网络基本功', latin: 'Fundamenta', rubric: '地基四桩', intro: '反向传播让深度可训练，卷积证明先验的价值，LSTM 带来记忆，注意力在机器翻译里萌芽。四块地基，撑起后来的一切。' },
  { id: 'transformer', no: '03', title: 'Transformer 革命', latin: 'Attentio Est Omnia', rubric: '拆开来看', intro: '2017 年那篇八页论文，把序列建模的规则全部重写。这一章把自注意力、整体架构与位置编码拆到公式级。' },
  { id: 'pretrain', no: '04', title: '预训练时代', latin: 'Prae-instructio', rubric: '先训后用', intro: 'ELMo 让词义随上下文流动，GPT 与 BERT 确立两条路线，GPT-3 则证明：规模本身会催生新能力。' },
  { id: 'scale', no: '05', title: '缩放定律与数据', latin: 'Leges Scalae', rubric: '幂律为纲', intro: '损失随规模呈幂律下降，进步第一次可以外推。参数、数据、算力如何配比，成为大模型时代的第一性工程学。' },
  { id: 'align', no: '06', title: '对齐：从续写到助手', latin: 'Ad Hominem', rubric: '以人为师', intro: '预训练模型只是博学的续写机器。RLHF、宪法式 AI 与 DPO，用三种不同的办法把它调教成听得懂话的助手。' },
  { id: 'open', no: '07', title: '开源大爆发', latin: 'Aperta Pondera', rubric: '权重既出', intro: 'LLaMA 放出权重，Qwen 补全中文谱系，Mixtral 与 DeepSeek 把 MoE 和工程效率推到极限。能力不再只属于巨头。' },
  { id: 'reason', no: '08', title: '推理模型', latin: 'Catena Rationis', rubric: '落笔成思', intro: '思维链把思考外化为文本，o1 与 R1 用强化学习把思考训进模型，推理时计算成为第二条缩放曲线。' },
  { id: 'multi', no: '09', title: '多模态与生成', latin: 'Formae Omnium', rubric: '逆噪生形', intro: 'CLIP 对齐图文，扩散模型从噪声里显影世界，DiT 让两条技术树合流，视频生成开始逼近世界模拟。' },
  { id: 'agent', no: '10', title: '智能体与检索', latin: 'Agentia', rubric: '思行相间', intro: 'RAG 让模型开卷作答，ReAct 把思考接到行动，工具调用与 MCP 则把整个世界变成它的外设。' },
  { id: 'eng', no: '11', title: '效率与工程', latin: 'Ars Efficientiae', rubric: '算半功倍', intro: 'FlashAttention 重排内存，量化压缩位宽，蒸馏搬运能力，推理引擎像操作系统一样调度显存。论文到服务的距离，全靠这一章。' },
  { id: 'frontier', no: '12', title: '前沿与未解', latin: 'In Limine', rubric: '峰回路转', intro: '可解释性在给黑盒做解剖，世界模型争论理解何为，缩放曲线寻找下一段斜率，记忆与持续学习指向会生长的智能。' }
]

export const lanes: Lane[] = [
  { id: 'found', title: '基础与前史', latin: 'Fundamenta' },
  { id: 'arch', title: '架构与预训练', latin: 'Architectura' },
  { id: 'scale', title: '规模与数据', latin: 'Scala' },
  { id: 'align', title: '对齐', latin: 'Alignatio' },
  { id: 'open', title: '开源', latin: 'Aperta' },
  { id: 'reason', title: '推理', latin: 'Ratio' },
  { id: 'multi', title: '多模态', latin: 'Formae' },
  { id: 'agent', title: '智能体', latin: 'Agentia' },
  { id: 'eng', title: '工程', latin: 'Efficientia' },
  { id: 'frontier', title: '前沿', latin: 'Limina' }
]

export const allNodes: ModelNode[] = [...nodes1, ...nodes2, ...nodes3, ...nodes4]

export const nodeById = new Map(allNodes.map((n) => [n.id, n]))

export const nextOf = new Map<string, string[]>()
for (const n of allNodes) {
  for (const p of n.prev ?? []) {
    if (!nextOf.has(p)) nextOf.set(p, [])
    nextOf.get(p)!.push(n.id)
  }
}

export const nodesOfChapter = (chapterId: string): ModelNode[] =>
  allNodes.filter((n) => n.chapter === chapterId)

export const timeline = [...allNodes].sort((a, b) => a.year - b.year || a.title.localeCompare(b.title))

export const demoCount = new Set(allNodes.map((n) => n.demo).filter(Boolean)).size

export const levelLegend = [
  { id: 'L0', text: '看演示 · 不调公式也能建立直觉' },
  { id: 'L1', text: '懂直觉 · 能向别人讲清来龙去脉' },
  { id: 'L2', text: '会推导 · 公式与训练目标能手推' },
  { id: 'L3', text: '能复现 · 最小代码能独立写出并跑通' }
] as const

export interface RouteStep { text: string; node?: string }
export interface Route { id: string; title: string; time: string; audience: string; steps: RouteStep[] }

export const routes: Route[] = [
  {
    id: 'overview',
    title: '速览线 · 建立全景',
    time: '约 3 小时',
    audience: '零基础或想快速串起脉络的读者',
    steps: [
      { text: '先玩三个演示：自注意力、温度采样、扩散去噪，各 5 分钟', node: 'self-attention' },
      { text: '读「前史」两节：感知机与 n-gram，知道智能的两种原型', node: 'ngram' },
      { text: '精读 Transformer 一章的直觉部分，公式可暂缓', node: 'transformer' },
      { text: '沿 GPT-1 → GPT-3 读预训练主线，理解「预测下一个词」', node: 'gpt3' },
      { text: '读 RLHF 与 R1，理解「助手」与「推理者」如何被训出来', node: 'r1' },
      { text: '回到顶部脉络图，把每个节点讲给自己听一遍' }
    ]
  },
  {
    id: 'system',
    title: '系统线 · 扎实内功',
    time: '约 30–40 小时',
    audience: '有 Python 与线代基础，想系统掌握的读者',
    steps: [
      { text: '跟 Karpathy Zero to Hero 前 4 集，手写 micrograd 与 bigram', node: 'backprop' },
      { text: '完成本卷 L2 级数学：注意力、softmax、RoPE、MLM、BPE', node: 'self-attention' },
      { text: '跟 CS224n 全课主线：词向量 → RNN → 注意力 → 预训练', node: 'word2vec' },
      { text: '跑通 nanoGPT 在莎士比亚语料上的训练与采样', node: 'gpt2' },
      { text: '精读 Kaplan + Chinchilla，用本页缩放演示复现幂律', node: 'chinchilla' },
      { text: '读 InstructGPT + DPO 原文，对比两条对齐路线', node: 'dpo' },
      { text: '读 DeepSeek-V3/R1 技术报告，画出自己的架构图', node: 'r1' },
      { text: '收尾：用「年表」做一遍口述复习，查漏补缺' }
    ]
  },
  {
    id: 'reproduce',
    title: '复现线 · 从零造一个',
    time: '约 100+ 小时',
    audience: '目标是独立训练与改造模型的读者',
    steps: [
      { text: 'CS336 作业一：训练 BPE + 手写 Transformer + 训练循环', node: 'tokenizer' },
      { text: '在单卡上复现 nanoGPT 中等配置，记录完整损失曲线', node: 'gpt2' },
      { text: '实现 RoPE、SwiGLU、RMSNorm，把模型改造成现代形态', node: 'rope' },
      { text: '做一次小缩放实验：3 个尺寸拟合幂律并外推验证', node: 'kaplan' },
      { text: '构造小规模偏好数据，跑通 DPO 训练并做人工评估', node: 'dpo' },
      { text: '在可验证任务上实现 GRPO，观察思维链长度变化', node: 'r1' },
      { text: '手写一个 MCP server，让自己的模型调用真实工具', node: 'mcp' },
      { text: '用 vLLM 部署自己的模型，测吞吐与首 token 延迟', node: 'vllm' }
    ]
  }
]

export const courseShelf = [
  { title: 'CS336 · Language Modeling from Scratch', meta: 'Stanford · 从零训练 LLM 的全流程课', url: 'https://stanford-cs336.github.io/spring2025/' },
  { title: 'CS224n · 深度学习自然语言处理', meta: 'Stanford · 词向量到预训练的主线课', url: 'https://web.stanford.edu/class/cs224n/' },
  { title: 'CS231n · 深度学习计算机视觉', meta: 'Stanford · CNN 与生成模型的地基', url: 'https://cs231n.stanford.edu/' },
  { title: 'Karpathy · Neural Networks: Zero to Hero', meta: '手写一切，最推荐的入门路径', url: 'https://karpathy.ai/zero-to-hero.html' },
  { title: 'CS285 · 深度强化学习', meta: 'Berkeley · RLHF/GRPO 的理论地基', url: 'https://rail.eecs.berkeley.edu/deeprlcourse/' },
  { title: '动手学深度学习 D2L', meta: '中文教材 · 公式代码双配套', url: 'https://d2l.ai' },
  { title: '6.S191 · MIT 深度学习导论', meta: 'MIT · 每年更新的速成课', url: 'https://introtodeeplearning.com/' },
  { title: 'LLM101n', meta: 'Karpathy · 从讲故事到训练 LLM', url: 'https://github.com/karpathy/LLM101n' },
  { title: 'CSDIY · 计算机自学指南', meta: '本卷课程编排方法论的源头', url: 'https://csdiy.wiki' }
]
