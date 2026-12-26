// Test both pages in Chromium with Playwright. Exit 1 on failure.
// Run node tests/smoke.js from the repository root.
// index.html (student) checks console errors, #t... status on Nov 30, Dec 2 and Jan 13,
// city filters (Internet Olympiad only in Tyumen, BIBN only in Yekaterinburg),
// nearby venues, disabled localStorage and horizontal overflow at 390 px.
// full.html (teacher) checks console errors, city and level filters, the Feb 28 finals clash,
// excluded profiles, weekly agenda and mobile width.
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
      const boom = () => { throw new Error('localStorage disabled'); };
      Object.defineProperty(window, 'localStorage', { get: boom });
    });
  }
  const p = await ctx.newPage();
  if (opts.clock) await p.clock.install({ time: opts.clock });
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET|net::/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); // Tests do not need web fonts.
  await p.goto(url(file, hash));
  await p.waitForTimeout(500);
  return { ctx, p, errs };
}

(async () => {
  const b = await chromium.launch();

  // Check opening times in Ural time and when in-person events expire.
  {
    const day = '2027-02-01';
    const action = { key: 'test-final-reg', mode: 'finalReg', openFrom: day, openTime: '12:00', due: '2027-03-12' };
    const o = { actions: [action], events: [] };
    const before = { day, time: '11:59' };
    const at = { day, time: '12:00' };
    check(O.groups([{ o }], before).opening.length === 1 && O.groups([{ o }], at).now.length === 1,
      'final registration opens on time');
    check(O.clockStatusKey([o], before) !== O.clockStatusKey([o], at), 'status updates at opening time');
    const final = { kind: 'final', s: day, e: day, time: '12:00' };
    check(!O.eventExpired(final, at) && O.eventExpired({ ...final, endTime: '15:00' }, { day, time: '15:00' }),
      'an in-person final with no known duration stays on the timeline at its start');
    check(O.eventTimeText({ ...final, e: '2027-03-12', endTime: '12:00' }) === 'начало в 12:00, окончание в 12:00',
      'show both times when an event starts and ends at the same hour on different days');
  }

  // The teacher list updates in the closing minute without a reload.
  {
    const o = data.olympiads.find(o => o.actions.some(a => a.key === 'engineer'));
    const a = o.actions.find(a => a.key === 'engineer');
    const deadline = Date.parse(a.due + 'T' + a.time + ':00+05:00');
    const { ctx, p } = await open(b, 'full.html', '', { clock: new Date(deadline - 60000) });
    const row = p.locator('#now-list .ar').filter({ hasText: a.title });
    check(await row.count() === 1, 'teacher page shows the deadline until it passes');
    await p.clock.runFor(62000);
    check(await row.count() === 0 && (await p.locator('#gone').innerText()).includes(o.short),
      'teacher page updates status in the closing minute');
    await ctx.close();
  }

  // Check status on three dates.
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
    check(info.flag, label + ': test date applied');
    check(info.finals > 0, label + ': finals listed');
    check(errs.length === 0, label + ': no errors ' + errs.join('; '));
    await ctx.close();
  }

  // SPbU appears in gray at the bottom and does not count toward the red badge. ORMO stays in the regular list.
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
    check(r.skip.includes('СПбГУ') && !r.main.includes('СПбГУ'), 'SPbU appears in the gray skippable section');
    check(r.badge === String(r.main.length), 'red badge excludes gray cards (' + r.badge + ')');
    check(r.laterMain.includes('ОРМО') && !r.laterSkip.includes('ОРМО'), 'ORMO appears among regular cards');
    check(errs.length === 0, 'skip: no errors');
    await ctx.close();
  }

  // Cards show qualifying facts immediately, hide details behind a button and omit the Done checkbox.
  {
    const { ctx, p, errs } = await open(b, 'index.html', 'later-t20261130');
    const before = await p.evaluate(() => {
      const c = [...document.querySelectorAll('#later-body .card')].find(x => x.querySelector('.olymp').textContent === 'Бельчонок');
      return { facts: [...c.querySelectorAll('.fact')].map(f => f.textContent), hidden: c.querySelector('.details').hidden, done: document.querySelectorAll('.done-btn, [data-done]').length };
    });
    check(before.facts.includes('150 мин') && before.facts.some(t => t.startsWith('1 попытка')), 'Belchonok shows 150 minutes and 1 attempt immediately');
    check(before.hidden, 'details start collapsed');
    check(before.done === 0, 'no Done checkbox');
    await p.evaluate(() => [...document.querySelectorAll('#later-body .card')].find(x => x.querySelector('.olymp').textContent === 'Бельчонок').querySelector('.more').click());
    const after = await p.evaluate(() => { const c = [...document.querySelectorAll('#later-body .card')].find(x => x.querySelector('.olymp').textContent === 'Бельчонок'); return { hidden: c.querySelector('.details').hidden, text: c.querySelector('.details').textContent }; });
    check(!after.hidden && after.text.includes('12:30'), 'the details button reveals tips and final information');
    check(errs.length === 0, 'cards: no errors');
    await ctx.close();
  }

  // Filter by city.
  for (const [city, has, hasNot] of [['ekb', 'БИБН', 'Интернет-олимпиада'], ['tmn', 'Интернет-олимпиада', 'БИБН']]) {
    const { ctx, p } = await open(b, 'index.html', city + '-finals-t20261130');
    const names = await p.evaluate(() => [...document.querySelectorAll('#final-list .nm')].map(x => x.firstChild.textContent));
    check(names.includes(has), city + ': finals include ' + has);
    check(!names.includes(hasNot), city + ': finals exclude ' + hasNot);
    await ctx.close();
  }

  // Nearby venues start collapsed, contain the only PVG entry and expand via #near.
  {
    const { ctx, p, errs } = await open(b, 'index.html', 'finals-t20261130');
    const r = await p.evaluate(() => ({
      open: document.querySelector('#near').open,
      pvgNear: document.querySelector('#near-body').textContent.includes('Покори Воробьёвы горы!'),
      pvgLists: ['#hot-body', '#week-body', '#later-body', '#final-list'].some(s => document.querySelector(s).textContent.includes('Покори')),
      rows: document.querySelectorAll('#near-body .flist .fl').length,
    }));
    check(!r.open, 'nearby venues start collapsed');
    check(r.pvgNear, 'nearby venues include PVG');
    check(!r.pvgLists, 'general lists exclude PVG');
    check(r.rows > 0, 'olympiads with nearby venues (' + r.rows + ')');
    check(errs.length === 0, 'nearby venues: no errors');
    await ctx.close();
    const n = await open(b, 'index.html', 'near-t20261130');
    check(await n.p.evaluate(() => document.querySelector('#near').open && !document.querySelector('#p-finals').hidden), '#near expands nearby venues on the finals tab');
    await n.ctx.close();
  }

  // Disable localStorage.
  {
    const { ctx, p, errs } = await open(b, 'index.html', 't20261130', { noStorage: true });
    const n = await p.evaluate(() => document.querySelectorAll('#hot-body .card, #hot-body .empty').length);
    check(n > 0 && errs.length === 0, 'page works without localStorage ' + errs.join('; '));
    await ctx.close();
  }

  // On mobile, prevent horizontal scrolling and keep buttons at least 44 px tall.
  for (const tab of ['hot', 'finals', 'cal']) {
    const { ctx, p } = await open(b, 'index.html', tab + '-t20261130', { viewport: { width: 390, height: 844 } });
    if (tab === 'finals') await p.evaluate(() => { document.querySelector('#near').open = true; });
    const [sw, w] = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    check(sw <= w, 'mobile tab ' + tab + ': width ' + sw + ' <= ' + w);
    if (tab === 'hot') {
      const small = await p.evaluate(() => [...document.querySelectorAll('.btn, .more')].filter(x => { const h = x.getBoundingClientRect().height; return h > 0 && h < 44; }).length);
      check(small === 0, 'mobile buttons are at least 44 px tall');
    }
    await ctx.close();
  }

  // Teacher page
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
    check(r.flag && errs.length === 0, 'full.html opens without errors ' + errs.join('; '));
    check(r.cards === 20, 'full.html: expect 20 olympiad cards (' + r.cards + ')');
    check(r.excluded === 3, 'full.html: expect 3 excluded profiles (' + r.excluded + ')');
    check(['МОШ', 'БИБН', 'Будущее Сибири'].every(n => r.clash.includes(n)), 'full.html highlights the Feb 28 clash');
    check(r.now > 0 && r.gantt > 1, 'full.html shows deadlines and the timeline');
    for (const [city, has, hasNot] of [['ekb', 'БИБН', 'Интернет-олимпиада'], ['tmn', 'Интернет-олимпиада', 'БИБН']]) {
      await p.click('[data-city="' + city + '"]'); await p.waitForTimeout(150);
      const names = await p.evaluate(() => [...document.querySelectorAll('#cards .oc .sn b')].map(x => x.textContent));
      check(names.includes(has) && !names.includes(hasNot), 'full.html, ' + city + ': includes ' + has + ', excludes ' + hasNot);
    }
    await p.click('[data-city="both"]');
    await p.click('[data-level="1"]'); await p.waitForTimeout(150);
    const lv = await p.evaluate(() => [...document.querySelectorAll('#cards .oc .lvl')].map(x => x.textContent));
    check(lv.length > 0 && !lv.some(t => t.startsWith('I уровень')), 'full.html: level filter removes level I');
    await p.click('#reset');
    await p.click('[data-view="agenda"]'); await p.waitForTimeout(150);
    check(await p.evaluate(() => !document.querySelector('#v-agenda').hidden && document.querySelectorAll('#v-agenda .ag li').length > 0), 'full.html: weekly agenda');
    await ctx.close();
    const m = await open(b, 'full.html', 't20261130', { viewport: { width: 390, height: 844 } });
    await m.p.evaluate(() => document.querySelectorAll('.oc').forEach(d => d.open = true));
    const [sw, w] = await m.p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    check(sw <= w, 'full.html mobile width: ' + sw + ' <= ' + w);
    await m.ctx.close();
    const ns = await open(b, 'full.html', 't20261130', { noStorage: true });
    check(await ns.p.evaluate(() => document.querySelectorAll('#cards .oc').length) === 20 && ns.errs.length === 0, 'full.html works without localStorage');
    await ns.ctx.close();
  }

  await b.close();
  console.log(fails.length ? '\nFailed: ' + fails.length : '\nAll checks passed');
  process.exit(fails.length ? 1 : 0);
})();
