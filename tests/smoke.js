// Прогон обеих страниц в Chromium (Playwright). Падает с кодом 1, если что-то не так.
// Запуск из корня репозитория: node tests/smoke.js
// Проверяет index.html (ученическая): ошибки консоли, статусы на 30.11, 02.12, 13.01 (подмена даты через #t...),
// фильтр городов (Интернет-олимпиада только Тюмень, БИБН только Екатеринбург), блок «Ближайшие площадки»,
// работу без localStorage, отсутствие горизонтального скролла на 390 px.
// Проверяет full.html (полная): ошибки консоли, фильтры города и уровня, коллизия финалов 28.02,
// исключённые профили, повестка, ширина на телефоне.
const path = require('path');
const { chromium } = require('playwright');
const O = require('../src/core');
const data = require('../data/calendar-data.json');

const root = path.resolve(__dirname, '..');
const url = (f, hash) => 'file://' + path.join(root, f) + (hash ? '#' + hash : '');
const fails = [];
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };

async function open(b, file, hash, opts = {}) {
  const ctx = await b.newContext({ viewport: opts.viewport || { width: 1100, height: 900 }, timezoneId: 'Asia/Yekaterinburg' });
  if (opts.noStorage) {
    await ctx.addInitScript(() => {
      const boom = () => { throw new Error('localStorage отключён'); };
      Object.defineProperty(window, 'localStorage', { get: boom });
    });
  }
  const p = await ctx.newPage();
  if (opts.clock) await p.clock.install({ time: opts.clock });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET|net::/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); // шрифты не нужны для проверки
  await p.goto(url(file, hash));
  await p.waitForTimeout(500);
  return { ctx, p, errs };
}

(async () => {
  const b = await chromium.launch();

  // Время открытия по Уралу и окончание очного события.
  {
    const day = '2027-02-01';
    const action = { key: 'test-final-reg', mode: 'finalReg', openFrom: day, openTime: '12:00', due: '2027-03-12' };
    const o = { actions: [action], events: [] };
    const before = { day, time: '11:59' };
    const at = { day, time: '12:00' };
    check(O.groups([{ o }], before).opening.length === 1 && O.groups([{ o }], at).now.length === 1,
      'запись на финал открывается в назначенное время');
    check(O.clockStatusKey([o], before) !== O.clockStatusKey([o], at), 'наступление времени открытия обновляет статус');
    const final = { kind: 'final', s: day, e: day, time: '12:00' };
    check(!O.eventExpired(final, at) && O.eventExpired({ ...final, endTime: '15:00' }, { day, time: '15:00' }),
      'начало очного финала без известной длительности не скрывает его с графика');
    check(O.eventTimeText({ ...final, e: '2027-03-12', endTime: '12:00' }) === 'начало в 12:00, окончание в 12:00',
      'время начала и окончания видно при одинаковых часах в разные дни');
  }

  // Преподавательская страница обновляет список в минуту закрытия без перезагрузки.
  {
    const o = data.olympiads.find(o => o.actions.some(a => a.key === 'engineer'));
    const a = o.actions.find(a => a.key === 'engineer');
    const deadline = Date.parse(a.due + 'T' + a.time + ':00+05:00');
    const { ctx, p } = await open(b, 'full.html', '', { clock: new Date(deadline - 60000) });
    const row = p.locator('#now-list .ar').filter({ hasText: a.title });
    check(await row.count() === 1, 'преподавательская страница показывает срок до его окончания');
    await p.clock.runFor(62000);
    check(await row.count() === 0 && (await p.locator('#gone').innerText()).includes(o.short),
      'статус на преподавательской странице меняется в минуту окончания');
    await ctx.close();
  }

  // Статусы на трёх датах
  for (const [label, tok] of [['30.11', 't20261130'], ['02.12', 't20261202'], ['13.01', 't20270113']]) {
    const { ctx, p, errs } = await open(b, 'index.html', tok);
    const info = await p.evaluate(() => ({
      flag: !!document.querySelector('.test-flag'),
      hot: [...document.querySelectorAll('#hot-body .card')].map(x => x.querySelector('.olymp').textContent + ': ' + x.querySelector('.verb').textContent),
      week: document.querySelectorAll('#week-body .card').length,
      later: document.querySelectorAll('#later-body .card').length,
      finals: document.querySelectorAll('#final-list .fl').length,
    }));
    console.log('--- ' + label, JSON.stringify(info));
    check(info.flag, label + ': тестовая дата применилась');
    check(info.finals > 0, label + ': есть финалы');
    check(errs.length === 0, label + ': нет ошибок ' + errs.join('; '));
    await ctx.close();
  }

  // «Можно пропустить»: СПбГУ внизу серым и не в красном счётчике, ОРМО среди обычных
  {
    const { ctx, p, errs } = await open(b, 'index.html', 't20261130');
    const r = await p.evaluate(() => ({
      skip: [...document.querySelectorAll('#hot-body .card.skip .olymp')].map(x => x.textContent),
      main: [...document.querySelectorAll('#hot-body .card:not(.skip) .olymp')].map(x => x.textContent),
      badge: document.querySelector('#b-hot').textContent,
      laterMain: [...document.querySelectorAll('#later-body .card:not(.skip) .olymp')].map(x => x.textContent),
      laterSkip: [...document.querySelectorAll('#later-body .card.skip .olymp')].map(x => x.textContent),
    }));
    console.log('--- skip', JSON.stringify(r));
    check(r.skip.includes('СПбГУ') && !r.main.includes('СПбГУ'), 'СПбГУ в сером блоке «Можно пропустить»');
    check(r.badge === String(r.main.length), 'красный счётчик без серых (' + r.badge + ')');
    check(r.laterMain.includes('ОРМО') && !r.laterSkip.includes('ОРМО'), 'ОРМО среди обычных карточек');
    check(errs.length === 0, 'skip: нет ошибок');
    await ctx.close();
  }

  // Карточки: факты об отборе видны сразу, подробности раскрываются кнопкой, галочки «Готово» нет
  {
    const { ctx, p, errs } = await open(b, 'index.html', 'later-t20261130');
    const before = await p.evaluate(() => {
      const c = [...document.querySelectorAll('#later-body .card')].find(x => x.querySelector('.olymp').textContent === 'Бельчонок');
      return { facts: [...c.querySelectorAll('.fact')].map(f => f.textContent), hidden: c.querySelector('.details').hidden, done: document.querySelectorAll('.done-btn, [data-done]').length };
    });
    check(before.facts.includes('150 мин') && before.facts.some(t => t.startsWith('1 попытка')), 'карточка Бельчонка: 150 мин и 1 попытка видны сразу');
    check(before.hidden, 'подробности по умолчанию свёрнуты');
    check(before.done === 0, 'галочки «Готово» нет');
    await p.evaluate(() => [...document.querySelectorAll('#later-body .card')].find(x => x.querySelector('.olymp').textContent === 'Бельчонок').querySelector('.more').click());
    const after = await p.evaluate(() => { const c = [...document.querySelectorAll('#later-body .card')].find(x => x.querySelector('.olymp').textContent === 'Бельчонок'); return { hidden: c.querySelector('.details').hidden, text: c.querySelector('.details').textContent }; });
    check(!after.hidden && after.text.includes('12:30'), '«Подробнее» раскрывает советы и финал');
    check(errs.length === 0, 'карточки: нет ошибок');
    await ctx.close();
  }

  // Фильтр городов
  for (const [city, has, hasNot] of [['ekb', 'БИБН', 'Интернет-олимпиада'], ['tmn', 'Интернет-олимпиада', 'БИБН']]) {
    const { ctx, p } = await open(b, 'index.html', city + '-finals-t20261130');
    const names = await p.evaluate(() => [...document.querySelectorAll('#final-list .nm')].map(x => x.firstChild.textContent));
    check(names.includes(has), city + ': в финалах есть ' + has);
    check(!names.includes(hasNot), city + ': в финалах нет ' + hasNot);
    await ctx.close();
  }

  // Ближайшие площадки: свёрнуты, ПВГ только там, ссылка #near открывает блок
  {
    const { ctx, p, errs } = await open(b, 'index.html', 'finals-t20261130');
    const r = await p.evaluate(() => ({
      open: document.querySelector('#near').open,
      pvgNear: document.querySelector('#near-body').textContent.includes('Покори Воробьёвы горы!'),
      pvgLists: ['#hot-body', '#week-body', '#later-body', '#final-list'].some(s => document.querySelector(s).textContent.includes('Покори')),
      rows: document.querySelectorAll('#near-body .flist .fl').length,
    }));
    check(!r.open, 'ближайшие: свёрнуты по умолчанию');
    check(r.pvgNear, 'ближайшие: ПВГ в блоке');
    check(!r.pvgLists, 'ближайшие: ПВГ нет в общих списках');
    check(r.rows > 0, 'ближайшие: есть олимпиады с площадками рядом (' + r.rows + ')');
    check(errs.length === 0, 'ближайшие: нет ошибок');
    await ctx.close();
    const n = await open(b, 'index.html', 'near-t20261130');
    check(await n.p.evaluate(() => document.querySelector('#near').open && !document.querySelector('#p-finals').hidden), '#near открывает блок на вкладке «Финалы»');
    await n.ctx.close();
  }

  // Без localStorage
  {
    const { ctx, p, errs } = await open(b, 'index.html', 't20261130', { noStorage: true });
    const n = await p.evaluate(() => document.querySelectorAll('#hot-body .card, #hot-body .empty').length);
    check(n > 0 && errs.length === 0, 'без localStorage страница работает ' + errs.join('; '));
    await ctx.close();
  }

  // Телефон: нет горизонтального скролла, кнопки не меньше 44 px
  for (const tab of ['hot', 'finals', 'cal']) {
    const { ctx, p } = await open(b, 'index.html', tab + '-t20261130', { viewport: { width: 390, height: 844 } });
    if (tab === 'finals') await p.evaluate(() => { document.querySelector('#near').open = true; });
    const [sw, w] = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    check(sw <= w, 'телефон, вкладка ' + tab + ': ширина ' + sw + ' <= ' + w);
    if (tab === 'hot') {
      const small = await p.evaluate(() => [...document.querySelectorAll('.btn, .more')].filter(x => { const h = x.getBoundingClientRect().height; return h > 0 && h < 44; }).length);
      check(small === 0, 'телефон: кнопки не ниже 44 px');
    }
    await ctx.close();
  }

  // Полная версия
  {
    const { ctx, p, errs } = await open(b, 'full.html', 't20261130');
    const r = await p.evaluate(() => ({
      flag: !!document.querySelector('.test-flag'),
      now: document.querySelectorAll('#now-list .ar').length,
      cards: document.querySelectorAll('#cards .oc').length,
      excluded: document.querySelectorAll('#excluded .xl').length,
      clash: [...document.querySelectorAll('#final-list .fl.clash')].map(x => x.querySelector('.nm b').textContent),
      gantt: document.querySelectorAll('#gt .gr').length,
    }));
    console.log('--- full.html', JSON.stringify(r));
    check(r.flag && errs.length === 0, 'full.html открывается без ошибок ' + errs.join('; '));
    check(r.cards === 20, 'full.html: карточек олимпиад 20 (' + r.cards + ')');
    check(r.excluded === 3, 'full.html: исключённых 3 (' + r.excluded + ')');
    check(['МОШ', 'БИБН', 'Будущее Сибири'].every(n => r.clash.includes(n)), 'full.html: коллизия 28.02 подсвечена');
    check(r.now > 0 && r.gantt > 1, 'full.html: есть сроки и шкала');
    for (const [city, has, hasNot] of [['ekb', 'БИБН', 'Интернет-олимпиада'], ['tmn', 'Интернет-олимпиада', 'БИБН']]) {
      await p.click('[data-city="' + city + '"]'); await p.waitForTimeout(150);
      const names = await p.evaluate(() => [...document.querySelectorAll('#cards .oc .sn b')].map(x => x.textContent));
      check(names.includes(has) && !names.includes(hasNot), 'full.html, ' + city + ': есть ' + has + ', нет ' + hasNot);
    }
    await p.click('[data-city="both"]');
    await p.click('[data-level="1"]'); await p.waitForTimeout(150);
    const lv = await p.evaluate(() => [...document.querySelectorAll('#cards .oc .lvl')].map(x => x.textContent));
    check(lv.length > 0 && !lv.some(t => t.startsWith('I уровень')), 'full.html: фильтр уровня убирает I уровень');
    await p.click('#reset');
    await p.click('[data-view="agenda"]'); await p.waitForTimeout(150);
    check(await p.evaluate(() => !document.querySelector('#v-agenda').hidden && document.querySelectorAll('#v-agenda .ag li').length > 0), 'full.html: повестка по неделям');
    await ctx.close();
    const m = await open(b, 'full.html', 't20261130', { viewport: { width: 390, height: 844 } });
    await m.p.evaluate(() => document.querySelectorAll('.oc').forEach(d => d.open = true));
    const [sw, w] = await m.p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    check(sw <= w, 'full.html, телефон: ширина ' + sw + ' <= ' + w);
    await m.ctx.close();
    const ns = await open(b, 'full.html', 't20261130', { noStorage: true });
    check(await ns.p.evaluate(() => document.querySelectorAll('#cards .oc').length) === 20 && ns.errs.length === 0, 'full.html без localStorage работает');
    await ns.ctx.close();
  }

  await b.close();
  console.log(fails.length ? '\nПровалено: ' + fails.length : '\nВсё в порядке');
  process.exit(fails.length ? 1 : 0);
})();
