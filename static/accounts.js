/* La Cadie Sports - accounts: chart of accounts, expense categories, ledger and balances (v3).
   Expense categories and account-expense types come from "Sports facilities comprehensive expense list to be included in the journals".
   Types marked for the Facility Manager (the till attendant) are the only ones shown on the till. */
(function () {
  'use strict';
  const LC = window.LC;
  const BS = [
    { code: '0000', total: '1080', name: 'Cash and Bank', type: 'asset', accounts: [{ code: '1000', name: 'Cash on Hand' }, { code: '1010', name: 'Mobile Money (MTN & Airtel)' }, { code: '1015', name: 'Bank - Stanbic Bank (LaCadie Sports and Leisure Park)' }, { code: '1016', name: 'Operational Cash (Petty Cash)' }, { code: '1020', name: "Owner's Equity Fund (owner's investment money)" }] },
    { code: '1090', total: '1280', name: 'Receivables', type: 'asset', accounts: [{ code: '1100', name: 'Accounts Receivable' }, { code: '1200', name: 'Prepaid Expenses' }] },
    { code: '1490', total: '1600', name: 'Fixed Assets', type: 'asset', accounts: [{ code: '1500', name: 'Vehicles' }, { code: '1510', name: 'Office Equipment' }, { code: '1520', name: 'Furniture and Fittings' }, { code: '1525', name: 'Land and Buildings' }, { code: '1530', name: 'Sports Equipment' }, { code: '1590', name: 'Accumulated Depreciation' }] },
    { code: '1990', total: '2390', name: 'Liabilities', type: 'liability', accounts: [{ code: '2000', name: 'Accounts Payable' }, { code: '2050', name: 'Goods Received Not Invoiced' }, { code: '2100', name: 'VAT Payable' }, { code: '2150', name: 'Client Wallets (money held for clients)' }, { code: '2200', name: 'Accrued Expenses' }, { code: '2300', name: 'Staff Loans Payable' }] },
    { code: '2399', total: '3299', name: 'Equity', type: 'equity', accounts: [{ code: '3000', name: "Owner's Capital" }, { code: '3100', name: 'Retained Earnings' }, { code: '3200', name: 'Opening Balance Equity' }] },
    { code: '3990', total: '4990', name: 'Incomes-Revenues', type: 'income', accounts: [{ code: '4000', name: 'Sales / Service Income' }, { code: '4100', name: 'Contract/Bid Income' }, { code: '4900', name: 'Other Income' }] },
  ];
  const EXP = [
 {
  "code": "5000",
  "total": "5090",
  "name": "Direct costs and Inventory",
  "type": "expense",
  "accounts": [
   {
    "code": "5010",
    "name": "Calculated service costs (cost prices)",
    "ex": "Worked out automatically from the cost price of each sale (Prices & staff). Not typed in.",
    "till": false,
    "auto": true
   },
   {
    "code": "5020",
    "name": "Fruits & Beverages consumed or sold-Stocked",
    "ex": "Fruits, Drinking Water, soft drinks, juices and other beverages sold to customers.",
    "till": true
   },
   {
    "code": "5030",
    "name": "Sports Accessories",
    "ex": "Balls for Football and Basketballs and Bibs and other assorted goods purchased",
    "till": true
   },
   {
    "code": "5060",
    "name": "Activity/Event contractors",
    "ex": "External coaches, referees, instructors, performers and session facilitators Allowance",
    "till": true
   },
   {
    "code": "5070",
    "name": "Activity/Event labour",
    "ex": "Casual staff hired for an identified booking, supported by attendance and payment records.",
    "till": true
   },
   {
    "code": "5080",
    "name": "Activity consumables",
    "ex": "Wristbands, ticket stock and low-value materials consumed in a paid activity.",
    "till": false
   }
  ]
 },
 {
  "code": "6000",
  "total": "6190",
  "name": "Staff and administration",
  "type": "expense",
  "accounts": [
   {
    "code": "6010",
    "name": "Gross salaries and wages",
    "ex": "Management, accounts, attendants, kitchen staff, cleaners, grounds staff and employed security staff; tag by department.",
    "till": false
   },
   {
    "code": "6020",
    "name": "Overtime and allowances",
    "ex": "Approved overtime, duty and shift allowances; link to attendance and payroll.",
    "till": false
   },
   {
    "code": "6030",
    "name": "Bonuses and commissions",
    "ex": "Approved incentives and sales commissions; retain calculation and approval.",
    "till": false
   },
   {
    "code": "6040",
    "name": "Employer contributions",
    "ex": "Employer pension or social-security contributions and other employer payroll costs.",
    "till": false
   },
   {
    "code": "6050",
    "name": "Staff welfare",
    "ex": "Staff meals, drinking water, welfare and approved staff functions.",
    "till": false
   },
   {
    "code": "6060",
    "name": "Recruitment and training",
    "ex": "Recruitment, induction, customer care, first aid and activity-specific staff training.",
    "till": true
   },
   {
    "code": "6070",
    "name": "Uniforms and protective wear",
    "ex": "Uniforms, boots, gloves and protective clothing issued to staff.",
    "till": false
   },
   {
    "code": "6080",
    "name": "Staff medical benefits",
    "ex": "Approved medical costs and employee medical cover.",
    "till": false
   },
   {
    "code": "6110",
    "name": "Office supplies and stationery",
    "ex": "Printing Papers, toner, printing, photocopying, files, postage and courier services.",
    "till": true
   },
   {
    "code": "6120",
    "name": "Telephone and internet",
    "ex": "Business airtime, data, broadband and communication charges.",
    "till": false
   },
   {
    "code": "6130",
    "name": "Software and subscriptions",
    "ex": "Accounting, ticketing, booking, email, cloud storage and routine software subscriptions.",
    "till": false
   },
   {
    "code": "6140",
    "name": "Professional services",
    "ex": "Accounting, audit, legal advice, tax support and business consultancy.",
    "till": false
   },
   {
    "code": "6150",
    "name": "IT support and repairs",
    "ex": "Routine support for computers, networks, POS systems, CCTV and access control.",
    "till": false
   },
   {
    "code": "6160",
    "name": "Business subscriptions",
    "ex": "Approved memberships, and professional subscriptions.",
    "till": false
   }
  ]
 },
 {
  "code": "6200",
  "total": "6390",
  "name": "Facilities maintenance and park operations",
  "type": "expense",
  "accounts": [
   {
    "code": "6210",
    "name": "Premises service charges",
    "ex": "Local service charges for operating premises-Local Service Tax",
    "till": false
   },
   {
    "code": "6220",
    "name": "Electricity Bill",
    "ex": "Grid power and prepaid power consumed; allocate by meter where available.",
    "till": false
   },
   {
    "code": "6230",
    "name": "Water and sanitation",
    "ex": "Water supply, borehole operating costs, sewerage and septic services.",
    "till": false
   },
   {
    "code": "6240",
    "name": "Generator fuel and servicing",
    "ex": "Generator fuel, oil and servicing; keep run-hour and fuel logs.",
    "till": true
   },
   {
    "code": "6260",
    "name": "Cleaning and waste collection",
    "ex": "Toilet Papers, Liquid Soap, Bar soap, Handwash Soap, Moppers, cleaning Brushes, Sweeping brooms Detergents, washroom consumables, pest control and waste removal.",
    "till": true
   },
   {
    "code": "6270",
    "name": "Grounds and landscaping",
    "ex": "Flowers, mowing, pruning, irrigation repairs and external compound labour.",
    "till": false
   },
   {
    "code": "6280",
    "name": "Sports facility maintenance",
    "ex": "Court cleaning, line marking, turf care, net repairs and routine sports-equipment repairs.",
    "till": true
   },
   {
    "code": "6310",
    "name": "Building and furniture repairs",
    "ex": "Routine plumbing, electrical repairs, painting and furniture repairs.",
    "till": false
   },
   {
    "code": "6330",
    "name": "Safety and inspections",
    "ex": "Scheduled safety inspections, fire-equipment servicing, first-aid supplies and rescue-equipment upkeep.",
    "till": false
   },
   {
    "code": "6340",
    "name": "Contracted security",
    "ex": "Guard-company invoices, alarm monitoring and approved security services.",
    "till": false
   }
  ]
 },
 {
  "code": "6500",
  "total": "7090",
  "name": "Marketing, transport and other overheads",
  "type": "expense",
  "accounts": [
   {
    "code": "6510",
    "name": "Advertising and promotion",
    "ex": "Online adverts, radio, brochures, banners, photography, branding and launch promotions.",
    "till": false
   },
   {
    "code": "6520",
    "name": "Sales and customer relations",
    "ex": "Approved promotional events, school or corporate visits and customer meetings.",
    "till": false
   },
   {
    "code": "6530",
    "name": "Website and booking promotion",
    "ex": "Website hosting, domain renewals and marketing tools; avoid duplication with software.",
    "till": false
   },
   {
    "code": "6540",
    "name": "Entertainment subscriptions",
    "ex": "Business-use television, music and entertainment subscriptions.",
    "till": false
   },
   {
    "code": "6610",
    "name": "Vehicle fuel and parking",
    "ex": "Business transport fuel, parking and tolls, supported by trip details.",
    "till": false
   },
   {
    "code": "6620",
    "name": "Vehicle repairs and servicing",
    "ex": "Servicing, tyres and routine repairs for business vehicles and motorcycles.",
    "till": false
   },
   {
    "code": "6710",
    "name": "Insurance",
    "ex": "Public liability, property, fire, equipment and motor cover; spread prepaid premiums over the coverage period.",
    "till": false
   },
   {
    "code": "6720",
    "name": "Licenses and permits",
    "ex": "Applicable Trading License, PPDA Certificate, operating and regulatory licenses, renewals and filing fees.",
    "till": false
   },
   {
    "code": "6730",
    "name": "Bank and payment charges",
    "ex": "Bank fees, mobile-money fees, card charges and payment-gateway fees.",
    "till": false
   },
   {
    "code": "6740",
    "name": "Finance costs",
    "ex": "Loan and overdraft interest and financing fees reviewed by accounts; principal is separate.",
    "till": false
   },
   {
    "code": "6760",
    "name": "Approved donations",
    "ex": "Approved community support and donations; keep separate from advertising.",
    "till": false
   },
   {
    "code": "7010",
    "name": "Depreciation and amortization",
    "ex": "Periodic charges for assets in use; supported by the asset register.",
    "till": false
   },
   {
    "code": "7020",
    "name": "Income tax charge",
    "ex": "Accountant-reviewed income tax charge, presented separately from operating costs.",
    "till": false
   }
  ]
 }
];
  LC.DEFAULT_COA = BS.concat(EXP);
  LC.TYPE_NAMES = { asset: 'Asset', liability: 'Liability', equity: 'Equity', income: 'Income', expense: 'Expense' };
  LC.EQUITY_FUND = '1020';
  LC.coa = () => {
    const c = LC.data && LC.data.settings && LC.data.settings.coa; if (!(c && c.length)) return LC.DEFAULT_COA;
    // a chart saved before v3.3 does not have the owner's equity fund yet: add it to Cash and Bank
    if (!c.some((g) => (g.accounts || []).some((a) => a.code === LC.EQUITY_FUND))) { const g = c.find((x) => x.type === 'asset') || c[0]; (g.accounts = g.accounts || []).push({ code: LC.EQUITY_FUND, name: "Owner's Equity Fund (owner's investment money)" }); }
    // v3.5: money in the client app wallets is owed to the clients until they use it
    if (!c.some((g) => (g.accounts || []).some((a) => a.code === '2150'))) { const g = c.find((x) => x.type === 'liability'); if (g) (g.accounts = g.accounts || []).push({ code: '2150', name: 'Client Wallets (money held for clients)' }); }
    return c;
  };
  LC.allAccounts = () => { const out = []; LC.coa().forEach((g) => (g.accounts || []).forEach((a) => out.push(Object.assign({}, a, { group: g.code, groupName: g.name, type: g.type })))); return out; };
  LC.acct = (code) => LC.allAccounts().find((a) => a.code === String(code)) || null;
  LC.expenseGroups = () => LC.coa().filter((g) => g.type === 'expense');
  LC.expenseAccounts = () => LC.allAccounts().filter((a) => a.type === 'expense' && !a.auto && !a.off);
  LC.tillAccounts = () => LC.expenseAccounts().filter((a) => a.till);   // what the till attendant may choose
  LC.acctLabel = (code) => { const a = LC.acct(code); return a ? a.code + ' · ' + a.name : String(code || '?'); };
  // expenses saved before v3 had only a name: file them under the matching account
  LC.LEGACY = { 'Drinking water': '5020', 'Cleaning materials': '6260', 'Electricity (Yaka)': '6220', 'Fuel (generator / floodlights)': '6240', 'Instructor allowance': '5060', 'Staff wages': '6010', 'Sports equipment': '5030', 'Repairs & maintenance': '6310', 'Security': '6340', 'Transport': '6610', 'Airtime & data': '6120', 'Printing & stationery': '6110', 'Pitch marking paint': '6280' };
  LC.expAcct = (e) => e.acct || LC.LEGACY[e.item] || (LC.expenseAccounts().find((a) => a.name.toLowerCase() === String(e.item || '').toLowerCase()) || {}).code || '9999';
  LC.expGroup = (e) => { const a = LC.acct(LC.expAcct(e)); return a ? LC.coa().find((g) => g.code === a.group) : null; };
  LC.expGroupName = (e) => { const g = LC.expGroup(e); return g ? g.name : 'Not yet classified'; };
  LC.PAY_ACCT = { cash: '1000', momo: '1010', card: '1015', bank: '1015', wallet: '2150' };
  LC.PAID_FROM = ['1000', '1016', '1010', '1015', '1020', '2000'];

  /* Every money movement as ledger lines (double entry):
     sale        Dr cash/mobile money/bank   Cr 4000 Sales / Service Income
     cost price  Dr 5010 Calculated service costs   Cr 2200 Accrued Expenses
     expense     Dr its expense account      Cr where it was paid from (cash on hand unless the accountant says otherwise)
     deposit     Dr 1015 Bank   Cr 1000 Cash on Hand (the attendant banked till cash)
     journal     the lines the accountant entered */
  LC.ledger = (data) => {
    data = data || LC.data; const L = [];
    (data.sales || []).filter((s) => s.status !== 'void').forEach((s) => {
      const memo = s.name + ' · ' + s.label; const cash = s.cash_acct || LC.PAY_ACCT[s.pay] || '1000';
      if (s.kind === 'balance' || s.kind === 'invoice') { // money for something sold earlier: it clears Accounts Receivable, it is not new income
        if (s.amount > 0) { L.push({ id: s.id, date: s.date, acct: cash, dr: s.amount, cr: 0, fac: s.fac, src: 'sale', ref: s.no, memo }); L.push({ id: s.id, date: s.date, acct: '1100', dr: 0, cr: s.amount, fac: s.fac, src: 'sale', ref: s.no, memo }); }
        return;
      }
      const due = s.due != null ? s.due : s.amount;
      if (due > 0) L.push({ id: s.id, date: s.date, acct: s.income_acct || '4000', dr: 0, cr: due, fac: s.fac, src: 'sale', ref: s.no, memo });
      if (s.amount > 0) L.push({ id: s.id, date: s.date, acct: cash, dr: s.amount, cr: 0, fac: s.fac, src: 'sale', ref: s.no, memo });
      if (due > (s.amount || 0)) L.push({ id: s.id, date: s.date, acct: '1100', dr: due - (s.amount || 0), cr: 0, fac: s.fac, src: 'sale', ref: s.no, memo: 'Balance owed · ' + memo });
      if (due < (s.amount || 0)) L.push({ id: s.id, date: s.date, acct: '2000', dr: 0, cr: (s.amount || 0) - due, fac: s.fac, src: 'sale', ref: s.no, memo: 'To refund · ' + memo });
      if (s.cost > 0) {
        L.push({ id: s.id, date: s.date, acct: '5010', dr: s.cost, cr: 0, fac: s.fac, src: 'cost', ref: s.no, memo: 'Cost price · ' + s.label });
        L.push({ id: s.id, date: s.date, acct: '2200', dr: 0, cr: s.cost, fac: s.fac, src: 'cost', ref: s.no, memo: 'Cost price · ' + s.label });
      }
    });
    LC.liveExp(data.expenses).forEach((e) => {
      const memo = (e.note ? e.note + ' · ' : '') + e.qty + ' × ' + LC.num(e.unit) + ' · ' + (e.by || '');
      L.push({ id: e.id, date: e.date, acct: LC.expAcct(e), dr: e.total, cr: 0, fac: e.fac, src: 'expense', ref: 'EXP', memo });
      L.push({ id: e.id, date: e.date, acct: e.paid_from || '1000', dr: 0, cr: e.total, fac: e.fac, src: 'expense', ref: 'EXP', memo: LC.acctLabel(LC.expAcct(e)) + (e.note ? ' · ' + e.note : '') });
    });
    (data.deposits || []).filter((d) => d.status !== 'void' && d.amount > 0).forEach((d) => {
      const memo = 'Banked by ' + (d.by || '') + (d.slip ? ' · slip ' + d.slip : '');
      L.push({ id: d.id, date: d.date, acct: '1015', dr: d.amount, cr: 0, fac: 'general', src: 'deposit', ref: d.slip || 'BANK', memo });
      L.push({ id: d.id, date: d.date, acct: '1000', dr: 0, cr: d.amount, fac: 'general', src: 'deposit', ref: d.slip || 'BANK', memo });
    });
    (data.invoices || []).filter((i) => i.status !== 'void').forEach((i) => { // an invoice is income on the day it is issued; the team owes it until paid
      const T = LC.invTotals(i, data.sales); if (!(T.total > 0)) return; const memo = i.name + ' · ' + (i.title || 'Invoice') + ' ' + i.from + ' to ' + i.to;
      L.push({ id: i.id, date: i.date, acct: '1100', dr: T.total, cr: 0, fac: i.fac, src: 'invoice', ref: i.no, memo });
      L.push({ id: i.id, date: i.date, acct: i.income_acct || '4000', dr: 0, cr: T.total, fac: i.fac, src: 'invoice', ref: i.no, memo });
    });
    (data.journals || []).filter((j) => j.status !== 'void').forEach((j) => (j.lines || []).forEach((l) => L.push({ id: j.id, date: j.date, acct: l.acct, dr: +l.dr || 0, cr: +l.cr || 0, fac: j.fac || 'general', src: 'journal', ref: j.no || 'JNL', memo: j.memo || '' })));
    return L;
  };
  /* ================= OWNER'S EQUITY (v3.3) =================
     The owner credits his own money into the Owner's Equity Fund (Dr 1020, Cr 3000 Owner's Capital) and spends it on the
     park: building works, equipment, or any expense (paid from 1020). The fund balance is what is left of his investment money. */
  LC.EQUITY_SPEND = [['1525', 'Building, land & construction (sand, cement, works)'], ['1530', 'Sports equipment (goals, stands, nets, lights)'], ['1520', 'Furniture and fittings'], ['1510', 'Office equipment (computer, phones, CCTV)'], ['1500', 'Vehicles'], ['1015', 'Moved into the business bank account']];
  LC.equity = (data) => {
    data = data || LC.data; const F = LC.EQUITY_FUND; const rows = [];
    (data.journals || []).filter((j) => j.status !== 'void').forEach((j) => (j.lines || []).forEach((l) => {
      if (l.acct !== F) return; const other = (j.lines || []).find((x) => x !== l && x.acct !== F) || {};
      rows.push({ date: j.date, ts: j.ts || '', id: j.id, src: 'journal', rec: j, details: j.memo || '', code: other.acct || '', cat: other.acct === '3000' ? "Owner's money in" : LC.acctLabel(other.acct), in: +l.dr || 0, out: +l.cr || 0, by: j.by || '', bud: j.bud || '', ref: j.ref || '', fac: j.fac || 'general' });
    }));
    LC.liveExp(data.expenses).filter((e) => e.paid_from === F).forEach((e) => rows.push({ date: e.date, ts: e.ts || '', id: e.id, src: 'expense', rec: e, details: e.note || e.item, code: LC.expAcct(e), cat: LC.acctLabel(LC.expAcct(e)), in: 0, out: e.total || 0, by: e.by || '', bud: e.bud || '', ref: e.ref || '', fac: e.fac || 'general' }));
    rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.ts < b.ts ? -1 : 1));
    let bal = 0; rows.forEach((r) => { bal += r.in - r.out; r.bal = bal; });
    let capital = 0; (data.journals || []).filter((j) => j.status !== 'void').forEach((j) => (j.lines || []).forEach((l) => { if (l.acct === '3000') capital += (+l.cr || 0) - (+l.dr || 0); }));
    const credited = LC.sum(rows, 'in'), spent = LC.sum(rows, 'out');
    const byCat = {}; rows.filter((r) => r.out).forEach((r) => { const k = r.code === '1015' ? 'Moved to the bank' : (LC.acct(r.code) || { name: r.cat }).name; byCat[k] = (byCat[k] || 0) + r.out; });
    const byBud = {}; rows.filter((r) => r.out).forEach((r) => { byBud[r.bud || ''] = (byBud[r.bud || ''] || 0) + r.out; });
    return { rows, credited, spent, balance: credited - spent, capital, byCat, byBud };
  };

  /* Balances for the Chart of Accounts: assets, liabilities and equity as at the end date;
     income and expenses for the period. Natural sign: assets and expenses debit, the rest credit. */
  LC.coaReport = (data, from, to, fac) => {
    from = from || '0000-00-00'; to = to || '9999-12-31';
    const lines = LC.ledger(data).filter((l) => !fac || fac === 'all' || l.fac === fac);
    const isPL = (t) => t === 'income' || t === 'expense';
    const groups = LC.coa().map((g) => {
      const rows = (g.accounts || []).map((a) => {
        const ls = lines.filter((l) => l.acct === a.code && l.date <= to && (!isPL(g.type) || l.date >= from));
        const dr = LC.sum(ls, 'dr'), cr = LC.sum(ls, 'cr'); const bal = g.type === 'asset' || g.type === 'expense' ? dr - cr : cr - dr;
        return { a, dr, cr, bal, n: ls.length, lines: ls };
      });
      return { g, rows, total: LC.sum(rows, 'bal') };
    });
    const known = {}; LC.allAccounts().forEach((a) => (known[a.code] = 1));
    const stray = lines.filter((l) => !known[l.acct] && l.date <= to && l.date >= from);
    if (stray.length) groups.push({ g: { code: '9990', total: '9999', name: 'Not yet classified', type: 'expense', accounts: [] }, rows: [{ a: { code: '9999', name: 'Expenses to classify (edit them to choose an account)' }, dr: LC.sum(stray, 'dr'), cr: LC.sum(stray, 'cr'), bal: LC.sum(stray, 'dr') - LC.sum(stray, 'cr'), n: stray.length, lines: stray }], total: LC.sum(stray, 'dr') - LC.sum(stray, 'cr') });
    const T = { asset: 0, liability: 0, equity: 0, income: 0, expense: 0 }; groups.forEach((x) => (T[x.g.type] += x.total));
    // profit not yet closed into retained earnings (all time up to the end date)
    const all = lines.filter((l) => l.date <= to); const pl = (t) => { const codes = {}; LC.coa().filter((g) => g.type === t).forEach((g) => g.accounts.forEach((a) => (codes[a.code] = 1))); return all.filter((l) => codes[l.acct] || (t === 'expense' && !known[l.acct])); };
    const unclosed = (LC.sum(pl('income'), 'cr') - LC.sum(pl('income'), 'dr')) - (LC.sum(pl('expense'), 'dr') - LC.sum(pl('expense'), 'cr'));
    T.profit = T.income - T.expense; T.unclosed = unclosed; T.check = Math.round(T.asset - (T.liability + T.equity + unclosed));
    return { groups, T, from, to, fac: fac || 'all' };
  };
})();
