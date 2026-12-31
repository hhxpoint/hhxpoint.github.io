import { Tracer, arr, cell, strip, rects, ints } from '../builder'
import { catalogItem } from '../catalog'
import type { Algorithm, RectItem, Tone, View } from '../types'

type Interval = [number, number]

function laneLayout(intervals: Interval[]): { lane: number[]; count: number } {
  const laneEnds: number[] = []
  const lane: number[] = []
  intervals.forEach(([s, e], i) => {
    let found = -1
    for (let l = 0; l < laneEnds.length; l++) {
      if (laneEnds[l] <= s) {
        found = l
        break
      }
    }
    if (found === -1) {
      found = laneEnds.length
      laneEnds.push(e)
    } else {
      laneEnds[found] = e
    }
    lane[i] = found
  })
  return { lane, count: Math.max(1, laneEnds.length) }
}

export const algorithms: Algorithm[] = [
  {
    ...catalogItem('interval-scheduling'),
    idea: '直觉上我们会想挑最短的或开始最早的，但短区间可能横亘在许多长区间前面，把它们全堵死。按结束时间从前往后挑，等价于每次留下“结束得最早”的合法区间；用交换论证可知，任何最优解里的第一个区间都能换成它而不减少后续空间。因此每多留一步，剩下的时间轴都不会比别的选法更拥挤。',
    pattern: '按右端点升序排，左端点不早于上次右端点就拿下。',
    invariant: '扫描到任意区间时，已选区间两两不重叠，且 lastEnd 等于最后一个已选区间的右端点（未选过时为 -∞）；在剩余未扫描区间中，不存在能比当前已选集合多塞下更多区间的方案。',
    pitfalls: [
      '按左端点 s 排序会踩坑：一个 [0, 100] 的长区间排在最前，会挡住后面所有短区间；必须按右端点 e 排。',
      '首尾相接 [1,3] 与 [3,5] 不算重叠，判断条件应是 s >= lastEnd 而不是 s > lastEnd（除非题目特别说明端点也算冲突）。',
      '先过滤再排序或遍历时忘记同步更新 lastEnd，都会把重叠区间混进来。'
    ],
    problems: [
      { title: 'LeetCode 435. 无重叠区间', url: 'https://leetcode.cn/problems/non-overlapping-intervals/' },
      { title: 'LeetCode 452. 用最少数量的箭引爆气球', url: 'https://leetcode.cn/problems/minimum-number-of-arrows-to-burst-balloons/' },
      { title: 'LeetCode 646. 最长数对链', url: 'https://leetcode.cn/problems/maximum-length-of-pair-chain/' }
    ],
    inputHint: '第一行一个整数 n（区间个数，n≥1）；随后 n 行，每行两个整数 s e（s<e），表示一个半开兼容区间 [s,e)。',
    code: {
      cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
@@read|    cin >> n;
    vector<pair<int, int>> a(n);
    for (auto &p : a) cin >> p.first >> p.second;
@@sort|    sort(a.begin(), a.end(), [](const auto &x, const auto &y) {
        return x.second != y.second ? x.second < y.second : x.first < y.first;
    });
    int cnt = 0;
    long long lastEnd = LLONG_MIN;
@@scan|    for (auto [s, e] : a) {
        if (s >= lastEnd) {
@@take|            ++cnt;
            lastEnd = e;
        } else {
@@skip|            continue;
        }
    }
@@out|    cout << cnt << "\\n";
}
`,
      py: `
import sys

data = list(map(int, sys.stdin.read().split()))
@@read|n = data[0]
a = [(data[2 * i + 1], data[2 * i + 2]) for i in range(n)]
@@sort|a.sort(key=lambda x: (x[1], x[0]))
cnt = 0
last_end = -(10 ** 18)
@@scan|for s, e in a:
    if s >= last_end:
@@take|        cnt += 1
        last_end = e
    else:
@@skip|        continue
@@out|print(cnt)
`
    },
    presets: [
      {
        label: '经典重叠混合',
        stdin: '6\n1 4\n3 5\n0 6\n5 7\n8 9\n5 9\n',
        expected: '3'
      },
      {
        label: '首尾相接与包含',
        stdin: '7\n0 2\n2 4\n4 6\n1 10\n5 8\n8 9\n3 7\n',
        expected: '4'
      },
      {
        label: '长区间陷阱与端点冲突',
        stdin: '6\n0 20\n1 5\n6 10\n11 15\n4 8\n15 18\n',
        expected: '4'
      }
    ],
    run(stdin) {
      const t = new Tracer()
      const nums = ints(stdin)
      const n = nums[0]
      const original: Interval[] = []
      for (let i = 0; i < n; i++) original.push([nums[1 + 2 * i], nums[2 + 2 * i]])
      const order = original.map((_, i) => i).sort((i, j) => original[i][1] - original[j][1] || original[i][0] - original[j][0])
      const sorted = order.map((i) => original[i])
      const { lane, count: lanes } = laneLayout(sorted)
      const minS = Math.min(...sorted.map((x) => x[0]))
      const maxE = Math.max(...sorted.map((x) => x[1]))
      const span = Math.max(1, maxE - minS)
      const selected = new Set<number>()
      const skipped = new Set<number>()
      let lastEnd = -1000000000

      const view = (cur: number): View[] => {
        const items: RectItem[] = sorted.map(([s, e], idx) => {
          const st: Tone = idx === cur ? 'active' : selected.has(idx) ? 'good' : skipped.has(idx) ? 'muted' : 'normal'
          return {
            x: Number((((s - minS) / span) * 88 + 2).toFixed(2)),
            y: lane[idx] * 26 + 4,
            w: Number((((e - s) / span) * 88).toFixed(2)),
            h: 20,
            label: `[${s},${e}]`,
            s: st
          }
        })
        return [
          rects('时间轴上的区间（横向已按比例缩放）', 100, lanes * 26 + 10, items, `绿=已选，蓝=当前考察，灰=跳过；按右端点 e 排序后共 ${lanes} 条纵向轨道`),
          strip('已选区间（按结束先后）', [...selected].map((idx) => `[${sorted[idx][0]},${sorted[idx][1]}]`), { caption: `当前 lastEnd = ${lastEnd === -1000000000 ? '−∞' : lastEnd}` })
        ]
      }

      t.push('read', `读入 ${n} 个区间，原始顺序如下；贪心前必须先确定排序键。`, view(-1), { vars: { n, lastEnd: '-∞' }, phase: '读入' })
      t.push('sort', '按右端点 e 升序排序（e 相同再按 s 排），让最早结束的区间先被考虑。', [
        arr('排序后的 [s,e] 序列', sorted.map(([s, e]) => cell(`[${s},${e}]`, 'normal', undefined, `e=${e}`)), { caption: '下标为排序后的顺序，右端点单调不减' })
      ], { vars: { n }, phase: '排序' })

      sorted.forEach(([s, e], idx) => {
        t.push('scan', `考察区间 [${s},${e}]：左端点 s=${s} 与上一个已选区间的右端点 lastEnd=${lastEnd === -1000000000 ? '−∞' : lastEnd} 比较。`, view(idx), {
          vars: { i: idx, s, e, lastEnd: lastEnd === -1000000000 ? '−∞' : lastEnd },
          phase: '扫描'
        })
        if (s >= lastEnd) {
          selected.add(idx)
          lastEnd = e
          t.push('take', `s=${s} ≥ lastEnd，与已选区间不冲突，选中 [${s},${e}] 并把 lastEnd 推进到 ${e}。`, view(idx), {
            vars: { i: idx, cnt: selected.size, lastEnd: e },
            phase: '选择'
          })
        } else {
          skipped.add(idx)
          t.push('skip', `s=${s} < lastEnd=${lastEnd}，该区间与已选区间重叠；跳过它不会减少最优解数量。`, view(idx), {
            vars: { i: idx, cnt: selected.size, lastEnd },
            phase: '跳过'
          })
        }
      })

      const stdout = String(selected.size)
      t.push('out', `所有区间考察完毕，互不重叠区间最多为 ${selected.size} 个。`, view(-1), { vars: { cnt: selected.size }, phase: '输出' })
      return t.done('out', stdout, view(-1), `贪心结束：共选出 ${selected.size} 个无重叠区间，输出 ${stdout}。`)
    }
  },

  {
    ...catalogItem('merge-intervals'),
    idea: '两个区间会不会重叠，在乱序时很难判断；一旦按左端点 s 从小到大排好，当前区间和正在合并的区间之间就不可能再隔着别的左端点。此时只需看它的左端点是否落在当前合并区间的右端点之内：若重叠，右端点取 max 向右扩；若不重叠，当前合并区间就彻底封口，不可能再被后面的区间碰到。',
    pattern: '按左端点排序，重叠取 max 扩右端，不重叠另起一段。',
    invariant: '处理完前 i 个排序后的区间后，merged 中的区间两两不重叠且保持原顺序；cur=[cs,ce] 是所有尚未输出区间合并后的右端最大范围（已归入 merged 或正在维护）。',
    pitfalls: [
      '忘记先按左端点排序就直接合并相邻元素，会漏掉顺序靠后但左端点很小的区间。',
      '用 ce = max(ce, e) 时误写成 ce = e，遇到“大区间包含小区间”（如 [1,10] 后接 [2,3]）会把右边界缩回去。',
      '循环结束只 push 了中间结果而漏掉最后一个 cur，导致输出少一段。'
    ],
    problems: [
      { title: 'LeetCode 56. 合并区间', url: 'https://leetcode.cn/problems/merge-intervals/' },
      { title: 'LeetCode 57. 插入区间', url: 'https://leetcode.cn/problems/insert-interval/' },
      { title: 'LeetCode 228. 汇总区间', url: 'https://leetcode.cn/problems/summary-ranges/' }
    ],
    inputHint: '第一行一个整数 n（区间个数，n≥1）；随后 n 行，每行两个整数 s e（s≤e），表示一个闭区间 [s,e]。',
    code: {
      cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
@@read|    cin >> n;
    vector<pair<int, int>> a(n);
    for (auto &p : a) cin >> p.first >> p.second;
@@sort|    sort(a.begin(), a.end());
@@initCur|    int cs = a[0].first, ce = a[0].second;
    vector<pair<int, int>> merged;
@@scan|    for (int i = 1; i < n; ++i) {
        if (a[i].first <= ce) {
@@merge|            ce = max(ce, a[i].second);
        } else {
@@pushNew|            merged.push_back({cs, ce});
            cs = a[i].first; ce = a[i].second;
        }
    }
@@pushLast|    merged.push_back({cs, ce});
@@out|    for (size_t i = 0; i < merged.size(); ++i) {
        if (i) cout << ' ';
        cout << merged[i].first << ' ' << merged[i].second;
    }
    cout << '\\n';
}
`,
      py: `
import sys

data = list(map(int, sys.stdin.read().split()))
@@read|n = data[0]
a = [(data[2 * i + 1], data[2 * i + 2]) for i in range(n)]
@@sort|a.sort()
@@initCur|cs, ce = a[0]
merged = []
@@scan|for i in range(1, n):
    s, e = a[i]
    if s <= ce:
@@merge|        ce = max(ce, e)
    else:
@@pushNew|        merged.append((cs, ce))
        cs, ce = s, e
@@pushLast|merged.append((cs, ce))
@@out|print(' '.join(f'{s} {e}' for s, e in merged))
`
    },
    presets: [
      {
        label: '经典重叠与嵌套',
        stdin: '5\n1 3\n2 6\n8 10\n15 18\n4 5\n',
        expected: '1 6 8 10 15 18',
        note: '输出格式：所有合并后的区间按左端点顺序压平成一行，即 s1 e1 s2 e2 …'
      },
      {
        label: '首尾相接与乱序',
        stdin: '6\n4 5\n1 4\n7 9\n9 12\n0 1\n20 21\n',
        expected: '0 5 7 12 20 21',
        note: '输出格式：s1 e1 s2 e2 … 空格分隔一行'
      },
      {
        label: '包含区间与独立单点',
        stdin: '5\n1 10\n2 3\n4 6\n20 20\n5 15\n',
        expected: '1 15 20 20',
        note: '输出格式：s1 e1 s2 e2 … 空格分隔一行'
      }
    ],
    run(stdin) {
      const t = new Tracer()
      const nums = ints(stdin)
      const n = nums[0]
      const original: Interval[] = []
      for (let i = 0; i < n; i++) original.push([nums[1 + 2 * i], nums[2 + 2 * i]])
      const sorted = [...original].sort((x, y) => x[0] - y[0] || x[1] - y[1])
      const minS = Math.min(...sorted.map((x) => x[0]))
      const maxE = Math.max(...sorted.map((x) => x[1]))
      const span = Math.max(1, maxE - minS)
      const merged: Interval[] = []
      let cs = sorted[0][0]
      let ce = sorted[0][1]

      const views = (curIdx: number, highlightMerge = false): View[] => {
        const visible = curIdx >= 0 ? sorted.slice(0, curIdx + 1) : sorted
        const items: RectItem[] = []
        visible.forEach(([s, e], idx) => {
          const isCur = curIdx >= 0 && idx === curIdx
          const belongsCur = !isCur && s <= ce && e <= ce && s >= cs && idx > 0
          const st: Tone = isCur ? (highlightMerge ? 'good' : 'active') : belongsCur ? 'window' : 'muted'
          items.push({
            x: Number((((s - minS) / span) * 88 + 2).toFixed(2)),
            y: 8 + (idx % 3) * 24,
            w: Number((((e - s) / span) * 88).toFixed(2)),
            h: 18,
            label: `[${s},${e}]`,
            s: st
          })
        })
        items.push({
          x: Number((((cs - minS) / span) * 88 + 2).toFixed(2)),
          y: 92,
          w: Math.max(2, Number((((ce - cs) / span) * 88).toFixed(2))),
          h: 24,
          label: `cur[${cs},${ce}]`,
          s: 'good'
        })
        return [
          rects('区间与当前合并框 cur', 100, 126, items, '底部绿色长条为当前合并区间 cur；上方为已读入区间'),
          arr('已确定的 merged 结果', merged.length ? merged.map(([s, e]) => cell(`[${s},${e}]`, 'done')) : [cell('暂空', 'muted')], {
            caption: `cur 右端点 ce=${ce}`
          })
        ]
      }

      t.push('read', `读入 ${n} 个乱序区间，直接两两比较效率低且易乱，先按左端点排序。`, [
        arr('原始输入顺序', original.map(([s, e]) => cell(`[${s},${e}]`)), { caption: '尚未排序' })
      ], { vars: { n }, phase: '读入' })
      t.push('sort', '按左端点 s 升序排列后，后面的区间左端点只会越来越大。', [
        arr('按 s 排序后', sorted.map(([s, e]) => cell(`[${s},${e}]`, 'normal', undefined, `s=${s}`)), { caption: '左端点单调不减' })
      ], { vars: { n }, phase: '排序' })
      t.push('initCur', `初始化当前合并区间 cur=[${cs},${ce}]，先不急着放进答案。`, views(0), {
        vars: { cs, ce, mergedCount: 0 },
        phase: '初始化'
      })

      for (let i = 1; i < n; i++) {
        const [s, e] = sorted[i]
        t.push('scan', `读取排序后第 ${i} 个区间 [${s},${e}]，检查 s=${s} 是否不超过 cur 右端点 ce=${ce}。`, views(i), {
          vars: { i, s, e, ce },
          phase: '扫描'
        })
        if (s <= ce) {
          const oldCe = ce
          ce = Math.max(ce, e)
          t.push('merge', `${s} ≤ ${oldCe}，发生重叠（或相接），右端点取 max(${oldCe}, ${e}) = ${ce}，cur 变为 [${cs},${ce}]。`, views(i, true), {
            vars: { i, cs, ce, oldCe },
            phase: '扩张'
          })
        } else {
          merged.push([cs, ce])
          t.push('pushNew', `${s} > ${ce}，中间出现空隙！当前 cur=[${cs},${ce}] 再也不会被后面区间碰到，收入 merged，并另起 cur=[${s},${e}]。`, views(i), {
            vars: { i, mergedCount: merged.length, cs: s, ce: e },
            phase: '封口'
          })
          cs = s
          ce = e
        }
      }

      merged.push([cs, ce])
      t.push('pushLast', `循环结束，把最后维护的 cur=[${cs},${ce}] 补进 merged。`, views(n - 1), {
        vars: { mergedCount: merged.length },
        phase: '收尾'
      })
      const nonOverlap = merged.every((seg, idx) => idx === 0 || seg[0] > merged[idx - 1][1])
      t.push('pushLast', `收尾校验：merged 共 ${merged.length} 段，相邻区间右端点均严格小于下一段左端点吗？${nonOverlap ? '是，互不重叠且按序排列。' : '否'}`, views(n - 1), {
        vars: { mergedCount: merged.length, nonOverlap },
        phase: '收尾校验'
      })
      const stdout = merged.flat().join(' ')
      t.push('out', `共得到 ${merged.length} 个互不重叠的合并区间，按 s1 e1 s2 e2 … 压平输出。`, views(n - 1), { vars: { mergedCount: merged.length }, phase: '输出' })
      return t.done('out', stdout, views(n - 1), `合并完成，按行输出 ${merged.length} 个区间。`)
    }
  },

  {
    ...catalogItem('jump-game'),
    idea: '暴力枚举“从每个位置跳多远”会重复探索大量路径，指数爆炸。但能否到达终点只取决于“目前最远能踩到哪一格”reach：只要在遍历 reach 覆盖范围内的格子时不断把 reach 向外推，就能一次性汇总所有可能路径的总覆盖力。如果还没推到终点前 reach 就被某个 0 挡死，任何走法都跨不过这道断层。',
    pattern: '维护最远可达下标 reach，只在 i ≤ reach 的格子里更新。',
    invariant: '循环不变量：当 i 到达下标 i 时，reach 恰好等于从 0..i-1 中任意位置起跳一次所能到达的最远下标；若 i > reach，说明前 i 格全部不可达。',
    pitfalls: [
      '更新 reach 时写成 i + a[i] 而不与旧 reach 取 max，会把原本已经能到的更远位置缩回去。',
      '循环条件漏写 i <= reach（或 i <= reach 的边界判断），会把根本踩不到的格子当成跳板。',
      '把“最后一步必须恰好落在 n-1”当成条件：跳跃游戏允许跳过头或落在任意位置，只要 reach >= n-1 即可。'
    ],
    problems: [
      { title: 'LeetCode 55. 跳跃游戏', url: 'https://leetcode.cn/problems/jump-game/' },
      { title: 'LeetCode 45. 跳跃游戏 II', url: 'https://leetcode.cn/problems/jump-game-ii/' },
      { title: 'LeetCode 1306. 跳跃游戏 III', url: 'https://leetcode.cn/problems/jump-game-iii/' }
    ],
    inputHint: '第一行一个整数 n（数组长度，n≥1）；第二行 n 个非负整数 a0 a1 … a[n-1]，表示每格最多可跳步数。',
    code: {
      cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
@@read|    cin >> n;
    vector<int> a(n);
    for (auto &x : a) cin >> x;
@@init|    int reach = 0;
@@scan|    for (int i = 0; i < n && i <= reach; ++i) {
@@upd|        reach = max(reach, i + a[i]);
    }
    bool ok = reach >= n - 1;
@@out|    cout << (ok ? 1 : 0) << "\\n";
}
`,
      py: `
import sys

data = list(map(int, sys.stdin.read().split()))
@@read|n = data[0]
a = data[1:1 + n]
@@init|reach = 0
@@scan|for i in range(n):
    if i > reach:
        break
@@upd|    reach = max(reach, i + a[i])
ok = reach >= n - 1
@@out|print(1 if ok else 0)
`
    },
    presets: [
      {
        label: '经典可到达',
        stdin: '5\n2 3 1 1 4\n',
        expected: '1'
      },
      {
        label: '断层阻挡不可达',
        stdin: '6\n1 1 1 1 0 5\n',
        expected: '0'
      },
      {
        label: '长覆盖与大步跳跃',
        stdin: '7\n3 0 8 0 0 1 2\n',
        expected: '1'
      }
    ],
    run(stdin) {
      const t = new Tracer()
      const data = ints(stdin)
      const n = data[0]
      const a = data.slice(1, 1 + n)
      let reach = 0
      let stoppedAt = -1

      const view = (curI: number, highlightUpd = false): View[] => {
        const items = a.map((v, i) => {
          let tone: Tone = 'normal'
          if (stoppedAt >= 0 && i >= stoppedAt) tone = 'muted'
          else if (i <= reach) tone = i === curI ? (highlightUpd ? 'good' : 'active') : 'window'
          return cell(v, tone, i === curI ? 'i' : undefined, `idx ${i}`)
        })
        return [
          arr('跳跃数组与覆盖范围', items, {
            mode: 'bar',
            pointers: [
              { label: 'reach', at: Math.max(-0.5, Math.min(reach, n - 0.5)), tone: 'olive' },
              ...(curI >= 0 && curI < n ? [{ label: 'i', at: curI, tone: 'red' as const }] : [])
            ],
            bracket: [0, Math.max(0, Math.min(reach, n - 1)), `reach=${reach}`],
            caption: `窗口底色为当前 reach 覆盖区；目标最后一格下标为 ${n - 1}`
          })
        ]
      }

      t.push('read', `读入长度 ${n} 的数组，下标从 0 到 ${n - 1}。`, [
        arr('原始跳跃能力', a.map((v, i) => cell(v, 'normal', undefined, `idx ${i}`)), { mode: 'bar' })
      ], { vars: { n }, phase: '读入' })
      t.push('init', '初始站在下标 0，最初最远可达 reach=0。', view(0), { vars: { reach, target: n - 1 }, phase: '初始化' })
      t.push('init', `初始覆盖窗口为 [0, ${reach}]（只有 0 号格踩得到），终点目标下标为 ${n - 1}。`, view(0), {
        vars: { reach, target: n - 1 },
        phase: '初始化'
      })

      let i = 0
      for (; i < n && i <= reach; i++) {
        t.push('scan', `检查下标 i=${i}：i=${i} ≤ reach=${reach}，说明这一格确实踩得到，它的跳跃能力可参与扩张。`, view(i), {
          vars: { i, reach, ai: a[i], target: n - 1 },
          phase: '扫描'
        })
        const old = reach
        reach = Math.max(reach, i + a[i])
        t.push('upd', `从 i=${i} 最多跳到 ${i}+${a[i]}=${i + a[i]}，与旧 reach=${old} 取最大值得 reach=${reach}。`, view(i, true), {
          vars: { i, reach, oldReach: old },
          phase: '扩张'
        })
      }
      if (i < n && i > reach) {
        stoppedAt = i
        t.push('scan', `i=${i} > reach=${reach}！前面的跳板连 ${i} 号格都踩不到，灰色区域成为无法跨越的断层。`, view(i), {
          vars: { i, reach, target: n - 1 },
          phase: '阻断'
        })
      }
      const ans = reach >= n - 1 ? 1 : 0
      t.push('out', `循环结束 reach=${reach}，目标下标 ${n - 1}，reach ≥ n-1 成立吗？${ans ? '成立' : '不成立'}。`, view(-1), {
        vars: { reach, target: n - 1, ans },
        phase: '判定'
      })
      return t.done('out', String(ans), view(-1), ans ? `最远可达 reach=${reach} 已覆盖终点 ${n - 1}，输出 1。` : `最远只到 reach=${reach}，够不到终点 ${n - 1}，输出 0。`)
    }
  },

  {
    ...catalogItem('jump-game-ii'),
    idea: '把跳跃过程想成水波一层层向外扩：第 1 跳能到达的范围是 [0, a0]；在这个范围内把每一格的弹跳力都试一遍，算出的最远点 farthest 就是第 2 跳能覆盖到的最远距离。因此不必记录“每一跳具体落在哪一格”，只要当扫描指针 i 越过上一层边界 curEnd 时，就结算一次跳跃，并把边界推进到刚算好的 farthest。这比逐状态 BFS 省掉队列和去重，又能拿到严格最少跳数。',
    pattern: 'curEnd 圈出本跳边界，圈内刷 farthest，i 撞线就跳一次。',
    invariant: '在进入下标 i 的处理前：jumps 表示到达 [0..curEnd] 内任意位置所需的最少跳数；farthest 表示在 [0..i] 范围内各点起跳能到达的最远下标（即再跳一次的最远覆盖）。',
    pitfalls: [
      '在 i == curEnd 之外的地方跳数加一，会把“本跳覆盖范围内还在探索”误当成“已经用完一跳”。',
      '先判断 i == curEnd 还是先更新 farthest 顺序写错：必须先更新 farthest（本格贡献），再处理边界结算。',
      '循环上界写成 i < n：最后一格不需要再为下一跳做规划；若输入不保证可达终点，还需额外检查 curEnd 是否 ≥ n-1。'
    ],
    problems: [
      { title: 'LeetCode 45. 跳跃游戏 II', url: 'https://leetcode.cn/problems/jump-game-ii/' },
      { title: 'LeetCode 55. 跳跃游戏', url: 'https://leetcode.cn/problems/jump-game/' },
      { title: 'LeetCode 1024. 视频拼接', url: 'https://leetcode.cn/problems/video-stitching/' }
    ],
    inputHint: '第一行一个整数 n（数组长度，n≥2，保证从 0 能跳到最后一格）；第二行 n 个非负整数 a0 a1 … a[n-1]。',
    code: {
      cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
@@read|    cin >> n;
    vector<int> a(n);
    for (auto &x : a) cin >> x;
@@init|    int jumps = 0, curEnd = 0, farthest = 0;
@@scan|    for (int i = 0; i < n - 1; ++i) {
@@upd|        farthest = max(farthest, i + a[i]);
        if (i == curEnd) {
@@jump|            ++jumps; curEnd = farthest;
        }
    }
@@out|    cout << jumps << "\\n";
}
`,
      py: `
import sys

data = list(map(int, sys.stdin.read().split()))
@@read|n = data[0]
a = data[1:1 + n]
@@init|jumps, cur_end, farthest = 0, 0, 0
@@scan|for i in range(n - 1):
@@upd|    farthest = max(farthest, i + a[i])
    if i == cur_end:
@@jump|        jumps += 1
        cur_end = farthest
@@out|print(jumps)
`
    },
    presets: [
      {
        label: '经典两步到达',
        stdin: '6\n2 4 1 1 1 1\n',
        expected: '2'
      },
      {
        label: '多跳逐层推进',
        stdin: '7\n2 3 1 1 4 2 1\n',
        expected: '3'
      },
      {
        label: '大跨度直达终点',
        stdin: '6\n5 1 1 1 1 1\n',
        expected: '1'
      }
    ],
    run(stdin) {
      const t = new Tracer()
      const data = ints(stdin)
      const n = data[0]
      const a = data.slice(1, 1 + n)
      let jumps = 0
      let curEnd = 0
      let farthest = 0

      const view = (curI: number): View[] => {
        const items = a.map((v, idx) => {
          let tone: Tone = 'normal'
          if (idx <= curEnd) tone = 'window'
          if (idx < curI) tone = tone === 'window' ? 'path' : 'muted'
          if (idx === curI) tone = 'active'
          return cell(v, tone, idx === curI ? 'i' : undefined, `idx ${idx}`)
        })
        return [
          arr('分层跳跃覆盖', items, {
            mode: 'bar',
            pointers: [
              { label: 'i', at: Math.min(curI, n - 1), tone: 'red' },
              { label: 'end', at: Math.min(curEnd, n - 1), tone: 'ochre' },
              { label: 'reach', at: Math.min(farthest, n - 1), tone: 'olive' }
            ],
            bracket: [0, Math.min(curEnd, n - 1), `本跳边界 end=${curEnd}`],
            caption: `farthest=${farthest} 是下一跳能到的最远位置；浅色 path 为已扫过的格子`
          })
        ]
      }

      t.push('read', `读入数组，保证从 0 可到达下标 ${n - 1}；不需要关心每一跳的具体落点。`, [
        arr('跳跃数组', a.map((v, i) => cell(v, 'normal', undefined, `idx ${i}`)), { mode: 'bar' })
      ], { vars: { n }, phase: '读入' })
      t.push('init', '初始化 jumps=0，第一层（0 跳能覆盖）边界 curEnd=0，farthest=0。', view(0), {
        vars: { jumps, curEnd, farthest },
        phase: '初始化'
      })

      for (let i = 0; i < n - 1; i++) {
        t.push('scan', `扫描下标 i=${i}（当前第 ${jumps} 跳覆盖到 curEnd=${curEnd}）：用这一格的跳跃力更新下一跳范围。`, view(i), {
          vars: { i, jumps, curEnd, farthest },
          phase: '扫描'
        })
        const oldF = farthest
        farthest = Math.max(farthest, i + a[i])
        t.push('upd', `i+a[i] = ${i}+${a[i]} = ${i + a[i]}，与旧 farthest=${oldF} 取最大得到 farthest=${farthest}。`, view(i), {
          vars: { i, farthest, curEnd, jumps },
          phase: '扩张下一层'
        })
        if (i === curEnd) {
          jumps++
          curEnd = farthest
          t.push('jump', `i=${i} 撞上本跳边界 curEnd！本跳覆盖的格子已全部利用完，正式起跳一次（jumps=${jumps}），新边界推进到 farthest=${curEnd}。`, view(i), {
            vars: { i, jumps, curEnd, farthest },
            phase: '结算跳跃'
          })
        }
      }
      t.push('out', `扫描到下标 n-2=${n - 2} 即可确定最后一跳，最少跳数为 ${jumps}。`, view(n - 1), {
        vars: { jumps, curEnd, farthest },
        phase: '输出'
      })
      return t.done('out', String(jumps), view(n - 1), `分层贪心结束，最少需要 ${jumps} 跳到达最后一格。`)
    }
  },

  {
    ...catalogItem('gcd-euclid'),
    idea: '两个正整数 a、b 的最大公因数，几何上就是能把 a×b 矩形恰好无重叠铺满的最大正方形边长。先横着切下尽可能多的 b×b 正方形，剩下的余料宽度就是 a mod b；由于切下的正方形边长本身也含有原公因数，求“原矩形与余料”的公因数与求“b 与余料”的公因数完全等价。如此长边换短边反复切，矩形越来越小但公因数集合不变，直到余数为 0，最后切出的正方形边长就是 gcd。',
    pattern: '长边按短边切方块，余数接棒继续切，除到余 0。',
    invariant: '每一步都有 gcd(原 a, 原 b) = gcd(当前 a, 当前 b)；几何上已切下的所有正方形加上剩余未切矩形，恰好无重叠铺满最初的 W×H 矩形。',
    pitfalls: [
      '把循环条件写成 b > 1 会提前漏掉最后一次取模（例如 gcd 恰好为 2 时），条件应是 b != 0，答案在 a 中。',
      '更新顺序写成 a = b 后再算 b = a % b 会立刻把 b 算成 0，必须先用临时变量 r = a % b 再同时移位。',
      '矩形切正方形演示时把方块重叠画或忘记 k=floor(a/b) 个一起切，会破坏面积守恒的直觉（代码本身只做取模，不真的逐格枚举）。'
    ],
    problems: [
      { title: 'LeetCode 1979. 找出数组的最大公约数', url: 'https://leetcode.cn/problems/find-greatest-common-divisor-of-array/' },
      { title: 'LeetCode 365. 水壶问题', url: 'https://leetcode.cn/problems/water-and-jug-problem/' },
      { title: 'LeetCode 1071. 字符串的最大公因子', url: 'https://leetcode.cn/problems/greatest-common-divisor-of-strings/' }
    ],
    inputHint: '一行两个正整数 a b（1≤a,b≤10^9），空格分隔。',
    code: {
      cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    long long a, b;
@@read|    cin >> a >> b;
@@loop|    while (b != 0) {
@@mod|        long long r = a % b;
@@upd|        a = b; b = r;
    }
@@out|    cout << a << "\\n";
}
`,
      py: `
import sys

@@read|a, b = map(int, sys.stdin.read().split())
@@loop|while b != 0:
@@mod|    r = a % b
@@upd|    a, b = b, r
@@out|print(a)
`
    },
    presets: [
      {
        label: '互质两数',
        stdin: '48 35\n',
        expected: '1'
      },
      {
        label: '经典中等 1071 与 462',
        stdin: '1071 462\n',
        expected: '21'
      },
      {
        label: '整除倍数关系',
        stdin: '240 24\n',
        expected: '24'
      }
    ],
    run(stdin) {
      const t = new Tracer()
      const data = ints(stdin)
      let a = data[0]
      let b = data[1]
      if (a < b) {
        const tmp = a
        a = b
        b = tmp
      }
      const W = a
      const H = b
      const scale = Math.min(680 / W, 240 / H)
      interface CutSquare { x: number; y: number; w: number; h: number; batch: number }
      const squares: CutSquare[] = []
      let rx = 0
      let ry = 0
      let rw = W
      let rh = H
      let batch = 0

      const toPx = (v: number) => Number(v.toFixed(2))
      const makeView = (extraRem?: { x: number; y: number; w: number; h: number } | null, activeBatch = -1): View[] => {
        const items: RectItem[] = squares.map((sq) => ({
          x: toPx(30 + sq.x * scale),
          y: toPx(20 + sq.y * scale),
          w: toPx(sq.w * scale),
          h: toPx(sq.h * scale),
          label: `${sq.w}×${sq.w}`,
          s: sq.batch === activeBatch ? 'good' : activeBatch === -2 ? 'done' : 'muted'
        }))
        const rem = extraRem === undefined ? (rw > 0 && rh > 0 ? { x: rx, y: ry, w: rw, h: rh } : null) : extraRem
        if (rem && rem.w > 0 && rem.h > 0) {
          items.push({
            x: toPx(30 + rem.x * scale),
            y: toPx(20 + rem.y * scale),
            w: toPx(rem.w * scale),
            h: toPx(rem.h * scale),
            label: `余 ${rem.w}×${rem.h}`,
            s: 'active'
          })
        }
        return [
          rects(`欧几里得矩形切割（原矩形 ${W}×${H}）`, 740, 280, items, '每个方块边长等于切它的短边；蓝色为剩余矩形，绿色为本轮切出的正方形，灰色为更早轮次')
        ]
      }

      t.push('read', `读入 a=${data[0]}、b=${data[1]}；把长边 ${W} 放在水平方向画成 ${W}×${H} 矩形（交换顺序不影响 gcd）。`, makeView(), {
        vars: { a, b, W, H },
        phase: '读入'
      })

      while (b !== 0) {
        const k = Math.floor(a / b)
        const horizontal = rw >= rh
        const side = horizontal ? rh : rw
        const startRx = rx
        const startRy = ry
        const startRw = rw
        const startRh = rh
        t.push('loop', `当前算术对 (a,b)=(${a},${b})，对应剩余矩形 ${rw}×${rh}；沿长边可并排切下 k=⌊${a}/${b}⌋=${k} 个边长 ${side} 的正方形。`, makeView(), {
          vars: { a, b, k, side },
          phase: '规划切割'
        })

        for (let j = 0; j < k; j++) {
          if (horizontal) {
            squares.push({ x: startRx + j * side, y: startRy, w: side, h: side, batch })
          } else {
            squares.push({ x: startRx, y: startRy + j * side, w: side, h: side, batch })
          }
          const extraRem = horizontal
            ? { x: startRx + (j + 1) * side, y: startRy, w: startRw - (j + 1) * side, h: startRh }
            : { x: startRx, y: startRy + (j + 1) * side, w: startRw, h: startRh - (j + 1) * side }
          t.push('mod', `切下本轮第 ${j + 1}/${k} 个 ${side}×${side} 正方形；它在原矩形坐标 (${squares[squares.length - 1].x}, ${squares[squares.length - 1].y}) 处与已有方块严丝合缝。`, makeView(extraRem, batch), {
            vars: { a, b, k, cut: j + 1, side },
            phase: '切正方形'
          })
        }

        const r = a % b
        t.push('mod', `本轮共切走 ${k} 个 ${side}×${side} 方块，剩余边角料宽 ${horizontal ? startRw - k * side : rw}、高 ${horizontal ? rh : startRh - k * side}；算术上 ${a} = ${k}×${b} + ${r}，余数 r=${r}。`, makeView(undefined, batch), {
          vars: { a, b, k, r },
          phase: '取余'
        })

        batch++
        a = b
        b = r
        if (horizontal) {
          rx = startRx + k * side
          ry = startRy
          rw = startRw - k * side
          rh = startRh
        } else {
          rx = startRx
          ry = startRy + k * side
          rw = startRw
          rh = startRh - k * side
        }
        t.push('upd', `把余数交给下一轮：新的 (a,b)=(${a},${b})；${b === 0 ? '余数为 0，无法再切，最后这批正方形边长就是答案。' : `新矩形 ${rw}×${rh} 与原矩形拥有完全相同的公因数。`}`, makeView(), {
          vars: { a, b, remW: rw, remH: rh },
          phase: '更新矩形'
        })
      }

      const stdout = String(a)
      t.push('out', `余数已为 0，此时 b=0，最大公因数保存在 a=${a}。`, makeView(null, -2), { vars: { gcd: a }, phase: '完成' })
      return t.done('out', stdout, makeView(null, -2), `整个 ${W}×${H} 矩形被边长 ${a} 的正方形完全铺满，gcd = ${a}。`)
    }
  },

  {
    ...catalogItem('sieve-primes'),
    idea: '逐个试除判断素数会重复做大量除法。埃氏筛反过来利用“合数必有素因子”：每当找到一个还没被划掉的 p，它就是素数，而它的所有倍数 kp 都是合数。更妙的是从 p² 开始划就够了——比 p² 小的倍数 k·p（k<p）里，因子 k 已经有比 p 小的素因子，早就被更小的素数顺手划掉了。划到 p²>n 时，剩下的数连一个不超过 √n 的素因子都没有，必然全是素数。',
    pattern: '未划掉的 p 是素数，从 p² 起按步长 p 划掉倍数。',
    invariant: '外循环进入 p 时，2..n 中所有小于 p 的素数的倍数（除自身外）都已被标记为合数；未被标记的数在其值 ≤ p²-1 范围内必为素数。',
    pitfalls: [
      '从 2*p 开始划虽然结果也对，但会重复标记；从 p*p 开始更高效，注意循环条件 p*p <= n 中的整数溢出（int 下 n 大时 p*p 可能爆掉，应写 p <= n/p 或 long long）。',
      '把 p 自身也划掉（从 p 或 0 开始）会把素数误删。',
      '外层 p 循环一结束就输出而不收尾检查剩余未标记项，会漏掉大于 √n 的素数。'
    ],
    problems: [
      { title: 'LeetCode 204. 计数质数', url: 'https://leetcode.cn/problems/count-primes/' },
      { title: 'LeetCode 2761. 和等于目标值的质数对', url: 'https://leetcode.cn/problems/prime-pairs-with-target-sum/' }
    ],
    inputHint: '一行一个整数 n（2≤n≤10^6；可视化建议 n≤35），求不超过 n 的所有素数。',
    code: {
      cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
@@read|    cin >> n;
@@init|    vector<bool> prime(n + 1, true);
    prime[0] = prime[1] = false;
@@scan|    for (long long p = 2; p * p <= n; ++p) {
@@check|        if (!prime[p]) continue;
        for (long long m = p * p; m <= n; m += p) {
@@mark|            prime[m] = false;
        }
    }
    vector<int> ans;
@@collect|    for (int x = 2; x <= n; ++x) if (prime[x]) ans.push_back(x);
@@out|    for (size_t i = 0; i < ans.size(); ++i) cout << ans[i] << (i + 1 == ans.size() ? '\\n' : ' ');
}
`,
      py: `
import sys

@@read|n = int(sys.stdin.read().split()[0])
@@init|prime = [True] * (n + 1)
prime[0] = prime[1] = False
p = 2
@@scan|while p * p <= n:
@@check|    if prime[p]:
        for m in range(p * p, n + 1, p):
@@mark|            prime[m] = False
    p += 1
@@collect|ans = [x for x in range(2, n + 1) if prime[x]]
@@out|print(' '.join(map(str, ans)))
`
    },
    presets: [
      {
        label: '上限 30',
        stdin: '30\n',
        expected: '2 3 5 7 11 13 17 19 23 29'
      },
      {
        label: '上限 35 含平方边界',
        stdin: '35\n',
        expected: '2 3 5 7 11 13 17 19 23 29 31'
      },
      {
        label: '小上限 12',
        stdin: '12\n',
        expected: '2 3 5 7 11'
      }
    ],
    run(stdin) {
      const t = new Tracer()
      const n = ints(stdin)[0]
      const prime: boolean[] = new Array(n + 1).fill(true)
      prime[0] = false
      prime[1] = false
      const confirmed = new Set<number>()
      let currentP = -1

      const view = (mode: 'cross' | 'normal' = 'normal'): View[] => {
        const items = []
        for (let v = 0; v <= n; v++) {
          let tone: Tone = 'normal'
          let tag: string | undefined
          if (v < 2) {
            tone = 'muted'
            tag = '×'
          } else if (confirmed.has(v)) {
            tone = 'good'
          } else if (!prime[v]) {
            tone = mode === 'cross' ? 'bad' : 'muted'
            tag = '×'
          } else if (v === currentP) {
            tone = 'active'
          }
          items.push(cell(v, tone, tag, v < 2 ? '非' : undefined))
        }
        return [
          arr(`埃氏筛表（0..${n}，格子下标即数值）`, items, {
            caption: `蓝=当前素数 p，绿=已确认素数，红/灰×=被划掉的倍数`
          }),
          strip('已确认素数序列', [...confirmed].sort((x, y) => x - y), { caption: '所有被确认的素数及尚未被划掉的数最终构成答案' })
        ]
      }

      t.push('read', `读入 n=${n}，准备筛出 2..${n} 的所有素数。`, [
        arr('数值轴 0..n', Array.from({ length: n + 1 }, (_, i) => cell(i)), { caption: '初始全部未标记' })
      ], { vars: { n }, phase: '读入' })
      t.push('init', '初始化所有数都是候选素数，先把 0 和 1 排除。', view(), { vars: { n }, phase: '初始化' })

      for (let p = 2; p * p <= n; p++) {
        currentP = p
        t.push('scan', `考察 p=${p}（循环条件 p²=${p * p} ≤ n=${n}）：查看它是否已被更小的素数划掉。`, view(), {
          vars: { p, p2: p * p, n },
          phase: '扫描候选'
        })
        if (!prime[p]) {
          t.push('check', `${p} 之前已被划掉，说明它是合数；它作为步长能划掉的倍数早已由更小的素因子处理过，跳过。`, view(), {
            vars: { p, skipped: 1 },
            phase: '跳过合数'
          })
          continue
        }
        confirmed.add(p)
        t.push('check', `${p} 没有被任何更小的素数划掉，确认 ${p} 是素数！接下来从 p²=${p * p} 开始划掉它的倍数。`, view(), {
          vars: { p, p2: p * p },
          phase: '确认素数'
        })
        for (let m = p * p; m <= n; m += p) {
          const wasPrime = prime[m]
          prime[m] = false
          t.push('mark', `划掉倍数 m=${m}（${m}=${p}×${m / p}）${wasPrime ? '' : '（此前已划掉，再次标记无副作用）'}。`, view('cross'), {
            vars: { p, m, factor: m / p },
            phase: '划倍数'
          })
        }
      }
      currentP = -1
      for (let x = 2; x <= n; x++) if (prime[x]) confirmed.add(x)
      const ans = [...confirmed].sort((x, y) => x - y)
      t.push('collect', `p²>n 后停止外循环，扫尾收集所有仍未被划掉的数：共 ${ans.length} 个素数。`, view(), {
        vars: { count: ans.length, n },
        phase: '收集'
      })
      const stdout = ans.join(' ')
      t.push('out', `素数列表：${stdout}。`, view(), { vars: { count: ans.length }, phase: '输出' })
      return t.done('out', stdout, view(), `埃氏筛完成，不超过 ${n} 的素数共 ${ans.length} 个。`)
    }
  },

  {
    ...catalogItem('mod-pow'),
    idea: '直接连乘 b 次底数，b 大到 10^18 时一辈子也算不完。但任何整数指数 b 都能写成二进制位的和：b = Σ (第 k 位 × 2^k)。把指数写成二进制后，a^(2^k) 恰好是上一轮底数自乘一次得到的平方项——底数每轮平方一次（ mod m ），而当前二进制位为 1 时就把这个平方项乘进累加器 acc。于是 b 有多少个二进制位就只做多少次乘法，复杂度从 O(b) 骤降到 O(log b)，且全程取模防止溢出。',
    pattern: '底数每轮自平方，指数看最低位：1 乘进 acc，0 跳过，再右移一位。',
    invariant: '在 while b>0 的每一轮开始时：acc × (a ^ b) ≡ 原 a ^ 原 b (mod m) 恒成立（其中 a 为当前平方后的底数 curBase，b 为剩余指数）；即原始答案被等价地拆成了“已乘进 acc 的部分”和“剩余 curBase^b 的部分”。',
    pitfalls: [
      '先平方底数再判断当前位并乘进 acc，会把指数位和平方项错开一位（对应错 2^k）；必须先乘旧 curBase 再平方。',
      'acc 初始化为 0 会导致结果永远是 0；乘法单位元是 1（若 m=1 则为 1%m=0）。',
      '两个 long long 直接相乘 (acc*cur)%m 在 m 接近 10^18 时仍会溢出；本模板限定 m≤10^9 保证乘积≤10^18 安全，更大模数需用 __int128 或快速乘。'
    ],
    problems: [
      { title: 'LeetCode 50. Pow(x, n)', url: 'https://leetcode.cn/problems/powx-n/' },
      { title: 'LeetCode 372. 超级次方', url: 'https://leetcode.cn/problems/super-pow/' },
      { title: 'LeetCode 1498. 满足条件的子序列数目', url: 'https://leetcode.cn/problems/number-of-subsequences-that-satisfy-the-given-sum-condition/' }
    ],
    inputHint: '一行三个整数 a b m（0≤a≤10^9，0≤b≤10^9，1≤m≤10^9），求 (a^b) mod m。',
    code: {
      cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    long long a, b, m;
@@read|    cin >> a >> b >> m;
@@init|    long long acc = 1 % m;
    a %= m;
@@loop|    while (b > 0) {
        if (b & 1) {
@@bit|            acc = (acc * a) % m;
        }
@@sq|        a = (a * a) % m;
@@sh|        b >>= 1;
    }
@@out|    cout << acc << "\\n";
}
`,
      py: `
import sys

@@read|a, b, m = map(int, sys.stdin.read().split())
@@init|acc = 1 % m
a %= m
@@loop|while b > 0:
    if b & 1:
@@bit|        acc = (acc * a) % m
@@sq|    a = (a * a) % m
@@sh|    b >>= 1
@@out|print(acc)
`
    },
    presets: [
      {
        label: '经典 2^13 mod 1000',
        stdin: '2 13 1000\n',
        expected: '192'
      },
      {
        label: '底数大于模数且 m=1 边界',
        stdin: '12345 37 1\n',
        expected: '0'
      },
      {
        label: '2 的幂指数 b=32',
        stdin: '7 32 97\n',
        expected: '35'
      }
    ],
    run(stdin) {
      const t = new Tracer()
      const [rawA, rawB, m] = ints(stdin)
      let cur = rawA % m
      let b = rawB
      let acc = 1 % m
      const origB = rawB
      const bitsMSB = origB === 0 ? ['0'] : origB.toString(2).split('')
      const history: { k: number; val: number; used: boolean }[] = []

      const view = (activeK: number, mode: 'idle' | 'bit' | 'sq' | 'sh'): View[] => {
        const kNow = Math.max(0, Math.round(Math.log2(Math.max(1, rawB === 0 ? 1 : origB)))) - activeK
        const bitItems = bitsMSB.map((bitStr, idx) => {
          const power = bitsMSB.length - 1 - idx
          const k = power
          let tone: Tone = 'normal'
          if (mode !== 'idle' && activeK >= 0 && k === kNow && activeK < bitsMSB.length) tone = bitStr === '1' ? 'good' : 'compare'
          else if (activeK >= 0 && k < kNow) tone = 'muted'
          return cell(bitStr, tone, bitStr === '1' ? '1' : undefined, `2^${k}`)
        })
        return [
          arr(`原指数 ${origB} 的二进制（MSB→LSB），从右往左逐位消费`, bitItems, {
            caption: `已处理完 ${Math.max(0, kNow)} 个低位；本轮消费 2^${Math.max(0, kNow)} 对应的位`
          }),
          strip('平方项 curBase = a^(2^k) mod m 的演化', history.map((h) => ({ label: `${h.val}`, sub: `k=${h.k}${h.used ? ' 已乘' : ''}`, s: h.used ? ('good' as Tone) : ('normal' as Tone) })), {
            caption: `当前 acc=${acc}，剩余 b=${b}，curBase=${cur}`
          })
        ]
      }

      t.push('read', `读入 a=${rawA}、b=${origB}、m=${m}；直接乘 ${origB} 次太慢，改用二进制分解指数。`, [
        arr('原指数二进制位', bitsMSB.map((bStr, i) => cell(bStr, 'normal', undefined, `2^${bitsMSB.length - 1 - i}`)), {
          caption: `${origB} = ${origB.toString(2)}(2)`
        })
      ], { vars: { a: rawA, b: origB, m }, phase: '读入' })
      t.push('init', `acc 初始化为乘法单位元 1%m=${acc}，底数先对 m 取模得 curBase=${cur}。`, view(-1, 'idle'), {
        vars: { acc, cur, b, m },
        phase: '初始化'
      })

      let k = 0
      while (b > 0) {
        const bit = b & 1
        t.push('loop', `第 k=${k} 轮：剩余指数 b=${b}，其二进制最低位（对应权重 2^${k}）为 ${bit}，当前底数平方项 curBase=${cur}。`, view(k, 'idle'), {
          vars: { k, b, bit, acc, cur },
          phase: '查看二进制位'
        })
        history.push({ k, val: cur, used: bit === 1 })
        if (bit === 1) {
          const oldAcc = acc
          acc = (acc * cur) % m
          t.push('bit', `当前位是 1！把 a^(2^${k}) mod m = ${cur} 乘进 acc：(${oldAcc} × ${cur}) mod ${m} = ${acc}。`, view(k, 'bit'), {
            vars: { k, bit, acc, cur, m },
            phase: '乘入答案'
          })
        } else {
          t.push('bit', `当前位是 0，这一位对答案贡献为 1（乘单位元），acc 保持 ${acc} 不变。`, view(k, 'bit'), {
            vars: { k, bit, acc, cur },
            phase: '跳过该位'
          })
        }
        const prevCur = cur
        cur = (cur * cur) % m
        t.push('sq', `底数平方并取模：curBase 从 ${prevCur} 平方后变为 (${prevCur}²) mod ${m} = ${cur}，供下一轮 2^${k + 1} 权重使用。`, view(k, 'sq'), {
          vars: { k, nextCur: cur, m },
          phase: '底数平方'
        })
        b >>= 1
        t.push('sh', `指数右移一位 b >>= 1 得 b=${b}（相当于去掉刚处理完的最低位）。`, view(k + 1, 'sh'), {
          vars: { k: k + 1, b, acc },
          phase: '指数右移'
        })
        k++
      }

      const stdout = String(acc)
      t.push('out', `剩余指数 b=0，所有二进制位处理完毕，acc=${acc} 即为所求。`, view(k, 'idle'), { vars: { ans: acc }, phase: '输出' })
      return t.done('out', stdout, view(k, 'idle'), `${rawA}^${origB} mod ${m} = ${stdout}，全程只用了 ${k} 轮平方与至多 ${k} 次乘法。`)
    }
  }
]
