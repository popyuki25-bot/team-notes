/* dash.js — the KPI and Visits dashboards (same look and controls as the requests dashboard) */
(function () {
  'use strict';
  var A = window.APP;
  function t(ar, en) { return A.S.lang === 'ar' ? ar : en; }
  function esc(s) { return A.esc(s); }
  function num(v) { return A.num(v); }

  function pass(r, f) {
    f = f || A.S.f;
    if (f.gov && (r.gov || '—') !== f.gov) return false;
    if (f.area && r.area !== f.area) return false;
    if (f.tl && r.tl !== f.tl) return false;
    if (f.emp && A.empKey(r) !== f.emp) return false;
    return true;
  }
  function scope() { return (A.S.rows || []).filter(function (r) { return pass(r); }); }

  function rangeLabel(rows) {
    var a = '', b = '';
    rows.forEach(function (r) {
      if (!r.d) return;
      if (!a || r.d < a) a = r.d;
      if (!b || r.d > b) b = r.d;
    });
    if (!a) return '';
    if (a === b) return A.fmtDay(a);
    return A.fmtDay(a) + ' — ' + A.fmtDay(b);
  }

  function whoLabel() {
    var S = A.S, ar = S.lang === 'ar';
    if (S.f.emp) {
      var nm = '';
      S.rows.forEach(function (r) { if (!nm && A.empKey(r) === S.f.emp) nm = r.emp; });
      return (ar ? 'موظف: ' : 'Employee: ') + nm;
    }
    if (S.f.tl) return (ar ? 'تيم: ' : 'TL: ') + S.f.tl;
    if (S.f.gov) return (ar ? 'محافظة: ' : 'Gov: ') + S.f.gov;
    if (S.f.area) return S.f.area;
    return ar ? 'كل الأريا' : 'All areas';
  }

  /* one control: area · governorate · team leader · single employee (from the HC sheet when it is loaded) */
  function picker() {
    var S = A.S, ar = S.lang === 'ar';
    var tls = {}, govs = {}, areas = {}, emps = {};
    var hc = S.hc && S.hc.rows ? S.hc.rows : [];
    hc.forEach(function (h) {
      if (h.tl) tls[h.tl] = h.tl;
      if (h.gov) govs[h.gov] = h.gov;
      if (h.area) areas[h.area] = h.area;
    });
    S.rows.forEach(function (r) {
      if (r.tl && r.tl !== '—') tls[r.tl] = r.tl;
      if (r.gov && r.gov !== '—') govs[r.gov] = r.gov;
      if (r.area && r.area !== '—') areas[r.area] = r.area;
      emps[A.empKey(r)] = r.emp || '';
    });
    var cur = S.f.emp ? 'emp:' + S.f.emp : S.f.tl ? 'tl:' + S.f.tl : S.f.gov ? 'gov:' + S.f.gov : S.f.area ? 'area:' + S.f.area : '';
    function grp(label, obj, prefix) {
      var keys = Object.keys(obj).sort();
      if (!keys.length) return '';
      return '<optgroup label="' + esc(label) + '">' + keys.map(function (k) {
        var v = prefix + ':' + k;
        return '<option value="' + esc(v) + '"' + (cur === v ? ' selected' : '') + '>' + esc(obj[k] || k) + '</option>';
      }).join('') + '</optgroup>';
    }
    return '<div class="pickrow"><select id="fPick">' +
      '<option value=""' + (cur ? '' : ' selected') + '>' + (ar ? 'كل الفريق' : 'Everyone') + '</option>' +
      grp(ar ? 'أريا' : 'Area', areas, 'area') +
      grp(ar ? 'تيم ليدر' : 'Team leader', tls, 'tl') +
      grp(ar ? 'محافظة' : 'Governorate', govs, 'gov') +
      grp(ar ? 'موظف' : 'Employee', emps, 'emp') +
      '</select></div>';
  }

  var IC = {
    tgt: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    ach: '<path d="M4 12.5 9.5 18 20 6.5"/>',
    pct: '<circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/><path d="M19 5 5 19"/>',
    trx: '<rect x="3.5" y="6" width="17" height="12" rx="2.4"/><path d="M3.5 10.5h17"/>',
    emp: '<circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.6 3.1-5.6 7-5.6s7 2 7 5.6"/>',
    top: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
    vis: '<path d="M12 4.5v11"/><path d="M8 11.5 12 15.5 16 11.5"/><path d="M5 19.5h14"/>',
    cust: '<path d="M4 20V7.5l8-3.5 8 3.5V20"/><path d="M9.5 20v-5h5v5"/>',
    day: '<rect x="3.8" y="5" width="16.4" height="15" rx="2.2"/><path d="M8 3v4M16 3v4M3.8 10.5h16.4"/>'
  };
  function ico(k) {
    return '<span class="ic" style="background:var(--navybar)"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" ' +
      'stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + (IC[k] || IC.tgt) + '</svg></span>';
  }
  function tile(cls, icon, label, val, sub) {
    return '<div class="card6 ' + cls + '">' + ico(icon) + '<span class="tx"><span class="lbl">' + esc(label) + '</span>' +
      '<span class="val num">' + esc(val) + '</span>' +
      (sub ? '<span class="lbl" style="text-transform:none;letter-spacing:0;font-size:9.5px">' + esc(sub) + '</span>' : '') +
      '</span></div>';
  }

  function pcColor(p) { return p >= 100 ? 'var(--ok)' : p >= 75 ? 'var(--warn)' : 'var(--red)'; }

  function groupByEmp(rows) {
    var m = {}, order = [];
    rows.forEach(function (r) {
      var k = A.empKey(r);
      if (!m[k]) { m[k] = { k: k, name: r.emp || '—', tgt: 0, ach: 0, trx: 0, n: 0, cust: {} }; order.push(k); }
      var o = m[k];
      o.tgt += num(r.tgt); o.ach += num(r.ach); o.trx += num(r.trx); o.n += num(r.n);
      if (r.cust) o.cust[String(r.cust).trim()] = 1;
    });
    return order.map(function (k) { var o = m[k]; o.custN = Object.keys(o.cust).length; return o; });
  }

  function empRow(name, big, chip, sub, chipColor) {
    return '<div class="rowline" style="align-items:flex-start;gap:10px">' +
      '<span style="min-width:0;flex:1">' +
      '<span style="display:block;font-size:13.5px;font-weight:800;color:var(--head);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(name) + '</span>' +
      (sub ? '<span style="display:block;font-size:11px;color:var(--muted);margin-top:1px">' + esc(sub) + '</span>' : '') +
      '</span>' +
      '<span class="num" style="font-size:20px;font-weight:900;color:var(--head)">' + esc(big) + '</span>' +
      (chip ? '<span class="pill" style="background:color-mix(in srgb,' + chipColor + ' 18%,transparent);color:' + chipColor + ';font-size:11px">' + esc(chip) + '</span>' : '') +
      '</div>';
  }

  function header(kind) {
    var title = kind === 'kpi' ? t('تحليل KPI', 'KPI analysis') : t('تحليل الزيارات', 'Visits analysis');
    return '<div class="rtitle"><i class="ln l"></i><h1>' + esc(title) + '</h1><i class="ln r"></i></div>';
  }

  function detectedLine() {
    var S = A.S;
    var name = S.fileName || '';
    var how = S.detectedBy === 'name' ? t('من اسم الملف', 'from the file name')
      : S.detectedBy === 'headers' ? t('من أعمدة الشيت', 'from the columns') : t('افتراضي', 'default');
    return '<div class="hintline" style="margin-bottom:10px">' + esc(window.DET ? window.DET.label(S.sheetType, S.lang) : '') +
      (name ? ' · ' + esc(how) + ': ' + esc(name) : '') + '</div>';
  }

  /* ---------- KPI ---------- */
  function renderKpi() {
    var rows = scope();
    var emps = groupByEmp(rows);
    var tgt = 0, ach = 0, trx = 0;
    emps.forEach(function (e) { tgt += e.tgt; ach += e.ach; trx += e.trx; });
    var pctAll = tgt ? Math.round((ach / tgt) * 100) : 0;
    var top = emps.slice().sort(function (a, b) { return (b.tgt ? b.ach / b.tgt : 0) - (a.tgt ? a.ach / a.tgt : 0); })[0];
    emps.sort(function (a, b) { return b.ach - a.ach; });
    var list = emps.map(function (e) {
      var p = e.tgt ? Math.round((e.ach / e.tgt) * 100) : 0;
      var sub = t('تارجت ', 'target ') + A.fmt(e.tgt) + ' · ' + t('محقق ', 'achieved ') + A.fmt(e.ach) + ' · TRX ' + A.fmt(e.trx);
      return empRow(e.name, A.fmt(e.ach), (e.tgt ? p + '%' : '—'), sub, e.tgt ? pcColor(p) : 'var(--muted)');
    }).join('');
    return header('kpi') + detectedLine() +
      '<div class="daterow"><span class="dlbl">' + esc(rangeLabel(rows)) + '</span><span class="dwho">' + esc(whoLabel()) + '</span></div>' +
      picker() +
      '<div class="cards6 n6">' +
      tile('c-req', 'tgt', t('التارجت', 'Target'), A.fmt(tgt), '') +
      tile('c-store', 'ach', t('المحقق', 'Achieved'), A.fmt(ach), '') +
      tile('c-pct', 'pct', t('النسبة', 'Achievement'), (tgt ? pctAll + '%' : '—'), '') +
      tile('c-vis', 'trx', 'TRX', A.fmt(trx), '') +
      tile('c-emp', 'emp', t('موظفين', 'Employees'), A.fmt(emps.length), '') +
      tile('c-brn', 'top', t('أعلى محقق', 'Top'), top ? A.fmt(top.ach) : '—', top ? top.name : '') +
      '</div>' +
      '<div class="card" style="padding:12px 13px">' +
      '<div class="secline"><b>' + t('الموظفين', 'Employees') + '</b><span>' + t('محقق + نسبة', 'achieved + %') + '</span></div>' +
      (list || '<div class="empty">' + t('مفيش بيانات مطابقة.', 'No rows match.') + '</div>') +
      '</div>';
  }

  /* ---------- visits ---------- */
  function renderVisits() {
    var rows = scope();
    var emps = groupByEmp(rows);
    var tot = 0, cust = {}, days = {};
    emps.forEach(function (e) { tot += e.n; });
    rows.forEach(function (r) {
      if (r.cust) cust[String(r.cust).trim()] = 1;
      if (r.d) days[r.d] = (days[r.d] || 0) + num(r.n);
    });
    var dayKeys = Object.keys(days).sort();
    var bestDay = '', bestDayN = 0;
    dayKeys.forEach(function (d) { if (days[d] > bestDayN) { bestDayN = days[d]; bestDay = d; } });
    var avg = emps.length ? Math.round(tot / emps.length) : 0;
    emps.sort(function (a, b) { return b.n - a.n; });
    var list = emps.map(function (e) {
      var sub = t('عملاء ', 'customers ') + A.fmt(e.custN);
      return empRow(e.name, A.fmt(e.n), '', sub, 'var(--teal-d)');
    }).join('');
    return header('visits') + detectedLine() +
      '<div class="daterow"><span class="dlbl">' + esc(rangeLabel(rows)) + '</span><span class="dwho">' + esc(whoLabel()) + '</span></div>' +
      picker() +
      '<div class="cards6 n6">' +
      tile('c-req', 'vis', t('الزيارات', 'Visits'), A.fmt(tot), '') +
      tile('c-emp', 'emp', t('موظفين', 'Employees'), A.fmt(emps.length), '') +
      tile('c-vis', 'pct', t('متوسط/موظف', 'Avg/employee'), A.fmt(avg), '') +
      tile('c-brn', 'cust', t('عملاء', 'Customers'), A.fmt(Object.keys(cust).length), '') +
      tile('c-store', 'top', t('أعلى يوم', 'Best day'), bestDay ? A.fmt(bestDayN) : '—', bestDay ? A.fmtDay(bestDay) : '') +
      tile('c-day', 'day', t('أيام', 'Days'), A.fmt(dayKeys.length), '') +
      '</div>' +
      '<div class="card" style="padding:12px 13px">' +
      '<div class="secline"><b>' + t('الموظفين', 'Employees') + '</b><span>' + t('عدد الزيارات', 'visits') + '</span></div>' +
      (list || '<div class="empty">' + t('مفيش بيانات مطابقة.', 'No rows match.') + '</div>') +
      '</div>';
  }

  var prevAfter = window.afterRender;
  window.afterRender = function () {
    var S = A.S;
    if (S.view === 'home' && window.hasTypeDash(S.sheetType)) {
      var b = document.querySelector('.titles b'), i = document.querySelector('.titles i');
      if (b) b.textContent = S.sheetType === 'kpi' ? t('تحليل KPI', 'KPI analysis') : t('تحليل الزيارات', 'Visits analysis');
      if (i) i.textContent = S.fileName ? S.fileName : t('Upper Egypt · Area Manager', 'Upper Egypt · Area Manager');
    }
    if (prevAfter) prevAfter();
  };

  window.renderTypeDash = function (type) {
    return type === 'kpi' ? renderKpi() : type === 'visits' ? renderVisits() : '';
  };
  window.hasTypeDash = function (type) { return type === 'kpi' || type === 'visits'; };
})();
