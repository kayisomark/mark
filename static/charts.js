/* Small SVG chart kit for La Cadie Sports - no internet needed. Colours come from CSS tokens. */
(function () {
  'use strict';
  const C = (window.Charts = {});
  const NS = 'http://www.w3.org/2000/svg';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const short = (n) => (window.LC ? LC.short(n) : String(n));
  let tip;
  function tooltip() {
    if (tip) return tip;
    tip = document.createElement('div'); tip.className = 'ch-tip'; tip.hidden = true; document.body.appendChild(tip); return tip;
  }
  C.show = (ev, html) => { const t = tooltip(); t.innerHTML = html; t.hidden = false; const x = ev.clientX, y = ev.clientY; const w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.min(window.innerWidth - w - 8, Math.max(8, x - w / 2)) + 'px'; t.style.top = (y - h - 14 < 8 ? y + 18 : y - h - 14) + 'px'; };
  C.hide = () => { if (tip) tip.hidden = true; };
  function bindTips(el) {
    el.querySelectorAll('[data-tip]').forEach((n) => {
      n.addEventListener('pointermove', (e) => C.show(e, n.getAttribute('data-tip')));
      n.addEventListener('pointerleave', C.hide);
    });
  }
  const niceMax = (v) => { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
  const width = (el) => Math.max(260, el.clientWidth || 600);

  /* Donut: items [{label, value, color}] */
  C.donut = (el, items, center) => {
    const tot = items.reduce((a, x) => a + x.value, 0) || 1; const R = 80, r = 54, S = 200; let a0 = -Math.PI / 2; let svg = '';
    const live = items.filter((x) => x.value > 0);
    live.forEach((x) => {
      const ang = (x.value / tot) * Math.PI * 2; const gap = live.length > 1 ? 0.02 : 0; const a1 = a0 + ang;
      const s = a0 + gap / 2, e = a1 - gap / 2; const big = e - s > Math.PI ? 1 : 0;
      const p = (rad, ang2) => [S / 2 + rad * Math.cos(ang2), S / 2 + rad * Math.sin(ang2)];
      let d;
      if (live.length === 1) d = `M${S / 2} ${S / 2 - R}A${R} ${R} 0 1 1 ${S / 2 - 0.01} ${S / 2 - R}L${S / 2 - 0.01} ${S / 2 - r}A${r} ${r} 0 1 0 ${S / 2} ${S / 2 - r}Z`;
      else { const [x1, y1] = p(R, s), [x2, y2] = p(R, e), [x3, y3] = p(r, e), [x4, y4] = p(r, s); d = `M${x1} ${y1}A${R} ${R} 0 ${big} 1 ${x2} ${y2}L${x3} ${y3}A${r} ${r} 0 ${big} 0 ${x4} ${y4}Z`; }
      svg += `<path d="${d}" fill="${x.color}" data-tip="<b>${esc(x.label)}</b><br>${esc(window.LC ? LC.money(x.value) : x.value)} · ${Math.round((x.value / tot) * 100)}%"/>`;
      a0 = a1;
    });
    if (!live.length) svg = `<circle cx="100" cy="100" r="67" fill="none" style="stroke:var(--grid)" stroke-width="26"/>`;
    el.innerHTML = `<svg viewBox="0 0 ${S} ${S}" class="donut" role="img" aria-label="${esc(center && center.label)}">${svg}<text x="100" y="98" text-anchor="middle" class="d-big">${esc(center ? center.value : '')}</text><text x="100" y="120" text-anchor="middle" class="d-sm">${esc(center ? center.label : '')}</text></svg>`;
    bindTips(el);
  };

  /* Vertical bars, stacked by series. o = {labels, series:[{name,color,values}], fmt, height, every} */
  C.bars = (el, o) => {
    const W = width(el), H = o.height || 230, L = 46, B = 26, T = 10, Rr = 8; const n = o.labels.length;
    const tot = o.labels.map((_, i) => o.series.reduce((a, s) => a + (s.values[i] || 0), 0));
    const mx = niceMax(Math.max(...tot, 0)); const iw = W - L - Rr, ih = H - T - B; const bw = Math.max(2, Math.min(34, (iw / n) * 0.62)); const step = iw / n;
    let g = '';
    for (let k = 0; k <= 4; k++) { const v = (mx / 4) * k; const y = T + ih - (v / mx) * ih; g += `<line x1="${L}" x2="${W - Rr}" y1="${y}" y2="${y}" class="grid"/><text x="${L - 8}" y="${y + 4}" text-anchor="end" class="ax">${short(v)}</text>`; }
    const every = o.every || Math.ceil(n / Math.floor(iw / 46));
    o.labels.forEach((lb, i) => {
      const x = L + step * i + (step - bw) / 2; let y0 = T + ih; const parts = [];
      o.series.forEach((s, si) => {
        const v = s.values[i] || 0; if (!v) return; const h = (v / mx) * ih; const y = y0 - h; const top = o.series.slice(si + 1).every((s2) => !(s2.values[i] || 0));
        const rr = top ? Math.min(4, bw / 2, h) : 0;
        const d = rr ? `M${x} ${y0}V${y + rr}Q${x} ${y} ${x + rr} ${y}H${x + bw - rr}Q${x + bw} ${y} ${x + bw} ${y + rr}V${y0}Z` : `M${x} ${y0}V${y}H${x + bw}V${y0}Z`;
        parts.push(`<path d="${d}" style="fill:${s.color}"/>`); if (o.series.length > 1) parts.push(`<line x1="${x}" x2="${x + bw}" y1="${y}" y2="${y}" stroke="var(--surface)" stroke-width="2"/>`);
        y0 = y;
      });
      const tipH = `<b>${esc(o.tipLabels ? o.tipLabels[i] : lb)}</b>` + o.series.map((s) => `<br><i style="background:${s.color}"></i>${esc(s.name)}: ${esc((o.fmt || short)(s.values[i] || 0))}`).join('') + (o.series.length > 1 ? `<br><b>Total ${esc((o.fmt || short)(tot[i]))}</b>` : '');
      g += `<g data-tip="${esc(tipH)}"><rect x="${L + step * i}" y="${T}" width="${step}" height="${ih}" fill="transparent"/>${parts.join('')}</g>`;
      if (i % every === 0) g += `<text x="${L + step * i + step / 2}" y="${H - 8}" text-anchor="middle" class="ax">${esc(lb)}</text>`;
    });
    g += `<line x1="${L}" x2="${W - Rr}" y1="${T + ih}" y2="${T + ih}" class="axis"/>`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img">${g}</svg>`; bindTips(el);
  };

  /* Horizontal bars. items [{label, value, color, sub}] */
  C.hbars = (el, items, o) => {
    o = o || {}; const mx = Math.max(...items.map((x) => x.value), 1);
    el.innerHTML = '<div class="hb">' + items.map((x) => `<div class="hb-row" data-tip="<b>${esc(x.label)}</b><br>${esc((o.fmt || short)(x.value))}${x.sub ? '<br>' + esc(x.sub) : ''}"><div class="hb-l">${esc(x.label)}</div><div class="hb-t"><span style="width:${Math.max(1.5, (x.value / mx) * 100)}%;background:${x.color || 'var(--series)'}"></span></div><div class="hb-v">${esc((o.fmt || short)(x.value))}${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</div></div>`).join('') + '</div>';
    bindTips(el);
  };

  /* Area / line. o = {labels, series:[{name,color,values}], height} */
  C.area = (el, o) => {
    const W = width(el), H = o.height || 200, L = 46, B = 24, T = 12, Rr = 10; const n = o.labels.length;
    const mx = niceMax(Math.max(1, ...o.series.flatMap((s) => s.values))); const iw = W - L - Rr, ih = H - T - B;
    const X = (i) => L + (n === 1 ? iw / 2 : (i / (n - 1)) * iw); const Y = (v) => T + ih - (v / mx) * ih;
    let g = '';
    for (let k = 0; k <= 4; k++) { const v = (mx / 4) * k; g += `<line x1="${L}" x2="${W - Rr}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" class="ax">${short(v)}</text>`; }
    o.series.forEach((s, si) => {
      const pts = s.values.map((v, i) => [X(i), Y(v)]); const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
      if (si === 0 && o.fill !== false) g += `<path d="${line}L${X(n - 1)} ${T + ih}L${X(0)} ${T + ih}Z" fill="${s.color}" opacity=".12"/>`;
      g += `<path d="${line}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="5 4"' : ''}/>`;
      const last = pts[pts.length - 1]; if (last) g += `<circle cx="${last[0]}" cy="${last[1]}" r="4" style="fill:${s.color};stroke:var(--surface)" stroke-width="2"/>`;
    });
    const every = Math.ceil(n / Math.floor(iw / 52));
    o.labels.forEach((lb, i) => { if (i % every === 0) g += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle" class="ax">${esc(lb)}</text>`; });
    const colw = iw / Math.max(1, n - 1);
    o.labels.forEach((lb, i) => { const tipH = `<b>${esc(o.tipLabels ? o.tipLabels[i] : lb)}</b>` + o.series.map((s) => `<br><i style="background:${s.color}"></i>${esc(s.name)}: ${esc((o.fmt || short)(s.values[i]))}`).join(''); g += `<rect x="${X(i) - colw / 2}" y="${T}" width="${colw}" height="${ih}" fill="transparent" data-tip="${esc(tipH)}" class="hov"/>`; });
    g += `<line x1="${L}" x2="${W - Rr}" y1="${T + ih}" y2="${T + ih}" class="axis"/>`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img">${g}</svg>`; bindTips(el);
  };

  /* Heatmap: rows (labels), cols (labels), vals[r][c] */
  C.heat = (el, o) => {
    const mx = Math.max(1, ...o.vals.flat());
    let h = `<div class="heat" style="grid-template-columns:44px repeat(${o.cols.length},minmax(0,1fr))"><div></div>` + o.cols.map((c, i) => `<div class="heat-c">${i % (o.every || 2) === 0 ? esc(c) : ''}</div>`).join('');
    o.rows.forEach((r, ri) => {
      h += `<div class="heat-r">${esc(r)}</div>` + o.cols.map((c, ci) => { const v = o.vals[ri][ci] || 0; const a = v ? 0.12 + 0.88 * (v / mx) : 0; return `<div class="heat-x" style="--a:${a.toFixed(3)}" data-tip="<b>${esc(r)} ${esc(c)}</b><br>${v} ${esc(o.unit || '')}"></div>`; }).join('');
    });
    el.innerHTML = h + '</div>'; bindTips(el);
  };

  /* Profit bridge: steps [{label, value, kind:'total'|'minus'}] */
  C.bridge = (el, steps) => {
    const W = width(el), H = 220, L = 10, B = 44, T = 22, Rr = 10; const n = steps.length; const iw = W - L - Rr, ih = H - T - B;
    const mx = niceMax(Math.max(...steps.map((s) => Math.abs(s.value)), 1)); const step = iw / n; const bw = Math.min(90, step * 0.6);
    let run = 0; let g = ''; const Y = (v) => T + ih - (Math.max(0, v) / mx) * ih;
    steps.forEach((s, i) => {
      let a, b; if (s.kind === 'total') { a = 0; b = s.value; run = s.value; } else { a = run - s.value; b = run; run = a; }
      const x = L + step * i + (step - bw) / 2; const y1 = Y(Math.max(a, b)), y2 = Y(Math.min(a, b)); const h = Math.max(2, y2 - y1);
      const col = s.kind === 'total' ? (s.value >= 0 ? 'var(--good)' : 'var(--bad)') : s.color || 'var(--minus)';
      g += `<rect x="${x}" y="${y1}" width="${bw}" height="${h}" rx="4" style="fill:${col}" data-tip="<b>${esc(s.label)}</b><br>${esc(LC.money(s.value))}"/>`;
      g += `<text x="${x + bw / 2}" y="${y1 - 6}" text-anchor="middle" class="val">${s.kind === 'total' || !s.value ? '' : '−'}${short(s.value)}</text>`;
      g += `<text x="${x + bw / 2}" y="${H - 24}" text-anchor="middle" class="ax">${esc(s.label)}</text>`;
      if (s.pct != null) g += `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" class="ax2">${esc(s.pct)}</text>`;
      if (i < n - 1) { const yy = Y(run); g += `<line x1="${x + bw}" x2="${x + step}" y1="${yy}" y2="${yy}" class="conn"/>`; }
    });
    g += `<line x1="${L}" x2="${W - Rr}" y1="${T + ih}" y2="${T + ih}" class="axis"/>`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img">${g}</svg>`; bindTips(el);
  };

  C.spark = (values, color) => {
    const W = 120, H = 34; const mx = Math.max(1, ...values); const n = values.length;
    const pts = values.map((v, i) => [(n === 1 ? W / 2 : (i / (n - 1)) * (W - 6)) + 3, H - 4 - (v / mx) * (H - 8)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
    const l = pts[pts.length - 1] || [0, 0];
    return `<svg viewBox="0 0 ${W} ${H}" class="spark" aria-hidden="true"><path d="${d}L${l[0]} ${H}L3 ${H}Z" fill="${color}" opacity=".14"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/><circle cx="${l[0]}" cy="${l[1]}" r="3" fill="${color}"/></svg>`;
  };

  C.ring = (pct, color, size, label) => {
    size = size || 64; const r = size / 2 - 6; const c = 2 * Math.PI * r; const p = Math.max(0, Math.min(1, pct));
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" class="ring"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" style="stroke:var(--grid)" stroke-width="7"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" class="ring-t">${esc(label != null ? label : Math.round(p * 100) + '%')}</text></svg>`;
  };
})();
