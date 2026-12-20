/* تصدير إكسل + صور PNG */
(function (root) {
  'use strict';

  var PETROL = 'FF0E6B7A', NAVY = 'FF0B2545', LIGHT = 'FFE3F2F4', WHITE = 'FFFFFFFF';

  function T(ar, en) { return root.I18N ? root.I18N.t(ar, en) : ar; }
  function cols(pairs) { return pairs.map(function (p) { return T(p[0], p[1]); }); }
  function V(x) { return root.I18N ? root.I18N.v(x) : x; }
  function confTxt(c) {
    if (c === 'both') return T('مرجع 150م + تقديري', '150 m + estimated');
    if (c === 'narrow') return T('مرجع 150م', '150 m reference');
    if (c === 'wide') return T('تقديري بس', 'Estimated only');
    if (c === 'precise') return T('مرجع محدد', 'Precise');
    if (c === 'system') return T('مسافة النظام', 'System distance');
    if (c === 'directory') return T('دليل الأماكن', 'Places directory');
    if (c === 'estimated') return T('تقديري', 'Estimated');
    if (c === 'plan') return T('إحداثيات الخطة', 'Plan coordinates');
    return T('غير محدد', 'Not set');
  }

  function cellStyle(o) { return o; }

  function stamp() {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }

  function sheetFrom(title, header, rows, widths, numCols, note) {
    var head = note ? [[title], [note], header] : [[title], header];
    var aoa = head.concat(rows);
    var headerRow = note ? 2 : 1;
    var ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = widths.map(function (w) { return { wch: w }; });
    ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: header.length - 1 } }];
    var nRows = aoa.length, nCols = header.length;
    // عنوان
    var t = ws[XLSX.utils.encode_cell({ r: 0, c: 0 })];
    if (t) t.s = { font: { bold: true, sz: 14, color: { rgb: WHITE } }, fill: { patternType: 'solid', fgColor: { rgb: NAVY } }, alignment: { horizontal: 'center', vertical: 'center', readingOrder: 2 } };
    ws['!rows'] = note ? [{ hpt: 26 }, { hpt: 30 }] : [{ hpt: 26 }];
    if (note) {
      ws['!merges'].push({ s: { r: 1, c: 0 }, e: { r: 1, c: header.length - 1 } });
      var nt = ws[XLSX.utils.encode_cell({ r: 1, c: 0 })];
      if (nt) nt.s = { font: { sz: 9.5, italic: true, color: { rgb: 'FF7B2233' } }, alignment: { horizontal: 'center', vertical: 'center', readingOrder: 2 } };
    }
    // الهيدر
    for (var c = 0; c < nCols; c++) {
      var a = XLSX.utils.encode_cell({ r: headerRow, c: c });
      if (!ws[a]) continue;
      ws[a].s = { font: { bold: true, color: { rgb: WHITE }, sz: 11 }, fill: { patternType: 'solid', fgColor: { rgb: PETROL } }, alignment: { horizontal: 'center', vertical: 'center', wrapText: true, readingOrder: 2 }, border: thin() };
    }
    // البيانات
    for (var r = headerRow + 1; r < nRows; r++) {
      for (var c2 = 0; c2 < nCols; c2++) {
        var ad = XLSX.utils.encode_cell({ r: r, c: c2 });
        if (!ws[ad]) continue;
        ws[ad].s = {
          font: { sz: 10.5, color: { rgb: 'FF0B2545' } },
          alignment: { horizontal: c2 === 0 ? 'right' : 'center', vertical: 'center', wrapText: false, readingOrder: 2 },
          border: thin(),
          fill: r % 2 === 0 ? { patternType: 'solid', fgColor: { rgb: 'FFF6FAFB' } } : undefined
        };
      }
    }
    ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: headerRow, c: 0 }, e: { r: nRows - 1, c: nCols - 1 } }) };
    return ws;
  }

  function thin() {
    var b = { style: 'thin', color: { rgb: 'FFD7E3EA' } };
    return { top: b, bottom: b, left: b, right: b };
  }

  function build(model, meta) {
    var wb = XLSX.utils.book_new();
    wb.Workbook = { Views: [{ RTL: (root.I18N ? root.I18N.isRTL() : true) }] };

    var vHead = cols([['اسم المندوب', 'Rep'], ['رقم الموظف', 'Employee ID'], ['المنطقة', 'Region'], ['التاريخ', 'Date'], ['نوع الزيارة', 'Visit type'], ['الجهة', 'Entity'], ['المحافظة', 'Governorate'], ['وقت الزيارة', 'Visit time'], ['الالتزام', 'Punctuality'], ['حالة الزيارة', 'Visit status'], ['المسافة (متر)', 'Distance (m)'], ['مصدر المسافة', 'Distance source'], ['نصف قطر المرجع (متر)', 'Reference radius (m)'], ['ثقة المرجع', 'Reference confidence'], ['نتيجة الموقع', 'Location result']]);
    var vRows = model.visits.map(function (v) {
      var cls = v._cls || { kind: 'missing' };
      var res = cls.kind === 'match' ? T('مطابق', 'Match') : cls.kind === 'mismatch' ? T('مش مطابق', 'Mismatch') : cls.kind === 'review' ? T('مراجعة', 'Review') : (cls.unverified ? T('مش متحقق', 'Unverified') : T('بيانات ناقصة', 'Missing data'));
      return [v.name, v.empId, v.region, v.date || '', V(v.vtype), v.entity, V(v.gov), Core.fmtTime(v.time), V(v.onTime), V(v.status),
        cls.meters == null ? '' : cls.meters, T(cls.source || ''), cls.radius == null ? '' : cls.radius, confTxt(cls.conf), res];
    });
    var ws1 = sheetFrom(T('زيارات ', 'Visits ') + meta.period + ' · ' + meta.regionTxt, vHead, vRows, [34, 12, 13, 11, 24, 26, 12, 9, 11, 10, 11, 14, 13, 13, 13],
      null,
      T('ملاحظة: المرجع التقديري مساحة القبول بتاعته نصف قطره المسجّل (400 متر – 5 كم)، مش 150 متر. عمود «نسبة 150م» بيحسب المراجع المحددة + مسافة النظام + دليل الأماكن بس، والنسبة التقديرية بتضم التقديري وبتتكتب باسمه.',
        'Note: an estimated reference is accepted within its recorded radius (400 m – 5 km), not 150 m. The 150 m % column uses precise references, the system distance and the places directory only; the estimated % adds radius references and is always labelled estimated.'));
    XLSX.utils.book_append_sheet(wb, ws1, T('الزيارات', 'Visits'));

    var pHead = cols([['اسم المندوب', 'Rep'], ['رقم الموظف', 'Employee ID'], ['المنطقة', 'Region'], ['عدد الزيارات', 'Visits'], ['مكتملة', 'Completed'], ['مسودات', 'Drafts'], ['في الموعد', 'On time'], ['خارج الموعد', 'Late'], ['سجلات الحضور', 'Check-ins'], ['سجلوا انصراف', 'Check-outs'], ['بدون انصراف', 'No check-out'], ['متوسط مدة اليوم', 'Average day'], ['أبكر حضور', 'Earliest in'], ['ساعات العمل', 'Work hours'], ['أيام مكتملة', 'Complete days'], ['أيام بدون انصراف', 'Days without check-out']]);
    var pRows = model.people.map(function (p) {
      return [p.name, p.empId, p.region, p.visits, p.completed, p.drafts, p.onTime, p.late, p.att, p.checkouts, p.missingCheckout,
        p.avgDur == null ? '' : Core.fmtDuration(p.avgDur), p.earliestTxt || '', p.workHours == null ? '' : p.workHours, p.workDays, p.openDays];
    });
    var ws2 = sheetFrom(T('ملخص لكل مندوب', 'Summary per rep') + ' · ' + meta.period, pHead, pRows, [34, 12, 13, 10, 9, 9, 10, 11, 12, 11, 11, 13, 11, 12, 11, 13]);
    XLSX.utils.book_append_sheet(wb, ws2, T('ملخص لكل مندوب', 'People summary'));

    var hHead = cols([['اسم المندوب', 'Rep'], ['رقم الموظف', 'Employee ID'], ['المنطقة', 'Region'], ['ساعات العمل', 'Work hours'], ['أيام مكتملة', 'Complete days'], ['أيام بدون انصراف', 'Days without check-out']]);
    var hRows = model.people.filter(function (p) { return p.workHours != null || p.openDays > 0; })
      .sort(function (a, b) { return (b.workHours || 0) - (a.workHours || 0); })
      .map(function (p) { return [p.name, p.empId, p.region, p.workHours == null ? T('غير مكتمل', 'Incomplete') : p.workHours, p.workDays, p.openDays]; });
    hRows.push([]);
    hRows.push([T('المتوسط', 'Average'), model.totals.hoursAvg == null ? '' : model.totals.hoursAvg]);
    hRows.push([T('الوسيط', 'Median'), model.totals.hoursMedian == null ? '' : model.totals.hoursMedian]);
    var wsH = sheetFrom(T('ساعات العمل', 'Work hours') + ' · ' + T('المتوسط ', 'avg ') + (model.totals.hoursAvg == null ? '—' : model.totals.hoursAvg) + T(' س · الوسيط ', ' h · median ') + (model.totals.hoursMedian == null ? '—' : model.totals.hoursMedian) + T(' س · محسوب على ', ' h · based on ') + model.totals.hoursCount + T(' سجل مكتمل من ', ' complete records out of ') + model.kpi.att + T(' سجل حضور', ' attendance records'), hHead, hRows, [34, 12, 13, 12, 11, 13]);
    XLSX.utils.book_append_sheet(wb, wsH, T('ساعات العمل', 'Work hours'));

    var cHead = cols([['اسم المندوب', 'Rep'], ['رقم الموظف', 'Employee ID'], ['المنطقة', 'Region'], ['عدد الزيارات', 'Visits'], ['مطابق 150م', 'Match 150 m'], ['مش مطابق 150م', 'Mismatch 150 m'], ['نسبة 150م %', '150 m %'], ['مطابق تقديري', 'Match estimated'], ['مش مطابق تقديري', 'Mismatch estimated'], ['نسبة تقديرية %', 'Estimated %'], ['مراجعة', 'Review'], ['بيانات ناقصة', 'Missing data'], ['نوع المرجع', 'Reference type'], ['الحكم', 'Verdict']]);
    var cRows = model.compliance.map(function (c) {
      return [c.name, c.empId, c.region, c.visits, c.matchC, c.mismatchC, c.pctC == null ? '' : c.pctC,
        c.matchL, c.mismatchL, c.pctAll == null ? '' : c.pctAll, c.review, c.missing, confTxt(c.conf), T(c.verdict)];
    });
    var ws3 = sheetFrom(T('الالتزام بالموقع', 'Location compliance') + ' · ' + T('سماحية ', 'tolerance ') + model.threshold + T(' متر', ' m'), cHead, cRows, [34, 12, 13, 10, 11, 13, 11, 11, 13, 11, 9, 12, 13, 12],
      null,
      T('نسبة الـ150 متر بتحسب المراجع المحددة + مسافة النظام + دليل الأماكن بس (سماحية 150 متر). النسبة التقديرية بتضم المراجع التقديرية بنطاقها (400 متر – 5 كم) وبتتكتب دايمًا باسمها. الحكم مبني على نسبة الـ150 متر. الزيارات اللي عدّت مطابقة بنطاق المرجع وهي أبعد من 150 متر بتظهر في شيت «مراجعة بشرية».',
        'The 150 m % uses precise references, the system distance and the places directory only (150 m tolerance). The estimated % adds radius references on their own radius (400 m – 5 km) and is always labelled estimated. The verdict is based on the 150 m %. Visits matched by reference radius while farther than 150 m are listed on the Human review sheet.'));
    XLSX.utils.book_append_sheet(wb, ws3, T('الالتزام', 'Compliance'));

    var rvL = model.reviewList || [];
    if (rvL.length) {
      var rvHead = cols([['اسم المندوب', 'Rep'], ['رقم الموظف', 'Employee ID'], ['المنطقة', 'Region'], ['الجهة', 'Entity'], ['المحافظة', 'Governorate'], ['التاريخ', 'Date'], ['المسافة (متر)', 'Distance (m)'], ['سماحية المرجع (متر)', 'Reference radius (m)'], ['نوع المرجع', 'Reference type']]);
      var rvRows = rvL.slice().sort(function (a, b) { return (b.meters || 0) - (a.meters || 0); }).map(function (r) {
        return [r.name, r.empId, r.region, r.entity, r.gov, r.date, r.meters == null ? '' : Math.round(r.meters), r.radius == null ? '' : Math.round(r.radius), confTxt(r.conf)];
      });
      var wsR = sheetFrom(T('مراجعة بشرية', 'Human review') + ' · ' + rvL.length + T(' زيارة', ' visits'), rvHead, rvRows, [34, 12, 13, 30, 13, 12, 13, 16, 16], null,
        T('الزيارات دي عدّت «مطابقة» لأن السماحية هي نطاق المرجع (400 متر – 5 كم) وهي أبعد من 150 متر. محتاجة تأكيد بشري قبل أي متابعة.',
          'These visits count as matched only because the tolerance is the reference radius (400 m – 5 km) while they are farther than 150 m. They need human confirmation before any follow-up.'));
      XLSX.utils.book_append_sheet(wb, wsR, T('مراجعة بشرية', 'Human review'));
    }

    var cov = model.coverage || { all: [] };
    if (cov.all && cov.all.length) {
      var cvHead = cols([['اسم المندوب', 'Rep'], ['رقم الموظف', 'Employee ID'], ['المنطقة', 'Region'], ['المحافظة', 'Governorate'], ['أيام مخطَّطة في الفترة', 'Planned days in period'], ['عدد الزيارات في الفترة', 'Visits in period'], ['أيام بدون زيارة', 'Days without a visit'], ['آخر زيارة', 'Last visit'], ['الحالة', 'Status'], ['حالة الخطة', 'Plan status'], ['تشابه الاسم %', 'Name similarity %'], ['مطابق لاسم', 'Matched to']]);
      var st = { covered: T('عنده زيارات', 'Has visits'), novisit: T('مفيش زيارات', 'No visits'), unmatched: T('محتاج مطابقة يدوية', 'Needs manual match') };
      var cvRows = cov.all.map(function (c) {
        return [c.name, c.empId, c.region, V(c.gov),
          c.plannedDays == null ? '' : c.plannedDays,
          c.visits == null ? '' : c.visits,
          c.missingDays == null ? '' : c.missingDays,
          c.lastDate || '', st[c.status] || c.status,
          c.statusRows ? T('تمت الزيارة', 'Marked visited') : '',
          Math.round((c.score || 0) * 100), c.matchedTo || ''];
      });
      var wsC = sheetFrom(T('التغطية', 'Coverage') + ' · ' + meta.period + ' · ' + meta.regionTxt, cvHead, cvRows,
        [34, 12, 13, 14, 13, 13, 13, 12, 20, 14, 14, 26], null,
        T('الخطة مفلترة بنفس فترة ومنطقة الزيارات، والمقارنة يوم بيوم. المطابقة برقم الموظف أولاً ثم بالاسم المطبّع. اللي نسبة تشابهه أقل من 88% بيتحسب «محتاج مطابقة يدوية» ومش «مفيش زيارات». عمود «حالة الخطة» بيوضح صفوف مكتوب فيها «تمت الزيارة» في الخطة.',
          'The plan uses the same period and region filter as visits, compared day by day. Matched by employee ID first, then normalized name. Under 88% similarity is marked "needs manual match", never "no visits". The plan status column flags rows the plan marks as visited.'));
      XLSX.utils.book_append_sheet(wb, wsC, T('التغطية', 'Coverage'));
    }

    return wb;
  }

  function downloadExcel(model, meta) {
    var wb = build(model, meta);
    var out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    saveBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      'aman-visits-analysis-' + stamp() + '.xlsx');
  }

  function saveBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
  }

  function png(canvas, name) {
    return new Promise(function (res) {
      canvas.toBlob(function (b) {
        if (!b) return res(false);
        saveBlob(b, name);
        res(true);
      }, 'image/png');
    });
  }

  function pngAll(list) {
    // list: [{canvas, name}]
    var i = 0;
    function next() {
      if (i >= list.length) return Promise.resolve(true);
      var it = list[i++];
      return png(it.canvas, it.name).then(function (ok) {
        return new Promise(function (r) { setTimeout(function () { r(ok); }, 700); }).then(next);
      });
    }
    return next();
  }

  root.Exporter = { downloadExcel: downloadExcel, png: png, pngAll: pngAll, stamp: stamp };
})(typeof self !== 'undefined' ? self : this);
