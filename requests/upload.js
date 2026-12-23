/* upload.js — file upload, auto column mapping, preview, save */
(function () {
  'use strict';
  var A = window.APP;
  var U = { file: null, headers: [], rows: [], map: null, parsed: null, replace: true, fileName: '' };

  var FIELDS = [
    ['date', 'date'], ['area', 'areaName'], ['tl', 'tlName'], ['emp', 'empName'],
    ['hrid', 'hrid'], ['n', 'count'], ['src', 'source'], ['branch', 'branchName'], ['note', 'note']
  ];
  var ALIAS = {
    date: ['التاريخ', 'تاريخ', 'اليوم', 'date', 'day'],
    area: ['الأريا', 'الارياء', 'الارياء', 'ارياء', 'الأرياء', 'المنطقة', 'المنطقه', 'area', 'region'],
    tl: ['التيم ليدر', 'تيم ليدر', 'تيم ليدر ', 'القائد', 'قائد الفريق', 'team leader', 'teamleader', 'tl', 'leader'],
    emp: ['اسم الموظف', 'الموظف', 'اسم المندوب', 'المندوب', 'الاسم', 'employee', 'employee name', 'name', 'staff', 'rep'],
    hrid: ['hrid', 'الرقم الوظيفي', 'كود الموظف', 'id', 'employee id'],
    n: ['عدد الطلبات', 'الطلبات', 'عدد', 'العدد', 'requests', 'request', 'count', 'qty', 'orders'],
    src: ['المصدر', 'مصدر', 'source', 'type', 'نوع'],
    branch: ['اسم الفرع', 'الفرع', 'فرع', 'branch', 'store', 'outlet'],
    note: ['ملاحظات', 'ملاحظة', 'notes', 'note', 'comment', 'comments']
  };
  var REQUIRED = ['date', 'emp', 'n'];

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
      var n = A.num(cell(raw, map.n));
      if (!d || !emp) { bad++; return; }
      var srcRaw = cell(raw, map.src);
      var srcKey = A.srcOf({ src: srcRaw });
      out.push({
        id: 'u' + Date.now().toString(36) + i, d: d,
        area: cell(raw, map.area) || '—', tl: cell(raw, map.tl) || '—',
        emp: emp, hrid: cell(raw, map.hrid), n: n,
        src: srcKey === 'visit' ? 'زيارة' : srcKey === 'branch' ? 'فرع' : 'غير محدد',
        branch: cell(raw, map.branch), note: cell(raw, map.note), demo: false
      });
    });
    U.parsed = { rows: out, bad: bad };
    return U.parsed;
  }

  function headersList(sel) {
    var out = '<option value="-1">—</option>';
    U.headers.forEach(function (h, i) {
      var label = String(h || '').trim() || ('#' + (i + 1));
      out += '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + A.esc(label) + '</option>';
    });
    return out;
  }

  function mapUI() {
    return '<div class="mapgrid">' + FIELDS.map(function (f) {
      var key = f[0], idx = U.map[key] === undefined ? -1 : U.map[key];
      var ok = idx >= 0, req = REQUIRED.indexOf(key) >= 0;
      return '<div class="maprow ' + (ok ? 'ok' : (req ? 'miss' : '')) + '">' +
        '<div class="f">' + A.T(f[1]) + (req ? ' *' : '') + '<small>' + (ok ? A.T('autoOk') : '—') + '</small></div>' +
        '<select data-map="' + key + '">' + headersList(idx) + '</select></div>';
    }).join('') + '</div>';
  }

  function previewTable() {
    var p = U.parsed, rows = p.rows.slice(0, 12);
    var head = '<tr><th>' + A.T('date') + '</th><th>' + A.T('areaName') + '</th><th>' + A.T('tlName') + '</th>' +
      '<th>' + A.T('empName') + '</th><th>' + A.T('hrid') + '</th><th>' + A.T('count') + '</th>' +
      '<th>' + A.T('source') + '</th><th>' + A.T('branchName') + '</th></tr>';
    var body = rows.map(function (r) {
      var cls = A.srcOf(r) === 'visit' ? 'v' : A.srcOf(r) === 'branch' ? 'b' : 'o';
      return '<tr><td class="num">' + r.d + '</td><td>' + A.esc(r.area) + '</td><td>' + A.esc(r.tl) + '</td>' +
        '<td>' + A.esc(r.emp) + '</td><td>' + A.esc(r.hrid) + '</td><td class="num">' + A.fmt(r.n) + '</td>' +
        '<td><span class="pill ' + cls + '">' + A.T(A.srcOf(r)) + '</span></td><td>' + A.esc(r.branch || '—') + '</td></tr>';
    }).join('');
    var more = p.rows.length > 12 ? '<tr><td colspan="8" style="color:var(--muted)">+ ' + (p.rows.length - 12) + ' ' + A.T('rowsWord') + '</td></tr>' : '';
    return '<div class="tablewrap"><table class="pv"><thead>' + head + '</thead><tbody>' + body + more + '</tbody></table></div>';
  }

  function summary() {
    var p = U.parsed;
    var tot = p.rows.reduce(function (a, r) { return a + r.n; }, 0);
    var dates = {}; p.rows.forEach(function (r) { dates[r.d] = 1; });
    return '<div class="kpis" style="margin-top:10px">' +
      '<div class="card kpi"><i class="accent a-teal"></i><div class="lbl">' + A.T('rowsWord') + '</div>' +
      '<div class="val num">' + A.fmt(p.rows.length) + '</div><div class="sub">' + A.T('toSave') + '</div></div>' +
      '<div class="card kpi"><i class="accent a-orange"></i><div class="lbl">' + A.T('totalWord') + '</div>' +
      '<div class="val num">' + A.fmt(tot) + '</div><div class="sub">' + Object.keys(dates).length + ' ' + A.T('day') + '</div></div>' +
      '</div>' + (p.bad ? '<div class="note" style="margin-top:8px">' + p.bad + ' صف مش مقروء (تاريخ أو موظف ناقص) — هيتجاهل.</div>' : '');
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
      '<button class="btn" id="btnTpl">' + (A.S.lang === 'ar' ? 'نموذج الشيت' : 'Template') + '</button>' +
      '</div>' +
      '<div class="note" style="margin-top:10px">' + A.T('fileHint') + '</div>' +
      '</div>';

    if (U.parsed) {
      body += '<div class="sec"><h2>' + A.T('mapTitle') + '</h2><span class="hint">' + A.esc(U.fileName) + '</span></div>' +
        '<p style="margin:0 0 8px;color:var(--muted);font-size:12px">' + A.T('mapSub') + '</p>' +
        '<div class="card" style="padding:10px">' + mapUI() + '</div>' +
        '<div class="sec"><h2>' + A.T('previewTitle') + '</h2></div>' +
        previewTable() + summary() +
        '<label class="row" style="grid-template-columns:auto 1fr;margin-top:10px;cursor:pointer">' +
        '<input type="checkbox" id="chReplace"' + (U.replace ? ' checked' : '') + ' style="width:18px;height:18px">' +
        '<span style="font-size:12px">' + (A.S.lang === 'ar'
          ? 'استبدال بيانات الأيام الموجودة في الملف (يمنع التكرار لو رفعت نفس الملف مرتين)'
          : 'Replace existing rows for these dates (prevents double counting)') + '</span></label>' +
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
        normalize(); A.render();
      }).catch(function (err) {
        A.toast(A.T('badFile') + ': ' + (err && err.message ? err.message : ''), true);
      });
    };
    var tpl = document.getElementById('btnTpl');
    if (tpl) tpl.onclick = function () {
      var head = ['التاريخ', 'الأريا', 'التيم ليدر', 'اسم الموظف', 'HRID', 'عدد الطلبات', 'المصدر', 'اسم الفرع', 'ملاحظات'];
      var ex = [A.todayISO(), 'سوهاج', 'أحمد صابر', 'محمد سيد', 'HR1001', 7, 'زيارة', '', ''];
      var blob = window.XL.buildXlsx([{ name: 'الطلبات', rows: [head, ex] }]);
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'نموذج-عدد-الطلبات.xlsx';
      a.click();
    };
    var sel = document.querySelectorAll('[data-map]');
    for (var i = 0; i < sel.length; i++) {
      sel[i].onchange = function () {
        U.map[this.getAttribute('data-map')] = +this.value;
        normalize(); A.render();
      };
    }
    var ch = document.getElementById('chReplace');
    if (ch) ch.onchange = function () { U.replace = this.checked; };
    var bs = document.getElementById('btnSaveFile');
    if (bs) bs.onclick = saveFile;
    var br = document.getElementById('btnReset');
    if (br) br.onclick = function () { U.parsed = null; U.rows = []; U.headers = []; A.render(); };
  }

  function saveFile() {
    var p = U.parsed;
    if (!p || !p.rows.length) { A.toast(A.T('badFile'), true); return; }
    if (REQUIRED.some(function (k) { return !U.map || U.map[k] < 0; })) { A.toast(A.T('noCols'), true); return; }
    var S = A.S;
    var dates = {}; p.rows.forEach(function (r) { dates[r.d] = 1; });
    if (U.replace) S.rows = S.rows.filter(function (r) { return !dates[r.d]; });

    var index = {};
    S.rows.forEach(function (r) { index[r.d + '|' + A.normKey(r.emp) + '|' + A.srcOf(r)] = r; });
    var merged = 0;
    p.rows.forEach(function (r) {
      var k = r.d + '|' + A.normKey(r.emp) + '|' + A.srcOf(r);
      var hit = index[k];
      if (hit) { hit.n = A.num(hit.n) + r.n; merged++; if (!hit.branch && r.branch) hit.branch = r.branch; }
      else { S.rows.push(r); index[k] = r; }
    });
    // persist mapping by header name for next time
    var saved = {};
    FIELDS.forEach(function (f) {
      var idx = U.map[f[0]];
      saved[f[0]] = idx >= 0 ? String(U.headers[idx] || '').trim() : '';
    });
    S.mapping = saved;
    S.date = Object.keys(dates).sort().pop() || S.date;
    A.save();
    U.parsed = null; U.rows = []; U.headers = [];
    A.toast(A.T('savedOk') + (merged ? ' · ' + merged + ' ' + A.T('dupMerged') : ''));
    A.go('home');
  }

  var prevAfter = window.afterRender;
  window.afterRender = function () {
    if (A.S.view === 'upload') { bind(); return; }
    if (A.S.view === 'add' && window.afterRenderAdd) { window.afterRenderAdd(); return; }
    if (prevAfter) prevAfter();
  };
})();
