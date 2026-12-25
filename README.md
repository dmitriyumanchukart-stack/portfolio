# Dmitriy Umanchuk — Portfolio

Статический сайт (HTML/CSS/JS), сборка не нужна.

## Структура
```
index.html, route.js   — невидимый переключатель версий по ширине окна
desktop/               — десктоп (от 901px)
mobile/                — мобильная версия (показывается и на планшетах, до 900px)
shared/                — общее для обеих версий: fonts/, audio/
  desktop|mobile/
    index.html
    css/style.css
    js/main.js
    components/        — cases-carousel.html (карусель кейсов, только desktop), room-3d.html (3D-комната на About)
    assets/img/        — about/ (фото), cases/<кейс>/ (обложка и экраны), backgrounds/ (градиенты)
    assets/video/      — <кейс>/video-N.mp4|webm + постер
```
Рабочие папки `_archive/` и `_sources/` и файл `ЖУРНАЛ.md` остаются только локально (в `.gitignore`).

## Проверка версий в браузере
`.../index.html?site=mobile` (или `desktop`) принудительно выбирает версию; `?site=auto` возвращает автоматический выбор.
Ссылка `.../#about` открывает страницу About.

## Планшет
Пока отдельной версии нет: до 900px показывается mobile (растягивается по ширине).
Когда появится папка `tablet/` — в `route.js` поставить `HAS_TABLET = true`.

## Публикация на GitHub Pages
Settings → Pages → Source: Deploy from a branch → `main` / `(root)`.
Сайт: `https://<логин>.github.io/<репозиторий>/`. Пути относительные, имена файлов латиницей без пробелов; `.nojekyll` отключает Jekyll.
Сторонняя зависимость: three.js (cdnjs) для 3D-комнаты на About.
