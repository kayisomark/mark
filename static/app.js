/* La Cadie Sports - phone till (v3.3: part payments, balances, card numbers, custom turf price, team check-in) */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const E = LC.esc, M = LC.money, N = LC.num;
  const COL = { aerobics: 'var(--aer)', basketball: 'var(--bb)', turf: 'var(--turf)', venue: 'var(--venue)' };
  const ICON = {
    aerobics: '<svg viewBox="0 0 24 24"><circle cx="12" cy="4.5" r="2"/><path d="M5 9l7 1 7-1M12 10v5l-4 6M12 15l4 6"/></svg>',
    basketball: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3.5 3 3.5 9.8 0 12.8M18.4 5.6c-3.5 3-3.5 9.8 0 12.8"/></svg>',
    turf: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10Z"/><path d="M12 7V3.5M16 10l4-1M14.5 14.5l2 4M9.5 14.5l-2 4M8 10l-4-1"/></svg>',
    venue: '<svg viewBox="0 0 24 24"><path d="M3 20V10l9-6 9 6v10"/><path d="M3 10c3 2 6 2 9 0 3 2 6 2 9 0M9 20v-5h6v5"/></svg>',
  };
  const ic = (f, sz) => ICON[f].replace('<svg', `<svg style="width:${sz || 20}px;height:${sz || 20}px"`);
  let F = null; // the sale being made
  let view = 'sale';
  let memFilter = 'all';
  let memMode = 'members'; // Members tab: active members, or every customer on the register
  const X = { acct: '', note: '', qty: '1', unit: '', fac: 'general' }; // expense being typed (kept while the screen refreshes)
  const EV = { title: '', text: '', aud: 'all', picked: {}, q: '', img: null, imgName: '', queue: null, all: null };
  const localFlags = {};
  const DRAFT = 'lcs_sale_draft';

  /* ---------------- install as an app ---------------- */
  let deferred = null;
  const standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $('#installBtn').hidden = false; });
  $('#installBtn').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('#installBtn').hidden = true; };
  if (!standalone && /iphone|ipad|ipod/i.test(navigator.userAgent)) $('#iosHint').hidden = false;
  try { if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }

  /* ---------------- keyboard: hide the bottom menu while typing and keep the box in view ---------------- */
  const isField = (el) => el && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && !/^(checkbox|radio|file|button|submit)$/.test(el.type);
  document.addEventListener('focusin', (e) => {
    if (!isField(e.target)) return;
    document.body.classList.add('typing');
    setTimeout(() => { try { e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) { } }, 320);
  });
  document.addEventListener('focusout', () => setTimeout(() => { if (!isField(document.activeElement)) document.body.classList.remove('typing'); }, 150));
  const busyTyping = () => isField(document.activeElement) || !$('#modal').hidden || !$('#sheet').hidden || !$('#report').hidden || !$('#done').hidden;

  /* ---------------- start ---------------- */
  init();
  async function init() {
    await LC.init();
    if (LC.mode === 'demo' || (LC.server && LC.server.demo)) $('#demoHint').hidden = false;
    buildPinpad();
    if (LC.user) { try { await enter(); return; } catch (e) { LC.logout(); } }
  }

  let pin = '';
  function buildPinpad() {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'];
    $('#pinpad').innerHTML = keys.map((k) => `<button type="button" class="${k === 'OK' ? 'k-go' : ''}" data-k="${k}" aria-label="${k === '⌫' ? 'Delete' : k}">${k}</button>`).join('');
    $('#pinpad').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) key(b.dataset.k); });
    document.addEventListener('keydown', (e) => { if ($('#login').hidden) return; if (/^\d$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('⌫'); else if (e.key === 'Enter') key('OK'); });
  }
  function key(k) {
    unlockAudio();
    if (k === '⌫') pin = pin.slice(0, -1); else if (k === 'OK') return tryPin(); else if (pin.length < 6) pin += k;
    $('#pinErr').textContent = '';
    $$('#pinDots i').forEach((d, i) => d.classList.toggle('on', i < pin.length));
    if (pin.length === 4) setTimeout(tryPin, 120);
  }
  async function tryPin() {
    if (pin.length < 4) return;
    try { await LC.login({ pin }); pin = ''; await enter(); }
    catch (e) { $('#pinErr').textContent = e.message || 'That PIN is not right.'; pin = ''; $('#pinDots').classList.add('shake'); setTimeout(() => $('#pinDots').classList.remove('shake'), 400); $$('#pinDots i').forEach((d) => d.classList.remove('on')); }
  }

  async function enter() {
    await refresh();
    $('#login').hidden = true; $('#app').hidden = false;
    const role = LC.user.role === 'director' ? 'Director' : 'Attendant';
    $('#who').textContent = (LC.user.name === role ? role : LC.user.name + ' · ' + role) + (LC.mode === 'demo' ? ' · practice' : '');
    render();
    setInterval(tick, 1000);
    // refresh the data every 8 s, but never redraw a screen while someone is typing or a form is open
    setInterval(async () => { try { await refresh(); renderLive(); renderBell(); if (!busyTyping()) renderView(); } catch (e) { setSync(false); } }, 8000);
    window.addEventListener('storage', async (e) => { if (e.key && e.key.indexOf('lcs_demo') === 0) { await refresh(); renderLive(); if (!busyTyping()) renderView(); } });
  }
  async function refresh() {
    const t = LC.today();
    try { await LC.load({ from: LC.addDays(t, -1), to: t }); setSync(true); await LC.flush(); }
    catch (e) { if (e.status === 401) { LC.logout(); location.reload(); } setSync(false); if (!LC.data) throw e; }
  }
  function setSync(ok) { const q = LC.outbox().length; const s = $('#sync'); s.classList.toggle('off', !ok || q > 0); s.title = ok ? (q ? q + ' waiting to send' : 'Connected') : 'Offline - payments are kept on this phone and sent later'; }

  $('#logout').onclick = () => modal('<h3>Log out?</h3><p class="muted">The next person logs in with their own PIN.</p>', 'Log out', async () => { LC.logout(); location.reload(); });
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; go(b.dataset.v); });
  function go(v) { view = v; $$('#tabs button').forEach((x) => x.classList.toggle('on', x.dataset.v === v)); renderView(); window.scrollTo(0, 0); }

  function render() { renderView(); renderLive(); renderBell(); }
  function renderView() {
    ['sale', 'today', 'members', 'exp', 'events'].forEach((v) => ($('#v-' + v).hidden = v !== view));
    ({ sale: renderSale, today: renderToday, members: renderMembers, exp: renderExp, events: renderEvents })[view]();
    renderBell();
  }
  const todaySales = () => (LC.data.sales || []).filter((s) => s.date === LC.today() && s.status !== 'void').sort((a, b) => (a.ts < b.ts ? -1 : 1));
  const runningTimers = () => (LC.data.timers || []).filter((t) => t.status === 'running');
  const reportDue = () => { const n = new Date(); return LC.pad(n.getHours()) + ':' + LC.pad(n.getMinutes()) >= LC.reportTime(); };

  /* ================= SALE (home) ================= */
  const IKIND = {
    slot: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',
    team: '<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2.5 19c.4-3 2.6-4.8 5.5-4.8s5.1 1.8 5.5 4.8M13 14.4c.9-.3 1.9-.5 3-.5 2.9 0 5.1 1.8 5.5 4.8"/></svg>',
    custom: '<svg viewBox="0 0 24 24"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
    card: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/></svg>',
    owe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/></svg>',
  };
  function renderSale() {
    const h = new Date().getHours(); const today = todaySales(); const money = LC.sum(today, 'amount');
    const p = LC.prices(); const band = LC.bandNow(); const debts = LC.debts();
    const chips = {
      aerobics: [`Daily ${LC.short(p.aerobics.daily.price)}`, ...p.aerobics.packages.map((k) => `${k.sessions} for ${LC.short(k.price)}`)],
      basketball: [`Daily ${LC.short(p.basketball.daily.price)}/head`, `31 days ${LC.short(p.basketball.monthly.price)}`],
      turf: [`${band === 'evening' ? 'Evening' : 'Day'} 1h ${LC.short(p.turf[band][60].price)}`, `2h ${LC.short(p.turf[band][120].price)}`, 'Teams · Custom'],
      venue: ['Weddings', 'Parties', 'Meetings'],
    };
    let draft = null; try { draft = JSON.parse(LC.store.get(DRAFT) || 'null'); } catch (e) { }
    $('#v-sale').innerHTML = `<div class="hello"><h2>${h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}, ${E(LC.user.name)}</h2><p class="muted">${LC.niceDate(LC.today())} · ${M(money)} taken today · ${LC.sum(today, LC.visitors)} people</p></div>
      ${draft && draft.fac ? `<div class="banner"><div><b>You were entering a ${E(LC.FAC[draft.fac].name)} sale${draft.name ? ' for ' + E(draft.name) : ''}</b><span>It was kept for you.</span></div><div class="banner-acts"><button class="btn-sm lime" id="draftGo">Continue</button><button class="btn-sm ghost" id="draftDel">Discard</button></div></div>` : ''}
      ${reportDue() ? `<div class="banner navy"><div><b>Time for the end of day report</b><span>Send it to the owners on WhatsApp.</span></div><button class="btn-sm lime" id="repNow">Open report</button></div>` : ''}
      ${debts.length ? `<button class="banner owe" id="oweGo"><span class="owe-ic">${IKIND.owe}</span><div><b>${debts.length} balance${debts.length > 1 ? 's' : ''} to collect · ${M(LC.sum(debts, 'open'))}</b><span>${E(debts.slice(0, 3).map((d) => d.name).join(', '))}${debts.length > 3 ? '…' : ''} · tap to see who owes</span></div></button>` : ''}
      <button class="find-btn" id="findGo">${IKIND.card}<span><b>Find a customer</b><small>name, phone or card number LC-…</small></span></button>
      <p class="tile-help">What is the customer paying for? Tap one.</p>
      <div class="fac-tiles">${LC.FACS.map((f) => { const n = today.filter((s) => s.fac === f); const live = f === 'turf' ? runningTimers().length : 0;
        return `<button class="ft" data-f="${f}"><img src="${LC.FAC[f].img}" alt=""><span class="ft-bar" style="background:${COL[f]}"></span><div class="ft-in"><div><h3>${LC.FAC[f].name}</h3><p>${E(LC.FAC[f].tag)} · ${LC.sum(n, LC.visitors)} today${live ? ' · <b>' + live + ' playing now</b>' : ''}</p></div><div class="ft-chips">${chips[f].map((c, i) => `<span class="${i === 0 ? 'hot' : ''}">${E(c)}</span>`).join('')}</div></div></button>`; }).join('')}</div>
      <h3 class="sec-h">Last payments</h3><div class="list">${today.slice().reverse().slice(0, 6).map(rowHTML).join('') || '<div class="empty">No payments yet today. Tap a facility above to record the first one.</div>'}</div>`;
    $$('#v-sale .ft').forEach((b) => (b.onclick = () => openSale(b.dataset.f)));
    const dg = $('#draftGo'); if (dg) dg.onclick = () => { F = draft; openSale(draft.fac, null, true); };
    const dd = $('#draftDel'); if (dd) dd.onclick = () => { LC.store.del(DRAFT); renderSale(); };
    const rn = $('#repNow'); if (rn) rn.onclick = () => openReport(LC.today());
    const og = $('#oweGo'); if (og) og.onclick = () => { go('today'); setTimeout(() => { const el = $('#oweSec'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }, 80); };
    $('#findGo').onclick = () => { memMode = 'all'; go('members'); setTimeout(() => { const q = $('#memq'); if (q) q.focus(); }, 60); };
  }
  function rowHTML(s) {
    const st = s.status === 'pending' ? `<span class="pill pend">${s.custom ? 'Custom price · awaiting director' : 'Awaiting director'}</span>` : s.kind === 'visit' ? '<span class="pill mem">Member</span>' : s.kind === 'invoice' ? '<span class="pill ok">Invoice paid</span>' : s.kind === 'balance' ? '<span class="pill ok">Balance paid</span>' : s.member_id ? '<span class="pill ok">' + (/top-up/.test(s.label) ? 'Top-up' : 'New member') + '</span>' : '';
    const d = s.due != null && s.due > (s.amount || 0) && LC.debts().find((x) => x.ref === s.id); const owe = d ? `<span class="pill bad">Owes ${N(d.open)}</span>` : s.due > (s.amount || 0) ? '<span class="pill ok">Balance paid</span>' : '';
    return `<div class="row"><span class="dot" style="background:${COL[s.fac]}">${ic(s.fac)}</span><div class="mid"><b>${E(s.name)}${s.heads > 1 ? ' ×' + s.heads : ''}</b><span>${LC.time(s.ts)} · ${E(LC.FAC[s.fac].short)} · ${E(s.label)}</span>${st || owe ? `<span class="pills-l">${st}${owe}</span>` : ''}</div><div class="amt">${s.amount ? N(s.amount) : '—'}<small>${s.pay && s.pay !== '-' ? E(LC.PAY[s.pay] || s.pay) : ''}</small></div></div>`;
  }

  /* ================= SALE FORM ================= */
  function openSale(fac, preset, resume) {
    const kinds = { aerobics: 'daily', basketball: 'daily', turf: 'turf', venue: 'venue' };
    const now = new Date(); const hm = LC.pad(now.getHours()) + ':' + LC.pad(now.getMinutes());
    const base = { fac, kind: kinds[fac], sessions: 8, band: LC.bandNow(), mins: 60, when: 'now', bdate: LC.today(), btime: LC.pad(Math.min(22, now.getHours() + 1)) + ':00', paid: true, name: '', phone: '', ctype: 'individual', heads: 1, pay: 'cash', disc: { on: false, amount: '', reason: '' }, part: { on: false, amount: '' }, member: null, mq: '', cq: '', cust_id: null, forceNew: false, topup: null, venue: 'gardens', event: LC.EVENTS[0], vlen: 'full', hours: 3, agreed: '', mstart: LC.today(), cdate: LC.today(), ctime: hm, cmins: 120, camount: '', cnote: '', tmins: 120 };
    F = resume ? Object.assign(base, F) : Object.assign(base, preset || {});
    if (!F.part) F.part = { on: false, amount: '' };
    if (F.member && typeof F.member === 'string') F.member = (LC.data.memberships || []).find((m) => m.id === F.member) || null;
    $('#shHead').style.backgroundImage = `url('${LC.FAC[fac].big}')`;
    $('#shKick').textContent = LC.FAC[fac].tag; $('#shTitle').textContent = LC.FAC[fac].name;
    $('#sheet').hidden = false; drawForm(); $('#saleForm').scrollTop = 0;
  }
  const hasData = () => F && (F.name.trim() || F.phone.trim() || F.member || F.disc.on || (F.part && F.part.on) || (F.agreed && +F.agreed) || (F.camount && +F.camount));
  function closeSale(clearDraft) { $('#sheet').hidden = true; if (clearDraft) LC.store.del(DRAFT); F = null; renderView(); }
  function askCancel() {
    if (!hasData()) return closeSale(true);
    modal('<h3>Cancel this sale?</h3><p class="muted">The customer changed their mind. Nothing will be saved and no money is recorded.</p>', 'Yes, cancel it', async () => { closeSale(true); toast('Sale cancelled · nothing was saved'); }, 'Keep entering');
  }
  $('#cancelBtn').onclick = askCancel;
  $('#shClose').onclick = askCancel;
  function saveDraft() { if (!F) return; const d = Object.assign({}, F, { member: F.member ? F.member.id : null }); LC.store.set(DRAFT, JSON.stringify(d)); }
  const isMemberKind = () => F.kind === 'package' || F.kind === 'monthly';

  function drawForm() {
    const p = LC.prices(); const f = F.fac; let h = '';
    if (f === 'aerobics' || f === 'basketball') {
      const d = p[f].daily.price; const opts = [['daily', 'Daily', N(d) + (f === 'basketball' ? ' per head' : ' per session')], ['visit', 'Member check-in', f === 'basketball' ? 'members' : 'uses a session'], f === 'aerobics' ? ['package', 'Package', '4 · 8 · 12 sessions'] : ['monthly', '31-day pass', N(p.basketball.monthly.price) + ' per head']];
      let inner = `<div class="choices">${opts.map(([k, a, b]) => ch('kind', k, a, b)).join('')}</div>` + (F.kind === 'package' ? `<div class="choices" style="margin-top:8px">${p.aerobics.packages.map((k) => ch('sessions', k.sessions, k.sessions + ' sessions', N(k.price))).join('')}</div>` : '');
      if (isMemberKind() && !F.topup) inner += startDateHTML();
      h += blk('1 · Paying for', inner);
    }
    if (f === 'turf') {
      h += blk('1 · What are they paying for', `<div class="choices kinds">${chi('kind', 'turf', IKIND.slot, 'Pay for a slot', '1h · 1½h · 2h')}${chi('kind', 'visit', IKIND.team, 'Team check-in', 'monthly invoice')}${chi('kind', 'custom', IKIND.custom, 'Custom price', 'director approves')}</div>`);
      if (F.kind === 'turf') {
        const t = p.turf; const ev = t.evening_from || '18:00';
        h += blk('2 · Time of day', `<div class="choices">${ch('band', 'day', 'Day time', 'before ' + ev)}${ch('band', 'evening', 'Evening', 'from ' + ev)}</div>`);
        h += blk('3 · How long', `<div class="choices">${[60, 90, 120].map((m) => ch('mins', m, LC.durLabel(m), N(t[F.band][m].price))).join('')}</div><p class="note">Not one of these? Tap <b>Custom price</b> above.</p>`);
        h += blk('4 · When', whenHTML('Start now', 'timer starts') + (F.when === 'now' ? startHTML() : '') + clashHTML());
      }
      if (F.kind === 'custom') h += customHTML();
    }
    if (f === 'venue') {
      h += blk('1 · Type of event', `<div class="fld"><select id="vEvent" class="big-select">${LC.EVENTS.map((x) => `<option${x === F.event ? ' selected' : ''}>${E(x)}</option>`).join('')}</select></div>`);
      h += blk('2 · Where is it?', `<div class="choices">${Object.keys(LC.VENUES).map((k) => ch('venue', k, LC.VENUES[k], '', true)).join('')}</div>`);
      h += blk('3 · How long', `<div class="choices">${Object.keys(LC.VLEN).map((k) => ch('vlen', k, LC.VLEN[k], venueRate(k), true)).join('')}</div>${F.vlen === 'hours' ? stepper('hours', 'Number of hours', F.hours) : ''}`);
      h += blk('4 · When', whenHTML('Today, now', 'event is on') + clashHTML());
    }
    if (F.kind === 'visit') { h += memberPicker(); if (f === 'turf') h += teamTimeHTML(); }
    else h += customerBlock();
    if (f === 'venue') { const q = LC.quote(Object.assign({}, F, { cust: custNow() })); if (q.agreed) h += blk('Agreed price', `<div class="fld"><label for="vAgreed">Price agreed with the customer (UGX)</label><input id="vAgreed" class="num" type="number" inputmode="numeric" min="0" value="${E(F.agreed)}" placeholder="e.g. 1500000" enterkeyhint="done"></div><p class="note">The director has not set venue prices yet, so type the price you agreed.</p>`); }
    const needPay = F.kind !== 'visit' && !((F.fac === 'turf' || F.fac === 'venue') && F.when === 'book' && F.paid === false && F.kind !== 'custom');
    if (needPay) { if (!LC.payOn(F.pay)) F.pay = 'cash'; h += blk('Paid by', `<div class="choices">${Object.keys(LC.PAY).map((k) => LC.payOn(k) ? ch('pay', k, LC.PAY[k], '', true) : payOff(k)).join('')}</div><p class="pay-note">Only cash for now. Mobile money, card and bank are switched off.</p>` + partHTML()); }
    if (F.kind !== 'visit' && F.kind !== 'custom' && !(f === 'venue' && LC.quote(Object.assign({}, F, { cust: custNow() })).agreed)) {
      const dir = LC.user.role === 'director';
      h += F.disc.on ? blk('Discount', `<div class="fld"><label for="damt">Amount to charge (UGX)</label><input id="damt" class="num" type="number" inputmode="numeric" min="0" value="${E(F.disc.amount)}" enterkeyhint="next"></div><div class="fld"><label for="dwhy">Reason</label><input id="dwhy" value="${E(F.disc.reason)}" placeholder="Why the lower price?" enterkeyhint="done"></div><p class="note">${dir ? 'You are the director, so this discount is approved at once.' : 'The director must approve this discount. The payment is saved now and marked “awaiting director”.'}</p><button type="button" class="linkbtn" id="discOff">Remove discount</button>`)
        : `<button type="button" class="linkbtn" id="discOn" style="margin:2px 2px 12px">Give a discount${dir ? '' : ' (director approves)'}</button>`;
    }
    h += '<div class="form-end"></div>';
    $('#saleForm').innerHTML = h;
    wireForm(); updateTotal(); saveDraft();
  }
  const payOff = (k) => `<button type="button" class="ch sm off" disabled aria-disabled="true" title="Switched off for now"><b>${E(LC.PAY[k])}</b><small>off</small></button>`;
  const payBtns = () => Object.keys(LC.PAY).map((k) => LC.payOn(k) ? `<button type="button" class="ch sm${k === 'cash' ? ' on' : ''}" data-pay="${k}"><b>${LC.PAY[k]}</b></button>` : payOff(k)).join('');
  const blk = (t, inner, em) => `<div class="blk"><h4>${t}${em ? '<em>' + em + '</em>' : ''}</h4>${inner}</div>`;
  function ch(field, val, a, b, small) {
    const cur = field === 'paid' ? (F.paid ? 'yes' : 'no') : F[field];
    return `<button type="button" class="ch${small ? ' sm' : ''}${String(cur) === String(val) ? ' on' : ''}" data-f="${field}" data-v="${E(val)}"><b>${E(a)}</b>${b ? `<small>${E(b)}</small>` : ''}</button>`;
  }
  const chi = (field, val, icon, a, b) => ch(field, val, a, b).replace('<b>', `<span class="ch-ic">${icon}</span><b>`);
  /* Memberships: the 31 days count from the first day the person really started. */
  function startDateHTML() {
    const t = LC.today(); if (!F.mstart || F.mstart > t) F.mstart = t; const late = F.mstart < t;
    return `<div class="mstart"><div class="fld"><label for="mstart">First day of the membership</label><input id="mstart" type="date" value="${F.mstart}" max="${t}" min="${LC.addDays(t, -62)}"></div>
      <p class="note">Valid 31 days: <b>${LC.niceDate(F.mstart)}</b> to <b>${LC.niceDate(LC.memberEnd(F.mstart))}</b>${late ? ' · started ' + LC.dayDiff(F.mstart, t) + ' day' + (LC.dayDiff(F.mstart, t) === 1 ? '' : 's') + ' ago, so <b>' + Math.max(0, LC.dayDiff(t, LC.memberEnd(F.mstart))) + ' days are left</b>' : ''}. Then the balance goes to zero.</p>${late ? '' : '<p class="note">Entering someone who started earlier? Change the first day.</p>'}</div>`;
  }
  /* Part payment: the customer pays only part now; the rest shows as a balance to collect. */
  function partHTML() {
    const q = LC.quote(Object.assign({}, F, { cust: custNow() })); const due = dueNow(q);
    if (!F.part.on) return `<button type="button" class="linkbtn" id="partOn" style="margin-top:10px">Paying only part now? (balance owed)</button>`;
    const a = +F.part.amount || 0; const bal = Math.max(0, due - a);
    return `<div class="partbox"><div class="fld"><label for="pamt">Amount paid now (UGX)</label><input id="pamt" class="num" type="number" inputmode="numeric" min="0" value="${E(F.part.amount)}" placeholder="e.g. ${N(Math.round(due / 2))}" enterkeyhint="done"></div>
      <div class="part-sum"><div><span>Price</span><b>${N(due)}</b></div><div><span>Paid now</span><b id="pNow">${N(a)}</b></div><div class="o"><span>Balance owed</span><b id="pBal">${N(bal)}</b></div></div>
      <p class="note">The balance shows under <b>Balances to collect</b> and the director is told. Collect it from the customer's next visit.</p><button type="button" class="linkbtn" id="partOff">They pay everything now</button></div>`;
  }
  const dueNow = (q) => { let amt = q.list; if (F.disc.on && F.disc.amount !== '' && +F.disc.amount < q.list) amt = Math.max(0, +F.disc.amount); return amt; };
  /* Custom turf price: for people who do not fit the normal slots (a school for 3 hours, a 45-minute game…). */
  function customHTML() {
    const t = LC.today(); const mins = Math.max(15, +F.cmins || 60); const st = LC.parse((F.cdate || t) + 'T' + (F.ctime || '12:00') + ':00'); const end = new Date(st.getTime() + mins * 60000);
    const hrs = Math.floor(mins / 60), mm = mins % 60;
    return blk('2 · Custom price', `<div class="custom-in"><p class="note" style="margin:0 0 10px">For a group that does not fit the normal slots. Type what you agreed: <b>the director approves the price</b>.</p>
      <div class="two"><div class="fld"><label for="cDate">Day they start</label><input id="cDate" type="date" value="${E(F.cdate || t)}" min="${t}"></div><div class="fld"><label for="cTime">Start time</label><input id="cTime" type="time" value="${E(F.ctime || '12:00')}" step="300"></div></div>
      <div class="fld"><label>How long</label><div class="choices">${[45, 60, 90, 120, 180, 240].map((m) => `<button type="button" class="ch sm${mins === m ? ' on' : ''}" data-cm="${m}"><b>${LC.durLabel(m)}</b></button>`).join('')}</div>
        <div class="two" style="margin-top:8px"><div class="fld"><label for="cHr">Hours</label><input id="cHr" class="num" type="number" inputmode="numeric" min="0" max="12" value="${hrs}"></div><div class="fld"><label for="cMn">Minutes</label><input id="cMn" class="num" type="number" inputmode="numeric" min="0" max="59" step="5" value="${mm}"></div></div></div>
      <div class="fld"><label for="cAmt">Amount agreed (UGX)</label><input id="cAmt" class="num big-num" type="number" inputmode="numeric" min="0" value="${E(F.camount)}" placeholder="e.g. 150000"></div>
      <div class="fld"><label for="cNote">What it is for (optional)</label><input id="cNote" value="${E(F.cnote)}" placeholder="e.g. school training, 30 pupils"></div>
      <p class="note">On the turf <b>${LC.niceDate(F.cdate || t)}</b>, <b>${E(F.ctime)}</b>–<b>${LC.time(LC.iso(end))}</b> (${LC.durLabel(mins)}).${(F.cdate || t) > t ? ' It is saved as a booking.' : ' The timer starts at the start time.'}</p>${clashHTML()}</div>`);
  }
  /* Team check-in on the turf: how long they play today. */
  function teamTimeHTML() {
    if (!F.member) return '';
    if (!F.tstart) { const n = new Date(); F.tstart = LC.pad(n.getHours()) + ':' + LC.pad(n.getMinutes()); }
    const st = LC.parse(LC.today() + 'T' + F.tstart + ':00'); const end = new Date(st.getTime() + F.tmins * 60000);
    return blk('3 · Time on the turf today', `<div class="choices">${[60, 90, 120, 180].map((m) => `<button type="button" class="ch sm${+F.tmins === m ? ' on' : ''}" data-tm="${m}"><b>${LC.durLabel(m)}</b></button>`).join('')}</div>
      <div class="tstart"><div class="fld"><label for="tstart">Time start</label><div class="tstart-row"><input id="tstart" type="time" value="${F.tstart}" step="60"><button type="button" class="btn-sm ghost" id="tNow">Now</button></div></div><p class="note">The timer runs <b>${F.tstart}</b> to <b>${LC.time(LC.iso(end))}</b>. Already paid on their monthly invoice: nothing to collect today.</p></div>${clashHTML()}`);
  }
  /* Turf: the time the game starts. The hours paid for count from here (default: now). */
  function startHTML() {
    const now = new Date(); if (!F.tstart) F.tstart = LC.pad(now.getHours()) + ':' + LC.pad(now.getMinutes());
    const st = LC.parse(LC.today() + 'T' + F.tstart + ':00'); const end = new Date(st.getTime() + F.mins * 60000);
    const diff = Math.round((st - now) / 60000);
    return `<div class="tstart"><div class="fld"><label for="tstart">Time start</label><div class="tstart-row"><input id="tstart" type="time" value="${F.tstart}" step="60"><button type="button" class="btn-sm ghost" id="tNow">Now</button></div></div>
      <p class="note"><b>${LC.durLabel(F.mins)}</b> counts from <b>${F.tstart}</b> to <b>${LC.time(LC.iso(end))}</b>${diff > 1 ? ' · the timer waits ' + diff + ' min until the start' : diff < -1 ? ' · started ' + (-diff) + ' min ago' : ''}.</p></div>`;
  }
  const stepper = (field, label, v) => `<div class="fld" style="margin-top:10px"><label for="st_${field}">${label}</label><div class="stepper" data-field="${field}"><button type="button" data-step="-1" aria-label="Less">−</button><input id="st_${field}" class="num" type="number" inputmode="numeric" min="1" value="${v}"><button type="button" data-step="1" aria-label="More">+</button></div></div>`;
  function venueRate(k) { const v = LC.prices().venue; const r = k === 'hours' ? v.hour.price : v[k].price; return r ? N(r) + (k === 'hours' ? '/hour' : '') : 'agreed price'; }
  function whenHTML(nowLabel, nowSub) {
    return `<div class="choices">${ch('when', 'now', nowLabel, nowSub)}${ch('when', 'book', 'Book a date', 'for later')}</div>` + (F.when === 'book' ? `<div class="two" style="margin-top:10px"><div class="fld"><label for="bdate">Date</label><input type="date" id="bdate" value="${F.bdate}" min="${LC.today()}"></div><div class="fld"><label for="btime">Start time</label><input type="time" id="btime" value="${F.btime}" step="900"></div></div><div class="choices" style="margin-top:4px">${ch('paid', 'yes', 'Paid now', '')}${ch('paid', 'no', 'Pays later', '')}</div>` : '');
  }
  function custNow() { return F.cust_id ? (LC.data.customers || []).find((c) => c.id === F.cust_id) : LC.findCustomer(F.name, F.phone); }
  /* Red box when the person still owes money from before, with a button to collect it now. */
  function oweHTML(custId) {
    const ds = custId ? LC.debtsOf(custId) : []; if (!ds.length) return '';
    return `<div class="owebox"><div><b>${E(ds[0].name)} owes ${M(LC.sum(ds, 'open'))}</b>${ds.slice(0, 3).map((d) => `<span>${E(LC.debtText(d))} · ${N(d.open)}</span>`).join('')}</div><button type="button" class="btn-sm" data-collect="${E(custId)}">Collect</button></div>`;
  }
  function customerBlock() {
    const c = F.cust_id ? (LC.data.customers || []).find((x) => x.id === F.cust_id) : null;
    const nameLabel = F.fac === 'venue' ? 'Name of the person or organisation booking' : F.ctype === 'individual' ? 'Full name' : F.ctype === 'school' ? 'School name' : 'Group / team name';
    let inner = c ? `<div class="known"><span class="known-ic">✓</span><div><b>${E(c.name)}${c.cno ? ` <em class="cno">${E(LC.cardNo(c))}</em>` : ''}</b><span>Returning customer · ${E(c.phone || 'no phone')} · ${E(LC.CTYPES[c.ctype] || '')}</span></div><button type="button" class="linkbtn" id="custChange">Change</button></div>${oweHTML(c.id)}`
      : `<div class="fld csearch"><label for="cq">Returning customer? Search the register</label><input id="cq" value="${E(F.cq)}" placeholder="Name, phone or card number (e.g. 1023)" autocomplete="off" enterkeyhint="search"><div id="cqRes"></div></div>
         <div class="or-new"><span>or a new customer</span></div>
         <div class="fld"><label for="cname">${nameLabel}</label><input id="cname" value="${E(F.name)}" placeholder="Type the name" autocomplete="off" autocapitalize="words" enterkeyhint="next"></div>
         <div class="fld"><label for="cphone">Phone number <small>(for the card on WhatsApp)</small></label><input id="cphone" type="tel" inputmode="tel" value="${E(F.phone)}" placeholder="07XX XXX XXX" enterkeyhint="done"></div>
         <div id="dupBox"></div>`;
    inner += `<div class="choices" style="margin-top:10px">${Object.keys(LC.CTYPES).map((k) => ch('ctype', k, LC.CTYPES[k], '', true)).join('')}</div>`;
    if (F.fac !== 'turf' || F.kind === 'custom') inner += stepper('heads', F.fac === 'venue' ? 'Number of guests expected' : 'Number of people', F.heads);
    if (F.fac !== 'venue') inner += agreedHTML();
    inner += topupHTML();
    const n = F.fac === 'turf' ? (F.kind === 'custom' ? '3' : '5') : F.fac === 'venue' ? '5' : '2';
    return blk(n + (F.fac === 'turf' ? ' · Who is playing' : F.fac === 'venue' ? ' · Who is booking' : ' · Customer'), inner);
  }
  function cqResHTML() {
    const q = (F.cq || '').trim(); if (!q) return '';
    const list = LC.findCustomers(q, 6);
    if (!list.length) return `<div class="cq-none">No one found for “${E(q)}”. Check the card number, or register them below as new.</div>`;
    return `<div class="cq-list">${list.map((c) => { const am = LC.FACS.map((ff) => LC.activeMembership(c.id, ff)).filter(Boolean)[0]; const ow = LC.owes(c.id); return `<button type="button" class="cq-row" data-use="${c.id}"><span class="cq-no">${c.cno ? E(LC.cardNo(c)) : '—'}</span><span class="cq-mid"><b>${E(c.name)}</b><small>${E(c.phone || 'no phone')} · ${E(LC.CTYPES[c.ctype] || '')}${am ? ' · member: ' + E(am.label) + ', ' + LC.daysLeftText(am) : ''}</small></span>${ow ? `<span class="pill bad">owes ${N(ow)}</span>` : ''}</button>`; }).join('')}</div>`;
  }
  function dupHTML() {
    if (F.cust_id) return '';
    const ds = LC.dupes(F.name, F.phone); if (!ds.length) return '';
    return `<div class="dupe"><b>${ds[0].why === 'similar' ? 'Is this the same person?' : 'Already registered. Don\'t enter them twice.'}</b>${ds.map((d) => { const am = LC.FACS.map((ff) => LC.activeMembership(d.c.id, ff)).filter(Boolean)[0]; return `<div class="dupe-row"><div><b>${E(d.c.name)}${d.c.cno ? ' · ' + E(LC.cardNo(d.c)) : ''}</b><span>${E(d.c.phone || 'no phone')} · ${E(LC.CTYPES[d.c.ctype] || '')}${d.why === 'phone' ? ' · same phone' : ''}${am ? ' · member: ' + E(am.label) + (am.sessions ? ', ' + LC.memberLeft(am) + ' left' : '') + ' until ' + LC.niceDate(am.to) : ''}</span></div><button type="button" class="btn-sm" data-use="${d.c.id}">Use this</button></div>`; }).join('')}</div>`;
  }
  function topupHTML() {
    if (!isMemberKind()) return '';
    const c = custNow(); const am = c ? LC.activeMembership(c.id, F.fac) : null; if (!am) { F.topup = null; return ''; }
    if (F.topup === null || F.topup === undefined) F.topup = am.id;
    return `<div class="topup"><b>${E(c.name)} already has ${E(am.label)}</b><span>${am.sessions ? LC.memberLeft(am) + ' sessions left · ' : ''}${LC.daysLeftText(am)} · until ${LC.niceDate(am.to)}</span><div class="choices" style="margin-top:8px"><button type="button" class="ch sm${F.topup ? ' on' : ''}" data-top="yes"><b>Top up this one</b><small>${F.kind === 'package' ? 'adds the sessions' : 'adds 31 days'}</small></button><button type="button" class="ch sm${!F.topup ? ' on' : ''}" data-top="no"><b>Start a new one</b><small>separate</small></button></div></div>`;
  }
  function agreedHTML() { const c = custNow(); if (!c || !c.rate) return ''; const k = Object.keys(c.rate).filter((x) => x.indexOf(F.fac) === 0 && c.rate[x]); return k.length ? `<p class="note"><b>Agreed rate:</b> ${k.map((x) => M(c.rate[x]) + ' per head (' + x.split('_')[1] + ')').join(', ')} · set by the director.</p>` : ''; }
  function clashHTML() {
    F.clash = null; let start, mins;
    if (F.fac === 'turf' && F.kind === 'custom') { start = LC.parse((F.cdate || LC.today()) + 'T' + (F.ctime || '12:00') + ':00'); mins = Math.max(15, +F.cmins || 60); }
    else if (F.fac === 'turf' && F.kind === 'visit') { start = LC.parse(LC.today() + 'T' + (F.tstart || '00:00') + ':00'); mins = +F.tmins || 120; }
    else { start = F.when === 'now' ? (F.fac === 'turf' && F.tstart ? LC.parse(LC.today() + 'T' + F.tstart + ':00') : new Date()) : LC.parse(F.bdate + 'T' + F.btime + ':00'); mins = F.fac === 'turf' ? F.mins : F.vlen === 'full' ? 720 : F.vlen === 'half' ? 360 : (+F.hours || 1) * 60; }
    if (!start || isNaN(start)) return '';
    const end = new Date(start.getTime() + mins * 60000); let hit = null;
    if (F.fac === 'turf' || (F.fac === 'venue' && F.venue === 'turf')) hit = LC.turfBusy(start, end);
    if (!hit && F.fac === 'venue') { (LC.data.bookings || []).filter((b) => b.fac === 'venue' && b.venue === F.venue && b.status !== 'cancelled').forEach((b) => { const s0 = LC.parse(b.date + 'T' + b.time + ':00'); const e0 = new Date(s0.getTime() + b.mins * 60000); if (start < e0 && end > s0) hit = [s0, e0, b.name + ' (' + b.event + ' ' + b.time + ')']; }); }
    let out = '';
    if (hit) { F.clash = hit[2]; const free = Math.floor((hit[0] - start) / 60000); out = `<div class="badbox">${F.fac === 'venue' ? E(LC.VENUES[F.venue]) : 'The turf'} is taken: ${E(hit[2])}.${free >= 60 ? ' Only ' + free + ' minutes are free before then.' : ' Pick another time.'}</div>`; }
    if (F.fac === 'turf' && (F.when === 'now' || F.kind === 'visit')) { const late = runningTimers().filter((t) => LC.parse(t.end) < new Date()); if (late.length) out += `<div class="warnbox">${late.map((t) => E(t.name)).join(', ')}: time is up but not cleared. Tap <b>Done</b> on their timer when they leave.</div>`; }
    return out;
  }
  function memberList() {
    const all = (LC.data.memberships || []).filter((m) => m.fac === F.fac && LC.memberLive(m));
    return LC.search(F.mq, all, (m) => [m.name, m.phone, m.cust_id]);
  }
  function memRowHTML(m) {
    const left = LC.memberLeft(m); const dl = LC.daysLeft(m); const c = LC.cust(m.cust_id); const ow = LC.owes(m.cust_id);
    const big = left == null ? Math.max(0, dl) : left; const smallT = left == null ? (dl === 1 ? 'day left' : 'days left') : 'sessions left';
    return `<button type="button" class="mem${F.member && F.member.id === m.id ? ' on' : ''}" data-m="${m.id}"><b>${E(m.name)}${m.heads > 1 ? ' · ' + m.heads + ' people' : ''}${c && c.cno ? ` <em class="cno">${E(LC.cardNo(c))}</em>` : ''}</b><span class="left">${big}<small>${smallT}</small></span><span>${E(m.label)} · ${left != null ? LC.daysLeftText(m) + ' · ' : ''}until ${LC.niceDate(m.to)}${dl <= 3 ? ' · <b class="soon">ends soon</b>' : ''}${ow ? ' · <b class="soon">owes ' + N(ow) + '</b>' : ''}</span><span class="bar"><i style="width:${(left != null ? left / m.sessions : 1 - LC.daysUsedPct(m)) * 100}%"></i></span></button>`;
  }
  function memberPicker() {
    const list = memberList(); const all = (LC.data.memberships || []).filter((m) => m.fac === F.fac && LC.memberLive(m)).length;
    const rows = list.slice(0, 40).map(memRowHTML).join('');
    const empty = F.fac === 'turf' ? 'No team found. Teams appear here when the director makes their monthly invoice.' : (F.mq ? 'No active member matches “' + E(F.mq) + '”. Try the card number.' : 'No active member found. Their 31 days may be over. Sell a new one instead.');
    return blk('2 · Find the ' + (F.fac === 'turf' ? 'team' : 'member'), `<div class="fld"><input id="mq" value="${E(F.mq)}" placeholder="Search name, phone or card number" autocomplete="off" enterkeyhint="search"></div><div id="memList">${rows || '<div class="empty">' + empty + '</div>'}</div>${F.member ? oweHTML(F.member.cust_id) : ''}${F.member && F.member.heads > 1 ? stepper('heads', 'People checking in', F.heads) : ''}`, all + ' active');
  }

  function wireForm() {
    const form = $('#saleForm');
    $$('.ch[data-f]', form).forEach((b) => (b.onclick = () => {
      keepInputs(); const fl = b.dataset.f, v = b.dataset.v;
      if (fl === 'paid') F.paid = v === 'yes'; else if (fl === 'mins' || fl === 'sessions') F[fl] = +v; else F[fl] = v;
      if (fl === 'kind') { F.member = null; F.disc.on = false; F.topup = null; F.mq = ''; }
      drawForm();
    }));
    $$('[data-top]', form).forEach((b) => (b.onclick = () => { keepInputs(); const am = LC.activeMembership(custNow().id, F.fac); F.topup = b.dataset.top === 'yes' ? am.id : false; drawForm(); }));
    $$('.stepper', form).forEach((st) => { const fld = st.dataset.field; const i = $('input', st);
      $$('[data-step]', st).forEach((b) => (b.onclick = () => { i.value = Math.max(1, (+i.value || 1) + +b.dataset.step); F[fld] = +i.value; if (fld === 'hours') { keepInputs(); drawForm(); } else { updateTotal(); saveDraft(); } }));
      i.oninput = () => { F[fld] = Math.max(1, +i.value || 1); updateTotal(); saveDraft(); };
      if (fld === 'hours') i.onchange = () => { keepInputs(); drawForm(); };
    });
    const pickMem = (b) => (b.onclick = () => { keepInputs(); F.member = LC.data.memberships.find((m) => m.id === b.dataset.m); F.heads = F.member.heads || 1; if (F.fac === 'turf') { const inv = (LC.data.invoices || []).find((i) => i.id === F.member.inv_id); if (inv && inv.mins) F.tmins = +inv.mins; } drawForm(); });
    $$('.mem', form).forEach(pickMem);
    const mq = $('#mq'); if (mq) mq.oninput = () => { F.mq = mq.value; $('#memList').innerHTML = memberList().slice(0, 40).map(memRowHTML).join('') || `<div class="empty">No one matches “${E(F.mq)}”. Try the card number or part of the name.</div>`; $$('#memList .mem').forEach(pickMem); };
    const ms = $('#mstart'); if (ms) ms.onchange = () => { F.mstart = ms.value || LC.today(); keepInputs(); drawForm(); };
    const bd = $('#bdate'), bt = $('#btime');
    if (bd) bd.onchange = () => { F.bdate = bd.value; keepInputs(); drawForm(); };
    if (bt) bt.onchange = () => { F.btime = bt.value; if (F.fac === 'turf') F.band = LC.bandFor(bt.value); keepInputs(); drawForm(); };
    const ts = $('#tstart'); if (ts) ts.onchange = () => { if (ts.value) { F.tstart = ts.value; F.band = LC.bandFor(ts.value); } keepInputs(); drawForm(); };
    const tn = $('#tNow'); if (tn) tn.onclick = () => { const n = new Date(); F.tstart = LC.pad(n.getHours()) + ':' + LC.pad(n.getMinutes()); F.band = LC.bandFor(F.tstart); keepInputs(); drawForm(); };
    $$('[data-tm]', form).forEach((b) => (b.onclick = () => { keepInputs(); F.tmins = +b.dataset.tm; drawForm(); }));
    // custom turf price
    $$('[data-cm]', form).forEach((b) => (b.onclick = () => { keepInputs(); F.cmins = +b.dataset.cm; drawForm(); }));
    const cHr = $('#cHr'), cMn = $('#cMn'); const setMins = () => { F.cmins = Math.max(0, (+cHr.value || 0) * 60 + (+cMn.value || 0)); };
    if (cHr) { cHr.onchange = cMn.onchange = () => { setMins(); keepInputs(); drawForm(); }; cHr.oninput = cMn.oninput = () => { setMins(); updateTotal(); }; }
    const cD = $('#cDate'), cT = $('#cTime'), cA = $('#cAmt'), cN = $('#cNote');
    if (cD) cD.onchange = () => { F.cdate = cD.value || LC.today(); keepInputs(); drawForm(); };
    if (cT) cT.onchange = () => { F.ctime = cT.value || F.ctime; keepInputs(); drawForm(); };
    if (cA) cA.oninput = () => { F.camount = cA.value; updateTotal(); saveDraft(); };
    if (cN) cN.oninput = () => { F.cnote = cN.value; saveDraft(); };
    const ve = $('#vEvent'); if (ve) ve.onchange = () => { F.event = ve.value; updateTotal(); saveDraft(); };
    const va = $('#vAgreed'); if (va) va.oninput = () => { F.agreed = va.value; updateTotal(); saveDraft(); };
    const don = $('#discOn'); if (don) don.onclick = () => { keepInputs(); F.disc.on = true; F.disc.amount = LC.quote(Object.assign({}, F, { cust: custNow() })).list; drawForm(); $('#damt').focus(); };
    const doff = $('#discOff'); if (doff) doff.onclick = () => { keepInputs(); F.disc = { on: false, amount: '', reason: '' }; drawForm(); };
    const da = $('#damt'), dw = $('#dwhy'); if (da) da.oninput = () => { F.disc.amount = da.value; updateTotal(); saveDraft(); }; if (dw) dw.oninput = () => { F.disc.reason = dw.value; saveDraft(); };
    const pon = $('#partOn'); if (pon) pon.onclick = () => { keepInputs(); F.part = { on: true, amount: '' }; drawForm(); const pa = $('#pamt'); if (pa) pa.focus(); };
    const poff = $('#partOff'); if (poff) poff.onclick = () => { keepInputs(); F.part = { on: false, amount: '' }; drawForm(); };
    const pa = $('#pamt'); if (pa) pa.oninput = () => { F.part.amount = pa.value; const due = dueNow(LC.quote(Object.assign({}, F, { cust: custNow() }))); $('#pNow').textContent = N(+pa.value || 0); $('#pBal').textContent = N(Math.max(0, due - (+pa.value || 0))); updateTotal(); saveDraft(); };
    const cc = $('#custChange'); if (cc) cc.onclick = () => { keepInputs(); F.cust_id = null; F.topup = null; drawForm(); const q = $('#cq'); if (q) q.focus(); };
    $$('[data-collect]', form).forEach((b) => (b.onclick = () => openCollect(LC.debtsOf(b.dataset.collect))));
    const cq = $('#cq'); if (cq) { const run = () => { const box = $('#cqRes'); box.innerHTML = cqResHTML(); $$('[data-use]', box).forEach((b) => (b.onclick = () => useCustomer(b.dataset.use))); }; cq.oninput = () => { F.cq = cq.value; run(); }; run(); }
    const cn = $('#cname'), cp = $('#cphone');
    if (cn) {
      let tm; const check = () => { clearTimeout(tm); tm = setTimeout(() => { const box = $('#dupBox'); if (!box) return; box.innerHTML = dupHTML(); $$('[data-use]', box).forEach((b) => (b.onclick = () => useCustomer(b.dataset.use))); }, 250); };
      cn.oninput = () => { F.name = cn.value; F.forceNew = false; check(); updateTotal(); saveDraft(); };
      cp.oninput = () => { F.phone = cp.value; F.forceNew = false; check(); saveDraft(); };
      check();
    }
  }
  function useCustomer(id) {
    const c = LC.data.customers.find((x) => x.id === id); keepInputs();
    F.cust_id = c.id; F.name = c.name; F.phone = c.phone || ''; F.ctype = c.ctype || 'individual'; F.forceNew = false; F.topup = null; F.cq = '';
    if (c.ctype !== 'individual' && F.fac !== 'turf') F.heads = c.heads || F.heads;
    const am = LC.activeMembership(c.id, F.fac);
    drawForm();
    if (LC.owes(c.id)) toast(c.name + ' owes ' + M(LC.owes(c.id)) + ' from before. Tap Collect to take it.');
    else if (am && (F.kind === 'daily')) toast(c.name + ' is a member: you can use Member check-in instead.');
  }
  function keepInputs() {
    const cn = $('#cname'), cp = $('#cphone'); if (cn) F.name = cn.value; if (cp) F.phone = cp.value;
    $$('.stepper').forEach((st) => { const i = $('input', st); F[st.dataset.field] = Math.max(1, +i.value || 1); });
    const da = $('#damt'), dw = $('#dwhy'), va = $('#vAgreed'), ve = $('#vEvent'), pa = $('#pamt'), cA = $('#cAmt'), cN = $('#cNote'), cq = $('#cq');
    if (da) F.disc.amount = da.value; if (dw) F.disc.reason = dw.value; if (va) F.agreed = va.value; if (ve) F.event = ve.value; if (pa) F.part.amount = pa.value; if (cA) F.camount = cA.value; if (cN) F.cnote = cN.value; if (cq) F.cq = cq.value;
  }

  function updateTotal() {
    if (!F) return; const btn = $('#goBtn'); const s = $('#totS');
    if (F.kind === 'visit') {
      $('#totL').textContent = F.member ? F.member.name : 'Pick a ' + (F.fac === 'turf' ? 'team' : 'member');
      $('#totV').textContent = F.member ? (F.member.sessions ? (LC.memberLeft(F.member) - (F.heads || 1)) + ' left after' : LC.daysLeftText(F.member)) : '—';
      s.hidden = true; btn.textContent = F.fac === 'turf' ? 'Check in & start' : 'Check in'; btn.disabled = !F.member || !!F.clash; return;
    }
    const q = LC.quote(Object.assign({}, F, { cust: custNow() }));
    let amt = dueNow(q); const part = F.part && F.part.on && F.part.amount !== '' && +F.part.amount < amt;
    $('#totL').textContent = part ? 'Paid now · owes ' + N(amt - (+F.part.amount || 0)) : F.kind === 'custom' ? 'Custom · director approves' : (F.fac === 'venue' ? (LC.VLEN[F.vlen] || '') + ' · ' + F.heads + ' guests' : q.label + (F.fac !== 'turf' && F.heads > 1 ? ' × ' + F.heads : ''));
    $('#totV').textContent = M(part ? +F.part.amount || 0 : amt); s.hidden = !part && amt === q.list; s.textContent = M(part ? amt : q.list);
    const later = (F.fac === 'turf' || F.fac === 'venue') && F.when === 'book' && F.kind !== 'custom';
    btn.textContent = F.kind === 'custom' ? 'Record payment' : later ? (F.paid ? 'Book & record' : 'Book the date') : F.fac === 'turf' ? 'Start & record' : F.topup && isMemberKind() ? 'Record top-up' : 'Record payment';
    btn.disabled = !!F.clash;
  }

  $('#saleForm').addEventListener('submit', async (e) => {
    e.preventDefault(); keepInputs(); const btn = $('#goBtn');
    try {
      if (F.kind === 'visit') {
        if (!F.member) return toast('Pick the ' + (F.fac === 'turf' ? 'team' : 'member') + ' first.');
        if (F.clash) return toast('The turf is taken at that time.');
        btn.disabled = true; const r = F.fac === 'turf' ? await LC.checkinTurf(F.member, { mins: F.tmins, tstart: F.tstart, heads: F.heads }) : await LC.checkin(F.member, F.heads);
        LC.store.del(DRAFT); $('#sheet').hidden = true; showDone(r.sale, null, r.membership, r.timer); return;
      }
      if (!F.name.trim()) { toast('Search the register or type the customer\'s name.'); const cn = $('#cq') || $('#cname'); if (cn) cn.focus(); return; }
      if ((F.fac === 'turf' || F.fac === 'venue') && F.when === 'book' && F.kind !== 'custom' && (!F.bdate || !F.btime)) return toast('Choose the date and start time.');
      if (F.kind === 'custom') { if (!(+F.cmins >= 15)) return toast('How long will they play? At least 15 minutes.'); if (!(+F.camount > 0)) { toast('Type the amount agreed.'); return $('#cAmt').focus(); } if (!F.ctime) return toast('Choose the start time.'); }
      if (F.clash) return toast('That place is taken at that time.');
      const q = LC.quote(Object.assign({}, F, { cust: custNow() }));
      if (F.fac === 'venue' && q.agreed && !(+F.agreed > 0)) { toast('Type the agreed price.'); $('#vAgreed').focus(); return; }
      if (F.disc.on && F.disc.amount !== '' && +F.disc.amount < q.list && !F.disc.reason.trim()) { toast('Give a reason for the discount.'); $('#dwhy').focus(); return; }
      if (F.part.on && (F.part.amount === '' || !(+F.part.amount >= 0))) { toast('Type the amount paid now, or tap "They pay everything now".'); $('#pamt').focus(); return; }
      // stop double entries: a name that is already on the register must be confirmed
      if (!F.cust_id && !F.forceNew) {
        const ds = LC.dupes(F.name, F.phone);
        if (ds.length) {
          const d = ds[0];
          return modal(`<h3>${E(d.c.name)} is already registered</h3><p class="muted">${d.c.cno ? '<b>' + E(LC.cardNo(d.c)) + '</b> · ' : ''}${E(d.c.phone || 'No phone')} · ${E(LC.CTYPES[d.c.ctype] || '')}. Is this the same person?</p>`, 'Yes, same person', async () => { useCustomer(d.c.id); toast('Using ' + d.c.name + '. Check and tap the button again.'); }, 'No, a new person', () => { F.forceNew = true; $('#saleForm').requestSubmit ? $('#saleForm').requestSubmit() : $('#goBtn').click(); });
        }
      }
      btn.disabled = true;
      const r = await LC.sell({ fac: F.fac, kind: F.kind, name: F.name, phone: F.phone, ctype: F.ctype, cust_id: F.cust_id, forceNew: F.forceNew, heads: F.fac === 'turf' && F.kind !== 'custom' ? 1 : F.heads, sessions: F.kind === 'package' ? F.sessions : null, band: F.band, mins: F.mins, when: F.when, tstart: F.fac === 'turf' && F.when === 'now' ? F.tstart : null, bdate: F.bdate, btime: F.btime, paid: F.paid, pay: F.pay, topup: F.topup || null,
        venue: F.venue, event: F.event, vlen: F.vlen, hours: F.hours, agreed: F.agreed, discount: F.disc.on ? { amount: F.disc.amount, reason: F.disc.reason } : null,
        mstart: isMemberKind() && !F.topup ? F.mstart : null, part: F.part.on ? +F.part.amount : null, cmins: F.cmins, camount: F.camount, cdate: F.cdate, ctime: F.ctime, cnote: F.cnote });
      LC.store.del(DRAFT); $('#sheet').hidden = true; showDone(r.sale, r.booking, r.membership, r.timer, r);
    } catch (err) { toast(err.message || 'Could not save. Try again.'); }
    finally { btn.disabled = false; }
  });

  function waLink(phone, text) { const p = LC.wa(phone); return p ? 'https://wa.me/' + p + '?text=' + encodeURIComponent(text) : ''; }
  function showDone(s, b, m, t, res) {
    res = res || {}; const pend = s && s.status === 'pending'; const lines = []; const c = LC.cust((s || b || m || {}).cust_id) || res.customer || null;
    if (s) { lines.push(['Receipt', s.no], ['Customer', s.name + (s.heads > 1 ? ' (' + s.heads + ' people)' : '')]); if (c && c.cno) lines.push(['Card number', LC.cardNo(c)]); lines.push(['Facility', LC.FAC[s.fac].name], ['Item', s.label]); if (s.discount) lines.push(['Normal price', M(s.list)], ['Discount', '−' + M(s.discount)]); if (s.due != null && s.due > s.amount) lines.push(['Price', M(s.due)], ['Paid now', M(s.amount)], ['Balance owed', M(s.due - s.amount)]); if (s.amount) lines.push(['Paid by', LC.PAY[s.pay] || s.pay]); }
    if (b) { if (!s) lines.push(['Customer', b.name], ['Facility', LC.FAC[b.fac].name], ['Item', b.label || ((b.band === 'evening' ? 'Evening' : 'Day time') + ' · ' + LC.durLabel(b.mins))]); if (b.status === 'booked') lines.push(['Booked for', LC.niceDate(b.date) + ', ' + b.time]); if (b.fac === 'venue') lines.push(['Guests', b.people || '-']); if (!b.paid) lines.push(['To pay', M(b.amount)]); }
    if (m) { lines.push(['Valid', LC.niceDate(m.from) + ' – ' + LC.niceDate(m.to)]); if (m.sessions) lines.push(['Sessions left', LC.memberLeft(m) + ' of ' + m.sessions]); else lines.push(['Days left', LC.daysLeftText(m)]); }
    if (t) lines.push(['Time on the turf', LC.time(t.start) + ' – ' + LC.time(t.end)]);
    if (s && (s.kind === 'balance' || s.kind === 'invoice')) lines.push(['Still owed', res.left ? M(res.left) : 'Nothing · cleared']);
    const amount = s ? s.amount : 0;
    const msg = 'LA CADIE SPORTS & LEISURE PARK\n' + lines.map((l) => l[0] + ': ' + l[1]).join('\n') + (s && s.amount ? '\nAmount: ' + M(amount) : '') + '\nThank you! Excite your senses naturally.';
    const wa = waLink((s || b || {}).phone, msg);
    const title = pend ? (b && b.status === 'booked' ? 'Booked · awaiting director' : 'Saved · awaiting director') : s && s.kind === 'visit' ? 'Checked in' : s && (s.kind === 'balance' || s.kind === 'invoice') ? (res.left ? 'Part of the balance paid' : 'Balance cleared') : b && !s ? 'Date booked' : b && s && b.status === 'booked' ? 'Booked and paid' : pend ? 'Saved · awaiting director' : s && s.due > s.amount ? 'Part payment recorded' : s && /top-up/.test(s.label) ? 'Top-up recorded' : 'Payment recorded';
    const newCard = c && res.newCustomer;
    $('#doneIn').innerHTML = `<div class="done-ic${pend ? ' pend' : ''}">${pend ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'}</div><h2>${title}</h2>${pend ? `<p>The director will approve or refuse the ${s.custom ? 'custom price' : 'discount'}. You will get a message here.</p>` : ''}
      ${newCard ? `<div class="newcard"><p><b>${E(c.name)}</b> is new: card number <b>${E(LC.cardNo(c) || 'given when online')}</b>. Send the card to their WhatsApp.</p><div class="card-img" id="doneCard"><span>Making the card…</span></div></div>` : ''}
      <div class="rcpt"><div class="rcpt-h"><img src="img/logo.png" alt="La Cadie"><span>${LC.niceDate(LC.today())}<br>${LC.time(LC.iso(new Date()))} · ${E(LC.user.name)}</span></div><dl>${lines.map((l) => `<dt>${E(l[0])}</dt><dd>${E(l[1])}</dd>`).join('')}</dl>${s && s.kind !== 'visit' ? `<div class="big"><span>${s.due > s.amount ? 'Paid now' : 'Amount'}</span><span>${M(amount)}</span></div>` : ''}</div>
      <div class="done-acts">${c ? `<button class="btn-card" id="doneCardSend">${IKIND.card}${newCard ? 'Send the ' + (LCCARD.info(c).type === 'daily' ? 'daily' : 'membership') + ' card on WhatsApp' : 'Card ' + E(LC.cardNo(c)) + ' · send on WhatsApp'}</button>` : ''}${wa ? `<a class="btn-wa" href="${wa}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" style="width:20px;height:20px"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19Z"/></svg>Send receipt on WhatsApp</a>` : ''}<button class="btn-go" id="doneNew">New sale</button><button class="btn-ghost" id="doneToday">See today's register</button></div>`;
    $('#done').hidden = false;
    $('#doneNew').onclick = () => { $('#done').hidden = true; go('sale'); };
    $('#doneToday').onclick = () => { $('#done').hidden = true; go('today'); };
    const cs = $('#doneCardSend'); if (cs) cs.onclick = () => sendCard(c.id);
    if (newCard) LCCARD.dataURL(LCCARD.info(LC.cust(c.id) || c)).then((u) => { const el = $('#doneCard'); if (el) el.innerHTML = `<img src="${u}" alt="Card ${E(LC.cardNo(c))}">`; }).catch(() => { });
    renderLive();
  }

  /* ================= CARDS ================= */
  async function sendCard(id) {
    const c = LC.cust(id); if (!c) return toast('Customer not found.');
    try { const r = await LCCARD.share(LCCARD.info(c)); toast(r === 'shared' ? 'Card shared' : 'Card saved. Attach the picture in WhatsApp.'); LC.put([['customers', Object.assign({}, c, { card_sent: LC.iso(new Date()) })]]).catch(() => { }); }
    catch (e) { if (e && e.name !== 'AbortError') toast('Could not share: ' + e.message); }
  }
  async function openCard(id) {
    const c = LC.cust(id); if (!c) return; const I = LCCARD.info(c);
    modal(`<h3>${E(c.name)}</h3><p class="muted">${E(I.title.charAt(0) + I.title.slice(1).toLowerCase())} · <b>${E(I.no)}</b>${c.phone ? ' · ' + E(c.phone) : ' · no phone yet'}</p><div class="card-img" id="cardBig"><span>Making the card…</span></div><div class="card-acts"><button type="button" class="btn-sm" id="cardSave">Save picture</button></div>`, 'Send on WhatsApp', async () => { await sendCard(id); }, 'Close');
    $('#cardSave').onclick = async () => { await LCCARD.save(LCCARD.info(LC.cust(id) || c)); toast('Card saved'); };
    try { const u = await LCCARD.dataURL(I); const el = $('#cardBig'); if (el) el.innerHTML = `<img src="${u}" alt="Card ${E(I.no)}">`; } catch (e) { }
  }

  /* ================= BALANCES: collect what customers owe ================= */
  function openCollect(ds) {
    ds = (ds || []).filter((d) => d.open > 0); if (!ds.length) return toast('Nothing is owed.');
    let sel = ds[0];
    const draw = () => `<h3>Collect from ${E(sel.name)}</h3><p class="muted">${E(LC.cardOf(sel.cust_id) || '')} Owes ${M(LC.sum(ds, 'open'))} in total.</p>
      <div class="debt-pick">${ds.map((d) => `<button type="button" class="ch sm${d.key === sel.key ? ' on' : ''}" data-dk="${E(d.key)}"><b>${N(d.open)}</b><small>${E(LC.debtText(d))}</small></button>`).join('')}</div>
      <div class="fld" style="margin-top:10px"><label for="colAmt">Amount paid now (UGX)</label><input id="colAmt" type="number" inputmode="numeric" min="1" value="${sel.open}"></div>
      <div class="choices">${payBtns()}</div><p class="bk-left" id="colLeft"></p>`;
    let pay = 'cash';
    const wire = () => {
      $$('#modalIn [data-dk]').forEach((b) => (b.onclick = () => { sel = ds.find((d) => d.key === b.dataset.dk); $('#modalIn').querySelector('.mbody').innerHTML = draw(); wire(); }));
      $$('#modalIn [data-pay]').forEach((x) => (x.onclick = () => { pay = x.dataset.pay; $$('#modalIn [data-pay]').forEach((y) => y.classList.toggle('on', y === x)); }));
      const a = $('#colAmt'); const left = () => { const v = +a.value || 0; $('#colLeft').innerHTML = v > sel.open ? `<b class="bad">That is more than is owed (${M(sel.open)}).</b>` : v ? (v < sel.open ? 'Still owed after this: <b>' + M(sel.open - v) + '</b>' : '<b>Clears this balance.</b>') : ''; }; a.oninput = left; left();
    };
    modal('<div class="mbody">' + draw() + '</div>', 'Record payment', async () => {
      const v = Math.round(+$('#colAmt').value || 0); if (!(v > 0)) throw new Error('Type the amount paid.'); if (v > sel.open) throw new Error('That is more than is owed (' + M(sel.open) + ').');
      const r = await LC.payBalance(sel, v, pay); setTimeout(() => { showDone(r.sale, null, null, null, { left: r.left, customer: LC.cust(sel.cust_id) }); }, 60);
    });
    wire();
  }
  function remindText(ds) {
    const d = ds[0]; const first = String(d.name).split(' ')[0];
    return 'LA CADIE SPORTS & LEISURE PARK\nHello ' + first + ', a friendly reminder: you have a balance of ' + M(LC.sum(ds, 'open')) + ' with us.\n' + ds.map((x) => '• ' + LC.debtText(x) + ': ' + M(x.open)).join('\n') + (LC.cardOf(d.cust_id) ? '\nYour card number: ' + LC.cardOf(d.cust_id) : '') + '\nPlease pay at the till on your next visit. Thank you!';
  }
  function debtsByCust() { const g = {}; LC.debts().forEach((d) => { const k = d.cust_id || d.name; (g[k] = g[k] || []).push(d); }); return Object.keys(g).map((k) => g[k]).sort((a, b) => LC.sum(b, 'open') - LC.sum(a, 'open')); }
  function oweSecHTML() {
    const groups = debtsByCust(); if (!groups.length) return '';
    return `<h3 class="sec-h" id="oweSec">Balances to collect · ${M(LC.sum(LC.debts(), 'open'))}</h3><div class="list">${groups.map((ds) => { const d = ds[0]; const dem = ds.map((x) => LC.demandedOn(x.ref)).filter(Boolean)[0]; const wa = waLink(d.phone, remindText(ds)); return `<div class="row owe-row${dem ? ' dem' : ''}"><span class="dot" style="background:var(--bad)">${IKIND.owe}</span><div class="mid"><b>${E(d.name)}${LC.cardOf(d.cust_id) ? ' · ' + E(LC.cardOf(d.cust_id)) : ''}</b><span>${ds.map((x) => E(LC.debtText(x))).join(' · ')}</span>${dem ? `<span class="dem-t">Director asked you to collect · ${LC.niceDate(dem.ts.slice(0, 10))}</span>` : ''}</div><div class="amt">${N(LC.sum(ds, 'open'))}<small class="mem-acts"><button class="btn-sm" data-col="${E(d.cust_id || d.name)}">Collect</button>${wa ? `<a class="btn-sm ghost" href="${wa}" target="_blank" rel="noopener">Remind</a>` : ''}</small></div></div>`; }).join('')}</div>`;
  }

  /* ================= TODAY ================= */
  function renderToday() {
    const t = LC.today(); const s = todaySales(); const money = LC.sum(s, 'amount');
    const byPay = LC.group(s.filter((x) => x.amount), 'pay');
    const bks = (LC.data.bookings || []).filter((b) => b.date === t && b.status === 'booked').sort((a, b) => (a.time < b.time ? -1 : 1));
    const up = (LC.data.bookings || []).filter((b) => b.date > t && b.date <= LC.addDays(t, 7) && b.status === 'booked').sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
    let h = `<div class="stat-row"><div class="stat hero"><span>Money taken today · ${LC.niceDate(t)}</span><b>${M(money)}</b><div class="split">${Object.keys(byPay).map((k) => `<span>${E(LC.PAY[k] || k)} ${N(LC.sum(byPay[k], 'amount'))}</span>`).join('') || '<span>No payments yet</span>'}</div></div></div>
      <button class="btn-report" id="repBtn"><svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg><span><b>End of day report</b><small>PDF to the owners on WhatsApp</small></span></button>
      <div class="stat-row four">${LC.FACS.map((f) => { const x = s.filter((y) => y.fac === f); return `<div class="stat"><span>${LC.FAC[f].short}</span><b>${LC.short(LC.sum(x, 'amount'))}</b><span>${LC.sum(x, LC.visitors)} ${f === 'turf' ? 'slots' : f === 'venue' ? 'guests' : 'people'}</span></div>`; }).join('')}</div>
      ${cashCardHTML()}${oweSecHTML()}`;
    h += `<h3 class="sec-h">Bookings today</h3><div class="list">${bks.length ? bks.map((b) => bkHTML(b)).join('') : '<div class="empty">No more bookings today.</div>'}</div>`;
    if (up.length) h += `<h3 class="sec-h">Coming up (next 7 days)</h3><div class="list">${up.map((b) => bkHTML(b, true)).join('')}</div>`;
    h += `<h3 class="sec-h">Today's register (${s.length})</h3><div class="tbl-wrap"><table class="reg"><thead><tr><th>No</th><th>Name</th><th>Member?</th><th class="r">Amount</th></tr></thead><tbody>${s.slice().reverse().map((x, i) => `<tr><td>${s.length - i}<small>${LC.time(x.ts)}</small></td><td><b>${E(x.name)}</b>${x.heads > 1 ? ' ×' + x.heads : ''}<small>${E(LC.FAC[x.fac].short)} · ${E(x.label)}${LC.cardOf(x.cust_id) ? ' · ' + E(LC.cardOf(x.cust_id)) : x.phone ? ' · ' + E(x.phone) : ''}</small></td><td>${x.kind === 'visit' || x.member_id ? '<span class="pill mem">Yes</span>' : 'No'}${x.status === 'pending' ? '<br><span class="pill pend">Awaiting</span>' : ''}${x.due > x.amount ? '<br><span class="pill bad">Owes ' + N(x.due - x.amount) + '</span>' : ''}</td><td class="r">${x.amount ? N(x.amount) : '—'}</td></tr>`).join('') || '<tr><td colspan="4">Nothing yet.</td></tr>'}</tbody></table></div>`;
    $('#v-today').innerHTML = h;
    $('#repBtn').onclick = () => openReport(t);
    $('#bankBtn').onclick = openBanking;
    $$('#v-today [data-start]').forEach((b) => (b.onclick = () => startBk(b.dataset.start)));
    $$('#v-today [data-col]').forEach((b) => (b.onclick = () => { const k = b.dataset.col; openCollect(LC.debts().filter((d) => (d.cust_id || d.name) === k)); }));
  }
  /* ================= CASH AT HAND + BANKING =================
     Every day's cash at hand (cash in less the expenses paid from it) stays with the attendant and adds up
     until he banks it. Whatever he does not bank is carried into the next day. */
  const ICASH = '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/></svg>';
  const IBANK = '<svg viewBox="0 0 24 24"><path d="M3 9.5 12 4l9 5.5"/><path d="M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3 20h18"/></svg>';
  function cashCardHTML() {
    const B = LC.cashNow(LC.data); const at = LC.bankAt(); const p = Math.max(0, Math.min(1, B.hand / at)); const due = B.hand >= at;
    const recent = (LC.data.deposits || []).filter((d) => d.status !== 'void').sort((a, b) => (a.ts < b.ts ? 1 : -1)).slice(0, 3);
    return `<div class="cash-card${due ? ' due' : ''}">
      <div class="cc-h"><span class="cc-ic">${ICASH}</span><div><span>Cash at hand · not yet banked</span><b>${M(B.hand)}</b></div></div>
      <div class="cc-rows">
        <div><span>Brought forward from previous days</span><b>${N(B.handBf)}</b></div>
        <div><span>Today's cash at hand <small>cash in ${N(B.cashIn)} − expenses ${N(B.handExp)}</small></span><b>${B.dayHand >= 0 ? '+' : '−'}${N(Math.abs(B.dayHand))}</b></div>
        ${B.banked ? `<div class="out"><span>Banked today</span><b>−${N(B.banked)}</b></div>` : ''}
        ${B.jHand ? `<div><span>Other cash adjustments (director)</span><b>${B.jHand > 0 ? '+' : '−'}${N(Math.abs(B.jHand))}</b></div>` : ''}
        <div class="cc-tot"><span>Cash at hand now</span><b>${M(B.hand)}</b></div>
      </div>
      <div class="cc-bar"><i style="width:${(p * 100).toFixed(1)}%"></i></div>
      <p class="cc-note">${due ? `<b>Time to bank.</b> Cash at hand has reached ${M(at)}.` : `Bank when it reaches ${M(at)} · ${M(Math.max(0, at - B.hand))} to go.`}</p>
      <button class="btn-bank" id="bankBtn">${IBANK}<span><b>I banked money</b><small>Type the amount and the deposit slip number</small></span></button>
      ${recent.length ? `<div class="cc-dep"><h4>Last banking</h4>${recent.map((d) => `<div><span>${LC.niceDate(d.date)}${d.slip ? ' · slip ' + E(d.slip) : ''}</span><b>${N(d.amount)}</b></div>`).join('')}</div>` : ''}
    </div>`;
  }
  function openBanking() {
    const B = LC.cashNow(LC.data); const t = LC.today();
    modal(`<h3>Money taken to the bank</h3><p class="muted">Cash at hand now: <b>${M(B.hand)}</b>. What you do not bank stays at hand and is carried to the next day.</p>
      <div class="bk-form">
        <div class="fld"><label for="bkAmt">Amount banked (UGX)</label><input id="bkAmt" type="number" inputmode="numeric" min="1" step="1000" placeholder="e.g. 200000"></div>
        <div class="choices">${[1, 0.75, 0.5].map((f) => { const v = Math.floor((B.hand * f) / 10000) * 10000; return v > 0 ? `<button type="button" class="ch sm" data-amt="${v}"><b>${N(v)}</b><small>${f === 1 ? 'all' : Math.round(f * 100) + '%'}</small></button>` : ''; }).join('')}</div>
        <div class="fld"><label for="bkSlip">Deposit slip number</label><input id="bkSlip" placeholder="as written on the bank slip"></div>
        <div class="fld"><label for="bkDate">Day banked</label><input id="bkDate" type="date" value="${t}" max="${t}"></div>
        <p class="bk-left" id="bkLeft"></p>
      </div>`, 'Save banking', async () => {
      const a = Math.round(+$('#bkAmt').value || 0); const slip = $('#bkSlip').value.trim();
      if (!(a > 0)) throw new Error('Type the amount banked.');
      if (a > B.hand) throw new Error('That is more than the cash at hand (' + M(B.hand) + ').');
      if (!slip) throw new Error('Type the deposit slip number.');
      await LC.recordDeposit({ amount: a, slip, date: $('#bkDate').value || t, leftAfter: B.hand - a });
      toast('Banked ' + M(a) + ' · ' + M(B.hand - a) + ' stays at hand'); setTimeout(renderView, 50);
    });
    const left = () => { const a = +$('#bkAmt').value || 0; const l = B.hand - a; $('#bkLeft').innerHTML = a ? (l < 0 ? `<b class="bad">That is more than the cash at hand (${M(B.hand)}).</b>` : `Stays at hand: <b>${M(l)}</b> · goes to the bank: <b>${M(a)}</b>`) : ''; };
    $('#bkAmt').oninput = left; $$('[data-amt]').forEach((b) => (b.onclick = () => { $('#bkAmt').value = b.dataset.amt; left(); }));
  }
  function bkHTML(b, future) {
    const v = b.fac === 'venue';
    return `<div class="bk${v ? ' venue' : ''}"><div class="t">${b.time}<small>${future ? LC.niceDate(b.date).split(' ').slice(0, 3).join(' ') : v ? LC.VLEN[b.vlen] || '' : LC.durLabel(b.mins)}</small></div><div class="mid"><b>${E(b.name)}</b><span>${v ? E(b.event) + ' · ' + E(LC.VENUES[b.venue] || '') + ' · ' + (b.people || '?') + ' guests' : b.fac === 'turf' ? (b.band === 'evening' ? 'Evening' : 'Day time') + ' · ' + LC.durLabel(b.mins) : E((LC.FAC[b.fac] || {}).short || '') + ' · ' + E(b.label || '')} · ${b.paid ? (bkOwe(b) ? '<span class="pill bad">Owes ' + N(bkOwe(b)) + '</span>' : '<span class="pill ok">Paid</span>') : b.hold ? '<span class="pill ok">Paid · app wallet</span>' : 'To pay ' + N(b.amount)}${b.src === 'app' ? ' <span class="pill">app</span>' : ''}${b.custom ? ' <span class="pill pend">Custom</span>' : ''}</span></div>${future ? '' : `<button class="btn-sm lime" data-start="${b.id}">${v ? (b.paid || b.hold ? 'Started' : 'Collect') : b.fac === 'turf' ? 'Start' : 'Check in'}</button>`}</div>`;
  }
  const bkOwe = (b) => { const d = b.sale_id && LC.debts().find((x) => x.ref === b.sale_id); return d ? d.open : 0; };
  function startBk(id) {
    const b = LC.data.bookings.find((x) => x.id === id); let pay = 'cash'; const v = b.fac === 'venue';
    modal(`<h3>${v ? 'Event today: ' : 'Start '}${E(b.name)}</h3><p class="muted">${v ? E(b.label || b.event) : b.fac !== 'turf' ? E(b.label || '') + (b.people > 1 ? ' · ' + b.people + ' people' : '') + '.' : LC.durLabel(b.mins) + ' on the turf. The timer starts now and warns you ' + (LC.prices().turf.warn_min || 5) + ' minutes before the end.'}</p>${b.hold && !b.paid ? '<p><span class="pill ok">Paid from the client\'s app wallet</span><br><small class="muted">Nothing to collect: the held money becomes the sale now.</small></p>' : b.paid ? (bkOwe(b) ? '<p><span class="pill bad">Paid part · still owes ' + M(bkOwe(b)) + '</span><br><small class="muted">Collect it under Balances to collect.</small></p>' : '<p><span class="pill ok">Already paid</span></p>') : `<p><b>Collect ${M(b.amount)}</b></p><div class="choices">${payBtns()}</div>`}`, v ? (b.paid || b.hold ? 'Mark as started' : 'Record payment') : b.fac === 'turf' ? 'Start timer' : 'Check in', async () => { await LC.startBooking(b, pay); toast(v ? 'Event recorded for ' + b.name : 'Timer started for ' + b.name); render(); });
    $$('#modalIn [data-pay]').forEach((x) => (x.onclick = () => { pay = x.dataset.pay; $$('#modalIn [data-pay]').forEach((y) => y.classList.toggle('on', y === x)); }));
  }

  /* ================= END OF DAY REPORT ================= */
  let repDate = null, repBlob = null;
  function openReport(date) { repDate = date; repBlob = null; drawReport(); $('#report').hidden = false; $('#repBody').scrollTop = 0; }
  $('#repClose').onclick = () => { $('#report').hidden = true; renderView(); };
  function drawReport() {
    const R = LC.dayReport(repDate); const owners = LC.owners(); const t = LC.today();
    const facRows = R.facs.filter((f) => f.active).map((f) => `<div class="rp-fac" style="--c:${COL[f.fac]}"><div class="rp-band"><b>${f.name}</b><span>${M(f.rev)}</span></div>
      ${f.teams.map((x) => `<div class="rp-l"><span>${E(x.name)} <small>${E(LC.CTYPES[x.ctype] || '')}${x.heads > 1 ? ' · ' + x.heads + ' people' : ''}</small></span><b>${N(x.amount)}</b></div>`).join('')}
      ${f.individuals.map((x) => `<div class="rp-l"><span>${E(x.name)}${x.heads > 1 ? ' ×' + x.heads : ''}</span><b>${N(x.amount)}</b></div>`).join('')}
      ${f.members.length ? `<p class="rp-m">Members who came: ${f.members.map((m) => E(m.name)).join(', ')}</p>` : ''}
      ${f.expenses.map((e) => `<div class="rp-l ex"><span>Expense: ${E(e.item)}</span><b>−${N(e.total)}</b></div>`).join('')}
      <div class="rp-l net"><span>Cash at hand · ${f.name}</span><b>${M(f.cash)}</b></div></div>`).join('');
    $('#repBody').innerHTML = `<div class="choices" style="margin-bottom:12px"><button type="button" class="ch sm${repDate === t ? ' on' : ''}" data-rd="${t}"><b>Today</b></button><button type="button" class="ch sm${repDate !== t ? ' on' : ''}" data-rd="${LC.addDays(t, -1)}"><b>Yesterday</b></button></div>
      <div class="rp"><img src="img/logo.png" alt="La Cadie" class="rp-logo"><h3>End of day report</h3><p class="muted">${LC.niceDate(repDate)} · by ${E(LC.user.name)}</p>
        <div class="rp-tot"><div><span>Money in</span><b>${M(R.rev)}</b></div><div><span>Today's cash at hand</span><b>${M(R.cash)}</b></div><div class="hi"><span>Cash at hand incl. previous</span><b>${M(R.handTotal)}</b></div></div>
        ${facRows || '<div class="empty">No payments or expenses on this day.</div>'}
        ${R.general.length ? `<div class="rp-fac" style="--c:var(--teal)"><div class="rp-band"><b>Whole facility expenses</b><span>${M(R.genExp)}</span></div>${R.general.map((e) => `<div class="rp-l ex"><span>${E(e.item)}${e.note ? ' <small>' + E(e.note) + '</small>' : ''}</span><b>−${N(e.total)}</b></div>`).join('')}</div>` : ''}
        <div class="rp-sum"><div><span>Cash money in</span><b>${M(R.cashIn)}</b></div><div><span>Expenses paid from cash</span><b>−${M(R.exp)}</b></div><div class="net"><span>TODAY'S CASH AT HAND</span><b>${M(R.cash)}</b></div>
          <div><span>Brought forward (previous days, not banked)</span><b>+${M(R.handBf)}</b></div>${R.banked ? `<div><span>Banked${R.deposits.length ? ' · slip ' + R.deposits.map((d) => E(d.slip || '-')).join(', ') : ''}</span><b>−${M(R.banked)}</b></div>` : ''}${R.handOther ? `<div><span>Other cash adjustments</span><b>${R.handOther > 0 ? '+' : '−'}${M(Math.abs(R.handOther))}</b></div>` : ''}
          <div class="net"><span>CASH AT HAND INCL. PREVIOUS DAYS</span><b>${M(R.handTotal)}</b></div>${Object.keys(R.byPay).map((k) => `<div class="pay"><span>${E(LC.PAY[k] || k)}</span><b>${M(R.byPay[k])}</b></div>`).join('')}</div>
      </div>
      <div class="rp-acts">
        <button class="btn-go wide" id="rpShare"><svg viewBox="0 0 24 24" style="width:20px;height:20px"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19Z"/></svg>Send PDF to the owners (WhatsApp)</button>
        ${owners.map((o, i) => `<a class="btn-wa" data-ow="${i}" href="${waLink(o.phone, LC.reportText(R))}" target="_blank" rel="noopener">Send summary to ${E(o.name)} · ${E(o.phone)}</a>`).join('')}
        <button class="btn-ghost dark" id="rpPdf">Open / save the PDF</button>
        <p class="note" id="rpNote">${canShareFiles() ? 'Tap the green button, choose <b>WhatsApp</b>, then tick both owners.' : 'This phone cannot attach files straight from the till here. Tap <b>Open / save the PDF</b>, then share it to WhatsApp from there, or send the summary messages above.'}</p>
      </div>`;
    $$('[data-rd]').forEach((b) => (b.onclick = () => { repDate = b.dataset.rd; repBlob = null; drawReport(); }));
    $('#rpShare').onclick = sharePdf; $('#rpPdf').onclick = openPdf;
    $$('[data-ow]').forEach((a) => a.addEventListener('click', () => logReport('summary to ' + owners[+a.dataset.ow].name)));
  }
  const canShareFiles = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { return false; } };
  async function makePdf() { if (!repBlob) repBlob = await LCPDF.dayReport(LC.dayReport(repDate), LC.user.name); return repBlob; }
  const pdfName = () => 'LaCadie-day-report-' + repDate + '.pdf';
  async function sharePdf() {
    try {
      const blob = await makePdf(); const file = new File([blob], pdfName(), { type: 'application/pdf' });
      if (canShareFiles()) { await navigator.share({ files: [file], title: 'La Cadie end of day report', text: 'La Cadie end of day report · ' + LC.niceDate(repDate) + ' · Cash at hand ' + M(LC.dayReport(repDate).handTotal) }); logReport('PDF shared'); toast('Report shared'); }
      else { openPdf(); }
    } catch (e) { if (e && e.name !== 'AbortError') toast('Could not share: ' + e.message); }
  }
  async function openPdf() {
    const blob = await makePdf(); const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = pdfName(); a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); }, 1000);
    logReport('PDF saved'); toast('PDF ready: ' + pdfName());
  }
  function logReport(how) { const R = LC.dayReport(repDate); LC.put([['notes', { id: 'dr-' + repDate, ts: LC.iso(new Date()), to: 'director', kind: 'dayreport', title: 'End of day report · ' + LC.niceDate(repDate), body: 'Sent by ' + LC.user.name + ' (' + how + '). Money in ' + M(R.rev) + ', expenses ' + M(R.exp) + ", today's cash at hand " + M(R.cash) + ', cash at hand incl. previous days ' + M(R.handTotal) + '.', read: false }]]).catch(() => { }); }

  /* ================= MEMBERS + ALL CUSTOMERS (search by name, phone or card number) ================= */
  function renderMembers() {
    const q = ($('#memq') && $('#memq').value) || '';
    const all = (LC.data.memberships || []).filter((m) => LC.memberLive(m)); const soon = all.filter((m) => LC.daysLeft(m) <= 3).length;
    $('#v-members').innerHTML = `<div class="seg" role="tablist"><button data-mm="members" class="${memMode === 'members' ? 'on' : ''}">Members (${all.length})</button><button data-mm="all" class="${memMode === 'all' ? 'on' : ''}">All customers (${(LC.data.customers || []).length})</button></div>
      <input class="search" id="memq" placeholder="${memMode === 'all' ? 'Name, phone or card number (e.g. 1023)' : 'Search members: name, phone or card number'}" value="${E(q)}" autocomplete="off" enterkeyhint="search">
      ${memMode === 'members' ? `<div class="chips">${[['all', 'All'], ['aerobics', 'Aerobics'], ['basketball', 'Basketball'], ['turf', 'Turf teams']].map(([k, l]) => `<button data-mf="${k}" class="${memFilter === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div class="warnbox" style="margin-top:12px">${all.length} active memberships. Each runs <b>31 days</b> from the day the member started, then goes to zero.${soon ? ' <b>' + soon + ' end within 3 days</b>: offer a top-up.' : ''}</div>`
      : '<p class="note" style="margin:10px 2px 0">Everyone gets a card number when first registered. Spelt the name wrong? Search the number. Tap <b>Card</b> to send it to their WhatsApp.</p>'}
      <div class="list" style="margin-top:10px" id="memRows"></div>`;
    drawMemRows();
    const mq = $('#memq'); mq.oninput = drawMemRows;
    $$('#v-members [data-mf]').forEach((b) => (b.onclick = () => { memFilter = b.dataset.mf; renderMembers(); }));
    $$('#v-members [data-mm]').forEach((b) => (b.onclick = () => { memMode = b.dataset.mm; renderMembers(); }));
  }
  function drawMemRows() {
    const q = ($('#memq') && $('#memq').value) || ''; let h = '';
    if (memMode === 'members') {
      const all = (LC.data.memberships || []).filter((m) => LC.memberLive(m) && (memFilter === 'all' || m.fac === memFilter)).sort((a, b) => (a.to < b.to ? -1 : a.to > b.to ? 1 : a.name.localeCompare(b.name)));
      const list = q.trim() ? LC.search(q, all, (m) => [m.name, m.phone, m.cust_id]) : all;
      h = list.map((m) => { const left = LC.memberLeft(m); const dl = LC.daysLeft(m); const c = LC.cust(m.cust_id); const ow = LC.owes(m.cust_id);
        return `<div class="row mrow${dl <= 3 ? ' soon' : ''}"><span class="dot" style="background:${COL[m.fac]}">${ic(m.fac)}</span><div class="mid"><b>${E(m.name)}${m.heads > 1 ? ' · ' + m.heads : ''}</b><span>${c && c.cno ? `<em class="cno">${E(LC.cardNo(c))}</em> ` : ''}${E(m.label)} · until ${LC.niceDate(m.to)}</span>${ow ? `<span class="soon"><b>Owes ${N(ow)}</b></span>` : ''}<span class="dl-bar"><i style="width:${((1 - LC.daysUsedPct(m)) * 100).toFixed(0)}%"></i></span></div>
          <div class="amt">${left == null ? `<span class="big-left">${Math.max(0, dl)}</span><small>${dl === 1 ? 'day' : 'days'} left</small>` : `<span class="big-left">${left}</span><small>sessions left</small><small>${LC.daysLeftText(m)}</small>`}</div>
          <div class="racts"><button class="btn-sm" data-ci="${m.id}">Check in</button>${m.fac !== 'turf' ? `<button class="btn-sm ghost" data-tu="${m.id}">Top up</button>` : ''}<button class="btn-sm ghost" data-card="${E(m.cust_id)}">Card</button>${ow ? `<button class="btn-sm red" data-col="${E(m.cust_id)}">Collect</button>` : ''}</div></div>`; }).join('') || `<div class="empty">${q ? 'No active member matches “' + E(q) + '”. Try the card number, or look under All customers.' : 'No active members.'}</div>`;
    } else {
      const cs = (LC.data.customers || []).filter((c) => !/^walk-in \(/i.test(c.name || ''));
      const list = q.trim() ? LC.search(q, cs, (c) => [c.name, c.phone, c]).slice(0, 60) : cs.slice().sort((a, b) => (+b.cno || 0) - (+a.cno || 0)).slice(0, 60);
      h = list.map((c) => { const ms = (LC.data.memberships || []).filter((m) => m.cust_id === c.id && LC.memberLive(m)); const ow = LC.owes(c.id);
        return `<div class="row mrow"><span class="dot cno-dot">${c.cno ? E(String(c.cno)) : '—'}</span><div class="mid"><b>${E(c.name)}</b><span>${E(LC.cardNo(c) || 'no number yet')} · ${E(c.phone || 'no phone')} · ${E(LC.CTYPES[c.ctype] || '')}</span>${ms.length ? `<span>Member: ${ms.map((m) => E(LC.FAC[m.fac].short) + ', ' + LC.daysLeftText(m)).join(' · ')}</span>` : ''}${ow ? `<span class="soon"><b>Owes ${N(ow)}</b></span>` : ''}</div>
          <div class="amt">${ms.length ? '<span class="pill mem">Member</span>' : '<span class="pill">Daily</span>'}</div>
          <div class="racts">${ow ? `<button class="btn-sm red" data-col="${E(c.id)}">Collect ${N(ow)}</button>` : ''}<button class="btn-sm ghost" data-card="${E(c.id)}">${c.card_sent ? 'Card' : 'Send card'}</button></div></div>`; }).join('') || `<div class="empty">No one found for “${E(q)}”. Check the number, or try part of the name.</div>`;
    }
    $('#memRows').innerHTML = h;
    $$('#memRows [data-ci]').forEach((b) => (b.onclick = () => { const m = LC.data.memberships.find((x) => x.id === b.dataset.ci); const inv = (LC.data.invoices || []).find((i) => i.id === m.inv_id); openSale(m.fac, { kind: 'visit', member: m, heads: m.heads || 1, tmins: inv && inv.mins ? +inv.mins : 120 }); }));
    $$('#memRows [data-tu]').forEach((b) => (b.onclick = () => { const m = LC.data.memberships.find((x) => x.id === b.dataset.tu); const c = (LC.data.customers || []).find((x) => x.id === m.cust_id); openSale(m.fac, { kind: m.fac === 'aerobics' ? 'package' : 'monthly', cust_id: c ? c.id : null, name: m.name, phone: m.phone || '', ctype: m.ctype || 'individual', heads: m.heads || 1, topup: m.id, sessions: m.sessions ? Math.min(12, Math.max(4, Math.round(m.sessions / 4) * 4)) : 8 }); }));
    $$('#memRows [data-card]').forEach((b) => (b.onclick = () => openCard(b.dataset.card)));
    $$('#memRows [data-col]').forEach((b) => (b.onclick = () => openCollect(LC.debtsOf(b.dataset.col))));
  }

  /* ================= EXPENSES ================= */
  function renderExp() {
    const t = LC.today(); const list = (LC.data.expenses || []).filter((e) => e.date === t).sort((a, b) => (a.ts < b.ts ? 1 : -1)); const live = LC.liveExp(list);
    const types = LC.tillAccounts(); const sel = X.acct ? LC.acct(X.acct) : null;
    $('#v-exp').innerHTML = `<div class="hello"><h2>Expenses</h2><p class="muted">Choose the account-expense type, type the money, save. The category is filled in by itself.</p></div>
      <form class="blk" id="expForm" novalidate>
        <div class="fld"><label for="et">1 · Account-expense type</label><select id="et" class="big-select"><option value="">Choose the expense type…</option>${types.map((a) => `<option value="${a.code}"${a.code === X.acct ? ' selected' : ''}>${a.code} · ${E(a.name)}</option>`).join('')}</select></div>
        <div class="acct-hint" id="eHint">${sel ? `<b>Category: ${E(sel.groupName)}</b><span>Examples: ${E(sel.ex || '')}</span>` : '<span>Only the types for the till attendant are listed. Other expenses are entered by the accountant.</span>'}</div>
        <div class="two"><div class="fld"><label for="eq">2 · Quantity</label><input id="eq" class="num" type="number" inputmode="decimal" min="0" step="any" value="${E(X.qty)}" enterkeyhint="next"></div><div class="fld"><label for="eu">3 · Cost of one (UGX)</label><input id="eu" class="num" type="number" inputmode="numeric" min="0" placeholder="0" value="${E(X.unit)}" enterkeyhint="next"></div></div>
        <div class="fld"><label for="en">Details (optional)</label><input id="en" value="${E(X.note)}" placeholder="e.g. 2 jerrycans, receipt no." enterkeyhint="done"></div>
        <div class="fld"><label>For</label><div class="choices">${[['general', 'Whole facility']].concat(LC.FACS.map((f) => [f, LC.FAC[f].short])).map(([k, l]) => `<button type="button" class="ch sm${X.fac === k ? ' on' : ''}" data-ef="${k}"><b>${l}</b></button>`).join('')}</div></div>
        <div class="exp-foot"><div class="tot"><span>Total</span><b id="etot">${M((+X.qty || 0) * (+X.unit || 0))}</b></div><button class="btn-go" type="submit">Save expense</button></div>
        <p class="note">Made a mistake? Only the director can correct or cancel a saved expense, from the dashboard.</p></form>
      <h3 class="sec-h">Today · ${M(LC.sum(live, 'total'))}</h3><div class="list">${list.map((e) => `<div class="row${e.status === 'void' ? ' void' : ''}"><span class="dot" style="background:var(--teal)">−</span><div class="mid"><b>${E(LC.expAcct(e))} · ${E(e.item)}${e.status === 'void' ? ' · cancelled' : e.edited_by ? ' · corrected' : ''}</b><span>${LC.time(e.ts)} · ${e.qty} × ${N(e.unit)} · ${e.fac === 'general' ? 'Whole facility' : LC.FAC[e.fac].short}${e.note ? ' · ' + E(e.note) : ''} · ${E(e.by)}</span></div><div class="amt">${N(e.total)}</div></div>`).join('') || '<div class="empty">No expenses recorded today.</div>'}</div>`;
    const calc = () => { $('#etot').textContent = M((+X.qty || 0) * (+X.unit || 0)); };
    $('#et').onchange = (e) => { X.acct = e.target.value; const a = LC.acct(X.acct); $('#eHint').innerHTML = a ? `<b>Category: ${E(a.groupName)}</b><span>Examples: ${E(a.ex || '')}</span>` : ''; };
    $('#eq').oninput = (e) => { X.qty = e.target.value; calc(); };
    $('#eu').oninput = (e) => { X.unit = e.target.value; calc(); };
    $('#en').oninput = (e) => { X.note = e.target.value; };
    $$('[data-ef]').forEach((b) => (b.onclick = () => { X.fac = b.dataset.ef; $$('[data-ef]').forEach((y) => y.classList.toggle('on', y === b)); }));
    $('#expForm').onsubmit = async (e) => {
      e.preventDefault(); document.activeElement && document.activeElement.blur();
      if (!X.acct) { toast('Choose the account-expense type first.'); return $('#et').focus(); }
      if (!(+X.qty > 0)) { toast('Type the quantity.'); return $('#eq').focus(); }
      if (!(+X.unit > 0)) { toast('Type the cost of one.'); return $('#eu').focus(); }
      const total = (+X.qty) * (+X.unit);
      try { await LC.addExpense({ acct: X.acct, qty: X.qty, unit: X.unit, fac: X.fac, note: X.note.trim(), paid_from: '1000' }); toast('Expense saved · ' + M(total)); Object.assign(X, { acct: '', note: '', qty: '1', unit: '', fac: 'general' }); renderExp(); }
      catch (err) { toast(err.message || 'Could not save. Try again.'); }
    };
  }

  /* ================= EVENTS & FLYERS ================= */
  const TEMPLATES = [
    ['Christmas Bonanza', 'Christmas Bonanza at La Cadie! Music, games, food and fun for the whole family. Date: ____. Entry: UGX ____. See you at La Cadie Sports & Leisure Park, Kitende.'],
    ['New aerobics class', 'New aerobics class at La Cadie! Every ____ at ____. Daily UGX 10,000 or 12 sessions for UGX 90,000 (31 days). Come and excite your senses naturally!'],
    ['Turf tournament', 'Five-a-side turf tournament at La Cadie on ____. Register your team by ____. Prizes to be won! Call or WhatsApp this number to book.'],
    ['Membership reminder', 'Hello! Your La Cadie membership is ending soon. Renew for another 31 days and keep your sessions going. See you at La Cadie!'],
  ];
  async function audienceData() {
    if (EV.all) return EV.all;
    try { EV.all = await LC.backend.load({ from: LC.addDays(LC.today(), -180) }); } catch (e) { EV.all = LC.data; }
    return EV.all;
  }
  function audience(D) {
    const cs = (D.customers || LC.data.customers || []).filter((c) => LC.normPhone(c.phone).length >= 9);
    const facOf = {}; (D.sales || []).forEach((s) => { if (s.cust_id) (facOf[s.cust_id] = facOf[s.cust_id] || {})[s.fac] = 1; });
    const live = (D.memberships || LC.data.memberships || []).filter((m) => LC.memberLive(m));
    const liveIds = {}; live.forEach((m) => (liveIds[m.cust_id] = m)); const soonIds = {}; live.filter((m) => LC.daysLeft(m) <= 5).forEach((m) => (soonIds[m.cust_id] = 1));
    const groups = {
      all: ['Everyone', cs], members: ['Members now', cs.filter((c) => liveIds[c.id])], soon: ['Members ending soon', cs.filter((c) => soonIds[c.id])], teams: ['Groups, schools & clubs', cs.filter((c) => c.ctype !== 'individual')],
      aerobics: ['Aerobics Classes customers', cs.filter((c) => facOf[c.id] && facOf[c.id].aerobics)], basketball: ['Basketball Court customers', cs.filter((c) => facOf[c.id] && facOf[c.id].basketball)], turf: ['Football Turf customers', cs.filter((c) => facOf[c.id] && facOf[c.id].turf)], venue: ['Events & Venue Hire customers', cs.filter((c) => facOf[c.id] && facOf[c.id].venue)],
      owe: ['People who owe a balance', cs.filter((c) => LC.owes(c.id) > 0)],
      pick: ['Choose people', cs.filter((c) => EV.picked[c.id])],
    };
    // one message per phone number
    Object.keys(groups).forEach((k) => { const seen = {}; groups[k][1] = groups[k][1].filter((c) => { const p = LC.normPhone(c.phone); if (seen[p]) return false; seen[p] = 1; return true; }); });
    return { groups, cs };
  }
  async function renderEvents() {
    const D = await audienceData(); const { groups, cs } = audience(D); const sel = groups[EV.aud][1];
    const past = (LC.data.campaigns || []).slice().sort((a, b) => (a.ts < b.ts ? 1 : -1)).slice(0, 5);
    if (EV.queue) return renderQueue();
    $('#v-events').innerHTML = `<div class="hello"><h2>Events & flyers</h2><p class="muted">Tell customers about events, offers and Xmas bonanzas.</p></div>
      <div class="blk"><h4>1 · Start from</h4><div class="choices">${TEMPLATES.map((t, i) => `<button type="button" class="ch sm" data-tpl="${i}"><b>${E(t[0])}</b></button>`).join('')}</div></div>
      <div class="blk"><h4>2 · Message</h4><div class="fld"><label for="evT">Title</label><input id="evT" value="${E(EV.title)}" placeholder="e.g. Christmas Bonanza" enterkeyhint="next"></div>
        <div class="fld"><label for="evX">Message</label><textarea id="evX" rows="5" placeholder="Write the message the customers will receive">${E(EV.text)}</textarea></div>
        <div class="fld"><label for="evI">Flyer picture (optional)</label><input id="evI" type="file" accept="image/*"></div>${(LC.data.photos || []).length ? `<div class="fld"><label>Or pick a La Cadie photo</label><div class="ph-pick">${LC.data.photos.slice(0, 40).map((p) => `<button type="button" data-ph="${E(p.id)}" class="${EV.photo === p.id ? 'on' : ''}" title="${E(p.caption || p.tag || '')}"><img src="${E(p.url)}" alt="${E(p.caption || p.tag || 'La Cadie photo')}" loading="lazy"></button>`).join('')}</div></div>` : ''}${EV.img ? `<div class="flyer"><img src="${EV.img}" alt="Flyer preview"><button type="button" class="linkbtn" id="evIx">Remove picture</button></div>` : ''}</div>
      <div class="blk"><h4>3 · Who gets it<em>${sel.length} with phone numbers</em></h4><div class="choices">${Object.keys(groups).map((k) => `<button type="button" class="ch sm${EV.aud === k ? ' on' : ''}" data-aud="${k}"><b>${E(groups[k][0])}</b><small>${k === 'pick' ? Object.keys(EV.picked).length + ' chosen' : groups[k][1].length}</small></button>`).join('')}</div>
        ${EV.aud === 'pick' ? `<input class="search" id="evQ" placeholder="Search a name or phone" value="${E(EV.q)}" autocomplete="off"><div class="pick" id="evPick">${pickRows(cs)}</div>` : ''}</div>
      <div class="blk"><h4>4 · Send</h4>
        <button class="btn-go wide" id="evQueue" ${sel.length ? '' : 'disabled'}>Send on WhatsApp one by one (${sel.length})</button>
        ${EV.img ? `<button class="btn-ghost dark wide" id="evShare">Share the flyer to a WhatsApp broadcast or status</button>` : ''}
        <button class="btn-ghost dark wide" id="evSms" ${sel.length ? '' : 'disabled'}>Send as SMS to all ${sel.length}</button>
        <button class="btn-ghost dark wide" id="evCopy" ${sel.length ? '' : 'disabled'}>Copy all ${sel.length} numbers</button>
        <p class="note">WhatsApp does not allow one tap to many people from a till. "One by one" opens each chat with the message ready: tap send in WhatsApp, come back and tap the next name. For hundreds of customers, copy the numbers into a WhatsApp broadcast list once and share the flyer there.</p></div>
      ${past.length ? `<h3 class="sec-h">Sent before</h3><div class="list">${past.map((c) => `<div class="row"><span class="dot" style="background:var(--navy)">✉</span><div class="mid"><b>${E(c.title || 'Message')}</b><span>${LC.niceDate(c.ts.slice(0, 10))} · ${c.sent || 0} of ${c.count} · ${E(c.channel)} · ${E(c.by)}</span></div></div>`).join('')}</div>` : ''}`;
    $$('[data-tpl]').forEach((b) => (b.onclick = () => { const t = TEMPLATES[+b.dataset.tpl]; EV.title = t[0]; EV.text = t[1]; renderEvents(); }));
    $('#evT').oninput = (e) => { EV.title = e.target.value; };
    $('#evX').oninput = (e) => { EV.text = e.target.value; };
    $('#evI').onchange = (e) => { const f = e.target.files[0]; if (!f) return; EV.imgName = f.name; EV.file = f; EV.photo = null; const r = new FileReader(); r.onload = () => { EV.img = r.result; renderEvents(); }; r.readAsDataURL(f); };
    const ix = $('#evIx'); if (ix) ix.onclick = () => { EV.img = null; EV.file = null; EV.photo = null; renderEvents(); };
    $$('[data-ph]').forEach((b) => (b.onclick = async () => { const p = (LC.data.photos || []).find((x) => x.id === b.dataset.ph); if (!p) return; try { const r = await fetch(p.url); const blob = await r.blob(); EV.file = new File([blob], 'LaCadie-' + p.id + '.jpg', { type: 'image/jpeg' }); EV.imgName = EV.file.name; EV.img = p.url; EV.photo = p.id; renderEvents(); } catch (e) { toast('Could not open that photo. Check the connection.'); } }));
    $$('[data-aud]').forEach((b) => (b.onclick = () => { EV.aud = b.dataset.aud; renderEvents(); }));
    const q = $('#evQ'); if (q) q.oninput = () => { EV.q = q.value; $('#evPick').innerHTML = pickRows(cs); wirePick(); };
    wirePick();
    const msg = () => (EV.title ? EV.title.toUpperCase() + '\n' : '') + EV.text + '\n\nLa Cadie Sports & Leisure Park · Kitende';
    const ok = () => { if (!EV.text.trim()) { toast('Write the message first.'); $('#evX').focus(); return false; } return true; };
    $('#evQueue').onclick = async () => { if (!ok()) return; const c = await LC.saveCampaign({ title: EV.title, text: EV.text, to: EV.aud, count: sel.length, channel: 'whatsapp', sent: 0 }); EV.queue = { list: sel.map((x) => ({ id: x.id, name: x.name, phone: x.phone })), i: 0, sent: 0, msg: msg(), camp: c }; renderQueue(); };
    const sh = $('#evShare'); if (sh) sh.onclick = async () => { if (!ok()) return; try { if (EV.file && navigator.canShare && navigator.canShare({ files: [EV.file] })) { await navigator.share({ files: [EV.file], text: msg() }); LC.saveCampaign({ title: EV.title, text: EV.text, to: 'broadcast', count: sel.length, channel: 'flyer share', sent: sel.length }); } else toast('This phone cannot share the picture from here. Save the flyer and post it in WhatsApp.'); } catch (e) { } };
    $('#evSms').onclick = () => { if (!ok()) return; const nums = sel.map((c) => LC.normPhone(c.phone)); const ios = /iphone|ipad|ipod/i.test(navigator.userAgent); const href = ios ? 'sms:/open?addresses=' + nums.join(',') + '&body=' + encodeURIComponent(msg()) : 'sms:' + nums.join(',') + '?body=' + encodeURIComponent(msg()); LC.saveCampaign({ title: EV.title, text: EV.text, to: EV.aud, count: sel.length, channel: 'sms', sent: sel.length }); location.href = href; };
    $('#evCopy').onclick = async () => { const txt = sel.map((c) => LC.normPhone(c.phone)).join('\n'); try { await navigator.clipboard.writeText(txt); toast(sel.length + ' numbers copied'); } catch (e) { modal('<h3>Numbers</h3><textarea rows="8" style="width:100%">' + E(txt) + '</textarea>', 'Done', async () => { }); } };
  }
  function pickRows(cs) { return (EV.q.trim() ? LC.search(EV.q, cs, (c) => [c.name, c.phone, c]) : cs).slice(0, 60).map((c) => `<label class="pk"><input type="checkbox" data-pk="${c.id}"${EV.picked[c.id] ? ' checked' : ''}><span><b>${E(c.name)}${c.cno ? ' · ' + E(LC.cardNo(c)) : ''}</b><small>${E(c.phone)} · ${E(LC.CTYPES[c.ctype] || '')}</small></span></label>`).join('') || '<div class="empty">No one matches.</div>'; }
  function wirePick() { $$('[data-pk]').forEach((x) => (x.onchange = () => { if (x.checked) EV.picked[x.dataset.pk] = 1; else delete EV.picked[x.dataset.pk]; const b = $('[data-aud="pick"] small'); if (b) b.textContent = Object.keys(EV.picked).length + ' chosen'; })); }
  function renderQueue() {
    const Q = EV.queue; const c = Q.list[Q.i];
    if (!c) { LC.put([['campaigns', Object.assign({}, Q.camp, { sent: Q.sent })]]).catch(() => { }); $('#v-events').innerHTML = `<div class="hello"><h2>All done</h2><p class="muted">Sent to ${Q.sent} of ${Q.list.length} customers.</p></div><button class="btn-go wide" id="evBack">Back to events</button>`; $('#evBack').onclick = () => { EV.queue = null; renderEvents(); }; return; }
    $('#v-events').innerHTML = `<div class="hello"><h2>Sending: ${E(EV.title || 'message')}</h2><p class="muted">${Q.i + 1} of ${Q.list.length} · ${Q.sent} sent</p></div><div class="qbar"><i style="width:${(Q.i / Q.list.length) * 100}%"></i></div>
      <div class="blk"><h4>Next customer</h4><p style="font-size:20px;margin:0"><b>${E(c.name)}</b></p><p class="muted" style="margin:2px 0 12px">${E(c.phone)}</p>
      <a class="btn-wa" id="qSend" href="${waLink(c.phone, Q.msg)}" target="_blank" rel="noopener">Open WhatsApp for ${E(c.name.split(' ')[0])}</a>
      <div class="foot-btns" style="margin-top:10px"><button class="btn-cancel" id="qSkip" type="button">Skip</button><button class="btn-cancel" id="qStop" type="button">Stop</button></div>
      <p class="note">After sending in WhatsApp, come back here: the next name is ready.</p></div>`;
    $('#qSend').onclick = () => { Q.sent++; setTimeout(() => { Q.i++; renderQueue(); }, 600); };
    $('#qSkip').onclick = () => { Q.i++; renderQueue(); };
    $('#qStop').onclick = () => { LC.put([['campaigns', Object.assign({}, Q.camp, { sent: Q.sent })]]).catch(() => { }); EV.queue = null; renderEvents(); };
  }

  /* ================= LIVE TIMERS ================= */
  function renderLive() {
    const ts = runningTimers().sort((a, b) => (a.end < b.end ? -1 : 1));
    $('#live').innerHTML = ts.map((t) => `<div class="tm" id="tm-${t.id}"><span class="tm-ic">${ICON.turf}</span><div class="tm-n"><b>${E(t.name)}</b><span class="tm-s">${LC.durLabel(t.mins)} · ${LC.time(t.start)}–${LC.time(t.end)}</span><div class="tm-bar"><i></i></div></div><div class="tm-r"><div class="tm-clock">--:--</div><div class="tm-acts">${(t.mins === 60 || t.mins === 90) && !t.member && !t.custom ? `<button data-ext="${t.id}">+ Time</button>` : ''}${t.member ? '<em class="tm-tag">team</em>' : t.custom ? '<em class="tm-tag">custom</em>' : ''}<button data-end="${t.id}">Done</button></div></div></div>`).join('');
    $$('#live [data-end]').forEach((b) => (b.onclick = () => { const t = LC.data.timers.find((x) => x.id === b.dataset.end); modal(`<h3>Turf cleared?</h3><p class="muted">${E(t.name)} has left the turf. This stops the timer.</p>`, 'Yes, stop timer', async () => { await LC.endTimer(t); renderLive(); if (!busyTyping()) renderView(); }); }));
    $$('#live [data-ext]').forEach((b) => (b.onclick = () => extend(b.dataset.ext)));
    tick();
  }
  function extend(id) {
    const t = LC.data.timers.find((x) => x.id === id); const p = LC.prices().turf[t.band || 'day']; let to = [90, 120].find((m) => m > t.mins); let pay = 'cash';
    const opts = [90, 120].filter((m) => m > t.mins);
    modal(`<h3>More time for ${E(t.name)}</h3><p class="muted">Charge the difference to the longer slot.</p><div class="choices">${opts.map((m) => `<button type="button" class="ch${m === to ? ' on' : ''}" data-to="${m}"><b>To ${LC.durLabel(m)}</b><small>+${N(p[m].price - p[t.mins].price)}</small></button>`).join('')}</div><div class="choices" style="margin-top:8px">${payBtns()}</div>`, 'Add time', async () => { await LC.extendTimer(t, to, pay); toast('Timer moved to ' + LC.durLabel(to)); renderLive(); });
    $$('#modalIn [data-to]').forEach((x) => (x.onclick = () => { to = +x.dataset.to; $$('#modalIn [data-to]').forEach((y) => y.classList.toggle('on', y === x)); }));
    $$('#modalIn [data-pay]').forEach((x) => (x.onclick = () => { pay = x.dataset.pay; $$('#modalIn [data-pay]').forEach((y) => y.classList.toggle('on', y === x)); }));
  }
  function tick() {
    if (!LC.data) return; const now = Date.now(); const warn = (LC.prices().turf.warn_min || 5) * 60000;
    runningTimers().forEach((t) => {
      const el = document.getElementById('tm-' + t.id); if (!el) return;
      const end = LC.parse(t.end).getTime(), st = LC.parse(t.start).getTime(); const left = end - now; const a = Math.abs(left);
      if (now < st) { const w = st - now; $('.tm-clock', el).textContent = LC.pad(Math.floor(w / 60000)) + ':' + LC.pad(Math.floor((w % 60000) / 1000)); $('.tm-bar i', el).style.width = '0%'; el.classList.remove('warn', 'up'); $('.tm-s', el).textContent = 'Starts at ' + LC.time(t.start) + ' · ' + LC.durLabel(t.mins) + ' until ' + LC.time(t.end); return; }
      $('.tm-clock', el).textContent = (left < 0 ? '+' : '') + LC.pad(Math.floor(a / 60000)) + ':' + LC.pad(Math.floor((a % 60000) / 1000));
      $('.tm-bar i', el).style.width = Math.min(100, Math.max(0, ((now - st) / (end - st)) * 100)) + '%';
      const state = left <= 0 ? 'up' : left <= warn ? 'warn' : '';
      el.classList.toggle('warn', state === 'warn'); el.classList.toggle('up', state === 'up');
      $('.tm-s', el).textContent = state === 'up' ? 'TIME UP · clear the turf (' + LC.time(t.end) + ')' : state === 'warn' ? 'Ending soon · ' + LC.time(t.end) : LC.durLabel(t.mins) + ' · ' + LC.time(t.start) + '–' + LC.time(t.end);
      const f = (localFlags[t.id] = localFlags[t.id] || {});
      if (state === 'warn' && !f.warned) { f.warned = true; beep(2); vibrate([200, 100, 200]); toast(t.name + ': ' + Math.ceil(left / 60000) + ' minutes left on the turf'); }
      if (state === 'up' && !f.upped) { f.upped = true; beep(5, true); vibrate([500, 200, 500, 200, 500]); toast('TIME UP · ' + t.name); if (!t.upped) LC.flagTimeUp(t).catch(() => { }); }
      if (state === 'up' && f.upped && Math.floor(now / 1000) % 30 === 0) beep(1, true);
    });
    if ((LC.data.timers || []).some((t) => t.status === 'running' && !document.getElementById('tm-' + t.id))) renderLive();
  }
  let actx = null;
  function unlockAudio() { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { } }
  function beep(n, loud) { if (!actx) return; for (let i = 0; i < n; i++) { const o = actx.createOscillator(), g = actx.createGain(); o.type = loud ? 'square' : 'sine'; o.frequency.value = loud ? 1046 : 880; g.gain.value = loud ? 0.25 : 0.15; o.connect(g); g.connect(actx.destination); const t0 = actx.currentTime + i * 0.35; o.start(t0); o.stop(t0 + 0.22); } }
  function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } }

  /* ================= MESSAGES ================= */
  function myNotes() { return (LC.data.notes || []).filter((n) => n.to === 'attendant').sort((a, b) => (a.ts < b.ts ? 1 : -1)); }
  function renderBell() { const n = myNotes().filter((x) => !x.read).length; $('#bellN').hidden = !n; $('#bellN').textContent = n; const tb = $('#tabs [data-v="today"]'); if (tb) { let em = $('em', tb); const k = LC.debts().length; if (!em) { em = document.createElement('em'); tb.appendChild(em); } em.hidden = !k; em.textContent = k; em.title = k + ' balances to collect'; } }
  $('#bell').onclick = async () => {
    const list = myNotes().slice(0, 30);
    $('#msgList').innerHTML = list.map((n) => { const d = n.kind === 'demand' && LC.debts().find((x) => x.ref === n.ref); return `<div class="msg ${n.kind}${n.read ? ' read' : ''}"><b>${E(n.title)}</b><span>${E(n.body)} · ${LC.niceDate(n.ts.slice(0, 10))} ${LC.time(n.ts)}</span>${d ? `<button class="btn-sm" data-dcol="${E(d.key)}" style="margin-top:6px">Collect ${N(d.open)} now</button>` : n.kind === 'demand' ? '<span class="pill ok" style="margin-top:6px">Collected</span>' : ''}</div>`; }).join('') || '<div class="empty">No messages yet. When the director approves or refuses a discount, or asks you to collect a balance, it shows here.</div>';
    $('#msgs').hidden = false;
    $$('#msgList [data-dcol]').forEach((b) => (b.onclick = () => { const d = LC.debts().find((x) => x.key === b.dataset.dcol); $('#msgs').hidden = true; if (d) openCollect(LC.debtsOf(d.cust_id, d.name)); }));
    const unread = list.filter((n) => !n.read); if (unread.length) { await LC.put(unread.map((n) => ['notes', Object.assign({}, n, { read: true })])).catch(() => { }); renderBell(); }
  };
  $('#msgClose').onclick = () => ($('#msgs').hidden = true);

  /* ================= HELPERS ================= */
  function modal(html, goText, onGo, noText, onNo) {
    $('#modalIn').innerHTML = html + `<div class="modal-acts"><button type="button" id="mNo">${E(noText || 'Cancel')}</button><button type="button" class="go" id="mGo">${E(goText)}</button></div>`;
    $('#modal').hidden = false;
    $('#mNo').onclick = () => { $('#modal').hidden = true; if (onNo) onNo(); };
    $('#mGo').onclick = async () => { $('#mGo').disabled = true; try { await onGo(); $('#modal').hidden = true; } catch (e) { toast(e.message); $('#mGo').disabled = false; } };
  }
  let tt;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => (t.hidden = true), 3400); }
})();
