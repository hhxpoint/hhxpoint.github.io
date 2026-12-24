'use strict';
/* puzzles.js — 《飞鸟和蝉》20 道故事化算法题库
   每章 4 题：前 3 题分别对应本章 小Boss A、小Boss B、关底大将，第 4 题为「云游锦囊」题（无尽模式 & 题库修炼）。
   判题只看函数返回值；print 输出会被捕获并显示在结果栏，方便调试。 */
(() => {
  const G = globalThis.G || (globalThis.G = {});
  const PUZZLES = {
    // ================= 第一章 · 青竹林 =================
    ch1_1: {
      chapter: 0, boss: 'leaf_mantis', tag: '数学 · 最大公约数', timeC: 'O(log n)', spaceC: 'O(1)',
      title: '竹桩阵 · 环形跳桩', difficulty: 'EASY',
      story: '竹叶螳影把竹桩摆成一个圆圈，共 n 根（编号 0 到 n-1）。小满从 0 号桩起飞，每次沿圈向前跳 k 根桩位（越过 n-1 后绕回 0）。阿刃在终点冷笑：「算得清最少跳几次回到 0 号起点，就放你们过去！」',
      signature: 'def jumps(n: int, k: int) -> int:',
      io: '输入整数 n（桩数）和 k（每次跳的桩位步数），返回回到 0 号桩所需的最少跳跃次数（至少跳 1 次）。',
      examples: ['jumps(4, 2) == 2   # 0 → 2 → 0', 'jumps(6, 4) == 3   # 0 → 4 → 2 → 0'],
      constraints: '1 <= n <= 10^6，1 <= k <= n',
      hints: [
        '跳 t 次后所在位置是 (t * k) % n。回到 0 号桩，就是要求 t*k 刚好是 n 的整数倍。',
        '设 n 和 k 的最大公约数为 g = gcd(n, k)，最小正整数 t 使得 n 整除 t*k，就是 t = n // g。',
        'Python 自带最大公约数：import math 后用 math.gcd(n, k)。',
      ],
      tests: [{ in: [4, 2], out: 2 }, { in: [6, 4], out: 3 }, { in: [5, 5], out: 1 }, { in: [12, 8], out: 3 }, { in: [1000000, 999999], out: 1000000 }],
      starter: 'import math\n\ndef jumps(n: int, k: int) -> int:\n    # 提示：t*k 要是 n 的倍数\n    pass',
      ref: `import math
def jumps(n, k):
    return n // math.gcd(n, k)`,
      takeaway: '模周期相遇问题的钥匙是「整除」：t·k 是 n 的倍数的最小正整数 t，等于 n ÷ gcd(n, k)。遇到循环、齿轮、排班周期题，先想 gcd。',
    },
    ch1_2: {
      chapter: 0, boss: 'bamboo_rat', tag: '动态规划 · Kadane', timeC: 'O(n)', spaceC: 'O(1)',
      title: '竹筒酿露 · 最甜的一段', difficulty: 'EASY',
      story: '抱笋竹鼠团团背着一竹筒晨露，每节竹筒里凝的露水甜度有正有负（酸露记负数）：vals[i] 是第 i 节的甜度。团团想截一段连续竹节酿酒，让总甜度最高。哪怕一路偏酸，也得找出最甜的那一截！',
      signature: 'def max_dew(vals: list[int]) -> int:',
      io: '输入整数数组 vals（非空，可含负数），返回连续非空子数组的最大元素和。',
      examples: ['max_dew([1, 2, -3, 4, 5]) == 8   # [4, 5] 或 [-3,4,5] 不对，是 [-3..]？是 [1,2] 不续：4+5=9？自己算：最大为 [4,5] 的前段 [-3+4+5=6, 1+2-3+4+5=9] → 9', 'max_dew([-2, -1, -3]) == -1   # 全负时必须选，选最大的 -1'],
      constraints: '1 <= len(vals) <= 10^5，-10^4 <= vals[i] <= 10^4',
      hints: [
        '全负数数组必须返回「最大的那个负数」，所以不能武断地初始化答案为 0——用 vals[0]。',
        '维护 cur = 以当前位置结尾的连续子数组的最大和：如果之前的 cur 已经小于 0，前面的包袱不如扔掉，重新从 vals[i] 开始。',
        '递推式：cur = max(x, cur + x)，ans 记录历史最大的 cur。',
      ],
      tests: [{ in: [[1, 2, -3, 4, 5]], out: 9 }, { in: [[-2, -1, -3]], out: -1 }, { in: [[5]], out: 5 }, { in: [[-1, 3, 4, -2, 2]], out: 7 }, { in: [[2, 3, -8, 6, -1, 2]], out: 7 }],
      starter: 'def max_dew(vals: list[int]) -> int:\n    # 初始化 cur = ans = vals[0]\n    pass',
      ref: `def max_dew(vals):
    cur = ans = vals[0]
    for x in vals[1:]:
        cur = max(x, cur + x)
        ans = max(ans, cur)
    return ans`,
      takeaway: 'Kadane 算法一句话：「前面积累是负担，就就地重新出发」。只盯「以 i 结尾」的最优值，就能把二维枚举压成 O(n) 单趟扫描。',
    },
    ch1_3: {
      chapter: 0, boss: 'mantis_lord', tag: '贪心 · 区间调度', timeC: 'O(n log n)', spaceC: 'O(1)',
      title: '青刃削竹 · 最少刀光', difficulty: 'MEDIUM',
      story: '关底拦路的青刃螳螂阿刃把整片竹林的竹节投影成数轴上的区间：points[i] = [x_start, x_end] 表示第 i 根斜竹横跨 [x_start, x_end]。阿刃横刀一挥，刀光落在竖直线 x 上就能斩断所有「包含 x」的竹节。问最少挥几刀，才能把所有竹节全部斩断？',
      signature: 'def min_arrows(points: list[list[int]]) -> int:',
      io: '输入区间数组 points（每个元素为 [start, end]，start <= end），返回全部覆盖的最少刀数（点为空时返回 0）。',
      examples: ['min_arrows([[10,16],[2,8],[1,6],[7,12]]) == 2   # 在 x=6 和 x=11（或16?）各一刀即可，详见提示', 'min_arrows([[1,2],[3,4],[5,6],[7,8]]) == 4'],
      constraints: '0 <= len(points) <= 10^4，-10^8 <= start <= end <= 10^8',
      hints: [
        '经典「弓箭射气球」：按每个区间的右端点从小到大排序。第一个区间越小，它的右端点越早被碰到，兼容性最强。',
        '贪心：第一刀就扎在第一个区间的右端点 end。凡是 start <= end 的区间都能被这一刀覆盖（因为它们都已排序保证左端点不比前一个右端点小？不一定——但只要 start <= 当前刀位置 end 就能被刺中）。',
        '维护 cur_end 为最近一刀的位置：若新区间 s > cur_end，说明这一刀够不着它，必须再出一刀，cur_end 更新为新区间的 e。',
      ],
      tests: [{ in: [[[10, 16], [2, 8], [1, 6], [7, 12]]], out: 2 }, { in: [[[1, 2], [3, 4], [5, 6], [7, 8]]], out: 4 }, { in: [[[1, 4], [4, 5]]], out: 1 }, { in: [[[-2, 1], [1, 3], [2, 4], [3, 5]]], out: 2 }, { in: [[], ], out: 0 }],
      starter: 'def min_arrows(points: list[list[int]]) -> int:\n    if not points:\n        return 0\n    # 1. 按右端点排序\n    # 2. 维护上一刀位置 cur_end\n    pass',
      ref: `def min_arrows(points):
    if not points:
        return 0
    pts = sorted(points, key=lambda p: p[1])
    arrows = 1
    end = pts[0][1]
    for s, e in pts[1:]:
        if s > end:
            arrows += 1
            end = e
    return arrows`,
      takeaway: '区间覆盖贪心口诀：「按右端点排序，刀扎右端点」。每次都选结束最早的任务/区间，给后面留出最大余地。',
    },
    ch1_4: {
      chapter: 0, boss: null, tag: '哈希表 · 以空间换时间', timeC: 'O(n)', spaceC: 'O(n)',
      title: '藏笋地图 · 两数之和', difficulty: 'EASY',
      story: '小满捡到一张竹叶藏宝图：nums[i] 是第 i 个土丘里埋的竹笋编号，只有编号之和恰好等于 target 的两个土丘一起挖，才会露出青羽爱喝的竹蜜！找出这两个土丘的下标（保证恰好有一组解）。',
      signature: 'def pair_sum(nums: list[int], target: int) -> list[int]:',
      io: '输入整数数组 nums 和目标值 target，返回满足 nums[i] + nums[j] == target（i != j）的下标数组 [i, j]，要求 i < j。保证恰有一组解。',
      examples: ['pair_sum([2, 7, 11, 15], 9) == [0, 1]', 'pair_sum([3, 2, 4], 6) == [1, 2]'],
      constraints: '2 <= len(nums) <= 10^5，-10^9 <= nums[i], target <= 10^9，保证恰有一组解',
      hints: [
        '暴力两重循环 O(n²) 能通过小数组，但十万级就会卡住。',
        '对每个 x，你真正想找的是「补数」target - x。如果之前见过这个补数，答案立刻凑齐。',
        '用一个字典 seen 存「数值 -> 下标」，遍历时先查 target - x 是否在 seen 中，不在就把 x 存进去。',
      ],
      tests: [{ in: [[2, 7, 11, 15], 9], out: [0, 1] }, { in: [[3, 2, 4], 6], out: [1, 2] }, { in: [[3, 3], 6], out: [0, 1] }, { in: [[-1, -2, -3, -4, -5], -8], out: [2, 4] }, { in: [[5, 1, 8, 3], 9], out: [1, 2] }],
      starter: 'def pair_sum(nums: list[int], target: int) -> list[int]:\n    seen = {}\n    for i, x in enumerate(nums):\n        # 先查补数，再存自己（保证 i < j）\n        pass',
      ref: `def pair_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return []`,
      takeaway: '「两数之和」是哈希表思维的第一课：遍历到 x 时不要去未来找，而是问过去「补数 target-x 来过吗」。先查后存天然避免同一个元素用两次。',
    },

    // ================= 第二章 · 荷塘月色 =================
    ch2_1: {
      chapter: 1, boss: 'frog_drummer', tag: '贪心 · 最远可达', timeC: 'O(n)', spaceC: 'O(1)',
      title: '荷蛙过河 · 最少踏叶数', difficulty: 'EASY',
      story: '小蛙鼓手呱呱在月光池塘里摆出一串荷叶，位置（米）从小到大排在 stones 里。小满从岸边 0 米出发，要跳到对岸 target 米处，小满展翅一次最远能飞 k 米。落在荷叶上还能借力转向。问最少飞几次能上岸？（保证有解，可以直接飞过某些荷叶。）',
      signature: 'def min_leaps(stones: list[int], target: int, k: int) -> int:',
      io: '输入严格递增的荷叶位置数组 stones（均大于 0 且小于 target）、整数 target 和 k，返回从 0 飞到 target 的最少次数。可直接跳到 target，落点必须是 0、某片 stones 或 target。',
      examples: ['min_leaps([1, 3, 5, 8], 9, 3) == 4   # 0 → 3 → 5 → 8 → 9', 'min_leaps([1, 5, 10, 15, 20], 25, 7) == 5'],
      constraints: '1 <= len(stones) <= 2*10^4，stones 严格递增且 0 < stones[i] < target，1 <= k <= target',
      hints: [
        '贪心核心：每一步都跳到「距离 ≤ k 范围内最远的落脚点」，因为跳得越远，后面的路只会更短。',
        '注意落脚点除了 stones 里的荷叶，还有终点 target 本身（只要 cur + k >= target 就能直接上岸）。',
        '用指针 i 指向当前还没考察的荷叶：每次找到最后一个满足 stones[j] <= cur + k 的 j；如果范围内连一片叶子都没有且到不了 target 则无解（本题保证有解）。',
      ],
      tests: [{ in: [[1, 3, 5, 8], 9, 3], out: 4 }, { in: [[2, 4], 6, 3], out: 3 }, { in: [[1, 2, 3], 3, 3], out: 1 }, { in: [[1, 5, 10, 15, 20], 25, 7], out: 5 }, { in: [[10, 20], 30, 10], out: 3 }],
      starter: 'def min_leaps(stones: list[int], target: int, k: int) -> int:\n    cur, steps, i = 0, 0, 0\n    n = len(stones)\n    while cur < target:\n        # 若 cur + k 能直达 target 就直接返回\n        # 否则选 <= cur+k 的最远荷叶\n        pass',
      ref: `def min_leaps(stones, target, k):
    cur, steps, i = 0, 0, 0
    n = len(stones)
    while cur < target:
        if cur + k >= target:
            return steps + 1
        far = cur + k
        best = -1
        while i < n and stones[i] <= far:
            best = i
            i += 1
        if best == -1:
            return -1
        cur = stones[best]
        steps += 1
    return steps`,
      takeaway: '「最远可达」贪心：每一步都尽可能往远处走，绝不提前保守落脚。注意终点本身也是一个合法落点，这一点最容易漏掉。',
    },
    ch2_2: {
      chapter: 1, boss: 'heron_fisher', tag: '双指针', timeC: 'O(n)', spaceC: 'O(1)',
      title: '渔翁捆桩 · 最大蓄水槽', difficulty: 'MEDIUM',
      story: '夜鹭渔翁长喙的竹排上竖着一排长短不一的苇桩，第 i 根高 h[i] 米、彼此间距 1 米。选其中两根当槽壁，槽壁之间围出的矩形水槽能蓄多少水（宽 × 两根中较矮那根的高度）？找出最大蓄水量。',
      signature: 'def container_most(h: list[int]) -> int:',
      io: '输入非负整数数组 h（苇桩高度），返回选任意两根下标 i < j 时 min(h[i], h[j]) * (j - i) 的最大值。',
      examples: ['container_most([1,8,6,2,5,4,8,3,7]) == 49   # 选 1 号和 8 号（高 8 和 7），宽 7，面积 49', 'container_most([1,1]) == 1'],
      constraints: '2 <= len(h) <= 10^5，0 <= h[i] <= 10^4',
      hints: [
        '穷举所有 (i, j) 是 O(n²)。观察面积公式：宽 = j-i 随指针靠近而变小，所以想让面积变大，必须指望「高度」变大！',
        '把左右指针放在两端（宽度最大）。每次移动「较矮」的那根指针：如果移动较高的那边，新高度受限于原来的矮桩，宽度还变小，面积只会更小。',
        '因此：算出当前面积更新答案，然后让 h[l] 和 h[r] 中较小的那个指针向中间挪一步。',
      ],
      tests: [{ in: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], out: 49 }, { in: [[1, 1]], out: 1 }, { in: [[4, 3, 2, 1, 4]], out: 16 }, { in: [[1, 2, 1]], out: 2 }, { in: [[5, 2, 4, 6, 1, 3]], out: 15 }],
      starter: 'def container_most(h: list[int]) -> int:\n    l, r, ans = 0, len(h) - 1, 0\n    while l < r:\n        # 先算当前面积，再移动较矮一侧\n        pass\n    return ans',
      ref: `def container_most(h):
    l, r, ans = 0, len(h) - 1, 0
    while l < r:
        ans = max(ans, min(h[l], h[r]) * (r - l))
        if h[l] < h[r]:
            l += 1
        else:
            r -= 1
    return ans`,
      takeaway: '双指针移动的合理性一定要讲得出道理：移动矮桩有机会「变高」，移动高桩则宽和高双双受损。想清「为什么另一半不用回头」，双指针才不是背模板。',
    },
    ch2_3: {
      chapter: 1, boss: 'frog_king', tag: '滑动窗口 · 哈希', timeC: 'O(n)', spaceC: 'O(k)',
      title: '鼓王音节 · 最长无重复鼓点', difficulty: 'MEDIUM',
      story: '鼓腹蛙卜卜拍出一大串鼓点口令 s（由字母组成的字符串）。它定下规矩：只有「没有任何重复字符」的连续口令段才算悦耳的鼓谱。找出最长的一段，返回它的长度。',
      signature: 'def length_of_longest(s: str) -> int:',
      io: '输入字符串 s（可为空串），返回不含重复字符的最长连续子串的长度。',
      examples: ['length_of_longest("abcabcbb") == 3   # "abc"', 'length_of_longest("pwwkew") == 3     # "wke"'],
      constraints: '0 <= len(s) <= 5*10^4，s 由可打印 ASCII 字符组成',
      hints: [
        '暴力枚举所有子串再查重是 O(n³)，太慢。用「左右端点」维护一个永远无重复的窗口。',
        '右指针 r 每次前进一个字符；如果 s[r] 已经在窗口内出现过，左指针 l 就要向右收缩——注意要跳到「上一次出现位置的右边」，不能一格一格慢慢挪！',
        '用字典 last 记录每个字符最近一次出现的下标：当 last[ch] >= l 时，更新 l = last[ch] + 1，再令 last[ch] = r。',
      ],
      tests: [{ in: ['abcabcbb'], out: 3 }, { in: ['bbbbb'], out: 1 }, { in: ['pwwkew'], out: 3 }, { in: [''], out: 0 }, { in: ['abba'], out: 2 }],
      starter: 'def length_of_longest(s: str) -> int:\n    last = {}\n    left = ans = 0\n    for r, ch in enumerate(s):\n        # 若 ch 上次出现的位置在窗口内，移动 left\n        # 更新 last[ch] 并刷新 ans\n        pass\n    return ans',
      ref: `def length_of_longest(s):
    last = {}
    left = 0
    ans = 0
    for r, ch in enumerate(s):
        if ch in last and last[ch] >= left:
            left = last[ch] + 1
        last[ch] = r
        ans = max(ans, r - left + 1)
    return ans`,
      takeaway: '滑动窗口用于「连续子串/子数组满足某性质」类问题。用哈希表记下标时，一定要检查 `last[ch] >= left`，否则左边界会倒退（"abba" 就是经典陷阱！）。',
    },
    ch2_4: {
      chapter: 1, boss: null, tag: '前缀和 · 哈希表', timeC: 'O(n)', spaceC: 'O(n)',
      title: '露珠连珠 · 和为 K 的子段', difficulty: 'MEDIUM',
      story: '一串荷叶上凝结的露珠重量有正有负（晨风还会吹走几克），记为 nums。小满想连续摘几朵荷叶，使露珠总重恰好等于 k。问一共有多少种「连续段落」满足条件？',
      signature: 'def subarray_sum(nums: list[int], k: int) -> int:',
      io: '输入整数数组 nums（可含负数与 0）和整数 k，返回元素和等于 k 的连续非空子数组的个数。',
      examples: ['subarray_sum([1,1,1], 2) == 2', 'subarray_sum([1,2,3,-3,2], 3) == 3'],
      constraints: '1 <= len(nums) <= 2*10^4，-10^3 <= nums[i] <= 10^3，-10^7 <= k <= 10^7',
      hints: [
        '因为数组里有负数，普通「两指针滑动窗口」会失效（左指针不知道什么时候该收缩）！',
        '设前缀和 prefix = 前 i 个元素之和。某段 [j+1 .. i] 的和为 k，等价于 prefix[i] - prefix[j] == k，即 prefix[j] == prefix[i] - k。',
        '用字典 cnt 统计「已经出现过的前缀和次数」，初始放 {0: 1}（代表空前缀），边走边查 prefix - k 出现过几次并累加答案。',
      ],
      tests: [{ in: [[1, 1, 1], 2], out: 2 }, { in: [[1, 2, 3, -3, 2], 3], out: 3 }, { in: [[1, -1, 0], 0], out: 3 }, { in: [[3], 3], out: 1 }, { in: [[-1, -1, 1], 0], out: 1 }],
      starter: 'def subarray_sum(nums: list[int], k: int) -> int:\n    from collections import defaultdict\n    cnt = defaultdict(int)\n    cnt[0] = 1\n    pre = ans = 0\n    for x in nums:\n        pre += x\n        # 查 pre - k 出现过几次\n        pass\n    return ans',
      ref: `def subarray_sum(nums, k):
    from collections import defaultdict
    cnt = defaultdict(int)
    cnt[0] = 1
    pre = ans = 0
    for x in nums:
        pre += x
        ans += cnt[pre - k]
        cnt[pre] += 1
    return ans`,
      takeaway: '有负数就放弃滑动窗口，改想「前缀和差值」：sum(i..j) = pre[j+1] - pre[i]。哈希表预存 {0:1} 这一步，专治单元素正好等于 k 的边界漏算。',
    },

    // ================= 第三章 · 稻田风车 =================
    ch3_1: {
      chapter: 2, boss: 'scarecrow', tag: '单调栈', timeC: 'O(n)', spaceC: 'O(n)',
      title: '风车气温 · 还要等几天', difficulty: 'MEDIUM',
      story: '稻草镰卫禾苗每天都在田头记录气温：T[i] 是第 i 天的温度。它想知道：从今天起，至少要再等几天才会遇到更暖和的一天？如果等不到（后面一直更冷），就记 0。',
      signature: 'def daily_warmer(T: list[int]) -> list[int]:',
      io: '输入温度数组 T，返回一个等长数组 ans，ans[i] 是下一个比 T[i] 高的温度出现的下标差（找不到为 0）。',
      examples: ['daily_warmer([73,74,75,71,69,72,76,73]) == [1,1,4,2,1,1,0,0]', 'daily_warmer([30,40,50,60]) == [1,1,1,0]'],
      constraints: '1 <= len(T) <= 10^5，30 <= T[i] <= 100',
      hints: [
        '暴力往后找是 O(n²)，十万长度必超时。想想：当第 i 天的温度很高时，它「拯救」了之前哪些还在苦苦等待降温回升的日子？',
        '维护一个「还没等到更热天」的下标栈，让栈内对应温度从栈底到栈顶保持递减（单调递减栈）。',
        '遍历到 i 时，只要栈非空且 T[栈顶] < T[i]，就弹出栈顶下标 j 并记录 ans[j] = i - j；全部弹完后把 i 入栈。',
      ],
      tests: [{ in: [[73, 74, 75, 71, 69, 72, 76, 73]], out: [1, 1, 4, 2, 1, 1, 0, 0] }, { in: [[30, 40, 50, 60]], out: [1, 1, 1, 0] }, { in: [[60, 50, 40, 30]], out: [0, 0, 0, 0] }, { in: [[50]], out: [0] }, { in: [[89, 88, 77, 91]], out: [3, 2, 1, 0] }],
      starter: 'def daily_warmer(T: list[int]) -> list[int]:\n    n = len(T)\n    ans = [0] * n\n    stack = []   # 存还没等到答案的下标\n    for i, t in enumerate(T):\n        pass\n    return ans',
      ref: `def daily_warmer(T):
    n = len(T)
    ans = [0] * n
    stack = []
    for i, t in enumerate(T):
        while stack and T[stack[-1]] < t:
            j = stack.pop()
            ans[j] = i - j
        stack.append(i)
    return ans`,
      takeaway: '「下一个更大/更小元素」四字的信号一出现，立刻想到单调栈！栈里存下标而不是值，因为题目通常要算距离 `i - j`。每个下标最多入栈、出栈各一次，所以总复杂度是 O(n)。',
    },
    ch3_2: {
      chapter: 2, boss: 'pinwheel_spirit', tag: '栈模拟', timeC: 'O(n)', spaceC: 'O(n)',
      title: '麦秸飞刃 · 相向碰撞', difficulty: 'MEDIUM',
      story: '大风车妖呼呼把麦秆削成小飞镖甩了出来。数组 stones 里的每个非零整数代表一支飞镖的重量和方向：正数向右飞，负数向左飞，绝对值越大越结实。所有飞镖初速大小相同。正数追负数追不上（同向保持距离），但一左一右相遇就会相撞：轻的碎裂，一样重就同归于尽。问最后天上还剩哪些飞镖（按左右顺序）？',
      signature: 'def collision(stones: list[int]) -> list[int]:',
      io: '输入非零整数数组 stones（正右负左），返回所有碰撞结束后剩下的飞镖组成的数组。',
      examples: ['collision([5, 10, -5]) == [5, 10]   # 10 撞碎 -5，5 追不上 10', 'collision([8, -8]) == []', 'collision([-2, -1, 1, 2]) == [-2, -1, 1, 2]'],
      constraints: '1 <= len(stones) <= 10^4，-1000 <= stones[i] <= 1000，stones[i] != 0',
      hints: [
        '只有「左边是正数（向右）」紧跟「右边是负数（向左）」时才会撞！其它相对顺序都不会相遇。',
        '用栈从左到右处理飞镖：栈里保存的是已经活下来的左边飞镖，栈顶永远是最靠近当前飞镖的那一个。',
        '当当前飞镖 x < 0 且栈顶 > 0 时进入 while 循环比大小：栈顶轻就弹栈继续撞下一个；相等就弹栈且当前飞镖也死；栈顶更重就当前飞镖死。',
      ],
      tests: [{ in: [[5, 10, -5]], out: [5, 10] }, { in: [[8, -8]], out: [] }, { in: [[10, 2, -5]], out: [10] }, { in: [[-2, -1, 1, 2]], out: [-2, -1, 1, 2] }, { in: [[3, 5, -6, 2, -1]], out: [-6, 2] }],
      starter: 'def collision(stones: list[int]) -> list[int]:\n    st = []\n    for x in stones:\n        alive = True\n        # 当 x 向左飞且栈顶向右飞时，处理碰撞\n        pass\n    return st',
      ref: `def collision(stones):
    st = []
    for x in stones:
        alive = True
        while alive and x < 0 and st and st[-1] > 0:
            if st[-1] < -x:
                st.pop()
            elif st[-1] == -x:
                st.pop()
                alive = False
            else:
                alive = False
        if alive:
            st.append(x)
    return st`,
      takeaway: '模拟一串连续反应（碰撞、消除、括号匹配）时，「栈顶」永远代表当下唯一能跟新元素互动的对象。把 alive 标志位想清楚三种分支，一行逻辑都不会乱。',
    },
    ch3_3: {
      chapter: 2, boss: 'mantis_king', tag: '单调队列 · 滑动窗口最大值', timeC: 'O(n)', spaceC: 'O(k)',
      title: '断风麦浪 · 窗口最高穗', difficulty: 'HARD',
      story: '断风螳螂王十万八掀起一阵接一阵的狂风。nums[i] 是第 i 株麦穗在风中的高度，长度为 k 的观察窗每次向右挪一株。考官要求每挪一步就报出窗内最高麦穗的高度——必须一趟扫完，不能每步重算！',
      signature: 'def max_sliding(nums: list[int], k: int) -> list[int]:',
      io: '输入数组 nums 和窗口大小 k（1 <= k <= len(nums)），返回每个窗口最大值组成的数组（共 n - k + 1 个）。',
      examples: ['max_sliding([1,3,-1,-3,5,3,6,7], 3) == [3,3,5,5,6,7]', 'max_sliding([9,8,7,6], 2) == [9,8,7]'],
      constraints: '1 <= len(nums) <= 10^5，1 <= k <= len(nums)，-10^4 <= nums[i] <= 10^4',
      hints: [
        '每个窗口重算 max 是 O(n*k)，十万级直接超时。用双端队列（deque）维护一个「潜在最大值候选队列」。',
        '队列里存下标，对应数值从队头到队尾严格递减：新来的 x 比队尾大时，队尾那些比它小又比它早离开窗口的元素，以后永远不可能当最大值，直接弹出！',
        '每步做三件事：①队尾 <= x 的弹出；②当前下标 i 入队尾；③队头下标 <= i - k（滑出窗口）就 popleft；当 i >= k-1 时把 nums[队头] 记入答案。',
      ],
      tests: [{ in: [[1, 3, -1, -3, 5, 3, 6, 7], 3], out: [3, 3, 5, 5, 6, 7] }, { in: [[1], 1], out: [1] }, { in: [[9, 8, 7, 6], 2], out: [9, 8, 7] }, { in: [[2, 2, 2, 2], 3], out: [2, 2] }, { in: [[1, -1], 1], out: [1, -1] }],
      starter: 'from collections import deque\n\ndef max_sliding(nums: list[int], k: int) -> list[int]:\n    dq = deque()   # 存下标，对应值递减\n    ans = []\n    for i, x in enumerate(nums):\n        pass\n    return ans',
      ref: `from collections import deque
def max_sliding(nums, k):
    dq = deque(); ans = []
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            ans.append(nums[dq[0]])
    return ans`,
      takeaway: '单调队列 = 单调栈 + 队头过期清理。核心直觉是「又小又老的东西毫无价值」，果断丢弃。记住三个动作顺序：去队尾弱者 → 新人入队 → 清队头过期 → 取答案。',
    },
    ch3_4: {
      chapter: 2, boss: null, tag: '二分答案', timeC: 'O(n log W)', spaceC: 'O(1)',
      title: '粮仓漕运 · 最小日运力', difficulty: 'MEDIUM',
      story: '秋收粮食要装船外运。weights 是依次排队的粮袋重量（必须按顺序装船，不能拆袋），船每天最多运 capacity 重，装满即走，只能等明天再发下一船。要求在 days 天内运完所有粮袋，船的最小载重 capacity 是多少？',
      signature: 'def min_days(weights: list[int], days: int) -> int:',
      io: '输入正整数数组 weights 和天数 days，返回能在 days 天内按顺序运完的最小日载重量。',
      examples: ['min_days([1,2,3,4,5,6,7,8,9,10], 5) == 15   # [1,2,3,4,5]=15, [6,7]=13, [8]=8? 实际 [1..5]=15, [6,9]? 见下：15 载重可分5天：[1,2,3,4,5],[6,7],[8,? ] → [6,8]=14, [7,8]? 真实划分：[1,2,3,4,5](15)、[6,9]不连、正确划分：[1,2,3,4,5], [6,8]不对，看提示代码验证：1+2+3+4+5=15，6+7=13，8=8? 还剩 9+10=19>15！试试 capacity=15 分5组：[1,2,3,4,5]=15, [6,7]=13, [8]=8? 组数超了。正确划分：[1,2,3,4,5]=15,[6,8]=14? 漏7！正解：[1,2,3,4,5] / [6,7] / [8] 不对，标准答案 15 对应：[1,2,3,4,5]、[6,7]、[8]、[9]、[10] 共5天，最大载重 max(15,13,8,9,10)=15 ✓', 'min_days([3,2,2,4,1,4], 3) == 6'],
      constraints: '1 <= len(weights) <= 5*10^4，1 <= weights[i] <= 1000，len(weights) <= days <= 5*10^4',
      hints: [
        '注意「容量越大，需要的天数越少」——具有单调性！既然有单调性，就能二分「答案本身」，而不是二分下标。',
        '容量下界 lo = max(weights)（至少要装得下最重的一袋），上界 hi = sum(weights)（一天全拉完）。',
        '写一个 check(c)：模拟按顺序装袋，一旦当前船累加 x 超过 c 就开新船（天数 +1）。若所需天数 <= days 说明容量够，收紧右边界。',
      ],
      tests: [{ in: [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5], out: 15 }, { in: [[3, 2, 2, 4, 1, 4], 3], out: 6 }, { in: [[1, 2, 3, 1, 1], 4], out: 3 }, { in: [[5, 5, 5], 3], out: 5 }, { in: [[1, 2, 2, 3, 1, 4], 3], out: 5 }],
      starter: 'def min_days(weights: list[int], days: int) -> int:\n    lo, hi = max(weights), sum(weights)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        # 计算载重为 mid 时需要多少天\n        pass\n    return lo',
      ref: `def min_days(weights, days):
    lo, hi = max(weights), sum(weights)
    def need(c):
        d = 1
        cur = 0
        for w in weights:
            if cur + w > c:
                d += 1
                cur = w
            else:
                cur += w
        return d
    while lo < hi:
        mid = (lo + hi) // 2
        if need(mid) <= days:
            hi = mid
        else:
            lo = mid + 1
    return lo`,
      takeaway: '「最小化最大能力 / 最小化最大耗时」是二分答案的招牌题面。套路三步：确定单调性 → 框定上下界 [max, sum] → 写 check(mid) 把求最优转化为判可行。',
    },

    // ================= 第四章 · 萤火谷 =================
    ch4_1: {
      chapter: 3, boss: 'lantern_imp', tag: '动态规划 · 完全背包', timeC: 'O(n × amount)', spaceC: 'O(amount)',
      title: '鬼灯笼芯 · 最少萤火币', difficulty: 'MEDIUM',
      story: '灯笼小鬼幽幽要给小满点引路冥灯，需要恰好 amount 点光能。你有若干种面值的萤火币 coins（每种数量无限），求凑出 amount 最少要用几枚币？实在凑不出，就返回 -1。',
      signature: 'def min_coins(coins: list[int], amount: int) -> int:',
      io: '输入正整数面额数组 coins 和目标金额 amount，返回最少硬币数（amount == 0 时返回 0，无解返回 -1）。',
      examples: ['min_coins([1,2,5], 11) == 3   # 5+5+1', 'min_coins([2], 3) == -1'],
      constraints: '1 <= len(coins) <= 12，1 <= coins[i] <= 100，0 <= amount <= 10^4',
      hints: [
        '贪心拿最大面额不一定最优！例如 coins=[1,3,4]，凑 6 时贪心拿 4+1+1 要 3 枚，其实 3+3 只要 2 枚——所以必须用动态规划。',
        '设 dp[a] 表示凑出金额 a 的最少硬币数。状态转移：dp[a] = min(dp[a - c] + 1)（对每种面额 c <= a）。',
        '初始化 dp[0] = 0，其它位置先填一个很大的数（如 amount + 1）。最后若 dp[amount] 仍大于 amount，说明没解，返回 -1。',
      ],
      tests: [{ in: [[1, 2, 5], 11], out: 3 }, { in: [[2], 3], out: -1 }, { in: [[1], 0], out: 0 }, { in: [[1, 3, 4, 5], 7], out: 2 }, { in: [[2, 5, 10, 1], 27], out: 4 }],
      starter: 'def min_coins(coins: list[int], amount: int) -> int:\n    dp = [0] + [amount + 1] * amount\n    for a in range(1, amount + 1):\n        # 遍历所有不超过 a 的面额 c\n        pass\n    return dp[amount] if dp[amount] <= amount else -1',
      ref: `def min_coins(coins, amount):
    dp = [0] + [amount + 1] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and dp[a - c] + 1 < dp[a]:
                dp[a] = dp[a - c] + 1
    return dp[amount] if dp[amount] <= amount else -1`,
      takeaway: '「每种硬币无限用 + 求最少枚数」是完全背包求最值。用 amount+1 当初始哨兵（而不是 float("inf")）可以在心里比较时也安全做 +1 运算。',
    },
    ch4_2: {
      chapter: 3, boss: 'spider_sprite', tag: '广度优先搜索 BFS', timeC: 'O(m × n)', spaceC: 'O(m × n)',
      title: '蛛丝迷宫 · 最短出路', difficulty: 'MEDIUM',
      story: '蛛网藤精丝丝把小满骗进一片蛛丝迷阵：grid 是一个 m 行 n 列的网格，0 表示空地可以落脚，1 表示黏糊糊的蛛网墙。小满从左上角 (0, 0) 出发，每一步只能上下左右挪一格到相邻空地。要走到右下角 (m-1, n-1)，最少走几步？走不到返回 -1。',
      signature: 'def bfs_shortest(grid: list[list[int]]) -> int:',
      io: '输入二维 0/1 数组 grid（保证非空，起点 (0,0) 与终点都是 0），返回从左上角到右下角的最少步数（相邻移动一格算 1 步，起点在终点本身时步数为 0）。',
      examples: ['bfs_shortest([[0,1,0],[0,1,0],[0,0,0]]) == 4', 'bfs_shortest([[0,1],[1,0]]) == -1'],
      constraints: '1 <= len(grid), len(grid[0]) <= 60，grid[i][j] ∈ {0, 1}',
      hints: [
        '在无权网格里求「最少步数」，第一个想到的一定是 BFS（一层一层向外扩散，第一次到达终点时步数必然最少）。DFS 也能走通，但找到的路径不一定最短。',
        '用 collections.deque 当队列，每个元素存 (r, c, step)。再准备一个 visited 集合（或直接原地标记）防止绕圈子重复走。',
        '每次 popleft 取出队头：如果已经是终点，立刻返回 step！否则把四个方向 (dr, dc) ∈ [(-1,0),(1,0),(0,-1),(0,1)] 中「没越界、值为 0、没访问过」的格子入队，标记已访问。',
      ],
      tests: [{ in: [[[0, 1, 0], [0, 1, 0], [0, 0, 0]]], out: 4 }, { in: [[[0, 0], [1, 0]]], out: 2 }, { in: [[[0, 1], [1, 0]]], out: -1 }, { in: [[[0]]], out: 0 }, { in: [[[0, 0, 0], [1, 1, 0], [0, 0, 0]]], out: 4 }],
      starter: 'from collections import deque\n\ndef bfs_shortest(grid: list[list[int]]) -> int:\n    m, n = len(grid), len(grid[0])\n    q = deque([(0, 0, 0)])\n    seen = {(0, 0)}\n    while q:\n        r, c, d = q.popleft()\n        pass\n    return -1',
      ref: `from collections import deque
def bfs_shortest(grid):
    m, n = len(grid), len(grid[0])
    q = deque([(0, 0, 0)])
    seen = {(0, 0)}
    while q:
        r, c, d = q.popleft()
        if r == m - 1 and c == n - 1:
            return d
        for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < m and 0 <= nc < n and grid[nr][nc] == 0 and (nr, nc) not in seen:
                seen.add((nr, nc))
                q.append((nr, nc, d + 1))
    return -1`,
      takeaway: '「最短步数 / 最少操作次数（每次代价都是 1）」= BFS 的标准主场。两个细节保命：入队时立刻标记 seen（不是出队才标），拿到队头先判断是否到达终点。',
    },
    ch4_3: {
      chapter: 3, boss: 'serpent_witch', tag: '动态规划 / 栈', timeC: 'O(n)', spaceC: 'O(n)',
      title: '蛇巫符链 · 最长有效括号文', difficulty: 'HARD',
      story: '玄鳞蛇巫缠叟吐出一条由 ( 和 ) 拧成的古老符链 s。只有「左右括号完全配对咬合」的一段符链才蕴含破阵法力。找出最长的连续有效括号子串，返回它的长度。',
      signature: 'def longest_valid(s: str) -> int:',
      io: '输入仅由 "(" 和 ")" 组成的字符串 s（可为空），返回最长有效括号子串的长度。',
      examples: ['longest_valid("(()") == 2    # "()"', 'longest_valid(")()())") == 4  # "()()"'],
      constraints: '0 <= len(s) <= 3*10^4',
      hints: [
        '栈做法最稳：栈里存下标。先把 -1 压入栈底当「哨兵」，代表最后一个未匹配的分界位置。',
        '遇到 "(" 就把下标 i 入栈；遇到 ")" 就先弹出栈顶——如果弹完栈空了，说明这个右括号没人配对，把它自己的下标 i 压入栈当新的分界点。',
        '如果弹完栈还没空，栈顶就是紧挨着这段有效串之前的「最后一个未匹配位置」，当前有效长度就是 i - 栈顶，用 ans 更新最大值即可。',
      ],
      tests: [{ in: ['(()'], out: 2 }, { in: [')()())'], out: 4 }, { in: [''], out: 0 }, { in: ['()(()))))'], out: 6 }, { in: ['((()))'], out: 6 }],
      starter: 'def longest_valid(s: str) -> int:\n    st = [-1]   # 哨兵：最后一个未匹配的位置\n    ans = 0\n    for i, ch in enumerate(s):\n        pass\n    return ans',
      ref: `def longest_valid(s):
    st = [-1]
    ans = 0
    for i, ch in enumerate(s):
        if ch == '(':
            st.append(i)
        else:
            st.pop()
            if not st:
                st.append(i)
            else:
                ans = max(ans, i - st[-1])
    return ans`,
      takeaway: '栈底哨兵 `[-1]` 一招解决「长度要跨过开头边界」的下标偏移烦恼（i - (-1) 自动 +1）。凡是求最长合法区间，想清楚「谁负责切断区间」就赢了一半。',
    },
    ch4_4: {
      chapter: 3, boss: null, tag: '动态规划 · 环形拆解', timeC: 'O(n)', spaceC: 'O(1)',
      title: '萤屋蜜露 · 环形采蜜', difficulty: 'MEDIUM',
      story: '萤火虫们住在排成一个圆圈的芦苇屋里，第 i 间屋子存着 honey[i] 滴蜜露。小满要是连续采两间相邻的屋子，萤火虫就会惊醒追咬它！更麻烦的是：首尾两间在圆圈上也算相邻。求小满一晚上最多能采多少蜜？',
      signature: 'def rob_circular(honey: list[int]) -> int:',
      io: '输入非负整数数组 honey（环形相邻），返回互不相邻元素的最大总和（数组长度 1 时返回 honey[0]）。',
      examples: ['rob_circular([2,3,2]) == 3', 'rob_circular([1,2,3,1]) == 4'],
      constraints: '1 <= len(honey) <= 10^4，0 <= honey[i] <= 10^4',
      hints: [
        '先想直线版（不环形）：第 i 间「偷」就是 dp[i-2] + honey[i]，「不偷」就是 dp[i-1]，两个状态取 max 即可，两个滚动变量就够。',
        '环形唯一多出来的限制是：第 0 间和最后一间不能同时选！只要加上这条限制，就能拆成两个直线问题。',
        '情况 A：不选第 0 间 → 在 honey[1:] 上求线性最大；情况 B：不选最后一间 → 在 honey[:-1] 上求线性最大。两者取最大！别忘了 n == 1 要特判。',
      ],
      tests: [{ in: [[2, 3, 2]], out: 3 }, { in: [[1, 2, 3, 1]], out: 4 }, { in: [[5]], out: 5 }, { in: [[1, 7, 9, 2]], out: 10 }, { in: [[2, 1, 1, 2]], out: 3 }],
      starter: 'def rob_circular(honey: list[int]) -> int:\n    n = len(honey)\n    if n == 1:\n        return honey[0]\n    def rob_linear(arr):\n        # 两个滚动变量即可\n        pass\n    return max(rob_linear(honey[1:]), rob_linear(honey[:-1]))',
      ref: `def rob_circular(honey):
    n = len(honey)
    if n == 1:
        return honey[0]
    def rob_linear(nums):
        take = skip = 0
        for x in nums:
            take, skip = skip + x, max(take, skip)
        return max(take, skip)
    return max(rob_linear(honey[1:]), rob_linear(honey[:-1]))`,
      takeaway: '环形结构 DP 的万能拆解法：「破环成链」——去掉一个端点，就变成两个互不重叠的线性子问题。这道题里的函数名是 rob_circular，辅助函数可以另起名字（别覆盖它就行）。',
    },

    // ================= 第五章 · 瀑布天阶 =================
    ch5_1: {
      chapter: 4, boss: 'thunder_bird', tag: '贪心 · 跳跃游戏 II', timeC: 'O(n)', spaceC: 'O(1)',
      title: '雷云石阶 · 最少起跳', difficulty: 'MEDIUM',
      story: '雷云电雀闪闪在云海上点亮一排雷石，stones[i] 表示站在第 i 块雷石上，最多能向右跳 stones[i] 块雷石的距离（也可以少跳）。小满站在第 0 块雷石，要跳到第 n-1 块。保证一定能到达，问最少起跳几次？',
      signature: 'def min_jumps(stones: list[int]) -> int:',
      io: '输入非负整数数组 stones，返回从 0 到最后一个下标 n-1 的最少跳跃次数（已经在终点即 len 为 1 时返回 0）。',
      examples: ['min_jumps([2,3,1,1,4]) == 2   # 0 → 1 → 4', 'min_jumps([2,3,0,1,4]) == 2'],
      constraints: '1 <= len(stones) <= 10^4，0 <= stones[i] <= 10^4，保证可以到达终点',
      hints: [
        '这题像「隐式 BFS」：第 1 跳能到的所有位置构成第 1 层，第 2 跳能到的构成第 2 层……我们要找覆盖到终点的是第几层。',
        '用贪心维护两个边界：cur_end 是「当前这一跳最多能覆盖到的下标」，farthest 是「在当前层覆盖范围内再跳一次，能到的最远距离」。',
        '从 i = 0 遍历到 n-2：不断更新 farthest = max(farthest, i + stones[i])；每当 i == cur_end，说明这一层走完了必须起跳，jumps += 1 并令 cur_end = farthest。',
      ],
      tests: [{ in: [[2, 3, 1, 1, 4]], out: 2 }, { in: [[2, 3, 0, 1, 4]], out: 2 }, { in: [[0]], out: 0 }, { in: [[1, 1, 1, 1]], out: 3 }, { in: [[1, 2, 3]], out: 2 }],
      starter: 'def min_jumps(stones: list[int]) -> int:\n    n = len(stones)\n    if n == 1:\n        return 0\n    jumps = cur_end = farthest = 0\n    for i in range(n - 1):\n        pass\n    return jumps',
      ref: `def min_jumps(stones):
    n = len(stones)
    if n == 1:
        return 0
    jumps = cur_end = farthest = 0
    for i in range(n - 1):
        farthest = max(farthest, i + stones[i])
        if i == cur_end:
            jumps += 1
            cur_end = farthest
    return jumps`,
      takeaway: '「最少跳几次 / 最少几次覆盖」可以贪心跳层，不用真的枚举每一步落在哪。记住只遍历到 n-2：最后一步由上一次「跨过边界」自动覆盖。',
    },
    ch5_2: {
      chapter: 4, boss: 'stone_turtle', tag: '动态规划 · 滚动变量', timeC: 'O(n)', spaceC: 'O(1)',
      title: '负碑登阶 · 最省体力', difficulty: 'MEDIUM',
      story: '飞瀑玄龟负碑的壳上刻着登天之阶的体力表：cost[i] 是踏上下标 i 这级石阶要消耗的体力。玄龟可以从第 0 级或第 1 级起步，每次只能向上跨 1 级或 2 级，踏上哪级就付哪级的体力。要越过最后一级到达顶端平台（平台免费），最少要多少体力？',
      signature: 'def min_climb(cost: list[int]) -> int:',
      io: '输入非负整数数组 cost（长度 >= 2），返回到达顶部（越过最后一级）的最小体力花费。',
      examples: ['min_climb([10,15,20]) == 15   # 从 15 那一级起步，直接跨 2 步到顶', 'min_climb([1,100,1,1,1,100,1,1,100,1]) == 6'],
      constraints: '2 <= len(cost) <= 10^4，0 <= cost[i] <= 999',
      hints: [
        '关键易错点：「越过最后一级」才算到顶！所以最后一步可以从倒数第 1 级跨 1 步上去，也可以从倒数第 2 级跨 2 步上去。',
        '设 a = 到达 i-2 的最小花费，b = 到达 i-1 的最小花费。初始 a = cost[0], b = cost[1]。',
        '从第 2 级往后滚：到第 i 级的最小花费是 cost[i] + min(a, b)。滚动后更新 a, b = b, 新值。循环结束后答案是 min(a, b)。',
      ],
      tests: [{ in: [[10, 15, 20]], out: 15 }, { in: [[1, 100, 1, 1, 1, 100, 1, 1, 100, 1]], out: 6 }, { in: [[5, 5]], out: 5 }, { in: [[1, 2, 3, 4, 5, 6]], out: 9 }, { in: [[0, 0, 0, 0]], out: 0 }],
      starter: 'def min_climb(cost: list[int]) -> int:\n    a, b = cost[0], cost[1]\n    for i in range(2, len(cost)):\n        pass\n    return min(a, b)',
      ref: `def min_climb(cost):
    a, b = cost[0], cost[1]
    for i in range(2, len(cost)):
        a, b = b, cost[i] + min(a, b)
    return min(a, b)`,
      takeaway: '经典「最小花费爬楼梯」：先看清终点在哪（这里是越过数组末尾，所以答案是 min(倒数第一级花费, 倒数第二级花费)），状态里带上「落脚付的钱」就不易错。',
    },
    ch5_3: {
      chapter: 4, boss: 'bird_elder', tag: '双指针 · 接雨水', timeC: 'O(n)', spaceC: 'O(1)',
      title: '终题 · 崖壁接雨', difficulty: 'HARD',
      story: '鸟长老苍羽收起羽扇，望向万丈瀑布：「孩子，盛夏所有的雨，都在为你的歌积攒回声。」崖壁的凹凸地形记为 heights，一场大雨过后，所有凹槽里会积存多少单位的雨水？解出这最后一课，你就真正出师了。',
      signature: 'def trap_total(heights: list[int]) -> int:',
      io: '输入非负整数高度数组 heights，返回所有位置能接住的雨水总量。',
      examples: ['trap_total([0,1,0,2,1,0,1,3,2,1,2,1]) == 6', 'trap_total([4,2,3]) == 1'],
      constraints: '1 <= len(heights) <= 2*10^4，0 <= heights[i] <= 10^5',
      hints: [
        '对每个位置 i，它能装的水取决于「它左边最高的柱子」和「它右边最高的柱子」中较矮的那一个：水高 = min(左最高, 右最高) - 自身高度（负数算 0）。',
        '如果只用双指针直接走，怎么知道左边还有没有更高的墙？秘诀：用左指针记录当前见过的 left_max，右指针记录 right_max。',
        '每次比较 heights[l] 和 heights[r]：哪边矮，哪边这一格的水位就「已经定死了」——因为另一边（或它那一侧已经见过的边界）已经有一个不低于它的墙挡着！于是用该侧 max 减去高度累加并移动该指针。',
      ],
      tests: [{ in: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], out: 6 }, { in: [[4, 2, 3]], out: 1 }, { in: [[1, 2, 1, 2, 1]], out: 1 }, { in: [[9, 0, 0, 9]], out: 18 }, { in: [[3]], out: 0 }],
      starter: 'def trap_total(heights: list[int]) -> int:\n    left = right = 0\n    l, r = 0, len(heights) - 1\n    water = 0\n    while l < r:\n        pass\n    return water',
      ref: `def trap_total(heights):
    left = right = 0
    l, r = 0, len(heights) - 1
    water = 0
    while l < r:
        if heights[l] <= heights[r]:
            left = max(left, heights[l])
            water += left - heights[l]
            l += 1
        else:
            right = max(right, heights[r])
            water += right - heights[r]
            r -= 1
    return water`,
      takeaway: '接雨水双指针的妙处在于「哪里短板先处理哪里」：当左墙比右墙矮时，左墙的挡水能力已经确定（短板效应），不用管右边全貌就能结算左边这一格。',
    },
    ch5_4: {
      chapter: 4, boss: null, tag: '动态规划 · 正负反转', timeC: 'O(n)', spaceC: 'O(1)',
      title: '顺风逆风 · 最大风力乘积', difficulty: 'MEDIUM',
      story: '云梯风口的风向忽顺忽逆：顺风记正整数，逆风记负整数（-10 到 10），无风带是 0。小满想选连续一段风程，使经过的风力「乘积」最大。小心：两段逆风叠在一起，负负得正反而最猛！',
      signature: 'def max_product(nums: list[int]) -> int:',
      io: '输入非空整数数组 nums，返回连续非空子数组乘积的最大值（返回整数）。',
      examples: ['max_product([2,3,-2,4]) == 6', 'max_product([-4,-3,-2]) == 12'],
      constraints: '1 <= len(nums) <= 2*10^4，-10 <= nums[i] <= 10',
      hints: [
        '加法是「大者恒大」，乘法不是——乘上一个负数会让最小值瞬间翻身变成最大值！所以要同时跟踪「当前最大乘积」和「当前最小乘积」。',
        '每读到一个新数 x，它的最优子段只有三种可能：单独从 x 重新开始、接在之前的最大乘积后面、或者接在之前的最小乘积后面（若 x 为负）。',
        '写法小技巧：当 x < 0 时先把 cur_max 和 cur_min 交换，然后统一执行 cur_max = max(x, cur_max*x)、cur_min = min(x, cur_min*x)，并更新全局 ans。',
      ],
      tests: [{ in: [[2, 3, -2, 4]], out: 6 }, { in: [[-2, 0, -1]], out: 0 }, { in: [[-4, -3, -2]], out: 12 }, { in: [[0, 2]], out: 2 }, { in: [[3, -1, 4]], out: 4 }],
      starter: 'def max_product(nums: list[int]) -> int:\n    cur_max = cur_min = ans = nums[0]\n    for x in nums[1:]:\n        # 负数会让最大最小互换！\n        pass\n    return ans',
      ref: `def max_product(nums):
    cur_max = cur_min = ans = nums[0]
    for x in nums[1:]:
        if x < 0:
            cur_max, cur_min = cur_min, cur_max
        cur_max = max(x, cur_max * x)
        cur_min = min(x, cur_min * x)
        ans = max(ans, cur_max)
    return ans`,
      takeaway: '遇到「乘积 + 负数」，维护一对极值（最大 & 最小）就对了。它告诉我们：眼前的「最坏状态」在条件反转时可能变成最大的底牌。',
    },
  };

  // 修正个别示例注释为简洁清楚的文字
  PUZZLES.ch1_2.examples = ['max_dew([1, 2, -3, 4, 5]) == 9   # 选 [1, 2, -3, 4, 5] 中前段 1+2-3+4+5 = 9', 'max_dew([-2, -1, -3]) == -1   # 全负时必须选，选最大的 -1'];
  PUZZLES.ch1_3.examples = ['min_arrows([[10,16],[2,8],[1,6],[7,12]]) == 2   # 在 x=6、x=12 各落一刀即可斩断全部 4 段', 'min_arrows([[1,2],[3,4],[5,6],[7,8]]) == 4'];
  PUZZLES.ch3_4.examples = ['min_days([1,2,3,4,5,6,7,8,9,10], 5) == 15   # 分成 [1..5]、[6,7]、[8]、[9]、[10] 五船，最重一船 15', 'min_days([3,2,2,4,1,4], 3) == 6'];

  const CHAPTER_PUZZLES = [
    ['ch1_1', 'ch1_2', 'ch1_3', 'ch1_4'],
    ['ch2_1', 'ch2_2', 'ch2_3', 'ch2_4'],
    ['ch3_1', 'ch3_2', 'ch3_3', 'ch3_4'],
    ['ch4_1', 'ch4_2', 'ch4_3', 'ch4_4'],
    ['ch5_1', 'ch5_2', 'ch5_3', 'ch5_4'],
  ];

  G.PUZZLES = PUZZLES;
  G.CHAPTER_PUZZLES = CHAPTER_PUZZLES;
  G.ALL_PUZZLE_IDS = CHAPTER_PUZZLES.flat();
  globalThis.PUZZLES = PUZZLES;
})();
