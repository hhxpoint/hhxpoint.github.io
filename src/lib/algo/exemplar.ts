import { Tracer, arr, cell, strip } from './builder'
import { catalogItem } from './catalog'
import type { Algorithm, Tone } from './types'

export const minStackExemplar: Algorithm = {
  ...catalogItem('min-stack'),
  idea: '普通栈只能看到栈顶，但最小值可能在更早压入的位置。辅助栈与主栈同步进出，并把“压入当前数之后的最小值”存在对应层，因此任意时刻辅助栈顶就是主栈最小值。',
  pattern: '主栈存真值，辅栈同步存「到此为止的最小值」。',
  invariant: '任意时刻辅助栈长度等于主栈长度，且 mins[k] = min(stack[0..k])。',
  pitfalls: [
    '压入新值 x 时，比较的是 x 与旧的最小值，空栈时直接压 x。',
    '弹出时两个栈必须一起弹，否则上下层对应关系错位。'
  ],
  problems: [
    { title: 'LeetCode 155. 最小栈', url: 'https://leetcode.cn/problems/min-stack/' },
    { title: 'LeetCode 232. 用栈实现队列', url: 'https://leetcode.cn/problems/implement-queue-using-stacks/' }
  ],
  code: {
    cpp: `
#include <bits/stdc++.h>
using namespace std;

class MinStack {
    vector<int> stk, mins;
public:
@@push|    void push(int x) {
@@pushVal|        stk.push_back(x);
@@pushMin|        int m = mins.empty() ? x : min(mins.back(), x);
@@pushSave|        mins.push_back(m);
@@pushEnd|    }
@@pop|    void pop() {
@@popDo|        stk.pop_back(); mins.pop_back();
@@popEnd|    }
@@min|    int getMin() const { return mins.back(); }
};

int main() {
    MinStack ms;
    string op; int x;
    while (cin >> op) {
        if (op == "push") { cin >> x; ms.push(x); }
        else if (op == "pop") ms.pop();
        else cout << ms.getMin() << "\\n";
    }
}
`,
    py: `
import sys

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
  inputHint: '每行一个操作：push x、pop 或 min。',
  presets: [
    { label: '经典三次压栈', stdin: 'push 5\npush 3\npush 7\nmin\npop\nmin\n', expected: '3\n3' },
    { label: '含负数与相等最小值', stdin: 'push 0\npush -2\npush -2\nmin\npop\nmin\npop\nmin\n', expected: '-2\n-2\n0' }
  ],
  run(stdin) {
    const t = new Tracer()
    const stack: number[] = []
    const mins: number[] = []
    const lastOutputs: number[] = []
    const snap = (mainTone: Tone = 'normal', minTone: Tone = 'normal') => [
      arr('主栈 stack', stack.map((v, i) => cell(v, i === stack.length - 1 ? mainTone : 'normal', i === stack.length - 1 ? 'TOP' : undefined)), { caption: '向右压入，栈顶在最右' }),
      strip('辅助栈 mins（每层存历史最小）', mins.map((v, i) => ({ label: String(v), sub: `第 ${i + 1} 层`, s: i === mins.length - 1 ? minTone : 'normal' })), { caption: `已输出：${lastOutputs.join(', ') || '—'}` })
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
        stack.pop(); mins.pop()
        t.push('popDo', `主栈弹出 ${top}，辅助栈同步弹掉对应层；新的栈顶最小值是 ${mins[mins.length - 1] ?? '空'}。`, snap('good', 'good'), { vars: { popped: top, size: stack.length }, phase: 'pop' })
      } else {
        const m = mins[mins.length - 1]
        lastOutputs.push(m)
        t.push('minRet', `辅助栈顶就是当前最小值 ${m}，直接输出。`, snap('normal', 'active'), { vars: { answer: m }, phase: 'getMin' })
      }
    }
    const stdout = lastOutputs.join('\n')
    const lastMin = lastOutputs[lastOutputs.length - 1]
    return t.done('min', stdout, [
      arr('主栈最终状态', stack.map((v) => cell(v)), { caption: '所有操作执行完毕' }),
      strip('辅助栈最终状态', mins.map((v) => ({ label: String(v), s: v === lastMin ? 'good' : 'normal' })), { caption: `本次依次输出：${lastOutputs.join(' / ')}` })
    ], `所有操作完成，共输出 ${lastOutputs.length} 个最小值：${lastOutputs.join('、') || '无'}。`)
  }
}
