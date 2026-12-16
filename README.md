# Dmitriy Umanchuk — Portfolio

Статический сайт (HTML/CSS/JS), сборка не нужна.

- `index.html` + `route.js` — невидимый переключатель версий по ширине окна
- `desktop/` — десктоп, от 901px
- `mobile/` — мобильная версия (пока же показывается и на планшетах, до 900px)
- `tablet/` — появится позже: в `route.js` поставить `HAS_TABLET = true`

## Публикация на GitHub Pages
1. Залить содержимое этой папки в корень репозитория (ветка `main`).
2. Settings → Pages → Source: Deploy from a branch → `main` / `(root)`.
3. Сайт откроется по адресу `https://<логин>.github.io/<репозиторий>/`.

Пути в проекте относительные, имена файлов без пробелов и кириллицы; `.nojekyll` отключает обработку Jekyll.
