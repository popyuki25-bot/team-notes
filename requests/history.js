/* history.js — daily snapshots list */
(function () {
  'use strict';
  var A = window.APP;

  window.renderHistory = function () {
    A.S.crumb = A.T('history');
    var S = A.S;
    var byDay = {};
    S.rows.forEach(function (r) {
      if (!byDay[r.d]) byDay[r.d] = { d: r.d, n: 0, v: 0, b: 0, o: 0, emps: {} };
      var g = byDay[r.d], n = A.num(r.n);
      g.n += n;
      var s = A.srcOf(r);
      if (s === 'visit') g.v += n; else if (s === 'branch') g.b += n; else g.o += n;
      if (n > 0) g.emps[A.empKey(r)] = 1;
    });
    var days = Object.keys(byDay).map(function (k) { return byDay[k]; }).sort(function (a, b) { return a.d < b.d ? 1 : -1; });
    if (!days.length) return '<div class="col"><div class="empty">' + A.T('empty') + '</div></div>';
    var rows = days.map(function (g) {
      return '<button class="dayrow" data-day-pick="' + g.d + '">' +
        '<div><div class="d num">' + A.esc(A.shortDay(g.d)) + '</div><small>' + A.esc(A.fmtDay(g.d)) + '</small></div>' +
        '<div class="meta" style="display:flex;gap:6px;flex-wrap:wrap">' +
        '<span class="badge visit">' + A.T('visit') + ' ' + A.fmt(g.v) + '</span>' +
        '<span class="badge branch">' + A.T('branch') + ' ' + A.fmt(g.b) + '</span>' +
        (g.o ? '<span class="badge other">' + A.T('other') + ' ' + A.fmt(g.o) + '</span>' : '') +
        '<span class="badge">' + Object.keys(g.emps).length + ' ' + A.T('emps') + '</span></div>' +
        '<div class="tot num">' + A.fmt(g.n) + '</div>' +
        '</button>';
    }).join('');
    return '<div class="col"><div class="sec" style="margin-top:0"><h2>' + A.T('history') + '</h2>' +
      '<span class="hint">' + days.length + ' ' + A.T('day') + '</span></div>' +
      '<div class="list">' + rows + '</div>' +
      '<div class="btnrow"><button class="btn wide" id="btnCmp">' + A.T('compare') + '</button></div></div>';
  };

  var prev = window.afterRender;
  window.afterRender = function () {
    if (A.S.view === 'history') {
      var picks = document.querySelectorAll('[data-day-pick]');
      for (var i = 0; i < picks.length; i++) {
        picks[i].onclick = function () {
          A.S.date = this.getAttribute('data-day-pick');
          A.S.f = { src: '', area: '', tl: '' };
          A.save(); A.go('home');
        };
      }
      var c = document.getElementById('btnCmp');
      if (c) c.onclick = function () { if (window.renderCompare) A.go('compare'); else A.toast(A.T('comparePick')); };
      return;
    }
    if (prev) prev();
  };
})();
