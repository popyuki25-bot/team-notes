/* رسوم الكانفس — عربي/إنجليزي، تصدير 2x، تصميم موحّد مع هوية التطبيقات */
(function (root) {
  'use strict';
  var FF = "'Readex Pro', Tahoma, sans-serif";
  var F = "500 12px " + FF, FB = "700 13px " + FF, FS = "500 10.5px " + FF, FXS = "500 9.5px " + FF;

  function T(ar, en) { return (root.I18N && root.I18N.t) ? root.I18N.t(ar, en) : ar; }
  function RTL() { return !(root.I18N && root.I18N.lang === 'en'); }

  function theme() {
    var d = document.body.classList.contains('dark');
    return d
      ? { bg: '#102436', ink: '#e6f3f8', mut: '#9bb8c6', grid: '#1e3f57', track: '#173346', c1: '#4cc0ee', c2: '#2b9fb0', green: '#4cc38a', red: '#e2705f', grey: '#5d7686' }
      : { bg: '#ffffff', ink: '#0b2545', mut: '#5b7387', grid: '#eef3f6', track: '#eef3f6', c1: '#38b6e8', c2: '#0e6b7a', green: '#2f9e6b', red: '#d64541', grey: '#b8c4cc' };
  }

  function setup(cv, cssH) {
    var dpr = Math.max(2, Math.min(window.devicePixelRatio || 1, 3)); // تصدير 2x على الأقل
    var w = Math.max(240, cv.clientWidth || cv.parentElement.clientWidth || 300);
    cv.style.height = cssH + 'px';
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(cssH * dpr);
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var t = theme();
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, w, cssH);
    ctx.textBaseline = 'middle';
    return { ctx: ctx, w: w, h: cssH, t: t, dpr: dpr };
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, Math.abs(h) / 2, Math.abs(w) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function niceMax(v) {
    if (!v || v <= 4) return 4;
    var p = Math.pow(10, Math.floor(Math.log10(v)));
    var n = v / p;
    var step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return step * p;
  }

  function ell(ctx, s, maxW) {
    s = String(s);
    if (ctx.measureText(s).width <= maxW) return s;
    var o = s;
    while (o.length > 3 && ctx.measureText(o + '…').width > maxW) o = o.slice(0, -1);
    return o + '…';
  }

  function wrapText(ctx, s, maxW) {
    var words = String(s).split(/\s+/).filter(function (w) { return w.length; });
    var lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var test = cur ? cur + ' ' + words[i] : words[i];
      if (!cur || ctx.measureText(test).width <= maxW) cur = test;
      else { lines.push(cur); cur = words[i]; }
    }
    if (cur) lines.push(cur);
    // كلمة واحدة أطول من العرض: نقصّرها بالحرف
    return lines.map(function (l) { return ell(ctx, l, maxW); });
  }

  function gradient(ctx, x1, y1, x2, y2, a, b) {
    var g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, a); g.addColorStop(1, b);
    return g;
  }

  function noData(s, ctx, h) {
    ctx.fillStyle = s.t.mut; ctx.font = F; ctx.textAlign = 'center';
    ctx.fillText(T('لا توجد بيانات', 'No data'), s.w / 2, h / 2);
  }

  /* ===== بار أفقي مدوّر بتدرج =====
     موبايل (عرض < 520): الاسم في سطر لوحده فوق البار، والبار بعرض الشاشة كامل.
     ديسك توب: الاسم جانب البار. */
  function barH(cv, items, opts) {
    opts = opts || {};
    var n = items.length;
    var W = Math.max(240, cv.clientWidth || cv.parentElement.clientWidth || 300);
    var rtl = RTL();
    var stacked = opts.stacked != null ? opts.stacked : W < 520;
    var mctx = cv.getContext('2d');
    var h, i, it;

    if (!n) {
      var s0 = setup(cv, 120);
      noData(s0, s0.ctx, 120);
      return 120;
    }

    if (stacked) {
      /* ---- تخطيط الموبايل: اسم فوق البار ---- */
      var padX = 4, nameW = W - padX * 2;
      var sizes = [13, 12.5, 12, 11.5, 11, 10.5, 10, 9.5];
      var fs = 10, linesOf = [];
      for (var si = 0; si < sizes.length; si++) {
        mctx.font = '500 ' + sizes[si] + 'px ' + FF;
        linesOf = items.map(function (x) { return wrapText(mctx, x.label, nameW); });
        var maxL = linesOf.reduce(function (a, l) { return Math.max(a, l.length); }, 0);
        if (maxL <= 2) { fs = sizes[si]; break; }
      }
      if (!linesOf.length) linesOf = items.map(function (x) { return [String(x.label)]; });
      var lineH = fs + 5;
      var barHgt = 14;
      var gapName = 5, gapRow = 12;
      var heights = linesOf.map(function (l) { return l.length * lineH + gapName + barHgt + gapRow; });
      var total = 8 + heights.reduce(function (a, b) { return a + b; }, 0);
      h = Math.max(120, total);

      var s = setup(cv, h), ctx = s.ctx, t = s.t;
      var max = niceMax(Math.max.apply(null, items.map(function (x) { return x.value; })));

      // شبكة رأسية خفيفة
      ctx.strokeStyle = t.grid; ctx.lineWidth = 1;
      for (var g = 1; g <= 3; g++) {
        var gx = padX + ((W - padX * 2) * g) / 4;
        ctx.beginPath(); ctx.moveTo(gx, 6); ctx.lineTo(gx, h - 6); ctx.stroke();
      }

      var y = 8;
      items.forEach(function (x, idx) {
        var lines = linesOf[idx];
        ctx.font = '500 ' + fs + 'px ' + FF;
        ctx.fillStyle = t.ink;
        ctx.textAlign = rtl ? 'right' : 'left';
        ctx.direction = 'ltr';
        var lx = rtl ? W - padX : padX;
        lines.forEach(function (ln, li) {
          ctx.fillText(ln, lx, y + lineH / 2 + li * lineH);
        });
        var by = y + lines.length * lineH + gapName;
        // مسار كامل العرض
        ctx.fillStyle = t.track;
        rr(ctx, padX, by, W - padX * 2, barHgt, barHgt / 2); ctx.fill();
        // البار
        var bw = Math.max(6, (x.value / max) * (W - padX * 2));
        var bx = rtl ? W - padX - bw : padX;
        ctx.fillStyle = x.color || gradient(ctx, rtl ? W - padX : padX, 0, rtl ? W - padX - bw : padX + bw, 0, t.c1, t.c2);
        rr(ctx, bx, by, bw, barHgt, barHgt / 2); ctx.fill();
        // القيمة
        ctx.font = FB;
        var vtxt = String(x.value) + (opts.unit ? ' ' + opts.unit : '');
        var vw = ctx.measureText(vtxt).width;
        if (bw > vw + 20) {
          ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
          ctx.fillText(vtxt, bx + bw / 2, by + barHgt / 2);
        } else {
          ctx.fillStyle = t.ink;
          ctx.textAlign = rtl ? 'left' : 'right';
          ctx.fillText(vtxt, rtl ? bx - 6 : bx + bw + 6, by + barHgt / 2);
        }
        y += heights[idx];
      });
      return h;
    }

    /* ---- تخطيط الديسك توب: الاسم جانب البار ---- */
    var rowH = opts.rowH || 30;
    h = Math.max(120, n * rowH + 30);
    var s2 = setup(cv, h), ctx2 = s2.ctx, t2 = s2.t;
    var max2 = niceMax(Math.max.apply(null, items.map(function (x) { return x.value; })));
    var labelW = Math.min(190, Math.max(110, s2.w * 0.46));
    var valW = 30;
    var sizes2 = [12, 11.5, 11, 10.5, 10, 9.5];
    var lfs = 9.5;
    for (var sj = 0; sj < sizes2.length; sj++) {
      ctx2.font = '500 ' + sizes2[sj] + 'px ' + FF;
      var fits = items.every(function (x) { return ctx2.measureText(String(x.label)).width <= labelW - 2; });
      if (fits) { lfs = sizes2[sj]; break; }
    }
    var barMax = Math.max(40, s2.w - labelW - valW - 14);
    var labelX = rtl ? s2.w - 4 : 4;
    var trackX = rtl ? labelX - labelW - barMax : labelX + labelW;

    ctx2.strokeStyle = t2.grid; ctx2.lineWidth = 1;
    for (var gg = 1; gg <= 3; gg++) {
      var gx2 = trackX + (barMax * gg) / 4;
      ctx2.beginPath(); ctx2.moveTo(gx2, 6); ctx2.lineTo(gx2, h - 6); ctx2.stroke();
    }

    var yy2 = 8;
    items.forEach(function (x) {
      ctx2.font = '500 ' + lfs + 'px ' + FF; ctx2.fillStyle = t2.ink;
      ctx2.textAlign = rtl ? 'right' : 'left';
      ctx2.direction = 'ltr';
      ctx2.fillText(ell(ctx2, x.label, labelW), labelX, yy2 + rowH / 2);
      ctx2.fillStyle = t2.track;
      rr(ctx2, trackX, yy2 + 7, barMax, rowH - 16, (rowH - 16) / 2); ctx2.fill();
      var bw2 = Math.max(4, (x.value / max2) * barMax);
      var bx2 = rtl ? labelX - labelW - bw2 : trackX;
      ctx2.fillStyle = x.color || gradient(ctx2, rtl ? labelX - labelW : trackX, 0, rtl ? labelX - labelW - bw2 : trackX + bw2, 0, t2.c1, t2.c2);
      rr(ctx2, bx2, yy2 + 7, bw2, rowH - 16, (rowH - 16) / 2); ctx2.fill();
      ctx2.font = FB;
      var vtxt2 = String(x.value) + (opts.unit ? ' ' + opts.unit : '');
      if (bw2 > ctx2.measureText(vtxt2).width + 18) {
        ctx2.fillStyle = '#fff'; ctx2.textAlign = 'center';
        ctx2.fillText(vtxt2, bx2 + bw2 / 2, yy2 + rowH / 2);
      } else {
        ctx2.fillStyle = t2.ink;
        ctx2.textAlign = rtl ? 'left' : 'right';
        ctx2.fillText(vtxt2, rtl ? bx2 - 6 : bx2 + bw2 + 6, yy2 + rowH / 2);
      }
      yy2 += rowH;
    });
    return h;
  }

  /* ===== لاين ناعم + مساحة متدرجة ===== */
  function monotone(pts) {
    // Fritsch–Carlson
    var n = pts.length;
    if (n < 2) return { pts: pts, t: [0], dx: [0] };
    var dx = [], dy = [], m = [], t = [];
    for (var i = 0; i < n - 1; i++) { dx[i] = pts[i + 1].x - pts[i].x; dy[i] = pts[i + 1].y - pts[i].y; m[i] = dy[i] / (dx[i] || 1); }
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (var j = 1; j < n - 1; j++) t[j] = m[j - 1] * m[j] <= 0 ? 0 : (m[j - 1] + m[j]) / 2;
    for (var k = 0; k < n - 1; k++) {
      if (m[k] === 0) { t[k] = 0; t[k + 1] = 0; continue; }
      var a = t[k] / m[k], b = t[k + 1] / m[k], ss = a * a + b * b;
      if (ss > 9) { var tau = 3 / Math.sqrt(ss); t[k] = tau * a * m[k]; t[k + 1] = tau * b * m[k]; }
    }
    return { pts: pts, t: t, dx: dx };
  }

  function pathSmooth(ctx, mm) {
    var p = mm.pts, t = mm.t, dx = mm.dx;
    if (!p || !p.length) return;
    ctx.moveTo(p[0].x, p[0].y);
    if (p.length < 2) return;
    for (var i = 0; i < p.length - 1; i++) {
      var h = dx[i];
      ctx.bezierCurveTo(p[i].x + h / 3, p[i].y + (t[i] * h) / 3, p[i + 1].x - h / 3, p[i + 1].y - (t[i + 1] * h) / 3, p[i + 1].x, p[i + 1].y);
    }
  }

  function line(cv, series, labels, opts) {
    opts = opts || {};
    var h = opts.h || 230;
    var rtl = RTL();
    var s = setup(cv, h), ctx = s.ctx, t = s.t;
    var padT = 26, padB = 30;
    var padL = 34, padR = 14;
    var plotW = s.w - padL - padR, plotH = h - padT - padB;
    var n = labels.length;
    if (!n) { noData(s, ctx, h); return h; }
    var all = [];
    series.forEach(function (se) { se.values.forEach(function (v) { all.push(v); }); });
    var max = niceMax(Math.max.apply(null, all.concat([1])));

    ctx.strokeStyle = t.grid; ctx.lineWidth = 1;
    for (var g = 0; g <= 4; g++) {
      var yy = padT + (plotH * g) / 4;
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + plotW, yy); ctx.stroke();
      ctx.fillStyle = t.mut; ctx.font = FS; ctx.textAlign = rtl ? 'right' : 'left';
      ctx.fillText(String(Math.round(max - (max * g) / 4)), rtl ? padL - 6 : padL + 4, yy);
    }

    function X(i) { return n === 1 ? padL + plotW / 2 : (rtl ? padL + plotW - (plotW * i) / (n - 1) : padL + (plotW * i) / (n - 1)); }
    function Y(v) { return padT + plotH - (v / max) * plotH; }

    labels.forEach(function (lb, i) {
      if (n > 7 && i % Math.ceil(n / 6) !== 0 && i !== n - 1) return;
      ctx.fillStyle = t.mut; ctx.font = FS; ctx.textAlign = 'center';
      ctx.fillText(String(lb).slice(5), X(i), padT + plotH + 13);
    });

    var first = series[0];
    if (first && n > 1) {
      var pts = first.values.map(function (v, i) { return { x: X(i), y: Y(v) }; });
      var mm = monotone(pts);
      ctx.beginPath();
      pathSmooth(ctx, mm);
      ctx.lineTo(X(n - 1), padT + plotH);
      ctx.lineTo(X(0), padT + plotH);
      ctx.closePath();
      var ag = ctx.createLinearGradient(0, padT, 0, padT + plotH);
      ag.addColorStop(0, hexA(t.c2, 0.28));
      ag.addColorStop(1, hexA(t.c2, 0.02));
      ctx.fillStyle = ag; ctx.fill();
    }

    series.forEach(function (se) {
      var pts = se.values.map(function (v, i) { return { x: X(i), y: Y(v) }; });
      var mm2 = monotone(pts);
      ctx.beginPath(); pathSmooth(ctx, mm2);
      ctx.strokeStyle = se.color; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.stroke();
      pts.forEach(function (p) {
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = t.bg; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = se.color; ctx.stroke();
      });
    });

    // إبراز أعلى يوم
    var bestI = 0, bestV = -1;
    first.values.forEach(function (v, i) { if (v > bestV) { bestV = v; bestI = i; } });
    if (bestV > 0) {
      var px = X(bestI), py = Y(bestV);
      ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = hexA(first.color, 0.18); ctx.fill();
      ctx.beginPath(); ctx.arc(px, py, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = first.color; ctx.fill();
      var lab = String(bestV);
      ctx.font = FB;
      var tw = ctx.measureText(lab).width + 14;
      var bx = Math.min(s.w - tw - 2, Math.max(2, px - tw / 2));
      var by = Math.max(2, py - 26);
      ctx.fillStyle = first.color;
      rr(ctx, bx, by, tw, 18, 9); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.fillText(lab, bx + tw / 2, by + 9.5);
    }

    var lx = rtl ? s.w - 14 : padL + 2, ly = 8;
    ctx.textAlign = rtl ? 'right' : 'left';
    series.forEach(function (se) {
      var tx = lx;
      if (rtl) {
        // المفتاح من اليمين للشمال
        ctx.fillStyle = t.ink; ctx.font = FS;
        ctx.fillText(se.name, tx, ly + 1);
        var w0 = ctx.measureText(se.name).width;
        ctx.fillStyle = se.color; rr(ctx, tx - w0 - 13, ly - 4, 9, 9, 3); ctx.fill();
        lx = tx - w0 - 27;
      } else {
        ctx.fillStyle = se.color; rr(ctx, tx, ly - 4, 9, 9, 3); ctx.fill();
        ctx.fillStyle = t.ink; ctx.font = FS;
        ctx.fillText(se.name, tx + 13, ly + 1);
        lx += 13 + ctx.measureText(se.name).width + 14;
      }
    });
    return h;
  }

  function hexA(hex, a) {
    var c = hex.replace('#', '');
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    var r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  /* ===== دونات ===== */
  function donut(cv, parts, opts) {
    opts = opts || {};
    var h = opts.h || 250;
    var s = setup(cv, h), ctx = s.ctx, t = s.t;
    var total = parts.reduce(function (a, p) { return a + p.value; }, 0);

    // تخطيط المفتاح: ممكن يبقى أكتر من سطر
    ctx.font = FS;
    var padL2 = 10, maxW = s.w - padL2 * 2, rows = [], cur = [], curW = 0;
    parts.forEach(function (p) {
      var txt = p.label + ' ' + p.value;
      var w = 14 + ctx.measureText(txt).width + 16;
      if (cur.length && curW + w > maxW) { rows.push(cur); cur = []; curW = 0; }
      cur.push({ txt: txt, w: w, color: p.color }); curW += w;
    });
    if (cur.length) rows.push(cur);

    var legendH = rows.length * 18;
    var ringSpace = h - legendH - 8;
    var cx = s.w / 2, cy = 4 + ringSpace / 2;
    var R = Math.min(s.w * 0.30, ringSpace * 0.46);
    var thick = Math.max(13, R * 0.30);

    ctx.beginPath(); ctx.arc(cx, cy, R - thick / 2, 0, Math.PI * 2);
    ctx.strokeStyle = t.track; ctx.lineWidth = thick; ctx.stroke();

    if (total > 0) {
      var startA = -Math.PI / 2;
      parts.forEach(function (p) {
        if (!p.value) return;
        var ang = (p.value / total) * Math.PI * 2;
        var gap = 0.02;
        ctx.beginPath();
        ctx.arc(cx, cy, R - thick / 2, startA + gap / 2, startA + ang - gap / 2);
        ctx.strokeStyle = p.color; ctx.lineWidth = thick; ctx.lineCap = 'butt';
        ctx.stroke();
        startA += ang;
      });
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = t.ink; ctx.font = "700 25px " + FF;
    var head = opts.center == null ? (total ? Math.round((parts[0].value / total) * 100) + '%' : '—') : opts.center;
    ctx.fillText(head, cx, cy - 2);
    ctx.fillStyle = t.mut; ctx.font = FS;
    ctx.fillText(opts.centerLabel || (total ? T('التزام بالموقع', 'Location match') : T('لا توجد بيانات', 'No data')), cx, cy + 19);

    // المفتاح أسفل الرسم
    var ly = h - 8 - (rows.length - 1) * 18;
    rows.forEach(function (row) {
      var lx = padL2;
      ctx.textAlign = 'left'; ctx.font = FS;
      row.forEach(function (it) {
        ctx.fillStyle = it.color; rr(ctx, lx, ly - 5, 10, 10, 3); ctx.fill();
        ctx.fillStyle = t.ink;
        ctx.fillText(it.txt, lx + 14, ly);
        lx += it.w;
      });
      ly += 18;
    });
    return h;
  }

  /* ===== بار رأسي (محافظات) ===== */
  function barV(cv, items, opts) {
    opts = opts || {};
    var h = opts.h || 240;
    var rtl = RTL();
    var s = setup(cv, h), ctx = s.ctx, t = s.t;
    var padT = 20, padB = 48, padL = 34, padR = 12;
    var plotW = s.w - padL - padR, plotH = h - padT - padB;
    var n = items.length;
    if (!n) { noData(s, ctx, h); return h; }
    var max = niceMax(Math.max.apply(null, items.map(function (i) { return i.value; })));
    ctx.strokeStyle = t.grid;
    for (var g = 0; g <= 3; g++) {
      var yy = padT + (plotH * g) / 3;
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + plotW, yy); ctx.stroke();
      ctx.fillStyle = t.mut; ctx.font = FS; ctx.textAlign = rtl ? 'right' : 'left';
      ctx.fillText(String(Math.round(max - (max * g) / 3)), rtl ? padL - 6 : padL + 4, yy);
    }
    var slot = plotW / n, bw = Math.min(30, slot * 0.6);
    items.forEach(function (it, i) {
      var x = rtl ? padL + plotW - slot * (i + 0.5) : padL + slot * (i + 0.5);
      var bh = max ? (it.value / max) * plotH : 0;
      var grd = ctx.createLinearGradient(0, padT + plotH - bh, 0, padT + plotH);
      grd.addColorStop(0, t.c1); grd.addColorStop(1, t.c2);
      ctx.fillStyle = grd;
      rr(ctx, x - bw / 2, padT + plotH - Math.max(3, bh), bw, Math.max(3, bh), Math.min(8, bw / 2)); ctx.fill();
      ctx.fillStyle = t.ink; ctx.font = FB; ctx.textAlign = 'center';
      ctx.fillText(String(it.value), x, padT + plotH - Math.max(3, bh) - 10);
      ctx.save();
      ctx.translate(x, padT + plotH + 9);
      ctx.rotate(rtl ? -Math.PI / 3.4 : Math.PI / 3.4);
      ctx.fillStyle = t.mut; ctx.font = FS; ctx.textAlign = rtl ? 'left' : 'right';
      ctx.fillText(ell(ctx, it.label, 64), 0, 0);
      ctx.restore();
    });
    return h;
  }

  root.Charts = { barH: barH, line: line, donut: donut, barV: barV, theme: theme };
})(typeof self !== 'undefined' ? self : this);
