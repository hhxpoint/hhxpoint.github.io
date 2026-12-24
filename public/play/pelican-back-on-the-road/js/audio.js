'use strict';
/* audio.js — WebAudio 实时合成：海浪底噪、五声拨弦配乐（狂潮加花）、吃鱼升调音阶、扇翅/跳跃/撞击/狂潮/巨浪音效。 */
(() => {
  class Sound {
    constructor() {
      this.ctx = null; this.muted = false; this.master = null;
      this.musicTimer = 0; this.stepIdx = 0; this.lastComboNote = 0;
    }
    unlock() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : .5;
      this.master.connect(c.destination);
      // 海浪白噪声滤波底噪
      const len = c.sampleRate * 3, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < len; i++) { b0 = b0 * .97 + (Math.random() * 2 - 1) * .03; d[i] = b0 * 3.2; }
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const flt = c.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 520;
      const g = c.createGain(); g.gain.value = .26;
      src.connect(flt); flt.connect(g); g.connect(this.master); src.start();
      this.seaGain = g; this.seaFilter = flt;
      // 噪声缓冲给打击/浪花声复用
      const nlen = c.sampleRate * .5, nb = c.createBuffer(1, nlen, c.sampleRate), nd = nb.getChannelData(0);
      for (let i = 0; i < nlen; i++) nd[i] = Math.random() * 2 - 1;
      this.noiseBuf = nb;
    }
    setMuted(m) {
      this.muted = m;
      if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : .5, this.ctx.currentTime, .05);
    }
    tone(freq, dur = .18, type = 'triangle', vol = .2, slideTo = null, delay = 0) {
      if (!this.ctx || this.muted) return;
      const c = this.ctx, t0 = c.currentTime + delay;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + .012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.master);
      o.start(t0); o.stop(t0 + dur + .02);
    }
    noise(dur = .18, vol = .2, freq = 1200, delay = 0) {
      if (!this.ctx || this.muted || !this.noiseBuf) return;
      const c = this.ctx, t0 = c.currentTime + delay;
      const s = c.createBufferSource(); s.buffer = this.noiseBuf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
      const g = c.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(this.master);
      s.start(t0); s.stop(t0 + dur + .02);
    }
    pluck(freq, vol = .11, delay = 0, dur = .32) {
      this.tone(freq, dur, 'triangle', vol, null, delay);
      this.tone(freq * 2, dur * .45, 'sine', vol * .32, null, delay);
    }
    onEvent(e, sim) {
      if (!this.ctx || this.muted) return;
      switch (e.type) {
        case 'fish': {
          // 五声音阶随连击阶梯上升
          const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760];
          const f = scale[Math.min(scale.length - 1, Math.floor(sim.combo / 3))];
          this.pluck(f, .14, 0, .22);
          break;
        }
        case 'conch': this.pluck(880, .13); this.pluck(1318.5, .11, .06); break;
        case 'glyph': this.pluck(659.25, .16); this.pluck(987.77, .14, .06); this.noise(.22, .1, 2600); break;
        case 'jump': this.tone(e.double ? 460 : 320, .18, 'sine', .15, e.double ? 860 : 580); this.noise(.14, .12, 1800); break;
        case 'slide': this.noise(.28, .15, 900); break;
        case 'dive': this.tone(520, .22, 'sawtooth', .06, 160); break;
        case 'land': if (e.big || e.impact > .5) { this.noise(.14, .12 * Math.min(1.5, e.impact), 420); this.tone(120, .12, 'sine', .12, 60); } break;
        case 'crabStomp': this.tone(220, .16, 'square', .09, 660); this.pluck(880, .12, .05); break;
        case 'ramp': this.tone(280, .55, 'triangle', .18, 980); this.noise(.5, .14, 1400); break;
        case 'wind': this.tone(440, .4, 'sine', .14, 880); this.noise(.4, .16, 2400); break;
        case 'shieldUp': this.pluck(523.25, .12); this.pluck(659.25, .12, .05); this.pluck(783.99, .12, .1); break;
        case 'shieldBreak': this.noise(.3, .24, 1500); this.tone(700, .25, 'sine', .12, 240); break;
        case 'smash': this.noise(.22, .26, 800); this.tone(150, .16, 'triangle', .2, 65); this.pluck(783.99, .1, .03); break;
        case 'hit': this.noise(.32, .34, 500); this.tone(180, .34, 'sawtooth', .16, 60); break;
        case 'near': this.pluck(1174.66, .07, 0, .14); break;
        case 'fever':
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.pluck(f, .18, i * .07, .5));
          this.noise(.7, .18, 3000, .1); break;
        case 'feverEnd': this.pluck(783.99, .12); this.pluck(523.25, .12, .08); break;
        case 'surgeStart':
          this.noise(1.2, .3, 380); this.tone(110, 1.1, 'sawtooth', .1, 70);
          [220, 220, 220].forEach((f, i) => this.tone(f, .2, 'square', .09, 200, i * .32)); break;
        case 'surgeEnd': [523.25, 659.25, 783.99].forEach((f, i) => this.pluck(f, .14, i * .09)); break;
        case 'waveHit': this.noise(.8, .4, 600); this.tone(90, .5, 'sine', .25, 40); break;
        case 'zone': [392, 523.25, 659.25, 783.99].forEach((f, i) => this.pluck(f, .12, i * .1)); break;
      }
    }
    update(dt, sim, active = true) {
      if (!this.ctx || this.muted) return;
      if (this.seaFilter) {
        const targetF = sim.surgeOn ? 1200 : 480 + sim.speed * 8;
        this.seaFilter.frequency.setTargetAtTime(targetF, this.ctx.currentTime, .3);
        this.seaGain.gain.setTargetAtTime(sim.surgeOn ? .46 : .24, this.ctx.currentTime, .4);
      }
      if (!active) return;
      // 轻快海滨五声拨弦循环（F 宫 / D 羽混合的明亮节奏）
      this.musicTimer -= dt;
      if (this.musicTimer <= 0) {
        const stepDur = sim.feverT > 0 ? .125 : .165;
        this.musicTimer = stepDur;
        const i = this.stepIdx++ % 32;
        const pent = [349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99, 880.0];
        const mel = [0, -1, 2, -1, 4, -1, 3, 2, 0, -1, 5, -1, 4, -1, 2, -1, 3, -1, 4, 5, 7, -1, 6, 4, 5, -1, 4, 2, 0, -1, 2, -1];
        const bass = [174.61, 196.0, 220.0, 196.0];
        if (i % 4 === 0) this.pluck(bass[Math.floor(this.stepIdx / 32) % 4], .075, 0, .45);
        const n = mel[i];
        if (n >= 0 && (sim.feverT > 0 || i % 2 === 0)) this.pluck(pent[n] * (sim.feverT > 0 ? 1 : 1), sim.feverT > 0 ? .09 : .065, 0, .3);
      }
    }
  }

  G.Sound = Sound;
})();
