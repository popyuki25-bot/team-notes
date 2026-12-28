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

  /* فهرس ملف إحداثيات الجهات (entity|governorate) */
  function buildEntityIndex(raw) {
    var list = (raw && raw.entries) || (Array.isArray(raw) ? raw : []);
    var byKey = {}, byName = {};
    list.forEach(function (e) {
      var ent = clean(e.entity), gov = clean(e.governorate);
      if (!ent) return;
      var rec = { entity: ent, gov: gov, level: e.level || 'unknown', lat: e.lat, lon: e.lon, radius_m: e.radius_m || null, note: e.note || '' };
      byKey[ent + '|' + gov] = rec;
      var k2 = normText(ent) + '|' + normText(gov);
      if (!byName[k2]) byName[k2] = rec;
      var k3 = normText(ent);
      if (!byName['*' + k3]) byName['*' + k3] = rec;
    });
    return {
      size: list.length,
      lookup: function (entity, gov) {
        var ent = clean(entity), g = clean(gov);
        if (!ent) return null;
        return byKey[ent + '|' + g] || byName[normText(ent) + '|' + normText(g)] || byName['*' + normText(ent)] || null;
      }
    };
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
    map: ['رابط الخريطة', 'الخريطة', 'رابط الموقع'],
    planPair: ['إحداثيات الجهة المخططة', 'إحداثيات الجهة', 'الإحداثيات المخططة'],
    planLat: ['Latitude', 'lat', 'خط العرض', 'العرض'],
    planLon: ['Longitude', 'lon', 'lng', 'خط الطول', 'الطول']
  };
  var A_COLS = {
    name: ['اسم المندوب', 'المندوب', 'الموظف'],
    empId: ['رقم الموظف', 'كود الموظف', 'HRID'],
    region: ['المنطقة', 'منطقة'],
    date: ['التاريخ'],
    inT: ['وقت الحضور'],
    outT: ['وقت الانصراف'],
    dur: ['مدة اليوم'],
    brk: ['مدة الاستراحة', 'الاستراحة', 'استراحة', 'Break']
  };
  var P_COLS = {
    name: ['اسم المندوب', 'المندوب'],
    empId: ['رقم الموظف', 'كود الموظف', 'HRID'],
    region: ['المنطقة', 'منطقة'],
    gov: ['المحافظة'],
    status: ['الحالة'],
    date: ['التاريخ'],
    entity: ['الجهة المخططة', 'الجهة'],
    window: ['الوقت المحدد', 'وقت الزيارة'],
    planPair: ['إحداثيات الجهة المخططة', 'إحداثيات الجهة', 'الإحداثيات المخططة'],
    planLat: ['Latitude', 'lat', 'خط العرض', 'العرض'],
    planLon: ['Longitude', 'lon', 'lng', 'خط الطول', 'الطول']
  };

  function pick(row, keys) {
    for (var i = 0; i < keys.length; i++) {
      if (row[keys[i]] != null && row[keys[i]] !== '') return row[keys[i]];
    }
    var rk = Object.keys(row);
    for (var j = 0; j < keys.length; j++) {
      for (var k = 0; k < rk.length; k++) {
        if (rk[k].indexOf(keys[j]) === 0) return row[rk[k]];
      }
    }
    return null;
  }

  function toNum(v) {
    if (v == null || v === '') return null;
    var n = parseFloat(west(v).replace(/[^\d.\-]/g, ''));
    return isFinite(n) ? n : null;
  }

  function parsePair(v) {
    if (v == null || v === '') return null;
    var s = clean(v);
    var m = s.match(/(-?\d{1,3}[.,]\d+)\s*[,; ]\s*(-?\d{1,3}[.,]\d+)/);
    if (!m) return null;
    var a = parseFloat(String(m[1]).replace(',', '.')), b = parseFloat(String(m[2]).replace(',', '.'));
    if (a >= -90 && a <= 90 && b >= -180 && b <= 180 && !(a === 0 && b === 0)) return { lat: a, lon: b };
    return null;
  }

  function planCoordOf(row) {
    var pair = parsePair(pick(row, V_COLS.planPair));
    if (pair) return pair;
    var la = toNum(pick(row, V_COLS.planLat)), lo = toNum(pick(row, V_COLS.planLon));
    if (la != null && lo != null && Math.abs(la) <= 90 && Math.abs(lo) <= 180 && !(la === 0 && lo === 0)) return { lat: la, lon: lo };
    return null;
  }

  function toVisits(rows, links) {
    return rows.map(function (r, i) {
      var link = (links && links[i]) || null;
      var distRaw = pick(r, V_COLS.dist);
      var dist = null;
      if (distRaw != null && distRaw !== '') {
        var n = toNum(distRaw);
        if (n != null) dist = Math.abs(Math.round(n));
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
        planCoord: planCoordOf(r),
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
      var brk = parseDurationCell(pick(r, A_COLS.brk));
      if (brk == null) { var bn = toNum(pick(r, A_COLS.brk)); if (bn != null) brk = Math.round(bn * 60); }
      if (dur != null && brk != null && brk > 0 && brk < dur) dur = dur - brk;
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

  /* صفوف الخطة الأسبوعية: إحداثيات الجهة المخططة + نافذة الوقت */
  function toPlan(rows, links) {
    return rows.map(function (r, i) {
      var link = (links && links[i]) || null;
      var win = clean(pick(r, P_COLS.window));
      var start = null;
      var m = win.match(/(\d{1,2}):(\d{2})/);
      if (m) start = (+m[1]) * 60 + (+m[2]);
      var ent = clean(pick(r, P_COLS.entity));
      var coord = parsePair(pick(r, P_COLS.planPair));
      if (!coord) {
        var la = toNum(pick(r, P_COLS.planLat)), lo = toNum(pick(r, P_COLS.planLon));
        if (la != null && lo != null && Math.abs(la) <= 90 && Math.abs(lo) <= 180 && !(la === 0 && lo === 0)) coord = { lat: la, lon: lo };
      }
      if (!coord) coord = parseCoord(clean(pick(r, P_COLS.entity)), link);
      return {
        name: clean(pick(r, P_COLS.name)),
        empId: clean(pick(r, P_COLS.empId)),
        region: clean(pick(r, P_COLS.region)),
        gov: clean(pick(r, P_COLS.gov)),
        status: clean(pick(r, P_COLS.status)),
        date: parseDateCell(pick(r, P_COLS.date)),
        entity: ent,
        normEntity: normText(ent),
        start: start,
        coord: coord
      };
    }).filter(function (p) { return p.empId || p.entity; });
  }

  /* مطابقة الزيارة بخطتها: نفس الموظف + نفس التاريخ + نفس اسم الجهة، ولو أكتر من واحدة نختار الأقرب زمنياً */
  function matchPlan(plan, v) {
    if (!plan || !plan.length) return null;
    var ne = normText(v.entity);
    if (!ne) return null;
    var best = null, bestDiff = Infinity;
    for (var i = 0; i < plan.length; i++) {
      var p = plan[i];
      if (!p.coord) continue;
      if (p.empId && v.empId && p.empId !== v.empId) continue;
      if (p.date && v.date && p.date !== v.date) continue;
      if (p.normEntity !== ne) continue;
      var diff = (p.start != null && v.time != null) ? Math.abs(p.start - v.time) : 0;
      if (diff < bestDiff) { bestDiff = diff; best = p; }
    }
    return best;
  }

  /* ---------- التحليل ---------- */
  function inRange(d, from, to) {
    if (!d) return !from && !to;
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  }

  /* أولوية المسافة: إحداثيات مخططة من الشيت ← عمود مسافة النظام ← دليل الأماكن */
  function classifyVisit(v, threshold, index, planned, ents, thresholdWide) {
    var out = { kind: 'missing', meters: null, source: '', match: null, note: '', planned: null, unverified: false, conf: 'none', level: '', tier: 'none', radius: null };
    var ent = (ents && ents.lookup) ? ents.lookup(v.entity, v.gov) : null;
    if (v.coord && planned) {
      out.meters = haversine(v.coord.lat, v.coord.lon, planned.lat, planned.lon);
      out.source = 'خطة';
      out.planned = planned;
      out.conf = 'plan';
      out.level = 'plan';
      out.radius = threshold;
      out.tier = 'narrow';
      out.kind = out.meters <= threshold ? 'match' : 'mismatch';
      if (ent && ent.lat != null && ent.lon != null) {
        var gap = haversine(planned.lat, planned.lon, ent.lat, ent.lon);
        out.planGap = gap;
        if (gap > 500) out.note = 'إحداثيات الخطة بعيدة عن مرجع الجهة بـ' + Math.round(gap) + ' متر';
      }
      return out;
    }
    if (v.coord && ent && ent.lat != null && ent.lon != null && (ent.level === 'confirmed' || ent.level === 'likely')) {
      out.meters = haversine(v.coord.lat, v.coord.lon, ent.lat, ent.lon);
      var wide = ent.level === 'likely';
      var r = wide ? (thresholdWide > 0 ? thresholdWide : 250) : threshold;
      out.radius = r;
      out.source = 'ملف الجهات';
      out.ent = ent;
      out.level = ent.level;
      out.conf = wide ? 'estimated' : 'precise';
      out.tier = wide ? 'wide' : 'narrow';
      out.kind = out.meters <= r ? 'match' : 'mismatch';
      return out;
    }
    if (v.dist != null) {
      out.meters = v.dist;
      out.source = 'النظام';
      out.conf = 'system';
      out.level = 'system';
      out.radius = threshold;
      out.tier = 'narrow';
      out.kind = v.dist <= threshold ? 'match' : 'mismatch';
      return out;
    }
    var m = (v.entity && v.gov) ? matchEntity(index, v.gov, v.entity) : null;
    out.match = m;
    if (m && m.status === 'ambiguous') {
      out.kind = 'review';
      out.note = 'أكثر من جهة قريبة من الاسم';
      return out;
    }
    if (v.coord && m && m.status === 'matched') {
      out.meters = haversine(v.coord.lat, v.coord.lon, m.best.lat, m.best.lon);
      out.source = 'دليل الأماكن';
      out.conf = 'directory';
      out.level = 'directory';
      out.radius = threshold;
      out.tier = 'narrow';
      out.kind = out.meters <= threshold ? 'match' : 'mismatch';
      return out;
    }
    if (v.coord && m && m.status === 'none') out.note = 'الجهة مش في فهرس الأماكن';
    if (ent && ent.level === 'unknown') {
      out.unverified = true;
      out.note = 'الجهة مش محددة في ملف الجهات';
      out.ent = ent;
    }
    return out;
  }

  /* ---------- مطابقة أسماء المندوبين (الخطة ↔ الزيارات) ---------- */
  function lev(a, b) {
    a = String(a || ''); b = String(b || '');
    var n = a.length, m = b.length;
    if (!n) return m;
    if (!m) return n;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= m; j++) prev[j] = j;
    for (i = 1; i <= n; i++) {
      cur[0] = i;
      for (j = 1; j <= m; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      }
      var tmp = prev; prev = cur; cur = tmp;
    }
    return prev[m];
  }
  function simRatio(a, b) {
    a = String(a || ''); b = String(b || '');
    var L = Math.max(a.length, b.length);
    return L ? 1 - lev(a, b) / L : 0;
  }
  /* خلية التيم ليدر اللي فيها شرطة بس («-») معناها مفيش قيمة، مش اسم تيم ليدر */
  function dashToEmpty(s) {
    s = String(s == null ? '' : s).trim();
    return /^[-–—_]+$/.test(s) ? '' : s;
  }
  function nameKey(name) {
    var t = normText(name).split(' ').filter(Boolean);
    if (!t.length) return '';
    if (t.length <= 3) return t.join(' ');
    return t.slice(0, 2).join(' ') + '|' + t[t.length - 1];
  }

  var HC_COLS = {
    name: ['Name', 'اسم الموظف', 'الموظف', 'اسم المندوب', 'المندوب', 'Employee Name'],
    id: ['HRID', 'رقم الموظف', 'Employee ID', 'ID', 'كود الموظف', 'الكود'],
    title: ['Title', 'المسمى الوظيفي', 'الوظيفة'],
    tl: ['Team Leader', 'التيم ليدر', 'تيم ليدر', 'المدير المباشر', 'Reports To', 'المشرف', 'Manager'],
    area: ['Address', 'الأريا', 'Area', 'العنوان'],
    region: ['Region', 'المنطقة']
  };
  /* ملف الـHC: ماب موظف → تيم ليدر → أريا.
     لو مفيش عمود تيم ليدر للمندوب، بنربط المندوب بتيم ليدر الأريا بس لما يكون في الأريا تيم ليدر واحد،
     وبنعلّم الربط ده كـ«مشتق». اللي مش متأكد منه بيفضل «غير محدد». */
  function toHC(rows, opts) {
    opts = opts || {};
    var onlyRegion = opts.region ? normText(opts.region) : null;
    /* تصحيحات وظيفية جايه من ملف hc-roles.json (مش من الـHC): مفتاح = HRID */
    var roles = {};
    Object.keys(opts.roles || {}).forEach(function (k) { roles[normText(k)] = opts.roles[k] || {}; });
    var recs = [], skippedRegion = 0;
    (rows || []).forEach(function (r) {
      var id = clean(pick(r, HC_COLS.id));
      var nm = clean(pick(r, HC_COLS.name));
      if (!id && !nm) return;
      var title = clean(pick(r, HC_COLS.title));
      var reg0 = clean(pick(r, HC_COLS.region));
      if (onlyRegion && normText(reg0) !== onlyRegion) { skippedRegion++; return; }
      var ov = roles[normText(id)];
      if (ov && ov.title) title = ov.title;
      recs.push({
        id: id, name: nm, title: title,
        area: clean(pick(r, HC_COLS.area)),
        region: clean(pick(r, HC_COLS.region)),
        tlCol: dashToEmpty(clean(pick(r, HC_COLS.tl))),
        isTL: /team\s*leader|تيم ليدر/i.test(title)
      });
    });
    var nameById = {};
    recs.forEach(function (x) { if (x.id) nameById[normText(x.id)] = x.name; });
    var tlsByArea = {}, areaLabel = {};
    recs.forEach(function (x) {
      if (!x.area) return;
      var k = normText(x.area);
      areaLabel[k] = areaLabel[k] || x.area;
      if (x.isTL) { (tlsByArea[k] = tlsByArea[k] || []).push(x.name); }
    });
    /* قايمة تيم ليدرز الأريا (من hc-roles.json): القيمة ممكن تكون HRID أو اسم */
    Object.keys(opts.areaLeaders || {}).forEach(function (a) {
      var v = opts.areaLeaders[a];
      if (!v) return;
      var k = normText(a);
      areaLabel[k] = areaLabel[k] || a;
      tlsByArea[k] = [nameById[normText(v)] || v];
    });
    var byId = {}, byName = {}, tls = {}, areas = {}, derived = 0, unknown = 0, hasTlCol = false, areaTL = {}, tlCount = 0, repCount = 0;
    recs.forEach(function (x) {
      if (x.tlCol) hasTlCol = true;
      var tl = x.tlCol || (x.isTL ? x.name : '');
      var der = false;
      if (!tl && x.area) {
        var cand = tlsByArea[normText(x.area)] || [];
        if (cand.length === 1) { tl = cand[0]; der = true; }
      }
      if (!tl) { tl = 'غير محدد'; unknown++; } else if (der) derived++;
      var rec = { name: x.name, empId: x.id, title: x.title, tl: tl, area: x.area || 'غير محدد', region: x.region || '', tlDerived: der, isTL: x.isTL };
      if (x.isTL) tlCount++; else repCount++;
      if (x.id) byId[normText(x.id)] = rec;
      if (x.name) byName[nameKey(x.name)] = rec;
      tls[rec.tl] = (tls[rec.tl] || 0) + 1;
      areas[rec.area] = (areas[rec.area] || 0) + 1;
    });
    Object.keys(tlsByArea).forEach(function (k) { areaTL[areaLabel[k] || k] = tlsByArea[k].length === 1 ? tlsByArea[k][0] : null; });
    return {
      byId: byId, byName: byName, total: recs.length, areaTL: areaTL,
      region: opts.region || null, skippedRegion: skippedRegion, tlCount: tlCount, repCount: repCount,
      roleFixes: Object.keys(roles).length, areaFixes: Object.keys(opts.areaLeaders || {}).length,
      derived: derived, unknownTl: unknown, hasTlColumn: hasTlCol,
      tls: Object.keys(tls).sort(function (a, b) { return a.localeCompare(b, 'ar'); }),
      areas: Object.keys(areas).sort(function (a, b) { return a.localeCompare(b, 'ar'); }),
      tlsCount: tls, areasCount: areas
    };
  }

  function analyze(visits, attendance, opts) {
    opts = opts || {};
    var threshold = opts.threshold > 0 ? +opts.threshold : 150;
    /* قاعدة محمد: المرجع المؤكد 150 متر، والمرجع التقريبي (مركز قرية/حي) 250 متر */
    var thresholdWide = opts.thresholdWide > 0 ? +opts.thresholdWide : 250;
    var region = opts.region && opts.region !== 'all' ? opts.region : null;
    var from = opts.from || null, to = opts.to || null;
    var index = opts.locIndex || null;
    var plan = opts.plan || [];
    var ents = opts.entities || null;

    var V = visits.filter(function (v) { return (!region || v.region === region) && inRange(v.date, from, to); });
    var A = attendance.filter(function (a) { return (!region || a.region === region) && inRange(a.date, from, to); });

    /* نطاق التحليل: تيم ليدر / أريا من ملف الـHC. اللي مش موجود في الـHC = «غير محدد» */
    var hc = opts.hc || null;
    var tlSel = opts.tl && opts.tl !== 'all' ? opts.tl : null;
    var areaSel = opts.area && opts.area !== 'all' ? opts.area : null;
    function scopeOf(row) {
      var hit = null;
      if (hc) {
        if (row.empId && hc.byId[normText(row.empId)]) hit = hc.byId[normText(row.empId)];
        if (!hit && row.name && hc.byName[nameKey(row.name)]) hit = hc.byName[nameKey(row.name)];
      }
      return { tl: (hit && hit.tl) || 'غير محدد', area: (hit && hit.area) || 'غير محدد', derived: !!(hit && hit.tlDerived), self: !!(hit && hit.isTL && hit.tl === hit.name) };
    }
    V.forEach(function (v) { var s2 = scopeOf(v); v.tl = s2.tl; v.area = s2.area; v._tlDerived = s2.derived; v._tlSelf = s2.self; });
    A.forEach(function (a) { var s2 = scopeOf(a); a.tl = s2.tl; a.area = s2.area; a._tlDerived = s2.derived; a._tlSelf = s2.self; });
    if (tlSel) { V = V.filter(function (v) { return v.tl === tlSel; }); A = A.filter(function (a) { return a.tl === tlSel; }); }
    if (areaSel) { V = V.filter(function (v) { return v.area === areaSel; }); A = A.filter(function (a) { return a.area === areaSel; }); }
    if (tlSel || areaSel) {
      var keepIds = {}, keepNames = {};
      V.concat(A).forEach(function (x) {
        if (x.empId) keepIds[normText(x.empId)] = 1;
        if (x.name) keepNames[nameKey(x.name)] = 1;
      });
      plan = plan.filter(function (p) {
        if (p.empId) return !!keepIds[normText(p.empId)];
        if (p.name) return !!keepNames[nameKey(p.name)];
        return true;
      });
    }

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

    var people = {};
    function person(name, empId, region) {
      var k = (empId || '') + '|' + name;
      if (!people[k]) people[k] = { name: name, empId: empId, region: region || '', visits: 0, completed: 0, drafts: 0, onTime: 0, late: 0, att: 0, checkouts: 0, missingCheckout: 0, durs: [], earliest: null, match: 0, mismatch: 0, review: 0, missing: 0, meters: [], workMin: 0, workDays: 0, openDays: 0, matchC: 0, mismatchC: 0, matchL: 0, mismatchL: 0, wideExcess: 0, refTypes: {}, tIn: null, tOut: null, byType: {} };
      return people[k];
    }
    var src = { plan: 0, system: 0, directory: 0, entities: 0, unverified: 0 };
    var wideExcess = [];
    V.forEach(function (v) {
      var p = person(v.name, v.empId, v.region);
      p.visits++;
      if (/مكتمل/.test(v.status)) p.completed++;
      else if (/مسود/.test(v.status)) p.drafts++;
      if (/في الموعد/.test(v.onTime)) p.onTime++;
      else if (/خارج الموعد/.test(v.onTime)) p.late++;
      var vt = v.vtype || 'غير محدد';
      p.byType[vt] = (p.byType[vt] || 0) + 1;
      var planned = v.planCoord || (matchPlan(plan, v) || {}).coord || null;
      v._planned = planned;
      var c = classifyVisit(v, threshold, index, planned, ents, thresholdWide);
      v._cls = c;
      if (c.source === 'خطة') src.plan++;
      else if (c.source === 'ملف الجهات') src.entities++;
      else if (c.source === 'النظام') src.system++;
      else if (c.source === 'دليل الأماكن') src.directory++;
      if (c.unverified) src.unverified++;
      if (c.kind === 'match' || c.kind === 'mismatch') {
        p.refTypes[c.conf] = (p.refTypes[c.conf] || 0) + 1;
        if (c.tier === 'wide' && c.kind === 'match' && c.meters != null && c.meters > threshold) {
          wideExcess.push({ name: v.name, empId: v.empId, region: v.region, entity: v.entity, gov: v.gov, date: v.date, meters: c.meters, radius: c.radius, conf: c.conf });
          p.wideExcess++;
        }
      }
      if (c.kind === 'match') { p.match++; p.meters.push(c.meters); if (c.tier === 'wide') p.matchL++; else p.matchC++; }
      else if (c.kind === 'mismatch') { p.mismatch++; p.meters.push(c.meters); if (c.tier === 'wide') p.mismatchL++; else p.mismatchC++; }
      else if (c.kind === 'review') p.review++;
      else p.missing++;
    });
    A.forEach(function (a) {
      var p = person(a.name, a.empId, a.region);
      p.att++;
      if (a.outMin != null) p.checkouts++; else p.missingCheckout++;
      if (a.durMin != null && a.durMin > 0) { p.durs.push(a.durMin); p.workMin += a.durMin; p.workDays++; }
      else if (a.inMin != null && a.outMin == null) p.openDays++;
      if (a.inMin != null && (p.earliest == null || a.inMin < p.earliest)) p.earliest = a.inMin;
      if (a.inMin != null && (p.tIn == null || a.inMin < p.tIn)) p.tIn = a.inMin;
      if (a.outMin != null && (p.tOut == null || a.outMin > p.tOut)) p.tOut = a.outMin;
    });

    var personList = Object.keys(people).map(function (k) {
      var p = people[k];
      p.avgDur = p.durs.length ? p.durs.reduce(function (s, x) { return s + x; }, 0) / p.durs.length : null;
      p.earliestTxt = fmtTime(p.earliest);
      p.workHours = p.workMin ? Math.round((p.workMin / 60) * 10) / 10 : null;
      return p;
    });

    var hoursList = personList.filter(function (p) { return p.workHours != null; }).map(function (p) { return p.workHours; }).sort(function (a, b) { return a - b; });
    var hoursAvg = hoursList.length ? Math.round((hoursList.reduce(function (a, b) { return a + b; }, 0) / hoursList.length) * 10) / 10 : null;
    var hoursMedian = null;
    if (hoursList.length) {
      var mid = Math.floor(hoursList.length / 2);
      hoursMedian = hoursList.length % 2 ? hoursList[mid] : Math.round(((hoursList[mid - 1] + hoursList[mid]) / 2) * 10) / 10;
    }
    var hoursOpen = personList.filter(function (p) { return p.openDays > 0; }).length;

    var compliance = personList.filter(function (p) { return p.visits > 0; }).map(function (p) {
      var denC = p.matchC + p.mismatchC;
      var denL = p.matchL + p.mismatchL;
      var denAll = denC + denL;
      var pctC = denC ? Math.round((p.matchC / denC) * 1000) / 10 : null;
      var pctL = denL ? Math.round((p.matchL / denL) * 1000) / 10 : null;
      var pctAll = denAll ? Math.round(((p.matchC + p.matchL) / denAll) * 1000) / 10 : null;
      var verdict, band;
      if (!p.visits) { verdict = 'مفيش زيارات'; band = 'none'; }
      else if (!denC) { verdict = 'بيانات ناقصة'; band = 'missing'; }
      else if (pctC >= 100) { verdict = 'تمام'; band = 'ok'; }
      else { verdict = 'مراجعة'; band = pctC >= 75 ? 'warn' : 'bad'; }
      if (denC && p.review > 0 && pctC >= 100) { verdict = 'مراجعة'; band = 'warn'; }
      var conf = (denC && denL) ? 'both' : denC ? 'narrow' : denL ? 'wide' : 'none';
      return {
        name: p.name, empId: p.empId, region: p.region, visits: p.visits,
        match: p.match, mismatch: p.mismatch, review: p.review, missing: p.missing,
        matchC: p.matchC, mismatchC: p.mismatchC, matchL: p.matchL, mismatchL: p.mismatchL,
        pct: pctC, pctC: pctC, pctL: pctL, pctAll: pctAll, conf: conf, wideExcess: p.wideExcess, refTypes: p.refTypes,
        verdict: verdict, band: band
      };
    }).sort(function (a, b) {
      var pa = a.pct == null ? 1e9 : a.pct, pb = b.pct == null ? 1e9 : b.pct;
      if (pa !== pb) return pa - pb;
      if (a.verdict !== b.verdict) return a.verdict === 'بيانات ناقصة' ? -1 : 1;
      return b.visits - a.visits;
    });


    /* ---------- التغطية: الخطة مفلترة بنفس فلتر الزيارات، ومقارنة يوم بيوم ---------- */
    var repRows = {};
    visits.forEach(function (v) {
      var k = String(v.empId || '').trim() + '|' + normText(v.name);
      if (!repRows[k]) repRows[k] = { name: v.name, empId: v.empId, all: [], byDate: {} };
      repRows[k].all.push(v);
      if (v.date) repRows[k].byDate[v.date] = (repRows[k].byDate[v.date] || 0) + 1;
    });
    var repKeys = Object.keys(repRows);
    var byName = {}, byEmp = {};
    repKeys.forEach(function (k) {
      var nk = normText(repRows[k].name);
      (byName[nk] = byName[nk] || []).push(k);
      var e = String(repRows[k].empId || '').trim();
      if (e) (byEmp[e] = byEmp[e] || []).push(k);
    });

    function resolveRep(pName, pEmp) {
      var e = String(pEmp || '').trim();
      var n = normText(pName);
      var best = null, bestS = 0, how = '';
      for (var i = 0; i < repKeys.length; i++) {
        var k = repKeys[i], rn = repRows[k].name, sc = 0, m2 = '';
        if (n && normText(rn) === n) { sc = 1; m2 = 'exact'; }
        else if (nameKey(pName) && nameKey(rn) === nameKey(pName)) { sc = 0.95; m2 = 'name-parts'; }
        else { sc = simRatio(n, normText(rn)); m2 = 'similar'; }
        if (sc > bestS) { bestS = sc; best = k; how = m2; }
      }
      bestS = Math.round(bestS * 100) / 100;
      if (e && byEmp[e]) return { key: byEmp[e][0], score: 1, method: 'empId', kind: 'empId' };
      if (e) {
        if (best && bestS >= 0.88) return { key: null, kind: 'conflict', bestKey: best, bestScore: bestS };
        return { key: null, kind: 'noId', bestKey: best, bestScore: bestS };
      }
      if (best && bestS >= 0.88) return { key: best, score: bestS, method: how, kind: how };
      return { key: null, kind: 'manual', bestKey: best, bestScore: bestS };
    }

    /* الخطة مفلترة بالمنطقة والتاريخ زي الزيارات بالظبط */
    var P = (plan || []).filter(function (p) {
      if (region && p.region && p.region !== region) return false;
      return inRange(p.date, from, to);
    });
    var planSeen = {}, planPeople = [];
    P.forEach(function (p) {
      var nm = clean(p.name || ''), eid = clean(p.empId || '');
      if (!nm && !eid) return;
      var k = eid ? 'e:' + eid : 'n:' + normText(nm);
      var rec = planSeen[k];
      if (!rec) {
        rec = { name: nm, empId: eid, region: clean(p.region || ''), gov: clean(p.gov || ''), days: {}, rows: 0, visitedRows: 0, n: 0 };
        planSeen[k] = rec; planPeople.push(rec);
      }
      rec.rows++;
      if (p.date) rec.days[p.date] = 1;
      if (/تمت الزياره|تمت الزيارة/.test(normText(p.status || ''))) rec.visitedRows++;
      if (!rec.gov && p.gov) rec.gov = clean(p.gov);
      if (!rec.region && p.region) rec.region = clean(p.region);
    });

    var covNoVisit = [], covUnmatched = [], covAll = [], covCovered = 0;
    var covMissingDays = 0, covPlannedDays = 0, covStatusRows = 0, covStatusNoVisit = 0;
    planPeople.forEach(function (pp) {
      var dayList = Object.keys(pp.days).sort();
      covPlannedDays += dayList.length;
      if (pp.visitedRows) covStatusRows += pp.visitedRows;
      var res = resolveRep(pp.name, pp.empId);

      if (!res.key) {
        if (res.kind === 'noId') {
          covNoVisit.push({
            name: pp.name, empId: pp.empId, region: pp.region, gov: pp.gov,
            visits: 0, lastDate: null, plannedDays: dayList.length, missingDays: dayList.length,
            score: 1, method: 'empId', byId: true, matchedTo: '', statusRows: pp.visitedRows
          });
          covMissingDays += dayList.length;
          if (pp.visitedRows) covStatusNoVisit++;
          covAll.push({ name: pp.name, empId: pp.empId, region: pp.region, gov: pp.gov,
            status: 'novisit', visits: 0, lastDate: null, plannedDays: dayList.length, missingDays: dayList.length,
            score: 1, matchedTo: '', statusRows: pp.visitedRows });
          return;
        }
        covUnmatched.push({
          name: pp.name, empId: pp.empId, region: pp.region, gov: pp.gov,
          bestName: res.bestKey ? repRows[res.bestKey].name : '', bestScore: res.bestScore || 0,
          conflict: res.kind === 'conflict', plannedDays: dayList.length
        });
        covAll.push({ name: pp.name, empId: pp.empId, region: pp.region, gov: pp.gov,
          status: 'unmatched', visits: null, lastDate: null, plannedDays: dayList.length, missingDays: null,
          score: res.bestScore || 0, matchedTo: res.bestKey ? repRows[res.bestKey].name : '', statusRows: pp.visitedRows });
        return;
      }

      var rep = repRows[res.key];
      var inPeriod = 0, lastAll = null, missDays = 0;
      rep.all.forEach(function (v) {
        if (v.date && (!lastAll || v.date > lastAll)) lastAll = v.date;
        if ((!region || v.region === region) && inRange(v.date, from, to)) inPeriod++;
      });
      dayList.forEach(function (d) { if (!rep.byDate[d]) missDays++; });
      covMissingDays += missDays;

      var mt = (normText(rep.name) !== normText(pp.name)) ? rep.name : '';
      if (inPeriod > 0) covCovered++;
      if (missDays > 0 || inPeriod === 0) {
        covNoVisit.push({
          name: rep.name || pp.name, empId: rep.empId || pp.empId,
          region: pp.region || '', gov: pp.gov || '',
          visits: inPeriod, lastDate: lastAll, plannedDays: dayList.length, missingDays: missDays,
          score: res.score, method: res.method, byId: false, matchedTo: mt, statusRows: pp.visitedRows
        });
        if (pp.visitedRows && inPeriod === 0) covStatusNoVisit++;
      }
      covAll.push({ name: rep.name || pp.name, empId: rep.empId || pp.empId, region: pp.region || '', gov: pp.gov || '',
        status: inPeriod > 0 ? 'covered' : 'novisit', visits: inPeriod, lastDate: lastAll,
        plannedDays: dayList.length, missingDays: missDays, score: res.score, matchedTo: mt, statusRows: pp.visitedRows });
    });
    covNoVisit.sort(function (a, b) {
      if (b.missingDays !== a.missingDays) return b.missingDays - a.missingDays;
      return String(a.name).localeCompare(String(b.name));
    });
    covUnmatched.sort(function (a, b) { return b.bestScore - a.bestScore; });

    var days = {};
    V.forEach(function (v) { if (v.date) { days[v.date] = days[v.date] || { date: v.date, visits: 0, att: 0 }; days[v.date].visits++; } });
    A.forEach(function (a) { if (a.date) { days[a.date] = days[a.date] || { date: a.date, visits: 0, att: 0 }; days[a.date].att++; } });
    var daily = Object.keys(days).sort().map(function (d) { return days[d]; });

    var govs = {};
    V.forEach(function (v) { var g = v.gov || 'بدون محافظة'; govs[g] = (govs[g] || 0) + 1; });
    var byGov = Object.keys(govs).map(function (g) { return { gov: g, visits: govs[g] }; }).sort(function (a, b) { return b.visits - a.visits; });

    var types = {};
    V.forEach(function (v) { var t = v.vtype || 'غير محدد'; types[t] = (types[t] || 0) + 1; });
    var typeList = Object.keys(types).sort(function (a, b) { return types[b] - types[a] || a.localeCompare(b, 'ar'); });

    var regs = {};
    V.forEach(function (v) { var r = v.region || 'بدون منطقة'; regs[r] = (regs[r] || 0) + 1; });
    var byRegion = Object.keys(regs).map(function (r) { return { region: r, visits: regs[r] }; }).sort(function (a, b) { return b.visits - a.visits; });

    var timeline = personList.filter(function (p) { return p.tIn != null; })
      .map(function (p) { return { name: p.name, inMin: p.tIn, outMin: p.tOut, open: p.tOut == null, visits: p.visits, region: p.region }; })
      .sort(function (a, b) { return a.inMin - b.inMin || a.name.localeCompare(b.name, 'ar'); });

    var vtypeByRep = personList.filter(function (p) { return p.visits > 0; })
      .map(function (p) { return { name: p.name, visits: p.visits, byType: p.byType }; })
      .sort(function (a, b) { return b.visits - a.visits || a.name.localeCompare(b.name, 'ar'); });

    function scopeAgg(field) {
      var map = {};
      function rowOf(k) {
        if (!map[k]) map[k] = { key: k, people: {}, areas: {}, visits: 0, att: 0, complete: 0, open: 0, durs: [], match: 0, mismatch: 0, review: 0, missing: 0, ownVisits: 0, teamVisits: 0, ownAtt: 0, teamAtt: 0, teamPeople: {}, ownComplete: 0, ownDrafts: 0, teamComplete: 0, teamDrafts: 0, ownMatch: 0, ownMismatch: 0, teamMatch: 0, teamMismatch: 0, ownCheckouts: 0, teamCheckouts: 0, ownDurSum: 0, ownDurN: 0, teamDurSum: 0, teamDurN: 0 };
        return map[k];
      }
      V.forEach(function (v) {
        var o = rowOf(v[field] || 'غير محدد');
        o.visits++;
        var selfV = !!v._tlSelf;
        if (selfV) o.ownVisits++; else o.teamVisits++;
        if (v.empId) o.people['i' + normText(v.empId)] = 1; else if (v.name) o.people[nameKey(v.name)] = 1;
        if (v.area) o.areas[v.area] = 1;
        var c = v._cls ? v._cls.kind : 'missing';
        if (c === 'match') o.match++; else if (c === 'mismatch') o.mismatch++; else if (c === 'review') o.review++; else o.missing++;
        if (c === 'match') { if (selfV) o.ownMatch++; else o.teamMatch++; }
        else if (c === 'mismatch') { if (selfV) o.ownMismatch++; else o.teamMismatch++; }
        if (/مكتمل/.test(v.status)) { if (selfV) o.ownComplete++; else o.teamComplete++; }
        else if (/مسود/.test(v.status)) { if (selfV) o.ownDrafts++; else o.teamDrafts++; }
      });
      A.forEach(function (a) {
        var o = rowOf(a[field] || 'غير محدد');
        o.att++;
        var selfA = !!a._tlSelf;
        if (selfA) o.ownAtt++; else o.teamAtt++;
        if (a.empId) o.people['i' + normText(a.empId)] = 1; else if (a.name) o.people[nameKey(a.name)] = 1;
        if (a.outMin != null) {
          o.complete++;
          if (selfA) o.ownCheckouts++; else o.teamCheckouts++;
          var d = a.outMin - a.inMin; if (d < 0) d += 1440;
          if (d > 0) { o.durs.push(d); if (selfA) { o.ownDurSum += d; o.ownDurN++; } else { o.teamDurSum += d; o.teamDurN++; } }
        } else o.open++;
      });
      return Object.keys(map).map(function (k) {
        var o = map[k];
        o.peopleCount = Object.keys(o.people).length;
        o.teamCount = Math.max(0, o.peopleCount - (o.ownVisits || o.ownAtt ? 1 : 0));
        o.areasCount = Object.keys(o.areas).length;
        o.avgDur = o.durs.length ? o.durs.reduce(function (s3, x) { return s3 + x; }, 0) / o.durs.length : null;
        o.ownMatchPct = (o.ownMatch + o.ownMismatch) ? Math.round(o.ownMatch / (o.ownMatch + o.ownMismatch) * 1000) / 10 : null;
        o.teamMatchPct = (o.teamMatch + o.teamMismatch) ? Math.round(o.teamMatch / (o.teamMatch + o.teamMismatch) * 1000) / 10 : null;
        o.ownAvgDur = o.ownDurN ? o.ownDurSum / o.ownDurN : null;
        o.teamAvgDur = o.teamDurN ? o.teamDurSum / o.teamDurN : null;
        o.teamPerRep = o.teamCount > 0 ? Math.round(o.teamVisits / o.teamCount * 10) / 10 : null;
        o.ownVsTeam = (o.teamPerRep > 0) ? Math.round(o.ownVisits / o.teamPerRep * 100) / 100 : null;
        return o;
      }).sort(function (a, b) { return b.visits - a.visits || String(a.key).localeCompare(String(b.key), 'ar'); });
    }

    return {
      kpi: kpi,
      byTL: scopeAgg('tl'),
      byArea: scopeAgg('area'),
      scope: {
        tl: tlSel, area: areaSel, hc: !!hc, hcTotal: hc ? hc.total : 0,
        unknownTl: V.filter(function (v) { return v.tl === 'غير محدد'; }).length,
        derivedTl: V.filter(function (v) { return v._tlDerived; }).length,
        hasTlColumn: hc ? !!hc.hasTlColumn : false,
        unknownArea: V.filter(function (v) { return v.area === 'غير محدد'; }).length,
        tlCount: hc ? hc.tls.length : 0, areaCount: hc ? hc.areas.length : 0
      },
      people: personList.sort(function (a, b) { return b.visits - a.visits || a.name.localeCompare(b.name, 'ar'); }),
      compliance: compliance,
      daily: daily,
      byGov: byGov,
      types: types,
      typeList: typeList,
      byRegion: byRegion,
      timeline: timeline,
      vtypeByRep: vtypeByRep,
      visits: V,
      attendance: A,
      coverage: {
        total: planPeople.length,
        covered: covCovered,
        noVisit: covNoVisit,
        unmatched: covUnmatched,
        all: covAll,
        missingDays: covMissingDays,
        plannedDays: covPlannedDays,
        statusRows: covStatusRows,
        statusNoVisit: covStatusNoVisit,
        pct: planPeople.length ? Math.round((covCovered / planPeople.length) * 1000) / 10 : null
      },
      threshold: threshold,
      thresholdWide: thresholdWide,
      reviewList: wideExcess,
      totals: {
        match: V.filter(function (v) { return v._cls && v._cls.kind === 'match'; }).length,
        mismatch: V.filter(function (v) { return v._cls && v._cls.kind === 'mismatch'; }).length,
        review: V.filter(function (v) { return v._cls && v._cls.kind === 'review'; }).length,
        missing: V.filter(function (v) { return !v._cls || v._cls.kind === 'missing'; }).length,
        withCoord: V.filter(function (v) { return !!v.coord; }).length,
        withPlan: V.filter(function (v) { return !!v._planned; }).length,
        withDist: V.filter(function (v) { return v.dist != null; }).length,
        srcPlan: src.plan, srcSystem: src.system, srcDir: src.directory, srcEntity: src.entities, unverified: src.unverified,
        matchC: V.filter(function (v) { return v._cls && v._cls.kind === 'match' && v._cls.tier !== 'wide'; }).length,
        mismatchC: V.filter(function (v) { return v._cls && v._cls.kind === 'mismatch' && v._cls.tier !== 'wide'; }).length,
        matchL: V.filter(function (v) { return v._cls && v._cls.kind === 'match' && v._cls.tier === 'wide'; }).length,
        mismatchL: V.filter(function (v) { return v._cls && v._cls.kind === 'mismatch' && v._cls.tier === 'wide'; }).length,
        wideExcess: wideExcess.length,
        pctC: (V.filter(function (v) { return v._cls && (v._cls.kind === 'match' || v._cls.kind === 'mismatch') && v._cls.tier !== 'wide'; }).length)
          ? Math.round(V.filter(function (v) { return v._cls && v._cls.kind === 'match' && v._cls.tier !== 'wide'; }).length /
            V.filter(function (v) { return v._cls && (v._cls.kind === 'match' || v._cls.kind === 'mismatch') && v._cls.tier !== 'wide'; }).length * 1000) / 10 : null,
        pctL: (V.filter(function (v) { return v._cls && (v._cls.kind === 'match' || v._cls.kind === 'mismatch') && v._cls.tier === 'wide'; }).length)
          ? Math.round(V.filter(function (v) { return v._cls && v._cls.kind === 'match' && v._cls.tier === 'wide'; }).length /
            V.filter(function (v) { return v._cls && (v._cls.kind === 'match' || v._cls.kind === 'mismatch') && v._cls.tier === 'wide'; }).length * 1000) / 10 : null,
        pctAll: (V.filter(function (v) { return v._cls && (v._cls.kind === 'match' || v._cls.kind === 'mismatch'); }).length)
          ? Math.round(V.filter(function (v) { return v._cls && v._cls.kind === 'match'; }).length /
            V.filter(function (v) { return v._cls && (v._cls.kind === 'match' || v._cls.kind === 'mismatch'); }).length * 1000) / 10 : null,
        hoursAvg: hoursAvg, hoursMedian: hoursMedian, hoursOpen: hoursOpen, hoursCount: hoursList.length
      }
    };
  }

  return {
    clean: clean, west: west, normText: normText, toks: toks,
    parseDateCell: parseDateCell, parseTimeCell: parseTimeCell, parseDurationCell: parseDurationCell,
    parseCoord: parseCoord, haversine: haversine,
    buildLocIndex: buildLocIndex, buildEntityIndex: buildEntityIndex, matchEntity: matchEntity,
    toVisits: toVisits, toAttendance: toAttendance, toPlan: toPlan, matchPlan: matchPlan, parsePair: parsePair, analyze: analyze, toHC: toHC,
    fmtTime: fmtTime, fmtDuration: fmtDuration, pad: pad
  };
});
