/* xlsx.js — tiny spreadsheet reader/writer (no dependencies)
   read:  XL.readFile(File) -> {headers:[], rows:[[]], headerRow:int, sheetName}
   write: XL.buildXlsx([{name, rows:[[]]}]) -> Blob
*/
(function (global) {
  'use strict';

  /* ---------------- zip ---------------- */
  function findEOCD(u8) {
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) {
      if (u8[i] === 0x50 && u8[i + 1] === 0x4b && u8[i + 2] === 0x05 && u8[i + 3] === 0x06) return i;
    }
    return -1;
  }

  function unzip(buffer) {
    var u8 = new Uint8Array(buffer), dv = new DataView(buffer);
    var eocd = findEOCD(u8);
    if (eocd < 0) throw new Error('ليس ملف Excel صالح (ZIP)');
    var count = dv.getUint16(eocd + 10, true);
    var off = dv.getUint32(eocd + 16, true);
    var files = {}, td = new TextDecoder('utf-8');
    for (var i = 0; i < count; i++) {
      if (dv.getUint32(off, true) !== 0x02014b50) break;
      var method = dv.getUint16(off + 10, true);
      var csize = dv.getUint32(off + 20, true);
      var nlen = dv.getUint16(off + 28, true);
      var elen = dv.getUint16(off + 30, true);
      var clen = dv.getUint16(off + 32, true);
      var lho = dv.getUint32(off + 42, true);
      var name = td.decode(u8.subarray(off + 46, off + 46 + nlen));
      var lnlen = dv.getUint16(lho + 26, true), lelen = dv.getUint16(lho + 28, true);
      var start = lho + 30 + lnlen + lelen;
      files[name] = { method: method, data: u8.subarray(start, start + csize) };
      off += 46 + nlen + elen + clen;
    }
    return files;
  }

  function inflate(entry) {
    if (!entry) return Promise.resolve('');
    if (entry.method === 0) return Promise.resolve(new TextDecoder('utf-8').decode(entry.data));
    if (typeof DecompressionStream === 'undefined') {
      return Promise.reject(new Error('المتصفح لا يدعم فك ضغط ملفات Excel. حدّث Chrome.'));
    }
    var ds = new DecompressionStream('deflate-raw');
    var stream = new Blob([entry.data]).stream().pipeThrough(ds);
    return new Response(stream).arrayBuffer().then(function (b) {
      return new TextDecoder('utf-8').decode(new Uint8Array(b));
    });
  }

  /* ---------------- xlsx read ---------------- */
  function colIndex(ref) {
    var letters = String(ref || '').replace(/[^A-Za-z]/g, ''), n = 0;
    for (var i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
    return n - 1;
  }

  function textOf(el) {
    var ts = el.getElementsByTagName('t'), out = '';
    for (var i = 0; i < ts.length; i++) out += ts[i].textContent;
    return out;
  }

  function parseSheetXml(xml, shared) {
    var doc = new DOMParser().parseFromString(xml, 'application/xml');
    var rowsEl = doc.getElementsByTagName('row'), rows = [];
    for (var r = 0; r < rowsEl.length; r++) {
      var cells = [], cs = rowsEl[r].getElementsByTagName('c');
      for (var c = 0; c < cs.length; c++) {
        var cell = cs[c], idx = colIndex(cell.getAttribute('r'));
        if (isNaN(idx) || idx < 0) idx = cells.length;
        var t = cell.getAttribute('t'), val = '';
        if (t === 's') {
          var vEl = cell.getElementsByTagName('v')[0];
          val = vEl ? (shared[parseInt(vEl.textContent, 10)] || '') : '';
        } else if (t === 'inlineStr') {
          val = textOf(cell);
        } else {
          var v2 = cell.getElementsByTagName('v')[0];
          val = v2 ? v2.textContent : '';
        }
        cells[idx] = val;
      }
      for (var k = 0; k < cells.length; k++) if (cells[k] === undefined) cells[k] = '';
      rows.push(cells);
    }
    return rows;
  }

  function readSharedStrings(xml) {
    if (!xml) return [];
    var doc = new DOMParser().parseFromString(xml, 'application/xml');
    var sis = doc.getElementsByTagName('si'), out = [];
    for (var i = 0; i < sis.length; i++) out.push(textOf(sis[i]));
    return out;
  }

  function firstSheetPath(files) {
    var wb = files['xl/workbook.xml'], rels = files['xl/_rels/workbook.xml.rels'];
    var path = 'xl/worksheets/sheet1.xml';
    if (wb && rels) {
      var d1 = new DOMParser().parseFromString(new TextDecoder('utf-8').decode(wb.data), 'application/xml');
      var sh = d1.getElementsByTagName('sheet')[0];
      var rid = sh && (sh.getAttribute('r:id') || sh.getAttribute('id'));
      var d2 = new DOMParser().parseFromString(new TextDecoder('utf-8').decode(rels.data), 'application/xml');
      var rs = d2.getElementsByTagName('Relationship');
      for (var i = 0; i < rs.length; i++) {
        if (rs[i].getAttribute('Id') === rid) {
          var t = rs[i].getAttribute('Target') || '';
          path = t.charAt(0) === '/' ? t.slice(1) : ('xl/' + t.replace(/^\.\//, ''));
          break;
        }
      }
    }
    if (!files[path]) {
      for (var k in files) if (/^xl\/worksheets\/sheet\d*\.xml$/.test(k)) { path = k; break; }
    }
    return path;
  }

  function readXlsx(buffer) {
    var files = unzip(buffer);
    var sheetPath = firstSheetPath(files);
    var sharedP = inflate(files['xl/sharedStrings.xml']).catch(function () { return ''; });
    return Promise.all([sharedP, inflate(files[sheetPath])]).then(function (res) {
      return parseSheetXml(res[1], readSharedStrings(res[0]));
    });
  }

  /* ---------------- csv ---------------- */
  function parseCSV(text) {
    text = String(text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    var firstLine = text.split('\n')[0] || '';
    var counts = { ',': (firstLine.match(/,/g) || []).length, ';': (firstLine.match(/;/g) || []).length, '\t': (firstLine.match(/\t/g) || []).length };
    var delim = ',';
    if (counts[';'] > counts[','] && counts[';'] >= counts['\t']) delim = ';';
    if (counts['\t'] > counts[','] && counts['\t'] > counts[';']) delim = '\t';
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === delim) { row.push(cur); cur = ''; }
      else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    row.push(cur);
    if (row.length > 1 || row[0] !== '') rows.push(row);
    return rows;
  }

  /* ---------------- header detection ---------------- */
  var KNOWN = ['التاريخ', 'تاريخ', 'الارياء', 'الأريا', 'الارياء', 'التيم ليدر', 'الموظف', 'اسم الموظف', 'عدد الطلبات', 'الطلبات', 'المصدر', 'اسم الفرع', 'الفرع', 'ملاحظات', 'HRID', 'Date', 'Area', 'Team Leader', 'Employee', 'Requests', 'Source', 'Branch', 'Notes'];

  function normHeader(s) {
    return String(s || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function guessHeaderRow(rows) {
    var best = 0, bestScore = -1;
    for (var i = 0; i < Math.min(rows.length, 6); i++) {
      var score = 0;
      for (var j = 0; j < (rows[i] || []).length; j++) {
        var h = normHeader(rows[i][j]);
        if (!h) continue;
        for (var k = 0; k < KNOWN.length; k++) if (normHeader(KNOWN[k]) === h) { score++; break; }
      }
      if (score > bestScore) { bestScore = score; best = i; }
    }
    return best;
  }

  function readFile(file) {
    var name = (file.name || '').toLowerCase();
    if (/\.csv$|\.txt$/.test(name)) {
      return file.text().then(function (txt) {
        var rows = parseCSV(txt);
        var h = guessHeaderRow(rows);
        return { headers: rows[h] || [], rows: rows.slice(h + 1), headerRow: h, sheetName: file.name };
      });
    }
    return file.arrayBuffer().then(readXlsx).then(function (rows) {
      var h = guessHeaderRow(rows);
      return { headers: rows[h] || [], rows: rows.slice(h + 1), headerRow: h, sheetName: file.name };
    });
  }

  /* ---------------- xlsx write ---------------- */
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(u8) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function zipStore(entries) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0;
    entries.forEach(function (e) {
      var nameB = enc.encode(e.name), data = e.data, crc = crc32(data);
      var lh = new Uint8Array(30 + nameB.length), dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true);
      dv.setUint16(8, 0, true); dv.setUint16(10, 0, true); dv.setUint16(12, 0x21, true);
      dv.setUint32(14, crc, true); dv.setUint32(18, data.length, true); dv.setUint32(22, data.length, true);
      dv.setUint16(26, nameB.length, true); dv.setUint16(28, 0, true);
      lh.set(nameB, 30);
      parts.push(lh, data);
      var ch = new Uint8Array(46 + nameB.length), dv2 = new DataView(ch.buffer);
      dv2.setUint32(0, 0x02014b50, true); dv2.setUint16(4, 20, true); dv2.setUint16(6, 20, true);
      dv2.setUint16(8, 0x0800, true); dv2.setUint16(10, 0, true); dv2.setUint16(12, 0, true);
      dv2.setUint16(14, 0x21, true); dv2.setUint32(16, crc, true); dv2.setUint32(20, data.length, true);
      dv2.setUint32(24, data.length, true); dv2.setUint16(28, nameB.length, true);
      dv2.setUint32(42, offset, true);
      ch.set(nameB, 46);
      central.push(ch);
      offset += lh.length + data.length;
    });
    var cdSize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var eocd = new Uint8Array(22), dv3 = new DataView(eocd.buffer);
    dv3.setUint32(0, 0x06054b50, true); dv3.setUint16(8, entries.length, true);
    dv3.setUint16(10, entries.length, true); dv3.setUint32(12, cdSize, true);
    dv3.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [eocd]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function colName(i) {
    var s = '';
    i = i + 1;
    while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }

  var STYLES = {
    'title':  { f: { sz: 15, b: 1, color: '16255A' }, a: { h: 'center' } },
    'sub':    { f: { sz: 10, b: 0, color: '7A8699' }, a: { h: 'center' } },
    'label':  { f: { sz: 9, b: 1, color: '16255A' }, fill: 'F2F5F9', bd: 1, a: { h: 'center', wrap: 1 } },
    'cardv':  { f: { sz: 14, b: 1, color: '16255A' }, bd: 1, a: { h: 'center' } },
    'head':   { f: { sz: 10, b: 1, color: 'FFFFFF' }, fill: '16255A', bd: 1, a: { h: 'center' } },
    'cell':   { f: { sz: 11, b: 0, color: '16255A' }, bd: 1, a: { h: 'right' } },
    'cellc':  { f: { sz: 11, b: 0, color: '16255A' }, bd: 1, a: { h: 'center' } },
    'num':    { f: { sz: 11, b: 1, color: '16255A' }, bd: 1, a: { h: 'center' } },
    'ok':     { f: { sz: 11, b: 1, color: '1E9E5A' }, bd: 1, a: { h: 'center' } },
    'warn':   { f: { sz: 11, b: 1, color: 'F0932B' }, bd: 1, a: { h: 'center' } },
    'total':  { f: { sz: 11, b: 1, color: '16255A' }, fill: 'EFF3F8', bd: 1, a: { h: 'right' } },
    'totalc': { f: { sz: 11, b: 1, color: '16255A' }, fill: 'EFF3F8', bd: 1, a: { h: 'center' } }
  };

  function buildStyleTable(used) {
    var fonts = [{ sz: 11, b: 0, color: '000000' }], fills = [null, null], borders = [null];
    var xfs = [{ f: 0, fill: 0, bd: 0, a: null }];
    var index = { '': 0 };
    Object.keys(used).forEach(function (name) {
      var st = STYLES[name];
      if (!st) return;
      var fi = 0;
      for (var i = 0; i < fonts.length; i++) {
        if (fonts[i].sz === (st.f.sz || 11) && fonts[i].b === (st.f.b || 0) && fonts[i].color === (st.f.color || '000000')) { fi = i; break; }
        if (i === fonts.length - 1) { fonts.push(st.f); fi = fonts.length - 1; }
      }
      var fli = 0;
      if (st.fill) { fills.push(st.fill); fli = fills.length - 1; }
      var bdi = 0;
      if (st.bd) { if (borders.length === 1) borders.push('D9DEE7'); bdi = 1; }
      xfs.push({ f: fi, fill: fli, bd: bdi, a: st.a || null });
      index[name] = xfs.length - 1;
    });
    return { fonts: fonts, fills: fills, borders: borders, xfs: xfs, index: index };
  }

  function stylesXml(t) {
    var out = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
    out += '<fonts count="' + t.fonts.length + '">';
    t.fonts.forEach(function (f) {
      out += '<font><sz val="' + (f.sz || 11) + '"/>' + (f.b ? '<b/>' : '') +
        '<color rgb="FF' + (f.color || '000000') + '"/><name val="Calibri"/></font>';
    });
    out += '</fonts><fills count="' + t.fills.length + '">';
    out += '<fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>';
    for (var i = 2; i < t.fills.length; i++) {
      out += '<fill><patternFill patternType="solid"><fgColor rgb="FF' + t.fills[i] + '"/><bgColor indexed="64"/></patternFill></fill>';
    }
    out += '</fills><borders count="' + t.borders.length + '">';
    out += '<border><left/><right/><top/><bottom/><diagonal/></border>';
    for (var b = 1; b < t.borders.length; b++) {
      var c = t.borders[b];
      out += '<border><left style="thin"><color rgb="FF' + c + '"/></left><right style="thin"><color rgb="FF' + c + '"/></right>' +
        '<top style="thin"><color rgb="FF' + c + '"/></top><bottom style="thin"><color rgb="FF' + c + '"/></bottom><diagonal/></border>';
    }
    out += '</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>';
    out += '<cellXfs count="' + t.xfs.length + '">';
    t.xfs.forEach(function (x) {
      var al = x.a ? '<alignment horizontal="' + (x.a.h || 'general') + '" vertical="center"' + (x.a.wrap ? ' wrapText="1"' : '') + '/>' : '';
      out += '<xf numFmtId="0" fontId="' + x.f + '" fillId="' + x.fill + '" borderId="' + x.bd + '" xfId="0"' +
        (x.a ? ' applyAlignment="1"' : '') + '>' + al + '</xf>';
    });
    out += '</cellXfs></styleSheet>';
    return out;
  }

  function cellXml(v, ref, sIdx) {
    var sa = sIdx ? ' s="' + sIdx + '"' : '';
    if (v === null || v === undefined || v === '') return sIdx ? '<c r="' + ref + '"' + sa + '/>' : '';
    if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + sa + '><v>' + v + '</v></c>';
    return '<c r="' + ref + '"' + sa + ' t="inlineStr"><is><t xml:space="preserve">' + esc(v) + '</t></is></c>';
  }

  function sheetXml(rows, st, sheet) {
    var out = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
    if (sheet && sheet.rtl) out += '<sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews>';
    if (sheet && sheet.cols && sheet.cols.length) {
      out += '<cols>';
      sheet.cols.forEach(function (w, i) { out += '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; });
      out += '</cols>';
    }
    out += '<sheetData>';
    rows.forEach(function (row, r) {
      out += '<row r="' + (r + 1) + '">';
      (row || []).forEach(function (cell, c) {
        var ref = colName(c) + (r + 1);
        if (cell && typeof cell === 'object') out += cellXml(cell.v, ref, st.index[cell.s] || 0);
        else out += cellXml(cell, ref, 0);
      });
      out += '</row>';
    });
    out += '</sheetData>';
    if (sheet && sheet.merges && sheet.merges.length) {
      out += '<mergeCells count="' + sheet.merges.length + '">';
      sheet.merges.forEach(function (m) { out += '<mergeCell ref="' + m + '"/>'; });
      out += '</mergeCells>';
    }
    return out + '</worksheet>';
  }

  function buildXlsx(sheets) {
    var enc = new TextEncoder(), files = [];
    var used = {};
    sheets.forEach(function (sh) {
      (sh.rows || []).forEach(function (row) {
        (row || []).forEach(function (cell) {
          if (cell && typeof cell === 'object' && cell.s) used[cell.s] = 1;
        });
      });
    });
    var st = buildStyleTable(used);

    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>';
    sheets.forEach(function (s, i) {
      ct += '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    });
    ct += '</Types>';
    files.push({ name: '[Content_Types].xml', data: enc.encode(ct) });
    files.push({
      name: '_rels/.rels', data: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>')
    });
    var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>';
    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';
    sheets.forEach(function (s, i) {
      wb += '<sheet name="' + esc(s.name || ('Sheet' + (i + 1))) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
      rels += '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>';
      files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: enc.encode(sheetXml(s.rows || [], st, s)) });
    });
    rels += '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';
    wb += '</sheets></workbook>';
    rels += '</Relationships>';
    files.push({ name: 'xl/workbook.xml', data: enc.encode(wb) });
    files.push({ name: 'xl/_rels/workbook.xml.rels', data: enc.encode(rels) });
    files.push({ name: 'xl/styles.xml', data: enc.encode(stylesXml(st)) });
    return zipStore(files);
  }

  global.XL = { readFile: readFile, buildXlsx: buildXlsx, parseCSV: parseCSV, normHeader: normHeader };
})(window);
