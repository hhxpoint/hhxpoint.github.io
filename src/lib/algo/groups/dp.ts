import { Tracer, arr, cell, grid, strip, tree, ints } from '../builder'
import { catalogItem } from '../catalog'
import type { Algorithm, Cell, GridView, Tone, TreeEdgeV, TreeNodeV, View } from '../types'

// 1. 重叠子问题与备忘录
const fibonacciDp: Algorithm = {
  ...catalogItem('fibonacci-dp'),
  idea: '朴素递归 fib(k) 会反复展开同一批子问题，比如 f(5) 中 f(3) 会被算两次。备忘录 memo[k] 记住已经算出的 f(k)，第二次遇到同一 k 直接查表返回，不再深入子树。记忆化递归与自底向上按顺序填表完全等价，只是把“谁依赖谁先算”交给递归栈自然保证。',
  pattern: '重叠子问题先 memo 化：未算则递归并落盘，已算则 O(1) 查表返回。',
  invariant: '任意时刻若 memo[k] != -1，则 memo[k] 恰好等于 F(k)；递归返回 fib(k) 时必有 memo[k] = F(k)。',
  pitfalls: [
    '基例 k <= 1 必须在查表和递归之前处理，否则 f(0)、f(1) 无法终止或边界值被覆盖。',
    'memo 未计算哨兵不能用 0 表示（F(0)=0 是合法值），代码统一用 -1。',
    '二叉树每个调用节点是独立的一次调用实例，命中缓存只剪去当前这次调用的子树，不影响祖先节点。'
  ],
  problems: [
    { title: 'LeetCode 509. 斐波那契数', url: 'https://leetcode.cn/problems/fibonacci-number/' },
    { title: 'LeetCode 70. 爬楼梯', url: 'https://leetcode.cn/problems/climbing-stairs/' },
    { title: 'LeetCode 746. 使用最小花费爬楼梯', url: 'https://leetcode.cn/problems/min-cost-climbing-stairs/' }
  ],
  inputHint: '一行一个整数 n（0 <= n <= 10），求斐波那契数 F(n)，其中 F(0)=0、F(1)=1。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

@@fibDef|long long fib(int k, vector<long long>& memo) {
@@base|    if (k <= 1) return k;
@@hit|    if (memo[k] != -1) return memo[k];
@@rec|    long long a = fib(k - 1, memo);
@@rec2|    long long b = fib(k - 2, memo);
@@write|    memo[k] = a + b;
@@ret|    return memo[k];
}

int main() {
    int n;
    cin >> n;
@@init|    vector<long long> memo(n + 1, -1);
@@call|    long long ans = fib(n, memo);
    cout << ans << "\\n";
    return 0;
}
`,
    py: `
import sys

@@fibDef|def fib(k, memo):
@@base|    if k <= 1: return k
@@hit|    if memo[k] != -1: return memo[k]
@@rec|    a = fib(k - 1, memo)
@@rec2|    b = fib(k - 2, memo)
@@write|    memo[k] = a + b
@@ret|    return memo[k]

n = int(sys.stdin.read().split()[0])
@@init|memo = [-1] * (n + 1)
@@call|ans = fib(n, memo)
print(ans)
`
  },
  presets: [
    { label: '经典 f(6) 含重复子树', stdin: '6\n', expected: '8' },
    { label: '较大 n=8 观察剪枝', stdin: '8\n', expected: '21' },
    { label: '边界 n=1 直接基例返回', stdin: '1\n', expected: '1' }
  ],
  run(stdin) {
    const n = Math.max(0, ints(stdin)[0] ?? 0)
    const t = new Tracer()
    const memo: number[] = new Array(n + 1).fill(-1)
    const memoSub = '代码 memo 用 -1 表示未计算（图中显示为 ·）；同一索引 k 与递归参数 k 对应。'
    const memoView = (curK: number): View =>
      arr(
        '备忘录 memo（· 为 -1 未计算）',
        memo.map((v, i) => cell(v === -1 ? '·' : v, i === curK ? 'active' : v === -1 ? 'muted' : 'normal')),
        { caption: memoSub, pointers: curK >= 0 && curK < memo.length ? [{ label: `k=${curK}`, at: curK, tone: 'red' }] : [] }
      )

    // 预计算朴素递归完整调用树，固定每个调用实例的坐标，未访问节点 hidden
    interface CallInst {
      id: string
      k: number
      depth: number
      left: string
      right: string
      isLeaf: boolean
      x: number
      y: number
      s: Tone
      sub: string
    }
    const nodes = new Map<string, CallInst>()
    const edges: TreeEdgeV[] = []
    let seq = 0
    let leafIdx = 0
    let maxDepth = 0
    const build = (k: number, depth: number): string => {
      maxDepth = Math.max(maxDepth, depth)
      const id = `c${seq++}`
      if (k <= 1) {
        nodes.set(id, { id, k, depth, left: '', right: '', isLeaf: true, x: 0, y: 0, s: 'hidden', sub: '' })
        leafIdx++
        return id
      }
      const lid = build(k - 1, depth + 1)
      const rid = build(k - 2, depth + 1)
      nodes.set(id, { id, k, depth, left: lid, right: rid, isLeaf: false, x: 0, y: 0, s: 'hidden', sub: '' })
      edges.push({ from: id, to: lid, s: 'muted' }, { from: id, to: rid, s: 'muted' })
      return id
    }
    const rootId = build(n, 0)
    const leafCount = Math.max(1, leafIdx)
    // 叶子均匀排布，父节点取子节点横坐标均值，位置固定不漂移
    let leafCursor = 0
    const place = (id: string): number => {
      const node = nodes.get(id)!
      if (node.isLeaf) {
        const x = leafCount === 1 ? 390 : Math.round(40 + (leafCursor++ * 720) / (leafCount - 1))
        node.x = x
        node.y = 34 + node.depth * (maxDepth > 0 ? Math.round(260 / maxDepth) : 40)
        return x
      }
      const lx = place(node.left)
      const rx = place(node.right)
      node.x = Math.round((lx + rx) / 2)
      node.y = 34 + node.depth * (maxDepth > 0 ? Math.round(260 / maxDepth) : 40)
      return node.x
    }
    place(rootId)

    const treeView = (caption: string): View =>
      tree(
        `f(${n}) 的朴素递归调用树（隐藏节点 = 被备忘录剪去）`,
        [...nodes.values()].map(
          (nd): TreeNodeV => ({
            id: nd.id,
            v: `f(${nd.k})`,
            x: nd.x,
            y: nd.y,
            s: nd.s,
            ...(nd.sub ? { sub: nd.sub } : {})
          })
        ),
        edges.map((e) => {
          const to = nodes.get(e.to)!
          return { ...e, s: to.s === 'hidden' ? 'hidden' : 'normal' }
        }),
        caption
      )

    t.push('init', `初始化长度 n+1=${n + 1} 的备忘录 memo，全部填 -1（未计算）。随后调用 fib(${n})；完整递归树已按固定坐标摆好，未展开的分支保持隐藏。`, [treeView('初始时整棵朴素调用树都未展开'), memoView(n)], {
      vars: { n, cached: 0 },
      phase: '初始化',
      frames: []
    })

    const stack: string[] = []
    let hitCount = 0
    const fibSim = (k: number, id: string): number => {
      const nd = nodes.get(id)!
      stack.push(`f(${k})`)
      t.push('fibDef', `进入第 ${stack.length} 层调用 fib(${k})，检查基例与备忘录。`, [treeView('当前调用节点高亮'), memoView(k)], {
        vars: { k, depth: stack.length, memoK: memo[k] },
        frames: [...stack]
      })
      if (k <= 1) {
        nd.s = 'done'
        nd.sub = `=${k}`
        t.push('base', `基例 k=${k} <= 1，直接返回 ${k}，写入该节点返回值。`, [treeView(`基例节点 f(${k}) 直接返回 ${k}`), memoView(k)], {
          vars: { k, ret: k },
          phase: '基例',
          frames: [...stack]
        })
        stack.pop()
        return k
      }
      if (memo[k] !== -1) {
        nd.s = 'good'
        nd.sub = `=${memo[k]}`
        hitCount++
        t.push('hit', `缓存命中！memo[${k}]=${memo[k]} 已有结果，直接返回 ${memo[k]}，不再展开 f(${k - 1}) 和 f(${k - 2}) 整棵子树（其下方朴素节点继续隐藏）。`, [treeView('绿色 good 节点 = 缓存命中，子树被剪掉'), memoView(k)], {
          vars: { k, hit: memo[k], hitCount },
          phase: '缓存命中',
          frames: [...stack]
        })
        stack.pop()
        return memo[k]
      }
      nd.s = 'active'
      nd.sub = '计算中'
      const a = fibSim(k - 1, nd.left)
      nd.sub = `左=${a}`
      t.push('rec', `左支 fib(${k - 1}) 已返回 ${a}；接着求右支 fib(${k - 2})。`, [treeView('左子树已结算并标注返回值'), memoView(k - 1)], {
        vars: { k, a, next: k - 2 },
        frames: [...stack]
      })
      const b = fibSim(k - 2, nd.right)
      memo[k] = a + b
      nd.s = 'done'
      nd.sub = `=${memo[k]}`
      t.push('write', `两子问题都已返回：a=${a}，b=${b}，执行 memo[${k}] = ${a} + ${b} = ${memo[k]}，同时供上层和后续查询复用。`, [treeView('备忘录写入完成'), memoView(k)], {
        vars: { k, a, b, ans: memo[k] },
        phase: '写备忘录',
        frames: [...stack]
      })
      t.push('ret', `fib(${k}) 返回 memo[${k}]=${memo[k]}，弹栈回到调用者。`, [treeView(`节点 f(${k}) 完成，sub 显示返回值 ${memo[k]}`), memoView(k)], {
        vars: { k, ret: memo[k] },
        frames: [...stack]
      })
      stack.pop()
      return memo[k]
    }

    const ans = fibSim(n, rootId)
    return t.done('call', String(ans), [
      treeView('记忆化后的真实展开树：绿色节点为缓存命中，下方未出现的重复子树都被剪掉'),
      memoView(n)
    ], `fib(${n}) = ${ans}。过程中共 ${hitCount} 次缓存命中直接剪枝；若不用 memo 朴素展开共有 ${nodes.size} 个调用节点。这与自底向上按 k=2..n 依次填表 F(k)=F(k-1)+F(k-2) 的依赖顺序完全等价。`)
  }
}

// 2. 打家劫舍
const houseRobber: Algorithm = {
  ...catalogItem('house-robber'),
  idea: '每家只有“偷”与“不偷”两种选择，且偷了第 i 家就不能偷第 i-1 家。把 dp[i] 定义为前 i+1 家能拿到的最大金额：不偷第 i 家就继承 dp[i-1]，偷第 i 家就得加上 dp[i-2] 再算上本家现金 a[i]，两者取大即可。',
  pattern: '相邻互斥：dp[i] = max(不拿 dp[i-1], 拿 dp[i-2] + a[i])。',
  invariant: '循环完成第 i 次迭代后，dp[k]（k <= i）始终等于 houses[0..k] 中不打相邻两家的最大收益。',
  pitfalls: [
    'n=1 时 dp[1] 不存在，必须先单独写好 dp[0] 与 n>1 时的 dp[1] 基例。',
    'dp[i] 只表示前 i 家的最大值，不等于一定要偷第 i 家，最后直接读 dp[n-1]。',
    '若改用滚动变量压缩空间，不能同时覆盖掉后面还要用的 i-2 状态。'
  ],
  problems: [
    { title: 'LeetCode 198. 打家劫舍', url: 'https://leetcode.cn/problems/house-robber/' },
    { title: 'LeetCode 213. 打家劫舍 II', url: 'https://leetcode.cn/problems/house-robber-ii/' },
    { title: 'LeetCode 337. 打家劫舍 III', url: 'https://leetcode.cn/problems/house-robber-iii/' }
  ],
  inputHint: '第一行整数 n（1 <= n <= 20），第二行 n 个非负整数 a[0..n-1]，表示每家现金。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
@@init|    vector<int> dp(n, 0);
@@base|    dp[0] = a[0];
@@base2|    if (n > 1) dp[1] = max(a[0], a[1]);
@@loop|    for (int i = 2; i < n; i++) {
@@skip|        int skip = dp[i - 1];
@@take|        int take = dp[i - 2] + a[i];
@@write|        dp[i] = max(skip, take);
    }
@@out|    cout << dp[n - 1] << "\\n";
    return 0;
}
`,
    py: `
import sys

data = list(map(int, sys.stdin.read().split()))
n, a = data[0], data[1:]
@@init|dp = [0] * n
@@base|dp[0] = a[0]
@@base2|if n > 1: dp[1] = max(a[0], a[1])
@@loop|for i in range(2, n):
@@skip|    skip = dp[i - 1]
@@take|    take = dp[i - 2] + a[i]
@@write|    dp[i] = max(skip, take)
@@out|print(dp[n - 1])
`
  },
  presets: [
    { label: '经典交错收益', stdin: '5\n2 7 9 3 1\n', expected: '12' },
    { label: '边界只有一家', stdin: '1\n5\n', expected: '5' },
    { label: '四家同额平局', stdin: '4\n5 5 5 5\n', expected: '10' }
  ],
  run(stdin) {
    const nums = ints(stdin)
    const n = Math.max(1, nums[0] ?? 1)
    const a = Array.from({ length: n }, (_, i) => nums[i + 1] ?? 0)
    const t = new Tracer()
    const dp: number[] = new Array(n).fill(-1)
    const pickedFrom: number[] = new Array(n).fill(-1)
    const dpArr = (cur: number, tones: Record<number, Tone> = {}): View =>
      arr('dp[i]：前 i+1 家的最大收益（· 未填）', dp.map((v, i) => cell(v === -1 ? '·' : v, tones[i] ?? (i === cur ? 'active' : 'normal'))), {
        pointers: cur < n ? [{ label: `i=${cur}`, at: cur, tone: 'red' }] : [],
        caption: '指针 i 为当前结算的下标；compare/window 标记转移来源 i-1 与 i-2。'
      })
    const inputArr = (cur: number, tones: Record<number, Tone> = {}): View =>
      arr('房屋现金 a', a.map((v, i) => cell(v, tones[i] ?? (i === cur ? 'active' : 'normal'))), {
        pointers: cur < n ? [{ label: `a[${cur}]=${a[cur]}`, at: cur, tone: 'ochre' }] : [],
        caption: '橙色为正在考虑的房屋 a[i]。'
      })
    const rebuildHouses = (end: number): number[] => {
      const res: number[] = []
      let k = end
      while (k >= 0) {
        if (pickedFrom[k] === k - 2) {
          res.unshift(k)
          k -= 2
        } else k -= 1
      }
      return res
    }
    const houseLabels = (idxList: number[]) => idxList.map((x) => `第${x + 1}家(${a[x]})`).join(' + ')

    t.push('init', `分配 dp 数组长度为 n=${n}，初始未填（图中 ·，代码初始化为 0 后逐格覆盖）。`, [dpArr(-1), inputArr(0)], { vars: { n }, phase: '初始化' })
    dp[0] = a[0]
    pickedFrom[0] = -1
    t.push('base', `基例 dp[0] = a[0] = ${a[0]}：只有前 1 家时当然偷第 1 家。`, [dpArr(0, { 0: 'good' }), inputArr(0, { 0: 'good' })], { vars: { i: 0, dp0: dp[0] }, phase: '基例' })
    if (n > 1) {
      dp[1] = Math.max(a[0], a[1])
      pickedFrom[1] = dp[1] === a[1] ? -1 : 0
      t.push('base2', `基例 dp[1] = max(a[0]=${a[0]}, a[1]=${a[1]}) = ${dp[1]}：前两家相邻不能都偷，取较大者。`, [dpArr(1, { 1: 'good' }), inputArr(1)], { vars: { i: 1, dp1: dp[1] } })
    }

    for (let i = 2; i < n; i++) {
      t.push('loop', `进入下标 i=${i}，比较“不偷第 ${i + 1} 家”与“偷第 ${i + 1} 家”两条路线。`, [dpArr(i), inputArr(i)], { vars: { i, val: a[i] }, phase: '循环' })
      const skip = dp[i - 1]
      t.push('skip', `不偷 a[${i}]=${a[i]}：方案退化为前 ${i} 家的最优解，skip = dp[${i - 1}] = ${skip}。`, [dpArr(i, { [i - 1]: 'compare' }), inputArr(i, { [i]: 'muted' })], {
        vars: { i, skip }
      })
      const take = dp[i - 2] + a[i]
      t.push('take', `偷 a[${i}]=${a[i]}：第 ${i} 家（下标 i-1）不能偷，接上 dp[${i - 2}]+a[${i}] = ${dp[i - 2]}+${a[i]} = ${take}，take = ${take}。`, [dpArr(i, { [i - 2]: 'window', [i - 1]: 'muted' }), inputArr(i, { [i]: 'active', [i - 2]: 'window' })], {
        vars: { i, take, skip }
      })
      dp[i] = Math.max(skip, take)
      pickedFrom[i] = dp[i] === take ? i - 2 : i - 1
      t.push('write', `dp[${i}] = max(不偷=${skip}, 偷=${take}) = ${dp[i]}。${pickedFrom[i] === i - 2 ? `最优方案偷了下标 ${i - 2} 与 ${i}。` : `最优方案沿用前 ${i} 家最优解。`}`, [dpArr(i, { [i]: 'good' }), inputArr(i, { [i]: pickedFrom[i] === i - 2 ? 'good' : 'normal' })], {
        vars: { i, dp_i: dp[i] },
        phase: '转移写入'
      })
    }

    const picked = rebuildHouses(n - 1)
    return t.done('out', String(dp[n - 1]), [
      arr('最终 dp 表', dp.map((v) => cell(v, 'done')), { caption: `前 ${n} 家最大收益 dp[${n - 1}]=${dp[n - 1]}` }),
      arr('最优方案选中的房屋（标绿）', a.map((v, i) => cell(v, picked.includes(i) ? 'good' : 'normal')), { caption: houseLabels(picked) || '无' })
    ], `dp[${n - 1}] = ${dp[n - 1]} 即为答案；回溯 pickedFrom 可得一种最优偷窃组合：${houseLabels(picked) || '无'}，总金额 ${dp[n - 1]}。`)
  }
}

// 3. 最大子数组和（Kadane）
const maxSubarray: Algorithm = {
  ...catalogItem('max-subarray'),
  idea: 'Kadane 算法只关心“必须以第 i 个元素结尾”的最大子数组和 cur：如果前一段和 cur 是负数，它只会拖累新起点，不如从 a[i] 重新单开一段，于是 cur = max(a[i], cur + a[i])。全局答案 ans 在每个位置记录 cur 的历史最大值。代码只用 cur、ans 两个滚动变量做到 O(1) 空间；图中的 dp[i] 行展示的正是 cur 在每个位置取过的值。',
  pattern: '以 i 结尾：dp[i] = max(a[i], dp[i-1] + a[i])；历史前缀和为负就清零重开。',
  invariant: '处理完下标 i 后，cur = max_{0<=l<=i} sum(a[l..i])（以 i 结尾的最大子数组和），ans = max(dp[0..i])。',
  pitfalls: [
    '初值必须设为 a[0] 而不是 0，否则数组全为负数时会错误输出 0。',
    '内层转移的两种候选是 a[i]（重新开始）与 cur+a[i]（接在前缀后），不是 dp[i-1] 不加元素。',
    'ans 与 cur 都要在每个 i 更新，不能只更新 cur 而漏掉全局最优比较。'
  ],
  problems: [
    { title: 'LeetCode 53. 最大子数组和', url: 'https://leetcode.cn/problems/maximum-subarray/' },
    { title: 'LeetCode 152. 乘积最大子数组', url: 'https://leetcode.cn/problems/maximum-product-subarray/' }
  ],
  inputHint: '第一行整数 n（1 <= n <= 30），第二行 n 个整数 a[0..n-1]（可正可负）。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
@@init|    int cur = a[0], best = a[0];
@@loop|    for (int i = 1; i < n; i++) {
@@cur|        cur = max(a[i], cur + a[i]);
@@ans|        best = max(best, cur);
    }
@@out|    cout << best << "\\n";
    return 0;
}
`,
    py: `
import sys

data = list(map(int, sys.stdin.read().split()))
n, a = data[0], data[1:]
@@init|cur = best = a[0]
@@loop|for i in range(1, n):
@@cur|    cur = max(a[i], cur + a[i])
@@ans|    best = max(best, cur)
@@out|print(best)
`
  },
  presets: [
    { label: 'LeetCode 经典混合数组', stdin: '9\n-2 1 -3 4 -1 2 1 -5 4\n', expected: '6' },
    { label: '全负数取最大单元素', stdin: '3\n-5 -2 -8\n', expected: '-2' },
    { label: '单元素边界', stdin: '1\n-7\n', expected: '-7' }
  ],
  run(stdin) {
    const nums = ints(stdin)
    const n = Math.max(1, nums[0] ?? 1)
    const a = Array.from({ length: n }, (_, i) => nums[i + 1] ?? 0)
    const t = new Tracer()
    let cur = a[0]
    let best = a[0]
    const hist: number[] = new Array(n).fill(0)
    hist[0] = a[0]
    const views = (i: number, tones: Record<number, Tone> = {}): View[] => [
      arr('dp[i] = cur 在以 i 结尾处的取值（O(1) 代码只留 cur 标量）', hist.map((v, k) => (k <= i ? cell(v, tones[k] ?? (k === i ? 'active' : 'normal')) : cell('·', 'muted'))), {
        pointers: i < n ? [{ label: `i=${i}`, at: i, tone: 'red' }] : [],
        caption: 'dp[i] 只依赖紧邻的 dp[i-1]（compare），因此代码用滚动变量 cur 压缩为 O(1) 空间。'
      }),
      arr('原数组 a', a.map((v, k) => cell(v, k === i ? 'active' : 'normal')), { pointers: i < n ? [{ label: `a[${i}]=${a[i]}`, at: i, tone: 'ochre' }] : [] })
    ]

    t.push('init', `初始化 cur = a[0] = ${a[0]}，best = a[0] = ${a[0]}（不设 0，兼容全负数组）。dp[0]=${a[0]}。`, views(0, { 0: 'good' }), { vars: { i: 0, cur, best }, phase: '初始化' })
    for (let i = 1; i < n; i++) {
      const prevCur = cur
      const joined = prevCur + a[i]
      cur = Math.max(a[i], joined)
      t.push('cur', `i=${i}：候选“从 a[${i}] 重开”=${a[i]}，候选“接在前缀后”=dp[${i - 1}]+a[${i}]=${prevCur}+(${a[i]})=${joined}；取 max 得 cur = dp[${i}] = ${cur}。${prevCur < 0 ? '前段和为负，果断丢掉旧前缀重开！' : '前段和非负，可续接。'}`, views(i, { [i - 1]: 'compare', [i]: 'active' }), {
        vars: { i, prev: prevCur, ai: a[i], cur },
        phase: '候选比较'
      })
      const prevBest = best
      best = Math.max(prevBest, cur)
      t.push('ans', `更新全局最优：best = max(旧 best=${prevBest}, 当前 cur=${cur}) = ${best}。`, views(i, { [i]: 'good' }), {
        vars: { i, cur, best },
        phase: '更新最优'
      })
    }

    t.push('ans', `循环结束（n=${n}，处理了 ${n - 1} 次内层迭代），代码直接读取全局最优变量 best=${best} 准备输出。`, views(n - 1, { [0]: 'muted' }), { vars: { best }, phase: '读取结果' })

    // 找出最优子数组区间用于说明
    let l = 0, r = 0, sum = 0, minSum = 0, minPos = -1
    for (let i = 0; i < n; i++) {
      sum += a[i]
      if (sum - minSum === best) { l = minPos + 1; r = i }
      if (sum < minSum) { minSum = sum; minPos = i }
    }
    const lastViews: View[] = [
      arr('cur 的历史轨迹（即完整 dp 表）', hist.map((v) => cell(v)), { caption: `cur 最大值 = best = ${best}` }),
      arr('原数组 a（绿框为一段最优子数组）', a.map((v, k) => cell(v, k >= l && k <= r ? 'good' : 'normal')), { bracket: [l, r, `和=${best}`], caption: `区间 a[${l}..${r}] = [${a.slice(l, r + 1).join(', ')}]` })
    ]
    return t.done('out', String(best), lastViews, `最大子数组和为 ${best}，对应下标区间 [${l}..${r}]（值 ${a.slice(l, r + 1).join(', ')}）。代码全程只保留 cur 与 best 两个变量，空间 O(1)。`)
  }
}

// 4. 最长递增子序列
const lis: Algorithm = {
  ...catalogItem('lis'),
  idea: '把 dp[i] 定义为“必须以 a[i] 结尾”的最长严格递增子序列长度，初始为 1（自己一个元素成段）。对当前 i 回头扫描所有 j < i，只要 a[j] < a[i] 且 dp[j]+1 更长，就接过 j 的最优序列再接上自己，同时记下前驱 parent[i]=j。最后答案为 max(dp[i])，顺着 parent 倒走就能还原出整条子序列。',
  pattern: '以 i 结尾向前看：dp[i] = max(dp[j]+1)（j<i 且 a[j]<a[i]），parent 记前驱。',
  invariant: '第 i 轮内层循环结束后，dp[i] = 以 a[i] 结尾的 LIS 长度，且从 i 沿 parent 链回溯恰好得到长度为 dp[i] 的递增序列。',
  pitfalls: [
    'dp[i] 初值必须是 1 而不是 0，因为单个元素自身就是长度为 1 的递增子序列。',
    '严格递增要求 a[j] < a[i]（相等不行）；若题目要非递减才改成 <=。',
    'dp 里存的是长度不是下标，最大值出现的位置可能不在 n-1，要从全局最大值对应下标回溯。'
  ],
  problems: [
    { title: 'LeetCode 300. 最长递增子序列', url: 'https://leetcode.cn/problems/longest-increasing-subsequence/' },
    { title: 'LeetCode 354. 俄罗斯套娃信封问题', url: 'https://leetcode.cn/problems/russian-doll-envelopes/' },
    { title: 'LeetCode 673. 最长递增子序列的个数', url: 'https://leetcode.cn/problems/number-of-longest-increasing-subsequence/' }
  ],
  inputHint: '第一行整数 n（1 <= n <= 20），第二行 n 个整数 a[0..n-1]，求严格递增子序列的最大长度（程序输出整数长度）。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
@@init|    vector<int> dp(n, 1), parent(n, -1);
@@loop|    for (int i = 1; i < n; i++) {
@@inner|        for (int j = 0; j < i; j++) {
@@cond|            if (a[j] < a[i] && dp[j] + 1 > dp[i]) {
@@write|                dp[i] = dp[j] + 1; parent[i] = j;
            }
        }
    }
@@best|    int best = *max_element(dp.begin(), dp.end());
@@out|    cout << best << "\\n";
    return 0;
}
`,
    py: `
import sys

data = list(map(int, sys.stdin.read().split()))
n, a = data[0], data[1:]
@@init|dp, parent = [1] * n, [-1] * n
@@loop|for i in range(1, n):
@@inner|    for j in range(i):
@@cond|        if a[j] < a[i] and dp[j] + 1 > dp[i]:
@@write|            dp[i] = dp[j] + 1; parent[i] = j
@@best|best = max(dp)
@@out|print(best)
`
  },
  presets: [
    { label: '经典混合序列', stdin: '8\n10 9 2 5 3 7 101 18\n', expected: '4' },
    { label: '严格递减全为 1', stdin: '5\n5 4 3 2 1\n', expected: '1' },
    { label: '含相等元素与多解平局', stdin: '6\n1 3 3 2 4 5\n', expected: '4' }
  ],
  run(stdin) {
    const nums = ints(stdin)
    const n = Math.max(1, nums[0] ?? 1)
    const a = Array.from({ length: n }, (_, i) => nums[i + 1] ?? 0)
    const t = new Tracer()
    const dp: number[] = new Array(n).fill(1)
    const parent: number[] = new Array(n).fill(-1)

    const dpView = (i: number, j: number, bestPrev: number): View =>
      arr('dp[i]：必须以 a[i] 结尾的 LIS 长度', dp.map((v, k) => {
        if (k > i) return cell('·', 'muted')
        if (k === i) return cell(v, 'active')
        if (k === bestPrev) return cell(v, 'good', undefined, 'bestPrev')
        if (k === j) return cell(v, 'compare')
        return cell(v)
      }), {
        pointers: [
          { label: `i=${i}`, at: i, tone: 'red' },
          ...(j >= 0 && j < i ? [{ label: `j=${j}`, at: j, tone: 'olive' as const }] : [])
        ],
        caption: '绿色 good（sub 标 bestPrev）= 当前给 dp[i] 贡献最大的前驱 j；compare = 正在检查的前驱 j。'
      })
    const aView = (i: number, j: number): View =>
      arr('原数组 a', a.map((v, k) => cell(v, k === i ? 'active' : k === j ? 'compare' : k < i ? 'normal' : 'muted')), {
        pointers: [
          { label: `a[i]=${a[i]}`, at: i, tone: 'red' },
          ...(j >= 0 && j < i ? [{ label: `a[j]=${a[j]}`, at: j, tone: 'ochre' as const }] : [])
        ],
        caption: '只有 a[j] < a[i] 的前驱 j 才能接在 a[i] 前面。'
      })

    t.push('init', `初始化 dp[0..n-1] = 1、parent = -1：每个元素自身就能构成长度 1 的递增子序列。下标 0 已完成，从 i=1 开始。`, [dpView(0, -1, -1), aView(0, -1)], { vars: { n }, phase: '初始化' })

    for (let i = 1; i < n; i++) {
      t.push('loop', `开始计算 dp[${i}]（当前元素 a[${i}]=${a[i]}），初始候选为自身 dp[${i}]=1。`, [dpView(i, -1, parent[i]), aView(i, -1)], { vars: { i, val: a[i], dp_i: 1 }, phase: '外层循环' })
      for (let j = 0; j < i; j++) {
        const curDp = dp[i]
        const cand = dp[j] + 1
        const better = a[j] < a[i] && cand > curDp
        const reason = a[j] >= a[i]
          ? `a[j]=${a[j]} >= a[i]=${a[i]}，不满足严格递增，不能接`
          : `a[j]=${a[j]} < a[i]=${a[i]} 可接，但候选长度 dp[j]+1=${cand} 不比当前 dp[i]=${curDp} 更大`
        t.push('cond', `比较前驱 j=${j}（dp[${j}]=${dp[j]}）：${better ? `可接且更优！候选 dp[${j}]+1 = ${dp[j]}+1 = ${cand} > 当前 dp[${i}]=${curDp}` : reason + '，保持 dp[i] 不变'}。`, [dpView(i, j, parent[i]), aView(i, j)], {
          vars: { i, j, cand, cur: curDp, cond: better },
          phase: '候选比较'
        })
        if (better) {
          dp[i] = cand
          parent[i] = j
          t.push('write', `写入 dp[${i}] = ${cand}，parent[${i}] = ${j}（前驱指向 a[${j}]=${a[j]}，当前最优前驱链可回溯出长度 ${cand}）。`, [dpView(i, j, j), aView(i, j)], {
            vars: { i, dp_i: dp[i], prev: j },
            phase: '转移写入'
          })
        }
      }
    }

    t.push('best', `扫描全部 dp 值 [${dp.join(', ')}]，最大值 best = ${Math.max(...dp)}（对应首个最大值下标 ${dp.indexOf(Math.max(...dp))}，即答案长度）。`, [
      arr('最终 dp 表', dp.map((v) => cell(v, v === Math.max(...dp) ? 'good' : 'normal')), { caption: `max(dp) = ${Math.max(...dp)}` }),
      aView(n - 1, -1)
    ], { vars: { best: Math.max(...dp) }, phase: '读取答案' })

    const best = Math.max(...dp)
    let end = dp.indexOf(best)
    const seqIdx: number[] = []
    const chain: string[] = []
    for (let cur = end; cur !== -1; cur = parent[cur]) {
      seqIdx.unshift(cur)
      chain.unshift(`a[${cur}]=${a[cur]}`)
    }
    const seqVals = seqIdx.map((k) => a[k])
    return t.done('out', String(best), [
      arr('最终 dp 表（绿色为最优链成员）', dp.map((v, k) => cell(v, seqIdx.includes(k) ? 'good' : 'normal')), { caption: `沿 parent 回溯得到下标链 [${seqIdx.join(' → ')}]` }),
      arr('一条 LIS 序列（标绿）', a.map((v, k) => cell(v, seqIdx.includes(k) ? 'path' : 'muted')), { caption: `子序列值：${seqVals.join(', ')}` }),
      strip('回溯还原出的 LIS', seqVals.map((v, k) => ({ label: String(v), sub: `下标 ${seqIdx[k]}`, s: 'good' })), { caption: `长度 ${seqVals.length}（程序只输出长度整数 ${best}）` })
    ], `LIS 长度 = ${best}。一种最优子序列（下标从 0 起）为下标 [${seqIdx.join(', ')}]，值为 [${seqVals.join(', ')}]，递推链 ${chain.join(' < ')}。程序标准输出仅打印整数 ${best}。`)
  }
}

// 5. 0-1 背包
const knapsack01: Algorithm = {
  ...catalogItem('knapsack-01'),
  idea: '每件物品只有拿（消耗 wt[i] 容量、得 val[i] 价值）与不拿（保留 dp[w] 原值）两种选择。二维递推 dp[i][w] = max(dp[i-1][w], dp[i-1][w-wt[i]]+val[i]) 可以压缩成一行数组：只要容量 w 从 W 倒序递减到 wt[i]，更新 dp[w] 时读到的 dp[w] 与 dp[w-wt[i]] 都还没被本轮改过，天然等于“上一轮”的值，保证每件物品最多拿一次。',
  pattern: '01 背包容量倒序：for w = W down to wt[i]: dp[w] = max(dp[w], dp[w-wt[i]] + val[i])。',
  invariant: '处理完前 i 件物品后，一维数组 dp[w] 恰好等于“只考虑前 i 件物品、容量为 w”时的最大价值（即二维表的第 i 行）。',
  pitfalls: [
    '容量必须倒序遍历；正序会让本轮刚写入的 dp[w-wt[i]] 被再次使用，把 01 背包错写成完全背包。',
    '内层下界是 w >= wt[i]，更小的容量装不下当前物品，保持原值即可。',
    'dp 初始全 0 表示“不装任何物品价值为 0”；若题目要求恰好装满才需改为 -∞。'
  ],
  problems: [
    { title: 'LeetCode 416. 分割等和子集', url: 'https://leetcode.cn/problems/partition-equal-subset-sum/' },
    { title: 'LeetCode 494. 目标和', url: 'https://leetcode.cn/problems/target-sum/' },
    { title: 'LeetCode 1049. 最后一块石头的重量 II', url: 'https://leetcode.cn/problems/last-stone-weight-ii/' }
  ],
  inputHint: '第一行两个整数 n W（物品数与背包容量，W <= 20），随后 n 行每行两个整数 wt val（该物品重量与价值）。输出最大价值整数。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, W;
    cin >> n >> W;
    vector<int> wt(n), val(n);
    for (int i = 0; i < n; i++) cin >> wt[i] >> val[i];
@@init|    vector<int> dp(W + 1, 0);
@@loop|    for (int i = 0; i < n; i++) {
@@inner|        for (int w = W; w >= wt[i]; w--) {
@@take|            int take = dp[w - wt[i]] + val[i];
@@write|            dp[w] = max(dp[w], take);
        }
    }
@@out|    cout << dp[W] << "\\n";
    return 0;
}
`,
    py: `
import sys

data = list(map(int, sys.stdin.read().split()))
n, W = data[0], data[1]
wt = [data[2 + 2 * i] for i in range(n)]
val = [data[3 + 2 * i] for i in range(n)]
@@init|dp = [0] * (W + 1)
@@loop|for i in range(n):
@@inner|    for w in range(W, wt[i] - 1, -1):
@@take|        take = dp[w - wt[i]] + val[i]
@@write|        dp[w] = max(dp[w], take)
@@out|print(dp[W])
`
  },
  presets: [
    { label: '经典三件背包', stdin: '3 5\n2 3\n3 4\n4 5\n', expected: '7' },
    { label: '边界容量装不下任何物品', stdin: '3 2\n5 10\n6 12\n4 8\n', expected: '0' },
    { label: '同重量平局与组合更优', stdin: '3 6\n3 5\n3 5\n4 7\n', expected: '10' }
  ],
  run(stdin) {
    const nums = ints(stdin)
    const n = nums[0] ?? 0
    const W = nums[1] ?? 0
    const wt = Array.from({ length: n }, (_, i) => nums[2 + 2 * i] ?? 0)
    const val = Array.from({ length: n }, (_, i) => nums[3 + 2 * i] ?? 0)
    const t = new Tracer()
    const dp: number[] = new Array(W + 1).fill(0)
    let prevRow: number[] = [...dp]

    // 代码是一行压缩 dp[W+1] 原地倒序更新；网格上行放本轮开始前的快照便于对照二维转移来源，下行即实时 dp。
    const dpGrid = (wCur: number, tones: Record<string, Tone> = {}, noteCap = ''): View => {
      const mkRow = (row: number, arrVals: number[]): Cell[] =>
        arrVals.map((v, c) => cell(v, tones[`${row}:${c}`] ?? 'normal'))
      return grid(`压缩一维 dp 的双行对照视图（列 = 容量 0..${W}）`, [mkRow(0, prevRow), mkRow(1, dp)], {
        pointers: wCur >= 0 && wCur <= W ? [{ r: 1, c: wCur, label: `w=${wCur}`, tone: 'red' }] : [],
        caption: `上行(行0)=本轮物品开始前 dp 行快照（即二维转移的 dp[i-1][w]），下行(行1)=代码唯一维护的一维 dp 实时状态（即第 i 行）。${noteCap}`
      })
    }
    const itemStrip = (iCur: number): View =>
      strip('物品列表（重量 wt / 价值 val）', wt.map((w, i) => ({ label: `重${w} 值${val[i]}`, sub: `物品 ${i}`, s: i === iCur ? 'active' : i < iCur ? 'muted' : 'normal' })), {
        caption: iCur >= 0 && iCur < n ? `当前第 i=${iCur} 件物品：wt=${wt[iCur]}，val=${val[iCur]}，每件最多拿一次。` : '尚未开始枚举物品'
      })

    t.push('init', `初始化一维 dp[0..${W}] 全为 0：背包容量为任何 w 时，不装物品价值就是 0。`, [dpGrid(-1), itemStrip(-1)], { vars: { n, W }, phase: '初始化' })

    for (let i = 0; i < n; i++) {
      prevRow = [...dp]
      t.push('loop', `开始第 i=${i} 件物品（wt=${wt[i]}，val=${val[i]}）。先拍下本轮开始前的 dp 行快照用于展示来源；内层 w 将从 W=${W} 倒序到 wt=${wt[i]}。`, [dpGrid(-1), itemStrip(i)], { vars: { i, wt: wt[i], val: val[i] }, phase: '枚举物品' })
      if (wt[i] > W) {
        t.push('inner', `当前物品重量 wt=${wt[i]} > 最大容量 W=${W}，内层循环条件 w >= wt[i] 一开始就不成立，本轮 dp 不变。`, [dpGrid(-1), itemStrip(i)], { vars: { i, W, wt: wt[i] } })
      }
      for (let w = W; w >= wt[i]; w--) {
        const notTake = dp[w]
        const take = dp[w - wt[i]] + val[i]
        t.push('take', `容量 w=${w}（倒序）：不拿=${dp[w]}（本轮未改，等于旧值）；拿=dp[${w}-${wt[i]}=${w - wt[i]}]+val[${i}]=${dp[w - wt[i]]}+${val[i]}=${take}。w-wt 更小，倒序保证它尚未被本轮覆盖！`, [
          dpGrid(w, { [`1:${w}`]: 'active', [`0:${w}`]: 'compare', [`0:${w - wt[i]}`]: 'window' }, 'compare=同容量旧值（不拿），window=旧行 w-wt 格（拿来加上 val）。'),
          itemStrip(i)
        ], { vars: { i, w, notTake, take }, phase: '候选比较' })
        const next = Math.max(notTake, take)
        const improved = next > notTake
        dp[w] = next
        t.push('write', `dp[${w}] = max(不拿 ${notTake}, 拿 ${take}) = ${next}${improved ? '，刷新该容量下的最优价值！' : '，沿用原值。'}`, [
          dpGrid(w, { [`1:${w}`]: improved ? 'good' : 'active' }),
          itemStrip(i)
        ], { vars: { i, w, dp_w: dp[w] }, phase: '原地写回' })
      }
    }

    return t.done('out', String(dp[W]), [
      (() => { prevRow = [...dp]; return dpGrid(W, { [`1:${W}`]: 'good' }, `最终一维 dp 表已收敛。`) })(),
      itemStrip(n - 1)
    ], `一维压缩 dp 遍历完成，答案读 dp[${W}] = ${dp[W]}。每个容量列都只依赖旧行的 w 与 w-wt，与二维 0-1 背包表第 n 行完全一致，而空间只需 O(W)。`)
  }
}

// 6. 零钱兑换（完全背包 / 最少硬币）
const coinChange: Algorithm = {
  ...catalogItem('coin-change'),
  idea: '每种硬币可以无限次使用，求凑出金额 a 的最少枚数。把 dp[a] 定义为凑出金额 a 所需的最少硬币数，枚举最后一枚用的是哪枚硬币 c，则 dp[a] = min(dp[a] , dp[a-c] + 1)。不可达状态用哨兵 amount+1 表示（最多也不可能用超过 amount 枚面额 >=1 的硬币），最终若 dp[amount] 仍是哨兵就输出 -1。',
  pattern: '完全背包求最少枚数：金额正序枚举，每格对每种硬币取 min(旧值, dp[a-c]+1)。',
  invariant: '完成金额 a 的内层硬币循环后，dp[a] 等于凑出金额 a 的最少硬币数（若不可达则为哨兵值 amount+1），dp[0] 恒为 0。',
  pitfalls: [
    '求最少枚数时初始值必须是“大无穷”（代码用 amount+1）而不是 0，dp[0]=0 单独设置；若求方案数才全填 0 且 dp[0]=1。',
    '不可达时最后要判断 dp[amount] > amount 输出 -1，不能把哨兵 amount+1 当答案打印。',
    '本题内层对硬币循环或外层对硬币正序循环求“最少枚数”都正确，但求最少枚数时不要被 01 背包的容量倒序惯性带偏。'
  ],
  problems: [
    { title: 'LeetCode 322. 零钱兑换', url: 'https://leetcode.cn/problems/coin-change/' },
    { title: 'LeetCode 518. 零钱兑换 II', url: 'https://leetcode.cn/problems/coin-change-ii/' }
  ],
  inputHint: '第一行整数 k（硬币种类数），第二行 k 个互不相同的正整数面额，第三行整数 amount（0 <= amount <= 30）。输出最少硬币枚数（凑不出输出 -1）。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int k;
    cin >> k;
    vector<int> coins(k);
    for (int i = 0; i < k; i++) cin >> coins[i];
    int amount;
    cin >> amount;
@@init|    vector<int> dp(amount + 1, amount + 1);
@@base|    dp[0] = 0;
@@loop|    for (int a = 1; a <= amount; a++) {
@@inner|        for (int c : coins) {
@@cand|            if (a >= c) {
@@write|                dp[a] = min(dp[a], dp[a - c] + 1);
            }
        }
    }
@@out|    cout << (dp[amount] > amount ? -1 : dp[amount]) << "\\n";
    return 0;
}
`,
    py: `
import sys

data = list(map(int, sys.stdin.read().split()))
k = data[0]
coins = data[1:1 + k]
amount = data[1 + k]
@@init|dp = [amount + 1] * (amount + 1)
@@base|dp[0] = 0
@@loop|for a in range(1, amount + 1):
@@inner|    for c in coins:
@@cand|        if a >= c:
@@write|            dp[a] = min(dp[a], dp[a - c] + 1)
@@out|print(dp[amount] if dp[amount] <= amount else -1)
`
  },
  presets: [
    { label: '经典面额凑 11', stdin: '3\n1 2 5\n11\n', expected: '3' },
    { label: '奇数面额凑不出返回 -1', stdin: '2\n2 4\n7\n', expected: '-1' },
    { label: '多种凑法平局取最少枚数', stdin: '3\n2 3 5\n6\n', expected: '2' }
  ],
  run(stdin) {
    const nums = ints(stdin)
    const k = Math.max(1, nums[0] ?? 1)
    const coins = Array.from({ length: k }, (_, i) => nums[1 + i] ?? 1)
    const amount = nums[1 + k] ?? 0
    const INF = amount + 1
    const t = new Tracer()
    const dp: number[] = new Array(amount + 1).fill(INF)
    const dpView = (curA: number, src: number, bestSrc: number): View =>
      arr('dp[a]：凑出金额 a 的最少硬币数（∞ 为不可达哨兵）', dp.map((v, i) => {
        if (i === curA) return cell(v === INF ? '∞' : v, 'active', undefined, `a=${i}`)
        if (i === src) return cell(v === INF ? '∞' : v, 'compare', undefined, `a-c=${i}`)
        if (i === bestSrc && src < 0) return cell(v === INF ? '∞' : v, 'good')
        return cell(v === INF ? '∞' : v)
      }), {
        pointers: curA >= 0 && curA <= amount ? [{ label: `a=${curA}`, at: curA, tone: 'red' }] : [],
        caption: `dp 已填满所有 0..amount 初始哨兵 ${INF}（amount+1），图中用 ∞ 直观显示不可达；当前正在结算指针 a，compare 格为 a-c 来源。`
      })
    const coinStrip = (cCur: number, tone: Tone = 'active'): View =>
      strip('硬币面额列表 coins（每枚可无限用）', coins.map((c, i) => ({ label: `${c}`, sub: `面额`, s: c === cCur ? tone : 'normal' })), {
        caption: `当前考察硬币面额 c=${cCur || '—'}`
      })

    t.push('init', `初始化 dp 长度 amount+1=${amount + 1}，全部设为哨兵 amount+1 = ${INF}（代表暂时不可达，图中画成 ∞）。`, [dpView(-1, -1, -1), coinStrip(-1)], { vars: { amount, INF }, phase: '初始化' })
    dp[0] = 0
    t.push('base', `基例 dp[0] = 0：凑出金额 0 不需要任何硬币。`, [dpView(0, -1, 0), coinStrip(-1)], { vars: { dp0: 0 }, phase: '基例' })

    for (let a = 1; a <= amount; a++) {
      t.push('loop', `开始结算金额 a=${a}，依次尝试把每种硬币 c 作为“最后一枚硬币”。`, [dpView(a, -1, -1), coinStrip(-1)], { vars: { a, cur: dp[a] }, phase: '枚举金额' })
      let bestSrc = -1
      for (const c of coins) {
        if (a < c) {
          t.push('cand', `硬币 c=${c} > 当前金额 a=${a}，装不下这枚硬币（对应代码 if (a >= c) 不成立），跳过。`, [dpView(a, -1, bestSrc), coinStrip(c, 'muted')], {
            vars: { a, c, skip: true }
          })
          continue
        }
        const oldVal = dp[a]
        const cand = dp[a - c] + 1
        const canUse = dp[a - c] < INF
        t.push('cand', `最后一枚选 c=${c}：来源 dp[${a - c}]=${canUse ? dp[a - c] : '∞(不可达)'}（代码值 ${dp[a - c]}），加这枚硬币候选 cand = ${dp[a - c]}+1 = ${cand}；当前 dp[${a}]=${oldVal}。${canUse && cand < oldVal ? `候选 ${cand} < ${oldVal}，更优！` : '未优于当前最优，min 不变。'}`, [
          dpView(a, a - c, bestSrc),
          coinStrip(c, canUse ? 'active' : 'bad')
        ], { vars: { a, c, cand, cur: oldVal, cond: a >= c }, phase: '候选评估' })
        if (cand < dp[a]) {
          dp[a] = cand
          bestSrc = a - c
          t.push('write', `写入 dp[${a}] = min(${oldVal}, ${cand}) = ${dp[a]}（对应方案：先用 ${dp[a] - 1} 枚凑出 ${a - c}，再加 1 枚面额 ${c}）。`, [
            dpView(a, -1, bestSrc),
            coinStrip(c, 'good')
          ], { vars: { a, dp_a: dp[a], usedC: c }, phase: '转移写入' })
        }
      }
    }

    const ans = dp[amount] > amount ? -1 : dp[amount]
    return t.done('out', String(ans), [
      arr('最终 dp 表（∞ 为不可达）', dp.map((v, i) => cell(v === INF ? '∞' : v, i === amount ? 'good' : 'normal')), {
        caption: `dp[${amount}] 代码值 = ${dp[amount]}，${dp[amount] > amount ? `大于 amount=${amount}，判定不可达输出 -1` : `<= amount，直接作为最少枚数`}`
      }),
      coinStrip(-1)
    ], `dp[${amount}] = ${dp[amount]}（哨兵 ${INF}），因此输出 ${ans}。${ans >= 0 ? `凑出 ${amount} 最少需要 ${ans} 枚硬币。` : `现有面额无法凑出金额 ${amount}。`}`)
  }
}

// 7. 编辑距离
const editDistance: Algorithm = {
  ...catalogItem('edit-distance'),
  idea: '把 dp[i][j] 定义为“把 s1 的前 i 个字符变成 s2 的前 j 个字符所需的最少操作数”。看两个前缀的最后一个字符 s1[i-1] 与 s2[j-1]：相等则无需操作，继承 dp[i-1][j-1]；不等则花 1 次替换继承 dp[i-1][j-1]，或者花 1 次删除/插入分别来自上方 dp[i-1][j] 与左方 dp[i][j-1]，三者取最小。额外第 0 行、第 0 列对应空串，天然解决空串初始化。',
  pattern: '前缀二维 DP：相等斜走不花钱，不等 min(删:上+1, 插:左+1, 替:斜+1)。',
  invariant: 'dp[i][j] 在填完后恒等于 s1[0..i-1] 转换为 s2[0..j-1] 的最少编辑距离；第一行 dp[0][j]=j、第一列 dp[i][0]=i。',
  pitfalls: [
    '必须留第 0 行第 0 列表示空串并初始化 0..n、0..m，直接从 dp[0][0]=0 填非空前缀会漏掉删除/插入整串的边界。',
    '三个来源坐标别记混：删除 s1 当前字符对应上方 (i-1,j)，插入 s2 当前字符对应左方 (i,j-1)，替换/匹配对应斜角 (i-1,j-1)。',
    'i、j 是前缀长度（从 1 开始），而字符串下标 s1[i-1]、s2[j-1] 从 0 开始，注意差 1 偏移。'
  ],
  problems: [
    { title: 'LeetCode 72. 编辑距离', url: 'https://leetcode.cn/problems/edit-distance/' },
    { title: 'LeetCode 1143. 最长公共子序列', url: 'https://leetcode.cn/problems/longest-common-subsequence/' },
    { title: 'LeetCode 583. 两个字符串的删除操作', url: 'https://leetcode.cn/problems/delete-operation-for-two-strings/' }
  ],
  inputHint: '两行非空字符串 s1 和 s2（不含空格，长度 <= 12），求把 s1 变成 s2 的最少编辑次数（增/删/替各算 1 次），输出一个整数。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    string s1, s2;
    cin >> s1 >> s2;
    int m = s1.size(), n = s2.size();
@@init|    vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));
@@baseR|    for (int j = 0; j <= n; j++) dp[0][j] = j;
@@baseC|    for (int i = 0; i <= m; i++) dp[i][0] = i;
@@loop|    for (int i = 1; i <= m; i++) {
@@inner|        for (int j = 1; j <= n; j++) {
@@cost|            int cost = s1[i - 1] == s2[j - 1] ? 0 : 1;
@@write|            dp[i][j] = min({dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost});
        }
    }
@@out|    cout << dp[m][n] << "\\n";
    return 0;
}
`,
    py: `
import sys

data = sys.stdin.read().split()
s1, s2 = data[0], data[1]
m, n = len(s1), len(s2)
@@init|dp = [[0] * (n + 1) for _ in range(m + 1)]
@@baseR|for j in range(n + 1): dp[0][j] = j
@@baseC|for i in range(m + 1): dp[i][0] = i
@@loop|for i in range(1, m + 1):
@@inner|    for j in range(1, n + 1):
@@cost|        cost = 0 if s1[i - 1] == s2[j - 1] else 1
@@write|        dp[i][j] = min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
@@out|print(dp[m][n])
`
  },
  presets: [
    { label: 'LeetCode 经典 intention → execution', stdin: 'intention\nexecution\n', expected: '5' },
    { label: '单字符扩成多字符（纯插入）', stdin: 'a\nabc\n', expected: '2' },
    { label: '两串完全相同（0 次操作）', stdin: 'abc\nabc\n', expected: '0' }
  ],
  run(stdin) {
    const lines = stdin.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    const s1 = lines[0] ?? '', s2 = lines[1] ?? ''
    const m = s1.length, n = s2.length
    const t = new Tracer()
    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(-1))
    const pathSet = new Set<string>()

    // 格子含表头偏移：cells[r+1][c+1] = dp[r][c]，第 0 行/列展示字符串字符标签
    const dpGrid = (iCur: number, jCur: number, marks: Record<string, Tone> = {}, cap = ''): View => {
      const cells: Cell[][] = []
      const headRow: Cell[] = [cell('ε', 'muted')]
      for (let j = 0; j < n; j++) headRow.push(cell(s2[j], iCur >= 1 && iCur <= m && (j + 1 === jCur || marks[`h${j}`]) ? 'active' : 'muted'))
      cells.push(headRow)
      for (let r = 0; r <= m; r++) {
        const row: Cell[] = [cell(r === 0 ? 'ε' : s1[r - 1], 'muted')]
        for (let c = 0; c <= n; c++) {
          let tone: Tone = 'normal'
          if (marks[`${r},${c}`]) tone = marks[`${r},${c}`]
          else if (pathSet.has(`${r},${c}`)) tone = 'path'
          else if (r === iCur && c === jCur) tone = 'active'
          row.push(dp[r][c] === -1 ? cell('·', 'muted') : cell(dp[r][c], tone))
        }
        cells.push(row)
      }
      const pointers = iCur >= 0 && jCur >= 0 ? [{ r: iCur + 1, c: jCur + 1, label: `(${iCur},${jCur})`, tone: 'red' as const }] : []
      return grid(`dp[i][j] 矩阵（外圈首行/首列为 s2/s1 字符标签）`, cells, {
        pointers,
        caption: `下标映射：单元格 (r,c) 对应 dp[r][c]（网格里位于第 r+1 行第 c+1 格）。第 i 行 ↔ s1 前 i 个字符${iCur >= 1 && jCur >= 1 ? `（当前比较 s1[${iCur - 1}] 与 s2[${jCur - 1}]）` : ''}，列同理。${cap}`
      })
    }
    const strStrip = (iCur: number, jCur: number): View =>
      strip('当前比较的字符位置', [
        { label: `s1 第 ${iCur} 个 = ${iCur >= 1 && iCur <= m ? s1[iCur - 1] : '—'}`, s: 'active' },
        { label: `s2 第 ${jCur} 个 = ${jCur >= 1 && jCur <= n ? s2[jCur - 1] : '—'}`, s: 'window' }
      ], { caption: `s1="${s1}"（长 ${m}），s2="${s2}"（长 ${n}）；绿 path 格 = 最终回溯路径。` })

    t.push('init', `创建 (m+1)×(n+1) = ${m + 1}×${n + 1} 矩阵 dp。行 i 对应 s1 的前 i 个字符，列 j 对应 s2 的前 j 个字符。`, [dpGrid(-1, -1), strStrip(0, 0)], { vars: { m, n }, phase: '初始化' })
    for (let j = 0; j <= n; j++) dp[0][j] = j
    t.push('baseR', `空串 s1（i=0）变成 s2 的前 j 个字符只能插入 j 次：第 0 行 dp[0][j] = j，即 [${dp[0].join(', ')}]。`, [dpGrid(0, n, {}, '首行基例完成。'), strStrip(0, n)], { vars: { row: 0 }, phase: '基例' })
    for (let i = 0; i <= m; i++) dp[i][0] = i
    t.push('baseC', `s1 的前 i 个字符变成空串只能删除 i 次：第 0 列 dp[i][0] = i，即 [${dp.map((r) => r[0]).join(', ')}]。`, [dpGrid(m, 0, {}, '首列基例完成。'), strStrip(m, 0)], { vars: { col: 0 }, phase: '基例' })

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const eq = s1[i - 1] === s2[j - 1]
        const cost = eq ? 0 : 1
        t.push('cost', `比较 s1[${i - 1}]='${s1[i - 1]}' 与 s2[${j - 1}]='${s2[j - 1]}'：${eq ? '字符相等' : '字符不等'}，cost=${cost}。三个来源：上方 dp[${i - 1}][${j}]=${dp[i - 1][j]}（删 s1 字符），左方 dp[${i}][${j - 1}]=${dp[i][j - 1]}（插 s2 字符），斜角 dp[${i - 1}][${j - 1}]=${dp[i - 1][j - 1]}（匹配或替换）。`, [
          dpGrid(i, j, { [`${i - 1},${j}`]: 'compare', [`${i},${j - 1}`]: 'window', [`${i - 1},${j - 1}`]: 'path' }, 'compare 蓝 = 删除来源(上)，window 绿 = 插入来源(左)，path 紫 = 对角来源。'),
          strStrip(i, j)
        ], { vars: { i, j, cost }, phase: '来源比较' })
        const del = dp[i - 1][j] + 1, ins = dp[i][j - 1] + 1, sub = dp[i - 1][j - 1] + cost
        dp[i][j] = Math.min(del, ins, sub)
        t.push('write', `dp[${i}][${j}] = min(删=${dp[i - 1][j]}+1=${del}, 插=${dp[i][j - 1]}+1=${ins}, ${eq ? `匹配` : `替`}=${dp[i - 1][j - 1]}+${cost}=${sub}) = ${dp[i][j]}。`, [
          dpGrid(i, j, { [`${i},${j}`]: 'good' }),
          strStrip(i, j)
        ], { vars: { i, j, val: dp[i][j] }, phase: '转移写入' })
      }
    }

    // 回溯最优操作路径
    let bi = m, bj = n
    const ops: string[] = []
    while (bi > 0 || bj > 0) {
      pathSet.add(`${bi},${bj}`)
      if (bi > 0 && bj > 0) {
        const cost = s1[bi - 1] === s2[bj - 1] ? 0 : 1
        if (dp[bi][bj] === dp[bi - 1][bj - 1] + cost) {
          ops.unshift(cost === 0 ? `保留'${s1[bi - 1]}'` : `替换 '${s1[bi - 1]}'→'${s2[bj - 1]}'`)
          t.push('out', `回溯到 (${bi},${bj})：dp=${dp[bi][bj]} 来自对角 dp[${bi - 1}][${bj - 1}]+${cost}=${dp[bi - 1][bj - 1] + cost}，执行“${ops[0]}”，沿紫色 path 格向左上走。`, [
            dpGrid(bi, bj, { [`${bi},${bj}`]: 'good' }, 'path 色格为已确认的最优路径。'),
            strip('已回溯出的操作（从尾到头）', ops.map((o) => ({ label: o, s: 'good' })), { caption: `累计操作（不含保留）将不超过 ${dp[m][n]} 次` })
          ], { vars: { i: bi, j: bj }, phase: '路径回溯' })
          bi--; bj--
          continue
        }
      }
      if (bi > 0 && dp[bi][bj] === dp[bi - 1][bj] + 1) {
        ops.unshift(`删除'${s1[bi - 1]}'`)
        t.push('out', `回溯到 (${bi},${bj})：与上方相等代价差 1（${dp[bi - 1][bj]}+1=${dp[bi - 1][bj] + 1}），对应“删除'${s1[bi - 1]}'”，向上走。`, [dpGrid(bi, bj, { [`${bi},${bj}`]: 'good' }), strStrip(bi, bj)], { vars: { i: bi, j: bj }, phase: '路径回溯' })
        bi--
      } else {
        ops.unshift(`插入'${s2[bj - 1]}'`)
        t.push('out', `回溯到 (${bi},${bj})：与左方相等代价差 1（${dp[bi][bj - 1]}+1=${dp[bi][bj - 1] + 1}），对应“插入'${s2[bj - 1]}'”，向左走。`, [dpGrid(bi, bj, { [`${bi},${bj}`]: 'good' }), strStrip(bi, bj)], { vars: { i: bi, j: bj }, phase: '路径回溯' })
        bj--
      }
    }
    pathSet.add('0,0')
    const realOps = ops.filter((o) => !o.startsWith('保留'))
    return t.done('out', String(dp[m][n]), [
      dpGrid(m, n, { [`${m},${n}`]: 'done' }, '紫色 path 连成完整最优路径。'),
      strip('一组最优编辑脚本（正序）', realOps.length ? realOps.map((o) => ({ label: o, s: 'good' })) : [{ label: '无需任何编辑', s: 'good' }], { caption: `共 ${realOps.length} 次实际操作` })
    ], `编辑距离 dp[${m}][${n}] = ${dp[m][n]}。一组最优方案共 ${realOps.length} 步：${realOps.join('，') || '两串本来就相同，无需操作'}。`)
  }
}

// 8. 最长公共子序列
const lcs: Algorithm = {
  ...catalogItem('lcs'),
  idea: 'dp[i][j] 表示 s1 的前 i 个字符与 s2 的前 j 个字符的最长公共子序列（LCS）长度。若两个前缀末尾字符相等，它们就能配成一对，答案为 dp[i-1][j-1]+1；若不等，这个末尾匹配要么不用 s1 的末尾，要么不用 s2 的末尾，于是取 max(dp[i-1][j], dp[i][j-1])。多出来的第 0 行第 0 列全为 0，代表空串与任何串的公共子序列长度为 0。',
  pattern: '末尾相等斜角 +1，末尾不等左右取 max：dp[i][j] 比前缀长短。',
  invariant: '填完 (i,j) 后，dp[i][j] = LCS(s1[0..i-1], s2[0..j-1]) 的长度；第 0 行与第 0 列全为 0。',
  pitfalls: [
    '相等时只用 dp[i-1][j-1]+1，不要再和左右取 max（数学上它一定不劣于左右，多取只会掩盖配对结构，回溯也会出错）。',
    '子序列不要求连续，回溯时不等向左或向上跳都合法，但不能直接跨行跨列连续取字符。',
    'dp[m][n] 是长度不是字符串；要输出具体序列需从右下角回溯并在字符相等时收集字符再反转。'
  ],
  problems: [
    { title: 'LeetCode 1143. 最长公共子序列', url: 'https://leetcode.cn/problems/longest-common-subsequence/' },
    { title: 'LeetCode 72. 编辑距离', url: 'https://leetcode.cn/problems/edit-distance/' },
    { title: 'LeetCode 1035. 不相交的线', url: 'https://leetcode.cn/problems/uncrossed-lines/' }
  ],
  inputHint: '两行非空字符串 s1 和 s2（不含空格，长度 <= 12），输出它们最长公共子序列的长度（整数）。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    string s1, s2;
    cin >> s1 >> s2;
    int m = s1.size(), n = s2.size();
@@init|    vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));
@@loop|    for (int i = 1; i <= m; i++) {
@@inner|        for (int j = 1; j <= n; j++) {
@@match|            if (s1[i - 1] == s2[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
@@diff|            else dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
        }
    }
@@out|    cout << dp[m][n] << "\\n";
    return 0;
}
`,
    py: `
import sys

data = sys.stdin.read().split()
s1, s2 = data[0], data[1]
m, n = len(s1), len(s2)
@@init|dp = [[0] * (n + 1) for _ in range(m + 1)]
@@loop|for i in range(1, m + 1):
@@inner|    for j in range(1, n + 1):
@@match|        if s1[i - 1] == s2[j - 1]: dp[i][j] = dp[i - 1][j - 1] + 1
@@diff|        else: dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
@@out|print(dp[m][n])
`
  },
  presets: [
    { label: '经典 abcde 与 ace', stdin: 'abcde\nace\n', expected: '3' },
    { label: '完全无公共字符平局', stdin: 'abc\ndef\n', expected: '0' },
    { label: '含重复字符多分支', stdin: 'aggtab\ngxtxayb\n', expected: '4' }
  ],
  run(stdin) {
    const lines = stdin.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    const s1 = lines[0] ?? '', s2 = lines[1] ?? ''
    const m = s1.length, n = s2.length
    const t = new Tracer()
    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
    const filled = (r: number, c: number) => r === 0 || c === 0 || filledMark.has(`${r},${c}`)
    const filledMark = new Set<string>()
    const pathSet = new Set<string>()

    const gridView = (iCur: number, jCur: number, marks: Record<string, Tone> = {}, cap = ''): View => {
      const cells: Cell[][] = [[cell('ε', 'muted'), ...s2.split('').map((ch) => cell(ch, 'muted'))]]
      for (let r = 0; r <= m; r++) {
        const row: Cell[] = [cell(r === 0 ? 'ε' : s1[r - 1], 'muted')]
        for (let c = 0; c <= n; c++) {
          const tone = marks[`${r},${c}`] ?? (pathSet.has(`${r},${c}`) ? 'path' : r === iCur && c === jCur ? 'active' : 'normal')
          row.push(filled(r, c) ? cell(dp[r][c], tone) : cell('·', 'muted'))
        }
        cells.push(row)
      }
      return grid('LCS dp 表（首行/首列标注对应字符）', cells, {
        pointers: iCur >= 1 && jCur >= 1 ? [{ r: iCur + 1, c: jCur + 1, label: `(${iCur},${jCur})`, tone: 'red' }] : [],
        caption: `第 r 行（含表头后第 r+1 行）对应 s1 前缀长 r（当前字符 s1[r-1]），列同理。compare=斜角，window/compare 左右=不等时的两个来源。${cap}`
      })
    }
    const chStrip = (i: number, j: number): View =>
      strip('末尾字符对照', [
        { label: `s1[${i - 1}]='${s1[i - 1]}'`, s: 'active' },
        { label: `s2[${j - 1}]='${s2[j - 1]}'`, s: i > 0 && j > 0 && s1[i - 1] === s2[j - 1] ? 'good' : 'window' }
      ], { caption: `s1="${s1}"，s2="${s2}"` })

    t.push('init', `初始化 (m+1)×(n+1) 全 0 矩阵，第 0 行和第 0 列代表空串前缀，公共子序列长度恒为 0（后续只填 i>=1, j>=1 的格子）。`, [gridView(-1, -1), strip('字符串', [{ label: s1 }, { label: s2 }])], { vars: { m, n }, phase: '初始化' })

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (s1[i - 1] === s2[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1] + 1
          filledMark.add(`${i},${j}`)
          t.push('match', `s1[${i - 1}]='${s1[i - 1]}' == s2[${j - 1}]='${s2[j - 1]}'，配对成功！dp[${i}][${j}] = dp[${i - 1}][${j - 1}] + 1 = ${dp[i - 1][j - 1]} + 1 = ${dp[i][j]}。`, [
            gridView(i, j, { [`${i},${j}`]: 'good', [`${i - 1},${j - 1}`]: 'compare' }),
            chStrip(i, j)
          ], { vars: { i, j, val: dp[i][j] }, phase: '相等配对' })
        } else {
          const up = dp[i - 1][j], left = dp[i][j - 1]
          dp[i][j] = Math.max(up, left)
          filledMark.add(`${i},${j}`)
          t.push('diff', `s1[${i - 1}]='${s1[i - 1]}' != s2[${j - 1}]='${s2[j - 1]}'，末尾无法配对：dp[${i}][${j}] = max(上 dp[${i - 1}][${j}]=${up}, 左 dp[${i}][${j - 1}]=${left}) = ${dp[i][j]}。`, [
            gridView(i, j, { [`${i - 1},${j}`]: 'window', [`${i},${j - 1}`]: 'compare', [`${i},${j}`]: 'active' }),
            chStrip(i, j)
          ], { vars: { i, j, up, left, val: dp[i][j] }, phase: '不等比较' })
        }
      }
    }

    let bi = m, bj = n
    const chars: string[] = []
    const idxInfo: string[] = []
    pathSet.add(`${m},${n}`)
    while (bi > 0 && bj > 0) {
      if (s1[bi - 1] === s2[bj - 1]) {
        chars.unshift(s1[bi - 1])
        idxInfo.unshift(`s1[${bi - 1}]与s2[${bj - 1}]配'${s1[bi - 1]}'`)
        pathSet.add(`${bi},${bj}`)
        t.push('out', `回溯 (${bi},${bj})：两字符相等（都是 '${s1[bi - 1]}'），收下这个公共字符，沿斜角跳到 (${bi - 1},${bj - 1})。`, [gridView(bi, bj, { [`${bi},${bj}`]: 'good' }), chStrip(bi, bj)], { vars: { i: bi, j: bj }, phase: '路径回溯' })
        bi--; bj--
      } else {
        const goUp = dp[bi - 1][bj] >= dp[bi][bj - 1]
        pathSet.add(`${bi},${bj}`)
        t.push('out', `回溯 (${bi},${bj})：字符不等，比较上 ${dp[bi - 1][bj]} 与左 ${dp[bi][bj - 1]}，往${goUp ? '上' : '左'}走到 (${goUp ? bi - 1 : bi},${goUp ? bj : bj - 1}) 继续找公共字符。`, [gridView(bi, bj, { [`${bi},${bj}`]: 'good' }), chStrip(bi, bj)], { vars: { i: bi, j: bj }, phase: '路径回溯' })
        if (goUp) bi--; else bj--
      }
    }
    pathSet.add('0,0')
    const lcsStr = chars.join('')
    return t.done('out', String(dp[m][n]), [
      gridView(m, n, { [`${m},${n}`]: 'done' }, '紫色 path 为一条完整回溯路径。'),
      strip('回溯得到的 LCS 字符', lcsStr.split('').map((ch) => ({ label: ch, s: 'good' })), { caption: `序列 = "${lcsStr}"，长度 = ${lcsStr.length}` })
    ], `最长公共子序列长度 dp[${m}][${n}] = ${dp[m][n]}；从右下角沿 path 回溯拼出的具体子序列之一为 "${lcsStr}"（${idxInfo.join(' → ')}）。程序输出整数 ${dp[m][n]}。`)
  }
}

// 9. 网格不同路径
const uniquePaths: Algorithm = {
  ...catalogItem('unique-paths'),
  idea: '机器人每一步只能向右或向下走，所以到达格子 (r, c) 的最后一步要么从上方 (r-1, c) 下来，要么从左方 (r, c-1) 过来，这两类路径互不重叠，直接相加就是方案总数。第一行只能一路向右、第一列只能一路向下，因此边界全为 1，内部按行从左到右累加即可。',
  pattern: '只能从上/左来：边界全 1，dp[r][c] = dp[r-1][c] + dp[r][c-1]。',
  invariant: '填完 (r, c) 时，dp[r][c] 等于从左上角 (0,0) 走到格子 (r,c) 的所有合法路径条数。',
  pitfalls: [
    '第一行和第一列必须先初始化为 1（若全填 0 会让内部全变成 0）。',
    '只累加正上 (r-1,c) 与正左 (r,c-1)，不是左上斜角，也不是右方下方。',
    'm 是行数（纵向 r 范围 0..m-1），n 是列数（横向 c 范围 0..n-1），输出 dp[m-1][n-1]。'
  ],
  problems: [
    { title: 'LeetCode 62. 不同路径', url: 'https://leetcode.cn/problems/unique-paths/' },
    { title: 'LeetCode 63. 不同路径 II', url: 'https://leetcode.cn/problems/unique-paths-ii/' },
    { title: 'LeetCode 64. 最小路径和', url: 'https://leetcode.cn/problems/minimum-path-sum/' }
  ],
  inputHint: '一行两个正整数 m n（1 <= m,n <= 10），分别表示网格行数与列数，输出从左上角到右下角的不同路径数整数。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int m, n;
    cin >> m >> n;
@@init|    vector<vector<int>> dp(m, vector<int>(n, 0));
@@base|    for (int r = 0; r < m; r++) dp[r][0] = 1;
@@base2|    for (int c = 0; c < n; c++) dp[0][c] = 1;
@@loop|    for (int r = 1; r < m; r++) {
@@inner|        for (int c = 1; c < n; c++) {
@@write|            dp[r][c] = dp[r - 1][c] + dp[r][c - 1];
        }
    }
@@out|    cout << dp[m - 1][n - 1] << "\\n";
    return 0;
}
`,
    py: `
import sys

m, n = map(int, sys.stdin.read().split())
@@init|dp = [[0] * n for _ in range(m)]
@@base|for r in range(m): dp[r][0] = 1
@@base2|for c in range(n): dp[0][c] = 1
@@loop|for r in range(1, m):
@@inner|    for c in range(1, n):
@@write|        dp[r][c] = dp[r - 1][c] + dp[r][c - 1]
@@out|print(dp[m - 1][n - 1])
`
  },
  presets: [
    { label: 'LeetCode 经典 3×7 网格', stdin: '3 7\n', expected: '28' },
    { label: '单行 1×5 边界', stdin: '1 5\n', expected: '1' },
    { label: '对称 3×3 小网格', stdin: '3 3\n', expected: '6' }
  ],
  run(stdin) {
    const [m0, n0] = ints(stdin)
    const m = Math.max(1, m0 ?? 1), n = Math.max(1, n0 ?? 1)
    const t = new Tracer()
    const dp: number[][] = Array.from({ length: m }, () => new Array(n).fill(-1))
    const path: [number, number][] = []
    const dpGrid = (rCur: number, cCur: number, marks: Record<string, Tone> = {}, showPath = false): View =>
      grid(`路径计数 dp 网格（行 r=0..${m - 1}，列 c=0..${n - 1}）`, dp.map((row, r) =>
        row.map((v, c) => cell(v === -1 ? '·' : v, marks[`${r},${c}`] ?? (r === rCur && c === cCur ? 'active' : 'normal')))
      ), {
        pointers: rCur >= 0 ? [{ r: rCur, c: Math.max(0, cCur), label: `(${rCur},${cCur})`, tone: 'red' }] : [],
        ...(showPath ? { path } : {}),
        caption: 'compare = 上方来源 (r-1,c)，window = 左方来源 (r,c-1)；两来源之和即本格方案数。'
      })

    t.push('init', `创建 ${m}×${n} 网格 dp（代码全 0 起步，图中 · 表示尚未写入非边界值）。`, [dpGrid(-1, -1)], { vars: { m, n }, phase: '初始化' })
    for (let r = 0; r < m; r++) dp[r][0] = 1
    t.push('base', `第一列 dp[0][0]..dp[${m - 1}][0] 只能一路向下，全部设为 1。`, [dpGrid(-1, -1, Object.fromEntries(Array.from({ length: m }, (_, r) => [`${r},0`, 'good'])))], { vars: { col: 0 }, phase: '基例' })
    for (let c = 0; c < n; c++) dp[0][c] = 1
    t.push('base2', `第一行 dp[0][0..${n - 1}] 只能一路向右，全部设为 1。`, [dpGrid(0, n - 1, Object.fromEntries(Array.from({ length: n }, (_, c) => [`0,${c}`, 'good'])))], { vars: { row: 0 }, phase: '基例' })

    for (let r = 1; r < m; r++) {
      t.push('loop', `进入第 r=${r} 行（从 c=1 开始向右填）。`, [dpGrid(r, 1)], { vars: { r }, phase: '行循环' })
      for (let c = 1; c < n; c++) {
        const up = dp[r - 1][c], left = dp[r][c - 1]
        dp[r][c] = up + left
        t.push('write', `dp[${r}][${c}] = 上方 dp[${r - 1}][${c}]=${up} + 左方 dp[${r}][${c - 1}]=${left} = ${dp[r][c]}。到 (${r},${c}) 共有 ${dp[r][c]} 条路径。`, [
          dpGrid(r, c, { [`${r - 1},${c}`]: 'compare', [`${r},${c - 1}`]: 'window', [`${r},${c}`]: 'good' })
        ], { vars: { r, c, up, left, val: dp[r][c] }, phase: '累加来源' })
      }
    }

    // 回溯一条具体路径
    let pr = m - 1, pc = n - 1
    path.push([pr, pc])
    while (pr > 0 || pc > 0) {
      if (pr > 0 && (pc === 0 || dp[pr - 1][pc] >= 1)) pr--
      else pc--
      path.unshift([pr, pc])
    }
    return t.done('out', String(dp[m - 1][n - 1]), [
      dpGrid(m - 1, n - 1, { [`${m - 1},${n - 1}`]: 'good' }, true),
      arr('网格参数', [cell(`行数 m=${m}`), cell(`列数 n=${n}`), cell(`终点方案数=${dp[m - 1][n - 1]}`, 'good')], { caption: '图上橙线路径只是从右下角回溯出的一条代表路径，所有路径总数为 dp 值。' })
    ], `从 (0,0) 到 (${m - 1},${n - 1}) 的不同路径总数为 dp[${m - 1}][${n - 1}] = ${dp[m - 1][n - 1]}。图中 path 连线展示其中一条回溯路径：${path.map(([r, c]) => `(${r},${c})`).join(' → ')}。`)
  }
}

// 10. 股票状态机 DP（含冷冻期）
const stockCooldown: Algorithm = {
  ...catalogItem('stock-cooldown'),
  idea: '每天收盘后账户只处于三种互斥状态之一：持有股票 hold、空仓且明天能买 cash、刚卖出而明天处于冷冻期 cool（明天不能买）。第 i 天要持有，只能“昨天持有今天不动”或“昨天可买状态今天买入”；今天卖出只能来自昨天持有；而昨天的冷冻期今天结束，若没买股就恢复成可买状态。代码用三个标量每天滚动一次即 O(1) 空间。',
  pattern: '三态机：hold←max(hold, cash-p)，cool←hold+p（卖出），cash←max(cash, cool)（解冻）。',
  invariant: '处理完第 i 天后，hold/cash/cool 分别等于第 i 天收盘后“持股”“空仓且明天可买”“空仓但明天冷冻不可买”三种状态下的最大累计收益；初始未开始前一天 cash=0、其余为负无穷哨兵。',
  pitfalls: [
    '三个新值 nh、nc、ns 必须全部先算完再一起覆盖旧变量（或按代码顺序用临时变量），否则同一天内会互相污染。',
    '买入只能从昨天的 cash（非冷冻可买态）出发，不能从 cool 买入，否则违反“卖出后冷却一天”规则。',
    '最后答案取 max(hold, cash, cool) 或直接看最终结算最优值：最后一天可能刚好卖出处于 cool，不能漏掉。'
  ],
  problems: [
    { title: 'LeetCode 309. 最佳买卖股票时机含冷冻期', url: 'https://leetcode.cn/problems/best-time-to-buy-and-sell-stock-with-cooldown/' },
    { title: 'LeetCode 122. 买卖股票的最佳时机 II', url: 'https://leetcode.cn/problems/best-time-to-buy-and-sell-stock-ii/' },
    { title: 'LeetCode 714. 买卖股票的最佳时机含手续费', url: 'https://leetcode.cn/problems/best-time-to-buy-and-sell-stock-with-transaction-fee/' }
  ],
  inputHint: '第一行整数 n（1 <= n <= 30），第二行 n 个非负整数价格 p[0..n-1]，求含一天冷冻期的最大收益整数。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> p(n);
    for (int i = 0; i < n; i++) cin >> p[i];
@@init|    int hold = -1000000, cash = 0, cool = -1000000;
@@loop|    for (int i = 0; i < n; i++) {
@@hold|        int nh = max(hold, cash - p[i]);
@@cool|        int nc = hold + p[i];
@@cash|        int ns = max(cash, cool);
@@write|        hold = nh; cool = nc; cash = ns;
    }
@@out|    cout << max({hold, cash, cool}) << "\\n";
    return 0;
}
`,
    py: `
import sys

data = list(map(int, sys.stdin.read().split()))
n, p = data[0], data[1:]
@@init|hold, cash, cool = -1000000, 0, -1000000
@@loop|for i in range(n):
@@hold|    nh = max(hold, cash - p[i])
@@cool|    nc = hold + p[i]
@@cash|    ns = max(cash, cool)
@@write|    hold, cool, cash = nh, nc, ns
@@out|print(max(hold, cash, cool))
`
  },
  presets: [
    { label: 'LeetCode 经典含冷冻序列', stdin: '5\n1 2 3 0 2\n', expected: '3' },
    { label: '只有一天边界收益 0', stdin: '1\n5\n', expected: '0' },
    { label: '多波段震荡验证冷冻约束', stdin: '6\n2 4 1 5 3 6\n', expected: '5' }
  ],
  run(stdin) {
    const nums = ints(stdin)
    const n = Math.max(1, nums[0] ?? 1)
    const p = Array.from({ length: n }, (_, i) => nums[i + 1] ?? 0)
    const NEG = -1000000
    let hold = NEG, cash = 0, cool = NEG
    const t = new Tracer()
    // gridVals 存三行字符串展示：未到的列显示 ·
    const cellsState: (string | number)[][] = [
      new Array(n).fill('·'),
      new Array(n).fill('·'),
      new Array(n).fill('·')
    ]
    const fmtVal = (v: number) => (v <= NEG / 10 ? '-∞' : v)

    const stateGrid = (iCur: number, tones: Record<string, Tone> = {}): View => {
      const names = ['hold', 'cash', 'cool']
      const cells: Cell[][] = cellsState.map((row, r) =>
        row.map((v, c) => cell(v, tones[`${r},${c}`] ?? (c === iCur ? 'active' : 'normal'), undefined, c === iCur && v !== '·' ? names[r] : undefined))
      )
      return grid('3×n 状态机矩阵（列=第几天，三行分别是 hold / cash / cool）', cells, {
        pointers: iCur >= 0 && iCur < n ? [{ r: 0, c: iCur, label: `day ${iCur}`, tone: 'red' }] : [],
        caption: `行0=hold（持有股票），行1=cash（不持股且明天可买），行2=cool（刚卖出、明天冷冻不可买）；-∞ 代表代码哨兵 -1000000（不可能状态），单元格 (r,c) 对应第 r 状态在第 c 天的值。`
      })
    }
    const priceArr = (iCur: number): View =>
      arr('每日价格 p', p.map((v, i) => cell(v, i === iCur ? 'active' : 'normal')), {
        pointers: iCur >= 0 && iCur < n ? [{ label: `p[${iCur}]=${p[iCur]}`, at: iCur, tone: 'ochre' }] : [],
        caption: '今天的价格 p[i] 用于买入扣款与卖出进账。'
      })

    t.push('init', `第 -1 天（开始前）状态：cash=0（没钱可买，收益 0），hold=-1000000（未持股，NEG），cool=-1000000（未卖出过，NEG）。三行矩阵先留空。`, [stateGrid(-1), priceArr(0)], { vars: { hold, cash, cool }, phase: '初始化' })

    for (let i = 0; i < n; i++) {
      const ph = hold, pc = cash, pl = cool
      t.push('loop', `进入第 ${i} 天（价格 ${p[i]}），昨天的三种状态为 hold=${ph}、cash=${pc}、cool=${pl}（分别位于矩阵左侧第 ${i - 1} 列）。`, [
        stateGrid(i, i > 0 ? { [`0,${i - 1}`]: 'compare', [`1,${i - 1}`]: 'compare', [`2,${i - 1}`]: 'compare' } : {}),
        priceArr(i)
      ], { vars: { i, price: p[i], hold, cash, cool }, phase: '进入当天' })

      const nh = Math.max(ph, pc - p[i])
      t.push('hold', `算今日 hold 候选 nh：继续昨天持有 = ${ph}，或从昨天可买状态买入 = cash(${pc}) - p[${i}](${p[i]}) = ${pc - p[i]}；max 得 nh = ${nh}。注意不能从昨天 cool 买入！`, [
        stateGrid(i, i > 0 ? { [`0,${i - 1}`]: 'window', [`1,${i - 1}`]: 'compare' } : {}),
        priceArr(i)
      ], { vars: { i, nh, keep: ph, buy: pc - p[i] }, phase: 'hold 转移' })

      const nc = ph + p[i]
      t.push('cool', `算今日 cool 候选 nc：今天卖出股票，必须来自昨天持有状态 hold=${ph}，进账 p[${i}]=${p[i]}，故 nc = ${ph} + ${p[i]} = ${nc}；卖出后明天进入冷冻期。`, [
        stateGrid(i, i > 0 ? { [`0,${i - 1}`]: 'window' } : {}),
        priceArr(i)
      ], { vars: { i, nc }, phase: 'cool 转移' })

      const ns = Math.max(pc, pl)
      t.push('cash', `算今日 cash 候选 ns：昨天可买今天没买 = cash=${pc}，或昨天 cool 冷冻今天结束解冻 = cool=${pl}；max 得 ns = ${ns}。`, [
        stateGrid(i, i > 0 ? { [`1,${i - 1}`]: 'window', [`2,${i - 1}`]: 'compare' } : {}),
        priceArr(i)
      ], { vars: { i, ns }, phase: 'cash 转移' })

      hold = nh; cool = nc; cash = ns
      cellsState[0][i] = fmtVal(hold)
      cellsState[1][i] = fmtVal(cash)
      cellsState[2][i] = fmtVal(cool)
      t.push('write', `提交第 ${i} 列（代码同时执行 hold=nh, cool=nc, cash=ns）：hold=${fmtVal(hold)}、cash=${fmtVal(cash)}、cool=${fmtVal(cool)}。`, [
        stateGrid(i, { [`0,${i}`]: 'good', [`1,${i}`]: 'good', [`2,${i}`]: 'good' }),
        priceArr(i)
      ], { vars: { i, hold, cash, cool }, phase: '状态写入' })
    }

    const ans = Math.max(hold, cash, cool)
    return t.done('out', String(ans), [
      stateGrid(n - 1, { [`0,${n - 1}`]: 'path', [`1,${n - 1}`]: 'path', [`2,${n - 1}`]: 'path' }),
      priceArr(n - 1)
    ], `最后一天（下标 ${n - 1}）三种状态为 hold=${fmtVal(hold)}、cash=${fmtVal(cash)}、cool=${fmtVal(cool)}，取 max = ${ans} 作为最大收益。`)
  }
}

// 11. 区间 DP：戳气球
const burstBalloons: Algorithm = {
  ...catalogItem('burst-balloons'),
  idea: '正着想“先戳哪个”会让相邻边界不停变化；反过来想“区间 (i, j) 内最后一个被戳的是哪个气球 k”，当 k 最后爆时它左右两侧的开区间已经清空，相邻未爆边界恰好就是端点 i 与 j。令 v 在原数组首尾各补一个 1，定义 dp[i][j] 为开区间 (i, j) 内所有气球全部戳破能获得的最大金币，则按区间长度 len = r-l 从小到大枚举，dp[l][r] = max(dp[l][k] + v[l]*v[k]*v[r] + dp[k][r])。',
  pattern: '开区间端点 + 最后一步：dp[l][r] = max_k( dp[l][k] + v[l]v[k]v[r] + dp[k][r] )。',
  invariant: '当长度 len = r-l 的格子全部填完后，对每个 l < r，dp[l][r] 恒等于只戳开区间 (l, r) 内气球（端点 l、r 保持不爆）的最大金币。',
  pitfalls: [
    '必须首尾补 1 作为永不戳破的边界，最后答案读 dp[0][m-1]（m=n+2），漏补会乘错边界金币。',
    '区间长度从 len=2（开区间内 1 个气球，r=l+2）开始递增，不能按 l 或 r 正序乱填，否则子区间 dp[l][k]、dp[k][r] 还没算。',
    '枚举的 k 满足严格 l < k < r；对角线 dp[i][i]=0 代表空区间，下三角 i>j 不使用。'
  ],
  problems: [
    { title: 'LeetCode 312. 戳气球', url: 'https://leetcode.cn/problems/burst-balloons/' },
    { title: 'LeetCode 1039. 多边形三角剖分的最低得分', url: 'https://leetcode.cn/problems/minimum-score-triangulation-of-polygon/' },
    { title: 'LeetCode 1000. 合并石头的最低成本', url: 'https://leetcode.cn/problems/minimum-cost-to-merge-stones/' }
  ],
  inputHint: '第一行整数 n（1 <= n <= 6），第二行 n 个正整数气球分值。程序内部首尾补 1，输出最大金币数整数。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    vector<int> v(nums.begin(), nums.end());
    v.insert(v.begin(), 1); v.push_back(1);
    int m = v.size();
@@init|    vector<vector<int>> dp(m, vector<int>(m, 0));
@@loop|    for (int len = 2; len < m; len++) {
@@l|        for (int l = 0; l + len < m; l++) {
            int r = l + len;
@@k|            for (int k = l + 1; k < r; k++) {
@@cand|                int cand = dp[l][k] + v[l] * v[k] * v[r] + dp[k][r];
@@write|                dp[l][r] = max(dp[l][r], cand);
            }
        }
    }
@@out|    cout << dp[0][m - 1] << "\\n";
    return 0;
}
`,
    py: `
import sys

data = list(map(int, sys.stdin.read().split()))
n, nums = data[0], data[1:]
v = [1] + nums + [1]
m = len(v)
@@init|dp = [[0] * m for _ in range(m)]
@@loop|for ln in range(2, m):
@@l|    for l in range(m - ln):
        r = l + ln
@@k|        for k in range(l + 1, r):
@@cand|            cand = dp[l][k] + v[l] * v[k] * v[r] + dp[k][r]
@@write|            dp[l][r] = max(dp[l][r], cand)
@@out|print(dp[0][m - 1])
`
  },
  presets: [
    { label: 'LeetCode 经典 [3,1,5,8]', stdin: '4\n3 1 5 8\n', expected: '167' },
    { label: '五个气球多分裂点', stdin: '5\n3 1 5 8 2\n', expected: '192' },
    { label: '单气球边界', stdin: '1\n7\n', expected: '7' }
  ],
  run(stdin) {
    const nums = ints(stdin)
    const n = Math.max(1, Math.min(6, nums[0] ?? 1))
    const orig = Array.from({ length: n }, (_, i) => nums[i + 1] ?? 1)
    const v = [1, ...orig, 1]
    const m = v.length
    const t = new Tracer()
    const dp: number[][] = Array.from({ length: m }, () => new Array(m).fill(0))
    const doneCell = new Set<string>()

    const gridView = (lCur: number, rCur: number, kCur: number, bestK: number): View => {
      const cells: Cell[][] = dp.map((row, i) =>
        row.map((val, j) => {
          if (i > j) return cell('·', 'muted')
          if (i === j) return cell(0, 'muted')
          if (i === lCur && j === rCur) return cell(val, 'active')
          if (i === lCur && j === kCur && kCur >= 0) return cell(val, 'compare')
          if (i === kCur && j === rCur && kCur >= 0) return cell(val, 'window')
          if (i === lCur && j === bestK && bestK >= 0) return cell(val, 'good')
          if (i === bestK && j === rCur && bestK >= 0) return cell(val, 'good')
          return cell(val, doneCell.has(`${i},${j}`) ? 'normal' : 'muted')
        })
      )
      return grid(`区间 dp 矩阵（行列下标对应含补 1 边界的 v 索引 0..${m - 1}）`, cells, {
        pointers: lCur >= 0 && rCur >= 0 ? [{ r: lCur, c: rCur, label: `(${lCur},${rCur})`, tone: 'red' }] : [],
        caption: 'dp[i][j] = 开区间 (i,j)（不含端点 i,j）全部戳破的最大金币；对角线 0 为空区间，下三角 · 不使用。compare=左子区间 (l,k)，window=右子区间 (k,r)。'
      })
    }
    const valArr = (l: number, r: number, k: number): View =>
      arr('首尾补 1 后的分值数组 v（下标 0 与末尾是虚拟边界）', v.map((x, idx) =>
        cell(x, idx === k ? 'good' : idx === l || idx === r ? 'active' : 'normal')
      ), {
        pointers: [
          ...(l >= 0 ? [{ label: `l=${l}`, at: l, tone: 'red' as const }] : []),
          ...(k >= 0 ? [{ label: `k=${k}`, at: k, tone: 'olive' as const }] : []),
          ...(r >= 0 ? [{ label: `r=${r}`, at: r, tone: 'red' as const }] : [])
        ],
        caption: `原 nums=[${orig.join(', ')}] 对应 v 下标 1..${n}；当前区间端点 l=${l}、r=${r}，内部分裂点 k=${k}。`
      })

    t.push('init', `首尾各补虚拟气球 1，得到 v=[${v.join(', ')}]（m=${m}），并初始化 m×m 的 dp 全为 0（空区间收益 0）。接下来按区间跨度 len = r-l 从 2 到 ${m - 1} 填上三角。`, [gridView(-1, -1, -1, -1), valArr(-1, -1, -1)], { vars: { n, m }, phase: '初始化' })

    for (let len = 2; len < m; len++) {
      t.push('loop', `开始长度轮次 len = r-l = ${len}：即处理开区间内有 ${len - 1} 个气球的区间，所有更短的子区间都已算好。`, [gridView(-1, -1, -1, -1), valArr(-1, -1, -1)], { vars: { len }, phase: '区间长度递增' })
      for (let l = 0; l + len < m; l++) {
        const r = l + len
        t.push('l', `定位开区间 (l, r) = (${l}, ${r})：要把里面的气球 [${v.slice(l + 1, r).join(', ')}] 全戳破，枚举“最后戳哪个 k”（l < k < r）。`, [gridView(l, r, -1, -1), valArr(l, r, -1)], {
          vars: { l, r, len },
          phase: '定位区间'
        })
        let bestK = -1
        for (let k = l + 1; k < r; k++) {
          const left = dp[l][k], right = dp[k][r]
          const boom = v[l] * v[k] * v[r]
          const cand = left + boom + right
          const prevBest = dp[l][r]
          t.push('cand', `假设区间 (${l},${r}) 最后戳 k=${k}（分值 ${v[k]}）：左侧已清完 dp[${l}][${k}]=${left} + 最后一爆金币 v[${l}]×v[${k}]×v[${r}] = ${v[l]}×${v[k]}×${v[r]}=${boom} + 右侧已清完 dp[${k}][${r}]=${right}，合计 cand = ${left}+${boom}+${right} = ${cand}。当前区间最优 dp[${l}][${r}]=${prevBest}。`, [
            gridView(l, r, k, bestK),
            valArr(l, r, k)
          ], { vars: { l, r, k, cand, cur: prevBest }, phase: '分裂点评估' })
          if (cand > prevBest) {
            dp[l][r] = cand
            bestK = k
            t.push('write', `cand=${cand} > 原最优 ${prevBest}，执行 dp[${l}][${r}] = max(${prevBest}, ${cand}) = ${dp[l][r]}（当前最优最后分裂点 k=${bestK}）。`, [
              gridView(l, r, -1, bestK),
              valArr(l, r, bestK)
            ], { vars: { l, r, val: dp[l][r], bestK }, phase: '更新区间最优' })
          }
        }
        doneCell.add(`${l},${r}`)
      }
    }

    return t.done('out', String(dp[0][m - 1]), [
      (() => {
        // 标出最优分裂链关键节点用于直观展示
        const best = Math.max(...dp[0].map((_, r) => dp[0][r]))
        void best
        return gridView(0, m - 1, -1, -1)
      })(),
      valArr(0, m - 1, -1)
    ], `全部区间计算完成，总答案读开区间 dp[0][${m - 1}]（两端是补上的虚拟 1）= ${dp[0][m - 1]}。该值对应原始 ${n} 个气球全部戳破的最大金币。`)
  }
}

// 12. 最长回文子串：区间 DP
const palindromeDp: Algorithm = {
  ...catalogItem('palindrome-dp'),
  idea: 'dp[i][j] 定义为子串 s[i..j]（闭区间，连续的一段）是否为回文串：1 表示是，0 表示不是。区间长度为 1 时单个字符必为回文；长度大于 1 时，只有两端字符 s[i]==s[j] 且去掉两端后的内部区间 s[i+1..j-1] 也是回文，整段才是回文（长度 2 时内部为空天然成立）。按区间长度 len 从小到大填表，过程中用 bestLen、bestStart 记录最长回文子串的长度和左端点。',
  pattern: '区间长度递增：dp[l][r] = (s[l]==s[r] 且 (len<=2 或 dp[l+1][r-1]))。',
  invariant: 'len 轮结束时，所有长度不超过 len 的区间 (l,r) 满足 dp[l][r]=1 当且仅当 s[l..r] 是回文子串；同时 bestLen 等于 s 的最长回文子串长度。',
  pitfalls: [
    '这是“连续子串”区间 DP：内部必须连续，不是最长回文子序列（不要求相邻）；内部依赖 dp[l+1][r-1] 是双下标同时向里缩 1。',
    '必须按区间长度 len 从小到大遍历，保证内部小区间先算好；不要按 l 递增简单正序（同长度不同起点顺序随意，只要 len 外层有序即可）。',
    'len<=2 时无需查内部 dp 格（l+1 > r-1 越界或非本区间），两端相等即回文；注意条件短路顺序。'
  ],
  problems: [
    { title: 'LeetCode 5. 最长回文子串', url: 'https://leetcode.cn/problems/longest-palindromic-substring/' },
    { title: 'LeetCode 647. 回文子串', url: 'https://leetcode.cn/problems/palindromic-substrings/' },
    { title: 'LeetCode 516. 最长回文子序列', url: 'https://leetcode.cn/problems/longest-palindromic-subsequence/' }
  ],
  inputHint: '一行非空字符串 s（不含空格，长度 1 <= n <= 12）。程序输出最长连续回文子串的长度（整数）。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    string s;
    cin >> s;
    int n = s.size();
@@init|    vector<vector<int>> dp(n, vector<int>(n, 0));
    int bestLen = 0, bestStart = 0;
@@len|    for (int len = 1; len <= n; len++) {
@@l|        for (int l = 0; l + len - 1 < n; l++) {
            int r = l + len - 1;
@@ok|            int ok = (s[l] == s[r] && (len <= 2 || dp[l + 1][r - 1] == 1)) ? 1 : 0;
@@write|            dp[l][r] = ok;
@@best|            if (ok && len > bestLen) { bestLen = len; bestStart = l; }
        }
    }
@@out|    cout << bestLen << "\\n";
    return 0;
}
`,
    py: `
import sys

s = sys.stdin.read().split()[0]
n = len(s)
@@init|dp = [[0] * n for _ in range(n)]
best_len, best_start = 0, 0
@@len|for ln in range(1, n + 1):
@@l|    for l in range(n - ln + 1):
        r = l + ln - 1
@@ok|        ok = 1 if (s[l] == s[r] and (ln <= 2 or dp[l + 1][r - 1] == 1)) else 0
@@write|        dp[l][r] = ok
@@best|        if ok and ln > best_len: best_len, best_start = ln, l
@@out|print(best_len)
`
  },
  presets: [
    { label: '经典 babad（多解并列）', stdin: 'babad\n', expected: '3' },
    { label: '偶数回文平局取最早起点', stdin: 'cbbd\n', expected: '2' },
    { label: '单字符边界', stdin: 'a\n', expected: '1' }
  ],
  run(stdin) {
    const s = (stdin.trim().split(/\s+/)[0] ?? 'a')
    const n = s.length
    const t = new Tracer()
    const dp: number[][] = Array.from({ length: n }, () => new Array(n).fill(-1))
    let bestLen = 0, bestStart = 0
    let bestPair: [number, number] = [0, 0]

    const palGrid = (lCur: number, rCur: number, innerMark: boolean): GridView => {
      const cells: Cell[][] = dp.map((row, i) =>
        row.map((v, j) => {
          if (i > j) return cell('·', 'muted')
          let tone: Tone = 'normal'
          if (i === lCur && j === rCur) tone = 'active'
          else if (innerMark && lCur + 1 === i && rCur - 1 === j) tone = 'compare'
          else if (i === bestPair[0] && j === bestPair[1] && v === 1) tone = 'good'
          return v === -1 ? cell('·', 'muted') : cell(v, tone, undefined, v === 1 ? '是' : '否')
        })
      )
      return grid(`回文区间矩阵 dp[i][j]（1=是回文，0=非回文，·=未算或 i>j）`, cells, {
        pointers: lCur >= 0 && rCur >= 0 ? [{ r: lCur, c: rCur, label: `(${lCur},${rCur})`, tone: 'red' }] : [],
        caption: `行 i、列 j 均对应原串下标 0..${n - 1}；dp[i][j]=1 当且仅当连续子串 s[i..j] 是回文。当前格 active，内部小区间 (l+1,r-1) 标 compare。`
      })
    }
    const sArr = (l: number, r: number): View =>
      arr(`原字符串 s="${s}"（字符下标 0..${n - 1}）`, s.split('').map((ch, i) => cell(ch, i >= l && i <= r ? (l === r || i === l || i === r ? 'active' : 'good') : 'normal')), {
        ...(l >= 0 && r >= l ? { bracket: [l, r, `s[${l}..${r}]`] as [number, number, string] } : {}),
        caption: `当前闭区间下标 [${l}..${r}]，子串 = "${l >= 0 ? s.slice(l, r + 1) : ''}"`
      })

    t.push('init', `创建 n×n 矩阵 dp（n=${n}）初始全 0，图中未算的格子显示为 ·（下三角 i>j 不用）；bestLen=0，bestStart=0。`, [palGrid(-1, -1, false), sArr(-1, -1)], { vars: { n }, phase: '初始化' })

    for (let len = 1; len <= n; len++) {
      t.push('len', `进入区间长度 len=${len} 这一轮：本轮所有区间长度都是 ${len}，需要依赖的内部区间长度只有 ${len - 2}，此前轮次已全部填好。`, [palGrid(-1, -1, false), sArr(0, Math.min(n - 1, len - 1))], {
        vars: { len }, phase: '按长度递增'
      })
      for (let l = 0; l + len - 1 < n; l++) {
        const r = l + len - 1
        const sameEnd = s[l] === s[r]
        const innerOk = len <= 2 || dp[l + 1][r - 1] === 1
        const innerText = len <= 2
          ? `len=${len} <= 2，内部为空或无需检查（代码短路不算 dp[l+1][r-1]）`
          : `内部区间 dp[${l + 1}][${r - 1}]=${dp[l + 1][r - 1]}（子串 "${s.slice(l + 1, r)}"）`
        t.push('ok', `检查区间 (${l},${r}) 子串 "${s.slice(l, r + 1)}"：两端 s[${l}]='${s[l]}' 与 s[${r}]='${s[r]}' ${sameEnd ? '相等' : '不等'}；${innerText}。候选 ok = ${sameEnd && innerOk ? 1 : 0}。`, [
          palGrid(l, r, len > 2),
          sArr(l, r)
        ], { vars: { l, r, len, sameEnd, innerOk }, phase: '候选判定' })

        dp[l][r] = sameEnd && innerOk ? 1 : 0
        t.push('write', `写入 dp[${l}][${r}] = ${dp[l][r]}。`, [
          palGrid(l, r, false),
          sArr(l, r)
        ], { vars: { l, r, dpVal: dp[l][r] }, phase: '区间写入' })

        if (dp[l][r] === 1 && len > bestLen) {
          bestLen = len
          bestStart = l
          bestPair = [l, r]
          t.push('best', `发现更长回文！len=${len} > 旧 bestLen，更新 bestLen = ${bestLen}、bestStart = ${bestStart}（当前最长回文子串为 s[${bestStart}..${bestStart + bestLen - 1}] = "${s.slice(bestStart, bestStart + bestLen)}"）。`, [
            palGrid(l, r, false),
            arr('当前最优回文子串位置（绿框）', s.split('').map((ch, i) => cell(ch, i >= bestStart && i < bestStart + bestLen ? 'good' : 'normal')), {
              bracket: [bestStart, bestStart + bestLen - 1, `bestLen=${bestLen}`],
              caption: `子串 "${s.slice(bestStart, bestStart + bestLen)}"`
            })
          ], { vars: { bestLen, bestStart }, phase: '更新最优' })
        }
      }
    }

    const bestEnd = bestStart + bestLen - 1
    return t.done('out', String(bestLen), [
      { ...palGrid(bestStart, bestEnd, false), path: [[bestStart, bestEnd]] as [number, number][] },
      arr('最终找到的最长回文子串（下标范围标注）', s.split('').map((ch, i) => cell(ch, i >= bestStart && i <= bestEnd ? 'good' : 'muted')), {
        bracket: [bestStart, bestEnd, `长度 ${bestLen}`],
        caption: `s[${bestStart}..${bestEnd}] = "${s.slice(bestStart, bestEnd + 1)}"`
      })
    ], `最长连续回文子串长度为 bestLen = ${bestLen}；一个最优区间为 [${bestStart}..${bestEnd}]，对应子串 s[${bestStart}..${bestEnd}] = "${s.slice(bestStart, bestEnd + 1)}"（程序标准输出整数 ${bestLen}）。`)
  }
}

export const algorithms: Algorithm[] = [
  fibonacciDp,
  houseRobber,
  maxSubarray,
  lis,
  knapsack01,
  coinChange,
  editDistance,
  lcs,
  uniquePaths,
  stockCooldown,
  burstBalloons,
  palindromeDp
]
