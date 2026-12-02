(function () {
  var ui = CF.ui;
  var esc = CF.esc;
  var OPTS = function (title) { return { layout: 'app', auth: true, admin: true, group: 'Admin', title: title }; };
  var DOTS = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';

  function iso(daysAgo, h) { var d = new Date(Date.parse(CF.NOW) - daysAgo * 86400000); if (h != null) d.setUTCHours(h, 0, 0, 0); return d.toISOString(); }
  function plural(n, w) { return CF.int(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function block(title, meta, action, inner) {
    return '<section class="bg-white border border-line rounded overflow-hidden"><div class="flex items-center justify-between gap-3 px-4 h-12 border-b border-line"><div class="flex items-baseline gap-2 min-w-0"><h2 class="text-[14px] font-semibold text-slate-950 whitespace-nowrap">' + title + '</h2>' + (meta ? '<span class="text-[12px] text-mute truncate">' + meta + '</span>' : '') + '</div>' + (action || '') + '</div>' + inner + '</section>';
  }
  function flush(t) { return t.replace('bg-white border border-line rounded overflow-x-auto', 'overflow-x-auto'); }
  function two(main, sub, mainCls) { return '<span class="block whitespace-nowrap ' + (mainCls || 'text-slate-950') + '">' + main + '</span>' + (sub ? '<span class="block text-[12px] text-mute whitespace-nowrap">' + sub + '</span>' : ''); }
  function dotsCol(attr) { return { label: '<span class="sr-only">Actions</span>', align: 'right', width: '48px', render: function (r) { return '<button type="button" ' + attr + '="' + esc(r.id) + '" class="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-950" aria-label="Actions">' + DOTS + '</button>'; } }; }
  function toggle(name, on, attrs) {
    return '<label class="relative inline-flex items-center cursor-pointer shrink-0"><input type="checkbox" name="' + name + '" class="sr-only peer"' + (on ? ' checked' : '') + ' ' + (attrs || '') + '><span class="w-9 h-5 rounded-full bg-slate-300 peer-checked:bg-slate-950 transition-colors"></span><span class="absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4"></span></label>';
  }
  function chip(label, value, attr, on) {
    return '<button type="button" ' + attr + ' class="inline-flex items-center gap-1.5 h-9 px-3 rounded border text-[13px] whitespace-nowrap bg-white ' + (on ? 'border-slate-400' : 'border-line hover:border-slate-400') + '"><span class="text-mute">' + label + '</span><span class="font-medium text-slate-950">' + esc(value) + '</span>' + CF.icon('chevron', 'w-3.5 h-3.5 text-mute') + '</button>';
  }
  function qhref(base, q, patch) {
    var o = {}; for (var k in q) if (q[k]) o[k] = q[k]; for (var j in patch) { if (patch[j]) o[j] = patch[j]; else delete o[j]; }
    var qs = Object.keys(o).map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&');
    return '#' + base + (qs ? '?' + qs : '');
  }
  function goQ(base, q, patch) { location.hash = qhref(base, q, patch).slice(1); }
  function hbar(pct, cls) { return '<span class="block w-full h-1.5 rounded-full bg-slate-100 overflow-hidden"><span class="block h-full rounded-full ' + (cls || 'bg-slate-400') + '" style="width:' + Math.max(1, Math.min(100, pct)) + '%"></span></span>'; }
  function meEmail() { var m = CF.me(); return m ? m.email : 'admin'; }
  function log(action, target) { var A = data(); A.audit.unshift({ id: 'au' + Date.now() + Math.floor(Math.random() * 1000), at: new Date().toISOString(), actor: meEmail(), role: 'Admin', action: action, target: target, ip: '203.0.113.24' }); CF.save(); }
  function csvDownload(name, rows) {
    var text = rows.map(function (l) { return l.map(function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; a.click();
  }

  function seed() {
    var U = CF.db.users;
    var planOf = function (id) { return CF.db.plans.find(function (p) { return p.id === id; }) || CF.db.plans[0]; };
    var subs = U.filter(function (u) { return u.plan && u.plan !== 'FREE'; }).map(function (u, i) {
      var p = planOf(u.plan);
      var status = i === 3 ? 'PAST_DUE' : i === 5 ? 'CANCELED' : 'ACTIVE';
      var start = u.createdAt || iso(400);
      var renew = new Date(Date.parse(CF.NOW) + (40 + i * 23) * 86400000).toISOString();
      return {
        id: 'sub_' + (1001 + i), userId: u.id, name: u.firstName + ' ' + u.lastName, email: u.email, plan: p.id, amount: p.price, status: status,
        startedAt: start, renewsAt: renew, cancelAtPeriodEnd: i === 4, card: ['Visa ending 4242', 'Mastercard ending 5454', 'Amex ending 0005', 'Visa ending 1881'][i % 4],
        failedAt: status === 'PAST_DUE' ? iso(3) : null, canceledAt: status === 'CANCELED' ? iso(18) : null,
        invoices: [0, 1].map(function (k) { return { id: 'inv_' + (5200 + i * 3 + k), date: new Date(Date.parse(start) + k * 365 * 86400000).toISOString(), amount: p.price, status: status === 'PAST_DUE' && k === 1 ? 'FAILED' : 'PAID' }; }).filter(function (v) { return Date.parse(v.date) < Date.parse(CF.NOW); })
      };
    });
    var tickets = [
      { id: 'T-1042', email: 'priya.nair@example.com', name: 'Priya Nair', subject: 'Kraken 1099-DA total does not match CoinFetchr', category: 'TAX', priority: 'HIGH', status: 'OPEN', assignee: null, createdAt: iso(0.2), messages: [{ from: 'user', at: iso(0.2), body: 'My Kraken 1099-DA shows $41,250 in proceeds but CoinFetchr shows $40,980. Which one should I file with?' }] },
      { id: 'T-1041', email: 'marcus.chen@example.com', name: 'Marcus Chen', subject: 'Binance sync stopped after API key rotation', category: 'SYNC', priority: 'NORMAL', status: 'PENDING', assignee: 'sam.ortiz@coinfetchr.com', createdAt: iso(1), messages: [{ from: 'user', at: iso(1.1), body: 'I rotated my Binance API key and now the sync fails every time.' }, { from: 'staff', who: 'Sam Ortiz', at: iso(0.9), body: 'Thanks Marcus. Please open Accounts → Binance → Edit connection and paste the new key and secret. Let me know if it still fails.' }] },
      { id: 'T-1040', email: 'lena.moreau@example.com', name: 'Lena Moreau', subject: 'Charged twice for the Basic plan', category: 'BILLING', priority: 'HIGH', status: 'OPEN', assignee: 'nina.patel@coinfetchr.com', createdAt: iso(1.5), messages: [{ from: 'user', at: iso(1.5), body: 'I see two charges of $25 on my card statement from yesterday.' }] },
      { id: 'T-1039', email: 'h.weber@example.com', name: 'Hans Weber', subject: 'Please delete my account and all data', category: 'PRIVACY', priority: 'NORMAL', status: 'OPEN', assignee: null, createdAt: iso(2), messages: [{ from: 'user', at: iso(2), body: 'Under GDPR I request deletion of my account and all associated data.' }] },
      { id: 'T-1038', email: 'ravi.patel@example.com', name: 'Ravi Patel', subject: 'How are staking rewards valued?', category: 'TAX', priority: 'LOW', status: 'CLOSED', assignee: 'sam.ortiz@coinfetchr.com', createdAt: iso(6), messages: [{ from: 'user', at: iso(6), body: 'At what price are my ETH staking rewards counted?' }, { from: 'staff', who: 'Sam Ortiz', at: iso(5.8), body: 'Rewards are ordinary income at the fair market value when you receive them. That value becomes the cost basis of those coins.' }] },
      { id: 'T-1037', email: 'grace.kim@example.com', name: 'Grace Kim', subject: 'Can my CPA download the package?', category: 'ACCOUNT', priority: 'LOW', status: 'CLOSED', assignee: 'nina.patel@coinfetchr.com', createdAt: iso(9), messages: [{ from: 'user', at: iso(9), body: 'Does my accountant need their own plan?' }, { from: 'staff', who: 'Nina Patel', at: iso(8.9), body: 'No. Invite them from Team & access with View & export access and they can download the CPA package.' }] }
    ];
    tickets.forEach(function (t) { t.updatedAt = t.messages[t.messages.length - 1].at; });
    var providers = [
      ['coinbase', 'Coinbase', 'EXCHANGE', 'API', 'OPERATIONAL', 99.6, 1840, 410, null],
      ['kraken', 'Kraken', 'EXCHANGE', 'API', 'OPERATIONAL', 99.1, 960, 520, null],
      ['binance', 'Binance', 'EXCHANGE', 'API', 'DEGRADED', 92.4, 1210, 880, 'Intermittent 418 responses from /sapi/v1/asset endpoints'],
      ['kucoin', 'KuCoin', 'EXCHANGE', 'API', 'OPERATIONAL', 98.8, 340, 610, null],
      ['bybit', 'Bybit', 'EXCHANGE', 'CSV', 'OPERATIONAL', 100, 220, 0, null],
      ['bitcoin', 'Bitcoin', 'CHAIN', 'ADDRESS', 'OPERATIONAL', 99.8, 1120, 350, null],
      ['ethereum', 'Ethereum', 'CHAIN', 'ADDRESS', 'OPERATIONAL', 99.4, 2310, 470, null],
      ['arbitrum', 'Arbitrum', 'CHAIN', 'ADDRESS', 'OUTAGE', 71.3, 410, 2400, 'Explorer API returned 429 Too Many Requests'],
      ['polygon', 'Polygon', 'CHAIN', 'ADDRESS', 'OPERATIONAL', 98.9, 530, 520, null],
      ['solana', 'Solana', 'CHAIN', 'ADDRESS', 'OPERATIONAL', 97.7, 690, 760, null]
    ].map(function (r, i) { return { id: r[0], name: r[1], kind: r[2], method: r[3], status: r[4], successRate: r[5], accounts: r[6], latencyMs: r[7], lastError: r[8], enabled: true, syncsPaused: false, lastSuccess: iso(r[4] === 'OUTAGE' ? 0.9 : 0.01 + i * 0.002) }; });
    return {
      subs: subs, tickets: tickets, providers: providers,
      missing: [
        { id: 'mp1', asset: 'AVAX', chain: 'Avalanche', contract: 'native', txCount: 14, users: 6, firstSeen: iso(41) },
        { id: 'mp2', asset: 'ARB', chain: 'Arbitrum', contract: '0x912ce59144191c1204e64559fe8253a0e49e6548', txCount: 9, users: 3, firstSeen: iso(160) },
        { id: 'mp3', asset: 'UNI', chain: 'Ethereum', contract: '0x1f9840a85d5af5bf1d1762f925bdaddc4201f984', txCount: 4, users: 2, firstSeen: iso(12) },
        { id: 'mp4', asset: 'PEPE2', chain: 'Ethereum', contract: '0x6b17ea41e8f3c2b2ad5e93a1cbbdd4f2b33f71a0', txCount: 31, users: 19, firstSeen: iso(4) }
      ],
      spam: [
        { id: 'sp1', symbol: 'USDC-CLAIM', chain: 'Ethereum', contract: '0x3d2a7c5e0f81b94a6e2c19d03f7a8b4c5e6d9f10', reason: 'Fake claim link in token name', addedBy: 'nina.patel@coinfetchr.com', addedAt: iso(30), txCount: 412 },
        { id: 'sp2', symbol: 'ETHG', chain: 'Arbitrum', contract: '0x7a9f0c3e2b18d4a65c90e1f7b3d28a4c6e5f0b12', reason: 'Airdropped dust, no liquidity', addedBy: 'system', addedAt: iso(55), txCount: 288 },
        { id: 'sp3', symbol: 'BONUS', chain: 'Polygon', contract: '0x0c4e8b9d2a1f7e3c5b60d9a8f2e1c7b4d3a5e6f7', reason: 'Phishing site in token metadata', addedBy: 'sam.ortiz@coinfetchr.com', addedAt: iso(90), txCount: 97 }
      ],
      overrides: [
        { id: 'po1', asset: 'LUNC', date: '2022-05-12', priceUsd: 0.00012, source: 'Manual', by: 'nina.patel@coinfetchr.com', at: iso(200), note: 'Provider returned pre-crash price for the day' },
        { id: 'po2', asset: 'FTT', date: '2022-11-10', priceUsd: 2.31, source: 'Manual', by: 'sam.ortiz@coinfetchr.com', at: iso(150), note: 'Exchange halted; used last traded price' }
      ],
      taxYears: [
        { year: 2026, status: 'OPEN', deadline: '2027-04-15', extension: '2027-10-15', brokerForms: '2027-02-16', boxes: 'G–L', basisReported: 'Proceeds and basis for covered assets', st: 24, lt: 15, note: 'Brokers report cost basis for assets acquired on or after Jan 1, 2026.' },
        { year: 2025, status: 'FILING', deadline: '2026-04-15', extension: '2026-10-15', brokerForms: '2026-02-17', boxes: 'G–L', basisReported: 'Gross proceeds only', st: 24, lt: 15, note: 'First year of Form 1099-DA. Wallet-by-wallet basis required (Rev. Proc. 2024-28).' },
        { year: 2024, status: 'CLOSED', deadline: '2025-04-15', extension: '2025-10-15', brokerForms: '—', boxes: 'A–F', basisReported: 'No broker reporting', st: 24, lt: 15, note: 'Universal cost basis allowed.' }
      ],
      audit: [
        { id: 'au1', at: iso(0.05), actor: 'nina.patel@coinfetchr.com', role: 'Support', action: 'Replied to ticket', target: 'T-1041', ip: '198.51.100.7' },
        { id: 'au2', at: iso(0.3), actor: 'system', role: 'System', action: 'Marked provider degraded', target: 'Binance', ip: '—' },
        { id: 'au3', at: iso(1.2), actor: 'alex.morgan@example.com', role: 'Admin', action: 'Published announcement', target: '2026 Form 1099-DA notice', ip: '203.0.113.24' },
        { id: 'au4', at: iso(2.4), actor: 'sam.ortiz@coinfetchr.com', role: 'Support', action: 'Viewed user workspace', target: 'priya.nair@example.com', ip: '198.51.100.12' },
        { id: 'au5', at: iso(3.1), actor: 'tom.reyes@coinfetchr.com', role: 'Finance', action: 'Refunded invoice', target: 'inv_5207 · $25.00', ip: '192.0.2.44' },
        { id: 'au6', at: iso(5), actor: 'alex.morgan@example.com', role: 'Admin', action: 'Changed feature flag', target: 'Specific ID lot picker → 100%', ip: '203.0.113.24' },
        { id: 'au7', at: iso(8), actor: 'nina.patel@coinfetchr.com', role: 'Support', action: 'Added spam token', target: 'USDC-CLAIM (Ethereum)', ip: '198.51.100.7' },
        { id: 'au8', at: iso(12), actor: 'alex.morgan@example.com', role: 'Admin', action: 'Suspended user', target: 'spam.bot@example.net', ip: '203.0.113.24' }
      ],
      settings: {
        maintenance: false, maintenanceMsg: 'CoinFetchr is undergoing scheduled maintenance. Syncing is paused and will resume shortly.',
        signups: true, csvImport: true, apiSync: true, emails: true,
        flags: [
          { key: 'lot_picker', name: 'Specific ID lot picker', desc: 'Choose lots per sale on Form 8949', enabled: true, rollout: 100 },
          { key: 'form_1099_recon', name: '1099-DA reconciliation', desc: 'Match broker forms line by line', enabled: true, rollout: 100 },
          { key: 'planning_sim', name: 'Simulate sale in Planning', desc: 'What-if tax on a planned sale', enabled: true, rollout: 50 },
          { key: 'cpa_portal', name: 'Accountant client list', desc: 'Firm view across client workspaces', enabled: false, rollout: 0 },
          { key: 'defi_parser', name: 'DeFi transaction parser v2', desc: 'New classifier for contract interactions', enabled: true, rollout: 10 }
        ],
        staff: [
          { id: 'st1', name: 'Alex Morgan', email: 'alex.morgan@example.com', role: 'OWNER', mfa: true, lastActive: iso(0.01) },
          { id: 'st2', name: 'Nina Patel', email: 'nina.patel@coinfetchr.com', role: 'SUPPORT', mfa: true, lastActive: iso(0.05) },
          { id: 'st3', name: 'Sam Ortiz', email: 'sam.ortiz@coinfetchr.com', role: 'SUPPORT', mfa: true, lastActive: iso(0.4) },
          { id: 'st4', name: 'Tom Reyes', email: 'tom.reyes@coinfetchr.com', role: 'FINANCE', mfa: false, lastActive: iso(3) },
          { id: 'st5', name: 'Ines Duarte', email: 'ines.duarte@coinfetchr.com', role: 'ENGINEER', mfa: true, lastActive: iso(1) }
        ]
      }
    };
  }
  function data() { if (!CF.db.admin) { CF.db.admin = seed(); CF.save(); } return CF.db.admin; }
  CF.adminData = data;

  var SUB_STATUS = { ACTIVE: ['Active', 'good'], PAST_DUE: ['Past due', 'bad'], CANCELED: ['Canceled', 'muted'] };
  var T_STATUS = { OPEN: ['Open', 'info'], PENDING: ['Waiting on customer', 'muted'], CLOSED: ['Closed', 'good'] };
  var T_CAT = { TAX: 'Tax question', SYNC: 'Sync', BILLING: 'Billing', ACCOUNT: 'Account', PRIVACY: 'Privacy request' };
  var PRIO = { HIGH: ['High', 'text-red-700', 'bg-red-600'], NORMAL: ['Normal', 'text-slate-700', 'bg-slate-400'], LOW: ['Low', 'text-slate-500', 'bg-slate-300'] };
  var P_STATUS = { OPERATIONAL: ['Operational', 'good'], DEGRADED: ['Degraded', 'warn'], OUTAGE: ['Outage', 'bad'] };
  var ROLES = { OWNER: 'Owner', ADMIN: 'Admin', SUPPORT: 'Support', FINANCE: 'Finance', ENGINEER: 'Engineer' };
  var ROLE_DESC = { OWNER: 'Everything, including billing and staff', ADMIN: 'Everything except ownership transfer', SUPPORT: 'Users, tickets, sync jobs. View-only billing', FINANCE: 'Subscriptions, refunds and invoices', ENGINEER: 'Integrations, sync jobs, prices, flags' };
  function planName(id) { var p = CF.db.plans.find(function (x) { return x.id === id; }); return p ? p.name : id; }
  function staffName(email) { var s = data().settings.staff.find(function (x) { return x.email === email; }); return s ? s.name : email; }
  function prioCell(p) { var x = PRIO[p] || PRIO.NORMAL; return '<span class="inline-flex items-center gap-2 whitespace-nowrap text-[12px] font-medium ' + x[1] + '"><span class="w-[3px] h-4 rounded-sm ' + x[2] + '"></span>' + x[0] + '</span>'; }

  CF.route('/admin', function () {
    var A = data();
    var users = CF.db.users;
    var paying = A.subs.filter(function (s) { return s.status !== 'CANCELED'; });
    var arr = paying.reduce(function (s, x) { return s + x.amount; }, 0);
    var newUsers = users.filter(function (u) { return Date.parse(CF.NOW) - Date.parse(u.createdAt || CF.NOW) < 30 * 86400000; }).length;
    var openT = A.tickets.filter(function (t) { return t.status === 'OPEN'; });
    var figs = ui.figures([
      { label: 'Users', value: CF.int(users.length), sub: newUsers + ' joined in the last 30 days' },
      { label: 'Paying customers', value: CF.int(paying.length), sub: Math.round(paying.length / users.length * 100) + '% of users' },
      { label: 'Annual recurring revenue', value: CF.money(arr, { whole: true }), sub: 'From ' + plural(paying.length, 'subscription') },
      { label: 'Open tickets', value: CF.int(openT.length), sub: openT.filter(function (t) { return !t.assignee; }).length + ' unassigned' }
    ]);
    var failedJobs = CF.db.syncJobs.filter(function (j) { return j.status === 'FAILED'; });
    var badProv = A.providers.filter(function (p) { return p.status !== 'OPERATIONAL'; });
    var pastDue = A.subs.filter(function (s) { return s.status === 'PAST_DUE'; });
    var privacy = A.tickets.filter(function (t) { return t.category === 'PRIVACY' && t.status !== 'CLOSED'; });
    var alerts = [];
    badProv.forEach(function (p) { alerts.push([p.status === 'OUTAGE' ? 'HIGH' : 'NORMAL', p.name + ' ' + (p.status === 'OUTAGE' ? 'outage' : 'degraded'), (p.lastError || '') + ' · ' + p.successRate + '% success', '#/admin/integrations']); });
    failedJobs.forEach(function (j) { alerts.push(['NORMAL', 'Sync failed: ' + j.account, j.user + ' · ' + (j.error || ''), '#/admin/ops?status=FAILED']); });
    pastDue.forEach(function (s) { alerts.push(['NORMAL', 'Payment failed: ' + s.name, planName(s.plan) + ' · ' + CF.money(s.amount) + ' · ' + s.card, '#/admin/subscriptions?status=PAST_DUE']); });
    privacy.forEach(function (t) { alerts.push(['HIGH', 'Privacy request: ' + t.name, t.subject + ' · due within 30 days', '#/admin/support?t=' + t.id]); });
    if (A.missing.length) alerts.push(['LOW', plural(A.missing.length, 'token') + ' without prices', A.missing.reduce(function (s, m) { return s + m.users; }, 0) + ' users affected', '#/admin/tokens']);
    var rank = { HIGH: 0, NORMAL: 1, LOW: 2 };
    alerts.sort(function (a, b) { return rank[a[0]] - rank[b[0]]; });
    var attention = block('Needs attention', plural(alerts.length, 'item'), '', '<ul class="divide-y divide-line">' + alerts.map(function (a) {
      return '<li><a href="' + a[3] + '" class="flex items-center gap-4 px-4 py-3 hover:bg-wash"><span class="w-20 shrink-0">' + prioCell(a[0]) + '</span><span class="min-w-0 flex-1"><span class="block text-[13px] font-medium text-slate-950 truncate">' + esc(a[1]) + '</span><span class="block text-[12px] text-mute truncate">' + esc(a[2]) + '</span></span>' + CF.icon('chevron', 'w-4 h-4 text-slate-400 -rotate-90') + '</a></li>';
    }).join('') + '</ul>');
    var recent = users.slice().sort(function (a, b) { return (b.createdAt || '') < (a.createdAt || '') ? -1 : 1; }).slice(0, 5);
    var signups = block('Recent signups', '', ui.btn('All users', { size: 'sm', href: '#/admin/users' }), flush(ui.table({
      minW: '520px',
      columns: [
        { label: 'User', render: function (u) { return two(esc(u.firstName + ' ' + u.lastName), esc(u.email), 'font-medium text-slate-950'); } },
        { label: 'Plan', render: function (u) { return '<span class="text-slate-700">' + planName(u.plan) + '</span>'; } },
        { label: 'Joined', render: function (u) { return '<span class="whitespace-nowrap text-slate-700">' + CF.date(u.createdAt) + '</span>'; } },
        { label: 'Transactions', align: 'right', render: function (u) { return CF.int(u.transactions); } }
      ],
      rows: recent, rowAttrs: function (u) { return 'data-href="#/admin/users/' + u.id + '"'; }
    })));
    var health = block('Service health', A.providers.length - badProv.length + ' of ' + A.providers.length + ' operational', ui.btn('Integrations', { size: 'sm', href: '#/admin/integrations' }), '<ul class="divide-y divide-line">' + A.providers.slice().sort(function (a, b) { return a.successRate - b.successRate; }).slice(0, 5).map(function (p) {
      var s = P_STATUS[p.status];
      return '<li class="flex items-center gap-3 px-4 py-2.5"><span class="flex-1 min-w-0 text-[13px] text-slate-950">' + esc(p.name) + '</span><span class="w-28">' + ui.status(s[0], s[1]) + '</span><span class="w-14 text-right text-[12px] text-mute num">' + p.successRate + '%</span></li>';
    }).join('') + '</ul>');
    var mix = {};
    users.forEach(function (u) { mix[u.plan || 'FREE'] = (mix[u.plan || 'FREE'] || 0) + 1; });
    var maxMix = Math.max.apply(null, Object.keys(mix).map(function (k) { return mix[k]; }));
    var plans = block('Users by plan', '', ui.btn('Subscriptions', { size: 'sm', href: '#/admin/subscriptions' }), '<ul class="px-4 py-3 space-y-2.5">' + CF.db.plans.filter(function (p) { return mix[p.id]; }).map(function (p) {
      return '<li class="grid grid-cols-[96px_1fr_28px] items-center gap-3 text-[13px]"><span class="text-slate-700">' + p.name + '</span>' + hbar(mix[p.id] / maxMix * 100, 'bg-slate-500') + '<span class="text-right num text-slate-950">' + mix[p.id] + '</span></li>';
    }).join('') + '</ul>');
    return {
      html: ui.page({ title: 'Admin overview', subtitle: 'Platform status · ' + CF.dateTime(CF.NOW) }) + figs +
        '<div class="mt-8 grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6 items-start"><div class="space-y-6 min-w-0">' + attention + signups + '</div><div class="space-y-6 min-w-0">' + health + plans + '</div></div>',
      mount: function (app) { app.querySelectorAll('tr[data-href]').forEach(function (tr) { tr.addEventListener('click', function () { location.hash = tr.getAttribute('data-href').slice(1); }); }); }
    };
  }, OPTS('Admin overview'));

  function subDrawer(s) {
    var st = SUB_STATUS[s.status];
    CF.drawer({
      eyebrow: 'Subscription · ' + esc(s.id), title: esc(s.name), subtitle: esc(s.email), wide: true,
      body: ui.kv([
        ['Status', ui.status(st[0], st[1]) + (s.cancelAtPeriodEnd && s.status === 'ACTIVE' ? ' <span class="text-[12px] text-mute">· cancels at period end</span>' : '')],
        ['Plan', planName(s.plan) + ' · ' + CF.money(s.amount) + ' / year'],
        ['Started', CF.date(s.startedAt)],
        [s.status === 'CANCELED' ? 'Canceled' : 'Renews', s.status === 'CANCELED' ? CF.date(s.canceledAt) : CF.date(s.renewsAt)],
        ['Payment method', esc(s.card)],
        ['Processor', 'Paddle · merchant of record']
      ]) +
        '<h3 class="text-[14px] font-semibold text-slate-950 mt-7 mb-2">Invoices</h3>' + ui.table({
          dense: true,
          columns: [
            { label: 'Invoice', render: function (v) { return '<span class="font-mono text-[12px]">' + esc(v.id) + '</span>'; } },
            { label: 'Date', render: function (v) { return CF.date(v.date); } },
            { label: 'Status', render: function (v) { return v.status === 'PAID' ? ui.status('Paid', 'good') : v.status === 'REFUNDED' ? ui.status('Refunded', 'muted') : ui.status('Failed', 'bad'); } },
            { label: 'Amount', align: 'right', render: function (v) { return CF.money(v.amount); } }
          ],
          rows: s.invoices, empty: 'No invoices yet.'
        }),
      footer: ui.btn('Close', { data: 'data-close' }) + (s.status !== 'CANCELED' ? ui.btn('Change plan', { kind: 'primary', data: 'data-subplan' }) : ''),
      mount: function (box, close) { var b = box.querySelector('[data-subplan]'); if (b) b.addEventListener('click', function () { close(); changePlan(s); }); }
    });
  }
  function changePlan(s) {
    CF.drawer({
      eyebrow: esc(s.name), title: 'Change plan',
      body: '<form data-cp>' + ui.field('New plan', ui.select('plan', CF.db.plans.filter(function (p) { return p.id !== 'FREE'; }).map(function (p) { return { value: p.id, label: p.name + ' · $' + p.price + ' / year · ' + CF.int(p.limit) + ' transactions' }; }), s.plan)) +
        '<div class="mt-4">' + ui.field('Reason (internal)', '<textarea name="reason" rows="3" class="cf-input" placeholder="e.g. Customer asked by email"></textarea>') + '</div>' +
        '<p class="mt-4 text-[13px] text-mute">Upgrades are prorated and charged now. Downgrades apply at the next renewal.</p></form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Change plan', { kind: 'primary', data: 'data-cpsave' }),
      mount: function (box, close) {
        box.querySelector('[data-cpsave]').addEventListener('click', function () {
          var np = box.querySelector('[name=plan]').value;
          if (np === s.plan) { close(); return; }
          var from = planName(s.plan);
          var p = CF.db.plans.find(function (x) { return x.id === np; });
          s.plan = np; s.amount = p.price; close(); log('Changed plan', s.email + ' · ' + from + ' → ' + p.name); CF.render(); CF.toast('Plan changed to ' + p.name);
        });
      }
    });
  }

  CF.route('/admin/subscriptions', function (p, q) {
    q = q || {};
    var A = data();
    var status = SUB_STATUS[q.status] ? q.status : '';
    var plan = q.plan || '';
    var list = A.subs.filter(function (s) { return (!status || s.status === status) && (!plan || s.plan === plan); });
    var live = A.subs.filter(function (s) { return s.status !== 'CANCELED'; });
    var cnt = function (st) { return A.subs.filter(function (s) { return s.status === st; }).length; };
    var figs = ui.figures([
      { label: 'Annual recurring revenue', value: CF.money(live.reduce(function (s, x) { return s + x.amount; }, 0), { whole: true }) },
      { label: 'Active', value: CF.int(cnt('ACTIVE')), sub: A.subs.filter(function (s) { return s.cancelAtPeriodEnd; }).length + ' cancel at period end' },
      { label: 'Past due', value: CF.int(cnt('PAST_DUE')), tone: cnt('PAST_DUE') ? 'loss' : null },
      { label: 'Canceled (90 days)', value: CF.int(cnt('CANCELED')) }
    ]);
    var tabs = ui.tabs([{ key: '', label: 'All', count: A.subs.length }].concat(['ACTIVE', 'PAST_DUE', 'CANCELED'].map(function (k) { return { key: k, label: SUB_STATUS[k][0], count: cnt(k) }; })).map(function (t) { t.href = qhref('/admin/subscriptions', q, { status: t.key }); return t; }), status);
    var bar = '<div class="flex flex-wrap items-center gap-2 mb-3">' + chip('Plan', plan ? planName(plan) : 'All', 'data-planchip', !!plan) + (plan ? '<a href="' + qhref('/admin/subscriptions', q, { plan: null }) + '" class="h-9 px-2 inline-flex items-center text-[13px] font-medium text-mute hover:text-slate-950">Clear</a>' : '') + '<span class="ml-auto text-[13px] text-mute">Billing handled by Paddle</span></div>';
    var tbl = ui.table({
      minW: '920px',
      columns: [
        { label: 'Customer', render: function (s) { return two(esc(s.name), esc(s.email), 'font-medium text-slate-950'); } },
        { label: 'Plan', render: function (s) { return two(planName(s.plan), CF.money(s.amount) + ' / year'); } },
        { label: 'Status', render: function (s) { var st = SUB_STATUS[s.status]; return '<span class="block whitespace-nowrap">' + ui.status(st[0], st[1]) + '</span><span class="block text-[12px] whitespace-nowrap ' + (s.status === 'PAST_DUE' ? 'text-red-700' : 'text-mute') + '">' + (s.status === 'PAST_DUE' ? 'Payment failed ' + CF.ago(s.failedAt) : s.status === 'CANCELED' ? 'Ended ' + CF.date(s.canceledAt) : s.cancelAtPeriodEnd ? 'Cancels ' + CF.date(s.renewsAt) : 'Renews ' + CF.date(s.renewsAt)) + '</span>'; } },
        { label: 'Customer since', render: function (s) { return '<span class="whitespace-nowrap text-slate-700">' + CF.date(s.startedAt) + '</span>'; } },
        { label: 'Payment method', render: function (s) { return '<span class="whitespace-nowrap text-slate-700">' + esc(s.card) + '</span>'; } },
        dotsCol('data-sub')
      ],
      rows: list, empty: 'No subscriptions match these filters.',
      rowAttrs: function (s) { return 'data-subrow="' + s.id + '"'; },
      footer: list.length ? '<tr><td colspan="4" class="px-3 py-2 text-[13px]">' + plural(list.length, 'subscription') + '</td><td class="px-3 py-2 text-right num text-[13px]" colspan="2"><span class="text-mute font-normal mr-2">Annual value</span>' + CF.money(list.filter(function (s) { return s.status !== 'CANCELED'; }).reduce(function (a, s) { return a + s.amount; }, 0)) + '</td></tr>' : ''
    });
    return {
      html: ui.page({ title: 'Subscriptions', subtitle: plural(A.subs.length, 'subscription') + ' · ' + plural(live.length, 'paying customer'), actions: ui.btn(CF.icon('download', 'w-4 h-4') + 'Export', { data: 'data-subexport' }), tabs: tabs }) + figs + '<div class="mt-6">' + bar + tbl + '</div>',
      mount: function (app) {
        var find = function (id) { return A.subs.find(function (s) { return s.id === id; }); };
        app.querySelector('[data-planchip]').addEventListener('click', function (e) {
          CF.menu(e.currentTarget, [{ label: 'All plans', onClick: function () { goQ('/admin/subscriptions', q, { plan: null }); } }].concat(CF.db.plans.filter(function (pl) { return pl.id !== 'FREE'; }).map(function (pl) { return { label: pl.name, meta: CF.int(A.subs.filter(function (s) { return s.plan === pl.id; }).length), onClick: function () { goQ('/admin/subscriptions', q, { plan: pl.id }); } }; })));
        });
        app.querySelector('[data-subexport]').addEventListener('click', function () { csvDownload('subscriptions.csv', [['ID', 'Customer', 'Email', 'Plan', 'Status', 'Amount', 'Started', 'Renews']].concat(list.map(function (s) { return [s.id, s.name, s.email, planName(s.plan), s.status, s.amount, s.startedAt.slice(0, 10), s.renewsAt.slice(0, 10)]; }))); CF.toast('Exported ' + plural(list.length, 'subscription')); });
        app.querySelectorAll('tr[data-subrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; subDrawer(find(tr.getAttribute('data-subrow'))); }); });
        app.querySelectorAll('[data-sub]').forEach(function (b) {
          b.addEventListener('click', function (e) {
            e.stopPropagation();
            var s = find(b.getAttribute('data-sub'));
            var paid = s.invoices.filter(function (v) { return v.status === 'PAID'; }).slice(-1)[0];
            CF.menu(b, [
              { label: 'View subscription', onClick: function () { subDrawer(s); } },
              { label: 'Change plan', disabled: s.status === 'CANCELED', onClick: function () { changePlan(s); } },
              { label: 'Retry payment', disabled: s.status !== 'PAST_DUE', meta: s.status === 'PAST_DUE' ? '' : 'Only past due', onClick: function () { s.status = 'ACTIVE'; s.failedAt = null; s.invoices.forEach(function (v) { if (v.status === 'FAILED') v.status = 'PAID'; }); log('Retried payment', s.email); CF.render(); CF.toast('Payment succeeded for ' + s.name); } },
              { label: 'View user', onClick: function () { CF.go('/admin/users/' + s.userId); } },
              '-',
              { label: 'Refund last payment', disabled: !paid, onClick: function () {
                if (CF.requireApproval && CF.requireApproval('REFUND', paid.amount)) { CF.confirm('Request approval for a ' + CF.money(paid.amount) + ' refund?', 'Refunds above the approval threshold need a second admin before Paddle processes them.', 'Request approval', function () { CF.requestApproval('REFUND', 'Refund ' + CF.money(paid.amount) + ' to ' + s.name + ' (' + paid.id + ')', paid.amount, { subId: s.id, invoiceId: paid.id }); }); return; }
                CF.confirm('Refund ' + CF.money(paid.amount) + '?', 'Invoice ' + esc(paid.id) + ' for ' + esc(s.name) + ' is refunded through Paddle to ' + esc(s.card) + '. This cannot be undone.', 'Refund', function () { paid.status = 'REFUNDED'; log('Refunded invoice', paid.id + ' · ' + CF.money(paid.amount)); if (CF.admin2) CF.admin2().refunds.unshift({ id: 'rf' + Date.now(), name: s.name, invoice: paid.id, amount: paid.amount, reason: 'Manual refund', by: meEmail(), at: new Date().toISOString(), status: 'COMPLETED' }); CF.render(); CF.toast('Refund issued'); }, true);
              } },
              { label: s.cancelAtPeriodEnd ? 'Resume subscription' : 'Cancel subscription', danger: !s.cancelAtPeriodEnd, disabled: s.status === 'CANCELED', onClick: function () {
                if (s.cancelAtPeriodEnd) { s.cancelAtPeriodEnd = false; log('Resumed subscription', s.email); CF.render(); CF.toast('Subscription resumed'); return; }
                CF.confirm('Cancel this subscription?', esc(s.name) + ' keeps ' + planName(s.plan) + ' until ' + CF.date(s.renewsAt) + ', then moves to Free. No refund is issued.', 'Cancel subscription', function () { s.cancelAtPeriodEnd = true; log('Canceled subscription', s.email); CF.render(); CF.toast('Subscription will cancel at period end'); }, true);
              } }
            ]);
          });
        });
      }
    };
  }, OPTS('Subscriptions'));

  function ticketDrawer(t) {
    var staff = data().settings.staff;
    var thread = t.messages.map(function (m) {
      var mine = m.from === 'staff';
      return '<div class="border border-line rounded ' + (mine ? 'bg-wash' : 'bg-white') + ' p-3"><div class="flex items-center justify-between gap-3 text-[12px]"><span class="font-semibold text-slate-950">' + esc(mine ? m.who + ' · CoinFetchr' : t.name) + '</span><span class="text-mute">' + CF.dateTime(m.at) + '</span></div><p class="mt-1.5 text-[13px] text-slate-800 whitespace-pre-wrap">' + esc(m.body) + '</p></div>';
    }).join('');
    CF.drawer({
      eyebrow: esc(t.id) + ' · ' + T_CAT[t.category], title: esc(t.subject), subtitle: esc(t.name) + ' · ' + esc(t.email), wide: true,
      body: '<div class="grid sm:grid-cols-3 gap-3 mb-5">' +
        ui.field('Status', ui.select('status', Object.keys(T_STATUS).map(function (k) { return { value: k, label: T_STATUS[k][0] }; }), t.status)) +
        ui.field('Priority', ui.select('priority', Object.keys(PRIO).map(function (k) { return { value: k, label: PRIO[k][0] }; }), t.priority)) +
        ui.field('Assignee', ui.select('assignee', [{ value: '', label: 'Unassigned' }].concat(staff.filter(function (s) { return s.role !== 'ENGINEER'; }).map(function (s) { return { value: s.email, label: s.name }; })), t.assignee || '')) + '</div>' +
        '<div class="space-y-3">' + thread + '</div>' +
        '<div class="mt-5">' + (CF.supportExtras ? CF.supportExtras.drawerBits(t) : '') + ui.field('Reply to ' + esc(t.name.split(' ')[0]), '<textarea name="reply" rows="5" class="cf-input" placeholder="Write a reply. The customer gets it by email."></textarea>') + '</div>' +
        '<p class="mt-3 text-[12px] text-mute"><a href="#/admin/users" data-close class="underline underline-offset-2">Open user record</a> · Replies and changes are recorded in the audit log.</p>',
      footer: ui.btn('Close', { data: 'data-close' }) + ui.btn('Save changes', { data: 'data-tsave' }) + ui.btn('Send reply', { kind: 'primary', data: 'data-tsend' }),
      mount: function (box, close) {
        if (CF.supportExtras) CF.supportExtras.mountDrawer(box, t);
        function apply() {
          var st = box.querySelector('[name=status]').value, pr = box.querySelector('[name=priority]').value, as = box.querySelector('[name=assignee]').value || null;
          var changed = st !== t.status || pr !== t.priority || as !== t.assignee;
          t.status = st; t.priority = pr; t.assignee = as;
          return changed;
        }
        box.querySelector('[data-tsave]').addEventListener('click', function () { if (apply()) { t.updatedAt = new Date().toISOString(); log('Updated ticket', t.id); } close(); CF.render(); CF.toast('Ticket updated'); });
        box.querySelector('[data-tsend]').addEventListener('click', function () {
          var ta = box.querySelector('[name=reply]'), body = ta.value.trim();
          if (!body) { ta.classList.add('border-red-500'); ta.focus(); return; }
          apply();
          var me = CF.me();
          t.messages.push({ from: 'staff', who: me ? me.firstName + ' ' + me.lastName : 'Support', at: new Date().toISOString(), body: body });
          if (t.status === 'OPEN') t.status = 'PENDING';
          t.updatedAt = new Date().toISOString();
          log('Replied to ticket', t.id); close(); CF.render(); CF.toast('Reply sent to ' + t.email);
        });
      }
    });
  }

  CF.route('/admin/support', function (p, q) {
    q = q || {};
    var A = data();
    var status = T_STATUS[q.status] ? q.status : (q.status === 'all' ? 'all' : 'OPEN');
    var cat = T_CAT[q.cat] ? q.cat : '';
    var mine = q.mine === '1';
    var list = A.tickets.filter(function (t) { return (status === 'all' || t.status === status) && (!cat || t.category === cat) && (!mine || t.assignee === meEmail()); })
      .sort(function (a, b) { var r = { HIGH: 0, NORMAL: 1, LOW: 2 }; return (r[a.priority] - r[b.priority]) || (a.updatedAt < b.updatedAt ? 1 : -1); });
    var cnt = function (st) { return A.tickets.filter(function (t) { return t.status === st; }).length; };
    var tabs = ui.tabs(['OPEN', 'PENDING', 'CLOSED'].map(function (k) { return { key: k, label: T_STATUS[k][0], count: cnt(k) }; }).concat([{ key: 'all', label: 'All', count: A.tickets.length }]).map(function (t) { t.href = qhref('/admin/support', q, { status: t.key === 'OPEN' ? null : t.key, t: null }); return t; }), status);
    var bar = '<div class="flex flex-wrap items-center gap-2 mb-3">' + chip('Category', cat ? T_CAT[cat] : 'All', 'data-catchip', !!cat) +
      '<a href="' + qhref('/admin/support', q, { mine: mine ? null : '1', t: null }) + '" class="inline-flex items-center gap-2 h-9 px-3 rounded border text-[13px] bg-white ' + (mine ? 'border-slate-400 text-slate-950 font-medium' : 'border-line text-slate-700 hover:border-slate-400') + '"><input type="checkbox" tabindex="-1" class="accent-slate-900 pointer-events-none"' + (mine ? ' checked' : '') + '>Assigned to me</a>' +
      ((cat || mine) ? '<a href="' + qhref('/admin/support', q, { cat: null, mine: null, t: null }) + '" class="h-9 px-2 inline-flex items-center text-[13px] font-medium text-mute hover:text-slate-950">Clear</a>' : '') +
      '<span class="ml-auto text-[13px] text-mute">Sorted by priority, then last update</span></div>';
    var tbl = ui.table({
      minW: '900px',
      columns: [
        { label: 'Priority', width: '96px', render: function (t) { return prioCell(t.priority); } },
        { label: 'Ticket', render: function (t) { return '<span class="block font-medium text-slate-950 truncate max-w-[380px]">' + esc(t.subject) + '</span><span class="block text-[12px] text-mute">' + esc(t.id) + ' · ' + T_CAT[t.category] + ' · ' + plural(t.messages.length, 'message') + (CF.supportExtras && CF.supportExtras.tags(t) ? ' · ' + CF.supportExtras.tags(t) : '') + '</span>'; } },
        { label: 'Requester', render: function (t) { return two(esc(t.name), esc(t.email)); } },
        { label: 'Status', render: function (t) { var s = T_STATUS[t.status]; return '<span class="whitespace-nowrap">' + ui.status(s[0], s[1]) + '</span>'; } },
        { label: 'Response', render: function (t) { return CF.supportExtras ? CF.supportExtras.slaCell(t) : ''; } },
        { label: 'Assignee', render: function (t) { return t.assignee ? '<span class="whitespace-nowrap text-slate-700">' + esc(staffName(t.assignee)) + '</span>' : '<span class="text-mute">Unassigned</span>'; } },
        { label: 'Updated', render: function (t) { return '<span class="whitespace-nowrap text-slate-700">' + CF.ago(t.updatedAt) + '</span>'; } },
        dotsCol('data-tk')
      ],
      rows: list, empty: status === 'OPEN' ? 'No open tickets. Nice work.' : 'No tickets match these filters.',
      rowAttrs: function (t) { return 'data-tkrow="' + t.id + '"'; },
      footer: list.length ? '<tr><td colspan="8" class="px-3 py-2 text-[13px]">' + plural(list.length, 'ticket') + '</td></tr>' : ''
    });
    var openT = A.tickets.filter(function (t) { return t.status === 'OPEN'; });
    return {
      html: ui.page({ title: 'Support', subtitle: plural(openT.length, 'open ticket') + ' · ' + openT.filter(function (t) { return !t.assignee; }).length + ' unassigned', tabs: tabs }) + bar + tbl + (CF.supportExtras ? CF.supportExtras.settingsBlock() : ''),
      mount: function (app) {
        if (CF.supportExtras) CF.supportExtras.mountSettings(app);
        var find = function (id) { return A.tickets.find(function (t) { return t.id === id; }); };
        app.querySelector('[data-catchip]').addEventListener('click', function (e) {
          CF.menu(e.currentTarget, [{ label: 'All categories', onClick: function () { goQ('/admin/support', q, { cat: null, t: null }); } }].concat(Object.keys(T_CAT).map(function (k) { return { label: T_CAT[k], meta: CF.int(A.tickets.filter(function (t) { return t.category === k; }).length), onClick: function () { goQ('/admin/support', q, { cat: k, t: null }); } }; })));
        });
        app.querySelectorAll('tr[data-tkrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; ticketDrawer(find(tr.getAttribute('data-tkrow'))); }); });
        app.querySelectorAll('[data-tk]').forEach(function (b) {
          b.addEventListener('click', function (e) {
            e.stopPropagation();
            var t = find(b.getAttribute('data-tk'));
            CF.menu(b, [
              { label: 'Open ticket', onClick: function () { ticketDrawer(t); } },
              { label: 'Assign to me', disabled: t.assignee === meEmail(), onClick: function () { t.assignee = meEmail(); log('Assigned ticket', t.id); CF.render(); CF.toast(t.id + ' assigned to you'); } },
              '-',
              { label: t.status === 'CLOSED' ? 'Reopen ticket' : 'Close ticket', onClick: function () { t.status = t.status === 'CLOSED' ? 'OPEN' : 'CLOSED'; t.updatedAt = new Date().toISOString(); log(t.status === 'CLOSED' ? 'Closed ticket' : 'Reopened ticket', t.id); CF.render(); CF.toast(t.id + (t.status === 'CLOSED' ? ' closed' : ' reopened')); } }
            ]);
          });
        });
        if (q.t && find(q.t)) setTimeout(function () { ticketDrawer(find(q.t)); }, 30);
      }
    };
  }, OPTS('Support'));

  function providerDrawer(pv) {
    var s = P_STATUS[pv.status];
    CF.drawer({
      eyebrow: (pv.kind === 'EXCHANGE' ? 'Exchange' : 'Blockchain') + ' integration', title: esc(pv.name),
      body: ui.kv([
        ['Status', ui.status(s[0], s[1])],
        ['Connection', pv.method === 'API' ? 'Read-only API' : pv.method === 'CSV' ? 'CSV import only' : 'Public address'],
        ['Success rate (24h)', pv.successRate + '%'],
        ['Connected accounts', CF.int(pv.accounts)],
        ['Average sync time', pv.latencyMs ? (pv.latencyMs / 1000).toFixed(1) + ' s' : '—'],
        ['Last successful sync', CF.dateTime(pv.lastSuccess)],
        ['New connections', pv.enabled ? 'Allowed' : 'Disabled'],
        ['Scheduled syncs', pv.syncsPaused ? 'Paused' : 'Running']
      ]) + (pv.lastError ? '<h3 class="text-[14px] font-semibold text-slate-950 mt-7 mb-2">Latest error</h3><pre class="whitespace-pre-wrap text-[13px] text-red-700 bg-wash border border-line rounded p-3">' + esc(pv.lastError) + '</pre>' : ''),
      footer: ui.btn('Close', { data: 'data-close' }) + ui.btn('View failed jobs', { href: '#/admin/ops?status=FAILED', data: 'data-close' })
    });
  }

  CF.route('/admin/integrations', function (p, q) {
    q = q || {};
    var A = data();
    var kind = q.kind === 'EXCHANGE' || q.kind === 'CHAIN' || q.kind === 'KEYS' ? q.kind : '';
    var keysX = kind === 'KEYS' && CF.adminProviderKeys ? CF.adminProviderKeys() : null;
    var list = A.providers.filter(function (x) { return !kind || x.kind === kind; });
    var cnt = function (st) { return A.providers.filter(function (x) { return x.status === st; }).length; };
    var figs = ui.figures([
      { label: 'Operational', value: CF.int(cnt('OPERATIONAL')) + ' of ' + A.providers.length },
      { label: 'Degraded', value: CF.int(cnt('DEGRADED')), tone: cnt('DEGRADED') ? 'loss' : null },
      { label: 'Outage', value: CF.int(cnt('OUTAGE')), tone: cnt('OUTAGE') ? 'loss' : null },
      { label: 'Connected accounts', value: CF.int(A.providers.reduce(function (s, x) { return s + x.accounts; }, 0)) }
    ]);
    var tabs = ui.tabs([{ key: '', label: 'All', count: A.providers.length }, { key: 'EXCHANGE', label: 'Exchanges', count: A.providers.filter(function (x) { return x.kind === 'EXCHANGE'; }).length }, { key: 'CHAIN', label: 'Blockchains', count: A.providers.filter(function (x) { return x.kind === 'CHAIN'; }).length }, { key: 'KEYS', label: 'API keys', count: CF.admin3 ? CF.admin3().keys.length : 0 }].map(function (t) { t.href = qhref('/admin/integrations', q, { kind: t.key }); return t; }), kind);
    var tbl = ui.table({
      minW: '960px',
      columns: [
        { label: 'Provider', render: function (x) { return two(esc(x.name), (x.kind === 'EXCHANGE' ? 'Exchange' : 'Blockchain') + ' · ' + (x.method === 'API' ? 'Read-only API' : x.method === 'CSV' ? 'CSV only' : 'Public address'), 'font-medium text-slate-950'); } },
        { label: 'Status', render: function (x) { var s = P_STATUS[x.status]; return '<span class="block whitespace-nowrap">' + ui.status(s[0], s[1]) + '</span><span class="block text-[12px] whitespace-nowrap ' + (x.lastError ? 'text-red-700 truncate max-w-[240px]' : 'text-mute') + '" title="' + esc(x.lastError || '') + '">' + (x.lastError ? esc(x.lastError) : 'No recent errors') + '</span>'; } },
        { label: 'Success rate (24h)', width: '190px', render: function (x) { return '<span class="flex items-center gap-3"><span class="w-20">' + hbar(x.successRate, x.successRate < 90 ? 'bg-red-600' : x.successRate < 97 ? 'bg-amber-500' : 'bg-slate-500') + '</span><span class="num text-slate-950">' + x.successRate + '%</span></span>'; } },
        { label: 'Accounts', align: 'right', render: function (x) { return CF.int(x.accounts); } },
        { label: 'Avg sync', align: 'right', render: function (x) { return x.latencyMs ? (x.latencyMs / 1000).toFixed(1) + ' s' : '<span class="text-mute">—</span>'; } },
        { label: 'Controls', render: function (x) { return '<span class="block text-[12px] whitespace-nowrap ' + (x.enabled ? 'text-slate-700' : 'text-red-700') + '">' + (x.enabled ? 'New connections on' : 'New connections off') + '</span><span class="block text-[12px] whitespace-nowrap ' + (x.syncsPaused ? 'text-red-700' : 'text-mute') + '">' + (x.syncsPaused ? 'Syncs paused' : 'Syncs running') + '</span>'; } },
        dotsCol('data-pv')
      ],
      rows: list, rowAttrs: function (x) { return 'data-pvrow="' + x.id + '"'; }
    });
    return {
      html: ui.page({ title: 'Integrations', subtitle: 'Exchange and blockchain data providers', tabs: tabs }) + figs + '<div class="mt-6">' + (keysX ? keysX.html : tbl) + '</div>',
      mount: function (app) {
        if (keysX) { keysX.mount(app); return; }
        var find = function (id) { return A.providers.find(function (x) { return x.id === id; }); };
        app.querySelectorAll('tr[data-pvrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; providerDrawer(find(tr.getAttribute('data-pvrow'))); }); });
        app.querySelectorAll('[data-pv]').forEach(function (b) {
          b.addEventListener('click', function (e) {
            e.stopPropagation();
            var x = find(b.getAttribute('data-pv'));
            CF.menu(b, [
              { label: 'View details', onClick: function () { providerDrawer(x); } },
              { label: 'Integration settings', onClick: function () { CF.adminProviderSettings(x); } },
              { label: x.syncsPaused ? 'Resume scheduled syncs' : 'Pause scheduled syncs', onClick: function () {
                if (x.syncsPaused) { x.syncsPaused = false; log('Resumed syncs', x.name); CF.render(); CF.toast(x.name + ' syncs resumed'); return; }
                CF.confirm('Pause ' + esc(x.name) + ' syncs?', CF.int(x.accounts) + ' accounts stop syncing until you resume. Users see a notice on those accounts.', 'Pause syncs', function () { x.syncsPaused = true; log('Paused syncs', x.name); CF.render(); CF.toast(x.name + ' syncs paused'); }, true);
              } },
              '-',
              { label: x.enabled ? 'Disable new connections' : 'Enable new connections', danger: x.enabled, onClick: function () { x.enabled = !x.enabled; log(x.enabled ? 'Enabled new connections' : 'Disabled new connections', x.name); CF.render(); CF.toast(x.name + (x.enabled ? ' accepts new connections' : ' hidden from Add account')); } }
            ]);
          });
        });
      }
    };
  }, OPTS('Integrations'));

  function priceDrawer(m) {
    CF.drawer({
      eyebrow: 'Missing price', title: 'Set a price for ' + esc(m.asset),
      body: '<form data-pf><div class="grid sm:grid-cols-2 gap-3">' + ui.field('Price (USD)', '<input name="price" type="number" step="any" min="0" class="cf-input num" placeholder="0.00">') + ui.field('Applies from', '<input name="date" type="date" class="cf-input" value="' + m.firstSeen.slice(0, 10) + '">') + '</div>' +
        '<div class="mt-4">' + ui.field('Source or note', '<input name="note" class="cf-input" placeholder="e.g. CoinGecko daily close">') + '</div>' +
        '<p class="mt-4 text-[13px] text-mute">Applies to ' + plural(m.txCount, 'transaction') + ' for ' + plural(m.users, 'user') + '. Users who set their own price keep it.</p>' +
        '<p data-perr class="hidden mt-2 text-[13px] text-red-700">Enter a price greater than zero.</p></form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save price', { kind: 'primary', data: 'data-psave' }),
      mount: function (box, close) {
        box.querySelector('[data-psave]').addEventListener('click', function () {
          var f = box.querySelector('[data-pf]'), pr = parseFloat(f.price.value);
          if (!(pr > 0)) { box.querySelector('[data-perr]').classList.remove('hidden'); return; }
          var A = data();
          A.overrides.unshift({ id: 'po' + Date.now(), asset: m.asset, date: f.date.value, priceUsd: pr, source: 'Manual', by: meEmail(), at: new Date().toISOString(), note: f.note.value.trim() });
          A.missing = A.missing.filter(function (x) { return x.id !== m.id; });
          log('Set token price', m.asset + ' · $' + pr); close(); CF.render(); CF.toast('Price saved for ' + m.asset);
        });
      }
    });
  }
  function spamDrawer() {
    CF.drawer({
      eyebrow: 'Spam tokens', title: 'Add spam token',
      body: '<form data-sf>' + ui.field('Symbol', '<input name="symbol" class="cf-input" placeholder="e.g. FREE-ETH">') + '<div class="mt-4">' + ui.field('Network', ui.select('chain', ['Ethereum', 'Arbitrum', 'Polygon', 'Base', 'Optimism', 'Solana', 'BNB Chain'].map(function (c) { return { value: c, label: c }; }), 'Ethereum')) + '</div>' +
        '<div class="mt-4">' + ui.field('Contract address', '<input name="contract" class="cf-input font-mono" spellcheck="false" placeholder="0x…">') + '</div><div class="mt-4">' + ui.field('Reason', '<input name="reason" class="cf-input" placeholder="e.g. Phishing link in token name">') + '</div>' +
        '<p class="mt-4 text-[13px] text-mute">Transfers of this token are marked as spam for every user and left out of tax calculations. Users can still restore them.</p><p data-serr class="hidden mt-2 text-[13px] text-red-700"></p></form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Add to spam list', { kind: 'primary', data: 'data-ssave' }),
      mount: function (box, close) {
        box.querySelector('[data-ssave]').addEventListener('click', function () {
          var f = box.querySelector('[data-sf]'), er = box.querySelector('[data-serr]');
          var sym = f.symbol.value.trim(), ct = f.contract.value.trim();
          if (!sym) { er.textContent = 'Enter the token symbol.'; er.classList.remove('hidden'); return; }
          if (!/^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/.test(ct)) { er.textContent = 'Enter a valid contract address.'; er.classList.remove('hidden'); return; }
          var A = data();
          if (A.spam.some(function (x) { return x.contract.toLowerCase() === ct.toLowerCase(); })) { er.textContent = 'This contract is already on the spam list.'; er.classList.remove('hidden'); return; }
          A.spam.unshift({ id: 'sp' + Date.now(), symbol: sym.toUpperCase(), chain: f.chain.value, contract: ct, reason: f.reason.value.trim() || 'Reported by staff', addedBy: meEmail(), addedAt: new Date().toISOString(), txCount: 0 });
          log('Added spam token', sym.toUpperCase() + ' (' + f.chain.value + ')'); close(); CF.render(); CF.toast(sym.toUpperCase() + ' added to the spam list');
        });
      }
    });
  }

  CF.route('/admin/tokens', function (p, q) {
    q = q || {};
    var A = data();
    var tab = q.tab === 'spam' || q.tab === 'overrides' || q.tab === 'registry' ? q.tab : 'missing';
    var regX = tab === 'registry' && CF.adminTokenRegistry ? CF.adminTokenRegistry() : null;
    var tabs = ui.tabs([{ key: 'missing', label: 'Missing prices', count: A.missing.length }, { key: 'spam', label: 'Spam tokens', count: A.spam.length }, { key: 'overrides', label: 'Price overrides', count: A.overrides.length }, { key: 'registry', label: 'Token registry', count: CF.admin3 ? CF.admin3().registry.length : 0 }].map(function (t) { t.href = '#/admin/tokens' + (t.key === 'missing' ? '' : '?tab=' + t.key); return t; }), tab);
    var body, action = '';
    if (regX) { body = regX.html; action = regX.action; }
    else if (tab === 'missing') {
      body = '<p class="text-[13px] text-mute mb-3">Tokens our price providers could not value. Users see these as "Missing USD price" in Review.</p>' + ui.table({
        minW: '860px',
        columns: [
          { label: 'Token', render: function (m) { return two(esc(m.asset), esc(m.chain), 'font-medium text-slate-950'); } },
          { label: 'Contract', render: function (m) { return '<span class="font-mono text-[12px] text-slate-700">' + (m.contract === 'native' ? 'Native asset' : esc(CF.short(m.contract))) + '</span>'; } },
          { label: 'Transactions', align: 'right', render: function (m) { return CF.int(m.txCount); } },
          { label: 'Users affected', align: 'right', render: function (m) { return '<span class="font-medium text-slate-950">' + CF.int(m.users) + '</span>'; } },
          { label: 'First seen', render: function (m) { return '<span class="whitespace-nowrap text-slate-700">' + CF.date(m.firstSeen) + '</span>'; } },
          dotsCol('data-mp')
        ],
        rows: A.missing.slice().sort(function (a, b) { return b.users - a.users; }), empty: 'Every token has a price.',
        rowAttrs: function (m) { return 'data-mprow="' + m.id + '"'; }
      });
    } else if (tab === 'spam') {
      action = ui.btn(CF.icon('plus', 'w-4 h-4') + 'Add spam token', { kind: 'primary', data: 'data-addspam' });
      body = '<p class="text-[13px] text-mute mb-3">Tokens hidden for every user and left out of tax calculations.</p>' + ui.table({
        minW: '900px',
        columns: [
          { label: 'Token', render: function (s) { return two(esc(s.symbol), esc(s.chain), 'font-medium text-slate-950'); } },
          { label: 'Contract', render: function (s) { return '<span class="font-mono text-[12px] text-slate-700" title="' + esc(s.contract) + '">' + esc(CF.short(s.contract)) + '</span>'; } },
          { label: 'Reason', render: function (s) { return '<span class="block max-w-[260px] truncate text-slate-700" title="' + esc(s.reason) + '">' + esc(s.reason) + '</span>'; } },
          { label: 'Transfers hidden', align: 'right', render: function (s) { return CF.int(s.txCount); } },
          { label: 'Added', render: function (s) { return two(CF.date(s.addedAt), esc(s.addedBy === 'system' ? 'Automatic' : staffName(s.addedBy)), 'text-slate-700'); } },
          dotsCol('data-sp')
        ],
        rows: A.spam, empty: 'The spam list is empty.'
      });
    } else {
      body = '<p class="text-[13px] text-mute mb-3">Manual prices that replace provider data for a token on a date.</p>' + ui.table({
        minW: '860px',
        columns: [
          { label: 'Token', render: function (o) { return '<span class="font-medium text-slate-950">' + esc(o.asset) + '</span>'; } },
          { label: 'Date', render: function (o) { return '<span class="whitespace-nowrap text-slate-700">' + CF.date(o.date + 'T12:00:00Z') + '</span>'; } },
          { label: 'Price', align: 'right', render: function (o) { return '<span class="text-slate-950">$' + (o.priceUsd < 1 ? o.priceUsd.toPrecision(3) : o.priceUsd.toFixed(2)) + '</span>'; } },
          { label: 'Note', render: function (o) { return '<span class="block max-w-[280px] truncate text-slate-700" title="' + esc(o.note || '') + '">' + esc(o.note || '—') + '</span>'; } },
          { label: 'Set by', render: function (o) { return two(esc(staffName(o.by)), CF.date(o.at), 'text-slate-700'); } },
          dotsCol('data-po')
        ],
        rows: A.overrides, empty: 'No price overrides.'
      });
    }
    return {
      html: ui.page({ title: 'Tokens & prices', subtitle: 'Price coverage and the global spam list', actions: action, tabs: tabs }) + body,
      mount: function (app) {
        if (regX) { regX.mount(app); return; }
        var as = app.querySelector('[data-addspam]'); if (as) as.addEventListener('click', spamDrawer);
        app.querySelectorAll('tr[data-mprow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; priceDrawer(A.missing.find(function (m) { return m.id === tr.getAttribute('data-mprow'); })); }); });
        app.querySelectorAll('[data-mp]').forEach(function (b) {
          b.addEventListener('click', function (e) {
            e.stopPropagation();
            var m = A.missing.find(function (x) { return x.id === b.getAttribute('data-mp'); });
            CF.menu(b, [
              { label: 'Set price', onClick: function () { priceDrawer(m); } },
              { label: 'Copy contract', disabled: m.contract === 'native', onClick: function () { CF.copy(m.contract); } },
              '-',
              { label: 'Mark as spam token', danger: true, disabled: m.contract === 'native', onClick: function () {
                CF.confirm('Mark ' + esc(m.asset) + ' as spam?', 'Its ' + plural(m.txCount, 'transfer') + ' are hidden for ' + plural(m.users, 'user') + ' and left out of tax calculations.', 'Mark as spam', function () {
                  A.spam.unshift({ id: 'sp' + Date.now(), symbol: m.asset, chain: m.chain, contract: m.contract, reason: 'No market price, flagged by staff', addedBy: meEmail(), addedAt: new Date().toISOString(), txCount: m.txCount });
                  A.missing = A.missing.filter(function (x) { return x.id !== m.id; });
                  log('Added spam token', m.asset + ' (' + m.chain + ')'); CF.render(); CF.toast(m.asset + ' marked as spam');
                }, true);
              } }
            ]);
          });
        });
        app.querySelectorAll('[data-sp]').forEach(function (b) {
          b.addEventListener('click', function (e) {
            var s = A.spam.find(function (x) { return x.id === b.getAttribute('data-sp'); });
            CF.menu(b, [
              { label: 'Copy contract', onClick: function () { CF.copy(s.contract); } },
              '-',
              { label: 'Remove from spam list', danger: true, onClick: function () { CF.confirm('Remove ' + esc(s.symbol) + ' from the spam list?', plural(s.txCount, 'transfer') + ' become visible again and count toward taxes.', 'Remove', function () { A.spam = A.spam.filter(function (x) { return x.id !== s.id; }); log('Removed spam token', s.symbol); CF.render(); CF.toast(s.symbol + ' removed from the spam list'); }, true); } }
            ]);
          });
        });
        app.querySelectorAll('[data-po]').forEach(function (b) {
          b.addEventListener('click', function () {
            var o = A.overrides.find(function (x) { return x.id === b.getAttribute('data-po'); });
            CF.menu(b, [{ label: 'Delete override', danger: true, onClick: function () { CF.confirm('Delete this price override?', esc(o.asset) + ' on ' + CF.date(o.date + 'T12:00:00Z') + ' goes back to the provider price.', 'Delete', function () { A.overrides = A.overrides.filter(function (x) { return x.id !== o.id; }); log('Deleted price override', o.asset + ' · ' + o.date); CF.render(); CF.toast('Override deleted'); }, true); } }]);
          });
        });
      }
    };
  }, OPTS('Tokens & prices'));

  var Y_STATUS = { OPEN: ['Open', 'info'], FILING: ['Filing season', 'warn'], CLOSED: ['Closed', 'muted'] };
  function yearDrawer(y) {
    CF.drawer({
      eyebrow: 'Tax rules', title: 'Tax year ' + y.year,
      body: '<form data-yf class="space-y-4">' +
        ui.field('Status', ui.select('status', Object.keys(Y_STATUS).map(function (k) { return { value: k, label: Y_STATUS[k][0] }; }), y.status), 'Closed years are read-only for users who marked them filed') +
        '<div class="grid sm:grid-cols-3 gap-3">' + ui.field('Filing deadline', '<input name="deadline" type="date" class="cf-input" value="' + y.deadline + '">') + ui.field('Extension deadline', '<input name="extension" type="date" class="cf-input" value="' + y.extension + '">') + ui.field('Brokers send 1099-DA', '<input name="brokerForms" type="date" class="cf-input" value="' + (y.brokerForms === '—' ? '' : y.brokerForms) + '">') + '</div>' +
        ui.field('Form 8949 boxes', ui.select('boxes', [{ value: 'G–L', label: 'G–L (digital assets, 2025 and later)' }, { value: 'A–F', label: 'A–F (before 2025)' }], y.boxes)) +
        ui.field('Broker reporting', ui.select('basisReported', ['No broker reporting', 'Gross proceeds only', 'Proceeds and basis for covered assets'].map(function (v) { return { value: v, label: v }; }), y.basisReported)) +
        '<div class="grid sm:grid-cols-2 gap-3">' + ui.field('Estimate rate · short-term (%)', '<input name="st" type="number" min="0" max="50" class="cf-input num" value="' + y.st + '">') + ui.field('Estimate rate · long-term (%)', '<input name="lt" type="number" min="0" max="30" class="cf-input num" value="' + y.lt + '">') + '</div>' +
        ui.field('Note shown to users', '<textarea name="note" rows="3" class="cf-input">' + esc(y.note) + '</textarea>') + '</form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save tax year', { kind: 'primary', data: 'data-ysave' }),
      mount: function (box, close) {
        box.querySelector('[data-ysave]').addEventListener('click', function () {
          var f = box.querySelector('[data-yf]');
          y.status = f.status.value; y.deadline = f.deadline.value; y.extension = f.extension.value; y.brokerForms = f.brokerForms.value || '—'; y.boxes = f.boxes.value; y.basisReported = f.basisReported.value;
          y.st = Math.max(0, parseFloat(f.st.value) || 0); y.lt = Math.max(0, parseFloat(f.lt.value) || 0); y.note = f.note.value.trim();
          log('Updated tax year', String(y.year)); close(); CF.render(); CF.toast('Tax year ' + y.year + ' saved');
        });
      }
    });
  }

  var extTR = null;
  CF.route('/admin/tax-rules', function () {
    var A = data(); extTR = null;
    var tbl = ui.table({
      minW: '960px',
      columns: [
        { label: 'Tax year', render: function (y) { return '<span class="font-semibold text-slate-950 num">' + y.year + '</span>'; } },
        { label: 'Status', render: function (y) { var s = Y_STATUS[y.status]; return ui.status(s[0], s[1]); } },
        { label: 'Deadlines', render: function (y) { return two('File by ' + CF.date(y.deadline + 'T12:00:00Z'), 'Extension ' + CF.date(y.extension + 'T12:00:00Z')); } },
        { label: 'Broker forms', render: function (y) { return two(esc(y.basisReported), y.brokerForms === '—' ? 'No Form 1099-DA' : 'Sent by ' + CF.date(y.brokerForms + 'T12:00:00Z')); } },
        { label: 'Form 8949', render: function (y) { return '<span class="whitespace-nowrap text-slate-700">Boxes ' + y.boxes + '</span>'; } },
        { label: 'Estimate rates', render: function (y) { return '<span class="whitespace-nowrap text-slate-700 num">' + y.st + '% ST · ' + y.lt + '% LT</span>'; } },
        dotsCol('data-yr')
      ],
      rows: A.taxYears, rowAttrs: function (y) { return 'data-yrow="' + y.year + '"'; }
    });
    var notes = block('Rules applied in calculations', '', '', '<dl class="divide-y divide-line">' + [
      ['Cost basis tracking', 'Wallet by wallet from Jan 1, 2025 (Rev. Proc. 2024-28). Universal before.'],
      ['Default method', 'FIFO per wallet. Users can record dated standing orders (specific identification) that apply to later sales only.'],
      ['Holding period', 'More than one year is long-term. Counted from the day after acquisition.'],
      ['Income events', 'Staking, airdrops, mining and interest at fair market value when received.'],
      ['Fees', 'Added to cost basis on buys, subtracted from proceeds on sales (adjustment code E when the broker reports gross).']
    ].map(function (r) { return '<div class="grid sm:grid-cols-[200px_1fr] gap-1 sm:gap-6 px-4 py-3 text-[13px]"><dt class="font-medium text-slate-950">' + r[0] + '</dt><dd class="text-slate-700">' + r[1] + '</dd></div>'; }).join('') + '</dl>');
    return {
      html: ui.page({ title: 'Tax rules', subtitle: 'Per-year deadlines, form versions and estimate rates' }) + tbl + '<p class="mt-3 mb-8 text-[13px] text-mute">Estimates use the IRS brackets for each year with these rates as a fallback. Forms always use the actual numbers.</p>' + notes + (CF.adminFormVersions ? (extTR = CF.adminFormVersions()).html : ''),
      mount: function (app) {
        if (extTR) extTR.mount(app);
        var find = function (yr) { return A.taxYears.find(function (y) { return String(y.year) === String(yr); }); };
        app.querySelectorAll('tr[data-yrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; yearDrawer(find(tr.getAttribute('data-yrow'))); }); });
        app.querySelectorAll('[data-yr]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var y = find(b.getAttribute('data-yr')); CF.menu(b, [{ label: 'Edit tax year', onClick: function () { yearDrawer(y); } }]); }); });
      }
    };
  }, OPTS('Tax rules'));

  CF.route('/admin/audit', function (p, q) {
    q = q || {};
    var A = data();
    var actor = q.actor || '', term = (q.q || '').toLowerCase();
    var byX = q.tab === 'staff' && CF.adminAuditByStaff ? CF.adminAuditByStaff() : null;
    var aTabs = ui.tabs([{ key: 'events', label: 'Events', count: A.audit.length, href: '#/admin/audit' }, { key: 'staff', label: 'By staff member', href: '#/admin/audit?tab=staff' }], byX ? 'staff' : 'events');
    var list = A.audit.filter(function (a) { return (!actor || a.actor === actor) && (!term || (a.action + ' ' + a.target + ' ' + a.actor).toLowerCase().indexOf(term) >= 0); });
    var actors = []; A.audit.forEach(function (a) { if (actors.indexOf(a.actor) < 0) actors.push(a.actor); });
    var bar = '<div class="flex flex-wrap items-center gap-2 mb-3"><div class="relative w-full sm:w-[260px]"><span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-mute">' + CF.icon('search', 'w-4 h-4') + '</span><input data-aq class="cf-input" style="padding-left:2rem;height:36px;font-size:13px" placeholder="Search actions and targets" value="' + esc(q.q || '') + '"></div>' +
      chip('Actor', actor ? (actor === 'system' ? 'System' : staffName(actor)) : 'All', 'data-actorchip', !!actor) +
      ((actor || term) ? '<a href="#/admin/audit" class="h-9 px-2 inline-flex items-center text-[13px] font-medium text-mute hover:text-slate-950">Clear</a>' : '') +
      '<span class="ml-auto text-[13px] text-mute">Kept for 7 years · cannot be edited</span></div>';
    var tbl = ui.table({
      minW: '900px',
      columns: [
        { label: 'Time', render: function (a) { return two(CF.dateTime(a.at), CF.ago(a.at), 'text-slate-700'); } },
        { label: 'Actor', render: function (a) { return two(esc(a.actor === 'system' ? 'System' : staffName(a.actor)), esc(a.role), 'text-slate-950'); } },
        { label: 'Action', render: function (a) { return '<span class="font-medium text-slate-950 whitespace-nowrap">' + esc(a.action) + '</span>'; } },
        { label: 'Target', render: function (a) { return '<span class="block max-w-[300px] truncate text-slate-700" title="' + esc(a.target) + '">' + esc(a.target) + '</span>'; } },
        { label: 'IP address', render: function (a) { return '<span class="font-mono text-[12px] text-mute">' + esc(a.ip) + '</span>'; } }
      ],
      rows: list, empty: 'No events match these filters.',
      footer: list.length ? '<tr><td colspan="5" class="px-3 py-2 text-[13px]">' + plural(list.length, 'event') + '</td></tr>' : ''
    });
    return {
      html: ui.page({ title: 'Audit log', subtitle: 'Every action taken by staff and automated systems', actions: byX ? '' : ui.btn(CF.icon('download', 'w-4 h-4') + 'Export CSV', { data: 'data-aexport' }), tabs: aTabs }) + (byX ? byX.html : bar + tbl),
      mount: function (app) {
        if (byX) { byX.mount(app); return; }
        var inp = app.querySelector('[data-aq]'), t;
        inp.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { goQ('/admin/audit', q, { q: inp.value.trim() || null }); setTimeout(function () { var i = document.querySelector('[data-aq]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); }, 300); });
        app.querySelector('[data-actorchip]').addEventListener('click', function (e) {
          CF.menu(e.currentTarget, [{ label: 'All actors', onClick: function () { goQ('/admin/audit', q, { actor: null }); } }].concat(actors.map(function (x) { return { label: x === 'system' ? 'System' : staffName(x), meta: CF.int(A.audit.filter(function (a) { return a.actor === x; }).length), onClick: function () { goQ('/admin/audit', q, { actor: x }); } }; })));
        });
        app.querySelector('[data-aexport]').addEventListener('click', function () { csvDownload('audit-log.csv', [['Time', 'Actor', 'Role', 'Action', 'Target', 'IP']].concat(list.map(function (a) { return [a.at, a.actor, a.role, a.action, a.target, a.ip]; }))); CF.toast('Exported ' + plural(list.length, 'event')); });
      }
    };
  }, OPTS('Audit log'));

  function staffDrawer(s) {
    var A = data();
    CF.drawer({
      eyebrow: 'Staff & roles', title: s ? 'Edit ' + esc(s.name) : 'Invite staff member',
      body: '<form data-stf class="space-y-4">' + (s ? '' : ui.field('Name', '<input name="name" class="cf-input">') + ui.field('Work email', '<input name="email" type="email" class="cf-input" placeholder="name@coinfetchr.com">')) +
        '<fieldset><legend class="cf-label">Role</legend><div class="mt-1 border border-line rounded divide-y divide-line">' + Object.keys(ROLES).filter(function (k) { return k !== 'OWNER'; }).map(function (k) {
          return '<label class="flex items-start gap-3 px-3 py-2.5 cursor-pointer hover:bg-wash"><input type="radio" name="role" value="' + k + '" class="mt-1 accent-slate-900"' + ((s ? s.role : 'SUPPORT') === k ? ' checked' : '') + '><span><span class="block text-[13px] font-medium text-slate-950">' + ROLES[k] + '</span><span class="block text-[12px] text-mute">' + ROLE_DESC[k] + '</span></span></label>';
        }).join('') + '</div></fieldset><p class="text-[12px] text-mute">Staff must turn on two-factor authentication before their first sign-in.</p><p data-sterr class="hidden text-[13px] text-red-700"></p></form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn(s ? 'Save' : 'Send invite', { kind: 'primary', data: 'data-stsave' }),
      mount: function (box, close) {
        box.querySelector('[data-stsave]').addEventListener('click', function () {
          var f = box.querySelector('[data-stf]'), er = box.querySelector('[data-sterr]');
          var role = (f.querySelector('input[name=role]:checked') || {}).value;
          if (s) { if (role !== s.role) { if (CF.requireApproval && CF.requireApproval('ROLE_CHANGE')) { close(); CF.requestApproval('ROLE_CHANGE', s.name + ' role ' + ROLES[s.role] + ' → ' + ROLES[role], 0, { staffId: s.id, role: role }); return; } log('Changed staff role', s.email + ' → ' + ROLES[role]); s.role = role; } close(); CF.render(); CF.toast('Role updated'); return; }
          var name = f.name.value.trim(), email = f.email.value.trim().toLowerCase();
          if (!name) { er.textContent = 'Enter a name.'; er.classList.remove('hidden'); return; }
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { er.textContent = 'Enter a valid email address.'; er.classList.remove('hidden'); return; }
          if (A.settings.staff.some(function (x) { return x.email === email; })) { er.textContent = 'This person is already on staff.'; er.classList.remove('hidden'); return; }
          A.settings.staff.push({ id: 'st' + Date.now(), name: name, email: email, role: role, mfa: false, lastActive: null, invited: true });
          log('Invited staff member', email + ' · ' + ROLES[role]); close(); CF.render(); CF.toast('Invite sent to ' + email);
        });
      }
    });
  }

  CF.route('/admin/system', function (p, q) {
    q = q || {};
    var A = data(), S = A.settings;
    var tab = ['flags', 'staff', 'security', 'alerts', 'permissions', 'experiments', 'retention', 'capacity'].indexOf(q.tab) >= 0 ? q.tab : 'general';
    var tabs = ui.tabs([{ key: 'general', label: 'General' }, { key: 'flags', label: 'Feature flags', count: S.flags.length }, { key: 'staff', label: 'Staff & roles', count: S.staff.length }, { key: 'security', label: 'Staff security' }, { key: 'alerts', label: 'Alerts & on-call' }, { key: 'permissions', label: 'Role permissions' }, { key: 'experiments', label: 'Experiments' }, { key: 'retention', label: 'Data retention' }, { key: 'capacity', label: 'Tax season capacity' }].map(function (t) { t.href = '#/admin/system' + (t.key === 'general' ? '' : '?tab=' + t.key); return t; }), tab);
    var body = '', action = '', ext = tab === 'security' && CF.adminStaffSecurity ? CF.adminStaffSecurity() : tab === 'alerts' && CF.adminAlerts ? CF.adminAlerts() : ({ permissions: CF.adminPermissions, experiments: CF.adminExperiments, retention: CF.adminRetention, capacity: CF.adminCapacity }[tab] || function () { return null; })();
    if (ext) { body = ext.html; if (ext.action) action = ext.action; }
    function row(key, title, desc, on, extra) {
      return '<div class="flex items-start justify-between gap-6 px-4 py-4"><div class="min-w-0"><p class="text-[14px] font-medium text-slate-950">' + title + '</p><p class="mt-0.5 text-[13px] text-mute">' + desc + '</p>' + (extra || '') + '</div>' + toggle(key, on, 'data-sys="' + key + '"') + '</div>';
    }
    if (tab === 'general') {
      body = (S.maintenance ? '<div class="mb-4 rounded border border-amber-200 bg-amber-50 px-4 py-2.5 text-[13px] text-amber-900"><strong>Maintenance mode is on.</strong> Users see the message below and syncing is paused.</div>' : '') +
        block('Platform', '', '', '<div class="divide-y divide-line">' +
          row('maintenance', 'Maintenance mode', 'Shows a banner to every user and pauses all syncs. Admins can still use the app.', S.maintenance, '<div class="mt-3 max-w-xl">' + ui.field('Message shown to users', '<textarea data-mmsg rows="2" class="cf-input">' + esc(S.maintenanceMsg) + '</textarea>') + '</div>') +
          row('signups', 'New sign-ups', 'Allow new people to create accounts.', S.signups) +
          row('apiSync', 'Exchange API syncing', 'Scheduled and manual syncs for exchanges connected by API key.', S.apiSync) +
          row('csvImport', 'CSV imports', 'Allow users to upload transaction files.', S.csvImport) +
          row('emails', 'Product emails', 'Sync failure alerts, review reminders and filing deadline emails.', S.emails) + '</div>');
    } else if (ext) {
    } else if (tab === 'flags') {
      body = ui.table({
        minW: '820px',
        columns: [
          { label: 'Feature', render: function (f) { var tg = CF.flagTargetText ? CF.flagTargetText(f.key) : ''; return two(esc(f.name), esc(f.desc) + (tg ? ' · <span class="text-slate-950">' + esc(tg) + '</span>' : ''), 'font-medium text-slate-950'); } },
          { label: 'Key', render: function (f) { return '<span class="font-mono text-[12px] text-mute">' + esc(f.key) + '</span>'; } },
          { label: 'Rollout', width: '200px', render: function (f) { return '<span class="flex items-center gap-3"><span class="w-20">' + hbar(f.enabled ? f.rollout : 0, 'bg-slate-600') + '</span><span class="num text-slate-950 w-10">' + (f.enabled ? f.rollout + '%' : 'Off') + '</span></span>'; } },
          { label: 'Enabled', align: 'right', width: '90px', render: function (f) { return toggle('flag', f.enabled, 'data-flag="' + f.key + '"'); } },
          { label: '<span class="sr-only">Actions</span>', align: 'right', width: '48px', render: function (f) { return '<button type="button" data-flagmenu="' + f.key + '" class="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-950" aria-label="Actions">' + DOTS + '</button>'; } }
        ],
        rows: S.flags
      });
    } else {
      action = ui.btn(CF.icon('plus', 'w-4 h-4') + 'Invite staff', { kind: 'primary', data: 'data-invstaff' });
      body = ui.table({
        minW: '820px',
        columns: [
          { label: 'Name', render: function (s) { return two(esc(s.name), esc(s.email), 'font-medium text-slate-950'); } },
          { label: 'Role', render: function (s) { return two(ROLES[s.role], ROLE_DESC[s.role]); } },
          { label: 'Two-factor', render: function (s) { return s.mfa ? ui.status('On', 'good') : ui.status('Off', 'bad'); } },
          { label: 'Last active', render: function (s) { return '<span class="whitespace-nowrap text-slate-700">' + (s.invited ? 'Invite pending' : CF.ago(s.lastActive)) + '</span>'; } },
          { label: '<span class="sr-only">Actions</span>', align: 'right', width: '48px', render: function (s) { return s.role === 'OWNER' ? '' : '<button type="button" data-staff="' + s.id + '" class="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-950" aria-label="Actions">' + DOTS + '</button>'; } }
        ],
        rows: S.staff
      });
    }
    return {
      html: ui.page({ title: 'System settings', subtitle: 'Platform switches, feature rollout and staff access', actions: action, tabs: tabs }) + body,
      mount: function (app) {
        if (ext) { ext.mount(app); return; }
        app.querySelectorAll('[data-sys]').forEach(function (inp) {
          inp.addEventListener('change', function () {
            var k = inp.getAttribute('data-sys');
            var names = { maintenance: 'Maintenance mode', signups: 'New sign-ups', apiSync: 'Exchange API syncing', csvImport: 'CSV imports', emails: 'Product emails' };
            function apply() { S[k] = inp.checked; log((inp.checked ? 'Turned on ' : 'Turned off ') + names[k].toLowerCase(), 'System'); CF.render(); CF.toast(names[k] + (inp.checked ? ' on' : ' off')); }
            if (k === 'maintenance' && inp.checked) { inp.checked = false; CF.confirm('Turn on maintenance mode?', 'Every user sees the maintenance message and all syncs pause until you turn it off.', 'Turn on', function () { inp.checked = true; apply(); }, true); return; }
            apply();
          });
        });
        var mm = app.querySelector('[data-mmsg]'); if (mm) mm.addEventListener('change', function () { S.maintenanceMsg = mm.value.trim(); log('Edited maintenance message', 'System'); CF.toast('Message saved'); });
        app.querySelectorAll('[data-flag]').forEach(function (inp) {
          inp.addEventListener('change', function () { var f = S.flags.find(function (x) { return x.key === inp.getAttribute('data-flag'); }); f.enabled = inp.checked; if (f.enabled && !f.rollout) f.rollout = 100; log('Changed feature flag', f.name + ' → ' + (f.enabled ? f.rollout + '%' : 'off')); CF.render(); CF.toast(f.name + (f.enabled ? ' on' : ' off')); });
        });
        app.querySelectorAll('[data-flagmenu]').forEach(function (b) {
          b.addEventListener('click', function () {
            var f = S.flags.find(function (x) { return x.key === b.getAttribute('data-flagmenu'); });
            CF.menu(b, [10, 25, 50, 100].map(function (n) { return { label: 'Roll out to ' + n + '%', meta: f.enabled && f.rollout === n ? 'Current' : '', onClick: function () { f.enabled = true; f.rollout = n; log('Changed feature flag', f.name + ' → ' + n + '%'); CF.render(); CF.toast(f.name + ' at ' + n + '%'); } }; }).concat(CF.flagTargetDrawer ? ['-', { label: 'Target plans or users', onClick: function () { CF.flagTargetDrawer(f); } }] : []));
          });
        });
        var inv = app.querySelector('[data-invstaff]'); if (inv) inv.addEventListener('click', function () { staffDrawer(null); });
        app.querySelectorAll('[data-staff]').forEach(function (b) {
          b.addEventListener('click', function () {
            var s = S.staff.find(function (x) { return x.id === b.getAttribute('data-staff'); });
            CF.menu(b, [
              { label: 'Change role', onClick: function () { staffDrawer(s); } },
              { label: 'Reset two-factor', disabled: !s.mfa, onClick: function () { s.mfa = false; log('Reset two-factor', s.email); CF.render(); CF.toast('Two-factor reset for ' + s.name); } },
              '-',
              { label: 'Remove access', danger: true, onClick: function () { CF.confirm('Remove ' + esc(s.name) + '?', 'They are signed out everywhere and lose admin access immediately.', 'Remove access', function () { S.staff = S.staff.filter(function (x) { return x.id !== s.id; }); log('Removed staff member', s.email); CF.render(); CF.toast(s.name + ' removed'); }, true); } }
            ]);
          });
        });
      }
    };
  }, OPTS('System settings'));
})();
