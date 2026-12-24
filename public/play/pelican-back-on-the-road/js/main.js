'use strict';
/* main.js — 鹈鹕 3D 主循环：标题 Bot 实演背景、固定步长仿真、弹簧追击相机、招牌 HUD 与粒子/音效分发。 */
(() => {
  const T = window.THREE, G = window.G, CFG = G.CFG;
  const qs = new URLSearchParams(location.search);
  const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
  const canvas = document.getElementById('gl');

  const renderer = new T.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1.35 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = T.SRGBColorSpace;

  const world = new G.World(renderer, phone);
  const scene = world.scene, track = world.track;
  const camera = new T.PerspectiveCamera(56, innerWidth / innerHeight, .15, 1400);
  const hero = new G.Hero(scene);
  const post = new G.Post(renderer, { phone });
  const sound = new G.Sound();

  const STORE_KEY = 'pelican3d.v1';
  let store = { bestScore: 0, bestDist: 0, muted: false };
  try { Object.assign(store, JSON.parse(localStorage.getItem(STORE_KEY) || '{}')); } catch (_) {}
  const saveStore = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (_) {} };
  sound.muted = !!store.muted;

  // DOM
  const $ = id => document.getElementById(id);
  const ui = {
    title: $('title'), hud: $('hud'), pause: $('pauseLayer'), over: $('overLayer'),
    titleBest: $('titleBest'), btnStart: $('btnStart'), btnAuto: $('btnAuto'), zoneRow: $('zoneRow'),
    hScore: $('hScore'), hDist: $('hDist'), hFish: $('hFish'), hHearts: $('hHearts'), hShield: $('hShield'),
    hMult: $('hMult'), hCombo: $('hCombo'), comboRing: $('comboRing'), hZoneName: $('hZoneName'), zoneFill: $('zoneFill'),
    feverTxt: $('feverTxt'), gSlots: Array.from(document.querySelectorAll('.g-slot')),
    banner: $('banner'), bTitle: $('bTitle'), bSub: $('bSub'), popups: $('popups'), ctrlHint: $('ctrlHint'),
    btnPause: $('btnPause'), btnMute: $('btnMute'), btnResume: $('btnResume'), btnRestartP: $('btnRestartP'), btnTitleP: $('btnTitleP'),
    pScore: $('pScore'), pDist: $('pDist'), pFish: $('pFish'),
    oReason: $('oReason'), oTitle: $('oTitle'), oScore: $('oScore'), oNewBest: $('oNewBest'), oDist: $('oDist'),
    oFish: $('oFish'), oMult: $('oMult'), oFever: $('oFever'), oSmash: $('oSmash'), oBest: $('oBest'),
    btnRetry: $('btnRetry'), btnTitleO: $('btnTitleO'),
  };
  const HEART_SVG = (on) => `<svg viewBox="0 0 32 32"><path d="M16 28.2C13 25.4 3.4 18.7 3.4 10.9 3.4 6.8 6.5 4 10 4c2.6 0 4.6 1.4 6 3.3C17.4 5.4 19.4 4 22 4c3.5 0 6.6 2.8 6.6 6.9 0 7.8-9.6 14.5-12.6 17.3z" fill="${on ? '#ff5636' : '#2b5466'}" stroke="${on ? '#fff3dc' : '#1c3f4e'}" stroke-width="2"/></svg>`;
  ui.hHearts.querySelectorAll('.heart').forEach(el => el.innerHTML = HEART_SVG(true));

  // 浮动得分字池
  const popPool = [];
  for (let i = 0; i < 26; i++) {
    const el = document.createElement('div'); el.className = 'pop'; el.style.display = 'none';
    ui.popups.appendChild(el);
    popPool.push({ el, active: false, wp: new T.Vector3(), t: 0, life: 1 });
  }
  let popCursor = 0;
  const spawnPop = (text, wx, wy, wz, big = false) => {
    const p = popPool[popCursor++ % popPool.length];
    p.el.textContent = text; p.el.className = big ? 'pop big' : 'pop';
    p.el.style.display = 'block'; p.el.style.opacity = '1';
    p.wp.set(wx, wy, wz); p.t = 0; p.life = big ? 1.05 : .72; p.active = true;
  };

  // 中央横幅
  let bannerT = 0;
  const showBanner = (title, sub = '', tone = 'gold', dur = 2.0) => {
    ui.bTitle.textContent = title; ui.bSub.textContent = sub;
    ui.bSub.style.display = sub ? '' : 'none';
    ui.banner.classList.remove('coral', 'sea');
    if (tone === 'coral' || tone === 'sea') ui.banner.classList.add(tone);
    ui.banner.classList.add('show');
    bannerT = dur;
  };

  // 游戏状态
  const urlZone = qs.has('zone') ? Math.max(0, Math.min(3, parseInt(qs.get('zone'), 10) || 0)) : 0;
  let selectedZone = urlZone;
  let state = 'title'; // title | run | pause | over
  let botOn = qs.get('auto') === '1';
  let fixedMode = false;
  let sim = new G.RunSim({ zone: selectedZone, seed: 20261224 });
  let demoSim = new G.RunSim({ zone: selectedZone, seed: 7717 });
  let demoSeed = 7717;
  let runOffsetS = 0;
  let simTime = 0; // 表现层时间（场景动画始终流动）
  let hitStop = 0, shake = 0, dangerFlash = 0, flashV = 0, overDelay = 0;
  let startWall = 0;
  let camY = 4.25, camX = 0, camFov = 56, camRoll = 0;
  let demoRestartT = 0;

  const refreshTitleBest = () => { ui.titleBest.textContent = `最佳 ${Math.round(store.bestScore).toLocaleString()}`; };
  refreshTitleBest();

  const selectZoneBtn = () => {
    ui.zoneRow.querySelectorAll('.z-btn').forEach(b => b.classList.toggle('active', +b.dataset.zone === selectedZone));
  };
  selectZoneBtn();

  const resetDemo = (zone) => {
    demoSeed = (demoSeed * 1664525 + 1013904223) >>> 0 || 12345;
    demoSim.reset(zone !== undefined ? zone : demoSim.startZone, demoSeed);
    G.Bot.reset();
    demoSim.lane = 0;
    demoRestartT = 0;
  };

  const applySimInstantZone = (s, z) => {
    s.zone = z; s.zonePrev = z; s.zoneBlend = 1; s.startZone = z;
  };

  const setLayers = () => {
    ui.title.classList.toggle('hidden', state !== 'title');
    ui.hud.classList.toggle('hidden', state === 'title');
    ui.pause.classList.toggle('hidden', state !== 'pause');
    ui.over.classList.toggle('hidden', state !== 'over');
    world.setTitleDecor(state === 'title', state === 'title' ? demoSim : sim);
  };

  const startRun = (zoneIdx = selectedZone, opts = {}) => {
    selectedZone = Math.max(0, Math.min(3, zoneIdx));
    selectZoneBtn();
    sim = new G.RunSim({ zone: selectedZone, seed: opts.seed || ((Date.now() & 0xffffff) ^ (Math.random() * 1e5 | 0)) });
    applySimInstantZone(sim, selectedZone);
    if (opts.at) sim.seek(opts.at);
    runOffsetS = sim.s;
    G.Bot.reset();
    if (opts.bot !== undefined) botOn = !!opts.bot;
    hero._open = .1; hero.pouchPulse = 0; hero.crashFlash = 0;
    world.resetStream(sim.s);
    world.applyZone(sim.zone, sim.zone, 1, true);
    for (const p of popPool) { p.active = false; p.el.style.display = 'none'; }
    hitStop = 0; shake = 0; dangerFlash = 0; flashV = 0; overDelay = 0;
    camY = 4.25 + (sim.y || 0) * .5; camX = (sim.x || 0) * .58; camRoll = 0;
    state = 'run'; startWall = simTime;
    ui.ctrlHint.style.opacity = '1';
    setLayers();
    updateHud(true);
    sound.unlock();
    showBanner(G.ZONES[sim.zone].roman + ' · ' + G.ZONES[sim.zone].name, botOn ? '自动驾驶演示中 · 随时按键接管' : '吃鱼群攒连击 · 集四字开狂潮', 'gold', 2.4);
  };

  const toTitle = () => {
    state = 'title';
    applySimInstantZone(demoSim, selectedZone);
    demoSim.reset(selectedZone, demoSeed || 7717);
    G.Bot.reset();
    world.resetStream(demoSim.s);
    world.applyZone(selectedZone, selectedZone, 1, true);
    refreshTitleBest();
    setLayers();
    for (const p of popPool) { p.active = false; p.el.style.display = 'none'; }
    bannerT = 0; ui.banner.classList.remove('show');
  };

  const togglePause = () => {
    if (state === 'run') {
      state = 'pause';
      ui.pScore.textContent = Math.round(sim.score).toLocaleString();
      ui.pDist.textContent = Math.floor(sim.distTotal || sim.s - runOffsetS) + ' m';
      ui.pFish.textContent = sim.fish;
      setLayers();
    } else if (state === 'pause') {
      state = 'run'; setLayers();
    }
  };

  const toggleMute = () => {
    sound.unlock();
    sound.setMuted(!sound.muted);
    store.muted = sound.muted; saveStore();
    ui.btnMute.textContent = sound.muted ? '✕' : '♪';
    ui.btnMute.style.color = sound.muted ? '#ff8b6e' : '';
  };
  ui.btnMute.textContent = sound.muted ? '✕' : '♪';

  const finishRun = (reason) => {
    if (state !== 'run') return;
    state = 'over';
    const dist = Math.floor(sim.distTotal || sim.s - runOffsetS);
    const sc = Math.round(sim.score);
    const isBest = sc > store.bestScore;
    if (isBest) store.bestScore = sc;
    if (dist > store.bestDist) store.bestDist = dist;
    saveStore();
    const reasonMap = { block: '撞上了三轮餐车', gap: '落进了路边水洼', crab: '被招潮蟹夹住了车胎', jump: '撞翻了鱼箱路障', slide: '挂进了渔网横幅', wave: '被风暴巨浪卷走了' };
    ui.oReason.textContent = reasonMap[reason] || '骑行告一段落';
    ui.oTitle.textContent = reason === 'wave' ? '浪口余生' : '抵达驿站';
    ui.oScore.textContent = sc.toLocaleString();
    ui.oNewBest.classList.toggle('hidden', !isBest);
    ui.oDist.textContent = dist.toLocaleString() + ' m';
    ui.oFish.textContent = sim.fish;
    ui.oMult.textContent = '×' + sim.maxMult;
    ui.oFever.textContent = sim.feverCount || 0;
    ui.oSmash.textContent = sim.smashes || 0;
    ui.oBest.textContent = store.bestScore.toLocaleString();
    setLayers();
  };

  // 事件表现
  const _v = new T.Vector3();
  const worldPosOf = (s, x, y) => {
    const p = track.point(s, x || 0, y || 0);
    return { x: p.x, y: p.y, z: p.z };
  };
  let feverCountLocal = 0;
  const handleEvents = (evs, s, isDemo) => {
    for (const e of evs) {
      if (!isDemo) sound.onEvent(e, s);
      switch (e.type) {
        case 'fish': {
          hero.eatFish();
          const wp = worldPosOf(s.s + 1.5, e.x || s.x, (e.y || 1.2) + .4);
          world.burst(wp, 7, { color: '#ffd24a', hdr: 1.6, spread: 3.2, up: 2.5, life: .55, size: .22 });
          if (!isDemo && e.up && s.mult > 1) {
            const hp = worldPosOf(s.s + 2, s.x, s.y + 2.9);
            spawnPop(`×${s.mult} 连击倍率！`, hp.x, hp.y, hp.z, true);
            flashV = Math.max(flashV, .35);
          } else if (!isDemo && e.score && e.score >= 60) {
            const hp = worldPosOf(s.s + 2, s.x, s.y + 2.4);
            spawnPop('+' + e.score, hp.x, hp.y, hp.z, false);
          }
          break;
        }
        case 'conch': {
          const wp = worldPosOf(s.s + 1, s.x, s.y + 1.6);
          world.burst(wp, 16, { color: '#ff9ad5', hdr: 1.5, spread: 4, up: 3.5, life: .7, size: .25 });
          if (!isDemo) spawnPop('+' + e.score, wp.x, wp.y + .8, wp.z, false);
          break;
        }
        case 'glyph': {
          const wp = worldPosOf(s.s + 1.5, e.x || s.x, 2.3);
          world.burst(wp, 26, { color: '#ffca3a', hdr: 2.0, spread: 5.5, up: 4.5, life: .85, size: .3 });
          flashV = Math.max(flashV, .45);
          break;
        }
        case 'fever':
          if (isDemo) break;
          s.feverCount = (s.feverCount || 0) + 1;
          showBanner('乘风 · 逐浪', '四字集齐！7.4 秒金色狂潮 · 撞碎一切障碍', 'gold', 2.5);
          flashV = 1.0;
          {
            const wp = worldPosOf(s.s + 3, 0, 3.5);
            for (const col of ['#ffca3a', '#ff5636', '#4fe3d4']) world.burst(wp, 30, { color: col, hdr: 2.2, spread: 9, up: 8, life: 1.4, size: .32 });
          }
          break;
        case 'jump': {
          const wp = worldPosOf(s.s, s.x, s.y + .2);
          world.burst(wp, e.double ? 14 : 8, { color: '#fff8e8', hdr: 1.2, spread: 3.2, up: 2.2, life: .5, size: .22 });
          break;
        }
        case 'land': {
          const wp = worldPosOf(s.s, s.x, .2);
          world.burst(wp, e.big ? 22 : 10, { color: '#f4dfb2', hdr: 1.1, spread: 4.5, up: 1.8, life: .6, size: .28 });
          if (e.big) shake = Math.max(shake, .22);
          break;
        }
        case 'ramp': {
          if (!isDemo) showBanner('冲浪跳台！', '按住空格展翼滑翔 · 鱼群弧线就在空中', 'sea', 1.8);
          {
            const wp = worldPosOf(s.s, s.x, 1.2);
            world.burst(wp, 24, { color: '#6ff2e8', hdr: 1.8, spread: 5, up: 6, life: .8, size: .26 });
          }
          break;
        }
        case 'wind': {
          const wp = worldPosOf(s.s + 4, s.x, s.y + 1.5);
          world.burst(wp, 14, { color: '#a6fff2', hdr: 1.7, spread: 5, up: 2, life: .6, size: .25 });
          break;
        }
        case 'crabStomp': {
          const wp = worldPosOf(s.s + 1, e.x || s.x, 1.0);
          world.burst(wp, 22, { color: '#ff6b45', hdr: 1.7, spread: 5.5, up: 4.5, life: .75, size: .28 });
          shake = Math.max(shake, .18);
          if (!isDemo) { spawnPop('踩蟹 +' + e.score, wp.x, wp.y + 1.6, wp.z, true); hitStop = Math.max(hitStop, .03); }
          break;
        }
        case 'smash': {
          const wp = worldPosOf(e.s !== undefined ? e.s : s.s, e.x || s.x, e.y || 1.2);
          world.burst(wp, 30, { color: '#ffca3a', hdr: 2.0, spread: 8, up: 6, life: .8, size: .32 });
          world.burst(wp, 16, { color: '#fff3d6', hdr: 1.4, spread: 6, up: 4, life: .6, size: .26 });
          shake = Math.max(shake, .26);
          if (!isDemo) {
            spawnPop('撞碎 +' + (e.score || 50), wp.x, wp.y + 1.5, wp.z, false);
            if (fixedMode) {} else hitStop = Math.max(hitStop, .035);
          }
          break;
        }
        case 'shieldUp': {
          const wp = worldPosOf(s.s, s.x, 1.5);
          world.burst(wp, 24, { color: '#62f3ff', hdr: 1.9, spread: 4, up: 3, life: .8, size: .3 });
          break;
        }
        case 'shieldBreak': {
          const wp = worldPosOf(s.s, s.x, s.y + 1.4);
          world.burst(wp, 36, { color: '#7ef7ff', hdr: 2.2, spread: 8, up: 5, life: .8, size: .34 });
          shake = Math.max(shake, .35);
          if (!isDemo) showBanner('护盾碎裂', '泡泡替你挡下了一击', 'sea', 1.4);
          break;
        }
        case 'hit': {
          const wp = worldPosOf(s.s, s.x, s.y + 1.4);
          world.burst(wp, 28, { color: '#ff5636', hdr: 2.0, spread: 7, up: 5, life: .75, size: .32 });
          shake = Math.max(shake, .62); dangerFlash = 1.0;
          if (!isDemo) {
            if (!fixedMode) hitStop = Math.max(hitStop, .065);
            const names = { block: '撞上餐车！', gap: '跌进水洼！', crab: '小心招潮蟹！', jump: '鱼箱路障！', slide: '渔网缠住了！' };
            showBanner(names[e.kind] || '小心！', `还剩 ${e.hp} 颗心`, 'coral', 1.35);
          }
          break;
        }
        case 'near':
          if (!isDemo && Math.random() < .35) { const wp = worldPosOf(s.s, s.x, s.y + 2.3); spawnPop('擦身 +' + e.score, wp.x, wp.y, wp.z, false); }
          break;
        case 'surgeStart':
          if (!isDemo) { showBanner('风暴巨浪追来了！', '全速前进 · 千万别失误减速', 'sea', 2.6); shake = Math.max(shake, .3); }
          break;
        case 'waveHit':
          shake = Math.max(shake, .7); flashV = 1.0;
          {
            const wp = worldPosOf(s.s - 2, 0, 1.5);
            world.burst(wp, 50, { color: '#d8ffff', hdr: 1.6, spread: 10, up: 8, life: 1.1, size: .4 });
          }
          break;
        case 'surgeEnd':
          if (!isDemo) showBanner('甩开了巨浪！', '海风重新轻快起来', 'sea', 1.6);
          break;
        case 'zone': {
          if (!isDemo) {
            const z = G.ZONES[s.zone];
            showBanner(z.roman + ' · ' + z.name, z.sub || '海风吹向新的海岸', 'gold', 2.4);
          }
          break;
        }
        case 'over':
          if (!isDemo) finishRun(e.reason);
          break;
      }
    }
  };

  // HUD
  let hudTick = 0, lastHeartHp = -1;
  const updateHud = (force = false) => {
    hudTick++;
    if (!force && hudTick % 2 !== 0) return;
    ui.hScore.textContent = Math.round(sim.score).toLocaleString();
    ui.hDist.textContent = Math.floor(sim.distTotal || sim.s - runOffsetS) + ' m';
    ui.hFish.textContent = '🐟 ' + sim.fish;
    if (force || sim.hp !== lastHeartHp) {
      const hs = ui.hHearts.querySelectorAll('.heart');
      hs.forEach((el, i) => { el.innerHTML = HEART_SVG(i < sim.hp); el.style.transform = i === sim.hp && sim.invulnT > 1.3 ? 'scale(1.35)' : ''; });
      lastHeartHp = sim.hp;
    }
    ui.hShield.classList.toggle('hidden', !sim.shield);
    ui.hMult.textContent = '×' + sim.mult;
    ui.hCombo.textContent = '连击 ' + sim.combo;
    const frac = sim.combo > 0 ? Math.max(0, Math.min(1, sim.comboT / CFG.COMBO_T)) : 0;
    ui.comboRing.style.strokeDashoffset = (238.8 * (1 - frac)).toFixed(1);
    ui.comboRing.style.stroke = sim.mult >= 5 ? '#ff6b3d' : '#ffca3a';
    for (let i = 0; i < 4; i++) ui.gSlots[i].classList.toggle('lit', !!sim.glyphs[i] || sim.feverT > 0);
    if (sim.feverT > 0) {
      ui.feverTxt.classList.remove('hidden');
      ui.feverTxt.textContent = `狂潮 ${sim.feverT.toFixed(1)}s`;
    } else ui.feverTxt.classList.add('hidden');
    const z = G.ZONES[sim.zone];
    ui.hZoneName.textContent = z.roman + ' · ' + z.name + (sim.surgeOn ? ` · 巨浪 ${sim.surgeTimer.toFixed(0)}s` : '');
    const zProg = ((sim.distTotal || sim.s) % CFG.ZONE_LEN) / CFG.ZONE_LEN;
    ui.zoneFill.style.width = (zProg * 100).toFixed(1) + '%';
    if (simTime - startWall > 9) ui.ctrlHint.style.opacity = '.55';
  };

  // 相机
  const _camPos = new T.Vector3(), _look = new T.Vector3();
  const updateCamera = (dt, targetSim, isTitle) => {
    const W = innerWidth, H = innerHeight;
    if (isTitle) {
      // 斜前陆侧回望角色：压低机位，让碧海、天空与身后大浪同框作海报
      const bob = Math.sin(simTime * .5) * .08;
      const cp = track.point(targetSim.s + 5.8, 3.55, 1.9 + bob);
      const lp = track.point(targetSim.s - 1.5, -1.6, 2.0);
      camera.position.set(cp.x, cp.y, cp.z);
      camera.up.set(0, 1, 0);
      camera.lookAt(lp.x, lp.y, lp.z);
      camera.rotateZ(-.015);
      if (Math.abs(camera.fov - 48) > .01) { camera.fov = 48; camera.updateProjectionMatrix(); }
      camera.setViewOffset(W, H, -0.12 * W, -0.02 * H, W, H);
      return;
    }
    camera.clearViewOffset();
    const flying = targetSim.flying || targetSim.y > 3.5;
    const back = 8.3 + (flying ? 2.2 : 0) + (targetSim.feverT > 0 ? .6 : 0);
    const k = 1 - Math.exp(-dt * 10);
    camX += (targetSim.x * .56 - camX) * k;
    camY += ((4.05 + targetSim.y * .62) - camY) * (1 - Math.exp(-dt * 6));
    camRoll += ((-targetSim.lean * .045) - camRoll) * (1 - Math.exp(-dt * 8));
    const cp = track.point(targetSim.s - back, camX, camY);
    shake = Math.max(0, shake - dt * 1.9);
    const sh = shake * shake * 1.6;
    const sx = (Math.sin(simTime * 67) * .6 + Math.sin(simTime * 113) * .4) * sh;
    const sy = (Math.cos(simTime * 79) * .6 + Math.sin(simTime * 131) * .4) * sh;
    camera.position.set(cp.x + sx * .6, cp.y + sy, cp.z);
    camera.up.set(0, 1, 0);
    const lp = track.point(targetSim.s + 10.5, targetSim.x * .32, 1.3 + targetSim.y * .84);
    camera.lookAt(lp.x, lp.y, lp.z);
    camera.rotateZ(camRoll);
    const spd = (targetSim.speed - CFG.V0) / (CFG.VMAX - CFG.V0);
    const wantFov = 55 + spd * 5.5 + (targetSim.feverT > 0 ? 4.5 : 0) + (flying ? 2.5 : 0);
    camFov += (wantFov - camFov) * (1 - Math.exp(-dt * 4));
    if (Math.abs(camera.fov - camFov) > .01) { camera.fov = camFov; camera.updateProjectionMatrix(); }
  };

  // 推进一帧（固定步长或真实 dt）
  const tick = (dt, allowHitStop = true) => {
    if (state === 'pause') return;
    simTime += dt;

    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) ui.banner.classList.remove('show'); }

    let activeSim = sim, isTitle = state === 'title';
    if (isTitle) {
      // 标题背景：Bot 实机骑行为角色与海岸动态布景
      G.Bot.tick(demoSim, dt);
      demoSim.step(dt);
      demoSim.events.length = 0;
      if (demoSim.dead || demoSim.s > 1650) {
        demoRestartT += dt;
        if (demoRestartT > .9) { resetDemo(selectedZone); world.resetStream(0); demoRestartT = -999; }
      } else demoRestartT = 0;
      activeSim = demoSim;
    } else if (state === 'run') {
      if (allowHitStop && hitStop > 0) {
        hitStop -= dt;
      } else {
        if (botOn) G.Bot.tick(sim, dt);
        sim.step(dt);
        handleEvents(sim.events, sim, false);
        sim.events.length = 0;
        if (sim.dead && state === 'run') finishRun(sim.deathReason);
      }
    }

    // 视觉更新（暂停时海面/天空轻微呼吸但角色与道具静止）
    const visDt = state === 'pause' ? 0 : dt;
    // 注意：world 的螃蟹相位使用传入 time，必须与 run.js 碰撞用的 this.time 一致（非标题时传 sim.time）
    if (isTitle) {
      world.update(activeSim, dt, { time: simTime, title: true });
      hero.update(activeSim, dt, { time: simTime });
    } else {
      world.update(activeSim, state === 'pause' ? 0 : dt, { time: activeSim.time });
      hero.update(activeSim, visDt, { time: activeSim.time });
      updateHud();
    }
    world.setTitleDecor(isTitle, isTitle ? activeSim : null);

    // post 氛围参数
    const u = post.u;
    const feverT = activeSim.feverT || 0;
    const wantGold = feverT > 0 ? 1 : 0;
    u.gold.value += (wantGold - u.gold.value) * Math.min(1, dt * 5);
    const spdNorm = Math.max(0, (activeSim.speed - CFG.V0) / (CFG.VMAX - CFG.V0));
    u.speed.value += (((feverT > 0 ? .55 : .15) + spdNorm * .35 + (activeSim.flying ? .25 : 0)) - u.speed.value) * Math.min(1, dt * 5);
    u.wind.value += ((activeSim.flying ? .65 : activeSim.gliding ? .3 : 0) - u.wind.value) * Math.min(1, dt * 5);
    dangerFlash = Math.max(0, dangerFlash - dt * 2.4);
    flashV = Math.max(0, flashV - dt * 2.8);
    u.danger.value = Math.min(1, dangerFlash + (activeSim.surgeOn && activeSim.waveGap < 14 ? (.4 + .2 * Math.sin(simTime * 6)) : 0));
    u.flash.value = flashV * .5;
    u.cool.value = activeSim.zone === 3 ? .25 : 0;
    u.bloom.value = .36 + (activeSim.feverT > 0 ? .12 : 0) + (activeSim.zone === 3 ? .08 : 0);

    updateCamera(dt, activeSim, isTitle);

    // 浮动字投影
    if (!isTitle) {
      for (const p of popPool) {
        if (!p.active) continue;
        p.t += dt; p.wp.y += dt * 1.6;
        if (p.t >= p.life) { p.active = false; p.el.style.display = 'none'; continue; }
        _v.copy(p.wp).project(camera);
        if (_v.z > 1) { p.el.style.display = 'none'; continue; }
        p.el.style.display = 'block';
        p.el.style.left = ((_v.x * .5 + .5) * W_()) + 'px';
        p.el.style.top = ((-_v.y * .5 + .5) * innerHeight) + 'px';
        p.el.style.opacity = String(Math.max(0, 1 - Math.pow(p.t / p.life, 2)));
      }
    }
  };
  const W_ = () => innerWidth;

  // resize
  const _dbSize = new T.Vector2();
  const onResize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.getDrawingBufferSize(_dbSize);
    post.size(_dbSize.x, _dbSize.y);
  };
  addEventListener('resize', onResize);
  onResize();

  // 键盘与触屏
  const onFirstGesture = () => sound.unlock();
  addEventListener('pointerdown', onFirstGesture, { passive: true });
  addEventListener('keydown', e => {
    onFirstGesture();
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) e.preventDefault();
    if (code === 'KeyM' && !e.repeat) { toggleMute(); return; }
    if (code === 'Enter' && !e.repeat) {
      if (state === 'title' || state === 'over') startRun(selectedZone);
      else if (state === 'pause') togglePause();
      return;
    }
    if ((code === 'KeyP' || code === 'Escape') && !e.repeat) { togglePause(); return; }
    if (state !== 'run') return;
    if (botOn && ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'Space', 'KeyW', 'ArrowUp', 'ArrowDown', 'KeyS'].includes(code)) {
      botOn = false; // 玩家接管
    }
    if (code === 'ArrowLeft' || code === 'KeyA') { if (!e.repeat) sim.laneMove(-1); }
    else if (code === 'ArrowRight' || code === 'KeyD') { if (!e.repeat) sim.laneMove(1); }
    else if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') { if (!e.repeat) sim.jump(); }
    else if (code === 'ArrowDown' || code === 'KeyS') { if (!e.repeat) sim.slide(); }
  });
  addEventListener('keyup', e => {
    if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') sim.releaseJump();
  });

  let tStart = null;
  canvas.addEventListener('touchstart', e => {
    if (!e.touches.length) return;
    tStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, time: performance.now(), moved: false };
  }, { passive: true });
  canvas.addEventListener('touchmove', e => {
    if (!tStart || state !== 'run' || tStart.moved) return;
    const dx = e.touches[0].clientX - tStart.x, dy = e.touches[0].clientY - tStart.y;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) {
      if (botOn) botOn = false;
      sim.laneMove(dx > 0 ? 1 : -1); tStart.moved = true;
    } else if (dy < -36 && Math.abs(dy) > Math.abs(dx)) {
      if (botOn) botOn = false;
      sim.jump(); tStart.moved = true;
    } else if (dy > 36 && Math.abs(dy) > Math.abs(dx)) {
      if (botOn) botOn = false;
      sim.slide(); tStart.moved = true;
    }
  }, { passive: true });
  canvas.addEventListener('touchend', () => {
    if (tStart && !tStart.moved && state === 'run') {
      if (botOn) botOn = false;
      sim.jump(); setTimeout(() => sim.releaseJump(), 130);
    }
    tStart = null;
  }, { passive: true });

  // 按钮
  ui.zoneRow.querySelectorAll('.z-btn').forEach(b => {
    b.addEventListener('click', () => {
      selectedZone = +b.dataset.zone;
      selectZoneBtn();
      applySimInstantZone(demoSim, selectedZone);
      demoSim.zonePrev = selectedZone; demoSim.zoneBlend = 1;
      world.applyZone(selectedZone, selectedZone, 1, true);
    });
  });
  ui.btnStart.addEventListener('click', () => startRun(selectedZone));
  const syncAutoBtn = () => { ui.btnAuto.textContent = '自动驾驶：' + (botOn ? '开' : '关'); ui.btnAuto.classList.toggle('on', botOn); };
  syncAutoBtn();
  ui.btnAuto.addEventListener('click', () => { botOn = !botOn; syncAutoBtn(); });
  ui.btnPause.addEventListener('click', togglePause);
  ui.btnMute.addEventListener('click', toggleMute);
  ui.btnResume.addEventListener('click', togglePause);
  ui.btnRestartP.addEventListener('click', () => startRun(selectedZone));
  ui.btnTitleP.addEventListener('click', toTitle);
  ui.btnRetry.addEventListener('click', () => startRun(selectedZone));
  ui.btnTitleO.addEventListener('click', toTitle);

  // 初始化演示世界与标题镜头首帧
  world.resetStream(0);
  world.applyZone(demoSim.zone, demoSim.zone, 1, true);
  toTitle();

  let lastT = performance.now(), acc = 0;
  const FIX = 1 / 60;
  const frame = (now) => {
    requestAnimationFrame(frame);
    if (fixedMode) { lastT = now; return; }
    const dt = Math.min(.08, Math.max(0, (now - lastT) / 1000));
    lastT = now;
    acc += dt;
    let n = 0;
    while (acc >= FIX && n < 5) { tick(FIX, true); acc -= FIX; n++; }
    if (n === 5) acc = 0;
    sound.update(dt, state === 'title' ? demoSim : sim, state === 'run');
    post.render(scene, camera);
  };
  requestAnimationFrame(frame);

  // QA / 宣传片钩子
  const api = {
    renderer, scene, camera, post, world, hero, track,
    get sim() { return state === 'title' ? demoSim : sim; },
    get gameSim() { return sim; },
    get state() { return state; },
    get botOn() { return botOn; },
    set botOn(v) { botOn = !!v; syncAutoBtn(); },
    start: (zone = 0, opts = {}) => startRun(zone, opts),
    toTitle,
    setBot: v => { botOn = !!v; syncAutoBtn(); },
    setFixedMode(v) { fixedMode = !!v; acc = 0; lastT = performance.now(); },
    stepFixed(dt = 1 / 60) {
      tick(dt, false);
      post.render(scene, camera);
    },
  };
  window.__PG = api;

  // URL 参数直达
  if (qs.get('at') || qs.get('auto') === '1') {
    const at = qs.get('at') ? parseFloat(qs.get('at')) || 0 : 0;
    startRun(urlZone, { at: at || undefined, seed: qs.has('seed') ? +qs.get('seed') : undefined, bot: qs.get('auto') === '1' });
  }
})();
