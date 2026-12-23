/* home.js — dashboard in his reference-sheet style + hierarchy drill-down */
(function () {
  'use strict';
  var A = window.APP;

  var ICONS = {
    req: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M10 12h5M10 16h5"/></svg>',
    vis: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l5-6 4 3 4-5 5 4"/><path d="M3 21h18"/></svg>',
    brn: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h16l-1 11H5z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></svg>',
    pct: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M19 5 5 19"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>',
    emp: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/></svg>',
    day: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    area: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/></svg>',
    tl: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3"/><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5"/><path d="M16 7.5a2.6 2.6 0 0 1 0 5M18 19c0-2-.8-3.4-2-4.4"/></svg>',
    person: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.2"/><path d="M5.5 20c0-3.4 2.9-5.5 6.5-5.5s6.5 2.1 6.5 5.5"/></svg>'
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
  function daysInMonth(date) {
    var m = date.slice(0, 7), seen = {};
    A.S.rows.forEach(function (r) { if (r.d.slice(0, 7) === m && r.d <= date) seen[r.d] = 1; });
    return Object.keys(seen).length;
  }

  function titleBar() {
    var lvl = !A.S.f.area ? A.T('areas') : (!A.S.f.tl ? A.T('tls') : A.T('emps'));
    var t = A.S.lang === 'ar' ? ('تحليل عدد الطلبات — ' + lvl) : ('Requests Analysis — ' + lvl);
    return '<div class="rtitle"><i class="ln l"></i><h1>' + A.esc(t) + '</h1><i class="ln r"></i></div>';
  }

  function cards(d) {
    var overall = d.prevTot ? Math.round((d.dTot / d.prevTot) * 100) : (d.dTot ? 100 : 0);
    var arrow = overall >= 100
      ? '<i style="font-style:normal;font-size:12px;color:var(--ok)">▲</i>'
      : '<i style="font-style:normal;font-size:12px;color:var(--warn)">▼</i>';
    var items = [
      ['c-req', ICONS.req, 'Total Requests', A.fmt(d.dTot)],
      ['c-vis', ICONS.vis, 'Total Visits', A.fmt(d.visit)],
      ['c-brn', ICONS.brn, 'Total Branches', A.fmt(d.branch)],
      ['c-pct', ICONS.pct, 'vs Yesterday', overall + '% ' + arrow],
      ['c-emp', ICONS.emp, 'Employees', A.fmt(d.empCount)],
      ['c-day', ICONS.day, 'Days', A.fmt(daysInMonth(d.date))]
    ];
    return '<div class="cards6">' + items.map(function (it) {
      return '<div class="card6 ' + it[0] + '"><span class="ic">' + it[1] + '</span>' +
        '<span class="tx"><span class="lbl">' + it[2] + '</span><span class="val num">' + it[3] + '</span></span></div>';
    }).join('') + '</div>';
  }

  function filterBar() {
    var S = A.S, areas = {}, tls = {};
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
    var teams = {};
    S.rows.forEach(function (r) { var v = A.teamOf(r); if (v) teams[v] = 1; });
    return '<div class="filters">' +
      '<div class="dateNav"><button data-day="-1" aria-label="prev">‹</button>' +
      '<input type="date" id="fDate" value="' + S.date + '">' +
      '<button data-day="1" aria-label="next">›</button></div>' +
      '<select id="fSrc">' + srcOpt + '</select>' +
      '<select id="fTeam">' + opts(teams, S.f.team, A.T('filterTeam') + ': ' + A.T('all')) + '</select>' +
      '<select id="fArea">' + opts(areas, S.f.area, A.T('filterArea') + ': ' + A.T('all')) + '</select>' +
      '<select id="fTl">' + opts(tls, S.f.tl, A.T('filterTl') + ': ' + A.T('all')) + '</select>' +
      '</div>';
  }

  function levelRows(d) {
    var S = A.S;
    if (!S.f.area) {
      return { icon: ICONS.area, key: 'area', rows: d.areas.map(function (a) {
        return { name: a.name, n: a.n, month: a.month, share: a.share, delta: a.delta, rev: a.rev, pos: a.pos, leads: a.leads };
      }) };
    }
    if (!S.f.tl) {
      var g = A.groupBy(d.dRows, function (r) { return r.tl || '—'; }).sort(function (x, y) { return y.n - x.n; });
      return { icon: ICONS.tl, key: 'tl', rows: g.map(function (t) {
        var prev = A.total(A.dayRows(d.prevDate, { src: S.f.src, area: S.f.area, tl: t.key, team: S.f.team }));
        var m = A.total(A.monthRows(d.date, { src: S.f.src, area: S.f.area, tl: t.key, team: S.f.team }));
        var x = A.sums(t.rows);
        return { name: t.key, n: t.n, month: m, share: A.pct(t.n, d.dTot), delta: t.n - prev, rev: x.rev, pos: x.pos, leads: x.leads };
      }) };
    }
    var emps = A.groupBy(d.dRows, A.empKey).sort(function (x, y) { return y.n - x.n; });
    return { icon: ICONS.person, key: 'emp', rows: emps.map(function (e) {
      var prev = 0, m = 0;
      A.dayRows(d.prevDate, { src: S.f.src, area: S.f.area, tl: S.f.tl, team: S.f.team }).forEach(function (r) { if (A.empKey(r) === e.key) prev += A.num(r.n); });
      A.monthRows(d.date, { src: S.f.src, area: S.f.area, tl: S.f.tl, team: S.f.team }).forEach(function (r) { if (A.empKey(r) === e.key) m += A.num(r.n); });
      var x = A.sums(e.rows);
      return { name: e.rows[0].emp, sub: e.rows[0].hrid || '', n: e.n, month: m, share: A.pct(e.n, d.dTot), delta: e.n - prev,
        rev: x.rev, pos: x.pos, leads: x.leads };
    }) };
  }

  function monthDays(date) {
    var p = date.split('-');
    return new Date(+p[0], +p[1], 0).getDate();
  }
  function fnum(v) {
    var n = parseFloat(v) || 0;
    return n >= 1000 ? Math.round(n).toLocaleString('en-US') : (Math.round(n * 10) / 10).toLocaleString('en-US');
  }

  function table(d) {
    var S = A.S, lv = levelRows(d);
    var hasKpi = lv.rows.some(function (r) { return (r.rev || 0) || (r.pos || 0) || (r.leads || 0); });
    var kpi = !!(S.showKpi && hasKpi);
    var dWith = daysInMonth(d.date), dTotal = monthDays(d.date);
    var proj = dWith >= 3;
    if (!lv.rows.length) return '<div class="empty">' + A.T(S.f.area ? 'emptyAreas' : 'empty') + '</div>';
    var max = Math.max.apply(null, lv.rows.map(function (r) { return r.n; })) || 1;
    var even = 100 / lv.rows.length;
    var head = '<div class="rhead"><span>' + A.esc(A.T(lv.key === 'area' ? 'area' : lv.key === 'tl' ? 'tl' : 'employee')) + '</span>' +
      '<span>' + A.T('colToday') + '</span><span>%</span><span>' + A.T('colMonth') + '</span><span>%</span><span>Δ</span>' +
      (kpi ? '<span>' + A.T('revenue') + '</span><span>' + A.T('pos') + '</span><span>' + A.T('leads') + '</span>' : '') +
      '<span></span></div>';
    var body = lv.rows.map(function (r) {
      var attr = lv.key === 'area' ? ' data-area="' + A.esc(r.name) + '"'
        : lv.key === 'tl' ? ' data-tl="' + A.esc(r.name) + '"' : '';
      var tag = lv.key === 'emp' ? 'div' : 'button';
      var col = r.share >= even ? 'var(--ok)' : 'var(--warn)';
      var mcol = r.share >= even ? 'var(--ok)' : 'var(--warn)';
      var mshare = A.pct(r.month, Math.max(1, d.month));
      return '<' + tag + ' class="rrow"' + attr + '>' +
        '<span class="nmc"><span class="av">' + lv.icon + '</span>' +
        '<span class="nm">' + A.esc(r.name) + (r.sub ? ' <span class="badge">' + A.esc(r.sub) + '</span>' : '') + '</span></span>' +
        '<span><span class="numb ok num">' + A.fmt(r.n) + '</span>' +
        '<span class="barline"><i style="width:' + Math.round((r.n / max) * 100) + '%"></i></span></span>' +
        '<span class="pcell">' + donut(r.share, col) + '<b>' + r.share + '%</b></span>' +
        '<span class="numb num">' + A.fmt(r.month) +
        (proj && r.month ? '<span class="proj" dir="ltr">→ ' + A.fmt(Math.round((r.month / dWith) * dTotal)) + '</span>' : '') + '</span>' +
        '<span class="pcell">' + donut(mshare, mcol) + '<b>' + mshare + '%</b></span>' +
        '<span class="numb num" dir="ltr" style="font-size:12.5px;color:' + (r.delta > 0 ? 'var(--ok)' : r.delta < 0 ? 'var(--red)' : 'var(--muted)') + '">' +
        (r.delta === 0 ? '0' : (r.delta > 0 ? '+' : '−') + A.fmt(Math.abs(r.delta))) + '</span>' +
        (kpi ? '<span class="knum num">' + fnum(r.rev) + '</span><span class="knum num">' + fnum(r.pos) + '</span><span class="knum num">' + fnum(r.leads) + '</span>' : '') +
        '<span>' + (lv.key === 'emp' ? '' : chev()) + '</span>' +
        '</' + tag + '>';
    }).join('');
    var totN = lv.rows.reduce(function (a, r) { return a + r.n; }, 0);
    var totM = lv.rows.reduce(function (a, r) { return a + r.month; }, 0);
    var totD = lv.rows.reduce(function (a, r) { return a + r.delta; }, 0);
    var totR = lv.rows.reduce(function (a, r) { return a + (r.rev || 0); }, 0);
    var totP = lv.rows.reduce(function (a, r) { return a + (r.pos || 0); }, 0);
    var totL = lv.rows.reduce(function (a, r) { return a + (r.leads || 0); }, 0);
    var total = '<div class="rtotal"><span class="lbl">Total</span>' +
      '<span class="num">' + A.fmt(totN) + '</span><span>100%</span>' +
      '<span class="num">' + A.fmt(totM) + '</span><span>100%</span>' +
      '<span class="num">' + (totD === 0 ? '0' : (totD > 0 ? '+' : '−') + A.fmt(Math.abs(totD))) + '</span>' +
      (kpi ? '<span class="num">' + fnum(totR) + '</span><span class="num">' + fnum(totP) + '</span><span class="num">' + fnum(totL) + '</span>' : '') +
      '<span></span></div>';
    return '<div class="rtable' + (kpi ? ' kpi' : '') + '"><div class="tblscroll">' + head + body + total + '</div></div>';
  }

  function teamCards(d) {
    var S = A.S;
    if (!d.teams || d.teams.length < 2) return '';
    var items = [{ name: A.T('teamTotal'), n: d.dTot, delta: d.delta, month: d.month, share: 100, key: '' }]
      .concat(d.teams.map(function (x) { return { name: x.name, n: x.n, delta: x.delta, month: x.month, share: x.share, key: x.name }; }));
    return '<div class="sec"><h2>' + A.T('teams') + '</h2><span class="hint">' + A.T('teamSub') + '</span></div>' +
      '<div class="teamrow">' + items.map(function (x) {
        var on = (S.f.team || '') === x.key;
        var dcls = x.delta > 0 ? 'up' : x.delta < 0 ? 'dn' : 'fl';
        var dtxt = x.delta === 0 ? '0' : (x.delta > 0 ? '▲ +' : '▼ −') + A.fmt(Math.abs(x.delta));
        return '<button class="tcard' + (on ? ' on' : '') + (x.key ? '' : ' all') + '" data-team="' + A.esc(x.key) + '">' +
          '<span class="tn">' + A.esc(x.name) + '</span>' +
          '<span class="tv num">' + A.fmt(x.n) + '</span>' +
          '<span class="td ' + dcls + '" dir="ltr">' + dtxt + '</span>' +
          '<span class="tbar"><i style="width:' + Math.max(2, Math.min(100, x.share)) + '%"></i></span>' +
          '<span class="tm"><b class="num">' + A.fmt(x.month) + '</b> ' + A.T('month') + ' · <span dir="ltr">' + x.share + '%</span></span>' +
          '</button>';
      }).join('') + '</div>';
  }

  window.renderHome = function () {
    var S = A.S;
    var d = A.build(S.date, S.f);
    S.crumb = S.f.area ? (S.f.area + (S.f.tl ? ' › ' + S.f.tl : '')) : (S.f.team || '');
    return '<div class="col">' + titleBar() + filterBar() + cards(d) + teamCards(d) +
      '<div class="btnrow" style="margin:0 0 8px">' +
      '<button class="btn sm primary" id="btnImage">' + A.T('image') + '</button>' +
      '<button class="btn sm" id="btnExcel">' + A.T('excel') + '</button>' +
      '<button class="btn sm ghost" id="btnAddRow">' + A.T('navAdd') + '</button>' +
      '<button class="btn sm ghost" id="btnKpi">' + A.T('kpiCols') + '</button>' +
      '</div>' + table(d) + '</div>';
  };

  /* ---------- settings sheet ---------- */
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

  /* ---------- demo data (7 fake teams, never touches real rows) ---------- */
  var DEMO = [
    ['Upper Egypt', 'Ahmed Saber', ['Mohamed Sayed', 'Hassan Ali', 'Abdelrahman Maher', 'Ayman Khaled', 'Sherif Nabil']],
    ['Upper Egypt', 'Mahmoud Fathy', ['Walid Samir', 'Amir Gamal', 'Tamer Rashad', 'Sameh Fawzy']],
    ['Upper Egypt', 'Omar Refaat', ['Ziad Mounir', 'Islam Hamdy', 'Mostafa Adham', 'Ramy Fouad', 'Hany Ezzat', 'Kareem Nabil']],
    ['Giza', 'Mostafa Gaber', ['Ahmed Lotfy', 'Youssef Ashraf', 'Mahmoud Selim', 'Eslam Tarek']],
    ['Giza', 'Ibrahim Adel', ['Omar Hany', 'Tarek Magdy', 'Bassem Nabil', 'Fady Samir', 'Aly Hassan']],
    ['Greater Cairo', 'Karim Abdallah', ['Mohamed Fathy', 'Sherif Adel', 'Amr Sobhy', 'Hesham Kamal']],
    ['Delta', 'Amr Elshrief', ['Ahmed Zakaria', 'Wael Gamal', 'Nader Ashraf', 'Sayed Ibrahim', 'Hamza Ali']]
  ];

  window.makeDemo = function () {
    var S = A.S, seed = 11;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    var rows = [], today = A.todayISO();
    DEMO.forEach(function (tm, ti) {
      var area = tm[0], tl = tm[1], staff = tm[2];
      for (var dd = 4; dd >= 0; dd--) {
        var date = A.addDays(today, -dd);
        staff.forEach(function (emp, ei) {
          var n = 2 + Math.floor(rnd() * 8);
          var visit = rnd() > 0.45;
          rows.push({
            id: 'd' + ti + '_' + ei + '_' + dd, d: date, area: area, tl: tl, team: tl, emp: emp,
            hrid: 'HR' + (1100 + ti * 10 + ei), n: n,
            rev: Math.round(n * (620 + Math.floor(rnd() * 9) * 95)),
            pos: Math.floor(rnd() * 3), leads: Math.floor(rnd() * 3),
            src: visit ? 'Visit' : 'Branch', note: '', up: '', demo: true
          });
        });
      }
    });
    S.rows = S.rows.filter(function (r) { return !r.demo; }).concat(rows);
    S.demo = true;
    S.date = today;
    S.f = { src: '', area: '', tl: '', team: '' };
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
    var fs = document.getElementById('fSrc');
    if (fs) fs.onchange = function () { S.f.src = this.value; S.f.tl = ''; A.render(); };
    var ft2 = document.getElementById('fTeam');
    if (ft2) ft2.onchange = function () { S.f.team = this.value; A.render(); };
    var tc = document.querySelectorAll('[data-team]');
    for (var q = 0; q < tc.length; q++) {
      tc[q].onclick = function () { S.f.team = this.getAttribute('data-team'); A.render(); };
    }
    var bk = document.getElementById('btnKpi');
    if (bk) bk.onclick = function () { S.showKpi = !S.showKpi; A.save(); A.render(); };
    var fa = document.getElementById('fArea');
    if (fa) fa.onchange = function () { S.f.area = this.value; S.f.tl = ''; A.render(); };
    var ft = document.getElementById('fTl');
    if (ft) ft.onchange = function () { S.f.tl = this.value; A.render(); };

    var ars = document.querySelectorAll('[data-area]');
    for (var a = 0; a < ars.length; a++) {
      ars[a].onclick = function () { S.f.area = this.getAttribute('data-area'); S.f.tl = ''; A.render(); };
    }
    var tls = document.querySelectorAll('[data-tl]');
    for (var t = 0; t < tls.length; t++) {
      tls[t].onclick = function () { S.f.tl = this.getAttribute('data-tl'); A.render(); };
    }
    var bi = document.getElementById('btnImage');
    if (bi) bi.onclick = function () { if (window.makeImage) window.makeImage(); else A.toast(A.T('sharing')); };
    var bx = document.getElementById('btnExcel');
    if (bx) bx.onclick = function () { if (window.exportExcel) window.exportExcel(); else A.toast(A.T('excel')); };
    var ba = document.getElementById('btnAddRow');
    if (ba) ba.onclick = function () { A.go('add'); };

    var bar = document.getElementById('backbar');
    if (S.f.area || S.f.tl || S.f.team) {
      bar.hidden = false;
      document.getElementById('crumb').textContent = (S.f.area || S.f.team) + (S.f.tl ? ' › ' + S.f.tl : '');
      document.getElementById('btnBack').onclick = function () {
        if (S.f.tl) S.f.tl = '';
        else if (S.f.area) S.f.area = '';
        else S.f.team = '';
        A.render();
      };
    }
  };
})();
