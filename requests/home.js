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

  function titleBar() {
    var t = A.S.lang === 'ar' ? 'تحليل الطلبات' : 'Requests analysis';
    return '<div class="rtitle"><i class="ln l"></i><h1>' + A.esc(t) + '</h1><i class="ln r"></i></div>';
  }

  function modeBar() {
    var S = A.S;
    return '<div class="seg big">' +
      '<button data-mode="area" class="' + (S.mode !== 'emp' ? 'on' : '') + '">' + A.T('modeArea') + '</button>' +
      '<button data-mode="emp" class="' + (S.mode === 'emp' ? 'on' : '') + '">' + A.T('modeEmp') + '</button>' +
      '</div>';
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

  function filterBar() {
    var S = A.S, areas = {}, govs = {}, teams = {};
    S.rows.forEach(function (r) {
      if (r.area) areas[r.area] = 1;
      if (r.gov && (!S.f.area || r.area === S.f.area)) govs[r.gov] = 1;
      var tm = A.teamOf(r); if (tm) teams[tm] = 1;
    });
    function opts(obj, cur, all) {
      var out = '<option value="">' + all + '</option>';
      Object.keys(obj).sort().forEach(function (k) {
        out += '<option value="' + A.esc(k) + '"' + (k === cur ? ' selected' : '') + '>' + A.esc(k) + '</option>';
      });
      return out;
    }
    var srcOpt = '<option value="">' + A.T('filterSrc') + ': ' + A.T('all') + '</option>' +
      ['store', 'visit', 'sis'].map(function (s) {
        return '<option value="' + s + '"' + (S.f.src === s ? ' selected' : '') + '>' + A.T('filterSrc') + ': ' + A.T(s) + '</option>';
      }).join('');
    return '<div class="filters">' +
      '<div class="dateNav"><button data-day="-1" aria-label="prev">‹</button>' +
      '<input type="date" id="fDate" value="' + S.date + '">' +
      '<button data-day="1" aria-label="next">›</button></div>' +
      '<select id="fSrc">' + srcOpt + '</select>' +
      '<select id="fArea">' + opts(areas, S.f.area, A.T('filterArea') + ': ' + A.T('all')) + '</select>' +
      (Object.keys(govs).length > 1 ? '<select id="fGov">' + opts(govs, S.f.gov, A.T('filterGov') + ': ' + A.T('all')) + '</select>' : '') +
      '<select id="fTeam">' + opts(teams, S.f.team, A.T('filterTeam') + ': ' + A.T('all')) + '</select>' +
      '</div>';
  }

  var GRID = { name: '1.6fr', tl: '1fr', gov: '.9fr', store: '.52fr', visit: '.52fr', sis: '.38fr',
    total: '.6fr', pct: '.44fr', d: '.4fr' };
  function gstyle(cols) {
    return ' style="grid-template-columns:' + cols.map(function (c) { return GRID[c]; }).join(' ') +
      ';min-width:' + Math.max(350, cols.length * 52) + 'px"';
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

  function areaCards(d) {
    var S = A.S;
    if (!d.areas || !d.areas.length) return '';
    var items = [{ name: A.T('teamTotal'), n: d.dTot, store: d.store, visit: d.visit, sis: d.sis, delta: d.delta, prev: d.prevTot, share: 100, key: '' }]
      .concat(d.areas.map(function (x) {
        return { name: x.name, n: x.n, store: x.store, visit: x.visit, sis: x.sis, delta: x.delta, prev: x.prev, share: x.share, key: x.name };
      }));
    return '<div class="teamrow">' + items.map(function (x) {
      var on = (S.f.area || '') === x.key;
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
      '<span>' + A.T('colVisit') + '</span><span>' + A.T('colSis') + '</span><span>' + A.T('colTotal') + '</span><span>%</span><span>Δ</span></div>';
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
      '<span>' + A.T('colTotal') + '</span><span>%</span><span>Δ</span></div>';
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

  window.renderHome = function () {
    var S = A.S;
    var d = A.build(S.date, S.f);
    S.crumb = [S.f.area, S.f.gov, S.f.team].filter(Boolean).join(' › ');
    var body = titleBar() + modeBar() + filterBar() + cards(d) + typeSplit(d) + hourBars(d) +
      '<div class="legendline">' + colorLegend() + '</div>' + areaCards(d);
    var people = (S.mode === 'emp') || (!d.hasGov && !d.hasTl);
    body += '<div class="btnrow" style="margin:2px 0 8px">' +
      '<button class="btn sm primary" id="' + (people ? 'btnImgEmp' : 'btnImgArea') + '">' +
      (people ? A.T('exportEmp') : A.T('exportArea')) + '</button>' +
      '<button class="btn sm" id="' + (people ? 'btnXlsEmp' : 'btnXlsArea') + '">' + A.T('excel') + '</button>' +
      '<button class="btn sm ghost" id="btnAddRow">' + A.T('navAdd') + '</button>' +
      '</div>' + (people ? tableEmp(d) : tableArea(d));
    return '<div class="col">' + body + '</div>';
  };

  /* ---------- settings ---------- */
  window.openSettings = function () {
    var S = A.S, days = {};
    S.rows.forEach(function (r) { days[r.d] = 1; });
    var html = '<div class="panel"><h3>' + A.T('settings') + '</h3>' +
      '<p>' + A.fmt(S.rows.length) + ' ' + A.T('rowsWord') + ' · ' + Object.keys(days).length + ' ' + A.T('day') + '</p>' +
      '<div class="rowline"><span>' + A.T('demoData') + '</span><button class="btn sm" id="sDemo">+</button></div>' +
      '<div class="rowline"><span>' + A.T('clearDemo') + '</span><button class="btn sm" id="sClearDemo">–</button></div>' +
      '<div class="rowline"><span>' + A.T('backup') + '</span><button class="btn sm" id="sBackup">↓</button></div>' +
      '<div class="rowline"><span>' + A.T('restore') + '</span><label class="btn sm">↑<input type="file" id="sRestore" accept=".json" hidden></label></div>' +
      '<div class="rowline"><span>' + A.T('clearAll') + '</span><button class="btn sm" id="sClear" style="color:#EF5D5D">✕</button></div>' +
      '<div class="btnrow"><button class="btn wide" id="sClose">' + A.T('close') + '</button></div>' +
      '<div class="note" style="margin-top:10px">البيانات محفوظة على الموبايل بس (localStorage) بمفتاح <b>ueo_requests_v1</b>، منفصل تمامًا عن تطبيق التيم.</div>' +
      '</div>';
    var sheet = document.getElementById('sheet');
    sheet.innerHTML = html; sheet.hidden = false;
    function close() { sheet.hidden = true; sheet.innerHTML = ''; sheet.onclick = null; }
    sheet.onclick = function (e) { if (e.target === sheet) close(); };
    document.getElementById('sClose').onclick = close;
    document.getElementById('sClear').onclick = function () {
      if (!confirm(A.T('confirmClear'))) return;
      S.rows = []; S.uploads = []; S.demo = false; A.save(); close(); A.render();
    };
    document.getElementById('sDemo').onclick = function () { window.makeDemo(); close(); A.render(); };
    document.getElementById('sClearDemo').onclick = function () {
      S.rows = S.rows.filter(function (r) { return !r.demo; });
      S.uploads = (S.uploads || []).filter(function (u) { return !u.demo; });
      S.demo = false;
      A.save(); close(); A.render(); A.toast(A.T('cleared'));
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
    if (S.view !== 'home') return;
    var fd = document.getElementById('fDate');
    if (fd) fd.onchange = function () { S.date = this.value || A.todayISO(); A.save(); A.render(); };
    var ds = document.querySelectorAll('[data-day]');
    for (var i = 0; i < ds.length; i++) {
      ds[i].onclick = function () { S.date = A.addDays(S.date, +this.getAttribute('data-day')); A.save(); A.render(); };
    }
    var mb = document.querySelectorAll('[data-mode]');
    for (var m = 0; m < mb.length; m++) {
      mb[m].onclick = function () { S.mode = this.getAttribute('data-mode'); A.save(); A.render(); };
    }
    var fs = document.getElementById('fSrc');
    if (fs) fs.onchange = function () { S.f.src = this.value; A.render(); };
    var fa = document.getElementById('fArea');
    if (fa) fa.onchange = function () { S.f.area = this.value; S.f.gov = ''; A.render(); };
    var fg = document.getElementById('fGov');
    if (fg) fg.onchange = function () { S.f.gov = this.value; A.render(); };
    var ft = document.getElementById('fTeam');
    if (ft) ft.onchange = function () { S.f.team = this.value; A.render(); };

    var ars = document.querySelectorAll('[data-area]');
    for (var a = 0; a < ars.length; a++) {
      ars[a].onclick = function () { S.f.area = this.getAttribute('data-area'); S.f.gov = ''; A.render(); };
    }

    var bIA = document.getElementById('btnImgArea');
    if (bIA) bIA.onclick = function () { if (window.makeAreaImage) window.makeAreaImage(); };
    var bXE = document.getElementById('btnXlsArea');
    if (bXE) bXE.onclick = function () { if (window.exportAreaExcel) window.exportAreaExcel(); };
    var bIE = document.getElementById('btnImgEmp');
    if (bIE) bIE.onclick = function () { if (window.makeEmpImage) window.makeEmpImage(); };
    var bXEm = document.getElementById('btnXlsEmp');
    if (bXEm) bXEm.onclick = function () { if (window.exportEmpExcel) window.exportEmpExcel(); };
    var ba = document.getElementById('btnAddRow');
    if (ba) ba.onclick = function () { A.go('add'); };

    var bar = document.getElementById('backbar');
    if (S.f.area || S.f.gov || S.f.team) {
      bar.hidden = false;
      document.getElementById('crumb').textContent = [S.f.area, S.f.gov, S.f.team].filter(Boolean).join(' › ');
      document.getElementById('btnBack').onclick = function () {
        if (S.f.team) S.f.team = '';
        else if (S.f.gov) S.f.gov = '';
        else S.f.area = '';
        A.render();
      };
    }
  };
})();
