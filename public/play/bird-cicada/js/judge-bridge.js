'use strict';
/* judge-bridge.js — 主线程判题桥：预热 Pyodide、超时终止并自动重建 Worker、干净的消息配对 */
(() => {
  function funcNameOf(sig) {
    const m = String(sig || '').match(/def\s+([A-Za-z_]\w*)\s*\(/);
    return m ? m[1] : '';
  }

  class JudgeBridge {
    constructor() {
      this.worker = null; this.ready = false; this.booting = false;
      this.seq = 1; this.pending = new Map(); this.warmers = [];
      this.onStatus = null;   // (state: 'booting'|'ready'|'offline'|'error', text) => void
    }

    status(s, text) { if (this.onStatus) this.onStatus(s, text || s); }

    spawn() {
      this.killWorker();
      let w;
      try { w = new Worker('worker/judge.js', { type: 'module' }); }
      catch (e) { this.status('error', '浏览器不支持本地 Python Worker'); return; }
      this.worker = w; this.ready = false; this.booting = true;
      this.status('booting', '正在唤醒 Python 判题精灵…');
      w.onmessage = e => {
        const m = e.data || {};
        if (m.type === 'ready') {
          this.ready = true; this.booting = false;
          this.status('ready', 'Python 就绪 · 本地离线判题');
          const list = this.warmers.splice(0);
          for (const fn of list) { clearTimeout(fn.timer); fn.resolve(true); }
          return;
        }
        if (m.type === 'loadError' && !m.id) {
          this.status('error', 'Python 加载失败：' + (m.msg || ''));
          for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(new Error(m.msg || 'loadError')); }
          this.pending.clear();
          return;
        }
        const p = this.pending.get(m.id);
        if (!p) return;
        clearTimeout(p.timer); this.pending.delete(m.id);
        if (m.type === 'result') p.resolve(m);
        else p.reject(new Error(m.msg || '判题异常'));
      };
      w.onerror = ev => {
        for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(new Error(ev.message || 'Worker error')); }
        this.pending.clear();
      };
      w.postMessage({ type: 'warm' });
    }

    killWorker() {
      if (this.worker) { try { this.worker.terminate(); } catch (_) {} this.worker = null; }
      this.ready = false; this.booting = false;
    }

    /* 页面加载后空闲预热，让第一道 Boss 题开打前 Python 已热 */
    preload() {
      if (!this.worker && !this.booting) this.spawn();
      return new Promise(resolve => {
        if (this.ready) { resolve(true); return; }
        const item = { resolve, timer: setTimeout(() => {
          const i = this.warmers.indexOf(item); if (i >= 0) this.warmers.splice(i, 1);
          resolve(this.ready);
        }, 90000) };
        this.warmers.push(item);
      });
    }

    /* 判题：tests 为 [{in:[...], out}] 或自定义参数数组 [[arg1,...], ...]
       返回 {results, ms, timeout, compileError, custom, readyAtStart} */
    async judge(pz, code, customArgs = null) {
      if (!this.worker || (!this.ready && !this.booting)) {
        this.spawn();
      } else if (!this.worker) {
        this.spawn();
      }
      const custom = Array.isArray(customArgs);
      const rawTests = custom ? customArgs.map(a => ({ in: a, out: undefined })) : pz.tests;
      const tests = rawTests.map(t => ({ in: t.in, out: t.out, hasExpect: !custom }));
      const limit = this.ready ? 5200 : 65000;
      const readyAtStart = this.ready;
      const id = this.seq++;
      const w = this.worker;
      const fn = funcNameOf(pz.signature);

      return new Promise(resolve => {
        const timer = setTimeout(() => {
          this.pending.delete(id);
          // 死循环/超时：杀掉整个 Worker，下次自动重建
          if (this.worker === w) this.killWorker();
          resolve({ results: tests.map(t => ({ ok: false, got: null, expect: t.out, hasExpect: t.hasExpect, err: `运行超时（超过 ${readyAtStart ? '5' : '65'} 秒），可能有死循环，判题精灵已自动重启。`, input: t.in, stdout: '' })), ms: limit, timeout: true, custom });
        }, limit);
        this.pending.set(id, { timer, resolve: m => {
          resolve(Object.assign({}, m, { custom }));
        }, reject: err => {
          resolve({ results: tests.map(t => ({ ok: false, got: null, expect: t.out, hasExpect: t.hasExpect, err: String(err.message || err), input: t.in, stdout: '' })), ms: 0, error: true, custom });
        } });
        try { w.postMessage({ type: 'run', id, code, funcName: fn, tests }); }
        catch (e) { clearTimeout(timer); this.pending.delete(id); resolve({ results: [], ms: 0, error: true, custom }); }
      });
    }

    /* 超时后下一次运行前确保新 Worker 已热 */
    async ensureReady() { return this.preload(); }
  }

  window.JudgeBridge = JudgeBridge;
  G.JudgeBridge = JudgeBridge;
})();
