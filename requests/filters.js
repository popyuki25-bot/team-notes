/* filters.js — stackable filters: area · governorate · team leader · employee, any combination */
(function () {
  'use strict';
  var A = window.APP;
  var DIMS = [
    { k: 'area', ar: 'أريا', en: 'Area' },
    { k: 'gov', ar: 'محافظة', en: 'Governorate' },
    { k: 'tl', ar: 'تيم ليدر', en: 'Team leader' },
    { k: 'emp', ar: 'موظف', en: 'Employee' }
  ];
  function t(ar, en) { return A.S.lang === 'ar' ? ar : en; }
  function dimOf(k) { for (var i = 0; i < DIMS.length; i++) if (DIMS[i].k === k) return DIMS[i]; return DIMS[0]; }
  function dimLabel(d) { return A.S.lang === 'ar' ? d.ar : d.en; }

  function val(r, k) {
    if (k === 'emp') return r.emp ? A.empKey(r) : '';
    var v = r[k];
    return v && v !== '—' ? v : '';
  }
  function label(r, k) { return k === 'emp' ? (r.emp || '') : val(r, k); }

  function active() {
    var f = A.S.f, out = [];
    DIMS.forEach(function (d) { if (f[d.k]) out.push(d); });
    return out;
  }
  function matchRow(r, skip) {
    var f = A.S.f;
    for (var i = 0; i < DIMS.length; i++) {
      var k = DIMS[i].k;
      if (skip && k === skip) continue;
      if (f[k] && val(r, k) !== f[k]) return false;
    }
    return true;
  }
  function empName(key) {
    var nm = '';
    (A.S.rows || []).forEach(function (r) { if (!nm && A.empKey(r) === key) nm = r.emp; });
    if (!nm && A.S.hc && A.S.hc.rows) {
      A.S.hc.rows.forEach(function (h) {
        if (!nm && ('h:' + String(h.hrid || '').trim()) === key) nm = h.emp;
      });
    }
    return nm || key;
  }

  /* values for one dimension, computed from the rows that match the other active filters */
  function options(k) {
    var map = {}, order = [];
    function add(v, lbl, n) {
      if (!v) return;
      if (!map[v]) { map[v] = { v: v, label: lbl || v, n: 0 }; order.push(v); }
      map[v].n += (n || 0);
    }
    (A.S.rows || []).forEach(function (r) {
      if (!matchRow(r, k)) return;
      add(val(r, k), label(r, k), A.num(r.n) || 1);
    });
    var hc = (A.S.hc && A.S.hc.rows) || [];
    hc.forEach(function (h) {
      if (k === 'emp') add(h.hrid ? 'h:' + String(h.hrid).trim() : (h.emp ? 'n:' + A.normKey(h.emp) : ''), h.emp, 0);
      else add(h[k], h[k], 0);
    });
    order.sort(function (a, b) { return map[b].n - map[a].n || String(map[a].label).localeCompare(String(map[b].label)); });
    return order.map(function (v) { return map[v]; });
  }

  function render() {
    var f = A.S.f, act = active(), ar = A.S.lang === 'ar';
    if (!(A.S.rows || []).length) return '';
    var chip = 'display:inline-flex;align-items:center;gap:5px;background:var(--navybar);color:#fff;border:0;' +
      'border-radius:999px;padding:7px 11px;font-size:11.5px;font-weight:800;white-space:nowrap';
    var add = 'display:inline-flex;align-items:center;gap:4px;background:var(--surface);color:var(--head);' +
      'border:1px dashed var(--line);border-radius:999px;padding:7px 11px;font-size:11.5px;font-weight:800;white-space:nowrap';
    var chips = act.map(function (d) {
      var lbl = d.k === 'emp' ? empName(f[d.k]) : f[d.k];
      return '<span style="' + chip + '">' + A.esc(dimLabel(d)) + ': ' + A.esc(lbl) +
        '<button data-fclear="' + d.k + '" aria-label="' + A.esc(t('شيل', 'Remove')) + '" ' +
        'style="background:rgba(255,255,255,.18);border:0;color:#fff;border-radius:50%;width:17px;height:17px;' +
        'font-size:12px;line-height:1;padding:0;display:grid;place-items:center">×</button></span>';
    }).join('');
    var adds = DIMS.filter(function (d) { return !f[d.k]; }).map(function (d) {
      return '<button data-fadd="' + d.k + '" style="' + add + '">+ ' + A.esc(dimLabel(d)) + '</button>';
    }).join('');
    var clear = act.length ? '<button data-fclearall="1" style="background:transparent;border:0;color:var(--muted);' +
      'font-size:11.5px;font-weight:800;text-decoration:underline;padding:7px 2px">' + t('امسح الكل', 'Clear all') + '</button>' : '';
    return '<div style="display:flex;flex-wrap:wrap;gap:6px;padding:2px 0 10px">' + chips + adds + clear + '</div>';
  }

  function who() {
    var f = A.S.f, act = active(), ar = A.S.lang === 'ar';
    if (!act.length) return ar ? 'كل الأريا' : 'All areas';
    return act.map(function (d) {
      var lbl = d.k === 'emp' ? empName(f[d.k]) : f[d.k];
      return dimLabel(d) + ' ' + lbl;
    }).join(' + ');
  }

  function open(k) {
    var S = A.S, list = options(k), d = dimOf(k);
    var html = '<div class="panel"><h3>' + t('اختار ', 'Pick ') + A.esc(dimLabel(d)) + '</h3>' +
      '<p>' + t('تقدر تجمع أكتر من فلتر مع بعض — الأرقام بتتحسب على الاختيار كله.',
        'You can stack more than one filter — the numbers follow the whole selection.') + '</p>' +
      '<div style="display:flex;flex-wrap:wrap;gap:7px">' +
      (list.length ? list.map(function (o) {
        var on = S.f[k] === o.v;
        return '<button class="chip' + (on ? ' on' : '') + '" data-fval="' + A.esc(o.v) + '" style="font-size:12.5px">' +
          A.esc(o.label) + (o.n ? ' <b style="opacity:.55">' + A.fmt(o.n) + '</b>' : '') + '</button>';
      }).join('') : '<div class="empty">' + t('مفيش قيم مطابقة للفلتر الحالي.', 'No values match the current filter.') + '</div>') +
      '</div>' +
      (S.f[k] ? '<div class="btnrow" style="margin-top:12px"><button class="btn ghost" id="fNone">' +
        t('من غير ' + dimLabel(d), 'No ' + dimLabel(d)) + '</button></div>' : '') +
      '<div class="btnrow" style="margin-top:10px"><button class="btn wide" id="fClose">' + A.T('close') + '</button></div></div>';
    var sheet = document.getElementById('sheet');
    sheet.innerHTML = html; sheet.hidden = false;
    function close() { sheet.hidden = true; sheet.innerHTML = ''; sheet.onclick = null; }
    sheet.onclick = function (e) { if (e.target === sheet) close(); };
    document.getElementById('fClose').onclick = close;
    var none = document.getElementById('fNone');
    if (none) none.onclick = function () { S.f[k] = ''; A.save(); close(); A.render(); };
    var vals = sheet.querySelectorAll('[data-fval]');
    for (var i = 0; i < vals.length; i++) {
      vals[i].onclick = function () { S.f[k] = this.getAttribute('data-fval'); A.save(); close(); A.render(); };
    }
  }

  function bind() {
    var add = document.querySelectorAll('[data-fadd]');
    for (var i = 0; i < add.length; i++) {
      add[i].onclick = function () { open(this.getAttribute('data-fadd')); };
    }
    var cl = document.querySelectorAll('[data-fclear]');
    for (var j = 0; j < cl.length; j++) {
      cl[j].onclick = function (e) { e.stopPropagation(); A.S.f[this.getAttribute('data-fclear')] = ''; A.save(); A.render(); };
    }
    var ca = document.querySelector('[data-fclearall]');
    if (ca) ca.onclick = function () { A.S.f = { src: '', area: '', gov: '', tl: '', team: '', emp: '' }; A.save(); A.render(); };
  }

  window.FILTERS = { render: render, bind: bind, active: active, who: who, options: options, matchRow: matchRow, dims: DIMS, empName: empName };
})();
