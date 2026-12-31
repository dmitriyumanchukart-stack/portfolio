/* Единый переключатель версий. Подключается в desktop/index.html, mobile/index.html и (через intro.js) в корневых страницах.
   Телефон (в любой ориентации) и планшет вертикально — mobile; планшет горизонтально и компьютер — desktop от 901px.
   На вертикальном планшете мобильная версия растягивается в 1.5 раза (см. mobile/index.html). */
(function () {
  var DESKTOP_MIN = 901;      // desktop: ширина окна >= 901px
  var cs = document.currentScript, base = cs ? cs.src.replace(/shared\/js\/route\.js(\?.*)?$/, '') : './';
  var here = document.documentElement.getAttribute('data-site') || '';

  function pick() {
    var w = window.innerWidth || document.documentElement.clientWidth;
    var h = window.innerHeight || document.documentElement.clientHeight;
    var touch = window.matchMedia && matchMedia('(pointer:coarse)').matches;
    var phone = touch && Math.min(screen.width || w, screen.height || w) < 600;  // телефон в ландшафте остаётся mobile
    if (phone || (touch && h > w)) return 'mobile';
    return w >= DESKTOP_MIN ? 'desktop' : 'mobile';
  }
  /* Видимые адреса: /, /about, /fastforest, /polygate, /norven (в корне лежат одноимённые .html).
     Внутри сайта страница передаётся как #about и т.п. — это window.SITE_HASH. */
  var ROUTES = ['about', 'fastforest', 'polygate', 'norven'];
  var last = location.pathname.split('/').pop().replace(/\.html$/, '');
  var asked = [location.hash.slice(1), last].filter(function (r) { return ROUTES.indexOf(r) >= 0; })[0];
  var route = asked ? '#' + asked : '';
  function go(side) { location.replace(base + side + '/' + (location.protocol === 'file:' ? 'index.html' : '') + route); }
  /* в адресной строке остаётся чистый адрес; <base> сохраняет относительные пути файлов страницы */
  function tidy() {
    window.SITE_HASH = route; window.SITE_ROOT = base;
    if (!here || location.protocol === 'file:') return;
    /* основной адрес для поисковиков: чистый, без desktop/ и mobile/ */
    var c = document.createElement('link'); c.rel = 'canonical'; c.href = 'https://dimamadeit.com/' + route.slice(1); document.head.appendChild(c);
    var b = document.createElement('base'); b.href = location.href.split(/[?#]/)[0]; document.head.appendChild(b);
    try { history.replaceState(null, '', base + route.slice(1) + location.search); } catch (e) {}
  }

  /* Двойной клик по файлу (file://): страницы desktop/ и mobile/ открываются как есть, без переключения.
     Переключение работает с корня проекта (index.html) и на хостинге (https). */
  if (location.protocol === 'file:' && here) { tidy(); return; }

  /* Ручной выбор версии для проверки в браузере: открыть ...?site=mobile (или desktop).
     Запоминается на вкладку; ?site=auto возвращает автоматический выбор по ширине. */
  var q = (location.search.match(/[?&]site=(mobile|desktop|auto)/) || [])[1], forced = '';
  try {
    if (q) { if (q === 'auto') sessionStorage.removeItem('site'); else sessionStorage.setItem('site', q); }
    forced = sessionStorage.getItem('site') || '';
  } catch (e) { forced = q && q !== 'auto' ? q : ''; }
  if (forced) { if (forced !== here) go(forced); else tidy(); return; }

  var side = pick();
  if (side !== here) { go(side); return; }
  tidy();

  var t;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () { var s = pick(); if (s !== here) go(s); }, 300);
  });
})();
