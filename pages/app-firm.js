(function () {
  var ui = CF.ui;
  var esc = CF.esc;
  var WS_KEYS = { accounts: [], transactions: [], resolutions: {}, lotOverrides: {}, lotOverrideMeta: {}, elections: {}, standingOrders: [], filings: {}, taxProfile: {}, activity: [], knownAddresses: [], brokerForms: null, miscForms: null, reportedBalances: null, rules: [], importBatches: [], attachments: {}, comments: {}, txLog: {}, safeHarbor: null, reportGenerated: {}, packageDownloads: null, estPayments: {}, harvestPlan: null };
  function r2(v) { return Math.round(v * 100) / 100; }
  function r6(v) { return Math.round(v * 1e6) / 1e6; }
  function plural(n, w) { return CF.int(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function me() { var m = CF.me(); return m ? m.firstName + ' ' + m.lastName : 'You'; }

  function firm() {
    var f = CF.db.firm;
    if (!f) {
      f = CF.db.firm = {
        notes: { c1: 'Uses Coinbase and a Ledger. Prefers email on Fridays. Check the staking income against the 1099-MISC.' },
        signoffs: { c2: { 2025: { status: 'APPROVED', by: 'Alex Morgan', at: '2026-03-30T16:00:00Z' } } },
        requests: [
          { id: 'rq1', wsId: 'self', from: 'Morgan & Co. CPAs', text: 'Please upload the Kraken 2025 Form 1099-DA so we can finish the reconciliation.', status: 'OPEN', at: '2026-11-21T15:00:00Z' },
          { id: 'rq2', wsId: 'c1', from: 'Alex Morgan', text: 'Was the 0.3 ETH sent on May 4 a transfer to your own wallet?', status: 'OPEN', at: '2026-11-20T10:00:00Z' }
        ]
      };
      CF.save();
    }
    return f;
  }
  CF.firm = firm;

  function makeClient(id, spec) {
    var price = window.CF_PRICE, n = 0, txs = [];
    var T0 = Date.UTC(2024, 0, 1);
    function iso(day, h) { return new Date(T0 + day * 86400000 + (h || 14) * 3600000 + (day * 7 % 59) * 60000).toISOString(); }
    function add(t) { t.id = id + 't' + (++n); var p = t.priceUsd === null ? null : r2(price(t.asset, t.date)); t.priceUsd = p; t.valueUsd = p === null ? null : r2(p * t.amount); t.feeUsd = t.feeUsd || 0; t.note = t.note || ''; t.status = 'CONFIRMED'; t.hash = t.hash || null; txs.push(t); return t; }
    function buy(acc, asset, day, usd) { var d = iso(day); return add({ accountId: acc, date: d, type: 'BUY', category: 'TRADE', direction: 'IN', asset: asset, amount: r6(usd / price(asset, d)), counterAsset: 'USD', feeUsd: r2(usd * 0.005) }); }
    function sell(acc, asset, day, amt) { var d = iso(day); return add({ accountId: acc, date: d, type: 'SELL', category: 'TRADE', direction: 'OUT', asset: asset, amount: r6(amt), counterAsset: 'USD', feeUsd: r2(amt * price(asset, d) * 0.005) }); }
    var accounts = spec.accounts.map(function (a, i) { return Object.assign({ id: id + 'a' + (i + 1), status: 'OK', lastSync: '2026-11-23T07:00:00Z', connectedAt: '2024-01-10T10:00:00Z', address: null, chain: null }, a); });
    var A = accounts.map(function (a) { return a.id; });
    spec.build({ add: add, buy: buy, sell: sell, iso: iso, A: A });
    txs.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    return {
      accounts: accounts, transactions: txs, resolutions: {}, lotOverrides: {}, lotOverrideMeta: {},
      elections: { 2024: { method: 'FIFO', scope: 'UNIVERSAL', electedAt: '2025-03-01T10:00:00Z' }, 2025: { method: 'FIFO', scope: 'WALLET', electedAt: '2026-01-10T10:00:00Z' }, 2026: { method: 'FIFO', scope: 'WALLET', electedAt: null } },
      filings: spec.filings || {}, taxProfile: Object.assign({ country: 'US', state: 'NY', filingStatus: 'SINGLE', carryoverST: 0, carryoverLT: 0, otherIncome: 120000, businessIncome: {} }, spec.profile),
      activity: [{ at: '2026-11-20T10:00:00Z', who: spec.profile.nameOnForms, what: 'Connected ' + accounts[0].name }], knownAddresses: [], rules: [], importBatches: [], attachments: {}, comments: {}, txLog: {},
      safeHarbor: { rule: 'FIFO', method: 'RULE', confirmedAt: '2025-01-02T10:00:00Z', confirmedBy: spec.profile.nameOnForms }, reportGenerated: {}, estPayments: {}
    };
  }
  var CLIENTS = {
    c1: { profile: { nameOnForms: 'Priya Nair', state: 'NY', otherIncome: 142000 }, accounts: [{ name: 'Coinbase', kind: 'EXCHANGE', provider: 'COINBASE', broker1099: true, method: 'API' }, { name: 'Ledger — Ethereum', kind: 'WALLET', chain: 'ETHEREUM', broker1099: false, method: 'ADDRESS', address: '0x4f1c9a2b7e3d5c8a0b6f2e9d1c4a7b3e8f0d2c61' }],
      build: function (k) {
        [10, 60, 130, 220, 300, 410, 520, 640, 760, 880].forEach(function (d, i) { k.buy(k.A[0], i % 2 ? 'ETH' : 'BTC', d, 1500 + i * 220); });
        k.sell(k.A[0], 'BTC', 380, 0.02); k.sell(k.A[0], 'ETH', 590, 0.6); k.sell(k.A[0], 'BTC', 800, 0.015); k.sell(k.A[0], 'ETH', 930, 0.5);
        for (var d = 40; d < 1050; d += 40) k.add({ accountId: k.A[0], date: k.iso(d, 9), type: 'STAKING_REWARD', category: 'STAKING_REWARD', direction: 'IN', asset: 'ETH', amount: 0.006 });
        var o = k.add({ accountId: k.A[0], date: k.iso(855, 15), type: 'WITHDRAWAL', category: 'TRANSFER', direction: 'OUT', asset: 'ETH', amount: 0.3 }); o.transferMatch = null; o.toAddress = '0x9a7e0c3b51d2f84e6a0b9c7d3e1f5a2b8c4d6e90';
        k.add({ accountId: k.A[1], date: k.iso(900, 18), type: 'CONTRACT_INTERACTION', category: 'UNKNOWN', direction: 'OUT', asset: 'ETH', amount: 0.05, note: 'Contract 0x1111…5e2b' });
      } },
    c2: { profile: { nameOnForms: 'Okafor Holdings LLC', state: 'TX', otherIncome: 0, filingStatus: 'MARRIED_JOINT' }, filings: { 2025: { filedAt: '2026-04-02T15:00:00Z', snapshot: null, driftSeed: 0 } }, accounts: [{ name: 'Kraken', kind: 'EXCHANGE', provider: 'KRAKEN', broker1099: true, method: 'API' }, { name: 'Treasury multisig', kind: 'WALLET', chain: 'ETHEREUM', broker1099: false, method: 'ADDRESS', address: '0x7c2e4a9f1b3d5e8c0a6b2f4d9e1c3a5b7d8f0e12' }],
      build: function (k) {
        [20, 140, 260, 380, 500, 620, 740].forEach(function (d, i) { k.buy(k.A[0], 'BTC', d, 12000 + i * 1500); });
        [90, 330, 570].forEach(function (d) { k.buy(k.A[0], 'ETH', d, 8000); });
        k.sell(k.A[0], 'BTC', 560, 0.1); k.sell(k.A[0], 'ETH', 700, 1.2); k.sell(k.A[0], 'BTC', 960, 0.08);
        var o = k.add({ accountId: k.A[0], date: k.iso(450, 12), type: 'WITHDRAWAL', category: 'TRANSFER', direction: 'OUT', asset: 'ETH', amount: 2 }); var i2 = k.add({ accountId: k.A[1], date: k.iso(450, 13), type: 'DEPOSIT', category: 'TRANSFER', direction: 'IN', asset: 'ETH', amount: 2 }); o.transferMatch = i2.id; i2.transferMatch = o.id; o.matchState = i2.matchState = 'MATCHED';
      } }
  };
  function generic(id, name) {
    var seedN = id.split('').reduce(function (s, c) { return s + c.charCodeAt(0); }, 0);
    return { profile: { nameOnForms: name, state: ['CA', 'WA', 'IL', 'FL'][seedN % 4], otherIncome: 60000 + (seedN % 7) * 15000 }, accounts: [{ name: 'Coinbase', kind: 'EXCHANGE', provider: 'COINBASE', broker1099: true, method: 'API' }],
      build: function (k) { [30 + seedN % 20, 200, 410, 640, 870].forEach(function (d, i) { k.buy(k.A[0], i % 2 ? 'SOL' : 'BTC', d, 600 + i * 300); }); k.sell(k.A[0], 'BTC', 700, 0.01); k.sell(k.A[0], 'SOL', 950, 3); } };
  }
  function seedFor(id) {
    var ws = CF.db.workspaces.find(function (w) { return w.id === id; });
    if (CLIENTS[id]) return makeClient(id, CLIENTS[id]);
    if (ws && ws.status === 'INVITED') return makeClient(id, { profile: { nameOnForms: ws.name }, accounts: [{ name: 'No accounts yet', kind: 'EXCHANGE', provider: null, broker1099: false, method: 'CSV' }], build: function () {} });
    return makeClient(id, generic(id, ws ? ws.name : id));
  }

  function current() { return CF.db.ui.workspace || 'self'; }
  function stash(id) { CF.db.wsData = CF.db.wsData || {}; var o = {}; Object.keys(WS_KEYS).forEach(function (k) { if (k in CF.db) o[k] = CF.db[k]; }); CF.db.wsData[id] = o; }
  function load(id) {
    var src = (CF.db.wsData || {})[id];
    if (!src) src = seedFor(id);
    Object.keys(WS_KEYS).forEach(function (k) {
      if (k in src) CF.db[k] = src[k]; else { var d = WS_KEYS[k]; if (d === null) delete CF.db[k]; else CF.db[k] = JSON.parse(JSON.stringify(d)); }
    });
    if (CF.db.wsData) delete CF.db.wsData[id];
  }
  CF.switchWorkspace = function (id, silent) {
    var cur = current();
    if (cur === id) return;
    stash(cur); load(id);
    CF.db.ui.workspace = id;
    CF.save();
    if (!silent) { CF.go('/overview'); CF.render(); var w = CF.workspace(); CF.toast('Switched to ' + w.name); }
  };
  CF.withWorkspace = function (id, fn) {
    var cur = current();
    if (cur === id) return fn();
    stash(cur); load(id); CF.db.ui.workspace = id;
    var out; try { out = fn(); } finally { stash(id); load(cur); CF.db.ui.workspace = cur; }
    return out;
  };
  var origLogin = CF.login;
  CF.login = function (u) { if (CF.db && CF.db.ui && current() !== 'self') { stash(current()); load('self'); CF.db.ui.workspace = 'self'; } if (CF.db.ui) delete CF.db.ui.impersonating; origLogin(u); };

  var ACC_LABEL = { OWNER: 'Owner', EDIT: 'Preparer · can edit', VIEW_EXPORT: 'View & export', VIEW_ONLY: 'View only' };
  CF.ACCESS_LABEL = ACC_LABEL;

  function clientStats(ws) {
    if (ws.status === 'INVITED') return { invited: true };
    return CF.withWorkspace(ws.id, function () {
      var rd = CF.tax.readiness(2026);
      var rev = CF.tax.review(2026);
      return { done: rd.done, total: rd.total, open: rev.length, impact: rev.reduce(function (s, i) { return s + i.impactUsd; }, 0), filed2025: !!CF.db.filings[2025], accounts: CF.db.accounts.length, est: CF.tax.estimate(CF.tax.compute(2026).totals, 2026).total };
    });
  }

  function clientDrawer(ws) {
    var f = firm();
    var reqs = f.requests.filter(function (r) { return r.wsId === ws.id; });
    var so = (f.signoffs[ws.id] || {})[2026];
    CF.drawer({
      eyebrow: 'Client', title: esc(ws.name), subtitle: ACC_LABEL[ws.access] + (ws.email ? ' · ' + esc(ws.email) : ''), wide: true,
      body: '<h3 class="text-[13px] font-semibold text-slate-950 mb-2">2026 sign-off</h3>' +
        '<div class="border border-line rounded px-3 py-3 text-[13px] flex flex-wrap items-center justify-between gap-3"><span>' + (so ? ui.status(so.status === 'APPROVED' ? 'Approved for filing' : 'Reviewed by preparer', so.status === 'APPROVED' ? 'good' : 'info') + ' <span class="text-mute">· ' + esc(so.by) + ' · ' + CF.date(so.at) + '</span>' : ui.status('Not reviewed yet', 'muted')) + '</span>' +
        (ws.status === 'INVITED' ? '' : '<span class="flex gap-2">' + (so && so.status === 'APPROVED' ? ui.btn('Reopen', { size: 'sm', data: 'data-so="NONE"' }) : ui.btn(so ? 'Approve for filing' : 'Mark as reviewed', { size: 'sm', kind: 'primary', data: 'data-so="' + (so ? 'APPROVED' : 'REVIEWED') + '"' })) + '</span>') + '</div>' +
        '<h3 class="text-[13px] font-semibold text-slate-950 mt-7 mb-2">Requests to the client</h3>' +
        '<ul class="border border-line rounded divide-y divide-line text-[13px]">' + (reqs.length ? reqs.map(function (r) { return '<li class="flex items-start justify-between gap-3 px-3 py-2.5"><span class="min-w-0"><span class="block ' + (r.status === 'DONE' ? 'text-mute line-through' : 'text-slate-950') + '">' + esc(r.text) + '</span><span class="block text-[12px] text-mute">' + esc(r.from) + ' · ' + CF.ago(r.at) + (r.status === 'DONE' ? ' · done' : '') + '</span></span>' + (r.status === 'DONE' ? '' : '<button type="button" data-rqdone="' + r.id + '" class="shrink-0 text-[12px] font-medium text-slate-700 hover:text-slate-950">Mark done</button>') + '</li>'; }).join('') : '<li class="px-3 py-2.5 text-mute">No requests.</li>') + '</ul>' +
        '<div class="mt-2 flex gap-2"><input data-newrq class="cf-input" placeholder="Ask the client for a document or an answer" style="height:34px">' + ui.btn('Send', { size: 'sm', data: 'data-sendrq', cls: 'shrink-0 h-[34px]' }) + '</div>' +
        '<h3 class="text-[13px] font-semibold text-slate-950 mt-7 mb-2">Preparer notes <span class="font-normal text-mute">· only your firm sees these</span></h3>' +
        '<textarea data-notes rows="4" class="cf-input">' + esc(f.notes[ws.id] || '') + '</textarea>',
      footer: ui.btn('Close', { data: 'data-close' }) + (ws.status === 'INVITED' ? '' : ui.btn('Open workspace', { kind: 'primary', data: 'data-openws' })),
      mount: function (box, close) {
        function reopen() { close(); setTimeout(function () { clientDrawer(CF.db.workspaces.find(function (w) { return w.id === ws.id; })); }, 40); }
        box.querySelector('[data-notes]').addEventListener('change', function (e) { f.notes[ws.id] = e.target.value; CF.save(); CF.toast('Notes saved'); });
        box.addEventListener('click', function (e) {
          var s = e.target.closest('[data-so]');
          if (s) { var v = s.getAttribute('data-so'); f.signoffs[ws.id] = f.signoffs[ws.id] || {}; if (v === 'NONE') delete f.signoffs[ws.id][2026]; else f.signoffs[ws.id][2026] = { status: v, by: me(), at: new Date().toISOString() }; CF.save(); CF.render(); CF.toast(v === 'NONE' ? 'Sign-off reopened' : v === 'APPROVED' ? 'Approved for filing' : 'Marked as reviewed'); reopen(); return; }
          var d = e.target.closest('[data-rqdone]'); if (d) { f.requests.find(function (r) { return r.id === d.getAttribute('data-rqdone'); }).status = 'DONE'; CF.save(); reopen(); return; }
          if (e.target.closest('[data-sendrq]')) { var inp = box.querySelector('[data-newrq]'); if (!inp.value.trim()) { inp.focus(); return; } f.requests.unshift({ id: 'rq' + Date.now(), wsId: ws.id, from: me(), text: inp.value.trim(), status: 'OPEN', at: new Date().toISOString() }); CF.save(); CF.toast('Request sent to ' + ws.name); reopen(); return; }
          if (e.target.closest('[data-openws]')) { close(); CF.switchWorkspace(ws.id); }
        });
      }
    });
  }

  function addClientDrawer() {
    CF.drawer({
      eyebrow: 'Clients', title: 'Add a client',
      body: '<form data-cf class="space-y-4">' + ui.field('Client name', '<input name="name" class="cf-input" placeholder="Person or business">') + ui.field('Client email', '<input name="email" type="email" class="cf-input" placeholder="client@example.com">') +
        '<fieldset><legend class="cf-label">Access you are asking for</legend><div class="space-y-2">' + ['EDIT', 'VIEW_EXPORT', 'VIEW_ONLY'].map(function (k, i) { return '<label class="flex items-start gap-3 border border-line rounded px-3 py-2.5 cursor-pointer hover:bg-wash"><input type="radio" name="acc" value="' + k + '"' + (i ? '' : ' checked') + ' class="mt-1 accent-slate-900"><span><span class="block text-[14px] font-medium text-slate-950">' + ACC_LABEL[k] + '</span><span class="block text-[12px] text-mute">' + { EDIT: 'Categorize, resolve review items, set prices and choose lots. The client approves method changes.', VIEW_EXPORT: 'See everything and download forms and the CPA package.', VIEW_ONLY: 'See accounts, transactions and reports.' }[k] + '</span></span></label>'; }).join('') + '</div></fieldset>' +
        ui.field('Message', '<textarea name="msg" rows="3" class="cf-input">Hi, please connect your accounts in CoinFetchr so I can prepare your crypto tax forms.</textarea>') + '<p data-cerr class="hidden text-[13px] text-red-700"></p></form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Send invite', { kind: 'primary', data: 'data-addc' }),
      mount: function (box, close) {
        box.querySelector('[data-addc]').addEventListener('click', function () {
          var d = CF.formData(box.querySelector('[data-cf]')), er = box.querySelector('[data-cerr]');
          if (!(d.name || '').trim()) { er.textContent = 'Enter the client name.'; er.classList.remove('hidden'); return; }
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '')) { er.textContent = 'Enter a valid email address.'; er.classList.remove('hidden'); return; }
          CF.db.workspaces.push({ id: 'c' + Date.now(), name: d.name.trim(), email: d.email.trim(), kind: 'Client', access: d.acc, status: 'INVITED', invitedAt: new Date().toISOString() });
          CF.save(); close(); CF.render(); CF.toast('Invite sent to ' + d.email.trim());
        });
      }
    });
  }

  CF.route('/clients', function (p, q) {
    var clients = CF.db.workspaces.filter(function (w) { return w.kind === 'Client'; });
    var f = firm();
    var stats = {}; clients.forEach(function (w) { stats[w.id] = clientStats(w); });
    var tab = q && q.tab === 'attention' ? 'attention' : q && q.tab === 'ready' ? 'ready' : '';
    var list = clients.filter(function (w) { var s = stats[w.id]; if (tab === 'attention') return !s.invited && s.open > 0; if (tab === 'ready') return !s.invited && s.open === 0; return true; });
    var tabs = ui.tabs([{ key: '', label: 'All clients', count: clients.length }, { key: 'attention', label: 'Needs work', count: clients.filter(function (w) { return !stats[w.id].invited && stats[w.id].open > 0; }).length }, { key: 'ready', label: 'Ready', count: clients.filter(function (w) { return !stats[w.id].invited && stats[w.id].open === 0; }).length }].map(function (t) { t.href = '#/clients' + (t.key ? '?tab=' + t.key : ''); return t; }), tab);
    var tbl = ui.table({
      minW: '980px', rows: list, empty: 'No clients here.',
      rowAttrs: function (w) { return 'data-client="' + w.id + '"'; },
      columns: [
        { label: 'Client', render: function (w) { return '<span class="block font-medium text-slate-950 whitespace-nowrap">' + esc(w.name) + '</span><span class="block text-[12px] text-mute">' + ACC_LABEL[w.access] + '</span>'; } },
        { label: '2026 progress', width: '200px', render: function (w) { var s = stats[w.id]; if (s.invited) return ui.status('Invite sent ' + CF.ago(w.invitedAt), 'muted'); return '<span class="flex items-center gap-2"><span class="flex gap-0.5">' + [0, 1, 2, 3].map(function (i) { return '<span class="w-6 h-1.5 rounded-full ' + (i < s.done ? 'bg-slate-950' : 'bg-slate-200') + '"></span>'; }).join('') + '</span><span class="text-[12px] text-mute num">' + s.done + ' of 4</span></span>'; } },
        { label: 'Open items', align: 'right', render: function (w) { var s = stats[w.id]; return s.invited ? '<span class="text-mute">—</span>' : '<span class="block num ' + (s.open ? 'text-slate-950 font-medium' : 'text-mute') + '">' + s.open + '</span>' + (s.open ? '<span class="block text-[12px] text-mute num">' + CF.money(s.impact, { whole: true }) + ' affected</span>' : ''); } },
        { label: 'Estimated tax', align: 'right', render: function (w) { var s = stats[w.id]; return s.invited ? '<span class="text-mute">—</span>' : CF.money(s.est, { whole: true }); } },
        { label: 'Sign-off', render: function (w) { var so = (f.signoffs[w.id] || {})[2026]; return so ? ui.status(so.status === 'APPROVED' ? 'Approved' : 'Reviewed', so.status === 'APPROVED' ? 'good' : 'info') : '<span class="text-mute">Not reviewed</span>'; } },
        { label: 'Requests', align: 'right', render: function (w) { var n = f.requests.filter(function (r) { return r.wsId === w.id && r.status === 'OPEN'; }).length; return n ? '<span class="num text-slate-950">' + n + ' open</span>' : '<span class="text-mute">—</span>'; } },
        { label: '<span class="sr-only">Actions</span>', align: 'right', width: '48px', render: function (w) { return '<button type="button" data-cmenu="' + w.id + '" class="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-950" aria-label="Actions">' + CF.icon('dots', 'w-4 h-4') + '</button>'; } }
      ]
    });
    var live = clients.filter(function (w) { return !stats[w.id].invited; });
    var figs = ui.figures([
      { label: 'Clients', value: CF.int(clients.length), sub: clients.length - live.length + ' invited, not joined' },
      { label: 'Ready to file', value: CF.int(live.filter(function (w) { return stats[w.id].open === 0; }).length) },
      { label: 'Open review items', value: CF.int(live.reduce(function (s, w) { return s + stats[w.id].open; }, 0)) },
      { label: 'Filing deadline', value: 'Apr 15, 2027', sub: Math.ceil((Date.parse('2027-04-15') - Date.parse(CF.NOW)) / 86400000) + ' days' }
    ]);
    return {
      html: ui.page({ title: 'Clients', subtitle: 'Your firm · tax year 2026', actions: ui.btn(CF.icon('download', 'w-4 h-4') + 'Export', { data: 'data-cexport' }) + ui.btn(CF.icon('plus', 'w-4 h-4') + 'Add client', { kind: 'primary', data: 'data-addclient', disabled: CF.readOnly() }), tabs: tabs }) + figs + '<div class="mt-6">' + tbl + '</div>',
      mount: function (app) {
        var find = function (id) { return CF.db.workspaces.find(function (w) { return w.id === id; }); };
        var ac = app.querySelector('[data-addclient]'); if (ac) ac.addEventListener('click', addClientDrawer);
        app.querySelector('[data-cexport]').addEventListener('click', function () {
          var rows = [['Client', 'Access', 'Progress', 'Open items', 'Estimated tax 2026', 'Sign-off']].concat(clients.map(function (w) { var s = stats[w.id], so = (f.signoffs[w.id] || {})[2026]; return [w.name, ACC_LABEL[w.access], s.invited ? 'Invited' : s.done + ' of 4', s.invited ? '' : s.open, s.invited ? '' : s.est, so ? so.status : '']; }));
          var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map(function (r) { return r.map(function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n')], { type: 'text/csv' })); a.download = 'clients-2026.csv'; a.click(); CF.toast('Exported ' + plural(clients.length, 'client'));
        });
        app.querySelectorAll('tr[data-client]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; clientDrawer(find(tr.getAttribute('data-client'))); }); });
        app.querySelectorAll('[data-cmenu]').forEach(function (b) {
          b.addEventListener('click', function (e) {
            e.stopPropagation();
            var w = find(b.getAttribute('data-cmenu'));
            CF.menu(b, [
              { label: 'Open workspace', disabled: w.status === 'INVITED', onClick: function () { CF.switchWorkspace(w.id); } },
              { label: 'Details, requests and notes', onClick: function () { clientDrawer(w); } },
              w.status === 'INVITED' ? { label: 'Resend invite', onClick: function () { w.invitedAt = new Date().toISOString(); CF.save(); CF.render(); CF.toast('Invite resent to ' + (w.email || w.name)); } } : null,
              '-',
              { label: 'Remove client', danger: true, onClick: function () { CF.confirm('Remove ' + esc(w.name) + '?', 'You lose access to their workspace. Their data stays with them.', 'Remove', function () { CF.db.workspaces = CF.db.workspaces.filter(function (x) { return x.id !== w.id; }); if (CF.db.wsData) delete CF.db.wsData[w.id]; CF.save(); CF.render(); CF.toast(w.name + ' removed'); }, true); } }
            ].filter(Boolean));
          });
        });
      }
    };
  }, { layout: 'app', auth: true, group: 'Workspace', title: 'Clients' });

  CF.requestsBlock = function () {
    var ws = current(), f = firm();
    var reqs = f.requests.filter(function (r) { return r.wsId === ws && r.status === 'OPEN'; });
    if (!reqs.length) return '';
    var mine = ws === 'self';
    return '<section class="bg-white border border-line rounded overflow-hidden"><div class="flex items-center justify-between gap-3 px-4 h-12 border-b border-line"><div class="flex items-baseline gap-2"><h2 class="text-[14px] font-semibold text-slate-950">' + (mine ? 'Requests from your accountant' : 'Your requests to this client') + '</h2><span class="text-[12px] text-mute">' + reqs.length + ' open</span></div></div><ul class="divide-y divide-line">' +
      reqs.map(function (r) { return '<li class="px-4 py-3"><p class="text-[13px] text-slate-950">' + esc(r.text) + '</p><p class="mt-0.5 flex items-center justify-between gap-2 text-[12px] text-mute"><span>' + esc(r.from) + ' · ' + CF.ago(r.at) + '</span><button type="button" data-reqdone="' + r.id + '" class="font-medium text-slate-700 hover:text-slate-950">Mark done</button></p></li>'; }).join('') + '</ul></section>';
  };
  document.addEventListener('click', function (e) {
    var d = e.target.closest('[data-reqdone]');
    if (d) { var r = firm().requests.find(function (x) { return x.id === d.getAttribute('data-reqdone'); }); if (r) { r.status = 'DONE'; r.doneAt = new Date().toISOString(); CF.save(); CF.render(); CF.toast('Request marked done'); } }
  });

  function fingerprint(year) { var c = CF.tax.compute(year), t = c.totals; return [c.disposals.length, Math.round(t.st * 100), Math.round(t.lt * 100), Math.round(t.income * 100), Math.round(t.proceeds * 100)].join(':'); }
  CF.signoffFingerprint = fingerprint;
  CF.signoffFor = function (year) { var f = firm(); var so = (f.signoffs[current()] || {})[year] || null; if (!so) return null; return Object.assign({}, so, { stale: !!so.version && so.version !== fingerprint(year) }); };
  CF.setSignoff = function (year, status) { var f = firm(); var w = current(); f.signoffs[w] = f.signoffs[w] || {}; if (!status) delete f.signoffs[w][year]; else f.signoffs[w][year] = { status: status, by: me(), at: new Date().toISOString(), version: fingerprint(year) }; CF.save(); };

  function inbox() {
    if (!CF.db.inbox) {
      CF.db.inbox = [
        { id: 'n1', at: '2026-11-23T09:05:00Z', title: 'Arbitrum wallet sync failed', body: 'The explorer rate-limited our requests. We will retry automatically.', href: '#/accounts/a5', read: false },
        { id: 'n2', at: '2026-11-21T15:00:00Z', title: 'Request from Morgan & Co. CPAs', body: 'Please upload the Kraken 2025 Form 1099-DA.', href: '#/overview', read: false },
        { id: 'n3', at: '2026-11-18T10:00:00Z', title: '3 transactions need a price', body: 'Missing USD prices on Bybit and Arbitrum.', href: '#/review?type=prices', read: false },
        { id: 'n4', at: '2026-10-30T12:00:00Z', title: 'Your 2026 estimate changed', body: 'Estimated federal tax is now higher after new sales.', href: '#/reports', read: true },
        { id: 'n5', at: '2026-04-11T15:00:00Z', title: 'Tax year 2025 marked as filed', body: 'Later changes will show as differences.', href: '#/reports', read: true }
      ];
      CF.save();
    }
    return CF.db.inbox;
  }
  CF.unreadCount = function () { return inbox().filter(function (n) { return !n.read && !n.archived; }).length; };
  CF.openInbox = function (anchor) {
    if (CF.notifList) CF.notifList();
    var all = inbox().filter(function (n) { return !n.archived; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var list = all.slice(0, 6);
    CF.popover(anchor, '<div class="w-[360px]"><div class="flex items-center justify-between px-4 h-11 border-b border-line"><span class="text-[14px] font-semibold text-slate-950">Notifications</span>' + (CF.unreadCount() ? '<button type="button" data-readall class="text-[12px] font-medium text-slate-700 hover:text-slate-950">Mark all as read</button>' : '') + '</div><ul class="max-h-[380px] overflow-y-auto divide-y divide-line">' +
      list.map(function (n) { return '<li><a href="' + n.href + '" data-nid="' + n.id + '" class="flex gap-3 px-4 py-3 hover:bg-wash"><span class="mt-1.5 w-2 h-2 rounded-full shrink-0 ' + (n.read ? 'bg-transparent' : 'bg-em') + '"></span><span class="min-w-0"><span class="block text-[13px] ' + (n.read ? 'text-slate-700' : 'font-medium text-slate-950') + '">' + esc(n.title) + '</span><span class="block text-[12px] text-mute">' + esc(n.body) + '</span><span class="block text-[11px] text-mute mt-0.5">' + CF.ago(n.at) + '</span></span></a></li>'; }).join('') + '</ul><div class="flex items-center justify-between px-4 py-2.5 border-t border-line"><a href="#/notifications" data-seeall class="text-[13px] font-medium text-slate-950 hover:underline underline-offset-2">See all notifications' + (all.length > list.length ? ' (' + all.length + ')' : '') + '</a><a href="#/settings/notifications" data-seeall class="text-[12px] font-medium text-mute hover:text-slate-950">Settings</a></div></div>', function (el, close) {
      el.addEventListener('click', function (e) {
        if (e.target.closest('[data-seeall]')) { close(); return; }
        if (e.target.closest('[data-readall]')) { all.forEach(function (n) { n.read = true; }); CF.save(); close(); CF.render(); return; }
        var a = e.target.closest('[data-nid]'); if (a) { var n = list.find(function (x) { return x.id === a.getAttribute('data-nid'); }); n.read = true; CF.save(); close(); setTimeout(CF.render, 30); }
      });
    });
  };

  CF.startImpersonation = function (user, reason, mode) {
    var id = 'imp_' + user.id, edit = mode === 'EDIT';
    var ws = CF.db.workspaces.find(function (w) { return w.id === id; });
    if (!ws) { ws = { id: id, name: user.firstName + ' ' + user.lastName, kind: 'Support session', hidden: true }; CF.db.workspaces.push(ws); }
    ws.access = edit ? 'EDIT' : 'VIEW_ONLY';
    CF.db.ui.impersonating = { userId: user.id, name: user.firstName + ' ' + user.lastName, email: user.email, reason: reason, at: new Date().toISOString(), back: current(), edit: edit };
    if (CF.adminData) CF.adminData().audit.unshift({ id: 'au' + Date.now(), at: new Date().toISOString(), actor: CF.me().email, role: 'Admin', action: edit ? 'Edited user workspace with consent' : 'Viewed user workspace', target: user.email + ' · ' + reason, ip: '203.0.113.24' });
    CF.switchWorkspace(id, true);
    CF.go('/overview'); CF.render(); CF.toast((edit ? 'Editing as ' : 'Viewing as ') + user.firstName + ' ' + user.lastName + (edit ? ' · with their consent' : ' · read only'));
  };
  CF.endImpersonation = function () {
    var imp = CF.db.ui.impersonating; if (!imp) return;
    delete CF.db.ui.impersonating;
    CF.switchWorkspace(imp.back || 'self', true);
    if (CF.adminData) CF.adminData().audit.unshift({ id: 'au' + Date.now(), at: new Date().toISOString(), actor: CF.me().email, role: 'Admin', action: 'Ended support session', target: imp.email, ip: '203.0.113.24' });
    CF.save(); CF.go('/admin/users/' + imp.userId); CF.render(); CF.toast('Support session ended');
  };
})();
