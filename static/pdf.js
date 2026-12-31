/* La Cadie Sports - a small PDF maker that works offline on the phone and the dashboard.
   A4 pages, Helvetica text, lines, boxes and the La Cadie logo (JPEG). */
(function () {
  'use strict';
  const W = 595.28, H = 841.89;
  // Helvetica / Helvetica-Bold widths for characters 32..126 (1000 units per em)
  const HW = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const HB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
  const WIN = { 0x2013: 0x96, 0x2014: 0x97, 0x2022: 0x95, 0x2018: 0x91, 0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2026: 0x85, 0x20ac: 0x80, 0x2192: 0x3e, 0x00d7: 0xd7, 0x2212: 0x2d, 0x00bd: 0xbd };
  const code = (ch) => { const c = ch.charCodeAt(0); if (c < 256) return c; return WIN[c] || 0x3f; };
  const width = (str, size, bold) => { const t = bold ? HB : HW; let w = 0; for (const ch of String(str)) { const c = code(ch); w += c >= 32 && c <= 126 ? t[c - 32] : 556; } return (w * size) / 1000; };
  const lit = (str) => { let o = ''; for (const ch of String(str)) { const c = code(ch); if (c === 40 || c === 41 || c === 92) o += '\\' + String.fromCharCode(c); else if (c < 32 || c > 126) o += '\\' + c.toString(8).padStart(3, '0'); else o += String.fromCharCode(c); } return '(' + o + ')'; };
  const rgb = (c) => (c || [0, 0, 0]).map((v) => (v / 255).toFixed(3)).join(' ');
  const hex = (h) => { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
  const enc = (s) => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; };
  function jpegSize(b) { let i = 2; while (i < b.length) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; const len = (b[i + 2] << 8) + b[i + 3]; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: (b[i + 5] << 8) + b[i + 6], w: (b[i + 7] << 8) + b[i + 8] }; i += 2 + len; } return { w: 1, h: 1 }; }

  function Doc() {
    const pages = []; let cur = null; const images = {};
    const d = {
      W, H, width, hex,
      page() { cur = []; pages.push(cur); return d; },
      text(x, y, str, o) { o = o || {}; const size = o.size || 10; let tx = x; const w = width(str, size, o.bold); if (o.align === 'right') tx = x - w; else if (o.align === 'center') tx = x - w / 2; cur.push(`BT /${o.bold ? 'F2' : 'F1'} ${size} Tf ${rgb(o.color)} rg ${tx.toFixed(2)} ${(H - y).toFixed(2)} Td ${lit(str)} Tj ET`); return w; },
      rect(x, y, w, h, o) { o = o || {}; let s = ''; if (o.fill) s += rgb(o.fill) + ' rg '; if (o.stroke) s += rgb(o.stroke) + ' RG ' + (o.lw || 0.8) + ' w '; s += `${x.toFixed(2)} ${(H - y - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ` + (o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S'); cur.push(s); },
      line(x1, y1, x2, y2, o) { o = o || {}; cur.push(`${rgb(o.color || [200, 205, 215])} RG ${o.lw || 0.6} w ${o.dash ? '[2 2] 0 d ' : ''}${x1.toFixed(2)} ${(H - y1).toFixed(2)} m ${x2.toFixed(2)} ${(H - y2).toFixed(2)} l S${o.dash ? ' [] 0 d' : ''}`); },
      /* v3.3: rounded boxes, circles and arcs for the invoice infographic (x, y measured from the top left) */
      rrect(x, y, w, h, r, o) {
        o = o || {}; r = Math.max(0, Math.min(r || 0, w / 2, h / 2)); const k = 0.5523 * r; const Y = (v) => (H - v).toFixed(2); const X = (v) => v.toFixed(2);
        let s = ''; if (o.fill) s += rgb(o.fill) + ' rg '; if (o.stroke) s += rgb(o.stroke) + ' RG ' + (o.lw || 0.8) + ' w ';
        s += `${X(x + r)} ${Y(y)} m ${X(x + w - r)} ${Y(y)} l ${X(x + w - r + k)} ${Y(y)} ${X(x + w)} ${Y(y + r - k)} ${X(x + w)} ${Y(y + r)} c ${X(x + w)} ${Y(y + h - r)} l ${X(x + w)} ${Y(y + h - r + k)} ${X(x + w - r + k)} ${Y(y + h)} ${X(x + w - r)} ${Y(y + h)} c ${X(x + r)} ${Y(y + h)} l ${X(x + r - k)} ${Y(y + h)} ${X(x)} ${Y(y + h - r + k)} ${X(x)} ${Y(y + h - r)} c ${X(x)} ${Y(y + r)} l ${X(x)} ${Y(y + r - k)} ${X(x + r - k)} ${Y(y)} ${X(x + r)} ${Y(y)} c h `;
        s += o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S'; cur.push(s);
      },
      circle(cx, cy, r, o) { d.rrect(cx - r, cy - r, 2 * r, 2 * r, r, o); },
      arc(cx, cy, r, a0, a1, o) { // a stroked arc, angles in radians clockwise from 3 o'clock
        o = o || {}; if (a1 - a0 < 0.001) return; const P = (a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)]; const Y = (v) => (H - v).toFixed(2); const X = (v) => v.toFixed(2);
        const n = Math.ceil((a1 - a0) / (Math.PI / 2)); const step = (a1 - a0) / n; let [x0, y0] = P(a0); let s = `q 1 J ${rgb(o.color)} RG ${o.lw || 6} w ${X(x0)} ${Y(y0)} m `;
        for (let i = 0; i < n; i++) { const a = a0 + i * step, b = a + step; const kk = (4 / 3) * Math.tan(step / 4) * r; const [x3, y3] = P(b); const c1 = [x0 - kk * Math.sin(a), y0 + kk * Math.cos(a)], c2 = [x3 + kk * Math.sin(b), y3 - kk * Math.cos(b)]; s += `${X(c1[0])} ${Y(c1[1])} ${X(c2[0])} ${Y(c2[1])} ${X(x3)} ${Y(y3)} c `; x0 = x3; y0 = y3; }
        cur.push(s + 'S Q');
      },
      addJpeg(id, bytes) { const s = jpegSize(bytes); images[id] = { bytes, w: s.w, h: s.h }; return s; },
      image(id, x, y, w, h) { if (!images[id]) return; cur.push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${(H - y - h).toFixed(2)} cm /${id} Do Q`); },
      wrap(str, size, maxW, bold) { const words = String(str).split(/\s+/); const lines = []; let line = ''; words.forEach((wd) => { const t = line ? line + ' ' + wd : wd; if (width(t, size, bold) > maxW && line) { lines.push(line); line = wd; } else line = t; }); if (line) lines.push(line); return lines; },
      blob() {
        const objs = []; const add = (body) => { objs.push(body); return objs.length; };
        const cat = add(null), pagesId = add(null), f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'), f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
        const imgRefs = {}; Object.keys(images).forEach((k) => { const im = images[k]; imgRefs[k] = add({ head: `<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>`, bin: im.bytes }); });
        const xo = Object.keys(imgRefs).map((k) => `/${k} ${imgRefs[k]} 0 R`).join(' ');
        const kids = pages.map((ops) => { const c = ops.join('\n'); const cid = add({ head: `<< /Length ${c.length} >>`, bin: enc(c) }); return add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> /XObject << ${xo} >> >> /Contents ${cid} 0 R >>`); });
        objs[cat - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
        objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map((k) => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
        const parts = [enc('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')]; let off = parts[0].length; const xref = [];
        objs.forEach((o, i) => {
          xref.push(off); let chunk;
          if (typeof o === 'string') chunk = [enc(`${i + 1} 0 obj\n${o}\nendobj\n`)];
          else chunk = [enc(`${i + 1} 0 obj\n${o.head}\nstream\n`), o.bin, enc('\nendstream\nendobj\n')];
          chunk.forEach((c) => { parts.push(c); off += c.length; });
        });
        let x = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + xref.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('');
        x += `trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R >>\nstartxref\n${off}\n%%EOF`;
        parts.push(enc(x));
        return new Blob(parts, { type: 'application/pdf' });
      },
    };
    return d;
  }

  const NAVY = [11, 31, 75], TEAL = [45, 122, 115], INK = [20, 28, 45], MUTED = [70, 82, 100], LINE = [210, 216, 226], LIME = [138, 197, 37];
  let logoBytes = null;
  async function logo() {
    if (logoBytes) return logoBytes;
    try { const r = await fetch('img/logo.jpg'); logoBytes = new Uint8Array(await r.arrayBuffer()); } catch (e) { logoBytes = null; }
    return logoBytes;
  }

  /* A report built from blocks:
     {h:'Heading'} {p:'text'} {stats:[[label,value,highlight]]} {band:{title, value, color}}
     {table:{cols:[{t, w, a}], rows:[[...]], foot:[...]}} {kv:[[label, value, bold]]} {gap:8} */
  async function report(spec) {
    const d = Doc(); const lb = await logo(); if (lb) d.addJpeg('Logo', lb);
    const M = 40, CW = W - 2 * M; let y = 0; let pageNo = 0;
    const footer = () => { d.line(M, H - 34, W - M, H - 34, { color: LINE }); d.text(M, H - 22, spec.footer || 'La Cadie Sports & Leisure Park · Kitende - Makandwa', { size: 8, color: MUTED }); d.text(W - M, H - 22, 'Page ' + pageNo, { size: 8, color: MUTED, align: 'right' }); };
    const newPage = (first) => {
      if (pageNo) footer(); d.page(); pageNo++; y = 36;
      if (first && lb) { const s = jpegSize(lb); const lw = 190, lh = (lw * s.h) / s.w; d.image('Logo', (W - lw) / 2, y, lw, lh); y += lh + 24; }
      else if (lb) { const s = jpegSize(lb); const lw = 90, lh = (lw * s.h) / s.w; d.image('Logo', M, y - 4, lw, lh); d.text(W - M, y + 10, spec.title, { size: 10, bold: true, color: NAVY, align: 'right' }); y += lh + 8; d.line(M, y, W - M, y, { color: LINE }); y += 14; }
      if (first) {
        d.text(W / 2, y, spec.title, { size: 18, bold: true, color: NAVY, align: 'center' }); y += 18;
        if (spec.subtitle) { d.text(W / 2, y, spec.subtitle, { size: 11, color: INK, align: 'center' }); y += 14; }
        if (spec.meta) { d.text(W / 2, y, spec.meta, { size: 8.5, color: MUTED, align: 'center' }); y += 10; }
        y += 6; d.line(M, y, W - M, y, { color: NAVY, lw: 1.2, dash: true }); y += 16;
      }
    };
    const need = (h) => { if (y + h > H - 50) newPage(false); };
    newPage(true);
    (spec.blocks || []).forEach((b) => {
      if (b.gap) { y += b.gap; return; }
      if (b.h) { need(30); y += 6; d.text(M, y, b.h, { size: 12, bold: true, color: NAVY }); y += 6; d.line(M, y, W - M, y, { color: NAVY, lw: 0.8 }); y += 14; return; }
      if (b.p) { d.wrap(b.p, b.size || 9.5, CW, b.bold).forEach((ln) => { need(14); d.text(M, y, ln, { size: b.size || 9.5, color: b.muted ? MUTED : INK, bold: b.bold }); y += (b.size || 9.5) + 4; }); y += 2; return; }
      if (b.stats) {
        need(58); const n = b.stats.length, g = 8, bw = (CW - g * (n - 1)) / n;
        b.stats.forEach(([l, v, hi], i) => { const x = M + i * (bw + g); d.rect(x, y, bw, 48, { fill: hi ? NAVY : [240, 244, 249] }); d.text(x + 10, y + 16, l.toUpperCase(), { size: 7.5, bold: true, color: hi ? [201, 226, 74] : MUTED }); d.text(x + 10, y + 36, v, { size: v.length > 16 ? 11 : 14, bold: true, color: hi ? [255, 255, 255] : INK }); });
        y += 60; return;
      }
      if (b.band) { need(40); const c = b.band.color ? hex(b.band.color) : TEAL; d.rect(M, y, CW, 24, { fill: c }); d.text(M + 10, y + 16, b.band.title, { size: 11.5, bold: true, color: [255, 255, 255] }); if (b.band.value) d.text(W - M - 10, y + 16, b.band.value, { size: 11.5, bold: true, color: [255, 255, 255], align: 'right' }); y += 32; return; }
      if (b.kv) {
        b.kv.forEach(([l, v, bold, line]) => { need(16); if (line) { d.line(M, y - 9, W - M, y - 9, { color: NAVY, lw: 0.8 }); } d.text(M + 4, y, l, { size: bold ? 10.5 : 9.5, bold, color: INK }); d.text(W - M - 4, y, v, { size: bold ? 10.5 : 9.5, bold, color: bold ? NAVY : INK, align: 'right' }); y += bold ? 17 : 15; });
        y += 4; return;
      }
      if (b.table) {
        const t = b.table; const tw = t.cols.reduce((a, c) => a + c.w, 0); const sc = CW / tw; const xs = []; let x0 = M; t.cols.forEach((c) => { xs.push(x0); x0 += c.w * sc; });
        const head = () => { need(20); d.rect(M, y - 11, CW, 16, { fill: [236, 241, 247] }); t.cols.forEach((c, i) => d.text(c.a === 'r' ? xs[i] + c.w * sc - 4 : xs[i] + 4, y, c.t, { size: 8, bold: true, color: MUTED, align: c.a === 'r' ? 'right' : 'left' })); y += 16; };
        head();
        (t.rows.length ? t.rows : [['(none)']]).forEach((r) => {
          const cellLines = r.map((v, i) => (t.cols[i] && t.cols[i].a !== 'r' ? d.wrap(v == null ? '' : v, 9, t.cols[i].w * sc - 8) : [v == null ? '' : String(v)]));
          const hgt = Math.max(...cellLines.map((l) => l.length)) * 11 + 4;
          if (y + hgt > H - 50) { newPage(false); head(); }
          cellLines.forEach((ls, i) => ls.forEach((ln, k) => d.text(t.cols[i] && t.cols[i].a === 'r' ? xs[i] + t.cols[i].w * sc - 4 : xs[i] + 4, y + k * 11, ln, { size: 9, color: INK, align: t.cols[i] && t.cols[i].a === 'r' ? 'right' : 'left' })));
          y += hgt; d.line(M, y - 10, W - M, y - 10, { color: LINE, lw: 0.4 });
        });
        if (t.foot) { need(18); t.foot.forEach((v, i) => { if (v !== '' && v != null) d.text(t.cols[i].a === 'r' ? xs[i] + t.cols[i].w * sc - 4 : xs[i] + 4, y, String(v), { size: 9.5, bold: true, color: NAVY, align: t.cols[i].a === 'r' ? 'right' : 'left' }); }); y += 16; }
        y += 6; return;
      }
    });
    if (spec.sign) { need(60); y += 20; d.line(M, y, M + 180, y, { color: MUTED }); d.line(W - M - 180, y, W - M, y, { color: MUTED }); y += 12; d.text(M, y, spec.sign[0], { size: 8.5, color: MUTED }); d.text(W - M - 180, y, spec.sign[1], { size: 8.5, color: MUTED }); }
    footer();
    return d.blob();
  }

  /* End-of-day report, laid out like a long receipt. R comes from LC.dayReport.
     It shows CASH AT HAND (money in - expenses) so the director can check the money handed over. */
  function daySpec(R, who) {
    const money = (n) => 'UGX ' + Math.round(n || 0).toLocaleString('en-US');
    const num = (n) => Math.round(n || 0).toLocaleString('en-US');
    const blocks = [{ stats: [['Money in', money(R.rev)], ["Today's cash at hand", money(R.cash)], ['Cash at hand incl. previous', money(R.handTotal), true]] }];
    const COLORS = { aerobics: '#257de0', basketball: '#e8601f', turf: '#00977b', venue: '#6a4ce2' };
    R.facs.filter((f) => f.active).forEach((f) => {
      blocks.push({ band: { title: f.name + ' · ' + f.people + (f.fac === 'turf' ? ' slots' : ' people'), value: money(f.rev), color: COLORS[f.fac] } });
      const rows = [];
      f.teams.forEach((t) => rows.push([t.name, (window.LC && LC.CTYPES[t.ctype]) || 'Team', t.heads > 1 ? t.heads : '', t.items.join(', '), num(t.amount)]));
      f.individuals.forEach((t) => rows.push([t.name, 'Individual', t.heads > 1 ? t.heads : '', t.items.join(', '), num(t.amount)]));
      if (rows.length) blocks.push({ table: { cols: [{ t: 'Team / name', w: 150 }, { t: 'Type', w: 62 }, { t: 'People', w: 40, a: 'r' }, { t: 'Paid for', w: 150 }, { t: 'UGX', w: 70, a: 'r' }], rows, foot: ['Total', '', '', '', num(f.rev)] } });
      if (f.members.length) blocks.push({ p: 'Members who came (already paid): ' + f.members.map((m) => m.name + (m.heads > 1 ? ' ×' + m.heads : '')).join(', '), size: 8.5, muted: true });
      const kv = [];
      f.expenses.forEach((e) => kv.push(['Expense: ' + e.item + (e.qty > 1 ? ' (' + e.qty + ' × ' + num(e.unit) + ')' : ''), '−' + num(e.total)]));
      kv.push(['Cash at hand for ' + f.name, money(f.cash), true]);
      blocks.push({ kv });
    });
    if (!R.facs.some((f) => f.active)) blocks.push({ p: 'No payments or expenses were recorded on this day.' });
    if ((R.part || []).length) { blocks.push({ h: 'Part payments today (balance still owed)' }); blocks.push({ table: { cols: [{ t: 'Name', w: 140 }, { t: 'For', w: 170 }, { t: 'Price', w: 70, a: 'r' }, { t: 'Paid', w: 70, a: 'r' }, { t: 'Owes', w: 70, a: 'r' }], rows: R.part.map((p) => [p.name, p.label, num(p.due), num(p.paid), num(p.owes)]), foot: ['Total', '', '', num(R.part.reduce((a, p) => a + p.paid, 0)), num(R.part.reduce((a, p) => a + p.owes, 0))] } }); }
    if ((R.collected || []).length) { blocks.push({ h: 'Balances collected today' }); blocks.push({ table: { cols: [{ t: 'Name', w: 160 }, { t: 'What it was for', w: 260 }, { t: 'UGX', w: 90, a: 'r' }], rows: R.collected.map((p) => [p.name, p.label, num(p.amount)]), foot: ['Total', '', num(R.collected.reduce((a, p) => a + p.amount, 0))] } }); }
    if (R.general.length) { blocks.push({ h: 'Whole facility expenses' }); blocks.push({ table: { cols: [{ t: 'Expense type', w: 200 }, { t: 'Details', w: 150 }, { t: 'Qty × cost', w: 90, a: 'r' }, { t: 'UGX', w: 80, a: 'r' }], rows: R.general.map((e) => [e.item, e.note || '', e.qty + ' × ' + num(e.unit), num(e.total)]), foot: ['Total', '', '', num(R.genExp)] } }); }
    blocks.push({ h: 'Summary of the day' });
    const sum = [['Money in (' + R.payments + ' payments, ' + R.people + ' people)', money(R.rev)]];
    if (R.otherIn) sum.push(['  of which not cash (went straight to the bank)', '−' + money(R.otherIn)]);
    sum.push(['Expenses paid from the cash (all facilities)', '−' + money(R.exp)], ["TODAY'S CASH AT HAND (this day only)", money(R.cash), true, true]);
    blocks.push({ kv: sum });
    blocks.push({ h: 'Cash at hand with the previous days' });
    const kv2 = [["Today's cash at hand", money(R.cash)], ['Brought forward: previous days, not yet banked', '+' + money(R.handBf)]];
    (R.deposits || []).forEach((d) => kv2.push(['Banked ' + (d.slip ? '(deposit slip ' + d.slip + ')' : '(no slip number)') + ' by ' + (d.by || ''), '−' + money(d.amount)]));
    if (R.handOther) kv2.push(['Other cash adjustments by the director / accountant', (R.handOther > 0 ? '+' : '−') + money(Math.abs(R.handOther))]);
    kv2.push(['CASH AT HAND INCLUDING PREVIOUS DAYS', money(R.handTotal), true, true]);
    blocks.push({ kv: kv2 });
    blocks.push({ p: "Today's cash at hand = cash taken today less the expenses paid from it. Cash at hand including previous days is what the attendant should be holding now: the director counts it and confirms it is the same money. It goes down only when money is banked. Cash at bank after today: " + money(R.bank) + ' · available cash (at hand + at bank): ' + money(R.avail) + '.', size: 8.5, muted: true });
    const pays = Object.keys(R.byPay).map((k) => [((window.LC && LC.PAY[k]) || k), money(R.byPay[k])]);
    if (pays.length) { blocks.push({ h: 'Money received by' }); blocks.push({ kv: pays }); }
    if (R.pending) blocks.push({ p: R.pending + ' discount(s) are still waiting for the director (' + money(R.pendingAmt) + ').', muted: true });
    const d = (window.LC ? LC.niceDate(R.date) : R.date);
    return { title: 'End of day report', subtitle: d + ' · Football Turf · Basketball Court · Aerobics Classes · Events & Venue Hire', meta: 'Prepared by ' + (who || 'Attendant') + ' on ' + new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }), blocks, sign: ['Attendant signature', 'Director signature'] };
  }
  const dayReport = (R, who) => report(daySpec(R, who));

  /* The same report blocks drawn as HTML for the screen. */
  function html(spec) {
    const e = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let h = `<div class="rep-doc"><img src="img/logo.png" alt="La Cadie" class="rep-logo"><h2>${e(spec.title)}</h2>${spec.subtitle ? `<p class="rep-sub">${e(spec.subtitle)}</p>` : ''}${spec.meta ? `<p class="rep-meta">${e(spec.meta)}</p>` : ''}<hr>`;
    (spec.blocks || []).forEach((b) => {
      if (b.h) h += `<h3>${e(b.h)}</h3>`;
      else if (b.p) h += `<p class="${b.muted ? 'muted' : ''}">${e(b.p)}</p>`;
      else if (b.stats) h += `<div class="rep-stats">${b.stats.map(([l, v, hi]) => `<div class="${hi ? 'hi' : ''}"><span>${e(l)}</span><b>${e(v)}</b></div>`).join('')}</div>`;
      else if (b.band) h += `<div class="rep-band" style="background:${b.band.color || '#2d7a73'}"><b>${e(b.band.title)}</b><b>${e(b.band.value || '')}</b></div>`;
      else if (b.kv) h += `<table class="rep-kv">${b.kv.map(([l, v, bold, line]) => `<tr class="${bold ? 'b' : ''}${line ? ' line' : ''}"><td>${e(l)}</td><td>${e(v)}</td></tr>`).join('')}</table>`;
      else if (b.table) { const t = b.table; h += `<div class="tbl-wrap"><table class="t rep-t"><thead><tr>${t.cols.map((c) => `<th class="${c.a === 'r' ? 'r' : ''}">${e(c.t)}</th>`).join('')}</tr></thead><tbody>${(t.rows.length ? t.rows : [['(none)']]).map((r) => `<tr>${t.cols.map((c, i) => `<td class="${c.a === 'r' ? 'r' : ''}">${e(r[i])}</td>`).join('')}</tr>`).join('')}</tbody>${t.foot ? `<tfoot><tr>${t.foot.map((v, i) => `<td class="${t.cols[i].a === 'r' ? 'r' : ''}">${e(v)}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`; }
    });
    return h + '</div>';
  }
  /* Tables of a report as CSV rows (for Excel). */
  function csvRows(spec) {
    const out = [[spec.title], [spec.subtitle || ''], []];
    (spec.blocks || []).forEach((b) => {
      if (b.h) out.push([], [b.h]);
      else if (b.band) out.push([b.band.title, b.band.value || '']);
      else if (b.stats) b.stats.forEach(([l, v]) => out.push([l, v]));
      else if (b.kv) b.kv.forEach(([l, v]) => out.push([l, v]));
      else if (b.table) { out.push(b.table.cols.map((c) => c.t)); b.table.rows.forEach((r) => out.push(r)); if (b.table.foot) out.push(b.table.foot); out.push([]); }
      else if (b.p) out.push([b.p]);
    });
    return out;
  }

  window.LCPDF = { Doc, report, dayReport, daySpec, html, csvRows, width, logo, jpegSize };
})();
