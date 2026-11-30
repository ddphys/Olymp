/* Общие куски разметки для полной версии и печатного листа. Зависит от OLY (core.js). */
(function (root) {
  'use strict';
  var O = root.OLY || (typeof require !== 'undefined' ? require('./core.js') : null);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function safeUrl(u) { return /^https:\/\//i.test(u || '') ? esc(u) : '#'; }

  var ICON = {
    out: '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3h8v8M13 3L3.5 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    dash: '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2.4 2"/></svg>',
    pinBadge: '<svg width="16" height="20" viewBox="0 0 16 20" aria-hidden="true"><path d="M8 1.2C4.6 1.2 1.9 3.9 1.9 7.2c0 4.4 6.1 11.4 6.1 11.4s6.1-7 6.1-11.4c0-3.3-2.7-6-6.1-6z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="8" cy="7.2" r="2.2" fill="currentColor"/></svg>'
  };

  function extLink(url, text, cls) {
    return '<a' + (cls ? ' class="' + cls + '"' : '') + ' href="' + safeUrl(url) + '" target="_blank" rel="noopener noreferrer">' + esc(text) + ICON.out + '</a>';
  }
  function lvl(o) {
    var n = 4 - o.level, p = '';
    for (var i = 1; i <= 3; i++) p += '<i' + (i <= n ? ' class="on"' : '') + '></i>';
    return '<span class="lvl" title="' + O.ROM[o.level] + ' уровень РСОШ"><span class="pips" aria-hidden="true">' + p + '</span>' + O.ROM[o.level] + ' уровень</span>';
  }
  /* Метка площадки: форма показывает надёжность (заливка, контур, точки, штрих). */
  function pin(state) {
    return '<svg class="pin pin-' + esc(state) + '" width="16" height="20" viewBox="0 0 16 20" aria-hidden="true"><path class="pin-body" d="M8 1.2C4.6 1.2 1.9 3.9 1.9 7.2c0 4.4 6.1 11.4 6.1 11.4s6.1-7 6.1-11.4c0-3.3-2.7-6-6.1-6z"/><circle class="pin-dot" cx="8" cy="7.2" r="2.3"/></svg>';
  }
  /* Мини-карта: Екатеринбург на западе, Тюмень на востоке; город финала подсвечен.
     Если выбран один город (only = 'ekb' | 'tmn'), второй город и дорожка не рисуются. */
  function miniMap(vs, only) {
    var st = {};
    vs.forEach(function (x) { st[x[0]] = x[1].state; });
    var show = { ekb: only !== 'tmn', tmn: only !== 'ekb' };
    function dot(cx, s) {
      if (!s) return '<circle class="mm-off" cx="' + cx + '" cy="14" r="3.5"/>';
      return (s === 'current' ? '<circle class="mm-halo" cx="' + cx + '" cy="14" r="11"/>' : '') + '<circle class="mm-' + s + '" cx="' + cx + '" cy="14" r="6"/>';
    }
    return '<svg class="minimap" viewBox="0 0 124 40" aria-hidden="true">' + (show.ekb && show.tmn ? '<path class="mm-road" d="M20 14 Q62 2 104 14"/>' : '') +
      (show.ekb ? dot(20, st.ekb) : '') + (show.tmn ? dot(104, st.tmn) : '') +
      (show.ekb ? '<text x="20" y="36" text-anchor="middle"' + (st.ekb ? '' : ' class="off"') + '>Екб</text>' : '') +
      (show.tmn ? '<text x="104" y="36" text-anchor="middle"' + (st.tmn ? '' : ' class="off"') + '>Тюмень</text>' : '') + '</svg>';
  }
  function venueHtml(cv, withDetail) {
    var c = cv[0], v = cv[1];
    var place = v.state !== 'reserve' && v.name && v.name !== O.CITY[c] ? v.name : '';
    return '<div class="vrow">' + pin(v.state) + '<div><div class="vline"><span class="vcity">' + esc(O.CITY[c]) + '</span><span class="v ' + esc(v.state) + '">' + esc(O.VLABEL[v.state] || v.state) + '</span></div>' +
      (place ? '<div class="vplace">' + esc(place) + '</div>' : '') +
      (withDetail ? (v.detail ? '<div class="vdetail">' + esc(v.detail) + '</div>' : '') : (O.venueWhy(v) ? '<div class="vdetail more-only">' + esc(O.venueWhy(v)) + '</div>' : '')) + '</div></div>';
  }
  /* Плашка «Заключительный этап»: когда, в каком городе, насколько это надёжно. */
  function finBlock(ctx, opts) {
    opts = opts || {};
    var f = O.finalOf(ctx.o);
    var when = f.date ? O.fmtDay(f.date) + (f.time ? ', ' + f.time : '') : 'дата не объявлена';
    var sub = f.date && f.tentative ? 'дата предварительная' : '';
    /* Подробности про проведение финала (поле about у события final) видны, когда карточка раскрыта. */
    var about = f.about ? '<p class="fin-about more-only">' + esc(f.about) + '</p>' : '';
    return '<div class="fin' + (ctx.tag ? ' weak' : '') + '" role="group" aria-label="Заключительный этап">' +
      '<div class="fin-top"><div class="fin-title"><span class="fin-badge">' + ICON.pinBadge + '</span><div><div class="fin-label">Заключительный этап</div>' +
      '<div class="fin-date">' + esc(when) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div></div></div>' + (opts.noMap ? '' : miniMap(ctx.vs, ctx.city)) + '</div>' + about +
      '<div class="vrows">' + ctx.vs.map(function (cv) { return venueHtml(cv, opts.detail); }).join('') + '</div>' +
      (ctx.tag ? '<p class="tag-note">' + ICON.dash + '<span>' + esc(O.tagNote(ctx)) + '</span></p>' : '') + '</div>';
  }

  var api = { esc: esc, safeUrl: safeUrl, ICON: ICON, extLink: extLink, lvl: lvl, pin: pin, miniMap: miniMap, venueHtml: venueHtml, finBlock: finBlock };
  root.UI = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
