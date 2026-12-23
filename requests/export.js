/* export.js — Excel export of the current view + all data */
(function () {
  'use strict';
  var A = window.APP;

  function summaryRows(d) {
    var rows = [['عدد الطلبات — ' + A.fmtDay(A.S.date)], []];
    rows.push(['إجمالي اليوم', d.dTot]);
    rows.push(['من زيارات', d.visit]);
    rows.push(['من فروع', d.branch]);
    rows.push(['غير محدد', d.other]);
    rows.push(['تراكمي الشهر', d.month]);
    rows.push(['موظفين جابوا طلبات', d.empCount]);
    rows.push(['اليوم السابق', d.prevTot]);
    rows.push(['الفرق', d.delta]);
    rows.push([]);
    rows.push(['الأريا', 'طلبات اليوم', 'الفرق', 'تراكمي الشهر', 'النسبة %', 'من زيارات', 'من فروع']);
    d.areas.forEach(function (a) {
      rows.push([a.name, a.n, a.delta, a.month, a.share, a.v, a.b]);
    });
    return rows;
  }

  function dataRows() {
    var rows = [['Date', 'Area', 'Team Leader', 'Employee Name', 'HRID', 'Requests Count', 'Source', 'Notes']];
    A.S.rows.slice().sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; }).forEach(function (r) {
      rows.push([r.d, r.area, r.tl, r.emp, r.hrid, A.num(r.n), A.srcOf(r) === 'visit' ? 'Visit' : A.srcOf(r) === 'branch' ? 'Branch' : '', r.note]);
    });
    return rows;
  }

  function dayRows() {
    var byDay = {};
    A.S.rows.forEach(function (r) {
      var g = byDay[r.d] || (byDay[r.d] = { n: 0, v: 0, b: 0, e: {} });
      var n = A.num(r.n); g.n += n;
      var s = A.srcOf(r);
      if (s === 'visit') g.v += n; else if (s === 'branch') g.b += n;
      if (n > 0) g.e[A.empKey(r)] = 1;
    });
    var out = [['التاريخ', 'إجمالي', 'من زيارات', 'من فروع', 'موظفين']];
    Object.keys(byDay).sort().reverse().forEach(function (k) {
      var g = byDay[k];
      out.push([k, g.n, g.v, g.b, Object.keys(g.e).length]);
    });
    return out;
  }

  window.exportExcel = function () {
    if (!A.S.rows.length) { A.toast(A.T('empty'), true); return; }
    var d = A.build(A.S.date, A.S.f);
    var blob = window.XL.buildXlsx([
      { name: 'ملخص اليوم', rows: summaryRows(d) },
      { name: 'البيانات', rows: dataRows() },
      { name: 'سجل الأيام', rows: dayRows() }
    ]);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'عدد-الطلبات-' + A.S.date + '.xlsx';
    a.click();
    A.toast(A.T('excel'));
  };
})();
