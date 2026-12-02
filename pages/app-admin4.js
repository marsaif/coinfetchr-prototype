(function () {
  var ui = CF.ui;
  var esc = CF.esc;
  var OPTS = function (title) { return { layout: 'app', auth: true, admin: true, group: 'Admin', title: title }; };
  var DOTS = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
  var NOW = Date.parse(CF.NOW);
  function iso(daysAgo) { return new Date(NOW - daysAgo * 86400000).toISOString(); }
  function plural(n, w) { return CF.int(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function two(main, sub, cls) { return '<span class="block whitespace-nowrap ' + (cls || 'text-slate-950') + '">' + main + '</span>' + (sub ? '<span class="block text-[12px] text-mute whitespace-nowrap">' + sub + '</span>' : ''); }
  function dots(attr, id) { return '<button type="button" ' + attr + '="' + esc(id) + '" class="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-950" aria-label="Actions">' + DOTS + '</button>'; }
  function dotsCol(attr) { return { label: '<span class="sr-only">Actions</span>', align: 'right', width: '48px', render: function (r) { return dots(attr, r.id); } }; }
  function block(title, meta, action, inner) { return '<section class="bg-white border border-line rounded overflow-hidden"><div class="flex items-center justify-between gap-3 px-4 h-12 border-b border-line"><div class="flex items-baseline gap-2 min-w-0"><h2 class="text-[14px] font-semibold text-slate-950 whitespace-nowrap">' + title + '</h2>' + (meta ? '<span class="text-[12px] text-mute truncate">' + meta + '</span>' : '') + '</div>' + (action || '') + '</div>' + inner + '</section>'; }
  function flush(t) { return t.replace('bg-white border border-line rounded overflow-x-auto', 'overflow-x-auto'); }
  function hbar(pct, cls) { return '<span class="block w-full h-1.5 rounded-full bg-slate-100 overflow-hidden"><span class="block h-full rounded-full ' + (cls || 'bg-slate-500') + '" style="width:' + Math.max(1, Math.min(100, pct)) + '%"></span></span>'; }
  function meEmail() { var m = CF.me(); return m ? m.email : 'admin'; }
  function meName() { var m = CF.me(); return m ? m.firstName + ' ' + m.lastName : 'Admin'; }
  function log(action, target) { if (CF.adminData) CF.adminData().audit.unshift({ id: 'au' + Date.now() + Math.floor(Math.random() * 999), at: new Date().toISOString(), actor: meEmail(), role: 'Admin', action: action, target: target, ip: '203.0.113.24' }); CF.save(); }
  function errP() { return '<p data-err class="hidden mt-2 text-[13px] text-red-700"></p>'; }
  function fail(box, m) { var e = box.querySelector('[data-err]'); e.textContent = m; e.classList.remove('hidden'); return false; }
  function chip(label, value, attr, on) { return '<button type="button" ' + attr + ' class="inline-flex items-center gap-1.5 h-9 px-3 rounded border text-[13px] whitespace-nowrap bg-white ' + (on ? 'border-slate-400' : 'border-line hover:border-slate-400') + '"><span class="text-mute">' + label + '</span><span class="font-medium text-slate-950">' + esc(value) + '</span>' + CF.icon('chevron', 'w-3.5 h-3.5 text-mute') + '</button>'; }
  function menuBtn(label) { var b = [].slice.call(document.querySelectorAll('[data-cf-menu] button')).find(function (x) { return x.innerText.trim() === label; }); return b; }
  function emailDrawer(o) {
    CF.drawer({ eyebrow: esc(o.to), title: o.title || 'Send email', body: '<form class="space-y-4">' + ui.field('Subject', '<input name="subj" class="cf-input" value="' + esc(o.subject || '') + '">') + ui.field('Message', '<textarea name="msg" rows="8" class="cf-input">' + esc(o.body || '') + '</textarea>', o.hint || '') + errP() + '</form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn(o.cta || 'Send', { kind: 'primary', data: 'data-ok' }),
      mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = CF.formData(box.querySelector('form')); if (!(d.subj || '').trim() || !(d.msg || '').trim()) return fail(box, 'Add a subject and a message.'); close(); if (o.onSend) o.onSend(d); }); } });
  }

  function seed() {
    var users = CF.db.users;
    return {
      recovery: [
        { id: 'rc1', name: 'Daniel Okafor', email: 'd.okafor@example.com', at: iso(0.3), acct: 'Coinbase', file: 'drivers-license.jpg', status: 'PENDING' },
        { id: 'rc2', name: 'Hannah Weber', email: 'h.weber@example.com', at: iso(0.9), acct: 'Binance', file: 'passport.pdf', status: 'PENDING' },
        { id: 'rc3', name: 'Sam Reed', email: 'sam.reed@example.com', at: iso(2.2), acct: 'Kraken', file: 'id-front.png', status: 'INFO', note: 'Photo was blurry. Asked for a clearer picture.' },
        { id: 'rc4', name: 'Lena Moreau', email: 'lena.moreau@example.com', at: iso(6), acct: 'MetaMask', file: 'carte-identite.jpg', status: 'APPROVED', by: 'sam.rivera@coinfetchr.com', doneAt: iso(5.4) }
      ],
      escalations: [
        { id: 'ESC-31', ticket: 'T-1042', team: 'TAX', reason: 'User asks whether to file with broker proceeds or ours. Needs a tax expert answer.', at: iso(0.15), by: 'sam.rivera@coinfetchr.com', status: 'OPEN', issue: null },
        { id: 'ESC-30', ticket: 'T-1041', team: 'ENG', reason: 'Bybit sync fails for accounts with more than 50k trades. Reproducible.', at: iso(1.2), by: 'sam.rivera@coinfetchr.com', status: 'IN_PROGRESS', issue: 'ENG-412' },
        { id: 'ESC-29', ticket: 'T-1038', team: 'BILLING', reason: 'Charged twice in the same minute. Paddle shows two transactions.', at: iso(4), by: 'alex.morgan@example.com', status: 'RESOLVED', issue: null, resolvedAt: iso(3.1), resolution: 'Second charge refunded by Paddle.' }
      ],
      feedback: [
        [0.2, 'priya.nair@example.com', 5, 'The “how we calculated” panel is exactly what my CPA wanted.'], [0.6, 'marcus.chen@example.com', 2, 'Bybit keeps failing and support took 2 days to answer.'], [1, 'grace.kim@example.com', 4, ''],
        [1.5, 'ravi.patel@example.com', 1, 'My ETH gains look double what they should be.'], [2, 'd.okafor@example.com', 4, 'Setup questions were quick. Would like GBP on forms.'], [3, 'h.weber@example.com', 3, 'Too many review items, not sure which matter.'],
        [4, 'lena.moreau@example.com', 5, ''], [5, 'priya.nair@example.com', 4, 'Please add Hyperliquid.'], [6, 'omar.haddad@example.com', 5, 'Client workspaces save me hours.'], [8, 'grace.kim@example.com', 3, 'Pricing jump from Standard to Professional is big.'],
        [10, 'marcus.chen@example.com', 2, 'Missing Solana DEX swaps.'], [12, 'ravi.patel@example.com', 4, ''], [15, 'd.okafor@example.com', 5, 'Love the 1099-DA matching.'], [20, 'h.weber@example.com', 4, 'Export to my accountant was easy.']
      ].map(function (f, i) { return { id: 'fb' + (i + 1), at: iso(f[0]), email: f[1], score: f[2], text: f[3], follow: i % 3 !== 2, status: i < 4 ? 'NEW' : i < 9 ? 'REPLIED' : 'CLOSED', tags: [] }; }),
      quality: { lastRun: iso(0.1) },
      reimports: [{ id: 'ri1', provider: 'Kraken', reason: 'Staking rewards imported twice (parser 2.8.1)', accounts: 1240, done: 1240, status: 'DONE', at: iso(39), by: 'jordan.ellis@coinfetchr.com', changed: 312 }],
      daKnown: {},
      tests: [
        { id: 'tc1', name: 'FIFO across two buys', area: 'Cost basis', expect: 'ST gain $412.00', last: { '3.4.0': 'PASS' } },
        { id: 'tc2', name: 'Sale on the one-year anniversary (US Pacific time)', area: 'Holding period', expect: 'Long-term, $1,180.00', last: { '3.4.0': 'FAIL' }, note: 'Fixed in 3.5.0' },
        { id: 'tc3', name: 'Gift received at a loss (dual basis)', area: 'Gifts', expect: 'No gain, no loss', last: { '3.4.0': 'PASS' } },
        { id: 'tc4', name: 'Network fee paid in ETH on a swap', area: 'Fees', expect: 'Fee disposal $3.12 gain', last: { '3.4.0': 'PASS' } },
        { id: 'tc5', name: 'Wallet-by-wallet transition on Jan 1, 2025', area: 'Safe harbor', expect: 'Lots allocated by FIFO', last: { '3.4.0': 'PASS' } },
        { id: 'tc6', name: 'Staking reward then sale', area: 'Income', expect: 'Income $52.10, ST gain $8.40', last: { '3.4.0': 'PASS' } },
        { id: 'tc7', name: 'Inherited coins sold after 2 months', area: 'Inheritance', expect: 'Long-term (inherited)', last: { '3.4.0': 'PASS' } },
        { id: 'tc8', name: 'Specific ID after the trade without attestation', area: 'Lot selection', expect: 'Falls back to FIFO', last: { '3.4.0': 'PASS' } },
        { id: 'tc9', name: 'NFT held 14 months (collectible)', area: 'Collectibles', expect: 'Long-term, 28% rate flag', last: { '3.4.0': 'PASS' } },
        { id: 'tc10', name: 'Broker 1099-DA proceeds include fee', area: '1099-DA', expect: 'Code E adjustment $4.20', last: { '3.4.0': 'PASS' } }
      ],
      webhooks: (function () {
        var out = [], src = [['Paddle', 'subscription.updated'], ['Paddle', 'transaction.completed'], ['Paddle', 'transaction.payment_failed'], ['Coinbase', 'wallet:transactions:new'], ['Kraken', 'ledger.update'], ['Postmark', 'bounce'], ['Paddle', 'subscription.canceled']];
        for (var i = 0; i < 34; i++) { var s = src[(i * 5) % src.length], failed = i === 2 || i === 7 || i === 15, retrying = i === 4; out.push({ id: 'wh' + (900 - i), source: s[0], type: s[1], at: iso(i * 0.21 + 0.02), status: failed ? 'FAILED' : retrying ? 'RETRYING' : 'DELIVERED', attempts: failed ? 5 : retrying ? 2 : 1, code: failed ? (i === 7 ? 500 : 401) : retrying ? 503 : 200, ms: failed ? 10000 : 80 + (i * 37) % 300, ref: s[0] === 'Paddle' ? 'sub_01h' + (7000 + i) : 'evt_' + (4300 + i) }); }
        return out;
      })(),
      reports: (function () {
        var out = [], kinds = ['Form 8949 PDF', 'Schedule D PDF', 'CPA package (ZIP)', 'TurboTax export', 'Tax summary PDF'];
        for (var i = 0; i < 28; i++) { var u = users[i % users.length], failed = i === 3 || i === 11 || i === 19, slow = i === 6; out.push({ id: 'rb' + (500 - i), user: u.email, kind: kinds[i % kinds.length], year: i % 4 === 0 ? 2025 : 2026, at: iso(i * 0.12 + 0.01), status: failed ? 'FAILED' : 'DONE', ms: failed ? 30000 : slow ? 21400 : 900 + (i * 433) % 4200, rows: 200 + (i * 997) % 9000, error: failed ? (i === 11 ? 'Timed out rendering 9,412 rows' : 'Font file missing on worker pdf-3') : '' }); }
        return out;
      })(),
      requests: [
        { id: 'ir1', name: 'Hyperliquid', kind: 'Exchange', count: 214, paying: 61, status: 'PLANNED', eta: '2027-01', notified: false },
        { id: 'ir2', name: 'Solana DEXs (Jupiter, Raydium)', kind: 'Blockchain', count: 188, paying: 72, status: 'IN_PROGRESS', eta: '2026-12', notified: false },
        { id: 'ir3', name: 'Coinbase One staking', kind: 'Exchange', count: 96, paying: 40, status: 'UNDER_REVIEW', eta: '', notified: false },
        { id: 'ir4', name: 'Ledger Live CSV', kind: 'Wallet', count: 77, paying: 18, status: 'SHIPPED', eta: '2026-10', notified: true },
        { id: 'ir5', name: 'Base chain', kind: 'Blockchain', count: 63, paying: 21, status: 'UNDER_REVIEW', eta: '', notified: false },
        { id: 'ir6', name: 'Crypto.com Exchange', kind: 'Exchange', count: 58, paying: 14, status: 'UNDER_REVIEW', eta: '', notified: false },
        { id: 'ir7', name: 'Bitstamp', kind: 'Exchange', count: 22, paying: 6, status: 'WONT_DO', eta: '', notified: false, note: 'API does not expose fills before 2020.' }
      ],
      taxYear: null,
      signinReports: [
        { id: 'sr1', email: 'grace.kim@example.com', device: 'Chrome on Windows', where: 'Lagos, Nigeria', ip: '102.89.34.11', at: iso(0.4), status: 'OPEN' },
        { id: 'sr2', email: 'ravi.patel@example.com', device: 'Safari on iPhone', where: 'Toronto, Canada', ip: '142.112.8.30', at: iso(3), status: 'RESOLVED', resolution: 'User confirmed it was a new phone.' }
      ],
      keys: [
        { id: 'k1', email: 'marcus.chen@example.com', exchange: 'Binance', perms: ['READ', 'TRADE'], age: 19, status: 'OPEN' },
        { id: 'k2', email: 'omar.haddad@example.com', exchange: 'Kraken', perms: ['READ', 'TRADE', 'WITHDRAW'], age: 31, status: 'OPEN' },
        { id: 'k3', email: 'priya.nair@example.com', exchange: 'Bybit', perms: ['READ', 'TRADE'], age: 7, status: 'EMAILED', emailedAt: iso(2) },
        { id: 'k4', email: 'h.weber@example.com', exchange: 'Coinbase', perms: ['READ', 'TRADE'], age: 14, status: 'FIXED' }
      ]
    };
  }
  function S() { if (!CF.db.admin4) { CF.db.admin4 = seed(); CF.save(); } return CF.db.admin4; }
  CF.admin4 = S;

  /* =========== 1. Account recovery queue =========== */
  var REC = { PENDING: ['Waiting for review', 'warn'], INFO: ['Asked for more info', 'info'], APPROVED: ['Approved', 'good'], REJECTED: ['Rejected', 'muted'] };
  function recoveries() {
    var X = S();
    if (CF.adminData) CF.adminData().tickets.forEach(function (t) { if (/^Account recovery/.test(t.subject) && !X.recovery.some(function (r) { return r.ticket === t.id; })) { var m = (t.messages[0] || {}).body || ''; X.recovery.unshift({ id: 'rc' + t.id, ticket: t.id, name: t.name, email: t.email, at: t.createdAt, acct: (m.match(/mentioned: ([^.]+)\./) || [])[1] || '—', file: (m.match(/uploaded: ([^.]+\.[a-z]+)/i) || [])[1] || 'id-photo.jpg', status: 'PENDING' }); } });
    return X.recovery;
  }
  CF.recoveryPending = function () { return CF.db.admin4 ? recoveries().filter(function (r) { return r.status === 'PENDING'; }).length : 2; };
  CF.route('/admin/recovery', function (p, q) {
    q = q || {};
    var list = recoveries(), tab = ['DONE'].indexOf(q.tab) >= 0 ? q.tab : 'OPEN';
    var rows = list.filter(function (r) { return tab === 'OPEN' ? r.status === 'PENDING' || r.status === 'INFO' : r.status === 'APPROVED' || r.status === 'REJECTED'; });
    var tabs = ui.tabs([{ key: 'OPEN', label: 'To review', count: list.filter(function (r) { return r.status === 'PENDING' || r.status === 'INFO'; }).length, href: '#/admin/recovery' }, { key: 'DONE', label: 'Completed', count: list.filter(function (r) { return r.status === 'APPROVED' || r.status === 'REJECTED'; }).length, href: '#/admin/recovery?tab=DONE' }], tab);
    function due(r) { var t0 = Date.parse(r.at), now = t0 > NOW ? Date.now() : NOW, left = (t0 + 86400000 - now) / 3600000; return r.status !== 'PENDING' ? '' : left < 0 ? '<span class="text-red-700 font-medium">Overdue ' + Math.round(-left) + 'h</span>' : Math.round(left) + 'h left'; }
    var tbl = ui.table({ minW: '860px', rows: rows, rowAttrs: function (r) { return 'data-rcrow="' + r.id + '"'; }, empty: tab === 'OPEN' ? 'No recovery requests waiting.' : 'Nothing completed yet.', columns: [
      { label: 'Requester', render: function (r) { return two(esc(r.name), esc(r.email), 'font-medium text-slate-950'); } },
      { label: 'Submitted', render: function (r) { return two(CF.ago(r.at), due(r)); } },
      { label: 'Says they connected', render: function (r) { return esc(r.acct); } },
      { label: 'ID', render: function (r) { return '<span class="text-slate-700">' + esc(r.file) + '</span>'; } },
      { label: 'Status', render: function (r) { var s = REC[r.status]; return ui.status(s[0], s[1]); } }, dotsCol('data-rc')] });
    return {
      html: ui.page({ title: 'Account recovery', subtitle: 'People locked out of two-step verification · answer within 1 business day · ID photos are deleted 30 days after a decision', tabs: tabs }) + tbl,
      mount: function (app) {
        function open(r) {
          var u = CF.db.users.find(function (x) { return x.email.toLowerCase() === r.email.toLowerCase(); });
          var accs = u && u.id === CF.db.currentUserId ? CF.db.accounts.map(function (a) { return a.name; }) : ['Coinbase', 'Kraken', 'MetaMask', 'Binance', 'Ledger — Bitcoin'].slice(0, Math.max(1, Math.min(5, (u && u.wallets) || 1)));
          var acctMatch = accs.some(function (a) { return a.toLowerCase().indexOf(String(r.acct).toLowerCase()) >= 0 || String(r.acct).toLowerCase().indexOf(a.toLowerCase()) >= 0; });
          var nameMatch = u && (u.firstName + ' ' + u.lastName).toLowerCase() === r.name.toLowerCase();
          var check = function (ok, label, sub) { return '<li class="flex items-start gap-2 px-3 py-2"><span class="mt-0.5 w-4 h-4 shrink-0 rounded-full inline-flex items-center justify-center text-[10px] font-bold ' + (ok === true ? 'bg-emerald-600 text-white' : ok === false ? 'bg-red-600 text-white' : 'bg-slate-200 text-slate-600') + '">' + (ok === true ? '✓' : ok === false ? '!' : '?') + '</span><span><span class="block text-[13px] text-slate-950">' + label + '</span><span class="block text-[12px] text-mute">' + sub + '</span></span></li>'; };
          CF.drawer({ eyebrow: 'Recovery request' + (r.ticket ? ' · ' + esc(r.ticket) : ''), title: esc(r.name), subtitle: esc(r.email) + ' · ' + CF.dateTime(r.at), wide: true,
            body: '<div class="grid sm:grid-cols-[220px_1fr] gap-5"><div><div class="aspect-[3/2] rounded border border-line bg-slate-100 flex flex-col items-center justify-center text-center p-3"><span class="text-slate-400">' + CF.icon('lock', 'w-6 h-6') + '</span><span class="mt-2 text-[12px] text-slate-600">' + esc(r.file) + '</span><button type="button" data-reveal class="mt-2 text-[12px] font-medium text-slate-950 underline underline-offset-2">Show ID photo</button></div><p class="mt-2 text-[12px] text-mute">Viewing is recorded in the audit log.</p></div>' +
              '<div><h3 class="text-[13px] font-semibold text-slate-950 mb-2">Checks</h3><ul class="border border-line rounded divide-y divide-line">' + check(!!u, 'Account exists', u ? 'Created ' + CF.date(u.createdAt) + ' · ' + (u.source === 'GOOGLE' ? 'Google sign-in' : 'email and password') : 'No account with this email') + check(u ? nameMatch : false, 'Name matches the account', u ? 'Account name: ' + esc(u.firstName + ' ' + u.lastName) : '—') + check(u ? acctMatch : false, 'Connected account matches', 'They said ' + esc(r.acct) + ' · on file: ' + esc(accs.join(', '))) + check(null, 'Photo matches the name and is not expired', 'Check this yourself in the ID photo') + '</ul>' +
              (r.note ? '<p class="mt-3 text-[13px] text-slate-700">' + esc(r.note) + '</p>' : '') + '<p class="mt-4 text-[12px] text-mute">Approving removes two-step verification, emails a one-time reset link (valid 24 hours), pauses data exports for 24 hours and tells all their other devices.</p></div></div>',
            footer: (r.status === 'PENDING' || r.status === 'INFO' ? ui.btn('Reject', { data: 'data-rj' }) + ui.btn('Ask for more info', { data: 'data-info' }) + ui.btn('Approve and reset', { kind: 'primary', data: 'data-ap' }) : '<span class="mr-auto text-[13px] text-mute">' + REC[r.status][0] + (r.by ? ' by ' + esc(r.by) : '') + (r.doneAt ? ' · ' + CF.date(r.doneAt) : '') + '</span>' + ui.btn('Close', { data: 'data-close' })),
            mount: function (box, close) {
              var rv = box.querySelector('[data-reveal]'); rv.addEventListener('click', function () { log('Viewed recovery ID photo', r.email); rv.outerHTML = '<span class="mt-2 inline-block px-2 py-1 rounded bg-slate-300 text-[11px] text-slate-700">Sample ID · ' + esc(r.name) + '</span>'; });
              var ap = box.querySelector('[data-ap]'); if (ap) ap.addEventListener('click', function () { CF.confirm('Approve and reset two-step for ' + esc(r.email) + '?', 'Only approve when the name, photo and connected account all check out.', 'Approve and reset', function () { r.status = 'APPROVED'; r.by = meEmail(); r.doneAt = new Date().toISOString(); log('Approved account recovery', r.email); close(); CF.render(); CF.toast('Reset link sent to ' + r.email); }); });
              var inf = box.querySelector('[data-info]'); if (inf) inf.addEventListener('click', function () { close(); setTimeout(function () { emailDrawer({ to: r.email, title: 'Ask for more information', subject: 'We need one more thing to recover your account', body: 'Hi ' + r.name.split(' ')[0] + ',\n\nThanks for your request. The photo of your ID was hard to read. Could you reply with a clearer photo, taken in good light with all four corners visible?\n\nBest,\n' + meName() + '\nCoinFetchr', onSend: function () { r.status = 'INFO'; r.note = 'Asked for a clearer ID photo.'; log('Asked for more recovery info', r.email); CF.render(); CF.toast('Email sent'); } }); }, 50); });
              var rj = box.querySelector('[data-rj]'); if (rj) rj.addEventListener('click', function () { close(); setTimeout(function () { emailDrawer({ to: r.email, title: 'Reject recovery request', cta: 'Reject and send', subject: 'About your account recovery request', body: 'Hi ' + r.name.split(' ')[0] + ',\n\nWe could not confirm that this account belongs to you, so we have not changed anything. If you think this is a mistake, reply to this email and we will take another look.\n\nBest,\n' + meName() + '\nCoinFetchr', hint: 'Do not say which check failed.', onSend: function () { r.status = 'REJECTED'; r.by = meEmail(); r.doneAt = new Date().toISOString(); log('Rejected account recovery', r.email); CF.render(); CF.toast('Request rejected'); } }); }, 50); });
            } });
        }
        app.querySelectorAll('tr[data-rcrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; open(recoveries().find(function (r) { return r.id === tr.getAttribute('data-rcrow'); })); }); });
        app.querySelectorAll('[data-rc]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var r = recoveries().find(function (x) { return x.id === b.getAttribute('data-rc'); }); CF.menu(b, [{ label: 'Review', onClick: function () { open(r); } }, r.ticket ? { label: 'Open ticket ' + r.ticket, onClick: function () { CF.go('/admin/support?status=all&t=' + r.ticket); } } : null, { label: 'View user', disabled: !CF.db.users.some(function (u) { return u.email === r.email; }), onClick: function () { CF.go('/admin/users/' + CF.db.users.find(function (u) { return u.email === r.email; }).id); } }].filter(Boolean)); }); });
      }
    };
  }, OPTS('Account recovery'));

  /* =========== 2. Escalations =========== */
  var TEAMS = { ENG: 'Engineering', TAX: 'Tax expert', BILLING: 'Billing', SECURITY: 'Security' };
  var ESC_ST = { OPEN: ['Open', 'warn'], IN_PROGRESS: ['In progress', 'info'], RESOLVED: ['Resolved', 'good'] };
  function escalate(t, after) {
    CF.drawer({ eyebrow: esc(t.id) + ' · ' + esc(t.name), title: 'Escalate ticket', body: '<form class="space-y-4">' + ui.field('Send to', ui.select('team', Object.keys(TEAMS).map(function (k) { return { value: k, label: TEAMS[k] }; }), 'ENG')) + ui.field('What do they need to do?', '<textarea name="reason" rows="4" class="cf-input" placeholder="What happened, what you tried, and what you need from them"></textarea>') + '<label class="flex items-center gap-2 text-[13px]"><input type="checkbox" name="tell" class="accent-slate-900" checked>Tell the customer we passed it on</label>' + errP() + '</form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Escalate', { kind: 'primary', data: 'data-ok' }),
      mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var f = box.querySelector('form'), d = CF.formData(f); if (!(d.reason || '').trim()) return fail(box, 'Describe what they need to do.'); var X = S(), id = 'ESC-' + (32 + X.escalations.length); X.escalations.unshift({ id: id, ticket: t.id, team: d.team, reason: d.reason.trim(), at: new Date().toISOString(), by: meEmail(), status: 'OPEN', issue: d.team === 'ENG' ? 'ENG-' + (413 + X.escalations.length) : null }); if (f.tell.checked) { t.messages.push({ from: 'staff', who: meName(), at: new Date().toISOString(), body: 'I have passed this to our ' + TEAMS[d.team].toLowerCase() + ' team. We will update you here as soon as we hear back.' }); t.status = 'PENDING'; } log('Escalated ticket', t.id + ' → ' + TEAMS[d.team]); close(); if (after) after(); CF.render(); CF.toast(t.id + ' escalated to ' + TEAMS[d.team]); }); } });
  }
  CF.escalateTicket = escalate;
  function escFor(tid) { return S().escalations.filter(function (e) { return e.ticket === tid && e.status !== 'RESOLVED'; })[0]; }
  if (CF.supportExtras) {
    var tagsOrig = CF.supportExtras.tags, bitsOrig = CF.supportExtras.drawerBits, mountOrig = CF.supportExtras.mountDrawer;
    CF.supportExtras.tags = function (t) { var e = escFor(t.id); return (e ? ui.tag('Escalated · ' + TEAMS[e.team], 'warn') + ' ' : '') + tagsOrig(t); };
    CF.supportExtras.drawerBits = function (t) { var e = escFor(t.id); return (e ? '<div class="mb-3 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">Escalated to ' + TEAMS[e.team] + ' ' + CF.ago(e.at) + (e.issue ? ' · ' + esc(e.issue) : '') + ' · ' + ESC_ST[e.status][0].toLowerCase() + '. <a href="#/admin/escalations" data-close class="underline underline-offset-2">View</a></div>' : '<div class="mb-3 flex justify-end"><button type="button" data-escalate class="text-[13px] font-medium text-slate-700 hover:text-slate-950 underline underline-offset-2">Escalate to another team</button></div>') + bitsOrig(t); };
    CF.supportExtras.mountDrawer = function (box, t) { mountOrig(box, t); var b = box.querySelector('[data-escalate]'); if (b) b.addEventListener('click', function () { var c = box.closest('[role=dialog]'); document.getElementById('cf-modal-root').innerHTML = ''; setTimeout(function () { escalate(t); }, 30); }); };
  }
  CF.route('/admin/escalations', function (p, q) {
    q = q || {};
    var X = S(), team = TEAMS[q.team] ? q.team : '', tab = q.tab === 'RESOLVED' ? 'RESOLVED' : 'OPEN';
    var rows = X.escalations.filter(function (e) { return (tab === 'OPEN' ? e.status !== 'RESOLVED' : e.status === 'RESOLVED') && (!team || e.team === team); });
    var tickets = CF.adminData ? CF.adminData().tickets : [];
    var tabs = ui.tabs([{ key: 'OPEN', label: 'Open', count: X.escalations.filter(function (e) { return e.status !== 'RESOLVED'; }).length, href: '#/admin/escalations' + (team ? '?team=' + team : '') }, { key: 'RESOLVED', label: 'Resolved', count: X.escalations.filter(function (e) { return e.status === 'RESOLVED'; }).length, href: '#/admin/escalations?tab=RESOLVED' + (team ? '&team=' + team : '') }], tab);
    var bar = '<div class="flex flex-wrap items-center gap-2 mb-3">' + chip('Team', team ? TEAMS[team] : 'All', 'data-esteam', !!team) + (team ? '<a href="#/admin/escalations' + (tab === 'RESOLVED' ? '?tab=RESOLVED' : '') + '" class="h-9 px-2 inline-flex items-center text-[13px] font-medium text-mute hover:text-slate-950">Clear</a>' : '') + '<span class="ml-auto text-[13px] text-mute">Escalate from any ticket: open it and choose “Escalate to another team”.</span></div>';
    var tbl = ui.table({ minW: '920px', rows: rows, rowAttrs: function (e) { return 'data-esrow="' + e.id + '"'; }, empty: tab === 'OPEN' ? 'Nothing escalated right now.' : 'Nothing resolved yet.', columns: [
      { label: 'Escalation', render: function (e) { var t = tickets.find(function (x) { return x.id === e.ticket; }); return '<span class="block font-medium text-slate-950">' + e.id + ' · ' + esc(t ? t.subject : e.ticket) + '</span><span class="block text-[12px] text-mute max-w-[420px] truncate" title="' + esc(e.reason) + '">' + esc(e.reason) + '</span>'; } },
      { label: 'Team', render: function (e) { return two(TEAMS[e.team], e.issue ? esc(e.issue) : ''); } },
      { label: 'Raised', render: function (e) { return two(CF.ago(e.at), esc(e.by)); } },
      { label: 'Status', render: function (e) { var s = ESC_ST[e.status]; return ui.status(s[0], s[1]); } }, dotsCol('data-es')] });
    return {
      html: ui.page({ title: 'Escalations', subtitle: 'Tickets handed to engineering, tax experts, billing or security', tabs: tabs }) + bar + tbl,
      mount: function (app) {
        function find(id) { return X.escalations.find(function (e) { return e.id === id; }); }
        app.querySelector('[data-esteam]').addEventListener('click', function (ev) { CF.menu(ev.currentTarget, [{ label: 'All teams', onClick: function () { location.hash = '/admin/escalations' + (tab === 'RESOLVED' ? '?tab=RESOLVED' : ''); } }].concat(Object.keys(TEAMS).map(function (k) { return { label: TEAMS[k], meta: CF.int(X.escalations.filter(function (e) { return e.team === k && (tab === 'OPEN' ? e.status !== 'RESOLVED' : e.status === 'RESOLVED'); }).length), onClick: function () { location.hash = '/admin/escalations?team=' + k + (tab === 'RESOLVED' ? '&tab=RESOLVED' : ''); } }; }))); });
        function resolve(e) { CF.drawer({ eyebrow: e.id, title: 'Resolve escalation', body: '<form class="space-y-4">' + ui.field('What was done?', '<textarea name="res" rows="4" class="cf-input"></textarea>', 'Added to the ticket as an internal note.') + '<label class="flex items-center gap-2 text-[13px]"><input type="checkbox" name="reply" class="accent-slate-900" checked>Reopen the ticket so support can reply to the customer</label>' + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Resolve', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var f = box.querySelector('form'), d = CF.formData(f); if (!(d.res || '').trim()) return fail(box, 'Describe what was done.'); e.status = 'RESOLVED'; e.resolution = d.res.trim(); e.resolvedAt = new Date().toISOString(); var t = tickets.find(function (x) { return x.id === e.ticket; }); if (t && f.reply.checked) t.status = 'OPEN'; log('Resolved escalation', e.id + ' · ' + e.ticket); close(); CF.render(); CF.toast(e.id + ' resolved'); }); } }); }
        function open(e) { CF.drawer({ eyebrow: e.id + ' · ' + TEAMS[e.team], title: 'Escalated ' + esc(e.ticket), body: ui.kv([['Ticket', '<a href="#/admin/support?status=all&t=' + e.ticket + '" data-close class="underline underline-offset-2">' + esc(e.ticket) + '</a>'], ['Team', TEAMS[e.team] + (e.issue ? ' · ' + esc(e.issue) : '')], ['Raised', CF.dateTime(e.at) + ' by ' + esc(e.by)], ['Status', ESC_ST[e.status][0]], ['Request', esc(e.reason)], e.resolution ? ['Resolution', esc(e.resolution)] : null]), footer: (e.status === 'OPEN' ? ui.btn('Mark in progress', { data: 'data-ip' }) : '') + (e.status !== 'RESOLVED' ? ui.btn('Resolve', { kind: 'primary', data: 'data-rs' }) : ui.btn('Close', { data: 'data-close' })), mount: function (box, close) { var ip = box.querySelector('[data-ip]'); if (ip) ip.addEventListener('click', function () { e.status = 'IN_PROGRESS'; log('Escalation in progress', e.id); close(); CF.render(); }); var rs = box.querySelector('[data-rs]'); if (rs) rs.addEventListener('click', function () { close(); setTimeout(function () { resolve(e); }, 50); }); } }); }
        app.querySelectorAll('tr[data-esrow]').forEach(function (tr) { tr.addEventListener('click', function (ev) { if (ev.target.closest('button')) return; open(find(tr.getAttribute('data-esrow'))); }); });
        app.querySelectorAll('[data-es]').forEach(function (b) { b.addEventListener('click', function (ev) { ev.stopPropagation(); var e = find(b.getAttribute('data-es')); CF.menu(b, [{ label: 'View', onClick: function () { open(e); } }, { label: 'Open ticket', onClick: function () { CF.go('/admin/support?status=all&t=' + e.ticket); } }, { label: 'Mark in progress', disabled: e.status !== 'OPEN', onClick: function () { e.status = 'IN_PROGRESS'; log('Escalation in progress', e.id); CF.render(); } }, { label: 'Resolve', disabled: e.status === 'RESOLVED', onClick: function () { resolve(e); } }]); }); });
      }
    };
  }, OPTS('Escalations'));

  /* =========== 3. Feedback inbox =========== */
  function feedbackAll() {
    var X = S(), mine = ((CF.db.ux || {}).feedback || []);
    mine.forEach(function (f, i) { var id = 'fbu' + Date.parse(f.at); if (!X.feedback.some(function (x) { return x.id === id; })) X.feedback.unshift({ id: id, at: f.at, email: CF.me() ? CF.me().email : 'user', score: f.score || 0, text: f.text || '', follow: f.follow, status: 'NEW', tags: [] }); });
    return X.feedback.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  }
  var FB_ST = { NEW: ['New', 'info'], REPLIED: ['Replied', 'good'], CLOSED: ['Closed', 'muted'] };
  CF.route('/admin/feedback', function (p, q) {
    q = q || {};
    var all = feedbackAll(), score = /^[1-5]$/.test(q.score || '') ? Number(q.score) : 0, tab = q.tab === 'ALL' ? 'ALL' : 'NEW';
    var rows = all.filter(function (f) { return (tab === 'ALL' || f.status === 'NEW') && (!score || f.score === score); });
    var scored = all.filter(function (f) { return f.score; }), avg = scored.length ? scored.reduce(function (s, f) { return s + f.score; }, 0) / scored.length : 0;
    var last30 = scored.filter(function (f) { return NOW - Date.parse(f.at) < 30 * 86400000 || Date.now() - Date.parse(f.at) < 30 * 86400000; });
    var figs = ui.figures([{ label: 'Average score', value: avg.toFixed(1) + ' / 5', sub: plural(scored.length, 'rating') }, { label: 'Unhappy (1–2)', value: CF.int(scored.filter(function (f) { return f.score <= 2; }).length), sub: 'need a personal reply', tone: 'loss' }, { label: 'Waiting for a reply', value: CF.int(all.filter(function (f) { return f.status === 'NEW'; }).length) }, { label: 'Last 30 days', value: CF.int(last30.length), sub: 'responses' }]);
    var dist = [5, 4, 3, 2, 1].map(function (s) { return { s: s, n: scored.filter(function (f) { return f.score === s; }).length }; }), max = Math.max.apply(null, dist.map(function (d) { return d.n; }).concat([1]));
    var chart = '<ul class="px-4 py-3 space-y-1">' + dist.map(function (d) { var on = score === d.s; return '<li><a href="#/admin/feedback?tab=' + tab + (on ? '' : '&score=' + d.s) + '" title="' + d.n + ' people scored ' + d.s + '" class="grid grid-cols-[40px_minmax(48px,1fr)_auto] items-center gap-3 rounded px-2 py-1.5 -mx-2 ' + (on ? 'bg-wash' : 'hover:bg-wash') + '"><span class="text-[13px] ' + (on ? 'font-semibold text-slate-950' : 'text-slate-700') + '">' + d.s + ' / 5</span><span class="h-2.5 rounded-full bg-slate-100 overflow-hidden"><span class="block h-full rounded-full ' + (on || !score ? 'bg-slate-700' : 'bg-slate-300') + '" style="width:' + Math.max(3, d.n / max * 100) + '%"></span></span><span class="text-right text-[13px] num text-slate-950">' + d.n + '</span></a></li>'; }).join('') + '</ul>';
    var tabs = ui.tabs([{ key: 'NEW', label: 'Needs reply', count: all.filter(function (f) { return f.status === 'NEW'; }).length, href: '#/admin/feedback' + (score ? '?score=' + score : '') }, { key: 'ALL', label: 'All feedback', count: all.length, href: '#/admin/feedback?tab=ALL' + (score ? '&score=' + score : '') }], tab);
    var tbl = ui.table({ minW: '860px', rows: rows, rowAttrs: function (f) { return 'data-fbrow="' + f.id + '"'; }, empty: 'No feedback here.', columns: [
      { label: 'Received', render: function (f) { return two(CF.date(f.at), CF.ago(f.at)); } },
      { label: 'From', render: function (f) { return two(esc(f.email), f.follow ? 'OK to contact' : 'Do not contact', 'text-slate-950'); } },
      { label: 'Score', render: function (f) { return f.score ? '<span class="font-semibold num ' + (f.score <= 2 ? 'text-red-700' : 'text-slate-950') + '">' + f.score + '</span><span class="text-mute"> / 5</span>' : '<span class="text-mute">—</span>'; } },
      { label: 'Comment', render: function (f) { return f.text ? '<span class="block max-w-[420px] truncate text-slate-700" title="' + esc(f.text) + '">“' + esc(f.text) + '”</span>' : '<span class="text-mute">No comment</span>'; } },
      { label: 'Status', render: function (f) { var s = FB_ST[f.status]; return ui.status(s[0], s[1]); } }, dotsCol('data-fb')] });
    return {
      html: ui.page({ title: 'Feedback', subtitle: 'Scores and notes from the in-app feedback form', tabs: tabs }) + figs + '<div class="mt-6 grid xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-6 items-start">' + block('Scores', score ? 'showing ' + score + ' / 5 · <a href="#/admin/feedback?tab=' + tab + '" class="underline">all</a>' : 'click to filter', '', chart) + '<div class="min-w-0">' + tbl + '</div></div>',
      mount: function (app) {
        function find(id) { return S().feedback.find(function (f) { return f.id === id; }); }
        function reply(f) { emailDrawer({ to: f.email, title: 'Reply to feedback', subject: 'About your feedback on CoinFetchr', body: 'Hi,\n\nThank you for taking the time to tell us' + (f.text ? ': “' + f.text + '”' : ' how CoinFetchr is working for you') + '.\n\n' + (f.score && f.score <= 2 ? 'I am sorry it has been frustrating. I would like to fix this for you — could you reply with a bit more detail?' : 'It really helps us decide what to build next.') + '\n\nBest,\n' + meName() + '\nCoinFetchr', onSend: function () { f.status = 'REPLIED'; log('Replied to feedback', f.email); CF.render(); CF.toast('Reply sent'); } }); }
        function toTicket(f) { var A = CF.adminData(); var id = 'T-' + (1043 + A.tickets.length); A.tickets.unshift({ id: id, email: f.email, name: f.email.split('@')[0], subject: 'Feedback: ' + (f.text || 'score ' + f.score + '/5').slice(0, 60), category: 'ACCOUNT', priority: f.score <= 2 ? 'HIGH' : 'NORMAL', status: 'OPEN', assignee: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), messages: [{ from: 'user', at: f.at, body: (f.text || '(no comment)') + ' — score ' + f.score + '/5' }] }); f.ticket = id; log('Created ticket from feedback', id); CF.save(); CF.toast('Ticket ' + id + ' created'); }
        app.querySelectorAll('tr[data-fbrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; var f = find(tr.getAttribute('data-fbrow')); CF.drawer({ eyebrow: esc(f.email), title: 'Feedback · ' + (f.score ? f.score + ' / 5' : 'no score'), body: ui.kv([['Received', CF.dateTime(f.at)], ['Comment', f.text ? '“' + esc(f.text) + '”' : 'None'], ['Contact', f.follow ? 'They said we can email them' : 'They asked not to be contacted'], ['Status', FB_ST[f.status][0]], f.ticket ? ['Ticket', esc(f.ticket)] : null]), footer: ui.btn('Create ticket', { data: 'data-tk', disabled: !!f.ticket }) + ui.btn('Close feedback', { data: 'data-cl', disabled: f.status === 'CLOSED' }) + ui.btn('Reply', { kind: 'primary', data: 'data-rp', disabled: !f.follow }), mount: function (box, close) { box.querySelector('[data-rp]').addEventListener('click', function () { close(); setTimeout(function () { reply(f); }, 50); }); box.querySelector('[data-tk]').addEventListener('click', function () { toTicket(f); close(); CF.render(); }); box.querySelector('[data-cl]').addEventListener('click', function () { f.status = 'CLOSED'; CF.save(); close(); CF.render(); }); } }); }); });
        app.querySelectorAll('[data-fb]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var f = find(b.getAttribute('data-fb')); CF.menu(b, [{ label: 'Reply', disabled: !f.follow, meta: f.follow ? '' : 'Do not contact', onClick: function () { reply(f); } }, { label: 'Create support ticket', disabled: !!f.ticket, onClick: function () { toTicket(f); CF.render(); } }, { label: f.status === 'CLOSED' ? 'Reopen' : 'Close', onClick: function () { f.status = f.status === 'CLOSED' ? 'NEW' : 'CLOSED'; CF.save(); CF.render(); } }]); }); });
      }
    };
  }, OPTS('Feedback'));

  /* =========== 4. Data quality + re-import =========== */
  var DQ = [
    { provider: 'Coinbase', accounts: 6210, missingBasis: 1.8, mismatch: 0.9, unlabeled: 2.1, noPrice: 0.4, parser: '4.2.0' },
    { provider: 'Kraken', accounts: 3120, missingBasis: 2.6, mismatch: 1.4, unlabeled: 3.2, noPrice: 0.6, parser: '2.9.0' },
    { provider: 'Binance', accounts: 2480, missingBasis: 6.9, mismatch: 4.8, unlabeled: 5.5, noPrice: 1.2, parser: '3.1.4', issue: 'Dividend and Earn rewards arrive without a type' },
    { provider: 'Bybit', accounts: 980, missingBasis: 9.4, mismatch: 7.1, unlabeled: 4.0, noPrice: 2.2, parser: '1.6.2', issue: 'Accounts over 50k trades stop syncing (ENG-412)' },
    { provider: 'MetaMask / Ethereum', accounts: 5340, missingBasis: 4.1, mismatch: 1.0, unlabeled: 8.7, noPrice: 3.9, parser: '5.0.1', issue: 'Unknown DeFi contract calls left unlabeled' },
    { provider: 'Arbitrum', accounts: 1410, missingBasis: 3.3, mismatch: 2.6, unlabeled: 6.1, noPrice: 2.8, parser: '1.2.0' },
    { provider: 'Solana wallets', accounts: 1890, missingBasis: 7.7, mismatch: 3.9, unlabeled: 11.4, noPrice: 5.1, parser: '0.9.3', issue: 'Jupiter swaps split into deposit + withdrawal' },
    { provider: 'Ledger — Bitcoin', accounts: 2050, missingBasis: 0.8, mismatch: 0.3, unlabeled: 0.5, noPrice: 0.1, parser: '2.0.0' }
  ];
  function dqScore(d) { return Math.max(0, Math.round(100 - (d.missingBasis * 2 + d.mismatch * 2 + d.unlabeled + d.noPrice * 1.5))); }
  function reimportDrawer(provider, after) {
    var X = S(), d = DQ.find(function (x) { return x.provider === provider; }) || DQ[0];
    CF.drawer({ eyebrow: 'Data quality', title: 'Re-import accounts', body: '<form class="space-y-4">' + ui.field('Integration', ui.select('prov', DQ.map(function (x) { return { value: x.provider, label: x.provider + ' · parser ' + x.parser }; }), d.provider)) + ui.field('Which accounts', ui.select('scope', [{ value: 'AFFECTED', label: 'Only accounts with problems' }, { value: 'ALL', label: 'Every account on this integration' }], 'AFFECTED')) + ui.field('Why (shown in the audit log and the user’s activity)', '<input name="reason" class="cf-input" placeholder="e.g. Parser 3.1.5 fixes Binance Earn rewards">') +
      '<div data-dry class="rounded border border-line bg-wash px-3 py-2 text-[13px] text-slate-700"></div><label class="flex items-center gap-2 text-[13px]"><input type="checkbox" name="notify" class="accent-slate-900" checked>Tell affected users when their numbers change</label><p class="text-[12px] text-mute">Transactions users edited by hand keep their edits. Filed years are not changed.</p>' + errP() + '</form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Start re-import', { kind: 'primary', data: 'data-ok' }),
      mount: function (box, close) {
        var f = box.querySelector('form');
        function dry() { var p = DQ.find(function (x) { return x.provider === f.prov.value; }); var n = f.scope.value === 'ALL' ? p.accounts : Math.round(p.accounts * (p.missingBasis + p.mismatch + p.unlabeled) / 100); box.querySelector('[data-dry]').innerHTML = 'Dry run: <strong class="text-slate-950">' + CF.int(n) + ' accounts</strong> will be re-imported, about ' + Math.max(1, Math.round(n / 400)) + ' min. Runs in the background at low priority.'; return n; }
        f.addEventListener('change', dry); dry();
        box.querySelector('[data-ok]').addEventListener('click', function () { var r = (f.reason.value || '').trim(); if (!r) return fail(box, 'Say why, so users and staff understand the change.'); var n = dry(); var job = { id: 'ri' + Date.now(), provider: f.prov.value, reason: r, accounts: n, done: 0, status: 'RUNNING', at: new Date().toISOString(), by: meEmail(), changed: 0, notify: f.notify.checked }; X.reimports.unshift(job); log('Started re-import', job.provider + ' · ' + n + ' accounts'); close(); CF.save(); if (after) after(); CF.toast('Re-import started'); tick(job); });
      } });
  }
  function tick(job) { setTimeout(function () { if (job.status !== 'RUNNING') return; job.done = Math.min(job.accounts, job.done + Math.ceil(job.accounts / 4)); job.changed = Math.round(job.done * 0.18); if (job.done >= job.accounts) { job.status = 'DONE'; log('Finished re-import', job.provider); } CF.save(); if (/admin\/data-quality/.test(location.hash)) CF.render(); if (job.status === 'RUNNING') tick(job); }, 700); }
  CF.route('/admin/data-quality', function () {
    var X = S(), tot = DQ.reduce(function (s, d) { return s + d.accounts; }, 0);
    function pctOf(k) { return DQ.reduce(function (s, d) { return s + d.accounts * d[k] / 100; }, 0); }
    var figs = ui.figures([{ label: 'Accounts with missing cost basis', value: CF.int(Math.round(pctOf('missingBasis'))), sub: (pctOf('missingBasis') / tot * 100).toFixed(1) + '% of ' + CF.int(tot) }, { label: 'Balances that don’t match', value: CF.int(Math.round(pctOf('mismatch'))), sub: (pctOf('mismatch') / tot * 100).toFixed(1) + '%' }, { label: 'Unlabeled transactions', value: CF.int(Math.round(pctOf('unlabeled'))), sub: 'accounts affected' }, { label: 'Missing prices', value: CF.int(Math.round(pctOf('noPrice'))), sub: 'accounts affected' }]);
    function cell(v, warn) { return '<span class="num ' + (v >= warn ? 'text-red-700 font-medium' : v >= warn / 2 ? 'text-amber-800' : 'text-slate-700') + '">' + v.toFixed(1) + '%</span>'; }
    var rows = DQ.slice().sort(function (a, b) { return dqScore(a) - dqScore(b); });
    var tbl = ui.table({ minW: '1000px', rows: rows, rowAttrs: function (d) { return 'data-dqrow="' + esc(d.provider) + '"'; }, columns: [
      { label: 'Integration', render: function (d) { return two(esc(d.provider), CF.int(d.accounts) + ' accounts · parser ' + d.parser, 'font-medium text-slate-950'); } },
      { label: 'Quality', width: '150px', render: function (d) { var s = dqScore(d); return '<span class="flex items-center gap-2"><span class="w-16">' + hbar(s, s < 70 ? 'bg-red-600' : s < 85 ? 'bg-amber-500' : 'bg-slate-500') + '</span><span class="num text-slate-950">' + s + '</span></span>'; } },
      { label: 'Missing basis', align: 'right', render: function (d) { return cell(d.missingBasis, 6); } },
      { label: 'Balance mismatch', align: 'right', render: function (d) { return cell(d.mismatch, 4); } },
      { label: 'Unlabeled', align: 'right', render: function (d) { return cell(d.unlabeled, 8); } },
      { label: 'No price', align: 'right', render: function (d) { return cell(d.noPrice, 3); } },
      { label: 'Known cause', render: function (d) { return d.issue ? '<span class="block max-w-[260px] truncate text-[12px] text-slate-700" title="' + esc(d.issue) + '">' + esc(d.issue) + '</span>' : '<span class="text-mute text-[12px]">—</span>'; } },
      { label: '<span class="sr-only">Actions</span>', align: 'right', render: function (d) { return '<button type="button" data-ri="' + esc(d.provider) + '" class="inline-flex items-center h-8 px-3 rounded border border-line bg-white text-[13px] font-medium text-slate-950 hover:border-slate-400 whitespace-nowrap">Re-import</button>'; } }] });
    var jobs = ui.table({ dense: true, rowClick: false, rows: X.reimports, empty: 'No re-imports yet.', columns: [
      { label: 'Integration', render: function (j) { return two(esc(j.provider), esc(j.reason)); } },
      { label: 'Progress', width: '200px', render: function (j) { var p = Math.round(j.done / j.accounts * 100); return '<span class="flex items-center gap-2"><span class="w-24">' + hbar(p, j.status === 'DONE' ? 'bg-slate-500' : 'bg-sky-600') + '</span><span class="num text-[12px]">' + CF.int(j.done) + ' / ' + CF.int(j.accounts) + '</span></span>'; } },
      { label: 'Numbers changed', align: 'right', render: function (j) { return CF.int(j.changed) + ' accounts'; } },
      { label: 'Started', render: function (j) { return two(CF.ago(j.at), esc(j.by)); } },
      { label: 'Status', render: function (j) { return j.status === 'DONE' ? ui.status('Done', 'good') : j.status === 'PAUSED' ? ui.status('Paused', 'warn') : ui.status('Running', 'info'); } },
      { label: '', align: 'right', render: function (j) { return j.status === 'DONE' ? '' : '<button type="button" data-rip="' + j.id + '" class="text-[13px] font-medium text-slate-700 hover:text-slate-950">' + (j.status === 'RUNNING' ? 'Pause' : 'Resume') + '</button>'; } }] });
    return {
      html: ui.page({ title: 'Data quality', subtitle: 'How clean imported data is, by integration · updated ' + CF.ago(X.quality.lastRun), actions: ui.btn(CF.icon('refresh', 'w-4 h-4') + 'Re-import accounts', { kind: 'primary', data: 'data-rinew' }) }) + figs +
        '<div class="mt-6">' + tbl + '</div><p class="mt-2 text-[12px] text-mute">Quality = 100 minus weighted problem rates. Click an integration for the details behind each number.</p>' +
        '<div class="mt-8">' + block('Re-imports', 'after a parser fix', '', flush(jobs)) + '</div>',
      mount: function (app) {
        app.querySelector('[data-rinew]').addEventListener('click', function () { reimportDrawer(DQ[0].provider, CF.render); });
        app.querySelectorAll('[data-ri]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); reimportDrawer(b.getAttribute('data-ri'), CF.render); }); });
        app.querySelectorAll('[data-rip]').forEach(function (b) { b.addEventListener('click', function () { var j = X.reimports.find(function (x) { return x.id === b.getAttribute('data-rip'); }); j.status = j.status === 'RUNNING' ? 'PAUSED' : 'RUNNING'; CF.save(); CF.render(); if (j.status === 'RUNNING') tick(j); }); });
        app.querySelectorAll('tr[data-dqrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; var d = DQ.find(function (x) { return x.provider === tr.getAttribute('data-dqrow'); }); CF.drawer({ eyebrow: 'Data quality', title: esc(d.provider), subtitle: CF.int(d.accounts) + ' accounts · parser ' + d.parser, body: ui.kv([['Missing cost basis', d.missingBasis + '% · ' + CF.int(Math.round(d.accounts * d.missingBasis / 100)) + ' accounts'], ['Balance mismatch', d.mismatch + '% · usually a missing transaction'], ['Unlabeled transactions', d.unlabeled + '%'], ['Missing prices', d.noPrice + '%'], ['Known cause', d.issue ? esc(d.issue) : 'None recorded']]) + '<p class="mt-4 text-[13px] text-slate-700">After a parser fix ships, re-import the affected accounts so users get corrected numbers without doing anything.</p>', footer: ui.btn('Close', { data: 'data-close' }) + ui.btn('Re-import these accounts', { kind: 'primary', data: 'data-go' }), mount: function (box, close) { box.querySelector('[data-go]').addEventListener('click', function () { close(); setTimeout(function () { reimportDrawer(d.provider, CF.render); }, 50); }); } }); }); });
      }
    };
  }, OPTS('Data quality'));

  /* =========== 5. 1099-DA differences =========== */
  var DA = [
    { ex: 'Coinbase', forms: 4120, matched: 91.2, lines: 2310, diff: 184200, cause: 'Fees included in broker proceeds', share: 64 },
    { ex: 'Kraken', forms: 2210, matched: 86.4, lines: 2980, diff: 241800, cause: 'Trades near midnight dated in UTC', share: 51 },
    { ex: 'Gemini', forms: 640, matched: 93.0, lines: 310, diff: 22100, cause: 'Fees included in broker proceeds', share: 70 },
    { ex: 'Robinhood', forms: 1530, matched: 95.6, lines: 420, diff: 31900, cause: 'Rounding to whole cents', share: 81 },
    { ex: 'Binance.US', forms: 870, matched: 71.8, lines: 3640, diff: 512400, cause: 'Missing transactions in our import', share: 58 },
    { ex: 'PayPal', forms: 410, matched: 97.1, lines: 60, diff: 3900, cause: 'Rounding to whole cents', share: 90 }
  ];
  var CAUSES = ['Fees included in broker proceeds', 'Trades near midnight dated in UTC', 'Missing transactions in our import', 'Cost basis the broker does not know', 'Rounding to whole cents'];
  CF.route('/admin/1099-da', function () {
    var X = S(), forms = DA.reduce(function (s, d) { return s + d.forms; }, 0), matched = DA.reduce(function (s, d) { return s + d.forms * d.matched / 100; }, 0);
    var figs = ui.figures([{ label: 'Forms received', value: CF.int(forms), sub: 'tax year 2025' }, { label: 'Fully matched', value: (matched / forms * 100).toFixed(1) + '%', sub: CF.int(Math.round(matched)) + ' forms' }, { label: 'Lines with a difference', value: CF.int(DA.reduce(function (s, d) { return s + d.lines; }, 0)) }, { label: 'Total difference', value: CF.money(DA.reduce(function (s, d) { return s + d.diff; }, 0), { whole: true }), sub: 'in proceeds' }]);
    var rows = DA.slice().sort(function (a, b) { return a.matched - b.matched; });
    var tbl = ui.table({ minW: '960px', rows: rows, rowAttrs: function (d) { return 'data-darow="' + esc(d.ex) + '"'; }, columns: [
      { label: 'Broker', render: function (d) { return two(esc(d.ex), CF.int(d.forms) + ' forms', 'font-medium text-slate-950'); } },
      { label: 'Fully matched', width: '170px', render: function (d) { return '<span class="flex items-center gap-2"><span class="w-20">' + hbar(d.matched, d.matched < 80 ? 'bg-red-600' : d.matched < 90 ? 'bg-amber-500' : 'bg-slate-500') + '</span><span class="num text-slate-950">' + d.matched + '%</span></span>'; } },
      { label: 'Lines different', align: 'right', render: function (d) { return CF.int(d.lines); } },
      { label: 'Difference', align: 'right', render: function (d) { return CF.money(d.diff, { whole: true }); } },
      { label: 'Main cause', render: function (d) { return two(esc(d.cause), d.share + '% of differences'); } },
      { label: 'Status', render: function (d) { var k = X.daKnown[d.ex]; return k ? (k.type === 'ISSUE' ? ui.status('Engineering · ' + k.ref, 'info') : ui.status('Explained to users', 'good')) : d.matched < 80 ? ui.status('Investigate', 'bad') : ui.status('Normal', 'muted'); } }] });
    return {
      html: ui.page({ title: '1099-DA differences', subtitle: 'Where brokers’ forms and our numbers disagree, across all users · tax year 2025' }) + figs + '<div class="mt-6">' + tbl + '</div><p class="mt-2 text-[12px] text-mute">A low match rate on one broker usually means a problem in how we read that broker’s data, not a user mistake. Click a broker to see the causes.</p>',
      mount: function (app) {
        app.querySelectorAll('tr[data-darow]').forEach(function (tr) { tr.addEventListener('click', function () {
          var d = DA.find(function (x) { return x.ex === tr.getAttribute('data-darow'); }), rest = 100 - d.share, others = CAUSES.filter(function (c) { return c !== d.cause; }).slice(0, 3);
          var split = [[d.cause, d.share]].concat(others.map(function (c, i) { return [c, Math.round(rest * [0.55, 0.3, 0.15][i])]; }));
          CF.drawer({ eyebrow: '1099-DA · 2025', title: esc(d.ex), subtitle: CF.int(d.forms) + ' forms · ' + d.matched + '% fully matched', wide: true,
            body: '<h3 class="text-[13px] font-semibold text-slate-950 mb-2">Why lines differ</h3><ul class="border border-line rounded divide-y divide-line">' + split.map(function (s) { return '<li class="grid grid-cols-[minmax(0,1fr)_120px_48px] items-center gap-3 px-3 py-2 text-[13px]"><span class="text-slate-950">' + esc(s[0]) + '</span><span>' + hbar(s[1], 'bg-slate-600') + '</span><span class="text-right num">' + s[1] + '%</span></li>'; }).join('') + '</ul>' +
              '<p class="mt-4 text-[13px] text-slate-700">Expected differences (fees, rounding) are explained to users automatically on their 1099-DA page. Unexpected ones (missing transactions, date shifts) usually need an engineering fix and a re-import.</p>',
            footer: ui.btn('Explain to users', { data: 'data-known' }) + ui.btn('Re-import ' + esc(d.ex), { data: 'data-ri' }) + ui.btn('Send to engineering', { kind: 'primary', data: 'data-eng' }),
            mount: function (box, close) {
              box.querySelector('[data-known]').addEventListener('click', function () { X.daKnown[d.ex] = { type: 'KNOWN' }; log('Marked 1099-DA difference as explained', d.ex + ' · ' + d.cause); close(); CF.render(); CF.toast('Users now see an explanation on their 1099-DA page'); });
              box.querySelector('[data-ri]').addEventListener('click', function () { close(); setTimeout(function () { CF.go('/admin/data-quality'); }, 30); });
              box.querySelector('[data-eng]').addEventListener('click', function () { var ref = 'ENG-' + (440 + Object.keys(X.daKnown).length); X.daKnown[d.ex] = { type: 'ISSUE', ref: ref }; log('Sent 1099-DA difference to engineering', d.ex + ' · ' + ref); close(); CF.render(); CF.toast(ref + ' created for engineering'); });
            } });
        }); });
      }
    };
  }, OPTS('1099-DA differences'));

  /* =========== 6. Tax test cases =========== */
  function latestVersion() { var r = CF.admin3 ? CF.admin3().releases : []; return (r[0] || { version: '3.5.0' }).version; }
  function runTests(v) { var T = S().tests; T.forEach(function (t) { t.last[v] = t.id === 'tc3' && v >= '3.5.0' && !t.accepted ? 'FAIL' : 'PASS'; if (t.id === 'tc3' && t.last[v] === 'FAIL') t.diffNote = 'Expected no gain or loss. Got a $14.20 short-term loss: the dual-basis rule picked the giver’s basis for the loss side.'; }); S().testRuns = S().testRuns || {}; S().testRuns[v] = new Date().toISOString(); CF.save(); }
  CF.engineGate = function (r) {
    var T = S().tests, ran = (S().testRuns || {})[r.version], failing = T.filter(function (t) { return t.last[r.version] === 'FAIL'; });
    if (ran && !failing.length) return true;
    CF.drawer({ eyebrow: 'Tax engine ' + esc(r.version), title: ran ? 'Test cases are failing' : 'Run the test cases first', body: '<p class="text-[13px] text-slate-700">' + (ran ? plural(failing.length, 'test case') + ' failed on ' + esc(r.version) + '. A release can only roll out when every test passes, so no user gets wrong numbers.' : 'Every release must pass the ' + plural(T.length, 'tax test case') + ' before it reaches users.') + '</p>' + (failing.length ? '<ul class="mt-3 border border-line rounded divide-y divide-line">' + failing.map(function (t) { return '<li class="px-3 py-2 text-[13px]"><span class="block font-medium text-slate-950">' + esc(t.name) + '</span><span class="block text-[12px] text-mute">' + esc(t.diffNote || '') + '</span></li>'; }).join('') + '</ul>' : ''),
      footer: ui.btn('Close', { data: 'data-close' }) + ui.btn(ran ? 'Open test cases' : 'Run test cases', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { close(); CF.go('/admin/tests?version=' + encodeURIComponent(r.version) + (ran ? '' : '&run=1')); }); } });
    return false;
  };
  CF.route('/admin/tests', function (p, q) {
    q = q || {};
    var X = S(), T = X.tests, versions = (CF.admin3 ? CF.admin3().releases.map(function (r) { return r.version; }) : ['3.5.0', '3.4.0']), v = versions.indexOf(q.version) >= 0 ? q.version : versions[0];
    if (q.run === '1') { runTests(v); setTimeout(function () { location.hash = '/admin/tests?version=' + encodeURIComponent(v); }, 0); }
    var ran = (X.testRuns || {})[v], pass = T.filter(function (t) { return t.last[v] === 'PASS'; }).length, failN = T.filter(function (t) { return t.last[v] === 'FAIL'; }).length;
    var vtabs = ui.tabs(versions.map(function (x) { return { key: x, label: 'Engine ' + x, href: '#/admin/tests?version=' + encodeURIComponent(x) }; }), v);
    var banner = !ran && !T.some(function (t) { return t.last[v]; }) ? ui.banner('info', 'Not run on ' + esc(v) + ' yet. Rollout stays blocked until every case passes.', ui.btn('Run all now', { size: 'sm', kind: 'primary', data: 'data-runall' })) : failN ? ui.banner('warn', '<strong>' + plural(failN, 'case') + ' failing on ' + esc(v) + '.</strong> Rollout is blocked until they pass or an expert accepts the new result.') : ui.banner('info', 'All ' + T.length + ' cases pass on ' + esc(v) + '. This release can roll out.');
    var tbl = ui.table({ minW: '920px', rows: T, rowAttrs: function (t) { return 'data-tcrow="' + t.id + '"'; }, columns: [
      { label: 'Scenario', render: function (t) { return two(esc(t.name), esc(t.area), 'font-medium text-slate-950'); } },
      { label: 'Expected result', render: function (t) { return '<span class="text-slate-700">' + esc(t.expect) + '</span>'; } },
      { label: 'On ' + esc(v), render: function (t) { var r = t.last[v]; return r === 'PASS' ? ui.status('Pass', 'good') : r === 'FAIL' ? ui.status('Fail', 'bad') : ui.status('Not run', 'muted'); } },
      { label: 'Previous', render: function (t) { var pv = versions[versions.indexOf(v) + 1]; var r = pv ? t.last[pv] : null; return r ? '<span class="text-[12px] text-mute">' + esc(pv) + ': ' + (r === 'PASS' ? 'pass' : 'fail') + '</span>' : '<span class="text-mute">—</span>'; } }, dotsCol('data-tc')] });
    return {
      html: ui.page({ title: 'Tax test cases', subtitle: 'Known scenarios with the correct answer · every engine release must pass them before rollout', actions: ui.btn('Add test case', { data: 'data-tcnew' }) + ui.btn(CF.icon('refresh', 'w-4 h-4') + 'Run all on ' + esc(v), { kind: 'primary', data: 'data-runall2' }), tabs: vtabs }) + '<div class="mb-4">' + banner + '</div>' + ui.figures([{ label: 'Cases', value: CF.int(T.length) }, { label: 'Passing', value: CF.int(pass) }, { label: 'Failing', value: CF.int(failN), tone: failN ? 'loss' : null }, { label: 'Last run', value: ran ? CF.ago(ran) : 'Never' }]) + '<div class="mt-6">' + tbl + '</div>',
      mount: function (app) {
        function run() { runTests(v); log('Ran tax test cases', v); CF.render(); var f = T.filter(function (t) { return t.last[v] === 'FAIL'; }).length; CF.toast(f ? plural(f, 'case') + ' failing' : 'All cases pass'); }
        app.querySelectorAll('[data-runall], [data-runall2]').forEach(function (b) { b.addEventListener('click', run); });
        function edit(t) { CF.drawer({ eyebrow: 'Tax test cases', title: t ? 'Edit test case' : 'Add test case', body: '<form class="space-y-4">' + ui.field('Scenario', '<input name="name" class="cf-input" value="' + esc(t ? t.name : '') + '" placeholder="e.g. Sale of airdropped tokens">') + ui.field('Area', '<input name="area" class="cf-input" value="' + esc(t ? t.area : '') + '" placeholder="e.g. Income">') + ui.field('Expected result', '<input name="expect" class="cf-input" value="' + esc(t ? t.expect : '') + '" placeholder="What the engine must produce">', 'Written by a tax expert. Attach the input transactions as a CSV in the real system.') + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = CF.formData(box.querySelector('form')); if (!(d.name || '').trim() || !(d.expect || '').trim()) return fail(box, 'Add the scenario and the expected result.'); if (t) { t.name = d.name.trim(); t.area = d.area.trim(); t.expect = d.expect.trim(); } else T.push({ id: 'tc' + Date.now(), name: d.name.trim(), area: d.area.trim() || 'Other', expect: d.expect.trim(), last: {} }); log(t ? 'Edited test case' : 'Added test case', d.name.trim()); close(); CF.render(); }); } }); }
        app.querySelector('[data-tcnew]').addEventListener('click', function () { edit(null); });
        function detail(t) { CF.drawer({ eyebrow: esc(t.area), title: esc(t.name), body: ui.kv([['Expected', esc(t.expect)], ['On ' + esc(v), t.last[v] === 'PASS' ? 'Pass' : t.last[v] === 'FAIL' ? 'Fail' : 'Not run'], t.diffNote && t.last[v] === 'FAIL' ? ['What happened', esc(t.diffNote)] : null, t.note ? ['Note', esc(t.note)] : null]), footer: (t.last[v] === 'FAIL' ? ui.btn('Accept new result', { data: 'data-acc' }) : '') + ui.btn('Edit', { data: 'data-ed' }) + ui.btn('Close', { kind: 'primary', data: 'data-close' }), mount: function (box, close) { box.querySelector('[data-ed]').addEventListener('click', function () { close(); setTimeout(function () { edit(t); }, 50); }); var a = box.querySelector('[data-acc]'); if (a) a.addEventListener('click', function () { close(); setTimeout(function () { CF.drawer({ eyebrow: esc(t.name), title: 'Accept the new result?', body: '<p class="text-[13px] text-slate-700">Only do this when a tax expert agrees the new engine is right and the old expectation was wrong. The expected result is updated and the reason is kept.</p><div class="mt-4">' + ui.field('Reason', '<textarea name="why" rows="3" class="cf-input"></textarea>') + '</div>' + errP(), footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Accept', { kind: 'primary', data: 'data-ok' }), mount: function (b2, c2) { b2.querySelector('[data-ok]').addEventListener('click', function () { var w = (b2.querySelector('[name=why]').value || '').trim(); if (!w) return fail(b2, 'Explain why the new result is correct.'); t.accepted = true; t.last[v] = 'PASS'; t.note = 'New result accepted for ' + v + ': ' + w; log('Accepted new test result', t.name + ' · ' + v); c2(); CF.render(); }); } }); }, 50); }); } }); }
        app.querySelectorAll('tr[data-tcrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; detail(T.find(function (t) { return t.id === tr.getAttribute('data-tcrow'); })); }); });
        app.querySelectorAll('[data-tc]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var t = T.find(function (x) { return x.id === b.getAttribute('data-tc'); }); CF.menu(b, [{ label: 'View', onClick: function () { detail(t); } }, { label: 'Edit', onClick: function () { edit(t); } }, '-', { label: 'Delete', danger: true, onClick: function () { CF.confirm('Delete this test case?', 'Future releases will no longer be checked against it.', 'Delete', function () { X.tests = T.filter(function (x) { return x !== t; }); log('Deleted test case', t.name); CF.render(); }, true); } }]); }); });
      }
    };
  }, OPTS('Tax test cases'));

  /* =========== 7. Webhooks =========== */
  var WH_ST = { DELIVERED: ['Delivered', 'good'], FAILED: ['Failed', 'bad'], RETRYING: ['Retrying', 'warn'] };
  CF.route('/admin/webhooks', function (p, q) {
    q = q || {};
    var X = S(), all = X.webhooks, src = q.source || '', st = WH_ST[q.status] ? q.status : '';
    var rows = all.filter(function (w) { return (!src || w.source === src) && (!st || w.status === st); });
    var sources = []; all.forEach(function (w) { if (sources.indexOf(w.source) < 0) sources.push(w.source); });
    var ok = all.filter(function (w) { return w.status === 'DELIVERED'; }).length, failed = all.filter(function (w) { return w.status === 'FAILED'; });
    var figs = ui.figures([{ label: 'Delivered (24h)', value: (ok / all.length * 100).toFixed(1) + '%', sub: CF.int(all.length) + ' events' }, { label: 'Failed', value: CF.int(failed.length), tone: failed.length ? 'loss' : null, sub: 'after 5 attempts' }, { label: 'Retrying', value: CF.int(all.filter(function (w) { return w.status === 'RETRYING'; }).length) }, { label: 'Median time', value: '140 ms' }]);
    function href(o) { var s = Object.assign({ source: src || null, status: st || null }, o); var qs = Object.keys(s).filter(function (k) { return s[k]; }).map(function (k) { return k + '=' + s[k]; }).join('&'); return '#/admin/webhooks' + (qs ? '?' + qs : ''); }
    var bar = '<div class="flex flex-wrap items-center gap-2 mb-3">' + chip('Source', src || 'All', 'data-whsrc', !!src) + chip('Status', st ? WH_ST[st][0] : 'All', 'data-whst', !!st) + (src || st ? '<a href="#/admin/webhooks" class="h-9 px-2 inline-flex items-center text-[13px] font-medium text-mute hover:text-slate-950">Clear</a>' : '') + '<span class="ml-auto text-[13px] text-mute">Newest first · kept 30 days</span></div>';
    var tbl = ui.table({ minW: '960px', rows: rows, rowAttrs: function (w) { return 'data-whrow="' + w.id + '"'; }, empty: 'No events match.', columns: [
      { label: 'Received', render: function (w) { return two(CF.dateTime(w.at), CF.ago(w.at)); } },
      { label: 'Source', render: function (w) { return esc(w.source); } },
      { label: 'Event', render: function (w) { return two('<span class="font-mono text-[12px]">' + esc(w.type) + '</span>', esc(w.ref)); } },
      { label: 'Status', render: function (w) { var s = WH_ST[w.status]; return two(ui.status(s[0], s[1]), 'HTTP ' + w.code + ' · ' + plural(w.attempts, 'attempt')); } },
      { label: 'Time', align: 'right', render: function (w) { return w.ms >= 10000 ? '<span class="text-red-700">Timed out</span>' : w.ms + ' ms'; } }, dotsCol('data-wh')] });
    return {
      html: ui.page({ title: 'Webhooks', subtitle: 'Events from Paddle, exchanges and email providers · failed events can be replayed', actions: failed.length ? ui.btn('Replay ' + plural(failed.length, 'failed event'), { kind: 'primary', data: 'data-whall' }) : '' }) + figs + '<div class="mt-6">' + bar + tbl + '</div>',
      mount: function (app) {
        function replay(ws) { ws.forEach(function (w) { w.status = 'DELIVERED'; w.attempts++; w.code = 200; w.ms = 120; }); log('Replayed webhooks', plural(ws.length, 'event')); CF.render(); CF.toast(plural(ws.length, 'event') + ' replayed · all delivered'); }
        var all2 = app.querySelector('[data-whall]'); if (all2) all2.addEventListener('click', function () { CF.confirm('Replay ' + plural(failed.length, 'failed event') + '?', 'Each event is processed again. Handlers are idempotent, so nothing is applied twice.', 'Replay', function () { replay(failed); }); });
        app.querySelector('[data-whsrc]').addEventListener('click', function (e) { CF.menu(e.currentTarget, [{ label: 'All sources', onClick: function () { location.hash = href({ source: null }).slice(1); } }].concat(sources.map(function (s) { return { label: s, meta: CF.int(all.filter(function (w) { return w.source === s; }).length), onClick: function () { location.hash = href({ source: s }).slice(1); } }; }))); });
        app.querySelector('[data-whst]').addEventListener('click', function (e) { CF.menu(e.currentTarget, [{ label: 'All', onClick: function () { location.hash = href({ status: null }).slice(1); } }].concat(Object.keys(WH_ST).map(function (k) { return { label: WH_ST[k][0], meta: CF.int(all.filter(function (w) { return w.status === k; }).length), onClick: function () { location.hash = href({ status: k }).slice(1); } }; }))); });
        function detail(w) { var payload = JSON.stringify({ event_id: w.ref, event_type: w.type, occurred_at: w.at, data: w.source === 'Paddle' ? { subscription_id: w.ref, status: 'active', customer_id: 'ctm_01h' + w.id } : { account: 'acc_' + w.id, items: 1 } }, null, 2); CF.drawer({ eyebrow: esc(w.source), title: esc(w.type), subtitle: CF.dateTime(w.at) + ' · ' + plural(w.attempts, 'attempt'), wide: true, body: ui.kv([['Status', WH_ST[w.status][0] + ' · HTTP ' + w.code], ['Reference', esc(w.ref)], ['Handler time', w.ms >= 10000 ? 'Timed out after 10 s' : w.ms + ' ms'], w.status !== 'DELIVERED' ? ['Last error', w.code === 401 ? 'Signature check failed: secret was rotated' : w.code === 500 ? 'Handler error: subscription not found' : 'Service unavailable, will retry'] : null]) + '<h3 class="mt-5 mb-2 text-[13px] font-semibold text-slate-950">Payload</h3><pre class="text-[12px] font-mono bg-wash border border-line rounded p-3 overflow-x-auto">' + esc(payload) + '</pre>', footer: ui.btn('Copy payload', { data: 'data-cp' }) + ui.btn('Replay', { kind: 'primary', data: 'data-rp' }), mount: function (box, close) { box.querySelector('[data-cp]').addEventListener('click', function () { CF.copy ? CF.copy(payload) : CF.toast('Copied'); }); box.querySelector('[data-rp]').addEventListener('click', function () { close(); replay([w]); }); } }); }
        app.querySelectorAll('tr[data-whrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; detail(all.find(function (w) { return w.id === tr.getAttribute('data-whrow'); })); }); });
        app.querySelectorAll('[data-wh]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var w = all.find(function (x) { return x.id === b.getAttribute('data-wh'); }); CF.menu(b, [{ label: 'View payload', onClick: function () { detail(w); } }, { label: 'Replay', onClick: function () { replay([w]); } }]); }); });
      }
    };
  }, OPTS('Webhooks'));

  /* =========== 8. Report builds =========== */
  CF.route('/admin/report-builds', function (p, q) {
    q = q || {};
    var X = S(), all = X.reports, only = q.status === 'FAILED' ? 'FAILED' : '';
    var rows = all.filter(function (r) { return !only || r.status === 'FAILED'; });
    var done = all.filter(function (r) { return r.status === 'DONE'; }), times = done.map(function (r) { return r.ms; }).sort(function (a, b) { return a - b; });
    var p95 = times[Math.floor(times.length * 0.95)] || 0, failed = all.filter(function (r) { return r.status === 'FAILED'; });
    var figs = ui.figures([{ label: 'Reports built (24h)', value: CF.int(all.length) }, { label: 'Failed', value: CF.int(failed.length), sub: (failed.length / all.length * 100).toFixed(1) + '%', tone: failed.length ? 'loss' : null }, { label: 'Median time', value: (times[Math.floor(times.length / 2)] / 1000).toFixed(1) + ' s' }, { label: 'Slowest 5%', value: (p95 / 1000).toFixed(1) + ' s', sub: p95 > 15000 ? 'above the 15 s target' : 'within target', tone: p95 > 15000 ? 'loss' : null }]);
    var tabs = ui.tabs([{ key: '', label: 'All builds', count: all.length, href: '#/admin/report-builds' }, { key: 'FAILED', label: 'Failed', count: failed.length, href: '#/admin/report-builds?status=FAILED' }], only);
    var tbl = ui.table({ minW: '900px', rows: rows, rowClick: false, empty: 'No failed builds.', columns: [
      { label: 'Started', render: function (r) { return two(CF.dateTime(r.at), CF.ago(r.at)); } },
      { label: 'Report', render: function (r) { return two(esc(r.kind), 'Tax year ' + r.year + ' · ' + CF.int(r.rows) + ' rows'); } },
      { label: 'User', render: function (r) { return esc(r.user); } },
      { label: 'Time', align: 'right', render: function (r) { return r.status === 'FAILED' ? '<span class="text-mute">—</span>' : '<span class="num ' + (r.ms > 15000 ? 'text-amber-800 font-medium' : 'text-slate-700') + '">' + (r.ms / 1000).toFixed(1) + ' s</span>'; } },
      { label: 'Result', render: function (r) { return r.status === 'FAILED' ? two(ui.status('Failed', 'bad'), '<span class="text-red-700">' + esc(r.error) + '</span>') : ui.status(r.ms > 15000 ? 'Slow' : 'Built', r.ms > 15000 ? 'warn' : 'good'); } },
      { label: '', align: 'right', render: function (r) { return r.status === 'FAILED' ? '<button type="button" data-rbretry="' + r.id + '" class="inline-flex items-center h-8 px-3 rounded border border-line bg-white text-[13px] font-medium text-slate-950 hover:border-slate-400">Retry</button>' : ''; } }] });
    return {
      html: ui.page({ title: 'Report builds', subtitle: 'Form 8949, Schedule D, CPA packages and exports · watch this closely in tax season', actions: failed.length ? ui.btn('Retry all failed', { kind: 'primary', data: 'data-rball' }) : '', tabs: tabs }) + figs + '<div class="mt-6">' + tbl + '</div>',
      mount: function (app) {
        function retry(rs) { rs.forEach(function (r) { r.status = 'DONE'; r.ms = 6200; r.error = ''; }); log('Retried report builds', plural(rs.length, 'build')); CF.render(); CF.toast(plural(rs.length, 'report') + ' rebuilt · users notified their download is ready'); }
        var a = app.querySelector('[data-rball]'); if (a) a.addEventListener('click', function () { retry(failed); });
        app.querySelectorAll('[data-rbretry]').forEach(function (b) { b.addEventListener('click', function () { retry([all.find(function (r) { return r.id === b.getAttribute('data-rbretry'); })]); }); });
      }
    };
  }, OPTS('Report builds'));

  /* =========== 9. Integration requests =========== */
  var IR_ST = { UNDER_REVIEW: ['Under review', 'muted'], PLANNED: ['Planned', 'info'], IN_PROGRESS: ['In progress', 'info'], SHIPPED: ['Shipped', 'good'], WONT_DO: ['Won’t do', 'muted'] };
  CF.route('/admin/integration-requests', function (p, q) {
    q = q || {};
    var X = S(), all = X.requests, tab = q.tab === 'DONE' ? 'DONE' : 'OPEN';
    var churn = CF.churn ? CF.churn().records.filter(function (r) { return r.reason === 'MISSING'; }).length : 0;
    var rows = all.filter(function (r) { return tab === 'OPEN' ? ['SHIPPED', 'WONT_DO'].indexOf(r.status) < 0 : ['SHIPPED', 'WONT_DO'].indexOf(r.status) >= 0; }).sort(function (a, b) { return b.count - a.count; });
    var tabs = ui.tabs([{ key: 'OPEN', label: 'Open', count: all.filter(function (r) { return ['SHIPPED', 'WONT_DO'].indexOf(r.status) < 0; }).length, href: '#/admin/integration-requests' }, { key: 'DONE', label: 'Shipped or declined', count: all.filter(function (r) { return ['SHIPPED', 'WONT_DO'].indexOf(r.status) >= 0; }).length, href: '#/admin/integration-requests?tab=DONE' }], tab);
    var plan = function (id) { return (CF.db.plans.find(function (p0) { return p0.id === id; }) || {}).price || 55; };
    var tbl = ui.table({ minW: '920px', rows: rows, rowAttrs: function (r) { return 'data-irrow="' + r.id + '"'; }, empty: 'Nothing here.', columns: [
      { label: 'Integration', render: function (r) { return two(esc(r.name), r.kind, 'font-medium text-slate-950'); } },
      { label: 'Requests', align: 'right', render: function (r) { return two(CF.int(r.count), CF.int(r.paying) + ' paying'); } },
      { label: 'Revenue asking', align: 'right', render: function (r) { return CF.money(r.paying * plan('STANDARD'), { whole: true }) + '<span class="text-mute"> / yr</span>'; } },
      { label: 'Status', render: function (r) { var s = IR_ST[r.status]; return two(ui.status(s[0], s[1]), r.eta ? 'Target ' + new Date(r.eta + '-15T12:00:00Z').toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : r.note ? esc(r.note) : ''); } },
      { label: 'Requesters told', render: function (r) { return r.notified ? ui.status('Notified', 'good') : '<span class="text-mute">Not yet</span>'; } }, dotsCol('data-ir')] });
    return {
      html: ui.page({ title: 'Integration requests', subtitle: 'Exchanges, wallets and chains users ask for · from support, cancellations and the add-account search', actions: ui.btn(CF.icon('plus', 'w-4 h-4') + 'Add request', { kind: 'primary', data: 'data-irnew' }), tabs: tabs }) +
        (churn ? '<div class="mb-4">' + ui.banner('info', plural(churn, 'customer') + ' canceled in the last 90 days because an integration was missing.', ui.btn('See cancellations', { size: 'sm', href: '#/admin/cancellations?reason=MISSING' })) + '</div>' : '') + tbl,
      mount: function (app) {
        function find(id) { return all.find(function (r) { return r.id === id; }); }
        function status(r, k) { var go = function (eta) { r.status = k; if (eta !== undefined) r.eta = eta; log('Changed integration request status', r.name + ' → ' + IR_ST[k][0]); CF.render(); if (k === 'SHIPPED' && !r.notified) CF.toast('Shipped · you can now notify ' + CF.int(r.count) + ' requesters'); }; if (k === 'PLANNED' || k === 'IN_PROGRESS') { CF.drawer({ eyebrow: esc(r.name), title: IR_ST[k][0], body: ui.field('Target month', '<input type="month" name="eta" class="cf-input" value="' + (r.eta || '') + '">', 'Shown to requesters as an estimate, not a promise.'), footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { close(); go(box.querySelector('[name=eta]').value); }); } }); } else go(); }
        function notify(r) { emailDrawer({ to: CF.int(r.count) + ' requesters', title: 'Tell requesters', subject: r.status === 'SHIPPED' ? r.name + ' is now supported in CoinFetchr' : 'An update on ' + r.name, body: r.status === 'SHIPPED' ? 'Hi,\n\nYou asked us to support ' + r.name + '. It is live now: open Accounts → Add account and search for it.\n\nThanks for asking — it helped us decide what to build.\n\nThe CoinFetchr team' : 'Hi,\n\nYou asked us to support ' + r.name + '. ' + (r.status === 'WONT_DO' ? 'We looked into it and cannot support it right now' + (r.note ? ': ' + r.note : '.') + ' You can still import a CSV from Transactions → Import.' : 'It is ' + IR_ST[r.status][0].toLowerCase() + (r.eta ? ', aiming for ' + r.eta : '') + '. We will email you when it is live.') + '\n\nThe CoinFetchr team', cta: 'Send to ' + CF.int(r.count), onSend: function () { r.notified = true; log('Notified integration requesters', r.name + ' · ' + r.count); CF.render(); CF.toast('Emails queued for ' + CF.int(r.count) + ' people'); } }); }
        app.querySelector('[data-irnew]').addEventListener('click', function () { CF.drawer({ eyebrow: 'Integration requests', title: 'Add request', body: '<form class="space-y-4">' + ui.field('Name', '<input name="name" class="cf-input" placeholder="e.g. Hyperliquid">') + ui.field('Type', ui.select('kind', ['Exchange', 'Wallet', 'Blockchain'].map(function (x) { return { value: x, label: x }; }), 'Exchange')) + ui.field('Requests so far', '<input name="count" type="number" min="1" class="cf-input" value="1">') + errP() + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Add', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = CF.formData(box.querySelector('form')), n = (d.name || '').trim(); if (!n) return fail(box, 'Enter the integration name.'); var dup = all.find(function (r) { return r.name.toLowerCase() === n.toLowerCase(); }); if (dup) { dup.count += Number(d.count) || 1; close(); CF.render(); CF.toast('Added to the existing request for ' + dup.name); return; } all.push({ id: 'ir' + Date.now(), name: n, kind: d.kind, count: Number(d.count) || 1, paying: 0, status: 'UNDER_REVIEW', eta: '', notified: false }); log('Added integration request', n); close(); CF.render(); }); } }); });
        function merge(r) { CF.menu(document.querySelector('[data-ir="' + r.id + '"]'), [{ header: 'Merge “' + esc(r.name) + '” into' }].concat(all.filter(function (x) { return x !== r; }).map(function (x) { return { label: x.name, meta: CF.int(x.count), onClick: function () { x.count += r.count; x.paying += r.paying; X.requests = all.filter(function (y) { return y !== r; }); log('Merged integration requests', r.name + ' → ' + x.name); CF.render(); CF.toast('Merged into ' + x.name); } }; }))); }
        app.querySelectorAll('tr[data-irrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; var r = find(tr.getAttribute('data-irrow')); CF.drawer({ eyebrow: r.kind, title: esc(r.name), body: ui.kv([['Requests', CF.int(r.count) + ' (' + CF.int(r.paying) + ' paying customers)'], ['Status', IR_ST[r.status][0] + (r.eta ? ' · target ' + r.eta : '')], ['Requesters told', r.notified ? 'Yes' : 'Not yet'], r.note ? ['Note', esc(r.note)] : null]), footer: ui.btn('Close', { data: 'data-close' }) + ui.btn('Email requesters', { kind: 'primary', data: 'data-nt' }), mount: function (box, close) { box.querySelector('[data-nt]').addEventListener('click', function () { close(); setTimeout(function () { notify(r); }, 50); }); } }); }); });
        app.querySelectorAll('[data-ir]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var r = find(b.getAttribute('data-ir')); CF.menu(b, [{ header: 'Set status' }].concat(Object.keys(IR_ST).map(function (k) { return { label: IR_ST[k][0], meta: r.status === k ? 'Current' : '', onClick: function () { status(r, k); } }; })).concat(['-', { label: 'Email requesters', onClick: function () { notify(r); } }, { label: 'Merge into another request', onClick: function () { setTimeout(function () { merge(r); }, 30); } }])); }); });
      }
    };
  }, OPTS('Integration requests'));

  /* =========== 10. New tax year checklist =========== */
  function checklist(year) {
    var X = S(); X.taxYear = X.taxYear || {};
    if (!X.taxYear[year]) {
      var due = function (m, d) { return year + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d; };
      X.taxYear[year] = [
        ['Tax rules', 'Enter ' + year + ' brackets, standard deduction and long-term rate thresholds', 'Tax rules', '/admin/tax-rules', due(11, 15), true],
        ['Tax rules', 'Update the net investment income tax and state rates', 'Tax rules', '/admin/tax-rules', due(11, 30), false],
        ['Forms', 'Load the ' + year + ' Form 8949 and Schedule D revisions', 'Tax rules', '/admin/tax-rules', due(12, 1), false],
        ['Forms', 'Confirm the 1099-DA file format brokers will send for ' + year, 'Tax rules', '/admin/tax-rules', due(12, 10), false],
        ['Engine', 'Add test cases for every rule that changed', 'Tax test cases', '/admin/tests', due(12, 10), false],
        ['Engine', 'Release the engine for ' + year + ' and pass all test cases', 'Engine releases', '/admin/engine', due(12, 20), false],
        ['Brokers', 'Record when each exchange will send its 1099-DA', 'Integrations', '/admin/integrations', due(12, 20), false],
        ['Product', 'Turn on ' + year + ' deadlines, reminders and in-app dates', 'Announcements', '/admin/announcements', due(12, 30), false],
        ['Product', 'Schedule the “your ' + year + ' tax year is open” email', 'Emails', '/admin/emails', due(12, 30), false],
        ['Capacity', 'Set tax season dates and sync priority', 'System settings', '/admin/system?tab=capacity', due(12, 31), false],
        ['Support', 'Update saved replies and help articles for ' + year, 'Content', '/admin/content', due(12, 31), false],
        ['Support', 'Plan extra support hours for February to April', 'Support', '/admin/support', due(12, 31), false]
      ].map(function (r, i) { return { id: 'ty' + i, group: r[0], task: r[1], where: r[2], href: r[3], due: r[4], done: r[5], owner: i % 3 === 0 ? 'sam.rivera@coinfetchr.com' : i % 3 === 1 ? 'jordan.ellis@coinfetchr.com' : 'alex.morgan@example.com', doneAt: r[5] ? iso(4) : null }; });
      CF.save();
    }
    return X.taxYear[year];
  }
  CF.route('/admin/tax-year', function (p, q) {
    q = q || {};
    var year = ['2026', '2027'].indexOf(q.year) >= 0 ? Number(q.year) : 2026, L = checklist(year), done = L.filter(function (x) { return x.done; }).length;
    var today = CF.NOW.slice(0, 10), late = L.filter(function (x) { return !x.done && x.due < today; }).length;
    var groups = []; L.forEach(function (x) { var g = groups.find(function (y) { return y.k === x.group; }); if (!g) groups.push(g = { k: x.group, rows: [] }); g.rows.push(x); });
    var tabs = ui.tabs([{ key: '2026', label: 'Tax year 2026', href: '#/admin/tax-year' }, { key: '2027', label: 'Tax year 2027', href: '#/admin/tax-year?year=2027' }], String(year));
    var html = ui.page({ title: 'New tax year', subtitle: 'Everything to do before users start filing for a new year', tabs: tabs }) +
      '<div class="bg-white border border-line rounded p-4 mb-6 flex flex-wrap items-center gap-6"><div class="flex-1 min-w-[220px]"><p class="text-[13px] text-mute">' + done + ' of ' + L.length + ' done' + (late ? ' · <span class="text-red-700 font-medium">' + late + ' overdue</span>' : '') + '</p><div class="mt-2">' + hbar(done / L.length * 100, 'bg-slate-950') + '</div></div><p class="text-[13px] text-slate-700">Users can start ' + year + ' on January 1, ' + (year + 1) + '. Brokers send 1099-DA by February 17.</p></div>' +
      '<div class="space-y-6">' + groups.map(function (g) { return block(g.k, g.rows.filter(function (x) { return x.done; }).length + ' of ' + g.rows.length, '', '<ul class="divide-y divide-line">' + g.rows.map(function (x) { var overdue = !x.done && x.due < today; return '<li class="flex flex-wrap items-center gap-3 px-4 py-3"><input type="checkbox" data-ty="' + x.id + '" class="w-4 h-4 accent-slate-900"' + (x.done ? ' checked' : '') + ' aria-label="Done"><span class="flex-1 min-w-[260px]"><span class="block text-[14px] ' + (x.done ? 'text-mute line-through' : 'text-slate-950') + '">' + esc(x.task) + '</span><span class="block text-[12px] text-mute">' + esc(x.owner) + (x.done && x.doneAt ? ' · done ' + CF.date(x.doneAt) : '') + '</span></span><span class="text-[12px] whitespace-nowrap ' + (overdue ? 'text-red-700 font-medium' : 'text-mute') + '">' + (overdue ? 'Overdue · ' : 'Due ') + CF.date(x.due + 'T12:00:00Z') + '</span><a href="#' + x.href + '" class="inline-flex items-center h-8 px-3 rounded border border-line bg-white text-[13px] font-medium text-slate-950 hover:border-slate-400 whitespace-nowrap">Open ' + esc(x.where) + '</a></li>'; }).join('') + '</ul>'); }).join('') + '</div>';
    return { html: html, mount: function (app) { app.querySelectorAll('[data-ty]').forEach(function (c) { c.addEventListener('change', function () { var x = L.find(function (y) { return y.id === c.getAttribute('data-ty'); }); x.done = c.checked; x.doneAt = c.checked ? new Date().toISOString() : null; log((c.checked ? 'Completed' : 'Reopened') + ' tax year task', year + ' · ' + x.task); CF.render(); }); }); } };
  }, OPTS('New tax year'));

  /* =========== 6b. Risk: sign-in reports + risky keys =========== */
  CF.reportSignin = function (d) { var me = CF.me(); S().signinReports.unshift({ id: 'sr' + Date.now(), email: me ? me.email : 'user', device: d.device, where: d.where, ip: d.ip, at: new Date().toISOString(), status: 'OPEN' }); CF.save(); };
  CF.adminSigninReports = function () {
    var X = S(), rows = X.signinReports;
    var html = '<p class="text-[13px] text-mute mb-3">Users who said “this wasn’t me” about a new sign-in. They were signed out everywhere; check whether the account was taken over.</p>' + ui.table({ minW: '880px', rows: rows, rowClick: false, empty: 'No reports.', columns: [
      { label: 'User', render: function (r) { return '<span class="font-medium text-slate-950">' + esc(r.email) + '</span>'; } },
      { label: 'Sign-in', render: function (r) { return two(esc(r.device) + ' · ' + esc(r.where), '<span class="font-mono">' + esc(r.ip) + '</span>'); } },
      { label: 'Reported', render: function (r) { return CF.ago(r.at); } },
      { label: 'Status', render: function (r) { return r.status === 'OPEN' ? ui.status('Needs review', 'bad') : r.status === 'LOCKED' ? ui.status('Account locked', 'warn') : two(ui.status('Resolved', 'good'), esc(r.resolution || '')); } }, dotsCol('data-srm')] });
    return { html: html, mount: function (app) { app.querySelectorAll('[data-srm]').forEach(function (b) { b.addEventListener('click', function () { var r = rows.find(function (x) { return x.id === b.getAttribute('data-srm'); }); var u = CF.db.users.find(function (x) { return x.email === r.email; }); CF.menu(b, [
      { label: 'View user', disabled: !u, onClick: function () { CF.go('/admin/users/' + u.id); } },
      { label: 'Block this IP', onClick: function () { var R = CF.admin2 ? CF.admin2().risk : null; if (R) R.blocklist.unshift({ id: 'bl' + Date.now(), kind: 'IP', value: r.ip, reason: 'Reported sign-in for ' + r.email, at: new Date().toISOString(), by: meEmail() }); log('Blocked IP from sign-in report', r.ip); CF.render(); CF.toast(r.ip + ' blocked'); } },
      { label: 'Lock account until they reset', danger: true, disabled: r.status === 'LOCKED', onClick: function () { CF.confirm('Lock ' + esc(r.email) + '?', 'They must reset their password and two-step verification before signing in again. They get an email explaining why.', 'Lock account', function () { r.status = 'LOCKED'; log('Locked account after sign-in report', r.email); CF.render(); }, true); } },
      { label: 'Mark resolved', disabled: r.status === 'RESOLVED', onClick: function () { r.status = 'RESOLVED'; r.resolution = 'Reviewed by ' + meName(); log('Resolved sign-in report', r.email); CF.render(); } }
    ]); }); }); } };
  };
  CF.adminRiskyKeys = function () {
    var X = S(), rows = X.keys.slice();
    CF.db.accounts.forEach(function (a) { if (a.method === 'API' && (a.keyPerms || []).length > 1 && !rows.some(function (k) { return k.acct === a.id; })) { var k = { id: 'kk' + a.id, acct: a.id, email: CF.me() ? CF.me().email : 'user', exchange: a.name, perms: a.keyPerms, age: Math.round((Date.parse(CF.NOW) - Date.parse(a.keyCreatedAt || a.connectedAt)) / (30.4 * 86400000)), status: 'OPEN' }; X.keys.push(k); rows.push(k); } });
    var LBL = { READ: 'Read', TRADE: 'Trade', WITHDRAW: 'Withdraw' };
    var open = rows.filter(function (k) { return k.status === 'OPEN'; });
    var html = '<div class="flex flex-wrap items-center justify-between gap-2 mb-3"><p class="text-[13px] text-mute">User exchange keys that can do more than read. We never use those permissions, but a leaked key could.</p>' + (open.length ? ui.btn('Email ' + plural(open.length, 'user'), { size: 'sm', kind: 'primary', data: 'data-keyall' }) : '') + '</div>' + ui.table({ minW: '860px', rows: rows, rowClick: false, columns: [
      { label: 'User', render: function (k) { return '<span class="font-medium text-slate-950">' + esc(k.email) + '</span>'; } },
      { label: 'Exchange', render: function (k) { return esc(k.exchange); } },
      { label: 'Key can', render: function (k) { return k.perms.map(function (p0) { return p0 === 'READ' ? ui.status('Read', 'muted') : ui.status(LBL[p0], 'bad'); }).join(' '); } },
      { label: 'Key age', render: function (k) { return k.age + ' months'; } },
      { label: 'Status', render: function (k) { return k.status === 'OPEN' ? ui.status('Not contacted', 'warn') : k.status === 'EMAILED' ? two(ui.status('Emailed', 'info'), CF.ago(k.emailedAt)) : ui.status('Replaced with read-only', 'good'); } }, dotsCol('data-keym')] });
    function mail(ks) { emailDrawer({ to: ks.length === 1 ? ks[0].email : plural(ks.length, 'user'), title: 'Ask to replace keys', subject: 'Please replace your exchange API key with a read-only one', body: 'Hi,\n\nThe API key you connected to CoinFetchr can place trades' + (ks.some(function (k) { return k.perms.indexOf('WITHDRAW') >= 0; }) ? ' or withdraw funds' : '') + '. We only ever read your history, so we do not need that access — and if the key ever leaked, someone could use it.\n\nIt takes about 2 minutes: create a read-only key on your exchange, then open Accounts → your exchange → Connection → Replace key.\n\nThe CoinFetchr team', cta: ks.length === 1 ? 'Send' : 'Send ' + ks.length + ' emails', onSend: function () { ks.forEach(function (k) { k.status = 'EMAILED'; k.emailedAt = new Date().toISOString(); }); log('Asked users to replace risky keys', plural(ks.length, 'user')); CF.render(); CF.toast(plural(ks.length, 'email') + ' sent'); } }); }
    return { html: html, mount: function (app) {
      var all2 = app.querySelector('[data-keyall]'); if (all2) all2.addEventListener('click', function () { mail(open); });
      app.querySelectorAll('[data-keym]').forEach(function (b) { b.addEventListener('click', function () { var k = rows.find(function (x) { return x.id === b.getAttribute('data-keym'); }); CF.menu(b, [{ label: 'Email user', disabled: k.status === 'FIXED', onClick: function () { mail([k]); } }, { label: 'Pause syncing with this key', danger: true, onClick: function () { CF.confirm('Pause syncing for this key?', 'We stop using the key until the user replaces it. Their numbers stop updating, so email them first.', 'Pause syncing', function () { k.paused = true; log('Paused sync for risky key', k.email + ' · ' + k.exchange); CF.toast('Syncing paused'); }, true); } }, { label: 'Mark as replaced', disabled: k.status === 'FIXED', onClick: function () { k.status = 'FIXED'; CF.save(); CF.render(); } }]); }); });
    } };
  };
})();
