/* La Cadie client app (v3.5): sign up with a phone number and PIN, wallet top-ups (MoMo / Pesapal / practice PIN),
   the digital card with its QR code, bookings at La Cadie rates, prepaid services and feedback with WhatsApp.
   The same file runs the payment link page (/pay/<code>) when <body data-page="pay">. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const E = LC.esc, M = LC.money, N = LC.num;
  const TK = 'lcc_token';
  const store = LC.store;
  const FACN = { aerobics: 'Aerobics Classes', basketball: 'Basketball Court', turf: 'Football Turf', venue: 'Events & Venue' };
  const FACC = { aerobics: 'var(--aer)', basketball: 'var(--bb)', turf: 'var(--turf)', venue: 'var(--venue)' };
  const I = {
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    book: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M8 14l2.5 2.5L16 12"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2Z"/><circle cx="16" cy="14.5" r="1.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    fb: '<path d="M4 5h16v11H9l-5 4Z"/><path d="M8 10h8M8 13h5"/>',
    me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6"/>',
    pay: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="M14 14h2v2h-2zM18 14h2v2M14 18h2v2M18 18h2v2"/>',
    flip: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>',
    out: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    up: '<path d="M12 19V5M5 12l7-7 7 7"/>', down: '<path d="M12 5v14M5 12l7 7 7-7"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    wa: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19Z"/><path d="M9 9.5c0 2.5 2 4.5 4.5 4.5l1-1.2 1.8.8-.3 1.4c-3.6.5-7.6-3.5-7.1-7.1l1.4-.3.8 1.8Z"/>',
    star: '<path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8Z"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 18h4"/>',
    ticket: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4Z"/><path d="M10 6v12" stroke-dasharray="2 2"/>',
  };
  const ic = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k] || ''}</svg>`;
  let tok = store.get(TK); let D = null; let view = 'home'; let flip = false; let poll = null;
  const BOOK = { fac: 'turf', date: LC.addDays(LC.today(), 1), time: '18:00', mins: 60, heads: 1, vlen: 'half', hours: 3, venue: 'gardens', event: 'Birthday party', pay: 'wallet', note: '' };
  const FB = { kind: 'complaint', cat: 'turf', rating: 0, text: '' };

  async function api(method, path, body) {
    const r = await fetch(path, { method, headers: { 'Content-Type': 'application/json', 'X-Client': tok || '' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    let j = null; try { j = await r.json(); } catch (e) { }
    if (!r.ok) { const err = new Error((j && j.error) || 'La Cadie could not be reached (' + r.status + '). Check your internet.'); err.status = r.status; throw err; }
    return j;
  }
  function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3400); }
  function sheet(html) { $('#sheet').innerHTML = html; $('#sheet').hidden = false; $('#sheetBg').hidden = false; }
  function closeSheet() { $('#sheet').hidden = true; $('#sheetBg').hidden = true; $('#sheet').innerHTML = ''; stopPoll(); }
  function stopPoll() { if (poll) { clearInterval(poll); poll = null; } }
  const fmtPhone = (p) => { p = LC.normPhone(p || ''); return p.length === 10 ? p.slice(0, 4) + ' ' + p.slice(4, 7) + ' ' + p.slice(7) : p; };
  const prices = () => (D && D.prices) || LC.DEFAULT_PRICES;
  const setPrices = () => { LC.data = { settings: { prices: prices() }, customers: [], sales: [] }; };
  const waLink = (phone, text) => { const p = LC.wa(phone); return p ? 'https://wa.me/' + p + '?text=' + encodeURIComponent(text) : ''; };
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; if (D && view === 'home') render(); });
  try { if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }

  /* ================= PAYMENTS (shared by the app and the payment link page) ================= */
  const PAY = {
    /* r = answer from /api/c/topup or /api/pay/start. done(entry) runs when the money is confirmed. */
    run(r, o) {
      o = o || {};
      if (r.mode === 'demo') return PAY.demoPrompt(r, o);
      if (r.mode === 'pesapal' && r.redirect) { sheet(`<div class="center"><div class="spin"></div><h3>Opening Pesapal…</h3><p class="muted">Pay with MTN, Airtel or a card. You come back here after paying.</p></div>`); store.set('lcc_last_ref', r.ref); location.href = r.redirect; return; }
      if (r.mode === 'manual') return PAY.manual(r, o);
      return PAY.wait(r, o, 'mtn');
    },
    demoPrompt(r, o) {
      let pin = '';
      const draw = () => {
        sheet(`<h3>Approve the payment</h3><p class="muted">On the real system this box comes from MTN on the payer's phone: they type their MoMo PIN and the money moves at once.</p>
          <div class="momo"><span class="tag">Practice · simulated PIN prompt</span>
          <p>Pay <b>${M(r.amount)}</b> to <b>LA CADIE SPORTS</b>${o.what ? ' for ' + E(o.what) : ''}.<br>Enter your MoMo PIN to approve.</p>
          <div class="pinbox">${[0, 1, 2, 3].map((i) => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('')}</div>
          <div class="pad3">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-k="${n}">${n}</button>`).join('')}<button type="button" class="sp" data-k="x">Cancel</button><button type="button" data-k="0">0</button><button type="button" class="sp" data-k="del">⌫</button></div>
          <p class="demo-note">Practice copy: any 4 digits approve. Nothing is paid.</p></div>`);
        $$('#sheet [data-k]').forEach((b) => (b.onclick = async () => {
          const k = b.dataset.k;
          if (k === 'x') { try { await api('POST', 'api/pay/demo_confirm', { ref: r.ref, pin: '0000', cancel: true }); } catch (e) { } closeSheet(); toast('Payment cancelled.'); if (o.after) o.after(); return; }
          if (k === 'del') { pin = pin.slice(0, -1); return draw(); }
          if (pin.length < 4) pin += k; draw();
          if (pin.length === 4) {
            sheet(`<div class="center"><div class="spin"></div><h3>Approving…</h3></div>`);
            try { const j = await api('POST', 'api/pay/demo_confirm', { ref: r.ref, pin }); PAY.result(j.entry, o); } catch (e) { PAY.fail(e.message, o); }
          }
        }));
      };
      draw();
    },
    wait(r, o) {
      const t0 = Date.now();
      sheet(`<div class="center"><div class="spin"></div><h3>Check the phone ${E(fmtPhone(o.payer || ''))}</h3><p class="muted">A MoMo prompt asks to pay <b>${M(r.amount)}</b> to La Cadie. Type the MoMo PIN to approve. This page updates by itself.</p>
        <button class="btn ghost wide" id="pwStop">Close (the payment still goes through if approved)</button></div>`);
      $('#pwStop').onclick = () => { closeSheet(); if (o.after) o.after(); };
      stopPoll();
      poll = setInterval(async () => {
        try {
          const j = await api('GET', 'api/pay/status?ref=' + encodeURIComponent(r.ref));
          if (j.entry && j.entry.status !== 'pending') { stopPoll(); PAY.result(j.entry, o); }
          else if (Date.now() - t0 > 180000) { stopPoll(); PAY.fail('No answer from the phone after 3 minutes. If the money left your MoMo, it will show in your wallet when MTN confirms.', o); }
        } catch (e) { }
      }, 3000);
    },
    manual(r, o) {
      const android = /android/i.test(navigator.userAgent);
      sheet(`<h3>Send ${M(r.amount)} by MoMo</h3><p class="muted">Free, works today. La Cadie checks the MoMo statement and your wallet goes up.</p>
        <ol class="steps"><li>Send <b>${M(r.amount)}</b> to <b>${E(fmtPhone(r.to))}</b> (${E(r.to_name || 'La Cadie')}).</li><li>Wait for the MoMo message and copy its <b>transaction ID</b>.</li><li>Paste the ID below.</li></ol>
        <div class="copyline"><span>${E(r.ussd)}</span><button class="btn sm" id="mCopy">${ic('copy')}Copy</button></div>
        ${android ? `<a class="btn wide" href="tel:${r.ussd.replace(/#/g, '%23')}">${ic('phone')}Dial it now</a>` : '<p class="hint" style="margin:4px 0 12px">iPhone: open the Phone app, paste the code and press call (iPhones cannot dial * codes from a link).</p>'}
        <div class="fld" style="margin-top:12px"><label for="mTx">MoMo transaction ID</label><input id="mTx" autocomplete="off" placeholder="e.g. 81234567890"></div><p class="err" id="mErr"></p>
        <button class="btn primary wide" id="mGo">I have paid · send the ID</button>`);
      $('#mCopy').onclick = async () => { try { await navigator.clipboard.writeText(r.ussd); toast('Copied'); } catch (e) { toast(r.ussd); } };
      $('#mGo').onclick = async () => { try { await api('POST', 'api/pay/manual_txn', { ref: r.ref, txn: $('#mTx').value }); sheet(`<div class="center"><div class="okmark">${ic('clock')}</div><h3>Thank you</h3><p class="muted">La Cadie is checking the MoMo statement. Your wallet goes up as soon as it is confirmed (usually within the hour).</p><button class="btn primary wide" id="mOk">OK</button></div>`); $('#mOk').onclick = () => { closeSheet(); if (o.after) o.after(); }; } catch (e) { $('#mErr').textContent = e.message; } };
    },
    result(entry, o) {
      if (entry.status === 'done') {
        sheet(`<div class="center"><div class="okmark">${ic('check')}</div><h3>${M(entry.amount)} received</h3><p class="muted">${E(o.okText || 'It is in your La Cadie wallet now.')}${entry.result ? '<br>' + E(entry.result) : ''}</p>${entry.txn ? `<p class="hint">Reference ${E(entry.txn)}</p>` : ''}<button class="btn primary wide" id="rOk">Done</button></div>`);
        $('#rOk').onclick = () => { closeSheet(); if (o.done) o.done(entry); };
        return;
      }
      PAY.fail(entry.why || 'The payment was not approved.', o);
    },
    fail(msg, o) {
      sheet(`<div class="center"><div class="okmark bad">${ic('x')}</div><h3>Not paid</h3><p class="muted">${E(msg)}</p><button class="btn wide" id="fOk">Close</button></div>`);
      $('#fOk').onclick = () => { closeSheet(); if (o.after) o.after(); };
    },
  };
  window.LCPAY = PAY;
  $('#sheetBg').onclick = closeSheet;

  /* ================= START ================= */
  if (document.body.dataset.page === 'pay') return payPage();
  boot();
  async function boot() {
    try { await LC.init(); } catch (e) { }
    if (tok) { try { D = await api('GET', 'api/c/me'); setPrices(); } catch (e) { if (e.status === 401) { tok = null; store.del(TK); } else { D = null; } } }
    const ret = new URLSearchParams(location.search).get('ref');
    if (tok && D) { view = location.hash === '#book' ? 'book' : location.hash === '#feedback' ? 'feedback' : 'home'; render(); if (ret) afterPesapal(ret); }
    else authView(location.pathname === '/join' || /join/.test(location.search) ? 'signup' : null);
    setInterval(refresh, 20000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  }
  async function refresh() { if (!tok || $('#sheet').hidden === false) return; try { D = await api('GET', 'api/c/me'); setPrices(); if (!document.activeElement || !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) render(); } catch (e) { if (e.status === 401) { tok = null; store.del(TK); authView(); } } }
  async function afterPesapal(ref) { try { const j = await api('GET', 'api/pay/status?ref=' + encodeURIComponent(ref)); if (j.entry.status === 'pending') PAY.wait({ ref, amount: j.entry.amount }, { done: refreshNow }); else PAY.result(j.entry, { done: refreshNow }); } catch (e) { } history.replaceState(null, '', '/client'); }
  async function refreshNow() { try { D = await api('GET', 'api/c/me'); setPrices(); } catch (e) { } render(); }

  /* ================= SIGN UP / LOG IN ================= */
  function authView(mode) {
    mode = mode || (store.get('lcc_phone') ? 'login' : 'signup');
    const demo = LC.server && LC.server.demo;
    $('#root').innerHTML = `<div class="auth"><img src="img/logo-white.png" alt="La Cadie" class="logo">
      <h1>Your La Cadie <em>wallet</em> and <em>card</em>, on your phone.</h1><p class="sub">Top up with MoMo, book the turf or the court, check in by QR and tell us how we are doing.</p>
      <div class="perks"><div><b>Wallet</b>Top up once, pay at every visit</div><div><b>QR card</b>Show it at the till to check in</div><div><b>Book</b>At La Cadie's rates, any day</div></div>
      <form class="panel" id="authF" novalidate><div class="seg"><button type="button" data-m="signup" class="${mode === 'signup' ? 'on' : ''}">Create account</button><button type="button" data-m="login" class="${mode === 'login' ? 'on' : ''}">Log in</button></div>
        ${mode === 'signup' ? `<div class="fld"><label for="aN">Full name</label><input id="aN" autocomplete="name" placeholder="e.g. Sarah Namuli"></div>` : ''}
        <div class="fld"><label for="aP">Phone number</label><input id="aP" type="tel" inputmode="tel" autocomplete="tel" placeholder="0772 123 456" value="${E(store.get('lcc_phone') || '')}"></div>
        <div class="fld"><label for="aK">${mode === 'signup' ? 'Choose a 4-digit PIN' : 'Your 4-digit PIN'}</label><input id="aK" type="password" inputmode="numeric" maxlength="4" autocomplete="${mode === 'signup' ? 'new-password' : 'current-password'}" placeholder="••••"></div>
        ${mode === 'signup' ? '<p class="hint">Already a La Cadie customer? Use the phone number La Cadie has: your card number stays the same.</p>' : ''}
        <p class="err" id="aErr" role="alert"></p>
        <button class="btn primary wide" type="submit">${mode === 'signup' ? 'Create my account' : 'Log in'}</button></form>
      ${demo ? '<div class="demo-box"><b>Practice copy.</b> Try a client who already uses the app: phone <b>0772 111 222</b>, PIN <b>1234</b> (or <b>0701 333 444</b>). Or create a new account.</div>' : ''}</div>`;
    $$('.seg [data-m]').forEach((b) => (b.onclick = () => authView(b.dataset.m)));
    $('#authF').addEventListener('submit', async (e) => {
      e.preventDefault(); $('#aErr').textContent = '';
      const body = { phone: $('#aP').value, pin: $('#aK').value }; if (mode === 'signup') body.name = $('#aN').value;
      try {
        const r = await api('POST', mode === 'signup' ? 'api/c/signup' : 'api/c/login', body);
        tok = r.token; store.set(TK, tok); store.set('lcc_phone', LC.normPhone(body.phone)); D = r; setPrices(); view = 'home'; render();
        if (mode === 'signup') toast(r.linked ? 'Welcome back! Your La Cadie card ' + r.me.card + ' is now on your phone.' : 'Welcome to La Cadie! Your card number is ' + r.me.card + '.');
      } catch (err) { $('#aErr').textContent = err.message; }
    });
  }

  /* ================= LAYOUT ================= */
  function render() {
    if (!D) return;
    const v = { home, book, wallet, feedback, me }[view] || home;
    $('#root').innerHTML = v() + tabs();
    $$('.tabs [data-v]').forEach((b) => (b.onclick = () => go(b.dataset.v)));
    ({ home: bindHome, book: bindBook, wallet: bindWallet, feedback: bindFeedback, me: bindMe }[view] || bindHome)();
  }
  function go(v) { view = v; flip = false; render(); window.scrollTo(0, 0); }
  const tabs = () => `<nav class="tabs">${[['home', 'Home', 'home'], ['book', 'Book', 'book'], ['wallet', 'Top up', 'plus', true], ['feedback', 'Feedback', 'fb'], ['me', 'Me', 'me']].map(([k, l, i, mid]) => `<button data-v="${k}" class="${view === k ? 'on' : ''} ${mid ? 'mid' : ''}">${mid ? `<i>${ic(i)}</i>` : ic(i)}${l}</button>`).join('')}</nav>`;
  const head = (t, s) => `<header class="ph"><button class="ibtn" data-v="home" aria-label="Back" style="border-color:rgba(255,255,255,.2)">${ic('back')}</button><div style="flex:1"><h1>${t}</h1>${s ? `<p>${s}</p>` : ''}</div></header>`;

  /* the digital card: front = name, balance and QR; back = phone number, card number and check code */
  function cardHTML() {
    const m = D.me, w = D.wallet; const url = LC.qrURL(m.qr);
    return `<div class="cardbox"><div class="lc-card ${flip ? 'flip' : ''}" id="lcCard" role="button" tabindex="0" aria-label="Your La Cadie card. Tap to turn it over.">
      <div class="face front"><div class="court"></div><div class="cf">
        <div class="brand"><img src="img/logo-white.png" alt="La Cadie"></div><div class="kind">DIGITAL CARD</div>
        <div class="bal"><small>Wallet balance</small><b><em>UGX</em>${N(w.balance)}</b>${w.held ? `<i>+ ${N(w.held)} held for bookings</i>` : '<i>Available to spend</i>'}</div>
        <div class="qr">${LCQR.svg(url, 140)}</div>
        <div class="who"><b>${E(m.name)}</b><span>${E(m.card)} · since ${E(LC.monthName(LC.month(m.since || LC.today()), true))}</span></div></div></div>
      <div class="face back"><div class="stripe"></div><div class="cb">
        <div><small>Phone</small><b>${E(fmtPhone(m.phone))}</b></div><div><small>Card number</small><b>${E(m.card)}</b></div>
        <div><small>Email</small><b>${E(m.email || '—')}</b></div><div><small>Member since</small><b>${m.since ? E(LC.niceDate(m.since)) : '—'}</b></div>
        <div class="chk"><small>Check code</small><b>${E(m.chk || '')}</b></div><div><small>Status</small><b>${m.verified ? '<span class="vbadge">✓ Verified</span>' : '<span class="vbadge no">Verify at first visit</span>'}</b></div>
        <div class="foot">Show the QR at the till, or give your card number or check code. If found, return to La Cadie, Kitende.</div></div></div>
    </div></div><p class="cardhint">Tap the card to turn it over · <button class="link" id="bigQr" style="background:none;border:0;color:var(--teal);font-weight:600;padding:0">Show the QR big</button></p>`;
  }

  /* ================= HOME ================= */
  function home() {
    const m = D.me, w = D.wallet; const first = (m.name || '').split(' ')[0];
    const up = D.bookings.filter((b) => b.status === 'booked' && b.date >= LC.today()).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
    const hr = new Date().getHours(); const hi = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    return `<header class="top"><div class="top-row"><img src="img/emblem.png" alt=""><div class="hi"><span>${hi}</span><b>${E(first)}</b></div><button class="ibtn" id="hRef" aria-label="Refresh">${ic('flip')}</button></div></header>
      <div class="wrap lift">${cardHTML()}
      <div class="acts"><button class="act top-up" data-go="wallet"><i>${ic('plus')}</i>Top up</button><button class="act book" data-go="book"><i>${ic('book')}</i>Book</button><button class="act pay" data-go="prepay"><i>${ic('ticket')}</i>Pay ahead</button><button class="act fb" data-go="feedback"><i>${ic('fb')}</i>Feedback</button></div>
      ${installHTML()}
      ${w.pending.length ? `<div class="panel pad" style="margin-top:14px;border-color:var(--warn)"><b>${ic('clock').replace('<svg', '<svg style="width:16px;height:16px;vertical-align:-3px"')} Waiting for confirmation</b><p class="hint" style="margin:4px 0 0">${w.pending.map((p) => M(p.amount) + (p.txn ? ' · ID ' + E(p.txn) : '')).join('<br>')}<br>La Cadie is checking the MoMo payment.</p></div>` : ''}
      ${w.holds.filter((h) => !h.booking_id).length ? `<div class="sec"><h2>Paid ahead · ready to use</h2></div><div class="panel list">${w.holds.filter((h) => !h.booking_id).map((h) => `<div class="row"><span class="dot" style="color:${FACC[h.fac] || ''}">${ic('ticket')}</span><div class="mid"><b>${E(FACN[h.fac] || '')} · ${E(h.label || '')}</b><span>Show your card at the till · paid ${LC.niceDate(h.date)}</span></div><div class="amt">${N(-h.amount)}<small><button class="btn sm ghost" data-unhold="${h.id}">Cancel</button></small></div></div>`).join('')}</div>` : ''}
      <div class="sec"><h2>Your bookings</h2><button class="link" data-go="book">+ New</button></div>
      <div class="panel list">${up.slice(0, 4).map(bookRow).join('') || '<div class="empty">No bookings yet. Book the turf, the court, a class or an event.</div>'}</div>
      <div class="sec"><h2>Wallet activity</h2><button class="link" data-go="wallet">See all</button></div>
      <div class="panel list">${w.entries.filter((e) => e.status !== 'failed').slice(0, 5).map(entryRow).join('') || '<div class="empty">Top up your wallet to start.</div>'}</div>
      <p class="cardhint" style="margin:18px 0 6px">${D.visits} visit${D.visits === 1 ? '' : 's'} to La Cadie · thank you for coming</p></div>`;
  }
  function installHTML() {
    if (standalone()) return '';
    if (installEvt) return `<div class="install"><img src="img/client-192.png" alt=""><div><b>Install the La Cadie app</b>Opens like any app, from your home screen.</div><button class="btn sm lime" id="doInstall">Install</button></div>`;
    if (isIOS()) return `<div class="install"><img src="img/client-192.png" alt=""><div><b>Put La Cadie on your home screen</b>In Safari tap <b>Share</b> <span aria-hidden="true">⬆︎</span> then <b>Add to Home Screen</b>.</div></div>`;
    return `<div class="install"><img src="img/client-192.png" alt=""><div><b>Put La Cadie on your home screen</b>In Chrome tap the menu <b>⋮</b> then <b>Add to Home screen</b> or <b>Install app</b>.</div></div>`;
  }
  const bookRow = (b) => `<div class="row"><span class="dot" style="color:${FACC[b.fac] || ''}">${ic('book')}</span><div class="mid"><b>${E(FACN[b.fac] || '')} · ${E(b.label || '')}</b><span>${LC.niceDate(b.date)} · ${E(b.time)}${b.people > 1 ? ' · ' + b.people + ' people' : ''}</span></div><div class="amt">${b.amount ? N(b.amount) : 'to agree'}<small>${b.status === 'cancelled' ? '<span class="pill bad">Cancelled</span>' : b.status === 'started' ? '<span class="pill ok">Checked in</span>' : b.hold ? '<span class="pill ok">Paid · wallet</span>' : b.paid ? '<span class="pill ok">Paid</span>' : '<span class="pill warn">Pay at La Cadie</span>'}</small></div></div>`;
  const entryRow = (e) => { const plus = e.amount > 0; const k = e.kind; const t = k === 'topup' ? (e.link_id ? 'Payment link · ' + (e.label || '') : 'Top-up · ' + (LC.WMETHOD[e.method] || '')) : k === 'charge' ? (FACN[e.fac] || 'La Cadie') + ' · ' + (e.label || '') : k === 'hold' ? (e.booking_id ? 'Held for booking · ' : 'Paid ahead · ') + (e.label || '') : k === 'refund' ? 'Refund' : e.label || k;
    return `<div class="row"><span class="dot" style="${plus ? 'color:var(--good)' : ''}">${ic(plus ? 'down' : k === 'hold' ? 'lock' : 'up')}</span><div class="mid"><b>${E(t)}</b><span>${LC.niceDate(e.date)} · ${LC.time(e.ts)}${e.status === 'pending' ? ' · <span class="pill warn">waiting</span>' : e.status === 'failed' ? ' · <span class="pill bad">not paid</span>' : e.status === 'void' ? ' · <span class="pill">released</span>' : ''}</span></div><div class="amt ${plus ? 'plus' : ''}">${plus ? '+' : '−'}${N(Math.abs(e.amount))}</div></div>`; };
  function bindHome() {
    const card = $('#lcCard'); if (card) { card.onclick = () => { flip = !flip; card.classList.toggle('flip', flip); }; card.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.click(); } }; }
    const bq = $('#bigQr'); if (bq) bq.onclick = bigQr;
    $('#hRef').onclick = async () => { await refreshNow(); toast('Up to date'); };
    $$('[data-go]').forEach((b) => (b.onclick = () => (b.dataset.go === 'prepay' ? prepaySheet() : go(b.dataset.go))));
    const di = $('#doInstall'); if (di) di.onclick = async () => { installEvt.prompt(); await installEvt.userChoice; installEvt = null; render(); };
    $$('[data-unhold]').forEach((b) => (b.onclick = async () => { try { D = await api('POST', 'api/c/cancel', { hold_id: b.dataset.unhold }); toast('Cancelled. The money is back in your wallet.'); render(); } catch (e) { toast(e.message); } }));
  }
  function bigQr() {
    const m = D.me; const d = document.createElement('div'); d.className = 'bigqr';
    d.innerHTML = `<div class="q">${LCQR.svg(LC.qrURL(m.qr), 360)}</div><b>${E(m.name)}</b><span>${E(m.card)} · check code ${E(m.chk)}</span><span style="margin-top:6px">Turn the screen brightness up. The attendant scans this to check you in.</span><button class="btn primary">Close</button>`;
    document.body.appendChild(d); d.querySelector('button').onclick = () => d.remove();
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then((l) => d.querySelector('button').addEventListener('click', () => l.release())).catch(() => { }); } catch (e) { }
  }

  /* ================= TOP UP ================= */
  function wallet() {
    const w = D.wallet; const mode = D.pay.mode;
    const how = mode === 'pesapal' ? 'MTN, Airtel or a card through Pesapal' : mode === 'manual' ? 'Send MoMo to La Cadie, then type the transaction ID' : mode === 'mtn' ? 'A MoMo PIN prompt pops up on the phone below' : 'Practice: a simulated PIN prompt';
    return head('Top up your wallet', how) + `<div class="wrap" style="margin-top:16px">
      <div class="panel wstrip"><div><small>Balance</small><b>${N(w.balance)}</b></div><div><small>Held</small><b>${N(w.held)}</b></div><div><small>Top-ups</small><b>${w.entries.filter((e) => e.kind === 'topup' && e.status === 'done').length}</b></div></div>
      <div class="panel pad" style="margin-top:14px"><span class="lab">Amount (UGX)</span><div class="chips" style="margin:8px 0 12px">${[10000, 20000, 50000, 100000, 200000].map((a) => `<button class="chip" data-amt="${a}">${N(a)}</button>`).join('')}</div>
        <div class="fld"><input id="tA" type="number" inputmode="numeric" min="500" step="500" placeholder="Or type an amount"></div>
        <div class="fld"><label for="tP">MoMo number that pays</label><input id="tP" type="tel" inputmode="tel" value="${E(fmtPhone(D.me.phone))}"></div>
        <p class="hint">The money goes to La Cadie and shows in your wallet here and at the La Cadie office.</p><p class="err" id="tErr"></p>
        <button class="btn lime wide" id="tGo">${ic('lock')}Top up</button></div>
      <div class="sec"><h2>All wallet activity</h2></div><div class="panel list">${w.entries.map(entryRow).join('') || '<div class="empty">Nothing yet.</div>'}</div></div>`;
  }
  function bindWallet() {
    $$('[data-v]').forEach((b) => (b.onclick = () => go(b.dataset.v)));
    $$('[data-amt]').forEach((b) => (b.onclick = () => { $('#tA').value = b.dataset.amt; $$('[data-amt]').forEach((x) => x.classList.toggle('on', x === b)); }));
    $('#tGo').onclick = () => topup({ amount: +$('#tA').value, phone: $('#tP').value }, $('#tErr'));
  }
  async function topup(body, errEl, what) {
    if (errEl) errEl.textContent = '';
    try { const r = await api('POST', 'api/c/topup', body); PAY.run(r, { payer: body.phone, what, done: refreshNow, after: refreshNow }); }
    catch (e) { if (errEl) errEl.textContent = e.message; else toast(e.message); }
  }

  /* ================= BOOK ================= */
  function quoteLocal() {
    const b = BOOK; const q = { fac: b.fac, kind: b.fac === 'turf' ? 'turf' : b.fac === 'venue' ? 'venue' : 'daily', heads: b.heads, mins: b.mins, band: b.fac === 'turf' ? LC.bandFor(b.time) : null, vlen: b.vlen, hours: b.hours, venue: b.venue, event: b.event, agreed: 0 };
    const r = LC.quote(q); return Object.assign(q, r);
  }
  function book() {
    const b = BOOK; const q = quoteLocal(); const bal = D.wallet.balance; const short = Math.max(0, q.list - bal);
    const days = Array.from({ length: 8 }, (_, i) => LC.addDays(LC.today(), i));
    const times = []; for (let h = 6; h <= 22; h++) ['00', '30'].forEach((m) => { if (!(h === 22 && m === '30')) times.push(LC.pad(h) + ':' + m); });
    const P = prices();
    return head('Book at La Cadie', 'La Cadie rates · pay now from your wallet or at La Cadie') + `<div class="wrap" style="margin-top:16px">
      <div class="facs">${[['turf', 'turf_sm.jpg', 'Football Turf', 'From ' + N(P.turf.day[60].price) + ' / hour'], ['basketball', 'basketball_sm.jpg', 'Basketball Court', N(P.basketball.daily.price) + ' per person'], ['aerobics', 'aerobics_sm.jpg', 'Aerobics Classes', N(P.aerobics.daily.price) + ' per session'], ['venue', 'venue_sm.jpg', 'Events & Venue', 'Weddings, parties, meetings']].map(([k, img, n, s]) => `<button class="fac ${b.fac === k ? 'on' : ''}" data-fac="${k}"><img src="img/${img}" alt=""><i style="background:${FACC[k]}"></i><span><b>${n}</b><small>${s}</small></span></button>`).join('')}</div>
      <div class="panel pad" style="margin-top:14px">
        ${b.fac === 'venue' ? `<div class="fld"><label for="bEv">Event</label><select id="bEv">${LC.EVENTS.map((x) => `<option${x === b.event ? ' selected' : ''}>${E(x)}</option>`).join('')}</select></div><div class="grid2"><div class="fld"><label for="bVe">Where</label><select id="bVe">${Object.keys(LC.VENUES).map((k) => `<option value="${k}"${k === b.venue ? ' selected' : ''}>${E(LC.VENUES[k])}</option>`).join('')}</select></div><div class="fld"><label for="bVl">How long</label><select id="bVl">${[['hours', 'By the hour'], ['half', 'Half day'], ['full', 'Full day']].map(([k, l]) => `<option value="${k}"${k === b.vlen ? ' selected' : ''}>${l}</option>`).join('')}</select></div></div>${b.vlen === 'hours' ? `<div class="fld"><label for="bHr">Hours</label><input id="bHr" type="number" min="1" max="14" value="${b.hours}"></div>` : ''}` : ''}
        <span class="lab">Day</span><div class="chips" style="margin:8px 0 10px">${days.map((d, i) => `<button class="chip ${b.date === d ? 'on' : ''}" data-day="${d}">${i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : LC.parse(d).toLocaleDateString('en-GB', { weekday: 'short' })}<small>${LC.parse(d).getDate()} ${LC.parse(d).toLocaleDateString('en-GB', { month: 'short' })}</small></button>`).join('')}</div>
        <div class="grid2"><div class="fld"><label for="bD">Or pick a date</label><input id="bD" type="date" min="${LC.today()}" value="${b.date}"></div><div class="fld"><label for="bT">Start time</label><select id="bT">${(b.fac === 'aerobics' ? ['06:00', '06:30', '17:00', '17:30', '18:00'] : times).map((t) => `<option${t === b.time ? ' selected' : ''}>${t}</option>`).join('')}</select></div></div>
        ${b.fac === 'turf' ? `<span class="lab">How long</span><div class="chips" style="margin:8px 0 14px">${[60, 90, 120].map((m) => `<button class="chip ${b.mins === m ? 'on' : ''}" data-mins="${m}">${LC.durLabel(m)}<small>${N(P.turf[LC.bandFor(b.time)][m].price)}</small></button>`).join('')}</div><p class="hint">${LC.bandFor(b.time) === 'evening' ? 'Evening rate (from ' + E(P.turf.evening_from || '18:00') + ', floodlights)' : 'Day-time rate'}</p>` : ''}
        ${b.fac !== 'turf' ? `<div class="fld"><label for="bH">${b.fac === 'venue' ? 'Guests' : 'People'}</label><input id="bH" type="number" min="1" max="${b.fac === 'venue' ? 2000 : 60}" value="${b.heads}"></div>` : ''}
        <div class="fld"><label for="bNo">Note for La Cadie (optional)</label><input id="bNo" value="${E(b.note)}" placeholder="${b.fac === 'venue' ? 'Tents, chairs, sound system…' : 'Team name, special request…'}"></div>
        <div class="price"><span>${E(q.label || '')}</span><b>${q.list ? M(q.list) : 'Price to agree'}</b></div>
        ${q.list ? `<div class="paysel"><button class="payopt ${b.pay === 'wallet' ? 'on' : ''}" data-pay="wallet"><i></i><span><b>${short ? 'Top up ' + M(short) + ' and pay now' : 'Pay now from my wallet'}</b><small>Wallet ${M(bal)}${short ? ' · the rest comes from MoMo' : ' · the money is held until you check in'}</small></span></button>
          <button class="payopt ${b.pay === 'later' ? 'on' : ''}" data-pay="later"><i></i><span><b>Pay at La Cadie</b><small>Book now, pay at the till on the day</small></span></button></div>` : '<p class="hint">The office calls you to agree the price for the event. No payment now.</p>'}
        <p class="err" id="bErr"></p><button class="btn primary wide" id="bGo">${ic('book')}${q.list && b.pay === 'wallet' ? (short ? 'Top up and book' : 'Pay and book') : 'Book'}</button></div>
      <div class="sec"><h2>All my bookings</h2></div><div class="panel list">${D.bookings.map((x) => bookRow(x).replace('</small></div></div>', (x.status === 'booked' && x.date >= LC.today() ? ` <button class="btn sm ghost" data-cancel="${x.id}">Cancel</button>` : '') + '</small></div></div>')).join('') || '<div class="empty">No bookings yet.</div>'}</div></div>`;
  }
  function bindBook() {
    $$('[data-v]').forEach((b) => (b.onclick = () => go(b.dataset.v)));
    const keep = () => { const v = (id) => { const el = $('#' + id); return el ? el.value : null; }; if (v('bD')) BOOK.date = v('bD'); if (v('bT')) BOOK.time = v('bT'); if (v('bH')) BOOK.heads = Math.max(1, +v('bH') || 1); if (v('bEv')) BOOK.event = v('bEv'); if (v('bVe')) BOOK.venue = v('bVe'); if (v('bVl')) BOOK.vlen = v('bVl'); if (v('bHr')) BOOK.hours = Math.max(1, +v('bHr') || 1); BOOK.note = v('bNo') || ''; };
    const redraw = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };
    $$('[data-fac]').forEach((x) => (x.onclick = () => { keep(); BOOK.fac = x.dataset.fac; if (BOOK.fac === 'aerobics' && ['06:00', '06:30', '17:00', '17:30', '18:00'].indexOf(BOOK.time) < 0) BOOK.time = '17:00'; if (BOOK.fac === 'venue') BOOK.heads = Math.max(BOOK.heads, 20); else if (BOOK.heads > 60) BOOK.heads = 1; redraw(); }));
    $$('[data-day]').forEach((x) => (x.onclick = () => { keep(); BOOK.date = x.dataset.day; redraw(); }));
    $$('[data-mins]').forEach((x) => (x.onclick = () => { keep(); BOOK.mins = +x.dataset.mins; redraw(); }));
    $$('[data-pay]').forEach((x) => (x.onclick = () => { keep(); BOOK.pay = x.dataset.pay; redraw(); }));
    ['bD', 'bT', 'bVl', 'bVe', 'bEv'].forEach((id) => { const el = $('#' + id); if (el) el.onchange = () => { keep(); redraw(); }; });
    ['bH', 'bHr'].forEach((id) => { const el = $('#' + id); if (el) el.onchange = () => { keep(); redraw(); }; });
    $$('[data-cancel]').forEach((x) => (x.onclick = () => {
      const bk = D.bookings.find((y) => y.id === x.dataset.cancel);
      sheet(`<h3>Cancel this booking?</h3><p class="muted">${E(FACN[bk.fac])} · ${E(bk.label)} · ${LC.niceDate(bk.date)} ${E(bk.time)}${bk.hold ? '<br>The ' + M(bk.amount) + ' goes back to your wallet.' : ''}</p><div class="grid2"><button class="btn" id="cNo">Keep it</button><button class="btn primary" id="cYes">Cancel booking</button></div>`);
      $('#cNo').onclick = closeSheet;
      $('#cYes').onclick = async () => { try { D = await api('POST', 'api/c/cancel', { booking_id: bk.id }); closeSheet(); toast('Booking cancelled.'); render(); } catch (e) { closeSheet(); toast(e.message); } };
    }));
    $('#bGo').onclick = async () => {
      keep(); const q = quoteLocal(); $('#bErr').textContent = '';
      const req = { fac: BOOK.fac, kind: q.kind, date: BOOK.date, time: BOOK.time, mins: BOOK.mins, heads: BOOK.heads, vlen: BOOK.vlen, hours: BOOK.hours, venue: BOOK.venue, event: BOOK.event, note: BOOK.note };
      const short = Math.max(0, q.list - D.wallet.balance);
      if (q.list && BOOK.pay === 'wallet' && short) {
        const amt = Math.max(short, 1000);
        return topup({ amount: amt, phone: D.me.phone, book: req }, $('#bErr'), FACN[BOOK.fac] + ' · ' + q.label);
      }
      try { const r = await api('POST', 'api/c/book', Object.assign({ pay: q.list && BOOK.pay === 'wallet' ? 'wallet' : 'later' }, req)); D = r; const bk = r.booking;
        sheet(`<div class="center"><div class="okmark">${ic('check')}</div><h3>Booked</h3><p class="muted">${E(FACN[bk.fac])} · ${E(bk.label)}<br>${LC.niceDate(bk.date)} at ${E(bk.time)}<br>${bk.hold ? 'Paid from your wallet: ' + M(bk.amount) + ' is held until you check in.' : bk.amount ? 'Pay ' + M(bk.amount) + ' at La Cadie on the day.' : 'La Cadie will call you to agree the price.'}</p><p class="hint">At La Cadie, show your card QR at the till.</p><button class="btn primary wide" id="bkOk">Done</button></div>`);
        $('#bkOk').onclick = () => { closeSheet(); go('home'); };
      } catch (e) { $('#bErr').textContent = e.message; }
    };
  }
  /* pay now for a service and use it any day (the till turns it into a sale at check-in) */
  function prepaySheet() {
    const st = { fac: 'basketball', heads: 1, mins: 60 };
    const draw = () => {
      const kind = st.fac === 'turf' ? 'turf' : 'daily'; const q = LC.quote({ fac: st.fac, kind, heads: st.heads, mins: st.mins, band: LC.bandNow() }); const short = Math.max(0, q.list - D.wallet.balance);
      sheet(`<h3>Pay ahead</h3><p class="muted">Pay now and just show your card at the till when you come. Cancel any time before you use it.</p>
        <div class="chips" style="margin-bottom:12px">${[['basketball', 'Basketball'], ['aerobics', 'Aerobics'], ['turf', 'Football Turf']].map(([k, l]) => `<button class="chip ${st.fac === k ? 'on' : ''}" data-pf="${k}">${l}</button>`).join('')}</div>
        ${st.fac === 'turf' ? `<div class="chips" style="margin-bottom:12px">${[60, 90, 120].map((m) => `<button class="chip ${st.mins === m ? 'on' : ''}" data-pm="${m}">${LC.durLabel(m)}</button>`).join('')}</div><p class="hint">Priced at the ${LC.bandNow() === 'evening' ? 'evening' : 'day-time'} rate.</p>` : `<div class="fld"><label for="ppH">People</label><input id="ppH" type="number" min="1" max="30" value="${st.heads}"></div>`}
        <div class="price"><span>${E(q.label)}</span><b>${M(q.list)}</b></div><p class="err" id="ppErr"></p>
        <button class="btn lime wide" id="ppGo">${short ? 'Top up ' + M(short) + ' and pay' : 'Pay ' + M(q.list) + ' from my wallet'}</button>`);
      $$('[data-pf]').forEach((b) => (b.onclick = () => { st.fac = b.dataset.pf; draw(); }));
      $$('[data-pm]').forEach((b) => (b.onclick = () => { st.mins = +b.dataset.pm; draw(); }));
      const h = $('#ppH'); if (h) h.onchange = () => { st.heads = Math.max(1, +h.value || 1); draw(); };
      $('#ppGo').onclick = async () => {
        const body = { fac: st.fac, kind, heads: st.heads, mins: st.mins };
        if (short) { closeSheet(); return topup({ amount: Math.max(short, 1000), phone: D.me.phone, svc: body }, null, q.label); }
        try { D = await api('POST', 'api/c/prepay', body); closeSheet(); toast('Paid. Show your card at the till to use it.'); render(); } catch (e) { $('#ppErr').textContent = e.message; }
      };
    };
    draw();
  }

  /* ================= FEEDBACK ================= */
  const KINDS = [['complaint', 'Complaint'], ['feedback', 'Feedback'], ['idea', 'Suggestion'], ['praise', 'Praise']];
  const CATS = [['turf', 'Football Turf'], ['basketball', 'Basketball'], ['aerobics', 'Aerobics'], ['venue', 'Events'], ['payments', 'Payments'], ['staff', 'Staff'], ['clean', 'Cleanliness'], ['security', 'Security'], ['other', 'Other']];
  const FST = { new: ['Received', 'warn'], seen: ['Seen', ''], doing: ['Being handled', 'lime'], done: ['Resolved', 'ok'] };
  function feedback() {
    return head('Feedback & complaints', 'Goes straight to the La Cadie management') + `<div class="wrap" style="margin-top:16px"><div class="panel pad">
      <span class="lab">What is it?</span><div class="chips" style="margin:8px 0 14px">${KINDS.map(([k, l]) => `<button class="chip ${FB.kind === k ? 'on' : ''}" data-fk="${k}">${l}</button>`).join('')}</div>
      <span class="lab">About</span><div class="chips" style="margin:8px 0 14px">${CATS.map(([k, l]) => `<button class="chip ${FB.cat === k ? 'on' : ''}" data-fc="${k}">${l}</button>`).join('')}</div>
      <span class="lab">Your rating (optional)</span><div class="stars" style="margin:6px 0 12px">${[1, 2, 3, 4, 5].map((n) => `<button class="${n <= FB.rating ? 'on' : ''}" data-st="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">${ic('star')}</button>`).join('')}</div>
      <div class="fld"><label for="fT">Tell us</label><textarea id="fT" placeholder="What happened, when and where? What should we do?">${E(FB.text)}</textarea></div>
      <p class="err" id="fErr"></p><button class="btn primary wide" id="fGo">${ic('fb')}Send to La Cadie</button></div>
      <div class="sec"><h2>My messages</h2></div><div class="panel">${D.feedback.map((f) => `<div class="fbitem"><div style="display:flex;justify-content:space-between;gap:8px"><b>${E(f.no)} · ${E((KINDS.find((x) => x[0] === f.kind) || [0, ''])[1])} · ${E((CATS.find((x) => x[0] === f.cat) || [0, ''])[1])}</b><span class="pill ${FST[f.status] ? FST[f.status][1] : ''}">${FST[f.status] ? FST[f.status][0] : E(f.status)}</span></div><p>${E(f.text)}</p><span class="hint" style="margin:0">${LC.niceDate(f.date)} ${LC.time(f.ts)}${f.rating ? ' · ' + '★'.repeat(f.rating) : ''}</span>${(f.replies || []).filter((r) => r.to_client !== false).map((r) => `<div class="reply"><b>${E(r.by)}:</b> ${E(r.text)}</div>`).join('')}</div>`).join('') || '<div class="empty">Nothing sent yet.</div>'}</div></div>`;
  }
  function bindFeedback() {
    $$('[data-v]').forEach((b) => (b.onclick = () => go(b.dataset.v)));
    const keep = () => { FB.text = $('#fT').value; };
    $$('[data-fk]').forEach((b) => (b.onclick = () => { keep(); FB.kind = b.dataset.fk; render(); }));
    $$('[data-fc]').forEach((b) => (b.onclick = () => { keep(); FB.cat = b.dataset.fc; render(); }));
    $$('[data-st]').forEach((b) => (b.onclick = () => { keep(); FB.rating = +b.dataset.st === FB.rating ? 0 : +b.dataset.st; render(); }));
    $('#fGo').onclick = async () => {
      keep(); $('#fErr').textContent = '';
      try {
        const r = await api('POST', 'api/c/feedback', FB); D = r; const f = r.new_feedback || r.feedback[0]; const c = D.contact;
        const txt = 'La Cadie ' + (KINDS.find((x) => x[0] === f.kind) || [0, 'feedback'])[1].toLowerCase() + ' ' + f.no + ' (' + (CATS.find((x) => x[0] === f.cat) || [0, ''])[1] + ') from ' + D.me.name + ', card ' + D.me.card + ', ' + fmtPhone(D.me.phone) + ':\n' + f.text;
        const m1 = waLink(c.manager_wa, txt), m2 = waLink(c.director_wa, txt);
        sheet(`<div class="center"><div class="okmark">${ic('check')}</div><h3>Sent · ${E(f.no)}</h3><p class="muted">The La Cadie team can see it now and the right person has been told. You will see their answer here.</p></div>
          <p class="hint" style="margin:4px 0 10px">Want them to see it on WhatsApp right away? WhatsApp opens with the message ready: just press send.</p>
          <div class="stack">${m1 ? `<a class="btn wa wide" target="_blank" rel="noopener" href="${m1}">${ic('wa')}WhatsApp the manager</a>` : ''}${m2 ? `<a class="btn wa wide" target="_blank" rel="noopener" href="${m2}" style="background:#168a45">${ic('wa')}WhatsApp the director</a>` : ''}<button class="btn wide" id="fOk">Done</button></div>`);
        $('#fOk').onclick = () => { closeSheet(); render(); };
        FB.text = ''; FB.rating = 0;
      } catch (e) { $('#fErr').textContent = e.message; }
    };
  }

  /* ================= ME ================= */
  function me() {
    const m = D.me;
    return head('My account', E(m.card) + ' · ' + E(fmtPhone(m.phone))) + `<div class="wrap" style="margin-top:16px">${cardHTML()}
      <div class="panel pad" style="margin-top:14px"><div class="fld"><label for="pE">Email (optional, shown on the back of your card)</label><input id="pE" type="email" value="${E(m.email || '')}" placeholder="name@example.com"></div><button class="btn wide" id="pSave">Save</button></div>
      <div class="panel pad" style="margin-top:14px"><b>Change PIN</b><div class="grid2" style="margin-top:10px"><div class="fld"><label for="pO">Current PIN</label><input id="pO" type="password" inputmode="numeric" maxlength="4"></div><div class="fld"><label for="pN">New PIN</label><input id="pN" type="password" inputmode="numeric" maxlength="4"></div></div><p class="err" id="pErr"></p><button class="btn wide" id="pPin">Change PIN</button></div>
      ${installHTML()}
      <div class="panel list" style="margin-top:14px"><div class="row"><span class="dot">${ic('phone')}</span><div class="mid"><b>Contact La Cadie</b><span>${E(D.contact.manager)}${D.contact.manager_wa ? ' · ' + E(fmtPhone(D.contact.manager_wa)) : ''}</span></div>${D.contact.manager_wa ? `<a class="btn sm wa" target="_blank" rel="noopener" href="${waLink(D.contact.manager_wa, 'Hello La Cadie, this is ' + m.name + ' (' + m.card + ').')}">${ic('wa')}Chat</a>` : ''}</div>
      <div class="row"><span class="dot">${ic('lock')}</span><div class="mid"><b>Forgot your PIN?</b><span>La Cadie reception can set a new one after checking your phone number.</span></div></div></div>
      <button class="btn wide" id="pOut" style="margin-top:14px">${ic('out')}Log out</button>
      <p class="cardhint" style="margin:14px 0">La Cadie Sports &amp; Leisure Park · Kitende · v${E((LC.server && LC.server.version) || '')}</p></div>`;
  }
  function bindMe() {
    $$('[data-v]').forEach((b) => (b.onclick = () => go(b.dataset.v)));
    const card = $('#lcCard'); if (card) card.onclick = () => { flip = !flip; card.classList.toggle('flip', flip); };
    const bq = $('#bigQr'); if (bq) bq.onclick = bigQr;
    const di = $('#doInstall'); if (di) di.onclick = async () => { installEvt.prompt(); await installEvt.userChoice; installEvt = null; render(); };
    $('#pSave').onclick = async () => { try { D = await api('POST', 'api/c/profile', { email: $('#pE').value }); toast('Saved'); render(); } catch (e) { toast(e.message); } };
    $('#pPin').onclick = async () => { try { D = await api('POST', 'api/c/profile', { old_pin: $('#pO').value, pin: $('#pN').value }); toast('PIN changed'); render(); } catch (e) { $('#pErr').textContent = e.message; } };
    $('#pOut').onclick = async () => { try { await api('POST', 'api/c/logout'); } catch (e) { } tok = null; store.del(TK); D = null; authView('login'); };
  }

  /* ================= PAYMENT LINK PAGE ================= */
  async function payPage() {
    const root = $('#root'); const parts = location.pathname.split('/'); const code = (parts[2] || '').toUpperCase();
    const ref = new URLSearchParams(location.search).get('ref');
    if (code === 'DONE' || ref) { // back from Pesapal
      root.innerHTML = `<div class="paypage"><img src="img/logo-white.png" class="logo" alt="La Cadie"><div class="paycard"><div class="body center"><div class="spin"></div><h3>Checking the payment…</h3></div></div></div>`;
      try { const j = await api('GET', 'api/pay/status?ref=' + encodeURIComponent(ref || '')); const e = j.entry; root.querySelector('.body').innerHTML = e.status === 'done' ? `<div class="okmark">${ic('check')}</div><h3>${M(e.amount)} paid</h3><p class="muted">Thank you, ${E(e.name || '')}. La Cadie has received it.</p><a class="btn primary wide" href="/client">Open the La Cadie app</a>` : e.status === 'pending' ? `<div class="spin"></div><h3>Still waiting for confirmation</h3><p class="muted">This page can be closed. It shows in your La Cadie wallet when confirmed.</p>` : `<div class="okmark bad">${ic('x')}</div><h3>Not paid</h3><p class="muted">${E(e.why || '')}</p>`; } catch (e) { root.querySelector('.body').innerHTML = `<p>${E(e.message)}</p>`; }
      return;
    }
    let L;
    try { L = await api('GET', 'api/pay/link?code=' + encodeURIComponent(code)); } catch (e) { root.innerHTML = `<div class="paypage"><img src="img/logo-white.png" class="logo" alt="La Cadie"><div class="paycard"><div class="body center"><div class="okmark bad">${ic('x')}</div><h3>Link not found</h3><p class="muted">${E(e.message)}</p></div></div></div>`; return; }
    const lk = L.link; const open = lk.status === 'open' || !lk.status; const fixed = +lk.amount > 0; const mode = L.pay.mode;
    const how = mode === 'pesapal' ? 'You choose MTN, Airtel or a card on the next page.' : mode === 'manual' ? 'You send MoMo to La Cadie and type the transaction ID.' : mode === 'mtn' ? 'A MoMo PIN prompt pops up on that phone. Approve it and you are done.' : 'Practice copy: a simulated PIN prompt appears.';
    root.innerHTML = `<div class="paypage"><img src="img/logo-white.png" class="logo" alt="La Cadie"><div class="paycard">
      <div class="head"><small>Pay La Cadie</small><h1>${E(lk.title || 'Payment')}</h1>${fixed ? `<div class="amt">${M(lk.amount)}</div>` : '<div>You choose the amount</div>'}</div>
      <div class="body">${lk.note ? `<p class="muted" style="margin-top:0">${E(lk.note)}</p>` : ''}
      ${open ? `${fixed ? '' : `<div class="fld"><label for="yA">Amount (UGX)</label><input id="yA" type="number" inputmode="numeric" min="1000" step="500" placeholder="e.g. 50000"></div>`}
        <div class="fld"><label for="yP">MoMo number that pays</label><input id="yP" type="tel" inputmode="tel" autocomplete="tel" placeholder="0772 123 456"></div>
        <div class="fld"><label for="yN">Your name</label><input id="yN" autocomplete="name" placeholder="So La Cadie knows who paid"></div>
        <p class="hint">${how}</p><p class="err" id="yErr"></p><button class="btn lime wide" id="yGo">${ic('lock')}Pay${fixed ? ' ' + M(lk.amount) : ''}</button>
        <p class="hint center" style="margin-top:12px">The money is kept in your La Cadie wallet under this phone number. Open <a href="/client">the La Cadie app</a> with the same number to see it.</p>` : '<p class="muted">This link is closed. Ask La Cadie for a new one.</p>'}</div></div>
      <div class="secure">${ic('lock')}Payments go to ${E(L.pay.owner_name && L.pay.owner_name !== L.park ? L.pay.owner_name : L.park)}</div></div>`;
    if (!open) return;
    $('#yGo').onclick = async () => {
      $('#yErr').textContent = ''; const phone = $('#yP').value;
      try { const r = await api('POST', 'api/pay/start', { code, phone, name: $('#yN').value, amount: fixed ? lk.amount : +$('#yA').value });
        PAY.run(r, { payer: phone, what: lk.title, okText: 'La Cadie has received it. It is kept in the wallet for ' + fmtPhone(phone) + '.', done: () => { root.querySelector('.body').innerHTML = `<div class="center"><div class="okmark">${ic('check')}</div><h3>Thank you</h3><p class="muted">Paid ${M(r.amount)}. Get the La Cadie app to see your wallet, card and bookings.</p><a class="btn primary wide" href="/join">Get the La Cadie app</a></div>`; } });
      } catch (e) { $('#yErr').textContent = e.message; }
    };
  }
})();
