import { Tracer, arr, cell, grid, tree, ints, nonEmptyLines } from '../builder'
import { catalogItem } from '../catalog'
import type { Algorithm, Tone, TreeEdgeV, TreeNodeV, TreeView } from '../types'

interface BNodeInfo {
  id: string
  parent: string | null
  label: string
  sub: string
  depth: number
  edgeLabel: string
  x: number
  y: number
}

class Blueprint {
  nodes: BNodeInfo[] = []
  byId = new Map<string, BNodeInfo>()
  childIds = new Map<string, string[]>()

  constructor(rootLabel: string, rootSub = '') {
    this.add('root', null, rootLabel, 0, rootSub, '')
  }

  add(id: string, parent: string | null, label: string, depth: number, sub = '', edgeLabel = ''): BNodeInfo {
    const existing = this.byId.get(id)
    if (existing) return existing
    const node: BNodeInfo = { id, parent, label, sub, depth, edgeLabel, x: 400, y: 32 }
    this.byId.set(id, node)
    this.nodes.push(node)
    if (parent !== null) {
      const kids = this.childIds.get(parent) ?? []
      kids.push(id)
      this.childIds.set(parent, kids)
    }
    return node
  }

  layout(): this {
    const order: string[] = []
    const visit = (id: string) => {
      const kids = this.childIds.get(id) ?? []
      if (!kids.length) {
        order.push(id)
        return
      }
      const mid = Math.ceil(kids.length / 2)
      for (let i = 0; i < mid; i++) visit(kids[i])
      order.push(id)
      for (let i = mid; i < kids.length; i++) visit(kids[i])
    }
    visit('root')
    const slot = new Map(order.map((id, i) => [id, i]))
    const maxD = Math.max(1, ...this.nodes.map((n) => n.depth))
    for (const n of this.nodes) {
      n.x = order.length <= 1 ? 400 : Math.round(60 + ((slot.get(n.id) ?? 0) / (order.length - 1)) * 680)
      n.y = Math.round(32 + (n.depth / maxD) * 272)
    }
    return this
  }

  view(states: Map<string, Tone>, subs: Map<string, string> = new Map(), caption?: string): TreeView {
    const nodes: TreeNodeV[] = this.nodes.map((n) => ({
      id: n.id,
      v: n.label,
      sub: subs.get(n.id) ?? n.sub,
      s: states.get(n.id) ?? 'hidden',
      x: n.x,
      y: n.y
    }))
    const edges: TreeEdgeV[] = []
    for (const n of this.nodes) {
      if (n.parent === null) continue
      const st = states.get(n.id) ?? 'hidden'
      const es: Tone = st === 'hidden' ? 'hidden' : st === 'active' ? 'active' : st === 'good' ? 'good' : 'muted'
      edges.push({ from: n.parent, to: n.id, s: es, ...(n.edgeLabel ? { label: n.edgeLabel } : {}) })
    }
    return tree('回溯决策树（节点位置预先固定）', nodes, edges, caption)
  }
}

function pathView(title: string, path: (string | number)[], tone: Tone = 'active', caption?: string) {
  const items = path.length ? path.map((v, i) => cell(v, tone, undefined, `${i + 1}层`)) : [cell('空', 'muted')]
  return arr(title, items, {
    ...(path.length ? { pointers: [{ label: 'path尾', at: path.length - 1, tone: 'olive' as const }] } : {}),
    ...(caption ? { caption } : {})
  })
}

function numsPath(path: readonly number[]): string {
  return path.length ? path.join(' ') : '[]'
}

const childId = (parent: string, token: string | number) => `${parent}#${String(token)}`

export const algorithms: Algorithm[] = [
  {
    ...catalogItem('subsets'),
    idea: '把子集想成一棵不断向右延伸的选择树：每个结点本身就是 path 的一份快照，所以一进函数就收集，不用等到叶子。固定从 start 往后挑元素，既不会重复也不会漏解；往深走一层就压入一个数，回来时再把尾部弹掉，还原给下一个兄弟分支用。',
    pattern: '进结点先收快照 → 从 start 向右「选进 path → 递归 → 撤销」→ 只往右不回头。',
    invariant: '进入 dfs(start) 时，path 对应的下标严格递增且都小于 start；每个下标组合在整个搜索中恰好对应唯一一个递归结点。',
    pitfalls: [
      '只在叶子收集答案会漏掉大量合法子集：子集题每个结点（包括根的空集）都是答案。',
      '递归回来忘记 path.pop() 撤销，残留元素会污染后续兄弟分支。',
      '把 path 的引用直接塞进答案而不复制快照，pop 之后所有答案一起变空（Python 必须 path[:]）。',
      '递归参数写成 0 或 dfs(start) 而不是 dfs(i+1)，造成子集重复或死循环。'
    ],
    problems: [
      { title: 'LeetCode 78. 子集', url: 'https://leetcode.cn/problems/subsets/' },
      { title: 'LeetCode 90. 子集 II', url: 'https://leetcode.cn/problems/subsets-ii/' },
      { title: 'LeetCode 77. 组合', url: 'https://leetcode.cn/problems/combinations/' }
    ],
    inputHint: '一行若干空格分隔的互不相同的整数（顺序任意，程序先升序排序；空输入表示 n=0）。stdout 每行一个子集（元素空格分隔），空子集输出 []。建议追踪 n≤4。',
    code: {
      cpp: `
#include <cstdio>
#include <vector>
#include <algorithm>
#ifdef _WIN32
#include <io.h>
#include <fcntl.h>
#endif
using namespace std;
vector<int> a, path;
vector<vector<int>> ans;

@@dfs|void dfs(int start) {
@@record|    ans.push_back(path);
@@loop|    for (int i = start; i < (int)a.size(); i++) {
@@choose|        path.push_back(a[i]);
@@recurse|        dfs(i + 1);
@@undo|        path.pop_back();
    }
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int x;
    while (scanf("%d", &x) == 1) a.push_back(x);
    sort(a.begin(), a.end());
    dfs(0);
@@out|    for (auto &s : ans) {
        if (s.empty()) printf("[]");
        for (size_t i = 0; i < s.size(); i++) printf(i ? " %d" : "%d", s[i]);
        printf("\\n");
    }
}
`,
      py: `
import sys
sys.stdout.reconfigure(newline='\\n')

a = [int(x) for x in sys.stdin.read().split()]
a.sort()
path, ans = [], []

@@dfs|def dfs(start):
@@record|    ans.append(path[:])
@@loop|    for i in range(start, len(a)):
@@choose|        path.append(a[i])
@@recurse|        dfs(i + 1)
@@undo|        path.pop()

dfs(0)
@@out|for s in ans:
    print(' '.join(map(str, s)) if s else '[]')
`
    },
    presets: [
      { label: '经典三元素子集', stdin: '1 2 3\n', expected: '[]\n1\n1 2\n1 2 3\n1 3\n2\n2 3\n3' },
      { label: '乱序输入先升序', stdin: '4 2\n', expected: '[]\n2\n2 4\n4' },
      { label: '四元素完整子集树', stdin: '1 2 3 4\n', expected: '[]\n1\n1 2\n1 2 3\n1 2 3 4\n1 2 4\n1 3\n1 3 4\n1 4\n2\n2 3\n2 3 4\n2 4\n3\n3 4\n4' }
    ],
    run(stdin) {
      const t = new Tracer()
      const a = ints(stdin).sort((x, y) => x - y)
      const n = a.length
      const path: number[] = []
      const collected: string[] = []
      const bp = new Blueprint('∅', 'start=0')

      const fillTree = (bpId: string, start: number, depth: number) => {
        for (let i = start; i < n; i++) {
          const cid = childId(bpId, i)
          bp.add(cid, bpId, String(a[i]), depth + 1, `start=${i + 1}`, `${a[i]}`)
          fillTree(cid, i + 1, depth + 1)
        }
      }
      fillTree('root', 0, 0)
      bp.layout()

      const status = new Map<string, Tone>()
      const subs = new Map<string, string>()
      const stack: string[] = []
      const frames: string[] = []
      const statesNow = () => {
        const s = new Map<string, Tone>(status)
        s.set('root', stack.includes('root') ? 'active' : 'done')
        for (const id of stack) s.set(id, 'active')
        return s
      }
      const snap = (tone: Tone = 'active', caption?: string) => [
        pathView('当前子集 path', path, tone, caption ?? `候选池 [${a.join(', ')}]，已收集 ${collected.length} 个子集`),
        bp.view(statesNow(), subs, '每个结点都是一份子集答案；active 结点构成当前递归路径，其余亮结点已收集')
      ]

      t.push('dfs', `候选先升序排成 [${a.join(', ')}]，从根结点 dfs(0) 出发，空 path 也是第 1 个子集。`, snap(), {
        vars: { n, start: 0, collected: 0 },
        frames: ['dfs(0)'],
        phase: '初始化'
      })

      const dfsTrace = (start: number, bpId: string) => {
        stack.push(bpId)
        frames.push(`dfs(${start})`)
        collected.push(path.length ? path.join(' ') : '[]')
        subs.set(bpId, `解 #${collected.length}`)
        t.push('record', `进入 dfs(start=${start})：记录当前 path 的快照 ${numsPath(path)}（第 ${collected.length} 个答案），存的是拷贝而非引用。`, snap(), {
          vars: { start, depth: path.length, solutions: collected.length, path: numsPath(path) },
          frames: [...frames]
        })

        for (let i = start; i < n; i++) {
          t.push('loop', `循环只往右看：考察 i=${i}（值 ${a[i]}），下标 < ${start} 的元素不再回头选。`, snap('compare'), {
            vars: { start, i, candidate: a[i], path: numsPath(path) },
            frames: [...frames]
          })
          path.push(a[i])
          t.push('choose', `做选择：path.push(${a[i]}) → path = [${path.join(' ')}]，深度变为 ${path.length}。`, snap(), {
            vars: { start, i, chosen: a[i], depth: path.length, path: numsPath(path) },
            frames: [...frames]
          })
          t.push('recurse', `递归下沉到 dfs(${i + 1})：子问题只允许继续选下标 ≥ ${i + 1} 的元素。`, snap(), {
            vars: { fromStart: start, nextStart: i + 1, depth: path.length },
            frames: [...frames, `dfs(${i + 1})`]
          })
          dfsTrace(i + 1, childId(bpId, i))
          path.pop()
          status.set(childId(bpId, i), 'good')
          t.push('undo', `撤销选择：pop 掉 ${a[i]}，path 恢复为 ${numsPath(path)}（回到 dfs(${start})），接着试同一个父结点下的下一个候选。`, snap('compare'), {
            vars: { start, i, removed: a[i], depth: path.length, path: numsPath(path) },
            frames: [...frames],
            phase: '撤销回溯'
          })
        }
        stack.pop()
        frames.pop()
        if (bpId !== 'root') status.set(bpId, 'good')
      }
      dfsTrace(0, 'root')
      const stdout = collected.join('\n')
      return t.done('out', stdout, snap('done', `共 ${collected.length} 个子集，path 已还原为空`), `搜索完毕，所有选择均已撤销，path 恢复为 ${numsPath(path)}；按决策树先序逐行输出 ${collected.length} 个子集。`)
    }
  },

  {
    ...catalogItem('permutations'),
    idea: '排列讲究先后顺序：每一层不再问“从哪个下标之后选”，而是问“手里还没用过的数里，这一个位置放谁”。用 used 数组给已经站在 path 里的数打标记，走到长度 n 的叶子就收割；递归回来既要弹出 path 尾部，也要把 used 标记擦干净，两把锁一起开。',
    pattern: '每层挑一个 used=false 的数 → 标记并压栈 → 递归下一格 → 弹出并清除标记。',
    invariant: '任意时刻 path 与 {a[i] : used[i]=true} 一一对应，path.length = true 标记个数；used[i]=false 的数恰好是当前位置全部可选候选。',
    pitfalls: [
      '忘记用 used 判重会把同一元素重复放进排列；套子集的 start 模板又会漏掉换序排列。',
      '撤销时只写 path.pop() 而忘了 used[i]=false，后续分支会误以为该数永远被占用而大量漏解。',
      '收割答案直接保存 path 引用，递归结束后所有排列快照都被 pop 成空（Python 必须 path[:]）。',
      '在 for 循环结束后才统一清除 used 而不是每次递归后立刻恢复，导致同层兄弟候选互相污染。'
    ],
    problems: [
      { title: 'LeetCode 46. 全排列', url: 'https://leetcode.cn/problems/permutations/' },
      { title: 'LeetCode 47. 全排列 II', url: 'https://leetcode.cn/problems/permutations-ii/' }
    ],
    inputHint: '一行 n 个空格分隔的互不相同的整数（程序先升序排序，建议 n≤4）。stdout 每行一个排列（数字间空格分隔），按字典序输出。',
    code: {
      cpp: `
#include <cstdio>
#include <vector>
#include <algorithm>
#ifdef _WIN32
#include <io.h>
#include <fcntl.h>
#endif
using namespace std;
vector<int> a, path;
vector<bool> used;
vector<vector<int>> ans;

@@dfs|void dfs() {
@@found|    if (path.size() == a.size()) {
@@save|        ans.push_back(path);
        return;
    }
@@loop|    for (int i = 0; i < (int)a.size(); i++) {
@@skip|        if (used[i]) continue;
@@choose|        used[i] = true; path.push_back(a[i]);
@@recurse|        dfs();
@@undo|        path.pop_back(); used[i] = false;
    }
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int x;
    while (scanf("%d", &x) == 1) a.push_back(x);
    sort(a.begin(), a.end());
    used.assign(a.size(), false);
    dfs();
@@out|    for (auto &s : ans) {
        for (size_t i = 0; i < s.size(); i++) printf(i ? " %d" : "%d", s[i]);
        printf("\\n");
    }
}
`,
      py: `
import sys
sys.stdout.reconfigure(newline='\\n')

a = [int(x) for x in sys.stdin.read().split()]
a.sort()
path, ans = [], []
used = [False] * len(a)

@@dfs|def dfs():
@@found|    if len(path) == len(a):
@@save|        ans.append(path[:])
        return
@@loop|    for i in range(len(a)):
@@skip|        if used[i]: continue
@@choose|        used[i] = True; path.append(a[i])
@@recurse|        dfs()
@@undo|        path.pop(); used[i] = False

dfs()
@@out|for s in ans:
    print(' '.join(map(str, s)))
`
    },
    presets: [
      { label: '经典三元素排列', stdin: '1 2 3\n', expected: '1 2 3\n1 3 2\n2 1 3\n2 3 1\n3 1 2\n3 2 1' },
      { label: '两元素小排列', stdin: '4 2\n', expected: '2 4\n4 2' },
      { label: '四元素全排列', stdin: '1 2 3 4\n', expected: [
        '1 2 3 4', '1 2 4 3', '1 3 2 4', '1 3 4 2', '1 4 2 3', '1 4 3 2',
        '2 1 3 4', '2 1 4 3', '2 3 1 4', '2 3 4 1', '2 4 1 3', '2 4 3 1',
        '3 1 2 4', '3 1 4 2', '3 2 1 4', '3 2 4 1', '3 4 1 2', '3 4 2 1',
        '4 1 2 3', '4 1 3 2', '4 2 1 3', '4 2 3 1', '4 3 1 2', '4 3 2 1'
      ].join('\n') }
    ],
    run(stdin) {
      const t = new Tracer()
      const a = ints(stdin).sort((x, y) => x - y)
      const n = a.length
      const path: number[] = []
      const used: boolean[] = new Array(n).fill(false)
      const sols: string[] = []
      const bp = new Blueprint('根', `0/${n}`)

      const fillTree = (bpId: string, mask: boolean[], depth: number) => {
        for (let i = 0; i < n; i++) {
          if (mask[i]) continue
          const nm = [...mask]
          nm[i] = true
          const cid = childId(bpId, i)
          bp.add(cid, bpId, String(a[i]), depth + 1, depth + 1 === n ? '候选叶子' : `第${depth + 1}位`, `放${a[i]}`)
          if (depth + 1 < n) fillTree(cid, nm, depth + 1)
        }
      }
      fillTree('root', new Array(n).fill(false), 0)
      bp.layout()

      const status = new Map<string, Tone>()
      const subs = new Map<string, string>()
      const stack: string[] = []
      const frames: string[] = []
      const statesNow = () => {
        const s = new Map<string, Tone>(status)
        s.set('root', stack.includes('root') ? 'active' : 'done')
        for (const id of stack) s.set(id, 'active')
        return s
      }
      const usedText = () => used.map((u) => (u ? '1' : '0')).join('')
      const snap = (candIdx = -1, bad = false) => [
        pathView('当前排列 path', path, 'active', `used=[${usedText()}]（1=已选）｜剩余可选: ${a.filter((_, i) => !used[i]).join(', ') || '无'}`),
        bp.view(statesNow(), subs, `第 ${path.length + 1}/${n} 位${candIdx >= 0 ? `；考察 a[${candIdx}]=${a[candIdx]}（${bad ? 'used=true 跳过' : '候选'}）` : ''}；绿=排列解，暗=已回溯内结点`)
      ]

      t.push('dfs', `排列对顺序敏感：同一层从所有 used=false 的元素里挑一个填当前位，而不是像子集那样只看右边。`, snap(), {
        vars: { n, depth: 0, solutions: 0 },
        frames: ['dfs(第1位)'],
        phase: '初始化'
      })

      const dfsTrace = (bpId: string) => {
        stack.push(bpId)
        frames.push(`dfs(第${path.length + 1}位)`)
        t.push('found', `检查递归出口：path 长度 ${path.length} ${path.length === n ? '=' : '<'} ${n}${path.length === n ? '，已填满 n 个位置，进入叶子收割！' : '，继续挑选未用过的元素'}。`, snap(), {
          vars: { depth: path.length, n, used: usedText(), full: path.length === n },
          frames: [...frames]
        })
        if (path.length === n) {
          sols.push(path.join(' '))
          subs.set(bpId, `排列 #${sols.length}`)
          status.set(bpId, 'good')
          t.push('save', `收集叶子排列 [${path.join(' ')}]（第 ${sols.length} 个）：保存快照拷贝，然后立即 return 返回上一层。`, snap(), {
            vars: { depth: n, solutions: sols.length, path: numsPath(path) },
            frames: [...frames],
            phase: '找到解'
          })
          stack.pop()
          frames.pop()
          return
        }

        for (let i = 0; i < n; i++) {
          t.push('loop', `for 循环扫到候选 i=${i}（值 ${a[i]}），查看 used 标记：${used[i] ? 'true（已在 path）' : 'false（可选）'}。`, snap(i, used[i]), {
            vars: { i, candidate: a[i], usedFlag: used[i], depth: path.length },
            frames: [...frames]
          })
          if (used[i]) {
            t.push('skip', `${a[i]} 的 used=${true}，continue 跳过——同一元素不能在排列里出现两次。`, snap(i, true), {
              vars: { i, skipped: a[i], reason: 'used=true', depth: path.length },
              frames: [...frames],
              phase: '剪枝'
            })
            continue
          }
          used[i] = true
          path.push(a[i])
          t.push('choose', `做选择：used[${i}]=true 且 path.push(${a[i]})，标记与压栈成对执行。`, snap(), {
            vars: { i, chosen: a[i], depth: path.length, used: usedText(), path: numsPath(path) },
            frames: [...frames]
          })
          t.push('recurse', `递归填下一位 dfs()：本层 used 标记保留不动，让子递归挑剩余元素。`, snap(), {
            vars: { i, depth: path.length, used: usedText() },
            frames: [...frames, `dfs(第${path.length + 1}位)`]
          })
          dfsTrace(childId(bpId, i))
          path.pop()
          used[i] = false
          if (status.get(childId(bpId, i)) !== 'good') status.set(childId(bpId, i), 'muted')
          t.push('undo', `撤销双恢复：path.pop() 弹出 ${a[i]}，同时 used[${i}]=false！path=${numsPath(path)}、used=[${usedText()}]，本层可放心试下一个数。`, snap(), {
            vars: { i, removed: a[i], depth: path.length, used: usedText(), path: numsPath(path) },
            frames: [...frames],
            phase: '撤销回溯'
          })
        }
        stack.pop()
        frames.pop()
        if (bpId !== 'root') status.set(bpId, 'muted')
      }
      dfsTrace('root')
      return t.done('out', sols.join('\n'), [
        pathView('搜索结束，path 已清空', path, 'done', `共生成 ${sols.length} 个排列，按字典序输出`),
        bp.view(statesNow(), subs, `绿色叶子为 ${sols.length} 个排列解；内部结点均已回溯完（used 全恢复 false）`)
      ], `全排列搜索完成，used 数组全部恢复 false，共输出 ${sols.length} 个排列。`)
    }
  },

  {
    ...catalogItem('combination-sum'),
    idea: '每个候选硬币可以无限次使用，但组合不区分先后顺序——所以给递归传只增不减的 start：下一轮传 i（不是 i+1）就允许再用一次当前硬币，同时禁止回头选小下标造成换序重复。候选升序后，一旦面值超过 remain 就能直接 break 剪掉右边整片超支分支。',
    pattern: 'remain=0 收快照 → 从 start 向右选 → 传 remain-a[i] 且 start=i 递归 → pop 撤销 → 超支 break。',
    invariant: 'path 内元素下标非递减且都 ≥ 0、上一轮传入的 start；sum(path) + remain = target，且 path 中每个元素都 ≤ remain（未被剪枝的）。',
    pitfalls: [
      '可重复选同一硬币时若传 i+1 会漏掉 [2,2,3]；若传 0 又会生成换序重复，正确传法是从 start 起且递归传 i。',
      '忘记在递归参数里扣减 remain，或 remain 已到 0 还继续往里加正数，导致答案错误或死循环。',
      '收集答案不拷贝快照（直接 push 引用），pop 撤销后答案全部变空数组。',
      '候选未升序排序就用 break 做超支剪枝：后面若还有更小面值会误剪合法解。'
    ],
    problems: [
      { title: 'LeetCode 39. 组合总和', url: 'https://leetcode.cn/problems/combination-sum/' },
      { title: 'LeetCode 40. 组合总和 II', url: 'https://leetcode.cn/problems/combination-sum-ii/' },
      { title: 'LeetCode 216. 组合总和 III', url: 'https://leetcode.cn/problems/combination-sum-iii/' }
    ],
    inputHint: '第 1 个整数为 target，其后所有整数为互不相同的正整数候选（空格/换行分隔均可，如第一行 target、第二行候选）。候选可重复使用；每行输出一个组合，无解输出 no solution。',
    code: {
      cpp: `
#include <cstdio>
#include <vector>
#include <algorithm>
#ifdef _WIN32
#include <io.h>
#include <fcntl.h>
#endif
using namespace std;
int target;
vector<int> a, path;
vector<vector<int>> ans;

@@dfs|void dfs(int start, int remain) {
@@found|    if (remain == 0) {
@@save|        ans.push_back(path);
        return;
    }
@@loop|    for (int i = start; i < (int)a.size(); i++) {
@@prune|        if (a[i] > remain) break;
@@choose|        path.push_back(a[i]);
@@recurse|        dfs(i, remain - a[i]);
@@undo|        path.pop_back();
    }
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    scanf("%d", &target);
    int x;
    while (scanf("%d", &x) == 1) a.push_back(x);
    sort(a.begin(), a.end());
    dfs(0, target);
@@out|    if (ans.empty()) { printf("no solution\\n"); return 0; }
    for (auto &s : ans) {
        for (size_t i = 0; i < s.size(); i++) printf(i ? " %d" : "%d", s[i]);
        printf("\\n");
    }
}
`,
      py: `
import sys
sys.stdout.reconfigure(newline='\\n')

data = sys.stdin.read().split()
target = int(data[0])
a = sorted(int(x) for x in data[1:])
path, ans = [], []

@@dfs|def dfs(start, remain):
@@found|    if remain == 0:
@@save|        ans.append(path[:])
        return
@@loop|    for i in range(start, len(a)):
@@prune|        if a[i] > remain: break
@@choose|        path.append(a[i])
@@recurse|        dfs(i, remain - a[i])
@@undo|        path.pop()

dfs(0, target)
@@out|if not ans:
    print('no solution')
else:
    for s in ans:
        print(' '.join(map(str, s)))
`
    },
    presets: [
      { label: '经典 target=7', stdin: '7\n2 3 6 7\n', expected: '2 2 3\n7' },
      { label: '多解 target=8', stdin: '8\n2 3 5\n', expected: '2 2 2 2\n2 3 3\n3 5' },
      { label: '无解超支剪枝', stdin: '6\n4 5\n', expected: 'no solution' }
    ],
    run(stdin) {
      const t = new Tracer()
      const data = stdin.trim().split(/\s+/).filter(Boolean)
      const target = Number(data[0] ?? 0)
      const a = data.slice(1).map(Number).sort((x, y) => x - y)
      const n = a.length
      const path: number[] = []
      const sols: string[] = []
      const bp = new Blueprint('[]', `rem=${target}`)

      const fillTree = (bpId: string, start: number, remain: number, depth: number) => {
        for (let i = start; i < n; i++) {
          const cid = childId(bpId, i)
          if (a[i] > remain) {
            bp.add(cid, bpId, String(a[i]), depth + 1, '超支候选', '超支')
            continue
          }
          bp.add(cid, bpId, String(a[i]), depth + 1, `rem=${remain - a[i]}`, `+${a[i]}`)
          if (remain - a[i] > 0) fillTree(cid, i, remain - a[i], depth + 1)
        }
      }
      fillTree('root', 0, target, 0)
      bp.layout()

      const status = new Map<string, Tone>()
      const subs = new Map<string, string>()
      const stack: string[] = []
      const frames: string[] = []
      const statesNow = (extra?: Record<string, Tone>) => {
        const s = new Map<string, Tone>(status)
        for (const id of stack) s.set(id, 'active')
        if (extra) for (const k of Object.keys(extra)) s.set(k, extra[k])
        return s
      }
      const remainNow = () => target - path.reduce((acc, v) => acc + v, 0)
      const snap = (hl = -1, extra?: Record<string, Tone>, treeNote?: string) => [
        pathView('当前组合 path', path, 'active', `remain=${remainNow()}｜候选升序 [${a.join(', ')}]${hl >= 0 ? `，正看 a[${hl}]=${a[hl]}` : ''}｜已找到 ${sols.length} 组`),
        bp.view(statesNow(extra), subs, treeNote ?? '绿=凑齐目标的解；暗结点=已回溯或超支剪枝；active=当前递归路径')
      ]

      t.push('dfs', `候选升序为 [${a.join(', ')}]，允许重复选所以递归传 i 而非 i+1；从 start=0、remain=${target} 开始。`, snap(), {
        vars: { target, n, start: 0, remain: target },
        frames: [`dfs(0,${target})`],
        phase: '初始化'
      })

      const dfsTrace = (start: number, remain: number, bpId: string) => {
        stack.push(bpId)
        frames.push(`dfs(${start},${remain})`)
        t.push('found', `检查出口 remain == 0：当前 remain=${remain}，${remain === 0 ? '恰好凑齐目标！' : `还差 ${remain}，枚举下标 ≥ ${start} 的候选`}。`, snap(), {
          vars: { start, remain, depth: path.length, isZero: remain === 0 },
          frames: [...frames]
        })
        if (remain === 0) {
          sols.push(path.join(' '))
          status.set(bpId, 'good')
          subs.set(bpId, `解 #${sols.length} ✓`)
          t.push('save', `组合 [${path.join(' ')}] 总和恰为 ${target}，保存快照并 return。`, snap(), {
            vars: { start, remain: 0, solutions: sols.length, path: numsPath(path) },
            frames: [...frames],
            phase: '找到解'
          })
          stack.pop()
          frames.pop()
          return
        }

        for (let i = start; i < n; i++) {
          const cid = childId(bpId, i)
          t.push('loop', `for 循环到 i=${i}（起始下标 ${start}），候选 a[${i}]=${a[i]}，剩余额度 remain=${remain}。`, snap(i), {
            vars: { start, i, candidate: a[i], remain },
            frames: [...frames]
          })
          if (a[i] > remain) {
            status.set(cid, 'muted')
            subs.set(cid, `剪枝 ${a[i]}>${remain}`)
            t.push('prune', `超支剪枝：a[${i}]=${a[i]} > remain=${remain}！候选已升序，右边只会更大，直接 break（树上对应超支分支变暗）。`, snap(i, { [cid]: 'bad' }), {
              vars: { i, candidate: a[i], remain, over: a[i] - remain, action: 'break' },
              frames: [...frames],
              phase: '剪枝'
            })
            break
          }
          path.push(a[i])
          t.push('choose', `做选择：把 ${a[i]} 加入 path → [${path.join(' ')}]，它之后仍允许再次使用。`, snap(i), {
            vars: { i, chosen: a[i], remain, path: numsPath(path) },
            frames: [...frames]
          })
          t.push('recurse', `递归 dfs(${i}, ${remain - a[i]})：remain 减去 ${a[i]}，start 传 ${i}（允许再用一次 ${a[i]}）。`, snap(), {
            vars: { nextStart: i, nextRemain: remain - a[i], depth: path.length },
            frames: [...frames, `dfs(${i},${remain - a[i]})`]
          })
          dfsTrace(i, remain - a[i], cid)
          path.pop()
          if (!status.get(cid)) status.set(cid, 'muted')
          t.push('undo', `撤销选择：从 path 弹出 ${a[i]}，恢复为 ${numsPath(path)}、remain 恢复 ${remain}，继续本层 i 之后的候选。`, snap(), {
            vars: { start, i, removed: a[i], remain: remainNow(), path: numsPath(path) },
            frames: [...frames],
            phase: '撤销回溯'
          })
        }
        stack.pop()
        frames.pop()
        if (bpId !== 'root' && status.get(bpId) !== 'good') status.set(bpId, 'muted')
      }
      dfsTrace(0, target, 'root')
      const stdout = sols.length ? sols.join('\n') : 'no solution'
      return t.done('out', stdout, [
        pathView('最终 path 已还原', path, 'done', sols.length ? `共找到 ${sols.length} 个组合` : '所有分支均超支或无法凑满，无解'),
        bp.view(statesNow(), subs, sols.length ? `共找到 ${sols.length} 个合法组合并逐行输出` : '没有任何分支让 remain 降到 0，输出 no solution')
      ], sols.length ? `组合总和搜索结束，共输出 ${sols.length} 个组合。` : `所有分支搜索完毕，未凑出 ${target}，输出 no solution。`)
    }
  },

  {
    ...catalogItem('n-queens'),
    idea: '皇后每行每列只能放一个，于是第 r 行只放一个皇后，搜索退化成“第 r 行把皇后放在哪一列”。用三个布尔数组分别记录列、主对角线（r-c+n-1）和副对角线（r+c）是否被占，O(1) 判冲突；冲突时把挡路的皇后在棋盘上标红，回来把三处标记一起清掉再试下一列。',
    pattern: '逐行选列：安全才放 → 三个冲突数组打标记 → 递归下一行 → 撤销三处标记 → 满 n 行计数。',
    invariant: 'path[k] 是第 k 行皇后的列号且 path.length = r；前 r 行的皇后两两不同列、不同对角线，且 cols、d1、d2 恰好记录它们占据的位置。',
    pitfalls: [
      '只检查同列漏掉对角线，或把 d1 下标直接写成 r-c（负数越界），正确偏移是 r-c+n-1 与 r+c。',
      '撤销时漏清 cols、d1、d2 中某一个布尔标记，后续行会误判冲突导致漏解（4 皇后最常见漏成 0 解）。',
      '混淆输出格式：本题代码与演示统一只输出摆法总数（整数），具体棋盘在过程视图中展示。'
    ],
    problems: [
      { title: 'LeetCode 51. N 皇后', url: 'https://leetcode.cn/problems/n-queens/' },
      { title: 'LeetCode 52. N 皇后的个数', url: 'https://leetcode.cn/problems/n-queens-ii/' }
    ],
    inputHint: '单个整数 n（1≤n≤10，追踪建议 n=4 或 n=5）。stdout 只输出一个整数：n 皇后合法摆法总数（如 n=4 输出 2，n=2 输出 0）。',
    code: {
      cpp: `
#include <cstdio>
#include <vector>
#ifdef _WIN32
#include <io.h>
#include <fcntl.h>
#endif
using namespace std;
int n;
vector<int> path;
vector<bool> cols, d1, d2;
int ans = 0;

@@dfs|void dfs(int r) {
@@found|    if (r == n) {
@@save|        ans++;
        return;
    }
@@loop|    for (int c = 0; c < n; c++) {
@@conflict|        if (cols[c] || d1[r - c + n - 1] || d2[r + c]) continue;
@@choose|        path.push_back(c);
        cols[c] = d1[r - c + n - 1] = d2[r + c] = true;
@@recurse|        dfs(r + 1);
@@undo|        path.pop_back();
        cols[c] = d1[r - c + n - 1] = d2[r + c] = false;
    }
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    scanf("%d", &n);
    cols.assign(n, false); d1.assign(2 * n, false); d2.assign(2 * n, false);
    dfs(0);
@@out|    printf("%d\\n", ans);
}
`,
      py: `
import sys
sys.stdout.reconfigure(newline='\\n')

n = int(sys.stdin.read().split()[0])
path = []
cols = [False] * n
d1 = [False] * (2 * n)
d2 = [False] * (2 * n)
ans = 0

@@dfs|def dfs(r):
    global ans
@@found|    if r == n:
@@save|        ans += 1
        return
@@loop|    for c in range(n):
@@conflict|        if cols[c] or d1[r - c + n - 1] or d2[r + c]: continue
@@choose|        path.append(c)
        cols[c] = d1[r - c + n - 1] = d2[r + c] = True
@@recurse|        dfs(r + 1)
@@undo|        path.pop()
        cols[c] = d1[r - c + n - 1] = d2[r + c] = False

dfs(0)
@@out|print(ans)
`
    },
    presets: [
      { label: '4 皇后共 2 解', stdin: '4\n', expected: '2' },
      { label: '5 皇后共 10 解', stdin: '5\n', expected: '10' },
      { label: '2 皇后无解 0', stdin: '2\n', expected: '0' }
    ],
    run(stdin) {
      const t = new Tracer()
      const n = Math.max(0, ints(stdin)[0] ?? 4)
      const path: number[] = []
      const colsU: boolean[] = new Array(n).fill(false)
      const d1U: boolean[] = new Array(2 * n).fill(false)
      const d2U: boolean[] = new Array(2 * n).fill(false)
      const solutions: number[][] = []
      const bp = new Blueprint('起点', `n=${n}`)
      const isSafe = (r: number, c: number, cur: number[]) => cur.every((qc, rr) => qc !== c && Math.abs(qc - c) !== Math.abs(rr - r))

      const fillTree = (bpId: string, r: number, cur: number[]) => {
        if (r >= n) return
        for (let c = 0; c < n; c++) {
          if (!isSafe(r, c, cur)) continue
          const cid = childId(bpId, c)
          bp.add(cid, bpId, `c${c}`, r + 1, `第${r + 1}行`, `${c}`)
          fillTree(cid, r + 1, [...cur, c])
        }
      }
      fillTree('root', 0, [])
      bp.layout()

      const status = new Map<string, Tone>()
      const subs = new Map<string, string>()
      const stack: string[] = []
      const frames: string[] = []
      const statesNow = () => {
        const s = new Map<string, Tone>(status)
        for (const id of stack) s.set(id, 'active')
        return s
      }
      const boardGrid = (badQueenCoords: [number, number][] = [], cand?: [number, number], done = false) => {
        const cells = Array.from({ length: n }, () => Array.from({ length: n }, () => cell('·', 'normal')))
        path.forEach((c, r) => {
          if (r < n) cells[r][c] = cell('♛', done ? 'good' : 'active')
        })
        for (const [br, bc] of badQueenCoords) {
          if (br >= 0 && br < n && bc >= 0 && bc < n) cells[br][bc] = cell('♛', 'bad', undefined, '挡路')
        }
        if (cand && cand[0] >= 0 && cand[0] < n && cand[1] >= 0 && cand[1] < n) cells[cand[0]][cand[1]] = cell('×', 'bad')
        return grid(done ? '完成棋盘示例（♛ 为皇后）' : `N 皇后棋盘（已放 ${path.length}/${n} 行）`, cells, {
          ...(cand && cand[0] < n && cand[1] < n ? { pointers: [{ r: cand[0], c: cand[1], label: '试', tone: 'red' as const }] } : {}),
          caption: done ? `已找到 ${solutions.length} 种摆法（视图展示最后一种）` : `当前各行列号 path=[${path.join(', ')}]；红♛=与候选 (行${cand ? cand[0] : '-'},列${cand ? cand[1] : '-'}) 冲突的皇后`
        })
      }

      t.push('dfs', `从第 0 行开始逐行放皇后：列、主对角线 r-c+n-1、副对角线 r+c 任一被占即冲突；stdout 最终只打印总数。`, [
        boardGrid(),
        bp.view(statesNow(), subs)
      ], { vars: { n, row: 0, found: 0 }, frames: ['dfs(0)'], phase: '初始化' })

      const dfsTrace = (r: number, bpId: string) => {
        stack.push(bpId)
        frames.push(`dfs(${r})`)
        t.push('found', `检查是否放满：r=${r} ${r === n ? '=' : '<'} ${n}${r === n ? '，n 个皇后全部就位！' : '，开始为本行挑列'}。`, [
          boardGrid(),
          bp.view(statesNow(), subs)
        ], { vars: { r, n, placed: path.length, full: r === n }, frames: [...frames] })
        if (r === n) {
          solutions.push([...path])
          const k = solutions.length
          subs.set(bpId, `解 #${k} ✓`)
          status.set(bpId, 'good')
          t.push('save', `第 ${n} 个皇后也放好了，第 ${k} 种摆法成立（列序列 [${path.join(', ')}]），ans 加 1 并返回上一层。`, [
            boardGrid([], undefined, true),
            bp.view(statesNow(), subs, `新收集第 ${k} 个解，树中对应结点标绿`)
          ], { vars: { r, count: solutions.length, cols: path.join(',') }, frames: [...frames], phase: '找到解' })
          stack.pop()
          frames.pop()
          return
        }

        for (let c = 0; c < n; c++) {
          const k1 = r - c + n - 1, k2 = r + c
          if (colsU[c] || d1U[k1] || d2U[k2]) {
            const reasons: string[] = []
            const badQueens: [number, number][] = []
            if (colsU[c]) reasons.push(`第 ${c} 列已占`)
            if (d1U[k1]) reasons.push(`主对角线(r-c=${r - c})已占`)
            if (d2U[k2]) reasons.push(`副对角线(r+c=${r + c})已占`)
            path.forEach((qc, rr) => {
              if (qc === c || rr - qc === r - c || rr + qc === r + c) badQueens.push([rr, qc])
            })
            t.push('conflict', `冲突跳过：第 ${r} 行试第 ${c} 列不行（${reasons.join('、')}），执行 continue 不递归、不改状态。`, [
              boardGrid(badQueens, [r, c]),
              bp.view(statesNow(), subs, `红色 ♛ 为攻击 (${r},${c}) 的已有皇后，× 为被剪掉的候选位置`)
            ], {
              vars: { r, c, colHit: colsU[c], d1Hit: d1U[k1], d2Hit: d2U[k2] },
              frames: [...frames],
              phase: '冲突剪枝'
            })
            continue
          }
          path.push(c)
          colsU[c] = d1U[k1] = d2U[k2] = true
          t.push('choose', `做选择：(${r},${c}) 无冲突，放皇后！path.push(${c})，并同时把 cols[${c}]、d1[${k1}]、d2[${k2}] 设为 true。`, [
            boardGrid(),
            bp.view(statesNow(), subs)
          ], { vars: { r, c, depth: path.length, d1Idx: k1, d2Idx: k2 }, frames: [...frames] })
          t.push('recurse', `递归进入下一行 dfs(${r + 1})：前 ${r + 1} 行的皇后与占用标记保持不动。`, [
            boardGrid(),
            bp.view(statesNow(), subs)
          ], { vars: { nextRow: r + 1, depth: path.length }, frames: [...frames, `dfs(${r + 1})`] })
          dfsTrace(r + 1, childId(bpId, c))
          path.pop()
          colsU[c] = d1U[k1] = d2U[k2] = false
          if (status.get(childId(bpId, c)) !== 'good') status.set(childId(bpId, c), 'muted')
          t.push('undo', `撤销皇后：把第 ${r} 行的皇后从第 ${c} 列撤走，pop 列号，并把 cols[${c}]、d1[${k1}]、d2[${k2}] 三个标记一起清回 false。`, [
            boardGrid(),
            bp.view(statesNow(), subs, `撤回 (${r},${c}) 后 path=[${path.join(', ')}]，回到第 ${r} 行试下一列`)
          ], { vars: { r, removedCol: c, depth: path.length, count: solutions.length }, frames: [...frames], phase: '撤销回溯' })
        }
        stack.pop()
        frames.pop()
        if (bpId !== 'root' && status.get(bpId) !== 'good') status.set(bpId, 'muted')
      }

      dfsTrace(0, 'root')
      return t.done('out', String(solutions.length), [
        boardGrid([], undefined, solutions.length > 0),
        bp.view(statesNow(), subs, `搜索树遍历完成：共 ${solutions.length} 个合法摆法，stdout 输出整数 ${solutions.length}`)
      ], `N 皇后搜索结束，共找到 ${solutions.length} 种合法摆法，输出整数 ${solutions.length}。`)
    }
  },

  {
    ...catalogItem('sudoku'),
    idea: '数独就是“填空格”的回溯：每次扫第一个还是 0 的格子，按 1、2、3、4 升序试候选。填入前先用行、列、2×2 宫三重规则检查；如果后面某个空格所有数字都试过仍走不通，就退回上一格把试过的数抹回 0，换下一个数字再试。',
    pattern: '找首个空格 → 升序试 1~4（行/列/宫冲突则跳过）→ 填数递归 → 失败清回 0 → 无空格即成功。',
    invariant: '任意时刻盘面所有非零格（含已知数与试填数）都满足所在行、列、2×2 宫互不重复；givens 中的原始已知格在搜索过程中从不被修改。',
    pitfalls: [
      '把撤销写成“填下一个候选时覆盖”，而在整层失败返回时不把格子清回 0，残留数字会让上层判断失效。',
      '行、列、2×2 宫只查其中一两种；2×2 宫起点必须按 br = r/2*2、bc = c/2*2 对齐。',
      '无解分支返回 true 或忘记 return false，或把已知格也当成空格重填破坏题面。'
    ],
    problems: [
      { title: 'LeetCode 37. 解数独', url: 'https://leetcode.cn/problems/sudoku-solver/' },
      { title: 'LeetCode 36. 有效的数独', url: 'https://leetcode.cn/problems/valid-sudoku/' }
    ],
    inputHint: '4 行，每行 4 个空格分隔的整数（1~4 为已知数字，0 为空格，已知数字彼此无冲突）。有解输出 4 行解答（每行 4 个数空格分隔），无解输出 no solution。演示采用 4×4 + 2×2 宫。',
    code: {
      cpp: `
#include <cstdio>
#include <vector>
#ifdef _WIN32
#include <io.h>
#include <fcntl.h>
#endif
using namespace std;
vector<vector<int>> g(4, vector<int>(4));

bool ok(int r, int c, int v) {
    for (int i = 0; i < 4; i++) if (g[r][i] == v || g[i][c] == v) return false;
    int br = r / 2 * 2, bc = c / 2 * 2;
    for (int i = 0; i < 2; i++)
        for (int j = 0; j < 2; j++)
            if (g[br + i][bc + j] == v) return false;
    return true;
}

@@solve|bool solve() {
@@find|    int r = -1, c = -1;
    for (int i = 0; i < 4 && r < 0; i++)
        for (int j = 0; j < 4; j++) if (g[i][j] == 0) { r = i; c = j; break; }
@@found|    if (r == -1) return true;
    for (int v = 1; v <= 4; v++) {
@@cand|        if (!ok(r, c, v)) continue;
@@choose|        g[r][c] = v;
@@recurse|        if (solve()) return true;
@@undo|        g[r][c] = 0;
    }
@@fail|    return false;
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) scanf("%d", &g[i][j]);
    bool solved = solve();
@@out|    if (!solved) { printf("no solution\\n"); return 0; }
    for (int i = 0; i < 4; i++)
        for (int j = 0; j < 4; j++) printf(j == 3 ? "%d\\n" : "%d ", g[i][j]);
}
`,
      py: `
import sys
sys.stdout.reconfigure(newline='\\n')

data = sys.stdin.read().split()
g = [[int(data[r * 4 + c]) for c in range(4)] for r in range(4)]

def ok(r, c, v):
    for i in range(4):
        if g[r][i] == v or g[i][c] == v: return False
    br, bc = (r // 2) * 2, (c // 2) * 2
    for i in range(2):
        for j in range(2):
            if g[br + i][bc + j] == v: return False
    return True

@@solve|def solve():
@@find|    r = c = -1
    for i in range(4):
        for j in range(4):
            if g[i][j] == 0 and r == -1:
                r, c = i, j
@@found|    if r == -1: return True
    for v in range(1, 5):
@@cand|        if not ok(r, c, v): continue
@@choose|        g[r][c] = v
@@recurse|        if solve(): return True
@@undo|        g[r][c] = 0
@@fail|    return False

solved = solve()
@@out|if not solved: print('no solution')
else:
    for row in g: print(' '.join(map(str, row)))
`
    },
    presets: [
      {
        label: '4x4 需回溯填空',
        stdin: '3 2 0 1\n4 1 0 0\n2 0 1 4\n0 4 0 3\n',
        expected: '3 2 4 1\n4 1 3 2\n2 3 1 4\n1 4 2 3'
      },
      {
        label: '4x4 另一组多解空间',
        stdin: '3 4 0 0\n2 0 3 0\n4 0 0 2\n1 2 4 3\n',
        expected: '3 4 2 1\n2 1 3 4\n4 3 1 2\n1 2 4 3'
      },
      {
        label: '4x4 死局回溯无解',
        stdin: '1 3 0 0\n0 2 1 3\n0 4 3 2\n3 1 0 0\n',
        expected: 'no solution'
      }
    ],
    run(stdin) {
      const t = new Tracer()
      const flat = ints(stdin).slice(0, 16)
      const orig: number[][] = [0, 1, 2, 3].map((r) => flat.slice(r * 4, r * 4 + 4))
      const g = orig.map((r) => [...r])
      const givens = orig.map((row) => row.map((v) => v !== 0))
      const bp = new Blueprint('数独', '4×4')
      const subs = new Map<string, string>()

      const okAt = (board: number[][], r: number, c: number, v: number) => {
        for (let i = 0; i < 4; i++) if (board[r][i] === v || board[i][c] === v) return false
        const br = Math.floor(r / 2) * 2, bc = Math.floor(c / 2) * 2
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (board[br + i][bc + j] === v) return false
        return true
      }

      const dryFill = (gridCopy: number[][], bpId: string, depth: number): boolean => {
        let r = -1, c = -1
        for (let i = 0; i < 4 && r < 0; i++) for (let j = 0; j < 4; j++) if (gridCopy[i][j] === 0) { r = i; c = j; break }
        if (r === -1) return true
        for (let v = 1; v <= 4; v++) {
          if (!okAt(gridCopy, r, c, v)) continue
          const cid = childId(bpId, `${r},${c},${v}`)
          bp.add(cid, bpId, `(${r},${c})`, depth + 1, `试${v}`, `${v}`)
          gridCopy[r][c] = v
          if (dryFill(gridCopy, cid, depth + 1)) return true
          gridCopy[r][c] = 0
        }
        return false
      }
      dryFill(g.map((r) => [...r]), 'root', 0)
      bp.layout()

      const status = new Map<string, Tone>()
      const stack: string[] = []
      const frames: string[] = []
      const statesNow = (extra?: Record<string, Tone>) => {
        const s = new Map<string, Tone>(status)
        s.set('root', stack.length ? 'active' : (s.get('root') ?? 'done'))
        for (const id of stack) s.set(id, 'active')
        if (extra) for (const k of Object.keys(extra)) s.set(k, extra[k])
        return s
      }
      const sudokuGrid = (target?: [number, number, number], peers: [number, number][] = [], done = false, note = '') => {
        const cells = g.map((row, r) => row.map((v, c) => {
          if (target && target[0] === r && target[1] === c) return cell(v || target[2], 'bad')
          if (peers.some(([pr, pc]) => pr === r && pc === c)) return cell(v, 'bad', undefined, '冲突')
          if (givens[r][c]) return cell(v, 'done')
          if (v !== 0) return cell(v, done ? 'good' : 'active')
          return cell('·', 'normal')
        }))
        return grid(done ? '完成数独解答' : '4×4 数独盘面（0/· 为空格）', cells, {
          ...(target ? { pointers: [{ r: target[0], c: target[1], label: String(target[2]), tone: 'red' as const }] } : {}),
          caption: note || '深灰数字=已知给定；亮蓝数字=试填；红格=与候选数字冲突的行/列/宫位置'
        })
      }

      t.push('solve', `读入 4×4 盘面（0 为空格），按行优先顺序每次找最靠左上角的空格，候选数字升序 1→2→3→4。`, [
        sudokuGrid(undefined, [], false, '初始给定数字就位，准备进入 solve()'),
        bp.view(statesNow(), subs)
      ], { vars: { blanks: orig.flat().filter((v) => v === 0).length }, frames: ['solve()'], phase: '初始化' })

      const findBlank = (): [number, number] => {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (g[i][j] === 0) return [i, j]
        return [-1, -1]
      }

      const conflictPeers = (r: number, c: number, v: number) => {
        const peers: [number, number][] = []
        let rowHit = false, colHit = false, boxHit = false
        for (let i = 0; i < 4; i++) {
          if (i !== c && g[r][i] === v) { peers.push([r, i]); rowHit = true }
          if (i !== r && g[i][c] === v) { peers.push([i, c]); colHit = true }
        }
        const br = Math.floor(r / 2) * 2, bc = Math.floor(c / 2) * 2
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
          const rr = br + i, cc = bc + j
          if ((rr !== r || cc !== c) && g[rr][cc] === v) { peers.push([rr, cc]); boxHit = true }
        }
        const reasons: string[] = []
        if (rowHit) reasons.push(`第 ${r} 行已有 ${v}`)
        if (colHit) reasons.push(`第 ${c} 列已有 ${v}`)
        if (boxHit) reasons.push(`所在 2×2 宫已有 ${v}`)
        return { peers, reasons }
      }

      const solveTrace = (bpId: string): boolean => {
        stack.push(bpId)
        frames.push(`solve(${stack.length}层)`)
        const [r, c] = findBlank()
        t.push('find', r === -1 ? '扫描全盘找 0：没有找到任何空格。' : `扫描全盘找第一个 0：定位到空格 (${r},${c})，它所在的行、列、宫都要避开已有数字。`, [
          sudokuGrid(r >= 0 ? undefined : undefined, [], false, r >= 0 ? `首个空格坐标 (${r},${c})` : '已无空格'),
          bp.view(statesNow(), subs)
        ], { vars: { r, c, foundBlank: r !== -1, depth: stack.length }, frames: [...frames] })

        t.push('found', r === -1 ? '出口判断 r == -1 成立：所有空格均已合法填满，直接 return true！' : `出口判断 r == -1 不成立（当前空格在 (${r},${c})），进入 1~4 候选循环。`, [
          sudokuGrid(undefined, [], r === -1),
          bp.view(statesNow(), subs)
        ], { vars: { r, c, terminal: r === -1 }, frames: [...frames], phase: r === -1 ? '找到解' : '递归判断' })

        if (r === -1) {
          status.set(bpId, 'good')
          subs.set(bpId, '完成解 ✓')
          stack.pop()
          frames.pop()
          return true
        }

        for (let v = 1; v <= 4; v++) {
          const { peers, reasons } = conflictPeers(r, c, v)
          if (reasons.length) {
            t.push('cand', `试数字 ${v} 冲突：${reasons.join('，')}（红格标出冲突来源），continue 跳过 。`, [
              sudokuGrid([r, c, v], peers, false, `空格 (${r},${c}) 拒绝候选 ${v}：${reasons.join('，')}`),
              bp.view(statesNow(), subs)
            ], { vars: { r, c, v, rowHit: reasons.some((s) => s.includes('行')), boxHit: reasons.some((s) => s.includes('宫')) }, frames: [...frames], phase: '约束剪枝' })
            continue
          }
          const cid = childId(bpId, `${r},${c},${v}`)
          g[r][c] = v
          t.push('choose', `做选择：数字 ${v} 在行、列、2×2 宫均无冲突，写入 g[${r}][${c}] = ${v}（高亮格变为 active）。`, [
            sudokuGrid(undefined, [], false, `已在 (${r},${c}) 填入候选 ${v}，准备递归找下一个空格`),
            bp.view(statesNow(), subs)
          ], { vars: { r, c, v, depth: stack.length }, frames: [...frames] })
          t.push('recurse', `递归调用 solve() 去填后面的空格；若它最终返回 true 则直接成功，若 false 才执行下一行撤销。`, [
            sudokuGrid(),
            bp.view(new Map([...statesNow(), [cid, 'active']]), subs)
          ], { vars: { r, c, trial: v }, frames: [...frames, 'solve()'] })

          if (solveTrace(cid)) {
            t.push('recurse', `子递归返回 true！本层也直接 return true 向上传递成功——注意这里跳过了下面的 g[r][c]=0 撤销行，所以解会留在盘面上。`, [
              sudokuGrid(undefined, [], false, `(${r},${c}) 保持填入 ${v}，答案随 true 一路返回 main`),
              bp.view(statesNow(), subs)
            ], { vars: { r, c, v, propagated: true }, frames: [...frames], phase: '成功回传' })
            status.set(bpId, 'good')
            stack.pop()
            frames.pop()
            return true
          }

          g[r][c] = 0
          t.push('undo', `撤销试填：后面的空格已证明无解（子层返回 false），把 g[${r}][${c}] 从 ${v} 清回 0，继续尝试下一个数字。`, [
            sudokuGrid(undefined, [], false, `(${r},${c}) 已恢复为空格 0（·），准备试 v=${v + 1 > 4 ? '无（已试完）' : v + 1}`),
            bp.view(statesNow(), subs)
          ], { vars: { r, c, removed: v, nextV: v + 1, restored: g[r][c] }, frames: [...frames], phase: '撤销回溯' })
        }
        t.push('fail', `1~4 四个数字对空格 (${r},${c}) 全部失败，执行 return false（本层 trial 已全部清回 0），把矛盾交还给上层去换数字。`, [
          sudokuGrid(undefined, [], false, `空格 (${r},${c}) 无解，本层返回 false`),
          bp.view(statesNow(), subs)
        ], { vars: { r, c, result: false }, frames: [...frames], phase: '回溯返回' })
        stack.pop()
        frames.pop()
        if (bpId !== 'root') status.set(bpId, 'muted')
        return false
      }

      const solved = solveTrace('root')
      const stdout = solved ? g.map((row) => row.join(' ')).join('\n') : 'no solution'
      return t.done('out', stdout, [
        sudokuGrid(undefined, [], solved, solved ? '4 行空格分隔的完整解答已输出' : '全盘无可行解，所有试填均已撤销回初始给定'),
        bp.view(statesNow(), subs, solved ? '绿色分支为最终成功路径，灰色结点为试错过并回溯的分支' : '搜索树全部分支均为死路（灰/暗色），返回 no solution')
      ], solved ? '数独求解成功，stdout 输出 4 行解答。' : '数独所有搜索分支均失败，stdout 输出 no solution。')
    }
  },

  {
    ...catalogItem('generate-parentheses'),
    idea: '括号串像一棵树，每个结点长左、右两条岔路，但不是想加就能加：左括号最多用 n 个，右括号任何时候都不能比左括号多（否则会出现 "())" 这种永远救不回来的前缀）。把两条合法规则当作分叉前的剪枝条件，剪完再“选括号 → 递归 → 弹掉括号”，长出来的叶子天然全部合法。',
    pattern: 'open<n 才放 ( → 递归 (open+1, close) → 弹掉；close<open 才放 ) → 递归 (open, close+1) → 弹掉。',
    invariant: '当前字符串 s 中，左括号数 open ≤ n、右括号数 close ≤ open（任意前缀都满足左括号数 ≥ 右括号数），因此 s 永远是某个合法括号串的前缀。',
    pitfalls: [
      '只限制左右括号总数 ≤ n 而不检查 close < open，会生成 ")()(" 等非法串。',
      '递归后忘记 s.pop_back() 撤销刚加的括号，字符串越积越长导致重复或超长。',
      '把字符串按引用存进答案（如某些语言共享可变 buffer）而没有拷贝，撤销后答案串被改坏（Python 字符串不可变天然安全）。'
    ],
    problems: [
      { title: 'LeetCode 22. 括号生成', url: 'https://leetcode.cn/problems/generate-parentheses/' },
      { title: 'LeetCode 20. 有效的括号', url: 'https://leetcode.cn/problems/valid-parentheses/' }
    ],
    inputHint: '单个整数 n（0≤n≤8），表示括号对数；每行输出一个合法括号串，n=0 时无字符串可输出（本代码输出空行）。建议追踪 n≤4。',
    code: {
      cpp: `
#include <cstdio>
#include <string>
#include <vector>
#ifdef _WIN32
#include <io.h>
#include <fcntl.h>
#endif
using namespace std;
int n;
string s;
vector<string> ans;

@@dfs|void dfs(int open, int close) {
@@found|    if (open == n && close == n) {
@@save|        ans.push_back(s);
        return;
    }
@@tryL|    if (open < n) {
@@chooseL|        s += '(';
@@recL|        dfs(open + 1, close);
@@undoL|        s.pop_back();
    }
@@tryR|    if (close < open) {
@@chooseR|        s += ')';
@@recR|        dfs(open, close + 1);
@@undoR|        s.pop_back();
    }
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    scanf("%d", &n);
    dfs(0, 0);
@@out|    for (auto &str : ans) printf("%s\\n", str.c_str());
}
`,
      py: `
import sys
sys.stdout.reconfigure(newline='\\n')

n = int(sys.stdin.read().split()[0])
s = []
ans = []

@@dfs|def dfs(open_n, close_n):
@@found|    if open_n == n and close_n == n:
@@save|        ans.append(''.join(s))
        return
@@tryL|    if open_n < n:
@@chooseL|        s.append('(')
@@recL|        dfs(open_n + 1, close_n)
@@undoL|        s.pop()
@@tryR|    if close_n < open_n:
@@chooseR|        s.append(')')
@@recR|        dfs(open_n, close_n + 1)
@@undoR|        s.pop()

dfs(0, 0)
@@out|for item in ans:
    print(item)
`
    },
    presets: [
      { label: 'n=3 五种合法括号', stdin: '3\n', expected: '((()))\n(()())\n(())()\n()(())\n()()()' },
      { label: 'n=2 小规模', stdin: '2\n', expected: '(())\n()()' },
      { label: 'n=1 最小规模', stdin: '1\n', expected: '()' }
    ],
    run(stdin) {
      const t = new Tracer()
      const n = Math.max(0, ints(stdin)[0] ?? 3)
      const chars: string[] = []
      const out: string[] = []
      const bp = new Blueprint('空串', `n=${n}`)
      const bpIdOf = (s: string) => (s === '' ? 'root' : s)

      const fillTree = (open: number, close: number, s: string, depth: number) => {
        if (open === n && close === n) return
        const bpId = bpIdOf(s)
        const lid = s + '(', rid = s + ')'
        bp.add(lid, bpId, '(', depth + 1, open < n ? '可放' : '左超额', '(')
        if (open < n) fillTree(open + 1, close, lid, depth + 1)
        bp.add(rid, bpId, ')', depth + 1, close < open ? '可放' : '右超左', ')')
        if (close < open) fillTree(open, close + 1, rid, depth + 1)
      }
      fillTree(0, 0, '', 0)
      bp.layout()

      const status = new Map<string, Tone>()
      const subs = new Map<string, string>()
      const stack: string[] = []
      const frames: string[] = []
      const statesNow = (extra?: Record<string, Tone>) => {
        const s = new Map<string, Tone>(status)
        s.set('root', stack.includes('root') ? 'active' : 'done')
        for (const id of stack) s.set(id, 'active')
        if (extra) for (const k of Object.keys(extra)) s.set(k, extra[k])
        return s
      }
      const sNow = () => chars.join('')
      const snap = (extra?: Record<string, Tone>, treeNote?: string) => [
        pathView('当前括号串 s', chars, 'active', `字符串 "${sNow() || '(空)'}"｜已用左 ${chars.filter((c) => c === '(').length}/${n}，右 ${chars.filter((c) => c === ')').length}/${n}｜已收集 ${out.length} 个`),
        bp.view(statesNow(extra), subs, treeNote ?? '绿=完整合法括号串；暗=已回溯或被剪枝的分支；active=当前递归栈')
      ]

      t.push('dfs', `左、右括号各有 n 个额度。初始 open=0、close=0；注意此时右括号 close<open 不成立，根结点第一步只能放左括号。`, snap(), {
        vars: { n, open: 0, close: 0, solutions: 0 },
        frames: [`dfs(0,0)`],
        phase: '初始化'
      })

      const gen = (open: number, close: number, s: string) => {
        const bpId = bpIdOf(s)
        stack.push(bpId)
        frames.push(`dfs(${open},${close})`)
        const full = open === n && close === n
        t.push('found', `检查完成条件 open==n && close==n：当前 (${open},${close})，${full ? '左右额度都用完，串已合法完整！' : '尚未配平完成，继续尝试扩展'}。`, snap(), {
          vars: { open, close, len: s.length, full },
          frames: [...frames]
        })
        if (full) {
          out.push(s)
          status.set(bpId, 'good')
          subs.set(bpId, `解 #${out.length}`)
          t.push('save', `把合法串 "${s}" 的快照加入答案（第 ${out.length} 个），随后 return。`, snap(), {
            vars: { open, close, solutions: out.length, str: s },
            frames: [...frames],
            phase: '找到解'
          })
          stack.pop()
          frames.pop()
          return
        }

        t.push('tryL', `检查左括号条件 open < n：${open} < ${n} ${open < n ? '成立，允许放左括号。' : '不成立！左括号额度已用尽，左侧分叉整支剪掉。'}`, snap(open < n ? undefined : { [s + '(']: 'bad' }), {
          vars: { open, close, openQuotaLeft: n - open, canLeft: open < n },
          frames: [...frames]
        })
        if (open < n) {
          chars.push('(')
          const ls = s + '('
          const lid = ls
          t.push('chooseL', `做选择：s 末尾追加 '(' → "${sNow()}"，open 将变为 ${open + 1}。`, snap(), {
            vars: { open: open + 1, close, chosen: '(', str: sNow() },
            frames: [...frames]
          })
          t.push('recL', `递归 dfs(${open + 1}, ${close})：带着新增的 '(' 深入下一层。`, snap(), {
            vars: { nextOpen: open + 1, close, str: sNow() },
            frames: [...frames, `dfs(${open + 1},${close})`]
          })
          gen(open + 1, close, ls)
          chars.pop()
          if (status.get(lid) !== 'good') status.set(lid, 'muted')
          t.push('undoL', `撤销左选择：s.pop_back() 弹掉刚加的 '('，s 恢复为 "${sNow() || '(空)'}"，open 回到 ${open}，接着看右括号分支。`, snap(), {
            vars: { open, close, removed: '(', str: sNow() },
            frames: [...frames],
            phase: '撤销回溯'
          })
        } else {
          const lid = s + '('
          status.set(lid, 'muted')
          subs.set(lid, '剪枝: 左超额')
        }

        t.push('tryR', `检查右括号条件 close < open：${close} < ${open} ${close < open ? '成立！放右括号后仍能保持任意前缀左 ≥ 右。' : `不成立！右括号已和左括号一样多（${close}==${open}），再放 ')' 会出现非法前缀。`}`, snap(close < open ? undefined : { [s + ')']: 'bad' }), {
          vars: { open, close, canRight: close < open, pairDiff: open - close },
          frames: [...frames]
        })
        if (close < open) {
          chars.push(')')
          const rs = s + ')'
          t.push('chooseR', `做选择：s 末尾追加 ')' → "${sNow()}"，close 将变为 ${close + 1}。`, snap(), {
            vars: { open, close: close + 1, chosen: ')', str: sNow() },
            frames: [...frames]
          })
          t.push('recR', `递归 dfs(${open}, ${close + 1})：带着新增的 ')' 深入下一层。`, snap(), {
            vars: { open, nextClose: close + 1, str: sNow() },
            frames: [...frames, `dfs(${open},${close + 1})`]
          })
          gen(open, close + 1, rs)
          chars.pop()
          if (status.get(rs) !== 'good') status.set(rs, 'muted')
          t.push('undoR', `撤销右选择：s.pop_back() 弹掉刚加的 ')'，s 恢复为 "${sNow() || '(空)'}"，本层两种选择都已试完，准备返回。`, snap(), {
            vars: { open, close, removed: ')', str: sNow() },
            frames: [...frames],
            phase: '撤销回溯'
          })
        } else {
          const rid = s + ')'
          status.set(rid, 'muted')
          subs.set(rid, '剪枝: 右超左')
        }

        stack.pop()
        frames.pop()
        if (bpId !== 'root' && status.get(bpId) !== 'good') status.set(bpId, 'muted')
      }

      gen(0, 0, '')
      const stdout = out.join('\n')
      return t.done('out', stdout, [
        pathView('最终 s 已恢复为空串', chars, 'done', `共生成 ${out.length} 个合法括号串（第 n=${n} 个卡特兰数规模）`),
        bp.view(statesNow(), subs, `绿色结点为 ${out.length} 个解；暗色叶子为被剪枝或已探索完毕的分支`)
      ], `括号生成完成，字符串恢复为空，共输出 ${out.length} 个合法括号串。`)
    }
  },

  {
    ...catalogItem('word-search'),
    idea: '把网格想成一张迷宫地图：先找和单词首字母相同的格子作为起点，再向上下左右四个邻居走出下一步，且同一个格子在一趟路径里不能踩两次。最巧妙的做法是“原地改标记”——走进格子就把它临时涂成 # 表示占用，如果四条岔路都走死了，退回时再把 # 恢复成原来的字母，棋盘立刻干干净净。',
    pattern: '字母匹配且非 # → 原地改 # → 匹配末位即成 → 按固定四方向递归 → 全失败恢复字母 → 退。',
    invariant: '进入 dfs(r,c,k) 前 path 经过的 k 个格子已被临时改为 # 且依次对应 word[0..k-1]；它们两两不重合，且路径上任意相邻两格四向连通。',
    pitfalls: [
      '在原地标记后不恢复（或把 visited 标记写进全局不再还原），会把格子永久封死，导致其他起点/分支漏解。',
      '匹配到最后一个字母返回 true 时沿途直接 return 不再恢复 #：单次查找找完即停没问题，但若要在原棋盘复用结果需注意棋盘已被改。',
      '忘记占用判断（对「#」格不拦截）导致同一格重复使用，如用一个 E 拼出 EEE。',
      '方向遍历顺序在不同实现里不一致会导致路径过程不同，代码固定按 右、下、左、上 顺序尝试。'
    ],
    problems: [
      { title: 'LeetCode 79. 单词搜索', url: 'https://leetcode.cn/problems/word-search/' },
      { title: 'LeetCode 212. 单词搜索 II', url: 'https://leetcode.cn/problems/word-search-ii/' }
    ],
    inputHint: '第 1 行 m n（行列数）；接下来 m 行各为 n 个连续英文字母（无空格）；最后 1 行为非空待搜索单词（长度建议 ≤4）。找到输出 1，否则输出 0。',
    code: {
      cpp: `
#include <cstdio>
#include <string>
#include <vector>
#ifdef _WIN32
#include <io.h>
#include <fcntl.h>
#endif
using namespace std;
int m, n;
vector<string> b;
string w;
const int dr[4] = {0, 1, 0, -1}, dc[4] = {1, 0, -1, 0};

@@dfs|bool dfs(int r, int c, int k) {
@@match|    if (r < 0 || r >= m || c < 0 || c >= n || b[r][c] != w[k]) return false;
@@mark|    char ch = b[r][c]; b[r][c] = '#';
@@last|    if (k + 1 == (int)w.size()) return true;
    for (int d = 0; d < 4; d++) {
@@next|        int nr = r + dr[d], nc = c + dc[d];
@@recurse|        if (dfs(nr, nc, k + 1)) return true;
    }
@@undo|    b[r][c] = ch;
@@fail|    return false;
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    scanf("%d %d", &m, &n);
    char buf[128];
    for (int i = 0; i < m; i++) { scanf("%s", buf); b.push_back(buf); }
    scanf("%s", buf); w = buf;
    bool ok = false;
    for (int r = 0; r < m && !ok; r++)
        for (int c = 0; c < n && !ok; c++) ok = dfs(r, c, 0);
@@out|    printf("%d\\n", ok ? 1 : 0);
}
`,
      py: `
import sys
sys.stdout.reconfigure(newline='\\n')

lines = [s.strip() for s in sys.stdin.read().splitlines() if s.strip()]
m, n = map(int, lines[0].split())
b = [list(lines[i + 1]) for i in range(m)]
w = lines[m + 1]
dr, dc = [0, 1, 0, -1], [1, 0, -1, 0]

@@dfs|def dfs(r, c, k):
@@match|    if r < 0 or r >= m or c < 0 or c >= n or b[r][c] != w[k]: return False
@@mark|    ch = b[r][c]; b[r][c] = '#'
@@last|    if k + 1 == len(w): return True
    for d in range(4):
@@next|        nr, nc = r + dr[d], c + dc[d]
@@recurse|        if dfs(nr, nc, k + 1): return True
@@undo|    b[r][c] = ch
@@fail|    return False

ok = False
for r in range(m):
    for c in range(n):
        if not ok: ok = dfs(r, c, 0)
@@out|print(1 if ok else 0)
`
    },
    presets: [
      { label: '含死路恢复后命中 CCBA', stdin: '3 4\nABCE\nSFCS\nADEE\nCCBA\n', expected: '1' },
      { label: '找不到需全面回溯', stdin: '3 4\nABCE\nSFCS\nADEE\nABED\n', expected: '0' },
      { label: '2x3 小棋盘快速命中', stdin: '2 3\nABC\nDEF\nBEF\n', expected: '1' }
    ],
    run(stdin) {
      const t = new Tracer()
      const lines = nonEmptyLines(stdin)
      const [m, n] = lines[0].split(/\s+/).map(Number)
      const orig = Array.from({ length: m }, (_, i) => lines[i + 1].split(''))
      const b = orig.map((row) => [...row])
      const w = (lines[m + 1] ?? '').trim()
      const dr = [0, 1, 0, -1], dc = [1, 0, -1, 0]
      const dirNames = ['右', '下', '左', '上']
      const bp = new Blueprint('起点', `${m}×${n}`)
      const subs = new Map<string, string>()
      const inBounds = (r: number, c: number) => r >= 0 && r < m && c >= 0 && c < n

      // Precompute exact recursion call tree (same early-stop as code); positions fixed once
      bp.nodes = []
      bp.byId.clear()
      bp.childIds.clear()
      bp.add('root', null, '起点', 0, `${m}×${n}`, '')
      const preB = orig.map((row) => [...row])
      const pre = (r: number, c: number, k: number, key: string, parentId: string, depth: number): boolean => {
        bp.add(key, parentId, inBounds(r, c) ? `${r},${c}` : '越界', depth, `k=${k}`, '')
        if (!inBounds(r, c) || preB[r][c] !== w[k]) return false
        const ch = preB[r][c]
        preB[r][c] = '#'
        if (k + 1 === w.length) return true
        for (let d = 0; d < 4; d++) {
          const nr = r + dr[d], nc = c + dc[d]
          if (pre(nr, nc, k + 1, `${key}>${nr},${nc}`, key, depth + 1)) return true
        }
        preB[r][c] = ch
        return false
      }
      let preFound = false
      outerPre: for (let r = 0; r < m; r++) {
        for (let c = 0; c < n; c++) {
          if (pre(r, c, 0, `${r},${c}`, 'root', 1)) { preFound = true; break outerPre }
        }
      }
      void preFound
      bp.layout()

      const status = new Map<string, Tone>()
      const winKeys = new Set<string>()
      const stack: string[] = []
      const frames: string[] = []
      const coords: [number, number][] = []
      let solutionCoords: [number, number][] = []

      const statesNow = (extra?: Record<string, Tone>) => {
        const s = new Map<string, Tone>(status)
        s.set('root', stack.length ? 'active' : 'done')
        for (const id of stack) s.set(id, 'active')
        for (const k of winKeys) if (!s.get(k) || s.get(k) === 'active') s.set(k, 'good')
        if (extra) for (const k of Object.keys(extra)) s.set(k, extra[k])
        return s
      }
      const boardView = (hl?: [number, number, Tone], cap?: string, done = false) => {
        const activePath = done && solutionCoords.length ? solutionCoords : coords
        const cells = b.map((row, r) => row.map((v, c) => {
          const isPath = activePath.some(([pr, pc]) => pr === r && pc === c)
          if (isPath) return cell(orig[r][c], done || winKeys.size ? 'good' : 'path')
          if (v === '#') return cell('#', 'muted', undefined, '占用')
          if (hl && hl[0] === r && hl[1] === c) return cell(v, hl[2])
          return cell(v, 'normal')
        }))
        const pointers = done && solutionCoords.length
          ? solutionCoords.map(([r, c], i) => ({ r, c, label: String(i + 1), tone: 'olive' as const }))
          : hl && inBounds(hl[0], hl[1]) ? [{ r: hl[0], c: hl[1], label: '此', tone: 'red' as const }] : []
        return grid(done ? '匹配成功路径（数字 1..k 为顺序）' : `网格（已占用 ${coords.length} 格，代码中标为 #）`, cells, {
          path: activePath.map((p) => [...p] as [number, number]),
          pointers,
          caption: cap ?? `目标 "${w}"，当前已匹配前缀 "${coords.map(([r, c]) => orig[r][c]).join('')}"；path 连线为当前走过的格子`
        })
      }

      t.push('dfs', `棋盘 ${m}×${n}，目标单词 "${w}"（长度 ${w.length}）。按行优先找起点，四方向固定按 右→下→左→上 扩展。`, [
        boardView(undefined, '初始棋盘，尚未有任何格子被临时标记为 #'),
        bp.view(statesNow(), subs, '决策树结点是每次 dfs 调用（含越界/字母不符的叶子），位置预先固定')
      ], { vars: { m, n, word: w, k: 0 }, frames: ['main()'], phase: '初始化' })

      const ws = (r: number, c: number, k: number, key: string): boolean => {
        stack.push(key)
        frames.push(`dfs(${r},${c},${k})`)
        if (!inBounds(r, c) || b[r][c] !== w[k]) {
          const reason = !inBounds(r, c) ? `(${r},${c}) 越出棋盘` : b[r][c] === '#' ? `(${r},${c}) 已在当前路径中被临时标为 #（禁止重复踩格）` : `(${r},${c}) 字母 ${b[r][c]} ≠ 期望的 ${w[k]}`
          subs.set(key, reason.slice(0, 14))
          status.set(key, 'muted')
          t.push('match', `入口即剪枝：${reason}，直接 return false，不做标记也不递归。`, [
            boardView(inBounds(r, c) ? [r, c, 'bad'] : undefined, `不匹配位置：${reason}`),
            bp.view(statesNow({ [key]: 'bad' }), subs, `红色结点为本次不匹配调用，返回 false 后归为灰色已访问分支`)
          ], { vars: { r, c, k, inBounds: inBounds(r, c), match: false }, frames: [...frames], phase: '冲突剪枝' })
          stack.pop()
          frames.pop()
          return false
        }

        const ch = b[r][c]
        b[r][c] = '#'
        coords.push([r, c])
        t.push('mark', `命中 word[${k}]='${ch}'：在 (${r},${c}) 原地落子，把 b[${r}][${c}] 临时改为 '#'（视图用连线保留字母并显示占用）。`, [
          boardView(undefined, `已标记 ${ch} 于 (${r},${c})，后续邻居不能再走回它`),
          bp.view(statesNow(), subs)
        ], { vars: { r, c, k, ch, matchedLen: coords.length }, frames: [...frames] })

        if (k + 1 === w.length) {
          t.push('last', `命中最后一个字符下标 k=${k}（共 ${w.length} 个字母全部匹配）！return true，完整路径是 ${coords.map(([pr, pc]) => `(${pr},${pc})`).join('→')}。`, [
            boardView(undefined, `完整匹配路径：${coords.map(([pr, pc]) => `(${pr},${pc})`).join(' → ')}`, true),
            bp.view(statesNow(), subs, '找到单词！接下来沿递归栈直接 return true')
          ], { vars: { r, c, k, found: true, len: w.length }, frames: [...frames], phase: '找到解' })
          solutionCoords = coords.map(([pr, pc]) => [pr, pc] as [number, number])
          // Record winning chain keys along current stack for tree highlight
          for (const id of stack) winKeys.add(id)
          status.set(key, 'good')
          stack.pop()
          frames.pop()
          return true
        }

        for (let d = 0; d < 4; d++) {
          const nr = r + dr[d], nc = c + dc[d]
          t.push('next', `尝试第 ${d + 1}/4 个方向「${dirNames[d]}」：计算邻居 (${r}+${dr[d]}, ${c}+${dc[d]}) = (${nr},${nc})，期望字母 '${w[k + 1]}'。`, [
            boardView(inBounds(nr, nc) ? [nr, nc, 'compare'] : undefined, `候选邻居 (${nr},${nc})（方向：${dirNames[d]}）`),
            bp.view(statesNow(), subs)
          ], { vars: { d, dir: dirNames[d], nr, nc, expect: w[k + 1] }, frames: [...frames] })
          const ckey = `${key}>${nr},${nc}`
          t.push('recurse', `递归调用 dfs(${nr}, ${nc}, ${k + 1}) 去匹配下一个字符。`, [
            boardView(inBounds(nr, nc) ? [nr, nc, 'active'] : undefined, `准备进入子调用 (${nr},${nc})`),
            bp.view(statesNow(), subs)
          ], { vars: { fromR: r, fromC: c, nr, nc, nextK: k + 1 }, frames: [...frames, `dfs(${nr},${nc},${k + 1})`] })

          if (ws(nr, nc, k + 1, ckey)) {
            t.push('recurse', `下层返回 true！本层执行 if (dfs(...)) return true 直接成功返回，不执行 b[r][c]=ch 恢复行（保持答案路径连通直到结束）。`, [
              boardView(undefined, `成功信号沿 (${r},${c}) → (${nr},${nc}) 向上传递`, true),
              bp.view(statesNow(), subs)
            ], { vars: { r, c, propagated: true }, frames: [...frames], phase: '成功回传' })
            winKeys.add(key)
            stack.pop()
            frames.pop()
            return true
          }
        }

        b[r][c] = ch
        coords.pop()
        subs.set(key, `恢复为 ${ch}`)
        t.push('undo', `四向全部走死：撤销占用！把 (${r},${c}) 从 '#' 恢复回原字母 '${ch}' 并弹出路径，然后 return false。`, [
          boardView([r, c, 'good'], `(${r},${c}) 已从 # 恢复为 ${ch}，网格还原给上层其他分支使用`),
          bp.view(statesNow(), subs, '被彻底探索完的分支标暗（muted），说明它的所有后代都已回溯干净')
        ], { vars: { r, c, restored: ch, pathLen: coords.length }, frames: [...frames], phase: '撤销回溯' })
        stack.pop()
        frames.pop()
        status.set(key, 'muted')
        return false
      }

      let found = false
      for (let r = 0; r < m && !found; r++) {
        for (let c = 0; c < n && !found; c++) {
          t.push('dfs', `主循环行优先尝试起点 (${r},${c})（字符 ${orig[r][c]}），调用 dfs(${r},${c},0)。`, [
            boardView([r, c, 'active'], `主循环候选起点 (${r},${c})`),
            bp.view(statesNow(), subs)
          ], { vars: { startR: r, startC: c, ch: orig[r][c] }, frames: ['main()', `dfs(${r},${c},0)`] })
          if (ws(r, c, 0, `${r},${c}`)) found = true
        }
      }

      return t.done('out', found ? '1' : '0', [
        found ? boardView(undefined, `单词 "${w}" 找到，路径共 ${solutionCoords.length} 格，输出 1`, true) : boardView(undefined, `所有起点和路径都尝试过且格子已全部恢复原样，输出 0`),
        bp.view(statesNow(), subs, found ? '绿色为成功路径；暗色结点为沿途试过并剪枝/恢复的调用' : `全部搜索分支均已探索完（所有格子已恢复原样），未找到 "${w}"`)
      ], found ? `找到单词 "${w}"，stdout 输出 1。` : `未找到单词 "${w}"，所有临时标记已恢复，stdout 输出 0。`)
    }
  }
]
