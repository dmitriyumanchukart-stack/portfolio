/* Загрузочный экран на корневой странице, при каждой загрузке и перезагрузке сайта:
   имя печатается → сверху падает приставка, имя уходит вниз → Loading... (скачивается сайт) → кнопка Visit site.
   Если с 3D что-то не так (слабый телефон, ошибка, долгая загрузка, тормоза): только имя и сразу сайт.
   Проверка: ?3d=1 показать приставку всё равно, ?3d=0 пройти как слабый телефон. */
(function () {
  var V = '20261231c';
  var SITE_V = '20261229i';
  var base = document.currentScript.src.replace(/intro\/intro\.js(\?.*)?$/, '');

  function script(path, ok, fail) {
    var s = document.createElement('script');
    s.src = base + path; s.onload = ok || null; s.onerror = fail || null;
    document.head.appendChild(s);
  }
  function enter() { script('shared/js/route.js?v=20261231g'); }
  if (location.protocol === 'file:' || /[?&]site=/.test(location.search)) { enter(); return; }
  // поисковые роботы не нажимают «Visit site»: им сразу тот же сайт, без загрузочного экрана
  if (/Googlebot|Google-InspectionTool|GoogleOther|bingbot|DuckDuckBot|Applebot/i.test(navigator.userAgent)) { enter(); return; }

  var OBJ = { w: 8.57, center: [-0.73, -0.75] };     // ширина и центр приставки в координатах 3D-сцены
  var want3d = (location.search.match(/[?&]3d=([01])/) || [])[1];
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var L = {}, el = {}, loader = null, leaving = false, bgAsked = false;

  // та же развилка, что в shared/js/route.js: какая версия сайта откроется
  function side() {
    var touch = matchMedia('(pointer:coarse)').matches;
    var phone = touch && Math.min(screen.width, screen.height) < 600;
    return phone || (touch && innerHeight > innerWidth) || innerWidth < 901 ? 'mobile' : 'desktop';
  }

  // фон в точности как в светлой теме той версии сайта, которая откроется
  function background() {
    var mobile = side() === 'mobile';
    el.main.classList.toggle('intro--mobile', mobile);
    if (!mobile) return;
    var phone = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600;
    window.UI_K = !phone && innerWidth >= 600 && innerHeight > innerWidth ? Math.min(innerWidth / 390, 1.5) : 1;   // как в mobile/index.html
    if (!bgAsked) { bgAsked = true; script('mobile/js/background.js?v=' + SITE_V); }   // дальше он сам перерисовывается при resize
  }

  function layout() {
    var W = innerWidth, H = innerHeight, portrait = W <= 900 && H >= W, k, width, cx, cy, ty;
    if (portrait) {
      width = Math.min(W * 0.74, H * 0.45, 560);
      cx = W / 2; cy = H / 2 - 84 * H / 844; ty = Math.min(H * 760 / 844, H - 48);
    } else {
      k = Math.max(0.45, Math.min(W / 1280, H / 832, 1.6));
      width = 606 * k; cx = W / 2 - 27 * k; cy = H / 2 - 69 * k; ty = H / 2 + 200 * k;
    }
    var u = width / OBJ.w;
    L = { u: u, cx: cx, cy: cy, left: Math.max(0, cx - 6 * u) };
    el.stage.style.left = L.left + 'px';
    el.stage.style.width = Math.min(W, cx + 7 * u) - L.left + 'px';
    el.stage.style.height = Math.min(H, cy + 5.5 * u) + 'px';
    el.status.style.top = el.go.style.top = ty + 'px';
    background();
  }

  function build() {
    document.body.innerHTML =
      '<main class="intro">' +
      '<canvas class="intro__bg" id="bg-light" aria-hidden="true"></canvas><i class="intro__probe" id="bg-size"></i><i class="intro__probe intro__probe--small" id="bg-small"></i>' +
      '<div class="intro__stage"></div>' +
      '<p class="intro__name" aria-label="Dmitry Umanchuk"><span></span></p>' +
      '<p class="intro__status" role="status">Loading<i>.</i><i>.</i><i>.</i></p>' +
      '<button class="intro__go" type="button" disabled aria-label="Visit site"><span class="intro__mask"><span class="intro__roll"><span>Visit site</span><span aria-hidden="true">Visit site</span></span></span>' +
      '<span class="intro__dot"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8M6.5 2.5L10 6 6.5 9.5"/></svg></span></button>' +
      '</main>';
    var q = function (s) { return document.querySelector(s); };
    el = { main: q('.intro'), stage: q('.intro__stage'), name: q('.intro__name'), text: q('.intro__name span'), status: q('.intro__status'), go: q('.intro__go') };
    el.go.addEventListener('click', function () { leave(180); });
    // «резинка» при нажатии (на телефоне :active без этого не срабатывает)
    el.go.addEventListener('pointerdown', function () { el.go.classList.add('is-press'); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { el.go.addEventListener(n, function () { el.go.classList.remove('is-press'); }); });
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

  // признаки, по которым 3D даже не скачиваем
  function weak() {
    var c = navigator.connection;
    if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return true;       // экономия трафика, медленная сеть
    if (navigator.deviceMemory && navigator.deviceMemory <= 2) return true;       // 2 ГБ памяти и меньше (не все браузеры сообщают)
    var gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;                                                         // старый телефон или браузер
    var d = gl.getExtension('WEBGL_debug_renderer_info');
    var gpu = String(d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    var bad = gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096 || /swiftshader|llvmpipe|software/i.test(gpu);   // нет видеоускорения
    var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
    return bad;
  }

  // обещание: true, если приставка готова
  function load3d() {
    if (want3d === '0' || (want3d !== '1' && weak())) return Promise.resolve(false);
    return new Promise(function (ok, fail) { script('intro/console.js?v=' + V, ok, fail); })
      .then(function () {
        if (leaving) return null;
        return window.UmanchukLoader.create(el.stage, {
          assets: base + 'intro/assets/', demoProgress: false, manual: true, center: OBJ.center,
          frame: function () { return { unit: L.u, cx: L.cx - L.left, cy: L.cy }; },
          onSlow: want3d === '1' ? null : function () { leave(0); }     // тормозит даже в низком разрешении
        });
      })
      .then(function (api) {
        if (!api) return false;
        // ждали слишком долго или пробные кадры тяжёлые
        if (leaving || (want3d !== '1' && api.benchmark && api.benchmark() > 45)) { api.dispose(); return false; }
        loader = api;
        el.stage.querySelector('canvas').addEventListener('webglcontextlost', function () { leave(0); });
        return true;
      })
      .catch(function () { return false; });
  }

  function drop() {
    // если приставка в начале полёта ещё видна у верхнего края, доводим её из-за экрана
    var peek = Math.max(0, L.cy - 6.6 * L.u);
    if (peek) { el.stage.style.transform = 'translateY(' + -(peek + 20) + 'px)'; el.stage.offsetWidth; el.stage.classList.add('is-moving'); }
    el.stage.classList.add('is-in'); el.stage.style.transform = '';
    loader.start();
    el.name.classList.add('is-out');
  }

  // пока крутится Loading, заранее скачиваем страницу сайта, её стили, скрипты и картинки
  function preload(report) {
    var page = base + side() + '/';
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
    }).catch(function () {});
  }

  // всё растворяется в фон, и сайт так же плавно проявляется из него; delay даёт кнопке отпружинить
  function leave(delay) {
    if (leaving) return;
    leaving = true;
    try { sessionStorage.setItem('introEnter', '1'); } catch (e) {}
    el.go.disabled = true;
    setTimeout(function () { el.main.classList.add('is-leaving'); }, delay);
    setTimeout(function () { if (loader) { loader.dispose(); loader = null; } enter(); }, delay + 460);
  }

  function show3d() {
    drop();
    return wait(reduced ? 200 : 900)
      .then(function () {
        if (leaving) return;
        el.status.classList.add('is-in');
        var site = preload(function (p) { if (loader) loader.setProgress(p); });
        return Promise.all([Promise.race([site, wait(9000)]), wait(2600)])
          .then(function () {
            if (leaving) return;
            loader.setProgress(1);
            el.status.classList.remove('is-in');
            return wait(250).then(function () { if (!leaving) { el.go.disabled = false; el.go.classList.add('is-in'); } });
          });
      });
  }

  function run() {
    build();
    var font = document.fonts ? document.fonts.load('16px "JetBrains Mono"').catch(function () {}) : Promise.resolve();
    var ready = load3d();
    Promise.race([font, wait(1200)])
      .then(function () { return type('Dmitry Umanchuk'); })
      .then(function () { return wait(450); })
      .then(function () { return Promise.race([ready, wait(8000).then(function () { return false; })]); })
      .then(function (ok) { return ok && !leaving ? show3d() : leave(0); })
      .catch(function () { leave(0); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });    // вернулись кнопкой «Назад»
})();
