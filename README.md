# Dmitriy Umanchuk - Portfolio

Статический сайт (HTML/CSS/JS). Сборка и зависимости не нужны.

## Структура
```
index.html               вход: выбирает версию по устройству и ширине окна
desktop/                 версия для компьютера и планшета горизонтально (от 901px)
  index.html             страницы Work, About и окно кейса
  css/style.css
  js/main.js             логика страницы
  js/background-dark.js  фон тёмной темы
  components/            work-cards.html, about-cards.html (WebGL-карточки), work-cards-images.js
  assets/img/            about/, backgrounds/, cases/<кейс>/NN.webp
  assets/video/<кейс>/   NN-video.mp4 и заставка
mobile/                  версия для телефонов, планшета вертикально и узких окон
  index.html, css/style.css
  js/main.js, js/background.js
  assets/                img/about, img/cases/<кейс> (cover + NN), video/<кейс>
shared/                  общее: js/route.js, fonts/, audio/, img/ (meta/ - значок и превью ссылки), video/
```
NN в именах файлов кейса - место картинки или видео в галерее.

## Размеры
- Desktop растягивается пропорционально макету 1280×832, включая окно кейса.
- Mobile сделан по макету 390. На вертикальном планшете (от 600px) всё увеличено в 1.5 раза: размеры в `mobile/css/style.css` заданы в rem (16px = 1rem), множитель ставит скрипт в `mobile/index.html`.

## Адреса
`#about`, `#fastforest`, `#polygate`, `#norven`. Версию можно выбрать вручную: `?site=desktop`, `?site=mobile`, `?site=auto`.

## Публикация на GitHub Pages
Залить содержимое этой папки в репозиторий, затем Settings → Pages → Deploy from a branch → `main` / `(root)`.
`.nojekyll` отключает обработку Jekyll.
Превью ссылки указано полным адресом `dmitriyumanchukart-stack.github.io/portfolio` (в трёх `index.html`); при смене адреса заменить.

## После правок
Увеличить номер `?v=` в ссылках на изменённые файлы, чтобы браузер не взял старую копию.
