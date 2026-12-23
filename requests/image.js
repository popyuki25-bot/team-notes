/* image.js — dashboard image in his reference-sheet style */
(function () {
  'use strict';
  var A = window.APP;
  var W = 1080;

  var C = {
    bg: '#FFFFFF', ink: '#16255A', line: '#E3E8EF', soft: '#F2F5F9', muted: '#7A8699',
    green: '#1E9E5A', orange: '#F0932B', navy: '#16255A', blue: '#2F6FED', teal: '#12A5A8', purple: '#7B3FA0'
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
  function txt(ctx, s, x, y, size, weight, color, align, latin) {
    ctx.font = (weight || 700) + ' ' + size + 'px Cairo, system-ui, sans-serif';
    ctx.fillStyle = color || C.ink;
    ctx.textAlign = align || 'right';
    ctx.textBaseline = 'middle';
    ctx.direction = latin ? 'ltr' : 'rtl';
    ctx.fillText(s, x, y);
  }
  function donut(ctx, cx, cy, r, pct, color) {
    var p = Math.max(0, Math.min(100, pct || 0));
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = C.soft; ctx.lineWidth = 4.4; ctx.stroke();
    if (p > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * p) / 100);
      ctx.strokeStyle = color; ctx.lineWidth = 4.4; ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  function iconBox(ctx, x, y, s, color, glyph) {
    rr(ctx, x, y, s, s, s * 0.28);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var cx = x + s / 2, cy = y + s / 2, k = s * 0.22;
    ctx.beginPath();
    if (glyph === 'req') {
      ctx.moveTo(cx - k * 0.7, cy - k); ctx.lineTo(cx + k * 0.4, cy - k);
      ctx.lineTo(cx + k * 0.8, cy - k * 0.6); ctx.lineTo(cx + k * 0.8, cy + k);
      ctx.lineTo(cx - k * 0.7, cy + k); ctx.closePath();
      ctx.moveTo(cx - k * 0.3, cy); ctx.lineTo(cx + k * 0.4, cy);
      ctx.moveTo(cx - k * 0.3, cy + k * 0.5); ctx.lineTo(cx + k * 0.4, cy + k * 0.5);
    } else if (glyph === 'vis') {
      ctx.moveTo(cx - k, cy + k * 0.2); ctx.lineTo(cx - k * 0.3, cy - k * 0.7);
      ctx.lineTo(cx + k * 0.3, cy + k * 0.1); ctx.lineTo(cx + k * 0.9, cy - k * 0.6);
      ctx.moveTo(cx - k, cy + k); ctx.lineTo(cx + k, cy + k);
    } else if (glyph === 'brn') {
      ctx.moveTo(cx - k, cy - k * 0.3); ctx.lineTo(cx + k, cy - k * 0.3);
      ctx.lineTo(cx + k * 0.75, cy + k); ctx.lineTo(cx - k * 0.75, cy + k); ctx.closePath();
      ctx.moveTo(cx - k * 0.35, cy - k * 0.3); ctx.lineTo(cx - k * 0.35, cy - k * 0.75);
      ctx.lineTo(cx + k * 0.35, cy - k * 0.75); ctx.lineTo(cx + k * 0.35, cy - k * 0.3);
    } else if (glyph === 'pct') {
      ctx.moveTo(cx + k * 0.7, cy - k * 0.8); ctx.lineTo(cx - k * 0.7, cy + k * 0.8);
      ctx.moveTo(cx + k * 0.7, cy - k * 0.8); ctx.arc(cx + k * 0.35, cy - k * 0.45, k * 0.34, 0, Math.PI * 2);
      ctx.moveTo(cx - k * 0.7, cy + k * 0.8); ctx.arc(cx - k * 0.35, cy + k * 0.45, k * 0.34, 0, Math.PI * 2);
    } else if (glyph === 'emp') {
      ctx.arc(cx, cy - k * 0.35, k * 0.45, 0, Math.PI * 2);
      ctx.moveTo(cx - k * 0.85, cy + k); ctx.quadraticCurveTo(cx, cy - k * 0.2, cx + k * 0.85, cy + k);
    } else {
      rr(ctx, cx - k * 0.9, cy - k * 0.7, k * 1.8, k * 1.6, k * 0.3);
      ctx.moveTo(cx - k * 0.9, cy - k * 0.2); ctx.lineTo(cx + k * 0.9, cy - k * 0.2);
      ctx.moveTo(cx - k * 0.4, cy - k * 0.7); ctx.lineTo(cx - k * 0.4, cy - k * 1.05);
      ctx.moveTo(cx + k * 0.4, cy - k * 0.7); ctx.lineTo(cx + k * 0.4, cy - k * 1.05);
    }
    ctx.stroke();
  }

  function levelData(d) {
    var S = A.S;
    if (!S.f.area) return { tag: 'Area', rows: d.areas.map(function (a) { return { name: a.name, n: a.n, month: a.month, share: a.share, delta: a.delta }; }) };
    if (!S.f.tl) {
      var g = A.groupBy(d.dRows, function (r) { return r.tl || '—'; }).sort(function (x, y) { return y.n - x.n; });
      return { tag: 'Team Leader', rows: g.map(function (t) {
        var prev = A.total(A.dayRows(d.prevDate, { src: S.f.src, area: S.f.area, tl: t.key }));
        var m = A.total(A.monthRows(d.date, { src: S.f.src, area: S.f.area, tl: t.key }));
        return { name: t.key, n: t.n, month: m, share: A.pct(t.n, d.dTot), delta: t.n - prev };
      }) };
    }
    var emps = A.groupBy(d.dRows, A.empKey).sort(function (x, y) { return y.n - x.n; });
    return { tag: 'Employee', rows: emps.map(function (e) {
      var prev = 0, m = 0;
      A.dayRows(d.prevDate, { src: S.f.src, area: S.f.area, tl: S.f.tl }).forEach(function (r) { if (A.empKey(r) === e.key) prev += A.num(r.n); });
      A.monthRows(d.date, { src: S.f.src, area: S.f.area, tl: S.f.tl }).forEach(function (r) { if (A.empKey(r) === e.key) m += A.num(r.n); });
      return { name: e.rows[0].emp, sub: e.rows[0].hrid || '', n: e.n, month: m, share: A.pct(e.n, d.dTot), delta: e.n - prev };
    }) };
  }

  function build() {
    var d = A.build(A.S.date, A.S.f);
    var lv = levelData(d);
    var rows = lv.rows.slice(0, 12);
    var rowH = 58, headH = 132, cardH = 104, gap = 12;
    var H = headH + cardH + 46 + 44 + rows.length * rowH + 56 + 70;

    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);

    /* title */
    var lvl = !A.S.f.area ? 'AREAS' : (!A.S.f.tl ? 'TEAM LEADERS' : 'EMPLOYEES');
    var title = 'REQUESTS ANALYSIS — ' + lvl;
    ctx.font = '900 30px Cairo, sans-serif';
    var tw = ctx.measureText(title).width;
    txt(ctx, title, W / 2, 56, 30, '900', C.ink, 'center', true);
    // decorative lines
    [[W / 2 - tw / 2 - 30, -1], [W / 2 + tw / 2 + 30, 1]].forEach(function (p) {
      var x0 = p[0];
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, 56); ctx.lineTo(x0 + p[1] * 70, 56); ctx.stroke();
      ctx.beginPath(); ctx.arc(x0 + p[1] * 74, 56, 4.5, 0, Math.PI * 2); ctx.fillStyle = C.ink; ctx.fill();
    });
    txt(ctx, A.fmtDay(A.S.date), W / 2, 92, 16, '700', C.muted, 'center');

    /* cards */
    var overall = d.prevTot ? Math.round((d.dTot / d.prevTot) * 100) : (d.dTot ? 100 : 0);
    var days = (function () {
      var m = A.S.date.slice(0, 7), seen = {};
      A.S.rows.forEach(function (r) { if (r.d.slice(0, 7) === m && r.d <= A.S.date) seen[r.d] = 1; });
      return Object.keys(seen).length;
    })();
    var cards = [
      ['TOTAL REQUESTS', A.fmt(d.dTot), C.navy, 'req'],
      ['TOTAL VISITS', A.fmt(d.visit), C.green, 'vis'],
      ['TOTAL BRANCHES', A.fmt(d.branch), C.orange, 'brn'],
      ['VS YESTERDAY', overall + '%', C.blue, 'pct'],
      ['EMPLOYEES', A.fmt(d.empCount), C.teal, 'emp'],
      ['DAYS', A.fmt(days), C.purple, 'day']
    ];
    var pad = 24, cw = (W - pad * 2 - gap * 5) / 6;
    cards.forEach(function (c, i) {
      var x = W - pad - cw - i * (cw + gap), y = 112;
      rr(ctx, x, y, cw, cardH - 2, 12);
      ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.strokeStyle = C.line; ctx.lineWidth = 1.4; ctx.stroke();
      iconBox(ctx, x + cw - 46, y + 11, 32, c[2], c[3]);
      txt(ctx, c[0], x + cw - 14, y + 56, 9.5, '800', c[2], 'right', true);
      txt(ctx, c[1], x + cw - 14, y + 78, 25, '900', C.ink, 'right', true);
      if (c[3] === 'pct') {
        ctx.font = '900 25px Cairo, sans-serif';
        var vw = ctx.measureText(c[1]).width;
        var ax0 = x + cw - 22 - vw, ay0 = y + 78;
        ctx.beginPath();
        if (overall >= 100) { ctx.moveTo(ax0, ay0 + 4); ctx.lineTo(ax0 + 9, ay0 + 4); ctx.lineTo(ax0 + 4.5, ay0 - 5); }
        else { ctx.moveTo(ax0, ay0 - 4); ctx.lineTo(ax0 + 9, ay0 - 4); ctx.lineTo(ax0 + 4.5, ay0 + 5); }
        ctx.closePath(); ctx.fillStyle = overall >= 100 ? C.green : C.orange; ctx.fill();
      }
    });

    /* table head */
    var y = headH + cardH - 4;
    var colW = [330, 170, 120, 150, 120, 100];
    var xs = [];
    var cx = W - pad;
    colW.forEach(function (w, i) { xs.push(cx - w); cx -= w; });
    rr(ctx, pad, y, W - pad * 2, 38, 9);
    ctx.fillStyle = C.navy; ctx.fill();
    var heads = [lv.tag.toUpperCase(), 'TODAY', '%', 'MONTH', '%', 'Δ'];
    heads.forEach(function (h, i) {
      txt(ctx, h, xs[i] + (i === 0 ? colW[0] - 12 : colW[i] / 2 + 18), y + 19, 11.5, '800', '#FFFFFF', i === 0 ? 'right' : 'center', true);
    });
    y += 46;

    var max = Math.max.apply(null, rows.map(function (r) { return r.n; })) || 1;
    var even = 100 / (rows.length || 1);
    rows.forEach(function (r, i) {
      var cy = y + i * rowH;
      // row separators
      ctx.strokeStyle = C.line; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad, cy + rowH - 1); ctx.lineTo(W - pad, cy + rowH - 1); ctx.stroke();
      // icon circle
      ctx.beginPath(); ctx.arc(xs[0] + colW[0] - 20, cy + rowH / 2, 15, 0, Math.PI * 2);
      ctx.fillStyle = C.soft; ctx.fill();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      var ix = xs[0] + colW[0] - 20, iy = cy + rowH / 2;
      ctx.beginPath();
      if (lv.tag === 'Area') {
        ctx.moveTo(ix - 7, iy + 7); ctx.lineTo(ix - 7, iy - 2); ctx.lineTo(ix, iy - 7);
        ctx.lineTo(ix + 7, iy - 2); ctx.lineTo(ix + 7, iy + 7);
      } else if (lv.tag === 'Team Leader') {
        ctx.arc(ix - 2, iy - 3, 4, 0, Math.PI * 2);
        ctx.moveTo(ix - 8, iy + 7); ctx.quadraticCurveTo(ix - 2, iy - 2, ix + 4, iy + 7);
      } else {
        ctx.arc(ix, iy - 2, 4.4, 0, Math.PI * 2);
        ctx.moveTo(ix - 7, iy + 7); ctx.quadraticCurveTo(ix, iy - 1, ix + 7, iy + 7);
      }
      ctx.stroke();
      // name
      txt(ctx, r.name, xs[0] + colW[0] - 44, cy + rowH / 2, 18, '800', C.ink, 'right');
      // today + bar
      txt(ctx, A.fmt(r.n), xs[1] + colW[1] - 16, cy + rowH / 2 - 8, 19, '900', C.green, 'right', true);
      var bw = colW[1] - 34, bx = xs[1] + 16;
      rr(ctx, bx, cy + rowH / 2 + 8, bw, 6, 3); ctx.fillStyle = C.soft; ctx.fill();
      rr(ctx, bx, cy + rowH / 2 + 8, Math.max(5, bw * (r.n / max)), 6, 3); ctx.fillStyle = C.green; ctx.fill();
      // share donut
      var sc = r.share >= even ? C.green : C.orange;
      donut(ctx, xs[2] + colW[2] / 2 - 12, cy + rowH / 2, 11, r.share, sc);
      txt(ctx, r.share + '%', xs[2] + colW[2] - 14, cy + rowH / 2, 14, '800', sc, 'right', true);
      // month + donut
      txt(ctx, A.fmt(r.month), xs[3] + colW[3] - 16, cy + rowH / 2, 17, '700', C.ink, 'right', true);
      var mshare = A.pct(r.month, Math.max(1, d.month));
      var mc = mshare >= even ? C.green : C.orange;
      donut(ctx, xs[4] + colW[4] / 2 - 10, cy + rowH / 2, 11, mshare, mc);
      txt(ctx, mshare + '%', xs[4] + colW[4] - 12, cy + rowH / 2, 14, '800', mc, 'right', true);
      // delta
      var dt = r.delta === 0 ? '0' : (r.delta > 0 ? '+' : '−') + A.fmt(Math.abs(r.delta));
      txt(ctx, dt, xs[5] + colW[5] - 10, cy + rowH / 2, 15, '800', r.delta > 0 ? C.green : r.delta < 0 ? '#D64545' : C.muted, 'right', true);
    });

    /* total row */
    var ty = y + rows.length * rowH + 8;
    rr(ctx, pad, ty, W - pad * 2, 44, 9);
    ctx.fillStyle = C.soft; ctx.fill();
    ctx.strokeStyle = C.line; ctx.stroke();
    var totN = lv.rows.reduce(function (a, r) { return a + r.n; }, 0);
    var totM = lv.rows.reduce(function (a, r) { return a + r.month; }, 0);
    txt(ctx, 'Total', xs[0] + colW[0] - 16, ty + 22, 19, '900', C.ink, 'right', true);
    txt(ctx, A.fmt(totN), xs[1] + colW[1] - 16, ty + 22, 19, '900', C.ink, 'right', true);
    txt(ctx, '100%', xs[2] + colW[2] - 14, ty + 22, 14, '800', C.ink, 'right', true);
    txt(ctx, A.fmt(totM), xs[3] + colW[3] - 16, ty + 22, 19, '900', C.ink, 'right', true);
    txt(ctx, '100%', xs[4] + colW[4] - 12, ty + 22, 14, '800', C.ink, 'right', true);

    /* footer */
    txt(ctx, 'Upper Egypt Outdoor · Area Manager', W - pad, H - 34, 13, '700', C.muted, 'right');
    txt(ctx, new Date().toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }), pad, H - 34, 13, '600', C.muted, 'left', true);
    return cv;
  }

  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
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

  window.__imgCanvas = build;
  window.makeImage = function () {
    A.toast(A.T('sharing'));
    var go = function () { deliver(build()); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go).catch(go);
    else go();
  };
})();
