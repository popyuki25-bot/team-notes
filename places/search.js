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

  window.__ps = {
    norm: norm,
    prep: prep,
    words: words,
    queryWords: queryWords,
    rankOf: rankOf,
    entityHit: entityHit,
    entityHitAny: entityHitAny,
    nameHit: function (a, q) { return listHit(a, q); },
    pairHit: pairHit,
    centreHit: function (r, q) { return listHit(r && r.n, q); },
    govHit: function (r, q) { return listHit(((r && r.gov) || '') + ' ' + ((r && r.gov_en) || ''), q); }
  };
})();
