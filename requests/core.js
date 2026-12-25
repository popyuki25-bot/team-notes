/* core.js — state, storage, i18n, helpers, aggregation, navigation */
(function () {
  'use strict';
  var KEY = 'ueo_requests_v1';

  var AR = {
    appTitle: 'Abo Elyouser Dashboard', appSub: 'Upper Egypt Outdoor · Area Manager',
    navHome: 'الرئيسية', navUpload: 'ارفع شيت', navAdd: 'إضافة', navHistory: 'السجل', navSheets: 'الملفات', back: 'رجوع',
    kpiToday: 'إجمالي طلبات اليوم', kpiVisit: 'من زيارات', kpiBranch: 'من فروع', kpiMonth: 'تراكمي الشهر',
    kpiEmps: 'موظفين جابوا طلبات', kpiTop: 'أعلى أريا', kpiLow: 'أقل أريا',
    hierarchy: 'التقسيم: أريا ← تيم ليدر ← موظف', tapHint: 'اضغط على أي أريا أو تيم ليدر لعرض التفاصيل',
    all: 'الكل', visit: 'أوت دور', store: 'ستور', sis: 'SIS', branch: 'فرع', other: 'غير محدد', source: 'المصدر',
    gov: 'المحافظة', filterGov: 'المحافظة', modeArea: 'الأريا', modeEmp: 'الموظفين',
    colStore: 'ستور', colVisit: 'أوت دور', colSis: 'SIS', colTotal: 'الإجمالي', colPctDay: '% اليوم',
    colVisitShort: 'أوت', colTotalShort: 'إجمالي',
    colorRule: 'اللون على نسبة الستور: أخضر = الأوت دور أكتر · برتقالي = متقارب · أحمر = الستور أكتر',
    exportArea: 'تصدير الأريا', exportEmp: 'تصدير الموظفين',
    areaMode: 'كروت الأريا والمحافظات — بدون أسماء', empMode: 'الموظفين والتيم ليدرز',
    filterSrc: 'المصدر', filterArea: 'الأريا', filterTl: 'التيم ليدر', filterTeam: 'الفريق',
    team: 'الفريق', teams: 'الفرق', teamTotal: 'إجمالي الأريا', teamSub: 'اضغط على كارت الفريق للفلترة',
    noTeam: 'اختار الفريق الأول',
    sheetsTitle: 'الشيتات المرفوعة', sheetFile: 'الملف', sheetTeam: 'الفريق', sheetDates: 'التواريخ',
    sheetRows: 'صفوف', sheetTime: 'وقت الرفع', delSheet: 'حذف',
    confirmDelSheet: 'هتحذف الشيت ده وكل الصفوف اللي جواه؟',
    newWord: 'جديد', updWord: 'اتحدّث', dupWord: 'مكرر', remWord: 'هيتشال',
    modeUpdate: 'تحديث (الافتراضي — بدون حذف)', modeReplace: 'استبدال كامل ليوم/فريق (بيحذف)', modeMerge: 'جمع بدون استبدال',
    revenue: 'Revenue', pos: 'POS', leads: 'Leads', colProj: 'توقع الشهر', kpiCols: 'أعمدة KPI',
    colToday: 'اليوم', colMonth: 'الشهر', colShare: 'من الإجمالي', colDelta: 'الفرق',
    empty: 'مفيش بيانات للتاريخ ده. ارفع ملف أو ضيف سطر.',
    emptyAreas: 'مفيش بيانات مطابقة للفلاتر.',
    uploadTitle: 'رفع ملف الطلبات', uploadSub: 'Excel (xlsx) أو CSV — الأعمدة الثابتة: التاريخ · الأريا · التيم ليدر · اسم الموظف · HRID · عدد الطلبات · المصدر · اسم الفرع · ملاحظات',
    pickFile: 'اختر ملف', orDemo: 'بيانات تجريبية', fileHint: 'الملف بيتقري على الموبايل بس — مش بيتبعت لأي سيرفر.',
    mapTitle: 'مطابقة الأعمدة', mapSub: 'الأعمدة اتعرّفت تلقائيًا. راجعها وعدّل لو محتاج.', autoOk: 'تم التعرف تلقائيًا',
    previewTitle: 'مراجعة قبل الحفظ', confirmSave: 'حفظ البيانات', cancel: 'إلغاء',
    rowsWord: 'صف', toSave: 'هيتحفظ', totalWord: 'إجمالي الطلبات',
    savedOk: 'تم حفظ البيانات', dupMerged: 'تم دمج صفوف مكررة',
    addTitle: 'إضافة سطر', save: 'حفظ', date: 'التاريخ', count: 'عدد الطلبات', branchName: 'اسم الفرع (اختياري)',
    note: 'ملاحظات', hrid: 'HRID', empName: 'اسم الموظف', areaName: 'الأريا', tlName: 'التيم ليدر',
    added: 'تمت الإضافة', needFields: 'اكمل: التاريخ والأريا والتيم ليدر والموظف والعدد',
    settings: 'الإعدادات', demoData: 'بيانات تجريبية', clearDemo: 'مسح البيانات التجريبية',
    clearAll: 'مسح كل البيانات', backup: 'نسخة احتياطية (ملف)', restore: 'استرجاع نسخة', close: 'إغلاق',
    demoOn: 'اتضافت بيانات تجريبية', cleared: 'اتمسحت البيانات',
    history: 'سجل الأيام', compare: 'مقارنة يومين', comparePick: 'اختار يومين للمقارنة',
    today: 'اليوم', month: 'الشهر', share: 'من الإجمالي', diff: 'الفرق عن اليوم السابق',
    day: 'يوم', requests: 'طلب', noData: 'لا يوجد',
    image: 'صورة الداشبورد', excel: 'تصدير Excel', sharing: 'جاري تجهيز الصورة…',
    imgNote: 'الصورة بتتجهز من الداش بورد والجداول الظاهرة، وتتبعت على واتساب من زرار المشاركة.',
    confirmClear: 'متأكد؟ ده هيمسح كل البيانات المسجلة.',
    area: 'أريا', tl: 'تيم ليدر', employee: 'موظف', areas: 'أريا', tls: 'تيم ليدر', emps: 'موظفين',
    needFile: 'اختار ملف أول', badFile: 'مش عارف أقرا الملف ده', noCols: 'لازم تحدد عمود التاريخ والموظف وعدد الطلبات',
    srcUnknown: 'غير محدد', pageTitle: 'Abo Elyouser Dashboard',
    tgtCol: 'التارجت', achCol: 'المحقق', trxCol: 'TRX', custCol: 'العميل',
    sheetType: 'نوع الشيت', kpiDash: 'تحليل KPI', visitsDash: 'تحليل الزيارات'
  };
  var EN = {
    appTitle: 'Abo Elyouser Dashboard', appSub: 'Upper Egypt Outdoor · Area Manager',
    navHome: 'Home', navUpload: 'Upload sheet', navAdd: 'Add', navHistory: 'History', back: 'Back',
    kpiToday: "Today's total", kpiVisit: 'From visits', kpiBranch: 'From branches', kpiMonth: 'Month to date',
    kpiEmps: 'Employees with requests', kpiTop: 'Top area', kpiLow: 'Lowest area',
    hierarchy: 'Area → Team leader → Employee', tapHint: 'Tap an area or team leader to drill down',
    all: 'All', visit: 'Outdoor', store: 'Store', sis: 'SIS', branch: 'Branch', other: 'Unspecified', source: 'Source',
    gov: 'Governorate', filterGov: 'Governorate', modeArea: 'Areas', modeEmp: 'People',
    colStore: 'Store', colVisit: 'Outdoor', colSis: 'SIS', colTotal: 'Total', colPctDay: '% of day',
    colVisitShort: 'Out', colTotalShort: 'Total',
    colorRule: 'Colour follows the store share: green = outdoor leads · orange = even · red = store leads',
    exportArea: 'Export areas', exportEmp: 'Export people',
    areaMode: 'Area and governorate cards — no names', empMode: 'Employees and team leaders',
    filterSrc: 'Source', filterArea: 'Area', filterTl: 'Team leader', filterTeam: 'Team',
    team: 'Team', teams: 'Teams', teamTotal: 'Area total', teamSub: 'Tap a team card to filter',
    noTeam: 'Pick the team first',
    sheetsTitle: 'Uploaded sheets', sheetFile: 'File', sheetTeam: 'Team', sheetDates: 'Dates',
    sheetRows: 'rows', sheetTime: 'Uploaded', delSheet: 'Delete',
    confirmDelSheet: 'Delete this sheet and every row that came from it?',
    newWord: 'new', updWord: 'updated', dupWord: 'duplicate', remWord: 'removed',
    modeUpdate: 'Update (default, never deletes)', modeReplace: 'Full replace for this day/team (deletes)', modeMerge: 'Add counts, no replace',
    revenue: 'Revenue', pos: 'POS', leads: 'Leads', colProj: 'Month proj.', kpiCols: 'KPI columns',
    colToday: 'Today', colMonth: 'Month', colShare: 'Share', colDelta: 'Δ',
    empty: 'No data for this date. Upload a file or add a row.',
    emptyAreas: 'No rows match the filters.',
    uploadTitle: 'Upload requests file', uploadSub: 'Excel (xlsx) or CSV — fixed columns: Date · Area · Team leader · Employee · HRID · Requests · Source · Branch · Notes',
    pickFile: 'Choose file', orDemo: 'Demo data', fileHint: 'The file is read on your phone only — never uploaded to a server.',
    mapTitle: 'Column mapping', mapSub: 'Columns detected automatically. Review and adjust if needed.', autoOk: 'Auto-detected',
    previewTitle: 'Review before saving', confirmSave: 'Save data', cancel: 'Cancel',
    rowsWord: 'rows', toSave: 'will be saved', totalWord: 'Total requests',
    savedOk: 'Data saved', dupMerged: 'duplicate rows merged',
    addTitle: 'Add a row', save: 'Save', date: 'Date', count: 'Requests', branchName: 'Branch name (optional)',
    note: 'Notes', hrid: 'HRID', empName: 'Employee', areaName: 'Area', tlName: 'Team leader',
    added: 'Row added', needFields: 'Fill date, area, team leader, employee and count',
    settings: 'Settings', demoData: 'Demo data', clearDemo: 'Clear demo data',
    clearAll: 'Clear all data', backup: 'Backup file', restore: 'Restore backup', close: 'Close',
    demoOn: 'Demo data added', cleared: 'Data cleared',
    history: 'Daily history', compare: 'Compare two days', comparePick: 'Pick two days to compare',
    today: 'Today', month: 'Month', share: 'Share', diff: 'Change vs previous day',
    day: 'day', requests: 'requests', noData: 'none',
    image: 'Dashboard image', excel: 'Export Excel', sharing: 'Preparing image…',
    imgNote: 'The image is built from the dashboard and visible tables, then shared to WhatsApp.',
    confirmClear: 'Sure? This deletes all saved data.',
    area: 'Area', tl: 'Team leader', employee: 'Employee', areas: 'Areas', tls: 'Team leaders', emps: 'Employees',
    needFile: 'Pick a file first', badFile: 'Could not read this file', noCols: 'Map date, employee and requests',
    srcUnknown: 'Unspecified', pageTitle: 'Abo Elyouser Dashboard',
    tgtCol: 'Target', achCol: 'Achievement', trxCol: 'TRX', custCol: 'Customer',
    sheetType: 'Sheet type', kpiDash: 'KPI analysis', visitsDash: 'Visits analysis'
  };

  var T = function (k) {
    var d = S.lang === 'ar' ? AR : EN;
    return d[k] || (AR[k] || k);
  };

  /* ---------- dates ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return iso(new Date()); }
  function addDays(s, n) {
    var p = String(s).split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setDate(d.getDate() + n);
    return iso(d);
  }
  function monthStart(s) { return s.slice(0, 7) + '-01'; }
  function fmtDay(s) {
    var p = String(s).split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    var wd = S.lang === 'ar' ? ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][d.getDay()] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
    return wd + ' ' + (+p[2]) + '/' + (+p[1]) + '/' + p[0];
  }
  function shortDay(s) {
    var p = String(s).split('-');
    return (+p[2]) + '/' + (+p[1]);
  }

  /* ---------- numbers ---------- */
  function num(v) {
    var n = typeof v === 'number' ? v : parseInt(String(v).replace(/[^\d-]/g, ''), 10);
    return isFinite(n) ? n : 0;
  }
  function fmt(n) { return num(n).toLocaleString('en-US'); }
  function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function norm(s) {
    return String(s || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
  }
  function normKey(s) { return norm(s).toLowerCase(); }

  /* ---------- source ---------- */
  function srcOf(r) {
    var v = normKey(r.src);
    if (/\bsis\b|sis/.test(v)) return 'sis';
    if (/ستور|فرع|store|branch|outlet/.test(v)) return 'store';
    if (/فيزيت|زيار|visit|field|outdoor|اوت|أوت|خارج/.test(v)) return 'visit';
    return 'other';
  }

  /* ---------- state ---------- */
  var S = {
    rows: [], uploads: [], mapping: null, lang: 'ar', theme: 'light', demo: false, showKpi: false, mode: 'area',
    view: 'home', date: todayISO(), f: { src: '', area: '', gov: '', tl: '', team: '', emp: '' }, hc: null, hcArea: '',
    sheetType: '', fileName: '', detectedBy: '', dmode: 'day', from: '', to: '', tpl: {}, orient: 'p',
    nav: { area: '', tl: '' }, stack: [], restored: false
  };

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 2, rows: S.rows, uploads: S.uploads, mapping: S.mapping, lang: S.lang, theme: S.theme,
        demo: S.demo, date: S.date, showKpi: S.showKpi, hc: S.hc,
        sheetType: S.sheetType, fileName: S.fileName, detectedBy: S.detectedBy, dmode: S.dmode, from: S.from, to: S.to, tpl: S.tpl || {}, orient: S.orient || 'p', hcArea: S.hcArea || ''
      }));
    } catch (e) { toast('Storage full?', true); }
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var o = JSON.parse(raw);
      if (o && Array.isArray(o.rows)) {
        S.rows = o.rows.map(function (r, i) {
          return {
            id: r.id || ('r' + i), d: r.d || '', area: r.area || '', gov: r.gov || '', tl: r.tl || '', team: r.team || '',
            emp: r.emp || '', hrid: r.hrid || '', n: num(r.n), src: r.src || '', branch: r.branch || '',
            rev: dec(r.rev), pos: dec(r.pos), leads: dec(r.leads), up: r.up || '',
            note: r.note || '', tm: r.tm || '', demo: !!r.demo,
            tgt: dec(r.tgt), ach: dec(r.ach), trx: dec(r.trx), cust: r.cust || ''
          };
        });
        S.mapping = o.mapping || null; S.lang = o.lang || 'ar'; S.theme = o.theme || 'light';
        S.demo = !!o.demo; S.date = o.date || todayISO(); S.restored = true;
        S.uploads = Array.isArray(o.uploads) ? o.uploads : [];
        S.hc = (o.hc && Array.isArray(o.hc.rows)) ? o.hc : null;
        S.hcArea = o.hcArea || '';
        S.showKpi = !!o.showKpi;
        S.sheetType = o.sheetType || ''; S.fileName = o.fileName || ''; S.detectedBy = o.detectedBy || '';
        S.dmode = o.dmode === 'range' ? 'range' : 'day'; S.from = o.from || ''; S.to = o.to || '';
        S.tpl = (o.tpl && typeof o.tpl === 'object') ? o.tpl : {};
        S.orient = o.orient === 'l' ? 'l' : 'p';
      }
    } catch (e) { }
  }

  /* ---------- aggregation ---------- */
  function dec(v) {
    var n = typeof v === 'number' ? v : parseFloat(String(v === null || v === undefined ? '' : v).replace(/[^\d.\-]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function teamOf(r) { return r.team || r.tl || r.area || '—'; }
  function rowKey(r) { return teamOf(r) + '|' + (r.d || '') + '|' + empKey(r) + '|' + srcOf(r); }

  function pass(r, f) {
    if (f.src && srcOf(r) !== f.src) return false;
    if (f.team && teamOf(r) !== f.team) return false;
    if (f.gov && (r.gov || '—') !== f.gov) return false;
    if (f.area && r.area !== f.area) return false;
    if (f.tl && r.tl !== f.tl) return false;
    if (f.emp && empKey(r) !== f.emp) return false;
    return true;
  }
  function dayRows(date, f) {
    f = f || S.f;
    return S.rows.filter(function (r) { return r.d === date && pass(r, f); });
  }
  function monthRows(date, f) {
    f = f || S.f;
    var m = date.slice(0, 7);
    return S.rows.filter(function (r) { return r.d.slice(0, 7) === m && r.d <= date && pass(r, f); });
  }
  function total(rows) { return rows.reduce(function (a, r) { return a + num(r.n); }, 0); }
  function bySrc(rows, s) { return total(rows.filter(function (r) { return srcOf(r) === s; })); }

  function groupBy(rows, keyFn) {
    var map = {}, order = [];
    rows.forEach(function (r) {
      var k = keyFn(r);
      if (!map[k]) { map[k] = { key: k, n: 0, v: 0, b: 0, s: 0, rows: [] }; order.push(k); }
      map[k].n += num(r.n);
      var s = srcOf(r);
      if (s === 'visit') map[k].v += num(r.n); else if (s === 'sis') map[k].s += num(r.n); else if (s === 'branch') map[k].b += num(r.n);
      map[k].rows.push(r);
    });
    return order.map(function (k) { return map[k]; });
  }

  function empKey(r) { return r.hrid ? ('h:' + r.hrid) : ('n:' + normKey(r.emp)); }

  function sums(rows) {
    var o = { store: 0, visit: 0, sis: 0, other: 0 };
    rows.forEach(function (r) {
      var n = num(r.n), k = srcOf(r);
      if (o[k] === undefined || k === 'other') o.other += n; else o[k] += n;
    });
    return o;
  }

  function build(date, f) {
    f = f || S.f;
    var prevDate = addDays(date, -1);
    var dRows = dayRows(date, f), pRows = dayRows(prevDate, f), mRows = monthRows(date, f);
    var dTot = total(dRows), mTot = total(mRows), prevTot = total(pRows);
    var tot = sums(dRows);

    function grp(rows, keyFn) {
      var map = {}, order = [];
      rows.forEach(function (r) {
        var k = keyFn(r);
        if (!map[k]) { map[k] = []; order.push(k); }
        map[k].push(r);
      });
      return order.map(function (k) { return { key: k, rows: map[k], n: total(map[k]) }; });
    }
    function prevTotal(keyFn, key) {
      return total(pRows.filter(function (r) { return keyFn(r) === key; }));
    }
    function monthTotal(keyFn, key) {
      return total(mRows.filter(function (r) { return keyFn(r) === key; }));
    }
    function areaKey(r) { return r.area || '—'; }
    var useGov = dRows.some(function (r) { return r.gov && r.gov !== '—'; });
    function govKey(r) { return useGov ? (r.gov || '—') : teamOf(r); }

    var areas = grp(dRows, areaKey).map(function (x) {
      var s2 = sums(x.rows);
      var p = prevTotal(areaKey, x.key);
      var govs = grp(x.rows, govKey).map(function (y) {
        var s3 = sums(y.rows);
        var py = prevTotal(function (r) { return areaKey(r) + '\u0001' + govKey(r); }, x.key + '\u0001' + y.key);
        return {
          name: y.key, area: x.key, n: y.n, store: s3.store, visit: s3.visit, sis: s3.sis, other: s3.other,
          prev: py, delta: y.n - py, month: monthTotal(function (r) { return areaKey(r) + '\u0001' + govKey(r); }, x.key + '\u0001' + y.key),
          share: pct(y.n, dTot)
        };
      }).sort(function (a, b) { return b.n - a.n; });
      return {
        name: x.key, n: x.n, store: s2.store, visit: s2.visit, sis: s2.sis, other: s2.other,
        prev: p, delta: x.n - p, month: monthTotal(areaKey, x.key), share: pct(x.n, dTot), govs: govs
      };
    }).sort(function (a, b) { return b.n - a.n; });

    var govs = [];
    areas.forEach(function (a) { a.govs.forEach(function (g) { govs.push(g); }); });

    var teams = grp(dRows, teamOf).map(function (x) {
      var s2 = sums(x.rows);
      var p = prevTotal(teamOf, x.key);
      var et = {};
      x.rows.forEach(function (r) { if (num(r.n) > 0) et[empKey(r)] = 1; });
      return {
        name: x.key, n: x.n, store: s2.store, visit: s2.visit, sis: s2.sis, prev: p, delta: x.n - p,
        month: monthTotal(teamOf, x.key), share: pct(x.n, dTot), empCount: Object.keys(et).length
      };
    }).sort(function (a, b) { return b.n - a.n; });

    var emps = {};
    dRows.forEach(function (r) { if (num(r.n) > 0) emps[empKey(r)] = 1; });

    // hour histogram from per-request time stamps
    var hours = [], hourN = 0, hh;
    for (hh = 0; hh < 24; hh++) hours.push(0);
    dRows.forEach(function (r) {
      if (!r.tm) return;
      String(r.tm).split(/[,;|\s]+/).forEach(function (x) {
        var m = String(x).match(/(\d{1,2})\s*:\s*(\d{2})/);
        if (!m) return;
        var h = +m[1];
        if (h >= 0 && h <= 23) { hours[h]++; hourN++; }
      });
    });
    var peakHour = -1, peakN = 0;
    for (hh = 0; hh < 24; hh++) { if (hours[hh] > peakN) { peakN = hours[hh]; peakHour = hh; } }
    var hasTl = dRows.some(function (r) { return r.tl && r.tl !== '—'; });

    return {
      date: date, prevDate: prevDate, dTot: dTot, prevTot: prevTot, delta: dTot - prevTot,
      store: tot.store, visit: tot.visit, sis: tot.sis, other: tot.other,
      hours: hours, hourN: hourN, peakHour: peakHour, peakN: peakN, hasGov: useGov, hasTl: hasTl,
      month: mTot, empCount: Object.keys(emps).length, areas: areas, govs: govs, teams: teams,
      govLabel: useGov ? 'gov' : 'tl',
      dRows: dRows, mRows: mRows, pTot: prevTot,
      top: areas[0] || null, low: areas.length ? areas[areas.length - 1] : null
    };
  }

  /* ---------- ui helpers ---------- */
  var toastTimer;
  function toast(msg, isErr) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast' + (isErr ? ' err' : '');
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', S.theme);
    var b = document.getElementById('btnTheme');
    if (b) b.classList.toggle('on', S.theme === 'light');
  }
  function applyLang() {
    document.documentElement.lang = S.lang;
    document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
    var b = document.getElementById('btnLang');
    if (b) b.textContent = S.lang === 'ar' ? 'EN' : 'ع';
    document.title = T('appTitle') + ' · Upper Egypt Outdoor';
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute('data-i18n');
      nodes[i].textContent = T(k);
    }
  }

  /* ---------- navigation ---------- */
  function go(view, opts) {
    opts = opts || {};
    if (S.view !== view || opts.push !== false) {
      S.stack.push({ view: S.view, nav: JSON.parse(JSON.stringify(S.nav)), date: S.date });
      try { history.pushState({ v: view }, '', '#' + view); } catch (e) { }
    }
    S.view = view;
    if (opts.nav) S.nav = opts.nav;
    render();
  }
  function back() {
    var prev = S.stack.pop();
    if (!prev) { if (S.view !== 'home') { S.view = 'home'; S.nav = { area: '', tl: '' }; render(); } return; }
    S.view = prev.view; S.nav = prev.nav || { area: '', tl: '' }; S.date = prev.date || S.date;
    render();
  }
  window.addEventListener('popstate', function () {
    var prev = S.stack.pop();
    if (prev) { S.view = prev.view; S.nav = prev.nav || { area: '', tl: '' }; render(); }
    else if (S.view !== 'home') { S.view = 'home'; S.nav = { area: '', tl: '' }; render(); }
  });

  function setBack(label) {
    var bar = document.getElementById('backbar');
    if (S.view === 'home') { bar.hidden = true; return; }
    bar.hidden = false;
    document.getElementById('backLabel').textContent = T('back');
    document.getElementById('crumb').textContent = label || '';
  }
  function setTabs(view) {
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle('active', tabs[i].getAttribute('data-nav') === view);
    }
  }

  function render() {
    var host = document.getElementById('screen');
    if (!host) return;
    applyLang();
    var html = '';
    if (S.view === 'home') html = window.renderHome ? window.renderHome() : '';
    else if (S.view === 'upload') html = window.renderUpload ? window.renderUpload() : '';
    else if (S.view === 'add') html = window.renderAdd ? window.renderAdd() : '';
    else if (S.view === 'history') html = window.renderHistory ? window.renderHistory() : '';
    else if (S.view === 'sheets') html = window.renderSheets ? window.renderSheets() : '';
    else if (S.view === 'compare') html = window.renderCompare ? window.renderCompare() : '';
    host.innerHTML = html;
    document.body.classList.toggle('wmode', S.view === 'home' && S.orient === 'l');
    setTabs(S.view);
    setBack(S.crumb || '');
    if (window.afterRender) window.afterRender();
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  /* ---------- HC file: HRID -> team leader / governorate / area ---------- */
  function hcIndex() {
    var m = {};
    var list = (S.hc && S.hc.rows) || [];
    list.forEach(function (h) {
      if (h.hrid) m['h:' + String(h.hrid).trim()] = h;
      if (h.emp) m['n:' + normKey(h.emp)] = h;
    });
    return m;
  }
  function hcAreas() {
    var c = {}, list = (S.hc && S.hc.rows) || [];
    list.forEach(function (h) {
      var a = String(h.area || '').trim();
      if (!a || a === '-' || a === '—') return;
      c[a] = (c[a] || 0) + 1;
    });
    return Object.keys(c).map(function (k) { return { name: k, n: c[k] }; })
      .sort(function (a, b) { return b.n - a.n; });
  }
  function hcPickArea() {
    var areas = hcAreas();
    if (!areas.length) return '';
    for (var i = 0; i < areas.length; i++) if (areas[i].name === S.hcArea) return S.hcArea;
    var me = '';
    areas.forEach(function (a) {
      if (!me && /abo\s*elyouser|aboelyouser|ابو ?الياسر|أبو ?الياسر/i.test(a.name)) me = a.name;
    });
    return me || areas[0].name;
  }
  function applyHc() {
    if (!S.hc || !S.hc.rows || !S.hc.rows.length) return 0;
    var m = hcIndex(), hit = 0;
    S.hcArea = hcPickArea();
    S.rows.forEach(function (r) {
      var id = String(r.hrid || '').trim();
      var h = id ? m['h:' + id] : null;
      r.hcHow = h ? 'id' : '';
      if (!h && r.emp) {
        var hn = m['n:' + normKey(r.emp)];
        if (hn) { h = hn; r.hcHow = 'name'; }
      }
      r.hcHit = !!h;
      if (!h) return;
      hit++;
      if (h.tl) { r.tl = h.tl; r.team = h.tl; }
      if (h.gov) r.gov = h.gov;
      if (h.emp) r.emp = h.emp;
    });
    return hit;
  }
  function hcStats() {
    if (!S.hc || !S.hc.rows || !S.hc.rows.length) return null;
    var area = S.hcArea || hcPickArea();
    var people = [], byId = {}, byName = {};
    S.hc.rows.forEach(function (h) {
      if (String(h.area || '').trim() !== area) return;
      var p = { hrid: String(h.hrid || '').trim(), name: h.emp || '', tl: h.tl || '', rows: 0, how: '', sheetId: '' };
      people.push(p);
      if (p.hrid) byId[p.hrid] = p;
      if (p.name) byName[normKey(p.name)] = p;
    });
    var outside = {}, outsideRows = 0;
    S.rows.forEach(function (r) {
      var id = String(r.hrid || '').trim();
      var p = id ? byId[id] : null, how = p ? 'id' : '';
      if (!p && r.emp) { p = byName[normKey(r.emp)] || null; if (p) how = 'name'; }
      if (!p) { outside[id || r.emp] = 1; outsideRows++; return; }
      p.rows++;
      if (!p.how) p.how = how;
      if (!p.sheetId && id && how === 'name') p.sheetId = id;
    });
    return {
      area: area, people: people.length,
      withReq: people.filter(function (p) { return p.rows > 0; }),
      noReq: people.filter(function (p) { return p.rows === 0; }),
      outsideRows: outsideRows, outsidePeople: Object.keys(outside).length
    };
  }

  /* ---------- default area = his own area when the sheet carries it ---------- */
  function defaultArea() {
    if (S.f.area || !S.rows.length) return;
    var hit = '';
    S.rows.forEach(function (r) {
      if (!hit && /upper/i.test(String(r.area || ''))) hit = r.area;
    });
    if (hit) S.f.area = hit;
  }

  /* ---------- boot ---------- */
  function boot() {
    load();
    defaultArea();
    applyTheme(); applyLang();
    var bl = document.getElementById('btnLang');
    if (bl) bl.addEventListener('click', function () {
      S.lang = S.lang === 'ar' ? 'en' : 'ar'; save(); render();
    });
    var bt = document.getElementById('btnTheme');
    if (bt) bt.addEventListener('click', function () {
      S.theme = S.theme === 'dark' ? 'light' : 'dark'; applyTheme(); save();
    });
    var bs = document.getElementById('btnSettings');
    if (bs) bs.addEventListener('click', function () { if (window.openSettings) window.openSettings(); });
    var bb = document.getElementById('btnBack');
    if (bb) bb.addEventListener('click', function () { back(); });
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        var v = this.getAttribute('data-nav');
        S.nav = { area: '', tl: '' };
        if (S.view === v) { render(); return; }
        S.stack = []; S.view = v; render();
      });
    }
    render();
  }

  window.APP = {
    S: S, T: T, save: save, load: load, render: render, go: go, back: back, toast: toast,
    build: build, dayRows: dayRows, monthRows: monthRows, total: total, bySrc: bySrc, defaultArea: defaultArea,
    applyHc: applyHc, hcIndex: hcIndex, hcAreas: hcAreas, hcPickArea: hcPickArea, hcStats: hcStats,
    groupBy: groupBy, empKey: empKey, srcOf: srcOf, teamOf: teamOf, rowKey: rowKey,
    dec: dec, sums: sums, govOf: function (r) { return r.gov || '—'; },
    fmt: fmt, num: num, pct: pct, esc: esc, norm: norm, normKey: normKey,
    todayISO: todayISO, addDays: addDays, monthStart: monthStart, iso: iso,
    fmtDay: fmtDay, shortDay: shortDay, applyLang: applyLang, applyTheme: applyTheme,
    pass: pass
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
