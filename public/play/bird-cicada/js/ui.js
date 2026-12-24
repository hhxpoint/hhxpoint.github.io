'use strict';
/* ui.js — 宣纸朱砂界面层：标题海报、HUD、五章/题库/图鉴弹窗、Boss 算法对决台（五印揭晓/锦囊/自测/对照解法） */
(() => {
  const G = globalThis.G || (globalThis.G = {});
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const $ = id => document.getElementById(id);

  /* ---------------- Python 值 <-> 文本 纯函数工具（可在 Node 单测） ---------------- */
  function pyRepr(v) {
    if (v === null || v === undefined) return 'None';
    if (typeof v === 'number') return Number.isFinite(v) ? String(v) : String(v);
    if (typeof v === 'boolean') return v ? 'True' : 'False';
    if (typeof v === 'string') return "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\t/g, '\\t') + "'";
    if (Array.isArray(v)) return '[' + v.map(pyRepr).join(', ') + ']';
    return JSON.stringify(v);
  }

  function pyArgsLine(arr) {
    return (Array.isArray(arr) ? arr : [arr]).map(pyRepr).join(', ');
  }

  function shortVal(v, maxLen = 46) {
    const s = typeof v === 'string' ? pyRepr(v) : (Array.isArray(v) || typeof v === 'object') && v !== null ? JSON.stringify(v) : pyRepr(v);
    return s.length > maxLen ? s.slice(0, maxLen - 1) + '…' : s;
  }

  /* 解析「每行一组实参，逗号分隔」的 Python 字面量（支持数/字符串/True/False/None/嵌套 list/tuple/dict） */
  function parseCustomText(text, maxLines = 10) {
    const rawLines = String(text || '').split(/\r?\n/);
    const lines = [];
    let inStr = null;
    for (const raw of rawLines) {
      // 去掉字符串外的 # 注释
      let clean = '', q = null, esc = false;
      for (const ch of raw) {
        if (esc) { clean += ch; esc = false; continue; }
        if (ch === '\\' && q) { clean += ch; esc = true; continue; }
        if (q) { clean += ch; if (ch === q) q = null; continue; }
        if (ch === "'" || ch === '"') { q = ch; clean += ch; continue; }
        if (ch === '#') break;
        clean += ch;
      }
      if (clean.trim()) lines.push(clean.trim());
    }
    if (!lines.length) return { ok: false, error: '请先至少输入一行测试参数。' };
    if (lines.length > maxLines) return { ok: false, error: `一次最多自测 ${maxLines} 行（当前 ${lines.length} 行），请分批运行。` };

    const argsList = [];
    for (let li = 0; li < lines.length; li++) {
      const src = lines[li];
      let pos = 0;
      const ws = () => { while (pos < src.length && /\s/.test(src[pos])) pos++; };
      const fail = msg => { throw new Error(`第 ${li + 1} 行：${msg}`); };

      function parseString() {
        const quote = src[pos++];
        let out = '';
        while (pos < src.length) {
          const ch = src[pos++];
          if (ch === quote) return out;
          if (ch === '\\') {
            if (pos >= src.length) break;
            const n = src[pos++];
            out += n === 'n' ? '\n' : n === 't' ? '\t' : n === 'r' ? '\r' : n === '0' ? '\0' : n;
          } else out += ch;
        }
        return fail('字符串引号没有闭合（请检查 " 或 \'）');
      }

      function parseValue() {
        ws();
        if (pos >= src.length) fail('缺少参数值');
        const ch = src[pos];
        if (ch === "'" || ch === '"') return parseString();
        if (ch === '[' || ch === '(' || ch === '{') {
          const closeCh = ch === '[' ? ']' : ch === '(' ? ')' : '}';
          pos++;
          if (ch === '{') {
            const obj = {};
            ws();
            if (src[pos] === closeCh) { pos++; return obj; }
            while (pos < src.length) {
              const k = parseValue();
              ws();
              if (src[pos] !== ':') fail('字典字面量需要 key: value 格式');
              pos++;
              const v = parseValue();
              obj[typeof k === 'string' ? k : pyRepr(k)] = v;
              ws();
              if (src[pos] === ',') { pos++; ws(); if (src[pos] === closeCh) { pos++; break; } continue; }
              if (src[pos] === closeCh) { pos++; break; }
              fail('列表/字典缺少逗号或右括号');
            }
            return obj;
          }
          const arr = [];
          ws();
          if (src[pos] === closeCh) { pos++; return arr; }
          while (pos < src.length) {
            arr.push(parseValue());
            ws();
            if (src[pos] === ',') { pos++; ws(); if (src[pos] === closeCh) { pos++; break; } continue; }
            if (src[pos] === closeCh) { pos++; break; }
            fail(`缺少逗号或右括号 ${closeCh}`);
          }
          if (src[pos - 1] !== closeCh) fail(`括号未闭合，缺少 ${closeCh}`);
          return arr;
        }
        const rest = src.slice(pos);
        const numM = rest.match(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
        if (numM && (ch !== '+' && ch !== '-' || /^\d|\.\d/.test(rest.slice(1).trimStart()))) {
          pos += numM[0].length;
          const n = Number(numM[0]);
          if (!Number.isFinite(n)) fail('数值无效');
          return n;
        }
        const idM = rest.match(/^[A-Za-z_]\w*/);
        if (idM) {
          pos += idM[0].length;
          const w = idM[0];
          if (w === 'True' || w === 'true') return true;
          if (w === 'False' || w === 'false') return false;
          if (w === 'None' || w === 'null') return null;
          fail(`不认识的名字「${w}」：字符串请用引号包起来，如 "${w}"`);
        }
        return fail(`无法理解的字符「${ch}」`);
      }

      try {
        const list = [];
        ws();
        if (pos >= src.length) fail('这一行为空');
        list.push(parseValue());
        ws();
        while (pos < src.length) {
          if (src[pos] !== ',') fail(`第 ${pos + 1} 个字符附近多了「${src[pos]}」，多个参数之间用英文逗号分隔`);
          pos++;
          ws();
          if (pos >= src.length) break; // 允许行尾多一个逗号
          list.push(parseValue());
          ws();
        }
        argsList.push(list);
      } catch (e) {
        return { ok: false, error: e.message || String(e) };
      }
    }
    return { ok: true, argsList };
  }

  function readAcMap() {
    const out = {};
    try {
      for (const pid of (G.ALL_PUZZLE_IDS || Object.keys(G.PUZZLES || {}))) {
        const raw = localStorage.getItem('bc_ac_' + pid);
        if (!raw) continue;
        if (raw[0] === '{') { try { out[pid] = JSON.parse(raw); } catch (_) { out[pid] = { rank: 'S' }; } }
        else out[pid] = { rank: 'A' };
      }
    } catch (_) {}
    return out;
  }

  const HEART_SVG = filled => `<svg class="heart-svg ${filled ? '' : 'lost'}" viewBox="0 0 24 24"><path d="M12 21C7 16.6 2 12.8 2 8.2C2 4.9 4.4 2.6 7.5 2.6C9.5 2.6 11 3.6 12 5.1C13 3.6 14.5 2.6 16.5 2.6C19.6 2.6 22 4.9 22 8.2C22 12.8 17 16.6 12 21Z" fill="#e2452e" stroke="#1b2a2e" stroke-width="1.8"/></svg>`;

  const ui = {
    hooks: {},
    duel: null,
    cm: null,
    _codeSaveTimer: 0,
    _timers: [],
    _liveTimer: 0,
    _warnTimer: 0,
    _bbW: 260, _bbH: 60,
    _lastHeartsKey: '',
    _lastBuffsHtml: '',
    _tmpV: null,
    _onlyFails: false,
    _cxBossId: null,
    _prFilter: -1,

    pyRepr, pyArgsLine, parseCustomText,

    init(hooks) {
      this.hooks = hooks || {};
      if (typeof THREE !== 'undefined') this._tmpV = new THREE.Vector3();

      // 标题页章节选择
      document.querySelectorAll('.bp-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          const ch = Number(btn.dataset.ch);
          this.setBiomePick(ch);
          G.Audio.ensure(); G.Audio.sfx('ui');
          if (this.hooks.onTitleChapter) this.hooks.onTitleChapter(ch);
        });
      });
      $('btnStart').addEventListener('click', () => { this._click(); this.hooks.onStartStory && this.hooks.onStartStory(this.selectedChapter(), false); });
      $('btnStraightBoss').addEventListener('click', () => { this._click(); this.hooks.onStartStory && this.hooks.onStartStory(this.selectedChapter(), true); });
      $('btnEndless').addEventListener('click', () => { this._click(); this.hooks.onStartEndless && this.hooks.onStartEndless(); });
      $('btnPractice').addEventListener('click', () => { this._click(); this.openPractice(-1); });
      $('btnCodex').addEventListener('click', () => { this._click(); this.openCodex(this._cxBossId); });
      $('btnHelp').addEventListener('click', () => { this._click(); this.openModal('modalHelp'); });
      $('btnTitleSound').addEventListener('click', () => this.toggleSound());

      // HUD 按钮
      $('btnHudPause').addEventListener('click', () => this.hooks.onTogglePause && this.hooks.onTogglePause());
      $('btnHudSound').addEventListener('click', () => this.toggleSound());
      this.refreshSoundBtns();

      // 暂停弹窗
      $('btnPauseResume').addEventListener('click', () => this.hooks.onResume && this.hooks.onResume());
      $('btnPauseRestart').addEventListener('click', () => { this.closeModal('modalPause'); this.hooks.onRestart && this.hooks.onRestart(); });
      $('btnPauseAuto').addEventListener('click', () => { this.hooks.onToggleAuto && this.hooks.onToggleAuto(); });
      $('btnPauseSound').addEventListener('click', () => this.toggleSound());
      $('btnPauseQuit').addEventListener('click', () => { this.closeModal('modalPause'); this.hooks.onQuitToTitle && this.hooks.onQuitToTitle(); });

      // 胜利 / 章节胜利 / 结束弹窗按钮
      $('btnCwEndless').addEventListener('click', () => { this.closeModal('modalChapterWin'); this.hooks.onContinueEndless && this.hooks.onContinueEndless(); });
      $('btnCwNext').addEventListener('click', () => { this.closeModal('modalChapterWin'); this.hooks.onNextChapter && this.hooks.onNextChapter(); });
      $('btnCwMenu').addEventListener('click', () => { this.closeModal('modalChapterWin'); this.hooks.onQuitToTitle && this.hooks.onQuitToTitle(); });
      $('btnRevive').addEventListener('click', () => { this.closeModal('modalGameOver'); this.hooks.onRevive && this.hooks.onRevive(); });
      $('btnRetry').addEventListener('click', () => { this.closeModal('modalGameOver'); this.hooks.onRestart && this.hooks.onRestart(); });
      $('btnGoMenu').addEventListener('click', () => { this.closeModal('modalGameOver'); this.hooks.onQuitToTitle && this.hooks.onQuitToTitle(); });

      // data-close 关闭按钮
      document.addEventListener('click', e => {
        const t = e.target && e.target.closest && e.target.closest('[data-close]');
        if (t) this.closeModal(t.getAttribute('data-close'));
      });

      // 题库筛选
      document.querySelectorAll('#prChips .pr-chip').forEach(b => {
        b.addEventListener('click', () => {
          this._prFilter = Number(b.dataset.pc);
          document.querySelectorAll('#prChips .pr-chip').forEach(x => x.classList.toggle('active', x === b));
          this._renderPracticeGrid();
          this._click();
        });
      });

      // 对决面板事件
      document.querySelectorAll('.dp-tab').forEach(t => {
        t.addEventListener('click', () => { this._click(); this.switchDuelTab(t.dataset.tab); });
      });
      $('btnTopCollapse').addEventListener('click', () => this.toggleTopCollapsed());
      $('dpSealRow').addEventListener('click', e => {
        const slot = e.target.closest('.seal-slot');
        if (!slot || !this.duel) return;
        const idx = Number(slot.dataset.s);
        this.showResultsDrawer(true);
        this.highlightTestCard(idx);
      });
      $('btnFilterFails').addEventListener('click', () => {
        this._onlyFails = !this._onlyFails;
        $('btnFilterFails').classList.toggle('active', this._onlyFails);
        this._renderResultList(true);
      });
      $('btnCloseResults').addEventListener('click', () => {
        this.showResultsDrawer(false);
        if (this.cm) { this.cm.focus(); }
      });
      $('btnRunJudge').addEventListener('click', () => this.runJudge(false));
      $('btnUltimate').addEventListener('click', () => {
        if (this.duel && this.duel.ultimateReady && this.hooks.onUltimate) this.hooks.onUltimate();
      });
      $('btnSkipBoss').addEventListener('click', () => {
        this._clearDuelTimers();
        if (!this.duel) return;
        if (this.duel.ctx.practice) {
          if (this.hooks.onClosePractice) this.hooks.onClosePractice();
        } else if (this.hooks.onSkipBoss) {
          this.hooks.onSkipBoss();
        }
      });
      $('btnStageHint').addEventListener('click', () => {
        this.switchDuelTab('hints');
        this.unlockNextHint();
      });
      $('hintList').addEventListener('click', e => {
        const card = e.target.closest('.hint-card.locked');
        if (!card || !this.duel) return;
        if (Number(card.dataset.h) === this.duel.hintsRevealed) this.unlockNextHint();
      });
      $('btnRunCustom').addEventListener('click', () => this.runJudge(true));
      $('btnFillExample').addEventListener('click', () => {
        if (!this.duel) return;
        $('customInput').value = this.duel.pz.tests.slice(0, 5).map(t => pyArgsLine(t.in)).join('\n');
        $('customErr').classList.add('hidden');
        this._click();
      });
      $('btnClearCustomOut').addEventListener('click', () => { $('customOut').innerHTML = ''; });
      $('btnFillRef').addEventListener('click', () => {
        if (!this.duel || !this.cm) return;
        this.cm.setValue(this.duel.pz.ref);
        this.duel.borrowed = true;
        this.setTopCollapsed(true);
        this.showResultsDrawer(false);
        this.toast('参考解法已填入编辑器，按「吟诵破印」验证');
        this.cm.focus();
      });
      $('btnFillAndRunRef').addEventListener('click', () => {
        if (!this.duel || !this.cm) return;
        this.cm.setValue(this.duel.pz.ref);
        this.duel.borrowed = true;
        this.setTopCollapsed(true);
        this.runJudge(false);
      });
      $('btnResetCode').addEventListener('click', () => {
        if (!this.duel || !this.cm) return;
        this.cm.setValue(this.duel.pz.starter);
        try { localStorage.removeItem('bc_code_' + this.duel.pzId); } catch (_) {}
        this.toast('已恢复初始代码模板');
        this.cm.focus();
      });
      $('btnCopyStarter').addEventListener('click', () => {
        if (!this.duel) return;
        this.switchDuelTab('custom');
        $('customOut').innerHTML = `<div class="co-card ok"><div class="co-row"><span class="co-k">初始模板（只读预览，不会覆盖编辑器）</span></div><pre style="margin:6px 0 0;font-family:var(--mono);font-size:12.5px;white-space:pre-wrap;color:var(--ink)">${escapeHtml(this.duel.pz.starter)}</pre></div>`;
        this._click();
      });
      const noteEl = $('titleChapterNote');
      if (noteEl) noteEl.addEventListener('click', () => { this._click(); this.openChapters(); });

      this.refreshAcCounts();
      this.setBiomePick(0);
    },

    _click() { G.Audio.ensure(); G.Audio.sfx('ui'); },

    toggleSound() {
      G.Audio.ensure();
      G.Audio.toggleMute();
      this.refreshSoundBtns();
    },

    refreshSoundBtns() {
      const muted = !!(G.Audio && G.Audio.muted);
      for (const id of ['btnHudSound', 'btnTitleSound']) {
        const b = $(id); if (!b) continue;
        b.classList.toggle('muted', muted);
        b.textContent = muted ? '♪' : '♪';
        b.title = muted ? '声音已关 (点击开启)' : '声音已开 (点击静音)';
      }
      const pb = $('btnPauseSound');
      if (pb) pb.textContent = muted ? '声音：关（点击开启）' : '声音：开（点击静音）';
    },

    selectedChapter() {
      const el = document.querySelector('.bp-chip.active');
      return el ? Number(el.dataset.ch) : 0;
    },

    setBiomePick(ch) {
      ch = clamp(ch | 0, 0, 4);
      document.querySelectorAll('.bp-chip').forEach(b => b.classList.toggle('active', Number(b.dataset.ch) === ch));
      const z = G.ZONES[ch];
      const btn = $('btnStart');
      if (btn) btn.textContent = `启程 · ${z.name}`;
      const note = $('titleChapterNote');
      if (note) { note.textContent = `第${['一', '二', '三', '四', '五'][ch]}章 · ${z.name} · ${z.sub} · 点此选五章 ▼`; note.style.cursor = 'pointer'; note.style.pointerEvents = 'auto'; }
      try { localStorage.setItem('bc_last_ch', String(ch)); } catch (_) {}
    },

    showScreen(name) {
      $('screenTitle').classList.toggle('hidden', name !== 'title');
      $('hud').classList.toggle('hidden', name !== 'run');
      if (name !== 'duel') $('screenDuel').classList.add('hidden');
      if (name !== 'run') $('bossWarn').classList.add('hidden');
      if ($('toastRoot')) $('toastRoot').innerHTML = '';
    },

    openModal(id) {
      $(id).classList.remove('hidden');
      if (id === 'modalCodex') document.body.classList.add('codex-open');
    },
    closeModal(id) {
      $(id).classList.add('hidden');
      if (id === 'modalCodex') {
        document.body.classList.remove('codex-open');
        if (this.hooks.onPreviewBoss) this.hooks.onPreviewBoss(null);
      }
    },
    closeAllModals() {
      document.querySelectorAll('.modal-layer').forEach(m => m.classList.add('hidden'));
      document.body.classList.remove('codex-open');
      if (this.hooks.onPreviewBoss) this.hooks.onPreviewBoss(null);
    },
    anyModalOpen() {
      for (const m of document.querySelectorAll('.modal-layer')) if (!m.classList.contains('hidden')) return m.id;
      return null;
    },

    toast(msg, ms = 2300) {
      const root = $('toastRoot');
      if (!root || !$('screenDuel').classList.contains('hidden')) return;
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      root.appendChild(el);
      while (root.children.length > 3) root.removeChild(root.firstChild);
      setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(() => el.remove(), 320); }, ms);
    },

    /* ---------------- 弹窗内容构建 ---------------- */
    openChapters() {
      const grid = $('chapGrid');
      grid.innerHTML = '';
      const nums = ['一', '二', '三', '四', '五'];
      G.ZONES.forEach((z, ch) => {
        const card = document.createElement('div');
        card.className = 'chap-card';
        const bs = G.BOSS_LIST ? G.BOSS_LIST.filter(b => b.chapter === ch) : [];
        const bossNames = bs.map(b => b.name).join(' / ');
        card.innerHTML = `
          <div class="cc-banner" style="background:linear-gradient(160deg, ${z.skyA} 0%, ${z.mid} 60%, ${z.deep} 100%)">
            <span class="cc-no">第${nums[ch]}章</span><span class="cc-name">${z.name}</span>
          </div>
          <div class="cc-body">
            <div class="cc-sub">${z.sub}</div>
            <div class="cc-topic">${z.topic}</div>
            <div class="cc-boss">考官：${bossNames || z.boss}</div>
            <div class="cc-btns">
              <button class="btn btn-cinnabar" data-act="start">进入历练</button>
              <button class="btn btn-paper" data-act="final">直达关底 Boss</button>
            </div>
          </div>`;
        card.querySelector('[data-act="start"]').addEventListener('click', () => { this._click(); this.closeAllModals(); this.hooks.onStartStory && this.hooks.onStartStory(ch, false); });
        card.querySelector('[data-act="final"]').addEventListener('click', () => { this._click(); this.closeAllModals(); this.hooks.onStartStory && this.hooks.onStartStory(ch, true); });
        grid.appendChild(card);
      });
      this.openModal('modalChapters');
    },

    openPractice(filterCh = -1) {
      this._prFilter = filterCh;
      document.querySelectorAll('#prChips .pr-chip').forEach(x => x.classList.toggle('active', Number(x.dataset.pc) === filterCh));
      this._renderPracticeGrid();
      this.openModal('modalPractice');
    },

    _renderPracticeGrid() {
      const grid = $('prGrid');
      if (!grid) return;
      const ac = readAcMap();
      let count = 0;
      grid.innerHTML = '';
      const ids = G.ALL_PUZZLE_IDS || Object.keys(G.PUZZLES);
      for (const pid of ids) {
        const pz = G.PUZZLES[pid];
        if (!pz) continue;
        if (ac[pid]) count++;
        if (this._prFilter >= 0 && pz.chapter !== this._prFilter) continue;
        const bossMeta = pz.boss && G.BOSS_MAP ? G.BOSS_MAP[pz.boss] : null;
        const bName = bossMeta ? bossMeta.name : `${G.ZONES[pz.chapter].name}云游考官`;
        const card = document.createElement('button');
        card.className = 'pr-card';
        card.innerHTML = `
          <div class="pr-chap">第${['一', '二', '三', '四', '五'][pz.chapter]}章 · ${G.ZONES[pz.chapter].name}</div>
          <div class="pr-title">${pz.title}</div>
          <div class="pr-tag">${pz.tag}</div>
          <div class="pr-bottom">
            <span style="font-size:11.5px;color:var(--ink-soft);font-weight:800">对手：${bName}</span>
            <span class="ac-stamp ${ac[pid] ? '' : 'none'}">${ac[pid] ? ac[pid].rank + ' · 已破' : '未破'}</span>
          </div>`;
        card.addEventListener('click', () => {
          this._click();
          this.closeAllModals();
          this.hooks.onPractice && this.hooks.onPractice(pid);
        });
        grid.appendChild(card);
      }
      $('prAcCount').textContent = `已破印 ${count} / ${ids.length}`;
    },

    puzzleForBoss(b) {
      if (!b) return 'ch1_1';
      if (b.puzzle && G.PUZZLES[b.puzzle]) return b.puzzle;
      const found = (G.ALL_PUZZLE_IDS || []).find(pid => G.PUZZLES[pid].boss === b.id);
      if (found) return found;
      const chIds = G.CHAPTER_PUZZLES[b.chapter] || ['ch1_1'];
      return chIds[0];
    },

    openCodex(bossId = null) {
      if (!G.BOSS_LIST || !G.BOSS_LIST.length) return;
      const list = $('cxList');
      list.innerHTML = '';
      const nums = ['一', '二', '三', '四', '五'];
      for (const b of G.BOSS_LIST) {
        const item = document.createElement('button');
        item.className = 'cx-item' + ((bossId || this._cxBossId) === b.id ? ' active' : '');
        item.dataset.bid = b.id;
        item.innerHTML = `
          <span class="cx-dot" style="background:${b.color || '#8ce063'}"></span>
          <span><div class="cx-it-name">${b.name}</div><div class="cx-it-sub">第${nums[b.chapter]}章 · ${b.kind === 'boss' ? '关底大将' : '小 Boss'}</div></span>`;
        item.addEventListener('click', () => { this._click(); this._selectCodex(b.id); });
        list.appendChild(item);
      }
      this.openModal('modalCodex');
      const target = bossId || this._cxBossId || G.BOSS_LIST[0].id;
      this._selectCodex(target);
    },

    _selectCodex(bossId) {
      const b = (G.BOSS_MAP && G.BOSS_MAP[bossId]) || G.BOSS_LIST[0];
      if (!b) return;
      this._cxBossId = b.id;
      document.querySelectorAll('#cxList .cx-item').forEach(el => el.classList.toggle('active', el.dataset.bid === b.id));
      $('codexStageName').textContent = b.name;
      const pid = this.puzzleForBoss(b);
      const pz = G.PUZZLES[pid];
      const q = b.quote || {};
      const det = $('cxDetail');
      det.innerHTML = `
        <span class="cxd-epithet">${b.epithet || '拦路考官'} · ${b.kind === 'boss' ? '关底大将' : '小 Boss'}</span>
        <div class="cxd-name">${b.name}</div>
        <div style="font-size:12.5px;color:var(--ink-soft);font-weight:800">${G.ZONES[b.chapter] ? G.ZONES[b.chapter].name : ''} · 算法领域：${pz ? pz.tag : ''}</div>
        <div class="cxd-quotes">
          <div class="cxd-q"><span>出场</span>“${q.appear || ''}”</div>
          <div class="cxd-q wa"><span>你答错时</span>“${q.wa || ''}”</div>
          <div class="cxd-q ko"><span>被你 KO</span>“${q.ko || ''}”</div>
        </div>
        <div class="cxd-sec">它的考题</div>
        <div style="font-family:var(--serif);font-weight:900;font-size:16px">${pz ? pz.title : pid}</div>
        <div class="cxd-sec">破阵后习得的心法</div>
        <p class="cxd-take">${pz ? pz.takeaway : ''}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
          <button class="btn btn-cinnabar" id="cxChallenge">演武挑战此题</button>
        </div>`;
      det.querySelector('#cxChallenge').addEventListener('click', () => {
        this._click();
        this.closeModal('modalCodex');
        this.hooks.onPractice && this.hooks.onPractice(pid);
      });
      if (this.hooks.onPreviewBoss) this.hooks.onPreviewBoss(b.id);
    },

    refreshAcCounts() {
      const ac = readAcMap();
      const n = Object.keys(ac).length;
      const t = $('titleAcNum'); if (t) t.textContent = String(n);
      const p = $('prAcCount'); if (p) p.textContent = `已破印 ${n} / ${(G.ALL_PUZZLE_IDS || []).length || 20}`;
    },

    _saveAc(pzId, rank, ms) {
      try {
        const prev = readAcMap()[pzId];
        const order = { S: 3, A: 2, B: 1 };
        const best = prev && order[prev.rank] > order[rank] ? prev.rank : rank;
        localStorage.setItem('bc_ac_' + pzId, JSON.stringify({ rank: best, ms: ms || 0, at: Date.now() }));
      } catch (_) {}
      this.refreshAcCounts();
    },

    /* ---------------- HUD 实时刷新 ---------------- */
    updateHUD(run, meta = {}) {
      if (!run) return;
      $('hudScore').textContent = String(Math.floor(run.score));
      $('hudMult').textContent = '×' + run.mult();
      $('hudDew').textContent = String(run.dew);
      $('hudDist').textContent = String(Math.floor(run.s));

      const hk = run.hearts + ':' + (run.shield ? 1 : 0) + ':' + run.maxHearts;
      if (hk !== this._lastHeartsKey) {
        this._lastHeartsKey = hk;
        let html = '';
        for (let i = 0; i < run.maxHearts; i++) html += HEART_SVG(i < run.hearts);
        $('hudHearts').innerHTML = html;
      }

      const buffs = [];
      if (run.shield) buffs.push('<span class="buff-chip" style="color:#1b7f72">护盾护体</span>');
      if (run.magnetT > 0) buffs.push(`<span class="buff-chip" style="color:#1d5fa8">磁石 ${run.magnetT.toFixed(1)}s</span>`);
      if (run.dashT > 0) buffs.push(`<span class="buff-chip" style="color:#c97b0a">疾风冲刺 ${run.dashT.toFixed(1)}s</span>`);
      const bHtml = buffs.join('');
      if (bHtml !== this._lastBuffsHtml) { this._lastBuffsHtml = bHtml; $('hudBuffs').innerHTML = bHtml; }

      // 章节与进度条
      const zi = run.track.biomeAt(run.s);
      const zn = G.ZONES[zi] ? G.ZONES[zi].name : '';
      const isStory = run.mode === 'story';
      $('hudChapter').textContent = isStory
        ? `${G.ZONES[run.chapter].name} · 试炼`
        : `${run.mode === 'endlessContinue' ? '续章无尽' : '无尽飞歌'} · ${zn}`;

      let prog = 0;
      if (isStory) prog = clamp(run.s / 1000, 0, 1);
      else {
        const nbs = run.nextBossStop ? run.nextBossStop() : null;
        const nextS = nbs ? nbs.s : run.s + 300;
        const prevS = nextS - 300;
        prog = clamp((run.s - prevS) / 300, 0, 1);
      }
      $('hudProgFill').style.width = (prog * 100).toFixed(1) + '%';
      $('hudProgHero').style.left = (prog * 100).toFixed(1) + '%';

      const stops = run.bossStops || [];
      const bKey = stops.length + ':' + run.defeated.size + ':' + run.skipped.size + ':' + (isStory ? 's' : Math.floor(run.s / 10));
      if (this._progBossKey !== bKey) {
        this._progBossKey = bKey;
        let mh = '';
        for (const st of stops) {
          let pct;
          if (isStory) {
            pct = st.s / 1000 * 100;
            if (pct < 2 || pct > 98.5) continue;
          } else {
            pct = (st.s - (run.s - 110)) / 440 * 100;
            if (pct < 0 || pct > 100) continue;
          }
          const done = run.defeated.has(st.s) || run.skipped.has(st.s);
          mh += `<div class="prog-marker ${st.kind === 'boss' ? 'final' : ''} ${done ? 'done' : ''}" style="left:${pct.toFixed(1)}%" title="${st.id}"></div>`;
        }
        $('hudProgBosses').innerHTML = mh;
      }

      // Boss 追击提示条
      const ba = run.bossActive;
      $('bossChaseBar').classList.toggle('hidden', !ba);
      if (ba) {
        const bm = G.BOSS_MAP && G.BOSS_MAP[ba.stop.id];
        $('bcName').textContent = bm ? bm.name : '拦路 Boss';
        const dist = Math.max(0, Math.round(ba.stop.s - run.s));
        $('bcDist').textContent = dist + 'm';
        $('bcFill').style.width = clamp((135 - dist) / 135 * 100, 5, 100).toFixed(1) + '%';
      }

      // 蝉意条与狂潮
      const fv = run.feverT > 0 ? run.feverT / G.CFG.FEVER_T : (run.feverBar || 0);
      $('hudFeverFill').style.width = clamp(fv * 100, 0, 100).toFixed(1) + '%';
      $('hudFeverTxt').textContent = run.feverT > 0 ? '狂潮' : Math.round(clamp(fv, 0, 1) * 100) + '%';
      $('hudFeverPill').classList.toggle('on', run.feverT > 0);
      $('feverBanner').classList.toggle('hidden', run.feverT <= 0);

      // 连击环
      const cOn = run.combo >= 10 && run.mult() > 1;
      $('comboWrap').classList.toggle('on', cOn || run.feverT > 0);
      if (cOn || run.feverT > 0) {
        const ratio = run.feverT > 0 ? run.feverT / G.CFG.FEVER_T : (run.comboRatio ? run.comboRatio() : 0.5);
        $('comboRing').style.background = `conic-gradient(${run.feverT > 0 ? '#ff8b3d' : '#f7c948'} ${(clamp(ratio, 0, 1) * 100).toFixed(1)}%, rgba(27,42,46,.55) 0)`;
        $('comboX').textContent = run.feverT > 0 ? '狂' : '×' + run.mult();
        $('comboTitle').textContent = run.feverT > 0 ? '无敌疾驰' : run.comboTitle();
      }

      // 四字诀
      const chars = ['飞', '鸟', '和', '蝉'];
      const bag = meta.chars || null;
      document.querySelectorAll('#charTiles .ctile').forEach((el, i) => {
        const got = bag ? bag.indexOf(chars[i]) >= 0 : i < run.charProgress;
        el.classList.toggle('got', got);
      });

      $('hudKeys').classList.toggle('faded', (run.runTime || 0) > 14);
      $('hudAutoTag').classList.toggle('hidden', !meta.auto);
    },

    showBossWarn(stop) {
      const bm = G.BOSS_MAP && G.BOSS_MAP[stop.id];
      const pz = G.PUZZLES[stop.puzzleId];
      $('bwName').textContent = bm ? bm.name : '神秘考官';
      $('bwSub').textContent = `${bm ? bm.epithet : '拦路考官'} · ${pz ? pz.tag : 'Python 破阵'} · 题：${pz ? pz.title : ''}`;
      const el = $('bossWarn');
      el.classList.remove('hidden');
      clearTimeout(this._warnTimer);
      this._warnTimer = setTimeout(() => el.classList.add('hidden'), 2600);
    },

    /* ---------------- Boss 算法对决 ---------------- */
    _clearDuelTimers() {
      for (const t of this._timers) clearTimeout(t);
      this._timers = [];
      clearInterval(this._liveTimer);
      this._liveTimer = 0;
    },

    openDuel(ctx) {
      const pz = G.PUZZLES[ctx.puzzleId] || G.PUZZLES.ch1_1;
      const bossId = ctx.bossId || pz.boss || 'leaf_mantis';
      const bossMeta = (G.BOSS_MAP && G.BOSS_MAP[bossId]) || (G.BOSS_LIST && G.BOSS_LIST[0]) || { name: '拦路考官', epithet: '', quote: {} };

      this._clearDuelTimers();
      this.duel = {
        pzId: ctx.puzzleId || pz.chapter + '_' , pz, bossId, bossMeta, ctx,
        pzIdReal: ctx.puzzleId,
        seals: ['idle', 'idle', 'idle', 'idle', 'idle'],
        hintsRevealed: 0, borrowed: false, attempts: 0,
        busy: false, ultimateReady: false, runToken: 0,
        lastResults: null, lastRes: null, revealedCount: 0,
      };
      this.duel.pzId = ctx.puzzleId || (G.ALL_PUZZLE_IDS && Object.keys(G.PUZZLES).find(k => G.PUZZLES[k] === pz)) || 'ch1_1';
      this._onlyFails = false;
      $('btnFilterFails').classList.remove('active');

      $('screenDuel').classList.remove('hidden');
      if ($('toastRoot')) $('toastRoot').innerHTML = '';
      $('hud').classList.add('hidden');
      $('bossWarn').classList.add('hidden');
      $('koOverlay').classList.add('hidden');

      const isPractice = !!ctx.practice;
      $('duelKind').textContent = isPractice ? '演武修炼场' : (ctx.stop && ctx.stop.kind === 'boss' ? '关底大将 · 决战' : '小 Boss 拦路');
      $('duelKind').style.background = (!isPractice && ctx.stop && ctx.stop.kind === 'boss') ? '#cf3b26' : '#1d3d3c';
      $('duelPracticeTag').classList.toggle('hidden', !isPractice);
      $('duelBossName').textContent = bossMeta.name || '云游考官';
      $('duelEpithet').textContent = bossMeta.epithet || '';
      $('duelTag').textContent = pz.tag || '';
      $('duelQuesTitle').textContent = `考题：${pz.title}`;
      $('dpDiff').textContent = pz.difficulty || 'EASY';
      $('dpDiff').className = 'diff-chip ' + (pz.difficulty || 'EASY');
      $('dpTitle').textContent = pz.title;
      $('dpTime').textContent = '时间 ' + pz.timeC;
      $('dpSpace').textContent = '空间 ' + pz.spaceC;
      const shortSig = pz.signature.replace(/\s*->.*$/, ':');
      $('dpSigInline').textContent = shortSig;

      $('pzStory').textContent = pz.story;
      $('pzIo').textContent = pz.io;
      $('pzSig').textContent = pz.signature;
      $('pzExamples').innerHTML = (pz.examples || []).map(e => `<li>${escapeHtml(e)}</li>`).join('');
      $('pzConstraints').textContent = Array.isArray(pz.constraints) ? pz.constraints.join('　') : (pz.constraints || '');
      $('pzTakeawayRef').textContent = pz.takeaway || '';
      $('pzRefCode').textContent = pz.ref || '';
      const fnM = pz.signature.match(/def\s+([A-Za-z_]\w*)/);
      $('edFuncName').textContent = fnM ? fnM[1] + '()' : '';

      $('customInput').value = pz.tests.slice(0, 3).map(t => pyArgsLine(t.in)).join('\n');
      $('customErr').classList.add('hidden');
      $('customOut').innerHTML = '';
      $('hintCountTag').textContent = '0/3';
      this._renderHints();

      $('resultDrawer').classList.add('hidden');
      $('resultList').innerHTML = '';
      this.switchDuelTab('problem');
      this.setTopCollapsed(false);
      this._showUltimate(false);
      this._updateSealDom();

      $('btnSkipBoss').textContent = isPractice ? '返回题库' : '暂避锋芒';

      // 代码恢复与 CodeMirror
      let saved = null;
      try { saved = localStorage.getItem('bc_code_' + this.duel.pzId); } catch (_) {}
      const startCode = (saved && saved.trim()) ? saved : pz.starter;
      this.cmLoading = true;
      if (!this.cm) {
        this.cm = CodeMirror($('editorHost'), {
          value: startCode,
          mode: 'python',
          theme: 'cicada',
          indentUnit: 4,
          tabSize: 4,
          lineNumbers: true,
          lineWrapping: false,
          autofocus: false,
          viewportMargin: 30,
          extraKeys: {
            'Ctrl-Enter': () => { this.runJudge(false); },
            'Cmd-Enter': () => { this.runJudge(false); },
            Tab: cm => {
              if (cm.somethingSelected()) cm.execCommand('indentMore');
              else cm.replaceSelection('    ', 'end');
            },
          },
        });
        this.cm.on('change', () => {
          if (this.cmLoading || !this.duel) return;
          clearTimeout(this._codeSaveTimer);
          const pid = this.duel.pzId;
          const code = this.cm.getValue();
          this._codeSaveTimer = setTimeout(() => {
            try { localStorage.setItem('bc_code_' + pid, code); } catch (_) {}
          }, 450);
        });
      } else {
        this.cm.setValue(startCode);
      }
      this.cmLoading = false;
      requestAnimationFrame(() => {
        if (this.cm) { this.cm.refresh(); }
        this._measureBubble();
      });

      this.sayBoss((bossMeta.quote && bossMeta.quote.appear) || '让我看看你的本事！', 'normal');
      if (this.hooks.onDuelOpened) this.hooks.onDuelOpened(this.duel);
    },

    closeDuel() {
      this._bbPos = null;
      this._clearDuelTimers();
      this.duel = null;
      $('screenDuel').classList.add('hidden');
      $('bossBubble').classList.add('hidden');
      $('koOverlay').classList.add('hidden');
    },

    switchDuelTab(name) {
      document.querySelectorAll('.dp-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
      document.querySelectorAll('.dp-pane').forEach(p => p.classList.toggle('active', p.id === 'tab' + name.charAt(0).toUpperCase() + name.slice(1)));
      const tb = $('dpTopbox');
      tb.classList.remove('collapsed');
      $('btnTopCollapse').textContent = '收起 ▲';
      tb.classList.toggle('expanded-tall', name !== 'problem');
      if (this.cm) requestAnimationFrame(() => this.cm && this.cm.refresh());
    },

    setTopCollapsed(on) {
      const tb = $('dpTopbox');
      tb.classList.toggle('collapsed', on);
      if (on) tb.classList.remove('expanded-tall');
      $('btnTopCollapse').textContent = on ? '展开题卷 ▼' : '收起 ▲';
      if (this.cm) setTimeout(() => { if (this.cm) this.cm.refresh(); }, 40);
    },

    toggleTopCollapsed() {
      this.setTopCollapsed(!$('dpTopbox').classList.contains('collapsed'));
    },

    _renderHints() {
      if (!this.duel) return;
      const d = this.duel;
      const list = $('hintList');
      list.innerHTML = '';
      (d.pz.hints || []).forEach((h, i) => {
        const card = document.createElement('div');
        const n = i + 1;
        if (i < d.hintsRevealed) {
          card.className = 'hint-card unlocked';
          card.innerHTML = `<div><span class="hl-tag">锦囊 ${['一', '二', '三'][i]} · 已拆封</span>${escapeHtml(h)}</div>`;
        } else if (i === d.hintsRevealed) {
          card.className = 'hint-card locked';
          card.dataset.h = String(i);
          card.innerHTML = `<span><b>锦囊 ${['一', '二', '三'][i]}</b> · 思路点拨（尚未拆封）</span><span class="btn btn-mini btn-paper">拆封</span>`;
        } else {
          card.className = 'hint-card locked';
          card.style.opacity = '.55';
          card.innerHTML = `<span><b>锦囊 ${['一', '二', '三'][i]}</b> · 请先拆上一枚锦囊</span>`;
        }
        list.appendChild(card);
      });
    },

    unlockNextHint() {
      if (!this.duel) return;
      const d = this.duel;
      if (d.hintsRevealed >= (d.pz.hints || []).length) {
        this.toast('三枚锦囊已全部拆封，仔细看看提示吧');
        return;
      }
      d.hintsRevealed++;
      $('hintCountTag').textContent = d.hintsRevealed + '/3';
      this._renderHints();
      G.Audio.sfx('power');
      this.toast(`已拆封第 ${d.hintsRevealed} 枚锦囊`);
    },

    showResultsDrawer(on) {
      $('resultDrawer').classList.toggle('hidden', !on);
      if (on) this._renderResultList(true);
    },

    highlightTestCard(idx) {
      if (!this.duel) return;
      const list = $('resultList');
      const cards = list.querySelectorAll('.test-card');
      let target = null;
      cards.forEach(c => { if (Number(c.dataset.i) === idx) target = c; });
      if (!target) {
        this._onlyFails = false;
        $('btnFilterFails').classList.remove('active');
        this._renderResultList(true);
        list.querySelectorAll('.test-card').forEach(c => { if (Number(c.dataset.i) === idx) target = c; });
      }
      if (target) {
        target.classList.remove('collapsed');
        target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        target.style.boxShadow = '0 0 0 3px rgba(207,59,38,.35)';
        setTimeout(() => { target.style.boxShadow = ''; }, 900);
      }
    },

    _resultCard(r, i) {
      const card = document.createElement('div');
      const hasExp = r.hasExpect !== false;
      const ok = hasExp ? r.ok : !r.err;
      card.className = 'test-card ' + (ok ? 'ok' : 'bad');
      card.dataset.i = String(i);
      const errLine = r.err ? (r.err.match(/（第 \d+ 行）/) || [''])[0] : '';
      const name = hasExp ? `第 ${i + 1} 印` : `自测 ${i + 1}`;
      const status = r.err ? ('报错' + (errLine ? ' ' + errLine.replace(/[（）]/g, '') : '')) : (hasExp ? (ok ? '通过' : '答案不对') : '已返回');
      const firstLineIn = shortVal(r.input, 48);
      card.innerHTML = `
        <div class="tc-bar">
          <span class="tc-badge">${status}</span>
          <span class="tc-name">${name}</span>
          <span class="tc-preview">${escapeHtml(firstLineIn)}</span>
          <span class="tc-toggle">详情 ▼</span>
        </div>
        <div class="tc-body"></div>`;
      const body = card.querySelector('.tc-body');
      body.innerHTML = `
        <div class="kv"><span class="kv-k">输入参数</span><span class="kv-v">${escapeHtml(pyArgsLine(r.input || []))}</span></div>
        ${hasExp ? `<div class="kv"><span class="kv-k">期望返回</span><span class="kv-v expect">${escapeHtml(pyRepr(r.expect))}</span></div>` : ''}
        ${r.err ? `<div class="kv"><span class="kv-k">错误信息</span><span class="kv-v err">${escapeHtml(r.err)}</span></div>` : `<div class="kv"><span class="kv-k">你的返回</span><span class="kv-v ${ok && hasExp ? 'expect' : (hasExp ? 'got-bad' : '')}">${escapeHtml(r.got === undefined ? 'None' : pyRepr(r.got))}</span></div>`}
        ${r.stdout && r.stdout.trim() ? `<div class="kv"><span class="kv-k">print 输出</span><span class="kv-v out">${escapeHtml(r.stdout.trimEnd())}</span></div>` : ''}
      `;
      if (!ok || (!hasExp && r.err)) { /* 首个失败项展开 */ }
      card.querySelector('.tc-bar').addEventListener('click', () => card.classList.toggle('collapsed'));
      card.classList.add('collapsed');
      return { el: card, ok, expanded: false };
    },

    _renderResultList(keepStates = false) {
      const d = this.duel;
      if (!d || !d.lastResults) return;
      const list = $('resultList');
      const prevOpen = new Set();
      if (keepStates) list.querySelectorAll('.test-card').forEach(c => { if (!c.classList.contains('collapsed')) prevOpen.add(Number(c.dataset.i)); });
      list.innerHTML = '';
      const n = d.lastResults.length;
      let firstBad = d.lastResults.findIndex((r, i) => i < d.revealedCount && !(r.hasExpect === false ? !r.err : r.ok));
      d.lastResults.forEach((r, i) => {
        if (i >= d.revealedCount) return;
        if (this._onlyFails && r.ok && !r.err) return;
        const built = this._resultCard(r, i);
        const open = keepStates ? prevOpen.has(i) : (i === firstBad);
        built.el.classList.toggle('collapsed', !open);
        list.appendChild(built.el);
      });
      if (n > 0 && d.revealedCount < n) {
        const note = document.createElement('div');
        note.style.cssText = 'text-align:center;font-size:12px;color:var(--ink-soft);padding:4px';
        note.textContent = `正在揭晓第 ${d.revealedCount + 1} / ${n} 道封印…`;
        list.appendChild(note);
      }
    },

    _updateSealDom() {
      const d = this.duel;
      const numerals = ['壹', '贰', '叁', '肆', '伍'];
      const slots = document.querySelectorAll('#dpSealRow .seal-slot');
      let passN = 0;
      slots.forEach((el, i) => {
        const st = d ? d.seals[i] : 'idle';
        el.className = 'seal-slot' + (st !== 'idle' ? ' ' + st : '');
        el.querySelector('.seal-glyph').textContent = st === 'pass' ? '破' : st === 'fail' ? '误' : numerals[i];
        if (st === 'pass') passN++;
      });
      const isTle = d && !d.busy && d.lastRes && d.lastRes.timeout;
      $('sealScore').textContent = isTle ? 'TLE' : `${passN}/5`;
      const sp = $('stageSealsText');
      if (sp) sp.textContent = `五道封印 · 已破 ${passN} / 5` + (passN === 5 ? ' · 可镇魂！' : '');
      if (this.hooks.onSealsChange) this.hooks.onSealsChange(d ? d.seals.slice() : ['idle', 'idle', 'idle', 'idle', 'idle']);
    },

    _showUltimate(on) {
      $('btnUltimate').classList.toggle('hidden', !on);
      $('btnRunJudge').classList.toggle('small-run', on);
      $('ultHintKey').textContent = '一击 KO 考官';
    },

    sayBoss(text, kind = 'normal') {
      const el = $('bossBubble');
      if (!el) return;
      $('bossBubbleText').textContent = '“' + text + '”';
      el.classList.remove('hidden', 'taunt', 'cheer', 'pop');
      if (kind === 'taunt') el.classList.add('taunt');
      else if (kind === 'cheer') el.classList.add('cheer');
      void el.offsetWidth;
      el.classList.add('pop');
      this._measureBubble();
    },

    _measureBubble() {
      const el = $('bossBubble');
      if (el && !el.classList.contains('hidden')) {
        this._bbW = el.offsetWidth || 260;
        this._bbH = el.offsetHeight || 64;
      }
    },

    updateBossBubble(world, camera) {
      const d = this.duel;
      const el = $('bossBubble');
      if (!d || !world || !camera || el.classList.contains('hidden') || !this._tmpV) return;
      if (!world.bossObj) { el.style.opacity = '0'; return; }
      const v = world.bossHeadPos(this._tmpV);
      v.project(camera);
      const W = window.innerWidth, H = window.innerHeight;
      const headX = (v.x * 0.5 + 0.5) * W, headY = (-v.y * 0.5 + 0.5) * H, headZ = v.z;
      const panelRect = $('duelPanel').getBoundingClientRect();
      const narrow = W <= 760;
      const bw = el.offsetWidth || this._bbW || 260, bh = el.offsetHeight || this._bbH || 46;
      this._bbW = bw; this._bbH = bh;
      let minX = 16, maxX = panelRect.left - 18, minY = 14, maxY = H - 150;
      if (narrow) {
        minX = 12; maxX = W - bw - 12;
        const botLimit = H - (H * 0.73) - 12;
        minY = 10; maxY = Math.max(minY + bh, botLimit);
      }
      const sealPts = [];
      for (const s of world.seals) {
        if (!s.g.visible) continue;
        v.copy(s.g.position).project(camera);
        if (v.z > 1) continue;
        sealPts.push({ x: (v.x * .5 + .5) * W, y: (-v.y * .5 + .5) * H, r: 40 });
      }
      const cardEl = document.querySelector('.duel-boss-card');
      const cardR = cardEl ? cardEl.getBoundingClientRect() : null;
      const cardBox = cardR ? { x0: cardR.left - 8, x1: cardR.right + 8, y0: cardR.top - 8, y1: cardR.bottom + 8 } : null;
      const overlaps = (l, t) => {
        const x0 = l - 6, x1 = l + bw + 6, y0 = t - 5, y1 = t + bh + 5;
        if (cardBox && x1 > cardBox.x0 && x0 < cardBox.x1 && y1 > cardBox.y0 && y0 < cardBox.y1) return true;
        for (const sp of sealPts) {
          const cx = clamp(sp.x, x0, x1), cy = clamp(sp.y, y0, y1);
          const dx = sp.x - cx, dy = sp.y - cy;
          if (dx * dx + dy * dy < sp.r * sp.r) return true;
        }
        return false;
      };
      let anchorY = headY - bh - 20;
      for (const sp of sealPts) if (Math.abs(sp.x - headX) < bw * .6) anchorY = Math.min(anchorY, sp.y - sp.r - bh - 10);
      const bestC = [];
      bestC.push({ x: headX - bw * .5, y: anchorY });
      bestC.push({ x: headX + 80, y: headY - bh * 1.3 });
      bestC.push({ x: headX - bw - 80, y: headY - bh * 1.3 });
      bestC.push({ x: headX - bw * .5, y: headY - bh - 6 });
      for (let gx = minX; gx <= Math.max(minX, maxX - bw); gx += 28) {
        for (let gy = minY; gy <= Math.max(minY, maxY - bh); gy += 20) bestC.push({ x: gx, y: gy });
      }
      let best = null, bestScore = Infinity;
      for (let i = 0; i < bestC.length; i++) {
        const c = bestC[i];
        const l = clamp(c.x, minX, Math.max(minX, maxX - bw));
        const t = clamp(c.y, minY, Math.max(minY, maxY - bh));
        const pen = overlaps(l, t) ? 1e6 : 0;
        const score = pen + i * 1.5 + Math.hypot((l + bw * .5) - headX, (t + bh) - headY);
        if (score < bestScore) { bestScore = score; best = { l, t }; if (!pen && i === 0) break; }
      }
      if (this._bbPos && !overlaps(this._bbPos.l, this._bbPos.t)) {
        const nl = this._bbPos.l + (best.l - this._bbPos.l) * .3, nt = this._bbPos.t + (best.t - this._bbPos.t) * .3;
        if (!overlaps(nl, nt)) best = { l: nl, t: nt };
      } else if (this._bbPos && overlaps(best.l, best.t)) {
        best = { l: clamp(this._bbPos.l, minX, Math.max(minX, maxX - bw)), t: clamp(this._bbPos.t, minY, Math.max(minY, maxY - bh)) };
      }
      this._bbPos = best;
      el.style.opacity = headZ > 1 ? '0' : '1';
      el.style.left = best.l.toFixed(1) + 'px';
      el.style.top = best.t.toFixed(1) + 'px';
    },

    async runJudge(isCustom) {
      const d = this.duel;
      if (!d || !this.cm) return null;
      const code = this.cm.getValue();
      const judge = this.hooks.getJudge ? this.hooks.getJudge() : null;
      if (!judge) { this.toast('判题模块尚未加载'); return null; }

      if (isCustom) {
        const parsed = parseCustomText($('customInput').value, 10);
        const errBox = $('customErr');
        if (!parsed.ok) { errBox.textContent = parsed.error; errBox.classList.remove('hidden'); return null; }
        errBox.classList.add('hidden');
        const btn = $('btnRunCustom');
        btn.disabled = true; btn.textContent = '自测运行中…';
        try {
          await judge.ensureReady();
          const res = await judge.judge(d.pz, code, parsed.argsList);
          this._renderCustomResults(res);
          return res;
        } finally {
          btn.disabled = false; btn.textContent = '运行自测';
        }
      }

      if (d.busy) return null;
      d.busy = true;
      d.runToken++;
      const token = d.runToken;
      d.attempts++;
      d.seals = ['run', 'run', 'run', 'run', 'run'];
      d.revealedCount = 0;
      d.lastResults = null;
      this._updateSealDom();
      this.showResultsDrawer(false);
      const btn = $('btnRunJudge');
      btn.disabled = true;
      const btLabel = btn.querySelector('.br-t');
      const origLabel = btLabel.textContent;
      btLabel.textContent = '破印中 0.0s';
      const t0 = performance.now();
      clearInterval(this._liveTimer);
      this._liveTimer = setInterval(() => {
        btLabel.textContent = `破印中 ${((performance.now() - t0) / 1000).toFixed(1)}s`;
      }, 100);

      try {
        await judge.ensureReady();
        if (!this.duel || this.duel.runToken !== token) return null;
        const res = await judge.judge(d.pz, code);
        if (!this.duel || this.duel.runToken !== token) return res;

        clearInterval(this._liveTimer); this._liveTimer = 0;
        btn.disabled = false; btLabel.textContent = origLabel;

        const results = res.results || [];
        d.lastResults = results;
        d.lastRes = res;
        d.revealedCount = 0;
        d.seals = results.map(() => 'idle');
        this._updateSealDom();

        const n = results.length || 5;
        for (let i = 0; i < results.length; i++) {
          this._timers.push(setTimeout(() => {
            if (!this.duel || this.duel.runToken !== token) return;
            const r = results[i];
            d.seals[i] = r.ok ? 'pass' : 'fail';
            d.revealedCount = i + 1;
            this._updateSealDom();
            if (this.hooks.onSealVerdict) this.hooks.onSealVerdict(i, r.ok, r, res);
            if (!r.ok) {
              if (i === 0 || d.seals.filter(s => s === 'fail').length <= 2) {
                this.sayBoss((d.bossMeta.quote && d.bossMeta.quote.wa) || '再想想吧！', 'taunt');
              }
            } else {
              const passLines = ['有点门道！', '这一印，算你过！', '嗯？思路不错！', '啧，连这也解开了…', '五印将破，不好！'];
              this.sayBoss(passLines[Math.min(4, d.seals.filter(s => s === 'pass').length - 1)], 'cheer');
            }
            if (!d.lastShownDrawer) {
              $('resultDrawer').classList.remove('hidden');
              d.lastShownDrawer = true;
            }
            this._renderResultList(d.revealedCount > 1);
          }, i * 120));
        }
        d.lastShownDrawer = false;

        this._timers.push(setTimeout(() => {
          if (!this.duel || this.duel.runToken !== token) return;
          d.busy = false;
          btn.disabled = false; btLabel.textContent = origLabel;
          this._updateSealDom();
          const passN = d.seals.filter(s => s === 'pass').length;
          $('resultDrawer').classList.remove('hidden');
          const sum = $('drSummary');
          sum.className = 'dr-summary ' + (passN === results.length && passN > 0 ? 'pass' : 'fail');
          let extra = '';
          if (res.compileError) extra = ' · 代码语法/定义错误';
          else if (res.timeout) extra = ' · 超时已重启判题精灵';
          else if (passN === results.length && passN > 0) extra = ' · 五印俱破！';
          sum.textContent = `破印 ${passN} / ${results.length || n} · 耗时 ${res.ms} ms${extra}`;
          this._renderResultList(true);

          if (res.timeout && this.hooks.onJudgeSettled) this.hooks.onJudgeSettled(res);
          if (passN === results.length && passN > 0) {
            d.ultimateReady = true;
            this._showUltimate(true);
            const rank = this._computeRank();
            this._saveAc(d.pzId, rank, res.ms);
            this.sayBoss('五印俱破？！我的阵法竟然…', 'taunt');
            this.toast('五印全破！点击「蝉鸣镇魂」终结 Boss', 3000);
          } else if (res.compileError) {
            this.toast('代码有语法或定义错误，看红色详情里的行号修改');
          }
        }, results.length * 120 + 40));

        return res;
      } catch (e) {
        clearInterval(this._liveTimer); this._liveTimer = 0;
        d.busy = false;
        btn.disabled = false; btLabel.textContent = origLabel;
        d.seals = ['fail', 'fail', 'fail', 'fail', 'fail'];
        this._updateSealDom();
        this.toast('判题出错：' + String(e.message || e));
        return null;
      }
    },

    _computeRank() {
      const d = this.duel;
      if (!d) return 'A';
      if (d.borrowed) return 'B';
      if (d.attempts <= 1 && d.hintsRevealed === 0) return 'S';
      return 'A';
    },

    _renderCustomResults(res) {
      const out = $('customOut');
      out.innerHTML = '';
      const results = res.results || [];
      if (res.timeout) {
        const t = document.createElement('div');
        t.className = 'co-card bad';
        t.textContent = '运行超时：代码可能在死循环，判题精灵已自动重启（稍候 1~2 秒再点运行即可）。';
        out.appendChild(t);
        if (this.hooks.onJudgeSettled) this.hooks.onJudgeSettled(res);
      }
      results.forEach((r, i) => {
        const ok = !r.err;
        const card = document.createElement('div');
        card.className = 'co-card ' + (ok ? 'ok' : 'bad');
        let cmpHtml = '';
        const match = this.duel.pz.tests.find(t => JSON.stringify(t.in) === JSON.stringify(r.input));
        if (match && ok) {
          const same = JSON.stringify(r.got) === JSON.stringify(match.out);
          cmpHtml = `<div class="co-row"><span class="co-k">示例对照</span><span style="color:${same ? 'var(--jade-deep)' : 'var(--cinnabar)'};font-weight:700">${same ? '与官方期望一致 ✓' : ('与示例期望 ' + pyRepr(match.out) + ' 不同')}</span></div>`;
        }
        card.innerHTML = `
          <div class="co-row"><span class="co-k">参数</span><span>${escapeHtml(pyArgsLine(r.input || []))}</span></div>
          ${r.err ? `<div class="co-row"><span class="co-k">报错</span><span style="color:var(--cinnabar);font-weight:700">${escapeHtml(r.err)}</span></div>` : `<div class="co-row"><span class="co-k">返回</span><span style="color:var(--jade-deep);font-weight:700">${escapeHtml(pyRepr(r.got))}</span></div>`}
          ${r.stdout && r.stdout.trim() ? `<div class="co-row"><span class="co-k">print</span><span style="color:var(--ink-soft)">${escapeHtml(r.stdout.trimEnd())}</span></div>` : ''}
          ${cmpHtml}`;
        out.appendChild(card);
      });
      if (!results.length && !res.timeout) out.innerHTML = '<div class="co-card bad">没有收到判题结果，请重试一次。</div>';
    },

    showVictory(info) {
      const d = this.duel;
      const pz = info.pz || (d && d.pz) || G.PUZZLES.ch1_1;
      const bm = info.bossMeta || (d && d.bossMeta) || {};
      const rank = info.rank || (d ? this._computeRank() : 'A');
      if (pz) this._saveAc(d ? d.pzId : pz.id, rank, info.ms || 0);
      this.refreshAcCounts();

      $('vicRank').textContent = rank;
      $('vicRank').className = 'rank-stamp' + (rank === 'A' ? ' rA' : rank === 'B' ? ' rB' : '');
      $('vicKicker').textContent = info.practice ? '修炼有成 · 五印俱破' : '封印尽破 · Boss 败退';
      $('vicTitle').textContent = (bm.name ? bm.name + ' · ' : '') + '破阵成功';
      $('vicQuote').textContent = '“' + ((bm.quote && bm.quote.ko) || '算得漂亮！') + '”';

      const st = info.stats || {};
      $('vicStats').innerHTML = `
        <div class="vs-box"><div class="vs-v">${st.seals || '5/5'}</div><div class="vs-k">封印通过</div></div>
        <div class="vs-box"><div class="vs-v">${st.attempts || 1} 次</div><div class="vs-k">判题次数</div></div>
        <div class="vs-box"><div class="vs-v">${st.ms != null ? st.ms + 'ms' : '-'}</div><div class="vs-k">末次判题耗时</div></div>
        <div class="vs-box"><div class="vs-v">${d ? d.hintsRevealed : 0} / 3</div><div class="vs-k">拆用锦囊</div></div>`;
      $('vicTakeaway').textContent = pz.takeaway || '';
      $('vicRefCode').textContent = pz.ref || '';

      const box = $('vicBtns');
      box.innerHTML = '';
      if (info.practice) {
        const bNext = document.createElement('button');
        bNext.className = 'btn btn-cinnabar';
        bNext.textContent = '再练下一题';
        bNext.addEventListener('click', () => { this.closeModal('modalVictory'); this.hooks.onPracticeNext && this.hooks.onPracticeNext(); });
        const bBank = document.createElement('button');
        bBank.className = 'btn btn-jade';
        bBank.textContent = '返回题库修炼';
        bBank.addEventListener('click', () => { this.closeModal('modalVictory'); this.hooks.onClosePractice && this.hooks.onClosePractice(); });
        const bMenu = document.createElement('button');
        bMenu.className = 'btn btn-paper';
        bMenu.textContent = '回主菜单';
        bMenu.addEventListener('click', () => { this.closeModal('modalVictory'); this.hooks.onQuitToTitle && this.hooks.onQuitToTitle(); });
        box.append(bNext, bBank, bMenu);
      } else {
        const bGo = document.createElement('button');
        bGo.className = 'btn btn-cinnabar btn-lg';
        bGo.textContent = '乘胜追击 · 继续飞奔';
        bGo.addEventListener('click', () => { this.closeModal('modalVictory'); this.hooks.onVictoryContinue && this.hooks.onVictoryContinue(); });
        box.append(bGo);
      }
      this.openModal('modalVictory');
    },

    showChapterWin(run) {
      const z = G.ZONES[run.chapter] || G.ZONES[0];
      const esc = !!run.chapterSkipped;
      $('cwTitle').textContent = esc ? `${z.name} · 突围而出` : `${z.name} · 试炼通过`;
      $('cwPoem').textContent = esc ? '暂避锋芒，突围冲线 —— 关底大将未破，可随时去题库修炼后再战' : z.sub;
      $('cwStats').innerHTML = `
        <div class="vs-box"><div class="vs-v">${Math.floor(run.score)}</div><div class="vs-k">总分</div></div>
        <div class="vs-box"><div class="vs-v">${run.dew}</div><div class="vs-k">晨露</div></div>
        <div class="vs-box"><div class="vs-v">${run.maxCombo}</div><div class="vs-k">最高连击</div></div>
        <div class="vs-box"><div class="vs-v">${run.defeated.size}</div><div class="vs-k">击败 Boss</div></div>`;
      const nextBtn = $('btnCwNext');
      nextBtn.style.display = run.chapter < 4 ? '' : 'none';
      this.openModal('modalChapterWin');
    },

    showGameOver(run) {
      $('goStats').innerHTML = `
        <div class="vs-box"><div class="vs-v">${Math.floor(run.s)}m</div><div class="vs-k">奔跑里程</div></div>
        <div class="vs-box"><div class="vs-v">${Math.floor(run.score)}</div><div class="vs-k">总分</div></div>
        <div class="vs-box"><div class="vs-v">${run.dew}</div><div class="vs-k">晨露</div></div>
        <div class="vs-box"><div class="vs-v">${run.maxCombo}</div><div class="vs-k">最高连击</div></div>`;
      const rb = $('btnRevive');
      rb.disabled = !!run.usedRevive;
      rb.textContent = run.usedRevive ? '本局已蝉蜕过一次（不可再用）' : '蝉蜕重生（本局免费一次 · 满血护盾）';
      this.openModal('modalGameOver');
    },

    setJudgeStatus(state, text) {
      const el = $('judgeStatus');
      if (!el) return;
      el.className = 'judge-status ' + (state === 'ready' ? 'ready' : state === 'error' || state === 'offline' ? 'error' : 'booting');
      $('judgeStatusText').textContent = text || state;
      const bs = $('bootSub');
      if (bs && state === 'booting' && bs.textContent.includes('正在')) bs.textContent = '正在铺开山水图卷…（Python 判题精灵后台预热中）';
    },
  };

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  G.UI = ui;
})();
