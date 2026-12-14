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
