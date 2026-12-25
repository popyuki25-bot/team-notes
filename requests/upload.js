/* upload.js — file upload, team tagging, shape detection (per-request / aggregated), preview, add-or-update save */
(function () {
  'use strict';
  var A = window.APP;
  var U = {
    headers: [], rows: [], map: null, parsed: null, mode: 'update',
    fileName: '', teamMode: '', teamName: '', shape: '', defSrc: 'visit', det: null
  };

  var FIELDS = [
    ['date', 'date'], ['area', 'areaName'], ['gov', 'gov'], ['tl', 'tlName'], ['emp', 'empName'],
    ['hrid', 'hrid'], ['n', 'count'], ['src', 'source'], ['cStore', 'colStore'], ['cVisit', 'colVisit'], ['note', 'note'],
    ['tm', 'timeOfDay'], ['reqno', 'reqNo'],
    ['tgt', 'tgtCol'], ['ach', 'achCol'], ['trx', 'trxCol'], ['cust', 'custCol']
  ];
  var CORE = ['date', 'area', 'gov', 'tl', 'emp', 'hrid', 'n', 'src', 'note'];
  var ALIAS = {
    date: ['التاريخ', 'تاريخ', 'اليوم', 'date', 'day'],
    area: ['Area', 'الأريا', 'الارياء', 'ارياء', 'الأرياء', 'المنطقة', 'المنطقه', 'region'],
    gov: ['Governorate', 'المحافظة', 'محافظة', 'gov', 'governorate name', 'city'],
    tl: ['Team Leader', 'تيم ليدر', 'التيم ليدر', 'القائد', 'قائد الفريق', 'teamleader', 'tl', 'leader'],
    emp: ['Employee Name', 'اسم الموظف', 'الموظف', 'اسم المندوب', 'المندوب', 'الاسم', 'employee', 'name', 'staff', 'rep'],
    hrid: ['HRID', 'الرقم الوظيفي', 'رقم الموظف', 'كود الموظف', 'id', 'employee id'],
    n: ['Requests Count', 'عدد الطلبات', 'الطلبات', 'عدد', 'العدد', 'requests', 'request', 'count', 'qty',
      'new submission', 'newsubmission', 'submission', 'orders'],
    src: ['Source', 'المصدر', 'مصدر', 'type', 'نوع', 'النوع', 'نوع الطلب'],
    note: ['Notes', 'ملاحظات', 'ملاحظة', 'note', 'comment', 'comments'],
    tm: ['الوقت', 'وقت', 'الساعة', 'time', 'hour', 'timestamp'],
    reqno: ['رقم الطلب', 'رقم الاوردر', 'كود الطلب', 'رقم الاوردر', 'request no', 'request number', 'request id',
      'order no', 'order number', 'order id', 'req no'],
    tgt: ['Daily Target', 'التارجت', 'تارجت', 'الهدف', 'هدف', 'الهدف اليومي', 'هدف يومي', 'target', 'targets'],
    ach: ['Achievement', 'المحقق', 'المنجز', 'achieved', 'actual', 'الفعلي', 'achievement qty'],
    trx: ['TRX', 'Transactions', 'عدد العمليات', 'العمليات', 'تركس', 'عدد التركس', 'trx count'],
    cust: ['Customer', 'Customer Name', 'العميل', 'اسم العميل', 'Client', 'Account', 'اسم الفرع']
  };
  var STRICT_STORE = ['storecount', 'countstore', 'store', 'stores', 'noofstore', 'noofstores',
    'عددالستور', 'عددالفروع', 'عددالفرع', 'ستور', 'فرع', 'الفروع'];
  var STRICT_VISIT = ['visitcount', 'countvisit', 'visit', 'visits', 'noofvisit', 'noofvisits',
    'عددالفيزيت', 'عددالزيارات', 'عددالزيارة', 'فيزيت', 'زيارات', 'زياره'];
  var REQUIRED = ['date', 'emp'];

  function t(ar, en) { return A.S.lang === 'ar' ? ar : en; }
  function normH(s) { return A.normKey(s).replace(/\s+/g, ''); }

  function autoMap(headers) {
    var map = {}, used = {};
    FIELDS.forEach(function (f) { map[f[0]] = -1; });
    // 1) strict count columns first (Store / Visit counts) so they never steal the Source column
    [['cStore', STRICT_STORE], ['cVisit', STRICT_VISIT]].forEach(function (pair) {
      for (var i = 0; i < headers.length; i++) {
        if (used[i]) continue;
        var h = normH(headers[i]);
        if (h && pair[1].indexOf(h) >= 0) { map[pair[0]] = i; used[i] = 1; break; }
      }
    });
    // 2) the rest by exact then partial alias match
    FIELDS.forEach(function (f) {
      var key = f[0];
      if (key === 'cStore' || key === 'cVisit') return;
      var aliases = ALIAS[key].map(normH), found = -1;
      for (var i = 0; i < headers.length; i++) {
        if (used[i]) continue;
        var h = normH(headers[i]);
        if (!h) continue;
        if (aliases.indexOf(h) >= 0) { found = i; break; }
      }
      if (found < 0) {
        for (var j = 0; j < headers.length && found < 0; j++) {
          if (used[j]) continue;
          var hj = normH(headers[j]);
          if (!hj) continue;
          for (var k = 0; k < aliases.length; k++) {
            if (aliases[k].length > 3 && (hj.indexOf(aliases[k]) >= 0 || aliases[k].indexOf(hj) >= 0)) { found = j; break; }
          }
        }
      }
      if (found >= 0) { map[key] = found; used[found] = 1; }
    });
    return map;
  }

  function fromSaved(headers) {
    if (!A.S.mapping) return null;
    var map = {}, ok = 0;
    FIELDS.forEach(function (f) {
      var want = A.S.mapping[f[0]];
      map[f[0]] = -1;
      if (!want) return;
      for (var i = 0; i < headers.length; i++) {
        if (normH(headers[i]) === normH(want)) { map[f[0]] = i; ok++; break; }
      }
    });
    return ok >= 3 ? map : null;
  }

  function ymd(y, m, d) {
    if (y < 100) y += 2000;
    if (!y || !m || !d) return '';
    return y + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
  }
  function parseDate(v) {
    if (v === null || v === undefined || v === '') return '';
    var s = String(v).trim().replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 1632); });
    if (/^\d+(\.\d+)?$/.test(s)) {
      var n = parseFloat(s);
      if (n > 20000 && n < 80000) return A.iso(new Date(Math.round((n - 25569) * 86400000)));
      if (n > 1e12) return A.iso(new Date(n));
    }
    var m = s.match(/(\d{1,4})[\/\-.](\d{1,2})[\/\-.](\d{1,4})/);
    if (m) {
      var a = +m[1], b = +m[2], c = +m[3];
      if (m[1].length === 4) return ymd(a, b, c);
      if (a > 12 && b <= 12) return ymd(c, b, a);
      if (b > 12 && a <= 12) return ymd(c, a, b);
      return ymd(c, b, a);
    }
    var d = new Date(s);
    return isNaN(d.getTime()) ? '' : A.iso(d);
  }

  function cell(row, idx) { return idx >= 0 && row[idx] !== undefined && row[idx] !== null ? String(row[idx]).trim() : ''; }
  function numCell(row, idx) { return idx >= 0 ? A.num(cell(row, idx)) : 0; }

  function detectShape() {
    if (!U.map) return 'request';
    if (U.map.cStore >= 0 || U.map.cVisit >= 0) return 'split';
    if (U.map.n >= 0) return 'rows';
    return 'request';
  }

  function normalize() {
    var map = U.map, out = [], bad = 0, shape = U.shape || 'rows';
    var errors = [], flagged = [];
    U.rows.forEach(function (raw, i) {
      if (!raw || !raw.length) return;
      var d = parseDate(cell(raw, map.date));
      var emp = cell(raw, map.emp);
      if (!d || !emp) { bad++; return; }
      var base = {
        id: 'u' + Date.now().toString(36) + i, d: d,
        area: cell(raw, map.area) || '—', gov: cell(raw, map.gov) || '—',
        tl: cell(raw, map.tl) || '—', team: '',
        emp: emp, hrid: cell(raw, map.hrid),
        note: cell(raw, map.note), tm: cell(raw, map.tm), reqno: cell(raw, map.reqno), up: '', demo: false,
        tgt: numCell(raw, map.tgt), ach: numCell(raw, map.ach), trx: numCell(raw, map.trx), cust: cell(raw, map.cust)
      };
      /* sheet type decides what a row means */
      var tp = (U.det && U.det.type) || 'requests';
      if (tp === 'kpi') {
        out.push(Object.assign({}, base, { n: base.ach || base.trx, src: 'KPI' }));
        return;
      }
      if (tp === 'visits') {
        out.push(Object.assign({}, base, { n: 1, src: 'Outdoor' }));
        return;
      }
      if (shape === 'split') {
        var tot = numCell(raw, map.n), st = numCell(raw, map.cStore), vi = numCell(raw, map.cVisit);
        var missS = map.cStore < 0, missV = map.cVisit < 0;
        if (missS || missV) {
          flagged.push({ emp: emp, d: d, n: tot, st: st, vi: vi, miss: (missS ? 'Store ' : '') + (missV ? 'visit' : '') });
        } else if (st + vi !== tot) {
          errors.push({ emp: emp, d: d, n: tot, st: st, vi: vi, diff: tot - (st + vi) });
          return;
        }
        if (st) out.push(Object.assign({}, base, { id: base.id + 's', n: st, src: 'Store' }));
        if (vi) out.push(Object.assign({}, base, { id: base.id + 'v', n: vi, src: 'Visit' }));
        if (!st && !vi) bad++;
      } else if (shape === 'request') {
        var srcRawR = cell(raw, map.src);
        var kr = map.src >= 0 ? A.srcOf({ src: srcRawR }) : U.defSrc;
        out.push(Object.assign({}, base, {
          n: 1, src: kr === 'store' ? 'Store' : kr === 'sis' ? 'SIS' : kr === 'visit' ? 'Outdoor' : ''
        }));
      } else {
        var srcRaw = cell(raw, map.src);
        var k = map.src >= 0 ? A.srcOf({ src: srcRaw }) : U.defSrc;
        out.push(Object.assign({}, base, {
          n: numCell(raw, map.n),
          src: k === 'store' ? 'Store' : k === 'sis' ? 'SIS' : k === 'visit' ? 'Outdoor' : ''
        }));
      }
    });
    U.parsed = { rows: out, bad: bad, shape: shape, errors: errors, flagged: flagged };
    if (!U.teamMode) U.teamMode = defaultTeamMode();
    stamp();
    return U.parsed;
  }

  /* ---------- team ---------- */
  function knownTeams() {
    var set = {};
    A.S.rows.forEach(function (r) { var v = A.teamOf(r); if (v && v !== '—') set[v] = 1; });
    (A.S.uploads || []).forEach(function (u) {
      String(u.team || '').split(' · ').forEach(function (x) { if (x && x !== '—') set[x] = 1; });
    });
    return Object.keys(set).sort();
  }
  function sheetHasTl() {
    if (!U.parsed || !U.parsed.rows.length) return false;
    return U.parsed.rows.some(function (r) { return r.tl && r.tl !== '—'; });
  }
  function sheetHasArea() {
    if (!U.parsed || !U.parsed.rows.length) return false;
    return U.parsed.rows.some(function (r) { return r.area && r.area !== '—'; });
  }
  function defaultTeamMode() {
    if (sheetHasTl()) return '__sheet__';
    if (sheetHasArea()) return '__area__';
    var k = knownTeams();
    return k.length === 1 ? k[0] : '__new__';
  }
  function teamOf(r) {
    if (U.teamMode === '__sheet__') return (r.tl && r.tl !== '—') ? r.tl : (r.area || '—');
    if (U.teamMode === '__area__') return (r.area && r.area !== '—') ? r.area : '—';
    if (U.teamMode === '__new__') return String(U.teamName || '').trim() || '—';
    return U.teamMode;
  }
  function stamp() {
    if (!U.parsed) return;
    U.parsed.rows.forEach(function (r) { r.team = teamOf(r); });
  }
  function teamLabel() {
    var set = {};
    (U.parsed ? U.parsed.rows : []).forEach(function (r) { set[r.team || '—'] = 1; });
    var list = Object.keys(set).sort();
    return list.slice(0, 3).join(' · ') + (list.length > 3 ? ' +' + (list.length - 3) : '');
  }

  /* ---------- ui pieces ---------- */
  function headersList(sel) {
    var out = '<option value="-1">—</option>';
    U.headers.forEach(function (h, i) {
      var label = String(h || '').trim() || ('#' + (i + 1));
      out += '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + A.esc(label) + '</option>';
    });
    return out;
  }

  function mapUI() {
    var list = FIELDS.filter(function (f) {
      return CORE.indexOf(f[0]) >= 0 || (U.map && U.map[f[0]] >= 0);
    });
    return '<div class="mapgrid">' + list.map(function (f) {
      var key = f[0], idx = U.map[key] === undefined ? -1 : U.map[key];
      var ok = idx >= 0, req = REQUIRED.indexOf(key) >= 0;
      return '<div class="maprow ' + (ok ? 'ok' : (req ? 'miss' : '')) + '">' +
        '<div class="f">' + A.T(f[1]) + (req ? ' *' : '') + '<small>' + (ok ? A.T('autoOk') : '—') + '</small></div>' +
        '<select data-map="' + key + '">' + headersList(idx) + '</select></div>';
    }).join('') + '</div>';
  }

  function shapeUI() {
    var shape = U.shape || 'rows';
    var auto = detectShape();
    var seg = '<div class="seg">' +
      '<button data-shape="request" class="' + (shape === 'request' ? 'on' : '') + '">' + t('سطر لكل طلب (بدون عدد)', 'One row = one request') + '</button>' +
      '<button data-shape="rows" class="' + (shape === 'rows' ? 'on' : '') + '">' + t('سطر فيه عدد الطلبات', 'One row with a count') + '</button>' +
      '<button data-shape="split" class="' + (shape === 'split' ? 'on' : '') + '">' + t('إجمالي + ستور + أوت دور', 'Total + Store + Outdoor') + '</button>' +
      '</div>';
    var note = auto === 'split'
      ? t('الشيت فيه عمود ستور/أوت دور — كل سطر إجمالي متقسم على الاتنين.', 'The sheet has Store/Outdoor columns — each row is a total split in two.')
      : auto === 'request'
        ? t('كل سطر في الشيت = طلب واحد، والعدد بيتحسب لوحده.', 'Every row in the sheet is one request — the count is computed.')
        : t('الشيت فيه عمود عدد طلبات لكل سطر.', 'The sheet has a count column for each row.');
    var extra = '';
    if (shape === 'rows' && U.map && U.map.src < 0) {
      extra = '<div class="field" style="margin-top:10px"><label>' + t('مفيش عمود مصدر — كل الصفوف مصدرها', 'No source column — every row counts as') + '</label>' +
        '<select id="selDefSrc">' +
        '<option value="visit"' + (U.defSrc === 'visit' ? ' selected' : '') + '>' + A.T('visit') + '</option>' +
        '<option value="store"' + (U.defSrc === 'store' ? ' selected' : '') + '>' + A.T('store') + '</option>' +
        '<option value="sis"' + (U.defSrc === 'sis' ? ' selected' : '') + '>' + A.T('sis') + '</option>' +
        '</select></div>';
    }
    return '<div class="field"><label>' + t('شكل الشيت', 'Sheet shape') + '</label>' + seg +
      '<div class="note" style="margin-top:8px">' + note + '</div>' + extra + '</div>';
  }

  function teamUI() {
    var k = knownTeams();
    var hasTl = sheetHasTl();
    var out = '<div class="field"><label>' + A.T('team') + ' *</label><select id="selTeam">';
    if (hasTl) out += '<option value="__sheet__"' + (U.teamMode === '__sheet__' ? ' selected' : '') + '>' +
      t('من الشيت (عمود التيم ليدر)', 'From the sheet (team leader column)') + '</option>';
    if (sheetHasArea()) out += '<option value="__area__"' + (U.teamMode === '__area__' ? ' selected' : '') + '>' +
      t('من الشيت (عمود المنطقة)', 'From the sheet (area column)') + '</option>';
    k.forEach(function (name) {
      out += '<option value="' + A.esc(name) + '"' + (U.teamMode === name ? ' selected' : '') + '>' + A.esc(name) + '</option>';
    });
    out += '<option value="__new__"' + (U.teamMode === '__new__' ? ' selected' : '') + '>' +
      t('فريق جديد…', 'New team…') + '</option></select>';
    if (U.teamMode === '__new__') {
      out += '<input id="inpTeam" placeholder="' + t('اسم الفريق', 'Team name') + '" value="' + A.esc(U.teamName) + '" style="margin-top:8px">';
    }
    out += '<div class="note" style="margin-top:8px">' +
      (hasTl ? t('الشيت فيه عمود تيم ليدر — كل صف هيتحسب على فريقه.', 'The sheet has a team leader column — each row follows its own team.')
        : sheetHasArea() ? t('مفيش عمود تيم ليدر — كل صف هيتحسب على منطقته.', 'No team leader column — each row follows its area.')
        : t('مفيش عمود تيم ليدر في الشيت — اختار الفريق من القائمة.', 'No team leader column in this sheet — pick the team from the list.')) +
      '</div></div>';
    return out;
  }

  function previewTable() {
    var p = U.parsed, rows = p.rows.slice(0, 12);
    var head = '<tr><th>' + A.T('date') + '</th><th>' + A.T('team') + '</th><th>' + A.T('areaName') + '</th>' +
      '<th>' + A.T('gov') + '</th><th>' + A.T('empName') + '</th><th>' + A.T('count') + '</th><th>' + A.T('source') + '</th></tr>';
    var body = rows.map(function (r) {
      var cls = A.srcOf(r) === 'visit' ? 'v' : A.srcOf(r) === 'store' ? 'b' : A.srcOf(r) === 'sis' ? 's' : 'o';
      return '<tr><td class="num">' + r.d + '</td><td>' + A.esc(r.team) + '</td><td>' + A.esc(r.area) + '</td>' +
        '<td>' + A.esc(r.gov) + '</td><td>' + A.esc(r.emp) + '</td><td class="num">' + A.fmt(r.n) + '</td>' +
        '<td><span class="pill ' + cls + '">' + A.T(A.srcOf(r)) + '</span></td></tr>';
    }).join('');
    var more = p.rows.length > 12 ? '<tr><td colspan="7" style="color:var(--muted)">+ ' + (p.rows.length - 12) + ' ' + A.T('rowsWord') + '</td></tr>' : '';
    return '<div class="tablewrap"><table class="pv"><thead>' + head + '</thead><tbody>' + body + more + '</tbody></table></div>';
  }

  function summary() {
    var p = U.parsed;
    var tot = p.rows.reduce(function (a, r) { return a + r.n; }, 0);
    var st = p.rows.filter(function (r) { return A.srcOf(r) === 'store'; }).reduce(function (a, r) { return a + r.n; }, 0);
    var vi = p.rows.filter(function (r) { return A.srcOf(r) === 'visit'; }).reduce(function (a, r) { return a + r.n; }, 0);
    var si = p.rows.filter(function (r) { return A.srcOf(r) === 'sis'; }).reduce(function (a, r) { return a + r.n; }, 0);
    var dates = {};
    p.rows.forEach(function (r) { dates[r.d] = 1; });
    return '<div class="kpis" style="margin-top:10px">' +
      '<div class="card kpi"><i class="accent a-teal"></i><div class="lbl">' + A.T('totalWord') + '</div>' +
      '<div class="val num">' + A.fmt(tot) + '</div><div class="sub">' + Object.keys(dates).length + ' ' + A.T('day') + '</div></div>' +
      '<div class="card kpi"><i class="accent a-orange"></i><div class="lbl">' + A.T('colStore') + '</div>' +
      '<div class="val num">' + A.fmt(st) + '</div></div>' +
      '<div class="card kpi"><i class="accent a-sky"></i><div class="lbl">' + A.T('colVisit') + '</div>' +
      '<div class="val num">' + A.fmt(vi) + '</div></div>' +
      (si ? '<div class="card kpi"><i class="accent a-red"></i><div class="lbl">' + A.T('colSis') + '</div>' +
        '<div class="val num">' + A.fmt(si) + '</div></div>' : '') +
      '</div>' +
      ((p.errors && p.errors.length) ? '<div class="errbox" style="margin-top:8px">' +
        t('مش هينفع تحفظ: ', 'Cannot save: ') + p.errors.length +
        t(' سطر فيهم ستور + فيزيت مش مساوي للإجمالي.', ' rows where Store + Visit does not equal the total.') + '</div>' : '') +
      ((p.flagged && p.flagged.length) ? '<div class="note" style="margin-top:8px">' + p.flagged.length +
        t(' سطر ناقص فيه عمود (اتحسب 0) — راجعه.', ' rows missing a column (counted as 0).') + '</div>' : '') +
      (p.bad ? '<div class="note" style="margin-top:8px">' + p.bad +
        t(' صف مش مقروء — هيتجاهل.', ' unreadable rows will be skipped.') + '</div>' : '');
  }

  window.renderUpload = function () {
    A.S.crumb = A.T('uploadTitle');
    var body = '';
    body += '<div class="card" style="padding:13px">' +
      '<div class="sec" style="margin-top:0"><h2>' + A.T('uploadTitle') + '</h2></div>' +
      '<p style="margin:0 0 10px;color:var(--muted);font-size:12px">' +
      t('اختار شيت الطلبات (Excel) — الصفحة بتقرا الأعمدة لوحدها.', 'Pick the requests sheet (Excel) — columns are read automatically.') +
      '</p>' +
      '<div class="btnrow">' +
      '<label class="btn primary" style="flex:1;position:relative;overflow:hidden">' + t('اختار الشيت', 'Pick the sheet') +
      '<input type="file" id="fFile" accept=".xlsx,.csv,.txt" style="position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer"></label>' +
      '</div>' +
      '<div class="note" style="margin-top:10px">' + A.T('fileHint') + '</div>' +
      '</div>' +
      detCard() +
      '<div class="card" style="padding:13px;margin-top:10px">' +
      '<div class="readline"><b>' + t('شيت الـHC (اختياري)', 'HC sheet (optional)') + '</b></div>' +
      '<div class="readline" style="color:var(--muted);font-weight:600">' +
      t('بيدّي كل موظف تيم ليدر ومحافظة وأريا، وبيفتح فلتر التيم ليدر والمحافظة والموظف.',
        'Gives each employee a team leader, governorate and area, and unlocks the TL / governorate / employee filter.') +
      '</div>' +
      (hcStatus()) +
      '<div class="btnrow" style="margin-top:10px">' +
      '<label class="btn primary" style="flex:1;position:relative;overflow:hidden">' + t('ارفع شيت الـHC', 'Upload HC sheet') +
      '<input type="file" id="fHc" accept=".xlsx,.csv,.txt" style="position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer"></label>' +
      (A.S.hc && A.S.hc.rows && A.S.hc.rows.length ? '<button class="btn ghost" id="btnHcClear">' + t('امسح', 'Remove') + '</button>' : '') +
      '</div></div>' + namesCard();

    if (U.parsed) {
      var nRows = U.parsed.rows.length;
      var tot = U.parsed.rows.reduce(function (a, r) { return a + r.n; }, 0);
      var emps = {}, dates = {};
      U.parsed.rows.forEach(function (r) { emps[A.empKey(r)] = 1; dates[r.d] = 1; });
      body += '<div class="card" style="padding:12px">' +
        '<div class="readline"><b>' + A.esc(U.fileName) + '</b></div>' +
        '<div class="readline">' + A.fmt(tot) + t(' طلب · ', ' requests · ') + A.fmt(Object.keys(emps).length) +
        t(' موظف · ', ' employees · ') + A.fmt(Object.keys(dates).length) + t(' يوم', ' days') + '</div>' +
        '<div class="readline" style="color:var(--muted);font-weight:600">' +
        t('الأعمدة اتقريت لوحدها. راجع الأرقام فوق وبعدين اضغط حفظ.',
          'Columns were read automatically. Check the numbers above, then save.') + '</div>' +
        '<div class="btnrow" style="margin-top:10px">' +
        '<button class="btn primary wide" id="btnSaveFile">' + t('حفظ الأرقام', 'Save') + '</button>' +
        '<button class="btn wide ghost" id="btnReset">' + A.T('cancel') + '</button></div>' +
        '</div>' +
        '<details class="adv"><summary>' + t('إعدادات متقدمة (مش محتاجها في العادي)', 'Advanced (not needed normally)') + '</summary>' +
        '<div class="card" style="padding:10px;margin-top:8px">' + teamUI() + shapeUI() + mapUI() + '</div>' +
        '<div class="card" style="padding:10px;margin-top:8px">' + previewTable() + summary() +
        '<div class="field" style="margin-top:10px"><label>' + t('طريقة الحفظ', 'Save mode') + '</label>' +
        '<select id="selMode">' +
        '<option value="update"' + (U.mode === 'update' ? ' selected' : '') + '>' + A.T('modeUpdate') + '</option>' +
        '<option value="replace"' + (U.mode === 'replace' ? ' selected' : '') + '>' + A.T('modeReplace') + '</option>' +
        '<option value="merge"' + (U.mode === 'merge' ? ' selected' : '') + '>' + A.T('modeMerge') + '</option>' +
        '</select></div></div>' +
        '</details>';
    }
    return '<div class="col">' + body + '</div>';
  };

  function namesCard() {
    if (!window.DET) return '';
    var D = window.DET, ar = A.S.lang === 'ar';
    var rows = ['requests', 'kpi', 'visits'].map(function (k) {
      return '<div style="padding:7px 0;border-top:1px solid var(--line)">' +
        '<div style="font-size:12.5px;font-weight:800;color:var(--head)">' + A.esc(D.label(k, A.S.lang)) + '</div>' +
        '<div style="font-size:11px;font-weight:600;color:var(--muted);line-height:1.7;margin-top:1px">' +
        (D.patterns[k] || []).map(function (x) { return '<div style="direction:ltr;unicode-bidi:plaintext;text-align:left">' + A.esc(x) + '</div>'; }).join('') + '</div></div>';
    }).join('');
    return '<div class="card" style="padding:12px;margin-top:10px">' +
      '<div class="readline"><b>' + t('أسماء الملفات المتفق عليها', 'Agreed file names') + '</b></div>' +
      '<div class="readline" style="color:var(--muted);font-weight:600;font-size:11.5px">' +
      t('لو اسم الملف فيه الكلمة دي بيفتح الداشبورد بتاعها، ولو الاسم مش معروف بيقرا الأعمدة ويحدد لوحده.',
        'If the file name carries that word it opens its dashboard; an unknown name falls back to reading the columns.') +
      '</div>' + rows + '</div>';
  }

  function detCard() {
    if (!U.det || !U.det.type || !window.DET) return '';
    var D = window.DET, ar = A.S.lang === 'ar';
    var how = U.det.by === 'name' ? t('اتعرف من اسم الملف', 'detected from the file name')
      : U.det.by === 'headers' ? t('اتعرف من أعمدة الشيت', 'detected from the columns')
        : t('متحدد يدوي', 'set by hand');
    var chips = ['requests', 'kpi', 'visits'].map(function (k) {
      return '<button class="chip' + (U.det.type === k ? ' on' : '') + '" data-type="' + k + '" style="font-size:11.5px">' +
        A.esc(D.label(k, A.S.lang)) + '</button>';
    }).join('');
    var clash = U.det.by === 'name' && U.det.headerType && U.det.headerType !== U.det.type;
    return '<div class="card" style="padding:12px;margin-top:10px">' +
      '<div class="readline"><b>' + t('نوع الشيت', 'Sheet type') + '</b><span class="pill o">' + A.esc(D.label(U.det.type, A.S.lang)) + '</span></div>' +
      '<div class="readline" style="color:var(--muted);font-weight:600;font-size:11.5px">' + A.esc(how) + (U.fileName ? ' · ' + A.esc(U.fileName) : '') + '</div>' +
      '<div class="btnrow" style="gap:6px;margin-top:8px;flex-wrap:wrap">' + chips + '</div>' +
      (clash ? '<div class="errbox" style="margin-top:8px;font-size:11.5px">' +
        t('اسم الملف بيقول ', 'The file name says ') + A.esc(D.label(U.det.type, A.S.lang)) +
        t(' والأعمدة بتقول ', ' but the columns say ') + A.esc(D.label(U.det.headerType, A.S.lang)) +
        t('. لو مش صح غيّره من فوق.', '. Change it above if that is wrong.') + '</div>' : '') +
      '</div>';
  }

  function hcStatus() {
    var hc = A.S.hc;
    if (!hc || !hc.rows || !hc.rows.length) return '';
    var st = A.hcStats ? A.hcStats() : null;
    var areas = A.hcAreas ? A.hcAreas() : [];
    var out = '<div class="readline" style="color:var(--ok)"><b>' +
      t('الـHC محمّل', 'HC loaded') + '</b> · ' + A.esc(hc.file || '') + ' · ' +
      A.fmt(hc.rows.length) + t(' موظف', ' employees') + '</div>';
    if (areas.length > 1) {
      out += '<div class="readline"><b>' + t('منطقة التقرير', 'Report area') + '</b>' +
        '<select id="hcArea" class="inp" style="max-width:58%;padding:6px 8px;font-family:inherit;font-size:12px;font-weight:700">' +
        areas.map(function (a) {
          return '<option value="' + A.esc(a.name) + '"' + (a.name === (A.S.hcArea || '') ? ' selected' : '') + '>' +
            A.esc(a.name) + ' (' + A.fmt(a.n) + ')</option>';
        }).join('') + '</select></div>';
    }
    if (st) {
      out += '<div class="readline" style="margin-top:6px"><b>' + A.esc(st.area) + '</b>' +
        '<span class="pill o">' + A.fmt(st.people) + t(' موظف', ' people') + '</span></div>';
      out += '<div class="readline" style="color:var(--muted);font-weight:700">' +
        A.fmt(st.withReq.length) + t(' عندهم طلبات النهاردة · ', ' with requests · ') +
        A.fmt(st.noReq.length) + t(' من غير طلبات', ' with none') + '</div>';
      if (st.noReq.length) {
        out += '<div class="readline" style="color:var(--muted);font-weight:800;margin-top:4px">' +
          t('من غير طلبات في الشيت:', 'No requests in the sheet:') + '</div>' +
          '<div style="max-height:132px;overflow:auto;font-size:11.5px;font-weight:700;line-height:1.85;padding-inline-start:4px">' +
          st.noReq.map(function (p) {
            return A.esc(p.name) + ' <span style="color:var(--muted);font-weight:600">' + A.esc(p.hrid) + '</span>';
          }).join('<br>') + '</div>';
      }
      if (st.withReq.length) {
        out += '<div class="readline" style="color:var(--muted);font-weight:800;margin-top:6px">' +
          t('اللي ليهم طلبات:', 'With requests:') + '</div>' +
          '<div style="font-size:11.5px;font-weight:700;line-height:1.85;padding-inline-start:4px">' +
          st.withReq.map(function (p) {
            return A.esc(p.name) + ' <span style="color:var(--muted);font-weight:600">' + A.esc(p.hrid) + '</span>' +
              ' · ' + A.fmt(p.rows) + (p.how === 'name' && p.sheetId ? ' <span style="color:#b45309">(' + A.esc(p.sheetId) + ')</span>' : '');
          }).join('<br>') + '</div>';
      }
      if (st.outsideRows) {
        out += '<div class="readline" style="color:#b45309;font-weight:800;margin-top:6px">' +
          A.fmt(st.outsideRows) + t(' طلب لموظفين بره منطقتك', ' requests for people outside your area') + '</div>';
      }
      out += '<div class="readline" style="color:var(--muted);font-weight:700;margin-top:6px">' +
        t('الـHC للتعريف بس — الفلتر اللي تختاره إنت هو اللي بيحكم الداشبورد.', 'The HC is for identification only - your own filter decides what the dashboard shows.') + '</div>';
    }
    return out;
  }

  var HC_ALIAS = {
    hrid: ['hrid', 'hr id', 'الرقم الوظيفي', 'رقم الموظف', 'كود الموظف', 'id', 'employee id'],
    emp: ['اسم الموظف', 'الموظف', 'اسم المندوب', 'المندوب', 'employee name', 'employee', 'name', 'staff'],
    tl: ['تيم ليدر', 'التيم ليدر', 'team leader', 'tl', 'leader', 'قائد الفريق'],
    gov: ['المحافظة', 'محافظة', 'governorate', 'gov', 'city'],
    area: ['المنطقة', 'الأريا', 'الارياء', 'ارياء', 'area']
  };
  function hcMap(headers) {
    var out = {}, used = {};
    Object.keys(HC_ALIAS).forEach(function (k) {
      var al = HC_ALIAS[k].map(normH);
      for (var i = 0; i < headers.length; i++) {
        if (used[i]) continue;
        var h = normH(headers[i]);
        if (!h) continue;
        if (al.indexOf(h) >= 0) { out[k] = i; used[i] = 1; return; }
      }
    });
    // second pass: partial match for anything still missing
    Object.keys(HC_ALIAS).forEach(function (k) {
      if (out[k] !== undefined) return;
      var al = HC_ALIAS[k].map(normH);
      for (var i = 0; i < headers.length; i++) {
        if (used[i]) continue;
        var h = normH(headers[i]);
        if (!h) continue;
        for (var j = 0; j < al.length; j++) {
          if (al[j].length > 3 && (h.indexOf(al[j]) >= 0 || al[j].indexOf(h) >= 0)) { out[k] = i; used[i] = 1; return; }
        }
      }
    });
    if (out.area === undefined) {
      for (var i2 = 0; i2 < headers.length; i2++) {
        if (used[i2]) continue;
        if (/region/i.test(String(headers[i2] || ''))) { out.area = i2; used[i2] = 1; break; }
      }
    }
    return out;
  }
  function readHc(file) {
    return window.XL.readFile(file).then(function (res) {
      var map = hcMap(res.headers || []);
      if (map.hrid === undefined && map.emp === undefined) throw new Error('no id column');
      var rows = [];
      (res.rows || []).forEach(function (raw) {
        if (!raw || !raw.length) return;
        var o = {
          hrid: map.hrid !== undefined ? cell(raw, map.hrid) : '',
          emp: map.emp !== undefined ? cell(raw, map.emp) : '',
          tl: map.tl !== undefined ? cell(raw, map.tl) : '',
          gov: map.gov !== undefined ? cell(raw, map.gov) : '',
          area: map.area !== undefined ? cell(raw, map.area) : ''
        };
        if (!o.hrid && !o.emp) return;
        if (o.tl === '—' || o.tl === '-') o.tl = '';
        rows.push(o);
      });
      /* only HRID + name + team leader + governorate + area are kept - never IDs, e-mails or phones */
      A.S.hc = { rows: rows, file: file.name, at: Date.now(), map: map };
      A.applyHc();
      var idx = A.hcIndex ? A.hcIndex() : {}, seen = {}, hit = 0;
      A.S.rows.forEach(function (r) {
        var k = String(r.hrid || '').trim();
        if (!k || seen[k]) return;
        seen[k] = 1;
        if (idx['h:' + k]) hit++;
      });
      A.save();
      return { n: rows.length, hit: hit, people: Object.keys(seen).length };
    });
  }

  function bind() {
    var f = document.getElementById('fFile');
    if (f) f.onchange = function (e) {
      var file = e.target.files[0]; if (!file) return;
      U.fileName = file.name;
      A.toast('…');
      window.XL.readFile(file).then(function (res) {
        U.headers = res.headers || [];
        U.rows = res.rows || [];
        U.map = autoMap(U.headers);
        U.det = window.DET ? window.DET.detect(file.name, U.headers) : null;
        if (U.det && U.det.type === 'kpi') U.shape = 'rows';
        if (U.det && U.det.type === 'visits') U.shape = 'request';
        if (REQUIRED.some(function (k) { return U.map[k] < 0; })) {
          var saved = fromSaved(U.headers);
          if (saved) U.map = saved;
        }
        U.shape = (U.det && U.det.type === 'kpi') ? 'rows' : (U.det && U.det.type === 'visits') ? 'request' : detectShape();
        U.teamMode = ''; U.teamName = ''; U.dropLegacy = false;
        normalize(); A.render();
      }).catch(function (err) {
        A.toast(A.T('badFile') + ': ' + (err && err.message ? err.message : ''), true);
      });
    };
    var hc = document.getElementById('fHc');
    if (hc) hc.onchange = function (e) {
      var file = e.target.files[0]; if (!file) return;
      A.toast('…');
      readHc(file).then(function (r) {
        A.toast(t('HC: ', 'HC: ') + A.fmt(r.n) + t(' موظف · اتطابق ', ' employees · matched ') + A.fmt(r.hit));
        A.render();
      }).catch(function (err) {
        A.toast(t('مش عارف أقرا شيت الـHC', 'Could not read the HC sheet'), true);
      });
    };
    var hsel = document.getElementById('hcArea');
    if (hsel) hsel.onchange = function () {
      A.S.hcArea = this.value;
      A.applyHc();
      A.save(); A.render();
    };
    var hcc = document.getElementById('btnHcClear');
    if (hcc) hcc.onclick = function () {
      A.S.hc = null;
      A.S.rows.forEach(function (r) { r.tl = ''; r.gov = '—'; r.team = r.area || '—'; });
      A.save(); A.render();
    };

    var tpl = document.getElementById('btnTpl');
    if (tpl) tpl.onclick = function () {
      var head = ['Date', 'Area', 'Team Leader', 'Employee Name', 'HRID', 'Requests Count', 'Store', 'visit', 'Notes'];
      var ex = [A.todayISO(), 'Canal', 'Ahmed Saber', 'Mohamed Sayed', 'HR1001', 3, 1, 2, ''];
      var blob = window.XL.buildXlsx([{ name: 'Requests', rows: [head, ex] }]);
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'requests-template.xlsx';
      a.click();
    };
    var sel = document.querySelectorAll('[data-map]');
    for (var i = 0; i < sel.length; i++) {
      sel[i].onchange = function () {
        U.map[this.getAttribute('data-map')] = +this.value;
        normalize(); A.render();
      };
    }
    var segs = document.querySelectorAll('[data-shape]');
    for (var q = 0; q < segs.length; q++) {
      segs[q].onclick = function () { U.shape = this.getAttribute('data-shape'); normalize(); A.render(); };
    }
    var st = document.getElementById('selTeam');
    if (st) st.onchange = function () { U.teamMode = this.value; if (this.value !== '__new__') U.teamName = ''; stamp(); A.render(); };
    var it = document.getElementById('inpTeam');
    if (it) it.oninput = function () { U.teamName = this.value; stamp(); };
    var ds = document.getElementById('selDefSrc');
    if (ds) ds.onchange = function () { U.defSrc = this.value; normalize(); A.render(); };
    var sm = document.getElementById('selMode');
    if (sm) sm.onchange = function () { U.mode = this.value; };
    var ty = document.querySelectorAll('[data-type]');
    for (var y = 0; y < ty.length; y++) {
      ty[y].onclick = function () {
        U.det = U.det || {};
        U.det.type = this.getAttribute('data-type');
        U.det.by = 'manual';
        U.shape = U.det.type === 'kpi' ? 'rows' : U.det.type === 'visits' ? 'request' : 'rows';
        normalize(); A.render();
      };
    }
    var bs = document.getElementById('btnSaveFile');
    if (bs) bs.onclick = saveFile;
    var br = document.getElementById('btnReset');
    if (br) br.onclick = function () { U.parsed = null; U.rows = []; U.headers = []; A.render(); };
  }

  /* ---------- plan ---------- */
  function reqKeyOf(r) {
    var q = r && r.reqno != null ? String(r.reqno).trim() : '';
    return q ? 'q:' + q.toUpperCase() : '';
  }
  function keyOf(r) { return reqKeyOf(r) || A.rowKey(r); }

  /* same request number = same request: counted once, whatever file it came in */
  function mergeIncoming(rows) {
    var map = {}, order = [], dup = 0, seen = {};
    A.S.rows.forEach(function (r) { var q = reqKeyOf(r); if (q) seen[q] = 1; });
    rows.forEach(function (r) {
      var q = reqKeyOf(r);
      if (q) {
        if (seen[q]) { dup++; return; }
        seen[q] = 1;
        var cq = {};
        for (var pq in r) if (Object.prototype.hasOwnProperty.call(r, pq)) cq[pq] = r[pq];
        map[q] = cq; order.push(q);
        return;
      }
      var k = A.rowKey(r);
      var hit = map[k];
      if (hit) {
        hit.n += r.n;
        if (r.tm) hit.tm = hit.tm ? (hit.tm + ',' + r.tm) : r.tm;
        if (r.note && String(hit.note).indexOf(r.note) < 0) hit.note = (hit.note ? hit.note + ' · ' : '') + r.note;
        dup++;
      } else {
        var c = {};
        for (var p in r) if (Object.prototype.hasOwnProperty.call(r, p)) c[p] = r[p];
        map[k] = c; order.push(k);
      }
    });
    return { rows: order.map(function (k) { return map[k]; }), dup: dup };
  }

  function buildPlan() {
    var S = A.S, mode = U.mode || 'update';
    stamp();
    var inc = mergeIncoming(U.parsed.rows);
    var dates = {}, teams = {}, areas = {}, srcs = {};
    inc.rows.forEach(function (r) {
      dates[r.d] = 1; teams[r.team] = 1; areas[A.normKey(r.area)] = 1;
      var sc = A.srcOf(r);
      if (sc !== 'other') srcs[sc] = 1;
    });
    /* rows saved before request numbers existed cannot be matched to this file */
    var legacyRows = [];
    if (inc.rows.some(function (r) { return reqKeyOf(r); })) {
      S.rows.forEach(function (r) { if (!reqKeyOf(r) && dates[r.d]) legacyRows.push(r); });
    }
    var legacyIds = {};
    legacyRows.forEach(function (r) { legacyIds[r.id] = 1; });
    var dropLegacy = !!U.dropLegacy && legacyRows.length > 0;

    var srcList = Object.keys(srcs);
    var singleSrc = srcList.length === 1 ? srcList[0] : null;

    // removal only happens in the explicit "replace" mode (one day + one team)
    function inScope(r) {
      if (mode !== 'replace') return false;
      if (!dates[r.d]) return false;
      return !!teams[A.teamOf(r)];
    }
    var scopeRows = S.rows.filter(inScope);
    var scopeKeys = {}, incKeys = {}, existingKeys = {};
    scopeRows.forEach(function (r) { scopeKeys[A.rowKey(r)] = 1; });
    S.rows.forEach(function (r) { existingKeys[keyOf(r)] = 1; });
    inc.rows.forEach(function (r) { incKeys[A.rowKey(r)] = 1; });
    var incQ = {};
    inc.rows.forEach(function (r) { var q = reqKeyOf(r); if (q) incQ[q] = 1; });
    var upd = 0, nw = 0;
    inc.rows.forEach(function (r) { if (existingKeys[keyOf(r)]) upd++; else nw++; });
    var removed = scopeRows.filter(function (r) {
      var q = reqKeyOf(r);
      if (q) return !incQ[q];
      return !incKeys[A.rowKey(r)];
    });
    var removeIds = {};
    removed.forEach(function (r) { removeIds[r.id] = 1; });

    var upId = 'up' + Date.now().toString(36);
    var result = S.rows.filter(function (r) { return !removeIds[r.id] && !(dropLegacy && legacyIds[r.id]); }).map(function (r) {
      var c = {}; for (var p in r) if (Object.prototype.hasOwnProperty.call(r, p)) c[p] = r[p]; return c;
    });
    var idx = {};
    result.forEach(function (r) { idx[keyOf(r)] = r; });
    inc.rows.forEach(function (r, i) {
      var hit = idx[keyOf(r)];
      if (hit) {
        if (mode === 'merge') hit.n = A.num(hit.n) + r.n;
        else {
          hit.n = r.n;
          hit.area = r.area || hit.area; hit.gov = r.gov || hit.gov; hit.tl = r.tl || hit.tl;
          hit.hrid = r.hrid || hit.hrid; hit.team = r.team || hit.team;
          if (r.tm) hit.tm = r.tm;
          if (r.note) hit.note = r.note;
        }
        hit.up = upId;
      } else {
        var nr = {};
        for (var p in r) if (Object.prototype.hasOwnProperty.call(r, p)) nr[p] = r[p];
        nr.id = 'r' + Date.now().toString(36) + '_' + i; nr.up = upId;
        result.push(nr); idx[keyOf(nr)] = nr;
      }
    });

    var sumD = function (arr, d) {
      return arr.filter(function (r) { return r.d === d; }).reduce(function (a, r) { return a + A.num(r.n); }, 0);
    };
    var perDate = Object.keys(dates).sort().map(function (d) {
      return { d: d, before: sumD(S.rows, d), after: sumD(result, d) };
    });

    return {
      mode: mode, result: result, upId: upId, upd: upd, nw: nw, dup: inc.dup, removed: removed.length,
      legacy: dropLegacy ? 0 : legacyRows.length, legacyDrop: dropLegacy,
      hasQ: inc.rows.some(function (r) { return reqKeyOf(r); }),
      fileDates: (function () {
        var fd = {};
        ((U.parsed && U.parsed.rows) || []).forEach(function (r) { if (r.d) fd[r.d] = 1; });
        return Object.keys(fd).sort();
      })(),
      rowsN: inc.rows.length, addN: inc.rows.reduce(function (a, r) { return a + r.n; }, 0),
      perDate: perDate, team: teamLabel(), dates: Object.keys(dates).sort(), singleSrc: singleSrc,
      removedList: removed.slice(0, 30).map(function (r) {
        return { emp: r.emp, d: r.d, n: A.num(r.n), src: A.srcOf(r) === 'store' ? 'Store' : 'Visit' };
      })
    };
  }

  function showErrors(list) {
    var sheet = document.getElementById('sheet');
    sheet.innerHTML = '<div class="panel"><h3>' + t('السطور فيها فرق', 'Rows do not add up') + '</h3>' +
      '<p>' + t('ستور + فيزيت لازم يساوي الإجمالي. صحّح الشيت وارفعه تاني — مفيش حاجة اتحفظت.',
        'Store + Visit must equal the total. Fix the sheet and upload again — nothing was saved.') + '</p>' +
      '<div class="list">' + list.slice(0, 40).map(function (x) {
        return '<div class="rowline"><span>' + A.esc(x.emp) + ' <small style="color:var(--muted)">' + A.esc(x.d) + '</small></span>' +
          '<b class="num" dir="ltr">' + A.fmt(x.n) + ' ≠ ' + A.fmt(x.st) + ' + ' + A.fmt(x.vi) +
          ' <span style="color:var(--red)">(' + (x.diff > 0 ? '+' : '') + A.fmt(x.diff) + ')</span></b></div>';
      }).join('') + '</div>' +
      '<div class="btnrow"><button class="btn wide" id="eClose">' + A.T('close') + '</button></div></div>';
    sheet.hidden = false;
    function close() { sheet.hidden = true; sheet.innerHTML = ''; }
    sheet.onclick = function (e) { if (e.target === sheet) close(); };
    document.getElementById('eClose').onclick = close;
  }

  function saveFile() {
    var p = U.parsed;
    if (!p || !p.rows.length) { A.toast(A.T('badFile'), true); return; }
    if (p.errors && p.errors.length) { showErrors(p.errors); return; }
    if (REQUIRED.some(function (k) { return !U.map || U.map[k] < 0; })) { A.toast(A.T('noCols'), true); return; }
    if (U.teamMode === '__new__' && !String(U.teamName || '').trim()) { A.toast(A.T('noTeam'), true); return; }
    showConfirm(buildPlan());
  }

  function showConfirm(plan) {
    var sheet = document.getElementById('sheet');
    var modeNote = plan.mode === 'replace'
      ? t('استبدال كامل ليوم/فريق: هيمسح صفوف اليوم للفريق ده اللي مش في الملف (شوف الأسماء فوق). باقي الفرق والتواريخ مش هتتلمس.',
        'Full replace for this day/team: rows of that team on that day that are not in the file are removed (see the list above). Other teams and dates are untouched.')
      : plan.mode === 'merge'
        ? t('بدون استبدال: الأعداد هتتجمع على الموجود (لو رفعت نفس الملف مرتين هتتحسب مرتين).',
          'No replace: counts add to what is stored (uploading the same file twice doubles it).')
        : plan.hasQ
        ? t('تحديث: كل طلب بيتطابق برقم الطلب. اللي رقمه محفوظ قبل كده مش هيتحسب تاني، والباقي بيتضاف — مفيش حذف.',
          'Update: every request matches by its request number. Numbers already saved are not counted again, the rest are added — nothing is deleted.')
        : t('تحديث: بيتحدّث بس اللي مفتاحه موجود في الملف (نفس التاريخ والموظف والفريق). أي صف قديم مش في الملف بيفضل زي ما هو — مفيش حذف.',
          'Update: only rows whose key exists in the file are changed. Old rows not in the file stay as they are — nothing is deleted.');

    sheet.innerHTML = '<div class="panel">' +
      '<h3>' + t('تأكيد الحفظ', 'Confirm save') + '</h3>' +
      '<p>' + A.esc(plan.team) + ' · ' + (plan.fileDates && plan.fileDates.length > plan.dates.length
        ? t(plan.fileDates.length + ' يوم في الملف · ' + plan.dates.length + ' فيه جديد',
            plan.fileDates.length + ' days in the file · ' + plan.dates.length + ' with new rows')
        : plan.dates.length + ' ' + A.T('day')) + '</p>' +
      '<div class="kpis" style="margin:2px 0 12px">' +
      '<div class="card kpi"><i class="accent a-teal"></i><div class="lbl">' + A.T('newWord') + '</div><div class="val num">' + A.fmt(plan.nw) + '</div></div>' +
      '<div class="card kpi"><i class="accent a-sky"></i><div class="lbl">' + A.T('updWord') + '</div><div class="val num">' + A.fmt(plan.upd) + '</div></div>' +
      '<div class="card kpi"><i class="accent a-orange"></i><div class="lbl">' + A.T('dupWord') + '</div><div class="val num">' + A.fmt(plan.dup) + '</div></div>' +
      '<div class="card kpi"><i class="accent a-red"></i><div class="lbl">' + A.T('remWord') + '</div><div class="val num">' + A.fmt(plan.removed) + '</div></div>' +
      '</div>' +
      '<div class="sec" style="margin:14px 0 6px"><h2>' + t('إجمالي اليوم قبل / بعد', 'Day total before / after') + '</h2></div>' +
      '<div class="list">' + plan.perDate.map(function (x) {
        var diff = x.after - x.before;
        return '<div class="cmp"><div class="k">' + A.esc(x.d) + '</div>' +
          '<div class="a num">' + A.fmt(x.before) + '</div>' +
          '<div class="dd ' + (diff > 0 ? 'up' : diff < 0 ? 'dn' : 'fl') + '" dir="ltr">' +
          (diff > 0 ? '+' : diff < 0 ? '−' : '') + A.fmt(Math.abs(diff)) + '</div>' +
          '<div class="b num">' + A.fmt(x.after) + '</div></div>';
      }).join('') + '</div>' +
      ((plan.mode === 'replace' && plan.removedList && plan.removedList.length) ? '<div class="errbox" style="margin-top:10px">' +
        t('هيتشال ', 'Will be removed: ') + plan.removed + t(' صف', ' rows') + '<br>' +
        plan.removedList.map(function (x) { return A.esc(x.emp) + ' · ' + A.esc(x.d) + ' · ' + x.src + ' ' + A.fmt(x.n); }).join('<br>') +
        (plan.removed > plan.removedList.length ? '<br>…' : '') + '</div>' : '') +
      (plan.legacy > 0 ? '<div class="errbox" style="margin-top:10px">' +
        t('في ' + A.fmt(plan.legacy) + ' صف قديم على نفس الأيام اتحفظ قبل ما نبدأ نحسب أرقام الطلبات، فمش هنعرف نطابقه. لو ده نفس الشيت هيتكرر.',
          A.fmt(plan.legacy) + ' old rows on the same days were saved before request numbers were tracked, so they cannot be matched. If this is the same sheet they will double.') +
        '<div class="btnrow" style="margin-top:8px"><button class="btn sm" id="cDropLegacy">' +
        t('امسح الصفوف القديمة دي', 'Drop those old rows') + '</button></div></div>' : '') +
      (plan.hasQ
        ? '<div class="note" style="margin-top:10px">' + t('نفس رقم الطلب بيتحسب مرة واحدة بس — لو رفعت نفس الشيت تاني أو شيت أوسع، الجديد بس هو اللي بيتضاف ومفيش يوم بيتكرر.',
          'Same request number counts once: re-uploading the same sheet or a wider one adds only what is new, and no day is duplicated.') + '</div>'
        : '') +
      '<div class="note" style="margin-top:10px">' + modeNote + '</div>' +
      '<div class="btnrow"><button class="btn primary wide" id="cGo">' + t('تأكيد الحفظ', 'Confirm save') + '</button>' +
      '<button class="btn wide ghost" id="cNo">' + A.T('cancel') + '</button></div></div>';
    sheet.hidden = false;
    function close() { sheet.hidden = true; sheet.innerHTML = ''; sheet.onclick = null; }
    sheet.onclick = function (e) { if (e.target === sheet) close(); };
    document.getElementById('cNo').onclick = close;
    var dl = document.getElementById('cDropLegacy');
    if (dl) dl.onclick = function () { U.dropLegacy = true; close(); showConfirm(buildPlan()); };
    document.getElementById('cGo').onclick = function () { close(); applySave(plan); };
  }

  function applySave(plan) {
    var S = A.S;
    S.rows = plan.result;
    S.uploads = Array.isArray(S.uploads) ? S.uploads : [];
    S.uploads.unshift({
      id: plan.upId, file: U.fileName, team: plan.team, dates: plan.dates,
      rows: plan.rowsN, n: plan.addN, at: Date.now(), mode: plan.mode
    });
    if (S.uploads.length > 120) S.uploads = S.uploads.slice(0, 120);
    var saved = {};
    FIELDS.forEach(function (f) {
      var idx = U.map[f[0]];
      saved[f[0]] = idx >= 0 ? String(U.headers[idx] || '').trim() : '';
    });
    S.mapping = saved;
    S.sheetType = (U.det && U.det.type) || 'requests';
    S.fileName = U.fileName || '';
    S.detectedBy = (U.det && U.det.by) || '';
    if (plan.perDate.length) S.date = plan.perDate[plan.perDate.length - 1].d;
    A.save();
    U.parsed = null; U.rows = []; U.headers = []; U.teamMode = ''; U.teamName = ''; U.dropLegacy = false;
    A.toast(A.T('savedOk') + ' · +' + A.fmt(plan.nw) + ' ' + A.T('newWord') + ' · ' + A.fmt(plan.upd) + ' ' + A.T('updWord'));
    A.S.f = { src: '', area: '', gov: '', tl: '', team: '', emp: '' };
    if (A.applyHc) A.applyHc();
    if (A.defaultArea) A.defaultArea();
    A.go('home');
  }

  window.__up = { U: U, autoMap: autoMap, normalize: normalize, detectShape: detectShape, mergeIncoming: mergeIncoming, buildPlan: buildPlan, applySave: applySave, reqKeyOf: reqKeyOf, readHc: readHc, hcMap: hcMap };

  var prevAfter = window.afterRender;
  window.afterRender = function () {
    if (A.S.view === 'upload') { bind(); return; }
    if (A.S.view === 'add' && window.afterRenderAdd) { window.afterRenderAdd(); return; }
    if (prevAfter) prevAfter();
  };
})();
