// Сборка сайта: склеивает src/ и data/calendar-data.json в две самодостаточные страницы:
//   src/page.html      -> index.html (ученическая)
//   src/full-page.html -> full.html  (полная, для преподавателя)
// Запуск: node build.js   (нужен Node.js 16+, больше ничего ставить не надо)
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const read = (f) => fs.readFileSync(path.join(dir, 'src', f), 'utf8');

// Данные берём из data/calendar-data.json (источник истины).
// Проверяем, что это корректный JSON, иначе падаем с понятной ошибкой.
const dataText = fs.readFileSync(path.join(dir, 'data', 'calendar-data.json'), 'utf8').trim();
try { JSON.parse(dataText); } catch (e) {
  console.error('Ошибка в data/calendar-data.json: ' + e.message);
  process.exit(1);
}

const favicon = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#2342C2"/>' +
  '<path d="M16 6c-4 0-7.2 3.2-7.2 7.1 0 5.2 7.2 12.9 7.2 12.9s7.2-7.7 7.2-12.9C23.2 9.2 20 6 16 6z" fill="none" stroke="#fff" stroke-width="2.2"/>' +
  '<circle cx="16" cy="13.2" r="2.6" fill="#fff"/></svg>');

function build(template, out) {
  const page = read(template)
    .replace('/*__UICSS__*/', () => read('ui.css'))
    .replace('/*__CORE__*/', () => read('core.js'))
    .replace('/*__UIJS__*/', () => read('ui.js'))
    .replace('__DATA__', () => dataText.replace(/</g, '\\u003c'));

  // Всё до <main> (title, meta, шрифты, стили) уходит в <head>, остальное в <body>.
  const cut = page.indexOf('<main');
  const headPart = page.slice(0, cut).trim();
  const body = page.slice(cut);

  // Заголовок страницы и описание берём из шаблона для превью ссылки в мессенджерах.
  const title = (headPart.match(/<title>([^<]*)<\/title>/) || [])[1] || 'Олимпиады по физике';
  const desc = (headPart.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';

  const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<link rel="icon" href="${favicon}">
<style>:root{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>
${headPart}
</head>
<body>
${body}
</body>
</html>
`;

  fs.writeFileSync(path.join(dir, out), html);
  console.log('Готово: ' + out + ' (' + Math.round(html.length / 1024) + ' КБ)');
}

build('page.html', 'index.html');
build('full-page.html', 'full.html');
