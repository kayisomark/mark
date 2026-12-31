/* La Cadie Sports - membership and daily cards (v3.3).
   Every customer has a card number (LC-1001 …). The card is drawn as a picture in the browser, so it can be
   saved, shown at the gate or sent to the customer on WhatsApp. Members get a MEMBERSHIP CARD, teams a TEAM CARD
   and walk-ins a DAILY CARD. */
(function () {
  'use strict';
  const COL = { aerobics: '#257de0', basketball: '#f47230', turf: '#00b894', venue: '#6a4ce2' };
  const SHORT = { aerobics: 'Aerobics', basketball: 'Basketball', turf: 'Football Turf', venue: 'Events & Venue' };
  const imgs = {};
  const img = (src) => imgs[src] || (imgs[src] = new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }));
  async function fonts() { try { if (document.fonts) await Promise.all(['800 120px Poppins', '700 40px Poppins', '600 26px Poppins', '400 22px Poppins'].map((f) => document.fonts.load(f))); } catch (e) { /* system font then */ } }
  const F = (w, px) => w + ' ' + px + 'px Poppins, "Segoe UI", Arial, sans-serif';

  /* What goes on someone's card. */
  function info(c, data) {
    const D = data || LC.data || {};
    const ms = (D.memberships || []).filter((m) => m.cust_id === c.id && m.status !== 'void');
    const live = ms.filter((m) => LC.memberLive(m)).sort((a, b) => (a.to < b.to ? 1 : -1));
    const fac = {}; (D.sales || []).forEach((s) => { if (s.cust_id === c.id && s.status !== 'void' && COL[s.fac]) fac[s.fac] = 1; }); ms.forEach((m) => (fac[m.fac] = 1));
    (D.invoices || []).forEach((i) => { if (i.cust_id === c.id && i.status !== 'void' && COL[i.fac]) fac[i.fac] = 1; });
    const team = c.ctype && c.ctype !== 'individual';
    const hasInv = (D.invoices || []).some((i) => i.cust_id === c.id && i.status !== 'void');
    const type = live.length || hasInv ? (team ? 'team' : 'member') : 'daily';
    const m = live[0] || null;
    return {
      id: c.id, no: LC.cardNo(c) || 'LC-····', cno: c.cno, name: c.name || '', phone: c.phone || '', ctype: c.ctype || 'individual', heads: c.heads || 1,
      type, title: type === 'team' ? 'TEAM MEMBERSHIP CARD' : type === 'member' ? 'MEMBERSHIP CARD' : 'DAILY CARD',
      facs: LC.FACS.filter((f) => fac[f]), member: m ? { fac: m.fac, label: m.label, from: m.from, to: m.to, left: LC.memberLeft(m) } : null,
      since: (c.ts || '').slice(0, 7) || LC.month(new Date()),
    };
  }
  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  const fit = (ctx, text, maxW, w, px, min) => { let s = px; ctx.font = F(w, s); while (s > (min || 20) && ctx.measureText(text).width > maxW) { s -= 2; ctx.font = F(w, s); } if (ctx.measureText(text).width > maxW) { let t = text; while (t.length > 3 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1); return t + '…'; } return text; };
  const longDate = (d) => LC.parse(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  async function draw(I) {
    await fonts();
    const W = 1012, H = 638; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
    const theme = I.type === 'daily' ? ['#1f5e58', '#2d7a73', '#0f3f3b'] : I.type === 'team' ? ['#0b1f4b', '#0d4a43', '#082036'] : ['#0b1f4b', '#15336f', '#071533'];
    rr(ctx, 0, 0, W, H, 40); ctx.save(); ctx.clip();
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, theme[0]); g.addColorStop(0.6, theme[1]); g.addColorStop(1, theme[2]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // soft light and rings like the La Cadie emblem
    const rg = ctx.createRadialGradient(W * 0.82, H * 0.18, 10, W * 0.82, H * 0.18, 420); rg.addColorStop(0, 'rgba(201,226,74,.28)'); rg.addColorStop(1, 'rgba(201,226,74,0)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.07)'; [260, 330, 400].forEach((r) => { ctx.beginPath(); ctx.arc(W * 0.86, H * 0.62, r, 0, Math.PI * 2); ctx.stroke(); });
    const emb = await img('img/emblem.png'); if (emb) { ctx.globalAlpha = 0.1; ctx.drawImage(emb, W - 470, H - 500, 520, 520); ctx.globalAlpha = 1; }
    // facility colour stripes along the bottom edge
    const fs = I.facs.length ? I.facs : ['turf', 'basketball', 'aerobics'];
    const sw = W / fs.length; fs.forEach((f, i) => { ctx.fillStyle = COL[f]; ctx.fillRect(i * sw, H - 14, sw + 1, 14); });
    // logo and card type
    const logo = await img('img/logo-white.png'); if (logo) ctx.drawImage(logo, 50, 42, 300, 300 * logo.height / logo.width);
    ctx.font = F(700, 22); const tw = ctx.measureText(I.title).width + 44; rr(ctx, W - 50 - tw, 52, tw, 46, 23); ctx.fillStyle = I.type === 'daily' ? '#ffffff' : '#c9e24a'; ctx.fill();
    ctx.fillStyle = '#0b1f4b'; ctx.textBaseline = 'middle'; ctx.fillText(I.title, W - 50 - tw + 22, 76);
    // the number, big
    ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#c9e24a'; ctx.font = F(600, 22); try { ctx.letterSpacing = '6px'; } catch (e) { }
    ctx.fillText(I.type === 'daily' ? 'CARD NUMBER' : 'MEMBER NUMBER', 54, 214); try { ctx.letterSpacing = '4px'; } catch (e) { }
    ctx.fillStyle = '#ffffff'; ctx.font = F(800, 124); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; ctx.fillText(I.no, 46, 334); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    try { ctx.letterSpacing = '0px'; } catch (e) { }
    // name
    ctx.fillStyle = '#ffffff'; const nm = fit(ctx, I.name, 600, 700, 50, 26); ctx.fillText(nm, 54, 404);
    ctx.font = F(400, 21); ctx.fillStyle = 'rgba(255,255,255,.78)';
    const sub = [I.ctype !== 'individual' ? (LC.CTYPES[I.ctype] || '') + (I.heads > 1 ? ' · ' + I.heads + ' people' : '') : '', I.phone].filter(Boolean).join('  ·  ');
    if (sub) ctx.fillText(sub, 56, 440);
    // facility chips
    let x = 54; const cy = 462; ctx.font = F(600, 21); ctx.textBaseline = 'middle';
    (I.facs.length ? I.facs : []).forEach((f) => { const t = SHORT[f]; const w = ctx.measureText(t).width + 40; rr(ctx, x, cy, w, 40, 20); ctx.fillStyle = COL[f]; ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 17, cy + 20, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillText(t, x + 28, cy + 21); x += w + 10; });
    if (!I.facs.length) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText('Football Turf · Basketball · Aerobics', 56, cy + 20); }
    // validity
    ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#c9e24a'; ctx.font = F(600, 17); try { ctx.letterSpacing = '3px'; } catch (e) { }
    ctx.fillText(I.member ? 'VALID' : I.type === 'team' ? 'TEAM SINCE' : 'PAY PER VISIT · SINCE', 56, 542); try { ctx.letterSpacing = '0px'; } catch (e) { }
    ctx.fillStyle = '#ffffff'; ctx.font = F(700, 27);
    ctx.fillText(I.member ? longDate(I.member.from) + '  –  ' + longDate(I.member.to) : LC.monthName(I.since), 56, 578);
    // QR with the card number (the attendant can also type the number to find the person)
    const qs = 168, qx = W - 50 - qs, qy = H - 50 - qs - 6; rr(ctx, qx, qy, qs, qs, 18); ctx.fillStyle = '#ffffff'; ctx.fill();
    try { const q = LCQR.matrix('LA CADIE ' + I.no + ' ' + I.name); const pad = 12, cell = (qs - pad * 2) / q.n; ctx.fillStyle = '#0b1f4b'; for (let r = 0; r < q.n; r++) for (let c2 = 0; c2 < q.n; c2++) if (q.dark(r, c2)) ctx.fillRect(qx + pad + c2 * cell, qy + pad + r * cell, Math.ceil(cell), Math.ceil(cell)); } catch (e) { /* no QR module */ }
    ctx.font = F(400, 15); ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.fillText('Excite your senses naturally · Kitende – Makandwa · show this number at the till', 56, 610);
    ctx.restore();
    return cv;
  }
  const blob = async (I) => { const cv = await draw(I); return new Promise((res) => cv.toBlob((b) => res(b), 'image/png')); };
  const dataURL = async (I) => (await draw(I)).toDataURL('image/png');
  const fileName = (I) => 'LaCadie-card-' + I.no + '-' + String(I.name).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.png';
  function text(I) {
    const first = String(I.name).split(' ')[0];
    const L = ['*LA CADIE SPORTS & LEISURE PARK*', 'Hello ' + first + ', welcome to La Cadie!', '', '*Your ' + I.title.toLowerCase().replace(/^\w/, (x) => x.toUpperCase()) + ': ' + I.no + '*'];
    if (I.member) L.push(I.member.label + (I.member.left != null ? ' · ' + I.member.left + ' sessions left' : ''), 'Valid ' + LC.niceDate(I.member.from) + ' – ' + LC.niceDate(I.member.to));
    if (I.facs.length) L.push('For: ' + I.facs.map((f) => LC.FAC[f].name).join(', '));
    L.push('', 'Show this card or tell us your number ' + I.no + ' each time you come.', 'Excite your senses naturally · Kitende – Makandwa');
    return L.join('\n');
  }
  const canShare = (f) => { try { return !!(navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { return false; } };
  /* Send the card: on a phone the share sheet opens (choose WhatsApp, then the person); on a computer the picture is
     saved and WhatsApp opens the person's chat with the message, so you attach the picture there. */
  async function share(I) {
    const b = await blob(I); const f = new File([b], fileName(I), { type: 'image/png' }); const t = text(I);
    if (canShare(f)) { await navigator.share({ files: [f], text: t, title: 'La Cadie card ' + I.no }); return 'shared'; }
    download(b, fileName(I));
    const p = LC.wa(I.phone); window.open(p ? 'https://wa.me/' + p + '?text=' + encodeURIComponent(t) : 'https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
    return 'downloaded';
  }
  function download(b, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  async function save(I) { download(await blob(I), fileName(I)); }
  window.LCCARD = { info, draw, blob, dataURL, share, save, text, fileName, COL };
})();
