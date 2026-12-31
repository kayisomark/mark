/* La Cadie dashboard v3.5 pages: Client wallets, Cash point tickets, Feedback & complaints, Client app & pay links.
   dash.js calls LCX[page](H, range, soft) where H holds the dashboard's helpers (modal, toast, csv, ...). */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const E = LC.esc, M = LC.money, N = LC.num, S = LC.short;
  const FACN = { aerobics: 'Aerobics', basketball: 'Basketball', turf: 'Football Turf', venue: 'Events & Venue' };
  const KINDS = { complaint: 'Complaint', feedback: 'Feedback', idea: 'Suggestion', praise: 'Praise' };
  const CATS = { turf: 'Football Turf', basketball: 'Basketball Court', aerobics: 'Aerobics Classes', venue: 'Events & Venue', payments: 'Payments & wallet', staff: 'Staff & service', clean: 'Cleanliness & toilets', security: 'Security & parking', other: 'Other' };
  const FST = { new: ['New', 'pend'], seen: ['Seen', ''], doing: ['Being handled', 'mem'], done: ['Resolved', 'ok'] };
  const WF = { q: '', show: 'all' }; const TF = { q: '', status: '', fac: '' }; const FF = { status: 'open', cat: '', kind: '' };
  const inR = (d, r) => d >= r.from && d <= r.to;
  const cv = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const pageSub = (t) => { const el = $('#pageS'); if (el) el.textContent = t; };
  const fmtPhone = (p) => { p = LC.normPhone(p || ''); return p.length === 10 ? p.slice(0, 4) + ' ' + p.slice(4, 7) + ' ' + p.slice(7) : p; };

  /* ---------- a money-flow picture: where wallet money came from and where it went ---------- */
  function flow(el, left, right, mid) {
    const W = Math.max(520, el.clientWidth || 700), H = 300, nw = 14, gap = 10, padT = 18, padB = 18;
    const tot = Math.max(1, left.reduce((a, x) => a + x.value, 0)); const ih = H - padT - padB;
    const lay = (arr) => { const live = arr.filter((x) => x.value > 0); const g = gap * Math.max(0, live.length - 1); let y = padT; return live.map((x) => { const h = Math.max(3, ((ih - g) * x.value) / tot); const o = Object.assign({}, x, { y, h }); y += h + gap; return o; }); };
    const L = lay(left), R = lay(right); const xL = 150, xM = W / 2 - nw / 2, xR = W - 170;
    let svg = ''; let ym = padT; let ymr = padT; const mh = ih;
    const ribbon = (x1, y1, h1, x2, y2, h2, col, tip) => { const c = (x1 + x2) / 2; return `<path d="M${x1} ${y1}C${c} ${y1} ${c} ${y2} ${x2} ${y2}V${y2 + h2}C${c} ${y2 + h2} ${c} ${y1 + h1} ${x1} ${y1 + h1}Z" fill="${col}" fill-opacity=".30" data-tip="${E(tip)}"/>`; };
    L.forEach((x) => { const h2 = (mh * x.value) / tot; svg += ribbon(xL + nw, x.y, x.h, xM, ym, h2, x.color, `<b>${x.label}</b><br>${M(x.value)} into the wallets`); ym += h2; });
    R.forEach((x) => { const h1 = (mh * x.value) / tot; svg += ribbon(xM + nw, ymr, h1, xR, x.y, x.h, x.color, `<b>${x.label}</b><br>${M(x.value)}`); ymr += h1; });
    const spread = (arr) => { let last = -99; arr.forEach((x) => { x.ly = Math.max(x.y + x.h / 2, last + 30); last = x.ly; }); const over = last + 16 - H; if (over > 0) arr.forEach((x) => (x.ly -= over)); };
    spread(L); spread(R);
    L.forEach((x) => { svg += `<rect x="${xL}" y="${x.y}" width="${nw}" height="${x.h}" rx="4" fill="${x.color}"/><text x="${xL - 10}" y="${x.ly - 2}" text-anchor="end" class="fl-l">${E(x.label)}</text><text x="${xL - 10}" y="${x.ly + 13}" text-anchor="end" class="fl-v">${S(x.value)}</text>`; });
    svg += `<rect x="${xM}" y="${padT}" width="${nw}" height="${mh}" rx="5" fill="var(--navy)" class="fl-mid"/><text x="${xM + nw / 2}" y="${padT - 5}" text-anchor="middle" class="fl-l">${E(mid)}</text>`;
    R.forEach((x) => { svg += `<rect x="${xR}" y="${x.y}" width="${nw}" height="${x.h}" rx="4" fill="${x.color}"/><text x="${xR + nw + 10}" y="${x.ly - 2}" class="fl-l">${E(x.label)}</text><text x="${xR + nw + 10}" y="${x.ly + 13}" class="fl-v">${S(x.value)}</text>`; });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Where wallet money came from and where it went">${svg}</svg>`;
    if (window.Charts && el.querySelectorAll('[data-tip]').length) el.querySelectorAll('[data-tip]').forEach((p) => { p.onmousemove = (ev) => Charts.show(ev, p.getAttribute('data-tip')); p.onmouseleave = Charts.hide; });
  }
  const methodCol = { momo: 'var(--warn-hi)', pesapal: 'var(--venue)', cash: 'var(--good)', manual: 'var(--teal)', demo: 'var(--minus)', link: 'var(--lime)' };
  const facCol = (f) => cv({ aerobics: '--aer', basketball: '--bb', turf: '--turf', venue: '--venue' }[f] || '--minus');

  /* ================= CLIENT WALLETS ================= */
  function wallets(H, r) {
    const D = H.D; const all = D.wallet || []; const done = all.filter((w) => w.status === 'done');
    pageSub('Money clients keep with La Cadie: top-ups, what was used, holds for bookings · ' + r.label);
    const custs = {}; all.forEach((w) => { (custs[w.cust_id] = custs[w.cust_id] || { id: w.cust_id, name: w.name, phone: w.phone, cno: w.cno, rows: [] }).rows.push(w); });
    (D.app_clients || []).forEach((id) => { const c = LC.cust(id); if (c && !custs[id]) custs[id] = { id, name: c.name, phone: c.phone, cno: c.cno, rows: [] }; });
    const list = Object.values(custs).map((x) => { const dn = x.rows.filter((w) => w.status === 'done'); const c = LC.cust(x.id) || {}; return Object.assign(x, { bal: Math.round(LC.sum(dn, 'amount')), held: Math.round(-LC.sum(dn.filter((w) => w.kind === 'hold'), 'amount')), last: x.rows.reduce((a, w) => (w.ts > a ? w.ts : a), ''), app: LC.isApp(x.id), ver: c.app && c.app.verified, name: c.name || x.name, phone: c.phone || x.phone, cno: c.cno || x.cno }); });
    const held = LC.sum(list, 'bal'); const holds = LC.sum(list, 'held');
    const pt = done.filter((w) => w.kind === 'topup' && inR(w.date, r)); const pc = done.filter((w) => w.kind === 'charge' && inR(w.date, r)); const ph = done.filter((w) => w.kind === 'hold' && inR(w.date, r)); const pr = done.filter((w) => w.kind === 'refund' && inR(w.date, r));
    const pend = all.filter((w) => w.status === 'pending' && w.kind === 'topup').sort((a, b) => (a.ts < b.ts ? 1 : -1));
    const appN = (D.app_clients || []).length; const newApp = (D.customers || []).filter((c) => c.app && inR(String(c.app.since).slice(0, 10), r)).length;
    $('#page').innerHTML = `<section class="kpis">
      ${H.kpi('In client wallets now', M(held), (holds ? M(holds) + ' of it held for bookings · ' : '') + 'owed to clients (account 2150)', 'var(--navy2)', LCX.ico('wallets'))}
      ${H.kpi('Top-ups · period', M(LC.sum(pt, 'amount')), pt.length + ' payments in', 'var(--good)', '<path d="M12 5v14M5 12l7 7 7-7"/>')}
      ${H.kpi('Used at La Cadie', M(-LC.sum(pc, 'amount')), pc.length + ' check-ins paid from wallets', 'var(--turf)', '<path d="M5 12.5l4.5 4.5L19 7.5"/>')}
      ${H.kpi('Held for bookings', M(holds), D.wallet.filter((w) => w.kind === 'hold' && w.status === 'done').length + ' bookings / prepaid', 'var(--warn-hi)', '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>')}
      ${H.kpi('Clients on the app', N(appN), newApp + ' joined this period', 'var(--lime)', LCX.ico('clientapp'))}
      ${H.kpi('To confirm', N(pend.filter((w) => w.txn).length), 'MoMo payments sent to the owner\'s number', pend.filter((w) => w.txn).length ? 'var(--bad)' : 'var(--minus)', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}</section>
      ${pend.filter((w) => w.txn).length ? `<section class="card" style="margin-top:16px;border-color:var(--warn-hi)"><div class="card-h"><div><h2>MoMo payments to confirm</h2><p>The client sent money to ${E(fmtPhone((D.pay || {}).owner_momo || ''))} and typed the transaction ID. Check it on the MoMo statement, then confirm: the wallet goes up at once.</p></div></div>
        <div class="tbl-wrap"><table class="t"><thead><tr><th>When</th><th>Client</th><th>Paid from</th><th>Transaction ID</th><th class="r">Amount</th><th></th></tr></thead><tbody>${pend.filter((w) => w.txn).map((w) => `<tr><td>${H.shortDay(w.date)} ${LC.time(w.ts)}</td><td><b>${E(w.name)}</b><small>${E(LC.cardNo({ cno: w.cno }))}</small></td><td>${E(fmtPhone(w.payer || w.phone))}</td><td><code>${E(w.txn)}</code></td><td class="r"><b>${N(w.amount)}</b></td><td><div class="tools nowrap"><button class="btn sm good" data-conf="${w.id}">Received · confirm</button><button class="btn sm bad" data-rej="${w.id}">Not received</button></div></td></tr>`).join('')}</tbody></table></div></section>` : ''}
      <section class="grid g21" style="margin-top:16px"><div class="card"><div class="card-h"><div><h2>Where the wallet money came from and went</h2><p>${E(r.label)} · top-ups on the left, what clients used it for on the right</p></div></div><div id="wFlow" class="flowbox"></div></div>
        <div class="card"><div class="card-h"><div><h2>How clients pay in</h2><p>Top-ups by method · ${E(r.label)}</p></div></div><div id="wDon"></div><div id="wDonL" class="legend"></div></div></section>
      <section class="card" style="margin-top:16px"><div class="card-h"><div><h2>Day by day</h2><p>Money paid into wallets and money used at La Cadie</p></div></div><div id="wBars"></div></section>
      <section class="card" style="margin-top:16px"><div class="sub-h"><div><h2>Client wallets</h2><p class="muted" style="margin:2px 0 0">Open a wallet to see every shilling in and out, release a hold or refund.</p></div><div class="tools"><input class="inp" id="wq" placeholder="Search name, phone, card…" value="${E(WF.q)}">${H.sel('wS', WF.show, [['all', 'Everyone with a wallet'], ['money', 'Money in the wallet'], ['held', 'Money held'], ['app', 'App users'], ['unver', 'Not yet verified']])}<button class="btn sm" id="wCsv">Excel (CSV)</button></div></div><div class="tbl-wrap" style="margin-top:12px" id="wTbl"></div></section>`;
    // flow picture
    const byM = {}; pt.forEach((w) => { const k = w.link_id ? 'link' : w.method; byM[k] = (byM[k] || 0) + w.amount; });
    const ML = { momo: 'MTN MoMo prompt', pesapal: 'Pesapal', cash: 'Cash at La Cadie', manual: 'MoMo to owner', demo: 'Practice PIN', link: 'Payment links' };
    const left = Object.keys(byM).map((k) => ({ label: ML[k] || k, value: byM[k], color: methodCol[k] || 'var(--minus)' }));
    const used = {}; pc.forEach((w) => { used[w.fac] = (used[w.fac] || 0) - w.amount; });
    const right = Object.keys(used).map((f) => ({ label: 'Used · ' + (FACN[f] || f), value: used[f], color: facCol(f) }));
    const hv = -LC.sum(ph, 'amount'); if (hv) right.push({ label: 'Held for bookings', value: hv, color: cv('--warn-hi') });
    const rv = -LC.sum(pr, 'amount'); if (rv) right.push({ label: 'Refunded', value: rv, color: cv('--bad') });
    const inT = LC.sum(left, 'value'), outT = LC.sum(right, 'value');
    if (inT > outT) right.push({ label: 'Still in the wallets', value: inT - outT, color: cv('--navy2') }); else if (outT > inT) left.push({ label: 'From earlier top-ups', value: outT - inT, color: cv('--minus') });
    if (inT || outT) flow($('#wFlow'), left, right, 'Client wallets'); else $('#wFlow').innerHTML = '<div class="empty">No wallet money moved in this period.</div>';
    Charts.donut($('#wDon'), left.filter((x) => x.label !== 'From earlier top-ups'), { value: S(inT), label: 'paid in' });
    $('#wDonL').innerHTML = left.filter((x) => x.label !== 'From earlier top-ups').map((x) => `<span><i style="background:${x.color}"></i>${E(x.label)} · ${S(x.value)}</span>`).join('');
    const days = LC.days(r.from, r.to); const lab = days.map((d) => (days.length > 40 ? d.slice(5) : H.shortDay(d)));
    Charts.bars($('#wBars'), { labels: lab, series: [{ name: 'Top-ups', color: cv('--good'), values: days.map((d) => LC.sum(pt.filter((w) => w.date === d), 'amount')) }], fmt: S, height: 180 });
    const used2 = days.map((d) => -LC.sum(pc.filter((w) => w.date === d), 'amount'));
    const bx = document.createElement('div'); $('#wBars').appendChild(bx); Charts.bars(bx, { labels: lab, series: LC.FACS.map((f) => ({ name: FACN[f], color: facCol(f), values: days.map((d) => -LC.sum(pc.filter((w) => w.date === d && w.fac === f), 'amount')) })), fmt: S, height: 180 }); void used2;
    $('#wBars').insertAdjacentHTML('afterbegin', '<div class="legend"><span><i style="background:var(--good)"></i>Paid into wallets</span></div>');
    bx.insertAdjacentHTML('beforebegin', `<div class="legend" style="margin-top:10px">${LC.FACS.map((f) => `<span><i style="background:${facCol(f)}"></i>Used · ${FACN[f]}</span>`).join('')}</div>`);
    const draw = () => {
      const q = WF.q.toLowerCase(); const rows = list.filter((x) => (WF.show === 'all' || (WF.show === 'money' && x.bal > 0) || (WF.show === 'held' && x.held > 0) || (WF.show === 'app' && x.app) || (WF.show === 'unver' && x.app && !x.ver)) && (!q || [x.name, x.phone, LC.cardNo(x)].join(' ').toLowerCase().includes(q))).sort((a, b) => b.bal - a.bal || (a.last < b.last ? 1 : -1));
      $('#wTbl').innerHTML = `<table class="t"><thead><tr><th>Card</th><th>Client</th><th>Phone</th><th>App</th><th class="r">Balance</th><th class="r">Held</th><th class="r">Paid in · all</th><th class="r">Used · all</th><th>Last move</th></tr></thead><tbody>${rows.map((x) => `<tr class="click" data-w="${x.id}"><td><span class="cno-b">${E(LC.cardNo(x) || '—')}</span></td><td><b>${E(x.name)}</b></td><td>${E(fmtPhone(x.phone))}</td><td>${x.app ? (x.ver ? '<span class="tag ok">app · verified</span>' : '<span class="tag pend">app · check phone</span>') : '—'}</td><td class="r"><b>${N(x.bal)}</b></td><td class="r">${x.held ? N(x.held) : '—'}</td><td class="r">${N(LC.sum(x.rows.filter((w) => w.kind === 'topup' && w.status === 'done'), 'amount'))}</td><td class="r">${N(-LC.sum(x.rows.filter((w) => w.kind === 'charge' && w.status === 'done'), 'amount'))}</td><td>${x.last ? H.shortDay(x.last.slice(0, 10)) + ' ' + LC.time(x.last) : '—'}</td></tr>`).join('') || '<tr><td colspan="9" class="empty">No wallets match.</td></tr>'}</tbody><tfoot><tr><td colspan="4">${rows.length} clients</td><td class="r">${N(LC.sum(rows, 'bal'))}</td><td class="r">${N(LC.sum(rows, 'held'))}</td><td colspan="3"></td></tr></tfoot></table>`;
      $$('#wTbl tr[data-w]').forEach((tr) => (tr.onclick = () => walletModal(H, tr.dataset.w)));
    };
    draw();
    $('#wq').oninput = (e) => { WF.q = e.target.value; draw(); };
    $('#wS').onchange = (e) => { WF.show = e.target.value; draw(); };
    $('#wCsv').onclick = () => H.csv('la-cadie-client-wallets.csv', [['Card', 'Client', 'Phone', 'App', 'Balance', 'Held', 'Paid in', 'Used']].concat(list.map((x) => [LC.cardNo(x), x.name, x.phone, x.app ? 'yes' : 'no', x.bal, x.held, LC.sum(x.rows.filter((w) => w.kind === 'topup' && w.status === 'done'), 'amount'), -LC.sum(x.rows.filter((w) => w.kind === 'charge' && w.status === 'done'), 'amount')])));
    $$('[data-conf]').forEach((b) => (b.onclick = () => confirmPay(H, b.dataset.conf, true)));
    $$('[data-rej]').forEach((b) => (b.onclick = () => confirmPay(H, b.dataset.rej, false)));
    if (window.LCX_OPEN) { const id = window.LCX_OPEN; window.LCX_OPEN = null; walletModal(H, id); }
  }
  async function confirmPay(H, id, ok) {
    try { await LC.api('POST', 'api/wallet/confirm', { id, ok }); H.toast(ok ? 'Confirmed · the client\'s wallet went up' : 'Marked as not received'); await H.refresh(); H.render(); }
    catch (e) { H.toast(e.message); }
  }
  function walletModal(H, id) {
    const D = H.D; const c = LC.cust(id) || (D.wallet || []).find((w) => w.cust_id === id) || { id, name: '?' }; const W = LC.walletBal(id);
    const rows = W.rows.slice().sort((a, b) => (a.ts < b.ts ? 1 : -1)); const dir = H.isDir();
    H.modal(`<h3>${E(c.name)} <span class="cno-b big">${E(LC.cardNo(LC.cust(id) || c) || '')}</span></h3><p class="muted">${E(fmtPhone(c.phone))}${LC.isApp(id) ? ' · uses the La Cadie app' : ''}${c.chk ? ' · check code ' + E(c.chk) : ''}</p>
      <div class="wal-hero"><div><small>Balance</small><b>${M(W.bal)}</b></div><div><small>Held for bookings</small><b>${M(W.held)}</b></div><div><small>Paid in · all time</small><b>${M(LC.sum(rows.filter((w) => w.kind === 'topup' && w.status === 'done'), 'amount'))}</b></div></div>
      <div class="tbl-wrap" style="margin-top:12px;max-height:340px;overflow:auto"><table class="t"><thead><tr><th>When</th><th>What</th><th>How / by</th><th class="r">Amount</th><th>Status</th><th></th></tr></thead><tbody>${rows.map((w) => `<tr${w.status === 'void' || w.status === 'failed' ? ' class="rvoid"' : ''}><td style="white-space:nowrap">${H.shortDay(w.date)} ${LC.time(w.ts)}</td><td>${E(LC.WKIND[w.kind] || w.kind)}${w.label ? ' · ' + E(w.label) : ''}${w.booking_id ? ' <span class="tag">booking</span>' : ''}</td><td>${E(LC.WMETHOD[w.method] || w.used_by || w.by || '')}${w.txn ? '<small>' + E(w.txn) + '</small>' : ''}</td><td class="r" style="color:${w.amount > 0 ? 'var(--good)' : 'inherit'}">${w.amount > 0 ? '+' : '−'}${N(Math.abs(w.amount))}</td><td>${w.status === 'done' ? (w.kind === 'hold' ? '<span class="tag pend">held</span>' : '<span class="tag ok">done</span>') : w.status === 'pending' ? '<span class="tag pend">waiting</span>' : w.status === 'void' ? '<span class="tag">released</span>' : '<span class="tag bad">' + E(w.status) + '</span>'}</td><td>${w.kind === 'hold' && w.status === 'done' && !w.booking_id ? `<button class="btn sm" data-rel="${w.id}">Release</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">No wallet activity yet.</td></tr>'}</tbody></table></div>
      ${dir && W.bal > 0 ? `<div class="paybox"><b>Refund wallet money</b><div class="tools"><input class="inp" id="rfA" type="number" min="1" max="${W.bal}" placeholder="Amount" style="width:120px">${H.sel('rfM', 'cash', [['cash', 'Cash'], ['momo', 'Mobile money']])}<input class="inp" id="rfN" placeholder="Reason" style="width:160px"><button class="btn bad" id="rfGo">Refund</button></div></div>` : ''}
      <div class="modal-acts"><button class="btn" data-x="close">Close</button></div>`);
    $('#modalIn [data-x="close"]').onclick = H.closeModal;
    $$('#modalIn [data-rel]').forEach((b) => (b.onclick = async () => { try { await LC.api('POST', 'api/desk/release', { id: b.dataset.rel, why: 'Released from the dashboard' }); await H.refresh(); H.toast('Released: the money is spendable again'); walletModal(H, id); } catch (e) { H.toast(e.message); } }));
    const rf = $('#rfGo'); if (rf) rf.onclick = async () => { try { await LC.api('POST', 'api/wallet/refund', { cust_id: id, amount: +$('#rfA').value, method: $('#rfM').value, note: $('#rfN').value }); await H.refresh(); H.toast('Refunded'); walletModal(H, id); } catch (e) { H.toast(e.message); } };
  }

  /* ================= CASH POINT TICKETS (reconciliation) ================= */
  function tickets(H, r) {
    const D = H.D; const all = (D.tickets || []).filter((t) => inR(t.date, r)); const live = all.filter((t) => t.status !== 'void');
    pageSub('Money taken at the cash point and the people the till checked in with those tickets · ' + r.label);
    const used = live.filter((t) => t.status === 'used'); const t0 = LC.today();
    const waiting = live.filter((t) => t.status === 'issued' && t.valid_to >= t0); const lost = live.filter((t) => t.status === 'issued' && t.valid_to < t0);
    const pct = live.length ? Math.round((used.length / live.length) * 100) : 0;
    const sales = (D.sales || []).filter((s) => s.channel === 'cashpoint' && s.status !== 'void' && inR(s.date, r));
    const mismatch = Math.round(LC.sum(sales, 'amount') - LC.sum(live, 'amount'));
    $('#page').innerHTML = `<section class="kpis">
      ${H.kpi('Tickets sold', N(live.length), M(LC.sum(live, 'amount')) + ' taken at the cash point', 'var(--navy2)', LCX.ico('tickets'))}
      ${H.kpi('Checked in at the till', N(used.length), pct + '% of tickets · ' + N(LC.sum(used, (t) => t.used_heads || t.heads || 1)) + ' people', 'var(--good)', '<path d="M5 12.5l4.5 4.5L19 7.5"/>')}
      ${H.kpi('Still valid today', N(waiting.length), M(LC.sum(waiting, 'amount')) + ' paid, not in yet', 'var(--warn-hi)', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}
      ${H.kpi('Paid but never came', N(lost.length), M(LC.sum(lost, 'amount')) + ' · expired unused', 'var(--minus)', '<path d="M6 6l12 12M18 6L6 18"/>')}
      ${H.kpi('Cancelled tickets', N(all.filter((t) => t.status === 'void').length), 'by the director', 'var(--bad)', '<path d="M6 6l12 12M18 6L6 18"/>')}
      ${H.kpi('Cash point vs tickets', mismatch ? M(Math.abs(mismatch)) : 'Match', mismatch ? (mismatch > 0 ? 'more money than tickets' : 'tickets without money') + ' · check' : 'every shilling has a ticket', mismatch ? 'var(--bad)' : 'var(--teal)', '<path d="M4 7h16M4 12h10M4 17h7"/>')}</section>
      <section class="grid g21" style="margin-top:16px"><div class="card"><div class="card-h"><div><h2>Paid at the cash point → checked in at the till</h2><p>Every ticket each day: green came in, amber still valid, grey paid but never came</p></div></div><div class="legend"><span><i style="background:var(--good)"></i>Checked in</span><span><i style="background:var(--warn-hi)"></i>Still valid</span><span><i style="background:var(--minus)"></i>Never came</span></div><div id="tBars"></div></div>
        <div class="card"><div class="card-h"><div><h2>Match rate by activity</h2><p>Tickets used out of tickets sold</p></div></div><div id="tRings" class="rings"></div></div></section>
      <section class="card" style="margin-top:16px"><div class="card-h"><div><h2>Daily reconciliation</h2><p>Use it at the end of the day: money at the cash point must match the tickets, and the tickets must match the people the till let in</p></div><button class="btn sm" id="tCsv">Excel (CSV)</button></div><div class="tbl-wrap" id="tRec"></div></section>
      <section class="card" style="margin-top:16px" id="qrCards"></section>
      <section class="card" style="margin-top:16px"><div class="sub-h"><h2>All tickets</h2><div class="tools"><input class="inp" id="tq" placeholder="Ticket code, name, attendant…" value="${E(TF.q)}">${H.sel('tSt', TF.status, [['', 'Any status'], ['issued', 'Not used yet'], ['used', 'Checked in'], ['void', 'Cancelled']])}${H.sel('tFa', TF.fac, [['', 'All activities']].concat(LC.FACS.map((f) => [f, FACN[f]])))}</div></div><div class="tbl-wrap" style="margin-top:12px" id="tTbl"></div></section>`;
    const days = LC.days(r.from, r.to);
    Charts.bars($('#tBars'), { labels: days.map((d) => (days.length > 40 ? d.slice(5) : H.shortDay(d))), series: [
      { name: 'Checked in', color: cv('--good'), values: days.map((d) => used.filter((t) => t.date === d).length) },
      { name: 'Still valid', color: cv('--warn-hi'), values: days.map((d) => waiting.filter((t) => t.date === d).length) },
      { name: 'Never came', color: cv('--minus'), values: days.map((d) => lost.filter((t) => t.date === d).length) }], fmt: (v) => N(v), height: 230 });
    $('#tRings').innerHTML = ['aerobics', 'basketball', 'turf'].map((f) => { const a = live.filter((t) => t.fac === f); const u = a.filter((t) => t.status === 'used'); const p = a.length ? u.length / a.length : 0; return `<div class="ringc">${Charts.ring(p, facCol(f), 108, Math.round(p * 100) + '%')}<b>${FACN[f]}</b><span>${u.length} of ${a.length} · ${S(LC.sum(a, 'amount'))}</span></div>`; }).join('');
    const rec = days.slice().reverse().map((d) => { const a = live.filter((t) => t.date === d); const sm = sales.filter((s) => s.date === d); const u = a.filter((t) => t.status === 'used'); return { d, n: a.length, money: LC.sum(sm, 'amount'), tk: LC.sum(a, 'amount'), used: u.length, heads: LC.sum(u, (t) => t.used_heads || t.heads || 1), open: a.length - u.length, openAmt: LC.sum(a.filter((t) => t.status !== 'used'), 'amount'), sellers: Array.from(new Set(a.map((t) => t.by))).join(', '), checkers: Array.from(new Set(u.map((t) => t.used_by))).join(', ') }; }).filter((x) => x.n || x.money);
    $('#tRec').innerHTML = `<table class="t"><thead><tr><th>Day</th><th class="r">Tickets</th><th class="r">Money at the cash point</th><th class="r">Ticket value</th><th class="r">Checked in</th><th class="r">People in</th><th class="r">Not used</th><th>Match</th><th>Sold by</th><th>Checked in by</th></tr></thead><tbody>${rec.map((x) => { const ok = Math.round(x.money) === Math.round(x.tk); const p = x.n ? x.used / x.n : 0; return `<tr><td>${H.shortDay(x.d)}</td><td class="r">${x.n}</td><td class="r">${N(x.money)}</td><td class="r">${N(x.tk)}${ok ? '' : ' <span class="tag bad">check</span>'}</td><td class="r">${x.used}</td><td class="r">${x.heads}</td><td class="r">${x.open ? `<b>${x.open}</b><small>${N(x.openAmt)}</small>` : '—'}</td><td><div class="mbar"><i style="width:${p * 100}%"></i></div><small>${Math.round(p * 100)}%</small></td><td>${E(x.sellers)}</td><td>${E(x.checkers)}</td></tr>`; }).join('') || '<tr><td colspan="10" class="empty">No cash point tickets in this period. The cash point uses the Desk page (Cash point tab).</td></tr>'}</tbody></table>`;
    $('#tCsv').onclick = () => H.csv('la-cadie-cash-point-reconciliation.csv', [['Day', 'Tickets', 'Money', 'Ticket value', 'Checked in', 'People', 'Not used', 'Sold by', 'Checked in by']].concat(rec.map((x) => [x.d, x.n, x.money, x.tk, x.used, x.heads, x.open, x.sellers, x.checkers])));
    const draw = () => {
      const q = TF.q.toLowerCase(); const rows = all.filter((t) => (!TF.status || t.status === TF.status) && (!TF.fac || t.fac === TF.fac) && (!q || ['T-' + t.short, t.name, t.by, t.used_by, t.label].join(' ').toLowerCase().includes(q))).sort((a, b) => (a.ts < b.ts ? 1 : -1));
      $('#tTbl').innerHTML = `<table class="t"><thead><tr><th>Ticket</th><th>Sold</th><th>Activity</th><th class="r">People</th><th class="r">Amount</th><th>Paid by</th><th>Sold by</th><th>Status</th><th>Checked in</th>${H.isDir() ? '<th></th>' : ''}</tr></thead><tbody>${rows.slice(0, TF.more ? 2000 : 80).map((t) => `<tr${t.status === 'void' ? ' class="rvoid"' : ''}><td><code>T-${E(t.short)}</code>${t.card_no ? `<small>card C-${String(t.card_no).padStart(4, '0')}</small>` : ''}</td><td>${H.shortDay(t.date)} ${LC.time(t.ts)}</td><td><span class="tag"><i style="background:${facCol(t.fac)}"></i>${E(FACN[t.fac])}</span> ${E(t.label)}</td><td class="r">${t.heads}</td><td class="r">${N(t.amount)}</td><td>${E(LC.PAY[t.pay] || t.pay)}</td><td>${E(t.by)}</td><td>${t.status === 'used' ? '<span class="tag ok">In</span>' : t.status === 'void' ? '<span class="tag bad">Cancelled</span>' : t.valid_to < t0 ? '<span class="tag">Never came</span>' : '<span class="tag pend">Valid</span>'}</td><td>${t.used_ts ? LC.time(t.used_ts) + ' · ' + E(t.used_by || '') : '—'}</td>${H.isDir() ? `<td>${t.status !== 'void' ? `<button class="btn sm bad" data-void="${t.id}">Cancel</button>` : ''}</td>` : ''}</tr>`).join('') || '<tr><td colspan="10" class="empty">No tickets match.</td></tr>'}</tbody></table>${rows.length > 80 && !TF.more ? `<div class="tools" style="padding:10px"><button class="btn sm" id="tMore">Show all ${rows.length} tickets</button></div>` : ''}`;
      const mo = $('#tMore'); if (mo) mo.onclick = () => { TF.more = true; draw(); };
      $$('#tTbl [data-void]').forEach((b) => (b.onclick = () => voidTicket(H, D.tickets.find((t) => t.id === b.dataset.void))));
    };
    draw(); cardsSection(H);
    $('#tq').oninput = (e) => { TF.q = e.target.value; draw(); };
    $('#tSt').onchange = (e) => { TF.status = e.target.value; draw(); };
    $('#tFa').onchange = (e) => { TF.fac = e.target.value; draw(); };
  }
  /* v3.6: reusable printed QR cards: the cash point activates one per payment, the till scan frees it again */
  const p4 = (n) => String(n || '').padStart(4, '0');
  function cardsSection(H) {
    const D = H.D; const cards = (D.qrcards || []).slice().sort((a, b) => a.no - b.no); const out = {}; (D.tickets || []).filter((t) => t.card && t.status === 'issued').forEach((t) => (out[t.card] = t));
    const uses = {}; (D.tickets || []).filter((t) => t.card).forEach((t) => (uses[t.card] = (uses[t.card] || 0) + 1)); const lost = cards.filter((c) => c.status === 'lost');
    const box = $('#qrCards'); const can = H.isDir() || (LC.user && LC.user.role === 'accountant');
    box.innerHTML = `<div class="sub-h"><div><h2>Reusable QR cards</h2><p class="muted" style="margin:2px 0 0">Printed once, used again and again: the cash point activates a card when the client pays, the till scan lets them in and the card goes back to the cash point. No paper per sale.</p></div>${can ? `<div class="tools"><button class="btn lime" id="qcNew">Print new cards</button>${cards.length ? '<button class="btn" id="qcAgain">Print again</button>' : ''}</div>` : ''}</div>
      <div class="qc-stats"><div><b>${cards.length}</b><span>printed</span></div><div><b>${Object.keys(out).length}</b><span>out now (paid, not yet in)</span></div><div><b>${cards.length - Object.keys(out).length - lost.length}</b><span>at the cash point</span></div><div><b>${lost.length}</b><span>lost</span></div></div>
      <div class="qc-grid">${cards.map((c) => { const t = out[c.code]; return `<button class="qc ${c.status === 'lost' ? 'lost' : t ? 'out' : ''}" data-qc="${c.id}" title="${t ? 'Out since ' + LC.time(t.ts) + ' · ' + E(FACN[t.fac]) : c.status === 'lost' ? 'Lost' : 'At the cash point'} · used ${uses[c.code] || 0} times"><b>${p4(c.no)}</b><span>${t ? LC.time(t.ts) : c.status === 'lost' ? 'lost' : (uses[c.code] || 0) + '×'}</span></button>`; }).join('') || '<div class="empty">No cards printed yet. Print a sheet, cut it and keep the cards at the cash point (laminate them to last longer).</div>'}</div>
      ${cards.length ? '<div class="legend" style="margin-top:10px"><span><i style="background:var(--s3)"></i>At the cash point</span><span><i style="background:var(--warn-hi)"></i>Out: paid, not yet scanned at the till</span><span><i style="background:var(--bad)"></i>Lost</span></div>' : ''}`;
    const nw = $('#qcNew'); if (nw) nw.onclick = () => {
      H.modal(`<h3>Print reusable QR cards</h3><p class="muted">24 cards per A4 page. Cut along the lines; laminate them if you can. Each card has its own number so the cash point can also type it.</p><div class="fld"><label for="qcN">How many new cards?</label>${H.sel('qcN', '48', [['24', '24 (1 page)'], ['48', '48 (2 pages)'], ['96', '96 (4 pages)'], ['192', '192 (8 pages)']])}</div><div class="modal-acts"><button class="btn" data-x="close">Cancel</button><button class="btn primary" data-x="go">Make and print</button></div>`);
      $('#modalIn [data-x="close"]').onclick = H.closeModal;
      $('#modalIn [data-x="go"]').onclick = async () => { const n = +$('#qcN').value; const start = cards.reduce((a, c) => Math.max(a, c.no), 0); const batch = 'B' + LC.uid().slice(-4); const ts = LC.iso(new Date());
        const rows = Array.from({ length: n }, (_, i) => ({ id: 'qc' + LC.uid() + i, code: 'C' + LC.code(7), no: start + i + 1, batch, ts, by: LC.user.name, status: 'ok' }));
        try { await LC.put(rows.map((r) => ['qrcards', r])); H.closeModal(); H.toast(n + ' cards made: C-' + p4(start + 1) + ' to C-' + p4(start + n)); printCards(rows); H.render(); } catch (e) { H.toast(e.message); } };
    };
    const ag = $('#qcAgain'); if (ag) ag.onclick = () => {
      H.modal(`<h3>Print cards again</h3><p class="muted">For worn or missing cards. The same numbers and codes are printed.</p><div class="form-grid"><div class="fld"><label for="qcF">From number</label><input id="qcF" type="number" value="1"></div><div class="fld"><label for="qcT">To number</label><input id="qcT" type="number" value="${Math.min(24, cards.length)}"></div></div><div class="modal-acts"><button class="btn" data-x="close">Cancel</button><button class="btn primary" data-x="go">Print</button></div>`);
      $('#modalIn [data-x="close"]').onclick = H.closeModal;
      $('#modalIn [data-x="go"]').onclick = () => { const f = +$('#qcF').value, t = +$('#qcT').value; printCards(cards.filter((c) => c.no >= f && c.no <= t)); H.closeModal(); };
    };
    $$('#qrCards [data-qc]').forEach((b) => (b.onclick = () => {
      const c = cards.find((x) => x.id === b.dataset.qc); const t = out[c.code];
      H.modal(`<h3>Card C-${p4(c.no)}</h3><p class="muted">${t ? 'Out now: ' + E(FACN[t.fac]) + ' · ' + E(t.label) + ' · admit ' + t.heads + ' · paid ' + LC.time(t.ts) + ' at the cash point (' + E(t.by) + ')' : c.status === 'lost' ? 'Reported lost: a scan of this card is refused.' : 'At the cash point, ready to use.'}<br>Used ${uses[c.code] || 0} times.</p><div class="modal-acts"><button class="btn" data-x="close">Close</button><button class="btn" data-x="print">Print this card</button>${can ? `<button class="btn ${c.status === 'lost' ? '' : 'bad'}" data-x="lost">${c.status === 'lost' ? 'Found again' : 'Mark as lost'}</button>` : ''}</div>`);
      $('#modalIn [data-x="close"]').onclick = H.closeModal; $('#modalIn [data-x="print"]').onclick = () => printCards([c]);
      const l = $('#modalIn [data-x="lost"]'); if (l) l.onclick = async () => { try { await LC.put([['qrcards', Object.assign({}, c, { status: c.status === 'lost' ? 'ok' : 'lost' })]]); H.closeModal(); H.render(); } catch (e) { H.toast(e.message); } };
    }));
  }
  function printCards(rows) {
    const w = window.open('', '_blank'); if (!w) return; const o = location.origin;
    const card = (c) => `<div class="c"><div class="t"><img src="${o}/img/logo.png"><span>ENTRY CARD</span></div><div class="q">${LCQR.svg(o + '/q/' + c.code, 200)}</div><b>C-${p4(c.no)}</b><small>Pay at the cash point · show at the till<br>Please return this card</small></div>`;
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>La Cadie QR cards</title><style>@page{size:A4;margin:8mm}body{margin:0;font-family:Arial,sans-serif;color:#0b1f4b}.g{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:46mm;gap:0}.c{border:1px dashed #9aa6b8;padding:2mm;display:grid;justify-items:center;align-content:center;gap:1mm;text-align:center;break-inside:avoid}.t{display:flex;align-items:center;gap:2mm;font-size:6.5pt;font-weight:700;letter-spacing:.12em}.t img{height:5mm}.q{width:27mm}.q svg{width:100%;height:auto;display:block}b{font-family:Consolas,monospace;font-size:13pt;letter-spacing:.08em}small{font-size:6pt;color:#4d5d75;line-height:1.2}svg[aria-label="QR code"] *{stroke:none}</style></head><body><div class="g">${rows.map(card).join('')}</div><script>setTimeout(()=>print(),700)<\/script></body></html>`);
    w.document.close();
  }
  function voidTicket(H, t) {
    H.modal(`<h3>Cancel ticket T-${E(t.short)}?</h3><p class="muted">${E(FACN[t.fac])} · ${E(t.label)} · ${M(t.amount)} · sold by ${E(t.by)} at ${LC.time(t.ts)}. Its sale is cancelled too (the money is given back to the client).</p>
      <div class="fld"><label for="vWhy">Reason</label><input id="vWhy" placeholder="e.g. Printed twice, client changed their mind"></div><div class="modal-acts"><button class="btn" data-x="close">Keep it</button><button class="btn bad solid" data-x="go">Cancel ticket and sale</button></div>`);
    $('#modalIn [data-x="close"]').onclick = H.closeModal;
    $('#modalIn [data-x="go"]').onclick = async () => {
      const why = $('#vWhy').value.trim() || 'Cancelled by the director'; const ts = LC.iso(new Date()); const w = [['tickets', Object.assign({}, t, { status: 'void', void_ts: ts, void_why: why, void_by: LC.user.name })]];
      const s = (H.D.sales || []).find((x) => x.id === t.sale_id); if (s) w.push(['sales', Object.assign({}, s, { status: 'void', void_reason: 'Ticket T-' + t.short + ' cancelled: ' + why, voided_by: LC.user.name, voided_at: ts })]);
      try { await LC.put(w); H.closeModal(); H.toast('Ticket and sale cancelled'); H.render(); } catch (e) { H.toast(e.message); }
    };
  }

  /* ================= FEEDBACK & COMPLAINTS ================= */
  function feedback(H) {
    const D = H.D; const all = (D.feedback || []).slice().sort((a, b) => (a.ts < b.ts ? 1 : -1)); const users = D.users || []; const st = (D.settings && D.settings.client) || {};
    pageSub('From the client app · the right person is told, the client sees the answer in the app');
    const rated = all.filter((f) => f.rating); const avg = rated.length ? LC.sum(rated, 'rating') / rated.length : 0;
    const open = all.filter((f) => f.status !== 'done');
    $('#page').innerHTML = `<section class="kpis">
      ${H.kpi('New', N(all.filter((f) => f.status === 'new').length), 'not yet opened', 'var(--bad)', LCX.ico('feedback'))}
      ${H.kpi('Being handled', N(all.filter((f) => f.status === 'doing' || f.status === 'seen').length), 'seen or in progress', 'var(--warn-hi)', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}
      ${H.kpi('Resolved', N(all.filter((f) => f.status === 'done').length), 'answered and closed', 'var(--good)', '<path d="M5 12.5l4.5 4.5L19 7.5"/>')}
      ${H.kpi('Average rating', avg ? avg.toFixed(1) + ' ★' : '—', rated.length + ' ratings', '#f5b301', '<path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8Z"/>')}
      ${H.kpi('Complaints', N(all.filter((f) => f.kind === 'complaint').length), Math.round((all.filter((f) => f.kind === 'complaint').length / Math.max(1, all.length)) * 100) + '% of all messages', 'var(--bb)', '<path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9"/>')}
      ${H.kpi('Praise', N(all.filter((f) => f.kind === 'praise').length), 'thank-yous', 'var(--teal)', '<path d="M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 17.8 20H7"/>')}</section>
      <section class="grid g21" style="margin-top:16px"><div class="card"><div class="card-h"><div><h2>What clients talk about</h2><p>Messages by area, coloured by type</p></div></div><div class="legend"><span><i style="background:var(--bad)"></i>Complaint</span><span><i style="background:var(--warn-hi)"></i>Suggestion</span><span><i style="background:var(--navy2)"></i>Feedback</span><span><i style="background:var(--good)"></i>Praise</span></div><div id="fCats" class="fcats"></div></div>
        <div class="card"><div class="card-h"><div><h2>Star ratings</h2><p>${rated.length} clients gave a rating</p></div></div><div id="fStars" class="fstars"></div></div></section>
      <section class="card" style="margin-top:16px"><div class="sub-h"><h2>Messages</h2><div class="tools">${H.sel('fS', FF.status, [['open', 'Open (not resolved)'], ['', 'All'], ['new', 'New'], ['doing', 'Being handled'], ['done', 'Resolved']])}${H.sel('fC', FF.cat, [['', 'All areas']].concat(Object.entries(CATS)))}${H.sel('fK', FF.kind, [['', 'All types']].concat(Object.entries(KINDS)))}</div></div><div id="fList" class="fblist"></div></section>`;
    const kc = { complaint: 'var(--bad)', idea: 'var(--warn-hi)', feedback: 'var(--navy2)', praise: 'var(--good)' };
    const cats = Object.keys(CATS).map((k) => ({ k, rows: all.filter((f) => f.cat === k) })).filter((x) => x.rows.length).sort((a, b) => b.rows.length - a.rows.length); const mx = Math.max(1, ...cats.map((x) => x.rows.length));
    $('#fCats').innerHTML = cats.map((x) => `<div class="fcat"><span class="fcat-l">${E(CATS[x.k])}</span><span class="fcat-b" style="width:${(x.rows.length / mx) * 100}%">${Object.keys(KINDS).map((k) => { const n = x.rows.filter((f) => f.kind === k).length; return n ? `<i style="flex:${n};background:${kc[k]}" title="${E(KINDS[k])}: ${n}"></i>` : ''; }).join('')}</span><b>${x.rows.length}</b></div>`).join('') || '<div class="empty">No messages yet.</div>';
    $('#fStars').innerHTML = [5, 4, 3, 2, 1].map((n) => { const c = rated.filter((f) => f.rating === n).length; return `<div class="fstar"><span>${'★'.repeat(n)}<em>${'★'.repeat(5 - n)}</em></span><span class="fs-b"><i style="width:${rated.length ? (c / rated.length) * 100 : 0}%"></i></span><b>${c}</b></div>`; }).join('') + `<div class="favg"><b>${avg ? avg.toFixed(1) : '—'}</b><span>out of 5</span></div>`;
    const who = (id) => (users.find((u) => u.id === id) || {}).name || '';
    const draw = () => {
      const rows = all.filter((f) => (FF.status === 'open' ? f.status !== 'done' : !FF.status || f.status === FF.status) && (!FF.cat || f.cat === FF.cat) && (!FF.kind || f.kind === FF.kind));
      $('#fList').innerHTML = rows.map((f) => { const wt = 'La Cadie ' + (KINDS[f.kind] || '').toLowerCase() + ' ' + f.no + ' (' + CATS[f.cat] + ') from ' + f.name + ' ' + fmtPhone(f.phone) + ':\n' + f.text + '\nPlease act and reply in the dashboard.'; return `<article class="fbc ${f.status}" data-f="${f.id}"><div class="fbc-h"><span class="fbk" style="background:${kc[f.kind]}">${E(KINDS[f.kind] || f.kind)}</span><b>${E(f.no)} · ${E(CATS[f.cat] || f.cat)}</b>${f.rating ? `<span class="fbr">${'★'.repeat(f.rating)}</span>` : ''}<span class="tag ${FST[f.status] ? FST[f.status][1] : ''}">${FST[f.status] ? FST[f.status][0] : E(f.status)}</span><span class="muted fbt">${H.shortDay(f.date)} ${LC.time(f.ts)}</span></div>
        <p class="fbx">${E(f.text)}</p><div class="fbm"><span>${E(f.name)} · ${E(LC.cardNo({ cno: f.cno }) || '')} · ${E(fmtPhone(f.phone))}</span>${f.phone ? `<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${LC.wa(f.phone)}?text=${encodeURIComponent('Hello ' + (f.name || '').split(' ')[0] + ', this is La Cadie about your message ' + f.no + '. ')}">${H.svg('whatsapp')}Client</a>` : ''}${st.manager_wa ? `<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${LC.wa(st.manager_wa)}?text=${encodeURIComponent(wt)}">${H.svg('whatsapp')}Manager</a>` : ''}${st.director_wa ? `<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${LC.wa(st.director_wa)}?text=${encodeURIComponent(wt)}">${H.svg('whatsapp')}Director</a>` : ''}</div>
        ${(f.replies || []).map((x) => `<div class="fbrep"><b>${E(x.by)}</b> · ${H.shortDay(String(x.ts).slice(0, 10))} ${LC.time(x.ts)}${x.to_client === false ? ' · <i>staff note</i>' : ' · <i>seen by the client</i>'}<br>${E(x.text)}</div>`).join('')}
        <div class="fbact"><label>Responsible ${H.sel('fa' + f.id, f.assign || '', [['', 'Nobody yet']].concat(users.filter((u) => u.active !== false).map((u) => [u.id, u.name + ' (' + u.role + ')'])))}</label>
          <input class="inp" id="fr${f.id}" placeholder="Answer the client (they see it in the app)…"><label class="chk"><input type="checkbox" id="fn${f.id}"> staff note only</label>
          <button class="btn sm primary" data-rep="${f.id}">Send</button>${f.status !== 'doing' && f.status !== 'done' ? `<button class="btn sm" data-st="${f.id}:doing">Working on it</button>` : ''}${f.status !== 'done' ? `<button class="btn sm good" data-st="${f.id}:done">Resolved</button>` : `<button class="btn sm" data-st="${f.id}:doing">Re-open</button>`}</div></article>`; }).join('') || '<div class="empty">Nothing here. Clients send feedback from the La Cadie app (Feedback tab).</div>';
      const save = async (f, ch, msg) => { try { await LC.put([['feedback', Object.assign({}, f, ch)]].concat((D.notes || []).filter((n) => n.ref === f.id && !n.read).map((n) => ['notes', Object.assign({}, n, { read: true })]))); if (msg) H.toast(msg); H.render(); } catch (e) { H.toast(e.message); } };
      rows.forEach((f) => { const s = $('#fa' + f.id); if (s) s.onchange = () => save(f, { assign: s.value, status: f.status === 'new' ? 'seen' : f.status, assigned_by: LC.user.name }, s.value ? 'Given to ' + who(s.value) : 'Unassigned'); });
      $$('[data-rep]').forEach((b) => (b.onclick = () => { const f = all.find((x) => x.id === b.dataset.rep); const t = $('#fr' + f.id).value.trim(); if (!t) return H.toast('Type the answer first.'); save(f, { replies: (f.replies || []).concat([{ ts: LC.iso(new Date()), by: LC.user.name, text: t, to_client: !$('#fn' + f.id).checked }]), status: f.status === 'new' ? 'doing' : f.status }, $('#fn' + f.id).checked ? 'Note saved' : 'Sent · the client sees it in the app'); }));
      $$('[data-st]').forEach((b) => (b.onclick = () => { const [id, v] = b.dataset.st.split(':'); const f = all.find((x) => x.id === id); save(f, { status: v, [v === 'done' ? 'done_ts' : 'doing_ts']: LC.iso(new Date()), [v === 'done' ? 'done_by' : 'doing_by']: LC.user.name }, v === 'done' ? 'Marked resolved' : 'Marked as being handled'); }));
      $$('.fbc.new').forEach((el) => { const f = all.find((x) => x.id === el.dataset.f); if (f) el.addEventListener('mouseenter', () => { if (f.status === 'new' && !f._seen) { f._seen = true; LC.put([['feedback', Object.assign({}, f, { status: 'seen', seen_by: LC.user.name, seen_ts: LC.iso(new Date()) })]]).catch(() => { }); } }, { once: true }); });
    };
    draw();
    $('#fS').onchange = (e) => { FF.status = e.target.value; draw(); };
    $('#fC').onchange = (e) => { FF.cat = e.target.value; draw(); };
    $('#fK').onchange = (e) => { FF.kind = e.target.value; draw(); };
    void open;
  }

  /* ================= CLIENT APP & PAYMENT LINKS (director) ================= */
  let CFG = null;
  function clientapp(H) {
    const D = H.D; const st = Object.assign({}, (D.settings && D.settings.client) || {}); const base = location.origin; const users = (D.users || []).filter((u) => u.active !== false);
    pageSub('The client app, how payments come in, payment links to share and who handles feedback');
    const links = (D.paylinks || []).slice().sort((a, b) => (a.ts < b.ts ? 1 : -1)); const mode = (D.pay || {}).mode || 'manual';
    const svcs = LC.services(null);
    $('#page').innerHTML = `<section class="grid g21"><div class="card"><div class="card-h"><div><h2>The La Cadie client app</h2><p>Clients open the link on their phone and add it to the home screen. Free: no App Store, no Play Store.</p></div></div>
        <div class="appq"><div class="qbox">${LCQR.svg(base + '/join', 200)}<span class="qlab">Scan to join</span></div><div><ol class="steps2"><li>The client scans this QR with the phone camera (or opens <code>${E(base)}/client</code>).</li><li>They create an account with their phone number and a 4-digit PIN. A client already on the register keeps the same card number.</li><li>iPhone: <b>Share → Add to Home Screen</b>. Android: <b>⋮ → Install app</b>.</li><li>They top up, book, pay ahead and send feedback. At La Cadie they show the QR card at the till.</li></ol>
        <div class="tools" style="margin-top:10px"><button class="btn primary" id="caPoster">${H.svg('reports')}Print the “Join the app” poster</button><button class="btn" data-copy="${E(base)}/client">Copy the app link</button><a class="btn" href="/client" target="_blank" rel="noopener">Open the app</a><a class="btn" href="/desk" target="_blank" rel="noopener">Open the Desk</a></div></div></div></div>
      <div class="card"><div class="card-h"><div><h2>Should every client scan a QR to join?</h2><p>The owner's idea, reasoned</p></div></div><div class="reason"><p><b>Yes, as a poster at the gate, the till and the cash point</b>: one scan opens the sign-up page, so joining takes a minute and nobody types a web address.</p><p><b>Not as the only way in.</b> Walk-ins who only want one game still pay cash or buy a cash point ticket. The app is for regulars, teams and parents who top up once and come often.</p><p><b>Check the phone at the first visit.</b> SMS codes cost money, so the attendant taps “Verified” on the Desk the first time the client comes.</p></div></div></section>
      <section class="card" style="margin-top:16px"><div class="card-h"><div><h2>How clients pay</h2><p>Choose how the wallet top-ups, bookings and payment links collect money. You can change it any time.</p></div></div>
        <div class="modes">${[['demo', 'Practice', 'Simulated PIN prompt on the screen. Nothing is paid. Only on the practice copy.', 'Free'], ['manual', 'MoMo to the owner\'s number', 'Works today. The client sends MoMo to the number below and types the transaction ID. The accountant confirms it on the Client wallets page.', 'Free · normal MoMo charges'], ['mtn', 'MTN MoMo prompt (automatic)', 'The client types the number, a PIN prompt pops up on that phone, the money lands in La Cadie\'s MoMo business account and the wallet goes up by itself. Works the same on iPhone and Android.', 'Needs an MTN MoMo business (merchant) account and API keys'], ['pesapal', 'Pesapal checkout', 'MTN, Airtel, Visa and Mastercard on one page. Pesapal pays La Cadie\'s bank account and tells the system when each payment is complete.', 'Needs a Pesapal merchant account · Pesapal fee per payment']].map(([k, t, d, c]) => `<button class="mode ${mode === k ? 'on' : ''}" data-mode="${k}" ${k === 'demo' && !(LC.server && LC.server.demo) ? 'disabled' : ''}><b>${t}</b><span>${d}</span><em>${c}</em></button>`).join('')}</div>
        <div id="cfgBox" style="margin-top:14px"><div class="empty">Loading the payment settings…</div></div></section>
      <section class="card" style="margin-top:16px"><div class="sub-h"><div><h2>Payment links</h2><p class="muted" style="margin:2px 0 0">Share on WhatsApp or show the QR. The client types their number, approves, and the money is recorded under their name (in their wallet, or for the service).</p></div><button class="btn lime" id="plNew">${H.svg('whatsapp')}New payment link</button></div>
        <div class="links">${links.map((l) => { const url = base + '/pay/' + l.code; return `<div class="plink ${l.status !== 'open' ? 'off' : ''}"><div class="qbox sm">${LCQR.svg(url, 120)}</div><div class="pl-m"><b>${E(l.title)}</b><span>${l.amount ? M(l.amount) : 'Client chooses the amount'} · ${l.kind === 'service' ? 'for a service' : 'into the wallet'}${l.once ? ' · one payment' : ''}</span><code>${E(url)}</code><span class="pl-s"><b>${l.paid_n || 0}</b> paid · ${M(l.paid_total || 0)}${l.last_paid ? ' · last ' + H.shortDay(l.last_paid.slice(0, 10)) : ''}</span>
          <div class="tools"><button class="btn sm" data-copy="${E(url)}">Copy</button><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Pay La Cadie: ' + l.title + (l.amount ? ' (' + M(l.amount) + ')' : '') + '\n' + url)}">${H.svg('whatsapp')}Share</a><a class="btn sm" href="${E(url)}" target="_blank" rel="noopener">Open</a><button class="btn sm" data-tog="${l.id}">${l.status === 'open' ? 'Close link' : 'Re-open'}</button></div></div></div>`; }).join('') || '<div class="empty">No payment links yet.</div>'}</div></section>
      <section class="card" style="margin-top:16px" id="alertBox"><div class="empty">Loading the phone alerts…</div></section>
      <section class="card" style="margin-top:16px"><div class="card-h"><div><h2>Who is told about feedback and complaints</h2><p>The responsible person sees it first (on the dashboard, or on the till phone if they are an attendant). The client can also WhatsApp the numbers below in one tap.</p></div></div>
        <div class="form-grid"><div class="fld"><label for="caMn">Manager's name</label><input id="caMn" value="${E(st.manager_name || '')}" placeholder="e.g. Facility manager"></div><div class="fld"><label for="caMw">Manager's institutional WhatsApp</label><input id="caMw" value="${E(st.manager_wa || '')}" inputmode="tel" placeholder="07XX XXX XXX"></div>
        <div class="fld"><label for="caDn">Director's name</label><input id="caDn" value="${E(st.director_name || '')}" placeholder="Director"></div><div class="fld"><label for="caDw">Director's WhatsApp</label><input id="caDw" value="${E(st.director_wa || '')}" inputmode="tel"></div>
        <div class="fld"><label for="caOf">Office phone shown in the app (optional)</label><input id="caOf" value="${E(st.office_phone || '')}" inputmode="tel"></div></div>
        <h4 style="margin:14px 0 8px">Responsible person per area</h4><div class="form-grid">${Object.entries(CATS).map(([k, l]) => `<div class="fld"><label for="rs${k}">${E(l)}</label>${H.sel('rs' + k, (st.resp || {})[k] || '', [['', 'The director']].concat(users.map((u) => [u.id, u.name + ' (' + u.role + ')'])))}</div>`).join('')}</div>
        <div class="tools" style="margin-top:12px"><button class="btn primary" id="caSave">Save</button></div></section>`;
    $$('[data-copy]').forEach((b) => (b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); H.toast('Copied'); } catch (e) { H.toast(b.dataset.copy); } }));
    $('#caPoster').onclick = () => poster(base + '/join');
    $('#caSave').onclick = async () => {
      const c = { manager_name: $('#caMn').value.trim(), manager_wa: $('#caMw').value.trim(), director_name: $('#caDn').value.trim(), director_wa: $('#caDw').value.trim(), office_phone: $('#caOf').value.trim(), resp: {} };
      Object.keys(CATS).forEach((k) => { const v = $('#rs' + k).value; if (v) c.resp[k] = v; });
      try { await LC.put([['settings', Object.assign({}, D.settings, { client: c })]]); H.toast('Saved'); } catch (e) { H.toast(e.message); }
    };
    $$('[data-tog]').forEach((b) => (b.onclick = async () => { const l = links.find((x) => x.id === b.dataset.tog); try { await LC.put([['paylinks', Object.assign({}, l, { status: l.status === 'open' ? 'closed' : 'open' })]]); H.render(); } catch (e) { H.toast(e.message); } }));
    $('#plNew').onclick = () => linkModal(H, svcs);
    const loadCfg = async () => { try { CFG = await LC.api('GET', 'api/wallet/paycfg'); } catch (e) { CFG = null; $('#cfgBox').innerHTML = `<div class="empty">${E(e.message)}</div>`; return; } cfgForm(H); };
    $$('[data-mode]').forEach((b) => (b.onclick = async () => { try { CFG = await LC.api('POST', 'api/wallet/paycfg', { mode: b.dataset.mode }); await H.refresh(); H.toast('Payments now: ' + b.querySelector('b').textContent); H.render(); } catch (e) { H.toast(e.message); } }));
    loadCfg(); alertsForm(H);
  }
  /* v3.6: the complaint itself pops up on the director's and the manager's phones */
  async function alertsForm(H) {
    let A; try { A = await LC.api('GET', 'api/wallet/alertcfg'); } catch (e) { $('#alertBox').innerHTML = `<div class="empty">${E(e.message)}</div>`; return; }
    const perm = 'Notification' in window ? Notification.permission : 'none';
    const draw = () => {
      $('#alertBox').innerHTML = `<div class="card-h"><div><h2>Phone alerts: the full complaint on the director's and manager's phones</h2><p>Free. Sent by the system itself the moment a client sends feedback, books in the app, or says they paid by MoMo. The client does not need to press anything.</p></div></div>
        <div class="alerts">
          <div class="al"><label class="chk big"><input type="checkbox" id="alP" ${A.ntfy_on ? 'checked' : ''}> <b>Push notification (free ntfy app)</b></label>
            <ol class="steps2"><li>On each phone install <b>ntfy</b> (Play Store / App Store, free).</li><li>In ntfy tap <b>+</b> and subscribe to this topic:</li></ol>
            <div class="copyrow"><code id="alTopic">${E(A.ntfy_topic)}</code><button class="btn sm" data-copy="${E(A.ntfy_topic)}">Copy</button></div>
            <p class="muted" style="font-size:12.5px">Keep the topic secret: anyone who knows it can read the alerts. Works on Android and iPhone.</p></div>
          <div class="al"><label class="chk big"><input type="checkbox" id="alE" ${A.email_on ? 'checked' : ''}> <b>Email</b></label>
            <div class="form-grid" style="grid-template-columns:1fr 1fr"><div class="fld"><label for="alF">Send from (a Gmail account)</label><input id="alF" value="${E(A.email_from)}" placeholder="lacadie.alerts@gmail.com"></div><div class="fld"><label for="alW">Gmail app password</label><input id="alW" value="${E(A.email_pass)}" placeholder="16 letters from Google"></div>
            <div class="fld" style="grid-column:1/-1"><label for="alT">Send to (director, manager: separate with commas)</label><input id="alT" value="${E(A.email_to)}" placeholder="director@…, manager@…"></div></div>
            <p class="muted" style="font-size:12.5px">The app password comes from Google: Google account → Security → 2-Step Verification → App passwords. It stays on the server.</p></div>
          <div class="al"><b>Send an alert for</b><div class="stack" style="margin-top:8px"><label class="chk"><input type="checkbox" id="alK1" ${A.on.feedback !== false ? 'checked' : ''}> Feedback and complaints</label><label class="chk"><input type="checkbox" id="alK2" ${A.on.appbook !== false ? 'checked' : ''}> Bookings made in the app</label><label class="chk"><input type="checkbox" id="alK3" ${A.on.momocheck !== false ? 'checked' : ''}> MoMo payments to confirm</label></div>
            <div style="margin-top:14px"><b>This computer or phone</b><p class="muted" style="font-size:12.5px;margin:4px 0 8px">While the dashboard is open it also pops up the alert here.</p>${perm === 'granted' ? '<span class="tag ok">On for this device</span>' : perm === 'denied' ? '<span class="tag bad">Blocked in this browser\'s settings</span>' : perm === 'none' ? '<span class="tag">Not supported here</span>' : '<button class="btn sm" id="alBr">Allow pop-ups on this device</button>'}${!window.isSecureContext ? '<p class="muted" style="font-size:12px">(needs the https online system, or localhost)</p>' : ''}</div></div>
        </div>
        <div class="tools" style="margin-top:12px"><button class="btn primary" id="alSave">Save</button><button class="btn" id="alTest">Send a test alert</button></div>
        ${(A.log || []).length ? `<div class="tbl-wrap" style="margin-top:12px"><table class="t"><thead><tr><th>When</th><th>Alert</th><th>Result</th></tr></thead><tbody>${A.log.map((l) => `<tr><td>${H.shortDay(l.ts.slice(0, 10))} ${LC.time(l.ts)}</td><td>${E(l.title)}</td><td>${E(l.result)}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
      $$('#alertBox [data-copy]').forEach((b) => (b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); H.toast('Copied'); } catch (e) { H.toast(b.dataset.copy); } }));
      const body = () => ({ ntfy_on: $('#alP').checked, email_on: $('#alE').checked, email_from: $('#alF').value, email_pass: $('#alW').value, email_to: $('#alT').value, on: { feedback: $('#alK1').checked, appbook: $('#alK2').checked, momocheck: $('#alK3').checked } });
      $('#alSave').onclick = async () => { try { A = await LC.api('POST', 'api/wallet/alertcfg', body()); H.toast('Phone alerts saved'); draw(); } catch (e) { H.toast(e.message); } };
      $('#alTest').onclick = async () => { try { await LC.api('POST', 'api/wallet/alertcfg', body()); const r = await LC.api('POST', 'api/wallet/alerttest', {}); H.toast('Test: ' + r.result.join(', ')); A = await LC.api('GET', 'api/wallet/alertcfg'); draw(); } catch (e) { H.toast(e.message); } };
      const br = $('#alBr'); if (br) br.onclick = async () => { try { await Notification.requestPermission(); } catch (e) { } draw(); };
    };
    draw();
  }
  /* while the dashboard is open, new complaints, app bookings and MoMo checks pop up on this device */
  (function watch() {
    let seen = null;
    setInterval(() => {
      const H = window.LCDASH; if (!H || !H.D || !LC.user) return; const notes = (H.D.notes || []).filter((n) => ['feedback', 'appbook', 'momocheck'].indexOf(n.kind) >= 0 && (n.to === 'director' || LC.user.role !== 'director'));
      if (seen === null) { seen = new Set(notes.map((n) => n.id)); return; }
      notes.filter((n) => !seen.has(n.id) && !n.read).forEach((n) => { seen.add(n.id); try { if ('Notification' in window && Notification.permission === 'granted') new Notification(n.title, { body: n.body, icon: 'img/icon-192.png', tag: n.id }); } catch (e) { } H.toast(n.title); });
    }, 15000);
  })();
  function cfgForm(H) {
    const c = CFG; const m = c.mode;
    $('#cfgBox').innerHTML = `<div class="form-grid"><div class="fld"><label for="pcO">Owner's MoMo number (money goes here)</label><input id="pcO" value="${E(c.owner_momo)}" inputmode="tel"></div><div class="fld"><label for="pcN">Name the client sees</label><input id="pcN" value="${E(c.owner_name)}"></div>
      <div class="fld" style="grid-column:1/-1"><label for="pcU">Public address of the online system (for MTN / Pesapal call-backs)</label><input id="pcU" value="${E(c.public_url)}" placeholder="https://lacadie.pythonanywhere.com"></div></div>
      ${m === 'mtn' ? `<h4 style="margin:12px 0 6px">MTN MoMo Collection API</h4><div class="form-grid"><div class="fld"><label for="pmE">Environment</label>${H.sel('pmE', c.mtn.env, [['sandbox', 'Sandbox (free test)'], ['production', 'Live (real money)']])}</div><div class="fld"><label for="pmS">Subscription key (Ocp-Apim)</label><input id="pmS" value="${E(c.mtn.sub)}"></div><div class="fld"><label for="pmU">API user (X-Reference-Id)</label><input id="pmU" value="${E(c.mtn.user)}"></div><div class="fld"><label for="pmK">API key</label><input id="pmK" value="${E(c.mtn.key)}"></div></div>` : ''}
      ${m === 'pesapal' ? `<h4 style="margin:12px 0 6px">Pesapal API 3.0</h4><div class="form-grid"><div class="fld"><label for="ppE">Environment</label>${H.sel('ppE', c.pesapal.env, [['sandbox', 'Sandbox (test)'], ['production', 'Live']])}</div><div class="fld"><label for="ppK">Consumer key</label><input id="ppK" value="${E(c.pesapal.key)}"></div><div class="fld"><label for="ppS">Consumer secret</label><input id="ppS" value="${E(c.pesapal.secret)}"></div></div>` : ''}
      <div class="tools" style="margin-top:10px"><button class="btn primary" id="pcSave">Save payment settings</button></div>
      <p class="muted" style="font-size:12.5px;margin-top:10px">${m === 'mtn' || m === 'pesapal' ? 'A free PythonAnywhere account can only call websites on its allow list: ask PythonAnywhere to add ' + (m === 'mtn' ? 'proxy.momoapi.mtn.com (and sandbox.momodeveloper.mtn.com)' : 'pay.pesapal.com (and cybqa.pesapal.com)') + ', or use a paid account. Keys stay on the server: phones never see them.' : m === 'manual' ? 'Nothing to set up: clients send MoMo to the number above and you confirm the transaction IDs on the Client wallets page.' : 'Practice copy: every payment is simulated.'}</p>`;
    $('#pcSave').onclick = async () => {
      const b = { owner_momo: $('#pcO').value, owner_name: $('#pcN').value, public_url: $('#pcU').value };
      if ($('#pmE')) b.mtn = { env: $('#pmE').value, sub: $('#pmS').value, user: $('#pmU').value, key: $('#pmK').value };
      if ($('#ppE')) b.pesapal = { env: $('#ppE').value, key: $('#ppK').value, secret: $('#ppS').value };
      try { CFG = await LC.api('POST', 'api/wallet/paycfg', b); await H.refresh(); H.toast('Payment settings saved'); cfgForm(H); } catch (e) { H.toast(e.message); }
    };
  }
  function linkModal(H, svcs) {
    const st = { kind: 'wallet', svc: 'turf120', amount: 0 };
    const draw = () => {
      const s = svcs.find((x) => x.key === st.svc) || svcs[0];
      H.modal(`<h3>New payment link</h3><p class="muted">Send it to a client on WhatsApp, or show its QR. They type their number and approve on their phone.</p>
        <div class="form-grid" style="margin-top:12px"><div class="fld"><label for="plK">The money is for</label>${H.sel('plK', st.kind, [['wallet', 'The client\'s wallet (any use)'], ['service', 'A service (prepaid, used at check-in)']])}</div>
        ${st.kind === 'service' ? `<div class="fld"><label for="plS">Service</label>${H.sel('plS', st.svc, svcs.map((x) => [x.key, FACN[x.fac] + ' · ' + x.label + ' · ' + N(x.list)]))}</div>` : ''}
        <div class="fld"><label for="plT">Title the client sees</label><input id="plT" value="${E(st.kind === 'service' ? FACN[s.fac] + ' · ' + s.label : 'Top up your La Cadie wallet')}"></div>
        <div class="fld"><label for="plA">Amount (UGX) · 0 = the client chooses</label><input id="plA" type="number" min="0" value="${st.kind === 'service' ? s.list : st.amount}"></div>
        <div class="fld" style="grid-column:1/-1"><label for="plN">Note (optional)</label><input id="plN" placeholder="e.g. Saturday 7pm booking for Old Boys FC"></div>
        <div class="fld"><label class="chk"><input type="checkbox" id="plO"> Close the link after one payment</label></div></div>
        <div class="modal-acts"><button class="btn" data-x="close">Cancel</button><button class="btn primary" data-x="go">Make the link</button></div>`);
      $('#plK').onchange = (e) => { st.kind = e.target.value; draw(); };
      const ps = $('#plS'); if (ps) ps.onchange = (e) => { st.svc = e.target.value; draw(); };
      $('#modalIn [data-x="close"]').onclick = H.closeModal;
      $('#modalIn [data-x="go"]').onclick = async () => {
        const code = 'P' + LC.code(5); const amt = Math.max(0, Math.round(+$('#plA').value || 0));
        if (st.kind === 'service' && !amt) return H.toast('A service link needs an amount.');
        const row = { id: 'pl' + LC.uid(), code, title: $('#plT').value.trim() || 'Pay La Cadie', kind: st.kind, amount: amt, note: $('#plN').value.trim(), once: $('#plO').checked, status: 'open', ts: LC.iso(new Date()), date: LC.today(), by: LC.user.name, paid_n: 0, paid_total: 0 };
        if (st.kind === 'service') { const s2 = svcs.find((x) => x.key === st.svc); row.svc = { fac: s2.fac, kind: s2.kind, mins: s2.mins || null, band: s2.band || null, heads: 1, cost: s2.cost || 0, label: s2.label }; }
        try { await LC.put([['paylinks', row]]); H.closeModal(); H.toast('Link ready: ' + location.origin + '/pay/' + code); H.render(); } catch (e) { H.toast(e.message); }
      };
    };
    draw();
  }
  function poster(url) {
    const w = window.open('', '_blank'); if (!w) return;
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Join the La Cadie app</title><style>@font-face{font-family:P;src:url('${location.origin}/fonts/Poppins-Bold.ttf')}body{margin:0;font-family:P,Arial,sans-serif;color:#0b1f4b}.p{width:190mm;margin:10mm auto;border-radius:12mm;overflow:hidden;border:2px solid #0b1f4b}.h{background:linear-gradient(135deg,#0b1f4b,#1f5e58);color:#fff;padding:12mm;text-align:center}.h img{height:22mm}.h h1{font-size:30pt;margin:6mm 0 2mm}.h p{font-size:14pt;margin:0;color:#c9e24a}.b{padding:10mm;text-align:center}.q{width:110mm;margin:0 auto}.q svg{width:100%;height:auto}.s{display:flex;gap:6mm;justify-content:center;margin-top:8mm;font-size:12pt}.s div{flex:1;background:#f0f5e4;border-radius:5mm;padding:5mm}.s b{display:block;font-size:20pt;color:#4f7d0b}.u{font-size:12pt;color:#4d5d75;margin-top:6mm}</style></head><body><div class="p"><div class="h"><img src="${location.origin}/img/logo-white.png"><h1>Get the La Cadie app</h1><p>Wallet · QR card · bookings · feedback</p></div><div class="b"><div class="q">${LCQR.svg(url, 420)}</div><div class="s"><div><b>1</b>Scan with your phone camera</div><div><b>2</b>Create your account (phone + PIN)</div><div><b>3</b>Add to Home Screen</div></div><p class="u">${url}</p></div></div><script>setTimeout(()=>print(),600)<\/script></body></html>`);
    w.document.close();
  }

  window.LCX = { wallets, tickets, feedback, clientapp, ico: (k) => (window.LCDASH && LCDASH.ICO[k]) || '' };
})();
