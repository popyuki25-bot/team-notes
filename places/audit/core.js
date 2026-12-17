/* Aman Outdoor — تحليل شيت الزيارات والحضور. منطق خالص بدون DOM. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Core = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9', '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };

  function west(s) {
    return String(s == null ? '' : s).replace(/[٠-٩۰-۹]/g, function (d) { return AR_DIGITS[d] || d; });
  }
  function clean(s) {
    return west(s).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- توحيد النصوص العربية للمطابقة ---------- */
  function normText(s) {
    s = clean(s).toLowerCase();
    s = s.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
    s = s.replace(/[أإآٱ]/g, 'ا').replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه').replace(/[ئؤ]/g, 'ء');
    s = s.replace(/[^\p{L}\p{N}\s]/gu, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }
  var STOP = { 'فرع': 1, 'مكتب': 1, 'مدرسه': 1, 'شركه': 1, 'مؤسسه': 1, 'معهد': 1, 'ال': 1, 'و': 1, 'فى': 1, 'في': 1, 'على': 1, 'مركز': 1, 'قسم': 1, 'مدينه': 1, 'حي': 1 };
  function toks(s) {
    return normText(s).split(' ').filter(function (t) { return t.length > 1 && !STOP[t]; });
  }

  /* ---------- قراءة الخلايا ---------- */
  var EXCEL_EPOCH = Date.UTC(1899, 11, 30);

  function parseDateCell(v) {
    if (v == null || v === '') return null;
    if (v instanceof Date && !isNaN(v)) return v.getFullYear() + '-' + pad(v.getMonth() + 1) + '-' + pad(v.getDate());
    if (typeof v === 'number' && isFinite(v)) {
      var ms = EXCEL_EPOCH + Math.round(v) * 86400000;
      var d = new Date(ms);
      return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
    }
    var s = clean(v);
    var m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/);
    if (m) return m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]);
    m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/);
    if (m) return m[3] + '-' + pad(+m[2]) + '-' + pad(+m[1]);
    return null;
  }

  function parseTimeCell(v) {
    if (v == null || v === '') return null;
    if (v instanceof Date && !isNaN(v)) return v.getHours() * 60 + v.getMinutes();
    if (typeof v === 'number' && isFinite(v)) {
      if (v >= 0 && v < 1) return Math.round(v * 1440) % 1440;
      if (v >= 1 && v < 100000) { var frac = v - Math.floor(v); if (frac > 0) return Math.round(frac * 1440) % 1440; }
      return null;
    }
    var s = clean(v);
    var ampm = /(ص|م|am|pm|صباح|مساء)/i.test(s);
    var m = s.match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    var h = +m[1], mi = +m[2];
    if (ampm && /(م|pm|مساء)/i.test(s) && h < 12) h += 12;
    if (ampm && /(ص|am|صباح)/i.test(s) && h === 12) h = 0;
    if (h > 23 || mi > 59) return null;
    return h * 60 + mi;
  }

  function parseDurationCell(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number' && isFinite(v)) {
      if (v >= 0 && v < 1) return Math.round(v * 1440);
      if (v >= 1 && v < 100000 && v !== Math.floor(v)) return Math.round((v - Math.floor(v)) * 1440);
      return null;
    }
    var s = clean(v);
    var m = s.match(/^(\d{1,3}):(\d{2})/);
    if (m) return (+m[1]) * 60 + (+m[2]);
    m = s.match(/(\d+)\s*(?:ساعة|ساعه|ساعات|h)/);
    if (m) {
      var mm = s.match(/(\d+)\s*(?:دقيقة|دقيقه|دقائق|m)\b/);
      return (+m[1]) * 60 + (mm ? +mm[1] : 0);
    }
    return null;
  }

  function fmtTime(min) {
    if (min == null || !isFinite(min)) return '';
    min = ((Math.round(min) % 1440) + 1440) % 1440;
    return pad(Math.floor(min / 60)) + ':' + pad(min % 60);
  }
  function fmtDuration(min) {
    if (min == null || !isFinite(min)) return '';
    min = Math.round(min);
    return pad(Math.floor(min / 60)) + ':' + pad(min % 60);
  }

  /* ---------- إحداثيات من رابط الخريطة ---------- */
  function parseCoord(text, href) {
    var cands = [text, href].filter(Boolean).map(clean);
    for (var i = 0; i < cands.length; i++) {
      var s = cands[i];
      if (!s) continue;
      var m = s.match(/[?&](?:q|query|ll|sll|center|daddr)=(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/i);
      if (m) return coord(+m[1], +m[2]);
      m = s.match(/@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/);
      if (m) return coord(+m[1], +m[2]);
      m = s.match(/!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/);
      if (m) return coord(+m[1], +m[2]);
      m = s.match(/^\s*(-?\d{1,3}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})\s*$/);
      if (m) return coord(+m[1], +m[2]);
    }
    return null;
    function coord(a, b) {
      if (a >= -90 && a <= 90 && b >= -180 && b <= 180 && !(a === 0 && b === 0)) return { lat: a, lon: b };
      return null;
    }
  }

  function haversine(lat1, lon1, lat2, lon2) {
    var R = 6371000, toR = Math.PI / 180;
    var dLat = (lat2 - lat1) * toR, dLon = (lon2 - lon1) * toR;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * toR) * Math.cos(lat2 * toR) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(a))));
  }

  /* ---------- فهرس الأماكن ---------- */
  function buildLocIndex(raw) {
    var list = (raw || []).map(function (e) {
      return { gov: e[0], name: e[1], lat: e[2], lon: e[3], unit: e[6] || '', tk: toks(e[1]), nt: normText(e[1]) };
    });
    var byGov = {};
    list.forEach(function (e) { (byGov[e.gov] = byGov[e.gov] || []).push(e); });
    return { list: list, byGov: byGov, size: list.length };
  }

  /* مطابقة اسم الجهة مع فهرس الأماكن داخل نفس المحافظة */
  function matchEntity(index, gov, entityName) {
    if (!index || !gov || !entityName) return { status: 'none', candidates: [] };
    var cand = index.byGov[gov] || index.byGov[String(gov).trim()] || [];
    if (!cand.length) return { status: 'none', candidates: [] };
    var t = toks(entityName), nt = normText(entityName);
    if (!t.length) return { status: 'none', candidates: [] };
    var tset = {}; t.forEach(function (x) { tset[x] = 1; });
    var scored = [];
    cand.forEach(function (e) {
      if (!e.tk.length) return;
      var score = 0;
      if (e.nt === nt) score = 1;
      else if (e.nt.indexOf(nt) === 0 || nt.indexOf(e.nt) === 0) score = 0.9;
      else {
        var inter = 0;
        e.tk.forEach(function (x) { if (tset[x]) inter++; });
        if (!inter) return;
        score = inter / Math.max(e.tk.length, t.length);
        if (score < 0.6) return;
      }
      scored.push({ name: e.name, lat: e.lat, lon: e.lon, unit: e.unit, score: score });
    });
    if (!scored.length) return { status: 'none', candidates: [] };
    scored.sort(function (a, b) { return b.score - a.score; });
    var top = scored[0];
    var close = scored.filter(function (s) { return s.score >= top.score - 0.1 && s.score >= 0.6; });
    var uniq = [];
    var seen = {};
    close.forEach(function (s) {
      var k = normText(s.name) + '|' + s.lat.toFixed(4) + ',' + s.lon.toFixed(4);
      if (!seen[k]) { seen[k] = 1; uniq.push(s); }
    });
    if (uniq.length > 1) return { status: 'ambiguous', candidates: uniq.slice(0, 4), best: top };
    return { status: 'matched', candidates: [top], best: top };
  }

  /* ---------- تحويل صفوف الشيت ---------- */
  var V_COLS = {
    name: ['اسم المندوب', 'المندوب', 'الموظف'],
    empId: ['رقم الموظف', 'كود الموظف', 'HRID'],
    region: ['المنطقة', 'منطقة'],
    date: ['التاريخ'],
    vtype: ['نوع الزيارة'],
    entity: ['الجهة'],
    gov: ['المحافظة'],
    status: ['حالة الزيارة'],
    onTime: ['الالتزام'],
    time: ['وقت الزيارة'],
    dist: ['بعد موقع الانتهاء (متر)', 'بعد موقع الانتهاء', 'المسافة'],
    map: ['رابط الخريطة', 'الخريطة', 'رابط الموقع']
  };
  var A_COLS = {
    name: ['اسم المندوب', 'المندوب', 'الموظف'],
    empId: ['رقم الموظف', 'كود الموظف', 'HRID'],
    region: ['المنطقة', 'منطقة'],
    date: ['التاريخ'],
    inT: ['وقت الحضور'],
    outT: ['وقت الانصراف'],
    dur: ['مدة اليوم']
  };

  function pick(row, keys) {
    for (var i = 0; i < keys.length; i++) {
      if (row[keys[i]] != null && row[keys[i]] !== '') return row[keys[i]];
    }
    // مطابقة مرنة: المفتاح يبدأ بالنص
    var rk = Object.keys(row);
    for (var j = 0; j < keys.length; j++) {
      for (var k = 0; k < rk.length; k++) {
        if (rk[k].indexOf(keys[j]) === 0) return row[rk[k]];
      }
    }
    return null;
  }

  function toVisits(rows, links) {
    return rows.map(function (r, i) {
      var link = (links && links[i]) || null;
      var distRaw = pick(r, V_COLS.dist);
      var dist = null;
      if (distRaw != null && distRaw !== '') {
        var n = parseFloat(west(distRaw).replace(/[^\d.\-]/g, ''));
        if (isFinite(n)) dist = Math.abs(Math.round(n));
      }
      return {
        i: i,
        name: clean(pick(r, V_COLS.name)),
        empId: clean(pick(r, V_COLS.empId)),
        region: clean(pick(r, V_COLS.region)),
        date: parseDateCell(pick(r, V_COLS.date)),
        vtype: clean(pick(r, V_COLS.vtype)),
        entity: clean(pick(r, V_COLS.entity)),
        gov: clean(pick(r, V_COLS.gov)),
        status: clean(pick(r, V_COLS.status)),
        onTime: clean(pick(r, V_COLS.onTime)),
        time: parseTimeCell(pick(r, V_COLS.time)),
        dist: dist,
        map: clean(pick(r, V_COLS.map)),
        coord: parseCoord(pick(r, V_COLS.map), link),
        row: r
      };
    }).filter(function (v) { return v.name || v.entity || v.date; });
  }

  function toAttendance(rows) {
    return rows.map(function (r) {
      var inM = parseTimeCell(pick(r, A_COLS.inT));
      var outM = parseTimeCell(pick(r, A_COLS.outT));
      var dur = parseDurationCell(pick(r, A_COLS.dur));
      if (dur == null && inM != null && outM != null) {
        dur = outM >= inM ? outM - inM : (1440 - inM + outM);
      }
      return {
        name: clean(pick(r, A_COLS.name)),
        empId: clean(pick(r, A_COLS.empId)),
        region: clean(pick(r, A_COLS.region)),
        date: parseDateCell(pick(r, A_COLS.date)),
        inMin: inM,
        outMin: outM,
        durMin: dur,
        row: r
      };
    }).filter(function (a) { return a.name || a.date; });
  }

  /* ---------- التحليل ---------- */
  function inRange(d, from, to) {
    if (!d) return !from && !to;
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  }

  function classifyVisit(v, threshold, index) {
    var out = { kind: 'missing', meters: null, source: '', match: null, note: '' };
    var m = null;
    if (v.entity && v.gov) m = matchEntity(index, v.gov, v.entity);
    out.match = m;
    if (m && m.status === 'ambiguous') {
      out.kind = 'review';
      out.note = 'أكثر من جهة قريبة من الاسم';
      if (v.dist != null) { out.meters = v.dist; out.source = 'الشيت'; }
      return out;
    }
    var meters = null, src = '';
    if (v.coord && m && m.status === 'matched') {
      meters = haversine(v.coord.lat, v.coord.lon, m.best.lat, m.best.lon);
      src = 'الأماكن + الخريطة';
    } else if (v.dist != null) {
      meters = v.dist;
      src = 'الشيت';
    } else if (v.coord && m && m.status === 'none') {
      out.note = 'الجهة مش في فهرس الأماكن';
      return out;
    }
    if (meters == null) return out;
    out.meters = meters;
    out.source = src;
    out.kind = meters <= threshold ? 'match' : 'mismatch';
    return out;
  }

  function analyze(visits, attendance, opts) {
    opts = opts || {};
    var threshold = opts.threshold > 0 ? +opts.threshold : 150;
    var region = opts.region && opts.region !== 'all' ? opts.region : null;
    var from = opts.from || null, to = opts.to || null;
    var index = opts.locIndex || null;

    var V = visits.filter(function (v) { return (!region || v.region === region) && inRange(v.date, from, to); });
    var A = attendance.filter(function (a) { return (!region || a.region === region) && inRange(a.date, from, to); });

    var kpi = {
      visits: V.length,
      completed: 0, drafts: 0, onTime: 0, late: 0,
      att: A.length, checkouts: 0, missingCheckout: 0,
      avgDur: null, earliest: null, longest: null,
      durCount: 0
    };
    V.forEach(function (v) {
      if (/مكتمل/.test(v.status)) kpi.completed++;
      else if (/مسود/.test(v.status)) kpi.drafts++;
      if (/في الموعد/.test(v.onTime)) kpi.onTime++;
      else if (/خارج الموعد/.test(v.onTime)) kpi.late++;
    });
    var durs = [];
    A.forEach(function (a) {
      if (a.outMin != null) kpi.checkouts++; else kpi.missingCheckout++;
      if (a.durMin != null && a.durMin > 0) { durs.push(a.durMin); }
      if (a.inMin != null) {
        if (!kpi.earliest || a.inMin < kpi.earliest.min) kpi.earliest = { min: a.inMin, name: a.name, empId: a.empId, date: a.date };
      }
      if (a.durMin != null && (!kpi.longest || a.durMin > kpi.longest.min)) {
        kpi.longest = { min: a.durMin, name: a.name, empId: a.empId, date: a.date };
      }
    });
    kpi.durCount = durs.length;
    if (durs.length) kpi.avgDur = durs.reduce(function (s, x) { return s + x; }, 0) / durs.length;

    /* حسب الشخص */
    var people = {};
    function person(name, empId, region) {
      var k = (empId || '') + '|' + name;
      if (!people[k]) people[k] = { name: name, empId: empId, region: region || '', visits: 0, completed: 0, drafts: 0, onTime: 0, late: 0, att: 0, checkouts: 0, missingCheckout: 0, durs: [], earliest: null, match: 0, mismatch: 0, review: 0, missing: 0, meters: [] };
      return people[k];
    }
    V.forEach(function (v) {
      var p = person(v.name, v.empId, v.region);
      p.visits++;
      if (/مكتمل/.test(v.status)) p.completed++;
      else if (/مسود/.test(v.status)) p.drafts++;
      if (/في الموعد/.test(v.onTime)) p.onTime++;
      else if (/خارج الموعد/.test(v.onTime)) p.late++;
      var c = classifyVisit(v, threshold, index);
      v._cls = c;
      if (c.kind === 'match') { p.match++; p.meters.push(c.meters); }
      else if (c.kind === 'mismatch') { p.mismatch++; p.meters.push(c.meters); }
      else if (c.kind === 'review') p.review++;
      else p.missing++;
    });
    A.forEach(function (a) {
      var p = person(a.name, a.empId, a.region);
      p.att++;
      if (a.outMin != null) p.checkouts++; else p.missingCheckout++;
      if (a.durMin != null && a.durMin > 0) p.durs.push(a.durMin);
      if (a.inMin != null && (p.earliest == null || a.inMin < p.earliest)) p.earliest = a.inMin;
    });

    var personList = Object.keys(people).map(function (k) {
      var p = people[k];
      p.avgDur = p.durs.length ? p.durs.reduce(function (s, x) { return s + x; }, 0) / p.durs.length : null;
      p.earliestTxt = fmtTime(p.earliest);
      return p;
    });

    /* جدول الالتزام */
    var compliance = personList.filter(function (p) { return p.visits > 0; }).map(function (p) {
      var denom = p.match + p.mismatch;
      var pct = denom ? Math.round((p.match / denom) * 1000) / 10 : null;
      var verdict, band;
      if (!p.visits) { verdict = 'مفيش زيارات'; band = 'none'; }
      else if (!denom) { verdict = 'بيانات ناقصة'; band = 'missing'; }
      else if (pct >= 100) { verdict = 'تمام'; band = 'ok'; }
      else { verdict = 'مراجعة'; band = pct >= 75 ? 'warn' : 'bad'; }
      if (denom && p.review > 0 && pct >= 100) { verdict = 'مراجعة'; band = 'warn'; }
      return { name: p.name, empId: p.empId, region: p.region, visits: p.visits, match: p.match, mismatch: p.mismatch, review: p.review, missing: p.missing, pct: pct, verdict: verdict, band: band };
    }).sort(function (a, b) {
      var pa = a.pct == null ? 1e9 : a.pct, pb = b.pct == null ? 1e9 : b.pct;
      if (pa !== pb) return pa - pb;
      if (a.verdict !== b.verdict) return a.verdict === 'بيانات ناقصة' ? -1 : 1;
      return b.visits - a.visits;
    });

    /* الاتجاه اليومي */
    var days = {};
    V.forEach(function (v) { if (v.date) { days[v.date] = days[v.date] || { date: v.date, visits: 0, att: 0 }; days[v.date].visits++; } });
    A.forEach(function (a) { if (a.date) { days[a.date] = days[a.date] || { date: a.date, visits: 0, att: 0 }; days[a.date].att++; } });
    var daily = Object.keys(days).sort().map(function (d) { return days[d]; });

    /* المحافظات */
    var govs = {};
    V.forEach(function (v) {
      var g = v.gov || 'بدون محافظة';
      govs[g] = (govs[g] || 0) + 1;
    });
    var byGov = Object.keys(govs).map(function (g) { return { gov: g, visits: govs[g] }; }).sort(function (a, b) { return b.visits - a.visits; });

    /* ملخص أنواع الزيارة */
    var types = {};
    V.forEach(function (v) { var t = v.vtype || 'غير محدد'; types[t] = (types[t] || 0) + 1; });

    return {
      kpi: kpi,
      people: personList.sort(function (a, b) { return b.visits - a.visits || a.name.localeCompare(b.name, 'ar'); }),
      compliance: compliance,
      daily: daily,
      byGov: byGov,
      types: types,
      visits: V,
      attendance: A,
      threshold: threshold,
      totals: {
        match: V.filter(function (v) { return v._cls && v._cls.kind === 'match'; }).length,
        mismatch: V.filter(function (v) { return v._cls && v._cls.kind === 'mismatch'; }).length,
        review: V.filter(function (v) { return v._cls && v._cls.kind === 'review'; }).length,
        missing: V.filter(function (v) { return !v._cls || v._cls.kind === 'missing'; }).length,
        withCoord: V.filter(function (v) { return !!v.coord; }).length,
        withDist: V.filter(function (v) { return v.dist != null; }).length
      }
    };
  }

  return {
    clean: clean, west: west, normText: normText, toks: toks,
    parseDateCell: parseDateCell, parseTimeCell: parseTimeCell, parseDurationCell: parseDurationCell,
    parseCoord: parseCoord, haversine: haversine,
    buildLocIndex: buildLocIndex, matchEntity: matchEntity,
    toVisits: toVisits, toAttendance: toAttendance, analyze: analyze,
    fmtTime: fmtTime, fmtDuration: fmtDuration, pad: pad
  };
});
