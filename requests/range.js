/* range.js — totals from a start date to an end date (default: from the 1st of the month to the last saved day) */
(function () {
  'use strict';
  var A = window.APP;
  function t(ar, en) { return A.S.lang === 'ar' ? ar : en; }
  function esc(s) { return A.esc(s); }
  function match(r) { return window.FILTERS ? window.FILTERS.matchRow(r) : true; }
  function rowsIn(a, b) {
    return (A.S.rows || []).filter(function (r) { return r.d && r.d >= a && r.d <= b && match(r); });
  }
  function dayList(a, b) {
    var out = [], d = a, guard = 0;
    while (d <= b && guard++ < 400) { out.push(d); d = A.addDays(d, 1); }
    return out;
  }
  function sum(rows) {
    var o = { n: 0, store: 0, visit: 0, sis: 0, other: 0 };
    rows.forEach(function (r) {
      var k = A.srcOf(r), v = A.num(r.n);
      o.n += v;
      if (k === 'store' || k === 'visit' || k === 'sis') o[k] += v; else o.other += v;
    });
    return o;
  }
  function colorFor(share) { return share > 70 ? 'var(--red)' : share >= 45 ? 'var(--warn)' : 'var(--ok)'; }

  function dataDates() {
    var seen = {};
    (A.S.rows || []).forEach(function (r) { if (r.d) seen[r.d] = 1; });
    return Object.keys(seen).sort();
  }
  function defaults() {
    var S = A.S, ds = dataDates();
    var last = ds.length ? ds[ds.length - 1] : S.date;
    if (!S.to) S.to = last;
    if (!S.from) {
      var m = String(S.to).slice(0, 7), first = '';
      ds.forEach(function (d) { if (!first && d.slice(0, 7) === m) first = d; });
      S.from = first || (m + '-01');
    }
    if (S.from > S.to) { var x = S.from; S.from = S.to; S.to = x; }
  }

  function toggle() {
    var S = A.S, ar = S.lang === 'ar';
    function b(k, label) {
      var on = (S.dmode || 'day') === k;
      return '<button data-dmode="' + k + '" style="flex:1;border:0;border-radius:9px;padding:7px 10px;' +
        'font-size:12px;font-weight:800;' + (on
          ? 'background:var(--navybar);color:#fff'
          : 'background:transparent;color:var(--muted)') + '">' + esc(label) + '</button>';
    }
    return '<div style="display:flex;gap:4px;background:var(--surface3);border-radius:11px;padding:3px;margin:0 0 10px">' +
      b('day', ar ? 'يوم واحد' : 'One day') + b('range', ar ? 'من — إلى' : 'From — to') + '</div>';
  }

  function render() {
    var S = A.S, ar = S.lang === 'ar';
    defaults();
    var a = S.from, b = S.to;
    var rows = rowsIn(a, b);
    var tot = sum(rows);
    var days = dayList(a, b);
    var perDay = {}, emps = {}, empOrder = [];
    rows.forEach(function (r) {
      perDay[r.d] = (perDay[r.d] || 0) + A.num(r.n);
      var k = A.empKey(r);
      if (!emps[k]) { emps[k] = { k: k, name: r.emp || '—', store: 0, visit: 0, sis: 0, other: 0, n: 0 }; empOrder.push(k); }
      var o = emps[k], v = A.num(r.n), src = A.srcOf(r);
      o.n += v;
      if (src === 'store' || src === 'visit' || src === 'sis') o[src] += v; else o.other += v;
    });
    var empList = empOrder.map(function (k) { return emps[k]; }).sort(function (x, y) { return y.n - x.n; });
    var daysWith = days.filter(function (d) { return perDay[d]; });
    var daysEmpty = days.filter(function (d) { return !perDay[d]; });
    var outside = dataDates().filter(function (d) { return d < a || d > b; });

    function card(cls, icon, label, val, sub) {
      return '<div class="card6 ' + cls + '"><span class="ic">' + icon + '</span><span class="tx">' +
        '<span class="lbl">' + esc(label) + '</span><span class="val num">' + esc(val) + '</span>' +
        (sub ? '<span class="lbl" style="text-transform:none;letter-spacing:0;font-size:9.5px">' + esc(sub) + '</span>' : '') +
        '</span></div>';
    }
    var IC = {
      req: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"><path d="M4.5 6.5h15M4.5 12h15M4.5 17.5h9.5"/></svg>',
      store: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 8.5h15l-1.1 10.3a2 2 0 0 1-2 1.7H7.6a2 2 0 0 1-2-1.7L4.5 8.5Z"/><path d="M9 8.5V6.6a3 3 0 0 1 6 0v1.9"/></svg>',
      visit: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"><circle cx="13.5" cy="4.6" r="2.1"/><path d="M14 9.5 10 12l1.4 4.2M14 9.5l3.4 2.4 1.4 3.1M11.4 16.2 10 21M17.6 15.6 19.4 21"/></svg>',
      sis: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"><rect x="7.5" y="3" width="9" height="18" rx="2.6"/><path d="M11 18.2h2"/></svg>',
      emp: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.6 3.1-5.6 7-5.6s7 2 7 5.6"/></svg>',
      day: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"><rect x="3.8" y="5" width="16.4" height="15" rx="2.2"/><path d="M8 3v4M16 3v4M3.8 10.5h16.4"/></svg>'
    };
    var cards = '<div class="cards6 n6">' +
      card('c-req', IC.req, t('الطلبات', 'Requests'), A.fmt(tot.n), '') +
      card('c-store', IC.store, t('ستور', 'Store'), A.fmt(tot.store), '') +
      card('c-vis', IC.visit, t('أوت دور', 'Outdoor'), A.fmt(tot.visit), '') +
      card('c-sis', IC.sis, 'SIS', A.fmt(tot.sis), '') +
      card('c-emp', IC.emp, t('موظفين', 'Employees'), A.fmt(empList.length), '') +
      card('c-day', IC.day, t('أيام فيها بيانات', 'Days with data'), A.fmt(daysWith.length) + ' / ' + A.fmt(days.length), '') +
      '</div>';

    var split = '';
    if (tot.n) {
      var parts = [['store', A.T('colStore'), 'var(--ok)', tot.store], ['visit', A.T('colVisit'), '#2F6FED', tot.visit],
        ['sis', A.T('colSis'), 'var(--red)', tot.sis]];
      split = '<div class="card" style="padding:11px 12px;margin-bottom:10px">' +
        '<div style="display:flex;height:9px;border-radius:99px;overflow:hidden;background:var(--surface3)">' +
        parts.map(function (p) {
          var w = Math.round((p[3] / tot.n) * 100);
          return w > 0 ? '<i style="width:' + w + '%;background:' + p[2] + '"></i>' : '';
        }).join('') + '</div>' +
        '<div style="display:flex;gap:12px;justify-content:flex-start;margin-top:7px;font-size:11px;font-weight:800;color:var(--muted)">' +
        parts.map(function (p) {
          return '<span><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:' + p[2] +
            ';margin-inline-end:4px"></i>' + esc(p[1]) + ' <b class="num" style="color:var(--head)">' + A.fmt(p[3]) +
            '</b> · ' + Math.round((p[3] / tot.n) * 100) + '%</span>';
        }).join('') + '</div></div>';
    }

    var dayRows = daysWith.map(function (d) {
      var n = perDay[d] || 0;
      var s = sum(rowsIn(d, d));
      return '<div class="rowline" style="align-items:flex-start">' +
        '<span><span style="display:block;font-size:12.5px;font-weight:800;color:var(--head)">' + esc(A.fmtDay(d)) + '</span>' +
        (n ? '<span style="display:block;font-size:11px;color:var(--muted)">' + t('ستور ', 'store ') + A.fmt(s.store) +
          ' · ' + t('أوت دور ', 'outdoor ') + A.fmt(s.visit) + ' · SIS ' + A.fmt(s.sis) + '</span>'
          : '<span style="display:block;font-size:11px;color:var(--warn);font-weight:800">' +
            t('مفيش بيانات محفوظة لليوم ده', 'no saved data for this day') + '</span>') + '</span>' +
        '<b class="num" style="font-size:16px;color:' + (n ? 'var(--head)' : 'var(--muted)') + '">' + A.fmt(n) + '</b></div>';
    }).join('');

    var empRows = empList.map(function (e) {
      var share = e.n ? Math.round((e.store / e.n) * 100) : 0;
      var c = colorFor(share);
      return '<div class="rowline" style="align-items:flex-start;gap:10px">' +
        '<span style="min-width:0;flex:1">' +
        '<span dir="auto" style="display:block;font-size:13px;font-weight:800;color:var(--head);white-space:normal;overflow-wrap:anywhere;line-height:1.35">' + esc(e.name) + '</span>' +
        '<span style="display:block;font-size:11px;color:var(--muted)">' + t('ستور ', 'store ') + A.fmt(e.store) +
        ' · ' + t('أوت دور ', 'outdoor ') + A.fmt(e.visit) + ' · SIS ' + A.fmt(e.sis) + '</span>' +
        '<span style="display:block;height:5px;border-radius:99px;background:var(--surface3);margin-top:5px;overflow:hidden">' +
        '<i style="display:block;height:100%;width:' + (e.n && tot.n ? Math.round((e.n / tot.n) * 100) : 0) + '%;background:' + c + '"></i></span>' +
        '</span>' +
        '<span class="num" style="font-size:20px;font-weight:900;color:var(--head)">' + A.fmt(e.n) + '</span>' +
        '<span class="pill" style="background:color-mix(in srgb,' + c + ' 18%,transparent);color:' + c + ';font-size:11px">' + share + '%</span>' +
        '</div>';
    }).join('');

    var notes = '';
    if (daysEmpty.length) {
      var head = daysEmpty.slice(0, 3).map(function (d) { return esc(A.fmtDay(d)); }).join(' · ');
      notes += '<div class="errbox" style="margin-bottom:10px;font-size:11.5px">' +
        t('في ', 'There are ') + A.fmt(daysEmpty.length) + t(' يوم جوه المدى من غير بيانات محفوظة', ' days inside the range with no saved data') +
        ' (' + head + (daysEmpty.length > 3 ? ' …' : '') + ')' +
        t(' — الإجمالي فوق محسوب على الأيام اللي فيها بيانات بس.', ' — the total above counts only the days that have data.') + '</div>';
    }
    if (outside.length) {
      notes += '<div class="hintline" style="margin-bottom:10px">' +
        t('فيه أيام فيها بيانات برّه المدى: ', 'Days with data outside the range: ') +
        outside.slice(0, 6).map(function (d) { return esc(A.fmtDay(d)); }).join(' · ') +
        (outside.length > 6 ? ' +' + (outside.length - 6) : '') + '</div>';
    }

    return '<div class="rtitle"><i class="ln l"></i><h1>' +
      esc(t('إجمالي الفترة', 'Period total')) + '</h1><i class="ln r"></i></div>' +
      toggle() +
      '<div class="daterow" style="gap:8px;flex-wrap:wrap">' +
      '<label style="display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:800;color:var(--muted)">' +
      esc(t('من', 'From')) + '<input type="date" id="fFrom" value="' + esc(a) + '" style="font-size:12px;padding:5px 7px;' +
      'border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--head)"></label>' +
      '<label style="display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:800;color:var(--muted)">' +
      esc(t('إلى', 'To')) + '<input type="date" id="fTo" value="' + esc(b) + '" style="font-size:12px;padding:5px 7px;' +
      'border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--head)"></label>' +
      '</div>' +
      '<div class="daterow" style="padding-top:0"><span class="dlbl">' + esc(A.fmtDay(a) + ' — ' + A.fmtDay(b)) +
      '</span><span class="dwho">' + esc(window.FILTERS ? window.FILTERS.who() : '') + '</span></div>' +
      (window.FILTERS ? window.FILTERS.render() : '') +
      notes + cards + split +
      '<div class="card" style="padding:11px 13px;margin-bottom:10px">' +
      '<div class="secline"><b>' + esc(t('اليوم بيوم', 'Day by day')) + '</b><span>' + esc(t('عدد الطلبات', 'requests')) + '</span></div>' +
      dayRows + '</div>' +
      '<div class="card" style="padding:11px 13px">' +
      '<div class="secline"><b>' + esc(t('إجمالي كل موظف في الفترة', 'Each employee over the period')) + '</b>' +
      '<span>' + esc(t('إجمالي + نسبة الستور', 'total + store share')) + '</span></div>' +
      (empRows || '<div class="empty">' + esc(t('مفيش بيانات مطابقة.', 'No rows match.')) + '</div>') +
      '</div>';
  }

  window.renderRange = render;
})();
