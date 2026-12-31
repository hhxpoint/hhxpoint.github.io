import { Tracer, arr, cell, strip, tree, graph } from '../builder'
import { catalogItem } from '../catalog'
import type { Algorithm, Cell, Tone, TreeNodeV, TreeEdgeV, GraphNodeV, GraphEdgeV } from '../types'

const monoStack: Algorithm = {
  ...catalogItem('monotonic-stack'),
  idea: '栈里保存还没找到“下一个更大值”的下标，而且栈底到栈顶对应的值始终从大到小。每当新元素比栈顶元素更大，那些较小元素就永远无法等到更近的更大值，立刻弹出并结算答案。每个下标只入栈一次、出栈一次，所以整体是 O(n)。',
  pattern: '单调递减栈存下标，见更大就弹栈结算。',
  invariant: '任意时刻栈内下标递增，且对应元素值 a[stk[j]] 从栈底到栈顶严格递减（没有已结算元素留在栈中）。',
  pitfalls: [
    '题目要求严格更大时，相等元素不能触发弹栈（条件用 < 而不是 <=）。',
    '栈里存的是下标而非数值，弹栈结算的是 ans[下标]，否则无法区分重复值的位置。',
    '遍历结束后栈内剩余元素没有下一个更大值，答案要保持初始化的 -1。'
  ],
  problems: [
    { title: 'LeetCode 496. 下一个更大元素 I', url: 'https://leetcode.cn/problems/next-greater-element-i/' },
    { title: 'LeetCode 739. 每日温度', url: 'https://leetcode.cn/problems/daily-temperatures/' },
    { title: 'LeetCode 84. 柱状图中最大的矩形', url: 'https://leetcode.cn/problems/largest-rectangle-in-histogram/' }
  ],
  inputHint: '第一行整数 n；第二行 n 个整数（空格分隔）。输出一行 n 个整数，依次表示每个元素右侧第一个严格更大的值，没有则为 -1。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int n;
    cin >> n;
    vector<int> a(n), ans(n, -1), stk;
@@init|    for (int i = 0; i < n; i++) cin >> a[i];
@@loop|    for (int i = 0; i < n; i++) {
@@check|        while (!stk.empty() && a[stk.back()] < a[i]) {
@@pop|            int j = stk.back(); stk.pop_back();
@@setAns|            ans[j] = a[i];
        }
@@push|        stk.push_back(i);
    }
@@out|    for (int i = 0; i < n; i++) cout << ans[i] << (i + 1 == n ? '\\n' : ' ');
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

data = sys.stdin.read().split()
n = int(data[0])
a = list(map(int, data[1:1 + n]))
@@init|ans = [-1] * n
stk = []
@@loop|for i in range(n):
@@check|    while stk and a[stk[-1]] < a[i]:
@@pop|        j = stk.pop()
@@setAns|        ans[j] = a[i]
@@push|    stk.append(i)
@@out|print(' '.join(map(str, ans)))
`
  },
  presets: [
    { label: '经典混合序列', stdin: '5\n2 1 2 4 3\n', expected: '4 2 4 -1 -1' },
    { label: '严格递增序列', stdin: '4\n1 2 3 4\n', expected: '2 3 4 -1' },
    { label: '重复值与负数', stdin: '5\n3 3 -1 -2 3\n', expected: '-1 -1 3 3 -1' }
  ],
  run(stdin) {
    const t = new Tracer()
    const nums = stdin.trim().split(/\s+/).map(Number)
    const n = nums[0] || 0
    const a = nums.slice(1, 1 + n)
    const ans: number[] = new Array(n).fill(-1)
    const stk: number[] = []
    let cur = -1
    let lastPopped = -1

    const views = (barTones: Record<number, Tone> = {}, resTones: Record<number, Tone> = {}) => [
      arr('输入数组 a（柱高=数值）', a.map((v, i) => cell(v, barTones[i] ?? (i < cur ? 'muted' : 'normal'), undefined, `下标${i}`)), {
        mode: 'bar',
        caption: cur >= 0 ? `当前扫描下标 i = ${cur}，值 a[i] = ${a[cur]}` : '准备从左向右扫描'
      }),
      strip('单调栈 stk（存下标，栈顶在右）', stk.map((j) => ({ label: `${a[j]}`, sub: `下标${j}`, s: j === stk[stk.length - 1] ? 'active' as Tone : 'normal' as Tone })), {
        stack: true,
        caption: '栈内数值从栈底到栈顶严格递减'
      }),
      arr('结果数组 ans', ans.map((v, i) => cell(v, resTones[i] ?? (v !== -1 ? 'good' : 'normal'), undefined, `下标${i}`)), {
        caption: '初始全为 -1，弹栈时填入答案'
      })
    ]

    t.push('init', `读入 n=${n} 的数组 [${a.join(', ')}]，答案数组初始化为全 -1，空栈待命。`, views(), { vars: { n, stackSize: 0 }, phase: '初始化' })

    for (let i = 0; i < n; i++) {
      cur = i
      lastPopped = -1
      t.push('loop', `扫描到下标 i=${i}，当前元素 a[${i}]=${a[i]}。`, views({ [i]: 'active' }), { vars: { i, x: a[i], stackSize: stk.length }, phase: '扫描' })

      while (stk.length && a[stk[stk.length - 1]] < a[i]) {
        const topIdx = stk[stk.length - 1]
        t.push('check', `栈顶下标 ${topIdx}（值 ${a[topIdx]}）小于当前值 ${a[i]}，满足弹栈条件。`, views({ [i]: 'active', [topIdx]: 'compare' }), {
          vars: { i, x: a[i], topIdx, topVal: a[topIdx] }
        })
        stk.pop()
        lastPopped = topIdx
        t.push('pop', `弹出下标 ${topIdx}（值 ${a[topIdx]}），它已经找到归宿。`, views({ [i]: 'active', [topIdx]: 'done' }), { vars: { poppedIdx: topIdx, poppedVal: a[topIdx] } })
        ans[topIdx] = a[i]
        t.push('setAns', `ans[${topIdx}] = ${a[i]}：元素 ${a[topIdx]} 的下一个更大值就是 ${a[i]}。`, views({ [i]: 'active', [topIdx]: 'done' }, { [topIdx]: 'done' }), {
          vars: { poppedIdx: topIdx, answer: a[i] }
        })
      }

      const reason = stk.length ? `栈顶值 ${a[stk[stk.length - 1]]} 不小于 ${a[i]}，停止弹栈` : '栈已空，没有可弹出的元素'
      t.push('check', `当前值 ${a[i]} 无需继续弹栈（${reason}）。`, views({ [i]: 'active' }), { vars: { i, stackSize: stk.length } })
      stk.push(i)
      t.push('push', `把下标 ${i}（值 ${a[i]}）压入单调栈，等待未来更大的元素。`, views({ [i]: 'active' }), { vars: { i, stackSize: stk.length } })
    }

    t.push('out', `遍历结束，栈中剩余下标 [${stk.join(', ')}] 右侧没有更大元素，对应答案保持 -1。`, views({}, Object.fromEntries(stk.map((j) => [j, 'muted']))), {
      vars: { remaining: stk.length },
      phase: '收尾'
    })
    const stdout = ans.join(' ')
    return t.done('out', stdout, views({}, Object.fromEntries(ans.map((v, i) => [i, v === -1 ? 'muted' : 'good'] as [number, Tone]))), `算法完成，下一个更大元素数组为 [${stdout}]。`)
  }
}

const monoQueue: Algorithm = {
  ...catalogItem('monotonic-queue'),
  idea: '滑动窗口右移时，队首的下标一旦滑出窗口左边界就立刻过期。新元素进队前，会把队尾所有不大于它的元素弹掉，因为只要新元素还在窗口里，那些更小又更靠左的元素就永远不可能成为最大值。于是双端队列始终按下标递增、对应值严格递减排列，队首就是当前窗口最大值。',
  pattern: '队首管过期，队尾管更小；窗口最大值只看队首。',
  invariant: '双端队列内下标严格递增且全部落在窗口 [max(0, i-k+1), i] 内，对应数值 a[dq[j]] 从队首到队尾严格递减。',
  pitfalls: [
    '过期判断要用下标比较 dq.front() <= i - k，而不是比较元素值。',
    '队尾弹出用 a[dq.back()] <= a[i]（相等也弹），能让队列更短且不影响最大值结果。',
    '只有窗口右端 i >= k - 1 后才形成完整窗口，才能记录答案。'
  ],
  problems: [
    { title: 'LeetCode 239. 滑动窗口最大值', url: 'https://leetcode.cn/problems/sliding-window-maximum/' },
    { title: 'LeetCode 862. 和至少为 K 的最短子数组', url: 'https://leetcode.cn/problems/shortest-subarray-with-sum-at-least-k/' },
    { title: 'LeetCode 1696. 跳跃游戏 VI', url: 'https://leetcode.cn/problems/jump-game-vi/' }
  ],
  inputHint: '第一行两个整数 n 和 k（1<=k<=n）；第二行 n 个整数。输出一行 n-k+1 个整数，依次表示每个长度为 k 的滑动窗口的最大值，空格分隔。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int n, k;
    cin >> n >> k;
    vector<int> a(n), ans;
    deque<int> dq;
@@read|    for (int i = 0; i < n; i++) cin >> a[i];
@@loop|    for (int i = 0; i < n; i++) {
@@expire|        while (!dq.empty() && dq.front() <= i - k) dq.pop_front();
@@dropBack|        while (!dq.empty() && a[dq.back()] <= a[i]) dq.pop_back();
@@push|        dq.push_back(i);
@@report|        if (i >= k - 1) ans.push_back(a[dq.front()]);
    }
@@out|    for (int i = 0; i < (int)ans.size(); i++) cout << ans[i] << (i + 1 == (int)ans.size() ? '\\n' : ' ');
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')
from collections import deque

data = sys.stdin.read().split()
n, k = int(data[0]), int(data[1])
a = list(map(int, data[2:2 + n]))
ans = []
dq = deque()
@@read|_ = a
@@loop|for i in range(n):
@@expire|    while dq and dq[0] <= i - k:
        dq.popleft()
@@dropBack|    while dq and a[dq[-1]] <= a[i]:
        dq.pop()
@@push|    dq.append(i)
@@report|    if i >= k - 1:
        ans.append(a[dq[0]])
@@out|print(' '.join(map(str, ans)))
`
  },
  presets: [
    { label: '经典滑动窗口', stdin: '8 3\n1 3 -1 -3 5 3 6 7\n', expected: '3 3 5 5 6 7' },
    { label: '含重复最大值', stdin: '5 2\n4 4 2 1 3\n', expected: '4 4 2 3' },
    { label: '全负窗口宽4', stdin: '6 4\n-2 -5 -1 -4 -3 -6\n', expected: '-1 -1 -1' }
  ],
  run(stdin) {
    const t = new Tracer()
    const nums = stdin.trim().split(/\s+/).map(Number)
    const n = nums[0]
    const k = nums[1]
    const a = nums.slice(2, 2 + n)
    const dq: number[] = []
    const ans: number[] = []

    const views = (i: number, tones: Record<number, Tone> = {}, caption = '') => {
      const L = Math.max(0, i - k + 1)
      const R = Math.min(n - 1, Math.max(L, i))
      return [
        arr('序列 a 与当前窗口', a.map((v, idx) => cell(v, tones[idx] ?? (idx >= L && idx <= R && i >= 0 ? 'window' : 'normal'), undefined, `下标${idx}`)), {
          bracket: [L, R, `窗口 k=${k}`],
          pointers: i >= 0 && i < n ? [{ label: 'i', at: i, tone: 'red' }] : [],
          caption: `窗口范围 [${L}, ${R}]；${caption || '蓝框为当前窗口'}`,
        }),
        strip('单调双端队列 dq（队首在左，存下标:值）', dq.map((idx, pos) => ({
          label: `${idx}:${a[idx]}`,
          sub: pos === 0 ? '队首·最大值' : undefined,
          s: (pos === 0 ? 'good' : 'normal') as Tone
        })), { caption: '队首永远是窗口最大值所在下标' }),
        strip('已输出的窗口最大值', ans.map((v) => ({ label: String(v), s: 'done' as const })), { caption: `已记录 ${ans.length} 个结果` })
      ]
    }

    t.push('read', `读入 n=${n}, k=${k}，序列 [${a.join(', ')}]，双端队列与答案数组初始为空。`, views(-1, {}, '尚未开始扫描'), { vars: { n, k }, phase: '初始化' })

    for (let i = 0; i < n; i++) {
      t.push('loop', `处理下标 i=${i}（值 ${a[i]}），窗口左边界为 ${i - k + 1}（小于 0 时从 0 起）。`, views(i, { [i]: 'active' }), { vars: { i, x: a[i], left: i - k + 1 }, phase: '入队与维护' })

      while (dq.length && dq[0] <= i - k) {
        const outIdx = dq[0]
        dq.shift()
        t.push('expire', `队首下标 ${outIdx} <= i-k = ${i - k}，已滑出窗口左边界，从队首淘汰。`, views(i, { [outIdx]: 'bad' }), {
          vars: { i, expiredIdx: outIdx, left: i - k + 1 }
        })
      }

      while (dq.length && a[dq[dq.length - 1]] <= a[i]) {
        const backIdx = dq[dq.length - 1]
        dq.pop()
        t.push('dropBack', `队尾下标 ${backIdx} 的值 ${a[backIdx]} <= ${a[i]}，且位置更靠左，永无出头之日，从队尾弹掉。`, views(i, { [i]: 'active', [backIdx]: 'bad' }), {
          vars: { i, droppedIdx: backIdx, droppedVal: a[backIdx] }
        })
      }

      dq.push(i)
      t.push('push', `将下标 ${i}（值 ${a[i]}）放入队尾，队列内值保持递减。`, views(i, { [i]: 'active' }), { vars: { i, queueSize: dq.length } })

      if (i >= k - 1) {
        ans.push(a[dq[0]])
        t.push('report', `窗口 [${i - k + 1}, ${i}] 已满，队首下标 ${dq[0]} 的值 ${a[dq[0]]} 即本窗口最大值，记入答案。`, views(i, { [dq[0]]: 'good' }, `当前窗口最大值 = ${ans[ans.length - 1]}`), {
          vars: { i, windowMax: a[dq[0]], count: ans.length }
        })
      } else {
        t.push('report', `i=${i} 还未凑满宽度 ${k} 的窗口（还差 ${k - 1 - i} 个元素），暂不记录答案。`, views(i), { vars: { i, queueSize: dq.length } })
      }
    }

    const stdout = ans.join(' ')
    return t.done('out', stdout, views(n - 1, {}, '全部窗口处理完毕'), `所有窗口处理完毕，依次输出最大值：${stdout}。`)
  }
}

const exprEval: Algorithm = {
  ...catalogItem('expression-eval'),
  idea: '运算符不能像人一样回头重读，所以用两个栈分别暂存数值和运算符。遇到数字直接进数值栈；遇到运算符时，只要栈顶运算符优先级不低于它，就先弹出栈顶运算符并立刻从数值栈取两个数结算，把“该先算的”算掉。左括号压住栈顶阻止越界结算，右括号则一路结算到左括号位置。',
  pattern: '数进数栈，符进符栈；高优先算，低优先等，右括号清到左括号。',
  invariant: '数值栈长度始终等于运算符栈中非左括号运算符数量 + 1（忽略尚未配对的左括号分段），且每次结算后该段数值个数减一，结果仍保持运算顺序（先弹出的为右操作数 b）。',
  pitfalls: [
    '从数值栈弹出的第一个数是右操作数 b、第二个是左操作数 a，减法和除法必须按 a-b 计算，写反会得到错误符号。',
    '遇到同级运算符（如 10-2-3 中的第二个减号）也要先结算栈顶，即使用 >= 保证左结合性。',
    '遇到右括号时必须循环结算到左括号并弹出左括号，不能只结算一次。'
  ],
  problems: [
    { title: 'LeetCode 224. 基本计算器', url: 'https://leetcode.cn/problems/basic-calculator/' },
    { title: 'LeetCode 227. 基本计算器 II', url: 'https://leetcode.cn/problems/basic-calculator-ii/' },
    { title: 'LeetCode 150. 逆波兰表达式求值', url: 'https://leetcode.cn/problems/evaluate-reverse-polish-notation/' }
  ],
  inputHint: '一行算术表达式，token 之间用空格分隔，仅包含非负整数、+、-、*、(、)，例如 "3 + 4 * ( 2 - 1 )"。输出一行整数结果。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

int prec(char op) { return op == '*' ? 2 : 1; }

void applyOp(vector<int>& val, vector<char>& ops) {
    int b = val.back(); val.pop_back();
    int a = val.back(); val.pop_back();
    char op = ops.back(); ops.pop_back();
    if (op == '+') val.push_back(a + b);
    else if (op == '-') val.push_back(a - b);
    else val.push_back(a * b);
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    vector<string> toks;
    string s;
    while (cin >> s) toks.push_back(s);
    vector<int> val;
    vector<char> ops;
@@loop|    for (int i = 0; i < (int)toks.size(); i++) {
        string t = toks[i];
@@num|        if (isdigit(t[0])) { val.push_back(stoi(t)); continue; }
@@open|        if (t == "(") { ops.push_back('('); continue; }
@@close|        if (t == ")") {
@@closeLoop|            while (ops.back() != '(') applyOp(val, ops);
            ops.pop_back();
            continue;
        }
@@opLoop|        while (!ops.empty() && ops.back() != '(' && prec(ops.back()) >= prec(t[0])) applyOp(val, ops);
@@opPush|        ops.push_back(t[0]);
    }
@@endLoop|    while (!ops.empty()) applyOp(val, ops);
@@out|    cout << val.back() << "\\n";
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

def prec(op):
    return 2 if op == '*' else 1

def applyOp(val, ops):
    b = val.pop()
    a = val.pop()
    op = ops.pop()
    val.append(a + b if op == '+' else a - b if op == '-' else a * b)

toks = sys.stdin.read().split()
val, ops = [], []
@@loop|for t in toks:
@@num|    if t[0].isdigit():
        val.append(int(t))
        continue
@@open|    if t == '(':
        ops.append('(')
        continue
@@close|    if t == ')':
@@closeLoop|        while ops[-1] != '(':
            applyOp(val, ops)
        ops.pop()
        continue
@@opLoop|    while ops and ops[-1] != '(' and prec(ops[-1]) >= prec(t):
        applyOp(val, ops)
@@opPush|    ops.append(t)
@@endLoop|while ops:
    applyOp(val, ops)
@@out|print(val[-1])
`
  },
  presets: [
    { label: '括号改变优先级', stdin: '3 + 4 * ( 2 - 1 )\n', expected: '7' },
    { label: '双重括号与连乘', stdin: '( 8 - 2 * 3 ) * ( 4 + 1 )\n', expected: '10' },
    { label: '左结合与负中间值', stdin: '10 - 2 - 3 * 4 + 5\n', expected: '1' }
  ],
  run(stdin) {
    const t = new Tracer()
    const toks = stdin.trim().split(/\s+/).filter(Boolean)
    const val: number[] = []
    const ops: string[] = []
    let tokenIdx = -1
    let lastCalc = ''
    const prec = (op: string) => (op === '*' ? 2 : 1)
    const applyOnce = () => {
      const b = val.pop() as number
      const a = val.pop() as number
      const op = ops.pop() as string
      const r = op === '+' ? a + b : op === '-' ? a - b : a * b
      val.push(r)
      lastCalc = `${a} ${op} ${b} = ${r}`
      return lastCalc
    }

    const views = (tokTone: Tone = 'active') => [
      arr('表达式 token 流', toks.map((tk, idx) => cell(tk, idx === tokenIdx ? tokTone : idx < tokenIdx ? 'muted' : 'normal')), {
        pointers: tokenIdx >= 0 && tokenIdx < toks.length ? [{ label: 'token', at: tokenIdx, tone: 'red' }] : [],
        caption: lastCalc ? `最近结算：${lastCalc}` : '从左到右逐个读取 token'
      }),
      strip('数值栈 val（栈顶在右）', val.map((v, i) => ({ label: String(v), sub: i === val.length - 1 ? '栈顶' : `第${i + 1}层`, s: i === val.length - 1 ? 'active' as Tone : 'normal' as Tone })), {
        stack: true,
        caption: val.length ? `栈顶值 ${val[val.length - 1]}` : '空栈'
      }),
      strip('运算符栈 ops（栈顶在右）', ops.map((op, i) => ({ label: op, sub: op === '(' ? '左括号屏障' : `优先级${prec(op)}`, s: i === ops.length - 1 ? 'compare' as Tone : 'normal' as Tone })), {
        stack: true,
        caption: `栈顶运算符：${ops.length ? ops[ops.length - 1] : '空'}`
      })
    ]

    t.push('loop', `读入 ${toks.length} 个 token：[${toks.join(' ')}]，初始化数值栈与运算符栈。`, views('normal'), { vars: { tokenCount: toks.length }, phase: '初始化' })

    for (let i = 0; i < toks.length; i++) {
      tokenIdx = i
      const tk = toks[i]
      if (/^\d+$/.test(tk)) {
        val.push(Number(tk))
        t.push('num', `token "${tk}" 是数字，直接压入数值栈，栈顶变为 ${val[val.length - 1]}。`, views(), { vars: { token: tk, valTop: val[val.length - 1] }, phase: '读入数字' })
      } else if (tk === '(') {
        ops.push('(')
        t.push('open', `遇到左括号 "("，压入运算符栈作为屏障，括号内的运算先独立进行。`, views(), { vars: { token: tk, opsTop: '(' }, phase: '左括号' })
      } else if (tk === ')') {
        t.push('close', `遇到右括号 ")"，开始结算括号内部直到遇见匹配的左括号。`, views('window'), { vars: { token: tk }, phase: '右括号' })
        while (ops[ops.length - 1] !== '(') {
          const calc = applyOnce()
          t.push('closeLoop', `括号内结算：${calc}，结果 ${val[val.length - 1]} 压回数值栈。`, views('window'), { vars: { token: tk, calc, valTop: val[val.length - 1] } })
        }
        ops.pop()
        t.push('closeLoop', `弹出配对的左括号 "("，括号表达式求值完成，当前数值栈顶为 ${val[val.length - 1]}。`, views('good'), { vars: { valTop: val[val.length - 1] } })
      } else {
        t.push('opLoop', `遇到运算符 "${tk}"（优先级 ${prec(tk)}），先检查运算符栈顶是否有优先级不低于它的运算符。`, views('compare'), {
          vars: { token: tk, prec: prec(tk), opsTop: ops.length ? ops[ops.length - 1] : '空' },
          phase: '运算符处理'
        })
        while (ops.length && ops[ops.length - 1] !== '(' && prec(ops[ops.length - 1]) >= prec(tk)) {
          const topOp = ops[ops.length - 1]
          const calc = applyOnce()
          t.push('opLoop', `栈顶 "${topOp}" 优先级 ${prec(topOp)} >= ${prec(tk)}，先结算：${calc}。`, views('compare'), {
            vars: { token: tk, calc, valTop: val[val.length - 1] }
          })
        }
        ops.push(tk)
        t.push('opPush', `运算符 "${tk}" 压入运算符栈，当前运算符栈顶为 ${tk}。`, views(), { vars: { token: tk, opsSize: ops.length } })
      }
    }

    while (ops.length) {
      const topOp = ops[ops.length - 1]
      const calc = applyOnce()
      t.push('endLoop', `表达式读完，结算剩余栈顶运算符 "${topOp}"：${calc}。`, views('good'), { vars: { calc, valTop: val[val.length - 1] }, phase: '收尾结算' })
    }

    const result = val[val.length - 1]
    const stdout = String(result)
    return t.done('out', stdout, views('done'), `表达式求值完成，最终结果为 ${stdout}。`)
  }
}

const lruCache: Algorithm = {
  ...catalogItem('lru-cache'),
  idea: 'LRU 需要同时做到“按键 O(1) 找到值”和“快速把刚用过的键挪到最新位置、快速踢掉最久没用的键”。单靠数组或普通链表总有一头要 O(n)，而哈希表 + 双向链表互补：哈希表直接给出节点指针，双向链表在知道节点位置时只需改四个指针就能摘除并插到头部。链表头（MRU）永远是最新使用的节点，链表尾（LRU）就是容量满时该淘汰的牺牲品。',
  pattern: '哈希表定位节点，双向链表排新旧；命中挪到头，淘汰摘尾。',
  invariant: '哈希表 map 的键集合与双向链表中非哨兵节点的键集合完全一致，map.size() <= capacity；从 head->next 到 tail->pre 的顺序严格对应“从最近使用到最久未使用”。',
  pitfalls: [
    'get 命中后不仅要返回值，还必须把该节点移到链表最前端，否则最近使用顺序失真。',
    'put 已存在的键时要更新 value 并移到头部，不能直接当成新节点插入导致键重复。',
    '淘汰超容量时，删除双向链表尾节点的同时必须同步 erase 哈希表里的键，否则哈希表会残留悬空指针。'
  ],
  problems: [
    { title: 'LeetCode 146. LRU 缓存', url: 'https://leetcode.cn/problems/lru-cache/' },
    { title: 'LeetCode 460. LFU 缓存', url: 'https://leetcode.cn/problems/lfu-cache/' },
    { title: 'LeetCode 355. 设计推特', url: 'https://leetcode.cn/problems/design-twitter/' }
  ],
  inputHint: '第一行为容量 capacity；随后每行一条命令："get k" 或 "put k v"（k、v 为整数）。每个 get 输出一行对应值（不存在输出 -1），put 不输出。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

struct Node {
    int k, v;
    Node *pre, *next;
    Node(int k, int v) : k(k), v(v), pre(nullptr), next(nullptr) {}
};

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int cap;
    cin >> cap;
    unordered_map<int, Node*> mp;
    Node *head = new Node(0, 0), *tail = new Node(0, 0);
    head->next = tail; tail->pre = head;
    auto removeNode = [&](Node* x) {
        x->pre->next = x->next; x->next->pre = x->pre;
    };
    auto addFront = [&](Node* x) {
        x->next = head->next; x->pre = head;
        head->next->pre = x; head->next = x;
    };
    string op;
@@cmd|    while (cin >> op) {
        if (op == "get") {
            int k; cin >> k;
@@getCheck|            if (!mp.count(k)) {
@@getMiss|                cout << -1 << "\\n";
                continue;
            }
            Node* x = mp[k];
@@getMove|            removeNode(x); addFront(x);
@@getOut|            cout << x->v << "\\n";
        } else {
            int k, v; cin >> k >> v;
@@putCheck|            if (mp.count(k)) {
@@putUpd|                mp[k]->v = v; removeNode(mp[k]); addFront(mp[k]);
            } else {
@@putNew|                Node* x = new Node(k, v); mp[k] = x; addFront(x);
@@evictCheck|                if ((int)mp.size() > cap) {
@@evict|                    Node* lru = tail->pre; removeNode(lru); mp.erase(lru->k); delete lru;
                }
            }
        }
    }
@@finish|    return 0;
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

class Node:
    def __init__(self, k, v):
        self.k, self.v = k, v
        self.pre = self.next = None

lines = [ln.split() for ln in sys.stdin.read().splitlines() if ln.strip()]
cap = int(lines[0][0])
mp = {}
head, tail = Node(0, 0), Node(0, 0)
head.next, tail.pre = tail, head

def removeNode(x):
    x.pre.next, x.next.pre = x.next, x.pre

def addFront(x):
    x.next, x.pre = head.next, head
    head.next.pre, head.next = x, x

@@cmd|for parts in lines[1:]:
    if parts[0] == 'get':
        k = int(parts[1])
@@getCheck|        if k not in mp:
@@getMiss|            print(-1)
            continue
        x = mp[k]
@@getMove|        removeNode(x)
        addFront(x)
@@getOut|        print(x.v)
    else:
        k, v = int(parts[1]), int(parts[2])
@@putCheck|        if k in mp:
@@putUpd|            mp[k].v = v
            removeNode(mp[k])
            addFront(mp[k])
        else:
@@putNew|            x = Node(k, v)
            mp[k] = x
            addFront(x)
@@evictCheck|            if len(mp) > cap:
@@evict|                lru = tail.pre
                removeNode(lru)
                del mp[lru.k]
@@finish|_ = cap
`
  },
  presets: [
    {
      label: 'LeetCode 经典序列',
      stdin: '2\nput 1 1\nput 2 2\nget 1\nput 3 3\nget 2\nput 4 4\nget 1\nget 3\nget 4\n',
      expected: '1\n-1\n-1\n3\n4'
    },
    {
      label: '容量1与原地更新',
      stdin: '1\nput 5 10\nput 5 20\nget 5\nput 6 30\nget 5\nget 6\n',
      expected: '20\n-1\n30'
    },
    {
      label: '连续命中刷新顺序',
      stdin: '3\nput 1 10\nput 2 20\nput 3 30\nget 1\nget 2\nput 4 40\nget 3\nput 5 50\nget 1\n',
      expected: '10\n20\n-1\n-1'
    }
  ],
  run(stdin) {
    const t = new Tracer()
    const lines = stdin.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    const cap = Number(lines[0].split(/\s+/)[0])
    const order: { k: number; v: number }[] = []
    const outputs: string[] = []
    let highlightK = -1
    let hlTone: Tone = 'active'

    const views = () => {
      const nodes: GraphNodeV[] = order.map((nd, i) => ({
        id: `k${nd.k}`,
        label: `${nd.k}:${nd.v}`,
        sub: `${i === 0 ? 'MRU·' : i === order.length - 1 ? 'LRU·' : ''}位${i + 1}`,
        x: Math.round(110 + i * (580 / Math.max(1, cap - 1 || 1))),
        y: 120,
        s: nd.k === highlightK ? hlTone : 'normal'
      }))
      const edges: GraphEdgeV[] = []
      for (let i = 0; i < order.length - 1; i++) {
        edges.push({ from: `k${order[i].k}`, to: `k${order[i + 1].k}`, label: 'next/pre', directed: false })
      }
      return [
        graph('双向链表（左=最新 MRU，右=最旧 LRU）', nodes, edges, {
          caption: `容量 ${cap}，当前节点数 ${order.length}；相邻节点通过 pre/next 指针相连`
        }),
        strip('哈希表键集合 map.keys()', order.map((nd) => ({ label: String(nd.k), sub: `值${nd.v}`, s: nd.k === highlightK ? hlTone : 'normal' as Tone })), {
          caption: `哈希键与链表节点一一对应；已输出：${outputs.join(', ') || '无'}`
        })
      ]
    }

    t.push('cmd', `初始化容量 capacity=${cap} 的 LRU 缓存，双向链表仅有首尾哨兵，哈希表为空。`, views(), { vars: { cap, size: 0 }, phase: '初始化' })

    for (let li = 1; li < lines.length; li++) {
      const parts = lines[li].split(/\s+/)
      highlightK = -1
      if (parts[0] === 'get') {
        const k = Number(parts[1])
        highlightK = k
        hlTone = 'compare'
        t.push('getCheck', `get ${k}：用哈希表查询键 ${k} 是否存在（当前缓存键：${order.map((x) => x.k).join(', ') || '空'}）。`, views(), {
          vars: { k, size: order.length },
          phase: `get ${k}`
        })
        const idx = order.findIndex((x) => x.k === k)
        if (idx === -1) {
          outputs.push('-1')
          hlTone = 'bad'
          t.push('getMiss', `键 ${k} 不在哈希表中，缓存未命中，输出 -1，链表顺序不变。`, views(), { vars: { k, result: -1 } })
        } else {
          const [nd] = order.splice(idx, 1)
          order.unshift(nd)
          hlTone = 'active'
          t.push('getMove', `键 ${k} 命中（原位置 ${idx + 1}）：把它从原位置摘除并插到链表头部，成为最新使用的 MRU 节点。`, views(), {
            vars: { k, oldPos: idx + 1, val: nd.v }
          })
          outputs.push(String(nd.v))
          hlTone = 'good'
          t.push('getOut', `输出键 ${k} 对应的值 ${nd.v}。`, views(), { vars: { k, result: nd.v } })
        }
      } else {
        const k = Number(parts[1])
        const v = Number(parts[2])
        highlightK = k
        hlTone = 'compare'
        t.push('putCheck', `put ${k} ${v}：先查哈希表判断键 ${k} 是否已存在。`, views(), { vars: { k, v, size: order.length }, phase: `put ${k} ${v}` })
        const idx = order.findIndex((x) => x.k === k)
        if (idx !== -1) {
          order.splice(idx, 1)
          order.unshift({ k, v })
          hlTone = 'active'
          t.push('putUpd', `键 ${k} 已存在：更新值为 ${v}，并移到链表头部成为 MRU（不触发淘汰）。`, views(), { vars: { k, v, oldPos: idx + 1 } })
        } else {
          order.unshift({ k, v })
          hlTone = 'good'
          t.push('putNew', `键 ${k} 不存在：新建节点 (k=${k}, v=${v}) 插入链表头部，并登记进哈希表。`, views(), { vars: { k, v, size: order.length } })
          t.push('evictCheck', `检查容量：当前节点数 ${order.length}，容量上限 ${cap}。`, views(), { vars: { size: order.length, cap } })
          if (order.length > cap) {
            const lru = order[order.length - 1]
            highlightK = lru.k
            hlTone = 'bad'
            t.push('evict', `超出容量：链表尾部 LRU 节点是键 ${lru.k}（值 ${lru.v}），它最久未被使用，从链表摘除并从哈希表删除。`, views(), {
              vars: { evictKey: lru.k, evictVal: lru.v, cap }
            })
            order.pop()
            highlightK = -1
            t.push('evict', `键 ${lru.k} 已完成淘汰，缓存恢复容量 ${order.length}/${cap}。`, views(), { vars: { size: order.length, cap } })
          }
        }
      }
    }

    const stdout = outputs.join('\n')
    return t.done('finish', stdout, views(), `所有命令执行完毕，get 依次输出：${outputs.join('、') || '（无 get 输出）'}。`)
  }
}

const hashTable: Algorithm = {
  ...catalogItem('hash-table'),
  idea: '哈希表把键通过哈希函数 key % M 直接映射到桶下标，理想情况下一步定位。发生冲突时线性探测沿着 (p+1)%M 顺序找下一个位置。删除时不能直接把桶清空（否则会把后面冲突链上的元素“隔断”查不到），而是立一块“墓碑”标记：查询遇到墓碑继续往后走，插入则可以复用第一个墓碑槽位。',
  pattern: '哈希定位起跳点，线性探测找空位；删留墓碑查不断，插见墓碑可落脚。',
  invariant: '每个非空桶（状态1）的键 k 都满足：从 home(k)=k%8 出发沿线性探测序列首次命中空桶（状态0）之前必能遇到它；墓碑（状态2）不算空桶，不会中断查找链。',
  pitfalls: [
    '把已删除桶直接当成 EMPTY 会让落在它后面的同哈希键查找失败，必须用墓碑状态（DEL）与真正空位（EMPTY）区分。',
    '线性探测移动下标必须对桶数取模 (p+1)%M，否则探测到末尾会越界。',
    'put 时遇到已存在的键应更新值而不是重复插入，遇到墓碑要记下第一个墓碑位置以便复用。'
  ],
  problems: [
    { title: 'LeetCode 706. 设计哈希映射', url: 'https://leetcode.cn/problems/design-hashmap/' },
    { title: 'LeetCode 705. 设计哈希集合', url: 'https://leetcode.cn/problems/design-hashset/' },
    { title: 'LeetCode 1. 两数之和', url: 'https://leetcode.cn/problems/two-sum/' }
  ],
  inputHint: '每行一条命令：put k v（插入/更新）、get k（查询）、del k（删除），k、v 为非负整数，桶数固定为 8，哈希函数为 k%8。每个 get 输出一行结果（找不到输出 -1）；全部命令结束后最后一行输出表中非空槽位（按桶号升序，格式 k=v，空格分隔，全空则输出 空）。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    const int M = 8;
    vector<int> st(M, 0), key(M, 0), val(M, 0);
    string op;
@@cmd|    while (cin >> op) {
        int k; cin >> k;
        int h = (k % M + M) % M;
        if (op == "put") {
            int v; cin >> v;
            int p = h, firstDel = -1;
@@putLoop|            while (st[p] != 0) {
@@putHit|                if (st[p] == 1 && key[p] == k) { val[p] = v; break; }
@@putNext|                if (st[p] == 2 && firstDel == -1) firstDel = p;
                p = (p + 1) % M;
            }
@@putIns|            if (st[p] == 0) { int s = firstDel == -1 ? p : firstDel; st[s] = 1; key[s] = k; val[s] = v; }
        } else if (op == "get") {
            int p = h;
@@getLoop|            while (st[p] != 0) {
@@getFound|                if (st[p] == 1 && key[p] == k) break;
                p = (p + 1) % M;
            }
@@getOut|            cout << (st[p] == 1 ? val[p] : -1) << "\\n";
        } else if (op == "del") {
            int p = h;
@@delLoop|            while (st[p] != 0) {
                if (st[p] == 1 && key[p] == k) break;
                p = (p + 1) % M;
            }
@@delDo|            if (st[p] == 1) st[p] = 2;
        }
    }
    string out;
    for (int i = 0; i < M; i++) if (st[i] == 1) {
        if (!out.empty()) out += " ";
        out += to_string(key[i]) + "=" + to_string(val[i]);
    }
@@finish|    cout << (out.empty() ? "空" : out) << "\\n";
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

M = 8
st, key, val = [0] * M, [0] * M, [0] * M
@@cmd|for line in sys.stdin.read().splitlines():
    parts = line.split()
    if not parts:
        continue
    op, k = parts[0], int(parts[1])
    h = (k % M + M) % M
    if op == 'put':
        v = int(parts[2])
        p, firstDel = h, -1
@@putLoop|        while st[p] != 0:
@@putHit|            if st[p] == 1 and key[p] == k:
                val[p] = v
                break
@@putNext|            if st[p] == 2 and firstDel == -1:
                firstDel = p
            p = (p + 1) % M
@@putIns|        if st[p] == 0:
            s = firstDel if firstDel != -1 else p
            st[s], key[s], val[s] = 1, k, v
    elif op == 'get':
        p = h
@@getLoop|        while st[p] != 0:
@@getFound|            if st[p] == 1 and key[p] == k:
                break
            p = (p + 1) % M
@@getOut|        print(val[p] if st[p] == 1 else -1)
    else:
        p = h
@@delLoop|        while st[p] != 0:
            if st[p] == 1 and key[p] == k:
                break
            p = (p + 1) % M
@@delDo|        if st[p] == 1:
            st[p] = 2
out = ' '.join(f'{key[i]}={val[i]}' for i in range(M) if st[i] == 1)
@@finish|print(out if out else '空')
`
  },
  presets: [
    {
      label: '三次同余碰撞与查询',
      stdin: 'put 10 100\nput 18 200\nput 26 300\nget 18\nget 11\n',
      expected: '200\n-1\n10=100 18=200 26=300'
    },
    {
      label: '墓碑不挡查找且可被复用',
      stdin: 'put 3 30\nput 11 110\nput 19 190\ndel 11\nget 19\nput 27 270\n',
      expected: '190\n3=30 27=270 19=190'
    },
    {
      label: '桶尾环绕到桶首',
      stdin: 'put 7 70\nput 15 150\nput 23 230\nget 23\nget 8\n',
      expected: '230\n-1\n15=150 23=230 7=70'
    }
  ],
  run(stdin) {
    const t = new Tracer()
    const M = 8
    const st = new Array(M).fill(0)
    const key = new Array(M).fill(0)
    const val = new Array(M).fill(0)
    const lines = stdin.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    const outLines: string[] = []

    const views = (p: number, h: number, pTone: Tone = 'compare', caption = '') => {
      const items: Cell[] = Array.from({ length: M }, (_, i) => {
        const s: Tone = i === p ? pTone : st[i] === 2 ? 'muted' : st[i] === 1 ? 'normal' : 'normal'
        const v = st[i] === 1 ? `${key[i]}:${val[i]}` : st[i] === 2 ? '墓碑' : '空'
        const sub = st[i] === 2 ? `原键${key[i]}` : i % 8 === 0 ? `桶${i}` : `桶${i}`
        return cell(v, s, undefined, sub)
      })
      const pointers: { label: string; at: number; tone: 'red' | 'ochre' }[] = []
      if (h >= 0 && h < M) pointers.push({ label: 'h', at: h, tone: 'ochre' })
      if (p >= 0 && p < M) pointers.push({ label: 'p', at: p, tone: 'red' })
      return [
        arr('哈希桶数组（大小 8，h=key%8）', items, { pointers, caption: caption || `指针 p=${p}，起始桶 h=${h}；墓碑不会阻断探测` }),
        strip('get 已输出的结果', outLines.map((s) => ({ label: s, s: s === '-1' ? 'muted' : 'good' })), {
          caption: `已执行 ${outLines.length} 次查询；非空桶数：${st.filter((x) => x === 1).length}`
        })
      ]
    }

    t.push('cmd', '初始化 8 个桶，状态均为 0（空），哈希函数 h = k % 8，线性探测步长 +1（模 8 环绕）。', views(0, 0, 'normal', '所有桶初始为空'), {
      vars: { M, count: 0 },
      phase: '初始化'
    })

    for (const raw of lines) {
      const parts = raw.split(/\s+/)
      const op = parts[0]
      const k = Number(parts[1])
      const h = ((k % M) + M) % M
      if (op === 'put') {
        const v = Number(parts[2])
        let p = h
        let firstDel = -1
        t.push('cmd', `put ${k} ${v}：计算哈希 h = ${k} % 8 = ${h}，从桶 ${h} 开始探测（指针 p=${p}）。`, views(p, h, 'active', `插入 ${k}=${v}`), {
          vars: { k, v, h, p },
          phase: `put ${k}`
        })
        while (st[p] !== 0) {
          if (st[p] === 1 && key[p] === k) {
            val[p] = v
            t.push('putHit', `桶 ${p} 已有相同的键 ${k}，原地更新值为 ${v}，不再向后插入。`, views(p, h, 'good', `更新键 ${k} 的值`), {
              vars: { p, k, v }
            })
            break
          }
          if (st[p] === 2 && firstDel === -1) firstDel = p
          const why = st[p] === 2 ? `桶 ${p} 是墓碑（记下 firstDel=${firstDel}）不能停` : `桶 ${p} 被键 ${key[p]} 占用（冲突！）`
          t.push('putNext', `${why}，指针 p 前移到 (p+1)%8 = ${(p + 1) % M}。`, views(p, h, 'bad', why), {
            vars: { p, nextP: (p + 1) % M, firstDel, k }
          })
          p = (p + 1) % M
        }
        if (st[p] === 0) {
          const target = firstDel !== -1 ? firstDel : p
          st[target] = 1
          key[target] = k
          val[target] = v
          const reason = target !== p ? `复用探测路上第一个墓碑槽位 ${target}（p=${p} 才是真正空位）` : `桶 ${p} 是空位，直接落座`
          t.push('putIns', `插入完成：${reason}，写入 ${k}:${v}（home 桶为 ${h}）。`, views(target, h, 'good', `键 ${k} 落在桶 ${target}`), {
            vars: { k, v, slot: target, firstDel }
          })
        }
      } else if (op === 'get') {
        let p = h
        t.push('getLoop', `get ${k}：起始桶 h=${h}（p=${p}），沿冲突链向后查找直到空桶或命中。`, views(p, h, 'active', `查询键 ${k}`), {
          vars: { k, h, p },
          phase: `get ${k}`
        })
        while (st[p] !== 0) {
          if (st[p] === 1 && key[p] === k) {
            t.push('getFound', `桶 ${p} 找到键 ${k}（值 ${val[p]}），探测命中！`, views(p, h, 'good', `命中桶 ${p}`), {
              vars: { k, p, value: val[p] }
            })
            break
          }
          const reason = st[p] === 2 ? `桶 ${p} 是墓碑，跳过但继续往后探测` : `桶 ${p} 是键 ${key[p]} ≠ ${k}，继续探测`
          p = (p + 1) % M
          t.push('getLoop', `${reason}，移动到 p=${p}。`, views(p, h, st[p] === 0 ? 'normal' : 'compare', `继续寻找键 ${k}`), {
            vars: { k, p }
          })
        }
        const found = st[p] === 1
        const result = found ? val[p] : -1
        outLines.push(String(result))
        t.push('getOut', found ? `get ${k} 成功，输出值 ${result}。` : `探测到空桶 ${p}（状态 EMPTY），说明键 ${k} 不在表中，输出 -1。`, views(p, h, found ? 'good' : 'muted', `get ${k} → ${result}`), {
          vars: { k, result, p }
        })
      } else {
        let p = h
        t.push('delLoop', `del ${k}：从 home 桶 h=${h} 开始沿探测链查找要删除的键。`, views(p, h, 'active', `删除键 ${k}`), {
          vars: { k, h, p },
          phase: `del ${k}`
        })
        while (st[p] !== 0) {
          if (st[p] === 1 && key[p] === k) break
          p = (p + 1) % M
          t.push('delLoop', `桶 ${(p - 1 + M) % M} 未命中目标键 ${k}，继续检查桶 ${p}。`, views(p, h, 'compare'), { vars: { k, p } })
        }
        if (st[p] === 1) {
          st[p] = 2
          t.push('delDo', `找到键 ${k} 位于桶 ${p}：将其标记为墓碑（状态 2）而非清空，保护后面的冲突链不断裂。`, views(p, h, 'bad', `桶 ${p} 变为墓碑`), {
            vars: { k, p, state: 2 }
          })
        } else {
          t.push('delDo', `未找到键 ${k}（遇到空桶 ${p}），无需删除。`, views(p, h, 'muted'), { vars: { k, p } })
        }
      }
    }

    const entries: string[] = []
    for (let i = 0; i < M; i++) if (st[i] === 1) entries.push(`${key[i]}=${val[i]}`)
    const finalLine = entries.length ? entries.join(' ') : '空'
    const stdout = [...outLines, finalLine].join('\n')
    return t.done('finish', stdout, views(0, 0, 'normal', `最终非空桶：${finalLine}`), `全部命令执行完毕，最终哈希表为 [${finalLine}]。`)
  }
}

function heapPos(index1: number) {
  const d = Math.floor(Math.log2(index1))
  const pos = index1 - Math.pow(2, d)
  const width = Math.pow(2, d)
  return { x: Math.round(90 + ((pos + 0.5) * 620) / width), y: 40 + d * 74 }
}

const heapOps: Algorithm = {
  ...catalogItem('heap-operations'),
  idea: '二叉堆用一维数组存完全二叉树：下标 i（从 1 开始）的左孩子是 2i、右孩子是 2i+1，父节点是 floor(i/2)。新元素先放到数组末尾再“上浮”——只要比父节点小就交换；弹走堆顶后把末尾元素补到根位置再“下沉”——和较小的那个孩子交换，直到不比孩子大为止。每次调整最多沿树高走一层，所以都是 O(log n)。',
  pattern: '插入末尾往上浮，弹出堆顶末尾补位往下沉；比较永远挑更小。',
  invariant: '任意时刻数组 h[1..size] 对应的小顶堆满足：对所有 i>1 都有 h[floor(i/2)] <= h[i]（父节点不大于任一孩子），且它是一棵完全二叉树（底层从左到右连续填满）。',
  pitfalls: [
    '0 基与 1 基下标的父子公式不同（0 基父节点是 (i-1)/2、孩子是 2i+1 与 2i+2），混用会找错父亲。',
    '下沉时如果右孩子比左孩子更小，必须选较小的那个孩子交换，否则会和较大的孩子换完后仍违反堆序。',
    '删除堆顶后忘了移除末尾重复元素（pop_back），会导致堆的大小多算一个。'
  ],
  problems: [
    { title: 'LeetCode 215. 数组中的第K个最大元素', url: 'https://leetcode.cn/problems/kth-largest-element-in-an-array/' },
    { title: 'LeetCode 703. 数据流中的第 K 大元素', url: 'https://leetcode.cn/problems/kth-largest-element-in-a-stream/' },
    { title: 'LeetCode 912. 排序数组', url: 'https://leetcode.cn/problems/sort-an-array/' }
  ],
  inputHint: '第一行整数 n；第二行 n 个整数（初始依次 push 建小顶堆，n 可为 0）。随后每行一条命令：push x 或 pop。每个 pop 输出一行弹出的堆顶最小值（堆空时输出 -1）。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

vector<int> h(1, 0);

void siftUp(int i) {
@@upCmp|    while (i > 1 && h[i / 2] > h[i]) {
@@upSwap|        swap(h[i / 2], h[i]);
        i /= 2;
    }
}

void siftDown(int i) {
    int n = (int)h.size() - 1;
@@downLoop|    while (2 * i <= n) {
        int c = 2 * i;
        if (c + 1 <= n && h[c + 1] < h[c]) c++;
@@downCmp|        if (h[i] <= h[c]) break;
@@downSwap|        swap(h[i], h[c]);
        i = c;
    }
}

void pushVal(int x) {
@@push|    h.push_back(x);
    siftUp((int)h.size() - 1);
}

int popTop() {
    if (h.size() == 1) return -1;
@@popTopVal|    int top = h[1];
@@popMove|    h[1] = h.back(); h.pop_back();
    if (h.size() > 1) siftDown(1);
    return top;
}

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int n; cin >> n;
@@init|    for (int i = 0; i < n; i++) { int x; cin >> x; pushVal(x); }
    string cmd;
@@cmd|    while (cin >> cmd) {
        if (cmd == "push") { int x; cin >> x; pushVal(x); }
@@popOut|        else { int v = popTop(); cout << v << "\\n"; }
    }
@@finish|    return 0;
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

h = [0]

def siftUp(i):
@@upCmp|    while i > 1 and h[i // 2] > h[i]:
@@upSwap|        h[i // 2], h[i] = h[i], h[i // 2]
        i //= 2

def siftDown(i):
    n = len(h) - 1
@@downLoop|    while 2 * i <= n:
        c = 2 * i
        if c + 1 <= n and h[c + 1] < h[c]:
            c += 1
@@downCmp|        if h[i] <= h[c]:
            break
@@downSwap|        h[i], h[c] = h[c], h[i]
        i = c

def pushVal(x):
@@push|    h.append(x)
    siftUp(len(h) - 1)

def popTop():
    if len(h) == 1:
        return -1
@@popTopVal|    top = h[1]
@@popMove|    h[1] = h[-1]
    h.pop()
    if len(h) > 1:
        siftDown(1)
    return top

toks = sys.stdin.read().split()
n = int(toks[0])
vals = list(map(int, toks[1:1 + n]))
@@init|for x in vals:
    pushVal(x)
cmds, j = [], 1 + n
while j < len(toks):
    if toks[j] == 'push':
        cmds.append(('push', int(toks[j + 1])))
        j += 2
    else:
        cmds.append(('pop', 0))
        j += 1
@@cmd|for op, arg in cmds:
    if op == 'push':
        pushVal(arg)
@@popOut|    else:
        print(popTop())
@@finish|_ = h
`
  },
  presets: [
    { label: '建堆与交错弹出压入', stdin: '5\n4 6 8 2 7\npop\npop\npush 0\npop\n', expected: '2\n4\n0' },
    { label: '重复值与负数', stdin: '6\n5 -1 5 -3 0 -1\npop\npop\npop\n', expected: '-3\n-1\n-1' },
    { label: '等值连续上浮下沉', stdin: '3\n10 20 30\npush 5\npush 5\npop\npop\n', expected: '5\n5' }
  ],
  run(stdin) {
    const t = new Tracer()
    const lines = stdin.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    const n = Number(lines[0].split(/\s+/)[0])
    const initVals = (lines[1] ?? '').split(/\s+/).filter(Boolean).map(Number).slice(0, n)
    const cmds = lines.slice(2).map((l) => l.split(/\s+/))
    const maxSize = Math.max(3, initVals.length + cmds.filter((c) => c[0] === 'push').length)
    const h: number[] = [0]
    const popped: string[] = []
    let hl: Record<number, Tone> = {}

    const views = (caption = '') => {
      const size = h.length - 1
      const nodes: TreeNodeV[] = []
      const edges: TreeEdgeV[] = []
      for (let i = 1; i <= maxSize; i++) {
        const pos = heapPos(i)
        if (i <= size) {
          nodes.push({ id: String(i), v: h[i], sub: `下标${i}`, s: hl[i] ?? 'normal', ...pos })
          if (i >= 2) edges.push({ from: String(i >> 1), to: String(i), s: hl[i] === 'compare' ? 'compare' : hl[i] === 'good' ? 'good' : 'normal' })
        } else {
          nodes.push({ id: String(i), v: '·', s: 'hidden', ...pos })
          if (i >= 2) edges.push({ from: String(i >> 1), to: String(i), s: 'hidden' })
        }
      }
      return [
        tree('小顶堆树形结构（节点副标为数组下标）', nodes, edges, caption || '父节点值 <= 孩子值（小顶堆性质）'),
        arr('底层数组 h（1 基下标，0 号位为哨兵）', h.map((v, i) => cell(i === 0 ? '哨' : v, i === 0 ? 'muted' : hl[i] ?? 'normal', undefined, i === 0 ? '0' : `i=${i}`)), {
          caption: `堆大小 size=${size}；左孩子 2i，右孩子 2i+1，父节点 floor(i/2)`
        })
      ]
    }

    const pushSim = (x: number, phase: string) => {
      h.push(x)
      hl = { [h.length - 1]: 'active' }
      t.push('push', `元素 ${x} 追加到数组末尾（下标 ${h.length - 1}），准备上浮。`, views(), { vars: { x, i: h.length - 1, size: h.length - 1 }, phase })
      let i = h.length - 1
      while (i > 1 && h[Math.floor(i / 2)] > h[i]) {
        const p = Math.floor(i / 2)
        hl = { [i]: 'compare', [p]: 'compare' }
        t.push('upCmp', `上浮比较：h[${p}]=${h[p]} > h[${i}]=${h[i]}，子比父小，违反小顶堆性质，需要交换。`, views(), {
          vars: { i, parent: p, childVal: h[i], parentVal: h[p] }
        })
        const tmp = h[p]; h[p] = h[i]; h[i] = tmp
        hl = { [i]: 'done', [p]: 'active' }
        t.push('upSwap', `交换 h[${p}] 与 h[${i}]，${x} 上浮到位置 ${p}。`, views(), { vars: { i: p, x } })
        i = Math.floor(i / 2)
      }
      const p = Math.floor(i / 2)
      t.push('upCmp', i === 1 ? `已上浮到根节点（i=1），没有父节点，停止上浮。` : `父节点 h[${p}]=${h[p]} <= h[${i}]=${h[i]}，满足堆序，停止上浮。`, views(), {
        vars: { stopI: i, size: h.length - 1 }
      })
      hl = {}
    }

    const popSim = (): number => {
      if (h.length === 1) return -1
      const top = h[1]
      h[1] = h[h.length - 1]
      h.pop()
      hl = { 1: 'active' }
      t.push('popMove', `保存原堆顶 ${top} 待返回，把末尾元素 ${h[1]} 移到根位置并删去末尾，准备下沉。`, views(), {
        vars: { top, movedVal: h[1] ?? 0, size: h.length - 1 },
        phase: '下沉调整'
      })
      if (h.length > 1) {
        let i = 1
        const size = h.length - 1
        while (2 * i <= size) {
          const l = 2 * i
          const r = 2 * i + 1
          const c = r <= size && h[r] < h[l] ? r : l
          hl = { [i]: 'active', [l]: 'compare', ...(r <= size ? { [r]: 'compare' } : {}), [c]: 'good' }
          t.push('downCmp', `位置 ${i} 的值 ${h[i]} 与孩子比较：左孩子 h[${l}]=${h[l]}${r <= size ? `，右孩子 h[${r}]=${h[r]}` : '（无右孩子）'}，较小孩子在位置 ${c}（值 ${h[c]}）。`, views(), {
            vars: { i, child: c, curVal: h[i], childVal: h[c] }
          })
          if (h[i] <= h[c]) {
            t.push('downCmp', `h[${i}]=${h[i]} <= 较小孩子值 ${h[c]}，已满足堆序，停止下沉。`, views(), { vars: { stopI: i } })
            break
          }
          const tmp = h[i]; h[i] = h[c]; h[c] = tmp
          hl = { [i]: 'done', [c]: 'active' }
          t.push('downSwap', `交换位置 ${i} 与位置 ${c}，较小值 ${h[i]} 上移，元素继续下沉到位置 ${c}。`, views(), { vars: { from: i, to: c } })
          i = c
        }
      }
      return top
    }

    t.push('init', `读入 n=${n} 个初始值 [${initVals.join(', ')}]，数组从 1 号下标开始存堆，依次执行插入上浮建堆。`, views(), {
      vars: { n, size: 0 },
      phase: '初始化建堆'
    })
    for (const x of initVals) pushSim(x, '初始建堆 push')

    for (const parts of cmds) {
      if (parts[0] === 'push') {
        const x = Number(parts[1])
        t.push('cmd', `收到命令 push ${x}。`, views(), { vars: { x, size: h.length - 1 }, phase: `push ${x}` })
        pushSim(x, `push ${x}`)
      } else {
        t.push('cmd', `收到命令 pop：准备弹出当前小顶堆堆顶（最小值 ${h.length > 1 ? h[1] : '堆空'}）。`, views(), { vars: { top: h.length > 1 ? h[1] : -1 }, phase: 'pop' })
        const v = popSim()
        popped.push(String(v))
        t.push('popOut', `输出本次弹出的最小值 ${v}。`, views(`本次弹出 ${v}`), { vars: { result: v, size: h.length - 1 } })
      }
    }
    hl = {}
    const stdout = popped.join('\n')
    return t.done('finish', stdout, views('所有命令执行完毕'), `全部命令完成，pop 依次弹出：${popped.join('、') || '（无）'}。`)
  }
}

function miniHeapPos(index1: number) {
  const d = Math.floor(Math.log2(index1))
  const pos = index1 - Math.pow(2, d)
  return { x: Math.round(110 + ((pos + 0.5) * 580) / Math.pow(2, d)), y: 38 + d * 76 }
}

const topKStream: Algorithm = {
  ...catalogItem('top-k-stream'),
  idea: '找数据流里最大的 k 个元素，不必把全部数据存下来排序，只需维护一个大小最多为 k 的小顶堆。小顶堆的堆顶是当前“入选前 k 名里最弱的那一个”（门槛）。每来一个新元素就丢进堆里，一旦超过 k 个就把最弱的堆顶踢掉，留下的始终是迄今为止最大的 k 个值，因此堆顶就是当前第 k 大。',
  pattern: '小顶堆守门员：攒满 k 个后，见新入旧、谁小谁走，堆顶即第 k 大。',
  invariant: '任意时刻小顶堆 h 的大小不超过 k，且 h 中元素恰好是已读入数据流中最大的 min(已读个数, k) 个元素；当已读个数 >= k 时，h[0]（堆顶最小值）等于全局第 k 大元素。',
  pitfalls: [
    '维护第 k 大要用小顶堆而不是大顶堆：大顶堆堆顶是最大的元素，无法快速淘汰前 k 名中最小的值。',
    '新元素入堆后必须先判断堆大小超过 k 再弹出堆顶，顺序颠倒会误删新入堆的元素或保留旧门槛。',
    '数据流元素个数还没达到 k 时堆顶不是第 k 大，只有攒满 k 个后才能输出有效门槛。'
  ],
  problems: [
    { title: 'LeetCode 703. 数据流中的第 K 大元素', url: 'https://leetcode.cn/problems/kth-largest-element-in-a-stream/' },
    { title: 'LeetCode 347. 前 K 个高频元素', url: 'https://leetcode.cn/problems/top-k-frequent-elements/' },
    { title: 'LeetCode 215. 数组中的第K个最大元素', url: 'https://leetcode.cn/problems/kth-largest-element-in-an-array/' }
  ],
  inputHint: '第一行两个整数 n 和 k（1<=k<=n）；第二行 n 个整数作为数据流（空格分隔）。每当已读入元素个数达到 k 后，输出当前第 k 大的值（小顶堆堆顶），所有结果在一行内用空格分隔输出。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    int n, k;
    cin >> n >> k;
    priority_queue<int, vector<int>, greater<int>> pq;
    vector<int> res;
    int x;
@@loop|    for (int i = 0; i < n; i++) {
@@push|        cin >> x;
        pq.push(x);
@@evict|        if ((int)pq.size() > k) pq.pop();
@@report|        if ((int)pq.size() == k) res.push_back(pq.top());
    }
@@out|    for (int i = 0; i < (int)res.size(); i++) cout << res[i] << (i + 1 == (int)res.size() ? '\\n' : ' ');
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')
import heapq

data = sys.stdin.read().split()
n, k = int(data[0]), int(data[1])
a = list(map(int, data[2:2 + n]))
h, res = [], []
@@loop|for i in range(n):
@@push|    x = a[i]
    heapq.heappush(h, x)
@@evict|    if len(h) > k:
        heapq.heappop(h)
@@report|    if len(h) == k:
        res.append(h[0])
@@out|print(' '.join(map(str, res)))
`
  },
  presets: [
    { label: '经典数据流 k=3', stdin: '10 3\n4 5 1 2 9 3 7 8 6 10\n', expected: '1 2 4 4 5 7 7 8' },
    { label: 'k=1 实时最大值', stdin: '6 1\n5 3 8 2 9 4\n', expected: '5 5 8 8 9 9' },
    { label: '负值与重复值 k=2', stdin: '7 2\n-1 -5 -1 0 -3 -2 4\n', expected: '-5 -1 -1 -1 -1 0' }
  ],
  run(stdin) {
    const t = new Tracer()
    const nums = stdin.trim().split(/\s+/).map(Number)
    const n = nums[0]
    const k = nums[1]
    const a = nums.slice(2, 2 + n)
    const h: number[] = []
    const res: number[] = []
    let hl: Record<number, Tone> = {}

    const siftPush = (x: number) => {
      h.push(x)
      let i = h.length - 1
      while (i > 0) {
        const p = Math.floor((i - 1) / 2)
        if (h[p] <= h[i]) break
        const tmp = h[p]; h[p] = h[i]; h[i] = tmp
        i = p
      }
    }
    const siftPopMin = () => {
      const top = h[0]
      const last = h.pop() as number
      if (h.length > 0) {
        h[0] = last
        let i = 0
        while (2 * i + 1 < h.length) {
          let c = 2 * i + 1
          if (c + 1 < h.length && h[c + 1] < h[c]) c++
          if (h[i] <= h[c]) break
          const tmp = h[i]; h[i] = h[c]; h[c] = tmp
          i = c
        }
      }
      return top
    }

    const views = (i: number, caption = '') => {
      const nodes: TreeNodeV[] = []
      const edges: TreeEdgeV[] = []
      for (let idx = 0; idx < k; idx++) {
        const pos = miniHeapPos(idx + 1)
        if (idx < h.length) {
          nodes.push({ id: `h${idx}`, v: h[idx], sub: idx === 0 ? '堆顶·门槛' : `位${idx}`, s: hl[idx] ?? (idx === 0 ? 'active' : 'normal'), ...pos })
          if (idx >= 1) edges.push({ from: `h${Math.floor((idx - 1) / 2)}`, to: `h${idx}` })
        } else {
          nodes.push({ id: `h${idx}`, v: '·', sub: '空位', s: 'muted', ...pos })
          if (idx >= 1) edges.push({ from: `h${Math.floor((idx - 1) / 2)}`, to: `h${idx}`, s: 'muted' })
        }
      }
      return [
        arr(`数据流（k=${k}）`, a.map((v, idx) => cell(v, idx === i ? 'active' : idx < i ? 'done' : 'muted', undefined, `第${idx + 1}个`)), {
          pointers: i >= 0 && i < n ? [{ label: 'now', at: i, tone: 'red' }] : [],
          caption: caption || (i >= 0 ? `刚读入第 ${i + 1} 个元素 ${a[i]}` : '数据流尚未读入')
        }),
        tree(`大小不超过 ${k} 的小顶堆（堆顶=当前第 k 大）`, nodes, edges, `堆内元素数 ${h.length}/${k}`),
        strip('已输出的第 k 大结果', res.map((v) => ({ label: String(v), s: 'done' as const })), {
          caption: `共 ${res.length} 个结果；${res.length ? `最新门槛 ${res[res.length - 1]}` : '尚未攒满 k 个元素'}`
        })
      ]
    }

    t.push('loop', `读入 n=${n}、k=${k}，小顶堆为空，容量上限为 ${k}。`, views(-1), { vars: { n, k }, phase: '初始化' })

    for (let i = 0; i < n; i++) {
      const x = a[i]
      siftPush(x)
      hl = { 0: 'good' }
      t.push('push', `读入流元素 ${x} 并压入小顶堆（堆内现有 ${h.length} 个元素）。`, views(i, `刚读入 ${x}，入小顶堆`), { vars: { i, x, heapSize: h.length }, phase: '入堆' })

      if (h.length > k) {
        const evicted = siftPopMin()
        hl = { 0: 'active' }
        t.push('evict', `堆内元素数 ${k + 1} 超过 k=${k}，弹出最小堆顶 ${evicted}（它不可能进入前 ${k} 名）。`, views(i, `淘汰较小值 ${evicted}，保留前 ${k} 大`), {
          vars: { i, evicted, heapSize: h.length }
        })
      } else {
        t.push('evict', `堆大小 ${h.length} <= k=${k}，无需淘汰。`, views(i), { vars: { i, heapSize: h.length } })
      }

      if (h.length === k) {
        const kth = h[0]
        res.push(kth)
        hl = { 0: 'good' }
        t.push('report', `堆已满 k=${k} 个元素，堆顶最小值 ${kth} 就是当前前 ${k} 大里的最小者（即第 ${k} 大），输出 ${kth}。`, views(i, `当前第 ${k} 大 = ${kth}`), {
          vars: { i, kth, count: res.length }
        })
      } else {
        t.push('report', `目前只读入 ${i + 1} 个元素，不足 k=${k}，暂不输出。`, views(i), { vars: { i, heapSize: h.length } })
      }
      hl = {}
    }

    const stdout = res.join(' ')
    return t.done('out', stdout, views(n - 1, '数据流读取完毕'), `数据流处理完毕，依次输出第 ${k} 大：${stdout}。`)
  }
}

const trieAlgo: Algorithm = {
  ...catalogItem('trie'),
  idea: '很多单词共享前缀， Trie 让每个字符对应树的一条边、每个单词占一条从根出发的路径，公共前缀只存一份。查找单词就是顺着字符走这条路：半路没有对应字母边就提前判否；走完全部字符后，search 要求终点带“单词结束”标记，startsWith 则不要求，因为它只关心前缀路径是否存在。',
  pattern: '字符作边、路径作词；insert 铺路打标记，search 查标记、startsWith 只看路通不通。',
  invariant: '树中每条从根到某节点的路径字符串唯一对应该节点；节点带有终止标记 end=true 当且仅当已 insert 过该节点代表的完整字符串（中途路过的节点不算完整单词）。',
  pitfalls: [
    '把前缀存在当成完整单词存在：search 必须额外检查终点 end 标记，而 startsWith 不检查。',
    'insert 遇到已存在的子节点要继续沿该边向下走并复用节点，不能重复新建分叉破坏前缀合并。',
    '查询中遇到不存在的字符边必须立刻停止返回 false（或 0），不能跳过该字符继续走。'
  ],
  problems: [
    { title: 'LeetCode 208. 实现 Trie (前缀树)', url: 'https://leetcode.cn/problems/implement-trie-prefix-tree/' },
    { title: 'LeetCode 211. 添加与搜索单词 - 数据结构设计', url: 'https://leetcode.cn/problems/design-add-and-search-words-data-structure/' },
    { title: 'LeetCode 212. 单词搜索 II', url: 'https://leetcode.cn/problems/word-search-ii/' }
  ],
  inputHint: '每行一条命令：insert word、search word 或 startsWith prefix（word 与 prefix 为非空小写字母串 a-z）。每次 search 或 startsWith 输出一行 1（真）或 0（假），insert 不输出。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    vector<map<char, int>> nxt(1);
    vector<bool> end(1, false);
    string cmd, w;
@@cmd|    while (cin >> cmd >> w) {
        if (cmd == "insert") {
            int p = 0;
@@insLoop|            for (char c : w) {
@@insChk|                if (!nxt[p].count(c)) {
@@insNew|                    nxt.push_back({}); nxt[p][c] = (int)nxt.size() - 1;
                }
@@insStep|                p = nxt[p][c];
            }
@@insEnd|            end[p] = true;
        } else {
            int p = 0;
            bool ok = true;
@@qLoop|            for (char c : w) {
@@qChk|                if (!nxt[p].count(c)) { ok = false; break; }
@@qStep|                p = nxt[p][c];
            }
@@qRes|            if (cmd == "search") cout << (ok && end[p] ? 1 : 0) << "\\n";
@@qPre|            else cout << (ok ? 1 : 0) << "\\n";
        }
    }
@@finish|    return 0;
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

nxt = [{}]
end = [False]
@@cmd|for line in sys.stdin.read().splitlines():
    parts = line.split()
    if not parts:
        continue
    cmd, w = parts[0], parts[1]
    if cmd == 'insert':
        p = 0
@@insLoop|        for c in w:
@@insChk|            if c not in nxt[p]:
@@insNew|                nxt[p][c] = len(nxt)
                nxt.append({})
                end.append(False)
@@insStep|            p = nxt[p][c]
@@insEnd|        end[p] = True
    else:
        p, ok = 0, True
@@qLoop|        for c in w:
@@qChk|            if c not in nxt[p]:
                ok = False
                break
@@qStep|            p = nxt[p][c]
@@qRes|        if cmd == 'search':
            print(1 if ok and end[p] else 0)
@@qPre|        else:
            print(1 if ok else 0)
@@finish|_ = end
`
  },
  presets: [
    {
      label: '经典前缀与完整词区分',
      stdin: 'insert apple\ninsert app\ninsert apricot\nsearch apple\nsearch app\nsearch ap\nstartsWith app\nstartsWith apricotx\n',
      expected: '1\n1\n0\n1\n0'
    },
    {
      label: '兄弟分支与后补插入',
      stdin: 'insert cat\ninsert car\ninsert cart\nstartsWith ca\nsearch car\nsearch cart\nsearch cars\ninsert cars\nsearch cars\n',
      expected: '1\n1\n1\n0\n1'
    },
    {
      label: '单字符词与短前缀',
      stdin: 'insert a\ninsert ab\nsearch a\nsearch b\nstartsWith b\nstartsWith ab\n',
      expected: '1\n0\n0\n1'
    }
  ],
  run(stdin) {
    const t = new Tracer()
    const lines = stdin.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    const cmds = lines.map((l) => l.split(/\s+/))

    // Precompute full trie structure from all inserted words for stable x/y positions.
    interface FNode { prefix: string; ch: string; children: string[]; depth: number }
    const full = new Map<string, FNode>()
    const getFull = (prefix: string, ch: string, depth: number) => {
      if (!full.has(prefix)) full.set(prefix, { prefix, ch, children: [], depth })
      return full.get(prefix)!
    }
    getFull('', '', 0)
    for (const parts of cmds) {
      if (parts[0] !== 'insert') continue
      const w = parts[1]
      let pre = ''
      for (const ch of w) {
        const childPre = pre + ch
        const parentNode = getFull(pre, '', 0)
        if (!parentNode.children.includes(childPre)) parentNode.children.push(childPre)
        getFull(childPre, ch, pre.length + 1)
        pre = childPre
      }
    }
    const positions = new Map<string, { x: number; y: number }>()
    let leafIdx = 0
    const leafCount = (() => {
      let c = 0
      for (const fn of full.values()) if (fn.children.length === 0) c++
      return Math.max(1, c)
    })()
    const layout = (prefix: string): number => {
      const fn = full.get(prefix)!
      let rx: number
      if (!fn.children.length) {
        rx = leafIdx++
      } else {
        const xs = fn.children.map(layout)
        rx = xs.reduce((a, b) => a + b, 0) / xs.length
      }
      positions.set(prefix, {
        x: Math.round(80 + (leafCount === 1 ? 0.5 : rx / (leafCount - 1)) * 640),
        y: 36 + fn.depth * 76
      })
      return rx
    }
    layout('')

    const nxt = new Map<string, Map<string, string>>()
    nxt.set('', new Map())
    const ends = new Set<string>()
    const revealed = new Set<string>([''])
    const pathSet = new Set<string>()
    const outputs: string[] = []
    let pathPrefix = ''
    let curNode = ''
    let curTone: Tone = 'normal'

    const views = (caption = '') => {
      const nodes: TreeNodeV[] = []
      const edges: TreeEdgeV[] = []
      for (const [prefix, fn] of full.entries()) {
        const pos = positions.get(prefix)!
        if (revealed.has(prefix)) {
          nodes.push({
            id: prefix || 'root',
            v: fn.ch || '根',
            sub: ends.has(prefix) ? '词尾★' : fn.depth === 0 ? 'root' : '',
            s: pathSet.has(prefix) ? (prefix === curNode ? curTone : 'path') : 'normal',
            ...pos
          })
        } else {
          nodes.push({ id: prefix || 'root', v: '·', s: 'hidden', ...pos })
        }
        for (const cPre of fn.children) {
          edges.push({
            from: prefix || 'root',
            to: cPre || 'root',
            label: full.get(cPre)!.ch,
            s: !revealed.has(cPre) ? 'hidden' : pathSet.has(cPre) ? 'path' : 'normal'
          })
        }
      }
      const chars = pathPrefix.split('')
      return [
        tree('字典树（虚影=后续插入才会揭示的预排位置节点）', nodes, edges, caption || `已插入终止节点数：${ends.size}`),
        strip('当前字符路径前缀', chars.length ? chars.map((ch, i) => ({ label: ch, sub: `第${i + 1}位`, s: (i === chars.length - 1 ? 'active' : 'path') as Tone })) : [{ label: '根（空前缀）', s: 'muted' }], {
          caption: `当前路径字符串："${pathPrefix || '（根）'}"`
        })
      ]
    }

    t.push('cmd', `预先按所有待插入单词规划 Trie 布局（根节点为空前缀，边标记字符），尚未插入任何单词。`, views(), {
      vars: { plannedNodes: full.size },
      phase: '初始化'
    })

    for (const parts of cmds) {
      const op = parts[0]
      const w = parts[1]
      pathPrefix = ''
      pathSet.clear()
      pathSet.add('')
      curNode = ''
      curTone = 'active'
      t.push('cmd', `处理命令 ${op} ${w}：从根节点出发，逐字符沿边前进。`, views(), { vars: { op, word: w }, phase: `${op} ${w}` })

      if (op === 'insert') {
        let pre = ''
        for (const ch of w) {
          t.push('insLoop', `读取字符 '${ch}'，检查当前前缀 "${pre || '根'}" 是否已有字母 '${ch}' 的边。`, views(), { vars: { ch, prefix: pre } })
          const children = nxt.get(pre)!
          t.push('insChk', children.has(ch) ? `字符 '${ch}' 的边已存在，复用已有子节点，不重复创建。` : `字符 '${ch}' 的边不存在，需要新建一个 Trie 节点。`, views(), {
            vars: { ch, exists: children.has(ch) }
          })
          if (!children.has(ch)) {
            const nextPre = pre + ch
            children.set(ch, nextPre)
            nxt.set(nextPre, new Map())
            revealed.add(nextPre)
            curNode = nextPre
            curTone = 'good'
            pathPrefix = nextPre
            pathSet.add(nextPre)
            t.push('insNew', `新建节点代表前缀 "${nextPre}"（字符 '${ch}'），并连上从 "${pre || '根'}" 到它的边。`, views(`新建节点 '${ch}'`), {
              vars: { ch, newPrefix: nextPre }
            })
          }
          pre = children.get(ch)!
          curNode = pre
          curTone = 'active'
          pathPrefix = pre
          pathSet.clear()
          for (let k = 0; k <= pre.length; k++) pathSet.add(pre.slice(0, k))
          t.push('insStep', `沿边 '${ch}' 前进一步，当前走到前缀 "${pre}"。`, views(), { vars: { ch, p: pre } })
        }
        ends.add(pre)
        curNode = pre
        curTone = 'done'
        t.push('insEnd', `完整单词 "${w}" 的路径终点已到达，把该节点标记为词尾（end=true，显示 ★），insert 不输出。`, views(`单词 "${w}" 插入完成`), {
          vars: { word: w, endsCount: ends.size }
        })
      } else {
        let pre = ''
        let ok = true
        for (const ch of w) {
          t.push('qLoop', `查询 "${w}"：当前位于前缀 "${pre || '根'}"，查找字符 '${ch}' 对应的边。`, views(), { vars: { ch, prefix: pre }, phase: `${op} ${w}` })
          const children = nxt.get(pre)!
          if (!children.has(ch)) {
            ok = false
            curTone = 'bad'
            t.push('qChk', `当前节点没有字母 '${ch}' 的出边，路径提前中断，${op} 结果为假。`, views(`在字符 '${ch}' 处断链`), { vars: { ch, ok: 0 } })
            break
          }
          pre = children.get(ch)!
          curNode = pre
          curTone = 'active'
          pathPrefix = pre
          pathSet.add(pre)
          t.push('qStep', `边 '${ch}' 存在，走到前缀 "${pre}"（该点是否词尾：${ends.has(pre) ? '是' : '否'}）。`, views(), { vars: { ch, prefix: pre } })
        }
        if (op === 'search') {
          const ans = ok && ends.has(pre) ? 1 : 0
          outputs.push(String(ans))
          curTone = ans ? 'good' : 'bad'
          t.push('qRes', `search "${w}"：路径${ok ? '完整走完' : '中途断开'}，终点 "${pre}" ${ends.has(pre) ? '带有' : '不带'}词尾标记，输出 ${ans}。`, views(`search "${w}" → ${ans}`), {
            vars: { word: w, result: ans }
          })
        } else {
          const ans = ok ? 1 : 0
          outputs.push(String(ans))
          curTone = ans ? 'good' : 'bad'
          t.push('qPre', `startsWith "${w}"：只要前缀路径存在即可（不要求终点是完整单词），路径${ok ? '存在' : '中断'}，输出 ${ans}。`, views(`startsWith "${w}" → ${ans}`), {
            vars: { prefix: w, result: ans }
          })
        }
      }
    }

    const stdout = outputs.join('\n')
    pathSet.clear()
    curNode = ''
    pathPrefix = ''
    return t.done('finish', stdout, views('全部命令执行完毕'), `所有字典树命令完成，查询结果依次为：${outputs.join('、') || '无'}。`)
  }
}

const minStack: Algorithm = {
  ...catalogItem('min-stack'),
  idea: '普通栈只能直接看到栈顶元素，但最小值可能被压在更底层。辅助栈与主栈同步进出，并在每一层保存“从栈底压到这一层时的最小值”。压入新数 x 时，新层最小值取 min(上一层最小值, x)；弹出时两栈一起弹，因此任意时刻辅助栈顶就是当前主栈最小值，查询只需 O(1)。',
  pattern: '主栈存真值，辅栈同步存「到此为止的最小值」。',
  invariant: '任意时刻辅助栈 mins 与主栈 stack 长度相等，且对于每一层 k（0 基）都有 mins[k] = min(stack[0..k])。',
  pitfalls: [
    '压入新值 x 时，比较的是 x 与旧的最小值（mins.back()），栈为空时直接以 x 作为最小值。',
    '弹出时两个栈必须一起弹出，否则主辅栈层数错位，后续最小值全部失配。'
  ],
  problems: [
    { title: 'LeetCode 155. 最小栈', url: 'https://leetcode.cn/problems/min-stack/' },
    { title: 'LeetCode 232. 用栈实现队列', url: 'https://leetcode.cn/problems/implement-queue-using-stacks/' }
  ],
  inputHint: '每行一个操作：push x、pop 或 min（保证 pop 与 min 时栈非空）。每个 min 命令输出一行当前最小值。',
  code: {
    cpp: `
#include <bits/stdc++.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

class MinStack {
    vector<int> stk, mins;
public:
@@init|    MinStack() = default;
@@push|    void push(int x) {
@@pushVal|        stk.push_back(x);
@@pushMin|        int m = mins.empty() ? x : min(mins.back(), x);
@@pushSave|        mins.push_back(m);
    }
@@pop|    void pop() {
@@popDo|        stk.pop_back(); mins.pop_back();
    }
@@min|    int getMin() const { return mins.back(); }
};

int main() {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY);
#endif
    MinStack ms;
    string op; int x;
    while (cin >> op) {
        if (op == "push") { cin >> x; ms.push(x); }
        else if (op == "pop") ms.pop();
@@minRet|        else cout << ms.getMin() << "\\n";
    }
}
`,
    py: `
import sys
sys.stdout.reconfigure(newline='\\n')

class MinStack:
    def __init__(self):
@@init|        self.stk, self.mins = [], []

@@push|    def push(self, x):
@@pushVal|        self.stk.append(x)
@@pushMin|        m = x if not self.mins else min(self.mins[-1], x)
@@pushSave|        self.mins.append(m)

@@pop|    def pop(self):
@@popDo|        self.stk.pop(); self.mins.pop()

@@min|    def getMin(self):
@@minRet|        return self.mins[-1]

ms = MinStack()
for line in sys.stdin.read().splitlines():
    parts = line.split()
    if not parts: continue
    if parts[0] == 'push':
        ms.push(int(parts[1]))
    elif parts[0] == 'pop':
        ms.pop()
    else:
        print(ms.getMin())
`
  },
  presets: [
    { label: '经典三次压栈', stdin: 'push 5\npush 3\npush 7\nmin\npop\nmin\n', expected: '3\n3' },
    { label: '含负数与相等最小值', stdin: 'push 0\npush -2\npush -2\nmin\npop\nmin\npop\nmin\n', expected: '-2\n-2\n0' },
    { label: '弹空新最小后再压入', stdin: 'push 2\npush 1\npop\nmin\npush 0\nmin\n', expected: '2\n0' }
  ],
  run(stdin) {
    const t = new Tracer()
    const stack: number[] = []
    const mins: number[] = []
    const lastOutputs: number[] = []
    const snap = (mainTone: Tone = 'normal', minTone: Tone = 'normal') => [
      arr('主栈 stack', stack.map((v, i) => cell(v, i === stack.length - 1 ? mainTone : 'normal', i === stack.length - 1 ? 'TOP' : undefined, `第${i + 1}层`)), {
        caption: '向右压入，栈顶在最右'
      }),
      strip('辅助栈 mins（每层存历史最小）', mins.map((v, i) => ({ label: String(v), sub: `第 ${i + 1} 层`, s: i === mins.length - 1 ? minTone : 'normal' })), {
        caption: `已输出：${lastOutputs.join(', ') || '—'}`
      })
    ]
    t.push('init', '两个栈初始为空；辅助栈与主栈始终保持相同层数。', snap(), { vars: { size: 0 }, phase: '初始化' })

    for (const raw of stdin.trim().split(/\r?\n/)) {
      const parts = raw.trim().split(/\s+/)
      if (!parts[0]) continue
      if (parts[0] === 'push') {
        const x = Number(parts[1])
        t.push('push', `准备压入 ${x}。`, snap('compare'), { vars: { x }, phase: 'push' })
        stack.push(x)
        t.push('pushVal', `${x} 进入主栈。`, snap('active'), { vars: { x } })
        const m = mins.length ? Math.min(mins[mins.length - 1], x) : x
        t.push('pushMin', `旧最小值为 ${mins.length ? mins[mins.length - 1] : '空'}，新层最小值取 min(旧最小, ${x}) = ${m}。`, snap('normal', 'compare'), { vars: { x, m } })
        mins.push(m)
        t.push('pushSave', `辅助栈同步压入 ${m}，第 ${mins.length} 层不变量建立。`, snap('normal', 'good'), { vars: { x, m, size: stack.length } })
      } else if (parts[0] === 'pop') {
        const top = stack[stack.length - 1]
        stack.pop()
        mins.pop()
        t.push('popDo', `主栈弹出 ${top}，辅助栈同步弹掉对应层；新的栈顶最小值是 ${mins[mins.length - 1] ?? '空'}。`, snap('good', 'good'), {
          vars: { popped: top, size: stack.length },
          phase: 'pop'
        })
      } else {
        const m = mins[mins.length - 1]
        lastOutputs.push(m)
        t.push('minRet', `辅助栈顶就是当前最小值 ${m}，直接输出。`, snap('normal', 'active'), { vars: { answer: m }, phase: 'getMin' })
      }
    }
    const stdout = lastOutputs.join('\n')
    return t.done('min', stdout, [
      arr('主栈最终状态', stack.map((v) => cell(v)), { caption: '所有操作执行完毕' }),
      strip('辅助栈最终状态', mins.map((v, i) => ({ label: String(v), s: v === lastOutputs[lastOutputs.length - 1] ? 'good' : 'normal' })), {
        caption: `本次依次输出：${lastOutputs.join(' / ')}`
      })
    ], `所有操作完成，共输出 ${lastOutputs.length} 个最小值：${lastOutputs.join('、') || '无'}。`)
  }
}

export const algorithms: Algorithm[] = [
  monoStack,
  monoQueue,
  exprEval,
  lruCache,
  hashTable,
  heapOps,
  topKStream,
  trieAlgo,
  minStack
]
