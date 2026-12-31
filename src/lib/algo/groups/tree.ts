import { Tracer, arr, cell, tree } from '../builder'
import { catalogItem } from '../catalog'
import type { Algorithm, Cell, Tone, TreeEdgeV, TreeNodeV, TreeView, VarValue } from '../types'

interface BNode {
  id: string
  key: number
  v: number
  d: number
  slot: number
  x: number
  y: number
  l: BNode | null
  r: BNode | null
}

function posOf(pos: number) {
  const d = Math.floor(Math.log2(pos))
  const slot = pos - Math.pow(2, d)
  return { d, slot, x: Math.round((800 * (slot + 0.5)) / Math.pow(2, d)), y: 50 + d * 85 }
}

function buildLevel(line: string): BNode | null {
  const toks = line.trim() ? line.trim().split(/\s+/) : []
  if (!toks.length || toks[0] === 'null' || toks[0] === '#') return null
  const mk = (pos: number, v: number): BNode => ({ id: `n${pos}`, key: pos, v, ...posOf(pos), l: null, r: null })
  const root = mk(1, Number(toks[0]))
  const q: BNode[] = [root]
  let head = 0
  let i = 1
  while (head < q.length && i < toks.length) {
    const cur = q[head++]
    if (i < toks.length && toks[i] !== 'null' && toks[i] !== '#') {
      cur.l = mk(cur.key * 2, Number(toks[i]))
      q.push(cur.l)
    }
    i++
    if (i < toks.length && toks[i] !== 'null' && toks[i] !== '#') {
      cur.r = mk(cur.key * 2 + 1, Number(toks[i]))
      q.push(cur.r)
    }
    i++
  }
  return root
}

function allNodes(root: BNode | null): BNode[] {
  const out: BNode[] = []
  const walk = (u: BNode | null) => {
    if (!u) return
    out.push(u)
    walk(u.l)
    walk(u.r)
  }
  walk(root)
  return out.sort((a, b) => a.key - b.key)
}

function staticView(
  title: string,
  all: BNode[],
  tone: (u: BNode) => { s?: Tone; sub?: string; v?: string | number },
  edgeTone?: (from: BNode, to: BNode) => Tone,
  caption?: string
): TreeView {
  const ids = new Set(all.map((u) => u.id))
  const nodes: TreeNodeV[] = all.map((u) => {
    const st = tone(u)
    return { id: u.id, v: st.v ?? u.v, x: u.x, y: u.y, ...(st.s ? { s: st.s } : {}), ...(st.sub ? { sub: st.sub } : {}) }
  })
  const edges: TreeEdgeV[] = []
  for (const u of all) {
    for (const c of [u.l, u.r]) {
      if (c && ids.has(c.id)) {
        edges.push({ from: u.id, to: c.id, s: edgeTone ? edgeTone(u, c) : 'normal' })
      }
    }
  }
  return tree(title, nodes, edges, caption)
}

function callTreeView(
  title: string,
  all: BNode[],
  tone: (u: BNode) => { s?: Tone; sub?: string; v?: string | number },
  edgeTone: (from: BNode, to: BNode) => Tone,
  caption: string
): TreeView {
  const nodes: TreeNodeV[] = all.map((u) => {
    const st = tone(u)
    return { id: 'c' + u.id, v: st.v ?? `f(${u.v})`, x: u.x, y: u.y, ...(st.s ? { s: st.s } : {}), ...(st.sub ? { sub: st.sub } : {}) }
  })
  const ids = new Set(all.map((u) => u.id))
  const edges: TreeEdgeV[] = []
  for (const u of all) {
    for (const c of [u.l, u.r]) {
      if (c && ids.has(c.id)) edges.push({ from: 'c' + u.id, to: 'c' + c.id, s: edgeTone(u, c) })
    }
  }
  return tree(title, nodes, edges, caption)
}

const CPP_NODE = `struct Node { int v; Node *l, *r; Node(int x): v(x), l(nullptr), r(nullptr) {} };
Node* build(const vector<string>& a) {
    if (a.empty() || a[0] == "null") return nullptr;
    Node* root = new Node(stoi(a[0]));
    vector<Node*> q{root};
    size_t i = 1, head = 0;
    while (head < q.size() && i < a.size()) {
        Node* cur = q[head++];
        if (i < a.size() && a[i] != "null") { cur->l = new Node(stoi(a[i])); q.push_back(cur->l); }
        i++;
        if (i < a.size() && a[i] != "null") { cur->r = new Node(stoi(a[i])); q.push_back(cur->r); }
        i++;
    }
    return root;
}
void destroy(Node* u) { if (u) { destroy(u->l); destroy(u->r); delete u; } }`

const PY_NODE = `class Node:
    def __init__(self, v):
        self.v = v
        self.l = None
        self.r = None

def build(toks):
    if not toks or toks[0] == 'null': return None
    root = Node(int(toks[0]))
    q = [root]
    head, i = 0, 1
    while head < len(q) and i < len(toks):
        cur = q[head]; head += 1
        if i < len(toks) and toks[i] != 'null':
            cur.l = Node(int(toks[i])); q.append(cur.l)
        i += 1
        if i < len(toks) and toks[i] != 'null':
            cur.r = Node(int(toks[i])); q.append(cur.r)
        i += 1
    return root`

const treeDfs: Algorithm = {
  ...catalogItem('tree-dfs'),
  idea: 'DFS 像拿着手电筒沿树枝一路钻到底，走不通再退回上一个岔口。把“打印节点”这句话放在递归左、右子树之前、之间还是之后，就分别得到前序、中序和后序。三种顺序访问的是同一棵树，只是收集值的时机不同。',
  pattern: '一根扁担挑左右：访问语句的位置决定根站在哪儿。',
  invariant: '每次递归调用只处理以 u 为根的子树，返回时该子树所有节点恰好按指定顺序进入 out 一次。',
  pitfalls: [
    '把前序和中序混淆：前序一进节点就输出，中序必须先递归完左子树再输出根。',
    '忘了空节点终止条件，对 null 继续解引用会崩溃。',
    '层序建树时跳过 null 却忘记同步占位，导致后续孩子挂错父节点。'
  ],
  problems: [
    { title: 'LeetCode 144. 二叉树的前序遍历', url: 'https://leetcode.cn/problems/binary-tree-preorder-traversal/' },
    { title: 'LeetCode 94. 二叉树的中序遍历', url: 'https://leetcode.cn/problems/binary-tree-inorder-traversal/' },
    { title: 'LeetCode 145. 二叉树的后序遍历', url: 'https://leetcode.cn/problems/binary-tree-postorder-traversal/' }
  ],
  inputHint: '第 1 行：层序序列（空格分隔的整数或 null，null 表示空节点）；第 2 行：遍历方式 pre（前序）/ in（中序）/ post（后序）。输出一行空格分隔的遍历值。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;
${CPP_NODE}
@@dfs|void dfs(Node* u, const string& mode, vector<int>& out) {
@@null|    if (!u) return;
@@pre|    if (mode == "pre") out.push_back(u->v);
@@left|    dfs(u->l, mode, out);
@@in|    if (mode == "in") out.push_back(u->v);
@@right|    dfs(u->r, mode, out);
@@post|    if (mode == "post") out.push_back(u->v);
}
int main() {
    string line, mode, t;
    getline(cin, line);
    stringstream ss(line);
    vector<string> a;
    while (ss >> t) a.push_back(t);
    getline(cin, mode);
    Node* root = build(a);
    vector<int> out;
    dfs(root, mode, out);
    for (size_t i = 0; i < out.size(); ++i) cout << (i ? " " : "") << out[i];
    cout << "\\n";
    destroy(root);
    return 0;
}
`,
    py: `
import sys
${PY_NODE}
@@dfs|def dfs(u, mode, out):
@@null|    if u is None:
        return
@@pre|    if mode == 'pre':
        out.append(u.v)
@@left|    dfs(u.l, mode, out)
@@in|    if mode == 'in':
        out.append(u.v)
@@right|    dfs(u.r, mode, out)
@@post|    if mode == 'post':
        out.append(u.v)

data = sys.stdin.read().splitlines()
toks = data[0].split() if data and data[0].strip() else []
mode = data[1].strip() if len(data) > 1 else 'pre'
out = []
dfs(build(toks), mode, out)
print(' '.join(map(str, out)))
`
  },
  presets: [
    { label: '经典中序遍历', stdin: '3 9 20 null null 15 7\nin\n', expected: '9 3 15 20 7' },
    { label: '完全二叉树前序', stdin: '1 2 3 4 5 6 7\npre\n', expected: '1 2 4 5 3 6 7' },
    { label: '左右交错后序', stdin: '1 2 3 null 4\npost\n', expected: '4 2 3 1' },
    { label: '左斜链后序退化', stdin: '1 2 null 3 null 4 null 5\npost\n', expected: '5 4 3 2 1' }
  ],
  run(stdin) {
    const lines = stdin.split(/\r?\n/)
    const root = buildLevel(lines[0] || '')
    const mode = (lines[1] || 'pre').trim()
    const modeTag = mode === 'in' ? 'in' : mode === 'post' ? 'post' : 'pre'
    const modeName = modeTag === 'pre' ? '前序' : modeTag === 'in' ? '中序' : '后序'
    const all = allNodes(root)
    const t = new Tracer()
    const out: number[] = []
    const visitNo = new Map<string, number>()
    const stack: BNode[] = []
    const frames = () => stack.map((u) => `dfs(${u.v})`)
    const treeSnap = (cur: BNode | null, cap: string) =>
      staticView('原二叉树（已标访问序号）', all, (u) => {
        if (cur === u) return { s: 'active', sub: 'cur 当前' }
        if (visitNo.has(u.id)) return { s: 'good', sub: `第${visitNo.get(u.id)}个` }
        if (stack.includes(u)) return { s: 'path', sub: '在栈上' }
        return { s: 'normal' }
      }, (a, b) => stack.includes(a) && (stack.includes(b) || b === cur) ? 'active' : 'normal', cap)
    const callSnap = (cur: BNode | null) =>
      callTreeView('递归调用树（每个框对应一次 dfs）', all, (u) => {
        if (cur === u) return { s: 'active', sub: '正在执行' }
        if (visitNo.has(u.id) && !stack.includes(u)) return { s: 'done', sub: '已返回' }
        if (stack.includes(u)) return { s: 'path', sub: '等待子树返回' }
        return { s: 'muted', sub: '尚未调用' }
      }, (a, b) => stack.includes(a) && stack.includes(b) ? 'active' : 'muted', `调用栈深 ${stack.length}`)
    const snap = (cur: BNode | null, noteCap: string) => [
      treeSnap(cur, noteCap),
      callSnap(cur),
      arr('已收集结果 out', out.map((v) => cell(v, 'good')), { caption: `${modeName}序列长度 ${out.length}：${out.join(' ') || '空'}` })
    ]

    t.push('dfs', `开始${modeName}遍历：访问语句放在递归左右子树的${modeTag === 'pre' ? '最前面' : modeTag === 'in' ? '中间' : '最后面'}。`, snap(null, '初始整棵树待命'), { vars: { mode: modeName, outSize: 0 }, phase: '初始化', frames: [] })

    const dfs = (u: BNode | null, parentVal: number | null, side: string) => {
      if (!u) {
        stack.push({ id: 'null', key: -1, v: -1, d: 0, slot: 0, x: 0, y: 0, l: null, r: null })
        t.push('null', `${side}孩子是 null：空递归直接返回，不产生任何输出。`, snap(null, '空指针触底返回'), {
          vars: { parent: parentVal ?? 'root', child: 'null', outSize: out.length }, frames: [...frames().slice(0, -1), 'dfs(null)']
        })
        stack.pop()
        return
      }
      stack.push(u)
      t.push('dfs', `进入 dfs(${u.v})：把节点 ${u.v} 压入调用栈，开始处理这棵子树。`, snap(u, `当前进入节点 ${u.v}`), {
        vars: { u: u.v, depth: stack.length, outSize: out.length }, frames: frames()
      })
      const visit = () => {
        out.push(u.v)
        visitNo.set(u.id, out.length)
        t.push(modeTag, `${modeName}时机：现在记录节点 ${u.v}，它是结果中的第 ${out.length} 个值。`, snap(u, `刚收集值 ${u.v}`), {
          vars: { u: u.v, val: u.v, outSize: out.length, 次序: out.length }, frames: frames(), phase: `${modeName}访问`
        })
      }
      if (modeTag === 'pre') visit()
      t.push('left', `递归左子树：深入节点 ${u.v} 的左分支。`, snap(u, `准备深入 ${u.v} 的左子树`), {
        vars: { u: u.v, next: u.l ? u.l.v : 'null', outSize: out.length }, frames: frames()
      })
      dfs(u.l, u.v, `节点 ${u.v} 的左`)
      if (modeTag === 'in') visit()
      t.push('right', `左子树已处理完，转向节点 ${u.v} 的右子树。`, snap(u, `转向 ${u.v} 的右子树`), {
        vars: { u: u.v, next: u.r ? u.r.v : 'null', outSize: out.length }, frames: frames()
      })
      dfs(u.r, u.v, `节点 ${u.v} 的右`)
      if (modeTag === 'post') visit()
      stack.pop()
    }
    dfs(root, null, '根')
    const stdout = out.join(' ')
    return t.done('dfs', stdout, snap(null, '所有递归已返回'), `遍历结束，输出：${stdout}。`)
  }
}

const treeBfs: Algorithm = {
  ...catalogItem('tree-bfs'),
  idea: 'BFS 像水波一圈圈向外扩散，离根越近的节点越早被看见。秘诀是用队列存“下一波要处理的节点”，并在每轮开始前先数清队列长度 sz——这 sz 个节点恰好属于同一层。弹出它们的同时把孩子排进队尾，下一轮就自动切到下一层。',
  pattern: '按层切队列：每轮先定格长度 sz，一层一层扫。',
  invariant: '队列中节点始终按层号非递减排列，且当前层未处理完之前不会混入更深层的处理动作。',
  pitfalls: [
    '边遍历边动态取 q.length，会把新入队的下一层节点混进当前层。',
    '入队后不立即出队就重复入队，或者忘记判空孩子直接入队。'
  ],
  problems: [
    { title: 'LeetCode 102. 二叉树的层序遍历', url: 'https://leetcode.cn/problems/binary-tree-level-order-traversal/' },
    { title: 'LeetCode 107. 二叉树的层序遍历 II', url: 'https://leetcode.cn/problems/binary-tree-level-order-traversal-ii/' }
  ],
  inputHint: '第 1 行：层序序列（空格分隔的整数或 null，null 表示空节点）。输出一行空格分隔的层序访问值（同层从左到右）。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;
${CPP_NODE}
@@bfs|vector<int> bfs(Node* root) {
@@initQ|    vector<int> out; if (!root) return out; queue<Node*> q; q.push(root);
@@while|    while (!q.empty()) {
@@sz|        int sz = (int)q.size();
@@levelLoop|        for (int i = 0; i < sz; ++i) {
@@pop|            Node* u = q.front(); q.pop(); out.push_back(u->v);
@@pushL|            if (u->l) q.push(u->l);
@@pushR|            if (u->r) q.push(u->r);
        }
    }
@@ret|    return out;
}
int main() {
    string line, t;
    getline(cin, line);
    stringstream ss(line);
    vector<string> a;
    while (ss >> t) a.push_back(t);
    vector<int> out = bfs(build(a));
    for (size_t i = 0; i < out.size(); ++i) cout << (i ? " " : "") << out[i];
    cout << "\\n";
    return 0;
}
`,
    py: `
import sys
from collections import deque
${PY_NODE}
@@bfs|def bfs(root):
@@initQ|    out = []
    if root is None: return out
    q = deque([root])
@@while|    while q:
@@sz|        sz = len(q)
@@levelLoop|        for _ in range(sz):
@@pop|            u = q.popleft()
            out.append(u.v)
@@pushL|            if u.l is not None: q.append(u.l)
@@pushR|            if u.r is not None: q.append(u.r)
@@ret|    return out

data = sys.stdin.read().splitlines()
toks = data[0].split() if data and data[0].strip() else []
print(' '.join(map(str, bfs(build(toks)))))
`
  },
  presets: [
    { label: '经典锯齿层序平铺', stdin: '3 9 20 null null 15 7\n', expected: '3 9 20 15 7' },
    { label: '满二叉树三层', stdin: '1 2 3 4 5 6 7\n', expected: '1 2 3 4 5 6 7' },
    { label: '右斜链每层一个', stdin: '1 null 2 null 3 null 4\n', expected: '1 2 3 4' }
  ],
  run(stdin) {
    const root = buildLevel(stdin)
    const all = allNodes(root)
    const t = new Tracer()
    const levelOf = new Map<string, number>()
    const done = new Set<string>()
    const queue: BNode[] = []
    const out: number[] = []
    if (root) { queue.push(root); levelOf.set(root.id, 0) }

    const snap = (cur: BNode | null, cap: string) => [
      staticView('二叉树（按层扩散）', all, (u) => {
        if (cur === u) return { s: 'active', sub: `L${levelOf.get(u.id)} 弹出` }
        if (done.has(u.id)) return { s: 'done', sub: `L${levelOf.get(u.id)}` }
        if (queue.includes(u)) return { s: 'window', sub: `L${levelOf.get(u.id)} 队列中` }
        return { s: 'muted', sub: '待发现' }
      }, (a, b) => done.has(a.id) && (queue.includes(b) || done.has(b.id)) ? 'active' : 'normal', cap),
      arr('队列 q（队头在左）', queue.map((u) => cell(u.v, u === cur ? 'active' : 'window', `L${levelOf.get(u.id)}`)), {
        pointers: queue.length ? [{ label: 'front', at: 0, tone: 'red' as const }] : [],
        caption: `已输出：${out.join(' ') || '—'}`
      })
    ]

    t.push('initQ', root ? `根节点 ${root.v} 入队，第 0 层准备展开。` : '空树，直接返回。', snap(null, '初始队列放入根节点'), {
      vars: { queueSize: queue.length, level: 0 }, phase: '初始化'
    })
    let level = 0
    while (queue.length) {
      const sz = queue.length
      t.push('sz', `第 ${level} 层开始前队列长度 sz=${sz}：本轮严格处理这 ${sz} 个节点，新入队的孩子留给下一轮。`, snap(null, `锁定第 ${level} 层共 ${sz} 个节点`), {
        vars: { level, sz, queueSize: queue.length }, phase: `第 ${level} 层`
      })
      for (let i = 0; i < sz; i++) {
        const u = queue.shift() as BNode
        done.add(u.id)
        out.push(u.v)
        t.push('pop', `从队头弹出节点 ${u.v} 并输出：它是本层第 ${i + 1}/${sz} 个节点。`, snap(u, `弹出节点 ${u.v}`), {
          vars: { level, cur: u.v, i: i + 1, sz, outSize: out.length }
        })
        if (u.l) {
          queue.push(u.l)
          levelOf.set(u.l.id, level + 1)
          t.push('pushL', `节点 ${u.v} 的左孩子 ${u.l.v} 非空，入队尾并标记属于第 ${level + 1} 层。`, snap(u, `左孩子 ${u.l.v} 入队`), {
            vars: { cur: u.v, child: u.l.v, queueSize: queue.length }
          })
        } else {
          t.push('pushL', `节点 ${u.v} 没有左孩子，跳过入队。`, snap(u, `左孩子为空`), { vars: { cur: u.v, left: 'null', queueSize: queue.length } })
        }
        if (u.r) {
          queue.push(u.r)
          levelOf.set(u.r.id, level + 1)
          t.push('pushR', `节点 ${u.v} 的右孩子 ${u.r.v} 非空，排在队列尾部。`, snap(u, `右孩子 ${u.r.v} 入队`), {
            vars: { cur: u.v, child: u.r.v, queueSize: queue.length }
          })
        } else {
          t.push('pushR', `节点 ${u.v} 没有右孩子，跳过入队。`, snap(u, `右孩子为空`), { vars: { cur: u.v, right: 'null', queueSize: queue.length } })
        }
      }
      t.push('levelLoop', `本层 ${sz} 个节点全部处理完，下一轮切到第 ${level + 1} 层（当前队列 ${queue.length} 人）。`, snap(null, `第 ${level} 层完成`), {
        vars: { level, nextQueue: queue.length }, phase: `第 ${level} 层完成`
      })
      level++
    }
    const stdout = out.join(' ')
    t.push('ret', `队列已空，返回完整层序结果：${stdout}。`, snap(null, '所有节点均已访问'), { vars: { total: out.length }, phase: '返回' })
    return t.done('ret', stdout, snap(null, '遍历完成'), `层序遍历完成：${stdout}。`)
  }
}

const maxDepth: Algorithm = {
  ...catalogItem('max-depth'),
  idea: '想知道整棵树有多高，先问左子树和右子树各自有多高，再取较大者加 1 汇报给父亲。空节点是天然的地面，高度为 0，不需要任何特判。这就是自底向上的分解思维：每个节点只汇总两个子问题的返回值。',
  pattern: '左问右问取最大，回头加一报家长。',
  invariant: '对任意节点 u，maxDepth(u) 返回后一定等于其以 u 为根的子树最大节点层数（空树为 0），且每个节点只被计算一次。',
  pitfalls: [
    '用全局变量记录最大深度而不传返回值，忘记在进入新分支时正确维护或回溯。',
    '把叶子节点深度写成 0 还是 1 混淆：LeetCode 104 定义单节点树深度为 1，空节点返回 0 最自然。'
  ],
  problems: [
    { title: 'LeetCode 104. 二叉树的最大深度', url: 'https://leetcode.cn/problems/maximum-depth-of-binary-tree/' },
    { title: 'LeetCode 111. 二叉树的最小深度', url: 'https://leetcode.cn/problems/minimum-depth-of-binary-tree/' }
  ],
  inputHint: '第 1 行：层序序列（空格分隔的整数或 null，null 表示空节点）。输出一个整数，表示二叉树最大深度（空树为 0）。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;
${CPP_NODE}
@@dfs|int maxDepth(Node* u) {
@@null|    if (!u) return 0;
@@left|    int l = maxDepth(u->l);
@@right|    int r = maxDepth(u->r);
@@ret|    return 1 + max(l, r);
}
int main() {
    string line, t;
    getline(cin, line);
    stringstream ss(line);
    vector<string> a;
    while (ss >> t) a.push_back(t);
    Node* root = build(a);
    cout << maxDepth(root) << "\\n";
    destroy(root);
    return 0;
}
`,
    py: `
import sys
${PY_NODE}
@@dfs|def max_depth(u):
@@null|    if u is None:
        return 0
@@left|    l = max_depth(u.l)
@@right|    r = max_depth(u.r)
@@ret|    return 1 + max(l, r)

data = sys.stdin.read().splitlines()
toks = data[0].split() if data and data[0].strip() else []
print(max_depth(build(toks)))
`
  },
  presets: [
    { label: '经典三层树', stdin: '3 9 20 null null 15 7\n', expected: '3' },
    { label: '右斜链退化成深度 4', stdin: '1 null 2 null 3 null 4\n', expected: '4' },
    { label: '不对称左右子树', stdin: '5 4 8 3 null 2\n', expected: '3' }
  ],
  run(stdin) {
    const root = buildLevel(stdin)
    const all = allNodes(root)
    const t = new Tracer()
    const retOf = new Map<string, number>()
    const stack: BNode[] = []
    const frames = () => stack.map((u) => `maxDepth(${u.v})`)

    const snap = (cur: BNode | null, note: string) => [
      staticView('原二叉树（节点下方为子树深度）', all, (u) => {
        if (cur === u) return { s: 'active', sub: retOf.has(u.id) ? `→ ${retOf.get(u.id)}` : '求深度中' }
        if (retOf.has(u.id)) return { s: 'done', sub: `→ ${retOf.get(u.id)}` }
        if (stack.includes(u)) return { s: 'path', sub: '在递归栈' }
        return { s: 'muted' }
      }, (a, b) => stack.includes(a) ? 'active' : 'normal', note),
      callTreeView('递归树（f(x) 框下标为返回值）', all, (u) => {
        if (cur === u) return { s: 'active', sub: '执行中' }
        if (retOf.has(u.id)) return { s: 'good', sub: `→ ${retOf.get(u.id)}` }
        if (stack.includes(u)) return { s: 'compare', sub: '等子问题返回' }
        return { s: 'muted', sub: '未展开' }
      }, (a, b) => retOf.has(b.id) ? 'good' : stack.includes(a) && stack.includes(b) ? 'active' : 'muted', note)
    ]

    const dfs = (u: BNode | null, side: string): number => {
      if (!u) {
        t.push('null', `${side}为空节点，直接返回高度 0，不展开新递归。`, snap(null, '空节点高度 = 0'), {
          vars: { ret: 0, stackDepth: stack.length }, frames: [...frames(), 'maxDepth(null)']
        })
        return 0
      }
      stack.push(u)
      t.push('dfs', `进入 maxDepth(${u.v})：要算节点 ${u.v} 的深度，得先拿到左右子树的深度。`, snap(u, `递归进入节点 ${u.v}`), {
        vars: { u: u.v, stackDepth: stack.length }, frames: frames(), phase: '展开子问题'
      })
      const l = dfs(u.l, `节点 ${u.v} 的左子树`)
      t.push('left', `左子树 maxDepth(${u.l ? u.l.v : 'null'}) 返回 l=${l}，暂存在局部变量 l 中。`, snap(u, `拿到左子树返回值 l=${l}`), {
        vars: { u: u.v, left: l }, frames: frames()
      })
      const r = dfs(u.r, `节点 ${u.v} 的右子树`)
      t.push('right', `右子树返回 r=${r}：节点 ${u.v} 的两个子问题都有了答案（左 ${l}、右 ${r}）。`, snap(u, `拿到右子树返回值 r=${r}`), {
        vars: { u: u.v, left: l, right: r }, frames: frames()
      })
      const res = 1 + Math.max(l, r)
      retOf.set(u.id, res)
      stack.pop()
      t.push('ret', `节点 ${u.v} 汇总：max(${l}, ${r}) + 1 = ${res}，向上返回给父调用，同时弹出当前栈帧。`, snap(stack[stack.length - 1] || null, `节点 ${u.v} 返回深度 ${res}`), {
        vars: { u: u.v, left: l, right: r, res }, frames: frames(), phase: '子问题汇总'
      })
      return res
    }
    const ans = dfs(root, '根')
    const stdout = String(ans)
    return t.done('ret', stdout, snap(null, `根节点返回最终最大深度 ${ans}`), `最大深度为 ${ans}。`)
  }
}

const lca: Algorithm = {
  ...catalogItem('lca'),
  idea: '找最近公共祖先就像在分叉路口汇合两拨人：如果当前路口本身就是目标之一，先把它记下；否则派两队分别去左、右子树找。只有当左右两队都带回非空结果时，两拨人才是在这里分岔的，当前节点就是答案；否则把非空的那一支继续往上传递。若 p 或 q 根本不在树中，则没有合法祖先，输出 -1。',
  pattern: '空报 null，遇见报自己；左右都有非空就是汇合点。',
  invariant: '后序递归返回时，u 向父节点返回的指针是以 u 为根的子树内“找到的目标节点或 LCA”（若子树内不含任何有效汇合目标则返回 null 或唯一找到的目标）。',
  pitfalls: [
    '先遇到 p 或 q 就直接返回整个子树的根：若 p 是 q 的祖先这恰好正确，但前提是左右递归结果判断写对。',
    '两个分支只判断左非空就提前返回，漏掉“左右各找到一个目标”的交汇情形。',
    'p 或 q 不在树中时直接套用标准 LCA 会把单边目标当答案，需先校验存在性（本题不存在输出 -1）。'
  ],
  problems: [
    { title: 'LeetCode 236. 二叉树的最近公共祖先', url: 'https://leetcode.cn/problems/lowest-common-ancestor-of-a-binary-tree/' },
    { title: 'LeetCode 235. 二叉搜索树的最近公共祖先', url: 'https://leetcode.cn/problems/lowest-common-ancestor-of-a-binary-search-tree/' }
  ],
  inputHint: '第 1 行：层序序列（空格分隔的整数或 null，null 表示空节点）；第 2 行：两个整数 p q。若两者都在树中，输出其最近公共祖先的值；任一不在树中输出 -1。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;
${CPP_NODE}
@@has|bool has(Node* u, int x) {
@@hasBase|    if (!u || u->v == x) return u != nullptr;
@@hasSub|    return has(u->l, x) || has(u->r, x);
}
@@lca|Node* lca(Node* u, int p, int q) {
@@base|    if (!u || u->v == p || u->v == q) return u;
@@left|    Node* l = lca(u->l, p, q);
@@right|    Node* r = lca(u->r, p, q);
@@both|    if (l && r) return u;
@@up|    return l ? l : r;
}
int main() {
    string line, t; getline(cin, line); stringstream ss(line); vector<string> a;
    while (ss >> t) a.push_back(t);
    int p, q; cin >> p >> q;
    Node* root = build(a);
    if (!has(root, p) || !has(root, q)) { cout << -1 << "\\n"; destroy(root); return 0; }
    Node* ans = lca(root, p, q);
    cout << (ans ? ans->v : -1) << "\\n";
    destroy(root);
    return 0;
}
`,
    py: `
import sys
${PY_NODE}
@@has|def has(u, x):
@@hasBase|    if u is None or u.v == x:
        return u is not None
@@hasSub|    return has(u.l, x) or has(u.r, x)

@@lca|def lca(u, p, q):
@@base|    if u is None or u.v == p or u.v == q:
        return u
@@left|    l = lca(u.l, p, q)
@@right|    r = lca(u.r, p, q)
@@both|    if l is not None and r is not None:
        return u
@@up|    return l if l is not None else r

data = sys.stdin.read().splitlines()
toks = data[0].split() if data and data[0].strip() else []
p, q = map(int, data[1].split())
root = build(toks)
if not has(root, p) or not has(root, q):
    print(-1)
else:
    ans = lca(root, p, q)
    print(ans.v if ans is not None else -1)
`
  },
  presets: [
    { label: '分居左右子树在根交汇', stdin: '3 5 1 6 2 0 8 null null 7 4\n5 1\n', expected: '3' },
    { label: '一个是另一个的祖先', stdin: '3 5 1 6 2 0 8 null null 7 4\n5 4\n', expected: '5' },
    { label: '深层非直系目标', stdin: '3 5 1 6 2 0 8 null null 7 4\n7 6\n', expected: '5' },
    { label: '目标不在树中返回 -1', stdin: '3 5 1 6 2 0 8 null null 7 4\n7 99\n', expected: '-1' }
  ],
  run(stdin) {
    const lines = stdin.split(/\r?\n/)
    const root = buildLevel(lines[0] || '')
    const [p, q] = (lines[1] || '0 0').trim().split(/\s+/).map(Number)
    const all = allNodes(root)
    const t = new Tracer()
    const stack: BNode[] = []
    const retOf = new Map<string, number | null>()
    const foundNotes = new Map<string, string>()
    const frames = (fn = 'lca') => stack.map((u) => `${fn}(${u.v})`)

    const snap = (cur: BNode | null, note: string) => [
      staticView('原二叉树（LCA 向上传递）', all, (u) => {
        if (u.v === p || u.v === q) {
          if (cur === u) return { s: 'active', sub: `目标 ${u.v} 命中` }
          return { s: 'compare', sub: `目标 p/q=${u.v}` }
        }
        if (cur === u) return { s: 'active', sub: '检查中' }
        if (retOf.has(u.id)) {
          const rv = retOf.get(u.id)
          if (rv !== null) return { s: foundNotes.get(u.id) === 'lca' ? 'good' : 'path', sub: rv === u.v && foundNotes.get(u.id) === 'lca' ? `LCA=${rv}` : `→ ${rv}` }
          return { s: 'muted', sub: '→ null' }
        }
        return { s: 'normal' }
      }, (a, b) => retOf.has(b.id) && retOf.get(b.id) !== null ? 'good' : 'normal', note),
      callTreeView('LCA 递归返回树', all, (u) => {
        if (cur === u) return { s: 'active', sub: '求解中' }
        if (retOf.has(u.id)) {
          const rv = retOf.get(u.id)
          return { s: rv !== null ? 'good' : 'muted', sub: rv !== null ? `→ ${rv}` : '→ null' }
        }
        return stack.includes(u) ? { s: 'compare', sub: '等待子树' } : { s: 'muted', sub: '未调用' }
      }, (a, b) => retOf.has(b.id) && retOf.get(b.id) !== null ? 'good' : 'muted', note)
    ]

    const hasStack: BNode[] = []
    const hasSearch = (u: BNode | null, x: number): boolean => {
      if (!u || u.v === x) {
        t.push('hasBase', u ? `找到目标 ${x}：节点 ${u.v} 就是 ${x}，存在性检查通过。` : `子树为空，未找到 ${x}，这一支返回 false。`, snap(u, u ? `命中 ${x}` : '空节点未命中'), {
          vars: { target: x, cur: u ? u.v : 'null' }, frames: [...hasStack.map((n) => `has(${n.v})`), `has(${u ? u.v : 'null'})`], phase: '存在性检查'
        })
        return !!u
      }
      hasStack.push(u)
      t.push('hasSub', `节点 ${u.v} 不是 ${x}，先查左子树，没有再查右子树（短路或）。`, snap(u, `继续查找目标 ${x}`), {
        vars: { target: x, cur: u.v }, frames: hasStack.map((n) => `has(${n.v})`), phase: '存在性检查'
      })
      if (hasSearch(u.l, x)) { hasStack.pop(); return true }
      if (hasSearch(u.r, x)) { hasStack.pop(); return true }
      hasStack.pop()
      return false
    }

    t.push('lca', `先在整棵树中确认 ${p} 与 ${q} 都存在，再执行后序 LCA 递归。`, snap(root, `目标 p=${p}，q=${q}`), { vars: { p, q }, phase: '准备' })
    const hasP = hasSearch(root, p)
    const hasQ = hasSearch(root, q)
    if (!hasP || !hasQ) {
      const stdout = '-1'
      return t.done('hasBase', stdout, snap(null, `未找齐 ${p}、${q}，输出 -1`), `目标 ${hasP ? q : p} 不在树中，无法定义公共祖先，输出 -1。`)
    }

    const solve = (u: BNode | null, side: string): number | null => {
      if (!u || u.v === p || u.v === q) {
        const rv = u ? u.v : null
        if (u) retOf.set(u.id, rv)
        t.push('base', !u ? `${side}为 null，返回空指针。` : `遇到节点 ${u.v}，它正是目标 ${u.v === p ? 'p' : 'q'}，立即向上返回该节点。`, snap(u, u ? `基准情形返回 ${u.v}` : 'null 直接返回'), {
          vars: { p, q, cur: u ? u.v : 'null', ret: rv ?? 'null' }, frames: u ? [...frames(), `lca(${u.v})`] : [...frames(), 'lca(null)'], phase: '基准返回'
        })
        return rv
      }
      stack.push(u)
      t.push('lca', `进入 lca(${u.v})：${u.v} 不是目标，需要分别向左、右子树寻找 ${p} 和 ${q}。`, snap(u, `展开节点 ${u.v}`), {
        vars: { cur: u.v, p, q }, frames: frames(), phase: '递归下探'
      })
      const l = solve(u.l, `节点 ${u.v} 的左子树`)
      t.push('left', `左子树返回 l=${l === null ? 'null' : l}，接下来去节点 ${u.v} 的右子树。`, snap(u, `左分支回报 ${l ?? 'null'}`), {
        vars: { cur: u.v, left: l ?? 'null' }, frames: frames()
      })
      const r = solve(u.r, `节点 ${u.v} 的右子树`)
      t.push('right', `右子树返回 r=${r === null ? 'null' : r}，开始判断节点 ${u.v} 的归属。`, snap(u, `右分支回报 ${r ?? 'null'}`), {
        vars: { cur: u.v, left: l ?? 'null', right: r ?? 'null' }, frames: frames()
      })
      let ans: number | null
      if (l !== null && r !== null) {
        ans = u.v
        foundNotes.set(u.id, 'lca')
        t.push('both', `节点 ${u.v} 左侧找到 ${l}、右侧找到 ${r}，两边都有收获——最近公共祖先就是 ${u.v}！`, snap(u, `交汇点！LCA = ${u.v}`), {
          vars: { cur: u.v, left: l, right: r, ret: ans }, frames: frames(), phase: '找到公共祖先'
        })
      } else {
        ans = l !== null ? l : r
        t.push('up', `节点 ${u.v} 左右只有一个非空（${ans ?? 'null'}），说明另一个目标也在那一支里或目标本身就在上方，直接把 ${ans ?? 'null'} 继续上交。`, snap(u, `向上传递 ${ans ?? 'null'}`), {
          vars: { cur: u.v, left: l ?? 'null', right: r ?? 'null', ret: ans ?? 'null' }, frames: frames(), phase: '结果上传'
        })
      }
      retOf.set(u.id, ans)
      stack.pop()
      return ans
    }
    const ans = solve(root, '根')
    const stdout = String(ans === null ? -1 : ans)
    return t.done('up', stdout, snap(null, `根返回最终结果 ${stdout}`), `最近公共祖先是 ${stdout}。`)
  }
}

interface MNode {
  id: string
  nid: number
  v: number
  x: number
  y: number
  l: MNode | null
  r: MNode | null
}

function insertM(root: MNode | null, x: number, counter: { n: number }): MNode {
  const u: MNode = { id: 'm' + counter.n, nid: counter.n, v: x, x: 0, y: 0, l: null, r: null }
  counter.n++
  if (!root) return u
  let cur = root
  while (true) {
    if (x < cur.v) {
      if (cur.l) cur = cur.l
      else { cur.l = u; break }
    } else {
      if (cur.r) cur = cur.r
      else { cur.r = u; break }
    }
  }
  return root
}

function bstLayout(root: MNode | null) {
  const ino: MNode[] = []
  const walk = (u: MNode | null) => { if (!u) return; walk(u.l); ino.push(u); walk(u.r) }
  walk(root)
  ino.forEach((u, i) => {
    u.x = ino.length === 1 ? 400 : Math.round(50 + (i * 700) / (ino.length - 1))
  })
  const setD = (u: MNode | null, d: number) => {
    if (!u) return
    u.y = 50 + d * 80
    setD(u.l, d + 1)
    setD(u.r, d + 1)
  }
  setD(root, 0)
  return { ino, root }
}

function mView(
  title: string,
  all: MNode[],
  edgesAll: [MNode, MNode][],
  alive: (u: MNode) => boolean,
  tone: (u: MNode) => { s?: Tone; sub?: string },
  edgeTone?: (a: MNode, b: MNode) => Tone,
  caption?: string
): TreeView {
  const nodes: TreeNodeV[] = all.map((u) => {
    if (!alive(u)) return { id: u.id, v: u.v, x: u.x, y: u.y, s: 'hidden' }
    const st = tone(u)
    return { id: u.id, v: u.v, x: u.x, y: u.y, ...(st.s ? { s: st.s } : {}), ...(st.sub ? { sub: st.sub } : {}) }
  })
  const edges: TreeEdgeV[] = edgesAll.map(([a, b]) => ({
    from: a.id,
    to: b.id,
    s: !alive(a) || !alive(b) ? 'hidden' : edgeTone ? edgeTone(a, b) : 'normal'
  }))
  return tree(title, nodes, edges, caption)
}

function edgesOf(list: MNode[]): [MNode, MNode][] {
  const out: [MNode, MNode][] = []
  for (const u of list) {
    if (u.l) out.push([u, u.l])
    if (u.r) out.push([u, u.r])
  }
  return out
}

const CPP_WIN_IO = `#include <io.h>
#include <fcntl.h>`

const bstSearchInsert: Algorithm = {
  ...catalogItem('bst-search-insert'),
  idea: '二叉搜索树把“左小右大”刻在每条边上：比当前节点小就往左走，比它大就往右走，查找像二分一样每步砍掉半个子树。插入更简单——顺着比较一路下探，第一次撞见空指针的位置，就是新节点命中注定的家。插入完成后做一次中序遍历，所有值会按从小到大排好队出现。',
  pattern: '小左大右一路比，空位安家；中序一读自动有序。',
  invariant: '任意节点 u 的左子树所有值严格小于 u.v，右子树所有值严格大于 u.v；递归返回的子树根指针始终挂回父节点的对应孩子位置。',
  pitfalls: [
    '把插入实现成替换值而不是在空指针处挂新节点，导致原树被破坏。',
    '存在相等值时左拐还是右拐规则不统一；本题输入约定互不相同。',
    '查找失败时停在最后一个非空节点，而不是返回空指针的递归结果 -1。'
  ],
  problems: [
    { title: 'LeetCode 700. 二叉搜索树中的搜索', url: 'https://leetcode.cn/problems/search-in-a-binary-search-tree/' },
    { title: 'LeetCode 701. 二叉搜索树中的插入操作', url: 'https://leetcode.cn/problems/insert-into-a-binary-search-tree/' }
  ],
  inputHint: '第 1 行：待插入 BST 的互不相同的整数序列（空格分隔，按顺序依次插入空树）；第 2 行：一个待查找整数 k。输出两行：第 1 行为插入完成后的中序遍历（空格分隔），第 2 行为查找结果（找到输出 k，未找到输出 -1）。',
  code: {
    cpp: `
#include <bits/stdc++.h>
${CPP_WIN_IO}
using namespace std;
struct Node { int v; Node *l, *r; Node(int x): v(x), l(nullptr), r(nullptr) {} };
@@insert|Node* insert(Node* u, int x) {
@@empty|    if (!u) return new Node(x);
@@goL|    if (x < u->v) u->l = insert(u->l, x);
@@goR|    else u->r = insert(u->r, x);
@@ret|    return u;
}
@@inorder|void inorder(Node* u, vector<int>& out) {
@@inRec|    if (u) { inorder(u->l, out); out.push_back(u->v); inorder(u->r, out); }
}
@@search|int search(Node* u, int x) {
@@sNull|    if (!u) return -1;
@@sEq|    if (u->v == x) return u->v;
@@sDir|    return x < u->v ? search(u->l, x) : search(u->r, x);
}
void destroy(Node* u) { if (u) { destroy(u->l); destroy(u->r); delete u; } }
int main() {
    _setmode(_fileno(stdout), _O_BINARY);
    string line; getline(cin, line); stringstream ss(line); int x; vector<int> vals;
    while (ss >> x) vals.push_back(x);
    int k; cin >> k;
    Node* root = nullptr;
    for (int v : vals) root = insert(root, v);
    vector<int> out; inorder(root, out);
    for (size_t i = 0; i < out.size(); ++i) cout << (i ? " " : "") << out[i];
    cout << "\\n" << search(root, k) << "\\n";
    destroy(root);
    return 0;
}
`,
    py: `
import sys
class Node:
    def __init__(self, x):
        self.v = x
        self.l = None
        self.r = None

@@insert|def insert(u, x):
@@empty|    if u is None: return Node(x)
@@goL|    if x < u.v: u.l = insert(u.l, x)
@@goR|    else: u.r = insert(u.r, x)
@@ret|    return u

@@inorder|def inorder(u, out):
@@inRec|    if u is not None:
        inorder(u.l, out)
        out.append(u.v)
        inorder(u.r, out)

@@search|def search(u, x):
@@sNull|    if u is None: return -1
@@sEq|    if u.v == x: return u.v
@@sDir|    return search(u.l, x) if x < u.v else search(u.r, x)

data = sys.stdin.read().split()
vals, k = list(map(int, data[:-1])), int(data[-1])
root = None
for v in vals:
    root = insert(root, v)
out = []
inorder(root, out)
sys.stdout.buffer.write((' '.join(map(str, out)) + '\\n' + str(search(root, k)) + '\\n').encode())
`
  },
  presets: [
    { label: '插入后命中左子树内部', stdin: '8 3 10 1 6 14 4 7 13\n6\n', expected: '1 3 4 6 7 8 10 13 14\n6' },
    { label: '查找不存在的键', stdin: '50 30 70 20 40 60 80\n99\n', expected: '20 30 40 50 60 70 80\n-1' },
    { label: '查找叶子与新节点', stdin: '9 5 12 3 7 6\n6\n', expected: '3 5 6 7 9 12\n6' }
  ],
  run(stdin) {
    const lines = stdin.split(/\r?\n/)
    const vals = (lines[0] || '').trim().split(/\s+/).filter(Boolean).map(Number)
    const k = Number((lines[1] || '0').trim())
    const dryCounter = { n: 0 }
    let dryRoot: MNode | null = null
    for (const v of vals) dryRoot = insertM(dryRoot, v, dryCounter)
    bstLayout(dryRoot)
    const pool = new Map<number, MNode>()
    let seq = 0
    const buildPool = (u: MNode | null) => {
      if (!u) return
      buildPool(u.l)
      pool.set(u.v, { id: 'v' + u.v, nid: seq++, v: u.v, x: u.x, y: u.y, l: null, r: null })
      buildPool(u.r)
    }
    buildPool(dryRoot)
    const fullAll = [...pool.values()].sort((a, b) => a.nid - b.nid)
    const edgesFull: [MNode, MNode][] = []
    const linkEdges = (u: MNode | null) => {
      if (!u) return
      if (u.l) edgesFull.push([pool.get(u.v)!, pool.get(u.l.v)!])
      if (u.r) edgesFull.push([pool.get(u.v)!, pool.get(u.r.v)!])
      linkEdges(u.l)
      linkEdges(u.r)
    }
    linkEdges(dryRoot)

    const aliveIds = new Set<string>()
    const t = new Tracer()
    let root: MNode | null = null
    const inoLive: number[] = []
    const inoSet = new Set<string>()
    const frames: string[] = []
    const searchPath = new Set<string>()
    let mode: 'insert' | 'ino' | 'search' = 'insert'

    const view = (cur: MNode | null, cap: string, curTone: Tone = 'active') => [
      mView('BST（固定槽位，未插入节点隐藏）', fullAll, edgesFull, (u) => aliveIds.has(u.id), (u) => {
        if (u === cur) return { s: curTone, sub: mode === 'search' ? 'cur 查找' : 'cur' }
        if (mode === 'search' && searchPath.has(u.id)) return { s: 'compare', sub: '查找路径' }
        if (inoSet.has(u.id)) return { s: 'good', sub: '中序已读' }
        return { s: 'normal' }
      }, (a, b) => (mode === 'insert' && cur && (a === cur || b === cur)) ? 'active' : 'normal', cap)
    ]

    t.push('insert', `准备把 ${vals.join(', ')} 依次插入空 BST，随后查找 ${k}。`, view(null, '初始为空树'), { vars: { count: vals.length, k }, phase: '初始化', frames: [] })

    const doInsert = (u: MNode | null, x: number): MNode => {
      frames.push(`insert(${u ? u.v : 'null'})`)
      if (!u) {
        const target = pool.get(x) as MNode
        aliveIds.add(target.id)
        t.push('empty', `撞到空指针：新节点 ${x} 在这里安家，返回新节点指针给上一层挂接。`, view(target, `新节点 ${x} 挂接成功`), {
          vars: { x, cur: 'null', attached: x }, frames: frames.slice(), phase: '插入落点'
        })
        frames.pop()
        return target
      }
      const goL = x < u.v
      t.push(goL ? 'goL' : 'goR', `来到节点 ${u.v}：${x} ${goL ? '<' : '>'} ${u.v}，沿${goL ? '左' : '右'}分支递归。`, view(u, `在 ${u.v} 比较 ${x}`), {
        vars: { x, cur: u.v, dir: goL ? 'L' : 'R' }, frames: frames.slice(), phase: '插入比较'
      })
      if (goL) u.l = doInsert(u.l, x)
      else u.r = doInsert(u.r, x)
      t.push('ret', `子树返回根指针并挂回 ${u.v} 的${goL ? '左' : '右'}孩子，节点 ${u.v} 继续向上返回。`, view(u, `${u.v} 接回子树`), {
        vars: { x, cur: u.v, side: goL ? 'L' : 'R' }, frames: frames.slice(), phase: '递归返回'
      })
      frames.pop()
      return u
    }
    for (const v of vals) root = doInsert(root, v)

    mode = 'ino'
    t.push('inorder', '插入全部完成，做一次中序遍历验证 BST 的有序性。', view(null, '开始中序收集'), { vars: { k }, phase: '中序序列' })
    const runIno = (u: MNode | null) => {
      if (!u) return
      frames.push(`inorder(${u.v})`)
      runIno(u.l)
      inoLive.push(u.v)
      inoSet.add(u.id)
      t.push('inRec', `左子树已收集完，把 ${u.v} 放入有序结果（第 ${inoLive.length} 个）。`, view(u, `中序读到 ${u.v}`), {
        vars: { v: u.v, pos: inoLive.length - 1 }, frames: frames.slice(), phase: '中序序列'
      })
      runIno(u.r)
      frames.pop()
    }
    runIno(root)

    mode = 'search'
    frames.length = 0
    const doSearch = (u: MNode | null): number => {
      if (!u) {
        t.push('sNull', `查找走到空指针，树中不存在 ${k}，返回 -1。`, view(null, '查找失败返回 -1'), {
          vars: { k, cur: 'null', found: -1 }, frames: [...frames, 'search(null)'], phase: '查找'
        })
        return -1
      }
      searchPath.add(u.id)
      frames.push(`search(${u.v})`)
      t.push('search', `查找进入节点 ${u.v}，目标为 ${k}。`, view(u, `search 当前在 ${u.v}`), {
        vars: { k, cur: u.v }, frames: frames.slice(), phase: '查找'
      })
      if (u.v === k) {
        t.push('sEq', `${u.v} == ${k}，直接命中，返回 ${u.v}。`, view(u, `命中目标 ${k}`, 'good'), {
          vars: { k, cur: u.v, found: u.v }, frames: frames.slice(), phase: '查找命中'
        })
        frames.pop()
        return u.v
      }
      const goL = k < u.v
      t.push('sDir', `${k} ${goL ? '<' : '>'} ${u.v}，沿${goL ? '左' : '右'}子树继续查找。`, view(u, `向${goL ? '左' : '右'}缩小范围`), {
        vars: { k, cur: u.v, dir: goL ? 'L' : 'R' }, frames: frames.slice(), phase: '查找分支'
      })
      const r = doSearch(goL ? u.l : u.r)
      frames.pop()
      return r
    }
    const ans = doSearch(root)
    const inoStr = inoLive.join(' ')
    const stdout = `${inoStr}\n${ans}`
    return t.done('search', stdout, view(null, `查找结果 ${ans}，中序序列：${inoStr}`, 'good'), `中序：${inoStr}；查找 ${k} 的结果：${ans}。`)
  }
}

const bstDelete: Algorithm = {
  ...catalogItem('bst-delete'),
  idea: '删除 BST 节点像给树枝做移植，分三种伤情处理。找不到目标就空跑返回；目标是叶子或只有一个孩子，直接用剩下的那一个孩子顶替它的位置；左右孩子都在时最讲究——请右子树里最小的节点（中序后继）来坐它的位子，再去右子树把那个“替身”删掉。这样 BST 的左小右大秩序一点不乱。',
  pattern: '无左接右、无右接左；双全找右最小顶替再删替身。',
  invariant: '每次 del(u, x) 返回的新子树根满足：子树中恰好少了值 x（若原本存在），其余节点与 BST 大小关系保持不变，并挂回父节点对应孩子指针。',
  pitfalls: [
    '直接 delete 两个孩子的节点而不先保存继任者或重接子树，导致整棵右子树丢失。',
    '用左子树最大值或右子树最小值顶替后，忘记递归删除被顶替的那个原节点。',
    '内存释放后还继续访问已 delete 节点的指针，造成悬垂指针崩溃。'
  ],
  problems: [
    { title: 'LeetCode 450. 删除二叉搜索树中的节点', url: 'https://leetcode.cn/problems/delete-node-in-a-bst/' },
    { title: 'LeetCode 669. 修剪二叉搜索树', url: 'https://leetcode.cn/problems/trim-a-binary-search-tree/' }
  ],
  inputHint: '第 1 行：依次插入空 BST 的互不相同整数（空格分隔）；第 2 行：依次删除的键列表（空格分隔，可含树中不存在的键）。输出一行：全部删除后的中序序列（空格分隔；若树为空输出 empty）。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;
struct Node { int v; Node *l, *r; Node(int x): v(x), l(nullptr), r(nullptr) {} };
void destroy(Node* u) { if (u) { destroy(u->l); destroy(u->r); delete u; } }
@@del|Node* del(Node* u, int x) {
@@miss|    if (!u) return nullptr;
@@goL|    if (x < u->v) u->l = del(u->l, x);
@@goR|    else if (x > u->v) u->r = del(u->r, x);
@@noL|    else if (!u->l) { Node* r = u->r; delete u; return r; }
@@noR|    else if (!u->r) { Node* l = u->l; delete u; return l; }
@@two|    else { Node* s = u->r; while (s->l) s = s->l; int sv = s->v; u->v = sv; u->r = del(u->r, sv); }
@@ret|    return u;
}
void inorder(Node* u, vector<int>& out) { if (u) { inorder(u->l, out); out.push_back(u->v); inorder(u->r, out); } }
int main() {
    string line; getline(cin, line); stringstream ss(line); int x; vector<int> init, dels;
    while (ss >> x) init.push_back(x);
    getline(cin, line); stringstream sd(line);
    while (sd >> x) dels.push_back(x);
    Node* root = nullptr;
    for (int v : init) {
        if (!root) root = new Node(v);
        else {
            Node* cur = root;
            while (true) {
                if (v < cur->v) { if (cur->l) cur = cur->l; else { cur->l = new Node(v); break; } }
                else { if (cur->r) cur = cur->r; else { cur->r = new Node(v); break; } }
            }
        }
    }
    for (int k : dels) root = del(root, k);
    vector<int> out; inorder(root, out);
    if (out.empty()) cout << "empty\\n";
    else { for (size_t i = 0; i < out.size(); ++i) cout << (i ? " " : "") << out[i]; cout << "\\n"; }
    destroy(root);
    return 0;
}
`,
    py: `
import sys
class Node:
    def __init__(self, x):
        self.v = x
        self.l = None
        self.r = None

@@del|def delete(u, x):
@@miss|    if u is None: return None
@@goL|    if x < u.v: u.l = delete(u.l, x)
@@goR|    elif x > u.v: u.r = delete(u.r, x)
@@noL|    elif u.l is None: return u.r
@@noR|    elif u.r is None: return u.l
@@two|    else:
        s = u.r
        while s.l is not None: s = s.l
        sv = s.v
        u.v = sv
        u.r = delete(u.r, sv)
@@ret|    return u

lines = [l.split() for l in sys.stdin.read().splitlines() if l.strip()]
init = [int(v) for v in lines[0]]
dels = [int(v) for v in lines[1]] if len(lines) > 1 else []
root = None
for x in init:
    if root is None: root = Node(x)
    else:
        cur = root
        while True:
            if x < cur.v:
                if cur.l is not None: cur = cur.l
                else: cur.l = Node(x); break
            else:
                if cur.r is not None: cur = cur.r
                else: cur.r = Node(x); break
for k in dels:
    root = delete(root, k)
out = []
def ino(u):
    if u is not None:
        ino(u.l); out.append(u.v); ino(u.r)
ino(root)
print(' '.join(map(str, out)) if out else 'empty')
`
  },
  presets: [
    { label: '叶子删除与根节点双子顶替', stdin: '50 30 70 20 40 60 80\n20 60 50\n', expected: '30 40 70 80' },
    { label: '独子接续与缺失键', stdin: '8 3 10 1 6 14\n1 10 99 14\n', expected: '3 6 8' },
    { label: '先删内部再删根再删叶', stdin: '5 3 7 2 4 6 9\n7 5 2\n', expected: '3 4 6 9' }
  ],
  run(stdin) {
    const lines = stdin.split(/\r?\n/)
    const init = (lines[0] || '').trim().split(/\s+/).filter(Boolean).map(Number)
    const dels = (lines[1] || '').trim().split(/\s+/).filter(Boolean).map(Number)

    // Build live tree with fixed coordinates derived from initial dry-run layout
    const dryCounter = { n: 0 }
    let dryRoot: MNode | null = null
    for (const v of init) dryRoot = insertM(dryRoot, v, dryCounter)
    bstLayout(dryRoot)
    const posByInitVal = new Map<number, { x: number; y: number }>()
    const walkDry = (u: MNode | null) => { if (!u) return; posByInitVal.set(u.v, { x: u.x, y: u.y }); walkDry(u.l); walkDry(u.r) }
    walkDry(dryRoot)

    let nidSeq = 0
    const liveByInitVal = new Map<number, MNode>()
    const allLive: MNode[] = []
    let root: MNode | null = null
    for (const v of init) {
      const pos = posByInitVal.get(v) as { x: number; y: number }
      const nu: MNode = { id: 'm' + nidSeq++, nid: nidSeq - 1, v, x: pos.x, y: pos.y, l: null, r: null }
      liveByInitVal.set(v, nu)
      allLive.push(nu)
      if (!root) root = nu
      else {
        let cur = root
        while (true) {
          if (v < cur.v) { if (cur.l) cur = cur.l; else { cur.l = nu; break } }
          else { if (cur.r) cur = cur.r; else { cur.r = nu; break } }
        }
      }
    }
    const alive = new Set<string>(allLive.map((u) => u.id))
    const edgesFull: [MNode, MNode][] = []
    // Build static edges directly from the dry-run tree mapped by initial value
    const mapDryEdges = (u: MNode | null) => {
      if (!u) return
      const a = liveByInitVal.get(u.v) as MNode
      if (u.l) edgesFull.push([a, liveByInitVal.get(u.l.v) as MNode])
      if (u.r) edgesFull.push([a, liveByInitVal.get(u.r.v) as MNode])
      mapDryEdges(u.l); mapDryEdges(u.r)
    }
    mapDryEdges(dryRoot)

    const t = new Tracer()
    let dying: MNode | null = null
    const pathSet = new Set<string>()
    const frames: string[] = []
    let curOpIdx = 0

    const view = (cur: MNode | null, cap: string) => [
      mView('BST（节点 id 与位置固定）', allLive, edgesFull, (u) => alive.has(u.id) || u === dying, (u) => {
        if (u === dying) return { s: 'bad', sub: '删除此节点' }
        if (u === cur) return { s: 'active', sub: 'cur' }
        if (pathSet.has(u.id)) return { s: 'path', sub: '查找路径' }
        return { s: 'normal' }
      }, (a, b) => (cur && (a === cur || b === cur)) || (dying && (a === dying || b === dying)) ? 'active' : 'normal', cap),
      arr('待删除键队列', dels.map((k, i) => cell(k, i < curOpIdx ? 'done' : i === curOpIdx ? 'window' : 'normal', `第${i + 1}个`)), {
        pointers: curOpIdx < dels.length ? [{ label: '删除目标', at: curOpIdx, tone: 'red' as const }] : [],
        caption: `当前目标 k = ${dels[curOpIdx] ?? '无'}`
      })
    ]

    const inoNow = (): number[] => {
      const out: number[] = []
      const w = (u: MNode | null) => { if (!u) return; w(u.l); out.push(u.v); w(u.r) }
      w(root)
      return out
    }

    t.push('del', `初始中序：${inoNow().join(' ')}。接下来依次删除 ${dels.join(', ')}。`, view(null, '删除前的初始 BST'), {
      vars: { dels: dels.length, nodes: allLive.length }, phase: '初始化'
    })

    const doDel = (u: MNode | null, x: number): MNode | null => {
      if (!u) {
        t.push('miss', `到达空指针，子树中没有 ${x}，返回 null 不修改结构。`, view(null, `未找到 ${x}，安全返回`), {
          vars: { x, cur: 'null' }, frames: [...frames, 'del(null)'], phase: '未命中'
        })
        return null
      }
      frames.push(`del(${u.v})`)
      if (x < u.v) {
        t.push('goL', `目标 ${x} < 当前节点 ${u.v}，往左子树找删除目标。`, view(u, `${x} 小于 ${u.v}，向左走`), {
          vars: { x, cur: u.v, dir: 'L' }, frames: frames.slice(), phase: '查找删除点'
        })
        u.l = doDel(u.l, x)
      } else if (x > u.v) {
        t.push('goR', `目标 ${x} > 当前节点 ${u.v}，往右子树找删除目标。`, view(u, `${x} 大于 ${u.v}，向右走`), {
          vars: { x, cur: u.v, dir: 'R' }, frames: frames.slice(), phase: '查找删除点'
        })
        u.r = doDel(u.r, x)
      } else {
        if (!u.l) {
          const nxt = u.r
          dying = u
          t.push('noL', `命中节点 ${u.v} 且它没有左孩子：直接让右孩子 ${nxt ? nxt.v : 'null'} 接替它的位置，原节点摘除释放。`, view(u, `情形 1：无左孩子，右孩子顶替`), {
            vars: { x, cur: u.v, ret: nxt ? nxt.v : 'null' }, frames: frames.slice(), phase: '执行摘除'
          })
          alive.delete(u.id)
          dying = null
          frames.pop()
          return nxt
        } else if (!u.r) {
          const nxt = u.l
          dying = u
          t.push('noR', `命中节点 ${u.v} 且它没有右孩子：让左孩子 ${nxt.v} 直接顶替上来。`, view(u, `情形 2：无右孩子，左孩子顶替`), {
            vars: { x, cur: u.v, ret: nxt.v }, frames: frames.slice(), phase: '执行摘除'
          })
          alive.delete(u.id)
          dying = null
          frames.pop()
          return nxt
        } else {
          let s = u.r
          while (s.l) s = s.l
          const sv = s.v
          t.push('two', `节点 ${u.v} 左右孩子俱全！在右子树找到最小值（中序后继）s=${sv}，先用它覆盖当前值，再递归删除右子树里的原 ${sv}。`, view(u, `双子节点：后继 ${sv} 顶替 ${u.v}`), {
            vars: { x, cur: u.v, succ: sv }, frames: frames.slice(), phase: '双子替换'
          })
          u.v = sv
          u.r = doDel(u.r, sv)
          t.push('ret', `原替身 ${sv} 已从右子树移除，当前节点现在保存值 ${u.v}，左右顺序依然合法。`, view(u, `替换完成，节点现为 ${u.v}`), {
            vars: { x, cur: u.v, replacedTo: u.v }, frames: frames.slice(), phase: '双子替换完成'
          })
        }
      }
      frames.pop()
      return u
    }

    dels.forEach((k, idx) => {
      curOpIdx = idx
      frames.length = 0
      t.push('del', `第 ${idx + 1} 次删除：开始从根递归寻找并删除键 ${k}（当前中序：${inoNow().join(' ') || '空'}）。`, view(root, `开始删除 ${k}`), {
        vars: { k, step: idx + 1, inorder: inoNow().join(' ') }, phase: `删除 ${k}`
      })
      root = doDel(root, k)
      pathSet.clear()
      t.push('ret', `键 ${k} 处理完毕，删除后中序序列变为：${inoNow().join(' ') || 'empty'}。`, view(root, `删除 ${k} 后的树`), {
        vars: { k, result: inoNow().join(' ') || 'empty' }, phase: `完成删除 ${k}`
      })
    })
    curOpIdx = dels.length
    const res = inoNow()
    const stdout = res.length ? res.join(' ') : 'empty'
    return t.done('ret', stdout, view(null, `最终中序：${stdout}`), `全部删除完成，最终中序：${stdout}。`)
  }
}

const validateBst: Algorithm = {
  ...catalogItem('validate-bst'),
  idea: '判断 BST 最容易掉进的坑是只拿孩子和爸爸比大小——左孙节点小于左孩子，却可能比爷爷还大。正确做法是给每个节点发一张“合法区间通行证”：根可以取 (-∞, +∞)，走进左子树下限不变、上限收紧为父节点的值，走进右子树上限不变、下限收紧为父节点的值。节点值只要不在开区间内就立刻判假。',
  pattern: '下传上下界，左收紧上限，右收紧下限。',
  invariant: '递归到 u 时，u 合法当且仅当 lo < u.v < hi 且其左子树全部落在 (lo, u.v)、右子树全部落在 (u.v, hi)。',
  pitfalls: [
    '只比较 u->l->v < u->v < u->r->v，漏掉跨层的祖先约束（如 5 的右孩子 4）。',
    '上下界用闭区间导致相等值被放过：BST 严格小于，必须用开区间或左闭右开并统一规则。',
    '遇到 INT_MIN 或 INT_MAX 用加减一构造边界溢出，使用 long long 或无穷大哨兵。'
  ],
  problems: [
    { title: 'LeetCode 98. 验证二叉搜索树', url: 'https://leetcode.cn/problems/validate-binary-search-tree/' },
    { title: 'LeetCode 530. 二叉搜索树的最小绝对差', url: 'https://leetcode.cn/problems/minimum-absolute-difference-in-bst/' }
  ],
  inputHint: '第 1 行：层序序列（空格分隔的整数或 null，null 表示空节点）。输出一个整数：合法 BST 输出 1，否则输出 0。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;
${CPP_NODE}
@@dfs|bool valid(Node* u, long long lo, long long hi) {
@@null|    if (!u) return true;
@@range|    if (u->v <= lo || u->v >= hi) return false;
@@left|    bool l = valid(u->l, lo, u->v);
@@right|    bool r = valid(u->r, u->v, hi);
@@ret|    return l && r;
}
int main() {
    string line, t;
    getline(cin, line);
    stringstream ss(line);
    vector<string> a;
    while (ss >> t) a.push_back(t);
    Node* root = build(a);
    const long long INF = (long long)4e18;
    cout << (valid(root, -INF, INF) ? 1 : 0) << "\\n";
    destroy(root);
    return 0;
}
`,
    py: `
import sys
${PY_NODE}
@@dfs|def valid(u, lo, hi):
@@null|    if u is None:
        return True
@@range|    if u.v <= lo or u.v >= hi:
        return False
@@left|    l = valid(u.l, lo, u.v)
@@right|    r = valid(u.r, u.v, hi)
@@ret|    return l and r

data = sys.stdin.read().splitlines()
toks = data[0].split() if data and data[0].strip() else []
INF = 4 * 10**18
print(1 if valid(build(toks), -INF, INF) else 0)
`
  },
  presets: [
    { label: '经典反例：右子树混进比根小的值', stdin: '5 1 4 null null 3 6\n', expected: '0' },
    { label: '跨层孙节点违反祖先下界', stdin: '5 4 6 null null 3 7\n', expected: '0' },
    { label: '合法七节点 BST', stdin: '8 3 12 1 6 10 15\n', expected: '1' },
    { label: '左子树出现相等值', stdin: '2 2 3\n', expected: '0' }
  ],
  run(stdin) {
    const root = buildLevel(stdin)
    const all = allNodes(root)
    const t = new Tracer()
    const INF = 4e18
    const retOf = new Map<string, boolean>()
    const badReason = new Map<string, string>()
    const stack: BNode[] = []
    const boundsOf = new Map<string, string>()
    const loS = (lo: number) => (lo === -INF ? '-∞' : String(lo))
    const hiS = (hi: number) => (hi === INF ? '+∞' : String(hi))

    const snap = (cur: BNode | null, note: string) => [
      staticView('原二叉树（标签为合法开区间）', all, (u) => {
        if (cur === u) return { s: badReason.has(u.id) ? 'bad' : 'active', sub: boundsOf.get(u.id) || '(-∞,+∞)' }
        if (badReason.has(u.id)) return { s: 'bad', sub: boundsOf.get(u.id) || '违规' }
        if (retOf.get(u.id) === true) return { s: 'good', sub: `✓ ${boundsOf.get(u.id) || ''}` }
        if (stack.includes(u)) return { s: 'path', sub: boundsOf.get(u.id) || '' }
        return { s: 'normal', sub: boundsOf.get(u.id) || '' }
      }, (a, b) => stack.includes(a) ? 'active' : 'normal', note),
      callTreeView('递归区间验证树', all, (u) => {
        if (cur === u) return { s: badReason.has(u.id) ? 'bad' : 'active', sub: boundsOf.get(u.id) || '' }
        if (retOf.has(u.id)) return { s: retOf.get(u.id) ? 'good' : 'bad', sub: `返回 ${retOf.get(u.id) ? 1 : 0}` }
        if (stack.includes(u)) return { s: 'compare', sub: '验证中' }
        return { s: 'muted', sub: '未调用' }
      }, (a, b) => retOf.get(b.id) === false ? 'bad' : retOf.get(b.id) === true ? 'good' : 'muted', note)
    ]

    const valid = (u: BNode | null, lo: number, hi: number, side: string): boolean => {
      if (!u) {
        t.push('null', `${side}为空节点，空区间无需检查，返回 true（1）。`, snap(null, '空子树合法'), {
          vars: { ret: true, lo: loS(lo), hi: hiS(hi) }, frames: [...stack.map((n) => `valid(${n.v})`), 'valid(null)']
        })
        return true
      }
      const bStr = `(${loS(lo)},${hiS(hi)})`
      boundsOf.set(u.id, bStr)
      stack.push(u)
      t.push('dfs', `进入 valid(${u.v})：根据父链传递，节点 ${u.v} 必须落在开区间 ${bStr} 内。`, snap(u, `检查节点 ${u.v} 的区间 ${bStr}`), {
        vars: { u: u.v, lo: loS(lo), hi: hiS(hi), 区间: bStr }, frames: stack.map((n) => `valid(${n.v})`), phase: '进入节点'
      })
      if (u.v <= lo || u.v >= hi) {
        const why = u.v <= lo ? `${u.v} <= 下界 ${loS(lo)}` : `${u.v} >= 上界 ${hiS(hi)}`
        badReason.set(u.id, why)
        t.push('range', `越界！节点 ${u.v} 违反约束：${why}，要求区间是开区间 ${bStr}，直接返回 false（0）。`, snap(u, `${u.v} 越界，判定非法`), {
          vars: { u: u.v, lo: loS(lo), hi: hiS(hi), ret: false, why }, frames: stack.map((n) => `valid(${n.v})`), phase: '区间违规'
        })
        stack.pop()
        retOf.set(u.id, false)
        return false
      }
      t.push('range', `通过边界检查：${loS(lo)} < ${u.v} < ${hiS(hi)} 成立。接下来把 ${u.v} 作为孩子的新边界继续验证左右子树。`, snap(u, `节点 ${u.v} 落在合法区间内`), {
        vars: { u: u.v, lo: loS(lo), hi: hiS(hi) }, frames: stack.map((n) => `valid(${n.v})`), phase: '边界合格'
      })
      const l = valid(u.l, lo, u.v, `节点 ${u.v} 的左子树`)
      t.push('left', `左子树验证结果 l=${l ? 'true' : 'false'}（左子树区间上限已收紧为 ${u.v}）。`, snap(u, `左子树回报 ${l}`), {
        vars: { u: u.v, left: l, right: '待算' }, frames: stack.map((n) => `valid(${n.v})`)
      })
      const r = valid(u.r, u.v, hi, `节点 ${u.v} 的右子树`)
      t.push('right', `右子树验证结果 r=${r ? 'true' : 'false'}（右子树区间下限已收紧为 ${u.v}）。`, snap(u, `右子树回报 ${r}`), {
        vars: { u: u.v, left: l, right: r }, frames: stack.map((n) => `valid(${n.v})`)
      })
      const res = l && r
      retOf.set(u.id, res)
      stack.pop()
      t.push('ret', `节点 ${u.v} 汇总：l && r = ${l} && ${r} = ${res}，返回给上一层。`, snap(stack[stack.length - 1] || null, `节点 ${u.v} 返回 ${res}`), {
        vars: { u: u.v, left: l, right: r, ret: res }, frames: stack.map((n) => `valid(${n.v})`), phase: '汇总返回'
      })
      return res
    }
    const ok = valid(root, -INF, INF, '根')
    const stdout = ok ? '1' : '0'
    return t.done('ret', stdout, snap(null, `最终结论：${ok ? '是合法 BST' : '不是合法 BST'}`), `验证完成，输出 ${stdout}（${ok ? '合法' : '非法'}）。`)
  }
}

interface AVN {
  v: number
  h: number
  l: AVN | null
  r: AVN | null
}

const avl: Algorithm = {
  ...catalogItem('avl-rotation'),
  idea: 'AVL 在普通 BST 插入之上多了一条纪律：任何节点左右子树高度差绝对值不能超过 1。插入后沿着递归返回链逐层重算高度，一旦发现失衡就判断是 LL、RR、LR 还是 RL 四种中的哪一类。LL 和 RR 只需一次单旋，LR 和 RL 则是“先把弯折的孙子拧直，再单旋扶正”，而旋转本质只是改三根指针的接法，绝不改变中序有序性。',
  pattern: '先看倾斜方向定四型，单旋直线、双旋折线。',
  invariant: '任意一次 ins 返回后，返回的子树同时满足 BST 性质与 AVL 平衡性质（每个节点 |h(l) - h(r)| ≤ 1），且 h(u) = 1 + max(h(l), h(r))，中序遍历序列与未插入前保持同一相对次序并加入 x。',
  pitfalls: [
    '旋转后先更新新根 x 的高度再更新旧根 y：必须自底向上先 upd(y) 再 upd(x)，否则 x 读到了 y 的旧高度。',
    '把 LR 误判成 LL 直接单右旋，结果右子树仍然超重失衡。',
    '判断孩子左右时用插入值 x 与孙值比较没问题，但写代码时误在旋转后才读 u->l->v 或漏判空指针。'
  ],
  problems: [
    { title: 'LeetCode 110. 平衡二叉树', url: 'https://leetcode.cn/problems/balanced-binary-tree/' },
    { title: 'LeetCode 108. 将有序数组转换为二叉搜索树', url: 'https://leetcode.cn/problems/convert-sorted-array-to-binary-search-tree/' }
  ],
  inputHint: '第 1 行：依次插入空 AVL 树的互不相同整数（空格分隔）。输出一行：全部插入完成后的中序遍历值（空格分隔），用于验证 BST 有序性未因旋转破坏。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;
struct Node { int v, h; Node *l, *r; Node(int x): v(x), h(1), l(nullptr), r(nullptr) {} };
int h(Node* u) { return u ? u->h : 0; }
int bf(Node* u) { return u ? h(u->l) - h(u->r) : 0; }
void upd(Node* u) { u->h = 1 + max(h(u->l), h(u->r)); }
void destroy(Node* u) { if (u) { destroy(u->l); destroy(u->r); delete u; } }
void inorder(Node* u, vector<int>& out) { if (u) { inorder(u->l, out); out.push_back(u->v); inorder(u->r, out); } }
@@rotR|Node* rotR(Node* y) {
@@rR1|    Node* x = y->l; Node* t = x->r;
@@rR2|    x->r = y; y->l = t; upd(y); upd(x);
    return x;
}
@@rotL|Node* rotL(Node* y) {
@@rL1|    Node* x = y->r; Node* t = x->l;
@@rL2|    x->l = y; y->r = t; upd(y); upd(x);
    return x;
}
@@ins|Node* ins(Node* u, int x) {
@@null|    if (!u) return new Node(x);
@@goL|    if (x < u->v) u->l = ins(u->l, x);
@@goR|    else u->r = ins(u->r, x);
@@upd|    upd(u);
@@ll|    if (bf(u) > 1 && x < u->l->v) return rotR(u);
@@rr|    if (bf(u) < -1 && x > u->r->v) return rotL(u);
@@lr|    if (bf(u) > 1) { u->l = rotL(u->l); return rotR(u); }
@@rl|    if (bf(u) < -1) { u->r = rotR(u->r); return rotL(u); }
@@ret|    return u;
}
int main() {
    string line; getline(cin, line); stringstream ss(line); int x;
    Node* root = nullptr;
    while (ss >> x) root = ins(root, x);
    vector<int> out; inorder(root, out);
    for (size_t i = 0; i < out.size(); ++i) cout << (i ? " " : "") << out[i];
    cout << "\\n";
    destroy(root);
    return 0;
}
`,
    py: `
import sys
class Node:
    def __init__(self, x):
        self.v, self.h, self.l, self.r = x, 1, None, None

def h(u): return u.h if u else 0
def bf(u): return h(u.l) - h(u.r) if u else 0
def upd(u): u.h = 1 + max(h(u.l), h(u.r))

@@rotR|def rot_r(y):
@@rR1|    x, t = y.l, y.l.r
@@rR2|    x.r, y.l = y, t
    upd(y); upd(x)
    return x

@@rotL|def rot_l(y):
@@rL1|    x, t = y.r, y.r.l
@@rL2|    x.l, y.r = y, t
    upd(y); upd(x)
    return x

@@ins|def ins(u, x):
@@null|    if u is None: return Node(x)
@@goL|    if x < u.v: u.l = ins(u.l, x)
@@goR|    else: u.r = ins(u.r, x)
@@upd|    upd(u)
@@ll|    if bf(u) > 1 and x < u.l.v: return rot_r(u)
@@rr|    if bf(u) < -1 and x > u.r.v: return rot_l(u)
@@lr|    if bf(u) > 1:
        u.l = rot_l(u.l)
        return rot_r(u)
@@rl|    if bf(u) < -1:
        u.r = rot_r(u.r)
        return rot_l(u)
@@ret|    return u

vals = [int(v) for v in sys.stdin.read().split()]
root = None
for v in vals: root = ins(root, v)
out = []
def ino(u):
    if u is not None:
        ino(u.l); out.append(u.v); ino(u.r)
ino(root)
print(' '.join(map(str, out)))
`
  },
  presets: [
    { label: 'LL 型失衡：单右旋', stdin: '40 20 10 30\n', expected: '10 20 30 40' },
    { label: 'RR 型失衡：单左旋', stdin: '10 20 30 40\n', expected: '10 20 30 40' },
    { label: 'LR 型失衡：先左后右双旋', stdin: '30 10 20 5 25\n', expected: '5 10 20 25 30' },
    { label: 'RL 型失衡：先右后左双旋', stdin: '10 30 20 35 15\n', expected: '10 15 20 30 35' }
  ],
  run(stdin) {
    const vals = stdin.trim().split(/\s+/).filter(Boolean).map(Number)
    const allVals = [...new Set(vals)].sort((a, b) => a - b)
    const xPos = new Map<number, number>(allVals.map((v, i) => [v, allVals.length === 1 ? 400 : Math.round(50 + (i * 700) / (allVals.length - 1))]))
    const t = new Tracer()
    const rotLog: string[] = []
    let root: AVN | null = null
    let insIdx = -1
    const stack: AVN[] = []
    const hgt = (u: AVN | null) => (u ? u.h : 0)
    const bal = (u: AVN) => hgt(u.l) - hgt(u.r)
    const updH = (u: AVN) => { u.h = 1 + Math.max(hgt(u.l), hgt(u.r)) }

    const view = (cur: AVN | null, cap: string, over?: Map<number, { s: Tone; sub: string }>) => {
      const nodes: TreeNodeV[] = []
      const edges: TreeEdgeV[] = []
      const w = (u: AVN | null, d: number) => {
        if (!u) return
        const b = bal(u)
        const baseSub = `h${u.h} bf${b > 0 ? '+' : ''}${b}`
        const o = over ? over.get(u.v) : undefined
        nodes.push({
          id: 'v' + u.v,
          v: u.v,
          x: xPos.get(u.v) as number,
          y: 45 + d * 85,
          s: o ? o.s : cur === u ? 'active' : Math.abs(b) > 1 ? 'bad' : 'normal',
          sub: o ? o.sub : cur === u ? `${baseSub} cur` : baseSub
        })
        if (u.l) edges.push({ from: 'v' + u.v, to: 'v' + u.l.v, s: cur === u ? 'active' : 'normal' })
        if (u.r) edges.push({ from: 'v' + u.v, to: 'v' + u.r.v, s: cur === u ? 'active' : 'normal' })
        w(u.l, d + 1)
        w(u.r, d + 1)
      }
      w(root, 0)
      nodes.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))
      const views = [
        tree('当前 AVL 树（高度 h 与平衡因子 bf）', nodes, edges, cap),
        arr('插入序列进度', vals.map((v, i) => cell(v, i < insIdx ? 'done' : i === insIdx ? 'active' : 'normal', `${i + 1}`)), {
          pointers: insIdx < vals.length ? [{ label: '当前插入', at: insIdx, tone: 'red' as const }] : [],
          caption: `已发生旋转：${rotLog.join('；') || '尚未旋转'}`
        })
      ]
      return views
    }
    const frames = () => stack.map((n) => `ins(${n.v})`)

    const rotR = (y: AVN): AVN => {
      const x = y.l as AVN
      const tNode = x.r
      const m = new Map<number, { s: Tone; sub: string }>()
      m.set(y.v, { s: 'compare', sub: `旧根 y=${y.v}` })
      m.set(x.v, { s: 'active', sub: `新轴心 x=${x.v}` })
      t.push('rotR', `右旋 rotR(${y.v})：左孩子 ${x.v} 上位当新根，x 原来的右子树（${tNode ? '节点 ' + tNode.v : '空'}）准备过继给 ${y.v} 做左孩子。`, view(y, `准备以 ${x.v} 为轴右旋`, m), {
        vars: { y: y.v, x: x.v, t: tNode ? tNode.v : 'null' }, frames: [...frames(), `rotR(${y.v})`], phase: '右旋'
      })
      x.r = y
      y.l = tNode
      updH(y)
      updH(x)
      m.set(x.v, { s: 'good', sub: `新根 x=${x.v} h=${x.h}` })
      m.set(y.v, { s: 'window', sub: `降为右孩子 h=${y.h}` })
      rotLog.push(`R(${y.v})→${x.v}`)
      t.push('rR2', `重接完成：x.r=${y.v}、y.l=${tNode ? tNode.v : 'null'}；先 upd(${y.v})=${y.h}，再 upd(${x.v})=${x.h}，子树新根返回 ${x.v}。`, view(x, `右旋完成，新子树根为 ${x.v}`, m), {
        vars: { y: y.v, x: x.v, hy: y.h, hx: x.h }, frames: frames(), phase: '右旋完成'
      })
      return x
    }

    const rotL = (y: AVN): AVN => {
      const x = y.r as AVN
      const tNode = x.l
      const m = new Map<number, { s: Tone; sub: string }>()
      m.set(y.v, { s: 'compare', sub: `旧根 y=${y.v}` })
      m.set(x.v, { s: 'active', sub: `新轴心 x=${x.v}` })
      t.push('rotL', `左旋 rotL(${y.v})：右孩子 ${x.v} 上位当新根，x 原来的左子树（${tNode ? '节点 ' + tNode.v : '空'}）准备过继给 ${y.v} 做右孩子。`, view(y, `准备以 ${x.v} 为轴左旋`, m), {
        vars: { y: y.v, x: x.v, t: tNode ? tNode.v : 'null' }, frames: [...frames(), `rotL(${y.v})`], phase: '左旋'
      })
      x.l = y
      y.r = tNode
      updH(y)
      updH(x)
      m.set(x.v, { s: 'good', sub: `新根 x=${x.v} h=${x.h}` })
      m.set(y.v, { s: 'window', sub: `降为左孩子 h=${y.h}` })
      rotLog.push(`L(${y.v})→${x.v}`)
      t.push('rL2', `重接完成：x.l=${y.v}、y.r=${tNode ? tNode.v : 'null'}；先 upd(${y.v})=${y.h}，再 upd(${x.v})=${x.h}，子树新根返回 ${x.v}。`, view(x, `左旋完成，新子树根为 ${x.v}`, m), {
        vars: { y: y.v, x: x.v, hy: y.h, hx: x.h }, frames: frames(), phase: '左旋完成'
      })
      return x
    }

    const ins = (u: AVN | null, x: number): AVN => {
      if (!u) {
        t.push('null', `撞到空位置：创建值为 ${x} 的新叶子节点，初始高度 h=1，向上返回。`, view(null, `新节点 ${x} 创建`, new Map([[x, { s: 'good', sub: 'h1 新叶子' }]])), {
          vars: { x, h: 1 }, frames: [...frames(), `ins(null)`], phase: '叶子插入'
        })
        return { v: x, h: 1, l: null, r: null }
      }
      stack.push(u)
      const goL = x < u.v
      t.push(goL ? 'goL' : 'goR', `在节点 ${u.v} 比较：${x} < ${u.v} 为 ${goL}，递归进入${goL ? '左' : '右'}子树插入 ${x}。`, view(u, `${x} 沿 ${u.v} 向${goL ? '左' : '右'}插入`), {
        vars: { x, cur: u.v, dir: goL ? 'L' : 'R' }, frames: frames(), phase: '递归下探'
      })
      if (goL) u.l = ins(u.l, x)
      else u.r = ins(u.r, x)
      updH(u)
      const b = bal(u)
      t.push('upd', `子树返回后更新节点 ${u.v}：h = 1 + max(${hgt(u.l)}, ${hgt(u.r)}) = ${u.h}，平衡因子 bf = h(L) - h(R) = ${b}。`, view(u, `检查节点 ${u.v} 的平衡因子 bf=${b}`), {
        vars: { u: u.v, h: u.h, bf: b, hl: hgt(u.l), hr: hgt(u.r) }, frames: frames(), phase: '回溯检查'
      })
      let ans = u
      if (b > 1 && x < (u.l as AVN).v) {
        t.push('ll', `bf=${b} > 1 且插入值 ${x} 在左孩子 ${(u.l as AVN).v} 的左子树：LL 直线型失衡，对节点 ${u.v} 做一次右旋即可。`, view(u, `LL 失衡！准备右旋 ${u.v}`), {
          vars: { u: u.v, bf: b, type: 'LL' }, frames: frames(), phase: 'LL 判定'
        })
        ans = rotR(u)
      } else if (b < -1 && x > (u.r as AVN).v) {
        t.push('rr', `bf=${b} < -1 且插入值 ${x} 在右孩子 ${(u.r as AVN).v} 的右子树：RR 直线型失衡，对节点 ${u.v} 做一次左旋即可。`, view(u, `RR 失衡！准备左旋 ${u.v}`), {
          vars: { u: u.v, bf: b, type: 'RR' }, frames: frames(), phase: 'RR 判定'
        })
        ans = rotL(u)
      } else if (b > 1) {
        t.push('lr', `bf=${b} > 1 但插入值 ${x} 大于左孩子 ${(u.l as AVN).v}：LR 折线型失衡！先对左孩子 ${(u.l as AVN).v} 左旋把折线拉直，再对本节点 ${u.v} 右旋。`, view(u, `LR 失衡！需要双旋：先 L 后 R`), {
          vars: { u: u.v, bf: b, type: 'LR' }, frames: frames(), phase: 'LR 判定'
        })
        u.l = rotL(u.l as AVN)
        ans = rotR(u)
      } else if (b < -1) {
        t.push('rl', `bf=${b} < -1 但插入值 ${x} 小于右孩子 ${(u.r as AVN).v}：RL 折线型失衡！先对右孩子 ${(u.r as AVN).v} 右旋拉直，再对本节点 ${u.v} 左旋。`, view(u, `RL 失衡！需要双旋：先 R 后 L`), {
          vars: { u: u.v, bf: b, type: 'RL' }, frames: frames(), phase: 'RL 判定'
        })
        u.r = rotR(u.r as AVN)
        ans = rotL(u)
      } else {
        t.push('ret', `节点 ${u.v} 的 bf=${b} 在 [-1, 1] 内，平衡无需旋转，直接返回 ${u.v}。`, view(ans, `节点 ${u.v} 平衡，继续向上`), {
          vars: { u: u.v, bf: b }, frames: frames(), phase: '平衡返回'
        })
      }
      stack.pop()
      return ans
    }

    vals.forEach((x, i) => {
      insIdx = i
      t.push('ins', `准备把第 ${i + 1} 个值 ${x} 插入当前 AVL 树。`, view(root, `开始插入第 ${i + 1} 个值 ${x}`), {
        vars: { x, index: i }, frames: [], phase: `插入 ${x}`
      })
      root = ins(root, x)
    })
    insIdx = vals.length
    const ino: number[] = []
    const wIno = (u: AVN | null) => { if (!u) return; wIno(u.l); ino.push(u.v); wIno(u.r) }
    wIno(root)
    const stdout = ino.join(' ')
    return t.done('ret', stdout, view(root, `AVL 构建完成，中序序列：${stdout}`), `全部插入与旋转完成，最终中序序列：${stdout}。`)
  }
}

const segmentTree: Algorithm = {
  ...catalogItem('segment-tree'),
  idea: '线段树把数组切成一棵“区间汇总树”：根管整段 [0, n-1]，每个内部节点把区间对半分给左右孩子，叶子节点就管单个元素。查询区间和时，从根往下拆，遇到完全落在目标区间里的节点就整包端走（这就是答案的 O(log n) 个规范区间），遇到部分重叠才继续分裂。单点修改只需沿叶到根一条路把沿途区间和重算一遍。',
  pattern: '整段包住直接收，部分重叠才劈开；改叶向上逐个加。',
  invariant: '任意时刻线段树节点 i（区间 [l, r]）的 tr[i] 恒等于原数组当前 a[l..r] 之和；查询返回的所有完全覆盖（good）区间互不重叠且拼起来恰好等于 [ql, qr]。',
  pitfalls: [
    '区间重叠判断写成包含端点的错误条件导致死递归：完全不重叠条件为 r < ql 或 qr < l。',
    '完全覆盖后忘了直接 return，导致同一个元素被重复计入答案。',
    '单点更新只改了叶子没更新祖先，或者更新后漏掉用左右孩子之和重算父节点。'
  ],
  problems: [
    { title: 'LeetCode 307. 区域和检索 - 数组可修改', url: 'https://leetcode.cn/problems/range-sum-query-mutable/' },
    { title: 'LeetCode 315. 计算右侧小于当前元素的个数', url: 'https://leetcode.cn/problems/count-of-smaller-numbers-after-self/' }
  ],
  inputHint: '第 1 行：初始数组 n 个整数（0-based 下标 0..n-1，空格分隔）；随后每行一个操作：`u idx val` 表示把 a[idx] 修改为 val，`q l r` 表示查询闭区间 [l, r] 的区间和（0 ≤ l ≤ r < n）。仅对每个 `q` 操作输出一行区间和结果。',
  code: {
    cpp: `
#include <bits/stdc++.h>
${CPP_WIN_IO}
using namespace std;
vector<int> a, tr;
@@build|void build(int i, int l, int r) {
@@bLeaf|    if (l == r) { tr[i] = a[l]; return; }
@@bMid|    int m = (l + r) / 2;
@@bKids|    build(2*i, l, m); build(2*i+1, m+1, r);
@@bSum|    tr[i] = tr[2*i] + tr[2*i+1];
}
@@upd|void upd(int i, int l, int r, int idx, int v) {
@@uLeaf|    if (l == r) { a[idx] = v; tr[i] = v; return; }
@@uMid|    int m = (l + r) / 2;
@@uGo|    if (idx <= m) upd(2*i, l, m, idx, v); else upd(2*i+1, m+1, r, idx, v);
@@uSum|    tr[i] = tr[2*i] + tr[2*i+1];
}
@@query|int query(int i, int l, int r, int ql, int qr) {
@@qNone|    if (qr < l || r < ql) return 0;
@@qFull|    if (ql <= l && r <= qr) return tr[i];
@@qMid|    int m = (l + r) / 2;
@@qLeft|    int s1 = query(2*i, l, m, ql, qr);
@@qRight|    int s2 = query(2*i+1, m+1, r, ql, qr);
@@qSum|    return s1 + s2;
}
int main() {
    _setmode(_fileno(stdout), _O_BINARY);
    string line; getline(cin, line); stringstream ss(line); int x;
    while (ss >> x) a.push_back(x);
    int n = (int)a.size();
    tr.assign(4 * max(1, n), 0);
    if (n) build(1, 0, n - 1);
    while (getline(cin, line)) {
        stringstream os(line); char t; if (!(os >> t)) continue;
        int l, r;
        if (t == 'u') { os >> l >> r; upd(1, 0, n - 1, l, r); }
        else { os >> l >> r; cout << query(1, 0, n - 1, l, r) << "\\n"; }
    }
    return 0;
}
`,
    py: `
import sys
a, tr = [], []

@@build|def build(i, l, r):
@@bLeaf|    if l == r:
        tr[i] = a[l]
        return
@@bMid|    m = (l + r) // 2
@@bKids|    build(2*i, l, m)
    build(2*i+1, m+1, r)
@@bSum|    tr[i] = tr[2*i] + tr[2*i+1]

@@upd|def upd(i, l, r, idx, v):
@@uLeaf|    if l == r:
        a[idx] = v
        tr[i] = v
        return
@@uMid|    m = (l + r) // 2
@@uGo|    if idx <= m: upd(2*i, l, m, idx, v)
    else: upd(2*i+1, m+1, r, idx, v)
@@uSum|    tr[i] = tr[2*i] + tr[2*i+1]

@@query|def query(i, l, r, ql, qr):
@@qNone|    if qr < l or r < ql: return 0
@@qFull|    if ql <= l and r <= qr: return tr[i]
@@qMid|    m = (l + r) // 2
@@qLeft|    s1 = query(2*i, l, m, ql, qr)
@@qRight|    s2 = query(2*i+1, m+1, r, ql, qr)
@@qSum|    return s1 + s2

lines = [l.split() for l in sys.stdin.read().splitlines() if l.strip()]
vals = [int(x) for x in lines[0]]
a.extend(vals)
tr.extend([0] * (4 * max(1, len(a))))
if a: build(1, 0, len(a) - 1)
res = []
for parts in lines[1:]:
    if parts[0] == 'u':
        upd(1, 0, len(a) - 1, int(parts[1]), int(parts[2]))
    else:
        res.append(str(query(1, 0, len(a) - 1, int(parts[1]), int(parts[2]))))
if res:
    sys.stdout.buffer.write(('\\n'.join(res) + '\\n').encode())
`
  },
  presets: [
    { label: '查询、单点修改后再查', stdin: '1 3 5 7 9 11 13 15\nq 2 5\nu 3 20\nq 2 5\nq 0 7\n', expected: '32\n45\n77' },
    { label: '非 2 次幂长度与负值更新', stdin: '5 1 9 2 6 4\nq 0 0\nu 0 10\nq 0 3\nu 5 -3\nq 4 5\n', expected: '5\n22\n3' },
    { label: '小区间修改后查全区间', stdin: '2 4 6 8\nq 1 2\nu 1 0\nq 0 3\n', expected: '10\n16' }
  ],
  run(stdin) {
    const lines = stdin.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    const initA = lines[0].split(/\s+/).map(Number)
    const a = initA.slice()
    const n = a.length
    const tr: number[] = new Array(4 * Math.max(1, n)).fill(0)
    const meta = new Map<number, { i: number; l: number; r: number; x: number; y: number }>()
    const record = (i: number, l: number, r: number) => {
      const d = Math.floor(Math.log2(i))
      const slot = i - Math.pow(2, d)
      meta.set(i, { i, l, r, x: Math.round((800 * (slot + 0.5)) / Math.pow(2, d)), y: 40 + d * 76 })
      if (l !== r) { const m = Math.floor((l + r) / 2); record(2 * i, l, m); record(2 * i + 1, m + 1, r) }
    }
    if (n) record(1, 0, n - 1)
    const order = [...meta.values()].sort((p, q) => p.i - q.i)

    const t = new Tracer()
    const tones = new Map<number, Tone>()
    const subs = new Map<number, string>()
    let arrTones: Record<number, Tone> = {}
    let bracket: [number, number, string?] | undefined
    let pointerIdx: number | null = null
    const outs: number[] = []

    const snap = (cap: string) => [
      tree('线段树（圆内为区间和 tr[i]，下方标签为区间 [l,r]）', order.map((m) => ({
        id: 's' + m.i,
        v: tr[m.i],
        sub: subs.get(m.i) || `[${m.l},${m.r}]`,
        s: tones.get(m.i) || 'normal',
        x: m.x,
        y: m.y
      })), (() => {
        const edges: TreeEdgeV[] = []
        for (const m of order) {
          if (meta.has(2 * m.i)) edges.push({ from: 's' + m.i, to: 's' + (2 * m.i), s: (tones.get(2 * m.i) === 'active' || tones.get(2 * m.i) === 'good') ? 'active' : 'normal' })
          if (meta.has(2 * m.i + 1)) edges.push({ from: 's' + m.i, to: 's' + (2 * m.i + 1), s: (tones.get(2 * m.i + 1) === 'active' || tones.get(2 * m.i + 1) === 'good') ? 'active' : 'normal' })
        }
        return edges
      })(), cap),
      arr('底层数组 a（单元格角标为下标）', a.map((v, idx) => cell(v, arrTones[idx] || 'normal', String(idx))), {
        ...(bracket ? { bracket } : {}),
        ...(pointerIdx !== null && pointerIdx >= 0 && pointerIdx < n ? { pointers: [{ label: 'idx', at: pointerIdx, tone: 'red' as const }] } : {}),
        caption: outs.length ? `已输出查询结果：${outs.join(' / ')}` : '树结构固定坐标，线段树节点值随更新同步刷新'
      })
    ]
    const resetMarks = () => {
      tones.clear(); subs.clear(); arrTones = {}; bracket = undefined; pointerIdx = null
    }

    const build = (i: number, l: number, r: number) => {
      if (l === r) {
        tr[i] = a[l]
        tones.set(i, 'done')
        t.push('bLeaf', `建树叶节点 [${l},${r}]：直接等于 a[${l}] = ${a[l]}。`, snap(`建立叶子区间 [${l},${r}]`), {
          vars: { l, r, sum: tr[i] }, phase: '建线段树'
        })
        return
      }
      const m = Math.floor((l + r) / 2)
      build(2 * i, l, m)
      build(2 * i + 1, m + 1, r)
      tr[i] = tr[2 * i] + tr[2 * i + 1]
      tones.set(i, 'done')
      t.push('bSum', `汇总区间 [${l},${r}]：左和 ${tr[2 * i]} + 右和 ${tr[2 * i + 1]} = ${tr[i]}。`, snap(`区间 [${l},${r}] 初始和 = ${tr[i]}`), {
        vars: { l, r, sum: tr[i] }, phase: '建线段树'
      })
    }
    t.push('build', `开始为长度 ${n} 的数组建立线段树，自底向上计算每个区间的和。`, snap('准备建线段树'), { vars: { n }, phase: '建线段树' })
    if (n) build(1, 0, n - 1)
    t.push('bSum', `线段树建好了：根节点 [0,${n - 1}] 的总和是 ${tr[1]}。下面开始处理操作。`, snap('初始线段树完成'), { vars: { total: tr[1] }, phase: '建线段树完成' })

    const upd = (i: number, l: number, r: number, idx: number, val: number) => {
      tones.set(i, 'active')
      t.push('upd', `更新递归到节点区间 [${l},${r}]，目标下标 idx=${idx}，目标值 val=${val}。`, snap(`更新路径经过 [${l},${r}]`), {
        vars: { l, r, idx, val }, phase: '单点修改'
      })
      if (l === r) {
        const old = a[idx]
        a[idx] = val
        tr[i] = val
        tones.set(i, 'good')
        arrTones[idx] = 'active'
        t.push('uLeaf', `到达叶子 [${l},${l}]：把 a[${idx}] 从 ${old} 改为 ${val}，叶子节点和同步设为 ${val}。`, snap(`叶子 a[${idx}] 改为 ${val}`), {
          vars: { idx, old, val }, phase: '修改叶子'
        })
        return
      }
      const m = Math.floor((l + r) / 2)
      tones.set(i, 'compare')
      t.push('uGo', `中点 m=${m}，idx=${idx} ${idx <= m ? '≤' : '>'} m，继续递归进入${idx <= m ? '左' : '右'}孩子。`, snap(`沿半区继续向下找下标 ${idx}`), {
        vars: { m, idx, child: idx <= m ? 'L' : 'R' }, phase: '向下定位'
      })
      if (idx <= m) upd(2 * i, l, m, idx, val)
      else upd(2 * i + 1, m + 1, r, idx, val)
      tr[i] = tr[2 * i] + tr[2 * i + 1]
      tones.set(i, 'good')
      t.push('uSum', `从孩子返回，重算 [${l},${r}] 的和：${tr[2 * i]} + ${tr[2 * i + 1]} = ${tr[i]}。`, snap(`自底向上刷新 [${l},${r}] = ${tr[i]}`), {
        vars: { l, r, sum: tr[i] }, phase: '向上重算'
      })
    }

    for (const raw of lines.slice(1)) {
      const parts = raw.split(/\s+/)
      resetMarks()
      if (parts[0] === 'u') {
        const idx = Number(parts[1])
        const val = Number(parts[2])
        pointerIdx = idx
        arrTones[idx] = 'window'
        t.push('upd', `执行单点更新命令 u ${idx} ${val}：目标是把数组下标 ${idx} 改为 ${val}。`, snap(`准备修改 a[${idx}] = ${val}`), {
          vars: { idx, val }, phase: `u ${idx} ${val}`
        })
        upd(1, 0, n - 1, idx, val)
        pointerIdx = null
        arrTones[idx] = 'done'
        t.push('uSum', `单点更新 u ${idx} ${val} 完成，根区间和已更新为 ${tr[1]}。`, snap('更新完成，全树和已同步'), { vars: { rootSum: tr[1] }, phase: '更新完成' })
      } else {
        const ql = Number(parts[1])
        const qr = Number(parts[2])
        bracket = [ql, qr, `查询 [${ql},${qr}]`]
        const pathNodes = new Set<number>()
        const canonNodes = new Set<number>()
        const applyQueryTone = () => {
          tones.clear()
          for (const i of pathNodes) if (!canonNodes.has(i)) tones.set(i, 'active')
          for (const i of canonNodes) tones.set(i, 'good')
          for (let k = ql; k <= qr; k++) arrTones[k] = 'good'
        }
        const qRec = (i: number, l: number, r: number): number => {
          t.push('query', `查询节点 [${l},${r}]（和为 ${tr[i]}），询问目标区间 [${ql},${qr}]。`, snap(`进入查询区间 [${l},${r}]`), {
            vars: { l, r, ql, qr, nodeSum: tr[i] }, phase: `查询 [${ql},${qr}]`
          })
          if (qr < l || r < ql) {
            tones.set(i, 'muted')
            t.push('qNone', `区间 [${l},${r}] 与 [${ql},${qr}] 完全不相交，返回 0，不继续深入。`, snap(`[${l},${r}] 不在目标范围内，跳过`), {
              vars: { l, r, ret: 0 }, phase: '完全无关'
            })
            return 0
          }
          if (ql <= l && r <= qr) {
            canonNodes.add(i)
            pathNodes.add(i)
            applyQueryTone()
            subs.set(i, `[${l},${r}] ✓`)
            t.push('qFull', `区间 [${l},${r}] 被 [${ql},${qr}] 完全包住！这是规范分解片段，直接整段收下 tr[${i}]=${tr[i]} 并停止分裂。`, snap(`规范区间 [${l},${r}] 贡献和 ${tr[i]}`), {
              vars: { l, r, ret: tr[i], 累计规范段: canonNodes.size }, phase: '完全覆盖命中'
            })
            return tr[i]
          }
          tones.set(i, 'active')
          pathNodes.add(i)
          applyQueryTone()
          const m = Math.floor((l + r) / 2)
          t.push('qMid', `区间 [${l},${r}] 只与目标 [${ql},${qr}] 部分重叠，以中点 m=${m} 劈开递归左右两半。`, snap(`部分重叠，从 m=${m} 分裂`), {
            vars: { l, r, m, ql, qr }, phase: '部分重叠分裂'
          })
          const s1 = qRec(2 * i, l, m)
          t.push('qLeft', `左半 [${l},${m}] 查完，得到部分和 s1=${s1}。`, snap(`左半部分和 = ${s1}`), {
            vars: { s1, range: `[${l},${m}]` }, phase: '合并左半'
          })
          const s2 = qRec(2 * i + 1, m + 1, r)
          applyQueryTone()
          t.push('qRight', `右半 [${m + 1},${r}] 查完得到 s2=${s2}，本节点合计返回 ${s1}+${s2}=${s1 + s2}。`, snap(`合并得到 ${s1 + s2}`), {
            vars: { s1, s2, ret: s1 + s2 }, phase: '汇总返回'
          })
          return s1 + s2
        }
        const ans = qRec(1, 0, n - 1)
        applyQueryTone()
        outs.push(ans)
        t.push('qSum', `查询 [${ql},${qr}] 完成：共拆出 ${canonNodes.size} 个规范区间（标绿），它们拼起来正好覆盖目标区间，总和 = ${ans}。`, snap(`规范区间总和 = ${ans}`), {
          vars: { ql, qr, ans, segs: canonNodes.size }, phase: '查询完成'
        })
      }
    }
    const stdout = outs.join('\n')
    return t.done('qSum', stdout, snap(`全部操作完成，共输出 ${outs.length} 个查询结果`), `线段树操作执行完毕，查询结果依次为：${outs.join('、')}。`)
  }
}

const fenwick: Algorithm = {
  ...catalogItem('fenwick-tree'),
  idea: '树状数组（Fenwick Tree / BIT）是一个伪装成一维数组的神奇结构：下标 i 的二进制最低位 1 称为 lowbit(i)，bit[i] 恰好保管从 i-lowbit(i)+1 到 i 这一小段原数组的和。单点加一个数时，受影响的管辖格都包含这个位置，所以每次 i += lowbit(i) 向右跳到下一个管辖它的祖先；求前缀和时反过来，每次 i -= lowbit(i) 向左剥掉已统计的最短一段，O(log n) 步就拼完 [1, i]。',
  pattern: '加数往右跳（i += lowbit），前缀往左剥（i -= lowbit）。',
  invariant: '任意时刻 bit[i] = sum(a[i - lowbit(i) + 1 .. i])（1-based）；对任意 i，sum(i) 返回恰好为原数组 a[1..i] 之和，且每次加/查访问的 BIT 下标序列完全由 lowbit 跳转决定。',
  pitfalls: [
    '忘记 BIT 下标从 1 开始：i=0 时 lowbit(0)=0 会导致死循环或越界。',
    '把区间查询 [l, r] 写成 sum(r) - sum(l)，正确写法是 sum(r) - sum(l-1)。',
    '建树用线性初始化或逐个 add 混淆后重复累加；单点更新传入的是增量 delta 而不是新值。'
  ],
  problems: [
    { title: 'LeetCode 307. 区域和检索 - 数组可修改', url: 'https://leetcode.cn/problems/range-sum-query-mutable/' },
    { title: 'LeetCode 315. 计算右侧小于当前元素的个数', url: 'https://leetcode.cn/problems/count-of-smaller-numbers-after-self/' }
  ],
  inputHint: '第 1 行：初始数组 n 个整数（内部采用 1-based 下标，输入从左到右对应位置 1..n）；随后每行一个操作：`a i x` 表示给位置 i 加上增量 x（a[i] += x），`q l r` 表示查询闭区间 [l, r] 的和（1 ≤ l ≤ r ≤ n）。仅对每个 `q` 操作输出一行查询结果。',
  code: {
    cpp: `
#include <bits/stdc++.h>
${CPP_WIN_IO}
using namespace std;
int n, a[105], bit[105];
@@add|void add(int i, int v) {
@@addLoop|    for (; i <= n; i += i & -i) {
@@addDo|        bit[i] += v;
    }
}
@@sum|int sum(int i) {
@@sInit|    int s = 0;
@@sumLoop|    for (; i > 0; i -= i & -i) {
@@sumDo|        s += bit[i];
    }
@@sumRet|    return s;
}
int main() {
    _setmode(_fileno(stdout), _O_BINARY);
    string line; getline(cin, line); stringstream ss(line); int x;
    while (ss >> x) a[++n] = x;
@@init|    for (int i = 1; i <= n; ++i) add(i, a[i]);
    while (getline(cin, line)) {
        stringstream os(line); char t; if (!(os >> t)) continue;
        if (t == 'a') { int i, v; os >> i >> v; a[i] += v; add(i, v); }
@@range|        else { int l, r; os >> l >> r; cout << sum(r) - sum(l - 1) << "\\n"; }
    }
    return 0;
}
`,
    py: `
import sys
a, bit = [0], []

@@add|def add(i, v):
@@addLoop|    while i <= len(a) - 1:
@@addDo|        bit[i] += v
        i += i & -i

@@sum|def prefix(i):
@@sInit|    s = 0
@@sumLoop|    while i > 0:
@@sumDo|        s += bit[i]
        i -= i & -i
@@sumRet|    return s

lines = [l.split() for l in sys.stdin.read().splitlines() if l.strip()]
a.extend(int(v) for v in lines[0])
n = len(a) - 1
bit.extend([0] * (n + 1))
@@init|for i in range(1, n + 1):
    add(i, a[i])
res = []
for parts in lines[1:]:
    if parts[0] == 'a':
        i, v = int(parts[1]), int(parts[2])
        a[i] += v
        add(i, v)
@@range|    else:
        l, r = int(parts[1]), int(parts[2])
        res.append(str(prefix(r) - prefix(l - 1)))
if res:
    sys.stdout.buffer.write(('\\n'.join(res) + '\\n').encode())
`
  },
  presets: [
    { label: 'lowbit 经典跳动与区间差分', stdin: '5 3 7 1 8 2 4 6\nq 1 8\nq 3 6\na 3 10\nq 3 6\na 8 -2\nq 1 8\n', expected: '36\n18\n28\n44' },
    { label: '非 2 次幂长度与单点前缀', stdin: '2 4 6 8 10 12\nq 2 5\nq 1 1\na 5 -6\nq 4 6\na 1 3\nq 1 6\n', expected: '28\n2\n24\n39' },
    { label: '含负数与单格区间', stdin: '10 -2 5 3\nq 1 4\nq 2 2\na 4 7\nq 3 4\n', expected: '16\n-2\n15' }
  ],
  run(stdin) {
    const lines = stdin.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    const vals = lines[0].split(/\s+/).map(Number)
    const n = vals.length
    const a = [0, ...vals]
    const bit: number[] = new Array(n + 1).fill(0)
    const t = new Tracer()
    const bitTones: Record<number, Tone> = {}
    const aTones: Record<number, Tone> = {}
    let ptrI: number | null = null
    const outs: number[] = []

    const lowbit = (x: number) => x & -x
    const cov = (i: number) => `[${i - lowbit(i) + 1},${i}]`

    const snap = (cap: string) => [
      arr('原数组 a（角标为 1-based 位置 i）', a.slice(1).map((v, k) => cell(v, aTones[k + 1] || 'normal', String(k + 1))), {
        caption: '下方 bit[i] 的管辖区间对应此数组中 [i-lowbit(i)+1, i] 的原生位置'
      }),
      arr('树状数组 bit（下方区间即管辖范围）', bit.slice(1).map((v, k) => {
        const i = k + 1
        return cell(v, bitTones[i] || 'normal', String(i), cov(i))
      }), {
        ...(ptrI !== null && ptrI >= 1 && ptrI <= n ? { pointers: [{ label: 'i', at: ptrI - 1, tone: 'red' as const }] } : {}),
        caption: `${cap} · 已输出查询：${outs.join(' / ') || '—'}`
      })
    ]
    const clearMarks = () => {
      for (const k of Object.keys(bitTones)) delete bitTones[Number(k)]
      for (const k of Object.keys(aTones)) delete aTones[Number(k)]
      ptrI = null
    }
    const highlightCov = (i: number, tone: Tone) => {
      for (let j = i - lowbit(i) + 1; j <= i; j++) aTones[j] = tone
    }

    const add = (i: number, v: number, label: string) => {
      const start = i
      t.push('add', `${label}：给位置 ${start} 增加 ${v}，所有管辖区间包含 ${start} 的 BIT 格子都要更新。从 i=${start} 开始按 lowbit 向右跳。`, snap(`add(${start}, ${v}) 开始`), {
        vars: { i: start, v, lowbit: lowbit(start) }, phase: '单点加 delta'
      })
      while (i <= n) {
        const lb = lowbit(i)
        ptrI = i
        bitTones[i] = 'window'
        highlightCov(i, 'window')
        t.push('addLoop', `当前 i=${i} ≤ n=${n}：lowbit(${i})=${lb}，本轮更新管辖区间 ${cov(i)} 的 bit[${i}]，结束后跳到 i+lowbit=${i + lb}。`, snap(`检查并准备更新 bit[${i}]`), {
          vars: { i, lowbit: lb, next: i + lb, range: cov(i) }, phase: 'lowbit 右跳'
        })
        const old = bit[i]
        bit[i] += v
        bitTones[i] = 'active'
        t.push('addDo', `bit[${i}] 加上 ${v}：从 ${old} 变为 ${bit[i]}（该格覆盖 ${cov(i)} 共 ${lb} 个位置，每个位置都含增量 ${v}）。`, snap(`bit[${i}]: ${old} → ${bit[i]}`), {
          vars: { i, old, now: bit[i], lowbit: lb }, phase: '更新 bit'
        })
        clearMarks()
        i += lb
      }
    }

    t.push('init', `用逐个 add 的方式建树：把初始数组 ${vals.join(', ')} 依次加到 BIT 中（共 ${n} 次单点加）。`, snap('初始化空 BIT'), { vars: { n }, phase: '建树' })
    for (let i = 1; i <= n; i++) add(i, a[i], `建树第 ${i} 格`)

    const prefix = (i: number): number => {
      let s = 0
      t.push('sum', `开始求前缀和 sum(${i})：sum 初始为 0，从 bit[${i}] 起向左剥掉 lowbit 管辖段。`, snap(`prefix(${i}) 开始`), {
        vars: { i, s: 0 }, phase: '前缀和'
      })
      t.push('sInit', `初始化累加器 s=0，循环条件 i>0 决定是否继续向左跳。`, snap(`准备累加，当前 i=${i}`), {
        vars: { i, s }, phase: '前缀和'
      })
      while (i > 0) {
        const lb = lowbit(i)
        ptrI = i
        bitTones[i] = 'active'
        highlightCov(i, 'window')
        const oldS = s
        s += bit[i]
        t.push('sumDo', `累加 bit[${i}]（管辖 ${cov(i)}，值 ${bit[i]}）：s 从 ${oldS} 变为 ${s}；随后 i -= lowbit(${i})=${lb}，下一步 i 变为 ${i - lb}。`, snap(`加上 bit[${i}] 后累计 s=${s}`), {
          vars: { i, bitVal: bit[i], s, lowbit: lb, next: i - lb }, phase: 'lowbit 左剥'
        })
        clearMarks()
        i -= lb
      }
      t.push('sumRet', `i 已减到 0，所有区间段恰好不重不漏拼成 [1, 原终点]，返回前缀和 ${s}。`, snap(`返回前缀和 ${s}`), {
        vars: { ret: s }, phase: '前缀和返回'
      })
      return s
    }

    for (const raw of lines.slice(1)) {
      const parts = raw.split(/\s+/)
      clearMarks()
      if (parts[0] === 'a') {
        const idx = Number(parts[1])
        const v = Number(parts[2])
        a[idx] += v
        aTones[idx] = 'good'
        t.push('add', `执行加点操作 a ${idx} ${v}：原数组 a[${idx}] 累加 ${v} 后变为 ${a[idx]}，现在同步更新 BIT。`, snap(`原数组 a[${idx}] 已加上 ${v}`), {
          vars: { idx, delta: v, newVal: a[idx] }, phase: `a ${idx} ${v}`
        })
        add(idx, v, `修改同步`)
      } else {
        const l = Number(parts[1])
        const r = Number(parts[2])
        const sr = prefix(r)
        const sl = prefix(l - 1)
        clearMarks()
        for (let j = l; j <= r; j++) aTones[j] = 'good'
        const ans = sr - sl
        outs.push(ans)
        t.push('range', `区间和 [${l},${r}] = sum(${r}) - sum(${l - 1}) = ${sr} - ${sl} = ${ans}，输出 ${ans}（绿色标出原数组覆盖段）。`, snap(`查询 [${l},${r}] = ${ans}`), {
          vars: { l, r, prefixR: sr, prefixL: sl, ans }, phase: `输出 ${ans}`
        })
      }
    }
    const stdout = outs.join('\n')
    return t.done('range', stdout, snap('全部树状数组操作执行完毕'), `全部操作完成，依次输出：${outs.join('、')}。`)
  }
}

export const algorithms: Algorithm[] = [
  treeDfs,
  treeBfs,
  maxDepth,
  lca,
  bstSearchInsert,
  bstDelete,
  validateBst,
  avl,
  segmentTree,
  fenwick
]
