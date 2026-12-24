'use strict';
/* audio.js — 纯 WebAudio 程序化声音：五声古筝拨弦 BGM、环境蝉鸣与风声、全套跑酷 & Boss 音效 */
(() => {
  const PENTA = [0, 2, 4, 7, 9], PENTA_MIN = [0, 3, 5, 7, 10];

  class AudioEngine {
    constructor() {
      this.ctx = null; this.muted = false; this.bgmOn = true;
      try { this.muted = localStorage.getItem('bc_mute') === '1'; } catch (_) {}
      this.root = 62; this.scale = PENTA; this.step = 0; this.nextBeat = 0; this.beatLen = .29; this.mode = 'title';
      this.glideGain = null; this.noiseBuf = null;
    }

    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        const c = this.ctx;
        this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : .72;
        this.comp = c.createDynamicsCompressor();
        this.comp.threshold.value = -14; this.comp.ratio.value = 4;
        this.master.connect(this.comp); this.comp.connect(c.destination);
        this.bgmBus = c.createGain(); this.bgmBus.gain.value = .30; this.bgmBus.connect(this.master);
        this.sfxBus = c.createGain(); this.sfxBus.gain.value = .85; this.sfxBus.connect(this.master);
        // 混响尾音（用简单反馈延迟模拟山谷回声）
        this.delay = c.createDelay(.6); this.delay.delayTime.value = .21;
        this.fb = c.createGain(); this.fb.gain.value = .24;
        this.delayLP = c.createBiquadFilter(); this.delayLP.type = 'lowpass'; this.delayLP.frequency.value = 2600;
        this.delay.connect(this.delayLP); this.delayLP.connect(this.fb); this.fb.connect(this.delay);
        const wet = c.createGain(); wet.gain.value = .22; this.delayLP.connect(wet); wet.connect(this.master);
        this.sfxBus.connect(this.delay); this.bgmBus.connect(this.delay);

        // 2 秒白噪声缓冲
        const N = c.sampleRate * 2; this.noiseBuf = c.createBuffer(1, N, c.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < N; i++) d[i] = Math.random() * 2 - 1;

        // 蝉鸣环境声：窄带噪声 + 38Hz 振幅颤抖 + 慢包络
        this.cicadaGain = c.createGain(); this.cicadaGain.gain.value = .035; this.cicadaGain.connect(this.master);
        const cn = c.createBufferSource(); cn.buffer = this.noiseBuf; cn.loop = true;
        const bp1 = c.createBiquadFilter(); bp1.type = 'bandpass'; bp1.frequency.value = 4450; bp1.Q.value = 14;
        const am = c.createGain(); am.gain.value = .55;
        const lfo = c.createOscillator(); lfo.frequency.value = 41;
        const lfoG = c.createGain(); lfoG.gain.value = .45; lfo.connect(lfoG); lfoG.connect(am.gain);
        const swell = c.createGain(); swell.gain.value = .8;
        const swLfo = c.createOscillator(); swLfo.frequency.value = .17;
        const swG = c.createGain(); swG.gain.value = .35; swLfo.connect(swG); swG.connect(swell.gain);
        cn.connect(bp1); bp1.connect(am); am.connect(swell); swell.connect(this.cicadaGain);
        cn.start(); lfo.start(); swLfo.start();
        // 第二声部（低频蝉音，更浑厚）
        const cn2 = c.createBufferSource(); cn2.buffer = this.noiseBuf; cn2.loop = true;
        const bp2 = c.createBiquadFilter(); bp2.type = 'bandpass'; bp2.frequency.value = 3150; bp2.Q.value = 11;
        const g2 = c.createGain(); g2.gain.value = .38;
        cn2.connect(bp2); bp2.connect(g2); g2.connect(this.cicadaGain); cn2.start();

        // 滑翔风声（持续，按速度调音量）
        this.windGain = c.createGain(); this.windGain.gain.value = 0;
        this.windLP = c.createBiquadFilter(); this.windLP.type = 'bandpass'; this.windLP.frequency.value = 700; this.windLP.Q.value = .8;
        const wn = c.createBufferSource(); wn.buffer = this.noiseBuf; wn.loop = true;
        wn.connect(this.windLP); this.windLP.connect(this.windGain); this.windGain.connect(this.master);
        wn.start();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    }

    toggleMute() {
      this.muted = !this.muted;
      try { localStorage.setItem('bc_mute', this.muted ? '1' : '0'); } catch (_) {}
      if (this.ctx && this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : .72, this.ctx.currentTime, .05);
      return this.muted;
    }

    setBiome(zi) {
      const cfg = [
        { root: 62, scale: PENTA, beat: .28, cicada: .05 },     // 竹：D 宫清亮
        { root: 57, scale: PENTA, beat: .34, cicada: .032 },    // 荷：A 宫夜色舒缓
        { root: 67, scale: PENTA, beat: .25, cicada: .045 },    // 稻：G 宫明快丰收
        { root: 55, scale: PENTA_MIN, beat: .38, cicada: .062 },// 萤：G 羽神秘
        { root: 65, scale: PENTA, beat: .26, cicada: .018 },    // 瀑：F 宫大气 + 水声
      ][zi % 5];
      this.root = cfg.root; this.scale = cfg.scale; this.beatLen = cfg.beat;
      if (this.ctx && this.cicadaGain) this.cicadaGain.gain.setTargetAtTime(cfg.cicada, this.ctx.currentTime, 1.5);
    }

    /* 连续背景更新：speed 0..1（风力）、gliding 0..1、danger 0..1 */
    tick(opts = {}) {
      if (!this.ctx || this.muted) return;
      const c = this.ctx, now = c.currentTime;
      const speed = opts.speed || 0, gl = opts.gliding || 0;
      this.windGain.gain.setTargetAtTime((speed * .06 + gl * .11) * (opts.muteWind ? 0 : 1), now, .15);
      this.windLP.frequency.setTargetAtTime(420 + speed * 700 + gl * 400, now, .2);

      if (!this.bgmOn || opts.bgm === false) return;
      if (this.nextBeat < now) this.nextBeat = now + .05;
      const busy = opts.bgmBusy;
      while (this.nextBeat < now + .18) {
        const t = this.nextBeat, st = this.step++;
        const bar = st % 16;
        // 每小节根音和弦铺底
        if (bar === 0) {
          const deg = [0, 0, 3, 4][Math.floor(st / 16) % 4];
          this.pluck(this.note(deg), t, .55, .055, 'sine', this.bgmBus);
          this.pluck(this.note(deg - 12), t, .9, .06, 'triangle', this.bgmBus);
        }
        // 分解旋律拨弦（国风五声）
        const pattern = [0, -1, 2, -1, 4, 3, 2, -1, 5, -1, 4, 2, -1, 3, 1, -1];
        const idx = pattern[bar];
        if (idx >= 0 && (!busy || bar % 2 === 0)) {
          const oct = (st % 32 >= 16 && bar % 4 === 0) ? 12 : 0;
          this.pluck(this.note(idx) + oct, t + (bar % 2 ? .012 : 0), .8, .11, 'triangle', this.bgmBus);
        }
        this.nextBeat += this.beatLen;
      }
    }

    note(deg) {
      const s = this.scale, n = s.length;
      const oct = Math.floor(deg / n), idx = ((deg % n) + n) % n;
      return this.root + oct * 12 + s[idx];
    }
    midiF(m) { return 440 * Math.pow(2, (m - 69) / 12); }

    /* 古筝拨弦：主弦 + 泛音 + 指甲噪声轻擦 */
    pluck(midi, when, dur = .6, vol = .2, type = 'triangle', bus = null) {
      if (!this.ctx) return;
      const c = this.ctx, t = when ?? c.currentTime, f = this.midiF(midi), out = bus || this.sfxBus;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008);
      g.gain.exponentialRampToValueAtTime(vol * .32, t + dur * .38); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
      const o1 = c.createOscillator(); o1.type = type; o1.frequency.setValueAtTime(f, t);
      const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.setValueAtTime(f * 2.002, t);
      const g2 = c.createGain(); g2.gain.setValueAtTime(vol * .28, t); g2.gain.exponentialRampToValueAtTime(.001, t + dur * .5);
      o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(out);
      o1.start(t); o2.start(t); o1.stop(t + dur + .03); o2.stop(t + dur + .03);
    }

    tone(f0, f1, dur, vol = .2, type = 'sine', delay = 0, bus = null) {
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime + delay, out = bus || this.sfxBus;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(Math.max(20, f0), t);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.012, dur * .2));
      g.gain.exponentialRampToValueAtTime(.0008, t + dur);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .03);
    }

    noise(dur, f0 = 1200, f1 = null, q = 1.2, vol = .25, type = 'bandpass', delay = 0) {
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime + delay, out = this.sfxBus;
      const s = c.createBufferSource(); s.buffer = this.noiseBuf;
      const flt = c.createBiquadFilter(); flt.type = type; flt.Q.value = q;
      flt.frequency.setValueAtTime(f0, t);
      if (f1) flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012);
      g.gain.exponentialRampToValueAtTime(.001, t + dur);
      s.connect(flt); flt.connect(g); g.connect(out);
      s.start(t, Math.random() * 1.2); s.stop(t + dur + .03);
    }

    drum(vol = .5, f0 = 130, delay = 0) { this.tone(f0, 38, .34, vol, 'sine', delay); this.noise(.08, 380, 120, 1, vol * .3, 'lowpass', delay); }
    gong(delay = 0, dur = 3.4, vol = .32) {
      for (const [r, w, d] of [[1, .5, 1], [1.49, .35, .85], [2.17, .28, .7], [2.93, .2, .5], [3.76, .12, .35]]) {
        this.tone(98 * r, 97.2 * r, dur * d, vol * w, 'sine', delay);
      }
      this.noise(.5, 900, 300, .9, vol * .45, 'bandpass', delay);
    }

    sfx(name, a = 0) {
      if (!this.ensure() || this.muted) return;
      switch (name) {
        case 'ui': this.tone(1100, 760, .055, .16, 'triangle'); break;
        case 'start':
          [0, 2, 4, 7, 9, 12].forEach((d, i) => this.pluck(this.root + d + 12, this.ctx.currentTime + i * .065, .8, .22, 'triangle'));
          this.drum(.5, 150); break;
        case 'dew': {
          const idx = Math.min(11, a || 0);
          const m = this.root + 12 + this.scale[idx % 5] + Math.floor(idx / 5) * 12;
          this.tone(this.midiF(m), this.midiF(m) * 1.02, .32, .20, 'sine');
          this.tone(this.midiF(m) * 2, this.midiF(m) * 2, .16, .08, 'sine', .012);
          break;
        }
        case 'jump': this.noise(.22, 600, 2200, 1.2, .24); this.tone(260, 520, .18, .14, 'sine'); break;
        case 'flap2': this.noise(.20, 900, 3200, 1.4, .28); this.tone(440, 880, .2, .14, 'triangle'); this.sfxCicadaPulse(.25); break;
        case 'land': this.tone(150, 70, .12, .2, 'sine'); this.noise(.08, 500, 200, 1, .12); break;
        case 'dive': this.noise(.32, 2400, 320, 1.1, .3); this.tone(700, 180, .28, .16, 'sine'); break;
        case 'spring': this.tone(180, 760, .30, .3, 'sine'); this.tone(360, 1120, .22, .12, 'triangle', .04); break;
        case 'ring': [0, 4, 7, 12, 16].forEach((d, i) => this.pluck(this.root + 12 + d, this.ctx.currentTime + i * .04, .5, .2)); this.noise(.3, 1500, 4200, 1.5, .2); break;
        case 'power': [0, 4, 7, 12, 16, 19].forEach((d, i) => this.tone(this.midiF(this.root + 12 + d), this.midiF(this.root + 12 + d), .25, .14, 'triangle', i * .045)); break;
        case 'near': this.noise(.15, 2600, 5200, 2, .22); this.tone(1200, 1900, .1, .12, 'sine'); break;
        case 'smash': this.noise(.26, 1400, 280, 1, .35, 'lowpass'); this.tone(180, 55, .24, .35, 'sine'); this.tone(1300, 1900, .12, .12, 'triangle', .04); break;
        case 'hurt': this.tone(180, 62, .3, .42, 'sawtooth'); this.noise(.24, 800, 180, .8, .36, 'lowpass'); this.drum(.45, 100); break;
        case 'shield': this.tone(1500, 600, .35, .25, 'sine'); this.noise(.2, 3000, 1200, 4, .18); break;
        case 'char':
          ['#ffd257', '#ff7a3d', '#6ef2c8', '#7cc4ff'][a % 4];
          this.pluck(this.root + 24, this.ctx.currentTime, 1.1, .26, 'triangle'); this.pluck(this.root + 31, this.ctx.currentTime + .06, 1.1, .2); break;
        case 'fever':
          this.gong(0, 2.2, .24); this.sfxCicadaPulse(2.5);
          [0, 4, 7, 12, 16, 19, 24].forEach((d, i) => this.tone(this.midiF(this.root + 12 + d), this.midiF(this.root + 12 + d), .4, .15, 'sawtooth', i * .035));
          break;
        case 'warn': {
          const t = this.ctx.currentTime;
          for (let i = 0; i < 14; i++) { const dt = i < 8 ? i * .11 : .88 + (i - 8) * .065; this.drum(.3 + i * .025, 115, dt); }
          this.gong(1.32, 3.2, .36);
          break;
        }
        case 'duel': this.drum(.55, 95); this.gong(.08, 2.8, .26); break;
        case 'wave':
          this.tone(420, 1650, .28, .24, 'sawtooth'); this.tone(840, 2500, .32, .16, 'sine', .02);
          this.noise(.3, 1200, 4800, 2.5, .25); this.sfxCicadaPulse(.7); break;
        case 'seal':
          this.drum(.65, 90);
          [12, 16, 19, 24, 28].forEach((d, i) => this.pluck(this.root + d, this.ctx.currentTime + i * .035, .9, .22, 'triangle'));
          this.noise(.35, 4500, 1600, 3, .25); break;
        case 'wa':
          // 日式拍子木（Hyoshigi）清脆两声：木梆高频共振 + 短噪
          this.tone(1720, 1650, .09, .38, 'triangle'); this.tone(2650, 2500, .06, .2, 'sine');
          this.noise(.04, 3200, 2200, 4, .3);
          this.tone(1580, 1500, .11, .4, 'triangle', .16); this.tone(2440, 2300, .07, .2, 'sine', .16);
          this.noise(.05, 3000, 2000, 4, .3, 'bandpass', .16); break;
        case 'ko':
          this.gong(0, 4.5, .4); this.drum(.7, 100, .02);
          this.sfxCicadaPulse(4.5);
          [0, 2, 4, 7, 9, 12, 14, 16, 19, 24].forEach((d, i) => this.pluck(this.root + d + 12, this.ctx.currentTime + .15 + i * .075, 1.2, .22, 'triangle'));
          for (let i = 0; i < 6; i++) this.noise(.18, 2600, 800, 1.5, .18, 'bandpass', .3 + i * .17);
          break;
        case 'win':
          [0, 2, 4, 7, 9, 12, 14, 12, 16, 19, 24].forEach((d, i) => this.pluck(this.root + d + 12, this.ctx.currentTime + i * .11, 1.1, .22, 'triangle'));
          this.gong(.3, 3.5, .25); break;
        case 'over':
          [12, 9, 7, 4, 2, 0].forEach((d, i) => this.pluck(this.root + d, this.ctx.currentTime + i * .17, 1.3, .22, 'triangle'));
          this.drum(.35, 85, .2); break;
      }
    }

    sfxCicadaPulse(dur = 1.2) {
      if (!this.ctx || !this.cicadaGain) return;
      const t = this.ctx.currentTime, g = this.cicadaGain.gain;
      g.cancelScheduledValues(t); g.setValueAtTime(Math.max(g.value, .05), t);
      g.linearRampToValueAtTime(.22, t + dur * .2); g.exponentialRampToValueAtTime(.045, t + dur);
    }
  }

  G.Audio = new AudioEngine();
})();
