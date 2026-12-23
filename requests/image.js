/* image.js — dashboard PNG in his reference-sheet style */
(function () {
  'use strict';
  var A = window.APP;
  var W = 1080, pad = 28;
  var INNER = W - pad * 2;

  var C = {
    bg: '#FFFFFF', ink: '#16255A', line: '#E3E8EF', soft: '#F2F5F9', muted: '#7A8699',
    green: '#1E9E5A', orange: '#F0932B', navy: '#16255A', blue: '#2F6FED', teal: '#12A5A8',
    purple: '#7B3FA0', red: '#D64545', white: '#FFFFFF'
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
  function font(size, weight) { return (weight || 700) + ' ' + size + 'px Cairo, system-ui, sans-serif'; }
  function txt(ctx, s, x, y, size, weight, color, align, latin) {
    ctx.font = font(size, weight);
    ctx.fillStyle = color || C.ink;
    ctx.textAlign = align || 'right';
    ctx.textBaseline = 'middle';
    ctx.direction = latin ? 'ltr' : 'rtl';
    ctx.fillText(s, x, y);
  }
  function fit(ctx, s, max, size, weight) {
    var str = String(s === null || s === undefined ? '' : s);
    ctx.font = font(size, weight);
    if (ctx.measureText(str).width <= max) return str;
    while (str.length > 3 && ctx.measureText(str + '…').width > max) str = str.slice(0, -1);
    return str + '…';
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
    ctx.strokeStyle = C.white; ctx.lineWidth = 1.9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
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
    } else if (glyph === 'money') {
      ctx.moveTo(cx - k * 0.85, cy - k * 0.6); ctx.lineTo(cx + k * 0.85, cy - k * 0.6);
      ctx.lineTo(cx + k * 0.85, cy + k * 0.6); ctx.lineTo(cx - k * 0.85, cy + k * 0.6); ctx.closePath();
      ctx.moveTo(cx, cy - k * 0.15); ctx.lineTo(cx, cy + k * 0.35);
      ctx.moveTo(cx - k * 0.3, cy + k * 0.1); ctx.lineTo(cx + k * 0.3, cy + k * 0.1);
    } else {
      rr(ctx, cx - k * 0.9, cy - k * 0.7, k * 1.8, k * 1.6, k * 0.3);
      ctx.moveTo(cx - k * 0.9, cy - k * 0.2); ctx.lineTo(cx + k * 0.9, cy - k * 0.2);
      ctx.moveTo(cx - k * 0.4, cy - k * 0.7); ctx.lineTo(cx - k * 0.4, cy - k * 1.05);
      ctx.moveTo(cx + k * 0.4, cy - k * 0.7); ctx.lineTo(cx + k * 0.4, cy - k * 1.05);
    }
    ctx.stroke();
  }
  function money(v) {
    var n = Math.round(parseFloat(v) || 0);
    if (n >= 1000000) return (Math.round(n / 100000) / 10) + 'M';
    return n.toLocaleString('en-US');
  }
  function daysWithData(date) {
    var m = date.slice(0, 7), seen = {};
    A.S.rows.forEach(function (r) { if (r.d.slice(0, 7) === m && r.d <= date) seen[r.d] = 1; });
    return Object.keys(seen).length;
  }

  /* ---------- data ---------- */
  function employees(d) {
    var g = A.groupBy(d.dRows, A.empKey).sort(function (x, y) { return y.n - x.n; });
    var prevMap = {};
    A.dayRows(d.prevDate, A.S.f).forEach(function (r) {
      var k = A.empKey(r); prevMap[k] = (prevMap[k] || 0) + A.num(r.n);
    });
    return g.map(function (e) {
      var x = A.sums(e.rows);
      return {
        name: e.rows[0].emp, team: A.teamOf(e.rows[0]), n: e.n, rev: x.rev,
        share: A.pct(e.n, d.dTot), delta: e.n - (prevMap[e.key] || 0)
      };
    });
  }

  /* ---------- drawing blocks ---------- */
  function header(ctx, d) {
    var g = ctx.createLinearGradient(0, 0, W, 96);
    g.addColorStop(0, '#12204C'); g.addColorStop(1, '#1E3A72');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 96);
    txt(ctx, 'REQUESTS ANALYSIS', W - pad, 40, 27, '900', C.white, 'right', true);
    var ctxTxt = A.fmtDay(A.S.date) + '  ·  ' + (A.S.f.area ? A.S.f.area : 'ALL AREAS') +
      (A.S.f.team ? '  ·  ' + A.S.f.team : '');
    txt(ctx, ctxTxt, W - pad, 70, 14, '700', '#A9BAD9', 'right');
    // small mark
    ctx.beginPath(); ctx.moveTo(pad + 15, 18); ctx.lineTo(pad + 29, 32); ctx.lineTo(pad + 15, 46);
    ctx.lineTo(pad + 1, 32); ctx.closePath();
    ctx.fillStyle = '#22C1C3'; ctx.globalAlpha = .92; ctx.fill(); ctx.globalAlpha = 1;
    txt(ctx, 'UPPER EGYPT OUTDOOR', pad + 40, 40, 13, '900', '#8FA6CC', 'left', true);
    txt(ctx, 'AREA MANAGER · DAILY', pad + 40, 62, 11, '700', '#6E86AE', 'left', true);
  }

  function hero(ctx, y, d, s) {
    var h = 140;
    var g = ctx.createLinearGradient(pad, y, W - pad, y + h);
    g.addColorStop(0, '#16255A'); g.addColorStop(1, '#2A4A8F');
    rr(ctx, pad, y, INNER, h, 18); ctx.fillStyle = g; ctx.fill();
    // right: total
    txt(ctx, 'TOTAL REQUESTS', W - pad - 24, y + 34, 12, '800', '#9FB2D8', 'right', true);
    txt(ctx, A.fmt(d.dTot), W - pad - 24, y + 86, 60, '900', C.white, 'right', true);
    var overall = d.prevTot ? Math.round((d.dTot / d.prevTot) * 100) : (d.dTot ? 100 : 0);
    txt(ctx, 'vs yesterday ' + overall + '%', W - pad - 24, y + 120, 14, '800', overall >= 100 ? '#7FE0A8' : '#FFC98A', 'right', true);
    // arrow
    ctx.font = font(14, '800');
    var vw = ctx.measureText('vs yesterday ' + overall + '%').width;
    var ax = W - pad - 24 - vw - 12, ay = y + 120;
    ctx.beginPath();
    if (overall >= 100) { ctx.moveTo(ax - 4, ay + 4); ctx.lineTo(ax + 5, ay + 4); ctx.lineTo(ax + 0.5, ay - 5); }
    else { ctx.moveTo(ax - 4, ay - 4); ctx.lineTo(ax + 5, ay - 4); ctx.lineTo(ax + 0.5, ay + 5); }
    ctx.closePath(); ctx.fillStyle = overall >= 100 ? '#7FE0A8' : '#FFC98A'; ctx.fill();

    // left: 4 mini stats
    var items = [
      ['VISITS', A.fmt(d.visit)], ['BRANCHES', A.fmt(d.branch)],
      ['EMPLOYEES', A.fmt(d.empCount)], ['DAYS', A.fmt(daysWithData(A.S.date))]
    ];
    var bx = pad + 24, step = 118;
    items.forEach(function (it, i) {
      var x = bx + i * step;
      txt(ctx, it[1], x, y + 62, 24, '900', C.white, 'left', true);
      txt(ctx, it[0], x, y + 88, 9.5, '800', '#8FA6CC', 'left', true);
    });
    return y + h;
  }

  function cardsRow(ctx, y, d, s) {
    var h = 98;
    var overall = d.prevTot ? Math.round((d.dTot / d.prevTot) * 100) : (d.dTot ? 100 : 0);
    var items = [
      ['REQUESTS', A.fmt(d.dTot), C.navy, 'req'],
      ['REVENUE', money(s.rev), C.green, 'money'],
      ['NEW SUBMISSION', A.fmt(d.dTot), C.teal, 'req'],
      ['POS', A.fmt(s.pos), C.orange, 'brn'],
      ['LEADS', A.fmt(s.leads), C.purple, 'emp'],
      ['VS YESTERDAY', overall + '%', C.blue, 'pct']
    ];
    var gap = 12, cw = (INNER - gap * 5) / 6;
    items.forEach(function (c, i) {
      var x = W - pad - cw - i * (cw + gap);
      rr(ctx, x, y, cw, h, 13);
      ctx.fillStyle = C.white; ctx.fill();
      ctx.strokeStyle = C.line; ctx.lineWidth = 1.4; ctx.stroke();
      iconBox(ctx, x + cw - 42, y + 10, 30, c[2], c[3]);
      txt(ctx, c[0], x + cw - 12, y + 56, 9, '800', C.muted, 'right', true);
      txt(ctx, c[1], x + cw - 12, y + 76, 24, '900', C.ink, 'right', true);
      if (c[3] === 'pct') {
        ctx.font = font(24, '900');
        var vw = ctx.measureText(c[1]).width;
        var ax = x + cw - 12 - vw - 15, ay = y + 76;
        ctx.beginPath();
        if (overall >= 100) { ctx.moveTo(ax, ay + 4); ctx.lineTo(ax + 9, ay + 4); ctx.lineTo(ax + 4.5, ay - 5); }
        else { ctx.moveTo(ax, ay - 4); ctx.lineTo(ax + 9, ay - 4); ctx.lineTo(ax + 4.5, ay + 5); }
        ctx.closePath(); ctx.fillStyle = overall >= 100 ? C.green : C.orange; ctx.fill();
      }
    });
    return y + h;
  }

  function headRow(ctx, y, cols) {
    var xs = [], cx = W - pad;
    cols.forEach(function (c) { xs.push(cx - c.w); cx -= c.w; });
    rr(ctx, pad, y, INNER, 34, 8);
    ctx.fillStyle = C.navy; ctx.fill();
    cols.forEach(function (c, i) {
      txt(ctx, c.label, xs[i] + c.w - 12, y + 17, 10, '800', C.white, 'right', true);
    });
    return xs;
  }

  function sectionTitle(ctx, y, title, right) {
    txt(ctx, title, W - pad, y + 12, 14, '900', C.ink, 'right', true);
    if (right) txt(ctx, right, pad, y + 12, 11, '700', C.muted, 'left', true);
    ctx.strokeStyle = C.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, y + 26); ctx.lineTo(W - pad, y + 26); ctx.stroke();
    return y + 36;
  }

  function teamsTable(ctx, y, teams, dTot) {
    var cols = [
      { w: 320, label: 'TEAM' }, { w: 150, label: 'REQUESTS' }, { w: 140, label: 'SHARE' },
      { w: 130, label: 'MONTH' }, { w: 160, label: 'REVENUE' }, { w: 124, label: 'DELTA' }
    ];
    y = sectionTitle(ctx, y, 'TEAMS', teams.length + ' TEAMS');
    var xs = headRow(ctx, y, cols);
    y += 40;
    var rowH = 46, max = Math.max.apply(null, teams.map(function (t) { return t.n; })) || 1;
    var even = 100 / (teams.length || 1);
    var T = { n: 0, m: 0, rev: 0, d: 0 };
    teams.forEach(function (t, i) {
      var cy = y + i * rowH, mid = cy + rowH / 2;
      ctx.strokeStyle = C.line; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad, cy + rowH - 1); ctx.lineTo(W - pad, cy + rowH - 1); ctx.stroke();
      // icon
      var icx = xs[0] + cols[0].w - 20;
      ctx.beginPath(); ctx.arc(icx, mid, 14, 0, Math.PI * 2);
      ctx.fillStyle = C.soft; ctx.fill();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(icx - 7, mid + 7); ctx.lineTo(icx - 7, mid - 2); ctx.lineTo(icx, mid - 7);
      ctx.lineTo(icx + 7, mid - 2); ctx.lineTo(icx + 7, mid + 7);
      ctx.moveTo(icx - 3, mid + 7); ctx.lineTo(icx - 3, mid + 2); ctx.lineTo(icx + 3, mid + 2); ctx.lineTo(icx + 3, mid + 7);
      ctx.stroke();
      txt(ctx, fit(ctx, t.name, cols[0].w - 66, 16, '800'), xs[0] + cols[0].w - 44, mid, 16, '800', C.ink, 'right');
      // requests + bar
      txt(ctx, A.fmt(t.n), xs[1] + cols[1].w - 12, mid - 8, 17, '900', C.green, 'right', true);
      var bw = cols[1].w - 30, bx = xs[1] + 18;
      rr(ctx, bx, mid + 7, bw, 6, 3); ctx.fillStyle = C.soft; ctx.fill();
      rr(ctx, bx, mid + 7, Math.max(5, bw * (t.n / max)), 6, 3); ctx.fillStyle = C.green; ctx.fill();
      // share donut
      var sc = t.share >= even ? C.green : C.orange;
      donut(ctx, xs[2] + 22, mid, 11, t.share, sc);
      txt(ctx, t.share + '%', xs[2] + cols[2].w - 12, mid, 13, '800', sc, 'right', true);
      // month
      txt(ctx, A.fmt(t.month), xs[3] + cols[3].w - 12, mid, 16, '700', C.ink, 'right', true);
      // revenue
      txt(ctx, money(t.rev || 0), xs[4] + cols[4].w - 12, mid, 15, '800', C.ink, 'right', true);
      // delta
      var dl = t.delta || 0;
      txt(ctx, dl === 0 ? '0' : (dl > 0 ? '+' : '−') + A.fmt(Math.abs(dl)), xs[5] + cols[5].w - 12, mid, 14, '800',
        dl > 0 ? C.green : dl < 0 ? C.red : C.muted, 'right', true);
      T.n += t.n; T.m += t.month; T.rev += (t.rev || 0); T.d += dl;
    });
    // total
    var ty = y + teams.length * rowH + 6;
    rr(ctx, pad, ty, INNER, 42, 9); ctx.fillStyle = C.soft; ctx.fill();
    ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.stroke();
    txt(ctx, 'TOTAL', xs[0] + cols[0].w - 12, ty + 21, 15, '900', C.ink, 'right', true);
    txt(ctx, A.fmt(T.n), xs[1] + cols[1].w - 12, ty + 21, 17, '900', C.ink, 'right', true);
    txt(ctx, '100%', xs[2] + cols[2].w - 12, ty + 21, 13, '800', C.ink, 'right', true);
    txt(ctx, A.fmt(T.m), xs[3] + cols[3].w - 12, ty + 21, 16, '900', C.ink, 'right', true);
    txt(ctx, money(T.rev), xs[4] + cols[4].w - 12, ty + 21, 15, '900', C.ink, 'right', true);
    txt(ctx, (T.d > 0 ? '+' : T.d < 0 ? '−' : '') + A.fmt(Math.abs(T.d)), xs[5] + cols[5].w - 12, ty + 21, 14, '900',
      T.d > 0 ? C.green : T.d < 0 ? C.red : C.muted, 'right', true);
    return ty + 42;
  }

  function empsTable(ctx, y, emps, dTot, total) {
    var cols = [
      { w: 290, label: 'EMPLOYEE' }, { w: 230, label: 'TEAM' }, { w: 150, label: 'REQUESTS' },
      { w: 140, label: 'SHARE' }, { w: 150, label: 'REVENUE' }, { w: 64, label: 'Δ' }
    ];
    y = sectionTitle(ctx, y, 'EMPLOYEES', emps.length + ' OF ' + total);
    var xs = headRow(ctx, y, cols);
    y += 40;
    var rowH = 44, max = Math.max.apply(null, emps.map(function (e) { return e.n; })) || 1;
    var even = 100 / (emps.length || 1);
    emps.forEach(function (e, i) {
      var cy = y + i * rowH, mid = cy + rowH / 2;
      ctx.strokeStyle = C.line; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad, cy + rowH - 1); ctx.lineTo(W - pad, cy + rowH - 1); ctx.stroke();
      ctx.beginPath(); ctx.arc(xs[0] + cols[0].w - 16, mid, 13, 0, Math.PI * 2);
      ctx.fillStyle = C.soft; ctx.fill();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(xs[0] + cols[0].w - 16, mid - 3, 3.6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(xs[0] + cols[0].w - 16, mid + 8, 6.4, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      txt(ctx, fit(ctx, e.name, cols[0].w - 56, 15, '800'), xs[0] + cols[0].w - 36, mid, 15, '800', C.ink, 'right');
      txt(ctx, fit(ctx, e.team, cols[1].w - 24, 12, '700'), xs[1] + cols[1].w - 12, mid, 12, '700', C.muted, 'right');
      txt(ctx, A.fmt(e.n), xs[2] + cols[2].w - 12, mid - 7, 16, '900', C.green, 'right', true);
      var bw = cols[2].w - 30, bx = xs[2] + 18;
      rr(ctx, bx, mid + 6, bw, 5, 3); ctx.fillStyle = C.soft; ctx.fill();
      rr(ctx, bx, mid + 6, Math.max(4, bw * (e.n / max)), 5, 3); ctx.fillStyle = C.green; ctx.fill();
      var sc = e.share >= even ? C.green : C.orange;
      donut(ctx, xs[3] + 22, mid, 10, e.share, sc);
      txt(ctx, e.share + '%', xs[3] + cols[3].w - 12, mid, 12.5, '800', sc, 'right', true);
      txt(ctx, money(e.rev), xs[4] + cols[4].w - 12, mid, 14, '700', C.ink, 'right', true);
      txt(ctx, e.delta === 0 ? '0' : (e.delta > 0 ? '+' : '−') + A.fmt(Math.abs(e.delta)), xs[5] + cols[5].w - 10, mid, 13, '800',
        e.delta > 0 ? C.green : e.delta < 0 ? C.red : C.muted, 'right', true);
    });
    return y + emps.length * rowH;
  }

  function build() {
    var d = A.build(A.S.date, A.S.f);
    var teams = (d.teams || []).slice(0, 8);
    var allEmps = employees(d);
    var emps = allEmps.slice(0, 9);
    var s = A.sums(d.dRows);

    var H = 96 + 16 + 140 + 18 + 98 + 30 +
      (36 + 34 + teams.length * 46 + 48) + 24 +
      (36 + 34 + emps.length * 44) + 78;

    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);

    header(ctx, d);
    var y = hero(ctx, 112, d, s);
    y = cardsRow(ctx, y + 18, d, s);
    y = teamsTable(ctx, y + 30, teams, d.dTot);
    y = empsTable(ctx, y + 24, emps, d.dTot, allEmps.length);

    // footer
    txt(ctx, 'UPPER EGYPT OUTDOOR · AREA MANAGER', W - pad, H - 34, 12, '800', C.muted, 'right', true);
    txt(ctx, 'Updated ' + new Date().toLocaleString('en-GB', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
    }), pad, H - 34, 12, '700', C.muted, 'left', true);
    ctx.strokeStyle = C.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, H - 56); ctx.lineTo(W - pad, H - 56); ctx.stroke();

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
