'use strict';
/* config.js — 全局命名空间、可调参数与五章色彩脚本 */
(() => {
globalThis.G = globalThis.G || {};
const G = globalThis.G;

G.CFG = {
  LANE: 2.4,          // 车道宽（3 条车道中心 x = -2.4 / 0 / 2.4）
  ROAD: 4.0,          // 路面半宽
  BANK_X: 4.05,       // 路缘浅滩起点
  CURTAIN_X: 8.2,     // 两侧特征帘/水幕距离
  CURTAIN_H: 13,      // 侧帘高度
  TURN_R: 10.5,       // 转角圆弧半径
  CORNER_R: 12.8,     // 转角广场圆盘半径

  V0: 18, VMAX: 33, V_DIST: 3200,   // 初速 18 m/s，第一只小 Boss 约 20 秒遇到

  JUMP_H: 2.35,       // 跳跃高度
  JUMP_T: 0.66,       // 跳跃滞空
  JUMP2_V: 11.2,      // 二段振翅初速
  GLIDE_G: 7.5,       // 蝉翼滑翔时的重力（普通重力约 42）
  GLIDE_FALL: -3.4,   // 滑翔最大下落速度
  DIVE_V: -27,        // 俯冲速度
  ROLL_T: 0.58,       // 贴地翻滚/滑行时间
  LANE_T: 0.14,       // 换道时间
  SPRING_K: 1.85,     // 荷叶/竹弹簧弹射倍率
  SURGE_T: 1.35,      // 风环加速时长

  COMBO: [0, 10, 26, 48, 78, 115, 160, 220],
  COMBO_T: 3.2,
  FEVER_T: 6.8,
  FEVER_GAIN: { dew: .009, big: .065, near: .06, perfect: .05, stomp: .09, smash: .018, chest: .09 },
};

G.gravity = 8 * G.CFG.JUMP_H / (G.CFG.JUMP_T * G.CFG.JUMP_T);
G.jumpV = G.gravity * G.CFG.JUMP_T / 2;

/* 五个章节的世界配色（对齐《借殼逃生》双灯配方：sunI 乘 .82、hemi 乘 .8，glow 克制防止白面泛光洗白） */
G.ZONES = [
  {
    key: 'bamboo', name: '青竹林', sub: '晨光破晓 · 竹涛试锋', boss: '青刃螳螂 · 阿刃', topic: '数学 · 哈希 · 贪心',
    skyA: '#2f9be0', skyB: '#d4f4e4', sun: '#fff0cf', fog: '#9adfc9',
    deep: '#0b5d4e', mid: '#26a884', top: '#9cf5d4',
    sunI: 3.05, hemi: 1.0, fogD: .0070, glow: .22, cau: .85, stars: 0, sunDir: [-.34, .80, .49],
    roadTint: '#ded8cc', bank: '#7fb36a',
    curtain: 'mist', cloudAmt: .85,
  },
  {
    key: 'lotus', name: '荷塘月色', sub: '月照清塘 · 蛙鼓莲灯', boss: '鼓腹蛙 · 卜卜', topic: '双指针 · 滑动窗口',
    skyA: '#0b1540', skyB: '#4c6cb4', sun: '#b8d0ff', fog: '#28467e',
    deep: '#072349', mid: '#145c8e', top: '#7fd8f5',
    sunI: 1.85, hemi: .68, fogD: .0076, glow: .95, cau: .7, stars: .9, sunDir: [.30, .68, .67],
    roadTint: '#d8e4f6', bank: '#2c6f86', moon: true,
    curtain: 'water', cloudAmt: .4,
  },
  {
    key: 'rice', name: '稻田风车', sub: '金浪千重 · 热风断镰', boss: '断风螳螂王 · 十万八', topic: '单调栈 · 二分答案',
    skyA: '#3482d8', skyB: '#ffe0a6', sun: '#ffd07a', fog: '#ecc88c',
    deep: '#9c5a1c', mid: '#d98f32', top: '#ffe9ad',
    sunI: 3.1, hemi: .95, fogD: .0068, glow: .28, cau: .8, stars: 0, sunDir: [-.42, .56, .74],
    roadTint: '#e6dcc4', bank: '#d8a548',
    curtain: 'wheat', cloudAmt: 1.0,
  },
  {
    key: 'firefly', name: '萤火谷', sub: '流萤星海 · 雾链玄咒', boss: '玄鳞蛇巫 · 缠叟', topic: '动态规划 · BFS 最短路',
    skyA: '#131a45', skyB: '#4d448f', sun: '#b8ccff', fog: '#2d3468',
    deep: '#0e2440', mid: '#1d6d7a', top: '#8ff5f0',
    sunI: 1.65, hemi: .60, fogD: .0080, glow: 1.08, cau: .7, stars: 1.0, sunDir: [.36, .64, .66], moon: true,
    roadTint: '#c4deea', bank: '#264c5c',
    curtain: 'spore', cloudAmt: .35,
  },
  {
    key: 'falls', name: '瀑布天阶', sub: '云海飞泉 · 老槐蝉歌', boss: '鸟长老 · 苍羽', topic: '贪心进阶 · 综合试炼',
    skyA: '#3487d6', skyB: '#ffe6c8', sun: '#ffe0a3', fog: '#dfd6c6',
    deep: '#1d6c8c', mid: '#49b5cc', top: '#fff5dc',
    sunI: 2.85, hemi: 1.05, fogD: .0064, glow: .28, cau: .85, stars: 0, sunDir: [-.28, .62, .73],
    roadTint: '#ded8cc', bank: '#6fa8a0',
    curtain: 'falls', cloudAmt: 1.2,
  },
];

/* 路面主题参数（交给 tex.js 画手绘贴图；band 为完整 rgba 字符串，ink 为前缀） */
G.ROAD_STYLE = {
  bamboo:  { base: '#f2e9d2', tintA: '#f8f1de', tintB: '#e8dcc0', ink: 'rgba(26,98,158,',  band: 'rgba(26,98,158,.62)', bandDot: '#fbf5e6', curb: '#1f6f9e', grout: 'rgba(110,116,106,.45)', motif: 'bamboo', emissive: 0 },
  lotus:   { base: '#e6eefb', tintA: '#f1f5ff', tintB: '#d8e4f6', ink: 'rgba(42,76,172,',  band: 'rgba(42,76,172,.6)',  bandDot: '#f2f7ff', curb: '#2a4ea8', grout: 'rgba(88,106,152,.42)', motif: 'lotus',  emissive: .2 },
  rice:    { base: '#f4ebd6', tintA: '#fbf4e3', tintB: '#eae0c6', ink: 'rgba(30,96,162,',  band: 'rgba(30,96,162,.62)', bandDot: '#fcf5e2', curb: '#b84420', grout: 'rgba(120,110,92,.42)', motif: 'wheat',  emissive: 0 },
  firefly: { base: '#2c5068', tintA: '#345c78', tintB: '#26475e', ink: 'rgba(126,255,236,', band: 'rgba(92,232,255,.5)', bandDot: '#d9fff8', curb: '#2ad8c8', grout: 'rgba(20,44,64,.55)', motif: 'rune',   emissive: .52 },
  falls:   { base: '#f3ecdc', tintA: '#fbf6ea', tintB: '#e7ddc6', ink: 'rgba(34,104,176,', band: 'rgba(34,104,176,.62)', bandDot: '#fbf2dc', curb: '#2866a8', grout: 'rgba(110,114,124,.42)', motif: 'cloud', emissive: .06 },
};

/* 角色名 */
G.HERO = { bird: '青羽', cicada: '小满' };

})();
