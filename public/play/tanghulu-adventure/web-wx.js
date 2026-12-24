/* 糖葫芦历险记 · 浏览器 wx 兼容层（实时 requestAnimationFrame 时钟，非虚拟步进） */
(function () {
  'use strict';

  window.__GAME_BASE = './';

  var stageEl = document.getElementById('stage');
  var mainCanvas = document.getElementById('game-canvas');
  var mainCanvasClaimed = false;
  var resizeListeners = [];
  var showListeners = [];
  var hideListeners = [];
  var errorListeners = [];
  var stageSize = { width: 375, height: 667 };

  function computeStageSize() {
    if (!stageEl) return { width: 375, height: 667 };
    var rect = stageEl.getBoundingClientRect();
    var availH = Math.max(380, Math.floor(window.innerHeight - rect.top - 54));
    var availW = Math.max(280, Math.floor(Math.min(stageEl.parentElement.clientWidth || 9999, window.innerWidth - 24)));
    var ratio = 375 / 667;
    var h = Math.min(860, availH);
    var w = Math.round(h * ratio);
    if (w > availW) {
      w = availW;
      h = Math.round(w / ratio);
    }
    return { width: w, height: h };
  }

  function applyStageSize() {
    var next = computeStageSize();
    var changed = next.width !== stageSize.width || next.height !== stageSize.height;
    stageSize = next;
    if (stageEl) {
      stageEl.style.width = next.width + 'px';
      stageEl.style.height = next.height + 'px';
    }
    return changed;
  }

  applyStageSize();

  function storageKey(key) {
    return 'tanghulu-web:' + String(key);
  }

  window.wx = {
    createCanvas: function () {
      if (!mainCanvasClaimed && mainCanvas) {
        mainCanvasClaimed = true;
        return mainCanvas;
      }
      return document.createElement('canvas');
    },
    getWindowInfo: function () {
      var w = stageSize.width;
      var h = stageSize.height;
      return {
        windowWidth: w,
        windowHeight: h,
        screenWidth: w,
        screenHeight: h,
        pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        statusBarHeight: 0,
        safeArea: { top: 0, left: 0, right: w, bottom: h, width: w, height: h }
      };
    },
    getSystemInfoSync: function () {
      return window.wx.getWindowInfo();
    },
    getStorageSync: function (key) {
      try {
        var raw = window.localStorage.getItem(storageKey(key));
        if (raw === null) return '';
        var parsed = JSON.parse(raw);
        return parsed && parsed.__wx ? parsed.v : '';
      } catch (e) {
        return '';
      }
    },
    setStorageSync: function (key, value) {
      try {
        window.localStorage.setItem(storageKey(key), JSON.stringify({ __wx: true, v: value }));
      } catch (e) {
        /* 存储已满或隐私模式下静默 */
      }
    },
    removeStorageSync: function (key) {
      try {
        window.localStorage.removeItem(storageKey(key));
      } catch (e) {}
    },
    clearStorageSync: function () {
      try {
        var toRemove = [];
        for (var i = 0; i < window.localStorage.length; i++) {
          var k = window.localStorage.key(i);
          if (k && k.indexOf('tanghulu-web:') === 0) toRemove.push(k);
        }
        toRemove.forEach(function (k) {
          window.localStorage.removeItem(k);
        });
      } catch (e) {}
    },
    onShow: function (cb) {
      showListeners.push(cb);
    },
    onHide: function (cb) {
      hideListeners.push(cb);
    },
    onWindowResize: function (cb) {
      resizeListeners.push(cb);
    },
    onError: function (cb) {
      errorListeners.push(cb);
    },
    setPreferredFramesPerSecond: function () {},
    vibrateShort: function () {
      if (navigator.vibrate) {
        try {
          navigator.vibrate(12);
        } catch (e) {}
      }
    }
  };

  document.addEventListener('visibilitychange', function () {
    var list = document.hidden ? hideListeners : showListeners;
    list.forEach(function (cb) {
      try {
        cb();
      } catch (e) {}
    });
  });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (applyStageSize()) {
        resizeListeners.forEach(function (cb) {
          try {
            cb({ windowWidth: stageSize.width, windowHeight: stageSize.height });
          } catch (e) {}
        });
      }
    }, 80);
  });

  window.addEventListener(
    'keydown',
    function (e) {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(e.key) !== -1) {
        e.preventDefault();
      }
    },
    true
  );

  // 统一鼠标 / 触屏为 app.js 期望的局部坐标 touch 事件；拦截原生 touch 防重复触发
  function bindPointerBridge(canvas) {
    var activePointerId = null;

    canvas.addEventListener(
      'touchstart',
      function (e) {
        if (!e.__synthetic) e.stopImmediatePropagation();
      },
      { capture: true, passive: false }
    );
    canvas.addEventListener(
      'touchend',
      function (e) {
        if (!e.__synthetic) e.stopImmediatePropagation();
      },
      { capture: true, passive: false }
    );
    canvas.addEventListener(
      'touchcancel',
      function (e) {
        if (!e.__synthetic) e.stopImmediatePropagation();
      },
      { capture: true, passive: false }
    );

    function localPoint(clientX, clientY) {
      var r = canvas.getBoundingClientRect();
      return { clientX: clientX - r.left, clientY: clientY - r.top, identifier: 1 };
    }

    function dispatchTouch(type, point) {
      var ev = new Event(type, { bubbles: false, cancelable: true });
      ev.__synthetic = true;
      ev.touches = type === 'touchend' || type === 'touchcancel' ? [] : [point];
      ev.changedTouches = [point];
      canvas.dispatchEvent(ev);
    }

    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', function (e) {
      if (activePointerId !== null || e.button > 0) return;
      activePointerId = e.pointerId;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) {}
      dispatchTouch('touchstart', localPoint(e.clientX, e.clientY));
      e.preventDefault();
    });
    canvas.addEventListener('pointerup', function (e) {
      if (e.pointerId !== activePointerId) return;
      activePointerId = null;
      dispatchTouch('touchend', localPoint(e.clientX, e.clientY));
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch (err) {}
    });
    canvas.addEventListener('pointercancel', function (e) {
      if (e.pointerId !== activePointerId) return;
      activePointerId = null;
      dispatchTouch('touchcancel', localPoint(e.clientX, e.clientY));
    });
    canvas.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });
  }

  window.__bindTanghuluPointerBridge = function () {
    bindPointerBridge(mainCanvas);
  };
})();
