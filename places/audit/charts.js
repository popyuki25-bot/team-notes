/* رسوم الكانفس — عربي RTL، غربية الأرقام، جاهزة للتصدير PNG */
(function (root) {
  'use strict';
  var FONT = "600 12px 'Readex Pro', Tahoma, sans-serif";
  var FONT_S = "500 11px 'Readex Pro', Tahoma, sans-serif";
  var FONT_B = "700 13px 'Readex Pro', Tahoma, sans-serif";

  function theme() {
    var d = document.body.classList.contains('dark');
    return d
      ? { bg: '#102436', ink: '#e6f3f8', mut: '#9bb8c6', line: '#24455f', grid: '#1d3d55' }
      : { bg: '#ffffff', ink: '#0b2545', mut: '#5b7387', line: '#d7e3ea', grid: '#eaf1f5' };
  }

  function setup(cv, cssH) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(240, cv.clientWidth || cv.parentElement.clientWidth || 300);
    cv.style.height = cssH + 'px';
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(cssH * dpr);
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, cssH);
    var t = theme();
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, w, cssH);
    ctx.textBaseline = 'middle';
    return { ctx: ctx, w: w, h: cssH, t: t };
  }

  function niceMax(v) {
    if (v <= 5) return 5;
    var p = Math.pow(10, Math.floor(Math.log10(v)));
    var n = v / p;
    var step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return step * p;
  }

  function ellipsis(ctx, s, maxW) {
    s = String(s);
    if (ctx.measureText(s).width <= maxW) return s;
    var out = s;
    while (out.length > 3 && ctx.measureText(out + '…').width > maxW) out = out.slice(0, -1);
    return out + '…';
  }

  /* بار أفقي لكل مندوب — الاسم يمين والبار يمتد شمالاً */
  function barH(cv, items, opts) {
    opts = opts || {};
    var color = opts.color || '#0e6b7a';
    var rowH = opts.rowH || 26;
    var n = items.length;
    var h = Math.max(120, n * rowH + 26);
    var s = setup(cv, h), ctx = s.ctx, t = s.t;
    if (!n) { ctx.fillStyle = t.mut; ctx.font = FONT; ctx.textAlign = 'center'; ctx.fillText('لا توجد بيانات', s.w / 2, s.h / 2); return h; }
    var max = niceMax(Math.max.apply(null, items.map(function (i) { return i.value; })));
    var labelW = Math.min(150, Math.max(96, s.w * 0.42));
    var valW = 34;
    var x0 = s.w - 6;                    // بداية (يمين)
    var barMax = x0 - labelW - valW - 8; // أقصى طول للبار
    var y = 8;
    items.forEach(function (it) {
      ctx.font = FONT_S; ctx.fillStyle = t.ink; ctx.textAlign = 'right';
      ctx.fillText(ellipsis(ctx, it.label, labelW), x0, y + rowH / 2 - 1);
      var bw = max ? Math.max(2, (it.value / max) * barMax) : 2;
      var bx = x0 - labelW - bw;
      ctx.fillStyle = t.grid;
      roundRect(ctx, x0 - labelW - barMax, y + 6, barMax, rowH - 13, 4); ctx.fill();
      ctx.fillStyle = it.color || color;
      roundRect(ctx, bx, y + 6, bw, rowH - 13, 4); ctx.fill();
      ctx.fillStyle = t.ink; ctx.font = FONT_B; ctx.textAlign = 'right';
      ctx.fillText(String(it.value), bx - 7, y + rowH / 2 - 1);
      y += rowH;
    });
    return h;
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, h / 2, Math.abs(w) / 2);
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

  /* لاين للاتجاه اليومي — أكس من اليمين للشمال (RTL) */
  function line(cv, series, labels, opts) {
    opts = opts || {};
    var h = opts.h || 220;
    var s = setup(cv, h), ctx = s.ctx, t = s.t;
    var padT = 14, padB = 30, padL = 30, padR = 10;
    var plotW = s.w - padL - padR, plotH = h - padT - padB;
    var all = [];
    series.forEach(function (se) { se.values.forEach(function (v) { all.push(v); }); });
    var max = niceMax(Math.max.apply(null, all.concat([1])));
    var n = labels.length;
    if (!n) { ctx.fillStyle = t.mut; ctx.font = FONT; ctx.textAlign = 'center'; ctx.fillText('لا توجد بيانات', s.w / 2, h / 2); return h; }

    // شبكة + محور القيم (على اليسار)
    ctx.strokeStyle = t.grid; ctx.lineWidth = 1;
    for (var g = 0; g <= 4; g++) {
      var yy = padT + (plotH * g) / 4;
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + plotW, yy); ctx.stroke();
      ctx.fillStyle = t.mut; ctx.font = FONT_S; ctx.textAlign = 'right';
      ctx.fillText(String(Math.round(max - (max * g) / 4)), padL - 5, yy);
    }

    function xAt(i) { return n === 1 ? padL + plotW / 2 : padL + plotW - (plotW * i) / (n - 1); }
    function yAt(v) { return padT + plotH - (v / max) * plotH; }

    labels.forEach(function (lb, i) {
      if (n > 8 && i % Math.ceil(n / 7) !== 0 && i !== n - 1) return;
      ctx.fillStyle = t.mut; ctx.font = FONT_S; ctx.textAlign = 'center';
      ctx.fillText(String(lb).slice(5), xAt(i), padT + plotH + 12);
    });

    series.forEach(function (se) {
      ctx.strokeStyle = se.color; ctx.lineWidth = 2.4; ctx.beginPath();
      se.values.forEach(function (v, i) {
        var x = xAt(i), y = yAt(v);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      se.values.forEach(function (v, i) {
        var x = xAt(i), y = yAt(v);
        ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2);
        ctx.fillStyle = t.bg; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = se.color; ctx.stroke();
        if (n <= 14) {
          ctx.fillStyle = se.color; ctx.font = FONT_B; ctx.textAlign = 'center';
          ctx.fillText(String(v), x, y - 11);
        }
      });
    });

    // مفتاح
    var lx = padL + 4, ly = 6;
    ctx.textAlign = 'left';
    series.forEach(function (se) {
      ctx.fillStyle = se.color; roundRect(ctx, lx, ly - 4, 9, 9, 2); ctx.fill();
      ctx.fillStyle = t.ink; ctx.font = FONT_S;
      ctx.fillText(se.name, lx + 13, ly + 1);
      lx += 13 + ctx.measureText(se.name).width + 14;
    });
    return h;
  }

  /* بار رأسي للمحافظات */
  function barV(cv, items, opts) {
    opts = opts || {};
    var h = opts.h || 240;
    var s = setup(cv, h), ctx = s.ctx, t = s.t;
    var padT = 16, padB = 46, padL = 30, padR = 8;
    var plotW = s.w - padL - padR, plotH = h - padT - padB;
    var n = items.length;
    if (!n) { ctx.fillStyle = t.mut; ctx.font = FONT; ctx.textAlign = 'center'; ctx.fillText('لا توجد بيانات', s.w / 2, h / 2); return h; }
    var max = niceMax(Math.max.apply(null, items.map(function (i) { return i.value; })));
    ctx.strokeStyle = t.grid;
    for (var g = 0; g <= 3; g++) {
      var yy = padT + (plotH * g) / 3;
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + plotW, yy); ctx.stroke();
      ctx.fillStyle = t.mut; ctx.font = FONT_S; ctx.textAlign = 'right';
      ctx.fillText(String(Math.round(max - (max * g) / 3)), padL - 5, yy);
    }
    var slot = plotW / n, bw = Math.min(26, slot * 0.62);
    items.forEach(function (it, i) {
      var x = padL + plotW - slot * (i + 0.5); // من اليمين
      var bh = max ? (it.value / max) * plotH : 0;
      ctx.fillStyle = it.color || '#0e6b7a';
      roundRect(ctx, x - bw / 2, padT + plotH - bh, bw, Math.max(2, bh), 4); ctx.fill();
      ctx.fillStyle = t.ink; ctx.font = FONT_B; ctx.textAlign = 'center';
      ctx.fillText(String(it.value), x, padT + plotH - bh - 9);
      ctx.save();
      ctx.translate(x, padT + plotH + 8);
      ctx.rotate(-Math.PI / 3.2);
      ctx.fillStyle = t.mut; ctx.font = FONT_S; ctx.textAlign = 'left';
      ctx.fillText(ellipsis(ctx, it.label, 62), 0, 0);
      ctx.restore();
    });
    return h;
  }

  root.Charts = { barH: barH, line: line, barV: barV, theme: theme };
})(typeof self !== 'undefined' ? self : this);
