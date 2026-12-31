/* La Cadie Sports - director dashboard (v3.3: balances owed, invoices, owner's equity, card numbers) */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const E = LC.esc, M = LC.money, S = LC.short, N = LC.num;
  const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const fc = (f) => cssVar({ aerobics: '--aer', basketball: '--bb', turf: '--turf', venue: '--venue' }[f] || '--minus');
  const ICO = {
    overview: '<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/>',
    live: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    register: '<path d="M6 3h12v18H6z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
    customers: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.5 3.2-5.5 6.5-5.5s6 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.8.8 2.8 2.6 3 5.2"/>',
    members: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.5 16c.6-1.6 2-2.4 3.5-2.4s2.9.8 3.5 2.4M14 10h4M14 13h3"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
    expenses: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z"/><path d="M9 8h6M9 12h6"/>',
    approvals: '<path d="M9 12l2 2 4-4"/><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6Z"/>',
    bookings: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M8 14l2.5 2.5L16 12"/>',
    journal: '<path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2Z"/><path d="M5 19a2 2 0 0 1 2-2h12M9 7h6M9 11h6"/>',
    accounts: '<path d="M4 4h16v16H4z"/><path d="M4 9h16M4 14h16M9 4v16"/>',
    setup: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    reports: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 17v-3M12 17v-6M15 17v-4"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M9 6h2v2H9zM13 6h2v2h-2zM9 10h2v2H9zM13.5 10.5h1M10 18h4"/>',
    importx: '<path d="M14 3H6v18h12V7Z"/><path d="M14 3v4h4M12 10v7M9 14l3 3 3-3"/>',
    bank: '<path d="M3 9.5 12 4l9 5.5"/><path d="M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3 20h18"/>',
    photos: '<rect x="3" y="5" width="18" height="15" rx="2"/><circle cx="9" cy="10.5" r="2"/><path d="M21 16.5l-5-5-9 8.5"/>',
    prices: '<path d="M20.5 13.5l-7 7a2 2 0 0 1-2.8 0L3 12.8V3h9.8l7.7 7.7a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    balances: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
    invoices: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h6M9 16h4"/><path d="M16.5 18.5l1.5 1.5 3-3"/>',
    equity: '<path d="M3 21h18M5 21V10l7-5 7 5v11"/><path d="M9.5 21v-5h5v5M12 9.5v3M10.5 11h3"/>',
    wallets: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2Z"/><circle cx="16" cy="14.5" r="1.3"/>',
    tickets: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4Z"/><path d="M10 6v12"/>',
    feedback: '<path d="M4 5h16v11H9l-5 4Z"/><path d="M8 10h8M8 13h5"/>',
    clientapp: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M9 7h6M9 10.5h6M9 14h3M10 18h4"/>',
    whatsapp: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19Z"/><path d="M9 9.5c0 2.5 2 4.5 4.5 4.5l1-1.2 1.8.8-.3 1.4c-3.6.5-7.6-3.5-7.1-7.1l1.4-.3.8 1.8Z"/>',
  };
  const ALLPAGES = [['overview', 'Overview', 'da'], ['live', 'Live & alerts', 'da'], ['register', 'Sales register', 'da'], ['bookings', 'Bookings', 'da'], ['customers', 'Customers & cards', 'da'], ['wallets', 'Client wallets', 'da'], ['tickets', 'Cash point tickets', 'da'], ['feedback', 'Feedback & complaints', 'da'], ['members', 'Memberships', 'da'], ['invoices', 'Invoices', 'da'], ['balances', 'Balances owed', 'da'], ['calendar', 'Calendar', 'da'], ['expenses', 'Expenses', 'da'], ['equity', "Owner's equity", 'da'], ['bank', 'Bank & cash', 'da'], ['journal', 'Journal entries', 'da'], ['accounts', 'Chart of accounts', 'da'], ['approvals', 'Approvals', 'd'], ['reports', 'Reports', 'da'], ['importx', 'Import from Excel', 'da'], ['photos', 'La Cadie photos', 'da'], ['phone', 'Phone setup (QR)', 'd'], ['clientapp', 'Client app & pay links', 'd'], ['setup', 'Accounting setup', 'd'], ['prices', 'Prices & staff', 'd']];
  let PAGES = ALLPAGES;
  const setPages = () => { const r = LC.user && LC.user.role === 'accountant' ? 'a' : 'd'; PAGES = ALLPAGES.filter((p) => p[2].indexOf(r) >= 0); };
  const PERIODS = [['today', 'Today'], ['yesterday', 'Yesterday'], ['7d', '7 days'], ['month', 'This month'], ['lastmonth', 'Last month'], ['year', 'This year'], ['custom', 'Custom']];
  const svg = (k) => `<svg viewBox="0 0 24 24">${ICO[k]}</svg>`;
  let page = 'overview', per = 'month', custom = null, D = null, calMonth = LC.month(new Date()), calSel = null;
  const RF = { q: '', fac: '', kind: '', ctype: '', pay: '', status: '', by: '', limit: 200 };
  const CF = { q: '', ctype: '', sort: 'spent' };
  const MF = { status: 'active', fac: '', month: '' };

  /* ---------------- install as an app ---------------- */
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $('#installBtn').hidden = false; });
  $('#installBtn').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('#installBtn').hidden = true; };
  try { if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }

  /* ---------------- start + login ---------------- */
  init();
  async function init() {
    await LC.init();
    if (LC.mode === 'demo' || (LC.server && LC.server.demo)) $('#demoHint').hidden = false;
    if (LC.mode === 'server' && LC.server.setup) {
      $('#loginH').textContent = 'Welcome to La Cadie Sports'; $('#loginP').textContent = 'First time on this computer: create the director\'s account.';
      $('#setupFields').hidden = false; $('#setupPin').hidden = false; $('#loginBtn').textContent = 'Create account and open';
    }
    if (LC.user && (LC.user.role === 'director' || LC.user.role === 'accountant')) { try { await enter(); return; } catch (e) { LC.logout(); } }
    if (LC.mode === 'demo' && location.hash === '#auto') { await LC.login({ username: 'boss', password: 'lacadie123' }); await enter(); }
  }
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault(); $('#loginErr').textContent = '';
    try {
      if (LC.mode === 'server' && LC.server.setup) {
        const r = await LC.backend.setup({ name: $('#sName').value, username: $('#lu').value, password: $('#lp').value, pin: $('#sPin').value });
        LC.server.setup = false; await LC.login({ username: $('#lu').value, password: $('#lp').value }); void r;
      } else await LC.login({ username: $('#lu').value, password: $('#lp').value });
      if (LC.user.role !== 'director' && LC.user.role !== 'accountant') { LC.logout(); throw new Error('The dashboard is for the director and the accountant. Attendants use the phone till.'); }
      await enter();
    } catch (err) { $('#loginErr').textContent = err.message; }
  });
  $('#logout').onclick = () => { LC.logout(); location.hash = ''; location.reload(); };
  $('#menuBtn').onclick = () => $('#side').classList.toggle('open');
  $('#side').addEventListener('click', (e) => { if (e.target.closest('a')) $('#side').classList.remove('open'); });
  $('#bellBtn').onclick = () => go('live');

  async function enter() {
    setPages();
    await refresh();
    $('#login').hidden = true; $('#shell').hidden = false; $('#meName').textContent = LC.user.name + (LC.user.role === 'accountant' && LC.user.name !== 'Accountant' ? ' · Accountant' : '') + (LC.mode === 'demo' ? ' · practice v' + ((LC.server && LC.server.version) || '3.3') : ' · v' + ((LC.server && LC.server.version) || '?'));
    $('#period').innerHTML = PERIODS.map(([k, l]) => `<button data-p="${k}" class="${k === per ? 'on' : ''}">${l}</button>`).join('');
    $('#period').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; per = b.dataset.p; $$('#period button').forEach((x) => x.classList.toggle('on', x === b)); $('#customRange').hidden = per !== 'custom'; if (per === 'custom') { const r = range(); $('#cFrom').value = r.from; $('#cTo').value = r.to; } else render(); });
    $('#cGo').onclick = () => { custom = { from: $('#cFrom').value, to: $('#cTo').value }; if (custom.from > custom.to) return toast('The start date is after the end date.'); render(); };
    window.addEventListener('hashchange', route); route();
    setInterval(async () => { try { await refresh(); if (!$('#modal').hidden || document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return; render(true); } catch (e) { } }, 20000);
    setInterval(liveTick, 1000);
    window.addEventListener('storage', async (e) => { if (e.key && e.key.indexOf('lcs_demo') === 0) { await refresh(); render(true); } });
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => render(true), 200); });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => render(true));
  }
  async function refresh() {
    try { D = await LC.load({}); } catch (e) { if (e.status === 401) { LC.logout(); location.reload(); } throw e; }
    LC.data = D;
  }
  function route() { closeModal(); const h = location.hash.replace('#', ''); page = PAGES.some((p) => p[0] === h) ? h : 'overview'; render(); window.scrollTo(0, 0); refresh().then(() => render(true)).catch(() => { }); }
  function go(p) { if (location.hash === '#' + p) route(); else location.hash = p; }

  /* ---------------- periods ---------------- */
  function range(key) {
    const t = LC.today(); key = key || per; let from, to, pf, pt, label;
    if (key === 'today') { from = to = t; pf = pt = LC.addDays(t, -1); label = 'Today, ' + LC.niceDate(t); }
    else if (key === 'yesterday') { from = to = LC.addDays(t, -1); pf = pt = LC.addDays(t, -2); label = 'Yesterday, ' + LC.niceDate(from); }
    else if (key === '7d') { from = LC.addDays(t, -6); to = t; pf = LC.addDays(t, -13); pt = LC.addDays(t, -7); label = 'Last 7 days'; }
    else if (key === 'month') { const m = LC.month(t); from = m + '-01'; to = t; const pm = LC.prevMonth(m); pf = pm + '-01'; const n = LC.days(from, to).length; pt = LC.addDays(pf, n - 1) > LC.monthEnd(pm) ? LC.monthEnd(pm) : LC.addDays(pf, n - 1); label = LC.monthName(m) + ' so far'; }
    else if (key === 'lastmonth') { const m = LC.prevMonth(LC.month(t)); from = m + '-01'; to = LC.monthEnd(m); const pm = LC.prevMonth(m); pf = pm + '-01'; pt = LC.monthEnd(pm); label = LC.monthName(m); }
    else if (key === 'year') { from = t.slice(0, 4) + '-01-01'; to = t; pf = (+t.slice(0, 4) - 1) + '-01-01'; pt = (+t.slice(0, 4) - 1) + t.slice(4); label = t.slice(0, 4) + ' so far'; }
    else { const c = custom || { from: LC.addDays(t, -29), to: t }; from = c.from; to = c.to; const n = LC.days(from, to).length; pt = LC.addDays(from, -1); pf = LC.addDays(pt, -(n - 1)); label = LC.niceDate(from) + ' – ' + LC.niceDate(to); }
    return { from, to, pf, pt, label, vs: key === 'today' ? 'yesterday' : key === 'yesterday' ? 'the day before' : key === 'month' ? 'same days last month' : key === 'year' ? 'same time last year' : 'previous period' };
  }
  const inR = (r, a, b) => r.date >= a && r.date <= b;
  function agg(from, to) {
    const s = D.sales.filter((x) => x.status !== 'void' && inR(x, from, to)); const e = LC.liveExp(D.expenses).filter((x) => inR(x, from, to));
    const rev = LC.sum(s, 'amount'), cost = LC.sum(s, 'cost'), exp = LC.sum(e, 'total');
    return { s, e, rev, cost, exp, gross: rev - cost, net: rev - cost - exp, visits: LC.sum(s, LC.visitors), paid: s.filter((x) => x.amount > 0).length };
  }
  const delta = (a, b) => { if (!b) return a ? '<span class="delta up">new</span>' : ''; const d = ((a - b) / Math.abs(b)) * 100; return `<span class="delta ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(Math.abs(d) < 10 ? 1 : 0)}%</span>`; };
  const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '—');

  /* ---------------- shell render ---------------- */
  function render(soft) {
    if (!D) return;
    const pend = D.sales.filter((s) => s.status === 'pending').length; const unread = D.notes.filter((n) => n.to === 'director' && !n.read).length;
    const ups = D.timers.filter((t) => t.status === 'running' && LC.parse(t.end) < new Date()).length;
    const owe = new Set(LC.debts().map((d) => d.cust_id || d.name)).size; const idue = invDue().length;
    const fbNew = (D.feedback || []).filter((f) => f.status === 'new').length; const wPend = (D.wallet || []).filter((w) => w.status === 'pending' && w.txn).length;
    $('#nav').innerHTML = PAGES.map(([k, l]) => `<a href="#${k}" class="${k === page ? 'on' : ''}">${svg(k)}${l}${k === 'approvals' && pend ? `<em>${pend}</em>` : ''}${k === 'live' && (unread || ups) ? `<em class="${ups ? 'red' : ''}">${ups || unread}</em>` : ''}${k === 'balances' && owe ? `<em class="red">${owe}</em>` : ''}${k === 'invoices' && idue ? `<em>${idue}</em>` : ''}${k === 'feedback' && fbNew ? `<em class="red">${fbNew}</em>` : ''}${k === 'wallets' && wPend ? `<em>${wPend}</em>` : ''}</a>`).join('');
    $('#bellN').hidden = !(unread + ups); $('#bellN').textContent = unread + ups;
    const showPer = ['overview', 'register', 'expenses', 'customers', 'bank', 'wallets', 'tickets'].includes(page) || (page === 'reports' && !['day', 'debts', 'equity'].includes(REP));
    $('#period').hidden = !showPer; $('#customRange').hidden = !(showPer && per === 'custom');
    const r = range();
    $('#pageT').textContent = PAGES.find((p) => p[0] === page)[1];
    $('#pageS').textContent = showPer ? r.label : page === 'live' ? 'Updated every few seconds' : page === 'calendar' ? 'Memberships paid and turf bookings' : page === 'phone' ? 'Scan with a phone camera to open the till or the dashboard' : page === 'importx' ? 'Enter work done so far in one Excel workbook and bring it into the system' : page === 'balances' ? 'Part payments and invoices not yet fully paid · as at ' + LC.niceDate(LC.today()) : page === 'invoices' ? 'Monthly invoices for teams · part payments · next month with one click' : page === 'equity' ? "The owner's investment money: credited, spent and the balance left" : page === 'members' ? 'Days left count from each member\'s real first day' : '';
    if (soft && page === 'prices') return; // don't wipe a half-edited price list
    if (window.LCX && LCX[page]) return LCX[page](H, r, soft); // v3.5 pages (wallet.js)
    ({ overview, live, register, bookings, customers, members, calendar, expenses, bank, journal, accounts, approvals, prices, phone, reports, setup, importx, photos, balances, invoices, equity })[page]();
  }

  /* ================= OVERVIEW ================= */
  function overview() {
    const r = range(); const K = agg(r.from, r.to); const P = agg(r.pf, r.pt); const t = LC.today();
    const activeM = D.memberships.filter((m) => LC.memberLive(m));
    const running = D.timers.filter((x) => x.status === 'running'); const ups = running.filter((x) => LC.parse(x.end) < new Date());
    const pend = D.sales.filter((s) => s.status === 'pending');
    const bToday = D.bookings.filter((b) => b.date === t && b.status === 'booked');
    const ending = activeM.filter((m) => LC.daysLeft(m) <= 3).length;
    const days = LC.days(r.from, r.to);
    const openH = hoursOpen(); const turfHours = LC.sum(K.s.filter((s) => s.fac === 'turf' && (s.kind === 'turf' || s.kind === 'turf_ext')), (s) => (s.mins || 0) / 60);
    const util = turfHours / (openH * days.length);
    const h = new Date().getHours(); const CB = LC.cashBook(D, r.from, r.to);
    let html = `<section class="hero"><img src="img/turf.jpg" alt=""><div class="hero-in"><div>
      <div class="greet">${h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}, ${E(LC.user.name)} · ${E(r.label)}</div>
      <div class="eyebrow" style="margin-top:10px">Money in</div><div class="big">${M(K.rev)}</div>
      <div>${delta(K.rev, P.rev)} <span style="color:#c9d6ee;font-size:13px">vs ${r.vs} (${M(P.rev)})</span></div>
      <div class="pills">
        <a href="#live"><b>${running.length - ups.length}</b> playing on the turf</a>
        ${ups.length ? `<a href="#live" class="red"><b>${ups.length}</b> time up</a>` : ''}
        <a href="#approvals" class="${pend.length ? 'amber' : ''}"><b>${pend.length}</b> discount${pend.length === 1 ? '' : 's'} to approve</a>
        <a href="#calendar"><b>${bToday.length}</b> booking${bToday.length === 1 ? '' : 's'} still today</a>
        <a href="#members" class="${ending ? 'amber' : ''}"><b>${ending}</b> membership${ending === 1 ? '' : 's'} end within 3 days</a>
        <a href="#bank"><b>${S(CB.end.hand)}</b> cash at hand</a>
        ${LC.debts().length ? `<a href="#balances" class="red"><b>${S(LC.sum(LC.debts(), 'open'))}</b> owed by ${new Set(LC.debts().map((d) => d.cust_id || d.name)).size} customers</a>` : ''}
        ${invDue().length ? `<a href="#invoices" class="lime"><b>${invDue().length}</b> invoice${invDue().length > 1 ? 's' : ''} due: make the next month</a>` : ''}
        <a href="#equity"><b>${S(LC.equity(D).balance)}</b> owner's equity left</a>
        <a href="#reports"><b>Reports</b></a>
      </div></div>
      <div class="hero-ring">${Charts.ring(K.rev ? K.net / K.rev : 0, cssVar('--lime'), 116, pct(K.net, K.rev))}<div>net margin</div></div></div></section>`;
    html += `<section class="kpis">
      ${kpi('Money in', M(K.rev), delta(K.rev, P.rev) + ' · ' + K.paid + ' payments', 'var(--navy)', '<path d="M3 6h18v12H3z"/><circle cx="12" cy="12" r="3"/>')}
      ${kpi('Direct costs', M(K.cost), pct(K.cost, K.rev) + ' of money in', 'var(--minus)', '<path d="M12 3v18M17 8c0-2-2.2-3-5-3s-5 1.2-5 3.5S9 11 12 12s5 1.5 5 4-2.2 3.5-5 3.5-5-1-5-3"/>')}
      ${kpi('Expenses', M(K.exp), K.e.length + ' items · ' + delta(K.exp, P.exp), 'var(--warn-hi)', '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z"/><path d="M9 8h6M9 12h6"/>')}
      ${kpi('Net profit', M(K.net), pct(K.net, K.rev) + ' margin · ' + delta(K.net, P.net), K.net >= 0 ? 'var(--good)' : 'var(--bad)', '<path d="M4 17l6-6 4 4 6-7"/><path d="M15 8h5v5"/>')}
      ${kpi('People served', N(K.visits), delta(K.visits, P.visits) + ' · walk-ins + members', 'var(--teal)', '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.5 3.2-5.5 6.5-5.5s6 2 6.5 5.5"/>')}
      ${kpi('Active members', N(activeM.length), activeM.filter((m) => m.fac === 'aerobics').length + ' aerobics · ' + activeM.filter((m) => m.fac === 'basketball').length + ' basketball · 31 days each', 'var(--navy2)', '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M14 10h4M14 13h3"/>')}
    </section>`;
    html += `<section class="grid g2">
      <div class="card"><div class="card-h"><div><h2>Where the money went</h2><p>Money in, less the cost of each service and the expenses, gives the net profit</p></div></div><div id="cBridge"></div></div>
      <div class="card"><div class="card-h"><div><h2>Money in by facility</h2><p>${E(r.label)}</p></div></div><div class="split-donut"><div id="cDonut"></div><div id="cDonutT"></div></div></div>
    </section>
    ${cashPosHTML(CB, r)}
    <section class="grid g2">${equityCardHTML()}${owedCardHTML()}</section>
    <section class="card"><div class="card-h"><div><h2>${days.length === 1 ? 'Money in by hour' : days.length > 92 ? 'Money in by month' : 'Money in by day'}</h2><p>Stacked by facility · hover for details</p></div><div class="legend">${LC.FACS.map((f) => `<span><i style="background:${fc(f)}"></i>${LC.FAC[f].name}</span>`).join('')}</div></div><div id="cTrend"></div></section>
    <section class="grid g4" id="fcards"></section>
    <section class="grid g21">
      <div class="card"><div class="card-h"><div><h2>Football Turf: what people book</h2><p>Slots sold by time of day and length · ${N(turfHours)} hours sold, ${pct(turfHours, openH * days.length)} of open hours</p></div><div class="legend"><span><i style="background:${fc('turf')}"></i>Day time</span><span><i style="background:${cssVar('--navy2')}"></i>Evening</span></div></div><div id="cTurf"></div></div>
      <div class="card"><div class="card-h"><div><h2>Bookings ahead</h2><p>Turf slots and venue hire, next 14 days</p></div></div><div id="cAhead"></div></div>
    </section>
    <section class="grid g2">
      <div class="card"><div class="card-h"><div><h2>Aerobics Classes: walk-ins or packages</h2><p>Money in by what was bought</p></div></div><div id="cAer"></div></div>
      <div class="card"><div class="card-h"><div><h2>Basketball Court: who pays</h2><p>Money in by type of pass</p></div></div><div id="cBb"></div></div>
    </section>
    <section class="grid g12">
      <div class="card"><div class="card-h"><div><h2>Memberships</h2><p>Each runs 31 days from the day it is paid</p></div></div><div id="cMem"></div></div>
      <div class="card"><div class="card-h"><div><h2>Busiest times</h2><p id="heatSub">People through the gate by weekday and hour</p></div></div><div id="cHeat"></div></div>
    </section>
    <section class="grid g2">
      <div class="card"><div class="card-h"><div><h2>Walk-ins and members</h2><p>People per day</p></div><div class="legend"><span><i style="background:${fc('aerobics')}"></i>Walk-ins</span><span><i style="background:${cssVar('--teal')}"></i>Member check-ins</span></div></div><div id="cWalk"></div></div>
      <div class="card"><div class="card-h"><div><h2>How customers paid</h2><p>Share of money in</p></div></div><div id="cPay"></div><div class="card-h" style="margin:18px 0 10px"><div><h2>Individuals, groups and schools</h2></div></div><div id="cType"></div></div>
    </section>
    <section class="grid g3">
      <div class="card"><div class="card-h"><div><h2>Top customers</h2><p>By money paid</p></div><a class="btn sm" href="#customers">All</a></div><div id="cTop"></div></div>
      <div class="card"><div class="card-h"><div><h2>Expenses by category</h2><p>${M(K.exp)} in total</p></div><a class="btn sm" href="#expenses">All</a></div><div id="cExp"></div></div>
      <div class="card"><div class="card-h"><div><h2>Discounts</h2><p>Given, waiting and refused</p></div><a class="btn sm" href="#approvals">Approve</a></div><div id="cDisc"></div><div class="card-h" style="margin:18px 0 10px"><div><h2>Sales by staff</h2></div></div><div id="cStaff"></div></div>
    </section>`;
    $('#page').innerHTML = html;

    // bridge
    Charts.bridge($('#cBridge'), [{ label: 'Money in', value: K.rev, kind: 'total' }, { label: 'Direct costs', value: K.cost, pct: pct(K.cost, K.rev) }, { label: 'Expenses', value: K.exp, pct: pct(K.exp, K.rev), color: cssVar('--warn-hi') }, { label: 'Net profit', value: K.net, kind: 'total', pct: pct(K.net, K.rev) }]);
    // donut
    const byF = LC.FACS.map((f) => { const s = K.s.filter((x) => x.fac === f); const ex = LC.sum(K.e.filter((e) => e.fac === f), 'total'); return { f, rev: LC.sum(s, 'amount'), cost: LC.sum(s, 'cost'), ex, ppl: LC.sum(s, LC.visitors) }; });
    Charts.donut($('#cDonut'), byF.map((x) => ({ label: LC.FAC[x.f].name, value: x.rev, color: fc(x.f) })), { value: S(K.rev), label: 'UGX in' });
    $('#cDonutT').innerHTML = `<table class="ltab"><tr><th>Facility</th><th>In</th><th>Profit*</th><th>Share</th></tr>${byF.map((x) => `<tr><td><span class="legend"><span><i style="background:${fc(x.f)}"></i></span></span>${LC.FAC[x.f].name}</td><td class="r">${S(x.rev)}</td><td class="r">${S(x.rev - x.cost - x.ex)}</td><td class="r">${pct(x.rev, K.rev)}</td></tr>`).join('')}</table><p class="muted" style="font-size:11.5px;margin:8px 0 0">*After direct costs and that facility's own expenses. Shared expenses (${S(LC.sum(K.e.filter((e) => e.fac === 'general'), 'total'))}) come off the total only.</p>`;
    cashPosChart($('#cCash'), CB);
    // trend
    trend($('#cTrend'), K.s, r, days);
    // facility cards
    $('#fcards').innerHTML = byF.map((x) => facCard(x, K, days, r)).join('');
    // turf mix
    const ts = K.s.filter((s) => s.fac === 'turf' && s.kind === 'turf');
    Charts.bars($('#cTurf'), { labels: ['1 hour', '1½ hours', '2 hours'], series: [{ name: 'Day time', color: fc('turf'), values: [60, 90, 120].map((m) => ts.filter((s) => s.band !== 'evening' && s.mins === m).length) }, { name: 'Evening', color: cssVar('--navy2'), values: [60, 90, 120].map((m) => ts.filter((s) => s.band === 'evening' && s.mins === m).length) }], fmt: (v) => v + ' slots', height: 220 });
    const ahead = D.bookings.filter((b) => b.status === 'booked' && b.date >= t && b.date <= LC.addDays(t, 14));
    const aT = ahead.filter((b) => b.fac === 'turf'), aV = ahead.filter((b) => b.fac === 'venue');
    const ext = K.s.filter((s) => s.kind === 'turf_ext');
    $('#cAhead').innerHTML = `<div class="statline">${mini('Turf slots', aT.length, M(LC.sum(aT, 'amount')))}${mini('Venue events', aV.length, M(LC.sum(aV, 'amount')))}</div><div class="statline" style="margin-top:10px">${mini('Not yet paid', ahead.filter((b) => !b.paid).length + ' bookings', M(LC.sum(ahead.filter((b) => !b.paid), 'amount')))}${mini('Extra turf time', ext.length + ' times', M(LC.sum(ext, 'amount')))}</div><a class="btn sm" href="#calendar" style="margin-top:12px">Open the calendar</a>`;
    // aerobics + basketball mix
    const aer = K.s.filter((s) => s.fac === 'aerobics'); const P0 = LC.prices();
    Charts.hbars($('#cAer'), [{ label: 'Daily walk-ins', value: LC.sum(aer.filter((s) => s.kind === 'daily'), 'amount'), color: fc('aerobics'), sub: LC.sum(aer.filter((s) => s.kind === 'daily'), 'heads') + ' people' }].concat(P0.aerobics.packages.map((k) => { const x = aer.filter((s) => s.kind === 'package' && +s.sessions === k.sessions); return { label: k.sessions + '-session package', value: LC.sum(x, 'amount'), color: fc('aerobics'), sub: x.length + ' sold' }; })), { fmt: M });
    const bb = K.s.filter((s) => s.fac === 'basketball');
    Charts.hbars($('#cBb'), [
      { label: 'Daily · individuals', value: LC.sum(bb.filter((s) => s.kind === 'daily' && s.ctype === 'individual'), 'amount'), color: fc('basketball'), sub: LC.sum(bb.filter((s) => s.kind === 'daily' && s.ctype === 'individual'), 'heads') + ' people' },
      { label: 'Daily · groups & schools', value: LC.sum(bb.filter((s) => s.kind === 'daily' && s.ctype !== 'individual'), 'amount'), color: fc('basketball'), sub: LC.sum(bb.filter((s) => s.kind === 'daily' && s.ctype !== 'individual'), 'heads') + ' people' },
      { label: 'Monthly memberships', value: LC.sum(bb.filter((s) => s.kind === 'monthly'), 'amount'), color: fc('basketball'), sub: LC.sum(bb.filter((s) => s.kind === 'monthly'), 'heads') + ' members' },
    ], { fmt: M });
    // memberships this month
    const ms = D.memberships.filter((m) => m.status !== 'void' && m.ts.slice(0, 10) >= r.from && m.ts.slice(0, 10) <= r.to);
    const actA = activeM.filter((m) => m.sessions); const sesBought = LC.sum(actA, 'sessions'), sesUsed = LC.sum(actA, 'used');
    const ended = D.memberships.filter((m) => m.status !== 'void' && m.to >= LC.addDays(t, -31) && m.to < t);
    const renewed = ended.filter((m) => D.memberships.some((x) => x.id !== m.id && x.cust_id === m.cust_id && x.fac === m.fac && x.ts.slice(0, 10) >= LC.addDays(m.to, -3))).length + D.memberships.filter((m) => (m.topups || []).length).length * 0;
    $('#cMem').innerHTML = `<div style="display:flex;gap:16px;align-items:center">${Charts.ring(sesBought ? sesUsed / sesBought : 0, fc('aerobics'), 96)}<div><b style="font-size:18px">${N(sesUsed)} of ${N(sesBought)}</b><div class="muted">sessions used in active aerobics packages. ${N(sesBought - sesUsed)} go to zero if not used within each member's 31 days.</div></div></div>
      <div class="statline" style="margin-top:14px">${mini('Sold in ' + r.label.toLowerCase(), ms.length, M(LC.sum(ms, 'amount')))}${mini('Renewed', pct(renewed, ended.length), renewed + ' of ' + ended.length + ' that ended came back')}${mini('Ending within 3 days', ending, 'offer a top-up')}</div>`;
    // heat
    const longEnough = days.length >= 7; const hf = longEnough ? r.from : LC.addDays(r.to, -27);
    $('#heatSub').textContent = 'People through the gate by weekday and hour · ' + (longEnough ? r.label : 'last 4 weeks');
    const hs = D.sales.filter((s) => s.status !== 'void' && inR(s, hf, r.to)); const hrs = []; for (let i = 6; i <= 22; i++) hrs.push(i);
    const wd = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']; const vals = wd.map(() => hrs.map(() => 0));
    hs.forEach((s) => { const d = (LC.parse(s.date).getDay() + 6) % 7; const hi = hrs.indexOf(s.hour); if (hi >= 0) vals[d][hi] += LC.visitors(s) || (s.kind === 'turf' ? 1 : 0); });
    Charts.heat($('#cHeat'), { rows: wd, cols: hrs.map((x) => (x > 12 ? x - 12 : x) + (x >= 12 ? 'pm' : 'am')), vals, unit: 'people', every: 2 });
    // walk-ins vs members
    const lab = days.length > 1 ? days : hrsLabels(); const walk = [], memv = [];
    if (days.length > 1) days.forEach((d) => { const x = K.s.filter((s) => s.date === d); walk.push(LC.sum(x.filter((s) => s.kind === 'daily'), 'heads')); memv.push(LC.sum(x.filter((s) => s.kind === 'visit'), 'heads')); });
    else hrs.forEach((hh) => { const x = K.s.filter((s) => s.hour === hh); walk.push(LC.sum(x.filter((s) => s.kind === 'daily'), 'heads')); memv.push(LC.sum(x.filter((s) => s.kind === 'visit'), 'heads')); });
    Charts.area($('#cWalk'), { labels: days.length > 1 ? days.map(shortDay) : hrs.map((x) => x + ':00'), tipLabels: days.length > 1 ? days.map(LC.niceDate) : null, series: [{ name: 'Walk-ins', color: fc('aerobics'), values: walk }, { name: 'Member check-ins', color: cssVar('--teal'), values: memv }], fmt: (v) => v + ' people' }); void lab;
    // pay + types
    const byPay = LC.group(K.s.filter((s) => s.amount > 0), 'pay');
    Charts.hbars($('#cPay'), Object.keys(LC.PAY).map((k) => ({ label: LC.PAY[k], value: LC.sum(byPay[k] || [], 'amount'), color: cssVar('--navy2'), sub: pct(LC.sum(byPay[k] || [], 'amount'), K.rev) })), { fmt: S });
    const byT = LC.group(K.s, (s) => s.ctype || 'individual');
    Charts.hbars($('#cType'), Object.keys(LC.CTYPES).map((k) => ({ label: LC.CTYPES[k], value: LC.sum(byT[k] || [], 'amount'), color: cssVar('--teal'), sub: LC.sum(byT[k] || [], LC.visitors) + ' people' })), { fmt: S });
    // top customers
    const byC = LC.group(K.s.filter((s) => s.amount > 0), (s) => s.cust_id || s.name);
    const top = Object.keys(byC).map((k) => ({ s: byC[k], amt: LC.sum(byC[k], 'amount') })).sort((a, b) => b.amt - a.amt).slice(0, 7);
    $('#cTop').innerHTML = top.length ? `<table class="ltab">${top.map((x, i) => `<tr><td>${i + 1}. <b>${E(x.s[0].name)}</b><br><span class="muted" style="font-size:12px">${E(LC.CTYPES[x.s[0].ctype] || 'Individual')} · ${x.s.length} payments</span></td><td class="r">${S(x.amt)}</td></tr>`).join('')}</table>` : '<div class="empty">No payments in this period.</div>';
    // expenses
    const byI = LC.group(K.e, (e) => LC.expGroupName(e));
    const items = Object.keys(byI).map((k) => ({ label: k, value: LC.sum(byI[k], 'total'), color: cssVar('--warn-hi'), sub: byI[k].length + '×' })).sort((a, b) => b.value - a.value).slice(0, 7);
    if (items.length) Charts.hbars($('#cExp'), items, { fmt: S }); else $('#cExp').innerHTML = '<div class="empty">No expenses in this period.</div>';
    // discounts
    const ds = K.s.filter((s) => s.discount > 0); const refused = D.sales.filter((s) => s.refused_by && inR(s, r.from, r.to));
    $('#cDisc').innerHTML = `<div class="statline">${mini('Given', M(LC.sum(ds.filter((s) => s.status === 'ok'), 'discount')), ds.filter((s) => s.status === 'ok').length + ' approved')}${mini('Waiting', pend.length, M(LC.sum(pend, 'discount')))}${mini('Refused', refused.length, M(LC.sum(refused, (s) => s.list - (s.amount || 0)) || 0))}</div>`;
    const byS = LC.group(K.s.filter((s) => s.amount > 0), 'by');
    Charts.hbars($('#cStaff'), Object.keys(byS).map((k) => ({ label: k, value: LC.sum(byS[k], 'amount'), color: cssVar('--navy2'), sub: byS[k].length + ' sales' })).sort((a, b) => b.value - a.value), { fmt: S });
  }
  const kpi = (l, v, s, col, ic) => `<div class="kpi"><div class="kpi-top"><span class="kpi-ic" style="background:${col}"><svg viewBox="0 0 24 24">${ic}</svg></span><span class="kpi-l">${l}</span></div><div class="kpi-v">${String(v).replace(/^UGX /, '<small>UGX</small>')}</div><div class="kpi-s">${s}</div></div>`;
  const mini = (l, v, s) => `<div class="kpi" style="box-shadow:none;background:var(--s2)"><span class="kpi-l">${l}</span><div class="kpi-v" style="font-size:18px">${String(v).replace(/^UGX /, '<small>UGX</small>')}</div><div class="kpi-s">${s}</div></div>`;
  const shortDay = (d) => { const x = LC.parse(d); return x.getDate() + ' ' + x.toLocaleString('en-GB', { month: 'short' }); };
  const hrsLabels = () => { const a = []; for (let i = 6; i <= 22; i++) a.push(i + ':00'); return a; };
  function hoursOpen() { const p = LC.prices(); const o = (p.open || '06:00').split(':').map(Number), c = (p.close || '23:00').split(':').map(Number); return Math.max(1, (c[0] + c[1] / 60) - (o[0] + o[1] / 60)); }
  function trend(el, sales, r, days) {
    if (days.length === 1) { const hrs = []; for (let i = 6; i <= 22; i++) hrs.push(i); Charts.bars(el, { labels: hrs.map((x) => x + ':00'), series: LC.FACS.map((f) => ({ name: LC.FAC[f].name, color: fc(f), values: hrs.map((hh) => LC.sum(sales.filter((s) => s.fac === f && s.hour === hh), 'amount')) })), fmt: M, height: 240 }); return; }
    if (days.length > 92) { const ms = []; days.forEach((d) => { const m = LC.month(d); if (ms.indexOf(m) < 0) ms.push(m); }); Charts.bars(el, { labels: ms.map((m) => LC.monthName(m, true)), series: LC.FACS.map((f) => ({ name: LC.FAC[f].name, color: fc(f), values: ms.map((m) => LC.sum(sales.filter((s) => s.fac === f && s.date.slice(0, 7) === m), 'amount')) })), fmt: M, height: 240 }); return; }
    Charts.bars(el, { labels: days.map(shortDay), tipLabels: days.map(LC.niceDate), series: LC.FACS.map((f) => ({ name: LC.FAC[f].name, color: fc(f), values: days.map((d) => LC.sum(sales.filter((s) => s.fac === f && s.date === d), 'amount')) })), fmt: M, height: 240 });
  }
  function facCard(x, K, days, r) {
    const f = x.f; const s = K.s.filter((y) => y.fac === f); const daily = days.length > 1 ? days.map((d) => LC.sum(s.filter((y) => y.date === d), 'amount')) : [];
    let note = '';
    if (f === 'aerobics') { const walk = LC.sum(s.filter((y) => y.kind === 'daily'), 'heads'), mem = LC.sum(s.filter((y) => y.kind === 'visit'), 'heads'); note = `${Charts.ring(walk + mem ? mem / (walk + mem) : 0, fc(f), 54)}<span><b>${mem}</b> member check-ins and <b>${walk}</b> walk-ins. ${s.filter((y) => y.kind === 'package').length} packages sold.</span>`; }
    if (f === 'basketball') { const grp = LC.sum(s.filter((y) => y.ctype !== 'individual' && y.kind !== 'monthly'), 'heads'), all = LC.sum(s, LC.visitors); note = `${Charts.ring(all ? grp / all : 0, fc(f), 54)}<span><b>${grp}</b> of ${all} players came with a group or school. ${s.filter((y) => y.kind === 'monthly').length} monthly passes sold.</span>`; }
    if (f === 'turf') { const hrs = LC.sum(s.filter((y) => y.kind === 'turf' || y.kind === 'turf_ext'), (y) => (y.mins || 0) / 60); const ev = s.filter((y) => y.kind === 'turf' && y.band === 'evening').length, all = s.filter((y) => y.kind === 'turf').length; note = `${Charts.ring(hrs / (hoursOpen() * days.length), fc(f), 54)}<span><b>${N(hrs)} h</b> sold of ${N(hoursOpen() * days.length)} open hours. ${pct(ev, all)} of slots are evenings.</span>`; }
    if (f === 'venue') { const ev = s.filter((y) => y.kind === 'venue'); const guests = LC.sum(ev, 'heads'); const up = D.bookings.filter((b) => b.fac === 'venue' && b.status === 'booked' && b.date >= LC.today()); note = `${Charts.ring(0, fc(f), 54, String(ev.length))}<span><b>${ev.length}</b> event${ev.length === 1 ? '' : 's'} paid, ${N(guests)} guests. <b>${up.length}</b> coming up (${S(LC.sum(up, 'amount'))}).</span>`; }
    return `<div class="card fcard"><div class="fcard-img"><img src="${LC.FAC[f].img}" alt=""><h3>${LC.FAC[f].name}</h3><span>${pct(x.rev, K.rev)} of money in</span></div><div class="fcard-b"><div class="fstats"><div><span>Money in</span><b>${S(x.rev)}</b></div><div><span>Profit</span><b>${S(x.rev - x.cost - x.ex)}</b></div><div><span>${f === 'turf' ? 'Slots' : f === 'venue' ? 'Guests' : 'People'}</span><b>${N(f === 'venue' ? LC.sum(s, 'heads') : x.ppl)}</b></div></div>${daily.length ? Charts.spark(daily, fc(f)) : ''}<div class="fnote">${note}</div></div></div>`;
  }

  /* ================= LIVE ================= */
  function live() {
    const t = LC.today(); const running = D.timers.filter((x) => x.status === 'running').sort((a, b) => (a.end < b.end ? -1 : 1));
    const notes = D.notes.filter((n) => n.to === 'director').sort((a, b) => (a.ts < b.ts ? 1 : -1)).slice(0, 60);
    const bk = D.bookings.filter((b) => b.date === t && b.status === 'booked').sort((a, b) => (a.time < b.time ? -1 : 1));
    const endSoon = D.memberships.filter((m) => LC.memberLive(m) && LC.daysLeft(m) <= 3);
    $('#page').innerHTML = `<section class="grid g2">
      <div class="card"><div class="card-h"><div><h2>On the turf now</h2><p>Amber = ${LC.prices().turf.warn_min || 5} minutes left · red = time up, not yet cleared</p></div></div><div id="liveT">${running.length ? running.map((x) => `<div class="tm" data-t="${x.id}"><div><b>${E(x.name)}</b><span class="muted">${LC.durLabel(x.mins)} · ${LC.time(x.start)}–${LC.time(x.end)} · ${E(x.by || '')}</span>${isDir() ? `<button class="btn sm" data-te="${x.id}" style="margin-top:4px">Correct timer</button>` : ''}</div><span class="flag"></span><span class="clock">--:--</span></div>`).join('') : '<div class="empty">Nobody on the turf right now.</div>'}</div>
        <div class="card-h" style="margin:18px 0 10px"><div><h2>Still to come today</h2></div></div>${bk.length ? `<div class="dl">${bk.map((b) => `<div><b>${b.time}</b><span>${E(b.name)} · ${b.fac === 'venue' ? E(b.event || 'Events & Venue Hire') + ' · ' + E(LC.VENUES[b.venue] || '') : LC.durLabel(b.mins)}</span><span class="tag ${b.paid ? 'ok' : ''}">${b.paid ? 'Paid' : 'To pay ' + S(b.amount)}</span></div>`).join('')}</div>` : '<div class="empty">No more bookings today.</div>'}
        ${endSoon.length ? `<div class="card-h" style="margin:18px 0 10px"><div><h2>Memberships ending in 3 days or less</h2><p>${endSoon.length} reach their last day soon (31 days from their first day). Offer a top-up.</p></div><a class="btn sm" href="#members">See all</a></div>` : ''}
      </div>
      <div class="card"><div class="card-h"><div><h2>Alerts and messages</h2><p>Time-up flags, discounts, custom prices, part payments, invoices due, expiry</p></div><button class="btn sm" id="readAll">Mark all read</button></div><div>${notes.map(noteHTML).join('') || '<div class="empty">No alerts yet.</div>'}</div></div>
    </section>`;
    liveTick();
    $$('[data-te]').forEach((b) => (b.onclick = () => { const t = D.timers.find((x) => x.id === b.dataset.te);
      modal(`<h3>Correct the timer · ${E(t.name)}</h3><p class="muted">Use this if the attendant started the timer late or picked the wrong length.</p><div class="form-grid" style="margin-top:10px"><div class="fld"><label for="teS">Time start</label><input id="teS" type="time" value="${LC.time(t.start)}"></div><div class="fld"><label for="teM">Length (minutes)</label><input id="teM" type="number" min="15" step="15" value="${t.mins}"></div></div>${historyHTML(t)}<div class="modal-acts"><button class="btn" data-x="close">Close</button><button class="btn bad" data-x="stop">Stop the timer</button><button class="btn primary" data-x="save">Save</button></div>`);
      $$('#modalIn [data-x]').forEach((y) => (y.onclick = async () => { const x = y.dataset.x; if (x === 'close') return closeModal(); if (x === 'stop') { await LC.editRec('timers', t, { status: 'done', ended: LC.iso(new Date()) }); toast('Timer stopped'); } else { const st = t.start.slice(0, 11) + ($('#teS').value || LC.time(t.start)) + ':00'; const mins = Math.max(15, +$('#teM').value || t.mins); await LC.editRec('timers', t, { start: st, mins, end: LC.iso(new Date(LC.parse(st).getTime() + mins * 60000)), upped: false }); toast('Timer corrected'); } closeModal(); render(); })); }));
    $('#readAll').onclick = async () => { const u = D.notes.filter((n) => n.to === 'director' && !n.read); if (!u.length) return; await LC.put(u.map((n) => ['notes', Object.assign({}, n, { read: true })])); render(); };
    $$('#page [data-goto]').forEach((b) => (b.onclick = () => go(b.dataset.goto)));
  }
  function noteHTML(n) {
    const col = { timeup: 'var(--bad)', discount: 'var(--warn-hi)', custom: 'var(--warn-hi)', part: 'var(--bad)', paid: 'var(--good)', invdue: 'var(--lime)', expiry: 'var(--navy2)', usedup: 'var(--teal)', dayreport: 'var(--good)', banked: 'var(--bankc)', import: 'var(--teal)' }[n.kind] || 'var(--navy2)';
    const ic = { part: ICO.balances, paid: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', invdue: ICO.invoices, custom: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/>', timeup: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', discount: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2"/><circle cx="17" cy="17" r="2"/>', expiry: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M9 14l6 4M15 14l-6 4"/>', usedup: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', import: ICO.importx }[n.kind] || '<circle cx="12" cy="12" r="8"/>';
    const link = n.kind === 'feedback' ? 'feedback' : n.kind === 'appbook' ? 'bookings' : n.kind === 'momocheck' || n.kind === 'linkpaid' || n.kind === 'appjoin' ? 'wallets' : n.kind === 'discount' || n.kind === 'custom' ? 'approvals' : n.kind === 'expiry' || n.kind === 'usedup' ? 'members' : n.kind === 'dayreport' ? 'reports' : n.kind === 'banked' ? 'bank' : n.kind === 'import' ? 'importx' : n.kind === 'part' || n.kind === 'paid' ? 'balances' : n.kind === 'invdue' ? 'invoices' : '';
    const btn = { approvals: 'Approve or refuse', reports: 'Open reports', members: 'Open memberships', balances: 'See balances owed', invoices: 'Make the next invoice', bank: 'Bank & cash', importx: 'Imports' }[link];
    return `<div class="note${n.read ? ' read' : ''}"><span class="ic" style="background:${col}"><svg viewBox="0 0 24 24">${ic}</svg></span><div><b>${E(n.title)}</b><p>${E(n.body)}</p>${link && !n.read ? `<button class="btn sm" data-goto="${link}" style="margin-top:6px">${btn}</button>` : ''}</div><time>${LC.niceDate(n.ts.slice(0, 10))}<br>${LC.time(n.ts)}</time></div>`;
  }
  function liveTick() {
    if (page !== 'live' || !D) return; const now = Date.now(); const warn = (LC.prices().turf.warn_min || 5) * 60000;
    $$('#liveT [data-t]').forEach((el) => {
      const t = D.timers.find((x) => x.id === el.dataset.t); if (!t) return; const left = LC.parse(t.end) - now; const a = Math.abs(left);
      $('.clock', el).textContent = (left < 0 ? '+' : '') + LC.pad(Math.floor(a / 60000)) + ':' + LC.pad(Math.floor((a % 60000) / 1000));
      el.classList.toggle('warn', left > 0 && left <= warn); el.classList.toggle('up', left <= 0);
      $('.flag', el).textContent = left <= 0 ? '⚑ TIME UP' : left <= warn ? '⚑ ending' : '';
    });
  }

  /* ================= v3.4 · CANCEL AND BRING BACK RECEIPTS (one or many), REPEATS ================= */
  const RSEL = new Set(); // receipts ticked in the Sales register
  const isoNow = () => LC.iso(new Date());
  // everything that changes when a receipt is cancelled (its membership, its "payment received" alert)
  function voidWrites(s, why) {
    const at = isoNow();
    const w = [['sales', Object.assign({}, s, { status: 'void', prev_status: s.status || 'ok', void_reason: why, void_by: LC.user.name, void_at: at, history: (s.history || []).concat([{ at, by: LC.user.name, status: s.status || 'ok' }]) })]];
    if (s.member_id) { const m = D.memberships.find((y) => y.id === s.member_id); if (m && s.kind !== 'visit' && s.kind !== 'invoice' && s.kind !== 'balance') w.push(['memberships', Object.assign({}, m, { status: 'void' })]); if (m && s.kind === 'visit' && m.sessions) w.push(['memberships', Object.assign({}, m, { used: Math.max(0, (m.used || 0) - (s.heads || 1)), status: 'active' })]); }
    const ref = s.inv_id || s.pays; if (ref) (D.notes || []).filter((n) => n.kind === 'paid' && !n.read && n.ref === ref && n.ts === s.ts).forEach((n) => w.push(['notes', Object.assign({}, n, { read: true })]));
    return w;
  }
  // bring a cancelled receipt back: it counts again, with its membership
  function restoreWrites(s) {
    const at = isoNow();
    const w = [['sales', Object.assign({}, s, { status: s.prev_status && s.prev_status !== 'void' ? s.prev_status : 'ok', void_reason: null, void_by: null, void_at: null, restored_by: LC.user.name, restored_at: at, history: (s.history || []).concat([{ at, by: LC.user.name, status: 'void', void_reason: s.void_reason || '' }]) })]];
    if (s.member_id) { const m = D.memberships.find((y) => y.id === s.member_id); if (m && s.kind !== 'visit' && s.kind !== 'invoice' && s.kind !== 'balance' && m.status === 'void') w.push(['memberships', Object.assign({}, m, { status: m.to < LC.today() ? 'expired' : 'active' })]); if (m && s.kind === 'visit' && m.sessions) w.push(['memberships', Object.assign({}, m, { used: (m.used || 0) + (s.heads || 1) })]); }
    return w;
  }
  // why a cancelled receipt cannot come back (it would pay a cancelled invoice, or more than the invoice)
  function cantRestore(list) {
    const add = {};
    for (const s of list) {
      if (s.kind !== 'invoice' || !s.inv_id) continue;
      const iv = (D.invoices || []).find((x) => x.id === s.inv_id); if (!iv) continue;
      if (iv.status === 'void') return 'Receipt ' + s.no + ' is a payment on cancelled invoice ' + iv.no + '. It cannot count again.';
      add[iv.id] = (add[iv.id] || 0) + (s.amount || 0); const T = invT(iv);
      if (T.paid + add[iv.id] > T.total) return 'Bringing back receipt ' + s.no + ' would make invoice ' + iv.no + ' paid more than its total (' + M(T.total) + ').';
    }
    return '';
  }
  async function backupFirst(reason) { if (LC.mode !== 'server') return ''; try { const r = await LC.backend.req('POST', 'api/snapshot', { reason }); return (r && r.backup) || ''; } catch (e) { return ''; } }
  async function putMany(w) { for (let i = 0; i < w.length; i += 150) await LC.put(w.slice(i, i + 150)); }
  // cancel several receipts in one go (director): a backup is saved first
  function bulkVoid(list, why0, after) {
    list = list.filter((s) => s.status !== 'void'); if (!list.length) return toast('Nothing to cancel: they are already cancelled.');
    const tot = LC.sum(list, 'amount');
    modal(`<h3>Cancel ${list.length} receipt${list.length === 1 ? '' : 's'} · ${M(tot)}</h3><p class="muted">They stay in the Sales register as cancelled receipts (with who, when and why) and stop counting in money in, cash at hand, profit and reports. You can bring them back later.</p>
      <div class="dup-list">${list.slice(0, 12).map((x) => `<div><span>${E(x.no)}</span><span>${shortDay(x.date)} ${E(String(x.ts).slice(11, 19))}</span><b>${E(x.name)}</b><span>${E(x.label)}</span><b class="r">${N(x.amount)}</b></div>`).join('')}${list.length > 12 ? `<div><span></span><span>… and ${list.length - 12} more</span></div>` : ''}</div>
      <div class="fld" style="margin-top:12px"><label for="bvWhy">Reason (kept on every receipt)</label><input id="bvWhy" value="${E(why0 || '')}" placeholder="e.g. saved twice when the screen hung"></div>
      <div class="modal-acts"><button class="btn" data-x="close">Close</button><button class="btn bad" data-x="go">Cancel ${list.length} receipt${list.length === 1 ? '' : 's'}</button></div>`);
    $('#modalIn').style.width = '';
    $('#modalIn [data-x="close"]').onclick = closeModal;
    $('#modalIn [data-x="go"]').onclick = async (e) => {
      const b = e.currentTarget; const why = $('#bvWhy').value.trim(); if (!why) return toast('Give the reason.');
      b.disabled = true; b.textContent = 'Saving a backup…'; await backupFirst('before_bulk_cancel');
      b.textContent = 'Cancelling…';
      try { await putMany(list.flatMap((x) => voidWrites(x, why))); } catch (er) { b.disabled = false; b.textContent = 'Try again'; return toast(er.message); }
      list.forEach((x) => RSEL.delete(x.id)); toast(list.length + ' receipt' + (list.length === 1 ? '' : 's') + ' cancelled · ' + M(tot) + ' no longer counts'); closeModal(); await refresh(); if (after) after(); else render();
    };
  }
  function bulkRestore(list, after) {
    list = list.filter((s) => s.status === 'void'); if (!list.length) return toast('Tick cancelled receipts to bring them back.');
    const no = cantRestore(list); if (no) return toast(no);
    modal(`<h3>Bring back ${list.length} receipt${list.length === 1 ? '' : 's'} · ${M(LC.sum(list, 'amount'))}</h3><p class="muted">They count again as money in from the date on each receipt.</p>
      <div class="dup-list">${list.slice(0, 12).map((x) => `<div><span>${E(x.no)}</span><span>${shortDay(x.date)}</span><b>${E(x.name)}</b><span>${E(x.void_reason || '')}</span><b class="r">${N(x.amount)}</b></div>`).join('')}${list.length > 12 ? `<div><span></span><span>… and ${list.length - 12} more</span></div>` : ''}</div>
      <div class="modal-acts"><button class="btn" data-x="close">Close</button><button class="btn good" data-x="go">Bring back ${list.length}</button></div>`);
    $('#modalIn').style.width = '';
    $('#modalIn [data-x="close"]').onclick = closeModal;
    $('#modalIn [data-x="go"]').onclick = async (e) => { const b = e.currentTarget; b.disabled = true; b.textContent = 'Saving…'; try { await putMany(list.flatMap(restoreWrites)); } catch (er) { b.disabled = false; return toast(er.message); } list.forEach((x) => RSEL.delete(x.id)); toast('Brought back'); closeModal(); await refresh(); if (after) after(); else render(); };
  }
  /* Find duplicates: receipts saved again and again (same day, customer, item and amount, less than 3 minutes apart),
     and payments still counting on an invoice that was cancelled. */
  function dupGroups() {
    const live = D.sales.filter((s) => s.status !== 'void' && (s.amount || 0) > 0);
    const deadInv = new Set((D.invoices || []).filter((i) => i.status === 'void').map((i) => i.id));
    const onDead = live.filter((s) => s.inv_id && deadInv.has(s.inv_id)).sort((a, b) => (a.ts < b.ts ? -1 : 1));
    const skip = new Set(onDead.map((s) => s.id)); const by = new Map();
    live.forEach((s) => { if (skip.has(s.id)) return; const k = [s.date, s.cust_id || String(s.name || '').trim().toLowerCase(), s.kind, s.label, Math.round(s.amount), s.inv_id || s.pays || ''].join('|'); if (!by.has(k)) by.set(k, []); by.get(k).push(s); });
    const reps = [];
    by.forEach((arr) => { if (arr.length < 2) return; arr.sort((a, b) => (a.ts < b.ts ? -1 : 1)); let cur = [arr[0]]; for (let i = 1; i < arr.length; i++) { if ((LC.parse(arr[i].ts) - LC.parse(arr[i - 1].ts)) / 1000 <= 180) cur.push(arr[i]); else { if (cur.length > 1) reps.push(cur); cur = [arr[i]]; } } if (cur.length > 1) reps.push(cur); });
    reps.sort((a, b) => LC.sum(b, 'amount') - LC.sum(a, 'amount'));
    const byInv = {}; onDead.forEach((s) => (byInv[s.inv_id] = byInv[s.inv_id] || []).push(s));
    return { dead: Object.keys(byInv).map((k) => ({ inv: D.invoices.find((i) => i.id === k), list: byInv[k] })), reps };
  }
  function dupModal() {
    const G = dupGroups(); const tick = new Set();
    G.dead.forEach((g) => g.list.forEach((s) => tick.add(s.id))); G.reps.forEach((g) => g.slice(1).forEach((s) => tick.add(s.id)));
    const secs = (g) => Math.round((LC.parse(g[g.length - 1].ts) - LC.parse(g[0].ts)) / 1000);
    const row = (s, first) => `<label class="dup-row"><input type="checkbox" data-dk="${s.id}"${tick.has(s.id) ? ' checked' : ''}><span>${E(s.no)}</span><span>${E(String(s.ts).slice(11, 19))}</span><span>${E(s.note || s.ref || '')}</span><b class="r">${N(s.amount)}</b>${first ? '<em class="tag ok">keep</em>' : ''}</label>`;
    const none = !G.dead.length && !G.reps.length;
    modal(`<h3>Find duplicates</h3><p class="muted">Receipts saved more than once (same day, customer, item and amount, less than 3 minutes apart), and payments still counting on a cancelled invoice. The ticked ones are suggested for cancelling: check them first, two real customers can look alike.</p>
      ${none ? '<p class="empty" style="margin-top:12px">Nothing found. No repeated receipts and no payments on cancelled invoices.</p>' : ''}
      <div class="dup-wrap">
      ${G.dead.map((g) => `<div class="dup-g bad"><div class="dup-h"><b>${E(g.list[0].name)} · invoice ${E(g.inv ? g.inv.no : '')} is CANCELLED</b><span>${g.list.length} payment${g.list.length === 1 ? '' : 's'} still counting · ${M(LC.sum(g.list, 'amount'))}${g.inv && g.inv.void_reason ? ' · cancelled because: ' + E(g.inv.void_reason) : ''}</span><button type="button" class="btn sm" data-all="${g.list.map((s) => s.id).join(',')}">Tick all</button></div>${g.list.map((s) => row(s, false)).join('')}</div>`).join('')}
      ${G.reps.map((g) => `<div class="dup-g"><div class="dup-h"><b>${E(g[0].name)} · ${E(g[0].label)}</b><span>${g.length} × ${M(g[0].amount)} within ${secs(g)} seconds on ${shortDay(g[0].date)} · first one kept</span><button type="button" class="btn sm" data-all="${g.slice(1).map((s) => s.id).join(',')}">Tick the copies</button></div>${g.map((s, i) => row(s, i === 0)).join('')}</div>`).join('')}
      </div>
      <div class="modal-acts"><button class="btn" data-x="close">Close</button>${none ? '' : '<button class="btn bad" data-x="go" id="dupGo"></button>'}</div>`);
    $('#modalIn').style.width = 'min(860px, 100%)';
    const all = D.sales; const upd = () => { const l = all.filter((s) => tick.has(s.id)); const g = $('#dupGo'); if (g) { g.textContent = l.length ? 'Cancel ' + l.length + ' ticked (' + M(LC.sum(l, 'amount')) + ')' : 'Tick receipts to cancel'; g.disabled = !l.length; } };
    $$('#modalIn [data-dk]').forEach((c) => (c.onchange = () => { if (c.checked) tick.add(c.dataset.dk); else tick.delete(c.dataset.dk); upd(); }));
    $$('#modalIn [data-all]').forEach((b) => (b.onclick = () => { b.dataset.all.split(',').forEach((id) => { tick.add(id); const c = $('#modalIn [data-dk="' + id + '"]'); if (c) c.checked = true; }); upd(); }));
    $('#modalIn [data-x="close"]').onclick = closeModal;
    const go = $('#dupGo'); if (go) go.onclick = () => bulkVoid(all.filter((s) => tick.has(s.id)), G.dead.length ? 'Payment on a cancelled invoice / saved more than once' : 'Saved more than once (duplicate)', () => { if (location.hash.slice(1) === 'register') register(); else render(); });
    upd();
  }

  /* ================= REGISTER ================= */
  const KINDS = { daily: 'Daily', visit: 'Member check-in', package: 'Aerobics Classes package', monthly: '31-day membership', turf: 'Football Turf slot', turf_ext: 'Football Turf extra time', venue: 'Events & Venue Hire', balance: 'Balance payment', invoice: 'Invoice payment (teams)' };
  function regRows() {
    const r = range(); const q = RF.q.trim().toLowerCase();
    return D.sales.filter((s) => (RF.all || inR(s, r.from, r.to)) && (!RF.fac || s.fac === RF.fac) && (!RF.kind || s.kind === RF.kind) && (!RF.ctype || (s.ctype || 'individual') === RF.ctype) && (!RF.pay || s.pay === RF.pay) && (!RF.by || s.by === RF.by)
      && (!RF.status || (RF.status === 'discount' ? s.discount > 0 : RF.status === 'member' ? s.kind === 'visit' || !!s.member_id : RF.status === 'part' ? s.due > (s.amount || 0) : RF.status === 'custom' ? !!s.custom : s.status === RF.status))
      && (!q || [s.no, s.name, s.phone, s.label, s.note, s.reason, s.by, LC.FAC[s.fac].name, s.date, LC.PAY[s.pay], s.amount, LC.CTYPES[s.ctype], LC.cardOf(s.cust_id)].join(' ').toLowerCase().includes(q) || LC.score(RF.q, s.name, s.phone, (LC.cust(s.cust_id) || {}).cno) >= 45)).sort((a, b) => (a.ts < b.ts ? 1 : -1));
  }
  function register() {
    const staff = Array.from(new Set(D.sales.map((s) => s.by).filter(Boolean)));
    $('#page').innerHTML = `<section class="card"><div class="sub-h"><h2>Every payment and visit</h2><div class="tools"><label class="tag" style="padding:6px 10px"><input type="checkbox" id="rAll" ${RF.all ? 'checked' : ''}> All dates</label>${isDir() ? `<button class="btn sm" id="rDup"><svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/></svg>Find duplicates${(() => { const g = dupGroups(); const n = g.dead.reduce((a, x) => a + x.list.length, 0) + g.reps.reduce((a, x) => a + x.length - 1, 0); return n ? ` <em class="dup-n">${n}</em>` : ''; })()}</button>` : ''}<button class="btn sm" id="rCsv"><svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>Excel (CSV)</button></div></div>
      <div class="tools" style="margin-top:12px"><input class="inp" id="rq" placeholder="Search name, card number, phone, receipt, item, staff, amount…" value="${E(RF.q)}">
        ${sel('rFac', RF.fac, [['', 'All facilities']].concat(LC.FACS.map((f) => [f, LC.FAC[f].name])))}
        ${sel('rKind', RF.kind, [['', 'All types']].concat(Object.entries(KINDS)))}
        ${sel('rCt', RF.ctype, [['', 'All customers']].concat(Object.entries(LC.CTYPES)))}
        ${sel('rPay', RF.pay, [['', 'Any payment']].concat(Object.entries(LC.PAY)))}
        ${sel('rSt', RF.status, [['', 'Any status'], ['pending', 'Awaiting approval'], ['discount', 'With a discount'], ['part', 'Part payments (balance owed)'], ['custom', 'Custom turf prices'], ['member', 'Members'], ['void', 'Cancelled']])}
        ${sel('rBy', RF.by, [['', 'All staff']].concat(staff.map((x) => [x, x])))}
        <button class="btn sm" id="rClear">Clear</button></div>
      <div id="rSum" class="statline" style="margin:14px 0"></div>${isDir() ? '<div class="bulkbar" id="rBulk" hidden></div>' : ''}<div class="tbl-wrap" id="rTbl"></div></section>`;
    const bulk = () => {
      const bb = $('#rBulk'); if (!bb) return; const l = D.sales.filter((s) => RSEL.has(s.id)); bb.hidden = !l.length; if (!l.length) return;
      const on = l.filter((s) => s.status !== 'void'), off = l.filter((s) => s.status === 'void');
      bb.innerHTML = `<b>${l.length} ticked</b><span>${on.length ? M(LC.sum(on, 'amount')) + ' counting' : ''}${off.length ? (on.length ? ' · ' : '') + off.length + ' cancelled' : ''}</span>${on.length ? `<button class="btn bad sm" id="bkVoid">Cancel ${on.length} ticked</button>` : ''}${off.length ? `<button class="btn good sm" id="bkBack">Bring back ${off.length}</button>` : ''}<button class="btn sm" id="bkNone">Untick all</button>`;
      const v = $('#bkVoid'); if (v) v.onclick = () => bulkVoid(on, '', register);
      const k = $('#bkBack'); if (k) k.onclick = () => bulkRestore(off, register);
      $('#bkNone').onclick = () => { RSEL.clear(); draw(); };
    };
    const draw = () => {
      const rows = regRows(); const live = rows.filter((s) => s.status !== 'void');
      $('#rSum').innerHTML = mini('Records', N(rows.length), (RF.all ? 'all dates' : range().label)) + mini('Money in', M(LC.sum(live, 'amount')), 'cost ' + M(LC.sum(live, 'cost'))) + mini('People', N(LC.sum(live, LC.visitors)), LC.sum(live.filter((s) => s.kind === 'visit'), 'heads') + ' member check-ins') + mini('Discounts', M(LC.sum(live, 'discount')), live.filter((s) => s.discount > 0).length + ' payments');
      const show = rows.slice(0, RF.limit);
      const ck = isDir();
      $('#rTbl').innerHTML = `<table class="t"><thead><tr>${ck ? `<th class="ck"><input type="checkbox" id="rCkAll" aria-label="Tick all shown"${show.length && show.every((s) => RSEL.has(s.id)) ? ' checked' : ''}></th>` : ''}<th>No</th><th>Date</th><th>Full name</th><th>Phone</th><th>Facility</th><th>Item</th><th class="r">People</th><th>Member</th><th class="r">Amount</th><th class="r">Cost</th><th>Paid by</th><th>By</th><th>Status</th></tr></thead><tbody>${show.map((s) => `<tr class="click${s.status === 'void' ? ' rvoid' : ''}${RSEL.has(s.id) ? ' ticked' : ''}" data-s="${s.id}">${ck ? `<td class="ck"><input type="checkbox" data-ck="${s.id}"${RSEL.has(s.id) ? ' checked' : ''} aria-label="Tick receipt ${E(s.no)}"></td>` : ''}<td>${E(s.no)}</td><td style="white-space:nowrap">${shortDay(s.date)}<small>${LC.time(s.ts)}</small></td><td><b>${E(s.name)}</b>${LC.cardOf(s.cust_id) ? `<small>${E(LC.cardOf(s.cust_id))}${s.ctype && s.ctype !== 'individual' ? ' · ' + E(LC.CTYPES[s.ctype]) : ''}</small>` : s.ctype && s.ctype !== 'individual' ? `<small>${E(LC.CTYPES[s.ctype])}</small>` : ''}</td><td>${E(s.phone || '')}</td><td><span class="tag"><i style="background:${fc(s.fac)}"></i>${LC.FAC[s.fac].short}</span></td><td>${E(s.label)}${s.reason ? `<small>${E(s.reason)}</small>` : ''}</td><td class="r">${s.heads || 1}</td><td>${s.kind === 'visit' || s.member_id ? '<span class="tag mem">Yes</span>' : 'No'}</td><td class="r">${s.amount ? N(s.amount) : '—'}${s.discount ? `<small>−${N(s.discount)}</small>` : ''}${s.due > (s.amount || 0) ? `<small class="bad-t">of ${N(s.due)}</small>` : ''}</td><td class="r">${s.cost ? N(s.cost) : '—'}</td><td>${E(LC.PAY[s.pay] || '—')}</td><td>${E(s.by || '')}</td><td>${statusTag(s)}</td></tr>`).join('') || `<tr><td colspan="${ck ? 14 : 13}" class="empty">Nothing matches. Clear the search to see everyone.</td></tr>`}</tbody>${rows.length ? `<tfoot><tr><td colspan="${ck ? 7 : 6}">Total (${N(rows.length)} records)</td><td class="r">${N(LC.sum(live, 'heads'))}</td><td></td><td class="r">${N(LC.sum(live, 'amount'))}</td><td class="r">${N(LC.sum(live, 'cost'))}</td><td colspan="3"></td></tr></tfoot>` : ''}</table>${rows.length > RF.limit ? `<div class="more"><button class="btn sm" id="rMore">Show ${Math.min(200, rows.length - RF.limit)} more of ${N(rows.length - RF.limit)}</button></div>` : ''}`;
      $$('#rTbl tr[data-s]').forEach((tr) => (tr.onclick = (e) => { if (e.target.closest('.ck')) return; saleModal(D.sales.find((x) => x.id === tr.dataset.s)); }));
      $$('#rTbl [data-ck]').forEach((c) => (c.onchange = () => { if (c.checked) RSEL.add(c.dataset.ck); else RSEL.delete(c.dataset.ck); c.closest('tr').classList.toggle('ticked', c.checked); bulk(); }));
      const ca = $('#rCkAll'); if (ca) ca.onchange = () => { show.forEach((s) => (ca.checked ? RSEL.add(s.id) : RSEL.delete(s.id))); draw(); };
      bulk();
      const mb = $('#rMore'); if (mb) mb.onclick = () => { RF.limit += 200; draw(); };
    };
    $('#rq').oninput = (e) => { RF.q = e.target.value; RF.limit = 200; draw(); };
    [['rFac', 'fac'], ['rKind', 'kind'], ['rCt', 'ctype'], ['rPay', 'pay'], ['rSt', 'status'], ['rBy', 'by']].forEach(([id, k]) => ($('#' + id).onchange = (e) => { RF[k] = e.target.value; RF.limit = 200; draw(); }));
    $('#rAll').onchange = (e) => { RF.all = e.target.checked; draw(); };
    const rd = $('#rDup'); if (rd) rd.onclick = dupModal;
    $('#rClear').onclick = () => { Object.assign(RF, { q: '', fac: '', kind: '', ctype: '', pay: '', status: '', by: '', limit: 200 }); register(); };
    $('#rCsv').onclick = () => csv('la-cadie-register.csv', [['Receipt', 'Date', 'Time', 'Full name', 'Phone', 'Customer type', 'Facility', 'Item', 'People', 'Member', 'Normal price', 'Discount', 'Amount', 'Cost', 'Paid by', 'Staff', 'Status', 'Notes']].concat(regRows().map((s) => [s.no, s.date, LC.time(s.ts), s.name, s.phone, LC.CTYPES[s.ctype] || '', LC.FAC[s.fac].name, s.label, s.heads || 1, s.kind === 'visit' || s.member_id ? 'Yes' : 'No', s.list || 0, s.discount || 0, s.amount || 0, s.cost || 0, LC.PAY[s.pay] || '', s.by, s.status, [s.reason, s.note].filter(Boolean).join(' · ')])));
    draw();
  }
  const sel = (id, v, opts) => `<select class="inp" id="${id}">${opts.map(([k, l]) => `<option value="${E(k)}"${String(k) === String(v) ? ' selected' : ''}>${E(l)}</option>`).join('')}</select>`;
  const statusTag = (s) => { const d = s.due > (s.amount || 0) && LC.debts().find((x) => x.ref === s.id); return statusTag0(s) + (d ? ` <span class="tag bad">Owes ${N(d.open)}</span>` : s.due > (s.amount || 0) ? ' <span class="tag ok">Balance paid</span>' : '') + (s.custom ? ' <span class="tag pend">Custom</span>' : ''); };
  const statusTag0 = (s) => s.status === 'pending' ? '<span class="tag pend">Awaiting director</span>' : s.status === 'void' ? '<span class="tag bad">Cancelled</span>' : s.refused_by ? '<span class="tag bad">Discount refused</span>' : s.discount ? '<span class="tag ok">Discount approved</span>' : '<span class="tag ok">OK</span>';
  function saleModal(s) {
    const kv = [['Receipt', s.no], ['Date', LC.niceDate(s.date) + ', ' + LC.time(s.ts)], ['Customer', s.name + (s.phone ? ' · ' + s.phone : '')], ['Type', LC.CTYPES[s.ctype] || 'Individual'], ['Facility', LC.FAC[s.fac].name], ['Item', s.label], ['People', s.heads || 1], ['Normal price', M(s.list || s.amount)], ['Discount', s.discount ? M(s.discount) + (s.reason ? ' · ' + s.reason : '') : '—'], ['Amount paid', M(s.amount)], ...(s.due != null && s.due !== s.amount ? [['Customer must pay', M(s.due)], ['Balance still owed', M((LC.debts().find((x) => x.ref === s.id) || { open: 0 }).open)]] : []), ['Card number', LC.cardOf(s.cust_id) || '—'], ['Direct cost', M(s.cost)], ['Paid by', LC.PAY[s.pay] || '—'], ['Recorded by', s.by], ['Status', s.status === 'pending' ? 'Awaiting your approval' : s.status === 'void' ? 'Cancelled' + (s.void_reason ? ': ' + s.void_reason : '') : 'OK'], ['Notes', s.note || '—']];
    if (s.month) kv.push(['Membership month', LC.monthName(s.month)]);
    modal(`<h3>${E(s.name)}</h3><dl class="kv">${kv.map(([a, b]) => `<dt>${E(a)}</dt><dd>${E(b)}</dd>`).join('')}</dl>
      ${s.status !== 'void' ? `<div class="fld" style="margin-top:14px"><label for="vr">Cancel this record (wrong entry, refund)</label><input id="vr" placeholder="Reason for cancelling"></div>` : ''}
      ${isDir() ? saleEditHTML(s) : ''}${historyHTML(s)}
      <div class="modal-acts">${isDir() && s.status === 'pending' ? `<button class="btn bad" data-x="no">Refuse discount</button><button class="btn good" data-x="yes">Approve discount</button>` : ''}${isDir() && s.status !== 'void' ? '<button class="btn bad" data-x="void">Cancel record</button>' : ''}${isDir() && s.status === 'void' ? '<button class="btn good" data-x="restore">Bring it back</button>' : ''}<button class="btn primary" data-x="close">Close</button></div>`);
    if (!isDir()) { const vr = $('#vr'); if (vr) vr.closest('.fld').remove(); }
    $$('#modalIn [data-x]').forEach((b) => (b.onclick = async () => {
      const x = b.dataset.x; if (x === 'close') return closeModal();
      if (x === 'sedit') { try { await saveSaleEdit(s); } catch (e) { return toast(e.message); } closeModal(); render(); return; }
      if (x === 'void') { const why = $('#vr').value.trim(); if (!why) return toast('Give a reason for cancelling.'); await LC.put(voidWrites(s, why)); toast('Record cancelled'); }
      else if (x === 'restore') { const no = cantRestore([s]); if (no) return toast(no); await LC.put(restoreWrites(s)); toast('Receipt ' + s.no + ' brought back · it counts again'); }
      else { await LC.decide(s, x === 'yes'); toast(x === 'yes' ? 'Discount approved' : 'Discount refused · the attendant will collect the balance'); }
      closeModal(); render();
    }));
  }

  /* ================= CUSTOMERS ================= */
  function customers() {
    const r = range(); const sales = D.sales.filter((s) => s.status !== 'void'); const byC = LC.group(sales, (s) => s.cust_id || '');
    const rows = D.customers.map((c) => { const all = byC[c.id] || []; const inP = all.filter((s) => inR(s, r.from, r.to)); const mem = D.memberships.filter((m) => m.cust_id === c.id && LC.memberLive(m)); return { c, all, inP, spent: LC.sum(all, 'amount'), spentP: LC.sum(inP, 'amount'), visits: all.filter((s) => s.kind !== 'package' && s.kind !== 'monthly').length, last: all.length ? all[all.length - 1].ts : '', mem }; });
    $('#page').innerHTML = `<section class="statline">${mini('Customers on the register', N(D.customers.length), D.customers.filter((c) => c.ctype !== 'individual').length + ' groups, schools and clubs')}${mini('Paid in this period', N(rows.filter((x) => x.inP.length).length), r.label)}${mini('New in this period', N(D.customers.filter((c) => (c.ts || '').slice(0, 10) >= r.from && (c.ts || '').slice(0, 10) <= r.to).length), 'first registered')}${mini('With an active membership', N(rows.filter((x) => x.mem.length).length), 'right now')}</section>
      <section class="card"><div class="sub-h"><div><h2>Customer register &amp; cards</h2><p class="muted" style="margin:2px 0 0">Every customer has a card number. Search the number when a name is spelt differently: it rules out double entries.</p></div><div class="tools"><button class="btn" id="cCards">${svg('whatsapp')}Send cards…</button><button class="btn lime" id="cAdd"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>Register a group or school</button></div></div>
      <div class="tools" style="margin-top:12px"><input class="inp" id="cq" placeholder="Search name, card number (e.g. 1023), phone, contact person…" value="${E(CF.q)}">${sel('cCt', CF.ctype, [['', 'Everyone']].concat(Object.entries(LC.CTYPES)))}${sel('cSort', CF.sort, [['spent', 'Most paid (all time)'], ['period', 'Most paid (this period)'], ['recent', 'Most recent'], ['name', 'Name A–Z'], ['number', 'Card number']])}</div>
      <div class="tbl-wrap" style="margin-top:12px" id="cTbl"></div></section>`;
    const draw = () => {
      const q = CF.q.trim().toLowerCase();
      let list = rows.filter((x) => (!CF.ctype || x.c.ctype === CF.ctype) && (!q || [x.c.name, x.c.phone, x.c.contact, x.c.note, LC.cardNo(x.c)].join(' ').toLowerCase().includes(q) || LC.scoreCust(CF.q, x.c) >= 45));
      list.sort((a, b) => q && LC.scoreCust(CF.q, b.c) !== LC.scoreCust(CF.q, a.c) ? LC.scoreCust(CF.q, b.c) - LC.scoreCust(CF.q, a.c) : CF.sort === 'name' ? a.c.name.localeCompare(b.c.name) : CF.sort === 'number' ? (+a.c.cno || 0) - (+b.c.cno || 0) : CF.sort === 'recent' ? (a.last < b.last ? 1 : -1) : CF.sort === 'period' ? b.spentP - a.spentP : b.spent - a.spent);
      $('#cTbl').innerHTML = `<table class="t"><thead><tr><th>Card</th><th>Name</th><th>Phone</th><th>Type</th><th class="r">People</th><th class="r">Visits</th><th class="r">Paid · period</th><th class="r">Paid · all time</th><th>Last seen</th><th>Membership</th><th>Owes</th><th></th></tr></thead><tbody>${list.slice(0, 400).map((x) => `<tr class="click" data-c="${x.c.id}"><td><span class="cno-b">${E(LC.cardNo(x.c) || '—')}</span></td><td><b>${E(x.c.name)}</b>${x.c.contact ? `<small>${E(x.c.contact)}</small>` : ''}${x.c.rate && Object.values(x.c.rate).some(Boolean) ? '<small>Agreed rate</small>' : ''}</td><td>${E(x.c.phone || '')}</td><td>${E(LC.CTYPES[x.c.ctype] || '')}</td><td class="r">${x.c.heads || 1}</td><td class="r">${x.visits}</td><td class="r">${x.spentP ? N(x.spentP) : '—'}</td><td class="r">${x.spent ? N(x.spent) : '—'}</td><td>${x.last ? LC.niceDate(x.last.slice(0, 10)) : '—'}</td><td>${x.mem.map((m) => `<span class="tag mem">${E(LC.FAC[m.fac].short)} · ${m.sessions ? LC.memberLeft(m) + ' left' : LC.daysLeftText(m)}</span>`).join(' ') || '—'}</td><td class="r">${LC.owes(x.c.id) ? `<b class="bad-t">${N(LC.owes(x.c.id))}</b>` : '—'}</td><td><button class="btn sm icon" data-card="${x.c.id}" title="Card ${E(LC.cardNo(x.c))}: see it and send it on WhatsApp" aria-label="Card">${svg('members')}</button></td></tr>`).join('') || '<tr><td colspan="12" class="empty">No customer matches. Try the card number.</td></tr>'}</tbody></table>`;
      $$('#cTbl tr[data-c]').forEach((tr) => (tr.onclick = (e) => { if (e.target.closest('[data-card]')) return; custModal(D.customers.find((c) => c.id === tr.dataset.c)); }));
      $$('#cTbl [data-card]').forEach((b) => (b.onclick = () => cardModal(b.dataset.card)));
    };
    $('#cq').oninput = (e) => { CF.q = e.target.value; draw(); };
    $('#cCt').onchange = (e) => { CF.ctype = e.target.value; draw(); };
    $('#cSort').onchange = (e) => { CF.sort = e.target.value; draw(); };
    $('#cAdd').onclick = () => custModal(null);
    $('#cCards').onclick = () => {
      const withPh = D.customers.filter((c) => LC.normPhone(c.phone).length >= 9 && !/^walk-in \(/i.test(c.name));
      const never = withPh.filter((c) => !c.card_sent); const mem = withPh.filter((c) => D.memberships.some((m) => m.cust_id === c.id && LC.memberLive(m)));
      modal(`<h3>Send cards on WhatsApp</h3><p class="muted">One by one: each card opens ready to send, then the next. ${withPh.length} customers have a phone number.</p>
        <div class="choices-d">${[['never', 'Never sent a card', never], ['mem', 'Active members', mem], ['all', 'Everyone with a phone', withPh]].map(([k, l, a]) => `<button class="btn" data-cq="${k}" ${a.length ? '' : 'disabled'}><b>${l}</b><span>${a.length}</span></button>`).join('')}</div><div class="modal-acts"><button class="btn" data-x="close">Close</button></div>`);
      $('#modalIn [data-x]').onclick = closeModal;
      $$('#modalIn [data-cq]').forEach((b) => (b.onclick = () => cardQueue(b.dataset.cq === 'never' ? never : b.dataset.cq === 'mem' ? mem : withPh)));
    };
    draw();
  }
  function custModal(c) {
    const isNew = !c; c = c || { id: 'c' + LC.uid(), name: '', phone: '', ctype: 'school', heads: 10, contact: '', rate: {}, ts: LC.iso(new Date()), by: LC.user.name };
    const rate = c.rate || {}; const p = LC.prices();
    const hist = D.sales.filter((s) => s.cust_id === c.id).slice(-8).reverse();
    const ds = isNew ? [] : LC.debtsOf(c.id); const invs = isNew ? [] : (D.invoices || []).filter((i) => i.cust_id === c.id && i.status !== 'void').sort((a, b) => (a.from < b.from ? 1 : -1));
    modal(`<h3>${isNew ? 'Register a group, school or person' : E(c.name)}${!isNew && c.cno ? ` <span class="cno-b big">${E(LC.cardNo(c))}</span>` : ''}</h3><p class="muted">${isNew ? 'A card number is given when you save.' : 'Card number ' + E(LC.cardNo(c) || '—') + ' never changes.'} Agreed rates are per person and are used on the till automatically, with no approval needed.</p>
      ${!isNew && (LC.isApp(c.id) || LC.walletRows(c.id).length) ? (() => { const W = LC.walletBal(c.id); return `<div class="paybox" style="margin-top:10px"><div><b>Client wallet ${M(W.bal)}</b>${W.held ? `<span class="muted"> · ${M(W.held)} held for bookings</span>` : ''}<div class="muted" style="font-size:12.5px">${LC.isApp(c.id) ? 'Uses the La Cadie app' + (c.app && c.app.verified ? ' · phone verified' : ' · phone not yet verified') : 'No app account yet'}${c.chk ? ' · check code ' + E(c.chk) : ''}</div></div><a class="btn sm" href="#wallets" data-x="wal">Open wallet</a></div>`; })() : ''}
      ${!isNew ? `<div class="tools" style="margin-top:10px"><button class="btn" data-x="card">${svg('members')}Card · send on WhatsApp</button><button class="btn" data-x="inv">${svg('invoices')}New invoice for ${E(c.name)}</button></div>` : ''}
      ${ds.length ? `<div class="paybox" style="margin-top:12px"><div><b>Owes ${M(LC.sum(ds, 'open'))}</b>${ds.map((d) => `<div class="muted" style="font-size:12.5px">${E(LC.debtText(d))} · ${N(d.open)}</div>`).join('')}</div><button class="btn sm good" data-x="owe">Record a payment</button></div>` : ''}
      ${invs.length ? `<h4 style="margin:14px 0 6px">Invoices</h4><div class="dl">${invs.slice(0, 6).map((i) => { const T = invT(i); return `<div class="click" data-inv="${i.id}"><b>${E(i.no)}</b><span>${shortDay(i.from)} – ${shortDay(i.to)} · ${E(LCINV.STATUS[LCINV.status(i, T)][0].toLowerCase())}</span><span>${T.balance ? 'owes ' + S(T.balance) : 'paid'}</span></div>`; }).join('')}</div>` : ''}
      <div class="form-grid" style="margin-top:12px"><div class="fld"><label for="mName">Name</label><input id="mName" value="${E(c.name)}"></div><div class="fld"><label for="mPhone">Phone</label><input id="mPhone" value="${E(c.phone || '')}"></div>
      <div class="fld"><label for="mType">Type</label><select id="mType">${Object.entries(LC.CTYPES).map(([k, l]) => `<option value="${k}"${c.ctype === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div><div class="fld"><label for="mHeads">Usual number of people</label><input id="mHeads" type="number" min="1" value="${c.heads || 1}"></div>
      <div class="fld" style="grid-column:1/-1"><label for="mContact">Contact person</label><input id="mContact" value="${E(c.contact || '')}"></div></div>
      <h4 style="margin:14px 0 6px">Agreed rate per person (leave empty for normal price)</h4>
      <div class="form-grid"><div class="fld"><label for="rAer">Aerobics Classes daily · normal ${N(p.aerobics.daily.price)}</label><input id="rAer" type="number" min="0" value="${rate.aerobics_daily || ''}"></div><div class="fld"><label for="rBbD">Basketball Court daily · normal ${N(p.basketball.daily.price)}</label><input id="rBbD" type="number" min="0" value="${rate.basketball_daily || ''}"></div><div class="fld"><label for="rBbM">Basketball Court 31-day · normal ${N(p.basketball.monthly.price)}</label><input id="rBbM" type="number" min="0" value="${rate.basketball_monthly || ''}"></div></div>
      ${hist.length ? `<h4 style="margin:14px 0 6px">Last visits</h4><div class="dl">${hist.map((s) => `<div><b>${shortDay(s.date)}</b><span>${E(LC.FAC[s.fac].short)} · ${E(s.label)}${s.heads > 1 ? ' ×' + s.heads : ''}</span><span>${s.amount ? N(s.amount) : 'member'}</span></div>`).join('')}</div>` : ''}
      <div class="modal-acts"><button class="btn" data-x="close">Close</button><button class="btn primary" data-x="save">Save</button></div>`);
    $$('#modalIn [data-inv]').forEach((b) => (b.onclick = () => invView(D.invoices.find((x) => x.id === b.dataset.inv))));
    $$('#modalIn [data-x]').forEach((b) => (b.onclick = async () => {
      if (b.dataset.x === 'close') return closeModal();
      if (b.dataset.x === 'card') return cardModal(c.id, () => custModal(c));
      if (b.dataset.x === 'wal') { closeModal(); window.LCX_OPEN = c.id; return; }
      if (b.dataset.x === 'inv') return invEdit(LCINV.draft(D, { cust_id: c.id, name: c.name, phone: c.phone, contact: c.contact, ctype: c.ctype === 'individual' ? 'club' : c.ctype, heads: c.heads }), true);
      if (b.dataset.x === 'owe') return payModal(ds[0], () => custModal(D.customers.find((x) => x.id === c.id)));
      const name = $('#mName').value.trim(); if (!name) return toast('Type the name.');
      const row = Object.assign({}, c, { name, phone: $('#mPhone').value.trim(), ctype: $('#mType').value, heads: Math.max(1, +$('#mHeads').value || 1), contact: $('#mContact').value.trim(), rate: { aerobics_daily: +$('#rAer').value || 0, basketball_daily: +$('#rBbD').value || 0, basketball_monthly: +$('#rBbM').value || 0 } });
      if (isNew) row.cno = LC.nextCno();
      await LC.put([['customers', row]]); toast(isNew ? 'Registered · card number ' + LC.cardNo(LC.cust(row.id) || row) : 'Saved'); closeModal(); render();
    }));
  }

  /* ================= MEMBERSHIPS ================= */
  function members() {
    const t = LC.today(); const mon = LC.month(t); const active = D.memberships.filter((m) => LC.memberLive(m));
    const unused = LC.sum(active.filter((m) => m.sessions), (m) => LC.memberLeft(m));
    const lastExp = D.memberships.filter((m) => m.status === 'expired' && m.to >= LC.addDays(t, -31));
    const months = Array.from(new Set(D.memberships.map((m) => m.month))).sort().reverse();
    $('#page').innerHTML = `<section class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">
      ${kpi('Active now', N(active.length), active.filter((m) => m.fac === 'aerobics').length + ' aerobics · ' + active.filter((m) => m.fac === 'basketball').length + ' basketball', 'var(--navy2)', '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/>')}
      ${kpi('Ending within 3 days', N(active.filter((m) => LC.daysLeft(m) <= 3).length), 'each runs 31 days from its first day · offer a top-up', 'var(--warn-hi)', '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18"/>')}
      ${kpi('Unused sessions', N(unused), 'aerobics sessions not yet used in active packages', fc('aerobics'), '<circle cx="12" cy="4.5" r="2"/><path d="M5 9l7 1 7-1M12 10v5l-4 6M12 15l4 6"/>')}
      ${kpi('Expired · last 31 days', N(lastExp.length), N(LC.sum(lastExp, (m) => m.forfeited || 0)) + ' sessions went to zero', 'var(--minus)', '<path d="M6 6l12 12M18 6L6 18"/>')}
      ${kpi('Paid this month', M(LC.sum(D.memberships.filter((m) => m.month === mon && m.status !== 'void'), 'amount')), D.memberships.filter((m) => m.month === mon).length + ' memberships', 'var(--good)', '<path d="M3 6h18v12H3z"/><circle cx="12" cy="12" r="3"/>')}
    </section>
    <section class="card"><div class="sub-h"><h2>Membership register</h2><button class="btn sm" id="mCsv"><svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>Excel (CSV)</button></div>
      <div class="tools" style="margin-top:12px"><input class="inp" id="mq" placeholder="Search name, phone or card number">${sel('mSt', MF.status, [['active', 'Active'], ['used', 'Used up'], ['expired', 'Expired'], ['', 'All']])}${sel('mFac', MF.fac, [['', 'All facilities'], ['aerobics', 'Aerobics Classes'], ['basketball', 'Basketball Court'], ['turf', 'Football Turf teams']])}${sel('mMon', MF.month, [['', 'All months']].concat(months.map((m) => [m, LC.monthName(m)])))}</div>
      <div class="tbl-wrap" style="margin-top:12px" id="mTbl"></div></section>`;
    const rows = () => { const q = ($('#mq').value || ''); const base = D.memberships.filter((m) => m.status !== 'void' && (!MF.status || (MF.status === 'active' ? LC.memberLive(m) : m.status === MF.status)) && (!MF.fac || m.fac === MF.fac) && (!MF.month || m.month === MF.month)).sort((a, b) => (a.ts < b.ts ? 1 : -1)); return q.trim() ? LC.search(q, base, (m) => [m.name, m.phone, m.cust_id]) : base; };
    const draw = () => {
      const list = rows();
      $('#mTbl').innerHTML = `<table class="t"><thead><tr><th>No</th><th>Card</th><th>Date paid</th><th>Full name</th><th>Phone</th><th>Facility · plan</th><th>From</th><th>To</th><th class="r">Amount</th><th>Days left</th><th>Sessions</th><th>Status</th></tr></thead><tbody>${list.map((m, i) => { const left = LC.memberLeft(m); const live = LC.memberLive(m); const dl = LC.daysLeft(m); const ow = LC.owes(m.cust_id); const inv = m.inv_id && (D.invoices || []).find((x) => x.id === m.inv_id);
        return `<tr class="click" data-m="${m.id}"><td>${list.length - i}</td><td><span class="cno-b">${E(LC.cardOf(m.cust_id) || '—')}</span></td><td style="white-space:nowrap">${shortDay(m.ts.slice(0, 10))}</td><td><b>${E(m.name)}</b>${m.heads > 1 ? `<small>${m.heads} people · ${E(LC.CTYPES[m.ctype])}</small>` : ''}${ow ? `<small class="bad-t">owes ${N(ow)}</small>` : ''}</td><td>${E(m.phone || '')}</td><td><span class="tag"><i style="background:${fc(m.fac)}"></i>${LC.FAC[m.fac].short}</span> ${E(m.label)}</td><td>${shortDay(m.from)}</td><td>${shortDay(m.to)}${(m.topups || []).length ? '<small>topped up ' + m.topups.length + '×</small>' : ''}</td><td class="r">${inv ? `<small>invoice</small>${E(inv.no)}` : N(m.amount)}</td>
          <td>${live ? `<b class="${dl <= 3 ? 'bad-t' : ''}">${E(LC.daysLeftText(m))}</b><div class="pbar"><i style="width:${((1 - LC.daysUsedPct(m)) * 100).toFixed(0)}%;background:${dl <= 3 ? 'var(--warn-hi)' : 'var(--teal)'}"></i></div>` : '—'}</td><td>${m.sessions ? `${m.used || 0} of ${m.sessions} used<div class="pbar"><i style="width:${((m.used || 0) / m.sessions) * 100}%"></i></div>` : `${m.visits || 0} visit${m.visits === 1 ? '' : 's'}`}</td><td>${m.status === 'expired' ? `<span class="tag bad">Expired${m.forfeited ? ' · ' + m.forfeited + ' lost' : ''}</span>` : m.status === 'used' ? '<span class="tag">Used up</span>' : `<span class="tag ok">Active · ${Math.max(0, dl)}d</span>`}${left != null && m.status === 'active' ? `<small>${left} sessions left</small>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="12" class="empty">No memberships match. Try the card number.</td></tr>'}</tbody></table>`;
      $$('#mTbl tr[data-m]').forEach((tr) => (tr.onclick = () => memberModal(D.memberships.find((x) => x.id === tr.dataset.m))));
    };
    $('#mq').oninput = draw;
    [['mSt', 'status'], ['mFac', 'fac'], ['mMon', 'month']].forEach(([id, k]) => ($('#' + id).onchange = (e) => { MF[k] = e.target.value; draw(); }));
    $('#mCsv').onclick = () => csv('la-cadie-memberships.csv', [['Card', 'Date paid', 'Full name', 'Phone', 'Facility', 'Plan', 'People', 'From', 'To', 'Days left', 'Amount', 'Sessions', 'Used', 'Status', 'Forfeited']].concat(rows().map((m) => [LC.cardOf(m.cust_id), m.ts.slice(0, 10), m.name, m.phone, LC.FAC[m.fac].name, m.label, m.heads || 1, m.from, m.to, LC.memberLive(m) ? Math.max(0, LC.daysLeft(m)) : '', m.amount, m.sessions || 'Unlimited', m.used || 0, m.status, m.forfeited || 0])));
    draw();
  }

  /* ================= CALENDAR ================= */
  function calendar() {
    const [y, m] = calMonth.split('-').map(Number); const first = new Date(y, m - 1, 1); const startOff = (first.getDay() + 6) % 7; const t = LC.today();
    const cells = []; for (let i = 0; i < 42; i++) { const d = new Date(y, m - 1, 1 - startOff + i); cells.push(LC.ymd(d)); }
    if (cells[35].slice(0, 7) !== calMonth) cells.length = 35;
    const bks = LC.group(D.bookings.filter((b) => b.status !== 'cancelled'), 'date');
    const mem = LC.group(D.memberships.filter((x) => x.status !== 'void'), (x) => x.ts.slice(0, 10));
    const rev = LC.group(D.sales.filter((s) => s.status !== 'void'), 'date');
    const endsOn = LC.group(D.memberships.filter((x) => x.status !== 'void'), 'to');
    const monthB = D.bookings.filter((b) => b.date.slice(0, 7) === calMonth && b.status !== 'cancelled'); const monthM = D.memberships.filter((x) => x.ts.slice(0, 7) === calMonth && x.status !== 'void');
    $('#page').innerHTML = `<section class="card"><div class="cal-h"><button class="btn sm" id="calP" aria-label="Previous month">‹</button><h2>${LC.monthName(calMonth)}</h2><button class="btn sm" id="calT">This month</button><button class="btn sm" id="calN" aria-label="Next month">›</button></div>
      <div class="legend" style="margin:10px 0 12px"><span><i style="background:${fc('turf')}"></i>Turf booking (paid)</span><span><i style="border:1.5px dashed ${fc('turf')};background:transparent"></i>Turf booking (to pay)</span><span><i style="background:${fc('venue')}"></i>Events & Venue Hire</span><span><i style="background:${cssVar('--navy2')}"></i>Memberships paid</span><span><i style="background:${cssVar('--warn-hi')}"></i>Memberships end (31 days)</span><span>· ${monthB.length} bookings · ${monthM.length} memberships (${M(LC.sum(monthM, 'amount'))})</span></div>
      <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="dow">${d}</div>`).join('')}${cells.map((d) => {
        const b = (bks[d] || []).sort((a, c) => (a.fac === 'venue' ? -1 : 0) || (a.time < c.time ? -1 : 1)); const ms = mem[d] || []; const r = LC.sum(rev[d] || [], 'amount'); const ends = (endsOn[d] || []).length; const end = ends > 0;
        let ev = b.slice(0, 3).map((x) => x.fac === 'venue' ? `<span class="ev venue${x.paid ? '' : ' unpaid'}">${E(x.event || 'Event')} · ${E(x.name)}</span>` : `<span class="ev turf${x.paid ? '' : ' unpaid'}">${x.time} ${E(x.name)}</span>`).join('');
        if (b.length > 3) ev += `<span class="ev more">+${b.length - 3} more</span>`;
        if (ms.length) ev += `<span class="ev mem">${ms.length} membership${ms.length > 1 ? 's' : ''} paid</span>`;
        if (end) ev += `<span class="ev exp">${ends} membership${ends > 1 ? 's' : ''} end</span>`;
        return `<button class="day${d.slice(0, 7) !== calMonth ? ' out' : ''}${d === t ? ' today' : ''}${d === calSel ? ' sel' : ''}${end ? ' end' : ''}" data-d="${d}"><span class="dn">${+d.slice(8)}<small>${r ? S(r) : ''}</small></span>${ev}</button>`;
      }).join('')}</div></section><section class="card dayp" id="dayP"></section>`;
    $('#calP').onclick = () => { calMonth = LC.prevMonth(calMonth); calendar(); };
    $('#calN').onclick = () => { calMonth = LC.nextMonth(calMonth); calendar(); };
    $('#calT').onclick = () => { calMonth = LC.month(t); calSel = t; calendar(); };
    $$('.day').forEach((b) => (b.onclick = () => { calSel = b.dataset.d; if (calSel.slice(0, 7) !== calMonth) calMonth = calSel.slice(0, 7); calendar(); $('#dayP').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }));
    const d = calSel || t; const b = (bks[d] || []).filter((x) => x.fac !== 'venue').sort((a, c) => (a.time < c.time ? -1 : 1)); const vb = (bks[d] || []).filter((x) => x.fac === 'venue'); const ms = mem[d] || []; const ss = (rev[d] || []); const me = endsOn[d] || [];
    $('#dayP').innerHTML = `<h3>${LC.niceDate(d)}</h3><div class="statline" style="margin-bottom:14px">${mini('Money in', M(LC.sum(ss, 'amount')), ss.length + ' records')}${mini('Turf bookings', b.length, M(LC.sum(b, 'amount')))}${mini('Memberships paid', ms.length, M(LC.sum(ms, 'amount')))}${mini('Member check-ins', LC.sum(ss.filter((s) => s.kind === 'visit'), 'heads'), 'people')}</div>
      <div class="grid g2"><div><h4 style="margin:0 0 8px">Turf bookings</h4>${b.length ? `<div class="dl">${b.map((x) => `<div><b>${x.time}</b><span>${E(x.name)} · ${LC.durLabel(x.mins)} · ${x.band === 'evening' ? 'evening' : 'day'}</span><span class="tag ${x.status === 'started' ? '' : x.paid ? 'ok' : 'pend'}">${x.status === 'started' ? 'Played' : x.paid ? 'Paid' : 'To pay ' + S(x.amount)}</span></div>`).join('')}</div>` : '<div class="empty">No bookings.</div>'}</div>
      <div><h4 style="margin:0 0 8px">Memberships paid</h4>${ms.length ? `<div class="dl">${ms.map((x) => `<div><b>${LC.time(x.ts)}</b><span>${E(x.name)} · ${E(LC.FAC[x.fac].short)} · ${E(x.label)} · until ${shortDay(x.to)}</span><span>${S(x.amount)}</span></div>`).join('')}</div>` : '<div class="empty">None.</div>'}</div>
      <div><h4 style="margin:0 0 8px">Venue hire</h4>${vb.length ? `<div class="dl">${vb.map((x) => `<div><b>${x.time}</b><span>${E(x.name)} · ${E(x.event || '')} · ${E(LC.VENUES[x.venue] || '')} · ${x.people || '?'} guests</span><span class="tag ${x.paid ? 'ok' : 'pend'}">${x.paid ? S(x.amount) + ' paid' : 'To pay ' + S(x.amount)}</span></div>`).join('')}</div>` : '<div class="empty">No events.</div>'}</div>
      <div><h4 style="margin:0 0 8px">Memberships ending (last day)</h4>${me.length ? `<div class="dl">${me.map((x) => `<div><b>${E(LC.FAC[x.fac].short)}</b><span>${E(x.name)} · ${E(x.label)}${x.sessions ? ' · ' + LC.memberLeft(x) + ' sessions left' : ''}</span><span class="tag">${x.status === 'expired' ? 'Expired' : 'Ends'}</span></div>`).join('')}</div>` : '<div class="empty">None.</div>'}</div></div>`;
  }

  /* ================= CASH POSITION (cash at hand, cash at bank, available cash) ================= */
  const CICO = {
    hand: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
    bank: '<path d="M3 9.5 12 4l9 5.5"/><path d="M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3 20h18"/>',
    avail: '<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6"/><path d="M5 12v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-6"/>',
  };
  const CCOL = () => ({ hand: cssVar('--teal'), bank: cssVar('--bankc'), avail: cssVar('--warn-hi') });
  function cashTiles(CB, asAt) {
    const c = CCOL(); const rows = CB.rows; const sp = (k) => Charts.spark(rows.length > 1 ? rows.map((x) => Math.max(0, x[k])) : [CB.open[k] != null ? CB.open[k] : 0, CB.end[k]], c[k]);
    const chg = (k) => { const a = CB.end[k], b = k === 'avail' ? CB.open.hand + CB.open.bank : CB.open[k]; const d = a - b; return d ? `<span class="delta ${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${S(Math.abs(d))}</span> in the period` : 'no change in the period'; };
    const tile = (k, l, sub) => `<div class="cp-tile" style="--c:${c[k]}"><div class="cp-top"><span class="cp-ic"><svg viewBox="0 0 24 24">${CICO[k]}</svg></span><span class="kpi-l">${l}</span></div><div class="kpi-v">${M(CB.end[k]).replace(/^UGX /, '<small>UGX</small>')}</div><div class="kpi-s">${sub}</div><div class="kpi-s">${chg(k)}</div>${sp(k)}</div>`;
    return `<div class="cp-tiles">${tile('hand', 'Cash at hand', 'with the attendant · not yet banked')}${tile('bank', 'Cash at bank', 'banked, less bank spending')}${tile('avail', 'Available cash', 'at hand + at bank · as at ' + E(asAt))}</div>`;
  }
  function cashFlowHTML(CB) {
    const T = CB.T; const step = (l, v, cls, sub) => `<div class="cf-s ${cls}"><span>${l}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    return `<div class="cf"><div class="cf-row">${step('Cash in', '+' + S(T.cashIn), 'in', 'cash sales')}<i></i>${step('Paid from cash', '−' + S(T.handExp), 'out', 'till expenses')}<i></i>${step('Banked', S(T.banked), 'mv', (CB.rows.reduce((a, x) => a + x.deposits.length, 0)) + ' deposit(s)')}<i></i>${step('Bank spending', '−' + S(T.bankExp), 'out', 'salaries, bank dues…')}</div>
      ${T.otherIn || T.jHand || T.jBank ? `<p class="muted" style="margin:6px 0 0;font-size:12.5px">${T.otherIn ? 'Non-cash payments straight to the bank: ' + M(T.otherIn) + '. ' : ''}${T.jHand || T.jBank ? 'Opening balances / journal entries: hand ' + M(T.jHand) + ', bank ' + M(T.jBank) + '.' : ''}</p>` : ''}</div>`;
  }
  function cashPosHTML(CB, r) {
    const asAt = LC.niceDate(r.to);
    return `<section class="card cashpos"><div class="card-h"><div><h2>Cash position</h2><p>Money moves from at hand → bank. Available cash = at hand + at bank · ${E(r.label)}</p></div><a class="btn sm" href="#bank">Bank & cash</a></div>
      <div class="cp-grid"><div>${cashTiles(CB, asAt)}${cashFlowHTML(CB)}</div>
      <div class="cp-chart"><div class="legend">${[['hand', 'Cash at hand'], ['bank', 'Cash at bank'], ['avail', 'Available cash']].map(([k, l]) => `<span><i style="background:${CCOL()[k]}"></i>${l}</span>`).join('')}</div><div id="cCash"></div></div></div></section>`;
  }
  function cashPosChart(el, CB) {
    if (!el) return; const c = CCOL(); let rows = CB.rows;
    if (rows.length === 1) rows = [{ date: LC.addDays(rows[0].date, -1), hand: rows[0].handBf, bank: rows[0].bankBf, avail: rows[0].handBf + rows[0].bankBf }].concat(rows);
    Charts.area(el, { labels: rows.map((x) => shortDay(x.date)), tipLabels: rows.map((x) => LC.niceDate(x.date)), height: 210, fill: false, fmt: (v) => LC.money(v),
      series: [{ name: 'Available cash', color: c.avail, values: rows.map((x) => x.avail) }, { name: 'Cash at bank', color: c.bank, values: rows.map((x) => x.bank) }, { name: 'Cash at hand', color: c.hand, values: rows.map((x) => x.hand), dash: true }] });
  }

  /* ================= BANK & CASH (director and accountant) ================= */
  const BS = { cat: '', acct: '' };
  function bank() {
    const r = range(); const CB = LC.cashBook(D, r.from, r.to); const now = LC.cashNow(D); const t = LC.today();
    const deps = (D.deposits || []).slice().sort((a, b) => (a.ts < b.ts ? 1 : -1));
    const spend = LC.liveExp(D.expenses).filter((e) => (e.paid_from === '1015' || e.paid_from === '1010')).sort((a, b) => (a.date + a.ts < b.date + b.ts ? 1 : -1));
    const opening = (D.journals || []).filter((j) => j.status !== 'void' && j.kind === 'cashbal').sort((a, b) => (a.date < b.date ? 1 : -1));
    $('#page').innerHTML = `<section class="card cashpos"><div class="card-h"><div><h2>Where the money is now</h2><p>As at ${LC.niceDate(t)} · below: the period ${E(r.label)}</p></div><a class="btn sm" href="#reports" id="toLedger">Cash ledger report</a></div>
        <div class="cp-grid"><div>${cashTiles(LC.cashBook(D, r.from, t < r.to ? t : r.to), LC.niceDate(t < r.to ? t : r.to))}${cashFlowHTML(CB)}</div><div class="cp-chart"><div class="legend">${[['hand', 'Cash at hand'], ['bank', 'Cash at bank'], ['avail', 'Available cash']].map(([k, l]) => `<span><i style="background:${CCOL()[k]}"></i>${l}</span>`).join('')}</div><div id="cCash"></div></div></div></section>
      <section class="grid g2">
        <div class="card"><div class="card-h"><div><h2>Spend from the bank</h2><p>Salaries, bank monthly dues, suppliers paid by transfer or cheque. It comes off <b>cash at bank</b> (not the till).</p></div></div>
          <form id="bsForm" class="form-grid" novalidate>
            <div class="fld"><label for="bsD">Date</label><input id="bsD" type="date" value="${t}"></div>
            <div class="cascade" style="display:contents">${cascadeHTML('bs', BS)}</div>
            <div class="fld" style="grid-column:span 2"><label for="bsN">Details</label><input id="bsN" placeholder="e.g. November salaries, 4 staff · Stanbic monthly charge"></div>
            <div class="fld"><label for="bsF">For</label><select id="bsF">${facOpts('general')}</select></div>
            <div class="fld"><label for="bsA2">Amount (UGX)</label><input id="bsA2" type="number" min="0" step="1000"></div>
            <div class="fld"><label for="bsR">Cheque / transfer reference</label><input id="bsR" placeholder="optional"></div>
            <div class="fld"><label>Bank after this</label><b id="bsLeft" class="big-n">${M(now.bank)}</b></div>
            <button class="btn primary" type="submit">Save bank spending</button></form>
          <p class="muted" style="font-size:12.5px;margin:10px 0 0">Tip: on the Expenses page, any expense with <b>Paid from: ${E(LC.acctLabel('1015'))}</b> also comes off cash at bank.</p></div>
        <div class="card"><div class="card-h"><div><h2>Money banked</h2><p>Cash at hand taken to the bank. The attendant records it on the till; you can record it here too.</p></div></div>
          <form id="bdForm" class="form-grid" novalidate>
            <div class="fld"><label for="bdD">Day banked</label><input id="bdD" type="date" value="${t}" max="${t}"></div>
            <div class="fld"><label for="bdA">Amount (UGX)</label><input id="bdA" type="number" min="0" step="1000" placeholder="max ${N(now.hand)}"></div>
            <div class="fld"><label for="bdS">Deposit slip number</label><input id="bdS"></div>
            <button class="btn primary" type="submit">Save banking</button></form>
          <div class="card-h" style="margin:18px 0 8px"><div><h2>Starting balances and other money</h2><p>Use once to start: cash the attendant already held and the bank balance on the day you began. Also money the owner puts in.</p></div></div>
          <form id="boForm" class="form-grid" novalidate>
            <div class="fld"><label for="boD">Date</label><input id="boD" type="date" value="${t}"></div>
            <div class="fld"><label for="boW">Where</label><select id="boW"><option value="1015">Cash at bank</option><option value="1000">Cash at hand</option></select></div>
            <div class="fld"><label for="boS">What it is</label><select id="boS"><option value="3200">Starting balance</option><option value="3000">Owner put money in (capital)</option><option value="4900">Other income</option></select></div>
            <div class="fld"><label for="boA">Amount (UGX)</label><input id="boA" type="number" min="0" step="1000"></div>
            <button class="btn" type="submit">Save</button></form>
          ${opening.length ? `<div class="mini-list">${opening.map((j) => `<div><span>${shortDay(j.date)} · ${E(j.memo)}</span><b>${N(j.lines[0].dr)}</b></div>`).join('')}</div>` : ''}
          ${isDir() ? `<div class="fld" style="margin-top:16px;max-width:320px"><label for="bAt">Remind the attendant to bank at (UGX)</label><div style="display:flex;gap:8px"><input id="bAt" type="number" min="50000" step="50000" value="${LC.bankAt()}"><button class="btn sm" id="bAtSave">Save</button></div></div>` : ''}
        </div>
      </section>
      <section class="grid g2">
        <div class="card"><div class="card-h"><div><h2>Deposits</h2><p>${deps.filter((d) => d.status !== 'void').length} deposits · ${M(LC.sum(deps.filter((d) => d.status !== 'void'), 'amount'))} banked in total · click one to correct or cancel it</p></div></div>
          <div class="tbl-wrap"><table class="t"><thead><tr><th>Day</th><th>Deposit slip</th><th>By</th><th class="r">Amount</th><th>Status</th></tr></thead><tbody>${deps.map((d) => `<tr data-dep="${d.id}" class="clickable${d.status === 'void' ? ' voided' : ''}"><td>${shortDay(d.date)}</td><td>${E(d.slip || '—')}</td><td>${E(d.by || '')}</td><td class="r">${N(d.amount)}</td><td>${d.status === 'void' ? '<span class="tag bad">cancelled</span>' : d.edited_by ? '<span class="tag">corrected</span>' : '<span class="tag ok">ok</span>'}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Nothing banked yet.</td></tr>'}</tbody></table></div></div>
        <div class="card"><div class="card-h"><div><h2>Bank spending</h2><p>${M(LC.sum(spend, 'total'))} in total · correct them on the Expenses page</p></div><a class="btn sm" href="#expenses">Expenses</a></div>
          <div class="tbl-wrap"><table class="t"><thead><tr><th>Day</th><th>Account-expense type</th><th>Details</th><th>Ref</th><th class="r">Amount</th></tr></thead><tbody>${spend.slice(0, 60).map((e) => `<tr><td>${shortDay(e.date)}</td><td>${LC.expAcct(e)} · ${E((LC.acct(LC.expAcct(e)) || { name: e.item }).name)}</td><td>${E(e.note || '')}</td><td>${E(e.ref || '')}</td><td class="r">${N(e.total)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">No bank spending yet.</td></tr>'}</tbody></table></div></div>
      </section>`;
    cashPosChart($('#cCash'), CB);
    wireCascade('bs', BS);
    $('#toLedger').onclick = (e) => { e.preventDefault(); REP = 'ledger'; go('reports'); };
    const left = () => ($('#bsLeft').textContent = M(now.bank - (+$('#bsA2').value || 0))); $('#bsA2').oninput = left;
    $('#bsForm').onsubmit = async (e) => {
      e.preventDefault(); const acct = $('#bsA').value; const amt = Math.round(+$('#bsA2').value || 0);
      if (!acct) return toast('Choose the account-expense type.'); if (!(amt > 0)) return toast('Type the amount.');
      if (amt > now.bank && !confirm('This is more than the cash at bank (' + M(now.bank) + '). Save it anyway?')) return;
      await LC.addExpense({ date: $('#bsD').value || t, acct, qty: 1, unit: amt, fac: $('#bsF').value, note: $('#bsN').value.trim(), paid_from: '1015', ref: $('#bsR').value.trim() });
      Object.assign(BS, { cat: '', acct: '' }); toast('Bank spending saved · ' + M(amt)); render();
    };
    $('#bdForm').onsubmit = async (e) => {
      e.preventDefault(); const amt = Math.round(+$('#bdA').value || 0); const day = $('#bdD').value || t; const at = LC.cashNow(D, day).hand;
      if (!(amt > 0)) return toast('Type the amount banked.');
      if (amt > at && !confirm('That is more than the cash at hand on that day (' + M(at) + '). Save it anyway?')) return;
      await LC.recordDeposit({ amount: amt, slip: $('#bdS').value, date: day }); toast('Banked ' + M(amt)); render();
    };
    $('#boForm').onsubmit = async (e) => {
      e.preventDefault(); const amt = Math.round(+$('#boA').value || 0); if (!(amt > 0)) return toast('Type the amount.');
      const w = $('#boW').value, src = $('#boS').value; const memo = ($('#boS').selectedOptions[0].textContent) + ' · ' + (w === '1000' ? 'cash at hand' : 'cash at bank');
      await LC.saveJournal({ date: $('#boD').value || t, memo, fac: 'general', kind: 'cashbal', lines: [{ acct: w, dr: amt, cr: 0 }, { acct: src, dr: 0, cr: amt }] });
      toast('Saved · ' + memo + ' ' + M(amt)); render();
    };
    const sv = $('#bAtSave'); if (sv) sv.onclick = async () => { const v = Math.round(+$('#bAt').value || 0); if (v < 50000) return toast('Type at least 50,000.'); await LC.put([['settings', Object.assign({}, D.settings, { bank_at: v })]]); toast('The till now reminds the attendant at ' + M(v)); render(); };
    $$('#page tr[data-dep]').forEach((tr) => (tr.onclick = () => depModal(D.deposits.find((x) => x.id === tr.dataset.dep))));
  }
  function depModal(d) {
    const voided = d.status === 'void';
    modal(`<h3>${voided ? 'Cancelled deposit' : 'Correct this deposit'}</h3><p class="muted">Recorded by ${E(d.by)} on ${LC.niceDate(d.ts.slice(0, 10))} ${LC.time(d.ts)}. The old values are kept below.</p>
      <div class="form-grid" style="margin-top:12px"><div class="fld"><label for="dD">Day banked</label><input id="dD" type="date" value="${d.date}"></div>
      <div class="fld"><label for="dA">Amount</label><input id="dA" type="number" min="0" value="${d.amount}"></div><div class="fld"><label for="dS">Deposit slip</label><input id="dS" value="${E(d.slip || '')}"></div></div>
      ${historyHTML(d)}
      <div class="modal-acts"><button class="btn" data-x="close">Close</button>${voided ? '<button class="btn" data-x="restore">Bring it back</button>' : '<button class="btn bad" data-x="void">Cancel deposit</button><button class="btn primary" data-x="save">Save changes</button>'}</div>`);
    $$('#modalIn [data-x]').forEach((b) => (b.onclick = async () => {
      const x = b.dataset.x; if (x === 'close') return closeModal();
      if (x === 'void') { if (!confirm('Cancel this deposit? The money goes back to cash at hand.')) return; await LC.editRec('deposits', d, { status: 'void' }); }
      else if (x === 'restore') await LC.editRec('deposits', d, { status: 'ok' });
      else { const amt = Math.round(+$('#dA').value || 0); if (!(amt > 0)) return toast('Type the amount.'); await LC.editRec('deposits', d, { date: $('#dD').value || d.date, amount: amt, slip: $('#dS').value.trim() }); }
      closeModal(); toast('Deposit updated'); render();
    }));
  }

  /* ================= LA CADIE PHOTOS (kept small so the server stays fast) ================= */
  const PHOTO_MAX = 40, PHOTO_KB = 300;
  function shrinkPhoto(file) {
    return new Promise((res, rej) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url); let w = img.naturalWidth, h = img.naturalHeight; const max = 1600; const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
        const cv = document.createElement('canvas'); const ctx = cv.getContext('2d'); let q = 0.82, scale = 1, out = '';
        for (let i = 0; i < 12; i++) { cv.width = Math.round(w * scale); cv.height = Math.round(h * scale); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(img, 0, 0, cv.width, cv.height); out = cv.toDataURL('image/jpeg', q); if (out.length * 0.75 <= PHOTO_KB * 1024) break; if (q > 0.55) q -= 0.08; else scale *= 0.85; }
        res({ data: out, w: cv.width, h: cv.height, kb: Math.round((out.length * 0.75) / 1024) });
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error(file.name + ' is not a photo this browser can open.')); };
      img.src = url;
    });
  }
  const PTAGS = ['Turf', 'Basketball', 'Aerobics', 'Events & venue', 'Gardens', 'Other'];
  function photos() {
    const ph = D.photos || []; const kb = Math.round(LC.sum(ph, 'size') / 1024); const server = LC.mode === 'server';
    $('#page').innerHTML = `<section class="card"><div class="sub-h"><div><h2>La Cadie photos</h2><p class="muted" style="margin:2px 0 0">For functions, events and flyers. Each photo is shrunk to about ${PHOTO_KB} KB before it is saved, and the gallery keeps at most ${PHOTO_MAX}, so the server stays fast. The attendant can use them for flyers on the till.</p></div></div>
        <div class="ph-meter"><div><b>${ph.length}</b> of ${PHOTO_MAX} photos · ${(kb / 1024).toFixed(1)} MB used</div><div class="cc-bar"><i style="width:${Math.min(100, (ph.length / PHOTO_MAX) * 100)}%"></i></div></div>
        ${server ? `<form id="phForm" class="form-grid" style="margin-top:12px" novalidate>
          <div class="fld" style="grid-column:span 2"><label for="phF">Choose photos (you can pick several)</label><input id="phF" type="file" accept="image/*" multiple ${ph.length >= PHOTO_MAX ? 'disabled' : ''}></div>
          <div class="fld"><label for="phT">Group</label><select id="phT">${PTAGS.map((x) => `<option>${x}</option>`).join('')}</select></div>
          <div class="fld" style="grid-column:span 2"><label for="phC">Caption (optional)</label><input id="phC" maxlength="120" placeholder="e.g. Christmas bonanza 2026 on the turf"></div>
          <button class="btn primary" type="submit" ${ph.length >= PHOTO_MAX ? 'disabled' : ''}>Upload</button></form><p class="muted" id="phMsg" style="margin:8px 0 0"></p>` : '<p class="tag" style="margin-top:12px">Photos are kept on the La Cadie computer or the online system. This practice copy runs only in the browser, so it cannot store them.</p>'}
      </section>
      <section class="ph-grid">${ph.map((p) => `<figure class="ph"><img src="${E(p.url)}" alt="${E(p.caption || p.tag || 'La Cadie photo')}" loading="lazy"><figcaption><b>${E(p.caption || p.tag || 'Photo')}</b><span>${E(p.tag || '')} · ${Math.round(p.size / 1024)} KB · ${shortDay(p.ts.slice(0, 10))}</span></figcaption><div class="ph-acts"><a class="btn sm" href="${E(p.url)}" download="LaCadie-${E(p.id)}.jpg">Download</a><button class="btn sm bad" data-pdel="${p.id}">Delete</button></div></figure>`).join('') || '<div class="card muted">No photos yet.</div>'}</section>`;
    const f = $('#phForm'); if (!f) return;
    f.onsubmit = async (e) => {
      e.preventDefault(); const files = Array.from($('#phF').files || []); if (!files.length) return toast('Choose one or more photos.');
      const room = PHOTO_MAX - (D.photos || []).length; if (files.length > room) toast('Only ' + room + ' more photo(s) fit. The first ' + room + ' are saved.');
      let ok = 0; for (const file of files.slice(0, room)) {
        try { $('#phMsg').textContent = 'Shrinking and saving ' + file.name + '…'; const sm = await shrinkPhoto(file); await LC.photoAdd({ data: sm.data, w: sm.w, h: sm.h, caption: $('#phC').value.trim(), tag: $('#phT').value }); ok++; }
        catch (err) { toast(err.message); break; }
      }
      toast(ok + ' photo(s) saved'); photos();
    };
    $$('[data-pdel]').forEach((b) => (b.onclick = async () => { if (!confirm('Delete this photo for good?')) return; await LC.photoDel(b.dataset.pdel); toast('Photo deleted'); photos(); }));
  }

  /* ================= EXPENSES (v3: category → account-expense type → details → for) ================= */
  const isDir = () => LC.user && LC.user.role === 'director';
  const isAcc = () => LC.user && LC.user.role === 'accountant';
  const canEditExp = (e) => isDir() || (isAcc() && e.by === LC.user.name);
  const facName = (f) => (f === 'general' || !f ? 'Whole facility' : (LC.FAC[f] || {}).name || f);
  const facOpts = (v, all) => (all ? `<option value="all"${v === 'all' ? ' selected' : ''}>All facilities</option>` : '') + `<option value="general"${v === 'general' ? ' selected' : ''}>Whole facility</option>${LC.FACS.map((f) => `<option value="${f}"${v === f ? ' selected' : ''}>${LC.FAC[f].name}</option>`).join('')}`;
  const acctOpts = (v, filter) => LC.coa().map((g) => { const as = (g.accounts || []).filter((a) => !a.off && !a.auto && (!filter || filter(a, g))); return as.length ? `<optgroup label="${E(g.code + ' · ' + g.name)}">${as.map((a) => `<option value="${a.code}"${a.code === v ? ' selected' : ''}>${a.code} · ${E(a.name)}</option>`).join('')}</optgroup>` : ''; }).join('');
  const paidOpts = (v) => LC.PAID_FROM.map((c) => `<option value="${c}"${c === (v || '1000') ? ' selected' : ''}>${E(LC.acctLabel(c))}</option>`).join('');
  /* The cascade: pick a category, then only its account-expense types are offered. */
  function cascadeHTML(prefix, cur) {
    cur = cur || {}; const a = cur.acct ? LC.acct(cur.acct) : null; const g = cur.cat || (a ? a.group : '');
    const groups = LC.expenseGroups();
    const types = groups.filter((x) => !g || x.code === g).flatMap((x) => x.accounts.filter((y) => !y.auto && !y.off).map((y) => Object.assign({ group: x.code }, y)));
    return `<div class="fld"><label for="${prefix}C">1 · Expense category</label><select id="${prefix}C"><option value="">All categories…</option>${groups.map((x) => `<option value="${x.code}"${x.code === g ? ' selected' : ''}>${x.code} · ${E(x.name)}</option>`).join('')}</select></div>
      <div class="fld" style="grid-column:span 2"><label for="${prefix}A">2 · Account-expense type</label><select id="${prefix}A"><option value="">Choose…</option>${types.map((y) => `<option value="${y.code}"${y.code === cur.acct ? ' selected' : ''}>${y.code} · ${E(y.name)}${y.till ? ' (till)' : ''}</option>`).join('')}</select><small class="hint" id="${prefix}H">${a ? E(a.ex || '') : ''}</small></div>`;
  }
  function wireCascade(prefix, state) {
    const c = $('#' + prefix + 'C'), a = $('#' + prefix + 'A');
    c.onchange = () => { state.cat = c.value; state.acct = ''; const host = c.closest('.cascade'); host.innerHTML = cascadeHTML(prefix, state); wireCascade(prefix, state); };
    a.onchange = () => { state.acct = a.value; const ac = LC.acct(a.value); if (ac) { state.cat = ac.group; $('#' + prefix + 'C').value = ac.group; } $('#' + prefix + 'H').textContent = ac ? ac.ex || '' : ''; };
  }
  const XS = { cat: '', acct: '' };
  function expenses() {
    const r = range(); const list = D.expenses.filter((e) => inR(e, r.from, r.to)).sort((a, b) => (a.ts < b.ts ? 1 : -1)); const live = LC.liveExp(list); const K = agg(r.from, r.to);
    const byG = LC.group(live, (e) => (LC.expGroup(e) || { code: '9990' }).code);
    $('#page').innerHTML = `<section class="card"><div class="sub-h"><div><h2>General expense entry</h2><p class="muted" style="margin:2px 0 0">Category → account-expense type → details → for which facility. The till attendant only sees the ${LC.tillAccounts().length} types marked for the till.</p></div>${isDir() ? '<a class="btn sm" href="#setup">Accounting setup</a>' : ''}</div>
      <form id="xForm" class="form-grid" style="margin-top:12px" novalidate>
      <div class="fld"><label for="xD">Date</label><input id="xD" type="date" value="${LC.today()}"></div>
      <div class="cascade" style="display:contents">${cascadeHTML('x', XS)}</div>
      <div class="fld" style="grid-column:span 2"><label for="xN">3 · Details</label><input id="xN" placeholder="What exactly: e.g. 20 toilet papers, KCB receipt 0045"></div>
      <div class="fld"><label for="xF">4 · For</label><select id="xF">${facOpts('general')}</select></div>
      <div class="fld"><label for="xQ">Quantity</label><input id="xQ" type="number" min="0" step="any" value="1"></div><div class="fld"><label for="xU">Cost of one (UGX)</label><input id="xU" type="number" min="0"></div>
      <div class="fld"><label for="xP">Paid from</label><select id="xP">${paidOpts('1016')}</select></div>
      <div class="fld"><label for="xR">Receipt / reference</label><input id="xR" placeholder="optional"></div>
      <div class="fld"><label>Total</label><b id="xT" style="font-size:18px;padding:8px 0">UGX 0</b></div><button class="btn primary" type="submit">Save expense</button></form></section>
      <section class="statline">${mini('Expenses', M(K.exp), live.length + ' entries · ' + r.label)}${mini('Share of money in', pct(K.exp, K.rev), M(K.rev) + ' in')}${mini('Net profit after expenses', M(K.net), pct(K.net, K.rev) + ' margin')}${mini('Corrected or cancelled', list.filter((e) => e.edited_by).length, list.filter((e) => e.status === 'void').length + ' cancelled')}</section>
      <section class="grid g12"><div>
        <div class="card"><div class="card-h"><div><h2>By category</h2><p>Till entries are filed under their category automatically</p></div></div><div id="xCat"></div>
          <div class="cat-list">${LC.expenseGroups().map((g) => { const es = byG[g.code] || []; const byA = LC.group(es, (e) => LC.expAcct(e)); return `<details${es.length ? ' open' : ''}><summary><b>${g.code} · ${E(g.name)}</b><span>${M(LC.sum(es, 'total'))}</span></summary>${Object.keys(byA).sort().map((c) => `<div class="cat-row"><span>${c} · ${E((LC.acct(c) || { name: c }).name)}</span><span>${N(LC.sum(byA[c], 'total'))}</span></div>`).join('') || '<div class="cat-row muted">No entries</div>'}</details>`; }).join('')}</div></div>
        <div class="card" style="margin-top:16px"><div class="card-h"><div><h2>By facility</h2></div></div><div id="xFac"></div></div></div>
      <div class="card"><div class="card-h"><div><h2>Expense list</h2><p>${E(r.label)} · click a row to see it${isDir() ? ', correct it or cancel it' : ''}</p></div><button class="btn sm" id="xCsv">Excel (CSV)</button></div><div class="tbl-wrap"><table class="t"><thead><tr><th>Date</th><th>Code</th><th>Account-expense type</th><th>Category</th><th class="r">Qty × cost</th><th class="r">Total</th><th>For</th><th>Paid from</th><th>By</th><th></th></tr></thead><tbody>${list.map((e) => { const c = LC.expAcct(e); return `<tr class="click${e.status === 'void' ? ' voided' : ''}" data-x="${e.id}"><td style="white-space:nowrap">${shortDay(e.date)}</td><td><b>${c}</b></td><td><b>${E((LC.acct(c) || { name: e.item }).name)}</b>${e.note ? `<small>${E(e.note)}</small>` : ''}</td><td><small style="font-size:12px;color:var(--ink2)">${E(LC.expGroupName(e))}</small></td><td class="r">${e.qty} × ${N(e.unit)}</td><td class="r">${N(e.total)}</td><td>${E(facName(e.fac))}</td><td><small style="font-size:12px;color:var(--ink2)">${E((LC.acct(e.paid_from || '1000') || { name: '' }).name)}</small></td><td>${E(e.by)}</td><td>${e.status === 'void' ? '<span class="tag bad">Cancelled</span>' : e.edited_by ? '<span class="tag">Corrected</span>' : ''}</td></tr>`; }).join('') || '<tr><td colspan="10" class="empty">No expenses in this period.</td></tr>'}</tbody>${live.length ? `<tfoot><tr><td colspan="5">Total (cancelled not counted)</td><td class="r">${N(K.exp)}</td><td colspan="4"></td></tr></tfoot>` : ''}</table></div></div></section>`;
    wireCascade('x', XS);
    const calc = () => ($('#xT').textContent = M((+$('#xQ').value || 0) * (+$('#xU').value || 0)));
    $('#xQ').oninput = $('#xU').oninput = calc;
    $('#xForm').onsubmit = async (e) => { e.preventDefault(); const acct = $('#xA').value; if (!acct) return toast('Choose the account-expense type.'); if (!(+$('#xU').value) || !(+$('#xQ').value)) return toast('Enter the quantity and the cost.'); await LC.addExpense({ date: $('#xD').value, acct, qty: $('#xQ').value, unit: $('#xU').value, fac: $('#xF').value, note: $('#xN').value.trim(), paid_from: $('#xP').value, ref: $('#xR').value.trim() }); XS.cat = ''; XS.acct = ''; toast('Expense saved under ' + LC.acctLabel(acct)); render(); };
    $$('#page tr[data-x]').forEach((tr) => (tr.onclick = () => expModal(D.expenses.find((x) => x.id === tr.dataset.x))));
    $('#xCsv').onclick = () => csv('la-cadie-expenses.csv', [['Date', 'Code', 'Account-expense type', 'Category', 'Details', 'Quantity', 'Cost of one', 'Total', 'For', 'Paid from', 'Reference', 'By', 'Status']].concat(list.map((e) => { const c = LC.expAcct(e); return [e.date, c, (LC.acct(c) || { name: e.item }).name, LC.expGroupName(e), e.note || '', e.qty, e.unit, e.total, facName(e.fac), LC.acctLabel(e.paid_from || '1000'), e.ref || '', e.by, e.status === 'void' ? 'cancelled' : e.edited_by ? 'corrected' : 'ok']; })));
    Charts.hbars($('#xCat'), LC.expenseGroups().map((g) => ({ label: g.name, value: LC.sum(byG[g.code] || [], 'total'), color: cssVar('--warn-hi'), sub: (byG[g.code] || []).length + ' entries' })).concat(byG['9990'] ? [{ label: 'Not yet classified', value: LC.sum(byG['9990'], 'total'), color: cssVar('--bad') }] : []), { fmt: S });
    const byF = LC.group(live, 'fac');
    Charts.hbars($('#xFac'), ['general'].concat(LC.FACS).map((f) => ({ label: facName(f), value: LC.sum(byF[f] || [], 'total'), color: f === 'general' ? cssVar('--minus') : fc(f) })), { fmt: S });
  }
  function expModal(e) {
    const edit = canEditExp(e); const voided = e.status === 'void'; const st = { acct: LC.expAcct(e), cat: '' };
    modal(`<h3>${voided ? 'Cancelled expense' : edit ? 'Correct this expense' : 'Expense'}</h3><p class="muted">Entered by ${E(e.by)} on ${LC.niceDate(e.ts.slice(0, 10))} ${LC.time(e.ts)}. Category: <b>${E(LC.expGroupName(e))}</b>.${edit ? ' The old values are kept below.' : ' Only the director can change it.'}</p>
      <div class="form-grid" style="margin-top:12px"><div class="fld"><label for="eD">Date</label><input id="eD" type="date" value="${e.date}"${edit ? '' : ' disabled'}></div>
      <div class="cascade" style="display:contents">${cascadeHTML('e', st)}</div>
      <div class="fld" style="grid-column:1/-1"><label for="eN">Details</label><input id="eN" value="${E(e.note || '')}"></div>
      <div class="fld"><label for="eQ">Quantity</label><input id="eQ" type="number" min="0" step="any" value="${e.qty}"></div><div class="fld"><label for="eU">Cost of one</label><input id="eU" type="number" min="0" value="${e.unit}"></div>
      <div class="fld"><label for="eF">For</label><select id="eF">${facOpts(e.fac)}</select></div><div class="fld"><label for="eP">Paid from</label><select id="eP">${paidOpts(e.paid_from)}</select></div>
      <div class="fld"><label for="eR">Reference</label><input id="eR" value="${E(e.ref || '')}"></div><div class="fld"><label>New total</label><b id="eT" style="font-size:18px">${M(e.total)}</b></div></div>
      ${historyHTML(e)}
      ${!edit ? '' : voided ? `<p class="tag bad" style="margin-top:12px">Cancelled${e.void_reason ? ': ' + E(e.void_reason) : ''}</p>` : `<div class="fld" style="margin-top:12px"><label for="eX">Cancel it (wrong entry)? Give the reason</label><input id="eX" placeholder="e.g. entered twice"></div>`}
      <div class="modal-acts"><button class="btn" data-x="close">Close</button>${edit ? (voided ? '<button class="btn" data-x="restore">Bring it back</button>' : '<button class="btn bad" data-x="void">Cancel expense</button>') + '<button class="btn primary" data-x="save">Save changes</button>' : ''}</div>`);
    wireCascade('e', st);
    if (!edit) $$('#modalIn input, #modalIn select').forEach((x) => (x.disabled = true));
    const calc = () => ($('#eT').textContent = M((+$('#eQ').value || 0) * (+$('#eU').value || 0)));
    $('#eQ').oninput = $('#eU').oninput = calc;
    $$('#modalIn [data-x]').forEach((b) => (b.onclick = async () => {
      const x = b.dataset.x; if (x === 'close') return closeModal();
      const ch = { date: $('#eD').value || e.date, acct: $('#eA').value || st.acct, qty: +$('#eQ').value || 0, unit: +$('#eU').value || 0, fac: $('#eF').value, note: $('#eN').value.trim(), paid_from: $('#eP').value, ref: $('#eR').value.trim() };
      try {
        if (x === 'void') { const why = $('#eX').value.trim(); if (!why) return toast('Give the reason for cancelling.'); await LC.editExpense(e, Object.assign(ch, { status: 'void', void_reason: why })); toast('Expense cancelled. It no longer counts.'); }
        else if (x === 'restore') { await LC.editExpense(e, Object.assign(ch, { restore: true, void_reason: '' })); toast('Expense brought back'); }
        else { if (!ch.acct) return toast('Choose the account-expense type.'); if (!(ch.qty > 0) || !(ch.unit > 0)) return toast('Enter the quantity and the cost.'); await LC.editExpense(e, ch); toast('Expense corrected · ' + LC.acctLabel(ch.acct)); }
      } catch (err) { return toast(err.message); }
      closeModal(); render();
    }));
  }
  function historyHTML(r) {
    if (!(r.history || []).length) return '';
    const skip = { at: 1, by: 1 };
    return `<h4 style="margin:14px 0 6px">History of changes</h4><div class="dl">${r.history.slice().reverse().map((h) => `<div><b>${shortDay(String(h.at).slice(0, 10))}</b><span>${E(h.by)} changed: ${Object.keys(h).filter((k) => !skip[k]).map((k) => E(k) + ' was ' + E(h[k] == null || h[k] === '' ? '—' : typeof h[k] === 'number' ? N(h[k]) : h[k])).join(' · ')}</span><span>${LC.time(h.at)}</span></div>`).join('')}</div>`;
  }

  /* ================= DIRECTOR: CORRECT A TILL ENTRY ================= */
  function saleEditHTML(s) {
    return `<details class="editbox"${s._open ? ' open' : ''}><summary>Correct this entry (director)</summary><div class="form-grid" style="margin-top:10px">
      <div class="fld"><label for="sD">Date</label><input id="sD" type="date" value="${s.date}"></div><div class="fld"><label for="sT">Time</label><input id="sT" type="time" value="${LC.time(s.ts)}"></div>
      <div class="fld"><label for="sNm">Customer name</label><input id="sNm" value="${E(s.name)}"></div><div class="fld"><label for="sPh">Phone</label><input id="sPh" value="${E(s.phone || '')}"></div>
      <div class="fld"><label for="sFa">Facility</label><select id="sFa">${LC.FACS.map((f) => `<option value="${f}"${s.fac === f ? ' selected' : ''}>${LC.FAC[f].name}</option>`).join('')}</select></div>
      <div class="fld" style="grid-column:span 2"><label for="sLb">Item</label><input id="sLb" value="${E(s.label)}"></div>
      <div class="fld"><label for="sHd">People</label><input id="sHd" type="number" min="1" value="${s.heads || 1}"></div>
      <div class="fld"><label for="sLi">Normal price</label><input id="sLi" type="number" min="0" value="${s.list || s.amount || 0}"></div>
      <div class="fld"><label for="sAm">Amount paid</label><input id="sAm" type="number" min="0" value="${s.amount || 0}"></div>
      <div class="fld"><label for="sCo">Cost price</label><input id="sCo" type="number" min="0" value="${s.cost || 0}"></div>
      ${s.kind !== 'balance' && s.kind !== 'invoice' && s.kind !== 'visit' ? `<div class="fld"><label for="sDu">Customer must pay in total (balance owed = this − paid)</label><input id="sDu" type="number" min="0" value="${s.due != null ? s.due : s.amount || 0}"></div>` : ''}
      <div class="fld"><label for="sPy">Paid by</label><select id="sPy">${Object.keys(LC.PAY).map((k) => `<option value="${k}"${s.pay === k ? ' selected' : ''}>${LC.PAY[k]}</option>`).join('')}<option value="-"${s.pay === '-' ? ' selected' : ''}>Not paid (member check-in)</option></select></div>
      <div class="fld" style="grid-column:1/-1"><label for="sNo">Notes</label><input id="sNo" value="${E(s.note || '')}"></div></div>
      <div class="modal-acts" style="justify-content:flex-start"><button class="btn primary" data-x="sedit">Save the correction</button></div></details>`;
  }
  async function saveSaleEdit(s) {
    const date = $('#sD').value || s.date, time = $('#sT').value || LC.time(s.ts);
    const moved = date !== s.date || time !== LC.time(s.ts);
    const ch = { name: $('#sNm').value.trim() || s.name, phone: $('#sPh').value.trim(), fac: $('#sFa').value, label: $('#sLb').value.trim() || s.label, heads: Math.max(1, +$('#sHd').value || 1), list: +$('#sLi').value || 0, amount: +$('#sAm').value || 0, cost: +$('#sCo').value || 0, pay: $('#sPy').value, note: $('#sNo').value.trim() };
    const du = $('#sDu'); if (du) { const v = Math.max(0, +du.value || 0); if (v > ch.amount) { ch.due = v; ch.list = Math.max(ch.list, v); } else if (s.due != null) ch.due = v; }
    ch.discount = Math.max(0, ch.list - (ch.due != null ? ch.due : s.due != null && !du ? s.due : ch.amount));
    if (moved) { ch.date = date; ch.ts = date + 'T' + time + ':00'; ch.hour = +time.slice(0, 2); }
    const diff = {}; Object.keys(ch).forEach((k) => { if (String(ch[k]) !== String(s[k] == null ? '' : s[k])) diff[k] = ch[k]; });
    if (!Object.keys(diff).length) return toast('Nothing was changed.');
    const extra = []; if (s.member_id && s.kind !== 'visit' && diff.amount != null) { const m = D.memberships.find((y) => y.id === s.member_id); if (m) extra.push(['memberships', Object.assign({}, m, { amount: (m.amount || 0) - (s.amount || 0) + ch.amount })]); }
    await LC.editRec('sales', s, diff, extra); toast('Entry corrected. The old values are kept in its history.');
  }
  function memberModal(m) {
    const dir = isDir();
    modal(`<h3>${E(m.name)} · ${E(m.label)}</h3><p class="muted">${E(LC.FAC[m.fac].name)} · paid ${LC.niceDate(m.ts.slice(0, 10))} by ${E(m.by || '')}${(m.topups || []).length ? ' · topped up ' + m.topups.length + '×' : ''}</p>
      <div class="form-grid" style="margin-top:12px"><div class="fld"><label for="mNm">Name</label><input id="mNm" value="${E(m.name)}"></div><div class="fld"><label for="mPh">Phone</label><input id="mPh" value="${E(m.phone || '')}"></div>
      <div class="fld" style="grid-column:span 2"><label for="mLb">Plan</label><input id="mLb" value="${E(m.label)}"></div>
      <div class="fld"><label for="mFr">First day (the day they really started)</label><input id="mFr" type="date" value="${m.from}"></div><div class="fld"><label for="mTo">Last day</label><input id="mTo" type="date" value="${m.to}"></div>
      <p class="hint" style="grid-column:1/-1" id="mLen"></p>
      ${m.sessions != null ? `<div class="fld"><label for="mSe">Sessions bought</label><input id="mSe" type="number" min="0" value="${m.sessions}"></div><div class="fld"><label for="mUs">Sessions used</label><input id="mUs" type="number" min="0" value="${m.used || 0}"></div>` : ''}
      <div class="fld"><label for="mHd">People</label><input id="mHd" type="number" min="1" value="${m.heads || 1}"></div><div class="fld"><label for="mAm">Amount paid</label><input id="mAm" type="number" min="0" value="${m.amount || 0}"></div>
      <div class="fld"><label for="mSt">Status</label><select id="mSt">${[['active', 'Active'], ['used', 'Used up'], ['expired', 'Expired'], ['void', 'Cancelled']].map(([k, l]) => `<option value="${k}"${m.status === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div></div>
      ${historyHTML(m)}<div class="modal-acts"><button class="btn" data-x="close">Close</button>${dir ? '<button class="btn primary" data-x="save">Save changes</button>' : ''}</div>`);
    if (!dir) $$('#modalIn input, #modalIn select').forEach((x) => (x.disabled = true));
    // moving the first day moves the last day with it, so the member keeps the days paid for (31 days a period)
    const len = () => { const f = $('#mFr').value, t = $('#mTo').value; if (!f || !t) return; const d = LC.dayDiff(f, t) + 1; const left = LC.dayDiff(LC.today(), t); $('#mLen').innerHTML = d + ' days in all · ' + (left >= 0 ? '<b>' + left + ' days left</b> from today' : 'ended') + (d % 31 && !m.sessions ? ' · <a href="#" id="mFix">set the last day to ' + LC.niceDate(LC.addDays(f, Math.max(1, Math.round(d / 31)) * 31 - 1)) + '</a>' : ''); const fx = $('#mFix'); if (fx) fx.onclick = (e) => { e.preventDefault(); $('#mTo').value = LC.addDays(f, Math.max(1, Math.round(d / 31)) * 31 - 1); len(); }; };
    let lastFrom = m.from; $('#mFr').onchange = () => { const f = $('#mFr').value; if (f && lastFrom) { $('#mTo').value = LC.addDays($('#mTo').value || m.to, LC.dayDiff(lastFrom, f)); lastFrom = f; } len(); };
    $('#mTo').onchange = len; len();
    $('#modalIn [data-x="close"]').onclick = closeModal;
    const sv = $('#modalIn [data-x="save"]'); if (sv) sv.onclick = async () => {
      const ch = { name: $('#mNm').value.trim() || m.name, phone: $('#mPh').value.trim(), label: $('#mLb').value.trim() || m.label, from: $('#mFr').value || m.from, to: $('#mTo').value || m.to, heads: Math.max(1, +$('#mHd').value || 1), amount: +$('#mAm').value || 0, status: $('#mSt').value };
      if (ch.status === 'expired' && ch.to >= LC.today() && m.status === 'expired') ch.status = 'active'; // a corrected last day brings it back
      if (m.sessions != null) { ch.sessions = +$('#mSe').value || 0; ch.used = Math.min(ch.sessions, +$('#mUs').value || 0); }
      if (ch.to < ch.from) return toast('The last day is before the first day.');
      const diff = {}; Object.keys(ch).forEach((k) => { if (String(ch[k]) !== String(m[k] == null ? '' : m[k])) diff[k] = ch[k]; });
      if (!Object.keys(diff).length) return toast('Nothing was changed.');
      await LC.editRec('memberships', m, diff); toast('Membership corrected'); closeModal(); render();
    };
  }

  /* ================= BOOKINGS ================= */
  const BF = { when: 'upcoming', fac: '', status: '', paid: '', q: '' };
  function bookings() {
    const t = LC.today();
    const rows = () => { const q = BF.q.toLowerCase(); return D.bookings.filter((b) => (BF.when === 'upcoming' ? b.date >= t : BF.when === 'today' ? b.date === t : BF.when === 'past' ? b.date < t : true) && (!BF.fac || b.fac === BF.fac) && (!BF.status || b.status === BF.status) && (!BF.paid || (BF.paid === 'yes' ? b.paid : !b.paid)) && (!q || [b.name, b.phone, b.event, b.label, b.note].join(' ').toLowerCase().includes(q))).sort((a, b) => (a.date + a.time < b.date + b.time ? (BF.when === 'past' ? 1 : -1) : (BF.when === 'past' ? -1 : 1))); };
    const up = D.bookings.filter((b) => b.date >= t && b.status === 'booked');
    $('#page').innerHTML = `<section class="statline">${mini('Booked ahead', up.length, M(LC.sum(up, 'amount')))}${mini('Football Turf slots', up.filter((b) => b.fac === 'turf').length, 'from today')}${mini('Events & Venue Hire', up.filter((b) => b.fac === 'venue').length, M(LC.sum(up.filter((b) => b.fac === 'venue'), 'amount')))}${mini('Still to collect', up.filter((b) => !b.paid).length + ' bookings', M(LC.sum(up.filter((b) => !b.paid), 'amount')))}</section>
      <section class="card"><div class="sub-h"><h2>Bookings</h2><div class="tools"><button class="btn lime" id="bNew"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>New booking</button><button class="btn sm" id="bCsv">Excel (CSV)</button></div></div>
      <div class="tools" style="margin-top:12px"><input class="inp" id="bq" placeholder="Search name, phone, event…" value="${E(BF.q)}">${sel('bW', BF.when, [['upcoming', 'From today'], ['today', 'Today'], ['past', 'Past'], ['all', 'All dates']])}${sel('bFa', BF.fac, [['', 'Turf and venue'], ['turf', 'Football Turf'], ['venue', 'Events & Venue Hire']])}${sel('bSt', BF.status, [['', 'Any status'], ['booked', 'Booked'], ['started', 'Played / held'], ['cancelled', 'Cancelled'], ['noshow', 'Did not come']])}${sel('bPd', BF.paid, [['', 'Paid or not'], ['yes', 'Paid'], ['no', 'Not paid']])}</div>
      <div class="tbl-wrap" style="margin-top:12px" id="bTbl"></div></section>`;
    const draw = () => { const list = rows(); $('#bTbl').innerHTML = `<table class="t"><thead><tr><th>Date</th><th>Time</th><th>Facility</th><th>Name</th><th>What</th><th class="r">Guests</th><th class="r">Amount</th><th>Paid</th><th>Status</th><th>By</th></tr></thead><tbody>${list.map((b) => `<tr class="click" data-b="${b.id}"><td style="white-space:nowrap">${shortDay(b.date)}</td><td>${b.time}</td><td><span class="tag"><i style="background:${fc(b.fac)}"></i>${LC.FAC[b.fac].name}</span></td><td><b>${E(b.name)}</b><small>${E(b.phone || '')}</small></td><td>${E(b.fac === 'venue' ? (b.event || '') + ' · ' + (LC.VENUES[b.venue] || '') : b.fac === 'turf' ? (b.band === 'evening' ? 'Evening' : 'Day time') + ' · ' + LC.durLabel(b.mins) : b.label || '')}${b.src === 'app' ? ' <span class="tag mem">app</span>' : ''}</td><td class="r">${b.fac === 'venue' ? b.people || '' : ''}</td><td class="r">${N(b.amount)}</td><td>${b.paid ? (bOwe(b) ? `<span class="tag bad">Owes ${N(bOwe(b))}</span>` : '<span class="tag ok">Paid</span>') : b.hold ? '<span class="tag ok">Paid · wallet</span>' : '<span class="tag pend">To pay</span>'}${b.custom ? ' <span class="tag pend">Custom</span>' : ''}</td><td>${{ booked: 'Booked', started: 'Played / held', cancelled: '<span class="tag bad">Cancelled</span>', noshow: 'Did not come' }[b.status] || E(b.status)}${b.edited_by ? '<small>corrected</small>' : ''}</td><td>${E(b.by || '')}</td></tr>`).join('') || '<tr><td colspan="10" class="empty">No bookings match.</td></tr>'}</tbody>${list.length ? `<tfoot><tr><td colspan="6">${list.length} bookings</td><td class="r">${N(LC.sum(list, 'amount'))}</td><td colspan="3"></td></tr></tfoot>` : ''}</table>`; $$('#bTbl tr[data-b]').forEach((tr) => (tr.onclick = () => bookingModal(D.bookings.find((x) => x.id === tr.dataset.b)))); };
    $('#bq').oninput = (e) => { BF.q = e.target.value; draw(); };
    [['bW', 'when'], ['bFa', 'fac'], ['bSt', 'status'], ['bPd', 'paid']].forEach(([id, k]) => ($('#' + id).onchange = (e) => { BF[k] = e.target.value; draw(); }));
    $('#bNew').onclick = newBookingModal;
    $('#bCsv').onclick = () => csv('la-cadie-bookings.csv', [['Date', 'Time', 'Facility', 'Name', 'Phone', 'What', 'Guests', 'Amount', 'Paid', 'Status', 'By']].concat(rows().map((b) => [b.date, b.time, LC.FAC[b.fac].name, b.name, b.phone, b.fac === 'venue' ? b.label : LC.durLabel(b.mins), b.people || '', b.amount, b.paid ? 'yes' : 'no', b.status, b.by])));
    draw();
  }
  const bOwe = (b) => { const d = b.sale_id && LC.debts().find((x) => x.ref === b.sale_id); return d ? d.open : 0; };
  function bookingModal(b) {
    const dir = isDir(); const v = b.fac === 'venue';
    modal(`<h3>${E(b.name)} · ${E(LC.FAC[b.fac].name)}</h3><p class="muted">${E(b.label || '')} · booked by ${E(b.by || '')} on ${LC.niceDate(String(b.ts).slice(0, 10))}</p>
      <div class="form-grid" style="margin-top:12px"><div class="fld"><label for="bD">Date</label><input id="bD" type="date" value="${b.date}"></div><div class="fld"><label for="bT">Start time</label><input id="bT" type="time" value="${b.time}"></div>
      <div class="fld"><label for="bM">Duration (minutes)</label><input id="bM" type="number" min="15" step="15" value="${b.mins}"></div>
      <div class="fld"><label for="bNm">Name</label><input id="bNm" value="${E(b.name)}"></div><div class="fld"><label for="bPh">Phone</label><input id="bPh" value="${E(b.phone || '')}"></div>
      ${v ? `<div class="fld"><label for="bEv">Event</label><select id="bEv">${LC.EVENTS.map((x) => `<option${x === b.event ? ' selected' : ''}>${E(x)}</option>`).join('')}</select></div><div class="fld"><label for="bVe">Where</label><select id="bVe">${Object.keys(LC.VENUES).map((k) => `<option value="${k}"${k === b.venue ? ' selected' : ''}>${LC.VENUES[k]}</option>`).join('')}</select></div><div class="fld"><label for="bPp">Guests</label><input id="bPp" type="number" min="0" value="${b.people || 0}"></div>` : ''}
      <div class="fld"><label for="bAm">Amount</label><input id="bAm" type="number" min="0" value="${b.amount}"></div>
      <div class="fld"><label for="bSt2">Status</label><select id="bSt2">${[['booked', 'Booked'], ['started', 'Played / held'], ['cancelled', 'Cancelled'], ['noshow', 'Did not come']].map(([k, l]) => `<option value="${k}"${b.status === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="fld" style="grid-column:1/-1"><label for="bNo">Notes</label><input id="bNo" value="${E(b.note || '')}"></div></div>
      ${historyHTML(b)}
      ${b.hold && !b.paid && b.status !== 'cancelled' ? `<div class="paybox"><b>Paid from the client's wallet in the app: ${M(b.amount)} is held.</b><span class="muted">It becomes a sale when the client checks in at the till or the desk. Cancelling the booking gives the money back to the wallet.</span></div>` : ''}
      ${!b.paid && !b.hold && b.status !== 'cancelled' ? `<div class="paybox"><b>Not paid yet: ${M(b.amount)}</b><div class="tools">${sel('bPay', 'cash', Object.entries(LC.PAY))}<button class="btn good" data-x="pay">Record the payment</button></div></div>` : ''}
      <div class="modal-acts"><button class="btn" data-x="close">Close</button>${dir ? '<button class="btn primary" data-x="save">Save changes</button>' : ''}</div>`);
    if (!dir) $$('#modalIn .form-grid input, #modalIn .form-grid select').forEach((x) => (x.disabled = true));
    $$('#modalIn [data-x]').forEach((btn) => (btn.onclick = async () => {
      const x = btn.dataset.x; if (x === 'close') return closeModal();
      if (x === 'pay') { const now = new Date(); const sid = 's' + LC.uid(); const sale = { id: sid, no: LC.ymd(now).slice(2).replace(/-/g, '') + '-D' + String(Math.floor(Math.random() * 900) + 100), ts: LC.iso(now), date: LC.ymd(now), hour: now.getHours(), fac: b.fac, kind: v ? 'venue' : 'turf', label: b.label || ((b.band === 'evening' ? 'Evening' : 'Day time') + ' · ' + LC.durLabel(b.mins)), cust_id: b.cust_id, name: b.name, phone: b.phone, ctype: b.ctype, heads: v ? b.people || 1 : 1, band: b.band, mins: b.mins, venue: b.venue || null, event: b.event || null, list: b.list || b.amount, amount: b.amount, cost: b.cost || 0, discount: Math.max(0, (b.list || b.amount) - b.amount), status: 'ok', pay: $('#bPay').value, by: LC.user.name, booking_id: b.id, note: 'Booking for ' + LC.niceDate(b.date) + ' ' + b.time + ' paid at the office' }; await LC.put([['sales', sale], ['bookings', Object.assign({}, b, { paid: true, sale_id: sid })]]); toast('Payment recorded · ' + M(b.amount)); closeModal(); render(); return; }
      const ch = { date: $('#bD').value || b.date, time: $('#bT').value || b.time, mins: Math.max(15, +$('#bM').value || b.mins), name: $('#bNm').value.trim() || b.name, phone: $('#bPh').value.trim(), amount: +$('#bAm').value || 0, status: $('#bSt2').value, note: $('#bNo').value.trim() };
      if (v) { ch.event = $('#bEv').value; ch.venue = $('#bVe').value; ch.people = +$('#bPp').value || 0; ch.label = ch.event + ' · ' + LC.VENUES[ch.venue] + ' · ' + (LC.VLEN[b.vlen] || ''); }
      if (b.fac === 'turf') ch.band = LC.bandFor(ch.time);
      const diff = {}; Object.keys(ch).forEach((k) => { if (String(ch[k]) !== String(b[k] == null ? '' : b[k])) diff[k] = ch[k]; });
      if (!Object.keys(diff).length) return toast('Nothing was changed.');
      await LC.editRec('bookings', b, diff); toast('Booking corrected'); closeModal(); render();
    }));
  }
  function newBookingModal() {
    const st = { fac: 'turf', mins: 60, vlen: 'full', hours: 3 };
    const draw = () => {
      const tu = st.fac === 'turf';
      modal(`<h3>New booking</h3><div class="form-grid" style="margin-top:12px">
        <div class="fld"><label for="nFa">Facility</label><select id="nFa"><option value="turf"${tu ? ' selected' : ''}>Football Turf</option><option value="venue"${!tu ? ' selected' : ''}>Events & Venue Hire</option></select></div>
        <div class="fld"><label for="nD">Date</label><input id="nD" type="date" value="${st.date || LC.addDays(LC.today(), 1)}" min="${LC.today()}"></div><div class="fld"><label for="nT">Start time</label><input id="nT" type="time" value="${st.time || '18:00'}"></div>
        ${tu ? `<div class="fld"><label for="nM">How long</label><select id="nM">${[60, 90, 120].map((m) => `<option value="${m}"${st.mins === m ? ' selected' : ''}>${LC.durLabel(m)}</option>`).join('')}</select></div>` : `<div class="fld"><label for="nEv">Event</label><select id="nEv">${LC.EVENTS.map((x) => `<option>${E(x)}</option>`).join('')}</select></div><div class="fld"><label for="nVe">Where</label><select id="nVe">${Object.keys(LC.VENUES).map((k) => `<option value="${k}">${LC.VENUES[k]}</option>`).join('')}</select></div><div class="fld"><label for="nVl">How long</label><select id="nVl">${Object.keys(LC.VLEN).map((k) => `<option value="${k}"${st.vlen === k ? ' selected' : ''}>${LC.VLEN[k]}</option>`).join('')}</select></div><div class="fld"><label for="nHr">Hours (if by the hour)</label><input id="nHr" type="number" min="1" value="${st.hours}"></div><div class="fld"><label for="nPp">Guests</label><input id="nPp" type="number" min="1" value="50"></div>`}
        <div class="fld"><label for="nNm">Name</label><input id="nNm"></div><div class="fld"><label for="nPh">Phone</label><input id="nPh"></div>
        <div class="fld"><label for="nAm">Price (UGX)</label><input id="nAm" type="number" min="0" placeholder="normal price"></div>
        <div class="fld"><label for="nPd">Paid now?</label><select id="nPd"><option value="no">Pays later</option>${Object.entries(LC.PAY).map(([k, l]) => `<option value="${k}">Paid · ${l}</option>`).join('')}</select></div></div>
        <div class="modal-acts"><button class="btn" data-x="close">Close</button><button class="btn primary" data-x="save">Save booking</button></div>`);
      $('#nFa').onchange = () => { st.fac = $('#nFa').value; st.date = $('#nD').value; st.time = $('#nT').value; draw(); };
      const priceNow = () => { const time = $('#nT').value || '18:00'; const q = tu ? LC.quote({ fac: 'turf', band: LC.bandFor(time), mins: +$('#nM').value }) : LC.quote({ fac: 'venue', vlen: $('#nVl').value, hours: +$('#nHr').value, venue: $('#nVe').value, event: $('#nEv').value, agreed: +$('#nAm').value || 0 }); if (!$('#nAm').value || tu) $('#nAm').placeholder = q.list ? N(q.list) : 'agreed price'; return q; };
      $$('#modalIn select, #modalIn input').forEach((x) => x.addEventListener('change', priceNow)); priceNow();
      $('#modalIn [data-x="close"]').onclick = closeModal;
      $('#modalIn [data-x="save"]').onclick = async () => {
        const name = $('#nNm').value.trim(); if (!name) return toast('Type the name.'); const time = $('#nT').value; const date = $('#nD').value; if (!date || !time) return toast('Choose the date and time.');
        const q = priceNow(); const typed = +$('#nAm').value || 0; const pd = $('#nPd').value;
        if (!tu && q.agreed && !typed) return toast('Type the agreed price.');
        const o = { fac: st.fac, kind: tu ? 'turf' : 'venue', name, phone: $('#nPh').value.trim(), ctype: 'individual', heads: tu ? 1 : +$('#nPp').value || 1, when: 'book', bdate: date, btime: time, paid: pd !== 'no', pay: pd !== 'no' ? pd : 'cash', band: LC.bandFor(time), mins: tu ? +$('#nM').value : 0, venue: tu ? null : $('#nVe').value, event: tu ? null : $('#nEv').value, vlen: tu ? null : $('#nVl').value, hours: tu ? null : +$('#nHr').value, agreed: typed };
        if (typed && !q.agreed && typed !== q.list) o.discount = { amount: typed, reason: 'Price set at the office by ' + LC.user.name };
        try { await LC.sell(o); toast('Booking saved'); closeModal(); render(); } catch (e) { toast(e.message); }
      };
    };
    draw();
  }

  /* ================= JOURNAL ENTRIES (accountant) ================= */
  function journal() {
    const list = (D.journals || []).slice().sort((a, b) => (a.date + a.ts < b.date + b.ts ? 1 : -1));
    $('#page').innerHTML = `<section class="card"><div class="sub-h"><div><h2>New journal entry</h2><p class="muted" style="margin:2px 0 0">For money that is not a sale or an everyday expense: owner's capital, banking the till cash, buying equipment, loans, depreciation, opening balances.</p></div></div>
      <form id="jForm" class="form-grid" style="margin-top:12px" novalidate><div class="fld"><label for="jD">Date</label><input id="jD" type="date" value="${LC.today()}"></div>
      <div class="fld" style="grid-column:span 2"><label for="jM">Description</label><input id="jM" placeholder="e.g. Till cash banked at Stanbic"></div>
      <div class="fld"><label for="jF">Facility</label><select id="jF">${facOpts('general')}</select></div>
      <div class="fld" style="grid-column:span 2"><label for="jDr">Debit account (money goes in / asset or cost goes up)</label><select id="jDr"><option value="">Choose…</option>${acctOpts('')}</select></div>
      <div class="fld" style="grid-column:span 2"><label for="jCr">Credit account (money comes out / income, liability or capital goes up)</label><select id="jCr"><option value="">Choose…</option>${acctOpts('')}</select></div>
      <div class="fld"><label for="jA">Amount (UGX)</label><input id="jA" type="number" min="0"></div><button class="btn primary" type="submit">Post entry</button></form></section>
      <section class="card"><div class="card-h"><div><h2>Journal</h2><p>${list.length} entries · click one to see or cancel it</p></div></div><div class="tbl-wrap"><table class="t"><thead><tr><th>Date</th><th>No</th><th>Description</th><th>Debit</th><th>Credit</th><th class="r">Amount</th><th>Facility</th><th>By</th><th></th></tr></thead><tbody>${list.map((j) => { const d = j.lines.find((l) => l.dr) || {}, c = j.lines.find((l) => l.cr) || {}; return `<tr class="click${j.status === 'void' ? ' voided' : ''}" data-j="${j.id}"><td style="white-space:nowrap">${shortDay(j.date)}</td><td>${E(j.no || '')}</td><td><b>${E(j.memo || '')}</b></td><td>${E(LC.acctLabel(d.acct))}</td><td>${E(LC.acctLabel(c.acct))}</td><td class="r">${N(d.dr)}</td><td>${E(facName(j.fac))}</td><td>${E(j.by)}</td><td>${j.status === 'void' ? '<span class="tag bad">Cancelled</span>' : ''}</td></tr>`; }).join('') || '<tr><td colspan="9" class="empty">No journal entries yet.</td></tr>'}</tbody></table></div></section>`;
    $('#jForm').onsubmit = async (e) => { e.preventDefault(); const dr = $('#jDr').value, cr = $('#jCr').value, amt = +$('#jA').value || 0; if (!dr || !cr) return toast('Choose the debit and the credit account.'); if (dr === cr) return toast('Debit and credit must be different accounts.'); if (!(amt > 0)) return toast('Type the amount.'); if (!$('#jM').value.trim()) return toast('Type a description.'); try { await LC.saveJournal({ date: $('#jD').value || LC.today(), memo: $('#jM').value.trim(), fac: $('#jF').value, lines: [{ acct: dr, dr: amt, cr: 0 }, { acct: cr, dr: 0, cr: amt }] }); toast('Journal entry posted'); render(); } catch (err) { toast(err.message); } };
    $$('#page tr[data-j]').forEach((tr) => (tr.onclick = () => { const j = D.journals.find((x) => x.id === tr.dataset.j); const can = isDir() || j.by === LC.user.name;
      modal(`<h3>${E(j.no || 'Journal')} · ${E(j.memo || '')}</h3><p class="muted">${LC.niceDate(j.date)} · ${E(facName(j.fac))} · by ${E(j.by)}</p><table class="t" style="margin-top:10px"><thead><tr><th>Account</th><th class="r">Debit</th><th class="r">Credit</th></tr></thead><tbody>${j.lines.map((l) => `<tr><td>${E(LC.acctLabel(l.acct))}</td><td class="r">${l.dr ? N(l.dr) : ''}</td><td class="r">${l.cr ? N(l.cr) : ''}</td></tr>`).join('')}</tbody></table>${historyHTML(j)}
        ${can && j.status !== 'void' ? '<div class="fld" style="margin-top:12px"><label for="jX">Cancel this entry? Reason</label><input id="jX"></div>' : ''}<div class="modal-acts"><button class="btn" data-x="close">Close</button>${can && j.status !== 'void' ? '<button class="btn bad" data-x="void">Cancel entry</button>' : ''}</div>`);
      $('#modalIn [data-x="close"]').onclick = closeModal;
      const vb = $('#modalIn [data-x="void"]'); if (vb) vb.onclick = async () => { const why = $('#jX').value.trim(); if (!why) return toast('Give the reason.'); await LC.editRec('journals', j, { status: 'void', void_reason: why }); toast('Journal entry cancelled'); closeModal(); render(); };
    }));
  }

  /* ================= IMPORT FROM EXCEL ================= */
  let IMP = null; // { name, wb, plan, skipDupes, done }
  const dlBlob = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  function importx() {
    const n = (t) => N((D[t] || []).length);
    const hist = (D.notes || []).filter((x) => x.kind === 'import').sort((a, b) => (a.ts < b.ts ? 1 : -1)).slice(0, 8);
    $('#page').innerHTML = `<section class="imp-steps">
      <div class="card imp-step"><span class="imp-n">1</span><h2>Download the mother Excel</h2><p>One workbook with a sheet for each part of the system: Customers, Sales, Bookings &amp; events, Memberships, Expenses and Journal entries. The drop-down lists come from your prices and chart of accounts.</p>
        <div class="imp-btns"><button class="btn primary" id="tFill">${svg('importx')}Filled with everything so far</button><button class="btn" id="tEmpty">Empty template</button></div>
        <p class="hint">Filled copy now holds ${n('sales')} sales, ${n('bookings')} bookings, ${n('memberships')} memberships, ${n('expenses')} expenses, ${n('journals')} journal entries and ${n('customers')} customers. Every row carries its ID.</p></div>
      <div class="card imp-step"><span class="imp-n">2</span><h2>Fill it in</h2><ul class="imp-list"><li><b>New records:</b> leave the ID empty.</li><li><b>Corrections:</b> change the value in a row that has an ID. The old value is kept in the record's history.</li><li><b>Remove:</b> set Status to Cancelled. An import never deletes.</li><li>Save as <b>Excel Workbook (.xlsx)</b>. The sheet "Start here" explains every column.</li></ul></div>
      <div class="card imp-step"><span class="imp-n">3</span><h2>Import it</h2><label class="drop" id="drop"><input type="file" id="xf" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"><svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg><b>Choose the Excel file</b><span>or drop it here</span></label>
        <p class="hint">${isAcc() ? 'As the accountant you import the Expenses and Journal entries sheets; the other sheets are for the director.' : 'You see a preview first. Nothing is saved until you press Import. A backup is saved before every import.'}</p></div></section>
      <div id="impOut"></div>
      <section class="card"><div class="card-h"><div><h2>Imports so far</h2><p>Every import is listed here and in Live &amp; alerts</p></div></div>${hist.length ? `<div class="imp-hist">${hist.map((h) => `<div><b>${E(h.title)}</b><span>${E(LC.niceDate(h.ts.slice(0, 10)))} ${LC.time(h.ts)} · ${E(h.body)}</span></div>`).join('')}</div>` : '<p class="empty">No imports yet.</p>'}</section>`;
    const make = async (filled, b) => { b.disabled = true; const t0 = b.innerHTML; b.textContent = 'Preparing…'; try { const r = await LCX.template(D, filled); dlBlob(r.blob, filled ? 'LaCadie-Mother-Excel-' + LC.today() + '.xlsx' : 'LaCadie-Import-Template.xlsx'); toast(filled ? 'Mother Excel downloaded, filled with everything so far' : 'Empty template downloaded'); } catch (e) { toast('Could not make the Excel: ' + e.message); } b.disabled = false; b.innerHTML = t0; };
    $('#tFill').onclick = (e) => make(true, e.currentTarget);
    $('#tEmpty').onclick = (e) => make(false, e.currentTarget);
    const take = async (f) => {
      if (!f) return; if (!/\.xlsx$/i.test(f.name)) return toast('Choose an Excel workbook (.xlsx). Old .xls files: open in Excel and Save As .xlsx.');
      $('#impOut').innerHTML = '<section class="card"><p class="muted">Reading ' + E(f.name) + '…</p></section>';
      try { const wb = await LCX.read(await f.arrayBuffer()); IMP = { name: f.name, wb, skipDupes: true }; planImport(); }
      catch (e) { IMP = null; $('#impOut').innerHTML = `<section class="card"><p class="err">${E(e.message)}</p></section>`; }
    };
    $('#xf').onchange = (e) => take(e.target.files[0]);
    const dz = $('#drop'); ['dragenter', 'dragover'].forEach((k) => dz.addEventListener(k, (e) => { e.preventDefault(); dz.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((k) => dz.addEventListener(k, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
    dz.addEventListener('drop', (e) => take(e.dataTransfer.files[0]));
    if (IMP && IMP.wb && !IMP.done) planImport(); else if (IMP && IMP.done) showDone();
  }
  function planImport() {
    const P = (IMP.plan = LCX.plan(IMP.wb, D, { skipDupes: IMP.skipDupes })); P.file = IMP.name;
    const T = P.total; const nw = P.writes.length;
    const auto = P.byTable.customers && P.sheets.find((s) => s.table === 'customers').add < P.byTable.customers.add ? P.byTable.customers.add - P.sheets.find((s) => s.table === 'customers').add : 0;
    const row = (s) => `<tr><td><b>${E(s.name)}</b>${s.already ? `<small>${N(s.already)} row${s.already > 1 ? 's' : ''} imported before</small>` : ''}</td>${s.missing ? '<td colspan="6" class="muted">not in this file</td>' : s.denied ? '<td colspan="6" class="muted">left out: the director imports this sheet</td>' : `<td class="r">${N(s.rows)}</td><td class="r">${s.add ? `<b class="good-t">${N(s.add)}</b>` : '0'}</td><td class="r">${s.change ? `<b class="warn-t">${N(s.change)}</b>` : '0'}</td><td class="r">${N(s.same)}</td><td class="r">${N(s.skip)}</td><td class="r">${s.bad ? `<b class="bad-t">${N(s.bad)}</b>` : '0'}</td>`}</tr>`;
    const list = (arr, cls) => `<div class="imp-msgs ${cls}">${arr.slice(0, 300).map((p) => `<div><span>${E(p.sheet)} · row ${p.row}</span>${E(p.msg)}</div>`).join('')}${arr.length > 300 ? `<div><span></span>… and ${arr.length - 300} more</div>` : ''}</div>`;
    $('#impOut').innerHTML = `<section class="card"><div class="sub-h"><div><h2>Preview · ${E(IMP.name)}</h2><p class="muted" style="margin:2px 0 0">Check it, then import. Nothing is saved yet.</p></div></div>
      <div class="statline" style="margin:12px 0">${mini('New', N(T.add), 'records to add')}${mini('Corrected', N(T.change), 'records that change')}${mini('No change', N(T.same), 'already in the system')}${mini('Problems', N(T.bad), T.bad ? 'rows left out, see below' : 'none')}</div>
      <div class="tbl-wrap"><table class="t imp-t"><thead><tr><th>Sheet</th><th class="r">Rows</th><th class="r">New</th><th class="r">Corrected</th><th class="r">No change</th><th class="r">Skipped</th><th class="r">Problems</th></tr></thead><tbody>${P.sheets.map(row).join('')}</tbody></table></div>
      ${auto ? `<p class="hint" style="margin-top:8px">${N(auto)} new customer${auto > 1 ? 's' : ''} will also be added to the register from the sales and bookings.</p>` : ''}
      ${P.changes.length ? `<h3 class="imp-h">Corrections: what changes</h3><div class="imp-msgs">${P.changes.slice(0, 300).map((c) => `<div><span>${E(c.sheet)} · row ${c.row}</span><div><b>${E(c.who)}</b> · ${c.what.map(E).join(' · ')}</div></div>`).join('')}${P.changes.length > 300 ? `<div><span></span>… and ${P.changes.length - 300} more</div>` : ''}</div>` : ''}
      ${P.problems.length ? `<h3 class="imp-h bad-t">Problems: these rows are left out</h3>${list(P.problems, 'bad')}<p class="hint">Fix them in Excel and import the same file again: the rows already imported are recognised and skipped.</p>` : ''}
      ${P.warnings.length ? `<h3 class="imp-h warn-t">Please check</h3>${list(P.warnings, 'warn')}` : ''}
      <label class="chk"><input type="checkbox" id="skipD"${IMP.skipDupes ? ' checked' : ''}> Skip new sales that look like one already in the system (same day, customer, amount and item)</label>
      <div class="modal-acts" style="justify-content:flex-start;margin-top:14px"><button class="btn primary" id="impGo"${nw ? '' : ' disabled'}>${nw ? `Import ${N(T.add)} new and ${N(T.change)} corrected` : 'Nothing to import'}</button><button class="btn" id="impNo">Choose another file</button></div><p class="hint" id="impP"></p></section>`;
    $('#skipD').onchange = (e) => { IMP.skipDupes = e.target.checked; planImport(); };
    $('#impNo').onclick = () => { IMP = null; $('#impOut').innerHTML = ''; $('#xf').value = ''; };
    $('#impGo').onclick = async (e) => {
      const b = e.currentTarget; b.disabled = true; $('#impNo').disabled = true;
      try { await LCX.commit(P, (d, n) => { b.textContent = 'Saving ' + N(d) + ' of ' + N(n) + '…'; }); IMP.done = true; await refresh(); showDone(); toast('Import finished'); }
      catch (err) { b.disabled = false; $('#impNo').disabled = false; b.textContent = 'Try the import again'; $('#impP').innerHTML = `<span class="err">${E(err.message)}</span>`; }
    };
  }
  function showDone() {
    const P = IMP.plan; const done = P.sheets.filter((s) => s.add || s.change);
    $('#impOut').innerHTML = `<section class="card imp-done"><div class="sub-h"><div><h2>Imported · ${E(IMP.name)}</h2><p class="muted" style="margin:2px 0 0">${N(P.total.add)} new and ${N(P.total.change)} corrected records are now in the system${P.backup ? ' · backup saved first: ' + E(P.backup) : ''}.</p></div></div>
      <ul class="imp-list">${done.map((s) => `<li><b>${E(s.name)}:</b> ${s.add ? N(s.add) + ' new' : ''}${s.add && s.change ? ', ' : ''}${s.change ? N(s.change) + ' corrected' : ''}</li>`).join('')}</ul>
      ${P.problems.length ? `<p class="hint">${N(P.problems.length)} row${P.problems.length > 1 ? 's were' : ' was'} left out. Fix ${P.problems.length > 1 ? 'them' : 'it'} in Excel and import the file again.</p>` : ''}
      <div class="modal-acts" style="justify-content:flex-start;margin-top:12px"><a class="btn" href="#overview">See the overview</a><a class="btn" href="#register">Sales register</a><a class="btn" href="#accounts">Chart of accounts</a><button class="btn" id="impNew">Import another file</button></div></section>`;
    $('#impNew').onclick = () => { IMP = null; importx(); };
  }

  /* ================= CHART OF ACCOUNTS ================= */
  const CA = { from: '', to: '', fac: 'all', closed: {} };
  function coaSpec(R) {
    const blocks = [{ stats: [['Total income', M(R.T.income)], ['Total expense', M(R.T.expense)], ['Net profit', M(R.T.profit), true]] }];
    const rows = [];
    let lastType = null;
    R.groups.forEach((x, i) => {
      rows.push([x.g.code, '▾ ' + x.g.name, '']);
      x.rows.forEach((r) => rows.push([r.a.code, '    ' + r.a.name, r.bal ? N(r.bal) : '0']));
      rows.push([x.g.total, x.g.name + ', Total (' + x.rows.length + ' accounts)', N(x.total)]);
      const next = R.groups[i + 1]; if (!next || next.g.type !== x.g.type) rows.push(['', 'TOTAL ' + LC.TYPE_NAMES[x.g.type].toUpperCase(), N(R.T[x.g.type])]);
      lastType = x.g.type;
    });
    rows.push(['', 'NET PROFIT (income − expenses)', N(R.T.profit)]);
    blocks.push({ table: { cols: [{ t: 'Code', w: 60 }, { t: 'Account', w: 330 }, { t: 'Balance (UGX)', w: 110, a: 'r' }], rows } });
    blocks.push({ p: 'Assets, liabilities and equity are balances at ' + LC.niceDate(R.to === '9999-12-31' ? LC.today() : R.to) + '. Income and expense accounts cover the period. Balance check (assets − liabilities − equity − profit not yet closed): ' + N(R.T.check) + (R.T.check === 0 ? ' · balanced' : ''), muted: true });
    return { title: 'Chart of Accounts', subtitle: 'La Cadie Sports & Leisure Park · ' + (R.from === '0000-00-00' ? 'from the start' : LC.niceDate(R.from)) + ' – ' + LC.niceDate(R.to === '9999-12-31' ? LC.today() : R.to) + ' · ' + (R.fac === 'all' ? 'All facilities' : facName(R.fac)), meta: 'Prepared by ' + LC.user.name + ' on ' + new Date().toLocaleString('en-GB'), blocks, sign: ['Accountant', 'Director'] };
  }
  function accounts() {
    const R = LC.coaReport(D, CA.from, CA.to, CA.fac);
    let tb = ''; R.groups.forEach((x, i) => {
      const shut = CA.closed[x.g.code];
      tb += `<tr class="grp" data-g="${x.g.code}"><td class="code">${x.g.code}</td><td><button class="tg" data-g="${x.g.code}">${shut ? '▸' : '▾'}</button> <b>${E(x.g.name)}</b></td><td></td><td></td></tr>`;
      if (!shut) x.rows.forEach((r) => (tb += `<tr class="acc"><td class="code">${r.a.code}</td><td class="nm">${E(r.a.name)}${r.a.till ? ' <span class="tag mem" style="font-size:10px">till</span>' : ''}${r.a.auto ? ' <span class="tag" style="font-size:10px">automatic</span>' : ''}</td><td class="r">${r.n ? `<button class="bal" data-a="${r.a.code}">${N(r.bal)}</button>` : '<span class="zero">0</span>'}</td><td class="r n">${r.n || ''}</td></tr>`));
      tb += `<tr class="tot"><td class="code">${x.g.total}</td><td><b>${E(x.g.name)}, Total</b> <small>${x.rows.length} accounts</small></td><td class="r"><b>${N(x.total)}</b></td><td></td></tr>`;
      const next = R.groups[i + 1]; if (!next || next.g.type !== x.g.type) tb += `<tr class="sum"><td></td><td><b>Total ${LC.TYPE_NAMES[x.g.type]}</b></td><td class="r"><b>${N(R.T[x.g.type])}</b></td><td></td></tr>`;
    });
    tb += `<tr class="sum net"><td></td><td><b>Net profit (income − expenses)</b></td><td class="r"><b>${N(R.T.profit)}</b></td><td></td></tr>`;
    $('#page').innerHTML = `<section class="card coa"><div class="sub-h"><div><h2>Chart of Accounts</h2><p class="muted" style="margin:2px 0 0">La Cadie Sports &amp; Leisure Park · click a balance to see the entries behind it</p></div><div class="tools"><button class="btn sm" id="caPdf">PDF</button><button class="btn sm" id="caCsv">Excel (CSV)</button></div></div>
      <div class="coa-f"><div class="fld"><label for="caF">From</label><input type="date" id="caF" value="${CA.from}"></div><div class="fld"><label for="caT">To</label><input type="date" id="caT" value="${CA.to}"></div><div class="fld"><label for="caX">Facility</label><select id="caX">${facOpts(CA.fac, true)}</select></div><div class="fld"><label>&nbsp;</label><button class="btn sm" id="caAll">${Object.keys(CA.closed).length ? 'Open all' : 'Close all'}</button></div></div>
      <div class="statline" style="margin:12px 0">${mini('Total income', M(R.T.income), 'period')}${mini('Total expense', M(R.T.expense), 'incl. cost prices')}${mini('Net profit', M(R.T.profit), pct(R.T.profit, R.T.income) + ' margin')}${mini('Balance check', R.T.check === 0 ? 'Balanced' : N(R.T.check), 'assets = liabilities + equity + profit')}</div>
      <div class="tbl-wrap"><table class="t coa-t"><thead><tr><th>Code</th><th>Account</th><th class="r">Balance (UGX)</th><th class="r">Entries</th></tr></thead><tbody>${tb}</tbody></table></div></section>`;
    $('#caF').onchange = (e) => { CA.from = e.target.value; accounts(); };
    $('#caT').onchange = (e) => { CA.to = e.target.value; accounts(); };
    $('#caX').onchange = (e) => { CA.fac = e.target.value; accounts(); };
    $('#caAll').onclick = () => { if (Object.keys(CA.closed).length) CA.closed = {}; else R.groups.forEach((x) => (CA.closed[x.g.code] = 1)); accounts(); };
    $$('.tg').forEach((b) => (b.onclick = () => { const g = b.dataset.g; if (CA.closed[g]) delete CA.closed[g]; else CA.closed[g] = 1; accounts(); }));
    $$('.bal').forEach((b) => (b.onclick = () => { const code = b.dataset.a; const row = R.groups.flatMap((x) => x.rows).find((r) => r.a.code === code); const ls = row.lines.slice().sort((a, c) => (a.date < c.date ? -1 : 1)); const a = LC.acct(code) || row.a; const debitSide = !a.type || a.type === 'asset' || a.type === 'expense'; let run = 0;
      modal(`<h3>${E(code + ' · ' + row.a.name)}</h3><p class="muted">${ls.length} entries · balance ${M(row.bal)}</p><div class="tbl-wrap" style="max-height:60vh;overflow:auto"><table class="t"><thead><tr><th>Date</th><th>Ref</th><th>Details</th><th>Facility</th><th class="r">Debit</th><th class="r">Credit</th><th class="r">Balance</th></tr></thead><tbody>${ls.map((l) => { run += debitSide ? l.dr - l.cr : l.cr - l.dr; return `<tr><td style="white-space:nowrap">${shortDay(l.date)}</td><td>${E(l.ref || '')}<small>${E(l.src)}</small></td><td>${E(l.memo)}</td><td>${E(facName(l.fac))}</td><td class="r">${l.dr ? N(l.dr) : ''}</td><td class="r">${l.cr ? N(l.cr) : ''}</td><td class="r">${N(run)}</td></tr>`; }).join('')}</tbody></table></div><div class="modal-acts"><button class="btn primary" data-x="close">Close</button></div>`);
      $('#modalIn [data-x="close"]').onclick = closeModal; $('#modalIn').style.width = 'min(980px, 100%)';
    }));
    $('#caPdf').onclick = async () => { const blob = await LCPDF.report(coaSpec(R)); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'LaCadie-Chart-of-Accounts-' + LC.today() + '.pdf'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 800); toast('PDF ready'); };
    $('#caCsv').onclick = () => csv('la-cadie-chart-of-accounts.csv', LCPDF.csvRows(coaSpec(R)));
  }

  /* ================= ACCOUNTING SETUP (director) ================= */
  let COA = null;
  function setup() {
    if (!COA) COA = JSON.parse(JSON.stringify(LC.coa()));
    $('#page').innerHTML = `<section class="card"><div class="sub-h"><div><h2>Accounting setup: categories and account-expense types</h2><p class="muted" style="margin:2px 0 0">Tick <b>Till</b> for the types the till attendant may choose on the phone. Everything else is for the accountant and you. Codes must be unique.</p></div><div class="tools"><button class="btn" id="suReset">Back to the standard list</button><button class="btn primary" id="suSave">Save the chart</button></div></div></section>
      ${COA.map((g, gi) => `<section class="card su-g"><div class="su-h"><input class="inp su-code" data-gc="${gi}" value="${E(g.code)}" title="Category code"><input class="inp su-name" data-gn="${gi}" value="${E(g.name)}"><span class="tag">${LC.TYPE_NAMES[g.type]}</span><span class="muted">total code</span><input class="inp su-code" data-gt="${gi}" value="${E(g.total || '')}"></div>
        <table class="t su-t"><thead><tr><th>Code</th><th>Account-expense type</th>${g.type === 'expense' ? '<th>Examples / details</th><th>Till</th>' : ''}<th>Hide</th></tr></thead><tbody>${g.accounts.map((a, ai) => `<tr${a.off ? ' class="voided"' : ''}><td><input class="inp su-code" data-ac="${gi}.${ai}" value="${E(a.code)}"${a.auto ? ' disabled' : ''}></td><td><input class="inp" data-an="${gi}.${ai}" value="${E(a.name)}"></td>${g.type === 'expense' ? `<td><input class="inp" data-ae="${gi}.${ai}" value="${E(a.ex || '')}"></td><td><input type="checkbox" data-at="${gi}.${ai}"${a.till ? ' checked' : ''}${a.auto ? ' disabled' : ''}></td>` : ''}<td><input type="checkbox" data-ao="${gi}.${ai}"${a.off ? ' checked' : ''}${a.auto ? ' disabled' : ''}></td></tr>`).join('')}</tbody></table>
        <div class="tools" style="margin-top:8px"><input class="inp su-code" id="naC${gi}" placeholder="Code"><input class="inp" id="naN${gi}" placeholder="New account-expense type">${g.type === 'expense' ? `<input class="inp" id="naE${gi}" placeholder="Examples (optional)"><label class="chk" style="margin:0"><input type="checkbox" id="naT${gi}"> Till</label>` : ''}<button class="btn sm" data-add="${gi}">Add</button></div></section>`).join('')}
      <section class="card"><div class="sub-h"><h2>Add a new category</h2></div><div class="tools" style="margin-top:10px"><input class="inp su-code" id="ngC" placeholder="Code e.g. 7100"><input class="inp" id="ngN" placeholder="Category name"><select class="inp" id="ngT">${Object.keys(LC.TYPE_NAMES).map((k) => `<option value="${k}"${k === 'expense' ? ' selected' : ''}>${LC.TYPE_NAMES[k]}</option>`).join('')}</select><input class="inp su-code" id="ngX" placeholder="Total code"><button class="btn" id="ngAdd">Add category</button></div></section>`;
    const at = (s) => s.split('.').map(Number);
    $$('[data-gc]').forEach((x) => (x.oninput = () => (COA[+x.dataset.gc].code = x.value.trim())));
    $$('[data-gn]').forEach((x) => (x.oninput = () => (COA[+x.dataset.gn].name = x.value)));
    $$('[data-gt]').forEach((x) => (x.oninput = () => (COA[+x.dataset.gt].total = x.value.trim())));
    $$('[data-ac]').forEach((x) => (x.oninput = () => { const [g, a] = at(x.dataset.ac); COA[g].accounts[a].code = x.value.trim(); }));
    $$('[data-an]').forEach((x) => (x.oninput = () => { const [g, a] = at(x.dataset.an); COA[g].accounts[a].name = x.value; }));
    $$('[data-ae]').forEach((x) => (x.oninput = () => { const [g, a] = at(x.dataset.ae); COA[g].accounts[a].ex = x.value; }));
    $$('[data-at]').forEach((x) => (x.onchange = () => { const [g, a] = at(x.dataset.at); COA[g].accounts[a].till = x.checked; }));
    $$('[data-ao]').forEach((x) => (x.onchange = () => { const [g, a] = at(x.dataset.ao); COA[g].accounts[a].off = x.checked; }));
    $$('[data-add]').forEach((b) => (b.onclick = () => { const gi = +b.dataset.add; const code = $('#naC' + gi).value.trim(), name = $('#naN' + gi).value.trim(); if (!/^\d{3,5}$/.test(code)) return toast('Give a number code, e.g. 6290.'); if (!name) return toast('Type the name.'); if (COA.some((g) => g.accounts.some((a) => a.code === code))) return toast('That code is already used.'); const ex = $('#naE' + gi), tl = $('#naT' + gi); COA[gi].accounts.push({ code, name, ex: ex ? ex.value.trim() : '', till: tl ? tl.checked : false }); COA[gi].accounts.sort((a, c) => (a.code < c.code ? -1 : 1)); setup(); toast('Added. Click Save the chart to keep it.'); }));
    $('#ngAdd').onclick = () => { const code = $('#ngC').value.trim(), name = $('#ngN').value.trim(); if (!/^\d{3,5}$/.test(code) || !name) return toast('Give a code and a name.'); if (COA.some((g) => g.code === code)) return toast('That category code is already used.'); COA.push({ code, total: $('#ngX').value.trim() || code, name, type: $('#ngT').value, accounts: [] }); setup(); };
    $('#suReset').onclick = () => { COA = JSON.parse(JSON.stringify(LC.DEFAULT_COA)); setup(); toast('Standard list loaded. Click Save the chart to keep it.'); };
    $('#suSave').onclick = async () => { const codes = {}; for (const g of COA) for (const a of g.accounts) { if (!a.code || codes[a.code]) return toast('Code ' + (a.code || '(empty)') + ' is used twice or empty.'); codes[a.code] = 1; } await LC.put([['settings', Object.assign({}, D.settings, { coa: COA })]]); toast('Chart saved. The till shows the new list at once.'); COA = null; render(); };
  }

  /* ================= REPORTS ================= */
  let REP = 'day', repDay = LC.today();
  const REPORTS = [['coa', 'Chart of accounts', 'Codes, balances, totals'], ['day', 'End of day', 'One day, like the attendant sends'], ['pnl', 'Profit & loss', 'Money in, costs, expenses, profit'], ['cash', 'Cash book', 'Money received each day by type'], ['ledger', 'Cash ledger', 'End of days: at hand → bank, available cash'], ['exp', 'Account expense report', 'By category, code, facility'], ['mem', 'Memberships & bookings', 'Sold, active, ending, unpaid'], ['debts', 'Balances owed', 'Who owes, part payments, invoices'], ['equity', "Owner's equity", 'Credited, spent, balance left']];
  function reportSpec(kind) {
    const r = range(); const money = M; const num = N;
    const meta = 'Prepared by ' + LC.user.name + ' on ' + new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    if (kind === 'day') return LCPDF.daySpec(LC.dayReport(repDay, D), LC.user.name);
    if (kind === 'coa') return coaSpec(LC.coaReport(D, r.from, r.to, 'all'));
    if (kind === 'ledger') return ledgerSpec(r, meta);
    if (kind === 'debts') { const ds = LC.debts(); return { title: 'Balances owed', subtitle: 'As at ' + LC.niceDate(LC.today()), meta, blocks: [
      { stats: [['Owed to La Cadie', money(LC.sum(ds, 'open')), true], ['Part payments', money(LC.sum(ds.filter((d) => d.src === 'sale'), 'open'))], ['Team invoices', money(LC.sum(ds.filter((d) => d.src === 'invoice'), 'open'))]] },
      { table: { cols: [{ t: 'Card', w: 50 }, { t: 'Name', w: 110 }, { t: 'Phone', w: 70 }, { t: 'For', w: 170 }, { t: 'Days', w: 34, a: 'r' }, { t: 'Price', w: 60, a: 'r' }, { t: 'Paid', w: 60, a: 'r' }, { t: 'Owes', w: 60, a: 'r' }], rows: ds.map((d) => [LC.cardOf(d.cust_id), d.name, d.phone || '', LC.debtText(d), LC.debtAge(d), num(d.due), num(d.paid), num(d.open)]), foot: ['Total', ds.length + ' items', '', '', '', num(LC.sum(ds, 'due')), num(LC.sum(ds, 'paid')), num(LC.sum(ds, 'open'))] } },
    ], sign: ['Prepared by', 'Director'] }; }
    if (kind === 'equity') { const Q = LC.equity(D); const bud = (D.settings && D.settings.equity_budget) || []; return { title: "Owner's equity statement", subtitle: 'From the start to ' + LC.niceDate(LC.today()), meta, blocks: [
      { stats: [['Credited', money(Q.credited)], ['Invested / spent', money(Q.spent)], ['Balance left', money(Q.balance), true]] },
      { kv: [["Owner's capital (all money put in, account 3000)", money(Q.capital)], ['Money in the equity fund (1020)', money(Q.credited)], ['Spent from it', '−' + money(Q.spent)], ['BALANCE LEFT', money(Q.balance), true, true]] },
      { h: 'Spent on' }, { table: { cols: [{ t: 'Type', w: 300 }, { t: 'UGX', w: 120, a: 'r' }, { t: 'Share', w: 70, a: 'r' }], rows: Object.keys(Q.byCat).sort((a, b) => Q.byCat[b] - Q.byCat[a]).map((k) => [k, num(Q.byCat[k]), pct(Q.byCat[k], Q.spent)]), foot: ['Total', num(Q.spent), ''] } },
    ].concat(bud.length ? [{ h: 'Budget plan' }, { table: { cols: [{ t: 'Budget line', w: 240 }, { t: 'Planned', w: 100, a: 'r' }, { t: 'Spent', w: 100, a: 'r' }, { t: 'Left', w: 100, a: 'r' }], rows: bud.map((b) => [b.name, num(b.amount), num(Q.byBud[b.id] || 0), num(b.amount - (Q.byBud[b.id] || 0))]) } }] : []).concat([
      { h: 'Statement' }, { table: { cols: [{ t: 'Date', w: 55 }, { t: 'Details', w: 170 }, { t: 'Type', w: 120 }, { t: 'Credited', w: 70, a: 'r' }, { t: 'Spent', w: 70, a: 'r' }, { t: 'Balance', w: 75, a: 'r' }], rows: Q.rows.map((x) => [shortDay(x.date), x.details, x.cat, x.in ? num(x.in) : '', x.out ? num(x.out) : '', num(x.bal)]), foot: ['Total', '', '', num(Q.credited), num(Q.spent), num(Q.balance)] } },
    ]), sign: ['Accountant', 'Owner / Director'] }; }
    const K = agg(r.from, r.to); const P = agg(r.pf, r.pt);
    if (kind === 'pnl') {
      const chg = (a, b) => (b ? ((a - b) / Math.abs(b) * 100).toFixed(0) + '%' : '—');
      const svc = {}; K.s.filter((s) => s.amount > 0 || s.kind !== 'visit').forEach((s) => { if (s.kind === 'visit') return; const k = s.fac + '|' + (s.kind === 'venue' ? (s.event || 'Events & Venue Hire') : s.kind === 'balance' ? 'Balances collected (part payments)' : s.kind === 'invoice' ? 'Team invoices paid' : s.custom ? 'Custom turf prices' : s.label.replace(' · top-up', '').replace(' (topped up)', '')); const o = svc[k] || (svc[k] = { fac: s.fac, name: k.split('|')[1], n: 0, ppl: 0, amt: 0 }); o.n++; o.ppl += s.heads || 1; o.amt += s.amount; });
      const svcRows = Object.values(svc).sort((a, b) => LC.FACS.indexOf(a.fac) - LC.FACS.indexOf(b.fac) || b.amt - a.amt).map((o) => [LC.FAC[o.fac].name, o.name, o.n, o.ppl, num(o.amt)]);
      const byGc = LC.group(K.e, (e) => (LC.expGroup(e) || { code: '9990' }).code); const expRows = []; LC.expenseGroups().forEach((g) => { const es = byGc[g.code] || []; if (!es.length) return; expRows.push([g.code + ' · ' + g.name.toUpperCase(), es.length, num(LC.sum(es, 'total')), pct(LC.sum(es, 'total'), K.exp)]); const byA = LC.group(es, (e) => LC.expAcct(e)); Object.keys(byA).sort().forEach((c) => expRows.push(['      ' + c + ' · ' + (LC.acct(c) || { name: c }).name, byA[c].length, num(LC.sum(byA[c], 'total')), ''])); }); if (byGc['9990']) expRows.push(['Not yet classified', byGc['9990'].length, num(LC.sum(byGc['9990'], 'total')), '']);
      const facRows = LC.FACS.map((f) => { const s = K.s.filter((x) => x.fac === f); const ex = LC.sum(K.e.filter((x) => x.fac === f), 'total'); const rev = LC.sum(s, 'amount'), cost = LC.sum(s, 'cost'); return [LC.FAC[f].name, num(rev), num(cost), num(ex), num(rev - cost - ex)]; });
      const gen = LC.sum(K.e.filter((x) => x.fac === 'general'), 'total');
      facRows.push(['Whole facility (shared expenses)', '', '', num(gen), '-' + num(gen)]);
      return { title: 'Profit & loss statement', subtitle: r.label + ' (' + LC.niceDate(r.from) + ' – ' + LC.niceDate(r.to) + ')', meta, blocks: [
        { stats: [['Money in', money(K.rev)], ['Costs + expenses', money(K.cost + K.exp)], ['Net profit', money(K.net), true]] },
        { h: 'Summary' }, { table: { cols: [{ t: 'Line', w: 200 }, { t: 'This period', w: 110, a: 'r' }, { t: 'Previous period', w: 110, a: 'r' }, { t: 'Change', w: 70, a: 'r' }], rows: [['Money in (sales)', num(K.rev), num(P.rev), chg(K.rev, P.rev)], ['Less: direct costs of services', num(K.cost), num(P.cost), chg(K.cost, P.cost)], ['Gross profit', num(K.gross), num(P.gross), chg(K.gross, P.gross)], ['Less: expenses', num(K.exp), num(P.exp), chg(K.exp, P.exp)], ['NET PROFIT', num(K.net), num(P.net), chg(K.net, P.net)], ['Net margin', pct(K.net, K.rev), pct(P.net, P.rev), '']] } },
        { h: 'Money in by facility and service' }, { table: { cols: [{ t: 'Facility', w: 90 }, { t: 'Service', w: 200 }, { t: 'Sales', w: 50, a: 'r' }, { t: 'People', w: 55, a: 'r' }, { t: 'UGX', w: 90, a: 'r' }], rows: svcRows, foot: ['Total', '', K.s.filter((s) => s.kind !== 'visit').length, '', num(K.rev)] } },
        { h: 'Expenses by category and account' }, { table: { cols: [{ t: 'Category / account-expense type', w: 230 }, { t: 'Entries', w: 60, a: 'r' }, { t: 'UGX', w: 100, a: 'r' }, { t: 'Share', w: 60, a: 'r' }], rows: expRows, foot: ['Total', K.e.length, num(K.exp), '100%'] } },
        { h: 'Profit by facility' }, { table: { cols: [{ t: 'Facility', w: 170 }, { t: 'Money in', w: 85, a: 'r' }, { t: 'Direct cost', w: 80, a: 'r' }, { t: 'Own expenses', w: 85, a: 'r' }, { t: 'Profit', w: 85, a: 'r' }], rows: facRows, foot: ['Net profit', num(K.rev), num(K.cost), num(K.exp), num(K.net)] } },
      ], sign: ['Prepared by', 'Approved by (Director)'] };
    }
    if (kind === 'cash') {
      const days = LC.days(r.from, r.to); const T = { cash: 0, momo: 0, card: 0, bank: 0, tot: 0, exp: 0 };
      const rows = days.map((d) => { const s = K.s.filter((x) => x.date === d && x.amount > 0); const g = (k) => LC.sum(s.filter((x) => x.pay === k), 'amount'); const v = { cash: g('cash'), momo: g('momo'), card: g('card'), bank: g('bank') }; const tot = LC.sum(s, 'amount'); const ex = LC.sum(K.e.filter((x) => x.date === d), 'total'); Object.keys(v).forEach((k) => (T[k] += v[k])); T.tot += tot; T.exp += ex; return [shortDay(d), num(v.cash), num(v.momo), num(v.card), num(v.bank), num(tot), num(ex), num(tot - ex)]; });
      return { title: 'Cash book', subtitle: r.label + ' (' + LC.niceDate(r.from) + ' – ' + LC.niceDate(r.to) + ')', meta, blocks: [
        { stats: [['Cash', money(T.cash)], ['Mobile money', money(T.momo)], ['Money in, all types', money(T.tot), true]] },
        { table: { cols: [{ t: 'Date', w: 60 }, { t: 'Cash', w: 70, a: 'r' }, { t: 'Mobile money', w: 75, a: 'r' }, { t: 'Card', w: 55, a: 'r' }, { t: 'Bank', w: 60, a: 'r' }, { t: 'Total in', w: 75, a: 'r' }, { t: 'Expenses', w: 70, a: 'r' }, { t: 'In less expenses', w: 80, a: 'r' }], rows, foot: ['Total', num(T.cash), num(T.momo), num(T.card), num(T.bank), num(T.tot), num(T.exp), num(T.tot - T.exp)] } },
        { p: 'Expenses are shown on the day they were spent. Direct costs of services are not cash paid out on the day, so they are not in this book.', muted: true },
      ], sign: ['Cashier / attendant', 'Director'] };
    }
    if (kind === 'exp') {
      const byF = LC.group(K.e, 'fac'); const all = D.expenses.filter((e) => inR(e, r.from, r.to)).sort((a, b) => (a.date < b.date ? -1 : 1));
      const catBlocks = []; const byG = LC.group(K.e, (e) => (LC.expGroup(e) || { code: '9990' }).code);
      LC.expenseGroups().concat(byG['9990'] ? [{ code: '9990', name: 'Not yet classified', accounts: [] }] : []).forEach((g) => { const es = byG[g.code] || []; const byA = LC.group(es, (e) => LC.expAcct(e)); const rows = Object.keys(byA).sort().map((c) => [c, (LC.acct(c) || { name: byA[c][0].item }).name, byA[c].length, num(LC.sum(byA[c], 'total')), pct(LC.sum(byA[c], 'total'), K.exp)]);
        catBlocks.push({ band: { title: g.code + ' · ' + g.name, value: money(LC.sum(es, 'total')), color: '#2d7a73' } }, { table: { cols: [{ t: 'Code', w: 50 }, { t: 'Account-expense type', w: 250 }, { t: 'Entries', w: 55, a: 'r' }, { t: 'UGX', w: 90, a: 'r' }, { t: 'Share', w: 55, a: 'r' }], rows, foot: ['', g.name + ', Total', es.length, num(LC.sum(es, 'total')), pct(LC.sum(es, 'total'), K.exp)] } }); });
      return { title: 'Account expense report', subtitle: r.label + ' (' + LC.niceDate(r.from) + ' – ' + LC.niceDate(r.to) + ')', meta, blocks: [
        { stats: [['Expenses', money(K.exp)], ['Entries', String(K.e.length)], ['Share of money in', pct(K.exp, K.rev), true]] },
        { h: 'By category and account-expense type' }].concat(catBlocks).concat([
        { kv: [['TOTAL EXPENSES (typed in)', money(K.exp), true, true], ['Calculated service costs (5010, from cost prices)', money(K.cost)], ['Total with service costs', money(K.exp + K.cost), true]] },
        { h: 'By facility' }, { kv: ['general'].concat(LC.FACS).map((f) => [f === 'general' ? 'Whole facility' : LC.FAC[f].name, money(LC.sum(byF[f] || [], 'total'))]).concat([['Total', money(K.exp), true, true]]) },
        { h: 'Every expense' }, { table: { cols: [{ t: 'Date', w: 50 }, { t: 'Code', w: 38 }, { t: 'Account-expense type', w: 120 }, { t: 'Details', w: 100 }, { t: 'Qty × cost', w: 70, a: 'r' }, { t: 'UGX', w: 65, a: 'r' }, { t: 'For', w: 65 }, { t: 'By / status', w: 65 }], rows: all.map((e) => [shortDay(e.date), LC.expAcct(e), (LC.acct(LC.expAcct(e)) || { name: e.item }).name, e.note || '', e.qty + ' × ' + num(e.unit), e.status === 'void' ? '(' + num(e.total) + ')' : num(e.total), facName(e.fac), e.by + (e.status === 'void' ? ' · cancelled' : e.edited_by ? ' · corrected' : '')]), foot: ['', '', '', '', 'Total', num(K.exp), '', ''] } },
      ]) };
    }
    // memberships & bookings
    const t = LC.today(); const sold = D.memberships.filter((m) => m.status !== 'void' && m.ts.slice(0, 10) >= r.from && m.ts.slice(0, 10) <= r.to).sort((a, b) => (a.ts < b.ts ? -1 : 1));
    const act = D.memberships.filter((m) => LC.memberLive(m)); const soon = act.filter((m) => LC.daysLeft(m) <= 7).sort((a, b) => (a.to < b.to ? -1 : 1));
    const ahead = D.bookings.filter((b) => b.status === 'booked' && b.date >= t).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1)); const unpaid = ahead.filter((b) => !b.paid);
    return { title: 'Memberships & bookings', subtitle: r.label + ' · as at ' + LC.niceDate(t), meta, blocks: [
      { stats: [['Active memberships', String(act.length)], ['Sold in period', sold.length + ' · ' + money(LC.sum(sold, 'amount'))], ['Still to collect', money(LC.sum(unpaid, 'amount')), true]] },
      { h: 'Memberships sold in the period' }, { table: { cols: [{ t: 'Date paid', w: 60 }, { t: 'Name', w: 140 }, { t: 'Facility · plan', w: 150 }, { t: 'Valid to', w: 60 }, { t: 'UGX', w: 70, a: 'r' }, { t: 'Status', w: 60 }], rows: sold.map((m) => [shortDay(m.ts.slice(0, 10)), m.name, LC.FAC[m.fac].short + ' · ' + m.label, shortDay(m.to), num(m.amount), m.status === 'active' ? (LC.memberLive(m) ? 'Active' : 'Ended') : m.status]), foot: ['Total', sold.length, '', '', num(LC.sum(sold, 'amount')), ''] } },
      { h: 'Ending within 7 days (offer a top-up)' }, { table: { cols: [{ t: 'Name', w: 150 }, { t: 'Phone', w: 90 }, { t: 'Plan', w: 150 }, { t: 'Last day', w: 70 }, { t: 'Left', w: 50, a: 'r' }], rows: soon.map((m) => [m.name, m.phone || '', m.label, shortDay(m.to), m.sessions ? LC.memberLeft(m) : '—']) } },
      { h: 'Bookings ahead (turf and venue hire)' }, { table: { cols: [{ t: 'Date', w: 60 }, { t: 'Time', w: 40 }, { t: 'Name', w: 140 }, { t: 'What', w: 170 }, { t: 'Paid?', w: 50 }, { t: 'UGX', w: 70, a: 'r' }], rows: ahead.map((b) => [shortDay(b.date), b.time, b.name, b.fac === 'venue' ? (b.label || b.event) : 'Turf · ' + LC.durLabel(b.mins), b.paid ? 'Paid' : 'To pay', num(b.amount)]), foot: ['', '', '', 'Not yet paid', unpaid.length, num(LC.sum(unpaid, 'amount'))] } },
    ] };
  }
  /* Cash ledger: every end of day with the cash at hand carried forward, the moments money moved to the bank,
     the bank spending, and the cash at bank and available cash after each day. */
  function ledgerData(r) {
    const CB = LC.cashBook(D, r.from, r.to);
    const moved = CB.rows.filter((x) => x.cashIn || x.otherIn || x.handExp || x.bankExp || x.banked || x.jHand || x.jBank);
    return { CB, moved };
  }
  function ledgerSpec(r, meta) {
    const { CB, moved } = ledgerData(r); const money = M, num = N; const T = CB.T;
    const rows = moved.map((x) => [shortDay(x.date), num(x.cashIn), x.handExp ? '−' + num(x.handExp) : '', num(x.dayHand), num(x.handBf), x.banked ? '→ ' + num(x.banked) : '', num(x.hand), x.otherIn || x.jBank ? num(x.otherIn + x.jBank) : '', x.bankExp ? '−' + num(x.bankExp) : '', num(x.bank), num(x.avail)]);
    const deps = []; CB.rows.forEach((x) => x.deposits.filter((d) => d.status !== 'void').forEach((d) => deps.push([shortDay(d.date), d.slip || '—', d.by || '', num(x.handBf + x.dayHand + x.jHand), num(d.amount), num(x.hand)])));
    return { title: 'Cash ledger (end of days)', subtitle: r.label + ' (' + LC.niceDate(r.from) + ' – ' + LC.niceDate(r.to) + ')', meta, blocks: [
      { stats: [['Cash at hand', money(CB.end.hand)], ['Cash at bank', money(CB.end.bank)], ['Available cash', money(CB.end.avail), true]] },
      { kv: [['At the start of the period: cash at hand', money(CB.open.hand)], ['At the start of the period: cash at bank', money(CB.open.bank)], ['At the start of the period: available cash', money(CB.open.hand + CB.open.bank), true]] },
      { h: 'Flow in the period' },
      { kv: [['Cash taken (cash sales)', '+' + money(T.cashIn)], ['Expenses paid from the cash at hand', '−' + money(T.handExp)], ['Moved from cash at hand to the bank (banked)', money(T.banked)], ['Non-cash payments straight to the bank', '+' + money(T.otherIn)], ['Spent from the bank', '−' + money(T.bankExp)], ['Opening balances / journal entries (hand, bank)', money(T.jHand) + ' · ' + money(T.jBank)], ['Change in available cash', money(CB.end.avail - CB.open.hand - CB.open.bank), true, true]] },
      { h: 'Day by day' },
      { table: { cols: [{ t: 'Day', w: 40 }, { t: 'Cash in', w: 50, a: 'r' }, { t: 'Expenses', w: 46, a: 'r' }, { t: "Day's at hand", w: 50, a: 'r' }, { t: 'B/f at hand', w: 50, a: 'r' }, { t: 'Banked', w: 50, a: 'r' }, { t: 'At hand c/f', w: 52, a: 'r' }, { t: 'Bank in', w: 44, a: 'r' }, { t: 'Bank spent', w: 46, a: 'r' }, { t: 'At bank', w: 52, a: 'r' }, { t: 'Available', w: 54, a: 'r' }],
        rows, foot: ['Total', num(T.cashIn), '−' + num(T.handExp), num(T.dayHand), '', num(T.banked), num(CB.end.hand), num(T.otherIn + T.jBank), '−' + num(T.bankExp), num(CB.end.bank), num(CB.end.avail)] } },
      { p: 'Days with no money movement are left out. "Day\'s at hand" = cash in less the expenses paid from it. "At hand c/f" = brought forward + day\'s at hand − banked: the cash the attendant should hold that evening. Available = at hand + at bank.', size: 8.5, muted: true },
      { h: 'When money moved to the bank' },
      { table: { cols: [{ t: 'Day', w: 50 }, { t: 'Deposit slip', w: 90 }, { t: 'Banked by', w: 90 }, { t: 'At hand before', w: 90, a: 'r' }, { t: 'Banked', w: 80, a: 'r' }, { t: 'At hand after (day end)', w: 100, a: 'r' }], rows: deps } },
    ], sign: ['Prepared by (accountant)', 'Checked by (director)'] };
  }
  async function ledgerXlsx(r) {
    const { CB, moved } = ledgerData(r); const T = CB.T;
    const blob = await LCX.reportXlsx([{ name: 'Cash ledger', title: 'La Cadie · Cash ledger (end of days)', sub: r.label + ' · ' + r.from + ' to ' + r.to + ' · made ' + new Date().toLocaleString('en-GB'),
      pre: [['Start of period', 'Cash at hand', CB.open.hand, 'Cash at bank', CB.open.bank, 'Available', CB.open.hand + CB.open.bank], ['End of period', 'Cash at hand', CB.end.hand, 'Cash at bank', CB.end.bank, 'Available', CB.end.avail]],
      header: ['Date', 'Cash in', 'Expenses from cash', "Day's cash at hand", 'Brought forward at hand', 'Banked (hand → bank)', 'Deposit slips', 'Cash at hand c/f', 'Non-cash to bank', 'Journals (hand)', 'Journals (bank)', 'Bank spending', 'Cash at bank', 'Available cash'],
      rows: moved.map((x) => [x.date, x.cashIn, x.handExp, x.dayHand, x.handBf, x.banked, x.deposits.filter((d) => d.status !== 'void').map((d) => d.slip || '-').join(', '), x.hand, x.otherIn, x.jHand, x.jBank, x.bankExp, x.bank, x.avail]),
      foot: ['Total', T.cashIn, T.handExp, T.dayHand, '', T.banked, '', CB.end.hand, T.otherIn, T.jHand, T.jBank, T.bankExp, CB.end.bank, CB.end.avail],
      money: [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13], date: [0], widths: [13, 13, 14, 14, 15, 15, 16, 15, 13, 12, 12, 13, 14, 15] },
    { name: 'Every day', title: 'Every day in the period (also days with no movement)', header: ['Date', 'Cash in', 'Expenses from cash', 'Banked', 'Cash at hand', 'Cash at bank', 'Available cash'], rows: CB.rows.map((x) => [x.date, x.cashIn, x.handExp, x.banked, x.hand, x.bank, x.avail]), money: [1, 2, 3, 4, 5, 6], date: [0], tab: 'FF0B1F4B' },
    { name: 'Deposits', title: 'Money banked', header: ['Date', 'Deposit slip', 'Banked by', 'Amount', 'Status'], rows: (D.deposits || []).filter((d) => d.date >= r.from && d.date <= r.to).sort((a, b) => (a.ts < b.ts ? -1 : 1)).map((d) => [d.date, d.slip || '', d.by || '', d.amount, d.status === 'void' ? 'Cancelled' : 'OK']), money: [3], date: [0], tab: 'FF8AC525' }]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'LaCadie-Cash-ledger-' + r.from + '_' + r.to + '.xlsx'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 800);
  }
  function reports() {
    const spec = reportSpec(REP);
    $('#page').innerHTML = `<section class="repk">${REPORTS.map(([k, t, d]) => `<button class="repk-b${REP === k ? ' on' : ''}" data-rep="${k}"><b>${t}</b><span>${d}</span></button>`).join('')}</section>
      <section class="card"><div class="sub-h"><div class="tools">${REP === 'day' ? `<label class="tag" style="padding:6px 10px">Day <input type="date" id="rDay" value="${repDay}" max="${LC.today()}" style="border:0;background:transparent"></label>` : REP === 'debts' || REP === 'equity' ? `<span class="muted">As at <b>${LC.niceDate(LC.today())}</b></span>` : `<span class="muted">Period: <b>${E(range().label)}</b> · change it at the top</span>`}</div>
        <div class="tools"><button class="btn primary" id="rPdf"><svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>Download PDF</button><button class="btn" id="rCsv">Excel (CSV)</button>${REP === 'day' ? LC.owners().map((o, i) => `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${LC.wa(o.phone)}?text=${encodeURIComponent(LC.reportText(LC.dayReport(repDay, D)))}">WhatsApp ${E(o.name)}</a>`).join('') : ''}</div></div>
        <div class="rep-wrap">${LCPDF.html(spec)}</div></section>`;
    $$('[data-rep]').forEach((b) => (b.onclick = () => { REP = b.dataset.rep; render(); }));
    const rd = $('#rDay'); if (rd) rd.onchange = () => { repDay = rd.value || LC.today(); reports(); };
    $('#rPdf').onclick = async () => { const blob = await LCPDF.report(spec); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'LaCadie-' + REPORTS.find((x) => x[0] === REP)[1].replace(/[^A-Za-z]+/g, '-') + '-' + (REP === 'day' ? repDay : range().from + '_' + range().to) + '.pdf'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 800); toast('PDF ready: ' + a.download); };
    $('#rCsv').onclick = () => (REP === 'ledger' ? ledgerXlsx(range()) : csv('LaCadie-' + REP + '-report.csv', LCPDF.csvRows(spec)));
    if (REP === 'ledger') $('#rCsv').textContent = 'Excel (.xlsx)';
  }

  /* ================= APPROVALS ================= */
  function approvals() {
    const pend = D.sales.filter((s) => s.status === 'pending').sort((a, b) => (a.ts < b.ts ? 1 : -1));
    const done = D.sales.filter((s) => (s.approved_by || s.refused_by)).sort((a, b) => ((a.approved_at || a.refused_at || '') < (b.approved_at || b.refused_at || '') ? 1 : -1)).slice(0, 30);
    $('#page').innerHTML = `<section class="card"><div class="card-h"><div><h2>Discounts and custom prices waiting for you</h2><p>The attendant has already taken the money. Refusing a discount tells them to collect the balance; a custom turf price you can approve or correct.</p></div></div>
      ${pend.map((s) => s.custom ? `<div class="appr custom"><div><h3>${E(s.name)} · Football Turf · custom price</h3><span class="muted">${E(s.label)} · ${E(s.note || '')} · by ${E(s.by)}</span><div class="money"><span>Agreed <b>${N(s.due != null ? s.due : s.amount)}</b></span><span>Taken <b>${N(s.amount)}</b></span><span>Normal 1 hour now <b>${N(LC.prices().turf[s.band || 'day'][60].price)}</b></span>${s.heads > 1 ? `<span>${s.heads} people · ${E(LC.CTYPES[s.ctype] || '')}</span>` : ''}</div></div><div class="acts"><button class="btn good" data-ok="${s.id}">Approve price</button><button class="btn bad" data-cp="${s.id}">Set the right price</button></div></div>` : `<div class="appr"><div><h3>${E(s.name)} · ${E(LC.FAC[s.fac].name)}</h3><span class="muted">${E(s.label)}${s.heads > 1 ? ' × ' + s.heads : ''} · ${LC.niceDate(s.date)} ${LC.time(s.ts)} · by ${E(s.by)}</span><div class="money"><span>Normal <b>${N(s.list)}</b></span><span>Charged <b>${N(s.amount)}</b></span><span style="color:var(--bad)">Discount <b>−${N(s.discount)}</b> (${pct(s.discount, s.list)})</span></div>${s.reason ? `<div class="why">“${E(s.reason)}”</div>` : ''}</div><div class="acts"><button class="btn good" data-ok="${s.id}">Approve</button><button class="btn bad" data-no="${s.id}">Refuse</button></div></div>`).join('') || '<div class="empty">Nothing to approve. All discounts are decided.</div>'}</section>
      <section class="card"><div class="card-h"><div><h2>Decided discounts</h2><p>Latest 30</p></div></div><div class="tbl-wrap"><table class="t"><thead><tr><th>Date</th><th>Customer</th><th>Item</th><th class="r">Normal</th><th class="r">Discount</th><th>Reason</th><th>Decision</th></tr></thead><tbody>${done.map((s) => `<tr><td>${LC.niceDate(s.date)}</td><td>${E(s.name)}</td><td>${E(LC.FAC[s.fac].short)} · ${E(s.label)}</td><td class="r">${N(s.list)}</td><td class="r">${s.refused_by ? N(s.list - (s.amount || 0)) || '—' : N(s.discount)}</td><td>${E(s.reason || '')}</td><td>${s.refused_by ? '<span class="tag bad">Refused</span>' : '<span class="tag ok">Approved</span>'}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">None yet.</td></tr>'}</tbody></table></div></section>`;
    $$('[data-ok]').forEach((b) => (b.onclick = async () => { const s = D.sales.find((x) => x.id === b.dataset.ok); await LC.decide(s, true); if (s.custom) { const n = (D.notes || []).filter((x) => x.ref === s.id && x.kind === 'custom' && !x.read); if (n.length) await LC.put(n.map((x) => ['notes', Object.assign({}, x, { read: true })])); } toast('Approved'); render(); }));
    $$('[data-no]').forEach((b) => (b.onclick = async () => { await LC.decide(D.sales.find((s) => s.id === b.dataset.no), false); toast('Refused · the attendant will collect the balance'); render(); }));
    $$('[data-cp]').forEach((b) => (b.onclick = () => { const s = D.sales.find((x) => x.id === b.dataset.cp);
      modal(`<h3>Right price for ${E(s.name)}</h3><p class="muted">${E(s.label)} · the attendant took ${M(s.amount)}. If the right price is higher, the difference becomes a balance the attendant collects; if lower, they refund it.</p><div class="fld" style="margin-top:12px"><label for="cpA">Right price (UGX)</label><input id="cpA" type="number" min="0" value="${s.due != null ? s.due : s.amount}"></div><div class="fld"><label for="cpW">Message to the attendant</label><input id="cpW" placeholder="optional"></div><div class="modal-acts"><button class="btn" data-x="close">Close</button><button class="btn primary" data-x="save">Save the price</button></div>`);
      $('#modalIn [data-x="close"]').onclick = closeModal;
      $('#modalIn [data-x="save"]').onclick = async () => { const v = Math.round(+$('#cpA').value || 0); if (!(v > 0)) return toast('Type the price.'); const ts = LC.iso(new Date()); const diff = v - s.amount; const why = $('#cpW').value.trim();
        const w = [['sales', Object.assign({}, s, { status: 'ok', due: v, list: v, refused_by: LC.user.name, refused_at: ts, note: (s.note ? s.note + ' · ' : '') + 'Director set the price to ' + M(v) })], ['notes', { id: 'n' + LC.uid(), ts, to: 'attendant', kind: diff > 0 ? 'demand' : 'refused', ref: s.id, title: diff > 0 ? 'Custom price changed · collect ' + M(diff) + ' more from ' + s.name : diff < 0 ? 'Custom price changed · refund ' + M(-diff) + ' to ' + s.name : 'Custom price approved · ' + s.name, body: s.label + ': the right price is ' + M(v) + '.' + (why ? ' ' + why : ''), read: false }]];
        if (s.booking_id) { const bk = D.bookings.find((x) => x.id === s.booking_id); if (bk) w.push(['bookings', Object.assign({}, bk, { amount: v, list: v })]); }
        (D.notes || []).filter((n) => n.ref === s.id && n.kind === 'custom' && !n.read).forEach((n) => w.push(['notes', Object.assign({}, n, { read: true })]));
        await LC.put(w); toast(diff > 0 ? 'Saved · the attendant will collect ' + M(diff) : 'Saved'); closeModal(); render(); };
    }));
  }

  /* ================= PRICES & STAFF ================= */
  function prices() {
    const p = JSON.parse(JSON.stringify(LC.prices())); const inp = (id, v) => `<input id="${id}" type="number" min="0" step="500" value="${v}">`;
    $('#page').innerHTML = `<section class="grid g2"><div class="card"><div class="card-h"><div><h2>Aerobics Classes</h2><p>Packages run 31 days from the day they are paid</p></div></div><table class="ptab"><tr><th></th><th>Selling price</th><th>Cost price</th></tr><tr><td>Daily session</td><td>${inp('aD', p.aerobics.daily.price)}</td><td>${inp('aDc', p.aerobics.daily.cost)}</td></tr>${p.aerobics.packages.map((k, i) => `<tr><td>${k.sessions} sessions</td><td>${inp('aP' + i, k.price)}</td><td>${inp('aPc' + i, k.cost)}</td></tr>`).join('')}</table>
        <div class="card-h" style="margin:18px 0 10px"><div><h2>Basketball Court</h2><p>Per person</p></div></div><table class="ptab"><tr><th></th><th>Selling price</th><th>Cost price</th></tr><tr><td>Daily</td><td>${inp('bD', p.basketball.daily.price)}</td><td>${inp('bDc', p.basketball.daily.cost)}</td></tr><tr><td>31-day pass</td><td>${inp('bM', p.basketball.monthly.price)}</td><td>${inp('bMc', p.basketball.monthly.cost)}</td></tr></table></div>
      <div class="card"><div class="card-h"><div><h2>Football Turf</h2><p>Timed slots</p></div></div><table class="ptab"><tr><th></th><th>Day · price</th><th>Day · cost</th><th>Evening · price</th><th>Evening · cost</th></tr>${[60, 90, 120].map((m) => `<tr><td>${LC.durLabel(m)}</td><td>${inp('td' + m, p.turf.day[m].price)}</td><td>${inp('tdc' + m, p.turf.day[m].cost)}</td><td>${inp('te' + m, p.turf.evening[m].price)}</td><td>${inp('tec' + m, p.turf.evening[m].cost)}</td></tr>`).join('')}</table>
        <div class="form-grid" style="margin-top:14px"><div class="fld"><label for="tEv">Evening starts at</label><input id="tEv" type="time" value="${p.turf.evening_from || '18:00'}"></div><div class="fld"><label for="tW">Warn before time up (minutes)</label><input id="tW" type="number" min="1" value="${p.turf.warn_min || 5}"></div><div class="fld"><label for="oO">Opens</label><input id="oO" type="time" value="${p.open || '06:00'}"></div><div class="fld"><label for="oC">Closes</label><input id="oC" type="time" value="${p.close || '23:00'}"></div></div>
        <div class="card-h" style="margin:18px 0 10px"><div><h2>Events &amp; Venue Hire</h2><p>Leave 0 to let the attendant type the price agreed with the customer</p></div></div>
        <table class="ptab"><tr><th></th><th>Selling price</th><th>Cost price</th></tr><tr><td>Per hour</td><td>${inp('vH', p.venue.hour.price)}</td><td>${inp('vHc', p.venue.hour.cost)}</td></tr><tr><td>Half day (6 h)</td><td>${inp('vHa', p.venue.half.price)}</td><td>${inp('vHac', p.venue.half.cost)}</td></tr><tr><td>Full day</td><td>${inp('vF', p.venue.full.price)}</td><td>${inp('vFc', p.venue.full.cost)}</td></tr></table>
        <button class="btn primary" id="saveP" style="margin-top:14px">Save prices</button></div></section>
      <section class="card"><div class="sub-h"><div><h2>End of day report</h2><p class="muted" style="margin:2px 0 0">The attendant sends the daily PDF to these WhatsApp numbers. The phone reminds them from the time below.</p></div></div>
        <div class="form-grid" style="margin-top:12px">${LC.owners().concat([{ name: '', phone: '' }]).slice(0, 4).map((o, i) => `<div class="fld"><label for="ow${i}n">Owner ${i + 1} name</label><input id="ow${i}n" value="${E(o.name)}" placeholder="${i > 1 ? 'optional' : ''}"></div><div class="fld"><label for="ow${i}p">WhatsApp number</label><input id="ow${i}p" value="${E(o.phone)}" inputmode="tel" placeholder="07XX XXX XXX"></div>`).join('')}
        <div class="fld"><label for="rT">Remind the attendant from</label><input id="rT" type="time" value="${E(LC.reportTime())}"></div></div>
        <button class="btn primary" id="saveO" style="margin-top:12px">Save report settings</button></section>
      <section class="card"><div class="sub-h"><h2>Staff</h2><button class="btn lime" id="addU">Add a staff login</button></div><div class="tbl-wrap" style="margin-top:12px"><table class="t"><thead><tr><th>Name</th><th>Role</th><th>Logs in with</th><th>Status</th><th></th></tr></thead><tbody>${D.users.map((u) => `<tr><td><b>${E(u.name)}</b></td><td>${u.role === 'director' ? 'Director' : u.role === 'accountant' ? 'Accountant' : 'Till attendant'}</td><td>${u.role === 'director' ? 'Username ' + E(u.username || '') + ' + password; PIN on the till' : u.role === 'accountant' ? 'Username ' + E(u.username || '') + ' + password on the dashboard' : 'PIN on the phone till'}</td><td>${u.active === false ? '<span class="tag bad">Stopped</span>' : '<span class="tag ok">Active</span>'}</td><td><button class="btn sm" data-u="${u.id}">Edit</button></td></tr>`).join('')}</tbody></table></div>
      ${LC.mode === 'demo' ? '<p class="muted" style="margin-top:14px">This is the practice copy kept in this browser. <button class="btn sm" id="resetDemo">Start the practice data again</button></p>' : ''}</section>
      <section class="card danger"><div class="sub-h"><div><h2>Start fresh: delete all practice data</h2><p class="muted" style="margin:2px 0 0">For when practice is over and the real work begins. Only the director can do this.</p></div></div>
        <div class="grid g2" style="margin-top:12px"><div><b>Deleted</b><ul class="dz"><li>Every sale, check-in and receipt</li><li>Memberships and top-ups</li><li>Turf and venue bookings, timers</li><li>Expenses, alerts, discount approvals, event messages</li><li>Customers (unless you untick it)</li></ul></div>
        <div><b>Kept</b><ul class="dz keep"><li>Your director login (${E(LC.user.name)})</li><li>Prices, venue prices, expense types</li><li>The owners' WhatsApp numbers and report time</li><li>Attendants' PINs (unless you tick the box)</li></ul></div></div>
        <div class="tools" style="margin-top:12px">${LC.mode === 'server' ? '<button class="btn" id="dzBackup"><svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>Download a backup first</button>' : ''}<button class="btn bad" id="dzGo">Delete practice data…</button></div></section>`;
    $('#saveP').onclick = async () => {
      const v = (id) => Math.max(0, +$('#' + id).value || 0);
      p.aerobics.daily = { price: v('aD'), cost: v('aDc') }; p.aerobics.packages.forEach((k, i) => { k.price = v('aP' + i); k.cost = v('aPc' + i); });
      p.basketball.daily = { price: v('bD'), cost: v('bDc') }; p.basketball.monthly = { price: v('bM'), cost: v('bMc') };
      [60, 90, 120].forEach((m) => { p.turf.day[m] = { price: v('td' + m), cost: v('tdc' + m) }; p.turf.evening[m] = { price: v('te' + m), cost: v('tec' + m) }; });
      p.venue = { hour: { price: v('vH'), cost: v('vHc') }, half: { price: v('vHa'), cost: v('vHac') }, full: { price: v('vF'), cost: v('vFc') } };
      p.turf.evening_from = $('#tEv').value || '18:00'; p.turf.warn_min = Math.max(1, +$('#tW').value || 5); p.open = $('#oO').value || '06:00'; p.close = $('#oC').value || '23:00';
      await LC.put([['settings', Object.assign({}, D.settings, { prices: p })]]); toast('Prices saved. The till uses them at once.');
    };
    $('#saveO').onclick = async () => {
      const owners = []; for (let i = 0; i < 4; i++) { const n = $('#ow' + i + 'n'), ph = $('#ow' + i + 'p'); if (n && ph && ph.value.trim()) owners.push({ name: n.value.trim() || 'Owner ' + (i + 1), phone: ph.value.trim() }); }
      if (!owners.length) return toast('Keep at least one WhatsApp number.');
      await LC.put([['settings', Object.assign({}, D.settings, { owners, report_time: $('#rT').value || '21:30' })]]); toast('Saved. The daily report goes to ' + owners.length + ' number' + (owners.length > 1 ? 's' : '') + '.'); render();
    };
    $('#addU').onclick = () => userModal(null);
    $$('[data-u]').forEach((b) => (b.onclick = () => userModal(D.users.find((u) => u.id === b.dataset.u))));
    const rd = $('#resetDemo'); if (rd) rd.onclick = () => { LC.resetDemo(); location.reload(); };
    const bk = $('#dzBackup'); if (bk) bk.onclick = async () => { try { const n = await LC.downloadBackup(); toast('Backup saved: ' + n); } catch (e) { toast(e.message); } };
    $('#dzGo').onclick = () => {
      modal(`<h3>Delete all practice data?</h3><p class="muted">This cannot be undone from the screen. ${LC.mode === 'server' ? 'A full backup copy is saved on the computer first (data/backups), just in case.' : ''}</p>
        <label class="chk"><input type="checkbox" id="dzC" checked> Also delete the customer register (practice customers)</label>
        <label class="chk"><input type="checkbox" id="dzS"> Also remove all other staff logins (practice attendants). Add the real attendants again afterwards.</label>
        <div class="fld" style="margin-top:12px"><label for="dzP">Your director password</label><input id="dzP" type="password" autocomplete="current-password"></div>
        <div class="fld"><label for="dzW">Type <b>DELETE</b> to confirm</label><input id="dzW" autocomplete="off" placeholder="DELETE"></div>
        <p class="err" id="dzErr"></p>
        <div class="modal-acts"><button class="btn" data-x="close">Keep the data</button><button class="btn bad solid" id="dzYes" disabled>Delete practice data</button></div>`);
      const chk = () => { $('#dzYes').disabled = !($('#dzW').value.trim().toUpperCase() === 'DELETE' && $('#dzP').value); };
      $('#dzW').oninput = chk; $('#dzP').oninput = chk;
      $('#modalIn [data-x="close"]').onclick = closeModal;
      $('#dzYes').onclick = async () => {
        $('#dzYes').disabled = true; $('#dzErr').textContent = '';
        try {
          const r = await LC.reset({ password: $('#dzP').value, confirm: $('#dzW').value, customers: $('#dzC').checked, staff: $('#dzS').checked });
          closeModal(); COA = null; await refresh();
          modal(`<h3>Done. The system is clean.</h3><p class="muted">Deleted ${N(r.deleted.sales || 0)} sales, ${N(r.deleted.memberships || 0)} memberships, ${N(r.deleted.bookings || 0)} bookings, ${N(r.deleted.expenses || 0)} expenses${r.deleted.customers != null ? ', ' + N(r.deleted.customers) + ' customers' : ''}${r.deleted.staff ? ' and ' + r.deleted.staff + ' staff logins' : ''}.${r.backup ? ' Backup saved as ' + E(r.backup) + '.' : ''}</p><p>Next: check your prices, ${r.deleted.staff ? 'add the real attendants, ' : ''}and set up their phones with the QR code. Attendants log in again on their phones.</p><div class="modal-acts"><a class="btn" href="#phone">Phone setup (QR)</a><button class="btn primary" data-x="ok">Go to the dashboard</button></div>`);
          $('#modalIn [data-x="ok"]').onclick = () => { closeModal(); go('overview'); render(); };
          $('#modalIn a').onclick = closeModal;
        } catch (e) { $('#dzErr').textContent = e.message; $('#dzYes').disabled = false; }
      };
    };
  }
  function userModal(u) {
    const isNew = !u || u._new; u = u || { id: 'u' + LC.uid(), name: '', role: 'attendant', active: true }; const dir = u.role === 'director' || u.role === 'accountant';
    modal(`<h3>${isNew ? 'Add a staff login' : 'Edit ' + E(u.name)}</h3>${isNew ? `<div class="fld" style="margin-top:10px"><label for="uR">Role</label><select id="uR"><option value="attendant"${u.role === 'attendant' ? ' selected' : ''}>Till attendant (phone, PIN)</option><option value="accountant"${u.role === 'accountant' ? ' selected' : ''}>Accountant (dashboard, username + password)</option></select></div>` : `<p class="muted">${u.role === 'accountant' ? 'Accountant' : u.role === 'director' ? 'Director' : 'Till attendant'}</p>`}<div class="form-grid" style="margin-top:10px"><div class="fld"><label for="uN">Name</label><input id="uN" value="${E(u.name)}"></div><div class="fld"><label for="uP">${isNew ? 'PIN (4 digits)' : 'New PIN (leave empty to keep)'}</label><input id="uP" inputmode="numeric" maxlength="6"></div>${dir ? `<div class="fld"><label for="uU">Username</label><input id="uU" value="${E(u.username || '')}"></div><div class="fld"><label for="uW">New password (leave empty to keep)</label><input id="uW" type="password"></div>` : `<div class="fld"><label for="uA">Status</label><select id="uA"><option value="1"${u.active !== false ? ' selected' : ''}>Active</option><option value="0"${u.active === false ? ' selected' : ''}>Stopped (cannot log in)</option></select></div>`}</div>
      <div class="modal-acts"><button class="btn" data-x="close">Close</button><button class="btn primary" data-x="save">Save</button></div>`);
    $$('#modalIn [data-x]').forEach((b) => (b.onclick = async () => {
      if (b.dataset.x === 'close') return closeModal();
      const name = $('#uN').value.trim(); const pin = $('#uP').value.trim(); if (!name) return toast('Type the name.'); if (isNew && u.role === 'attendant' && !/^\d{4,6}$/.test(pin)) return toast('Give a PIN of 4 to 6 digits.');
      if (isNew && u.role === 'accountant') { const un = $('#uU').value.trim(), pw = $('#uW').value; if (!un || pw.length < 6) return toast('Give the accountant a username and a password of at least 6 characters.'); } if (pin && !/^\d{4,6}$/.test(pin)) return toast('The PIN must be 4 to 6 digits.');
      const row = Object.assign({}, u, { name }); if (pin) row.pin = pin; if (dir) { row.username = $('#uU').value.trim() || u.username; const pw = $('#uW').value; if (pw) { if (pw.length < 6) return toast('Use at least 6 characters for the password.'); row.password = pw; if (LC.mode === 'demo') row.pass = pw; } } else row.active = $('#uA').value === '1';
      if (LC.mode === 'demo' && pin && D.users.some((x) => x.id !== u.id && x.pin === pin)) return toast('That PIN is already used by someone else.');
      try { await LC.put([['users', row]]); await refresh(); toast('Saved'); closeModal(); render(); if (isNew && row.role === 'attendant') qrModal(row.name, pin); } catch (e) { toast(e.message); }
    }));
    const rs = $('#uR'); if (rs) rs.onchange = () => { u.role = rs.value; userModal(Object.assign({}, u, { _new: true })); };
    if (u._new) { delete u._new; }
  }

  /* ================= PHONE SETUP (QR) ================= */
  function baseURL(ip) {
    const h = location.hostname;
    if (LC.mode === 'server' && (h === 'localhost' || h === '127.0.0.1') && LC.server && LC.server.lan && LC.server.lan.length) return 'http://' + (ip || LC.server.lan[0]) + ':' + (location.port || LC.server.port) + '/';
    return location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
  }
  const tillURL = (ip) => baseURL(ip) + (LC.mode === 'server' ? 'app' : 'app.html');
  const dashURL = (ip) => baseURL(ip) + (LC.mode === 'server' ? '' : 'dash.html');
  let qrIP = '';
  function phone() {
    const h = location.hostname; const local = LC.mode === 'server' && (h === 'localhost' || h === '127.0.0.1'); const lan = (LC.server && LC.server.lan) || [];
    const t = tillURL(qrIP), d = dashURL(qrIP);
    const steps = (what) => `<ol class="qsteps"><li><b>Open the phone camera</b> (or Google Lens) and point it at the code.</li><li><b>Tap the link</b> that appears. The ${what} opens in the browser.</li><li><b>Make it an app:</b> Android Chrome: menu <b>⋮</b> → <b>Add to Home screen</b> (or <b>Install app</b>). iPhone Safari: <b>Share</b> → <b>Add to Home Screen</b>.</li><li>Next time, tap the <b>La Cadie</b> icon on the home screen.</li></ol>`;
    $('#page').innerHTML = `${local ? `<section class="card qwarn"><b>You opened the dashboard on this computer (localhost).</b> Phones can't use that address, so the codes below use this computer's WiFi address. The phone must be on the same WiFi.${lan.length > 1 ? ` <label>WiFi address: <select class="inp" id="qIP" style="width:auto;display:inline-block">${lan.map((x) => `<option${x === (qrIP || lan[0]) ? ' selected' : ''}>${x}</option>`).join('')}</select></label>` : ''}</section>` : ''}
      ${LC.mode === 'demo' ? '<section class="card qwarn">This is the practice copy, so these codes point to this private preview. On the installed system (La Cadie computer or PythonAnywhere) they point to the real till.</section>' : ''}
      <section class="grid g2">
        <div class="card qcard"><div class="card-h"><div><h2>Put the till on the attendant's phone</h2><p>Scan once, then log in with the attendant's PIN</p></div></div>
          <div class="qwrap"><div class="qbox">${LCQR.svg(t, 240)}<span class="qlab">Phone till</span></div><div>${steps('till')}<div class="qurl"><code id="qT">${E(t)}</code><button class="btn sm" data-copy="qT">Copy link</button></div></div></div></div>
        <div class="card qcard"><div class="card-h"><div><h2>Put the dashboard on your phone</h2><p>For the director: money, alerts and approvals anywhere</p></div></div>
          <div class="qwrap"><div class="qbox">${LCQR.svg(d, 240)}<span class="qlab">Director's dashboard</span></div><div>${steps('dashboard')}<div class="qurl"><code id="qD">${E(d)}</code><button class="btn sm" data-copy="qD">Copy link</button></div></div></div></div>
      </section>
      ${LC.mode === 'server' ? `<section class="card"><div class="sub-h"><div><h2>Counter poster</h2><p class="muted" style="margin:2px 0 0">Print the till QR code on A4 and stick it where the attendant works, so a new phone can be set up in seconds.</p></div><button class="btn primary" id="qPrint"><svg viewBox="0 0 24 24"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/></svg>Print poster</button></div></section>` : ''}`;
    const sel = $('#qIP'); if (sel) sel.onchange = () => { qrIP = sel.value; phone(); };
    $$('[data-copy]').forEach((b) => (b.onclick = async () => { const el = $('#' + b.dataset.copy); try { await navigator.clipboard.writeText(el.textContent); toast('Link copied'); } catch (e) { const r = document.createRange(); r.selectNodeContents(el); const w = getSelection(); w.removeAllRanges(); w.addRange(r); toast('Link selected: press Ctrl+C'); } }));
    const pr = $('#qPrint'); if (pr) pr.onclick = () => printPoster(t);
  }
  function qrModal(name, pin) {
    const t = tillURL(qrIP);
    modal(`<h3>Set up ${E(name)}'s phone</h3><p class="muted">Scan with the phone camera, open the link, then <b>Add to Home screen</b>. ${E(name)} logs in with PIN <b>${E(pin)}</b>.</p><div class="qbox" style="margin:14px auto">${LCQR.svg(t, 230)}</div><p style="text-align:center"><code>${E(t)}</code></p><div class="modal-acts"><a class="btn" href="#phone">More phone set-up</a><button class="btn primary" data-x="close">Done</button></div>`);
    $('#modalIn [data-x]').onclick = closeModal; $('#modalIn a').onclick = closeModal;
  }
  function printPoster(url) {
    let el = $('#printArea'); if (!el) { el = document.createElement('div'); el.id = 'printArea'; document.body.appendChild(el); }
    el.innerHTML = `<img src="img/logo.png" alt="La Cadie" class="pp-logo"><h1>Sports till</h1><p class="pp-sub">Football Turf · Basketball Court · Aerobics Classes · Events &amp; Venue Hire</p><div class="pp-qr">${LCQR.svg(url, 420)}</div><p class="pp-big">Scan with the phone camera</p><ol><li>Tap the link that appears</li><li>Menu ⋮ → <b>Add to Home screen</b> (iPhone: Share → Add to Home Screen)</li><li>Log in with your PIN</li></ol><p class="pp-url">${E(url)}</p>`;
    window.print();
  }

  /* ================= v3.3 · CARDS ================= */
  async function cardModal(id, back) {
    const c = D.customers.find((x) => x.id === id); if (!c) return; const I = LCCARD.info(c, D);
    modal(`<h3>${E(c.name)} · ${E(I.no)}</h3><p class="muted">${E(I.title.charAt(0) + I.title.slice(1).toLowerCase())}${c.phone ? ' · ' + E(c.phone) : ' · no phone yet: add one to send it on WhatsApp'}${c.card_sent ? ' · last sent ' + LC.niceDate(c.card_sent.slice(0, 10)) : ''}</p>
      <div class="card-img" id="cardBig"><span>Making the card…</span></div>
      <div class="modal-acts">${back ? '<button class="btn" data-x="back">Back</button>' : ''}<button class="btn" data-x="save">Save picture</button><button class="btn primary" data-x="send">${svg('whatsapp')}Send on WhatsApp</button></div>`);
    $('#modalIn').style.width = 'min(620px, 100%)';
    try { const u = await LCCARD.dataURL(I); const el = $('#cardBig'); if (el) el.innerHTML = `<img src="${u}" alt="Card ${E(I.no)}">`; } catch (e) { }
    $$('#modalIn [data-x]').forEach((b) => (b.onclick = async () => {
      const x = b.dataset.x; if (x === 'back') return back();
      if (x === 'save') { await LCCARD.save(I); toast('Card saved: ' + LCCARD.fileName(I)); return; }
      try { const r = await LCCARD.share(I); toast(r === 'shared' ? 'Card shared' : 'Card saved. WhatsApp opens: attach the picture from Downloads.'); await LC.put([['customers', Object.assign({}, c, { card_sent: LC.iso(new Date()) })]]); } catch (e) { if (e && e.name !== 'AbortError') toast(e.message); }
    }));
  }
  /* Send cards to people already on the register, one by one (WhatsApp does not allow sending to many at once). */
  function cardQueue(list) {
    let i = 0; const done = [];
    const step = async () => {
      const c = list[i]; if (!c) { modal(`<h3>Cards sent</h3><p class="muted">${done.length} of ${list.length} cards sent.</p><div class="modal-acts"><button class="btn primary" data-x="close">Done</button></div>`); $('#modalIn [data-x]').onclick = () => { closeModal(); render(); }; return; }
      const I = LCCARD.info(c, D);
      modal(`<h3>Send cards · ${i + 1} of ${list.length}</h3><div class="qbar"><i style="width:${(i / list.length) * 100}%"></i></div><p><b>${E(c.name)}</b> · ${E(I.no)} · ${E(c.phone || 'no phone')}</p><div class="card-img" id="cardBig"><span>Making the card…</span></div>
        <div class="modal-acts"><button class="btn" data-x="stop">Stop</button><button class="btn" data-x="skip">Skip</button><button class="btn primary" data-x="send">${svg('whatsapp')}Send and next</button></div>`);
      $('#modalIn').style.width = 'min(620px, 100%)';
      LCCARD.dataURL(I).then((u) => { const el = $('#cardBig'); if (el) el.innerHTML = `<img src="${u}" alt="">`; }).catch(() => { });
      $$('#modalIn [data-x]').forEach((b) => (b.onclick = async () => {
        const x = b.dataset.x; if (x === 'stop') { closeModal(); render(); return; }
        if (x === 'send') { try { await LCCARD.share(I); done.push(c.id); await LC.put([['customers', Object.assign({}, c, { card_sent: LC.iso(new Date()) })]]); } catch (e) { if (e && e.name !== 'AbortError') return toast(e.message); } }
        i++; step();
      }));
    };
    step();
  }

  /* ================= v3.3 · BALANCES OWED (part payments and invoices) ================= */
  const OF = { q: '', src: '' };
  const remind = (ds) => { const d = ds[0]; return 'LA CADIE SPORTS & LEISURE PARK\nHello ' + String(d.name).split(' ')[0] + ', a friendly reminder: you have a balance of ' + M(LC.sum(ds, 'open')) + ' with us.\n' + ds.map((x) => '• ' + LC.debtText(x) + ': ' + M(x.open)).join('\n') + (LC.cardOf(d.cust_id) ? '\nYour card number: ' + LC.cardOf(d.cust_id) : '') + '\nPlease pay at the La Cadie office or till. Thank you!'; };
  const waHref = (phone, text) => { const p = LC.wa(phone); return p ? 'https://wa.me/' + p + '?text=' + encodeURIComponent(text) : ''; };
  function balances() {
    const all = LC.debts(); const t = LC.today();
    const old = all.filter((d) => LC.debtAge(d) > 7); const ppl = new Set(all.map((d) => d.cust_id || d.name)).size;
    $('#page').innerHTML = `<section class="owe-hero"><div><span class="eyebrow">Balances owed to La Cadie</span><div class="big">${M(LC.sum(all, 'open'))}</div><p>${ppl} customer${ppl === 1 ? '' : 's'} · ${all.length} unpaid item${all.length === 1 ? '' : 's'} · part payments and team invoices</p></div>
        <div class="owe-split">${[['Part payments', all.filter((d) => d.src === 'sale'), 'var(--warn-hi)'], ['Team invoices', all.filter((d) => d.src === 'invoice'), 'var(--lime)'], ['Older than 7 days', old, '#ff8a8a']].map(([l, a, c]) => `<div style="--c:${c}"><span>${l}</span><b>${S(LC.sum(a, 'open'))}</b><small>${a.length} item${a.length === 1 ? '' : 's'}</small></div>`).join('')}</div></section>
      <section class="card"><div class="sub-h"><div><h2>Who owes what</h2><p class="muted" style="margin:2px 0 0">Remind the customer on WhatsApp, ask the attendant to collect at the till (it shows on their phone), or record a payment made at the office.</p></div><div class="tools"><button class="btn sm" id="oCsv">Excel (CSV)</button></div></div>
        <div class="tools" style="margin-top:12px"><input class="inp" id="oq" placeholder="Search name, phone or card number…" value="${E(OF.q)}">${sel('oSrc', OF.src, [['', 'Everything owed'], ['sale', 'Part payments'], ['invoice', 'Invoices']])}</div>
        <div class="tbl-wrap" style="margin-top:12px" id="oTbl"></div></section>`;
    const rows = () => LC.search(OF.q, all.filter((d) => !OF.src || d.src === OF.src), (d) => [d.name, d.phone, d.cust_id]);
    const draw = () => {
      const list = rows();
      $('#oTbl').innerHTML = `<table class="t"><thead><tr><th>Card</th><th>Name</th><th>For</th><th>Since</th><th class="r">Days</th><th class="r">Price</th><th class="r">Paid</th><th class="r">Owes</th><th>Asked to collect</th><th></th></tr></thead><tbody>${list.map((d) => { const dem = LC.demandedOn(d.ref); const age = LC.debtAge(d); const wa = waHref(d.phone, remind([d]));
        return `<tr><td><span class="cno-b">${E(LC.cardOf(d.cust_id) || '—')}</span></td><td><b>${E(d.name)}</b><small>${E(d.phone || 'no phone')}</small></td><td>${d.src === 'invoice' ? '<span class="tag mem">Invoice</span> ' : '<span class="tag pend">Part payment</span> '}${E(LC.debtText(d))}</td><td style="white-space:nowrap">${shortDay(d.date)}</td><td class="r">${age > 7 ? `<b class="bad-t">${age}</b>` : age}</td><td class="r">${N(d.due)}</td><td class="r">${N(d.paid)}</td><td class="r"><b>${N(d.open)}</b></td><td>${dem ? '<span class="tag">' + shortDay(dem.ts.slice(0, 10)) + '</span>' : '—'}</td>
          <td><div class="tools nowrap">${wa ? `<a class="btn sm" target="_blank" rel="noopener" href="${wa}" title="Remind on WhatsApp">${svg('whatsapp')}</a>` : ''}<button class="btn sm" data-dem="${E(d.key)}">Ask attendant</button><button class="btn sm good" data-pay="${E(d.key)}">Record payment</button></div></td></tr>`; }).join('') || '<tr><td colspan="10" class="empty">Nothing is owed. Every balance is paid.</td></tr>'}</tbody>${list.length ? `<tfoot><tr><td colspan="5">${list.length} item${list.length === 1 ? '' : 's'}</td><td class="r">${N(LC.sum(list, 'due'))}</td><td class="r">${N(LC.sum(list, 'paid'))}</td><td class="r">${N(LC.sum(list, 'open'))}</td><td colspan="2"></td></tr></tfoot>` : ''}</table>`;
      $$('#oTbl [data-dem]').forEach((b) => (b.onclick = async () => { const d = all.find((x) => x.key === b.dataset.dem); await LC.demand(d); toast('The attendant will see it on the till: collect ' + M(d.open) + ' from ' + d.name); render(); }));
      $$('#oTbl [data-pay]').forEach((b) => (b.onclick = () => payModal(all.find((x) => x.key === b.dataset.pay))));
    };
    $('#oq').oninput = (e) => { OF.q = e.target.value; draw(); };
    $('#oSrc').onchange = (e) => { OF.src = e.target.value; draw(); };
    $('#oCsv').onclick = () => csv('la-cadie-balances-owed.csv', [['Card', 'Name', 'Phone', 'Type', 'For', 'Since', 'Days', 'Price', 'Paid', 'Owes']].concat(rows().map((d) => [LC.cardOf(d.cust_id), d.name, d.phone, d.src === 'invoice' ? 'Invoice' : 'Part payment', LC.debtText(d), d.date, LC.debtAge(d), d.due, d.paid, d.open])));
    draw();
  }
  /* Record money paid for a balance or an invoice at the office (any way of paying; the date can be earlier). */
  function payModal(d, after) {
    const t = LC.today();
    modal(`<h3>Payment from ${E(d.name)}</h3><p class="muted">${E(LC.debtText(d))} · price ${M(d.due)} · paid ${M(d.paid)} · <b>owes ${M(d.open)}</b></p>
      <div class="form-grid" style="margin-top:12px"><div class="fld"><label for="pyA">Amount paid (UGX)</label><input id="pyA" type="number" min="1" value="${d.open}"></div>
      <div class="fld"><label for="pyD">Paid on</label><input id="pyD" type="date" value="${t}" max="${t}"></div>
      <div class="fld"><label for="pyP">Paid by</label><select id="pyP">${Object.entries(LC.PAY).map(([k, l]) => `<option value="${k}">${l}${k === 'cash' ? ' (goes to cash at hand)' : k === 'bank' || k === 'card' ? ' (goes to the bank)' : ''}</option>`).join('')}</select></div>
      <div class="fld"><label for="pyR">Receipt / reference</label><input id="pyR" placeholder="optional"></div></div><p class="hint" id="pyL"></p>
      <div class="modal-acts"><button class="btn" data-x="close">Close</button><button class="btn good" data-x="save">Record payment</button></div>`);
    const left = () => { const v = +$('#pyA').value || 0; $('#pyL').innerHTML = v > d.open ? '<b class="bad-t">More than is owed.</b>' : v ? (v < d.open ? 'Still owed after this: <b>' + M(d.open - v) + '</b>' : '<b class="good-t">Clears it.</b>') : ''; }; $('#pyA').oninput = left; left();
    $('#modalIn [data-x="close"]').onclick = closeModal;
    $('#modalIn [data-x="save"]').onclick = async (ev) => {
      const btn = ev.currentTarget; if (btn.disabled) return;
      const v = Math.round(+$('#pyA').value || 0); if (!(v > 0)) return toast('Type the amount.'); if (v > d.open) return toast('That is more than is owed (' + M(d.open) + ').');
      btn.disabled = true; btn.textContent = 'Saving… please wait';
      try { await LC.payBalance(d, v, $('#pyP').value, $('#pyR').value.trim() ? 'Ref ' + $('#pyR').value.trim() : '', { date: $('#pyD').value, ref: $('#pyR').value.trim() }); } catch (e) { btn.disabled = false; btn.textContent = 'Record payment'; return toast(e.message); }
      toast('Payment recorded · ' + M(v)); closeModal(); if (after) after(); else render();
    };
  }

  /* ================= v3.3 · INVOICES (teams that pay by the month) ================= */
  const IVF = { q: '', st: '' };
  const invT = (i) => LCINV.totals(i, D.sales);
  const invDue = () => (D.invoices || []).filter((i) => i.status !== 'void' && !i.next_id && i.to <= LC.addDays(LC.today(), 3)).sort((a, b) => (a.to < b.to ? -1 : 1));
  function invoices() {
    const t = LC.today(); const mon = LC.month(t); const all = (D.invoices || []).slice().sort((a, b) => (a.date + a.no < b.date + b.no ? 1 : -1)); const live = all.filter((i) => i.status !== 'void');
    const thisM = live.filter((i) => i.date.slice(0, 7) === mon); const paidM = D.sales.filter((s) => s.kind === 'invoice' && s.status !== 'void' && s.date.slice(0, 7) === mon);
    const outst = LC.sum(live.map(invT), 'balance'); const now = live.filter((i) => i.from <= t && i.to >= t); const due = invDue();
    $('#page').innerHTML = `<section class="kpis k4">
        ${kpi('Invoiced this month', M(LC.sum(thisM.map(invT), 'total')), thisM.length + ' invoice' + (thisM.length === 1 ? '' : 's') + ' · ' + LC.monthName(mon), 'var(--navy)', '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z"/><path d="M9 8h6M9 12h6"/>')}
        ${kpi('Collected on invoices', M(LC.sum(paidM, 'amount')), paidM.length + ' payment' + (paidM.length === 1 ? '' : 's') + ' this month', 'var(--good)', '<path d="M3 6h18v12H3z"/><circle cx="12" cy="12" r="3"/>')}
        ${kpi('Still to collect', M(outst), (live.filter((i) => invT(i).balance > 0).length === 1 ? '1 invoice' : live.filter((i) => invT(i).balance > 0).length + ' invoices') + ' not fully paid', 'var(--bad)', '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>')}
        ${kpi('Teams playing on invoice', N(now.length), due.length ? due.length + ' due for the next invoice' : 'none due yet', fc('turf'), '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2.5 19c.4-3 2.6-4.8 5.5-4.8s5.1 1.8 5.5 4.8M13 14.4c.9-.3 1.9-.5 3-.5 2.9 0 5.1 1.8 5.5 4.8"/>')}
      </section>
      ${due.length ? `<section class="card due-card"><div class="card-h"><div><h2>Due for the next invoice</h2><p>Their 31 days end soon. Press <b>Auto-generate</b>: the next month is filled in for you, change anything, then save and send it.</p></div></div>
        <div class="due-list">${due.map((i) => { const T = invT(i); const P = LCINV.period(i); return `<div class="due-row" style="--fc:${fc(i.fac)}"><div><b>${E(i.name)}</b><span>${E(i.no)} · ${shortDay(i.from)} – ${shortDay(i.to)} · ${E(P.state === 'ended' ? 'ended ' + LC.niceDate(i.to) : P.text)}${T.balance ? ' · <b class="bad-t">owes ' + N(T.balance) + '</b>' : ''}</span></div><button class="btn lime" data-auto="${i.id}">${svg('invoices')}Auto-generate ${E(I_MON(LC.addDays(i.to, 1)))}</button></div>`; }).join('')}</div></section>` : ''}
      <section class="card"><div class="sub-h"><div><h2>Invoices</h2><p class="muted" style="margin:2px 0 0">For teams (mostly Football Turf) that pay for 31 days at a time, often in parts. The team can check in on the till during its 31 days.</p></div><div class="tools"><button class="btn lime" id="ivNew"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>New invoice</button><button class="btn sm" id="ivCsv">Excel (CSV)</button></div></div>
        <div class="tools" style="margin-top:12px"><input class="inp" id="ivq" placeholder="Search team, phone, card number or invoice no…" value="${E(IVF.q)}">${sel('ivSt', IVF.st, [['', 'All invoices'], ['unpaid', 'Not yet paid'], ['part', 'Part paid'], ['paid', 'Paid in full'], ['void', 'Cancelled']])}</div>
        <div class="tbl-wrap" style="margin-top:12px" id="ivTbl"></div></section>
      ${isDir() ? `<section class="card"><details><summary class="sum-h">How to pay: the text printed on every invoice</summary><div class="fld" style="margin-top:10px"><textarea id="ivPay" rows="5">${E(LCINV.payText())}</textarea></div><button class="btn sm primary" id="ivPaySave">Save</button></details></section>` : ''}`;
    const rows = () => { const base = all.filter((i) => !IVF.st || LCINV.status(i, invT(i)) === IVF.st); return IVF.q.trim() ? LC.search(IVF.q, base, (i) => [i.name + ' ' + i.no, i.phone, i.cust_id]) : base; };
    const draw = () => {
      const list = rows();
      $('#ivTbl').innerHTML = `<table class="t"><thead><tr><th>Invoice</th><th>Team</th><th>Facility</th><th>Period (31 days)</th><th class="r">Total</th><th class="r">Paid</th><th class="r">Balance</th><th>Progress</th><th>Status</th></tr></thead><tbody>${list.map((i) => { const T = invT(i); const st = LCINV.status(i, T); const P = LCINV.period(i); const pc = T.total ? Math.min(1, T.paid / T.total) : 0;
        return `<tr class="click${st === 'void' ? ' voided' : ''}" data-iv="${i.id}"><td><b>${E(i.no)}</b><small>${shortDay(i.date)}</small></td><td><b>${E(i.name)}</b><small>${E(LC.cardOf(i.cust_id) || '')}${i.phone ? ' · ' + E(i.phone) : ''}</small></td><td><span class="tag"><i style="background:${fc(i.fac)}"></i>${E((LC.FAC[i.fac] || {}).short || '')}</span></td><td style="white-space:nowrap">${shortDay(i.from)} – ${shortDay(i.to)}<small>${E(P.text)}</small></td><td class="r">${N(T.total)}</td><td class="r">${N(T.paid)}</td><td class="r"><b>${T.balance ? N(T.balance) : '—'}</b></td><td><div class="pbar" style="min-width:90px"><i style="width:${(pc * 100).toFixed(0)}%;background:${pc >= 1 ? 'var(--good)' : fc(i.fac)}"></i></div><small>${Math.round(pc * 100)}%</small></td><td><span class="tag ${st === 'paid' ? 'ok' : st === 'part' ? 'pend' : 'bad'}">${E(LCINV.STATUS[st][0].toLowerCase().replace(/^\w/, (x) => x.toUpperCase()))}</span>${LCINV.overdue(i, T) ? '<small class="bad-t">overdue</small>' : ''}${i.next_id ? '<small>next made</small>' : ''}</td></tr>`; }).join('') || '<tr><td colspan="9" class="empty">No invoices yet. Press New invoice for a team that pays by the month.</td></tr>'}</tbody>${list.length ? `<tfoot><tr><td colspan="4">${list.length} invoice${list.length === 1 ? '' : 's'}</td><td class="r">${N(LC.sum(list.map(invT), 'total'))}</td><td class="r">${N(LC.sum(list.map(invT), 'paid'))}</td><td class="r">${N(LC.sum(list.filter((i) => i.status !== 'void').map(invT), 'balance'))}</td><td colspan="2"></td></tr></tfoot>` : ''}</table>`;
      $$('#ivTbl tr[data-iv]').forEach((tr) => (tr.onclick = () => invView(D.invoices.find((x) => x.id === tr.dataset.iv))));
    };
    $('#ivq').oninput = (e) => { IVF.q = e.target.value; draw(); };
    $('#ivSt').onchange = (e) => { IVF.st = e.target.value; draw(); };
    $('#ivNew').onclick = () => invEdit(LCINV.draft(D, {}), true);
    $$('[data-auto]').forEach((b) => (b.onclick = () => invAuto(D.invoices.find((x) => x.id === b.dataset.auto))));
    $('#ivCsv').onclick = () => csv('la-cadie-invoices.csv', [['Invoice', 'Date', 'Team', 'Card', 'Phone', 'Facility', 'From', 'To', 'Total', 'Paid', 'Balance', 'Status']].concat(rows().map((i) => { const T = invT(i); return [i.no, i.date, i.name, LC.cardOf(i.cust_id), i.phone, (LC.FAC[i.fac] || {}).name, i.from, i.to, T.total, T.paid, T.balance, LCINV.status(i, T)]; })));
    const ps = $('#ivPaySave'); if (ps) ps.onclick = async () => { await LC.put([['settings', Object.assign({}, D.settings, { invoice_pay: $('#ivPay').value.trim() || LCINV.DEFAULT_PAY })]]); toast('Saved. New invoices show it.'); };
    draw();
  }
  const I_MON = (d) => LC.parse(d).toLocaleString('en-GB', { month: 'short', year: 'numeric' });
  function invAuto(prev) { const d = LCINV.draft(D, { prev }); invEdit(d, true, prev); }
  /* The invoice on screen, with everything the director does with it. */
  function invView(inv) {
    inv = D.invoices.find((x) => x.id === inv.id) || inv; const T = invT(inv); const voided = inv.status === 'void';
    const livePays = D.sales.filter((s) => s.inv_id === inv.id && s.status !== 'void');
    modal(`${voided && livePays.length && isDir() ? `<div class="paybox inv-warn"><div><b>This invoice is cancelled, but ${livePays.length} payment${livePays.length === 1 ? '' : 's'} of ${M(LC.sum(livePays, 'amount'))} still count as money in.</b><p class="muted" style="margin:4px 0 0;font-size:12.5px">Receipts ${E(livePays[0].no)}${livePays.length > 1 ? ' to ' + E(livePays[livePays.length - 1].no) : ''}. Cancel them if the money was not really received.</p></div><button class="btn bad" data-x="vpays">Cancel these ${livePays.length} payments</button></div>` : ''}<div class="inv-wrap">${LCINV.html(inv, D)}</div>${historyHTML(inv)}
      <div class="modal-acts inv-acts"><button class="btn" data-x="close">Close</button>${voided ? '' : `<button class="btn bad" data-x="void">Cancel invoice</button><button class="btn" data-x="edit">Edit</button>${!inv.next_id ? `<button class="btn" data-x="next">${svg('invoices')}Auto-generate next</button>` : ''}${T.balance ? '<button class="btn good" data-x="pay">Record a payment</button>' : ''}`}<button class="btn" data-x="pdf">Download PDF</button><button class="btn primary" data-x="wa">${svg('whatsapp')}Send PDF on WhatsApp</button></div>`);
    $('#modalIn').style.width = 'min(900px, 100%)';
    $$('#modalIn [data-x]').forEach((b) => (b.onclick = async () => {
      const x = b.dataset.x; if (x === 'close') return closeModal();
      if (x === 'pdf') { const blob = await LCINV.pdf(inv, D); LCINV.download(blob, LCINV.fileName(inv)); return toast('PDF ready: ' + LCINV.fileName(inv)); }
      if (x === 'wa') { try { const r = await LCINV.share(inv, D); toast(r === 'shared' ? 'Invoice shared' : 'PDF saved. WhatsApp opens: attach the PDF from Downloads.'); await LC.put([['invoices', Object.assign({}, inv, { sent: LC.iso(new Date()) })]]); } catch (e) { if (e && e.name !== 'AbortError') toast(e.message); } return; }
      if (x === 'edit') return invEdit(JSON.parse(JSON.stringify(inv)), false);
      if (x === 'next') return invAuto(inv);
      if (x === 'pay') { const d = LC.debts().find((y) => y.key === 'i:' + inv.id) || { key: 'i:' + inv.id, src: 'invoice', ref: inv.id, no: inv.no, cust_id: inv.cust_id, name: inv.name, phone: inv.phone, fac: inv.fac, what: inv.title, date: inv.date, from: inv.from, to: inv.to, due: T.total, paid: T.paid, open: T.balance }; return payModal(d, () => invView(inv)); }
      if (x === 'vpays') return bulkVoid(livePays, 'Invoice ' + inv.no + ' was cancelled' + (inv.void_reason ? ': ' + inv.void_reason : ''), () => invView(inv));
      if (x === 'void') return invVoid(inv, livePays);
    }));
  }
  /* Cancel an invoice: asks whether its payments go too (one click), so cancelled money never keeps counting. */
  function invVoid(inv, pays) {
    const tot = LC.sum(pays, 'amount');
    modal(`<h3>Cancel invoice ${E(inv.no)}</h3><p class="muted">${E(inv.name)} · ${shortDay(inv.from)} – ${shortDay(inv.to)} · ${M(invT(inv).total)}</p>
      <div class="fld" style="margin-top:12px"><label for="ivWhy">Why is it cancelled?</label><input id="ivWhy" placeholder="e.g. wrongly done, made twice"></div>
      ${pays.length ? `<div class="paybox" style="display:block"><b>${pays.length} payment${pays.length === 1 ? '' : 's'} of ${M(tot)} ${pays.length === 1 ? 'was' : 'were'} recorded on this invoice.</b>
        <label class="chk"><input type="checkbox" id="ivAlso" checked><span><b>Also cancel ${pays.length === 1 ? 'this payment' : 'these ' + pays.length + ' payments'}</b> (recorded by mistake, the money was not really received). Untick only if the money was really received and must still count.</span></label></div>` : ''}
      <div class="modal-acts"><button class="btn" data-x="close">Close</button><button class="btn bad" data-x="go" id="ivGo">Cancel invoice${pays.length ? ' and its ' + pays.length + ' payment' + (pays.length === 1 ? '' : 's') : ''}</button></div>`);
    $('#modalIn').style.width = '';
    const al = $('#ivAlso'); if (al) al.onchange = () => { $('#ivGo').textContent = al.checked ? 'Cancel invoice and its ' + pays.length + ' payment' + (pays.length === 1 ? '' : 's') : 'Cancel the invoice only (keep the money)'; };
    $('#modalIn [data-x="close"]').onclick = () => invView(inv);
    $('#ivGo').onclick = async (e) => {
      const b = e.currentTarget; const why = $('#ivWhy').value.trim(); if (!why) return toast('Give the reason.');
      const also = pays.length && $('#ivAlso') && $('#ivAlso').checked;
      b.disabled = true; b.textContent = 'Cancelling…';
      if (also) await backupFirst('before_invoice_cancel');
      const w = []; const m = inv.member_id && D.memberships.find((y) => y.id === inv.member_id); if (m) w.push(['memberships', Object.assign({}, m, { status: 'void' })]);
      if (inv.prev_id) { const p = D.invoices.find((y) => y.id === inv.prev_id); if (p && p.next_id === inv.id) w.push(['invoices', Object.assign({}, p, { next_id: null })]); }
      try {
        if (also) await putMany(pays.flatMap((s) => voidWrites(s, 'Invoice ' + inv.no + ' was cancelled: ' + why)));
        await LC.editRec('invoices', inv, { status: 'void', void_reason: why }, w);
      } catch (er) { b.disabled = false; b.textContent = 'Try again'; return toast(er.message); }
      toast('Invoice ' + inv.no + ' cancelled' + (also ? ' with its ' + pays.length + ' payment' + (pays.length === 1 ? '' : 's') + ' (' + M(tot) + ')' : '')); closeModal(); await refresh(); render();
    };
  }

  /* Make or change an invoice. */
  function invEdit(inv, isNew, prev) {
    const st = { inv, isNew, cq: '', newTeam: !inv.cust_id && !inv.name };
    const lineRows = () => inv.lines.map((l, k) => `<tr><td><input class="inp" data-ld="${k}" value="${E(l.desc)}"></td><td><input class="inp" data-lq="${k}" type="number" min="0" step="any" value="${E(l.qty)}" style="width:70px"></td><td><input class="inp" data-lu="${k}" type="number" min="0" value="${E(l.unit)}" style="width:130px"></td><td class="r"><b>${N((+l.qty || 0) * (+l.unit || 0))}</b></td><td>${inv.lines.length > 1 ? `<button class="btn sm bad" data-lx="${k}">×</button>` : ''}</td></tr>`).join('');
    const team = () => { const c = inv.cust_id && D.customers.find((x) => x.id === inv.cust_id);
      if (c) return `<div class="known-d"><b>${E(c.name)}</b> <span class="tag mem">${E(LC.cardNo(c) || 'new number')}</span><span class="muted"> · ${E(c.phone || 'no phone')} · ${E(LC.CTYPES[c.ctype] || '')}${LC.owes(c.id) ? ' · <b class="bad-t">owes ' + N(LC.owes(c.id)) + '</b>' : ''}</span>${isNew && !prev ? ' <button class="btn sm" id="tChange">Change</button>' : ''}</div>`;
      return `<div class="fld"><label for="tq">Team already on the register? Search name, phone or card number</label><input id="tq" class="inp" value="${E(st.cq)}" placeholder="e.g. Kanan FC or 1023" autocomplete="off"><div id="tqRes"></div></div>
        <div class="form-grid"><div class="fld"><label for="tN">New team name</label><input id="tN" value="${E(inv.name)}"></div><div class="fld"><label for="tP">Phone (WhatsApp)</label><input id="tP" value="${E(inv.phone)}"></div><div class="fld"><label for="tC">Contact person</label><input id="tC" value="${E(inv.contact || '')}"></div><div class="fld"><label for="tT">Type</label><select id="tT">${Object.entries(LC.CTYPES).map(([k, l]) => `<option value="${k}"${inv.ctype === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div><div class="fld"><label for="tH">Players</label><input id="tH" type="number" min="1" value="${inv.heads || 15}"></div></div><div id="tDup"></div>`; };
    const totals = () => { const sub = inv.lines.reduce((a, l) => a + Math.round((+l.qty || 0) * (+l.unit || 0)), 0); const tot = Math.max(0, sub - (+inv.discount || 0)); return { sub, tot }; };
    const draw = () => {
      const T = totals(); const P = LCINV.period(inv);
      modal(`<h3>${isNew ? (prev ? 'Next invoice for ' + E(inv.name) : 'New invoice') : 'Edit ' + E(inv.no)}</h3><p class="muted">${prev ? 'Filled in from ' + E(prev.no) + ': the next 31 days start ' + LC.niceDate(inv.from) + '. Change anything, then save.' : 'Invoice ' + E(inv.no) + '. The 31 days count from the start date, whether the team plays or not.'}</p>
        <h4 class="ie-h">1 · Team</h4><div id="ieTeam">${team()}</div>
        <h4 class="ie-h">2 · Facility and the 31 days</h4><div class="form-grid">
          <div class="fld"><label for="iF">Facility</label><select id="iF">${LC.FACS.map((f) => `<option value="${f}"${inv.fac === f ? ' selected' : ''}>${LC.FAC[f].name}</option>`).join('')}</select></div>
          <div class="fld" style="grid-column:span 2"><label for="iTi">What it is for</label><input id="iTi" value="${E(inv.title || '')}"></div>
          <div class="fld"><label for="iFr">Start date (day 1)</label><input id="iFr" type="date" value="${inv.from}"></div><div class="fld"><label for="iTo">Last day</label><input id="iTo" type="date" value="${inv.to}"></div>
          <div class="fld"><label for="iDu">Pay by</label><input id="iDu" type="date" value="${inv.due_date || inv.from}"></div><div class="fld"><label for="iDa">Invoice date</label><input id="iDa" type="date" value="${inv.date}"></div>
          <div class="fld" style="grid-column:span 2"><label for="iSc">When they play (shown on the invoice)</label><input id="iSc" value="${E(inv.schedule || '')}" placeholder="e.g. Tue & Thu · 18:00–20:00"></div>
          <div class="fld"><label for="iMi">Time on the turf each visit</label><select id="iMi">${[60, 90, 120, 150, 180, 240].map((m) => `<option value="${m}"${+inv.mins === m ? ' selected' : ''}>${LC.durLabel(m)}</option>`).join('')}</select></div></div>
        <p class="hint">${P.all} days · ${E(P.text)}. <label class="chk" style="display:inline-flex;margin:0 0 0 8px"><input type="checkbox" id="iMe"${inv.member !== false && inv.fac !== 'venue' ? ' checked' : ''}> The team checks in on the till during these days</label></p>
        <h4 class="ie-h">3 · What they pay for</h4><div class="tbl-wrap"><table class="t ie-t"><thead><tr><th>Description</th><th>Qty</th><th>Unit price (UGX)</th><th class="r">Amount</th><th></th></tr></thead><tbody id="ieLines">${lineRows()}</tbody></table></div>
        <div class="tools" style="margin-top:8px"><button class="btn sm" id="ieAdd">+ Add a line</button><span class="muted" style="margin-left:auto">Discount (UGX)</span><input class="inp" id="iDi" type="number" min="0" value="${inv.discount || 0}" style="max-width:130px"></div>
        <div class="ie-tot"><span>Subtotal <b id="ieSub">${N(T.sub)}</b></span><span>Total <b id="ieTot">UGX ${N(T.tot)}</b></span></div>
        ${isNew ? `<h4 class="ie-h">4 · Paid now? <small class="muted">(part payments are fine)</small></h4><div class="form-grid"><div class="fld"><label for="iPa">Amount paid now (UGX)</label><input id="iPa" type="number" min="0" placeholder="0 = nothing yet"></div><div class="fld"><label for="iPp">Paid by</label><select id="iPp">${Object.entries(LC.PAY).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div><div class="fld"><label for="iPr">Reference</label><input id="iPr" placeholder="optional"></div></div>` : ''}
        <div class="fld" style="margin-top:10px"><label for="iNo">Note on the invoice (optional)</label><input id="iNo" value="${E(inv.notes || '')}"></div>
        <div class="modal-acts"><button class="btn" data-x="close">Close</button><button class="btn primary" data-x="save">${isNew ? 'Save invoice' : 'Save changes'}</button></div>`);
      $('#modalIn').style.width = 'min(860px, 100%)'; wire();
    };
    const keep = () => {
      const v = (id) => { const el = $('#' + id); return el ? el.value : undefined; };
      if (v('tN') !== undefined) { inv.name = v('tN').trim(); inv.phone = v('tP').trim(); inv.contact = v('tC').trim(); inv.ctype = v('tT'); inv.heads = Math.max(1, +v('tH') || 1); }
      inv.fac = v('iF'); inv.title = v('iTi'); inv.from = v('iFr') || inv.from; inv.to = v('iTo') || inv.to; inv.due_date = v('iDu') || inv.from; inv.date = v('iDa') || inv.date; inv.schedule = v('iSc'); inv.mins = +v('iMi') || 120; inv.member = $('#iMe').checked; inv.discount = Math.max(0, +v('iDi') || 0); inv.notes = v('iNo');
      $$('#ieLines [data-ld]').forEach((x) => (inv.lines[+x.dataset.ld].desc = x.value)); $$('#ieLines [data-lq]').forEach((x) => (inv.lines[+x.dataset.lq].qty = +x.value || 0)); $$('#ieLines [data-lu]').forEach((x) => (inv.lines[+x.dataset.lu].unit = Math.max(0, Math.round(+x.value || 0))));
    };
    const retotal = () => { keep(); const T = totals(); $('#ieSub').textContent = N(T.sub); $('#ieTot').textContent = 'UGX ' + N(T.tot); $$('#ieLines tr').forEach((tr, k) => { const l = inv.lines[k]; const c = tr.querySelector('td.r b'); if (c) c.textContent = N((+l.qty || 0) * (+l.unit || 0)); }); };
    const wire = () => {
      $('#modalIn [data-x="close"]').onclick = closeModal;
      const tq = $('#tq'); if (tq) { const run = () => { const q = tq.value; st.cq = q; const list = q.trim() ? LC.findCustomers(q, 6) : []; $('#tqRes').innerHTML = list.map((c) => `<button type="button" class="pickc" data-pc="${c.id}"><b>${E(c.name)}</b> <span class="tag mem">${E(LC.cardNo(c) || '')}</span><small>${E(c.phone || '')} · ${E(LC.CTYPES[c.ctype] || '')}</small></button>`).join('') || (q.trim() ? '<p class="hint">No one found. Type the new team below.</p>' : ''); $$('#tqRes [data-pc]').forEach((b) => (b.onclick = () => { keep(); const c = D.customers.find((x) => x.id === b.dataset.pc); Object.assign(inv, { cust_id: c.id, name: c.name, phone: c.phone || '', contact: c.contact || '', ctype: c.ctype || 'club', heads: c.heads || inv.heads }); draw(); })); }; tq.oninput = run; run(); }
      const tN = $('#tN'); if (tN) { const dup = () => { const ds = LC.dupes(tN.value, $('#tP').value); $('#tDup').innerHTML = ds.length ? `<div class="paybox"><b>Already on the register: ${ds.map((x) => E(x.c.name) + ' (' + E(LC.cardNo(x.c)) + ')').join(', ')}</b><button class="btn sm" data-pc2="${ds[0].c.id}">Use ${E(ds[0].c.name)}</button></div>` : ''; const b = $('#tDup [data-pc2]'); if (b) b.onclick = () => { keep(); const c = D.customers.find((x) => x.id === b.dataset.pc2); Object.assign(inv, { cust_id: c.id, name: c.name, phone: c.phone || '', contact: c.contact || '', ctype: c.ctype || 'club', heads: c.heads || inv.heads }); draw(); }; }; tN.oninput = dup; $('#tP').oninput = dup; }
      const tc = $('#tChange'); if (tc) tc.onclick = () => { keep(); inv.cust_id = null; inv.name = ''; inv.phone = ''; draw(); };
      $('#iFr').onchange = () => { keep(); inv.to = LC.memberEnd(inv.from); inv.due_date = inv.from; inv.lines[0].desc = LCINV.stripMonth(inv.lines[0].desc) + ' (' + LCINV.monthWord(inv) + ')'; draw(); };
      $('#iTo').onchange = () => { keep(); draw(); };
      $('#iF').onchange = () => { const old = inv.fac; keep(); if (inv.title === LCINV.TITLES[old]) inv.title = LCINV.TITLES[inv.fac]; if (inv.fac === 'venue') inv.member = false; draw(); };
      $$('#ieLines input, #iDi').forEach((x) => (x.oninput = retotal));
      $$('#ieLines [data-lx]').forEach((b) => (b.onclick = () => { keep(); inv.lines.splice(+b.dataset.lx, 1); draw(); }));
      $('#ieAdd').onclick = () => { keep(); inv.lines.push({ desc: '', qty: 1, unit: 0 }); draw(); };
      $('#modalIn [data-x="save"]').onclick = async (ev) => { const btn = ev.currentTarget; if (btn.disabled) return; keep(); btn.disabled = true; const t0 = btn.textContent; btn.textContent = 'Saving… please wait'; try { const saved = await invSave(inv, isNew, prev); toast(isNew ? 'Invoice ' + saved.no + ' saved' : 'Invoice changed'); invView(saved); } catch (e) { btn.disabled = false; btn.textContent = t0; toast(e.message); } };
    };
    draw();
  }
  async function invSave(inv, isNew, prev) {
    const t = LC.today(); const ts = LC.iso(new Date()); const by = LC.user.name; const w = [];
    if (!inv.name || !inv.name.trim()) throw new Error('Choose the team or type the new team name.');
    if (!inv.from || !inv.to || inv.to < inv.from) throw new Error('Check the start date and the last day.');
    if (!(inv.lines || []).some((l) => (+l.qty || 0) * (+l.unit || 0) > 0)) throw new Error('Type what they pay (a line with a price).');
    inv.lines = inv.lines.filter((l) => String(l.desc || '').trim() || (+l.qty || 0) * (+l.unit || 0));
    let c = inv.cust_id && D.customers.find((x) => x.id === inv.cust_id);
    if (!c) { c = { id: 'c' + LC.uid(), name: inv.name.trim(), phone: inv.phone || '', ctype: inv.ctype || 'club', heads: inv.heads || 1, contact: inv.contact || '', ts, by, cno: LC.nextCno() }; w.push(['customers', c]); inv.cust_id = c.id; }
    else if ((inv.phone && !c.phone) || (inv.contact && !c.contact)) w.push(['customers', Object.assign({}, c, { phone: c.phone || inv.phone, contact: c.contact || inv.contact })]);
    // the team appears on the till for check-in during its 31 days
    let m = inv.member_id && D.memberships.find((x) => x.id === inv.member_id);
    if (inv.member !== false && inv.fac !== 'venue') {
      const base = { cust_id: inv.cust_id, name: inv.name, phone: inv.phone, ctype: inv.ctype, heads: inv.heads || 1, fac: inv.fac, plan: 'team_month', label: 'Team membership · ' + LCINV.monthWord(inv), sessions: null, from: inv.from, to: inv.to, month: LC.month(inv.from), inv_id: inv.id, amount: 0, status: inv.to < t ? 'expired' : 'active' };
      m = m ? Object.assign({}, m, base) : Object.assign({ id: 'm' + LC.uid(), used: 0, visits: 0, ts, by }, base);
      inv.member_id = m.id; w.push(['memberships', m]);
    } else if (m) { w.push(['memberships', Object.assign({}, m, { status: 'void' })]); inv.member_id = null; }
    let saved;
    if (isNew) {
      saved = Object.assign({}, inv, { ts, by, status: 'open' }); w.unshift(['invoices', saved]);
      if (prev) w.push(['invoices', Object.assign({}, prev, { next_id: saved.id })]);
      (D.notes || []).filter((n) => n.kind === 'invdue' && prev && n.ref === prev.id && !n.read).forEach((n) => w.push(['notes', Object.assign({}, n, { read: true })]));
      await LC.put(w);
      const pa = Math.round(+($('#iPa') && $('#iPa').value) || 0);
      if (pa > 0) { const T = LCINV.totals(saved, D.sales); await LC.payBalance({ key: 'i:' + saved.id, src: 'invoice', ref: saved.id, no: saved.no, cust_id: saved.cust_id, name: saved.name, phone: saved.phone, fac: saved.fac, what: saved.title, date: saved.date, from: saved.from, to: saved.to, due: T.total, paid: 0, open: T.total }, Math.min(pa, T.total), $('#iPp').value, '', { ref: $('#iPr').value.trim() }); }
    } else {
      const old = D.invoices.find((x) => x.id === inv.id); const ch = {}; ['name', 'phone', 'contact', 'ctype', 'heads', 'fac', 'title', 'from', 'to', 'due_date', 'date', 'schedule', 'mins', 'member', 'discount', 'notes', 'lines', 'member_id', 'cust_id'].forEach((k) => { if (JSON.stringify(inv[k]) !== JSON.stringify(old[k])) ch[k] = inv[k]; });
      if (!Object.keys(ch).length && !w.length) throw new Error('Nothing was changed.');
      saved = await LC.editRec('invoices', old, ch, w);
    }
    if (LC.mode === 'server') { try { await refresh(); } catch (e) { } }
    return D.invoices.find((x) => x.id === saved.id) || saved;
  }

  /* ================= v3.3 · OWNER'S EQUITY ================= */
  const EQ = { kind: '1525' };
  function equityCardHTML() {
    const Q = LC.equity(D); const pct = Q.credited ? Q.spent / Q.credited : 0;
    return `<div class="card eqcard"><div class="card-h"><div><h2>Owner's equity</h2><p>The owner's own money put into La Cadie, and what it bought</p></div><a class="btn sm" href="#equity">Open</a></div>
      ${Q.rows.length ? `<div class="eq-top"><div class="eq-ring">${Charts.ring(pct, cssVar('--teal'), 104, Math.round(pct * 100) + '%')}<span>used</span></div><div class="eq-tiles"><div><span>Credited</span><b>${S(Q.credited)}</b></div><div><span>Spent</span><b>${S(Q.spent)}</b></div><div class="hi"><span>Balance left</span><b>${S(Q.balance)}</b></div></div></div>
        <div class="mini-list">${Q.rows.slice(-4).reverse().map((r) => `<div><span>${shortDay(r.date)} · ${E(r.details || r.cat)}</span><b class="${r.in ? 'good-t' : ''}">${r.in ? '+' + N(r.in) : '−' + N(r.out)}</b></div>`).join('')}</div>`
      : `<p class="muted">Nothing recorded yet. ${isDir() ? 'Credit the money the owner puts in, then record what it is spent on (sand, building, equipment…). The balance shows here.' : ''}</p><a class="btn lime" href="#equity">${svg('equity')}Set up the owner's equity</a>`}</div>`;
  }
  function equity() {
    const Q = LC.equity(D); const t = LC.today(); const bud = (D.settings && D.settings.equity_budget) || []; const pct = Q.credited ? Q.spent / Q.credited : 0;
    const plan = LC.sum(bud, 'amount');
    $('#page').innerHTML = `<section class="eq-hero"><div class="eq-hero-in"><div><span class="eyebrow">Owner's equity fund · La Cadie investment</span><div class="big">${M(Q.balance)}</div><p>left of the owner's money · credited ${M(Q.credited)} · spent ${M(Q.spent)} (${Math.round(pct * 100)}%)</p>
        <div class="eq-bar"><i style="width:${Math.min(100, pct * 100).toFixed(1)}%"></i></div><div class="eq-bar-l"><span>Spent ${S(Q.spent)}</span><span>Left ${S(Q.balance)}</span></div></div>
        <div class="hero-ring">${Charts.ring(1 - Math.min(1, pct), cssVar('--lime'), 124, Math.round((1 - Math.min(1, pct)) * 100) + '%')}<div>still to spend</div></div></div></section>
      <section class="kpis k4">${kpi('Money credited', M(Q.credited), (Q.rows.filter((r) => r.in).length === 1 ? 'once' : Q.rows.filter((r) => r.in).length + ' times') + ' the owner put money in', 'var(--good)', '<path d="M12 19V5M5 12l7-7 7 7"/>')}${kpi('Invested / spent', M(Q.spent), Q.rows.filter((r) => r.out).length + ' purchases and payments', 'var(--warn-hi)', '<path d="M12 5v14M5 12l7 7 7-7"/>')}${kpi('Balance left', M(Q.balance), 'in the owner\'s equity fund', 'var(--teal)', '<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6M5 12v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-6"/>')}${kpi("Owner's capital (3000)", M(Q.capital), 'everything the owner put in, also straight into the bank', 'var(--navy)', '<path d="M3 9.5 12 4l9 5.5"/><path d="M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3 20h18"/>')}</section>
      <section class="grid g2">
        <div class="card"><div class="card-h"><div><h2>Credit the equity account</h2><p>Money the owner puts in from his own pocket to build and equip La Cadie.</p></div></div>
          <form id="eqIn" class="form-grid" novalidate><div class="fld"><label for="eiD">Date</label><input id="eiD" type="date" value="${t}" max="${t}"></div><div class="fld"><label for="eiA">Amount (UGX)</label><input id="eiA" type="number" min="0" step="1000" placeholder="e.g. 10000000"></div>
            <div class="fld" style="grid-column:1/-1"><label for="eiN">Where the money comes from</label><input id="eiN" placeholder="e.g. Owner's savings · loan from family"></div><button class="btn good" type="submit">${svg('equity')}Credit the account</button></form>
          <div class="eq-how"><div><b>1</b><span>Credit the money the owner puts in</span></div><i></i><div><b>2</b><span>Record what it buys: sand, cement, lights…</span></div><i></i><div><b>3</b><span>The balance left shows here and on the Overview</span></div></div>
          <p class="hint" style="margin-top:10px">Running costs paid with the owner's money can also be entered on the Expenses page with <b>Paid from: ${E(LC.acctLabel(LC.EQUITY_FUND))}</b>. They come off this balance too.</p></div>
        <div class="card"><div class="card-h"><div><h2>Spend from the equity account</h2><p>What the owner's money bought. It comes off the balance at once.</p></div></div>
          <form id="eqOut" class="form-grid" novalidate><div class="fld"><label for="eoD">Date</label><input id="eoD" type="date" value="${t}" max="${t}"></div><div class="fld"><label for="eoA">Amount (UGX)</label><input id="eoA" type="number" min="0" step="1000" placeholder="e.g. 200000"></div>
            <div class="fld" style="grid-column:1/-1"><label for="eoW">What was bought</label><input id="eoW" placeholder="e.g. Sand, 2 trips for the basketball court"></div>
            <div class="fld" style="grid-column:span 2"><label for="eoK">Type</label><select id="eoK"><optgroup label="Building and equipment (kept as assets)">${LC.EQUITY_SPEND.map(([k, l]) => `<option value="${k}"${EQ.kind === k ? ' selected' : ''}>${E(l)}</option>`).join('')}</optgroup><optgroup label="Running costs (an expense)">${LC.expenseAccounts().map((a) => `<option value="${a.code}"${EQ.kind === a.code ? ' selected' : ''}>${a.code} · ${E(a.name)}</option>`).join('')}</optgroup></select></div>
            ${bud.length ? `<div class="fld"><label for="eoB">Budget line</label><select id="eoB"><option value="">—</option>${bud.map((b) => `<option value="${E(b.id)}">${E(b.name)}</option>`).join('')}</select></div>` : ''}
            <div class="fld"><label for="eoF">For</label><select id="eoF">${facOpts('general')}</select></div><div class="fld"><label for="eoR">Supplier / receipt</label><input id="eoR" placeholder="optional"></div>
            <div class="fld"><label>Balance after this</label><b class="big-n" id="eoL">${M(Q.balance)}</b></div><button class="btn primary" type="submit">Record the spending</button></form></div>
      </section>
      <section class="grid g12">
        <div class="card"><div class="card-h"><div><h2>Budget plan</h2><p>${bud.length ? 'Planned ' + M(plan) + ' · spent against the plan ' + M(LC.sum(bud.map((b) => ({ v: Q.byBud[b.id] || 0 })), 'v')) : 'Optional: what the owner plans to spend on each part of the park.'}</p></div></div>
          <div id="eqBud"></div>${isDir() ? `<div class="tools" style="margin-top:10px"><input class="inp" id="ebN" placeholder="e.g. Basketball court floor"><input class="inp" id="ebA" type="number" min="0" placeholder="Planned UGX" style="max-width:150px"><button class="btn sm" id="ebAdd">Add</button></div>` : ''}
          <div class="card-h" style="margin:18px 0 8px"><div><h2>Spent on</h2></div></div><div id="eqCat"></div></div>
        <div class="card"><div class="card-h"><div><h2>Equity account statement</h2><p>Like a bank statement: money credited, money spent, balance after each line · click a line to correct or cancel it</p></div><button class="btn sm" id="eqCsv">Excel (CSV)</button></div>
          <div class="tbl-wrap"><table class="t"><thead><tr><th>Date</th><th>Details</th><th>Type</th><th class="r">Credited</th><th class="r">Spent</th><th class="r">Balance</th><th>By</th></tr></thead><tbody>${Q.rows.slice().reverse().map((r) => `<tr class="click" data-eq="${r.src}:${r.id}"><td style="white-space:nowrap">${shortDay(r.date)}</td><td><b>${E(r.details || '—')}</b>${r.ref ? `<small>${E(r.ref)}</small>` : ''}${r.bud ? `<small>Budget: ${E((bud.find((b) => b.id === r.bud) || { name: '' }).name)}</small>` : ''}</td><td><small style="font-size:12px;color:var(--ink2)">${E(r.cat)}</small></td><td class="r good-t">${r.in ? N(r.in) : ''}</td><td class="r">${r.out ? N(r.out) : ''}</td><td class="r"><b>${N(r.bal)}</b></td><td>${E(r.by)}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">Nothing yet. Credit the account first.</td></tr>'}</tbody>${Q.rows.length ? `<tfoot><tr><td colspan="3">Total</td><td class="r">${N(Q.credited)}</td><td class="r">${N(Q.spent)}</td><td class="r">${N(Q.balance)}</td><td></td></tr></tfoot>` : ''}</table></div></div>
      </section>`;
    const items = Object.keys(Q.byCat).map((k) => ({ label: k, value: Q.byCat[k], color: cssVar('--warn-hi') })).sort((a, b) => b.value - a.value);
    if (items.length) Charts.hbars($('#eqCat'), items, { fmt: S }); else $('#eqCat').innerHTML = '<div class="empty">Nothing spent yet.</div>';
    $('#eqBud').innerHTML = bud.length ? `<div class="bud">${bud.map((b) => { const sp = Q.byBud[b.id] || 0; const p = b.amount ? sp / b.amount : 0; return `<div class="bud-row"><div class="bud-t"><b>${E(b.name)}</b><span>${N(sp)} of ${N(b.amount)}${isDir() ? ` <button class="linkish dark" data-bx="${E(b.id)}">remove</button>` : ''}</span></div><div class="pbar"><i style="width:${Math.min(100, p * 100).toFixed(0)}%;background:${p > 1 ? 'var(--bad)' : 'var(--teal)'}"></i></div></div>`; }).join('')}${Q.byBud[''] ? `<p class="hint">Not on a budget line: ${M(Q.byBud[''])}</p>` : ''}</div>` : '<p class="muted">No budget lines yet.</p>';
    const left = () => ($('#eoL').textContent = M(Q.balance - (+$('#eoA').value || 0))); $('#eoA').oninput = left;
    $('#eoK').onchange = (e) => (EQ.kind = e.target.value);
    $('#eqIn').onsubmit = async (e) => {
      e.preventDefault(); const a = Math.round(+$('#eiA').value || 0); if (!(a > 0)) return toast('Type the amount.');
      await LC.saveJournal({ date: $('#eiD').value || t, memo: $('#eiN').value.trim() || "Owner's money credited", fac: 'general', kind: 'equity_in', lines: [{ acct: LC.EQUITY_FUND, dr: a, cr: 0 }, { acct: '3000', dr: 0, cr: a }] });
      toast('Credited ' + M(a) + ' to the owner\'s equity'); render();
    };
    $('#eqOut').onsubmit = async (e) => {
      e.preventDefault(); const a = Math.round(+$('#eoA').value || 0); const what = $('#eoW').value.trim(); const k = $('#eoK').value; const b = $('#eoB') ? $('#eoB').value : '';
      if (!(a > 0)) return toast('Type the amount.'); if (!what) return toast('Say what was bought.');
      if (a > Q.balance && !confirm('This is more than the balance left (' + M(Q.balance) + '). Record it anyway?')) return;
      const day = $('#eoD').value || t; const fac = $('#eoF').value; const ref = $('#eoR').value.trim();
      if (LC.EQUITY_SPEND.some((x) => x[0] === k)) await LC.saveJournal({ date: day, memo: what, fac, kind: 'equity_out', bud: b, ref, lines: [{ acct: k, dr: a, cr: 0 }, { acct: LC.EQUITY_FUND, dr: 0, cr: a }] });
      else { const r = await LC.addExpense({ date: day, acct: k, qty: 1, unit: a, fac, note: what, paid_from: LC.EQUITY_FUND, ref }); if (b) await LC.put([['expenses', Object.assign({}, r, { bud: b })]]); }
      toast('Recorded · ' + M(a) + ' spent from the owner\'s equity'); render();
    };
    const ba = $('#ebAdd'); if (ba) ba.onclick = async () => { const n = $('#ebN').value.trim(), a = Math.round(+$('#ebA').value || 0); if (!n || !(a > 0)) return toast('Type the budget line and the planned amount.'); await LC.put([['settings', Object.assign({}, D.settings, { equity_budget: bud.concat([{ id: 'b' + LC.uid(), name: n, amount: a }]) })]]); toast('Budget line added'); render(); };
    $$('[data-bx]').forEach((x) => (x.onclick = async () => { if (!confirm('Remove this budget line? The spending stays recorded.')) return; await LC.put([['settings', Object.assign({}, D.settings, { equity_budget: bud.filter((b) => b.id !== x.dataset.bx) })]]); render(); }));
    $$('[data-eq]').forEach((tr) => (tr.onclick = () => { const [src, id] = tr.dataset.eq.split(':'); if (src === 'expense') return expModal(D.expenses.find((x) => x.id === id));
      const j = D.journals.find((x) => x.id === id); const can = isDir() || j.by === LC.user.name;
      modal(`<h3>${E(j.memo || '')}</h3><p class="muted">${LC.niceDate(j.date)} · ${E(j.no || '')} · by ${E(j.by)}</p><table class="t" style="margin-top:10px"><thead><tr><th>Account</th><th class="r">Debit</th><th class="r">Credit</th></tr></thead><tbody>${j.lines.map((l) => `<tr><td>${E(LC.acctLabel(l.acct))}</td><td class="r">${l.dr ? N(l.dr) : ''}</td><td class="r">${l.cr ? N(l.cr) : ''}</td></tr>`).join('')}</tbody></table>${historyHTML(j)}
        ${can ? `<div class="form-grid" style="margin-top:12px"><div class="fld"><label for="ejA">Correct the amount</label><input id="ejA" type="number" min="0" value="${(j.lines[0] || {}).dr || (j.lines[0] || {}).cr || 0}"></div><div class="fld"><label for="ejM">Details</label><input id="ejM" value="${E(j.memo || '')}"></div><div class="fld"><label for="ejX">Or cancel it: reason</label><input id="ejX"></div></div>` : ''}
        <div class="modal-acts"><button class="btn" data-x="close">Close</button>${can ? '<button class="btn bad" data-x="void">Cancel entry</button><button class="btn primary" data-x="save">Save</button>' : ''}</div>`);
      $('#modalIn [data-x="close"]').onclick = closeModal;
      const v = $('#modalIn [data-x="void"]'); if (v) v.onclick = async () => { const why = $('#ejX').value.trim(); if (!why) return toast('Give the reason.'); await LC.editRec('journals', j, { status: 'void', void_reason: why }); toast('Cancelled'); closeModal(); render(); };
      const sv = $('#modalIn [data-x="save"]'); if (sv) sv.onclick = async () => { const a = Math.round(+$('#ejA').value || 0); if (!(a > 0)) return toast('Type the amount.'); const lines = j.lines.map((l) => ({ acct: l.acct, dr: l.dr ? a : 0, cr: l.cr ? a : 0 })); await LC.editRec('journals', j, { lines, memo: $('#ejM').value.trim() || j.memo }); toast('Corrected'); closeModal(); render(); };
    }));
    $('#eqCsv').onclick = () => csv('la-cadie-owners-equity.csv', [['Date', 'Details', 'Type', 'Budget line', 'Credited', 'Spent', 'Balance', 'By', 'Reference']].concat(Q.rows.map((r) => [r.date, r.details, r.cat, (bud.find((b) => b.id === r.bud) || { name: '' }).name, r.in || '', r.out || '', r.bal, r.by, r.ref])));
  }
  function owedCardHTML() {
    const ds = LC.debts(); const g = {}; ds.forEach((d) => { const k = d.cust_id || d.name; (g[k] = g[k] || []).push(d); }); const top = Object.values(g).sort((a, b) => LC.sum(b, 'open') - LC.sum(a, 'open')).slice(0, 5); const due = invDue();
    return `<div class="card"><div class="card-h"><div><h2>Balances owed &amp; invoices</h2><p>Part payments still to collect and team invoices</p></div><a class="btn sm" href="#balances">All</a></div>
      <div class="statline">${mini('Owed to La Cadie', M(LC.sum(ds, 'open')), Object.keys(g).length + ' customers')}${mini('Invoices due', due.length, due.length ? 'make the next month' : 'none this week')}</div>
      ${top.length ? `<div class="mini-list">${top.map((x) => `<div><span><b>${E(x[0].name)}</b> ${E(LC.cardOf(x[0].cust_id))} · ${x.length} item${x.length > 1 ? 's' : ''}</span><b class="bad-t">${N(LC.sum(x, 'open'))}</b></div>`).join('')}</div>` : '<p class="muted" style="margin-top:10px">Nobody owes anything.</p>'}
      ${due.length ? `<div class="mini-list">${due.slice(0, 4).map((i) => `<div><span>${E(i.name)} · ${E(i.no)} ends ${shortDay(i.to)}</span><a class="btn sm lime" href="#invoices">Auto-generate</a></div>`).join('')}</div>` : ''}</div>`;
  }

  /* ---------------- helpers ---------------- */
  function modal(html) { $('#modalIn').innerHTML = html; $('#modal').hidden = false; }
  /* v3.5: the new pages in wallet.js use the dashboard's own helpers */
  const H = { get D() { return D; }, refresh, render, modal, closeModal, toast, csv, go, svg, sel, mini, kpi: (...a) => kpi(...a), fc, cssVar, isDir, shortDay, range, ICO };
  window.LCDASH = H;
  function closeModal() { $('#modal').hidden = true; }
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
  let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => (t.hidden = true), 3000); }
  function csv(name, rows) {
    const txt = rows.map((r) => r.map((v) => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\r\n');
    const blob = new Blob(['﻿' + txt], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('Excel file saved: ' + name);
  }
})();
