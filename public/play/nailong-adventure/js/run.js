// Distances are authoritative: simulation, camera and scenery all use metres.
export const chapters = [
  [
    '云朵牧场',
    '春 · 破壳',
    '风车转过第一圈，草尖上有一枚春天。',
    '花瓣',
    'f9a978',
    '57bee8',
    'fff4cb',
    '80c74d',
    'f3cd86',
    'ffe1a6',
    'fdf5d5',
    '558a68',
  ],
  [
    '潮汐海岸',
    '夏 · 踏浪',
    '白帆在左，灯塔在右，海风从领口钻进来。',
    '晴潮',
    'f98352',
    '29b9ed',
    'fff2ca',
    '16c9c1',
    'ffde96',
    'fff4bd',
    'fff3ce',
    '2899a0',
  ],
  [
    '深蓝海底',
    '夏 · 潜游',
    '在鲸鱼的影子里，听见了自己的心跳。',
    '气泡',
    '59fadd',
    '073572',
    '2bbbc6',
    '116f8b',
    '399caa',
    '61bbc1',
    'a4fff1',
    '136480',
  ],
  [
    '琥珀雨林',
    '秋 · 展翼',
    '雨水敲响木桥，金色的叶子贴上翅膀。',
    '细雨',
    'ffb449',
    '477779',
    'ffdaa0',
    '34816b',
    'b66a3f',
    'ce8651',
    'ffdb97',
    '206253',
  ],
  [
    '风起高原',
    '冬 · 越岭',
    '越过最后一道雪线，风把小小的脚印吹上天。',
    '飞雪',
    'ffa65d',
    '598acb',
    'ffdcbe',
    'd2effa',
    '9ec9e2',
    'c7e6ef',
    'fffaf4',
    '688fb0',
  ],
  [
    '极光天穹',
    '终章 · 归星',
    '星星落在身后，原来一路的脚印也会发光。',
    '星尘',
    '72ffdb',
    '100f41',
    '5152a1',
    '242661',
    '454695',
    '5360a8',
    '97fff6',
    '27205c',
  ],
].map(([title, age, poem, weather, ...palette], i) => {
  const [accent, sky, mist, land, road, tile, line, hill] = palette.map((c) => '#' + c);
  return { i, title, age, poem, weather, accent, sky, mist, land, road, tile, line, hill };
});
export const section = 360,
  total = section * chapters.length,
  width = 2.55,
  tick = 1 / 120;
export const powers = { shield: '泡泡护盾', magnet: '星光磁铁', dash: '流星冲刺', fruit: '甜桃补心' };
export const chapterAt = (d) => Math.min(chapters.length - 1, Math.floor(d / section));
export const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
// Every row has an explicit route. The two full-width patterns teach jump and duck.
export function chart(seed = 42) {
  const random = rng(seed),
    items = [],
    rows = [];
  let lane = 1;
  const put = (s, lane, kind, y = 0) => items.push({ s, lane, kind, y, used: false });
  for (let c = 0; c < chapters.length; c++) {
    const base = c * section;
    for (let r = 0; r < 12; r++) {
      const s = base + 27 + r * 28;
      const action = r === 2 || r === 8 ? 'jump' : r === 5 || r === 10 ? 'duck' : 'turn';
      const prev = lane;
      if (action === 'turn' && !(r === 0 && c === 0)) lane = lane === 1 ? (random() < 0.5 ? 0 : 2) : 1;
      rows.push({ s, lane, action });
      if (action !== 'turn') {
        for (let k = 0; k < 3; k++) put(s, k, action === 'jump' ? 'log' : 'gate');
      } else if (r !== 0 || c !== 0) {
        put(s, prev, 'block');
        if (c > 0 && r !== 7 && random() < 0.35 + c * 0.07) put(s, 3 - prev - lane, 'block');
      }
      for (let j = -2; j <= 1; j++) {
        const reward =
          r === 7
            ? 'seal'
            : r === 1
              ? ['magnet', 'shield', 'dash'][c % 3]
              : r === 9
                ? 'fruit'
                : r === 4
                  ? ['shield', 'dash', 'magnet'][c % 3]
                  : 'star';
        if (j === 0 && action === 'duck') continue;
        if (action === 'duck' && j === 1) continue;
        put(
          s + j * 4.4,
          lane,
          j === 0 ? reward : 'star',
          action === 'jump' ? [1.25, 2.48, 2.85, 2.42][j + 2] : 1.02,
        );
      }
    }
  }
  return { items: items.sort((a, b) => a.s - b.s), rows };
}
export class Run {
  constructor(event = () => {}) {
    this.event = event;
    this.reset();
  }
  reset(seed = 42, auto = false) {
    Object.assign(this, chart(seed), {
      seed,
      auto,
      d: 0,
      time: 0,
      speed: 16,
      chapter: 0,
      x: 0,
      lane: 1,
      y: 0,
      vy: 0,
      jumps: 0,
      slide: 0,
      land: 0,
      immune: 0,
      magnet: 0,
      dash: 0,
      shield: false,
      hearts: 3,
      score: 0,
      stars: 0,
      streak: 0,
      best: 0,
      seals: 0,
      hits: 0,
      rescues: 0,
      done: false,
      paused: false,
      first: 0,
      row: 0,
      bank: 0,
    });
  }
  input(key) {
    if (this.done || this.paused) return;
    if (key === 'left' || key === 'right') this.lane = clamp(this.lane + (key === 'left' ? -1 : 1), 0, 2);
    if (key === 'jump' && this.jumps < 2) {
      this.slide = 0;
      this.vy = this.jumps ? 8.3 : 10.65;
      this.jumps++;
      this.event('jump');
    }
    if (key === 'duck') {
      this.vy = Math.min(-22, this.vy);
      this.slide = 0.72;
    }
  }
  hit() {
    if (this.immune > 0 || this.dash > 0) return;
    this.immune = 1.05;
    if (this.shield) {
      this.shield = false;
      this.event('break');
      return;
    }
    this.hearts--;
    this.hits++;
    this.streak = 0;
    if (!this.hearts) {
      this.hearts = 1;
      this.rescues++;
      this.immune = 2.2;
      this.event('rescue');
    } else this.event('hit');
  }
  get multi() {
    return 1 + Math.min(4, Math.floor(this.streak / 8));
  }
  touch(o) {
    o.used = true;
    const k = o.kind;
    if (k === 'block' || k === 'log' || k === 'gate') {
      if (k === 'block' || (k === 'log' ? this.y < 0.87 : !this.slide || this.y > 0.15)) this.hit();
      else {
        this.score += 125;
        this.event('clear', o);
      }
      return;
    }
    if (k === 'star') {
      this.stars++;
      this.streak++;
      this.best = Math.max(this.streak, this.best);
      this.score += 10 * this.multi;
    }
    if (k === 'fruit') {
      this.hearts = Math.min(3, this.hearts + 1);
      this.score += 100;
    }
    if (k === 'seal') {
      this.seals |= 1 << chapterAt(o.s);
      this.score += 1000;
    }
    if (k === 'magnet') this.magnet = 6;
    if (k === 'shield') this.shield = true;
    if (k === 'dash') this.dash = 4.2;
    this.event(k, o);
  }
  step(dt = tick) {
    if (this.paused || this.done) return;
    this.time += dt;
    for (const k of ['immune', 'magnet', 'dash', 'slide', 'land']) this[k] = Math.max(0, this[k] - dt);
    this.speed = (16 + (8 * this.d) / total) * (this.dash ? 1.32 : 1);
    const row = this.rows[this.row];
    if (row) {
      const eta = (row.s - this.d) / this.speed;
      if (this.auto) {
        if (eta < 0.98) this.lane = row.lane;
        if (eta > 0 && eta < 0.39 && !row.triggered) {
          row.triggered = true;
          this.input(row.action);
        }
      }
      if (eta < -0.2) this.row++;
    }
    this.d = Math.min(total, this.d + dt * this.speed);
    this.x += clamp((this.lane - 1) * width - this.x, -dt * 14, dt * 14);
    this.vy -= 26 * dt;
    this.y += this.vy * dt;
    if (this.y <= 0) {
      if (this.jumps) this.land = 0.19;
      this.vy = this.y = this.jumps = 0;
    }
    if (chapterAt(this.d) !== this.chapter) {
      this.chapter = chapterAt(this.d);
      this.event('chapter', this.chapter);
    }
    while (this.first < this.items.length && this.items[this.first].s < this.d - 7) this.first++;
    for (let n = this.first; n < this.items.length; n++) {
      const o = this.items[n],
        z = o.s - this.d;
      if (z > 2) break;
      if (o.used || z < -0.6) continue;
      const collect = o.y > 0,
        pull = o.kind === 'star' && (this.magnet || this.dash);
      if (
        z > (collect ? 1.15 : 0.53) ||
        (!pull && Math.abs(this.x - (o.lane - 1) * width) > (collect ? 1.11 : 1.18))
      )
        continue;
      if (collect && !pull && Math.abs(o.y - this.y - 1) > 1.38) continue;
      this.touch(o);
    }
    if (this.d >= total) {
      this.done = true;
      this.score += this.hearts * 250;
      this.event('finish');
    }
  }
  advance(dt) {
    if (this.paused || this.done) return;
    this.bank += dt;
    while (this.bank >= tick) {
      this.bank -= tick;
      this.step();
    }
  }
}
