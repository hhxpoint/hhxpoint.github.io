export class AudioDirector {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
  }

  start() {
    if (!this.enabled) return;
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.enabled = false;
        return;
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.18;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  tone(frequency, duration = 0.12, type = 'sine', volume = 0.06, when = 0) {
    if (!this.enabled || !this.ctx || !this.master) return;
    const now = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  collect(type = 'light') {
    const base = type === 'star' ? 740 : type === 'fruit' ? 560 : 620;
    this.tone(base, 0.09, 'triangle', 0.08);
    this.tone(base * 1.5, 0.18, 'sine', 0.045, 0.06);
  }

  hit() {
    this.tone(110, 0.22, 'sawtooth', 0.08);
    this.tone(74, 0.3, 'square', 0.05, 0.04);
  }

  power() {
    [330, 440, 660, 880].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.05, i * 0.045));
  }

  stageReveal(index) {
    const chord = index % 2 ? [392, 494, 587] : [330, 415, 523];
    chord.forEach((f, i) => this.tone(f, 0.42, 'sine', 0.045, i * 0.12));
    this.tone(chord[0] * 2, 0.28, 'triangle', 0.05, 0.36);
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.master) this.master.gain.value = this.enabled ? 0.18 : 0;
    return this.enabled;
  }
}
