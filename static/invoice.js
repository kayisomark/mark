/* La Cadie Sports - invoices for teams that pay by the month (v3.3).
   An invoice covers 31 days from the team's start date, whether they play or not. Teams may pay in parts:
   every payment is a sale (kind 'invoice', inv_id) so it counts in the till cash and the reports; the invoice
   shows what was paid and what is still owed. The director makes the next month's invoice with one click. */
(function () {
  'use strict';
  const I = (window.LCINV = {});
  const COL = { aerobics: '#257de0', basketball: '#f47230', turf: '#00b894', venue: '#6a4ce2' };
  const longDate = (d) => (d ? LC.parse(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '—');
  const shortDate = (d) => (d ? LC.parse(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
  I.longDate = longDate; I.shortDate = shortDate;
  I.DEFAULT_PAY = 'Pay at the La Cadie office (cash) and ask for a receipt.\nBank: Stanbic Bank · La Cadie Sports and Leisure Park\nMobile money: ask the office for the number\nPlease quote the invoice number when you pay.';
  I.payText = () => (LC.settings().invoice_pay || I.DEFAULT_PAY);
  I.TITLES = { turf: 'Football Turf · monthly team membership', basketball: 'Basketball Court · monthly team membership', aerobics: 'Aerobics Classes · monthly group membership', venue: 'Events & Venue Hire' };

  I.totals = (inv, sales) => LC.invTotals(inv, sales);
  I.period = (inv, day) => {
    day = day || LC.today(); const all = Math.max(1, LC.dayDiff(inv.from, inv.to) + 1);
    if (day < inv.from) return { all, state: 'upcoming', day: 0, left: all, toStart: LC.dayDiff(day, inv.from), text: 'Starts in ' + LC.dayDiff(day, inv.from) + ' day' + (LC.dayDiff(day, inv.from) === 1 ? '' : 's') };
    if (day > inv.to) return { all, state: 'ended', day: all, left: 0, text: 'Period ended ' + shortDate(inv.to) };
    const d = LC.dayDiff(inv.from, day) + 1; const left = LC.dayDiff(day, inv.to);
    return { all, state: 'running', day: d, left, text: 'Day ' + d + ' of ' + all + ' · ' + (left ? left + ' day' + (left === 1 ? '' : 's') + ' left' : 'last day today') };
  };
  I.status = (inv, T) => { T = T || I.totals(inv); if (inv.status === 'void') return 'void'; if (T.total > 0 && T.balance <= 0) return 'paid'; if (T.paid > 0) return 'part'; return 'unpaid'; };
  I.STATUS = { paid: ['PAID IN FULL', '#0f8a3c'], part: ['PART PAID', '#c98a00'], unpaid: ['NOT YET PAID', '#c62828'], void: ['CANCELLED', '#6b7a90'] };
  I.overdue = (inv, T) => { T = T || I.totals(inv); return inv.status !== 'void' && T.balance > 0 && LC.today() > (inv.due_date || inv.from); };
  /* other unpaid things on the same customer's account (older invoices, part payments) */
  I.others = (inv, data) => (data.debts || LC.computeDebts(data)).filter((d) => d.cust_id === inv.cust_id && !(d.src === 'invoice' && d.ref === inv.id));
  I.nextNo = (data) => { const y = LC.today().slice(0, 4); let mx = 0; (data.invoices || []).forEach((i) => { const m = String(i.no || '').match(/^INV-(\d{4})-(\d+)$/); if (m && m[1] === y) mx = Math.max(mx, +m[2]); }); return 'INV-' + y + '-' + String(mx + 1).padStart(3, '0'); };
  I.monthWord = (inv) => { const a = LC.parse(inv.from), b = LC.parse(inv.to); const f = (d) => d.toLocaleString('en-GB', { month: 'short' }); return a.getMonth() === b.getMonth() ? f(a) + ' ' + a.getFullYear() : f(a) + '–' + f(b) + ' ' + b.getFullYear(); };
  /* A new invoice ready to edit (blank, or the next 31 days after `prev`). */
  const stripMonth = (t) => String(t || '').replace(/\s*\([A-Z][a-z]{2}(?:–[A-Z][a-z]{2})? \d{4}\)\s*$/, '');
  I.draft = (data, o) => {
    o = o || {}; const prev = o.prev; const t = LC.today(); const fac = (prev && prev.fac) || o.fac || 'turf'; const from = prev ? LC.addDays(prev.to, 1) : o.from || t;
    const inv = { id: 'i' + LC.uid(), no: I.nextNo(data), date: t, fac, title: (prev && prev.title) || I.TITLES[fac], from, to: LC.memberEnd(from), due_date: from,
      cust_id: prev ? prev.cust_id : o.cust_id || null, name: prev ? prev.name : o.name || '', phone: prev ? prev.phone : o.phone || '', contact: prev ? prev.contact || '' : o.contact || '', ctype: prev ? prev.ctype : o.ctype || 'club', heads: prev ? prev.heads : o.heads || 15,
      schedule: prev ? prev.schedule || '' : '', mins: prev ? prev.mins || 120 : 120, member: prev ? prev.member !== false : fac !== 'venue',
      discount: prev ? prev.discount || 0 : 0, notes: prev ? prev.notes || '' : '', prev_id: prev ? prev.id : null, status: 'open' };
    const mw = I.monthWord(inv);
    inv.lines = prev && (prev.lines || []).length ? prev.lines.map((l, k) => ({ desc: k === 0 ? stripMonth(l.desc) + ' (' + mw + ')' : l.desc, qty: l.qty, unit: l.unit }))
      : [{ desc: (fac === 'turf' ? 'Turf use for 31 days' : fac === 'venue' ? 'Venue hire' : 'Membership for 31 days') + ' (' + mw + ')', qty: 1, unit: 0 }];
    return inv;
  };
  I.stripMonth = stripMonth;

  /* ---------------- WhatsApp message ---------------- */
  I.text = (inv, data) => {
    const T = I.totals(inv, data.sales); const c = (data.customers || []).find((x) => x.id === inv.cust_id); const others = I.others(inv, data); const owed = LC.sum(others, 'open');
    const L = ['*LA CADIE SPORTS & LEISURE PARK*', '*Invoice ' + inv.no + '* · ' + inv.name + (c && c.cno ? ' (' + LC.cardNo(c) + ')' : ''), inv.title, 'Period: ' + longDate(inv.from) + ' – ' + longDate(inv.to) + ' (' + I.period(inv).all + ' days)', '',
      'Total: ' + LC.money(T.total)];
    if (T.paid) L.push('Paid: ' + LC.money(T.paid));
    L.push(T.balance ? '*Balance due: ' + LC.money(T.balance) + '* by ' + longDate(inv.due_date || inv.from) : '*Paid in full. Thank you!*');
    if (owed) L.push('Other unpaid balances: ' + LC.money(owed), '*Total owed on your account: ' + LC.money(owed + T.balance) + '*');
    L.push('', 'Your 31 days run from the start date, whether you play or not.', 'The invoice PDF is attached. Thank you!');
    return L.join('\n');
  };

  /* ---------------- on-screen invoice (same layout as the PDF) ---------------- */
  I.html = (inv, data) => {
    const E = LC.esc, N = LC.num; const T = I.totals(inv, data.sales); const st = I.status(inv, T); const P = I.period(inv); const c = (data.customers || []).find((x) => x.id === inv.cust_id) || {};
    const col = COL[inv.fac] || '#2d7a73'; const pct = T.total ? Math.min(1, T.paid / T.total) : 0; const others = I.others(inv, data); const owed = LC.sum(others, 'open');
    const segs = []; for (let k = 1; k <= P.all; k++) segs.push(`<i class="${k < P.day || (P.state === 'ended') ? 'done' : k === P.day && P.state === 'running' ? 'now' : ''}"></i>`);
    const R = 46, C = 2 * Math.PI * R;
    return `<div class="inv-doc" style="--fc:${col}">
      <div class="inv-top"><img src="img/logo.png" alt="La Cadie" class="inv-logo"><div class="inv-tt"><h2>INVOICE</h2><p>No. <b>${E(inv.no)}</b></p><span class="inv-st" style="background:${I.STATUS[st][1]}">${I.STATUS[st][0]}</span>${I.overdue(inv, T) ? '<span class="inv-st" style="background:#c62828;margin-left:6px">OVERDUE</span>' : ''}</div></div>
      <div class="inv-band"><div><span>Invoice date</span><b>${shortDate(inv.date)}</b></div><div><span>Period (31 days)</span><b>${shortDate(inv.from)} – ${shortDate(inv.to)}</b></div><div><span>Pay by</span><b>${shortDate(inv.due_date || inv.from)}</b></div><div><span>Card number</span><b>${E(LC.cardNo(c) || '—')}</b></div></div>
      <div class="inv-two"><div class="inv-box"><span class="inv-k">Billed to</span><b class="inv-name">${E(inv.name)}</b>${inv.contact ? `<div>${E(inv.contact)}</div>` : ''}<div>${E(inv.phone || '')}</div><div class="inv-mut">${E(LC.CTYPES[inv.ctype] || 'Team')}${inv.heads > 1 ? ' · ' + inv.heads + ' players' : ''}</div></div>
        <div class="inv-box fac"><span class="inv-k">Facility</span><b>${E(LC.FAC[inv.fac] ? LC.FAC[inv.fac].name : '')}</b><div>${E(inv.title || '')}</div>${inv.schedule ? `<div>Plays: ${E(inv.schedule)}</div>` : ''}${inv.mins ? `<div class="inv-mut">${LC.durLabel(+inv.mins)} on the turf each time they come</div>` : ''}</div></div>
      <div class="inv-time"><div class="inv-k">Your 31 days</div><div class="inv-segs">${segs.join('')}</div><div class="inv-tl"><span>${shortDate(inv.from)}</span><b>${E(P.text)}</b><span>${shortDate(inv.to)}</span></div></div>
      <table class="inv-t"><thead><tr><th>Description</th><th class="r">Qty</th><th class="r">Unit price</th><th class="r">Amount (UGX)</th></tr></thead><tbody>${(inv.lines || []).map((l) => `<tr><td>${E(l.desc)}</td><td class="r">${E(l.qty)}</td><td class="r">${N(l.unit)}</td><td class="r">${N((+l.qty || 0) * (+l.unit || 0))}</td></tr>`).join('')}</tbody></table>
      <div class="inv-sum"><div class="inv-ring"><svg viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="Share paid"><circle cx="60" cy="60" r="${R}" fill="none" stroke="#e3e8f0" stroke-width="16"/><circle cx="60" cy="60" r="${R}" fill="none" stroke="${pct >= 1 ? '#0f8a3c' : col}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${(pct * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 60 60)"/><text x="60" y="62" text-anchor="middle" font-size="22" font-weight="700" fill="#0b1f4b">${Math.round(pct * 100)}%</text><text x="60" y="80" text-anchor="middle" font-size="11" fill="#4d5d75">paid</text></svg>
          <div><p><i style="background:${pct >= 1 ? '#0f8a3c' : col}"></i>Paid <b>${N(T.paid)}</b></p><p><i style="background:#e3e8f0"></i>Balance <b>${N(T.balance)}</b></p></div></div>
        <div class="inv-tot"><div><span>Subtotal</span><b>${N(T.sub)}</b></div>${T.disc ? `<div><span>Discount</span><b>−${N(T.disc)}</b></div>` : ''}<div class="t"><span>Total</span><b>${N(T.total)}</b></div><div class="g"><span>Paid so far</span><b>${N(T.paid)}</b></div>
          <div class="due ${T.balance ? '' : 'ok'}"><span>${T.balance ? 'Balance due' : 'Paid in full'}</span><b>UGX ${N(T.balance)}</b></div></div></div>
      <div class="inv-k" style="margin-top:14px">Payments received</div>
      ${T.pays.length ? `<table class="inv-t sm"><thead><tr><th>Date</th><th>Received by</th><th>How</th><th class="r">UGX</th></tr></thead><tbody>${T.pays.map((s) => `<tr><td>${shortDate(s.date)}</td><td>${E(s.by || '')}</td><td>${E(LC.PAY[s.pay] || s.pay || '')}${s.ref ? ' · ' + E(s.ref) : ''}</td><td class="r">${N(s.amount)}</td></tr>`).join('')}</tbody></table>` : '<p class="inv-mut">No payment yet.</p>'}
      ${owed ? `<div class="inv-warn"><b>Also unpaid on your account</b>${others.map((d) => `<div><span>${E(LC.debtText(d))}</span><b>${N(d.open)}</b></div>`).join('')}<div class="t"><span>TOTAL OWED ON YOUR ACCOUNT</span><b>UGX ${N(owed + T.balance)}</b></div></div>` : ''}
      <div class="inv-pay"><b>How to pay</b>${E(I.payText()).split('\n').map((x) => `<div>${x}</div>`).join('')}</div>
      ${inv.notes ? `<p class="inv-note">${E(inv.notes)}</p>` : ''}
      <p class="inv-terms">Your 31 days run from the start date shown, whether the team plays or not. Part payments are welcome; the balance is due by the pay-by date. Please quote ${E(inv.no)} when you pay.</p>
      <div class="inv-foot"><b>Thank you for playing at La Cadie!</b><span>La Cadie Sports &amp; Leisure Park · Kitende – Makandwa · Excite your senses naturally</span></div></div>`;
  };

  /* ---------------- PDF (A4, one page) ---------------- */
  I.pdf = async (inv, data) => {
    const P0 = window.LCPDF; const d = P0.Doc(); const lb = await P0.logo(); if (lb) d.addJpeg('Logo', lb);
    const hex = d.hex; const W = d.W, H = d.H; const M = 36, CW = W - 2 * M;
    const NAVY = [11, 31, 75], INK = [20, 28, 45], MUT = [77, 93, 117], LINE = [214, 220, 230], SOFT = [243, 246, 250], LIMEHI = [201, 226, 74];
    const T = I.totals(inv, data.sales); const st = I.status(inv, T); const P = I.period(inv); const c = (data.customers || []).find((x) => x.id === inv.cust_id) || {};
    const fcol = hex(COL[inv.fac] || '#2d7a73'); const N = LC.num; const others = I.others(inv, data); const owed = LC.sum(others, 'open');
    let y = 30; let page = 1;
    const footer = () => { d.line(M, H - 40, W - M, H - 40, { color: LINE }); d.text(M, H - 26, 'La Cadie Sports & Leisure Park · Kitende – Makandwa · Excite your senses naturally', { size: 7.5, color: MUT }); d.text(W - M, H - 26, inv.no + ' · page ' + page, { size: 7.5, color: MUT, align: 'right' }); };
    const need = (h) => { if (y + h > H - 54) { footer(); d.page(); page++; y = 40; } };
    d.page();
    // header: logo + INVOICE + status
    if (lb) { const s = P0.jpegSize(lb); const lw = 196; d.image('Logo', M, y, lw, (lw * s.h) / s.w); }
    d.text(W - M, y + 26, 'INVOICE', { size: 30, bold: true, color: NAVY, align: 'right' });
    d.text(W - M, y + 44, 'No. ' + inv.no, { size: 11, bold: true, color: INK, align: 'right' });
    const stx = I.STATUS[st][0]; const stw = d.width(stx, 8.5, true) + 22; d.rrect(W - M - stw, y + 52, stw, 18, 9, { fill: hex(I.STATUS[st][1]) }); d.text(W - M - stw / 2, y + 64.5, stx, { size: 8.5, bold: true, color: [255, 255, 255], align: 'center' });
    if (I.overdue(inv, T)) { const ow = d.width('OVERDUE', 8.5, true) + 22; d.rrect(W - M - stw - 6 - ow, y + 52, ow, 18, 9, { fill: [198, 40, 40] }); d.text(W - M - stw - 6 - ow / 2, y + 64.5, 'OVERDUE', { size: 8.5, bold: true, color: [255, 255, 255], align: 'center' }); }
    y += 84;
    // navy band with the key facts
    d.rrect(M, y, CW, 50, 10, { fill: NAVY }); d.rect(M, y + 46, CW, 4, { fill: fcol });
    const cols = [['INVOICE DATE', shortDate(inv.date)], ['PERIOD (31 DAYS)', shortDate(inv.from) + ' – ' + shortDate(inv.to)], ['PAY BY', shortDate(inv.due_date || inv.from)], ['CARD NUMBER', LC.cardNo(c) || '—']];
    const cw = [0.2, 0.38, 0.2, 0.22]; let cx = M + 14; cols.forEach(([k, v], i) => { d.text(cx, y + 19, k, { size: 7, bold: true, color: LIMEHI }); d.text(cx, y + 35, v, { size: 11, bold: true, color: [255, 255, 255] }); cx += CW * cw[i]; });
    y += 64;
    // billed to + facility
    const bw = (CW - 12) / 2; const bh = 78;
    d.rrect(M, y, bw, bh, 10, { fill: SOFT }); d.text(M + 12, y + 16, 'BILLED TO', { size: 7, bold: true, color: MUT });
    d.text(M + 12, y + 33, inv.name, { size: 13.5, bold: true, color: NAVY });
    let by = y + 48; [inv.contact, inv.phone, (LC.CTYPES[inv.ctype] || 'Team') + (inv.heads > 1 ? ' · ' + inv.heads + ' players' : '')].filter(Boolean).forEach((t) => { d.text(M + 12, by, t, { size: 9, color: INK }); by += 12; });
    const fx = M + bw + 12; d.rrect(fx, y, bw, bh, 10, { fill: SOFT }); d.rrect(fx, y, 6, bh, 3, { fill: fcol }); d.text(fx + 16, y + 16, 'FACILITY', { size: 7, bold: true, color: MUT });
    d.text(fx + 16, y + 33, LC.FAC[inv.fac] ? LC.FAC[inv.fac].name : '', { size: 13.5, bold: true, color: NAVY });
    by = y + 48; [inv.title, inv.schedule ? 'Plays: ' + inv.schedule : '', inv.mins ? LC.durLabel(+inv.mins) + ' on the turf each time' : ''].filter(Boolean).forEach((t) => { d.wrap(t, 9, bw - 28).slice(0, 2).forEach((ln) => { if (by < y + bh - 4) { d.text(fx + 16, by, ln, { size: 9, color: INK }); by += 11.5; } }); });
    y += bh + 16;
    // the 31 days as a strip
    d.text(M, y, 'YOUR 31 DAYS', { size: 7.5, bold: true, color: MUT }); d.text(W - M, y, P.text, { size: 9, bold: true, color: NAVY, align: 'right' }); y += 8;
    const n = P.all, gap = 2, sw = (CW - gap * (n - 1)) / n;
    for (let k = 1; k <= n; k++) { const done = P.state === 'ended' || k < P.day; const now = P.state === 'running' && k === P.day; d.rrect(M + (k - 1) * (sw + gap), y, sw, 14, 3, { fill: now ? NAVY : done ? fcol : [227, 232, 240] }); }
    y += 26; d.text(M, y, shortDate(inv.from), { size: 8, color: MUT }); d.text(W - M, y, shortDate(inv.to), { size: 8, color: MUT, align: 'right' }); y += 16;
    // the lines
    const tc = [CW * 0.52, CW * 0.1, CW * 0.18, CW * 0.2];
    const thead = () => { d.rrect(M, y, CW, 20, 6, { fill: [236, 241, 247] }); let x0 = M; ['DESCRIPTION', 'QTY', 'UNIT PRICE', 'AMOUNT (UGX)'].forEach((h, i) => { d.text(i ? x0 + tc[i] - 8 : x0 + 10, y + 13.5, h, { size: 7.5, bold: true, color: MUT, align: i ? 'right' : 'left' }); x0 += tc[i]; }); y += 24; };
    thead();
    (inv.lines || []).forEach((l, i) => { const ls = d.wrap(l.desc || '', 9.5, tc[0] - 16); const h = Math.max(1, ls.length) * 12 + 8; need(h); if (i % 2) d.rect(M, y - 2, CW, h, { fill: [249, 250, 252] }); ls.forEach((t, k) => d.text(M + 10, y + 10 + k * 12, t, { size: 9.5, color: INK })); let x0 = M + tc[0]; [String(l.qty), N(l.unit), N((+l.qty || 0) * (+l.unit || 0))].forEach((v, k) => { d.text(x0 + tc[k + 1] - 8, y + 10, v, { size: 9.5, color: INK, bold: k === 2, align: 'right' }); x0 += tc[k + 1]; }); y += h; });
    d.line(M, y, W - M, y, { color: LINE }); y += 14;
    // ring of what is paid + the totals
    need(130); const pct = T.total ? Math.min(1, T.paid / T.total) : 0; const rcx = M + 56, rcy = y + 54, rr = 40;
    d.arc(rcx, rcy, rr, 0, Math.PI * 2 - 0.0001, { color: [227, 232, 240], lw: 14 }); if (pct > 0) d.arc(rcx, rcy, rr, -Math.PI / 2, -Math.PI / 2 + Math.max(0.05, pct * Math.PI * 2) - (pct >= 1 ? 0.0001 : 0), { color: pct >= 1 ? [15, 138, 60] : fcol, lw: 14 });
    d.text(rcx, rcy + 4, Math.round(pct * 100) + '%', { size: 16, bold: true, color: NAVY, align: 'center' }); d.text(rcx, rcy + 16, 'paid', { size: 7.5, color: MUT, align: 'center' });
    d.circle(M + 116, y + 40, 4, { fill: pct >= 1 ? [15, 138, 60] : fcol }); d.text(M + 126, y + 43, 'Paid  UGX ' + N(T.paid), { size: 9.5, color: INK, bold: true });
    d.circle(M + 116, y + 60, 4, { fill: [200, 208, 220] }); d.text(M + 126, y + 63, 'Balance  UGX ' + N(T.balance), { size: 9.5, color: INK, bold: true });
    const tx = W - M - 230, tw = 230; let ty = y;
    const trow = (l, v, o) => { o = o || {}; d.text(tx + 10, ty + 12, l, { size: 9.5, color: o.color || INK, bold: o.bold }); d.text(tx + tw - 10, ty + 12, v, { size: 9.5, color: o.color || INK, bold: o.bold, align: 'right' }); ty += 17; };
    trow('Subtotal', N(T.sub)); if (T.disc) trow('Discount', '−' + N(T.disc)); d.line(tx, ty + 2, tx + tw, ty + 2, { color: LINE }); ty += 2; trow('Total', N(T.total), { bold: true, color: NAVY }); trow('Paid so far', N(T.paid), { color: [15, 138, 60], bold: true });
    d.rrect(tx, ty + 4, tw, 42, 10, { fill: T.balance ? NAVY : [15, 138, 60] }); d.text(tx + 12, ty + 22, T.balance ? 'BALANCE DUE' : 'PAID IN FULL', { size: 8, bold: true, color: LIMEHI }); d.text(tx + tw - 12, ty + 36, 'UGX ' + N(T.balance), { size: 16, bold: true, color: [255, 255, 255], align: 'right' });
    y = Math.max(y + 112, ty + 58);
    // payments received
    need(40); d.text(M, y, 'PAYMENTS RECEIVED', { size: 7.5, bold: true, color: MUT }); y += 8;
    if (T.pays.length) { T.pays.forEach((s, i) => { need(16); if (i % 2 === 0) d.rect(M, y, CW, 16, { fill: SOFT }); d.text(M + 10, y + 11, shortDate(s.date), { size: 9, color: INK }); d.text(M + 110, y + 11, (LC.PAY[s.pay] || s.pay || '') + (s.ref ? ' · ' + s.ref : ''), { size: 9, color: INK }); d.text(M + 270, y + 11, 'received by ' + (s.by || ''), { size: 9, color: MUT }); d.text(W - M - 10, y + 11, N(s.amount), { size: 9, bold: true, color: INK, align: 'right' }); y += 16; }); y += 8; }
    else { d.text(M, y + 10, 'No payment yet.', { size: 9, color: MUT }); y += 22; }
    // other balances on the account
    if (owed) {
      const h = 22 + others.length * 13 + 18; need(h + 8); d.rrect(M, y, CW, h, 10, { fill: [255, 243, 212] }); d.text(M + 12, y + 15, 'ALSO UNPAID ON YOUR ACCOUNT', { size: 7.5, bold: true, color: [107, 71, 0] }); let oy = y + 29;
      others.forEach((o) => { d.text(M + 12, oy, LC.debtText(o), { size: 9, color: INK }); d.text(W - M - 12, oy, N(o.open), { size: 9, color: INK, align: 'right' }); oy += 13; });
      d.text(M + 12, oy + 4, 'TOTAL OWED ON YOUR ACCOUNT', { size: 9, bold: true, color: NAVY }); d.text(W - M - 12, oy + 4, 'UGX ' + N(owed + T.balance), { size: 10.5, bold: true, color: NAVY, align: 'right' }); y += h + 10;
    }
    // how to pay + terms
    const pl = I.payText().split('\n').filter(Boolean); const ph = 20 + pl.length * 12 + 6; need(ph + 50);
    d.rrect(M, y, CW, ph, 10, { fill: [238, 247, 226] }); d.rrect(M, y, 6, ph, 3, { fill: [138, 197, 37] }); d.text(M + 16, y + 15, 'HOW TO PAY', { size: 7.5, bold: true, color: [45, 90, 20] });
    pl.forEach((t, i) => d.text(M + 16, y + 29 + i * 12, t, { size: 9, color: INK })); y += ph + 12;
    if (inv.notes) { d.wrap(inv.notes, 9, CW).forEach((t) => { need(12); d.text(M, y, t, { size: 9, color: INK }); y += 12; }); y += 4; }
    d.wrap('Your 31 days run from the start date shown, whether the team plays or not. Part payments are welcome; the balance is due by the pay-by date. Please quote ' + inv.no + ' when you pay.', 8, CW).forEach((t) => { need(11); d.text(M, y, t, { size: 8, color: MUT }); y += 11; });
    y += 10; need(20); d.text(W / 2, y + 4, 'Thank you for playing at La Cadie!', { size: 11, bold: true, color: NAVY, align: 'center' });
    footer();
    return d.blob();
  };
  I.fileName = (inv) => 'LaCadie-' + inv.no + '-' + String(inv.name || '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.pdf';
  const canShare = (f) => { try { return !!(navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { return false; } };
  /* Send the invoice PDF to the team: on a phone the share sheet opens (choose WhatsApp); on a computer the PDF is
     saved and WhatsApp opens the team's chat with the summary, so you attach the PDF there. */
  I.share = async (inv, data) => {
    const b = await I.pdf(inv, data); const f = new File([b], I.fileName(inv), { type: 'application/pdf' }); const t = I.text(inv, data);
    if (canShare(f)) { await navigator.share({ files: [f], text: t, title: 'La Cadie invoice ' + inv.no }); return 'shared'; }
    I.download(b, I.fileName(inv)); const p = LC.wa(inv.phone);
    window.open(p ? 'https://wa.me/' + p + '?text=' + encodeURIComponent(t) : 'https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
    return 'downloaded';
  };
  I.download = (b, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
})();
