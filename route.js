/* Единый переключатель версий. Подключается в root/index.html, desktop/index.html и mobile/index.html.
   Порог: десктоп от 901px; уже — планшет (пока не готов → показываем mobile). */
(function () {
  var DESKTOP_MIN = 901;      // desktop: ширина окна >= 901px
  var HAS_TABLET = false;     // поставить true, когда появится папка tablet/
  var cs = document.currentScript, base = cs ? cs.src.replace(/route\.js(\?.*)?$/, '') : './';
  var here = document.documentElement.getAttribute('data-site') || '';

  function pick() {
    var w = window.innerWidth || document.documentElement.clientWidth;
    var small = Math.min(screen.width || w, screen.height || w) < 600;
    var phone = window.matchMedia && matchMedia('(pointer:coarse)').matches && small;  // телефон в ландшафте остаётся mobile
    if (phone) return 'mobile';
    if (w >= DESKTOP_MIN) return 'desktop';
    return HAS_TABLET ? 'tablet' : 'mobile';
  }
  function go(side) { location.replace(base + side + '/' + location.hash); }

  /* Двойной клик по файлу (file://): страницы desktop/ и mobile/ открываются как есть, без переключения.
     Переключение работает с корня проекта (index.html) и на хостинге (https). */
  if (location.protocol === 'file:' && here) return;

  /* Ручной выбор версии для проверки в браузере: открыть ...?site=mobile (или desktop / tablet).
     Запоминается на вкладку; ?site=auto возвращает автоматический выбор по ширине. */
  var q = (location.search.match(/[?&]site=(mobile|desktop|tablet|auto)/) || [])[1], forced = '';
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
