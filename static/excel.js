/* La Cadie Sports - the "mother" Excel.
   A workbook template (empty, or filled with everything already in the system) that the director or the
   accountant fills in and imports. Rows that carry an ID update that record; rows without an ID are added.
   Nothing is ever deleted by an import: to remove something, set its Status to Cancelled.
   No libraries: the .xlsx is written and read here (zip + XML). */
(function () {
  'use strict';
  const LCX = (window.LCX = {});
  const pad = (n) => String(n).padStart(2, '0');

  /* ================= zip ================= */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u8) => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const enc = new TextEncoder();
  async function deflate(u8) {
    if (typeof CompressionStream === 'undefined') return null;
    try { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { return null; }
  }
  async function inflate(u8) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
  async function zip(files) {
    const parts = [], cen = []; let off = 0;
    for (const f of files) {
      const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data; const name = enc.encode(f.name);
      const crc = crc32(data); let comp = await deflate(data); let method = 8;
      if (!comp || comp.length >= data.length) { comp = data; method = 0; }
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, method, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, comp.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, comp);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, method, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, comp.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true); ch.setUint32(38, 0, true); ch.setUint32(42, off, true);
      cen.push(new Uint8Array(ch.buffer), name);
      off += 30 + name.length + comp.length;
    }
    const size = cen.reduce((a, x) => a + x.length, 0);
    const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, off, true);
    return new Blob(parts.concat(cen, [new Uint8Array(end.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  async function unzip(buf) {
    const u8 = new Uint8Array(buf); const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); const dec = new TextDecoder();
    let e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('This is not an Excel workbook (.xlsx). In Excel use File → Save As → "Excel Workbook (*.xlsx)".');
    const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = {};
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
      const start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
      out[name.replace(/\\/g, '/')] = { method, raw: u8.subarray(start, start + csize) };
      p += 46 + nlen + xlen + clen;
    }
    const find = (nm) => out[nm] || out[Object.keys(out).find((k) => k.toLowerCase() === nm.toLowerCase())];
    return { async text(nm) { const f = find(nm); if (!f) return null; return dec.decode(f.method === 0 ? f.raw : await inflate(f.raw)); } };
  }

  /* ================= xlsx writer ================= */
  const xe = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const colL = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const serial = (ymd) => { const [y, m, d] = ymd.split('-').map(Number); return (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 864e5; };
  const tserial = (hm) => { const [h, m] = hm.split(':').map(Number); return (h * 60 + m) / 1440; };
  // style ids (see STYLES)
  const ST = { hdr: 1, date: 2, time: 3, money: 4, ro: 5, title: 6, sec: 7, wrap: 8, hdrRo: 9, auto: 10, autoMoney: 11, roDate: 12, roMoney: 13, text: 14, hdrAuto: 15, note: 16 };
  const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="dd mmm yyyy"/><numFmt numFmtId="165" formatCode="hh:mm"/></numFmts>
<fonts count="6"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font><font><sz val="11"/><color rgb="FF595959"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="16"/><color rgb="FF0B1F4B"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FF0B1F4B"/><name val="Calibri"/><family val="2"/></font><font><i/><sz val="10"/><color rgb="FF404040"/><name val="Calibri"/><family val="2"/></font></fonts>
<fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B1F4B"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEAF1FB"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFBDD7EE"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="17">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="49" fontId="2" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="4" fillId="5" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="4" borderId="0" xfId="0" applyFill="1"/>
<xf numFmtId="3" fontId="0" fillId="4" borderId="0" xfId="0" applyNumberFormat="1" applyFill="1"/>
<xf numFmtId="164" fontId="2" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/>
<xf numFmtId="3" fontId="2" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/>
<xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="4" fillId="6" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
  function cellXML(ref, v, s) {
    const st = s ? ` s="${s}"` : '';
    if (v == null || v === '') return s ? `<c r="${ref}"${st}/>` : '';
    if (typeof v === 'object' && v.f) return `<c r="${ref}"${st}><f>${xe(v.f)}</f></c>`;
    if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${st}><v>${v}</v></c>`;
    return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`;
  }
  /* sheet = {name, tab, widths:[], colStyles:[], rows:[{ht, cells:[{v, s}]|values}], freeze, validations:[{col, from, to, list}], merges:[] } */
  function sheetXML(sh) {
    let x = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`;
    x += `<sheetPr><tabColor rgb="${sh.tab || 'FF0B1F4B'}"/><pageSetUpPr fitToPage="1"/></sheetPr>`;
    x += `<sheetViews><sheetView workbookViewId="0"${sh.first ? ' tabSelected="1"' : ''}>${sh.freeze ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="B2" sqref="B2"/>' : ''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>`;
    if (sh.widths) x += '<cols>' + sh.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"${sh.colStyles && sh.colStyles[i] ? ` style="${sh.colStyles[i]}"` : ''}/>`).join('') + '</cols>';
    x += '<sheetData>';
    sh.rows.forEach((row, ri) => {
      if (!row) return;
      const cells = row.cells || row; const r = ri + 1;
      x += `<row r="${r}"${row.ht ? ` ht="${row.ht}" customHeight="1"` : ''}>` + cells.map((c, ci) => (c && typeof c === 'object' && !c.f && 'v' in c ? cellXML(colL(ci) + r, c.v, c.s) : cellXML(colL(ci) + r, c, 0))).join('') + '</row>';
    });
    x += '</sheetData>';
    if (sh.merges && sh.merges.length) x += `<mergeCells count="${sh.merges.length}">${sh.merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>`;
    if (sh.validations && sh.validations.length) {
      x += `<dataValidations count="${sh.validations.length}">` + sh.validations.map((v) => `<dataValidation type="list" errorStyle="warning" allowBlank="1" showInputMessage="1" showErrorMessage="1" errorTitle="Not on the list" error="Choose from the list (click the arrow). You can keep your own words, but the import may not recognise them." sqref="${colL(v.col)}${v.from}:${colL(v.col)}${v.to}"><formula1>${xe(v.list)}</formula1></dataValidation>`).join('') + '</dataValidations>';
    }
    x += '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
    return x;
  }
  async function writeXlsx(sheets) {
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const files = [
      { name: '[Content_Types].xml', data: H + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
      { name: '_rels/.rels', data: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' },
      { name: 'docProps/core.xml', data: H + `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>La Cadie Sports mother Excel</dc:title><dc:creator>La Cadie Sports</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>` },
      { name: 'xl/workbook.xml', data: H + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.map((s, i) => `<sheet name="${xe(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>` },
      { name: 'xl/_rels/workbook.xml.rels', data: H + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
      { name: 'xl/styles.xml', data: STYLES },
    ];
    sheets.forEach((s, i) => files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXML(Object.assign({ first: i === 0 }, s)) }));
    return zip(files);
  }

  /* ================= xlsx reader ================= */
  async function readXlsx(buf) {
    if (typeof DecompressionStream === 'undefined') throw new Error('This browser is too old to open Excel files. Please use Google Chrome or Microsoft Edge.');
    const z = await unzip(buf);
    const P = new DOMParser(); const doc = (t) => P.parseFromString(t, 'application/xml');
    const tags = (d, n) => Array.from(d.getElementsByTagNameNS('*', n));
    const wbT = await z.text('xl/workbook.xml');
    if (!wbT) throw new Error('This file is not an Excel workbook (.xlsx). In Excel use File → Save As → "Excel Workbook (*.xlsx)".');
    const rels = {}; const relT = await z.text('xl/_rels/workbook.xml.rels');
    if (relT) tags(doc(relT), 'Relationship').forEach((r) => (rels[r.getAttribute('Id')] = r.getAttribute('Target')));
    const ss = []; const sst = await z.text('xl/sharedStrings.xml');
    if (sst) tags(doc(sst), 'si').forEach((si) => ss.push(tags(si, 't').filter((t) => !t.parentNode || t.parentNode.localName !== 'rPh').map((t) => t.textContent).join('')));
    const out = [];
    for (const sh of tags(doc(wbT), 'sheet')) {
      const rid = sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || sh.getAttribute('r:id');
      let tg = rels[rid] || ''; tg = tg.startsWith('/') ? tg.slice(1) : 'xl/' + tg.replace(/^\.\//, '');
      const t = await z.text(tg); if (!t) continue;
      const rows = [];
      tags(doc(t), 'row').forEach((row, k) => {
        const r = +(row.getAttribute('r') || k + 1) - 1; const cells = []; let ci = 0;
        tags(row, 'c').forEach((c) => {
          const ref = c.getAttribute('r'); if (ref) { const L = ref.replace(/\d+/g, ''); ci = 0; for (let i = 0; i < L.length; i++) ci = ci * 26 + (L.charCodeAt(i) - 64); ci -= 1; }
          const ty = c.getAttribute('t'); const vEl = tags(c, 'v')[0]; const v = vEl ? vEl.textContent : null; let val = '';
          if (ty === 's') val = v == null ? '' : ss[+v] || '';
          else if (ty === 'inlineStr') val = tags(c, 't').map((x) => x.textContent).join('');
          else if (ty === 'str') val = v || '';
          else if (ty === 'b') val = v === '1' ? 'TRUE' : 'FALSE';
          else if (ty === 'e') val = '';
          else if (v != null && v !== '') val = +v;
          cells[ci] = val; ci++;
        });
        rows[r] = cells;
      });
      out.push({ name: sh.getAttribute('name') || '', rows });
    }
    return out;
  }

  /* ================= values in and out ================= */
  const clean = (v) => (v == null ? '' : String(v).replace(/[\s\u00a0]+/g, ' ').trim());
  const norm = (v) => clean(v).toLowerCase().replace(/½/g, '.5').replace(/[^a-z0-9.]+/g, ' ').trim();
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const mkDate = (y, m, d) => { if (y < 100) y += 2000; const dt = new Date(Date.UTC(y, m - 1, d)); if (!(m >= 1 && m <= 12) || dt.getUTCDate() !== d) return undefined; return y + '-' + pad(m) + '-' + pad(d); };
  function pDate(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') { if (v < 25000 || v > 75000) return undefined; const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 864e5); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
    let s = clean(v).replace(/(\d)(st|nd|rd|th)\b/gi, '$1'); let m;
    if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T].*)?$/))) return mkDate(+m[1], +m[2], +m[3]);
    if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?: .*)?$/))) return mkDate(+m[3], +m[2], +m[1]); // day first, as in Uganda
    const mon = (x) => MONTHS.indexOf(x.slice(0, 3).toLowerCase()) + 1;
    if ((m = s.match(/^(\d{1,2})[\s-]+([A-Za-z]{3,})[\s,.-]+(\d{2,4})$/)) && mon(m[2])) return mkDate(+m[3], mon(m[2]), +m[1]);
    if ((m = s.match(/^([A-Za-z]{3,})[\s-]+(\d{1,2}),?\s+(\d{4})$/)) && mon(m[1])) return mkDate(+m[3], mon(m[1]), +m[2]);
    const w = s.replace(/^[A-Za-z]{3,}[,.]?\s+(?=\d)/, ''); if (w !== s) return pDate(w);
    return undefined;
  }
  function pTime(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') { const f = v - Math.floor(v); const t = Math.round(f * 1440) % 1440; return pad(Math.floor(t / 60)) + ':' + pad(t % 60); }
    const s = clean(v).toLowerCase(); let m = s.match(/^(\d{1,2})(?:[:.h](\d{2}))?(?::\d{2})?\s*(am|pm|a\.m\.|p\.m\.)?$/);
    if (!m) return undefined; let h = +m[1]; const mi = +(m[2] || 0); const ap = m[3] ? m[3][0] : '';
    if (ap === 'p' && h < 12) h += 12; if (ap === 'a' && h === 12) h = 0;
    if (h > 23 || mi > 59 || (!m[2] && !ap)) return undefined;
    return pad(h) + ':' + pad(mi);
  }
  function pNum(v) {
    if (v == null || v === '') return null; if (typeof v === 'number') return v;
    const s = clean(v).toLowerCase().replace(/ugx|shs?|\/=|,|\s/g, ''); if (s === '' || s === '-') return null;
    const n = Number(s); return isFinite(n) ? n : undefined;
  }
  function pPhone(v) {
    if (v == null || v === '') return '';
    let s = typeof v === 'number' ? String(Math.round(v)) : clean(v);
    s = s.replace(/[^\d+]/g, ''); if (/^7\d{8}$/.test(s)) s = '0' + s; if (/^2567\d{8}$/.test(s)) s = '0' + s.slice(3);
    return s;
  }
  const choose = (map, dflt) => (v) => { // map: {value: [names...]}
    const n = norm(v); if (!n) return dflt === undefined ? null : dflt;
    for (const k of Object.keys(map)) if (map[k].some((x) => norm(x) === n)) return k;
    for (const k of Object.keys(map)) if (map[k].some((x) => norm(x).startsWith(n) || n.startsWith(norm(x)))) return k;
    return undefined;
  };
  const MAP = {
    pay: { cash: ['Cash'], momo: ['Mobile money', 'momo', 'MTN', 'Airtel', 'mobile', 'MM', 'MTN MoMo', 'Airtel Money'], card: ['Card', 'Visa'], bank: ['Bank', 'Bank transfer', 'Cheque', 'Stanbic', 'EFT'] },
    ctype: { individual: ['Individual', 'Person'], group: ['Group'], school: ['School'], club: ['Club / team', 'Club', 'Team'] },
    sStatus: { ok: ['OK', 'Paid', 'Approved', 'Done', 'Fine'], void: ['Cancelled', 'Canceled', 'Void', 'Delete', 'Deleted', 'Refunded'], pending: ['Waiting for approval', 'Pending', 'Waiting'] },
    xStatus: { ok: ['OK', 'Paid', 'Done', 'Fine'], void: ['Cancelled', 'Canceled', 'Void', 'Delete', 'Deleted'] },
    bStatus: { booked: ['Booked', 'Coming', 'Reserved', 'Not yet played'], started: ['Played', 'Started', 'Done', 'Held', 'Finished'], cancelled: ['Cancelled', 'Canceled', 'Void', 'No show'] },
    mStatus: { active: ['Active', 'Running'], used: ['Used up', 'Used', 'Finished'], expired: ['Expired', 'Ended'], void: ['Cancelled', 'Canceled', 'Void'] },
    bFac: { turf: ['Football Turf', 'Turf', 'Football', 'Pitch'], venue: ['Events & Venue Hire', 'Event', 'Events', 'Venue', 'Venue hire', 'Hire'] },
  };
  const LAB = {
    pay: { cash: 'Cash', momo: 'Mobile money', card: 'Card', bank: 'Bank' },
    sStatus: { ok: 'OK', void: 'Cancelled', pending: 'Waiting for approval' },
    xStatus: { ok: 'OK', void: 'Cancelled' },
    bStatus: { booked: 'Booked', started: 'Played', cancelled: 'Cancelled' },
    mStatus: { active: 'Active', used: 'Used up', expired: 'Expired', void: 'Cancelled' },
  };
  const facLab = (f) => (f === 'general' || !f ? 'Whole facility' : (LC.FAC[f] || {}).name || f);
  const facMap = () => { const m = { general: ['Whole facility', 'Whole park', 'General', 'All', 'Park', 'Whole'] }; LC.FACS.forEach((f) => (m[f] = [LC.FAC[f].name, f, LC.FAC[f].name.split(' ')[0]])); return m; };
  const placeMap = () => { const m = {}; Object.keys(LC.VENUES).forEach((k) => (m[k] = [LC.VENUES[k], k])); m.gardens.push('Garden', 'Gardens', 'Tents'); m.turf.push('Turf', 'Pitch'); m.basketball.push('Court', 'Basketball'); m.aerobics.push('Aerobics', 'Aerobics area'); return m; };

  /* What was sold: one list for the whole park, built from the current prices. */
  function items() {
    const p = LC.prices(); const out = [];
    const add = (label, o) => out.push(Object.assign({ label }, o));
    add('Aerobics Classes · Daily session', { fac: 'aerobics', kind: 'daily' });
    (p.aerobics.packages || []).forEach((k) => add('Aerobics Classes · ' + k.sessions + '-session package', { fac: 'aerobics', kind: 'package', sessions: k.sessions }));
    add('Aerobics Classes · Member check-in', { fac: 'aerobics', kind: 'visit' });
    add('Basketball Court · Daily pass', { fac: 'basketball', kind: 'daily' });
    add('Basketball Court · 31-day membership', { fac: 'basketball', kind: 'monthly' });
    add('Basketball Court · Member check-in', { fac: 'basketball', kind: 'visit' });
    ['day', 'evening'].forEach((b) => [60, 90, 120].forEach((m) => add('Football Turf · ' + (b === 'day' ? 'Day time' : 'Evening') + ' · ' + LC.durLabel(m), { fac: 'turf', kind: 'turf', band: b, mins: m })));
    add('Football Turf · Extra time', { fac: 'turf', kind: 'turf_ext' });
    add('Events & Venue Hire · Event (use the Bookings sheet)', { fac: 'venue', kind: 'venue' });
    return out;
  }
  const itemOf = (s, IT) => {
    const f = IT.find((x) => x.fac === s.fac && x.kind === s.kind && (x.sessions == null || +x.sessions === +s.sessions) && (x.band == null || x.band === (s.band || 'day')) && (x.mins == null || +x.mins === +s.mins));
    return f ? f.label : (LC.FAC[s.fac] || { name: s.fac }).name + ' · ' + (s.label || s.kind);
  };
  const findItem = (v, IT) => {
    const n = norm(v); if (!n) return null;
    let f = IT.find((x) => norm(x.label) === n); if (f) return f;
    const tail = IT.filter((x) => norm(x.label).endsWith(n) || norm(x.label.split(' · ').slice(1).join(' ')) === n); if (tail.length === 1) return tail[0];
    f = IT.find((x) => x.kind === 'venue' && n.startsWith('events venue hire')); return f || undefined;
  };
  const lenLab = (b) => (b.fac === 'venue' ? (b.vlen === 'full' ? 'Full day' : b.vlen === 'half' ? 'Half day' : Math.round((b.mins || 60) / 60) + (b.mins === 60 ? ' hour' : ' hours')) : LC.durLabel(b.mins || 60));
  function pLen(v, fac) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return fac === 'venue' ? { vlen: 'hours', hours: v, mins: Math.round(v * 60) } : { mins: v <= 4 ? Math.round(v * 60) : Math.round(v) };
    const n = norm(v);
    if (/full/.test(n)) return { vlen: 'full', mins: 720 };
    if (/half/.test(n)) return { vlen: 'half', mins: 360 };
    const m = n.match(/^(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|min|mins|minutes)?$/) || n.match(/^(\d+(?:\.\d+)?)\s*(hour|hours|hrs|hr|h|min|mins|minutes)\b/);
    if (!m) return undefined;
    const x = +m[1]; const mins = /^m/.test(m[2] || '') ? x : (m[2] || x <= 4 ? x * 60 : x);
    return fac === 'venue' ? { vlen: 'hours', hours: mins / 60, mins: Math.round(mins) } : { mins: Math.round(mins) };
  }
  const acctCode = (v, ok) => {
    const s = clean(v); if (!s) return null; const m = s.match(/^(\d{3,5})/);
    const all = LC.allAccounts(); let a = m ? all.find((x) => x.code === m[1]) : null;
    if (!a) a = all.find((x) => norm(x.name) === norm(s.replace(/^\d+\s*[·.\-:]?\s*/, '')));
    if (!a || (ok && !ok(a))) return undefined; return a.code;
  };

  /* ================= the sheets ================= */
  // column: k key, h header, w width, t type (id|text|date|time|money|num|phone|list), ro read-only, auto formula column, req required, list name of the dropdown
  function SPEC() {
    const IT = items();
    return [
      { name: 'Customers', table: 'customers', tab: 'FF5B7FBF', what: 'People, teams, schools and groups on the customer register.', cols: [
        { k: 'id', h: 'ID (leave blank for new)', w: 16, t: 'id' }, { k: 'name', h: 'Name *', w: 30, t: 'text', req: 1 }, { k: 'phone', h: 'Phone', w: 15, t: 'phone' },
        { k: 'ctype', h: 'Customer type', w: 15, t: 'list', list: 'ctype' }, { k: 'heads', h: 'Number of people', w: 11, t: 'num' }, { k: 'contact', h: 'Contact person', w: 24, t: 'text' }, { k: 'note', h: 'Note', w: 34, t: 'text' }, { k: 'cno', h: 'Card number (given by the system)', w: 16, t: 'text', ro: 1 }],
        get: (c) => [c.id, c.name, c.phone || '', LC.CTYPES[c.ctype] || 'Individual', c.heads || 1, c.contact || '', c.note || '', LC.cardNo(c)] },
      { name: 'Sales', table: 'sales', tab: 'FF15803D', what: 'Every payment and member check-in: what was sold, to whom, when and how they paid. Packages and 31-day memberships make the membership by themselves.', cols: [
        { k: 'id', h: 'ID (leave blank for new)', w: 16, t: 'id' }, { k: 'date', h: 'Date *', w: 13, t: 'date', req: 1 }, { k: 'time', h: 'Time', w: 8, t: 'time' },
        { k: 'item', h: 'What was sold *', w: 40, t: 'list', list: 'items', req: 1 }, { k: 'name', h: 'Customer name *', w: 28, t: 'text', req: 1 }, { k: 'phone', h: 'Phone', w: 14, t: 'phone' },
        { k: 'ctype', h: 'Customer type', w: 14, t: 'list', list: 'ctype' }, { k: 'heads', h: 'People', w: 8, t: 'num' }, { k: 'amount', h: 'Amount paid (UGX)', w: 14, t: 'money' },
        { k: 'pay', h: 'Payment', w: 13, t: 'list', list: 'pay' }, { k: 'no', h: 'Receipt no', w: 12, t: 'text' }, { k: 'by', h: 'Entered by', w: 14, t: 'text' }, { k: 'note', h: 'Note', w: 30, t: 'text' },
        { k: 'used', h: 'Sessions already used (new packages only)', w: 16, t: 'num' }, { k: 'status', h: 'Status', w: 14, t: 'list', list: 'sStatus' }],
        get: (s) => [s.id, s.date, LC.time(s.ts), itemOf(s, IT), s.name, s.phone || '', LC.CTYPES[s.ctype] || 'Individual', s.heads || 1, s.amount || 0, s.kind === 'visit' ? '' : LAB.pay[s.pay] || s.pay || '', s.no || '', s.by || '', s.note || '', '', LAB.sStatus[s.status] || 'OK'] },
      { name: 'Bookings & events', table: 'bookings', tab: 'FFB45309', what: 'Football Turf bookings and Events & Venue Hire: date, start time, length, who, price, and what was paid. A payment here records the sale by itself.', cols: [
        { k: 'id', h: 'ID (leave blank for new)', w: 16, t: 'id' }, { k: 'date', h: 'Date *', w: 13, t: 'date', req: 1 }, { k: 'time', h: 'Start time *', w: 9, t: 'time', req: 1 },
        { k: 'fac', h: 'Facility *', w: 20, t: 'list', list: 'bfac', req: 1 }, { k: 'len', h: 'Length *', w: 11, t: 'list', list: 'len', req: 1 }, { k: 'name', h: 'Customer name *', w: 28, t: 'text', req: 1 },
        { k: 'phone', h: 'Phone', w: 14, t: 'phone' }, { k: 'ctype', h: 'Customer type', w: 14, t: 'list', list: 'ctype' }, { k: 'event', h: 'Event type (events)', w: 22, t: 'list', list: 'event' },
        { k: 'place', h: 'Place (events)', w: 20, t: 'list', list: 'place' }, { k: 'people', h: 'Guests (events)', w: 9, t: 'num' }, { k: 'price', h: 'Price (UGX)', w: 13, t: 'money' },
        { k: 'paid', h: 'Amount paid (UGX)', w: 13, t: 'money' }, { k: 'pay', h: 'Payment', w: 13, t: 'list', list: 'pay' }, { k: 'pdate', h: 'Date paid', w: 13, t: 'date' },
        { k: 'status', h: 'Status', w: 11, t: 'list', list: 'bStatus' }, { k: 'note', h: 'Note', w: 28, t: 'text' }],
        get: (b, D) => { const s = b.sale_id ? (D.sales || []).find((x) => x.id === b.sale_id) : null; return [b.id, b.date, b.time, b.fac === 'venue' ? LC.FAC.venue.name : LC.FAC.turf.name, lenLab(b), b.name, b.phone || '', LC.CTYPES[b.ctype] || 'Individual', b.fac === 'venue' ? b.event || '' : '', b.fac === 'venue' ? LC.VENUES[b.venue] || '' : '', b.fac === 'venue' ? b.people || '' : '', b.list || b.amount || 0, b.paid ? (s ? s.amount : b.amount) || 0 : '', b.paid && s ? LAB.pay[s.pay] || '' : '', b.paid && s ? s.date : '', LAB.bStatus[b.status] || 'Booked', b.note || '']; } },
      { name: 'Memberships', table: 'memberships', tab: 'FF7C3AED', update: true, what: 'Memberships already in the system (made from package sales). Correct the dates, sessions or sessions used here. New memberships: add the package on the Sales sheet.', cols: [
        { k: 'id', h: 'ID', w: 16, t: 'id' }, { k: 'name', h: 'Customer', w: 28, t: 'text', ro: 1 }, { k: 'fac', h: 'Facility', w: 17, t: 'text', ro: 1 }, { k: 'label', h: 'Plan', w: 24, t: 'text', ro: 1 },
        { k: 'from', h: 'First day (paid on)', w: 13, t: 'date' }, { k: 'to', h: 'Last day', w: 13, t: 'date' }, { k: 'sessions', h: 'Sessions (packages)', w: 11, t: 'num' }, { k: 'used', h: 'Sessions used', w: 10, t: 'num' },
        { k: 'amount', h: 'Amount (UGX)', w: 13, t: 'money', ro: 1 }, { k: 'status', h: 'Status', w: 12, t: 'list', list: 'mStatus' }],
        get: (m) => [m.id, m.name, (LC.FAC[m.fac] || {}).name || m.fac, m.label || '', m.from, m.to, m.sessions == null ? '' : m.sessions, m.sessions == null ? '' : m.used || 0, m.amount || 0, LAB.mStatus[m.status] || 'Active'] },
      { name: 'Expenses', table: 'expenses', tab: 'FFB91C1C', what: 'Every expense with its account-expense type (code). The category fills in by itself.', cols: [
        { k: 'id', h: 'ID (leave blank for new)', w: 16, t: 'id' }, { k: 'date', h: 'Date *', w: 13, t: 'date', req: 1 }, { k: 'acct', h: 'Account-expense type *', w: 42, t: 'list', list: 'exp', req: 1 },
        { k: 'cat', h: 'Category (fills in)', w: 30, t: 'text', auto: (r) => `IFERROR(VLOOKUP(C${r},Lists!$K:$L,2,FALSE),"")` }, { k: 'note', h: 'Details', w: 32, t: 'text' }, { k: 'fac', h: 'For (facility)', w: 18, t: 'list', list: 'fac' },
        { k: 'qty', h: 'Quantity', w: 9, t: 'num' }, { k: 'unit', h: 'Cost of one (UGX) *', w: 14, t: 'money', req: 1 }, { k: 'total', h: 'Total (fills in)', w: 14, t: 'money', auto: (r) => `IF(H${r}="","",IF(G${r}="",1,G${r})*H${r})` },
        { k: 'paid', h: 'Paid from', w: 30, t: 'list', list: 'paid' }, { k: 'ref', h: 'Receipt / reference', w: 16, t: 'text' }, { k: 'by', h: 'Entered by', w: 14, t: 'text' }, { k: 'status', h: 'Status', w: 11, t: 'list', list: 'xStatus' }],
        get: (e) => { const c = LC.expAcct(e); return [e.id, e.date, LC.acctLabel(c), LC.expGroupName ? LC.expGroupName(e) : '', e.note || '', facLab(e.fac), e.qty || 1, e.unit || 0, e.total || 0, LC.acctLabel(e.paid_from || '1000'), e.ref || '', e.by || '', LAB.xStatus[e.status] || 'OK']; } },
      { name: 'Journal entries', table: 'journals', tab: 'FF0F766E', what: 'Money that is not a sale or an everyday expense: capital, banking the till cash, equipment, loans, opening balances. One row = one debit and one credit.', cols: [
        { k: 'id', h: 'ID (leave blank for new)', w: 16, t: 'id' }, { k: 'date', h: 'Date *', w: 13, t: 'date', req: 1 }, { k: 'no', h: 'Journal no', w: 14, t: 'text' }, { k: 'memo', h: 'Description *', w: 40, t: 'text', req: 1 },
        { k: 'dr', h: 'Debit account *', w: 40, t: 'list', list: 'all', req: 1 }, { k: 'cr', h: 'Credit account *', w: 40, t: 'list', list: 'all', req: 1 }, { k: 'amount', h: 'Amount (UGX) *', w: 15, t: 'money', req: 1 },
        { k: 'fac', h: 'Facility', w: 18, t: 'list', list: 'fac' }, { k: 'by', h: 'Entered by', w: 14, t: 'text' }, { k: 'status', h: 'Status', w: 11, t: 'list', list: 'xStatus' }],
        get: (j) => { const dl = (j.lines || []).filter((l) => l.dr), cl = (j.lines || []).filter((l) => l.cr); const multi = dl.length !== 1 || cl.length !== 1; return [j.id, j.date, j.no || '', j.memo || '', multi ? 'Several lines (change on the dashboard)' : LC.acctLabel(dl[0].acct), multi ? 'Several lines (change on the dashboard)' : LC.acctLabel(cl[0].acct), LC.sum(dl, 'dr'), facLab(j.fac), j.by || '', LAB.xStatus[j.status] || 'OK']; } },
    ];
  }
  function LISTS() {
    const IT = items(); const exp = LC.expenseAccounts();
    const groupName = (a) => { const g = LC.coa().find((x) => x.code === a.group); return g ? g.code + ' · ' + g.name : ''; };
    return [
      { k: 'fac', h: 'Facility (expenses, journals)', v: ['Whole facility'].concat(LC.FACS.map((f) => LC.FAC[f].name)) },
      { k: 'items', h: 'What was sold', v: IT.map((x) => x.label) },
      { k: 'pay', h: 'Payment', v: Object.values(LAB.pay) },
      { k: 'ctype', h: 'Customer type', v: Object.values(LC.CTYPES) },
      { k: 'bfac', h: 'Booking facility', v: [LC.FAC.turf.name, LC.FAC.venue.name] },
      { k: 'len', h: 'Length', v: ['1 hour', '1½ hours', '2 hours', '3 hours', '4 hours', '5 hours', 'Half day', 'Full day'] },
      { k: 'event', h: 'Event type', v: LC.EVENTS.slice() },
      { k: 'place', h: 'Place (events)', v: Object.values(LC.VENUES) },
      { k: 'bStatus', h: 'Booking status', v: Object.values(LAB.bStatus) },
      { k: 'sStatus', h: 'Sale status', v: ['OK', 'Cancelled'] },
      { k: 'exp', h: 'Account-expense type', v: exp.map((a) => a.code + ' · ' + a.name), v2: exp.map(groupName), h2: 'Category' },
      { k: 'paid', h: 'Paid from', v: LC.PAID_FROM.map((c) => LC.acctLabel(c)) },
      { k: 'all', h: 'All accounts (journals)', v: LC.allAccounts().filter((a) => !a.auto && !a.off).map((a) => a.code + ' · ' + a.name) },
      { k: 'xStatus', h: 'Status', v: ['OK', 'Cancelled'] },
      { k: 'mStatus', h: 'Membership status', v: Object.values(LAB.mStatus) },
    ];
  }

  /* ================= build the workbook ================= */
  LCX.template = async (D, filled) => {
    const specs = SPEC(); const lists = LISTS(); const today = LC.today();
    // Lists sheet: the "exp" list needs its category in the next column (K:L) for the formula
    const lcols = []; lists.forEach((l) => { l.col = lcols.length; lcols.push({ h: l.h, v: l.v }); if (l.v2) lcols.push({ h: l.h2, v: l.v2 }); });
    const expL = lists.find((l) => l.k === 'exp'); if (colL(expL.col) !== 'K') throw new Error('List layout changed');
    const ref = (k) => { const l = lists.find((x) => x.k === k); const c = colL(l.col); return `Lists!$${c}$2:$${c}$${Math.max(2, l.v.length + 1)}`; };
    const maxLen = Math.max.apply(null, lcols.map((c) => c.v.length));
    const listRows = [{ ht: 30, cells: lcols.map((c) => ({ v: c.h, s: ST.hdrRo })) }];
    for (let i = 0; i < maxLen; i++) listRows.push(lcols.map((c) => (c.v[i] == null ? '' : c.v[i])));
    const listSheet = { name: 'Lists', tab: 'FF808080', widths: lcols.map((c) => Math.min(48, Math.max(14, ...c.v.map((x) => String(x).length * 0.9)))), rows: listRows, freeze: true };

    const counts = {};
    const dataSheets = specs.map((sp) => {
      const recs = filled ? (D[sp.table] || []).slice().sort((a, b) => ((a.date || a.from || a.ts || '') + (a.ts || '') < (b.date || b.from || b.ts || '') + (b.ts || '') ? -1 : 1)) : [];
      counts[sp.name] = recs.length;
      const extra = sp.update ? 0 : filled ? 500 : 1000; const last = recs.length + extra + 1;
      const rows = [{ ht: 32, cells: sp.cols.map((c) => ({ v: c.h, s: c.ro || c.t === 'id' ? ST.hdrRo : c.auto ? ST.hdrAuto : ST.hdr })) }];
      const cellFor = (c, v, r) => {
        if (c.auto) return { v: { f: c.auto(r) }, s: c.t === 'money' ? ST.autoMoney : ST.auto };
        if (c.t === 'id') return { v: v || '', s: ST.ro };
        if (c.ro) return { v: c.t === 'date' && v ? serial(v) : v, s: c.t === 'money' ? ST.roMoney : c.t === 'date' ? ST.roDate : ST.ro };
        if (v === '' || v == null) return '';
        if (c.t === 'date') return { v: /^\d{4}-\d\d-\d\d$/.test(v) ? serial(v) : v, s: ST.date };
        if (c.t === 'time') return { v: /^\d\d:\d\d$/.test(v) ? tserial(v) : v, s: ST.time };
        if (c.t === 'money') return { v: +v || 0, s: ST.money };
        if (c.t === 'phone') return { v: String(v), s: ST.text };
        return v;
      };
      recs.forEach((rec, i) => { const vals = sp.get(rec, D); rows.push(sp.cols.map((c, ci) => cellFor(c, vals[ci], i + 2))); });
      for (let r = recs.length + 2; r <= last; r++) { const autoCols = sp.cols.map((c) => (c.auto ? { v: { f: c.auto(r) }, s: c.t === 'money' ? ST.autoMoney : ST.auto } : c.t === 'id' ? { v: '', s: ST.ro } : '')); if (autoCols.some((x) => x)) rows.push(autoCols); else rows.push(null); }
      const colStyles = sp.cols.map((c) => (c.t === 'id' || c.ro ? 0 : c.t === 'date' ? ST.date : c.t === 'time' ? ST.time : c.t === 'money' ? ST.money : c.t === 'phone' ? ST.text : 0));
      const validations = []; sp.cols.forEach((c, ci) => { if (c.list && !c.ro) validations.push({ col: ci, from: 2, to: Math.max(last, 2000), list: ref(c.list) }); });
      return { name: sp.name, tab: sp.tab, widths: sp.cols.map((c) => c.w), colStyles, rows, freeze: true, validations };
    });

    // Start here
    const who = (LC.user && LC.user.name) || '';
    const S = []; const merges = [];
    const line = (v, s, ht) => { S.push({ ht, cells: [{ v, s: s || ST.wrap }] }); merges.push(`A${S.length}:D${S.length}`); };
    line('La Cadie Sports · Mother Excel', ST.title, 26);
    line((filled ? 'Filled with everything in the system on ' : 'Empty template made on ') + LC.niceDate(today) + (who ? ' by ' + who : '') + ' · La Cadie Sports & Leisure Park, Kitende', ST.note);
    S.push(null);
    line('How to use it', ST.sec);
    [
      '1.  Fill in the sheets below. One row = one record. Columns marked * must be filled.',
      '2.  New records: leave the ID column empty. Records that already have an ID are already in the system: change any value in that row and the import corrects that record (the dashboard keeps the old value in its history).',
      '3.  Click a cell with an arrow to choose from the list (items, payment, account-expense type, facility...). Dates like 28/11/2026 or 28 Nov 2026. Times like 18:30 or 6:30 pm. Amounts as plain numbers (60000).',
      '4.  Nothing is deleted by an import. To remove a record, set its Status to Cancelled.',
      '5.  Save the file as an Excel Workbook (.xlsx). On the dashboard go to Import from Excel, choose the file, check the preview, then press Import.',
      '6.  Importing the same file twice is safe: rows already brought in are recognised and skipped. To correct something you imported, download the filled mother Excel again (the rows then carry their ID).',
      '7.  A backup copy of the system is saved on the computer before every import.',
    ].forEach((t) => line(t, ST.wrap, 32));
    S.push(null);
    line('The sheets', ST.sec);
    S.push({ ht: 22, cells: [{ v: 'Sheet', s: ST.hdr }, { v: 'What goes in it', s: ST.hdr }, { v: filled ? 'Rows now' : '', s: ST.hdr }, { v: '', s: ST.hdr }] });
    specs.forEach((sp) => S.push({ ht: 45, cells: [{ v: sp.name, s: ST.sec }, { v: sp.what, s: ST.wrap }, filled ? counts[sp.name] : '', ''] }));
    S.push({ ht: 30, cells: [{ v: 'Lists', s: ST.sec }, { v: 'The choices behind the drop-down arrows (from your prices and chart of accounts). Do not change this sheet.', s: ST.wrap }, '', ''] });
    S.push(null);
    line('Good to know', ST.sec);
    [
      'Sales: the price list and the cost price come from your current prices. If the customer paid less than the price, the difference is recorded as a discount. Leave "Amount paid" empty to use the normal price.',
      'Packages (4, 8 or 12 sessions) and the Basketball Court 31-day membership: the membership is made by itself, valid 31 days from the date paid. If the member had already attended, type the sessions used in "Sessions already used".',
      'Member check-in: uses one session of the customer\'s membership that was running on that date.',
      'Football Turf: a game that was played and paid goes on the Sales sheet. A booking for a later date (paid or not) goes on Bookings & events. Events & Venue Hire always go on Bookings & events.',
      'Expenses: choose the account-expense type (code). Paid from: Cash on hand, petty cash, mobile money, bank or accounts payable.',
      'Customers are matched by phone number first, then by name. A customer that is not on the register is added by itself.',
    ].forEach((t) => line('•  ' + t, ST.wrap, 45));
    const start = { name: 'Start here', tab: 'FFC00000', widths: [22, 64, 11, 8], rows: S, merges };
    const blob = await writeXlsx([start].concat(dataSheets, [listSheet]));
    return { blob, counts };
  };

  /* ================= read a filled workbook into a plan ================= */
  const nName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ');
  const fnv = (s) => { let h1 = 0x811c9dc5, h2 = 0x01000193 ^ s.length; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519); } return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36); };
  const hn = (h) => norm(String(h).replace(/\(.*?\)/g, '').replace(/\*/g, ''));

  LCX.read = (buf) => readXlsx(buf);
  /* A plain workbook for reports. sheets = [{name, title, sub, header:[...], rows:[[...]], foot:[...], money:[col indexes], date:[col indexes], widths:[...]}]
     Numbers stay numbers (so Excel can add them up); dates are real Excel dates. */
  LCX.reportXlsx = async (sheets) => writeXlsx(sheets.map((sh, si) => {
    const fmt = (v, ci, base) => { if (v == null || v === '') return { v: '', s: base }; if ((sh.date || []).indexOf(ci) >= 0 && /^\d{4}-\d{2}-\d{2}$/.test(v)) return { v: serial(v), s: ST.date }; if ((sh.money || []).indexOf(ci) >= 0 && typeof v === 'number') return { v: Math.round(v), s: ST.money }; return { v, s: base }; };
    const rows = [{ cells: [{ v: sh.title || sh.name, s: ST.title }], ht: 24 }];
    if (sh.sub) rows.push({ cells: [{ v: sh.sub, s: ST.note }] });
    (sh.pre || []).forEach((r) => rows.push({ cells: r.map((v, ci) => fmt(v, ci, 0)) }));
    rows.push(null && 0); rows.push({ cells: sh.header.map((h) => ({ v: h, s: ST.hdr })), ht: 30 });
    sh.rows.forEach((r) => rows.push({ cells: r.map((v, ci) => fmt(v, ci, 0)) }));
    if (sh.foot) rows.push({ cells: sh.foot.map((v, ci) => (typeof v === 'number' ? { v: Math.round(v), s: ST.roMoney } : { v: v == null ? '' : v, s: ST.ro })) });
    return { name: sh.name, tab: sh.tab || 'FF2D7A73', widths: sh.widths || sh.header.map((h, i) => (i === 0 ? 14 : 15)), rows: rows.map((r) => r || []) };
  }));

  LCX.plan = (wb, D, opt) => {
    opt = opt || {}; const me = LC.user || { name: 'Director', role: 'director' }; const isDir = me.role === 'director';
    const today = LC.today(); const nowTs = LC.iso(new Date()); const specs = SPEC(); const IT = items();
    const W = new Map(); const key = (t, id) => t + '|' + id;
    const put = (t, r) => W.set(key(t, r.id), [t, r]);
    const cur = (t, id, list) => { const w = W.get(key(t, id)); return w ? w[1] : (list || []).find((x) => x.id === id); };
    const res = { sheets: [], problems: [], warnings: [], changes: [], writes: [] };
    const idx = {}; ['customers', 'sales', 'memberships', 'bookings', 'expenses', 'journals'].forEach((t) => { idx[t] = new Map(); (D[t] || []).forEach((r) => idx[t].set(r.id, r)); });
    const get = (t, id) => { const w = W.get(key(t, id)); return w ? w[1] : idx[t].get(id); };
    // customers: by phone and by name
    const custs = (D.customers || []).slice(); const byPhone = new Map(), byName = new Map();
    const indexCust = (c) => { const p = LC.normPhone(c.phone || ''); if (p.length >= 9) byPhone.set(p, c); const n = nName(c.name); if (n && !byName.has(n)) byName.set(n, c); };
    custs.forEach(indexCust);
    const findCust = (name, phone) => { const p = LC.normPhone(phone || ''); if (p.length >= 9 && byPhone.has(p)) return byPhone.get(p); const c = byName.get(nName(name)); return c && (!p || !c.phone || LC.normPhone(c.phone) === p) ? c : null; };
    const custFor = (name, phone, ctype, heads, rowId) => {
      let c = findCust(name, phone);
      if (c) { if (phone && !c.phone) { c = Object.assign({}, get('customers', c.id) || c, { phone }); put('customers', c); indexCust(c); } return c; }
      c = { id: 'c' + rowId, name, phone: phone || '', ctype: ctype || 'individual', heads: heads || 1, ts: nowTs, by: me.name, src: 'excel' };
      if (!idx.customers.has(c.id)) { put('customers', c); custs.push(c); indexCust(c); }
      return get('customers', c.id) || c;
    };
    const salesOn = {}; (D.sales || []).forEach((s) => (salesOn[s.date] = (salesOn[s.date] || 0) + 1));
    const nextNo = (date) => { salesOn[date] = (salesOn[date] || 0) + 1; return date.slice(2).replace(/-/g, '') + '-' + String(salesOn[date]).padStart(3, '0'); };
    const dupe = new Map(); (D.sales || []).forEach((s) => { if (s.status !== 'void') dupe.set([s.date, nName(s.name), Math.round(s.amount || 0), s.fac, s.kind].join('|'), s); });
    const memIdx = new Map(); const addMem = (m) => { const k = m.cust_id + '|' + m.fac; if (!memIdx.has(k)) memIdx.set(k, []); const a = memIdx.get(k); const i = a.findIndex((x) => x.id === m.id); if (i >= 0) a[i] = m; else a.push(m); };
    (D.memberships || []).forEach(addMem);
    const edited = (rec, ch) => { const prev = {}; Object.keys(ch).forEach((k) => (prev[k] = rec[k] === undefined ? null : rec[k])); return Object.assign({}, rec, ch, { edited_by: me.name, edited_at: nowTs, edited_via: 'excel', history: (rec.history || []).concat([Object.assign({ at: nowTs, by: me.name, via: 'Excel import' }, prev)]) }); };
    const memStatus = (m) => (m.status === 'void' ? 'void' : m.sessions && (m.used || 0) >= m.sessions ? 'used' : m.to < today ? 'expired' : 'active');

    const runSheets = () => specs.forEach((sp) => {
      const st = { name: sp.name, table: sp.table, rows: 0, add: 0, change: 0, same: 0, skip: 0, bad: 0 }; res.sheets.push(st);
      const sh = wb.find((s) => norm(s.name) === norm(sp.name)) || wb.find((s) => norm(s.name).startsWith(norm(sp.name).split(' ')[0]));
      if (!sh) { st.missing = true; return; }
      if (!isDir && sp.table !== 'expenses' && sp.table !== 'journals') { st.denied = true; return; }
      const hdr = (sh.rows[0] || []).map(hn); const colOf = {};
      sp.cols.forEach((c) => { const i = hdr.indexOf(hn(c.h)); if (i >= 0) colOf[c.k] = i; else { const j = hdr.findIndex((h) => h && (h.startsWith(hn(c.h).split(' ').slice(0, 2).join(' ')))); if (j >= 0 && !Object.values(colOf).includes(j)) colOf[c.k] = j; } });
      const missingReq = sp.cols.filter((c) => c.req && colOf[c.k] == null).map((c) => c.h.replace(' *', ''));
      if (missingReq.length) { res.problems.push({ sheet: sp.name, row: 1, msg: 'Column missing: ' + missingReq.join(', ') + '. Use the downloaded template without removing columns.' }); st.bad++; return; }
      const prob = (row, msg) => { res.problems.push({ sheet: sp.name, row, msg }); st.bad++; };
      const warn = (row, msg) => res.warnings.push({ sheet: sp.name, row, msg });
      // turn each row into values
      const parse = (raw, row, errs) => {
        const v = {};
        sp.cols.forEach((c) => {
          if (c.auto) return; const x = raw[c.k];
          let p;
          if (c.t === 'id' || c.t === 'text') p = clean(x);
          else if (c.t === 'date') { p = pDate(x); if (p === undefined) errs.push(c.h.replace(' *', '') + ': "' + clean(x) + '" is not a date'); }
          else if (c.t === 'time') { p = pTime(x); if (p === undefined) errs.push(c.h.replace(' *', '') + ': "' + clean(x) + '" is not a time (e.g. 18:30)'); }
          else if (c.t === 'money' || c.t === 'num') { p = pNum(x); if (p === undefined) errs.push(c.h.replace(' *', '') + ': "' + clean(x) + '" is not a number'); else if (p != null && p < 0) errs.push(c.h.replace(' *', '') + ' cannot be below zero'); }
          else if (c.t === 'phone') p = pPhone(x);
          else if (c.t === 'list') p = clean(x);
          v[c.k] = p == null ? (c.t === 'money' || c.t === 'num' || c.t === 'date' || c.t === 'time' ? null : '') : p;
        });
        return v;
      };
      const rowsIn = [];
      const seen = {};
      for (let r = 1; r < sh.rows.length; r++) {
        const cells = sh.rows[r]; if (!cells) continue;
        const raw = {}; Object.keys(colOf).forEach((k) => (raw[k] = cells[colOf[k]]));
        const inputCols = sp.cols.filter((c) => !c.auto && !c.ro && c.k !== 'id');
        if (!inputCols.some((c) => clean(raw[c.k]) !== '') && !clean(raw.id)) continue;
        st.rows++;
        const errs = []; const v = parse(raw, r + 1, errs);
        const sig = sp.cols.filter((c) => !c.auto && !c.ro && c.k !== 'id').map((c) => String(v[c.k] == null ? '' : v[c.k])).join('|');
        seen[sig] = (seen[sig] || 0) + 1;
        rowsIn.push({ r: r + 1, v, raw, errs, rid: 'x' + fnv(sp.table + '|' + sig + '#' + seen[sig]) });
      }
      // chronological, so check-ins find the membership bought earlier and receipt numbers run in order
      if (sp.table === 'sales') rowsIn.sort((a, b) => ((a.v.date || '') + (a.v.time || '') < (b.v.date || '') + (b.v.time || '') ? -1 : 1));
      const ids = {};
      rowsIn.forEach((R) => {
        const { r, v } = R;
        if (R.errs.length) return prob(r, R.errs.join('; '));
        if (v.id) { if (ids[v.id]) return prob(r, 'ID ' + v.id + ' is also on row ' + ids[v.id] + '. Each record once only; clear the ID to add a new one.'); ids[v.id] = r; }
        const old = v.id ? get(sp.table, v.id) : null;
        if (v.id && !old) return prob(r, 'ID ' + v.id + ' is not in the system. Clear the ID cell to add this row as new.');
        if (!v.id && sp.update) return prob(r, 'New memberships are made from the Sales sheet: add the package or 31-day membership there.');
        const req = sp.cols.filter((c) => c.req && (v[c.k] == null || v[c.k] === '')).map((c) => c.h.replace(' *', ''));
        if (req.length && !old) return prob(r, 'Fill in: ' + req.join(', '));
        if (!old && idx[sp.table].has(sp.table[0] + R.rid)) { st.same++; st.already = (st.already || 0) + 1; return; } // this very row was imported before
        try { (H[sp.table])(R, old, { st, prob, warn, r, sheet: sp.name }); } catch (e) { prob(r, e.message); }
      });
    });

    /* ---------- one handler per sheet ---------- */
    function changed(sp, old, v, keys) {
      const was = parseOld(sp, old); const typ = {}; sp.cols.forEach((c) => (typ[c.k] = c.t));
      const f = (k, x) => (x == null ? '' : typ[k] === 'list' ? norm(x) : typ[k] === 'money' || typ[k] === 'num' ? String(Math.round(x * 100) / 100) : String(x));
      return keys.filter((k) => f(k, v[k]) !== f(k, was[k]));
    }
    // keep only what really changes, then save it with its history
    const FR = { date: 'date', ts: 'time', amount: 'amount paid', list: 'price', cost: 'cost price', pay: 'payment', name: 'name', phone: 'phone', ctype: 'customer type', heads: 'people', no: 'number', by: 'entered by', note: 'note', status: 'status', used: 'sessions used', sessions: 'sessions', from: 'first day', to: 'last day', acct: 'account-expense type', qty: 'quantity', unit: 'cost of one', total: 'total', fac: 'facility', paid_from: 'paid from', ref: 'reference', lines: 'accounts / amount', memo: 'description', mins: 'length', event: 'event type', venue: 'place', people: 'guests', time: 'start time', paid: 'paid', contact: 'contact person' };
    const show = (k, x) => (x == null || x === '' ? '(empty)' : x === true ? 'Yes' : x === false ? 'No' : k === 'ts' ? LC.time(x) : k === 'lines' ? x.map((l) => l.acct + ' ' + (l.dr ? 'Dr ' + l.dr : 'Cr ' + l.cr)).join(', ') : typeof x === 'number' ? LC.num(x) : k === 'status' ? (LAB.sStatus[x] || LAB.bStatus[x] || LAB.mStatus[x] || x) : String(x));
    const saveEdit = (t, old, ch, c) => {
      Object.keys(ch).forEach((k) => { if (JSON.stringify(ch[k]) === JSON.stringify(old[k] === undefined ? null : old[k])) delete ch[k]; });
      if (!Object.keys(ch).length) { c.st.same++; return; }
      put(t, edited(old, ch)); c.st.change++;
      res.changes.push({ sheet: c.sheet, row: c.r, id: old.id, who: old.name || old.memo || (LC.acct(old.acct) || {}).name || old.item || '', what: Object.keys(ch).filter((k) => FR[k]).map((k) => FR[k] + ': ' + show(k, old[k]) + ' → ' + show(k, ch[k])) });
    };
    function parseOld(sp, rec) { const vals = sp.get(rec, D); const raw = {}; sp.cols.forEach((c, i) => (raw[c.k] = vals[i])); const o = {}; sp.cols.forEach((c) => { const x = raw[c.k]; o[c.k] = c.t === 'date' ? pDate(x) : c.t === 'time' ? pTime(x) : c.t === 'money' || c.t === 'num' ? pNum(x) : c.t === 'phone' ? pPhone(x) : clean(x); if (o[c.k] === undefined) o[c.k] = null; }); return o; }
    const spec = (t) => specs.find((s) => s.table === t);
    const choice = (map, v, what, dflt) => { const k = choose(map, dflt)(v); if (k === undefined) throw new Error(what + ': "' + v + '" is not on the list'); return k; };
    const H = {
      customers(R, old, c) {
        const v = R.v; const ctype = choice(MAP.ctype, v.ctype, 'Customer type', 'individual');
        if (!old) {
          const ex = findCust(v.name, v.phone); if (ex) { c.warn(R.r, v.name + ' is already on the register' + (ex.name !== v.name ? ' as ' + ex.name : '') + ' (matched by ' + (v.phone && LC.normPhone(ex.phone || '') === LC.normPhone(v.phone) ? 'phone' : 'name') + '). Skipped.'); c.st.skip++; return; }
          const n = { id: 'c' + R.rid, name: v.name, phone: v.phone, ctype, heads: Math.max(1, v.heads || 1), contact: v.contact, note: v.note, ts: nowTs, by: me.name, src: 'excel' };
          put('customers', n); custs.push(n); indexCust(n); c.st.add++; return;
        }
        const d = changed(spec('customers'), old, v, ['name', 'phone', 'ctype', 'heads', 'contact', 'note']);
        if (!d.length) { c.st.same++; return; }
        if (d.includes('name') && !v.name) throw new Error('The name cannot be empty');
        const ch = {}; d.forEach((k) => (ch[k] = k === 'ctype' ? ctype : k === 'heads' ? Math.max(1, v.heads || 1) : v[k]));
        saveEdit('customers', old, ch, c); indexCust(get('customers', old.id));
      },
      sales(R, old, c) {
        const v = R.v; const it = findItem(v.item, IT);
        if (it === undefined) throw new Error('What was sold: "' + v.item + '" is not on the list');
        const pay = choice(MAP.pay, v.pay, 'Payment', 'cash'); const ctype = choice(MAP.ctype, v.ctype, 'Customer type', 'individual'); const status = choice(MAP.sStatus, v.status, 'Status', 'ok');
        if (!old) {
          if (it.kind === 'venue') throw new Error('Events & Venue Hire go on the "Bookings & events" sheet (with the event type, place and length).');
          if (v.date > today) c.warn(R.r, 'Date ' + v.date + ' is in the future');
          if (v.date < '2015-01-01') throw new Error('Date ' + v.date + ' looks wrong');
          const heads = Math.max(1, Math.round(v.heads || 1)); const time = v.time || '12:00';
          const cust = custFor(v.name, v.phone, ctype, heads, R.rid);
          let q = it.kind === 'visit' ? { list: 0, cost: 0, label: 'Member check-in' } : it.kind === 'turf_ext' ? { list: v.amount || 0, cost: 0, label: 'Extra time' } : LC.quote({ fac: it.fac, kind: it.kind, sessions: it.sessions, band: it.band, mins: it.mins, heads, cust });
          if (it.kind === 'turf_ext' && v.amount == null) throw new Error('Type the amount paid for the extra time');
          let amount = it.kind === 'visit' ? 0 : v.amount == null ? q.list : Math.round(v.amount);
          const list = Math.max(q.list, amount); const disc = list - amount;
          const k = [v.date, nName(cust.name), amount, it.fac, it.kind].join('|');
          if (opt.skipDupes !== false && it.kind !== 'visit' && dupe.has(k)) { const d0 = dupe.get(k); c.warn(R.r, 'Looks like receipt ' + (d0.no || d0.id) + ' (' + d0.name + ', ' + LC.money(d0.amount) + ' on ' + d0.date + ') already in the system. Skipped.'); c.st.skip++; return; }
          const s = { id: 's' + R.rid, no: v.no || nextNo(v.date), ts: v.date + 'T' + time + ':00', date: v.date, hour: +time.slice(0, 2), fac: it.fac, kind: it.kind, label: q.label, cust_id: cust.id, name: cust.name, phone: v.phone || cust.phone || '', ctype: cust.ctype || ctype, heads, sessions: it.kind === 'package' ? it.sessions : null,
            band: it.band || null, mins: it.mins || null, list, amount, cost: q.cost || 0, discount: disc, reason: disc ? 'Entered from Excel' : '', status: status === 'void' ? 'void' : 'ok', pay: it.kind === 'visit' ? '-' : pay, by: v.by || me.name, note: v.note || '', member_id: null, booking_id: null, src: 'excel', imported_at: nowTs };
          if (status === 'void') { s.void_reason = 'Cancelled in the Excel import'; s.void_by = me.name; }
          if (disc) s.approved_by = me.name;
          if (it.kind === 'package' || it.kind === 'monthly') {
            const ses = it.kind === 'package' ? it.sessions * heads : null; const used = Math.max(0, Math.round(v.used || 0));
            if (ses && used > ses) throw new Error('Sessions already used (' + used + ') is more than the package (' + ses + ')');
            const m = { id: 'm' + R.rid, cust_id: cust.id, name: cust.name, phone: s.phone, ctype: s.ctype, heads, fac: it.fac, plan: it.kind === 'package' ? 'aer' + it.sessions : 'bb_month', label: it.kind === 'package' ? q.label : '31-day membership', sessions: ses, used: ses ? used : 0, visits: used,
              month: v.date.slice(0, 7), from: v.date, to: LC.memberEnd(v.date), amount, status: 'active', sale_id: s.id, ts: s.ts, by: s.by, src: 'excel' };
            if (status === 'void') m.status = 'void'; else { m.status = memStatus(m); if (m.status === 'expired') { m.forfeited = LC.memberLeft(m) || 0; m.expired_on = LC.addDays(m.to, 1); } }
            s.member_id = m.id; s.month = m.month; put('memberships', m); addMem(m);
          }
          if (it.kind === 'visit') {
            const ms = (memIdx.get(cust.id + '|' + it.fac) || []).map((m) => get('memberships', m.id) || m).filter((m) => m.status !== 'void' && v.date >= m.from && v.date <= m.to).sort((a, b) => (a.from < b.from ? -1 : 1));
            const m = ms.find((x) => !x.sessions || (x.used || 0) < x.sessions) || ms[0];
            if (!m) c.warn(R.r, 'No membership for ' + cust.name + ' (' + LC.FAC[it.fac].name + ') on ' + v.date + '. The check-in is saved without one.');
            else {
              const used = (m.used || 0) + (m.sessions ? heads : 0); const mm = Object.assign({}, m, { used, visits: (m.visits || 0) + 1, last: s.ts > (m.last || '') ? s.ts : m.last }); mm.status = memStatus(mm);
              put('memberships', mm); addMem(mm); s.member_id = m.id; s.note = s.note || (m.sessions ? Math.max(0, m.sessions - used) + ' of ' + m.sessions + ' sessions left' : 'Monthly member');
            }
          }
          if (it.fac === 'turf' && it.kind === 'turf' && v.time) s.note = s.note || 'Time on the turf ' + time + '–' + LC.time(LC.iso(new Date(LC.parse(s.ts).getTime() + it.mins * 60000)));
          put('sales', s); dupe.set(k, s); c.st.add++; return;
        }
        // a sale already in the system
        const d = changed(spec('sales'), old, v, ['date', 'time', 'item', 'name', 'phone', 'ctype', 'heads', 'amount', 'pay', 'no', 'by', 'note', 'status']);
        if (!d.length) { c.st.same++; return; }
        if (d.includes('item')) throw new Error('"What was sold" cannot be changed on a sale that is already in the system. Set its Status to Cancelled and add a new row.');
        if (old.status === 'void' && status === 'void' && d.filter((k) => k !== 'note').length) throw new Error('This sale is cancelled. Set Status to OK first if it should count again.');
        const ch = {};
        if (d.includes('date') || d.includes('time')) { const date = v.date || old.date, time = v.time || LC.time(old.ts); ch.date = date; ch.ts = date + 'T' + time + ':00'; ch.hour = +time.slice(0, 2); }
        if (d.includes('name')) ch.name = v.name || old.name; if (d.includes('phone')) ch.phone = v.phone; if (d.includes('ctype')) ch.ctype = ctype;
        if (d.includes('pay') && old.kind !== 'visit') ch.pay = pay; if (d.includes('no')) ch.no = v.no; if (d.includes('by')) ch.by = v.by || old.by; if (d.includes('note')) ch.note = v.note;
        if (d.includes('heads') && old.kind !== 'visit' && it && it.kind !== 'turf' && it.kind !== 'turf_ext') { const heads = Math.max(1, Math.round(v.heads || 1)); const q = LC.quote({ fac: old.fac, kind: old.kind, sessions: old.sessions, heads, band: old.band, mins: old.mins }); ch.heads = heads; ch.list = q.list; ch.cost = q.cost; }
        else if (d.includes('heads')) ch.heads = Math.max(1, Math.round(v.heads || 1));
        if (d.includes('amount') && old.kind !== 'visit') { ch.amount = Math.round(v.amount || 0); if (old.member_id) { const m = get('memberships', old.member_id); if (m) put('memberships', Object.assign({}, m, { amount: (m.amount || 0) - (old.amount || 0) + ch.amount })); } }
        const list = ch.list != null ? ch.list : old.list || old.amount || 0; const amt = ch.amount != null ? ch.amount : old.amount || 0;
        if (ch.amount != null || ch.list != null) { if (amt > list) ch.list = amt; ch.discount = Math.max(0, (ch.list || list) - amt); }
        if (d.includes('status')) {
          if (status === 'void') { ch.status = 'void'; ch.void_reason = 'Cancelled in the Excel import'; ch.void_by = me.name; const m = old.member_id && get('memberships', old.member_id); if (m && old.kind !== 'visit') put('memberships', Object.assign({}, m, { status: 'void' })); if (m && old.kind === 'visit' && m.sessions) { const mm = Object.assign({}, m, { used: Math.max(0, (m.used || 0) - (old.heads || 1)) }); mm.status = memStatus(Object.assign({}, mm, { status: 'active' })); put('memberships', mm); } }
          else if (status === 'ok') { ch.status = 'ok'; if (old.status === 'pending') ch.approved_by = me.name; const m = old.member_id && get('memberships', old.member_id); if (old.status === 'void' && m && old.kind !== 'visit') { const mm = Object.assign({}, m, { status: 'active' }); mm.status = memStatus(mm); put('memberships', mm); } }
          else if (status === 'pending' && old.status !== 'pending') throw new Error('A sale cannot be sent back for approval from Excel');
        }
        saveEdit('sales', old, ch, c);
      },
      bookings(R, old, c) {
        const v = R.v; const fac = choice(MAP.bFac, v.fac, 'Facility'); if (!fac) throw new Error('Choose the facility');
        const len = pLen(v.len, fac); if (len === undefined) throw new Error('Length: "' + v.len + '" is not clear (e.g. 1½ hours, 2 hours, Half day, Full day)');
        if (fac === 'turf' && len && ![60, 90, 120].includes(len.mins)) throw new Error('Football Turf length must be 1 hour, 1½ hours or 2 hours');
        const pay = choice(MAP.pay, v.pay, 'Payment', 'cash'); const ctype = choice(MAP.ctype, v.ctype, 'Customer type', 'individual');
        const event = fac === 'venue' ? (v.event ? (LC.EVENTS.find((e) => norm(e) === norm(v.event)) || LC.EVENTS.find((e) => norm(e).startsWith(norm(v.event))) || v.event) : 'Other event') : null;
        const place = fac === 'venue' ? choice(placeMap(), v.place, 'Place', 'gardens') : null;
        const statusIn = choice(MAP.bStatus, v.status, 'Status', null);
        const band = fac === 'turf' ? LC.bandFor(v.time || '12:00') : null;
        const quote = (L, agreed) => LC.quote({ fac, band, mins: L.mins, vlen: L.vlen, hours: L.hours, venue: place, event, heads: v.people || 1, agreed });
        const saleFor = (b, amount, date) => ({ id: 's' + (b.id.slice(1)) + 'p', no: nextNo(date), ts: date + 'T' + (date === b.date ? b.time : '12:00') + ':00', date, hour: +(date === b.date ? b.time : '12:00').slice(0, 2), fac, kind: fac, label: b.label, cust_id: b.cust_id, name: b.name, phone: b.phone, ctype: b.ctype, heads: fac === 'venue' ? b.people || 1 : 1, band: b.band, mins: b.mins, venue: b.venue || null, event: b.event || null, list: b.list, amount, cost: b.cost, discount: Math.max(0, b.list - amount), status: 'ok', pay, by: v.by || me.name, booking_id: b.id, note: (fac === 'venue' ? 'Event on ' : 'Booked for ') + LC.niceDate(b.date) + ' ' + b.time, src: 'excel', imported_at: nowTs });
        if (!old) {
          if (!len) throw new Error('Fill in: Length');
          const q = quote(len, v.price); const list = v.price != null ? Math.round(v.price) : q.list;
          if (fac === 'venue' && !list) throw new Error('Type the price agreed for the event');
          const cust = custFor(v.name, v.phone, ctype, 1, R.rid);
          const paid = v.paid != null && v.paid > 0;
          const b = { id: 'b' + R.rid, date: v.date, time: v.time, fac, band, mins: len.mins, venue: place, event, vlen: fac === 'venue' ? len.vlen : null, people: fac === 'venue' ? Math.round(v.people || 0) : null, label: q.label, cust_id: cust.id, name: cust.name, phone: v.phone || cust.phone || '', ctype: cust.ctype || ctype,
            amount: paid ? Math.round(v.paid) : list, list: Math.max(list, paid ? Math.round(v.paid) : 0), cost: q.cost || 0, paid, sale_id: null, status: statusIn || (v.date < today ? 'started' : 'booked'), ts: nowTs, by: v.by || me.name, note: v.note || '', src: 'excel' };
          if (b.fac === 'turf' && b.status === 'booked') { const s0 = LC.parse(b.date + 'T' + b.time + ':00'), e0 = new Date(s0.getTime() + b.mins * 60000); const clash = (D.bookings || []).concat(Array.from(W.values()).filter((w) => w[0] === 'bookings').map((w) => w[1])).find((x) => x.id !== b.id && x.date === b.date && x.status === 'booked' && (x.fac === 'turf' || x.venue === 'turf') && s0 < new Date(LC.parse(x.date + 'T' + x.time + ':00').getTime() + x.mins * 60000) && e0 > LC.parse(x.date + 'T' + x.time + ':00')); if (clash) c.warn(R.r, 'The turf is also booked by ' + clash.name + ' at ' + clash.time + ' on ' + clash.date); }
          if (paid && b.amount < list) c.warn(R.r, 'Paid ' + LC.money(b.amount) + ', less than the price ' + LC.money(list) + ': the difference ' + LC.money(list - b.amount) + ' is recorded as a discount. The system has no deposits: if the rest is still to come, leave "Amount paid" empty and record the payment when it is complete.');
          if (paid) { const s = saleFor(b, b.amount, v.pdate || (v.date <= today ? v.date : today)); b.sale_id = s.id; put('sales', s); }
          put('bookings', b); c.st.add++; return;
        }
        const d = changed(spec('bookings'), old, v, ['date', 'time', 'fac', 'len', 'name', 'phone', 'ctype', 'event', 'place', 'people', 'price', 'paid', 'pay', 'pdate', 'status', 'note']);
        if (!d.length) { c.st.same++; return; }
        if (d.includes('fac')) throw new Error('The facility of a booking cannot be changed. Cancel it and add a new row.');
        const ch = {};
        if (d.includes('date')) ch.date = v.date; if (d.includes('time')) { ch.time = v.time; if (fac === 'turf') ch.band = LC.bandFor(v.time); }
        if (d.includes('name')) ch.name = v.name || old.name; if (d.includes('phone')) ch.phone = v.phone; if (d.includes('ctype')) ch.ctype = ctype; if (d.includes('note')) ch.note = v.note;
        if (d.includes('len') && len) { ch.mins = len.mins; if (fac === 'venue') ch.vlen = len.vlen; }
        if (fac === 'venue') { if (d.includes('event')) ch.event = event; if (d.includes('place')) ch.venue = place; if (d.includes('people')) ch.people = Math.round(v.people || 0); }
        if (d.some((k) => ['len', 'time', 'event', 'place'].includes(k))) ch.label = quote(len || { mins: old.mins, vlen: old.vlen, hours: old.mins / 60 }, old.list).label;
        if (d.includes('price')) { ch.list = Math.round(v.price || 0); if (!old.paid) ch.amount = ch.list; }
        if (d.includes('status')) ch.status = statusIn || 'booked';
        const sale = old.sale_id ? get('sales', old.sale_id) : null;
        if (d.some((k) => ['paid', 'pay', 'pdate'].includes(k))) {
          if (!old.paid && v.paid > 0) { const b2 = Object.assign({}, old, ch); const s = saleFor(b2, Math.round(v.paid), v.pdate || (b2.date <= today ? b2.date : today)); s.id = 's' + fnv(old.id + nowTs); put('sales', s); ch.paid = true; ch.sale_id = s.id; ch.amount = Math.round(v.paid); }
          else if (old.paid && !(v.paid > 0)) throw new Error('This booking is paid. To refund it, cancel its sale on the Sales sheet (receipt ' + ((sale && sale.no) || '') + ').');
          else if (old.paid && sale) { const sc = {}; if (d.includes('paid')) { sc.amount = Math.round(v.paid); sc.discount = Math.max(0, (sale.list || sc.amount) - sc.amount); ch.amount = sc.amount; } if (d.includes('pay')) sc.pay = pay; if (d.includes('pdate') && v.pdate) { sc.date = v.pdate; sc.ts = v.pdate + sale.ts.slice(10); } if (Object.keys(sc).length) put('sales', edited(sale, sc)); }
        }
        saveEdit('bookings', old, ch, c);
      },
      memberships(R, old, c) {
        const v = R.v; const d = changed(spec('memberships'), old, v, ['from', 'to', 'sessions', 'used', 'status']);
        if (!d.length) { c.st.same++; return; }
        const ch = {};
        if (d.includes('from')) ch.from = v.from; if (d.includes('to')) ch.to = v.to;
        if ((ch.from || old.from) > (ch.to || old.to)) throw new Error('The last day is before the first day');
        if (d.includes('sessions')) { if (old.sessions == null) throw new Error('This membership has no sessions (31-day membership)'); ch.sessions = Math.max(1, Math.round(v.sessions || 0)); }
        if (d.includes('used')) ch.used = Math.max(0, Math.round(v.used || 0));
        const nx = Object.assign({}, old, ch);
        if (nx.sessions && nx.used > nx.sessions) throw new Error('Sessions used is more than the sessions');
        if (d.includes('status')) ch.status = choice(MAP.mStatus, v.status, 'Status', 'active');
        else if (old.status !== 'void') { const s2 = memStatus(Object.assign({}, nx, { status: 'active' })); if (s2 !== old.status) ch.status = s2; }
        if (ch.status === 'active' && nx.to < today) ch.status = 'expired';
        saveEdit('memberships', old, ch, c);
      },
      expenses(R, old, c) {
        const v = R.v; const acct = acctCode(v.acct, (a) => a.type === 'expense' && !a.auto);
        if (acct === undefined) throw new Error('Account-expense type: "' + v.acct + '" is not in the chart of accounts');
        const fac = choice(facMap(), v.fac, 'For (facility)', 'general'); const paidFrom = v.paid ? acctCode(v.paid, (a) => a.type === 'asset' || a.type === 'liability') : '1000';
        if (paidFrom === undefined) throw new Error('Paid from: "' + v.paid + '" is not a cash, bank or payable account');
        const status = choice(MAP.xStatus, v.status, 'Status', 'ok');
        const qty = v.qty == null ? 1 : v.qty; if (!(qty > 0)) throw new Error('Quantity must be more than 0');
        if (!old) {
          const unit = v.unit != null ? v.unit : null; if (unit == null || !(unit > 0)) throw new Error('Type the cost of one');
          if (v.date > today) c.warn(R.r, 'Date ' + v.date + ' is in the future');
          const a = LC.acct(acct);
          const e = { id: 'e' + R.rid, ts: v.date + 'T12:00:00', date: v.date, acct, item: a ? a.name : acct, qty, unit, total: Math.round(qty * unit), fac, paid_from: paidFrom || '1000', ref: v.ref || '', by: v.by || me.name, role: me.role, note: v.note || '', src: 'excel', imported_at: nowTs };
          if (status === 'void') e.status = 'void';
          put('expenses', e); c.st.add++; return;
        }
        const d = changed(spec('expenses'), old, v, ['date', 'acct', 'note', 'fac', 'qty', 'unit', 'paid', 'ref', 'by', 'status']);
        if (!d.length) { c.st.same++; return; }
        if (!isDir && old.by !== me.name) throw new Error('Only the director can change an expense entered by ' + old.by);
        const ch = {};
        if (d.includes('date')) ch.date = v.date; if (d.includes('acct')) { ch.acct = acct; ch.item = (LC.acct(acct) || {}).name || acct; }
        if (d.includes('note')) ch.note = v.note; if (d.includes('fac')) ch.fac = fac; if (d.includes('paid')) ch.paid_from = paidFrom || '1000'; if (d.includes('ref')) ch.ref = v.ref; if (d.includes('by')) ch.by = v.by || old.by;
        if (d.includes('qty')) ch.qty = qty; if (d.includes('unit')) { if (!(v.unit > 0)) throw new Error('Type the cost of one'); ch.unit = v.unit; }
        if (ch.qty != null || ch.unit != null) ch.total = Math.round((ch.qty != null ? ch.qty : old.qty) * (ch.unit != null ? ch.unit : old.unit));
        if (d.includes('status')) ch.status = status;
        saveEdit('expenses', old, ch, c);
      },
      journals(R, old, c) {
        const v = R.v; const status = choice(MAP.xStatus, v.status, 'Status', 'ok'); const fac = choice(facMap(), v.fac, 'Facility', 'general');
        const multi = old && ((old.lines || []).filter((l) => l.dr).length !== 1 || (old.lines || []).filter((l) => l.cr).length !== 1);
        const ok = (a) => !a.auto;
        const dr = multi ? null : acctCode(v.dr, ok), cr = multi ? null : acctCode(v.cr, ok);
        if (dr === undefined) throw new Error('Debit account: "' + v.dr + '" is not in the chart of accounts');
        if (cr === undefined) throw new Error('Credit account: "' + v.cr + '" is not in the chart of accounts');
        if (!old) {
          if (dr === cr) throw new Error('Debit and credit must be different accounts');
          if (!(v.amount > 0)) throw new Error('Type the amount');
          const j = { id: 'j' + R.rid, no: v.no || 'JV-' + v.date.slice(2).replace(/-/g, '') + '-X' + R.rid.slice(-3).toUpperCase(), ts: v.date + 'T12:00:00', date: v.date, memo: v.memo, fac, lines: [{ acct: dr, dr: Math.round(v.amount), cr: 0 }, { acct: cr, dr: 0, cr: Math.round(v.amount) }], by: v.by || me.name, status, src: 'excel', imported_at: nowTs };
          put('journals', j); c.st.add++; return;
        }
        const d = changed(spec('journals'), old, v, ['date', 'no', 'memo', 'dr', 'cr', 'amount', 'fac', 'by', 'status']);
        if (!d.length) { c.st.same++; return; }
        if (!isDir && old.by !== me.name) throw new Error('Only the director can change a journal entry made by ' + old.by);
        if (multi && d.some((k) => ['dr', 'cr', 'amount'].includes(k))) throw new Error('This journal has several lines: change its accounts and amounts on the dashboard');
        const ch = {};
        if (d.includes('date')) { ch.date = v.date; ch.ts = v.date + (old.ts || 'T12:00:00').slice(10); } if (d.includes('no')) ch.no = v.no; if (d.includes('memo')) ch.memo = v.memo || old.memo; if (d.includes('fac')) ch.fac = fac; if (d.includes('by')) ch.by = v.by || old.by;
        if (d.some((k) => ['dr', 'cr', 'amount'].includes(k))) { if (dr === cr) throw new Error('Debit and credit must be different accounts'); if (!(v.amount > 0)) throw new Error('Type the amount'); ch.lines = [{ acct: dr, dr: Math.round(v.amount), cr: 0 }, { acct: cr, dr: 0, cr: Math.round(v.amount) }]; }
        if (d.includes('status')) ch.status = status;
        saveEdit('journals', old, ch, c);
      },
    };

    runSheets();
    res.writes = Array.from(W.values());
    const order = ['customers', 'memberships', 'bookings', 'sales', 'expenses', 'journals'];
    res.writes.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
    res.byTable = {}; res.writes.forEach(([t, r]) => { const o = res.byTable[t] || (res.byTable[t] = { add: 0, change: 0 }); if (idx[t] && idx[t].has(r.id)) o.change++; else o.add++; });
    res.total = { add: res.sheets.reduce((a, s) => a + s.add, 0), change: res.sheets.reduce((a, s) => a + s.change, 0), same: res.sheets.reduce((a, s) => a + s.same, 0), bad: res.problems.length, skip: res.sheets.reduce((a, s) => a + s.skip, 0) };
    return res;
  };

  /* Save the plan: a backup first (on the computer), then the writes in batches, then a note in the alerts. */
  LCX.commit = async (plan, onStep) => {
    if (LC.mode === 'server') {
      try { const r = await LC.backend.req('POST', 'api/snapshot', { reason: 'before_import' }); plan.backup = r && r.backup; } catch (e) { if (e.status === 403 || e.status === 401) throw e; }
    }
    const W = plan.writes.slice(); const n = W.length; let done = 0;
    while (W.length) { const part = W.splice(0, 300); const ok = await LC.put(part); if (ok === false) throw new Error('The La Cadie computer could not be reached. ' + done + ' of ' + n + ' saved; the rest wait and are sent when it is back.'); done += part.length; if (onStep) onStep(done, n); }
    const parts = plan.sheets.filter((s) => s.add || s.change).map((s) => s.name + ': ' + (s.add ? s.add + ' new' : '') + (s.add && s.change ? ', ' : '') + (s.change ? s.change + ' corrected' : ''));
    const me = (LC.user && LC.user.name) || 'Director';
    await LC.put([['notes', { id: 'n' + LC.uid(), ts: LC.iso(new Date()), to: 'director', kind: 'import', title: 'Excel import by ' + me + ' · ' + plan.total.add + ' new, ' + plan.total.change + ' corrected', body: parts.join(' · ') + (plan.file ? ' · file ' + plan.file : '') + (plan.backup ? ' · backup ' + plan.backup : ''), read: true }]]);
    return { saved: n };
  };

  LCX._t = { pDate, pTime, pNum, pPhone, pLen, findItem: (v) => findItem(v, items()), items };
})();
