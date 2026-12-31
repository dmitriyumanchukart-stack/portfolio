/* Единый переключатель версий. Подключается в root/index.html, desktop/index.html и mobile/index.html.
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
  function go(side) { location.replace(base + side + '/' + (location.protocol === 'file:' ? 'index.html' : '') + location.hash); }

  /* Двойной клик по файлу (file://): страницы desktop/ и mobile/ открываются как есть, без переключения.
     Переключение работает с корня проекта (index.html) и на хостинге (https). */
  if (location.protocol === 'file:' && here) return;

  /* Перезагрузка страницы сайта тоже начинается с загрузочного экрана (он на корневой странице). */
  var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (here && nav && nav.type === 'reload') { location.replace(base + location.search + location.hash); return; }

  /* Ручной выбор версии для проверки в браузере: открыть ...?site=mobile (или desktop).
     Запоминается на вкладку; ?site=auto возвращает автоматический выбор по ширине. */
  var q = (location.search.match(/[?&]site=(mobile|desktop|auto)/) || [])[1], forced = '';
  try {
    if (q) { if (q === 'auto') sessionStorage.removeItem('site'); else sessionStorage.setItem('site', q); }
    forced = sessionStorage.getItem('site') || '';
  } catch (e) { forced = q && q !== 'auto' ? q : ''; }
  if (forced) { if (forced !== here) go(forced); return; }

  var side = pick();
  if (side !== here) { go(side); return; }

  var t;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () { var s = pick(); if (s !== here) go(s); }, 300);
  });
})();
