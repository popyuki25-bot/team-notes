/* add.js — manual single row entry */
(function () {
  'use strict';
  var A = window.APP;
  var D = { d: null };

  function datalist(id, values) {
    return '<datalist id="' + id + '">' + Object.keys(values).sort().map(function (v) {
      return '<option value="' + A.esc(v) + '">';
    }).join('') + '</datalist>';
  }

  window.renderAdd = function () {
    var S = A.S;
    A.S.crumb = A.T('addTitle');
    var areas = {}, tls = {}, emps = {};
    S.rows.forEach(function (r) { if (r.area) areas[r.area] = 1; if (r.tl) tls[r.tl] = 1; if (r.emp) emps[r.emp] = 1; });
    var d = D.d || S.date || A.todayISO();
    return '<div class="col"><div class="card" style="padding:13px">' +
      '<div class="sec" style="margin-top:0"><h2>' + A.T('addTitle') + '</h2></div>' +
      '<div class="form">' +
      '<div class="grid2">' +
      '<div class="field"><label>' + A.T('date') + '</label><input type="date" id="aDate" value="' + d + '"></div>' +
      '<div class="field"><label>' + A.T('count') + '</label><input type="number" id="aN" inputmode="numeric" min="0" step="1" placeholder="0"></div>' +
      '</div>' +
      '<div class="field"><label>' + A.T('areaName') + '</label><input id="aArea" list="dlArea" placeholder="سوهاج"></div>' +
      datalist('dlArea', areas) +
      '<div class="field"><label>' + A.T('tlName') + '</label><input id="aTl" list="dlTl" placeholder="—"></div>' +
      datalist('dlTl', tls) +
      '<div class="field"><label>' + A.T('empName') + '</label><input id="aEmp" list="dlEmp" placeholder="—"></div>' +
      datalist('dlEmp', emps) +
      '<div class="grid2">' +
      '<div class="field"><label>' + A.T('hrid') + '</label><input id="aHrid" placeholder="HR1001"></div>' +
      '<div class="field"><label>' + A.T('source') + '</label><select id="aSrc">' +
      '<option value="زيارة">' + A.T('visit') + '</option>' +
      '<option value="فرع">' + A.T('branch') + '</option>' +
      '<option value="غير محدد">' + A.T('other') + '</option></select></div>' +
      '</div>' +
      '<div class="field"><label>' + A.T('branchName') + '</label><input id="aBranch" placeholder="—"></div>' +
      '<div class="field"><label>' + A.T('note') + '</label><input id="aNote" placeholder="—"></div>' +
      '<div class="btnrow"><button class="btn primary wide" id="aSave">' + A.T('save') + '</button></div>' +
      '</div></div></div>';
  };

  window.afterRenderAdd = function () {
    var b = document.getElementById('aSave');
    if (!b) return;
    b.onclick = function () {
      var S = A.S;
      var r = {
        id: 'm' + Date.now().toString(36),
        d: (document.getElementById('aDate').value || A.todayISO()),
        area: (document.getElementById('aArea').value || '').trim(),
        tl: (document.getElementById('aTl').value || '').trim(),
        emp: (document.getElementById('aEmp').value || '').trim(),
        hrid: (document.getElementById('aHrid').value || '').trim(),
        n: A.num(document.getElementById('aN').value),
        src: document.getElementById('aSrc').value,
        branch: (document.getElementById('aBranch').value || '').trim(),
        note: (document.getElementById('aNote').value || '').trim()
      };
      if (!r.d || !r.area || !r.emp || !r.n) { A.toast(A.T('needFields'), true); return; }
      if (!r.tl) r.tl = '—';
      var key = r.d + '|' + A.normKey(r.emp) + '|' + A.srcOf(r);
      var hit = S.rows.filter(function (x) { return x.d + '|' + A.normKey(x.emp) + '|' + A.srcOf(x) === key; })[0];
      if (hit) { hit.n = A.num(hit.n) + r.n; if (!hit.branch && r.branch) hit.branch = r.branch; }
      else S.rows.push(r);
      S.date = r.d;
      A.save();
      A.toast(A.T('added'));
      A.go('home');
    };
  };
})();
