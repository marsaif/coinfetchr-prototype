(function () {
  var ui = CF.ui;
  var esc = CF.esc;
  var OPTS = function (title) { return { layout: 'app', auth: true, admin: true, group: 'Admin', title: title }; };
  var DOTS = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
  var NOW = Date.parse(CF.NOW);
  function iso(daysAgo) { return new Date(NOW - daysAgo * 86400000).toISOString(); }
  function ahead(days) { return new Date(NOW + days * 86400000).toISOString(); }
  function plural(n, w) { return CF.int(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function two(main, sub, cls) { return '<span class="block whitespace-nowrap ' + (cls || 'text-slate-950') + '">' + main + '</span>' + (sub ? '<span class="block text-[12px] text-mute whitespace-nowrap">' + sub + '</span>' : ''); }
  function dots(attr, id) { return '<button type="button" ' + attr + '="' + esc(id) + '" class="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-950" aria-label="Actions">' + DOTS + '</button>'; }
  function dotsCol(attr) { return { label: '<span class="sr-only">Actions</span>', align: 'right', width: '48px', render: function (r) { return dots(attr, r.id); } }; }
  function toggle(name, on, attrs) { return '<label class="relative inline-flex items-center cursor-pointer shrink-0"><input type="checkbox" name="' + name + '" class="sr-only peer"' + (on ? ' checked' : '') + ' ' + (attrs || '') + '><span class="w-9 h-5 rounded-full bg-slate-300 peer-checked:bg-slate-950 transition-colors"></span><span class="absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4"></span></label>'; }
  function block(title, meta, action, inner) { return '<section class="bg-white border border-line rounded overflow-hidden"><div class="flex items-center justify-between gap-3 px-4 h-12 border-b border-line"><div class="flex items-baseline gap-2 min-w-0"><h2 class="text-[14px] font-semibold text-slate-950 whitespace-nowrap">' + title + '</h2>' + (meta ? '<span class="text-[12px] text-mute truncate">' + meta + '</span>' : '') + '</div>' + (action || '') + '</div>' + inner + '</section>'; }
  function flush(t) { return t.replace('bg-white border border-line rounded overflow-x-auto', 'overflow-x-auto'); }
  function hbar(pct, cls) { return '<span class="block w-full h-1.5 rounded-full bg-slate-100 overflow-hidden"><span class="block h-full rounded-full ' + (cls || 'bg-slate-500') + '" style="width:' + Math.max(1, Math.min(100, pct)) + '%"></span></span>'; }
  function field(l, h, hint) { return ui.field(l, h, hint); }
  function inp(name, value, attrs) { return '<input name="' + name + '" class="cf-input" value="' + esc(value == null ? '' : value) + '" ' + (attrs || '') + '>'; }
  function sel(name, opts, value) { return ui.select(name, opts.map(function (o) { return typeof o === 'string' ? { value: o, label: o } : o; }), value); }
  function errP() { return '<p data-err class="hidden mt-2 text-[13px] text-red-700"></p>'; }
  function fail(box, m) { var e = box.querySelector('[data-err]'); e.textContent = m; e.classList.remove('hidden'); return false; }
  function formOf(box) { return CF.formData(box.querySelector('form') || box); }
  function me() { var m = CF.me(); return m ? m.firstName + ' ' + m.lastName : 'Admin'; }
  function meEmail() { var m = CF.me(); return m ? m.email : 'admin'; }
  function log(action, target) { if (CF.adminData) CF.adminData().audit.unshift({ id: 'au' + Date.now() + Math.floor(Math.random() * 999), at: new Date().toISOString(), actor: meEmail(), role: 'Admin', action: action, target: target, ip: '203.0.113.24' }); CF.save(); }
  function csv(name, rows) { var t = rows.map(function (r) { return r.map(function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n'); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = name; a.click(); }
  function planName(id) { return (CF.db.plans.find(function (p) { return p.id === id; }) || {}).name || id; }
  function admin() { return CF.adminData ? CF.adminData() : { subs: [], tickets: [], audit: [], settings: { staff: [], flags: [] }, providers: [] }; }

  function seed() {
    return {
      registry: [
        { id: 'tk1', symbol: 'USDC', name: 'USD Coin', chain: 'Ethereum', contract: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', decimals: 6, sources: ['CoinGecko', 'Coinbase', 'Kraken'], verified: true, holders: 2140 },
        { id: 'tk2', symbol: 'USDC', name: 'USD Coin (bridged)', chain: 'Arbitrum', contract: '0xff970a61a04b1ca14834a43f5de4533ebddb5cc8', decimals: 6, sources: ['CoinGecko'], verified: true, holders: 310 },
        { id: 'tk3', symbol: 'USDC', name: 'Fake USDC claim token', chain: 'Ethereum', contract: '0x3d2a7c5e0f81b94a6e2c19d03f7a8b4c5e6d9f10', decimals: 18, sources: [], verified: false, holders: 412, spam: true },
        { id: 'tk4', symbol: 'PEPE', name: 'Pepe', chain: 'Ethereum', contract: '0x6982508145454ce325ddbe47a25d4ec3d2311933', decimals: 18, sources: ['CoinGecko', 'Binance'], verified: true, holders: 380 },
        { id: 'tk5', symbol: 'PEPE', name: 'Pepe 2.0', chain: 'Ethereum', contract: '0xfb66321d7c674995dfcc2cb67a30bc978dc862ad', decimals: 18, sources: ['DEX pool price'], verified: false, holders: 41 },
        { id: 'tk6', symbol: 'ETH', name: 'Ether', chain: 'Ethereum', contract: 'native', decimals: 18, sources: ['Coinbase', 'CoinGecko', 'Kraken'], verified: true, holders: 3900 },
        { id: 'tk7', symbol: 'WETH', name: 'Wrapped Ether', chain: 'Ethereum', contract: '0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2', decimals: 18, sources: ['Same as ETH'], verified: true, holders: 870 },
        { id: 'tk8', symbol: 'stETH', name: 'Lido staked Ether', chain: 'Ethereum', contract: '0xae7ab96520de3a18e5e111b5eaab095312d7fe84', decimals: 18, sources: ['CoinGecko'], verified: true, holders: 520, rebasing: true }
      ],
      keys: [
        { id: 'k1', service: 'Etherscan', use: 'Ethereum wallet imports', masked: '••••••••3F9A', rotated: iso(40), expires: null, limit: '5 req/s' },
        { id: 'k2', service: 'Arbiscan', use: 'Arbitrum wallet imports', masked: '••••••••77C1', rotated: iso(210), expires: null, limit: '5 req/s', warn: 'Not rotated in 6 months' },
        { id: 'k3', service: 'CoinGecko Pro', use: 'Historical prices', masked: '••••••••B2E0', rotated: iso(15), expires: ahead(50), limit: '500 req/min' },
        { id: 'k4', service: 'Postmark', use: 'Transactional email', masked: '••••••••91AD', rotated: iso(90), expires: null, limit: '—' },
        { id: 'k5', service: 'Paddle', use: 'Billing API and webhooks', masked: '••••••••0C4F', rotated: iso(120), expires: null, limit: '—' }
      ],
      providerSettings: {},
      releases: [
        { id: 'r34', version: '3.4.0', date: iso(12), notes: 'Crypto network fees are disposals; linked swap legs share basis.', status: 'DONE', progress: 100, users: 18420, changed: 2310, netChange: 41820, notified: true, top: [['priya.nair@example.com', 1240.5], ['marcus.chen@example.com', -880.1], ['grace.kim@example.com', 412.2]] },
        { id: 'r35', version: '3.5.0', date: iso(0), notes: 'Calendar-date holding period in the user time zone; collectibles 28% flag.', status: 'DRAFT', progress: 0, users: 18630, changed: 0, netChange: 0, notified: false, top: [] }
      ],
      retention: { logs: '30 days', emails: '90 days', support: '2 years', deleted: '30 days', audit: '7 years', backups: '35 days' },
      deletedAccounts: [{ id: 'dl1', email: 'old.user@example.com', name: 'Jordan Lee', deletedAt: iso(9), purgeAt: ahead(21) }],
      perms: null,
      experiments: [
        { id: 'ex1', name: 'Pricing page: annual first vs monthly first', status: 'RUNNING', split: 50, metric: 'Checkout started', a: [4120, 312], b: [4088, 356], started: iso(14) },
        { id: 'ex2', name: 'Onboarding: connect exchange first vs upload CSV first', status: 'DONE', split: 50, metric: 'Account connected in 24h', a: [2210, 1480], b: [2190, 1310], started: iso(60), winner: 'A' }
      ],
      flagTargets: { planning_sim: { plans: ['PROFESSIONAL', 'ADVANCED', 'PREMIUM'], emails: [] }, defi_parser: { plans: [], emails: ['priya.nair@example.com'] } },
      capacity: { seasonMode: false, from: '2027-02-01', to: '2027-04-15', priority: 'PAID_FIRST', maxConcurrent: 400, pauseFree: false, queue: 1840 },
      sanctions: { on: true, lastRun: iso(0.2), list: 'OFAC SDN · updated ' + CF.date(iso(1)), hits: [
        { id: 'sn1', email: 'free.user7@mailinator.com', address: '0x8589427373d6d84e98730d7795d8f6f8731fda16', match: 'Tornado Cash router (SDN)', score: 100, status: 'OPEN' },
        { id: 'sn2', email: 'ravi.patel@example.com', address: '0x2f9a…ab10', match: 'Name similarity: "R. Patel" (SDN, 42%)', score: 42, status: 'CLEARED' }
      ] },
      tickets: { macros: [
        { id: 'm1', name: '1099-DA difference explained', text: 'Brokers report proceeds net of fees, and CoinFetchr uses that figure on Form 8949. When the proceeds a broker reports do not reflect a fee, the fee goes in column (g) with code E. You can see each line in Reports → 1099-DA.' },
        { id: 'm2', name: 'Reconnect with a new API key', text: 'Please open Accounts → your exchange → Edit connection and paste a new read-only API key and secret. Syncing restarts automatically.' },
        { id: 'm3', name: 'Refund issued', text: 'We have refunded your payment. It takes 5–10 business days to appear on your statement.' }
      ], tags: { 'T-1042': ['1099-DA'], 'T-1040': ['billing', 'duplicate charge'] }, csat: { 'T-1038': 5, 'T-1037': 4 }, autoAssign: true, sla: { HIGH: 4, NORMAL: 24, LOW: 72 } },
      staffAlerts: [{ id: 'sa1', rule: 'More than 50 users exported in an hour', on: true }, { id: 'sa2', rule: 'More than 5 user workspaces opened in an hour', on: true }, { id: 'sa3', rule: 'Any refund over $500', on: true }],
      consent: { u2: { scope: 'EDIT', until: new Date(Date.now() + 3 * 86400000).toISOString(), grantedAt: new Date(Date.now() - 3600000).toISOString() } }
    };
  }
  function E() { if (!CF.db.admin3) { CF.db.admin3 = seed(); CF.save(); } return CF.db.admin3; }
  CF.admin3 = E;

  var PAGES = [['users', 'Users'], ['support', 'Support'], ['privacy', 'Privacy requests'], ['billing', 'Billing and refunds'], ['plans', 'Plans & pricing'], ['analytics', 'Revenue & growth'], ['ops', 'Sync, jobs and integrations'], ['tokens', 'Tokens & prices'], ['tax', 'Tax rules'], ['content', 'Messages, emails and content'], ['risk', 'Risk & fraud'], ['system', 'System settings and staff']];
  var ROLE_KEYS = ['ADMIN', 'SUPPORT', 'FINANCE', 'ENGINEER'];
  function perms() {
    var X = E();
    if (!X.perms) {
      var d = { ADMIN: 'EDIT', SUPPORT: 'NONE', FINANCE: 'NONE', ENGINEER: 'NONE' }, p = {};
      PAGES.forEach(function (pg) { p[pg[0]] = Object.assign({}, d); });
      ['users', 'support', 'privacy'].forEach(function (k) { p[k].SUPPORT = 'EDIT'; }); ['billing', 'analytics'].forEach(function (k) { p[k].SUPPORT = 'VIEW'; });
      ['billing', 'plans', 'analytics'].forEach(function (k) { p[k].FINANCE = 'EDIT'; }); p.users.FINANCE = 'VIEW';
      ['ops', 'tokens', 'tax'].forEach(function (k) { p[k].ENGINEER = 'EDIT'; }); p.users.ENGINEER = 'VIEW'; p.system.ENGINEER = 'VIEW';
      X.perms = p; CF.save();
    }
    return X.perms;
  }

  /* ---------- users: merge, comp, credit, limit, consented edit ---------- */
  CF.consentFor = function (u) { var c = E().consent[u.id]; return c && Date.parse(c.until) > Date.now() ? c : null; };
  CF.adminUserMoreButtons = function () { return ['Merge duplicate account', 'Comp plan or add credit', 'Override transaction limit', 'Edit data with consent']; };
  CF.adminUserMoreBadges = function (u) {
    var out = []; if (CF.healthBadge) { var hb = CF.healthBadge(u); if (hb) out.push(hb); }
    if (u.comp && Date.parse(u.comp.until) > NOW) out.push(ui.status('Comped ' + planName(u.comp.plan) + ' until ' + CF.date(u.comp.until), 'info'));
    if (u.credit) out.push(ui.status(CF.money(u.credit) + ' account credit', 'good'));
    if (u.limitOverride && Date.parse(u.limitOverride.until) > NOW) out.push(ui.status('Limit ' + CF.int(u.limitOverride.limit) + ' until ' + CF.date(u.limitOverride.until), 'warn'));
    var c = CF.consentFor(u); if (c) out.push(ui.status('Support access granted · ' + (c.scope === 'EDIT' ? 'can edit' : 'view') + ' until ' + CF.date(c.until), 'good'));
    if (u.mergedInto) out.push(ui.status('Merged into another account', 'muted'));
    return out.join(' ');
  };
  CF.adminUserMoreAction = function (i, u) {
    if (i === 0) {
      CF.drawer({ eyebrow: esc(u.email), title: 'Merge duplicate account', body: '<form class="space-y-4">' + field('Other account email', inp('email', '', 'type="email" placeholder="the duplicate account"')) + field('Keep', sel('keep', [{ value: 'THIS', label: 'This account (' + u.email + ')' }, { value: 'OTHER', label: 'The other account' }], 'THIS')) + '<div class="border border-line rounded p-3 text-[13px] text-slate-700 space-y-1"><p>Moves accounts, transactions, edits, review answers and files into the account you keep.</p><p>Keeps the higher paid plan and adds any remaining paid time as credit.</p><p>The other sign-in method (Google or password) is added to the kept account. The other account is closed.</p></div>' + errP() + '</form>',
        footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Review merge', { kind: 'primary', data: 'data-ok' }),
        mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () {
          var d = formOf(box), o = CF.db.users.find(function (x) { return x.email.toLowerCase() === (d.email || '').toLowerCase(); });
          if (!o) return fail(box, 'No user with that email.'); if (o.id === u.id) return fail(box, 'Choose a different account.'); if (o.mergedInto || u.mergedInto) return fail(box, 'One of these accounts was already merged.');
          var keep = d.keep === 'THIS' ? u : o, drop = keep === u ? o : u;
          close();
          CF.confirm('Merge ' + esc(drop.email) + ' into ' + esc(keep.email) + '?', CF.int(drop.transactions || 0) + ' transactions and ' + CF.int(drop.wallets || 0) + ' accounts move over. ' + esc(drop.email) + ' is closed and can no longer sign in. This cannot be undone.', 'Merge accounts', function () {
            var rank = function (p) { return (CF.db.plans.findIndex(function (x) { return x.id === p; })); };
            if (rank(drop.plan) > rank(keep.plan)) keep.plan = drop.plan;
            keep.transactions = (keep.transactions || 0) + (drop.transactions || 0); keep.wallets = (keep.wallets || 0) + (drop.wallets || 0);
            keep.altLogins = (keep.altLogins || []).concat([drop.source]); drop.enabled = false; drop.mergedInto = keep.id;
            log('Merged duplicate accounts', drop.email + ' → ' + keep.email); CF.render(); CF.toast('Accounts merged'); CF.go('/admin/users/' + keep.id);
          }, true);
        }); } });
    }
    if (i === 1) {
      CF.drawer({ eyebrow: esc(u.email), title: 'Comp plan or add credit', body: '<form class="space-y-4"><fieldset class="border border-line rounded p-3 space-y-3"><legend class="px-1 text-[12px] font-semibold uppercase tracking-wider text-mute">Free plan</legend><div class="grid sm:grid-cols-2 gap-3">' + field('Plan', sel('plan', [{ value: '', label: 'No comp' }].concat(CF.db.plans.filter(function (p) { return p.price; }).map(function (p) { return { value: p.id, label: p.name }; })), u.comp ? u.comp.plan : '')) + field('Until', inp('until', (u.comp ? u.comp.until : ahead(30)).slice(0, 10), 'type="date"')) + '</div></fieldset>' +
        '<fieldset class="border border-line rounded p-3"><legend class="px-1 text-[12px] font-semibold uppercase tracking-wider text-mute">Account credit</legend>' + field('Add credit (USD)', inp('credit', '', 'type="number" min="0" step="1" placeholder="0"'), 'Used before charging the card at the next renewal. Current: ' + CF.money(u.credit || 0)) + '</fieldset>' + field('Reason', inp('reason', '', 'placeholder="e.g. Sync outage compensation, T-1041"')) + errP() + '</form>',
        footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save', { kind: 'primary', data: 'data-ok' }),
        mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box); if (!(d.reason || '').trim()) return fail(box, 'Add a reason for the audit log.'); var cr = Math.max(0, Number(d.credit) || 0); if (cr > 500) return fail(box, 'Credits over $500 need a refund approval instead.'); if (d.plan) u.comp = { plan: d.plan, until: d.until + 'T23:59:00Z', reason: d.reason }; else delete u.comp; if (cr) u.credit = (u.credit || 0) + cr; log('Comped or credited user', u.email + ' · ' + (d.plan ? planName(d.plan) + ' until ' + d.until : '') + (cr ? ' · +' + CF.money(cr) : '') + ' · ' + d.reason); close(); CF.render(); CF.toast('Saved'); }); } });
    }
    if (i === 2) {
      var pl = CF.db.plans.find(function (p) { return p.id === u.plan; }) || CF.db.plans[0];
      CF.drawer({ eyebrow: esc(u.email), title: 'Override transaction limit', body: '<form class="space-y-4"><p class="text-[13px] text-slate-700">The ' + esc(pl.name) + ' plan allows ' + CF.int(pl.limit) + ' transactions. A temporary override lets them finish importing and download forms without upgrading.</p><div class="grid sm:grid-cols-2 gap-3">' + field('New limit', inp('limit', u.limitOverride ? u.limitOverride.limit : Math.round(pl.limit * 1.25), 'type="number" min="1"')) + field('Until', inp('until', (u.limitOverride ? u.limitOverride.until : ahead(30)).slice(0, 10), 'type="date"')) + '</div>' + field('Reason', inp('reason', '')) + errP() + '</form>',
        footer: (u.limitOverride ? '<span class="mr-auto">' + ui.btn('Remove override', { data: 'data-rm' }) + '</span>' : '') + ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save override', { kind: 'primary', data: 'data-ok' }),
        mount: function (box, close) { var rm = box.querySelector('[data-rm]'); if (rm) rm.addEventListener('click', function () { delete u.limitOverride; log('Removed limit override', u.email); close(); CF.render(); }); box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box), lim = Number(d.limit); if (!(lim > pl.limit)) return fail(box, 'The override must be above the plan limit of ' + CF.int(pl.limit) + '.'); if (!(d.reason || '').trim()) return fail(box, 'Add a reason.'); u.limitOverride = { limit: lim, until: d.until + 'T23:59:00Z', reason: d.reason }; log('Overrode transaction limit', u.email + ' · ' + CF.int(lim) + ' until ' + d.until); close(); CF.render(); CF.toast('Limit raised to ' + CF.int(lim)); }); } });
    }
    if (i === 3) {
      var c = CF.consentFor(u);
      if (!c || c.scope !== 'EDIT') {
        CF.drawer({ eyebrow: esc(u.email), title: 'Edit data with consent', body: '<p class="text-[13px] text-slate-700">' + (c ? 'This user granted view-only access.' : 'This user has not granted support access.') + ' Editing their data needs their permission. We email them a request; they approve it in Settings → Security, for 24 hours or 7 days.</p>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Request edit access', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { u.consentRequested = new Date().toISOString(); log('Requested support access', u.email); close(); CF.render(); CF.toast('Request sent to ' + u.email); }); } });
        return;
      }
      CF.drawer({ eyebrow: 'Support session', title: 'Edit ' + esc(u.firstName + ' ' + u.lastName) + '\'s data', body: '<p class="text-[13px] text-slate-700">Granted until ' + CF.dateTime(c.until) + '. Every change you make is recorded in their activity and in the audit log.</p><div class="mt-4">' + field('Ticket or reason', inp('reason', '', 'placeholder="e.g. T-1042"')) + '</div>' + errP(), footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Start editing session', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var r = (box.querySelector('[name=reason]').value || '').trim(); if (!r) return fail(box, 'Add a ticket number or reason.'); close(); CF.startImpersonation(u, r, 'EDIT'); }); } });
    }
  };

  /* ---------- global admin search ---------- */
  CF.route('/admin/search', function (p, q) {
    q = q || {}; var term = (q.q || '').trim().toLowerCase(), A = admin(), A2 = CF.admin2 ? CF.admin2() : { logs: [] };
    var groups = [];
    if (term.length >= 2) {
      groups.push(['Users', CF.db.users.filter(function (u) { return (u.firstName + ' ' + u.lastName + ' ' + u.email).toLowerCase().indexOf(term) >= 0; }).map(function (u) { return [u.firstName + ' ' + u.lastName, u.email + ' · ' + planName(u.plan), '#/admin/users/' + u.id]; })]);
      var inv = []; A.subs.forEach(function (s) { s.invoices.forEach(function (v) { if (v.id.toLowerCase().indexOf(term) >= 0 || s.email.indexOf(term) >= 0) inv.push([v.id, s.name + ' · ' + CF.money(v.amount) + ' · ' + v.status.toLowerCase(), '#/admin/invoices?q=' + encodeURIComponent(v.id)]); }); });
      groups.push(['Invoices', inv]);
      groups.push(['Subscriptions', A.subs.filter(function (s) { return s.id.toLowerCase().indexOf(term) >= 0; }).map(function (s) { return [s.id, s.name, '#/admin/subscriptions']; })]);
      groups.push(['Tickets', A.tickets.filter(function (t) { return (t.id + ' ' + t.subject + ' ' + t.email).toLowerCase().indexOf(term) >= 0; }).map(function (t) { return [t.id + ' · ' + t.subject, t.name + ' · ' + t.status.toLowerCase(), '#/admin/support?status=all&t=' + t.id]; })]);
      groups.push(['Logs', A2.logs.filter(function (l) { return (l.requestId + ' ' + l.message).toLowerCase().indexOf(term) >= 0; }).slice(0, 8).map(function (l) { return [l.requestId, l.service + ' · ' + l.message, '#/admin/logs?q=' + encodeURIComponent(l.requestId)]; })]);
      groups.push(['Transactions', CF.db.transactions.filter(function (t) { return t.hash && t.hash.toLowerCase().indexOf(term) >= 0; }).slice(0, 8).map(function (t) { return [CF.short(t.hash, 10), t.asset + ' · ' + CF.date(t.date), '#/transactions/' + t.id]; })]);
      groups.push(['Privacy requests', (A2.privacy || []).filter(function (r) { return (r.id + ' ' + r.email).toLowerCase().indexOf(term) >= 0; }).map(function (r) { return [r.id, r.email, '#/admin/privacy']; })]);
    }
    var total = groups.reduce(function (s, g) { return s + g[1].length; }, 0);
    var res = term.length < 2 ? '<p class="text-[13px] text-mute">Type at least 2 characters. Searches users, invoices, subscriptions, tickets, request IDs, transaction hashes and privacy requests.</p>' :
      !total ? '<p class="text-[13px] text-mute">Nothing found for "' + esc(q.q) + '".</p>' :
      '<div class="space-y-6">' + groups.filter(function (g) { return g[1].length; }).map(function (g) { return block(g[0], plural(g[1].length, 'result'), '', '<ul class="divide-y divide-line">' + g[1].map(function (r) { return '<li><a href="' + r[2] + '" class="block px-4 py-2.5 hover:bg-wash"><span class="block text-[13px] font-medium text-slate-950">' + esc(r[0]) + '</span><span class="block text-[12px] text-mute">' + esc(r[1]) + '</span></a></li>'; }).join('') + '</ul>'); }).join('') + '</div>';
    return {
      html: ui.page({ title: 'Search', subtitle: 'Across users, billing, support and logs' }) + '<div class="relative max-w-2xl mb-6"><span class="absolute left-3 top-1/2 -translate-y-1/2 text-mute">' + CF.icon('search', 'w-4 h-4') + '</span><input data-gs class="cf-input" style="padding-left:2.2rem;height:42px;font-size:15px" placeholder="Name, email, inv_…, T-1042, req_…, 0x… hash" value="' + esc(q.q || '') + '" autofocus></div>' + res,
      mount: function (app) { var i = app.querySelector('[data-gs]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); var t; i.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { location.hash = '/admin/search' + (i.value.trim() ? '?q=' + encodeURIComponent(i.value.trim()) : ''); setTimeout(function () { var n = document.querySelector('[data-gs]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 0); }, 250); }); }
    };
  }, OPTS('Search'));

  /* ---------- invoices + credit notes ---------- */
  CF.route('/admin/invoices', function (p, q) {
    q = q || {}; var A = admin(), X = E(), term = (q.q || '').toLowerCase();
    X.creditNotes = X.creditNotes || [];
    var rows = []; A.subs.forEach(function (s) { s.invoices.forEach(function (v) { rows.push({ id: v.id, inv: v, sub: s }); }); });
    rows.sort(function (a, b) { return a.inv.date < b.inv.date ? 1 : -1; });
    var list = rows.filter(function (r) { return !term || (r.id + ' ' + r.sub.name + ' ' + r.sub.email).toLowerCase().indexOf(term) >= 0; });
    var tbl = ui.table({ minW: '920px', rows: list, empty: 'No invoices match.', columns: [
      { label: 'Invoice', render: function (r) { return two('<span class="font-mono">' + r.id + '</span>', CF.date(r.inv.date)); } },
      { label: 'Customer', render: function (r) { return two(esc(r.sub.name), esc(r.sub.email) + (r.sub.taxId ? ' · ' + esc(r.sub.taxId) : '')); } },
      { label: 'Plan', render: function (r) { return planName(r.sub.plan); } },
      { label: 'Amount', align: 'right', render: function (r) { var cn = X.creditNotes.filter(function (c) { return c.invoice === r.id; }).reduce(function (s, c) { return s + c.amount; }, 0); return two(CF.money(r.inv.amount), cn ? '−' + CF.money(cn) + ' credited' : ''); } },
      { label: 'Status', render: function (r) { return r.inv.status === 'PAID' ? ui.status('Paid', 'good') : r.inv.status === 'REFUNDED' ? ui.status('Refunded', 'muted') : r.inv.status === 'PARTIAL' ? ui.status('Partly refunded', 'info') : ui.status('Failed', 'bad'); } }, dotsCol('data-iv')] });
    var cnT = ui.table({ minW: '720px', rows: X.creditNotes, empty: 'No credit notes yet.', columns: [{ label: 'Credit note', render: function (c) { return '<span class="font-mono">' + c.id + '</span>'; } }, { label: 'Invoice', render: function (c) { return '<span class="font-mono">' + c.invoice + '</span>'; } }, { label: 'Amount', align: 'right', render: function (c) { return CF.money(c.amount); } }, { label: 'Reason', render: function (c) { return esc(c.reason); } }, { label: 'Issued', render: function (c) { return two(CF.date(c.at), esc(c.by)); } }] });
    return {
      html: ui.page({ title: 'Invoices', subtitle: plural(rows.length, 'invoice') + ' · ' + plural(X.creditNotes.length, 'credit note') }) + '<div class="mb-3"><input data-ivq class="cf-input w-full sm:w-80" style="height:36px" placeholder="Search invoice, name or email" value="' + esc(q.q || '') + '"></div>' + tbl + '<div class="mt-8">' + block('Credit notes', '', '', flush(cnT)) + '</div>',
      mount: function (app) {
        var iq = app.querySelector('[data-ivq]'); iq.addEventListener('change', function () { location.hash = '/admin/invoices' + (iq.value.trim() ? '?q=' + encodeURIComponent(iq.value.trim()) : ''); });
        app.querySelectorAll('[data-iv]').forEach(function (b) { b.addEventListener('click', function () {
          var r = rows.find(function (x) { return x.id === b.getAttribute('data-iv'); });
          function amountDrawer(title, label, max, onOk) { CF.drawer({ eyebrow: r.id + ' · ' + esc(r.sub.name), title: title, body: '<form class="space-y-4">' + field(label, inp('amt', '', 'type="number" min="0.01" step="0.01" max="' + max + '"'), 'Up to ' + CF.money(max)) + field('Reason', inp('reason', '')) + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn(title, { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box), a = Math.round(Number(d.amt) * 100) / 100; if (!(a > 0 && a <= max)) return fail(box, 'Enter an amount between $0.01 and ' + CF.money(max) + '.'); if (!(d.reason || '').trim()) return fail(box, 'Add a reason.'); close(); onOk(a, d.reason.trim()); }); } }); }
          CF.menu(b, [
            { label: 'Resend receipt', onClick: function () { log('Resent receipt', r.id + ' · ' + r.sub.email); CF.toast('Receipt sent to ' + r.sub.email); } },
            { label: 'Download PDF', onClick: function () { csv(r.id + '.csv', [['Invoice', r.id], ['Date', r.inv.date.slice(0, 10)], ['Customer', r.sub.name], ['Email', r.sub.email], ['Tax ID', r.sub.taxId || ''], ['Plan', planName(r.sub.plan)], ['Amount', r.inv.amount], ['Status', r.inv.status]]); } },
            { label: 'Add or change tax ID', onClick: function () { CF.drawer({ eyebrow: esc(r.sub.name), title: 'Business tax ID', body: '<form class="space-y-4">' + field('VAT or tax ID', inp('tid', r.sub.taxId || '', 'placeholder="e.g. DE123456789 or 12-3456789"')) + '<p class="text-[12px] text-mute">Shown on future invoices. EU VAT IDs are checked with VIES and reverse charge applies.</p>' + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var v = (formOf(box).tid || '').trim().toUpperCase(); if (v && !/^[A-Z]{0,2}[0-9A-Z-]{6,14}$/.test(v)) return fail(box, 'That tax ID format is not recognized.'); r.sub.taxId = v; log('Set tax ID', r.sub.email + ' · ' + (v || 'removed')); close(); CF.render(); }); } }); } },
            '-',
            { label: 'Partial refund', disabled: r.inv.status === 'REFUNDED' || r.inv.status === 'FAILED', onClick: function () { amountDrawer('Refund', 'Refund amount (USD)', r.inv.amount, function (a, reason) { if (CF.requireApproval && CF.requireApproval('REFUND', a)) { CF.requestApproval('REFUND', 'Partial refund ' + CF.money(a) + ' to ' + r.sub.name + ' (' + r.id + ')', a, { subId: r.sub.id, invoiceId: r.id }); return; } r.inv.status = a >= r.inv.amount ? 'REFUNDED' : 'PARTIAL'; if (CF.admin2) CF.admin2().refunds.unshift({ id: 'rf' + Date.now(), name: r.sub.name, invoice: r.id, amount: a, reason: reason, by: meEmail(), at: new Date().toISOString(), status: 'COMPLETED' }); log('Refunded invoice', r.id + ' · ' + CF.money(a)); CF.render(); CF.toast('Refund issued'); }); } },
            { label: 'Issue credit note', disabled: r.inv.status === 'FAILED', onClick: function () { amountDrawer('Issue credit note', 'Credit amount (USD)', r.inv.amount, function (a, reason) { X.creditNotes.unshift({ id: 'CN-' + (1001 + X.creditNotes.length), invoice: r.id, amount: a, reason: reason, by: meEmail(), at: new Date().toISOString() }); log('Issued credit note', r.id + ' · ' + CF.money(a)); CF.render(); CF.toast('Credit note issued'); }); } }
          ]);
        }); });
      }
    };
  }, OPTS('Invoices'));

  CF.adminFinance = function () {
    var A = admin(), months = [];
    for (var i = 11; i >= 0; i--) months.push(new Date(Date.UTC(2026, 10 - i, 1)));
    var live = A.subs.filter(function (s) { return s.status !== 'CANCELED'; });
    var annual = live.reduce(function (s, x) { return s + x.amount; }, 0);
    var rows = months.map(function (d, i) { var billed = Math.round(annual * (0.04 + (i % 3 === 0 ? 0.12 : 0.05)) * (18 + i) / 10); var recognized = Math.round(annual * (18 + i) / 120); return { m: d.toISOString().slice(0, 7), billed: billed, recognized: recognized, deferred: Math.round(annual * (18 + i) / 10 * 0.55) }; });
    var html = '<p class="text-[13px] text-mute mb-3">Annual plans are billed upfront and recognized monthly over 12 months. Use these exports for month-end close.</p>' + ui.table({ minW: '720px', rowClick: false, rows: rows.slice().reverse(), columns: [{ label: 'Month', render: function (r) { return r.m; } }, { label: 'Billed', align: 'right', render: function (r) { return CF.money(r.billed, { whole: true }); } }, { label: 'Recognized revenue', align: 'right', render: function (r) { return CF.money(r.recognized, { whole: true }); } }, { label: 'Deferred revenue (end of month)', align: 'right', render: function (r) { return CF.money(r.deferred, { whole: true }); } }] });
    return { html: html, action: ui.btn(CF.icon('download', 'w-4 h-4') + 'Revenue schedule CSV', { data: 'data-finexp' }), mount: function (app) { var b = app.querySelector('[data-finexp]'); if (b) b.addEventListener('click', function () { csv('revenue-schedule.csv', [['Month', 'Billed', 'Recognized', 'Deferred']].concat(rows.map(function (r) { return [r.m, r.billed, r.recognized, r.deferred]; }))); log('Exported revenue schedule', '12 months'); }); } };
  };

  /* ---------- support depth ---------- */
  CF.supportExtras = {
    slaCell: function (t) {
      var X = E().tickets, hrs = X.sla[t.priority] || 24;
      var staffReplied = t.messages.some(function (m) { return m.from === 'staff'; });
      if (t.status === 'CLOSED') { var r = X.csat[t.id]; return r ? '<span class="text-[12px] text-slate-700">Rated ' + r + '/5</span>' : '<span class="text-[12px] text-mute">Closed</span>'; }
      if (staffReplied) return '<span class="text-[12px] text-mute">Responded</span>';
      var left = (Date.parse(t.createdAt) + hrs * 3600000 - NOW) / 3600000;
      return left < 0 ? '<span class="text-[12px] font-medium text-red-700">Breached by ' + Math.round(-left) + 'h</span>' : '<span class="text-[12px] ' + (left < 2 ? 'text-amber-800 font-medium' : 'text-slate-700') + '">' + (left < 1 ? Math.round(left * 60) + 'm' : Math.round(left) + 'h') + ' to respond</span>';
    },
    tags: function (t) { return (E().tickets.tags[t.id] || []).map(function (x) { return ui.tag(x, 'neutral'); }).join(' '); },
    drawerBits: function (t) {
      var X = E().tickets, arts = CF.admin2 ? CF.admin2().articles.filter(function (a) { return a.status === 'PUBLISHED'; }) : [];
      return '<div class="flex flex-wrap items-center gap-2 mb-2"><select data-macro class="cf-input" style="height:32px;width:auto"><option value="">Insert saved reply</option>' + X.macros.map(function (m) { return '<option value="' + m.id + '">' + esc(m.name) + '</option>'; }).join('') + '</select><select data-art class="cf-input" style="height:32px;width:auto"><option value="">Link a help article</option>' + arts.map(function (a) { return '<option value="' + a.id + '">' + esc(a.title) + '</option>'; }).join('') + '</select><span class="flex-1"></span><span class="text-[12px] text-mute">Tags:</span> ' + ((X.tags[t.id] || []).map(function (x) { return '<span class="inline-flex items-center gap-1 border border-line rounded px-1.5 text-[12px]">' + esc(x) + '<button type="button" data-rtag="' + esc(x) + '" class="text-mute hover:text-red-700">×</button></span>'; }).join(' ')) + '<input data-ntag class="cf-input" style="height:28px;width:110px;font-size:12px" placeholder="Add tag"></div>';
    },
    mountDrawer: function (box, t) {
      var X = E().tickets, ta = box.querySelector('[name=reply]');
      var mc = box.querySelector('[data-macro]'); if (mc) mc.addEventListener('change', function () { var m = X.macros.find(function (x) { return x.id === mc.value; }); if (m) { ta.value = (ta.value ? ta.value + '\n\n' : 'Hi ' + t.name.split(' ')[0] + ',\n\n') + m.text; } mc.value = ''; });
      var ar = box.querySelector('[data-art]'); if (ar) ar.addEventListener('change', function () { var a = CF.admin2().articles.find(function (x) { return x.id === ar.value; }); if (a) ta.value += (ta.value ? '\n\n' : '') + 'This article explains it: https://help.coinfetchr.com/' + a.id + ' (' + a.title + ')'; ar.value = ''; });
      var nt = box.querySelector('[data-ntag]'); if (nt) nt.addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; e.preventDefault(); var v = nt.value.trim().toLowerCase(); if (!v) return; X.tags[t.id] = X.tags[t.id] || []; if (X.tags[t.id].indexOf(v) < 0) X.tags[t.id].push(v); CF.save(); nt.insertAdjacentHTML('beforebegin', '<span class="inline-flex items-center gap-1 border border-line rounded px-1.5 text-[12px]">' + esc(v) + '</span>'); nt.value = ''; });
      box.querySelectorAll('[data-rtag]').forEach(function (b) { b.addEventListener('click', function () { X.tags[t.id] = (X.tags[t.id] || []).filter(function (x) { return x !== b.getAttribute('data-rtag'); }); CF.save(); b.parentElement.remove(); }); });
    },
    settingsBlock: function () {
      var X = E().tickets, csatVals = Object.keys(X.csat).map(function (k) { return X.csat[k]; });
      return '<div class="mt-8 grid lg:grid-cols-2 gap-6">' + block('Saved replies', plural(X.macros.length, 'reply'), ui.btn('New reply', { size: 'sm', data: 'data-newmacro' }), '<ul class="divide-y divide-line">' + X.macros.map(function (m) { return '<li class="flex items-start justify-between gap-3 px-4 py-2.5"><span class="min-w-0"><span class="block text-[13px] font-medium text-slate-950">' + esc(m.name) + '</span><span class="block text-[12px] text-mute truncate">' + esc(m.text) + '</span></span><button type="button" data-rmmacro="' + m.id + '" class="shrink-0 text-[12px] text-mute hover:text-red-700">Delete</button></li>'; }).join('') + '</ul>') +
        block('Routing and targets', '', '', '<div class="divide-y divide-line text-[13px]"><div class="flex items-center justify-between gap-4 px-4 py-3"><span><span class="block font-medium text-slate-950">Auto-assign new tickets</span><span class="block text-mute">Round-robin across support staff who are online</span></span>' + toggle('aa', X.autoAssign, 'data-autoassign') + '</div>' + ['HIGH', 'NORMAL', 'LOW'].map(function (k) { return '<div class="flex items-center justify-between gap-4 px-4 py-3"><span class="text-slate-700">First response target · ' + k.charAt(0) + k.slice(1).toLowerCase() + ' priority</span><span class="flex items-center gap-2"><input data-sla="' + k + '" type="number" min="1" class="cf-input num text-right" style="height:32px;width:80px" value="' + X.sla[k] + '"> hours</span></div>'; }).join('') + '<div class="flex items-center justify-between gap-4 px-4 py-3"><span class="text-slate-700">Satisfaction (closed tickets)</span><span class="font-medium text-slate-950">' + (csatVals.length ? (csatVals.reduce(function (a, b) { return a + b; }, 0) / csatVals.length).toFixed(1) + ' / 5 · ' + plural(csatVals.length, 'rating') : 'No ratings yet') + '</span></div></div>') + '</div>';
    },
    mountSettings: function (app) {
      var X = E().tickets;
      var aa = app.querySelector('[data-autoassign]'); if (aa) aa.addEventListener('change', function () { X.autoAssign = aa.checked; log((aa.checked ? 'Turned on' : 'Turned off') + ' ticket auto-assign', 'Support'); });
      app.querySelectorAll('[data-sla]').forEach(function (i) { i.addEventListener('change', function () { X.sla[i.getAttribute('data-sla')] = Math.max(1, Number(i.value) || 1); log('Changed response target', i.getAttribute('data-sla') + ' · ' + i.value + 'h'); CF.render(); }); });
      app.querySelectorAll('[data-rmmacro]').forEach(function (b) { b.addEventListener('click', function () { X.macros = X.macros.filter(function (m) { return m.id !== b.getAttribute('data-rmmacro'); }); CF.save(); CF.render(); }); });
      var nm = app.querySelector('[data-newmacro]'); if (nm) nm.addEventListener('click', function () { CF.drawer({ eyebrow: 'Support', title: 'New saved reply', body: '<form class="space-y-4">' + field('Name', inp('name', '')) + field('Text', '<textarea name="text" rows="5" class="cf-input"></textarea>') + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box); if (!(d.name || '').trim() || !(d.text || '').trim()) return fail(box, 'Enter a name and the text.'); X.macros.push({ id: 'm' + Date.now(), name: d.name.trim(), text: d.text.trim() }); log('Created saved reply', d.name.trim()); close(); CF.render(); }); } }); });
    }
  };

  /* ---------- token registry ---------- */
  CF.adminTokenRegistry = function () {
    var X = E(), reg = X.registry;
    var dup = {}; reg.forEach(function (t) { dup[t.symbol] = (dup[t.symbol] || 0) + 1; });
    var html = '<p class="text-[13px] text-mute mb-3">Every token is identified by network and contract, not by ticker. Tickers shared by different contracts are flagged so their lots never mix.</p>' + ui.table({ minW: '980px', rows: reg, columns: [
      { label: 'Token', render: function (t) { return two(esc(t.symbol) + (dup[t.symbol] > 1 ? ' <span class="ml-1">' + ui.tag(dup[t.symbol] + ' contracts share this ticker', 'warn') + '</span>' : ''), esc(t.name), 'font-medium text-slate-950'); } },
      { label: 'Network · contract', render: function (t) { return two(esc(t.chain), t.contract === 'native' ? 'Native asset' : '<span class="font-mono" title="' + esc(t.contract) + '">' + CF.short(t.contract) + '</span>'); } },
      { label: 'Price sources (in order)', render: function (t) { return t.sources.length ? '<span class="text-[12px] text-slate-700">' + t.sources.map(esc).join(' → ') + '</span>' : '<span class="text-[12px] text-red-700">None</span>'; } },
      { label: 'Users holding', align: 'right', render: function (t) { return CF.int(t.holders); } },
      { label: 'Status', render: function (t) { return t.spam ? ui.status('Spam', 'bad') : t.verified ? ui.status('Verified', 'good') : ui.status('Unverified', 'warn'); } }, dotsCol('data-tkr')] });
    return { html: html, action: ui.btn(CF.icon('plus', 'w-4 h-4') + 'Add token', { kind: 'primary', data: 'data-addtk' }), mount: function (app) {
      function ed(t) { CF.drawer({ eyebrow: 'Token registry', title: t ? esc(t.symbol + ' · ' + t.chain) : 'Add token', body: '<form class="space-y-4"><div class="grid sm:grid-cols-2 gap-3">' + field('Ticker', inp('symbol', t ? t.symbol : '')) + field('Name', inp('name', t ? t.name : '')) + field('Network', sel('chain', ['Ethereum', 'Arbitrum', 'Base', 'Optimism', 'Polygon', 'Solana', 'Bitcoin', 'BNB Chain'], t ? t.chain : 'Ethereum')) + field('Decimals', inp('decimals', t ? t.decimals : 18, 'type="number" min="0" max="36"')) + '</div>' + field('Contract address', inp('contract', t ? t.contract : '', 'class="cf-input font-mono" placeholder="0x… or native"')) + field('Price sources, in order of preference', inp('sources', t ? t.sources.join(', ') : 'CoinGecko', 'placeholder="CoinGecko, Coinbase, DEX pool price"'), 'Comma separated. The first source with a price for that hour is used.') + '<label class="flex items-center gap-2 text-[13px]"><input type="checkbox" name="rebasing" class="accent-slate-900"' + (t && t.rebasing ? ' checked' : '') + '>Rebasing token (balance grows on its own, e.g. stETH)</label>' + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn(t ? 'Save' : 'Add token', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var f = box.querySelector('form'), d = CF.formData(f), ct = (d.contract || '').trim(); if (!(d.symbol || '').trim()) return fail(box, 'Enter the ticker.'); if (ct !== 'native' && !/^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/.test(ct)) return fail(box, 'Enter a contract address or "native".'); if (reg.some(function (x) { return x !== t && x.chain === d.chain && x.contract.toLowerCase() === ct.toLowerCase(); })) return fail(box, 'This contract is already in the registry.'); var o = t || { id: 'tk' + Date.now(), holders: 0, verified: false }; o.symbol = d.symbol.trim().toUpperCase(); o.name = d.name || o.symbol; o.chain = d.chain; o.decimals = Number(d.decimals) || 0; o.contract = ct; o.sources = (d.sources || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); o.rebasing = f.rebasing.checked; if (!t) reg.unshift(o); log(t ? 'Edited token' : 'Added token', o.symbol + ' · ' + o.chain); close(); CF.render(); }); } }); }
      var add = app.querySelector('[data-addtk]'); if (add) add.addEventListener('click', function () { ed(null); });
      app.querySelectorAll('[data-tkr]').forEach(function (b) { b.addEventListener('click', function () { var t = reg.find(function (x) { return x.id === b.getAttribute('data-tkr'); }); var others = reg.filter(function (x) { return x !== t && x.symbol === t.symbol; }); CF.menu(b, [
        { label: 'Edit token and price sources', onClick: function () { ed(t); } },
        { label: t.verified ? 'Mark unverified' : 'Mark verified', onClick: function () { t.verified = !t.verified; log(t.verified ? 'Verified token' : 'Unverified token', t.symbol + ' ' + t.chain); CF.render(); } },
        { label: 'Merge into another entry', disabled: !others.length, meta: others.length ? '' : 'No other entry', onClick: function () { CF.menu(b, [{ header: 'Merge ' + t.symbol + ' (' + CF.short(t.contract) + ') into' }].concat(others.map(function (o) { return { label: o.name + ' · ' + o.chain + ' · ' + CF.short(o.contract), onClick: function () { CF.confirm('Merge these two entries?', 'Only do this when both are the same token (for example a contract migration). Lots of ' + CF.int(t.holders) + ' users move to ' + esc(o.name) + ' and their tax is recalculated.', 'Merge', function () { o.holders += t.holders; X.registry = reg.filter(function (x) { return x !== t; }); log('Merged token entries', t.contract + ' → ' + o.contract); CF.render(); }, true); } }; }))); } },
        { label: t.spam ? 'Remove spam flag' : 'Mark as spam', danger: !t.spam, onClick: function () { t.spam = !t.spam; log(t.spam ? 'Marked token as spam' : 'Removed spam flag', t.symbol + ' ' + t.contract); CF.render(); } }
      ]); }); });
    } };
  };

  /* ---------- provider keys + settings ---------- */
  CF.adminProviderKeys = function () {
    var X = E();
    var html = '<p class="text-[13px] text-mute mb-3">Keys we use to call block explorers, price feeds and other services. Stored encrypted; only the last 4 characters are shown.</p>' + ui.table({ minW: '860px', rows: X.keys, columns: [
      { label: 'Service', render: function (k) { return two(esc(k.service), esc(k.use), 'font-medium text-slate-950'); } },
      { label: 'Key', render: function (k) { return '<span class="font-mono text-[12px]">' + esc(k.masked) + '</span>'; } },
      { label: 'Rate limit', render: function (k) { return esc(k.limit); } },
      { label: 'Last rotated', render: function (k) { return two(CF.date(k.rotated), k.warn ? '<span class="text-amber-800">' + esc(k.warn) + '</span>' : k.expires ? 'Expires ' + CF.date(k.expires) : ''); } }, dotsCol('data-pk')] });
    return { html: html, mount: function (app) { app.querySelectorAll('[data-pk]').forEach(function (b) { b.addEventListener('click', function () { var k = X.keys.find(function (x) { return x.id === b.getAttribute('data-pk'); }); CF.menu(b, [{ label: 'Rotate key', onClick: function () { CF.drawer({ eyebrow: esc(k.service), title: 'Rotate key', body: '<form class="space-y-4">' + field('New key', '<input name="key" type="password" class="cf-input font-mono" autocomplete="off">', 'Create it in the ' + esc(k.service) + ' dashboard first. The old key keeps working for 24 hours.') + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Rotate', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var v = (formOf(box).key || '').trim(); if (v.length < 16) return fail(box, 'That key looks too short.'); k.masked = '••••••••' + v.slice(-4).toUpperCase(); k.rotated = new Date().toISOString(); delete k.warn; log('Rotated provider key', k.service); close(); CF.render(); CF.toast('Key rotated'); }); } }); } }, { label: 'Test connection', onClick: function () { CF.toast(k.service + ' responded in 180 ms'); } }]); }); }); } };
  };
  CF.adminProviderSettings = function (pv) {
    var X = E(), s = X.providerSettings[pv.id] || (X.providerSettings[pv.id] = { apiVersion: pv.kind === 'EXCHANGE' ? 'v3' : 'v2', rate: pv.kind === 'EXCHANGE' ? 20 : 5, backfillDays: 3650, retry: 'Exponential, 5 attempts' });
    CF.drawer({ eyebrow: esc(pv.name), title: 'Integration settings', body: '<form class="space-y-4"><div class="grid sm:grid-cols-2 gap-3">' + field('API version', sel('apiVersion', ['v1', 'v2', 'v3', 'v4'], s.apiVersion)) + field('Requests per second', inp('rate', s.rate, 'type="number" min="1" max="100"')) + field('History to import (days)', inp('backfillDays', s.backfillDays, 'type="number" min="30"')) + field('Retry policy', sel('retry', ['Exponential, 5 attempts', 'Exponential, 10 attempts', 'Fixed every 15 minutes'], s.retry)) + '</div><p class="text-[12px] text-mute">Changing the API version applies to new syncs. Run a test sync on one account before switching everyone.</p>' + errP() + '</form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save settings', { kind: 'primary', data: 'data-ok' }),
      mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box), rate = Number(d.rate); if (!(rate >= 1 && rate <= 100)) return fail(box, 'Requests per second must be 1–100.'); s.apiVersion = d.apiVersion; s.rate = rate; s.backfillDays = Math.max(30, Number(d.backfillDays) || 30); s.retry = d.retry; log('Changed integration settings', pv.name + ' · ' + s.apiVersion + ' · ' + rate + '/s'); close(); CF.toast('Saved'); }); } });
  };

  /* ---------- engine releases ---------- */
  CF.route('/admin/engine', function () {
    var X = E();
    var tbl = ui.table({ minW: '960px', rows: X.releases, rowAttrs: function (r) { return 'data-rlrow="' + r.id + '"'; }, columns: [
      { label: 'Release', render: function (r) { return two('Tax engine ' + esc(r.version), '<span class="block max-w-[340px] truncate" title="' + esc(r.notes) + '">' + esc(r.notes) + '</span>', 'font-medium text-slate-950'); } },
      { label: 'Recalculation', width: '200px', render: function (r) { return r.status === 'DRAFT' ? '<span class="text-mute">Not started</span>' : '<span class="flex items-center gap-2"><span class="w-20">' + hbar(r.progress) + '</span><span class="num text-[12px]">' + r.progress + '%</span></span>'; } },
      { label: 'Users affected', align: 'right', render: function (r) { return r.progress ? two(CF.int(r.changed), 'of ' + CF.int(Math.round(r.users * r.progress / 100)) + ' recalculated') : '<span class="text-mute">—</span>'; } },
      { label: 'Net tax change', align: 'right', render: function (r) { return r.progress ? '<span class="num">' + (r.netChange >= 0 ? '+' : '−') + CF.money(Math.abs(r.netChange), { whole: true }) + '</span>' : '<span class="text-mute">—</span>'; } },
      { label: 'Status', render: function (r) { return r.status === 'DONE' ? two(ui.status('Rolled out', 'good'), r.notified ? 'Users notified' : 'Not notified yet') : r.status === 'ROLLING' ? ui.status('Rolling out', 'info') : r.status === 'PAUSED' ? ui.status('Paused', 'warn') : ui.status('Draft', 'muted'); } }, dotsCol('data-rl')] });
    return {
      html: ui.page({ title: 'Engine releases', subtitle: 'Recalculate every user when the tax engine changes, see who changed, and tell them why', actions: ui.btn('Tax test cases', { href: '#/admin/tests' }) + ui.btn(CF.icon('plus', 'w-4 h-4') + 'New release', { kind: 'primary', data: 'data-newrl' }) }) + tbl +
        '<p class="mt-3 text-[13px] text-mute">Filed years are never changed silently: users with a filed year that changes see it under Reports → Changes since filing.</p>',
      mount: function (app) {
        function find(id) { return X.releases.find(function (r) { return r.id === id; }); }
        function step(r) { if (r.status !== 'ROLLING') return; r.progress = Math.min(100, r.progress + 25); r.changed = Math.round(r.users * r.progress / 100 * 0.11); r.netChange = Math.round(r.changed * 17.4); if (!r.top.length) r.top = [['priya.nair@example.com', 610.4], ['h.weber@example.com', -212.0], ['grace.kim@example.com', 98.7]]; if (r.progress >= 100) { r.status = 'DONE'; log('Finished engine rollout', r.version); if (CF.changelogFromRelease && CF.changelogFromRelease(r)) CF.toast('Rollout finished · a changelog draft is ready to review'); } CF.save(); if (CF.path() === '/admin/engine') CF.render(); if (r.status === 'ROLLING') setTimeout(function () { step(r); }, 700); }
        function report(r) { CF.drawer({ eyebrow: 'Tax engine ' + esc(r.version), title: 'Impact report', wide: true, body: ui.kv([['What changed', esc(r.notes)], ['Users recalculated', CF.int(Math.round(r.users * r.progress / 100))], ['Users whose tax changed', CF.int(r.changed)], ['Net change in estimated tax', CF.money(r.netChange)]]) + '<h3 class="mt-6 mb-2 text-[13px] font-semibold text-slate-950">Largest changes</h3>' + ui.table({ dense: true, rowClick: false, rows: r.top, empty: 'No changes yet.', columns: [{ label: 'User', render: function (x) { return esc(x[0]); } }, { label: 'Change in estimated tax', align: 'right', render: function (x) { return (x[1] >= 0 ? '+' : '−') + CF.money(Math.abs(x[1])); } }] }), footer: ui.btn('Download full list', { data: 'data-dl' }) + ui.btn('Close', { kind: 'primary', data: 'data-close' }), mount: function (box) { box.querySelector('[data-dl]').addEventListener('click', function () { csv('engine-' + r.version + '-impact.csv', [['User', 'Change']].concat(r.top)); }); } }); }
        app.querySelector('[data-newrl]').addEventListener('click', function () { CF.drawer({ eyebrow: 'Engine releases', title: 'New release', body: '<form class="space-y-4">' + field('Version', inp('version', '3.6.0')) + field('What changed (shown to affected users)', '<textarea name="notes" rows="4" class="cf-input"></textarea>') + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Create', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box); if (!/^\d+\.\d+\.\d+$/.test(d.version || '')) return fail(box, 'Use a version like 3.6.0.'); if (X.releases.some(function (r) { return r.version === d.version; })) return fail(box, 'That version exists.'); if (!(d.notes || '').trim()) return fail(box, 'Describe what changed.'); X.releases.unshift({ id: 'r' + Date.now(), version: d.version, date: new Date().toISOString(), notes: d.notes.trim(), status: 'DRAFT', progress: 0, users: 18630, changed: 0, netChange: 0, notified: false, top: [] }); log('Created engine release', d.version); close(); CF.render(); }); } }); });
        app.querySelectorAll('tr[data-rlrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; report(find(tr.getAttribute('data-rlrow'))); }); });
        app.querySelectorAll('[data-rl]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var r = find(b.getAttribute('data-rl')); CF.menu(b, [
          { label: 'Test on 1% of users', disabled: r.status !== 'DRAFT', onClick: function () { r.status = 'PAUSED'; r.progress = 1; r.changed = Math.round(r.users * 0.01 * 0.11); r.netChange = Math.round(r.changed * 17.4); r.top = [['grace.kim@example.com', 98.7]]; log('Tested engine release on 1%', r.version); CF.render(); CF.toast('Test batch done · check the impact report'); } },
          { label: r.status === 'ROLLING' ? 'Pause rollout' : 'Start or resume rollout', disabled: r.status === 'DONE', onClick: function () { if (r.status === 'ROLLING') { r.status = 'PAUSED'; log('Paused engine rollout', r.version); CF.render(); return; } if (CF.engineGate && !CF.engineGate(r)) return; CF.confirm('Recalculate all users with ' + esc(r.version) + '?', 'Runs in batches overnight-style. Filed years are not overwritten.', 'Start rollout', function () { r.status = 'ROLLING'; log('Started engine rollout', r.version); CF.render(); setTimeout(function () { step(r); }, 500); }); } },
          { label: 'Impact report', onClick: function () { report(r); } },
          { label: 'Notify affected users', disabled: r.status !== 'DONE' || r.notified, onClick: function () { CF.confirm('Email ' + CF.int(r.changed) + ' users?', 'They see what changed, by how much, and why: "' + esc(r.notes) + '"', 'Send', function () { r.notified = true; log('Notified users of engine change', r.version + ' · ' + r.changed); CF.render(); CF.toast('Notifications sent'); }); } }
        ]); }); });
      }
    };
  }, OPTS('Engine releases'));

  /* ---------- system settings extras ---------- */
  CF.adminRetention = function () {
    var X = E(), R = X.retention;
    var rows = [['logs', 'Error and request logs', ['7 days', '30 days', '90 days', '1 year']], ['emails', 'Email delivery log', ['30 days', '90 days', '1 year']], ['support', 'Support tickets and session records', ['1 year', '2 years', '5 years']], ['deleted', 'Grace period before deleting an account', ['7 days', '14 days', '30 days', '60 days']], ['backups', 'Database backups', ['7 days', '35 days', '90 days']], ['audit', 'Audit log', ['7 years']]];
    var html = block('How long we keep data', 'legal holds override these', '', '<div class="divide-y divide-line">' + rows.map(function (r) { return '<div class="flex items-center justify-between gap-6 px-4 py-3"><span class="text-[14px] text-slate-950">' + r[1] + '</span><span class="w-40">' + ui.select('ret_' + r[0], r[2].map(function (o) { return { value: o, label: o }; }), R[r[0]], 'data-ret="' + r[0] + '"' + (r[0] === 'audit' ? ' disabled' : '')) + '</span></div>'; }).join('') + '</div>') +
      '<div class="mt-6">' + block('Accounts in the deletion grace period', 'can still be restored', '', flush(ui.table({ dense: true, rowClick: false, rows: X.deletedAccounts, empty: 'None.', columns: [{ label: 'Account', render: function (d) { return two(esc(d.name), esc(d.email)); } }, { label: 'Deleted', render: function (d) { return CF.date(d.deletedAt); } }, { label: 'Purged on', render: function (d) { return CF.date(d.purgeAt); } }, { label: '', align: 'right', render: function (d) { return ui.btn('Restore', { size: 'sm', data: 'data-restore="' + d.id + '"' }); } }] }))) + '</div>';
    return { html: html, mount: function (app) {
      app.querySelectorAll('[data-ret]').forEach(function (s) { s.addEventListener('change', function () { R[s.getAttribute('data-ret')] = s.value; log('Changed retention', s.getAttribute('data-ret') + ' → ' + s.value); CF.toast('Saved'); }); });
      app.querySelectorAll('[data-restore]').forEach(function (b) { b.addEventListener('click', function () { var d = X.deletedAccounts.find(function (x) { return x.id === b.getAttribute('data-restore'); }); CF.confirm('Restore ' + esc(d.email) + '?', 'Their account and data come back and they can sign in again.', 'Restore', function () { X.deletedAccounts = X.deletedAccounts.filter(function (x) { return x.id !== d.id; }); log('Restored deleted account', d.email); CF.render(); CF.toast('Account restored'); }); }); });
    } };
  };
  CF.adminPermissions = function () {
    var P = perms(), LV = { NONE: 'No access', VIEW: 'View', EDIT: 'Edit' };
    var html = '<p class="text-[13px] text-mute mb-3">What each staff role can see and change. Owners always have full access.</p><div class="bg-white border border-line rounded overflow-x-auto"><table class="w-full text-[13px]" style="min-width:760px"><thead class="bg-wash text-[12px] text-mute"><tr><th class="text-left font-medium px-3 py-2 border-b border-line">Area</th>' + ROLE_KEYS.map(function (r) { return '<th class="text-left font-medium px-3 py-2 border-b border-line">' + r.charAt(0) + r.slice(1).toLowerCase() + '</th>'; }).join('') + '</tr></thead><tbody>' + PAGES.map(function (pg) { return '<tr class="border-b border-line last:border-0"><td class="px-3 py-2 text-slate-950">' + pg[1] + '</td>' + ROLE_KEYS.map(function (r) { return '<td class="px-3 py-1.5"><select data-perm="' + pg[0] + '|' + r + '" class="cf-input" style="height:30px;width:auto;font-size:12px"' + (r === 'ADMIN' && pg[0] === 'system' ? ' disabled' : '') + '>' + Object.keys(LV).map(function (k) { return '<option value="' + k + '"' + (P[pg[0]][r] === k ? ' selected' : '') + '>' + LV[k] + '</option>'; }).join('') + '</select></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    return { html: html, mount: function (app) { app.querySelectorAll('[data-perm]').forEach(function (s) { s.addEventListener('change', function () { var k = s.getAttribute('data-perm').split('|'); var go = function () { P[k[0]][k[1]] = s.value; log('Changed permission', k[1] + ' · ' + k[0] + ' → ' + s.value); CF.toast('Saved'); }; if (CF.requireApproval && CF.requireApproval('ROLE_CHANGE')) { var prev = P[k[0]][k[1]]; s.value = prev; CF.requestApproval('ROLE_CHANGE', 'Permission ' + k[1] + ' · ' + k[0] + ' → ' + s.options[s.selectedIndex].text, 0, null); } else go(); }); }); } };
  };
  CF.adminExperiments = function () {
    var X = E();
    function rate(v) { return v[0] ? v[1] / v[0] * 100 : 0; }
    var html = ui.table({ minW: '920px', rows: X.experiments, columns: [
      { label: 'Experiment', render: function (x) { return two(esc(x.name), 'Goal: ' + esc(x.metric) + ' · started ' + CF.date(x.started), 'font-medium text-slate-950'); } },
      { label: 'Variant A', align: 'right', render: function (x) { return two(rate(x.a).toFixed(1) + '%', CF.int(x.a[0]) + ' users'); } },
      { label: 'Variant B', align: 'right', render: function (x) { return two(rate(x.b).toFixed(1) + '%', CF.int(x.b[0]) + ' users'); } },
      { label: 'Result', render: function (x) { var d = rate(x.b) - rate(x.a); var n = x.a[0] + x.b[0]; var sig = Math.abs(d) > 1.5 && n > 3000; return x.status === 'DONE' ? ui.status('Winner ' + x.winner, 'good') : sig ? ui.status((d > 0 ? 'B' : 'A') + ' ahead by ' + Math.abs(d).toFixed(1) + ' pts · significant', 'info') : ui.status('Not significant yet', 'muted'); } },
      { label: 'Status', render: function (x) { return x.status === 'RUNNING' ? ui.status('Running · ' + x.split + '/' + (100 - x.split), 'info') : x.status === 'DONE' ? ui.status('Finished', 'good') : ui.status('Draft', 'muted'); } }, dotsCol('data-ex')] });
    return { html: html, action: ui.btn(CF.icon('plus', 'w-4 h-4') + 'New experiment', { kind: 'primary', data: 'data-newex' }), mount: function (app) {
      var n = app.querySelector('[data-newex]'); if (n) n.addEventListener('click', function () { CF.drawer({ eyebrow: 'Experiments', title: 'New experiment', body: '<form class="space-y-4">' + field('Name', inp('name', '')) + field('Goal', sel('metric', ['Checkout started', 'Account connected in 24h', 'Review finished', 'Report downloaded'], 'Checkout started')) + field('Share of users in variant B (%)', inp('split', 50, 'type="number" min="1" max="99"')) + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Start', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box); if (!(d.name || '').trim()) return fail(box, 'Enter a name.'); X.experiments.unshift({ id: 'ex' + Date.now(), name: d.name.trim(), status: 'RUNNING', split: Math.min(99, Math.max(1, Number(d.split) || 50)), metric: d.metric, a: [0, 0], b: [0, 0], started: new Date().toISOString() }); log('Started experiment', d.name.trim()); close(); CF.render(); }); } }); });
      app.querySelectorAll('[data-ex]').forEach(function (b) { b.addEventListener('click', function () { var x = X.experiments.find(function (y) { return y.id === b.getAttribute('data-ex'); }); CF.menu(b, [{ label: 'Ship variant A', disabled: x.status !== 'RUNNING', onClick: function () { x.status = 'DONE'; x.winner = 'A'; log('Finished experiment', x.name + ' · A'); CF.render(); } }, { label: 'Ship variant B', disabled: x.status !== 'RUNNING', onClick: function () { x.status = 'DONE'; x.winner = 'B'; log('Finished experiment', x.name + ' · B'); CF.render(); } }]); }); });
    } };
  };
  CF.adminCapacity = function () {
    var C = E().capacity;
    var html = block('Tax season mode', C.seasonMode ? 'on' : 'off', toggle('season', C.seasonMode, 'data-cap="seasonMode"'), '<div class="divide-y divide-line text-[13px]"><div class="flex flex-wrap items-center justify-between gap-4 px-4 py-3"><span class="text-slate-700">Season dates</span><span class="flex items-center gap-2"><input data-capd="from" type="date" class="cf-input" style="height:32px;width:auto" value="' + C.from + '"> to <input data-capd="to" type="date" class="cf-input" style="height:32px;width:auto" value="' + C.to + '"></span></div>' +
      '<div class="flex items-center justify-between gap-4 px-4 py-3"><span class="text-slate-700">Sync queue order</span><span class="w-56">' + ui.select('prio', [{ value: 'PAID_FIRST', label: 'Paid plans first' }, { value: 'FIFO', label: 'First come, first served' }, { value: 'DEADLINE', label: 'Closest filing deadline first' }], C.priority, 'data-capsel="priority"') + '</span></div>' +
      '<div class="flex items-center justify-between gap-4 px-4 py-3"><span class="text-slate-700">Maximum syncs running at once</span><span class="flex items-center gap-2"><input data-capn="maxConcurrent" type="number" min="10" max="2000" class="cf-input num text-right" style="height:32px;width:100px" value="' + C.maxConcurrent + '"></span></div>' +
      '<div class="flex items-center justify-between gap-4 px-4 py-3"><span><span class="block text-slate-950">Pause Free-plan syncs at peak</span><span class="block text-mute">When the queue is above 5,000. Manual syncs still work.</span></span>' + toggle('pf', C.pauseFree, 'data-cap="pauseFree"') + '</div>' +
      '<div class="flex items-center justify-between gap-4 px-4 py-3"><span class="text-slate-700">Sync queue right now</span><span class="font-medium text-slate-950 num">' + CF.int(C.queue) + ' waiting · about ' + Math.max(1, Math.round(C.queue / C.maxConcurrent * 3)) + ' min</span></div></div>');
    return { html: html, mount: function (app) {
      app.querySelectorAll('[data-cap]').forEach(function (i) { i.addEventListener('change', function () { C[i.getAttribute('data-cap')] = i.checked; log((i.checked ? 'Turned on ' : 'Turned off ') + i.getAttribute('data-cap'), 'Capacity'); CF.render(); CF.toast('Saved'); }); });
      app.querySelectorAll('[data-capd]').forEach(function (i) { i.addEventListener('change', function () { C[i.getAttribute('data-capd')] = i.value; CF.save(); CF.toast('Saved'); }); });
      app.querySelectorAll('[data-capsel]').forEach(function (i) { i.addEventListener('change', function () { C[i.getAttribute('data-capsel')] = i.value; log('Changed sync priority', i.value); CF.toast('Saved'); }); });
      app.querySelectorAll('[data-capn]').forEach(function (i) { i.addEventListener('change', function () { C[i.getAttribute('data-capn')] = Math.min(2000, Math.max(10, Number(i.value) || 10)); log('Changed max concurrent syncs', String(C.maxConcurrent)); CF.render(); }); });
    } };
  };

  CF.flagTarget = function (key) { return E().flagTargets[key] || null; };
  CF.flagTargetText = function (key) { var t = CF.flagTarget(key); if (!t) return ''; var o = []; if (t.plans && t.plans.length) o.push(t.plans.map(planName).join(', ')); if (t.emails && t.emails.length) o.push(plural(t.emails.length, 'user')); return o.length ? 'Only ' + o.join(' + ') : ''; };
  CF.flagTargetDrawer = function (f) {
    var t = E().flagTargets[f.key] || { plans: [], emails: [] };
    CF.drawer({ eyebrow: 'Feature flag', title: 'Target ' + esc(f.name), body: '<form class="space-y-4"><fieldset><legend class="cf-label">Plans</legend><div class="grid grid-cols-2 gap-2 text-[13px]">' + CF.db.plans.map(function (p) { return '<label class="flex items-center gap-2"><input type="checkbox" name="pl_' + p.id + '" class="accent-slate-900"' + (t.plans.indexOf(p.id) >= 0 ? ' checked' : '') + '>' + esc(p.name) + '</label>'; }).join('') + '</div></fieldset>' + field('Specific users (emails, one per line)', '<textarea name="emails" rows="4" class="cf-input font-mono text-[12px]">' + esc(t.emails.join('\n')) + '</textarea>') + '<p class="text-[12px] text-mute">Leave both empty to use the percentage rollout for everyone. When set, only these users get the feature (within the rollout percentage).</p>' + errP() + '</form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save targeting', { kind: 'primary', data: 'data-ok' }),
      mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var form = box.querySelector('form'); var plans = CF.db.plans.filter(function (p) { return form['pl_' + p.id].checked; }).map(function (p) { return p.id; }); var emails = form.emails.value.split(/\s+/).map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean); var bad = emails.filter(function (e) { return !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e); }); if (bad.length) return fail(box, 'Not an email: ' + bad[0]); if (!plans.length && !emails.length) delete E().flagTargets[f.key]; else E().flagTargets[f.key] = { plans: plans, emails: emails }; log('Changed flag targeting', f.name); close(); CF.render(); }); } });
  };

  CF.annAudienceField = function (a) {
    var au = a.audience || { kind: 'ALL', value: '' };
    return ui.field('Audience', '<div class="grid sm:grid-cols-2 gap-3">' + ui.select('audKind', [{ value: 'ALL', label: 'Everyone' }, { value: 'PLAN', label: 'Users on a plan' }, { value: 'COUNTRY', label: 'Users in a country' }, { value: 'EXCHANGE', label: 'Users of an exchange' }], au.kind) + '<input name="audValue" class="cf-input" value="' + esc(au.value || '') + '" placeholder="e.g. FREE, US or Binance"></div>', 'Plan IDs: ' + CF.db.plans.map(function (p) { return p.id; }).join(', '));
  };
  CF.annAudienceRead = function (f) { var k = f.querySelector('[name="audKind"]').value, v = (f.querySelector('[name="audValue"]').value || '').trim(); return k === 'ALL' || !v ? { kind: 'ALL', value: '' } : { kind: k, value: k === 'EXCHANGE' ? v : v.toUpperCase() }; };
  CF.annVisible = function (a) {
    var au = a.audience; if (!au || au.kind === 'ALL') return true;
    var u = CF.me(); if (!u) return false;
    if (au.kind === 'PLAN') return (CF.db.subscription && CF.db.subscription.plan) === au.value;
    if (au.kind === 'COUNTRY') return (u.jurisdiction || 'US') === au.value;
    if (au.kind === 'EXCHANGE') return CF.db.accounts.some(function (x) { return x.name.toLowerCase().indexOf(au.value.toLowerCase()) >= 0; });
    return true;
  };
  CF.annAudienceText = function (a) { var au = a.audience; if (!au || au.kind === 'ALL') return 'Everyone'; return { PLAN: 'Plan ', COUNTRY: 'Country ', EXCHANGE: 'Exchange ' }[au.kind] + au.value; };

  CF.adminAuditByStaff = function () {
    var A = admin(), X = E(), weekAgo = NOW - 7 * 86400000;
    var by = {}; A.audit.forEach(function (a) { if (Date.parse(a.at) < weekAgo - 30 * 86400000) return; var o = by[a.actor] || (by[a.actor] = { actor: a.actor, role: a.role, total: 0, week: 0, exports: 0, views: 0, last: a.at }); o.total++; if (Date.parse(a.at) >= weekAgo) o.week++; if (/Export/i.test(a.action)) o.exports++; if (/Viewed user workspace/.test(a.action)) o.views++; if (a.at > o.last) o.last = a.at; });
    var rows = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.week - a.week; });
    var html = ui.table({ minW: '820px', rows: rows, rowAttrs: function (r) { return 'data-href="#/admin/audit?actor=' + encodeURIComponent(r.actor) + '"'; }, columns: [{ label: 'Staff member', render: function (r) { return two(esc(r.actor === 'system' ? 'System' : r.actor), esc(r.role)); } }, { label: 'Actions (7 days)', align: 'right', render: function (r) { return CF.int(r.week); } }, { label: 'Actions (37 days)', align: 'right', render: function (r) { return CF.int(r.total); } }, { label: 'Exports', align: 'right', render: function (r) { return r.exports ? '<span class="text-amber-800 font-medium">' + r.exports + '</span>' : '0'; } }, { label: 'Workspaces viewed', align: 'right', render: function (r) { return r.views; } }, { label: 'Last action', render: function (r) { return CF.ago(r.last); } }] }) +
      '<div class="mt-8">' + block('Staff activity alerts', 'sent to the owners and Slack', '', '<div class="divide-y divide-line">' + X.staffAlerts.map(function (s) { return '<div class="flex items-center justify-between gap-6 px-4 py-3"><span class="text-[14px] text-slate-950">' + esc(s.rule) + '</span>' + toggle('sa', s.on, 'data-salert="' + s.id + '"') + '</div>'; }).join('') + '</div>') + '</div>';
    return { html: html, mount: function (app) { app.querySelectorAll('tr[data-href]').forEach(function (tr) { tr.addEventListener('click', function () { location.hash = tr.getAttribute('data-href').slice(1); }); }); app.querySelectorAll('[data-salert]').forEach(function (i) { i.addEventListener('change', function () { var s = X.staffAlerts.find(function (x) { return x.id === i.getAttribute('data-salert'); }); s.on = i.checked; log((s.on ? 'Turned on' : 'Turned off') + ' staff alert', s.rule); CF.toast('Saved'); }); }); } };
  };

  CF.adminSanctions = function () {
    var S = E().sanctions;
    var html = block('Sanctions screening', esc(S.list) + ' · last run ' + CF.ago(S.lastRun), '<span class="flex items-center gap-3">' + toggle('sn', S.on, 'data-snon') + ui.btn('Run now', { size: 'sm', data: 'data-snrun' }) + '</span>', '<p class="px-4 pt-3 text-[13px] text-mute">Checks sign-up names, billing countries and connected wallet addresses against the OFAC SDN list daily. Payments are screened separately by Paddle.</p>' + flush(ui.table({ rowClick: false, rows: S.hits, empty: 'No matches.', columns: [{ label: 'User', render: function (h) { return '<span class="font-medium text-slate-950">' + esc(h.email) + '</span>'; } }, { label: 'Match', render: function (h) { return two(esc(h.match), '<span class="font-mono">' + esc(h.address) + '</span>'); } }, { label: 'Confidence', align: 'right', render: function (h) { return h.score + '%'; } }, { label: 'Status', render: function (h) { return h.status === 'OPEN' ? ui.status('Needs review', 'bad') : h.status === 'CONFIRMED' ? ui.status('Confirmed · blocked', 'bad') : ui.status('Cleared', 'good'); } }, dotsCol('data-sn')] })));
    return { html: html, mount: function (app) {
      var on = app.querySelector('[data-snon]'); if (on) on.addEventListener('change', function () { S.on = on.checked; log((on.checked ? 'Turned on' : 'Turned off') + ' sanctions screening', 'Risk'); CF.render(); });
      var run = app.querySelector('[data-snrun]'); if (run) run.addEventListener('click', function () { S.lastRun = new Date().toISOString(); log('Ran sanctions screening', CF.db.users.length + ' users'); CF.render(); CF.toast('Screened ' + CF.db.users.length + ' users · no new matches'); });
      app.querySelectorAll('[data-sn]').forEach(function (b) { b.addEventListener('click', function () { var h = S.hits.find(function (x) { return x.id === b.getAttribute('data-sn'); }); CF.menu(b, [{ label: 'Clear (false positive)', disabled: h.status !== 'OPEN', onClick: function () { h.status = 'CLEARED'; log('Cleared sanctions match', h.email); CF.render(); } }, { label: 'Confirm and block account', danger: true, disabled: h.status === 'CONFIRMED', onClick: function () { CF.confirm('Confirm this match?', 'The account is blocked, its data is kept under legal hold and compliance is notified. Do not tell the user the reason.', 'Confirm and block', function () { h.status = 'CONFIRMED'; var u = CF.db.users.find(function (x) { return x.email === h.email; }); if (u) u.enabled = false; log('Confirmed sanctions match', h.email); CF.render(); }, true); } }]); }); });
    } };
  };

  CF.userSupportAccess = function () {
    var me0 = CF.me(), c = E().consent[me0 ? me0.id : ''] || null, active = c && Date.parse(c.until) > Date.now();
    var html = '<div class="mt-10"><h2 class="text-[14px] font-semibold text-slate-950 pb-2">Support access</h2><div class="border-t border-line py-5 grid md:grid-cols-[minmax(0,240px)_1fr] gap-2 md:gap-10"><div><p class="text-[14px] font-medium text-slate-950">Let support see your account</p><p class="text-[13px] text-mute mt-0.5">Off by default. Every action support takes is listed in your activity.</p></div><div>' +
      (active ? '<div class="flex flex-wrap items-center gap-3">' + ui.status((c.scope === 'EDIT' ? 'Support can view and edit' : 'Support can view') + ' until ' + CF.dateTime(c.until), 'good') + ui.btn('Revoke now', { size: 'sm', kind: 'danger-ghost', data: 'data-revoke' }) + '</div>' :
        '<div class="flex flex-wrap items-end gap-3"><label class="block"><span class="cf-label">Access</span>' + ui.select('scope', [{ value: 'VIEW', label: 'View only' }, { value: 'EDIT', label: 'View and fix my data' }], 'VIEW') + '</label><label class="block"><span class="cf-label">For</span>' + ui.select('dur', [{ value: '1', label: '24 hours' }, { value: '7', label: '7 days' }], '1') + '</label>' + ui.btn('Grant access', { kind: 'primary', data: 'data-grant' }) + '</div>') + '</div></div></div>';
    return { html: html, mount: function (app) {
      var g = app.querySelector('[data-grant]'); if (g) g.addEventListener('click', function () { var scope = app.querySelector('[name="scope"]').value, dur = Number(app.querySelector('[name="dur"]').value); E().consent[CF.me().id] = { scope: scope, until: new Date(Date.now() + dur * 86400000).toISOString(), grantedAt: new Date().toISOString() }; CF.db.activity.unshift({ at: new Date().toISOString(), who: CF.me().firstName + ' ' + CF.me().lastName, what: 'Granted support ' + (scope === 'EDIT' ? 'edit' : 'view') + ' access for ' + (dur === 1 ? '24 hours' : '7 days') }); CF.save(); CF.render(); CF.toast('Support access granted'); });
      var r = app.querySelector('[data-revoke]'); if (r) r.addEventListener('click', function () { delete E().consent[CF.me().id]; CF.db.activity.unshift({ at: new Date().toISOString(), who: CF.me().firstName + ' ' + CF.me().lastName, what: 'Revoked support access' }); CF.save(); CF.render(); CF.toast('Support access revoked'); });
    } };
  };
})();
