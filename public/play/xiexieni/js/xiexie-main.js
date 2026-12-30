'use strict';
/* 蟹蟹你：在 main.js 建立 game 实例之后、boot() 进入 toTitle() 之前接上去。 */
(() => {
  const game = G.game;
  if (!game || game.__xxBound) return;
  game.__xxBound = true;
  const $ = id => document.getElementById(id);

  function recommended() {
    const stars = (game.ui && game.ui.save && game.ui.save.stars) || {};
    return G.STAGES.find(s => s.xx && !((stars[s.id] || [])[0])) || G.stage('11-1');
  }

  const STOPS = [
    ['11-1', '破浪', '#38e0d8'], ['11-2', '镜沙', '#8fe8f2'], ['11-3', '椰影', '#f5c15c'],
    ['11-4', '夕港', '#ff7a4e'], ['11-5', '蓝泪', '#4f9cff'],
  ];
  const box = $('xx-stops');
  const btns = STOPS.map(([id, label, col]) => {
    if (!box) return null;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'xx-stop'; b.dataset.id = id;
    b.style.setProperty('--c', col);
    b.innerHTML = `<i></i><span>${label}</span><small>${id}</small>`;
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); window.XX.play(id); });
    box.appendChild(b);
    return b;
  });
  function syncStops() {
    const cur = game.stage && game.stage.xx ? game.stage.id : '';
    for (const b of btns) if (b) b.classList.toggle('on', b.dataset.id === cur);
    if (box) box.dataset.cur = cur;
  }

  const origPlay = game.play.bind(game), origNext = game.next.bind(game), origToTitle = game.toTitle.bind(game);
  game.play = stage => {
    if (stage && stage.xx) {
      if (!['title', 'over', 'win', 'shop', 'map', 'quest', 'run', 'pause'].includes(game.state)) return;
      game.audio.start(); game.audio.pause(false); game.audio.fx('go'); game.stage = stage; game.newRun(); game.orbit = 0; game.fade = 1; game.waveAt = -20; game.go();
      document.querySelectorAll('#b-start').forEach(b => { const at = document.getElementById('next-at'); if (at) at.textContent = stage.id; });
      syncStops();
      return;
    }
    origPlay(stage);
    syncStops();
  };
  game.next = () => {
    if (game.stage && game.stage.xx) {
      if (game.state !== 'win') return;
      const nx = G.STAGES[game.stage.idx + 1];
      if (nx && nx.xx) game.play(nx); else game.home();
      return;
    }
    origNext();
  };
  function stageTitleBackdrop() {
    const r = game.run; if (!r) return;
    r.s = 54; r.x = 0; r.y = 0;
    if (r.seg && r.seg.obs) r.seg.obs = r.seg.obs.filter(o => Math.abs((o.s0 + (o.s1 || o.s0)) / 2 - 54) > 13);
    if (r.seg && r.seg.items) r.seg.items = r.seg.items.filter(it => Math.abs(it.s - 54) > 22);
    if (r.seg && r.seg.pads) r.seg.pads = r.seg.pads.filter(p => Math.abs(p.s - 54) > 12);
    game.world.clear();
    game.world.setZone(r.zone, true);
    game.world.sync(r, true);
    game.waveAt = null; game.wash = 0;
    game.place(0, 0);
    for (let i = 0; i < 48; i++) game.world.update(1 / 60, r, game.cam, { x: game.pose.x - game.world.base.x, z: game.pose.z - game.world.base.z, dx: -Math.sin(game.crabYaw), dz: -Math.cos(game.crabYaw) });
    game.draw();
  }

  let quickJumpDone = false;
  game.toTitle = () => {
    origToTitle();
    const rec = recommended();
    game.stage = rec;
    game.newRun();
    stageTitleBackdrop();
    game.show(); game.ui.show('title');
    syncStops();
    if (!quickJumpDone) {
      quickJumpDone = true;
      const q = new URLSearchParams(location.search).get('stage'), s = q && G.stage(q);
      if (s && s.xx) setTimeout(() => { if (game.state === 'title') game.play(s); }, 80);
    }
  };

  window.XX = Object.assign(G.XX || {}, {
    play: id => { const s = typeof id === 'string' ? G.stage(id) : id; if (s && s.xx) game.play(s); },
    stage: id => G.stage(id),
    recommended,
    game,
    // 测试用：暂停 rAF 手动步进（开启后由测试端呼叫 game.tick(dt); game.draw()）
    manual: on => {
      if (on && !game.__xxOrigFrame) { game.__xxOrigFrame = game.frame; game.frame = () => {}; }
      else if (!on && game.__xxOrigFrame) { game.frame = game.__xxOrigFrame; game.last = performance.now(); }
    },
  });
})();
