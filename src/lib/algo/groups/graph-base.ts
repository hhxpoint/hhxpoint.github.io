import { Tracer, cell, circlePos, graph, grid, strip } from '../builder'
import { catalogItem } from '../catalog'
import type { Algorithm, GraphEdgeV, GraphNodeV, Tone, View } from '../types'

type Pt = [number, number]

const DIRS4: Pt[] = [[-1, 0], [1, 0], [0, -1], [0, 1]]

function parseGridLines(stdin: string, headerLines: number): { nums: number[]; body: string[] } {
  const lines = stdin.trim().split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
  return {
    nums: lines.slice(0, headerLines).flatMap((l) => l.split(/\s+/).map(Number)),
    body: lines.slice(headerLines)
  }
}

// 1. 岛屿数量：网格 DFS
const islandsDfs: Algorithm = {
  ...catalogItem('islands-dfs'),
  idea: '把网格看成一张隐式无向图：每个格子最多和上下左右四个邻居相连。每当扫到一块还没处理的陆地 `1`，答案加一，并立刻派 DFS 沿四方向把整座岛全部沉成水 `0`。这样同一座岛的其它格子之后再被扫到时，已经是水，不会重复计数。',
  pattern: '见岛计数加一，四向 DFS 原地沉岛。',
  invariant: '外层扫描到任意位置之前，所有已访问过的岛都已被改成 0，grid 中剩余的 1 只属于尚未计入答案的连通块。',
  pitfalls: [
    '只把陆地标记为已访问却仍保留 1 显示，或在沉岛后忘记把格子值改掉，会导致同一座岛被反复计数。',
    '误把斜对角相邻也当成连通（八方向），会把本不相连的两座岛并成一座。',
    '递归前不做上下界判断就直接读 g[nr][nc]，会越界访问数组。'
  ],
  problems: [
    { title: 'LeetCode 200. 岛屿数量', url: 'https://leetcode.cn/problems/number-of-islands/' },
    { title: 'LeetCode 695. 岛屿的最大面积', url: 'https://leetcode.cn/problems/max-area-of-island/' }
  ],
  inputHint: '首行两个整数 `R C`（行数、列数）；随后 R 行，每行一个长度为 C 的字符串，只含 `0`（水）或 `1`（陆地），字符间无空格。输出一个整数：岛屿数量。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int R, C, islands = 0;
vector<string> g;

@@dfs|void dfs(int r, int c) {
@@sink|    g[r][c] = '0';
    const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
    for (int k = 0; k < 4; k++) {
@@step|        int nr = r + dr[k], nc = c + dc[k];
        if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
        if (g[nr][nc] != '1') continue;
        dfs(nr, nc);
    }
@@dfsEnd|    return;
}

int main() {
@@init|    if (!(cin >> R >> C)) return 0;
    g.resize(R);
    for (auto &row : g) cin >> row;
    for (int r = 0; r < R; r++) {
@@scan|        for (int c = 0; c < C; c++) {
@@found|            if (g[r][c] == '1') {
                islands++;
                dfs(r, c);
            }
        }
    }
@@out|    cout << islands << "\\n";
    return 0;
}
`,
    py: `
import sys

@@init|data = sys.stdin.read().split()
R, C = int(data[0]), int(data[1])
g = [list(map(int, data[2 + r])) for r in range(R)]
dirs = [(-1, 0), (1, 0), (0, -1), (0, 1)]
islands = 0

@@dfs|def dfs(r, c):
@@sink|    g[r][c] = 0
    for dr, dc in dirs:
@@step|        nr, nc = r + dr, c + dc
        if not (0 <= nr < R and 0 <= nc < C):
            continue
        if g[nr][nc] != 1:
            continue
        dfs(nr, nc)
@@dfsEnd|    pass

for r in range(R):
@@scan|    for c in range(C):
@@found|        if g[r][c] == 1:
            islands += 1
            dfs(r, c)
@@out|print(islands)
`
  },
  presets: [
    {
      label: '三座分离的岛屿',
      stdin: '4 5\n11000\n01011\n00110\n00001\n',
      expected: '3',
      note: '包含相邻连成一片的岛与孤立的单格岛。'
    },
    {
      label: '棋盘交错：对角不算连通',
      stdin: '3 4\n1010\n0101\n1010\n',
      expected: '6',
      note: '6 个 1 全部只呈对角相邻，四方向下应得到 6 座岛。'
    },
    {
      label: '全是水：零座岛边界',
      stdin: '4 4\n0000\n0000\n0000\n0000\n',
      expected: '0'
    }
  ],
  run(stdin) {
    const t = new Tracer()
    const { nums, body } = parseGridLines(stdin, 1)
    const [R, C] = nums
    const orig = body.slice(0, R).map((s) => s.split('').map(Number))
    const g = orig.map((row) => [...row])
    let count = 0
    const caption = '图例：1 为尚未沉没的陆地，0 为水；done（暗色）= 刚被沉没的原陆地，active = 当前递归格，window = 正在检查的邻居；绿线 path = 当前 DFS 路线。'

    const makeView = (path: Pt[], cur?: Pt, nb?: Pt, scanAt?: Pt) =>
      grid('网格沙盘（原地沉岛）', g.map((row, r) => row.map((v, c) => {
        let s: Tone = 'normal'
        if (orig[r][c] === 1 && g[r][c] === 0) s = 'done'
        if (nb && nb[0] === r && nb[1] === c && g[r][c] === 1) s = 'window'
        if (scanAt && scanAt[0] === r && scanAt[1] === c) s = 'compare'
        if (cur && cur[0] === r && cur[1] === c) s = path.length && orig[r][c] === 1 && g[r][c] === 0 ? 'path' : 'active'
        return cell(v, s)
      })), { path, caption: `${caption} 当前累计岛屿数 = ${count}。` })

    t.push('init', `读入 ${R}×${C} 网格，islands = 0。策略是发现一块新陆地就让它整座沉没（把 1 改成 0），无需额外 visited 数组。`, [makeView([])], { vars: { R, C, islands: 0 }, frames: [], phase: '初始化' })

    const dfs = (r: number, c: number, path: Pt[]): void => {
      const frames = path.map(([pr, pc]) => `dfs(${pr},${pc})`)
      t.push('dfs', `进入 dfs(${r},${c})：发现新陆地，当前岛屿数先加 1（现为 ${count}），准备把 (${r},${c}) 沉成水。`, [makeView(path, [r, c])], { vars: { r, c, islands: count, depth: path.length }, frames, phase: 'DFS 递归' })
      g[r][c] = 0
      t.push('sink', `把 (${r},${c}) 从 1 改为 0：即使之后回到外层循环扫到这里，也只会把它当成水。`, [makeView(path, [r, c])], { vars: { r, c, value: 0 }, frames })
      DIRS4.forEach(([dr, dc], idx) => {
        const nr = r + dr, nc = c + dc
        const names = ['上', '下', '左', '右']
        const inBounds = nr >= 0 && nr < R && nc >= 0 && nc < C
        const land = inBounds && g[nr][nc] === 1
        const reason = !inBounds ? `越过网格边界` : land ? `是陆地 1，立即递归沉没并与之合并为同一座岛` : `值是 ${g[nr][nc]}（水或已沉陆地），不递归`
        t.push('step', `dfs(${r},${c}) 检查${names[idx]}方向邻居 (${nr},${nc})：${reason}。`, [makeView(path, [r, c], inBounds ? [nr, nc] : undefined)], { vars: { r, c, nr, nc, neighbor: inBounds ? g[nr][nc] : '越界' }, frames })
        if (land) dfs(nr, nc, [...path, [nr, nc]])
      })
      t.push('dfsEnd', `dfs(${r},${c}) 四个方向全部检查完毕，(${r},${c}) 所属小岛分支处理完，返回上一层。`, [makeView(path, [r, c])], { vars: { r, c, islands: count }, frames })
    }

    for (let r = 0; r < R; r++) {
      for (let c = 0; c < C; c++) {
        const v = g[r][c]
        t.push('scan', `外层扫描到 (${r},${c})：当前值为 ${v}，${v === 1 ? '这是一块还没计入的陆地，准备开启新岛计数' : '是水或已沉没的旧岛，直接跳过'}。`, [makeView([], undefined, undefined, [r, c])], { vars: { r, c, cell: v, islands: count }, frames: [], phase: '外层扫描' })
        if (g[r][c] === 1) {
          count++
          t.push('found', `(${r},${c}) 仍为 1，说明发现第 ${count} 座新岛；先把计数加 1，再进入 DFS 清掉整座岛。`, [makeView([[r, c]], [r, c])], { vars: { r, c, islands: count }, frames: [] })
          dfs(r, c, [[r, c]])
        }
      }
    }
    const finalPath: Pt[] = []
    const res = t.done('out', String(count), [makeView(finalPath)], `全图扫描结束，剩余陆地格子均为 0，共找到 ${count} 座岛屿。`)
    res.steps.forEach((st) => { st.frames = st.frames ?? [] })
    return res
  }
}

// 2. 网格 BFS 最短路
const gridBfs: Algorithm = {
  ...catalogItem('grid-bfs'),
  idea: '在无权网格里，走一步的代价永远是 1，因此先出发的波前一定先碰到终点。队列按距离从小到大吐出格子，第一次把格子放进队列时记录的距离就是最短步数。我们让 BFS 把可达区域走完，再用 parent 前驱表从终点倒推回起点，画出最短路线。',
  pattern: '队列波层推进，dist 记首次到达，parent 倒推路径。',
  invariant: '任意时刻，所有已进入队列（或已出队）格子的 dist 等于从起点到它们的最短步数；dist = -1 的格子尚未被发现。',
  pitfalls: [
    '把格子放进队列时不立刻写 dist（等到出队才写），会让同一格被多条路径重复入队并破坏最短性。',
    '误以为第一次遇到终点的前一刻就能停掉所有分支而不维护好前驱，或把墙格也计入可通行路径。',
    '目标不可达时忘记输出 -1，反而拿未初始化的 dist 参与输出。'
  ],
  problems: [
    { title: 'LeetCode 1091. 二进制矩阵中的最短路径', url: 'https://leetcode.cn/problems/shortest-path-in-binary-matrix/' },
    { title: 'LeetCode 1926. 迷宫中离入口最近的出口', url: 'https://leetcode.cn/problems/nearest-exit-from-entrance-in-maze/' }
  ],
  inputHint: '首行 `R C`；第二行 `sr sc tr tc`（0-indexed 的起点行列与终点行列）；随后 R 行，每行 C 个字符（`.` 为可通行空地，`#` 为墙，无空格）。输出一个整数：起点到终点的最短步数（边数），不可达输出 `-1`。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int R, C, sr, sc, tr, tc;
@@init|    if (!(cin >> R >> C)) return 0;
    cin >> sr >> sc >> tr >> tc;
    vector<string> g(R);
    for (auto &row : g) cin >> row;
    vector<vector<int>> dist(R, vector<int>(C, -1));
    vector<vector<int>> pr(R, vector<int>(C, -1)), pc(R, vector<int>(C, -1));
    queue<pair<int, int>> q;
@@seed|    dist[sr][sc] = 0;
    q.push({sr, sc});
    const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
    while (!q.empty()) {
@@pop|        auto [r, c] = q.front();
        q.pop();
        for (int k = 0; k < 4; k++) {
@@nb|            int nr = r + dr[k], nc = c + dc[k];
            if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
            if (g[nr][nc] == '#' || dist[nr][nc] != -1) continue;
@@relax|            dist[nr][nc] = dist[r][c] + 1;
@@parent|            pr[nr][nc] = r;
            pc[nr][nc] = c;
            q.push({nr, nc});
        }
    }
@@out|    cout << dist[tr][tc] << "\\n";
    return 0;
}
`,
    py: `
import sys
from collections import deque

@@init|lines = sys.stdin.read().split()
R, C = int(lines[0]), int(lines[1])
sr, sc, tr, tc = map(int, lines[2:6])
g = lines[6:6 + R]
dist = [[-1] * C for _ in range(R)]
pr = [[-1] * C for _ in range(R)]
pc = [[-1] * C for _ in range(R)]
q = deque()
@@seed|dist[sr][sc] = 0
q.append((sr, sc))
dirs = [(-1, 0), (1, 0), (0, -1), (0, 1)]
while q:
@@pop|    r, c = q.popleft()
    for dr, dc in dirs:
@@nb|        nr, nc = r + dr, c + dc
        if not (0 <= nr < R and 0 <= nc < C):
            continue
        if g[nr][nc] == '#' or dist[nr][nc] != -1:
            continue
@@relax|        dist[nr][nc] = dist[r][c] + 1
@@parent|        pr[nr][nc], pc[nr][nc] = r, c
        q.append((nr, nc))

@@out|print(dist[tr][tc])
`
  },
  presets: [
    {
      label: '绕墙竖栏最短绕行',
      stdin: '4 5\n3 0 3 4\n.....\n..#..\n..#..\n..#..\n',
      expected: '10',
      note: '直线距离 4，但第 2 列下方全是墙，必须绕到第 0 行穿过缺口，最短 10 步。'
    },
    {
      label: '终点被墙封死不可达',
      stdin: '4 4\n3 0 1 1\n.#..\n#.##\n.#..\n....\n',
      expected: '-1'
    },
    {
      label: '起点即终点距离为 0',
      stdin: '3 4\n1 1 1 1\n....\n.#.#\n....\n',
      expected: '0'
    }
  ],
  run(stdin) {
    const t = new Tracer()
    const { nums, body } = parseGridLines(stdin, 2)
    const [R, C, sr, sc, tr, tc] = nums
    const walls = body.slice(0, R).map((s) => s.split('').map((ch) => ch === '#'))
    const dist = Array.from({ length: R }, () => Array<number>(C).fill(-1))
    const pr = Array.from({ length: R }, () => Array<number>(C).fill(-1))
    const pc = Array.from({ length: R }, () => Array<number>(C).fill(-1))
    const popped = Array.from({ length: R }, () => Array<boolean>(C).fill(false))
    const q: Pt[] = []
    const legend = '图例：# 为墙（muted）；· 为未到达格；数字为最短距离 dist；window 在队列中，active 当前出队格，done 已扩展完毕，path 为最终最短路径。S/T 标记起终点。'

    const makeViews = (cur?: Pt, nb?: Pt, showPath: Pt[] = []): View[] => {
      const qKeys = new Set(q.map(([r, c]) => `${r},${c}`))
      const cells = dist.map((row, r) => row.map((d, c) => {
        if (walls[r][c]) return cell('#', 'muted')
        let s: Tone = 'normal'
        if (d >= 0) s = popped[r][c] ? 'done' : 'window'
        if (qKeys.has(`${r},${c}`)) s = 'window'
        if (showPath.some(([prr, pcc]) => prr === r && pcc === c)) s = 'path'
        if (nb && nb[0] === r && nb[1] === c) s = 'compare'
        if (cur && cur[0] === r && cur[1] === c) s = 'active'
        return cell(d >= 0 ? d : '·', s)
      }))
      return [
        grid('距离网格与最短路径', cells, {
          path: showPath,
          pointers: [
            { r: sr, c: sc, label: 'S', tone: 'olive' },
            ...(sr !== tr || sc !== tc ? [{ r: tr, c: tc, label: 'T', tone: 'red' as const }] : [])
          ],
          caption: `${legend} 终点当前 dist = ${dist[tr][tc]}。`
        }),
        strip('BFS 队列（左为队首）', q.map(([r, c], i) => ({ label: `(${r},${c})`, sub: `d=${dist[r][c]}`, s: i === 0 ? 'active' as Tone : 'window' as Tone })), {
          caption: `队列长度 ${q.length}；已出队格子的 dist 永久固定。`
        })
      ]
    }

    dist[sr][sc] = 0
    q.push([sr, sc])
    t.push('init', `建立 ${R}×${C} 距离表，全部初始化为 -1（未到达），墙格不参与扩展。`, [grid('初始障碍网格', walls.map((row) => row.map((w) => cell(w ? '#' : '·', w ? 'muted' : 'normal'))), { caption: legend })], { vars: { R, C, sr, sc }, phase: '初始化' })
    t.push('seed', `起点 (${sr},${sc}) 入队，dist[${sr}][${sc}] = 0；注意入队瞬间就写距离，防止重复入队。`, makeViews(), { vars: { sr, sc, distStart: 0, queueSize: q.length }, phase: '初始化' })

    while (q.length) {
      const [r, c] = q.shift() as Pt
      popped[r][c] = true
      t.push('pop', `队首 (${r},${c}) 出队（距离 ${dist[r][c]}），开始扩展它的四个方向；同距离层按入队先后处理。`, makeViews([r, c]), { vars: { r, c, d: dist[r][c], queueSize: q.length }, phase: 'BFS 扩展' })
      for (const [dr, dc] of DIRS4) {
        const nr = r + dr, nc = c + dc
        const inB = nr >= 0 && nr < R && nc >= 0 && nc < C
        const ok = inB && !walls[nr][nc] && dist[nr][nc] === -1
        const why = !inB ? '越界不可走' : walls[nr][nc] ? '是墙 # 不可走' : dist[nr][nc] !== -1 ? `已被访问（dist=${dist[nr][nc]} ≤ ${dist[r][c] + 1}），首次入队已是最短，无需更新` : '未访问且非墙，可首次到达'
        t.push('nb', `从 (${r},${c}) 看邻居 (${nr},${nc})：${why}。`, makeViews([r, c], inB ? [nr, nc] : undefined), { vars: { r, c, nr, nc, reachable: ok }, phase: '检查邻居' })
        if (ok) {
          dist[nr][nc] = dist[r][c] + 1
          pr[nr][nc] = r
          pc[nr][nc] = c
          q.push([nr, nc])
          t.push('relax', `首次发现 (${nr},${nc})：dist = ${dist[r][c]} + 1 = ${dist[nr][nc]}，记录前驱为 (${r},${c}) 并入队。`, makeViews([r, c]), { vars: { nr, nc, dist: dist[nr][nc], queueSize: q.length } })
        }
      }
    }

    const path: Pt[] = []
    if (dist[tr][tc] !== -1) {
      let r = tr, c = tc
      while (true) {
        path.push([r, c])
        if (r === sr && c === sc) break
        const nr = pr[r][c], nc = pc[r][c]
        r = nr; c = nc
      }
      path.reverse()
      t.push('parent', `终点可达：沿 parent 前驱表从 (${tr},${tc}) 倒推回 (${sr},${sc}) 再反转，得到长度 ${path.length} 的路径（${path.map(([r, c]) => `(${r},${c})`).join('→')}），最短步数为 ${dist[tr][tc]}。`, makeViews(undefined, undefined, path), { vars: { distance: dist[tr][tc], pathNodes: path.length }, phase: '路径还原' })
    } else {
      t.push('parent', `队列已清空仍到不了终点 (${tr},${tc})：dist[${tr}][${tc}] 保持 -1，说明被墙阻隔不可达。`, makeViews(), { vars: { distance: -1 }, phase: '路径还原' })
    }
    return t.done('out', String(dist[tr][tc]), makeViews(undefined, undefined, path), `BFS 完成，输出最短距离 ${dist[tr][tc]}。`)
  }
}

// 3. 多源 BFS：腐烂的橘子
const multiSourceBfs: Algorithm = {
  ...catalogItem('multi-source-bfs'),
  idea: '每个初始烂橘子都在第 0 分钟同时向四周扩散，谁先碰到新鲜橘子，谁的分钟数就是这颗橘子被感染的时间。把所有初始源头一次性放进同一个队列（时间戳都设为 0），等价于凭空造一个超级源头向它们连边。之后普通 BFS 的最短距离就是每个位置最早被感染的时刻，取最大值即可。',
  pattern: '全部源头同刻入队，分钟数即最近距离。',
  invariant: '队列中任意格子的 t 都是该格被感染的最早分钟；所有 t 不超过当前格 t 的未处理路径都无需考虑，因为更晚到达只会更差。',
  pitfalls: [
    '一个一个源头分别跑 BFS 再取最大最小值容易漏掉「汇合后接力」的最短路径，且复杂度更高。',
    '只把某一个源头放进队列，或让后一个源头的分钟数从 1 才开始，都会错算最早感染时间。',
    '结束只取最大分钟而忘了检查是否还有新鲜橘子剩余，无法感染完时应输出 -1。'
  ],
  problems: [
    { title: 'LeetCode 994. 腐烂的橘子', url: 'https://leetcode.cn/problems/rotting-oranges/' },
    { title: 'LeetCode 542. 01 矩阵', url: 'https://leetcode.cn/problems/01-matrix/' }
  ],
  inputHint: '首行 `R C`；随后 R 行，每行 C 个空格分隔的整数，取值为 `0`（空格）、`1`（新鲜橘子）或 `2`（初始腐烂橘子）。输出一个整数：所有新鲜橘子腐烂所需最少分钟数；若无法全部腐烂输出 `-1`（没有新鲜橘子时输出 `0`）。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int R, C;
@@init|    if (!(cin >> R >> C)) return 0;
    vector<vector<int>> a(R, vector<int>(C)), t(R, vector<int>(C, -1));
    for (auto &row : a) {
        for (int &x : row) cin >> x;
    }
    queue<pair<int, int>> q;
    int fresh = 0, minutes = 0;
    for (int r = 0; r < R; r++) {
        for (int c = 0; c < C; c++) {
@@src|            if (a[r][c] == 2) {
                t[r][c] = 0;
                q.push({r, c});
            } else if (a[r][c] == 1) {
                fresh++;
            }
        }
    }
    const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
    while (!q.empty()) {
@@pop|        auto [r, c] = q.front();
        q.pop();
@@minute|        minutes = max(minutes, t[r][c]);
        for (int k = 0; k < 4; k++) {
@@nb|            int nr = r + dr[k], nc = c + dc[k];
            if (nr < 0 || nr >= R || nc < 0 || nc >= C || a[nr][nc] != 1) continue;
@@infect|            a[nr][nc] = 2;
            t[nr][nc] = t[r][c] + 1;
            fresh--;
            q.push({nr, nc});
        }
    }
@@out|    cout << (fresh ? -1 : minutes) << "\\n";
    return 0;
}
`,
    py: `
import sys
from collections import deque

@@init|data = list(map(int, sys.stdin.read().split()))
R, C = data[0], data[1]
a = [data[2 + r * C:2 + (r + 1) * C] for r in range(R)]
t = [[-1] * C for _ in range(R)]
q = deque()
fresh = minutes = 0
for r in range(R):
    for c in range(C):
@@src|        if a[r][c] == 2:
            t[r][c] = 0
            q.append((r, c))
        elif a[r][c] == 1:
            fresh += 1

dirs = [(-1, 0), (1, 0), (0, -1), (0, 1)]
while q:
@@pop|    r, c = q.popleft()
@@minute|    minutes = max(minutes, t[r][c])
    for dr, dc in dirs:
@@nb|        nr, nc = r + dr, c + dc
        if not (0 <= nr < R and 0 <= nc < C and a[nr][nc] == 1):
            continue
@@infect|        a[nr][nc] = 2
        t[nr][nc] = t[r][c] + 1
        fresh -= 1
        q.append((nr, nc))

@@out|print(-1 if fresh else minutes)
`
  },
  presets: [
    {
      label: 'LeetCode 994 经典三分钟网格',
      stdin: '3 3\n2 1 1\n1 1 0\n0 1 1\n',
      expected: '4'
    },
    {
      label: '孤立新鲜橘子无法感染',
      stdin: '3 3\n2 1 0\n1 2 0\n0 0 1\n',
      expected: '-1'
    },
    {
      label: '一开始就没有新鲜橘子',
      stdin: '2 4\n2 0 2 2\n0 2 2 0\n',
      expected: '0'
    }
  ],
  run(stdin) {
    const t = new Tracer()
    const { nums, body } = parseGridLines(stdin, 1)
    const [R, C] = nums
    const orig = body.slice(0, R).map((line) => line.split(/\s+/).map(Number))
    const a = orig.map((row) => [...row])
    const time = Array.from({ length: R }, () => Array<number>(C).fill(-1))
    const q: Pt[] = []
    let fresh = 0, minutes = 0
    const qSet = new Set<string>()

    const syncQSet = () => { qSet.clear(); q.forEach(([r, c]) => qSet.add(`${r},${c}`)) }
    const makeViews = (cur?: Pt, scanAt?: Pt): View[] => {
      syncQSet()
      const cells = a.map((row, r) => row.map((v, c) => {
        let s: Tone = 'normal'
        let val: string | number = v
        if (orig[r][c] === 0) { val = 0; s = 'muted' }
        else if (time[r][c] >= 0) {
          val = time[r][c]
          s = time[r][c] === 0 ? 'good' : 'done'
          if (qSet.has(`${r},${c}`)) s = 'window'
        } else {
          val = 1
        }
        if (scanAt && scanAt[0] === r && scanAt[1] === c) s = 'compare'
        if (cur && cur[0] === r && cur[1] === c) s = 'active'
        return cell(val, s)
      }))
      return [
        grid('橘子感染时间网格', cells, { caption: `图例：0=空格（muted），1=仍新鲜，数字 t=已在第 t 分钟腐烂；t=0 为初始源头（good/window），window 在队列中，active 当前扩散格，done 已完成扩散。` }),
        strip('多源队列（左进左出）', q.map(([r, c], i) => ({ label: `(${r},${c})`, sub: `t=${time[r][c]}`, s: i === 0 ? 'active' as Tone : 'window' as Tone })), { caption: `剩余新鲜橘子 fresh = ${fresh}，已到达最大分钟 minutes = ${minutes}` })
      ]
    }

    t.push('init', `读入 ${R}×${C} 橘子网格。所有值为 2 的格子是并列源头，它们的感染分钟统一设为 0。`, makeViews(), { vars: { R, C, fresh: 0 }, phase: '初始化' })
    for (let r = 0; r < R; r++) {
      for (let c = 0; c < C; c++) {
        if (a[r][c] === 2) { time[r][c] = 0; q.push([r, c]) }
        else if (a[r][c] === 1) fresh++
        const kind = orig[r][c] === 2 ? `初始烂橘子（源头），t 设为 0 并入队` : orig[r][c] === 1 ? `新鲜橘子，fresh 计数累加（现 ${fresh}）` : '空格，不参与扩散'
        t.push('src', `初始扫描 (${r},${c})，格子原值 ${orig[r][c]}：${kind}。`, makeViews(undefined, [r, c]), { vars: { r, c, value: orig[r][c], fresh, sourcesInQ: q.length }, phase: '源头入队' })
      }
    }

    while (q.length) {
      const [r, c] = q.shift() as Pt
      t.push('pop', `取出 (${r},${c})（感染分钟 t=${time[r][c]}）：它代表的波前接下来会把相邻新鲜橘子感染到第 ${time[r][c] + 1} 分钟。`, makeViews([r, c]), { vars: { r, c, t: time[r][c], fresh }, phase: 'BFS 扩散' })
      minutes = Math.max(minutes, time[r][c])
      t.push('minute', `更新已到达的最大分钟数 minutes = max(${minutes}, ${time[r][c]}) = ${Math.max(minutes, time[r][c])}。`, makeViews([r, c]), { vars: { t: time[r][c], minutes: Math.max(minutes, time[r][c]) } })
      for (const [dr, dc] of DIRS4) {
        const nr = r + dr, nc = c + dc
        const inB = nr >= 0 && nr < R && nc >= 0 && nc < C
        const can = inB && a[nr][nc] === 1
        const reason = !inB ? '越界忽略' : a[nr][nc] === 0 ? '是空格 0，不会腐烂' : a[nr][nc] === 2 ? `已是烂橘子（t=${time[nr][nc]}），不重复入队` : `新鲜橘子 1，可被当前格在第 ${time[r][c] + 1} 分钟首次感染`
        t.push('nb', `检查 (${r},${c}) 的邻居 (${nr},${nc})：${reason}。`, makeViews([r, c]), { vars: { nr, nc, canInfect: can }, phase: '检查四邻' })
        if (can) {
          a[nr][nc] = 2
          time[nr][nc] = time[r][c] + 1
          fresh--
          q.push([nr, nc])
          t.push('infect', `(${nr},${nc}) 在第 ${time[nr][nc]} 分钟被感染：状态改为 2、t 记为 ${time[nr][nc]}、fresh 减到 ${fresh} 并入队。`, makeViews(undefined), { vars: { nr, nc, t: time[nr][nc], fresh }, phase: '感染入队' })
        }
      }
    }

    const ans = fresh ? -1 : minutes
    const note = fresh ? `队列耗尽仍有 ${fresh} 颗新鲜橘子未被感染，输出 -1。` : `所有新鲜橘子均已腐烂，最晚感染发生在第 ${minutes} 分钟，输出 ${minutes}。`
    return t.done('out', String(ans), makeViews(), note)
  }
}

// 4. 图 DFS 与访问状态
const graphDfs: Algorithm = {
  ...catalogItem('graph-dfs'),
  idea: '图和树最大的区别是会有回边绕回祖先，所以不能只靠「递归回来」判断是否已经走过。给每个顶点贴三色标签：白色没去过，灰色正在当前递归路径上，黑色已经完整探索结束。从起点出发只走白色邻居，既能沿树边深入，又能在遇到灰边或黑边时安全绕开，按先序记下访问顺序。',
  pattern: '邻接表建图，白进灰、黑出栈，只递归白点。',
  invariant: 'col=0（normal）的点从未进入过 DFS；col=1（active，灰）的点恰好是当前递归栈上的全部节点；col=2（done，黑）的点其所有可达分支都已尝试完毕。',
  pitfalls: [
    '把「是否访问过」和「是否在栈上」混为一谈，虽然只求遍历顺序也能跑，但无法区分回边与已完成子树，迁移到判环就会出错。',
    '无向图只加单向边 adj[u] 或忘记邻接表排序，会让建图不完整或访问顺序不稳定。',
    '在有多个连通分量的图中误以为从单个 start 出发就能遍历所有顶点。'
  ],
  problems: [
    { title: 'LeetCode 797. 所有可能的路径', url: 'https://leetcode.cn/problems/all-paths-from-source-to-target/' },
    { title: 'LeetCode 133. 克隆图', url: 'https://leetcode.cn/problems/clone-graph/' }
  ],
  inputHint: '首行 `n m start`（顶点数 n、无向边数 m、DFS 起点 start，顶点编号均为 `0..n-1` 的整数）；随后 m 行每行 `u v` 表示一条无向边。只遍历从 start 可达的顶点，输出空格分隔的先序访问序列。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int n, m, startV;
vector<vector<int>> adj;
vector<int> col, order;

@@dfs|void dfs(int u) {
@@visit|    col[u] = 1;
    order.push_back(u);
@@check|    for (int v : adj[u]) {
        if (col[v] == 0) {
            dfs(v);
        }
    }
@@leave|    col[u] = 2;
}

int main() {
@@init|    if (!(cin >> n >> m >> startV)) return 0;
    adj.assign(n, {});
    for (int i = 0, u, v; i < m; i++) {
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    for (auto &a : adj) sort(a.begin(), a.end());
    col.assign(n, 0);
    dfs(startV);
@@out|    for (size_t i = 0; i < order.size(); i++) {
        cout << order[i] << (i + 1 == order.size() ? '\\n' : ' ');
    }
    return 0;
}
`,
    py: `
import sys
sys.setrecursionlimit(10000)

data = list(map(int, sys.stdin.read().split()))
@@init|n, m, start = data[0], data[1], data[2]
adj = [[] for _ in range(n)]
for i in range(m):
    u, v = data[3 + 2 * i], data[4 + 2 * i]
    adj[u].append(v)
    adj[v].append(u)
for a in adj:
    a.sort()
col = [0] * n
order = []

@@dfs|def dfs(u):
@@visit|    col[u] = 1
    order.append(u)
@@check|    for v in adj[u]:
        if col[v] == 0:
            dfs(v)
@@leave|    col[u] = 2

dfs(start)
@@out|print(*order)
`
  },
  presets: [
    {
      label: '带弦环图从 0 出发',
      stdin: '6 7 0\n0 1\n0 2\n1 3\n2 3\n3 4\n4 5\n5 3\n',
      expected: '0 1 3 2 4 5'
    },
    {
      label: '非连通图只访问起点所在分量',
      stdin: '7 6 0\n0 1\n1 2\n2 0\n3 4\n4 5\n5 3\n',
      expected: '0 1 2',
      note: '顶点 3、4、5 构成另一个连通分量，保持白色未被访问。'
    },
    {
      label: '从非零顶点出发的绕回',
      stdin: '5 5 2\n2 0\n0 1\n1 2\n3 4\n2 3\n',
      expected: '2 0 1 3 4'
    }
  ],
  run(stdin) {
    const t = new Tracer()
    const lines = stdin.trim().split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    const [n, m, start] = lines[0].split(/\s+/).map(Number)
    const adj: number[][] = Array.from({ length: n }, () => [])
    const pairMap = new Map<string, [number, number]>()
    for (let i = 0; i < m; i++) {
      const [u, v] = lines[i + 1].split(/\s+/).map(Number)
      adj[u].push(v); adj[v].push(u)
      const key = u < v ? `${u}-${v}` : `${v}-${u}`
      pairMap.set(key, u < v ? [u, v] : [v, u])
    }
    for (const a of adj) a.sort()
    const positions = Array.from({ length: n }, (_, i) => circlePos(i, n))
    const col = Array<number>(n).fill(0)
    const treeEdges = new Set<string>(), nonTree = new Set<string>()
    const order: number[] = []
    const stackU: number[] = []
    let inspectKey = ''
    const uKey = (u: number, v: number) => u < v ? `${u}-${v}` : `${v}-${u}`

    const makeViews = (): View[] => {
      const nodes: GraphNodeV[] = Array.from({ length: n }, (_, i) => ({
        id: String(i), label: String(i), sub: col[i] === 0 ? '白' : col[i] === 1 ? '灰' : '黑',
        x: positions[i].x, y: positions[i].y,
        s: col[i] === 1 ? 'active' : col[i] === 2 ? 'done' : 'normal'
      }))
      const edges: GraphEdgeV[] = [...pairMap.entries()].map(([key, [u, v]]) => {
        let s: Tone = 'normal'
        let label: string | undefined
        if (treeEdges.has(key)) { s = 'good'; label = '树边' }
        else if (nonTree.has(key)) { s = 'muted' }
        if (key === inspectKey) s = 'compare'
        return { from: String(u), to: String(v), s, ...(label ? { label } : {}) }
      })
      return [
        graph('无向图 DFS 三色标记', nodes, edges, { caption: '节点图例：白（normal，sub=白）未访问，灰（active，sub=灰）在递归栈上，黑（done，sub=黑）子树已探完；树边标 good 并注「树边」，非树回边/横边置 muted，compare 为正在检查的边。' })
        ,
        strip('当前 DFS 递归栈', stackU.map((u, i) => ({ label: String(u), sub: i === stackU.length - 1 ? '栈顶' : '在栈中', s: i === stackU.length - 1 ? 'active' as Tone : 'normal' as Tone })), { caption: `已记录访问序列：${order.join(' → ') || '（空）'}` })
      ]
    }

    t.push('init', `建立邻接表并排序保证邻居顺序固定；全部 ${n} 个顶点初始为白色 col=0。本次只从起点 ${start} 做一次 DFS。`, makeViews(), { vars: { n, m, start, visited: 0 }, frames: [], phase: '初始化' })
    for (let i = 0; i < n; i++) {
      t.push('init', `顶点 ${i} 染成白色（col=0，normal），表示尚未被 DFS 发现。`, makeViews(), { vars: { vertex: i, col: 0 }, frames: [] })
    }

    const dfs = (u: number): void => {
      col[u] = 1
      order.push(u)
      stackU.push(u)
      const frames = () => stackU.map((x) => `dfs(${x})`)
      t.push('visit', `进入 dfs(${u})：把 ${u} 染灰（col=1，正在递归栈上）并记录先序位置第 ${order.length} 个。`, makeViews(), { vars: { u, color: 1, orderLen: order.length, stackDepth: stackU.length }, frames: frames(), phase: 'DFS 深入' })
      for (const v of adj[u]) {
        const key = uKey(u, v)
        inspectKey = key
        if (col[v] === 0) {
          treeEdges.add(key)
          t.push('check', `检查邻边 ${u}→${v}：邻居 ${v} 是白色（col=0），这条边成为树边，准备递归 dfs(${v})。`, makeViews(), { vars: { u, v, neighborColor: 0, kind: 'tree' }, frames: frames() })
          dfs(v)
          inspectKey = key
        } else {
          if (!treeEdges.has(key)) nonTree.add(key)
          const kind = col[v] === 1 ? `灰色（还在当前递归栈中，属于回边/反向边）` : `黑色（子树已完全探完，直接跳过）`
          t.push('check', `检查邻边 ${u}→${v}：邻居 ${v} 是${kind}，不重复递归。`, makeViews(), { vars: { u, v, neighborColor: col[v] }, frames: frames() })
        }
      }
      col[u] = 2
      t.push('leave', `dfs(${u}) 的所有邻居都已处理，顶点 ${u} 由灰变黑（col=2，done），递归帧弹出。`, makeViews(), { vars: { u, color: 2 }, frames: frames(), phase: 'DFS 回溯' })
      stackU.pop()
    }

    dfs(start)
    inspectKey = ''
    const stdout = order.join(' ')
    const res = t.done('out', stdout, makeViews(), `DFS 结束，从起点 ${start} 共到达 ${order.length} 个顶点，先序访问顺序为：${stdout}。`)
    res.steps.forEach((st) => { st.frames = st.frames ?? [] })
    return res
  }
}

// 5. 有向图环检测
const cycleDirected: Algorithm = {
  ...catalogItem('cycle-directed'),
  idea: '有向图里出现环，等价于 DFS 沿着有向边走着走着撞上了「还没退栈的自己人」。把顶点分成白（未访）、灰（在当前递归栈上）、黑（子树已全部探完）三色：只有指向灰色节点的边才是回边并直接成环。指向黑色节点的跨边或前向边只是通向已完成的任务，绝不说明有环。',
  pattern: '撞灰成环，撞黑平安，撞白递归。',
  invariant: '任意时刻灰色节点集合严格等于当前 DFS 递归栈中的顶点序列；若不存在指向灰色的边，当前路径不会闭合。',
  pitfalls: [
    '只要碰到 visited=true 就判有环（把指向黑色已完成节点的跨边也算成环），这是有向图判环最经典的错误。',
    '用一个全局栈标记却不区分是否在栈上，在 DAG 的多分支汇合处（菱形结构）误报环。',
    '只从顶点 0 做一次 DFS，漏掉其它连通分量里的环；必须从每个仍为白色的顶点启动。'
  ],
  problems: [
    { title: 'LeetCode 207. 课程表', url: 'https://leetcode.cn/problems/course-schedule/' },
    { title: 'LeetCode 802. 找到最终的安全状态', url: 'https://leetcode.cn/problems/find-eventual-safe-states/' }
  ],
  inputHint: '首行 `n m`（顶点数 n、有向边数 m，顶点编号 `0..n-1`）；随后 m 行每行 `u v` 表示有向边 `u → v`。输出一个整数：存在有向环输出 `1`，否则输出 `0`。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

vector<vector<int>> adj;
vector<int> col;

@@dfs|bool dfs(int u) {
@@visit|    col[u] = 1;
    for (int v : adj[u]) {
@@edge|        if (col[v] == 1) return true;
@@tree|        if (col[v] == 0 && dfs(v)) return true;
    }
@@leave|    col[u] = 2;
    return false;
}

int main() {
    int n, m;
@@init|    if (!(cin >> n >> m)) return 0;
    adj.assign(n, {});
    for (int i = 0, u, v; i < m; i++) {
        cin >> u >> v;
        adj[u].push_back(v);
    }
    for (auto &a : adj) sort(a.begin(), a.end());
    col.assign(n, 0);
    bool has = false;
@@runLoop|    for (int i = 0; i < n && !has; i++) {
@@start|        if (col[i] == 0) has = dfs(i);
    }
@@out|    cout << (has ? 1 : 0) << "\\n";
    return 0;
}
`,
    py: `
import sys
sys.setrecursionlimit(10000)

data = list(map(int, sys.stdin.read().split()))
@@init|n, m = data[0], data[1]
adj = [[] for _ in range(n)]
for i in range(m):
    u, v = data[2 + 2 * i], data[3 + 2 * i]
    adj[u].append(v)
for a in adj:
    a.sort()
col = [0] * n

@@dfs|def dfs(u):
@@visit|    col[u] = 1
    for v in adj[u]:
@@edge|        if col[v] == 1:
            return True
@@tree|        if col[v] == 0 and dfs(v):
            return True
@@leave|    col[u] = 2
    return False

has = False
for i in range(n):
    if has:
        break
@@start|    if col[i] == 0:
        has = dfs(i)
@@out|print(1 if has else 0)
`
  },
  presets: [
    {
      label: '菱形 DAG：指向黑色跨边不成环',
      stdin: '4 4\n0 1\n0 2\n1 3\n2 3\n',
      expected: '0',
      note: '2→3 指向已变黑的 3（跨边/汇合边），绝不能误判为回边。'
    },
    {
      label: '主链尾部绕回中段成环',
      stdin: '5 5\n0 1\n1 2\n2 3\n3 1\n0 4\n',
      expected: '1'
    },
    {
      label: '环藏在第二个连通分量',
      stdin: '6 5\n0 1\n1 2\n3 4\n4 5\n5 3\n',
      expected: '1',
      note: '顶点 0、1、2 所在分量无环，环在 3→4→5→3。'
    }
  ],
  run(stdin) {
    const t = new Tracer()
    const lines = stdin.trim().split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    const [n, m] = lines[0].split(/\s+/).map(Number)
    const adj: number[][] = Array.from({ length: n }, () => [])
    const pairs: [number, number][] = []
    const pairSet = new Set<string>()
    for (let i = 0; i < m; i++) {
      const [u, v] = lines[i + 1].split(/\s+/).map(Number)
      adj[u].push(v)
      pairs.push([u, v])
      pairSet.add(`${u}->${v}`)
    }
    for (const a of adj) a.sort()
    const positions = Array.from({ length: n }, (_, i) => circlePos(i, n))
    const col = Array<number>(n).fill(0)
    const badEdges = new Set<string>()
    let inspect = ''
    let has = false
    const stackU: number[] = []

    const makeViews = (): View[] => {
      const nodes: GraphNodeV[] = Array.from({ length: n }, (_, i) => ({
        id: String(i), label: String(i), sub: col[i] === 0 ? '白' : col[i] === 1 ? '灰' : '黑',
        x: positions[i].x, y: positions[i].y,
        s: col[i] === 1 ? 'active' : col[i] === 2 ? 'done' : 'normal'
      }))
      const edges: GraphEdgeV[] = pairs.map(([u, v]) => {
        const k = `${u}->${v}`
        let s: Tone = 'normal'
        if (badEdges.has(k)) s = 'bad'
        else if (k === inspect) s = 'compare'
        else if (col[u] === 2 && col[v] === 2) s = 'muted'
        return { from: String(u), to: String(v), s, directed: true, curved: pairSet.has(`${v}->${u}`) }
      })
      return [
        graph('有向图三色判环', nodes, edges, { directed: true, caption: '颜色图例：白 normal 未访问 · 灰 active 在当前递归栈 · 黑 done 已完成。只有指向灰色节点的回边标红 bad 才说明成环；指向黑色节点的跨边不算环。' })
        ,
        strip('当前递归栈（灰色节点）', stackU.map((u, i) => ({ label: String(u), sub: i === stackU.length - 1 ? '栈顶' : `层 ${i + 1}`, s: i === stackU.length - 1 ? 'active' as Tone : 'normal' as Tone })), { caption: has ? '已检测到回边，存在有向环。' : '灰色集合始终等于当前递归栈内容。' })
      ]
    }

    t.push('init', `读入 n=${n}, m=${m} 的有向图，所有顶点染白色 col=0。需要对所有白色顶点依次启动 DFS，防止漏掉孤立分量里的环。`, makeViews(), { vars: { n, m, hasCycle: 0 }, frames: [], phase: '初始化' })
    for (let i = 0; i < n; i++) {
      t.push('init', `顶点 ${i} 初始化为白色（col=0，未访问）。`, makeViews(), { vars: { vertex: i, col: 0 }, frames: [] })
    }

    const dfs = (u: number): boolean => {
      col[u] = 1
      stackU.push(u)
      const frames = () => stackU.map((x) => `dfs(${x})`)
      t.push('visit', `进入 dfs(${u})：顶点 ${u} 变灰入栈（col=1），当前灰色路径为 [${stackU.join(' → ')}]。`, makeViews(), { vars: { u, stackSize: stackU.length }, frames: frames(), phase: 'DFS 染色' })
      for (const v of adj[u]) {
        inspect = `${u}->${v}`
        const c = col[v]
        const reason = c === 1
          ? `${v} 是灰色节点，正位于当前递归栈上！边 ${u}→${v} 是回边，沿栈回溯即可闭合出环。`
          : c === 0
            ? `${v} 是白色未访问节点，沿树边递归 dfs(${v}) 深入检查。`
            : `${v} 是黑色已完成节点（col=2），这是跨边或前向边而非回边，跳过不会成环。`
        t.push('edge', `检查边 ${u}→${v}：${reason}`, makeViews(), { vars: { u, v, colorV: c, isBackEdge: c === 1 }, frames: frames() })
        if (c === 1) {
          badEdges.add(`${u}->${v}`)
          has = true
          stackU.pop()
          t.push('tree', `确认回边 ${u}→${v} 指向灰色祖先，向上返回 true 报告有环，停止继续探索。`, makeViews(), { vars: { u, v, cycle: 1 }, frames: stackU.map((x) => `dfs(${x})`) })
          return true
        }
        if (c === 0 && dfs(v)) {
          stackU.pop()
          return true
        }
      }
      col[u] = 2
      t.push('leave', `顶点 ${u} 的所有出边都检查过且未遇到灰点，变回黑色（col=2）并退栈。`, makeViews(), { vars: { u, color: 2 }, frames: frames(), phase: 'DFS 完成' })
      stackU.pop()
      return false
    }

    for (let i = 0; i < n && !has; i++) {
      t.push('start', `外层检查顶点 ${i}：当前颜色 col=${col[i]}，${col[i] === 0 ? '仍为白色，以它为根启动一次新 DFS' : '已经被之前的 DFS 探索过，跳过'}。`, makeViews(), { vars: { i, col: col[i], hasCycle: has ? 1 : 0 }, frames: stackU.map((x) => `dfs(${x})`) })
      if (col[i] === 0) has = dfs(i)
    }
    inspect = ''
    const res = t.done('out', has ? '1' : '0', makeViews(), has ? '找到指向灰色节点的回边，存在有向环，输出 1。' : '所有顶点均安全变为黑色且未撞见灰色节点，不存在有向环，输出 0。')
    res.steps.forEach((st) => { st.frames = st.frames ?? [] })
    return res
  }
}

// 6. 拓扑排序（Kahn）
const topologicalSort: Algorithm = {
  ...catalogItem('topological-sort'),
  idea: '拓扑序要求每条有向边 u→v 的起点 u 都排在终点 v 前面。把所有「入度为 0」的节点看成已经没有前置依赖、可以随时交付的任务放进队列；每交付一个任务，就把它指向的下一批节点入度减一，减到 0 的新任务接着入队。最后如果剥下来的节点不够 n 个，剩下那团互相等待的节点必然藏有环。',
  pattern: '入度归零即入队，剥离计数不足 n 则有环。',
  invariant: '队列中的节点当前入度全为 0；已输出序列中的每个节点都排在它所有前驱之后，且它的出边已从剩余入度中扣除。',
  pitfalls: [
    '入度减到 0 时没有立刻入队，或者同一个节点减到负数还入队，会打乱结果甚至死循环。',
    '使用栈代替队列或随意改变邻居顺序得到另一种合法拓扑序，却误以为唯一标准答案。',
    '忘记最后比较 topo.size() 与 n：只输出已剥离部分而不报告有环。'
  ],
  problems: [
    { title: 'LeetCode 207. 课程表', url: 'https://leetcode.cn/problems/course-schedule/' },
    { title: 'LeetCode 210. 课程表 II', url: 'https://leetcode.cn/problems/course-schedule-ii/' }
  ],
  inputHint: '首行 `n m`（顶点数 n、有向边数 m，顶点编号 `0..n-1`）；随后 m 行每行 `u v` 表示有向边 `u → v`（u 必须在 v 前）。按确定性 Kahn 顺序（队列 FIFO、邻接表升序）输出一行空格分隔的拓扑序；若有环输出 `-1`。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
@@init|    if (!(cin >> n >> m)) return 0;
    vector<vector<int>> adj(n);
    vector<int> indeg(n, 0);
    for (int i = 0, u, v; i < m; i++) {
        cin >> u >> v;
        adj[u].push_back(v);
@@indeg|        indeg[v]++;
    }
    for (auto &a : adj) sort(a.begin(), a.end());
    queue<int> q;
@@enq0|    for (int i = 0; i < n; i++) if (indeg[i] == 0) q.push(i);
    vector<int> topo;
@@whileQ|    while (!q.empty()) {
@@pop|        int u = q.front();
        q.pop();
        topo.push_back(u);
        for (int v : adj[u]) {
@@decr|            indeg[v]--;
            if (indeg[v] == 0) q.push(v);
        }
    }
    string ans;
    if ((int)topo.size() < n) {
        ans = "-1";
    } else {
        for (size_t i = 0; i < topo.size(); i++) {
            if (i) ans += ' ';
            ans += to_string(topo[i]);
        }
    }
@@out|    cout << ans << "\\n";
    return 0;
}
`,
    py: `
import sys
from collections import deque

data = list(map(int, sys.stdin.read().split()))
@@init|n, m = data[0], data[1]
adj = [[] for _ in range(n)]
indeg = [0] * n
for i in range(m):
    u, v = data[2 + 2 * i], data[3 + 2 * i]
    adj[u].append(v)
@@indeg|    indeg[v] += 1
for a in adj:
    a.sort()
q = deque()
@@enq0|for i in range(n):
    if indeg[i] == 0:
        q.append(i)
topo = []
@@whileQ|while q:
@@pop|    u = q.popleft()
    topo.append(u)
    for v in adj[u]:
@@decr|        indeg[v] -= 1
        if indeg[v] == 0:
            q.append(v)
ans = '-1' if len(topo) < n else ' '.join(map(str, topo))
@@out|print(ans)
`
  },
  presets: [
    {
      label: '多起点 DAG 确定性剥离',
      stdin: '6 7\n0 2\n1 2\n2 3\n2 4\n3 5\n4 5\n0 1\n',
      expected: '0 1 2 3 4 5'
    },
    {
      label: '含环图只能剥离部分节点',
      stdin: '6 6\n0 2\n1 2\n2 3\n3 4\n4 2\n4 5\n',
      expected: '-1'
    },
    {
      label: '非连通 DAG 含孤立节点',
      stdin: '6 3\n0 1\n2 3\n3 4\n',
      expected: '0 2 5 1 3 4',
      note: '顶点 5 孤立入度为 0，与其它分量一起按队列顺序进入拓扑序。'
    }
  ],
  run(stdin) {
    const t = new Tracer()
    const lines = stdin.trim().split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    const [n, m] = lines[0].split(/\s+/).map(Number)
    const adj: number[][] = Array.from({ length: n }, () => [])
    const edges: [number, number][] = []
    for (let i = 0; i < m; i++) {
      const [u, v] = lines[i + 1].split(/\s+/).map(Number)
      adj[u].push(v)
      edges.push([u, v])
    }
    for (const a of adj) a.sort()
    const indeg = Array<number>(n).fill(0)
    const removed = Array<boolean>(n).fill(false)
    const q: number[] = []
    const topo: number[] = []
    let cur = -1, curEdge = ''

    const makeViews = (): View[] => {
      const pos = Array.from({ length: n }, (_, i) => circlePos(i, n))
      const nodes: GraphNodeV[] = Array.from({ length: n }, (_, i) => ({
        id: String(i), label: String(i), sub: String(indeg[i]), x: pos[i].x, y: pos[i].y,
        s: removed[i] ? 'done' : cur === i ? 'active' : q.includes(i) ? 'window' : 'normal'
      }))
      const graphEdges: GraphEdgeV[] = edges.map(([u, v]) => ({
        from: String(u), to: String(v), directed: true,
        s: `${u}->${v}` === curEdge ? 'active' : removed[u] ? 'muted' : 'normal'
      }))
      return [
        graph('拓扑剥离图（sub = 当前入度）', nodes, graphEdges, { directed: true, caption: '节点 sub 数字就是当前 indegree；window=在零入度队列中，active=当前出队点，done=已从图中剥离，normal=仍在等待前驱。muted 边=已随前驱节点移除的边。' })
        ,
        strip('零入度队列 q', q.map((u, i) => ({ label: String(u), sub: `in=${indeg[u]}`, s: i === 0 ? 'active' as Tone : 'window' as Tone })), { caption: `队列长度 ${q.length}；FIFO 从左端出队。` }),
        strip('已剥离拓扑序', topo.map((u) => ({ label: String(u), s: 'done' as Tone })), { caption: `已输出 ${topo.length} / ${n} 个节点` })
      ]
    }

    t.push('init', `读入 ${n} 个顶点、${m} 条有向边。先把 indegree 全部清零，再逐条边累加终点入度。`, makeViews(), { vars: { n, m }, phase: '统计入度' })
    for (const [u, v] of edges) {
      indeg[v]++
      t.push('indeg', `加入边 ${u}→${v}：终点 ${v} 的入度加 1，当前 indeg[${v}] = ${indeg[v]}。`, makeViews(), { vars: { u, v, indegV: indeg[v] }, phase: '统计入度' })
    }
    for (let i = 0; i < n; i++) {
      if (indeg[i] === 0) q.push(i)
      t.push('enq0', `检查顶点 ${i}：初始入度 indeg=${indeg[i]}，${indeg[i] === 0 ? '没有前置依赖，直接进入初始队列' : '仍有依赖未解除，暂不入队'}。`, makeViews(), { vars: { i, indeg: indeg[i], queueSize: q.length }, phase: '初始队列' })
    }

    while (q.length) {
      t.push('whileQ', `检查队列非空：当前队列还有 ${q.length} 个零入度节点 [${q.join(', ')}]，继续剥离。`, makeViews(), { vars: { queueSize: q.length, removedCount: topo.length } })
      const u = q.shift() as number
      removed[u] = true
      topo.push(u)
      cur = u
      t.push('pop', `弹出队首 ${u} 并追加到拓扑序第 ${topo.length} 位；顶点 ${u} 标记为已剥离（done）。`, makeViews(), { vars: { u, topoLen: topo.length, queueSize: q.length }, phase: '剥离节点' })
      for (const v of adj[u]) {
        indeg[v]--
        curEdge = `${u}->${v}`
        const becameZero = indeg[v] === 0
        if (becameZero) q.push(v)
        t.push('decr', `删除出边 ${u}→${v} 的贡献：indeg[${v}] 减到 ${indeg[v]}，${becameZero ? '入度归零！新任务 v 立即入队' : '入度仍大于 0，继续等待其它前驱'}。`, makeViews(), { vars: { u, v, indegV: indeg[v], enqueued: becameZero ? 1 : 0 } })
      }
      curEdge = ''
      cur = -1
    }
    t.push('whileQ', `再次检查队列：已为空（length=0），循环终止；共剥离 ${topo.length} 个节点，而顶点总数 n=${n}。`, makeViews(), { vars: { queueSize: 0, topoLen: topo.length } })
    const ans = topo.length < n ? '-1' : topo.join(' ')
    return t.done('out', ans, makeViews(), topo.length < n ? `只剥离了 ${topo.length}/${n} 个节点，剩余节点互相成环等待，输出 -1。` : `n 个节点全部剥离，拓扑序为 ${ans}。`)
  }
}

// 7. 二分图染色判定
const bipartiteCheck: Algorithm = {
  ...catalogItem('bipartite-check'),
  idea: '二分图要求所有边都跨在左右两个阵营之间，所以问题等价于：能不能只用两种颜色给相邻顶点染不同颜色。从每个尚未染色的顶点出发做 BFS，把邻居染成自己的反色；如果碰到一个已经染好色的邻居，它颜色跟我一样，说明这条边两端撞衫，也就存在奇数长度的环。图不连通时，每个连通分量独立染色即可。',
  pattern: '相邻染反色，同色撞边即失败；分量各自开染。',
  invariant: '所有已染色（color≠-1）的边若两端均已染色且未冲突，则两端颜色一定相反（color[u] ≠ color[v]）；每个连通分量内部只需尝试一种初始颜色。',
  pitfalls: [
    '只从 0 号顶点开始染色一次，忽略非连通图的其它分量，漏掉藏在后面分量里的奇环。',
    '邻居已染色时不做任何判断直接跳过，而没有检查 color[v] == color[u]，导致三角形奇环被判为二分图。',
    '把「未染色 -1」和「第 0 组颜色」编码混淆，或者允许自环 u==u 而不触发同色冲突。'
  ],
  problems: [
    { title: 'LeetCode 785. 判断二分图', url: 'https://leetcode.cn/problems/is-graph-bipartite/' },
    { title: 'LeetCode 886. 可能的二分法', url: 'https://leetcode.cn/problems/possible-bipartition/' }
  ],
  inputHint: '首行 `n m`（无向图顶点数 n、边数 m，顶点编号 `0..n-1`）；随后 m 行每行 `u v` 表示一条无向边（允许不连通与孤立点）。若是二分图输出 `1`，否则输出 `0`。',
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
@@init|    if (!(cin >> n >> m)) return 0;
    vector<vector<int>> adj(n);
    for (int i = 0, u, v; i < m; i++) {
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    for (auto &a : adj) sort(a.begin(), a.end());
    vector<int> col(n, -1);
    bool ok = true;
@@comp|    for (int s = 0; s < n && ok; s++) {
@@seed|        if (col[s] != -1) continue;
        col[s] = 0;
        queue<int> q;
        q.push(s);
        while (!q.empty() && ok) {
@@pop|            int u = q.front();
            q.pop();
@@loop|            for (int v : adj[u]) {
                if (col[v] == -1) {
@@paint|                    col[v] = col[u] ^ 1;
                    q.push(v);
                } else if (col[v] == col[u]) {
@@conflict|                    ok = false;
                    break;
                }
            }
        }
    }
@@out|    cout << (ok ? 1 : 0) << "\\n";
    return 0;
}
`,
    py: `
import sys
from collections import deque

data = list(map(int, sys.stdin.read().split()))
@@init|n, m = data[0], data[1]
adj = [[] for _ in range(n)]
for i in range(m):
    u, v = data[2 + 2 * i], data[3 + 2 * i]
    adj[u].append(v)
    adj[v].append(u)
for a in adj:
    a.sort()
col = [-1] * n
ok = True
@@comp|for s in range(n):
    if not ok:
        break
    if col[s] != -1:
        continue
@@seed|    col[s] = 0
    q = deque([s])
    while q and ok:
@@pop|        u = q.popleft()
@@loop|        for v in adj[u]:
            if col[v] == -1:
@@paint|                col[v] = col[u] ^ 1
                q.append(v)
            elif col[v] == col[u]:
@@conflict|                ok = False
                break
@@out|print(1 if ok else 0)
`
  },
  presets: [
    {
      label: '六元环加对弦仍为二分图',
      stdin: '6 7\n0 1\n1 2\n2 3\n3 4\n4 5\n5 0\n0 3\n',
      expected: '1'
    },
    {
      label: '五元奇环染色必冲突',
      stdin: '5 5\n0 1\n1 2\n2 3\n3 4\n4 0\n',
      expected: '0'
    },
    {
      label: '非连通二分图带孤立点',
      stdin: '8 6\n0 1\n1 2\n2 3\n3 0\n4 5\n5 6\n',
      expected: '1',
      note: '两个连通分量加一个孤立点 7，各自独立染色均不冲突。'
    }
  ],
  run(stdin) {
    const t = new Tracer()
    const lines = stdin.trim().split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    const [n, m] = lines[0].split(/\s+/).map(Number)
    const adj: number[][] = Array.from({ length: n }, () => [])
    const pairMap = new Map<string, [number, number]>()
    for (let i = 0; i < m; i++) {
      const [u, v] = lines[i + 1].split(/\s+/).map(Number)
      adj[u].push(v); adj[v].push(u)
      pairMap.set(u < v ? `${u}-${v}` : `${v}-${u}`, u < v ? [u, v] : [v, u])
    }
    for (const a of adj) a.sort()
    const pos = Array.from({ length: n }, (_, i) => circlePos(i, n))
    const col = Array<number>(n).fill(-1)
    const inQ = new Set<number>()
    let cur = -1, conflictPair = '', curKey = ''

    const makeViews = (): View[] => {
      const nodes: GraphNodeV[] = Array.from({ length: n }, (_, i) => ({
        id: String(i), label: String(i), sub: col[i] === 0 ? 'A' : col[i] === 1 ? 'B' : '-',
        x: pos[i].x, y: pos[i].y,
        s: col[i] === 0 ? 'window' : col[i] === 1 ? 'active' : 'normal'
      }))
      const edges: GraphEdgeV[] = [...pairMap.entries()].map(([key, [u, v]]) => ({
        from: String(u), to: String(v),
        s: key === conflictPair ? 'bad' : key === curKey ? 'compare' : (col[u] !== -1 && col[v] !== -1) ? 'muted' : 'normal',
        ...(key === conflictPair ? { label: '冲突' } : {})
      }))
      void inQ
      return [
        graph('二分图二染色沙盘', nodes, edges, { caption: '颜色图例：未染色 normal（sub=-）；A 组 window 色调（sub=A，墨色标签）；B 组 active 色调（sub=B，强调色）；冲突边为 bad 红边并标「冲突」，表示两端同为 A 或同为 B。' })
        ,
        strip('染色结果表 color[i]', col.map((c, i) => ({ label: `${i}:${c === 0 ? 'A' : c === 1 ? 'B' : '-'}`, s: c === 0 ? 'window' as Tone : c === 1 ? 'active' as Tone : 'normal' as Tone })), { caption: conflictPair ? '已发现同色冲突边，立即终止判定。' : '0 代表 A 组，1 代表 B 组，-1 代表尚未染色。' })
      ]
    }

    t.push('init', `初始化 color 数组全为 -1（未染色），共 ${n} 个顶点。每个连通分量从第一个未染顶点染 A 组（0）开始 BFS。`, makeViews(), { vars: { n, m }, phase: '初始化' })
    for (let i = 0; i < n; i++) {
      t.push('init', `顶点 ${i} 的 color[${i}] = -1，尚未分配阵营。`, makeViews(), { vars: { i, color: -1 } })
    }

    let ok = true
    for (let s = 0; s < n && ok; s++) {
      t.push('comp', `外层检查起点候选 ${s}：color[${s}] = ${col[s]}，${col[s] === -1 ? '属于一个新连通分量，可以染成 A 组开始探索' : '已在之前的分量染色中处理，跳过'}。`, makeViews(), { vars: { s, colorS: col[s] }, phase: '分量循环' })
      if (col[s] !== -1) continue
      col[s] = 0
      const q: number[] = [s]
      inQ.add(s)
      t.push('seed', `将顶点 ${s} 染为 A 组（color=0，window 色调）并入队，作为本分量的颜色基准。`, makeViews(), { vars: { s, color: 0 }, phase: 'BFS 染色' })
      while (q.length && ok) {
        const u = q.shift() as number
        inQ.delete(u)
        cur = u
        t.push('pop', `顶点 ${u} 出队，它属于 ${col[u] === 0 ? 'A' : 'B'} 组；接下来所有未染邻居都必须染成相反的 ${col[u] === 0 ? 'B' : 'A'} 组。`, makeViews(), { vars: { u, colorU: col[u], queueSize: q.length }, phase: 'BFS 扩展' })
        for (const v of adj[u]) {
          curKey = u < v ? `${u}-${v}` : `${v}-${u}`
          if (col[v] === -1) {
            col[v] = col[u] ^ 1
            q.push(v)
            inQ.add(v)
            t.push('paint', `边 ${u}–${v}：${v} 尚未染色，染成与 ${u} 相反的 ${col[v] === 0 ? 'A' : 'B'} 组（color=${col[v]}）并入队。`, makeViews(), { vars: { u, v, colorV: col[v] } })
          } else if (col[v] === col[u]) {
            conflictPair = curKey
            ok = false
            t.push('conflict', `冲突！边 ${u}–${v} 两端都已经被染成了 ${col[u] === 0 ? 'A' : 'B'} 组（color 同为 ${col[v]}），说明存在奇数环，不是二分图。`, makeViews(), { vars: { u, v, sameColor: col[u] }, phase: '发现冲突' })
            break
          } else {
            t.push('loop', `边 ${u}–${v}：${v} 已染成相反的 ${col[v] === 0 ? 'A' : 'B'} 组（color=${col[v]} ≠ ${col[u]}），相容，无需操作。`, makeViews(), { vars: { u, v, colorV: col[v] } })
          }
        }
      }
      cur = -1
      curKey = ''
    }
    return t.done('out', ok ? '1' : '0', makeViews(), ok ? `所有顶点都成功二染色且没有同色边，图是二分图，输出 1。` : `发现同色冲突边 ${conflictPair}，存在奇环，输出 0。`)
  }
}

// 8. 并查集与路径压缩
const unionFind: Algorithm = {
  ...catalogItem('union-find'),
  idea: '把每个集合画成一棵「儿子指向父亲」的树，根节点的 parent 是自己。想知道两个元素是否同组，不用遍历整棵树，只要各自顺着 parent 指针爬到根比一比；合并两棵树也只需把一棵树的根挂到另一棵树的根下面。为了不让树越挂越高，union 用秩（高度上界）小的挂到秩大的下面，find 返程时顺手把沿途节点直接改指根，这就是路径压缩。',
  pattern: '找根靠爬 p[x]，合并接根按秩挂，回程路径全指根。',
  invariant: 'parent 数组始终构成若干棵有向根树（无环），同一棵树中的节点恰好属于同一连通集合；每次 find 返回的都是当前树的根。',
  pitfalls: [
    'union 时不先 find 找根而直接 p[a] = b，会把一条链的中间节点接走，制造假连接甚至破坏集合划分。',
    '把并查集的 parent 当成无向边做双向链接，或者以为必须压缩完路径才能正确 find。',
    '秩相等时忘记给新根的秩加一，或者把子节点的秩也一起乱改。'
  ],
  problems: [
    { title: 'LeetCode 547. 省份数量', url: 'https://leetcode.cn/problems/number-of-provinces/' },
    { title: 'LeetCode 684. 冗余连接', url: 'https://leetcode.cn/problems/redundant-connection/' }
  ],
  inputHint: '首行一个整数 `n`（节点编号 `0..n-1`）；随后若干行命令：`union a b`（合并 a、b 所在集合）、`find a`（查询 a 所在集合的根）、`conn a b`（判断 a、b 是否连通）。输出：`find a` 输出根编号，`conn a b` 输出 `1` 或 `0`，每个查询占一行，`union` 不输出。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <io.h>
#include <fcntl.h>
#endif
using namespace std;

struct DSU {
    vector<int> p, r;
    int comps;
@@init|    explicit DSU(int n) : p(n), r(n, 0), comps(n) {
        iota(p.begin(), p.end(), 0);
    }

@@find|    int find(int x) {
        int start = x;
        while (p[x] != x) {
@@climb|            x = p[x];
        }
        int root = x;
        x = start;
        while (p[x] != root) {
@@rewire|            int nxt = p[x]; p[x] = root; x = nxt;
        }
@@findRet|        return root;
    }

@@unionOp|    void unite(int a, int b) {
@@roots|        int ra = find(a), rb = find(b);
@@same|        if (ra == rb) return;
@@rankCmp|        if (r[ra] < r[rb]) swap(ra, rb);
@@link|        p[rb] = ra;
@@comps|        comps--;
        if (r[ra] == r[rb]) {
@@rankUp|            r[ra]++;
        }
    }
};

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int n;
    if (!(cin >> n)) return 0;
    DSU d(n);
    string op;
    int a, b;
    vector<string> out;
@@cmd|    while (cin >> op) {
        if (op == "union") {
            cin >> a >> b;
            d.unite(a, b);
        } else if (op == "find") {
            cin >> a;
@@findOut|            out.push_back(to_string(d.find(a)));
        } else {
            cin >> a >> b;
@@connOut|            out.push_back(d.find(a) == d.find(b) ? "1" : "0");
        }
    }
@@out|    for (const auto &s : out) cout << s << "\\n";
    return 0;
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

class DSU:
    def __init__(self, n):
@@init|        self.p = list(range(n))
        self.r = [0] * n
        self.comps = n

@@find|    def find(self, x):
        start = x
        while self.p[x] != x:
@@climb|            x = self.p[x]
        root = x
        x = start
        while self.p[x] != root:
@@rewire|            nxt = self.p[x]
            self.p[x] = root
            x = nxt
@@findRet|        return root

@@unionOp|    def unite(self, a, b):
@@roots|        ra, rb = self.find(a), self.find(b)
@@same|        if ra == rb:
            return
        if self.r[ra] < self.r[rb]:
@@rankCmp|            ra, rb = rb, ra
@@link|        self.p[rb] = ra
        self.comps -= 1
        if self.r[ra] == self.r[rb]:
@@rankUp|            self.r[ra] += 1

lines = [l.split() for l in sys.stdin.read().splitlines() if l.strip()]
n = int(lines[0][0])
d = DSU(n)
out = []
@@cmd|for parts in lines[1:]:
    op = parts[0]
    if op == 'union':
        d.unite(int(parts[1]), int(parts[2]))
    elif op == 'find':
@@findOut|        out.append(str(d.find(int(parts[1]))))
    else:
        a, b = int(parts[1]), int(parts[2])
@@connOut|        out.append('1' if d.find(a) == d.find(b) else '0')
@@out|sys.stdout.write('\\n'.join(out) + ('\\n' if out else ''))
`
  },
  presets: [
    {
      label: '平衡合并造深树后路径压缩',
      stdin: '8\nunion 0 1\nunion 2 3\nunion 0 2\nunion 4 5\nunion 6 7\nunion 4 6\nunion 0 4\nfind 7\nfind 3\nconn 1 5\n',
      expected: '0\n0\n1',
      note: '先构造 7→6→4→0 的三层链，find(7) 演示爬根与路径重连。'
    },
    {
      label: '重复合并与同根 union 短路',
      stdin: '6\nunion 0 1\nunion 2 3\nunion 1 3\nunion 3 1\nconn 0 3\nconn 0 4\nfind 3\nfind 4\n',
      expected: '1\n0\n0\n4'
    },
    {
      label: '自连通边界与多次查询',
      stdin: '5\nconn 2 2\nfind 0\nunion 3 4\nfind 4\nconn 0 3\nunion 0 3\nconn 3 2\nfind 4\n',
      expected: '1\n0\n3\n0\n0\n3'
    }
  ],
  run(stdin) {
    const t = new Tracer()
    const lines = stdin.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    const n = Number(lines[0])
    const p = Array.from({ length: n }, (_, i) => i)
    const r = Array<number>(n).fill(0)
    let comps = n
    let activeNode = -1, rootHi = -1, linkFrom = -1
    const focus = new Set<number>()
    const resetHi = () => { activeNode = -1; rootHi = -1; linkFrom = -1; focus.clear() }

    const layout = (): { nodes: GraphNodeV[]; edges: GraphEdgeV[] } => {
      const children: number[][] = Array.from({ length: n }, () => [])
      const roots: number[] = []
      for (let i = 0; i < n; i++) {
        if (p[i] === i) roots.push(i)
        else children[p[i]].push(i)
      }
      const xy = new Map<number, { x: number; y: number }>()
      roots.forEach((root, idx) => {
        const x = roots.length === 1 ? 400 : Math.round(90 + idx * (620 / (roots.length - 1)))
        xy.set(root, { x, y: 50 })
        const spreadKids = (u: number) => {
          const kids = children[u]
          const base = xy.get(u) as { x: number; y: number }
          kids.forEach((c, k) => {
            const off = Math.round((k - (kids.length - 1) / 2) * 72)
            xy.set(c, { x: Math.max(35, Math.min(765, base.x + off)), y: base.y + 80 })
            spreadKids(c)
          })
        }
        spreadKids(root)
      })
      const nodes: GraphNodeV[] = Array.from({ length: n }, (_, i) => {
        const pt = xy.get(i) as { x: number; y: number }
        let s: Tone = 'normal'
        if (focus.has(i)) s = 'window'
        if (rootHi === i || linkFrom === i) s = 'compare'
        if (activeNode === i) s = 'active'
        return { id: String(i), label: String(i), sub: `p=${p[i]}`, x: pt.x, y: pt.y, s }
      })
      const edges: GraphEdgeV[] = []
      for (let i = 0; i < n; i++) {
        if (p[i] !== i) {
          const hi = focus.has(i) || activeNode === i
          edges.push({ from: String(i), to: String(p[i]), directed: true, s: hi ? 'active' : 'normal' })
        }
      }
      return { nodes, edges }
    }

    const makeViews = (extraCaption = ''): View[] => {
      const { nodes, edges } = layout()
      return [
        graph('并查集森林（仅 parent 指针）', nodes, edges, { directed: true, caption: `箭头 child→parent 只画父指针，根在顶层 y=50；sub 显示 p=父节点。active 为指针 x 当前位置，window 为本次路径压缩涉及节点，compare 为参与 union 的根。${extraCaption ? ' ' + extraCaption : ''}` })
        ,
        strip('parent 数组', p.map((pi, i) => ({ label: String(pi), sub: `${i}:r${r[i]}`, s: i === activeNode ? 'active' as Tone : focus.has(i) ? 'window' as Tone : 'normal' as Tone })), { caption: `label=parent[i]，sub=下标:秩r；当前连通分量数 comps = ${comps}。` })
      ]
    }

    t.push('init', `创建 n=${n} 的并查集：每个节点 initial parent 指向自己（p[i]=i），秩 r[i]=0，初始有 ${n} 个独立分量。`, makeViews(), { vars: { n, comps }, phase: '初始化' })

    const traceFind = (startX: number): number => {
      resetHi()
      activeNode = startX
      focus.add(startX)
      t.push('find', `开始 find(${startX})：指针 x 从 ${startX} 出发，先沿 parent 指针向上爬到根，再把沿途节点直接改指到根（路径压缩）。`, makeViews(), { vars: { x: startX, start: startX }, phase: 'find 查询' })
      let x = startX
      while (p[x] !== x) {
        const old = x
        x = p[x]
        activeNode = x
        t.push('climb', `指针 x 上爬：${old} 的父节点是 ${p[old]}，所以 x 从 ${old} 跳到 ${x}（p[${x}]=${p[x]}${p[x] === x ? '，已到达根！' : '，还不是根，继续爬'}）。`, makeViews(), { vars: { x, from: old, rootCandidate: p[x] === x ? 1 : 0 }, phase: '第一趟：爬根' })
      }
      const root = x
      rootHi = root
      x = startX
      activeNode = x
      while (p[x] !== root) {
        const nxt = p[x]
        p[x] = root
        focus.add(x)
        activeNode = x
        t.push('rewire', `第二趟路径压缩：把沿途节点 ${x} 的父指针直接改指根 ${root}（原来指向 ${nxt}），下次 find 一步到位；随后 x 移到原父节点 ${nxt} 继续检查。`, makeViews(), { vars: { x, root, oldParent: nxt }, phase: '第二趟：重连' })
        x = nxt
      }
      activeNode = root
      t.push('findRet', `find(${startX}) 返回根 ${root}；所有在原始路径上的节点现在都直接挂在根 ${root} 下。`, makeViews(), { vars: { start: startX, root }, phase: 'find 完成' })
      return root
    }

    const outputs: string[] = []
    for (let li = 1; li < lines.length; li++) {
      const parts = lines[li].split(/\s+/)
      const op = parts[0]
      const a = Number(parts[1]), b = parts.length > 2 ? Number(parts[2]) : -1
      t.push('cmd', `读取命令：${lines[li]}。${op === 'union' ? `合并 ${a} 与 ${b} 所在集合（若已同集合则忽略）` : op === 'find' ? `查询 ${a} 所在树的根并输出` : `判断 ${a} 与 ${b} 是否同属一棵树，连通输出 1 否则 0`}。`, makeViews(), { vars: { op, a, b }, phase: '执行命令' })
      if (op === 'union') {
        t.push('unionOp', `调用 unite(${a}, ${b})：先分别 find 两个参数拿到各自的根，而不是直接拿 a、b 当根用。`, makeViews(), { vars: { a, b }, phase: 'union 合并' })
        const ra0 = traceFind(a), rb0 = traceFind(b)
        let ra = ra0, rb = rb0
        rootHi = ra; linkFrom = rb
        t.push('roots', `两端根分别为 ra=${ra}（秩 r=${r[ra]}）和 rb=${rb}（秩 r=${r[rb]}）。`, makeViews(), { vars: { ra, rb, rankA: r[ra], rankB: r[rb] }, phase: 'union 合并' })
        if (ra === rb) {
          t.push('same', `ra 与 rb 相同（都是 ${ra}），说明 ${a} 与 ${b} 本来就已经在同一个集合里，直接返回，不重复合并。`, makeViews(), { vars: { root: ra, comps }, phase: 'union 短路' })
          continue
        }
        if (r[ra] < r[rb]) {
          const tmp = ra; ra = rb; rb = tmp
        }
        t.push('rankCmp', `按秩合并：比较秩后让秩较大的根 ra=${ra}（秩 ${r[ra]}）作为新根，较小的根 rb=${rb}（秩 ${r[rb]}）去挂靠它，尽量压低树高。`, makeViews(), { vars: { ra, rb, rankRa: r[ra], rankRb: r[rb] } })
        p[rb] = ra
        comps--
        activeNode = rb
        t.push('link', `把根 ${rb} 的父指针改为 ${ra}：两棵根树合并为一棵，连通分量数减到 ${comps}。`, makeViews(), { vars: { linkedRoot: rb, newRoot: ra, comps }, phase: '接根' })
        if (r[ra] === r[rb]) {
          r[ra]++
          rootHi = ra
          t.push('rankUp', `因为合并前两根秩相等（都为 ${r[ra] - 1}），新根 ${ra} 的高度上界秩加一变为 ${r[ra]}；否则秩保持不变。`, makeViews(), { vars: { root: ra, newRank: r[ra], comps }, phase: '更新秩' })
        }
      } else if (op === 'find') {
        const root = traceFind(a)
        resetHi()
        activeNode = root
        outputs.push(String(root))
        t.push('findOut', `命令 find ${a} 的查询结果为根 ${root}，将 ${root} 追加到输出行列表。`, makeViews(), { vars: { query: a, root }, phase: '输出 find' })
      } else {
        const ra = traceFind(a), rb = traceFind(b)
        const same = ra === rb
        resetHi()
        rootHi = ra; linkFrom = rb
        outputs.push(same ? '1' : '0')
        t.push('connOut', `命令 conn ${a} ${b}：find(${a})=${ra}，find(${b})=${rb}，两根${same ? '相同，连通，输出 1' : '不同，不连通，输出 0'}。`, makeViews(), { vars: { a, b, ra, rb, connected: same }, phase: '输出 conn' })
      }
    }
    resetHi()
    return t.done('out', outputs.join('\n'), makeViews(), `全部命令执行完毕，共输出 ${outputs.length} 行查询结果：${outputs.join('、') || '无'}。`)
  }
}

// 9. Tarjan 强连通分量
const tarjanScc: Algorithm = {
  ...catalogItem('tarjan-scc'),
  idea: 'Tarjan 用一次 DFS 同时找出有向图里所有「互相都能到达对方」的最大集合。每个节点记录首次访问时间 dfn 和沿栈内祖先能倒退到的最小时间 low：只要 low[u] == dfn[u]，说明 u 是当前子树的最高点，从辅助栈栈顶一直弹到 u，就刚好切出一个完整的强连通分量。注意指向已经弹出栈的节点的边必须忽略——它属于早已结案的分量，不能把 low 往回拉。',
  pattern: '栈中追 low，根处弹栈切分量；只认在栈内的边。',
  invariant: '辅助栈中的节点恰好是所有已访问但尚未归入任何已输出 SCC 的节点；对每个在栈内的节点 u，low[u] 等于它（及其 DFS 子树内通过栈内节点边）能到达的最小 dfn。',
  pitfalls: [
    '回边更新 low[u] 时不检查 onStack[v]，结果把指向已弹出 SCC 的横边也算了进去，会把多个独立 SCC 错误并成一个大分量。',
    '弹栈条件写成弹出所有 low 相同的点或弹到栈空，而不是「弹到当前根 u 为止」，导致分量边界错乱。',
    '把 low 与父节点的 dfn 比较当作唯一判据，忽略子树通过多条路径传回来的 low[v]。'
  ],
  problems: [
    { title: 'LeetCode 1192. 查找集群内的「关键连接」', url: 'https://leetcode.cn/problems/critical-connections-in-a-network/' },
    { title: 'LeetCode 802. 找到最终的安全状态', url: 'https://leetcode.cn/problems/find-eventual-safe-states/' }
  ],
  inputHint: '首行 `n m`（顶点数 n、有向边数 m，顶点编号 `0..n-1`）；随后 m 行每行 `u v` 表示有向边 `u → v`（允许 m=0 的孤立点图）。第一行输出强连通分量个数 k；随后 k 行每行输出一个分量，分量内顶点升序、分量之间按最小顶点升序排列。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <io.h>
#include <fcntl.h>
#endif
using namespace std;

vector<vector<int>> adj;
vector<int> dfn, low, stk, inStk;
vector<vector<int>> sccs;
int timerCnt = 0;

void strongconnect(int u) {
@@enter|    dfn[u] = low[u] = ++timerCnt;
    stk.push_back(u);
    inStk[u] = 1;
@@loop|    for (int v : adj[u]) {
        if (!dfn[v]) {
            strongconnect(v);
@@lowTree|            low[u] = min(low[u], low[v]);
        } else if (inStk[v]) {
@@lowEdge|            low[u] = min(low[u], dfn[v]);
        }
    }
@@rootIf|    if (low[u] == dfn[u]) {
        vector<int> comp;
        while (true) {
@@pop|            int v = stk.back();
            stk.pop_back();
            inStk[v] = 0;
            comp.push_back(v);
            if (v == u) break;
        }
        sort(comp.begin(), comp.end());
        sccs.push_back(comp);
    }
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int n, m;
@@init|    if (!(cin >> n >> m)) return 0;
    adj.assign(n, {});
    dfn.assign(n, 0); low.assign(n, 0); inStk.assign(n, 0);
    for (int i = 0, u, v; i < m; i++) {
        cin >> u >> v;
        adj[u].push_back(v);
    }
    for (auto &a : adj) sort(a.begin(), a.end());
    for (int i = 0; i < n; i++) {
@@dfsLoop|        if (!dfn[i]) strongconnect(i);
    }
    sort(sccs.begin(), sccs.end());
@@out|    cout << sccs.size() << "\\n";
    for (auto &c : sccs) {
        for (size_t j = 0; j < c.size(); j++) cout << c[j] << (j + 1 == c.size() ? '\\n' : ' ');
    }
    return 0;
}
`,
    py: `
import sys
sys.setrecursionlimit(10000)
sys.stdout.reconfigure(newline='\\n')

data = list(map(int, sys.stdin.read().split()))
@@init|n, m = data[0], data[1]
adj = [[] for _ in range(n)]
for i in range(m):
    u, v = data[2 + 2 * i], data[3 + 2 * i]
    adj[u].append(v)
for a in adj:
    a.sort()
dfn = [0] * n
low = [0] * n
inStk = [0] * n
stk = []
sccs = []
timer = 0

def strongconnect(u):
    global timer
@@enter|    dfn[u] = low[u] = timer + 1
    timer += 1
    stk.append(u)
    inStk[u] = 1
@@loop|    for v in adj[u]:
        if dfn[v] == 0:
            strongconnect(v)
@@lowTree|            low[u] = min(low[u], low[v])
@@lowEdge|        elif inStk[v]:
            low[u] = min(low[u], dfn[v])
@@rootIf|    if low[u] == dfn[u]:
        comp = []
        while True:
@@pop|            v = stk.pop()
            inStk[v] = 0
            comp.append(v)
            if v == u:
                break
        comp.sort()
        sccs.append(comp)

for i in range(n):
@@dfsLoop|    if dfn[i] == 0:
        strongconnect(i)
sccs.sort()
lines = [str(len(sccs))] + [' '.join(map(str, c)) for c in sccs]
@@out|print('\\n'.join(lines))
`
  },
  presets: [
    {
      label: '两个非平凡大强连通分量',
      stdin: '8 10\n0 1\n1 2\n2 0\n2 3\n3 4\n4 5\n5 3\n5 6\n6 7\n7 5\n',
      expected: '2\n0 1 2\n3 4 5 6 7',
      note: '后半段 {3,4,5,6,7} 通过 7→5 闭合成同一个大 SCC。'
    },
    {
      label: '三个分量：两环一出口点',
      stdin: '7 8\n0 1\n1 2\n2 0\n1 3\n3 4\n4 5\n5 3\n5 6\n',
      expected: '3\n0 1 2\n3 4 5\n6'
    },
    {
      label: '零边孤立点图（m = 0）',
      stdin: '5 0\n',
      expected: '5\n0\n1\n2\n3\n4'
    }
  ],
  run(stdin) {
    const t = new Tracer()
    const lines = stdin.trim().split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    const [n, m] = lines[0].split(/\s+/).map(Number)
    const adj: number[][] = Array.from({ length: n }, () => [])
    const pairs: [number, number][] = []
    const pairSet = new Set<string>()
    for (let i = 0; i < m; i++) {
      const [u, v] = lines[i + 1].split(/\s+/).map(Number)
      adj[u].push(v)
      pairs.push([u, v])
      pairSet.add(`${u}->${v}`)
    }
    for (const a of adj) a.sort()
    const positions = Array.from({ length: n }, (_, i) => circlePos(i, n))
    const dfn = Array<number>(n).fill(0), low = Array<number>(n).fill(0)
    const onStack = Array<boolean>(n).fill(false)
    const sccStack: number[] = []
    const treeEdges = new Set<string>()
    const found: number[][] = []
    let timer = 0, curU = -1, curEdge = ''

    const makeViews = (useFoundStrip = false): View[] => {
      const nodes: GraphNodeV[] = Array.from({ length: n }, (_, i) => ({
        id: String(i), label: String(i), sub: `${i}/${dfn[i] || '-'}/${low[i] || '-'}`, x: positions[i].x, y: positions[i].y,
        s: onStack[i] ? 'window' : dfn[i] > 0 ? 'done' : 'normal'
      }))
      const edges: GraphEdgeV[] = pairs.map(([u, v]) => {
        const key = `${u}->${v}`
        let s: Tone = treeEdges.has(key) ? 'good' : 'normal'
        if (dfn[v] > 0 && !onStack[v]) s = 'muted'
        if (key === curEdge) s = 'active'
        return { from: String(u), to: String(v), s, directed: true, curved: pairSet.has(`${v}->${u}`) }
      })
      const sccSummary = found.map((c) => `{${c.join(',')}}`).join(' ') || '暂无'
      const views: View[] = [
        graph('Tarjan DFS 与 SCC 栈状态', nodes, edges, { directed: true, caption: '节点 sub = id/dfn/low（未访显示 -）。window 色 = 仍在 Tarjan 栈中（待归入某 SCC），done 色 = 已弹出并归入已完成 SCC，normal = 未访问；边 active 为当前检查边，good 为树边，muted 为指向已关闭 SCC 的边（不影响 low）。当前帧 u = ' + (curU < 0 ? '无' : curU) + '。' })
      ]
      if (useFoundStrip) {
        views.push(strip('已切分出的强连通分量', found.map((c, i) => ({ label: `{${c.join(',')}}`, sub: `SCC ${i + 1}`, s: 'done' as Tone })), { caption: `共找到 ${found.length} 个强连通分量` }))
      } else {
        views.push(strip('Tarjan 辅助栈（栈顶在最右）', sccStack.map((x) => ({ label: String(x), sub: `d${dfn[x]}/l${low[x]}`, s: 'window' as Tone })), { stack: true, caption: `栈内 ${sccStack.length} 个节点；已找到 ${found.length} 个 SCC：${sccSummary}` }))
      }
      return views
    }

    t.push('init', `读入 n=${n}, m=${m} 有向图；dfn 与 low 初始全为 0（0 表示尚未访问），Tarjan 栈为空，计时器 timer=0。`, makeViews(), { vars: { n, m, timer: 0 }, frames: [], phase: '初始化' })

    const strongconnect = (u: number, recStack: number[]): void => {
      timer++
      dfn[u] = low[u] = timer
      sccStack.push(u)
      onStack[u] = true
      const nextRec = [...recStack, u]
      const frames = () => nextRec.map((x) => `strongconnect(${x})`)
      t.push('enter', `进入 strongconnect(${u})：分配 dfn[${u}] = low[${u}] = ${timer}，把 ${u} 压入 Tarjan 栈（栈内现有 [${sccStack.join(', ')}]，染 window 色）。`, makeViews(), { vars: { u, dfnU: dfn[u], lowU: low[u], stackSize: sccStack.length }, frames: frames(), phase: 'DFS 访问' })
      curU = u
      for (const v of adj[u]) {
        curEdge = `${u}->${v}`
        if (dfn[v] === 0) {
          treeEdges.add(curEdge)
          t.push('loop', `检查出边 ${u}→${v}：终点 ${v} 尚未访问（dfn=0），沿树边递归 strongconnect(${v})；回来后将用 low[${v}] 更新 low[${u}]。`, makeViews(), { vars: { u, v, kind: 'treeEdge' }, frames: frames() })
          strongconnect(v, nextRec)
          curU = u
          curEdge = `${u}->${v}`
          const oldLow = low[u]
          low[u] = Math.min(low[u], low[v])
          t.push('lowTree', `子树 ${v} 已返回：更新 low[${u}] = min(旧 low ${oldLow}, low[${v}]=${low[v]}) = ${low[u]}。子树能倒退到的最高祖先信息上传给父节点 ${u}。`, makeViews(), { vars: { u, v, lowU: low[u], lowV: low[v] }, frames: frames(), phase: '回传 low' })
        } else if (onStack[v]) {
          const oldLow = low[u]
          low[u] = Math.min(low[u], dfn[v])
          t.push('lowEdge', `检查出边 ${u}→${v}：v 已访问且仍在 Tarjan 栈中（dfn=${dfn[v]}），说明可能连回栈内祖先；low[${u}] = min(${oldLow}, ${dfn[v]}) = ${low[u]}（注意用 dfn[v] 而非 low[v]）。`, makeViews(), { vars: { u, v, lowU: low[u], dfnV: dfn[v] }, frames: frames(), phase: '栈内回边' })
        } else {
          t.push('loop', `检查出边 ${u}→${v}：v 已访问但已经弹出 Tarjan 栈（属于已关闭的 SCC），这条跨边不能用来缩小 low[${u}]=${low[u]}，直接忽略。`, makeViews(), { vars: { u, v, skipped: 1 }, frames: frames(), phase: '忽略跨边' })
        }
      }
      curEdge = ''
      const isRoot = low[u] === dfn[u]
      t.push('rootIf', `检查节点 ${u} 是否为 SCC 根：low[${u}]=${low[u]}，dfn[${u}]=${dfn[u]}，${isRoot ? '两者相等！没有任何边能通到栈内更浅的祖先，从栈顶弹到 u 切出一个 SCC' : `low[${u}] < dfn[${u}]，说明 ${u} 还能通到栈内更浅祖先，不是根，保留在栈中返回上层`}。`, makeViews(), { vars: { u, lowU: low[u], dfnU: dfn[u], isRoot }, frames: frames(), phase: '根判定' })
      if (isRoot) {
        const comp: number[] = []
        while (true) {
          const v = sccStack.pop() as number
          onStack[v] = false
          comp.push(v)
          t.push('pop', `从 Tarjan 栈顶弹出节点 ${v}，标记为已完成（done 色）并放入当前分量 [${comp.join(', ')}]；${v === u ? '已弹到根 u，停止弹栈，一个 SCC 完整出炉' : '还未弹到根 u，继续弹下一个栈顶'}。`, makeViews(), { vars: { root: u, popped: v, compSize: comp.length }, frames: frames(), phase: '弹栈切分量' })
          if (v === u) break
        }
        comp.sort((a, b) => a - b)
        found.push(comp)
      }
    }

    for (let i = 0; i < n; i++) {
      t.push('dfsLoop', `外层主循环检查顶点 ${i}：dfn[${i}]=${dfn[i]}，${dfn[i] === 0 ? '尚未访问，以它为起点启动 strongconnect' : '已在之前的分量遍历中访问过，跳过'}。`, makeViews(), { vars: { i, dfnI: dfn[i] }, frames: [] })
      if (dfn[i] === 0) strongconnect(i, [])
    }
    curU = -1
    found.sort((a, b) => a[0] - b[0])
    const stdout = [String(found.length), ...found.map((c) => c.join(' '))].join('\n')
    const res = t.done('out', stdout, makeViews(true), `所有顶点均已归入 SCC，共 ${found.length} 个强连通分量：${found.map((c) => `{${c.join(',')}}`).join(' ')}。`)
    res.steps.forEach((st) => { st.frames = st.frames ?? [] })
    return res
  }
}

export const algorithms: Algorithm[] = [
  islandsDfs,
  gridBfs,
  multiSourceBfs,
  graphDfs,
  cycleDirected,
  topologicalSort,
  bipartiteCheck,
  unionFind,
  tarjanScc
]

