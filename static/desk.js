/* La Cadie Desk (v3.5) - for the attendants and the cash point.
   Check in:   scan a client's app card or a cash point ticket (phone camera opens /q/<code>), or search the name / card number.
               The client's wallet pays, a booking or prepaid service is used, or a member checks in.
   Cash point: take the money once and give a QR ticket for the activity; the till scans it to let the person in.
   Top up:     cash paid at La Cadie goes into a client's wallet.
   Today:      tickets sold vs checked in, wallet check-ins and top-ups. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const E = LC.esc, M = LC.money, N = LC.num;
  const FACN = { aerobics: 'Aerobics', basketball: 'Basketball', turf: 'Football Turf', venue: 'Events & Venue' };
  const FACC = { aerobics: 'var(--aer)', basketball: 'var(--bb)', turf: 'var(--turf)', venue: 'var(--venue)' };
  const I = {
    scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/>',
    ticket: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4Z"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2Z"/><circle cx="16" cy="14.5" r="1.3"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6"/>', back: '<path d="M15 5l-7 7 7 7"/>',
    till: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 18h4"/>', print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>',
    wa: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19Z"/><path d="M9 9.5c0 2.5 2 4.5 4.5 4.5l1-1.2 1.8.8-.3 1.4c-3.6.5-7.6-3.5-7.1-7.1l1.4-.3.8 1.8Z"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', out: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>',
  };
  const ic = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k] || ''}</svg>`;
  let D = null, tab = 'checkin', cur = null, busy = false, qText = '';
  const CH = { key: 'bb', heads: 1 };
  const CP = { key: 'bb', heads: 1, name: '', phone: '', pay: 'cash', ref: '', last: null, card: null };
  const TU = { cid: null, amt: 20000, method: 'cash', ref: '', q: '' };
  /* v3.6: this till's activity (one scan = checked in), tickets scanned while offline, scans that matched nothing */
  const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
  let ACT = ls.get('lcd_act', 'ask');
  const actSvc = (c) => (ACT === 'ask' ? null : LC.services(c || null).find((x) => x.key === ACT) || null);
  const actFac = () => { const a = actSvc(); return a ? a.fac : null; };
  const queue = () => ls.get('lcd_queue', []); const setQueue = (q) => ls.set('lcd_queue', q);
  const conflicts = () => ls.get('lcd_conflicts', []);
  function badScan(code) {
    const k = 'lcd_bad_' + LC.today(); const list = ls.get(k, []); if (list.indexOf(code) >= 0) return; list.push(code); ls.set(k, list);
    LC.put([['notes', { id: 'n' + LC.uid(), ts: LC.iso(new Date()), to: 'director', kind: 'badscan', title: 'A QR code was scanned that is not paid · ' + code, body: 'Scanned by ' + ((LC.user && LC.user.name) || 'staff') + ' at the till. Check who is holding it.', read: false }]]).catch(() => { });
  }
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3600); };
  const sheet = (h) => { $('#sheet').innerHTML = h; $('#sheet').hidden = false; $('#sheetBg').hidden = false; };
  const closeSheet = () => { $('#sheet').hidden = true; $('#sheetBg').hidden = true; };
  $('#sheetBg').onclick = closeSheet;
  const fmtPhone = (p) => { p = LC.normPhone(p || ''); return p.length === 10 ? p.slice(0, 4) + ' ' + p.slice(4, 7) + ' ' + p.slice(7) : p; };
  const pathCode = () => { const m = location.pathname.match(/^\/q\/([A-Za-z0-9-]+)/); return m ? m[1].toUpperCase() : null; };

  boot();
  async function boot() {
    try { await LC.init(); } catch (e) { }
    if (LC.mode !== 'server') { $('#root').innerHTML = `<div class="pinwrap"><img src="img/emblem.png" width="80" alt=""><h2>La Cadie Desk</h2><p class="muted">The desk works with the La Cadie computer or the online system. Open it from the same link as the till.</p></div>`; return; }
    const code = pathCode();
    if (!LC.user) return code ? publicView(code) : pinLogin();
    await load(); if (code) { lookup(code); history.replaceState(null, '', '/desk'); } else render();
    setInterval(async () => { if (!$('#sheet').hidden || busy || (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) return; try { await load(); render(); } catch (e) { } }, 20000);
  }
  async function load() {
    await flushQueue();
    try { D = await LC.load({ from: LC.addDays(LC.today(), -3) }); markQueued(); }
    catch (e) { if (e.status === 401) { LC.logout(); pinLogin(); } throw e; }
  }
  /* tickets checked in while the internet was off are sent as soon as it is back */
  async function flushQueue() {
    let q = queue(); if (!q.length) return; const left = []; const conf = conflicts();
    for (const x of q) {
      try { await LC.api('POST', 'api/desk/use_ticket', { code: x.code, heads: x.heads, offline_ts: x.ts }); }
      catch (e) { if (!e.status) { left.push(x); continue; } conf.unshift({ code: x.code, short: x.short, ts: x.ts, msg: e.message }); }
    }
    setQueue(left); ls.set('lcd_conflicts', conf.slice(0, 30));
  }
  function markQueued() { const q = queue(); (D.tickets || []).forEach((t) => { const x = q.find((y) => y.id === t.id); if (x && t.status === 'issued') Object.assign(t, { status: 'used', used_ts: x.ts, used_by: (LC.user && LC.user.name) || '', offline: true }); }); }

  /* someone without a staff login opened a QR: show only what is safe to show */
  async function publicView(code) {
    const root = $('#root');
    if (/^[TC]/.test(code) || code.length === 6) {
      try {
        const j = await (await fetch('api/pay/ticket?code=' + encodeURIComponent(code), { cache: 'no-store' })).json(); const t = j.ticket;
        if (j.card) { root.innerHTML = `<div class="pinwrap"><img src="img/emblem.png" width="84" alt=""><h2>La Cadie entry card C-${pad4(j.card.no)}</h2><p class="muted">This card is not paid for yet. Pay at the La Cadie cash point to activate it, then show it at the till.</p><button class="btn wide" id="stLog" style="margin-top:14px">${ic('lock')}La Cadie staff: log in</button></div>`; $('#stLog').onclick = () => pinLogin(code); return; }
        if (t) { root.innerHTML = `<div class="wrap" style="padding-top:24px">${ticketCard(Object.assign({ amount: null }, t))}<p class="center" style="margin-top:14px">${t.status === 'used' ? '<span class="st used">Used</span>' : t.status === 'void' ? '<span class="st void">Cancelled</span>' : '<span class="st issued">Valid · show it at the till</span>'}</p><button class="btn wide" id="stLog" style="margin-top:20px">${ic('lock')}La Cadie staff: log in to check in</button></div>`; $('#stLog').onclick = () => pinLogin(code); return; }
      } catch (e) { }
    }
    root.innerHTML = `<div class="pinwrap"><img src="img/emblem.png" width="84" alt=""><h2>La Cadie card</h2><p class="muted">This QR is a La Cadie client card. Show it to the attendant at the till to check in.</p><button class="btn primary wide" id="stLog">${ic('lock')}La Cadie staff: log in</button><a class="btn wide" style="margin-top:10px" href="/client">Open my La Cadie app</a></div>`;
    $('#stLog').onclick = () => pinLogin(code);
  }
  function pinLogin(code) {
    let pin = '';
    const draw = (err) => {
      $('#root').innerHTML = `<div class="pinwrap"><img src="img/emblem.png" width="74" alt=""><h2 style="margin:10px 0 4px">La Cadie Desk</h2><p class="muted" style="margin:0">Check-in · cash point · top-ups. Log in with your till PIN.</p>
        <div class="pin-dots">${[0, 1, 2, 3].map((i) => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('')}</div><p class="err">${E(err || '')}</p>
        <div class="pinpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map((k) => `<button type="button" data-k="${k}" ${k === '' ? 'disabled style="visibility:hidden"' : ''}>${k}</button>`).join('')}</div>
        ${LC.server && LC.server.demo ? '<p class="hint" style="margin-top:14px">Practice copy · Grace <b>1234</b> · Brian <b>2222</b> · Director <b>9999</b></p>' : ''}</div>`;
      $$('.pinpad [data-k]').forEach((b) => (b.onclick = async () => {
        const k = b.dataset.k; if (k === '⌫') { pin = pin.slice(0, -1); return draw(); } if (pin.length >= 4) return; pin += k; draw();
        if (pin.length === 4) { try { await LC.login({ pin }); await load(); if (code) lookup(code); else render(); } catch (e) { pin = ''; draw(e.message); } }
      }));
    };
    draw();
  }

  /* ================= LAYOUT ================= */
  function render() {
    if (!D) return;
    const tabs = [['checkin', 'Check in', 'scan'], ['cash', 'Cash point', 'ticket'], ['topup', 'Top up', 'wallet'], ['today', 'Today', 'chart']];
    $('#root').className = 'root desk';
    $('#root').innerHTML = `<header class="dtop"><div class="r1"><img src="img/emblem.png" alt=""><div class="t"><b>La Cadie Desk</b><span>${E(LC.user.name)} · ${LC.niceDate(LC.today())}</span></div><a class="ibtn" href="app" aria-label="Open the till" title="Open the till">${ic('till')}</a><button class="ibtn" id="dOut" aria-label="Log out">${ic('out')}</button></div>
      <div class="dseg">${tabs.map(([k, l, i]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${ic(i)}${l}</button>`).join('')}</div>
      <button class="actchip" id="dAct"><span class="at">${ACT === 'ask' ? 'This till: <b>ask each time</b>' : 'This till: <b>' + E(FACN[(actSvc() || {}).fac] || '') + ' · ' + E((actSvc() || {}).label || '') + '</b> · one scan checks in'}</span><span class="ac">Change</span></button>${queue().length ? `<div class="offl">${queue().length} ticket${queue().length > 1 ? 's' : ''} checked in offline · will send when the internet is back</div>` : ''}</header><div class="wrap" id="body"></div>`;
    $$('[data-t]').forEach((b) => (b.onclick = () => { tab = b.dataset.t; cur = null; render(); window.scrollTo(0, 0); }));
    $('#dOut').onclick = () => { LC.logout(); location.href = '/desk'; };
    $('#dAct').onclick = chooseAct;
    ({ checkin, cash, topup, today })[tab]();
  }

  function chooseAct() {
    const sv = LC.services(null);
    sheet(`<h3>What does this till check in?</h3><p class="muted">With an activity chosen, one scan of a client's card checks them in: their booking, paid-ahead item or membership is used first, otherwise this activity is paid from the wallet. Each phone or laptop keeps its own choice.</p>
      <div class="stack">${sv.map((x) => `<button class="payopt ${ACT === x.key ? 'on' : ''}" data-act="${x.key}"><i></i><span><b>${E(FACN[x.fac])} · ${E(x.label)}</b><small>${M(x.unit || x.list)}${x.perHead ? ' per person' : ''}</small></span></button>`).join('')}
      <button class="payopt ${ACT === 'ask' ? 'on' : ''}" data-act="ask"><i></i><span><b>Ask each time</b><small>A scan opens the client: the attendant chooses</small></span></button></div>`);
    $$('[data-act]').forEach((b) => (b.onclick = () => { ACT = b.dataset.act; ls.set('lcd_act', ACT); closeSheet(); render(); toast(ACT === 'ask' ? 'This till asks each time' : 'One scan now checks in for ' + FACN[actSvc().fac]); }));
  }

  /* ================= CHECK IN ================= */
  function find(q) {
    q = String(q || '').trim(); if (!q) return { list: [] };
    const m = q.match(/\/q\/([A-Za-z0-9-]+)/); if (m) q = m[1];
    const up = q.toUpperCase().replace(/[\s-]/g, ''); const cs = D.customers || [];
    if (/^K[A-Z0-9]{10}$/.test(up)) { const c = cs.find((x) => x.qr === up); return c ? { client: c } : { err: 'This card is not on this system (or the client signed up after this page loaded). Pull down to refresh and scan again.' }; }
    const t = (D.tickets || []).find((x) => x.code === up || x.short === up || 'T' + x.short === up); if (t) return { ticket: t };
    const cm = up.match(/^C(\d{1,4})$/); const card = (D.qrcards || []).find((x) => x.code === up || (cm && x.no === +cm[1]));
    if (card) { const act = (D.tickets || []).filter((x) => x.card === card.code && x.status === 'issued').sort((a, b) => (a.ts < b.ts ? 1 : -1))[0]; return act ? { ticket: act, card } : { card }; }
    const cn = up.match(/^(?:LC)?(\d{4,6})$/); if (cn) { const c = cs.find((x) => String(x.cno) === cn[1]); if (c) return { client: c }; }
    if (/^[A-Z0-9]{6}$/.test(up)) { const c = cs.find((x) => x.chk === up); if (c) return { client: c }; }
    return { list: LC.findCustomers(q, 8) };
  }
  async function lookup(q) {
    tab = 'checkin'; qText = q; let r = find(q);
    if (!r.client && !r.ticket && (/^T?[A-Z0-9]{6}$/.test(String(q).toUpperCase()) || /^K/.test(String(q).toUpperCase()))) { try { await load(); r = find(q); } catch (e) { } }
    if (r.card && !r.ticket) { // a blank reusable card: sell on it at the cash point
      if (r.card.status === 'lost') { cur = { type: 'err', msg: 'Card C-' + pad4(r.card.no) + ' was reported lost. Keep it and give it to the office.' }; badScan('C-' + pad4(r.card.no)); return render(); }
      tab = 'cash'; CP.card = r.card.code; CP.last = null; cur = null; render(); toast('Card C-' + pad4(r.card.no) + ' is not paid yet: choose the activity and take the money to activate it'); return;
    }
    if (r.ticket) return autoTicket(r.ticket);
    if (r.client && ACT !== 'ask') return autoClient(r.client);
    if (r.err && /^K/.test(String(q).toUpperCase().replace(/.*\/Q\//, ''))) badScan(String(q).slice(-11));
    if (!r.client && !r.ticket && r.list && !r.list.length && /^[TC]-?[A-Z0-9]{4,7}$/i.test(String(q).trim())) badScan(String(q).trim().toUpperCase());
    cur = r.client ? { type: 'client', id: r.client.id } : r.err ? { type: 'err', msg: r.err } : { type: 'list', list: r.list };
    render();
  }
  const pad4 = (n) => String(n || '').padStart(4, '0');
  /* one scan of a ticket or a card = checked in (works offline too) */
  async function autoTicket(t) {
    if (t.status !== 'issued' || t.valid_to < LC.today()) { cur = { type: 'ticket', id: t.id }; return render(); }
    if (busy) return; busy = true;
    try {
      let u, offline = false;
      try { u = await LC.useTicket(t.code, t.heads); }
      catch (e) {
        if (e.status) throw e;
        if (queue().some((x) => x.id === t.id)) throw new Error('Already checked in on this phone. Do not let them in twice.');
        const q = queue(); q.push({ id: t.id, code: t.code, short: t.short, heads: t.heads, ts: LC.iso(new Date()) }); setQueue(q);
        Object.assign(t, { status: 'used', used_ts: LC.iso(new Date()), used_by: LC.user.name, offline: true }); u = t; offline = true;
      }
      let extra = '';
      if (u.fac === 'turf' && !offline) { const tm = await LC.startTurfTimer({ sale_id: u.sale_id, name: u.name, mins: u.mins, band: u.band, ticket_id: u.id }); extra = '<br>Turf timer started · ends ' + LC.time(tm.end); }
      done((u.card ? 'Card C-' + pad4(u.card_no) : 'Ticket T-' + u.short) + ' checked in', E(FACN[u.fac] || '') + ' · ' + E(u.label) + ' · admit ' + (u.heads || 1) + '<br>Paid at the cash point · ' + M(u.amount) + extra + (u.card ? '<br><b>Keep the card: it goes back to the cash point.</b>' : '') + (offline ? '<br><b>No internet: saved on this phone, it will be sent later.</b>' : ''), offline ? null : { ticket_id: u.id });
    } catch (e) { cur = { type: 'ticket', id: t.id, msg: e.message }; render(); } finally { busy = false; }
  }
  /* one scan of a client's card = checked in: booking, paid-ahead, membership, then this till's activity from the wallet */
  async function autoClient(c) {
    const t = LC.today(); const fac = actFac(); const why = (m) => { cur = { type: 'client', id: c.id, msg: m }; render(); };
    const bks = (D.bookings || []).filter((b) => b.cust_id === c.id && b.status === 'booked' && b.date === t);
    const holds = LC.holdsOf(c.id).filter((h) => !h.booking_id); const mems = (D.memberships || []).filter((m) => m.cust_id === c.id && LC.memberLive(m));
    if (c.app && LC.isApp(c.id) && !c.app.verified) return why('First visit with the app: check the phone number, tap Verified, then check in.');
    if (busy) return; busy = true;
    try {
      const bk = bks.length === 1 ? bks[0] : bks.find((b) => b.fac === fac && bks.filter((x) => x.fac === fac).length === 1);
      if (bks.length && !bk) return why('More than one booking today: choose which one.');
      if (bk) {
        const W = LC.walletBal(c.id); let x = bk; const was = bk.paid;
        if (!bk.paid && !bk.hold) {
          if (W.bal < bk.amount) return why('The booking is not paid and the wallet has only ' + M(W.bal) + ': take cash below.');
          const r = await LC.api('POST', 'api/desk/charge', { cust_id: c.id, sale: { fac: bk.fac, kind: bk.fac === 'turf' ? 'turf' : bk.fac === 'venue' ? 'venue' : 'daily', label: bk.label, list: bk.amount, amount: bk.amount, cost: bk.cost, heads: bk.people || 1, mins: bk.mins, band: bk.band, venue: bk.venue, event: bk.event, booking_id: bk.id } });
          LC.mergeRows('sales', [r.sale]); LC.mergeRows('wallet', [r.entry]); x = Object.assign({}, bk, { paid: true, sale_id: r.sale.id });
        }
        const tm = await LC.startBooking(x); const nb = (LC.data.bookings || []).find((y) => y.id === bk.id) || x;
        return done(c.name + ' checked in', E(FACN[bk.fac]) + ' · ' + E(bk.label) + ' · booked ' + E(bk.time) + (bk.hold ? '<br>Paid in the app' : !was ? '<br>' + M(bk.amount) + ' from the wallet' : '<br>Already paid') + (tm && tm.end ? '<br>Turf timer started · ends ' + LC.time(tm.end) : ''), was ? { booking_id: bk.id } : { sale_id: nb.sale_id });
      }
      const hs = fac ? holds.filter((h) => h.fac === fac) : holds;
      if (hs.length === 1 || (!fac && holds.length === 1)) {
        const w = hs[0] || holds[0]; const r = await LC.api('POST', 'api/desk/use_hold', { id: w.id }); LC.mergeRows('sales', [r.sale]); LC.mergeRows('wallet', [r.entry]); let extra = '';
        if (w.fac === 'turf') { const tm = await LC.startTurfTimer({ sale_id: r.sale.id, name: c.name, phone: c.phone, mins: (w.svc || {}).mins, band: (w.svc || {}).band }); extra = '<br>Turf timer started · ends ' + LC.time(tm.end); }
        return done(c.name + ' checked in', E(FACN[w.fac] || '') + ' · ' + E(w.label || '') + '<br>Paid ahead in the app (' + M(-w.amount) + ')' + extra, { sale_id: r.sale.id });
      }
      const ms = fac ? mems.filter((m) => m.fac === fac) : mems;
      if (ms.length === 1) { const r = await LC.checkin(ms[0], 1); return done(c.name + ' checked in', 'Member · ' + E(ms[0].label) + (r.membership.sessions ? '<br>' + LC.memberLeft(r.membership) + ' sessions left' : ''), { sale_id: r.sale.id }); }
      const s = actSvc(c); if (!s) return why('');
      const q = LC.quote({ fac: s.fac, kind: s.kind, mins: s.mins, band: s.band, heads: 1, cust: c }); const W = LC.walletBal(c.id);
      if (W.bal < q.list) return why('The wallet has ' + M(W.bal) + ', ' + M(q.list) + ' is needed for ' + FACN[s.fac] + '. Top up, or take cash at the till.');
      const r = await LC.api('POST', 'api/desk/charge', { cust_id: c.id, sale: { fac: s.fac, kind: s.kind, label: q.label, list: q.list, amount: q.list, cost: q.cost, heads: 1, mins: s.mins || null, band: s.band || null } });
      LC.mergeRows('sales', [r.sale]); LC.mergeRows('wallet', [r.entry]); let extra = '';
      if (s.fac === 'turf') { const tm = await LC.startTurfTimer({ sale_id: r.sale.id, name: c.name, phone: c.phone, mins: s.mins, band: s.band }); extra = '<br>Turf timer started · ends ' + LC.time(tm.end); }
      done(c.name + ' checked in', E(FACN[s.fac]) + ' · ' + E(q.label) + '<br>' + M(q.list) + ' from the wallet · balance now <b>' + M(r.balance) + '</b>' + extra, { sale_id: r.sale.id });
    } catch (e) { why(e.status ? e.message : 'No internet: wallet payments need the connection. Take cash at the till.'); } finally { busy = false; }
  }
  function checkin() {
    const body = $('#body');
    let h = `<div class="scanbar"><input class="inp" id="dq" placeholder="Card no., ticket code, name or phone" value="${E(cur && cur.type === 'list' ? qText : '')}" autocomplete="off"><button class="btn primary" id="dScan">${ic('scan')}Scan</button></div>`;
    if (!cur) {
      const t = LC.today(); const bk = (D.bookings || []).filter((b) => b.date === t && b.status === 'booked' && (b.src === 'app' || b.hold)).sort((a, b) => (a.time < b.time ? -1 : 1));
      const holds = (D.wallet || []).filter((w) => w.kind === 'hold' && w.status === 'done' && !w.booking_id);
      const fac = actFac(); const wait = (D.tickets || []).filter((x) => x.date === t && x.status === 'issued' && x.valid_to >= t && (!fac || x.fac === fac)).sort((a, b) => (a.ts < b.ts ? -1 : 1)); const cf = conflicts();
      h += `<p class="hint" style="margin:4px 0 14px">Scan with this page, or open the phone <b>Camera</b>, point it at the client's card, the ticket or the reusable QR card and tap the link: ${ACT === 'ask' ? 'this page opens it' : 'they are checked in at once'}.</p>
        ${cf.length ? `<div class="panel pad" style="border-color:var(--bad);margin-bottom:12px"><b style="color:var(--bad)">Checked in offline, but refused when sent</b>${cf.slice(0, 5).map((x) => `<p class="hint" style="margin:4px 0 0">T-${E(x.short || x.code)} · ${LC.time(x.ts)} · ${E(x.msg)}</p>`).join('')}<button class="btn sm" id="cfClr" style="margin-top:8px">Seen</button></div>` : ''}
        <div class="sec"><h2>Paid at the cash point · not yet in${fac ? ' · ' + E(FACN[fac]) : ''}</h2><span class="hint" style="margin:0">${wait.length} waiting · ${LC.sum(wait, 'heads')} people</span></div><div class="panel list res">${wait.slice(0, 30).map((x) => `<div class="row" data-tk="${x.id}"><span class="dot" style="color:${FACC[x.fac]}">${ic('ticket')}</span><div class="mid"><b>${x.card ? 'Card C-' + pad4(x.card_no) : 'T-' + E(x.short)} · ${E(FACN[x.fac])}</b><span>paid ${LC.time(x.ts)} · ${E(x.label)} · admit ${x.heads}</span></div><div class="amt">${N(x.amount)}</div></div>`).join('') || '<div class="empty">Everyone who paid at the cash point is in.</div>'}</div>
        <div class="sec"><h2>Expected today from the app</h2></div><div class="panel list res">${bk.map((b) => `<div class="row" data-cid="${b.cust_id}"><span class="dot" style="color:${FACC[b.fac]}">${ic('ticket')}</span><div class="mid"><b>${E(b.name)}</b><span>${E(b.time)} · ${E(FACN[b.fac])} · ${E(b.label)}</span></div><div class="amt">${N(b.amount)}<small>${b.hold ? '<span class="pill ok">wallet</span>' : '<span class="pill warn">to pay</span>'}</small></div></div>`).join('') || '<div class="empty">No app bookings for today yet.</div>'}</div>
        <div class="sec"><h2>Paid ahead in the app</h2></div><div class="panel list res">${holds.map((w) => `<div class="row" data-cid="${w.cust_id}"><span class="dot" style="color:${FACC[w.fac]}">${ic('wallet')}</span><div class="mid"><b>${E(w.name)}</b><span>${E(FACN[w.fac] || '')} · ${E(w.label || '')} · since ${LC.niceDate(w.date)}</span></div><div class="amt">${N(-w.amount)}</div></div>`).join('') || '<div class="empty">Nothing paid ahead.</div>'}</div>`;
    } else if (cur.type === 'list') {
      h += `<div class="panel list res">${cur.list.map((c) => { const W = LC.walletBal(c.id); return `<div class="row" data-cid="${c.id}"><span class="dot">${ic('user')}</span><div class="mid"><b>${E(c.name)}</b><span>${E(LC.cardNo(c) || '')} · ${E(fmtPhone(c.phone))}${LC.isApp(c.id) ? ' · <span class="pill lime">app</span>' : ''}</span></div><div class="amt">${W.bal || W.rows.length ? N(W.bal) : ''}<small>${W.rows.length ? 'wallet' : ''}</small></div></div>`; }).join('') || '<div class="empty">No one found. Try the card number (LC-1001), the phone or the ticket code.</div>'}</div>`;
    } else if (cur.type === 'err') h += `<div class="panel bigok bigno"><div class="okmark">${ic('x')}</div><h2>Not found</h2><p>${E(cur.msg)}</p></div>`;
    else if (cur.type === 'client') h += clientPanel(D.customers.find((c) => c.id === cur.id));
    else if (cur.type === 'ticket') h += ticketPanel(D.tickets.find((t) => t.id === cur.id));
    else if (cur.type === 'ok') h += `<div class="panel bigok ${cur.bad ? 'bigno' : ''}"><div class="okmark">${ic(cur.bad ? 'x' : 'check')}</div><h2>${E(cur.title)}</h2><p>${cur.sub || ''}</p><button class="btn primary wide" id="dNext">${ic('scan')}Next client</button>${cur.undo && Date.now() - cur.t0 < 10000 ? `<button class="btn wide ghost" id="dUndo" style="margin-top:8px">Undo (wrong person or activity) · <em>10</em></button>` : ''}</div>`;
    body.innerHTML = h;
    const looksCode = (v) => /\/q\/|^[TCK]-?[A-Z0-9]{5,10}$|^LC-?\d+$|^\d{4,6}$|^[A-Z0-9]{6}$/i.test(String(v).trim());
    const dq = $('#dq'); dq.onkeydown = (e) => { if (e.key === 'Enter') { clearTimeout(dq.t); lookup(dq.value); } }; dq.oninput = () => { clearTimeout(dq.t); if (looksCode(dq.value)) return; dq.t = setTimeout(() => { if (dq.value.trim().length >= 2) { const pos = dq.selectionStart; lookup(dq.value).then(() => { const n = $('#dq'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } } }); } }, 450); };
    $('#dScan').onclick = scan;
    $$('[data-cid]').forEach((r) => (r.onclick = () => { cur = { type: 'client', id: r.dataset.cid }; render(); }));
    const nx = $('#dNext'); if (nx) nx.onclick = () => { clearInterval(undoT); cur = null; render(); setTimeout(() => { const q = $('#dq'); if (q) q.focus(); }, 50); };
    const ud = $('#dUndo'); if (ud) ud.onclick = () => act(async () => { clearInterval(undoT); const r = await LC.api('POST', 'api/desk/undo', cur.undo); ['sale', 'entry', 'membership', 'booking', 'ticket'].forEach((k) => { if (r[k]) LC.mergeRows({ sale: 'sales', entry: 'wallet', membership: 'memberships', booking: 'bookings', ticket: 'tickets' }[k], [r[k]]); }); LC.mergeRows('timers', r.timers || []); toast('Undone: nothing was taken'); cur = null; try { await load(); } catch (e) { } render(); });
    if (cur && cur.type === 'ok' && cur.undo) { clearInterval(undoT); undoT = setInterval(() => { const b = $('#dUndo'); if (!b) return clearInterval(undoT); const left = Math.ceil(10 - (Date.now() - cur.t0) / 1000); if (left <= 0) { clearInterval(undoT); b.remove(); } else b.querySelector('em').textContent = left; }, 500); }
    $$('[data-tk]').forEach((r) => (r.onclick = () => { cur = { type: 'ticket', id: r.dataset.tk }; render(); }));
    const cc = $('#cfClr'); if (cc) cc.onclick = () => { ls.set('lcd_conflicts', []); render(); };
    if (cur && cur.type === 'client') bindClient(D.customers.find((c) => c.id === cur.id));
    if (cur && cur.type === 'ticket') bindTicket(D.tickets.find((t) => t.id === cur.id));
  }
  const svcList = (c) => LC.services(c);
  function clientPanel(c) {
    if (!c) return '<div class="empty">Client not found.</div>';
    const W = LC.walletBal(c.id); const app = LC.isApp(c.id); const t = LC.today(); const ver = c.app && c.app.verified;
    const bks = (D.bookings || []).filter((b) => b.cust_id === c.id && b.status === 'booked' && b.date <= t && b.date >= LC.addDays(t, -1)).sort((a, b) => (a.time < b.time ? -1 : 1));
    const later = (D.bookings || []).filter((b) => b.cust_id === c.id && b.status === 'booked' && b.date > t).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1)).slice(0, 3);
    const holds = LC.holdsOf(c.id).filter((h) => !h.booking_id); const mems = (D.memberships || []).filter((m) => m.cust_id === c.id && LC.memberLive(m));
    const svcs = svcList(c); const s = svcs.find((x) => x.key === CH.key) || svcs[0]; const heads = s.perHead ? CH.heads : 1; const q = LC.quote({ fac: s.fac, kind: s.kind, mins: s.mins, band: s.band, heads, cust: c });
    const ini = (c.name || '?').split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase();
    return `${cur && cur.msg ? `<div class="panel pad" style="margin-top:8px;border-color:var(--warn);background:var(--warn-bg)"><b>Not checked in yet</b><p class="hint" style="margin:4px 0 0">${E(cur.msg)}</p></div>` : ''}<div class="panel" style="margin-top:8px"><div class="cl-head"><div class="av">${E(ini)}</div><div class="nm"><b>${E(c.name)}</b><span>${E(LC.cardNo(c) || '')} · ${E(fmtPhone(c.phone))}${app ? ' · <span class="pill lime">app</span>' : ''}${app ? (ver ? ' <span class="pill ok">verified</span>' : ' <span class="pill warn">not verified</span>') : ''}</span></div><button class="btn sm" id="cBack">${ic('back')}</button></div>
      ${app && !ver ? `<div class="item" style="margin:0 16px 12px;background:var(--warn-bg)"><div class="mid"><b>First visit with the app</b><span>Check that the phone number ${E(fmtPhone(c.phone))} is really theirs (call it or see it on their phone).</span></div><button class="btn sm" id="cVer">Verified</button></div>` : ''}
      <div class="walletbig"><div><small>Wallet</small><b>${M(W.bal)}</b>${W.held ? `<i>+ ${N(W.held)} held for bookings</i>` : ''}</div><button class="btn sm lime" id="cTop">+ Cash top-up</button></div>
      ${bks.length ? `<div class="dblock"><h4>Booked for today</h4>${bks.map((b) => `<div class="item"><div class="mid"><b>${E(b.time)} · ${E(FACN[b.fac])}</b><span>${E(b.label)}${b.people > 1 ? ' · ' + b.people + ' people' : ''} · ${b.hold ? 'paid from the wallet' : b.paid ? 'paid' : 'to pay ' + M(b.amount)}</span></div><button class="btn sm primary" data-bk="${b.id}">Check in</button></div>`).join('')}</div>` : ''}
      ${holds.length ? `<div class="dblock"><h4>Paid ahead in the app</h4>${holds.map((w) => `<div class="item"><div class="mid"><b>${E(FACN[w.fac] || '')} · ${E(w.label || '')}</b><span>${M(-w.amount)} · paid ${LC.niceDate(w.date)}</span></div><button class="btn sm primary" data-hold="${w.id}">Use now</button></div>`).join('')}</div>` : ''}
      ${mems.length ? `<div class="dblock"><h4>Membership</h4>${mems.map((m) => `<div class="item"><div class="mid"><b>${E(FACN[m.fac] || '')} · ${E(m.label)}</b><span>${m.sessions ? LC.memberLeft(m) + ' sessions left · ' : ''}until ${LC.niceDate(m.to)}</span></div><button class="btn sm primary" data-mem="${m.id}">Member check-in</button></div>`).join('')}</div>` : ''}
      <div class="dblock"><h4>Pay from the wallet and check in</h4><div class="svcgrid">${svcs.map((x) => `<button class="svc ${x.key === s.key ? 'on' : ''}" data-svc="${x.key}"><i style="background:${FACC[x.fac]}"></i><b>${E(FACN[x.fac])}</b><small>${E(x.label)} · ${N(x.unit || x.list)}${x.perHead ? '/person' : ''}</small></button>`).join('')}</div>
        ${s.perHead ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px"><span class="lab">People</span><span class="stepper"><button data-h="-1">−</button><b>${heads}</b><button data-h="1">+</button></span></div>` : ''}
        <button class="btn ${W.bal >= q.list ? 'primary' : ''} wide" id="cPay" ${W.bal >= q.list ? '' : 'disabled'}>${W.bal >= q.list ? 'Take ' + M(q.list) + ' from the wallet · check in' : 'Wallet short by ' + M(q.list - W.bal) + ': top up or use the till'}</button></div>
      ${later.length ? `<div class="dblock"><h4>Coming bookings</h4>${later.map((b) => `<div class="item"><div class="mid"><b>${LC.niceDate(b.date)} ${E(b.time)} · ${E(FACN[b.fac])}</b><span>${E(b.label)} · ${b.hold ? 'paid from the wallet' : 'to pay at the till'}</span></div></div>`).join('')}</div>` : ''}
      ${app ? `<div class="dblock"><button class="btn sm ghost" id="cPin">${ic('lock')}Set a new app PIN</button></div>` : ''}</div>`;
  }
  async function act(fn) { if (busy) return; busy = true; try { await fn(); } catch (e) { toast(e.message); } finally { busy = false; } }
  let undoT = null;
  function done(title, sub, undoInfo) { cur = { type: 'ok', title, sub, undo: undoInfo || null, t0: Date.now() }; tab = 'checkin'; render(); try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) { } }
  function bindClient(c) {
    if (!c) return; const W = LC.walletBal(c.id);
    $('#cBack').onclick = () => { cur = null; render(); };
    $$('[data-svc]').forEach((b) => (b.onclick = () => { CH.key = b.dataset.svc; render(); }));
    $$('[data-h]').forEach((b) => (b.onclick = () => { CH.heads = Math.max(1, Math.min(40, CH.heads + +b.dataset.h)); render(); }));
    const v = $('#cVer'); if (v) v.onclick = () => act(async () => { await LC.api('POST', 'api/desk/verify', { cust_id: c.id }); c.app = Object.assign({}, c.app, { verified: true }); toast('Marked as verified'); render(); });
    $('#cTop').onclick = () => { TU.cid = c.id; tab = 'topup'; cur = null; render(); };
    const cp = $('#cPin'); if (cp) cp.onclick = () => { sheet(`<h3>New app PIN for ${E(c.name)}</h3><p class="muted">Only after checking it is really them. They log in with ${E(fmtPhone(c.phone))} and this PIN.</p><div class="fld"><label for="npin">New 4-digit PIN</label><input id="npin" inputmode="numeric" maxlength="4"></div><p class="err" id="npErr"></p><button class="btn primary wide" id="npGo">Set PIN</button>`); $('#npGo').onclick = () => act(async () => { try { await LC.api('POST', 'api/desk/reset_pin', { cust_id: c.id, pin: $('#npin').value }); closeSheet(); toast('New PIN set'); } catch (e) { $('#npErr').textContent = e.message; } }); };
    $('#cPay').onclick = () => act(async () => {
      const svcs = svcList(c); const s = svcs.find((x) => x.key === CH.key) || svcs[0]; const heads = s.perHead ? CH.heads : 1; const q = LC.quote({ fac: s.fac, kind: s.kind, mins: s.mins, band: s.band, heads, cust: c });
      const r = await LC.api('POST', 'api/desk/charge', { cust_id: c.id, sale: { fac: s.fac, kind: s.kind, label: q.label + (heads > 1 ? ' ×' + heads : ''), list: q.list, amount: q.list, cost: q.cost, heads, mins: s.mins || null, band: s.band || null } });
      LC.mergeRows('sales', [r.sale]); LC.mergeRows('wallet', [r.entry]);
      let extra = ''; if (s.fac === 'turf') { const tm = await LC.startTurfTimer({ sale_id: r.sale.id, name: c.name, phone: c.phone, mins: s.mins, band: s.band }); extra = '<br>Turf timer started · ends ' + LC.time(tm.end); }
      CH.heads = 1; done(c.name + ' checked in', E(FACN[s.fac]) + ' · ' + E(r.sale.label) + '<br>' + M(q.list) + ' from the wallet · balance now <b>' + M(r.balance) + '</b>' + extra, { sale_id: r.sale.id });
    });
    $$('[data-hold]').forEach((b) => (b.onclick = () => act(async () => {
      const w = LC.holdsOf(c.id).find((x) => x.id === b.dataset.hold); const r = await LC.api('POST', 'api/desk/use_hold', { id: w.id });
      LC.mergeRows('sales', [r.sale]); LC.mergeRows('wallet', [r.entry]); let extra = '';
      if (w.fac === 'turf') { const tm = await LC.startTurfTimer({ sale_id: r.sale.id, name: c.name, phone: c.phone, mins: (w.svc || {}).mins, band: (w.svc || {}).band }); extra = '<br>Turf timer started · ends ' + LC.time(tm.end); }
      done(c.name + ' checked in', E(FACN[w.fac] || '') + ' · ' + E(w.label || '') + '<br>Paid ahead in the app (' + M(-w.amount) + ')' + extra, { sale_id: r.sale.id });
    })));
    $$('[data-mem]').forEach((b) => (b.onclick = () => act(async () => { const m = D.memberships.find((x) => x.id === b.dataset.mem); const r = await LC.checkin(m, 1); done(c.name + ' checked in', 'Member · ' + E(m.label) + (r.membership.sessions ? '<br>' + LC.memberLeft(r.membership) + ' sessions left' : ''), { sale_id: r.sale.id }); })));
    $$('[data-bk]').forEach((b) => (b.onclick = () => {
      const bk = D.bookings.find((x) => x.id === b.dataset.bk);
      const go = (how) => act(async () => {
        closeSheet(); let x = bk;
        if (!bk.paid && !bk.hold && how === 'wallet') {
          const r = await LC.api('POST', 'api/desk/charge', { cust_id: c.id, sale: { fac: bk.fac, kind: bk.fac === 'turf' ? 'turf' : bk.fac === 'venue' ? 'venue' : 'daily', label: bk.label, list: bk.amount, amount: bk.amount, cost: bk.cost, heads: bk.people || 1, mins: bk.mins, band: bk.band, venue: bk.venue, event: bk.event, booking_id: bk.id } });
          LC.mergeRows('sales', [r.sale]); LC.mergeRows('wallet', [r.entry]); x = Object.assign({}, bk, { paid: true, sale_id: r.sale.id });
        }
        const tm = await LC.startBooking(x, how === 'cash' ? 'cash' : undefined); const nb = (LC.data.bookings || []).find((y) => y.id === bk.id) || x;
        done(c.name + ' checked in', E(FACN[bk.fac]) + ' · ' + E(bk.label) + (bk.hold || how === 'wallet' ? '<br>Paid from the wallet' : how === 'cash' ? '<br>Cash ' + M(bk.amount) + ' taken' : '') + (tm && tm.end ? '<br>Turf timer started · ends ' + LC.time(tm.end) : ''), how === 'paid' && bk.paid ? { booking_id: bk.id } : { sale_id: nb.sale_id });
      });
      if (bk.paid || bk.hold) return go('paid');
      sheet(`<h3>${E(c.name)} · ${E(bk.label)}</h3><p class="muted">Not paid yet: ${M(bk.amount)}.</p><div class="stack"><button class="btn primary wide" id="bW" ${W.bal >= bk.amount ? '' : 'disabled'}>${ic('wallet')}From the wallet (${M(W.bal)})</button><button class="btn wide" id="bC">Cash at the till</button></div>`);
      $('#bW').onclick = () => go('wallet'); $('#bC').onclick = () => go('cash');
    }));
  }
  function ticketCard(t) {
    return `<div class="tk"><div class="th"><img src="img/logo-white.png" alt="La Cadie"><span>ADMIT ${t.heads || 1}</span></div><div class="tb"><div><b class="what">${E(FACN[t.fac] || '')}</b><div class="meta">${E(t.label || '')}<br>${t.date ? LC.niceDate(t.date) : ''}${t.amount ? ' · ' + M(t.amount) + ' paid' : ''}</div><div class="code">${t.card_no ? 'C-' + pad4(t.card_no) : 'T-' + E(t.short || '')}</div></div><div class="q">${LCQR.svg(location.origin + '/q/' + t.code, 140)}</div></div><div class="tf">Valid ${t.valid_to && t.valid_to !== t.date ? 'until ' + LC.niceDate(t.valid_to) : 'today only'} · one entry · scanned at the till · La Cadie Sports &amp; Leisure Park</div></div>`;
  }
  function ticketPanel(t) {
    if (!t) return '<div class="empty">Ticket not found.</div>';
    const st = t.status === 'used' ? `<div class="panel bigok bigno" style="margin-top:12px"><div class="okmark">${ic('x')}</div><h2>Already used</h2><p>At ${LC.time(t.used_ts)} on ${LC.niceDate(String(t.used_ts).slice(0, 10))} by ${E(t.used_by || '')}. Do not let them in twice.</p></div>`
      : t.status === 'void' ? `<div class="panel bigok bigno" style="margin-top:12px"><div class="okmark">${ic('x')}</div><h2>Cancelled ticket</h2><p>The office cancelled this ticket.</p></div>`
      : t.valid_to < LC.today() ? `<div class="panel bigok bigno" style="margin-top:12px"><div class="okmark">${ic('x')}</div><h2>Expired</h2><p>It was for ${LC.niceDate(t.valid_to)}.</p></div>`
      : `<button class="btn primary wide" id="tkGo" style="margin-top:14px;min-height:62px;font-size:17px">${ic('check')}Check in ${t.heads > 1 ? t.heads + ' people' : ''}</button>`;
    return `${cur && cur.msg ? `<div class="panel pad" style="margin-top:8px;border-color:var(--bad);background:var(--bad-bg)"><b>${E(cur.msg)}</b></div>` : ''}<div style="margin-top:10px">${ticketCard(t)}</div><p class="hint center" style="margin-top:8px">Sold by ${E(t.by)} at ${LC.time(t.ts)} · ${E(LC.PAY[t.pay] || t.pay)}</p>${st}<button class="btn wide ghost" id="tkBack" style="margin-top:10px">${ic('back')}Back</button>`;
  }
  function bindTicket(t) {
    $('#tkBack').onclick = () => { cur = null; render(); };
    const g = $('#tkGo'); if (g) g.onclick = () => act(async () => {
      busy = false; await autoTicket(t);
    });
  }
  async function scan() {
    if (!('BarcodeDetector' in window) || !window.isSecureContext || !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
      sheet(`<h3>Scan with the phone camera</h3><ol class="steps"><li>Open the phone's <b>Camera</b> app.</li><li>Point it at the client's QR code (their app card, or the cash point ticket).</li><li>Tap the link that appears. This page opens with the client or ticket ready.</li></ol><p class="hint">Works on iPhone and Android. Scanning inside this page needs Android Chrome on the online (https) system. You can always type the card number, the check code or the ticket code instead.</p><button class="btn primary wide" id="scOk">OK</button>`);
      $('#scOk').onclick = closeSheet; return;
    }
    let stream; const wrap = document.createElement('div'); wrap.className = 'camwrap';
    wrap.innerHTML = `<video playsinline muted></video><div class="frame"></div><div class="cbar"><p style="margin:0 0 10px">Point at the QR code</p><button class="btn wide">Close</button></div>`;
    document.body.appendChild(wrap); const video = wrap.querySelector('video'); let on = true;
    const stop = () => { on = false; try { stream.getTracks().forEach((t) => t.stop()); } catch (e) { } wrap.remove(); };
    wrap.querySelector('button').onclick = stop;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); video.srcObject = stream; await video.play();
      const det = new window.BarcodeDetector({ formats: ['qr_code'] });
      const tick = async () => { if (!on) return; try { const r = await det.detect(video); if (r && r.length) { stop(); lookup(r[0].rawValue); return; } } catch (e) { } requestAnimationFrame(tick); };
      tick();
    } catch (e) { stop(); toast('The camera could not open: ' + e.message); }
  }

  /* ================= CASH POINT ================= */
  function cash() {
    const svcs = LC.services(null); const s = svcs.find((x) => x.key === CP.key) || svcs[0]; const heads = s.perHead ? CP.heads : 1; const q = LC.quote({ fac: s.fac, kind: s.kind, mins: s.mins, band: s.band, heads });
    const t = LC.today(); const tks = (D.tickets || []).filter((x) => x.date === t).sort((a, b) => (a.ts < b.ts ? 1 : -1));
    let h = '';
    if (CP.last) {
      const tk = (D.tickets || []).find((x) => x.id === CP.last) || null;
      if (tk && tk.card) h += `<div class="panel bigok" style="margin-top:14px"><div class="okmark">${ic('check')}</div><h2>Card C-${pad4(tk.card_no)} activated</h2><p>${E(FACN[tk.fac])} · ${E(tk.label)} · admit ${tk.heads} · ${M(tk.amount)}<br>Give the card to the client. The till scans it to let them in, then the card comes back here.</p><button class="btn lime wide" id="cpNew">+ Next client</button></div>`;
      else if (tk) h += `<div style="margin-top:14px">${ticketCard(tk)}</div><div class="grid2" style="margin-top:12px">${tk.phone ? `<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/${LC.wa(tk.phone)}?text=${encodeURIComponent('Your La Cadie ticket T-' + tk.short + ' (' + FACN[tk.fac] + ', ' + tk.label + ', admit ' + tk.heads + '). Show this at the till: ' + location.origin + '/q/' + tk.code)}">${ic('wa')}WhatsApp it</a>` : `<button class="btn" id="cpShow">${ic('ticket')}Show full screen</button>`}<button class="btn" id="cpPrint">${ic('print')}Print</button></div><button class="btn lime wide" id="cpNew" style="margin-top:10px">+ Next ticket</button>`;
    } else {
      h += `<div class="panel pad" style="margin-top:14px"><span class="lab">Activity</span><div class="svcgrid" style="margin-top:8px">${svcs.map((x) => `<button class="svc ${x.key === s.key ? 'on' : ''}" data-cs="${x.key}"><i style="background:${FACC[x.fac]}"></i><b>${E(FACN[x.fac])}</b><small>${E(x.label)} · ${N(x.unit || x.list)}${x.perHead ? '/person' : ''}</small></button>`).join('')}</div>
        ${s.perHead ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px"><span class="lab">People on this ticket</span><span class="stepper"><button data-ch="-1">−</button><b>${heads}</b><button data-ch="1">+</button></span></div>` : ''}
        <div class="grid2"><div class="fld"><label for="cpN">Name (optional)</label><input id="cpN" value="${E(CP.name)}"></div><div class="fld"><label for="cpP">WhatsApp number (optional)</label><input id="cpP" type="tel" inputmode="tel" value="${E(CP.phone)}"></div></div>
        ${cardBox()}
        <span class="lab">Paid by</span><div class="chips" style="margin:8px 0 12px">${[['cash', 'Cash'], ['momo', 'Mobile money']].map(([k, l]) => `<button class="chip ${CP.pay === k ? 'on' : ''}" data-cpay="${k}">${l}</button>`).join('')}</div>
        ${CP.pay === 'momo' ? `<div class="fld"><label for="cpR">MoMo transaction ID</label><input id="cpR" value="${E(CP.ref)}"></div>` : ''}
        <div class="price"><span>${E(q.label)}${heads > 1 ? ' ×' + heads : ''}</span><b>${M(q.list)}</b></div>
        <button class="btn primary wide" id="cpGo">${ic('ticket')}Take ${M(q.list)} · ${CP.card ? 'activate card C-' + pad4(cardOf(CP.card).no) : 'make the QR ticket'}</button></div>`;
    }
    h += `<div class="sec"><h2>Tickets today</h2><span class="hint" style="margin:0">${tks.filter((x) => x.status === 'used').length} of ${tks.filter((x) => x.status !== 'void').length} checked in</span></div><div class="panel list">${tks.slice(0, 40).map((x) => `<div class="row" data-tk="${x.id}"><span class="dot" style="color:${FACC[x.fac]}">${ic('ticket')}</span><div class="mid"><b>T-${E(x.short)} · ${E(FACN[x.fac])}</b><span>${LC.time(x.ts)} · ${E(x.label)} · ${E(x.by)}</span></div><div class="amt">${N(x.amount)}<small><span class="st ${x.status}">${x.status === 'issued' ? 'waiting' : x.status}</span></small></div></div>`).join('') || '<div class="empty">No tickets yet today.</div>'}</div>`;
    $('#body').innerHTML = h;
    $$('[data-cs]').forEach((b) => (b.onclick = () => { keepCP(); CP.key = b.dataset.cs; render(); }));
    $$('[data-ch]').forEach((b) => (b.onclick = () => { keepCP(); CP.heads = Math.max(1, Math.min(40, CP.heads + +b.dataset.ch)); render(); }));
    $$('[data-cpay]').forEach((b) => (b.onclick = () => { keepCP(); CP.pay = b.dataset.cpay; render(); }));
    $$('[data-tk]').forEach((r) => (r.onclick = () => { tab = 'checkin'; cur = { type: 'ticket', id: r.dataset.tk }; render(); }));
    const go = $('#cpGo'); if (go) go.onclick = () => act(async () => {
      keepCP(); if (CP.pay === 'momo' && CP.ref.length < 6) throw new Error('Type the MoMo transaction ID.');
      const cd = CP.card ? cardOf(CP.card) : null; if (CP.card && cardBusy(CP.card)) throw new Error('Card C-' + pad4(cd.no) + ' is already active: scan it at the till first or use another card.');
      const r = await LC.issueTicket({ fac: s.fac, kind: s.kind, mins: s.mins || null, band: s.band || null, heads, name: CP.name, phone: CP.phone, pay: CP.pay, ref: CP.ref, card: cd ? cd.code : null, cardNo: cd ? cd.no : null });
      CP.last = r.ticket.id; CP.name = ''; CP.phone = ''; CP.ref = ''; CP.heads = 1; CP.card = null; render(); window.scrollTo(0, 0); toast((cd ? 'Card C-' + pad4(cd.no) + ' activated' : 'Ticket T-' + r.ticket.short + ' made') + ' · ' + M(r.sale.amount));
      if (!cd && ls.get('lcd_autoprint', false)) printTicket(r.ticket);
    });
    const nw = $('#cpNew'); if (nw) nw.onclick = () => { CP.last = null; render(); };
    const pr = $('#cpPrint'); if (pr) pr.onclick = () => printTicket(D.tickets.find((x) => x.id === CP.last));
    const ci = $('#cpCard'); if (ci) { ci.onkeydown = (e) => { if (e.key === 'Enter') setCard(ci.value); }; ci.onchange = () => setCard(ci.value); }
    const cx = $('#cpCardX'); if (cx) cx.onclick = () => { CP.card = null; render(); };
    const ap = $('#cpAuto'); if (ap) ap.onchange = () => { ls.set('lcd_autoprint', ap.checked); toast(ap.checked ? 'Each new paper ticket prints by itself' : 'Print only when you press Print'); };
    const sh = $('#cpShow'); if (sh) sh.onclick = () => { const tk = D.tickets.find((x) => x.id === CP.last); const d = document.createElement('div'); d.className = 'bigqr'; d.innerHTML = `<div class="q">${LCQR.svg(location.origin + '/q/' + tk.code, 360)}</div><b>T-${E(tk.short)}</b><span>${E(FACN[tk.fac])} · ${E(tk.label)} · admit ${tk.heads}</span><span style="margin-top:6px">The client can take a photo of this, or the till can scan it from this screen.</span><button class="btn primary">Close</button>`; document.body.appendChild(d); d.querySelector('button').onclick = () => d.remove(); };
  }
  const cardOf = (code) => (D.qrcards || []).find((x) => x.code === code) || {};
  const cardBusy = (code) => (D.tickets || []).some((t) => t.card === code && t.status === 'issued');
  function cardBox() {
    if (CP.card) { const cd = cardOf(CP.card); return `<div class="item" style="background:rgba(138,197,37,.14)"><div class="mid"><b>Reusable QR card C-${pad4(cd.no)}</b><span>It is activated when you take the money. No paper needed.</span></div><button class="btn sm" id="cpCardX">Remove</button></div>`; }
    return `<div class="fld"><label for="cpCard">Reusable QR card (optional): scan it, or type its number</label><input id="cpCard" placeholder="e.g. 147 or C-0147" inputmode="text" autocomplete="off"></div>
      <label class="chk" style="margin:-6px 0 12px"><input type="checkbox" id="cpAuto" ${ls.get('lcd_autoprint', false) ? 'checked' : ''}> No card? Print each paper ticket on the receipt printer by itself</label>`;
  }
  function setCard(v) {
    keepCP(); const up = String(v || '').toUpperCase().replace(/[\s-]/g, '').replace(/.*\/Q\//, ''); const m = up.match(/^C?(\d{1,4})$/);
    const cd = (D.qrcards || []).find((x) => x.code === up || (m && x.no === +m[1]));
    if (!cd) { toast('No La Cadie QR card with that number'); return; }
    if (cd.status === 'lost') { toast('Card C-' + pad4(cd.no) + ' was reported lost'); return; }
    if (cardBusy(cd.code)) { toast('Card C-' + pad4(cd.no) + ' is already active: it has not been scanned at the till yet'); return; }
    CP.card = cd.code; render();
  }
  /* small paper ticket for a 58 mm receipt printer */
  function printTicket(tk) {
    if (!tk) return;
    $('#printArea').innerHTML = `<div class="t58"><img src="img/logo.png" alt=""><b>${E(FACN[tk.fac] || '')}</b><span>${E(tk.label || '')}</span><span>Admit ${tk.heads || 1} · ${M(tk.amount)}</span><div class="q58">${LCQR.svg(location.origin + '/q/' + tk.code, 200)}</div><div class="c58">T-${E(tk.short)}</div><span>${LC.niceDate(tk.date)} · valid today only</span><span>One entry · scanned at the till</span></div>`;
    setTimeout(() => window.print(), 150);
  }
  function keepCP() { const v = (id) => { const el = $('#' + id); return el ? el.value.trim() : null; }; if (v('cpN') != null) CP.name = v('cpN'); if (v('cpP') != null) CP.phone = v('cpP'); if (v('cpR') != null) CP.ref = v('cpR'); }

  /* ================= TOP UP (cash paid at La Cadie) ================= */
  function topup() {
    const c = TU.cid ? (D.customers || []).find((x) => x.id === TU.cid) : null; let h = '';
    if (!c) {
      const list = TU.q.trim() ? (() => { const r = find(TU.q); return r.client ? [r.client] : r.list || []; })() : [];
      h = `<div class="scanbar"><input class="inp" id="tuq" placeholder="Find the client: name, phone or card no." value="${E(TU.q)}" autocomplete="off"></div>
        <div class="panel list res">${list.map((x) => `<div class="row" data-tc="${x.id}"><span class="dot">${ic('user')}</span><div class="mid"><b>${E(x.name)}</b><span>${E(LC.cardNo(x) || '')} · ${E(fmtPhone(x.phone))}${LC.isApp(x.id) ? ' · <span class="pill lime">app</span>' : ''}</span></div><div class="amt">${N(LC.walletBal(x.id).bal)}<small>wallet</small></div></div>`).join('') || `<div class="empty">${TU.q.trim() ? 'No one found.' : 'Type to find the client.'}</div>`}</div>
        <div class="panel pad" style="margin-top:16px;text-align:center"><b>New client? Let them join the app now</b><p class="hint" style="margin:6px 0 10px">They scan this with their phone camera, create an account, then come back for the top-up.</p><div style="width:190px;margin:0 auto;background:#fff;padding:8px;border-radius:14px">${LCQR.svg(location.origin + '/join', 180)}</div><p class="hint" style="margin-top:8px">${E(location.origin)}/join</p></div>`;
      $('#body').innerHTML = h;
      const q = $('#tuq'); q.oninput = () => { TU.q = q.value; clearTimeout(q.t); q.t = setTimeout(() => { const pos = q.selectionStart; render(); const n = $('#tuq'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } }, 300); };
      $$('[data-tc]').forEach((r) => (r.onclick = () => { TU.cid = r.dataset.tc; render(); }));
      return;
    }
    const W = LC.walletBal(c.id);
    h = `<div class="panel" style="margin-top:14px"><div class="cl-head"><div class="av">${E((c.name || '?')[0])}</div><div class="nm"><b>${E(c.name)}</b><span>${E(LC.cardNo(c))} · ${E(fmtPhone(c.phone))}</span></div><button class="btn sm" id="tuBack">Change</button></div>
      <div class="walletbig"><div><small>Wallet now</small><b>${M(W.bal)}</b></div></div>
      <div class="dblock"><span class="lab">Amount received</span><div class="chips" style="margin:8px 0 12px">${[10000, 20000, 50000, 100000].map((a) => `<button class="chip ${TU.amt === a ? 'on' : ''}" data-ta="${a}">${N(a)}</button>`).join('')}</div>
      <div class="fld"><input id="tuA" type="number" inputmode="numeric" min="500" step="500" value="${TU.amt}"></div>
      <div class="chips" style="margin-bottom:12px">${[['cash', 'Cash'], ['momo', 'Mobile money to La Cadie']].map(([k, l]) => `<button class="chip ${TU.method === k ? 'on' : ''}" data-tm="${k}">${l}</button>`).join('')}</div>
      ${TU.method === 'momo' ? `<div class="fld"><label for="tuR">MoMo transaction ID</label><input id="tuR" value="${E(TU.ref)}"></div>` : ''}
      <button class="btn lime wide" id="tuGo">${ic('wallet')}Received ${M(TU.amt)} · add to the wallet</button></div></div>`;
    $('#body').innerHTML = h;
    $('#tuBack').onclick = () => { TU.cid = null; render(); };
    const keep = () => { TU.amt = Math.round(+$('#tuA').value || 0); const r = $('#tuR'); if (r) TU.ref = r.value.trim(); };
    $('#tuA').onchange = () => { keep(); render(); };
    $$('[data-ta]').forEach((b) => (b.onclick = () => { TU.amt = +b.dataset.ta; render(); }));
    $$('[data-tm]').forEach((b) => (b.onclick = () => { keep(); TU.method = b.dataset.tm; render(); }));
    $('#tuGo').onclick = () => act(async () => {
      keep(); if (TU.method === 'momo' && TU.ref.length < 6) throw new Error('Type the MoMo transaction ID.');
      const r = await LC.api('POST', 'api/desk/topup', { cust_id: c.id, amount: TU.amt, method: TU.method, ref: TU.ref }); LC.mergeRows('wallet', [r.entry]);
      try { await load(); } catch (e) { }
      tab = 'checkin'; cur = { type: 'ok', title: M(TU.amt) + ' added', sub: E(c.name) + "'s wallet is now <b>" + M(r.balance) + '</b>' + (TU.method === 'cash' ? '<br>Keep the cash with the till money: it is in today\'s cash at hand.' : '') }; TU.ref = ''; render();
    });
  }

  /* ================= TODAY ================= */
  function today() {
    const t = LC.today(); const tks = (D.tickets || []).filter((x) => x.date === t && x.status !== 'void'); const used = tks.filter((x) => x.status === 'used');
    const wl = (D.wallet || []).filter((w) => w.date === t && w.status === 'done'); const ch = wl.filter((w) => w.kind === 'charge'); const tu = wl.filter((w) => w.kind === 'topup');
    const appb = (D.bookings || []).filter((b) => b.date === t && (b.src === 'app' || b.hold));
    const ev = [].concat(used.map((x) => ({ ts: x.used_ts, t: 'Ticket T-' + x.short + ' checked in', s: FACN[x.fac] + ' · ' + x.label + ' · ' + x.used_by, a: '' })), ch.map((w) => ({ ts: w.ts, t: w.name + ' · wallet check-in', s: (FACN[w.fac] || '') + ' · ' + (w.label || '') + ' · ' + (w.used_by || w.by || ''), a: '−' + N(-w.amount) })), tu.map((w) => ({ ts: w.done_ts || w.ts, t: w.name + ' · top-up', s: LC.WMETHOD[w.method] || w.method, a: '+' + N(w.amount) }))).sort((a, b) => (a.ts < b.ts ? 1 : -1));
    $('#body').innerHTML = `<div class="kpis"><div><small>Tickets sold</small><b>${tks.length}</b><span>${M(LC.sum(tks, 'amount'))}</span></div><div><small>Tickets checked in</small><b>${used.length}</b><span>${tks.length - used.length} still to come</span></div>
      <div><small>Wallet check-ins</small><b>${ch.length}</b><span>${M(-LC.sum(ch, 'amount'))}</span></div><div><small>Wallet top-ups</small><b>${tu.length}</b><span>${M(LC.sum(tu, 'amount'))}</span></div>
      <div><small>Scans not recognised</small><b>${ls.get('lcd_bad_' + t, []).length}</b><span>${ls.get('lcd_bad_' + t, []).slice(-3).map(E).join(', ') || 'none today'}</span></div><div><small>Reusable cards out now</small><b>${(D.tickets || []).filter((x) => x.card && x.status === 'issued').length}</b><span>of ${(D.qrcards || []).length} printed</span></div></div>
      ${tks.length ? `<div class="panel pad"><b>Cash point vs check-ins</b><div style="height:14px;border-radius:9px;background:var(--s3);overflow:hidden;margin:10px 0 6px;display:flex"><i style="width:${(used.length / tks.length) * 100}%;background:var(--good)"></i><i style="width:${((tks.length - used.length) / tks.length) * 100}%;background:var(--warn-hi,#f2b300)"></i></div><span class="hint" style="margin:0">${Math.round((used.length / tks.length) * 100)}% of today's tickets have come in. Every ticket is money already counted at the cash point.</span></div>` : ''}
      <div class="sec"><h2>App bookings today</h2></div><div class="panel list">${appb.map((b) => `<div class="row" data-cid="${b.cust_id}"><span class="dot" style="color:${FACC[b.fac]}">${ic('ticket')}</span><div class="mid"><b>${E(b.time)} · ${E(b.name)}</b><span>${E(FACN[b.fac])} · ${E(b.label)}</span></div><div class="amt"><small>${b.status === 'started' ? '<span class="pill ok">in</span>' : b.status === 'cancelled' ? '<span class="pill bad">cancelled</span>' : '<span class="pill warn">expected</span>'}</small></div></div>`).join('') || '<div class="empty">None today.</div>'}</div>
      <div class="sec"><h2>What happened at the desk</h2></div><div class="panel list">${ev.slice(0, 40).map((e) => `<div class="row"><span class="dot">${LC.time(e.ts)}</span><div class="mid"><b>${E(e.t)}</b><span>${E(e.s)}</span></div><div class="amt">${e.a}</div></div>`).join('') || '<div class="empty">Nothing yet today.</div>'}</div>`;
    $$('[data-cid]').forEach((r) => (r.onclick = () => { tab = 'checkin'; cur = { type: 'client', id: r.dataset.cid }; render(); }));
  }
})();
