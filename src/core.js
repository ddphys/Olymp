/* Общая логика календаря олимпиад: даты, статусы, группировка, календарные записи.
   Работает и в браузере (window.OLY), и в node (сборка .ics, тесты). */
(function (root) {
  'use strict';

  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  var ROM = ['', 'I', 'II', 'III'];
  var CITY = { ekb: 'Екатеринбург', tmn: 'Тюмень' };
  var CITY_IN = { ekb: 'Екатеринбурге', tmn: 'Тюмени' };
  var VLABEL = { current: '26/27', previous: 'было в 25/26', general: 'город в общем списке', reserve: 'не подтверждено' };
  /* Пояснение ученику под городом: почему такая метка. Своё (поле why у площадки) или общее по метке. */
  var VWHY = {
    previous: 'Финал по физике был здесь в 2025/26. Список площадок 2026/27 ещё не вышел.',
    general: 'Город есть в общем списке финалов, отдельной площадки по физике пока не названо.',
    reserve: 'Финал по физике здесь пока не подтверждён.'
  };
  function venueWhy(v) { return v.why || VWHY[v.state] || ''; }
  var ACTIVE = ['urgent', 'open', 'check'];
  var DAY = 86400000;

  /* Слова для ученика. Факты здесь не появляются: всё взято из текста JSON.
     verb: действие одним глаголом; line: одна строка «важно».
     calStart: начало события в календаре; calFromEvent: в календарь ставится сам тур. */
  var COPY = {
    'sibir': { verb: 'Зарегистрироваться', line: 'По физике нужно записаться до начала тура 6 декабря. Общая регистрация до 12 декабря включает другие предметы.' },
    'spbu': { verb: 'Написать отбор' },
    'lomonosov': { verb: 'Написать отбор', line: 'Заявку и работу принимают до 4 декабря, 14:00. Для полной 24-часовой попытки начни не позже 3 декабря, 14:00.' },
    'pvg': { verb: 'Создать учётную запись и пройти отбор', line: 'Отбор с 15 декабря, 14:00, до 15 января, 14:00. Одна попытка, до 72 часов без паузы.' },
    'step': { verb: 'Выбрать II волну', line: 'Выбери II волну в ЛК заранее. Загрузи скан или фото каждого решения до конца 235 минут, иначе ответ за эту задачу аннулируют.' },
    'bibn': { verb: 'Зарегистрироваться на отбор', line: 'Форма на olymp.usp.ru до 20:00, потом скан подписанного согласия на почту УрФУ до 21:00.', contact: 'fizteh.olymp@urfu.ru' },
    'rosatom': { verb: 'Написать дистанционный отбор', line: 'В ЛК МИФИ с 10 декабря до 26 декабря, 01:59 по Уралу. На тур 3 часа, одна попытка.' },
    'ormo': { verb: 'Написать отбор', line: 'На отборе 120 минут. Если связь прервётся, можно вернуться, но таймер продолжит идти.' },
    'bel': { verb: 'Написать отбор', line: 'Список площадок утвердят до 24 января. При записи на финал проверь физику на площадке ТюмГУ.', calStart: '12:30' },
    'gaz': { verb: 'Написать отбор', line: 'Выбери физику, 9 класс. На онлайн-тест одна попытка. Перед стартом проверь лимит времени в ЛК.' },
    'engineer': { verb: 'Написать дистанционный отбор', line: 'В ЛК МИФИ с 10 декабря до 26 декабря, 01:59 по Уралу. Из нескольких отборочных туров засчитают лучший.' },
    'internet-first': { verb: 'Посмотреть итоги I тура', line: 'Окончательные результаты 9 класса опубликованы 2 декабря.' },
    'internet-second': { verb: 'Написать II тур', line: 'Новым участникам можно зарегистрироваться заранее. Если писал I тур, используй тот же логин, чтобы баллы сложились.' },
    'kfu-final': { verb: 'Записаться на финал', line: 'Запишись с компьютера и выбери Тюмень. Площадка может заполниться до дедлайна. Финал 21 января в 16:00 в ФМШ, ул. 30 лет Победы, 102.' },
    'spbu-final': { verb: 'Записаться на финал', line: 'Запись с 30 декабря и не позднее чем за 5 рабочих дней до финала. В расписании для 9 класса пока указан Санкт-Петербург.' },
    'vs-final': { verb: 'Записаться на финал' },
    'mosh-final': { verb: 'Проверить допуск', line: 'Для 9 класса проходной балл — 16. Проверь статус «Приглашён на очный этап» в ЛК.' },
    'fiztech-final': { verb: 'Записаться на финал', line: 'Выбери площадку в ЛК. Загрузи школьную справку с печатью от 1 октября 2026 или позже и анкету участника по физике.' },
    'kurchatov': { verb: 'Пройти онлайн-отбор', line: 'Регистрация уже открыта. Задания доступны 9–16 января, на работу 4 часа с момента старта.' },
    'omo': { verb: 'Ждём расписание' },
    'ehope-alt': { verb: 'Проверить дополнительные отборы' }
  };
  var VERB_BY_MODE = { register: 'Зарегистрироваться', check: 'Проверить', round: 'Написать тур', finalReg: 'Записаться на финал', watch: 'Ждём расписание', qualified: 'Проверить допуск' };

  function copyFor(a) {
    var c = COPY[a.key] || {};
    return {
      verb: c.verb || VERB_BY_MODE[a.mode] || a.title,
      line: c.line || a.text || '',
      contact: c.contact || null,
      calStart: c.calStart || null,
      calFromEvent: !!c.calFromEvent
    };
  }

  /* ---------- даты ---------- */
  function stamp(s) { return Date.parse(s + 'T00:00:00Z'); }
  function distance(a, b) { return Math.round((stamp(a) - stamp(b)) / DAY); }
  function addDays(s, n) { return new Date(stamp(s) + n * DAY).toISOString().slice(0, 10); }
  function fmtDay(s) { var d = new Date(stamp(s)); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; }
  function dayNum(s) { return new Date(stamp(s)).getUTCDate(); }
  function monthName(s) { return MONTHS[new Date(stamp(s)).getUTCMonth()]; }
  function weekday(s) { return WEEKDAYS[new Date(stamp(s)).getUTCDay()]; }
  function fmtRange(s, e) {
    if (!s) return 'дата не объявлена';
    if (!e || s === e) return fmtDay(s);
    var a = new Date(stamp(s)), b = new Date(stamp(e));
    if (a.getUTCMonth() === b.getUTCMonth()) return a.getUTCDate() + '–' + b.getUTCDate() + ' ' + MONTHS[b.getUTCMonth()];
    return 'с ' + fmtDay(s) + ' по ' + fmtDay(e);
  }
  function eventTimeText(e) {
    if (e.time && e.endTime && (e.s !== e.e || e.time !== e.endTime)) {
      return 'начало в ' + e.time + ', окончание в ' + e.endTime;
    }
    if (e.endTime) return 'до ' + e.endTime;
    return e.time || '';
  }
  function openingText(a) {
    if (!a.openTime) {
      return a.due ? fmtRange(a.openFrom, a.due) + (a.time ? ', до ' + a.time : '') : 'с ' + fmtDay(a.openFrom);
    }
    return 'с ' + fmtDay(a.openFrom) + ', ' + a.openTime +
      (a.due ? ' до ' + fmtDay(a.due) + (a.time ? ', ' + a.time : '') : '');
  }
  function plural(n, one, few, many) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
    return many;
  }
  function minutes(t) { return Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)); }
  function hhmm(m) { var h = Math.floor(m / 60), mm = m % 60; return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm; }

  function clockAt(date, tz) {
    var p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(date).forEach(function (x) { p[x.type] = x.value; });
    return { day: p.year + '-' + p.month + '-' + p.day, time: p.hour + ':' + p.minute };
  }

  /* ---------- статусы: как функция status в v2 ---------- */
  function expired(end, time, clock) {
    return !!end && (end < clock.day || (end === clock.day && !!time && clock.time >= time));
  }
  function eventExpired(e, clock) {
    return expired(e.e, e.endTime || (e.kind === 'reg' ? e.time : null), clock);
  }
  function opensLater(a, clock) {
    return !!a.openFrom && (a.openFrom > clock.day ||
      (a.openFrom === clock.day && !!a.openTime && a.openTime > clock.time));
  }
  function status(a, clock) {
    if (a.mode === 'watch' || a.mode === 'qualified') return 'later';
    if (expired(a.due, a.time, clock)) return 'expired';
    if (opensLater(a, clock)) return 'later';
    if (a.uncertain || a.mode === 'check') return 'check';
    if (a.due && distance(a.due, clock.day) <= 2) return 'urgent';
    return 'open';
  }
  /* Красный: до срока не больше 2 дней, независимо от «проверить». */
  function isHot(a, st, clock) {
    return ACTIVE.indexOf(st) >= 0 && !!a.due && distance(a.due, clock.day) <= 2;
  }
  function clockStatusKey(olympiads, clock) {
    var day = clock.day, parts = [day];
    olympiads.forEach(function (o) {
      o.actions.forEach(function (a) {
        var dueToday = a.due === day && a.time;
        if (!dueToday && !(a.openFrom === day && a.openTime)) return;
        var st = status(a, clock);
        parts.push(dueToday && ACTIVE.indexOf(st) >= 0 ? clock.time : st);
      });
      o.events.forEach(function (e) {
        if (e.e === day) parts.push(eventExpired(e, clock));
      });
    });
    return parts.join('|');
  }
  function leftText(a, clock) {
    if (!a.due) return '';
    var d = distance(a.due, clock.day);
    if (d === 0) {
      if (a.time) {
        var m = minutes(a.time) - minutes(clock.time);
        var h = Math.floor(m / 60), mm = m % 60;
        return 'осталось ' + (h ? h + ' ч ' : '') + mm + ' мин';
      }
      return 'сегодня последний день';
    }
    if (d === 1) return 'завтра последний день';
    return 'осталось ' + d + ' ' + plural(d, 'день', 'дня', 'дней');
  }

  /* ---------- выборка по городу ---------- */
  function context(o, city, opts) {
    if (o.track === 'done' && !(opts && opts.includeDone)) return null;
    var vs = Object.keys(o.venues || {}).filter(function (c) { return city === 'both' || city === c; })
      .map(function (c) { return [c, o.venues[c]]; });
    if (!vs.length) return null;
    var confirmed = vs.some(function (x) { return x[1].state === 'current'; });
    var reserveCity = !vs.some(function (x) { return x[1].state !== 'reserve'; });
    var tag = o.track === 'watch' ? 'watch' : (o.track === 'reserve' || reserveCity) ? 'reserve' : null;
    return { o: o, vs: vs, tag: confirmed ? null : tag, city: city };
  }
  function rows(data, city, opts) {
    return data.olympiads.map(function (o) { return context(o, city, opts); }).filter(Boolean);
  }
  function placesIn(ctx) {
    return ctx.vs.map(function (x) { return CITY_IN[x[0]]; }).join(' и ');
  }
  function tagNote(ctx) {
    if (ctx.tag === 'watch') return 'В ' + placesIn(ctx) + ' финала в последние годы не было';
    if (ctx.tag === 'reserve') return 'Финал в ' + placesIn(ctx) + ' пока не подтверждён';
    return '';
  }
  function tagRank(ctx) { return ctx.tag === 'watch' ? 2 : ctx.tag === 'reserve' ? 1 : 0; }

  function items(list, clock) {
    var out = [];
    list.forEach(function (ctx) {
      ctx.o.actions.forEach(function (a) {
        if (a.cities && !ctx.vs.some(function (x) { return a.cities.indexOf(x[0]) >= 0; })) return;
        var st = status(a, clock);
        out.push({ ctx: ctx, o: ctx.o, a: a, st: st, hot: isHot(a, st, clock), c: copyFor(a) });
      });
    });
    return out;
  }
  function dueKey(it) { return (it.a.due || '9999-12-31') + ' ' + (it.a.time || '23:59'); }
  function openingKey(it) { return it.a.openFrom + ' ' + (it.a.openTime || '00:00'); }

  function groups(list, clock) {
    var all = items(list, clock);
    var active = function (it) { return ACTIVE.indexOf(it.st) >= 0; };
    var now = all.filter(function (it) { return active(it) && it.a.due; }).sort(function (x, y) {
      return dueKey(x).localeCompare(dueKey(y)) || tagRank(x.ctx) - tagRank(y.ctx) || x.a.rank - y.a.rank || x.o.level - y.o.level;
    });
    var expiredToday = all.filter(function (it) { return it.st === 'expired' && it.a.due === clock.day; });
    var opening = all.filter(function (it) { return it.st === 'later' && opensLater(it.a, clock); })
      .sort(function (x, y) { return openingKey(x).localeCompare(openingKey(y)) || x.o.level - y.o.level; });
    var ifPassed = all.filter(function (it) {
      return !it.a.due && ((it.st === 'later' && it.a.mode === 'qualified') || (active(it) && it.a.mode === 'finalReg'));
    }).sort(function (x, y) { return x.o.level - y.o.level; });
    var waiting = all.filter(function (it) {
      return !it.a.due && ((it.st === 'later' && it.a.mode === 'watch') || (active(it) && it.a.mode !== 'finalReg'));
    }).sort(function (x, y) { return tagRank(x.ctx) - tagRank(y.ctx) || x.o.level - y.o.level; });
    return { now: now, expiredToday: expiredToday, opening: opening, ifPassed: ifPassed, waiting: waiting };
  }

  /* Отбор ещё можно пройти: есть будущий или неназначенный тур либо незакрытое действие отбора. */
  function selectionOpen(o, clock) {
    var ev = o.events.some(function (e) { return e.kind === 'qual' && !eventExpired(e, clock); });
    var act = o.actions.some(function (a) { return ['register', 'round', 'check'].indexOf(a.mode) >= 0 && status(a, clock) !== 'expired'; });
    return ev || act;
  }

  /* Заключительный этап одной олимпиады: дата и её надёжность. */
  function finalOf(o) {
    if (!o.finalDate) return { date: null, tentative: true };
    var fe = o.events.filter(function (e) { return e.kind === 'final' && e.s === o.finalDate; })[0];
    return { date: o.finalDate, time: fe && fe.time || null, about: fe && fe.about || null, tentative: !!(fe && fe.uncertain) || /предв/i.test(o.finalQuality || '') };
  }

  function finals(list, clock) {
    var dated = list.filter(function (ctx) { return ctx.o.finalDate && ctx.o.finalDate >= clock.day; }).map(function (ctx) {
      var fe = ctx.o.events.filter(function (e) { return e.kind === 'final' && e.s === ctx.o.finalDate; })[0];
      return {
        ctx: ctx, date: ctx.o.finalDate, time: fe && fe.time || null,
        tentative: !!(fe && fe.uncertain) || /предв/i.test(ctx.o.finalQuality || ''),
        open: selectionOpen(ctx.o, clock)
      };
    }).sort(function (a, b) { return a.date.localeCompare(b.date) || tagRank(a.ctx) - tagRank(b.ctx) || a.ctx.o.level - b.ctx.o.level; });
    var byDate = {};
    dated.forEach(function (f) { (byDate[f.date] = byDate[f.date] || []).push(f); });
    dated.forEach(function (f) { f.same = byDate[f.date].filter(function (g) { return g !== f; }); });
    var undated = list.filter(function (ctx) { return !ctx.o.finalDate; });
    return { dated: dated, undated: undated };
  }

  /* Несколько коротких отборов в одни дни: подсказать разложить по дням. */
  function clusters(list, clock) {
    var evs = [];
    list.forEach(function (ctx) {
      ctx.o.events.forEach(function (e) {
        if (e.kind !== 'qual' || !e.s || !e.e) return;
        if (eventExpired(e, clock)) return;
        if (distance(e.e, e.s) > 6 || distance(e.s, clock.day) > 21) return;
        evs.push({ ctx: ctx, e: e });
      });
    });
    evs.sort(function (x, y) { return x.e.s.localeCompare(y.e.s); });
    var out = [], cur = null;
    evs.forEach(function (x) {
      if (cur && x.e.s <= cur.end) { cur.items.push(x); if (x.e.e > cur.end) cur.end = x.e.e; }
      else { cur = { start: x.e.s, end: x.e.e, items: [x] }; out.push(cur); }
    });
    return out.filter(function (g) {
      var ids = {}; g.items.forEach(function (x) { ids[x.ctx.o.id] = 1; });
      return Object.keys(ids).length >= 2;
    });
  }

  /* Ближайшие короткие туры (до 7 дней) в пределах трёх недель. */
  function upcomingRounds(list, clock) {
    var out = [];
    list.forEach(function (ctx) {
      ctx.o.events.forEach(function (e) {
        if (e.kind !== 'qual' || !e.s || !e.e) return;
        if (eventExpired(e, clock)) return;
        if (distance(e.e, e.s) > 6 || distance(e.s, clock.day) > 21) return;
        if (ctx.o.actions.some(function (a) { return a.openFrom === e.s; })) return;
        out.push({ ctx: ctx, o: ctx.o, e: e });
      });
    });
    return out.sort(function (x, y) { return x.e.s.localeCompare(y.e.s) || x.e.e.localeCompare(y.e.e); });
  }

  /* Тип шага для ученика: регистрация или написание отбора. */
  var TYPE = { 'sibir': 'reg', 'step': 'reg', 'bibn': 'reg', 'spbu': 'write', 'lomonosov': 'write', 'rosatom': 'write', 'ormo': 'write', 'bel': 'write', 'gaz': 'write', 'internet-first': 'write', 'internet-second': 'write' };
  function typeOf(a) { return TYPE[a.key] || (a.mode === 'round' ? 'write' : 'reg'); }

  /* План по срочности: «сейчас» = срок или начало тура не дальше weekDays дней. */
  function plan(list, clock, weekDays) {
    var W = weekDays == null ? 7 : weekDays;
    var g = groups(list, clock);
    var out = { reg: [], write: [], regLater: [], writeLater: [], ifPassed: g.ifPassed, waiting: g.waiting, expiredToday: g.expiredToday };
    g.now.forEach(function (it) {
      var soon = distance(it.a.due, clock.day) <= W;
      var x = { kind: 'action', it: it, o: it.o, ctx: it.ctx, key: it.a.key, sort: dueKey(it), hot: it.hot };
      if (typeOf(it.a) === 'write') (soon ? out.write : out.writeLater).push(x); else (soon ? out.reg : out.regLater).push(x);
    });
    g.opening.forEach(function (it) {
      var x = { kind: 'opening', it: it, o: it.o, ctx: it.ctx, key: it.a.key, sort: openingKey(it) };
      (typeOf(it.a) === 'write' ? out.writeLater : out.regLater).push(x);
    });
    list.forEach(function (ctx) {
      ctx.o.events.forEach(function (e, i) {
        if (e.kind !== 'qual' || !e.s || !e.e) return;
        if (eventExpired(e, clock) || distance(e.e, e.s) > 6) return;
        if (ctx.o.actions.some(function (a) { return a.openFrom === e.s; })) return;
        var x = { kind: 'round', ctx: ctx, o: ctx.o, e: e, idx: i, key: 'ev-' + ctx.o.id + '-' + i, sort: e.s + ' 00:00',
          hot: distance(e.s, clock.day) <= 2 };
        (distance(e.s, clock.day) <= W ? out.write : out.writeLater).push(x);
      });
    });
    ['reg', 'write', 'regLater', 'writeLater'].forEach(function (k) {
      out[k].sort(function (a, b) { return a.sort.localeCompare(b.sort) || tagRank(a.ctx) - tagRank(b.ctx) || a.o.level - b.o.level; });
    });
    return out;
  }
  function roundLeft(e, clock) {
    var d = distance(e.s, clock.day);
    if (d > 1) return 'через ' + d + ' ' + plural(d, 'день', 'дня', 'дней');
    if (d === 1) return 'завтра';
    if (d === 0) return 'сегодня';
    return 'идёт, до ' + fmtDay(e.e);
  }

  /* ---------- календарь ---------- */
  /* Строчная первая буква, но «II волна» и аббревиатуры не трогаем. */
  function lowerFirst(s) {
    if (/^([IVX]+|[A-ZА-ЯЁ]{2,})(\s|$|-)/.test(s)) return s;
    return s.charAt(0).toLowerCase() + s.slice(1);
  }
  function firstSentence(s) { return String(s || '').split(/\.\s/)[0].replace(/\.$/, ''); }
  function firstUpcomingQual(o, clock) {
    return o.events.filter(function (e) { return e.kind === 'qual' && e.s && e.e && !eventExpired(e, clock); })[0] || null;
  }
  function entryForEvent(o, e, idx) {
    return {
      uid: 'o' + o.id + '-e' + idx,
      title: o.short + ': ' + lowerFirst(e.title) + (e.uncertain ? ' (уточнить)' : ''),
      date: e.s, end: e.e, details: firstSentence(e.note)
    };
  }
  function ifPassedNote(a) { return a.mode === 'finalReg' ? ' (если отбор пройден)' : ''; }
  function entryForDue(it) {
    var a = it.a, c = it.c;
    var en = {
      uid: a.key + '-due',
      title: it.o.short + ': ' + lowerFirst(c.verb) + (a.time ? ' до ' + a.time : ', последний день') + (a.uncertain || a.mode === 'check' ? ' (уточнить)' : '') + ifPassedNote(a),
      date: a.due, details: [c.line, a.url].filter(Boolean).join('\n')
    };
    if (a.time) { en.start = c.calStart || hhmm(Math.max(0, minutes(a.time) - 60)); en.endTime = a.time; }
    return en;
  }
  /* Запись календаря для одного действия (кнопка «В календарь» на карточке). */
  function entryFor(it, clock) {
    var a = it.a, c = it.c;
    if (c.calFromEvent) {
      var e = firstUpcomingQual(it.o, clock);
      if (e) {
        var en = entryForEvent(it.o, e, it.o.events.indexOf(e));
        en.details = [c.line, a.url].filter(Boolean).join('\n');
        return en;
      }
    }
    if (ACTIVE.indexOf(it.st) >= 0 && a.due) return entryForDue(it);
    if (it.st === 'later' && a.openFrom) {
      var details = [c.line, a.url].filter(Boolean).join('\n');
      if (a.due && distance(a.due, a.openFrom) <= 10) {
        return { uid: a.key + '-window', title: it.o.short + ': ' + lowerFirst(c.verb) + ifPassedNote(a), date: a.openFrom, end: a.due, details: details };
      }
      return { uid: a.key + '-open', title: it.o.short + ': ' + lowerFirst(c.verb) + ', открытие' + ifPassedNote(a), date: a.openFrom, details: details };
    }
    return null;
  }
  /* Все записи для одного файла .ics. */
  function calEntries(list, clock) {
    var out = [], seen = {};
    function push(en) { if (en && !seen[en.uid]) { seen[en.uid] = 1; out.push(en); } }
    items(list, clock).forEach(function (it) {
      if (it.c.calFromEvent) return; // тур попадёт из событий ниже
      push(entryFor(it, clock));
      var a = it.a;
      if (it.st === 'later' && a.openFrom && a.due && distance(a.due, a.openFrom) > 10) {
        push(entryForDue({ o: it.o, a: a, c: it.c }));
      }
    });
    list.forEach(function (ctx) {
      ctx.o.events.forEach(function (e, i) {
        if (e.kind !== 'qual' || !e.s || !e.e) return;
        if (eventExpired(e, clock) || distance(e.e, e.s) > 6) return;
        if (ctx.o.actions.some(function (a) { return a.openFrom === e.s; })) return;
        push(entryForEvent(ctx.o, e, i));
      });
    });
    return out.sort(function (x, y) { return x.date.localeCompare(y.date) || (x.start || '').localeCompare(y.start || ''); });
  }

  function gcalUrl(en, tz) {
    var d = function (s) { return s.replace(/-/g, ''); };
    var dates = en.start
      ? d(en.date) + 'T' + en.start.replace(':', '') + '00/' + d(en.date) + 'T' + en.endTime.replace(':', '') + '00'
      : d(en.date) + '/' + d(addDays(en.end || en.date, 1));
    var q = 'action=TEMPLATE&text=' + encodeURIComponent(en.title) + '&dates=' + dates +
      '&details=' + encodeURIComponent(en.details || '') + '&ctz=' + encodeURIComponent(tz);
    return 'https://calendar.google.com/calendar/render?' + q;
  }

  /* .ics: время в UTC (Урал = UTC+5 круглый год), целые дни как VALUE=DATE. */
  function icsText(entries, name, nowDate, utcOffsetHours) {
    var off = utcOffsetHours == null ? 5 : utcOffsetHours;
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var utc = function (dt) {
      return dt.getUTCFullYear() + pad(dt.getUTCMonth() + 1) + pad(dt.getUTCDate()) + 'T' + pad(dt.getUTCHours()) + pad(dt.getUTCMinutes()) + '00Z';
    };
    var local = function (day, t) {
      return utc(new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), +t.slice(0, 2) - off, +t.slice(3, 5))));
    };
    var esc = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); };
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//olymp9//calendar//RU', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'X-WR-CALNAME:' + esc(name), 'X-WR-TIMEZONE:Asia/Yekaterinburg'];
    var stampNow = utc(nowDate);
    entries.forEach(function (en) {
      L.push('BEGIN:VEVENT', 'UID:' + en.uid + '@olymp9-2026', 'DTSTAMP:' + stampNow, 'SUMMARY:' + esc(en.title));
      if (en.start) {
        L.push('DTSTART:' + local(en.date, en.start), 'DTEND:' + local(en.date, en.endTime));
      } else {
        L.push('DTSTART;VALUE=DATE:' + en.date.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + addDays(en.end || en.date, 1).replace(/-/g, ''));
      }
      if (en.details) L.push('DESCRIPTION:' + esc(en.details));
      L.push('TRANSP:TRANSPARENT');
      if (en.start) {
        L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(en.title), 'TRIGGER:-P1D', 'END:VALARM');
        L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(en.title), 'TRIGGER:-PT2H', 'END:VALARM');
      } else {
        L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(en.title), 'TRIGGER:-PT15H', 'END:VALARM');
      }
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR');
    var enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
    var bytes = function (ch) { return enc ? enc.encode(ch).length : unescape(encodeURIComponent(ch)).length; };
    var fold = function (line) {
      var out = '', cur = '', n = 0, limit = 73;
      Array.from(line).forEach(function (ch) {
        var b = bytes(ch);
        if (n + b > limit) { out += cur + '\r\n '; cur = ''; n = 1; limit = 73; }
        cur += ch; n += b;
      });
      return out + cur;
    };
    return L.map(fold).join('\r\n') + '\r\n';
  }

  var api = {
    MONTHS: MONTHS, ROM: ROM, CITY: CITY, VLABEL: VLABEL, venueWhy: venueWhy, ACTIVE: ACTIVE,
    stamp: stamp, distance: distance, addDays: addDays, fmtDay: fmtDay, fmtRange: fmtRange, dayNum: dayNum, monthName: monthName, weekday: weekday,
    plural: plural, clockAt: clockAt, expired: expired, eventExpired: eventExpired, eventTimeText: eventTimeText,
    openingText: openingText, opensLater: opensLater, status: status, isHot: isHot, leftText: leftText, clockStatusKey: clockStatusKey,
    copyFor: copyFor, context: context, rows: rows, tagNote: tagNote, items: items, groups: groups,
    selectionOpen: selectionOpen, finalOf: finalOf, finals: finals, clusters: clusters, upcomingRounds: upcomingRounds,
    entryFor: entryFor, entryForEvent: entryForEvent, calEntries: calEntries, gcalUrl: gcalUrl, icsText: icsText,
    plan: plan, typeOf: typeOf, roundLeft: roundLeft,
    lowerFirst: lowerFirst, firstSentence: firstSentence
  };
  root.OLY = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
