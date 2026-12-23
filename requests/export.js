/* export.js — Excel export in his reference-sheet style */
(function () {
  'use strict';
  var A = window.APP;

  function levelRows(d) {
    var S = A.S;
    if (!S.f.area) return { tag: 'AREA', rows: d.areas.map(function (a) { return { name: a.name, n: a.n, month: a.month, share: a.share, delta: a.delta }; }) };
    if (!S.f.tl) {
      var g = A.groupBy(d.dRows, function (r) { return r.tl || '—'; }).sort(function (x, y) { return y.n - x.n; });
      return { tag: 'TEAM LEADER', rows: g.map(function (t) {
        var prev = A.total(A.dayRows(d.prevDate, { src: S.f.src, area: S.f.area, tl: t.key }));
        var m = A.total(A.monthRows(d.date, { src: S.f.src, area: S.f.area, tl: t.key }));
        return { name: t.key, n: t.n, month: m, share: A.pct(t.n, d.dTot), delta: t.n - prev };
      }) };
    }
    var emps = A.groupBy(d.dRows, A.empKey).sort(function (x, y) { return y.n - x.n; });
    return { tag: 'EMPLOYEE', rows: emps.map(function (e) {
      var prev = 0, m = 0;
      A.dayRows(d.prevDate, { src: S.f.src, area: S.f.area, tl: S.f.tl }).forEach(function (r) { if (A.empKey(r) === e.key) prev += A.num(r.n); });
      A.monthRows(d.date, { src: S.f.src, area: S.f.area, tl: S.f.tl }).forEach(function (r) { if (A.empKey(r) === e.key) m += A.num(r.n); });
      return { name: e.rows[0].emp, n: e.n, month: m, share: A.pct(e.n, d.dTot), delta: e.n - prev };
    }) };
  }

  function summarySheet(d) {
    var lv = levelRows(d);
    var overall = d.prevTot ? Math.round((d.dTot / d.prevTot) * 100) : (d.dTot ? 100 : 0);
    var days = (function () {
      var m = A.S.date.slice(0, 7), seen = {};
      A.S.rows.forEach(function (r) { if (r.d.slice(0, 7) === m && r.d <= A.S.date) seen[r.d] = 1; });
      return Object.keys(seen).length;
    })();
    var rows = [];
    rows.push([{ v: 'REQUESTS ANALYSIS — ' + (lv.tag === 'AREA' ? 'AREAS' : lv.tag + 'S'), s: 'title' }]);
    rows.push([{ v: A.fmtDay(A.S.date) + (A.S.f.area ? '  ·  ' + A.S.f.area + (A.S.f.tl ? ' › ' + A.S.f.tl : '') : ''), s: 'sub' }]);
    rows.push([]);
    rows.push([
      { v: 'REQUESTS', s: 'label' }, { v: 'VISITS', s: 'label' }, { v: 'BRANCHES', s: 'label' },
      { v: 'VS YESTERDAY', s: 'label' }, { v: 'EMPLOYEES', s: 'label' }, { v: 'DAYS', s: 'label' }
    ]);
    rows.push([
      { v: d.dTot, s: 'cardv' }, { v: d.visit, s: 'cardv' }, { v: d.branch, s: 'cardv' },
      { v: overall + '% ' + (overall >= 100 ? '▲' : '▼'), s: 'cardv' }, { v: d.empCount, s: 'cardv' }, { v: days, s: 'cardv' }
    ]);
    rows.push([]);
    rows.push([
      { v: lv.tag, s: 'head' }, { v: 'TODAY', s: 'head' }, { v: '%', s: 'head' },
      { v: 'MONTH', s: 'head' }, { v: '%', s: 'head' }, { v: 'Δ', s: 'head' }
    ]);
    var even = 100 / (lv.rows.length || 1);
    lv.rows.forEach(function (r) {
      var mshare = A.pct(r.month, Math.max(1, d.month));
      rows.push([
        { v: r.name, s: 'cell' },
        { v: r.n, s: r.share >= even ? 'ok' : 'warn' },
        { v: r.share + '%', s: r.share >= even ? 'ok' : 'warn' },
        { v: r.month, s: 'num' },
        { v: mshare + '%', s: mshare >= even ? 'ok' : 'warn' },
        { v: (r.delta > 0 ? '+' : r.delta < 0 ? '-' : '') + Math.abs(r.delta), s: r.delta > 0 ? 'ok' : r.delta < 0 ? 'warn' : 'cellc' }
      ]);
    });
    var totN = lv.rows.reduce(function (a, r) { return a + r.n; }, 0);
    var totM = lv.rows.reduce(function (a, r) { return a + r.month; }, 0);
    var totD = lv.rows.reduce(function (a, r) { return a + r.delta; }, 0);
    rows.push([
      { v: 'Total', s: 'total' }, { v: totN, s: 'totalc' }, { v: '100%', s: 'totalc' },
      { v: totM, s: 'totalc' }, { v: '100%', s: 'totalc' },
      { v: (totD > 0 ? '+' : totD < 0 ? '-' : '') + Math.abs(totD), s: 'totalc' }
    ]);
    return {
      name: 'Summary', rows: rows, cols: [30, 12, 12, 13, 10, 10],
      merges: ['A1:F1', 'A2:F2']
    };
  }

  function dataSheet() {
    var rows = [[
      { v: 'Date', s: 'head' }, { v: 'Area', s: 'head' }, { v: 'Team Leader', s: 'head' },
      { v: 'Employee Name', s: 'head' }, { v: 'HRID', s: 'head' }, { v: 'Requests Count', s: 'head' },
      { v: 'Source', s: 'head' }, { v: 'Notes', s: 'head' }
    ]];
    A.S.rows.slice().sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; }).forEach(function (r) {
      rows.push([
        { v: r.d, s: 'cellc' }, { v: r.area, s: 'cell' }, { v: r.tl, s: 'cell' },
        { v: r.emp, s: 'cell' }, { v: r.hrid, s: 'cellc' }, { v: A.num(r.n), s: 'num' },
        { v: A.srcOf(r) === 'visit' ? 'Visit' : A.srcOf(r) === 'branch' ? 'Branch' : '', s: 'cellc' },
        { v: r.note, s: 'cell' }
      ]);
    });
    return { name: 'Data', rows: rows, cols: [12, 16, 20, 22, 12, 15, 10, 24] };
  }

  function daysSheet() {
    var byDay = {};
    A.S.rows.forEach(function (r) {
      var g = byDay[r.d] || (byDay[r.d] = { n: 0, v: 0, b: 0, e: {} });
      var n = A.num(r.n); g.n += n;
      var s = A.srcOf(r);
      if (s === 'visit') g.v += n; else if (s === 'branch') g.b += n;
      if (n > 0) g.e[A.empKey(r)] = 1;
    });
    var rows = [[{ v: 'Date', s: 'head' }, { v: 'Total', s: 'head' }, { v: 'Visits', s: 'head' }, { v: 'Branches', s: 'head' }, { v: 'Employees', s: 'head' }]];
    Object.keys(byDay).sort().reverse().forEach(function (k) {
      var g = byDay[k];
      rows.push([{ v: k, s: 'cellc' }, { v: g.n, s: 'num' }, { v: g.v, s: 'num' }, { v: g.b, s: 'num' }, { v: Object.keys(g.e).length, s: 'num' }]);
    });
    return { name: 'Days', rows: rows, cols: [13, 11, 11, 12, 12] };
  }

  window.exportExcel = function () {
    if (!A.S.rows.length) { A.toast(A.T('empty'), true); return; }
    var d = A.build(A.S.date, A.S.f);
    var blob = window.XL.buildXlsx([summarySheet(d), dataSheet(), daysSheet()]);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'requests-' + A.S.date + '.xlsx';
    a.click();
    A.toast(A.T('excel'));
  };
})();
