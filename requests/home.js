/* home.js — dashboard, hierarchy, filters, settings sheet, demo data */
(function () {
  'use strict';
  var A = window.APP;

  function chev() {
    return '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
  }
  function deltaHTML(d) {
    if (!d) return '<span class="delta fl">0</span>';
    return '<span class="delta ' + (d > 0 ? 'up' : 'dn') + '">' + (d > 0 ? '+' : '−') + A.fmt(Math.abs(d)) + '</span>';
  }
  function srcBadges(v, b, o) {
    var out = '';
    if (v) out += '<span class="badge visit">' + A.T('visit') + ' ' + A.fmt(v) + '</span>';
    if (b) out += '<span class="badge branch">' + A.T('branch') + ' ' + A.fmt(b) + '</span>';
    if (o) out += '<span class="badge other">' + A.T('other') + ' ' + A.fmt(o) + '</span>';
    return out;
  }
  function shareHTML(p) {
    return '<div class="share"><div class="bar"><i style="width:' + Math.min(100, p) + '%"></i></div><b>' + p + '%</b></div>';
  }

  function extremes(d) {
    if (d.areas.length > 1) return { single: false, top: d.areas[0], low: d.areas[d.areas.length - 1] };
    var g = A.groupBy(d.dRows, function (r) { return r.tl || '—'; }).sort(function (a, b) { return b.n - a.n; });
    if (g.length > 1) return { single: true, top: { name: g[0].key, n: g[0].n }, low: { name: g[g.length - 1].key, n: g[g.length - 1].n } };
    return { single: false, top: d.top, low: d.low };
  }

  function kpis(d) {
    var tot = d.dTot, prev = d.prevTot;
    var ex = extremes(d);
    var lTop = ex.single ? (A.S.lang === 'ar' ? 'أعلى تيم ليدر' : 'Top team leader') : A.T('kpiTop');
    var lLow = ex.single ? (A.S.lang === 'ar' ? 'أقل تيم ليدر' : 'Lowest team leader') : A.T('kpiLow');
    var topLow = '';
    if (ex.top && ex.low && ex.top.name !== ex.low.name) {
      topLow = '<div class="pair">' +
        '<div><span>' + lTop + '</span><b>' + A.esc(ex.top.name) + ' · ' + A.fmt(ex.top.n) + '</b></div>' +
        '<div><span>' + lLow + '</span><b>' + A.esc(ex.low.name) + ' · ' + A.fmt(ex.low.n) + '</b></div></div>';
    } else if (ex.top) {
      topLow = '<div class="pair"><div><span>' + lTop + '</span><b>' + A.esc(ex.top.name) + ' · ' + A.fmt(ex.top.n) + '</b></div></div>';
    }
    return '<div class="kpis">' +
      '<div class="card kpi tot wide"><i class="accent a-teal"></i>' +
      '<div class="lbl">' + A.T('kpiToday') + '</div>' +
      '<div class="val num">' + A.fmt(tot) + '</div>' +
      '<div class="sub">' + A.T('diff') + ' ' + deltaHTML(d.delta) + '</div></div>' +
      '<div class="card kpi"><i class="accent a-sky"></i><div class="lbl">' + A.T('kpiVisit') + '</div>' +
      '<div class="val num">' + A.fmt(d.visit) + '</div><div class="sub">' + A.pct(d.visit, tot) + '% ' + A.T('share') + '</div></div>' +
      '<div class="card kpi"><i class="accent a-orange"></i><div class="lbl">' + A.T('kpiBranch') + '</div>' +
      '<div class="val num">' + A.fmt(d.branch) + '</div><div class="sub">' + A.pct(d.branch, tot) + '% ' + A.T('share') + '</div></div>' +
      '<div class="card kpi"><i class="accent a-navy"></i><div class="lbl">' + A.T('kpiMonth') + '</div>' +
      '<div class="val num">' + A.fmt(d.month) + '</div><div class="sub">' + A.T('month') + ' ' + A.esc(S_monthLabel()) + '</div></div>' +
      '<div class="card kpi"><i class="accent a-green"></i><div class="lbl">' + A.T('kpiEmps') + '</div>' +
      '<div class="val num">' + A.fmt(d.empCount) + '</div><div class="sub">' + A.T('employee') + '</div></div>' +
      '<div class="card kpi wide"><i class="accent a-burg"></i><div class="lbl">' + A.T('kpiTop') + ' / ' + A.T('kpiLow') + '</div>' +
      (topLow || '<div class="sub">' + A.T('noData') + '</div>') + '</div>' +
      '</div>';
  }
  function S_monthLabel() { return A.shortDay(A.monthStart(A.S.date)) + ' → ' + A.shortDay(A.S.date); }

  function filterBar() {
    var S = A.S;
    var areas = {}, tls = {};
    S.rows.forEach(function (r) {
      if (r.area) areas[r.area] = 1;
      if (r.tl && (!S.f.area || r.area === S.f.area)) tls[r.tl] = 1;
    });
    function opts(obj, cur, all) {
      var out = '<option value="">' + all + '</option>';
      Object.keys(obj).sort().forEach(function (k) {
        out += '<option value="' + A.esc(k) + '"' + (k === cur ? ' selected' : '') + '>' + A.esc(k) + '</option>';
      });
      return out;
    }
    var srcOpt = '<option value="">' + A.T('filterSrc') + ': ' + A.T('all') + '</option>' +
      ['visit', 'branch', 'other'].map(function (s) {
        return '<option value="' + s + '"' + (S.f.src === s ? ' selected' : '') + '>' + A.T('filterSrc') + ': ' + A.T(s) + '</option>';
      }).join('');
    return '<div class="filters">' +
      '<div class="dateNav"><button data-day="-1" aria-label="prev">‹</button>' +
      '<input type="date" id="fDate" value="' + S.date + '">' +
      '<button data-day="1" aria-label="next">›</button></div>' +
      '<select id="fSrc">' + srcOpt + '</select>' +
      '<select id="fArea">' + opts(areas, S.f.area, A.T('filterArea') + ': ' + A.T('all')) + '</select>' +
      '<select id="fTl">' + opts(tls, S.f.tl, A.T('filterTl') + ': ' + A.T('all')) + '</select>' +
      '</div>';
  }

  function hierarchy(d) {
    var S = A.S, out = '';
    if (!d.dRows.length) return '<div class="empty">' + A.T(S.f.area ? 'emptyAreas' : 'empty') + '</div>';

    if (!S.f.area) {
      out += d.areas.map(function (a) {
        return '<button class="row area" data-area="' + A.esc(a.name) + '">' +
          '<div><div class="nm"><span class="t">' + A.esc(a.name) + '</span><span class="badge tlbadge">' + A.T('area') + '</span></div>' +
          '<div class="meta">' + deltaHTML(a.delta) + srcBadges(a.v, a.b, 0) + '</div>' + shareHTML(a.share) + '</div>' +
          '<div class="side"><div class="big num">' + A.fmt(a.n) + '</div><div class="lbl">' + A.T('colMonth') + ' ' + A.fmt(a.month) + '</div>' + chev() + '</div>' +
          '</button>';
      }).join('');
    } else if (!S.f.tl) {
      var tls = A.groupBy(d.dRows, function (r) { return r.tl || '—'; }).sort(function (x, y) { return y.n - x.n; });
      out += tls.map(function (t) {
        var prev = A.total(A.dayRows(d.prevDate, { src: S.f.src, area: S.f.area, tl: t.key }));
        var m = A.total(A.monthRows(d.date, { src: S.f.src, area: S.f.area, tl: t.key }));
        return '<button class="row tl" data-tl="' + A.esc(t.key) + '">' +
          '<div><div class="nm"><span class="t">' + A.esc(t.key) + '</span><span class="badge tlbadge">' + A.T('tl') + '</span></div>' +
          '<div class="meta">' + deltaHTML(t.n - prev) + srcBadges(t.v, t.b, 0) +
          '<span class="badge">' + A.fmt(A.groupBy(t.rows, A.empKey).length) + ' ' + A.T('emps') + '</span></div>' +
          shareHTML(A.pct(t.n, d.dTot)) + '</div>' +
          '<div class="side"><div class="big num">' + A.fmt(t.n) + '</div><div class="lbl">' + A.T('colMonth') + ' ' + A.fmt(m) + '</div>' + chev() + '</div>' +
          '</button>';
      }).join('');
    } else {
      var emps = A.groupBy(d.dRows, A.empKey).sort(function (x, y) { return y.n - x.n; });
      out += emps.map(function (e) {
        var r0 = e.rows[0];
        var prev = 0;
        A.dayRows(d.prevDate, { src: S.f.src, area: S.f.area, tl: S.f.tl }).forEach(function (r) {
          if (A.empKey(r) === e.key) prev += A.num(r.n);
        });
        var m = 0;
        A.monthRows(d.date, { src: S.f.src, area: S.f.area, tl: S.f.tl }).forEach(function (r) {
          if (A.empKey(r) === e.key) m += A.num(r.n);
        });
        var br = e.rows.map(function (r) { return r.branch; }).filter(Boolean);
        return '<div class="row">' +
          '<div><div class="nm"><span class="t">' + A.esc(r0.emp || '—') + '</span>' +
          (r0.hrid ? '<span class="badge">' + A.esc(r0.hrid) + '</span>' : '') + '</div>' +
          '<div class="meta">' + deltaHTML(e.n - prev) + srcBadges(e.v, e.b, 0) +
          (br.length ? '<span class="badge">' + A.esc(br[0]) + '</span>' : '') + '</div>' +
          shareHTML(A.pct(e.n, d.dTot)) + '</div>' +
          '<div class="side"><div class="big num">' + A.fmt(e.n) + '</div><div class="lbl">' + A.T('colMonth') + ' ' + A.fmt(m) + '</div></div>' +
          '</div>';
      }).join('');
    }
    return out;
  }

  window.renderHome = function () {
    var S = A.S;
    var d = A.build(S.date, S.f);
    var crumb = S.f.area ? (S.f.area + (S.f.tl ? ' › ' + S.f.tl : '')) : '';
    S.crumb = crumb;
    var hasData = S.rows.length > 0;
    return '<div class="col">' +
      filterBar() + kpis(d) +
      '<div class="sec"><h2>' + A.T('hierarchy') + '</h2>' +
      '<span class="hint">' + (S.f.tl ? A.T('emps') : S.f.area ? A.T('tls') : A.T('areas')) + '</span></div>' +
      '<div class="list">' + hierarchy(d) + '</div>' +
      (hasData ? '' : '<div class="btnrow"><button class="btn primary wide" id="goUpload">' + A.T('navUpload') + '</button>' +
        '<button class="btn wide" id="goDemo">' + A.T('demoData') + '</button></div>') +
      '</div>' +
      '<div class="side">' + sidePanel(d) + '</div>';
  };

  function sidePanel(d) {
    return '<div class="card" style="padding:12px">' +
      '<div class="sec" style="margin-top:0"><h2>' + A.T('day') + ': ' + A.esc(A.fmtDay(A.S.date)) + '</h2></div>' +
      '<div class="sheetrow rowline"><span>' + A.T('totalWord') + '</span><b class="num">' + A.fmt(d.dTot) + '</b></div>' +
      '<div class="rowline"><span>' + A.T('kpiVisit') + '</span><b class="num">' + A.fmt(d.visit) + '</b></div>' +
      '<div class="rowline"><span>' + A.T('kpiBranch') + '</span><b class="num">' + A.fmt(d.branch) + '</b></div>' +
      '<div class="rowline"><span>' + A.T('kpiMonth') + '</span><b class="num">' + A.fmt(d.month) + '</b></div>' +
      '<div class="btnrow">' +
      '<button class="btn sm primary" id="btnImage">' + A.T('image') + '</button>' +
      '<button class="btn sm" id="btnExcel">' + A.T('excel') + '</button>' +
      '</div>' +
      '<div class="note" style="margin-top:10px">' + A.T('imgNote') + '</div>' +
      '</div>';
  }

  /* ---------- settings sheet ---------- */
  window.openSettings = function () {
    var S = A.S;
    var days = {};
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
    function close() { sheet.hidden = true; sheet.innerHTML = ''; }
    sheet.addEventListener('click', function (e) { if (e.target === sheet) close(); });
    document.getElementById('sClose').onclick = close;
    document.getElementById('sClear').onclick = function () {
      if (!confirm(A.T('confirmClear'))) return;
      S.rows = []; S.demo = false; A.save(); close(); A.render();
    };
    document.getElementById('sDemo').onclick = function () { window.makeDemo(); close(); A.render(); };
    document.getElementById('sClearDemo').onclick = function () {
      S.rows = S.rows.filter(function (r) { return !r.demo; }); S.demo = false;
      A.save(); close(); A.render(); A.toast(A.T('cleared'));
    };
    document.getElementById('sBackup').onclick = function () {
      var blob = new Blob([JSON.stringify({ v: 1, rows: S.rows, mapping: S.mapping }, null, 1)], { type: 'application/json' });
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
          S.rows = o.rows; A.save(); close(); A.render(); A.toast(A.T('savedOk'));
        } catch (err) { A.toast(A.T('badFile'), true); }
      });
    };
  };

  /* ---------- demo data ---------- */
  var AREAS = ['سوهاج', 'قنا', 'أسيوط', 'المنيا', 'الأقصر'];
  var TLS = [['أحمد صابر', 'محمود فتحي'], ['كريم عبد الله', 'هشام رمضان', 'سيد النوبي'], ['مصطفى جابر', 'إبراهيم عادل'],
    ['عمرو الشريف', 'طارق سليم'], ['ياسر عبد الحميد', 'نادر فؤاد', 'رامي زكي']];
  var EMPS = ['محمد سيد', 'حسن علي', 'عبد الرحمن ماهر', 'أيمن خالد', 'شريف نبيل', 'وليد سمير', 'أمير جمال', 'تامر رشاد', 'سامح فوزي', 'زياد منير'];

  window.makeDemo = function () {
    var S = A.S;
    var seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    var rows = [];
    var today = A.todayISO();
    for (var dd = 13; dd >= 0; dd--) {
      var date = A.addDays(today, -dd);
      AREAS.forEach(function (area, ai) {
        TLS[ai].forEach(function (tl, ti) {
          var count = 3 + Math.floor(rnd() * 2);
          for (var e = 0; e < count; e++) {
            var emp = EMPS[(ai * 3 + ti + e) % EMPS.length];
            var n = Math.floor(rnd() * 9);
            if (!n) continue;
            rows.push({
              id: 'd' + date + ai + ti + e, d: date, area: area, tl: tl, emp: emp,
              hrid: 'HR' + (1000 + ai * 100 + ti * 10 + e), n: n,
              src: rnd() > 0.42 ? 'زيارة' : 'فرع', branch: rnd() > 0.6 ? 'فرع ' + (ai + 1) + (ti + 1) : '',
              note: '', demo: true
            });
          }
        });
      });
    }
    S.rows = S.rows.filter(function (r) { return !r.demo; }).concat(rows);
    S.demo = true;
    A.save();
    A.toast(A.T('demoOn'));
  };

  /* ---------- after render bindings ---------- */
  window.afterRender = function () {
    var S = A.S;
    if (S.view !== 'home') return;
    var d = A.build(S.date, S.f);
    var fd = document.getElementById('fDate');
    if (fd) fd.onchange = function () { S.date = this.value || A.todayISO(); A.save(); A.render(); };
    var ds = document.querySelectorAll('[data-day]');
    for (var i = 0; i < ds.length; i++) {
      ds[i].onclick = function () { S.date = A.addDays(S.date, +this.getAttribute('data-day')); A.save(); A.render(); };
    }
    var fs = document.getElementById('fSrc');
    if (fs) fs.onchange = function () { S.f.src = this.value; S.f.tl = ''; A.render(); };
    var fa = document.getElementById('fArea');
    if (fa) fa.onchange = function () { S.f.area = this.value; S.f.tl = ''; A.render(); };
    var ft = document.getElementById('fTl');
    if (ft) ft.onchange = function () { S.f.tl = this.value; A.render(); };

    var ars = document.querySelectorAll('[data-area]');
    for (var a = 0; a < ars.length; a++) {
      ars[a].onclick = function () {
        S.stack.push({ view: 'home', nav: JSON.parse(JSON.stringify(S.nav)), date: S.date, f: JSON.parse(JSON.stringify(S.f)) });
        S.f.area = this.getAttribute('data-area'); S.f.tl = ''; A.render();
      };
    }
    var tls = document.querySelectorAll('[data-tl]');
    for (var t = 0; t < tls.length; t++) {
      tls[t].onclick = function () {
        S.stack.push({ view: 'home', nav: JSON.parse(JSON.stringify(S.nav)), date: S.date, f: JSON.parse(JSON.stringify(S.f)) });
        S.f.tl = this.getAttribute('data-tl'); A.render();
      };
    }
    var gu = document.getElementById('goUpload');
    if (gu) gu.onclick = function () { A.go('upload'); };
    var gd = document.getElementById('goDemo');
    if (gd) gd.onclick = function () { window.makeDemo(); A.render(); };

    var bi = document.getElementById('btnImage');
    if (bi) bi.onclick = function () {
      if (window.makeImage) window.makeImage(); else A.toast(A.T('sharing'));
    };
    var bx = document.getElementById('btnExcel');
    if (bx) bx.onclick = function () {
      if (window.exportExcel) window.exportExcel(); else A.toast(A.T('excel'));
    };

    // drill-down back bar
    var bar = document.getElementById('backbar');
    if (S.f.area || S.f.tl) {
      bar.hidden = false;
      document.getElementById('crumb').textContent = S.f.area + (S.f.tl ? ' › ' + S.f.tl : '');
      document.getElementById('btnBack').onclick = function () {
        if (S.f.tl) S.f.tl = '';
        else S.f.area = '';
        A.render();
      };
    }
  };
})();
