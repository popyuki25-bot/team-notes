/* compare.js — compare two days side by side */
(function () {
  'use strict';
  var A = window.APP;
  var P = { a: null, b: null };

  function stats(date) {
    var d = A.build(date, A.S.f);
    return { d: d, total: d.dTot, visit: d.visit, branch: d.branch, emp: d.empCount, areas: d.areas };
  }

  function row(label, av, bv, strong) {
    var diff = bv - av;
    var cls = diff > 0 ? 'up' : diff < 0 ? 'dn' : 'fl';
    var pctv = av ? Math.round((diff / av) * 100) : (bv ? 100 : 0);
    var pctCls = pctv >= 100 || (av === 0 && bv > 0) ? 'up' : pctv >= 75 ? '' : 'dn';
    return '<div class="cmp"><div class="k">' + A.esc(label) + '</div>' +
      '<div class="a num">' + A.fmt(av) + '</div>' +
      '<div class="dd ' + cls + '">' + (diff > 0 ? '+' : diff < 0 ? '−' : '') + A.fmt(Math.abs(diff)) +
      ' <span style="opacity:.7;font-size:10px">(' + pctv + '%)</span></div>' +
      '<div class="b num">' + A.fmt(bv) + '</div></div>';
  }

  window.renderCompare = function () {
    A.S.crumb = A.T('compare');
    var S = A.S;
    if (!P.a) P.a = A.addDays(S.date, -1);
    if (!P.b) P.b = S.date;
    var A1 = stats(P.a), B1 = stats(P.b);
    var names = {};
    A1.areas.forEach(function (x) { names[x.name] = 1; });
    B1.areas.forEach(function (x) { names[x.name] = 1; });
    var areaRows = Object.keys(names).map(function (n) {
      var a = (A1.areas.filter(function (x) { return x.name === n; })[0] || { n: 0 }).n;
      var b = (B1.areas.filter(function (x) { return x.name === n; })[0] || { n: 0 }).n;
      return { n: n, a: a, b: b };
    }).sort(function (x, y) { return y.b - x.b; });

    return '<div class="col">' +
      '<div class="grid2" style="margin-bottom:10px">' +
      '<div class="field"><label>' + A.T('day') + ' 1</label><input type="date" id="cA" value="' + P.a + '"></div>' +
      '<div class="field"><label>' + A.T('day') + ' 2</label><input type="date" id="cB" value="' + P.b + '"></div>' +
      '</div>' +
      '<div class="sec" style="margin-top:4px"><h2>' + A.T('compare') + '</h2><span class="hint">' + A.T('totalWord') + '</span></div>' +
      '<div class="list">' +
      row(A.T('totalWord'), A1.total, B1.total, true) +
      row(A.T('kpiVisit'), A1.visit, B1.visit) +
      row(A.T('kpiBranch'), A1.branch, B1.branch) +
      row(A.T('kpiEmps'), A1.emp, B1.emp) +
      '</div>' +
      '<div class="sec"><h2>' + A.T('areas') + '</h2></div>' +
      '<div class="list">' + areaRows.map(function (r) { return row(r.n, r.a, r.b); }).join('') + '</div>' +
      '</div>';
  };

  var prev = window.afterRender;
  window.afterRender = function () {
    if (A.S.view === 'compare') {
      var a = document.getElementById('cA'), b = document.getElementById('cB');
      if (a) a.onchange = function () { P.a = this.value; A.render(); };
      if (b) b.onchange = function () { P.b = this.value; A.render(); };
      return;
    }
    if (prev) prev();
  };
})();
