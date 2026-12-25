/* detect.js — decides which dashboard a sheet belongs to.
   Rule: the file name wins, the column headers are the fallback (so a renamed file still lands right). */
(function () {
  'use strict';

  /* reserved file names — agree these once, then a file with that name opens the matching dashboard */
  var TYPES = {
    requests: {
      ar: 'الطلبات', en: 'Requests', key: 'requests', dir: 'requests',
      re: /request|requests|طلبات|طلبي|اوردر|أوردر|order/i
    },
    kpi: {
      ar: 'KPI', en: 'KPI', key: 'kpi', dir: 'kpi',
      re: /kpi|daily[-_ ]?target|dailytarget|targets?|تارجت|هدف|اهداف|أهداف|اداء|أداء|achievement/i
    },
    visits: {
      ar: 'الزيارات', en: 'Visits', key: 'visits', dir: 'visits',
      re: /visit|visits|زيار|فيزيت/i
    }
  };

  var H = {
    time: ['الوقت', 'وقت', 'الساعة', 'time', 'hour', 'timestamp'],
    reqno: ['رقم الطلب', 'كود الطلب', 'request no', 'request number', 'request id', 'order no', 'order number', 'order id', 'req no', 'reqno'],
    src: ['النوع', 'نوع', 'نوع الطلب', 'type', 'source', 'المصدر'],
    target: ['daily target', 'dailytarget', 'target', 'targets', 'الهدف', 'هدف', 'التارجت', 'تارجت', 'الهدف اليومي', 'هدف يومي'],
    ach: ['achievement', 'achieved', 'المحقق', 'المنجز', 'actual', 'الفعلي', 'achievement qty'],
    pct: ['%', 'النسبة', 'نسبة', 'نسبة التحقيق', 'achievement %', '% achievement', 'pct', 'percent', 'percentage'],
    trx: ['trx', 'transactions', 'عدد العمليات', 'العمليات', 'تركس', 'عدد التركس', 'trx count'],
    visit: ['visit', 'visits', 'الزيارة', 'الزيارات', 'عدد الزيارات', 'عدد الزيارة', 'فيزيت', 'عدد الفيزيت'],
    customer: ['customer', 'customer name', 'العميل', 'اسم العميل', 'client', 'account', 'الفرع', 'اسم الفرع', 'branch', 'branch name']
  };

  function nh(s) {
    return String(s === null || s === undefined ? '' : s).toLowerCase()
      .replace(/[\s_\-.:()\/]+/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  }

  function colIndex(headers, concept) {
    var list = (H[concept] || []).map(nh);
    for (var i = 0; i < headers.length; i++) {
      var raw = String(headers[i] === null || headers[i] === undefined ? '' : headers[i]).trim().toLowerCase();
      if (concept === 'pct' && raw.indexOf('%') >= 0) return i;
      var n = nh(raw);
      if (!n) continue;
      for (var j = 0; j < list.length; j++) {
        var a = list[j];
        if (!a) continue;
        if (n === a || n.indexOf(a) >= 0) return i;
      }
    }
    return -1;
  }

  function fromName(name) {
    var base = String(name || '').replace(/^.*[\\\/]/, '').replace(/\.[a-z0-9]{1,5}$/i, '');
    for (var k in TYPES) {
      if (Object.prototype.hasOwnProperty.call(TYPES, k) && TYPES[k].re.test(base)) return k;
    }
    return '';
  }

  function fromHeaders(headers) {
    headers = headers || [];
    var hit = {}, i;
    ['time', 'reqno', 'src', 'target', 'ach', 'pct', 'trx', 'visit', 'customer'].forEach(function (c) {
      i = colIndex(headers, c);
      hit[c] = i;
    });
    var sc = { requests: 0, kpi: 0, visits: 0 };
    if (hit.time >= 0) sc.requests += 2;
    if (hit.reqno >= 0) sc.requests += 3;
    if (hit.src >= 0) sc.requests += 2;
    if (hit.target >= 0) sc.kpi += 3;
    if (hit.ach >= 0) sc.kpi += 3;
    if (hit.pct >= 0) sc.kpi += 1;
    if (hit.trx >= 0) sc.kpi += 2;
    if (hit.visit >= 0) sc.visits += 2;
    if (hit.customer >= 0) sc.visits += 2;
    var best = '', bv = 0;
    Object.keys(sc).forEach(function (k) { if (sc[k] > bv) { bv = sc[k]; best = k; } });
    return { type: bv >= 2 ? best : '', score: bv, cols: hit };
  }

  function detect(name, headers) {
    var h = fromHeaders(headers || []);
    var byName = fromName(name);
    if (byName) return { type: byName, by: 'name', cols: h.cols, headerType: h.type, score: h.score };
    if (h.type) return { type: h.type, by: 'headers', cols: h.cols, headerType: h.type, score: h.score };
    return { type: '', by: 'none', cols: h.cols, headerType: '', score: 0 };
  }

  function info(type) { return TYPES[type] || null; }
  function label(type, lang) {
    var T = TYPES[type];
    if (!T) return lang === 'en' ? 'Unknown' : 'غير معروف';
    return lang === 'en' ? T.en : T.ar;
  }
  /* the file names we agree on, for the settings/upload screen */
  var PATTERNS = {
    requests: ['requests-2026-12-24.xlsx', 'aman-requests-….xlsx', 'طلبات-….xlsx'],
    kpi: ['kpi-2026-12.xlsx', 'daily-target-….xlsx', 'تارجت-….xlsx'],
    visits: ['visits-2026-12.xlsx', 'زيارات-….xlsx']
  };

  window.DET = {
    detect: detect, fromName: fromName, fromHeaders: fromHeaders, colIndex: colIndex,
    info: info, label: label, types: TYPES, patterns: PATTERNS, nh: nh
  };
})();
