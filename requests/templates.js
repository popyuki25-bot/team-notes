/* templates.js — five genuinely different looks for the same numbers */
(function () {
  'use strict';
  var A = window.APP;

  var TPLS = [
    { id: 't1', ar: 'كروت', en: 'Tiles', subAr: 'شبكة أرقام', subEn: 'number grid' },
    { id: 't2', ar: 'دائري', en: 'Gauge', subAr: 'دايرة كبيرة', subEn: 'big ring' },
    { id: 't3', ar: 'جدول', en: 'Table', subAr: 'الأرقام الأول', subEn: 'numbers first' },
    { id: 't4', ar: 'رسومات', en: 'Charts', subAr: 'دونات وأعمدة', subEn: 'donut + bars' },
    { id: 't5', ar: 'ملخص', en: 'Compact', subAr: 'شاشة واحدة', subEn: 'one screen' }
  ];

  function key() { return A.S.sheetType || 'requests'; }
  function tplOf() {
    var t = (A.S.tpl || {})[key()];
    for (var i = 0; i < TPLS.length; i++) if (TPLS[i].id === t) return t;
    return 't1';
  }
  function label(t, ar) { return ar ? t.ar : t.en; }
  function subOf(t, ar) { return ar ? t.subAr : t.subEn; }

  function picker() {
    var ar = A.S.lang === 'ar', cur = tplOf();
    return '<div class="tplpick" role="group" aria-label="' + (ar ? 'شكل الصفحة' : 'Template') + '">' +
      TPLS.map(function (t) {
        return '<button data-tpl="' + t.id + '" class="' + (cur === t.id ? 'on' : '') + '" title="' + A.esc(subOf(t, ar)) + '">' +
          '<i class="tplglyph g-' + t.id + '"></i><b>' + A.esc(label(t, ar)) + '</b></button>';
      }).join('') + '</div>';
  }

  function bind() {
    var bs = document.querySelectorAll('[data-tpl]');
    for (var i = 0; i < bs.length; i++) {
      bs[i].onclick = function () {
        var S = A.S;
        S.tpl = S.tpl || {};
        S.tpl[key()] = this.getAttribute('data-tpl');
        A.save(); A.render();
      };
    }
  }

  function applyTheme() { document.documentElement.setAttribute('data-theme', A.S.theme || 'light'); }

  function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }
  function B() { return window.TPL_BLOCKS; }
  function tbl(d) {
    var S = A.S;
    var people = !!(S.f.tl || S.f.gov || S.f.emp) || (!d.hasGov && !d.hasTl);
    return people ? B().tableEmp(d) : B().tableArea(d);
  }
  function imgBtn() {
    var S = A.S;
    return '<div class="btnrow" style="margin:4px 0 8px"><button class="btn sm primary" id="btnImg">' +
      (S.lang === 'ar' ? 'صورة للواتساب' : 'Image for WhatsApp') + '</button></div>';
  }
  function hint() {
    return '<div class="hintline">' + (A.S.lang === 'ar' ? 'اضغط على أي أريا تشوف أرقامها لوحدها' : 'Tap an area to see only its numbers') + '</div>';
  }
  function splitBar(d) {
    var parts = [[d.store, 'var(--ok)'], [d.visit, '#2F6FED'], [d.sis, 'var(--red)']];
    return '<div class="tsplit3">' + parts.map(function (p) {
      var w = pct(p[0], d.dTot);
      return w > 0 ? '<i style="width:' + w + '%;background:' + p[1] + '"></i>' : '';
    }).join('') + '</div>';
  }

  /* ---------- t1: number grid ---------- */
  function t1(d) {
    return B().cards(d) + tbl(d) + '<div class="legendline">' + B().colorLegend() + '</div>' + imgBtn();
  }

  /* ---------- t2: big ring + supporting figures ---------- */
  function ring(d) {
    var share = pct(d.store, d.dTot);
    var R = 54, C = 2 * Math.PI * R, off = C * (1 - share / 100);
    var col = share < 45 ? 'var(--ok)' : share <= 70 ? 'var(--warn)' : 'var(--red)';
    return '<div class="card t2ringcard">' +
      '<svg viewBox="0 0 140 140" class="t2ring" aria-hidden="true">' +
      '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="var(--surface3)" stroke-width="13"/>' +
      '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="' + col + '" stroke-width="13" stroke-linecap="round" ' +
      'stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 70 70)"/>' +
      '</svg>' +
      '<div class="t2center"><b class="num">' + share + '%</b><span>' + (A.S.lang === 'ar' ? 'نسبة الستور' : 'store share') + '</span></div>' +
      '</div>' +
      '<div class="t2row">' +
      '<div class="card t2stat"><span>' + A.T('colTotal') + '</span><b class="num">' + A.fmt(d.dTot) + '</b></div>' +
      '<div class="card t2stat"><span>' + A.T('colStore') + '</span><b class="num" style="color:var(--ok)">' + A.fmt(d.store) + '</b></div>' +
      '<div class="card t2stat"><span>' + A.T('colVisit') + '</span><b class="num" style="color:#2F6FED">' + A.fmt(d.visit) + '</b></div>' +
      '<div class="card t2stat"><span>' + A.T('colSis') + '</span><b class="num" style="color:var(--red)">' + A.fmt(d.sis) + '</b></div>' +
      '</div>';
  }
  function t2(d, all) {
    return ring(d) + B().hourBars(d) + hint() + B().areaCards(d, all) + tbl(d) + imgBtn();
  }

  /* ---------- t3: table first ---------- */
  function strip(d) {
    var ar = A.S.lang === 'ar';
    return '<div class="card t3strip">' +
      '<div class="t3s"><span>' + (ar ? 'الطلبات' : 'Requests') + '</span><b class="num">' + A.fmt(d.dTot) + '</b></div>' +
      '<div class="t3s"><span>' + A.T('colStore') + '</span><b class="num" style="color:var(--ok)">' + A.fmt(d.store) + '</b></div>' +
      '<div class="t3s"><span>' + A.T('colVisit') + '</span><b class="num" style="color:#2F6FED">' + A.fmt(d.visit) + '</b></div>' +
      '<div class="t3s"><span>' + A.T('colSis') + '</span><b class="num" style="color:var(--red)">' + A.fmt(d.sis) + '</b></div>' +
      '</div>' + splitBar(d);
  }
  function t3(d, all) {
    return strip(d) + tbl(d) + '<div class="legendline">' + B().colorLegend() + '</div>' +
      hint() + B().areaCards(d, all) + imgBtn();
  }

  /* ---------- t4: charts lead ---------- */
  function bigDonut(d) {
    var ar = A.S.lang === 'ar';
    var parts = [[d.store, 'var(--ok)', A.T('colStore')], [d.visit, '#2F6FED', A.T('colVisit')], [d.sis, 'var(--red)', A.T('colSis')]];
    var tot = d.dTot || 1, acc = 0, R = 52, C = 2 * Math.PI * R, segs = '';
    parts.forEach(function (p) {
      var frac = p[0] / tot;
      if (!frac) return;
      segs += '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="' + p[1] + '" stroke-width="18" ' +
        'stroke-dasharray="' + (C * frac).toFixed(1) + ' ' + C.toFixed(1) + '" ' +
        'stroke-dashoffset="' + (-C * acc).toFixed(1) + '" transform="rotate(-90 70 70)"/>';
      acc += frac;
    });
    return '<div class="card t4donutcard">' +
      '<svg viewBox="0 0 140 140" class="t2ring" aria-hidden="true">' + segs + '</svg>' +
      '<div class="t2center"><b class="num">' + A.fmt(d.dTot) + '</b><span>' + (ar ? 'طلب' : 'requests') + '</span></div>' +
      '</div>' +
      '<div class="t4leg">' + parts.map(function (p) {
        return '<div class="card t4legitem"><i style="background:' + p[1] + '"></i><span>' + A.esc(p[2]) + '</span>' +
          '<b class="num">' + A.fmt(p[0]) + '</b><small>' + pct(p[0], d.dTot) + '%</small></div>';
      }).join('') + '</div>';
  }
  function areaBars(all) {
    var areas = (all.areas || []).slice().sort(function (x, y) { return y.n - x.n; });
    if (!areas.length) return '';
    var max = areas[0].n || 1;
    return '<div class="card t4bars"><div class="secline">' + (A.S.lang === 'ar' ? 'الطلبات على الأريا' : 'Requests by area') + '</div>' +
      areas.map(function (a) {
        return '<div class="t4bar"><span class="t4bn" dir="auto">' + A.esc(a.name) + '</span>' +
          '<span class="t4bt"><i style="width:' + Math.max(3, Math.round((a.n / max) * 100)) + '%;background:' +
          (a.n === max ? 'var(--ok)' : '#2F6FED') + '"></i></span>' +
          '<b class="num">' + A.fmt(a.n) + '</b></div>';
      }).join('') + '</div>';
  }
  function t4(d, all) {
    return bigDonut(d) + B().hourBars(d) + areaBars(all) + tbl(d) + imgBtn();
  }

  /* ---------- t5: one screen ---------- */
  function t5(d) {
    var ar = A.S.lang === 'ar';
    var rows = A.groupBy(d.dRows, A.empKey).sort(function (x, y) { return y.n - x.n; }).slice(0, 5);
    var top = rows.map(function (e) {
      var st = 0;
      e.rows.forEach(function (r) { if (A.srcOf(r) === 'store') st += A.num(r.n); });
      var sh = pct(st, e.n);
      var col = sh < 45 ? 'var(--ok)' : sh <= 70 ? 'var(--warn)' : 'var(--red)';
      return '<div class="t5row"><span class="t5n" dir="auto">' + A.esc(e.rows[0].emp) + '</span>' +
        '<span class="t5b"><i style="width:' + Math.max(4, pct(e.n, d.dTot)) + '%;background:' + col + '"></i></span>' +
        '<b class="num">' + A.fmt(e.n) + '</b></div>';
    }).join('');
    return '<div class="card t5box">' +
      '<div class="t5top"><div><span class="t5lbl">' + (ar ? 'إجمالي الطلبات' : 'Total requests') + '</span>' +
      '<b class="t5big num">' + A.fmt(d.dTot) + '</b></div>' +
      '<div class="t5side"><span>' + A.T('colStore') + ' <b class="num">' + A.fmt(d.store) + '</b></span>' +
      '<span>' + A.T('colVisit') + ' <b class="num">' + A.fmt(d.visit) + '</b></span>' +
      '<span>' + A.T('colSis') + ' <b class="num">' + A.fmt(d.sis) + '</b></span></div></div>' +
      splitBar(d) +
      '<div class="secline" style="margin-top:10px">' + (ar ? 'أعلى 5 موظفين' : 'Top 5 employees') + '</div>' + top +
      '</div>' + imgBtn();
  }

  function wideCompose(d, all) {
    var B = window.TPL_BLOCKS, t = tplOf();
    var hero = (t === 't2') ? ring(d) : B.cards(d);
    var left = hero + B.typeSplit(d);
    var right = B.areaCards(d, all) + B.hourBars(d);
    var bottom = B.tableArea(d) + '<div class="legendline">' + B.colorLegend() + '</div>';
    return '<div class="wgrid"><div class="wcol">' + left + '</div>' +
      '<div class="wcol">' + right + '</div>' +
      '<div class="wcol wfull">' + bottom + '</div></div>';
  }

  function compose(d, all) {
    if (A.S.orient === 'l' && window.TPL_BLOCKS) return wideCompose(d, all);
    var t = tplOf();
    if (!window.TPL_BLOCKS) return '';
    if (t === 't2') return t2(d, all);
    if (t === 't3') return t3(d, all);
    if (t === 't4') return t4(d, all);
    if (t === 't5') return t5(d);
    return t1(d);
  }

  window.TPL = { tplOf: tplOf, picker: picker, bind: bind, applyTheme: applyTheme, compose: compose, list: TPLS };
})();
