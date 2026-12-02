(function () {
  var ui = CF.ui;
  var esc = CF.esc;
  var OPTS = function (title) { return { layout: 'app', auth: true, admin: true, group: 'Admin', title: title }; };
  var DOTS = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
  var NOW = Date.parse(CF.NOW);
  function iso(daysAgo, h) { var d = new Date(NOW - daysAgo * 86400000); if (h != null) d.setUTCHours(h, 0, 0, 0); return d.toISOString(); }
  function ahead(days) { return new Date(NOW + days * 86400000).toISOString(); }
  function plural(n, w) { return CF.int(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function two(main, sub, cls) { return '<span class="block whitespace-nowrap ' + (cls || 'text-slate-950') + '">' + main + '</span>' + (sub ? '<span class="block text-[12px] text-mute whitespace-nowrap">' + sub + '</span>' : ''); }
  function dots(attr, id) { return '<button type="button" ' + attr + '="' + esc(id) + '" class="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-950" aria-label="Actions">' + DOTS + '</button>'; }
  function dotsCol(attr) { return { label: '<span class="sr-only">Actions</span>', align: 'right', width: '48px', render: function (r) { return dots(attr, r.id); } }; }
  function toggle(name, on, attrs) { return '<label class="relative inline-flex items-center cursor-pointer shrink-0"><input type="checkbox" name="' + name + '" class="sr-only peer"' + (on ? ' checked' : '') + ' ' + (attrs || '') + '><span class="w-9 h-5 rounded-full bg-slate-300 peer-checked:bg-slate-950 transition-colors"></span><span class="absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4"></span></label>'; }
  function chip(label, value, attr, on) { return '<button type="button" ' + attr + ' class="inline-flex items-center gap-1.5 h-9 px-3 rounded border text-[13px] whitespace-nowrap bg-white ' + (on ? 'border-slate-400' : 'border-line hover:border-slate-400') + '"><span class="text-mute">' + label + '</span><span class="font-medium text-slate-950">' + esc(value) + '</span>' + CF.icon('chevron', 'w-3.5 h-3.5 text-mute') + '</button>'; }
  function block(title, meta, action, inner) { return '<section class="bg-white border border-line rounded overflow-hidden"><div class="flex items-center justify-between gap-3 px-4 h-12 border-b border-line"><div class="flex items-baseline gap-2 min-w-0"><h2 class="text-[14px] font-semibold text-slate-950 whitespace-nowrap">' + title + '</h2>' + (meta ? '<span class="text-[12px] text-mute truncate">' + meta + '</span>' : '') + '</div>' + (action || '') + '</div>' + inner + '</section>'; }
  function flush(t) { return t.replace('bg-white border border-line rounded overflow-x-auto', 'overflow-x-auto'); }
  function hbar(pct, cls) { return '<span class="block w-full h-1.5 rounded-full bg-slate-100 overflow-hidden"><span class="block h-full rounded-full ' + (cls || 'bg-slate-500') + '" style="width:' + Math.max(1, Math.min(100, pct)) + '%"></span></span>'; }
  function qhref(base, q, patch) { var o = {}; for (var k in q) if (q[k]) o[k] = q[k]; for (var j in patch) { if (patch[j]) o[j] = patch[j]; else delete o[j]; } var qs = Object.keys(o).map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&'); return '#' + base + (qs ? '?' + qs : ''); }
  function goQ(base, q, patch) { location.hash = qhref(base, q, patch).slice(1); }
  function tabs(base, q, key, items) { return ui.tabs(items.map(function (t) { t.href = qhref(base, {}, { tab: t.key }); return t; }), key); }
  function me() { var m = CF.me(); return m ? m.firstName + ' ' + m.lastName : 'Admin'; }
  function meEmail() { var m = CF.me(); return m ? m.email : 'admin'; }
  function log(action, target) { if (CF.adminData) { CF.adminData().audit.unshift({ id: 'au' + Date.now() + Math.floor(Math.random() * 999), at: new Date().toISOString(), actor: meEmail(), role: 'Admin', action: action, target: target, ip: '203.0.113.24' }); } CF.save(); }
  function csv(name, rows) { var t = rows.map(function (r) { return r.map(function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n'); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = name; a.click(); }
  function field(label, html, hint) { return ui.field(label, html, hint); }
  function inp(name, value, attrs) { return '<input name="' + name + '" class="cf-input" value="' + esc(value == null ? '' : value) + '" ' + (attrs || '') + '>'; }
  function sel(name, opts, value) { return ui.select(name, opts.map(function (o) { return typeof o === 'string' ? { value: o, label: o } : o; }), value); }
  function errP() { return '<p data-err class="hidden mt-2 text-[13px] text-red-700"></p>'; }
  function fail(box, m) { var e = box.querySelector('[data-err]'); e.textContent = m; e.classList.remove('hidden'); return false; }
  function formOf(box) { return CF.formData(box.querySelector('form') || box); }
  function rs(seed) { var s = seed; return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }
  var USERS = function () { return CF.db.users; };
  function pageHead(title, subtitle, actions, tabsHtml) { return ui.page({ title: title, subtitle: subtitle, actions: actions, tabs: tabsHtml }); }

  function seed() {
    var r = rs(9912);
    var U = CF.db.users;
    var services = ['sync-worker', 'api', 'price-service', 'billing', 'email', 'auth'];
    var msgs = [['ERROR', 'sync-worker', 'Arbitrum explorer returned 429 Too Many Requests', 429], ['WARN', 'price-service', 'No price for PEPE2 at 2026-11-19T14:00Z, using nearest hour', 200], ['ERROR', 'api', 'Timeout reading lots for tax year 2026 (> 10s)', 504], ['INFO', 'billing', 'Paddle webhook subscription.updated processed', 200], ['WARN', 'auth', 'Five failed sign-ins in 10 minutes', 401], ['ERROR', 'sync-worker', 'Binance /sapi/v1/asset/assetDividend returned 418', 418], ['INFO', 'email', 'Digest sent to 1,204 users', 200], ['ERROR', 'billing', 'Payment failed: card_declined (insufficient_funds)', 402], ['WARN', 'api', 'Slow request GET /api/reports/8949 (3.8s)', 200], ['INFO', 'sync-worker', 'Coinbase sync completed, 14 new transactions', 200]];
    var logs = []; for (var i = 0; i < 48; i++) { var m = msgs[i % msgs.length], u = U[i % U.length]; logs.push({ id: 'lg' + (1000 + i), at: iso(i * 0.11 + r() * 0.05), level: m[0], service: m[1], user: m[1] === 'email' ? 'system' : u.email, message: m[2], status: m[3], duration: Math.round(80 + r() * 4000), requestId: 'req_' + Math.floor(r() * 1e9).toString(36), path: m[1] === 'api' ? '/api/reports/8949' : m[1] === 'sync-worker' ? '/jobs/sync' : m[1] === 'billing' ? '/webhooks/paddle' : '/internal' }); }
    var emailLog = []; var tpl = ['welcome', 'verify-email', 'password-reset', 'sync-failed', 'review-digest', 'filing-reminder', 'receipt', 'invite-accountant'];
    for (var j = 0; j < 36; j++) { var u2 = U[j % U.length], st = j % 11 === 3 ? 'BOUNCED' : j % 13 === 5 ? 'SPAM' : j % 3 === 0 ? 'OPENED' : 'DELIVERED'; emailLog.push({ id: 'em' + (5000 + j), at: iso(j * 0.4 + r() * 0.2), to: u2.email, template: tpl[j % tpl.length], status: st, providerId: 'pm_' + Math.floor(r() * 1e10).toString(36) }); }
    return {
      privacy: [
        { id: 'PR-311', email: 'h.weber@example.com', name: 'Hans Weber', type: 'DELETE', law: 'GDPR', receivedAt: iso(2), dueAt: ahead(28), status: 'OPEN', note: 'Via support ticket T-1039' },
        { id: 'PR-310', email: 'lena.moreau@example.com', name: 'Lena Moreau', type: 'EXPORT', law: 'GDPR', receivedAt: iso(6), dueAt: ahead(24), status: 'IN_PROGRESS', note: '' },
        { id: 'PR-309', email: 'ravi.patel@example.com', name: 'Ravi Patel', type: 'CORRECTION', law: 'PIPEDA', receivedAt: iso(12), dueAt: ahead(18), status: 'OPEN', note: 'Name spelled wrong on forms' },
        { id: 'PR-305', email: 'grace.kim@example.com', name: 'Grace Kim', type: 'EXPORT', law: 'CCPA', receivedAt: iso(40), dueAt: iso(-5), status: 'DONE', note: 'Export sent' }
      ],
      holds: [{ id: 'h1', email: 'marcus.chen@example.com', reason: 'Filed tax years 2024–2025 · IRS record-keeping (3 years)', until: '2029-04-15', by: 'system' }],
      dunning: [
        { id: 'dn1', name: 'Marcus Chen', email: 'marcus.chen@example.com', plan: 'ADVANCED', amount: 150, failedAt: iso(3), attempts: 2, nextRetry: ahead(2), reason: 'Card declined · insufficient funds', reminders: 1 },
        { id: 'dn2', name: 'Daniel Okafor', email: 'd.okafor@example.com', plan: 'BASIC', amount: 25, failedAt: iso(1), attempts: 1, nextRetry: ahead(1), reason: 'Card expired', reminders: 0 }
      ],
      refunds: [
        { id: 'rf1', name: 'Lena Moreau', invoice: 'inv_5207', amount: 25, reason: 'Duplicate charge', by: 'tom.reyes@coinfetchr.com', at: iso(3), status: 'COMPLETED' },
        { id: 'rf2', name: 'Ravi Patel', invoice: 'inv_5190', amount: 55, reason: 'Downgraded within 14 days', by: 'nina.patel@coinfetchr.com', at: iso(40), status: 'COMPLETED' }
      ],
      disputes: [{ id: 'dp1', name: 'Unknown cardholder', email: 'spam.bot@example.net', amount: 80, reason: 'Fraudulent', openedAt: iso(4), dueBy: ahead(10), status: 'NEEDS_RESPONSE', evidence: false }, { id: 'dp2', name: 'Grace Kim', email: 'grace.kim@example.com', amount: 55, reason: 'Product not received', openedAt: iso(60), dueBy: iso(46), status: 'WON', evidence: true }],
      promos: [
        { id: 'p1', code: 'CPA20', pct: 20, note: 'Referred by an accountant', plans: 'ALL', expires: '2027-04-15', maxUses: 500, used: 132, active: true },
        { id: 'p2', code: 'WELCOME10', pct: 10, note: 'Welcome offer', plans: 'ALL', expires: '2026-12-31', maxUses: 0, used: 418, active: true },
        { id: 'p3', code: 'FIRMS30', pct: 30, note: 'Firm partner discount · first year', plans: 'PREMIUM', expires: '2027-06-30', maxUses: 50, used: 9, active: true },
        { id: 'p4', code: 'TAXDAY25', pct: 25, note: 'Tax day 2026 promotion', plans: 'ALL', expires: '2026-04-16', maxUses: 1000, used: 640, active: false }
      ],
      salesTax: [['California', 'US', 214, 11770, 0, 0], ['New York', 'US', 162, 8910, 8910, 790.76], ['Texas', 'US', 120, 6600, 6600, 412.50], ['Washington', 'US', 74, 4070, 4070, 264.55], ['Germany', 'EU', 58, 3190, 3190, 606.10], ['France', 'EU', 41, 2255, 2255, 451.00], ['United Kingdom', 'UK', 37, 2035, 2035, 407.00], ['Canada', 'CA', 33, 1815, 1815, 236.00]],
      planHistory: [{ at: iso(120), by: 'Alex Morgan', change: 'Professional limit 4,000 → 5,000 transactions' }, { at: iso(300), by: 'Alex Morgan', change: 'Standard price $49 → $55' }],
      approvals: [{ id: 'ap1', type: 'REFUND', summary: 'Refund $320.00 to Okafor Holdings LLC (inv_5233) · annual Premium, cancelled after 20 days', amount: 320, requestedBy: 'tom.reyes@coinfetchr.com', at: iso(0.5), status: 'PENDING', payload: null }],
      templates: [
        ['welcome', 'Welcome', 'Welcome to CoinFetchr, {{first_name}}', 'Hi {{first_name}},\n\nConnect your first exchange or wallet to see your 2026 tax summary in minutes.\n\n{{cta_link}}'],
        ['verify-email', 'Verify email', 'Confirm your email address', 'Click to confirm your email: {{verify_link}}. The link expires in 24 hours.'],
        ['password-reset', 'Password reset', 'Reset your CoinFetchr password', 'Someone asked to reset your password. If it was you: {{reset_link}}'],
        ['sync-failed', 'Sync failed', '{{account_name}} stopped syncing', 'We could not sync {{account_name}}: {{error}}. Reconnect it so your tax numbers stay complete.'],
        ['review-digest', 'Weekly review digest', '{{count}} items need your review', 'You have {{count}} items affecting {{amount}}. Start with the largest: {{review_link}}'],
        ['filing-reminder', 'Filing reminder', 'Your {{year}} crypto tax forms are ready', 'Download Form 8949, Schedule D and your CPA package: {{reports_link}}'],
        ['receipt', 'Payment receipt', 'Receipt for {{plan}} · {{amount}}', 'Thanks for your payment. Invoice {{invoice_id}} is attached.'],
        ['invite-accountant', 'Accountant invite', '{{inviter}} invited you to their CoinFetchr workspace', '{{inviter}} gave you {{access}} access. Accept: {{accept_link}}']
      ].map(function (t, i) { return { id: t[0], name: t[1], subject: t[2], body: t[3], updatedAt: iso(20 + i * 9), active: true }; }),
      emailLog: emailLog,
      campaigns: [
        { id: 'cm1', name: '1099-DA is coming', channel: 'EMAIL', segment: { plan: '', failing: false, minTx: 0, inactiveDays: 0 }, status: 'SENT', audience: 3120, sentAt: iso(30), opens: 58, clicks: 21 },
        { id: 'cm2', name: 'Reconnect Binance', channel: 'IN_APP', segment: { plan: '', failing: true, minTx: 0, inactiveDays: 0 }, status: 'SENT', audience: 212, sentAt: iso(2), opens: 64, clicks: 40 },
        { id: 'cm3', name: 'Free users near the limit', channel: 'EMAIL', segment: { plan: 'FREE', failing: false, minTx: 80, inactiveDays: 0 }, status: 'SCHEDULED', audience: 418, scheduledAt: ahead(3), opens: 0, clicks: 0 }
      ],
      firms: [
        { id: 'f1', name: 'Morgan & Co. CPAs', contact: 'eva.morgan@morganco.com', seats: 5, seatsUsed: 4, clients: 38, plan: 'Firm annual', tier: 'Gold', since: '2024-09-01' },
        { id: 'f2', name: 'Lakeside Tax Group', contact: 'ops@lakesidetax.com', seats: 12, seatsUsed: 12, clients: 141, plan: 'Firm annual', tier: 'Platinum', since: '2025-01-15' },
        { id: 'f3', name: 'Nguyen Bookkeeping', contact: 'tam@nguyenbooks.com', seats: 2, seatsUsed: 1, clients: 9, plan: 'Firm monthly', tier: '—', since: '2026-02-03' }
      ],
      referrals: [
        { id: 'rf101', referrer: 'Morgan & Co. CPAs', referred: 'priya.nair@example.com', plan: 'PROFESSIONAL', at: iso(200), reward: 16, status: 'PAID' },
        { id: 'rf102', referrer: 'Lakeside Tax Group', referred: 'grace.kim@example.com', plan: 'STANDARD', at: iso(25), reward: 11, status: 'APPROVED' },
        { id: 'rf103', referrer: 'Morgan & Co. CPAs', referred: 'ravi.patel@example.com', plan: 'BASIC', at: iso(5), reward: 5, status: 'PENDING' }
      ],
      importTemplates: [
        { id: 'it1', exchange: 'Coinbase', name: 'Transaction history (2024+)', version: 'v4', status: 'LIVE', cols: { date: 'Timestamp', type: 'Transaction Type', asset: 'Asset', amount: 'Quantity Transacted', price: 'Spot Price at Transaction', fee: 'Fees and/or Spread' }, updatedAt: iso(40), success: 99.2, uses: 1840 },
        { id: 'it2', exchange: 'Kraken', name: 'Ledgers export', version: 'v2', status: 'LIVE', cols: { date: 'time', type: 'type', asset: 'asset', amount: 'amount', price: '', fee: 'fee' }, updatedAt: iso(110), success: 97.8, uses: 920 },
        { id: 'it3', exchange: 'Binance', name: 'Transaction history', version: 'v3', status: 'LIVE', cols: { date: 'UTC_Time', type: 'Operation', asset: 'Coin', amount: 'Change', price: '', fee: '' }, updatedAt: iso(15), success: 94.1, uses: 1210 },
        { id: 'it4', exchange: 'Bybit', name: 'Trade history', version: 'v1', status: 'LIVE', cols: { date: 'Date(UTC)', type: 'Side', asset: 'Symbol', amount: 'Qty', price: 'Price', fee: 'Fee' }, updatedAt: iso(70), success: 96.5, uses: 220 },
        { id: 'it5', exchange: 'Gemini', name: 'Transaction history', version: 'v1', status: 'DRAFT', cols: { date: 'Date', type: 'Type', asset: 'Symbol', amount: 'Amount', price: 'Price', fee: 'Fee (USD)' }, updatedAt: iso(1), success: 0, uses: 0 }
      ],
      jobs: [
        ['Price enrichment', 'Every day at 06:00 UTC', 0.17, 0.83, 'OK', 912],
        ['Scheduled account syncs', 'Every 6 hours', 0.06, 0.19, 'RUNNING', null],
        ['Weekly review digest email', 'Mondays at 14:00 UTC', 2.8, 4.2, 'OK', 340],
        ['1099-DA import window', 'Daily Feb 1 – Mar 31', 280, 70, 'PAUSED', 1200],
        ['Recalculate stale tax years', 'Every hour', 0.03, 0.97, 'FAILED', 61],
        ['Delete expired data (retention)', 'Every day at 02:00 UTC', 0.33, 0.67, 'OK', 45],
        ['Sales tax report export', '1st of each month', 22, 8, 'OK', 30]
      ].map(function (j, i) { return { id: 'jb' + (i + 1), name: j[0], schedule: j[1], lastRun: iso(j[2]), nextRun: ahead(j[3]), status: j[4], duration: j[5], history: [0, 1, 2, 3].map(function (k) { return { at: iso(j[2] + k * (j[3] + j[2] || 1)), ok: !(j[4] === 'FAILED' && k === 0), duration: j[5] ? Math.round(j[5] * (0.8 + k * 0.1)) : 0 }; }) }; }),
      status: {
        components: [['api', 'App and API'], ['sync', 'Exchange syncing'], ['chains', 'Blockchain imports'], ['prices', 'Price data'], ['reports', 'Reports and downloads'], ['billing', 'Billing']].map(function (c) { return { id: c[0], name: c[1], status: c[0] === 'chains' ? 'DEGRADED' : 'OPERATIONAL' }; }),
        incidents: [
          { id: 'in2', title: 'Arbitrum wallet imports delayed', impact: 'MINOR', status: 'IDENTIFIED', components: ['chains'], startedAt: iso(3), updates: [{ at: iso(3), status: 'INVESTIGATING', text: 'Some Arbitrum wallets are not syncing.' }, { at: iso(2.9), status: 'IDENTIFIED', text: 'The explorer we use is rate limiting requests. We are retrying with backoff.' }] },
          { id: 'in1', title: 'Report downloads slow', impact: 'MINOR', status: 'RESOLVED', components: ['reports'], startedAt: iso(20), resolvedAt: iso(19.8), updates: [{ at: iso(20), status: 'INVESTIGATING', text: 'Form 8949 downloads take longer than usual.' }, { at: iso(19.8), status: 'RESOLVED', text: 'Fixed. Downloads are back to normal.' }] }
        ],
        maintenance: [{ id: 'mt1', title: 'Database upgrade', start: ahead(6), end: new Date(NOW + 6 * 86400000 + 2 * 3600000).toISOString(), components: ['api', 'sync'], note: 'Syncing pauses for up to 2 hours. The app stays available read-only.' }]
      },
      risk: {
        flagged: [
          { id: 'rk1', email: 'spam.bot@example.net', signal: 'Chargeback on first payment', score: 92, at: iso(4), status: 'OPEN' },
          { id: 'rk2', email: 'free.user7@mailinator.com', signal: 'Disposable email domain', score: 71, at: iso(1), status: 'OPEN' },
          { id: 'rk3', email: 'lena.moreau@example.com', signal: 'Same device as 3 other free accounts', score: 64, at: iso(9), status: 'OPEN' },
          { id: 'rk4', email: 'ravi.patel@example.com', signal: 'Sign-in from new country (VN)', score: 38, at: iso(15), status: 'CLEARED' }
        ],
        blocklist: [{ id: 'bl1', kind: 'EMAIL_DOMAIN', value: 'mailinator.com', reason: 'Disposable email', by: 'system', at: iso(200) }, { id: 'bl2', kind: 'IP', value: '45.155.205.0/24', reason: 'Credential stuffing', by: 'ines.duarte@coinfetchr.com', at: iso(33) }],
        rules: [{ key: 'disposable', name: 'Block disposable email domains at sign-up', on: true }, { key: 'device', name: 'Flag more than 2 free accounts per device', on: true }, { key: 'chargeback', name: 'Suspend on chargeback', on: true }, { key: 'velocity', name: 'Flag more than 5 failed payments per hour', on: false }]
      },
      articles: [
        ['How Form 1099-DA works', '1099-DA', 'PUBLISHED', 4210], ['Connecting Coinbase with a read-only key', 'Accounts', 'PUBLISHED', 3120], ['Why my numbers differ from my broker', '1099-DA', 'PUBLISHED', 2804], ['Wallet-by-wallet cost basis explained', 'Cost basis', 'PUBLISHED', 1960], ['Inviting your accountant', 'Accountants', 'PUBLISHED', 940], ['DeFi lending and liquidity pools', 'DeFi', 'DRAFT', 0]
      ].map(function (a, i) { return { id: 'ar' + (i + 1), title: a[0], category: a[1], status: a[2], views: a[3], updatedAt: iso(10 + i * 7), body: 'Draft text for "' + a[0] + '".' }; }),
      legal: [
        { id: 'lg1', doc: 'Terms of service', version: '3.0', effective: '2026-01-01', status: 'CURRENT', accepted: 94, reaccept: true },
        { id: 'lg2', doc: 'Terms of service', version: '2.1', effective: '2025-03-01', status: 'PREVIOUS', accepted: 100, reaccept: false },
        { id: 'lg3', doc: 'Privacy policy', version: '4.0', effective: '2026-01-01', status: 'CURRENT', accepted: 97, reaccept: false },
        { id: 'lg4', doc: 'Data processing addendum (firms)', version: '1.2', effective: '2025-09-01', status: 'CURRENT', accepted: 100, reaccept: true }
      ],
      logs: logs,
      staffSec: { require2fa: true, sso: false, ssoProvider: 'Google Workspace', ssoDomain: 'coinfetchr.com', sessionTimeout: '8 hours', ipAllowlist: [{ id: 'ip1', cidr: '203.0.113.0/24', label: 'Office' }, { id: 'ip2', cidr: '198.51.100.7/32', label: 'Nina (remote)' }], allowlistOn: false, approvals: { refundOver: 100, roleChanges: true, priceChanges: true } },
      alerts: { slack: { connected: true, channel: '#ops-alerts' }, pagerduty: { connected: false, key: '' }, rules: [['Provider outage', 'PagerDuty + Slack', 'Critical', true], ['Sync failure rate above 5%', 'Slack', 'High', true], ['Payment failures spike', 'Slack', 'High', true], ['New privacy request', 'Email to privacy@', 'Normal', true], ['Chargeback opened', 'Slack', 'High', true], ['Job failed', 'Slack', 'Normal', false]].map(function (x, i) { return { id: 'al' + i, event: x[0], route: x[1], severity: x[2], on: x[3] }; }), oncall: [{ week: 'Nov 23 – Nov 29', primary: 'Ines Duarte', secondary: 'Alex Morgan' }, { week: 'Nov 30 – Dec 6', primary: 'Alex Morgan', secondary: 'Ines Duarte' }, { week: 'Dec 7 – Dec 13', primary: 'Ines Duarte', secondary: 'Sam Ortiz' }] },
      forms: [
        { id: 'fv1', form: 'Form 8949', revision: '2025', years: '2025–2026', boxes: 'A–L', status: 'In use', note: 'Adds boxes G–L for digital assets' },
        { id: 'fv2', form: 'Schedule D (Form 1040)', revision: '2025', years: '2025–2026', boxes: '—', status: 'In use', note: '' },
        { id: 'fv3', form: 'Form 1099-DA', revision: '2025', years: '2025–2026', boxes: '—', status: 'In use', note: 'Basis reported from 2026 for covered assets' },
        { id: 'fv4', form: 'Form 8949', revision: '2024', years: '2024', boxes: 'A–F', status: 'Archived', note: '' }
      ],
      changelog: [
        { id: 'cl3', date: '2026-01-01', title: 'Brokers report cost basis for covered assets', detail: 'Form 1099-DA box 1g filled for digital assets acquired on or after Jan 1, 2026 in the same account.', years: '2026' },
        { id: 'cl2', date: '2025-01-01', title: 'Wallet-by-wallet cost basis required', detail: 'Rev. Proc. 2024-28. Safe harbor allocation of unused basis as of Jan 1, 2025.', years: '2025+' },
        { id: 'cl1', date: '2025-01-01', title: 'Form 1099-DA introduced', detail: 'Gross proceeds reported for sales on or after Jan 1, 2025. New Form 8949 boxes G–L.', years: '2025+' }
      ],
      userNotes: { u2: [{ at: iso(30), by: 'Nina Patel', text: 'Large Kraken history; asked for help with the 1099-DA difference.' }] },
      userTags: { u2: ['VIP'], u8: ['Chargeback risk'] },
      unverified: { u8: true }
    };
  }
  function D() { if (!CF.db.admin2) { CF.db.admin2 = seed(); CF.save(); } return CF.db.admin2; }
  CF.admin2 = D;

  CF.promoTable = function (planId) {
    var out = {}, today = CF.NOW.slice(0, 10);
    D().promos.forEach(function (p) { if (!p.active || p.expires < today || (p.maxUses && p.used >= p.maxUses) || (p.plans !== 'ALL' && p.plans !== planId)) return; out[p.code] = [p.pct, p.note]; });
    return out;
  };
  CF.promoUsed = function (code) { var p = D().promos.find(function (x) { return x.code === code; }); if (p) { p.used++; CF.save(); } };

  CF.requireApproval = function (type, amount) {
    var a = D().staffSec.approvals;
    if (type === 'REFUND') return amount > a.refundOver;
    if (type === 'ROLE_CHANGE') return !!a.roleChanges;
    if (type === 'PRICE_CHANGE') return !!a.priceChanges;
    return false;
  };
  CF.requestApproval = function (type, summary, amount, payload) {
    D().approvals.unshift({ id: 'ap' + Date.now(), type: type, summary: summary, amount: amount || 0, requestedBy: meEmail(), at: new Date().toISOString(), status: 'PENDING', payload: payload });
    log('Requested approval', summary); CF.render(); CF.toast('Sent for approval · a second admin must approve it');
  };
  function applyApproval(ap) {
    var p = ap.payload || {};
    if (ap.type === 'REFUND' && p.subId && CF.adminData) { var s = CF.adminData().subs.find(function (x) { return x.id === p.subId; }); var inv = s && s.invoices.find(function (v) { return v.id === p.invoiceId; }); if (inv) inv.status = 'REFUNDED'; D().refunds.unshift({ id: 'rf' + Date.now(), name: s ? s.name : '', invoice: p.invoiceId, amount: ap.amount, reason: 'Approved refund', by: ap.requestedBy, at: new Date().toISOString(), status: 'COMPLETED' }); }
    if (ap.type === 'ROLE_CHANGE' && p.staffId && CF.adminData) { var st = CF.adminData().settings.staff.find(function (x) { return x.id === p.staffId; }); if (st) st.role = p.role; }
    if (ap.type === 'PRICE_CHANGE' && p.planId) { var pl = CF.db.plans.find(function (x) { return x.id === p.planId; }); if (pl) { var old = pl.price; pl.price = p.price; if (p.limit) pl.limit = p.limit; D().planHistory.unshift({ at: new Date().toISOString(), by: ap.requestedBy, change: pl.name + ' price $' + old + ' → $' + p.price }); } }
  }

  CF.route('/admin/approvals', function (p, q) {
    q = q || {}; var A = D(); var tab = q.tab === 'done' ? 'done' : 'pending';
    var list = A.approvals.filter(function (a) { return tab === 'pending' ? a.status === 'PENDING' : a.status !== 'PENDING'; });
    var T = { REFUND: 'Refund', ROLE_CHANGE: 'Staff role change', PRICE_CHANGE: 'Price change' };
    var tbl = ui.table({ minW: '860px', rows: list, empty: tab === 'pending' ? 'Nothing waiting for approval.' : 'No decisions yet.',
      columns: [
        { label: 'Request', render: function (a) { return '<span class="block font-medium text-slate-950">' + T[a.type] + '</span><span class="block text-[12px] text-mute max-w-[460px] truncate" title="' + esc(a.summary) + '">' + esc(a.summary) + '</span>'; } },
        { label: 'Requested by', render: function (a) { return two(esc(a.requestedBy), CF.ago(a.at), 'text-slate-700'); } },
        { label: 'Status', render: function (a) { return a.status === 'PENDING' ? ui.status('Waiting', 'warn') : a.status === 'APPROVED' ? ui.status('Approved by ' + esc(a.decidedBy || ''), 'good') : ui.status('Rejected by ' + esc(a.decidedBy || ''), 'bad'); } },
        { label: '', align: 'right', render: function (a) { return a.status === 'PENDING' ? '<span class="inline-flex gap-2">' + ui.btn('Reject', { size: 'sm', data: 'data-rej="' + a.id + '"' }) + ui.btn('Approve', { size: 'sm', kind: 'primary', data: 'data-apr="' + a.id + '"' }) + '</span>' : ''; } }
      ] });
    return {
      html: pageHead('Approvals', 'Risky actions need a second admin. Thresholds are set in System settings → Staff security.', '', tabs('/admin/approvals', q, tab, [{ key: 'pending', label: 'Waiting', count: A.approvals.filter(function (a) { return a.status === 'PENDING'; }).length }, { key: 'done', label: 'Decided' }])) + tbl,
      mount: function (app) {
        app.querySelectorAll('[data-apr],[data-rej]').forEach(function (b) {
          b.addEventListener('click', function () {
            var id = b.getAttribute('data-apr') || b.getAttribute('data-rej'), ap = A.approvals.find(function (x) { return x.id === id; }), ok = b.hasAttribute('data-apr');
            if (ok && ap.requestedBy === meEmail()) { CF.toast('You cannot approve your own request', 'warn'); return; }
            CF.confirm((ok ? 'Approve' : 'Reject') + ' this request?', esc(ap.summary), ok ? 'Approve' : 'Reject', function () { ap.status = ok ? 'APPROVED' : 'REJECTED'; ap.decidedBy = me(); ap.decidedAt = new Date().toISOString(); if (ok) applyApproval(ap); log(ok ? 'Approved request' : 'Rejected request', ap.summary); CF.render(); CF.toast(ok ? 'Approved' : 'Rejected'); }, !ok);
          });
        });
      }
    };
  }, OPTS('Approvals'));

  var PR_TYPE = { EXPORT: 'Data export', DELETE: 'Deletion', CORRECTION: 'Correction' };
  var PR_STATUS = { OPEN: ['Open', 'info'], IN_PROGRESS: ['In progress', 'warn'], DONE: ['Completed', 'good'], HOLD: ['On legal hold', 'muted'] };
  CF.route('/admin/privacy', function (p, q) {
    q = q || {}; var A = D(); var tab = q.tab === 'done' ? 'done' : q.tab === 'holds' ? 'holds' : q.tab === 'scheduled' ? 'scheduled' : 'open';
    var open = A.privacy.filter(function (r) { return r.status !== 'DONE'; });
    var users = CF.db.users;
    var scheduled = CF.db.deletion ? [{ name: CF.me().firstName + ' ' + CF.me().lastName, email: CF.me().email, at: CF.db.deletion.at, requestedAt: CF.db.deletion.requestedAt }] : [];
    var body;
    if (tab === 'holds') body = ui.table({ minW: '720px', rows: A.holds, empty: 'No legal holds.', columns: [
      { label: 'User', render: function (h) { return '<span class="font-medium text-slate-950">' + esc(h.email) + '</span>'; } },
      { label: 'Reason', render: function (h) { return esc(h.reason); } },
      { label: 'Until', render: function (h) { return CF.date(h.until + 'T12:00:00Z'); } },
      { label: 'Placed by', render: function (h) { return esc(h.by); } }, dotsCol('data-hold')] });
    else if (tab === 'scheduled') body = ui.table({ minW: '640px', rows: scheduled, empty: 'No account deletions scheduled.', columns: [
      { label: 'User', render: function (s) { return two(esc(s.name), esc(s.email), 'font-medium text-slate-950'); } },
      { label: 'Requested', render: function (s) { return CF.date(s.requestedAt); } },
      { label: 'Deletes on', render: function (s) { return '<span class="font-medium text-slate-950">' + CF.date(s.at) + '</span>'; } }] });
    else {
      var list = A.privacy.filter(function (r) { return tab === 'done' ? r.status === 'DONE' : r.status !== 'DONE'; }).sort(function (a, b) { return a.dueAt < b.dueAt ? -1 : 1; });
      body = ui.table({ minW: '920px', rows: list, empty: 'No requests.', rowAttrs: function (r) { return 'data-prrow="' + r.id + '"'; }, columns: [
        { label: 'Request', render: function (r) { return two(PR_TYPE[r.type] + ' · ' + r.law, r.id + (r.note ? ' · ' + esc(r.note) : ''), 'font-medium text-slate-950'); } },
        { label: 'User', render: function (r) { return two(esc(r.name), esc(r.email)); } },
        { label: 'Received', render: function (r) { return '<span class="whitespace-nowrap text-slate-700">' + CF.date(r.receivedAt) + '</span>'; } },
        { label: 'Due', render: function (r) { var d = Math.ceil((Date.parse(r.dueAt) - NOW) / 86400000); return r.status === 'DONE' ? '<span class="text-mute">—</span>' : two(CF.date(r.dueAt), d < 0 ? 'Overdue by ' + (-d) + ' days' : 'in ' + d + ' days', d <= 7 ? 'text-red-700 font-medium' : 'text-slate-700'); } },
        { label: 'Status', render: function (r) { var s = PR_STATUS[r.status]; return ui.status(s[0], s[1]); } }, dotsCol('data-pr')] });
    }
    var overdue = open.filter(function (r) { return Date.parse(r.dueAt) < NOW; }).length;
    return {
      html: pageHead('Privacy requests', plural(open.length, 'open request') + (overdue ? ' · ' + overdue + ' overdue' : '') + ' · GDPR 30 days, CCPA 45 days', ui.btn(CF.icon('plus', 'w-4 h-4') + 'Log request', { kind: 'primary', data: 'data-newpr' }),
        tabs('/admin/privacy', q, tab, [{ key: 'open', label: 'Open', count: open.length }, { key: 'done', label: 'Completed' }, { key: 'scheduled', label: 'Scheduled deletions', count: scheduled.length }, { key: 'holds', label: 'Legal holds', count: A.holds.length }])) + body,
      mount: function (app) {
        function find(id) { return A.privacy.find(function (r) { return r.id === id; }); }
        function act(r) {
          var items = [];
          if (r.type === 'EXPORT' && r.status !== 'DONE') items.push({ label: 'Generate export and send', onClick: function () { var u = users.find(function (x) { return x.email === r.email; }) || {}; csv('export-' + r.id + '.csv', [['Field', 'Value'], ['Name', r.name], ['Email', r.email], ['Plan', u.plan || ''], ['Created', u.createdAt || ''], ['Transactions', u.transactions || 0]]); r.status = 'DONE'; r.note = 'Export sent ' + CF.date(new Date().toISOString()); log('Completed data export', r.email); CF.render(); CF.toast('Export generated and sent to ' + r.email); } });
          if (r.type === 'DELETE' && r.status !== 'DONE') items.push({ label: 'Delete user data', danger: true, onClick: function () { var hold = A.holds.find(function (h) { return h.email === r.email; }); CF.confirm('Delete all data for ' + esc(r.email) + '?', hold ? 'This user has a legal hold (' + esc(hold.reason) + '). Filed-year tax records are kept until ' + CF.date(hold.until + 'T12:00:00Z') + '; everything else is deleted.' : 'Accounts, transactions, reports and the user record are permanently deleted. This cannot be undone.', 'Delete data', function () { r.status = 'DONE'; r.note = 'Deleted ' + CF.date(new Date().toISOString()) + (hold ? ' · tax records kept' : ''); log('Completed deletion request', r.email); CF.render(); CF.toast('Data deleted'); }, true); } });
          if (r.type === 'CORRECTION' && r.status !== 'DONE') items.push({ label: 'Mark corrected', onClick: function () { r.status = 'DONE'; log('Completed correction request', r.email); CF.render(); CF.toast('Marked as corrected'); } });
          if (r.status === 'OPEN') items.push({ label: 'Mark in progress', onClick: function () { r.status = 'IN_PROGRESS'; CF.render(); } });
          items.push({ label: 'Extend deadline by 60 days', disabled: r.status === 'DONE', meta: r.law === 'GDPR' ? 'Allowed once for complex requests' : '', onClick: function () { r.dueAt = new Date(Date.parse(r.dueAt) + 60 * 86400000).toISOString(); log('Extended privacy deadline', r.id); CF.render(); CF.toast('Deadline extended · tell the user why within the original deadline'); } });
          items.push('-', { label: 'Place legal hold', onClick: function () { A.holds.unshift({ id: 'h' + Date.now(), email: r.email, reason: 'Litigation or tax record hold', until: ahead(365 * 3).slice(0, 10), by: meEmail() }); log('Placed legal hold', r.email); CF.render(); CF.toast('Legal hold placed'); } });
          return items;
        }
        app.querySelectorAll('[data-pr]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); CF.menu(b, act(find(b.getAttribute('data-pr')))); }); });
        app.querySelectorAll('tr[data-prrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; var r = find(tr.getAttribute('data-prrow')); CF.drawer({ eyebrow: r.id + ' · ' + r.law, title: PR_TYPE[r.type] + ' request', subtitle: esc(r.name + ' · ' + r.email), body: ui.kv([['Status', ui.status(PR_STATUS[r.status][0], PR_STATUS[r.status][1])], ['Received', CF.dateTime(r.receivedAt)], ['Due', CF.dateTime(r.dueAt)], ['Note', esc(r.note || '—')], ['Identity verified', r.status === 'OPEN' ? 'Not yet · reply from the account email' : 'Yes']]), footer: ui.btn('Close', { data: 'data-close' }) }); }); });
        app.querySelectorAll('[data-hold]').forEach(function (b) { b.addEventListener('click', function () { var h = A.holds.find(function (x) { return x.id === b.getAttribute('data-hold'); }); CF.menu(b, [{ label: 'Release hold', danger: true, onClick: function () { CF.confirm('Release this hold?', 'Records become subject to normal deletion.', 'Release', function () { A.holds = A.holds.filter(function (x) { return x.id !== h.id; }); log('Released legal hold', h.email); CF.render(); }, true); } }]); }); });
        var np = app.querySelector('[data-newpr]'); if (np) np.addEventListener('click', function () {
          CF.drawer({ eyebrow: 'Privacy requests', title: 'Log a request', body: '<form class="space-y-4">' + field('User email', inp('email', '', 'type="email"')) + '<div class="grid sm:grid-cols-2 gap-3">' + field('Type', sel('type', [{ value: 'EXPORT', label: 'Data export' }, { value: 'DELETE', label: 'Deletion' }, { value: 'CORRECTION', label: 'Correction' }], 'EXPORT')) + field('Law', sel('law', ['GDPR', 'CCPA', 'PIPEDA', 'Other'], 'GDPR')) + '</div>' + field('Note', inp('note', '')) + errP() + '</form>',
            footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Log request', { kind: 'primary', data: 'data-ok' }),
            mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box); var u = users.find(function (x) { return x.email.toLowerCase() === (d.email || '').toLowerCase(); }); if (!u) return fail(box, 'No user with that email.'); var days = d.law === 'CCPA' ? 45 : 30; A.privacy.unshift({ id: 'PR-' + (312 + A.privacy.length), email: u.email, name: u.firstName + ' ' + u.lastName, type: d.type, law: d.law, receivedAt: new Date().toISOString(), dueAt: ahead(days), status: 'OPEN', note: d.note }); log('Logged privacy request', u.email); close(); CF.render(); CF.toast('Request logged · due in ' + days + ' days'); }); } });
        });
      }
    };
  }, OPTS('Privacy requests'));

  CF.route('/admin/billing', function (p, q) {
    q = q || {}; var A = D(); var tab = ['failed', 'refunds', 'disputes', 'promos', 'tax', 'finance'].indexOf(q.tab) >= 0 ? q.tab : 'failed';
    var body = '', action = '';
    if (tab === 'failed') body = '<p class="text-[13px] text-mute mb-3">Paddle retries failed payments on day 1, 3, 5 and 7. After the last retry the subscription moves to Free.</p>' + ui.table({ minW: '900px', rows: A.dunning, empty: 'No failed payments.', columns: [
      { label: 'Customer', render: function (d) { return two(esc(d.name), esc(d.email), 'font-medium text-slate-950'); } },
      { label: 'Amount', align: 'right', render: function (d) { return two(CF.money(d.amount), (CF.db.plans.find(function (x) { return x.id === d.plan; }) || {}).name || d.plan); } },
      { label: 'Reason', render: function (d) { return '<span class="text-red-700">' + esc(d.reason) + '</span>'; } },
      { label: 'Attempts', align: 'right', render: function (d) { return d.attempts + ' of 4'; } },
      { label: 'Next retry', render: function (d) { return two(CF.date(d.nextRetry), d.reminders + ' reminder' + (d.reminders === 1 ? '' : 's') + ' sent', 'text-slate-700'); } }, dotsCol('data-dn')] });
    else if (tab === 'refunds') body = ui.table({ minW: '820px', rows: A.refunds, empty: 'No refunds.', columns: [
      { label: 'Customer', render: function (r) { return '<span class="font-medium text-slate-950">' + esc(r.name) + '</span>'; } },
      { label: 'Invoice', render: function (r) { return '<span class="font-mono text-[12px]">' + esc(r.invoice) + '</span>'; } },
      { label: 'Amount', align: 'right', render: function (r) { return CF.money(r.amount); } },
      { label: 'Reason', render: function (r) { return esc(r.reason); } },
      { label: 'By', render: function (r) { return two(esc(r.by), CF.date(r.at), 'text-slate-700'); } },
      { label: 'Status', render: function () { return ui.status('Completed', 'good'); } }] }) + '<p class="mt-3 text-[13px] text-mute">Refunds above ' + CF.money(A.staffSec.approvals.refundOver) + ' need a second admin. See <a href="#/admin/approvals" class="underline underline-offset-2">Approvals</a>.</p>';
    else if (tab === 'disputes') body = ui.table({ minW: '820px', rows: A.disputes, empty: 'No disputes.', columns: [
      { label: 'Customer', render: function (d) { return two(esc(d.name), esc(d.email), 'font-medium text-slate-950'); } },
      { label: 'Amount', align: 'right', render: function (d) { return CF.money(d.amount); } },
      { label: 'Reason', render: function (d) { return esc(d.reason); } },
      { label: 'Respond by', render: function (d) { return d.status === 'NEEDS_RESPONSE' ? two(CF.date(d.dueBy), Math.ceil((Date.parse(d.dueBy) - NOW) / 86400000) + ' days left', 'text-red-700 font-medium') : '<span class="text-mute">—</span>'; } },
      { label: 'Status', render: function (d) { return d.status === 'NEEDS_RESPONSE' ? ui.status(d.evidence ? 'Evidence submitted' : 'Needs response', d.evidence ? 'info' : 'bad') : d.status === 'WON' ? ui.status('Won', 'good') : ui.status('Lost', 'bad'); } }, dotsCol('data-dp')] });
    else if (tab === 'promos') { action = ui.btn(CF.icon('plus', 'w-4 h-4') + 'New promo code', { kind: 'primary', data: 'data-newpromo' }); body = ui.table({ minW: '900px', rows: A.promos, columns: [
      { label: 'Code', render: function (c) { return two('<span class="font-mono">' + esc(c.code) + '</span>', esc(c.note), 'font-medium text-slate-950'); } },
      { label: 'Discount', align: 'right', render: function (c) { return c.pct + '%'; } },
      { label: 'Plans', render: function (c) { return c.plans === 'ALL' ? 'All paid plans' : esc((CF.db.plans.find(function (x) { return x.id === c.plans; }) || {}).name || c.plans); } },
      { label: 'Used', width: '170px', render: function (c) { return c.maxUses ? '<span class="flex items-center gap-2"><span class="w-16">' + hbar(c.used / c.maxUses * 100) + '</span><span class="num text-[12px]">' + c.used + ' / ' + c.maxUses + '</span></span>' : '<span class="num">' + c.used + '</span> <span class="text-[12px] text-mute">no limit</span>'; } },
      { label: 'Expires', render: function (c) { return CF.date(c.expires + 'T12:00:00Z'); } },
      { label: 'Status', render: function (c) { var exp = c.expires < CF.NOW.slice(0, 10); return !c.active ? ui.status('Off', 'muted') : exp ? ui.status('Expired', 'muted') : ui.status('Active', 'good'); } }, dotsCol('data-promo')] }) + '<p class="mt-3 text-[13px] text-mute">Codes apply at checkout. Changes take effect immediately.</p>'; }
    else { var tot = A.salesTax.reduce(function (s, r) { return [s[0] + r[2], s[1] + r[3], s[2] + r[4], s[3] + r[5]]; }, [0, 0, 0, 0]); action = ui.btn(CF.icon('download', 'w-4 h-4') + 'Export', { data: 'data-taxexp' }); body = '<p class="text-[13px] text-mute mb-3">Paddle is merchant of record and files these returns. This report is for reconciliation, year to date.</p>' + ui.table({ minW: '760px', rows: A.salesTax, columns: [
      { label: 'Region', render: function (r) { return two(esc(r[0]), r[1]); } },
      { label: 'Orders', align: 'right', render: function (r) { return CF.int(r[2]); } },
      { label: 'Sales', align: 'right', render: function (r) { return CF.money(r[3], { whole: true }); } },
      { label: 'Taxable', align: 'right', render: function (r) { return r[4] ? CF.money(r[4], { whole: true }) : '<span class="text-mute">Not taxable</span>'; } },
      { label: 'Tax collected', align: 'right', render: function (r) { return CF.money(r[5]); } }],
      footer: '<tr><td class="px-3 py-2">Total</td><td class="px-3 py-2 text-right num">' + CF.int(tot[0]) + '</td><td class="px-3 py-2 text-right num">' + CF.money(tot[1], { whole: true }) + '</td><td class="px-3 py-2 text-right num">' + CF.money(tot[2], { whole: true }) + '</td><td class="px-3 py-2 text-right num">' + CF.money(tot[3]) + '</td></tr>' }); }
    var ext3 = null; if (tab === 'finance' && CF.adminFinance) { ext3 = CF.adminFinance(); body = ext3.html; action = ext3.action; }
    var figs = ui.figures([{ label: 'Failed payments', value: CF.int(A.dunning.length), sub: CF.money(A.dunning.reduce(function (s, d) { return s + d.amount; }, 0)) + ' at risk', tone: A.dunning.length ? 'loss' : null }, { label: 'Refunds (90 days)', value: CF.money(A.refunds.reduce(function (s, r) { return s + r.amount; }, 0)) }, { label: 'Open disputes', value: CF.int(A.disputes.filter(function (d) { return d.status === 'NEEDS_RESPONSE'; }).length) }, { label: 'Active promo codes', value: CF.int(A.promos.filter(function (c) { return c.active && c.expires >= CF.NOW.slice(0, 10); }).length) }]);
    return {
      html: pageHead('Billing operations', 'Payments, refunds, disputes, promotions and tax · processed by Paddle', action, tabs('/admin/billing', q, tab, [{ key: 'failed', label: 'Failed payments', count: A.dunning.length }, { key: 'refunds', label: 'Refunds' }, { key: 'disputes', label: 'Disputes', count: A.disputes.filter(function (d) { return d.status === 'NEEDS_RESPONSE'; }).length }, { key: 'promos', label: 'Promo codes', count: A.promos.length }, { key: 'tax', label: 'Sales tax' }, { key: 'finance', label: 'Revenue recognition' }])) + figs + '<div class="mt-6">' + body + '</div>',
      mount: function (app) {
        if (ext3) ext3.mount(app);
        app.querySelectorAll('[data-dn]').forEach(function (b) { b.addEventListener('click', function () { var d = A.dunning.find(function (x) { return x.id === b.getAttribute('data-dn'); }); CF.menu(b, [
          { label: 'Retry payment now', onClick: function () { A.dunning = A.dunning.filter(function (x) { return x.id !== d.id; }); log('Retried payment', d.email); CF.render(); CF.toast('Payment succeeded for ' + d.name); } },
          { label: 'Send payment reminder', onClick: function () { d.reminders++; log('Sent payment reminder', d.email); CF.render(); CF.toast('Reminder sent to ' + d.email); } },
          { label: 'Extend grace period 7 days', onClick: function () { d.nextRetry = new Date(Date.parse(d.nextRetry) + 7 * 86400000).toISOString(); log('Extended grace period', d.email); CF.render(); } },
          '-', { label: 'Cancel subscription now', danger: true, onClick: function () { CF.confirm('Cancel ' + esc(d.name) + '\'s subscription?', 'They move to Free immediately.', 'Cancel subscription', function () { A.dunning = A.dunning.filter(function (x) { return x.id !== d.id; }); log('Canceled after failed payments', d.email); CF.render(); }, true); } }]); }); });
        app.querySelectorAll('[data-dp]').forEach(function (b) { b.addEventListener('click', function () { var d = A.disputes.find(function (x) { return x.id === b.getAttribute('data-dp'); }); CF.menu(b, [
          { label: 'Submit evidence', disabled: d.status !== 'NEEDS_RESPONSE' || d.evidence, onClick: function () { CF.drawer({ eyebrow: 'Dispute', title: 'Submit evidence', body: '<p class="text-[13px] text-slate-700">Sent to the card network through Paddle.</p><div class="mt-4 space-y-3 text-[13px]">' + ['Sign-in history and IP addresses', 'Accounts connected and reports downloaded', 'Terms of service acceptance (v3.0)', 'Receipt email delivery'].map(function (x) { return '<label class="flex items-center gap-2"><input type="checkbox" checked class="accent-slate-900">' + x + '</label>'; }).join('') + '</div><div class="mt-4">' + field('Statement', '<textarea name="st" rows="4" class="cf-input">The customer signed in from their usual device, connected 2 exchanges and downloaded Form 8949 after the payment.</textarea>') + '</div>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Submit evidence', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { d.evidence = true; log('Submitted dispute evidence', d.email); close(); CF.render(); CF.toast('Evidence submitted'); }); } }); } },
          { label: 'Accept dispute', danger: true, disabled: d.status !== 'NEEDS_RESPONSE', onClick: function () { CF.confirm('Accept this dispute?', 'The ' + CF.money(d.amount) + ' stays refunded and a dispute fee applies.', 'Accept', function () { d.status = 'LOST'; log('Accepted dispute', d.email); CF.render(); }, true); } }]); }); });
        function promoDrawer(c) {
          CF.drawer({ eyebrow: 'Promo codes', title: c ? 'Edit ' + esc(c.code) : 'New promo code',
            body: '<form class="space-y-4"><div class="grid sm:grid-cols-2 gap-3">' + field('Code', inp('code', c ? c.code : '', 'style="text-transform:uppercase"' + (c ? ' readonly' : ''))) + field('Discount (%)', inp('pct', c ? c.pct : 10, 'type="number" min="1" max="100"')) + '</div>' + field('Description', inp('note', c ? c.note : '')) +
              '<div class="grid sm:grid-cols-3 gap-3">' + field('Plans', sel('plans', [{ value: 'ALL', label: 'All paid plans' }].concat(CF.db.plans.filter(function (x) { return x.price; }).map(function (x) { return { value: x.id, label: x.name }; })), c ? c.plans : 'ALL')) + field('Expires', inp('expires', c ? c.expires : ahead(90).slice(0, 10), 'type="date"')) + field('Max uses', inp('maxUses', c ? c.maxUses : 0, 'type="number" min="0"'), '0 means no limit') + '</div>' + errP() + '</form>',
            footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn(c ? 'Save' : 'Create code', { kind: 'primary', data: 'data-ok' }),
            mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box), code = (d.code || '').trim().toUpperCase(), pct = Number(d.pct); if (!/^[A-Z0-9]{3,20}$/.test(code)) return fail(box, 'Use 3–20 letters or digits.'); if (!(pct >= 1 && pct <= 100)) return fail(box, 'Discount must be between 1 and 100%.'); if (!c && A.promos.some(function (x) { return x.code === code; })) return fail(box, 'That code already exists.'); if (!d.expires) return fail(box, 'Choose an expiry date.'); if (c) { c.pct = pct; c.note = d.note; c.plans = d.plans; c.expires = d.expires; c.maxUses = Number(d.maxUses) || 0; } else A.promos.unshift({ id: 'p' + Date.now(), code: code, pct: pct, note: d.note || '', plans: d.plans, expires: d.expires, maxUses: Number(d.maxUses) || 0, used: 0, active: true }); log(c ? 'Edited promo code' : 'Created promo code', code); close(); CF.render(); CF.toast(c ? 'Saved' : code + ' created'); }); } });
        }
        var np = app.querySelector('[data-newpromo]'); if (np) np.addEventListener('click', function () { promoDrawer(null); });
        app.querySelectorAll('[data-promo]').forEach(function (b) { b.addEventListener('click', function () { var c = A.promos.find(function (x) { return x.id === b.getAttribute('data-promo'); }); CF.menu(b, [{ label: 'Edit', onClick: function () { promoDrawer(c); } }, { label: c.active ? 'Turn off' : 'Turn on', onClick: function () { c.active = !c.active; log(c.active ? 'Turned on promo code' : 'Turned off promo code', c.code); CF.render(); } }, { label: 'Copy code', onClick: function () { CF.copy(c.code); } }]); }); });
        var te = app.querySelector('[data-taxexp]'); if (te) te.addEventListener('click', function () { csv('sales-tax-ytd.csv', [['Region', 'Market', 'Orders', 'Sales', 'Taxable', 'Tax collected']].concat(A.salesTax)); CF.toast('Exported'); });
      }
    };
  }, OPTS('Billing operations'));

  CF.route('/admin/plans', function () {
    var A = D(), plans = CF.db.plans;
    var tbl = ui.table({ minW: '900px', rows: plans, rowAttrs: function (p) { return 'data-plrow="' + p.id + '"'; }, columns: [
      { label: 'Plan', render: function (p) { return two(esc(p.name), esc(p.desc || ''), 'font-medium text-slate-950'); } },
      { label: 'Price', align: 'right', render: function (p) { return CF.money(p.price, { whole: true }) + ' <span class="text-[12px] text-mute">/ year</span>'; } },
      { label: 'Transactions', align: 'right', render: function (p) { return CF.int(p.limit); } },
      { label: 'Features', render: function (p) { return '<span class="block max-w-[320px] truncate text-slate-700" title="' + esc((p.features || []).join(' · ')) + '">' + esc((p.features || []).join(' · ')) + '</span>'; } },
      { label: 'Users', align: 'right', render: function (p) { return CF.int(CF.db.users.filter(function (u) { return u.plan === p.id; }).length); } },
      { label: 'On pricing page', render: function (p) { return p.hidden ? ui.status('Hidden', 'muted') : ui.status('Shown', 'good'); } }, dotsCol('data-pl')] });
    var hist = ui.table({ minW: '640px', rows: A.planHistory, empty: 'No changes yet.', columns: [{ label: 'Change', render: function (h) { return esc(h.change); } }, { label: 'By', render: function (h) { return esc(h.by); } }, { label: 'When', render: function (h) { return CF.dateTime(h.at); } }] });
    function edit(p) {
      CF.drawer({ eyebrow: 'Plans & pricing', title: 'Edit ' + esc(p.name),
        body: '<form class="space-y-4"><div class="grid sm:grid-cols-3 gap-3">' + field('Name', inp('name', p.name)) + field('Price per year (USD)', inp('price', p.price, 'type="number" min="0"')) + field('Transactions', inp('limit', p.limit, 'type="number" min="1"')) + '</div>' + field('Description', inp('desc', p.desc || '')) + field('Features (one per line)', '<textarea name="features" rows="5" class="cf-input">' + esc((p.features || []).join('\n')) + '</textarea>') +
          '<label class="flex items-center gap-2 text-[13px]"><input type="checkbox" name="hidden" class="accent-slate-900"' + (p.hidden ? ' checked' : '') + '>Hide from the pricing page (existing customers keep it)</label><p class="text-[12px] text-mute">Price changes apply to new subscriptions and at renewal for existing ones' + (CF.requireApproval('PRICE_CHANGE') ? ', after a second admin approves' : '') + '.</p>' + errP() + '</form>',
        footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save plan', { kind: 'primary', data: 'data-ok' }),
        mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () {
          var f = box.querySelector('form'), d = CF.formData(f), price = Number(d.price), limit = Number(d.limit);
          if (!(d.name || '').trim()) return fail(box, 'Enter a name.'); if (!(price >= 0)) return fail(box, 'Enter a price.'); if (!(limit >= 1)) return fail(box, 'Enter a transaction limit.');
          var changes = [];
          if (d.name.trim() !== p.name) changes.push('name → ' + d.name.trim()); if (limit !== p.limit) changes.push('limit ' + CF.int(p.limit) + ' → ' + CF.int(limit));
          p.name = d.name.trim(); p.limit = limit; p.desc = d.desc; p.features = d.features.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); p.hidden = f.hidden.checked;
          if (changes.length) A.planHistory.unshift({ at: new Date().toISOString(), by: me(), change: p.name + ' ' + changes.join(', ') });
          close();
          if (price !== p.price) { if (CF.requireApproval('PRICE_CHANGE')) { CF.requestApproval('PRICE_CHANGE', p.name + ' price $' + p.price + ' → $' + price, 0, { planId: p.id, price: price }); return; } A.planHistory.unshift({ at: new Date().toISOString(), by: me(), change: p.name + ' price $' + p.price + ' → $' + price }); p.price = price; }
          log('Edited plan', p.name); CF.render(); CF.toast('Plan saved');
        }); } });
    }
    return {
      html: pageHead('Plans & pricing', 'Changes show on the pricing page and at checkout immediately', '') + tbl + '<div class="mt-8">' + block('Change history', '', '', flush(hist)) + '</div>',
      mount: function (app) {
        function find(id) { return plans.find(function (x) { return x.id === id; }); }
        app.querySelectorAll('tr[data-plrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; edit(find(tr.getAttribute('data-plrow'))); }); });
        app.querySelectorAll('[data-pl]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var pl = find(b.getAttribute('data-pl')); CF.menu(b, [{ label: 'Edit plan', onClick: function () { edit(pl); } }, { label: pl.hidden ? 'Show on pricing page' : 'Hide from pricing page', onClick: function () { pl.hidden = !pl.hidden; log(pl.hidden ? 'Hid plan' : 'Showed plan', pl.name); CF.render(); } }, { label: 'View pricing page', onClick: function () { CF.go('/pricing'); } }]); }); });
      }
    };
  }, OPTS('Plans & pricing'));

  CF.route('/admin/analytics', function (p, q) {
    q = q || {};
    var r = rs(4471);
    var months = []; for (var i = 11; i >= 0; i--) { var d = new Date(Date.UTC(2026, 10 - i, 1)); months.push(d); }
    var mrr = months.map(function (d, i) { return Math.round(5200 + i * 410 + Math.sin(i / 2) * 260 + (i > 1 && i < 4 ? 1500 : 0)); });
    var signups = months.map(function (d, i) { return Math.round(380 + i * 22 + (i === 2 || i === 3 ? 520 : 0) + r() * 60); });
    var paid = signups.map(function (s, i) { return Math.round(s * (0.11 + (i === 3 ? 0.06 : 0) + r() * 0.02)); });
    var churned = months.map(function (d, i) { return Math.round(18 + r() * 14 + (i === 5 ? 30 : 0)); });
    var cur = mrr[11], prev = mrr[10];
    var figs = ui.figures([{ label: 'Monthly recurring revenue', value: CF.money(cur, { whole: true }), sub: (cur >= prev ? '+' : '') + Math.round((cur - prev) / prev * 1000) / 10 + '% vs October' }, { label: 'Annual run rate', value: CF.money(cur * 12, { whole: true }) }, { label: 'Paid conversion (30 days)', value: Math.round(paid[11] / signups[11] * 1000) / 10 + '%', sub: paid[11] + ' of ' + signups[11] + ' signups' }, { label: 'Monthly churn', value: Math.round(churned[11] / 1800 * 1000) / 10 + '%', sub: churned[11] + ' subscriptions' }]);
    var funnel = [['Signed up', signups[11]], ['Connected an account', Math.round(signups[11] * 0.68)], ['Reviewed items', Math.round(signups[11] * 0.41)], ['Downloaded a report', Math.round(signups[11] * 0.22)], ['Paid', paid[11]]];
    var cohorts = months.slice(6).map(function (d, i) { var row = [100]; for (var k = 1; k < 6 - i; k++) row.push(Math.round(100 * Math.pow(0.9 - (i % 2) * 0.03, k))); return { label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }), size: paid[6 + i], row: row }; });
    var cohortT = '<div class="overflow-x-auto"><table class="w-full text-[13px]" style="min-width:620px"><thead class="bg-wash text-[12px] text-mute"><tr><th class="text-left font-medium px-3 py-2 border-b border-line">Cohort</th><th class="text-right font-medium px-3 py-2 border-b border-line">Customers</th>' + [0, 1, 2, 3, 4, 5].map(function (k) { return '<th class="text-right font-medium px-3 py-2 border-b border-line">Month ' + k + '</th>'; }).join('') + '</tr></thead><tbody>' + cohorts.map(function (c) { return '<tr class="border-b border-line last:border-0"><td class="px-3 py-2 whitespace-nowrap text-slate-950">' + c.label + '</td><td class="px-3 py-2 text-right num">' + c.size + '</td>' + [0, 1, 2, 3, 4, 5].map(function (k) { var v = c.row[k]; return v == null ? '<td></td>' : '<td class="px-3 py-2 text-right num" style="background:rgba(42,120,214,' + (v / 100 * 0.55).toFixed(2) + ');color:' + (v > 70 ? '#fff' : 'rgb(var(--c-slate-950))') + '">' + v + '%</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    var movements = months.slice(6).map(function (d, i) { return { m: d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }), nw: paid[6 + i], up: Math.round(paid[6 + i] * 0.3), down: Math.round(paid[6 + i] * 0.08), churn: churned[6 + i] }; });
    var html = pageHead('Revenue & growth', 'Last 12 months · ' + CF.date(CF.NOW), ui.btn(CF.icon('download', 'w-4 h-4') + 'Export', { data: 'data-anexp' })) + figs +
      '<div class="mt-6 grid lg:grid-cols-2 gap-6">' + block('Monthly recurring revenue', '', '', '<div class="p-4"><div data-mrrchart></div></div>') + block('Signups and new paid customers', '', '', '<div class="p-4"><div data-signchart></div></div>') + '</div>' +
      '<div class="mt-6 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-6 items-start">' +
      block('Activation funnel', 'November signups', '', '<ul class="px-4 py-3 space-y-3">' + funnel.map(function (f) { return '<li><div class="flex justify-between text-[13px]"><span class="text-slate-700">' + f[0] + '</span><span class="num text-slate-950">' + CF.int(f[1]) + ' <span class="text-mute">· ' + Math.round(f[1] / funnel[0][1] * 100) + '%</span></span></div><div class="mt-1">' + hbar(f[1] / funnel[0][1] * 100, 'bg-[#2a78d6]') + '</div></li>'; }).join('') + '</ul>') +
      block('Plan movements', 'last 6 months', '', flush(ui.table({ dense: true, rowClick: false, rows: movements, columns: [{ label: 'Month', render: function (x) { return x.m; } }, { label: 'New', align: 'right', render: function (x) { return '+' + x.nw; } }, { label: 'Upgrades', align: 'right', render: function (x) { return '+' + x.up; } }, { label: 'Downgrades', align: 'right', render: function (x) { return '−' + x.down; } }, { label: 'Churned', align: 'right', render: function (x) { return '<span class="text-red-700">−' + x.churn + '</span>'; } }, { label: 'Net', align: 'right', render: function (x) { var n = x.nw + x.up - x.down - x.churn; return '<span class="font-medium text-slate-950">' + (n >= 0 ? '+' : '−') + Math.abs(n) + '</span>'; } }] }))) + '</div>' +
      '<div class="mt-6">' + block('Retention by signup cohort', 'share of paying customers still subscribed', '', cohortT) + '</div>';
    return {
      html: html,
      mount: function (app) {
        if (CF.chart) {
          CF.chart.line(app.querySelector('[data-mrrchart]'), { points: months.map(function (d, i) { return { x: d, y: mrr[i] }; }), label: 'Monthly recurring revenue', valueLabel: 'MRR', height: 220 });
          CF.chart.columns(app.querySelector('[data-signchart]'), { categories: months.map(function (d) { return d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }); }), categoryLabel: 'Month', label: 'Signups and new paid customers', series: [{ name: 'Signups', color: CF.chart.COLORS.series1, values: signups }, { name: 'New paid', color: CF.chart.COLORS.series2, values: paid }], height: 220 });
        }
        app.querySelector('[data-anexp]').addEventListener('click', function () { csv('growth-12-months.csv', [['Month', 'MRR', 'Signups', 'New paid', 'Churned']].concat(months.map(function (d, i) { return [d.toISOString().slice(0, 7), mrr[i], signups[i], paid[i], churned[i]]; }))); });
      }
    };
  }, OPTS('Revenue & growth'));

  var EM_STATUS = { DELIVERED: ['Delivered', 'good'], OPENED: ['Opened', 'info'], BOUNCED: ['Bounced', 'bad'], SPAM: ['Marked as spam', 'warn'] };
  CF.route('/admin/emails', function (p, q) {
    q = q || {}; var A = D(); var tab = q.tab === 'log' ? 'log' : 'templates';
    var body;
    if (tab === 'templates') body = ui.table({ minW: '860px', rows: A.templates, rowAttrs: function (t) { return 'data-tprow="' + t.id + '"'; }, columns: [
      { label: 'Template', render: function (t) { return two(esc(t.name), '<span class="font-mono">' + esc(t.id) + '</span>', 'font-medium text-slate-950'); } },
      { label: 'Subject', render: function (t) { return '<span class="block max-w-[340px] truncate text-slate-700">' + esc(t.subject) + '</span>'; } },
      { label: 'Sent (30 days)', align: 'right', render: function (t) { return CF.int(A.emailLog.filter(function (l) { return l.template === t.id; }).length * 37); } },
      { label: 'Updated', render: function (t) { return CF.date(t.updatedAt); } },
      { label: 'Status', render: function (t) { return t.active ? ui.status('Active', 'good') : ui.status('Off', 'muted'); } }, dotsCol('data-tp')] });
    else {
      var st = EM_STATUS[q.st] ? q.st : '', term = (q.q || '').toLowerCase();
      var list = A.emailLog.filter(function (l) { return (!st || l.status === st) && (!term || l.to.indexOf(term) >= 0); });
      body = '<div class="flex flex-wrap items-center gap-2 mb-3"><input data-eq class="cf-input w-full sm:w-64" style="height:36px" placeholder="Search recipient" value="' + esc(q.q || '') + '">' + chip('Status', st ? EM_STATUS[st][0] : 'All', 'data-emst', !!st) + '<span class="ml-auto text-[13px] text-mute">Bounce rate ' + Math.round(A.emailLog.filter(function (l) { return l.status === 'BOUNCED'; }).length / A.emailLog.length * 1000) / 10 + '% · spam ' + Math.round(A.emailLog.filter(function (l) { return l.status === 'SPAM'; }).length / A.emailLog.length * 1000) / 10 + '%</span></div>' +
        ui.table({ minW: '820px', rows: list, empty: 'No emails match.', columns: [
          { label: 'Sent', render: function (l) { return '<span class="whitespace-nowrap text-slate-700">' + CF.dateTime(l.at) + '</span>'; } },
          { label: 'Recipient', render: function (l) { return esc(l.to); } },
          { label: 'Template', render: function (l) { var t = A.templates.find(function (x) { return x.id === l.template; }); return esc(t ? t.name : l.template); } },
          { label: 'Status', render: function (l) { var s = EM_STATUS[l.status]; return ui.status(s[0], s[1]); } },
          { label: 'Message ID', render: function (l) { return '<span class="font-mono text-[12px] text-mute">' + l.providerId + '</span>'; } }, dotsCol('data-em')] });
    }
    return {
      html: pageHead('Emails', 'Transactional templates and delivery · sent through Postmark', '', tabs('/admin/emails', q, tab, [{ key: 'templates', label: 'Templates', count: A.templates.length }, { key: 'log', label: 'Delivery log' }])) + body,
      mount: function (app) {
        function editT(t) {
          CF.drawer({ eyebrow: 'Email template', title: esc(t.name), wide: true,
            body: '<form class="space-y-4">' + field('Subject', inp('subject', t.subject)) + field('Body', '<textarea name="body" rows="8" class="cf-input font-mono text-[13px]">' + esc(t.body) + '</textarea>', 'Variables in double braces are filled per user, for example {{first_name}}') + '<div><p class="cf-label">Preview</p><div data-prev class="border border-line rounded p-4 text-[13px] whitespace-pre-wrap bg-wash"></div></div></form>',
            footer: '<span class="mr-auto">' + ui.btn('Send test to me', { data: 'data-test' }) + '</span>' + ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save template', { kind: 'primary', data: 'data-ok' }),
            mount: function (box, close) {
              var f = box.querySelector('form');
              function prev() { var vars = { first_name: 'Priya', account_name: 'Binance', error: 'API key expired', count: '8', amount: '$6,927', year: '2026', plan: 'Standard', invoice_id: 'inv_5301', inviter: 'Alex Morgan', access: 'View & export' }; function fill(s) { return s.replace(/\{\{(\w+)\}\}/g, function (m, k) { return vars[k] || '[' + k + ']'; }); } box.querySelector('[data-prev]').innerHTML = '<strong>' + esc(fill(f.subject.value)) + '</strong>\n\n' + esc(fill(f.body.value)); }
              f.addEventListener('input', prev); prev();
              box.querySelector('[data-test]').addEventListener('click', function () { CF.toast('Test sent to ' + meEmail()); });
              box.querySelector('[data-ok]').addEventListener('click', function () { if (!f.subject.value.trim()) return; t.subject = f.subject.value.trim(); t.body = f.body.value; t.updatedAt = new Date().toISOString(); log('Edited email template', t.id); close(); CF.render(); CF.toast('Template saved'); });
            } });
        }
        function findT(id) { return A.templates.find(function (x) { return x.id === id; }); }
        app.querySelectorAll('tr[data-tprow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; editT(findT(tr.getAttribute('data-tprow'))); }); });
        app.querySelectorAll('[data-tp]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var t = findT(b.getAttribute('data-tp')); CF.menu(b, [{ label: 'Edit template', onClick: function () { editT(t); } }, { label: 'Send test to me', onClick: function () { CF.toast('Test sent to ' + meEmail()); } }, { label: t.active ? 'Turn off' : 'Turn on', danger: t.active, onClick: function () { t.active = !t.active; log(t.active ? 'Turned on email' : 'Turned off email', t.id); CF.render(); } }]); }); });
        var eq = app.querySelector('[data-eq]'); if (eq) eq.addEventListener('change', function () { goQ('/admin/emails', q, { q: eq.value.trim() || null }); });
        var es = app.querySelector('[data-emst]'); if (es) es.addEventListener('click', function () { CF.menu(es, [{ label: 'All', onClick: function () { goQ('/admin/emails', q, { st: null }); } }].concat(Object.keys(EM_STATUS).map(function (k) { return { label: EM_STATUS[k][0], onClick: function () { goQ('/admin/emails', q, { st: k }); } }; }))); });
        app.querySelectorAll('[data-em]').forEach(function (b) { b.addEventListener('click', function () { var l = A.emailLog.find(function (x) { return x.id === b.getAttribute('data-em'); }); CF.menu(b, [{ label: 'Resend', onClick: function () { A.emailLog.unshift({ id: 'em' + Date.now(), at: new Date().toISOString(), to: l.to, template: l.template, status: 'DELIVERED', providerId: 'pm_' + Date.now().toString(36) }); log('Resent email', l.to); CF.render(); CF.toast('Resent to ' + l.to); } }, { label: l.status === 'BOUNCED' ? 'Remove from bounce list' : 'View user', onClick: function () { var u = CF.db.users.find(function (x) { return x.email === l.to; }); if (l.status === 'BOUNCED') { l.status = 'DELIVERED'; CF.render(); CF.toast('Address can receive email again'); } else if (u) CF.go('/admin/users/' + u.id); } }]); }); });
      }
    };
  }, OPTS('Emails'));

  function segmentCount(sg) {
    return CF.db.users.filter(function (u) { if (sg.plan && u.plan !== sg.plan) return false; if (sg.minTx && (u.transactions || 0) < sg.minTx) return false; if (sg.inactiveDays && NOW - Date.parse(u.lastLogin || CF.NOW) < sg.inactiveDays * 86400000) return false; if (sg.failing && !(u.wallets > 6 || u.id === 'u1')) return false; return true; }).length * 137;
  }
  function segmentText(sg) { var o = []; if (sg.plan) o.push((CF.db.plans.find(function (x) { return x.id === sg.plan; }) || {}).name + ' plan'); if (sg.failing) o.push('a failing sync'); if (sg.minTx) o.push(sg.minTx + '+ transactions'); if (sg.inactiveDays) o.push('inactive ' + sg.inactiveDays + '+ days'); return o.length ? o.join(' · ') : 'All users'; }
  CF.route('/admin/messages', function () {
    var A = D();
    var tbl = ui.table({ minW: '900px', rows: A.campaigns, columns: [
      { label: 'Message', render: function (c) { return two(esc(c.name), c.channel === 'EMAIL' ? 'Email' : 'In-app banner', 'font-medium text-slate-950'); } },
      { label: 'Audience', render: function (c) { return two(CF.int(c.audience) + ' users', esc(segmentText(c.segment)), 'text-slate-700'); } },
      { label: 'Status', render: function (c) { return c.status === 'SENT' ? two(ui.status('Sent', 'good'), CF.date(c.sentAt)) : c.status === 'SCHEDULED' ? two(ui.status('Scheduled', 'info'), CF.dateTime(c.scheduledAt)) : ui.status('Draft', 'muted'); } },
      { label: 'Opened', align: 'right', render: function (c) { return c.status === 'SENT' ? c.opens + '%' : '<span class="text-mute">—</span>'; } },
      { label: 'Clicked', align: 'right', render: function (c) { return c.status === 'SENT' ? c.clicks + '%' : '<span class="text-mute">—</span>'; } }, dotsCol('data-cm')] });
    function composer(c) {
      var sg = (c && c.segment) || { plan: '', failing: false, minTx: 0, inactiveDays: 0 };
      CF.drawer({ eyebrow: 'Messages', title: c ? 'Edit message' : 'New message', wide: true,
        body: '<form class="space-y-4">' + field('Internal name', inp('name', c ? c.name : '')) + '<fieldset class="border border-line rounded p-3"><legend class="px-1 text-[12px] font-semibold uppercase tracking-wider text-mute">Audience</legend><div class="grid sm:grid-cols-2 gap-3">' + field('Plan', sel('plan', [{ value: '', label: 'Any plan' }].concat(CF.db.plans.map(function (x) { return { value: x.id, label: x.name }; })), sg.plan)) + field('Minimum transactions', inp('minTx', sg.minTx, 'type="number" min="0"')) + field('Inactive for at least (days)', inp('inactiveDays', sg.inactiveDays, 'type="number" min="0"')) + '<label class="flex items-center gap-2 text-[13px] self-end pb-2"><input type="checkbox" name="failing" class="accent-slate-900"' + (sg.failing ? ' checked' : '') + '>Has a failing sync</label></div><p data-aud class="mt-2 text-[13px] text-slate-950"></p></fieldset>' +
          field('Channel', sel('channel', [{ value: 'EMAIL', label: 'Email' }, { value: 'IN_APP', label: 'In-app banner' }], c ? c.channel : 'EMAIL')) + field('Subject or headline', inp('subject', c ? c.subject || '' : '')) + field('Message', '<textarea name="body" rows="5" class="cf-input">' + esc(c ? c.body || '' : '') + '</textarea>') + field('Send', sel('when', [{ value: 'now', label: 'Now' }, { value: 'later', label: 'Schedule for later' }], 'now')) + '<div data-whenrow class="hidden">' + field('Date and time', inp('at', ahead(1).slice(0, 16), 'type="datetime-local"')) + '</div>' + errP() + '</form>',
        footer: ui.btn('Save draft', { data: 'data-draft' }) + ui.btn('Send', { kind: 'primary', data: 'data-ok' }),
        mount: function (box, close) {
          var f = box.querySelector('form');
          function read() { var d = CF.formData(f); return { name: (d.name || '').trim(), channel: d.channel, subject: d.subject, body: d.body, when: d.when, at: d.at, segment: { plan: d.plan, minTx: Number(d.minTx) || 0, inactiveDays: Number(d.inactiveDays) || 0, failing: f.failing.checked } }; }
          function aud() { var x = read(); box.querySelector('[data-aud]').textContent = 'About ' + CF.int(segmentCount(x.segment)) + ' users · ' + segmentText(x.segment); box.querySelector('[data-whenrow]').classList.toggle('hidden', x.when !== 'later'); box.querySelector('[data-ok]').textContent = x.when === 'later' ? 'Schedule' : 'Send now'; }
          f.addEventListener('input', aud); f.addEventListener('change', aud); aud();
          function save(status) { var x = read(); if (!x.name) return fail(box, 'Enter a name.'); if (status !== 'DRAFT' && (!x.subject || !x.body)) return fail(box, 'Write a subject and a message.'); var o = c || { id: 'cm' + Date.now(), opens: 0, clicks: 0 }; o.name = x.name; o.channel = x.channel; o.subject = x.subject; o.body = x.body; o.segment = x.segment; o.audience = segmentCount(x.segment); o.status = status; if (status === 'SENT') o.sentAt = new Date().toISOString(); if (status === 'SCHEDULED') o.scheduledAt = new Date(x.at + ':00Z').toISOString(); if (!c) A.campaigns.unshift(o); log(status === 'DRAFT' ? 'Saved message draft' : status === 'SENT' ? 'Sent message' : 'Scheduled message', o.name + ' · ' + o.audience + ' users'); close(); CF.render(); CF.toast(status === 'DRAFT' ? 'Draft saved' : status === 'SENT' ? 'Sent to ' + CF.int(o.audience) + ' users' : 'Scheduled'); }
          box.querySelector('[data-draft]').addEventListener('click', function () { save('DRAFT'); });
          box.querySelector('[data-ok]').addEventListener('click', function () { var x = read(); if (x.when === 'later') { save('SCHEDULED'); return; } CF.confirm('Send to about ' + CF.int(segmentCount(x.segment)) + ' users?', 'This cannot be unsent.', 'Send now', function () { save('SENT'); }); });
        } });
    }
    return {
      html: pageHead('Messages', 'Email and in-app messages to groups of users', ui.btn(CF.icon('plus', 'w-4 h-4') + 'New message', { kind: 'primary', data: 'data-newcm' })) + tbl,
      mount: function (app) {
        app.querySelector('[data-newcm]').addEventListener('click', function () { composer(null); });
        app.querySelectorAll('[data-cm]').forEach(function (b) { b.addEventListener('click', function () { var c = A.campaigns.find(function (x) { return x.id === b.getAttribute('data-cm'); }); CF.menu(b, [{ label: 'Edit', disabled: c.status === 'SENT', onClick: function () { composer(c); } }, { label: 'Duplicate', onClick: function () { var n = JSON.parse(JSON.stringify(c)); n.id = 'cm' + Date.now(); n.name += ' (copy)'; n.status = 'DRAFT'; n.opens = n.clicks = 0; A.campaigns.unshift(n); CF.render(); } }, c.status === 'SCHEDULED' ? { label: 'Cancel schedule', danger: true, onClick: function () { c.status = 'DRAFT'; log('Cancelled scheduled message', c.name); CF.render(); } } : null].filter(Boolean)); }); });
      }
    };
  }, OPTS('Messages'));

  CF.route('/admin/firms', function (p, q) {
    q = q || {}; var A = D(); var tab = q.tab === 'referrals' ? 'referrals' : 'firms';
    var body;
    if (tab === 'firms') body = ui.table({ minW: '900px', rows: A.firms, columns: [
      { label: 'Firm', render: function (f) { return two(esc(f.name), esc(f.contact), 'font-medium text-slate-950'); } },
      { label: 'Seats', width: '170px', render: function (f) { return '<span class="flex items-center gap-2"><span class="w-16">' + hbar(f.seatsUsed / f.seats * 100, f.seatsUsed >= f.seats ? 'bg-amber-500' : 'bg-slate-500') + '</span><span class="num text-[12px]">' + f.seatsUsed + ' / ' + f.seats + '</span></span>'; } },
      { label: 'Clients', align: 'right', render: function (f) { return CF.int(f.clients); } },
      { label: 'Plan', render: function (f) { return esc(f.plan); } },
      { label: 'Partner tier', render: function (f) { return f.tier === '—' ? '<span class="text-mute">None</span>' : esc(f.tier); } },
      { label: 'Since', render: function (f) { return CF.date(f.since + 'T12:00:00Z'); } }, dotsCol('data-fm')] });
    else body = ui.table({ minW: '860px', rows: A.referrals, columns: [
      { label: 'Referred customer', render: function (r) { return two(esc(r.referred), (CF.db.plans.find(function (x) { return x.id === r.plan; }) || {}).name + ' plan'); } },
      { label: 'Referred by', render: function (r) { return esc(r.referrer); } },
      { label: 'Date', render: function (r) { return CF.date(r.at); } },
      { label: 'Reward', align: 'right', render: function (r) { return CF.money(r.reward); } },
      { label: 'Status', render: function (r) { return r.status === 'PAID' ? ui.status('Paid', 'good') : r.status === 'APPROVED' ? ui.status('Approved · next payout', 'info') : ui.status('Waiting 30 days', 'muted'); } }, dotsCol('data-rr')] }) + '<p class="mt-3 text-[13px] text-mute">Partners earn 20% of the first year. Rewards are approved after the 30-day refund window and paid on the 1st of each month.</p>';
    var owed = A.referrals.filter(function (r) { return r.status === 'APPROVED'; }).reduce(function (s, r) { return s + r.reward; }, 0);
    return {
      html: pageHead('Firms & partners', plural(A.firms.length, 'firm') + ' · ' + CF.int(A.firms.reduce(function (s, f) { return s + f.clients; }, 0)) + ' client workspaces · ' + CF.money(owed) + ' payouts due', tab === 'referrals' ? ui.btn('Pay approved rewards', { kind: 'primary', data: 'data-payout', disabled: !owed }) : ui.btn(CF.icon('plus', 'w-4 h-4') + 'Add firm', { kind: 'primary', data: 'data-addfirm' }), tabs('/admin/firms', q, tab, [{ key: 'firms', label: 'Firms', count: A.firms.length }, { key: 'referrals', label: 'Referrals', count: A.referrals.length }])) + body,
      mount: function (app) {
        function firmDrawer(f) { CF.drawer({ eyebrow: 'Firms', title: f ? 'Edit ' + esc(f.name) : 'Add firm', body: '<form class="space-y-4">' + field('Firm name', inp('name', f ? f.name : '')) + field('Main contact', inp('contact', f ? f.contact : '', 'type="email"')) + '<div class="grid sm:grid-cols-3 gap-3">' + field('Seats', inp('seats', f ? f.seats : 3, 'type="number" min="1"')) + field('Plan', sel('plan', ['Firm monthly', 'Firm annual'], f ? f.plan : 'Firm annual')) + field('Partner tier', sel('tier', ['—', 'Silver', 'Gold', 'Platinum'], f ? f.tier : '—')) + '</div>' + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box); if (!(d.name || '').trim()) return fail(box, 'Enter the firm name.'); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.contact || '')) return fail(box, 'Enter a valid email.'); var seats = Math.max(1, Number(d.seats) || 1); if (f && seats < f.seatsUsed) return fail(box, f.seatsUsed + ' seats are in use.'); if (f) { f.name = d.name.trim(); f.contact = d.contact; f.seats = seats; f.plan = d.plan; f.tier = d.tier; } else A.firms.unshift({ id: 'f' + Date.now(), name: d.name.trim(), contact: d.contact, seats: seats, seatsUsed: 0, clients: 0, plan: d.plan, tier: d.tier, since: CF.NOW.slice(0, 10) }); log(f ? 'Edited firm' : 'Added firm', d.name.trim()); close(); CF.render(); }); } }); }
        var af = app.querySelector('[data-addfirm]'); if (af) af.addEventListener('click', function () { firmDrawer(null); });
        app.querySelectorAll('[data-fm]').forEach(function (b) { b.addEventListener('click', function () { var f = A.firms.find(function (x) { return x.id === b.getAttribute('data-fm'); }); CF.menu(b, [{ label: 'Edit firm', onClick: function () { firmDrawer(f); } }, { label: 'Add 5 seats', onClick: function () { f.seats += 5; log('Added seats', f.name); CF.render(); CF.toast('Seats: ' + f.seats); } }, { label: 'Email contact', onClick: function () { CF.copy(f.contact); } }]); }); });
        app.querySelectorAll('[data-rr]').forEach(function (b) { b.addEventListener('click', function () { var r = A.referrals.find(function (x) { return x.id === b.getAttribute('data-rr'); }); CF.menu(b, [{ label: 'Approve reward', disabled: r.status !== 'PENDING', onClick: function () { r.status = 'APPROVED'; log('Approved referral reward', r.referred); CF.render(); } }, { label: 'Reject (refunded or fraud)', danger: true, disabled: r.status === 'PAID', onClick: function () { A.referrals = A.referrals.filter(function (x) { return x.id !== r.id; }); log('Rejected referral', r.referred); CF.render(); } }]); }); });
        var po = app.querySelector('[data-payout]'); if (po) po.addEventListener('click', function () { var due = A.referrals.filter(function (r) { return r.status === 'APPROVED'; }); CF.confirm('Pay ' + plural(due.length, 'reward') + '?', CF.money(due.reduce(function (s, r) { return s + r.reward; }, 0)) + ' is sent to partners through Paddle payouts.', 'Pay rewards', function () { due.forEach(function (r) { r.status = 'PAID'; }); log('Paid referral rewards', plural(due.length, 'reward')); CF.render(); CF.toast('Rewards paid'); }); });
      }
    };
  }, OPTS('Firms & partners'));

  var MAP_KEYS = [['date', 'Date'], ['type', 'Type'], ['asset', 'Asset'], ['amount', 'Amount'], ['price', 'Price'], ['fee', 'Fee']];
  CF.route('/admin/import-templates', function () {
    var A = D();
    var tbl = ui.table({ minW: '900px', rows: A.importTemplates, rowAttrs: function (t) { return 'data-itrow="' + t.id + '"'; }, columns: [
      { label: 'Exchange', render: function (t) { return two(esc(t.exchange), esc(t.name), 'font-medium text-slate-950'); } },
      { label: 'Version', render: function (t) { return t.version; } },
      { label: 'Columns', render: function (t) { return '<span class="block max-w-[300px] truncate text-[12px] text-slate-700">' + MAP_KEYS.filter(function (k) { return t.cols[k[0]]; }).map(function (k) { return k[1] + ' ← ' + esc(t.cols[k[0]]); }).join(' · ') + '</span>'; } },
      { label: 'Parse success', width: '170px', render: function (t) { return t.uses ? '<span class="flex items-center gap-2"><span class="w-16">' + hbar(t.success, t.success < 95 ? 'bg-amber-500' : 'bg-slate-500') + '</span><span class="num text-[12px]">' + t.success + '%</span></span>' : '<span class="text-mute">Not used yet</span>'; } },
      { label: 'Imports', align: 'right', render: function (t) { return CF.int(t.uses); } },
      { label: 'Status', render: function (t) { return t.status === 'LIVE' ? ui.status('Live', 'good') : ui.status('Draft', 'muted'); } }, dotsCol('data-it')] });
    function edit(t) {
      CF.drawer({ eyebrow: 'Import templates', title: t ? esc(t.exchange + ' · ' + t.name) : 'New template', wide: true,
        body: '<form class="space-y-4"><div class="grid sm:grid-cols-2 gap-3">' + field('Exchange', inp('exchange', t ? t.exchange : '')) + field('Template name', inp('name', t ? t.name : '')) + '</div><p class="text-[13px] font-semibold text-slate-950">Column in the exchange file</p><div class="grid sm:grid-cols-3 gap-3">' + MAP_KEYS.map(function (k) { return field(k[1], inp('c_' + k[0], t ? t.cols[k[0]] : '')); }).join('') + '</div>' +
          '<div class="border border-dashed border-slate-300 rounded p-4"><p class="text-[13px] font-medium text-slate-950">Test with a file</p><p class="text-[12px] text-mute">Upload a real export to check every mapped column is found.</p><input type="file" accept=".csv" data-tf class="mt-2 text-[13px]"><div data-tres class="mt-3"></div></div>' + errP() + '</form>',
        footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save as draft', { data: 'data-draft' }) + ui.btn('Publish', { kind: 'primary', data: 'data-ok' }),
        mount: function (box, close) {
          var f = box.querySelector('form');
          box.querySelector('[data-tf]').addEventListener('change', function (e) { var file = e.target.files[0]; if (!file) return; var rd = new FileReader(); rd.onload = function () { var head = (CF.tax.splitCsv ? CF.tax.splitCsv(String(rd.result).split(/\r?\n/)[0]) : String(rd.result).split('\n')[0].split(',')).map(function (h) { return h.trim(); }); var res = MAP_KEYS.map(function (k) { var want = f['c_' + k[0]].value.trim(); return [k[1], want, !want ? 'SKIP' : head.indexOf(want) >= 0 ? 'OK' : 'MISSING']; }); box.querySelector('[data-tres]').innerHTML = '<ul class="text-[13px] space-y-1">' + res.map(function (x) { return '<li>' + (x[2] === 'OK' ? ui.status('Found', 'good') : x[2] === 'MISSING' ? ui.status('Missing', 'bad') : ui.status('Not mapped', 'muted')) + ' <span class="text-slate-700">' + x[0] + (x[1] ? ' ← ' + esc(x[1]) : '') + '</span></li>'; }).join('') + '</ul><p class="mt-2 text-[12px] text-mute">File columns: ' + esc(head.join(', ')) + '</p>'; }; rd.readAsText(file); });
          function save(status) { var d = CF.formData(f); if (!(d.exchange || '').trim() || !(d.name || '').trim()) return fail(box, 'Enter the exchange and template name.'); if (!d.c_date || !d.c_asset || !d.c_amount) return fail(box, 'Date, Asset and Amount are required.'); var cols = {}; MAP_KEYS.forEach(function (k) { cols[k[0]] = (d['c_' + k[0]] || '').trim(); }); if (t) { t.exchange = d.exchange.trim(); t.name = d.name.trim(); t.cols = cols; if (status === 'LIVE' && t.status === 'LIVE') t.version = 'v' + (parseInt(t.version.slice(1), 10) + 1); t.status = status; t.updatedAt = new Date().toISOString(); } else A.importTemplates.unshift({ id: 'it' + Date.now(), exchange: d.exchange.trim(), name: d.name.trim(), version: 'v1', status: status, cols: cols, updatedAt: new Date().toISOString(), success: 0, uses: 0 }); log(status === 'LIVE' ? 'Published import template' : 'Saved import template draft', d.exchange.trim()); close(); CF.render(); CF.toast(status === 'LIVE' ? 'Published' : 'Draft saved'); }
          box.querySelector('[data-draft]').addEventListener('click', function () { save('DRAFT'); });
          box.querySelector('[data-ok]').addEventListener('click', function () { save('LIVE'); });
        } });
    }
    return {
      html: pageHead('Import templates', 'Column mappings for exchange CSV exports. Users get the right mapping automatically.', ui.btn(CF.icon('plus', 'w-4 h-4') + 'New template', { kind: 'primary', data: 'data-newit' })) + tbl,
      mount: function (app) {
        function find(id) { return A.importTemplates.find(function (x) { return x.id === id; }); }
        app.querySelector('[data-newit]').addEventListener('click', function () { edit(null); });
        app.querySelectorAll('tr[data-itrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; edit(find(tr.getAttribute('data-itrow'))); }); });
        app.querySelectorAll('[data-it]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var t = find(b.getAttribute('data-it')); CF.menu(b, [{ label: 'Edit and test', onClick: function () { edit(t); } }, { label: t.status === 'LIVE' ? 'Unpublish' : 'Publish', onClick: function () { t.status = t.status === 'LIVE' ? 'DRAFT' : 'LIVE'; log(t.status === 'LIVE' ? 'Published import template' : 'Unpublished import template', t.exchange); CF.render(); } }]); }); });
      }
    };
  }, OPTS('Import templates'));

  var JOB_ST = { OK: ['Succeeded', 'good'], RUNNING: ['Running', 'info'], FAILED: ['Failed', 'bad'], PAUSED: ['Paused', 'muted'] };
  CF.route('/admin/jobs', function () {
    var A = D();
    var tbl = ui.table({ minW: '900px', rows: A.jobs, rowAttrs: function (j) { return 'data-jbrow="' + j.id + '"'; }, columns: [
      { label: 'Job', render: function (j) { return two(esc(j.name), esc(j.schedule), 'font-medium text-slate-950'); } },
      { label: 'Last run', render: function (j) { return two(CF.ago(j.lastRun), j.duration ? 'took ' + (j.duration >= 60 ? Math.floor(j.duration / 60) + 'm ' + (j.duration % 60) + 's' : j.duration + 's') : '', 'text-slate-700'); } },
      { label: 'Next run', render: function (j) { return j.status === 'PAUSED' ? '<span class="text-mute">Paused</span>' : '<span class="whitespace-nowrap text-slate-700">' + CF.dateTime(j.nextRun) + '</span>'; } },
      { label: 'Status', render: function (j) { var s = JOB_ST[j.status]; return ui.status(s[0], s[1]); } }, dotsCol('data-jb')] });
    return {
      html: pageHead('Scheduled jobs', A.jobs.length + ' jobs · ' + A.jobs.filter(function (j) { return j.status === 'FAILED'; }).length + ' failed on last run', '') + tbl,
      mount: function (app) {
        function find(id) { return A.jobs.find(function (x) { return x.id === id; }); }
        function runNow(j) { j.status = 'RUNNING'; j.lastRun = new Date().toISOString(); log('Ran job now', j.name); CF.render(); CF.toast(j.name + ' started'); setTimeout(function () { j.status = 'OK'; j.history.unshift({ at: new Date().toISOString(), ok: true, duration: j.duration || 20 }); CF.save(); if (CF.path() === '/admin/jobs') CF.render(); CF.toast(j.name + ' finished'); }, 1800); }
        function hist(j) { CF.drawer({ eyebrow: 'Scheduled job', title: esc(j.name), subtitle: esc(j.schedule), body: ui.table({ dense: true, rowClick: false, rows: j.history, columns: [{ label: 'Run', render: function (h) { return CF.dateTime(h.at); } }, { label: 'Result', render: function (h) { return h.ok ? ui.status('Succeeded', 'good') : ui.status('Failed', 'bad'); } }, { label: 'Duration', align: 'right', render: function (h) { return h.duration + 's'; } }] }) + (j.status === 'FAILED' ? '<pre class="mt-4 whitespace-pre-wrap text-[12px] text-red-700 bg-wash border border-line rounded p-3">Error: lock timeout on tax_years (another recalculation was running)\n  at recalc.run (workers/recalc.js:88)</pre>' : ''), footer: ui.btn('Close', { data: 'data-close' }) + ui.btn('Run now', { kind: 'primary', data: 'data-run' }), mount: function (box, close) { box.querySelector('[data-run]').addEventListener('click', function () { close(); runNow(j); }); } }); }
        app.querySelectorAll('tr[data-jbrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; hist(find(tr.getAttribute('data-jbrow'))); }); });
        app.querySelectorAll('[data-jb]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var j = find(b.getAttribute('data-jb')); CF.menu(b, [{ label: 'Run now', disabled: j.status === 'RUNNING', onClick: function () { runNow(j); } }, { label: 'Run history', onClick: function () { hist(j); } }, { label: j.status === 'PAUSED' ? 'Resume' : 'Pause', disabled: j.status === 'RUNNING', onClick: function () { j.status = j.status === 'PAUSED' ? 'OK' : 'PAUSED'; log(j.status === 'PAUSED' ? 'Paused job' : 'Resumed job', j.name); CF.render(); } }]); }); });
      }
    };
  }, OPTS('Scheduled jobs'));

  var C_ST = { OPERATIONAL: ['Operational', 'good'], DEGRADED: ['Degraded', 'warn'], OUTAGE: ['Outage', 'bad'], MAINTENANCE: ['Maintenance', 'info'] };
  var I_ST = { INVESTIGATING: 'Investigating', IDENTIFIED: 'Identified', MONITORING: 'Monitoring', RESOLVED: 'Resolved' };
  CF.route('/admin/status', function () {
    var S = D().status;
    var open = S.incidents.filter(function (i) { return i.status !== 'RESOLVED'; });
    var comps = ui.table({ minW: '560px', rows: S.components, rowClick: false, columns: [{ label: 'Component', render: function (c) { return '<span class="font-medium text-slate-950">' + esc(c.name) + '</span>'; } }, { label: 'Status', render: function (c) { return '<select data-comp="' + c.id + '" class="cf-input" style="height:32px;width:auto">' + Object.keys(C_ST).map(function (k) { return '<option value="' + k + '"' + (c.status === k ? ' selected' : '') + '>' + C_ST[k][0] + '</option>'; }).join('') + '</select>'; } }] });
    var incT = ui.table({ minW: '760px', rows: S.incidents, rowAttrs: function (i) { return 'data-incrow="' + i.id + '"'; }, columns: [
      { label: 'Incident', render: function (i) { return two(esc(i.title), i.components.map(function (c) { return (S.components.find(function (x) { return x.id === c; }) || {}).name; }).join(', ')); } },
      { label: 'Impact', render: function (i) { return i.impact === 'MAJOR' ? ui.status('Major', 'bad') : ui.status('Minor', 'warn'); } },
      { label: 'Status', render: function (i) { return i.status === 'RESOLVED' ? ui.status('Resolved', 'good') : ui.status(I_ST[i.status], 'info'); } },
      { label: 'Started', render: function (i) { return CF.dateTime(i.startedAt); } }] });
    var mtT = ui.table({ minW: '640px', rows: S.maintenance, empty: 'No maintenance scheduled.', columns: [{ label: 'Maintenance', render: function (m) { return two(esc(m.title), esc(m.note)); } }, { label: 'When', render: function (m) { return two(CF.dateTime(m.start), 'until ' + CF.dateTime(m.end), 'text-slate-700'); } }, dotsCol('data-mt')] });
    return {
      html: pageHead('Status page', open.length ? plural(open.length, 'open incident') : 'All systems operational', ui.btn('View public page', { href: '#/status' }) + ui.btn('Schedule maintenance', { data: 'data-newmt' }) + ui.btn(CF.icon('plus', 'w-4 h-4') + 'New incident', { kind: 'primary', data: 'data-newinc' })) +
        '<div class="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-6 items-start">' + block('Components', 'shown on the public page', '', flush(comps)) + '<div class="space-y-6">' + block('Incidents', '', '', flush(incT)) + block('Scheduled maintenance', '', '', flush(mtT)) + '</div></div>',
      mount: function (app) {
        app.querySelectorAll('[data-comp]').forEach(function (s) { s.addEventListener('change', function () { var c = S.components.find(function (x) { return x.id === s.getAttribute('data-comp'); }); c.status = s.value; log('Changed component status', c.name + ' → ' + C_ST[c.status][0]); CF.render(); CF.toast(c.name + ': ' + C_ST[c.status][0]); }); });
        function incDrawer(i) {
          CF.drawer({ eyebrow: 'Status page', title: i ? esc(i.title) : 'New incident', wide: true,
            body: '<form class="space-y-4">' + (i ? '<ol class="border-l-2 border-line pl-4 space-y-3 mb-2">' + i.updates.slice().reverse().map(function (u) { return '<li><p class="text-[12px] text-mute">' + I_ST[u.status] + ' · ' + CF.dateTime(u.at) + '</p><p class="text-[13px] text-slate-950">' + esc(u.text) + '</p></li>'; }).join('') + '</ol>' : field('Title', inp('title', '')) + '<div class="grid sm:grid-cols-2 gap-3">' + field('Impact', sel('impact', [{ value: 'MINOR', label: 'Minor' }, { value: 'MAJOR', label: 'Major' }], 'MINOR')) + field('Component', sel('comp', S.components.map(function (c) { return { value: c.id, label: c.name }; }), 'sync')) + '</div>') +
              field(i ? 'Post an update' : 'First update', sel('status', Object.keys(I_ST).map(function (k) { return { value: k, label: I_ST[k] }; }), i ? (i.status === 'INVESTIGATING' ? 'IDENTIFIED' : i.status === 'IDENTIFIED' ? 'MONITORING' : 'RESOLVED') : 'INVESTIGATING')) + '<textarea name="text" rows="3" class="cf-input" placeholder="What users see on the status page"></textarea><label class="flex items-center gap-2 text-[13px]"><input type="checkbox" name="notify" checked class="accent-slate-900">Email subscribers</label>' + errP() + '</form>',
            footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn(i ? 'Post update' : 'Publish incident', { kind: 'primary', data: 'data-ok' }),
            mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box); if (!(d.text || '').trim()) return fail(box, 'Write the update users will see.'); if (!i) { if (!(d.title || '').trim()) return fail(box, 'Enter a title.'); i = { id: 'in' + Date.now(), title: d.title.trim(), impact: d.impact, components: [d.comp], startedAt: new Date().toISOString(), updates: [] }; S.incidents.unshift(i); var c = S.components.find(function (x) { return x.id === d.comp; }); if (c && c.status === 'OPERATIONAL') c.status = d.impact === 'MAJOR' ? 'OUTAGE' : 'DEGRADED'; } i.status = d.status; i.updates.push({ at: new Date().toISOString(), status: d.status, text: d.text.trim() }); if (d.status === 'RESOLVED') { i.resolvedAt = new Date().toISOString(); i.components.forEach(function (cid) { var c2 = S.components.find(function (x) { return x.id === cid; }); if (c2) c2.status = 'OPERATIONAL'; }); } log('Posted status update', i.title + ' · ' + I_ST[d.status]); close(); CF.render(); CF.toast('Published to the status page'); }); } });
        }
        app.querySelector('[data-newinc]').addEventListener('click', function () { incDrawer(null); });
        app.querySelectorAll('tr[data-incrow]').forEach(function (tr) { tr.addEventListener('click', function () { incDrawer(S.incidents.find(function (x) { return x.id === tr.getAttribute('data-incrow'); })); }); });
        app.querySelector('[data-newmt]').addEventListener('click', function () { CF.drawer({ eyebrow: 'Status page', title: 'Schedule maintenance', body: '<form class="space-y-4">' + field('Title', inp('title', '')) + '<div class="grid sm:grid-cols-2 gap-3">' + field('Starts', inp('start', ahead(7).slice(0, 16), 'type="datetime-local"')) + field('Ends', inp('end', new Date(NOW + 7 * 86400000 + 7200000).toISOString().slice(0, 16), 'type="datetime-local"')) + '</div>' + field('What users should expect', inp('note', '')) + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Schedule', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box); if (!(d.title || '').trim()) return fail(box, 'Enter a title.'); if (!d.start || !d.end || d.end <= d.start) return fail(box, 'The end must be after the start.'); S.maintenance.push({ id: 'mt' + Date.now(), title: d.title.trim(), start: new Date(d.start + ':00Z').toISOString(), end: new Date(d.end + ':00Z').toISOString(), components: ['api'], note: d.note || '' }); log('Scheduled maintenance', d.title.trim()); close(); CF.render(); }); } }); });
        app.querySelectorAll('[data-mt]').forEach(function (b) { b.addEventListener('click', function () { var m = S.maintenance.find(function (x) { return x.id === b.getAttribute('data-mt'); }); CF.menu(b, [{ label: 'Cancel maintenance', danger: true, onClick: function () { S.maintenance = S.maintenance.filter(function (x) { return x.id !== m.id; }); log('Cancelled maintenance', m.title); CF.render(); } }]); }); });
      }
    };
  }, OPTS('Status page'));

  CF.route('/status', function () {
    var S = D().status, open = S.incidents.filter(function (i) { return i.status !== 'RESOLVED'; }), worst = S.components.some(function (c) { return c.status === 'OUTAGE'; }) ? 'OUTAGE' : S.components.some(function (c) { return c.status !== 'OPERATIONAL'; }) ? 'DEGRADED' : 'OPERATIONAL';
    return '<section class="bg-white"><div class="max-w-3xl mx-auto px-5 py-14"><h1 class="font-head text-[30px] font-semibold text-slate-950 tracking-tight">CoinFetchr status</h1>' +
      '<div class="mt-6 rounded border px-4 py-3 text-[15px] font-medium ' + (worst === 'OPERATIONAL' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : worst === 'OUTAGE' ? 'border-red-200 bg-red-50 text-red-900' : 'border-amber-200 bg-amber-50 text-amber-900') + '">' + (worst === 'OPERATIONAL' ? 'All systems operational' : 'Some systems are affected') + '</div>' +
      (open.length ? '<div class="mt-8 space-y-4">' + open.map(function (i) { return '<div class="border border-line rounded p-4"><p class="text-[15px] font-semibold text-slate-950">' + esc(i.title) + '</p>' + i.updates.slice().reverse().map(function (u) { return '<p class="mt-2 text-[14px] text-slate-700"><strong>' + I_ST[u.status] + '</strong> · ' + esc(u.text) + ' <span class="text-mute text-[12px]">' + CF.dateTime(u.at) + '</span></p>'; }).join('') + '</div>'; }).join('') + '</div>' : '') +
      '<ul class="mt-8 border border-line rounded divide-y divide-line">' + S.components.map(function (c) { return '<li class="flex items-center justify-between px-4 py-3 text-[14px]"><span class="text-slate-950">' + esc(c.name) + '</span>' + ui.status(C_ST[c.status][0], C_ST[c.status][1]) + '</li>'; }).join('') + '</ul>' +
      (S.maintenance.length ? '<h2 class="mt-10 text-[16px] font-semibold text-slate-950">Scheduled maintenance</h2>' + S.maintenance.map(function (m) { return '<div class="mt-3 border border-line rounded p-4"><p class="font-medium text-slate-950">' + esc(m.title) + '</p><p class="text-[13px] text-mute">' + CF.dateTime(m.start) + ' – ' + CF.dateTime(m.end) + '</p><p class="mt-1 text-[14px] text-slate-700">' + esc(m.note) + '</p></div>'; }).join('') : '') +
      '<h2 class="mt-10 text-[16px] font-semibold text-slate-950">Past incidents</h2><ul class="mt-3 space-y-2 text-[14px]">' + S.incidents.filter(function (i) { return i.status === 'RESOLVED'; }).map(function (i) { return '<li class="flex justify-between gap-3 border-b border-line pb-2"><span class="text-slate-950">' + esc(i.title) + '</span><span class="text-mute">' + CF.date(i.startedAt) + '</span></li>'; }).join('') + '</ul></div></section>';
  }, { layout: 'public', group: 'Website', title: 'Status' });

  CF.route('/admin/risk', function (p, q) {
    q = q || {}; var R = D().risk; var tab = q.tab === 'blocklist' ? 'blocklist' : q.tab === 'rules' ? 'rules' : q.tab === 'sanctions' ? 'sanctions' : q.tab === 'signins' ? 'signins' : q.tab === 'keys' ? 'keys' : 'flagged';
    var body, action = '', ext3 = null;
    if (tab === 'flagged') body = ui.table({ minW: '820px', rows: R.flagged, empty: 'No flagged accounts.', columns: [
      { label: 'Account', render: function (f) { return '<span class="font-medium text-slate-950">' + esc(f.email) + '</span>'; } },
      { label: 'Signal', render: function (f) { return esc(f.signal); } },
      { label: 'Risk score', width: '170px', render: function (f) { return '<span class="flex items-center gap-2"><span class="w-16">' + hbar(f.score, f.score >= 80 ? 'bg-red-600' : f.score >= 60 ? 'bg-amber-500' : 'bg-slate-400') + '</span><span class="num">' + f.score + '</span></span>'; } },
      { label: 'Flagged', render: function (f) { return CF.ago(f.at); } },
      { label: 'Status', render: function (f) { return f.status === 'OPEN' ? ui.status('Needs review', 'warn') : f.status === 'SUSPENDED' ? ui.status('Suspended', 'bad') : ui.status('Cleared', 'good'); } }, dotsCol('data-rk')] });
    else if (tab === 'blocklist') { action = ui.btn(CF.icon('plus', 'w-4 h-4') + 'Add to blocklist', { kind: 'primary', data: 'data-newbl' }); body = ui.table({ minW: '760px', rows: R.blocklist, empty: 'Nothing blocked.', columns: [
      { label: 'Blocked', render: function (b) { return two('<span class="font-mono">' + esc(b.value) + '</span>', { EMAIL_DOMAIN: 'Email domain', IP: 'IP range', EMAIL: 'Email address' }[b.kind], 'text-slate-950'); } },
      { label: 'Reason', render: function (b) { return esc(b.reason); } },
      { label: 'Added', render: function (b) { return two(CF.date(b.at), esc(b.by), 'text-slate-700'); } }, dotsCol('data-bl')] }); }
    else if (tab === 'sanctions' && CF.adminSanctions) { ext3 = CF.adminSanctions(); body = ext3.html; }
    else if (tab === 'signins' && CF.adminSigninReports) { ext3 = CF.adminSigninReports(); body = ext3.html; }
    else if (tab === 'keys' && CF.adminRiskyKeys) { ext3 = CF.adminRiskyKeys(); body = ext3.html; }
    else body = '<div class="bg-white border border-line rounded divide-y divide-line">' + R.rules.map(function (r) { return '<div class="flex items-center justify-between gap-6 px-4 py-4"><span class="text-[14px] text-slate-950">' + esc(r.name) + '</span>' + toggle('rr', r.on, 'data-rrule="' + r.key + '"') + '</div>'; }).join('') + '</div>';
    return {
      html: pageHead('Risk & fraud', R.flagged.filter(function (f) { return f.status === 'OPEN'; }).length + ' accounts need review', action, tabs('/admin/risk', q, tab, [{ key: 'flagged', label: 'Flagged accounts', count: R.flagged.filter(function (f) { return f.status === 'OPEN'; }).length }, { key: 'blocklist', label: 'Blocklist', count: R.blocklist.length }, { key: 'rules', label: 'Rules' }, { key: 'sanctions', label: 'Sanctions screening', count: CF.admin3 ? CF.admin3().sanctions.hits.filter(function (h) { return h.status === 'OPEN'; }).length : 0 }, { key: 'signins', label: 'Sign-in reports', count: CF.admin4 ? CF.admin4().signinReports.filter(function (r) { return r.status === 'OPEN'; }).length : 0 }, { key: 'keys', label: 'Risky API keys', count: CF.admin4 ? CF.admin4().keys.filter(function (k) { return k.status === 'OPEN'; }).length : 0 }])) + body,
      mount: function (app) {
        if (ext3) ext3.mount(app);
        app.querySelectorAll('[data-rk]').forEach(function (b) { b.addEventListener('click', function () { var f = R.flagged.find(function (x) { return x.id === b.getAttribute('data-rk'); }); var u = CF.db.users.find(function (x) { return x.email === f.email; }); CF.menu(b, [{ label: 'View user', disabled: !u, onClick: function () { CF.go('/admin/users/' + u.id); } }, { label: 'Clear flag', disabled: f.status !== 'OPEN', onClick: function () { f.status = 'CLEARED'; log('Cleared risk flag', f.email); CF.render(); } }, '-', { label: 'Suspend account', danger: true, disabled: f.status === 'SUSPENDED', onClick: function () { CF.confirm('Suspend ' + esc(f.email) + '?', 'They cannot sign in and their syncs pause.', 'Suspend', function () { f.status = 'SUSPENDED'; if (u) u.enabled = false; log('Suspended for risk', f.email); CF.render(); }, true); } }, { label: 'Block email domain', danger: true, onClick: function () { var dom = f.email.split('@')[1]; R.blocklist.unshift({ id: 'bl' + Date.now(), kind: 'EMAIL_DOMAIN', value: dom, reason: f.signal, by: meEmail(), at: new Date().toISOString() }); log('Blocked domain', dom); CF.render(); CF.toast(dom + ' blocked'); } }]); }); });
        var nb = app.querySelector('[data-newbl]'); if (nb) nb.addEventListener('click', function () { CF.drawer({ eyebrow: 'Blocklist', title: 'Add to blocklist', body: '<form class="space-y-4">' + field('Type', sel('kind', [{ value: 'EMAIL_DOMAIN', label: 'Email domain' }, { value: 'EMAIL', label: 'Email address' }, { value: 'IP', label: 'IP address or range' }], 'EMAIL_DOMAIN')) + field('Value', inp('value', '', 'placeholder="example.com, name@example.com or 1.2.3.0/24"')) + field('Reason', inp('reason', '')) + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Block', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box), v = (d.value || '').trim().toLowerCase(); var ok = d.kind === 'IP' ? /^\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?$/.test(v) : d.kind === 'EMAIL' ? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) : /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v); if (!ok) return fail(box, 'That value does not look right for the type chosen.'); if (R.blocklist.some(function (x) { return x.value === v; })) return fail(box, 'Already blocked.'); R.blocklist.unshift({ id: 'bl' + Date.now(), kind: d.kind, value: v, reason: d.reason || 'Manual', by: meEmail(), at: new Date().toISOString() }); log('Added to blocklist', v); close(); CF.render(); }); } }); });
        app.querySelectorAll('[data-bl]').forEach(function (b) { b.addEventListener('click', function () { var x = R.blocklist.find(function (y) { return y.id === b.getAttribute('data-bl'); }); CF.menu(b, [{ label: 'Remove from blocklist', danger: true, onClick: function () { R.blocklist = R.blocklist.filter(function (y) { return y.id !== x.id; }); log('Removed from blocklist', x.value); CF.render(); } }]); }); });
        app.querySelectorAll('[data-rrule]').forEach(function (i) { i.addEventListener('change', function () { var r = R.rules.find(function (x) { return x.key === i.getAttribute('data-rrule'); }); r.on = i.checked; log((r.on ? 'Turned on' : 'Turned off') + ' risk rule', r.name); CF.toast(r.on ? 'Rule on' : 'Rule off'); }); });
      }
    };
  }, OPTS('Risk & fraud'));

  CF.route('/admin/content', function (p, q) {
    q = q || {}; var A = D(); var tab = q.tab === 'legal' ? 'legal' : 'help';
    var body, action;
    if (tab === 'help') { action = ui.btn(CF.icon('plus', 'w-4 h-4') + 'New article', { kind: 'primary', data: 'data-newar' }); body = ui.table({ minW: '820px', rows: A.articles, rowAttrs: function (a) { return 'data-arrow="' + a.id + '"'; }, columns: [
      { label: 'Article', render: function (a) { return two(esc(a.title), esc(a.category), 'font-medium text-slate-950'); } },
      { label: 'Views (30 days)', align: 'right', render: function (a) { return CF.int(a.views); } },
      { label: 'Updated', render: function (a) { return CF.date(a.updatedAt); } },
      { label: 'Status', render: function (a) { return a.status === 'PUBLISHED' ? ui.status('Published', 'good') : ui.status('Draft', 'muted'); } }, dotsCol('data-ar')] }); }
    else { action = ui.btn(CF.icon('plus', 'w-4 h-4') + 'New version', { kind: 'primary', data: 'data-newlg' }); body = ui.table({ minW: '820px', rows: A.legal, columns: [
      { label: 'Document', render: function (l) { return two(esc(l.doc), 'Version ' + esc(l.version), 'font-medium text-slate-950'); } },
      { label: 'Effective', render: function (l) { return CF.date(l.effective + 'T12:00:00Z'); } },
      { label: 'Accepted by users', width: '200px', render: function (l) { return l.status === 'DRAFT' ? '<span class="text-mute">—</span>' : '<span class="flex items-center gap-2"><span class="w-20">' + hbar(l.accepted) + '</span><span class="num text-[12px]">' + l.accepted + '%</span></span>'; } },
      { label: 'Re-acceptance', render: function (l) { return l.reaccept ? 'Required at next sign-in' : '<span class="text-mute">Not required</span>'; } },
      { label: 'Status', render: function (l) { return l.status === 'CURRENT' ? ui.status('Current', 'good') : l.status === 'DRAFT' ? ui.status('Draft', 'muted') : ui.status('Previous', 'muted'); } }, dotsCol('data-lg')] }); }
    return {
      html: pageHead('Content', 'Help center and legal documents', action, tabs('/admin/content', q, tab, [{ key: 'help', label: 'Help center', count: A.articles.length }, { key: 'legal', label: 'Legal documents', count: A.legal.length }])) + body,
      mount: function (app) {
        function ed(a) { CF.drawer({ eyebrow: 'Help center', title: a ? 'Edit article' : 'New article', wide: true, body: '<form class="space-y-4">' + field('Title', inp('title', a ? a.title : '')) + field('Category', sel('category', ['1099-DA', 'Accounts', 'Cost basis', 'DeFi', 'Accountants', 'Billing'], a ? a.category : 'Accounts')) + field('Body (Markdown)', '<textarea name="body" rows="10" class="cf-input font-mono text-[13px]">' + esc(a ? a.body : '') + '</textarea>') + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save draft', { data: 'data-draft' }) + ui.btn('Publish', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { function save(st) { var d = formOf(box); if (!(d.title || '').trim()) return fail(box, 'Enter a title.'); var x = a || { id: 'ar' + Date.now(), views: 0 }; x.title = d.title.trim(); x.category = d.category; x.body = d.body; x.status = st; x.updatedAt = new Date().toISOString(); if (!a) A.articles.unshift(x); log(st === 'PUBLISHED' ? 'Published article' : 'Saved article draft', x.title); close(); CF.render(); } box.querySelector('[data-draft]').addEventListener('click', function () { save('DRAFT'); }); box.querySelector('[data-ok]').addEventListener('click', function () { save('PUBLISHED'); }); } }); }
        var na = app.querySelector('[data-newar]'); if (na) na.addEventListener('click', function () { ed(null); });
        app.querySelectorAll('tr[data-arrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; ed(A.articles.find(function (x) { return x.id === tr.getAttribute('data-arrow'); })); }); });
        app.querySelectorAll('[data-ar]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var a = A.articles.find(function (x) { return x.id === b.getAttribute('data-ar'); }); CF.menu(b, [{ label: 'Edit', onClick: function () { ed(a); } }, { label: a.status === 'PUBLISHED' ? 'Unpublish' : 'Publish', onClick: function () { a.status = a.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED'; log(a.status === 'PUBLISHED' ? 'Published article' : 'Unpublished article', a.title); CF.render(); } }, '-', { label: 'Delete', danger: true, onClick: function () { CF.confirm('Delete this article?', esc(a.title), 'Delete', function () { A.articles = A.articles.filter(function (x) { return x.id !== a.id; }); log('Deleted article', a.title); CF.render(); }, true); } }]); }); });
        var nl = app.querySelector('[data-newlg]'); if (nl) nl.addEventListener('click', function () { CF.drawer({ eyebrow: 'Legal documents', title: 'New document version', body: '<form class="space-y-4">' + field('Document', sel('doc', ['Terms of service', 'Privacy policy', 'Data processing addendum (firms)'], 'Terms of service')) + '<div class="grid sm:grid-cols-2 gap-3">' + field('Version', inp('version', '')) + field('Effective', inp('effective', ahead(30).slice(0, 10), 'type="date"')) + '</div><label class="flex items-center gap-2 text-[13px]"><input type="checkbox" name="reaccept" checked class="accent-slate-900">Users must accept it at their next sign-in</label><p class="text-[12px] text-mute">Users are emailed about the change 30 days before it takes effect.</p>' + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save draft', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var f = box.querySelector('form'), d = CF.formData(f); if (!/^\d+(\.\d+)?$/.test(d.version || '')) return fail(box, 'Use a version like 3.1.'); A.legal.unshift({ id: 'lg' + Date.now(), doc: d.doc, version: d.version, effective: d.effective, status: 'DRAFT', accepted: 0, reaccept: f.reaccept.checked }); log('Drafted legal document', d.doc + ' ' + d.version); close(); CF.render(); }); } }); });
        app.querySelectorAll('[data-lg]').forEach(function (b) { b.addEventListener('click', function () { var l = A.legal.find(function (x) { return x.id === b.getAttribute('data-lg'); }); CF.menu(b, [{ label: 'Publish as current', disabled: l.status !== 'DRAFT', onClick: function () { CF.confirm('Publish ' + esc(l.doc) + ' ' + l.version + '?', 'It becomes the current version' + (l.reaccept ? ' and every user must accept it at their next sign-in' : '') + '.', 'Publish', function () { A.legal.forEach(function (x) { if (x.doc === l.doc && x.status === 'CURRENT') x.status = 'PREVIOUS'; }); l.status = 'CURRENT'; l.accepted = 0; log('Published legal document', l.doc + ' ' + l.version); CF.render(); }); } }, { label: 'Export acceptance list', disabled: l.status === 'DRAFT', onClick: function () { csv('acceptance-' + l.doc.replace(/\W+/g, '-') + '-' + l.version + '.csv', [['User', 'Accepted at']].concat(CF.db.users.slice(0, Math.round(CF.db.users.length * l.accepted / 100)).map(function (u) { return [u.email, l.effective]; }))); } }]); }); });
      }
    };
  }, OPTS('Content'));

  CF.route('/admin/logs', function (p, q) {
    q = q || {}; var A = D();
    var lv = ['ERROR', 'WARN', 'INFO'].indexOf(q.level) >= 0 ? q.level : '', svc = q.svc || '', term = (q.q || '').toLowerCase();
    var list = A.logs.filter(function (l) { return (!lv || l.level === lv) && (!svc || l.service === svc) && (!term || (l.message + ' ' + l.user + ' ' + l.requestId).toLowerCase().indexOf(term) >= 0); });
    var svcs = []; A.logs.forEach(function (l) { if (svcs.indexOf(l.service) < 0) svcs.push(l.service); });
    var bar = '<div class="flex flex-wrap items-center gap-2 mb-3"><div class="relative w-full sm:w-[300px]"><span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-mute">' + CF.icon('search', 'w-4 h-4') + '</span><input data-lq class="cf-input" style="padding-left:2rem;height:36px;font-size:13px" placeholder="Search message, user email or request ID" value="' + esc(q.q || '') + '"></div>' + chip('Level', lv ? lv.charAt(0) + lv.slice(1).toLowerCase() : 'All', 'data-llv', !!lv) + chip('Service', svc || 'All', 'data-lsv', !!svc) + ((lv || svc || term) ? '<a href="#/admin/logs" class="h-9 px-2 inline-flex items-center text-[13px] font-medium text-mute hover:text-slate-950">Clear</a>' : '') + '<span class="ml-auto text-[13px] text-mute">Last 24 hours · kept 30 days</span></div>';
    var LV = { ERROR: ['Error', 'bad'], WARN: ['Warning', 'warn'], INFO: ['Info', 'muted'] };
    var tbl = ui.table({ minW: '960px', rows: list, empty: 'No log entries match.', rowAttrs: function (l) { return 'data-lgrow="' + l.id + '"'; }, columns: [
      { label: 'Time', render: function (l) { return '<span class="whitespace-nowrap text-slate-700 num">' + CF.dateTime(l.at) + '</span>'; } },
      { label: 'Level', render: function (l) { return ui.status(LV[l.level][0], LV[l.level][1]); } },
      { label: 'Service', render: function (l) { return '<span class="font-mono text-[12px]">' + l.service + '</span>'; } },
      { label: 'Message', render: function (l) { return '<span class="block max-w-[380px] truncate text-slate-950" title="' + esc(l.message) + '">' + esc(l.message) + '</span>'; } },
      { label: 'User', render: function (l) { return '<span class="text-slate-700">' + esc(l.user) + '</span>'; } },
      { label: 'Status', align: 'right', render: function (l) { return '<span class="num ' + (l.status >= 400 ? 'text-red-700' : 'text-slate-700') + '">' + l.status + '</span>'; } }],
      footer: '<tr><td colspan="6" class="px-3 py-2 text-[13px]">' + plural(list.length, 'entry') .replace('entrys', 'entries') + '</td></tr>' });
    return {
      html: pageHead('Logs', 'Errors and requests per user, for support and debugging', ui.btn(CF.icon('download', 'w-4 h-4') + 'Export', { data: 'data-lexp' })) + bar + tbl,
      mount: function (app) {
        var li = app.querySelector('[data-lq]'); li.addEventListener('change', function () { goQ('/admin/logs', q, { q: li.value.trim() || null }); });
        app.querySelector('[data-llv]').addEventListener('click', function (e) { CF.menu(e.currentTarget, [{ label: 'All levels', onClick: function () { goQ('/admin/logs', q, { level: null }); } }].concat(['ERROR', 'WARN', 'INFO'].map(function (k) { return { label: LV[k][0], meta: CF.int(A.logs.filter(function (l) { return l.level === k; }).length), onClick: function () { goQ('/admin/logs', q, { level: k }); } }; }))); });
        app.querySelector('[data-lsv]').addEventListener('click', function (e) { CF.menu(e.currentTarget, [{ label: 'All services', onClick: function () { goQ('/admin/logs', q, { svc: null }); } }].concat(svcs.map(function (k) { return { label: k, onClick: function () { goQ('/admin/logs', q, { svc: k }); } }; }))); });
        app.querySelector('[data-lexp]').addEventListener('click', function () { csv('logs.csv', [['Time', 'Level', 'Service', 'Message', 'User', 'Status', 'Duration ms', 'Request ID']].concat(list.map(function (l) { return [l.at, l.level, l.service, l.message, l.user, l.status, l.duration, l.requestId]; }))); });
        app.querySelectorAll('tr[data-lgrow]').forEach(function (tr) { tr.addEventListener('click', function () { var l = A.logs.find(function (x) { return x.id === tr.getAttribute('data-lgrow'); }); var u = CF.db.users.find(function (x) { return x.email === l.user; }); CF.drawer({ eyebrow: l.service + ' · ' + l.level, title: esc(l.message), wide: true, body: ui.kv([['Time', CF.dateTime(l.at)], ['Request ID', '<span class="font-mono text-[12px]">' + l.requestId + '</span>'], ['Path', '<span class="font-mono text-[12px]">' + l.path + '</span>'], ['HTTP status', String(l.status)], ['Duration', l.duration + ' ms'], ['User', u ? '<a href="#/admin/users/' + u.id + '" data-close class="underline underline-offset-2">' + esc(l.user) + '</a>' : esc(l.user)]]) + (l.level !== 'INFO' ? '<pre class="mt-5 whitespace-pre-wrap text-[12px] text-slate-800 bg-wash border border-line rounded p-3">' + esc(l.message) + '\n  at ' + l.service + '/handler.js:' + (40 + l.status % 60) + '\n  at processQueue (lib/queue.js:112)\n  requestId=' + l.requestId + '</pre>' : ''), footer: ui.btn('Copy request ID', { data: 'data-cp' }) + ui.btn('Close', { kind: 'primary', data: 'data-close' }), mount: function (box) { box.querySelector('[data-cp]').addEventListener('click', function () { CF.copy(l.requestId); }); } }); }); });
      }
    };
  }, OPTS('Logs'));

  CF.adminStaffSecurity = function () {
    var S = D().staffSec;
    function row(key, title, desc, on, extra) { return '<div class="flex items-start justify-between gap-6 px-4 py-4"><div class="min-w-0"><p class="text-[14px] font-medium text-slate-950">' + title + '</p><p class="mt-0.5 text-[13px] text-mute">' + desc + '</p>' + (extra || '') + '</div>' + (key ? toggle(key, on, 'data-ss="' + key + '"') : '') + '</div>'; }
    var html = block('Sign-in', '', '', '<div class="divide-y divide-line">' +
      row('require2fa', 'Require two-step verification for staff', 'Staff without it cannot open the admin area.', S.require2fa) +
      row('sso', 'Single sign-on', 'Staff sign in with ' + esc(S.ssoProvider) + ' accounts on ' + esc(S.ssoDomain) + '. Passwords are turned off for staff.', S.sso) +
      row(null, 'Session timeout', 'Staff are signed out after this much inactivity.', false, '<div class="mt-2 w-48">' + ui.select('timeout', ['1 hour', '4 hours', '8 hours', '24 hours'].map(function (x) { return { value: x, label: x }; }), S.sessionTimeout, 'data-sst') + '</div>') + '</div>') +
      '<div class="mt-6">' + block('IP allowlist', S.allowlistOn ? 'on · only these addresses can open the admin area' : 'off', '<span class="flex items-center gap-3">' + toggle('allow', S.allowlistOn, 'data-ss="allowlistOn"') + ui.btn('Add range', { size: 'sm', data: 'data-addip' }) + '</span>', flush(ui.table({ dense: true, rowClick: false, rows: S.ipAllowlist, empty: 'No ranges.', columns: [{ label: 'Range', render: function (i) { return '<span class="font-mono">' + esc(i.cidr) + '</span>'; } }, { label: 'Label', render: function (i) { return esc(i.label); } }, dotsCol('data-ipx')] }))) + '</div>' +
      '<div class="mt-6">' + block('Approvals', 'a second admin must approve', '<a href="#/admin/approvals" class="text-[13px] font-medium text-slate-700 hover:text-slate-950">Open queue</a>', '<div class="divide-y divide-line">' +
        row(null, 'Refunds above', 'Refunds up to this amount go through immediately.', false, '<div class="mt-2 w-40"><input data-refover type="number" min="0" class="cf-input num" value="' + S.approvals.refundOver + '"></div>') +
        row('roleChanges', 'Staff role changes', 'Changing a staff member\'s role needs approval.', S.approvals.roleChanges) +
        row('priceChanges', 'Plan price changes', 'Changing a plan price needs approval.', S.approvals.priceChanges) + '</div>') + '</div>';
    return { html: html, mount: function (app) {
      app.querySelectorAll('[data-ss]').forEach(function (i) { i.addEventListener('change', function () { var k = i.getAttribute('data-ss'); if (k === 'roleChanges' || k === 'priceChanges') S.approvals[k] = i.checked; else S[k] = i.checked; if (k === 'allowlistOn' && i.checked && !S.ipAllowlist.length) { i.checked = false; S[k] = false; CF.toast('Add a range first', 'warn'); return; } log((i.checked ? 'Turned on ' : 'Turned off ') + k, 'Staff security'); CF.render(); CF.toast('Saved'); }); });
      var st = app.querySelector('[data-sst]'); if (st) st.addEventListener('change', function () { S.sessionTimeout = st.value; log('Changed staff session timeout', st.value); CF.toast('Saved'); });
      var ro = app.querySelector('[data-refover]'); if (ro) ro.addEventListener('change', function () { S.approvals.refundOver = Math.max(0, Number(ro.value) || 0); log('Changed refund approval threshold', CF.money(S.approvals.refundOver)); CF.toast('Saved'); });
      var ai = app.querySelector('[data-addip]'); if (ai) ai.addEventListener('click', function () { CF.drawer({ eyebrow: 'IP allowlist', title: 'Add range', body: '<form class="space-y-4">' + field('IP or CIDR range', inp('cidr', '', 'placeholder="203.0.113.0/24"')) + field('Label', inp('label', '')) + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Add', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box); if (!/^\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?$/.test((d.cidr || '').trim())) return fail(box, 'Enter an IPv4 address or CIDR range.'); S.ipAllowlist.push({ id: 'ip' + Date.now(), cidr: d.cidr.trim(), label: d.label || '' }); log('Added IP range', d.cidr.trim()); close(); CF.render(); }); } }); });
      app.querySelectorAll('[data-ipx]').forEach(function (b) { b.addEventListener('click', function () { var x = S.ipAllowlist.find(function (y) { return y.id === b.getAttribute('data-ipx'); }); CF.menu(b, [{ label: 'Remove', danger: true, onClick: function () { if (S.allowlistOn && S.ipAllowlist.length === 1) { CF.toast('Turn off the allowlist before removing the last range', 'warn'); return; } S.ipAllowlist = S.ipAllowlist.filter(function (y) { return y.id !== x.id; }); log('Removed IP range', x.cidr); CF.render(); } }]); }); });
    } };
  };

  CF.adminAlerts = function () {
    var S = D().alerts;
    function intg(name, conn, detail, key) { return '<div class="flex items-center justify-between gap-4 px-4 py-4"><div><p class="text-[14px] font-medium text-slate-950">' + name + '</p><p class="text-[13px] text-mute">' + detail + '</p></div>' + (conn ? '<span class="flex items-center gap-3">' + ui.status('Connected', 'good') + ui.btn('Disconnect', { size: 'sm', data: 'data-disc="' + key + '"' }) + '</span>' : ui.btn('Connect', { size: 'sm', kind: 'primary', data: 'data-conn="' + key + '"' })) + '</div>'; }
    var html = block('Destinations', '', '', '<div class="divide-y divide-line">' + intg('Slack', S.slack.connected, S.slack.connected ? 'Posting to ' + esc(S.slack.channel) : 'Post alerts to a channel', 'slack') + intg('PagerDuty', S.pagerduty.connected, S.pagerduty.connected ? 'Pages the on-call engineer' : 'Page the on-call engineer for critical alerts', 'pagerduty') + '</div>') +
      '<div class="mt-6">' + block('Alert rules', '', '', flush(ui.table({ rowClick: false, rows: S.rules, columns: [{ label: 'When', render: function (r) { return '<span class="font-medium text-slate-950">' + esc(r.event) + '</span>'; } }, { label: 'Send to', render: function (r) { return esc(r.route); } }, { label: 'Severity', render: function (r) { return r.severity === 'Critical' ? ui.status('Critical', 'bad') : r.severity === 'High' ? ui.status('High', 'warn') : ui.status('Normal', 'muted'); } }, { label: 'On', align: 'right', render: function (r) { return toggle('ar', r.on, 'data-arule="' + r.id + '"'); } }] }))) + '</div>' +
      '<div class="mt-6">' + block('On-call rota', '', ui.btn('Send test page', { size: 'sm', data: 'data-testpage' }), flush(ui.table({ dense: true, rowClick: false, rows: S.oncall, columns: [{ label: 'Week', render: function (o) { return o.week; } }, { label: 'Primary', render: function (o) { return '<span class="font-medium text-slate-950">' + esc(o.primary) + '</span>'; } }, { label: 'Secondary', render: function (o) { return esc(o.secondary); } }] }))) + '</div>';
    return { html: html, mount: function (app) {
      app.querySelectorAll('[data-conn]').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-conn'); CF.drawer({ eyebrow: 'Alerts', title: 'Connect ' + (k === 'slack' ? 'Slack' : 'PagerDuty'), body: '<form class="space-y-4">' + (k === 'slack' ? field('Channel', inp('v', '#ops-alerts')) : field('Integration key', inp('v', '', 'placeholder="32-character key"'))) + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Connect', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var v = (formOf(box).v || '').trim(); if (k === 'slack' && !/^#[\w-]+$/.test(v)) return fail(box, 'Use a channel name like #ops-alerts.'); if (k === 'pagerduty' && v.length < 20) return fail(box, 'Paste the integration key from PagerDuty.'); S[k].connected = true; if (k === 'slack') S.slack.channel = v; else S.pagerduty.key = v; log('Connected ' + k, 'Alerts'); close(); CF.render(); }); } }); }); });
      app.querySelectorAll('[data-disc]').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-disc'); CF.confirm('Disconnect?', 'Alerts routed here stop.', 'Disconnect', function () { S[k].connected = false; log('Disconnected ' + k, 'Alerts'); CF.render(); }, true); }); });
      app.querySelectorAll('[data-arule]').forEach(function (i) { i.addEventListener('change', function () { var r = S.rules.find(function (x) { return x.id === i.getAttribute('data-arule'); }); r.on = i.checked; log((r.on ? 'Turned on' : 'Turned off') + ' alert', r.event); CF.toast('Saved'); }); });
      var tp = app.querySelector('[data-testpage]'); if (tp) tp.addEventListener('click', function () { CF.toast(S.pagerduty.connected ? 'Test page sent to ' + S.oncall[0].primary : 'Connect PagerDuty first', S.pagerduty.connected ? null : 'warn'); });
    } };
  };

  CF.adminFormVersions = function () {
    var A = D();
    var html = '<div class="mt-8 grid lg:grid-cols-2 gap-6 items-start">' +
      block('Form versions', 'IRS revisions used for each tax year', '', flush(ui.table({ dense: true, rowClick: false, rows: A.forms, columns: [{ label: 'Form', render: function (f) { return two(esc(f.form), f.note ? esc(f.note) : ''); } }, { label: 'Revision', render: function (f) { return f.revision; } }, { label: 'Tax years', render: function (f) { return f.years; } }, { label: 'Status', render: function (f) { return f.status === 'In use' ? ui.status('In use', 'good') : ui.status('Archived', 'muted'); } }] }))) +
      block('Tax rule changelog', '', ui.btn('Add change', { size: 'sm', data: 'data-addcl' }), '<ul class="divide-y divide-line">' + A.changelog.map(function (c) { return '<li class="px-4 py-3"><p class="text-[12px] text-mute">' + CF.date(c.date + 'T12:00:00Z') + ' · tax years ' + esc(c.years) + '</p><p class="text-[13px] font-medium text-slate-950">' + esc(c.title) + '</p><p class="text-[13px] text-slate-700">' + esc(c.detail) + '</p></li>'; }).join('') + '</ul>') + '</div>';
    return { html: html, mount: function (app) { var b = app.querySelector('[data-addcl]'); if (b) b.addEventListener('click', function () { CF.drawer({ eyebrow: 'Tax rules', title: 'Add rule change', body: '<form class="space-y-4"><div class="grid sm:grid-cols-2 gap-3">' + field('Effective date', inp('date', CF.NOW.slice(0, 10), 'type="date"')) + field('Tax years', inp('years', '2027')) + '</div>' + field('Title', inp('title', '')) + field('What changed', '<textarea name="detail" rows="3" class="cf-input"></textarea>') + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Add', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box); if (!(d.title || '').trim()) return fail(box, 'Enter a title.'); A.changelog.unshift({ id: 'cl' + Date.now(), date: d.date, title: d.title.trim(), detail: d.detail || '', years: d.years }); log('Added tax rule change', d.title.trim()); close(); CF.render(); }); } }); }); } };
  };

  CF.adminUserExtras = {
    html: function (u) {
      var A = D(), r = rs(u.id.charCodeAt(1) * 97 + 5);
      var subs = CF.adminData ? CF.adminData().subs.filter(function (s) { return s.email === u.email; }) : [];
      var invoices = []; subs.forEach(function (s) { s.invoices.forEach(function (v) { invoices.push({ id: v.id, date: v.date, amount: v.amount, status: v.status }); }); });
      var tickets = CF.adminData ? CF.adminData().tickets.filter(function (t) { return t.email === u.email; }) : [];
      var isMe = u.id === CF.db.currentUserId;
      var accs = isMe ? CF.db.accounts.map(function (a) { return { name: a.name, status: a.status, last: a.lastSync }; }) : ['Coinbase', 'Kraken', 'MetaMask', 'Ledger — Bitcoin', 'Binance', 'Phantom', 'Bybit', 'Arbitrum wallet', 'Polygon wallet'].slice(0, Math.max(1, Math.min(9, u.wallets || 1))).map(function (n, i) { return { name: n, status: i === 1 && u.wallets > 4 ? 'ERROR' : 'OK', last: iso(r() * 2) }; });
      var logins = [0, 1, 2, 3, 4].map(function (i) { return { at: iso(i * 1.7 + r()), ip: '198.51.100.' + Math.floor(r() * 250), where: ['San Francisco, US', 'Austin, US', 'Paris, FR', 'Toronto, CA'][Math.floor(r() * 4)], device: ['Chrome on Windows', 'Safari on iPhone', 'Firefox on macOS'][Math.floor(r() * 3)], ok: !(i === 2 && r() > 0.5) }; });
      var notes = A.userNotes[u.id] || [], tags = A.userTags[u.id] || [];
      function sec(t, meta, inner, action) { return '<div class="mt-8">' + block(t, meta, action || '', inner) + '</div>'; }
      var badges3 = CF.adminUserMoreBadges ? CF.adminUserMoreBadges(u) : '';
      return (badges3 ? '<div class="mt-6 flex flex-wrap gap-2">' + badges3 + '</div>' : '') + '<div class="mt-8 flex flex-wrap items-center gap-2"><span class="text-[13px] text-mute mr-1">Tags</span>' + (tags.length ? tags.map(function (t) { return '<span class="inline-flex items-center gap-1 border border-line rounded px-2 py-0.5 text-[12px] text-slate-950">' + esc(t) + '<button type="button" data-rmtag="' + esc(t) + '" class="text-mute hover:text-red-700" aria-label="Remove">×</button></span>'; }).join('') : '<span class="text-[13px] text-mute">None</span>') + '<button type="button" data-addtag class="text-[13px] font-medium text-slate-700 hover:text-slate-950 ml-1">Add tag</button>' + (A.unverified[u.id] ? '<span class="ml-3">' + ui.status('Email not verified', 'warn') + '</span>' : '') + '</div>' +
        sec('Security & support actions', '', '<div class="flex flex-wrap gap-2 p-4">' + ['Send password reset', 'Resend verification email', 'Reset two-step verification', 'Sign out everywhere', 'Change email', 'Recalculate tax years', 'Export user data'].map(function (x, i) { return ui.btn(x, { size: 'sm', data: 'data-uact="' + i + '"' }); }).join('') + (CF.adminUserMoreButtons ? CF.adminUserMoreButtons().map(function (x, i) { return ui.btn(x, { size: 'sm', data: 'data-uact3="' + i + '"' }); }).join('') : '') + '</div>') +
        '<div class="grid lg:grid-cols-2 gap-6">' + sec('Accounts', plural(accs.length, 'account'), flush(ui.table({ dense: true, rowClick: false, rows: accs, columns: [{ label: 'Account', render: function (a) { return esc(a.name); } }, { label: 'Sync', render: function (a) { return a.status === 'ERROR' ? ui.status('Failing', 'bad') : a.status === 'SYNCING' ? ui.status('Syncing', 'info') : ui.status('Up to date', 'good'); } }, { label: 'Last sync', render: function (a) { return CF.ago(a.last); } }] }))) +
        sec('Invoices', subs.length ? (CF.db.plans.find(function (x) { return x.id === subs[0].plan; }) || {}).name + ' · ' + subs[0].status.toLowerCase().replace('_', ' ') : 'No subscription', flush(ui.table({ dense: true, rowClick: false, rows: invoices, empty: 'No invoices.', columns: [{ label: 'Invoice', render: function (v) { return '<span class="font-mono text-[12px]">' + v.id + '</span>'; } }, { label: 'Date', render: function (v) { return CF.date(v.date); } }, { label: 'Amount', align: 'right', render: function (v) { return CF.money(v.amount); } }, { label: 'Status', render: function (v) { return v.status === 'PAID' ? ui.status('Paid', 'good') : v.status === 'REFUNDED' ? ui.status('Refunded', 'muted') : ui.status('Failed', 'bad'); } }] })), subs.length ? '<a href="#/admin/subscriptions" class="text-[13px] font-medium text-slate-700 hover:text-slate-950">Subscriptions</a>' : '') + '</div>' +
        '<div class="grid lg:grid-cols-2 gap-6">' + sec('Sign-in history', 'last 5', flush(ui.table({ dense: true, rowClick: false, rows: logins, columns: [{ label: 'When', render: function (l) { return two(CF.dateTime(l.at), esc(l.device)); } }, { label: 'Where', render: function (l) { return two(esc(l.where), '<span class="font-mono">' + l.ip + '</span>'); } }, { label: 'Result', render: function (l) { return l.ok ? ui.status('Signed in', 'good') : ui.status('Wrong password', 'bad'); } }] }))) +
        sec('Support tickets', plural(tickets.length, 'ticket'), '<ul class="divide-y divide-line">' + (tickets.length ? tickets.map(function (t) { return '<li><a href="#/admin/support?status=all&t=' + t.id + '" class="block px-4 py-2.5 hover:bg-wash"><span class="block text-[13px] text-slate-950">' + esc(t.subject) + '</span><span class="block text-[12px] text-mute">' + t.id + ' · ' + t.status.toLowerCase() + ' · ' + CF.ago(t.updatedAt) + '</span></a></li>'; }).join('') : '<li class="px-4 py-3 text-[13px] text-mute">No tickets.</li>') + '</ul>') + '</div>' +
        sec('Internal notes', 'staff only', '<ul class="divide-y divide-line">' + notes.map(function (n) { return '<li class="px-4 py-2.5"><p class="text-[12px] text-mute">' + esc(n.by) + ' · ' + CF.ago(n.at) + '</p><p class="text-[13px] text-slate-950 whitespace-pre-wrap">' + esc(n.text) + '</p></li>'; }).join('') + '</ul><div class="flex gap-2 p-3 border-t border-line"><textarea data-unote rows="1" class="cf-input" placeholder="Add a note for other staff"></textarea>' + ui.btn('Add note', { size: 'sm', data: 'data-addnote', cls: 'shrink-0 self-start h-[34px]' }) + '</div>');
    },
    mount: function (app, u) {
      var A = D();
      var acts = [
        function () { log('Sent password reset', u.email); CF.toast('Password reset link sent to ' + u.email); },
        function () { delete A.unverified[u.id]; log('Resent verification email', u.email); CF.render(); CF.toast('Verification email sent'); },
        function () { CF.confirm('Reset two-step verification?', esc(u.email) + ' signs in with their password only and is asked to set it up again. Only do this after verifying their identity.', 'Reset', function () { log('Reset two-step verification', u.email); CF.toast('Two-step verification reset'); }, true); },
        function () { CF.confirm('Sign out everywhere?', 'All sessions for ' + esc(u.email) + ' end now.', 'Sign out', function () { log('Signed user out everywhere', u.email); CF.toast('All sessions ended'); }); },
        function () { CF.drawer({ eyebrow: esc(u.email), title: 'Change email', body: '<form class="space-y-4">' + field('New email', inp('email', '', 'type="email"')) + field('Reason', inp('reason', '', 'placeholder="e.g. Verified by phone, ticket T-1042"')) + '<p class="text-[12px] text-mute">Both addresses are notified. The user confirms from the new address.</p>' + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Send confirmation', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = formOf(box); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '')) return fail(box, 'Enter a valid email.'); if (!(d.reason || '').trim()) return fail(box, 'Add a reason for the audit log.'); log('Requested email change', u.email + ' → ' + d.email + ' · ' + d.reason); close(); CF.toast('Confirmation sent to ' + d.email); }); } }); },
        function () { log('Recalculated tax years', u.email); CF.toast('Recalculation queued for ' + u.email); },
        function () { csv('user-' + u.id + '.csv', [['Field', 'Value'], ['Name', u.firstName + ' ' + u.lastName], ['Email', u.email], ['Plan', u.plan], ['Role', u.role], ['Created', u.createdAt], ['Last sign-in', u.lastLogin], ['Transactions', u.transactions], ['Accounts', u.wallets]]); log('Exported user data', u.email); }
      ];
      app.querySelectorAll('[data-uact]').forEach(function (b) { b.addEventListener('click', function () { acts[Number(b.getAttribute('data-uact'))](); }); });
      app.querySelectorAll('[data-uact3]').forEach(function (b) { b.addEventListener('click', function () { CF.adminUserMoreAction(Number(b.getAttribute('data-uact3')), u); }); });
      var at = app.querySelector('[data-addtag]'); if (at) at.addEventListener('click', function () { CF.popover(at, '<div class="p-3 w-60"><input data-tv class="cf-input" placeholder="e.g. VIP" style="height:34px"><div class="mt-2 flex justify-end">' + ui.btn('Add', { size: 'sm', kind: 'primary', data: 'data-tok' }) + '</div></div>', function (el, close) { var i = el.querySelector('[data-tv]'); i.focus(); function go() { var v = i.value.trim(); if (!v) return; (A.userTags[u.id] = A.userTags[u.id] || []).indexOf(v) < 0 && A.userTags[u.id].push(v); log('Tagged user', u.email + ' · ' + v); close(); CF.render(); } el.querySelector('[data-tok]').addEventListener('click', go); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); }); }); });
      app.querySelectorAll('[data-rmtag]').forEach(function (b) { b.addEventListener('click', function () { A.userTags[u.id] = (A.userTags[u.id] || []).filter(function (t) { return t !== b.getAttribute('data-rmtag'); }); CF.save(); CF.render(); }); });
      var an = app.querySelector('[data-addnote]'); if (an) an.addEventListener('click', function () { var ta = app.querySelector('[data-unote]'); if (!ta.value.trim()) { ta.focus(); return; } (A.userNotes[u.id] = A.userNotes[u.id] || []).push({ at: new Date().toISOString(), by: me(), text: ta.value.trim() }); CF.save(); CF.render(); CF.toast('Note added'); });
    }
  };
  CF.userTags = function (id) { return (D().userTags[id] || []); };
})();
