/* Places search: normalisation + word-boundary matching + ranking.
   Loaded before app.js and used by every search surface. */
(function () {
  var ADMIN = ['مركز', 'قسم', 'حي', 'مدينه', 'محافظه', 'اداره', 'اداريه', 'منطقه'];

  function norm(s) {
    s = String(s == null ? '' : s);
    s = s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
    s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه');
    s = s.replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x660); })
         .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x6f0); });
    s = s.replace(/[^\u0621-\u064A0-9a-zA-Z]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
    return s;
  }

  function bare(w) { return w.replace(/^ال/, ''); }

  function stemWord(w) {
    var x = bare(w);
    if (x === 'ث' || x === 'ثانوي' || x === 'ثانويه' || x === 'ثانوى' || x === 'ثانوية') return 'ثانوي';
    if (x === 'اب' || x === 'ابت' || x === 'ابتدائي' || x === 'ابتدائيه' || x === 'ابتدائية') return 'ابتدائي';
    if (x === 'ع' || x === 'عد' || x === 'اعدادي' || x === 'اعداديه' || x === 'اعدادية' || x === 'اعدادى') return 'اعدادي';
    if (x === 'تجريبي' || x === 'تجريبيه' || x === 'تجريبية') return 'تجريبي';
    if (x === 'مهني' || x === 'مهنى' || x === 'مهنية') return 'مهني';
    return x;
  }

  function words(s) { return norm(s).split(' ').filter(Boolean).map(bare); }
  function stemWords(s) { return norm(s).split(' ').filter(Boolean).map(stemWord); }
  function prep(s) { return stemWords(s).join(' '); }

  function queryWords(q) {
    var raw = words(q).filter(function (w) { return ADMIN.indexOf(w) < 0; });
    if (!raw.length) raw = words(q);
    return raw.map(stemWord);
  }

  function allIn(hay, toks) {
    for (var i = 0; i < toks.length; i++) if (hay.indexOf(toks[i]) < 0) return false;
    return true;
  }
  function anyIn(hay, toks) {
    for (var i = 0; i < toks.length; i++) if (hay.indexOf(toks[i]) >= 0) return true;
    return false;
  }
  /* contiguous run of whole words */
  function phraseIn(hay, toks) {
    if (!toks.length || toks.length > hay.length) return false;
    for (var i = 0; i + toks.length <= hay.length; i++) {
      var ok = true;
      for (var j = 0; j < toks.length; j++) if (hay[i + j] !== toks[j]) { ok = false; break; }
      if (ok) return true;
    }
    return false;
  }

  /* rank: 0 whole query phrase in name, 1 all words in name (literal),
     2 all words in name (expanded), 3 centre/area supplies part, 4 address,
     5 partial (any word), 99 no match.  __am: 1 = address, 2 = centre */
  function rankOf(e, q, ctx) {
    var toks = queryWords(q);
    if (!toks.length) return 0;
    var nameW = words(e.n || ''), nameS = stemWords(e.n || '');
    if (phraseIn(nameS, toks)) return 0;
    if (allIn(nameW, toks)) return 1;
    if (allIn(nameS, toks)) return 2;
    var ctxW = stemWords([e.u || '', e.area || '', ctx || ''].join(' '));
    if (allIn(nameS.concat(ctxW), toks)) return 3;
    var addrW = stemWords(e.addr || '');
    if (allIn(nameS.concat(ctxW, addrW), toks)) return 4;
    if (anyIn(nameS.concat(ctxW, addrW), toks)) return 5;
    return 99;
  }

  function apply(e, q, ctx) {
    var r = rankOf(e, q, ctx);
    e.__rk = r;
    e.__am = r === 4 ? 1 : (r === 3 ? 2 : 0);
    e.__pm = r === 5 ? 1 : 0;
    return r < 99;
  }

  function entityHit(e, q, ctx) { return apply(e, q, ctx) && e.__rk < 5; }
  function entityHitAny(e, q, ctx) { return apply(e, q, ctx); }

  function listHit(text, q) {
    var toks = queryWords(q);
    if (!toks.length) return true;
    var w = words(text), s = stemWords(text);
    return phraseIn(s, toks) || allIn(w, toks) || allIn(s, toks);
  }

  function pairHit(a, b, q) {
    var toks = queryWords(q);
    if (!toks.length) return true;
    var w = words((a || '') + ' ' + (b || '')), s = stemWords((a || '') + ' ' + (b || ''));
    return phraseIn(s, toks) || allIn(w, toks) || allIn(s, toks);
  }


  function digits(v) { return String(v == null ? '' : v).replace(/[^0-9]/g, ''); }

  function vmatch(v, q) {
    var toks = queryWords(q);
    if (!toks.length) return null;
    var P = (v.people && v.people.length) ? v.people : [{ contact: v.contact, cphone: v.cphone, occ: v.occ, note: v.note }];
    var join = function (k) { return P.map(function (p) { return p[k] || ''; }).join(' '); };
    var f = [
      [['الاسم', 'Name'], [v.contact || '', join('contact')]],
      [['التليفون', 'Phone'], [v.cphone || '', join('cphone')]],
      [['المهنة', 'Job title'], [v.occ || '', join('occ')]],
      [['جهة العمل', 'Workplace'], [v.n || '', v.u || '', v.gov || '']],
      [['ملاحظة', 'Note'], [v.note || '', join('note')]]
    ];
    var dq = digits(q);
    for (var i = 0; i < f.length; i++) {
      var txt = f[i][1].join(' ');
      if (!norm(txt)) continue;
      if (f[i][0][0] === 'التليفون') {
        if (dq.length >= 3 && digits(txt).indexOf(dq) >= 0) return f[i][0];
        continue;
      }
      var w = words(txt), st = stemWords(txt), full = norm(txt);
      if (allIn(w, toks) || allIn(st, toks)) return f[i][0];
      if (full.indexOf(norm(q)) >= 0) return f[i][0];
      if (i === 4 && anyIn(st, toks)) return f[i][0];
    }
    return null;
  }


  function personHit(N, q) {
    var toks = queryWords(q);
    if (!toks.length) return null;
    var own = { contact: N.name || '', cphone: N.phone || '', occ: N.job || '',
                people: [{ contact: N.name || '', cphone: N.phone || '', occ: N.job || '', note: '' }] };
    var m1 = vmatch(own, q);
    if (m1) return m1;
    var vs = N.visits || [];
    for (var i = 0; i < vs.length; i++) {
      var F = vs[i];
      var P = (F.people && F.people.length) ? F.people : [{ contact: F.contact, cphone: F.cphone, occ: F.occ, note: F.note }];
      for (var j = 0; j < P.length; j++) {
        var p = P[j] || {};
        var sameName = norm(p.contact) === norm(N.name);
        var ph = digits(p.cphone), np = digits(N.phone);
        var samePhone = !ph || !np || ph === np;
        if (!sameName || !samePhone) continue;
        var note = (p.note || '').trim() || (j === 0 ? (F.note || '').trim() : '');
        if (!note) continue;
        var hit = vmatch({ contact: '', cphone: '', occ: '', note: note, people: [] }, q);
        if (hit) return hit;
      }
    }
    for (var k = 0; k < vs.length; k++) {
      var G = vs[k];
      var hp = vmatch({ contact: '', cphone: '', occ: '', n: G.n, u: G.u, gov: G.gov, people: [] }, q);
      if (hp) return hp;
    }
    return null;
  }

  window.__ps = {
    norm: norm,
    prep: prep,
    words: words,
    queryWords: queryWords,
    rankOf: rankOf,
    entityHit: entityHit,
    entityHitAny: entityHitAny,
    nameHit: function (a, q) { return listHit(a, q); },
    vmatch: vmatch,
    personHit: personHit,
    pairHit: pairHit,
    centreHit: function (r, q) { return listHit(r && r.n, q); },
    govHit: function (r, q) { return listHit(((r && r.gov) || '') + ' ' + ((r && r.gov_en) || ''), q); }
  };
})();
