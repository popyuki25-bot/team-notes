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
