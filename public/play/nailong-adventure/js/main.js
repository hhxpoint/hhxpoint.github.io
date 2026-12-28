import { Run, chapters, total, powers } from './run.js';
import { View } from './view.js';
import { AudioDirector } from './audio.js';
import { badge } from './badges.js';
const $ = (id) => document.getElementById(id),
  canvas = $('world'),
  audio = new AudioDirector();
const query = new URLSearchParams(location.search),
  lowMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const local = ['localhost', '127.0.0.1'].includes(location.hostname),
  fixed = local && query.has('capture');
const memory = {
  read(k) {
    try {
      return Number(localStorage.getItem('sprout:' + k)) || 0;
    } catch {
      return 0;
    }
  },
  write(k, v) {
    try {
      localStorage.setItem('sprout:' + k, v);
    } catch {}
  },
};
let view,
  mode = 'home',
  preview = 0,
  clock = 0,
  then = performance.now(),
  stampTime = -10,
  msgEnd = 0,
  slow = 0,
  frames = 0,
  assisted = false;
const run = new Run(onEvent);
function renderSound() {
  $('volume').setAttribute('aria-label', audio.enabled ? '关闭声音' : '开启声音');
  $('volume')
    .querySelector('use')
    .setAttribute('href', audio.enabled ? '#sound' : '#mute');
}
function toggleSound() {
  audio.toggle();
  if (audio.enabled) audio.start();
  memory.write('mute', Number(!audio.enabled));
  renderSound();
}
function show(next) {
  mode = next;
  document.body.dataset.mode = mode;
  $('home').hidden = mode !== 'home';
  $('hud').hidden = mode !== 'play';
  $('overlay').hidden = mode !== 'over';
  $('speed').style.opacity = 0;
  document.activeElement?.blur();
}
function transition(strength = 0.66) {
  if (!lowMotion && !fixed)
    $('flash').animate([{ opacity: strength }, { opacity: 0 }], { duration: 486, easing: 'ease-out' });
}
function previewStage(i) {
  preview = i;
  Array.from($('route-buttons').children).forEach((b, j) => b.setAttribute('aria-pressed', i === j));
  $('location').textContent = `0${i + 1}　${chapters[i].title}`;
  $('forecast').textContent = chapters[i].weather;
  $('mission')?.classList.toggle('is-night', i === 5);
  if (view) {
    transition(0.34);
    audio.tone(413 + i * 48, 0.18, 'sine', 0.07);
    draw(0.016);
  }
}
function start(auto = false) {
  audio.start();
  audio.stageReveal(0);
  assisted = auto;
  run.reset(auto ? 529 : (Math.random() * 4294967296) >>> 0, auto);
  view.bits.forEach((m) => (m.visible = false));
  view.follow = view.lean = view.shake = view.pulse = 0;
  clock = 0;
  stampTime = -12;
  msgEnd = 0;
  $('toast').textContent = '';
  setText('combo-value', 'x1');
  setText('combo-streak', '0');
  $('combo')?.classList.remove('is-hot');
  show('play');
  transition();
  then = performance.now();
  draw(0.02);
}
function notify(s, duration = 1.1) {
  $('toast').textContent = s;
  msgEnd = run.time + duration;
}
function onEvent(k, o) {
  switch (k) {
    case 'jump':
      audio.tone(492, 0.095, 'triangle', 0.048);
      break;
    case 'star':
      view.spark(run);
      audio.collect('star');
      break;
    case 'clear':
      audio.tone(819, 0.119, 'sine', 0.053);
      break;
    case 'seal':
      view.spark(run, true);
      audio.power();
      notify('✿  收到了「' + chapters[run.chapter].title + '」花印', 1.64);
      break;
    case 'chapter': {
      const c = chapters[o];
      audio.stageReveal(o);
      stampTime = run.time;
      $('stagetitle').children[0].textContent = `0${o + 1}  /  ${c.age}`;
      $('stagetitle').children[1].textContent = c.title;
      $('stagetitle').children[2].textContent = c.poem;
      transition(0.83);
      view.spark(run, true);
      break;
    }
    case 'finish':
      finish();
      break;
    case 'break':
      notify('泡泡替你挡了一次！');
      audio.tone(288, 0.28);
      break;
    case 'hit':
    case 'rescue':
      notify(k === 'hit' ? '撞到啦，跟紧星星！' : '风托住了你，再出发！');
      view.shake = 1;
      audio.hit();
      break;
    default:
      if (powers[k]) {
        view.spark(run, true);
        audio.power();
        notify(powers[k]);
      }
  }
}
function setText(id, s) {
  if ($(id).textContent !== String(s)) $(id).textContent = s;
}
function hud() {
  const c = chapters[run.chapter],
    t = run.time;
  setText('points', run.score.toLocaleString('en-US'));
  setText('mult', '×' + run.multi);
  if ($('life').dataset.v !== String(run.hearts)) {
    $('life').dataset.v = run.hearts;
    $('life').innerHTML =
      '♥'.repeat(run.hearts) + '<span class="off">' + '♥'.repeat(3 - run.hearts) + '</span>';
  }
  setText('chapter', `0${c.i + 1}　${c.title}`);
  setText('meters', `${Math.floor(run.d)} / ${total} m`);
  document.querySelector('.track i').style.width = `${(run.d / total) * 100}%`;
  setText(
    'powers',
    [
      run.shield ? '◉  护盾' : '',
      run.dash ? `冲刺 ${Math.ceil(run.dash)}s` : '',
      run.magnet ? `磁铁 ${Math.ceil(run.magnet)}s` : '',
      run.seals ? `✿  ${count(run.seals)} / 6` : '',
    ]
      .filter(Boolean)
      .join('\n'),
  );
  setText('combo-value', `x${run.multi}`);
  setText('combo-streak', String(run.streak).padStart(2, '0'));
  $('combo')?.classList.toggle('is-hot', run.multi > 1);
  $('speed').style.opacity = run.dash ? 0.8 : 0;
  $('takeover').hidden = !run.auto;
  $('keys').hidden = run.auto || t > 4.8;
  $('stagetitle').style.opacity = t - stampTime < 1.68 ? 1 : 0;
  if (t >= msgEnd || t - stampTime < 1.76) setText('toast', '');
  const row = run.rows[run.row],
    eta = row ? (row.s - run.d) / run.speed : 999;
  let cue = '';
  if (!run.auto && !run.dash && eta > 0 && eta < 1.035) {
    if (row.action === 'jump') cue = '↑  跳过矮栏';
    else if (row.action === 'duck') cue = '↓  滑过吊杆';
    else if (row.lane !== run.lane && row.s > 30) cue = row.lane < run.lane ? '←  向左换道' : '向右换道  →';
  }
  setText('cue', cue);
  if (cue) $('keys').hidden = true;
}
function count(n) {
  return n.toString(2).split('1').length - 1;
}
function panel(label, title, copy, results, action) {
  show('over');
  setText('eyebrow', label);
  setText('headline', title);
  setText('copy', copy);
  $('results').innerHTML = results;
  setText('resume', action);
  $('resume').focus({ preventScroll: true });
}
function finish() {
  const seals = count(run.seals),
    record = memory.read('best');
  if (!assisted) memory.write('best', Math.max(record, run.score));
  setText('best-score', memory.read('best').toLocaleString('en-US'));
  audio.stageReveal(5);
  const stamps = chapters
    .map((c, i) => `<em title="${c.title}" class="${run.seals & (1 << i) ? 'got' : ''}">✿</em>`)
    .join('');
  panel(
    assisted ? '观景旅程 · 不计入纪录' : run.score > record ? '本机新纪录' : '四季邮路 · 全程抵达',
    seals === 6 ? '六封信，都送到了！' : '芽芽，长大了。',
    `跑过 ${total} 米，收下 ${seals} 枚花印。${seals === 6 ? '从前仰头看见的星星，如今就在脚下。' : '下次沿着金色星路，找回错过的花印吧。'}`,
    `${stamps}<br><strong>${run.score.toLocaleString('en-US')} 分</strong><br>星星 ${run.stars}　最高连击 ${run.best}　碰撞 ${run.hits}<br>个人最佳 ${memory.read('best').toLocaleString('en-US')} 分`,
    assisted ? '自己跑一次' : '再跑一次',
  );
}
function pause() {
  if (run.done || mode === 'home') return;
  if (run.paused) {
    run.paused = false;
    show('play');
    then = performance.now();
    draw(0.016);
    return;
  }
  run.paused = true;
  panel(
    `0${run.chapter + 1}  /  ${chapters[run.chapter].title}`,
    '歇一会儿',
    `已跑 ${Math.floor(run.d)} 米 · 收到 ${count(run.seals)} 枚花印`,
    '左右换道　↑ 跳跃　↓ 滑行<br>高箱要绕，矮栏要跳，吊杆要滑。',
    '继续前进',
  );
}
function take() {
  run.auto = false;
  $('takeover').hidden = true;
  $('takeover').blur();
  notify('现在由你接手！');
}
function act(key) {
  if (mode !== 'play') return;
  if (run.auto) take();
  run.input(key);
}
function home() {
  run.reset();
  clock = 0;
  show('home');
  previewStage(0);
  setText('best-score', memory.read('best').toLocaleString('en-US'));
}
function bind() {
  chapters.forEach((c, i) => {
    const b = document.createElement('button');
    b.title = '预览 · ' + c.title;
    b.setAttribute('aria-label', b.title);
    b.innerHTML = badge(i);
    b.onclick = () => previewStage(i);
    $('route-buttons').append(b);
  });
  $('start').onclick = () => start();
  $('auto').onclick = () => start(true);
  $('takeover').onclick = take;
  $('stop').onclick = pause;
  $('resume').onclick = () => (run.done ? start() : pause());
  $('home-btn').onclick = home;
  $('volume').onclick = (e) => {
    toggleSound();
    if (e.detail) $('volume').blur();
  };
  $('how').onclick = () => $('guide').showModal();
  $('fullscreen').hidden = !document.fullscreenEnabled;
  $('fullscreen').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      $('fullscreen').hidden = true;
    }
  };
  if (location.pathname.startsWith('/play/')) $('backlink').href = '/games/';
  if (matchMedia('(pointer:coarse)').matches)
    $('keys').innerHTML = '<span>左右滑换道</span><span>轻点跳跃</span><span>下滑俯身</span>';
  document.addEventListener('fullscreenchange', () =>
    $('fullscreen').setAttribute('aria-label', document.fullscreenElement ? '退出全屏' : '全屏'),
  );
  const keys = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'jump',
    KeyW: 'jump',
    Space: 'jump',
    ArrowDown: 'duck',
    KeyS: 'duck',
  };
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || $('guide').open) return;
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return;
    if (e.code === 'KeyM') toggleSound();
    else if (e.code === 'KeyP' || e.code === 'Escape') pause();
    else if (e.code === 'Enter' && mode === 'home' && e.target === document.body) start();
    else if (keys[e.code] && mode === 'play') {
      e.preventDefault();
      act(keys[e.code]);
    }
  });
  let gesture;
  canvas.onlostpointercapture = () => (gesture = null);
  canvas.onpointerdown = (e) => {
    if (mode !== 'play' || !e.isPrimary) return;
    gesture = e;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointercancel = () => (gesture = null);
  const swipe = (e, end) => {
    if (!gesture || e.pointerId !== gesture.pointerId) return;
    const x = e.clientX - gesture.clientX,
      y = e.clientY - gesture.clientY;
    if (Math.hypot(x, y) < 23) {
      if (end) {
        act('jump');
        gesture = null;
      }
      return;
    }
    gesture = null;
    act(Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'jump' : 'duck');
  };
  canvas.onpointermove = (e) => swipe(e, false);
  canvas.onpointerup = (e) => swipe(e, true);
  document.onvisibilitychange = () => {
    then = performance.now();
    if (document.hidden && mode === 'play') pause();
  };
  addEventListener('resize', () => {
    view.resize();
    draw(0.016);
  });
  let recover;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (mode === 'play') pause();
    recover = setTimeout(() => problem('画面连接中断，正在等待显卡恢复…'), 1200);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(recover);
    $('loading').hidden = true;
    view.resize();
    draw(0.016);
  });
}
function draw(dt) {
  if (mode === 'play') hud();
  view.draw(run, clock, dt, mode === 'home', mode === 'home' ? preview : run.chapter, lowMotion);
}
function frame(now) {
  const dt = Math.min(0.132, Math.max(0, (now - then) / 1000));
  then = now;
  if (!document.hidden && mode !== 'over' && !view.renderer.getContext().isContextLost()) {
    clock += dt;
    if (mode === 'play') run.advance(dt);
    draw(dt);
    if (++frames > 50) {
      slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 24 && view.quality > 0.68) {
        view.quality -= 0.16;
        slow = 0;
        view.resize();
      }
    }
  }
  requestAnimationFrame(frame);
}
function problem(reason) {
  $('loading').hidden = false;
  $('loading').querySelector('b').textContent = reason;
  $('loading').querySelector('button').hidden = false;
}
try {
  view = new View(canvas);
  audio.enabled = !memory.read('mute');
  renderSound();
  bind();
  home();
  $('loading').hidden = true;
  if (query.get('auto') === '1' || query.get('run') === '1') start(query.get('auto') === '1');
  if (fixed) {
    // Only localhost capture sessions use a deterministic clock. Same gameplay and collision code.
    window.captureRun = {
      run,
      view,
      step(dt) {
        if (mode !== 'over') {
          clock += dt;
          if (mode === 'play') run.advance(dt);
          draw(Math.min(0.05, dt));
        }
        return {
          mode,
          chapter: run.chapter,
          d: run.d,
          score: run.score,
          stars: run.stars,
          seals: run.seals,
          hearts: run.hearts,
          auto: run.auto,
          calls: view.renderer.info.render.calls,
        };
      },
      start,
      home,
    };
  } else requestAnimationFrame(frame);
  let n = 1;
  const prep = () => {
    if (n < 6) {
      if (mode !== 'over') view.prepare(n++);
      setTimeout(prep, 950);
    }
  };
  setTimeout(prep, 680);
} catch (e) {
  console.error(e);
  problem('无法开启 3D 画面。请使用支持 WebGL 2 的浏览器并开启硬件加速。');
}
