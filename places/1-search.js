/* Places search: normalisation + tiered word matching. Loaded before app.js.
   One function set for every search surface: governorate picker, centre picker,
   centre page, open-source places list, global search and factories. */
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

  function stemWord(w) {
    var x = w.replace(/^ال/, '');
    if (x === 'ث' || x === 'ثانوي' || x === 'ثانويه' || x === 'ثانوى' || x === 'ثانوية') return 'ثانوي';
    if (x === 'اب' || x === 'ابت' || x === 'ابتدائي' || x === 'ابتدائيه' || x === 'ابتدائية') return 'ابتدائي';
    if (x === 'ع' || x === 'عد' || x === 'اعدادي' || x === 'اعداديه' || x === 'اعدادية' || x === 'اعدادى') return 'اعدادي';
    if (x === 'تجريبي' || x === 'تجريبيه' || x === 'تجريبية') return 'تجريبي';
    if (x === 'مهني' || x === 'مهنى' || x === 'مهنية') return 'مهني';
    return w;
  }

  function prep(s) {
    return norm(s).split(' ').filter(Boolean).map(stemWord).join(' ');
  }

  function tokens(q) {
    var raw = prep(q).split(' ').filter(Boolean);
    var out = [];
    for (var i = 0; i < raw.length; i++) if (ADMIN.indexOf(raw[i]) < 0) out.push(raw[i]);
    return out.length ? out : raw;
  }

  /* Query words the page context already covers (the centre you are inside)
     are dropped, so «ببا الثانويه» inside مركز ببا searches «ثانوي» only. */
  function ctxTokens(q, ctx) {
    var t = tokens(q);
    var c = prep(ctx || '');
    if (!c) return t;
    var out = [];
    for (var i = 0; i < t.length; i++) if (c.indexOf(t[i]) < 0) out.push(t[i]);
    return out;
  }

  function allOf(text, toks) {
    for (var i = 0; i < toks.length; i++) if (text.indexOf(toks[i]) < 0) return false;
    return true;
  }
  function anyOf(text, toks) {
    for (var i = 0; i < toks.length; i++) if (text.indexOf(toks[i]) >= 0) return true;
    return false;
  }

  /* __am: 0 = name match, 1 = address match, 2 = centre match (badge on the row) */
  function entityHit(e, q, ctx) {
    e.__pm = 0;
    var toks = ctxTokens(q, ctx);
    if (!toks.length) { e.__am = 0; return true; }
    if (allOf(prep(e.n), toks)) { e.__am = 0; return true; }
    var c = prep((e.u || '') + ' ' + (e.area || ''));
    if (c && allOf(c, toks)) { e.__am = 2; return true; }
    var a = prep(e.addr || '');
    if (a && allOf(a, toks)) { e.__am = 1; return true; }
    if (allOf(prep([e.n || '', e.u || '', e.area || '', e.addr || ''].join(' ')), toks)) { e.__am = 1; return true; }
    e.__am = 0;
    return false;
  }

  function entityHitAny(e, q, ctx) {
    e.__pm = 1;
    var toks = ctxTokens(q, ctx);
    if (!toks.length) { e.__am = 0; e.__pm = 0; return true; }
    if (anyOf(prep(e.n), toks)) { e.__am = 0; return true; }
    if (anyOf(prep((e.u || '') + ' ' + (e.area || '')), toks)) { e.__am = 2; return true; }
    if (anyOf(prep(e.addr || ''), toks)) { e.__am = 1; return true; }
    e.__am = 0;
    e.__pm = 0;
    return false;
  }

  function pairHit(a, b, q) {
    var toks = tokens(q);
    if (!toks.length) return true;
    return allOf(prep((a || '') + ' ' + (b || '')), toks);
  }

  function listHit(text, q) {
    var toks = tokens(q);
    if (!toks.length) return true;
    return allOf(prep(text), toks);
  }

  window.__ps = {
    norm: norm,
    prep: prep,
    tokens: tokens,
    ctxTokens: ctxTokens,
    entityHit: entityHit,
    entityHitAny: entityHitAny,
    nameHit: function (a, q) { return listHit(a, q); },
    pairHit: pairHit,
    centreHit: function (r, q) { return listHit(r && r.n, q); },
    govHit: function (r, q) { return listHit(((r && r.gov) || '') + ' ' + ((r && r.gov_en) || ''), q); }
  };
})();
