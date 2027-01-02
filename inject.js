/* inject.js — يضيف بند «تقرير الزيارة الميدانية» في شاشة «المزيد» بدون أي تغيير في app.js.
   لو حصلت أي مشكلة: امسح سطر <script src="inject.js" defer> من index.html وكل حاجة ترجع زي ما كانت. */
(function () {
  'use strict';
  var FLAG = 'data-vr-item';
  var HREF = 'visit-report/';
  var SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h5M9 8h3"></path><path d="M3 8v9"></path></svg>';

  function isEn() {
    try { return (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0; } catch (e) { return false; }
  }
  function label() { return isEn() ? 'Visit report' : 'تقرير الزيارة الميدانية'; }

  function makeBtn() {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ta-gi';
    b.setAttribute(FLAG, '1');
    b.setAttribute('data-k', 'visit-report');
    var i = document.createElement('i');
    i.className = 'ta-i3';
    i.style.background = '#0f7b63';
    i.innerHTML = SVG;
    var s = document.createElement('span');
    s.textContent = label();
    b.appendChild(i);
    b.appendChild(s);
    b.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      try { window.location.href = new URL(HREF, window.location.href).href; } catch (e) { window.location.href = HREF; }
    }, true);
    return b;
  }

  function place() {
    var grids = document.querySelectorAll('.ta-gridn');
    if (!grids.length) return false;
    var target = null;
    for (var i = 0; i < grids.length; i++) {
      if (grids[i].getAttribute('data-zone') === 'm') { target = grids[i]; break; }
    }
    if (!target) target = grids[0];
    if (!target) return false;
    var existing = target.querySelector('[' + FLAG + ']');
    if (existing) {
      var span = existing.querySelector('span');
      if (span && span.textContent !== label()) span.textContent = label();
      return true;
    }
    // شيل أي نسخة قديمة من شبكة تانية
    var strays = document.querySelectorAll('[' + FLAG + ']');
    for (var k = 0; k < strays.length; k++) strays[k].parentNode.removeChild(strays[k]);
    target.appendChild(makeBtn());
    return true;
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () { scheduled = false; try { place(); } catch (e) {} }, 120);
  }

  function start() {
    try { place(); } catch (e) {}
    try {
      var mo = new MutationObserver(function () { schedule(); });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
    // شبكة أمان لو الـobserver اتلغى أو الشاشة اتبنت متأخر
    setInterval(function () { try { place(); } catch (e) {} }, 600);
    document.addEventListener('click', function () { setTimeout(schedule, 60); }, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* أيام عمل الشهر — كارت جوه «إعدادات ونسخة احتياطية» (مفيش زرار عائم خالص).
   الحساب في app.js: من التقويم (الجمعة والسبت أجازة)، ديسمبر 2026 مثبّت 22، وأي شهر تقدر تحدده. */
(function () {
  'use strict';
  var KEY = 'wd_override_v1';
  var FLAG = 'data-wd-card';

  function isEn() { try { return (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0; } catch (e) { return false; } }
  function T(ar, en) { return isEn() ? en : ar; }
  function readOvr() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function writeOvr(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function keyOf(y, m) { return y + '-' + String(m + 1).padStart(2, '0'); }
  function calDays(y, m) {
    var last = new Date(y, m + 1, 0).getDate(), c = 0;
    for (var i = 1; i <= last; i++) { var w = new Date(y, m, i).getDay(); if (w !== 5 && w !== 6) c++; }
    return c;
  }
  function effective(y, m) {
    var k = keyOf(y, m), o = readOvr();
    if (Number(o[k]) > 0) return { n: Number(o[k]), src: 'manual' };
    if (y === 2026 && m === 11) return { n: 22, src: 'fixed' };
    return { n: calDays(y, m), src: 'calendar' };
  }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }

  function buildCard() {
    var now = new Date(), y = now.getFullYear(), m = now.getMonth();
    var e = effective(y, m), dec = effective(2026, 11), jan = effective(2027, 0);
    var card = document.createElement('div');
    card.className = 'ta-card';
    card.setAttribute(FLAG, '1');
    var srcTxt = e.src === 'manual' ? T('مكتوب بإيدك', 'manual') : (e.src === 'fixed' ? T('مثبّت', 'pinned') : T('من التقويم', 'from calendar'));
    card.innerHTML =
      '<h3 class="ta-h3">' + T('أيام عمل الشهر', 'Working days in the month') + '</h3>' +
      '<div class="ta-row"><span style="flex:1">' + T('الشهر الحالي', 'Current month') + '</span><b dir="ltr">' + keyOf(y, m) + '</b></div>' +
      '<div class="ta-row"><span style="flex:1">' + T('من التقويم (بدون جمعة وسبت)', 'Calendar (no Fri/Sat)') + '</span><b dir="ltr">' + fmt(calDays(y, m)) + '</b></div>' +
      '<div class="ta-row"><span style="flex:1">' + T('المستخدم في التوقع', 'Used in projection') + '</span><b dir="ltr">' + fmt(e.n) + '</b><span style="opacity:.65;font-size:12px">' + srcTxt + '</span></div>' +
      '<div class="ta-row"><span style="flex:1">' + T('ديسمبر 2026', 'December 2026') + '</span><b dir="ltr">' + fmt(dec.n) + '</b><span style="opacity:.65;font-size:12px">' + T('التقويم', 'calendar') + ' ' + fmt(calDays(2026, 11)) + '</span></div>' +
      '<div class="ta-row"><span style="flex:1">' + T('يناير 2027', 'January 2027') + '</span><b dir="ltr">' + fmt(jan.n) + '</b><span style="opacity:.65;font-size:12px">' + T('التقويم', 'calendar') + ' ' + fmt(calDays(2027, 0)) + '</span></div>' +
      '<div class="ta-row"><input class="ta-in ta-grow" id="wdIn" type="number" min="1" max="31" inputmode="numeric" value="' + e.n + '" aria-label="' + T('أيام الشهر', 'Month days') + '">' +
      '<button type="button" class="ta-btn" id="wdSave">' + T('حفظ', 'Save') + '</button>' +
      '<button type="button" class="ta-btn" id="wdReset">' + T('رجوع للتقويم', 'Back to calendar') + '</button></div>' +
      '<div style="opacity:.6;font-size:12px;margin-top:6px">' + T('التوقع = النسبة × أيام الشهر ÷ الأيام المنقضية. الرقم بيتحفظ لشهره بس.', 'Projection = percent × month days ÷ elapsed days. Saved for this month only.') + '</div>';
    card.querySelector('#wdSave').addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      var v = Math.max(1, Math.min(31, Number(card.querySelector('#wdIn').value) || 0));
      if (!v) return;
      var o = readOvr(); o[keyOf(y, m)] = v; writeOvr(o); location.reload();
    }, true);
    card.querySelector('#wdReset').addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      var o = readOvr(); delete o[keyOf(y, m)]; writeOvr(o); location.reload();
    }, true);
    return card;
  }

  function place() {
    if (document.querySelector('[' + FLAG + ']')) return true;
    var cards = document.querySelectorAll('.ta-card');
    var anchor = null;
    for (var i = 0; i < cards.length; i++) {
      var h = cards[i].querySelector('h3');
      if (h && /مؤشرات المستهدف|Goal indicators/i.test(h.textContent || '')) { anchor = cards[i]; break; }
    }
    if (!anchor) return false;
    var host = anchor.parentNode;
    if (!host) return false;
    host.insertBefore(buildCard(), anchor.nextSibling);
    return true;
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () { scheduled = false; try { place(); } catch (e) {} }, 150);
  }
  function start() {
    try { place(); } catch (e) {}
    try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    setInterval(function () { try { place(); } catch (e) {} }, 900);
    document.addEventListener('click', function () { setTimeout(schedule, 80); }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* أشهر مقفولة من السيرفر — كارت جوه شاشة «تاريخ الأشهر».
   بيقرا months/index.json وملفات months/<YYYY-MM>.enc.json (نفس تشفير latest.enc.json)
   وبيعرضها جنب اللقطات المحفوظة على الجهاز. مابيمسحش أي لقطة ومابيغيّرش أي رقم حالي.
   لو حصلت مشكلة: امسح البلوك ده من inject.js وكل حاجة ترجع زي ما كانت. */
(function () {
  'use strict';
  var FLAG = 'data-hist-archive';
  var INDEX = 'months/index.json';
  var CACHE = {};        // m -> payload (in memory only)
  var LIST = null;       // index payload
  var OPEN = {};         // m -> expanded?

  function isEn() { try { return (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0; } catch (e) { return false; } }
  function T(ar, en) { return isEn() ? en : ar; }
  function fmt(n) { return Number(n || 0).toLocaleString('en-US'); }
  function pct(a, t) { return (Number(t) > 0) ? Math.round(Number(a) * 100 / Number(t)) : null; }

  function b64(s) {
    var bin = atob(s), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return a;
  }
  function derive(pass, salt, iters) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey'])
      .then(function (base) {
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: iters, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      });
  }
  function openEnc(d, pass) {
    return derive(pass, b64(d.salt), d.iter || 310000).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(d.iv) }, key, b64(d.ct));
    }).then(function (buf) {
      return JSON.parse(new TextDecoder().decode(buf));
    });
  }
  function getKey() { try { return localStorage.getItem('nums.key.v1'); } catch (e) { return null; } }

  function loadIndex() {
    if (LIST) return Promise.resolve(LIST);
    return fetch(INDEX + '?x=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var arr = (j && j.months) ? j.months : (Array.isArray(j) ? j : []);
        arr = arr.filter(function (x) { return x && x.m; });
        arr.sort(function (a, b) { return a.m < b.m ? 1 : -1; });
        LIST = arr;
        return arr;
      }).catch(function () { LIST = []; return []; });
  }
  function loadMonth(entry) {
    if (CACHE[entry.m]) return Promise.resolve(CACHE[entry.m]);
    var pass = getKey();
    if (!pass) return Promise.resolve(null);
    var url = 'months/' + (entry.file || (entry.m + '.enc.json'));
    return fetch(url + '?x=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.ct || !d.salt || !d.iv) return null;
        return openEnc(d, pass);
      })
      .then(function (obj) { if (obj) CACHE[entry.m] = obj; return obj; })
      .catch(function () { return null; });
  }

  function kpiOf(obj, id) {
    var t = (obj && obj.totals) ? obj.totals[id] : null;
    if (!t) return null;
    return { target: Number(t.target) || 0, achieved: Number(t.achieved) || 0 };
  }
  function empK(emp, id) {
    var k = (emp && emp.k) ? emp.k[id] : null;
    if (!Array.isArray(k)) return [0, 0];
    return [Number(k[0]) || 0, Number(k[1]) || 0];
  }

  function headRow(entry, obj) {
    var rev = kpiOf(obj, 'revenue'), ns = kpiOf(obj, 'newSubmission');
    var pr = rev ? pct(rev.achieved, rev.target) : null;
    var pn = ns ? pct(ns.achieved, ns.target) : null;
    var wrap = document.createElement('div');
    wrap.className = 'ta-row';
    wrap.style.cssText = 'align-items:flex-start;gap:8px;flex-wrap:wrap;cursor:pointer';
    wrap.setAttribute('data-m', entry.m);
    var label = document.createElement('div');
    label.style.cssText = 'flex:1;min-width:110px;font-weight:700';
    label.textContent = isEn() ? (entry.labelEn || entry.label || entry.m) : (entry.label || entry.m);
    wrap.appendChild(label);
    function chip(txt, strong) {
      var s = document.createElement('span');
      s.style.cssText = 'font-size:12px;padding:2px 6px;border-radius:6px;background:rgba(15,30,63,.06)';
      s.innerHTML = txt;
      if (strong) s.style.fontWeight = '700';
      return s;
    }
    if (rev) wrap.appendChild(chip(T('Revenue', 'Revenue') + ' <b dir="ltr">' + fmt(rev.achieved) + '</b> / <span dir="ltr">' + fmt(rev.target) + '</span>' + (pr === null ? '' : ' · <b>' + pr + '%</b>')));
    if (ns) wrap.appendChild(chip(T('New Sub', 'New Sub') + ' <b dir="ltr">' + fmt(ns.achieved) + '</b> / <span dir="ltr">' + fmt(ns.target) + '</span>' + (pn === null ? '' : ' · <b>' + pn + '%</b>')));
    return wrap;
  }

  function line(label, ach, tgt, p) {
    var d = document.createElement('div');
    d.style.cssText = 'display:flex;gap:6px;align-items:baseline;font-size:11.5px;opacity:.9';
    var a = document.createElement('span');
    a.style.cssText = 'min-width:56px;font-weight:700';
    a.textContent = label;
    var b = document.createElement('span');
    b.setAttribute('dir', 'ltr');
    b.style.cssText = 'font-variant-numeric:tabular-nums';
    b.innerHTML = '<b>' + fmt(ach) + '</b> / ' + fmt(tgt) + (p === null ? '' : ' · <b>' + p + '%</b>');
    d.appendChild(a); d.appendChild(b);
    return d;
  }

  function detailBox(entry, obj) {
    var box = document.createElement('div');
    box.style.cssText = 'margin:2px 0 10px';
    var emps = (obj && obj.employees) ? obj.employees.slice() : [];
    var rev = kpiOf(obj, 'revenue') || { target: 0, achieved: 0 };
    var ns = kpiOf(obj, 'newSubmission') || { target: 0, achieved: 0 };

    var tot = document.createElement('div');
    tot.style.cssText = 'background:rgba(15,30,63,.06);border-radius:8px;padding:6px 8px;margin-bottom:6px';
    var th = document.createElement('div');
    th.style.cssText = 'font-weight:700;font-size:12px;margin-bottom:2px';
    th.textContent = T('إجمالي المنطقة', 'Area total');
    tot.appendChild(th);
    tot.appendChild(line(T('Revenue', 'Revenue'), rev.achieved, rev.target, pct(rev.achieved, rev.target)));
    tot.appendChild(line(T('New Sub', 'New Sub'), ns.achieved, ns.target, pct(ns.achieved, ns.target)));
    box.appendChild(tot);

    var list = document.createElement('div');
    emps.forEach(function (e) {
      var r = empK(e, 'k1'), n = empK(e, 'k0');
      var row = document.createElement('div');
      row.style.cssText = 'border-top:1px solid rgba(15,30,63,.08);padding:5px 0';
      var nm = document.createElement('div');
      nm.style.cssText = 'font-size:12px;font-weight:600;margin-bottom:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
      nm.textContent = e.name || e.hr || '';
      nm.title = e.name || e.hr || '';
      row.appendChild(nm);
      row.appendChild(line(T('Revenue', 'Revenue'), r[1], r[0], pct(r[1], r[0])));
      row.appendChild(line(T('New Sub', 'New Sub'), n[1], n[0], pct(n[1], n[0])));
      list.appendChild(row);
    });
    box.appendChild(list);

    if (obj && obj.asOf) {
      var note = document.createElement('div');
      note.style.cssText = 'opacity:.6;font-size:11px;margin-top:6px';
      note.textContent = T('الأرقام لحد ', 'Data through ') + obj.asOf;
      box.appendChild(note);
    }
    return box;
  }

  function buildCard() {
    var card = document.createElement('div');
    card.className = 'ta-card';
    card.setAttribute(FLAG, '1');
    var h = document.createElement('h3');
    h.className = 'ta-h3';
    h.textContent = T('أشهر مقفولة (محفوظة على السيرفر)', 'Closed months (saved on the server)');
    card.appendChild(h);
    var sub = document.createElement('div');
    sub.style.cssText = 'opacity:.65;font-size:12px;margin-bottom:6px';
    sub.textContent = T('أرقام التقفيل الرسمية لكل شهر، متاحة على أي جهاز. اضغط على الشهر تشوف الموظفين.', 'Official close numbers per month, available on any device. Tap a month to see employees.');
    card.appendChild(sub);
    var body = document.createElement('div');
    body.setAttribute('data-body', '1');
    card.appendChild(body);
    body.textContent = T('جارٍ التحميل…', 'Loading…');

    loadIndex().then(function (arr) {
      body.innerHTML = '';
      if (!arr.length) {
        body.textContent = T('مفيش أشهر مقفولة على السيرفر لسه.', 'No closed months on the server yet.');
        return;
      }
      if (!getKey()) {
        body.textContent = T('محتاج كود الأرقام على الجهاز ده عشان تفتح الأشهر المقفولة.', 'This device needs the numbers code to open closed months.');
        return;
      }
      arr.forEach(function (entry) {
        var holder = document.createElement('div');
        holder.setAttribute('data-month', entry.m);
        holder.style.cssText = 'border-top:1px solid rgba(15,30,63,.08);padding-top:6px;margin-top:6px';
        var loading = document.createElement('div');
        loading.className = 'ta-row';
        loading.style.opacity = '.6';
        loading.textContent = (entry.label || entry.m) + ' — ' + T('جارٍ التحميل…', 'loading…');
        holder.appendChild(loading);
        body.appendChild(holder);
        loadMonth(entry).then(function (obj) {
          holder.innerHTML = '';
          if (!obj) {
            var err = document.createElement('div');
            err.className = 'ta-row';
            err.style.opacity = '.6';
            err.textContent = (entry.label || entry.m) + ' — ' + T('مش قادر أفتح الملف', 'could not open the file');
            holder.appendChild(err);
            return;
          }
          var head = headRow(entry, obj);
          var det = detailBox(entry, obj);
          det.style.display = OPEN[entry.m] ? 'block' : 'none';
          head.addEventListener('click', function (ev) {
            ev.preventDefault(); ev.stopPropagation();
            OPEN[entry.m] = !OPEN[entry.m];
            det.style.display = OPEN[entry.m] ? 'block' : 'none';
          }, true);
          holder.appendChild(head);
          holder.appendChild(det);
        });
      });
    });
    return card;
  }

  function place() {
    if (document.querySelector('[' + FLAG + ']')) return true;
    var cards = document.querySelectorAll('.ta-card');
    var anchor = null;
    for (var i = 0; i < cards.length; i++) {
      var t = cards[i].textContent || '';
      if (/لقطة جديدة|قفل الشهر|New snapshot/i.test(t)) { anchor = cards[i]; break; }
    }
    if (!anchor || !anchor.parentNode) return false;
    anchor.parentNode.insertBefore(buildCard(), anchor.nextSibling);
    return true;
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () { scheduled = false; try { place(); } catch (e) {} }, 200);
  }
  function start() {
    try { place(); } catch (e) {}
    try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    setInterval(function () { try { place(); } catch (e) {} }, 900);
    document.addEventListener('click', function () { setTimeout(schedule, 100); }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* أساس التوقع — سطر صغير تحت رقم «توقع آخر الشهر» في لوحة المتابعة،
   وسطر تحذير لوحده تحت صف «الفريق كله» لو الشهر لسه في أيامه الأولى.
   إضافة فقط: مابيغيّرش أي رقم ومابيمسحش أي عنصر ومابيلمسش عناوين الأعمدة.
   لو حصلت مشكلة: امسح البلوك ده من inject.js وكل حاجة ترجع زي ما كانت. */
(function () {
  'use strict';
  var BASIS = 'data-proj-basis';
  var WARN = 'data-proj-warn';

  function isEn() { try { return (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0; } catch (e) { return false; } }
  function T(ar, en) { return isEn() ? en : ar; }

  function monthInfo() {
    var a = '';
    try { a = (window.__numsAsOf && window.__numsAsOf()) || ''; } catch (e) {}
    var today = new Date(), y, mo, dd;
    if (/^\d{4}-\d{2}-\d{2}$/.test(a)) { y = +a.slice(0, 4); mo = +a.slice(5, 7); dd = +a.slice(8, 10); }
    else { y = today.getFullYear(); mo = today.getMonth() + 1; dd = today.getDate(); }
    var md = new Date(y, mo, 0).getDate(), wd = 0, ma = 0;
    for (var i = 1; i <= md; i++) {
      var w = new Date(y, mo - 1, i).getDay();
      if (w !== 5 && w !== 6) { ma++; if (i <= dd) wd++; }
    }
    var k = y + '-' + String(mo).padStart(2, '0'), ov = {};
    try { ov = JSON.parse(localStorage.getItem('wd_override_v1') || '{}') || {}; } catch (e) {}
    var dim = Number(ov[k]) > 0 ? Number(ov[k]) : ((y === 2026 && mo === 12) ? 22 : ma);
    return { day: Math.max(1, Math.min(wd, dim)), dim: dim };
  }

  function apply() {
    var d = monthInfo();
    var labels = document.querySelectorAll('span.ta-ta i');
    for (var i = 0; i < labels.length; i++) {
      var el = labels[i];
      var t = (el.textContent || '').trim();
      if (t !== 'توقع آخر الشهر' && t !== 'Month-end projection' && t !== 'Month-end proj.') continue;
      if (el.style.whiteSpace !== 'nowrap') el.style.whiteSpace = 'nowrap';

      // 1) سطر الأساس تحت الرقم مباشرة (جوه عمود القيمة)
      var tc = null;
      try { tc = el.closest('span.ta-tc'); } catch (e) { tc = null; }
      if (tc && !tc.querySelector('[' + BASIS + ']')) {
        var line = document.createElement('span');
        line.setAttribute(BASIS, '1');
        line.style.cssText = 'display:block;font-size:10px;line-height:1.35;opacity:.72;font-weight:400;margin-top:2px;white-space:nowrap';
        line.textContent = isEn() ? ('day ' + d.day + ' of ' + d.dim) : ('يوم ' + d.day + ' من ' + d.dim);
        tc.appendChild(line);
      }

      // 1ب) صف الأعمدة يبدأ من فوق: الرقمين على سطر واحد، والأساس تحت رقم التوقع بالظبط
      try {
        var row = tc && tc.parentNode;
        if (row && row.classList && row.classList.contains('ta-ta')) {
          row.setAttribute('data-proj-row', '1');
          row.style.alignItems = 'flex-start';
        }
      } catch (e) {}

      // 2) تحذير الدقة: سطر لوحده تحت بلوك «الفريق كله»
      if (d.day < 5) {
        var block = null;
        try { block = el.closest('p'); } catch (e) { block = null; }
        var host = block ? block.parentNode : null;
        var isWholeTeam = host && /الفريق كله|Whole team/.test(host.textContent || '');
        if (host && isWholeTeam && !host.querySelector('[' + WARN + ']')) {
          var w = document.createElement('p');
          w.setAttribute(WARN, '1');
          w.className = 'ta-sub';
          w.style.cssText = 'display:block;font-size:11px;line-height:1.6;opacity:.7;margin:12px 0 8px;padding-top:8px;border-top:1px solid rgba(15,30,63,.08)';
          w.textContent = T('التوقع مش دقيق قبل 5 أيام شغل', 'Projection is unreliable before 5 working days');
          host.appendChild(w);
        }
      }
    }
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () { scheduled = false; try { apply(); } catch (e) {} }, 150);
  }
  function start() {
    try { apply(); } catch (e) {}
    try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) {}
    setInterval(function () { try { apply(); } catch (e) {} }, 900);
    document.addEventListener('click', function () { setTimeout(schedule, 80); }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
