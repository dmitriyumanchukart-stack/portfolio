/* Загрузочный экран на корневой странице, при каждой загрузке и перезагрузке сайта:
   логотип → сверху падает приставка →
   сразу печатается текст и круглая кнопка выкатывается в Visit site (сайт в это время скачивается).
   Если с 3D что-то не так (слабый телефон, ошибка, долгая загрузка, тормоза): логотип, маленький лоадер и сразу сайт.
   Проверка: ?3d=1 показать приставку всё равно, ?3d=0 пройти как слабый телефон. */
(function () {
  var V = '20270102h';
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
  // телефоны и планшеты: картинки поверхностей вдвое меньше, а когда приставка успокоилась, рисуем 30 кадров в секунду вместо всех
  var TOUCH = window.matchMedia && matchMedia('(pointer:coarse)').matches;
  var LITE = ['grain_n', 'plastic_n', 'anod_n', 'silicone_n', 'st_pop'];
  var busyUntil = Infinity;                            // пока приставка падает или нажали её кнопку, частота полная
  var NOTE = 'By clicking the button, you confirm your consent to explore my projects and get to\u00a0know me better. The Back button won\u2019t save you. ', END = 'Good luck!';
  var LABEL = 'Visit site';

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
    if (!mobile) {
      if (!bgAsked) { bgAsked = true; var im = new Image(); im.onload = im.onerror = showBg; im.src = base + 'desktop/assets/img/backgrounds/home-light.webp'; }
      return;
    }
    var phone = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600;
    window.UI_K = !phone && innerWidth >= 600 && innerHeight > innerWidth ? Math.min(innerWidth / 390, 1.5) : 1;   // как в mobile/index.html
    if (!bgAsked) { bgAsked = true; script('mobile/js/background.js?v=' + SITE_V, showBg, showBg); }   // дальше он сам перерисовывается при resize
  }

  function showBg() { requestAnimationFrame(function () { el.main.classList.add('is-bg'); }); }

  // логотип показываем, когда картинка загружена, иначе он выскочит без анимации
  function showLogo() {
    var img = document.querySelector('.intro__logo');
    var go = function () { requestAnimationFrame(function () {
      img.classList.add('is-in');
    }); };
    return (img.decode ? img.decode().catch(function () {}) : Promise.resolve()).then(go);
  }

  function layout() {
    var W = innerWidth, H = innerHeight, portrait = W <= 900 && H >= W, k, width, cx, cy, ty;
    if (portrait) {
      width = Math.min(W * 0.74, H * 0.45, 560);
      cx = W / 2; cy = H / 2 - 84 * H / 844; ty = H * 548 / 844;
    } else {
      k = Math.max(0.45, Math.min(W / 1280, H / 832, 1.6));
      width = 606 * k; cx = W / 2 - 27 * k; cy = H / 2 - 69 * k; ty = H / 2 + 166 * k;
    }
    var u = width / OBJ.w;
    var infoTop = Math.min(ty, H - el.info.offsetHeight - 12);   // на низких окнах текст не уезжает за край
    cy = Math.min(cy, infoTop - 3 * u);                          // и приставка не наезжает на него
    if (!portrait && H <= 500) {                                 // телефон боком: приставка целиком в окне, ремешок не задевает текст
      u = Math.min(u, (infoTop - 8) / 7);
      cy = infoTop - 3.6 * u;
    }
    L = { u: u, cx: cx, cy: cy, left: Math.max(0, cx - 6 * u) };
    el.stage.style.left = L.left + 'px';
    el.stage.style.width = Math.min(W, cx + 7 * u) - L.left + 'px';
    el.stage.style.height = Math.min(H, cy + 5.5 * u) + 'px';
    el.info.style.top = infoTop + 'px';
    background();
  }

  function build() {
    document.body.innerHTML =
      '<main class="intro">' +
      '<canvas class="intro__bg" id="bg-light" aria-hidden="true"></canvas><i class="intro__probe" id="bg-size"></i><i class="intro__probe intro__probe--small" id="bg-small"></i>' +
      '<img class="intro__logo" src="intro/assets/logo.svg" width="70" height="86" alt="umanchuk.design">' +
      '<div class="intro__stage"></div>' +
      '<i class="intro__spin" role="status" aria-label="Loading"></i>' +
      '<div class="intro__info">' +
      '<p class="intro__note" aria-label="' + NOTE + END + '"><span aria-hidden="true"></span><i aria-hidden="true">' + NOTE + '<br class="intro__br">' + END + '</i></p>' +
      '<button class="intro__go" type="button" disabled aria-label="' + LABEL + '"><span class="intro__mask"><span class="intro__roll"><span></span><span aria-hidden="true"></span></span></span>' +
      '<span class="intro__dot"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8M6.5 2.5L10 6 6.5 9.5"/></svg></span></button>' +
      '</div>' +
      '</main>';
    var q = function (s) { return document.querySelector(s); };
    el = { main: q('.intro'), stage: q('.intro__stage'), spin: q('.intro__spin'), info: q('.intro__info'), note: q('.intro__note span'), rest: q('.intro__note i'), go: q('.intro__go'), labels: document.querySelectorAll('.intro__roll>span'), dot: q('.intro__dot') };
    el.go.addEventListener('click', function () { leave(0); });
    el.stage.addEventListener('pointerdown', function () { if (busyUntil !== Infinity) busyUntil = Math.max(busyUntil, performance.now() + 1500); });
    layout();
    addEventListener('resize', layout);
  }

  // ровный ход по кадрам: step получает долю от 0 до 1
  function tween(ms, step) {
    if (reduced) { step(1); return Promise.resolve(); }
    return new Promise(function (done) {
      var t0 = performance.now();
      requestAnimationFrame(function next(now) {
        var t = Math.min(1, Math.max(0, (now - t0) / ms));
        step(t);
        if (t < 1 && !leaving) requestAnimationFrame(next); else done();
      });
    });
  }

  // текст под приставкой: ещё не напечатанное стоит на месте невидимым, строки не прыгают
  function typeNote() {
    var all = NOTE + END;
    el.info.classList.add('is-in');
    return tween(2200, function (t) {
      var n = Math.round(all.length * t);
      el.note.innerHTML = n > NOTE.length ? NOTE + '<br class="intro__br">' + all.slice(NOTE.length, n) : all.slice(0, n);
      el.rest.innerHTML = n < NOTE.length ? NOTE.slice(n) + '<br class="intro__br">' + END : (n === NOTE.length ? '<br class="intro__br">' : '') + all.slice(n);
    });
  }

  // кнопка: кружок со стрелкой → резко катится вперёд, растягиваясь, и по пути печатается надпись
  function rollButton() {
    el.go.disabled = false;
    el.go.classList.add('is-in');
    return wait(reduced ? 0 : 180).then(function () {
      var from = el.go.offsetWidth;
      el.go.classList.add('is-open');
      var to = el.go.offsetWidth;                 // итоговая ширина задана в стилях
      return tween(560, function (t) {
        var k = t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;   // медленный старт, резкий бросок, мягкий упор
        el.go.style.width = t < 1 ? from + (to - from) * k + 'px' : '';
        el.dot.style.transform = t < 1 ? 'rotate(' + 720 * k + 'deg)' : '';
        var text = LABEL.slice(0, Math.round(LABEL.length * k));
        el.labels[0].textContent = el.labels[1].textContent = text;
      });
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
          lite: TOUCH ? LITE : null,
          rest: TOUCH ? function () { return performance.now() > busyUntil; } : null,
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
    busyUntil = performance.now() + 4500;              // падение и покачивание длятся 4 секунды
  }

  // пока виден экран, заранее скачиваем страницу сайта, её стили, скрипты и картинки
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

  // всё растворяется в фон, и сайт так же плавно проявляется из него
  function leave(delay) {
    if (leaving) return;
    leaving = true;
    try { sessionStorage.setItem('introEnter', '1'); } catch (e) {}
    el.go.disabled = true;
    setTimeout(function () { el.main.classList.add('is-leaving'); }, delay);
    setTimeout(function () { if (loader) { loader.dispose(); loader = null; } enter(); }, delay + 460);
  }

  function show3d() {
    layout();                       // шрифт уже загружен: высота текста точная
    el.spin.classList.remove('is-on');
    drop();
    return wait(reduced ? 0 : 560).then(function () {
      if (leaving) return;
      // ход загрузки сайта виден на экране самой приставки
      var shown = function (p) { if (loader) loader.setProgress(p); };
      Promise.race([preload(shown), wait(9000)]).then(function () { shown(1); });
      typeNote();
      return rollButton();
    });
  }

  // без приставки: логотип и лоадер посередине, пока скачивается сайт (не меньше секунды)
  function plain() {
    el.spin.classList.add('is-on');
    return Promise.all([wait(1000), Promise.race([preload(function () {}), wait(2500)])]).then(function () { leave(0); });
  }

  // пока вкладка не на экране, не начинаем: иначе приставку «не дождутся», хотя её никто не видел
  function visible() {
    if (!document.hidden) return Promise.resolve();
    return new Promise(function (done) {
      document.addEventListener('visibilitychange', function on() {
        if (!document.hidden) { document.removeEventListener('visibilitychange', on); done(); }
      });
    });
  }

  function run() {
    build();
    visible().then(function () {
      var logo = Promise.race([showLogo(), wait(1200)]).then(function () { return wait(reduced ? 0 : 1100); });
      var font = document.fonts ? document.fonts.load('16px "JetBrains Mono"').catch(function () {}) : Promise.resolve();
      var ready = Promise.race([load3d(), wait(9000).then(function () { return false; })]);
      var waiting = setTimeout(function () { el.spin.classList.add('is-on'); }, 400);   // 3D грузится: показываем лоадер
      // логотип успевает показаться до падения приставки
      return Promise.all([ready, logo, Promise.race([font, wait(1200)])]).then(function (r) {
        clearTimeout(waiting);
        if (leaving) return;
        return r[0] ? show3d() : plain();
      });
    }).catch(function () { leave(0); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });    // вернулись кнопкой «Назад»
})();
