import { Tracer, arr, cell, tree, ints, words, fmt } from '../builder'
import { catalogItem } from '../catalog'
import type { Algorithm, ArrayView, Cell, Tone, TreeView, View } from '../types'

function nAndValues(stdin: string): number[] {
  const all = ints(stdin)
  const n = all[0] ?? 0
  return all.slice(1, 1 + n)
}

function nkAndValues(stdin: string): { n: number; k: number; a: number[] } {
  const all = ints(stdin)
  return { n: all[0] ?? 0, k: all[1] ?? 1, a: all.slice(2, 2 + (all[0] ?? 0)) }
}

function printLine(values: readonly number[]): string {
  return values.length ? fmt(values) : ''
}

export const algorithms: Algorithm[] = [
  {
    ...catalogItem('merge-sort'),
    idea: '把区间从中点劈成两半，分别递归排好，再用双指针把两个有序小段合并成有序大段。合并时每次取左右当前最小值写入辅助数组，相等先取左边，因此归并排序是稳定排序。分治的深度是 log n，每层所有合并加起来只做 O(n) 次搬运。',
    pattern: '先分到底，后合有序；相等先左保稳定。',
    invariant: '递归返回时 a[l..r] 已升序且元素多重集不变；合并中 tmp[l..r] 是两段原数据副本，a[l..k-1] 已填入前 k-l 个最小元素。',
    pitfalls: [
      '合并前必须把 a[l..r] 拷入 tmp，否则边写 a 边覆盖尚未比较的左右元素。',
      '取左条件要写全 j>r 或 (i<=mid && tmp[i]<=tmp[j])，漏掉 i<=mid 会越界，用 < 代替 <= 会破坏稳定性。',
      '区间划分用 [l, mid] 与 [mid+1, r]，写成 [mid+1, r] 之外或递归 [l, mid+1] 会导致死循环或漏元素。'
    ],
    problems: [
      { title: 'LeetCode 912. 排序数组', url: 'https://leetcode.cn/problems/sort-an-array/' },
      { title: 'LeetCode 148. 排序链表', url: 'https://leetcode.cn/problems/sort-list/' },
      { title: 'LeetCode 315. 计算右侧小于当前元素的个数', url: 'https://leetcode.cn/problems/count-of-smaller-numbers-after-self/' }
    ],
    inputHint: '第一行整数 n；第二行 n 个整数。输出一行：升序排列、空格分隔的 n 个数。',
    code: {
      cpp: `
#include <bits/stdc++.h>
using namespace std;

void mergeRange(vector<int>& a, vector<int>& tmp, int l, int mid, int r) {
@@copy|    for (int k = l; k <= r; k++) tmp[k] = a[k];
@@init|    int i = l, j = mid + 1;
@@writeLoop|    for (int k = l; k <= r; k++) {
@@pickL|        if (j > r || (i <= mid && tmp[i] <= tmp[j])) {
@@takeL|            a[k] = tmp[i++];
        } else {
@@takeR|            a[k] = tmp[j++];
        }
    }
}

@@sortFn|void mergeSort(vector<int>& a, vector<int>& tmp, int l, int r) {
@@base|    if (l >= r) return;
@@mid|    int mid = l + (r - l) / 2;
@@left|    mergeSort(a, tmp, l, mid);
@@right|    mergeSort(a, tmp, mid + 1, r);
@@mergeCall|    mergeRange(a, tmp, l, mid, r);
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<int> a(n), tmp(n);
    for (int &x : a) scanf("%d", &x);
    mergeSort(a, tmp, 0, n - 1);
    for (int i = 0; i < n; i++) printf("%d%c", a[i], i + 1 < n ? ' ' : '\\n');
    return 0;
}
`,
      py: `
import sys

def merge_range(a, tmp, l, mid, r):
@@copy|    for k in range(l, r + 1):
        tmp[k] = a[k]
@@init|    i, j = l, mid + 1
@@writeLoop|    for k in range(l, r + 1):
@@pickL|        if j > r or (i <= mid and tmp[i] <= tmp[j]):
@@takeL|            a[k] = tmp[i]
            i += 1
        else:
@@takeR|            a[k] = tmp[j]
            j += 1

@@sortFn|def merge_sort(a, tmp, l, r):
@@base|    if l >= r:
        return
@@mid|    mid = l + (r - l) // 2
@@left|    merge_sort(a, tmp, l, mid)
@@right|    merge_sort(a, tmp, mid + 1, r)
@@mergeCall|    merge_range(a, tmp, l, mid, r)

def main():
    data = list(map(int, sys.stdin.read().split()))
    n = data[0] if data else 0
    a = data[1:1 + n]
    tmp = [0] * n
    merge_sort(a, tmp, 0, n - 1)
    print(' '.join(map(str, a)))

if __name__ == '__main__':
    main()
`
    },
    presets: [
      { label: '经典八数乱序', stdin: '8\n5 2 7 1 8 3 6 4\n', expected: '1 2 3 4 5 6 7 8' },
      { label: '含负数与相等元素', stdin: '6\n3 -1 3 0 -5 2\n', expected: '-5 -1 0 2 3 3' },
      { label: '边界全相等小规模', stdin: '4\n2 2 2 2\n', expected: '2 2 2 2' }
    ],
    run(stdin) {
      const t = new Tracer()
      const a = nAndValues(stdin)
      const tmp: (number | null)[] = new Array(a.length).fill(null)
      const merged: [number, number][] = []
      const frames: string[] = []

      const inRanges = (idx: number, ranges: [number, number][]) => ranges.some(([l, r]) => idx >= l && idx <= r)
      const views = (active: [number, number] | null, tones: Record<number, Tone> = {}, pointers: { label: string; at: number; tone?: 'red' | 'ink' | 'olive' | 'ochre' }[] = []): View[] => {
        const states: Record<number, Tone> = { ...tones }
        a.forEach((_, i) => {
          if (inRanges(i, merged) && (!active || i < active[0] || i > active[1])) states[i] = 'done'
        })
        return [
          arr('主数组 a', a, {
            mode: 'box',
            pointers,
            ...(active ? { bracket: [active[0], active[1], `区间 [${active[0]},${active[1]}]`] } : {}),
            caption: '绿色 done 区间已完成本层归并'
          }),
          arr('辅助数组 tmp（只保留已拷入部分）', tmp.map((v) => (v === null ? '·' : v)), { mode: 'box' })
        ]
      }

      t.push('sortFn', `进入归并排序，待排区间 [0, ${a.length - 1}]。`, views([0, a.length - 1]), { phase: '初始化', vars: { n: a.length }, frames: [] })

      const solve = (l: number, r: number) => {
        frames.push(`sort(${l},${r})`)
        t.push('sortFn', `递归进入 sort(${l}, ${r})，处理子数组 [${l}, ${r}]。`, views([l, r]), { phase: '分治递归', vars: { l, r }, frames: [...frames] })
        if (l >= r) {
          t.push('base', `区间 [${l}, ${r}] 只剩 1 个元素 ${a[l]}，天然有序，直接返回。`, views([l, r], { [l]: 'good' }), { phase: '递归基', vars: { l, r, value: a[l] }, frames: [...frames] })
          frames.pop()
          return
        }
        const mid = l + Math.floor((r - l) / 2)
        t.push('mid', `计算中点 mid = ${l} + (${r} - ${l}) / 2 = ${mid}，避免 l+r 溢出。`, views([l, r], {}, [{ label: 'mid', at: mid, tone: 'red' }]), { vars: { l, mid, r }, frames: [...frames] })
        t.push('left', `先递归排好左半段 [${l}, ${mid}]。`, views([l, mid]), { phase: '排左半', vars: { l, mid, r }, frames: [...frames] })
        solve(l, mid)
        t.push('right', `左半 [${l}, ${mid}] 已排好，接着排右半段 [${mid + 1}, ${r}]。`, views([mid + 1, r]), { phase: '排右半', vars: { l, mid: mid + 1, r }, frames: [...frames] })
        solve(mid + 1, r)

        t.push('mergeCall', `左右 [${l}, ${mid}] 与 [${mid + 1}, ${r}] 都有序，开始合并到 [${l}, ${r}]。`, views([l, r]), { phase: '合并区间', vars: { l, mid, r }, frames: [...frames] })
        for (let k = l; k <= r; k++) tmp[k] = a[k]
        t.push('copy', `把 a[${l}..${r}] 拷入 tmp，避免原地覆盖尚未取走的元素。`, [views([l, r])[0], arr('辅助数组 tmp（原段副本）', tmp.map((v, idx) => cell(v === null ? '·' : v, idx >= l && idx <= r ? 'active' : 'muted')))], { phase: '拷入暂存', vars: { l, r } })
        let i = l
        let j = mid + 1
        t.push('init', `左指针 i=${i}，右指针 j=${mid + 1}，两指针各自扫一段有序区间。`, views([l, r], {}, [{ label: 'i', at: i }, { label: 'j', at: j, tone: 'ochre' }]), { vars: { i, j, k: l } })
        for (let k = l; k <= r; k++) {
          const fromLeft = j > r || (i <= mid && (tmp[i] as number) <= (tmp[j] as number))
          const val = fromLeft ? (tmp[i] as number) : (tmp[j] as number)
          t.push('writeLoop', `准备写第 ${k} 格：比较 tmp[i]=${i <= mid ? tmp[i] : '无'} 与 tmp[j]=${j <= r ? tmp[j] : '无'}。`, views([l, r], { [i]: i <= mid ? 'compare' : 'muted', ...(j <= r ? { [j]: 'compare' } : {}) }, [{ label: 'i', at: i <= r ? i : r }, { label: 'j', at: j <= r ? j : r, tone: 'ochre' }]), { phase: '双指针比较', vars: { i, j, k, l, mid, r } })
          t.push('pickL', `判断条件：j>r (${j > r}) 或左候选不大于右候选，本次取${fromLeft ? '左' : '右'}边元素 ${val}。`, views([l, r], { [fromLeft ? i : j]: fromLeft ? 'good' : 'active' }, [{ label: fromLeft ? 'i' : 'j', at: fromLeft ? i : j, tone: 'red' }]), { phase: fromLeft ? '左指针优先' : '右指针移动', vars: { i, j, k, chosen: val } })
          if (fromLeft) {
            a[k] = tmp[i]!
            t.push('takeL', `左候选 tmp[${i}]=${val} 写入 a[${k}]，i 前进到 ${i + 1}。`, views([l, r], { [k]: 'good' }, [{ label: '写回 k', at: k, tone: 'olive' }]), { phase: '写回覆盖', vars: { i: i + 1, j, k, written: val } })
            i++
          } else {
            a[k] = tmp[j]!
            t.push('takeR', `右候选 tmp[${j}]=${val} 写入 a[${k}]，j 前进到 ${j + 1}。`, views([l, r], { [k]: 'good' }, [{ label: '写回 k', at: k, tone: 'olive' }]), { phase: '写回覆盖', vars: { i, j: j + 1, k, written: val } })
            j++
          }
        }
        merged.push([l, r])
        t.push('mergeCall', `区间 [${l}, ${r}] 合并完成：[${a.slice(l, r + 1).join(', ')}]，标记为已归并段。`, views([l, r], Object.fromEntries(Array.from({ length: r - l + 1 }, (_, d) => [l + d, 'done']))), { phase: '归并完成', vars: { l, r }, frames: [...frames] })
        frames.pop()
      }

      solve(0, a.length - 1)
      const stdout = printLine(a)
      return t.done('mergeCall', stdout, [arr('最终有序数组', a.map((v) => cell(v, 'done')), { caption: '全部元素升序' })], `归并排序完成，输出：${stdout}`)
    }
  },

  {
    ...catalogItem('quicksort'),
    idea: '选一个确定性的中间位置元素值作为枢轴 pivot，用左右两个指针同时向内扫描并交换逆序对，把当前区间分成“≤pivot”和“≥pivot”两侧。partition 结束后枢轴值落在正确分界处，再对左右两段递归排序。平均复杂度 O(n log n)，但固定枢轴在极端有序大数据上可能退化到 O(n²)。',
    pattern: '枢轴站中间，左小右大换两边；递归左右各一半。',
    invariant: '每次 partition 循环不变量：a[l..i-1] 中除待交换位置外已扫过，结束后所有下标 ≤j 的元素 ≤pivot，所有下标 ≥i 的元素 ≥pivot，且 i=j+1。',
    pitfalls: [
      '内层扫描 while (a[i] < pivot) i++ 必须限定不越过边界（本题枢轴取自区间内值，保证扫描会停在区间内），自己改写时不要删掉保护。',
      '交换后必须同时 i++、j--，否则遇到等于 pivot 的元素会原地死循环。',
      '递归区间是 [l, j] 与 [i, r]（Hoare 方案），照搬 Lomuto 的 [l, p-1]、[p+1, r] 会漏掉等于枢轴的元素。'
    ],
    problems: [
      { title: 'LeetCode 912. 排序数组', url: 'https://leetcode.cn/problems/sort-an-array/' },
      { title: 'LeetCode 215. 数组中的第K个最大元素', url: 'https://leetcode.cn/problems/kth-largest-element-in-an-array/' },
      { title: 'LeetCode 75. 颜色分类', url: 'https://leetcode.cn/problems/sort-colors/' }
    ],
    inputHint: '第一行整数 n；第二行 n 个整数。输出一行：升序排列、空格分隔的 n 个数。',
    code: {
      cpp: `
#include <bits/stdc++.h>
using namespace std;

@@qs|void quickSort(vector<int>& a, int l, int r) {
@@base|    if (l >= r) return;
@@pivot|    int pivot = a[l + (r - l) / 2];
@@ij|    int i = l, j = r;
@@outer|    while (i <= j) {
@@scanL|        while (a[i] < pivot) i++;
@@scanR|        while (a[j] > pivot) j--;
@@swap|        if (i <= j) {
            swap(a[i], a[j]);
            i++; j--;
        }
    }
@@recL|    if (l <= j) quickSort(a, l, j);
@@recR|    if (i <= r) quickSort(a, i, r);
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<int> a(n);
    for (int &x : a) scanf("%d", &x);
    quickSort(a, 0, n - 1);
    for (int i = 0; i < n; i++) printf("%d%c", a[i], i + 1 < n ? ' ' : '\\n');
    return 0;
}
`,
      py: `
import sys

@@qs|def quick_sort(a, l, r):
@@base|    if l >= r:
        return
@@pivot|    pivot = a[l + (r - l) // 2]
@@ij|    i, j = l, r
@@outer|    while i <= j:
@@scanL|        while a[i] < pivot:
            i += 1
@@scanR|        while a[j] > pivot:
            j -= 1
@@swap|        if i <= j:
            a[i], a[j] = a[j], a[i]
            i += 1
            j -= 1
@@recL|    if l <= j:
        quick_sort(a, l, j)
@@recR|    if i <= r:
        quick_sort(a, i, r)

def main():
    data = list(map(int, sys.stdin.read().split()))
    n = data[0] if data else 0
    a = data[1:1 + n]
    quick_sort(a, 0, n - 1)
    print(' '.join(map(str, a)))

if __name__ == '__main__':
    main()
`
    },
    presets: [
      { label: '经典八数划分', stdin: '8\n6 1 8 3 7 2 5 4\n', expected: '1 2 3 4 5 6 7 8' },
      { label: '重复枢轴值较多', stdin: '7\n4 2 4 1 4 3 2\n', expected: '1 2 2 3 4 4 4' },
      { label: '含负数和逆序小段', stdin: '6\n0 -3 5 -1 2 -3\n', expected: '-3 -3 -1 0 2 5' }
    ],
    run(stdin) {
      const t = new Tracer()
      const a = nAndValues(stdin)
      const frames: string[] = []
      const doneSingletons = new Set<number>()

      const view = (l: number, r: number, extra: Record<number, Tone> = {}, ptrs: { label: string; at: number; tone?: 'red' | 'ink' | 'olive' | 'ochre' }[] = []): View[] => {
        const tones: Record<number, Tone> = {}
        a.forEach((_, idx) => {
          if (doneSingletons.has(idx)) tones[idx] = 'done'
          else if (idx >= l && idx <= r) tones[idx] = 'window'
        })
        Object.assign(tones, extra)
        return [arr('快速排序数组 a', a.map((v, idx) => cell(v, tones[idx] ?? 'normal')), {
          mode: 'bar',
          pointers: ptrs.filter((p) => p.at >= 0 && p.at < a.length),
          bracket: [l, r, `当前递归 [${l},${r}]`],
          caption: '蓝色 window 为当前递归区间，绿色 done 为已收敛的单点'
        })]
      }

      const sort = (l: number, r: number) => {
        frames.push(`sort(${l},${r})`)
        t.push('qs', `进入 quickSort(${l}, ${r})，排序当前子数组。`, view(l, r), { phase: '递归进入', vars: { l, r, stack: frames.length }, frames: [...frames] })
        if (l >= r) {
          doneSingletons.add(l)
          t.push('base', `区间长度 ≤1（下标 ${l}），该位置直接有序。`, view(l, r, { [l]: 'done' }), { phase: '递归基', vars: { l, r }, frames: [...frames] })
          frames.pop()
          return
        }
        const pivot = a[l + Math.floor((r - l) / 2)]
        t.push('pivot', `取中间位置下标 ${l + Math.floor((r - l) / 2)} 的值 pivot=${pivot}（确定性枢轴，不随机）。`, view(l, r, { [l + Math.floor((r - l) / 2)]: 'active' }), { phase: '选枢轴', vars: { l, r, pivot }, frames: [...frames] })
        let i = l
        let j = r
        t.push('ij', `初始化双指针 i=${i}、j=${j}，从区间两端相向扫描。`, view(l, r, { [i]: 'compare', [j]: 'compare' }, [{ label: 'i', at: i }, { label: 'j', at: j, tone: 'ochre' }]), { vars: { l, r, i, j, pivot }, frames: [...frames] })

        while (i <= j) {
          t.push('outer', `检查循环条件 i=${i} ≤ j=${j} 成立，开始新一轮双侧扫描。`, view(l, r, { [i]: 'active', [j]: 'active' }, [{ label: 'i', at: i }, { label: 'j', at: j, tone: 'ochre' }]), { phase: '划分循环', vars: { i, j, pivot, l, r } })
          while (a[i] < pivot) {
            t.push('scanL', `a[i]=${a[i]} < pivot=${pivot}，属于左侧小块，i 右移跳过。`, view(l, r, { [i]: 'muted' }, [{ label: 'i', at: i }]), { phase: '左扫跳过', vars: { i, j, pivot, value: a[i] } })
            i++
          }
          t.push('scanL', `左扫描停在 i=${i}（a[i]=${a[i]} ≥ pivot=${pivot}），找到一个该往右放的元素。`, view(l, r, { [i]: 'compare' }, [{ label: 'i', at: i }]), { phase: '左扫描定位', vars: { i, j, pivot } })
          while (a[j] > pivot) {
            t.push('scanR', `a[j]=${a[j]} > pivot=${pivot}，属于右侧大块，j 左移跳过。`, view(l, r, { [j]: 'muted' }, [{ label: 'j', at: j, tone: 'ochre' }]), { phase: '右扫跳过', vars: { i, j, pivot, value: a[j] } })
            j--
          }
          t.push('scanR', `右扫描停在 j=${j}（a[j]=${a[j]} ≤ pivot=${pivot}），找到一个该往左放的元素。`, view(l, r, { [j]: 'compare' }, [{ label: 'j', at: j, tone: 'ochre' }]), { phase: '右扫描定位', vars: { i, j, pivot } })
          if (i <= j) {
            const vi = a[i]
            const vj = a[j]
            a[i] = vj
            a[j] = vi
            i++
            j--
            t.push('swap', `交换错位元素后 i++、j--：新 i=${i}，新 j=${j}。`, view(l, r, { [i - 1]: 'good', ...(j + 1 !== i - 1 ? { [j + 1]: 'good' } : {}) }, [{ label: 'i', at: Math.min(i, r) }, { label: 'j', at: Math.max(j, l), tone: 'ochre' }]), { phase: '交换并越过分界', vars: { i, j, pivot } })
          } else {
            t.push('swap', `当前 i=${i} > j=${j}，双指针已经交叉，本轮不再交换。`, view(l, r, {}, [{ label: 'i', at: Math.min(i, r) }, { label: 'j', at: Math.max(j, l), tone: 'ochre' }]), { phase: '指针交叉', vars: { i, j, pivot } })
          }
        }
        if (l <= j) {
          t.push('recL', `划分结束，左段为 [${l}, ${j}]，递归处理左段。`, view(l, j), { phase: '递归左段', vars: { l, j, i }, frames: [...frames] })
          sort(l, j)
        } else {
          t.push('recL', `左段区间 [${l}, ${j}] 为空，跳过左递归。`, view(l, r), { phase: '跳过左递归', vars: { l, j }, frames: [...frames] })
        }
        if (i <= r) {
          t.push('recR', `右段为 [${i}, ${r}]，递归处理右段。`, view(i, r), { phase: '递归右段', vars: { i, r, j }, frames: [...frames] })
          sort(i, r)
        } else {
          t.push('recR', `右段区间 [${i}, ${r}] 为空，跳过右递归。`, view(l, r), { phase: '跳过右递归', vars: { i, r }, frames: [...frames] })
        }
        for (let idx = l; idx <= r; idx++) doneSingletons.add(idx)
        frames.pop()
      }

      sort(0, a.length - 1)
      const stdout = printLine(a)
      return t.done('qs', stdout, [arr('快速排序最终结果', a.map((v) => cell(v, 'done')), { mode: 'bar' })], `快速排序完成，输出：${stdout}`)
    }
  },

  {
    ...catalogItem('heapsort'),
    idea: '先把数组原地建成大顶堆：从最后一个非叶子节点开始向前依次下沉，使每棵子树满足父节点不小于孩子。随后反复把堆顶最大值与当前堆尾交换，堆规模减一后再从堆顶下沉修复大顶堆性质。末尾已经换出的绿色后缀就是最终有序区。',
    pattern: '自底向上建大堆，堆顶换尾再下沉。',
    invariant: '每个阶段前：下标 [0, heapSize-1] 内每个父节点 i 都满足 a[i] ≥ a[2i+1]、a[i] ≥ a[2i+2]（孩子存在时）；下标 [heapSize, n-1] 已存放最大的 n-heapSize 个元素且升序。',
    pitfalls: [
      '建堆必须从 n/2-1 倒序到 0，不能从 0 开始下沉；叶子节点无需建堆下沉。',
      'siftDown 要在 [0, heapSize) 内比较孩子，右孩子下标是 2*i+2，必须判断 r < heapSize 再读。',
      '每次交换堆顶与 a[end] 后，调用下沉时传入的堆大小是 end 而不是 end+1，否则刚放好的最大值又被换走。'
    ],
    problems: [
      { title: 'LeetCode 912. 排序数组', url: 'https://leetcode.cn/problems/sort-an-array/' },
      { title: 'LeetCode 215. 数组中的第K个最大元素', url: 'https://leetcode.cn/problems/kth-largest-element-in-an-array/' },
      { title: 'LeetCode 347. 前 K 个高频元素', url: 'https://leetcode.cn/problems/top-k-frequent-elements/' }
    ],
    inputHint: '第一行整数 n（建议 n≥2）；第二行 n 个整数。输出一行：升序排列、空格分隔的 n 个数。',
    code: {
      cpp: `
#include <bits/stdc++.h>
using namespace std;

@@sift|void siftDown(vector<int>& a, int i, int heapSize) {
@@loop|    while (true) {
@@child|        int l = 2 * i + 1, r = 2 * i + 2, best = i;
@@pickL|        if (l < heapSize && a[l] > a[best]) best = l;
@@pickR|        if (r < heapSize && a[r] > a[best]) best = r;
@@stop|        if (best == i) break;
@@down|        swap(a[i], a[best]);
        i = best;
    }
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<int> a(n);
    for (int &x : a) scanf("%d", &x);
@@build|    for (int i = n / 2 - 1; i >= 0; i--) {
@@buildCall|        siftDown(a, i, n);
    }
@@extract|    for (int end = n - 1; end > 0; end--) {
@@swapTop|        swap(a[0], a[end]);
@@repair|        siftDown(a, 0, end);
    }
    for (int i = 0; i < n; i++) printf("%d%c", a[i], i + 1 < n ? ' ' : '\\n');
    return 0;
}
`,
      py: `
import sys

@@sift|def sift_down(a, i, heap_size):
@@loop|    while True:
@@child|        l, r, best = 2 * i + 1, 2 * i + 2, i
@@pickL|        if l < heap_size and a[l] > a[best]:
            best = l
@@pickR|        if r < heap_size and a[r] > a[best]:
            best = r
@@stop|        if best == i:
            break
@@down|        a[i], a[best] = a[best], a[i]
        i = best

def main():
    data = list(map(int, sys.stdin.read().split()))
    n = data[0] if data else 0
    a = data[1:1 + n]
@@build|    for i in range(n // 2 - 1, -1, -1):
@@buildCall|        sift_down(a, i, n)
@@extract|    for end in range(n - 1, 0, -1):
@@swapTop|        a[0], a[end] = a[end], a[0]
@@repair|        sift_down(a, 0, end)
    print(' '.join(map(str, a)))

if __name__ == '__main__':
    main()
`
    },
    presets: [
      { label: '经典八元素建堆与提取', stdin: '8\n4 10 3 5 1 8 7 2\n', expected: '1 2 3 4 5 7 8 10' },
      { label: '含重复值与极值', stdin: '7\n9 3 9 1 5 9 2\n', expected: '1 2 3 5 9 9 9' },
      { label: '近乎逆序小数组', stdin: '6\n-2 0 -5 4 1 4\n', expected: '-5 -2 0 1 4 4' }
    ],
    run(stdin) {
      const t = new Tracer()
      const a = nAndValues(stdin)
      const n = a.length
      let heapSize = n

      const heapTree = (activeIdx: number[], tone: Tone = 'active', caption = ''): TreeView => {
        const nodes = a.map((v, i) => {
          const depth = Math.floor(Math.log2(i + 1))
          const levelStart = (1 << depth) - 1
          const pos = i - levelStart
          const count = 1 << depth
          return {
            id: `n${i}`,
            v,
            sub: `#${i}`,
            x: Math.round(60 + ((pos + 0.5) * 680) / count),
            y: 45 + depth * 78,
            s: (i >= heapSize ? 'done' : activeIdx.includes(i) ? tone : 'normal') as Tone
          }
        })
        const edges = []
        for (let i = 1; i < n; i++) {
          const p = Math.floor((i - 1) / 2)
          edges.push({ from: `n${p}`, to: `n${i}`, s: (i >= heapSize || p >= heapSize ? 'muted' : activeIdx.includes(i) || activeIdx.includes(p) ? tone : 'normal') as Tone })
        }
        return tree(`大顶堆树视图（节点坐标固定按下标 ${heapSize} 有效）`, nodes, edges, caption || `绿色节点为已排好序的末尾后缀（下标 ≥ ${heapSize}）`)
      }

      const view = (activeIdx: number[] = [], tone: Tone = 'active', ptrs: { label: string; at: number; tone?: 'red' | 'ink' | 'olive' | 'ochre' }[] = [], caption?: string): View[] => [
        heapTree(activeIdx, tone, caption),
        arr('原数组（前缀为堆，后缀已排好）', a.map((v, i) => cell(v, i >= heapSize ? 'done' : activeIdx.includes(i) ? tone : 'normal', undefined, `下标${i}`)), {
          pointers: ptrs.filter((p) => p.at >= 0 && p.at < n),
          bracket: [0, Math.max(0, heapSize - 1), `堆范围 [0,${Math.max(0, heapSize - 1)}]`],
          caption: `heapSize = ${heapSize}，done 后缀不再参与交换`
        })
      ]

      t.push('build', `开始自底向上建大顶堆，最后一个非叶子下标是 floor(n/2)-1 = ${Math.floor(n / 2) - 1}。`, view(), { phase: '建堆初始化', vars: { n, heapSize } })

      const siftDown = (start: number, size: number, phaseLabel: string) => {
        let i = start
        t.push('sift', `${phaseLabel}：进入 siftDown(i=${i}, heapSize=${size})，把位置 ${i} 的元素向下调整。`, view([i], 'active'), { phase: phaseLabel, vars: { i, heapSize: size } })
        while (true) {
          t.push('loop', `检查堆顶位置 i=${i}（值 ${a[i]}）在当前有效堆 [0, ${size - 1}] 内继续下沉。`, view([i], 'active'), { phase: phaseLabel, vars: { i, heapSize: size, value: a[i] } })
          const l = 2 * i + 1
          const r = 2 * i + 2
          let best = i
          t.push('child', `计算左右孩子下标 l=2*${i}+1=${l}，r=2*${i}+2=${r}；初始最佳位置 best=i=${i}。`, view([i, ...(l < size ? [l] : []), ...(r < size ? [r] : [])], 'muted'), { vars: { i, l, r, best } })
          t.push('pickL', `左孩子存在且更大？${l < size && a[l] > a[best] ? `是，a[${l}]=${a[l]} > ${a[best]}` : '否或越界'}，best=${l < size && a[l] > a[best] ? l : best}。`, view([i, ...(l < size ? [l] : [])], 'compare', [{ label: 'best', at: l < size && a[l] > a[best] ? l : best }]), { vars: { l, best: l < size && a[l] > a[best] ? l : best } })
          if (l < size && a[l] > a[best]) best = l
          t.push('pickR', `右孩子比较：${r < size && a[r] > a[best] ? `a[${r}]=${a[r]} 更大，改 best=${r}` : `保留 best=${best}（值 ${a[best]}）`}。`, view([i, ...(r < size ? [r] : [])], 'compare', [{ label: 'best', at: best, tone: 'red' }]), { vars: { r, best } })
          if (r < size && a[r] > a[best]) best = r
          t.push('stop', best === i ? `best == i == ${i}，父节点不小于两个孩子，堆性质已恢复，停止下沉。` : `best=${best} ≠ i=${i}，需要与更大孩子交换。`, view([i, best], best === i ? 'good' : 'compare'), { vars: { i, best, heapSize: size } })
          if (best === i) break
          const from = i
          const vi = a[i]
          a[i] = a[best]
          a[best] = vi
          i = best
          t.push('down', `${phaseLabel}下沉交换：交换位置 ${from} 与 ${best} 的元素，继续检查新位置 i=${i}。`, view([i], 'active', [{ label: 'i 新位置', at: i }]), { phase: `${phaseLabel}·下沉交换`, vars: { from, i, best, heapSize: size } })
        }
      }

      for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
        t.push('buildCall', `对子树根 i=${i} 调用下沉（初始值 ${a[i]}），当前堆大小 ${n}。`, view([i], 'active'), { phase: '自底向上建堆', vars: { i, heapSize: n } })
        siftDown(i, n, '建堆下沉')
      }
      t.push('build', '所有非叶子节点处理完毕，数组已满足大顶堆性质，堆顶为全局最大值。', view([0], 'good', [{ label: '堆顶最大值', at: 0, tone: 'red' }]), { phase: '建堆完成', vars: { heapSize: n, top: a[0] } })

      for (let end = n - 1; end > 0; end--) {
        t.push('extract', `开始第 ${n - end} 次提取：当前堆顶 a[0]=${a[0]} 是未排序部分最大值，准备换到堆尾 end=${end}。`, view([0, end], 'compare', [{ label: '堆顶', at: 0 }, { label: 'end', at: end, tone: 'ochre' }]), { phase: '提取阶段', vars: { end, heapSize, top: a[0] } })
        const tmp = a[0]
        a[0] = a[end]
        a[end] = tmp
        heapSize = end
        t.push('swapTop', `交换 a[0] 与 a[${end}]：值 ${a[end]} 落位到下标 ${end}，堆大小缩减为 ${heapSize}。`, view([0, end], 'done'), { phase: '提取·堆顶换尾', vars: { end, heapSize } })
        t.push('repair', `调用 siftDown(0, ${end}) 修复前缀大顶堆（刚换到堆尾的 ${a[end]} 不再参与）。`, view([0], 'active'), { phase: '提取·修复堆', vars: { end, heapSize } })
        siftDown(0, end, '提取修复')
      }
      const stdout = printLine(a)
      return t.done('extract', stdout, [arr('堆排序最终结果', a.map((v) => cell(v, 'done')), { caption: '全部元素升序' })], `堆排序完成，输出：${stdout}`)
    }
  },

  {
    ...catalogItem('counting-sort'),
    idea: '计数排序不比较两个元素的大小，而是直接统计每个整数值出现了多少次。只要值域是有限的非负小整数（本模板固定 0..6），扫描一遍输入累加频次，再按值从小到大把对应次数的值写回结果，就得到升序序列。总时间 O(n+k)，完全绕开基于比较的 O(n log n) 下界。',
    pattern: '见数加一格频次，按值扫频次数几写几。',
    invariant: '计数阶段结束后，对每个值 v∈[0,6]，cnt[v] 恰等于输入中 v 的出现次数；回填阶段写出前 pos 个位置时，每个值 v 已写出的次数不超过 cnt[v] 且总写出数等于 pos。',
    pitfalls: [
      '值域必须非负且上界已知；若有负数需先做偏移映射，否则 cnt[x] 直接越界。',
      '回填循环写多少次取决于 cnt[v] 的原始频次，边写边减 cnt[v] 到 0 后就不能再拿它当原频次用。',
      '若要求稳定（如带附加属性的记录），仅按值重填数字不保稳定性，需要前缀和定位 + 逆序遍历输入。'
    ],
    problems: [
      { title: 'LeetCode 1122. 数组的相对排序', url: 'https://leetcode.cn/problems/relative-sort-array/' },
      { title: 'LeetCode 75. 颜色分类', url: 'https://leetcode.cn/problems/sort-colors/' },
      { title: 'LeetCode 1051. 高度检查器', url: 'https://leetcode.cn/problems/height-checker/' }
    ],
    inputHint: '第一行整数 n；第二行 n 个范围在 0..6 的整数。输出一行：升序排列、空格分隔的 n 个数。',
    code: {
      cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<int> a(n), cnt(7, 0), out(n, -1);
    for (int &x : a) scanf("%d", &x);
@@cntInit|    fill(cnt.begin(), cnt.end(), 0);
@@countLoop|    for (int i = 0; i < n; i++) {
@@freqInc|        cnt[a[i]]++;
    }
    int pos = 0;
@@fillInit|    int value = 0;
@@valLoop|    while (value < 7) {
@@valCheck|        if (cnt[value] == 0) {
@@valNext|            value++;
            continue;
        }
@@writeOne|        out[pos] = value;
        pos++;
        cnt[value]--;
    }
    for (int i = 0; i < n; i++) printf("%d%c", out[i], i + 1 < n ? ' ' : '\\n');
    return 0;
}
`,
      py: `
import sys

data = list(map(int, sys.stdin.read().split()))
n = data[0] if data else 0
a = data[1:1 + n]
cnt = [0] * 7
out = [-1] * n
@@cntInit|cnt = [0] * 7
@@countLoop|for i in range(n):
@@freqInc|    cnt[a[i]] += 1
pos = 0
@@fillInit|value = 0
@@valLoop|while value < 7:
@@valCheck|    if cnt[value] == 0:
@@valNext|        value += 1
        continue
@@writeOne|    out[pos] = value
    pos += 1
    cnt[value] -= 1
print(' '.join(map(str, out)))
`
    },
    presets: [
      { label: '0 到 6 经典分布', stdin: '8\n4 1 6 1 3 6 0 2\n', expected: '0 1 1 2 3 4 6 6' },
      { label: '重复值与边界 0 和 6', stdin: '7\n0 6 0 6 3 3 3\n', expected: '0 0 3 3 3 6 6' },
      { label: '全部集中在同一值', stdin: '6\n2 2 2 2 2 2\n', expected: '2 2 2 2 2 2' }
    ],
    run(stdin) {
      const t = new Tracer()
      const input = nAndValues(stdin)
      const n = input.length
      const cnt = [0, 0, 0, 0, 0, 0, 0]
      const out: (number | string)[] = new Array(n).fill('·')
      let countedIdx = -1

      const views = (activeIn: number, freqTone: Record<number, Tone>, activeOut: number, caption = ''): View[] => [
        arr('输入数组（已统计前缀标绿）', input.map((v, i) => cell(v, i < countedIdx ? 'done' : i === activeIn ? 'active' : 'normal')), {
          ...(activeIn >= 0 && activeIn < n ? { pointers: [{ label: '当前读入', at: activeIn, tone: 'red' as const }] } : {}),
          caption: '值域固定 0..6'
        }),
        arr('频次表 cnt（每格下标即数值）', cnt.map((v, value) => cell(v, freqTone[value] ?? 'normal', undefined, `值=${value}`)), { caption: caption || 'cnt[v] 表示值 v 出现的次数' }),
        arr('输出数组 out（逐步填入）', out.map((v, i) => cell(v, typeof v === 'number' ? (i === activeOut ? 'good' : 'done') : 'muted')), { caption: `已写入 ${out.filter((x) => typeof x === 'number').length} / ${n} 格` })
      ]

      t.push('cntInit', '初始化长度为 7 的频次表 cnt[0..6] 全为 0，覆盖值域 0 到 6。', views(-1, {}, -1), { phase: '初始化', vars: { n, valueRange: '0..6' } })
      for (let i = 0; i < n; i++) {
        countedIdx = i - 1
        t.push('countLoop', `读取第 ${i} 个输入 a[${i}]=${input[i]}，准备给对应值的频次加一。`, views(i, { [input[i]]: 'active' }, -1), { phase: '统计频次', vars: { i, value: input[i] } })
        cnt[input[i]]++
        countedIdx = i
        t.push('freqInc', `值 ${input[i]} 出现次数加 1，cnt[${input[i]}] 变为 ${cnt[input[i]]}。`, views(i, { [input[i]]: 'good' }, -1), { phase: '累加频次', vars: { i, value: input[i], freq: cnt[input[i]] } })
      }

      let pos = 0
      t.push('fillInit', `频次统计结束，令回填游标 value=0，输出位置 pos=0。`, views(-1, {}, -1), { phase: '回填初始化', vars: { value: 0, pos } })
      for (let value = 0; value < 7; value++) {
        t.push('valLoop', `检查数值 v=${value} 的频次 cnt[${value}]=${cnt[value]}。`, views(-1, { [value]: 'active' }, -1), { phase: '按值扫描', vars: { value, freq: cnt[value], pos } })
        while (cnt[value] > 0) {
          t.push('valCheck', `cnt[${value}]=${cnt[value]} > 0，说明值 ${value} 还需再写一个副本。`, views(-1, { [value]: 'active' }, -1), { phase: '检查剩余次数', vars: { value, left: cnt[value], pos } })
          out[pos] = value
          pos++
          cnt[value]--
          t.push('writeOne', `把值 ${value} 写入 out[${pos - 1}]，pos 前进到 ${pos}，cnt[${value}] 减为 ${cnt[value]}。`, views(-1, { [value]: 'good' }, pos - 1), { phase: '逐个写出', vars: { value, pos, remain: cnt[value] } })
        }
        t.push('valNext', `值 ${value} 已全部写完，继续扫描下一个更大的值 ${value + 1}。`, views(-1, { [value]: 'muted' }, -1), { phase: '切换数值', vars: { value: value + 1, pos } })
      }
      const stdout = printLine(out.map(Number))
      return t.done('valLoop', stdout, [
        arr('计数排序最终结果', out.map((v) => cell(v, 'done')), { caption: `值域 0..6 内升序输出：${stdout}` })
      ], `计数排序完成，共写出 ${out.length} 个元素：${stdout}`)
    }
  },

  {
    ...catalogItem('inversion-count'),
    idea: '逆序对是下标 i<j 但 a[i]>a[j] 的元素对。把归并排序稍改一下：左右两段内部各自递归统计，合并两个有序段时，只要右边元素 tmp[j] 被先取走，它就一定小于左边剩下的所有元素 tmp[i..mid]。于是这一次批量加上 mid-i+1 个跨左右逆序对，时间仍是 O(n log n)。',
    pattern: '左小右大不结算，右先出列加一排。',
    invariant: '递归返回时 a[l..r] 已升序，且返回的 cnt 恰好等于 a 原区间内部逆序对数加上本次合并新发现的跨左右逆序对数；对全局累加器 total 而言，每次右侧取出都一次性结算完该元素与左侧剩余元素的所有逆序对。',
    pitfalls: [
      '统计跨段逆序对用右元素触发：右候选严格小于左候选时加 mid-i+1；相等时不算逆序对，所以取左条件用 <=。',
      '左剩余个数是 mid - i + 1（闭区间包含 mid 与 i），写成 mid - i 或 r - j + 1 都会算错批量大小。',
      '长数组逆序对最多 n(n-1)/2，必须用 64 位整数 long long（Python int 自动扩展无此问题）。'
    ],
    problems: [
      { title: 'LeetCode 315. 计算右侧小于当前元素的个数', url: 'https://leetcode.cn/problems/count-of-smaller-numbers-after-self/' },
      { title: 'LeetCode 493. 翻转对', url: 'https://leetcode.cn/problems/reverse-pairs/' },
      { title: 'LeetCode 327. 区间和的个数', url: 'https://leetcode.cn/problems/count-of-range-sum/' }
    ],
    inputHint: '第一行整数 n；第二行 n 个整数。输出一行：原数组的逆序对总数（一个整数）。',
    code: {
      cpp: `
#include <bits/stdc++.h>
using namespace std;
long long total = 0;

@@sortFn|void countSort(vector<int>& a, vector<int>& tmp, int l, int r) {
@@base|    if (l >= r) return;
@@mid|    int mid = l + (r - l) / 2;
@@lcall|    countSort(a, tmp, l, mid);
@@rcall|    countSort(a, tmp, mid + 1, r);
@@mergeStart|    for (int k = l; k <= r; k++) tmp[k] = a[k];
@@init|    int i = l, j = mid + 1;
@@loop|    for (int k = l; k <= r; k++) {
@@pickL|        if (j > r || (i <= mid && tmp[i] <= tmp[j])) {
@@takeL|            a[k] = tmp[i++];
        } else {
@@batch|            total += (mid - i + 1);
            a[k] = tmp[j++];
        }
    }
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<int> a(n), tmp(n);
    for (int &x : a) scanf("%d", &x);
    countSort(a, tmp, 0, n - 1);
    printf("%lld\\n", total);
    return 0;
}
`,
      py: `
import sys

total = 0

@@sortFn|def count_sort(a, tmp, l, r):
    global total
@@base|    if l >= r:
        return
@@mid|    mid = l + (r - l) // 2
@@lcall|    count_sort(a, tmp, l, mid)
@@rcall|    count_sort(a, tmp, mid + 1, r)
@@mergeStart|    for k in range(l, r + 1):
        tmp[k] = a[k]
@@init|    i, j = l, mid + 1
@@loop|    for k in range(l, r + 1):
@@pickL|        if j > r or (i <= mid and tmp[i] <= tmp[j]):
@@takeL|            a[k] = tmp[i]
            i += 1
        else:
@@batch|            total += mid - i + 1
            a[k] = tmp[j]
            j += 1

def main():
    data = list(map(int, sys.stdin.read().split()))
    n = data[0] if data else 0
    a = data[1:1 + n]
    tmp = [0] * n
    count_sort(a, tmp, 0, n - 1)
    print(total)

if __name__ == '__main__':
    main()
`
    },
    presets: [
      { label: '经典乱序多逆序对', stdin: '6\n5 3 4 1 2 6\n', expected: '8' },
      { label: '完全逆序与相等', stdin: '6\n4 4 3 2 1 0\n', expected: '14' },
      { label: '局部已排序含跨段对', stdin: '8\n2 4 6 8 1 3 5 7\n', expected: '10' }
    ],
    run(stdin) {
      const t = new Tracer()
      const a = nAndValues(stdin)
      const tmp: (number | null)[] = new Array(a.length).fill(null)
      const merged: [number, number][] = []
      let total = 0
      const frames: string[] = []

      const views = (active: [number, number] | null, tones: Record<number, Tone> = {}, ptrs: { label: string; at: number; tone?: 'red' | 'ink' | 'olive' | 'ochre' }[] = [], extraCaption = '', highlightTmp: Record<number, Tone> = {}): View[] => {
        const states: Record<number, Tone> = { ...tones }
        a.forEach((_, i) => {
          if (merged.some(([l, r]) => i >= l && i <= r) && (!active || i < active[0] || i > active[1])) states[i] = 'done'
        })
        return [
          arr('当前数组 a', a.map((v, i) => cell(v, states[i] ?? 'normal')), {
            pointers: ptrs,
            ...(active ? { bracket: [active[0], active[1], `归并 [${active[0]},${active[1]}]`] } : {}),
            caption: extraCaption || '绿色 done 为已完成归并区间；红色标记参与跨段统计的左侧剩余元素'
          }),
          arr('辅助暂存 tmp（下标对齐原数组）', tmp.map((v, i) => cell(v === null ? '·' : v, highlightTmp[i] ?? (v === null ? 'muted' : 'normal'))), { caption: '合并时左侧未取走区间用 active 标出' })
        ]
      }

      const solve = (l: number, r: number) => {
        frames.push(`count(${l},${r})`)
        t.push('sortFn', `递归进入 countSort(${l}, ${r})，统计并归并该区间。`, views([l, r]), { phase: '分治递归', vars: { l, r, count: total }, frames: [...frames] })
        if (l >= r) {
          t.push('base', `单元素区间 [${l}, ${r}] 内部没有逆序对，返回。`, views([l, r], { [l]: 'good' }), { phase: '递归基', vars: { l, r, count: total }, frames: [...frames] })
          frames.pop()
          return
        }
        const mid = l + Math.floor((r - l) / 2)
        t.push('mid', `中点 mid=${mid}，原区间拆成 [${l}, ${mid}] 与 [${mid + 1}, ${r}]。`, views([l, r], {}, [{ label: 'mid', at: mid }]), { vars: { l, mid, r, count: total }, frames: [...frames] })
        t.push('lcall', `先统计并排序左半段 [${l}, ${mid}]。`, views([l, mid]), { phase: '左半统计', vars: { l, mid, count: total }, frames: [...frames] })
        solve(l, mid)
        t.push('rcall', `左半完成（累计 count=${total}），再统计并排序右半段 [${mid + 1}, ${r}]。`, views([mid + 1, r]), { phase: '右半统计', vars: { mid, r, count: total }, frames: [...frames] })
        solve(mid + 1, r)

        for (let k = l; k <= r; k++) tmp[k] = a[k]
        t.push('mergeStart', `把 [${l}, ${r}] 拷入 tmp，开始合并两个有序段并统计跨段逆序对。`, views([l, r]), { phase: '合并统计准备', vars: { l, mid, r, count: total } })
        let i = l
        let j = mid + 1
        t.push('init', `i=${i}（左段起点），j=${mid + 1}（右段起点），累计 count=${total}。`, views([l, r], {}, [{ label: 'i', at: i }, { label: 'j', at: j, tone: 'ochre' }]), { vars: { i, j, count: total } })
        for (let k = l; k <= r; k++) {
          const takeLeft = j > r || (i <= mid && (tmp[i] as number) <= (tmp[j] as number))
          const lt = i <= mid ? String(tmp[i]) : '无'
          const rt = j <= r ? String(tmp[j]) : '无'
          t.push('loop', `写位置 k=${k}：比较左候选 tmp[i]=${lt} 与右候选 tmp[j]=${rt}（当前累计 count=${total}）。`, views([l, r], { ...(i <= mid ? { [i]: 'compare' } : {}), ...(j <= r ? { [j]: 'compare' } : {}) }, [{ label: 'i', at: Math.min(i, r) }, { label: 'j', at: Math.min(j, r), tone: 'ochre' }], '', i <= mid ? { [i]: 'compare' } : {}), { phase: '比较候选', vars: { i, j, k, count: total } })
          if (takeLeft) {
            t.push('pickL', j > r ? `右段已取完（j>r），直接取左段剩余元素。` : `左候选 ${tmp[i]} ≤ 右候选 ${tmp[j]}，不构成逆序对，优先取左边。`, views([l, r], { [i]: 'good' }), { phase: '左候选出列', vars: { i, j, count: total } })
            a[k] = tmp[i] as number
            t.push('takeL', `a[${k}] ← ${a[k]}，左指针 i 移到 ${i + 1}，count 保持 ${total}。`, views([l, r], { [k]: 'done' }), { phase: '写回左元素', vars: { i: i + 1, j, k, count: total } })
            i++
          } else {
            const batch = mid - i + 1
            t.push('pickL', `左候选 ${tmp[i]} 大于右候选 ${tmp[j]}（或左侧指针判断后未取左），左元素不能先出列。`, views([l, r], { [i]: 'bad', [j]: 'active' }), { phase: '右候选更小', vars: { i, j, count: total } })
            t.push('batch', `右元素 tmp[j]=${tmp[j]} 比左侧剩余 tmp[${i}..${mid}] 全部更小！这 ${batch} 个左下标都与它组成跨段逆序对，批量加 mid-i+1 = ${mid}-${i}+1 = ${batch}。`, views([l, r], Object.fromEntries(Array.from({ length: Math.max(0, mid - i + 1) }, (_, d) => [i + d, 'bad'])), [{ label: `+${batch}`, at: Math.min(i, r) }], `批量结算：左半剩余下标 ${i}..${mid} 共 ${batch} 个元素都与右元素 ${tmp[j]} 构成逆序对`, Object.fromEntries(Array.from({ length: Math.max(0, mid - i + 1) }, (_, d) => [i + d, 'compare']))), { phase: '跨段批量计数', vars: { i, j, leftRemain: batch, delta: batch, count: total + batch } })
            total += batch
            a[k] = tmp[j] as number
            t.push('takeL', `右元素 ${a[k]} 写入 a[${k}]，j 移到 ${j + 1}，累计 count 更新为 ${total}。`, views([l, r], { [k]: 'done' }), { phase: '写回右元素', vars: { i, j: j + 1, k, count: total } })
            j++
          }
        }
        merged.push([l, r])
        frames.pop()
      }

      solve(0, a.length - 1)
      const stdout = String(total)
      return t.done('sortFn', stdout, [arr('归并后有序数组（仅用于复核）', a.map((v) => cell(v, 'done')), { caption: `原数组逆序对总数 = ${total}` })], `所有递归与跨段合并统计完毕，逆序对总数为 ${total}。`)
    }
  },

  {
    ...catalogItem('quickselect'),
    idea: '快速选择只求第 k 小的数，不需要把全数组排好序。每轮在候选区间 [l,r] 内做一次确定性枢轴（取中点值换到末尾再用 Lomuto 划分）划分，枢轴最终落点 p 就是整个原数组中第 p+1 小的位置。若目标下标 t=k-1 等于 p 就直接收工，否则只钻进包含 t 的那一半区间继续划分。',
    pattern: '划分一次定一个坑，目标在哪边去哪边。',
    invariant: '循环进入时：下标小于 l 的元素都 ≤ a[l..r] 中任何元素，下标大于 r 的元素都 ≥ a[l..r] 中任何元素（即第 t 小元素一定在 a[l..r] 内）；Lomuto 扫描中 a[l..i-1] ≤ pivot 且 a[i..j-1] > pivot。',
    pitfalls: [
      '输出第 k 小（k 从 1 开始数）时内部目标下标是 t=k-1，判断或比较时混用 k 与 t 会差一位。',
      'Lomuto 中循环变量 j 扫到 r-1，最后还要把枢轴 a[r] 换到 a[i]，漏掉最后这次交换枢轴不会归位。',
      '确定性中点枢轴对特殊构造数据仍可能退化到 O(n²)，工程极端场景可用三数取中或随机化（本演示为可复现固定中点）。'
    ],
    problems: [
      { title: 'LeetCode 215. 数组中的第K个最大元素', url: 'https://leetcode.cn/problems/kth-largest-element-in-an-array/' },
      { title: 'LeetCode 973. 最接近原点的 K 个点', url: 'https://leetcode.cn/problems/k-closest-points-to-origin/' },
      { title: 'LeetCode 324. 摆动排序 II', url: 'https://leetcode.cn/problems/wiggle-sort-ii/' }
    ],
    inputHint: '第一行两个整数 n k（n 为数组长度，k 为第几小，从 1 开始）；第二行 n 个整数。输出一行：第 k 小的整数。',
    code: {
      cpp: `
#include <bits/stdc++.h>
using namespace std;

@@qs|int quickSelect(vector<int>& a, int l, int r, int t) {
@@loop|    while (l <= r) {
@@pivot|        int m = l + (r - l) / 2;
        swap(a[m], a[r]);
@@init|        int pivot = a[r], i = l;
@@scan|        for (int j = l; j < r; j++) {
@@take|            if (a[j] <= pivot) {
                swap(a[i], a[j]);
                i++;
            }
        }
@@place|        swap(a[i], a[r]);
@@found|        if (i == t) return a[i];
@@left|        if (t < i) r = i - 1;
        else l = i + 1;
    }
    return -1;
}

int main() {
    int n, k;
    if (scanf("%d %d", &n, &k) != 2) return 0;
    vector<int> a(n);
    for (int &x : a) scanf("%d", &x);
    printf("%d\\n", quickSelect(a, 0, n - 1, k - 1));
    return 0;
}
`,
      py: `
import sys

@@qs|def quick_select(a, l, r, t):
@@loop|    while l <= r:
@@pivot|        m = l + (r - l) // 2
        a[m], a[r] = a[r], a[m]
@@init|        pivot, i = a[r], l
@@scan|        for j in range(l, r):
@@take|            if a[j] <= pivot:
                a[i], a[j] = a[j], a[i]
                i += 1
@@place|        a[i], a[r] = a[r], a[i]
@@found|        if i == t:
            return a[i]
@@left|        if t < i:
            r = i - 1
        else:
            l = i + 1
    return -1

def main():
    data = list(map(int, sys.stdin.read().split()))
    n, k = data[0], data[1]
    a = data[2:2 + n]
    print(quick_select(a, 0, n - 1, k - 1))

if __name__ == '__main__':
    main()
`
    },
    presets: [
      { label: '求第 4 小（1-indexed）', stdin: '8 4\n7 2 9 1 5 3 8 4\n', expected: '4' },
      { label: '含重复值第 6 小', stdin: '7 6\n3 1 3 5 3 2 4\n', expected: '4' },
      { label: '边界最小第 1 小', stdin: '6 1\n9 -2 7 -5 0 4\n', expected: '-5' }
    ],
    run(stdin) {
      const t = new Tracer()
      const { n, k, a } = nkAndValues(stdin)
      const target = k - 1
      const outside = new Set<number>()

      const view = (l: number, r: number, tones: Record<number, Tone> = {}, ptrs: { label: string; at: number; tone?: 'red' | 'ink' | 'olive' | 'ochre' }[] = [], caption = ''): View[] => [
        arr('快速选择候选数组（目标为全局第 k 小）', a.map((v, i) => cell(v, outside.has(i) ? 'muted' : tones[i] ?? 'normal')), {
          pointers: [...ptrs.filter((p) => p.at >= l && p.at <= r && p.at < n), ...(target >= l && target <= r ? [{ label: `目标 k=${k}`, at: target, tone: 'olive' as const }] : [])],
          bracket: [l, r, `候选区间 [${l},${r}]`],
          caption: caption || `1-indexed 第 ${k} 小 = 0-indexed 下标 t=${target}；灰化区间已排除`
        })
      ]

      let l = 0
      let r = n - 1
      t.push('qs', `开始快速选择：n=${n}，k=${k}，内部目标下标 t=k-1=${target}，初始区间 [0, ${n - 1}]。`, view(l, r), { phase: '初始化', vars: { n, k, t: target, l, r } })

      while (l <= r) {
        t.push('loop', `候选区间 [${l}, ${r}] 非空且包含目标下标 ${target}，进入新一轮划分。`, view(l, r), { phase: '减治循环', vars: { l, r, t: target, k } })
        const m = l + Math.floor((r - l) / 2)
        const mv = a[m]
        const rv = a[r]
        a[m] = rv
        a[r] = mv
        t.push('pivot', `取中间下标 m=${m} 的值 ${mv} 作枢轴，先换到右端点 r=${r} 方便 Lomuto 扫描。`, view(l, r, { [r]: 'active', ...(m !== r ? { [m]: 'window' } : {}) }, [{ label: '枢轴暂存', at: r, tone: 'red' }]), { phase: '移动枢轴到末尾', vars: { m, l, r, pivotValue: a[r] } })
        const pivot = a[r]
        let i = l
        t.push('init', `pivot=${pivot}，慢指针 i=${i} 指向下一个应放“≤pivot”的位置。`, view(l, r, { [i]: 'compare', [r]: 'active' }, [{ label: 'i', at: i }, { label: 'r/pivot', at: r, tone: 'red' }]), { vars: { pivot, i, j: l, l, r } })

        for (let j = l; j < r; j++) {
          t.push('scan', `扫描 j=${j}：比较 a[j]=${a[j]} 与 pivot=${pivot}（当前 i=${i}）。`, view(l, r, { [j]: 'compare', ...(i < r ? { [i]: 'active' } : {}), [r]: 'active' }, [{ label: 'j', at: j, tone: 'ochre' }, { label: 'i', at: Math.min(i, r) }]), { phase: 'Lomuto 扫描', vars: { i, j, pivot, l, r } })
          if (a[j] <= pivot) {
            const val = a[j]
            const tmp = a[i]
            a[i] = a[j]
            a[j] = tmp
            i++
            t.push('take', `a[j]=${val} ≤ pivot=${pivot}，与 a[i-1] 交换使前缀保持 ≤pivot，i 增到 ${i}。`, view(l, r, { ...(i - 1 < r ? { [i - 1]: 'good' } : {}) }, [{ label: 'i', at: Math.min(i, r) }, { label: 'j', at: j, tone: 'ochre' }]), { phase: '收拢小元素', vars: { i, j, pivot, moved: val } })
          }
        }

        const before = a[i]
        a[i] = a[r]
        a[r] = before
        t.push('place', `扫描完毕，把枢轴 ${pivot} 换到下标 i=${i}：下标 <${i} 的都 ≤${pivot}，下标 (${i}, ${r}] 的都 >${pivot}。`, view(l, r, { [i]: 'done' }, [{ label: '枢轴落点 p', at: i, tone: 'red' }]), { phase: '枢轴归位', vars: { p: i, pivot, l, r, t: target } })
        t.push('found', `枢轴最终落点 p=${i}，目标下标 t=${target}，${i === target ? '二者相等，枢轴值就是答案！' : '尚不相等，继续缩小候选区间。'}`, view(l, r, { [i]: 'good' }), { phase: '命中判断', vars: { p: i, t: target, k, found: i === target } })
        if (i === target) {
          t.push('found', `第 ${k} 小的数就是 a[${i}] = ${a[i]}，直接返回。`, view(l, r, { [i]: 'good' }), { phase: '返回答案', vars: { k, answer: a[i], t: target } })
          const stdout = String(a[i])
          return t.done('qs', stdout, [arr('已定位目标位置', a.map((v, idx) => cell(v, idx === i ? 'good' : outside.has(idx) || idx >= l ? 'muted' : 'normal')), { caption: `第 ${k} 小 = ${a[i]}（无需全排序）` })], `快速选择命中目标下标 ${i}，第 ${k} 小的值为 ${stdout}。`)
        }
        if (target < i) {
          for (let idx = i; idx <= r; idx++) outside.add(idx)
          r = i - 1
          t.push('left', `目标 t=${target} < 枢轴落点 p=${i}，答案在左半 [${l}, ${i - 1}]，右半（含枢轴）全部排除。`, view(l, r, {}, []), { phase: '收窄到左半', vars: { l, r, t: target, p: i } })
        } else {
          for (let idx = l; idx <= i; idx++) outside.add(idx)
          l = i + 1
          t.push('left', `目标 t=${target} > 枢轴落点 p=${i}，答案在右半 [${i + 1}, ${r}]，左半（含枢轴）全部排除（共用 left 收窄标记）。`, view(l, r), { phase: '收窄到右半', vars: { l, r, t: target, p: i } })
        }
      }
      return t.done('qs', '-1', [arr('数组', a)], '未找到目标')
    }
  },

  {
    ...catalogItem('kmp-search'),
    idea: '朴素匹配失配时主串指针总要倒退重扫，而 KMP 预处理出模式串每个前缀的“最长相等真前后缀长度”表 lps，失配时只让模式串指针 j 跳到 lps[j-1]，主串指针 i 绝不回退。先把 LPS 表建出来，再让文本 i 与模式 j 对齐扫描；每匹配满整个模式串就记录一个起始下标，然后同样用 lps[j-1] 右移模式串，因此能找全所有重叠出现位置。输出为所有匹配起始下标（0-indexed，空格分隔），若无匹配输出 -1。',
    pattern: '主串不回头，模式沿 lps 滑；失配查阶梯，命中也滑移。',
    invariant: '建表时：lps[0..i-1] 已正确填写，len=lps[i-1] 等于模式串前缀 p[0..i-1] 的最长相等真前后缀长度。匹配时：主串位置 i 已对齐模式位置 j，且 text[i-j .. i-1] 与 pattern[0..j-1] 完全相等。',
    pitfalls: [
      'lps[i] 表示“长度 i+1 的前缀”的最长相等真前后缀长度，真前后缀不含整个串本身；求 lps 时初始 i=1、len=0，不是 i=0。',
      'j>0 失配时只做 j=lps[j-1]，主串 i 不能跟着减；只有 j=0 仍失配时才让 i++。',
      '一次完整命中后要把 j 设为 lps[m-1] 而不是直接 j=0 且 i 不动（或随意跳 i），否则会漏掉与前一个匹配重叠的下一次出现。'
    ],
    problems: [
      { title: 'LeetCode 28. 找出字符串中第一个匹配项的下标', url: 'https://leetcode.cn/problems/find-the-index-of-the-first-occurrence-in-a-string/' },
      { title: 'LeetCode 459. 重复的子字符串', url: 'https://leetcode.cn/problems/repeated-substring-pattern/' },
      { title: 'LeetCode 686. 重复叠加字符串匹配', url: 'https://leetcode.cn/problems/repeated-string-match/' }
    ],
    inputHint: '第一行非空文本串 text（不含空格），第二行非空模式串 pattern（不含空格）。输出一行：所有匹配起始下标（0-indexed，空格分隔），无匹配则输出 -1。',
    code: {
      cpp: `
#include <bits/stdc++.h>
using namespace std;

int main() {
    char tbuf[1000005], pbuf[1000005];
    if (scanf("%1000000s %1000000s", tbuf, pbuf) != 2) return 0;
    string text(tbuf), pat(pbuf);
    int n = text.size(), m = pat.size();
    vector<int> lps(m, 0);
    if (m == 0) return 0;
@@lpsInit|    int len = 0, i = 1;
@@lpsLoop|    while (i < m) {
@@lpsEq|        if (pat[i] == pat[len]) {
            lps[i] = len + 1;
            len++;
            i++;
        } else {
@@lpsBack|            if (len > 0) len = lps[len - 1];
            else {
@@lpsZero|                lps[i] = 0;
                i++;
            }
        }
    }

    vector<int> ans;
@@mInit|    i = 0;
    int j = 0;
@@mLoop|    while (i < n) {
@@mCmp|        if (text[i] == pat[j]) {
@@mAdv|            i++; j++;
@@mHit|            if (j == m) {
                ans.push_back(i - m);
                j = lps[m - 1];
            }
        } else {
@@mFall|            if (j > 0) j = lps[j - 1];
            else i++;
        }
    }
    if (ans.empty()) printf("-1\\n");
    else {
        for (size_t k = 0; k < ans.size(); k++) printf("%d%c", ans[k], k + 1 < ans.size() ? ' ' : '\\n');
    }
    return 0;
}
`,
      py: `
import sys

lines = sys.stdin.read().split()
text = lines[0] if len(lines) > 0 else ''
pat = lines[1] if len(lines) > 1 else ''
n, m = len(text), len(pat)
lps = [0] * m
if m > 0:
@@lpsInit|    length, i = 0, 1
@@lpsLoop|    while i < m:
@@lpsEq|        if pat[i] == pat[length]:
            lps[i] = length + 1
            length += 1
            i += 1
        else:
@@lpsBack|            if length > 0:
                length = lps[length - 1]
            else:
@@lpsZero|                lps[i] = 0
                i += 1

    ans = []
@@mInit|    i = 0
    j = 0
@@mLoop|    while i < n:
@@mCmp|        if text[i] == pat[j]:
@@mAdv|            i += 1
            j += 1
@@mHit|            if j == m:
                ans.append(i - m)
                j = lps[m - 1]
        else:
@@mFall|            if j > 0:
                j = lps[j - 1]
            else:
                i += 1
    print(' '.join(map(str, ans)) if ans else '-1')
`
    },
    presets: [
      { label: '多次重叠匹配经典串', stdin: 'ababcababa\nababa\n', expected: '5' },
      { label: '自重叠模式全部命中', stdin: 'ababaababa\naba\n', expected: '0 2 5 7' },
      { label: '始终失配边界输出 -1', stdin: 'aaaaaaaaaaaaaa\naaaab\n', expected: '-1' }
    ],
    run(stdin) {
      const t = new Tracer()
      const ws = words(stdin)
      const text = ws[0] ?? ''
      const pat = ws[1] ?? ''
      const n = text.length
      const m = pat.length
      const lps = new Array(m).fill(0)

      const textView = (activeI: number, matchCount = 0, bad = false, caption = ''): View => arr('主串 text（逐字符下标）', Array.from(text).map((ch, idx) => cell(ch, idx === activeI ? (bad ? 'bad' : 'compare') : idx >= activeI - matchCount && idx < activeI ? 'good' : 'normal', undefined, `${idx}`)), {
        ...(activeI >= 0 && activeI < n ? { pointers: [{ label: 'i（主串指针）', at: activeI, tone: 'red' as const }] } : {}),
        caption: caption || `i = ${activeI}，i 一旦前进就绝不回退`
      })

      const patAlignView = (offset: number, j: number, bad = false, caption = ''): View => {
        const width = n + m
        const cells: Cell[] = []
        for (let idx = 0; idx < width; idx++) {
          const pj = idx - offset
          if (pj < 0 || pj >= m) cells.push(cell('·', 'muted'))
          else cells.push(cell(pat[pj], pj < j ? 'good' : pj === j ? (bad ? 'bad' : 'compare') : 'normal'))
        }
        const ptrAt = Math.max(0, Math.min(width - 1, offset + Math.min(j, m - 1)))
        return arr('模式串 pat（按当前对齐偏移摆放，· 为空白）', cells, {
          pointers: [{ label: `j=${j}`, at: ptrAt, tone: 'ochre' }],
          caption: caption || `对齐偏移 offset = i - j = ${offset}；前 ${n} 格与主串下标一一对齐`
        })
      }

      const lpsView = (activeIdx = -1, tone: Tone = 'active'): View => arr('LPS 最长相等真前后缀长度表', lps.map((v, idx) => cell(v, idx === activeIdx ? tone : 'normal', undefined, `p[0..${idx}]`)), { caption: 'lps[k] 服务于前缀长度 k+1；下标 k 对应 lps[k]' })

      t.push('lpsInit', `开始构建模式串 "${pat}" 的 LPS 表：length=0，i=1，lps[0]=0。`, [textView(-1, 0, false, 'LPS 阶段只看模式串'), patAlignView(0, 0, false, `模式串前 ${n} 列展示，lps 计算与主串无关`), lpsView(0, 'muted')], { phase: '构建 LPS', vars: { length: 0, i: 1, m } })

      let len = 0
      let li = 1
      while (li < m) {
        t.push('lpsLoop', `建表检查 i=${li}（字符 '${pat[li]}'）与候选前后缀下标 len=${len}（字符 '${pat[len]}'）。`, [patAlignView(0, li, false, `比较 pat[${li}]='${pat[li]}' 与 pat[${len}]='${pat[len]}'`), lpsView(li)], { phase: '构建 LPS', vars: { length: len, i: li, m } })
        if (pat[li] === pat[len]) {
          lps[li] = len + 1
          len++
          li++
          t.push('lpsEq', `字符相等！前缀延长 1：lps[${li - 1}] = ${lps[li - 1]}，随后 length 变为 ${len}、i 变为 ${li}。`, [patAlignView(0, li - 1, false), lpsView(li - 1, 'good')], { phase: 'LPS 延长', vars: { length: len, i: li, m } })
        } else {
          t.push('lpsBack', `字符不等且 len=${len}，${len > 0 ? `用 lps[len-1]=lps[${len - 1}]=${lps[len - 1]} 回退 length，i 保持 ${li} 不动` : 'len 已为 0，无法再退'}。`, [patAlignView(0, li, true), lpsView(len > 0 ? len - 1 : li, 'active')], { phase: 'LPS 失配回退', vars: { length: len, i: li, m } })
          if (len > 0) {
            len = lps[len - 1]
          } else {
            lps[li] = 0
            li++
            t.push('lpsZero', `len=0 时仍失配，确认 lps[${li - 1}]=0，i 前进到 ${li}。`, [patAlignView(0, li - 1, true), lpsView(li - 1, 'done')], { phase: 'LPS 置零前进', vars: { length: len, i: li, m } })
          }
        }
      }
      t.push('lpsLoop', `LPS 表构建完成：[${lps.join(', ')}]，接下来进入主串匹配阶段。`, [lpsView(m - 1, 'done')], { phase: 'LPS 完成', vars: { m, lps: lps.join(',') } })

      const ans: number[] = []
      let i = 0
      let j = 0
      t.push('mInit', `初始化主串指针 i=0、模式串指针 j=0，开始扫描文本 "${text}"。`, [textView(0, 0), patAlignView(0, 0), lpsView(-1)], { phase: '匹配初始化', vars: { i, j, n, m } })

      while (i < n) {
        t.push('mLoop', `主串还有未扫字符：i=${i}，j=${j}（已匹配前缀长 ${j}），模式对齐偏移为 ${i - j}。`, [textView(i, j), patAlignView(i - j, j), lpsView(Math.max(0, j - 1), 'muted')], { phase: '匹配循环', vars: { i, j, offset: i - j, hits: ans.length } })
        if (text[i] === pat[j]) {
          t.push('mCmp', `比较 text[${i}]='${text[i]}' 与 pat[${j}]='${pat[j]}'：字符相等，可以同步推进。`, [textView(i, j), patAlignView(i - j, j), lpsView(Math.max(0, j - 1), 'good')], { phase: '字符比较相等', vars: { i, j, ch: text[i] } })
          i++
          j++
          t.push('mAdv', `两指针同时右移：新 i=${i}，新 j=${j}，已匹配前缀长 ${j}。`, [textView(i, j), patAlignView(i - j, Math.max(0, j - 1)), lpsView(Math.max(0, j - 1), 'good')], { phase: '同步前进', vars: { i, j } })
          t.push('mHit', j === m ? `j 达到模式串长度 m=${m}，命中完整模式！起始下标 = i - m = ${i - m}；随后令 j=lps[m-1]=${lps[m - 1]} 保留后缀重叠部分。` : `j=${j} 还未达到模式长度 m=${m}，继续匹配后续字符。`, [textView(i, j), patAlignView(i - j, Math.min(j, m - 1)), lpsView(j === m ? m - 1 : Math.max(0, j - 1), 'active')], { phase: j === m ? '命中并滑移' : '继续匹配', vars: { i, j, m } })
          if (j === m) {
            ans.push(i - m)
            j = lps[m - 1]
            t.push('mHit', `记录命中起始下标 ${i - m}（当前命中列表：[${ans.join(', ')}]），j 回缩到 ${j}，主串 i=${i} 不回退。`, [textView(i, j, false, `已找到起始下标：${ans.join(', ')}`), patAlignView(i - j, j), lpsView(m - 1, 'done')], { phase: '记录答案并续配', vars: { i, j, hits: ans.length, lastStart: i - m } })
          }
        } else {
          t.push('mCmp', `比较 text[${i}]='${text[i]}' 与 pat[${j}]='${pat[j]}'：失配！检查能否用 LPS 只移动模式串。`, [textView(i, j, true), patAlignView(i - j, j, true), lpsView(Math.max(0, j - 1), 'compare')], { phase: '失配发生', vars: { i, j, offset: i - j } })
          t.push('mFall', j > 0 ? `j=${j} > 0，模式串回退到 j = lps[${j - 1}] = ${lps[j - 1]}，主串 i=${i} 原地不动。` : `j=0 且首字符就不匹配，只能把主串 i 从 ${i} 前进到 ${i + 1}。`, [textView(i, j, true), patAlignView(i - j, j, true), lpsView(Math.max(0, j - 1), 'active')], { phase: j > 0 ? 'LPS 回退' : '主串前进', vars: { i, j, nextJ: j > 0 ? lps[j - 1] : 0 } })
          if (j > 0) {
            j = lps[j - 1]
          } else {
            i++
          }
          t.push('mFall', `回退/前进完成：当前 i=${i}，j=${j}，新的对齐偏移为 ${i - j}。`, [textView(i, j), patAlignView(i - j, j), lpsView(Math.max(0, j - 1), 'muted')], { phase: '失配恢复', vars: { i, j, offset: i - j } })
        }
      }

      const stdout = ans.length ? fmt(ans) : '-1'
      return t.done('mLoop', stdout, [
        textView(n, 0, false, `主串扫描结束，命中起始下标：[${ans.join(', ') || '无'}]`),
        arr('LPS 表最终值', lps.map((v, idx) => cell(v, 'done', undefined, `下标${idx}`)))
      ], `KMP 匹配完成，共找到 ${ans.length} 个匹配位置，输出：${stdout}`)
    }
  }
]
