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

/* أيام عمل الشهر — من التقويم (الجمعة والسبت أجازة)، ديسمبر 2026 مثبّت 22،
   وأي شهر تقدر تحدد رقمه بإيدك. بيخزّن في wd_override_v1 ويقرأه app.js. */
(function () {
  'use strict';
  var KEY = 'wd_override_v1';
  function readOvr() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function writeOvr(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function keyOf(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function calDays(y, m) { // m 0-based
    var last = new Date(y, m + 1, 0).getDate(), c = 0;
    for (var i = 1; i <= last; i++) { var w = new Date(y, m, i).getDay(); if (w !== 5 && w !== 6) c++; }
    return c;
  }
  function effective(y, m) {
    var k = y + '-' + String(m + 1).padStart(2, '0'), o = readOvr();
    if (Number(o[k]) > 0) return { n: Number(o[k]), src: 'manual' };
    if (y === 2026 && m === 11) return { n: 22, src: 'fixed' };
    return { n: calDays(y, m), src: 'calendar' };
  }
  function build() {
    if (document.getElementById('wdPanel')) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'wdBtn'; btn.textContent = 'أيام الشهر';
    btn.style.cssText = 'position:fixed;left:10px;bottom:14px;z-index:99998;background:#0f1e3f;color:#e8eefc;border:1px solid #2b4a8a;border-radius:999px;padding:8px 12px;font:700 12px system-ui;box-shadow:0 6px 18px rgba(0,0,0,.35);cursor:pointer';
    var p = document.createElement('div');
    p.id = 'wdPanel';
    p.style.cssText = 'display:none;position:fixed;left:10px;bottom:56px;z-index:99999;width:280px;background:#0f1e3f;color:#e8eefc;border:1px solid #2b4a8a;border-radius:14px;padding:12px;font:13px/1.7 system-ui;box-shadow:0 10px 30px rgba(0,0,0,.45);direction:rtl';
    document.body.appendChild(btn); document.body.appendChild(p);
    btn.onclick = function () { p.style.display = p.style.display === 'none' ? 'block' : 'none'; if (p.style.display === 'block') draw(p); };
  }
  function draw(p) {
    var now = new Date(), y = now.getFullYear(), m = now.getMonth();
    var e = effective(y, m), jan = effective(2027, 0), dec = effective(2026, 11);
    p.innerHTML =
      '<div style="font-weight:800;margin-bottom:6px">أيام عمل الشهر</div>' +
      '<div>' + y + '-' + String(m + 1).padStart(2, '0') + ' · من التقويم ' + calDays(y, m) + ' · المستخدم ' + e.n +
      ' <span style="opacity:.7">(' + (e.src === 'manual' ? 'مكتوب بإيدك' : e.src === 'fixed' ? 'مثبّت' : 'تقويم') + ')</span></div>' +
      '<div style="opacity:.8;margin-top:4px">ديسمبر 2026: ' + dec.n + ' (التقويم ' + calDays(2026, 11) + ') · يناير 2027: ' + jan.n + ' يوم</div>' +
      '<div style="display:flex;gap:6px;margin-top:8px;align-items:center">' +
      '<input id="wdIn" type="number" min="1" max="31" value="' + e.n + '" style="width:64px;padding:4px;border-radius:8px;border:1px solid #2b4a8a;background:#0b1730;color:#e8eefc">' +
      '<button id="wdSave" type="button" style="padding:5px 10px;border-radius:8px;border:1px solid #2b4a8a;background:#1b3a6b;color:#e8eefc;font-weight:700">حفظ</button>' +
      '<button id="wdReset" type="button" style="padding:5px 10px;border-radius:8px;border:1px solid #6b4a1b;background:#3b2a0b;color:#f6e2c0;font-weight:700">رجوع للتقويم</button>' +
      '</div>' +
      '<div style="opacity:.7;margin-top:6px;font-size:11px">التوقع = النسبة × أيام الشهر ÷ الأيام المنقضية</div>';
    p.querySelector('#wdSave').onclick = function () {
      var v = Math.max(1, Math.min(31, Number(p.querySelector('#wdIn').value) || 0));
      if (!v) return; var o = readOvr(); o[keyOf(new Date())] = v; writeOvr(o); location.reload();
    };
    p.querySelector('#wdReset').onclick = function () {
      var o = readOvr(); delete o[keyOf(new Date())]; writeOvr(o); location.reload();
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
