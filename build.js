// Embed src/ and data/calendar-data.json in two standalone pages.
//   src/page.html      -> index.html (student)
//   src/full-page.html -> full.html  (teacher)
// Run node build.js with Node.js 16+ and no extra packages.
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const read = (f) => fs.readFileSync(path.join(dir, 'src', f), 'utf8');

// Use data/calendar-data.json as the source of truth.
// Report invalid JSON before building either page.
const dataText = fs.readFileSync(path.join(dir, 'data', 'calendar-data.json'), 'utf8').trim();
try { JSON.parse(dataText); } catch (e) {
  console.error('Invalid data/calendar-data.json: ' + e.message);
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

  // Put the title, metadata, fonts and styles before <main> in <head>, the rest in <body>.
  const cut = page.indexOf('<main');
  const headPart = page.slice(0, cut).trim();
  const body = page.slice(cut);

  // Use the template title and description for link previews in messaging apps.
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
  console.log('Built: ' + out + ' (' + Math.round(html.length / 1024) + ' KB)');
}

build('page.html', 'index.html');
build('full-page.html', 'full.html');
