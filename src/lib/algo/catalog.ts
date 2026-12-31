import type { CatalogItem, GroupId, GroupMeta } from './types'

export const GROUPS: GroupMeta[] = [
  { id: 'linear', order: 1, title: '数组、链表与双指针', en: 'Linear Structures & Two Pointers', latin: 'Linea recta', stage: '第一编 · 线性根基', note: '把“看两端、缩区间、记前缀”练成直觉，字符串与哈希表都从这里长出来。' },
  { id: 'stack-heap-hash', order: 2, title: '栈、队列、哈希与堆', en: 'Stacks, Queues, Hash & Heap', latin: 'Mensura et ordo', stage: '第一编 · 线性根基', note: '操作受限的结构反而最锋利：单调性、优先级、哈希冲突与缓存淘汰。' },
  { id: 'sort-string', order: 3, title: '排序、分治与字符串', en: 'Sorting, Divide & Strings', latin: 'Divisio et lexis', stage: '第二编 · 分解与递归', note: '排序不只是排序：它是双指针、贪心、二分答案和统计问题的前置杠杆。' },
  { id: 'tree', order: 4, title: '树与递归思维', en: 'Trees & Recursion', latin: 'Arbor et recursio', stage: '第二编 · 分解与递归', note: '递归不是玄学，是在树上做遍历。搞懂前中后序、返回值和区间约束，搜索与 DP 就有了骨架。' },
  { id: 'graph-base', order: 5, title: '图遍历与连通性', en: 'Graph Traversal & Connectivity', latin: 'Nodi et viae', stage: '第三编 · 图与搜索', note: '把树遍历加上 visited 和邻接表，就得到图 DFS/BFS、拓扑、二分图与连通分量。' },
  { id: 'graph-opt', order: 6, title: '最短路与图优化', en: 'Shortest Paths & Graph Optimization', latin: 'Via brevissima', stage: '第三编 · 图与搜索', note: 'BFS 的队列换成优先队列、双端队列或松弛轮次，便分化出整张最短路与生成树谱系。' },
  { id: 'backtrack', order: 7, title: '回溯与约束搜索', en: 'Backtracking & Constraint Search', latin: 'Reditus et electio', stage: '第三编 · 图与搜索', note: '做选择、递归、撤销选择。所有排列组合与约束题都是同一棵决策树的不同剪枝。' },
  { id: 'dp', order: 8, title: '动态规划', en: 'Dynamic Programming', latin: 'Optimum substructum', stage: '第四编 · 穷举的提炼', note: '先写暴力递归定义状态，再认出重叠子问题。顺序、背包、字符串、区间与状态机一次打通。' },
  { id: 'greedy-math', order: 9, title: '贪心与经典数学', en: 'Greedy & Classical Mathematics', latin: 'Ratio et parsimonia', stage: '第四编 · 穷举的提炼', note: '局部选择如何代表全局最优？用交换论证与不变量抓住贪心边界，并补齐高频数学工具。' }
]

type Raw = [
  string, GroupId, string, string, 1 | 2 | 3, string, string,
  string[], string[], string, boolean?
]

const RAW: Raw[] = [
  ['prefix-sum', 'linear', '前缀和', 'Prefix Sum', 1, '预处理 O(n) · 查询 O(1)', 'O(n)', [], ['数组', '区间和'], '把区间和变成两个前缀相减，也衍生出前缀和哈希计数。', true],
  ['difference-array', 'linear', '差分数组', 'Difference Array', 2, '单次修改 O(1) · 还原 O(n)', 'O(n)', ['prefix-sum'], ['数组', '区间修改'], '只记端点变化量，多次区间加减最后一次性还原。'],
  ['three-sum', 'linear', '三数之和', '3Sum · Sort + Two Pointers', 2, 'O(n²)', 'O(log n) 排序栈', ['binary-search'], ['排序', '双指针', '去重'], '固定一个数，把剩下化成有序双指针，并把去重写明白。', true],
  ['container-water', 'linear', '盛最多水的容器', 'Container With Most Water', 2, 'O(n)', 'O(1)', [], ['双指针', '贪心证明'], '为什么每次只能移动较短的一边？一次证明胜过十遍模板。'],
  ['sliding-window', 'linear', '滑动窗口', 'Sliding Window', 1, 'O(n)', 'O(k)', [], ['左右指针', '计数表', '双指针'], '右指针扩窗、左指针收缩，维护一个恰好合法的窗口不变量。', true],
  ['binary-search', 'linear', '二分查找与左边界', 'Binary Search · Lower Bound', 1, 'O(log n)', 'O(1)', [], ['折半', '边界不变量'], '真正难的不是 mid，而是循环条件、收缩方向与退出后的位置。', true],
  ['binary-search-answer', 'linear', '二分答案', 'Binary Search on Answer', 2, 'O(n log M)', 'O(1)', ['binary-search'], ['单调性', '判定函数'], '答案范围有单调性时，把“求最小值”改写成“判可行”。', true],
  ['trapping-rain-water', 'linear', '接雨水', 'Trapping Rain Water', 2, 'O(n)', 'O(1)', ['container-water'], ['双指针', '左右最大值'], '每根柱子能接多少水，取决于左右两侧更低的最高墙。'],
  ['reverse-linked-list', 'linear', '反转链表', 'Reverse Linked List', 1, 'O(n)', 'O(1)', [], ['prev/cur/next', '断链重接'], '三指针配合先存后继，看清每一步箭头方向才不会断链。', true],
  ['linked-list-cycle', 'linear', '快慢指针判环与入口', 'Floyd Cycle Finding', 2, 'O(n)', 'O(1)', [], ['fast/slow', '数学推导'], '快慢相遇后再从头部同步走，为什么第二次相遇就是环入口。'],

  ['monotonic-stack', 'stack-heap-hash', '单调栈', 'Monotonic Stack', 2, 'O(n)', 'O(n)', [], ['栈', '最近更大元素'], '弹栈不是丢信息，而是在结算“下一个更大元素”的答案。', true],
  ['monotonic-queue', 'stack-heap-hash', '单调队列', 'Monotonic Deque', 2, 'O(n)', 'O(k)', ['monotonic-stack', 'sliding-window'], ['双端队列', '窗口最值'], '队首永远是窗口最大，队尾淘汰永远不可能再当冠军的元素。', true],
  ['expression-eval', 'stack-heap-hash', '栈实现表达式求值', 'Stack Calculator', 2, 'O(n)', 'O(n)', [], ['运算符优先级', '栈'], '当前运算符优先级更高时先结算栈顶，用栈延迟计算。'],
  ['lru-cache', 'stack-heap-hash', 'LRU 缓存', 'LRU Cache', 3, 'get/put O(1)', 'O(capacity)', ['hash-table', 'reverse-linked-list'], ['哈希表', '双向链表', '设计'], '哈希表负责 O(1) 定位，双向链表负责 O(1) 挪动最近使用顺序。', true],
  ['hash-table', 'stack-heap-hash', '哈希表与线性探测', 'Hash Table · Linear Probing', 1, '均摊 O(1) · 最坏 O(n)', 'O(m)', [], ['哈希函数', '冲突处理'], '冲突不是例外而是常态；看清空位、墓碑与装载因子的关系。'],
  ['heap-operations', 'stack-heap-hash', '二叉堆上浮与下沉', 'Binary Heap · Swim & Sink', 1, '插入/删除 O(log n)', 'O(n)', ['tree-bfs'], ['完全二叉树', '优先队列'], '数组存完全二叉树，泳与沉都在修复父子大小关系。', true],
  ['top-k-stream', 'stack-heap-hash', '数据流第 K 大', 'Top K in a Stream', 2, '每次 O(log k)', 'O(k)', ['heap-operations'], ['小顶堆', 'Top K'], '只保留最大的 k 个元素，堆顶就是目前第 k 大的门槛。'],
  ['trie', 'stack-heap-hash', '字典树', 'Trie · Prefix Tree', 2, 'O(词长)', 'O(字符集 × 词长)', ['tree-bfs'], ['多叉树', '前缀'], '把公共前缀合并成一条树枝，查询沿字符路径向下走。', true],
  ['min-stack', 'stack-heap-hash', '最小栈', 'Min Stack', 1, 'push/pop/min O(1)', 'O(n)', [], ['辅助栈', '设计'], '辅助栈栈顶同步记录当前主栈的历史最小值。'],

  ['merge-sort', 'sort-string', '归并排序', 'Merge Sort', 1, 'O(n log n)', 'O(n)', ['tree-dfs'], ['分治', '稳定排序', '双指针'], '先分后合，两个有序小数组的双指针合并就是分治底座。', true],
  ['quicksort', 'sort-string', '快速排序', 'Quicksort', 1, '平均 O(n log n) · 最坏 O(n²)', 'O(log n)', [], ['分治', 'partition', '枢轴'], 'partition 一次就把枢轴放到最终位置；理解退化和随机化。', true],
  ['heapsort', 'sort-string', '堆排序', 'Heapsort', 2, 'O(n log n)', 'O(1)', ['heap-operations'], ['原地排序', '自底向上建堆'], '从最后一个非叶子向前建堆，再不断把堆顶换到末尾。'],
  ['counting-sort', 'sort-string', '计数排序', 'Counting Sort', 1, 'O(n + k)', 'O(k)', [], ['频次统计', '非比较排序'], '跳过两两比较，用值域频次直接统计位置。'],
  ['inversion-count', 'sort-string', '分治统计逆序对', 'Count Inversions', 2, 'O(n log n)', 'O(n)', ['merge-sort'], ['归并扩展', '跨左右统计'], '右边元素被放到前面时，未归完的左半段全部构成逆序对。'],
  ['quickselect', 'sort-string', '快速选择', 'Quickselect', 2, '平均 O(n)', 'O(log n)', ['quicksort'], ['partition', '减治'], '只递归进包含第 k 名的那一半，另一半直接丢掉。'],
  ['kmp-search', 'sort-string', 'KMP 字符串匹配', 'Knuth–Morris–Pratt', 3, 'O(n + m)', 'O(m)', ['prefix-sum'], ['最长相等前后缀', '自动机'], '失配时主串指针不回退，用 next 数组把模式串滑到下一个可试位置。', true],

  ['tree-dfs', 'tree', '二叉树 DFS 遍历', 'Binary Tree DFS', 1, 'O(n)', 'O(h)', [], ['前中后序', '递归栈'], '访问动作放在递归哪一行，就得到前序、中序还是后序。', true],
  ['tree-bfs', 'tree', '二叉树层序遍历', 'Level-Order Traversal', 1, 'O(n)', 'O(n)', [], ['队列', '按层切分'], '记录每轮队列长度，就能把平铺的 BFS 切成一层一层。', true],
  ['max-depth', 'tree', '最大深度与分解问题', 'Maximum Depth · Bottom-up', 1, 'O(n)', 'O(h)', ['tree-dfs'], ['后序', '子问题返回值'], '左子树深度与右子树深度算好交回来，本节点加一。', true],
  ['lca', 'tree', '最近公共祖先', 'Lowest Common Ancestor', 2, 'O(n)', 'O(h)', ['max-depth'], ['后序返回值', '目标传播'], '每个节点向上汇报“我找到的目标”，两个非空汇报在祖先交汇。'],
  ['bst-search-insert', 'tree', 'BST 查找与插入', 'Binary Search Tree Basics', 1, '平均 O(h)', 'O(h)', ['binary-search', 'tree-dfs'], ['左小右大', '递归定位'], 'BST 把比较结果直接变成方向选择；插入总是落在空指针处。', true],
  ['bst-delete', 'tree', 'BST 删除节点', 'Delete from BST', 2, '平均 O(h)', 'O(h)', ['bst-search-insert'], ['三种情形', '后继替代'], '左右孩子都在时用右子树最小值顶替，再删除那个替身。'],
  ['validate-bst', 'tree', '验证二叉搜索树', 'Validate BST with Bounds', 2, 'O(n)', 'O(h)', ['bst-search-insert'], ['上下界传递', '局部不等于全局'], '只比父节点不够：左子树所有值都必须小于祖先下界。'],
  ['avl-rotation', 'tree', 'AVL 旋转再平衡', 'AVL Rotations', 3, 'O(log n)', 'O(log n)', ['bst-search-insert'], ['平衡因子', 'LL/RR 旋转'], '插入后沿递归返回检查平衡因子，用单旋或双旋恢复高度差。'],
  ['segment-tree', 'tree', '线段树', 'Segment Tree', 3, '查询/更新 O(log n)', 'O(n)', ['tree-dfs'], ['区间分解', '懒标记思想'], '每个节点保管一段区间的汇总值，查询只拼接 O(log n) 个片段。'],
  ['fenwick-tree', 'tree', '树状数组', 'Fenwick Tree · BIT', 3, '查询/单点改 O(log n)', 'O(n)', ['prefix-sum'], ['lowbit', '区间管辖'], '用二进制最低位 lowbit 决定每个格子管到哪一段。'],

  ['islands-dfs', 'graph-base', '岛屿数量：网格 DFS', 'Number of Islands', 1, 'O(mn)', 'O(mn)', ['tree-dfs'], ['淹没法', '四方向'], '发现陆地就沿四方向把整座岛沉下去，避免重复计数。', true],
  ['grid-bfs', 'graph-base', '网格 BFS 最短路', 'Unweighted Grid BFS', 1, 'O(mn)', 'O(mn)', ['tree-bfs'], ['无权最短路', '距离表'], '第一次到达某格就是最短步数；父指针把路径还原出来。', true],
  ['multi-source-bfs', 'graph-base', '多源 BFS', 'Multi-source BFS', 2, 'O(mn)', 'O(mn)', ['grid-bfs'], ['同时入队', '最近距离'], '把所有源头一开始同时放进队列，等价于造一个超级源点。'],
  ['graph-dfs', 'graph-base', '图 DFS 与访问状态', 'Graph DFS & Colors', 1, 'O(V + E)', 'O(V)', ['tree-dfs'], ['邻接表', '白灰黑'], '树不会绕回祖先，图会；白未访、灰在栈、黑完成解决回边误判。', true],
  ['cycle-directed', 'graph-base', '有向图环检测', 'Directed Cycle Detection', 2, 'O(V + E)', 'O(V)', ['graph-dfs'], ['三色标记', '递归栈路径'], '只有撞上灰色节点才说明走回当前递归路径形成环。', true],
  ['topological-sort', 'graph-base', '拓扑排序', 'Topological Sort · Kahn', 2, 'O(V + E)', 'O(V)', ['tree-bfs', 'cycle-directed'], ['入度', '依赖剥离'], '不断删掉入度为 0 的节点；删不完说明依赖里有环。', true],
  ['bipartite-check', 'graph-base', '二分图染色判定', 'Bipartite Graph Check', 2, 'O(V + E)', 'O(V)', ['graph-dfs'], ['二染色', '奇环'], '相邻节点染相反色，冲突即存在奇数环。'],
  ['union-find', 'graph-base', '并查集与路径压缩', 'Union-Find · Disjoint Set', 2, '近 O(1) 均摊', 'O(n)', [], ['森林', 'find/union'], '把集合看成树：找根判断同组，接根合并两组。', true],
  ['tarjan-scc', 'graph-base', 'Tarjan 强连通分量', 'Tarjan SCC', 3, 'O(V + E)', 'O(V)', ['cycle-directed'], ['DFS 序', 'lowlink', '栈'], 'lowlink 记录能退回的最高祖先，栈顶到当前帧切出一个强连通分量。'],

  ['dijkstra', 'graph-opt', 'Dijkstra 最短路径', 'Dijkstra · Priority Queue', 2, 'O((V+E) log V)', 'O(V)', ['heap-operations', 'grid-bfs'], ['松弛', '贪心距离'], '每次确定当前最近的未确定点；非负边保证它以后不会再被改小。', true],
  ['zero-one-bfs', 'graph-opt', '0-1 BFS', '0–1 BFS · Deque', 2, 'O(V + E)', 'O(V)', ['grid-bfs', 'dijkstra'], ['双端队列', '权重 0/1'], '0 边插队首、1 边排队尾，用双端队列替代堆的退化最短路。'],
  ['bellman-ford', 'graph-opt', 'Bellman-Ford', 'Bellman–Ford', 3, 'O(VE)', 'O(V)', ['dijkstra'], ['全边松弛', '负权边', '负环'], '允许边权为负时放弃贪心顺序，老老实实做 |V|-1 轮全边松弛。'],
  ['floyd-warshall', 'graph-opt', 'Floyd 多源最短路', 'Floyd–Warshall', 2, 'O(V³)', 'O(V²)', ['graph-dfs'], ['中转点', '动态规划雏形'], '外层枚举允许使用的中转点 k，逐格尝试绕路是否更短。'],
  ['kruskal', 'graph-opt', 'Kruskal 最小生成树', 'Kruskal MST', 2, 'O(E log E)', 'O(V)', ['union-find', 'merge-sort'], ['边排序', '并查集避环'], '从小到大挑边，只要两端还不连通就把它接上。', true],
  ['prim', 'graph-opt', 'Prim 最小生成树', 'Prim MST', 2, 'O((V+E) log V)', 'O(V)', ['heap-operations', 'dijkstra'], ['切分定理', '扩张蓝边'], '从一棵节点树开始，每次挑连接树内外的最短边长出来。'],
  ['a-star', 'graph-opt', 'A* 启发式搜索', 'A* Search · f = g + h', 3, '依赖启发函数', 'O(V)', ['grid-bfs', 'dijkstra'], ['估价函数', '启发方向'], '在真实代价 g 上加一个不高估的估计 h，让搜索先朝终点走。'],
  ['max-flow', 'graph-opt', '最大流：Edmonds-Karp', 'Max Flow · Augmenting Paths', 3, 'O(VE²)', 'O(V²)', ['grid-bfs'], ['残余网络', '反向边'], '沿残余网络反复找增广路；反向边允许反悔之前的分流。'],

  ['subsets', 'backtrack', '子集：选与不选', 'Subsets · Decision Tree', 1, 'O(2ⁿ)', 'O(n)', ['tree-dfs'], ['决策树', '回溯'], '每个元素走一条选与不选的分支，到达节点就是答案。', true],
  ['permutations', 'backtrack', '全排列', 'Permutations', 1, 'O(n·n!)', 'O(n)', ['subsets'], ['used 数组', '顺序敏感'], '每一层挑一个还没用过的数；递归回来撤销标记。', true],
  ['combination-sum', 'backtrack', '组合总和', 'Combination Sum', 2, '指数级剪枝', 'O(n)', ['subsets'], ['start 下标', '剩余目标和'], '用 start 禁止回头选旧元素，用剩余目标剪掉超支分支。'],
  ['n-queens', 'backtrack', 'N 皇后', 'N-Queens', 2, 'O(n!)', 'O(n)', ['permutations'], ['逐行放置', '冲突集合'], '一行只放一个皇后，列与两条对角线用三个集合 O(1) 判冲突。', true],
  ['sudoku', 'backtrack', '数独回溯沙盘', 'Sudoku Backtracking (4×4)', 2, '指数级约束搜索', 'O(n²)', ['n-queens'], ['候选位', '最小剩余值'], '先找空格，再依次试不冲突的数字；同样框架可直接放大到 9×9。'],
  ['generate-parentheses', 'backtrack', '括号生成', 'Generate Parentheses', 1, '卡特兰数级', 'O(n)', ['subsets'], ['左括号额度', '配对约束'], '左括号不超 n，右括号任何时候不能超过左括号，合法串自然生成。'],
  ['word-search', 'backtrack', '单词搜索', 'Word Search in Grid', 2, 'O(mn·4ˡ)', 'O(l)', ['islands-dfs', 'subsets'], ['网格 DFS', '原地改标记'], '把走过的格子临时写成 visited，返回前恢复原字符。'],

  ['fibonacci-dp', 'dp', '重叠子问题与备忘录', 'Overlapping Subproblems & Memo', 1, 'O(n)', 'O(n)', ['tree-dfs'], ['记忆化', '递归树剪枝'], '同一棵子问题树被反复展开；备忘录把重复子树收成一次查表。', true],
  ['house-robber', 'dp', '打家劫舍', 'House Robber', 1, 'O(n)', 'O(n)', ['fibonacci-dp'], ['相邻互斥', '线性 DP'], '偷当前还是跳过当前？两种选择取最大，就是线性 DP 最小模型。'],
  ['max-subarray', 'dp', '最大子数组和', 'Kadane · Maximum Subarray', 1, 'O(n)', 'O(1)', ['house-robber'], ['Kadane', '以 i 结尾'], '负贡献只会拖后腿：前缀变负就清零重开。'],
  ['lis', 'dp', '最长递增子序列', 'Longest Increasing Subsequence', 2, 'O(n²)', 'O(n)', ['max-subarray'], ['以 i 结尾', '前驱还原'], 'dp[i] 只看所有 j<i 且值更小的状态，再用 parent 找回完整序列。', true],
  ['knapsack-01', 'dp', '0-1 背包', '0–1 Knapsack', 2, 'O(n·W)', 'O(nW) → O(W)', ['fibonacci-dp'], ['每件一次', '容量倒序'], '容量倒序遍历保证每件物品在这一轮只会被拿一次。', true],
  ['coin-change', 'dp', '零钱兑换', 'Coin Change · Unbounded', 2, 'O(n·amount)', 'O(amount)', ['knapsack-01'], ['完全背包', '最少硬币'], '求最少枚数而不是方案数；容量正序让同一枚硬币可反复使用。', true],
  ['edit-distance', 'dp', '编辑距离', 'Edit Distance', 2, 'O(mn)', 'O(mn)', ['lcs'], ['删/插/替', '二维状态'], 'dp[i][j] 表示两个前缀互相转化最少步数，最后一格对应三种操作。', true],
  ['lcs', 'dp', '最长公共子序列', 'Longest Common Subsequence', 2, 'O(mn)', 'O(mn)', ['tree-dfs'], ['字符相等/不等', '路径回溯'], '末尾字符相等就共享这个配对，不等则比较删掉左边或右边。', true],
  ['unique-paths', 'dp', '网格不同路径', 'Unique Paths · Grid DP', 1, 'O(mn)', 'O(mn)', ['max-subarray'], ['网格状态转移', '累加来源'], '到每格的路只能从上边或左边来，所以方案数就是两者之和。'],
  ['stock-cooldown', 'dp', '股票状态机 DP', 'Stock Cooldown · State Machine', 3, 'O(n)', 'O(1)', ['house-robber'], ['持有/空仓/冷冻', '状态转移'], '把每天收盘处境拆成互斥状态，只允许合法边在状态间转移。'],
  ['burst-balloons', 'dp', '区间 DP：戳气球', 'Burst Balloons · Interval DP', 3, 'O(n³)', 'O(n²)', ['knapsack-01'], ['最后一步', '开区间端点'], '正着想第一个戳谁太乱；倒着想区间 (i,j) 最后一个被戳谁。'],
  ['palindrome-dp', 'dp', '最长回文子串：区间 DP', 'Palindromic Substring DP', 2, 'O(n²)', 'O(n²)', ['edit-distance'], ['区间长度递增', '中心对角线'], '内层区间先算好，外层才判断两端相等后能否扩一圈。'],

  ['interval-scheduling', 'greedy-math', '无重叠区间调度', 'Interval Scheduling', 1, 'O(n log n)', 'O(1) 排序外', ['merge-sort'], ['按右端点排序', '交换论证'], '按结束最早排序并贪掉当前能兼容的区间，给后面留最多空间。', true],
  ['merge-intervals', 'greedy-math', '合并区间', 'Merge Intervals', 1, 'O(n log n)', 'O(n)', ['interval-scheduling'], ['区间排序', '首尾相接'], '按左端点排好后，重叠区间只需向右扩张右边界。'],
  ['jump-game', 'greedy-math', '跳跃游戏', 'Jump Game', 1, 'O(n)', 'O(1)', ['interval-scheduling'], ['最远可达', '覆盖边界'], '不模拟每一跳，只维护当前位置能覆盖到的最远距离。'],
  ['jump-game-ii', 'greedy-math', '跳跃游戏 II', 'Jump Game II', 2, 'O(n)', 'O(1)', ['jump-game'], ['贪心分层', '当前跳跃边界'], '在上一层跳跃覆盖范围内预先算出下一层最远能到哪里。'],
  ['gcd-euclid', 'greedy-math', '欧几里得辗转相除', 'Euclidean Algorithm', 1, 'O(log min(a,b))', 'O(1)', [], ['矩形切正方形', '余数'], '把求公因数画成不断切正方形：剩下的最小正方形边长就是答案。'],
  ['sieve-primes', 'greedy-math', '埃氏筛法', 'Sieve of Eratosthenes', 1, 'O(n log log n)', 'O(n)', [], ['素数倍数', '从 p² 起步'], '每个素数只负责划掉它的倍数；p² 之前的倍数早已被更小素数划过。'],
  ['mod-pow', 'greedy-math', '快速幂取模', 'Binary Exponentiation', 1, 'O(log b)', 'O(1)', ['binary-search'], ['平方翻倍', '二进制分解'], '把指数按二进制拆开，底数不断平方，对应位为 1 就乘进答案。']
]

export const CATALOG: CatalogItem[] = RAW.map(([id, group, title, en, level, time, space, prereq, tags, summary, spine]) => ({
  id, group, title, en, level, time, space, prereq, tags, summary, ...(spine ? { spine: true } : {})
}))

export const CATALOG_BY_ID: Record<string, CatalogItem> = Object.fromEntries(
  CATALOG.map((item) => [item.id, item])
)

export function catalogItem(id: string): CatalogItem {
  const item = CATALOG_BY_ID[id]
  if (!item) throw new Error(`Unknown catalog algorithm: ${id}`)
  return item
}

export const GROUP_BY_ID: Record<GroupId, GroupMeta> = Object.fromEntries(
  GROUPS.map((group) => [group.id, group])
) as Record<GroupId, GroupMeta>
