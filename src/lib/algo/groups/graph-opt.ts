import { Tracer, arr, cell, strip, graph, grid, circlePos, ints } from '../builder'
import { catalogItem } from '../catalog'
import type { Algorithm, GraphEdgeV, GraphNodeV, Tone, View } from '../types'

const INF = 1e12
const dText = (v: number): string => (v >= INF / 2 ? '∞' : String(v))
const outLine = (values: number[]): string =>
  values.map((v) => (v >= INF / 2 ? 'INF' : String(v))).join(' ')

function parseNms(stdin: string) {
  const a = ints(stdin)
  const n = a[0]
  const m = a[1]
  const s = a[2]
  const edges: number[][] = []
  for (let i = 0; i < m; i++) edges.push(a.slice(3 + 3 * i, 6 + 3 * i))
  return { n, m, s, edges }
}

function sortedDirectedAdj(n: number, edges: number[][]): [number, number][][] {
  const adj: [number, number][][] = Array.from({ length: n }, () => [])
  for (const [u, v, w] of edges) adj[u].push([v, w])
  for (const row of adj) row.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  return adj
}

function fixedPositions(n: number) {
  return Array.from({ length: n }, (_, i) => circlePos(i, n, 400, 180, 260, 120))
}

function distStrip(title: string, dist: number[], active: number): View {
  return arr(title, dist.map((d, i) => cell(dText(d), i === active ? 'active' : d < INF / 2 ? 'normal' : 'muted', undefined, `节点 ${i}`)), {
    caption: '数组下标即节点编号，∞ 表示当前尚不可达'
  })
}

const dijkstraAlgo: Algorithm = {
  ...catalogItem('dijkstra'),
  idea: '把 BFS 的普通队列换成按距离排序的小顶堆，每次弹出当前距离最小的未确定点 u。因为所有边权非负，其他路径绕到 u 只会更长，所以 u 的最短距离一旦弹出就再也不会变小。顺着 u 的出边去“松弛”邻居，能把更短的走法塞回堆里继续竞争。',
  pattern: '小顶堆挑最近，非负才敢定终身；过期堆项直接丢。',
  invariant: '每次从堆中弹出且 d = dist[u] 的节点 u 被确定：此时 dist[u] 等于源点到 u 的真实最短距离，且已确定集合内的距离不再被修改。',
  pitfalls: [
    '堆中同一个节点可能有多条不同 dist 的历史记录，弹出时必须先判断 d != dist[u]，否则会把旧距离当新成果。',
    '负权边会破坏“弹出即最终”的前提，应改用 Bellman-Ford 或 SPFA 思路。',
    '用 dist[u] + w 做松弛时先排除不可达点，且距离上限要留足，避免大整数溢出。'
  ],
  problems: [
    { title: 'LeetCode 743. 网络延迟时间', url: 'https://leetcode.cn/problems/network-delay-time/' },
    { title: 'LeetCode 1631. 最小体力消耗路径', url: 'https://leetcode.cn/problems/path-with-minimum-effort/' },
    { title: 'LeetCode 787. K 站中转内最便宜的航班', url: 'https://leetcode.cn/problems/cheapest-flights-within-k-stops/' }
  ],
  inputHint: '第一行 n m s（n 个节点 0..n-1、m 条有向边、源点 s），随后 m 行每行 u v w（w ≥ 0）。输出一行 n 个值：s 到节点 0..n-1 的最短距离，不可达记为 INF。',
  presets: [
    {
      label: '非负经典图（含过期堆项）',
      stdin: '5 7 0\n0 1 10\n0 2 3\n2 1 2\n1 3 4\n2 4 8\n4 3 1\n3 4 2\n',
      expected: '0 5 3 9 11'
    },
    {
      label: '零权边与不连通分量',
      stdin: '5 5 0\n0 1 0\n0 2 4\n1 2 1\n2 1 0\n1 3 0\n',
      expected: '0 0 1 0 INF'
    },
    {
      label: '等距优先按节点编号决胜',
      stdin: '4 5 0\n0 1 2\n0 2 2\n1 3 2\n2 3 2\n1 2 0\n',
      expected: '0 2 2 4'
    }
  ],
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;
const long long INF = (long long)4e14;

int main() {
    int n, m, s;
    if (scanf("%d %d %d", &n, &m, &s) != 3) return 0;
    vector<vector<pair<int, long long>>> adj(n);
    for (int i = 0; i < m; i++) {
        int u, v, w;
        scanf("%d %d %d", &u, &v, &w);
        adj[u].push_back({v, w});
    }
    for (auto &row : adj) sort(row.begin(), row.end());
    vector<long long> dist(n, INF);
    dist[s] = 0;
    vector<int> closed;
    using Node = pair<long long, int>;
@@init|priority_queue<Node, vector<Node>, greater<Node>> pq;
    pq.push({0, s});
    while (!pq.empty()) {
@@pop|        auto [d, u] = pq.top(); pq.pop();
@@stale|        if (d != dist[u]) continue;
@@settle|        closed.push_back(u);
        for (auto [v, w] : adj[u]) {
@@check|            long long nd = d + w;
            if (nd < dist[v]) {
@@relax|                dist[v] = nd;
                pq.push({nd, v});
            }
        }
    }
@@output|    for (int i = 0; i < n; i++) {
        if (i) printf(" ");
        if (dist[i] >= INF) printf("INF");
        else printf("%lld", dist[i]);
    }
    putchar(10);
}
`,
    py: `
import sys
import heapq

data = list(map(int, sys.stdin.read().split()))
n, m, s = data[0], data[1], data[2]
adj = [[] for _ in range(n)]
for i in range(m):
    u, v, w = data[3+3*i:6+3*i]
    adj[u].append((v, w))
for row in adj:
    row.sort()
INF = 10**12
dist = [INF] * n
dist[s] = 0
closed = []
@@init|pq = [(0, s)]
while pq:
@@pop|    d, u = heapq.heappop(pq)
@@stale|    if d != dist[u]:
        continue
@@settle|    closed.append(u)
    for v, w in adj[u]:
@@check|        nd = d + w
        if nd < dist[v]:
@@relax|            dist[v] = nd
            heapq.heappush(pq, (nd, v))
out = []
for x in dist:
    out.append('INF' if x >= INF else str(x))
@@output|print(' '.join(out))
`
  },
  run(stdin) {
    const { n, s, edges } = parseNms(stdin)
    const adj = sortedDirectedAdj(n, edges)
    const pos = fixedPositions(n)
    const dist = Array<number>(n).fill(INF)
    dist[s] = 0
    const closed = Array<boolean>(n).fill(false)
    let pq: [number, number][] = [[0, s]]
    let curNode = -1
    let edgeToneFor: (u: number, v: number) => Tone = () => 'normal'
    const t = new Tracer()

    const snap = (extraNodes: Record<number, Tone> = {}, pqTone: Tone = 'normal'): View[] => {
      const nodes: GraphNodeV[] = Array.from({ length: n }, (_, i) => ({
        id: String(i), label: String(i), sub: `d=${dText(dist[i])}`, x: pos[i].x, y: pos[i].y,
        s: extraNodes[i] ?? (i === curNode ? 'active' : closed[i] ? 'done' : 'normal')
      }))
      const gEdges: GraphEdgeV[] = []
      for (let u = 0; u < n; u++) {
        for (const [v, w] of adj[u]) gEdges.push({ from: String(u), to: String(v), label: String(w), s: edgeToneFor(u, v), directed: true })
      }
      const pqItems = [...pq].sort((a, b) => a[0] - b[0] || a[1] - b[1])
      return [
        graph('图与当前 dist', nodes, gEdges, { directed: true, caption: '圆内 d 为当前已知最短距离；绿色已确定，蓝色正在处理' }),
        distStrip('dist 表', dist, curNode >= 0 ? curNode : -1),
        strip('小顶堆（按 dist 升序）', pqItems.map((it, i) => ({ label: `(${it[0]}, ${it[1]})`, sub: i === 0 ? '堆顶' : `节点 ${it[1]}`, s: i === 0 ? pqTone : 'normal' })), {
          caption: `待弹记录 ${pqItems.length} 条（含历史旧值）`
        })
      ]
    }

    t.push('init', `初始化 dist[${s}]=0，其余为 ∞；把 (0, ${s}) 放入小顶堆。`, snap(), { vars: { s, pqSize: pq.length }, phase: '初始化' })
    while (pq.length) {
      pq.sort((a, b) => a[0] - b[0] || a[1] - b[1])
      const [d, u] = pq.shift()!
      curNode = u
      edgeToneFor = () => 'normal'
      t.push('pop', `弹出堆顶记录 (d=${d}, u=${u})，堆内还剩 ${pq.length} 条。`, snap(), { vars: { d, u, pqSize: pq.length }, phase: '取堆顶' })
      if (d !== dist[u]) {
        t.push('stale', `跳过过期记录 (d=${d}, u=${u})：节点 ${u} 当前 dist[${u}]=${dist[u]} 已经更小，旧堆项不再有效。`, snap({ [u]: 'muted' }, 'muted'), { vars: { d, u, best: dist[u] }, phase: '懒删除' })
        continue
      }
      closed[u] = true
      t.push('settle', `确定节点 ${u}：dist[${u}]=${d} 就是源点到 ${u} 的最终最短距离（边权非负，之后不可能再被缩短）。`, snap({ [u]: 'done' }), { vars: { u, d }, phase: '确定节点' })
      for (const [v, w] of adj[u]) {
        const nd = d + w
        const improve = nd < dist[v]
        edgeToneFor = (a, b) => (a === u && b === v ? (improve ? 'active' : 'compare') : 'normal')
        t.push('check', `检查边 ${u}→${v}（权 ${w}）：候选 ${d}+${w}=${nd} ${improve ? '<' : '≥'} dist[${v}]=${dText(dist[v])}，${improve ? '需要松弛' : '不更短，保持原值'}。`, snap({ [v]: improve ? 'compare' : 'normal' }), { vars: { u, v, w, nd }, phase: '松弛检查' })
        if (improve) {
          const old = dist[v]
          dist[v] = nd
          pq.push([nd, v])
          t.push('relax', `松弛成功：dist[${v}] 从 ${dText(old)} 更新为 ${nd}，并把 (${nd}, ${v}) 压入堆。`, snap({ [v]: 'good' }, 'good'), { vars: { u, v, old: dText(old), now: nd }, phase: '松弛成功' })
        }
      }
      edgeToneFor = () => 'normal'
    }
    const finiteSum = dist.filter((d) => d < INF / 2).reduce((a, b) => a + b, 0)
    const stdout = outLine(dist)
    curNode = -1
    return t.done('output', stdout, snap(), `最短路径全部确定：有限最短距离之和为 ${finiteSum}，从节点 ${s} 出发到各点距离为 [${stdout}]。`)
  }
}

const zeroOneBfsAlgo: Algorithm = {
  ...catalogItem('zero-one-bfs'),
  idea: '当边权只有 0 和 1 时，不必动用对数级的堆。走 0 权边距离不变，把新点塞进双端队列的“队首”；走 1 权边距离加一，排在“队尾”。这样队列始终近似按距离分层，每次从队头取点，就能用 O(V+E) 拿到最短路。',
  pattern: '零边插队首，一边排队尾，队头出队不插队。',
  invariant: '任意时刻双端队列中的节点 dist 值单调不减且相邻只差至多 1；一旦某点通过更短的 0/1 组合被改进，就按边权放到对应端重新参与扩散。',
  pitfalls: [
    '0 权边用 push_front（C++）/ appendleft（Python），方向写反就退化甚至算错顺序。',
    '同一节点可能多次出现在队列中，不要在入队时永久标记 visited 而拒绝后续更优松弛。',
    '队列中的 dist 仍可能因后来的松弛改变，比较时始终以当前 dist[u] 为准。'
  ],
  problems: [
    { title: 'LeetCode 1368. 使网格图至少有一条有效路径的最小代价', url: 'https://leetcode.cn/problems/minimum-cost-to-make-at-least-one-valid-path-in-a-grid/' },
    { title: 'LeetCode 1129. 颜色交替的最短路径', url: 'https://leetcode.cn/problems/shortest-path-with-alternating-colors/' },
    { title: 'LeetCode 1293. 网格中的最短路径', url: 'https://leetcode.cn/problems/shortest-path-in-a-grid-with-obstacles-elimination/' }
  ],
  inputHint: '第一行 n m s（节点 0..n-1、m 条有向边、源点 s），随后 m 行每行 u v w，且 w 只能是 0 或 1。输出一行 n 个值：s 到各点最短距离，不可达为 INF。',
  presets: [
    {
      label: '0 边插队首改变顺序',
      stdin: '6 9 0\n0 1 1\n0 2 0\n2 1 0\n1 3 1\n2 3 1\n2 4 1\n4 3 0\n3 5 1\n4 5 0\n',
      expected: '0 0 0 1 1 1'
    },
    {
      label: '零权回边与多次入队',
      stdin: '5 7 2\n2 0 0\n2 1 1\n0 1 0\n1 3 1\n3 0 0\n3 4 1\n4 2 0\n',
      expected: '0 0 0 1 2'
    },
    {
      label: '不连通分量保持无穷',
      stdin: '5 5 0\n0 1 0\n1 2 0\n2 3 1\n3 2 0\n3 1 1\n',
      expected: '0 0 0 1 INF'
    }
  ],
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;
const long long INF = (long long)4e14;

int main() {
    int n, m, s;
    if (scanf("%d %d %d", &n, &m, &s) != 3) return 0;
    vector<vector<pair<int, int>>> adj(n);
    for (int i = 0; i < m; i++) {
        int u, v, w;
        scanf("%d %d %d", &u, &v, &w);
        adj[u].push_back({v, w});
    }
    for (auto &row : adj) sort(row.begin(), row.end());
    vector<long long> dist(n, INF);
    dist[s] = 0;
    deque<int> dq;
@@init|dq.push_front(s);
    while (!dq.empty()) {
@@pop|        int u = dq.front(); dq.pop_front();
        for (auto [v, w] : adj[u]) {
@@check|            long long nd = dist[u] + w;
            if (nd < dist[v]) {
@@relax|                dist[v] = nd;
                if (w == 0) {
@@push0|                    dq.push_front(v);
                } else {
@@push1|                    dq.push_back(v);
                }
            }
        }
    }
@@output|    for (int i = 0; i < n; i++) {
        if (i) printf(" ");
        if (dist[i] >= INF) printf("INF");
        else printf("%lld", dist[i]);
    }
    putchar(10);
}
`,
    py: `
import sys
from collections import deque

data = list(map(int, sys.stdin.read().split()))
n, m, s = data[0], data[1], data[2]
adj = [[] for _ in range(n)]
for i in range(m):
    u, v, w = data[3+3*i:6+3*i]
    adj[u].append((v, w))
for row in adj:
    row.sort()
INF = 10**12
dist = [INF] * n
dist[s] = 0
dq = deque()
@@init|dq.appendleft(s)
while dq:
@@pop|    u = dq.popleft()
    for v, w in adj[u]:
@@check|        nd = dist[u] + w
        if nd < dist[v]:
@@relax|            dist[v] = nd
            if w == 0:
@@push0|                dq.appendleft(v)
            else:
@@push1|                dq.append(v)
out = []
for x in dist:
    out.append('INF' if x >= INF else str(x))
@@output|print(' '.join(out))
`
  },
  run(stdin) {
    const { n, s, edges } = parseNms(stdin)
    const adj = sortedDirectedAdj(n, edges)
    const pos = fixedPositions(n)
    const dist = Array<number>(n).fill(INF)
    dist[s] = 0
    const dq: number[] = [s]
    let curNode = -1
    let edgeHi: { u: number; v: number; s: Tone } | null = null
    const t = new Tracer()

    const snap = (target = -1, targetTone: Tone = 'normal'): View[] => {
      const nodes: GraphNodeV[] = Array.from({ length: n }, (_, i) => ({
        id: String(i), label: String(i), sub: `d=${dText(dist[i])}`, x: pos[i].x, y: pos[i].y,
        s: i === curNode ? 'active' : i === target ? targetTone : dist[i] < INF / 2 ? 'good' : 'normal'
      }))
      const gEdges: GraphEdgeV[] = []
      for (let u = 0; u < n; u++) {
        for (const [v, w] of adj[u]) {
          gEdges.push({
            from: String(u), to: String(v), label: String(w), directed: true,
            s: edgeHi && edgeHi.u === u && edgeHi.v === v ? edgeHi.s : 'normal'
          })
        }
      }
      const dItems = dq.map((node, i) => {
        const isHead = i === 0
        const isTail = i === dq.length - 1
        return {
          label: String(node),
          sub: `${isHead && isTail ? '队头=队尾' : isHead ? '队头 front' : isTail ? '队尾 tail' : '中间'} · d=${dist[node]}`,
          s: isHead ? 'active' : ('normal' as Tone)
        }
      })
      return [
        graph('图与 0/1 边权', nodes, gEdges, { directed: true, caption: '蓝色为当前出队节点，节点下方 d 为当前最短估计' }),
        distStrip('dist 表（∞ 表示未到达）', dist, curNode >= 0 ? curNode : -1),
        strip('双端队列 deque（左端=队头，右端=队尾）', dItems, { caption: `队列长度 ${dq.length}；左端弹出，0 边左插、1 边右插` })
      ]
    }

    t.push('init', `源点 ${s} 的 dist=0，先放入空双端队列队首。`, snap(), { vars: { s, dqSize: 0 }, phase: '初始化' })
    while (dq.length) {
      const u = dq.shift()!
      curNode = u
      edgeHi = null
      t.push('pop', `从队头弹出节点 ${u}（当前 dist[${u}]=${dist[u]}），队列剩余 [${dq.join(', ') || '空'}]。`, snap(), { vars: { u, d: dist[u], dqSize: dq.length }, phase: '队头出队' })
      for (const [v, w] of adj[u]) {
        const nd = dist[u] + w
        const improve = nd < dist[v]
        edgeHi = { u, v, s: improve ? 'active' : 'compare' }
        t.push('check', `看 ${u}→${v}（权重 ${w}）：${dist[u]}+${w}=${nd} ${improve ? '<' : '≥'} dist[${v}]=${dText(dist[v])}，${improve ? '可以松弛' : '跳过该边'}。`, snap(v, improve ? 'compare' : 'muted'), { vars: { u, v, w, nd }, phase: '检查邻边' })
        if (improve) {
          dist[v] = nd
          edgeHi = { u, v, s: 'good' }
          t.push('relax', `dist[${v}] 更新为 ${nd}（由节点 ${u} 经权重 ${w} 的边到达）。`, snap(v, 'good'), { vars: { u, v, w, now: nd }, phase: '更新距离' })
          if (w === 0) {
            dq.unshift(v)
            t.push('push0', `边 ${u}→${v} 权重为 0，距离没有增加，把 ${v} 插到队首（当前队头优先处理它）。`, snap(v, 'good'), { vars: { v, end: 'front', dqSize: dq.length }, phase: '插队首' })
          } else {
            dq.push(v)
            t.push('push1', `边 ${u}→${v} 权重为 1，距离加 1，把 ${v} 追加到队尾。`, snap(v, 'good'), { vars: { v, end: 'back', dqSize: dq.length }, phase: '排队尾' })
          }
        }
      }
      edgeHi = null
    }
    const finiteSum = dist.filter((d) => d < INF / 2).reduce((a, b) => a + b, 0)
    const stdout = outLine(dist)
    curNode = -1
    return t.done('output', stdout, snap(), `0-1 BFS 结束：队列已空，有限最短距离之和为 ${finiteSum}，输出为 [${stdout}]。`)
  }
}

const bellmanFordAlgo: Algorithm = {
  ...catalogItem('bellman-ford'),
  idea: '有负权边时，谁最先看起来最近不再可靠，干脆每一轮把所有边挨个试一遍松弛。边数最多 n-1 的简单最短路最多经过 n-1 条边，所以 n-1 轮后必定收敛。第 n 轮若还能把某个距离改小，说明图里存在从源点可达的负权环。',
  pattern: '一轮扫全边，扫满 n-1 遍；第 n 遍还能松，必有负环。',
  invariant: '第 r 轮全边松弛结束后，dist[v] 不大于任何“最多经过 r 条边”的源点到 v 路径长度；若第 n 轮仍发生松弛，则存在可达负环。',
  pitfalls: [
    '对 dist[u]=∞ 的不可达端点必须先跳过，否则 ∞ 加负权会出现伪松弛。',
    '本轮内顺序松弛会立刻影响后面的边，这是正常现象，与代码中边表固定顺序保持一致即可。',
    '负环检测只覆盖从源点 s 可达的负环；不可达分量里的负环不会令 s 的最短路无意义。'
  ],
  problems: [
    { title: 'LeetCode 787. K 站中转内最便宜的航班', url: 'https://leetcode.cn/problems/cheapest-flights-within-k-stops/' },
    { title: 'LeetCode 743. 网络延迟时间', url: 'https://leetcode.cn/problems/network-delay-time/' },
    { title: 'LeetCode 399. 除法求值', url: 'https://leetcode.cn/problems/evaluate-division/' }
  ],
  inputHint: '第一行 n m s（节点 0..n-1、m 条有向边、源点 s），随后 m 行每行 u v w（w 可为负）。若源点可达负环输出 NEG，否则输出一行 n 个最短距离（不可达为 INF）。',
  presets: [
    {
      label: '含负权边但无负环',
      stdin: '5 7 0\n0 1 4\n0 2 5\n1 2 -3\n2 3 4\n1 4 6\n3 4 2\n4 1 -2\n',
      expected: '0 4 1 5 7'
    },
    {
      label: '不可达负边不误判负环',
      stdin: '5 5 0\n0 1 3\n1 2 -2\n2 0 1\n3 4 -5\n0 2 10\n',
      expected: '0 3 1 INF INF'
    },
    {
      label: '源点可达负环输出 NEG',
      stdin: '4 5 0\n0 1 2\n1 2 -2\n2 1 1\n2 3 4\n0 3 10\n',
      expected: 'NEG'
    }
  ],
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;
const long long INF = (long long)4e14;

int main() {
    int n, m, s;
    if (scanf("%d %d %d", &n, &m, &s) != 3) return 0;
    vector<array<long long, 3>> edges(m);
    for (int i = 0; i < m; i++) {
        scanf("%lld %lld %lld", &edges[i][0], &edges[i][1], &edges[i][2]);
    }
    sort(edges.begin(), edges.end());
    vector<long long> dist(n, INF);
    dist[s] = 0;
    bool neg = false;
@@round|for (int r = 1; r <= n; r++) {
        bool changed = false;
@@edge|        for (auto [u, v, w] : edges) {
@@check|            long long nd = dist[u] >= INF ? INF : dist[u] + w;
            if (nd < dist[v]) {
@@relax|                dist[v] = nd;
                changed = true;
            }
        }
        if (r == n && changed) {
@@negCycle|            neg = true;
        }
    }
    if (neg) { puts("NEG"); return 0; }
@@output|    for (int i = 0; i < n; i++) {
        if (i) printf(" ");
        if (dist[i] >= INF) printf("INF");
        else printf("%lld", dist[i]);
    }
    putchar(10);
}
`,
    py: `
import sys

data = list(map(int, sys.stdin.read().split()))
n, m, s = data[0], data[1], data[2]
edges = []
for i in range(m):
    u, v, w = data[3+3*i:6+3*i]
    edges.append((u, v, w))
edges.sort()
INF = 10**12
dist = [INF] * n
dist[s] = 0
neg = False
@@round|for r in range(1, n + 1):
    changed = False
@@edge|    for u, v, w in edges:
@@check|        nd = INF if dist[u] >= INF else dist[u] + w
        if nd < dist[v]:
@@relax|            dist[v] = nd
            changed = True
    if r == n and changed:
@@negCycle|        neg = True
out = []
for x in dist:
    if x >= INF:
        out.append('INF')
    else:
        out.append(str(x))

if neg:
    print('NEG')
else:
@@output|    print(' '.join(out))
`
  },
  run(stdin) {
    const { n, m, s, edges: rawEdges } = parseNms(stdin)
    const edges = [...rawEdges].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
    const pos = fixedPositions(n)
    const dist = Array<number>(n).fill(INF)
    dist[s] = 0
    let curEdge = -1
    let curState: Tone = 'normal'
    const t = new Tracer()

    const snap = (): View[] => {
      const nodes: GraphNodeV[] = Array.from({ length: n }, (_, i) => ({
        id: String(i), label: String(i), sub: `d=${dText(dist[i])}`, x: pos[i].x, y: pos[i].y,
        s: curEdge >= 0 && i === edges[curEdge][1] ? (curState === 'good' ? 'good' : 'compare') : i === s ? 'active' : 'normal'
      }))
      const gEdges: GraphEdgeV[] = edges.map(([u, v, w], idx) => ({
        from: String(u), to: String(v), label: String(w), directed: true, curved: false,
        s: idx === curEdge ? curState : 'normal'
      }))
      return [
        graph('有向图（边标签为权重）', nodes, gEdges, { directed: true, caption: '每轮按下方固定边表顺序松弛；蓝色候选、绿色成功松弛' }),
        distStrip('dist 表', dist, curEdge >= 0 ? edges[curEdge][1] : -1),
        strip('固定顺序边表 (u→v, w)', edges.map(([u, v, w], i) => ({ label: `${u}→${v}`, sub: `w=${w}`, s: i === curEdge ? curState : i < curEdge ? 'done' : 'normal' })), { caption: `共 ${m} 条边` })
      ]
    }

    t.push('round', `源点 ${s} 的 dist=0，其余为 ∞；按字典序固定边表，准备执行 n=${n} 轮（第 n 轮兼作负环检验）。`, snap(), { vars: { s, n, m }, phase: '初始化' })
    let neg = false
    for (let r = 1; r <= n; r++) {
      let changed = false
      const startDist = outLine(dist.map((d) => (d >= INF / 2 ? -1 : d)))
      t.push('round', r < n ? `开始第 ${r}/${n - 1} 轮松弛：目标是把最多用 ${r} 条边的最短路传播出去。` : `开始第 ${n} 轮额外负环检验：前 ${n - 1} 轮后理论上已无改进，若本轮还能松弛即存在可达负环。`, snap(), { vars: { round: r, maxRound: n }, phase: r < n ? '常规轮次' : '负环检验' })
      for (let i = 0; i < m; i++) {
        const [u, v, w] = edges[i]
        curEdge = i
        const nd = dist[u] >= INF / 2 ? INF : dist[u] + w
        const improve = nd < dist[v]
        curState = improve ? 'good' : 'compare'
        const why = dist[u] >= INF / 2 ? `起点 ${u} 仍不可达（dist=∞），不能经它松弛` : improve ? `${dist[u]}+(${w})=${nd} < dist[${v}]=${dText(dist[v])}` : `${dText(nd)} 不比当前 dist[${v}]=${dText(dist[v])} 更小`
        t.push('check', `第 ${r} 轮边 ${u}→${v}（w=${w}）：${why}，${improve ? '执行松弛' : '本轮此边不变'}。`, snap(), { vars: { round: r, u, v, w, nd: nd >= INF / 2 ? '∞' : nd }, phase: r === n ? '负环检验' : `第${r}轮` })
        if (improve) {
          const old = dist[v]
          dist[v] = nd
          changed = true
          t.push('relax', `dist[${v}] 从 ${dText(old)} 变为 ${nd}${r === n ? '（第 n 轮仍松弛！）' : ''}。`, snap(), { vars: { round: r, v, from: dText(old), to: nd }, phase: r === n ? '负环信号' : '有效松弛' })
        }
      }
      curEdge = -1
      curState = 'normal'
      if (r === n && changed) {
        neg = true
        t.push('negCycle', `第 ${n} 轮边表扫描后仍发生距离下降，判定从源点 ${s} 可达负权环，输出 NEG。`, snap(), { vars: { round: r, neg: true }, phase: '判定负环' })
      } else {
        const changedInfo = changed ? '本轮有改进，继续下一轮' : '本轮零改进，距离已收敛'
        t.push('round', `第 ${r} 轮扫描结束（起始快照校验 [${startDist}]）：${changedInfo}。`, snap(), { vars: { round: r, changed }, phase: '轮次小结' })
      }
    }
    const stdout = neg ? 'NEG' : outLine(dist)
    const finiteSum = dist.filter((d) => d < INF / 2).reduce((a, b) => a + b, 0)
    return t.done('output', stdout, snap(), neg ? `检测到从源点 ${s} 可达的负环，最短路无有限下界，输出 NEG。` : `未检出可达负环，最短距离之和为 ${finiteSum}，最终 dist=[${stdout}]。`)
  }
}

const floydWarshallAlgo: Algorithm = {
  ...catalogItem('floyd-warshall'),
  idea: '求所有点对之间的最短路，可以慢慢扩大“允许经过的中转点集合”。第 k 阶段只允许中转点是 0..k，于是从 i 到 j 要么不经过 k，要么拆成 i→k 与 k→j 两段拼起来。只要依次尝试 d[i][k] + d[k][j] 是否比当前 d[i][j] 更小，就能把新中转点带来的绕行收益填进矩阵。',
  pattern: '外层中转 k，内层全点对 i,j；i→k→j 更短就改写。',
  invariant: '第 k 轮结束后，d[i][j] 等于只允许使用中间节点 0..k 时 i 到 j 的最短距离；矩阵始终保存当前已发现的最短路径长度。',
  pitfalls: [
    '中转点 k 必须放在最外层循环，写进内层会破坏动态规划阶段定义。',
    'i==j 的对角线初始化为 0，输入自环边要用 min 合并，不存在的边初始化为 ∞。',
    '加上 ∞ 前先判断两段是否可达，且本题矩阵允许负边但不能有负环（否则最短路无定义）。'
  ],
  problems: [
    { title: 'LeetCode 1334. 阈值距离内邻居最少的城市', url: 'https://leetcode.cn/problems/find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance/' },
    { title: 'LeetCode 1462. 课程表 IV', url: 'https://leetcode.cn/problems/course-schedule-iv/' },
    { title: 'LeetCode 787. K 站中转内最便宜的航班', url: 'https://leetcode.cn/problems/cheapest-flights-within-k-stops/' }
  ],
  inputHint: '第一行 n m（n 个节点 0..n-1、m 条有向边），随后 m 行每行 u v w（允许负边，保证无负环）。输出一行 n*n 个值：距离矩阵按行优先展开 d[0][0..n-1], d[1][0..n-1]…（空格分隔，不可达为 INF）。',
  presets: [
    {
      label: '经典四点多源最短路',
      stdin: '4 7\n0 1 3\n0 2 10\n1 2 1\n1 3 4\n2 3 2\n3 0 2\n2 0 5\n',
      expected: '0 3 4 6 5 0 1 3 4 7 0 2 2 5 6 0'
    },
    {
      label: '不连通图保留 INF',
      stdin: '4 4\n0 1 5\n0 2 2\n1 3 1\n2 3 7\n',
      expected: '0 5 2 6 INF 0 INF 1 INF INF 0 7 INF INF INF 0'
    },
    {
      label: '含负边的多中转绕行',
      stdin: '5 8\n0 1 2\n0 3 6\n1 2 -2\n2 3 3\n3 4 -1\n4 1 4\n4 0 5\n1 4 9\n',
      expected: '0 2 0 3 2 5 0 -2 1 0 7 6 0 3 2 4 3 1 0 -1 5 4 2 5 0'
    }
  ],
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;
const long long INF = (long long)4e14;

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<vector<long long>> d(n, vector<long long>(n, INF));
    for (int i = 0; i < m; i++) {
        long long u, v, w;
        scanf("%lld %lld %lld", &u, &v, &w);
        d[u][v] = min(d[u][v], w);
    }
@@init|for (int i = 0; i < n; i++) d[i][i] = 0;
    for (int k = 0; k < n; k++) {
@@kStart|        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
@@try|                long long via = (d[i][k] >= INF || d[k][j] >= INF) ? INF : d[i][k] + d[k][j];
                if (via < d[i][j]) {
@@update|                    d[i][j] = via;
                }
            }
        }
    }
@@output|    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            if (i * n + j) printf(" ");
            if (d[i][j] >= INF) printf("INF");
            else printf("%lld", d[i][j]);
        }
    }
    putchar(10);
}
`,
    py: `
import sys

data = list(map(int, sys.stdin.read().split()))
n, m = data[0], data[1]
INF = 10**12
d = [[INF] * n for _ in range(n)]
for i in range(m):
    u, v, w = data[2+3*i:5+3*i]
    d[u][v] = min(d[u][v], w)
@@init|for i in range(n):
    d[i][i] = 0
for k in range(n):
@@kStart|    for i in range(n):
        for j in range(n):
@@try|            if d[i][k] >= INF or d[k][j] >= INF:
                via = INF
            else:
                via = d[i][k] + d[k][j]
            if via < d[i][j]:
@@update|                d[i][j] = via

out_parts = []
for i in range(n):
    row_text = []
    for j in range(n):
        if d[i][j] >= INF:
            row_text.append('INF')
        else:
            row_text.append(str(d[i][j]))
    out_parts.append(' '.join(row_text))
@@output|print(' '.join(out_parts))
`
  },
  run(stdin) {
    const a = ints(stdin)
    const n = a[0]
    const m = a[1]
    const rawEdges: number[][] = []
    for (let i = 0; i < m; i++) rawEdges.push(a.slice(2 + 3 * i, 5 + 3 * i))
    const pos = fixedPositions(n)
    const d: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(INF))
    for (let i = 0; i < n; i++) d[i][i] = 0
    for (const [u, v, w] of rawEdges) d[u][v] = Math.min(d[u][v], w)

    let k = -1
    let ci = -1
    let cj = -1
    let updated = false
    const t = new Tracer()

    const matrixView = () => grid('距离矩阵 d[i][j]', d.map((row, r) => row.map((v, c) => {
      let s: Tone = k >= 0 && (r === k || c === k) ? 'muted' : 'normal'
      if (ci >= 0 && ((r === ci && c === k) || (r === k && c === cj))) s = 'window'
      if (ci >= 0 && r === ci && c === cj) s = updated ? 'good' : 'compare'
      return cell(dText(v), s)
    })), {
      caption: k >= 0 ? `当前中转点 k=${k}：暗色为第 k 行列上下文，方框窗口色为 (i,k)/(k,j)，目标格 (i,j)=(${ci},${cj}) 即时更新` : '对角线为 0，∞ 表示暂不可达'
    })

    const graphView = (): View => {
      const nodes: GraphNodeV[] = Array.from({ length: n }, (_, idx) => ({
        id: String(idx), label: String(idx),
        sub: ci >= 0 ? `d(${ci},${idx})=${dText(d[ci][idx])}` : `→${idx}`,
        x: pos[idx].x, y: pos[idx].y,
        s: idx === k ? 'active' : idx === ci || idx === cj ? 'compare' : 'normal'
      }))
      const gEdges: GraphEdgeV[] = rawEdges.map(([u, v, w]) => ({ from: String(u), to: String(v), label: String(w), s: 'normal', directed: true }))
      if (ci >= 0 && ci !== k) {
        gEdges.push({ from: String(ci), to: String(k), label: `d=${dText(d[ci][k])}`, s: updated ? 'good' : 'compare', directed: true, curved: true })
      }
      if (k >= 0 && cj >= 0 && k !== cj) {
        gEdges.push({ from: String(k), to: String(cj), label: `d=${dText(d[k][cj])}`, s: updated ? 'good' : 'compare', directed: true, curved: true })
      }
      return graph('原图与当前 i→k→j 两段拼接', nodes, gEdges, {
        directed: true,
        caption: k >= 0 && ci >= 0 ? `蓝色/绿色弧线标出经中转点 ${k} 的 i=${ci}→k=${k}→j=${cj}（标签为当前矩阵段长）` : `中转点 k=${k} 已高亮`
      })
    }
    const snap = (): View[] => [matrixView(), graphView()]

    t.push('init', `初始化 n=${n} 的距离矩阵：对角线置 0，边权写入 d[u][v]，其余为 ∞。`, snap(), { vars: { n, m }, phase: '初始化' })
    for (let kk = 0; kk < n; kk++) {
      k = kk; ci = -1; cj = -1; updated = false
      t.push('kStart', `开放第 ${kk} 号中转点：从现在起允许路径中间经过 0..${kk}，重点尝试绕经节点 ${kk} 的两段拼接。`, snap(), { vars: { k: kk }, phase: '中转阶段' })
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          ci = i; cj = j
          const a1 = d[i][k]
          const a2 = d[k][j]
          const via = a1 >= INF / 2 || a2 >= INF / 2 ? INF : a1 + a2
          updated = via < d[i][j]
          const reason = a1 >= INF / 2 || a2 >= INF / 2 ? 'i→k 或 k→j 不可达，拼接无意义' : updated ? `${a1}+${a2}=${via} < 原 d[${i}][${j}]=${d[i][j]}，矩阵立即改写` : `${via} ≥ 当前 d[${i}][${j}]=${d[i][j]}，保留原值`
          t.push('try', `对 (i,j)=(${i},${j}) 检查绕行 ${i}→${k}→${j}：${reason}。`, snap(), { vars: { k, i, j, via: dText(via), now: dText(d[i][j]) }, phase: `k=${k} 松弛` })
          if (updated) {
            const old = d[i][j]
            d[i][j] = via
            t.push('update', `矩阵格子 (${i},${j}) 立即从 ${dText(old)} 更新为 ${via}（i→${k} 段 ${a1}，${k}→j 段 ${a2}）。`, snap(), { vars: { k, i, j, from: dText(old), to: via }, phase: '写入更优值' })
          }
        }
      }
    }
    ci = -1; cj = -1; k = n - 1; updated = false
    let pairSum = 0
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && d[i][j] < INF / 2) pairSum += d[i][j]
    const stdout = outLine(d.flat())
    return t.done('output', stdout, snap(), `全部 n=${n} 个中转阶段完成；所有可达有序点对（不含对角线）的最短距离之和为 ${pairSum}，矩阵已按行输出。`)
  }
}

const kruskalAlgo: Algorithm = {
  ...catalogItem('kruskal'),
  idea: '最小生成树不必先选定根，直接把所有边按权重从小到大排好队。依次看最小的边，只要它的两个端点目前不在同一个连通分量里，就把它接进森林；否则两端已连通，接了只会成环，果断拒绝。并查集让“是否同组”和“合并两组”都近乎 O(1)。',
  pattern: '边按权排队，异根就合并，同根必成环。',
  invariant: '任意时刻已选边集构成一个森林（无环），且每条已选边都属于当前图的一棵最小生成树；若图连通，最终恰好选出 n-1 条边。',
  pitfalls: [
    '排序比较的是边权，但 tuple 第二三元素也要统一方向，且自环会被并查集直接判为同根拒绝。',
    '并查集判断的是根节点是否相同，不能只看父指针 parent[u] == parent[v] 而不做 find。',
    '不连通图选不满 n-1 条边，只得到最小生成森林，本题约定输出 -1。'
  ],
  problems: [
    { title: 'LeetCode 1584. 连接所有点的最小费用', url: 'https://leetcode.cn/problems/min-cost-to-connect-all-points/' },
    { title: 'LeetCode 1489. 找到最小生成树里的关键边和伪关键边', url: 'https://leetcode.cn/problems/find-critical-and-pseudo-critical-edges-in-minimum-spanning-tree/' }
  ],
  inputHint: '第一行 n m（n 个节点 0..n-1、m 条无向边），随后 m 行每行 u v w（w 可为负或 0）。输出一个整数：最小生成树总权重；若图不连通输出 -1。',
  presets: [
    {
      label: '含负权边与环边拒绝',
      stdin: '5 8\n0 1 4\n0 2 3\n1 2 2\n1 3 5\n2 3 7\n2 4 1\n3 4 -2\n0 4 6\n',
      expected: '4'
    },
    {
      label: '零权边与同权决胜',
      stdin: '5 7\n0 1 0\n1 2 0\n0 2 1\n2 3 2\n3 4 2\n2 4 3\n0 4 4\n',
      expected: '4'
    },
    {
      label: '不连通森林输出 -1',
      stdin: '6 6\n0 1 2\n1 2 3\n2 0 4\n3 4 1\n4 5 2\n3 5 5\n',
      expected: '-1'
    }
  ],
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

struct DSU {
    vector<int> p;
    DSU(int n) : p(n) { iota(p.begin(), p.end(), 0); }
    int find(int x) {
        return p[x] == x ? x : p[x] = find(p[x]);
    }
    bool unite(int a, int b) {
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;
        p[rb] = ra;
        return true;
    }
};

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<array<long long, 3>> edges;
    for (int i = 0; i < m; i++) {
        long long u, v, w;
        scanf("%lld %lld %lld", &u, &v, &w);
        edges.push_back({w, u, v});
    }
@@sort|sort(edges.begin(), edges.end());
@@init|DSU dsu(n);
    long long total = 0;
    int used = 0;
@@consider|for (auto [w, u, v] : edges) {
@@find|        bool ok = dsu.unite(u, v);
@@reject|        if (!ok) continue;
@@accept|        total += w;
        used++;
    }
@@output|    if (used == n - 1) printf("%lld", total);
    else printf("-1");
    putchar(10);
}
`,
    py: `
import sys

def find(p, x):
    while p[x] != x:
        x = p[x]
    return x

def unite(p, a, b):
    ra, rb = find(p, a), find(p, b)
    if ra == rb:
        return False
    p[rb] = ra
    return True

data = list(map(int, sys.stdin.read().split()))
n, m = data[0], data[1]
edges = []
for i in range(m):
    u, v, w = data[2+3*i:5+3*i]
    edges.append((w, u, v))
@@sort|edges.sort()
@@init|parent = list(range(n))
total = 0
used = 0
@@consider|for w, u, v in edges:
@@find|    ok = unite(parent, u, v)
@@reject|    if not ok: continue
@@accept|    total += w
    used += 1
@@output|print(total if used == n - 1 else -1)
`
  },
  run(stdin) {
    const a = ints(stdin)
    const n = a[0]
    const m = a[1]
    const edges: [number, number, number][] = []
    for (let i = 0; i < m; i++) {
      const [u, v, w] = a.slice(2 + 3 * i, 5 + 3 * i)
      edges.push([w, u, v])
    }
    edges.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2])
    const pos = fixedPositions(n)
    const parent = Array.from({ length: n }, (_, i) => i)
    const findRoot = (x: number): number => {
      let r = x
      while (parent[r] !== r) r = parent[r]
      return r
    }
    const status = Array<'pending' | 'accept' | 'reject'>(m).fill('pending')
    const chosen = new Set<number>()
    let cur = -1
    let total = 0
    let used = 0
    const t = new Tracer()

    const snap = (): View[] => {
      const nodes: GraphNodeV[] = Array.from({ length: n }, (_, i) => ({
        id: String(i), label: String(i), sub: `根=${findRoot(i)}`, x: pos[i].x, y: pos[i].y,
        s: cur >= 0 && (edges[cur][1] === i || edges[cur][2] === i) ? (status[cur] === 'reject' ? 'bad' : 'active') : used > 0 && chosen.size ? 'normal' : 'normal'
      }))
      const gEdges: GraphEdgeV[] = edges.map(([w, u, v], i) => ({
        from: String(u), to: String(v), label: String(w),
        s: i === cur ? (status[i] === 'reject' ? 'bad' : status[i] === 'accept' ? 'path' : 'compare') : chosen.has(i) ? 'path' : status[i] === 'reject' ? 'muted' : 'normal'
      }))
      const statusName = (i: number) => (status[i] === 'accept' ? '已选' : status[i] === 'reject' ? '拒绝' : '待判')
      return [
        graph('无向图与生成森林（path=已选边）', nodes, gEdges, { caption: '节点下方“根”为并查集当前集合代表元' }),
        strip('按权重升序的边表', edges.map(([w, u, v], i) => ({ label: `${u}–${v}`, sub: `w=${w} · ${statusName(i)}`, s: i === cur ? (status[i] === 'reject' ? 'bad' : 'active') : status[i] === 'accept' ? 'good' : status[i] === 'reject' ? 'muted' : 'normal' })), { caption: '绿色已接受，暗色已因成环拒绝' }),
        arr('并查集连通根（每点所属分量）', Array.from({ length: n }, (_, i) => cell(findRoot(i), i === 0 ? 'normal' : 'normal', undefined, `点 ${i}`)), { caption: `已选边数 ${used}/${Math.max(0, n - 1)}，当前总权重 ${total}` })
      ]
    }

    t.push('sort', `把 ${m} 条边按 (w,u,v) 字典序排序，从小到大依次考虑。`, snap(), { vars: { m, firstW: edges[0]?.[0] ?? 0 }, phase: '排序边表' })
    t.push('init', `并查集初始化：每个节点自成一组，初始生成森林总权重为 0。`, snap(), { vars: { used: 0, total: 0 }, phase: '初始化' })
    for (let i = 0; i < m; i++) {
      const [w, u, v] = edges[i]
      cur = i
      t.push('consider', `考察第 ${i + 1} 小的边 ${u}–${v}（权重 ${w}）：检查两端是否在已有森林中连通。`, snap(), { vars: { u, v, w }, phase: '考察候选边' })
      const ra = findRoot(u)
      const rb = findRoot(v)
      const ok = ra !== rb
      if (ok) parent[rb] = ra
      t.push('find', `find(${u})=${ra}，find(${v})=${rb}：${ok ? `根不同，将根 ${rb} 合并到根 ${ra} 下` : `根相同（都是 ${ra}），加入必成环`}。`, snap(), { vars: { u, v, ra, rb, ok }, phase: '并查集判定' })
      if (!ok) {
        status[i] = 'reject'
        t.push('reject', `拒绝边 ${u}–${v}（w=${w}）：两个端点同属分量 ${ra}，加入会形成环，总权重保持 ${total}。`, snap(), { vars: { u, v, w, total }, phase: '拒绝成环边' })
        continue
      }
      status[i] = 'accept'
      chosen.add(i)
      total += w
      used++
      t.push('accept', `接受边 ${u}–${v}（w=${w}）连接两个不同分量，累计总权重变为 ${total}，已选边数 ${used}。`, snap(), { vars: { u, v, w, total, used }, phase: '接入森林' })
    }
    cur = -1
    const connected = used === n - 1
    const stdout = connected ? String(total) : '-1'
    return t.done('output', stdout, snap(), connected ? `最小生成树完成：共 ${used} 条边连接 ${n} 个节点，最小生成树总权重为 ${total}。` : `图不连通：只选出 ${used} 条边（小于 n-1=${n - 1}），得到生成森林，约定输出 -1。`)
  }
}

const primAlgo: Algorithm = {
  ...catalogItem('prim'),
  idea: '从任意起点 s 种下一棵小树一星半点，然后只盯着“一头在树内、一头在树外”的切边。每次挑权重最小的切边，把树外的端点拉进树里，再把新节点带来的新切边放进小顶堆。这像 Dijkstra 的队列版，只是距离定义从“到源点路径总长”换成“直接接入树的一条边权”。',
  pattern: '树内一点、树外一点，最小蓝边把树撑大一圈。',
  invariant: '任意时刻 inTree=true 的节点与已选边构成一棵树；每条被选切边 (u,v) 在选出时满足：u 在树内、v 不在树内，且权重是所有当前切边中最小的。',
  pitfalls: [
    '堆里会残留旧切边（一端或两端后来都已进树），弹出时必须检查 !inTree[v]。',
    'Prim 是贪心选最小切边，要求图无向；把有向图直接套进来语义就不对。',
    '起点所在的连通块若不含全部 n 个点，used 达不到 n，本题约定输出 -1。'
  ],
  problems: [
    { title: 'LeetCode 1584. 连接所有点的最小费用', url: 'https://leetcode.cn/problems/min-cost-to-connect-all-points/' },
    { title: 'LeetCode 1489. 找到最小生成树里的关键边和伪关键边', url: 'https://leetcode.cn/problems/find-critical-and-pseudo-critical-edges-in-minimum-spanning-tree/' }
  ],
  inputHint: '第一行 n m s（n 个节点 0..n-1、m 条无向边、起点 s），随后 m 行每行 u v w（w 可为负或 0）。输出一个整数：最小生成树总权重；若无法连通全部节点输出 -1。',
  presets: [
    {
      label: '切边扩张与旧堆项跳过',
      stdin: '5 8 0\n0 1 4\n0 2 3\n1 2 2\n1 3 5\n2 3 7\n2 4 1\n3 4 -2\n0 4 6\n',
      expected: '4'
    },
    {
      label: '零权与同权切边',
      stdin: '5 7 1\n0 1 0\n1 2 0\n0 2 1\n2 3 2\n3 4 2\n2 4 3\n0 4 4\n',
      expected: '4'
    },
    {
      label: '起点分量不连通全图',
      stdin: '7 9 0\n0 1 1\n0 2 2\n1 2 3\n1 3 4\n2 3 5\n0 3 6\n4 5 2\n5 6 3\n4 6 4\n',
      expected: '-1'
    }
  ],
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m, s;
    if (scanf("%d %d %d", &n, &m, &s) != 3) return 0;
    vector<vector<pair<int, long long>>> adj(n);
    for (int i = 0; i < m; i++) {
        int u, v;
        long long w;
        scanf("%d %d %lld", &u, &v, &w);
        adj[u].push_back({v, w});
        adj[v].push_back({u, w});
    }
    for (auto &row : adj) sort(row.begin(), row.end());
    vector<int> inTree(n, 0);
    long long total = 0;
    int used = 1;
    inTree[s] = 1;
    using Cand = tuple<long long, int, int>;
    priority_queue<Cand, vector<Cand>, greater<Cand>> pq;
@@init|for (auto [v, w] : adj[s]) pq.push({w, s, v});
    while (!pq.empty() && used < n) {
@@pop|        auto [w, u, v] = pq.top(); pq.pop();
@@skip|        if (inTree[v]) continue;
@@take|        inTree[v] = 1;
        total += w;
        used++;
        for (auto [to, nw] : adj[v]) {
@@push|            if (!inTree[to]) pq.push({nw, v, to});
        }
    }
@@output|    if (used == n) printf("%lld", total);
    else printf("-1");
    putchar(10);
}
`,
    py: `
import sys
import heapq

data = list(map(int, sys.stdin.read().split()))
n, m, s = data[0], data[1], data[2]
adj = [[] for _ in range(n)]
for i in range(m):
    u, v, w = data[3+3*i:6+3*i]
    adj[u].append((v, w))
    adj[v].append((u, w))
for row in adj:
    row.sort()
in_tree = [0] * n
total = 0
used = 1
in_tree[s] = 1
pq = []
@@init|for v, w in adj[s]:
    heapq.heappush(pq, (w, s, v))
while pq and used < n:
@@pop|    w, u, v = heapq.heappop(pq)
@@skip|    if in_tree[v]:
        continue
@@take|    in_tree[v] = 1
    total += w
    used += 1
    for to, nw in adj[v]:
@@push|        if not in_tree[to]:
            heapq.heappush(pq, (nw, v, to))
@@output|print(total if used == n else -1)
`
  },
  run(stdin) {
    const a = ints(stdin)
    const n = a[0]
    const m = a[1]
    const s = a[2]
    const rawEdges: number[][] = []
    const adj: [number, number][][] = Array.from({ length: n }, () => [])
    for (let i = 0; i < m; i++) {
      const [u, v, w] = a.slice(3 + 3 * i, 6 + 3 * i)
      rawEdges.push([u, v, w])
      adj[u].push([v, w]); adj[v].push([u, w])
    }
    for (const row of adj) row.sort((x, y) => x[0] - y[0] || x[1] - y[1])
    const pos = fixedPositions(n)
    const inTree = Array<boolean>(n).fill(false)
    inTree[s] = true
    let pq: [number, number, number][] = []
    for (const [v, w] of adj[s]) pq.push([w, s, v])
    pq.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2])
    const treePairs = new Set<string>()
    const keyOf = (a1: number, b1: number) => (a1 < b1 ? `${a1}-${b1}` : `${b1}-${a1}`)
    let cur: [number, number, number] | null = null
    let curTone: Tone = 'normal'
    let total = 0
    let used = 1
    const t = new Tracer()

    const snap = (): View[] => {
      const nodes: GraphNodeV[] = Array.from({ length: n }, (_, i) => {
        let best = INF
        for (const [w, , v] of pq) if (v === i && w < best) best = w
        return {
          id: String(i), label: String(i), sub: `d=${dText(best)}`, x: pos[i].x, y: pos[i].y,
          s: inTree[i] ? 'done' : cur && cur[2] === i ? 'compare' : 'normal'
        }
      })
      const seen = new Set<string>()
      const gEdges: GraphEdgeV[] = []
      for (const [u, v, w] of rawEdges) {
        const k0 = keyOf(u, v)
        if (seen.has(k0)) continue
        seen.add(k0)
        let sTone: Tone = 'normal'
        if (cur && keyOf(cur[1], cur[2]) === k0) sTone = curTone
        else if (treePairs.has(k0)) sTone = 'path'
        gEdges.push({ from: String(u), to: String(v), label: String(w), s: sTone })
      }
      return [
        graph('Prim 蓝边扩张树（绿=树节点，path=树边）', nodes, gEdges, { caption: '节点 d 为当前连接它进树的最小候选切边权重，无候选则为 ∞' }),
        strip('切边候选小顶堆（w, u, v）', pq.map((it, i) => ({ label: `${it[1]}→${it[2]}`, sub: `w=${it[0]}`, s: i === 0 ? 'active' : 'window' })), { caption: `队列中 ${pq.length} 条切边候选，顶部为当前最小切边` }),
        arr('inTree 节点是否在树内', inTree.map((v, i) => cell(v ? 1 : 0, v ? 'done' : 'muted', undefined, `节点 ${i}`)), { caption: `树内节点 ${used}/${n}，当前 MST 权重 ${total}` })
      ]
    }

    t.push('init', `从起点 ${s} 开始：inTree[${s}]=1，把它连向树外的所有邻边作为初始切边压入小顶堆。`, snap(), { vars: { s, used, pqSize: pq.length }, phase: '初始化' })
    while (pq.length && used < n) {
      pq.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2])
      const [w, u, v] = pq.shift()!
      cur = [w, u, v]
      curTone = 'compare'
      t.push('pop', `弹出最小切边候选 (w=${w}, ${u}→${v})：树内端 ${u}，树外候选端 ${v}，当前权重 w=${w}。`, snap(), { vars: { w, u, v, pqSize: pq.length }, phase: '选最小切边' })
      if (inTree[v]) {
        curTone = 'muted'
        t.push('skip', `跳过候选 ${u}→${v}（w=${w}）：节点 ${v} 早已被拉进树内，再选这条边会成环（懒删除）。`, snap(), { vars: { w, u, v, inTree: true }, phase: '跳过旧切边' })
        continue
      }
      inTree[v] = true
      total += w
      used++
      treePairs.add(keyOf(u, v))
      curTone = 'good'
      t.push('take', `选中蓝边 ${u}–${v}（w=${w}）：节点 ${v} 加入生成树，累加后 MST 权重为 ${total}，树内节点数 ${used}。`, snap(), { vars: { u, v, w, total, used }, phase: '扩张生成树' })
      for (const [to, nw] of adj[v]) {
        if (!inTree[to]) {
          pq.push([nw, v, to])
          pq.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2])
          t.push('push', `新树内节点 ${v} 带来新的切边 ${v}→${to}（权重 ${nw}），目标 ${to} 尚在树外，压入候选堆。`, snap(), { vars: { from: v, to, nw, pqSize: pq.length }, phase: '补充切边' })
        }
      }
    }
    const connected = used === n
    const stdout = connected ? String(total) : '-1'
    cur = null
    return t.done('output', stdout, snap(), connected ? `全部 ${n} 个节点已进树，选出 ${used - 1} 条边，最小生成树总权重为 ${total}。` : `起点所在连通分量只有 ${used}/${n} 个节点，无法覆盖全图，输出 -1。`)
  }
}

const aStarAlgo: Algorithm = {
  ...catalogItem('a-star'),
  idea: '纯 Dijkstra 对所有方向一视同仁，离终点很远的路也会先探索。A* 给每个格子算一个优先级 f = g + h：g 是从起点走到这里的真实花费，h 是这里到终点的估计剩余花费（曼哈顿距离）。只要 h 从不高估真实剩余代价，第一个弹出终点时得到的 g 就是最短路径长度，同时大量探索被提前引向终点。',
  pattern: '真实已走 g 加上乐观估计 h，谁估价小谁先出队。',
  invariant: '网格四方向单位代价下，曼哈顿 h 是可采纳且一致的启发函数：closed 集合中每个格子的 g 都是真实最短路径代价；到达终点时 dist[goal] 即最短路径成本。',
  pitfalls: [
    '启发函数若高估真实剩余代价就失去最优性保证（例如单位格却用 h=3×曼哈顿距离）。',
    '进过优先队列不等于已访问完成，只有弹出并放入 closed 才算结算；closed 的旧堆项要跳过。',
    '只能沿四方向移动且权为 1 时曼哈顿距离才精确匹配，斜向或对角加权网格要换匹配的下界估计。'
  ],
  problems: [
    { title: 'LeetCode 1091. 二进制矩阵中的最短路径', url: 'https://leetcode.cn/problems/shortest-path-in-binary-matrix/' },
    { title: 'LeetCode 1631. 最小体力消耗路径', url: 'https://leetcode.cn/problems/path-with-minimum-effort/' },
    { title: 'LeetCode 1293. 网格中的最短路径', url: 'https://leetcode.cn/problems/shortest-path-in-a-grid-with-obstacles-elimination/' }
  ],
  inputHint: '第一行 R C sr sc tr tc（R 行 C 列网格，起点 (sr,sc)，终点 (tr,tc)，行列均从 0 开始），随后 R 行每行一个长度为 C 的字符串，. 表示可走、# 表示墙。输出一个整数：最短路径步数，无法到达输出 -1。',
  presets: [
    {
      label: '长墙迫使绕远路',
      stdin: '5 7 0 0 0 6\n...#...\n...#...\n...#...\n...#...\n.......\n',
      expected: '14'
    },
    {
      label: '多障碍启发式择优',
      stdin: '6 7 5 0 0 6\n...##..\n....#..\n.##....\n.#..##.\n.#.....\n...#...\n',
      expected: '11'
    },
    {
      label: '终点被墙封死输出 -1',
      stdin: '5 5 0 0 4 4\n.....\n.....\n.....\n.....#\n...##\n',
      expected: '-1'
    }
  ],
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;
const int INF = 1000000000;

int main() {
    int R, C, sr, sc, tr, tc;
    if (scanf("%d %d %d %d %d %d", &R, &C, &sr, &sc, &tr, &tc) != 6) return 0;
    vector<string> board(R);
    for (int i = 0; i < R; i++) { char buf[64]; scanf("%63s", buf); board[i] = buf; }
    auto h = [&](int r, int c) { return abs(r - tr) + abs(c - tc); };
    int N = R * C, start = sr * C + sc, goal = tr * C + tc;
    vector<int> dist(N, INF), par(N, -1), closed(N, 0);
    priority_queue<tuple<int, int, int, int>, vector<tuple<int, int, int, int>>, greater<tuple<int, int, int, int>>> pq;
    dist[start] = 0;
@@init|pq.push({h(sr, sc), h(sr, sc), sr, sc});
    int dr[4] = {1, -1, 0, 0}, dc[4] = {0, 0, 1, -1};
    while (!pq.empty()) {
@@pop|        auto [f, hv, r, c] = pq.top(); pq.pop();
        int u = r * C + c;
@@stale|        if (closed[u]) continue;
@@close|        closed[u] = 1;
        if (u == goal) {
@@goal|            break;
        }
        for (int d = 0; d < 4; d++) {
            int nr = r + dr[d], nc = c + dc[d];
            if (nr < 0 || nr >= R || nc < 0 || nc >= C || board[nr][nc] == '#') continue;
            int v = nr * C + nc;
@@neighbor|            int ng = dist[u] + 1;
@@relax|            if (!closed[v] && ng < dist[v]) {
                dist[v] = ng;
                par[v] = u;
                pq.push({ng + h(nr, nc), h(nr, nc), nr, nc});
            }
        }
    }
@@output|    printf("%d", dist[goal] >= INF ? -1 : dist[goal]); putchar(10);
}
`,
    py: `
import sys
import heapq

def h(r, c):
    return abs(r - tr) + abs(c - tc)

tokens = sys.stdin.read().split()
R, C, sr, sc, tr, tc = map(int, tokens[:6])
board = tokens[6:6+R]
INF = 10**9
start, goal = sr * C + sc, tr * C + tc
dist = [INF] * (R * C)
par = [-1] * (R * C)
closed = [0] * (R * C)
dist[start] = 0
pq = []
@@init|heapq.heappush(pq, (h(sr, sc), h(sr, sc), sr, sc))
dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
while pq:
@@pop|    f, hv, r, c = heapq.heappop(pq)
    u = r * C + c
@@stale|    if closed[u]: continue
@@close|    closed[u] = 1
    if u == goal:
@@goal|        break
    for dr, dc in dirs:
        nr, nc = r + dr, c + dc
        if not (0 <= nr < R and 0 <= nc < C) or board[nr][nc] == '#': continue
        v = nr * C + nc
@@neighbor|        ng = dist[u] + 1
@@relax|        if not closed[v] and ng < dist[v]:
            dist[v] = ng
            par[v] = u
            f_next = ng + h(nr, nc)
            heapq.heappush(pq, (f_next, h(nr, nc), nr, nc))
@@output|print(-1 if dist[goal] >= INF else dist[goal])
`
  },
  run(stdin) {
    const tokens = stdin.trim().split(/\s+/)
    const [R, C, sr, sc, tr, tc] = tokens.slice(0, 6).map(Number)
    const board = tokens.slice(6, 6 + R)
    const h = (r: number, c: number) => Math.abs(r - tr) + Math.abs(c - tc)
    const N = R * C
    const start = sr * C + sc
    const goal = tr * C + tc
    const dist = Array<number>(N).fill(INF)
    const par = Array<number>(N).fill(-1)
    const closed = Array<boolean>(N).fill(false)
    dist[start] = 0
    let pq: [number, number, number, number][] = [[h(sr, sc), h(sr, sc), sr, sc]]
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]
    let cur: [number, number] | null = null
    let goalClosed = false
    let showPath = false
    const t = new Tracer()

    const sortedPq = () => [...pq].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3])
    const buildViews = (finalPath: number[][] = []): View[] => {
      const pathSet = new Set(finalPath.map(([r, c]) => r * C + c))
      const frontier = new Set<number>()
      for (const [, , r, c] of sortedPq()) if (!closed[r * C + c]) frontier.add(r * C + c)
      const cells = board.map((rowStr, r) => Array.from({ length: C }, (_, c) => {
        const id = r * C + c
        const isWall = rowStr[c] === '#'
        const val = isWall ? '#' : id === start ? 'S' : id === goal ? 'G' : dist[id] < INF ? dist[id] + h(r, c) : '·'
        let sTone: Tone = isWall ? 'muted' : 'normal'
        if (!isWall) {
          if (closed[id]) sTone = 'done'
          if (frontier.has(id)) sTone = 'window'
        }
        if (cur && cur[0] === r && cur[1] === c) sTone = 'active'
        if (showPath && pathSet.has(id)) sTone = 'path'
        if (id === start || id === goal) sTone = showPath && pathSet.has(id) ? 'path' : sTone
        const sub = isWall ? undefined : `g=${dist[id] < INF ? dist[id] : '∞'}`
        return cell(val as string | number, sTone, undefined, sub)
      }))
      const seen = new Set<number>()
      const openItems: { label: string; sub: string; s: Tone }[] = []
      for (const [f, , r, c] of sortedPq()) {
        const id = r * C + c
        if (closed[id] || seen.has(id)) continue
        seen.add(id)
        openItems.push({ label: `(${r},${c})`, sub: `f=${f} · g=${dist[id]} · h=${h(r, c)}`, s: openItems.length === 0 ? 'active' : 'window' })
      }
      const views: View[] = [
        grid('A* 网格（格内 f=g+h，下方 g）', cells, {
          path: showPath && finalPath.length ? finalPath.map(([r, c]) => [r, c] as [number, number]) : undefined,
          caption: `S=起点(${sr},${sc})，G=终点(${tr},${tc})，# 为墙；window=开放列表 frontier，done=已关闭 closed，S 旁数字为 f 值`
        }),
        strip('开放列表 frontier（按 f,h 排序去重）', openItems, { caption: `开放格 ${openItems.length} 个，已关闭 ${closed.filter(Boolean).length} 个` })
      ]
      if (showPath) {
        views.push(strip('最终路径坐标', finalPath.length ? finalPath.map(([r, c]) => ({ label: `(${r},${c})`, s: 'path' as Tone })) : [{ label: '不可达', s: 'bad' as Tone }], { caption: `路径步数（成本）= ${dist[goal] >= INF ? -1 : dist[goal]}` }))
      }
      return views
    }

    t.push('init', `起点 (${sr},${sc}) 的 g=0，h=${h(sr, sc)}，入堆 tuple (f,h,r,c)=(${h(sr, sc)},${h(sr, sc)},${sr},${sc})。`, buildViews(), { vars: { startF: h(sr, sc), h: h(sr, sc) }, phase: '初始化' })
    while (pq.length) {
      pq.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3])
      const [f, hv, r, c] = pq.shift()!
      const u = r * C + c
      cur = [r, c]
      t.push('pop', `从优先队列弹出 (${r},${c})：f=${f}（g=${dist[u]} + h=${hv}），队列还剩 ${pq.length} 条。`, buildViews(), { vars: { r, c, f, g: dist[u], h: hv }, phase: '弹出最优 f' })
      if (closed[u]) {
        t.push('stale', `跳过 (${r},${c})：它已经在 closed 集合里，这是之前入堆的旧副本，曼哈顿一致启发下重开它不会更优。`, buildViews(), { vars: { r, c, closed: true }, phase: '跳过 closed' })
        continue
      }
      closed[u] = true
      t.push('close', `把格子 (${r},${c}) 放入 closed：当前 g=${dist[u]}，这是它在此一致启发函数下的最短代价。`, buildViews(), { vars: { r, c, g: dist[u] }, phase: '关闭格子' })
      if (u === goal) {
        goalClosed = true
        t.push('goal', `弹出的正是终点 (${tr},${tc})：当前 g=${dist[goal]}，可采纳且一致的 h 保证它就是最短路径成本，搜索结束。`, buildViews(), { vars: { cost: dist[goal] }, phase: '到达终点' })
        break
      }
      let wallSkips = 0
      for (const [dr, dc] of dirs) {
        const nr = r + dr
        const nc = c + dc
        if (nr < 0 || nr >= R || nc < 0 || nc >= C || board[nr][nc] === '#') { wallSkips++; continue }
        const v = nr * C + nc
        const ng = dist[u] + 1
        const ok = !closed[v] && ng < dist[v]
        const why = closed[v] ? '目标格已在 closed 中，跳过' : ok ? `${ng} < 已知 g=${dist[v] >= INF ? '∞' : dist[v]}，更新 g 并入堆` : `候选 g=${ng} 不优于已知 g=${dist[v]}，不更新`
        t.push('neighbor', `检查邻格 (${nr},${nc})（墙/越界已略去 ${wallSkips} 个）：新 g=${ng}，h=${h(nr, nc)}，f=${ng + h(nr, nc)}；${why}。`, buildViews(), { vars: { r: nr, c: nc, ng, h: h(nr, nc), ok }, phase: '扩展邻居' })
        if (ok) {
          dist[v] = ng
          par[v] = u
          pq.push([ng + h(nr, nc), h(nr, nc), nr, nc])
          t.push('relax', `记录 g[(${nr},${nc})]=${ng}，父格设为 (${r},${c})，把 f=${ng + h(nr, nc)} 的节点压入优先队列。`, buildViews(), { vars: { r: nr, c: nc, g: ng, f: ng + h(nr, nc) }, phase: '入堆新估价' })
        }
      }
    }
    let finalPath: number[][] = []
    if (goalClosed && dist[goal] < INF) {
      const rev: number[][] = []
      let curId = goal
      const guard = new Set<number>()
      while (curId !== -1 && !guard.has(curId)) {
        guard.add(curId)
        rev.push([Math.floor(curId / C), curId % C])
        if (curId === start) break
        curId = par[curId]
      }
      finalPath = rev.reverse()
    }
    showPath = true
    cur = null
    const cost = dist[goal] >= INF ? -1 : dist[goal]
    const stdout = String(cost)
    return t.done('output', stdout, buildViews(finalPath), cost >= 0 ? `A* 搜索结束并还原路径（共 ${finalPath.length} 个格子）：最短路径总成本（步数）为 ${cost}。` : `开放列表耗尽仍未到达终点 (${tr},${tc})，目标不可达，输出 -1。`)
  }
}

const maxFlowAlgo: Algorithm = {
  ...catalogItem('max-flow'),
  idea: '把管道容量想成马路承载上限：每次在“还剩多少余量”的残余网络里用 BFS 找一条从源点 s 到汇点 t、边数最少的通路，能塞多少流量就塞多少。增广不仅消耗正向残余容量，还会长出同等大小的反向边，像“反悔券”一样允许后面的路径把之前分错的流量退回来重走。直到残余网络里再也找不到 s 到 t 的路，当前总流量就是最大流。',
  pattern: 'BFS 找最短增广路，正向减余量、反向长余量，无路即最大。',
  invariant: '每次增广后 cap 矩阵仍表示合法残余网络：前向残余 = 原容量 - 当前流量，反向残余记录可撤销流量；flow 始终等于源点净流出量，且 augment 的 b 不超过路径最小残余容量。',
  pitfalls: [
    '只减正向边容量而忘了给反向边加容量，就无法退流改道，容易停在非最大的局部流。',
    'BFS 必须用残余容量 cap[u][v] > 0 判断是否可走，而不是只看原始容量。',
    '同向平行边若直接覆盖容量会丢流量，矩阵累加 cap[u][v] += c；反向边容量由残余矩阵自然维护。'
  ],
  problems: [
    { title: 'LeetCode 1349. 参加考试的最大学生数（二分图匹配可建最大流）', url: 'https://leetcode.cn/problems/maximum-students-taking-exam/' },
    { title: 'LeetCode 1947. 最大兼容性评分和（指派问题可归约为最小费用流）', url: 'https://leetcode.cn/problems/maximum-compatibility-score-sum/' },
    { title: 'LeetCode 1536. 排布二进制网格的最少交换次数（二分图匹配）', url: 'https://leetcode.cn/problems/minimum-swaps-to-arrange-a-binary-grid/' }
  ],
  inputHint: '第一行 n m s t（n 个节点 0..n-1、m 条有向容量边、源点 s、汇点 t），随后 m 行每行 u v cap（cap 为正整数）。输出一个整数：s 到 t 的最大流值。',
  presets: [
    {
      label: '反向残余边退流改道',
      stdin: '6 10 0 5\n0 4 7\n1 4 9\n2 5 8\n0 1 4\n3 5 2\n1 3 8\n2 3 10\n4 5 10\n0 2 10\n1 2 5\n',
      expected: '20'
    },
    {
      label: '瓶颈限制与非直达改道',
      stdin: '4 5 0 3\n0 1 6\n0 2 5\n1 3 4\n2 3 7\n1 2 3\n',
      expected: '11'
    },
    {
      label: '部分可达后残余网络枯竭',
      stdin: '5 4 0 4\n0 1 4\n1 2 2\n2 4 3\n3 4 5\n',
      expected: '2'
    }
  ],
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m, s, t;
    if (scanf("%d %d %d %d", &n, &m, &s, &t) != 4) return 0;
    vector<vector<int>> cap(n, vector<int>(n, 0));
    for (int i = 0; i < m; i++) {
        int u, v, c;
        scanf("%d %d %d", &u, &v, &c);
        cap[u][v] += c;
    }
@@init|int flow = 0;
    while (true) {
@@bfs|        vector<int> par(n, -1), level(n, -1);
        queue<int> q;
        q.push(s); par[s] = s; level[s] = 0;
        while (!q.empty() && par[t] == -1) {
@@pop|            int u = q.front(); q.pop();
            for (int v = 0; v < n; v++) {
@@edge|                if (cap[u][v] > 0 && par[v] == -1) {
                    par[v] = u;
                    level[v] = level[u] + 1;
                    q.push(v);
                }
            }
        }
        if (par[t] == -1) {
@@noPath|            break;
        }
@@found|        int aug = 1000000000;
@@bottle|        for (int v = t; v != s; v = par[v]) {
            aug = min(aug, cap[par[v]][v]);
        }
@@update|        for (int v = t; v != s; v = par[v]) {
            cap[par[v]][v] -= aug;
            cap[v][par[v]] += aug;
        }
@@augment|        flow += aug;
    }
@@output|    printf("%d", flow);
    putchar(10);
}
`,
    py: `
import sys
from collections import deque

a = list(map(int, sys.stdin.read().split()))
n, m, s, t = a[0], a[1], a[2], a[3]
cap = [[0] * n for _ in range(n)]
for i in range(m):
    u, v, c = a[4+3*i:7+3*i]
    cap[u][v] += c
@@init|flow = 0
while True:
@@bfs|    par = [-1] * n
    level = [-1] * n
    q = deque([s])
    par[s] = s
    level[s] = 0
    while q and par[t] == -1:
@@pop|        u = q.popleft()
        for v in range(n):
@@edge|            if cap[u][v] > 0 and par[v] == -1:
                par[v] = u
                level[v] = level[u] + 1
                q.append(v)
    if par[t] == -1:
@@noPath|        break
    path = []
    v = t
    while v != s:
        path.append(v)
        v = par[v]
@@found|    aug = 10**9
@@bottle|    for v in path:
        aug = min(aug, cap[par[v]][v])
@@update|    for v in path:
        u = par[v]
        cap[u][v] -= aug
        cap[v][u] += aug
@@augment|    flow += aug
@@output|print(flow)
`
  },
  run(stdin) {
    const a = ints(stdin)
    const n = a[0]
    const m = a[1]
    const s = a[2]
    const tSink = a[3]
    const cap: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(0))
    const orig: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(0))
    const origPairs: [number, number][] = []
    for (let i = 0; i < m; i++) {
      const [u, v, c] = a.slice(4 + 3 * i, 7 + 3 * i)
      if (orig[u][v] === 0) origPairs.push([u, v])
      orig[u][v] += c
      cap[u][v] += c
    }
    origPairs.sort((x, y) => x[0] - y[0] || x[1] - y[1])
    const pos = fixedPositions(n)
    let par = Array<number>(n).fill(-1)
    let level = Array<number>(n).fill(-1)
    let q: number[] = []
    let hiEdge: [number, number, Tone] | null = null
    let pathEdges: [number, number][] = []
    let bottleEdges: [number, number][] = []
    let flow = 0
    const t = new Tracer()

    const isPair = (list: [number, number][], u: number, v: number) => list.some(([a1, b1]) => a1 === u && b1 === v)

    const snap = (): View[] => {
      const nodes: GraphNodeV[] = Array.from({ length: n }, (_, i) => ({
        id: String(i), label: i === s ? `${i}(s)` : i === tSink ? `${i}(t)` : String(i),
        sub: `L=${level[i] >= 0 ? level[i] : '-'}`,
        x: pos[i].x, y: pos[i].y,
        s: i === s ? 'active' : i === tSink && par[tSink] !== -1 ? 'good' : hiEdge && hiEdge[1] === i ? 'compare' : 'normal'
      }))
      const gEdges: GraphEdgeV[] = []
      for (const [u, v] of origPairs) {
        const flowOn = orig[u][v] - cap[u][v]
        let sTone: Tone = flowOn === orig[u][v] && orig[u][v] > 0 ? 'muted' : 'normal'
        if (isPair(bottleEdges, u, v)) sTone = 'bad'
        else if (isPair(pathEdges, u, v)) sTone = 'path'
        else if (hiEdge && hiEdge[0] === u && hiEdge[1] === v) sTone = hiEdge[2]
        else if (par[v] === u && par[v] !== -1) sTone = 'compare'
        gEdges.push({ from: String(u), to: String(v), label: `${flowOn}/${orig[u][v]}`, s: sTone, directed: true })
        if (flowOn > 0) {
          gEdges.push({
            from: String(v), to: String(u), label: `r=${cap[v][u]}`, directed: true, curved: true,
            s: isPair(pathEdges, v, u) ? 'good' : 'muted'
          })
        }
      }
      const qItems = q.map((node, i) => ({ label: String(node), sub: `${i === 0 ? '队头 · ' : ''}层 L=${level[node]}`, s: i === 0 ? ('active' as Tone) : ('window' as Tone) }))
      const pathItems: { label: string; sub: string; s: Tone }[] = pathEdges.length
        ? pathEdges.map(([u, v]) => ({ label: `${u}→${v}`, sub: `残余 r=${cap[u][v]}`, s: 'path' as Tone }))
        : [{ label: '—', sub: '尚未锁定增广路', s: 'muted' as Tone }]
      return [
        graph('残余网络与流 f/c', nodes, gEdges, { directed: true, caption: '直边标签 f/c=当前流量/原容量；弧线 r=反向可退流残余容量；path 色为当前增广路径' }),
        strip('BFS 队列（左为队头）', qItems, { caption: `BFS 从源点 ${s} 出发沿残余容量 >0 的边扩展` }),
        strip('本轮增广路径与边残余量', pathItems, { caption: `累计流量 flow=${flow}` })
      ]
    }

    t.push('init', `初始化残余矩阵 cap[u][v]=原容量，反向残余为 0；当前总流量 flow=0，源点 s=${s}，汇点 t=${tSink}。`, snap(), { vars: { flow, s, t: tSink }, phase: '初始化' })
    while (true) {
      par = Array<number>(n).fill(-1)
      level = Array<number>(n).fill(-1)
      q = [s]
      par[s] = s
      level[s] = 0
      hiEdge = null
      pathEdges = []
      bottleEdges = []
      t.push('bfs', `开启新一轮 BFS 寻找边数最少的增广路：队列从 [${s}] 开始，前驱表 par 重置，par[${s}]=${s}。`, snap(), { vars: { flow, s }, phase: 'BFS 分层' })
      while (q.length && par[tSink] === -1) {
        const u = q.shift()!
        t.push('pop', `BFS 弹出队头节点 ${u}（所在层 L=${level[u]}，当前队列 [${q.join(', ') || '空'}]）。`, snap(), { vars: { u, layer: level[u], qSize: q.length }, phase: 'BFS 出队' })
        for (let v = 0; v < n; v++) {
          if (cap[u][v] <= 0) continue
          const canGo = par[v] === -1
          hiEdge = [u, v, canGo ? 'compare' : 'muted']
          if (canGo) {
            par[v] = u
            level[v] = level[u] + 1
            q.push(v)
          }
          const backInfo = orig[u][v] === 0 ? `（注意：这不是原始正向边，而是先前流量产生的反向残余边，走它等于退流改道！）` : ''
          t.push('edge', canGo
            ? `残余边 ${u}→${v} 剩余容量 r=${cap[u][v]} > 0${backInfo} 且 ${v} 未访问：令 par[${v}]=${u}、层号 L=${level[v]} 并加入队尾。`
            : `残余边 ${u}→${v} 虽有剩余容量 r=${cap[u][v]}，但节点 ${v} 已在本轮 BFS 中发现过（par[${v}]=${par[v]}），跳过以防绕圈。`, snap(), { vars: { u, v, residual: cap[u][v], par: par[v] }, phase: 'BFS 扩边' })
        }
      }
      if (par[tSink] === -1) {
        t.push('noPath', `BFS 队列已耗尽仍未发现汇点 ${tSink}：残余网络中不存在 s→t 增广路，Edmonds-Karp 结束。`, snap(), { vars: { flow, reached: level.filter((x) => x >= 0).length }, phase: '无可增广路' })
        break
      }
      const pathNodes: number[] = []
      for (let v = tSink; v !== s; v = par[v]) pathNodes.push(v)
      pathNodes.push(s)
      pathNodes.reverse()
      pathEdges = []
      for (let i = 0; i + 1 < pathNodes.length; i++) pathEdges.push([pathNodes[i], pathNodes[i + 1]])
      hiEdge = null
      t.push('found', `BFS 锁定最短增广路（共 ${pathEdges.length} 条边）：${pathNodes.join('→')}，沿这条残余通路尝试增广。`, snap(), { vars: { nodes: pathNodes.length, edges: pathEdges.length }, phase: '找到增广路' })
      let aug = 1e9
      const limits: string[] = []
      for (const [u, v] of pathEdges) {
        if (cap[u][v] < aug) { aug = cap[u][v]; limits.length = 0; limits.push(`${u}→${v}`) }
        else if (cap[u][v] === aug) limits.push(`${u}→${v}`)
      }
      bottleEdges = pathEdges.filter(([u, v]) => cap[u][v] === aug)
      t.push('bottle', `逐边取最小残余容量，瓶颈值 bottleneck=${aug}（红色高亮限制边：${limits.join('、')}），整条路本次最多输送 ${aug} 单位流量。`, snap(), { vars: { aug, edges: pathEdges.length }, phase: '求瓶颈' })
      for (const [u, v] of pathEdges) { cap[u][v] -= aug; cap[v][u] += aug }
      bottleEdges = []
      t.push('update', `沿 ${pathNodes.join('→')} 更新残余矩阵：每条正向边 cap 减 ${aug}，反向边 cap 加 ${aug}（弧线上的 r 即刻增长，可用来反悔退流）。`, snap(), { vars: { aug }, phase: '更新残余容量' })
      flow += aug
      t.push('augment', `把本轮增广量 ${aug} 累加到总流量：flow 更新为 ${flow}。`, snap(), { vars: { aug, flow }, phase: '累加流量' })
    }
    const side = new Set<number>([s])
    const bq = [s]
    while (bq.length) {
      const u = bq.shift()!
      for (let v = 0; v < n; v++) if (cap[u][v] > 0 && !side.has(v)) { side.add(v); bq.push(v) }
    }
    let cutCap = 0
    for (let u = 0; u < n; u++) if (side.has(u)) for (let v = 0; v < n; v++) if (!side.has(v)) cutCap += orig[u][v]
    pathEdges = []
    bottleEdges = []
    const stdout = String(flow)
    return t.done('output', stdout, snap(), `Edmonds-Karp 结束：最大流值为 ${flow}（最小割容量校验=${cutCap}，源侧可达集合 {${[...side].sort((x, y) => x - y).join(', ')}}）。`)
  }
}

export const algorithms: Algorithm[] = [
  dijkstraAlgo,
  zeroOneBfsAlgo,
  bellmanFordAlgo,
  floydWarshallAlgo,
  kruskalAlgo,
  primAlgo,
  aStarAlgo,
  maxFlowAlgo
]

