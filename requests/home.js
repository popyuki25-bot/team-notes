/* home.js — dashboard in two modes: areas/governorates (no names) and employees/team leaders */
(function () {
  'use strict';
  var A = window.APP;

  var ICONS = {
    req: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M10 12h5M10 16h5"/></svg>',
    store: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h16l-1 11H5z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></svg>',
    visit: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l5-6 4 3 4-5 5 4"/><path d="M3 21h18"/></svg>',
    pct: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M19 5 5 19"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>',
    sis: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17"/><path d="M7 13.5h4M7 16.5h7"/></svg>',
    emp: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/></svg>',
    day: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    area: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/></svg>',
    gov: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>',
    person: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.2"/><path d="M5.5 20c0-3.4 2.9-5.5 6.5-5.5s6.5 2.1 6.5 5.5"/></svg>',
    tl: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3"/><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5"/><path d="M16 7.5a2.6 2.6 0 0 1 0 5M18 19c0-2-.8-3.4-2-4.4"/></svg>'
  };

  function donut(pct, color) {
    var r = 8, c = 2 * Math.PI * r;
    var p = Math.max(0, Math.min(100, pct || 0));
    var off = c * (1 - p / 100);
    return '<svg class="donut" viewBox="0 0 22 22" aria-hidden="true">' +
      '<circle cx="11" cy="11" r="' + r + '" fill="none" stroke="var(--surface3)" stroke-width="3.4"/>' +
      '<circle cx="11" cy="11" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="3.4" ' +
      'stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" ' +
      'stroke-linecap="round" transform="rotate(-90 11 11)"/></svg>';
  }
  function chev() {
    return '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
  }
  function daysWithData(date) {
    var m = date.slice(0, 7), seen = {};
    A.S.rows.forEach(function (r) { if (r.d.slice(0, 7) === m && r.d <= date) seen[r.d] = 1; });
    return Object.keys(seen).length;
  }
  function spct(r) { return r.n ? Math.round((r.store / r.n) * 100) : 0; }
  function spColor(p) { return p < 45 ? 'var(--ok)' : p <= 70 ? 'var(--warn)' : 'var(--red)'; }
  function colorLegend() {
    return '<div class="clegend">' +
      '<span><i style="background:var(--ok)"></i>' + (A.S.lang === 'ar' ? 'أخضر: الأوت دور أكتر' : 'Green: outdoor leads') + '</span>' +
      '<span><i style="background:var(--warn)"></i>' + (A.S.lang === 'ar' ? 'برتقالي: متقارب' : 'Orange: close') + '</span>' +
      '<span><i style="background:var(--red)"></i>' + (A.S.lang === 'ar' ? 'أحمر: الستور أكتر' : 'Red: store leads') + '</span>' +
      '</div>';
  }
  function signed(v) { return v === 0 ? '0' : (v > 0 ? '+' : '−') + A.fmt(Math.abs(v)); }
  function dcell(v, hasPrev) {
    if (!hasPrev) return '<span style="color:var(--muted)">—</span>';
    return signed(v);
  }
  function dcolor(v) { return v > 0 ? 'var(--ok)' : v < 0 ? 'var(--red)' : 'var(--muted)'; }

  function daysCount() {
    var seen = {};
    A.S.rows.forEach(function (r) { if (r.d) seen[r.d] = 1; });
    return Object.keys(seen).length;
  }

  function whoLabel() {
    if (window.FILTERS) return window.FILTERS.who();
    return A.S.lang === 'ar' ? 'كل الأريا' : 'All areas';
  }

  function pickRow() {
    return window.FILTERS ? window.FILTERS.render() : '';
  }

  function dateRow(d) {
    var S = A.S, n = daysCount();
    var who = whoLabel();
    return '<div class="daterow">' +
      (n > 1 ? '<button data-day="-1" aria-label="prev">‹</button>' : '') +
      '<span class="dlbl">' + A.esc(A.fmtDay(S.date)) + '</span>' +
      (n > 1 ? '<button data-day="1" aria-label="next">›</button>' : '') +
      '<span class="dwho">' + A.esc(who) + '</span>' +
      '</div>' + dayToggle();
  }

  function dayToggle() {
    var S = A.S, ar = S.lang === 'ar';
    function b(k, label) {
      var on = (S.dmode || 'day') === k;
      return '<button data-dmode="' + k + '" style="flex:1;border:0;border-radius:9px;padding:7px 10px;' +
        'font-size:12px;font-weight:800;' + (on ? 'background:var(--navybar);color:#fff' : 'background:transparent;color:var(--muted)') +
        '">' + A.esc(label) + '</button>';
    }
    return '<div style="display:flex;gap:4px;background:var(--surface3);border-radius:11px;padding:3px;margin:0 0 10px">' +
      b('day', ar ? 'يوم واحد' : 'One day') + b('range', ar ? 'من — إلى' : 'From — to') + '</div>';
  }

  function titleBar() {
    var t = A.S.lang === 'ar' ? 'تحليل الطلبات' : 'Requests analysis';
    return '<div class="rtitle"><i class="ln l"></i><h1>' + A.esc(t) + '</h1><i class="ln r"></i></div>';
  }

  function cards(d) {
    var overall = d.prevTot ? Math.round((d.dTot / d.prevTot) * 100) : 0;
    var arrow = !d.prevTot ? '' : overall >= 100
      ? '<i style="font-style:normal;font-size:12px;color:var(--ok)">▲</i>'
      : '<i style="font-style:normal;font-size:12px;color:var(--warn)">▼</i>';
    var items = [
      ['c-req', ICONS.req, 'REQUESTS', A.fmt(d.dTot)],
      ['c-store', ICONS.store, 'Store', A.fmt(d.store)],
      ['c-vis', ICONS.visit, 'Outdoor', A.fmt(d.visit)],
      ['c-sis', ICONS.sis, 'SIS', A.fmt(d.sis)],
      ['c-emp', ICONS.emp, 'Employees', A.fmt(d.empCount)],
      ['c-pct', ICONS.pct, 'VS YEST.', d.prevTot ? overall + '% ' + arrow : '—']
    ];
    return '<div class="cards6 n' + items.length + '">' + items.map(function (it) {
      return '<div class="card6 ' + it[0] + '"><span class="ic">' + it[1] + '</span>' +
        '<span class="tx"><span class="lbl">' + it[2] + '</span><span class="val num">' + it[3] + '</span></span></div>';
    }).join('') + '</div>';
  }

  var GRID = { name: '1.6fr', tl: '1fr', gov: '.9fr', store: '.52fr', visit: '.52fr', sis: '.38fr',
    total: '.6fr', pct: '.44fr', d: '.4fr' };
  function gstyle(cols) {
    return ' style="grid-template-columns:' + cols.map(function (c) { return GRID[c]; }).join(' ') +
      ';min-width:' + Math.max(330, cols.length * 46) + 'px"';
  }

  function typeSplit(d) {
    if (!d.dTot) return '';
    var parts = [['store', A.T('colStore'), 'var(--ok)', d.store], ['visit', A.T('colVisit'), '#2F6FED', d.visit],
      ['sis', A.T('colSis'), 'var(--red)', d.sis]];
    var bar = parts.map(function (p) {
      var w = Math.round((p[3] / d.dTot) * 100);
      return w > 0 ? '<i style="width:' + w + '%;background:' + p[2] + '"></i>' : '';
    }).join('');
    var leg = parts.map(function (p) {
      return '<span><i style="background:' + p[2] + '"></i>' + A.esc(p[1]) + ' <b class="num">' + A.fmt(p[3]) +
        '</b> <small>' + A.pct(p[3], d.dTot) + '%</small></span>';
    }).join('');
    return '<div class="card tcardbox"><div class="tsplit3">' + bar + '</div><div class="legend3">' + leg + '</div></div>';
  }

  function hourBars(d) {
    if (!d.hourN) return '';
    var max = 1, i;
    for (i = 0; i < 24; i++) if (d.hours[i] > max) max = d.hours[i];
    var bars = '';
    for (i = 0; i < 24; i++) {
      var n = d.hours[i], h = Math.round((n / max) * 100);
      bars += '<span class="hbar' + (i === d.peakHour ? ' peak' : '') + '" title="' + i + ':00 — ' + n + '">' +
        '<i style="height:' + (n ? Math.max(6, h) : 2) + '%"></i>' +
        '<b>' + (i % 3 === 0 ? i : '') + '</b></span>';
    }
    return '<div class="card tcardbox"><div class="secline">' +
      (A.S.lang === 'ar' ? 'الطلبات على مدار اليوم' : 'Requests through the day') +
      (d.peakHour >= 0 ? ' · ' + (A.S.lang === 'ar' ? 'الذروة ' : 'peak ') + d.peakHour + ':00 (' + d.peakN + ')' : '') +
      '</div><div class="hours">' + bars + '</div></div>';
  }

  function areaCards(d, all) {
    var S = A.S;
    all = all || d;
    if (!all.areas || !all.areas.length) return '';
    var items = [{ name: A.T('teamTotal'), n: all.dTot, store: all.store, visit: all.visit, sis: all.sis, delta: all.delta, prev: all.prevTot, share: 100, key: '' }]
      .concat(all.areas.map(function (x) {
        return { name: x.name, n: x.n, store: x.store, visit: x.visit, sis: x.sis, delta: x.delta, prev: x.prev, share: x.share, key: x.name };
      }));
    return '<div class="teamrow">' + items.map(function (x) {
      var on = !S.f.tl && !S.f.gov && !S.f.emp && (S.f.area || '') === x.key;
      return '<button class="tcard' + (on ? ' on' : '') + (x.key ? '' : ' all') + '" data-area="' + A.esc(x.key) + '">' +
        '<span class="tn">' + A.esc(x.name) + '</span>' +
        '<span class="tv num">' + A.fmt(x.n) + '</span>' +
        '<span class="td ' + (x.delta > 0 ? 'up' : x.delta < 0 ? 'dn' : 'fl') + '" dir="ltr">' +
        (x.prev ? (x.delta === 0 ? '0' : (x.delta > 0 ? '▲ +' : '▼ −') + A.fmt(Math.abs(x.delta))) : '—') + '</span>' +
        '<span class="tsplit"><span class="sp s" dir="ltr">' + A.T('colStore') + ' ' + A.fmt(x.store) + '</span>' +
        '<span class="sp v" dir="ltr">' + A.T('colVisit') + ' ' + A.fmt(x.visit) + '</span>' +
        (x.sis ? '<span class="sp" dir="ltr" style="color:var(--red)">SIS ' + A.fmt(x.sis) + '</span>' : '') + '</span>' +
        '<span class="tbar"><i style="width:' + Math.max(2, Math.min(100, x.share)) + '%"></i></span>' +
        '</button>';
    }).join('') + '</div>';
  }

  function govRows(d) {
    var list = d.govs.slice();
    if (A.S.f.area) list = list.filter(function (g) { return g.area === A.S.f.area; });
    return list.sort(function (a, b) { return b.n - a.n; });
  }

  function tableArea(d) {
    var rows = govRows(d);
    if (!rows.length) return '<div class="empty">' + A.T('empty') + '</div>';
    var cols = ['name', 'store', 'visit', 'sis', 'total', 'pct', 'd'], gs = gstyle(cols);
    var even = 100 / rows.length;
    var head = '<div class="rhead"' + gs + '><span>' + A.T(d.govLabel || 'gov') + '</span><span>' + A.T('colStore') + '</span>' +
      '<span>' + A.T('colVisit') + '</span><span>' + A.T('colSis') + '</span><span>' + A.T('colTotal') + '</span><span>' + A.T('colPctDay') + '</span><span>Δ</span></div>';
    var body = rows.map(function (r) {
      var col = 'var(--muted)';
      return '<div class="rrow"' + gs + '><span class="nmc"><span class="av">' + ICONS.gov + '</span>' +
        '<span class="nm">' + A.esc(r.name) + (A.S.f.area ? '' : ' <span class="badge">' + A.esc(r.area) + '</span>') + '</span></span>' +
        '<span class="numb num">' + A.fmt(r.store) + '</span>' +
        '<span class="numb num">' + A.fmt(r.visit) + '</span>' +
        '<span class="numb num" style="color:var(--red)">' + (r.sis ? A.fmt(r.sis) : '—') + '</span>' +
        '<span><span class="numb ok num">' + A.fmt(r.n) + '</span>' +
        '<span class="barline"><i style="width:' + spct(r) + '%;background:' + spColor(spct(r)) + '"></i></span></span>' +
        '<span class="pcell">' + donut(r.share, col) + '<b>' + r.share + '%</b></span>' +
        '<span class="numb num" dir="ltr" style="font-size:12.5px;color:' + dcolor(r.delta) + '">' + dcell(r.delta, d.prevTot > 0) + '</span>' +
        '</div>';
    }).join('');
    var tS = rows.reduce(function (a, r) { return a + r.store; }, 0);
    var tV = rows.reduce(function (a, r) { return a + r.visit; }, 0);
    var tI = rows.reduce(function (a, r) { return a + (r.sis || 0); }, 0);
    var tN = rows.reduce(function (a, r) { return a + r.n; }, 0);
    var tD = rows.reduce(function (a, r) { return a + r.delta; }, 0);
    var total = '<div class="rtotal"' + gs + '><span class="lbl">Total</span><span class="num">' + A.fmt(tS) + '</span>' +
      '<span class="num">' + A.fmt(tV) + '</span><span class="num">' + A.fmt(tI) + '</span>' +
      '<span class="num">' + A.fmt(tN) + '</span><span>100%</span>' +
      '<span class="num" dir="ltr">' + dcell(tD, d.prevTot > 0) + '</span></div>';
    return '<div class="rtable g"><div class="tblscroll">' + head + body + total + '</div></div>';
  }

  function empRows(d) {
    var g = A.groupBy(d.dRows, A.empKey).sort(function (x, y) { return y.n - x.n; });
    var prevMap = {};
    A.dayRows(d.prevDate, A.S.f).forEach(function (r) {
      var k = A.empKey(r); prevMap[k] = (prevMap[k] || 0) + A.num(r.n);
    });
    return g.map(function (e) {
      var first = e.rows[0];
      var st = 0, vi = 0, si = 0;
      e.rows.forEach(function (r) {
        var sc = A.srcOf(r);
        if (sc === 'store') st += A.num(r.n); else if (sc === 'sis') si += A.num(r.n); else if (sc === 'visit') vi += A.num(r.n);
      });
      return {
        name: first.emp, hrid: first.hrid || '', tl: A.teamOf(first), gov: first.gov || '—',
        n: e.n, store: st, visit: vi, sis: si, share: A.pct(e.n, d.dTot), delta: e.n - (prevMap[e.key] || 0)
      };
    });
  }

  function tableEmp(d) {
    var rows = empRows(d);
    if (!rows.length) return '<div class="empty">' + A.T('emptyAreas') + '</div>';
    var showTl = !!d.hasTl, showGov = !!d.hasGov;
    var cols = ['name'].concat(showTl ? ['tl'] : []).concat(showGov ? ['gov'] : [])
      .concat(['store', 'visit', 'sis', 'total', 'pct', 'd']);
    var gs = gstyle(cols);
    var even = 100 / rows.length;
    var head = '<div class="rhead"' + gs + '><span>' + A.T('employee') + '</span>' +
      (showTl ? '<span>' + A.T('tl') + '</span>' : '') +
      (showGov ? '<span>' + A.T('gov') + '</span>' : '') +
      '<span>' + A.T('colStore') + '</span><span>' + A.T('colVisit') + '</span><span>' + A.T('colSis') + '</span>' +
      '<span>' + A.T('colTotal') + '</span><span>' + A.T('colPctDay') + '</span><span>Δ</span></div>';
    var body = rows.map(function (r) {
      var col = 'var(--muted)';
      return '<div class="rrow"' + gs + '><span class="nmc"><span class="av">' + ICONS.person + '</span>' +
        '<span class="nm">' + A.esc(r.name) + (r.hrid && /pending/i.test(r.hrid) ? ' <span class="badge">' + A.esc(r.hrid) + '</span>' : '') + '</span></span>' +
        (showTl ? '<span class="sm">' + A.esc(r.tl) + '</span>' : '') +
        (showGov ? '<span class="sm">' + A.esc(r.gov) + '</span>' : '') +
        '<span class="numb num">' + A.fmt(r.store) + '</span>' +
        '<span class="numb num">' + A.fmt(r.visit) + '</span>' +
        '<span class="numb num" style="color:var(--red)">' + (r.sis ? A.fmt(r.sis) : '—') + '</span>' +
        '<span><span class="numb ok num">' + A.fmt(r.n) + '</span>' +
        '<span class="barline"><i style="width:' + spct(r) + '%;background:' + spColor(spct(r)) + '"></i></span></span>' +
        '<span class="pcell">' + donut(r.share, col) + '<b>' + r.share + '%</b></span>' +
        '<span class="numb num" dir="ltr" style="font-size:12.5px;color:' + dcolor(r.delta) + '">' + dcell(r.delta, d.prevTot > 0) + '</span>' +
        '</div>';
    }).join('');
    var tS = rows.reduce(function (a, r) { return a + r.store; }, 0);
    var tV = rows.reduce(function (a, r) { return a + r.visit; }, 0);
    var tI = rows.reduce(function (a, r) { return a + (r.sis || 0); }, 0);
    var tN = rows.reduce(function (a, r) { return a + r.n; }, 0);
    var tD = rows.reduce(function (a, r) { return a + r.delta; }, 0);
    var total = '<div class="rtotal"' + gs + '><span class="lbl">Total</span>' +
      (showTl ? '<span></span>' : '') + (showGov ? '<span></span>' : '') +
      '<span class="num">' + A.fmt(tS) + '</span><span class="num">' + A.fmt(tV) + '</span>' +
      '<span class="num">' + A.fmt(tI) + '</span>' +
      '<span class="num">' + A.fmt(tN) + '</span><span>100%</span><span class="num" dir="ltr">' + dcell(tD, d.prevTot > 0) + '</span></div>';
    return '<div class="rtable e"><div class="tblscroll">' + head + body + total + '</div></div>';
  }

  function tail(d, all) {
    var S = A.S;
    var body = '<div class="hintline">' +
      (S.lang === 'ar' ? 'اضغط على أي أريا تشوف أرقامها لوحدها' : 'Tap an area to see only its numbers') + '</div>';
    body += areaCards(d, all);
    body += '<div class="btnrow" style="margin:4px 0 8px">' +
      '<button class="btn sm primary" id="btnImg">' + (S.lang === 'ar' ? 'صورة للواتساب' : 'Image for WhatsApp') + '</button>' +
      '</div>';
    body += '<div class="legendline">' + colorLegend() + '</div>';
    var people = !!(S.f.tl || S.f.gov || S.f.emp) || (!d.hasGov && !d.hasTl);
    body += people ? tableEmp(d) : tableArea(d);
    return body;
  }

  window.TPL_BLOCKS = { titleBar: titleBar, dateRow: dateRow, pickRow: pickRow, cards: cards,
    typeSplit: typeSplit, hourBars: hourBars, areaCards: areaCards, colorLegend: colorLegend,
    tableEmp: tableEmp, tableArea: tableArea, tail: tail };

  window.renderHome = function () {
    if (A.S.sheetType && A.S.sheetType !== 'requests' && window.renderTypeDash) return window.renderTypeDash(A.S.sheetType);
    if (A.S.dmode === 'range' && window.renderRange) return window.renderRange();
    var S = A.S;
    if (!S.rows.length) {
      var ar = S.lang === 'ar';
      return '<div class="col">' + titleBar() +
        '<div class="card" style="padding:18px;text-align:center">' +
        '<div style="font-size:15px;font-weight:900;color:var(--head);margin-bottom:8px">' +
        (ar ? 'مفيش أرقام لسه' : 'No numbers yet') + '</div>' +
        '<div style="font-size:12.5px;font-weight:700;color:var(--muted);line-height:1.7">' +
        (ar ? 'اضغط الزرار ده واختار شيت الطلبات — الصفحة هتقراه وتحسب الأرقام لوحدها.'
            : 'Tap the button and pick the requests sheet — the page reads it and works out the numbers.') +
        '</div>' +
        '<div class="btnrow" style="margin-top:12px"><button class="btn primary wide" id="btnGoUp">' +
        (ar ? 'ارفع شيت الطلبات' : 'Upload the sheet') + '</button></div></div></div>';
    }
    var d = A.build(S.date, S.f);
    var all = A.build(S.date, { src: '', area: '', gov: '', tl: '', team: '' });
    S.crumb = '';
    var body = titleBar() + dateRow(d) + pickRow() + (window.TPL ? window.TPL.picker() : '');
    body += window.TPL ? window.TPL.compose(d, all) : (cards(d) + typeSplit(d) + hourBars(d) + tail(d, all));
    return '<div class="col">' + body + '</div>';
  };

  /* ---------- settings ---------- */
  window.openSettings = function () {
    var S = A.S;
    var ar = S.lang === 'ar';
    var html = '<div class="panel"><h3>' + (ar ? 'إعدادات' : 'Settings') + '</h3>' +
      '<div class="rowline"><span>' + (ar ? 'نسخة احتياطية (ملف)' : 'Backup file') + '</span>' +
      '<button class="btn sm" id="sBackup">↓</button></div>' +
      '<div class="rowline"><span>' + (ar ? 'استرجاع نسخة' : 'Restore backup') + '</span>' +
      '<label class="btn sm">↑<input type="file" id="sRestore" accept=".json" hidden></label></div>' +
      '<div class="rowline"><span>' + (ar ? 'اللغة' : 'Language') + '</span>' +
      '<button class="btn sm" id="sLang">' + (ar ? 'English' : 'عربي') + '</button></div>' +
      '<div class="rowline"><span>' + (ar ? 'الوضع الليلي' : 'Dark mode') + '</span>' +
      '<button class="btn sm" id="sTheme">' + (S.theme === 'dark' ? '☀' : '☾') + '</button></div>' +
      '<div class="rowline"><span>' + (ar ? 'مسح كل البيانات' : 'Clear all data') + '</span>' +
      '<button class="btn sm" id="sClear" style="color:#EF5D5D">✕</button></div>' +
      '<div class="btnrow"><button class="btn wide" id="sClose">' + A.T('close') + '</button></div>' +
      '</div>';
    var sheet = document.getElementById('sheet');
    sheet.innerHTML = html; sheet.hidden = false;
    function close() { sheet.hidden = true; sheet.innerHTML = ''; sheet.onclick = null; }
    sheet.onclick = function (e) { if (e.target === sheet) close(); };
    document.getElementById('sClose').onclick = close;
    document.getElementById('sLang').onclick = function () { S.lang = S.lang === 'ar' ? 'en' : 'ar'; A.save(); close(); A.render(); };
    document.getElementById('sTheme').onclick = function () { S.theme = S.theme === 'dark' ? 'light' : 'dark'; A.applyTheme(); A.save(); close(); A.render(); };
    document.getElementById('sClear').onclick = function () {
      if (!confirm(A.T('confirmClear'))) return;
      S.rows = []; S.uploads = []; S.demo = false; S.f = { src: '', area: '', gov: '', tl: '', team: '' };
      A.save(); close(); A.render();
    };
    document.getElementById('sBackup').onclick = function () {
      var blob = new Blob([JSON.stringify({ v: 3, rows: S.rows, uploads: S.uploads, mapping: S.mapping }, null, 1)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'requests-backup-' + A.todayISO() + '.json';
      a.click();
    };
    document.getElementById('sRestore').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (txt) {
        try {
          var o = JSON.parse(txt);
          if (!o || !Array.isArray(o.rows)) throw 0;
          S.rows = o.rows; S.uploads = o.uploads || []; A.save(); close(); A.render(); A.toast(A.T('savedOk'));
        } catch (err) { A.toast(A.T('badFile'), true); }
      });
    };
  };

  /* ---------- demo: 5 areas → governorates → teams → employees ---------- */
  var DEMO = [
    ['Canal', 'Ismailia', 'Ahmed Saber', ['Mohamed Sayed', 'Hassan Ali', 'Abdelrahman Maher', 'Ayman Khaled']],
    ['Canal', 'Suez', 'Walid Samir', ['Amir Gamal', 'Tamer Rashad', 'Sameh Fawzy']],
    ['Upper Egypt', 'Assiut', 'Omar Refaat', ['Ziad Mounir', 'Islam Hamdy', 'Mostafa Adham', 'Ramy Fouad']],
    ['Upper Egypt', 'Sohag', 'Hany Ezzat', ['Kareem Nabil', 'Ahmed Lotfy', 'Youssef Ashraf']],
    ['Upper Egypt', 'Minya', 'Mahmoud Fathy', ['Mahmoud Selim', 'Eslam Tarek', 'Omar Hany']],
    ['Greater Cairo', 'Cairo', 'Karim Abdallah', ['Tarek Magdy', 'Bassem Nabil', 'Fady Samir', 'Aly Hassan']],
    ['Greater Cairo', 'Qalyubia', 'Sherif Adel', ['Mohamed Fathy', 'Amr Sobhy', 'Hesham Kamal']],
    ['Giza', 'Giza', 'Mostafa Gaber', ['Ahmed Zakaria', 'Wael Gamal', 'Nader Ashraf']],
    ['Giza', '6th of October', 'Ibrahim Adel', ['Sayed Ibrahim', 'Hamza Ali']],
    ['Delta', 'Mansoura', 'Amr Elshrief', ['Ahmed Samir', 'Khaled Fathy', 'Yasser Ali']],
    ['Delta', 'Tanta', 'Tarek Selim', ['Omar Ashraf', 'Sherif Kamal', 'Mahmoud Adel']]
  ];

  window.makeDemo = function () {
    var S = A.S, seed = 11;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    var rows = [], today = A.todayISO();
    DEMO.forEach(function (tm, ti) {
      var area = tm[0], gov = tm[1], tl = tm[2], staff = tm[3];
      for (var dd = 4; dd >= 0; dd--) {
        var date = A.addDays(today, -dd);
        staff.forEach(function (emp, ei) {
          var st = Math.floor(rnd() * 6);
          var vi = Math.floor(rnd() * 5);
          var hrid = 'HR' + (1100 + ti * 10 + ei);
          if (st) rows.push({ id: 'd' + ti + ei + dd + 's', d: date, area: area, gov: '—', tl: tl, team: tl, emp: emp, hrid: hrid, n: st, src: 'Store', note: '', up: '', demo: true });
          if (vi) rows.push({ id: 'd' + ti + ei + dd + 'v', d: date, area: area, gov: '—', tl: tl, team: tl, emp: emp, hrid: hrid, n: vi, src: 'Visit', note: '', up: '', demo: true });
        });
      }
    });
    S.rows = S.rows.filter(function (r) { return !r.demo; }).concat(rows);
    S.demo = true;
    S.date = today;
    S.f = { src: '', area: '', gov: '', tl: '', team: '' };
    A.save();
    A.toast(A.T('demoOn'));
  };

  /* ---------- bindings ---------- */
  window.afterRender = function () {
    var S = A.S;
    if (window.TPL) window.TPL.applyTheme();
    if (S.view !== 'home') return;
    if (window.TPL) window.TPL.bind();
    var fd = document.getElementById('fDate');
    if (fd) fd.onchange = function () { S.date = this.value || A.todayISO(); A.save(); A.render(); };
    var ds = document.querySelectorAll('[data-day]');
    for (var i = 0; i < ds.length; i++) {
      ds[i].onclick = function () { S.date = A.addDays(S.date, +this.getAttribute('data-day')); A.save(); A.render(); };
    }
    var ars = document.querySelectorAll('[data-area]');
    for (var a = 0; a < ars.length; a++) {
      ars[a].onclick = function () {
        var v = this.getAttribute('data-area');
        S.f.area = (S.f.area === v) ? '' : v;
        A.save(); A.render();
      };
    }

    var dm = document.querySelectorAll('[data-dmode]');
    for (var q = 0; q < dm.length; q++) {
      dm[q].onclick = function () {
        var v = this.getAttribute('data-dmode');
        S.dmode = v;
        if (v === 'range' && !S.from) {
          var ds = [];
          S.rows.forEach(function (r) { if (r.d) ds.push(r.d); });
          ds.sort();
          S.to = ds.length ? ds[ds.length - 1] : S.date;
          var m0 = String(S.to).slice(0, 7), first0 = '';
          ds.forEach(function (d) { if (!first0 && d.slice(0, 7) === m0) first0 = d; });
          S.from = first0 || (m0 + '-01');
        }
        A.save(); A.render();
      };
    }
    var ff = document.getElementById('fFrom');
    if (ff) ff.onchange = function () {
      S.from = this.value || S.from;
      if (S.from > S.to) { S.to = S.from; }
      A.save(); A.render();
    };
    var ft = document.getElementById('fTo');
    if (ft) ft.onchange = function () {
      S.to = this.value || S.to;
      if (S.to < S.from) { S.from = S.to; }
      A.save(); A.render();
    };
    if (window.FILTERS) window.FILTERS.bind();
    var pk = document.getElementById('fPick');
    if (pk) pk.onchange = function () {
      var v = this.value || '', parts = v.split(':'), k = parts.shift(), val = parts.join(':');
      S.f = { src: '', area: '', gov: '', tl: '', team: '', emp: '' };
      if (k === 'area') S.f.area = val;
      else if (k === 'tl') S.f.tl = val;
      else if (k === 'gov') S.f.gov = val;
      else if (k === 'emp') S.f.emp = val;
      A.render();
    };
    var bU = document.getElementById('btnGoUp');
    if (bU) bU.onclick = function () { A.go('upload'); };
    var bI = document.getElementById('btnImg');
    if (bI) bI.onclick = function () {
      if (window.makeEmpImage) window.makeEmpImage(); else if (window.makeAreaImage) window.makeAreaImage();
    };

  };
})();
