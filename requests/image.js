/* image.js — dashboard PNGs: area mode (no names) and employees mode */
(function () {
  'use strict';
  var A = window.APP;
  var W = 1080, pad = 28;
  var INNER = W - pad * 2;
  var SCALE = 1;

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
    } else if (glyph === 'visit') {
      ctx.moveTo(cx - k, cy + k * 0.2); ctx.lineTo(cx - k * 0.3, cy - k * 0.7);
      ctx.lineTo(cx + k * 0.3, cy + k * 0.1); ctx.lineTo(cx + k * 0.9, cy - k * 0.6);
      ctx.moveTo(cx - k, cy + k); ctx.lineTo(cx + k, cy + k);
    } else if (glyph === 'store') {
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
  function daysWithData(date) {
    var m = date.slice(0, 7), seen = {};
    A.S.rows.forEach(function (r) { if (r.d.slice(0, 7) === m && r.d <= date) seen[r.d] = 1; });
    return Object.keys(seen).length;
  }
  function storeShare(r) { return r.n ? Math.round((r.store / r.n) * 100) : 0; }
  function shareColor(p) { return p < 45 ? C.green : p <= 70 ? C.orange : C.red; }
  function legend(ctx, y, right) {
    if (right) txt(ctx, right, W - pad, y, 11, '700', C.muted, 'left', true);
    var items = [['STORE < 45%', C.green], ['45-70%', C.orange], ['STORE > 70%', C.red]];
    var x = pad;
    items.forEach(function (it) {
      ctx.beginPath(); ctx.arc(x + 5, y, 4.5, 0, Math.PI * 2); ctx.fillStyle = it[1]; ctx.fill();
      txt(ctx, it[0], x + 14, y, 10, '800', C.muted, 'left', true);
      ctx.font = font(10, '800');
      x += ctx.measureText(it[0]).width + 34;
    });
  }
  function govRowH(n) { return n > 24 ? 34 : n > 16 ? 38 : 44; }
  function empRowH(n) { return n > 40 ? 32 : n > 24 ? 36 : 42; }
  function signed(v) { return v === 0 ? '0' : (v > 0 ? '+' : '−') + A.fmt(Math.abs(v)); }

  function header(ctx, d, title, sub) {
    var g = ctx.createLinearGradient(0, 0, W, 96);
    g.addColorStop(0, '#12204C'); g.addColorStop(1, '#1E3A72');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 96);
    txt(ctx, title, W - pad, 40, 27, '900', C.white, 'right', true);
    txt(ctx, sub, W - pad, 70, 14, '700', '#A9BAD9', 'right');
    ctx.beginPath(); ctx.moveTo(pad + 15, 18); ctx.lineTo(pad + 29, 32); ctx.lineTo(pad + 15, 46);
    ctx.lineTo(pad + 1, 32); ctx.closePath();
    ctx.fillStyle = '#22C1C3'; ctx.globalAlpha = .92; ctx.fill(); ctx.globalAlpha = 1;
    txt(ctx, 'UPPER EGYPT OUTDOOR', pad + 40, 40, 13, '900', '#8FA6CC', 'left', true);
    txt(ctx, 'AREA MANAGER · DAILY', pad + 40, 62, 11, '700', '#6E86AE', 'left', true);
  }

  function hero(ctx, y, d) {
    var h = 176;
    var g = ctx.createLinearGradient(pad, y, W - pad, y + h);
    g.addColorStop(0, '#16255A'); g.addColorStop(1, '#2A4A8F');
    rr(ctx, pad, y, INNER, h, 18); ctx.fillStyle = g; ctx.fill();
    txt(ctx, 'TOTAL REQUESTS', W - pad - 26, y + 40, 20, '900', '#DCE6F7', 'right', true);
    txt(ctx, A.fmt(d.dTot), W - pad - 26, y + 102, 70, '900', C.white, 'right', true);
    var overall = d.prevTot ? Math.round((d.dTot / d.prevTot) * 100) : 0;
    var vsTxt = d.prevTot ? ('vs yesterday ' + overall + '%') : 'no previous day';
    txt(ctx, vsTxt, W - pad - 26, y + 150, 19, '800', !d.prevTot ? '#A9BAD9' : (overall >= 100 ? '#7FE0A8' : '#FFC98A'), 'right', true);
    ctx.font = font(19, '800');
    var vw = ctx.measureText(vsTxt).width;
    var ax = W - pad - 26 - vw - 18, ay = y + 150;
    if (d.prevTot) {
      ctx.beginPath();
      if (overall >= 100) { ctx.moveTo(ax - 4, ay + 4); ctx.lineTo(ax + 5, ay + 4); ctx.lineTo(ax + 0.5, ay - 5); }
      else { ctx.moveTo(ax - 4, ay - 4); ctx.lineTo(ax + 5, ay - 4); ctx.lineTo(ax + 0.5, ay + 5); }
      ctx.closePath(); ctx.fillStyle = overall >= 100 ? '#7FE0A8' : '#FFC98A'; ctx.fill();
    }

    var bx = pad + 26, step = 178;
    [['STORE', A.fmt(d.store)], ['OUTDOOR', A.fmt(d.visit)], ['SIS', A.fmt(d.sis || 0)],
      ['AREAS', A.fmt((d.areas || []).length)]].forEach(function (it, i) {
      var x = bx + i * step;
      txt(ctx, it[0], x, y + 46, 20, '900', '#DCE6F7', 'left', true);
      txt(ctx, it[1], x, y + 100, 44, '900', C.white, 'left', true);
    });
    return y + h;
  }

  function cardRow(ctx, y, items) {
    var h = 84, gap = 12;
    var cw = (INNER - gap * (items.length - 1)) / items.length;
    items.forEach(function (c, i) {
      var x = W - pad - cw - i * (cw + gap);
      rr(ctx, x, y, cw, h, 13);
      ctx.fillStyle = C.white; ctx.fill();
      ctx.strokeStyle = C.line; ctx.lineWidth = 1.4; ctx.stroke();
      iconBox(ctx, x + 12, y + 12, 30, c[2], c[3]);
      txt(ctx, c[0], x + cw - 14, y + 32, 9.5, '800', C.muted, 'right', true);
      txt(ctx, c[1], x + cw - 14, y + 60, 26, '900', C.ink, 'right', true);
    });
    return y + h;
  }

  function areaCards(ctx, y, d) {
    var list = d.areas.slice(0, 6);
    var h = 126, gap = 12;
    var cw = (INNER - gap * (list.length - 1)) / list.length;
    list.forEach(function (a, i) {
      var x = W - pad - cw - i * (cw + gap);
      rr(ctx, x, y, cw, h, 14);
      ctx.fillStyle = C.white; ctx.fill();
      ctx.strokeStyle = C.line; ctx.lineWidth = 1.4; ctx.stroke();
      rr(ctx, x, y, cw, 5, 3); ctx.fillStyle = C.navy; ctx.fill();
      txt(ctx, fit(ctx, a.name, cw - 12, 9.5, '800'), x + cw - 10, y + 26, 9.5, '800', C.muted, 'right', true);
      txt(ctx, A.fmt(a.n), x + cw - 12, y + 54, 28, '900', C.ink, 'right', true);
      txt(ctx, 'STORE ' + A.fmt(a.store), x + cw - 12, y + 76, 10.5, '800', C.green, 'right', true);
      txt(ctx, 'OUTDOOR ' + A.fmt(a.visit), x + cw - 12, y + 93, 10.5, '800', C.blue, 'right', true);
      txt(ctx, 'SIS ' + A.fmt(a.sis || 0), x + cw - 12, y + 110, 10.5, '800', C.red, 'right', true);
    });
    return y + h;
  }

  function sectionTitle(ctx, y, title, right) {
    txt(ctx, title, W - pad, y + 12, 14, '900', C.ink, 'right', true);
    if (right) txt(ctx, right, pad, y + 12, 11, '700', C.muted, 'left', true);
    ctx.strokeStyle = C.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, y + 26); ctx.lineTo(W - pad, y + 26); ctx.stroke();
    return y + 36;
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

  function govTable(ctx, y, d) {
    var plain = (!d.hasGov && !d.hasTl);
    var cols = plain
      ? [{ w: 340, label: 'AREA' }, { w: 140, label: 'STORE' }, { w: 140, label: 'OUTDOOR' },
         { w: 110, label: 'SIS' }, { w: 130, label: 'TOTAL' }, { w: 100, label: 'STORE %' }, { w: 90, label: 'DELTA' }]
      : [{ w: 250, label: (d.govLabel === 'tl' ? 'TEAM LEADER' : 'GOVERNORATE') }, { w: 170, label: 'AREA' },
         { w: 110, label: 'STORE' }, { w: 110, label: 'OUTDOOR' }, { w: 90, label: 'SIS' },
         { w: 110, label: 'TOTAL' }, { w: 90, label: 'STORE %' }, { w: 74, label: 'DELTA' }];
    if (SCALE !== 1) cols = cols.map(function (c) { return { w: Math.round(c.w * SCALE), label: c.label }; });
    var rows = d.govs;
    y = sectionTitle(ctx, y, plain ? 'AREAS' : (d.govLabel === 'tl' ? 'TEAM LEADERS' : 'GOVERNORATES'),
      rows.length + (plain ? ' AREAS' : d.govLabel === 'tl' ? ' TEAMS' : ' GOVERNORATES'));
    legend(ctx, y - 4, null);
    var xs = headRow(ctx, y, cols);
    y += 40;
    var iS = plain ? 1 : 2, iV = iS + 1, iI = iS + 2, iT = iS + 3, iP = iS + 4, iD = iS + 5;
    var rowH = govRowH(rows.length);
    var T = { s: 0, v: 0, i: 0, n: 0, dl: 0 };
    rows.forEach(function (r, i) {
      var cy = y + i * rowH, mid = cy + rowH / 2;
      ctx.strokeStyle = C.line; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad, cy + rowH - 1); ctx.lineTo(W - pad, cy + rowH - 1); ctx.stroke();
      txt(ctx, fit(ctx, r.name, cols[0].w - 24, 15, '800'), xs[0] + cols[0].w - 12, mid, 15, '800', C.ink, 'right');
      if (!plain) txt(ctx, fit(ctx, r.area, cols[1].w - 24, 12, '700'), xs[1] + cols[1].w - 12, mid, 12, '700', C.muted, 'right');
      txt(ctx, A.fmt(r.store), xs[iS] + cols[iS].w - 12, mid, 15, '800', C.ink, 'right', true);
      txt(ctx, A.fmt(r.visit), xs[iV] + cols[iV].w - 12, mid, 15, '800', C.ink, 'right', true);
      txt(ctx, A.fmt(r.sis || 0), xs[iI] + cols[iI].w - 12, mid, 14, '800', C.red, 'right', true);
      txt(ctx, A.fmt(r.n), xs[iT] + cols[iT].w - 12, mid - 7, 16, '900', C.green, 'right', true);
      var sp = storeShare(r), sc = shareColor(sp);
      var bw = cols[iT].w - 30, bx = xs[iT] + 18;
      rr(ctx, bx, mid + 7, bw, 5, 3); ctx.fillStyle = C.soft; ctx.fill();
      rr(ctx, bx, mid + 7, Math.max(4, bw * (sp / 100)), 5, 3); ctx.fillStyle = sc; ctx.fill();
      donut(ctx, xs[iP] + 20, mid, 10, sp, sc);
      txt(ctx, sp + '%', xs[iP] + cols[iP].w - 10, mid, 12, '800', sc, 'right', true);
      txt(ctx, d.prevTot ? signed(r.delta) : '—', xs[iD] + cols[iD].w - 10, mid, 13, '800',
        !d.prevTot ? C.muted : (r.delta > 0 ? C.green : r.delta < 0 ? C.red : C.muted), 'right', true);
      T.s += r.store; T.v += r.visit; T.i += (r.sis || 0); T.n += r.n; T.dl += r.delta;
    });
    var ty = y + rows.length * rowH + 6;
    rr(ctx, pad, ty, INNER, 42, 9); ctx.fillStyle = C.soft; ctx.fill();
    ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.stroke();
    txt(ctx, 'TOTAL', xs[0] + cols[0].w - 12, ty + 21, 15, '900', C.ink, 'right', true);
    txt(ctx, A.fmt(T.s), xs[iS] + cols[iS].w - 12, ty + 21, 15, '900', C.ink, 'right', true);
    txt(ctx, A.fmt(T.v), xs[iV] + cols[iV].w - 12, ty + 21, 15, '900', C.ink, 'right', true);
    txt(ctx, A.fmt(T.i), xs[iI] + cols[iI].w - 12, ty + 21, 14, '900', C.red, 'right', true);
    txt(ctx, A.fmt(T.n), xs[iT] + cols[iT].w - 12, ty + 21, 17, '900', C.ink, 'right', true);
    var totSP = T.n ? Math.round((T.s / T.n) * 100) : 0;
    txt(ctx, totSP + '%', xs[iP] + cols[iP].w - 10, ty + 21, 12, '800', shareColor(totSP), 'right', true);
    txt(ctx, d.prevTot ? signed(T.dl) : '—', xs[iD] + cols[iD].w - 10, ty + 21, 13, '900',
      !d.prevTot ? C.muted : (T.dl > 0 ? C.green : T.dl < 0 ? C.red : C.muted), 'right', true);
    return ty + 42;
  }

  function empTable(ctx, y, d) {
    var showTl = !!d.hasTl, showGov = !!d.hasGov;
    var cols = [{ w: (showTl && showGov) ? 250 : 392, label: 'EMPLOYEE' }];
    if (showTl) cols.push({ w: 190, label: 'TEAM LEADER' });
    if (showGov) cols.push({ w: 140, label: 'GOVERNORATE' });
    cols.push({ w: 92, label: 'STORE' }, { w: 92, label: 'OUTDOOR' }, { w: 70, label: 'SIS' },
      { w: 96, label: 'TOTAL' }, { w: 76, label: 'STORE %' }, { w: 60, label: 'Δ' });
    var g = A.groupBy(d.dRows, A.empKey).sort(function (x, y2) { return y2.n - x.n; });
    var prevMap = {};
    A.dayRows(d.prevDate, A.S.f).forEach(function (r) {
      var k = A.empKey(r); prevMap[k] = (prevMap[k] || 0) + A.num(r.n);
    });
    var rows = g.map(function (e) {
      var f = e.rows[0], st = 0, vi = 0, si = 0;
      e.rows.forEach(function (r) {
        var sc = A.srcOf(r);
        if (sc === 'store') st += A.num(r.n); else if (sc === 'sis') si += A.num(r.n); else vi += A.num(r.n);
      });
      return { name: f.emp, tl: A.teamOf(f), gov: f.gov || '—', store: st, visit: vi, sis: si, n: e.n,
        share: A.pct(e.n, d.dTot), delta: e.n - (prevMap[e.key] || 0) };
    });
    var shown = rows;
    y = sectionTitle(ctx, y, 'REQUESTS BY EMPLOYEE', shown.length + ' EMPLOYEES');
    legend(ctx, y - 4, null);
    var xs = headRow(ctx, y, cols);
    y += 40;
    var iS = cols.length - 6, iV = iS + 1, iI = iS + 2, iT = iS + 3, iP = iS + 4, iD = iS + 5;
    var rowH = empRowH(shown.length);
    shown.forEach(function (r, i) {
      var cy = y + i * rowH, mid = cy + rowH / 2;
      ctx.strokeStyle = C.line; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad, cy + rowH - 1); ctx.lineTo(W - pad, cy + rowH - 1); ctx.stroke();
      ctx.beginPath(); ctx.arc(xs[0] + cols[0].w - 15, mid, 12, 0, Math.PI * 2);
      ctx.fillStyle = C.soft; ctx.fill();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(xs[0] + cols[0].w - 15, mid - 3, 3.4, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(xs[0] + cols[0].w - 15, mid + 8, 6, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      txt(ctx, fit(ctx, r.name, cols[0].w - 52, 14, '800'), xs[0] + cols[0].w - 33, mid, 14, '800', C.ink, 'right');
      if (showTl) txt(ctx, fit(ctx, r.tl, cols[1].w - 22, 12, '700'), xs[1] + cols[1].w - 12, mid, 12, '700', C.muted, 'right');
      if (showGov) {
        var gi = showTl ? 2 : 1;
        txt(ctx, fit(ctx, r.gov, cols[gi].w - 22, 12, '700'), xs[gi] + cols[gi].w - 12, mid, 12, '700', C.muted, 'right');
      }
      txt(ctx, A.fmt(r.store), xs[iS] + cols[iS].w - 12, mid, 14, '800', C.ink, 'right', true);
      txt(ctx, A.fmt(r.visit), xs[iV] + cols[iV].w - 12, mid, 14, '800', C.ink, 'right', true);
      txt(ctx, A.fmt(r.sis || 0), xs[iI] + cols[iI].w - 12, mid, 13, '800', C.red, 'right', true);
      txt(ctx, A.fmt(r.n), xs[iT] + cols[iT].w - 12, mid - 6, 15, '900', C.green, 'right', true);
      var sp = storeShare(r), sc = shareColor(sp);
      var bw = cols[iT].w - 26, bx = xs[iT] + 14;
      rr(ctx, bx, mid + 6, bw, 5, 3); ctx.fillStyle = C.soft; ctx.fill();
      rr(ctx, bx, mid + 6, Math.max(3, bw * (sp / 100)), 5, 3); ctx.fillStyle = sc; ctx.fill();
      donut(ctx, xs[iP] + 16, mid, 9, sp, sc);
      txt(ctx, sp + '%', xs[iP] + cols[iP].w - 8, mid, 11, '800', sc, 'right', true);
      txt(ctx, d.prevTot ? signed(r.delta) : '—', xs[iD] + cols[iD].w - 8, mid, 12, '800',
        !d.prevTot ? C.muted : (r.delta > 0 ? C.green : r.delta < 0 ? C.red : C.muted), 'right', true);
    });
    return y + shown.length * rowH;
  }

  function footer(ctx, H) {
    ctx.strokeStyle = C.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, H - 56); ctx.lineTo(W - pad, H - 56); ctx.stroke();
    txt(ctx, 'UPPER EGYPT OUTDOOR · AREA MANAGER', W - pad, H - 34, 12, '800', C.muted, 'right', true);
    txt(ctx, 'Updated ' + new Date().toLocaleString('en-GB', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
    }), pad, H - 34, 12, '700', C.muted, 'left', true);
  }

  function subLine(d) {
    return A.fmtDay(A.S.date) + '  ·  ' + (A.S.f.area ? A.S.f.area : 'ALL AREAS') +
      (A.S.f.gov ? '  ·  ' + A.S.f.gov : '');
  }

  function buildArea() {
    var d = A.build(A.S.date, A.S.f);
    var overall = d.prevTot ? Math.round((d.dTot / d.prevTot) * 100) : 0;
    var govCount = d.govs.length;
    var H = 96 + 16 + 176 + 20 + 84 + 22 + 126 + 26 + (36 + 34 + govCount * govRowH(govCount) + 48) + 78;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    header(ctx, d, 'REQUESTS BY AREA', subLine(d));
    var y = hero(ctx, 112, d);
    y = cardRow(ctx, y + 20, [
      ['STORE', A.fmt(d.store), C.green, 'store'],
      ['OUTDOOR', A.fmt(d.visit), C.blue, 'visit'],
      ['SIS', A.fmt(d.sis || 0), C.red, 'req'],
      ['VS YESTERDAY', d.prevTot ? overall + '%' : '—', C.orange, 'pct'],
      ['DAYS', A.fmt(daysWithData(A.S.date)), C.purple, 'day']
    ]);
    y = areaCards(ctx, y + 22, d);
    y = govTable(ctx, y + 26, d);
    footer(ctx, H);
    return cv;
  }

  function buildWide() {
    var oldW = W, oldI = INNER, oldS = SCALE;
    W = 1600; INNER = W - pad * 2; SCALE = INNER / 1050;
    var d = A.build(A.S.date, A.S.f);
    var overall = d.prevTot ? Math.round((d.dTot / d.prevTot) * 100) : 0;
    var govCount = d.govs.length;
    var H = 96 + 16 + 176 + 20 + 84 + 30 + (36 + 34 + govCount * govRowH(govCount) + 48) + 78;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    header(ctx, d, 'REQUESTS SUMMARY — WIDE', subLine(d));
    var y = hero(ctx, 112, d);
    y = cardRow(ctx, y + 20, [
      ['STORE', A.fmt(d.store), C.green, 'store'],
      ['OUTDOOR', A.fmt(d.visit), C.blue, 'visit'],
      ['SIS', A.fmt(d.sis || 0), C.red, 'req'],
      ['VS YESTERDAY', d.prevTot ? overall + '%' : '—', C.orange, 'pct'],
      ['DAYS', A.fmt(daysWithData(A.S.date)), C.purple, 'day']
    ]);
    y = govTable(ctx, y + 30, d);
    footer(ctx, H);
    W = oldW; INNER = oldI; SCALE = oldS;
    return cv;
  }

  function buildEmp() {
    var d = A.build(A.S.date, A.S.f);
    var overall = d.prevTot ? Math.round((d.dTot / d.prevTot) * 100) : 0;
    var g = A.groupBy(d.dRows, A.empKey);
    var shown = g.length;
    var H = 96 + 16 + 176 + 20 + 84 + 26 + (36 + 34 + shown * empRowH(shown)) + 78;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    header(ctx, d, 'REQUESTS BY EMPLOYEE', subLine(d));
    var y = hero(ctx, 112, d);
    y = cardRow(ctx, y + 20, [
      ['STORE', A.fmt(d.store), C.green, 'store'],
      ['OUTDOOR', A.fmt(d.visit), C.blue, 'visit'],
      ['SIS', A.fmt(d.sis || 0), C.red, 'req'],
      ['EMPLOYEES', A.fmt(d.empCount), C.teal, 'emp'],
      ['VS YESTERDAY', d.prevTot ? overall + '%' : '—', C.orange, 'pct']
    ]);
    y = empTable(ctx, y + 26, d);
    footer(ctx, H);
    return cv;
  }

  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
  }
  function deliver(cv, name) {
    cv.toBlob(function (blob) {
      if (!blob) { A.toast('تعذر إنشاء الصورة', true); return; }
      var file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: name }).catch(function () { download(blob, name); });
      } else {
        download(blob, name);
        A.toast('تم تنزيل الصورة — ابعتها على واتساب من المعرض');
      }
    }, 'image/png');
  }

  window.__imgArea = buildArea;
  window.__imgEmp = buildEmp;
  window.__imgWide = buildWide;
  window.makeAreaImage = function () {
    A.toast(A.T('sharing'));
    var wide = A.S.orient === 'l';
    var go = function () {
      deliver(wide ? buildWide() : buildArea(),
        (wide ? 'requests-wide-' : 'requests-areas-') + A.S.date + '.png');
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go).catch(go); else go();
  };
  window.makeEmpImage = function () {
    A.toast(A.T('sharing'));
    var go = function () { deliver(buildEmp(), 'requests-employees-' + A.S.date + '.png'); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go).catch(go); else go();
  };
})();
