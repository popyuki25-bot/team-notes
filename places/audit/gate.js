/* قفل الصفحة برمز PIN — تخزين محلي على الجهاز بس (PBKDF2-SHA256 + salt) */
(function () {
  'use strict';
  var KEY = 'aman-audit-pin';
  var TRY = 'aman-audit-try';
  var ITER = 150000;
  var MAX_TRIES = 5;
  var LOCK_MS = 60000;

  var $ = function (id) { return document.getElementById(id); };
  var gate = $('gate'), app = $('app');
  var setupForm = $('setupForm'), unlockForm = $('unlockForm');
  var msg = $('gateMsg');

  function b64(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s);
  }
  function randSalt() {
    var a = new Uint8Array(16);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return b64(a.buffer);
  }
  function hash(pin, salt) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(pin), { name: 'PBKDF2' }, false, ['deriveBits'])
      .then(function (k) {
        return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: ITER, hash: 'SHA-256' }, k, 256);
      })
      .then(b64);
  }
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { }
  }
  function drop(key) {
    try { localStorage.removeItem(key); } catch (e) { }
  }

  function show(el, on) { el.hidden = !on; }
  function say(text, ok) {
    msg.textContent = text || '';
    msg.className = 'gate-msg' + (ok ? ' ok' : '');
  }

  var rec = read(KEY);
  var tries = read(TRY) || { n: 0, until: 0 };
  function T(ar, en) { return window.I18N ? I18N.t(ar, en) : ar; }
  var timer = null;

  function lockLeft() { return Math.max(0, (tries.until || 0) - Date.now()); }

  function renderLock() {
    tries = read(TRY) || { n: 0, until: 0 };
    var left = lockLeft();
    if (left > 0) {
      $('openBtn').disabled = true;
      $('pin3').disabled = true;
      say(T('الرمز غلط ' + MAX_TRIES + ' مرات. جرّب تاني بعد ' + Math.ceil(left / 1000) + ' ثانية.',
        'Wrong PIN ' + MAX_TRIES + ' times. Try again in ' + Math.ceil(left / 1000) + ' seconds.'));
      clearInterval(timer);
      timer = setInterval(function () {
        var l = lockLeft();
        if (l <= 0) {
          clearInterval(timer);
          $('openBtn').disabled = false;
          $('pin3').disabled = false;
          $('pin3').focus();
          say('');
        } else {
          say(T('الرمز غلط ' + MAX_TRIES + ' مرات. جرّب تاني بعد ' + Math.ceil(l / 1000) + ' ثانية.',
            'Wrong PIN ' + MAX_TRIES + ' times. Try again in ' + Math.ceil(l / 1000) + ' seconds.'));
        }
      }, 500);
    } else {
      $('openBtn').disabled = false;
      $('pin3').disabled = false;
    }
  }

  function mode() {
    rec = read(KEY);
    if (rec && rec.hash) {
      $('gateTitle').textContent = T('ادخل الرمز', 'Enter PIN');
      $('gateSub').textContent = T('الصفحة دي محمية برمز على الجهاز ده.', 'This page is protected by a PIN on this device.');
      show(setupForm, false); show(unlockForm, true);
      renderLock();
      setTimeout(function () { if (!$('pin3').disabled) $('pin3').focus(); }, 120);
    } else {
      $('gateTitle').textContent = T('إعداد رمز الدخول', 'Set your PIN');
      $('gateSub').textContent = T('اختار رمز من 4 إلى 8 أرقام. الرمز بيتخزن مشفّر على الجهاز ده بس.', 'Choose a 4 to 8 digit PIN. It is stored hashed on this device only.');
      show(setupForm, true); show(unlockForm, false);
      say('');
      setTimeout(function () { $('pin1').focus(); }, 120);
    }
  }

  function open() {
    show(gate, false);
    app.hidden = false;
    window.scrollTo(0, 0);
  }

  function digits(el) { return (el.value || '').replace(/\D/g, ''); }

  $('createBtn').addEventListener('click', function () {
    var p1 = digits($('pin1')), p2 = digits($('pin2'));
    if (p1.length < 4 || p1.length > 8) return say(T('الرمز لازم يكون من 4 إلى 8 أرقام.', 'The PIN must be 4 to 8 digits.'));
    if (p1 !== p2) return say(T('الرمزين مش زي بعض.', 'The two PINs do not match.'));
    var salt = randSalt();
    $('createBtn').disabled = true;
    hash(p1, salt).then(function (h) {
      write(KEY, { salt: salt, hash: h, iter: ITER, at: new Date().toISOString() });
      write(TRY, { n: 0, until: 0 });
      $('pin1').value = ''; $('pin2').value = '';
      $('createBtn').disabled = false;
      say(T('تم حفظ الرمز.', 'PIN saved.'), true);
      open();
    }).catch(function () {
      $('createBtn').disabled = false;
      say(T('تعذر حفظ الرمز على الجهاز ده.', 'Could not save the PIN on this device.'));
    });
  });

  $('openBtn').addEventListener('click', attempt);
  $('pin3').addEventListener('keydown', function (e) { if (e.key === 'Enter') attempt(); });

  function attempt() {
    if (lockLeft() > 0) return renderLock();
    var p = digits($('pin3'));
    if (p.length < 4) return say(T('ادخل الرمز كامل.', 'Enter the full PIN.'));
    var r = read(KEY);
    if (!r || !r.hash) return mode();
    $('openBtn').disabled = true;
    hash(p, r.salt).then(function (h) {
      $('openBtn').disabled = false;
      if (h === r.hash) {
        write(TRY, { n: 0, until: 0 });
        $('pin3').value = '';
        open();
      } else {
        var n = (read(TRY) || { n: 0 }).n + 1;
        if (n >= MAX_TRIES) {
          write(TRY, { n: 0, until: Date.now() + LOCK_MS });
          tries = read(TRY) || { n: 0, until: 0 };
          $('pin3').value = '';
          renderLock();
        } else {
          write(TRY, { n: n, until: 0 });
          $('pin3').value = '';
          say(T('الرمز غلط. باقي ' + (MAX_TRIES - n) + ' محاولة.', 'Wrong PIN. ' + (MAX_TRIES - n) + ' tries left.'));
          $('pin3').focus();
        }
      }
    }).catch(function () {
      $('openBtn').disabled = false;
      say(T('تعذر التحقق من الرمز.', 'Could not verify the PIN.'));
    });
  }

  $('forgotBtn').addEventListener('click', function () {
    if (!window.confirm(T('هيتشال الرمز المحفوظ وترجع لإعداد رمز جديد. تكمل؟', 'The saved PIN will be removed and you will set a new one. Continue?'))) return;
    drop(KEY); drop(TRY);
    $('pin1').value = ''; $('pin2').value = '';
    mode();
  });

  [['pin1', 'pin2'], ['pin2', 'createBtn'], ['pin3', null]].forEach(function (pair) {
    var el = $(pair[0]);
    el.addEventListener('input', function () { el.value = digits(el); say(''); });
    if (pair[1]) el.addEventListener('keydown', function (e) { if (e.key === 'Enter') $(pair[1]).focus(); });
  });

  var gl = document.getElementById('gateLang');
  if (gl) {
    gl.addEventListener('click', function () { if (window.I18N) I18N.set(I18N.lang === 'en' ? 'ar' : 'en'); });
  }
  document.addEventListener('aman-lang', function () {
    if (gl) gl.textContent = (window.I18N && I18N.lang === 'en') ? 'عربي' : 'English';
    if (!app.hidden) return;
    mode();
  });
  if (gl) gl.textContent = (window.I18N && I18N.lang === 'en') ? 'عربي' : 'English';

  mode();
})();
