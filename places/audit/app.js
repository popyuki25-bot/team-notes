/* واجهة الصفحة */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  var state = {
    visits: [], attendance: [], regions: [], dates: [],
    region: 'all', from: '', to: '',
    threshold: 150, locIndex: null, entities: null, fileName: '', sheetInfo: '', mode: 'visits', model: null, showAll: false, hoursAll: false, plan: []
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
    return map[r] || r;
  }
  function periodTxt() {
    if (state.from && state.to && state.from === state.to) return state.from;
    if (state.from && state.to) return state.from + ' → ' + state.to;
    return state.from || state.to || 'كل الفترة';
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
    $('upNote').textContent = 'بيقرأ الملف…';
    var reader = new FileReader();
    reader.onload = function (e) {
      try {
        var wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array', cellDates: true });
        var vName = findSheet(wb, ['الزيارات', 'زيار']);
        var aName = findSheet(wb, ['الحضور', 'انصراف']);
        if (!vName && !aName) throw new Error('مفيش شيت «الزيارات» ولا «الحضور والانصراف» في الملف');
        var pName = findSheet(wb, ['الخطة', 'خطه', 'خطة']);
        var vv = vName ? rowsAndLinks(wb.Sheets[vName]) : { rows: [], links: [] };
        var aa = aName ? rowsAndLinks(wb.Sheets[aName]) : { rows: [] };
        var pp = pName ? rowsAndLinks(wb.Sheets[pName]) : { rows: [], links: [] };
        state.visits = Core.toVisits(vv.rows, vv.links);
        state.attendance = Core.toAttendance(aa.rows);
        state.plan = Core.toPlan(pp.rows, pp.links);
        if (!state.visits.length && !state.attendance.length) throw new Error('الشيتات موجودة بس مفيش صفوف بيانات');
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
        toast(err.message || 'تعذر قراءة الملف', true);
      }
    };
    reader.onerror = function () { toast('تعذر قراءة الملف من الجهاز', true); };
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
    $('hdrSub').textContent = periodTxt() + ' · ' + (state.region === 'all' ? 'كل المناطق' : regionLabel(state.region));
    renderRegions();
    render();
  }

  function renderRegions() {
    var box = $('regionChips');
    box.innerHTML = '';
    var items = [{ k: 'all', t: 'الكل' }].concat(state.regions.map(function (r) { return { k: r, t: regionLabel(r) }; }));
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

  var KC = { 'c-navy': '#0b2545', 'c-petrol': '#0e6b7a', 'c-green': '#2f9e6b', 'c-orange': '#f5821f', 'c-sky': '#38b6e8', 'c-burg': '#7b2233' };
  function kpiCard(cls, icon, title, value, sub, pct) {
    var col = KC[cls] || '#0e6b7a';
    var bar = (pct == null || !isFinite(pct)) ? '' :
      '<span class="kpi-bar"><i style="width:' + Math.max(2, Math.min(100, pct)) + '%;background:' + col + '"></i></span>';
    return '<div class="kpi"><div class="kpi-ic ' + cls + '">' + icon + '</div><div class="kpi-b"><span class="kpi-t">' + title + '</span><span class="kpi-v">' + value + '</span><span class="kpi-s">' + (sub || '') + '</span>' + bar + '</div></div>';
  }
  function pctOf(a, b) { return b ? Math.round((a / b) * 100) : null; }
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
      threshold: state.threshold, locIndex: state.locIndex || null, plan: state.plan || [], entities: state.entities || null
    });
    state.model = m;
    $('hdrSub').textContent = periodTxt() + ' · ' + (state.region === 'all' ? 'كل المناطق' : regionLabel(state.region));

    /* كروت */
    var k = m.kpi;
    var avgTxt = k.avgDur == null ? '—' : Core.fmtDuration(k.avgDur);
    var html = '';
    html += kpiCard('c-petrol', IC.cal, 'إجمالي الزيارات', num(k.visits), k.completed + ' مكتملة', 100);
    html += kpiCard('c-green', IC.ok, 'زيارات مكتملة', num(k.completed), pctOf(k.completed, k.visits) + '% من الإجمالي', pctOf(k.completed, k.visits));
    html += kpiCard('c-orange', IC.pen, 'مسودات', num(k.drafts), pctOf(k.drafts, k.visits) + '% من الإجمالي', pctOf(k.drafts, k.visits));
    html += kpiCard('c-sky', IC.clock, 'زيارات في الموعد', num(k.onTime), pctOf(k.onTime, k.visits) + '% من الإجمالي', pctOf(k.onTime, k.visits));
    html += kpiCard('c-burg', IC.out, 'زيارات خارج الموعد', num(k.late), pctOf(k.late, k.visits) + '% من الإجمالي', pctOf(k.late, k.visits));
    html += kpiCard('c-navy', IC.cal, 'سجلات الحضور', num(k.att), 'سجل حضور', 100);
    html += kpiCard('c-green', IC.ok, 'سجّلوا انصراف', num(k.checkouts), pctOf(k.checkouts, k.att) + '% من السجلات', pctOf(k.checkouts, k.att));
    html += kpiCard('c-orange', IC.pen, 'حضروا بدون انصراف', num(k.missingCheckout), pctOf(k.missingCheckout, k.att) + '% من السجلات', pctOf(k.missingCheckout, k.att));
    html += kpiCard('c-petrol', IC.clock, 'متوسط مدة اليوم', avgTxt, 'ساعة · ' + k.durCount + ' سجل فيه انصراف', null);
    html += kpiCard('c-sky', IC.sun, 'أبكر حضور', k.earliest ? Core.fmtTime(k.earliest.min) : '—', k.earliest ? k.earliest.name.split(' ').slice(0, 2).join(' ') : '—', null);
    html += kpiCard('c-burg', IC.moon, 'أطول يوم', k.longest ? Core.fmtDuration(k.longest.min) : '—', k.longest ? 'ساعة · ' + k.longest.name.split(' ').slice(0, 2).join(' ') : '—', null);
    var dist = m.totals.match + m.totals.mismatch;
    html += kpiCard('c-green', IC.ok, 'زيارات مطابقة للموقع', num(m.totals.match), dist ? 'من ' + num(dist) + ' ليها مسافة' : 'مفيش مسافات', pctOf(m.totals.match, dist));
    $('kpis').innerHTML = html;

    /* جدول الالتزام */
    var lc = $('locList');
    lc.innerHTML = '';
    m.compliance.forEach(function (c) {
      var pct = c.pct == null ? '—' : (c.pct % 1 === 0 ? c.pct : c.pct.toFixed(1)) + '%';
      var el = document.createElement('div');
      el.className = 'loc-item';
      el.innerHTML = '<div class="loc-main"><div class="loc-name">' + esc(c.name) + '</div>' +
        '<div class="loc-meta">زيارات <b>' + num(c.visits) + '</b> · مطابق <b>' + num(c.match) + '</b> · مش مطابق <b>' + num(c.mismatch) + '</b> · مراجعة <b>' + num(c.review) + '</b> · ناقص <b>' + num(c.missing) + '</b></div></div>' +
        '<div class="loc-end"><span class="pill b-' + c.band + '">' + pct + '</span><span class="verdict v-' + c.band + '">' + c.verdict + '</span></div>';
      lc.appendChild(el);
    });
    if (!m.compliance.length) lc.innerHTML = '<p class="hint">مفيش زيارات في الفلتر الحالي</p>';

    /* جدول المندوبين */
    var pb = $('peopleTbl').querySelector('tbody');
    pb.innerHTML = '';
    m.people.forEach(function (p) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + esc(p.name) + '</td><td>' + esc(regionLabel(p.region) || '—') + '</td>' +
        '<td>' + num(p.visits) + '</td><td>' + num(p.completed) + '</td><td>' + num(p.drafts) + '</td><td>' + num(p.onTime) + '</td>' +
        '<td>' + num(p.att) + '</td><td>' + num(p.checkouts) + '</td>' +
        '<td>' + (p.avgDur == null ? '—' : Core.fmtDuration(p.avgDur)) + '</td><td>' + (p.earliestTxt || '—') + '</td>';
      pb.appendChild(tr);
    });
    if (!m.people.length) pb.innerHTML = '<tr><td colspan="10">مفيش بيانات</td></tr>';

    /* ملاحظة المصدر */
    var tt = m.totals;
    $('locHint').innerHTML = 'المسافة بتتحسب بالأولوية: (1) إحداثيات الجهة المخططة من الشيت، (2) ملف إحداثيات الجهات، (3) عمود «بعد موقع الانتهاء (متر)» من النظام، (4) دليل الأماكن. ولو الجهة في الملف بدرجة «غير محدد» بتتحسب «مش متحقق» وبتتعامل كبيانات ناقصة، والجهات المؤكدة/المرجّحة بتستخدم نصف قطرها الخاص. السماحية <b>' + m.threshold + ' متر</b>. ' +
      'في الفلتر الحالي: ' + num(tt.match) + ' مطابق · ' + num(tt.mismatch) + ' مش مطابق · ' + num(tt.review) + ' مراجعة · ' + num(tt.missing) + ' بيانات ناقصة. ' +
      'النسبة = مطابق ÷ (مطابق + مش مطابق).<br>' +
      'إحداثيات فعلية: <b>' + num(tt.withCoord) + '</b> زيارة · إحداثيات مخططة: <b>' + num(tt.withPlan) + '</b> زيارة · ' +
      'اتحسبت من الخطة: <b>' + num(tt.srcPlan) + '</b> · من ملف الجهات: <b>' + num(tt.srcEntity) + '</b> · من النظام: <b>' + num(tt.srcSystem) + '</b> · من دليل الأماكن: <b>' + num(tt.srcDir) + '</b>' +
      (tt.unverified ? ' · جهات غير محددة (مش متحقق): <b>' + num(tt.unverified) + '</b>' : '');

    $('fileName').textContent = state.fileName;
    $('runAt').textContent = new Date().toLocaleString('ar-EG', { hour12: false });
    $('fMeta').textContent = 'الفلتر: ' + (state.region === 'all' ? 'كل المناطق' : regionLabel(state.region)) + ' · ' + periodTxt() + ' · ' + num(k.visits) + ' زيارة و' + num(k.att) + ' سجل حضور';

    renderCharts();
  }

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
    $('barSub').textContent = (state.mode === 'visits' ? 'عدد الزيارات' : 'عدد سجلات الحضور') +
      (all.length > 15 ? (state.showAll ? ' · كل المندوبين (' + all.length + ')' : ' · أعلى 15 من ' + all.length) : '');
    $('barToggle').hidden = all.length <= 15;
    $('barNote').hidden = !(all.length > 15 && !state.showAll);
    $('barToggle').textContent = state.showAll ? 'اعرض أعلى 12 بس' : 'اعرض كل المندوبين';
    Charts.barH($('barChart'), barItems, { rowH: 26 });

    var labels = m.daily.map(function (d) { return d.date; });
    Charts.line($('lineChart'), [
      { name: 'زيارات', color: dark ? '#4cc0ee' : '#0e6b7a', values: m.daily.map(function (d) { return d.visits; }) },
      { name: 'حضور', color: dark ? '#4cc38a' : '#2f9e6b', values: m.daily.map(function (d) { return d.att; }) }
    ], labels, { h: 220 });

    // ساعات العمل
    var hours = m.people.filter(function (p) { return p.workHours != null; })
      .map(function (p) { return { label: p.name, value: p.workHours, low: p.workHours < 8 }; })
      .sort(function (a, b) { return b.value - a.value; });
    var shownH = state.hoursAll ? hours : hours.slice(0, 15);
    var warnCol = dark ? '#f5a04a' : '#d9650b';
    Charts.barH($('hoursChart'), shownH.map(function (h) { return { label: h.label, value: h.value, color: h.low ? warnCol : null }; }), { rowH: 30, unit: 'س' });
    var tt0 = m.totals;
    $('hoursSub').textContent = (tt0.hoursCount ? 'المتوسط ' + tt0.hoursAvg + ' س · الوسيط ' + tt0.hoursMedian + ' س · ' + tt0.hoursCount + ' موظف' : 'مفيش سجلات حضور مكتملة') +
      (hours.length > 15 ? (state.hoursAll ? ' · كل الموظفين' : ' · أعلى 15 من ' + hours.length) : '');
    $('hoursToggle').hidden = hours.length <= 15;
    $('hoursToggle').textContent = state.hoursAll ? 'اعرض أعلى 15 بس' : 'اعرض كل الموظفين';
    var openN = m.people.filter(function (p) { return p.openDays > 0; }).length;
    $('hoursNote').hidden = !openN;
    $('hoursNote').textContent = openN ? 'غير مكتمل: ' + openN + ' موظف عندهم حضور من غير انصراف — مش محسوبين في الساعات.' : '';

    var t2 = m.totals;
    Charts.donut($('donutChart'), [
      { label: 'مطابق', value: t2.match, color: dark ? '#4cc38a' : '#2f9e6b' },
      { label: 'مش مطابق', value: t2.mismatch, color: dark ? '#e2705f' : '#d64541' },
      { label: 'بيانات ناقصة', value: t2.missing + t2.review, color: dark ? '#5d7686' : '#b8c4cc' }
    ], { h: 250 });

    var g = m.byGov.slice(0, 12).map(function (x, i) {
      var pal = ['#0e6b7a', '#f5821f', '#2f9e6b', '#38b6e8', '#0b2545', '#7b2233'];
      return { label: x.gov, value: x.visits, color: pal[i % pal.length] };
    });
    Charts.barV($('govChart'), g, { h: 240 });
  }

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
  $('dlExcel').addEventListener('click', function () {
    if (!state.model) return;
    try {
      Exporter.downloadExcel(state.model, {
        period: periodTxt(),
        regionTxt: state.region === 'all' ? 'كل المناطق' : regionLabel(state.region)
      });
      toast('جاري تنزيل ملف الإكسل');
    } catch (e) { toast('تعذر إنشاء ملف الإكسل: ' + e.message, true); }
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
    toast('جاري تنزيل الصور…');
    Exporter.pngAll(list).then(function () { toast('الصور اتنزلت'); });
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
