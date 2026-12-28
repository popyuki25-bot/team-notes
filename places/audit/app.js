/* واجهة الصفحة */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var T = function (ar, en) { return window.I18N ? I18N.t(ar, en) : ar; };
  var isEN = function () { return window.I18N && I18N.lang === 'en'; };
  var V = function (s) { return window.I18N ? I18N.v(s) : s; };

  var state = {
    visits: [], attendance: [], regions: [], dates: [],
    region: 'all', from: '', to: '', hc: null, tl: 'all', area: 'all',
    threshold: 150, thresholdWide: 250, locIndex: null, entities: null, fileName: '', sheetInfo: '', mode: 'visits', model: null, showAll: false, hoursAll: false, govAll: false, plan: []
  };

  /* ---------- أدوات ---------- */
  function num(n) {
    if (n == null || n === '' || !isFinite(n)) return '—';
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function toast(msg, isErr) {
    var t = $('toast');
    t.textContent = msg;
    t.className = 'toast' + (isErr ? ' err' : '');
    t.hidden = false;
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.hidden = true; }, isErr ? 6000 : 3200);
  }
  function regionLabel(r) {
    var map = { 'Upper Egypt': 'صعيد مصر', 'Greater Cairo': 'القاهرة الكبرى', 'Delta': 'الدلتا', 'Canal': 'القناة', 'Giza': 'الجيزة', 'Cairo': 'القاهرة', 'Alexandria': 'الإسكندرية' };
    if (isEN()) return r;
    return map[r] || r;
  }
  function allRegions() { return T('كل المناطق', 'All regions'); }
  function scopeTxt() {
    var parts = [];
    if (state.tl && state.tl !== 'all') parts.push(T('تيم ليدر: ', 'TL: ') + state.tl);
    if (state.area && state.area !== 'all') parts.push(T('أريا: ', 'Area: ') + state.area);
    return parts.join(' · ');
  }
  function periodTxt() {
    if (state.from && state.to && state.from === state.to) return state.from;
    if (state.from && state.to) return state.from + ' → ' + state.to;
    return state.from || state.to || T('كل الفترة', 'All dates');
  }

  /* ---------- الثيم ---------- */
  function applyTheme(dark) {
    document.body.classList.toggle('dark', !!dark);
    try { localStorage.setItem('aman-theme', dark ? 'dark' : 'light'); } catch (e) { }
  }
  (function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem('aman-theme'); } catch (e) { }
    if (!saved) saved = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    applyTheme(saved === 'dark');
  })();
  $('themeBtn').addEventListener('click', function () {
    applyTheme(!document.body.classList.contains('dark'));
    if (state.model) renderCharts();
  });

  /* ---------- اللغة ---------- */
  $('langBtn').addEventListener('click', function () {
    if (!window.I18N) return;
    I18N.set(I18N.lang === 'en' ? 'ar' : 'en');
  });
  document.addEventListener('aman-lang', function () {
    if (state.model) { renderRegions(); render(); }
    else { $('hdrSub').textContent = T('ارفع شيت النظام لتحصل على الأرقام والرسوم', 'Upload the system sheet to get the numbers and charts'); }
  });

  /* ---------- قراءة الملف ---------- */
  function findSheet(wb, needles) {
    var names = wb.SheetNames;
    for (var i = 0; i < names.length; i++) {
      var n = names[i].replace(/\s+/g, ' ');
      for (var j = 0; j < needles.length; j++) if (n.indexOf(needles[j]) > -1) return names[i];
    }
    return null;
  }

  function rowsAndLinks(ws) {
    var rows = XLSX.utils.sheet_to_json(ws, { defval: null, raw: true });
    var links = [];
    if (ws['!ref']) {
      var range = XLSX.utils.decode_range(ws['!ref']);
      for (var r = range.s.r + 1; r <= range.e.r; r++) {
        var found = null;
        for (var c = range.s.c; c <= range.e.c; c++) {
          var cell = ws[XLSX.utils.encode_cell({ r: r, c: c })];
          if (cell && cell.l && cell.l.Target && /maps|goo\.gl|geo:/i.test(cell.l.Target)) { found = cell.l.Target; break; }
        }
        links.push(found);
      }
    }
    return { rows: rows, links: links };
  }

  function loadEntities() {
    if (state.entities || state.entities === false) return Promise.resolve(state.entities);
    return fetch('../app/entities-coords.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (raw) {
        state.entities = raw ? Core.buildEntityIndex(raw) : false;
        return state.entities;
      })
      .catch(function () { state.entities = false; return false; });
  }

  function loadIndex() {
    if (state.locIndex || state.locIndex === false) return Promise.resolve(state.locIndex);
    return fetch('loc-index.json', { cache: 'force-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (raw) {
        state.locIndex = raw && raw.length ? Core.buildLocIndex(raw) : false;
        return state.locIndex;
      })
      .catch(function () { state.locIndex = false; return false; });
  }

  function handleFile(file) {
    if (!file) return;
    $('upNote').textContent = T('بيقرأ الملف…', 'Reading file…');
    var reader = new FileReader();
    reader.onload = function (e) {
      try {
        var wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array', cellDates: true });
        var vName = findSheet(wb, ['الزيارات', 'زيار']);
        var aName = findSheet(wb, ['الحضور', 'انصراف']);
        if (!vName && !aName) throw new Error(T('مفيش شيت «الزيارات» ولا «الحضور والانصراف» في الملف', 'This file has no "Visits" or "Attendance" sheet'));
        var pName = findSheet(wb, ['الخطة', 'خطه', 'خطة']);
        var vv = vName ? rowsAndLinks(wb.Sheets[vName]) : { rows: [], links: [] };
        var aa = aName ? rowsAndLinks(wb.Sheets[aName]) : { rows: [] };
        var pp = pName ? rowsAndLinks(wb.Sheets[pName]) : { rows: [], links: [] };
        state.visits = Core.toVisits(vv.rows, vv.links);
        state.attendance = Core.toAttendance(aa.rows);
        state.plan = Core.toPlan(pp.rows, pp.links);
        if (!state.visits.length && !state.attendance.length) throw new Error(T('الشيتات موجودة بس مفيش صفوف بيانات', 'The sheets are there but have no data rows'));
        state.fileName = file.name;
        var regs = {}, dts = {};
        state.visits.concat(state.attendance).forEach(function (x) {
          if (x.region) regs[x.region] = 1;
          if (x.date) dts[x.date] = 1;
        });
        state.regions = Object.keys(regs).sort();
        state.dates = Object.keys(dts).sort();
        state.region = 'all';
        state.from = state.dates[0] || '';
        state.to = state.dates[state.dates.length - 1] || '';
        $('upNote').textContent = 'xlsx / xls / csv';
        Promise.all([loadIndex(), loadEntities()]).then(function () { showReport(); });
      } catch (err) {
        $('upNote').textContent = 'xlsx / xls / csv';
        toast(err.message || T('تعذر قراءة الملف', 'Could not read the file'), true);
      }
    };
    reader.onerror = function () { toast(T('تعذر قراءة الملف من الجهاز', 'Could not read the file from this device'), true); };
    reader.readAsArrayBuffer(file);
  }

  $('pickBtn').addEventListener('click', function () { $('fileInput').click(); });
  $('fileInput').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    handleFile(f);
    e.target.value = '';
  });

  /* ---------- العرض ---------- */
  function showReport() {
    $('uploadBox').hidden = true;
    $('empty').hidden = true;
    $('filters').hidden = false;
    $('report').hidden = false;
    $('hdrSub').textContent = periodTxt() + ' · ' + (state.region === 'all' ? allRegions() : regionLabel(state.region));
    renderRegions();
    renderScopeChips();
    render();
  }

  function renderRegions() {
    var box = $('regionChips');
    box.innerHTML = '';
    var items = [{ k: 'all', t: T('الكل', 'All') }].concat(state.regions.map(function (r) { return { k: r, t: regionLabel(r) }; }));
    items.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (state.region === it.k ? ' on' : '');
      b.textContent = it.t;
      b.dataset.k = it.k;
      b.addEventListener('click', function () {
        state.region = it.k;
        renderRegions();
        render();
      });
      box.appendChild(b);
    });
    $('fromDate').value = state.from;
    $('toDate').value = state.to;
    $('fromDate').min = state.dates[0] || '';
    $('fromDate').max = state.dates[state.dates.length - 1] || '';
    $('toDate').min = state.dates[0] || '';
    $('toDate').max = state.dates[state.dates.length - 1] || '';
  }

  ['fromDate', 'toDate'].forEach(function (id) {
    $(id).addEventListener('change', function () {
      state.from = $('fromDate').value || '';
      state.to = $('toDate').value || '';
      render();
    });
  });
  $('resetDates').addEventListener('click', function () {
    state.from = state.dates[0] || '';
    state.to = state.dates[state.dates.length - 1] || '';
    $('fromDate').value = state.from;
    $('toDate').value = state.to;
    render();
  });
  $('thrInput').addEventListener('change', function () {
    var v = parseInt($('thrInput').value, 10);
    if (!isFinite(v) || v < 10 || v > 5000) { $('thrInput').value = state.threshold; return; }
    state.threshold = v;
    $('thrLabel').textContent = String(v);
    try { localStorage.setItem('aman-threshold', String(v)); } catch (e) { }
    if (state.model) render();
  });
  (function initThreshold() {
    var saved = null;
    try { saved = parseInt(localStorage.getItem('aman-threshold'), 10); } catch (e) { }
    if (isFinite(saved) && saved >= 10) { state.threshold = saved; $('thrInput').value = saved; $('thrLabel').textContent = String(saved); }
  })();
  /* نطاق المرجع التقريبي (مركز قرية/حي) — إعداد ظاهر ومعدّل زي سماحية 150 */
  if ($('thrWideInput')) {
    $('thrWideInput').addEventListener('change', function () {
      var v = parseInt($('thrWideInput').value, 10);
      if (!isFinite(v) || v < 10 || v > 20000) { $('thrWideInput').value = state.thresholdWide; return; }
      state.thresholdWide = v;
      if ($('thrWideLabel')) $('thrWideLabel').textContent = String(v);
      try { localStorage.setItem('aman-threshold-wide', String(v)); } catch (e) { }
      if (state.model) render();
    });
    (function () {
      var saved = null;
      try { saved = parseInt(localStorage.getItem('aman-threshold-wide'), 10); } catch (e) { }
      if (isFinite(saved) && saved >= 10) { state.thresholdWide = saved; $('thrWideInput').value = saved; if ($('thrWideLabel')) $('thrWideLabel').textContent = String(saved); }
    })();
  }

  var KC = { 'c-navy': '#0b2545', 'c-petrol': '#0e6b7a', 'c-green': '#2f9e6b', 'c-orange': '#f5821f', 'c-sky': '#38b6e8', 'c-burg': '#7b2233' };
  function kpiCard(cls, icon, title, value, sub, pct) {
    var col = KC[cls] || '#0e6b7a';
    var bar = (pct == null || !isFinite(pct)) ? '' :
      '<span class="kpi-bar"><i style="width:' + Math.max(2, Math.min(100, pct)) + '%;background:' + col + '"></i></span>';
    return '<div class="kpi"><div class="kpi-ic ' + cls + '">' + icon + '</div><div class="kpi-b"><span class="kpi-t">' + title + '</span><span class="kpi-v">' + value + '</span><span class="kpi-s">' + (sub || '') + '</span>' + bar + '</div></div>';
  }
  function pctOf(a, b) { return b ? Math.round((a / b) * 100) : null; }
  function confTxt(c) {
    if (c === 'both') return T('مرجع 150م + تقديري', '150 m + estimated');
    if (c === 'narrow') return T('مرجع 150م', '150 m reference');
    if (c === 'wide') return T('تقديري بس', 'Estimated only');
    if (c === 'precise') return T('مرجع محدد', 'Precise');
    if (c === 'system') return T('مسافة النظام', 'System distance');
    if (c === 'directory') return T('دليل الأماكن', 'Places directory');
    if (c === 'estimated') return T('تقديري', 'Estimated');
    if (c === 'plan') return T('إحداثيات الخطة', 'Plan coordinates');
    return T('غير محدد', 'Not set');
  }
  function pctTxt(v) { return v == null ? '—' : (v % 1 === 0 ? v : v.toFixed(1)) + '%'; }
  var IC = {
    cal: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 11h18"/></svg>',
    ok: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    pen: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20h4l10-10-4-4L4 16v4z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    out: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M9 8l-4 4 4 4"/><path d="M5 12h9"/></svg>',
    sun: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/></svg>',
    moon: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.6 6.6 0 0 0 9.8 9.8z"/></svg>'
  };

  function render() {
    var m = Core.analyze(state.visits, state.attendance, {
      region: state.region, from: state.from, to: state.to,
      threshold: state.threshold, thresholdWide: state.thresholdWide, locIndex: state.locIndex || null, plan: state.plan || [], entities: state.entities || null,
      hc: state.hc || null, tl: state.tl || 'all', area: state.area || 'all'
    });
    state.model = m;
    $('hdrSub').textContent = periodTxt() + ' · ' + (state.region === 'all' ? allRegions() : regionLabel(state.region));

    /* كروت */
    var k = m.kpi;
    var PCT_T = T('% من الإجمالي', '% of total');
    var PCT_R = T('% من السجلات', '% of records');
    var HRS = T('ساعة', 'hours');
    var avgTxt = k.avgDur == null ? '—' : Core.fmtDuration(k.avgDur);
    var html = '';
    html += kpiCard('c-petrol', IC.cal, T('إجمالي الزيارات', 'Total visits'), num(k.visits), k.completed + ' ' + T('مكتملة', 'completed'), 100);
    html += kpiCard('c-green', IC.ok, T('زيارات مكتملة', 'Completed visits'), num(k.completed), pctOf(k.completed, k.visits) + PCT_T, pctOf(k.completed, k.visits));
    html += kpiCard('c-orange', IC.pen, T('مسودات', 'Drafts'), num(k.drafts), pctOf(k.drafts, k.visits) + PCT_T, pctOf(k.drafts, k.visits));
    html += kpiCard('c-sky', IC.clock, T('زيارات في الموعد', 'Visits on time'), num(k.onTime), pctOf(k.onTime, k.visits) + PCT_T, pctOf(k.onTime, k.visits));
    html += kpiCard('c-burg', IC.out, T('زيارات خارج الموعد', 'Visits late'), num(k.late), pctOf(k.late, k.visits) + PCT_T, pctOf(k.late, k.visits));
    html += kpiCard('c-navy', IC.cal, T('سجلات الحضور', 'Attendance records'), num(k.att), T('سجل حضور', 'check-ins'), 100);
    html += kpiCard('c-green', IC.ok, T('سجّلوا انصراف', 'Checked out'), num(k.checkouts), pctOf(k.checkouts, k.att) + PCT_R, pctOf(k.checkouts, k.att));
    html += kpiCard('c-orange', IC.pen, T('حضروا بدون انصراف', 'No check-out'), num(k.missingCheckout), pctOf(k.missingCheckout, k.att) + PCT_R, pctOf(k.missingCheckout, k.att));
    html += kpiCard('c-petrol', IC.clock, T('متوسط مدة اليوم', 'Average day'), avgTxt, HRS + ' · ' + k.durCount + ' ' + T('سجل فيه انصراف', 'records with a check-out'), null);
    html += kpiCard('c-sky', IC.sun, T('أبكر حضور', 'Earliest check-in'), k.earliest ? Core.fmtTime(k.earliest.min) : '—', k.earliest ? k.earliest.name.split(' ').slice(0, 2).join(' ') : '—', null);
    html += kpiCard('c-burg', IC.moon, T('أطول يوم', 'Longest day'), k.longest ? Core.fmtDuration(k.longest.min) : '—', k.longest ? HRS + ' · ' + k.longest.name.split(' ').slice(0, 2).join(' ') : '—', null);
    var t3 = m.totals;
    html += kpiCard('c-green', IC.ok, T('التزام المرجع المؤكد · ' + m.threshold + ' متر', 'Confirmed-reference match · ' + m.threshold + ' m'), pctTxt(t3.pctC),
      num(t3.matchC) + T(' من ', ' of ') + num(t3.matchC + t3.mismatchC) + T(' زيارة بمرجع مؤكد', ' visits with a confirmed reference'), t3.pctC);
    html += kpiCard('c-sky', IC.clock, T('التزام المرجع التقريبي · ' + m.thresholdWide + ' متر', 'Approximate-reference match · ' + m.thresholdWide + ' m'), pctTxt(t3.pctL),
      num(t3.matchL) + T(' من ', ' of ') + num(t3.matchL + t3.mismatchL) + T(' زيارة بمرجع تقريبي', ' visits with an approximate reference'), t3.pctL);
    html += kpiCard('c-burg', IC.out, T('مراجع غير محددة (بيانات ناقصة)', 'Unspecified references (missing data)'), num(t3.unverified),
      T('زيارة مرجعها «غير محدد» — من غير حكم', 'visits whose reference is “not set” — no verdict'), null);
    $('kpis').innerHTML = html;

    /* جدول الالتزام */
    var lc = $('locList');
    lc.innerHTML = '';
    m.compliance.forEach(function (c) {
      var el = document.createElement('div');
      el.className = 'loc-item';
      el.innerHTML = '<div class="loc-main"><div class="loc-name">' + esc(c.name) + '</div>' +
        '<div class="loc-meta">' + T('زيارات', 'Visits') + ' <b>' + num(c.visits) + '</b> · ' +
        T('مرجع 150م', '150 m ref') + ' <b>' + num(c.matchC) + '</b>/<b>' + num(c.matchC + c.mismatchC) + '</b> · ' +
        T('تقديري', 'Estimated') + ' <b>' + num(c.matchL) + '</b>/<b>' + num(c.matchL + c.mismatchL) + '</b> · ' +
        T('ناقص', 'Missing') + ' <b>' + num(c.missing) + '</b> · ' + T('المرجع: ', 'Reference: ') + '<b>' + confTxt(c.conf) + '</b></div></div>' +
        '<div class="loc-end">' +
        '<span class="pill b-' + c.band + '">' + pctTxt(c.pctC) + ' <small>' + T('150م', '150 m') + '</small></span>' +
        '<span class="pill pill-mix">' + pctTxt(c.pctL) + ' <small>' + T('تقريبي', 'approx.') + '</small></span>' +
        '<span class="verdict v-' + c.band + '">' + T(c.verdict) + '</span></div>';
      lc.appendChild(el);
    });
    if (!m.compliance.length) lc.innerHTML = '<p class="hint">' + T('مفيش زيارات في الفلتر الحالي', 'No visits in this filter') + '</p>';

    /* جدول المندوبين */
    var pb = $('peopleTbl').querySelector('tbody');
    pb.innerHTML = '';
    m.people.forEach(function (p) {
      var tr = document.createElement('tr');
      var denC = p.matchC + p.mismatchC, denL = p.matchL + p.mismatchL, denA = denC + denL;
      var pc = denC ? Math.round((p.matchC / denC) * 1000) / 10 : null;
      var pa = denL ? Math.round((p.matchL / denL) * 1000) / 10 : null;
      var cf = (denC && denL) ? 'both' : denC ? 'narrow' : denL ? 'wide' : 'none';
      tr.innerHTML = '<td>' + esc(p.name) + '</td><td>' + esc(regionLabel(p.region) || '—') + '</td>' +
        '<td>' + num(p.visits) + '</td><td>' + num(p.completed) + '</td><td>' + num(p.drafts) + '</td><td>' + num(p.onTime) + '</td>' +
        '<td>' + num(p.att) + '</td><td>' + num(p.checkouts) + '</td>' +
        '<td>' + (p.avgDur == null ? '—' : Core.fmtDuration(p.avgDur)) + '</td><td>' + (p.earliestTxt || '—') + '</td>' +
        '<td><span class="cf cf-' + cf + '">' + confTxt(cf) + '</span></td>' +
        '<td>' + pctTxt(pc) + '</td><td>' + pctTxt(pa) + '</td>';
      pb.appendChild(tr);
    });
    if (!m.people.length) pb.innerHTML = '<tr><td colspan="13">' + T('مفيش بيانات', 'No data') + '</td></tr>';

    /* التغطية */
    var cov = m.coverage || { total: 0, covered: 0, noVisit: [], unmatched: [], all: [], missingDays: 0, plannedDays: 0, statusRows: 0, statusNoVisit: 0, pct: null };
    var noPct = cov.total ? Math.round((cov.noVisit.length / cov.total) * 1000) / 10 : null;
    var ch = '';
    ch += kpiCard('c-orange', IC.pen, T('ماعندهمش زيارات', 'No visits') + ' · ' + T('خطة ', 'plan ') + periodTxt(), num(cov.noVisit.length),
      T('من ', 'of ') + num(cov.total) + T(' مخطَّطين في الفترة', ' planned in this period'), noPct);
    ch += kpiCard('c-green', IC.ok, T('غطّوا الفترة', 'Covered'), num(cov.covered),
      T('نسبة التغطية ', 'Coverage ') + pctTxt(cov.pct), cov.pct);
    ch += kpiCard('c-sky', IC.clock, T('أيام مخطَّطة بدون زيارة', 'Planned days without a visit'), num(cov.missingDays),
      T('من ', 'of ') + num(cov.plannedDays) + T(' يوم مخطَّط', ' planned days'), cov.plannedDays ? Math.round((cov.missingDays / cov.plannedDays) * 1000) / 10 : null);
    ch += kpiCard('c-burg', IC.out, T('«تمت الزيارة» بدون زيارة', 'Marked visited, no visit'), num(cov.statusNoVisit),
      T('حالتهم في الخطة «تمت الزيارة» ومفيش لهم زيارة في الفترة', 'Plan says visited, no visit in this period'), null);
    ch += kpiCard('c-navy', IC.cal, T('محتاجين مطابقة يدوية', 'Need manual match'), num(cov.unmatched.length),
      T('مش محسوبين «ماعملش زيارة»', 'Never counted as "no visit"'), null);
    $('covKpis').innerHTML = ch;

    var cb = $('covTbl').querySelector('tbody');
    cb.innerHTML = '';
    cov.noVisit.forEach(function (c) {
      var tr = document.createElement('tr');
      var sub = (c.missingDays > 0 && c.visits > 0)
        ? '<div class="cov-sub">' + T('أيام من غير زيارة: ', 'Days without a visit: ') + num(c.missingDays) + '</div>' : '';
      tr.innerHTML = '<td>' + esc(c.name) + sub + '</td>' +
        '<td>' + esc(V(c.gov) || '—') + '</td>' +
        '<td>' + num(c.plannedDays) + '</td>' +
        '<td>' + num(c.visits) + '</td>' +
        '<td>' + (c.lastDate ? esc(c.lastDate) : '<span class="muted">' + T('مفيش', 'None') + '</span>') + '</td>';
      cb.appendChild(tr);
    });
    if (!cov.noVisit.length) cb.innerHTML = '<tr><td colspan="5">' + T('كل اللي في الخطة عملوا زيارات في كل أيامهم المخطَّطة', 'Everyone planned had visits on every planned day') + '</td></tr>';

    $('covHint').innerHTML = T(
      'الخطة بتتفلتر بنفس فلتر الزيارات (نفس الفترة ونفس المنطقة)، والمقارنة يوم بيوم: مندوب مخطَّط يوم 15 وماعملش زيارة يوم 15 بيتحسب حتى لو عمل زيارة يوم 16. المطابقة برقم الموظف الأول، وبعدين بالاسم المطبّع (أول اسمين + آخر اسم + نسبة تشابه). أي اسم تشابهه أقل من 88% بيروح قسم المطابقة اليدوية ومابيتحسبش «ماعملش زيارة». وعمود «الحالة» في الخطة بيتستخدم كمرجع تاني: صفوف مكتوب فيها «تمت الزيارة» ومفيش لها زيارة بتظهر في الكارت الأحمر.',
      'The plan is filtered with the same filter as visits (same period, same region), and compared day by day: a rep planned on the 15th with no visit on the 15th counts, even if they visited on the 16th. Matching uses employee ID first, then the normalized name (first two names plus the last, with a similarity score). Any name under 88% similarity goes to the manual matching list and is never counted as "no visit". The plan status column is used as a second reference: rows marked "visited" with no matching visit show in the red card.'
    ) + ' ' + T('في الفلتر الحالي: ', 'In this filter: ') + num(cov.total) + T(' مخطَّط · ', ' planned · ') + num(cov.covered) + T(' عندهم زيارات · ', ' have visits · ') + num(cov.noVisit.length) + T(' عندهم أيام ناقصة · ', ' have missing days · ') + num(cov.statusNoVisit) + T(' حالتهم «تمت الزيارة» بدون زيارة · ', ' marked visited with no visit · ') + num(cov.unmatched.length) + T(' محتاجين مطابقة.', ' need matching.');

    $('covUnmCard').hidden = !cov.unmatched.length;
    $('covUnmSub').textContent = cov.unmatched.length + T(' اسم في الخطة ملوش مطابقة مؤكدة مع أي مندوب في الزيارات', ' plan names without a confident match to any rep in the visits');
    var ul = $('covUnmList');
    ul.innerHTML = '';
    cov.unmatched.forEach(function (u) {
      var el = document.createElement('div');
      el.className = 'cov-unm';
      var best = u.bestName ? esc(u.bestName) : T('مفيش مرشح', 'No candidate');
      var pctv = Math.round((u.bestScore || 0) * 100);
      el.innerHTML = '<div><div class="n">' + esc(u.name) + '</div><div class="s">' +
        T('أقرب مرشح: ', 'Closest: ') + best + ' · ' + T('تشابه ', 'similarity ') + pctv + '%</div></div>' +
        '<span class="cf cf-none">' + T('مطابقة يدوية', 'Manual') + '</span>';
      ul.appendChild(el);
    });

    /* ملاحظة المصدر */
    var tt = m.totals;
    $('locHint').innerHTML = T(
      'المسافة بتتحسب بالأولوية: (1) إحداثيات الجهة المخططة من الشيت، (2) ملف إحداثيات الجهات، (3) عمود «بعد موقع الانتهاء (متر)» من النظام، (4) دليل الأماكن. ',
      'Distance is resolved in this order: (1) planned-entity coordinates from the sheet, (2) the entity coordinates file, (3) the system\u2019s “distance from end location (m)” column, (4) the places directory. '
    ) +
      T('قاعدة السماحية: المرجع المحدد (إحداثي جهة معروفة) ومسافة النظام ودليل الأماكن بيتقاسوا على ', 'Tolerance rule: a precise reference (a known entity point), the system distance and the places directory are all tested at ') + '<b>' + m.threshold + T(' متر', ' m') + '</b>' +
      T('. المرجع التقريبي (مركز قرية/مدينة/حي) بيتقاس على ', '. An approximate reference (a village/city/district centroid) is tested at ') + '<b>' + num(m.thresholdWide) + T(' متر', ' m') + '</b>' + T('، لأن المرجع نفسه مش دقيق فمش عدل نحاسب المندوب على ' + m.threshold + ' متر.', ', because the reference itself is not precise, so the rep is not held to ' + m.threshold + ' m on it.') +
      T(' الجهات اللي في الملف بدرجة «غير محدد» بتتحسب «مش متحقق» وبيانات ناقصة، مش حكم.', ' Entities marked “not set” in the file count as unverified and missing data, never a verdict.') + '<br>' +
      T('في الفلتر الحالي: ', 'In this filter: ') + num(tt.match) + T(' مطابق · ', ' match · ') + num(tt.mismatch) + T(' مش مطابق · ', ' mismatch · ') + num(tt.review) + T(' مراجعة · ', ' review · ') + num(tt.missing) + T(' بيانات ناقصة. ', ' missing. ') +
      T('مراجع مؤكدة: ', 'Confirmed references: ') + num(tt.matchC) + T(' مطابق · ', ' match · ') + num(tt.mismatchC) + T(' مش مطابق. مراجع تقريبية: ', ' mismatch. Approximate references: ') + num(tt.matchL) + T(' مطابق · ', ' match · ') + num(tt.mismatchL) + T(' مش مطابق. غير محددة: ', ' mismatch. Unspecified: ') + num(tt.unverified) + T(' زيارة. ', ' visits. ') +
      T('الأرقام مفصولة: التزام المرجع المؤكد = مطابق ÷ (مطابق + مش مطابق) على المراجع المؤكدة بس. التزام المرجع التقريبي = نفس الحسبة على المراجع التقريبية بس. المراجع «غير المحددة» مالهاش حكم وبتتحسب بيانات ناقصة. الزيارات اللي عدّت مطابقة بمرجع تقريبي وهي أبعد من ', 'The numbers are kept apart: confirmed-reference match = matches / (matches + mismatches) over confirmed references only. Approximate-reference match = the same over approximate references only. “Unspecified” references carry no verdict and count as missing data. Visits matched on an approximate reference while farther than ') + num(m.threshold) + T(' متر بتظهر في ليستة المراجعة البشرية تحت.', ' m are listed for human review below.') + '<br>' +
      T('إحداثيات فعلية: ', 'Actual coordinates: ') + '<b>' + num(tt.withCoord) + '</b> ' + T('زيارة · إحداثيات مخططة: ', 'visits · planned coordinates: ') + '<b>' + num(tt.withPlan) + '</b> ' + T('زيارة · ', 'visits · ') +
      T('اتحسبت من الخطة: ', 'from the plan sheet: ') + '<b>' + num(tt.srcPlan) + '</b> · ' + T('من ملف الجهات: ', 'from the entity file: ') + '<b>' + num(tt.srcEntity) + '</b> · ' + T('من النظام: ', 'from the system: ') + '<b>' + num(tt.srcSystem) + '</b> · ' + T('من دليل الأماكن: ', 'from the places directory: ') + '<b>' + num(tt.srcDir) + '</b>' +
      (tt.unverified ? T(' · جهات غير محددة (مش متحقق): ', ' · unverified entities: ') + '<b>' + num(tt.unverified) + '</b>' : '');

    /* زيارات محتاجة مراجعة بشرية */
    var rv = (m.reviewList || []).slice().sort(function (a, b) { return (b.meters || 0) - (a.meters || 0); });
    $('revCard').hidden = !rv.length;
    if (rv.length) {
      $('revSub').textContent = num(rv.length) + T(' زيارة عدّت مطابقة بمرجع تقريبي (' + m.threshold + '–' + m.thresholdWide + ' متر) — محتاجة مراجعة بشرية', ' visits matched on an approximate reference (' + m.threshold + '–' + m.thresholdWide + ' m) — needs human review');
      var rb = $('revTbl').querySelector('tbody');
      rb.innerHTML = '';
      rv.forEach(function (r) {
        var tr = document.createElement('tr');
        tr.innerHTML = '<td>' + esc(r.name) + '</td><td>' + esc(r.entity || '—') + '</td><td>' + esc(r.gov || '—') + '</td>' +
          '<td>' + num(Math.round(r.meters)) + T(' م', ' m') + '<small class="muted"> · ' + T('سماحية ', 'radius ') + num(Math.round(r.radius)) + T(' م', ' m') + '</small></td>' +
          '<td>' + esc(r.date ? (r.date.slice(8, 10) + '-' + r.date.slice(5, 7)) : '—') + '</td>';
        rb.appendChild(tr);
      });
    }

    renderReport(m);

    $('fileName').textContent = state.fileName;
    $('runAt').textContent = new Date().toLocaleString(isEN() ? 'en-GB' : 'ar-EG-u-nu-latn', { hour12: false });
    $('fMeta').textContent = T('الفلتر: ', 'Filter: ') + (state.region === 'all' ? allRegions() : regionLabel(state.region)) + ' · ' + periodTxt() + ' · ' + num(k.visits) + T(' زيارة و', ' visits and ') + num(k.att) + T(' سجل حضور', ' attendance records');

    renderScopeTables(m);
    renderCharts();
  }

  /* ---------- التيم ليدر / الأريا ---------- */
  function scopeChips(kind) {
    var box = $(kind === 'tl' ? 'tlChips' : 'areaChips');
    if (!box) return;
    var hc = state.hc;
    var list = hc ? (kind === 'tl' ? hc.tls : hc.areas) : [];
    var cur = kind === 'tl' ? state.tl : state.area;
    box.innerHTML = '';
    var items = [{ k: 'all', t: T('الكل', 'All') }];
    list.forEach(function (v) { items.push({ k: v, t: v }); });
    items.push({ k: 'غير محدد', t: T('غير محدد', 'Not set') });
    items.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (cur === it.k ? ' on' : '');
      b.textContent = it.t;
      b.addEventListener('click', function () {
        if (kind === 'tl') state.tl = it.k; else state.area = it.k;
        renderScopeChips();
        render();
      });
      box.appendChild(b);
    });
    box.scrollLeft = 0;
  }
  function renderScopeChips() {
    var has = !!state.hc;
    if ($('tlRow')) $('tlRow').hidden = false;
    if ($('areaRow')) $('areaRow').hidden = false;
    scopeChips('tl'); scopeChips('area');
    if ($('hcNote')) {
      $('hcNote').textContent = has
        ? T('الـHC محمّل: ' + state.hc.total + ' موظف (Upper Egypt فقط) — ' + (state.hc.tlCount || 0) + ' تيم ليدر + ' + (state.hc.repCount || 0) + ' مندوب' + (state.hc.skippedRegion ? ' · اتجاهل ' + state.hc.skippedRegion + ' صف برّه الصعيد' : ''),
            'HC loaded: ' + state.hc.total + ' employees (Upper Egypt only) — ' + (state.hc.tlCount || 0) + ' team leaders + ' + (state.hc.repCount || 0) + ' reps' + (state.hc.skippedRegion ? ' · skipped ' + state.hc.skippedRegion + ' rows outside Upper Egypt' : ''))
        : T('من غير الـHC: التيم ليدر والأريا بيتعرضوا «غير محدد».', 'Without the HC file, team leader and area show as "not set".');
    }
  }
  function scopeRow(o, kind) {
    var mp = (o.match + o.mismatch) ? Math.round((o.match / (o.match + o.mismatch)) * 1000) / 10 : null;
    var tr = document.createElement('tr');
    var cur = kind === 'tl' ? state.tl : state.area;
    if (cur === o.key) tr.className = 'on';
    tr.innerHTML = '<td>' + esc(o.key) + '</td><td>' + num(o.peopleCount) + '</td><td>' + num(o.ownVisits) + '</td><td>' + num(o.teamVisits) +
      '</td><td>' + num(o.visits) + '</td><td>' + num(o.att) + '</td><td>' + num(o.complete) + '</td><td>' + num(o.open) +
      '</td><td>' + (o.avgDur == null ? '—' : Core.fmtDuration(o.avgDur)) + '</td><td>' + (mp == null ? '—' : mp + '%') + '</td>';
    tr.addEventListener('click', function () {
      if (kind === 'tl') state.tl = (state.tl === o.key ? 'all' : o.key);
      else state.area = (state.area === o.key ? 'all' : o.key);
      renderScopeChips();
      render();
    });
    return tr;
  }
  /* كارت شخصي لكل تيم ليدر: زياراته هو، التزامه، ومقارنته بفريقه */
  function tlCard(o) {
    var el = document.createElement('div');
    el.className = 'tl-card';
    var mp = o.ownMatchPct, tp = o.teamMatchPct, ratio = o.ownVsTeam;
    var attOpen = Math.max(0, (o.ownAtt || 0) - (o.ownCheckouts || 0));
    var h = '<div class="tl-card-h"><b>' + esc(o.key) + '</b><span>' + num(o.teamCount) + T(' مندوب', ' reps') + ' · ' + T('فريقه ', 'team ') + num(o.teamVisits) + T(' زيارة', ' visits') + ' · ' + T('إجمالي ', 'total ') + num(o.visits) + '</span></div>';
    h += '<div class="tl-card-g">';
    h += '<div class="tl-kpi"><span>' + T('زياراته هو', 'His own visits') + '</span><b>' + num(o.ownVisits) + '</b><small>' + T('مكتملة ', 'done ') + num(o.ownComplete) + T(' · مسودات ', ' · drafts ') + num(o.ownDrafts) + '</small></div>';
    h += '<div class="tl-kpi"><span>' + T('التزام الموقع 150م', '150 m match') + '</span><b>' + (mp == null ? '—' : mp + '%') + '</b><small>' + T('مطابق ', 'match ') + num(o.ownMatch) + T(' · غير مطابق ', ' · mismatch ') + num(o.ownMismatch) + '</small></div>';
    h += '<div class="tl-kpi"><span>' + T('حضوره هو', 'His attendance') + '</span><b>' + num(o.ownAtt) + '</b><small>' + T('بدون انصراف ', 'no checkout ') + num(attOpen) + (o.ownAvgDur == null ? '' : T(' · متوسط ', ' · avg ') + Core.fmtDuration(o.ownAvgDur)) + '</small></div>';
    h += '<div class="tl-kpi"><span>' + T('مقارنة بفريقه', 'vs his team') + '</span><b>' + (ratio == null ? '—' : Math.round(ratio * 100) + '%') + '</b><small>' + T('من متوسط المندوب ', 'of rep average ') + (o.teamPerRep == null ? '—' : num(o.teamPerRep)) + T(' زيارة', ' visits') + (tp == null ? '' : T(' · التزام الفريق ', ' · team match ') + tp + '%') + '</small></div>';
    h += '</div>';
    if (!o.ownVisits && !o.ownAtt) h += '<p class="tl-note">' + T('مفيش زيارات أو حضور مسجل باسمه شخصياً في الفلتر الحالي.', 'No visits or attendance recorded under his own name in this filter.') + '</p>';
    el.innerHTML = h;
    el.addEventListener('click', function () {
      state.tl = (state.tl === o.key ? 'all' : o.key);
      renderScopeChips();
      render();
    });
    return el;
  }
  function renderTLCards(m) {
    var box = $('tlCards');
    if (!box) return;
    box.innerHTML = '';
    var sc = m.scope || {};
    var empty = $('tlEmpty');
    if (empty) {
      empty.hidden = !!sc.hc;
      if (!sc.hc) empty.innerHTML = '<b>' + T('محتاج ملف الـHC عشان التحليل الشخصي يظهر', 'The HC file is needed for the personal breakdown') + '</b><span>' + T('من غير ملف الـHC مفيش ربط بين المندوبين والتيم ليدرز، فكل الزيارات بتطلع تحت «غير محدد» ومفيش كارت لكل تيم ليدر. ارفع الملف من زر «ارفع الـHC» فوق والتحليل هيكتمل لوحده.', 'Without the HC file nothing links reps to team leaders, so every visit shows as "not set" and no per-team-leader card can be built. Upload it with the "Upload HC" button above and the analysis completes itself.') + '</span>';
    }
    var list = (m.byTL || []).filter(function (o) { return o.key !== 'غير محدد'; });
    list.forEach(function (o) { box.appendChild(tlCard(o)); });
    box.hidden = !list.length;
  }
  function renderScopeTables(m) {
    if (!$('tlTbl')) return;
    var tbody = $('tlTbl').querySelector('tbody');
    tbody.innerHTML = '';
    (m.byTL || []).forEach(function (o) { tbody.appendChild(scopeRow(o, 'tl')); });
    var tbody2 = $('areaTbl').querySelector('tbody');
    tbody2.innerHTML = '';
    if (!$('areaCard') || !$('areaCard').hidden) {
      (m.byArea || []).forEach(function (o) { tbody2.appendChild(scopeRow(o, 'area')); });
    }
    var sc = m.scope || {};
    var tlSrc = sc.hasTlColumn
      ? T('الربط من عمود التيم ليدر في الـHC', 'Linked from the HC team-leader column')
      : T('الـHC مفيهوش عمود تيم ليدر للمندوبين، فالمندوب اتربط بتيم ليدر أرياه لما يكون في الأريا تيم ليدر واحد (مشتق: ' + num(sc.derivedTl) + ' زيارة)', 'The HC has no team-leader column for reps, so each rep is linked to their area team leader only where the area has exactly one (derived: ' + num(sc.derivedTl) + ' visits)');
    $('tlSub').textContent = sc.hc
      ? T('من ملف الـHC · ' + sc.tlCount + ' تيم ليدر · ' + tlSrc + ' · زيارات «غير محدد»: ' + num(sc.unknownTl), 'From the HC · ' + sc.tlCount + ' team leaders · ' + tlSrc + ' · "not set" visits: ' + num(sc.unknownTl))
      : T('مفيش HC — كل الزيارات تحت «غير محدد» لحد ما ترفع الملف', 'No HC file — everything is under "not set" until you upload it');
    $('areaSub').textContent = sc.hc
      ? T('من ملف الـHC · ' + sc.areaCount + ' أريا · زيارات غير مربوطة: ' + num(sc.unknownArea), 'From the HC file · ' + sc.areaCount + ' areas · unmapped visits: ' + num(sc.unknownArea))
      : T('مفيش HC — كل الزيارات تحت «غير محدد» لحد ما ترفع الملف', 'No HC file — everything is under "not set" until you upload it');
    renderTLCards(m);
  }

  /* ---------- تحليل الأريا الشخصي: باسورد ---------- */
  var AREA_HASH = '3f3523ac168330e6b429b23d2b25b6c6d7efaf564c1a9f1feaf5398d2bb45318';
  function sha256(txt) {
    if (!(window.crypto && crypto.subtle)) return Promise.resolve('');
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }
  function unlockArea() {
    if ($('areaCard')) $('areaCard').hidden = false;
    if ($('areaGateCard')) $('areaGateCard').hidden = true;
    try { sessionStorage.setItem('aman_area_ok', '1'); } catch (e) {}
    if (state.model) render();
  }
  (function areaGate() {
    if (!$('areaGo')) return;
    try { if (sessionStorage.getItem('aman_area_ok') === '1') { unlockArea(); return; } } catch (e) {}
    var lockUntil = 0, tries = 0;
    function go() {
      var now = Date.now();
      if (now < lockUntil) {
        $('areaGateNote').textContent = T('مقفول — استنى ' + Math.ceil((lockUntil - now) / 1000) + ' ثانية', 'Locked — wait ' + Math.ceil((lockUntil - now) / 1000) + 's');
        return;
      }
      var v = ($('areaPwd').value || '').trim();
      if (!v) return;
      sha256(v).then(function (h) {
        if (h === AREA_HASH) { $('areaPwd').value = ''; unlockArea(); }
        else {
          tries++;
          $('areaPwd').value = '';
          if (tries >= 5) { lockUntil = Date.now() + 60000; tries = 0; $('areaGateNote').textContent = T('محاولات كتير — مقفول دقيقة', 'Too many tries — locked for a minute'); }
          else $('areaGateNote').textContent = T('باسورد غلط (' + tries + '/5)', 'Wrong password (' + tries + '/5)');
        }
      });
    }
    $('areaGo').addEventListener('click', go);
    $('areaPwd').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  })();

  /* رفع ملف الـHC */
  (function () {
    if (!$('hcBtn')) return;
    $('hcBtn').addEventListener('click', function () { $('hcInput').click(); });
    $('hcInput').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) loadHC(f);
      e.target.value = '';
    });
  })();
  /* تصحيحات الـHC اليدوية (hc-roles.json) — بيانات، مش كود */
  var hcRoles = { roles: {}, areaLeaders: {} };
  function applyHC(rows, sheet) {
    var hc = Core.toHC(rows, { region: 'Upper Egypt', roles: hcRoles.roles, areaLeaders: hcRoles.areaLeaders });
    if (!hc.total) return hc;
    hc.sheet = sheet || '';
    state.hc = hc;
    state.tl = 'all'; state.area = 'all';
    /* قاعدة محمد: Upper Egypt بس — الفلتر بيتظبط لوحده */
    if (state.regions && state.regions.indexOf('Upper Egypt') >= 0) { state.region = 'Upper Egypt'; renderRegions(); }
    try {
      /* بنخزّن نسخة نضيفة من الصفوف (نصوص وأرقام بس) عشان الكاش يشتغل على كل المتصفحات */
      var slim = (rows || []).map(function (r) {
        var o = {};
        Object.keys(r || {}).forEach(function (k) {
          var v = r[k];
          if (v == null) return;
          if (v instanceof Date) o[k] = v.toISOString().slice(0, 10);
          else if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') o[k] = v;
        });
        return o;
      });
      localStorage.setItem('aman_hc', JSON.stringify({ v: 3, sheet: hc.sheet, rows: slim }));
    } catch (err) { try { console.warn('HC cache failed', err); } catch (e2) {} }
    renderScopeChips();
    if (state.model) render();
    return hc;
  }
  function loadHC(file) {
    var reader = new FileReader();
    reader.onload = function (e) {
      try {
        var wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array', cellDates: true });
        /* بنختار الشيت اللي فيه HRID + (Address أو Title) — مش أي شيت تاني في الملف */
        var pickSheet = null;
        wb.SheetNames.forEach(function (n) {
          if (pickSheet) return;
          var rr = rowsAndLinks(wb.Sheets[n]).rows;
          if (!rr.length) return;
          var keys = Object.keys(rr[0]).map(function (k) { return String(k).trim().toLowerCase(); });
          var hasId = keys.some(function (k) { return k === 'hrid' || k.indexOf('employee id') >= 0; });
          var hasMore = keys.some(function (k) { return k.indexOf('address') >= 0 || k.indexOf('title') >= 0 || k.indexOf('team leader') >= 0; });
          if (hasId && hasMore) pickSheet = n;
        });
        var sheetName = pickSheet || wb.SheetNames[0];
        var rows = rowsAndLinks(wb.Sheets[sheetName]).rows;
        var hc = applyHC(rows, sheetName);
        if (!hc.total) throw new Error(T('مفيش صفوف فيها تيم ليدر أو أريا', 'No rows with a team leader or area'));
        toast(T('الـHC اتحمّل: ' + hc.total + ' موظف', 'HC loaded: ' + hc.total + ' employees'));
      } catch (err) {
        toast(err.message || T('تعذر قراءة ملف الـHC', 'Could not read the HC file'), true);
      }
    };
    reader.readAsArrayBuffer(file);
  }
  function restoreHC() {
    try {
      var raw = localStorage.getItem('aman_hc');
      if (!raw) return;
      var c = JSON.parse(raw);
      if (c && c.v === 3 && c.rows && c.rows.length) applyHC(c.rows, c.sheet);
    } catch (err) {}
  }
  /* بنقرا التصحيحات الأول، وبعدين نرجّع آخر HC محفوظ — عشان التصحيحات تتحسب */
  fetch('hc-roles.json', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) { if (j) hcRoles = { roles: j.roles || {}, areaLeaders: j.areaLeaders || {} }; })
    .catch(function () {})
    .then(restoreHC);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  function renderCharts() {
    var m = state.model; if (!m) return;
    var dark = document.body.classList.contains('dark');
    var barItems;
    var all = state.mode === 'visits' ? m.people.filter(function (p) { return p.visits > 0; }) : m.people.filter(function (p) { return p.att > 0; });
    all = all.map(function (p) {
      return state.mode === 'visits'
        ? { label: p.name, value: p.visits, color: dark ? '#2b9fb0' : '#0e6b7a' }
        : { label: p.name, value: p.att, color: dark ? '#4cc38a' : '#2f9e6b' };
    }).sort(function (a, b) { return b.value - a.value; });
    var shown = state.showAll ? all : all.slice(0, 15);
    barItems = shown;
    $('barSub').textContent = (state.mode === 'visits' ? T('عدد الزيارات', 'Visit count') : T('عدد سجلات الحضور', 'Attendance records')) +
      (all.length > 15 ? (state.showAll ? T(' · كل المندوبين (', ' · all reps (') + all.length + ')' : T(' · أعلى 15 من ', ' · top 15 of ') + all.length) : '');
    $('barToggle').hidden = all.length <= 15;
    $('barNote').hidden = !(all.length > 15 && !state.showAll);
    $('barNote').textContent = T('والباقي في الإكسل', 'The rest are in the Excel file');
    $('barToggle').textContent = state.showAll ? T('اعرض أعلى 15 بس', 'Show top 15 only') : T('اعرض كل المندوبين', 'Show all reps');
    Charts.barH($('barChart'), barItems, { rowH: 26 });

    var labels = m.daily.map(function (d) { return d.date; });
    Charts.line($('lineChart'), [
      { name: T('زيارات', 'Visits'), color: dark ? '#4cc0ee' : '#0e6b7a', values: m.daily.map(function (d) { return d.visits; }) },
      { name: T('حضور', 'Attendance'), color: dark ? '#4cc38a' : '#2f9e6b', values: m.daily.map(function (d) { return d.att; }) }
    ], labels, { h: 220 });

    // ساعات العمل
    var hours = m.people.filter(function (p) { return p.workHours != null; })
      .map(function (p) { return { label: p.name, value: p.workHours, low: p.workHours < 8 }; })
      .sort(function (a, b) { return b.value - a.value; });
    var shownH = state.hoursAll ? hours : hours.slice(0, 15);
    var warnCol = dark ? '#f5a04a' : '#d9650b';
    Charts.barH($('hoursChart'), shownH.map(function (h) { return { label: h.label, value: h.value, color: h.low ? warnCol : null }; }), { rowH: 30, unit: T('س', 'h') });
    var tt0 = m.totals;
    $('hoursSub').textContent = (tt0.hoursCount ? T('المتوسط ', 'Average ') + tt0.hoursAvg + T(' س · الوسيط ', ' h · median ') + tt0.hoursMedian + T(' س · محسوب على ', ' h · based on ') + tt0.hoursCount + T(' سجل مكتمل من ', ' complete records out of ') + m.kpi.att + T(' سجل حضور', ' attendance records') : T('مفيش سجلات حضور مكتملة', 'No complete attendance records')) +
      (hours.length > 15 ? (state.hoursAll ? T(' · كل الموظفين', ' · all employees') : T(' · أعلى 15 من ', ' · top 15 of ') + hours.length) : '');
    $('hoursToggle').hidden = hours.length <= 15;
    $('hoursToggle').textContent = state.hoursAll ? T('اعرض أعلى 15 بس', 'Show top 15 only') : T('اعرض كل الموظفين', 'Show all employees');
    var openN = m.people.filter(function (p) { return p.openDays > 0; }).length;
    $('hoursNote').hidden = !openN;
    $('hoursNote').textContent = openN ? T('غير مكتمل: ', 'Incomplete: ') + openN + T(' موظف عندهم حضور من غير انصراف — مش محسوبين في الساعات.', ' employees checked in without checking out, not counted in the hours.') : '';

    var t2 = m.totals;
    Charts.donut($('donutChart'), [
      { label: T('مطابق 150م', 'Match 150 m'), value: t2.matchC, color: dark ? '#4cc38a' : '#2f9e6b' },
      { label: T('مطابق تقديري', 'Match, estimated'), value: t2.matchL, color: dark ? '#7fd6ae' : '#8fd3b0' },
      { label: T('مش مطابق 150م', 'Mismatch 150 m'), value: t2.mismatchC, color: dark ? '#e2705f' : '#d64541' },
      { label: T('مش مطابق تقديري', 'Mismatch, estimated'), value: t2.mismatchL, color: dark ? '#f0a58f' : '#eda58f' },
      { label: T('بيانات ناقصة', 'Missing'), value: t2.missing + t2.review, color: dark ? '#5d7686' : '#b8c4cc' }
    ], { h: 268, center: pctTxt(t2.pctC), centerLabel: T('مطابقة المرجع المتاح', 'Reference match') });

    // الزيارات حسب المحافظة: بارات أفقية زي شارت المندوبين
    var allGov = m.byGov.map(function (x, i) {
      var pal = ['#0e6b7a', '#f5821f', '#2f9e6b', '#38b6e8', '#0b2545', '#7b2233'];
      return { label: V(x.gov), value: x.visits, color: pal[i % pal.length] };
    });
    var shownGov = state.govAll ? allGov : allGov.slice(0, 10);
    Charts.barH($('govChart'), shownGov, { rowH: 28 });
    $('govSub').textContent = T('عدد الزيارات', 'Visit count') +
      (allGov.length > 10 ? (state.govAll ? T(' · كل المحافظات (', ' · all governorates (') + allGov.length + ')' : T(' · أعلى 10 من ', ' · top 10 of ') + allGov.length) : '');
    $('govToggle').hidden = allGov.length <= 10;
    $('govToggle').textContent = state.govAll ? T('اعرض أعلى 10 بس', 'Show top 10 only') : T('اعرض كل المحافظات', 'Show all governorates');
    $('govNote').hidden = !(allGov.length > 10 && !state.govAll);
    $('govNote').textContent = T('والباقي في الإكسل', 'The rest are in the Excel file');
  }

  $('govToggle').addEventListener('click', function () {
    state.govAll = !state.govAll;
    renderCharts();
  });

  $('hoursToggle').addEventListener('click', function () {
    state.hoursAll = !state.hoursAll;
    renderCharts();
  });

  $('barToggle').addEventListener('click', function () {
    state.showAll = !state.showAll;
    renderCharts();
  });

  document.querySelectorAll('.seg-b').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.seg-b').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      state.mode = b.dataset.mode;
      renderCharts();
    });
  });

  /* ---------- التنزيل ---------- */
  /* ---------- لوحة التقرير (canvas) ---------- */
  var reportTimer = null, reportCanvas = null, reportModel = null, reportMeta = null;
  function reportNarrow() {
    var wrap = $('reportWrap');
    var w = (wrap && wrap.clientWidth) || window.innerWidth;
    return w < 720;
  }
  function renderReport(m) {
    if (!window.Report || !$('reportWrap')) return;
    reportModel = m;
    var scT = scopeTxt();
    reportMeta = { period: periodTxt(), regionTxt: (state.region === 'all' ? allRegions() : regionLabel(state.region)) + (scT ? ' · ' + scT : '') };
    try {
      var wrap0 = $('reportWrap');
      var wpx = (wrap0 && wrap0.clientWidth) || window.innerWidth;
      var nr = wpx < 720;
      var cv = Report.draw(m, reportMeta, { narrow: nr, W: nr ? Math.max(320, Math.min(520, Math.round(wpx))) : 1400 });
      var wrap = $('reportWrap');
      wrap.innerHTML = '';
      wrap.appendChild(cv);
      reportCanvas = cv;
    } catch (e) { /* لو الرسم فشل، الصفحة تكمل عادي */ }
  }
  window.addEventListener('resize', function () {
    clearTimeout(reportTimer);
    reportTimer = setTimeout(function () { if (reportModel) renderReport(reportModel); }, 350);
  });
  $('dlReport').addEventListener('click', function () {
    if (!reportCanvas) { toast(T('ارفع الشيت الأول', 'Upload the sheet first'), true); return; }
    var st = Exporter.stamp(), nm = 'aman-report-' + st;
    /* التصدير بيترسم بعرض واسع ودقة 2x مهما كان حجم الشاشة */
    var exCv = reportModel ? Report.draw(reportModel, reportMeta, { narrow: false }) : reportCanvas;
    Report.png(exCv, nm);
    setTimeout(function () { Report.pdf(exCv, nm); }, 800);
    toast(T('جاري تنزيل صورة التقرير (PNG و PDF)', 'Downloading the report image (PNG and PDF)'));
  });

  $('dlExcel').addEventListener('click', function () {
    if (!state.model) return;
    try {
      Exporter.downloadExcel(state.model, {
        period: periodTxt(),
        regionTxt: state.region === 'all' ? allRegions() : regionLabel(state.region)
      });
      toast(T('جاري تنزيل ملف الإكسل', 'Downloading the Excel file'));
    } catch (e) { toast(T('تعذر إنشاء ملف الإكسل: ', 'Could not build the Excel file: ') + e.message, true); }
  });

  $('dlPng').addEventListener('click', function () {
    var st = Exporter.stamp();
    var list = [
      { canvas: $('barChart'), name: 'aman-visits-by-person-' + st + '.png' },
      { canvas: $('hoursChart'), name: 'aman-work-hours-' + st + '.png' },
      { canvas: $('lineChart'), name: 'aman-daily-trend-' + st + '.png' },
      { canvas: $('donutChart'), name: 'aman-location-compliance-' + st + '.png' },
      { canvas: $('govChart'), name: 'aman-visits-by-gov-' + st + '.png' }
    ];
    toast(T('جاري تنزيل الصور…', 'Downloading the images…'));
    Exporter.pngAll(list).then(function () { toast(T('الصور اتنزلت', 'Images downloaded')); });
  });

  document.querySelectorAll('[data-png]').forEach(function (b) {
    b.addEventListener('click', function () {
      var cv = $(b.dataset.png);
      Exporter.png(cv, 'aman-' + b.dataset.png + '-' + Exporter.stamp() + '.png');
    });
  });

  window.addEventListener('resize', function () {
    clearTimeout(window._rz);
    window._rz = setTimeout(function () { if (state.model) renderCharts(); }, 220);
  });
})();
