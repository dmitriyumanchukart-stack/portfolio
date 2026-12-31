/* Загрузочный экран на корневой странице: имя печатается → сверху падает приставка, текст уходит вниз →
   Loading... (в это время реально подгружается сайт) → кнопка Visit site.
   Показывается раз за визит. Прямые ссылки (#about и т.п.) открывают сайт сразу. ?intro=1 — показать снова. */
(function () {
  var V = '20261231a';
  var base = document.currentScript.src.replace(/intro\/intro\.js(\?.*)?$/, '');

  function enter() {
    var s = document.createElement('script');
    s.src = base + 'shared/js/route.js?v=20261229i';
    document.head.appendChild(s);
  }
  var seen = false;
  try { seen = sessionStorage.getItem('intro') === '1'; } catch (e) {}
  var force = /[?&]intro=1/.test(location.search);
  if (location.protocol === 'file:' || (!force && (seen || location.hash || /[?&]site=/.test(location.search)))) { enter(); return; }

  // центр и ширина самой приставки в координатах 3D-сцены и картинки-замены
  var OBJ = { w: 8.57, center: [-0.73, -0.75] };
  var STILL = { w: 1400, h: 1200, unit: 100, cx: 600, cy: 520 };
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var L = {}, el = {}, loader = null, still = null, shownConsole = false;

  function layout() {
    var W = innerWidth, H = innerHeight, portrait = W <= 900 && H >= W, k, width, cy, ty;
    if (portrait) {
      width = Math.min(W * 0.74, H * 0.45, 560);
      cy = H / 2 - 84 * H / 844; ty = H / 2 + 250 * H / 844;
    } else {
      k = Math.max(0.45, Math.min(W / 1280, H / 832, 1.6));
      width = 606 * k; cy = H / 2 - 69 * k; ty = H / 2 + 200 * k;
    }
    var u = width / OBJ.w, cx = W / 2 - (portrait ? 0 : 27 * k);
    L = { u: u, cx: cx, cy: cy, left: Math.max(0, cx - 6 * u), right: Math.min(W, cx + 7 * u), h: Math.min(H, cy + 5.5 * u) };
    el.stage.style.cssText += ';left:' + L.left + 'px;width:' + (L.right - L.left) + 'px;height:' + L.h + 'px';
    el.status.style.top = el.go.style.top = ty + 'px';
    if (still) {
      var p = u / STILL.unit;
      still.style.width = STILL.w * p + 'px';
      still.style.left = cx - L.left - STILL.cx * p + 'px';
      still.style.top = cy - STILL.cy * p + 'px';
    }
  }

  function build() {
    document.body.innerHTML =
      '<main class="intro">' +
      '<div class="intro__stage" id="stage"></div>' +
      '<p class="intro__name" aria-label="Dmitry Umanchuk"><span></span></p>' +
      '<p class="intro__status" role="status">Loading<i>.</i><i>.</i><i>.</i></p>' +
      '<button class="intro__go" type="button" disabled>Visit site<span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9l6-6M4 3h5v5"/></svg></span></button>' +
      '</main>';
    var q = function (s) { return document.querySelector(s); };
    el = { main: q('.intro'), stage: q('#stage'), name: q('.intro__name'), text: q('.intro__name span'), status: q('.intro__status'), go: q('.intro__go') };
    el.go.addEventListener('click', leave);
    layout();
    addEventListener('resize', layout);
  }

  function type(text) {
    if (reduced) { el.text.textContent = text; return wait(500); }
    var i = 0;
    return new Promise(function (done) {
      (function next() {
        el.text.textContent = text.slice(0, ++i);
        if (i < text.length) setTimeout(next, 75); else done();
      })();
    });
  }

  // картинка вместо 3D: слабое устройство, нет WebGL, ошибка или слишком долгая загрузка
  function useStill() {
    if (still) return Promise.resolve();
    still = document.createElement('img');
    still.className = 'intro__still'; still.alt = '';
    if (loader) { loader.dispose(); loader = null; }
    el.stage.appendChild(still);
    layout();
    return new Promise(function (done) { still.onload = still.onerror = done; still.src = base + 'intro/console.webp?v=' + V; });
  }

  function load3d() {
    var c = navigator.connection;
    if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return Promise.reject();
    if (!document.createElement('canvas').getContext('webgl2')) return Promise.reject();
    return new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = base + 'intro/console.js?v=' + V; s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    }).then(function () {
      return window.UmanchukLoader.create(el.stage, {
        assets: base + 'intro/assets/', demoProgress: false, manual: true, center: OBJ.center,
        frame: function () { return { unit: L.u, cx: L.cx - L.left, cy: L.cy }; },
        onSlow: function () { useStill().then(function () { still.classList.add('is-in'); }); }
      });
    }).then(function (api) {
      if (still) { api.dispose(); return; }        // уже показали картинку
      loader = api;
      el.stage.querySelector('canvas').addEventListener('webglcontextlost', function () {
        useStill().then(function () { still.classList.add('is-in'); });
      });
    });
  }

  function drop() {
    shownConsole = true;
    if (loader) {
      // если приставка в начале полёта ещё видна у верхнего края, доводим её из-за экрана
      var peek = Math.max(0, L.cy - 6.6 * L.u);
      if (peek) { el.stage.style.transform = 'translateY(' + -(peek + 20) + 'px)'; el.stage.offsetWidth; el.stage.classList.add('is-moving'); }
      el.stage.classList.add('is-in'); el.stage.style.transform = '';
      loader.start();
    } else { el.stage.classList.add('is-in'); still.classList.add('is-in'); }
    el.name.classList.add('is-out');
  }

  // пока крутится Loading, заранее скачиваем страницу сайта, её стили, скрипты и картинки
  function preload(report) {
    var touch = matchMedia('(pointer:coarse)').matches;
    var side = (touch && (Math.min(screen.width, screen.height) < 600 || innerHeight > innerWidth)) || innerWidth < 901 ? 'mobile' : 'desktop';
    var page = base + side + '/';
    return fetch(page + 'index.html').then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html'), urls = [];
      doc.querySelectorAll('link[rel=stylesheet][href],link[rel=preload][href],script[src],img[src]').forEach(function (n) {
        var u = new URL(n.getAttribute('href') || n.getAttribute('src'), page);
        if (u.origin === location.origin && urls.indexOf(u.href) < 0) urls.push(u.href);
      });
      var done = 0;
      return Promise.all(urls.map(function (u) {
        return fetch(u).then(function (r) { return r.blob(); }).catch(function () {}).then(function () { report(++done / urls.length); });
      }));
    }).catch(function () {}).then(function () { report(1); });
  }

  function leave() {
    try { sessionStorage.setItem('intro', '1'); } catch (e) {}
    el.go.disabled = true;
    el.main.classList.add('is-leaving');
    setTimeout(function () { if (loader) loader.dispose(); enter(); }, 350);
  }

  function run() {
    build();
    var font = document.fonts ? document.fonts.load('16px "JetBrains Mono"').catch(function () {}) : Promise.resolve();
    var ready = load3d().catch(useStill);
    Promise.race([font, wait(1200)])
      .then(function () { return type('Dmitry Umanchuk'); })
      .then(function () { return wait(450); })
      .then(function () {
        return Promise.race([ready.then(function () { return true; }), wait(8000).then(function () { return false; })]);
      })
      .then(function (ok) { return ok ? null : useStill(); })
      .then(function () {
        drop();
        return wait(reduced ? 200 : 900);
      })
      .then(function () {
        el.status.classList.add('is-in');
        var site = preload(function (p) { if (loader) loader.setProgress(p * 0.999 + (p === 1 ? 0.001 : 0)); });
        return Promise.all([Promise.race([site, wait(9000)]), wait(2600)]);
      })
      .then(function () {
        if (loader) loader.setProgress(1);
        el.status.classList.remove('is-in');
        return wait(400);
      })
      .then(function () { el.go.disabled = false; el.go.classList.add('is-in'); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  addEventListener('pageshow', function (e) { if (e.persisted && shownConsole) location.reload(); });
})();
