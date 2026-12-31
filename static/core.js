/* La Cadie Sports - shared logic for the phone till and the director dashboard.
   One data layer with two backends:
     server : the La Cadie computer (server.py) over the WiFi
     demo   : a practice copy kept inside this browser (used when no server answers) */
(function () {
  'use strict';
  const LC = (window.LC = {});

  /* ---------------- formatting ---------------- */
  const pad = (n) => String(n).padStart(2, '0');
  LC.pad = pad;
  LC.ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  LC.iso = (d) => LC.ymd(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  LC.today = () => LC.ymd(new Date());
  LC.month = (d) => (typeof d === 'string' ? d.slice(0, 7) : LC.ymd(d).slice(0, 7));
  LC.parse = (s) => { if (!s) return null; const [a, b] = s.split('T'); const [y, m, d] = a.split('-').map(Number); const t = (b || '00:00:00').split(':').map(Number); return new Date(y, m - 1, d, t[0] || 0, t[1] || 0, t[2] || 0); };
  LC.addDays = (s, n) => { const d = LC.parse(s); d.setDate(d.getDate() + n); return LC.ymd(d); };
  LC.monthEnd = (ym) => { const [y, m] = ym.split('-').map(Number); return LC.ymd(new Date(y, m, 0)); };
  LC.monthStart = (ym) => ym + '-01';
  LC.monthName = (ym, short) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleString('en-GB', { month: short ? 'short' : 'long', year: 'numeric' }); };
  LC.nextMonth = (ym) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m, 1); return LC.month(d); };
  LC.prevMonth = (ym) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 2, 1); return LC.month(d); };
  LC.money = (n) => 'UGX ' + Math.round(n || 0).toLocaleString('en-US');
  LC.num = (n) => Math.round(n || 0).toLocaleString('en-US');
  LC.short = (n) => { n = Math.round(n || 0); const a = Math.abs(n); if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + 'M'; if (a >= 1e3) return (n / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'K'; return String(n); };
  LC.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  LC.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  LC.niceDate = (s) => { const d = LC.parse(s); return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
  LC.time = (s) => s ? s.slice(11, 16) : '';
  LC.mins = (m) => (m % 60 ? (m >= 60 ? Math.floor(m / 60) + 'h ' : '') + (m % 60) + 'min' : m / 60 + (m === 60 ? ' hour' : ' hours')).replace('1.5 hours', '1½ hours');
  LC.durLabel = (m) => ({ 60: '1 hour', 90: '1½ hours', 120: '2 hours' }[m] || LC.mins(m));
  LC.phone = (p) => String(p || '').replace(/[^\d+]/g, '');

  /* ---------------- facilities, plans and default prices ---------------- */
  LC.FAC = {
    aerobics: { name: 'Aerobics Classes', short: 'Aerobics Classes', img: 'img/aerobics_sm.jpg', big: 'img/aerobics.jpg', tag: 'Outdoor aerobics · per session' },
    basketball: { name: 'Basketball Court', short: 'Basketball Court', img: 'img/basketball_sm.jpg', big: 'img/basketball.jpg', tag: 'All-weather court · per head' },
    turf: { name: 'Football Turf', short: 'Football Turf', img: 'img/turf_sm.jpg', big: 'img/turf.jpg', tag: 'Astro-turf · timed booking' },
    venue: { name: 'Events & Venue Hire', short: 'Events & Venue Hire', img: 'img/venue_sm.jpg', big: 'img/venue.jpg', tag: 'Weddings · parties · meetings' },
  };
  LC.FACS = ['aerobics', 'basketball', 'turf', 'venue'];
  LC.VENUES = { gardens: 'Gardens & tents', turf: 'Football Turf', basketball: 'Basketball Court', aerobics: 'Aerobics Classes area', other: 'Other place' };
  LC.EVENTS = ['Wedding / introduction', 'Birthday party', 'Corporate / meeting', 'Church / fellowship', 'School event', 'Sports tournament', 'Concert / show', 'Other event'];
  LC.VLEN = { hours: 'By the hour', half: 'Half day', full: 'Full day' };
  LC.MEMBER_DAYS = 31; // a membership runs 31 days from the day it is paid
  LC.DEFAULT_EXPENSE_TYPES = ['Drinking water', 'Cleaning materials', 'Electricity (Yaka)', 'Fuel (generator / floodlights)', 'Instructor allowance', 'Staff wages', 'Sports equipment', 'Repairs & maintenance', 'Security', 'Transport', 'Airtime & data', 'Printing & stationery', 'Other'];
  LC.DEFAULT_OWNERS = [{ name: 'Owner · MTN', phone: '0772078604' }, { name: 'Owner · Airtel', phone: '0700305922' }];
  LC.CTYPES = { individual: 'Individual', group: 'Group', school: 'School', club: 'Club / team' };
  LC.PAY = { cash: 'Cash', momo: 'Mobile money', card: 'Card', bank: 'Bank' };
  Object.defineProperty(LC.PAY, 'wallet', { value: 'Client wallet', enumerable: false }); // v3.5: shows as a name, but is not a button on the till
  LC.PAY_ON = ['cash']; // for now the till takes cash only; the other ways show but are switched off
  LC.payOn = (k) => LC.PAY_ON.indexOf(k) >= 0;
  LC.BANK_AT = 500000;  // remind the attendant to bank when cash at hand reaches this (Bank & cash page can change it)
  LC.bankAt = () => +((LC.data && LC.data.settings && LC.data.settings.bank_at) || LC.BANK_AT);
  LC.DEFAULT_PRICES = {
    aerobics: {
      daily: { price: 10000, cost: 0 },
      packages: [
        { sessions: 4, price: 30000, cost: 0 },
        { sessions: 8, price: 60000, cost: 0 },
        { sessions: 12, price: 90000, cost: 0 },
      ],
    },
    basketball: { daily: { price: 5000, cost: 2500 }, monthly: { price: 20000, cost: 10000 } },
    turf: {
      evening_from: '18:00',
      warn_min: 5,
      day: { 60: { price: 60000, cost: 10000 }, 90: { price: 65000, cost: 20000 }, 120: { price: 70000, cost: 30000 } },
      evening: { 60: { price: 70000, cost: 20000 }, 90: { price: 75000, cost: 30000 }, 120: { price: 80000, cost: 40000 } },
    },
    venue: { hour: { price: 0, cost: 0 }, half: { price: 0, cost: 0 }, full: { price: 0, cost: 0 } },
    open: '06:00',
    close: '23:00',
  };
  LC.settings = () => (LC.data && LC.data.settings) || {};
  LC.expenseTypes = () => { const t = LC.settings().expense_types; return t && t.length ? t : LC.DEFAULT_EXPENSE_TYPES; };
  LC.owners = () => { const o = LC.settings().owners; return o && o.length ? o : LC.DEFAULT_OWNERS; };
  LC.reportTime = () => LC.settings().report_time || '21:30';
  LC.wa = (phone) => { let p = LC.phone(phone).replace('+', ''); if (!p) return ''; if (p.startsWith('0')) p = '256' + p.slice(1); else if (p.length === 9) p = '256' + p; return p; };
  LC.liveExp = (arr) => (arr || []).filter((e) => e.status !== 'void');
  LC.prices = () => { const p = (LC.data && LC.data.settings && LC.data.settings.prices) || LC.DEFAULT_PRICES; if (!p.venue) p.venue = JSON.parse(JSON.stringify(LC.DEFAULT_PRICES.venue)); return p; };
  LC.bandNow = () => { const p = LC.prices(); const now = new Date(); return pad(now.getHours()) + ':' + pad(now.getMinutes()) >= (p.turf.evening_from || '18:00') ? 'evening' : 'day'; };
  LC.bandFor = (hhmm) => (hhmm >= (LC.prices().turf.evening_from || '18:00') ? 'evening' : 'day');

  /* Price a choice. Returns {list, cost, label}. A customer with an agreed rate (set by the director) gets it. */
  LC.quote = (q) => {
    const p = LC.prices(); const heads = Math.max(1, +q.heads || 1); const cust = q.cust || null;
    const rate = (fac, kind) => (cust && cust.rate && cust.rate[fac + '_' + kind]) || 0;
    if (q.fac === 'aerobics') {
      if (q.kind === 'daily') { const u = rate('aerobics', 'daily') || p.aerobics.daily.price; return { list: u * heads, cost: p.aerobics.daily.cost * heads, unit: u, label: 'Daily session' }; }
      if (q.kind === 'package') { const k = p.aerobics.packages.find((x) => x.sessions === +q.sessions) || p.aerobics.packages[0]; return { list: k.price * heads, cost: k.cost * heads, unit: k.price, label: k.sessions + '-session package' }; }
    }
    if (q.fac === 'basketball') {
      if (q.kind === 'daily') { const u = rate('basketball', 'daily') || p.basketball.daily.price; return { list: u * heads, cost: p.basketball.daily.cost * heads, unit: u, label: 'Daily pass' }; }
      if (q.kind === 'monthly') { const u = rate('basketball', 'monthly') || p.basketball.monthly.price; return { list: u * heads, cost: p.basketball.monthly.cost * heads, unit: u, label: 'Monthly membership' }; }
    }
    if (q.fac === 'turf') {
      if (q.custom || q.kind === 'custom') { const cm = Math.max(0, +q.cmins || 0); return { list: Math.max(0, Math.round(+q.camount || 0)), cost: 0, unit: 0, label: 'Custom price · ' + (cm ? LC.durLabel(cm) : 'time to agree'), custom: true }; }
      const t = p.turf[q.band || 'day'][q.mins || 60]; return { list: t.price, cost: t.cost, unit: t.price, label: (q.band === 'evening' ? 'Evening' : 'Day time') + ' · ' + LC.durLabel(+q.mins || 60) };
    }
    if (q.fac === 'venue') {
      const v = p.venue; const len = q.vlen || 'hours'; const hrs = Math.max(1, +q.hours || 1);
      const base = len === 'full' ? v.full : len === 'half' ? v.half : { price: v.hour.price * hrs, cost: v.hour.cost * hrs };
      const lab = (q.event || 'Event') + ' · ' + (LC.VENUES[q.venue] || 'Venue') + ' · ' + (len === 'hours' ? hrs + (hrs === 1 ? ' hour' : ' hours') : LC.VLEN[len]);
      if (!base.price) return { list: Math.max(0, +q.agreed || 0), cost: base.cost || 0, unit: 0, label: lab, agreed: true }; // no rate set: the agreed price is the price
      return { list: base.price, cost: base.cost, unit: base.price, label: lab };
    }
    if (q.kind === 'visit') return { list: 0, cost: 0, unit: 0, label: 'Member check-in' };
    return { list: 0, cost: 0, unit: 0, label: '' };
  };

  /* ---------------- membership helpers ---------------- */
  LC.memberLeft = (m) => (m.sessions ? Math.max(0, m.sessions - (m.used || 0)) : null);
  LC.memberLive = (m, day) => m.status === 'active' && (day || LC.today()) >= m.from && (day || LC.today()) <= m.to && (m.sessions ? LC.memberLeft(m) > 0 : true);
  LC.daysLeft = (m) => Math.round((LC.parse(m.to) - LC.parse(LC.today())) / 864e5);

  LC.memberEnd = (from) => LC.addDays(from, LC.MEMBER_DAYS - 1); // paid 22 Nov -> last day 22 Dec
  LC.dayDiff = (a, b) => Math.round((LC.parse(b) - LC.parse(a)) / 864e5);
  /* "20 days left", counted from the start date the member really began (not the day it was typed in) */
  LC.daysLeftText = (m) => { const d = LC.daysLeft(m); if (LC.today() < m.from) return 'starts ' + LC.niceDate(m.from); return d > 1 ? d + ' days left' : d === 1 ? '1 day left' : d === 0 ? 'last day today' : 'ended'; };
  LC.periodDays = (m) => Math.max(1, LC.dayDiff(m.from, m.to) + 1);
  LC.daysUsedPct = (m) => { const all = LC.periodDays(m); const used = Math.min(all, Math.max(0, LC.dayDiff(m.from, LC.today()) + 1)); return used / all; };

  /* Expiry: a membership ends 31 days after it was paid. The day after its last day it goes to zero
     (unused sessions are forfeited) and the director is told. The server does this too. */
  LC.expiryWrites = (data) => {
    const t = LC.today(); const out = []; const byDay = {};
    (data.memberships || []).forEach((m) => {
      if (m.status === 'active' && m.to < t) {
        const left = LC.memberLeft(m);
        out.push(['memberships', Object.assign({}, m, { status: 'expired', forfeited: left || 0, expired_on: t })]);
        (byDay[m.to] = byDay[m.to] || []).push(m);
      }
    });
    Object.keys(byDay).forEach((day) => {
      const list = byDay[day]; const lost = list.reduce((a, m) => a + (LC.memberLeft(m) || 0), 0);
      out.push(['notes', { id: 'exp-' + day, ts: LC.iso(new Date()), to: 'director', kind: 'expiry', title: list.length + ' membership' + (list.length > 1 ? 's' : '') + ' expired · last day ' + LC.niceDate(day), body: list.map((m) => m.name + ' (' + m.label + ')').slice(0, 8).join(', ') + (list.length > 8 ? ' and ' + (list.length - 8) + ' more' : '') + '. 31 days are over, balances set to zero' + (lost ? '; ' + lost + ' unused aerobics sessions forfeited.' : '.'), read: false }]);
    });
    // invoices: 2 days before a team's 31 days are over, tell the director to make the next invoice (the server does this too)
    (data.invoices || []).forEach((i) => {
      if (i.status === 'void' || i.next_id || !i.to || t < LC.addDays(i.to, -2)) return;
      const id = 'invdue-' + i.id; if ((data.notes || []).some((n) => n.id === id)) return;
      out.push(['notes', { id, ts: LC.iso(new Date()), to: 'director', kind: 'invdue', ref: i.id, title: 'Invoice due · ' + i.name, body: i.no + ' covers ' + LC.niceDate(i.from) + ' – ' + LC.niceDate(i.to) + '. The next 31 days start ' + LC.niceDate(LC.addDays(i.to, 1)) + '. Open Invoices and press Auto-generate.', read: false }]);
    });
    return out;
  };

  /* ---------------- backends ---------------- */
  const KEY = 'lcs_demo_v8';
  let mem = null; // demo db in memory
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } },
  };
  LC.store = store;
  const TABLES = ['customers', 'sales', 'memberships', 'bookings', 'timers', 'expenses', 'notes', 'users', 'campaigns', 'journals', 'deposits', 'invoices'];

  const Demo = {
    db() {
      if (mem) return mem;
      const raw = store.get(KEY);
      if (raw) { try { mem = JSON.parse(raw); } catch (e) { mem = null; } }
      if (!mem || mem.v !== 8) { mem = LC.seed(); Demo.save(); }
      ['wallet', 'tickets', 'paylinks', 'feedback', 'qrcards'].forEach((t) => { if (!mem[t]) mem[t] = []; });
      if (!mem.journals) mem.journals = [];
      if (!mem.invoices) mem.invoices = [];
      if (!mem.campaigns) mem.campaigns = [];
      if (!mem.deposits) mem.deposits = [];
      // roll timers/expiry forward on a new day
      return mem;
    },
    save() { store.set(KEY, JSON.stringify(mem)); },
    reset() { store.del(KEY); mem = null; return Demo.db(); },
    async login(c) {
      const db = Demo.db();
      const u = c.pin ? db.users.find((x) => x.pin === String(c.pin)) : db.users.find((x) => x.username && x.username.toLowerCase() === String(c.username || '').toLowerCase() && x.pass === c.password);
      if (!u) throw new Error(c.pin ? 'That PIN is not right.' : 'Username or password is not right.');
      return { token: 'demo-' + u.id, user: Demo.pub(u) };
    },
    pub(u) { return { id: u.id, name: u.name, role: u.role, username: u.username }; },
    async load(opt) {
      const db = Demo.db(); const w = LC.expiryWrites(db); if (w.length) { w.forEach(([t, r]) => Demo.upsert(t, r)); Demo.save(); }
      const from = (opt && opt.from) || '0000'; const to = (opt && opt.to) || '9999';
      const inR = (r) => r.date >= from && r.date <= to;
      return {
        settings: db.settings, users: db.users.map(Demo.pub), customers: db.customers.slice(),
        sales: db.sales.filter(inR), expenses: db.expenses.filter(inR), memberships: db.memberships.slice(),
        bookings: db.bookings.slice(), timers: db.timers.filter((t) => t.status === 'running' || t.date >= LC.addDays(LC.today(), -1)),
        notes: db.notes.slice(-200), campaigns: (db.campaigns || []).slice(-100), journals: (db.journals || []).filter(inR), deposits: (db.deposits || []).filter(inR),
        invoices: (db.invoices || []).slice(), debts: LC.computeDebts(db), equity: LC.equityBefore ? LC.equityBefore(db, from) : null,
        photos: [], cash_from: from, cash_bf: LC.cashBefore(db, from), demo: true,
        wallet: (db.wallet || []).slice(), tickets: (db.tickets || []).slice(), paylinks: (db.paylinks || []).slice(), qrcards: (db.qrcards || []).slice(), feedback: (db.feedback || []).slice(-400), app_clients: (db.client_auth || []).map((x) => x.cust_id), pay: { mode: 'demo', owner_momo: '0777727332', owner_name: 'La Cadie Sports & Leisure Park' },
      };
    },
    upsert(table, row) {
      const db = Demo.db();
      if (table === 'settings') { db.settings = row; return row; }
      const arr = db[table] || (db[table] = []); const i = arr.findIndex((x) => x.id === row.id);
      if (table === 'customers') { const old = i >= 0 ? arr[i] : null; if (old && old.cno) row.cno = old.cno; else if (!row.cno || arr.some((x) => x.cno === row.cno && x.id !== row.id)) row.cno = arr.reduce((mx, x) => Math.max(mx, +x.cno || 0), LC.CNO_START - 1) + 1; }
      if (i >= 0) arr[i] = Object.assign({}, arr[i], row); else arr.push(row);
      return row;
    },
    async put(writes) { writes.forEach(([t, r]) => Demo.upsert(t, r)); Demo.save(); return { ok: true }; },
    async setup() { return { ok: true }; },
    async reset(o) {
      const db = Demo.db(); const me = db.users.find((u) => LC.user && u.id === LC.user.id);
      if (!me || me.role !== 'director') { const e = new Error('Only the director can delete data.'); e.status = 403; throw e; }
      if (String(o.confirm || '').trim().toUpperCase() !== 'DELETE') { const e = new Error('Type the word DELETE to confirm.'); e.status = 400; throw e; }
      if (o.password !== me.pass) { const e = new Error('That password is not right.'); e.status = 403; throw e; }
      const deleted = {}; ['sales', 'memberships', 'bookings', 'timers', 'expenses', 'notes', 'campaigns', 'journals', 'deposits', 'invoices'].concat(o.customers === false ? [] : ['customers']).forEach((t) => { deleted[t] = (db[t] || []).length; db[t] = []; });
      if (o.staff) { deleted.staff = db.users.length - 1; db.users = [me]; }
      db.epoch = LC.uid(); Demo.save(); return { ok: true, deleted, backup: '' };
    },
  };

  let token = null;
  const Server = {
    async req(method, path, body) {
      const r = await fetch(path, { method, headers: { 'Content-Type': 'application/json', 'X-Token': token || '' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
      let j = null; try { j = await r.json(); } catch (e) { }
      if (!r.ok) { const err = new Error((j && j.error) || ('The La Cadie computer answered ' + r.status)); err.status = r.status; throw err; }
      return j;
    },
    async login(c) { return Server.req('POST', 'api/login', c); },
    async load(opt) { const q = new URLSearchParams(opt || {}).toString(); return Server.req('GET', 'api/load' + (q ? '?' + q : '')); },
    async put(writes) { return Server.req('POST', 'api/put', { writes }); },
    async setup(b) { return Server.req('POST', 'api/setup', b); },
    async reset(o) { return Server.req('POST', 'api/reset', o); },
    async photoAdd(b) { return Server.req('POST', 'api/photo', b); },
    async photoDel(id) { return Server.req('POST', 'api/photo_del', { id }); },
  };

  LC.mode = 'demo';
  LC.backend = Demo;
  LC.init = async () => {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 1800);
      const r = await fetch('api/ping', { signal: ctl.signal, cache: 'no-store' }); clearTimeout(t);
      const j = await r.json();
      if (j && j.app === 'lacadie-sports') {
        LC.mode = 'server'; LC.backend = Server; LC.server = j;
        if (j.demo && j.empty) { // practice copy on the La Cadie computer: fill it once with example data
          const s = LC.seed(); await fetch('api/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(s) });
          const r2 = await fetch('api/ping', { cache: 'no-store' }); LC.server = await r2.json();
        }
      }
    } catch (e) { LC.mode = 'demo'; LC.backend = Demo; }
    // after the director started fresh, a phone forgets entries it was still waiting to send
    const ep = LC.mode === 'server' ? LC.server.epoch : (mem && mem.epoch) || (Demo.db().epoch || '0');
    const seen = store.get('lcs_epoch_' + LC.mode);
    if (ep && seen && seen !== ep) { store.del('lcs_outbox'); store.del('lcs_sale_draft'); }
    if (ep) store.set('lcs_epoch_' + LC.mode, ep);
    token = store.get('lcs_token_' + LC.mode);
    const u = store.get('lcs_user_' + LC.mode); LC.user = u ? JSON.parse(u) : null;
    return LC.mode;
  };
  LC.login = async (c) => { const r = await LC.backend.login(c); token = r.token; LC.user = r.user; store.set('lcs_token_' + LC.mode, r.token); store.set('lcs_user_' + LC.mode, JSON.stringify(r.user)); return r.user; };
  LC.logout = () => { token = null; LC.user = null; store.del('lcs_token_' + LC.mode); store.del('lcs_user_' + LC.mode); };
  LC.resetDemo = () => Demo.reset();
  /* Start fresh (director only): deletes the practice records, keeps prices, settings and the director. */
  LC.reset = async (o) => { const r = await LC.backend.reset(o); if (LC.mode === 'server') { try { const j = await (await fetch('api/ping', { cache: 'no-store' })).json(); LC.server = j; store.set('lcs_epoch_server', j.epoch); } catch (e) { } } store.del('lcs_outbox'); store.del('lcs_sale_draft'); return r; };
  LC.downloadBackup = async () => {
    const r = await fetch('api/backup', { headers: { 'X-Token': token || '' }, cache: 'no-store' });
    if (!r.ok) { let j = null; try { j = await r.json(); } catch (e) { } throw new Error((j && j.error) || 'Backup failed'); }
    const name = ((r.headers.get('Content-Disposition') || '').match(/filename="([^"]+)"/) || [])[1] || 'lacadie_sports_backup.db';
    const blob = await r.blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 800); return name;
  };

  /* Load everything a screen needs. */
  LC.load = async (opt) => { const d = await LC.backend.load(opt); LC.data = d; return d; };

  /* Writes. On the phone, a write that cannot reach the computer waits in an outbox and is sent later. */
  const OUT = 'lcs_outbox';
  LC.outbox = () => { try { return JSON.parse(store.get(OUT) || '[]'); } catch (e) { return []; } };
  LC.put = async (writes) => {
    // apply locally first so the screen updates at once (and remember what was there, to undo it if the computer refuses)
    const before = [];
    writes.forEach(([t, r]) => {
      if (!LC.data) return;
      if (t === 'settings') { before.push([t, null, LC.data.settings]); LC.data.settings = r; return; }
      const arr = LC.data[t] || (LC.data[t] = []); const i = arr.findIndex((x) => x.id === r.id);
      before.push([t, r.id, i >= 0 ? arr[i] : null]);
      if (i >= 0) arr[i] = Object.assign({}, arr[i], r); else arr.push(r);
    });
    if (LC.data) LC.afterWrites(writes);
    try { const r = await LC.backend.put(writes); LC.applyAssigned(r); LC.flush(); return true; }
    catch (e) {
      if (e.status) { LC.undoLocal(before, writes); throw e; } // the computer refused it (rights, a repeated payment...) - show the reason
      const q = LC.outbox(); q.push(writes); store.set(OUT, JSON.stringify(q)); return false;
    }
  };
  LC.undoLocal = (before, writes) => {
    if (!LC.data) return;
    before.slice().reverse().forEach(([t, id, prev]) => {
      if (t === 'settings') { LC.data.settings = prev; return; }
      const arr = LC.data[t] || []; const i = arr.findIndex((x) => x.id === id);
      if (prev) { if (i >= 0) arr[i] = prev; else arr.push(prev); } else if (i >= 0) arr.splice(i, 1);
    });
    if (LC.data.cash_from === '0000') { LC.data.debts = LC.computeDebts(LC.data); return; }
    (writes || []).forEach(([t, r]) => { // the till only holds recent days: take the refused payment back off its balance
      if (t !== 'sales' || !r || (r.kind !== 'invoice' && r.kind !== 'balance')) return;
      const d = (LC.data.debts || []).find((x) => x.key === (r.kind === 'balance' ? 's:' + r.pays : 'i:' + r.inv_id));
      if (d && d.applied && d.applied[r.id]) { delete d.applied[r.id]; d.paid -= r.amount || 0; d.open = Math.max(0, d.due - d.paid); }
    });
  };
  /* The server gives every new customer the next free card number and sends it back. */
  LC.applyAssigned = (r) => {
    if (!r || !r.cno || !LC.data) return;
    Object.keys(r.cno).forEach((id) => { const c = (LC.data.customers || []).find((x) => x.id === id); if (c) c.cno = r.cno[id]; });
  };
  LC.flush = async () => {
    const q = LC.outbox(); if (!q.length) return 0; let sent = 0;
    while (q.length) {
      try { const r = await LC.backend.put(q[0]); LC.applyAssigned(r); q.shift(); sent++; store.set(OUT, JSON.stringify(q)); }
      catch (e) {
        if (!e.status || e.status === 401) break; // not reachable, or logged out: keep it for later
        // refused (e.g. the same payment twice): put it aside so the rest can go through
        try { const rf = JSON.parse(store.get('lcs_refused') || '[]'); rf.push({ at: LC.iso(new Date()), why: e.message, writes: q[0] }); store.set('lcs_refused', JSON.stringify(rf.slice(-50))); } catch (x) { }
        q.shift(); store.set(OUT, JSON.stringify(q));
      }
    }
    return sent;
  };

  /* ---------------- actions ---------------- */
  const nextNo = (day) => { const t = day || LC.today(); const n = (LC.data.sales || []).filter((s) => s.date === t).length + 1; return t.slice(2).replace(/-/g, '') + '-' + pad(n).padStart(3, '0'); };
  const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ');
  const normPhone = (p) => { p = LC.phone(p).replace('+', ''); if (p.startsWith('256')) p = '0' + p.slice(3); return p; };
  LC.normPhone = normPhone;
  LC.findCustomer = (name, phone, id) => {
    const cs = LC.data.customers || []; if (id) { const c = cs.find((x) => x.id === id); if (c) return c; }
    const p = normPhone(phone); const nm = normName(name);
    return cs.find((c) => p && p.length >= 9 && normPhone(c.phone) === p) || cs.find((c) => nm && normName(c.name) === nm && (!p || !c.phone)) || null;
  };
  const lev = (a, b) => { if (Math.abs(a.length - b.length) > 2) return 9; const d = []; for (let i = 0; i <= a.length; i++) { d[i] = [i]; } for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  /* People already on the register who look like the one being typed: same phone, same name, or a near spelling. */
  LC.dupes = (name, phone) => {
    const p = normPhone(phone); const nm = normName(name); const out = [];
    if (nm.length < 3 && p.length < 9) return out;
    (LC.data.customers || []).forEach((c) => {
      const cn = normName(c.name);
      if (p.length >= 9 && normPhone(c.phone) === p) out.push({ c, why: 'phone' });
      else if (nm.length >= 3 && cn === nm) out.push({ c, why: 'name' });
      else if (nm.length >= 6 && (lev(cn, nm) <= 2 || (nm.split(' ').length > 1 && cn.indexOf(nm) >= 0))) out.push({ c, why: 'similar' });
    });
    return out.slice(0, 4);
  };
  LC.activeMembership = (custId, fac) => (LC.data.memberships || []).filter((m) => m.cust_id === custId && m.fac === fac && LC.memberLive(m)).sort((a, b) => (a.to < b.to ? 1 : -1))[0] || null;
  LC.turfBusy = (start, end) => { // what holds the turf between two times (timers, turf bookings, events on the turf)
    const busy = [];
    (LC.data.timers || []).filter((t) => t.status === 'running').forEach((t) => busy.push([LC.parse(t.start), LC.parse(t.end), t.name]));
    (LC.data.bookings || []).filter((b) => (b.fac === 'turf' && b.status === 'booked') || (b.fac === 'venue' && b.venue === 'turf' && b.status !== 'cancelled')).forEach((b) => { const s0 = LC.parse(b.date + 'T' + b.time + ':00'); busy.push([s0, new Date(s0.getTime() + b.mins * 60000), b.name + (b.fac === 'venue' ? ' (event ' : ' (booked ') + b.time + ')']); });
    return busy.find(([a, b]) => start < b && end > a) || null;
  };

  /* ================= CARD NUMBERS AND SEARCH (v3.3) =================
     Every customer (walk-in, member, team) gets a card number LC-1001, LC-1002… when first registered.
     The server hands out the numbers, so two phones never give the same one. */
  LC.CNO_START = 1001;
  LC.cardNo = (c) => (c && c.cno ? 'LC-' + c.cno : '');
  LC.cust = (id) => (id && LC.data && (LC.data.customers || []).find((c) => c.id === id)) || null;
  LC.cardOf = (id) => LC.cardNo(LC.cust(id));
  LC.nextCno = () => { let mx = LC.CNO_START - 1; ((LC.data && LC.data.customers) || []).forEach((c) => { if (+c.cno > mx) mx = +c.cno; }); return mx + 1; };
  LC.norm = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  LC.lev = lev;
  /* How well a record matches what was typed: card number first, then the name (also when it is misspelt), then the phone.
     0 = no match. A name typed with a spelling mistake (Abubakar / Abubekor, Fransisco / Francisco) still matches. */
  LC.score = (q, name, phone, cno) => {
    const raw = String(q || '').trim(); if (!raw) return 1;
    const digits = raw.replace(/\D/g, ''); const onlyNum = digits.length > 0 && digits.length === raw.replace(/[\s+()#:.\-]/g, '').replace(/^lc/i, '').length;
    if (cno && onlyNum && digits.length <= 6) { const c = String(cno); if (c === digits) return 100; if (digits.length >= 2 && c.indexOf(digits) === 0) return 86; }
    if (onlyNum && digits.length >= 4 && !/^lc/i.test(raw)) { const p = normPhone(phone); const d = normPhone(digits); if (p && (p.indexOf(d) >= 0 || p.indexOf(digits) >= 0)) return 76; }
    if (onlyNum) return 0;
    const qn = LC.norm(raw); const nm = LC.norm(name); if (!qn || !nm) return 0;
    if (nm === qn) return 98; if (nm.indexOf(qn) === 0) return 92; if ((' ' + nm).indexOf(' ' + qn) >= 0) return 88; if (nm.indexOf(qn) >= 0) return 80;
    const qw = qn.split(' ').filter(Boolean), nw = nm.split(' ');
    if (qw.every((w) => nm.indexOf(w) >= 0)) return 70;
    const near = (w) => nw.some((x) => { const k = w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0; if (!k) return x.indexOf(w) === 0; return lev(x, w) <= k || (x.length > w.length && lev(x.slice(0, w.length), w) <= k); });
    if (qw.every(near)) return 45;
    return 0;
  };
  LC.scoreCust = (q, c) => (c ? LC.score(q, c.name, c.phone, c.cno) : 0);
  /* search any list: get(x) returns [name, phone, cust_id or customer]; best matches first */
  LC.search = (q, list, get) => {
    if (!String(q || '').trim()) return list.slice();
    return list.map((x) => { const g = get(x); const c = typeof g[2] === 'object' ? g[2] : LC.cust(g[2]); return [x, Math.max(LC.score(q, g[0], g[1], c && c.cno), c && c.name !== g[0] ? LC.scoreCust(q, c) : 0)]; })
      .filter((p) => p[1] > 0).sort((a, b) => b[1] - a[1]).map((p) => p[0]);
  };
  LC.findCustomers = (q, n) => LC.search(q, (LC.data.customers || []).filter((c) => !/^walk-in \(/i.test(c.name || '')), (c) => [c.name, c.phone, c]).slice(0, n || 6);
  /* What a person is to La Cadie: their facilities and whether they hold a membership (for the card). */
  LC.custFacs = (id) => { const f = {}; (LC.data.sales || []).forEach((s) => { if (s.cust_id === id && s.status !== 'void' && LC.FAC[s.fac]) f[s.fac] = 1; }); (LC.data.memberships || []).forEach((m) => { if (m.cust_id === id && m.status !== 'void') f[m.fac] = 1; }); return LC.FACS.filter((x) => f[x]); };

  /* ================= PART PAYMENTS AND BALANCES OWED (v3.3) =================
     A sale can be paid in part: due = what the customer must pay, amount = money taken now.
     A later "balance payment" (kind 'balance', pays = the sale id) or an invoice payment (kind 'invoice', inv_id) reduces it.
     The same list is worked out by the server (open_debts in server.py), because the till only loads the last two days. */
  LC.invTotals = (inv, sales) => {
    const sub = (inv.lines || []).reduce((a, l) => a + Math.round((+l.qty || 0) * (+l.unit || 0)), 0); const disc = Math.max(0, Math.round(+inv.discount || 0)); const total = Math.max(0, sub - disc);
    const pays = (sales || (LC.data && LC.data.sales) || []).filter((s) => s.kind === 'invoice' && s.inv_id === inv.id && s.status !== 'void').sort((a, b) => (a.ts < b.ts ? -1 : 1));
    const paid = pays.reduce((a, s) => a + (s.amount || 0), 0);
    return { sub, disc, total, paid, balance: Math.max(0, total - paid), over: Math.max(0, paid - total), pays };
  };
  LC.computeDebts = (data) => {
    const sales = data.sales || []; const paid = {}; const out = [];
    sales.forEach((s) => { if (s.kind === 'balance' && s.pays && s.status !== 'void') paid[s.pays] = (paid[s.pays] || 0) + (s.amount || 0); });
    sales.forEach((s) => {
      if (s.status === 'void' || s.kind === 'balance' || s.kind === 'invoice' || s.due == null) return;
      const p = (s.amount || 0) + (paid[s.id] || 0); const open = Math.round(s.due - p);
      if (open > 0) out.push({ key: 's:' + s.id, src: 'sale', ref: s.id, no: s.no, cust_id: s.cust_id, name: s.name, phone: s.phone || '', fac: s.fac, what: s.label, date: s.date, due: s.due, base: s.amount || 0, paid: p, open });
    });
    (data.invoices || []).forEach((i) => {
      if (i.status === 'void') return; const T = LC.invTotals(i, sales);
      if (T.balance > 0) out.push({ key: 'i:' + i.id, src: 'invoice', ref: i.id, no: i.no, cust_id: i.cust_id, name: i.name, phone: i.phone || '', fac: i.fac, what: i.title || 'Invoice', date: i.date, from: i.from, to: i.to, due: T.total, paid: T.paid, open: T.balance });
    });
    return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  };
  LC.debts = () => (LC.data && LC.data.debts) || [];
  LC.debtsOf = (custId, name) => LC.debts().filter((d) => (custId ? d.cust_id === custId : LC.norm(d.name) === LC.norm(name)));
  LC.owes = (custId) => LC.sum(LC.debtsOf(custId), 'open');
  LC.debtText = (d) => (d.src === 'invoice' ? 'Invoice ' + d.no + ' · ' + LC.niceDate(d.from) + ' – ' + LC.niceDate(d.to) : (LC.FAC[d.fac] ? LC.FAC[d.fac].name + ' · ' : '') + d.what + ' · ' + LC.niceDate(d.date));
  LC.debtAge = (d) => Math.max(0, LC.dayDiff(d.date, LC.today()));
  /* keep the list of balances right on the screen at once, before the server answers */
  LC.afterWrites = (writes) => {
    const D = LC.data; if (!D) return;
    if (D.cash_from === '0000') { D.debts = LC.computeDebts(D); return; } // the dashboard holds every record: just work it out again
    const list = D.debts || (D.debts = []);
    writes.forEach(([t, r]) => {
      if (t !== 'sales' || !r || !r.id) return;
      if (r.kind === 'balance' || r.kind === 'invoice') {
        const d = list.find((x) => x.key === (r.kind === 'balance' ? 's:' + r.pays : 'i:' + r.inv_id)); if (!d || r.status === 'void') return;
        d.applied = d.applied || {}; if (d.applied[r.id]) return; d.applied[r.id] = 1; d.paid += r.amount || 0; d.open = Math.max(0, d.due - d.paid);
        if (!d.open) list.splice(list.indexOf(d), 1); return;
      }
      const k = 's:' + r.id; const i = list.findIndex((x) => x.key === k); const old = i >= 0 ? list[i] : null;
      const extra = old ? Math.max(0, old.paid - (old.base != null ? old.base : old.paid)) : 0;
      const open = r.due != null ? Math.round(r.due - (r.amount || 0) - extra) : 0;
      if (r.status === 'void' || !(open > 0)) { if (old) list.splice(i, 1); return; }
      const d = { key: k, src: 'sale', ref: r.id, no: r.no, cust_id: r.cust_id, name: r.name, phone: r.phone || '', fac: r.fac, what: r.label, date: r.date, due: r.due, base: r.amount || 0, paid: (r.amount || 0) + extra, open };
      if (old) list[i] = d; else list.push(d);
    });
  };
  /* The customer pays (part of) what they owe. Records the money as a sale on today's till so it counts in cash at hand. */
  LC.paying = {}; // payments being saved right now (a second click waits)
  LC.payBalance = async (d, amt, pay, note, opt) => {
    opt = opt || {}; const now = new Date(); const day = opt.date && opt.date <= LC.ymd(now) ? opt.date : LC.ymd(now); const ts = day + 'T' + LC.iso(now).slice(11); const by = (LC.user && LC.user.name) || 'Staff'; const inv = d.src === 'invoice';
    const key = d.key || (inv ? 'i:' : 's:') + d.ref;
    if (LC.paying[key]) throw new Error('This payment is still being saved. Please wait a moment.');
    // what is really owed right now (the window may have been opened before other payments were saved)
    let open = d.open;
    if (inv) { const iv = (LC.data.invoices || []).find((x) => x.id === d.ref); if (iv) { if (iv.status === 'void') throw new Error('Invoice ' + d.no + ' is cancelled: no payment can be recorded on it.'); open = Math.min(open, LC.invTotals(iv, LC.data.sales || []).balance); } }
    else { const cur = LC.debts().find((x) => x.key === key); if (cur) open = Math.min(open, cur.open); }
    amt = Math.round(+amt || 0); if (!(amt > 0)) throw new Error('Type the amount paid.');
    const same = (LC.data.sales || []).find((x) => x.status !== 'void' && (inv ? x.inv_id === d.ref : x.pays === d.ref) && Math.round(x.amount || 0) === amt && Math.abs(LC.parse(x.ts) - LC.parse(ts)) < 120000);
    if (same) throw new Error('The same payment (' + LC.money(amt) + ') was saved ' + Math.max(1, Math.round(Math.abs(LC.parse(ts) - LC.parse(same.ts)) / 1000)) + ' seconds ago (receipt ' + same.no + '). It was not saved again. If the customer really paid twice, wait 2 minutes.');
    if (!(open > 0)) throw new Error('Nothing is owed on this any more.');
    if (amt > open) throw new Error('That is more than is owed (' + LC.money(open) + ').');
    d = Object.assign({}, d, { open });
    const c = LC.cust(d.cust_id) || {};
    const s = { id: 's' + LC.uid(), no: nextNo(day), ts, date: day, hour: now.getHours(), fac: d.fac || 'turf', kind: inv ? 'invoice' : 'balance', ref: opt.ref || '', label: (inv ? 'Invoice ' + d.no + ' payment' : 'Balance payment') + ' · ' + (inv ? (d.what || '') : d.what), cust_id: d.cust_id, name: d.name, phone: d.phone || c.phone || '', ctype: c.ctype || 'individual', heads: 1, list: amt, amount: amt, cost: 0, discount: 0, status: 'ok', pay: pay || 'cash', by, note: note || ('Was owed ' + LC.money(d.open) + (amt < d.open ? ' · still owes ' + LC.money(d.open - amt) : ' · cleared')), member_id: null };
    if (inv) s.inv_id = d.ref; else s.pays = d.ref;
    const left = d.open - amt;
    const w = [['sales', s], ['notes', { id: 'n' + LC.uid(), ts, to: 'director', kind: 'paid', ref: d.ref, title: (inv ? (left ? 'Invoice ' + d.no + ' part-paid · ' : 'Invoice ' + d.no + ' paid in full · ') : left ? 'Part of a balance paid · ' : 'Balance cleared · ') + d.name, body: by + ' received ' + LC.money(amt) + ' for ' + LC.debtText(d) + (left ? '. Still owed: ' + LC.money(left) + '.' : '. Nothing more is owed on it.'), read: false }]];
    (LC.data.notes || []).filter((n) => n.kind === 'demand' && n.ref === d.ref && !n.read && !left).forEach((n) => w.push(['notes', Object.assign({}, n, { read: true })]));
    LC.paying[key] = 1;
    try { await LC.put(w); } finally { delete LC.paying[key]; }
    return { sale: s, left };
  };
  /* The director asks the attendant to collect a balance (shows on the till under Messages and Balances to collect). */
  LC.demand = async (d, msg) => {
    const ts = LC.iso(new Date()); const who = (LC.user && LC.user.name) || 'Director';
    const n = { id: 'n' + LC.uid(), ts, to: 'attendant', kind: 'demand', ref: d.ref, title: 'Collect ' + LC.money(d.open) + ' from ' + d.name + (LC.cardOf(d.cust_id) ? ' (' + LC.cardOf(d.cust_id) + ')' : ''), body: LC.debtText(d) + '. ' + (msg || 'Asked by ' + who + '.'), read: false };
    await LC.put([['notes', n]]); return n;
  };
  LC.demandedOn = (ref) => { const ns = (LC.data.notes || []).filter((n) => n.kind === 'demand' && n.ref === ref).sort((a, b) => (a.ts < b.ts ? 1 : -1)); return ns[0] || null; };

  /* Record a sale. o = {fac, kind, name, phone, ctype, heads, sessions, band, mins, when:'now'|'book', bdate, btime, paid, pay, discount:{amount, reason}, month, note,
       mstart (first day of a new membership, may be in the past), part (money taken now when paying only part), custom (turf: {mins, amount, date, time})}
     Returns {sale, membership, timer, booking, customer, newCustomer, debt}. */
  LC.sell = async (o) => {
    const now = new Date(); const ts = LC.iso(now); const by = (LC.user && LC.user.name) || 'Staff'; const today = LC.ymd(now);
    const writes = []; const res = {};
    let cust = o.forceNew ? null : LC.findCustomer(o.name, o.phone, o.cust_id);
    if (!cust) { cust = { id: 'c' + LC.uid(), name: o.name.trim(), phone: o.phone || '', ctype: o.ctype || 'individual', heads: +o.heads || 1, ts, by, cno: LC.nextCno() }; writes.push(['customers', cust]); res.newCustomer = true; }
    else {
      const ch = {}; if (o.ctype && cust.ctype !== o.ctype) { ch.ctype = o.ctype; ch.heads = +o.heads || cust.heads; } if (o.phone && !cust.phone) ch.phone = o.phone;
      if (Object.keys(ch).length) { cust = Object.assign({}, cust, ch); writes.push(['customers', cust]); }
    }
    res.customer = cust;
    const custom = o.fac === 'turf' && o.kind === 'custom';
    if (custom) { o.mins = Math.max(15, +o.cmins || 60); o.when = o.cdate && o.cdate > today ? 'book' : 'now'; o.bdate = o.cdate || today; o.btime = o.ctime; o.tstart = o.ctime; o.band = LC.bandFor(o.ctime || '12:00'); o.discount = null; }
    const q = LC.quote(Object.assign({}, o, { cust }));
    const director = LC.user && LC.user.role === 'director';
    const disc = o.discount && o.discount.amount != null && +o.discount.amount < q.list ? q.list - Math.max(0, +o.discount.amount) : 0;
    const due = q.list - disc;                                                     // what the customer must pay for this
    const part = o.part != null && o.part !== '' && +o.part < due ? Math.max(0, Math.round(+o.part)) : null;
    const amount = part != null ? part : due;                                      // money taken now
    const saleId = 's' + LC.uid();
    const venue = o.fac === 'venue';
    const book = (o.fac === 'turf' || venue) && o.when === 'book';
    const takeMoney = !book || o.paid;
    if (book || venue) {
      const vm = o.vlen === 'full' ? 720 : o.vlen === 'half' ? 360 : Math.max(1, +o.hours || 1) * 60;
      const b = { id: 'b' + LC.uid(), date: book ? o.bdate : today, time: book ? o.btime : pad(now.getHours()) + ':' + pad(now.getMinutes()), fac: venue ? 'venue' : 'turf', band: o.band || null, mins: venue ? vm : +o.mins,
        venue: venue ? o.venue : null, event: venue ? o.event : null, vlen: venue ? o.vlen : null, people: venue ? +o.heads || 0 : custom ? +o.heads || null : null, label: q.label,
        cust_id: cust.id, name: cust.name, phone: cust.phone, ctype: cust.ctype, amount: due, list: q.list, cost: q.cost, paid: !!takeMoney, sale_id: takeMoney ? saleId : null, status: book ? 'booked' : 'started', ts, by, note: o.note || '' };
      if (custom) b.custom = true;
      if (takeMoney && part != null) b.part_paid = part;
      writes.push(['bookings', b]); res.booking = b;
    }
    if (takeMoney) {
      const s = {
        id: saleId, no: nextNo(), ts, date: today, hour: now.getHours(), fac: o.fac, kind: custom ? 'turf' : o.kind, label: q.label,
        cust_id: cust.id, name: cust.name, phone: cust.phone, ctype: cust.ctype, heads: +o.heads || 1, sessions: o.sessions ? +o.sessions : null,
        band: o.band || null, mins: o.mins ? +o.mins : null, list: q.list, amount, cost: q.cost, discount: disc, reason: disc ? (o.discount.reason || '') : '',
        status: (disc || custom) && !director ? 'pending' : 'ok', pay: o.pay || 'cash', by, note: o.note || '', member_id: null, booking_id: res.booking ? res.booking.id : null,
      };
      if (part != null) { s.due = due; s.part = true; s.note = (s.note ? s.note + ' · ' : '') + 'Part payment: ' + LC.money(amount) + ' of ' + LC.money(due) + ', balance ' + LC.money(due - amount); }
      if (custom) { s.custom = true; s.note = (s.note ? s.note + ' · ' : '') + 'Custom price' + (o.cnote ? ': ' + o.cnote : '') + (book ? ' · for ' + LC.niceDate(o.bdate) + ' ' + o.btime : ''); }
      if (venue) { s.heads = +o.heads || 1; s.venue = o.venue; s.event = o.event; }
      if (o.kind === 'package' || o.kind === 'monthly') {
        const addSes = o.kind === 'package' ? +o.sessions * (+o.heads || 1) : null;
        const cur = o.topup ? (LC.data.memberships || []).find((x) => x.id === o.topup) : null;
        let m;
        if (cur) { // top up the membership they already have instead of opening a second one
          const to = o.kind === 'package' ? (LC.memberEnd(today) > cur.to ? LC.memberEnd(today) : cur.to) : LC.addDays(cur.to < today ? today : LC.addDays(cur.to, 1), LC.MEMBER_DAYS - 1);
          m = Object.assign({}, cur, { sessions: cur.sessions ? cur.sessions + addSes : null, amount: (cur.amount || 0) + amount, to, status: 'active', topups: (cur.topups || []).concat([{ ts, amount, sessions: addSes, sale_id: s.id, by }]) });
          if (part != null) m.due = (cur.due != null ? cur.due : cur.amount || 0) + due;
          if (o.kind === 'package') m.label = m.sessions + '-session package (topped up)';
          s.label = q.label + ' · top-up'; s.note = (s.note ? s.note + ' · ' : '') + 'Added to the current membership, now valid to ' + LC.niceDate(m.to);
        } else {
          // the 31 days count from the first day the member really started (the attendant may enter it a few days late)
          const from = o.mstart && o.mstart <= today && o.mstart >= LC.addDays(today, -62) ? o.mstart : today;
          m = { id: 'm' + LC.uid(), cust_id: cust.id, name: cust.name, phone: cust.phone, ctype: cust.ctype, heads: +o.heads || 1, fac: o.fac,
            plan: o.kind === 'package' ? 'aer' + o.sessions : 'bb_month', label: o.kind === 'package' ? q.label : '31-day membership', sessions: addSes, used: 0,
            month: LC.month(from), from, to: LC.memberEnd(from), amount, status: 'active', sale_id: s.id, ts, by, visits: 0 };
          if (part != null) m.due = due;
          if (from < today) s.note = (s.note ? s.note + ' · ' : '') + 'Started ' + LC.niceDate(from) + ' (entered late), valid to ' + LC.niceDate(m.to);
        }
        s.member_id = m.id; s.month = m.month; writes.push(['memberships', m]); res.membership = m;
      }
      writes.push(['sales', s]); res.sale = s;
      if (s.status === 'pending' && custom) writes.push(['notes', { id: 'n' + LC.uid(), ts, to: 'director', kind: 'custom', ref: s.id, title: 'Custom turf price to approve · ' + LC.money(due), body: by + ' agreed ' + LC.money(due) + ' with ' + cust.name + (cust.ctype !== 'individual' ? ' (' + (LC.CTYPES[cust.ctype] || '') + (o.heads > 1 ? ', ' + o.heads + ' people' : '') + ')' : '') + ' for ' + LC.durLabel(+o.mins) + ' on ' + LC.niceDate(o.bdate || today) + ' from ' + (o.btime || '') + (o.cnote ? '. ' + o.cnote : '') + '.', read: false }]);
      else if (s.status === 'pending') writes.push(['notes', { id: 'n' + LC.uid(), ts, to: 'director', kind: 'discount', ref: s.id, title: 'Discount to approve · ' + LC.money(disc), body: by + ' charged ' + cust.name + ' ' + LC.money(due) + ' instead of ' + LC.money(q.list) + ' (' + LC.FAC[o.fac].name + ', ' + q.label + ')' + (s.reason ? '. Reason: ' + s.reason : ''), read: false }]);
      if (part != null) { res.debt = { open: due - amount, due, paid: amount }; writes.push(['notes', { id: 'n' + LC.uid(), ts, to: 'director', kind: 'part', ref: s.id, title: 'Part payment · ' + cust.name + ' owes ' + LC.money(due - amount), body: by + ' took ' + LC.money(amount) + ' of ' + LC.money(due) + ' (' + LC.FAC[o.fac].name + ', ' + q.label + '). Balance to collect: ' + LC.money(due - amount) + '.', read: false }]); }
    }
    if (o.fac === 'turf' && !book) {
      // the game counts from the start time chosen on the till (default: now) until the hours paid for are over
      const st = o.tstart ? LC.parse(today + 'T' + o.tstart + ':00') : now;
      const end = new Date(st.getTime() + (+o.mins) * 60000);
      const t = { id: 't' + LC.uid(), sale_id: saleId, fac: 'turf', name: cust.name, phone: cust.phone, start: LC.iso(st), end: LC.iso(end), mins: +o.mins, band: o.band, date: today, status: 'running', by };
      if (custom) t.custom = true;
      if (res.sale) res.sale.note = (res.sale.note ? res.sale.note + ' · ' : '') + 'Time on the turf ' + LC.time(t.start) + '–' + LC.time(t.end);
      writes.push(['timers', t]); res.timer = t;
    }
    await LC.put(writes);
    res.customer = LC.cust(cust.id) || cust;
    return res;
  };

  /* A team with a monthly turf invoice checks in to play: logs the visit and starts the turf timer. */
  LC.checkinTurf = async (m, o) => {
    const now = new Date(); const ts = LC.iso(now); const by = (LC.user && LC.user.name) || 'Staff'; const mins = Math.max(15, +o.mins || 120); const today = LC.ymd(now);
    const st = o.tstart ? LC.parse(today + 'T' + o.tstart + ':00') : now; const end = new Date(st.getTime() + mins * 60000);
    const s = { id: 's' + LC.uid(), no: nextNo(), ts, date: today, hour: now.getHours(), fac: 'turf', kind: 'visit', label: 'Team check-in · ' + LC.durLabel(mins), cust_id: m.cust_id, name: m.name, phone: m.phone, ctype: m.ctype, heads: Math.max(1, +o.heads || m.heads || 1), mins, band: LC.bandFor(LC.time(LC.iso(st))), list: 0, amount: 0, cost: 0, discount: 0, status: 'ok', pay: '-', by, member_id: m.id, note: 'Team membership until ' + LC.niceDate(m.to) + ' · on the turf ' + LC.time(LC.iso(st)) + '–' + LC.time(LC.iso(end)) };
    const t = { id: 't' + LC.uid(), sale_id: s.id, fac: 'turf', member: true, name: m.name, phone: m.phone, start: LC.iso(st), end: LC.iso(end), mins, band: s.band, date: today, status: 'running', by };
    const mm = Object.assign({}, m, { last: ts, visits: (m.visits || 0) + 1 });
    await LC.put([['memberships', mm], ['sales', s], ['timers', t]]); return { sale: s, membership: mm, timer: t };
  };

  /* Member check-in: logs the visit in the register and uses one session (aerobics packages). */
  LC.checkin = async (m, heads) => {
    const now = new Date(); const ts = LC.iso(now); const by = (LC.user && LC.user.name) || 'Staff'; const h = Math.max(1, +heads || 1);
    const used = (m.used || 0) + (m.sessions ? h : 0);
    const mm = Object.assign({}, m, { used, last: ts, visits: (m.visits || 0) + 1, status: m.sessions && used >= m.sessions ? 'used' : m.status });
    const s = { id: 's' + LC.uid(), no: nextNo(), ts, date: LC.ymd(now), hour: now.getHours(), fac: m.fac, kind: 'visit', label: 'Member check-in', cust_id: m.cust_id, name: m.name, phone: m.phone, ctype: m.ctype, heads: h, list: 0, amount: 0, cost: 0, discount: 0, status: 'ok', pay: '-', by, member_id: m.id, note: m.sessions ? (mm.sessions - used) + ' of ' + m.sessions + ' sessions left' : 'Monthly member' };
    const w = [['memberships', mm], ['sales', s]];
    if (mm.status === 'used') w.push(['notes', { id: 'n' + LC.uid(), ts, to: 'director', kind: 'usedup', title: m.name + ' used all ' + m.sessions + ' sessions', body: m.label + ' (paid ' + LC.niceDate(m.from) + ') is finished. Offer a top-up.', read: false }]);
    await LC.put(w); return { sale: s, membership: mm };
  };

  /* Start a booked turf slot (collects payment first if the booking was not paid). */
  LC.startBooking = async (b, pay) => {
    const now = new Date(); const ts = LC.iso(now); const by = (LC.user && LC.user.name) || 'Staff'; const w = [];
    let saleId = b.sale_id; const venue = b.fac === 'venue';
    if (!b.paid && b.hold) { // v3.5: paid from the client's wallet in the app: the held money becomes the sale now
      const r = await LC.api('POST', 'api/desk/use_hold', { id: b.hold }); saleId = r.sale.id; b = Object.assign({}, b, { paid: true, sale_id: saleId });
      if (LC.data) { (LC.data.sales = LC.data.sales || []).push(r.sale); const wl = (LC.data.wallet || []).find((x) => x.id === r.entry.id); if (wl) Object.assign(wl, r.entry); }
    }
    if (!b.paid) {
      saleId = 's' + LC.uid();
      w.push(['sales', { id: saleId, no: nextNo(), ts, date: LC.ymd(now), hour: now.getHours(), fac: b.fac === 'aerobics' || b.fac === 'basketball' ? b.fac : venue ? 'venue' : 'turf', kind: b.fac === 'aerobics' || b.fac === 'basketball' ? 'daily' : venue ? 'venue' : 'turf', label: b.label || ((b.band === 'evening' ? 'Evening' : 'Day time') + ' · ' + LC.durLabel(b.mins)), cust_id: b.cust_id, name: b.name, phone: b.phone, ctype: b.ctype, heads: venue || b.fac === 'aerobics' || b.fac === 'basketball' ? b.people || 1 : 1, band: b.band, mins: b.mins, venue: b.venue || null, event: b.event || null, list: b.list || b.amount, amount: b.amount, cost: b.cost, discount: (b.list || b.amount) - b.amount, status: 'ok', pay: pay || 'cash', by, booking_id: b.id }]);
    }
    if (venue || b.fac === 'aerobics' || b.fac === 'basketball') { w.push(['bookings', Object.assign({}, b, { status: 'started', paid: true, sale_id: saleId })]); await LC.put(w); return null; }
    const end = new Date(now.getTime() + b.mins * 60000);
    const t = { id: 't' + LC.uid(), sale_id: saleId, booking_id: b.id, fac: 'turf', name: b.name, phone: b.phone, start: ts, end: LC.iso(end), mins: b.mins, band: b.band, date: LC.ymd(now), status: 'running', by };
    w.push(['bookings', Object.assign({}, b, { status: 'started', paid: true, sale_id: saleId })]); w.push(['timers', t]);
    await LC.put(w); return t;
  };

  /* More time on the turf: moves the timer and charges the difference to the longer slot. */
  LC.extendTimer = async (t, newMins, pay) => {
    const now = new Date(); const ts = LC.iso(now); const by = (LC.user && LC.user.name) || 'Staff';
    const p = LC.prices().turf[t.band || 'day']; const diff = p[newMins].price - p[t.mins].price; const cdiff = p[newMins].cost - p[t.mins].cost;
    const end = new Date(LC.parse(t.start).getTime() + newMins * 60000);
    const w = [['timers', Object.assign({}, t, { mins: newMins, end: LC.iso(end), warned: false, upped: false })]];
    w.push(['sales', { id: 's' + LC.uid(), no: nextNo(), ts, date: LC.ymd(now), hour: now.getHours(), fac: 'turf', kind: 'turf_ext', label: 'Extra time · to ' + LC.durLabel(newMins), cust_id: null, name: t.name, phone: t.phone, heads: 1, band: t.band, mins: newMins - t.mins, list: diff, amount: diff, cost: cdiff, discount: 0, status: 'ok', pay: pay || 'cash', by, note: 'Extended from ' + LC.durLabel(t.mins) }]);
    await LC.put(w);
  };
  LC.endTimer = async (t) => LC.put([['timers', Object.assign({}, t, { status: 'done', ended: LC.iso(new Date()) })]]);
  LC.flagTimeUp = async (t) => LC.put([['timers', Object.assign({}, t, { upped: true })], ['notes', { id: 'n' + LC.uid(), ts: LC.iso(new Date()), to: 'director', kind: 'timeup', ref: t.id, title: 'Turf time up · ' + t.name, body: LC.durLabel(t.mins) + ' slot started ' + LC.time(t.start) + ', ended ' + LC.time(t.end) + '.', read: false }]]);

  LC.addExpense = async (e) => {
    const now = new Date();
    const a = e.acct && LC.acct ? LC.acct(e.acct) : null;
    const r = { id: 'e' + LC.uid(), ts: LC.iso(now), date: e.date || LC.ymd(now), acct: e.acct || null, item: a ? a.name : String(e.item).trim(), qty: +e.qty || 1, unit: +e.unit || 0, total: Math.round((+e.qty || 1) * (+e.unit || 0)), fac: e.fac || 'general', paid_from: e.paid_from || '1000', ref: e.ref || '', by: (LC.user && LC.user.name) || 'Staff', role: (LC.user && LC.user.role) || '', note: e.note || '' };
    await LC.put([['expenses', r]]); return r;
  };
  /* Only the director edits or cancels an expense; the old values are kept in its history. */
  LC.editExpense = async (e, ch) => {
    const ts = LC.iso(new Date()); const who = (LC.user && LC.user.name) || 'Director';
    const prev = { acct: e.acct || null, item: e.item, qty: e.qty, unit: e.unit, total: e.total, fac: e.fac, date: e.date, note: e.note || '', paid_from: e.paid_from || '1000', status: e.status || 'ok' };
    if (ch.acct && LC.acct) { const a = LC.acct(ch.acct); if (a) ch.item = a.name; }
    const r = Object.assign({}, e, ch, { edited_by: who, edited_at: ts, history: (e.history || []).concat([Object.assign({ at: ts, by: who }, prev)]) });
    r.total = Math.round((+r.qty || 0) * (+r.unit || 0)); if (ch.status !== 'void') r.status = e.status === 'void' && !ch.restore ? 'void' : 'ok'; delete r.restore;
    await LC.put([['expenses', r]]); return r;
  };

  /* The director corrects any entry made at the till. The old values are kept in the record's history. */
  LC.editRec = async (table, rec, ch, extra) => {
    const ts = LC.iso(new Date()); const who = (LC.user && LC.user.name) || 'Director';
    const prev = {}; Object.keys(ch).forEach((k) => (prev[k] = rec[k] === undefined ? null : rec[k]));
    const r = Object.assign({}, rec, ch, { edited_by: who, edited_at: ts, history: (rec.history || []).concat([Object.assign({ at: ts, by: who }, prev)]) });
    await LC.put([[table, r]].concat(extra || [])); return r;
  };
  LC.saveJournal = async (j) => { const now = new Date(); const r = Object.assign({ id: 'j' + LC.uid(), ts: LC.iso(now), by: (LC.user && LC.user.name) || 'Accountant', no: 'JV-' + LC.ymd(now).slice(2).replace(/-/g, '') + '-' + String(((LC.data.journals || []).length % 900) + 1).padStart(3, '0'), status: 'ok' }, j); await LC.put([['journals', r]]); return r; };

  LC.saveCampaign = async (c) => { const r = Object.assign({ id: 'k' + LC.uid(), ts: LC.iso(new Date()), by: (LC.user && LC.user.name) || 'Staff' }, c); await LC.put([['campaigns', r]]); return r; };

  /* ================= CASH AT HAND, CASH AT BANK, AVAILABLE CASH =================
     Money moves:  cash sale -> AT HAND -> (attendant banks it) -> AT BANK -> (bank spending) -> out.
       cash sale                           -> at hand            card / bank / mobile money sale -> at bank
       expense paid from 1000 (till cash)  -> out of hand        expense paid from 1015 / 1010     -> out of the bank
       deposit (the attendant banked)      -> hand to bank       journal lines on 1000 / 1015 / 1010 (opening balances, capital, transfers)
     Available cash = cash at hand + cash at bank. The same rules run on the server (cash_before in server.py). */
  const HAND = { '1000': 1 }, BANK = { '1015': 1, '1010': 1 };
  const PAYA = { cash: '1000', momo: '1010', card: '1015', bank: '1015', wallet: '2150' };
  LC.handExp = (e) => HAND[e.paid_from || '1000'] === 1;
  LC.flowOf = (t, r) => {
    if (!r || r.status === 'void' || !r.date) return null;
    const f = { date: r.date, cashIn: 0, otherIn: 0, handExp: 0, bankExp: 0, banked: 0, jHand: 0, jBank: 0 };
    if (t === 'sales') { if (!(r.amount > 0)) return null; const a = r.cash_acct || PAYA[r.pay] || '1000'; if (HAND[a]) f.cashIn = r.amount; else if (BANK[a]) f.otherIn = r.amount; else return null; }
    else if (t === 'expenses') { const a = r.paid_from || '1000'; if (HAND[a]) f.handExp = r.total || 0; else if (BANK[a]) f.bankExp = r.total || 0; else return null; }
    else if (t === 'deposits') f.banked = +r.amount || 0;
    else if (t === 'journals') { (r.lines || []).forEach((l) => { const v = (+l.dr || 0) - (+l.cr || 0); if (HAND[l.acct]) f.jHand += v; else if (BANK[l.acct]) f.jBank += v; }); if (!f.jHand && !f.jBank) return null; }
    else return null;
    return f;
  };
  const FLOW_T = ['sales', 'expenses', 'deposits', 'journals'];
  const handOf = (f) => f.cashIn - f.handExp - f.banked + f.jHand;
  const bankOf = (f) => f.otherIn - f.bankExp + f.banked + f.jBank;
  /* balances from every record before `day` (used by the practice copy that runs in the browser) */
  LC.cashBefore = (db, day) => { let hand = 0, bank = 0; FLOW_T.forEach((t) => (db[t] || []).forEach((r) => { if (!(r.date < day)) return; const f = LC.flowOf(t, r); if (f) { hand += handOf(f); bank += bankOf(f); } })); return { hand: Math.round(hand), bank: Math.round(bank) }; };
  /* Day by day book of the money for [from, to]. data holds the records from data.cash_from onwards
     and data.cash_bf = the balances just before cash_from (worked out by the server). */
  LC.cashBook = (data, from, to) => {
    data = data || LC.data; const start = data.cash_from || '0000'; const bf = data.cash_bf || { hand: 0, bank: 0 };
    let hand = bf.hand || 0, bank = bf.bank || 0; const byDay = {}; const deps = {};
    FLOW_T.forEach((t) => (data[t] || []).forEach((r) => {
      if (r.date < start) return; const f = LC.flowOf(t, r); if (!f) return;
      const d = byDay[f.date] || (byDay[f.date] = { cashIn: 0, otherIn: 0, handExp: 0, bankExp: 0, banked: 0, jHand: 0, jBank: 0 });
      Object.keys(d).forEach((k) => (d[k] += f[k]));
      if (t === 'deposits') (deps[f.date] = deps[f.date] || []).push(r);
    }));
    Object.keys(byDay).forEach((d) => { if (d < from) { hand += handOf(byDay[d]); bank += bankOf(byDay[d]); } });
    const open = { hand: Math.round(hand), bank: Math.round(bank) };
    const rows = LC.days(from, to).map((date) => {
      const x = byDay[date] || { cashIn: 0, otherIn: 0, handExp: 0, bankExp: 0, banked: 0, jHand: 0, jBank: 0 };
      const handBf = hand, bankBf = bank;
      hand += handOf(x); bank += bankOf(x);
      return Object.assign({ date, handBf: Math.round(handBf), bankBf: Math.round(bankBf), dayHand: x.cashIn - x.handExp, hand: Math.round(hand), bank: Math.round(bank), avail: Math.round(hand + bank), deposits: deps[date] || [] }, x);
    });
    const T = {}; ['cashIn', 'otherIn', 'handExp', 'bankExp', 'banked', 'jHand', 'jBank', 'dayHand'].forEach((k) => (T[k] = LC.sum(rows, k)));
    const last = rows[rows.length - 1] || { hand: open.hand, bank: open.bank, avail: open.hand + open.bank };
    return { from, to, rows, open, T, end: { hand: last.hand, bank: last.bank, avail: last.avail } };
  };
  /* Balances right now (end of today, or of `day`). */
  LC.cashNow = (data, day) => { day = day || LC.today(); return LC.cashBook(data, day, day).rows[0]; };
  /* The attendant (or the director) records money taken to the bank. It leaves cash at hand at once. */
  LC.recordDeposit = async (o) => {
    const now = new Date(); const who = (LC.user && LC.user.name) || 'Attendant';
    const r = { id: 'd' + LC.uid(), ts: LC.iso(now), date: o.date || LC.ymd(now), amount: Math.round(+o.amount || 0), slip: String(o.slip || '').trim(), bank: o.bank || 'Stanbic Bank', note: String(o.note || '').trim(), by: who, role: (LC.user && LC.user.role) || '', status: 'ok' };
    const left = o.leftAfter != null ? ' · ' + LC.money(o.leftAfter) + ' still at hand' : '';
    const w = [['deposits', r]];
    if (!LC.user || LC.user.role === 'attendant') w.push(['notes', { id: 'n' + LC.uid(), ts: r.ts, to: 'director', kind: 'banked', ref: r.id, title: 'Banked ' + LC.money(r.amount) + ' · ' + who, body: LC.niceDate(r.date) + (r.slip ? ' · deposit slip ' + r.slip : ' · no slip number') + left + '.', read: false }]);
    await LC.put(w); return r;
  };
  LC.photoAdd = async (b) => { if (LC.mode !== 'server') throw new Error('Photos are kept on the La Cadie computer / online system. This practice copy in the browser cannot store them.'); const r = await LC.backend.photoAdd(b); if (LC.data) (LC.data.photos = LC.data.photos || []).unshift(r.photo); return r.photo; };
  LC.photoDel = async (id) => { await LC.backend.photoDel(id); if (LC.data) LC.data.photos = (LC.data.photos || []).filter((p) => p.id !== id); };

  /* End-of-day report: what each facility earned, who paid (teams by name, people by name), expenses and CASH AT HAND.
     Cash at hand = money in - expenses typed in that day. Direct costs (cost prices) are left out here: they are not cash
     paid out on the day. The dashboard and the accountant's reports still use them for net profit. */
  LC.dayReport = (date, data) => {
    data = data || LC.data; const sales = (data.sales || []).filter((s) => s.date === date && s.status !== 'void');
    const exps = LC.liveExp(data.expenses).filter((e) => e.date === date && LC.handExp(e)); // only what the attendant paid out of the day's cash
    const facs = LC.FACS.map((f) => {
      const ss = sales.filter((s) => s.fac === f); const ex = exps.filter((e) => e.fac === f);
      const payers = {}; ss.filter((s) => s.amount > 0).forEach((s) => { const k = s.cust_id || s.name; const p = payers[k] || (payers[k] = { name: s.name, ctype: s.ctype || 'individual', heads: 0, amount: 0, items: [] }); p.amount += s.amount; p.heads += s.kind === 'balance' || s.kind === 'invoice' ? 0 : s.heads || 1; if (p.items.indexOf(s.label) < 0) p.items.push(s.label); });
      const members = {}; ss.filter((s) => s.kind === 'visit').forEach((s) => { members[s.name] = (members[s.name] || 0) + (s.heads || 1); });
      const list = Object.values(payers).sort((a, b) => b.amount - a.amount);
      const rev = LC.sum(ss, 'amount'), cost = LC.sum(ss, 'cost'), exp = LC.sum(ex, 'total');
      const cashIn = LC.sum(ss.filter((s) => (s.cash_acct || PAYA[s.pay] || '1000') === '1000'), 'amount');
      return { fac: f, name: LC.FAC[f].name, rev, cost, exp, cashIn, net: rev - cost - exp, cash: cashIn - exp, people: LC.sum(ss, LC.visitors), teams: list.filter((x) => x.ctype !== 'individual'), individuals: list.filter((x) => x.ctype === 'individual'), members: Object.keys(members).map((k) => ({ name: k, heads: members[k] })), expenses: ex, active: ss.length > 0 || ex.length > 0 };
    });
    const general = exps.filter((e) => e.fac === 'general');
    const rev = LC.sum(sales, 'amount'), cost = LC.sum(sales, 'cost'), exp = LC.sum(exps, 'total');
    const byPay = {}; sales.filter((s) => s.amount > 0).forEach((s) => { byPay[s.pay] = (byPay[s.pay] || 0) + s.amount; });
    const pend = sales.filter((s) => s.status === 'pending');
    const B = LC.cashNow(data, date); const cashIn = B.cashIn;
    const part = sales.filter((s) => s.due != null && s.due > (s.amount || 0) && s.kind !== 'balance' && s.kind !== 'invoice').map((s) => ({ name: s.name, fac: s.fac, label: s.label, due: s.due, paid: s.amount || 0, owes: s.due - (s.amount || 0) }));
    const collected = sales.filter((s) => (s.kind === 'balance' || s.kind === 'invoice') && s.amount > 0).map((s) => ({ name: s.name, fac: s.fac, label: s.label, amount: s.amount }));
    return { date, facs, general, part, collected, genExp: LC.sum(general, 'total'), rev, cost, exp, cashIn, otherIn: B.otherIn, net: rev - cost - exp, cash: cashIn - exp,
      handBf: B.handBf, banked: B.banked, deposits: B.deposits, handOther: B.jHand, handTotal: B.hand, bank: B.bank, avail: B.avail, byPay, payments: sales.filter((s) => s.amount > 0).length, people: LC.sum(sales, LC.visitors), pending: pend.length, pendingAmt: LC.sum(pend, 'discount') };
  };
  LC.reportText = (R) => {
    const L = ['*LA CADIE SPORTS & LEISURE PARK*', '*End of day report · ' + LC.niceDate(R.date) + '*', ''];
    R.facs.filter((f) => f.active).forEach((f) => {
      L.push('*' + f.name + '*: ' + LC.money(f.rev));
      f.teams.forEach((t) => L.push('  • ' + t.name + ' (' + (LC.CTYPES[t.ctype] || 'Team') + (t.heads > 1 ? ', ' + t.heads + ' people' : '') + '): ' + LC.num(t.amount)));
      f.individuals.forEach((t) => L.push('  • ' + t.name + (t.heads > 1 ? ' ×' + t.heads : '') + ': ' + LC.num(t.amount)));
      if (f.members.length) L.push('  Members who came: ' + f.members.map((m) => m.name).join(', '));
      if (f.exp) L.push('  Expenses: ' + LC.num(f.exp));
      L.push('  Cash at hand: ' + LC.num(f.cash), '');
    });
    if ((R.part || []).length) { L.push('*Part payments (balance still owed)*'); R.part.forEach((p) => L.push('  • ' + p.name + ': paid ' + LC.num(p.paid) + ' of ' + LC.num(p.due) + ', owes ' + LC.num(p.owes))); L.push(''); }
    if ((R.collected || []).length) { L.push('*Balances collected*'); R.collected.forEach((p) => L.push('  • ' + p.name + ': ' + LC.num(p.amount))); L.push(''); }
    if (R.genExp) L.push('*Whole facility expenses*: ' + LC.num(R.genExp));
    L.push('', '*Money in*: ' + LC.money(R.rev), 'Expenses from cash: ' + LC.money(R.exp), "*TODAY'S CASH AT HAND: " + LC.money(R.cash) + '*', 'Brought forward (not banked): ' + LC.money(R.handBf));
    if (R.banked) L.push('Banked: -' + LC.money(R.banked) + (R.deposits.length ? ' (slip ' + R.deposits.map((d) => d.slip || '-').join(', ') + ')' : ''));
    if (R.handOther) L.push('Other cash adjustments: ' + LC.money(R.handOther));
    L.push('*CASH AT HAND INCL. PREVIOUS DAYS: ' + LC.money(R.handTotal) + '*');
    const pays = Object.keys(R.byPay).map((k) => (LC.PAY[k] || k) + ' ' + LC.num(R.byPay[k])).join(' · '); if (pays) L.push('Paid by: ' + pays);
    if (R.pending) L.push('Discounts waiting for approval: ' + R.pending);
    return L.join('\n');
  };

  LC.decide = async (s, yes) => {
    const ts = LC.iso(new Date()); const who = (LC.user && LC.user.name) || 'Director';
    const s2 = yes ? Object.assign({}, s, { status: 'ok', approved_by: who, approved_at: ts }) : Object.assign({}, s, { status: 'ok', amount: s.list, discount: 0, refused_by: who, refused_at: ts, note: (s.note ? s.note + ' · ' : '') + 'Discount refused: collect ' + LC.money(s.list - s.amount) });
    const w = [['sales', s2], ['notes', { id: 'n' + LC.uid(), ts, to: 'attendant', kind: yes ? 'approved' : 'refused', ref: s.id, title: yes ? (s.custom ? 'Custom price approved · ' : 'Discount approved · ') + s.name : 'Discount refused · collect ' + LC.money(s.list - s.amount), body: s.name + ' · ' + LC.FAC[s.fac].name + ' · ' + s.label, read: false }]];
    if (s2.member_id) { const m = (LC.data.memberships || []).find((x) => x.id === s2.member_id); if (m) w.push(['memberships', Object.assign({}, m, { amount: s2.amount })]); }
    (LC.data.notes || []).filter((n) => n.ref === s.id && n.kind === 'discount' && !n.read).forEach((n) => w.push(['notes', Object.assign({}, n, { read: true })]));
    await LC.put(w);
  };

  /* ---------------- analytics ---------------- */
  LC.isRevenue = (s) => s.status !== 'void';
  LC.sum = (arr, f) => arr.reduce((a, x) => a + (typeof f === 'function' ? f(x) : x[f] || 0), 0);
  LC.group = (arr, f) => arr.reduce((o, x) => { const k = typeof f === 'function' ? f(x) : x[f]; (o[k] = o[k] || []).push(x); return o; }, {});
  LC.visitors = (s) => (s.kind === 'turf_ext' || s.kind === 'balance' || s.kind === 'invoice' ? 0 : s.kind === 'turf' ? 1 : s.kind === 'package' || s.kind === 'monthly' ? 0 : s.heads || 1);
  // a package or monthly purchase is not a visit; the first check-in is. A turf slot counts as one booking.
  LC.days = (from, to) => { const out = []; let d = from; while (d <= to && out.length < 800) { out.push(d); d = LC.addDays(d, 1); } return out; };

  /* ---------------- practice data ---------------- */
  LC.seed = () => {
    let r = 20261126; const rnd = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const first = ['Grace', 'Brian', 'Sarah', 'Joseph', 'Patience', 'Ivan', 'Esther', 'Moses', 'Doreen', 'Ronald', 'Sharon', 'Allan', 'Brenda', 'Derrick', 'Juliet', 'Kenneth', 'Lydia', 'Martin', 'Naome', 'Oscar', 'Prossy', 'Robert', 'Stella', 'Timothy', 'Winnie', 'Edgar', 'Faith', 'Hassan', 'Irene', 'Jonah', 'Annet', 'Collins', 'Diana', 'Emma', 'Gloria', 'Henry', 'Joan', 'Kevin', 'Lillian', 'Mark'];
    const last = ['Nakato', 'Ssemakula', 'Namuli', 'Okello', 'Achieng', 'Mugisha', 'Nabirye', 'Kato', 'Atuhaire', 'Wasswa', 'Nansubuga', 'Tumusiime', 'Akello', 'Mukasa', 'Kyomuhendo', 'Ochieng', 'Nalubega', 'Byaruhanga', 'Auma', 'Lubega', 'Namatovu', 'Kizza', 'Asiimwe', 'Kiggundu'];
    const phone = () => '07' + pick(['0', '5', '7', '8']) + Math.floor(1000000 + rnd() * 8999999);
    const users = [
      { id: 'u1', name: 'Director', role: 'director', username: 'boss', pass: 'lacadie123', pin: '9999' },
      { id: 'u4', name: 'Accountant', role: 'accountant', username: 'accounts', pass: 'lacadie123' },
      { id: 'u2', name: 'Grace', role: 'attendant', pin: '1234' },
      { id: 'u3', name: 'Brian', role: 'attendant', pin: '2222' },
    ];
    const customers = [];
    for (let i = 0; i < 70; i++) customers.push({ id: 'c' + i, name: pick(first) + ' ' + pick(last), phone: phone(), ctype: 'individual', heads: 1, ts: '2026-08-20T10:00:00', by: 'Grace' });
    const groups = [
      { id: 'g1', name: 'Kitende Hill Primary School', ctype: 'school', heads: 24, contact: 'Mr. Kasozi (sports master)', rate: { basketball_daily: 4000 } },
      { id: 'g2', name: 'St. Mary\'s College Kisubi U-17', ctype: 'school', heads: 15, contact: 'Coach Ojok' },
      { id: 'g3', name: 'Entebbe Road Ballers', ctype: 'club', heads: 10, contact: 'Derrick' },
      { id: 'g4', name: 'Stanbic Kitende Staff', ctype: 'group', heads: 14, contact: 'HR office' },
      { id: 'g5', name: 'Makandwa Fitness Mums', ctype: 'group', heads: 8, contact: 'Juliet' },
      { id: 'g6', name: 'Old Boys FC', ctype: 'club', heads: 14, contact: 'Ronald' },
      { id: 'g7', name: 'Sunday Five-a-side', ctype: 'group', heads: 10, contact: 'Moses' },
    ];
    groups.forEach((g) => customers.push(Object.assign({ phone: phone(), ts: '2026-08-20T10:00:00', by: 'Grace' }, g)));
    const P = LC.DEFAULT_PRICES; const sales = []; const memberships = []; const bookings = []; const timers = []; const expenses = []; const notes = [];
    const T = LC.today(); const start = LC.addDays(LC.monthStart(LC.prevMonth(LC.prevMonth(LC.month(T)))), 0);
    let seq = {};
    const no = (d) => { seq[d] = (seq[d] || 0) + 1; return d.slice(2).replace(/-/g, '') + '-' + String(seq[d]).padStart(3, '0'); };
    const now = new Date(); const nowH = now.getHours(); const nowM = now.getMinutes();
    const mk = (d, h, m, o) => { const ts = d + 'T' + pad(h) + ':' + pad(m) + ':' + pad(Math.floor(rnd() * 59)); const s = Object.assign({ id: 's' + sales.length + 'x', no: no(d), ts, date: d, hour: h, heads: 1, discount: 0, status: 'ok', pay: rnd() < 0.55 ? 'cash' : rnd() < 0.93 ? 'momo' : 'card', by: rnd() < 0.7 ? 'Grace' : 'Brian', member_id: null }, o); s.list = s.list == null ? s.amount : s.list; sales.push(s); return s; };
    const isPast = (d, h, m) => d < T || (d === T && (h < nowH || (h === nowH && m <= nowM)));
    const months = []; for (let d = start; d <= T; d = LC.addDays(d, 1)) { const mo = LC.month(d); if (months.indexOf(mo) < 0) months.push(mo); }
    // memberships are bought on any day and run for 31 days
    for (let d = start; d <= T; d = LC.addDays(d, 1)) {
      const na = (rnd() < 0.7 ? 1 : 0) + (rnd() < 0.25 ? 1 : 0);
      for (let i = 0; i < na; i++) {
        const c = customers[Math.floor(rnd() * 60)]; const ses = pick([4, 8, 8, 12, 4, 8]); const k = P.aerobics.packages.find((x) => x.sessions === ses); const h = pick([6, 7, 17, 18]); const mm0 = Math.floor(rnd() * 50);
        if (!isPast(d, h, mm0)) continue;
        const s1 = mk(d, h, mm0, { fac: 'aerobics', kind: 'package', label: ses + '-session package', cust_id: c.id, name: c.name, phone: c.phone, ctype: 'individual', sessions: ses, amount: k.price, cost: k.cost, month: LC.month(d) });
        const m = { id: 'm' + memberships.length + 'x', cust_id: c.id, name: c.name, phone: c.phone, ctype: 'individual', heads: 1, fac: 'aerobics', plan: 'aer' + ses, label: s1.label, sessions: ses, used: 0, month: LC.month(d), from: d, to: LC.memberEnd(d), amount: k.price, status: 'active', sale_id: s1.id, ts: s1.ts, by: s1.by, visits: 0 };
        s1.member_id = m.id; memberships.push(m);
      }
      if (rnd() < 0.22) {
        const c = customers[Math.floor(rnd() * 60)]; const h = pick([16, 17, 18]); const mm0 = Math.floor(rnd() * 50);
        if (isPast(d, h, mm0)) {
          const s1 = mk(d, h, mm0, { fac: 'basketball', kind: 'monthly', label: 'Monthly membership', cust_id: c.id, name: c.name, phone: c.phone, ctype: 'individual', amount: 20000, cost: 10000, month: LC.month(d) });
          const m = { id: 'm' + memberships.length + 'x', cust_id: c.id, name: c.name, phone: c.phone, ctype: 'individual', heads: 1, fac: 'basketball', plan: 'bb_month', label: '31-day membership', sessions: null, used: 0, month: LC.month(d), from: d, to: LC.memberEnd(d), amount: 20000, status: 'active', sale_id: s1.id, ts: s1.ts, by: s1.by, visits: 0 };
          s1.member_id = m.id; memberships.push(m);
        }
      }
    }
    // a school pays a 31-day basketball membership for its team, renewing every 31 days
    for (let d0 = LC.addDays(start, 2); d0 <= T; d0 = LC.addDays(d0, LC.MEMBER_DAYS)) {
      const g = groups[1]; const s1 = mk(d0, 15, 10, { fac: 'basketball', kind: 'monthly', label: 'Monthly membership', cust_id: g.id, name: g.name, phone: '', ctype: 'school', heads: 15, amount: 300000, list: 300000, cost: 150000, month: LC.month(d0), pay: 'bank' });
      const m = { id: 'm' + memberships.length + 'x', cust_id: g.id, name: g.name, phone: '', ctype: 'school', heads: 15, fac: 'basketball', plan: 'bb_month', label: '31-day membership', sessions: null, used: 0, month: LC.month(d0), from: d0, to: LC.memberEnd(d0), amount: 300000, status: 'active', sale_id: s1.id, ts: s1.ts, by: s1.by, visits: 0 };
      s1.member_id = m.id; memberships.push(m);
    }
    const memOn = (d, fac) => memberships.filter((m) => m.fac === fac && d >= m.from && d <= m.to && (!m.sessions || m.used < m.sessions));
    for (let d = start; d <= T; d = LC.addDays(d, 1)) {
      const dow = LC.parse(d).getDay(); const wk = dow === 0 || dow === 6; const growth = 0.8 + 0.4 * ((LC.parse(d) - LC.parse(start)) / (LC.parse(T) - LC.parse(start) + 1));
      // aerobics: morning 6-7am and evening 5-6pm classes
      [[6, 7], [17, 18]].forEach(([h1]) => {
        const walk = Math.round((wk ? 6 : 4) * growth + rnd() * 5);
        for (let i = 0; i < walk; i++) { const m = Math.floor(rnd() * 40); if (!isPast(d, h1, m)) continue; const c = customers[Math.floor(rnd() * 70)]; mk(d, h1, m, { fac: 'aerobics', kind: 'daily', label: 'Daily session', cust_id: c.id, name: c.name, phone: c.phone, ctype: 'individual', amount: 10000, cost: 0 }); }
        memOn(d, 'aerobics').forEach((mm) => { if (rnd() < mm.sessions / 85) { const m = Math.floor(rnd() * 30); if (!isPast(d, h1, m)) return; mm.used++; mm.visits++; mk(d, h1, m, { fac: 'aerobics', kind: 'visit', label: 'Member check-in', cust_id: mm.cust_id, name: mm.name, phone: mm.phone, ctype: 'individual', amount: 0, cost: 0, pay: '-', member_id: mm.id, note: (mm.sessions - mm.used) + ' of ' + mm.sessions + ' sessions left' }); if (mm.used >= mm.sessions) mm.status = 'used'; } });
      });
      // basketball: afternoons and evenings
      const nbb = Math.round((wk ? 16 : 9) * growth + rnd() * 6);
      for (let i = 0; i < nbb; i++) { const h = pick([10, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20]); const m = Math.floor(rnd() * 59); if (!isPast(d, h, m)) continue; const c = customers[Math.floor(rnd() * 70)]; const heads = rnd() < 0.25 ? 2 + Math.floor(rnd() * 3) : 1; mk(d, h, m, { fac: 'basketball', kind: 'daily', label: 'Daily pass', cust_id: c.id, name: c.name, phone: c.phone, ctype: 'individual', heads, amount: 5000 * heads, cost: 2500 * heads }); }
      memOn(d, 'basketball').forEach((mm) => { if (rnd() < (mm.ctype === 'school' ? (dow === 3 || dow === 6 ? 0.9 : 0) : 0.35)) { const h = mm.ctype === 'school' ? 15 : pick([17, 18, 19]); const m = Math.floor(rnd() * 40); if (!isPast(d, h, m)) return; mm.visits++; mk(d, h, m, { fac: 'basketball', kind: 'visit', label: 'Member check-in', cust_id: mm.cust_id, name: mm.name, phone: mm.phone, ctype: mm.ctype, heads: mm.heads, amount: 0, cost: 0, pay: '-', member_id: mm.id, note: 'Monthly member' }); } });
      if (dow === 5 && isPast(d, 10, 0)) { const g = groups[0]; mk(d, 10, 5, { fac: 'basketball', kind: 'daily', label: 'Daily pass', cust_id: g.id, name: g.name, phone: '', ctype: 'school', heads: 24, amount: 96000, list: 96000, cost: 60000, pay: 'bank', note: 'Agreed school rate UGX 4,000 per child' }); }
      if (dow === 6 && isPast(d, 7, 30)) { const g = groups[4]; mk(d, 7, 10, { fac: 'aerobics', kind: 'daily', label: 'Daily session', cust_id: g.id, name: g.name, phone: '', ctype: 'group', heads: 8, amount: 80000, cost: 0, pay: 'momo' }); }
      // turf: slots across the day, busy evenings
      const slots = [[7, 0], [9, 0], [11, 0], [14, 0], [16, 0], [17, 0], [18, 0], [19, 30], [21, 0]];
      slots.forEach(([h, m]) => {
        const p = h >= 18 ? (wk ? 0.95 : 0.8) : h >= 16 ? 0.6 : wk ? 0.55 : 0.22; if (rnd() > p * growth) return;
        const band = h >= 18 ? 'evening' : 'day'; const mins = pick([60, 60, 90, 90, 120]); const pr = P.turf[band][mins];
        const g = rnd() < 0.35 ? pick(groups.slice(2)) : customers[Math.floor(rnd() * 70)];
        const endT = new Date(LC.parse(d + 'T' + pad(h) + ':' + pad(m) + ':00').getTime() + mins * 60000);
        const startT = LC.parse(d + 'T' + pad(h) + ':' + pad(m) + ':00');
        if (d === T && startT <= now && endT > new Date(now.getTime() - 63 * 60000)) return; // the pitch is held by the live game below
        if (d === T && h * 60 + m > nowH * 60 + nowM) { // later today: a booking
          bookings.push({ id: 'b' + bookings.length + 'x', date: d, time: pad(h) + ':' + pad(m), fac: 'turf', band, mins, cust_id: g.id, name: g.name, phone: g.phone || '', ctype: g.ctype, amount: pr.price, list: pr.price, cost: pr.cost, paid: rnd() < 0.4, status: 'booked', ts: LC.addDays(d, -2) + 'T12:00:00', by: 'Grace' });
          if (bookings[bookings.length - 1].paid) { const b = bookings[bookings.length - 1]; const s = mk(LC.addDays(d, 0) < T ? d : T, Math.min(nowH, 12), 5, { fac: 'turf', kind: 'turf', label: (band === 'evening' ? 'Evening' : 'Day time') + ' · ' + LC.durLabel(mins), cust_id: g.id, name: g.name, phone: g.phone || '', ctype: g.ctype, band, mins, amount: pr.price, cost: pr.cost, booking_id: b.id, note: 'Booked for ' + b.time }); b.sale_id = s.id; }
          return;
        }
        let amount = pr.price; let disc = 0;
        if (rnd() < 0.05) { disc = 10000; amount -= disc; }
        const s = mk(d, h, m, { fac: 'turf', kind: 'turf', label: (band === 'evening' ? 'Evening' : 'Day time') + ' · ' + LC.durLabel(mins), cust_id: g.id, name: g.name, phone: g.phone || '', ctype: g.ctype, band, mins, list: pr.price, amount, cost: pr.cost, discount: disc, reason: disc ? 'Regular team' : '', approved_by: disc ? 'Director' : undefined });
        if (d === T) timers.push({ id: 't' + timers.length + 'x', sale_id: s.id, fac: 'turf', name: g.name, phone: g.phone || '', start: s.ts, end: LC.iso(endT), mins, band, date: d, status: endT < now ? 'done' : 'running', by: s.by });
      });
      // expenses
      if (rnd() < 0.5) expenses.push({ id: 'e' + expenses.length + 'x', ts: d + 'T09:15:00', date: d, item: 'Drinking water', note: '20L jerrycans', qty: 2, unit: 7000, total: 14000, fac: 'general', by: 'Grace' });
      if (dow === 1) expenses.push({ id: 'e' + expenses.length + 'x', ts: d + 'T10:00:00', date: d, item: 'Instructor allowance', qty: 1, unit: 150000, total: 150000, fac: 'aerobics', by: 'Director' });
      if (dow === 2) expenses.push({ id: 'e' + expenses.length + 'x', ts: d + 'T11:00:00', date: d, item: 'Cleaning materials', qty: 1, unit: 35000, total: 35000, fac: 'general', by: 'Grace' });
      if (dow === 4 && rnd() < 0.5) expenses.push({ id: 'e' + expenses.length + 'x', ts: d + 'T12:00:00', date: d, item: 'Fuel (generator / floodlights)', qty: 20, unit: 5200, total: 104000, fac: 'turf', by: 'Brian' });
      if (d.slice(8) === '05') expenses.push({ id: 'e' + expenses.length + 'x', ts: d + 'T09:00:00', date: d, item: 'Electricity (Yaka)', qty: 1, unit: 400000, total: 400000, fac: 'general', by: 'Director' });
      if (d.slice(8) === '12') expenses.push({ id: 'e' + expenses.length + 'x', ts: d + 'T13:00:00', date: d, item: 'Sports equipment', note: 'Basketballs, Molten size 7', qty: 2, unit: 85000, total: 170000, fac: 'basketball', by: 'Director' });
      if (d.slice(8) === '20') expenses.push({ id: 'e' + expenses.length + 'x', ts: d + 'T13:00:00', date: d, item: 'Sports equipment', note: 'Bibs and cones', qty: 1, unit: 60000, total: 60000, fac: 'turf', by: 'Brian' });
      if (d.slice(8) === '25') expenses.push({ id: 'e' + expenses.length + 'x', ts: d + 'T13:00:00', date: d, item: 'Repairs & maintenance', note: 'Step platforms', qty: 3, unit: 25000, total: 75000, fac: 'aerobics', by: 'Grace' });
    }
    // venue hire: weddings, parties and meetings, some on the turf or court
    const vcl = [['Nakawuka-Kizza introduction', 'Wedding / introduction', 'gardens', 'full', 0, 350, 2500000], ['Stanbic Kitende Staff', 'Corporate / meeting', 'gardens', 'half', 0, 60, 800000], ['Kitende Hill Primary School', 'Sports tournament', 'turf', 'full', 0, 220, 1200000], ['Gloria Namuli 30th', 'Birthday party', 'gardens', 'hours', 4, 80, 600000], ['Watoto Church Kitende', 'Church / fellowship', 'basketball', 'half', 0, 150, 700000], ['Entebbe Road Ballers', 'Sports tournament', 'basketball', 'full', 0, 120, 900000]];
    let vi = 0;
    for (let d = LC.addDays(start, 5); d < T; d = LC.addDays(d, 9 + Math.floor(rnd() * 6))) {
      const [nm, ev, ve, len, hrs, ppl, amt] = vcl[vi++ % vcl.length]; const h = len === 'full' ? 8 : len === 'half' ? 14 : 16; const mins = len === 'full' ? 720 : len === 'half' ? 360 : hrs * 60;
      const lab = ev + ' · ' + LC.VENUES[ve] + ' · ' + (len === 'hours' ? hrs + ' hours' : LC.VLEN[len]);
      const ct = /School/.test(nm) ? 'school' : /Ballers/.test(nm) ? 'club' : /Staff|Church/.test(nm) ? 'group' : 'individual';
      const s1 = mk(LC.addDays(d, -3), 11, 30, { fac: 'venue', kind: 'venue', label: lab, cust_id: 'v' + vi, name: nm, phone: phone(), ctype: ct, heads: ppl, venue: ve, event: ev, amount: amt, cost: Math.round(amt * 0.15), pay: pick(['bank', 'momo', 'cash']) });
      bookings.push({ id: 'b' + bookings.length + 'x', date: d, time: pad(h) + ':00', fac: 'venue', venue: ve, event: ev, vlen: len, mins, people: ppl, label: lab, cust_id: s1.cust_id, name: nm, phone: s1.phone, ctype: ct, amount: amt, list: amt, cost: s1.cost, paid: true, sale_id: s1.id, status: 'started', ts: s1.ts, by: 'Grace' });
    }
    [[3, 'Mukasa & Achieng wedding', 'Wedding / introduction', 'gardens', 'full', 400, 3000000, false], [6, 'Kampala Hash Runners', 'Corporate / meeting', 'turf', 'half', 90, 900000, true], [9, 'Christmas Bonanza (La Cadie)', 'Concert / show', 'gardens', 'full', 600, 0, false]].forEach(([k, nm, ev, ve, len, ppl, amt, paid]) => {
      const d = LC.addDays(T, k); const h = len === 'full' ? 9 : 14; const mins = len === 'full' ? 720 : 360; const lab = ev + ' · ' + LC.VENUES[ve] + ' · ' + LC.VLEN[len];
      const b = { id: 'b' + bookings.length + 'x', date: d, time: pad(h) + ':00', fac: 'venue', venue: ve, event: ev, vlen: len, mins, people: ppl, label: lab, cust_id: 'vf' + k, name: nm, phone: phone(), ctype: 'group', amount: amt, list: amt, cost: Math.round(amt * 0.15), paid, status: 'booked', ts: T + 'T10:00:00', by: 'Grace' };
      if (paid) { const s1 = mk(T, Math.min(nowH, 10), 15, { fac: 'venue', kind: 'venue', label: lab, cust_id: b.cust_id, name: nm, phone: b.phone, ctype: 'group', heads: ppl, venue: ve, event: ev, amount: amt, cost: b.cost, pay: 'bank', booking_id: b.id }); b.sale_id = s1.id; }
      bookings.push(b);
    });
    // live today: one slot running with plenty of time, one about to end, one time-up not cleared
    const live = (minsAgo, mins, who, band) => {
      const st = new Date(now.getTime() - minsAgo * 60000); const d = LC.ymd(st); const pr = P.turf[band][mins];
      const s = mk(d, st.getHours(), st.getMinutes(), { fac: 'turf', kind: 'turf', label: (band === 'evening' ? 'Evening' : 'Day time') + ' · ' + LC.durLabel(mins), cust_id: who.id, name: who.name, phone: who.phone || '', ctype: who.ctype, band, mins, amount: pr.price, cost: pr.cost });
      s.ts = LC.iso(st);
      timers.push({ id: 't' + timers.length + 'x', sale_id: s.id, fac: 'turf', name: who.name, phone: who.phone || '', start: LC.iso(st), end: LC.iso(new Date(st.getTime() + mins * 60000)), mins, band, date: d, status: 'running', by: 'Grace', upped: minsAgo > mins });
    };
    const bandNow = pad(nowH) + ':' + pad(nowM) >= '18:00' ? 'evening' : 'day';
    live(62, 60, groups[5], bandNow);
    timers.forEach((t) => { if (t.upped) notes.push({ id: 'n-tu-' + t.id, ts: t.end, to: 'director', kind: 'timeup', ref: t.id, title: 'Turf time up · ' + t.name, body: LC.durLabel(t.mins) + ' slot started ' + LC.time(t.start) + ', ended ' + LC.time(t.end) + '.', read: false }); });
    // two discounts waiting for the director
    const dd = [[customers[3], 'aerobics', 'package', 8, 50000, 'Paying for herself and her sister next month'], [groups[3], 'turf', 'turf', null, 60000, 'Company staff - regular every Friday']];
    dd.forEach(([c, fac, kind, ses, amt, why], i) => {
      const h = Math.max(6, nowH - 1 - i); const q = fac === 'turf' ? P.turf.evening[90] : P.aerobics.packages[1];
      const s = mk(T, h, 20, { fac, kind, label: fac === 'turf' ? 'Evening · 1½ hours' : '8-session package', cust_id: c.id, name: c.name, phone: c.phone || '', ctype: c.ctype, sessions: ses, band: fac === 'turf' ? 'evening' : null, mins: fac === 'turf' ? 90 : null, list: q.price, amount: amt, cost: q.cost, discount: q.price - amt, reason: why, status: 'pending', by: 'Grace' });
      if (kind === 'turf') { s.ts = T + 'T' + pad(h) + ':20:00'; const b = { id: 'b' + bookings.length + 'x', date: LC.addDays(T, 1), time: '18:30', fac: 'turf', band: 'evening', mins: 90, cust_id: c.id, name: c.name, phone: c.phone || '', ctype: c.ctype, amount: amt, list: q.price, cost: q.cost, paid: true, sale_id: s.id, status: 'booked', ts: s.ts, by: 'Grace' }; bookings.push(b); s.booking_id = b.id; }
      if (kind === 'package') { const mo = LC.month(T); const m = { id: 'm' + memberships.length + 'x', cust_id: c.id, name: c.name, phone: c.phone, ctype: 'individual', heads: 1, fac: 'aerobics', plan: 'aer8', label: '8-session package', sessions: 8, used: 0, month: mo, from: T, to: LC.memberEnd(T), amount: amt, status: 'active', sale_id: s.id, ts: s.ts, by: 'Grace', visits: 0 }; memberships.push(m); s.member_id = m.id; s.month = mo; }
      notes.push({ id: 'n-d' + i, ts: s.ts, to: 'director', kind: 'discount', ref: s.id, title: 'Discount to approve · ' + LC.money(s.discount), body: 'Grace charged ' + c.name + ' ' + LC.money(amt) + ' instead of ' + LC.money(s.list) + ' (' + LC.FAC[fac].name + ', ' + s.label + '). Reason: ' + why, read: false });
    });
    // upcoming turf bookings for the next 10 days
    for (let k = 1; k <= 12; k++) {
      const d = LC.addDays(T, k); const n = 1 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        const h = pick([16, 18, 19, 20, 7, 9]); const band = h >= 18 ? 'evening' : 'day'; const mins = pick([60, 90, 120]); const pr = P.turf[band][mins]; const g = pick(groups.slice(2));
        if (bookings.some((b) => b.date === d && b.time === pad(h) + ':00')) continue;
        bookings.push({ id: 'b' + bookings.length + 'x', date: d, time: pad(h) + ':00', fac: 'turf', band, mins, cust_id: g.id, name: g.name, phone: g.phone || '', ctype: g.ctype, amount: pr.price, list: pr.price, cost: pr.cost, paid: false, status: 'booked', ts: T + 'T09:00:00', by: 'Grace' });
      }
    }
    // past bookings that were played
    sales.filter((s) => s.fac === 'turf' && s.kind === 'turf' && s.date < T && rnd() < 0.4).forEach((s) => { const b = { id: 'b' + bookings.length + 'x', date: s.date, time: LC.time(s.ts), fac: 'turf', band: s.band, mins: s.mins, cust_id: s.cust_id, name: s.name, phone: s.phone, ctype: s.ctype, amount: s.amount, list: s.list, cost: s.cost, paid: true, sale_id: s.id, status: 'started', ts: s.ts, by: s.by }; bookings.push(b); s.booking_id = b.id; });
    // v3: every expense carries its account code; some are paid from petty cash or the bank
    expenses.forEach((e) => { const code = LC.LEGACY[e.item] || '6310'; const a = LC.DEFAULT_COA.reduce((f, g) => f || g.accounts.find((x) => x.code === code), null); e.acct = code; e.item = a ? a.name : e.item; e.paid_from = /Electricity|Instructor|Sports Accessories/.test(e.item + ' ' + code) || e.total >= 150000 ? '1015' : e.by === 'Director' ? '1015' : '1016'; });
    for (let d = start; d <= T; d = LC.addDays(d, 7)) {
      expenses.push({ id: 'e' + expenses.length + 'y', ts: d + 'T16:00:00', date: d, acct: '6010', item: 'Gross salaries and wages', note: 'Weekly wages · attendants and groundsmen', qty: 3, unit: 120000, total: 360000, fac: 'general', paid_from: '1015', by: 'Accountant', role: 'accountant' });
      if (rnd() < 0.6) expenses.push({ id: 'e' + expenses.length + 'y', ts: d + 'T11:00:00', date: LC.addDays(d, 2) > T ? d : LC.addDays(d, 2), acct: '6280', item: 'Sports facility maintenance', note: pick(['Line marking paint', 'Net repairs', 'Turf brushing']), qty: 1, unit: pick([40000, 55000, 70000]), total: 0, fac: pick(['turf', 'basketball']), paid_from: '1016', by: 'Grace', role: 'attendant' });
    }
    expenses.forEach((e) => { if (!e.total) e.total = e.qty * e.unit; });
    expenses.push({ id: 'eins', ts: start + 'T10:00:00', date: LC.addDays(start, 1), acct: '6710', item: 'Insurance', note: 'Public liability cover, 12 months', qty: 1, unit: 1800000, total: 1800000, fac: 'general', paid_from: '1015', by: 'Accountant', role: 'accountant' });
    expenses.push({ id: 'elic', ts: start + 'T10:00:00', date: LC.addDays(start, 3), acct: '6720', item: 'Licenses and permits', note: 'Trading licence', qty: 1, unit: 450000, total: 450000, fac: 'general', paid_from: '1015', by: 'Accountant', role: 'accountant' });
    const journals = [
      { id: 'j1', no: 'JV-001', ts: start + 'T08:00:00', date: start, memo: "Opening balance: owner's capital paid into Stanbic", fac: 'general', lines: [{ acct: '1015', dr: 25000000, cr: 0 }, { acct: '3000', dr: 0, cr: 25000000 }], by: 'Accountant', status: 'ok' },
      { id: 'j2', no: 'JV-002', ts: start + 'T08:30:00', date: start, memo: 'Petty cash float from the bank', fac: 'general', lines: [{ acct: '1016', dr: 1000000, cr: 0 }, { acct: '1015', dr: 0, cr: 1000000 }], by: 'Accountant', status: 'ok' },
      { id: 'j3', no: 'JV-003', ts: LC.addDays(start, 4) + 'T09:00:00', date: LC.addDays(start, 4), memo: 'Bought basketball stands and turf goals', fac: 'general', lines: [{ acct: '1530', dr: 6500000, cr: 0 }, { acct: '1015', dr: 0, cr: 6500000 }], by: 'Accountant', status: 'ok' },
    ];
    const campaigns = [{ id: 'k1', ts: LC.addDays(T, -6) + 'T10:00:00', by: 'Grace', title: 'Christmas Bonanza at La Cadie', text: 'Join us for the Christmas Bonanza: music, games and food for the whole family.', to: 'all', count: 64, channel: 'whatsapp', sent: 64 }];
    // v3.3 practice data: card numbers, two teams on monthly turf invoices, part payments and the owner's equity
    customers.forEach((c, i) => (c.cno = LC.CNO_START + i));
    const invoices = []; const inv = (g, from, unit, pays, no) => {
      const i = { id: 'iv' + invoices.length, no, date: from, fac: 'turf', title: 'Football Turf · monthly team membership', from, to: LC.memberEnd(from), due_date: from, cust_id: g.id, name: g.name, phone: g.phone || '', contact: g.contact || '', ctype: g.ctype, heads: g.heads, schedule: 'Tue & Thu · 18:00–20:00', mins: 120, member: true, lines: [{ desc: 'Turf use for 31 days (' + LC.monthName(LC.month(from), true) + ')', qty: 1, unit }], discount: 0, status: 'open', ts: from + 'T09:00:00', by: 'Director' };
      const m = { id: 'mi' + invoices.length, cust_id: g.id, name: g.name, phone: g.phone || '', ctype: g.ctype, heads: g.heads, fac: 'turf', plan: 'team_month', label: 'Team membership · ' + LC.monthName(LC.month(from), true), sessions: null, used: 0, visits: 3, from, to: i.to, month: LC.month(from), inv_id: i.id, amount: 0, status: 'active', ts: i.ts, by: 'Director' };
      i.member_id = m.id; memberships.push(m); invoices.push(i);
      pays.forEach(([d, a, p]) => { const s1 = mk(d, 11, 0, { fac: 'turf', kind: 'invoice', label: 'Invoice ' + no + ' payment · ' + i.title, cust_id: g.id, name: g.name, phone: g.phone || '', ctype: g.ctype, amount: a, cost: 0, pay: p, inv_id: i.id, by: 'Director' }); s1.list = a; });
    };
    inv(groups[5], LC.addDays(T, -20), 600000, [[LC.addDays(T, -20), 300000, 'cash'], [LC.addDays(T, -6), 100000, 'momo']], 'INV-' + T.slice(0, 4) + '-001');
    inv(groups[2], LC.addDays(T, -29), 500000, [[LC.addDays(T, -29), 500000, 'bank']], 'INV-' + T.slice(0, 4) + '-002');
    { const c = customers[5]; const d = LC.addDays(T, -2); const s1 = mk(d, 17, 30, { fac: 'basketball', kind: 'monthly', label: '31-day membership', cust_id: c.id, name: c.name, phone: c.phone, ctype: 'individual', amount: 10000, list: 20000, due: 20000, part: true, cost: 10000, month: LC.month(d), note: 'Part payment: UGX 10,000 of UGX 20,000, balance UGX 10,000' });
      const m = { id: 'mp1', cust_id: c.id, name: c.name, phone: c.phone, ctype: 'individual', heads: 1, fac: 'basketball', plan: 'bb_month', label: '31-day membership', sessions: null, used: 0, visits: 1, month: LC.month(d), from: d, to: LC.memberEnd(d), amount: 10000, due: 20000, status: 'active', sale_id: s1.id, ts: s1.ts, by: 'Grace' }; s1.member_id = m.id; memberships.push(m); }
    { const c = customers[9]; const s1 = mk(T, Math.max(6, nowH - 1), 5, { fac: 'aerobics', kind: 'package', label: '12-session package', cust_id: c.id, name: c.name, phone: c.phone, ctype: 'individual', sessions: 12, amount: 50000, list: 90000, due: 90000, part: true, cost: 0, month: LC.month(T) });
      const m = { id: 'mp2', cust_id: c.id, name: c.name, phone: c.phone, ctype: 'individual', heads: 1, fac: 'aerobics', plan: 'aer12', label: '12-session package', sessions: 12, used: 0, visits: 0, month: LC.month(T), from: T, to: LC.memberEnd(T), amount: 50000, due: 90000, status: 'active', sale_id: s1.id, ts: s1.ts, by: 'Grace' }; s1.member_id = m.id; memberships.push(m);
      notes.push({ id: 'n-part', ts: s1.ts, to: 'director', kind: 'part', ref: s1.id, title: 'Part payment · ' + c.name + ' owes UGX 40,000', body: 'Grace took UGX 50,000 of UGX 90,000 (Aerobics Classes, 12-session package). Balance to collect: UGX 40,000.', read: false }); }
    journals.push({ id: 'jq1', no: 'JV-EQ1', ts: start + 'T07:30:00', date: start, memo: "Owner's savings for building the park", fac: 'general', kind: 'equity_in', lines: [{ acct: '1020', dr: 10000000, cr: 0 }, { acct: '3000', dr: 0, cr: 10000000 }], by: 'Director', status: 'ok' });
    [[3, 'Sand, 2 trips for the basketball court', '1525', 200000], [9, 'Floodlights for the turf (4)', '1530', 1800000], [15, 'Cement, 40 bags', '1525', 1320000], [40, 'Goal nets and corner flags', '1530', 350000]].forEach(([k, memo, acct, a], i) => journals.push({ id: 'jq' + (i + 2), no: 'JV-EQ' + (i + 2), ts: LC.addDays(start, k) + 'T10:00:00', date: LC.addDays(start, k), memo, fac: i === 0 ? 'basketball' : 'turf', kind: 'equity_out', lines: [{ acct, dr: a, cr: 0 }, { acct: '1020', dr: 0, cr: a }], by: 'Director', status: 'ok' }));
    expenses.push({ id: 'eq-x1', ts: LC.addDays(start, 20) + 'T12:00:00', date: LC.addDays(start, 20), acct: '6270', item: 'Grounds and landscaping', note: 'Flowers and grass for the gardens', qty: 1, unit: 450000, total: 450000, fac: 'general', paid_from: '1020', by: 'Director', role: 'director' });
    const db = { v: 8, journals, invoices, settings: { id: 'main', prices: JSON.parse(JSON.stringify(P)), park: 'La Cadie Sports & Leisure Park', expense_types: LC.DEFAULT_EXPENSE_TYPES.slice(), owners: JSON.parse(JSON.stringify(LC.DEFAULT_OWNERS)), report_time: '21:30' }, users, customers, sales, memberships, bookings, timers, expenses, notes, campaigns };
    LC.expiryWrites(db).forEach(([t, row]) => { if (t === 'notes' && row.kind === 'invdue') { db.notes.push(row); return; } if (t === 'notes') { const day = row.id.slice(4); row.ts = LC.addDays(day, 1) + 'T00:05:00'; row.read = day < LC.addDays(T, -3); db.notes.push(row); } else { const i = db.memberships.findIndex((x) => x.id === row.id); db.memberships[i] = row; } });
    db.sales.sort((a, b) => (a.ts < b.ts ? -1 : 1));
    // the attendant banks the till cash whenever it reaches about UGX 500,000 (keeps some change at hand)
    db.deposits = []; { let hand = 0; const days = LC.days(LC.addDays(T, -100), LC.addDays(T, -1)); const slips = 4471200;
      days.forEach((d, i) => {
        db.sales.forEach((x) => { if (x.date === d) { const f = LC.flowOf('sales', x); if (f) hand += f.cashIn; } });
        db.expenses.forEach((x) => { if (x.date === d) { const f = LC.flowOf('expenses', x); if (f) hand -= f.handExp; } });
        if (hand >= 500000 && i < days.length - 1) { const amt = Math.floor((hand - 50000 - rnd() * 60000) / 10000) * 10000; const nd = days[i + 1];
          db.deposits.push({ id: 'dx' + i, ts: nd + 'T10:' + pad(10 + Math.floor(rnd() * 40)) + ':00', date: nd, amount: amt, slip: String(slips + i * 7), bank: 'Stanbic Bank', note: '', by: 'Grace', role: 'attendant', status: 'ok' });
          hand -= amt; }
      }); }
    return db;
  };
  /* ================= v3.5: CLIENT APP, WALLETS, QR CHECK-IN, CASH POINT TICKETS, PAYMENT LINKS, FEEDBACK =================
     A client's wallet holds money paid in (MoMo, Pesapal or cash at La Cadie). It is not income until it is used:
       top-up   Dr 1010 Mobile money / 1000 Cash   Cr 2150 Client wallets   (journal made by the server)
       used     Dr 2150 Client wallets             Cr 4000 Sales            (a sale paid by "wallet")
     A booking paid in the app "holds" the money; it becomes the sale when the client checks in (or goes back if cancelled). */
  LC.api = async (method, path, body) => { if (LC.mode !== 'server') { const e = new Error('This needs the La Cadie computer or the online system (the practice copy in the browser cannot do it).'); e.status = 400; throw e; } return Server.req(method, path, body); };
  LC.WALLET_ACCT = '2150';
  LC.walletRows = (custId, data) => ((data || LC.data || {}).wallet || []).filter((w) => w.cust_id === custId);
  LC.walletBal = (custId, data) => { const rows = LC.walletRows(custId, data); const done = rows.filter((w) => w.status === 'done'); return { bal: Math.round(LC.sum(done, 'amount')), held: Math.round(-LC.sum(done.filter((w) => w.kind === 'hold'), 'amount')), rows }; };
  LC.holdsOf = (custId) => LC.walletRows(custId).filter((w) => w.kind === 'hold' && w.status === 'done');
  LC.isApp = (custId) => ((LC.data && LC.data.app_clients) || []).indexOf(custId) >= 0;
  LC.WMETHOD = { cash: 'Cash at La Cadie', momo: 'MTN MoMo', pesapal: 'Pesapal', manual: "MoMo to the owner's number", demo: 'Practice PIN', wallet: 'Client wallet' };
  LC.WKIND = { topup: 'Top-up', charge: 'Used', hold: 'Held for a booking', refund: 'Refund' };
  /* What can be paid for at the desk or the cash point (same prices as the till; memberships are still sold at the till). */
  LC.services = (cust) => {
    const band = LC.bandNow(); const q = (o) => Object.assign({}, o, LC.quote(Object.assign({ cust }, o)));
    const out = [q({ key: 'aer', fac: 'aerobics', kind: 'daily', heads: 1, perHead: true }), q({ key: 'bb', fac: 'basketball', kind: 'daily', heads: 1, perHead: true })];
    [60, 90, 120].forEach((m) => out.push(q({ key: 'turf' + m, fac: 'turf', kind: 'turf', mins: m, band, heads: 1 })));
    return out;
  };
  LC.CODEA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  LC.code = (n) => { const a = new Uint32Array(n); try { crypto.getRandomValues(a); } catch (e) { for (let i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 1e9); } let s = ''; for (let i = 0; i < n; i++) s += LC.CODEA[a[i] % LC.CODEA.length]; return s; };
  LC.qrURL = (code) => location.origin + '/q/' + code;
  /* Cash point: the money is taken here and the client gets a QR ticket for the activity; the till scans it to check them in. */
  LC.issueTicket = async (o) => {
    const now = new Date(); const ts = LC.iso(now); const by = (LC.user && LC.user.name) || 'Cash point'; const q = LC.quote(o);
    const short = LC.code(6); const tid = 'tk' + LC.uid(); const sid = 's' + LC.uid(); const heads = Math.max(1, +o.heads || 1);
    const name = String(o.name || '').trim() || 'Walk-in (ticket T-' + short + ')';
    const s = { id: sid, no: nextNo(), ts, date: LC.ymd(now), hour: now.getHours(), fac: o.fac, kind: o.kind, label: q.label, cust_id: o.cust_id || null, name, phone: o.phone || '', ctype: 'individual', heads, band: o.band || null, mins: o.mins ? +o.mins : null, list: q.list, amount: q.list, cost: q.cost, discount: 0, reason: '', status: 'ok', pay: o.pay || 'cash', by, note: 'Cash point · ' + (o.card ? 'QR card C-' + String(o.cardNo || '').padStart(4, '0') + ' · ' : '') + 'ticket T-' + short + (o.ref ? ' · ref ' + o.ref : ''), member_id: null, ticket_id: tid, channel: 'cashpoint' };
    const t = { id: tid, code: 'T' + short, short, ts, date: LC.ymd(now), valid_to: o.valid_to || LC.ymd(now), fac: o.fac, kind: o.kind, mins: o.mins ? +o.mins : null, band: o.band || null, label: q.label, heads, amount: q.list, pay: s.pay, sale_id: sid, name, phone: o.phone || '', cust_id: o.cust_id || null, by, status: 'issued', card: o.card || null, card_no: o.cardNo || null };
    await LC.put([['tickets', t], ['sales', s]]); return { ticket: t, sale: s };
  };
  LC.useTicket = async (code, heads) => { const r = await LC.api('POST', 'api/desk/use_ticket', { code, heads }); const t = r.ticket; if (LC.data) { const arr = LC.data.tickets || (LC.data.tickets = []); const i = arr.findIndex((x) => x.id === t.id); if (i >= 0) arr[i] = t; else arr.push(t); } return t; };
  /* A turf slot paid at the cash point or from the wallet starts when the client checks in. */
  LC.startTurfTimer = async (o) => { const now = new Date(); const mins = +o.mins || 60; const t = { id: 't' + LC.uid(), sale_id: o.sale_id || null, fac: 'turf', name: o.name, phone: o.phone || '', start: LC.iso(now), end: LC.iso(new Date(now.getTime() + mins * 60000)), mins, band: o.band || LC.bandNow(), date: LC.ymd(now), status: 'running', by: (LC.user && LC.user.name) || 'Staff', ticket_id: o.ticket_id || null }; await LC.put([['timers', t]]); return t; };
  LC.mergeRows = (table, rows) => { if (!LC.data) return; const arr = LC.data[table] || (LC.data[table] = []); (rows || []).filter(Boolean).forEach((r) => { const i = arr.findIndex((x) => x.id === r.id); if (i >= 0) arr[i] = r; else arr.push(r); }); };

  /* practice data: clients on the app, wallets, cash point tickets, feedback and payment links */
  const baseSeed = LC.seed;
  LC.seed = () => { const db = baseSeed(); try { seedV35(db); } catch (e) { if (window.console) console.warn('v3.5 practice data', e); } return db; };
  function seedV35(db) {
    let r = 515051; const rnd = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
    const pick = (a) => a[Math.floor(rnd() * a.length)]; const cd = (n) => { let s = ''; for (let i = 0; i < n; i++) s += LC.CODEA[Math.floor(rnd() * LC.CODEA.length)]; return s; };
    const T = LC.today(); const nowH = new Date().getHours(); const P = LC.DEFAULT_PRICES;
    const cs = db.customers.filter((c) => c.ctype === 'individual' && c.cno).slice(0, 9);
    const setPhone = (c, ph) => { const old = c.phone; c.phone = ph; ['sales', 'memberships', 'bookings'].forEach((t) => (db[t] || []).forEach((x) => { if (x.cust_id === c.id || (old && x.phone === old)) x.phone = ph; })); };
    setPhone(cs[0], '0772111222'); setPhone(cs[1], '0701333444');
    db.client_auth = []; db.wallet = []; db.tickets = []; db.paylinks = []; db.feedback = [];
    cs.forEach((c, i) => { c.app = { since: LC.addDays(T, -44 + i * 4) + 'T10:00:00', verified: i % 4 !== 3 }; c.qr = 'K' + cd(10); c.chk = cd(6); if (i < 3) c.email = c.name.split(' ')[0].toLowerCase() + '@gmail.com'; db.client_auth.push({ cust_id: c.id, phone: c.phone, pin: '1234' }); });
    let wn = 0, sq = 0;
    const W = (c, o) => { const w = Object.assign({ id: 'w' + (wn++) + cd(5).toLowerCase(), ts: o.date + 'T' + (o.time || '10:00') + ':00', cust_id: c.id, name: c.name, phone: c.phone, cno: c.cno, status: 'done' }, o); delete w.time; db.wallet.push(w); return w; };
    const J = (w) => db.journals.push({ id: 'jw' + w.id, no: 'WAL-' + w.id.slice(-6).toUpperCase(), ts: w.ts, date: w.date, memo: 'Client wallet top-up · ' + w.name + ' · ' + (LC.WMETHOD[w.method] || w.method), fac: 'general', kind: 'wallet', auto: 'wallet', ref: w.id, status: 'ok', by: 'Client wallet', lines: [{ acct: w.method === 'cash' ? '1000' : '1010', dr: w.amount, cr: 0 }, { acct: '2150', dr: 0, cr: w.amount }] });
    const SALE = (c, d, h, svc, extra) => { sq++; const s = Object.assign({ id: 'sw' + sq + 'x', no: d.slice(2).replace(/-/g, '') + '-W' + String(sq).padStart(3, '0'), ts: d + 'T' + pad(h) + ':' + pad(Math.floor(rnd() * 50)) + ':00', date: d, hour: h, fac: svc.fac, kind: svc.kind, label: svc.label, cust_id: c ? c.id : null, name: c ? c.name : 'Walk-in', phone: c ? c.phone : '', ctype: 'individual', heads: svc.heads || 1, band: svc.band || null, mins: svc.mins || null, list: svc.list, amount: svc.list, cost: svc.cost || 0, discount: 0, reason: '', status: 'ok', pay: 'wallet', cash_acct: '2150', by: pick(['Grace', 'Brian']), note: 'Paid from the client wallet · app card scanned', member_id: null }, extra || {}); db.sales.push(s); return s; };
    const SV = { aer: { fac: 'aerobics', kind: 'daily', label: 'Daily session', list: P.aerobics.daily.price, cost: P.aerobics.daily.cost }, bb: { fac: 'basketball', kind: 'daily', label: 'Daily pass', list: P.basketball.daily.price, cost: P.basketball.daily.cost },
      turf: { fac: 'turf', kind: 'turf', band: 'evening', mins: 60, label: 'Evening · 1 hour', list: P.turf.evening[60].price, cost: P.turf.evening[60].cost } };
    cs.forEach((c, i) => {
      let d = LC.addDays(T, -40 + i * 4);
      while (d <= T) {
        const amt = pick([20000, 50000, 30000, 100000, 20000, 50000]); const method = rnd() < 0.62 ? 'momo' : rnd() < 0.55 ? 'cash' : 'pesapal';
        J(W(c, { date: d, time: pad(7 + Math.floor(rnd() * 12)) + ':' + pad(Math.floor(rnd() * 59)), kind: 'topup', amount: amt, method, label: method === 'cash' ? 'Top-up at La Cadie' : 'Wallet top-up', txn: method === 'cash' ? null : (method === 'momo' ? 'MP' : 'PP') + Math.floor(1e9 + rnd() * 8e9), by: method === 'cash' ? 'Grace' : 'Client app' }));
        let bal = amt; let dd = d;
        while (bal >= 5000) {
          dd = LC.addDays(dd, 1 + Math.floor(rnd() * 3)); if (dd > T) break;
          const o = rnd(); const svc = o < 0.45 ? SV.aer : o < 0.88 ? SV.bb : SV.turf; if (svc.list > bal) break;
          const h = svc.fac === 'aerobics' ? pick([6, 17]) : svc.fac === 'turf' ? 19 : pick([16, 17, 18]); if (dd === T && h >= nowH) break;
          const s = SALE(c, dd, h, svc); const w = W(c, { date: dd, time: s.ts.slice(11, 16), kind: 'charge', amount: -svc.list, sale_id: s.id, fac: svc.fac, label: svc.label, by: s.by }); s.wallet_id = w.id; bal -= svc.list;
        }
        d = LC.addDays(dd, 2 + Math.floor(rnd() * 6));
      }
    });
    // the two practice clients have money, a booking paid from the wallet, a prepaid session and a MoMo payment to confirm
    const c0 = cs[0], c1 = cs[1];
    J(W(c0, { date: T, time: '07:12', kind: 'topup', amount: 150000, method: 'momo', label: 'Wallet top-up', txn: 'MP' + Math.floor(1e9 + rnd() * 8e9), by: 'Client app' }));
    const tomorrow = LC.addDays(T, 1); const pr = P.turf.evening[60];
    const h0 = W(c0, { date: T, time: '07:14', kind: 'hold', amount: -pr.price, fac: 'turf', label: 'Evening · 1 hour', booking_id: 'bapp1', by: 'Client app', svc: { fac: 'turf', kind: 'turf', band: 'evening', mins: 60, heads: 1, list: pr.price, cost: pr.cost, label: 'Evening · 1 hour' } });
    db.bookings.push({ id: 'bapp1', date: tomorrow, time: '21:00', fac: 'turf', band: 'evening', mins: 60, cust_id: c0.id, name: c0.name, phone: c0.phone, ctype: 'individual', amount: pr.price, list: pr.price, cost: pr.cost, paid: false, sale_id: null, status: 'booked', ts: T + 'T07:14:00', by: 'Client app', src: 'app', hold: h0.id, wallet: true, label: 'Evening · 1 hour', note: '' });
    J(W(c1, { date: LC.addDays(T, -1), time: '18:40', kind: 'topup', amount: 50000, method: 'pesapal', label: 'Wallet top-up', txn: 'PP' + Math.floor(1e9 + rnd() * 8e9), by: 'Client app' }));
    W(c1, { date: T, time: '06:05', kind: 'hold', amount: -2 * P.aerobics.daily.price, fac: 'aerobics', label: 'Daily session ×2', by: 'Client app', svc: { fac: 'aerobics', kind: 'daily', heads: 2, list: 2 * P.aerobics.daily.price, cost: 0, label: 'Daily session ×2' } });
    W(c1, { date: T, time: pad(Math.max(6, nowH - 1)) + ':20', kind: 'topup', amount: 30000, method: 'manual', status: 'pending', label: 'Wallet top-up', txn: 'MP' + Math.floor(1e9 + rnd() * 8e9), payer: c1.phone, by: 'Client app' });
    db.bookings.push({ id: 'bapp2', date: tomorrow, time: '17:00', fac: 'basketball', mins: 60, people: 3, cust_id: cs[4].id, name: cs[4].name, phone: cs[4].phone, ctype: 'individual', amount: 3 * P.basketball.daily.price, list: 3 * P.basketball.daily.price, cost: 3 * P.basketball.daily.cost, paid: false, sale_id: null, status: 'booked', ts: T + 'T08:30:00', by: 'Client app', src: 'app', label: 'Daily pass ×3', note: 'Pays at La Cadie' });
    db.bookings.push({ id: 'bapp3', date: LC.addDays(T, 9), time: '14:00', fac: 'venue', venue: 'gardens', event: 'Birthday party', vlen: 'half', mins: 360, people: 60, cust_id: cs[3].id, name: cs[3].name, phone: cs[3].phone, ctype: 'individual', amount: 0, list: 0, cost: 0, paid: false, sale_id: null, status: 'booked', ts: T + 'T09:05:00', by: 'Client app', src: 'app', label: 'Birthday party · Gardens & tents · Half day', note: 'Price to agree with the office · 60 guests, a tent and chairs' });
    // payment links the director shared
    const links = [{ id: 'pl1', code: 'P7KQ2M', title: 'Top up your La Cadie wallet', kind: 'wallet', amount: 0, note: 'Any amount. It goes to your wallet in the La Cadie app.' },
      { id: 'pl2', code: 'PTRF8N', title: 'Football Turf · Evening 2 hours', kind: 'service', amount: P.turf.evening[120].price, svc: { fac: 'turf', kind: 'turf', band: 'evening', mins: 120, heads: 1, cost: P.turf.evening[120].cost, label: 'Evening · 2 hours' }, note: 'Pay now, play any evening: show your card at the till.' },
      { id: 'pl3', code: 'PXM4S6', title: 'Christmas Bonanza · entry', kind: 'wallet', amount: 20000, note: 'One person. The money goes to your wallet: the gate scans your card.' }];
    links.forEach((l, i) => db.paylinks.push(Object.assign({ ts: LC.addDays(T, -40 + i * 3) + 'T09:00:00', date: LC.addDays(T, -40 + i * 3), by: 'Director', status: 'open', paid_n: 0, paid_total: 0 }, l)));
    db.wallet.filter((w) => w.kind === 'topup' && w.method !== 'cash' && w.status === 'done').forEach((w) => { if (rnd() < 0.18) { const l = pick(db.paylinks); if (w.date < l.date) return; w.link_id = l.id; w.label = l.title; l.paid_n++; l.paid_total += w.amount; l.last_paid = w.ts; } });
    // cash point tickets for the last 8 days, checked in at the till
    for (let k = 7; k >= 0; k--) {
      const d = LC.addDays(T, -k); const n = 9 + Math.floor(rnd() * 12);
      for (let i = 0; i < n; i++) {
        const o = rnd(); const svc = o < 0.42 ? SV.bb : o < 0.85 ? SV.aer : SV.turf; const heads = svc.fac === 'turf' ? 1 : rnd() < 0.7 ? 1 : 2 + Math.floor(rnd() * 2);
        const h = svc.fac === 'aerobics' ? pick([6, 6, 17, 17]) : svc.fac === 'turf' ? pick([16, 18, 19]) : pick([15, 16, 17, 18, 19]); if (k === 0 && h > nowH) continue;
        const short = cd(6); const tid = 'tkx' + db.tickets.length; const list = svc.list * heads;
        const s = SALE(null, d, h, Object.assign({}, svc, { heads, list, cost: (svc.cost || 0) * heads, label: svc.label + (heads > 1 ? ' ×' + heads : '') }), { name: 'Walk-in (ticket T-' + short + ')', pay: rnd() < 0.82 ? 'cash' : 'momo', cash_acct: undefined, note: 'Cash point · QR ticket T-' + short, ticket_id: tid, channel: 'cashpoint', by: 'Esther' });
        delete s.cash_acct;
        const used = k > 0 ? rnd() < 0.93 : rnd() < 0.7; const isVoid = rnd() < 0.015; if (isVoid) { s.status = 'void'; s.void_reason = 'Ticket T-' + short + ' cancelled: printed twice'; } const um = Math.floor(rnd() * 20) + 2; const ut = d + 'T' + pad(h) + ':' + pad(Math.min(59, +s.ts.slice(14, 16) + um)) + ':00';
        db.tickets.push({ id: tid, code: 'T' + short, short, ts: s.ts, date: d, valid_to: d, fac: svc.fac, kind: svc.kind, mins: svc.mins || null, band: svc.band || null, label: s.label, heads, amount: list, pay: s.pay, sale_id: s.id, name: s.name, phone: '', cust_id: null, by: 'Esther', status: isVoid ? 'void' : used ? 'used' : 'issued', used_ts: used ? ut : null, used_by: used ? pick(['Grace', 'Brian']) : null, used_heads: used ? heads : null });
      }
    }
    // feedback and complaints from the app
    const fb = [[cs[2], 'complaint', 'clean', 2, 'The toilets near the basketball court had no water on Saturday evening.', 'doing', 'u2', [['Director', 'Sorry about that. The tank pump is being repaired today. Thank you for telling us.']], 3],
      [cs[0], 'praise', 'turf', 5, 'The floodlights are great and the turf was well brushed for our game. Thank you!', 'done', 'u1', [['Director', 'Thank you, see you on the pitch again!']], 9],
      [cs[5], 'idea', 'aerobics', 4, 'Please add a Saturday 9am aerobics class for those of us who work during the week.', 'new', '', [], 0],
      [cs[6], 'complaint', 'payments', 3, 'I topped up UGX 20,000 but it only showed in my wallet after 10 minutes.', 'new', '', [], 0],
      [cs[1], 'feedback', 'staff', 5, 'Brian at the till was very helpful and checked us in quickly.', 'done', 'u1', [], 6],
      [cs[7], 'complaint', 'security', 2, 'The parking area is dark at night after the evening games. Please add a light.', 'seen', 'u1', [], 1]];
    fb.forEach(([c, kind, cat, rating, text, status, assign, replies, ago], i) => { const ts = LC.addDays(T, -ago) + 'T' + pad(Math.max(7, nowH - 1 - i)) + ':' + pad(10 + i * 7) + ':00'; db.feedback.push({ id: 'fx' + i, no: 'FB-' + String(i + 1).padStart(4, '0'), ts, date: ts.slice(0, 10), cust_id: c.id, name: c.name, phone: c.phone, cno: c.cno, kind, cat, text, rating, status, assign, src: 'app', replies: replies.map(([by, t]) => ({ ts: LC.addDays(ts.slice(0, 10), ago ? 1 : 0) + 'T12:00:00', by, text: t, to_client: true })) }); if (status === 'new') db.notes.push({ id: 'n-fb' + i, ts, to: 'director', kind: 'feedback', ref: 'fx' + i, title: ({ complaint: 'Complaint', idea: 'Suggestion', feedback: 'Feedback', praise: 'Praise' })[kind] + ' · ' + c.name, body: '★'.repeat(rating) + ' · ' + text, read: false }); });
    db.notes.push({ id: 'n-app1', ts: T + 'T07:14:00', to: 'director', kind: 'appbook', ref: 'bapp1', title: 'App booking · ' + c0.name + ' · Football Turf', body: 'Evening · 1 hour · tomorrow 21:00 · paid from the wallet (' + LC.money(pr.price) + ' held)', read: false });
    db.notes.push({ id: 'n-mm1', ts: T + 'T' + pad(Math.max(6, nowH - 1)) + ':21:00', to: 'director', kind: 'momocheck', ref: db.wallet[db.wallet.length - 1].id, title: 'Check MoMo · ' + c1.name + ' says they paid UGX 30,000', body: 'Confirm it on the Client wallets page.', read: false });
    db.settings.client = { manager_name: 'La Cadie manager', manager_wa: '0772078604', director_name: 'Director', director_wa: '0777727332', resp: { clean: 'u2', turf: 'u3', payments: 'u4' } };
    // v3.6: 60 reusable printed QR cards; some of today's cash point tickets were given on a card
    db.qrcards = Array.from({ length: 60 }, (_, i) => ({ id: 'qc' + (i + 1), code: 'C' + cd(7), no: i + 1, batch: 'B1', ts: LC.addDays(T, -10) + 'T09:00:00', by: 'Director', status: 'ok' }));
    let ci = 0; db.tickets.filter((t) => t.date === T && t.status !== 'void').forEach((t, i) => { if (i % 2 === 0 && ci < 60) { const cdn = db.qrcards[ci++]; t.card = cdn.code; t.card_no = cdn.no; } });
    db.sales.sort((a, b) => (a.ts < b.ts ? -1 : 1)); db.wallet.sort((a, b) => (a.ts < b.ts ? -1 : 1));
  }
})();
