(function () {
  var ui = CF.ui;
  var DAY = 86400000;
  var BOX_LONG = {
    G: 'Short-term transactions reported on Form 1099-DA, basis reported to the IRS',
    H: 'Short-term transactions reported on Form 1099-DA, basis not reported to the IRS',
    I: 'Short-term transactions not reported to you on Form 1099-DA',
    J: 'Long-term transactions reported on Form 1099-DA, basis reported to the IRS',
    K: 'Long-term transactions reported on Form 1099-DA, basis not reported to the IRS',
    L: 'Long-term transactions not reported to you on Form 1099-DA',
    C: 'Short-term transactions not reported to you on Form 1099-B',
    F: 'Long-term transactions not reported to you on Form 1099-B'
  };
  var BOX_ORDER = ['C', 'G', 'H', 'I', 'F', 'J', 'K', 'L'];

  if (CF.GLOSSARY && !CF.GLOSSARY['schedule-1']) CF.GLOSSARY['schedule-1'] = ['Schedule 1 (Form 1040), line 8v', 'Digital assets received as ordinary income not reported elsewhere. Each receipt is valued at fair market value when received, and that value becomes the cost basis of a new lot.'];

  function opts(title, group) { return { layout: 'app', auth: true, group: group || 'Reports', title: title }; }
  function money(v) { return CF.money(v); }
  function fmoney(v) { return CF.money(v, { paren: true }); }
  function fpm(v) {
    if (v == null || isNaN(v)) return '<span class="text-mute">—</span>';
    return '<span class="num ' + (v < 0 ? 'text-red-700' : 'text-slate-950') + '">' + CF.money(v, { paren: true }) + '</span>';
  }
  function pm(v) {
    if (v == null || isNaN(v)) return '<span class="text-mute">—</span>';
    return '<span class="num ' + (v < 0 ? 'text-red-700' : 'text-slate-950') + '">' + CF.money(v) + '</span>';
  }
  function acctName(id) { var a = CF.account(id); return a ? CF.esc(a.name) : 'External'; }
  function dShort(iso) { return iso === 'VARIOUS' ? 'Various' : CF.dateShort(iso); }
  function plural(n, w) { return CF.int(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function methodLabel(m) { return m === 'HIFO' ? 'HIFO (specific identification)' : m === 'LIFO' ? 'LIFO' : 'FIFO'; }
  function meName() { var m = CF.me(); return m ? m.firstName + ' ' + m.lastName : 'You'; }
  function canEdit() { return !CF.readOnly(); }
  function canExport() { return !CF.readOnly() || CF.workspace().access === 'VIEW_EXPORT'; }
  function locked() { return CF.plan().id === 'FREE'; }
  function logActivity(what) { CF.db.activity = CF.db.activity || []; CF.db.activity.unshift({ at: CF.NOW, who: meName(), what: what }); }

  function ctx() {
    var y = CF.year();
    var c = CF.tax.compute(y);
    var r = CF.tax.readiness(y);
    var filed = CF.db.filings[y] || null;
    var drift = filed ? CF.tax.drift(y) : null;
    return { y: y, c: c, r: r, filed: filed, drift: drift, el: CF.db.elections[y] || { method: 'FIFO', scope: 'WALLET' } };
  }

  function csvText(rows) { return rows.map(function (r) { return r.map(function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n'); }
  function saveFile(name, text, mime) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime || 'text/csv' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  function n2(v) { return v == null || isNaN(v) ? '' : (Math.round(v * 100) / 100).toFixed(2); }
  function hEsc(v) { return CF.esc(v == null ? '' : String(v)); }
  function htable(head, rows, numeric) { numeric = numeric || []; return '<table><thead><tr>' + head.map(function (h, i) { return '<th' + (numeric.indexOf(i) >= 0 ? ' class="n"' : '') + '>' + hEsc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td' + (numeric.indexOf(i) >= 0 ? ' class="n"' : '') + '>' + hEsc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; }
  function printDoc(title, body) {
    var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + hEsc(title) + '</title><style>body{font:12px/1.45 -apple-system,Segoe UI,Arial,sans-serif;color:#0f1b2d;margin:32px}h1{font-size:18px;margin:0 0 4px}h2{font-size:14px;margin:26px 0 6px;border-bottom:1px solid #cbd5e1;padding-bottom:4px}p.m{color:#64748b;margin:0 0 12px}table{border-collapse:collapse;width:100%;margin:6px 0 12px}th,td{border:1px solid #e2e8f0;padding:4px 6px;text-align:left;vertical-align:top}th{background:#f8fafc;font-weight:600}.n{text-align:right;font-variant-numeric:tabular-nums}.foot{margin-top:28px;color:#64748b;font-size:11px}@media print{body{margin:12mm}}</style></head><body>' + body + '<p class="foot">Prepared with CoinFetchr on ' + new Date().toLocaleString('en-US') + '. Lots follow FIFO unless a standing order recorded before the sale applied, tracked wallet by wallet. CoinFetchr provides reports, not tax advice.</p></body></html>';
    var w = null; try { w = window.open('', '_blank'); } catch (e) {}
    if (w && w.document) { w.document.write(html); w.document.close(); setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 400); return; }
    saveFile(title.replace(/[^A-Za-z0-9]+/g, '-') + '.html', html, 'text/html');
  }
  function schedD(y) {
    var c = CF.tax.compute(y), bb = c.byBox, prof = CF.db.taxProfile || {}, co = CF.tax.carryover(y);
    var o = { c: c, co: co };
    o.l1 = sumBoxes(bb, ['G']); o.l2 = sumBoxes(bb, ['H']); o.l3 = sumBoxes(bb, ['C', 'I']);
    o.oc = CF.tax.otherCap(y);
    o.l6 = -co.st; o.l7 = o.l1.gain + o.l2.gain + o.l3.gain + o.oc.st + o.l6;
    o.l8 = sumBoxes(bb, ['J']); o.l9 = sumBoxes(bb, ['K']); o.l10 = sumBoxes(bb, ['F', 'L']);
    o.l14 = -co.lt; o.l15 = o.l8.gain + o.l9.gain + o.l10.gain + o.oc.lt + o.l14; o.l16 = o.l7 + o.l15;
    o.limit = CF.tax.filingStatus(prof.filingStatus) === 'MARRIED_SEPARATE' ? 1500 : 3000; o.l21 = o.l16 < 0 ? Math.max(o.l16, -o.limit) : null;
    o.l18 = r2c(c.disposals.filter(function (d) { return d.collectible && d.term === 'LONG'; }).reduce(function (s0, d) { return s0 + d.gain; }, 0));
    return o;
  }
  function r2c(v) { return Math.round(v * 100) / 100; }
  function f8949Rows(c) { return c.disposals.slice().sort(function (a, b) { return (a.term + a.box + a.sold) < (b.term + b.box + b.sold) ? -1 : 1; }); }
  function docBody8949(y, c) {
    return ['SHORT', 'LONG'].map(function (term) {
      var ds = f8949Rows(c).filter(function (d) { return d.term === term; });
      if (!ds.length) return '';
      return '<h2>Form 8949 Part ' + (term === 'SHORT' ? 'I — Short-term' : 'II — Long-term') + '</h2>' + BOX_ORDER.filter(function (b) { return ds.some(function (d) { return d.box === b; }); }).map(function (b) {
        var list = ds.filter(function (d) { return d.box === b; });
        var tot = list.reduce(function (s0, d) { s0[0] += d.proceeds; s0[1] += d.basis; s0[2] += d.adjustment; s0[3] += d.gain; return s0; }, [0, 0, 0, 0]);
        return '<p class="m">Box ' + b + ' — ' + BOX_LONG[b] + '</p>' + htable(['(a) Description', '(b) Acquired', '(c) Sold', '(d) Proceeds', '(e) Cost basis', '(f) Code', '(g) Adjustment', '(h) Gain or (loss)'],
          list.map(function (d) { return [CF.num(d.qty, 8) + ' ' + d.asset + (d.collectible ? ' (collectible)' : ''), d.acquired === 'VARIOUS' ? 'Various' : CF.dateShort(d.acquired), CF.dateShort(d.sold), n2(d.proceeds), n2(d.basis), d.adjCode, d.adjustment ? n2(d.adjustment) : '', n2(d.gain)]; }).concat([['Totals', '', '', n2(tot[0]), n2(tot[1]), '', tot[2] ? n2(tot[2]) : '', n2(tot[3])]]), [3, 4, 6, 7]);
      }).join('');
    }).join('');
  }
  function docBodySchedD(y) {
    var o = schedD(y);
    var rows = [['1b', 'Box G totals', o.l1.proceeds, o.l1.basis, o.l1.adj, o.l1.gain], ['2', 'Box H totals', o.l2.proceeds, o.l2.basis, o.l2.adj, o.l2.gain], ['3', 'Box C / I totals', o.l3.proceeds, o.l3.basis, o.l3.adj, o.l3.gain], ['6', 'Short-term loss carryover', '', '', '', o.l6], ['7', 'Net short-term', '', '', '', o.l7],
      ['8b', 'Box J totals', o.l8.proceeds, o.l8.basis, o.l8.adj, o.l8.gain], ['9', 'Box K totals', o.l9.proceeds, o.l9.basis, o.l9.adj, o.l9.gain], ['10', 'Box F / L totals', o.l10.proceeds, o.l10.basis, o.l10.adj, o.l10.gain], ['14', 'Long-term loss carryover', '', '', '', o.l14], ['15', 'Net long-term', '', '', '', o.l15], ['16', 'Combine lines 7 and 15', '', '', '', o.l16]];
    if (o.l18) rows.push(['18', '28% rate gain (collectibles)', '', '', '', o.l18]);
    if (o.oc.entered) {
      rows.splice(rows.findIndex(function (r) { return r[0] === '3'; }) + 1, 0, ['—', 'Other short-term gains and losses entered by you (stocks, funds, K-1s)', '', '', '', o.oc.st]);
      rows.splice(rows.findIndex(function (r) { return r[0] === '10'; }) + 1, 0, ['—', 'Other long-term gains and losses entered by you (stocks, funds, K-1s, distributions)', '', '', '', o.oc.lt]);
    }
    if (o.l21 != null) rows.push(['21', 'Deductible capital loss', '', '', '', o.l21]);
    return '<h2>Schedule D (Form 1040) — ' + y + '</h2>' + (o.oc.entered ? '<p>Includes other capital gains and losses entered by the taxpayer: short-term ' + n2(o.oc.st) + ', long-term ' + n2(o.oc.lt) + '.</p>' : '<p><strong>Crypto portion only.</strong> Lines 7, 15, 16 and 21 and the carryover exclude non-crypto capital transactions, which are not entered in CoinFetchr.</p>') + htable(['Line', 'Description', '(d) Proceeds', '(e) Cost', '(g) Adjustments', '(h) Gain or (loss)'], rows.map(function (r) { return [r[0], r[1], r[2] === '' ? '' : n2(r[2]), r[3] === '' ? '' : n2(r[3]), r[4] === '' ? '' : n2(r[4]), n2(r[5])]; }), [2, 3, 4, 5]);
  }
  function docBodyMethod(y) {
    var el = CF.db.elections[y] || {}, acc = {};
    var ords = CF.tax.standingOrders().filter(function (o) { return o.effectiveFrom <= y + '-12-31T23:59:59Z'; });
    return '<h2>Lot identification statement — ' + y + '</h2><p>Default: FIFO. Specific identification applies only where lots were identified at or before the sale through the standing orders listed below. Scope: ' + (y < 2025 && CF.tax.universalBefore2025() ? 'universal (all wallets pooled)' : 'wallet by wallet (Rev. Proc. 2024-28)') + '. ' + (el.electedAt ? 'Reviewed ' + CF.date(el.electedAt) + '.' : '') + '</p>' +
      (ords.length ? htable(['Account', 'Lot order', 'Applies from', 'Recorded', 'Broker instruction'], ords.map(function (o) { return [o.accountId ? (CF.account(o.accountId) || {}).name || o.accountId : 'All accounts', CF.tax.orderLabel(o.method), CF.date(o.effectiveFrom) + (o.revokedAt ? ' to ' + CF.date(o.revokedAt) : ''), CF.date(o.recordedAt), o.brokerNotified ? 'Given' : 'Not given']; })) : '<p>No standing orders were in effect.</p>') +
      (CF.db.safeHarbor && CF.db.safeHarbor.confirmedAt ? '<p>Safe harbor allocation of unused basis as of January 1, 2025 recorded ' + CF.date(CF.db.safeHarbor.confirmedAt) + ' using the ' + (CF.db.safeHarbor.rule === 'HIGH_BASIS' ? 'highest basis first' : CF.db.safeHarbor.rule === 'LOW_BASIS' ? 'lowest basis first' : 'oldest lots first') + ' rule.</p>' : '');
  }
  function produce(key, fmt, y) {
    var c = CF.tax.compute(y), name = 'CoinFetchr-' + y + '-';
    if (key === 'form8949' && fmt === 'CSV') return saveFile(name + 'Form-8949.csv', csvText([['Part', 'Box', 'Description', 'Date acquired', 'Date sold', 'Proceeds', 'Cost basis', 'Code', 'Adjustment', 'Gain or loss', 'Account']].concat(f8949Rows(c).map(function (d) { return [d.term === 'SHORT' ? 'I' : 'II', d.box, CF.num(d.qty, 8) + ' ' + d.asset, d.acquired === 'VARIOUS' ? 'VARIOUS' : d.acquired.slice(0, 10), d.sold.slice(0, 10), n2(d.proceeds), n2(d.basis), d.adjCode, d.adjustment ? n2(d.adjustment) : '', n2(d.gain), (CF.account(d.accountId) || {}).name || '']; }))));
    if (key === 'form8949') return printDoc('Form 8949 ' + y, '<h1>Form 8949 — ' + y + '</h1><p class="m">' + hEsc((CF.db.taxProfile || {}).nameOnForms || '') + '</p>' + docBody8949(y, c));
    if (key === 'summary') return printDoc('Form 8949 summary statement ' + y, '<h1>Form 8949 summary statement — ' + y + '</h1><p class="m">Report these box totals on Schedule D lines 1b, 2, 3, 8b, 9 and 10 and attach the detailed statement. If you e-file, mail the statement with Form 8453.</p>' + htable(['Box', 'Description', 'Sales', 'Proceeds', 'Cost basis', 'Adjustments', 'Gain or (loss)'], BOX_ORDER.filter(function (b) { return c.byBox[b]; }).map(function (b) { var v = c.byBox[b]; return [b, CF.tax.BOXES[b], v.count, n2(v.proceeds), n2(v.basis), n2(v.adj), n2(v.gain)]; }), [2, 3, 4, 5, 6]) + docBody8949(y, c));
    if (key === 'scheduled') return printDoc('Schedule D ' + y, '<h1>Schedule D — ' + y + '</h1>' + docBodySchedD(y));
    if (key === 'method') return printDoc('Cost basis method statement ' + y, '<h1>Cost basis method statement</h1>' + docBodyMethod(y));
    if (key === 'income') return saveFile(name + 'Income.csv', csvText([['Date', 'Account', 'Type', 'Asset', 'Amount', 'Fair market value USD', 'Schedule']].concat(c.income.map(function (i) { var biz = ((CF.db.taxProfile || {}).businessIncome || {})[i.category]; return [i.tx.date.slice(0, 10), (CF.account(i.tx.accountId) || {}).name || '', CF.tax.INCOME[i.category] || i.category, i.tx.asset, i.tx.amount, n2(i.valueUsd), biz ? 'Schedule C' : 'Schedule 1 line 8v']; }))));
    if (key === 'lots') { var rows = [['Sale date', 'Asset', 'Account sold from', 'Lot acquired', 'Lot origin account', 'Quantity', 'Cost per unit', 'Basis', 'Term', 'Safe harbor lot', 'Gift lot', 'Inherited']]; c.disposals.forEach(function (d) { d.lots.forEach(function (l) { rows.push([d.sold.slice(0, 10), d.asset, (CF.account(d.accountId) || {}).name || '', (l.acquired || '').slice(0, 10), (CF.account(l.origin) || {}).name || '', l.qty, n2(l.unit), n2(l.qty * l.unit), d.term, l.safeHarbor ? 'yes' : '', l.gift ? 'yes' : '', l.inherited ? 'yes' : '']); }); }); return saveFile(name + 'Lot-audit-trail.csv', csvText(rows)); }
    if (key === 'recon') { var rr = [['Broker', 'Date sold', 'Asset', 'Quantity', 'Box', 'Proceeds on 1099-DA', 'Proceeds in CoinFetchr', 'Basis on 1099-DA', 'Basis in CoinFetchr', 'Status', 'Note']]; CF.tax.form1099(y).forEach(function (f) { f.rows.forEach(function (r) { rr.push([f.broker, r.sold.slice(0, 10), r.asset, r.qty, r.box, n2(r.brokerProceeds), n2(r.ourProceeds), n2(r.brokerBasis), n2(r.ourBasis), r.status, r.reason || '']); }); }); return saveFile(name + '1099-DA-reconciliation.csv', csvText(rr)); }
    if (key === 'ledger') return saveFile(name + 'Transactions.csv', csvText([['Date', 'Account', 'Type', 'Category', 'Direction', 'Asset', 'Amount', 'Value USD', 'Fee USD', 'Fee asset', 'Fee amount', 'Note', 'Hash']].concat(CF.tax.effectiveAll().filter(function (t) { return t.date.slice(0, 4) === String(y); }).map(function (t) { return [t.date, (CF.account(t.accountId) || {}).name || '', t.type, t.category, t.direction, t.asset, t.amount, n2(t.valueUsd), n2(t.feeUsd), t.feeAsset || '', t.feeAmount || '', t.note || '', t.hash || '']; }))));
    if (key === 'donations') return saveFile(name + 'Donations-and-gifts.csv', csvText([['Type', 'Date', 'Recipient', 'Asset', 'Quantity', 'Fair market value', 'Cost basis', 'Acquired', 'Holding', 'Deduction', 'Form']].concat(c.donations.map(function (d) { return ['Donation', d.date.slice(0, 10), d.recipient, d.asset, d.qty, n2(d.fmv), n2(d.basis), (d.acquired || '').slice(0, 10), d.term, n2(d.deduction), d.appraisal ? 'Form 8283 Section B (appraisal required)' : 'Form 8283 Section A']; })).concat(c.giftsSent.map(function (d) { return ['Gift', d.date.slice(0, 10), d.recipient, d.asset, d.qty, n2(d.fmv), n2(d.basis), (d.acquired || '').slice(0, 10), d.term, '', d.form709 ? 'Form 709 required' : 'Under annual exclusion']; }))));
    if (key === 'holdings') { var at = y >= 2026 ? CF.NOW : y + '-12-31T23:59:00Z'; return saveFile(name + 'Year-end-holdings.csv', csvText([['As of', 'Account', 'Asset', 'Quantity', 'Price USD', 'Value USD', 'Cost basis USD']].concat(CF.tax.holdingsAt(at).map(function (h) { return [at.slice(0, 10), (CF.account(h.accountId) || {}).name || h.accountId, h.asset, h.qty, n2(h.price), n2(h.value), n2(h.basis)]; })))); }
    if (key === 'foreign') { var fa = CF.tax.foreignAccounts(y); return saveFile(name + 'Foreign-accounts.csv', csvText([['Account', 'Location', 'Maximum value USD', 'Year-end value USD']].concat(fa.accounts.map(function (a) { return [a.name, a.location, n2(a.max), n2(a.yearEnd)]; })).concat([['All foreign accounts (aggregate maximum)', '', n2(fa.aggregateMax), '']]))); }
    if (key === 'amended') { var dr = CF.tax.drift(y); return saveFile(name + 'Amended-8949-differences.csv', csvText([['Change', 'Asset', 'Date sold', 'Filed proceeds', 'Filed basis', 'Filed gain', 'Revised proceeds', 'Revised basis', 'Revised gain', 'Difference']].concat((dr ? dr.lines : []).map(function (l) { var b = l.before || {}, a = l.after || {}; return [l.change, l.asset, l.sold.slice(0, 10), n2(b.proceeds), n2(b.basis), n2(b.gain), n2(a.proceeds), n2(a.basis), n2(a.gain), n2((a.gain || 0) - (b.gain || 0))]; })))); }
    if (key === 'package' || key === 'diff') {
      var est = CF.tax.estimate(c.totals, y), da = CF.tax.digitalAssetAnswer(y);
      var body = '<h1>' + (key === 'diff' ? 'Difference report' : 'CPA package') + ' — tax year ' + y + '</h1><p class="m">' + hEsc((CF.db.taxProfile || {}).nameOnForms || '') + ' · ' + hEsc(CF.workspace().name) + '</p>' +
        '<h2>Summary</h2>' + htable(['Figure', 'Amount'], [['Short-term net', n2(c.totals.st)], ['Long-term net', n2(c.totals.lt)], ['Ordinary income (Schedule 1)', n2(c.totals.schedule1)], ['Business income (Schedule C)', n2(c.totals.scheduleC)], ['Estimated federal tax on crypto', n2(est.federal)], ['Form 1040 digital asset question', da.answer]], [1]) +
        (key === 'diff' ? (function () { var dr = CF.tax.drift(y); return '<h2>Filed vs current</h2>' + htable(['Figure', 'As filed', 'Current', 'Difference'], dr.rows.map(function (r) { return [r.label, n2(r.filed), n2(r.now), n2(r.diff)]; }), [1, 2, 3]) + '<h2>Changed sales</h2>' + htable(['Change', 'Asset', 'Sold', 'Filed gain', 'Revised gain'], dr.lines.map(function (l) { return [l.change, l.asset, CF.dateShort(l.sold), l.before ? n2(l.before.gain) : '', l.after ? n2(l.after.gain) : '']; }), [3, 4]); })() :
          docBodySchedD(y) + docBody8949(y, c) + '<h2>Ordinary income</h2>' + htable(['Date', 'Type', 'Asset', 'Amount', 'Value'], c.income.map(function (i) { return [CF.dateShort(i.tx.date), CF.tax.INCOME[i.category] || i.category, i.tx.asset, CF.num(i.tx.amount, 8), n2(i.valueUsd)]; }), [3, 4]) + docBodyMethod(y) +
          (c.donations.length ? '<h2>Donations (Form 8283)</h2>' + htable(['Date', 'Recipient', 'Asset', 'FMV', 'Basis', 'Deduction'], c.donations.map(function (d) { return [CF.dateShort(d.date), d.recipient, CF.num(d.qty, 8) + ' ' + d.asset, n2(d.fmv), n2(d.basis), n2(d.deduction)]; }), [3, 4, 5]) : ''));
      return printDoc((key === 'diff' ? 'Difference report ' : 'CPA package ') + y, body);
    }
  }

  function genStore(y) { CF.db.reportGenerated = CF.db.reportGenerated || {}; return CF.db.reportGenerated[y] = CF.db.reportGenerated[y] || {}; }
  function download(label, y, key, fmt) {
    if (!canExport()) { CF.toast('You have view-only access to this workspace', 'warn'); return false; }
    if (locked()) { CF.toast('Downloads are available on paid plans. Compare plans in Billing.', 'warn'); return false; }
    if (CF.overLimit()) { CF.upgradePanel('Downloads are paused because your account has more transactions than your plan includes. Upgrade to download ' + label + '.'); return false; }
    if (key) genStore(y)[key] = new Date().toISOString();
    try { produce(key, fmt || (/\(CSV\)/.test(label) ? 'CSV' : 'PDF'), y); } catch (e) { CF.toast('Could not generate ' + label, 'warn'); return false; }
    if (key === 'package') {
      if (!CF.db.packageDownloads) CF.db.packageDownloads = [];
      CF.db.packageDownloads.push({ year: y, at: new Date().toISOString(), by: CF.readOnly() ? meName() + ' (accountant)' : meName() });
    }
    CF.save();
    CF.toast(label + ' ready');
    setTimeout(function () { if (/^\/reports/.test(CF.path()) && !document.querySelector('[role=dialog]')) CF.render(); }, 600);
    return true;
  }

  function markFiledPanel(x) {
    var y = x.y, t = x.c.totals;
    var today = CF.NOW.slice(0, 10);
    CF.drawer({
      eyebrow: 'Tax year ' + y, title: 'Mark ' + y + ' as filed',
      subtitle: 'Saves a snapshot of these figures. Later changes show as a difference from it.',
      body: '<form data-fileform class="space-y-5">' + ui.field('Date filed', ui.input('filedOn', { type: 'date', value: today })) +
        '<div><p class="text-[12px] font-semibold uppercase tracking-wider text-mute mb-1">Snapshot</p>' + ui.kv([
          ['Short-term net', pm(t.st), true],
          ['Long-term net', pm(t.lt), true],
          ['Net capital gain or loss', pm(t.net), true],
          ['Ordinary income', money(t.income), true],
          ['Total proceeds', money(t.proceeds), true],
          ['Lot identification', CF.esc(CF.tax.orderSummary(y)) + ' · wallet-by-wallet']
        ]) + '</div>' +
        (x.r.reviewCount ? '<p class="text-[13px] text-amber-800">' + plural(x.r.reviewCount, 'review item') + ' still open.</p>' : '') + '</form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Mark as filed', { kind: 'primary', data: 'data-dofile' }),
      mount: function (el, close) {
        el.querySelector('[data-dofile]').addEventListener('click', function () {
          var d = el.querySelector('[name=filedOn]').value || today;
          var prevF = JSON.stringify(CF.db.filings), prevE = JSON.stringify(CF.db.elections);
          CF.db.filings[y] = { filedAt: d + 'T12:00:00Z', snapshot: null };
          CF.tax.snapshot(y);
          if (CF.db.elections[y] && !CF.db.elections[y].electedAt) CF.db.elections[y].electedAt = CF.NOW;
          logActivity('Marked tax year ' + y + ' as filed');
          CF.save(); close(); CF.render();
          CF.toastUndo('Tax year ' + y + ' marked as filed', function () { CF.db.filings = JSON.parse(prevF); CF.db.elections = JSON.parse(prevE); CF.save(); CF.render(); });
        });
      }
    });
  }
  function startAmendment(y) {
    CF.confirm('Start an amendment for ' + y + '?', 'The filed return stays as it was. You can then change ' + y + ', and every change is tracked as a difference for Form 1040-X. The amendment window closes ' + CF.date(CF.statuteDate(y)) + '.', 'Start amendment', function () {
      CF.startAmendment(y); CF.save(); CF.toast('Amendment started for ' + y); CF.go('/reports/changes');
    });
  }
  function closeAmendment(y) {
    CF.confirm('Mark the amended ' + y + ' return as filed?', 'The current figures become the new filed snapshot and ' + y + ' is locked again. The original filing stays in the history.', 'Mark amended return as filed', function () {
      var f = CF.db.filings[y];
      f.history = (f.history || []).concat([{ filedAt: f.filedAt, snapshot: f.snapshot, amendedAt: CF.NOW }]);
      f.amendedFiledAt = CF.NOW; f.snapshot = null; f.driftSeed = 0; delete f.amendment;
      CF.tax.snapshot(y);
      logActivity('Marked the amended ' + y + ' return as filed');
      CF.save(); CF.render(); CF.toast(y + ' locked with the amended figures');
    });
  }

  function head(x, active) {
    var so0 = CF.signoffFor ? CF.signoffFor(x.y) : null;
    var tag = (so0 ? (so0.stale ? ui.tag('Changed since ' + (so0.status === 'APPROVED' ? 'approval' : 'review') + ' · re-review needed', 'warn') : ui.tag(so0.status === 'APPROVED' ? 'Approved by preparer' : 'Reviewed by preparer', 'info')) + ' ' : '') + (x.filed ? (CF.amending(x.y) ? ui.tag('Amendment open', 'warn') + ' ' : '') + ui.tag('Filed ' + CF.date(x.filed.filedAt), 'neutral') : x.r.reviewCount ? '<a href="#/review" title="' + plural(x.r.reviewCount, 'review item') + ' open">' + ui.tag('Draft', 'warn') + '</a>' : ui.tag('Ready to file', 'good'));
    var tabs = [
      { key: 'summary', label: 'Summary', href: '#/reports' },
      { key: '8949', label: 'Form 8949', href: '#/reports/8949' },
      { key: 'schedule-d', label: 'Schedule D', href: '#/reports/schedule-d' },
      { key: 'income', label: 'Income', href: '#/reports/income' },
      { key: '1099-da', label: '1099-DA', href: '#/reports/1099-da' },
      { key: 'other', label: 'Other forms', href: '#/reports/other' },
      { key: 'downloads', label: 'Downloads', href: '#/reports/downloads' }
    ];
    if (x.filed) tabs.push({ key: 'changes', label: 'Changes since filing', href: '#/reports/changes', count: x.drift && x.drift.changed ? x.drift.rows.filter(function (r) { return Math.abs(r.diff) >= 0.01; }).length : null });
    var meta = 'Tax year ' + x.y + ' · <a href="#/settings/tax-profile" class="text-slate-700 hover:text-slate-950 underline-offset-2 hover:underline">' + (function () { var n = CF.tax.standingOrders().filter(function (o) { return o.effectiveFrom <= x.y + '-12-31T23:59:59Z' && (!o.revokedAt || o.revokedAt > x.y + '-01-01'); }).length; return n ? 'FIFO + ' + n + ' standing order' + (n > 1 ? 's' : '') : 'FIFO'; })() + '</a> · wallet-by-wallet';
    var actions = (canEdit() ? ui.btn(CF.icon('dots', 'w-4 h-4'), { data: 'data-rmore', title: 'More actions', cls: 'px-2.5' }) : '') +
      ui.btn(CF.icon('download', 'w-4 h-4') + 'Download package', { kind: 'primary', data: 'data-dlpkg', disabled: !canExport() });
    var banner = x.filed && x.drift && x.drift.changed && active !== 'changes' ?
      '<div class="mb-6">' + ui.banner('warn', '<strong>Figures changed after you filed ' + x.y + '.</strong>', ui.btn('Review changes', { href: '#/reports/changes', size: 'sm' })) + '</div>' : '';
    return ui.page({ title: 'Reports ' + tag, subtitle: meta, actions: actions, tabs: ui.tabs(tabs, active) }) + banner;
  }
  function bindHead(el, x) {
    el.addEventListener('click', function (e) {
      var m = e.target.closest('[data-rmore]');
      if (m) {
        var so = CF.signoffFor ? CF.signoffFor(x.y) : null, isClient = CF.workspace().kind === 'Client';
        var soItems = isClient ? [so && so.status === 'APPROVED' ? { label: 'Reopen sign-off', onClick: function () { CF.setSignoff(x.y, null); CF.render(); CF.toast('Sign-off reopened'); } } : { label: so ? 'Approve for filing' : 'Mark as reviewed by preparer', onClick: function () { CF.setSignoff(x.y, so ? 'APPROVED' : 'REVIEWED'); logActivity((so ? 'Approved ' : 'Reviewed ') + x.y + ' for filing'); CF.render(); CF.toast(so ? 'Approved for filing' : 'Marked as reviewed'); } }, '-'] : [];
        CF.menu(m, soItems.concat(x.filed ? (CF.amending(x.y) ? [{ label: 'Mark amended return as filed', onClick: function () { closeAmendment(x.y); } }] : [{ label: 'Start an amendment', onClick: function () { startAmendment(x.y); } }]) :
          [{ label: 'Mark ' + x.y + ' as filed', onClick: function () { markFiledPanel(x); } }]));
        return;
      }
      if (e.target.closest('[data-start-amend]')) { startAmendment(x.y); return; }
      if (e.target.closest('[data-close-amend]')) { closeAmendment(x.y); return; }
      if (e.target.closest('[data-dlpkg]')) { download('CPA package ' + x.y, x.y, 'package'); return; }
      var b = e.target.closest('[data-dl]');
      if (b) download(b.getAttribute('data-dl'), x.y, b.getAttribute('data-key'), b.getAttribute('data-fmt'));
    });
  }

  function wrap(html) { return '<div data-page="reports">' + html + '</div>'; }
  function root(app) { return app.querySelector('[data-page="reports"]'); }
  function dlBtn(label, key, x) { return ui.btn(CF.icon('download', 'w-4 h-4') + 'Download PDF', { size: 'sm', data: 'data-dl="' + label + ' ' + x.y + ' (PDF)" data-key="' + key + '" data-fmt="PDF"', disabled: !canExport() }); }

  function estimatePanel(x) {
    var e = CF.tax.estimate(x.c.totals, x.y), prof = CF.db.taxProfile || {};
    var rows = [['Federal income tax on crypto', money(e.incomeTax)], ['Net investment income tax (3.8%)', e.niit ? money(e.niit) : '<span class="text-mute">Below threshold</span>'], e.se ? ['Self-employment tax (Schedule SE)', money(e.se)] : null, [(prof.state || 'State') + ' income tax · ' + e.stateRate + '%', e.state ? money(e.state) : '<span class="text-mute">None</span>'], ['<span class="font-semibold text-slate-950">Total estimated</span>', '<span class="font-semibold text-slate-950">' + money(e.total) + '</span>']].filter(Boolean);
    return '<section class="bg-white border border-line rounded"><div class="flex items-center justify-between gap-3 px-4 h-12 border-b border-line"><h2 class="text-[14px] font-semibold text-slate-950">Estimated tax on crypto</h2><a href="#/settings/tax-profile" class="text-[12px] text-mute hover:text-slate-950">Tax profile</a></div>' +
      '<dl class="divide-y divide-line">' + rows.map(function (r) { return '<div class="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]"><dt class="text-slate-700">' + r[0] + '</dt><dd class="num">' + r[1] + '</dd></div>'; }).join('') + '</dl>' +
      '<p class="px-4 py-3 border-t border-line text-[12px] text-mute">' + CF.esc(e.marginalNote) + '. ' + (e.otherIncomeKnown ? 'Assumes ' + CF.money(e.otherIncome, { whole: true }) + ' of other income' : 'Other income not entered, so brackets assume none') + (e.otherCapEntered ? ', the other capital gains you entered' : ', no non-crypto capital gains') + ', ' + CF.filingLabel(e.filingStatus).toLowerCase() + ', standard deduction' + (e.carryover.st || e.carryover.lt ? ', ' + money(e.carryover.st + e.carryover.lt) + ' loss carried in' : '') + (e.lossCarried ? ', ' + money(e.lossCarried) + ' loss carried to ' + (x.y + 1) : '') + '.</p></section>';
  }
  function daqPanel(x) {
    var d = CF.tax.digitalAssetAnswer(x.y);
    return '<section class="bg-white border border-line rounded"><div class="flex items-center justify-between gap-3 px-4 h-12 border-b border-line"><h2 class="text-[14px] font-semibold text-slate-950">Form 1040 digital asset question</h2><span class="text-[12px] text-mute">Page 1</span></div>' +
      '<div class="px-4 py-4"><p class="text-[13px] text-slate-700">"At any time during ' + x.y + ', did you receive, sell, exchange, or otherwise dispose of a digital asset?"</p><p class="mt-3 text-[15px] font-semibold text-slate-950">Answer: ' + d.answer + '</p>' +
      (d.reasons.length ? '<ul class="mt-2 space-y-1 text-[13px] text-slate-700">' + d.reasons.map(function (r) { return '<li>· ' + CF.esc(r) + '</li>'; }).join('') + '</ul>' : '') + '<p class="mt-3 text-[12px] text-mute">' + CF.esc(d.note) + '</p></div></section>';
  }
  function summaryPage() {
    var x = ctx(), t = x.c.totals, y = x.y;
    var boxes = BOX_ORDER.filter(function (b) { return x.c.byBox[b]; });
    var rows = boxes.map(function (b) { var v = x.c.byBox[b]; return { box: b, count: v.count, proceeds: v.proceeds, basis: v.basis, adj: v.adj, gain: v.gain }; });
    var tot = rows.reduce(function (s, r) { s.count += r.count; s.proceeds += r.proceeds; s.basis += r.basis; s.adj += r.adj; s.gain += r.gain; return s; }, { count: 0, proceeds: 0, basis: 0, adj: 0, gain: 0 });
    var boxTable = ui.table({
      columns: [
        { label: 'Box', render: function (r) { return '<span class="font-semibold text-slate-950">' + r.box + '</span>'; }, width: '56px' },
        { label: 'Description', render: function (r) { return CF.esc(CF.tax.BOXES[r.box]); } },
        { label: 'Sales', align: 'right', render: function (r) { return CF.int(r.count); } },
        { label: 'Proceeds', align: 'right', render: function (r) { return money(r.proceeds); } },
        { label: 'Cost basis', align: 'right', render: function (r) { return money(r.basis); } },
        { label: 'Adjustments', align: 'right', render: function (r) { return r.adj ? money(r.adj) : '—'; } },
        { label: 'Gain or loss', align: 'right', render: function (r) { return pm(r.gain); } }
      ],
      rows: rows,
      rowAttrs: function () { return 'data-go="/reports/8949"'; },
      empty: 'No sales or other dispositions in ' + y + '.',
      minW: '760px',
      footer: rows.length ? '<tr><td class="px-4 py-3" colspan="2">Total</td><td class="px-4 py-3 text-right num">' + CF.int(tot.count) + '</td><td class="px-4 py-3 text-right num">' + money(tot.proceeds) + '</td><td class="px-4 py-3 text-right num">' + money(tot.basis) + '</td><td class="px-4 py-3 text-right num">' + (tot.adj ? money(tot.adj) : '—') + '</td><td class="px-4 py-3 text-right">' + pm(tot.gain) + '</td></tr>' : ''
    });
    var html = head(x, 'summary') +
      '<div class="space-y-8">' +
      ui.figures([
        { label: CF.explain('short-term', 'Short-term net'), value: money(t.st), tone: t.st < 0 ? 'loss' : null },
        { label: CF.explain('long-term', 'Long-term net'), value: money(t.lt), tone: t.lt < 0 ? 'loss' : null },
        { label: 'Net capital gain or loss', value: money(t.net), tone: t.net < 0 ? 'loss' : null, sub: plural(x.c.disposals.length, 'sale') },
        { label: CF.explain('income', 'Ordinary income'), value: money(t.income) }
      ]) +
      '<div class="grid lg:grid-cols-2 gap-6">' + estimatePanel(x) + daqPanel(x) + '</div>' +
      '<section>' + ui.section('Realized gains by month') + '<div class="bg-white border border-line rounded p-4"><div data-monthchart></div></div></section>' +
      '<section>' + ui.section('Form 8949 by box') + boxTable + '</section>' +
      '</div>';
    return {
      html: wrap(html),
      mount: function (app) {
        var el = root(app);
        bindHead(el, x);
        var mc = el.querySelector('[data-monthchart]');
        if (mc && CF.chart) {
          var st = [], lt = [], cats = [];
          for (var mi = 0; mi < 12; mi++) { cats.push(new Date(Date.UTC(y, mi, 1)).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })); st.push(0); lt.push(0); }
          x.c.disposals.forEach(function (d) { var mo = new Date(d.sold).getUTCMonth(); if (d.term === 'LONG') lt[mo] += d.gain; else st[mo] += d.gain; });
          st = st.map(function (v) { return Math.round(v * 100) / 100; }); lt = lt.map(function (v) { return Math.round(v * 100) / 100; });
          CF.chart.columns(mc, { categories: cats, categoryLabel: 'Month', label: 'Realized gains and losses by month, ' + y, series: [{ name: 'Short-term', color: CF.chart.COLORS.series1, values: st }, { name: 'Long-term', color: CF.chart.COLORS.series2, values: lt }], height: 220 });
        }
        el.addEventListener('click', function (e) { var r = e.target.closest('[data-go]'); if (r) CF.go(r.getAttribute('data-go')); });
      }
    };
  }

  function takeLots(pool, qty, method, overrides) {
    var taken = [], need = qty;
    var order = pool.slice();
    if (overrides) {
      overrides.forEach(function (ov) {
        var lot = pool.find(function (l) { return l.id === ov.lotId; });
        if (!lot || need <= 1e-12) return;
        var q = Math.min(ov.qty, lot.qty, need);
        taken.push({ lot: lot, qty: q }); lot.qty -= q; need -= q;
      });
    }
    if (method === 'HIFO') order.sort(function (a, b) { return b.unit - a.unit; });
    else if (method === 'LIFO') order.reverse();
    for (var i = 0; i < order.length && need > 1e-12; i++) {
      var l = order[i]; if (l.qty <= 1e-12) continue;
      var q2 = Math.min(l.qty, need);
      taken.push({ lot: l, qty: q2 }); l.qty -= q2; need -= q2;
    }
    for (var k = pool.length - 1; k >= 0; k--) if (pool[k].qty <= 1e-12) pool.splice(k, 1);
    return { taken: taken, missing: need > 1e-9 ? need : 0 };
  }

  function lotsBefore(txId) { return CF.tax.compute(null, { lotsBefore: txId }).lotsBefore || []; }

  function openDisposal(d, x) {
    var tx = CF.txById(d.txId);
    var netUnit = tx && tx.valueUsd != null && tx.amount ? (tx.valueUsd - (tx.feeUsd || 0)) / tx.amount : 0;
    var curGain = x.c.disposals.filter(function (o) { return o.txId === d.txId; }).reduce(function (s, o) { return s + o.gain; }, 0);
    function detailBody() {
      var lotsRows = d.lots.map(function (l) {
        return '<tr class="border-b border-line last:border-0"><td class="px-3 py-2 whitespace-nowrap">' + CF.dateShort(l.acquired) + '</td><td class="px-3 py-2">' + (l.lotId ? acctName(l.origin) : ui.tag('Untraced', 'warn')) + '</td><td class="px-3 py-2 text-right num">' + CF.num(l.qty, 8) + '</td><td class="px-3 py-2 text-right num">' + CF.money(l.unit) + '</td><td class="px-3 py-2 text-right num">' + CF.money(l.qty * l.unit) + '</td></tr>';
      }).join('');
      return ui.kv([
        ['Account', acctName(d.accountId)],
        ['Sold', CF.dateTime(d.sold)],
        ['Quantity', CF.num(d.qty, 8) + ' ' + CF.esc(d.asset)],
        ['Holding period', d.term === 'LONG' ? 'Long-term' : 'Short-term'],
        ['Form 8949 box', '<span class="font-semibold">' + d.box + '</span> · ' + CF.esc(CF.tax.BOXES[d.box])],
        ['Proceeds (d)', fmoney(d.proceeds), true],
        ['Selling fee (g), code E', d.fee ? fmoney(-d.fee) : '—', true],
        ['Cost basis (e)', fmoney(d.basis), true],
        ['Gain or (loss) (h)', fpm(d.gain), true]
      ]) +
        (d.missingBasis ? '<p class="mt-4 text-[13px] text-amber-800">Part of this sale has no traceable cost basis and is reported with a $0 basis. <a href="#/review" class="underline underline-offset-2">Resolve in Review</a></p>' : '') +
        '<h3 class="mt-6 mb-2 text-[13px] font-semibold text-slate-950">Lots used' + (d.specificId ? ' <span class="ml-1">' + ui.tag('Specific ID', 'info') + '</span>' : ' <span class="text-mute font-normal">· ' + CF.tax.orderLabel(d.method) + '</span>') + '</h3>' +
        '<div class="border border-line rounded overflow-x-auto"><table class="w-full text-[13px]" style="min-width:420px"><thead class="bg-wash text-[12px] text-mute"><tr><th class="px-3 py-2 text-left font-medium">Acquired</th><th class="px-3 py-2 text-left font-medium">Bought in</th><th class="px-3 py-2 text-right font-medium">Quantity</th><th class="px-3 py-2 text-right font-medium">Cost per unit</th><th class="px-3 py-2 text-right font-medium">Basis</th></tr></thead><tbody>' + lotsRows + '</tbody></table></div>';
    }
    function detailFoot() {
      return '<span class="mr-auto">' + ui.btn('View transaction', { kind: 'ghost', href: '#/transactions/' + d.txId }) + '</span>' +
        (d.specificId ? ui.btn('Revert to ' + CF.tax.orderLabel(d.method), { data: 'data-revert', disabled: !canEdit() }) : '') +
        ui.btn('Choose specific lots', { kind: 'primary', data: 'data-choose', disabled: !canEdit() || !tx });
    }
    function lotsBody() {
      var cands = lotsBefore(d.txId);
      var current = {};
      x.c.disposals.filter(function (o) { return o.txId === d.txId; }).forEach(function (o) { o.lots.forEach(function (l) { if (l.lotId) current[l.lotId] = (current[l.lotId] || 0) + l.qty; }); });
      var soldAt = Date.parse(tx.date);
      var rows = cands.map(function (l) {
        var held = (soldAt - Date.parse(l.acquired)) / DAY;
        var cur = current[l.id] ? Math.round(current[l.id] * 1e8) / 1e8 : '';
        return '<tr class="border-b border-line last:border-0"><td class="px-3 py-2 whitespace-nowrap">' + CF.dateShort(l.acquired) + (l.origin !== tx.accountId ? '<span class="block text-[12px] text-mute">from ' + acctName(l.origin) + '</span>' : '') + '</td>' +
          '<td class="px-3 py-2 text-right num">' + CF.num(l.qty, 8) + '</td>' +
          '<td class="px-3 py-2 text-right num">' + (l.missingBasis ? ui.tag('No basis', 'warn') : CF.money(l.unit)) + '</td>' +
          '<td class="px-3 py-2">' + (l.forceLong || CF.tax.isLongTerm(l.acquired, tx.date) ? 'Long-term' : 'Short-term') + '</td>' +
          '<td class="px-3 py-2 text-right whitespace-nowrap"><input type="number" step="any" min="0" max="' + l.qty + '" data-lot="' + l.id + '" data-unit="' + l.unit + '" data-avail="' + l.qty + '" value="' + cur + '" class="cf-input w-[110px] text-right num inline-block"> <button type="button" data-fill="' + l.id + '" class="text-[12px] font-medium text-em-dark hover:underline ml-1">Max</button></td></tr>';
      }).join('');
      return '<button type="button" data-back class="inline-flex items-center gap-1 text-[13px] font-medium text-mute hover:text-slate-950 mb-4">' + CF.icon('chevron', 'w-3.5 h-3.5 rotate-90') + 'Back to sale</button>' +
        '<p class="text-[14px] text-slate-950 font-medium">Choose specific lots</p><p class="text-[13px] text-mute">' + CF.num(tx.amount, 8) + ' ' + CF.esc(tx.asset) + ' sold ' + CF.date(tx.date) + ' from ' + acctName(tx.accountId) + '</p>' +
        (cands.length ? '<div class="mt-4 border border-line rounded overflow-x-auto"><table class="w-full text-[13px]" style="min-width:560px"><thead class="bg-wash text-[12px] text-mute"><tr><th class="px-3 py-2 text-left font-medium">Acquired</th><th class="px-3 py-2 text-right font-medium">Available</th><th class="px-3 py-2 text-right font-medium">Cost per unit</th><th class="px-3 py-2 text-left font-medium">At sale</th><th class="px-3 py-2 text-right font-medium">Use quantity</th></tr></thead><tbody>' + rows + '</tbody></table></div>' :
          '<p class="mt-4 text-[13px] text-amber-800">No lots were available in this account before the sale.</p>') +
        '<div class="mt-4 flex flex-wrap items-center justify-between gap-3 text-[13px]"><span data-total></span><span data-gain class="text-mute"></span></div>' +
        '<label class="mt-4 flex items-start gap-2.5 border border-line rounded px-3 py-2.5 text-[13px] cursor-pointer"><input type="checkbox" data-attest class="mt-0.5 accent-slate-900"' + (((CF.db.lotOverrideMeta || {})[d.txId] || {}).attested ? ' checked' : '') + '><span><span class="block font-medium text-slate-950">I identified these lots at or before the time of the sale</span><span class="block text-[12px] text-mute">For example a standing order with the broker or a written record made before the trade. Without it, the IRS treats the sale as ' + CF.tax.orderLabel(d.method) + ' and we flag it in Review.</span></span></label>';
    }
    function lotsFoot() { return ui.btn('Cancel', { data: 'data-back' }) + ui.btn('Save lots', { kind: 'primary', data: 'data-savelots', disabled: true }); }
    var dr = CF.drawer({
      eyebrow: 'Form 8949 · Box ' + d.box, title: CF.num(d.qty, 8) + ' ' + CF.esc(d.asset), subtitle: 'Sold ' + CF.date(d.sold) + ' · ' + acctName(d.accountId),
      wide: true,
      body: '<div data-dview>' + detailBody() + '</div>',
      footer: '<div data-dfoot class="flex flex-wrap justify-end gap-2 w-full">' + detailFoot() + '</div>',
      mount: function (el, close) {
        var view = el.querySelector('[data-dview]'), foot = el.querySelector('[data-dfoot]');
        function picks() {
          return Array.prototype.map.call(view.querySelectorAll('[data-lot]'), function (i) { return { lotId: i.getAttribute('data-lot'), qty: Math.max(0, parseFloat(i.value) || 0), unit: parseFloat(i.getAttribute('data-unit')), avail: parseFloat(i.getAttribute('data-avail')) }; });
        }
        function validate() {
          var ps = picks();
          var sum = ps.reduce(function (s, p) { return s + p.qty; }, 0);
          var over = ps.some(function (p) { return p.qty > p.avail + 1e-9; });
          var ok = ps.length > 0 && !over && Math.abs(sum - tx.amount) < 1e-8;
          var gain = ps.reduce(function (s, p) { return s + p.qty * (netUnit - p.unit); }, 0);
          var tEl = view.querySelector('[data-total]');
          if (tEl) tEl.innerHTML = 'Selected <strong class="num">' + CF.num(sum, 8) + '</strong> of <span class="num">' + CF.num(tx.amount, 8) + '</span> ' + CF.esc(tx.asset) + ' ' + (ok ? ui.status('Ready', 'good') : over ? ui.status('More than available', 'bad') : ui.status(sum > tx.amount ? 'Too much selected' : 'Not enough selected', 'warn'));
          var gEl = view.querySelector('[data-gain]');
          if (gEl) gEl.innerHTML = 'Gain with these lots <span class="num text-slate-950">' + money(gain) + '</span> · current <span class="num">' + money(curGain) + '</span>';
          var btn = foot.querySelector('[data-savelots]'); if (btn) btn.disabled = !ok;
          return ok;
        }
        function showDetail() { view.innerHTML = detailBody(); foot.innerHTML = detailFoot(); }
        function showLots() { view.innerHTML = lotsBody(); foot.innerHTML = lotsFoot(); validate(); }
        view.addEventListener('input', function (e) { if (e.target.matches('[data-lot]')) validate(); });
        el.addEventListener('click', function (e) {
          if (e.target.closest('[data-choose]')) { if (!canEdit()) return; showLots(); return; }
          if (e.target.closest('[data-back]')) { showDetail(); return; }
          var f = e.target.closest('[data-fill]');
          if (f) {
            var ps = picks(), id = f.getAttribute('data-fill');
            var other = ps.filter(function (p) { return p.lotId !== id; }).reduce(function (s, p) { return s + p.qty; }, 0);
            var mine = ps.find(function (p) { return p.lotId === id; });
            view.querySelector('[data-lot="' + id + '"]').value = Math.round(Math.max(0, Math.min(mine.avail, tx.amount - other)) * 1e8) / 1e8;
            validate(); return;
          }
          if (e.target.closest('[data-savelots]')) {
            if (!validate()) return;
            var chosen = picks().filter(function (p) { return p.qty > 1e-12; }).map(function (p) { return { lotId: p.lotId, qty: p.qty }; });
            var prev = CF.db.lotOverrides[d.txId];
            var att = view.querySelector('[data-attest]');
            var prevMeta = (CF.db.lotOverrideMeta || {})[d.txId];
            var apply = function () {
              CF.db.lotOverrideMeta = CF.db.lotOverrideMeta || {};
              CF.db.lotOverrideMeta[d.txId] = { identifiedAt: new Date().toISOString(), attested: !!(att && att.checked) };
              CF.db.lotOverrides[d.txId] = chosen; CF.save(); close(); CF.render();
              CF.toastUndo('Specific lots saved', function () { if (prev) CF.db.lotOverrides[d.txId] = prev; else delete CF.db.lotOverrides[d.txId]; CF.save(); CF.render(); });
            };
            CF.requireOpen([x.y], apply);
            return;
          }
          if (e.target.closest('[data-revert]')) {
            var prevO = CF.db.lotOverrides[d.txId];
            var revert = function () {
              delete CF.db.lotOverrides[d.txId]; CF.save(); close(); CF.render();
              CF.toastUndo('Reverted to ' + CF.tax.orderLabel(d.method), function () { CF.db.lotOverrides[d.txId] = prevO; CF.save(); CF.render(); });
            };
            CF.requireOpen([x.y], revert);
          }
        });
      }
    });
    return dr;
  }

  function f8949Page() {
    var x = ctx(), c = x.c, y = x.y;
    function boxTable(list) {
      var t = list.reduce(function (s, d) { s.p += d.proceeds; s.b += d.basis; s.a += d.adjustment; s.g += d.gain; return s; }, { p: 0, b: 0, a: 0, g: 0 });
      return ui.table({
        dense: true, minW: '900px',
        columns: [
          { label: '(a) Description', render: function (d) { return '<span class="font-medium text-slate-950 num">' + CF.num(d.qty, 8) + ' ' + CF.esc(d.asset) + '</span>' + (d.specificId ? ' ' + ui.tag('Specific ID', 'info') : '') + (d.missingBasis ? ' ' + ui.tag('Missing basis', 'warn') : '') + (d.collectible ? ' ' + ui.tag('Collectible 28%', 'neutral') : '') + (d.kind && d.kind !== 'SALE' ? ' ' + ui.tag(d.kind === 'FEE' ? 'Fee paid in crypto' : d.kind === 'WORTHLESS' ? 'Worthless' : 'Futures P&L', 'neutral') : '') + '<span class="block text-[12px] text-mute">' + acctName(d.accountId) + (d.note ? ' · ' + CF.esc(d.note) : '') + '</span>'; } },
          { label: '(b) Date acquired', tdCls: 'whitespace-nowrap', render: function (d) { return '<span class="num">' + dShort(d.acquired) + '</span>'; } },
          { label: '(c) Date sold', tdCls: 'whitespace-nowrap', render: function (d) { return '<span class="num">' + CF.dateShort(d.sold) + '</span>'; } },
          { label: '(d) Proceeds', align: 'right', render: function (d) { return fmoney(d.proceeds); } },
          { label: '(e) Cost basis', align: 'right', render: function (d) { return fmoney(d.basis); } },
          { label: '(f) Code', render: function (d) { return d.adjCode ? '<span title="' + CF.esc(d.adjCode.split('').map(function (k) { return k + ': ' + CF.tax.ADJ_CODES[k]; }).join(' · ')) + '" class="font-medium cursor-help">' + d.adjCode + '</span>' : ''; } },
          { label: '(g) Adjustment', align: 'right', render: function (d) { return d.adjustment ? fmoney(d.adjustment) : ''; } },
          { label: '(h) Gain or (loss)', align: 'right', render: function (d) { return fpm(d.gain); } }
        ],
        rows: list,
        rowAttrs: function (d) { return 'data-d="' + d.id + '"'; },
        footer: '<tr><td class="px-4 py-2.5" colspan="3">Totals</td><td class="px-4 py-2.5 text-right num">' + fmoney(t.p) + '</td><td class="px-4 py-2.5 text-right num">' + fmoney(t.b) + '</td><td></td><td class="px-4 py-2.5 text-right num">' + (t.a ? fmoney(t.a) : '') + '</td><td class="px-4 py-2.5 text-right">' + fpm(t.g) + '</td></tr>'
      });
    }
    var parts = [['SHORT', 'Part I — Short-term'], ['LONG', 'Part II — Long-term']];
    var body = parts.map(function (p) {
      var ds = c.disposals.filter(function (d) { return d.term === p[0]; }).sort(function (a, b) { return a.sold < b.sold ? -1 : 1; });
      var boxes = BOX_ORDER.filter(function (b) { return ds.some(function (d) { return d.box === b; }); });
      var inner = ds.length ? boxes.map(function (b) {
        var list = ds.filter(function (d) { return d.box === b; });
        return '<div class="mt-4"><h3 class="text-[13px] font-semibold text-slate-950 mb-2">Box ' + b + ' — ' + BOX_LONG[b] + ' <span class="font-normal text-mute">· ' + plural(list.length, 'sale') + '</span></h3>' + boxTable(list) + '</div>';
      }).join('') : '<p class="text-[13px] text-mute py-4">No ' + (p[0] === 'SHORT' ? 'short-term' : 'long-term') + ' sales in ' + y + '.</p>';
      return '<section>' + ui.section(p[1]) + inner + '</section>';
    }).join('');
    var html = head(x, '8949') +
      '<div class="flex flex-wrap items-center justify-end gap-2 -mt-2 mb-4">' + (c.disposals.length > 40 ? '<span class="mr-auto text-[13px] text-mute">' + plural(c.disposals.length, 'sale') + '. You can report box totals on Schedule D and attach a summary statement instead.</span>' : '') +
        ui.btn(CF.icon('download', 'w-4 h-4') + 'Summary statement', { size: 'sm', data: 'data-dl="Form 8949 summary statement ' + y + ' (PDF)" data-key="summary" data-fmt="PDF"', disabled: !canExport() }) +
        ui.btn(CF.icon('download', 'w-4 h-4') + 'CSV', { size: 'sm', data: 'data-dl="Form 8949 ' + y + ' (CSV)" data-key="form8949" data-fmt="CSV"', disabled: !canExport() }) + dlBtn('Form 8949', 'form8949', x) + '</div>' +
      (Object.keys(CF.tax.ADJ_CODES).some(function (k) { return c.disposals.some(function (d) { return (d.adjCode || '').indexOf(k) >= 0; }); }) ? '<p class="mb-6 text-[12px] text-mute">Codes used: ' + Object.keys(CF.tax.ADJ_CODES).filter(function (k) { return c.disposals.some(function (d) { return (d.adjCode || '').indexOf(k) >= 0; }); }).map(function (k) { return '<strong class="text-slate-700">' + k + '</strong> ' + CF.tax.ADJ_CODES[k].toLowerCase(); }).join(' · ') + '</p>' : '') +
      '<div class="space-y-10">' + body + '</div>';
    return {
      html: wrap(html),
      mount: function (app) {
        var el = root(app);
        bindHead(el, x);
        el.addEventListener('click', function (e) {
          var r = e.target.closest('[data-d]'); if (!r) return;
          var d = c.disposals.find(function (o) { return o.id === r.getAttribute('data-d'); });
          if (d) openDisposal(d, x);
        });
      }
    };
  }

  function sumBoxes(byBox, list) {
    var s = { proceeds: 0, basis: 0, adj: 0, gain: 0, count: 0 };
    list.forEach(function (b) { var v = byBox[b]; if (!v) return; s.proceeds += v.proceeds; s.basis += v.basis; s.adj += v.adj; s.gain += v.gain; s.count += v.count; });
    return s;
  }

  function scheduleDPage() {
    var x = ctx(), y = x.y, sd = schedD(y);
    var l1 = sd.l1, l2 = sd.l2, l3 = sd.l3, l6 = sd.l6, l7 = sd.l7, l8 = sd.l8, l9 = sd.l9, l10 = sd.l10, l14 = sd.l14, l15 = sd.l15, l16 = sd.l16, limit = sd.limit;
    var coSrc = sd.co.source === 'AS_FILED' ? 'Carried from your ' + sd.co.fromYear + ' Schedule D as filed' : sd.co.source === 'AUTO' ? 'Carried from your ' + sd.co.fromYear + ' Schedule D (not yet filed, current figures)' : sd.co.source === 'OVERRIDE' ? 'Entered manually in Tax settings' : 'From Tax settings (first year in CoinFetchr)';
    function line(n, desc, s, strong) { return { n: n, desc: desc, s: s, strong: strong }; }
    function onlyH(n, desc, h, strong) { return { n: n, desc: desc, h: h, strong: strong }; }
    var cols = [
      { label: 'Line', width: '64px', render: function (r) { return '<span class="num ' + (r.strong ? 'font-semibold text-slate-950' : 'text-mute') + '">' + r.n + '</span>'; } },
      { label: 'Description', render: function (r) { return '<span class="' + (r.strong ? 'font-semibold text-slate-950' : '') + '">' + r.desc + '</span>'; } },
      { label: '(d) Proceeds', align: 'right', render: function (r) { return r.s ? fmoney(r.s.proceeds) : ''; } },
      { label: '(e) Cost', align: 'right', render: function (r) { return r.s ? fmoney(r.s.basis) : ''; } },
      { label: '(g) Adjustments', align: 'right', render: function (r) { return r.s ? (r.s.adj ? fmoney(r.s.adj) : '—') : ''; } },
      { label: '(h) Gain or (loss)', align: 'right', render: function (r) { var v = r.s ? r.s.gain : r.h; return '<span class="' + (r.strong ? 'font-semibold' : '') + '">' + fpm(v) + '</span>'; } }
    ];
    var p1 = ui.table({ columns: cols, minW: '760px', rowClick: false, rows: [
      line('1b', 'Totals for all transactions reported on Form 8949 with Box A or G checked', l1),
      line('2', 'Totals for all transactions reported on Form 8949 with Box B or H checked', l2),
      line('3', 'Totals for all transactions reported on Form 8949 with Box C or I checked', l3),
    ].concat(sd.oc.entered ? [onlyH('—', 'Other short-term gains and losses you entered (stocks, funds, K-1s)', sd.oc.st)] : []).concat([
      onlyH('6', 'Short-term capital loss carryover from your prior-year Capital Loss Carryover Worksheet', l6),
      onlyH('7', 'Net short-term capital gain or (loss)', l7, true)
    ]) });
    var p2 = ui.table({ columns: cols, minW: '760px', rowClick: false, rows: [
      line('8b', 'Totals for all transactions reported on Form 8949 with Box D or J checked', l8),
      line('9', 'Totals for all transactions reported on Form 8949 with Box E or K checked', l9),
      line('10', 'Totals for all transactions reported on Form 8949 with Box F or L checked', l10),
    ].concat(sd.oc.entered ? [onlyH('—', 'Other long-term gains and losses you entered (stocks, funds, K-1s, distributions)', sd.oc.lt)] : []).concat([
      onlyH('14', 'Long-term capital loss carryover from your prior-year Capital Loss Carryover Worksheet', l14),
      onlyH('15', 'Net long-term capital gain or (loss)', l15, true)
    ]) });
    var p3rows = [onlyH('16', 'Combine lines 7 and 15', l16, true)];
    if (sd.l18) p3rows.push(onlyH('18', '28% rate gain from collectibles (NFTs treated as collectibles)', sd.l18));
    if (l16 < 0) p3rows.push(onlyH('21', 'Capital loss you can deduct this year (smaller of the loss or ' + CF.money(limit, { whole: true }) + ')', Math.max(l16, -limit), true));
    var p3 = ui.table({ columns: cols, minW: '760px', rowClick: false, rows: p3rows });
    var note = l16 < 0 ? '<p class="mt-3 text-[13px] text-mute">Up to ' + CF.money(limit, { whole: true }) + ' is deductible this year; ' + money(Math.min(0, l16 + limit)) + ' carries over to ' + (y + 1) + '.</p>' : '';
    var html = head(x, 'schedule-d') +
      '<div class="flex justify-end -mt-2 mb-4">' + dlBtn('Schedule D', 'scheduled', x) + '</div>' +
      '<div class="mb-6">' + (sd.oc.entered ? ui.banner('info', 'Includes the other capital gains and losses you entered for ' + y + ' (short-term ' + money(sd.oc.st) + ', long-term ' + money(sd.oc.lt) + '). <a href="#/settings/tax-profile" class="underline underline-offset-2">Change</a>') : ui.banner('warn', '<strong>Crypto portion only.</strong> Lines 7, 15, 16 and 21 and the carryover reflect crypto sales only. If you also sold stocks or funds, or have K-1s or capital gain distributions, <a href="#/settings/tax-profile" class="underline underline-offset-2">enter those totals for ' + y + '</a> so these lines match your full return.')) + '</div>' +
      '<div class="space-y-10">' +
      '<section>' + ui.section('Part I — Short-term capital gains and losses') + p1 + '</section>' +
      '<section>' + ui.section('Part II — Long-term capital gains and losses') + p2 + '</section>' +
      '<section>' + ui.section('Part III — Summary') + p3 + note + '<p class="mt-2 text-[12px] text-mute">Lines 6 and 14: ' + coSrc + '. <a href="#/settings/tax-profile" class="underline underline-offset-2">Change</a></p></section>' +
      '</div>';
    return { html: wrap(html), mount: function (app) { bindHead(root(app), x); } };
  }

  function miscTieOut(x) {
    if (x.y < 2025) return '';
    var rows = CF.tax.miscForms(x.y);
    if (!rows.length) return '';
    return '<section>' + ui.section('Broker income forms (1099-MISC)') + ui.table({
      minW: '720px', rowClick: false, rows: rows,
      columns: [
        { label: 'Broker', render: function (r) { return '<span class="font-medium text-slate-950">' + CF.esc(r.broker) + '</span>'; } },
        { label: 'Form', render: function (r) { return r.form ? 'Form 1099-MISC · ' + CF.esc(r.form.box) : '<span class="text-mute">' + (r.status === 'EXPECTED' ? 'Expected (over $600)' : 'Not expected (under $600)') + '</span>'; } },
        { label: 'Reported to the IRS', align: 'right', render: function (r) { return r.reported == null ? '<span class="text-mute">—</span>' : money(r.reported); } },
        { label: 'In CoinFetchr', align: 'right', render: function (r) { return money(r.ours); } },
        { label: 'Status', render: function (r) { return r.status === 'MATCH' ? ui.status('Matches', 'good') : r.status === 'DIFF' ? ui.status('Differs by ' + CF.money(Math.abs(r.diff)), 'warn') : r.status === 'EXPECTED' ? ui.status('Waiting for form', 'muted') : ui.status('No form', 'muted'); } }
      ]
    }) + (rows.some(function (r) { return r.status === 'DIFF'; }) ? '<p class="mt-2 text-[12px] text-mute">Brokers value rewards at the time they credit them; small differences usually come from pricing time. Report the higher of the two or keep records that support yours, otherwise the IRS may send a CP2000 notice.</p>' : '') + '</section>';
  }
  function incomePage() {
    var x = ctx(), y = x.y, inc = x.c.income.slice().sort(function (a, b) { return a.tx.date < b.tx.date ? -1 : 1; });
    var by = x.c.totals.incomeBy || {};
    var html = head(x, 'income') +
      '<div class="space-y-8">' +
      ui.figures([
        { label: 'Total ordinary income', value: money(x.c.totals.income), sub: plural(inc.length, 'event') },
        { label: CF.explain('schedule-1', 'Schedule 1, line 8v'), value: money(x.c.totals.schedule1), sub: 'Hobby and investment income' },
        { label: 'Schedule C (business)', value: money(x.c.totals.scheduleC), sub: x.c.totals.scheduleC ? 'Self-employment tax applies' : '<a href="#/settings/tax-profile" class="underline underline-offset-2">Set up in Tax settings</a>' },
        { label: 'Staking · mining · airdrops', value: money((by.STAKING_REWARD || 0) + (by.MINING_REWARD || 0) + (by.AIRDROP || 0)) }
      ]) + miscTieOut(x) +
      '<section>' + ui.section('Income events', { actions: ui.btn(CF.icon('download', 'w-4 h-4') + 'Download CSV', { size: 'sm', data: 'data-dl="Income report ' + y + ' (CSV)" data-key="income"', disabled: !canExport() }) }) +
      ui.table({
        dense: true, minW: '720px', rows: inc, empty: 'No crypto income recorded in ' + y + '.',
        columns: [
          { label: 'Date received', tdCls: 'whitespace-nowrap', render: function (i) { return '<span class="num">' + CF.dateShort(i.tx.date) + '</span>'; } },
          { label: 'Account', render: function (i) { return acctName(i.tx.accountId); } },
          { label: 'Type', render: function (i) { var biz = ((CF.db.taxProfile || {}).businessIncome || {})[i.category]; return CF.esc(CF.tax.INCOME[i.category] || i.category) + '<span class="block text-[12px] text-mute">' + (biz ? 'Schedule C' : 'Schedule 1') + '</span>'; } },
          { label: 'Asset', render: function (i) { return ui.asset(i.tx.asset); } },
          { label: 'Amount', align: 'right', render: function (i) { return CF.num(i.tx.amount, 8); } },
          { label: 'Fair market value', align: 'right', tdCls: 'whitespace-nowrap', render: function (i) { return i.tx.valueUsd == null ? '<a href="#/review">' + ui.tag('Missing price', 'warn') + '</a>' : money(i.valueUsd); } }
        ],
        rowAttrs: function (i) { return 'data-go="/transactions/' + i.tx.id + '"'; },
        footer: inc.length ? '<tr><td class="px-4 py-2.5" colspan="5">Total</td><td class="px-4 py-2.5 text-right num">' + money(x.c.totals.income) + '</td></tr>' : ''
      }) + '</section>' +
      '</div>';
    return {
      html: wrap(html),
      mount: function (app) {
        var el = root(app); bindHead(el, x);
        el.addEventListener('click', function (e) { if (e.target.closest('a')) return; var r = e.target.closest('[data-go]'); if (r) CF.go(r.getAttribute('data-go')); });
      }
    };
  }

  function statusTag(r) {
    if (r.status === 'MATCH') return ui.tag('Matches', 'good');
    if (r.status === 'EXPLAINED') return ui.tag('Explained', 'neutral');
    if (r.status === 'PROCEEDS_DIFF') return ui.tag('Difference', 'warn');
    if (r.status === 'BASIS_DIFF') return r.resolved ? ui.tag('Code B', 'neutral') : ui.tag('Basis differs', 'bad');
    if (r.status === 'TERM_DIFF') return r.resolved ? ui.tag('Code T', 'neutral') : ui.tag('Term differs', 'bad');
    if (r.status === 'NOT_ON_FORM') return ui.tag('Not on form', 'warn');
    if (r.status === 'MISSING_HERE') return r.resolved ? ui.tag('Resolved', 'neutral') : ui.tag('Not in CoinFetchr', 'bad');
    return ui.tag(CF.label(r.status));
  }
  function needsAttn(r) { return r.status === 'PROCEEDS_DIFF' || r.status === 'NOT_ON_FORM' || ((r.status === 'MISSING_HERE' || r.status === 'BASIS_DIFF' || r.status === 'TERM_DIFF') && !r.resolved); }
  function rowGroup(r) { return needsAttn(r) ? 'attn' : r.status === 'EXPLAINED' ? 'explained' : 'matched'; }

  function f1099Page() {
    var x = ctx(), y = x.y;
    if (y < 2025) {
      return { html: wrap(head(x, '1099-da') + ui.empty('Form 1099-DA starts with tax year 2025', 'For ' + y + ', crypto sales are reported on Form 8949 in boxes C and F.', ui.btn('View Form 8949', { href: '#/reports/8949' }))), mount: function (app) { bindHead(root(app), x); } };
    }
    var forms = CF.tax.form1099(y);
    if (!forms.length) return { html: wrap(head(x, '1099-da') + ui.empty('No US broker accounts connected', 'Connect Coinbase or Kraken to reconcile their Form 1099-DA.', ui.btn('Add account', { kind: 'primary', href: '#/accounts/add' }))), mount: function (app) { bindHead(root(app), x); } };
    var sections = forms.map(function (f) {
      if (f.status === 'EXPECTED') {
        return '<section data-broker="' + f.accountId + '">' + ui.section(CF.esc(f.broker) + ' · Form 1099-DA ' + y, { actions: canEdit() ? ui.btn(CF.icon('plus', 'w-4 h-4') + 'Add form', { size: 'sm', kind: 'primary', data: 'data-upform="' + f.accountId + '"' }) : '' }) +
          '<div class="bg-white border border-line rounded px-4 py-5 text-[13px] text-slate-700">Not received yet. ' + CF.esc(f.broker) + ' sends it by ' + CF.date(f.expectedBy + 'T12:00:00Z') + '. When it arrives, upload the CSV from the broker\'s tax center or enter the rows, and we will compare every line' + (y >= 2026 ? ', including cost basis and holding period for covered assets' : '') + '.</div></section>';
      }
      var counts = { all: f.rows.length, attn: 0, explained: 0, matched: 0 };
      f.rows.forEach(function (r) { counts[rowGroup(r)]++; });
      var status = 'Received ' + CF.date(f.receivedAt + 'T12:00:00Z') + ' · ' + (f.source === 'SAMPLE' ? 'sample data' : f.source === 'PASTE' ? 'entered manually' : CF.esc(f.fileName || 'uploaded file'));
      var diff = f.totals.diff;
      var meta = '<p class="text-[13px] text-mute mb-3 flex flex-wrap gap-x-4 gap-y-1">' +
        '<span>' + (f.status === 'RECEIVED' ? 'Proceeds on form' : 'Projected proceeds') + ' <span class="num text-slate-950">' + money(f.totals.brokerProceeds) + '</span></span>' +
        '<span>In CoinFetchr <span class="num text-slate-950">' + money(f.totals.ourProceeds) + '</span></span>' +
        '<span>Difference <span class="num ' + (Math.abs(diff) >= 0.01 ? 'text-amber-800' : 'text-slate-950') + '">' + money(diff) + '</span></span>' +
        '<span>Basis reported <span class="num text-slate-950">' + (f.totals.brokerBasis ? money(f.totals.brokerBasis) : 'None') + '</span></span><span>' + status + '</span></p>';
      var table = ui.table({
        dense: true, minW: '1000px', rowClick: false, rows: f.rows,
        rowAttrs: function (r) { return 'data-grp="' + rowGroup(r) + '"'; },
        columns: [
          { label: 'Date sold', tdCls: 'whitespace-nowrap', render: function (r) { return '<span class="num">' + CF.dateShort(r.sold) + '</span>'; } },
          { label: 'Asset', render: function (r) { return ui.asset(r.asset); } },
          { label: 'Quantity', align: 'right', tdCls: 'whitespace-nowrap', render: function (r) { return CF.num(r.qty, 8); } },
          { label: 'Box', render: function (r) { return '<span class="font-semibold text-slate-950">' + r.box + '</span>'; } },
          { label: f.status === 'RECEIVED' ? 'Proceeds on 1099-DA' : 'Projected proceeds', align: 'right', tdCls: 'whitespace-nowrap', render: function (r) { return money(r.brokerProceeds); } },
          { label: 'Proceeds in CoinFetchr', align: 'right', tdCls: 'whitespace-nowrap', render: function (r) { return r.ourProceeds == null ? '<span class="text-mute">—</span>' : money(r.ourProceeds); } },
          { label: 'Basis reported', align: 'right', tdCls: 'whitespace-nowrap', render: function (r) { return r.brokerBasis == null ? '<span class="text-mute whitespace-nowrap">Not reported</span>' : money(r.brokerBasis); } },
          { label: 'Status', tdCls: 'whitespace-nowrap', render: statusTag },
          { label: 'Notes', tdCls: 'text-[13px] text-mute min-w-[240px]', render: function (r) { return CF.esc(r.reason || '') + (r.status === 'MISSING_HERE' && !r.resolved ? ' <a href="#/review?item=1099:' + encodeURIComponent(r.id) + '" class="text-em-dark font-medium hover:underline whitespace-nowrap">Resolve</a>' : '') + ((r.status === 'BASIS_DIFF' || r.status === 'TERM_DIFF') && !r.resolved ? ' <a href="#/review?item=' + encodeURIComponent('1099b:' + r.id) + '" class="text-em-dark font-medium hover:underline whitespace-nowrap">Resolve</a>' : ''); } }
        ]
      });
      var def = 'attn';
      return '<section data-broker="' + f.accountId + '">' +
        ui.section(CF.esc(f.broker) + ' · Form 1099-DA ' + y, { actions: canEdit() ? ui.btn(CF.icon('dots', 'w-4 h-4'), { size: 'sm', data: 'data-formmenu="' + f.accountId + '"', title: 'Form actions' }) : '' }) + meta +
        '<div class="mb-3">' + ui.segmented('f-' + f.accountId, [
          { value: 'attn', label: 'Needs attention ' + counts.attn },
          { value: 'all', label: 'All ' + counts.all },
          { value: 'explained', label: 'Explained ' + counts.explained },
          { value: 'matched', label: 'Matched ' + counts.matched }
        ], def) + '</div>' +
        table + '<p data-none class="hidden px-1 pt-3 text-[13px] text-mute">Nothing in this view.</p></section>';
    }).join('');
    var html = head(x, '1099-da') + '<div class="space-y-12">' + sections + '</div>';
    return {
      html: wrap(html),
      mount: function (app) {
        var el = root(app);
        bindHead(el, x);
        function apply(sec, v) {
          var shown = 0;
          sec.querySelectorAll('tr[data-grp]').forEach(function (tr) { var on = v === 'all' || tr.getAttribute('data-grp') === v; tr.classList.toggle('hidden', !on); if (on) shown++; });
          sec.querySelector('[data-none]').classList.toggle('hidden', shown > 0);
        }
        el.querySelectorAll('[data-broker]').forEach(function (sec) { if (sec.querySelector('[data-seg]')) apply(sec, 'attn'); });
        el.addEventListener('click', function (e) {
          var up = e.target.closest('[data-upform]'); if (up) { uploadForm(y, up.getAttribute('data-upform')); return; }
          var fm = e.target.closest('[data-formmenu]');
          if (fm) { var acc = fm.getAttribute('data-formmenu'); CF.menu(fm, [{ label: 'Replace with a new file', onClick: function () { uploadForm(y, acc); } }, '-', { label: 'Remove form', danger: true, onClick: function () { CF.confirm('Remove this 1099-DA?', 'The reconciliation for ' + acctName(acc) + ' goes back to waiting for the form.', 'Remove', function () { delete CF.tax.brokerForms(y)[acc]; CF.save(); CF.render(); CF.toast('Form removed'); }, true); } }]); return; }
          var b = e.target.closest('[data-seg^="f-"] button'); if (!b) return;
          apply(b.closest('[data-broker]'), b.getAttribute('data-v'));
        });
      }
    };
  }

  function uploadForm(y, accountId) {
    var a = CF.account(accountId);
    CF.drawer({
      eyebrow: 'Form 1099-DA ' + y, title: 'Add ' + CF.esc(a.name) + ' form',
      body: '<p class="text-[13px] text-slate-700">Download the 1099-DA CSV from the ' + CF.esc(a.name) + ' tax center and upload it, or paste the rows. Columns we read: date sold, asset, quantity, proceeds, cost basis, term.</p>' +
        '<label class="mt-4 flex flex-col items-center gap-1 border border-dashed border-slate-300 rounded px-5 py-6 text-center cursor-pointer hover:border-slate-500"><input type="file" accept=".csv,text/csv" data-f1 class="sr-only"><span class="text-[14px] font-medium text-slate-950">Choose a CSV file</span><span data-fname class="text-[12px] text-mute">or drop it here</span></label>' +
        '<div class="mt-4">' + ui.field('Or paste the rows', '<textarea data-paste rows="6" class="cf-input font-mono text-[12px]" placeholder="Date sold,Asset,Quantity,Proceeds,Cost basis,Term"></textarea>') + '</div>' +
        '<p class="mt-2 text-[12px] text-mute">No form yet? <button type="button" data-sample class="underline underline-offset-2">Use sample data for this broker</button> to see how the reconciliation works.</p>' +
        '<div data-prev class="mt-4"></div>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save form', { kind: 'primary', data: 'data-savef', disabled: true }),
      mount: function (box, close) {
        var parsed = null, src = null, fname = null;
        function show(res) {
          var prev = box.querySelector('[data-prev]'), btn = box.querySelector('[data-savef]');
          if (!res || res.error) { prev.innerHTML = res ? '<p class="text-[13px] text-red-700">' + CF.esc(res.error) + '</p>' : ''; btn.disabled = true; parsed = null; return; }
          parsed = res.rows; btn.disabled = !parsed.length;
          prev.innerHTML = '<p class="text-[13px] text-slate-950 font-medium">' + plural(parsed.length, 'row') + ' read' + (res.skipped ? ' · ' + res.skipped + ' skipped' : '') + '</p>' + ui.table({ dense: true, rowClick: false, rows: parsed.slice(0, 5), columns: [
            { label: 'Sold', render: function (r) { return CF.dateShort(r.sold); } }, { label: 'Asset', render: function (r) { return CF.esc(r.asset); } }, { label: 'Qty', align: 'right', render: function (r) { return CF.num(r.qty, 8); } },
            { label: 'Proceeds', align: 'right', render: function (r) { return money(r.brokerProceeds); } }, { label: 'Basis', align: 'right', render: function (r) { return r.brokerBasis == null ? '—' : money(r.brokerBasis); } }] }) + (parsed.length > 5 ? '<p class="mt-1 text-[12px] text-mute">and ' + (parsed.length - 5) + ' more</p>' : '');
        }
        box.querySelector('[data-f1]').addEventListener('change', function (e) {
          var file = e.target.files[0]; if (!file) return; fname = file.name; src = 'UPLOAD'; box.querySelector('[data-fname]').textContent = file.name;
          var rd = new FileReader(); rd.onload = function () { show(CF.tax.parse1099Csv(String(rd.result))); }; rd.readAsText(file);
        });
        box.querySelector('[data-paste]').addEventListener('input', function (e) { src = 'PASTE'; fname = null; show(e.target.value.trim() ? CF.tax.parse1099Csv(e.target.value) : null); });
        box.querySelector('[data-sample]').addEventListener('click', function () { src = 'SAMPLE'; fname = 'sample'; var rows = CF.tax.sample1099Rows(y, accountId); show(rows.length ? { rows: rows, skipped: 0 } : { error: 'There are no sales in this account for ' + y + ' to build a sample from.' }); });
        box.querySelector('[data-savef]').addEventListener('click', function () {
          if (!parsed) return;
          CF.tax.brokerForms(y); CF.db.brokerForms[y] = CF.db.brokerForms[y] || {};
          CF.db.brokerForms[y][accountId] = { accountId: accountId, status: 'RECEIVED', source: src, fileName: fname || (a.name + ' 1099-DA ' + y), receivedAt: new Date().toISOString(), rows: parsed };
          logActivity('Added the ' + a.name + ' ' + y + ' Form 1099-DA'); CF.save(); close(); CF.render(); CF.toast('Form saved · ' + plural(parsed.length, 'row') + ' reconciled');
        });
      }
    });
  }

  function otherPage() {
    var x = ctx(), y = x.y, c = x.c;
    var fa = CF.tax.foreignAccounts(y);
    var at = y >= 2026 ? CF.NOW : y + '-12-31T23:59:00Z';
    var hold = CF.tax.holdingsAt(at);
    function sec(title, meta, action, inner) { return '<section>' + ui.section(title + (meta ? ' <span class="font-normal text-mute text-[13px]">· ' + meta + '</span>' : ''), { actions: action }) + inner + '</section>'; }
    function dl(label, key) { return ui.btn(CF.icon('download', 'w-4 h-4') + 'CSV', { size: 'sm', data: 'data-dl="' + label + ' ' + y + ' (CSV)" data-key="' + key + '" data-fmt="CSV"', disabled: !canExport() }); }
    var donations = ui.table({ minW: '900px', rowClick: false, rows: c.donations, empty: 'No donations recorded in ' + y + '. Mark a withdrawal as "Donated it to a charity" in Review or Transactions.',
      columns: [
        { label: 'Date', render: function (d) { return '<span class="num whitespace-nowrap">' + CF.dateShort(d.date) + '</span>'; } },
        { label: 'Recipient', render: function (d) { return CF.esc(d.recipient || '—'); } },
        { label: 'Asset', render: function (d) { return CF.num(d.qty, 8) + ' ' + CF.esc(d.asset); } },
        { label: 'Fair market value', align: 'right', render: function (d) { return money(d.fmv); } },
        { label: 'Cost basis', align: 'right', render: function (d) { return money(d.basis); } },
        { label: 'Held', render: function (d) { return d.term === 'LONG' ? 'Over 1 year' : '1 year or less'; } },
        { label: 'Deduction', align: 'right', render: function (d) { return '<span class="font-medium text-slate-950">' + money(d.deduction) + '</span>'; } },
        { label: 'Form 8283', render: function (d) { return d.appraisal ? ui.status('Section B · appraisal needed', 'warn') : 'Section A'; } }
      ] });
    var gifts = ui.table({ minW: '760px', rowClick: false, rows: c.giftsSent, empty: 'No gifts sent in ' + y + '.',
      columns: [
        { label: 'Date', render: function (d) { return '<span class="num whitespace-nowrap">' + CF.dateShort(d.date) + '</span>'; } },
        { label: 'Recipient', render: function (d) { return CF.esc(d.recipient || '—'); } },
        { label: 'Asset', render: function (d) { return CF.num(d.qty, 8) + ' ' + CF.esc(d.asset); } },
        { label: 'Value', align: 'right', render: function (d) { return money(d.fmv); } },
        { label: 'Your basis (carries to recipient)', align: 'right', render: function (d) { return money(d.basis); } },
        { label: 'Form 709', render: function (d) { return d.form709 ? ui.status('Required · over $19,000', 'warn') : 'Not required'; } }
      ] });
    var thefts = ui.table({ minW: '640px', rowClick: false, rows: c.thefts, empty: 'No theft or scam losses recorded in ' + y + '.',
      columns: [
        { label: 'Date', render: function (d) { return '<span class="num whitespace-nowrap">' + CF.dateShort(d.date) + '</span>'; } },
        { label: 'Asset', render: function (d) { return CF.num(d.qty, 8) + ' ' + CF.esc(d.asset); } },
        { label: 'Your basis', align: 'right', render: function (d) { return money(d.loss); } },
        { label: 'Discovered in', render: function (d) { return '<select data-theft="' + d.txId + '" data-k="theftDiscoveredYear" class="cf-input" style="height:30px;width:auto"' + (canEdit() ? '' : ' disabled') + '>' + [0, 1, 2].map(function (k) { var yy = Number(d.date.slice(0, 4)) + k; return '<option value="' + yy + '"' + (yy === d.discoveredYear ? ' selected' : '') + '>' + yy + '</option>'; }).join('') + '</select>'; } },
        { label: 'Situation', render: function (d) { return '<div class="space-y-1 text-[12px]">' + [['theftProfitMotive', 'Held for investment', d.profitMotive], ['theftRecoveryPending', 'Still pursuing recovery', d.recoveryPending], ['theftPonzi', 'Ponzi-type scheme', d.ponzi]].map(function (o) { return '<label class="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" data-theft="' + d.txId + '" data-k="' + o[0] + '"' + (o[2] ? ' checked' : '') + (canEdit() ? '' : ' disabled') + '>' + o[1] + '</label>'; }).join('') + '</div>'; } },
        { label: 'Deductible in ' + y, align: 'right', render: function (d) { var note = { PERSONAL: 'Personal theft · not deductible', SAFE_HARBOR: 'Rev. Proc. 2009-20 safe harbor · ' + (d.recoveryPending ? '75%' : '95%'), DEFERRED: 'Deferred until recovery is resolved', DEDUCTIBLE: 'Form 4684 Section B' }[d.status]; return '<span class="font-medium text-slate-950 num">' + money(d.deductible) + '</span><span class="block text-[11px] text-mute">' + note + '</span>'; } }
      ] });
    var abandoned = ui.table({ minW: '560px', rowClick: false, rows: c.nondeductible || [], empty: 'No abandoned or worthless tokens recorded in ' + y + '.',
      columns: [
        { label: 'Date', render: function (d) { return '<span class="num whitespace-nowrap">' + CF.dateShort(d.date) + '</span>'; } },
        { label: 'Asset', render: function (d) { return CF.num(d.qty, 8) + ' ' + CF.esc(d.asset); } },
        { label: 'Account', render: function (d) { return acctName(d.accountId); } },
        { label: 'Basis given up', align: 'right', render: function (d) { return money(d.basis); } }
      ] });
    var foreign = ui.table({ minW: '640px', rowClick: false, rows: fa.accounts, empty: 'No accounts at exchanges outside the US.',
      columns: [
        { label: 'Account', render: function (a) { return '<span class="font-medium text-slate-950">' + CF.esc(a.name) + '</span><span class="block text-[12px] text-mute">' + CF.esc(a.location) + '</span>'; } },
        { label: 'Highest value in ' + y, align: 'right', render: function (a) { return money(a.max); } },
        { label: 'Value at year end', align: 'right', render: function (a) { return money(a.yearEnd); } }
      ], footer: fa.accounts.length ? '<tr><td class="px-3 py-2">All foreign accounts</td><td class="px-3 py-2 text-right num">' + money(fa.aggregateMax) + '</td><td></td></tr>' : '' });
    var holdT = ui.table({ minW: '640px', rowClick: false, rows: hold.sort(function (a, b) { return b.value - a.value; }), empty: 'No holdings.',
      columns: [
        { label: 'Account', render: function (h) { return acctName(h.accountId); } },
        { label: 'Asset', render: function (h) { return ui.asset(h.asset); } },
        { label: 'Quantity', align: 'right', render: function (h) { return CF.num(h.qty, 8); } },
        { label: 'Value', align: 'right', render: function (h) { return money(h.value); } },
        { label: 'Cost basis', align: 'right', render: function (h) { return money(h.basis); } }
      ] });
    var html = head(x, 'other') + '<div class="space-y-10">' +
      sec('Donations', 'Form 8283 and Schedule A', dl('Donations and gifts', 'donations'), donations + (c.donations.length ? '<p class="mt-2 text-[12px] text-mute">Crypto held over a year is deductible at fair market value, otherwise at the lower of value or basis. Over $5,000 needs a qualified appraisal (Section B). Only if you itemize.</p>' : '')) +
      sec('Gifts sent', 'Form 709', '', gifts) +
      sec('Theft and scam losses', 'Form 4684 Section B', '', thefts + '<p class="mt-2 text-[12px] text-mute">Theft of crypto you held for investment, including phishing, compromised accounts and fake platforms, can be deductible in the year you discover it, once there is no reasonable prospect of recovery (IRS CCA 202511015). While you are still pursuing recovery the loss is deferred. Ponzi-type schemes can use the Rev. Proc. 2009-20 safe harbor. Theft of crypto not held for profit, and lost keys with no theft, are not deductible.</p>') +
      sec('Abandoned or worthless tokens', 'No current deduction', '', abandoned + '<p class="mt-2 text-[12px] text-mute">Abandoning a token is not a sale or exchange, so it does not go on Form 8949 (CCA 202302011). If a token can still be sold, selling it, even for a fraction of a cent, records a deductible capital loss instead.</p>') +
      sec('Foreign accounts', 'FBAR and Form 8938', dl('Foreign accounts', 'foreign'), foreign + '<p class="mt-2 text-[12px] text-mute">' + (fa.fbar ? '<strong class="text-amber-800">Your foreign accounts were above $10,000 combined at some point in ' + y + '.</strong> ' : '') + 'FinCEN has not yet required crypto-only accounts on the FBAR, but many preparers report them. Form 8938 applies above $50,000 at year end ($75,000 at any time) for single filers in the US.</p>') +
      sec('Holdings at year end', CF.date(at), dl('Year-end holdings', 'holdings'), holdT) +
      '</div>';
    return { html: wrap(html), mount: function (app) {
      bindHead(root(app), x);
      root(app).addEventListener('change', function (e) {
        var el = e.target.closest('[data-theft]'); if (!el || !canEdit()) return;
        var id = el.getAttribute('data-theft'), k = el.getAttribute('data-k'), v = el.type === 'checkbox' ? el.checked : Number(el.value);
        var ty = Number((CF.txById(id) || {}).date.slice(0, 4));
        CF.requireOpen([ty, k === 'theftDiscoveredYear' ? v : y], function () {
          CF.withUndo('Theft loss updated', function () { CF.db.resolutions[id] = Object.assign({}, CF.db.resolutions[id]); CF.db.resolutions[id][k] = v; logActivity('Updated theft loss details for ' + id); });
        });
      });
    } };
  }

  function downloadsPage() {
    var x = ctx(), y = x.y;
    if (!CF.db.packageDownloads) CF.db.packageDownloads = [{ year: 2025, at: '2026-03-28T10:05:00Z', by: 'Morgan & Co. CPAs' }];
    var gen = (CF.db.reportGenerated || {})[y] || {};
    var lastPkg = CF.db.packageDownloads.filter(function (p) { return p.year === y; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var docs = [
      { key: 'package', name: 'CPA package', desc: 'Summary, Schedule D, Form 8949, income, method and donations in one document', fmt: 'PDF', last: gen.package || (lastPkg[0] && lastPkg[0].at) },
      { key: 'form8949', name: 'Form 8949', desc: 'Parts I and II, grouped by box', fmt: 'PDF' },
      { key: 'form8949', name: 'Form 8949', desc: 'One row per sale, for import into tax software', fmt: 'CSV' },
      { key: 'summary', name: 'Form 8949 summary statement', desc: 'Box totals plus the detail to attach or mail with Form 8453', fmt: 'PDF' },
      { key: 'scheduled', name: 'Schedule D', desc: 'Line totals from Form 8949, carryover included', fmt: 'PDF' },
      { key: 'income', name: 'Income report', desc: 'Schedule 1 and Schedule C income at fair market value', fmt: 'CSV' },
      { key: 'lots', name: 'Lot-level audit trail', desc: 'Acquisitions, transfers, disposals and basis', fmt: 'CSV' },
      y >= 2025 ? { key: 'recon', name: '1099-DA reconciliation', desc: 'Broker forms compared line by line', fmt: 'CSV' } : null,
      { key: 'donations', name: 'Donations and gifts', desc: 'Form 8283 and Form 709 details', fmt: 'CSV' },
      { key: 'foreign', name: 'Foreign accounts', desc: 'Highest and year-end values for FBAR and Form 8938', fmt: 'CSV' },
      { key: 'holdings', name: 'Year-end holdings', desc: 'Quantity, value and basis per account', fmt: 'CSV' },
      { key: 'ledger', name: 'Transaction ledger', desc: 'Every transaction in ' + y, fmt: 'CSV' },
      { key: 'method', name: 'Lot identification statement', desc: 'Default FIFO and the dated standing orders in effect, wallet-by-wallet', fmt: 'PDF' }
    ].filter(Boolean);
    var viewOnly = !canExport();
    var lockedPlan = locked();
    var table = ui.table({
      rowClick: false, minW: '720px', rows: docs,
      columns: [
        { label: 'Document', render: function (d) { return '<span class="font-medium text-slate-950">' + d.name + '</span><span class="block text-[12px] text-mute">' + d.desc + '</span>'; } },
        { label: 'Format', render: function (d) { return ui.tag(d.fmt); } },
        { label: 'Last generated', tdCls: 'whitespace-nowrap', render: function (d) { var v = d.last || gen[d.key]; return v ? CF.dateTime(v) : '<span class="text-mute">Not generated yet</span>'; } },
        { label: '', align: 'right', tdCls: 'whitespace-nowrap', render: function (d) {
          if (lockedPlan) return '<span class="inline-flex items-center gap-2 text-[13px] text-mute">' + CF.icon('lock', 'w-3.5 h-3.5') + 'Paid plans · <a href="#/settings/billing" class="text-em-dark font-medium hover:underline">Compare plans</a></span>';
          if (viewOnly) return '<span class="text-[13px] text-mute">View only</span>';
          return '<button type="button" data-dl="' + d.name + ' ' + y + ' (' + d.fmt + ')" data-key="' + d.key + '" data-fmt="' + d.fmt + '" class="text-[13px] font-medium text-em-dark hover:underline inline-flex items-center gap-1.5">' + CF.icon('download', 'w-3.5 h-3.5') + 'Download</button>';
        } }
      ]
    });
    var prev = CF.db.packageDownloads.filter(function (p) { return p.year === y; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var html = head(x, 'downloads') +
      '<div class="space-y-10">' +
      '<section>' + table + (x.r.estimate && x.r.reviewCount ? '<p class="mt-2 text-[12px] text-mute">Documents are labelled as estimates until open review items are resolved.</p>' : '') + '</section>' +
      '<section>' + ui.section('Previous package downloads') + ui.table({
        rowClick: false, rows: prev, empty: 'No packages downloaded for ' + y + ' yet.',
        columns: [
          { label: 'Downloaded', render: function (p) { return CF.dateTime(p.at); } },
          { label: 'By', render: function (p) { return CF.esc(p.by); } },
          { label: 'Tax year', align: 'right', render: function (p) { return String(p.year); } }
        ]
      }) + '</section>' +
      '</div>';
    return { html: wrap(html), mount: function (app) { bindHead(root(app), x); } };
  }

  function changesPage() {
    var x = ctx(), y = x.y;
    if (!x.filed) { setTimeout(function () { CF.go('/reports'); }, 0); return ''; }
    var d = x.drift;
    var table = ui.table({
      minW: '560px', rowClick: false, rows: d.rows,
      columns: [
        { label: 'Figure', render: function (r) { return '<span class="font-medium text-slate-950">' + r.label + '</span>'; } },
        { label: 'As filed', align: 'right', render: function (r) { return money(r.filed); } },
        { label: 'Current', align: 'right', render: function (r) { return money(r.now); } },
        { label: 'Difference', align: 'right', render: function (r) { return Math.abs(r.diff) < 0.01 ? '<span class="text-mute">—</span>' : '<span class="num font-medium text-amber-800">' + (r.diff > 0 ? '+' : '−') + CF.money(Math.abs(r.diff)) + '</span>'; } }
      ]
    });
    var amending = CF.amending(y);
    var html = head(x, 'changes') +
      '<div class="mb-6">' + (amending ? ui.banner('warn', '<strong>Amendment open since ' + CF.date(x.filed.amendment.openedAt) + '.</strong> ' + y + ' can be edited, and every change below is a difference from the filed return. When the amended return is filed, lock the year again with the new figures. <button type="button" data-close-amend class="ml-1 font-medium underline underline-offset-2">Mark amended return as filed</button>') : ui.banner('info', '<strong>' + y + ' is filed and locked.</strong> Transactions in this year cannot be edited directly. To change them, start an amendment; the window closes ' + CF.date(CF.statuteDate(y)) + '. <button type="button" data-start-amend class="ml-1 font-medium underline underline-offset-2">Start an amendment</button>')) + '</div>' +
      '<div class="space-y-8">' +
      '<section>' + ui.kv([
        ['Filed', CF.date(x.filed.filedAt) + (x.filed.amendedFiledAt ? ' · amended return filed ' + CF.date(x.filed.amendedFiledAt) : '')],
        ['Lot identification', CF.esc(CF.tax.orderSummary(y))],
        ['Amendment window closes', CF.date(CF.statuteDate(y))],
        ['Status', d.changed ? ui.status('Changed since filing', 'warn') : ui.status('No changes since filing', 'good')]
      ], { boxed: true }) + '</section>' +
      '<section>' + ui.section('Filed vs current', { actions: ui.btn(CF.icon('download', 'w-4 h-4') + 'Difference report', { size: 'sm', data: 'data-dl="Difference report ' + y + ' (PDF)" data-key="diff" data-fmt="PDF"', disabled: !canExport() }) }) + table + '</section>' +
      '<section>' + ui.section('Changed sales on Form 8949', { actions: d.lines.length ? ui.btn(CF.icon('download', 'w-4 h-4') + 'Amended package (CSV)', { size: 'sm', data: 'data-dl="Amended Form 8949 ' + y + ' (CSV)" data-key="amended" data-fmt="CSV"', disabled: !canExport() }) : '' }) + ui.table({
        minW: '820px', rowClick: false, rows: d.lines, empty: 'No sale changed since you filed.',
        columns: [
          { label: 'Change', render: function (l) { return l.change === 'ADDED' ? ui.status('Added', 'info') : l.change === 'REMOVED' ? ui.status('Removed', 'bad') : ui.status('Changed', 'warn'); } },
          { label: 'Sale', render: function (l) { var z = l.after || l.before; return '<span class="font-medium text-slate-950">' + CF.num(z.qty, 8) + ' ' + CF.esc(l.asset) + '</span><span class="block text-[12px] text-mute">Sold ' + CF.date(l.sold) + ' · box ' + z.box + '</span>'; } },
          { label: 'Filed gain', align: 'right', render: function (l) { return l.before ? fpm(l.before.gain) : '<span class="text-mute">—</span>'; } },
          { label: 'Revised gain', align: 'right', render: function (l) { return l.after ? fpm(l.after.gain) : '<span class="text-mute">—</span>'; } },
          { label: 'Difference', align: 'right', render: function (l) { var df = (l.after ? l.after.gain : 0) - (l.before ? l.before.gain : 0); return '<span class="num font-medium ' + (df > 0 ? 'text-red-700' : 'text-em-dark') + '">' + (df > 0 ? '+' : '−') + CF.money(Math.abs(df)) + '</span>'; } }
        ]
      }) + (d.changed ? '<p class="mt-3 text-[13px] text-mute">If the change affects tax owed, file Form 1040-X with the revised Form 8949 and Schedule D. The amended package lists every changed line with filed and revised figures.</p>' : '') + '</section>' +
      '</div>';
    return { html: wrap(html), mount: function (app) { bindHead(root(app), x); } };
  }

  CF.renderMethodSection = function (year) {
    var y = year || CF.year();
    var el0 = CF.db.elections[y] || {};
    var filed = CF.db.filings[y] || null;
    var orders = CF.tax.standingOrders().slice().sort(function (a, b) { return a.effectiveFrom < b.effectiveFrom ? 1 : -1; });
    var today = CF.NOW.slice(0, 10);
    var cmp = CF.tax.compareMethods(y);
    var fifoTax = CF.tax.estimateTax((cmp.find(function (m) { return m.method === 'FIFO'; }) || cmp[0]).totals, y);
    var current = ui.kv([
      ['Default', 'FIFO applies to every sale not covered by a standing order recorded before it'],
      ['Scope', y < 2025 && CF.tax.universalBefore2025() ? 'Universal · all wallets pooled (allowed before 2025)' : CF.explain('per-wallet', 'Wallet-by-wallet') + (y >= 2025 && CF.tax.universalBefore2025() ? ' · <a href="#/settings/safe-harbor" class="underline underline-offset-2">safe harbor allocation</a>' : '')],
      ['In effect for ' + y, CF.esc(CF.tax.orderSummary(y))],
      ['Status', filed ? ui.status('Locked · filed ' + CF.date(filed.filedAt), 'neutral') : el0.electedAt ? ui.status('Reviewed ' + CF.date(el0.electedAt), 'good') : ui.status('Not reviewed yet', 'warn')]
    ]);
    var orderTable = orders.length ? ui.table({
      minW: '720px', rowClick: false, dense: true, rows: orders,
      columns: [
        { label: 'Account', render: function (o) { var a = o.accountId ? CF.account(o.accountId) : null; return '<span class="font-medium text-slate-950">' + (a ? CF.esc(a.name) : 'All accounts') + '</span>' + (a && a.broker1099 ? ' ' + ui.tag('1099-DA', 'neutral') : ''); } },
        { label: 'Lot order', render: function (o) { return CF.tax.orderLabel(o.method); } },
        { label: 'Applies to sales from', render: function (o) { return CF.date(o.effectiveFrom) + (o.revokedAt ? ' <span class="text-mute">until ' + CF.date(o.revokedAt) + '</span>' : ''); } },
        { label: 'Recorded', render: function (o) { return '<span class="text-mute">' + CF.date(o.recordedAt) + (o.recordedBy ? ' · ' + CF.esc(o.recordedBy) : '') + '</span>'; } },
        { label: 'Broker', render: function (o) { var a = o.accountId ? CF.account(o.accountId) : null; if (!a || !a.broker1099) return '<span class="text-mute">—</span>'; return o.brokerNotified ? ui.status('Instruction given', 'good') : ui.status('Not sent to broker', 'warn') + (canEdit() && !o.revokedAt ? ' <button type="button" data-broker-sent="' + o.id + '" class="ml-1 text-[12px] text-slate-700 underline underline-offset-2">Mark as sent</button>' : ''); } },
        { label: '', align: 'right', render: function (o) { return o.revokedAt || !canEdit() ? '' : '<button type="button" data-revoke-order="' + o.id + '" class="text-[13px] text-slate-700 underline underline-offset-2">End from today</button>'; } }
      ]
    }) : '<div class="border border-dashed border-line rounded px-4 py-6 text-center text-[13px] text-mute">No standing orders. Every sale uses FIFO.</div>';
    var form = !canEdit() ? '' : '<form data-order-form class="mt-4 border border-line rounded p-4 grid md:grid-cols-[1fr_1fr_auto] gap-3 items-end">' +
      ui.field('Account', '<select name="accountId" class="cf-input"><option value="">All accounts</option>' + CF.db.accounts.map(function (a) { return '<option value="' + a.id + '">' + CF.esc(a.name) + '</option>'; }).join('') + '</select>') +
      ui.field('Lot order', '<select name="method" class="cf-input">' + ['FIFO', 'HIFO', 'LIFO'].map(function (m) { return '<option value="' + m + '">' + CF.tax.orderLabel(m) + '</option>'; }).join('') + '</select>') +
      ui.btn('Record standing order', { kind: 'primary', type: 'submit' }) +
      '<p class="md:col-span-3 text-[12px] text-mute">Applies to sales from ' + CF.date(today) + ' onward. Orders cannot be backdated: lots must be identified at or before each sale. For broker accounts, give the broker the same instruction so the 1099-DA matches.</p></form>';
    var table = ui.table({
      minW: '700px', rowClick: false, dense: true, rows: cmp,
      columns: [
        { label: 'Lot order', render: function (m) { return '<span class="font-medium text-slate-950">' + CF.tax.orderLabel(m.method) + '</span>'; } },
        { label: 'Short-term', align: 'right', render: function (m) { return pm(m.totals.st); } },
        { label: 'Long-term', align: 'right', render: function (m) { return pm(m.totals.lt); } },
        { label: 'Net', align: 'right', render: function (m) { return pm(m.totals.net); } },
        { label: 'Estimated tax', align: 'right', render: function (m) { return money(CF.tax.estimateTax(m.totals, y)); } },
        { label: 'vs FIFO', align: 'right', render: function (m) { if (m.method === 'FIFO') return '<span class="text-mute">—</span>'; var d = CF.tax.estimateTax(m.totals, y) - fifoTax; return '<span class="num ' + (d < 0 ? 'text-em-dark' : d > 0 ? 'text-red-700' : 'text-slate-950') + '">' + (d > 0 ? '+' : d < 0 ? '−' : '') + CF.money(Math.abs(d)) + '</span>'; } }
      ]
    });
    var brokerWarn = orders.filter(function (o) { var a = o.accountId ? CF.account(o.accountId) : null; return !o.revokedAt && o.method !== 'FIFO' && a && a.broker1099 && !o.brokerNotified; });
    var html = '<div data-method-section="' + y + '">' +
      ui.banner('info', '<strong>There is no yearly method election for crypto.</strong> FIFO applies unless specific lots were identified at or before each sale, for example through a standing order. A standing order only affects sales made after you record it.') +
      (brokerWarn.length ? '<div class="mt-3">' + ui.banner('warn', '<strong>' + brokerWarn.map(function (o) { return CF.account(o.accountId).name; }).join(' and ') + ' will report basis with FIFO.</strong> Your standing order is recorded here but not with the broker, so Form 8949 will need code B adjustments. Give the broker the same instruction, then mark it as sent.') + '</div>' : '') +
      '<div class="mt-5">' + current + '</div>' +
      '<h3 class="mt-8 mb-2 text-[13px] font-semibold text-slate-950">Standing orders</h3>' + orderTable + form +
      '<h3 class="mt-8 mb-1 text-[13px] font-semibold text-slate-950">Illustration · ' + y + ' sales under each lot order</h3>' +
      '<p class="mb-2 text-[12px] text-mute">For planning future standing orders only. Sales already made keep the order that was in effect when they happened.</p>' + table +
      (filed ? '' : '<div class="mt-5 flex flex-wrap items-center gap-3">' + ui.btn(el0.electedAt ? 'Reviewed ' + CF.date(el0.electedAt) : 'Mark lot identification as reviewed for ' + y, { kind: el0.electedAt ? 'secondary' : 'primary', data: 'data-review-method', disabled: !canEdit() || !!el0.electedAt }) + '</div>') +
      '</div>';
    return {
      html: html,
      mount: function (host) {
        var sec = host.querySelector('[data-method-section="' + y + '"]') || host;
        var frm = sec.querySelector('[data-order-form]');
        if (frm) frm.addEventListener('submit', function (e) {
          e.preventDefault(); if (!canEdit()) return;
          var d = CF.formData(frm), prev = JSON.stringify(CF.db.standingOrders || []);
          var a = d.accountId ? CF.account(d.accountId) : null;
          CF.db.standingOrders = CF.db.standingOrders || [];
          CF.db.standingOrders.push({ id: 'so' + Date.now(), accountId: d.accountId || null, method: d.method, effectiveFrom: today + 'T00:00:00Z', recordedAt: CF.NOW, recordedBy: (CF.me() || {}).firstName ? CF.me().firstName + ' ' + CF.me().lastName : '', brokerNotified: false });
          logActivity('Recorded standing order: ' + CF.tax.orderLabel(d.method) + ' for ' + (a ? a.name : 'all accounts') + ' from ' + CF.date(today));
          CF.save(); CF.render();
          CF.toastUndo('Standing order recorded from ' + CF.date(today), function () { CF.db.standingOrders = JSON.parse(prev); CF.save(); CF.render(); });
        });
        sec.addEventListener('click', function (e) {
          var bs = e.target.closest('[data-broker-sent]');
          if (bs && canEdit()) {
            var ob = CF.db.standingOrders.find(function (x) { return x.id === bs.getAttribute('data-broker-sent'); });
            if (ob) { ob.brokerNotified = true; ob.brokerNotifiedAt = CF.NOW; logActivity('Marked standing order as given to ' + CF.account(ob.accountId).name); CF.save(); CF.render(); CF.toast('Broker instruction recorded'); }
            return;
          }
          var r = e.target.closest('[data-revoke-order]');
          if (r && canEdit()) {
            var o = CF.db.standingOrders.find(function (x) { return x.id === r.getAttribute('data-revoke-order'); });
            if (!o) return;
            o.revokedAt = today + 'T00:00:00Z';
            logActivity('Ended standing order for ' + (o.accountId ? CF.account(o.accountId).name : 'all accounts') + ' from ' + CF.date(today));
            CF.save(); CF.render(); CF.toast('Standing order ends today. Later sales use FIFO unless another order applies.');
            return;
          }
          if (e.target.closest('[data-review-method]')) {
            if (!canEdit() || filed) return;
            var e2 = CF.db.elections[y] = CF.db.elections[y] || { scope: 'WALLET' };
            e2.electedAt = CF.NOW;
            logActivity('Reviewed lot identification for tax year ' + y);
            CF.save(); CF.render(); CF.toast('Lot identification reviewed for ' + y);
          }
        });
      }
    };
  };

  function planningPage(p, q) {
    var y = CF.year();
    if (CF.isFiled(y) || y !== 2026) {
      var html0 = ui.page({ title: 'Planning', subtitle: 'Tax year ' + y }) +
        ui.empty('Planning is for the current tax year', 'Tax year ' + y + (CF.isFiled(y) ? ' is filed.' : ' is closed.'), y !== 2026 ? ui.btn('Switch to 2026', { kind: 'primary', id: 'go-2026' }) : '');
      return { html: wrap(html0), mount: function (app) { root(app).addEventListener('click', function (e) { if (e.target.closest('#go-2026')) CF.setYear(2026); }); } };
    }
    var tab = ['assets', 'harvest', 'soon', 'wash', 'payments'].indexOf(q.tab) >= 0 ? q.tab : 'assets';
    var base26 = CF.tax.compute(2026).totals;
    function taxDelta(dst, dlt) { var t2 = {}; for (var k in base26) t2[k] = base26[k]; t2.st = base26.st + dst; t2.lt = base26.lt + dlt; t2.net = t2.st + t2.lt; return CF.tax.estimate(t2, 2026).total - CF.tax.estimate(base26, 2026).total; }
    var daysLeft = Math.max(0, Math.ceil((Date.UTC(2027, 0, 1) - Date.parse(CF.NOW)) / DAY));
    var hold = CF.tax.holdingsNow();
    var flat = [];
    hold.forEach(function (h) { h.lots.forEach(function (l) { flat.push({ h: h, l: l, key: h.accountId + '|' + l.lot.id }); }); });
    var ug = flat.reduce(function (s, f) { return s + Math.max(0, f.l.unrealized); }, 0);
    var ul = flat.reduce(function (s, f) { return s + Math.min(0, f.l.unrealized); }, 0);
    var harvest = flat.filter(function (f) { return f.l.unrealized < -1; }).sort(function (a, b) { return a.l.unrealized - b.l.unrealized; });
    var harvestable = harvest.reduce(function (s, f) { return s + f.l.unrealized; }, 0);
    var soon = flat.filter(function (f) { return f.l.term === 'SHORT' && f.l.unrealized > 0 && f.l.daysToLong <= 90; }).sort(function (a, b) { return a.l.daysToLong - b.l.daysToLong; });
    var byAsset = {};
    hold.forEach(function (h) {
      var a = byAsset[h.asset] || (byAsset[h.asset] = { asset: h.asset, qty: 0, value: 0, basis: 0, unrealized: 0, st: 0, lt: 0 });
      a.qty += h.qty; a.value += h.value; a.basis += h.basis; a.unrealized += h.unrealized;
      h.lots.forEach(function (l) { if (l.term === 'LONG') a.lt += l.unrealized; else a.st += l.unrealized; });
    });
    var assets = Object.keys(byAsset).map(function (k) { return byAsset[k]; }).sort(function (a, b) { return b.value - a.value; });

    var content;
    if (tab === 'assets') {
      content = '<section class="mb-6 bg-white border border-line rounded p-4"><h3 class="text-[14px] font-semibold text-slate-950 mb-2">Unrealized gain or loss by asset</h3><div data-assetchart></div></section>' + ui.table({
        minW: '760px', rowClick: false, rows: assets,
        columns: [
          { label: 'Asset', render: function (a) { return ui.asset(a.asset); } },
          { label: 'Quantity', align: 'right', render: function (a) { return CF.num(a.qty, 6); } },
          { label: 'Value', align: 'right', render: function (a) { return money(a.value); } },
          { label: 'Cost basis', align: 'right', render: function (a) { return money(a.basis); } },
          { label: 'Unrealized', align: 'right', render: function (a) { return ui.amount(a.unrealized); } },
          { label: 'Short-term part', align: 'right', render: function (a) { return ui.amount(a.st); } },
          { label: 'Long-term part', align: 'right', render: function (a) { return ui.amount(a.lt); } }
        ]
      });
    } else if (tab === 'harvest') {
      content = ui.table({
        minW: '820px', rowClick: false, rows: harvest, empty: 'No lots are currently at a loss.',
        columns: [
          { label: '', width: '36px', render: function (f) { return '<input type="checkbox" data-h="' + CF.esc(f.key) + '" class="accent-slate-900" aria-label="Select lot">'; } },
          { label: 'Asset', render: function (f) { return ui.asset(f.h.asset); } },
          { label: 'Account', render: function (f) { return acctName(f.h.accountId); } },
          { label: 'Acquired', tdCls: 'whitespace-nowrap', render: function (f) { return '<span class="num">' + CF.dateShort(f.l.lot.acquired) + '</span>'; } },
          { label: 'Quantity', align: 'right', render: function (f) { return CF.num(f.l.lot.qty, 8); } },
          { label: 'Value', align: 'right', render: function (f) { return money(f.l.value); } },
          { label: 'Cost basis', align: 'right', render: function (f) { return money(f.l.lot.qty * f.l.lot.unit); } },
          { label: 'Unrealized loss', align: 'right', render: function (f) { return ui.amount(f.l.unrealized); } },
          { label: 'Term', render: function (f) { return f.l.term === 'LONG' ? 'Long-term' : 'Short-term'; } }
        ]
      }) + '<div class="mt-3 flex flex-wrap items-center gap-3"><div data-hsum class="text-[14px] text-slate-700"></div><span class="flex-1"></span>' + ui.btn('Download plan (CSV)', { size: 'sm', data: 'data-hplancsv', disabled: true }) + ui.btn('Save plan', { size: 'sm', kind: 'primary', data: 'data-hplan', disabled: true || !canEdit() }) + '</div>' +
        (CF.db.harvestPlan ? '<p class="mt-3 text-[13px] text-mute">Saved plan from ' + CF.dateTime(CF.db.harvestPlan.at) + ': ' + plural(CF.db.harvestPlan.keys.length, 'lot') + ', ' + money(CF.db.harvestPlan.realized) + ' realized, about ' + money(CF.db.harvestPlan.saving) + ' less tax. <button type="button" data-hclear class="underline underline-offset-2">Clear</button></p>' : '');
    } else if (tab === 'wash') {
      var ws = CF.tax.washSales(2026);
      content = '<div class="mb-4">' + ui.banner('info', 'The wash-sale rule does not apply to crypto under current law. This shows which 2026 losses would be limited if it is extended, so you can plan repurchases.') + '</div>' + ui.table({
        minW: '760px', rowClick: false, rows: ws, empty: 'No 2026 losses were followed or preceded by a repurchase within 30 days.',
        columns: [
          { label: 'Sale at a loss', render: function (w) { return '<span class="font-medium text-slate-950">' + CF.num(w.disposal.qty, 8) + ' ' + CF.esc(w.disposal.asset) + '</span><span class="block text-[12px] text-mute">' + CF.date(w.disposal.sold) + ' · ' + acctName(w.disposal.accountId) + '</span>'; } },
          { label: 'Loss', align: 'right', render: function (w) { return ui.amount(w.disposal.gain); } },
          { label: 'Repurchases within 30 days', render: function (w) { return w.repurchases.map(function (b) { return CF.dateShort(b.date) + ' · ' + CF.num(b.amount, 6) + ' in ' + acctName(b.accountId); }).join('<br>'); } },
          { label: 'Would be disallowed', align: 'right', render: function (w) { return '<span class="font-medium text-slate-950">' + money(w.wouldDisallow) + '</span>'; } }
        ]
      });
    } else if (tab === 'payments') {
      var est26 = CF.tax.estimate(base26, 2026).federal, est25 = CF.tax.estimate(CF.tax.compute(2025).totals, 2025).federal;
      var hi = ((CF.db.taxProfile || {}).otherIncome || 0) > 150000;
      var req = Math.min(est26 * 0.9, est25 * (hi ? 1.1 : 1));
      CF.db.estPayments = CF.db.estPayments || {}; var paid = CF.db.estPayments[2026] = CF.db.estPayments[2026] || {};
      var qs = [['Q1', '2026-04-15', 'Jan 1 – Mar 31'], ['Q2', '2026-06-15', 'Apr 1 – May 31'], ['Q3', '2026-09-15', 'Jun 1 – Aug 31'], ['Q4', '2027-01-15', 'Sep 1 – Dec 31']];
      content = ui.figures([
        { label: 'Extra 2026 federal tax from crypto', value: money(est26) },
        { label: 'Suggested set-aside', value: money(req), sub: 'Crypto share only. The penalty safe harbor (90% of 2026, or ' + (hi ? '110%' : '100%') + ' of 2025) is based on your total tax after withholding' },
        { label: 'Paid so far', value: money(Object.keys(paid).reduce(function (s0, k) { return s0 + (Number(paid[k]) || 0); }, 0)) },
        { label: 'Next due', value: (qs.find(function (q0) { return q0[1] >= CF.NOW.slice(0, 10); }) || qs[3])[0], sub: CF.date((qs.find(function (q0) { return q0[1] >= CF.NOW.slice(0, 10); }) || qs[3])[1] + 'T12:00:00Z') }
      ]) + '<div class="mt-6">' + ui.table({
        minW: '720px', rowClick: false, rows: qs,
        columns: [
          { label: 'Payment', render: function (r) { return '<span class="font-medium text-slate-950">' + r[0] + '</span><span class="block text-[12px] text-mute">Covers ' + r[2] + '</span>'; } },
          { label: 'Due', render: function (r) { return '<span class="whitespace-nowrap">' + CF.date(r[1] + 'T12:00:00Z') + '</span>'; } },
          { label: 'Suggested', align: 'right', render: function () { return money(req / 4); } },
          { label: 'Paid', align: 'right', render: function (r) { return '<input type="number" min="0" step="any" data-estpay="' + r[0] + '" value="' + (paid[r[0]] != null ? paid[r[0]] : '') + '" class="cf-input num text-right inline-block" style="height:32px;width:120px"' + (canEdit() ? '' : ' disabled') + '>'; } },
          { label: 'Status', render: function (r) { var pv = Number(paid[r[0]]) || 0; return pv >= req / 4 - 0.5 ? ui.status('Paid', 'good') : r[1] < CF.NOW.slice(0, 10) ? ui.status(pv ? 'Underpaid' : 'Missed', 'bad') : ui.status('Upcoming', 'muted'); } }
        ]
      }) + '</div><p class="mt-3 text-[12px] text-mute">Pay at IRS Direct Pay with Form 1040-ES. These amounts cover the extra tax from crypto only. Whether you meet the underpayment safe harbor depends on your total tax and withholding for the whole return, so confirm the quarterly amounts with your preparer.</p>';
    } else {
      content = ui.table({
        minW: '720px', rowClick: false, rows: soon, empty: 'No lots with a gain turn long-term in the next 90 days.',
        columns: [
          { label: 'Asset', render: function (f) { return ui.asset(f.h.asset); } },
          { label: 'Account', render: function (f) { return acctName(f.h.accountId); } },
          { label: 'Quantity', align: 'right', render: function (f) { return CF.num(f.l.lot.qty, 8); } },
          { label: 'Unrealized gain', align: 'right', render: function (f) { return ui.amount(f.l.unrealized); } },
          { label: 'Long-term on', tdCls: 'whitespace-nowrap', render: function (f) { return '<span class="num">' + CF.date(new Date(Date.parse(CF.NOW) + f.l.daysToLong * DAY).toISOString()) + '</span>'; } },
          { label: 'Days left', align: 'right', render: function (f) { return CF.int(f.l.daysToLong); } }
        ]
      });
    }

    var html = wrap(
      ui.page({
        title: 'Planning', subtitle: 'Tax year 2026 · estimates at current prices',
        actions: ui.btn('Simulate sale', { kind: 'primary', data: 'data-sim', disabled: !assets.length })
      }) +
      ui.figures([
        { label: 'Unrealized gain', value: money(ug), tone: ug > 0 ? 'gain' : null },
        { label: 'Unrealized loss', value: money(ul), tone: ul < 0 ? 'loss' : null },
        { label: 'Harvestable loss', value: money(harvestable), sub: plural(harvest.length, 'lot') },
        { label: 'Days left in 2026', value: CF.int(daysLeft) }
      ]) +
      '<div class="mt-8 mb-5">' + ui.tabs([
          { key: 'assets', label: 'By asset', href: '#/planning' },
          { key: 'harvest', label: 'Loss harvesting', href: '#/planning?tab=harvest', count: harvest.length },
          { key: 'soon', label: 'Turning long-term', href: '#/planning?tab=soon', count: soon.length },
          { key: 'wash', label: 'Wash-sale check', href: '#/planning?tab=wash' },
          { key: 'payments', label: 'Estimated payments', href: '#/planning?tab=payments' }
        ], tab) + '</div>' + content
    );

    function hsum(r) {
      var box = r.querySelector('[data-hsum]'); if (!box) return;
      var sel = Array.prototype.map.call(r.querySelectorAll('[data-h]:checked'), function (i) { return i.getAttribute('data-h'); });
      var pb = r.querySelector('[data-hplan]'), pc = r.querySelector('[data-hplancsv]');
      if (pb) pb.disabled = !sel.length || !canEdit(); if (pc) pc.disabled = !sel.length;
      if (!sel.length) { box.innerHTML = ''; return; }
      var st = 0, lt = 0;
      harvest.forEach(function (f) { if (sel.indexOf(f.key) >= 0) { if (f.l.term === 'LONG') lt += f.l.unrealized; else st += f.l.unrealized; } });
      var saving = -taxDelta(st, lt);
      r._plan = { keys: sel, realized: Math.round((st + lt) * 100) / 100, saving: Math.round(saving * 100) / 100 };
      box.innerHTML = '<span class="font-medium text-slate-950">' + plural(sel.length, 'lot') + ' selected</span> · realizes <span class="num text-slate-950">' + money(st + lt) + '</span> · estimated tax saving <span class="num text-slate-950">' + CF.money(saving) + '</span>';
    }

    function openSim() {
      var simAssets = assets.filter(function (a) { return a.asset !== 'USDC'; }).map(function (a) { return a.asset; });
      var simAsset = simAssets[0] || (assets[0] && assets[0].asset);
      function accountsFor(asset) { return hold.filter(function (h) { return h.asset === asset && h.qty > 1e-9; }); }
      var simAcc = (accountsFor(simAsset)[0] || {}).accountId;
      function simHold() { return hold.find(function (h) { return h.asset === simAsset && h.accountId === simAcc; }); }
      var h0 = simHold();
      CF.drawer({
        eyebrow: 'Planning', title: 'Simulate sale', subtitle: 'Gain and extra tax for each method at current prices, after fees.', wide: true,
        body: '<div class="grid sm:grid-cols-3 gap-4">' +
          ui.field('Asset', ui.select('simAsset', simAssets.map(function (a) { return { value: a, label: a }; }), simAsset)) +
          ui.field('Account', '<span data-simacc>' + ui.select('simAcc', accountsFor(simAsset).map(function (h) { return { value: h.accountId, label: CF.account(h.accountId) ? CF.account(h.accountId).name : h.accountId }; }), simAcc) + '</span>') +
          ui.field('Quantity', ui.input('simQty', { type: 'number', value: h0 ? Math.round(h0.qty * 0.25 * 1e6) / 1e6 : 0, attrs: 'step="any" min="0"' }), '<span data-simmax></span>') +
          ui.field('Trading fee (%)', ui.input('simFee', { type: 'number', value: 0.6, attrs: 'step="0.1" min="0" max="5"' })) +
          '</div><div class="mt-6" data-simout></div>',
        footer: ui.btn('Close', { data: 'data-close' }),
        mount: function (el) {
          function simulate() {
            var out = el.querySelector('[data-simout]');
            var h = simHold();
            var maxEl = el.querySelector('[data-simmax]');
            if (!h) { out.innerHTML = ''; return; }
            if (maxEl) maxEl.textContent = 'Held: ' + CF.num(h.qty, 8) + ' ' + simAsset;
            var qn = parseFloat(el.querySelector('[name="simQty"]').value) || 0;
            if (qn <= 0) { out.innerHTML = '<p class="text-[13px] text-mute">Enter a quantity.</p>'; return; }
            if (qn > h.qty + 1e-9) { out.innerHTML = '<p class="text-[13px] text-amber-800">Only ' + CF.num(h.qty, 8) + ' ' + simAsset + ' held in this account.</p>'; return; }
            function run(order) {
              var lots = h.lots.map(function (l) { return { qty: l.lot.qty, unit: l.lot.unit, acquired: l.lot.acquired, term: l.term }; });
              if (order === 'HIFO') lots.sort(function (a, b) { return b.unit - a.unit; }); else lots.sort(function (a, b) { return a.acquired < b.acquired ? -1 : 1; });
              if (order === 'LIFO') lots.sort(function (a, b) { return a.acquired < b.acquired ? 1 : -1; });
              var feePct = Math.max(0, parseFloat((el.querySelector('[name="simFee"]') || {}).value) || 0) / 100;
              var need = qn, basis = 0, st = 0, lt = 0;
              lots.forEach(function (l) { if (need <= 1e-12) return; var take = Math.min(l.qty, need); need -= take; basis += take * l.unit; var g = take * (h.price * (1 - feePct) - l.unit); if (l.term === 'LONG') lt += g; else st += g; });
              return { method: order, proceeds: qn * h.price, fee: qn * h.price * feePct, basis: basis, st: st, lt: lt, tax: taxDelta(st, lt) };
            }
            var electedM = CF.tax.methodFor(simAcc, CF.NOW);
            var rs = [run('FIFO'), run('HIFO'), run('LIFO')];
            var mine = rs.find(function (s0) { return s0.method === electedM; }) || rs[0];
            var best = rs.reduce(function (a0, b0) { return b0.tax < a0.tax ? b0 : a0; });
            var diff = mine.tax - best.tax;
            out.innerHTML = ui.table({
              minW: '600px', rowClick: false, dense: true, rows: rs,
              columns: [
                { label: 'Method', render: function (s) { return '<span class="font-medium text-slate-950">' + CF.tax.orderLabel(s.method) + '</span>' + (s.method === electedM ? ' ' + ui.tag('Current order', 'neutral') : ''); } },
                { label: 'Proceeds', align: 'right', render: function (s) { return money(s.proceeds); } },
                { label: 'Fee', align: 'right', render: function (s) { return money(s.fee); } },
                { label: 'Cost basis', align: 'right', render: function (s) { return money(s.basis); } },
                { label: 'Short-term', align: 'right', render: function (s) { return ui.amount(s.st); } },
                { label: 'Long-term', align: 'right', render: function (s) { return ui.amount(s.lt); } },
                { label: 'Extra tax', align: 'right', render: function (s) { return money(s.tax); } }
              ]
            }) + '<p class="mt-3 text-[13px] text-mute">' + (diff > 0.5 ? methodLabel(best.method) + ' would save about <span class="num text-slate-950">' + CF.money(diff) + '</span> versus your current order (' + CF.tax.orderLabel(electedM) + '). To use it, record a standing order before you sell and give the broker the same instruction.' : 'Your current order (' + CF.tax.orderLabel(electedM) + ') gives the lowest tax for this sale.') + ' Includes federal, NIIT and state.</p>';
          }
          el.addEventListener('change', function (e) {
            if (e.target.name === 'simAsset') {
              simAsset = e.target.value;
              var accs = accountsFor(simAsset);
              simAcc = accs.length ? accs[0].accountId : null;
              el.querySelector('[data-simacc]').innerHTML = ui.select('simAcc', accs.map(function (h) { return { value: h.accountId, label: CF.account(h.accountId) ? CF.account(h.accountId).name : h.accountId }; }), simAcc);
              var hh = simHold(); el.querySelector('[name="simQty"]').value = hh ? Math.round(hh.qty * 0.25 * 1e6) / 1e6 : 0;
              simulate();
            }
            if (e.target.name === 'simAcc') { simAcc = e.target.value; simulate(); }
          });
          el.addEventListener('input', function (e) { if (e.target.name === 'simQty' || e.target.name === 'simFee') simulate(); });
          simulate();
        }
      });
    }

    return {
      html: html,
      mount: function (app) {
        var r = root(app);
        var ac = r.querySelector('[data-assetchart]');
        if (ac && CF.chart) {
          var rows = assets.filter(function (a) { return Math.abs(a.unrealized) >= 0.5; }).sort(function (a, b) { return b.unrealized - a.unrealized; }).map(function (a) {
            return { label: a.asset, value: Math.round(a.unrealized * 100) / 100, extra: [{ color: '#94A3B8', value: CF.money(a.value), label: 'value' }] };
          });
          CF.chart.diverging(ac, { rows: rows, label: 'Unrealized gain or loss by asset' });
        }
        r.addEventListener('change', function (e) {
          if (e.target.matches('[data-h]')) hsum(r);
          var ep = e.target.closest('[data-estpay]'); if (ep) { CF.db.estPayments[2026][ep.getAttribute('data-estpay')] = ep.value === '' ? null : Math.max(0, parseFloat(ep.value) || 0); CF.save(); CF.render(); }
        });
        r.addEventListener('click', function (e) {
          if (e.target.closest('[data-hplan]') && r._plan) { CF.db.harvestPlan = { keys: r._plan.keys, realized: r._plan.realized, saving: r._plan.saving, at: new Date().toISOString() }; logActivity('Saved a loss harvesting plan'); CF.save(); CF.render(); CF.toast('Plan saved'); }
          if (e.target.closest('[data-hclear]')) { delete CF.db.harvestPlan; CF.save(); CF.render(); }
          if (e.target.closest('[data-hplancsv]') && r._plan) { var rows = [['Asset', 'Account', 'Acquired', 'Quantity', 'Value USD', 'Cost basis USD', 'Unrealized USD', 'Term']]; harvest.forEach(function (f) { if (r._plan.keys.indexOf(f.key) >= 0) rows.push([f.h.asset, (CF.account(f.h.accountId) || {}).name || '', f.l.lot.acquired.slice(0, 10), f.l.lot.qty, n2(f.l.value), n2(f.l.lot.qty * f.l.lot.unit), n2(f.l.unrealized), f.l.term]); }); saveFile('Loss-harvest-plan-2026.csv', csvText(rows)); }
        });
        r.addEventListener('click', function (e) { if (e.target.closest('[data-sim]')) openSim(); });
      }
    };
  }

  CF.route('/reports', summaryPage, opts('Reports'));
  CF.route('/reports/8949', f8949Page, opts('Form 8949'));
  CF.route('/reports/schedule-d', scheduleDPage, opts('Schedule D'));
  CF.route('/reports/income', incomePage, opts('Crypto income'));
  CF.route('/reports/1099-da', f1099Page, opts('1099-DA reconciliation'));
  CF.route('/reports/other', otherPage, opts('Other forms'));
  CF.route('/reports/downloads', downloadsPage, opts('Downloads'));
  CF.route('/reports/changes', changesPage, opts('Changes since filing'));
  CF.route('/reports/package', null, { redirect: '/reports/downloads' });
  CF.route('/reports/method', null, { redirect: '/settings/tax-profile' });
  CF.route('/reports/filing', null, { redirect: function () { return CF.isFiled() ? '/reports/changes' : '/reports'; } });
  CF.route('/planning', planningPage, opts('Planning', 'Planning'));
})();
