'use strict';
/* main.js — 引导、渲染循环、相机调度、状态机（title / run / duel / ko / postko / gameover / chapterwin）、输入与测试钩子 */
(() => {
  const G = window.G;
  const ui = G.UI;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  const runtimeErrors = [];
  window.addEventListener('error', e => runtimeErrors.push(String(e.message || e.error || e)));
  window.addEventListener('unhandledrejection', e => runtimeErrors.push('rejection: ' + String(e.reason && e.reason.message || e.reason)));

  const qs = new URLSearchParams(location.search);
  const phone = Math.min(window.innerWidth, window.innerHeight) < 600 || matchMedia('(pointer: coarse)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1.4 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  G.U.uNoise.value = G.paint.noiseTexture();

  const scene = new THREE.Scene();
  let W = window.innerWidth, H = window.innerHeight;
  const camera = new THREE.PerspectiveCamera(56, W / H, 0.25, 1400);
  const post = new G.Post(renderer, { phone });

  const world = new G.World(scene, renderer);
  const hero = new G.Hero(scene);
  world.bindHero(hero);

  const judge = new G.JudgeBridge();
  judge.onStatus = (st, text) => ui.setJudgeStatus(st, text);

  /* ---------------- 全局运行状态 ---------------- */
  let state = 'title';           // title | run | duel | ko | postko | gameover | chapterwin
  let paused = false;
  let autoOn = qs.get('auto') === '1';
  let run = null;                // 当前主模拟（run / duel / ko / gameover / chapterwin 共用）
  let demoRun = null;            // 标题背景实时跑酷模拟
  let duelCtx = null;
  let koInfo = null;
  let postKoT = 0;
  let previewBossId = null;
  const CHAR_TILES = ['飞', '鸟', '和', '蝉'];
  G.CHAR_TILES = CHAR_TILES;
  let charBag = [];
  let lastStart = { kind: 'story', chapter: 0, straight: false };
  let lastTitleCh = 0;
  let camInit = false, duelStageK = 0;
  const curViewFrac = { x: 0, y: 0 };
  const camPosS = new THREE.Vector3(), camLookS = new THREE.Vector3();
  let camFovS = 56;
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();

  const camParams = {
    heroScale: 1.22,
    run: { fov: 58, back: 7.8, height: 3.25, lookAhead: 9.5, lookY: 0.6, latK: 0.5, yFollow: 0.85 },
    title: { fov: 48, back: -6.2, height: 2.45, camLat: 2.5, lookAhead: 0.3, lookY: 1.15, offXFrac: -0.12, offYFrac: 0.02 },
    codex: { fov: 40.95, camS: 2.79, camX: -0.16, height: 2.38, lookS: 16.52, lookX: 0.8, lookY: 2.13, offXFrac: 0.26, offYFrac: 0.02, bossS: 18.17, bossX: 0.47, targetH: 4.38, maxW: 7.5, lift: 0.12 },
    duel: { fov: 49.5, camS: -7.5, camX: 4.14, camY: 3.05, lookS: 10.94, lookX: 2.64, lookY: 2.51, offXFrac: 0.05, offYFrac: -0.035, heroAhead: 5.65, heroLat: -4.09, heroLift: 2.63, heroYawOff: -1.85, bossAhead: 11.33, bossLat: -0.56, bossHeight: 4.7 },
    ko: { fov: 50, camS: -4.8, camX: 0.6, camY: 3.6, lookS: 13.5, lookX: 0.4, lookY: 4.3, offXFrac: -0.03, offYFrac: 0.03 },
  };

  function applySize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    const v = renderer.getDrawingBufferSize(new THREE.Vector2());
    post.size(v.x, v.y);
    camera.aspect = W / H;
    applyViewFrac(curViewFrac.x, curViewFrac.y);
  }

  function applyViewFrac(fx, fy) {
    curViewFrac.x = fx; curViewFrac.y = fy;
    if (Math.abs(fx) < 1e-4 && Math.abs(fy) < 1e-4) camera.clearViewOffset();
    else camera.setViewOffset(W, H, fx * W, fy * H, W, H);
    camera.updateProjectionMatrix();
  }

  window.addEventListener('resize', applySize);
  applySize();

  /* ---------------- 模拟对象构造 ---------------- */
  function makeDemoRun(ch) {
    const r = new G.RunSim({ mode: 'story', chapter: ch || 0, seed: 20261224 + (ch || 0) * 77 });
    r.invT = 1e9;
    r.baseSpeed = 21;
    r.onEvent = onDemoEvent;
    demoRun = r;
    lastTitleCh = ch || 0;
    G.resetAutopilot(r);
    return r;
  }

  function onDemoEvent(ev, r) {
    if (ev.type === 'bossDuel') { r.skipBoss(); return; }
    world.onEvent(ev, r, 'title');
  }

  function makePlayRun(mode, chapter) {
    const r = new G.RunSim({ mode, chapter: chapter || 0, onEvent: onRunEvent });
    run = r;
    charBag = [];
    G.resetAutopilot(r);
    return r;
  }

  function onRunEvent(ev, r) {
    if (state === 'title' || r !== run) return;
    world.onEvent(ev, r, state);

    switch (ev.type) {
      case 'jump': G.Audio.sfx('jump'); break;
      case 'flap2': G.Audio.sfx('flap2'); break;
      case 'dew': G.Audio.sfx('dew', Math.min(11, (ev.combo || 0) % 12)); break;
      case 'dive': G.Audio.sfx('dive'); break;
      case 'char':
        if (charBag.indexOf(ev.ch) < 0) { charBag.push(ev.ch); charBag.sort((a, b) => CHAR_TILES.indexOf(a) - CHAR_TILES.indexOf(b)); }
        break;
      case 'fever':
        if (ev.fromChars) charBag = [];
        if (state === 'run') ui.toast(ev.fromChars ? '集齐「飞鸟和蝉」· 蝉鸣狂潮开启！' : '蝉鸣狂潮！无敌疾驰', 1800);
        break;
      case 'bossWarn':
        if (state === 'run') ui.showBossWarn(ev.stop);
        break;
      case 'bossDuel':
        if (state === 'run') openRunDuel(ev.stop);
        break;
      case 'gameover':
        if (state === 'run') {
          state = 'gameover';
          paused = false;
          G.Audio.sfx('over');
          ui.showGameOver(r);
        }
        break;
      case 'chapterWin':
        if (state === 'run') {
          state = 'chapterwin';
          G.Audio.sfx('win');
          ui.showChapterWin(r);
        }
        break;
    }
  }

  /* ---------------- 模式切换 ---------------- */
  function enterRunUI() {
    paused = false;
    state = 'run';
    ui.closeAllModals();
    ui.showScreen('run');
    ui.refreshSoundBtns();
  }

  function startStory(ch = 0, straight = false) {
    ch = clamp(ch | 0, 0, 4);
    lastStart = { kind: 'story', chapter: ch, straight: !!straight };
    ui._clearDuelTimers && ui._clearDuelTimers();
    ui.closeDuel();
    world.setDuelMode(false);
    world.shake = 0;
    const r = makePlayRun('story', ch);
    if (straight) {
      const fs = r.bossStops.find(b => b.index === 2) || r.bossStops[r.bossStops.length - 1];
      r.bossStops.forEach(b => { if (b.s < fs.s) r.skipped.add(b.s); });
      r.s = Math.max(0, fs.s - 135); r.prevS = r.s;
      r.track.ensure(r.s + 260);
      r.invT = 3.0;
    }
    world.setBiome(ch, true);
    enterRunUI();
    camInit = false;
    G.Audio.ensure(); G.Audio.sfx('start');
    ui.toast(straight ? `直达关底：${G.BOSS_MAP[fsBossId(r)].name} 就在前方！` : `${G.ZONES[ch].name} · 集齐「飞鸟和蝉」触发狂潮`, 2400);
    judge.preload();
  }

  function fsBossId(r) {
    const s = r.bossStops.find(b => b.kind === 'boss') || r.bossStops[0];
    return s ? s.id : 'leaf_mantis';
  }

  function startEndless() {
    lastStart = { kind: 'endless' };
    ui.closeDuel();
    world.setDuelMode(false);
    world.shake = 0;
    makePlayRun('endless', 0);
    world.setBiome(0, true);
    enterRunUI();
    camInit = false;
    G.Audio.ensure(); G.Audio.sfx('start');
    ui.toast('无尽飞歌 · 五境轮换，15 位考官车轮战！', 2600);
    judge.preload();
  }

  function startPractice(puzzleId, overrideBossId = null) {
    const pz = G.PUZZLES[puzzleId] || G.PUZZLES.ch1_1;
    puzzleId = G.PUZZLES[puzzleId] ? puzzleId : 'ch1_1';
    lastStart = { kind: 'practice', puzzleId };
    const bossId = overrideBossId || pz.boss || (G.BOSS_LIST.find(b => b.chapter === pz.chapter && b.kind === 'boss') || G.BOSS_LIST[0]).id;

    // 决斗背景：冻结在漂亮路段的演示跑道
    const r = makePlayRun('story', pz.chapter);
    r.track.ensure(520);
    r.s = 220; r.prevS = 220; r.frozen = true; r.invT = 1e9;
    r.bossStops.forEach(b => r.skipped.add(b.s));

    duelCtx = { puzzleId, bossId, practice: true, stop: null, chapter: pz.chapter };
    koInfo = null; postKoT = 0;
    world.setBiome(pz.chapter, true);
    world.setDuelMode(true, { puzzleId });
    world.setSealStates(['idle', 'idle', 'idle', 'idle', 'idle']);
    paused = false;
    state = 'duel';
    ui.closeAllModals();
    ui.openDuel({ puzzleId, bossId, practice: true, stop: null });
    camInit = false;
    G.Audio.ensure(); G.Audio.sfx('duel');
    judge.ensureReady();
  }

  function openRunDuel(stop) {
    duelCtx = { puzzleId: stop.puzzleId, bossId: stop.id, practice: false, stop, chapter: stop.chapter };
    koInfo = null; postKoT = 0;
    clearHeldKeys();
    world.setDuelMode(true, { puzzleId: stop.puzzleId });
    world.setSealStates(['idle', 'idle', 'idle', 'idle', 'idle']);
    state = 'duel';
    ui.openDuel({ puzzleId: stop.puzzleId, bossId: stop.id, practice: false, stop });
    G.Audio.sfx('duel');
    judge.ensureReady();
  }

  function quitToTitle(openPracticeAfter = false) {
    ui._clearDuelTimers && ui._clearDuelTimers();
    ui.closeDuel();
    ui.closeAllModals();
    world.setDuelMode(false);
    world.hideBoss();
    paused = false; koInfo = null; duelCtx = null;
    state = 'title';
    makeDemoRun(ui.selectedChapter());
    world.setBiome(lastTitleCh, true);
    ui.showScreen('title');
    ui.setBiomePick(lastTitleCh);
    camInit = false;
    if (openPracticeAfter) ui.openPractice(-1);
  }

  function doUltimate() {
    if (state !== 'duel' || !ui.duel || !ui.duel.ultimateReady || koInfo) return false;
    if (ui.duel.busy) return false;
    koInfo = {
      t: 0, dur: 3.6,
      rank: ui._computeRank(),
      stats: { seals: '5/5', attempts: ui.duel.attempts, ms: ui.duel.lastRes ? ui.duel.lastRes.ms : null },
      practice: ui.duel.ctx.practice,
      boomDone: false, midDone: false,
      pz: ui.duel.pz, bossMeta: ui.duel.bossMeta, bossId: ui.duel.bossId,
    };
    state = 'ko';
    ui._clearDuelTimers();
    $('screenDuel').classList.add('hidden');
    $('bossBubble').classList.add('hidden');
    const ko = $('koOverlay');
    ko.classList.remove('hidden');
    const kc = ko.querySelector('.ko-char');
    kc.style.animation = 'none'; void kc.offsetWidth; kc.style.animation = '';

    hero.sing(2.0); hero.cheer();
    const b0 = world.bossObj ? world.bossObj.group.position.clone().add(new THREE.Vector3(0, world.bossObj.height * .4, 0)) : null;
    world.sonicWave('#7ff5df', 11, .85, b0);
    G.Audio.sfx('ko');
    return true;
  }

  function advanceKO(dt) {
    if (!koInfo) return;
    koInfo.t += dt;
    const t = koInfo.t;
    if (!koInfo.boomDone && t >= 0.28) {
      koInfo.boomDone = true;
      hero.sing(2.4);
      const bp = world.bossObj ? world.bossObj.group.position.clone().add(new THREE.Vector3(0, world.bossObj.height * .45, 0)) : null;
      world.sonicWave('#ffd257', 13, 1.05, bp);
      world.pulse.gold = 0.8; world.pulse.flash = 0.38;
      world.shake = 0.85;
      if (run) {
        world.ringAt(run.s + (camParams.duel.bossAhead ?? 11.5), camParams.duel.bossLat ?? 0, 0.2, '#ffd257', 12, .9);
        if (bp) world.burstWorld(bp.x, bp.y, bp.z, 95, ['#ffd257', '#ff8a2e', '#7ff5df', '#fff6d8'], { spread: 9, up: 10, life: 1.3, scale: 1.5, grav: 8 });
      }
    }
    if (!koInfo.midDone && t >= 1.15) {
      koInfo.midDone = true;
      const bp2 = world.bossObj ? world.bossObj.group.position.clone().add(new THREE.Vector3(0, 2.2, 0)) : null;
      world.sonicWave('#ffd257', 10, 1.0, bp2);
      world.sonicWave('#7ff5df', 8, .85, bp2);
      world.pulse.flash = Math.max(world.pulse.flash, 0.2);
      if (bp2) world.burstWorld(bp2.x, bp2.y, bp2.z, 70, ['#ffd257', '#7ff5df', '#ff8a2e', '#fff6d8'], { spread: 8, up: 7, life: 1.35, scale: 1.4, grav: 5 });
      hero.sing(1.5);
    }
    if (t >= 2.55) $('koOverlay').classList.add('hidden');
    if (t >= koInfo.dur) {
      const info = koInfo;
      koInfo = null;
      $('koOverlay').classList.add('hidden');
      postKoT = 0;
      state = 'postko';
      if (!info.practice) {
        // 先结算 Boss 败退奖励（冻结状态下 winTimer 不会推进，等点「继续飞奔」再冲刺）
        if (run) {
          // 保留奖励到点击继续时触发狂潮与冲刺，这里仅标记击败避免恢复后重复触发
        }
      } else {
        world.setSealStates(['pass', 'pass', 'pass', 'pass', 'pass']);
      }
      ui.showVictory({
        rank: info.rank, practice: info.practice, pz: info.pz, bossMeta: info.bossMeta,
        stats: info.stats, ms: info.stats.ms,
      });
      G.Audio.sfx('win');
    }
  }

  /* ---------------- UI 钩子 ---------------- */
  ui.init({
    onTitleChapter(ch) {
      if (state !== 'title' || !demoRun) return;
      demoRun.chapter = ch;
      demoRun.track.chapter = ch;
      world.setBiome(ch, false);
    },
    onStartStory(ch, straight) { startStory(ch, straight); },
    onStartEndless() { startEndless(); },
    onPractice(pid) { startPractice(pid); },
    onPreviewBoss(bossId) { previewBossId = bossId; },
    onTogglePause() { togglePause(); },
    onResume() { resumeRun(); },
    onRestart() { restartCurrent(); },
    onToggleAuto() {
      autoOn = !autoOn;
      if (!autoOn && run) G.resetAutopilot(run);
      syncAutoButtons();
      ui.toast(autoOn ? '托管自动驾驶已开启' : '托管自动驾驶已关闭', 1600);
    },
    onQuitToTitle() { quitToTitle(false); },
    onContinueEndless() {
      if (!run) return;
      run.continueEndless();
      enterRunUI();
      camInit = false;
      ui.toast('进入无尽飞歌 · 五境轮换继续挑战！', 2400);
    },
    onNextChapter() {
      if (!run) return;
      startStory(Math.min(4, run.chapter + 1), false);
    },
    onRevive() {
      if (run && run.revive()) {
        enterRunUI();
        camInit = false;
        G.Audio.sfx('fever');
        hero.sing(1.6);
        ui.toast('蝉蜕重生！三颗心满血 + 翠叶护盾', 2400);
      }
    },
    onSkipBoss() {
      if (state !== 'duel' || !run || duelCtx && duelCtx.practice) return;
      ui.closeDuel();
      world.setDuelMode(false);
      run.skipBoss();
      enterRunUI();
      camInit = false;
      ui.toast('暂避锋芒 · 未扣血，继续飞奔（此站奖励放弃）', 2200);
    },
    onUltimate() { doUltimate(); },
    onClosePractice() { quitToTitle(true); },
    onPracticeNext() {
      const cur = duelCtx ? duelCtx.puzzleId : (lastStart.puzzleId || 'ch1_1');
      const ids = G.ALL_PUZZLE_IDS || Object.keys(G.PUZZLES);
      const next = ids[(ids.indexOf(cur) + 1) % ids.length] || 'ch1_1';
      startPractice(next);
    },
    onVictoryContinue() {
      if (duelCtx && duelCtx.practice) { quitToTitle(true); return; }
      ui.closeDuel();
      world.setDuelMode(false);
      if (run) run.defeatBoss({});
      enterRunUI();
      camInit = false;
      hero.sing(1.4);
    },
    getJudge() { return judge; },
    onSealsChange(states) { world.setSealStates(states); },
    onSealVerdict(i, ok, r) {
      if (ok) {
        G.Audio.sfx('seal');
        hero.sing(1.2);
        world.bossFlash(0.15);
        world.shake = Math.max(world.shake, 0.22);
        if (run) world.burstAtTrack(run.s + 12, -0.3, 4, 24, ['#ffd257', '#fff6b8', '#7ff5df'], { spread: 6, up: 6, life: 0.9 });
      } else {
        G.Audio.sfx('wa');
        world.shake = Math.max(world.shake, 0.12);
        if (run) world.burstAtTrack(run.s + 12, -0.3, 4, 12, ['#ff6a5a', '#ffffff'], { spread: 4, up: 4, life: 0.6 });
      }
    },
    onJudgeSettled(res) {
      if (res && res.timeout) setTimeout(() => judge.preload(), 150);
    },
  });

  function syncAutoButtons() {
    const b = $('btnPauseAuto');
    if (b) b.textContent = autoOn ? '托管自动驾驶：开（点击关闭）' : '托管自动驾驶：关（点击开启）';
  }

  function togglePause() {
    if (state !== 'run') return;
    if (ui.anyModalOpen() && ui.anyModalOpen() !== 'modalPause') return;
    if (paused) resumeRun();
    else {
      paused = true;
      syncAutoButtons();
      ui.openModal('modalPause');
      G.Audio.sfx('ui');
    }
  }

  function resumeRun() {
    paused = false;
    ui.closeModal('modalPause');
    clearHeldKeys();
  }

  function restartCurrent() {
    ui.closeAllModals();
    ui.closeDuel();
    world.setDuelMode(false);
    paused = false;
    if (lastStart.kind === 'endless') startEndless();
    else if (lastStart.kind === 'practice') startPractice(lastStart.puzzleId);
    else startStory(lastStart.chapter, lastStart.straight);
  }

  /* ---------------- 键盘与触屏输入 ---------------- */
  const held = { left: false, right: false, jump: false, down: false };
  function clearHeldKeys() {
    held.left = held.right = held.jump = held.down = false;
  }

  function inTextInput(e) {
    const t = e.target;
    if (!t) return false;
    if (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.isContentEditable) return true;
    if (ui.cm && ui.cm.hasFocus()) return true;
    return false;
  }

  window.addEventListener('keydown', e => {
    if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey) { ui.toggleSound(); return; }
    if (e.code === 'Escape') {
      e.preventDefault();
      const openId = ui.anyModalOpen();
      if (openId === 'modalPause') { resumeRun(); return; }
      if (openId) { ui.closeModal(openId); return; }
      if (state === 'run') { togglePause(); return; }
      if (state === 'duel') { ui.toggleTopCollapsed(); return; }
      if (state === 'title' && previewBossId) { previewBossId = null; return; }
      return;
    }

    if (state === 'duel' && !inTextInput(e) && e.code === 'Enter' && !e.ctrlKey && !e.metaKey) {
      if (ui.duel && ui.duel.ultimateReady) { e.preventDefault(); doUltimate(); }
      return;
    }
    if (state === 'duel' && (e.ctrlKey || e.metaKey) && e.code === 'Enter') {
      if (!(ui.cm && ui.cm.hasFocus())) { e.preventDefault(); ui.runJudge(false); }
      return;
    }

    if (state !== 'run' || paused || ui.anyModalOpen()) return;
    if (inTextInput(e)) return;

    switch (e.code) {
      case 'ArrowLeft': case 'KeyA':
        e.preventDefault();
        if (!e.repeat) { held.left = true; run.moveLeft(); }
        break;
      case 'ArrowRight': case 'KeyD':
        e.preventDefault();
        if (!e.repeat) { held.right = true; run.moveRight(); }
        break;
      case 'ArrowUp': case 'KeyW': case 'Space':
        e.preventDefault();
        if (!e.repeat) { held.jump = true; run.pressJump(); }
        break;
      case 'ArrowDown': case 'KeyS':
        e.preventDefault();
        if (!e.repeat) { held.down = true; run.pressDown(); }
        break;
      case 'KeyP':
        e.preventDefault(); togglePause(); break;
      case 'KeyT':
        if (!e.repeat) { autoOn = !autoOn; syncAutoButtons(); ui.toast(autoOn ? '托管自动驾驶：开' : '托管自动驾驶：关', 1500); }
        break;
    }
  });

  window.addEventListener('keyup', e => {
    if (!run) return;
    switch (e.code) {
      case 'ArrowLeft': case 'KeyA': held.left = false; break;
      case 'ArrowRight': case 'KeyD': held.right = false; break;
      case 'ArrowUp': case 'KeyW': case 'Space':
        held.jump = false;
        if (state === 'run' && !paused) run.releaseJump();
        break;
      case 'ArrowDown': case 'KeyS': held.down = false; break;
    }
  });

  window.addEventListener('blur', clearHeldKeys);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'run' && !paused && !autoOn) togglePause();
  });

  // 触屏按钮
  document.querySelectorAll('#touchPad .tp-btn').forEach(btn => {
    const act = btn.dataset.act;
    const press = e => {
      e.preventDefault();
      G.Audio.ensure();
      if (state !== 'run' || paused || !run) return;
      if (act === 'left') run.moveLeft();
      else if (act === 'right') run.moveRight();
      else if (act === 'jump') { held.jump = true; run.pressJump(); }
      else if (act === 'down') run.pressDown();
    };
    const release = e => {
      e.preventDefault();
      if (act === 'jump') { held.jump = false; if (run) run.releaseJump(); }
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  });

  // 画布滑动/点按
  let touchStart = null;
  const glCanvas = $('gl');
  glCanvas.addEventListener('pointerdown', e => {
    G.Audio.ensure();
    if (state !== 'run' || paused || !run) return;
    if (e.pointerType === 'mouse') return;
    touchStart = { x: e.clientX, y: e.clientY, t: performance.now(), jumped: false };
    touchStart.timer = setTimeout(() => {
      if (touchStart && !touchStart.jumped && state === 'run' && !paused) {
        touchStart.jumped = true; held.jump = true; run.pressJump();
      }
    }, 240);
  });
  glCanvas.addEventListener('pointermove', e => {
    if (!touchStart || state !== 'run' || paused || !run) return;
    const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
    if (Math.hypot(dx, dy) < 34) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) run.moveRight(); else run.moveLeft();
    } else if (dy < 0) {
      held.jump = true; run.pressJump();
    } else run.pressDown();
    clearTimeout(touchStart.timer);
    touchStart = null;
    setTimeout(() => { held.jump = false; if (run) run.releaseJump(); }, 180);
  });
  const endTouch = () => {
    if (!touchStart) return;
    clearTimeout(touchStart.timer);
    const tapJump = !touchStart.jumped && performance.now() - touchStart.t < 240;
    touchStart = null;
    if (state === 'run' && !paused && run && tapJump) {
      run.pressJump();
      setTimeout(() => { if (run) run.releaseJump(); }, 140);
    } else { held.jump = false; if (run) run.releaseJump(); }
  };
  glCanvas.addEventListener('pointerup', endTouch);
  glCanvas.addEventListener('pointercancel', () => { if (touchStart) clearTimeout(touchStart.timer); touchStart = null; });

  /* ---------------- 相机计算 ---------------- */
  function computeCamera(dt, activeRun) {
    const tr = activeRun.track;
    let targetPos = tmpV, targetLook = tmpV2;
    let fovT = 56, offX = 0, offY = 0, rate = 7;

    const isDuelLike = state === 'duel' || state === 'ko' || state === 'postko';

    if (state === 'title') {
      if (previewBossId) {
        // 图鉴：相机对准左侧 3D Boss
        const cp = camParams.codex;
        const c = tr.point(activeRun.s + cp.camS, cp.camX, cp.height);
        const l = tr.point(activeRun.s + cp.lookS, cp.lookX, cp.lookY);
        targetPos.set(c.x, c.y, c.z); targetLook.set(l.x, l.y, l.z);
        fovT = cp.fov; offX = cp.offXFrac; offY = cp.offYFrac; rate = 6;
      } else {
        const tp = camParams.title;
        const c = tr.point(activeRun.s - tp.back, tp.camLat, tp.height);
        const l = tr.point(activeRun.s + tp.lookAhead, 0, tp.lookY);
        targetPos.set(c.x, c.y, c.z); targetLook.set(l.x, l.y, l.z);
        fovT = tp.fov; offX = tp.offXFrac; offY = tp.offYFrac;
      }
    } else if (isDuelLike) {
      const d = duelCtx ? duelCtx.bossId : 'leaf_mantis';
      const k = state === 'ko' || state === 'postko' ? camParams.ko : camParams.duel;
      const orbit = state === 'ko' && koInfo ? Math.sin(Math.min(1, koInfo.t / 3.6) * Math.PI) * 2.2 : 0;
      const c = tr.point(activeRun.s + k.camS, k.camX - orbit, k.camY);
      const l = tr.point(activeRun.s + k.lookS, k.lookX, k.lookY);
      targetPos.set(c.x, c.y, c.z); targetLook.set(l.x, l.y, l.z);
      fovT = k.fov; offX = k.offXFrac; offY = k.offYFrac;
      rate = state === 'ko' ? 6 : 4.5;
    } else {
      const rp = camParams.run;
      const spd = (activeRun.speed || 18) - 18;
      const back = rp.back + (activeRun.feverT > 0 ? 0.9 : 0) + (activeRun.dashT > 0 ? 0.8 : 0);
      const c = tr.point(activeRun.s - back, activeRun.x * rp.latK, rp.height + activeRun.y * rp.yFollow);
      const l = tr.point(activeRun.s + rp.lookAhead, activeRun.x * 0.85, rp.lookY + activeRun.y * 0.92);
      targetPos.set(c.x, c.y, c.z); targetLook.set(l.x, l.y, l.z);
      fovT = rp.fov + clamp(spd * 0.42, 0, 8) + (activeRun.feverT > 0 ? 5 : 0);
      rate = 9.5;
      if (state === 'gameover') { offY = 0.04; }
    }

    if (!camInit) {
      camPosS.copy(targetPos); camLookS.copy(targetLook); camFovS = fovT;
      curViewFrac.x = offX; curViewFrac.y = offY;
      camInit = true;
    } else {
      const a = 1 - Math.exp(-dt * rate);
      camPosS.lerp(targetPos, a);
      camLookS.lerp(targetLook, a);
      camFovS += (fovT - camFovS) * a;
      const av = 1 - Math.exp(-dt * 5.5);
      curViewFrac.x += (offX - curViewFrac.x) * av;
      curViewFrac.y += (offY - curViewFrac.y) * av;
    }

    camera.position.copy(camPosS);
    if (world.shake > 0.002) {
      camera.position.x += (Math.random() - 0.5) * world.shake * 0.55;
      camera.position.y += (Math.random() - 0.5) * world.shake * 0.45;
    }
    camera.up.set(0, 1, 0);
    camera.lookAt(camLookS);
    if (Math.abs(camera.fov - camFovS) > 0.01) camera.fov = camFovS;
    applyViewFrac(curViewFrac.x, curViewFrac.y);
  }

  /* ---------------- 单步模拟 & 渲染 ---------------- */
  function stepSim(dt) {
    dt = Math.min(dt, 0.05);

    if (state === 'title') {
      if (!demoRun) makeDemoRun(ui.selectedChapter());
      demoRun.invT = 1e9;
      if (!demoRun.frozen) G.autopilot(demoRun);
      demoRun.step(dt);
      if (demoRun.frozen) demoRun.skipBoss();
    } else if (state === 'run') {
      if (run && !paused && !ui.anyModalOpen()) {
        if (autoOn) G.autopilot(run);
        else run.setHeld(held.left, held.right, held.jump, held.down);
        run.step(dt);
      }
    } else if (state === 'gameover') {
      if (run) run.step(dt);
    } else if (state === 'ko') {
      advanceKO(dt);
    } else if (state === 'postko') {
      postKoT += dt;
    }
  }

  function renderFrame(dt) {
    const activeRun = (state === 'title') ? demoRun : run;
    if (!activeRun) return;
    activeRun.track.ensure(activeRun.s + 240);

    computeCamera(dt, activeRun);

    const hover = (state === 'duel' || state === 'ko' || state === 'postko');
    duelStageK += ((hover ? 1 : 0) - duelStageK) * (1 - Math.exp(-dt * 6));
    if (!hover && duelStageK < .002) duelStageK = 0;
    const dp = camParams.duel;
    const heroLat = activeRun.x + ((dp.heroLat ?? activeRun.x) - activeRun.x) * duelStageK;
    const heroS = activeRun.s + (dp.heroAhead || 0) * duelStageK;
    const hp = activeRun.track.point(heroS, heroLat, activeRun.y);
    hero.root.scale.setScalar(camParams.heroScale);
    hero.update(dt, {
      x: hp.x, y: hp.y + 0.51 * camParams.heroScale + (dp.heroLift ?? .42) * duelStageK + (hover ? Math.sin(world.t * 2.6) * .1 * duelStageK : 0), z: hp.z, groundY: hp.elev,
      yaw: hp.yaw + (dp.heroYawOff || 0) * duelStageK,
      speed: activeRun.speed, vy: hover ? Math.cos(world.t * 3) * 1.2 : activeRun.vy,
      ground: hover ? false : activeRun.ground,
      gliding: hover ? false : activeRun.gliding,
      diving: hover ? false : activeRun.diving,
      rolling: hover ? false : activeRun.rolling,
      fever: activeRun.feverT > 0 || state === 'postko',
      shield: activeRun.shield,
      inv: state === 'run' ? activeRun.invT : 0,
      dead: activeRun.dead,
      hover,
      laneVel: activeRun.laneVel || 0,
      mighty: activeRun.feverT > 0,
    });

    const worldMode = state === 'title' ? 'title' : hover ? (state === 'duel' ? 'duel' : 'ko') : 'run';
    world.update(dt, activeRun, camera, {
      mode: worldMode,
      bossId: duelCtx ? duelCtx.bossId : null,
      previewBossId: state === 'title' ? previewBossId : null,
      duelBossS: activeRun.s + (camParams.duel.bossAhead ?? 12.5),
      duelBossX: camParams.duel.bossLat ?? -0.3,
      duelBossNormH: camParams.duel.bossHeight || 5.0,
      codexS: activeRun.s + camParams.codex.bossS,
      codexBossX: camParams.codex.bossX,
      codexTargetH: camParams.codex.targetH,
      codexMaxW: camParams.codex.maxW,
      codexLift: camParams.codex.lift,
      koT: state === 'ko' && koInfo ? koInfo.t : (state === 'postko' ? 1.5 : 0),
    });
    if (state === 'postko') {
      if (world.bossObj) world.bossObj.group.visible = false;
    }

    // 后期统一阻尼
    const dk = Math.exp(-dt * 3.6);
    for (const k of ['gold', 'danger', 'wind', 'cool']) world.pulse[k] *= dk;
    world.pulse.flash *= Math.exp(-dt * 8.5);
    world.pulse.speed *= Math.exp(-dt * 2.2);
    world.shake = Math.max(0, world.shake - dt * 2.2);

    const u = post.u;
    const spdRatio = state === 'run' ? clamp((activeRun.speed - 21) / 14, 0, 1) : 0;
    u.speed.value = Math.max(world.pulse.speed * 0.65, spdRatio * 0.55 + (activeRun.dashT > 0 && state === 'run' ? 0.45 : 0));
    u.gold.value = world.pulse.gold + (activeRun.feverT > 0 && state === 'run' ? 0.42 : 0);
    u.danger.value = world.pulse.danger;
    u.flash.value = world.pulse.flash;
    u.wind.value = Math.max(world.pulse.wind * 0.5, spdRatio * 0.3);
    u.cool.value = 0;
    u.bloom.value = 0.26 + clamp(world.glow || 0.3, 0, 1.2) * 0.12 + (activeRun.feverT > 0 ? 0.04 : 0);

    post.render(scene, camera);

    if (state === 'run' || state === 'gameover' || state === 'chapterwin') {
      ui.updateHUD(activeRun, { chars: charBag, auto: autoOn });
    }
    if (state === 'duel') ui.updateBossBubble(world, camera);
  }

  /* ---------------- 测试与自动化接口 ---------------- */
  const bc = {
    get state() { return state; },
    get paused() { return paused; },
    get autoOn() { return autoOn; },
    get run() { return run; },
    get demoRun() { return demoRun; },
    get duel() { return ui.duel; },
    get duelCtx() { return duelCtx; },
    get koInfo() { return koInfo; },
    get previewBossId() { return previewBossId; },
    ui, world, hero, camera, renderer, scene, post, judge, camParams, runtimeErrors,

    startStory, startEndless, startPractice, quitToTitle,
    ultimate: doUltimate,
    pause: togglePause,
    setAuto(v) { autoOn = !!v; syncAutoButtons(); },
    setPreviewBoss(id) { previewBossId = id; },

    teleportToBoss(distBefore = 75, stopIndex = null) {
      if (!run || state !== 'run') return false;
      const stop = stopIndex != null ? run.bossStops[stopIndex] : run.nextBossStop();
      if (!stop) return false;
      run.bossStops.forEach(b => { if (b.s < stop.s && !run.defeated.has(b.s) && !run.skipped.has(b.s)) run.skipped.add(b.s); });
      run.s = Math.max(0, stop.s - distBefore);
      run.prevS = run.s;
      run.bossActive = null;
      run.attacks.length = 0;
      run.track.ensure(run.s + 280);
      for (const o of run.track.obstacles) if (Math.abs(o.s - run.s) < 30) o.dead = true;
      run.invT = 2.0;
      camInit = false;
      return true;
    },

    forceBossDuel(bossId = null, puzzleId = null) {
      if (!run || (state !== 'run' && state !== 'title')) return false;
      const r = state === 'title' ? makePlayRun('story', bossId && G.BOSS_MAP[bossId] ? G.BOSS_MAP[bossId].chapter : 0) : run;
      if (state === 'title') { enterRunUI(); }
      const stop = r.nextBossStop();
      if (!stop) return false;
      if (bossId) { stop.id = bossId; stop.puzzleId = puzzleId || (G.BOSS_MAP[bossId] && G.BOSS_MAP[bossId].puzzle) || stop.puzzleId; }
      if (puzzleId) stop.puzzleId = puzzleId;
      stop.kind = G.BOSS_MAP[stop.id] && G.BOSS_MAP[stop.id].kind === 'boss' ? 'boss' : 'mini';
      r.s = stop.s; r.prevS = r.s; r.frozen = true;
      r.bossActive = { stop, timer: 0, nextAttackT: 3, fired: 0, bossS: stop.s + 10, bossX: 0, bossY: 5.6 };
      openRunDuel(stop);
      return true;
    },

    advance(seconds, stepDt = 1 / 60, renderEvery = 0) {
      stepDt = Math.min(stepDt, 0.05);
      const every = renderEvery > 0 ? renderEvery : Math.max(1, Math.round(0.05 / stepDt));
      const n = Math.max(1, Math.round(seconds / stepDt));
      let acc = 0;
      for (let i = 0; i < n; i++) {
        stepSim(stepDt);
        acc += stepDt;
        if ((i + 1) % every === 0 || i === n - 1) {
          renderFrame(acc);
          acc = 0;
          const activeRun = (state === 'title') ? demoRun : run;
          if (activeRun) activeRun.track.ensure(activeRun.s + 240);
        }
      }
    },

    renderNow() { renderFrame(1 / 60); },

    screenPos(objOrVec) {
      const v = objOrVec.isVector3 ? objOrVec.clone() : (objOrVec.getWorldPosition ? objOrVec.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(objOrVec.x, objOrVec.y, objOrVec.z));
      v.project(camera);
      return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, z: v.z };
    },

    duelScreenInfo() {
      const out = { W, H, panelLeft: $('duelPanel').getBoundingClientRect().left, hero: bc.screenPos(hero.root), boss: null, seals: [] };
      if (world.bossObj) {
        out.boss = bc.screenPos(world.bossObj.group);
        out.bossHead = bc.screenPos(world.bossObj.group.localToWorld(new THREE.Vector3(0, world.bossObj.height, 0)));
      }
      for (const s of world.seals) out.seals.push(bc.screenPos(s.g));
      return out;
    },
  };
  window.__BC = bc;

  /* ---------------- 启动 ---------------- */
  const initCh = clamp(Number(qs.get('chapter') != null ? qs.get('chapter') : (localStorage.getItem('bc_last_ch') || 0)) || 0, 0, 4);
  ui.setBiomePick(initCh);
  makeDemoRun(initCh);
  world.setBiome(initCh, true);
  hero.root.scale.setScalar(camParams.heroScale);
  ui.showScreen('title');
  ui.refreshSoundBtns();
  syncAutoButtons();
  ui.setJudgeStatus('booting', 'Python 预热中…');

  // 进入后空闲预热 Python（本地文件，无需网络）
  setTimeout(() => judge.preload(), 700);

  // URL 直达参数（便于调试、截图与分享指定玩法）
  if (qs.get('mode') === 'endless') startEndless();
  else if (qs.get('boss')) {
    const bid = qs.get('boss');
    const bm = G.BOSS_MAP[bid];
    startPractice((bm && bm.puzzle) || 'ch1_1', bid);
  } else if (qs.get('duel')) {
    startPractice(qs.get('duel'));
  } else if (qs.get('chapter') != null || qs.get('auto') === '1') {
    startStory(initCh, false);
    if (qs.get('z')) {
      const z = Number(qs.get('z')) || 0;
      run.s = z; run.prevS = z; run.track.ensure(z + 280); camInit = false;
    }
  }

  let lastT = performance.now();
  let firstFrame = true;
  function loop(now) {
    requestAnimationFrame(loop);
    if (window.__BC_MANUAL) { lastT = now; return; }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    stepSim(dt);
    renderFrame(dt);
    if (firstFrame) {
      firstFrame = false;
      window.__BC_READY = true;
      const veil = $('bootVeil');
      if (veil) { veil.classList.add('fade'); setTimeout(() => veil.classList.add('hidden'), 650); }
    }
  }
  requestAnimationFrame(loop);
})();
