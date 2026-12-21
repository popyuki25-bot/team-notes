/* Aman — لوحة التقرير المجمّعة: رسم على canvas + تصدير PNG/PDF. */
(function (root) {
  'use strict';
  var S = 2; /* device pixel ratio للتصدير */
  var C = {
    navy: '#0b2545', petrol: '#0e6b7a', orange: '#f5821f', green: '#2f9e6b',
    sky: '#38b6e8', burg: '#7b2233', ink: '#12263a', mut: '#6b7c8d',
    line: '#e3e9ef', bg: '#f4f7fa', white: '#ffffff', soft: '#eef4f8'
  };
  var TYPE_COLORS = ['#0e6b7a', '#f5821f', '#2f9e6b', '#38b6e8', '#0b2545', '#7b2233', '#8e6bbf', '#c9a227', '#5d7686'];

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function hm(m) { if (m == null) return '—'; var h = Math.floor(m / 60), mi = Math.round(m % 60); return pad2(h) + ':' + pad2(mi); }
  function num(n) { return (n == null ? '—' : String(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function pct(a, b) { return b ? Math.round((a / b) * 1000) / 10 : null; }
  function pctTxt(v) { return v == null ? '—' : (v % 1 === 0 ? v : v.toFixed(1)) + '%'; }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, h / 2, w / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function box(ctx, x, y, w, h, r, fill, stroke) {
    rr(ctx, x, y, w, h, r || 10);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }
  function font(ctx, size, weight) { ctx.font = (weight || '400') + ' ' + size + 'px "Readex Pro", "Segoe UI", Tahoma, sans-serif'; }
  function txt(ctx, s, x, y, o) {
    o = o || {};
    font(ctx, o.size || 12, o.weight);
    ctx.fillStyle = o.color || C.ink;
    ctx.textAlign = o.align || 'right';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.direction = 'rtl';
    var str = String(s == null ? '' : s);
    if (o.maxW) str = clip(ctx, str, o.maxW);
    ctx.fillText(str, x, y);
    return ctx.measureText(str).width;
  }
  function clip(ctx, s, maxW) {
    if (ctx.measureText(s).width <= maxW) return s;
    var out = s;
    while (out.length > 2 && ctx.measureText(out + '…').width > maxW) out = out.slice(0, -1);
    return out + '…';
  }
  function lat(ctx, s, x, y, o) { /* نص لاتيني/أرقام بمحاذاة يسار */
    o = o || {};
    font(ctx, o.size || 12, o.weight);
    ctx.fillStyle = o.color || C.ink;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    ctx.direction = 'ltr';
    ctx.fillText(String(s == null ? '' : s), x, y);
  }
  function iconCircle(ctx, x, y, r, color, glyph) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    txt(ctx, glyph, x, y + 1, { size: r * 0.95, color: '#fff', align: 'center' });
  }

  root.Report = { S: S, C: C, TYPE_COLORS: TYPE_COLORS, hm: hm, num: num, pct: pct, pctTxt: pctTxt,
    box: box, rr: rr, txt: txt, lat: lat, font: font, clip: clip, iconCircle: iconCircle };
})(window);

(function (root) {
  var R = root.Report, C = R.C, T = R.txt, L = R.lat, B = R.box, HM = R.hm, N = R.num, PT = R.pctTxt, PC = R.pct;
  var TC = R.TYPE_COLORS;

  function drawHeader(ctx, W, pad, h, model, meta) {
    var g = ctx.createLinearGradient(W, 0, 0, 0);
    g.addColorStop(0, C.navy); g.addColorStop(1, C.petrol);
    B(ctx, pad, pad, W - pad * 2, h, 14, g);
    R.iconCircle(ctx, W - pad - 34, pad + h / 2, 20, 'rgba(255,255,255,0.16)', '◷');
    var title = h > 88 ? 'تحليل الزيارات والحضور' : 'تحليل زيارات وحضور وانصراف التيم';
    T(ctx, title, W - pad - 62, pad + h / 2 - 13, { size: h > 88 ? 17 : 18, weight: '700', color: '#fff', maxW: W - pad * 2 - 78 });
    T(ctx, meta.period + ' · ' + meta.regionTxt, W - pad - 62, pad + h / 2 + 14, { size: 12, color: 'rgba(255,255,255,0.86)', maxW: W - pad * 2 - 130 });
    L(ctx, 'Team Visits & Attendance', pad + 14, pad + h / 2, { size: 11, color: 'rgba(255,255,255,0.6)' });
  }

  function tile(ctx, x, y, w, h, color, glyph, label, value, sub, vsize) {
    B(ctx, x, y, w, h, 12, C.white, C.line);
    if (h <= 90) {
      R.iconCircle(ctx, x + w - 24, y + 22, 14, color, glyph);
      T(ctx, label, x + w - 46, y + 22, { size: 10, color: C.mut, maxW: w - 56 });
      T(ctx, value, x + w - 12, y + h / 2 + 10, { size: vsize || 21, weight: '700', color: C.ink, maxW: w - 24 });
      T(ctx, sub, x + w - 12, y + h - 16, { size: 9.5, color: C.mut, maxW: w - 24 });
      return;
    }
    R.iconCircle(ctx, x + w - 30, y + h / 2, 18, color, glyph);
    T(ctx, label, x + w - 58, y + 24, { size: 11, color: C.mut, maxW: w - 74 });
    T(ctx, value, x + w - 58, y + h / 2 + 6, { size: vsize || (h > 95 ? 25 : 21), weight: '700', color: C.ink, maxW: w - 74 });
    T(ctx, sub, x + w - 58, y + h - 20, { size: 10, color: C.mut, maxW: w - 74 });
  }

  function panelTitle(ctx, x, y, w, title, sub, legend, narrow) {
    T(ctx, title, x + w, y, { size: 14, weight: '700', color: C.ink, maxW: w - (legend && !narrow ? 150 : 0) });
    if (sub) T(ctx, sub, x + w, y + 19, { size: 10.5, color: C.mut, maxW: w - (legend && !narrow ? 150 : 0) });
    if (legend) {
      var ly = narrow ? y + 38 : y + 4;
      legend.forEach(function (it, i) {
        var col = narrow ? (x + 8 + i * 84) : (x + 8 + i * 74);
        B(ctx, col, ly + 4, 9, 9, 2, it.color);
        T(ctx, it.label, col + 13, ly + 9, { size: 10, color: C.mut, align: 'left', maxW: 66 });
      });
    }
  }

  function draw(model, meta, opt) {
    opt = opt || {};
    var narrow = !!opt.narrow;
    var W = narrow ? Math.round(opt.W || 460) : 1400;
    var pad = narrow ? (W < 400 ? 12 : 16) : 26;
    var tl = model.timeline || [], vr = model.vtypeByRep || [], types = model.typeList || [];
    var maxTl = narrow ? 8 : 12, maxVr = narrow ? 8 : 10;
    var tlRows = Math.min(tl.length, maxTl), vrRows = Math.min(vr.length, maxVr);
    var headerH = narrow ? 92 : 84, tileH = narrow ? 84 : 104;
    var rowH = narrow ? 40 : 26, rowV = narrow ? 30 : 28;
    var tlH = narrow ? (96 + tlRows * rowH + 34) : 470, vrH = (narrow ? 82 : 66) + vrRows * rowV + 26;
    var cardH = narrow ? 152 : 168;
    var H = pad + headerH + 12;
    H += narrow ? (tileH * 2 + 10) : tileH;
    H += 12 + (narrow ? (tlH + 12 + vrH) : Math.max(tlH, vrH));
    H += 12 + (narrow ? (cardH * 3 + 24) : cardH);
    H += 10 + 30 + pad;
    /* صورة التقرير بنسبة عرضية زي A4 landscape */
    if (!narrow) H = Math.max(H, Math.round(W / 1.414));

    var cv = document.createElement('canvas');
    cv.width = Math.round(W * R.S); cv.height = Math.round(H * R.S);
    cv.style.width = '100%'; cv.style.height = 'auto';
    var ctx = cv.getContext('2d');
    ctx.scale(R.S, R.S);
    B(ctx, 0, 0, W, H, 0, C.bg);

    var y = pad;
    drawHeader(ctx, W, pad, headerH, model, meta);
    y += headerH + 12;

    var k = model.kpi, top3 = (model.people || []).slice(0, 3);
    var tiles = [
      { c: C.petrol, g: '✓', label: 'إجمالي الزيارات', v: N(k.visits), s: N(k.completed) + ' مكتملة · ' + N(k.drafts) + ' مسودة' },
      { c: C.sky, g: '◷', label: 'سجلات الحضور', v: N(k.att), s: 'موظفين: ' + N((model.timeline || []).length) },
      { c: C.orange, g: '⇥', label: narrow ? 'سجلات مكتملة' : 'سجلات مكتملة (حضور وانصراف)', v: N(k.checkouts), s: PT(PC(k.checkouts, k.att)) + ' · بدون انصراف ' + N(k.missingCheckout) },
      { c: C.green, g: '★', label: narrow ? 'أكثر المندوبين زيارة' : 'أكثر 3 مندوبين زيارة', v: (narrow ? top3.slice(0, 2) : top3).map(function (p) { return p.name.split(' ')[0]; }).join(' · ') || '—', s: top3.map(function (p) { return N(p.visits); }).join(' · ') + ' زيارة', vs: narrow ? 13 : 15 }
    ];
    if (narrow) {
      var tw2 = (W - pad * 2 - 10) / 2;
      for (var i = 0; i < 4; i++) {
        var cx = W - pad - tw2 - (i % 2) * (tw2 + 10);
        var cy = y + Math.floor(i / 2) * (tileH + 10);
        tile(ctx, cx, cy, tw2, tileH, tiles[i].c, tiles[i].g, tiles[i].label, tiles[i].v, tiles[i].s, tiles[i].vs);
      }
      y += tileH * 2 + 10 + 12;
    } else {
      var tw = (W - pad * 2 - 36) / 4;
      tiles.forEach(function (t, i) { tile(ctx, W - pad - tw - i * (tw + 12), y, tw, tileH, t.c, t.g, t.label, t.v, t.s, t.vs); });
      y += tileH + 12;
    }

    if (narrow) {
      B(ctx, pad, y, W - pad * 2, tlH, 12, C.white, C.line);
      panelTimeline(ctx, pad + 12, y + 12, W - pad * 2 - 24, tlH - 24, model, tl, maxTl, true);
      y += tlH + 12;
      B(ctx, pad, y, W - pad * 2, vrH, 12, C.white, C.line);
      panelReps(ctx, pad + 12, y + 12, W - pad * 2 - 24, vrH - 24, model, vr, types, maxVr, true);
      y += vrH + 12;
      [cardDrafts, cardGeo, cardTypes].forEach(function (fn) {
        B(ctx, pad, y, W - pad * 2, cardH, 12, C.white, C.line);
        fn(ctx, pad + 12, y + 12, W - pad * 2 - 24, cardH - 24, model, true);
        y += cardH + 12;
      });
    } else {
      var pw = (W - pad * 2 - 12) / 2, ph = Math.max(tlH, vrH);
      B(ctx, pad, y, pw, ph, 12, C.white, C.line);
      panelAttWide(ctx, pad + 14, y + 14, pw - 28, ph - 28, model);
      B(ctx, W - pad - pw, y, pw, ph, 12, C.white, C.line);
      panelReps(ctx, W - pad - pw + 14, y + 14, pw - 28, ph - 28, model, vr, types, maxVr, false);
      y += ph + 12;
      var cw = (W - pad * 2 - 36) / 4;
      [cardTypes, cardGeo, cardEntities, cardDrafts].forEach(function (fn, i) {
        var cx2 = W - pad - cw - i * (cw + 12);
        B(ctx, cx2, y, cw, cardH, 12, C.white, C.line);
        fn(ctx, cx2 + 12, y + 12, cw - 24, cardH - 24, model, false);
      });
      y += cardH + 12;
    }

    var fy = narrow ? y + 12 : Math.max(y + 12, H - 26);
    T(ctx, 'تقرير مبني على تصدير النظام · كل رقم محسوب من الزيارات والحضور في نفس الفلتر', W - pad, fy, { size: 10, color: C.mut, maxW: W - pad * 2 });
    if (!narrow) L(ctx, 'Team Performance Report', pad, fy, { size: 9, color: '#9fb0bf' });
    return cv;
  }

  function panelTimeline(ctx, x, y, w, h, model, tl, maxRows, narrow) {
    var rows = tl.slice(0, maxRows);
    var open = tl.filter(function (t) { return t.open; }).length;
    panelTitle(ctx, x, y + 8, w, 'حالة الحضور والانصراف', 'متوسط مدة اليوم ' + HM(model.kpi.avgDur == null ? null : Math.round(model.kpi.avgDur)) + ' · ' + tl.length + ' موظف' + (open ? ' · ' + open + ' بدون انصراف' : ''), [
      { color: C.green, label: 'مكتمل' }, { color: C.orange, label: 'حضور فقط' }
    ], narrow);
    if (!rows.length) { T(ctx, 'مفيش سجلات حضور في الفلتر الحالي', x + w, y + 70, { size: 11, color: C.mut }); return; }
    var t0 = Infinity, t1 = -Infinity;
    rows.forEach(function (r) {
      if (r.inMin < t0) t0 = r.inMin;
      var e = r.outMin == null ? r.inMin + 30 : r.outMin;
      if (e > t1) t1 = e;
    });
    if (t1 - t0 < 60) t1 = t0 + 60;
    var fsT = narrow ? 12 : 10.5;       /* وقت الحضور/الانصراف */
    var fsO = narrow ? 10.5 : 9.5;      /* «بدون انصراف» */
    var fsD = narrow ? 10 : 9.5;        /* مدة اليوم */
    var rowH = narrow ? 40 : 26;
    var nameW = narrow ? 0 : w * 0.33;
    var top = y + (narrow ? 80 : 54);
    var inColW = 0, outColW = 0;
    R.font(ctx, fsT, '700');
    rows.forEach(function (r) {
      var a = ctx.measureText(HM(r.inMin)).width;
      if (a > inColW) inColW = a;
    });
    R.font(ctx, fsO, '600');
    rows.forEach(function (r) {
      var b = ctx.measureText(r.open ? 'بدون انصراف' : HM(r.outMin)).width;
      if (b > outColW) outColW = b;
    });
    inColW = Math.ceil(inColW) + 6; outColW = Math.ceil(outColW) + 6;
    var inRight = narrow ? (x + w) : (x + w - nameW - 10);
    var barR = inRight - inColW - 10, barL = x + outColW + 10;
    var span = Math.max(30, barR - barL);
    var X = function (t) { return barL + span * (1 - (t - t0) / (t1 - t0)); };
    /* عناوين الأعمدة */
    T(ctx, 'حضور', inRight, top - 16, { size: 9.5, color: C.mut });
    T(ctx, 'انصراف', x, top - 16, { size: 9.5, color: C.mut, align: 'left' });
    var barH = narrow ? 14 : 12;
    rows.forEach(function (r, i) {
      var ny = top + i * rowH + 12;
      var by = narrow ? ny + 16 : ny;
      T(ctx, r.name, x + w, ny, { size: narrow ? 10.5 : 10, color: C.ink, maxW: narrow ? w : nameW - 6 });
      B(ctx, barL, by - barH / 2, span, barH, barH / 2, C.soft);
      var e = r.outMin == null ? Math.min(t1, r.inMin + 30) : r.outMin;
      var x1 = X(e), x2 = X(r.inMin);
      var bw = Math.max(4, x2 - x1);
      B(ctx, x1, by - barH / 2, bw, barH, barH / 2, r.open ? C.orange : C.green);
      /* مدة اليوم (انصراف − حضور) على نفس سطر الشريط */
      R.font(ctx, fsD, '700');
      if (r.open) {
        T(ctx, '—', barL + span / 2, by, { size: fsD, color: C.mut, align: 'center' });
      } else {
        var dmin = r.outMin - r.inMin; if (dmin < 0) dmin += 1440;
        var dTxt = HM(dmin), dW2 = ctx.measureText(dTxt).width;
        if (bw >= dW2 + 14) T(ctx, dTxt, (x1 + x2) / 2, by, { size: fsD, weight: '700', color: '#fff', align: 'center' });
        else if (x1 - barL >= dW2 + 10) T(ctx, dTxt, barL + (x1 - barL) / 2, by, { size: fsD, weight: '700', color: C.ink, align: 'center' });
        else if (barR - x2 >= dW2 + 10) T(ctx, dTxt, x2 + (barR - x2) / 2, by, { size: fsD, weight: '700', color: C.ink, align: 'center' });
        else T(ctx, dTxt, x1 - 6, by, { size: fsD, weight: '700', color: C.ink });
      }
      T(ctx, HM(r.inMin), inRight, by, { size: fsT, weight: '700', color: C.ink });
      if (r.open) T(ctx, 'بدون انصراف', x, by, { size: fsO, weight: '600', color: '#c2410c', align: 'left' });
      else T(ctx, HM(r.outMin), x, by, { size: fsT, weight: '700', color: C.ink, align: 'left' });
    });
    var ay = top + rows.length * rowH + (narrow ? 2 : 14);
    if (!narrow) {
      L(ctx, HM(t0), barR, ay, { size: 9, color: C.mut, align: 'right' });
      L(ctx, HM(Math.round(t1)), barL, ay, { size: 9, color: C.mut });
    }
    if (tl.length > maxRows) T(ctx, 'و' + (tl.length - maxRows) + ' غيرهم', x + w, ay, { size: 9, color: C.mut });
  }

  /* لوحة الحضور بالعرض: بلوكين (مكتمل / بدون انصراف) مع المدة على نفس السطر */
  function panelAttWide(ctx, x, y, w, h, model) {
    var tl = model.timeline || [];
    var complete = tl.filter(function (t) { return !t.open; });
    var openR = tl.filter(function (t) { return t.open; });
    var avg = model.kpi.avgDur == null ? null : Math.round(model.kpi.avgDur);
    panelTitle(ctx, x, y + 8, w, 'حالة الحضور والانصراف', 'متوسط مدة اليوم ' + HM(avg) + ' · ' + tl.length + ' موظف' + (openR.length ? ' · ' + openR.length + ' بدون انصراف' : ''), [
      { color: C.green, label: 'مكتمل' }, { color: C.orange, label: 'حضور فقط' }
    ], false);
    var t0 = Infinity, t1 = -Infinity;
    tl.forEach(function (r) {
      if (r.inMin < t0) t0 = r.inMin;
      var e = r.outMin == null ? r.inMin + 30 : r.outMin;
      if (e > t1) t1 = e;
    });
    if (t1 - t0 < 60) t1 = t0 + 60;
    var nameW = 150, durW = 74, outW = 50, inW = 42;
    var nameR = x + w, inRight = x + w - nameW - 8, inLeft = inRight - inW;
    var outLeft = x + durW + 10, outRight = outLeft + outW;
    var lineR = inLeft - 10, lineL = outRight + 10;
    var span = Math.max(40, lineR - lineL);
    var X = function (t) { return lineL + span * (1 - (t - t0) / (t1 - t0)); };
    var rowH = 24;
    function block(title, rows, maxRows, isOpen, top) {
      R.font(ctx, 10.5, '700');
      var tw = ctx.measureText(title).width;
      T(ctx, title, x + w, top, { size: 10.5, weight: '700', color: C.ink, maxW: w - 40 });
      var chipX = x + w - tw - 34;
      B(ctx, chipX, top - 7, 24, 14, 7, isOpen ? '#fde8d3' : '#dff3e8');
      L(ctx, N(rows.length), chipX + 12, top, { size: 8.5, weight: '700', color: isOpen ? '#c2410c' : '#1f7a52', align: 'center' });
      var shown = rows.slice(0, maxRows);
      shown.forEach(function (r, i) {
        var ry = top + 18 + i * rowH;
        T(ctx, r.name, nameR, ry, { size: 10, color: C.ink, maxW: nameW });
        var x2 = X(r.inMin);
        T(ctx, HM(r.inMin), inRight, ry, { size: 10, weight: '700', color: C.ink });
        B(ctx, lineL, ry - 2, span, 4, 2, C.soft);
        if (!isOpen) {
          var x1 = X(r.outMin);
          B(ctx, x1, ry - 2, Math.max(4, x2 - x1), 4, 2, C.green);
          T(ctx, HM(r.outMin), outLeft, ry, { size: 10, weight: '700', color: C.ink, align: 'left' });
          var d = r.outMin - r.inMin; if (d < 0) d += 1440;
          B(ctx, x, ry - 9, durW - 8, 18, 9, C.soft);
          T(ctx, HM(d) + ' ساعة', x + durW - 12, ry, { size: 9.5, weight: '700', color: C.ink });
          circle(ctx, x1, ry, 3.4, C.green); circle(ctx, x2, ry, 3.4, C.green);
        } else {
          circle(ctx, x2, ry, 3.4, C.orange);
          B(ctx, x, ry - 9, durW - 8, 18, 9, '#fdf1e6');
          T(ctx, 'بدون انصراف', x + durW - 12, ry, { size: 9, weight: '600', color: '#c2410c' });
        }
      });
      var end = top + 18 + shown.length * rowH;
      if (rows.length > shown.length) { T(ctx, 'و' + (rows.length - shown.length) + ' غيرهم', x + w, end, { size: 9, color: C.mut }); end += 14; }
      return end + 6;
    }
    var yy = y + 44;
    yy = block('سجلات مكتملة (حضور وانصراف)', complete, 6, false, yy);
    yy = block('حضور فقط بدون انصراف', openR, 8, true, yy);
    T(ctx, 'متوسط مدة اليوم: ' + HM(avg) + ' ساعة', x + w, yy + 10, { size: 11, weight: '700', color: C.ink });
    L(ctx, 'من ' + N(model.kpi.durCount || 0) + ' سجل مكتمل', x + 4, yy + 10, { size: 9, color: C.mut });
  }

  function circle(ctx, cx, cy, r, color) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); }

  /* توزيع الجهات: أكثر الجهات زيارة */
  function cardEntities(ctx, x, y, w, h, model) {
    panelTitle(ctx, x, y + 8, w, 'توزيع الجهات', null, null);
    var counts = {};
    (model.visits || []).forEach(function (v) { var e = String(v.entity || '').trim(); if (e) counts[e] = (counts[e] || 0) + 1; });
    var list = Object.keys(counts).map(function (k) { return { name: k, n: counts[k] }; }).sort(function (a, b) { return b.n - a.n; });
    if (!list.length) { T(ctx, 'مفيش جهات في الفلتر الحالي', x + w, y + 60, { size: 11, color: C.mut }); return; }
    var ry = y + 44;
    list.slice(0, 3).forEach(function (it) {
      T(ctx, it.name, x + w, ry, { size: 10, color: C.ink, maxW: w - 44 });
      B(ctx, x, ry - 9, 26, 18, 9, C.soft);
      L(ctx, N(it.n), x + 13, ry, { size: 10, weight: '700', color: C.ink, align: 'center' });
      ry += 24;
    });
    if (list.length > 3) T(ctx, 'و' + (list.length - 3) + ' جهة غيرهم', x + w, ry + 2, { size: 9, color: C.mut });
  }

  function panelReps(ctx, x, y, w, h, model, vr, types, maxRows, narrow) {
    var rows = vr.slice(0, maxRows);
    var legend = types.slice(0, narrow ? 2 : 3).map(function (t, i) { return { color: TC[i % TC.length], label: shortType(t) }; });
    panelTitle(ctx, x, y + 8, w, 'الزيارات حسب المندوب ونوع الزيارة', rows.length + ' مندوب · ' + N(model.kpi.visits) + ' زيارة', legend, narrow);
    if (!rows.length) { T(ctx, 'مفيش زيارات في الفلتر الحالي', x + w, y + 70, { size: 11, color: C.mut }); return; }
    var nameW = narrow ? w * 0.38 : w * 0.33;
    var barX = x + 30, barW = w - nameW - 56;
    var top = y + (narrow ? 64 : 46), rowH = narrow ? 30 : 28;
    var maxV = rows[0].visits || 1;
    rows.forEach(function (r, i) {
      var ry = top + i * rowH + rowH / 2;
      T(ctx, r.name, x + w, ry, { size: 10, color: C.ink, maxW: nameW - 6 });
      L(ctx, N(r.visits), barX - 6, ry, { size: 10, weight: '700', color: C.ink, align: 'right' });
      B(ctx, barX, ry - 7, barW, 14, 4, C.soft);
      var cur = barX + barW;
      types.forEach(function (t, ti) {
        var n = r.byType[t] || 0;
        if (!n) return;
        var segW = (n / maxV) * barW;
        B(ctx, cur - segW, ry - 7, segW, 14, 2, TC[ti % TC.length]);
        if (segW > 22) L(ctx, N(n), cur - segW / 2, ry, { size: 9, weight: '700', color: '#fff', align: 'center' });
        cur -= segW;
      });
    });
    var ay = top + rows.length * rowH + 8;
    if (vr.length > maxRows) T(ctx, 'و' + (vr.length - maxRows) + ' مندوب غيرهم', x + w, ay, { size: 9, color: C.mut });
  }

  function shortType(t) {
    var s = String(t || 'غير محدد');
    if (s.indexOf('مؤسسات') >= 0 || s.indexOf('حكومي') >= 0) return 'حكومي';
    if (s.indexOf('Acceptance') >= 0 || s.indexOf('قبول') >= 0) return 'قبول';
    if (s.indexOf('فرع') >= 0) return 'فرع';
    return s.length > 10 ? s.slice(0, 10) + '…' : s;
  }

  function cardDrafts(ctx, x, y, w, h, model, narrow) {
    var k = model.kpi;
    panelTitle(ctx, x, y + 8, w, 'الزيارات: مسودة مقابل مكتملة', null, null);
    var pC = PC(k.completed, k.visits), pD = PC(k.drafts, k.visits);
    var vt = PT(pC);
    R.font(ctx, 26, '700');
    var vw = ctx.measureText(vt).width;
    T(ctx, vt, x + w, y + 50, { size: 26, weight: '700', color: C.green, maxW: w * 0.6 });
    T(ctx, 'مكتملة', x + w - Math.min(vw + 10, w * 0.62), y + 50, { size: 11, color: C.mut, align: 'right', maxW: w * 0.3 });
    var rowY = y + 76;
    function bar(label, n, p, color) {
      T(ctx, label, x + w, rowY, { size: 10.5, color: C.ink, maxW: w * 0.42 });
      L(ctx, N(n) + ' · ' + PT(p), x, rowY, { size: 10.5, weight: '700', color: color, align: 'left' });
      B(ctx, x, rowY + 12, w, 8, 4, C.soft);
      var bw2 = w * ((p || 0) / 100);
      if (bw2 > 0) B(ctx, x + w - bw2, rowY + 12, bw2, 8, 4, color);
      rowY += 32;
    }
    bar('مكتملة', k.completed, pC, C.green);
    bar('مسودات', k.drafts, pD, C.orange);
    T(ctx, 'متوسط مدة اليوم ' + HM(k.avgDur == null ? null : Math.round(k.avgDur)) + ' · ' + N(k.durCount) + ' سجل مكتمل', x + w, rowY + 6, { size: 10, color: C.mut, maxW: w });
  }

  function cardGeo(ctx, x, y, w, h, model, narrow) {
    panelTitle(ctx, x, y + 8, w, 'التوزيع الجغرافي', null, null);
    var regs = model.byRegion || [], govs = (model.byGov || []).slice(0, 3);
    var maxR = regs.length ? regs[0].visits : 1;
    var ry = y + 44;
    regs.slice(0, 3).forEach(function (r, i) {
      T(ctx, r.region, x + w, ry, { size: 10.5, color: C.ink, maxW: w * 0.55 });
      L(ctx, N(r.visits), x + 2, ry, { size: 10, weight: '700', color: C.ink, align: 'left' });
      B(ctx, x + 26, ry + 10, (w - 30) * (r.visits / maxR), 5, 3, TC[i % TC.length]);
      ry += 28;
    });
    if (govs.length) {
      var gtxt = govs.map(function (g) { return g.gov + ' ' + N(g.visits); }).join(' · ');
      T(ctx, 'أعلى المحافظات: ' + gtxt, x + w, ry + 4, { size: 9.5, color: C.mut, maxW: w });
    }
  }

  function cardTypes(ctx, x, y, w, h, model, narrow) {
    panelTitle(ctx, x, y + 8, w, 'تصنيف الزيارات', null, null);
    var types = model.typeList || [];
    var ry = y + 44, maxN = types.length ? (model.types[types[0]] || 1) : 1;
    types.slice(0, 4).forEach(function (t, i) {
      B(ctx, x + w - 9, ry - 4, 9, 9, 2, TC[i % TC.length]);
      R.font(ctx, 10.5, '400');
      var tw2 = Math.min(ctx.measureText(shortType(t)).width, w * 0.55);
      T(ctx, shortType(t), x + w - 15, ry, { size: 10.5, color: C.ink, maxW: w * 0.55 });
      L(ctx, N(model.types[t]), x + w - 15 - tw2 - 8, ry, { size: 10, weight: '700', color: C.ink, align: 'right' });
      ry += 24;
    });
    if (types.length > 4) T(ctx, 'و' + (types.length - 4) + ' تصنيفات تانية', x + w, ry + 4, { size: 9, color: C.mut });
  }

  function strBytes(s) { var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 0xff; return a; }
  function toBlob(cv, type, q) {
    return new Promise(function (res) { cv.toBlob(function (b) { res(b); }, type, q); });
  }
  function jpegBytes(cv) {
    var url = cv.toDataURL('image/jpeg', 0.92);
    var b64 = url.split(',')[1], bin = atob(b64);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }
  function pdfBlob(cv) {
    var jpg = jpegBytes(cv), px = cv.width, py = cv.height;
    var pw = 841.89, ph = 595.28, m = 18;
    var sc = Math.min((pw - 2 * m) / px, (ph - 2 * m) / py);
    var iw = px * sc, ih = py * sc, ix = (pw - iw) / 2, iy = (ph - ih) / 2;
    var content = 'q ' + iw.toFixed(2) + ' 0 0 ' + ih.toFixed(2) + ' ' + ix.toFixed(2) + ' ' + iy.toFixed(2) + ' cm /Im0 Do Q';
    var objs = [];
    objs[1] = strBytes('<< /Type /Catalog /Pages 2 0 R >>');
    objs[2] = strBytes('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    objs[3] = strBytes('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw.toFixed(2) + ' ' + ph.toFixed(2) + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    var head = strBytes('<< /Type /XObject /Subtype /Image /Width ' + px + ' /Height ' + py + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n');
    var tail = strBytes('\nendstream');
    var img = new Uint8Array(head.length + jpg.length + tail.length);
    img.set(head, 0); img.set(jpg, head.length); img.set(tail, head.length + jpg.length);
    objs[4] = img;
    objs[5] = strBytes('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
    var out = [], offsets = [], total = 0;
    function push(b) { out.push(b); total += b.length; }
    push(strBytes('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n'));
    for (var i = 1; i <= 5; i++) {
      offsets[i] = total;
      push(strBytes(i + ' 0 obj\n')); push(objs[i]); push(strBytes('\nendobj\n'));
    }
    var xref = total;
    var xs = 'xref\n0 6\n0000000000 65535 f \n';
    for (var j = 1; j <= 5; j++) xs += ('0000000000' + offsets[j]).slice(-10) + ' 00000 n \n';
    xs += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    push(strBytes(xs));
    var buf = new Uint8Array(total), off = 0;
    out.forEach(function (b) { buf.set(b, off); off += b.length; });
    return new Blob([buf], { type: 'application/pdf' });
  }
  function save(blob, name) {
    var a = document.createElement('a'), u = URL.createObjectURL(blob);
    a.href = u; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(u); if (a.parentNode) a.parentNode.removeChild(a); }, 2000);
  }
  function png(cv, name) { return toBlob(cv, 'image/png').then(function (b) { save(b, name + '.png'); return b; }); }
  function pdf(cv, name) { save(pdfBlob(cv), name + '.pdf'); return true; }

  R.draw = draw; R.png = png; R.pdf = pdf; R.pdfBlob = pdfBlob;
})(window);
