/* Aman Outdoor Location - employee lite app (places-lite) */
(function () {
'use strict';
var GEO = window.LITE_GEO || { order: [], g: {} };

/* ---------------- tiny helpers ---------------- */
function $(s, r) { return (r || document).querySelector(s); }
function app() { return document.getElementById('app'); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function n2(n) { try { return Number(n || 0).toLocaleString('en-US'); } catch (e) { return String(n || 0); } }
function pad(n) { return n < 10 ? '0' + n : '' + n; }
function dmy(t) { var d = new Date(t); if (isNaN(d)) return ''; return pad(d.getDate()) + '-' + pad(d.getMonth() + 1) + '-' + d.getFullYear(); }
function hm(t) { var d = new Date(t); if (isNaN(d)) return ''; return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
function isoDay(t) { var d = new Date(t); if (isNaN(d)) return ''; return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function norm(s) {
  s = String(s == null ? '' : s);
  s = s.replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ئؤ]/g, function (c) { return c === 'ئ' ? 'ي' : 'و'; });
  s = s.replace(/[٠-٩]/g, function (c) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)); });
  return s.replace(/\s+/g, ' ').trim().toLowerCase();
}
function digitsOnly(s) { return String(s || '').replace(/\D+/g, ''); }
function waNum(p) { var d = digitsOnly(p); if (!d) return ''; if (d.indexOf('00') === 0) d = d.slice(2); if (d.charAt(0) === '0') d = '20' + d.slice(1); return d; }
function toast(msg) {
  var t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.className = 'on';
  clearTimeout(toast._t); toast._t = setTimeout(function () { t.className = ''; }, 2600);
}

/* ---------------- icons ---------------- */
var IC = {
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
  users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M2.5 20c0-3.3 2.9-5.4 6.5-5.4s6.5 2.1 6.5 5.4"/><path d="M17 5.3a3 3 0 0 1 0 5.4M18.4 14.9c2 .6 3.3 2.2 3.3 4.4"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 8.9 19a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 5 8.9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M22 16.9v2.1a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 3.2 2 2 0 0 1 4.1 1h2.1a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L7.5 8.6a16 16 0 0 0 6 6l1-1a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.6 2z"/></svg>',
  wa: '<svg viewBox="0 0 24 24"><path d="M20.5 3.5A11 11 0 0 0 3.2 16.6L2 22l5.5-1.2A11 11 0 0 0 20.5 3.5z"/><path d="M8.4 7.9c.2-.4.4-.4.7-.4h.6c.2 0 .5 0 .7.5l.8 1.9c.1.2 0 .4-.1.6l-.5.6c-.1.2-.2.3 0 .6.5.8 1.3 1.6 2.2 2 .3.1.4.1.6-.1l.7-.8c.2-.2.3-.2.6-.1l1.8.9c.3.1.4.2.4.4 0 .5-.1 1.2-.5 1.6-.4.5-1.2.9-2 .9-1.5 0-3.7-1.1-5.2-2.6-1.2-1.3-2.1-2.9-2.1-4.2 0-.8.3-1.5.7-1.9z"/></svg>',
  map: '<svg viewBox="0 0 24 24"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/></svg>',
  cam: '<svg viewBox="0 0 24 24"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="3.6"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  dl: '<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 15h6M9 11h3"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>',
  excel: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8l8 8M16 8l-8 8"/></svg>',
  building: '<svg viewBox="0 0 24 24"><path d="M3 21h18M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>'
};

/* ---------------- storage ---------------- */
var K = { cfg: 'pll1.cfg', places: 'pll1.places', visits: 'pll1.visits', xo: 'pll1.xo' };
function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast(L('مساحة التخزين على الموبايل مليانة. نزّل نسخة احتياطية وامسح صور قديمة.', 'Phone storage is full. Download a backup and remove old photos.')); return false; } }

var cfg = Object.assign({ lang: 'ar', theme: 'light', lastBackup: '', remind: '7' }, load(K.cfg, {}));
var places = load(K.places, []);
var visits = load(K.visits, []);
if (!Array.isArray(places)) places = [];
if (!Array.isArray(visits)) visits = [];

/* photos: IndexedDB key -> dataURL */
var DB = null;
function db() {
  if (DB) return DB;
  DB = new Promise(function (res, rej) {
    try {
      var r = indexedDB.open('placesLite', 1);
      r.onupgradeneeded = function () { var d = r.result; if (!d.objectStoreNames.contains('ph')) d.createObjectStore('ph'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    } catch (e) { rej(e); }
  });
  return DB;
}
function idbPut(k, v) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction('ph', 'readwrite'); t.objectStore('ph').put(v, k); t.oncomplete = res; t.onerror = function () { rej(t.error); }; }); }); }
function idbGet(k) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction('ph', 'readonly'), q = t.objectStore('ph').get(k); q.onsuccess = function () { res(q.result || ''); }; q.onerror = function () { rej(q.error); }; }); }); }
function idbDel(k) { return db().then(function (d) { return new Promise(function (res) { var t = d.transaction('ph', 'readwrite'); t.objectStore('ph').delete(k); t.oncomplete = res; t.onerror = res; }); }); }
function photoCache() { if (!photoCache.c) photoCache.c = Object.create(null); return photoCache.c; }
function getPhoto(k) {
  var c = photoCache();
  if (c[k]) return Promise.resolve(c[k]);
  return idbGet(k).then(function (v) { c[k] = v; return v; });
}

/* ---------------- language ---------------- */
function L(ar, en) { return cfg.lang === 'ar' ? ar : en; }
function dir() { return cfg.lang === 'ar' ? 'rtl' : 'ltr'; }
function setLang(l) { cfg.lang = l; save(K.cfg, cfg); document.documentElement.lang = l; document.documentElement.dir = dir(); render(); }
function setTheme(t) { cfg.theme = t; save(K.cfg, cfg); document.documentElement.setAttribute('data-theme', t); render(); }

/* ---------------- geo data ---------------- */
var TYPES = [
  ['government', 'جهات حكومية', 'Government'],
  ['school', 'مدارس', 'Schools'],
  ['hospital', 'مستشفيات', 'Hospitals'],
  ['other', 'أخرى', 'Other']
];
/* types saved before 22 Dec 2026 — kept only so old places still show their own type */
var OLD_TYPES = [
  ['utility', 'مرافق وشركات حكومية', 'Utilities'],
  ['clinic', 'عيادات', 'Clinics'],
  ['lab', 'معامل', 'Labs'],
  ['pharmacy', 'صيدليات', 'Pharmacies'],
  ['dentist', 'أطباء أسنان', 'Dentists'],
  ['physio', 'علاج طبيعي', 'Physiotherapy'],
  ['doctor', 'أطباء', 'Doctors'],
  ['club', 'نوادي', 'Clubs'],
  ['university', 'جامعات', 'Universities'],
  ['factory', 'مصانع وشركات', 'Factories'],
  ['industrial_zone', 'مناطق صناعية', 'Industrial zones']
];
var TIC = {
  government: '<svg viewBox="0 0 24 24"><path d="M3 21h18M4 21V10l8-5 8 5v11"/><path d="M9 21v-5h6v5"/><path d="M7 13h.01M12 13h.01M17 13h.01"/></svg>',
  utility: '<svg viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/></svg>',
  hospital: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M12 9v7M8.5 12.5h7"/></svg>',
  school: '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M8 7h7M8 11h5"/></svg>',
  clinic: '<svg viewBox="0 0 24 24"><path d="M6 3v5a6 6 0 0 0 12 0V3"/><path d="M12 14v3a4 4 0 0 0 8 0v-1"/><circle cx="20" cy="13" r="1.6"/></svg>',
  lab: '<svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v6l-5.2 8.4A2.4 2.4 0 0 0 6.8 21h10.4a2.4 2.4 0 0 0 2-3.6L14 9V3"/><path d="M7.5 15h9"/></svg>',
  pharmacy: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="8" rx="4"/><path d="M12 8v8"/></svg>',
  dentist: '<svg viewBox="0 0 24 24"><path d="M7 3.5c2.2 0 2.6 1.2 5 1.2s2.8-1.2 5-1.2c2 0 3 1.6 3 4 0 3-1.4 4-2 7.5-.4 2.4-.8 6-2.3 6-1.4 0-1.3-4.5-3.7-4.5S10.7 21 9.3 21c-1.5 0-1.9-3.6-2.3-6C6.4 11.5 5 10.5 5 7.5c0-2.4 1-4 2-4z"/></svg>',
  physio: '<svg viewBox="0 0 24 24"><path d="M3 12h4l2-6 3 12 2.5-7 1.8 4H21"/></svg>',
  doctor: '<svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="3.4"/><path d="M3.5 20c0-3.4 2.9-5.6 6.5-5.6 1.5 0 2.8.4 3.9 1.1"/><path d="M17.5 13.5v6M14.5 16.5h6"/></svg>',
  club: '<svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h11l-2 3.5L16 11H5"/></svg>',
  university: '<svg viewBox="0 0 24 24"><path d="M2 9l10-4 10 4-10 4z"/><path d="M6 11v5c0 1.6 2.7 3 6 3s6-1.4 6-3v-5"/></svg>',
  factory: '<svg viewBox="0 0 24 24"><path d="M3 21h18V10l-6 3V9l-6 3V3H3z"/><path d="M7 17h.01M12 17h.01M17 17h.01"/></svg>',
  industrial_zone: '<svg viewBox="0 0 24 24"><path d="M3 21V8l5 3V8l5 3V5l8 5v11z"/><path d="M7 17h10"/></svg>',
  other: '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/></svg>'
};
function typeIcon(k) { return TIC[k] || TIC.other; }
var STAGES = [['', 'كل المراحل', 'All stages'], ['ابتدائي', 'ابتدائي', 'Primary'], ['إعدادي', 'إعدادي', 'Preparatory'], ['ثانوي', 'ثانوي', 'Secondary'], ['أخرى', 'أخرى', 'Other']];
var RATES = [['hi', 'مهم', 'Important'], ['mid', 'أقل أهمية', 'Less important'], ['lo', 'مش مستهدف', 'Not a target']];
function typeLabel(k) { var t = TYPES.concat(OLD_TYPES).filter(function (x) { return x[0] === k; })[0] || TYPES[TYPES.length - 1]; return L(t[1], t[2]); }
function isOldType(k) { return !!OLD_TYPES.filter(function (x) { return x[0] === k; })[0]; }
function typeChips(k) {
  var list = TYPES.slice();
  if (k && !TYPES.filter(function (x) { return x[0] === k; }).length) {
    var o = OLD_TYPES.filter(function (x) { return x[0] === k; })[0];
    if (o) list = [o].concat(list);
  }
  return list;
}
function typeFull(k, extra) { var b = typeLabel(k); return extra ? b + ' — ' + extra : b; }
function stageLabel(k) { var t = STAGES.filter(function (x) { return x[0] === k; })[0]; return t ? L(t[1], t[2]) : (k || ''); }
function rateLabel(k) { var t = RATES.filter(function (x) { return x[0] === k; })[0]; return t ? L(t[1], t[2]) : ''; }
function govOf(slug) { return GEO.g[slug] || null; }
function govName(slug) { var g = govOf(slug); return g ? L(g.ar, g.en) : (slug || ''); }
function centerOf(slug, cid) {
  var g = govOf(slug); if (!g) return null;
  var c = g.c.filter(function (x) { return String(x[0]) === String(cid); })[0];
  return c ? { id: c[0], ar: c[1], en: c[2], type: c[3] } : null;
}
function centerName(slug, cid) { var c = centerOf(slug, cid); return c ? L(c.ar, c.en || c.ar) : ''; }
function visitCenter(v) { return centerName(v.gov, v.u) || (v.source === 'places2' ? v.u : ''); }
function villagesOf(slug, cid) { var g = govOf(slug); if (!g) return []; return (g.v[String(cid)] || []); }

/* ---------------- router ---------------- */
var ROUTE = { name: 'home', p: {} };
var STACK = [];
function go(name, p) { STACK.push({ name: ROUTE.name, p: ROUTE.p }); ROUTE = { name: name, p: p || {} }; render(); window.scrollTo(0, 0); }
function back() { var prev = STACK.pop() || { name: 'home', p: {} }; ROUTE = prev; render(); window.scrollTo(0, 0); }
function tab(name) { STACK = []; ROUTE = { name: name, p: {} }; render(); window.scrollTo(0, 0); }

/* ---------------- data access ---------------- */
function placeById(id) { return places.filter(function (p) { return p.id === id; })[0] || null; }
function visitsOfPlace(id) { return visits.filter(function (v) { return v.placeId === id; }).sort(function (a, b) { return new Date(b.t) - new Date(a.t); }); }
function sortedPlaces() { return places.slice().sort(function (a, b) { return new Date(b.created) - new Date(a.created); }); }
function peopleCount() { var n = 0; visits.forEach(function (v) { n += (v.people || []).length; }); return n; }
function allPeople() {
  var out = [];
  visits.forEach(function (v) {
    (v.people || []).forEach(function (p) {
      if (!(p.contact || '').trim() && !(p.cphone || '').trim() && !(p.note || '').trim() && !(p.occ || '').trim()) return;
      out.push({ name: (p.contact || '').trim(), phone: (p.cphone || '').trim(), job: (p.occ || '').trim(), note: (p.note || '').trim(), place: v.n, placeId: v.placeId, gov: v.gov, u: v.u, v: v.v, t: v.t, who: v.who, visitId: v.id });
    });
  });
  return out;
}
function groupedPeople(list) {
  var map = {}, order = [];
  list.slice().sort(function (a, b) { return new Date(a.t) - new Date(b.t); }).forEach(function (p) {
    var key = norm(p.name) + '|' + digitsOnly(p.phone);
    if (!map[key]) { map[key] = { name: p.name, phone: p.phone, job: p.job, notes: [], last: p, count: 0 }; order.push(key); }
    var m = map[key];
    m.count++;
    if (!m.job && p.job) m.job = p.job;
    if (p.note && m.notes.indexOf(p.note) < 0) m.notes.push(p.note);
    if (new Date(p.t) >= new Date(m.last.t)) m.last = p;
  });
  return order.map(function (k) { return map[k]; }).sort(function (a, b) { return new Date(b.last.t) - new Date(a.last.t); });
}

/* ---------------- shell ---------------- */
function header() {
  var t = L('إضافة جهة', 'Add a place');
  if (ROUTE.name === 'add') t = L('جهة جديدة', 'New place');
  if (ROUTE.name === 'place') { var p = placeById(ROUTE.p.id); t = p ? p.n : L('الجهة', 'Place'); }
  if (ROUTE.name === 'visit') t = L('زيارة جديدة', 'New visit');
  if (ROUTE.name === 'vdetail') t = L('تفاصيل الزيارة', 'Visit details');
  if (ROUTE.name === 'visits') t = L('زيارتي', 'My visits');
  if (ROUTE.name === 'people') t = L('الأشخاص', 'People');
  if (ROUTE.name === 'settings') t = L('الإعدادات', 'Settings');
  var canBack = ['add', 'place', 'visit', 'vdetail'].indexOf(ROUTE.name) >= 0;
  return '<header class="hdr">' +
    (canBack ? '<button class="iconbtn" data-act="back" aria-label="' + esc(L('رجوع', 'Back')) + '">' + IC.back + '</button>'
      : '<div class="brand">' + IC.building + '</div>') +
    '<div class="ttl"><h1>' + esc(t) + '</h1><div class="sub">' + esc(L('Outdoor Visit — نسخة الموظف', 'Outdoor Visit — employee version')) + '</div></div>' +
    '</header>';
}
function nav() {
  var items = [['home', L('إضافة', 'Add'), IC.plus], ['visits', L('زيارتي', 'My visits'), IC.pin], ['people', L('الأشخاص', 'People'), IC.users], ['settings', L('الإعدادات', 'Settings'), IC.gear]];
  var active = ROUTE.name;
  if (['add', 'place', 'visit', 'vdetail'].indexOf(active) >= 0) active = 'home';
  return '<nav class="tabs">' + items.map(function (it) {
    return '<button class="tb' + (active === it[0] ? ' on' : '') + '" data-act="tab" data-id="' + it[0] + '">' + it[2] + '<span>' + esc(it[1]) + '</span></button>';
  }).join('') + '</nav>';
}
function render() {
  document.documentElement.lang = cfg.lang;
  document.documentElement.dir = dir();
  document.documentElement.setAttribute('data-theme', cfg.theme);
  var body = '';
  if (ROUTE.name === 'home') body = viewHome();
  else if (ROUTE.name === 'add') body = viewAdd();
  else if (ROUTE.name === 'place') body = viewPlace(ROUTE.p.id);
  else if (ROUTE.name === 'visit') body = viewVisit(ROUTE.p.id);
  else if (ROUTE.name === 'vdetail') body = viewVisitDetail(ROUTE.p.id);
  else if (ROUTE.name === 'visits') body = viewVisits();
  else if (ROUTE.name === 'people') body = viewPeople();
  else if (ROUTE.name === 'settings') body = viewSettings();
  app().innerHTML = header() + '<main>' + body + '</main>' + nav();
  if (ROUTE.name === 'vdetail') hydratePhotos();
  if (ROUTE.name === 'place') hydratePhotos();
}

/* ---------------- home ---------------- */
var HSEARCH = '';
function viewHome() {
  var list = sortedPlaces();
  var q = norm(HSEARCH);
  if (q) list = list.filter(function (p) { return norm(p.n + ' ' + (p.catName || '') + ' ' + p.v + ' ' + p.addr + ' ' + p.phone + ' ' + centerName(p.gov, p.u) + ' ' + govName(p.gov)).indexOf(q) >= 0; });
  var h = '';
  h += '<div class="stats">' +
    '<div class="stat"><b>' + n2(places.length) + '</b><span>' + esc(L('جهاتي', 'My places')) + '</span></div>' +
    '<div class="stat"><b>' + n2(visits.length) + '</b><span>' + esc(L('الزيارات', 'Visits')) + '</span></div>' +
    '<div class="stat"><b>' + n2(peopleCount()) + '</b><span>' + esc(L('الأشخاص', 'People')) + '</span></div>' +
    '</div>';
  h += '<div class="fabline"><button class="btn primary block" data-act="goAdd">' + IC.plus + esc(L('إضافة جهة جديدة', 'Add a new place')) + '</button></div>';
  if (!places.length) {
    h += '<div class="card"><div class="empty">' + IC.pin +
      '<b>' + esc(L('مفيش جهات لسه', 'No places yet')) + '</b>' +
      '<div class="small">' + esc(L('اضغط «إضافة جهة جديدة» واختار المحافظة والمركز والقرية، واكتب اسم الجهة.', 'Tap “Add a new place”, pick the governorate, center and village, then type the name.')) + '</div>' +
      '</div></div>';
    return h;
  }
  h += '<div class="card tight"><label class="field" style="margin:0"><span>' + esc(L('دوّر في جهاتك', 'Search your places')) + '</span>' +
    '<input class="in" id="hsearch" value="' + esc(HSEARCH) + '" placeholder="' + esc(L('اسم الجهة أو القرية أو التليفون', 'Name, village or phone')) + '" data-input="hsearch"/></label></div>';
  if (!list.length) { h += '<div class="card"><div class="empty"><b>' + esc(L('مفيش نتيجة', 'No match')) + '</b></div></div>'; return h; }
  h += '<div class="list">' + list.map(function (p) {
    var vs = visitsOfPlace(p.id);
    return '<button class="item" data-act="openPlace" data-id="' + esc(p.id) + '">' +
      '<span class="ic">' + IC.pin + '</span>' +
      '<span class="bd"><span class="nm">' + esc(p.n) + '</span>' +
      '<span class="mt">' + esc([p.v, centerName(p.gov, p.u), govName(p.gov)].filter(Boolean).join(' · ')) + '</span>' +
      '<span class="mt"><span class="tag">' + esc(typeFull(p.cat, p.catName)) + '</span>' + (p.stage ? ' <span class="tag gold">' + esc(stageLabel(p.stage)) + '</span>' : '') + '</span></span>' +
      '<span class="end"><b' + (vs.length ? '' : ' class="z"') + '>' + n2(vs.length) + '</b>' + '&nbsp;' + esc(L('زيارة', 'visits')) + '</span>' +
      '</button>';
  }).join('') + '</div>';
  return h;
}

/* ---------------- confirm sheet ---------------- */
function confirmSheet(title, msg, okLabel, danger, cb) {
  var d = document.createElement('div');
  d.className = 'sheet';
  d.innerHTML = '<div class="inner"><h3>' + esc(title) + '</h3><p>' + esc(msg || '') + '</p>' +
    '<div class="btnrow"><button class="btn ghost" data-c="0">' + esc(L('إلغاء', 'Cancel')) + '</button>' +
    '<button class="btn ' + (danger ? 'danger solid' : 'primary') + '" data-c="1">' + esc(okLabel) + '</button></div></div>';
  document.body.appendChild(d);
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-c]');
    if (e.target === d || (b && b.dataset.c === '0')) { d.remove(); return; }
    if (b && b.dataset.c === '1') { d.remove(); cb(); }
  });
}
function photoSheet(src) {
  var d = document.createElement('div');
  d.className = 'sheet';
  d.style.alignItems = 'center';
  d.innerHTML = '<div class="inner" style="background:transparent;padding:0"><img src="' + src + '" style="width:100%;border-radius:14px;display:block"/></div>';
  document.body.appendChild(d);
  d.addEventListener('click', function () { d.remove(); });
}

/* ---------------- add / edit place ---------------- */
var F = null;
function freshForm() { return { gov: '', cid: '', village: '', other: false, villageText: '', cat: '', catName: '', stage: '', name: '', phone: '', addr: '' }; }
function viewAdd() {
  var editing = ROUTE.p && ROUTE.p.id ? placeById(ROUTE.p.id) : null;
  if (!F) {
    F = freshForm();
    if (editing) { F.gov = editing.gov; F.cid = String(editing.u); F.village = editing.v || ''; F.cat = editing.cat; F.catName = editing.catName || ''; F.stage = editing.stage || ''; F.name = editing.n || ''; F.phone = editing.phone || ''; F.addr = editing.addr || ''; }
  }
  var g = govOf(F.gov);
  var centers = g ? g.c.slice() : [];
  var vills = F.cid ? villagesOf(F.gov, F.cid) : [];
  var h = '';
  h += '<div class="card">';
  h += '<div class="h2">' + esc(L('مكان الجهة', 'Where is it')) + '</div>';
  h += '<label class="field"><span>' + esc(L('المحافظة', 'Governorate')) + ' <span class="req">*</span></span><select class="in" data-sel="gov">' +
    '<option value="">' + esc(L('اختار المحافظة', 'Choose governorate')) + '</option>' +
    GEO.order.map(function (s) { return '<option value="' + s + '"' + (s === F.gov ? ' selected' : '') + '>' + esc(L(GEO.g[s].ar, GEO.g[s].en)) + '</option>'; }).join('') +
    '</select></label>';
  h += '<label class="field"><span>' + esc(L('المركز / القسم', 'Center / district')) + ' <span class="req">*</span></span><select class="in" data-sel="cid"' + (F.gov ? '' : ' disabled') + '>' +
    '<option value="">' + esc(F.gov ? L('اختار المركز', 'Choose center') : L('اختار المحافظة الأول', 'Choose governorate first')) + '</option>' +
    centers.map(function (c) { return '<option value="' + c[0] + '"' + (String(c[0]) === String(F.cid) ? ' selected' : '') + '>' + esc(L(c[1], c[2] || c[1])) + '</option>'; }).join('') +
    '</select></label>';
  var vOpts = '<option value="">' + esc(L('— اختياري —', '— optional —')) + '</option>' +
    vills.map(function (v) { return '<option value="' + esc(v) + '"' + (v === F.village ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') +
    '<option value="__other"' + (F.other ? ' selected' : '') + '>' + esc(L('قرية تانية (اكتبها)', 'Other village (type it)')) + '</option>';
  h += '<label class="field"><span>' + esc(L('القرية', 'Village')) + ' <span class="mut small">' + esc(L('اختياري', 'optional')) + '</span></span><select class="in" data-sel="village"' + (F.cid ? '' : ' disabled') + '>' + (F.cid ? vOpts : '<option value="">' + esc(L('اختار المركز الأول', 'Choose center first')) + '</option>') + '</select></label>';
  if (F.other) h += '<label class="field"><span>' + esc(L('اسم القرية', 'Village name')) + '</span><input class="in" data-input="villageText" value="' + esc(F.villageText) + '" placeholder="' + esc(L('اكتب اسم القرية', 'Type the village name')) + '"/></label>';
  if (F.cid && !vills.length) h += '<div class="hint">' + esc(L('المركز ده مفيش ليه قرى مسجلة، اكتب اسم القرية لو محتاج.', 'No villages on record for this center; type the name if you need it.')) + '</div>';
  h += '</div>';

  h += '<div class="card"><div class="h2">' + esc(L('نوع الجهة', 'Place type')) + ' <span class="req">*</span></div><div class="chips">' +
    typeChips(F.cat).map(function (t) {
      return '<button class="chip' + (F.cat === t[0] ? ' on' : '') + '" data-act="pickCat" data-id="' + t[0] + '">' + typeIcon(t[0]) + esc(L(t[1], t[2])) + (isOldType(t[0]) ? ' <span class="chipcur">' + esc(L('(الحالي)', '(current)')) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  h += '<label class="field" style="margin:12px 0 0"><span>' + esc(L('اسم النوع (اختياري)', 'Type name (optional)')) + '</span><input class="in" data-input="catName" maxlength="40" value="' + esc(F.catName) + '" placeholder="' + esc(L('مثال: معهد أزهري / مركز أشعة', 'e.g. Azhari institute / radiology center')) + '"/></label>';
  h += '<div class="hint" style="margin-top:6px">' + esc(L('اكتب اسم النوع بنفسك لو مش في الاختيارات اللي فوق.', 'Type the type name yourself if it is not in the list above.')) + '</div>';
  if (F.cat === 'school') {
    h += '<div class="h2" style="margin-top:14px">' + esc(L('المرحلة', 'Stage')) + '</div><div class="chips">' +
      STAGES.slice(1).map(function (s) { return '<button class="chip' + (F.stage === s[0] ? ' on' : '') + '" data-act="pickStage" data-id="' + esc(s[0]) + '">' + esc(L(s[1], s[2])) + '</button>'; }).join('') + '</div>';
  }
  h += '</div>';

  h += '<div class="card"><div class="h2">' + esc(L('بيانات الجهة', 'Place details')) + '</div>';
  h += '<label class="field"><span>' + esc(L('اسم الجهة', 'Place name')) + ' <span class="req">*</span></span><input class="in" data-input="name" value="' + esc(F.name) + '" placeholder="' + esc(L('مثال: مدرسة النور الابتدائية', 'e.g. Al Nour primary school')) + '"/></label>';
  h += '<label class="field"><span>' + esc(L('التليفون', 'Phone')) + ' <span class="mut small">' + esc(L('اختياري', 'optional')) + '</span></span><input class="in" type="tel" inputmode="tel" data-input="phone" value="' + esc(F.phone) + '" placeholder="01xxxxxxxxx"/></label>';
  h += '<label class="field" style="margin-bottom:0"><span>' + esc(L('العنوان / علامة مميزة', 'Address / landmark')) + ' <span class="mut small">' + esc(L('اختياري', 'optional')) + '</span></span><textarea class="in" data-input="addr" placeholder="' + esc(L('جنب الجامع الكبير…', 'Next to the grand mosque…')) + '">' + esc(F.addr) + '</textarea></label>';
  h += '</div>';
  h += '<div id="formerr"></div>';
  h += '<button class="btn primary block" data-act="savePlace">' + IC.check + esc(editing ? L('حفظ التعديل', 'Save changes') : L('حفظ الجهة', 'Save place')) + '</button>';
  return h;
}
function savePlace() {
  var editing = ROUTE.p && ROUTE.p.id ? placeById(ROUTE.p.id) : null;
  var err = '';
  if (!F.gov) err = L('اختار المحافظة', 'Choose the governorate');
  else if (!F.cid) err = L('اختار المركز', 'Choose the center');
  else if (!F.cat) err = L('اختار نوع الجهة', 'Choose the place type');
  else if (!F.name.trim()) err = L('اكتب اسم الجهة', 'Type the place name');
  var box = document.getElementById('formerr');
  if (err) { if (box) box.innerHTML = '<p class="err">' + esc(err) + '</p>'; toast(err); return; }
  var vname = F.other ? F.villageText.trim() : F.village;
  if (editing) {
    editing.gov = F.gov; editing.u = F.cid; editing.v = vname; editing.cat = F.cat; editing.catName = (F.catName || '').trim(); editing.stage = F.cat === 'school' ? F.stage : '';
    editing.n = F.name.trim(); editing.phone = F.phone.trim(); editing.addr = F.addr.trim();
    save(K.places, places);
    F = null;
    toast(L('اتحفظ التعديل', 'Changes saved'));
    STACK = [{ name: 'home', p: {} }];
    ROUTE = { name: 'place', p: { id: editing.id } };
    render(); window.scrollTo(0, 0);
    return;
  }
  var p = {
    id: uid(), n: F.name.trim(), cat: F.cat, catName: (F.catName || '').trim(), stage: F.cat === 'school' ? F.stage : '',
    gov: F.gov, u: F.cid, v: vname, addr: F.addr.trim(), phone: F.phone.trim(), created: new Date().toISOString()
  };
  places.push(p);
  if (!save(K.places, places)) { places.pop(); return; }
  F = null;
  toast(L('الجهة اتضافت', 'Place added'));
  STACK = [{ name: 'home', p: {} }];
  ROUTE = { name: 'place', p: { id: p.id } };
  render(); window.scrollTo(0, 0);
}

/* ---------------- place page ---------------- */
function placeActions(p) {
  var ph = (p.phone || '').trim();
  var h = '<div class="acts">';
  if (ph) {
    h += '<a class="btn sm" href="tel:' + esc(ph) + '">' + IC.phone + esc(L('اتصال', 'Call')) + '</a>';
    h += '<a class="btn sm" href="https://wa.me/' + esc(waNum(ph)) + '" target="_blank" rel="noopener">' + IC.wa + 'WhatsApp</a>';
  }
  var q = encodeURIComponent([p.n, p.v, centerName(p.gov, p.u), govName(p.gov)].filter(Boolean).join(' '));
  h += '<a class="btn sm" href="https://www.google.com/maps/search/?api=1&query=' + q + '" target="_blank" rel="noopener">' + IC.map + esc(L('الخريطة', 'Map')) + '</a>';
  h += '<button class="btn sm" data-act="editPlace" data-id="' + esc(p.id) + '">' + IC.edit + esc(L('تعديل', 'Edit')) + '</button>';
  h += '</div>';
  return h;
}
function viewPlace(id) {
  var p = placeById(id);
  if (!p) return '<div class="card"><div class="empty"><b>' + esc(L('الجهة مش موجودة', 'Place not found')) + '</b></div></div>';
  var vs = visitsOfPlace(p.id);
  var h = '';
  h += '<div class="card">';
  h += '<div class="h2" style="font-size:17px;margin-bottom:6px">' + esc(p.n) + '</div>';
  h += '<div class="row wrap" style="gap:6px;margin-bottom:8px"><span class="tag">' + esc(typeFull(p.cat, p.catName)) + '</span>' + (p.stage ? '<span class="tag gold">' + esc(stageLabel(p.stage)) + '</span>' : '') +
    '<span class="tag ok">' + esc(L('ضفتها بنفسك', 'Added by you')) + '</span></div>';
  h += '<div class="small mut">' + esc([p.v, centerName(p.gov, p.u), govName(p.gov)].filter(Boolean).join(' · ')) + '</div>';
  if (p.addr) h += '<div class="small mut" style="margin-top:3px">' + esc(p.addr) + '</div>';
  if (p.phone) h += '<div class="small" style="margin-top:4px;direction:ltr;text-align:start">' + esc(p.phone) + '</div>';
  h += placeActions(p);
  h += '</div>';
  h += '<button class="btn primary block fabline" data-act="newVisit" data-id="' + esc(p.id) + '">' + IC.plus + esc(L('سجّل زيارة', 'Log a visit')) + '</button>';
  h += '<div class="card"><div class="row sp"><div class="h2" style="margin:0">' + esc(L('زيارات الجهة', 'Visits here')) + '</div><span class="tag">' + n2(vs.length) + '</span></div>';
  if (!vs.length) h += '<div class="small mut" style="margin-top:8px">' + esc(L('لسه مفيش زيارات للجهة دي.', 'No visits here yet.')) + '</div>';
  else h += '<div class="list" style="margin-top:10px">' + vs.map(function (v) {
    return '<button class="item" data-act="openVisit" data-id="' + esc(v.id) + '" style="box-shadow:none">' +
      '<span class="ic">' + IC.check + '</span><span class="bd">' +
      '<span class="nm">' + esc(dmy(v.t)) + ' · ' + esc(hm(v.t)) + '</span>' +
      '<span class="mt">' + esc(v.who || '') + (v.people && v.people.length ? ' · ' + n2(v.people.length) + '&nbsp;' + esc(L('أشخاص', 'people')) : '') + '</span>' +
      (v.rate ? '<span class="mt"><span class="tag ' + (v.rate === 'hi' ? 'ok' : v.rate === 'lo' ? 'bad' : 'gold') + '">' + esc(rateLabel(v.rate)) + '</span></span>' : '') +
      '</span><span class="end">' + IC.back + '</span></button>';
  }).join('') + '</div>';
  h += '</div>';
  h += '<button class="btn danger block" data-act="delPlace" data-id="' + esc(p.id) + '">' + IC.trash + esc(L('امسح الجهة', 'Delete place')) + '</button>';
  return h;
}
function hydratePhotos() { /* placeholders replaced by JS after mount */ }

/* ---------------- visit form ---------------- */
var V = null;
function freshVisit() { return { who: '', people: [{ contact: '', cphone: '', occ: '', note: '' }], note: '', rate: '', photos: [] }; }
function viewVisit(placeId) {
  var p = placeById(placeId);
  if (!p) return '<div class="card"><div class="empty"><b>' + esc(L('الجهة مش موجودة', 'Place not found')) + '</b></div></div>';
  if (!V) V = freshVisit();
  var h = '';
  h += '<div class="card tight"><div class="row" style="gap:10px"><span class="ic" style="width:36px;height:36px;border-radius:12px;background:linear-gradient(150deg,var(--orangebg),#ffe6d3);border:1px solid var(--orangelin);display:grid;place-items:center">' + IC.pin + '</span>' +
    '<div class="grow"><div style="font-weight:700">' + esc(p.n) + '</div><div class="small mut ell">' + esc([p.v, centerName(p.gov, p.u), govName(p.gov)].filter(Boolean).join(' · ')) + '</div></div></div></div>';
  h += '<div class="card"><label class="field" style="margin-bottom:0"><span>' + esc(L('اسمك (الموظف)', 'Your name (employee)')) + ' <span class="req">*</span></span>' +
    '<input class="in" data-input="who" value="' + esc(V.who) + '" placeholder="' + esc(L('اكتب اسمك', 'Type your name')) + '"/></label></div>';

  h += '<div class="card"><div class="row sp"><div class="h2" style="margin:0">' + esc(L('الناس اللي قابلتها', 'People you met')) + '</div><span class="tag">' + n2(V.people.length) + '</span></div>';
  V.people.forEach(function (pp, i) {
    h += '<div class="person" style="margin-top:10px">';
    h += '<div class="ph"><div class="pn">' + esc(L('شخص', 'Person')) + ' ' + (i + 1) + '</div>' + (V.people.length > 1 ? '<button class="btn sm ghost" data-act="delPerson" data-id="' + i + '" style="min-height:30px;padding:0 8px;border-color:transparent;color:var(--bad)">' + IC.close + '</button>' : '') + '</div>';
    h += '<label class="field"><span>' + esc(L('الاسم', 'Name')) + '</span><input class="in" data-p="' + i + '" data-pf="contact" value="' + esc(pp.contact) + '"/></label>';
    h += '<div class="pgrid"><label class="field"><span>' + esc(L('الموبايل', 'Mobile')) + '</span><input class="in" type="tel" inputmode="tel" data-p="' + i + '" data-pf="cphone" value="' + esc(pp.cphone) + '"/></label>';
    h += '<label class="field"><span>' + esc(L('المهنة (ظهر البطاقة)', 'Job (ID card back)')) + '</span><input class="in" data-p="' + i + '" data-pf="occ" value="' + esc(pp.occ) + '"/></label></div>';
    h += '<label class="field" style="margin:9px 0 0"><span>' + esc(L('ملاحظة', 'Note')) + '</span><input class="in" data-p="' + i + '" data-pf="note" value="' + esc(pp.note) + '"/></label>';
    h += '</div>';
  });
  h += '<button class="btn sm ghost block" style="margin-top:10px" data-act="addPerson">' + IC.plus + esc(L('إضافة شخص', 'Add person')) + '</button>';
  h += '</div>';

  h += '<div class="card"><label class="field" style="margin-bottom:0"><span>' + esc(L('ملاحظة عن الزيارة', 'Note about the visit')) + '</span><textarea class="in" data-input="note" placeholder="' + esc(L('أي حاجة مهمة شوفتها', 'Anything important you saw')) + '">' + esc(V.note) + '</textarea></label></div>';

  h += '<div class="card"><div class="h2">' + esc(L('تقييم الجهة بعد الزيارة', 'Rate the place after the visit')) + ' <span class="mut small">' + esc(L('اختياري', 'optional')) + '</span></div><div class="chips">' +
    RATES.map(function (r) { return '<button class="chip' + (V.rate === r[0] ? ' on' : '') + '" data-act="pickRate" data-id="' + r[0] + '">' + esc(L(r[1], r[2])) + '</button>'; }).join('') + '</div></div>';

  h += '<div class="card"><div class="row sp"><div class="h2" style="margin:0">' + esc(L('صور المكان', 'Place photos')) + '</div><span class="tag">' + n2(V.photos.length) + '/6</span></div>' +
    '<div class="photos">' + V.photos.map(function (pid, i) {
      return '<div class="ph"><img data-photo="' + esc(pid) + '" alt=""/><button class="x" data-act="delPhoto" data-id="' + i + '">×</button></div>';
    }).join('') + '</div>' +
    (V.photos.length < 6 ? '<div class="photo-actions">' +
      '<label class="photo-pick">' + esc(L('من المعرض', 'From gallery')) + '<input type="file" accept="image/*" data-photopick="gallery" aria-label="' + esc(L('اختيار صورة من المعرض', 'Choose a photo from gallery')) + '"/></label>' +
      '<label class="photo-pick">' + esc(L('صوّر', 'Take a photo')) + '<input type="file" accept="image/*" capture="environment" data-photopick="camera" aria-label="' + esc(L('التقاط صورة بالكاميرا', 'Take a photo with camera')) + '"/></label>' +
      '</div>' : '') +
    '<div class="hint" style="margin-top:8px">' + esc(L('صور من مكان الزيارة نفسها (اختياري).', 'Photos from the place itself (optional).')) + '</div></div>';

  h += '<button class="btn primary block" data-act="saveVisit" data-id="' + esc(p.id) + '"' + (V.who.trim() ? '' : ' disabled') + '>' + IC.check + esc(L('تمت الزيارة', 'Visit done')) + '</button>';
  h += '<div class="btnrow" style="margin-top:8px"><button class="btn ghost" data-act="back">' + esc(L('إلغاء', 'Cancel')) + '</button>' +
    '<button class="btn ghost" data-act="saveVisit" data-id="' + esc(p.id) + '" data-draft="1">' + esc(L('حفظ كمسودة', 'Save draft')) + '</button></div>';
  setTimeout(fillPhotos, 0);
  return h;
}
function fillPhotos() {
  document.querySelectorAll('[data-photo]').forEach(function (img) {
    getPhoto(img.getAttribute('data-photo')).then(function (src) { if (src) img.src = src; });
  });
}
function saveVisit(placeId, draft) {
  var p = placeById(placeId);
  if (!p) return;
  if (!draft && !V.who.trim()) { toast(L('اكتب اسمك الأول', 'Type your name first')); return; }
  var people = V.people.map(function (x) {
    return { contact: (x.contact || '').trim(), cphone: (x.cphone || '').trim(), occ: (x.occ || '').trim(), note: (x.note || '').trim() };
  }).filter(function (x) { return x.contact || x.cphone || x.occ || x.note; });
  var rec = {
    id: uid(), t: new Date().toISOString(), placeId: p.id, n: p.n, cat: p.cat, catName: p.catName || '', stage: p.stage || '',
    gov: p.gov, u: p.u, v: p.v || '', addr: p.addr || '', who: V.who.trim(),
    people: people, note: (V.note || '').trim(), rate: V.rate || '', photos: V.photos.slice(), draft: !!draft
  };
  visits.push(rec);
  if (!save(K.visits, visits)) { visits.pop(); return; }
  V = null;
  toast(draft ? L('اتحفظت كمسودة', 'Saved as draft') : L('الزيارة اتسجلت', 'Visit saved'));
  STACK = [{ name: 'home', p: {} }];
  ROUTE = { name: 'vdetail', p: { id: rec.id } };
  render(); window.scrollTo(0, 0);
}

/* ---------------- visit details ---------------- */
function viewVisitDetail(id) {
  var v = visits.filter(function (x) { return x.id === id; })[0];
  if (!v) return '<div class="card"><div class="empty"><b>' + esc(L('الزيارة مش موجودة', 'Visit not found')) + '</b></div></div>';
  var h = '';
  h += '<div class="card">';
  h += '<div class="h2" style="font-size:17px">' + esc(v.n) + '</div>';
  h += '<div class="small mut">' + esc([v.v, visitCenter(v), govName(v.gov)].filter(Boolean).join(' · ')) + '</div>';
  h += '<div class="row wrap" style="gap:6px;margin-top:8px"><span class="tag">' + esc(typeFull(v.cat, v.catName)) + '</span>' + (v.stage ? '<span class="tag gold">' + esc(stageLabel(v.stage)) + '</span>' : '') +
    (v.rate ? '<span class="tag ' + (v.rate === 'hi' ? 'ok' : v.rate === 'lo' ? 'bad' : 'gold') + '">' + esc(rateLabel(v.rate)) + '</span>' : '') + '</div>';
  if (v.source === 'places2' && v.addr) h += '<div class="small mut" style="margin-top:4px">' + esc(v.addr) + '</div>';
  h += '<div class="hr"></div>';
  h += '<div class="kv"><span class="k">' + esc(L('التاريخ', 'Date')) + '</span><span class="v">' + esc(dmy(v.t)) + ' · ' + esc(hm(v.t)) + '</span></div>';
  h += '<div class="kv"><span class="k">' + esc(L('الموظف', 'Employee')) + '</span><span class="v">' + esc(v.who || '—') + '</span></div>';
  if (v.note) h += '<div class="kv"><span class="k">' + esc(L('ملاحظة', 'Note')) + '</span><span class="v">' + esc(v.note) + '</span></div>';
  h += '</div>';
  if (v.people && v.people.length) {
    h += '<div class="card"><div class="h2">' + esc(L('الأشخاص', 'People')) + ' (' + n2(v.people.length) + ')</div>';
    v.people.forEach(function (pp) {
      h += '<div class="person"><div class="pn">' + esc(pp.contact || L('بدون اسم', 'No name')) + '</div>';
      if (pp.occ) h += '<div class="small mut">' + esc(pp.occ) + '</div>';
      if (pp.cphone) h += '<div class="small" style="direction:ltr;text-align:start">' + esc(pp.cphone) + '</div>';
      if (pp.note) h += '<div class="small mut">' + esc(pp.note) + '</div>';
      if (pp.cphone) h += '<div class="acts"><a class="btn sm" href="tel:' + esc(pp.cphone) + '">' + IC.phone + esc(L('اتصال', 'Call')) + '</a><a class="btn sm" href="https://wa.me/' + esc(waNum(pp.cphone)) + '" target="_blank" rel="noopener">' + IC.wa + 'WhatsApp</a></div>';
      h += '</div>';
    });
    h += '</div>';
  }
  if (v.photos && v.photos.length) {
    h += '<div class="card"><div class="h2">' + esc(L('صور المكان', 'Photos')) + '</div><div class="photos">' +
      v.photos.map(function (pid) { return '<div class="ph"><img data-photo="' + esc(pid) + '" data-act="zoomPhoto" data-id="' + esc(pid) + '" alt=""/></div>'; }).join('') + '</div></div>';
  }
  if (placeById(v.placeId)) h += '<button class="btn primary block" data-act="openPlace" data-id="' + esc(v.placeId) + '">' + IC.pin + esc(L('افتح الجهة', 'Open the place')) + '</button>';
  h += '<button class="btn danger block" style="margin-top:8px" data-act="delVisit" data-id="' + esc(v.id) + '">' + IC.trash + esc(L('امسح الزيارة', 'Delete visit')) + '</button>';
  setTimeout(fillPhotos, 0);
  return h;
}

/* ---------------- my visits ---------------- */
var FV = { q: '', gov: '', cat: '', from: '', to: '' };
function filterCats() {
  var used = {};
  visits.forEach(function (v) { if (v.cat && isOldType(v.cat)) used[v.cat] = 1; });
  return TYPES.concat(OLD_TYPES.filter(function (t) { return used[t[0]]; }));
}

/* ---------------- why a row matched ---------------- */
function hasText(hay, q) { return !!q && norm(hay).indexOf(q) >= 0; }
function matchLabels(pairs, q) {
  var out = [];
  pairs.forEach(function (p) { if (hasText(p[1], q) && out.indexOf(p[0]) < 0) out.push(p[0]); });
  return out;
}
function visitMatchLabels(v, q) {
  var names = [], phones = [], jobs = [], pnotes = [];
  (v.people || []).forEach(function (p) { names.push(p.contact); phones.push(p.cphone); jobs.push(p.occ); pnotes.push(p.note); });
  return matchLabels([
    [L('اسم الجهة', 'Place name'), v.n],
    [L('القرية', 'Village'), v.v],
    [L('المركز', 'Center'), visitCenter(v)],
    [L('المحافظة', 'Governorate'), govName(v.gov)],
    [L('النوع', 'Type'), typeFull(v.cat, v.catName)],
    [L('اسم الموظف', 'Employee name'), v.who],
    [L('اسم الشخص', 'Person name'), names.join(' ')],
    [L('موبايل الشخص', 'Person mobile'), phones.join(' ')],
    [L('وظيفة الشخص', 'Person job'), jobs.join(' ')],
    [L('ملاحظة الزيارة', 'Visit note'), v.note],
    [L('ملاحظة الشخص', 'Person note'), pnotes.join(' ')]
  ], q);
}
function peopleMatchLabels(p, q) {
  return matchLabels([
    [L('الاسم', 'Name'), p.name],
    [L('الموبايل', 'Mobile'), p.phone],
    [L('المهنة', 'Job'), p.job],
    [L('الملاحظة', 'Note'), p.notes.join(' ')],
    [L('الجهة', 'Place'), p.last.place],
    [L('القرية', 'Village'), p.last.v],
    [L('المركز', 'Center'), centerName(p.last.gov, p.last.u)],
    [L('المحافظة', 'Governorate'), govName(p.last.gov)]
  ], q);
}
function whyLine(labels) {
  if (!labels || !labels.length) return '';
  return '<span class="why"><span class="why-k">' + esc(L('مطابقة في', 'Matched in')) + '</span>' +
    labels.slice(0, 4).map(function (x) { return '<span class="why-t">' + esc(x) + '</span>'; }).join('') + '</span>';
}

/* ---------------- export options ---------------- */
var XO = Object.assign({ notes: true, photos: false }, load(K.xo, {}));
function exportOptions(scope) {
  var h = '<div class="card tight xopts"><div class="xopt-h">' + esc(L('خيارات التصدير', 'Export options')) + '</div>';
  h += '<label class="chk"><input type="checkbox" data-xo="notes"' + (XO.notes ? ' checked' : '') + '/><span>' + esc(L('تضمين الملاحظات (ملاحظة الزيارة وملاحظات الأشخاص)', 'Include notes (visit note and people notes)')) + '</span></label>';
  if (scope === 'visits') h += '<label class="chk"><input type="checkbox" data-xo="photos"' + (XO.photos ? ' checked' : '') + '/><span>' + esc(L('تضمين صور الزيارات في PDF', 'Include visit photos in the PDF')) + '</span></label>';
  h += '</div>';
  return h;
}

function filteredVisits() {
  var q = norm(FV.q);
  var out = visits.filter(function (v) {
    if (FV.gov && v.gov !== FV.gov) return false;
    if (FV.cat && v.cat !== FV.cat) return false;
    if (FV.from && isoDay(v.t) < FV.from) return false;
    if (FV.to && isoDay(v.t) > FV.to) return false;
    if (q) {
      var blob = norm([v.n, v.v, visitCenter(v), govName(v.gov), v.who, v.note, typeFull(v.cat, v.catName)].concat((v.people || []).map(function (p) { return [p.contact, p.cphone, p.occ, p.note].join(' '); })).join(' '));
      if (blob.indexOf(q) < 0) return false;
    }
    return true;
  }).sort(function (a, b) { return new Date(b.t) - new Date(a.t); });
  if (q) out = out.map(function (v) { var c = Object.assign({}, v); c._m = visitMatchLabels(v, q); return c; });
  return out;
}
function viewVisits() {
  var list = filteredVisits();
  var pl = {}; list.forEach(function (v) { pl[v.placeId] = 1; });
  var ppl = 0; list.forEach(function (v) { ppl += (v.people || []).length; });
  var h = '';
  h += '<div class="stats">' +
    '<div class="stat"><b>' + n2(list.length) + '</b><span>' + esc(L('زيارة', 'visits')) + '</span></div>' +
    '<div class="stat"><b>' + n2(Object.keys(pl).length) + '</b><span>' + esc(L('جهة', 'places')) + '</span></div>' +
    '<div class="stat"><b>' + n2(ppl) + '</b><span>' + esc(L('أشخاص', 'people')) + '</span></div></div>';
  h += '<div class="card tight">';
  h += '<label class="field"><span>' + esc(L('بحث', 'Search')) + '</span><input class="in" data-input="fvq" value="' + esc(FV.q) + '" placeholder="' + esc(L('اسم الجهة، القرية، الموظف، شخص…', 'Place, village, employee, person…')) + '"/></label>';
  h += '<div class="two"><label class="field"><span>' + esc(L('المحافظة', 'Governorate')) + '</span><select class="in" data-sel="fvgov"><option value="">' + esc(L('كل المحافظات', 'All')) + '</option>' +
    GEO.order.map(function (s) { return '<option value="' + s + '"' + (FV.gov === s ? ' selected' : '') + '>' + esc(L(GEO.g[s].ar, GEO.g[s].en)) + '</option>'; }).join('') + '</select></label>';
  h += '<label class="field"><span>' + esc(L('النوع', 'Type')) + '</span><select class="in" data-sel="fvacat"><option value="">' + esc(L('كل الأنواع', 'All')) + '</option>' +
    filterCats().map(function (t) { return '<option value="' + t[0] + '"' + (FV.cat === t[0] ? ' selected' : '') + '>' + esc(L(t[1], t[2])) + '</option>'; }).join('') + '</select></label></div>';
  h += '<div class="two"><label class="field" style="margin-bottom:0"><span>' + esc(L('من تاريخ', 'From')) + '</span><input class="in" type="date" data-input="fvfrom" value="' + esc(FV.from) + '"/></label>';
  h += '<label class="field" style="margin-bottom:0"><span>' + esc(L('إلى تاريخ', 'To')) + '</span><input class="in" type="date" data-input="fvto" value="' + esc(FV.to) + '"/></label></div>';
  h += '</div>';
  h += exportOptions('visits');
  h += '<div class="btnrow"><button class="btn" data-act="expVisitsExcel">' + IC.excel + 'Excel</button><button class="btn" data-act="expVisitsPdf">' + IC.file + 'PDF</button></div>';
  if (list.length) h += '<div class="thead"><span>' + esc(L('كل الزيارات', 'All visits')) + '</span><b class="cnt">' + n2(list.length) + '</b></div>';
  if (!list.length) { h += '<div class="card" style="margin-top:12px"><div class="empty">' + IC.pin + '<b>' + esc(L('مفيش زيارات', 'No visits')) + '</b><div class="small">' + esc(L('أول ما تسجل زيارة هتظهر هنا.', 'Your visits will show up here.')) + '</div></div></div>'; return h; }
  h += '<div class="list" style="margin-top:12px">' + list.map(function (v) {
    return '<button class="item" data-act="openVisit" data-id="' + esc(v.id) + '">' +
      '<span class="ic">' + IC.check + '</span><span class="bd">' +
      '<span class="nm">' + esc(v.n) + '</span>' +
      '<span class="mt">' + esc([v.v, visitCenter(v)].filter(Boolean).join(' · ')) + '</span>' +
      '<span class="mt">' + esc(dmy(v.t)) + ' · ' + esc(v.who || '') + (v.people && v.people.length ? ' · ' + n2(v.people.length) + '&nbsp;' + esc(L('أشخاص', 'people')) : '') + '</span>' +
      whyLine(v._m) +
      '</span><span class="end"><span class="tag">' + esc(typeFull(v.cat, v.catName)) + '</span></span></button>';
  }).join('') + '</div>';
  return h;
}

/* ---------------- people ---------------- */
var FP = { q: '' };
function filteredPeople() {
  var q = norm(FP.q);
  var all = groupedPeople(allPeople());
  if (!q) return all;
  var out = all.filter(function (p) {
    var blob = norm([p.name, p.phone, p.job, p.notes.join(' '), p.last.place, p.last.v, centerName(p.last.gov, p.last.u), govName(p.last.gov)].join(' '));
    return blob.indexOf(q) >= 0;
  });
  return out.map(function (p) { var c = Object.assign({}, p); c._m = peopleMatchLabels(p, q); return c; });
}
function viewPeople() {
  var list = filteredPeople();
  var h = '';
  h += '<div class="card tight"><label class="field" style="margin:0"><span>' + esc(L('بحث بالاسم أو الموبايل أو المهنة أو الملاحظة', 'Search name, mobile, job or note')) + '</span>' +
    '<input class="in" data-input="fpq" value="' + esc(FP.q) + '" placeholder="' + esc(L('اكتب أي حاجة…', 'Type anything…')) + '"/></label></div>';
  h += '<div class="row sp" style="margin:0 2px 10px"><div class="small mut">' + esc(L('النتائج', 'Results')) + ' <b>' + n2(list.length) + '</b> / ' + n2(groupedPeople(allPeople()).length) + '</div></div>';
  h += exportOptions('people');
  h += '<div class="btnrow"><button class="btn" data-act="expPeopleExcel">' + IC.excel + 'Excel</button><button class="btn" data-act="expPeoplePdf">' + IC.file + 'PDF</button></div>';
  if (list.length) h += '<div class="thead"><span>' + esc(L('الأشخاص', 'People')) + '</span><b class="cnt">' + n2(list.length) + '</b></div>';
  if (!list.length) { h += '<div class="card" style="margin-top:12px"><div class="empty">' + IC.users + '<b>' + esc(L('مفيش أشخاص', 'No people yet')) + '</b><div class="small">' + esc(L('كل شخص تكتبه في زيارة هيظهر هنا.', 'Everyone you record in a visit appears here.')) + '</div></div></div>'; return h; }
  h += '<div class="list" style="margin-top:12px">' + list.map(function (p) {
    return '<div class="item" style="cursor:default">' +
      '<span class="ic">' + IC.users + '</span><span class="bd">' +
      '<span class="nm">' + esc(p.name || L('بدون اسم', 'No name')) + '</span>' +
      (p.job ? '<span class="mt">' + esc(p.job) + '</span>' : '') +
      (p.phone ? '<span class="mt" style="direction:ltr;text-align:start">' + esc(p.phone) + '</span>' : '') +
      (p.notes.length ? '<span class="mt">' + esc(p.notes.join(' · ')) + '</span>' : '') +
      '<span class="mt">' + esc(p.last.place || '') + (p.last.v ? ' · ' + esc(p.last.v) : '') + '</span>' +
      '<span class="mt">' + esc(L('آخر زيارة', 'Last visit')) + ': ' + esc(dmy(p.last.t)) + '</span>' +
      whyLine(p._m) +
      '</span><span class="end"><b>' + n2(p.count) + '</b>' + '&nbsp;' + esc(L('زيارة', 'visits')) + '</span></div>';
  }).join('') + '</div>';
  return h;
}

/* ---------------- settings ---------------- */
function viewSettings() {
  var h = '';
  h += '<div class="card"><div class="h2">' + esc(L('اللغة والوضع', 'Language & theme')) + '</div>';
  h += '<div class="srow"><span class="ic">' + IC.file + '</span><div class="grow"><div style="font-weight:700">' + esc(L('اللغة', 'Language')) + '</div><div class="small mut">' + esc(L('عربي أو إنجليزي', 'Arabic or English')) + '</div></div>' +
    '<div class="seg"><button class="' + (cfg.lang === 'ar' ? 'on' : '') + '" data-act="lang" data-id="ar">عربي</button><button class="' + (cfg.lang === 'en' ? 'on' : '') + '" data-act="lang" data-id="en">EN</button></div></div>';
  h += '<div class="srow"><span class="ic">' + IC.shield + '</span><div class="grow"><div style="font-weight:700">' + esc(L('الوضع الداكن', 'Dark mode')) + '</div><div class="small mut">' + esc(L('شاشة أهدى للعين', 'Easier on the eyes')) + '</div></div>' +
    '<button class="switch' + (cfg.theme === 'dark' ? ' on' : '') + '" data-act="theme" aria-label="dark"></button></div>';
  h += '</div>';

  h += '<div class="card"><div class="h2">' + esc(L('النسخ الاحتياطي', 'Backup')) + '</div>';
  h += '<div class="small mut" style="margin-bottom:10px">' + esc(L('بياناتك محفوظة على الموبايل ده بس. نزّل نسخة احتياطية كل فترة عشان لو الموبايل اتغير أو اتمسح.', 'Your data lives on this phone only. Download a backup now and then in case the phone changes or data is cleared.')) + '</div>';
  h += '<div class="kv"><span class="k">' + esc(L('آخر نسخة', 'Last backup')) + '</span><span class="v">' + esc(cfg.lastBackup ? dmy(cfg.lastBackup) + ' · ' + hm(cfg.lastBackup) : L('لسه مفيش', 'Never')) + '</span></div>';
  h += '<div class="btnrow" style="margin-top:10px"><button class="btn primary" data-act="backupOut">' + IC.dl + esc(L('نزّل نسخة', 'Download')) + '</button>' +
    '<button class="btn" data-act="backupIn">' + IC.file + esc(L('استرجاع من ملف', 'Restore')) + '</button></div>';
  h += '<div class="hint" style="margin-top:8px">' + esc(L('الاسترجاع بيضيف اللي في الملف للي عندك، مش بيمسح حاجة.', 'Restoring adds what is in the file to what you have; nothing is deleted.')) + '</div>';
  h += '<div class="hint">' + esc(L('ملف التطبيق الأساسي بيستورد الزيارات بتفاصيلها بس، من غير قايمة الجهات أو الصور.', 'A Full app backup imports visit details only, without the place list or photos.')) + '</div>';
  h += '</div>';

  h += '<div class="card"><div class="h2">' + esc(L('عن التطبيق', 'About')) + '</div>';
  h += '<div class="kv"><span class="k">' + esc(L('التطبيق', 'App')) + '</span><span class="v">' + esc(L('أمان أوت دور — نسخة الموظف', 'Aman Outdoor — employee version')) + '</span></div>';
  h += '<div class="kv"><span class="k">' + esc(L('الإصدار', 'Version')) + '</span><span class="v">' + esc(APP_VERSION) + '</span></div>';
  h += '<div class="kv"><span class="k">' + esc(L('جهاتك', 'Your places')) + '</span><span class="v">' + n2(places.length) + '</span></div>';
  h += '<div class="kv"><span class="k">' + esc(L('زياراتك', 'Your visits')) + '</span><span class="v">' + n2(visits.length) + '</span></div>';
  h += '</div>';
  h += '<button class="btn danger block" data-act="wipe">' + IC.trash + esc(L('امسح كل بياناتي', 'Delete all my data')) + '</button>';
  h += '<div class="hint" style="margin-top:8px">' + esc(L('افتح اللينك من نفس المتصفح كل مرة (كروم)، وضيفه على الشاشة الرئيسية.', 'Always open the link in the same browser (Chrome) and add it to your home screen.')) + '</div>';
  return h;
}

/* ---------------- files & libs ---------------- */
var APP_VERSION = 'lite 1.5 · 22-12-2026';
function download(blob, name) {
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
}
function loadScript(src) {
  return new Promise(function (res, rej) {
    if (document.querySelector('script[src="' + src + '"]')) return res();
    var s = document.createElement('script');
    s.src = src; s.onload = function () { res(); }; s.onerror = function () { rej(new Error('load ' + src)); };
    document.body.appendChild(s);
  });
}
function compressImage(file) {
  return new Promise(function (res, rej) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 1280, w = img.width, h = img.height;
        if (w > h && w > max) { h = Math.round(h * max / w); w = max; } else if (h >= w && h > max) { w = Math.round(w * max / h); h = max; }
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        try { res(c.toDataURL('image/jpeg', 0.72)); } catch (e) { rej(e); }
      };
      img.onerror = rej; img.src = fr.result;
    };
    fr.onerror = rej; fr.readAsDataURL(file);
  });
}

/* ---------------- backup ---------------- */
var BACKUP_APP = 'placesLite';
var BACKUP_VERSION = 2;
var BACKUP_FORMAT = 'aman-outdoor-lite-backup';
var FULL_BACKUP_APP = 'places2';
var FULL_VISITS_KEY = 'pl2.vlog.v1';

function backupObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function backupStrings(v, fields) { return fields.every(function (field) { return typeof v[field] === 'string'; }); }
function backupId(id) { return typeof id === 'string' && /^[a-z0-9]+$/.test(id); }
function backupCollection(records, check) {
  if (!Array.isArray(records)) return false;
  var seen = new Set();
  return records.every(function (r) {
    if (!backupObject(r) || !backupId(r.id) || seen.has(r.id) || !check(r)) return false;
    seen.add(r.id); return true;
  });
}
function backupValidation(d) {
  if (!backupObject(d)) return 'invalid';
  if (d.app !== BACKUP_APP) return 'app';
  var legacy = d.v === 1 && !Object.prototype.hasOwnProperty.call(d, 'format');
  if (!legacy && (d.v !== BACKUP_VERSION || d.format !== BACKUP_FORMAT)) return 'version';
  var photoIds = new Set();
  var allowedPlaces = new Set();
  if (!backupCollection(d.places, function (p) {
    allowedPlaces.add(p.id);
    return backupStrings(p, ['n', 'cat', 'stage', 'gov', 'u', 'v', 'addr', 'phone', 'created']);
  }) || !backupCollection(d.visits, function (v) {
    var imported = v.source === FULL_BACKUP_APP && /^fullv[0-9a-f]+$/.test(v.id) && /^fullp[0-9a-f]+$/.test(v.placeId);
    return (allowedPlaces.has(v.placeId) || imported) &&
      backupStrings(v, ['t', 'n', 'cat', 'stage', 'gov', 'u', 'v', 'addr', 'who', 'note', 'rate']) &&
      typeof v.draft === 'boolean' && Array.isArray(v.people) && v.people.every(function (p) {
        return backupObject(p) && backupStrings(p, ['contact', 'cphone', 'occ', 'note']);
      }) && Array.isArray(v.photos) && v.photos.every(function (id) {
        if (!backupId(id)) return false;
        photoIds.add(id); return true;
      });
  }) || !backupObject(d.photos) || !Object.keys(d.photos).every(function (id) {
    return photoIds.has(id) && typeof d.photos[id] === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(d.photos[id]);
  })) return 'invalid';
  var missing = Array.from(photoIds).some(function (id) { return !Object.prototype.hasOwnProperty.call(d.photos, id); });
  return missing ? 'missingPhotos' : '';
}
function fullId(prefix, value) {
  // Stable, collision-free keys for the Full app's place ID and visit timestamp.
  return prefix + Array.from(new TextEncoder().encode(JSON.stringify(value)), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
}
function fullText(v) { return typeof v === 'string' ? v : (typeof v === 'number' && isFinite(v) ? String(v) : ''); }
function fullPerson(p) { return { contact: fullText(p.contact), cphone: fullText(p.cphone), occ: fullText(p.occ), note: fullText(p.note) }; }
function fullBackupVisits(d) {
  if (d.v !== 2 && d.v !== 3) return { problem: 'version' };
  if (!backupObject(d.data) || typeof d.date !== 'string' || !isFinite(Date.parse(d.date))) return { problem: 'invalid' };
  if (!Object.prototype.hasOwnProperty.call(d.data, FULL_VISITS_KEY)) return { problem: 'noFullVisits' };
  var raw = d.data[FULL_VISITS_KEY], records;
  if (typeof raw !== 'string') return { problem: 'invalid' };
  try { records = JSON.parse(raw); } catch (e) { return { problem: 'invalid' }; }
  if (!Array.isArray(records)) return { problem: 'invalid' };
  var seen = new Set(), out = [];
  for (var i = 0; i < records.length; i++) {
    var r = records[i];
    if (!backupObject(r) || !fullText(r.id) || typeof r.n !== 'string' || !r.n.trim() ||
      typeof r.t !== 'string' || !isFinite(Date.parse(r.t)) ||
      (r.people != null && (!Array.isArray(r.people) || !r.people.every(backupObject)))) return { problem: 'invalid' };
    var originalId = fullText(r.id);
    var id = fullId('fullv', [originalId, r.t]);
    if (seen.has(id)) continue;
    seen.add(id);
    var gov = fullText(r.govKey) || fullText(r.gov);
    var knownGov = GEO.order.filter(function (slug) { return [slug, GEO.g[slug].ar, GEO.g[slug].en].some(function (n) { return norm(n).toLowerCase() === norm(gov).toLowerCase(); }); })[0];
    var ppl = (r.people && r.people.length ? r.people.map(fullPerson) : [fullPerson(r)]).filter(function (p) { return p.contact || p.cphone || p.occ || p.note; });
    out.push({ id: id, placeId: fullId('fullp', originalId), source: FULL_BACKUP_APP,
      t: r.t, n: r.n, cat: fullText(r.cat), stage: fullText(r.st || r.stage),
      gov: knownGov || gov, u: fullText(r.u), v: fullText(r.v), addr: fullText(r.addr),
      who: fullText(r.who), people: ppl, note: fullText(r.note), rate: fullText(r.rate), photos: [], draft: false });
  }
  return out.length ? { visits: out } : { problem: 'noFullVisits' };
}
function restoreFullBackup(d) {
  var parsed = fullBackupVisits(d);
  if (parsed.problem) { backupProblem(parsed.problem); return; }
  var added = missingRecords(parsed.visits, visits);
  if (!added.length) { toast(L('الزيارات دي موجودة بالفعل. مفيش زيارات جديدة اتضافت.', 'These visits are already here. No new visits were added.')); return; }
  confirmSheet(L('استيراد زيارات من التطبيق الأساسي', 'Import visits from the Full app'),
    L('هيتضاف ' + n2(added.length) + ' زيارة بتفاصيلها، من غير قايمة الجهات أو الصور. بياناتك الحالية هتفضل زي ما هي.', 'This will add ' + n2(added.length) + ' visits with their details, without the place list or photos. Your existing data stays as it is.'),
    L('استورد', 'Import'), false, function () {
      // Read the current saved log so an older open tab cannot overwrite newer visits.
      var current;
      try {
        var saved = localStorage.getItem(K.visits);
        current = saved === null ? visits : JSON.parse(saved);
        if (!Array.isArray(current)) throw new Error('Cannot read the current visit log');
      } catch (e) {
        toast(L('مش قادر أقرا سجلك الحالي. مفيش زيارات اتعدلت.', 'Your current visit log could not be read. No visits were changed.'));
        return;
      }
      added = missingRecords(parsed.visits, current);
      if (!added.length) return;
      var next = current.concat(added);
      if (!save(K.visits, next)) return;
      visits = next;
      FV = { q: '', gov: '', cat: '', from: '', to: '' };
      tab('visits'); window.scrollTo(0, 0);
      toast(L('تم استيراد ' + n2(added.length) + ' زيارة من التطبيق الأساسي', 'Imported ' + n2(added.length) + ' visits from the Full app'));
    });
}
function backupProblem(reason) {
  var msg;
  if (reason === 'app') msg = L('الملف ده مش نسخة احتياطية معروفة. اختار ملف نزلته من اللايت أو من تطبيق الأماكن الأساسي.', 'This is not a recognized backup. Choose a file exported from Lite or the Full Places app.');
  else if (reason === 'noFullVisits') msg = L('ملف التطبيق الأساسي ده مفيهوش زيارات للاستيراد.', 'This Full app backup has no visits to import.');
  else if (reason === 'version') msg = L('إصدار النسخة الاحتياطية أو صيغتها مش متوافق مع اللايت.', 'This backup version or format is not supported by Lite.');
  else msg = L('الملف تالف أو فيه بيانات ناقصة. اختار نسخة احتياطية تانية.', 'The file is damaged or incomplete. Choose another backup.');
  var d = document.createElement('div');
  d.className = 'sheet';
  d.setAttribute('role', 'alertdialog');
  d.setAttribute('aria-modal', 'true');
  d.setAttribute('aria-labelledby', 'backup-rejected-title');
  d.setAttribute('aria-describedby', 'backup-rejected-message');
  d.innerHTML = '<div class="inner"><h3 id="backup-rejected-title">' + esc(L('الاسترجاع متمّش', 'Backup not restored')) + '</h3>' +
    '<p id="backup-rejected-message">' + esc(msg + ' ' + L('بياناتك الحالية متغيرتش.', 'Your existing data was not changed.')) + '</p>' +
    '<div class="btnrow"><button class="btn primary">' + esc(L('تمام', 'OK')) + '</button></div></div>';
  document.body.appendChild(d);
  var button = $('button', d);
  function close() {
    d.remove();
    var opener = $('[data-act="backupIn"]');
    if (opener) opener.focus();
  }
  button.addEventListener('click', close);
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { e.preventDefault(); button.focus(); }
  });
  button.focus();
}
function backupOut() {
  var exportPlaces = places.slice(), exportVisits = visits.slice();
  var ids = new Set();
  exportVisits.forEach(function (v) { (v.photos || []).forEach(function (id) { ids.add(id); }); });
  Promise.all(Array.from(ids, function (id) { return getPhoto(id).then(function (d) { return [id, d]; }); })).then(function (pairs) {
    var photos = Object.fromEntries(pairs.filter(function (pair) { return !!pair[1]; }));
    var data = { app: BACKUP_APP, v: BACKUP_VERSION, format: BACKUP_FORMAT, date: new Date().toISOString(), places: exportPlaces, visits: exportVisits, photos: photos };
    var problem = backupValidation(data);
    if (problem && problem !== 'missingPhotos') throw new Error('Invalid backup data');
    var blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    download(blob, 'aman-outdoor-lite-backup-' + isoDay(new Date()) + '.json');
    cfg.lastBackup = new Date().toISOString(); save(K.cfg, cfg);
    toast(problem === 'missingPhotos' ? L('النسخة نزلت، بس فيه صور مش موجودة على الموبايل.', 'Backup downloaded, but some photos are missing on this device.') : L('النسخة نزلت على الموبايل', 'Backup downloaded'));
    render();
  }).catch(function () {
    toast(L('النسخة الكاملة منزلتش. فيه بيانات أو صور مش مقروءة.', 'The full backup was not downloaded. Some data or photos could not be read.'));
  });
}
function restorePhotos(photos, keys) {
  if (!keys.length) return Promise.resolve();
  return db().then(function (d) { return new Promise(function (resolve, reject) {
    var t = d.transaction('ph', 'readwrite'), store = t.objectStore('ph');
    t.oncomplete = resolve;
    t.onabort = function () { reject(t.error); };
    keys.forEach(function (id) {
      var q = store.getKey(id);
      q.onsuccess = function () { if (q.result === undefined) store.add(photos[id], id); };
    });
  }); });
}
function missingRecords(records, existing) {
  var ids = new Set(existing.map(function (r) { return r.id; }));
  return records.filter(function (r) { return !ids.has(r.id); });
}
var restoringBackup = false;
function backupIn() {
  if (restoringBackup) return;
  var inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = function () {
    var f = inp.files[0]; if (!f) return;
    var oldToast = document.getElementById('toast');
    if (oldToast) { clearTimeout(toast._t); oldToast.className = ''; }
    var fr = new FileReader();
    fr.onerror = function () { backupProblem('invalid'); };
    fr.onload = function () {
      var d;
      try { d = JSON.parse(fr.result); } catch (e) { backupProblem('invalid'); return; }
      if (backupObject(d) && d.app === FULL_BACKUP_APP) { restoreFullBackup(d); return; }
      var problem = backupValidation(d);
      var missingPhotos = problem === 'missingPhotos';
      if (problem && !missingPhotos) { backupProblem(problem); return; }
      var addP = missingRecords(d.places, places), addV = missingRecords(d.visits, visits);
      var note = L('هيتضاف ' + n2(addP.length) + ' جهة و' + n2(addV.length) + ' زيارة للي عندك. مفيش حاجة هتتمسح.', 'This will add ' + n2(addP.length) + ' places and ' + n2(addV.length) + ' visits. Nothing is deleted.');
      if (missingPhotos) note += ' ' + L('فيه صور ناقصة في الملف. هترجع بس الصور اللي موجودة فيه.', 'Some photos are missing. Only photos in the file can be restored.');
      confirmSheet(L('استرجاع نسخة', 'Restore a backup'), note,
        L('استرجع', 'Restore'), false, function () {
          if (restoringBackup) return;
          restoringBackup = true;
          restorePhotos(d.photos, Object.keys(d.photos)).then(function () {
            addP = missingRecords(d.places, places);
            addV = missingRecords(d.visits, visits);
            var nextP = places.concat(addP), nextV = visits.concat(addV);
            if (addP.length && !save(K.places, nextP)) throw new Error('Places not saved');
            if (addV.length && !save(K.visits, nextV)) {
              if (addP.length) save(K.places, places);
              throw new Error('Visits not saved');
            }
            places = nextP; visits = nextV;
            photoCache.c = Object.create(null);
            toast(L('تم الاسترجاع: ' + n2(addP.length) + ' جهة و' + n2(addV.length) + ' زيارة', 'Restored ' + n2(addP.length) + ' places and ' + n2(addV.length) + ' visits'));
            render();
          }).catch(function () {
            toast(L('الاسترجاع مكملش. اتأكد إن فيه مساحة كفاية وجرّب تاني.', 'Restore could not finish. Check available storage and try again.'));
          }).finally(function () { restoringBackup = false; });
        });
    };
    fr.readAsText(f);
  };
  inp.click();
}

/* ---------------- excel ---------------- */
var BORDER = { top: { style: 'thin', color: { argb: 'FFB7D2D2' } }, left: { style: 'thin', color: { argb: 'FFB7D2D2' } }, bottom: { style: 'thin', color: { argb: 'FFB7D2D2' } }, right: { style: 'thin', color: { argb: 'FFB7D2D2' } } };
function styleSheet(ws, cols, titleText) {
  var n = Math.max(1, cols.length);
  ws.views = [{ rightToLeft: true, state: 'frozen', ySplit: 2 }];
  ws.mergeCells(1, 1, 1, n);
  var t = ws.getRow(1); t.height = 28;
  var c = t.getCell(1);
  c.value = titleText;
  c.font = { name: 'Cairo', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F3B4C' } };
  c.alignment = { horizontal: 'center', vertical: 'middle', readingOrder: 'rtl' };
  var h = ws.getRow(2); h.height = 30;
  cols.forEach(function (col, i) {
    var cell = h.getCell(i + 1);
    cell.value = col.header;
    cell.font = { name: 'Cairo', size: 11, bold: true, color: { argb: 'FF0F3B4C' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F3F2' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', readingOrder: 'rtl', wrapText: true };
    cell.border = BORDER;
  });
  ws.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2, column: n } };
}
function bodyStyle(ws, fromRow, ncols) {
  for (var r = fromRow; r <= ws.rowCount; r++) {
    var row = ws.getRow(r);
    row.height = 20;
    for (var c = 1; c <= ncols; c++) {
      var cell = row.getCell(c);
      cell.font = { name: 'Cairo', size: 10.5, color: { argb: 'FF12313F' } };
      cell.alignment = { horizontal: 'right', vertical: 'middle', readingOrder: 'rtl', wrapText: true };
      cell.border = BORDER;
      if (r % 2 === 0) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7FBFB' } };
    }
  }
}
function stamp() { var d = new Date(); return isoDay(d); }
function expVisitsExcel() {
  var list = filteredVisits();
  if (!list.length) { toast(L('مفيش زيارات تتصدّر', 'No visits to export')); return; }
  var withNotes = !!XO.notes;
  loadScript('exceljs.min.js').then(function () {
    var ExcelJS = window.ExcelJS, wb = new ExcelJS.Workbook();
    wb.creator = 'Aman Outdoor Lite'; wb.created = new Date();
    var maxPeople = 0;
    list.forEach(function (v) { maxPeople = Math.max(maxPeople, (v.people || []).length); });
    maxPeople = Math.min(maxPeople, 6);
    var cols = [
      { header: L('التاريخ', 'Date'), key: 'd', width: 13 },
      { header: L('الوقت', 'Time'), key: 'h', width: 9 },
      { header: L('الجهة', 'Place'), key: 'n', width: 30 },
      { header: L('النوع', 'Type'), key: 'cat', width: 15 },
      { header: L('المرحلة', 'Stage'), key: 'stage', width: 11 },
      { header: L('القرية', 'Village'), key: 'v', width: 18 },
      { header: L('المركز', 'Center'), key: 'u', width: 18 },
      { header: L('المحافظة', 'Governorate'), key: 'g', width: 14 },
      { header: L('الموظف', 'Employee'), key: 'who', width: 18 },
      { header: L('عدد الأشخاص', 'People'), key: 'pc', width: 11 },
      { header: L('التقييم', 'Rating'), key: 'rate', width: 13 }
    ];
    if (withNotes) cols.push({ header: L('ملاحظة الزيارة', 'Visit note'), key: 'note', width: 34 });
    for (var i = 0; i < maxPeople; i++) {
      cols.push({ header: L('شخص ' + (i + 1) + ' — الاسم', 'Person ' + (i + 1) + ' — name'), key: 'p' + i + 'n', width: 22 });
      cols.push({ header: L('شخص ' + (i + 1) + ' — الموبايل', 'Person ' + (i + 1) + ' — mobile'), key: 'p' + i + 'p', width: 16 });
      cols.push({ header: L('شخص ' + (i + 1) + ' — المهنة', 'Person ' + (i + 1) + ' — job'), key: 'p' + i + 'o', width: 20 });
      if (withNotes) cols.push({ header: L('شخص ' + (i + 1) + ' — ملاحظة', 'Person ' + (i + 1) + ' — note'), key: 'p' + i + 'm', width: 24 });
    }
    var ws = wb.addWorksheet(L('الزيارات', 'Visits'));
    ws.columns = cols.map(function (c) { return { key: c.key, width: c.width }; });
    styleSheet(ws, cols, L('تقرير الزيارات الميدانية', 'Field visits report') + ' — ' + stamp());
    list.forEach(function (v) {
      var row = {
        d: dmy(v.t), h: hm(v.t), n: v.n, cat: typeFull(v.cat, v.catName), stage: v.stage ? stageLabel(v.stage) : '',
        v: v.v || '', u: visitCenter(v), g: govName(v.gov), who: v.who || '', pc: (v.people || []).length,
        rate: v.rate ? rateLabel(v.rate) : '', note: v.note || ''
      };
      (v.people || []).slice(0, maxPeople).forEach(function (p, i) {
        row['p' + i + 'n'] = p.contact || ''; row['p' + i + 'p'] = p.cphone || ''; row['p' + i + 'o'] = p.occ || ''; row['p' + i + 'm'] = p.note || '';
      });
      ws.addRow(row);
    });
    bodyStyle(ws, 3, cols.length);
    /* people sheet */
    var ws2 = wb.addWorksheet(L('الأشخاص', 'People'));
    var c2 = [
      { header: L('الاسم', 'Name'), key: 'name', width: 24 },
      { header: L('الموبايل', 'Mobile'), key: 'phone', width: 17 },
      { header: L('المهنة', 'Job'), key: 'job', width: 22 },
      { header: L('الجهة', 'Place'), key: 'place', width: 30 },
      { header: L('القرية', 'Village'), key: 'v', width: 18 },
      { header: L('المركز', 'Center'), key: 'u', width: 18 },
      { header: L('المحافظة', 'Governorate'), key: 'g', width: 14 },
      { header: L('تاريخ الزيارة', 'Visit date'), key: 'date', width: 13 },
      { header: L('الموظف', 'Employee'), key: 'who', width: 18 }
    ];
    if (withNotes) c2.push({ header: L('الملاحظة', 'Note'), key: 'note', width: 30 });
    ws2.columns = c2.map(function (c) { return { key: c.key, width: c.width }; });
    styleSheet(ws2, c2, L('الأشخاص اللي قابلتهم', 'People met') + ' — ' + stamp());
    list.slice().reverse().forEach(function (v) {
      (v.people || []).forEach(function (p) {
        if (!(p.contact || p.cphone || p.occ || p.note)) return;
        ws2.addRow({
          name: p.contact || '', phone: p.cphone || '', job: p.occ || '', place: v.n, v: v.v || '',
          u: visitCenter(v), g: govName(v.gov), date: dmy(v.t), who: v.who || '', note: p.note || ''
        });
      });
    });
    bodyStyle(ws2, 3, c2.length);
    wb.xlsx.writeBuffer().then(function (buf) {
      download(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'aman-visits-' + stamp() + '.xlsx');
      toast(L('ملف الإكسل نزل', 'Excel file downloaded'));
    });
  }).catch(function () { toast(L('مش قادر أحمّل ملف التصدير. اتأكد من النت وجرّب تاني.', 'Could not load the export file. Check your connection and try again.')); });
}
function expPeopleExcel() {
  var list = filteredPeople();
  if (!list.length) { toast(L('مفيش أشخاص تتصدّر', 'No people to export')); return; }
  var withNotes = !!XO.notes;
  loadScript('exceljs.min.js').then(function () {
    var ExcelJS = window.ExcelJS, wb = new ExcelJS.Workbook();
    var cols = [
      { header: L('الاسم', 'Name'), key: 'name', width: 26 },
      { header: L('الموبايل', 'Mobile'), key: 'phone', width: 17 },
      { header: L('المهنة', 'Job'), key: 'job', width: 24 },
      { header: L('عدد الزيارات', 'Visits'), key: 'count', width: 12 },
      { header: L('آخر جهة', 'Last place'), key: 'place', width: 30 },
      { header: L('القرية', 'Village'), key: 'v', width: 18 },
      { header: L('المركز', 'Center'), key: 'u', width: 18 },
      { header: L('المحافظة', 'Governorate'), key: 'g', width: 14 },
      { header: L('آخر زيارة', 'Last visit'), key: 'date', width: 13 }
    ];
    if (withNotes) cols.push({ header: L('الملاحظات', 'Notes'), key: 'notes', width: 34 });
    var ws = wb.addWorksheet(L('الأشخاص', 'People'));
    ws.columns = cols.map(function (c) { return { key: c.key, width: c.width }; });
    styleSheet(ws, cols, L('الأشخاص اللي قابلتهم', 'People met') + ' — ' + stamp());
    list.forEach(function (p) {
      ws.addRow({
        name: p.name || '', phone: p.phone || '', job: p.job || '', count: p.count,
        place: p.last.place || '', v: p.last.v || '', u: centerName(p.last.gov, p.last.u), g: govName(p.last.gov),
        date: dmy(p.last.t), notes: p.notes.join(' | ')
      });
    });
    bodyStyle(ws, 3, cols.length);
    wb.xlsx.writeBuffer().then(function (buf) {
      download(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'aman-people-' + stamp() + '.xlsx');
      toast(L('ملف الإكسل نزل', 'Excel file downloaded'));
    });
  }).catch(function () { toast(L('مش قادر أحمّل ملف التصدير. اتأكد من النت وجرّب تاني.', 'Could not load the export file. Check your connection and try again.')); });
}

/* ---------------- pdf ---------------- */
var PW = 1400, PH = 1980, PM = 90, PHEAD = 184, PBAND = 12;
function wrapLines(ctx, text, maxW, maxLines) {
  text = String(text || '');
  if (!text) return [''];
  var words = text.split(/\s+/), lines = [], cur = '';
  for (var i = 0; i < words.length; i++) {
    var t = cur ? cur + ' ' + words[i] : words[i];
    if (ctx.measureText(t).width <= maxW) cur = t;
    else { if (cur) lines.push(cur); cur = words[i]; }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    var last = lines[maxLines - 1];
    while (last && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
    lines[maxLines - 1] = last + '…';
  }
  return lines;
}
function imgLoad(src) {
  return new Promise(function (res) {
    var im = new Image();
    im.onload = function () { res(im); };
    im.onerror = function () { res(null); };
    im.src = src;
  });
}
var PHOTO_MAX = 60;
function loadPhotoItems(list) {
  var picks = [];
  list.forEach(function (v) {
    (v.photos || []).forEach(function (pid) { if (picks.length < PHOTO_MAX) picks.push({ pid: pid, v: v }); });
  });
  return Promise.all(picks.map(function (it) {
    return getPhoto(it.pid).then(function (src) {
      if (!src) return null;
      return imgLoad(src).then(function (im) { return im ? { im: im, v: it.v } : null; });
    }).catch(function () { return null; });
  })).then(function (arr) { return arr.filter(Boolean); });
}
function pdfReport(opt) {
  return loadScript('jspdf.umd.min.js').then(function () {
    var ready = Promise.resolve();
    try { ready = Promise.all([document.fonts.load('700 38px Cairo'), document.fonts.load('600 24px Cairo'), document.fonts.load('400 22px Cairo')]).then(function () { return document.fonts.ready; }); } catch (e) { }
    return ready.then(function () {
      var jsPDF = window.jspdf.jsPDF;
      var cols = opt.cols, rows = opt.rows, usable = PW - PM * 2;
      var ltr = cfg.lang !== 'ar';
      var canvases = [], cv = null, ctx = null, y = 0, pageNo = 0;
      function newPage(withTable) {
        cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
        ctx = cv.getContext('2d'); ctx.direction = ltr ? 'ltr' : 'rtl'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, PW, PH);
        ctx.fillStyle = '#0f3b4c'; ctx.fillRect(0, 0, PW, PHEAD);
        var gr = ctx.createLinearGradient(0, PHEAD, PW, PHEAD + PBAND);
        gr.addColorStop(0, '#0f3b4c'); gr.addColorStop(.5, '#1b6b5a'); gr.addColorStop(1, '#c98a2e');
        ctx.fillStyle = gr; ctx.fillRect(0, PHEAD, PW, PBAND);
        var tx = ltr ? PM : PW - PM;
        ctx.textAlign = ltr ? 'left' : 'right';
        ctx.fillStyle = '#ffffff'; ctx.font = '700 40px Cairo';
        ctx.fillText(opt.title, tx, 82);
        ctx.fillStyle = '#bcd8d6'; ctx.font = '400 23px Cairo';
        ctx.fillText(opt.subtitle, tx, 124);
        ctx.fillText(opt.meta || '', tx, 160);
        pageNo++;
        canvases.push(cv);
        y = PHEAD + PBAND + 44;
        if (withTable === false) return;
        ctx.fillStyle = '#0f3b4c'; ctx.fillRect(PM, y - 30, usable, 46);
        ctx.fillStyle = '#ffffff'; ctx.font = '700 21px Cairo'; ctx.textAlign = 'center';
        var x = ltr ? PM : PW - PM;
        cols.forEach(function (c) {
          ctx.fillText(c.label, ltr ? x + c.w / 2 : x - c.w / 2, y);
          x += ltr ? c.w : -c.w;
        });
        y += 34;
      }
      newPage(true);
      rows.forEach(function (row, ri) {
        ctx.font = '400 21px Cairo';
        var cellLines = cols.map(function (c) { return wrapLines(ctx, row[c.k], c.w - 20, 2); });
        var maxL = 1; cellLines.forEach(function (l) { maxL = Math.max(maxL, l.length); });
        var noteLines = [];
        if (opt.showNotes && row.note) noteLines = wrapLines(ctx, L('ملاحظة: ', 'Note: ') + row.note, usable - 24, 3);
        var rh = 22 + maxL * 30 + (noteLines.length ? noteLines.length * 27 + 8 : 0);
        if (y + rh > PH - 96) newPage(true);
        if (ri % 2 === 1) { ctx.fillStyle = '#f4fafa'; ctx.fillRect(PM, y - 24, usable, rh); }
        ctx.strokeStyle = '#d3e3e3'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(PM, y + rh - 26); ctx.lineTo(PW - PM, y + rh - 26); ctx.stroke();
        var cx = ltr ? PM : PW - PM;
        cols.forEach(function (c, ci) {
          var al = c.align || (ltr ? 'left' : 'right');
          ctx.textAlign = al;
          ctx.fillStyle = '#12313f'; ctx.font = (ci === 0 ? '600 ' : '400 ') + '21px Cairo';
          var tx = al === 'center' ? (ltr ? cx + c.w / 2 : cx - c.w / 2) : (ltr ? cx + 10 : cx - 10);
          cellLines[ci].forEach(function (ln, li) { ctx.fillText(ln, tx, y + li * 30); });
          cx += ltr ? c.w : -c.w;
        });
        if (noteLines.length) {
          ctx.textAlign = ltr ? 'left' : 'right';
          ctx.fillStyle = '#0e6b7a'; ctx.font = '600 20px Cairo';
          var nx = ltr ? PM + 10 : PW - PM - 10;
          noteLines.forEach(function (ln, li) { ctx.fillText(ln, nx, y + maxL * 30 + 2 + li * 27); });
        }
        y += rh;
      });
      if (opt.photoItems && opt.photoItems.length) {
        var per = 6, cn = 2;
        var cellW = Math.floor((usable - 30) / cn), cellH = 450, capH = 44, gapY = 34;
        for (var i = 0; i < opt.photoItems.length; i += per) {
          newPage(false);
          var top = PHEAD + PBAND + 40;
          for (var j = 0; j < per && i + j < opt.photoItems.length; j++) {
            var it = opt.photoItems[i + j];
            var col = j % cn, rw = Math.floor(j / cn);
            var x0 = ltr ? PM + col * (cellW + 30) : PW - PM - cellW - col * (cellW + 30);
            var y0 = top + rw * (cellH + capH + gapY);
            ctx.fillStyle = '#f2f7f8'; ctx.fillRect(x0, y0, cellW, cellH);
            var ar = it.im.width / it.im.height;
            var w = cellW, hh = w / ar;
            if (hh > cellH) { hh = cellH; w = hh * ar; }
            try { ctx.drawImage(it.im, x0 + (cellW - w) / 2, y0 + (cellH - hh) / 2, w, hh); } catch (e) { }
            ctx.textAlign = ltr ? 'left' : 'right';
            ctx.fillStyle = '#12313f'; ctx.font = '600 20px Cairo';
            var cap = (it.v.n || '') + ' · ' + dmy(it.v.t);
            ctx.fillText(cap.length > 44 ? cap.slice(0, 43) + '…' : cap, ltr ? x0 + 4 : x0 + cellW - 4, y0 + cellH + 30);
          }
        }
      }
      canvases.forEach(function (c, i) {
        var g = c.getContext('2d');
        g.strokeStyle = '#d3e3e3'; g.beginPath(); g.moveTo(PM, PH - 74); g.lineTo(PW - PM, PH - 74); g.stroke();
        g.fillStyle = '#5a7784'; g.font = '400 19px Cairo'; g.direction = ltr ? 'ltr' : 'rtl';
        g.textAlign = ltr ? 'left' : 'right';
        g.fillText(opt.footer || '', ltr ? PM : PW - PM, PH - 42);
        g.textAlign = ltr ? 'right' : 'left';
        g.fillText((i + 1) + ' / ' + canvases.length, ltr ? PW - PM : PM, PH - 42);
      });
      var doc = new jsPDF({ unit: 'pt', format: 'a4' });
      canvases.forEach(function (c, i) { if (i) doc.addPage(); doc.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 595, 842); });
      doc.save(opt.file + '.pdf');
      toast(L('ملف PDF نزل', 'PDF downloaded'));
    });
  }).catch(function () { toast(L('مش قادر أحمّل ملف التصدير. اتأكد من النت وجرّب تاني.', 'Could not load the export file. Check your connection and try again.')); });
}
function expVisitsPdf() {
  var list = filteredVisits();
  if (!list.length) { toast(L('مفيش زيارات تتصدّر', 'No visits to export')); return; }
  var filt = [];
  if (FV.gov) filt.push(govName(FV.gov));
  if (FV.cat) filt.push(typeLabel(FV.cat));
  if (FV.from) filt.push(L('من ', 'from ') + FV.from);
  if (FV.to) filt.push(L('إلى ', 'to ') + FV.to);
  if (FV.q) filt.push('«' + FV.q + '»');
  var build = function (photoItems) {
    pdfReport({
      title: L('تقرير الزيارات الميدانية', 'Field visits report'),
      subtitle: L('الموظف: ', 'Employee: ') + (list[0].who || '—') + '   ·   ' + L('عدد الزيارات: ', 'Visits: ') + n2(list.length),
      meta: (filt.length ? L('الفلتر: ', 'Filter: ') + filt.join(' · ') + '   ·   ' : '') + L('تاريخ التقرير: ', 'Report date: ') + dmy(new Date()),
      footer: L('أمان أوت دور لوكيشن — نسخة الموظف', 'Aman Outdoor Location — employee version'),
      showNotes: !!XO.notes,
      photoItems: photoItems || [],
      cols: [
        { label: L('التاريخ', 'Date'), k: 'd', w: 130 },
        { label: L('الجهة', 'Place'), k: 'n', w: 350 },
        { label: L('القرية', 'Village'), k: 'v', w: 175 },
        { label: L('المركز', 'Center'), k: 'u', w: 185 },
        { label: L('الموظف', 'Employee'), k: 'who', w: 165 },
        { label: L('أشخاص', 'People'), k: 'pc', w: 95, align: 'center' },
        { label: L('التقييم', 'Rating'), k: 'rate', w: 120 }
      ],
      rows: list.map(function (v) {
        return { d: dmy(v.t), n: v.n + (v.catName ? ' · ' + v.catName : ''), v: v.v || '—', u: visitCenter(v), who: v.who || '—', pc: n2((v.people || []).length), rate: v.rate ? rateLabel(v.rate) : '—', note: v.note || '' };
      }),
      file: 'aman-visits-' + stamp()
    });
  };
  if (!XO.photos) { build([]); return; }
  toast(L('بنجهز الصور…', 'Preparing the photos…'));
  loadPhotoItems(list).then(build).catch(function () { build([]); });
}
function expPeoplePdf() {
  var list = filteredPeople();
  if (!list.length) { toast(L('مفيش أشخاص تتصدّر', 'No people to export')); return; }
  pdfReport({
    title: L('الأشخاص اللي قابلتهم', 'People met'),
    subtitle: L('عدد الأشخاص: ', 'People: ') + n2(list.length) + '   ·   ' + L('إجمالي الزيارات: ', 'Visits: ') + n2(list.reduce(function (a, b) { return a + b.count; }, 0)),
    meta: (FP.q ? L('البحث: ', 'Search: ') + '«' + FP.q + '»   ·   ' : '') + L('تاريخ التقرير: ', 'Report date: ') + dmy(new Date()),
    footer: L('أمان أوت دور لوكيشن — نسخة الموظف', 'Aman Outdoor Location — employee version'),
    showNotes: !!XO.notes,
    cols: [
      { label: L('الاسم', 'Name'), k: 'name', w: 250 },
      { label: L('الموبايل', 'Mobile'), k: 'phone', w: 170 },
      { label: L('المهنة', 'Job'), k: 'job', w: 220 },
      { label: L('زيارات', 'Visits'), k: 'count', w: 95, align: 'center' },
      { label: L('آخر جهة', 'Last place'), k: 'place', w: 295 },
      { label: L('آخر زيارة', 'Last visit'), k: 'date', w: 190 }
    ],
    rows: list.map(function (p) {
      return { name: p.name || L('بدون اسم', 'No name'), phone: p.phone || '—', job: p.job || '—', count: n2(p.count), place: p.last.place || '—', date: dmy(p.last.t), note: p.notes.join(' · ') };
    }),
    file: 'aman-people-' + stamp()
  });
}

/* ---------------- events ---------------- */
var pushed = 0;
var _go = go;
go = function (name, p) { _go(name, p); pushed++; try { history.pushState({ l: pushed }, ''); } catch (e) { } };
back = (function (orig) {
  return function () {
    if (pushed > 0) { try { history.back(); return; } catch (e) { } }
    STACK = []; ROUTE = { name: 'home', p: {} }; render();
  };
})(back);
window.addEventListener('popstate', function () {
  if (pushed > 0) pushed--;
  var prev = STACK.pop() || { name: 'home', p: {} };
  ROUTE = prev; render();
});

function onClick(e) {
  var t = e.target;
  var b = t.closest ? t.closest('[data-act]') : null;
  if (!b) return;
  var act = b.getAttribute('data-act'), id = b.getAttribute('data-id');
  if (act === 'back') { back(); return; }
  if (act === 'tab') { STACK = []; pushed = 0; ROUTE = { name: id, p: {} }; render(); window.scrollTo(0, 0); return; }
  if (act === 'goAdd') { F = null; go('add', {}); return; }
  if (act === 'openPlace') { go('place', { id: id }); return; }
  if (act === 'openVisit') { go('vdetail', { id: id }); return; }
  if (act === 'newVisit') { V = freshVisit(); go('visit', { id: id }); return; }
  if (act === 'editPlace') { F = null; go('add', { id: id }); return; }
  if (act === 'savePlace') { savePlace(); return; }
  if (act === 'saveVisit') { saveVisit(id, b.getAttribute('data-draft') === '1'); return; }
  if (act === 'pickCat') { F.cat = id; if (id !== 'school') F.stage = ''; render(); return; }
  if (act === 'pickStage') { F.stage = (F.stage === id ? '' : id); render(); return; }
  if (act === 'pickRate') { V.rate = (V.rate === id ? '' : id); render(); return; }
  if (act === 'addPerson') { V.people.push({ contact: '', cphone: '', occ: '', note: '' }); render(); return; }
  if (act === 'delPerson') { V.people.splice(Number(id), 1); render(); return; }
  if (act === 'delPhoto') {
    var pid = V.photos.splice(Number(id), 1)[0];
    if (pid) { idbDel(pid); delete photoCache()[pid]; }
    render(); return;
  }
  if (act === 'zoomPhoto') { getPhoto(id).then(function (src) { if (src) photoSheet(src); }); return; }
  if (act === 'delVisit') {
    var v = visits.filter(function (x) { return x.id === id; })[0];
    confirmSheet(L('امسح الزيارة', 'Delete visit'), L('الزيارة هتتمسح من سجلك. مش هينفع ترجع.', 'This visit will be removed from your record. This cannot be undone.'), L('امسح', 'Delete'), true, function () {
      visits = visits.filter(function (x) { return x.id !== id; });
      save(K.visits, visits);
      if (v) (v.photos || []).forEach(function (p) { idbDel(p); delete photoCache()[p]; });
      toast(L('الزيارة اتمسحت', 'Visit deleted'));
      STACK = [{ name: 'home', p: {} }]; ROUTE = { name: 'visits', p: {} }; render();
    });
    return;
  }
  if (act === 'delPlace') {
    var p = placeById(id);
    confirmSheet(L('امسح الجهة', 'Delete place'), L('هتتمسح الجهة وكل زياراتها (' + n2(visitsOfPlace(id).length) + ' زيارة).', 'The place and its ' + n2(visitsOfPlace(id).length) + ' visits will be deleted.'), L('امسح', 'Delete'), true, function () {
      var vs = visitsOfPlace(id);
      vs.forEach(function (v) { (v.photos || []).forEach(function (ph) { idbDel(ph); delete photoCache()[ph]; }); });
      visits = visits.filter(function (v) { return v.placeId !== id; });
      places = places.filter(function (x) { return x.id !== id; });
      save(K.places, places); save(K.visits, visits);
      toast(L('الجهة اتمسحت', 'Place deleted'));
      STACK = []; ROUTE = { name: 'home', p: {} }; render(); window.scrollTo(0, 0);
    });
    return;
  }
  if (act === 'lang') { setLang(id); return; }
  if (act === 'theme') { setTheme(cfg.theme === 'dark' ? 'light' : 'dark'); return; }
  if (act === 'backupOut') { backupOut(); return; }
  if (act === 'backupIn') { backupIn(); return; }
  if (act === 'wipe') {
    confirmSheet(L('امسح كل البيانات', 'Delete all data'), L('كل الجهات والزيارات والصور هتتمسح من الموبايل. نزّل نسخة احتياطية الأول لو محتاجها.', 'All places, visits and photos will be removed from this phone. Download a backup first if you need it.'), L('امسح كل حاجة', 'Delete everything'), true, function () {
      confirmSheet(L('متأكد؟', 'Are you sure?'), L('ده مش هينفع يترجع.', 'This cannot be undone.'), L('أيوه امسح', 'Yes, delete'), true, function () {
        places = []; visits = []; save(K.places, places); save(K.visits, visits);
        photoCache.c = Object.create(null); cfg.lastBackup = ''; save(K.cfg, cfg);
        toast(L('اتمسح كله', 'All data deleted')); STACK = []; ROUTE = { name: 'home', p: {} }; render();
      });
    });
    return;
  }
  if (act === 'expVisitsExcel') { expVisitsExcel(); return; }
  if (act === 'expVisitsPdf') { expVisitsPdf(); return; }
  if (act === 'expPeopleExcel') { expPeopleExcel(); return; }
  if (act === 'expPeoplePdf') { expPeoplePdf(); return; }
}
function rerenderKeeping(key) {
  var el = document.querySelector('[data-input="' + key + '"]');
  var pos = el && el.selectionStart;
  render();
  var n = document.querySelector('[data-input="' + key + '"]');
  if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } }
}
function onInput(e) {
  var el = e.target;
  if (el.hasAttribute('data-p')) {
    var i = Number(el.getAttribute('data-p')), f = el.getAttribute('data-pf');
    if (V && V.people[i]) V.people[i][f] = el.value;
    return;
  }
  var k = el.getAttribute('data-input');
  if (!k) return;
  if (k === 'hsearch') { HSEARCH = el.value; rerenderKeeping('hsearch'); return; }
  if (k === 'fvq') { FV.q = el.value; rerenderKeeping('fvq'); return; }
  if (k === 'fpq') { FP.q = el.value; rerenderKeeping('fpq'); return; }
  if (k === 'fvfrom') { FV.from = el.value; render(); return; }
  if (k === 'fvto') { FV.to = el.value; render(); return; }
  if (k === 'who') {
    V.who = el.value;
    var btn = document.querySelector('[data-act="saveVisit"]');
    if (btn) btn.disabled = !V.who.trim();
    return;
  }
  if (k === 'note') { V.note = el.value; return; }
  if (F) F[k] = el.value;
}
function onChange(e) {
  var el = e.target;
  var xo = el.getAttribute('data-xo');
  if (xo) { XO[xo] = !!el.checked; save(K.xo, XO); return; }
  if (el.hasAttribute('data-photopick')) {
    var f = el.files && el.files[0];
    if (!f) return;
    toast(L('بنجهز الصورة…', 'Preparing the photo…'));
    compressImage(f).then(function (data) {
      var pid = uid();
      return idbPut(pid, data).then(function () { photoCache()[pid] = data; V.photos.push(pid); render(); });
    }).catch(function () { toast(L('الصورة مش اتقرأت، جرّب تاني', 'Could not read the photo, try again')); });
    return;
  }
  var s = el.getAttribute('data-sel');
  if (!s) return;
  if (s === 'gov') { F.gov = el.value; F.cid = ''; F.village = ''; F.other = false; F.villageText = ''; render(); return; }
  if (s === 'cid') { F.cid = el.value; F.village = ''; F.other = false; F.villageText = ''; render(); return; }
  if (s === 'village') {
    if (el.value === '__other') { F.other = true; F.village = ''; } else { F.other = false; F.village = el.value; }
    render(); return;
  }
  if (s === 'fvgov') { FV.gov = el.value; render(); return; }
  if (s === 'fvacat') { FV.cat = el.value; render(); return; }
}
document.addEventListener('click', onClick);
document.addEventListener('input', onInput);
document.addEventListener('change', onChange);

/* ---------------- init ---------------- */
function init() {
  document.documentElement.lang = cfg.lang;
  document.documentElement.dir = dir();
  document.documentElement.setAttribute('data-theme', cfg.theme);
  if (!document.getElementById('toast')) { var t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  render();
}
init();
})();
