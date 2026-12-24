'use strict';
/* config.js — 全局命名空间、物理参数与四海区色彩脚本 */
(() => {
  globalThis.G = globalThis.G || {};
  const G = globalThis.G;

  const GRAV = 8 * 2.35 / (0.66 * 0.66);
  G.CFG = {
    LANE: 2.3,               // 车道中心 x = -2.3 / 0 / +2.3（左手边是海）
    ROAD_HALF: 3.95,         // 路面半宽
    CURB_X: 4.1,             // 路缘石
    GUARD_X: 4.95,           // 海侧护栏位置
    BANK_R: 5.2,             // 陆侧矮墙/花坛起点

    V0: 17.5, VMAX: 31, V_DIST: 3200,
    LANE_SPEED: 13.5,

    JUMP_H: 2.35, JUMP_T: 0.66,
    GRAVITY: GRAV,
    JUMP_V: GRAV * 0.66 / 2,
    FLAP_V: 11.4,            // 空中二次振翅
    GLIDE_G: 7.2,            // 展翼滑翔重力
    GLIDE_FALL: -3.1,        // 滑翔最大下落
    DIVE_V: -31,             // 俯冲下落
    SLIDE_T: 0.64,           // 贴地低伏滑行时长
    NORMAL_H: 1.95,          // 角色碰撞高度
    SLIDE_H: 0.85,
    SPRING_V: 18.5,          // 冲浪跳台起跳速度
    FLY_G: 14.5,             // 跳台滑翔段重力
    FLY_MIN_T: 1.25,         // 跳台飞行保底滞空

    SURGE_T: 2.0,            // 顺风加速时长
    COMBO_T: 3.4,            // 连击保持时长
    COMBO: [0, 8, 20, 38, 62, 95, 138, 195],  // ×1..×8 阈值
    FEVER_T: 7.4,            // 「乘风逐浪」狂潮时长
    FEVER_SPEED: 1.28,
    INVULN_T: 1.55,

    ZONE_LEN: 560,           // 每个海区距离长度（米），循环四海域
    SURGE_FIRST: 250,        // 首次风暴巨浪距离
    SURGE_EVERY: 460,        // 之后每隔多少米来一次
    SURGE_LEN_T: 15.5,       // 巨浪追击持续秒数
    GLYPH_EVERY: 62,         // 四字收集间隔（米）
  };

  G.GLYPHS = ['乘', '风', '逐', '浪'];

  /* 四个海岸海区：颜色对齐 paint.js 共享 uniform（sunI 乘 .82、hemi 乘 .8） */
  G.ZONES = [
    {
      key: 'azure', roman: 'I', name: '晴空海岸', sub: '碧海白帆 · 出发去追鱼群',
      skyA: '#1b82d8', skyB: '#cdeee8', sun: '#fff0cb', fog: '#a8e3df',
      deep: '#064f63', mid: '#0e93aa', top: '#7ef0e6',
      sunI: 2.35, hemi: .84, fogD: .0031, glow: .30, cau: .62, stars: 0, cloud: 1.05,
      sunDir: [-.45, .62, -.64], seaLevel: -2.1,
      sand: '#f1dfb6', road: '#efe4cf', wall: '#fbf3e4', roof: '#c85135',
      umbrellaA: '#e14b3b', umbrellaB: '#f7efe0', night: 0,
    },
    {
      key: 'sail', roman: 'II', name: '午后白帆', sub: '金风热流 · 帆船竞逐的海湾',
      skyA: '#2b78c8', skyB: '#ffe3b0', sun: '#ffd07c', fog: '#f4d49d',
      deep: '#0a5578', mid: '#1c8ca8', top: '#9be8df',
      sunI: 2.45, hemi: .80, fogD: .0033, glow: .36, cau: .68, stars: 0, cloud: 1.2,
      sunDir: [-.52, .50, -.69], seaLevel: -2.1,
      sand: '#efd19a', road: '#e9d6b5', wall: '#f8e7cb', roof: '#b9432e',
      umbrellaA: '#f0932b', umbrellaB: '#fff3d6', night: 0,
    },
    {
      key: 'dusk', roman: 'III', name: '橘子晚霞', sub: '长堤灯串 · 追着落日骑',
      skyA: '#5b3d91', skyB: '#ff9b57', sun: '#ffbb66', fog: '#e89c82',
      deep: '#4f3f78', mid: '#c96b72', top: '#ffc27d',
      sunI: 2.3, hemi: .76, fogD: .0038, glow: .62, cau: .55, stars: .12, cloud: 1.15,
      sunDir: [-.30, .17, -.94], seaLevel: -2.1,
      sand: '#e4b184', road: '#c99c74', wall: '#f3d2b0', roof: '#9e3b32',
      umbrellaA: '#d94f3d', umbrellaB: '#ffe6bf', night: .35,
    },
    {
      key: 'harbor', roman: 'IV', name: '蓝调渔火', sub: '灯影渔港 · 星光落在海面上',
      skyA: '#14234f', skyB: '#5269a8', sun: '#bfd4ff', fog: '#3c5385',
      deep: '#0b2447', mid: '#1b5d88', top: '#74d6e8',
      sunI: 1.6, hemi: .66, fogD: .0042, glow: 1.12, cau: .55, stars: 1.0, cloud: .55,
      sunDir: [-.34, .56, -.76], seaLevel: -2.1, moon: true,
      sand: '#8fa0b8', road: '#8b96ad', wall: '#b9c4d8', roof: '#3b4c78',
      umbrellaA: '#3e6ea8', umbrellaB: '#d7e3f2', night: 1.0,
    },
  ];
})();
