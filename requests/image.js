/* image.js — build a formatted PNG of the dashboard + current table, share to WhatsApp */
(function () {
  'use strict';
  var A = window.APP;
  var W = 1080;

  var C = {
    bg1: '#08222A', bg2: '#061A20', card: 'rgba(255,255,255,.045)', line: 'rgba(255,255,255,.10)',
    text: '#EAF6F6', muted: '#8FB0B6', teal: '#22C1C3', orange: '#F5A03C', sky: '#45B8E0',
    green: '#35C48B', red: '#EF5D5D', navy: '#0E2233', burg: '#7A1F35'
  };

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function card(ctx, x, y, w, h, r) {
    rr(ctx, x, y, w, h, r || 22);
    ctx.fillStyle = C.card; ctx.fill();
    ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; ctx.stroke();
  }
  function txt(ctx, s, x, y, size, weight, color, align) {
    ctx.font = (weight || 700) + ' ' + size + 'px Cairo, system-ui, sans-serif';
    ctx.fillStyle = color || C.text;
    ctx.textAlign = align || 'right';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.fillText(s, x, y);
  }
  function logo(ctx, x, y, s) {
    var g = ctx.createLinearGradient(x, y, x + s, y + s);
    g.addColorStop(0, '#22C1C3'); g.addColorStop(1, '#0E7C86');
    ctx.beginPath();
    ctx.moveTo(x + s / 2, y); ctx.lineTo(x + s, y + s / 2);
    ctx.lineTo(x + s / 2, y + s); ctx.lineTo(x, y + s / 2); ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#06252B'; ctx.lineWidth = s * 0.075; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.33, y + s * 0.68); ctx.lineTo(x + s * 0.33, y + s * 0.36);
    ctx.lineTo(x + s * 0.5, y + s * 0.53); ctx.lineTo(x + s * 0.67, y + s * 0.36);
    ctx.lineTo(x + s * 0.67, y + s * 0.68);
    ctx.stroke();
  }

  function rowsForImage(d) {
    var S = A.S, out = [];
    if (!S.f.area) {
      out = d.areas.map(function (a) { return { name: a.name, n: a.n, delta: a.delta, month: a.month, share: a.share }; });
    } else if (!S.f.tl) {
      out = A.groupBy(d.dRows, function (r) { return r.tl || '—'; }).sort(function (x, y) { return y.n - x.n; }).map(function (t) {
        var prev = A.total(A.dayRows(d.prevDate, { src: S.f.src, area: S.f.area, tl: t.key }));
        var m = A.total(A.monthRows(d.date, { src: S.f.src, area: S.f.area, tl: t.key }));
        return { name: t.key, n: t.n, delta: t.n - prev, month: m, share: A.pct(t.n, d.dTot) };
      });
    } else {
      out = A.groupBy(d.dRows, A.empKey).sort(function (x, y) { return y.n - x.n; }).map(function (e) {
        var prev = 0, m = 0;
        A.dayRows(d.prevDate, { src: S.f.src, area: S.f.area, tl: S.f.tl }).forEach(function (r) { if (A.empKey(r) === e.key) prev += A.num(r.n); });
        A.monthRows(d.date, { src: S.f.src, area: S.f.area, tl: S.f.tl }).forEach(function (r) { if (A.empKey(r) === e.key) m += A.num(r.n); });
        return { name: e.rows[0].emp, n: e.n, delta: e.n - prev, month: m, share: A.pct(e.n, d.dTot), sub: e.rows[0].hrid || '' };
      });
    }
    return out;
  }

  function build() {
    var d = A.build(A.S.date, A.S.f);
    var rows = rowsForImage(d);
    var maxRows = 14;
    var shown = rows.slice(0, maxRows);
    var rowH = 66;
    var headH = 176, kpiH = 132, secH = 62, footH = 96;
    var H = headH + kpiH + secH + 46 + shown.length * rowH + footH + 40;

    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, C.bg1); bg.addColorStop(1, C.bg2);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // glow
    var gl = ctx.createRadialGradient(W * 0.85, -60, 40, W * 0.85, -60, 620);
    gl.addColorStop(0, 'rgba(34,193,195,.22)'); gl.addColorStop(1, 'rgba(34,193,195,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, 620);

    // header
    logo(ctx, W - 96, 44, 52);
    txt(ctx, 'عدد الطلبات', W - 112, 60, 40, '900', C.text, 'right');
    txt(ctx, 'Upper Egypt Outdoor · Area Manager', W - 112, 100, 19, '600', C.muted, 'right');
    var lvl = !A.S.f.area ? 'كل الأريا' : (!A.S.f.tl ? A.S.f.area : A.S.f.area + ' › ' + A.S.f.tl);
    txt(ctx, lvl, W - 112, 134, 20, '700', C.teal, 'right');
    // date pill
    var dp = A.fmtDay(A.S.date);
    ctx.font = '700 20px Cairo, sans-serif';
    var dw = ctx.measureText(dp).width + 44;
    card(ctx, 44, 44, dw, 46, 23);
    txt(ctx, dp, 44 + dw - 22, 68, 20, '700', C.text, 'right');

    // KPI cards
    var y = headH, gap = 18, cw = (W - 88 - gap * 3) / 4;
    var kpis = [
      { l: 'إجمالي اليوم', v: A.fmt(d.dTot), c: C.teal },
      { l: 'من زيارات', v: A.fmt(d.visit), c: C.sky },
      { l: 'من فروع', v: A.fmt(d.branch), c: C.orange },
      { l: 'تراكمي الشهر', v: A.fmt(d.month), c: C.green }
    ];
    kpis.forEach(function (k, i) {
      var x = W - 44 - cw - i * (cw + gap);
      card(ctx, x, y, cw, 104, 20);
      ctx.fillStyle = k.c;
      rr(ctx, x + cw - 8, y + 18, 4, 68, 2); ctx.fill();
      txt(ctx, k.l, x + cw - 24, y + 30, 17, '700', C.muted, 'right');
      txt(ctx, k.v, x + cw - 24, y + 68, 34, '900', C.text, 'right');
    });

    // table
    y = headH + kpiH + secH - 20;
    var titleMap = { areas: 'الأريا', tls: 'التيم ليدرز', emps: 'الموظفين' };
    var tkey = !A.S.f.area ? 'areas' : (!A.S.f.tl ? 'tls' : 'emps');
    txt(ctx, titleMap[tkey], W - 44, y, 24, '900', C.head || C.text, 'right');
    txt(ctx, A.fmt(d.dTot) + ' طلب · ' + d.empCount + ' موظف', 44, y, 18, '600', C.muted, 'left');
    y += 34;

    // header row
    card(ctx, 44, y, W - 88, 42, 12);
    var colN = W - 64, colD = W - 250, colM = W - 410, colS = W - 570, colP = 250;
    txt(ctx, 'الاسم', colN, y + 21, 16, '700', C.muted, 'right');
    txt(ctx, 'اليوم', colD, y + 21, 16, '700', C.muted, 'right');
    txt(ctx, 'الفرق', colM, y + 21, 16, '700', C.muted, 'right');
    txt(ctx, 'الشهر', colS, y + 21, 16, '700', C.muted, 'right');
    txt(ctx, 'من الإجمالي', colP, y + 21, 16, '700', C.muted, 'right');
    y += 50;

    shown.forEach(function (r, i) {
      if (i % 2 === 0) { rr(ctx, 44, y, W - 88, rowH - 8, 12); ctx.fillStyle = 'rgba(255,255,255,.028)'; ctx.fill(); }
      var cy = y + (rowH - 8) / 2;
      txt(ctx, String(r.name || '—'), colN, cy, 22, '800', C.text, 'right');
      if (r.sub) {
        ctx.font = '800 22px Cairo, sans-serif';
        var nw = ctx.measureText(String(r.name || '')).width;
        txt(ctx, r.sub, colN - nw - 14, cy, 14, '600', C.muted, 'right');
      }
      txt(ctx, A.fmt(r.n), colD, cy, 26, '900', C.text, 'right');
      var dtxt = r.delta === 0 ? '0' : (r.delta > 0 ? '+' : '−') + A.fmt(Math.abs(r.delta));
      txt(ctx, dtxt, colM, cy, 19, '800', r.delta > 0 ? C.green : (r.delta < 0 ? C.red : C.muted), 'right');
      txt(ctx, A.fmt(r.month), colS, cy, 20, '700', C.muted, 'right');
      // share bar
      var bw = 140, bx = 44, by = cy - 5;
      rr(ctx, bx, by, bw, 10, 5); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill();
      rr(ctx, bx, by, Math.max(6, bw * Math.min(1, r.share / 100)), 10, 5);
      var g2 = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      g2.addColorStop(0, '#0E7C86'); g2.addColorStop(1, '#22C1C3');
      ctx.fillStyle = g2; ctx.fill();
      txt(ctx, r.share + '%', colP, cy, 16, '700', C.muted, 'right');
      y += rowH;
    });

    if (rows.length > maxRows) {
      txt(ctx, '+ ' + (rows.length - maxRows) + ' صف كمان في الأبليكيشن', W - 44, y + 8, 16, '600', C.muted, 'right');
    }

    // footer
    var fy = H - footH + 22;
    ctx.strokeStyle = C.line; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(44, fy); ctx.lineTo(W - 44, fy); ctx.stroke();
    txt(ctx, 'by Mohamed Abouelyosir · Area Manager', W - 44, fy + 34, 17, '700', C.muted, 'right');
    txt(ctx, new Date().toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }), 44, fy + 34, 15, '600', C.muted, 'left');
    return cv;
  }

  function deliver(cv) {
    var name = 'requests-' + A.S.date + '.png';
    cv.toBlob(function (blob) {
      if (!blob) { A.toast('تعذر إنشاء الصورة', true); return; }
      var file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'عدد الطلبات ' + A.S.date }).catch(function () { download(blob, name); });
      } else {
        download(blob, name);
        A.toast('تم تنزيل الصورة — ابعتها على واتساب من المعرض');
      }
    }, 'image/png');
  }
  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
  }

  window.__imgCanvas = build;
  window.makeImage = function () {
    A.toast(A.T('sharing'));
    var go = function () { deliver(build()); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go).catch(go);
    else go();
  };
})();
