import { Tracer, arr, cell, strip, graph, ints } from '../builder'
import { catalogItem } from '../catalog'
import type { Algorithm, Tone } from '../types'

const prefixSum: Algorithm = {
  ...catalogItem('prefix-sum'),
  idea: '先把每个位置左边所有数的累加和存进 pre 数组，让 pre[k] 表示前 k 个元素的和。查询区间 [l, r] 时，用 pre[r+1] 减去 pre[l] 就把左边界之前的部分一刀剪掉。预处理只花 O(n)，之后无论问多少次区间和都只要 O(1)。',
  pattern: '多算一步前缀，查询只做一次减法：pre[r+1] - pre[l]。',
  invariant: '任意时刻 pre[k] = nums[0] + ... + nums[k-1]（pre[0] = 0 对应空前缀），前 i+1 项构建完成后该等式对 k ≤ i+1 恒成立。',
  pitfalls: [
    '把 pre 长度开成 n 导致 pre[n] 越界：应开 n+1 并令 pre[0]=0，下标天然对齐。',
    '闭区间右端点 r 写成 pre[r] 相减，漏掉了 nums[r]，正确写法是 pre[r+1] - pre[l]。',
    '负数元素让“前缀和越大区间越大”的直觉失效，前缀和只适合求和，不能直接二分单调区间和。'
  ],
  problems: [
    { title: 'LeetCode 303. 区域和检索 - 数组不可变', url: 'https://leetcode.cn/problems/range-sum-query-immutable/' },
    { title: 'LeetCode 560. 和为 K 的子数组', url: 'https://leetcode.cn/problems/subarray-sum-equals-k/' },
    { title: 'LeetCode 525. 连续数组', url: 'https://leetcode.cn/problems/contiguous-array/' }
  ],
  inputHint: '第一行整数 n；第二行 n 个整数；第三行查询次数 q；随后 q 行每行两个整数 l r（0 ≤ l ≤ r < n，闭区间），每行输出一个区间和。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

vector<long long> buildPre(const vector<int>& a) {
    int n = (int)a.size();
@@init|    vector<long long> pre(n + 1, 0);
@@buildLoop|    for (int i = 0; i < n; ++i) {
@@buildStep|        pre[i + 1] = pre[i] + a[i];
    }
@@buildRet|    return pre;
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int n;
    if (!(cin >> n)) return 0;
    vector<int> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    vector<long long> pre = buildPre(a);
    int q;
    cin >> q;
@@queryLoop|    for (int k = 0; k < q; ++k) {
@@queryRead|        int l, r; cin >> l >> r;
@@queryCalc|        cout << pre[r + 1] - pre[l] << "\\n";
    }
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

def build_pre(a):
    n = len(a)
@@init|    pre = [0] * (n + 1)
@@buildLoop|    for i in range(n):
@@buildStep|        pre[i + 1] = pre[i] + a[i]
@@buildRet|    return pre

data = list(map(int, sys.stdin.read().split()))
n = data[0]
a = data[1:1 + n]
pre = build_pre(a)
q = data[n + 1]
queries = data[n + 2:]
@@queryLoop|for k in range(q):
@@queryRead|    l, r = queries[2 * k], queries[2 * k + 1]
@@queryCalc|    print(pre[r + 1] - pre[l])
`
  },
  presets: [
    { label: '典型区间与负数', stdin: '6\n1 3 -2 5 4 -1\n3\n1 4\n0 5\n2 2\n', expected: '10\n10\n-2' },
    { label: '单点与整段边界', stdin: '4\n7 0 -3 2\n3\n0 0\n3 3\n0 3\n', expected: '7\n2\n6' }
  ],
  run(stdin) {
    const t = new Tracer()
    const nums = ints(stdin)
    const n = nums[0]
    const a = nums.slice(1, 1 + n)
    const q = nums[1 + n]
    const queries: [number, number][] = []
    for (let k = 0; k < q; ++k) queries.push([nums[2 + n + 2 * k], nums[3 + n + 2 * k]])
    const pre = new Array(n + 1).fill(0)
    const outs: number[] = []

    const views = (mode: 'build' | 'query', cur = -1, l = -1, r = -1) => {
      const aTones: Record<number, Tone> = {}
      if (mode === 'build' && cur >= 0) aTones[cur] = 'active'
      if (mode === 'query') for (let i = l; i <= r; ++i) aTones[i] = 'window'
      const pTones: Record<number, Tone> = { 0: 'good' }
      if (mode === 'build' && cur >= 0) { pTones[cur] = 'path'; pTones[cur + 1] = 'good' }
      if (mode === 'query') { pTones[l] = 'bad'; pTones[r + 1] = 'good' }
      return [
        arr('原数组 nums', a.map((v, i) => cell(v, aTones[i] ?? 'normal')), {
          pointers: mode === 'build' && cur >= 0 ? [{ label: 'i', at: cur }] :
            mode === 'query' ? [{ label: 'l', at: l, tone: 'red' }, { label: 'r', at: r, tone: 'red' }] : [],
          ...(mode === 'query' ? { bracket: [l, r, `求 nums[${l}..${r}]`] } : {}),
          caption: mode === 'query' ? '高亮区间是被查询的闭区间' : '蓝色/活跃格为当前累加元素'
        }),
        arr('前缀和 pre（多一格存空集）', pre.map((v, i) => cell(v, pTones[i] ?? 'normal')), {
          pointers: mode === 'build' && cur >= 0 ? [{ label: 'i+1', at: cur + 1, tone: 'olive' }] :
            mode === 'query' ? [{ label: `l=${l}`, at: l, tone: 'red' }, { label: `r+1=${r + 1}`, at: r + 1, tone: 'olive' }] : [],
          caption: 'pre[k] = 前 k 个元素之和'
        }),
        strip('查询输出记录', outs.length ? outs.map((v) => ({ label: String(v), s: 'done' as Tone })) : [{ label: '尚未开始查询', s: 'muted' as Tone }], { caption: `已输出 ${outs.length} / ${q} 个结果` })
      ]
    }

    t.push('init', `初始化长度为 ${n + 1} 的前缀和数组，pre[0] = 0 代表一个元素都没取的空集和。`, views('build'), { vars: { n, pre0: 0 }, phase: '构建前缀和' })
    for (let i = 0; i < n; ++i) {
      pre[i + 1] = pre[i] + a[i]
      t.push(['buildLoop', 'buildStep'], `第 ${i} 项：pre[${i + 1}] = pre[${i}] + nums[${i}] = ${pre[i + 1] - a[i]} + (${a[i]}) = ${pre[i + 1]}。`, views('build', i), { vars: { i, cur: a[i], preNext: pre[i + 1] }, phase: '构建前缀和' })
    }
    for (const [l, r] of queries) {
      t.push(['queryLoop', 'queryRead'], `收到查询 [${l}, ${r}]：在 pre 上定位左切口 pre[${l}] 与右切口 pre[${r + 1}]。`, views('query', -1, l, r), { vars: { l, r }, phase: '区间查询' })
      const s = pre[r + 1] - pre[l]
      outs.push(s)
      t.push('queryCalc', `区间和 = pre[${r + 1}] - pre[${l}] = ${pre[r + 1]} - (${pre[l]}) = ${s}（减去的是下标 0..${l - 1} 的前缀）。`, views('query', -1, l, r), { vars: { l, r, sum: s }, phase: '区间查询' })
    }
    return t.done('queryCalc', outs.join('\n'), views('query', -1, queries[queries.length - 1][0], queries[queries.length - 1][1]), `全部 ${q} 次查询完成，依次得到 ${outs.join('、')}。`)
  }
}

const differenceArray: Algorithm = {
  ...catalogItem('difference-array'),
  idea: '不给每个位置逐个加数，只在区间的左端 diff[l] 记一笔 +v、右端点之后 diff[r+1] 记一笔 -v。这样修改一次只要动两个格子；最后从左到右把 diff 做一次前缀累加，某个位置累计收到多少正账和负账，就是它的最终增量。',
  pattern: '区间修改记两端：左加右减；最后做一遍前缀和还原。',
  invariant: '处理完前 k 次操作后，对任意区间 [L, R] 内的每个下标 i，diff[0..i] 的部分和增量都等于前 k 次操作中覆盖 i 的 v 之和（在未还原前 diff 前缀和即为当前真实值）。',
  pitfalls: [
    'r+1 等于 n 时忘记给 diff 多开一格（长度 n+1），导致右端抵消量越界。',
    '把右端点当成开区间少加一位：diff[r+1] -= v 才能覆盖到闭区间的 r。',
    '还原时只累加到 n-1 却误以为不需要 diff[n]：diff[n] 只在最后一次还原边界被略过是安全的，因为区间不会超出 n-1。'
  ],
  problems: [
    { title: 'LeetCode 1109. 航班预订统计', url: 'https://leetcode.cn/problems/corporate-flight-bookings/' },
    { title: 'LeetCode 1094. 拼车', url: 'https://leetcode.cn/problems/car-pooling/' }
  ],
  inputHint: '第一行两个整数 n q（数组长度、区间修改次数）；随后 q 行每行 l r v（0 ≤ l ≤ r < n，给区间 [l, r] 每个元素加 v），输出最终数组（空格分隔一行）。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

vector<int> applyDiff(int n, const vector<array<int, 3>>& ops) {
@@init|    vector<int> diff(n + 1, 0), ans(n, 0);
@@opLoop|    for (auto [l, r, v] : ops) {
@@diffL|        diff[l] += v;
@@diffR|        diff[r + 1] -= v;
    }
    int cur = 0;
@@buildLoop|    for (int i = 0; i < n; ++i) {
@@prefix|        cur += diff[i]; ans[i] = cur;
    }
@@ret|    return ans;
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<array<int, 3>> ops(q);
    for (auto& op : ops) cin >> op[0] >> op[1] >> op[2];
    vector<int> ans = applyDiff(n, ops);
    for (int i = 0; i < n; ++i) cout << (i ? " " : "") << ans[i];
    cout << "\\n";
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

def apply_diff(n, ops):
@@init|    diff = [0] * (n + 1)
@@opLoop|    for l, r, v in ops:
@@diffL|        diff[l] += v
@@diffR|        diff[r + 1] -= v
    ans, cur = [], 0
@@buildLoop|    for i in range(n):
@@prefix|        cur += diff[i]; ans.append(cur)
@@ret|    return ans

data = list(map(int, sys.stdin.read().split()))
n, q = data[0], data[1]
ops = [tuple(data[2 + 3 * i:5 + 3 * i]) for i in range(q)]
print(' '.join(map(str, apply_diff(n, ops))))
`
  },
  presets: [
    { label: '重叠区间加减', stdin: '5 3\n1 3 2\n0 1 3\n2 4 -1\n', expected: '3 5 1 1 -1' },
    { label: '端点覆盖与单点修改', stdin: '4 2\n0 0 5\n0 3 -2\n', expected: '3 -2 -2 -2' },
    { label: '跨右边界抵消', stdin: '6 3\n2 5 3\n1 3 -2\n0 0 4\n', expected: '4 -2 1 1 3 3' }
  ],
  run(stdin) {
    const t = new Tracer()
    const nums = ints(stdin)
    const n = nums[0], q = nums[1]
    const ops: [number, number, number][] = []
    for (let i = 0; i < q; ++i) ops.push([nums[2 + 3 * i], nums[3 + 3 * i], nums[4 + 3 * i]])
    const diff = new Array(n + 1).fill(0)
    const ans: (number | string)[] = new Array(n).fill('·')

    const diffView = (l = -1, r1 = -1, idx = -1) => [
      arr('差分数组 diff（下标 0..n）', diff.map((v, i) => cell(v, i === l ? 'active' : i === r1 ? 'compare' : i === idx ? 'good' : 'normal')), {
        pointers: l >= 0 ? [{ label: 'l', at: l, tone: 'red' }, { label: 'r+1', at: r1, tone: 'olive' }] : idx >= 0 ? [{ label: 'i', at: idx }] : [],
        caption: 'l 处记正账，r+1 处记负账'
      }),
      arr('还原结果 ans', ans.map((v, i) => cell(v, typeof v === 'number' ? (i === idx ? 'active' : 'good') : 'muted')), {
        ...(idx >= 0 ? { pointers: [{ label: 'i', at: idx }] } : {}),
        caption: `当前运行前缀和 cur 累加 diff[i] 即得 ans[i]`
      })
    ]

    t.push('init', `初始化长度 ${n + 1} 的差分数组 diff 全为 0（多出的第 ${n} 格专门承接最右区间的抵消）。`, diffView(), { vars: { n, q }, phase: '区间打标记' })
    ops.forEach(([l, r, v], k) => {
      t.push('opLoop', `处理第 ${k + 1} 次操作：给闭区间 [${l}, ${r}] 整体加 ${v}，只需改 diff[${l}] 和 diff[${r + 1}] 两个位置。`, diffView(l, r + 1), { vars: { op: k + 1, l, r, v }, phase: '区间打标记' })
      diff[l] += v
      diff[r + 1] -= v
      t.push(['diffL', 'diffR'], `diff[${l}] 变为 ${diff[l]}（+${v}），diff[${r + 1}] 变为 ${diff[r + 1]}（-${v}）；进入区间抬升，走出区间回落。`, diffView(l, r + 1), { vars: { op: k + 1, diffL: diff[l], diffR1: diff[r + 1] }, phase: '区间打标记' })
    })

    let cur = 0
    for (let i = 0; i < n; ++i) {
      cur += diff[i]
      ans[i] = cur
      t.push(['buildLoop', 'prefix'], `还原下标 ${i}：cur = 前一 cur + diff[${i}](${diff[i]}) = ${cur}，写入 ans[${i}] = ${cur}。`, diffView(-1, -1, i), { vars: { i, diffI: diff[i], cur }, phase: '前缀和还原' })
    }
    const out = ans.join(' ')
    return t.done('ret', out, [
      arr('最终数组', (ans as number[]).map((v) => cell(v, 'good')), { caption: `与逐个暴力加区间完全一致：${out}` }),
      arr('差分数组 diff', diff.map((v, i) => cell(v, i === n ? 'muted' : 'normal')), { caption: `最后一格 diff[${n}] = ${diff[n]} 不影响前 ${n} 项` })
    ], `所有区间修改一次性还原完成，最终数组为 ${out}。`)
  }
}

const threeSum: Algorithm = {
  ...catalogItem('three-sum'),
  idea: '三层循环找和为 0 的三元组是 O(n³)，排序后固定最左边的数 a[i]，右边剩下的两数之和就用左右指针 l、r 在有序区间里 O(n) 扫完。总和偏小就让 l 右移变大，偏大就让 r 左移变小；每次移动都跳过与刚处理值相等的格子，把重复三元组挡在门外。',
  pattern: '排序降维：外层定一个、内层夹两个；三处去重各管一段。',
  invariant: '每轮外层 i 固定后，内层循环始终保持：区间 [i+1, l-1] 与 [r+1, n-1] 中已不可能与 a[i] 配出尚未记录的新和 0 组合，答案只可能藏在 l..r（含边界）中且不与已有结果重复。',
  pitfalls: [
    '排序前就去重或只对 a[i] 去重，内层 l、r 碰上重复值照样产出重复三元组。',
    '找到一组解后只执行一次 l++、r-- 而不连续跳过相等元素，如 [-1,-1,0,1] 会重复记录。',
    'i 循环到 n-2 而不是 n-1，导致 l、r 区间不足两个元素还硬跑。'
  ],
  problems: [
    { title: 'LeetCode 15. 三数之和', url: 'https://leetcode.cn/problems/3sum/' },
    { title: 'LeetCode 16. 最接近的三数之和', url: 'https://leetcode.cn/problems/3sum-closest/' },
    { title: 'LeetCode 18. 四数之和', url: 'https://leetcode.cn/problems/4sum/' }
  ],
  inputHint: '第一行整数 n；第二行 n 个整数（空格分隔）。输出按字典序排列的所有不重复三元组，每行 a b c（升序），若无解输出 none。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

vector<array<int, 3>> threeSum(vector<int> a) {
    vector<array<int, 3>> res;
    int n = (int)a.size();
@@sort|    sort(a.begin(), a.end());
@@outer|    for (int i = 0; i < n - 2; ++i) {
@@skipI|        if (i > 0 && a[i] == a[i - 1]) continue;
@@twoInit|        int l = i + 1, r = n - 1;
@@twoLoop|        while (l < r) {
@@sum|            int s = a[i] + a[l] + a[r];
@@cmp|            if (s < 0) ++l;
@@right|            else if (s > 0) --r;
@@found|            else {
@@save|                res.push_back({a[i], a[l], a[r]});
@@skipL|                while (l < r && a[l] == a[l + 1]) ++l;
@@skipR|                while (l < r && a[r] == a[r - 1]) --r;
@@shrink|                ++l; --r;
                }
            }
        }
@@ret|    return res;
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int n;
    if (!(cin >> n)) return 0;
    vector<int> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    auto res = threeSum(a);
    if (res.empty()) cout << "none\\n";
    for (auto t : res) cout << t[0] << " " << t[1] << " " << t[2] << "\\n";
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

def three_sum(a):
    res, n = [], len(a)
@@sort|    a.sort()
@@outer|    for i in range(n - 2):
@@skipI|        if i > 0 and a[i] == a[i - 1]: continue
@@twoInit|        l, r = i + 1, n - 1
@@twoLoop|        while l < r:
@@sum|            s = a[i] + a[l] + a[r]
@@cmp|            if s < 0: l += 1
@@right|            elif s > 0: r -= 1
@@found|            else:
@@save|                res.append((a[i], a[l], a[r]))
@@skipL|                while l < r and a[l] == a[l + 1]: l += 1
@@skipR|                while l < r and a[r] == a[r - 1]: r -= 1
@@shrink|                l += 1; r -= 1
@@ret|    return res

data = list(map(int, sys.stdin.read().split()))
n = data[0]
res = three_sum(data[1:1 + n])
if not res:
    print('none')
else:
    for t in res:
        print(f'{t[0]} {t[1]} {t[2]}')
`
  },
  presets: [
    { label: '经典含负数与重复', stdin: '6\n-1 0 1 2 -1 -4\n', expected: '-1 -1 2\n-1 0 1' },
    { label: '大量重复值去重', stdin: '6\n0 0 0 0 0 0\n', expected: '0 0 0' },
    { label: '多组解混合负数', stdin: '6\n-2 0 1 -1 4 -3\n', expected: '-3 -1 4\n-1 0 1' },
    { label: '全正数无解边界', stdin: '5\n1 2 3 4 5\n', expected: 'none' }
  ],
  run(stdin) {
    const t = new Tracer()
    const raw = ints(stdin)
    const n = raw[0]
    const a = raw.slice(1, 1 + n)
    const orig = a.join(', ')
    a.sort((x, y) => x - y)
    const res: number[][] = []

    const view = (i: number, l: number, r: number, tones: Record<number, Tone> = {}, note = '') => [
      arr('排序后的数组 a', a.map((v, idx) => cell(v, tones[idx] ?? 'normal')), {
        pointers: [
          ...(i >= 0 ? [{ label: 'i', at: i, tone: 'red' as const }] : []),
          ...(l >= 0 && l < n ? [{ label: 'l', at: l, tone: 'olive' as const }] : []),
          ...(r >= 0 && r < n ? [{ label: 'r', at: r, tone: 'ink' as const }] : [])
        ],
        ...(i >= 0 && l <= r ? { bracket: [l, r, '双指针搜索区'] as [number, number, string] } : {}),
        caption: note || `排序前：${orig}`
      }),
      strip('已收集的不重复三元组', res.length ? res.map((x) => ({ label: x.join(' '), s: 'good' as Tone })) : [{ label: '暂无', s: 'muted' as Tone }], { caption: `当前共 ${res.length} 组` })
    ]

    t.push('sort', `排序让相同值挨在一起方便去重，也让“和偏小左指针右移、和偏大右指针左移”的方向判断成立。`, view(-1, -1, -1, a.map(() => 'muted' as Tone)), { vars: { n }, phase: '排序' })

    for (let i = 0; i < n - 2; ++i) {
      if (i > 0 && a[i] === a[i - 1]) {
        t.push('skipI', `i=${i} 的 a[${i}]=${a[i]} 与上一个固定值 a[${i - 1}]=${a[i - 1]} 相同，跳过整轮以免重复。`, view(i, i, i, { [i]: 'muted', [i - 1]: 'muted' }), { vars: { i, ai: a[i] }, phase: '外层去重' })
        continue
      }
      let l = i + 1, r = n - 1
      t.push(['outer', 'twoInit'], `固定 i=${i}（值 ${a[i]}），目标变成在 [${l}, ${r}] 中找两数之和等于 ${-a[i]}。`, view(i, l, r, { [i]: 'active' }), { vars: { i, l, r, target2: -a[i] }, phase: '双指针夹逼' })
      while (l < r) {
        const s = a[i] + a[l] + a[r]
        t.push('sum', `比较三元组 (${a[i]}, ${a[l]}, ${a[r]})：下标 i=${i}, l=${l}, r=${r}，总和 s = ${s}。`, view(i, l, r, { [i]: 'active', [l]: 'compare', [r]: 'compare' }), { vars: { i, l, r, s }, phase: '比较三数和' })
        if (s < 0) {
          t.push('cmp', `总和 ${s} < 0 太小，左侧较小的 ${a[l]} 拖后腿，l 从 ${l} 右移到 ${l + 1} 换更大的数。`, view(i, l + 1, r, { [i]: 'active', [l]: 'muted' }), { vars: { s, oldL: l, newL: l + 1 }, phase: '左指针右移' })
          ++l
        } else if (s > 0) {
          t.push('right', `总和 ${s} > 0 太大，右侧较大的 ${a[r]} 贡献过剩，r 从 ${r} 左移到 ${r - 1} 换更小的数。`, view(i, l, r - 1, { [i]: 'active', [r]: 'muted' }), { vars: { s, oldR: r, newR: r - 1 }, phase: '右指针左移' })
          --r
        } else {
          res.push([a[i], a[l], a[r]])
          t.push(['found', 'save'], `找到和为 0 的三元组 (${a[i]}, ${a[l]}, ${a[r]})，记录答案。`, view(i, l, r, { [i]: 'good', [l]: 'good', [r]: 'good' }), { vars: { i, l, r, found: res.length }, phase: '命中记录' })
          const oldL = l, oldR = r
          while (l < r && a[l] === a[l + 1]) ++l
          while (l < r && a[r] === a[r - 1]) --r
          const skippedL = l - oldL, skippedR = oldR - r
          ++l; --r
          t.push(['skipL', 'skipR', 'shrink'], `内层去重跳过 ${skippedL} 个左重复值、${skippedR} 个右重复值，再各收紧一步到 l=${l}, r=${r}${l >= r ? '，两指针相遇/交错，本轮结束' : ''}。`, view(i, Math.min(l, n - 1), Math.max(r, 0), { [i]: 'done' }), { vars: { l, r, skippedL, skippedR }, phase: '内层去重收缩' })
        }
      }
    }
    const out = res.length ? res.map((x) => x.join(' ')).join('\n') : 'none'
    return t.done('ret', out, view(-1, -1, -1, a.map(() => 'done' as Tone)), res.length ? `全部搜索完成，共 ${res.length} 组三元组。` : '所有可能组合均不满足和为 0，输出 none。')
  }
}

const containerWater: Algorithm = {
  ...catalogItem('container-water'),
  idea: '两根挡板围出的水量只取决于最矮那根和它们之间的距离：宽乘矮高。把左右指针从两端往中间夹，每次只能放弃一边；因为若固定较矮的一边不动、去动较矮的另一侧只会更窄更矮，所以正确策略永远是移动当前较短的那根，去博更宽或更高的可能。',
  pattern: '两端往中间夹，谁矮谁先走；宽乘矮高记最大。',
  invariant: '循环任意时刻，下标 [0, l-1] 与 [r+1, n-1] 中任一对挡板围成的面积都已经确定不可能超过当前 best（已被排除），全局最大面积要么已被记录，要么由尚未排除的 l 与 r 参与围成。',
  pitfalls: [
    '移动较高的一边：宽度缩小且高度上限被另一边锁死，会错过真正的高水位最优解。',
    '面积公式忘了乘宽度 (r - l)，或者写成 r - l + 1。',
    '看到左右相等就两边一起动或以为不能动：相等时无论动哪边都不会变劣（代码统一走 else 移动 r 即可）。'
  ],
  problems: [
    { title: 'LeetCode 11. 盛最多水的容器', url: 'https://leetcode.cn/problems/container-with-most-water/' },
    { title: 'LeetCode 42. 接雨水', url: 'https://leetcode.cn/problems/trapping-rain-water/' }
  ],
  inputHint: '第一行整数 n；第二行 n 个非负整数（各挡板高度，空格分隔）。输出能盛水的最大面积整数。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

int maxArea(const vector<int>& h) {
@@init|    int l = 0, r = (int)h.size() - 1, best = 0;
@@loop|    while (l < r) {
@@calc|        int area = (r - l) * min(h[l], h[r]);
@@best|        best = max(best, area);
@@moveIf|        if (h[l] < h[r]) {
@@moveL|            ++l;
        } else {
@@moveR|            --r;
        }
    }
@@ret|    return best;
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int n;
    if (!(cin >> n)) return 0;
    vector<int> h(n);
    for (int i = 0; i < n; ++i) cin >> h[i];
    cout << maxArea(h) << "\\n";
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

def max_area(h):
@@init|    l, r, best = 0, len(h) - 1, 0
@@loop|    while l < r:
@@calc|        area = (r - l) * min(h[l], h[r])
@@best|        best = max(best, area)
@@moveIf|        if h[l] < h[r]:
@@moveL|            l += 1
        else:
@@moveR|            r -= 1
@@ret|    return best

data = list(map(int, sys.stdin.read().split()))
print(max_area(data[1:1 + data[0]]))
`
  },
  presets: [
    { label: '经典柱状图', stdin: '9\n1 8 6 2 5 4 8 3 7\n', expected: '49' },
    { label: '递增阶梯', stdin: '5\n1 2 3 4 5\n', expected: '6' },
    { label: '等高挡板', stdin: '4\n2 2 2 2\n', expected: '6' }
  ],
  run(stdin) {
    const t = new Tracer()
    const nums = ints(stdin)
    const n = nums[0]
    const h = nums.slice(1, 1 + n)
    let l = 0, r = n - 1, best = 0
    let lastArea = 0, lastW = 0, lastH = 0

    const views = (curL: number, curR: number, doneSet: Set<number>) => [
      arr('挡板高度 h', h.map((v, i) => {
        const tone: Tone = i === curL || i === curR ? (i === curL ? 'active' : 'compare') : doneSet.has(i) ? 'muted' : 'normal'
        return cell(v, tone)
      }), {
        mode: 'bar',
        pointers: [{ label: 'l', at: curL, tone: 'red' }, { label: 'r', at: curR, tone: 'olive' }],
        caption: `当前开口宽 ${Math.max(0, curR - curL)}，红色与橄榄色为两端候选挡板`
      }),
      strip('面积账本', [
        { label: `上次面积 ${lastArea}`, sub: lastArea ? `${lastW}（宽）× ${lastH}（矮高）` : '尚未计算', s: 'active' },
        { label: '历史最大 best', sub: String(best), s: 'good' }
      ], { caption: '灰色柱子已被排除，不可能参与更优解' })
    ]

    const doneSet = new Set<number>()
    t.push('init', `左右指针初始放在最外两端 l=0、r=${n - 1}，此时宽度最大，best 从 0 开始。`, views(l, r, doneSet), { vars: { l, r, best }, phase: '初始化' })
    while (l < r) {
      const w = r - l, hh = Math.min(h[l], h[r])
      const area = w * hh
      lastArea = area; lastW = w; lastH = hh
      const shorterLeft = h[l] < h[r]
      t.push(['loop', 'calc', 'best'], `围成面积 = 宽(${r}-${l}=${w}) × min(${h[l]}, ${h[r]}) = ${area}${area > best ? `，刷新历史最大 best: ${best} → ${area}` : `，未超过 best=${best}`}。`, views(l, r, doneSet), { vars: { l, r, w, area, best: Math.max(best, area) }, phase: '计算面积' })
      best = Math.max(best, area)
      if (shorterLeft) {
        doneSet.add(l)
        t.push('moveL', `左挡板 ${h[l]} < 右挡板 ${h[r]}：固定 l 不动而内移 r 只会更窄且高不过 ${h[l]}，故排除 l=${l}，l 右移到 ${l + 1}。`, views(l + 1, r, doneSet), { vars: { from: l, to: l + 1, best }, phase: '移动短边' })
        ++l
      } else {
        doneSet.add(r)
        t.push('moveR', `右挡板 ${h[r]} ≤ 左挡板 ${h[l]}：瓶颈在右侧 ${h[r]}，保留它只会限制高度，故排除 r=${r}，r 左移到 ${r - 1}。`, views(l, r - 1, doneSet), { vars: { from: r, to: r - 1, best }, phase: '移动短边' })
        --r
      }
    }
    return t.done('ret', String(best), views(l, l, doneSet), `l=${l} 与 r=${l} 相遇，窗口宽度归零，算法结束，最大面积为 ${best}。`)
  }
}

const slidingWindow: Algorithm = {
  ...catalogItem('sliding-window'),
  idea: '右指针 r 像拉拉链一样不断把新元素吞进窗口，一旦窗口元素和达到 target，左指针 l 就从左边一路吐掉冗余元素，把窗口收缩到“刚好还合法”为止。因为数组元素全是正数，左移 l 只会让和变小，所以每个 r 对应的最短合法窗口不会被漏掉，每个元素进出窗口各一次。',
  pattern: '右扩进账、左缩结账；窗口和一旦达标就收到最短。',
  invariant: '内层 while 退出时，窗口 [l, r] 内的元素和 sum 恒满足 sum < target（即当前窗口一定不合法，除非空窗），且对固定的 r，当前 l 左侧所有以 r 结尾且满足 sum ≥ target 的合法窗口长度都已被检验并纳入 best。',
  pitfalls: [
    '内层收缩写成 if 而不是 while：一次左移后可能仍满足 sum ≥ target，错过更短的窗口。',
    '把不可达时的答案误设成 n+1 后直接输出 n+1：题目约定无解输出 0，返回前要做转换。',
    '把正数前提丢掉去套非正数数组：出现 0 或负数时，左移 l 不一定让和变小，单调性被破坏。'
  ],
  problems: [
    { title: 'LeetCode 209. 长度最小的子数组', url: 'https://leetcode.cn/problems/minimum-size-subarray-sum/' },
    { title: 'LeetCode 3. 无重复字符的最长子串', url: 'https://leetcode.cn/problems/longest-substring-without-repeating-characters/' },
    { title: 'LeetCode 438. 找到字符串中所有字母异位词', url: 'https://leetcode.cn/problems/find-all-anagrams-in-a-string/' }
  ],
  inputHint: '第一行两个正整数 target 和 n（空格分隔）；第二行 n 个正整数（空格分隔）。输出和 ≥ target 的最短连续子数组长度，无解输出 0。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

int minSubArrayLen(int target, const vector<int>& a) {
    int n = (int)a.size();
@@init|    int l = 0, sum = 0, best = n + 1;
@@loop|    for (int r = 0; r < n; ++r) {
@@expand|        sum += a[r];
@@shrinkLoop|        while (sum >= target) {
@@best|            best = min(best, r - l + 1);
@@shrink|            sum -= a[l]; ++l;
        }
    }
@@ret|    return best == n + 1 ? 0 : best;
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int target, n;
    if (!(cin >> target >> n)) return 0;
    vector<int> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    cout << minSubArrayLen(target, a) << "\\n";
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

def min_sub_array_len(target, a):
    n = len(a)
@@init|    l, sum_, best = 0, 0, n + 1
@@loop|    for r in range(n):
@@expand|        sum_ += a[r]
@@shrinkLoop|        while sum_ >= target:
@@best|            best = min(best, r - l + 1)
@@shrink|            sum_ -= a[l]; l += 1
@@ret|    return 0 if best == n + 1 else best

data = list(map(int, sys.stdin.read().split()))
print(min_sub_array_len(data[0], data[2:2 + data[1]]))
`
  },
  presets: [
    { label: '经典最小长度 2', stdin: '7 6\n2 3 1 2 4 3\n', expected: '2' },
    { label: '恰好整段达标', stdin: '15 5\n1 2 3 4 5\n', expected: '5' },
    { label: '总和不足无解', stdin: '20 4\n1 2 3 4\n', expected: '0' }
  ],
  run(stdin) {
    const t = new Tracer()
    const nums = ints(stdin)
    const target = nums[0], n = nums[1]
    const a = nums.slice(2, 2 + n)
    let l = 0, sum = 0, best = n + 1

    const views = (r: number, bracketOn: boolean) => [
      arr('正整数数组 a', a.map((v, i) => {
        const inWin = bracketOn && i >= l && i <= r
        const tone: Tone = i === r && bracketOn ? 'active' : i === l && bracketOn ? 'compare' : inWin ? 'window' : i < l ? 'muted' : 'normal'
        return cell(v, tone)
      }), {
        pointers: [
          { label: 'l', at: Math.min(l, n - 1), tone: 'red' },
          ...(bracketOn ? [{ label: 'r', at: r, tone: 'olive' as const }] : [])
        ],
        ...(bracketOn && l <= r ? { bracket: [l, r, `窗口和=${sum}`] as [number, number, string] } : {}),
        caption: bracketOn ? `当前窗口 [${l}, ${r}] 内元素和 sum = ${sum}，目标 ≥ ${target}` : `左端 l=${l} 右侧全部留待后续扩张`
      }),
      strip('窗口内元素（左出右进）', r >= l && bracketOn ? a.slice(l, r + 1).map((v, i) => ({ label: String(v), sub: `下标${l + i}`, s: 'window' as Tone })) : [{ label: '窗口为空', s: 'muted' as Tone }], {
        caption: `sum = ${sum} / target = ${target}；当前最短长度 best = ${best === n + 1 ? '∞(尚未找到)' : best}`
      })
    ]

    t.push('init', `初始化空窗口：l=0、sum=0，最短长度 best 先设为哨兵 ${n + 1}（大于任何真实长度）。`, views(0, false), { vars: { l, sum, target, best }, phase: '初始化' })
    for (let r = 0; r < n; ++r) {
      sum += a[r]
      t.push(['loop', 'expand'], `右指针扩展到 r=${r}，把 a[${r}]=${a[r]} 收入窗口，sum 变为 ${sum}（${sum >= target ? '已达标，准备收缩左端' : '尚未达标，继续向右扩'}）。`, views(r, true), { vars: { r, l, sum, target }, phase: '右扩窗口' })
      while (sum >= target) {
        const len = r - l + 1
        const improved = len < best
        best = Math.min(best, len)
        t.push('best', `窗口 [${l}, ${r}] 的和 ${sum} ≥ ${target}，当前长度 ${len}${improved ? ` 优于此前记录，刷新 best=${best}` : ` 不优于 best=${best}`}。`, views(r, true), { vars: { l, r, len, best }, phase: '记录最优' })
        const outVal = a[l], oldL = l
        sum -= a[l]; ++l
        t.push('shrink', `踢出左端 a[${oldL}]=${outVal}，l 移到 ${l}，sum 降为 ${sum}${sum < target ? `（已 < ${target}，停止收缩，继续扩张 r）` : `（仍 ≥ ${target}，继续收缩！）`}。`, views(r, l <= r), { vars: { oldL, newL: l, outVal, sum }, phase: '左缩窗口' })
      }
      t.push('shrinkLoop', `内层收缩条件 sum ≥ target 检查不成立（当前 sum=${sum} < target=${target}），保持窗口 [${l}, ${r}]，进入下一轮 r=${r + 1}。`, views(r, l <= r), { vars: { l, r, sum, target }, phase: '窗口合法' })
    }
    const out = best === n + 1 ? 0 : best
    return t.done('ret', String(out), views(n - 1, false), `右指针走完全程，${best === n + 1 ? '始终未找到满足条件的子数组，输出 0' : `最短合法子数组长度为 ${best}`}。`)
  }
}

const binarySearch: Algorithm = {
  ...catalogItem('binary-search'),
  idea: '有序数组里每比较一次 mid，就能砍掉整整一半：a[mid] < target 说明 mid 及其左边全部太小，去右半段找；否则 mid 可能是答案或左边界，把右边界收到 mid-1。循环结束后 l 恰好停在“第一个 ≥ target 的位置”，再核对 a[l] 是否真等于 target 就能区分命中与未命中，顺带返回第一个重复元素。',
  pattern: '闭区间 [l, r] 内折半；l 左缩右放找左界，退出查 l。',
  invariant: '循环全程维持不变量：a[0..l-1] 全部 < target，a[r+1..n-1] 全部 ≥ target，target 若存在则下标必在闭区间 [l, r] 内；当 l > r 循环退出时，l 即为第一个满足 a[l] ≥ target 的下标（或 n）。',
  pitfalls: [
    '混用两套模板：若循环条件是 while (l <= r)，收缩必须写 r = mid - 1 和 l = mid + 1，否则 mid 在死区间里打转。',
    'mid 写成 l + r / 2（先除后加）或 (l + r) / 2 在大数下溢出，应写 l + (r - l) / 2。',
    '找到 a[mid] == target 就立刻返回，无法保证是重复元素中的第一个下标。'
  ],
  problems: [
    { title: 'LeetCode 704. 二分查找', url: 'https://leetcode.cn/problems/binary-search/' },
    { title: 'LeetCode 34. 在排序数组中查找元素的第一个和最后一个位置', url: 'https://leetcode.cn/problems/find-first-and-last-position-of-element-in-sorted-array/' },
    { title: 'LeetCode 33. 搜索旋转排序数组', url: 'https://leetcode.cn/problems/search-in-rotated-sorted-array/' }
  ],
  inputHint: '第一行两个整数 n 和 target（空格分隔）；第二行 n 个升序排列的整数（空格分隔）。输出 target 第一次出现的下标（0 起始），不存在则输出 -1。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

int searchFirst(const vector<int>& a, int target) {
    int n = (int)a.size();
@@init|    int l = 0, r = n - 1;
@@loop|    while (l <= r) {
@@mid|        int mid = l + (r - l) / 2;
@@cmp|        if (a[mid] < target) {
@@goRight|            l = mid + 1;
        } else {
@@goLeft|            r = mid - 1;
        }
    }
@@check|    if (l < n && a[l] == target) return l;
@@miss|    return -1;
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int n, target;
    if (!(cin >> n >> target)) return 0;
    vector<int> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    cout << searchFirst(a, target) << "\\n";
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

def search_first(a, target):
    n = len(a)
@@init|    l, r = 0, n - 1
@@loop|    while l <= r:
@@mid|        mid = l + (r - l) // 2
@@cmp|        if a[mid] < target:
@@goRight|            l = mid + 1
        else:
@@goLeft|            r = mid - 1
@@check|    if l < n and a[l] == target:
        return l
@@miss|    return -1

data = list(map(int, sys.stdin.read().split()))
n, target = data[0], data[1]
print(search_first(data[2:2 + n], target))
`
  },
  presets: [
    { label: '重复元素定位首个', stdin: '8 6\n1 3 3 6 6 6 8 9\n', expected: '3' },
    { label: '目标在最右端边界', stdin: '6 15\n1 2 4 7 10 15\n', expected: '5' },
    { label: '目标不存在交错退出', stdin: '6 5\n1 2 4 7 10 15\n', expected: '-1' }
  ],
  run(stdin) {
    const t = new Tracer()
    const nums = ints(stdin)
    const n = nums[0], target = nums[1]
    const a = nums.slice(2, 2 + n)
    let l = 0, r = n - 1

    const views = (mid: number, hl?: Tone) => {
      const tones: Record<number, Tone> = {}
      for (let i = 0; i < n; ++i) tones[i] = i < l ? 'muted' : i > r ? 'done' : 'window'
      if (mid >= 0) tones[mid] = hl ?? 'active'
      const pointers: { label: string; at: number; tone?: 'red' | 'ink' | 'olive' | 'ochre' }[] = [
        { label: `l=${l}`, at: Math.max(0, Math.min(l, n - 1)), tone: 'red' },
        { label: `r=${r}`, at: Math.max(0, r), tone: 'olive' }
      ]
      if (mid >= 0) pointers.push({ label: 'mid', at: mid, tone: 'ink' })
      return [
        arr('有序数组 a（暗色为已排除区）', a.map((v, i) => cell(v, tones[i] ?? 'normal')), {
          pointers,
          ...(l <= r ? { bracket: [l, r, `[l, r] 未排查`] as [number, number, string] } : {}),
          caption: l <= r ? `闭区间 [${l}, ${r}] 内共有 ${r - l + 1} 个候选位置` : `循环终止：l(${l}) > r(${r})，未排查区间已空`
        }),
        strip('边界不变量', [
          { label: 'a[0..l-1] 全 < target', sub: l > 0 ? `下标 0..${l - 1}` : '空', s: 'muted' },
          { label: 'a[r+1..] 全 ≥ target', sub: r + 1 < n ? `下标 ${r + 1}..${n - 1}` : '空', s: 'good' }
        ], { caption: `target = ${target}，最终要核对的下标是退出时的 l = ${l}` })
      ]
    }

    t.push('init', `闭区间写法初始化 l=0、r=${r}，把整段 [0, ${r}] 当作未排查区间，此时两侧排除区均为空。`, views(-1), { vars: { l, r, target }, phase: '初始化' })
    while (l <= r) {
      const mid = l + Math.floor((r - l) / 2)
      t.push(['loop', 'mid'], `满足 l=${l} ≤ r=${r}，取中点 mid = ${l} + (${r}-${l})//2 = ${mid}，比较 a[${mid}] = ${a[mid]} 与 target = ${target}。`, views(mid), { vars: { l, r, mid, aMid: a[mid], target }, phase: '折半比较' })
      if (a[mid] < target) {
        t.push(['cmp', 'goRight'], `a[${mid}]=${a[mid]} < ${target}，mid 及左侧全部排除，l 从 ${l} 收缩为 ${mid + 1}（右半段起点）。`, views(mid, 'bad'), { vars: { mid, oldL: l, newL: mid + 1 }, phase: '排除左半' })
        l = mid + 1
      } else {
        t.push(['cmp', 'goLeft'], `a[${mid}]=${a[mid]} ≥ ${target}，mid 可能是第一个不小于 target 的位置，不能跳过 mid 本身，只把 r 从 ${r} 收到 ${mid - 1}。`, views(mid, 'good'), { vars: { mid, oldR: r, newR: mid - 1 }, phase: '排除右半' })
        r = mid - 1
      }
    }
    const found = l < n && a[l] === target
    const out = found ? l : -1
    const finalTones: Record<number, Tone> = {}
    for (let i = 0; i < n; ++i) finalTones[i] = i === l && found ? 'good' : 'muted'
    t.push('check', `循环因 l=${l} > r=${r} 退出，检查 l < n(${l < n}) 且 a[${l}]=${l < n ? a[l] : '越界'} ${found ? '=' : '≠'} target(${target})：${found ? `命中，返回首个下标 ${l}` : '未命中，返回 -1'}。`, views(-1, found ? 'good' : 'bad'), { vars: { l, r, found }, phase: '精确核对' })
    return t.done(found ? 'check' : 'miss', String(out), [
      arr('最终结果', a.map((v, i) => cell(v, finalTones[i] ?? 'normal')), { ...(found ? { pointers: [{ label: 'ans', at: l, tone: 'olive' }] } : {}), caption: found ? `target = ${target} 首次出现在下标 ${l}` : `数组中不存在 ${target}，l 停在插入位置 ${l}` })
    ], `二分结束，输出 ${out}。`)
  }
}

const binarySearchAnswer: Algorithm = {
  ...catalogItem('binary-search-answer'),
  idea: '不直接猜香蕉吃多快，而是把候选速度 k 放进有序区间 [1, 最大堆大小] 里做二分：给定速度 k，每堆吃掉 ceil(p/k) 小时，加起来不超过 h 就算可行。因为速度越快耗时只会不变或更少（单调不增），“可行”与“不可行”在数轴上被一刀切齐，二分就能找到最小的可行速度。',
  pattern: '把求最值改写成判可行：单调性保证答案分界点可二分。',
  invariant: '搜索区间始终是闭区间 [l, r]：循环不变量保证 l-1 对应的速度不可行（或 l=1 且最小速度可行），而 r 对应的速度始终可行；当 l == r 收敛时，该点就是最小可行速度。',
  pitfalls: [
    '判定函数每堆写成 p / k 向下取整或漏掉剩余零头：必须向上取整 (p + k - 1) / k，即 ceil(p/k)。',
    '总耗时用 32 位 int 累加可能溢出，应使用 long long。',
    '二分收缩写成 r = mid - 1 找最小可行值会跳过最优解；判定可行时应 r = mid 保留候选答案。'
  ],
  problems: [
    { title: 'LeetCode 875. 爱吃香蕉的珂珂', url: 'https://leetcode.cn/problems/koko-eating-bananas/' },
    { title: 'LeetCode 1011. 在 D 天内送达包裹的能力', url: 'https://leetcode.cn/problems/capacity-to-ship-packages-within-d-days/' },
    { title: 'LeetCode 1482. 制作 m 束花所需的最少天数', url: 'https://leetcode.cn/problems/minimum-number-of-days-to-make-m-bouquets/' }
  ],
  inputHint: '第一行两个整数 n 和 h（香蕉堆数 n、小时数上限 h，满足 h ≥ n）；第二行 n 个正整数表示每堆香蕉数量。输出能吃完香蕉的最小整数速度 k（根/小时）。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

bool canFinish(const vector<int>& p, int k, int h) {
@@canInit|    long long need = 0;
@@canLoop|    for (int x : p) need += (x + k - 1) / k;
@@canRet|    return need <= h;
}

int minEatingSpeed(const vector<int>& p, int h) {
@@bounds|    int l = 1, r = *max_element(p.begin(), p.end());
@@loop|    while (l < r) {
@@mid|        int mid = l + (r - l) / 2;
@@test|        bool ok = canFinish(p, mid, h);
@@branch|        if (ok) {
@@shrinkR|            r = mid;
        } else {
@@growL|            l = mid + 1;
        }
    }
@@ret|    return l;
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int n, h;
    if (!(cin >> n >> h)) return 0;
    vector<int> p(n);
    for (int i = 0; i < n; ++i) cin >> p[i];
    cout << minEatingSpeed(p, h) << "\\n";
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

def can_finish(p, k, h):
@@canInit|    need = 0
@@canLoop|    for x in p:
        need += (x + k - 1) // k
@@canRet|    return need <= h

def min_eating_speed(p, h):
@@bounds|    l, r = 1, max(p)
@@loop|    while l < r:
@@mid|        mid = l + (r - l) // 2
@@test|        ok = can_finish(p, mid, h)
@@branch|        if ok:
@@shrinkR|            r = mid
        else:
@@growL|            l = mid + 1
@@ret|    return l

data = list(map(int, sys.stdin.read().split()))
n, h = data[0], data[1]
print(min_eating_speed(data[2:2 + n], h))
`
  },
  presets: [
    { label: '经典速度下界为 4', stdin: '4 8\n3 6 7 11\n', expected: '4' },
    { label: '极限卡时限等于堆数', stdin: '5 5\n4 8 9 3 12\n', expected: '12' },
    { label: '小时宽裕加速收敛', stdin: '5 7\n12 8 15 4 20\n', expected: '12' }
  ],
  run(stdin) {
    const t = new Tracer()
    const nums = ints(stdin)
    const n = nums[0], h = nums[1]
    const p = nums.slice(2, 2 + n)
    let l = 1, r = Math.max(...p)
    const R = r
    const needAt = (k: number) => p.reduce((s, x) => s + Math.ceil(x / k), 0)

    const views = (mid: number) => {
      const tones: Record<number, Tone> = {}
      for (let k = 1; k <= R; ++k) tones[k - 1] = k < l || k > r ? 'muted' : 'window'
      if (mid >= 1) tones[mid - 1] = 'active'
      return [
        arr(`候选速度区间（横轴格子 = 速度 1..${R}）`, Array.from({ length: R }, (_, i) => cell(i + 1, tones[i] ?? 'normal')), {
          pointers: [
            { label: 'l', at: l - 1, tone: 'red' },
            { label: 'r', at: r - 1, tone: 'olive' },
            ...(mid >= 1 ? [{ label: 'mid', at: mid - 1, tone: 'ink' as const }] : [])
          ],
          caption: `当前可行候选区间 [l, r] = [${l}, ${r}]，灰色为已排除速度`
        }),
        arr(mid >= 1 ? `以 mid = ${mid} 试吃每堆所需小时` : '每堆香蕉数量 p', p.map((x) => {
          if (mid < 1) return cell(x, 'normal')
          const hrs = Math.ceil(x / mid)
          return cell(x, hrs > 1 ? 'compare' : 'normal', undefined, `${hrs}h`)
        }), { caption: mid >= 1 ? `小字为该堆以速度 ${mid} 吃完所需小时数 ceil(p / ${mid})` : '上方数值为每堆香蕉根数' })
      ]
    }

    t.push('bounds', `速度可行上界取最大一堆 max(p) = ${R}（再快也不会更省小时，因为每堆至少 1 小时），最小速度候选 l=1，得到答案区间 [1, ${R}]。`, views(0), { vars: { l, r, h }, phase: '确定答案区间' })
    while (l < r) {
      const mid = l + Math.floor((r - l) / 2)
      t.push(['loop', 'mid'], `区间 [${l}, ${r}] 非单点，取候选速度 mid = ${mid} 根/小时。`, views(mid), { vars: { l, r, mid }, phase: '二分试速' })
      const need = needAt(mid)
      const ok = need <= h
      const perPile = p.map((x) => Math.ceil(x / mid)).join('+')
      t.push('test', `判定 can(${mid})：各堆耗时 ${perPile} = ${need} 小时，时限 h = ${h}，${need} ≤ ${h} 为 ${ok}（${ok ? '可行' : '不可行'}）。`, views(mid), { vars: { mid, need, h, ok }, phase: '单调性判定' })
      if (ok) {
        t.push('shrinkR', `速度 ${mid} 能按时吃完，它本身就是候选解，保留 mid 而令 r = ${mid}（丢掉更慢的 ${l}..${mid - 1}）。`, views(mid), { vars: { oldR: r, newR: mid, l }, phase: '收缩右界' })
        r = mid
      } else {
        t.push('growL', `速度 ${mid} 吃不完，比它还慢的速度都不可能吃完，令 l = ${mid + 1}。`, views(mid), { vars: { oldL: l, newL: mid + 1, r }, phase: '抬升左界' })
        l = mid + 1
      }
    }
    t.push('ret', `l 与 r 在速度 ${l} 收敛：l-1 不可行而 r 可行，最小可行速度就是 ${l}。`, views(0), { vars: { answer: l }, phase: '收敛得解' })
    return t.done('ret', String(l), views(0), `最小吃香蕉速度为 ${l} 根/小时，此时总耗时恰好不超过 ${h} 小时。`)
  }
}

const trappingRainWater: Algorithm = {
  ...catalogItem('trapping-rain-water'),
  idea: '一根柱子头顶能积多少水，取决于它左右两侧最高墙的较矮者，减去它自己的高度。用双指针从两端往中间走，维护左侧见过的最高墙 lMax 和右侧见过的最高墙 rMax；哪边矮就先结算哪边，因为较矮一侧的水位已经被这一侧的 lMax（或 rMax）锁死，不可能被远处更高的墙抬高。',
  pattern: '左低算左水，右低算右水；各管一侧最高墙。',
  invariant: '任意时刻 lMax = max(h[0..l])，rMax = max(h[r..n-1])；对于所有下标 i ≤ l（或已结算的左侧位置），其接水量已正确累加进 water，右侧同理；位置 l 与 r 之间的未结算区域两侧极值分别受 lMax 与 rMax 约束。',
  pitfalls: [
    '哪边矮的判断写反，导致用错了尚未封顶的一侧最大值，算出超过实际高度的水量。',
    '更新最大值与水量的顺序颠倒：应先更新 lMax = max(lMax, h[l])，再加水 lMax - h[l]（否则可能减出负数）。',
    '只比较 h[l] 与 h[r] 却用错误一侧的 lMax 结算，记住“左矮用 lMax，右矮用 rMax”。'
  ],
  problems: [
    { title: 'LeetCode 42. 接雨水', url: 'https://leetcode.cn/problems/trapping-rain-water/' },
    { title: 'LeetCode 11. 盛最多水的容器', url: 'https://leetcode.cn/problems/container-with-most-water/' }
  ],
  inputHint: '第一行整数 n；第二行 n 个非负整数表示柱子高度（空格分隔）。输出总共能接住的雨水单位数。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

int trap(const vector<int>& h) {
@@init|    int l = 0, r = (int)h.size() - 1, lMax = 0, rMax = 0, water = 0;
@@loop|    while (l < r) {
@@cmp|        if (h[l] < h[r]) {
@@leftMax|            lMax = max(lMax, h[l]);
@@leftWater|            water += lMax - h[l]; ++l;
        } else {
@@rightMax|            rMax = max(rMax, h[r]);
@@rightWater|            water += rMax - h[r]; --r;
        }
    }
@@ret|    return water;
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int n;
    if (!(cin >> n)) return 0;
    vector<int> h(n);
    for (int i = 0; i < n; ++i) cin >> h[i];
    cout << trap(h) << "\\n";
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

def trap(h):
@@init|    l, r, lMax, rMax, water = 0, len(h) - 1, 0, 0, 0
@@loop|    while l < r:
@@cmp|        if h[l] < h[r]:
@@leftMax|            lMax = max(lMax, h[l])
@@leftWater|            water += lMax - h[l]; l += 1
        else:
@@rightMax|            rMax = max(rMax, h[r])
@@rightWater|            water += rMax - h[r]; r -= 1
@@ret|    return water

data = list(map(int, sys.stdin.read().split()))
print(trap(data[1:1 + data[0]]))
`
  },
  presets: [
    { label: '经典地形积 6 格水', stdin: '12\n0 1 0 2 1 0 1 3 2 1 2 1\n', expected: '6' },
    { label: '单调递减无积水', stdin: '5\n5 4 3 2 1\n', expected: '0' },
    { label: '深谷与内部平台', stdin: '6\n3 0 0 2 0 4\n', expected: '10' }
  ],
  run(stdin) {
    const t = new Tracer()
    const nums = ints(stdin)
    const n = nums[0]
    const h = nums.slice(1, 1 + n)
    let l = 0, r = n - 1, lMax = 0, rMax = 0, water = 0
    const waterAt = new Array(n).fill(0)
    const settled = new Set<number>()

    const views = (curL: number, curR: number, side: 'l' | 'r' | 'none') => [
      arr('柱子高度 h', h.map((v, i) => {
        const tone: Tone = settled.has(i) ? 'done' : i === curL ? (side === 'l' ? 'active' : 'compare') : i === curR ? (side === 'r' ? 'active' : 'compare') : 'normal'
        return cell(v, tone)
      }), {
        mode: 'bar',
        pointers: [{ label: 'l', at: curL, tone: 'red' }, { label: 'r', at: curR, tone: 'olive' }],
        caption: `lMax = ${lMax}（左最高墙），rMax = ${rMax}（右最高墙）；深绿格为已结算位置`
      }),
      arr('每根柱子头顶已确定的积水量', waterAt.map((v, i) => cell(v, settled.has(i) ? 'good' : 'muted')), {
        mode: 'bar',
        caption: `累计总水量 water = ${water}`
      })
    ]

    t.push('init', `左右指针放在两端 l=0、r=${n - 1}，lMax 与 rMax 初值 0，总水量 water=0。`, views(l, r, 'none'), { vars: { l, r, lMax, rMax, water }, phase: '初始化' })
    while (l < r) {
      if (h[l] < h[r]) {
        const cmpNote = `h[l]=${h[l]} < h[r]=${h[r]}：左侧较矮，左侧水位已被左墙约束，结算左端。`
        t.push(['loop', 'cmp'], cmpNote, views(l, r, 'l'), { vars: { l, r, hl: h[l], hr: h[r], lMax, rMax }, phase: '判断较矮侧' })
        lMax = Math.max(lMax, h[l])
        const add = lMax - h[l]
        water += add
        waterAt[l] = add
        settled.add(l)
        t.push(['leftMax', 'leftWater'], `lMax = max(旧lMax, ${h[l]}) = ${lMax}，位置 ${l} 积水量 = ${lMax} - ${h[l]} = ${add}，总水量变 ${water}；l 右移到 ${l + 1}。`, views(Math.min(l + 1, n - 1), r, 'none'), { vars: { pos: l, lMax, add, water, nextL: l + 1 }, phase: '结算左侧' })
        ++l
      } else {
        t.push(['loop', 'cmp'], `h[l]=${h[l]} ≥ h[r]=${h[r]}：右侧更矮或相等，右侧水位已被右墙约束，结算右端。`, views(l, r, 'r'), { vars: { l, r, hl: h[l], hr: h[r], lMax, rMax }, phase: '判断较矮侧' })
        rMax = Math.max(rMax, h[r])
        const add = rMax - h[r]
        water += add
        waterAt[r] = add
        settled.add(r)
        t.push(['rightMax', 'rightWater'], `rMax = max(旧rMax, ${h[r]}) = ${rMax}，位置 ${r} 积水量 = ${rMax} - ${h[r]} = ${add}，总水量变 ${water}；r 左移到 ${r - 1}。`, views(l, Math.max(r - 1, 0), 'none'), { vars: { pos: r, rMax, add, water, nextR: r - 1 }, phase: '结算右侧' })
        --r
      }
    }
    return t.done('ret', String(water), views(l, r, 'none'), `l 与 r 在位置 ${l} 相遇，所有可积水的位置均已结算，总接水量为 ${water}。`)
  }
}

const reverseLinkedList: Algorithm = {
  ...catalogItem('reverse-linked-list'),
  idea: '反转链表不是交换值，而是把每个节点的 next 箭头掉头指向前一个节点。用 prev 指已反转部分的链头、cur 指当前正要处理的节点；每改一个箭头前必须先用 nxt 把 cur 原来的后继存下来，否则一断链后面的节点就永远找不到了。改完箭头再把 prev、cur 各前进一步。',
  pattern: '先存后继 nxt，再掉头 cur.next=prev；prev、cur 双双前移。',
  invariant: '每轮循环开始时：从 prev 沿 next 走出的链是原链表某后缀的精确逆序，从 cur 沿 next 走出的链是尚未处理的剩余原链表片段，且这两条链合起来恰好覆盖全部 n 个节点各一次、互不重叠。',
  pitfalls: [
    '先写 cur->next = prev 再去找 cur->next 保存后继，导致链表当场断掉丢失后半段。',
    '循环结束后返回 cur 而不是 prev：cur 此时已经是 null，真正的反转后头结点是 prev。',
    '返回了原 head（尾节点反转后 next 为 null），应让 head 指向最后更新的 prev。'
  ],
  problems: [
    { title: 'LeetCode 206. 反转链表', url: 'https://leetcode.cn/problems/reverse-linked-list/' },
    { title: 'LeetCode 92. 反转链表 II', url: 'https://leetcode.cn/problems/reverse-linked-list-ii/' },
    { title: 'LeetCode 25. K 个一组翻转链表', url: 'https://leetcode.cn/problems/reverse-nodes-in-k-group/' }
  ],
  inputHint: '一行空格分隔的整数作为链表节点的值（至少 1 个节点），如 1 2 3 4 5。输出反转后从头节点到尾节点的节点值，空格分隔一行。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

struct ListNode {
    int val;
    ListNode* next;
    ListNode(int v) : val(v), next(nullptr) {}
};

ListNode* reverseList(ListNode* head) {
@@init|    ListNode *prev = nullptr, *cur = head;
@@loop|    while (cur != nullptr) {
@@save|        ListNode* nxt = cur->next;
@@link|        cur->next = prev;
@@prev|        prev = cur;
@@cur|        cur = nxt;
    }
@@ret|    return prev;
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    vector<int> vals;
    int x;
    while (cin >> x) vals.push_back(x);
    ListNode dummy(0);
    ListNode* tail = &dummy;
    for (int v : vals) { tail->next = new ListNode(v); tail = tail->next; }
    ListNode* head = reverseList(dummy.next);
    bool first = true;
    for (ListNode* p = head; p; p = p->next) {
        if (!first) cout << " ";
        cout << p->val;
        first = false;
    }
    cout << "\\n";
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

class ListNode:
    def __init__(self, val):
        self.val = val
        self.next = None

def reverse_list(head):
@@init|    prev, cur = None, head
@@loop|    while cur is not None:
@@save|        nxt = cur.next
@@link|        cur.next = prev
@@prev|        prev = cur
@@cur|        cur = nxt
@@ret|    return prev

vals = list(map(int, sys.stdin.read().split()))
dummy = ListNode(0)
tail = dummy
for v in vals:
    tail.next = ListNode(v)
    tail = tail.next
head = reverse_list(dummy.next)
out, p = [], head
while p is not None:
    out.append(str(p.val))
    p = p.next
print(' '.join(out))
`
  },
  presets: [
    { label: '五个节点完整反转', stdin: '1 2 3 4 5\n', expected: '5 4 3 2 1' },
    { label: '两节点最小多值反转', stdin: '7 -3\n', expected: '-3 7' },
    { label: '单节点自指为空边界', stdin: '42\n', expected: '42' }
  ],
  run(stdin) {
    const t = new Tracer()
    const vals = ints(stdin)
    const n = vals.length
    const nextArr = vals.map((_, i) => (i + 1 < n ? i + 1 : -1))
    let prev = -1, cur = n > 0 ? 0 : -1, nxtVar: number | null = null

    const chainFrom = (start: number, limit = n) => {
      const seq: number[] = []
      let p = start
      while (p !== -1 && seq.length < limit) { seq.push(p); p = nextArr[p] }
      return seq
    }

    const views = (caption: string, highlightIdx = -1) => {
      const ptrs: Record<number, string[]> = {}
      const add = (name: string, idx: number | null) => { if (idx !== null && idx >= 0) (ptrs[idx] ||= []).push(name) }
      add('prev', prev); add('cur', cur); add('nxt', nxtVar)
      const revSet = new Set(chainFrom(prev))
      const nodes = vals.map((v, i) => ({
        id: 'n' + i,
        label: String(v),
        x: Math.round(75 + i * (n > 1 ? 650 / (n - 1) : 0)),
        y: 150,
        sub: (ptrs[i] || []).join(' , ') || `下标${i}`,
        s: (i === highlightIdx ? 'active' : revSet.has(i) ? 'good' : 'normal') as Tone
      }))
      const edges = nextArr.map((to, i) => ({ from: 'n' + i, to: 'n' + to, s: (revSet.has(i) ? 'good' : 'normal') as Tone, directed: true })).filter((e) => e.to !== 'n-1')
      const fmtChain = (start: number) => { const c = chainFrom(start); return c.length ? c.map((i) => vals[i]).join(' → ') + ' → null' : 'null' }
      return [
        graph('链表结构（节点位置固定，箭头表示当前 next 指向）', nodes, edges, {
          directed: true,
          caption: `${caption}｜prev 链：${fmtChain(prev)}；cur 链：${fmtChain(cur)}`
        }),
        strip('当前结果链（从 prev 依次沿 next 读取）', revSet.size ? [...chainFrom(prev)].map((i) => ({ label: String(vals[i]), s: 'good' as Tone })) : [{ label: '空（prev=null）', s: 'muted' as Tone }], { caption: '循环结束后 prev 就是新的头结点' })
      ]
    }

    t.push('init', `初始 prev=null、cur 指向头节点（值 ${vals[0]}），尚未反转任何箭头。`, views('初始链表'), { vars: { n, prev: -1, cur: 0 }, phase: '初始化' })
    while (cur !== -1) {
      nxtVar = nextArr[cur]
      const nxtDesc = nxtVar >= 0 ? `下标 ${nxtVar}（值 ${vals[nxtVar]}）` : 'null'
      t.push(['loop', 'save'], `cur 在值 ${vals[cur]}（下标 ${cur}）处：先把它的原后继存入临时变量 nxt = ${nxtDesc}，保住后半条链的线索。`, views(`保存 nxt = ${nxtVar >= 0 ? vals[nxtVar] : 'null'}`), { vars: { curVal: vals[cur], cur, nxt: nxtVar >= 0 ? vals[nxtVar] : 'null' }, phase: '存后继' })
      nextArr[cur] = prev
      t.push('link', `执行 cur.next = prev：值 ${vals[cur]} 的箭头掉头指向 ${prev >= 0 ? '值 ' + vals[prev] : 'null'}${prev === -1 ? '（它将成为新链表尾节点）' : ''}。`, views('箭头已反转', cur), { vars: { cur, prevTarget: prev >= 0 ? vals[prev] : 'null' }, phase: '反转指针' })
      prev = cur
      cur = nxtVar
      nxtVar = null
      t.push(['prev', 'cur'], `prev 前进到值 ${vals[prev]}，cur 前进到 ${cur >= 0 ? '值 ' + vals[cur] : 'null（已走到原链表末尾，循环即将结束）'}。`, views('双指针前移'), { vars: { prevVal: vals[prev], curVal: cur >= 0 ? vals[cur] : 'null' }, phase: '指针前移' })
    }
    const resultSeq = chainFrom(prev).map((i) => vals[i])
    const out = resultSeq.join(' ')
    return t.done('ret', out, views('全部节点已反转'), `cur 变为 null，循环结束；返回 prev（值 ${vals[prev]}）作为新头结点，输出 ${out}。`)
  }
}

const linkedListCycle: Algorithm = {
  ...catalogItem('linked-list-cycle'),
  idea: '第一阶段让 slow 每次走 1 步、fast 每次走 2 步：若有环，fast 相当于在环形跑道上以相对速度 1 追 slow，必定在环内某处追上；若无环，fast 迟早踩空到 null。第二阶段让 p 回到头结点、q 留在相遇点，两者都每次走 1 步：因为“头到入口距离 a”与“相遇点到入口距离 c”对环长取模同余（a + b 是环长的整数倍，a ≡ -b ≡ c (mod L)），它们走相同步数后必在环入口同时到达。',
  pattern: '快慢相遇证有环；头与相遇点同速走，再遇即入口。',
  invariant: '第一阶段每次前进后 fast 的位移恒为 slow 的 2 倍；若存在长度为 L 的环，两指针进入环后距离每轮缩小 1，故相遇必然发生。第二阶段每轮 p、q 同步前进 1 步，相遇位置距离环入口的偏移量始终相同，首次重合点即环入口。',
  pitfalls: [
    '把循环条件写成 fast != nullptr 而漏掉 fast->next != nullptr，fast 跨步访问空指针解引用崩溃。',
    '第二阶段让 fast 继续走 2 步而 p 走 1 步：必须两者都每次走 1 步才会在入口相遇。',
    '第一阶段从 slow 在环内先多走一圈后的位置开始算错距离：数学证明只依赖“相遇时路程差是环长整数倍”，与转了几圈无关，无需手动一圈一圈数。'
  ],
  problems: [
    { title: 'LeetCode 141. 环形链表', url: 'https://leetcode.cn/problems/linked-list-cycle/' },
    { title: 'LeetCode 142. 环形链表 II', url: 'https://leetcode.cn/problems/linked-list-cycle-ii/' }
  ],
  inputHint: '第一行两个整数 n 和 pos（节点数 n ≥ 1；pos 为尾节点 next 指向的下标，0 ≤ pos < n 表示有环，pos = -1 表示无环）；第二行 n 个节点值（空格分隔）。输出环入口节点的下标（0 起始），无环输出 -1。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

int detectCycleIndex(const vector<int>& nxt) {
@@init|    int slow = 0, fast = 0;
@@loop|    while (fast != -1 && nxt[fast] != -1) {
@@move|        slow = nxt[slow];
@@moveFast|        fast = nxt[nxt[fast]];
@@check|        if (slow == fast) {
@@pInit|            int p = 0, q = slow;
@@pLoop|            while (p != q) {
@@pStep|                p = nxt[p]; q = nxt[q];
            }
@@pRet|            return p;
        }
    }
@@noCycle|    return -1;
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int n, pos;
    if (!(cin >> n >> pos)) return 0;
    vector<int> v(n);
    for (int i = 0; i < n; ++i) cin >> v[i];
    vector<int> nxt(n, -1);
    for (int i = 0; i < n; ++i)
        nxt[i] = (i + 1 < n ? i + 1 : (pos >= 0 && pos < n ? pos : -1));
    cout << detectCycleIndex(nxt) << "\\n";
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

def detect_cycle_index(nxt):
@@init|    slow = fast = 0
@@loop|    while fast != -1 and nxt[fast] != -1:
@@move|        slow = nxt[slow]
@@moveFast|        fast = nxt[nxt[fast]]
@@check|        if slow == fast:
@@pInit|            p, q = 0, slow
@@pLoop|            while p != q:
@@pStep|                p, q = nxt[p], nxt[q]
@@pRet|            return p
@@noCycle|    return -1

data = list(map(int, sys.stdin.read().split()))
n, pos = data[0], data[1]
vals = data[2:2 + n]
nxt = [i + 1 if i + 1 < n else (pos if 0 <= pos < n else -1) for i in range(n)]
print(detect_cycle_index(nxt))
`
  },
  presets: [
    { label: '经典环入口在下标 1', stdin: '5 1\n10 20 30 40 50\n', expected: '1' },
    { label: '环入口即头结点 pos=0', stdin: '4 0\n1 2 3 4\n', expected: '0' },
    { label: '无环链表 fast 踩空', stdin: '4 -1\n1 2 3 4\n', expected: '-1' }
  ],
  run(stdin) {
    const t = new Tracer()
    const nums = ints(stdin)
    const n = nums[0], pos = nums[1]
    const vals = nums.slice(2, 2 + n)
    const nxt: number[] = Array.from({ length: n }, (_, i) => (i + 1 < n ? i + 1 : (pos >= 0 && pos < n ? pos : -1)))

    const coords = (i: number) => {
      if (pos < 0) return { x: Math.round(80 + i * (640 / Math.max(1, n - 1))), y: 175 }
      if (i < pos) return { x: Math.round(60 + i * Math.min(95, 280 / Math.max(1, pos))), y: 80 }
      const m = n - pos, k = i - pos
      const ang = -Math.PI / 2 + (k / m) * Math.PI * 2
      return { x: Math.round(505 + Math.cos(ang) * 165), y: Math.round(195 + Math.sin(ang) * 115) }
    }

    let slow = 0, fast = 0, p = -1, q = -1
    let slowHist = [0], fastHist = [0]
    let phase2 = false, foundMeet = -1

    const views = (highlight = -1) => {
      const names: Record<number, string[]> = {}
      const add = (nm: string, idx: number) => { if (idx >= 0) (names[idx] ||= []).push(nm) }
      if (!phase2) { add('slow', slow); add('fast', fast) } else { add('p', p); add('q', q) }
      const nodes = vals.map((v, i) => {
        const c = coords(i)
        let tone: Tone = i === highlight ? 'good' : pos >= 0 && i >= pos ? 'window' : 'normal'
        if ((names[i] || []).length > 1) tone = 'compare'
        else if ((names[i] || []).includes('slow') || (names[i] || []).includes('p')) tone = 'active'
        return { id: 'n' + i, label: `${v}(#${i})`, x: c.x, y: c.y, sub: (names[i] || []).join(' , ') || '节点下标 #' + i, s: tone }
      })
      const edges = nxt.map((to, i) => to >= 0 ? { from: 'n' + i, to: 'n' + to, s: (pos >= 0 && i >= pos ? 'path' : 'normal') as Tone, directed: true, curved: pos >= 0 && (i === pos - 1 || nextIdxDiffers(i)) } : null).filter((e): e is NonNullable<typeof e> => e !== null)
      return [
        graph(pos >= 0 ? '链表拓扑（环上节点按环形排布，下标 #k 固定不变）' : '无环链表拓扑（尾节点 next 为 null）', nodes, edges, {
          directed: true,
          caption: pos >= 0 ? `橙色环边构成环（入口下标 ${pos} 由题设给出但指针不知道）；左侧直线段为非环节点` : '直线链尾端无出边，fast 最终会因走到尽头而停止'
        }),
        strip(phase2 ? '第二阶段指针轨迹（下标）' : '第一阶段指针轨迹（下标）', [
          { label: phase2 ? 'p 从 #0 出发' : 'slow 轨迹', sub: slowHist.slice(-7).join(' → '), s: 'active' },
          { label: phase2 ? 'q 从相遇点出发' : 'fast 轨迹', sub: fastHist.slice(-7).join(' → '), s: 'compare' }
        ], { caption: phase2 ? `相遇点为下标 #${foundMeet}；p 与 q 每次各走 1 步` : 'slow 每轮 1 步，fast 每轮 2 步' })
      ]
    }
    function nextIdxDiffers(i: number) { return nxt[i] !== i + 1 }

    t.push('init', `初始 slow 与 fast 都放在头结点 #0（值 ${vals[0]}）。pos ≥ 0 时环上节点已按圆圈摆放，方便观察指针绕圈。`, views(), { vars: { n, pos, slow, fast }, phase: '第一阶段：快慢判环' })

    let met = false
    while (fast !== -1 && nxt[fast] !== -1) {
      t.push('loop', `检查循环条件：fast 在 #${fast}、fast.next 在 #${nxt[fast]}，均非空，可以继续跨步。当前 slow=#${slow}、fast=#${fast}。`, views(), { vars: { slow, fast, fastNext: nxt[fast] }, phase: '第一阶段：快慢判环' })
      const oldSlow = slow, oldFast = fast
      slow = nxt[slow]
      fast = nxt[nxt[fast]]
      slowHist.push(slow); fastHist.push(fast)
      t.push(['move', 'moveFast'], `slow 走 1 步：#${oldSlow} → #${slow}（值 ${vals[slow]}）；fast 走 2 步：#${oldFast} → ${nxt[oldFast] >= 0 ? '#' + nxt[oldFast] : 'null'} → ${fast >= 0 ? '#' + fast + '（值 ' + vals[fast] + '）' : 'null（踩出链表末端）'}。${slow === fast ? '两者位置重合！' : '尚未相遇。'}`, views(slow === fast ? slow : -1), { vars: { slow, fast }, phase: '第一阶段：快慢判环' })
      if (slow === fast) {
        foundMeet = slow
        met = true
        t.push('check', `slow === fast === #${slow}（值 ${vals[slow]}）！在环内追上证明链表一定有环，进入第二阶段寻找入口。`, views(foundMeet), { vars: { meet: foundMeet }, phase: '相遇判定' })
        break
      }
    }

    if (!met) {
      const out = '-1'
      t.push('noCycle', `fast 走到 ${fast === -1 ? 'null' : `下标 #${fast} 且其 next 为 null`}，说明链尾没有回指，链表无环，返回 -1。`, views(), { vars: { fast, slow }, phase: '无环结论' })
      return t.done('noCycle', out, views(), '第一阶段 fast 触及链表末端 null，确认无环，输出 -1。')
    }

    phase2 = true
    p = 0; q = slow
    slowHist = []; fastHist = []
    slowHist.push(p); fastHist.push(q)
    t.push('pInit', `第二阶段：让 p 回到头结点 #0、q 留在相遇点 #${foundMeet}，两者此后每次都只走 1 步。因相遇时路程差是环长整数倍，从头走 a 步到入口与从相遇点走 c 步到入口同步完成。`, views(), { vars: { p, q, meet: foundMeet }, phase: '第二阶段：同步找入口' })
    if (p === q) {
      t.push(['pLoop'], `初始 p 与 q 就已经同在 #${p}（头结点本身就是环入口），while (p != q) 不进入，直接返回 ${p}。`, views(p), { vars: { p, q }, phase: '第二阶段：同步找入口' })
    }
    while (p !== q) {
      const op = p, oq = q
      p = nxt[p]; q = nxt[q]
      slowHist.push(p); fastHist.push(q)
      t.push(['pLoop', 'pStep'], `p 与 q 同步走 1 步：p 从 #${op} 走到 #${p}，q 从 #${oq} 走到 #${q}；${p === q ? `两指针在 #${p} 重合，即环入口！` : '继续同步前进。'}`, views(p === q ? p : -1), { vars: { p, q, fromP: op, fromQ: oq }, phase: '第二阶段：同步找入口' })
    }
    const out = String(p)
    return t.done('pRet', out, views(p), `p 与 q 同时到达下标 #${p}（值 ${vals[p]}），环入口下标为 ${out}。`)
  }
}

export const algorithms: Algorithm[] = [
  prefixSum,
  differenceArray,
  threeSum,
  containerWater,
  slidingWindow,
  binarySearch,
  binarySearchAnswer,
  trappingRainWater,
  reverseLinkedList,
  linkedListCycle
]

