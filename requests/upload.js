/* upload.js — file upload, team tagging, auto column mapping, preview, add/update save */
(function () {
  'use strict';
  var A = window.APP;
  var U = {
    headers: [], rows: [], map: null, parsed: null, mode: 'update',
    fileName: '', teamMode: '', teamName: ''
  };

  var FIELDS = [
    ['date', 'date'], ['area', 'areaName'], ['tl', 'tlName'], ['emp', 'empName'],
    ['hrid', 'hrid'], ['n', 'count'], ['src', 'source'],
    ['rev', 'revenue'], ['pos', 'pos'], ['leads', 'leads'], ['note', 'note']
  ];
  var CORE = ['date', 'area', 'tl', 'emp', 'hrid', 'n', 'src', 'note'];
  var ALIAS = {
    date: ['التاريخ', 'تاريخ', 'اليوم', 'date', 'day'],
    area: ['Area', 'الأريا', 'الارياء', 'ارياء', 'الأرياء', 'المنطقة', 'المنطقه', 'region'],
    tl: ['Team Leader', 'تيم ليدر', 'التيم ليدر', 'القائد', 'قائد الفريق', 'teamleader', 'tl', 'leader'],
    emp: ['Employee Name', 'اسم الموظف', 'الموظف', 'اسم المندوب', 'المندوب', 'الاسم', 'employee', 'name', 'staff', 'rep'],
    hrid: ['HRID', 'الرقم الوظيفي', 'كود الموظف', 'id', 'employee id'],
    n: ['Requests Count', 'عدد الطلبات', 'الطلبات', 'عدد', 'العدد', 'requests', 'request', 'count', 'qty', 'orders',
      'new submission', 'newsubmission', 'submission'],
    src: ['Source', 'المصدر', 'مصدر', 'type', 'نوع'],
    rev: ['Revenue', 'الإيراد', 'الايراد', 'الإيرادات', 'الايرادات', 'sales', 'المبيعات', 'بيع'],
    pos: ['POS', 'POS Acceptance', 'acceptance', 'acceptance rate', 'نسب القبول', 'القبول', 'نسبة القبول'],
    leads: ['Leads', 'Lead', 'ليدز', 'العملاء المحتملين', 'عميل محتمل'],
    note: ['Notes', 'ملاحظات', 'ملاحظة', 'note', 'comment', 'comments']
  };
  var REQUIRED = ['date', 'emp', 'n'];

  function t(ar, en) { return A.S.lang === 'ar' ? ar : en; }
  function normH(s) { return A.normKey(s).replace(/\s+/g, ''); }

  function autoMap(headers) {
    var map = {}, used = {};
    FIELDS.forEach(function (f) {
      var key = f[0], aliases = ALIAS[key].map(normH), found = -1;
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
            if (aliases[k].length > 2 && (hj.indexOf(aliases[k]) >= 0 || aliases[k].indexOf(hj) >= 0)) { found = j; break; }
          }
        }
      }
      if (found >= 0) { map[key] = found; used[found] = 1; }
      else map[key] = -1;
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

  function normalize() {
    var map = U.map, out = [], bad = 0;
    U.rows.forEach(function (raw, i) {
      if (!raw || !raw.length) return;
      var d = parseDate(cell(raw, map.date));
      var emp = cell(raw, map.emp);
      if (!d || !emp) { bad++; return; }
      var srcRaw = cell(raw, map.src);
      var srcKey = A.srcOf({ src: srcRaw });
      out.push({
        id: 'u' + Date.now().toString(36) + i, d: d,
        area: cell(raw, map.area) || '—', tl: cell(raw, map.tl) || '—', team: '',
        emp: emp, hrid: cell(raw, map.hrid), n: A.num(cell(raw, map.n)),
        rev: A.dec(cell(raw, map.rev)), pos: A.dec(cell(raw, map.pos)), leads: A.dec(cell(raw, map.leads)),
        src: srcKey === 'visit' ? 'Visit' : srcKey === 'branch' ? 'Branch' : '',
        note: cell(raw, map.note), up: '', demo: false
      });
    });
    U.parsed = { rows: out, bad: bad };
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
  function defaultTeamMode() {
    if (sheetHasTl()) return '__sheet__';
    var k = knownTeams();
    return k.length === 1 ? k[0] : '__new__';
  }
  function teamOf(r) {
    if (U.teamMode === '__sheet__') return (r.tl && r.tl !== '—') ? r.tl : (r.area || '—');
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

  function teamUI() {
    var k = knownTeams();
    var hasTl = sheetHasTl();
    var out = '<div class="field"><label>' + A.T('team') + ' *</label><select id="selTeam">';
    if (hasTl) out += '<option value="__sheet__"' + (U.teamMode === '__sheet__' ? ' selected' : '') + '>' +
      t('من الشيت (عمود التيم ليدر)', 'From the sheet (team leader column)') + '</option>';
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
        : t('مفيش عمود تيم ليدر في الشيت — اختار الفريق من القائمة.', 'No team leader column in this sheet — pick the team from the list.')) +
      '</div></div>';
    return out;
  }

  function previewTable() {
    var p = U.parsed, rows = p.rows.slice(0, 12);
    var head = '<tr><th>' + A.T('date') + '</th><th>' + A.T('team') + '</th><th>' + A.T('areaName') + '</th>' +
      '<th>' + A.T('empName') + '</th><th>' + A.T('count') + '</th><th>' + A.T('source') + '</th></tr>';
    var body = rows.map(function (r) {
      var cls = A.srcOf(r) === 'visit' ? 'v' : A.srcOf(r) === 'branch' ? 'b' : 'o';
      return '<tr><td class="num">' + r.d + '</td><td>' + A.esc(r.team) + '</td><td>' + A.esc(r.area) + '</td>' +
        '<td>' + A.esc(r.emp) + '</td><td class="num">' + A.fmt(r.n) + '</td>' +
        '<td><span class="pill ' + cls + '">' + A.T(A.srcOf(r)) + '</span></td></tr>';
    }).join('');
    var more = p.rows.length > 12 ? '<tr><td colspan="6" style="color:var(--muted)">+ ' + (p.rows.length - 12) + ' ' + A.T('rowsWord') + '</td></tr>' : '';
    return '<div class="tablewrap"><table class="pv"><thead>' + head + '</thead><tbody>' + body + more + '</tbody></table></div>';
  }

  function summary() {
    var p = U.parsed;
    var tot = p.rows.reduce(function (a, r) { return a + r.n; }, 0);
    var dates = {}, teams = {};
    p.rows.forEach(function (r) { dates[r.d] = 1; teams[r.team] = 1; });
    return '<div class="kpis" style="margin-top:10px">' +
      '<div class="card kpi"><i class="accent a-teal"></i><div class="lbl">' + A.T('rowsWord') + '</div>' +
      '<div class="val num">' + A.fmt(p.rows.length) + '</div><div class="sub">' + A.T('toSave') + '</div></div>' +
      '<div class="card kpi"><i class="accent a-orange"></i><div class="lbl">' + A.T('totalWord') + '</div>' +
      '<div class="val num">' + A.fmt(tot) + '</div><div class="sub">' + Object.keys(dates).length + ' ' + A.T('day') + '</div></div>' +
      '</div>' + (p.bad ? '<div class="note" style="margin-top:8px">' + p.bad +
        t(' صف مش مقروء (تاريخ أو موظف ناقص) — هيتجاهل.', ' unreadable rows (missing date or employee) will be skipped.') + '</div>' : '');
  }

  window.renderUpload = function () {
    A.S.crumb = A.T('uploadTitle');
    var body = '';
    body += '<div class="card" style="padding:13px">' +
      '<div class="sec" style="margin-top:0"><h2>' + A.T('uploadTitle') + '</h2></div>' +
      '<p style="margin:0 0 10px;color:var(--muted);font-size:12px">' + A.T('uploadSub') + '</p>' +
      '<div class="btnrow">' +
      '<label class="btn primary" style="flex:1;position:relative;overflow:hidden">' + A.T('pickFile') +
      '<input type="file" id="fFile" accept=".xlsx,.csv,.txt" style="position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer"></label>' +
      '<button class="btn" id="btnTpl">' + t('نموذج الشيت', 'Template') + '</button>' +
      '</div>' +
      '<div class="note" style="margin-top:10px">' + A.T('fileHint') + '</div>' +
      '</div>';

    if (U.parsed) {
      body += '<div class="sec"><h2>' + A.T('team') + '</h2><span class="hint">' + A.esc(U.fileName) + '</span></div>' +
        '<div class="card" style="padding:10px">' + teamUI() + '</div>' +
        '<div class="sec"><h2>' + A.T('mapTitle') + '</h2></div>' +
        '<p style="margin:0 0 8px;color:var(--muted);font-size:12px">' + A.T('mapSub') + '</p>' +
        '<div class="card" style="padding:10px">' + mapUI() + '</div>' +
        '<div class="sec"><h2>' + A.T('previewTitle') + '</h2></div>' +
        previewTable() + summary() +
        '<div class="field" style="margin-top:10px"><label>' + t('طريقة الحفظ', 'Save mode') + '</label>' +
        '<select id="selMode">' +
        '<option value="update"' + (U.mode === 'update' ? ' selected' : '') + '>' + A.T('modeUpdate') + '</option>' +
        '<option value="scope"' + (U.mode === 'scope' ? ' selected' : '') + '>' + A.T('modeScope') + '</option>' +
        '<option value="day"' + (U.mode === 'day' ? ' selected' : '') + '>' + A.T('modeDay') + '</option>' +
        '<option value="merge"' + (U.mode === 'merge' ? ' selected' : '') + '>' + A.T('modeMerge') + '</option>' +
        '</select></div>' +
        '<div class="btnrow"><button class="btn primary wide" id="btnSaveFile">' + A.T('confirmSave') + '</button>' +
        '<button class="btn wide ghost" id="btnReset">' + A.T('cancel') + '</button></div>';
    }
    return '<div class="col">' + body + '</div>';
  };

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
        if (REQUIRED.some(function (k) { return U.map[k] < 0; })) {
          var saved = fromSaved(U.headers);
          if (saved) U.map = saved;
        }
        U.teamMode = ''; U.teamName = '';
        normalize(); A.render();
      }).catch(function (err) {
        A.toast(A.T('badFile') + ': ' + (err && err.message ? err.message : ''), true);
      });
    };
    var tpl = document.getElementById('btnTpl');
    if (tpl) tpl.onclick = function () {
      var head = ['Date', 'Area', 'Team Leader', 'Employee Name', 'HRID', 'Requests Count', 'Source', 'Notes'];
      var ex = [A.todayISO(), 'Upper Egypt', 'Ahmed Saber', 'Mohamed Sayed', 'HR1001', 7, 'Visit', ''];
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
    var st = document.getElementById('selTeam');
    if (st) st.onchange = function () { U.teamMode = this.value; if (this.value !== '__new__') U.teamName = ''; stamp(); A.render(); };
    var it = document.getElementById('inpTeam');
    if (it) it.oninput = function () { U.teamName = this.value; stamp(); };
    var sm = document.getElementById('selMode');
    if (sm) sm.onchange = function () { U.mode = this.value; };
    var bs = document.getElementById('btnSaveFile');
    if (bs) bs.onclick = saveFile;
    var br = document.getElementById('btnReset');
    if (br) br.onclick = function () { U.parsed = null; U.rows = []; U.headers = []; A.render(); };
  }

  /* ---------- plan ---------- */
  function mergeIncoming(rows) {
    var map = {}, order = [], dup = 0;
    rows.forEach(function (r) {
      var k = A.rowKey(r);
      var hit = map[k];
      if (hit) {
        hit.n += r.n; hit.rev += r.rev; hit.pos += r.pos; hit.leads += r.leads;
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
    var srcList = Object.keys(srcs);
    var singleSrc = srcList.length === 1 ? srcList[0] : null;

    function inScope(r) {
      if (mode === 'merge') return false;
      if (!dates[r.d]) return false;
      if (mode === 'day') return true;
      if (mode === 'update') return !!teams[A.teamOf(r)];
      if (!areas[A.normKey(r.area)]) return false;
      if (singleSrc && A.srcOf(r) !== singleSrc) return false;
      return true;
    }
    var scopeRows = S.rows.filter(inScope);
    var scopeKeys = {}, incKeys = {};
    scopeRows.forEach(function (r) { scopeKeys[A.rowKey(r)] = 1; });
    inc.rows.forEach(function (r) { incKeys[A.rowKey(r)] = 1; });
    var upd = 0, nw = 0;
    inc.rows.forEach(function (r) { if (scopeKeys[A.rowKey(r)]) upd++; else nw++; });
    var removed = scopeRows.filter(function (r) { return !incKeys[A.rowKey(r)]; });
    var removeIds = {};
    removed.forEach(function (r) { removeIds[r.id] = 1; });

    var upId = 'up' + Date.now().toString(36);
    var result = S.rows.filter(function (r) { return !removeIds[r.id]; }).map(function (r) {
      var c = {}; for (var p in r) if (Object.prototype.hasOwnProperty.call(r, p)) c[p] = r[p]; return c;
    });
    var idx = {};
    result.forEach(function (r) { idx[A.rowKey(r)] = r; });
    inc.rows.forEach(function (r, i) {
      var hit = idx[A.rowKey(r)];
      if (hit) {
        if (mode === 'merge') {
          hit.n = A.num(hit.n) + r.n;
          hit.rev = A.dec(hit.rev) + r.rev; hit.pos = A.dec(hit.pos) + r.pos; hit.leads = A.dec(hit.leads) + r.leads;
        } else {
          hit.n = r.n; hit.rev = r.rev; hit.pos = r.pos; hit.leads = r.leads;
          hit.area = r.area || hit.area; hit.tl = r.tl || hit.tl;
          hit.hrid = r.hrid || hit.hrid; hit.team = r.team || hit.team;
          if (r.note) hit.note = r.note;
        }
        hit.up = upId;
      } else {
        var nr = {};
        for (var p in r) if (Object.prototype.hasOwnProperty.call(r, p)) nr[p] = r[p];
        nr.id = 'r' + Date.now().toString(36) + '_' + i; nr.up = upId;
        result.push(nr); idx[A.rowKey(nr)] = nr;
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
      rowsN: inc.rows.length, addN: inc.rows.reduce(function (a, r) { return a + r.n; }, 0),
      perDate: perDate, team: teamLabel(), dates: Object.keys(dates).sort(), singleSrc: singleSrc
    };
  }

  function saveFile() {
    var p = U.parsed;
    if (!p || !p.rows.length) { A.toast(A.T('badFile'), true); return; }
    if (REQUIRED.some(function (k) { return !U.map || U.map[k] < 0; })) { A.toast(A.T('noCols'), true); return; }
    if (U.teamMode === '__new__' && !String(U.teamName || '').trim()) { A.toast(A.T('noTeam'), true); return; }
    showConfirm(buildPlan());
  }

  function showConfirm(plan) {
    var sheet = document.getElementById('sheet');
    var modeNote = plan.mode === 'day'
      ? t('استبدال اليوم بالكامل: هيمسح كل صفوف التواريخ دي لكل الفرق. استخدمه بس لو الملف فيه كل حاجة.',
        'Whole-day replace: clears every row on these dates for all teams. Complete files only.')
      : plan.mode === 'merge'
        ? t('بدون استبدال: الأعداد هتتجمع على الموجود (لو رفعت نفس الملف مرتين هتتحسب مرتين).',
          'No replace: counts add to what is stored (uploading the same file twice doubles it).')
        : plan.mode === 'scope'
          ? t('الاستبدال محدود بنطاق الملف: التواريخ والأريا اللي جواه بس.',
            'Replace is limited to the file scope: its own dates and areas.')
          : t('التجميع: صفوف الفريق ده في التواريخ دي بتتحدّث أو تتضاف، وباقي الفرق مش هتتلمس. الصفوف القديمة اللي مش في الملف بتتشال.',
            'Merge: this team\u2019s rows on these dates are updated or added, other teams are untouched. Old rows missing from the file are removed.');

    sheet.innerHTML = '<div class="panel">' +
      '<h3>' + t('تأكيد الحفظ', 'Confirm save') + '</h3>' +
      '<p>' + A.esc(plan.team) + ' · ' + plan.dates.length + ' ' + A.T('day') + '</p>' +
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
          '<div class="dd ' + (diff > 0 ? 'up' : diff < 0 ? 'dn' : 'fl') + '">' +
          (diff > 0 ? '+' : diff < 0 ? '−' : '') + A.fmt(Math.abs(diff)) + '</div>' +
          '<div class="b num">' + A.fmt(x.after) + '</div></div>';
      }).join('') + '</div>' +
      '<div class="note" style="margin-top:10px">' + modeNote + '</div>' +
      '<div class="btnrow"><button class="btn primary wide" id="cGo">' + t('تأكيد الحفظ', 'Confirm save') + '</button>' +
      '<button class="btn wide ghost" id="cNo">' + A.T('cancel') + '</button></div></div>';
    sheet.hidden = false;
    function close() { sheet.hidden = true; sheet.innerHTML = ''; sheet.onclick = null; }
    sheet.onclick = function (e) { if (e.target === sheet) close(); };
    document.getElementById('cNo').onclick = close;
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
    if (plan.perDate.length) S.date = plan.perDate[plan.perDate.length - 1].d;
    A.save();
    U.parsed = null; U.rows = []; U.headers = []; U.teamMode = ''; U.teamName = '';
    A.toast(A.T('savedOk') + ' · +' + A.fmt(plan.nw) + ' ' + A.T('newWord') + ' · ' + A.fmt(plan.upd) + ' ' + A.T('updWord'));
    A.go('home');
  }

  var prevAfter = window.afterRender;
  window.afterRender = function () {
    if (A.S.view === 'upload') { bind(); return; }
    if (A.S.view === 'add' && window.afterRenderAdd) { window.afterRenderAdd(); return; }
    if (prevAfter) prevAfter();
  };
})();
