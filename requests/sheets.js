/* sheets.js — uploaded sheets list, per-file delete */
(function () {
  'use strict';
  var A = window.APP;

  function t(ar, en) { return A.S.lang === 'ar' ? ar : en; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function when(ts) {
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' · ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  window.renderSheets = function () {
    A.S.crumb = A.T('sheetsTitle');
    var ups = (A.S.uploads || []).slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    var linked = 0;
    (A.S.rows || []).forEach(function (r) { if (r.up) linked++; });
    var loose = (A.S.rows || []).length - linked;
    var head = '<div class="sec" style="margin-top:0"><h2>' + A.T('sheetsTitle') + '</h2><span class="hint">' +
      A.fmt(ups.length) + ' ' + A.T('sheetFile') + '</span></div>';

    if (!ups.length) {
      return '<div class="col">' + head + '<div class="empty">' +
        t('مفيش شيتات مرفوعة لسه. ارفع شيت الفريق من تاب «رفع ملف».', 'No sheets uploaded yet. Use the Upload tab.') +
        '</div>' + (loose ? '<div class="note" style="margin-top:10px">' +
          t('صفوف مضافة يدويًا أو قبل الخاصية دي: ', 'Rows added by hand or before this feature: ') + A.fmt(loose) + '</div>' : '') + '</div>';
    }

    var rows = ups.map(function (u) {
      var ds = (u.dates || []);
      var dstr = ds.slice(0, 2).join(' · ') + (ds.length > 2 ? ' +' + (ds.length - 2) : '');
      return '<div class="sheetrow">' +
        '<div class="shmain">' +
        '<div class="shname">' + A.esc(u.file || '—') + '</div>' +
        '<div class="shmeta">' +
        '<span class="badge team">' + A.esc(u.team || '—') + '</span>' +
        '<span class="badge">' + A.fmt(u.rows || 0) + ' ' + A.T('sheetRows') + '</span>' +
        '<span class="badge">' + A.fmt(u.n || 0) + ' ' + A.T('requests') + '</span>' +
        (dstr ? '<span class="badge">' + A.esc(dstr) + '</span>' : '') +
        '<span class="badge">' + when(u.at) + '</span>' +
        '</div></div>' +
        '<button class="del" data-del="' + A.esc(u.id) + '" aria-label="' + A.T('delSheet') + '">✕</button>' +
        '</div>';
    }).join('');

    return '<div class="col">' + head + '<div class="list">' + rows + '</div>' +
      (loose ? '<div class="note" style="margin-top:10px">' +
        t('صفوف مضافة يدويًا أو قبل الخاصية دي: ', 'Rows added by hand or before this feature: ') +
        A.fmt(loose) + ' — ' + t('مش مربوطة بشيت، ومسحها من الإعدادات.', 'not tied to a sheet; clear them from Settings.') + '</div>' : '') +
      '</div>';
  };

  var prev = window.afterRender;
  window.afterRender = function () {
    if (A.S.view === 'sheets') {
      var ds = document.querySelectorAll('[data-del]');
      for (var i = 0; i < ds.length; i++) {
        ds[i].onclick = function () {
          var id = this.getAttribute('data-del');
          if (!confirm(A.T('confirmDelSheet'))) return;
          A.S.rows = A.S.rows.filter(function (r) { return r.up !== id; });
          A.S.uploads = (A.S.uploads || []).filter(function (u) { return u.id !== id; });
          A.save(); A.render(); A.toast(A.T('cleared'));
        };
      }
      return;
    }
    if (prev) prev();
  };
})();
