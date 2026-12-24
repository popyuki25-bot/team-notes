/* export.js — two Excel exports: areas (no names) and employees */
(function () {
  'use strict';
  var A = window.APP;

  function hdr(v) { return { v: v, s: 'head' }; }
  function cell(v) { return { v: v, s: 'cell' }; }
  function cellc(v) { return { v: v, s: 'cellc' }; }
  function num(v) { return { v: v, s: 'num' }; }
  function signed(v) { return (v > 0 ? '+' : v < 0 ? '-' : '') + Math.abs(v); }

  function titleRows(d, title) {
    return [
      [{ v: title, s: 'title' }],
      [{ v: A.fmtDay(A.S.date) + (A.S.f.area ? '  ·  ' + A.S.f.area : '  ·  ALL AREAS') + (A.S.f.gov ? '  ·  ' + A.S.f.gov : ''), s: 'sub' }],
      []
    ];
  }

  function daysSheet() {
    var byDay = {};
    A.S.rows.forEach(function (r) {
      var g = byDay[r.d] || (byDay[r.d] = { s: 0, v: 0, i: 0, n: 0 });
      var k = A.srcOf(r), n = A.num(r.n);
      if (k === 'store') g.s += n; else if (k === 'sis') g.i += n; else if (k === 'visit') g.v += n;
      g.n += n;
    });
    var rows = [[hdr('Date'), hdr('Store'), hdr('Outdoor'), hdr('SIS'), hdr('Total')]];
    Object.keys(byDay).sort().reverse().forEach(function (k) {
      var g = byDay[k];
      rows.push([cellc(k), num(g.s), num(g.v), num(g.i), num(g.n)]);
    });
    return { name: 'Days', rows: rows, cols: [13, 11, 11, 10, 12] };
  }

  /* ---------- areas ---------- */
  function areaSheets(d) {
    var rows = titleRows(d, 'REQUESTS BY AREA — STORE / VISIT');
    rows.push([hdr('Area'), hdr('Store'), hdr('Outdoor'), hdr('SIS'), hdr('Total'), hdr('Share'), hdr('Delta')]);
    var even = 100 / (d.areas.length || 1);
    var T = { s: 0, v: 0, i: 0, n: 0, dl: 0 };
    d.areas.forEach(function (a) {
      T.s += a.store; T.v += a.visit; T.i += (a.sis || 0); T.n += a.n; T.dl += a.delta;
      rows.push([
        cell(a.name), num(a.store), num(a.visit), num(a.sis || 0),
        { v: a.n, s: a.share >= even ? 'ok' : 'warn' },
        { v: a.share + '%', s: a.share >= even ? 'ok' : 'warn' },
        { v: signed(a.delta), s: a.delta > 0 ? 'ok' : a.delta < 0 ? 'warn' : 'cellc' }
      ]);
    });
    rows.push([{ v: 'Total', s: 'total' }, { v: T.s, s: 'totalc' }, { v: T.v, s: 'totalc' }, { v: T.i, s: 'totalc' },
      { v: T.n, s: 'totalc' }, { v: '100%', s: 'totalc' }, { v: signed(T.dl), s: 'totalc' }]);
    var summary = { name: 'Summary', rows: rows, cols: [26, 11, 11, 10, 11, 10, 10], merges: ['A1:G1', 'A2:G2'] };

    var g = titleRows(d, d.govLabel === 'tl' ? 'TEAM LEADERS' : 'GOVERNORATES');
    g.push([hdr(d.govLabel === 'tl' ? 'Team Leader' : 'Governorate'), hdr('Area'), hdr('Store'), hdr('Outdoor'), hdr('SIS'), hdr('Total'), hdr('Share'), hdr('Delta')]);
    var even2 = 100 / (d.govs.length || 1);
    var T2 = { s: 0, v: 0, i: 0, n: 0, dl: 0 };
    d.govs.forEach(function (x) {
      T2.s += x.store; T2.v += x.visit; T2.i += (x.sis || 0); T2.n += x.n; T2.dl += x.delta;
      g.push([
        cell(x.name), cell(x.area), num(x.store), num(x.visit), num(x.sis || 0),
        { v: x.n, s: x.share >= even2 ? 'ok' : 'warn' },
        { v: x.share + '%', s: x.share >= even2 ? 'ok' : 'warn' },
        { v: signed(x.delta), s: x.delta > 0 ? 'ok' : x.delta < 0 ? 'warn' : 'cellc' }
      ]);
    });
    g.push([{ v: 'Total', s: 'total' }, { v: '', s: 'totalc' }, { v: T2.s, s: 'totalc' }, { v: T2.v, s: 'totalc' },
      { v: T2.i, s: 'totalc' }, { v: T2.n, s: 'totalc' }, { v: '100%', s: 'totalc' }, { v: signed(T2.dl), s: 'totalc' }]);
    var gov = { name: d.govLabel === 'tl' ? 'Team leaders' : 'Governorates', rows: g, cols: [24, 20, 11, 11, 9, 11, 10, 10], merges: ['A1:H1', 'A2:H2'] };

    return [summary, gov, daysSheet()];
  }

  window.exportAreaExcel = function () {
    if (!A.S.rows.length) { A.toast(A.T('empty'), true); return; }
    var d = A.build(A.S.date, A.S.f);
    var blob = window.XL.buildXlsx(areaSheets(d));
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'requests-areas-' + A.S.date + '.xlsx';
    a.click();
    A.toast(A.T('excel'));
  };

  /* ---------- employees ---------- */
  function empRows(d) {
    var g = A.groupBy(d.dRows, A.empKey).sort(function (x, y) { return y.n - x.n; });
    var prevMap = {};
    A.dayRows(d.prevDate, A.S.f).forEach(function (r) {
      var k = A.empKey(r); prevMap[k] = (prevMap[k] || 0) + A.num(r.n);
    });
    return g.map(function (e) {
      var f = e.rows[0], st = 0, vi = 0, si = 0;
      e.rows.forEach(function (r) {
        var sc = A.srcOf(r);
        if (sc === 'store') st += A.num(r.n); else if (sc === 'sis') si += A.num(r.n); else vi += A.num(r.n);
      });
      return {
        name: f.emp, hrid: f.hrid || '', tl: A.teamOf(f), gov: f.gov || '—', area: f.area || '—',
        store: st, visit: vi, sis: si, n: e.n, share: A.pct(e.n, d.dTot), delta: e.n - (prevMap[e.key] || 0)
      };
    });
  }

  function empSheets(d) {
    var list = empRows(d);
    var rows = titleRows(d, 'REQUESTS BY EMPLOYEE & TEAM LEADER');
    rows.push([hdr('Employee'), hdr('HRID'), hdr('Team Leader'), hdr('Governorate'), hdr('Area'),
      hdr('Store'), hdr('Outdoor'), hdr('SIS'), hdr('Total'), hdr('Share'), hdr('Delta')]);
    var even = 100 / (list.length || 1);
    var T = { s: 0, v: 0, i: 0, n: 0, dl: 0 };
    list.forEach(function (e) {
      T.s += e.store; T.v += e.visit; T.i += (e.sis || 0); T.n += e.n; T.dl += e.delta;
      rows.push([
        cell(e.name), cellc(e.hrid), cell(e.tl), cell(e.gov), cell(e.area), num(e.store), num(e.visit), num(e.sis || 0),
        { v: e.n, s: e.share >= even ? 'ok' : 'warn' },
        { v: e.share + '%', s: e.share >= even ? 'ok' : 'warn' },
        { v: signed(e.delta), s: e.delta > 0 ? 'ok' : e.delta < 0 ? 'warn' : 'cellc' }
      ]);
    });
    rows.push([{ v: 'Total', s: 'total' }, { v: '', s: 'totalc' }, { v: '', s: 'totalc' }, { v: '', s: 'totalc' },
      { v: '', s: 'totalc' }, { v: T.s, s: 'totalc' }, { v: T.v, s: 'totalc' }, { v: T.i, s: 'totalc' },
      { v: T.n, s: 'totalc' }, { v: '100%', s: 'totalc' }, { v: signed(T.dl), s: 'totalc' }]);
    var summary = { name: 'Summary', rows: rows, cols: [24, 11, 19, 17, 15, 10, 10, 9, 10, 9, 9], merges: ['A1:K1', 'A2:K2'] };

    var raw = [[hdr('Date'), hdr('Area'), hdr('Governorate'), hdr('Team Leader'), hdr('Employee Name'),
      hdr('HRID'), hdr('Source'), hdr('Count'), hdr('Notes')]];
    A.S.rows.slice().sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; }).forEach(function (r) {
      raw.push([
        cellc(r.d), cell(r.area), cell(r.gov || '—'), cell(A.teamOf(r)), cell(r.emp), cellc(r.hrid),
        cellc(A.srcOf(r) === 'store' ? 'Store' : A.srcOf(r) === 'sis' ? 'SIS' : A.srcOf(r) === 'visit' ? 'Outdoor' : ''),
        num(A.num(r.n)), cell(r.note)
      ]);
    });
    var data = { name: 'All data', rows: raw, cols: [12, 16, 18, 20, 22, 12, 10, 9, 22] };
    return [summary, data, daysSheet()];
  }

  window.exportEmpExcel = function () {
    if (!A.S.rows.length) { A.toast(A.T('empty'), true); return; }
    var d = A.build(A.S.date, A.S.f);
    var blob = window.XL.buildXlsx(empSheets(d));
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'requests-employees-' + A.S.date + '.xlsx';
    a.click();
    A.toast(A.T('excel'));
  };
})();
