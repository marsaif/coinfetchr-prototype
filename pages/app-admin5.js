(function () {
  var ui = CF.ui;
  var esc = CF.esc;
  var OPTS = function (title) { return { layout: 'app', auth: true, admin: true, group: 'Admin', title: title }; };
  var DOTS = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
  var NOW = Date.parse(CF.NOW);
  function iso(d) { return new Date(NOW - d * 86400000).toISOString(); }
  function ahead(d) { return new Date(NOW + d * 86400000).toISOString(); }
  function plural(n, w) { return CF.int(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function two(main, sub, cls) { return '<span class="block whitespace-nowrap ' + (cls || 'text-slate-950') + '">' + main + '</span>' + (sub ? '<span class="block text-[12px] text-mute whitespace-nowrap">' + sub + '</span>' : ''); }
  function block(title, meta, action, inner) { return '<section class="bg-white border border-line rounded overflow-hidden"><div class="flex items-center justify-between gap-3 px-4 h-12 border-b border-line"><div class="flex items-baseline gap-2 min-w-0"><h2 class="text-[14px] font-semibold text-slate-950 whitespace-nowrap">' + title + '</h2>' + (meta ? '<span class="text-[12px] text-mute truncate">' + meta + '</span>' : '') + '</div>' + (action || '') + '</div>' + inner + '</section>'; }
  function hbar(pct, cls) { return '<span class="block w-full h-1.5 rounded-full bg-slate-100 overflow-hidden"><span class="block h-full rounded-full ' + (cls || 'bg-slate-500') + '" style="width:' + Math.max(1, Math.min(100, pct)) + '%"></span></span>'; }
  function bars(items, fmt) { var max = Math.max.apply(null, items.map(function (i) { return i[1]; }).concat([1])); return '<ul class="px-4 py-3 space-y-1">' + items.map(function (i) { return '<li class="grid grid-cols-[minmax(0,170px)_minmax(48px,1fr)_auto] items-center gap-3 py-1" title="' + esc(i[0] + ': ' + (fmt ? fmt(i[1]) : i[1])) + '"><span class="text-[13px] text-slate-700 truncate">' + esc(i[0]) + '</span><span class="h-2.5 rounded-full bg-slate-100 overflow-hidden"><span class="block h-full rounded-full bg-slate-700" style="width:' + Math.max(2, i[1] / max * 100) + '%"></span></span><span class="text-right text-[13px] num text-slate-950 whitespace-nowrap">' + (fmt ? fmt(i[1]) : CF.int(i[1])) + '</span></li>'; }).join('') + '</ul>'; }
  function meEmail() { var m = CF.me(); return m ? m.email : 'admin'; }
  function meName() { var m = CF.me(); return m ? m.firstName + ' ' + m.lastName : 'Admin'; }
  function log(action, target) { if (CF.adminData) CF.adminData().audit.unshift({ id: 'au' + Date.now() + Math.floor(Math.random() * 999), at: new Date().toISOString(), actor: meEmail(), role: 'Admin', action: action, target: target, ip: '203.0.113.24' }); CF.save(); }
  function money(v) { return CF.money(v, { whole: true }); }
  function csv(name, rows) { var t = rows.map(function (r) { return r.map(function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n'); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = name; a.click(); }
  function statusCell(map, k) { var s = map[k] || [k, 'muted']; return ui.status(s[0], s[1]); }
  function emailDrawer(o) {
    CF.drawer({ eyebrow: esc(o.to), title: o.title || 'Send email', body: '<form class="space-y-4">' + ui.field('Subject', '<input name="subj" class="cf-input" value="' + esc(o.subject || '') + '">') + ui.field('Message', '<textarea name="msg" rows="8" class="cf-input">' + esc(o.body || '') + '</textarea>') + '<p data-err class="hidden text-[13px] text-red-700"></p></form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn(o.cta || 'Send', { kind: 'primary', data: 'data-ok' }),
      mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = CF.formData(box.querySelector('form')); if (!(d.subj || '').trim() || !(d.msg || '').trim()) { var e = box.querySelector('[data-err]'); e.textContent = 'Add a subject and a message.'; e.classList.remove('hidden'); return; } close(); if (o.onSend) o.onSend(d); }); } });
  }

  /* ---------- shared list page ---------- */
  function fieldHtml(f, v) {
    v = v == null ? (f.value != null ? f.value : '') : v;
    var input;
    if (f.type === 'select') input = ui.select(f.name, f.options.map(function (o) { return typeof o === 'string' ? { value: o, label: o } : o; }), v);
    else if (f.type === 'textarea') input = '<textarea name="' + f.name + '" rows="' + (f.rows || 3) + '" class="cf-input" placeholder="' + esc(f.placeholder || '') + '">' + esc(v) + '</textarea>';
    else if (f.type === 'checkbox') return '<label class="flex items-center gap-2 text-[13px]"><input type="checkbox" name="' + f.name + '" class="accent-slate-900"' + (v ? ' checked' : '') + '>' + f.label + '</label>';
    else input = '<input name="' + f.name + '" type="' + (f.type || 'text') + '" class="cf-input' + (f.mono ? ' font-mono' : '') + '" value="' + esc(v) + '" placeholder="' + esc(f.placeholder || '') + '"' + (f.min != null ? ' min="' + f.min + '"' : '') + '>';
    return ui.field(f.label, input, f.hint || '');
  }
  function formDrawer(o) {
    var row = o.row || {};
    CF.drawer({ eyebrow: o.eyebrow || '', title: o.title, wide: o.wide, body: '<form class="space-y-4" novalidate>' + (o.intro ? '<p class="text-[13px] text-slate-700">' + o.intro + '</p>' : '') + '<div class="grid sm:grid-cols-2 gap-3">' + o.fields.map(function (f) { return '<div class="' + (f.full !== false && (f.type === 'textarea' || f.full) ? 'sm:col-span-2' : '') + '">' + fieldHtml(f, row[f.name]) + '</div>'; }).join('') + '</div><p data-err class="hidden text-[13px] text-red-700"></p></form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn(o.cta || 'Save', { kind: 'primary', data: 'data-ok' }),
      mount: function (box, close) {
        var form = box.querySelector('form');
        box.querySelector('[data-ok]').addEventListener('click', function () {
          var d = CF.formData(form); o.fields.forEach(function (f) { if (f.type === 'checkbox') d[f.name] = form[f.name].checked; else if (f.type === 'number') d[f.name] = d[f.name] === '' ? '' : Number(d[f.name]); else if (typeof d[f.name] === 'string') d[f.name] = d[f.name].trim(); });
          var miss = o.fields.find(function (f) { return f.required && (d[f.name] === '' || d[f.name] == null); });
          var err = miss ? 'Fill in “' + miss.label.replace(/<[^>]+>/g, '') + '”.' : o.validate ? o.validate(d) : null;
          if (err) { var e = box.querySelector('[data-err]'); e.textContent = err; e.classList.remove('hidden'); return; }
          close(); o.onSave(d);
        });
      } });
  }
  function listPage(cfg) {
    CF.route(cfg.route, function (p, q) {
      q = q || {};
      var rows = cfg.rows(), tab = cfg.tabs ? (cfg.tabs.some(function (t) { return t.key === q.tab; }) ? q.tab : cfg.tabs[0].key) : null;
      var shown = cfg.tabs ? rows.filter(cfg.tabs.find(function (t) { return t.key === tab; }).filter) : rows;
      var term = (q.q || '').trim().toLowerCase();
      if (term && cfg.search) shown = shown.filter(function (r) { return cfg.search(r).toLowerCase().indexOf(term) >= 0; });
      var tabs = cfg.tabs ? ui.tabs(cfg.tabs.map(function (t) { return { key: t.key, label: t.label, count: rows.filter(t.filter).length, href: '#' + cfg.route + (t.key === cfg.tabs[0].key ? '' : '?tab=' + t.key) }; }), tab) : null;
      var actions = (cfg.headActions ? cfg.headActions(rows) : '') + (cfg.create ? ui.btn(CF.icon('plus', 'w-4 h-4') + cfg.create.label, { kind: 'primary', data: 'data-lpnew' }) : '');
      var bar = cfg.search ? '<div class="flex flex-wrap items-center gap-2 mb-3"><div class="relative w-full sm:w-[280px]"><span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-mute">' + CF.icon('search', 'w-4 h-4') + '</span><input data-lpq class="cf-input" style="padding-left:2rem;height:36px;font-size:13px" placeholder="' + esc(cfg.searchPlaceholder || 'Search') + '" value="' + esc(q.q || '') + '"></div>' + (cfg.barNote ? '<span class="ml-auto text-[13px] text-mute">' + cfg.barNote + '</span>' : '') + '</div>' : '';
      var cols = cfg.columns.slice(); if (cfg.menu) cols.push({ label: '<span class="sr-only">Actions</span>', align: 'right', width: '48px', render: function (r) { return '<button type="button" data-lpm="' + esc(r.id) + '" class="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-950" aria-label="Actions">' + DOTS + '</button>'; } });
      var tbl = ui.table({ minW: cfg.minW || '880px', rows: shown, rowClick: !!cfg.detail, rowAttrs: cfg.detail ? function (r) { return 'data-lprow="' + esc(r.id) + '"'; } : null, empty: cfg.empty || 'Nothing here.', columns: cols });
      var top = cfg.top ? cfg.top(rows, q) : '';
      return {
        html: ui.page({ title: cfg.title, subtitle: typeof cfg.subtitle === 'function' ? cfg.subtitle(rows) : cfg.subtitle, actions: actions, tabs: tabs }) + (cfg.figures ? ui.figures(cfg.figures(rows)) + '<div class="mt-6"></div>' : '') + top + (cfg.tableTitle ? '<h2 class="mt-8 mb-3 text-[14px] font-semibold text-slate-950">' + cfg.tableTitle + '</h2>' : '') + bar + tbl + (cfg.bottom ? cfg.bottom(rows) : ''),
        mount: function (app) {
          function find(id) { return rows.find(function (r) { return String(r.id) === id; }); }
          var qi = app.querySelector('[data-lpq]'), tm; if (qi) qi.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { location.hash = cfg.route + '?' + (tab && tab !== cfg.tabs[0].key ? 'tab=' + tab + '&' : '') + (qi.value.trim() ? 'q=' + encodeURIComponent(qi.value.trim()) : ''); setTimeout(function () { var i = document.querySelector('[data-lpq]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); }, 300); });
          var nb = app.querySelector('[data-lpnew]'); if (nb) nb.addEventListener('click', function () { formDrawer({ eyebrow: cfg.title, title: cfg.create.label, fields: cfg.create.fields, validate: cfg.create.validate, cta: cfg.create.cta, intro: cfg.create.intro, onSave: function (d) { var r = cfg.create.build(d); if (r) { rows.unshift(r); log(cfg.create.logAs || 'Created ' + cfg.title.toLowerCase() + ' entry', r.name || r.title || r.email || r.id); } CF.render(); CF.toast(r ? (cfg.create.done || 'Saved') : 'Added to the existing entry'); } }); });
          if (cfg.detail) app.querySelectorAll('tr[data-lprow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button, a, input')) return; var r = find(tr.getAttribute('data-lprow')); var d = cfg.detail(r); CF.drawer({ eyebrow: d.eyebrow || cfg.title, title: d.title, subtitle: d.subtitle, wide: d.wide, body: d.body, footer: (d.footer || '') + ui.btn('Close', { data: 'data-close', kind: d.footer ? undefined : 'primary' }), mount: function (box, close) { if (d.mount) d.mount(box, close); } }); }); });
          if (cfg.menu) app.querySelectorAll('[data-lpm]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var r = find(b.getAttribute('data-lpm')); CF.menu(b, cfg.menu(r).filter(Boolean)); }); });
          if (cfg.mount) cfg.mount(app, rows);
        }
      };
    }, OPTS(cfg.title));
  }

  /* ---------- store ---------- */
  function seed() {
    return {
      rules: [
        { id: 'cr1', name: 'Lido stake ETH', chain: 'Ethereum', contract: '0xae7ab96520de3a18e5e111b5eaab095312d7fe84', method: 'submit', label: 'Staking deposit (not a sale)', matched: 41200, on: true, by: 'jordan.ellis@coinfetchr.com' },
        { id: 'cr2', name: 'Uniswap V3 swap', chain: 'Ethereum', contract: '0xe592427a0aece92de3edee1f18e0157c05861564', method: 'exactInputSingle', label: 'Swap', matched: 186300, on: true, by: 'jordan.ellis@coinfetchr.com' },
        { id: 'cr3', name: 'Aave V3 supply', chain: 'Arbitrum', contract: '0x794a61358d6845594f94dc1db02a252b5b4814ad', method: 'supply', label: 'Lending deposit (not a sale)', matched: 12900, on: true, by: 'alex.morgan@example.com' },
        { id: 'cr4', name: 'Jupiter aggregator swap', chain: 'Solana', contract: 'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4', method: 'route', label: 'Swap', matched: 0, on: false, by: 'jordan.ellis@coinfetchr.com', draft: true },
        { id: 'cr5', name: 'Hop bridge send', chain: 'Ethereum', contract: '0xb8901acb165ed027e32754e0ffe830802919727f', method: 'sendToL2', label: 'Transfer to own wallet (bridge)', matched: 8800, on: true, by: 'jordan.ellis@coinfetchr.com' }
      ],
      limits: [
        { id: 'rl1', name: 'API: read endpoints', scope: 'Per user', limit: 120, unit: 'requests / minute', on: true },
        { id: 'rl2', name: 'Report downloads', scope: 'Per user', limit: 20, unit: 'per hour', on: true },
        { id: 'rl3', name: 'Manual syncs', scope: 'Per account', limit: 6, unit: 'per hour', on: true },
        { id: 'rl4', name: 'Sign-in attempts', scope: 'Per IP', limit: 10, unit: 'per 10 minutes', on: true },
        { id: 'rl5', name: 'Sign-ups', scope: 'Per IP', limit: 5, unit: 'per day', on: true },
        { id: 'rl6', name: 'CSV uploads', scope: 'Per user', limit: 30, unit: 'per day', on: false }
      ],
      throttled: [
        { id: 'th1', who: 'free.user7@mailinator.com', rule: 'API: read endpoints', hits: 18400, at: iso(0.1), status: 'BLOCKED', note: 'Looks like a scraper (no browser session)' },
        { id: 'th2', who: '45.133.1.88', rule: 'Sign-in attempts', hits: 312, at: iso(0.3), status: 'BLOCKED', note: 'Password guessing across 40 accounts' },
        { id: 'th3', who: 'marcus.chen@example.com', rule: 'Manual syncs', hits: 9, at: iso(0.6), status: 'THROTTLED', note: 'Clicked Sync repeatedly during an outage' }
      ],
      backups: [
        { id: 'bk1', kind: 'Restore test', at: iso(6), env: 'Isolated restore environment', size: '412 GB', took: '38 min', result: 'PASS', by: 'jordan.ellis@coinfetchr.com', checks: 'Row counts match · tax totals for 50 sample users match · app boots' },
        { id: 'bk2', kind: 'Restore test', at: iso(36), env: 'Isolated restore environment', size: '398 GB', took: '41 min', result: 'PASS', by: 'jordan.ellis@coinfetchr.com', checks: 'Row counts match · sample totals match' },
        { id: 'bk3', kind: 'Restore test', at: iso(66), env: 'Isolated restore environment', size: '385 GB', took: '57 min', result: 'FAIL', by: 'jordan.ellis@coinfetchr.com', checks: 'Encryption key for the files bucket was missing in the restore role. Fixed the next day.' }
      ],
      leads: [
        { id: 'ld1', name: 'Rachel Ortiz', email: 'rachel@ortizcpa.com', company: 'Ortiz & Partners CPA', role: 'Partner', useCase: 'firm', volume: '20,000 – 100,000', message: 'We have ~60 clients with crypto. Need client workspaces before February.', at: iso(0.4), status: 'NEW', owner: null },
        { id: 'ld2', name: 'Tom Becker', email: 'tom@northwind.io', company: 'Northwind Labs', role: 'Controller', useCase: 'business', volume: 'More than 100,000', message: 'Treasury holds ETH and USDC across 4 wallets. Need monthly journal entries.', at: iso(1.1), status: 'CONTACTED', owner: 'alex.morgan@example.com' },
        { id: 'ld3', name: 'Aisha Khan', email: 'aisha.k@gmail.com', company: '', role: 'Investor', useCase: 'individual', volume: '1,500 – 20,000', message: 'Is Professional enough for DeFi on Arbitrum?', at: iso(2), status: 'NEW', owner: null },
        { id: 'ld4', name: 'Greg Holt', email: 'greg@holtaccounting.com', company: 'Holt Accounting', role: 'Owner', useCase: 'firm', volume: '1,500 – 20,000', message: 'Small firm, 8 crypto clients.', at: iso(9), status: 'WON', owner: 'alex.morgan@example.com' },
        { id: 'ld5', name: 'Mei Lin', email: 'mei@lin.dev', company: '', role: 'Developer', useCase: 'individual', volume: 'Under 1,500', message: 'Do you have an API?', at: iso(14), status: 'LOST', owner: 'sam.rivera@coinfetchr.com', lostReason: 'Wanted a public API' }
      ],
      features: [
        { id: 'fr1', title: 'Export straight to TurboTax', area: 'Forms', votes: 412, paying: 166, status: 'IN_PROGRESS', changelog: 'c18' },
        { id: 'fr2', title: 'Journal entries for QuickBooks and Xero', area: 'Businesses', votes: 188, paying: 121, status: 'PLANNED' },
        { id: 'fr3', title: 'Show forms in GBP for UK users', area: 'International', votes: 154, paying: 48, status: 'UNDER_REVIEW' },
        { id: 'fr4', title: 'Mobile app', area: 'App', votes: 139, paying: 31, status: 'UNDER_REVIEW' },
        { id: 'fr5', title: 'Public API for accountants', area: 'Accountants', votes: 97, paying: 52, status: 'PLANNED' },
        { id: 'fr6', title: 'See how every number is calculated', area: 'Tax', votes: 211, paying: 90, status: 'SHIPPED', changelog: 'c16' },
        { id: 'fr7', title: 'Dark mode', area: 'App', votes: 64, paying: 12, status: 'WONT_DO', note: 'Not before tax season' }
      ],
      pages: [
        { id: 'pg1', name: 'Home', path: '/', kind: 'Page', seoTitle: 'Crypto tax reports that reconcile to your 1099-DA', desc: 'Accurate crypto tax reports, reconciled to your broker’s forms.', status: 'PUBLISHED', edited: iso(3), by: 'alex.morgan@example.com', views: 48200 },
        { id: 'pg2', name: 'Pricing', path: '/pricing', kind: 'Page', seoTitle: 'Pricing — CoinFetchr', desc: 'Priced by the number of transactions.', status: 'PUBLISHED', edited: iso(1), by: 'alex.morgan@example.com', views: 21900 },
        { id: 'pg3', name: 'Coinbase taxes', path: '/integrations/coinbase', kind: 'Landing page', seoTitle: 'Coinbase taxes and 1099-DA', desc: 'Import Coinbase, match your 1099-DA, file Form 8949.', status: 'PUBLISHED', edited: iso(20), by: 'sam.rivera@coinfetchr.com', views: 9800 },
        { id: 'pg4', name: 'Kraken 1099-DA explained', path: '/blog/kraken-1099-da', kind: 'Blog post', seoTitle: 'Kraken 1099-DA: what changes for 2025', desc: 'What Kraken reports and how to check it.', status: 'DRAFT', edited: iso(0.5), by: 'sam.rivera@coinfetchr.com', views: 0 },
        { id: 'pg5', name: 'How crypto gifts are taxed', path: '/blog/crypto-gifts-tax', kind: 'Blog post', seoTitle: 'How crypto gifts are taxed in the US', desc: 'Gift rules, the dual-basis rule and Form 709.', status: 'PUBLISHED', edited: iso(42), by: 'alex.morgan@example.com', views: 6400 }
      ],
      translations: [
        { id: 'tr1', item: 'Welcome email', kind: 'Email', fr: 'DONE', de: 'DONE', es: 'REVIEW' },
        { id: 'tr2', item: 'Sync failed email', kind: 'Email', fr: 'DONE', de: 'MISSING', es: 'MISSING' },
        { id: 'tr3', item: 'Your 1099-DA arrived email', kind: 'Email', fr: 'REVIEW', de: 'MISSING', es: 'MISSING' },
        { id: 'tr4', item: 'What is a 1099-DA?', kind: 'Help article', fr: 'DONE', de: 'DONE', es: 'DONE' },
        { id: 'tr5', item: 'Fixing missing cost basis', kind: 'Help article', fr: 'DONE', de: 'REVIEW', es: 'MISSING' },
        { id: 'tr6', item: 'Connecting Coinbase', kind: 'Help article', fr: 'DONE', de: 'DONE', es: 'DONE' },
        { id: 'tr7', item: 'Form 1099-DA announcement', kind: 'Announcement', fr: 'MISSING', de: 'MISSING', es: 'MISSING' }
      ],
      suppression: [
        { id: 'sp1', email: 'old.address@yahoo.com', reason: 'BOUNCE', detail: 'Mailbox does not exist', at: iso(2) },
        { id: 'sp2', email: 'noreply-test@example.org', reason: 'BOUNCE', detail: 'Domain has no mail server', at: iso(5) },
        { id: 'sp3', email: 'angry.user@outlook.com', reason: 'COMPLAINT', detail: 'Marked “Your 1099-DA arrived” as spam', at: iso(9) },
        { id: 'sp4', email: 'lena.moreau@example.com', reason: 'UNSUBSCRIBED', detail: 'Product news only', at: iso(30) },
        { id: 'sp5', email: 'competitor@rivaltax.com', reason: 'MANUAL', detail: 'Added by staff', at: iso(60) }
      ],
      contracts: [
        { id: 'ct1', name: 'Ortiz & Partners CPA', kind: 'Accounting firm', seats: 8, clients: 60, price: 9600, terms: 'Net 30', po: 'PO-2026-114', start: '2026-01-15', end: '2027-01-14', billing: 'Invoice', status: 'ACTIVE', contact: 'rachel@ortizcpa.com' },
        { id: 'ct2', name: 'Northwind Labs', kind: 'Business', seats: 3, clients: 0, price: 6000, terms: 'Net 45', po: 'NW-77310', start: '2026-03-01', end: '2027-02-28', billing: 'Invoice', status: 'ACTIVE', contact: 'tom@northwind.io' },
        { id: 'ct3', name: 'Holt Accounting', kind: 'Accounting firm', seats: 2, clients: 8, price: 1800, terms: 'Net 30', po: '', start: '2025-12-01', end: '2026-11-30', billing: 'Card', status: 'RENEWAL', contact: 'greg@holtaccounting.com' }
      ],
      partners: [
        { id: 'pt1', name: 'Morgan & Co. CPAs', email: 'billing@morganco.com', earned: 2140, paid: 1500, method: 'Bank transfer (ACH)', w9: 'RECEIVED', license: 'CPA 118842 · California', verified: 'VERIFIED' },
        { id: 'pt2', name: 'Ortiz & Partners CPA', email: 'rachel@ortizcpa.com', earned: 960, paid: 0, method: 'Bank transfer (ACH)', w9: 'MISSING', license: 'CPA 092215 · Texas', verified: 'PENDING' },
        { id: 'pt3', name: 'TaxPro Online LLC', email: 'pay@taxpro-online.biz', earned: 1720, paid: 0, method: 'PayPal', w9: 'MISSING', license: '', verified: 'UNVERIFIED', flag: 'Referred 42 sign-ups in 3 days, none paid' },
        { id: 'pt4', name: 'Holt Accounting', email: 'greg@holtaccounting.com', earned: 310, paid: 310, method: 'Bank transfer (ACH)', w9: 'RECEIVED', license: 'EA 00031877 · IRS', verified: 'VERIFIED' }
      ],
      payouts: [
        { id: 'po3', at: iso(30), partners: 2, amount: 1810, status: 'PAID', ref: 'PAYOUT-2026-10' },
        { id: 'po2', at: iso(61), partners: 1, amount: 640, status: 'PAID', ref: 'PAYOUT-2026-09' }
      ],
      weekly: { on: true, day: 'Monday', time: '08:00', recipients: ['alex.morgan@example.com', 'omar.haddad@example.com'], lastSent: iso(3) },
      legal: [
        { id: 'lr1', agency: 'IRS Criminal Investigation', kind: 'Summons', users: 'ravi.patel@example.com', received: iso(5), due: ahead(16), status: 'REVIEWING', gag: false, scope: 'Transactions and connected accounts, 2023–2025' },
        { id: 'lr2', agency: 'US District Court (N.D. Cal.)', kind: 'Subpoena', users: '2 accounts', received: iso(40), due: iso(10), status: 'DISCLOSED', gag: true, scope: 'Sign-in records and email addresses', disclosedAt: iso(12) },
        { id: 'lr3', agency: 'Local police (UK)', kind: 'Informal request', users: 'h.weber@example.com', received: iso(70), due: iso(55), status: 'REJECTED', gag: false, scope: 'No court order provided' }
      ],
      incidents: [
        { id: 'in2', title: 'Arbitrum explorer key leaked in a public log', severity: 'MEDIUM', detected: iso(21), status: 'CLOSED', users: 0, data: 'No user data · API key only', deadline: '', regulator: 'Not required', notified: 'Not required', timeline: 'Key rotated in 40 min. Log redaction added.' },
        { id: 'in1', title: 'Credential-stuffing attempts on sign-in', severity: 'HIGH', detected: iso(3), status: 'MONITORING', users: 14, data: 'Sign-in attempts only · no successful takeovers confirmed', deadline: ahead(1), regulator: 'Assessing', notified: '14 users told to reset passwords', timeline: 'Blocked 3 IP ranges. Forced resets for 14 accounts with matching leaked passwords.' }
      ],
      consent: (function () { var out = [], countries = ['US', 'US', 'US', 'DE', 'FR', 'GB', 'CA', 'US', 'ES', 'US']; for (var i = 0; i < 40; i++) { var c = i % 5 === 0 ? 'NECESSARY' : i % 7 === 0 ? 'CUSTOM' : 'ALL'; out.push({ id: 'cs' + i, visitor: 'v_' + (8813 + i * 37).toString(36), country: countries[i % countries.length], choice: c, analytics: c !== 'NECESSARY', marketing: c === 'ALL', version: i < 25 ? 'v2' : 'v1', at: iso(i * 0.4 + 0.02) }); } return out; })(),
      banner: { version: 'v2', text: 'We use necessary cookies to run the site. With your OK we also measure visits to improve it. We never sell data.', updated: iso(12) },
      subprocessors: [
        { id: 'sb1', name: 'Amazon Web Services', purpose: 'Hosting and database', data: 'All account and transaction data', location: 'United States', dpa: true, soc2: true },
        { id: 'sb2', name: 'Paddle', purpose: 'Payments, invoices and sales tax', data: 'Name, email, billing address, payment details', location: 'United Kingdom', dpa: true, soc2: true },
        { id: 'sb3', name: 'Postmark', purpose: 'Transactional email', data: 'Email address, email content', location: 'United States', dpa: true, soc2: true },
        { id: 'sb4', name: 'CoinGecko', purpose: 'Historical prices', data: 'No personal data (token and date only)', location: 'Singapore', dpa: false, soc2: false },
        { id: 'sb5', name: 'Etherscan', purpose: 'Reading public wallet history', data: 'Public wallet addresses', location: 'Malaysia', dpa: false, soc2: false },
        { id: 'sb6', name: 'Intercom', purpose: 'Support chat', data: 'Name, email, messages', location: 'United States', dpa: true, soc2: true }
      ],
      subPublished: true
    };
  }
  function X() { if (!CF.db.admin5) { CF.db.admin5 = seed(); CF.save(); } return CF.db.admin5; }
  CF.admin5 = X;
  CF.addLead = function (d) { X().leads.unshift({ id: 'ld' + Date.now(), name: d.name || '', email: d.email || '', company: d.company || '', role: d.role || '', useCase: d.useCase || '', volume: d.volume || '', message: d.message || '', at: new Date().toISOString(), status: 'NEW', owner: null }); CF.save(); };
  CF.logConsent = function (c, v) { X().consent.unshift({ id: 'cs' + Date.now(), visitor: 'v_' + Math.random().toString(36).slice(2, 7), country: 'US', choice: v === 'all' ? 'ALL' : v === 'necessary' ? 'NECESSARY' : 'CUSTOM', analytics: !!(c && c.analytics), marketing: !!(c && c.marketing), version: X().banner.version, at: new Date().toISOString() }); CF.save(); };

  /* =========== 1. Classification rules =========== */
  var LABELS = ['Swap', 'Staking deposit (not a sale)', 'Staking reward (income)', 'Lending deposit (not a sale)', 'Lending withdrawal', 'Transfer to own wallet (bridge)', 'Liquidity deposit', 'Liquidity withdrawal', 'Airdrop (income)', 'Spam — hide'];
  listPage({ route: '/admin/classification', title: 'Classification rules', subtitle: 'Global rules that label on-chain transactions for every user · one fix helps everyone', minW: '980px',
    rows: function () { return X().rules; },
    tabs: [{ key: 'on', label: 'Active', filter: function (r) { return r.on; } }, { key: 'off', label: 'Off and drafts', filter: function (r) { return !r.on; } }],
    search: function (r) { return r.name + ' ' + r.contract + ' ' + r.method + ' ' + r.chain; }, searchPlaceholder: 'Search rules, contracts or methods',
    figures: function (rows) { return [{ label: 'Active rules', value: CF.int(rows.filter(function (r) { return r.on; }).length) }, { label: 'Transactions labeled', value: CF.int(rows.reduce(function (s, r) { return s + (r.on ? r.matched : 0); }, 0)) }, { label: 'Unlabeled on-chain (all users)', value: '8.7%', sub: 'MetaMask / Ethereum', tone: 'loss' }, { label: 'Drafts', value: CF.int(rows.filter(function (r) { return r.draft; }).length) }]; },
    columns: [
      { label: 'Rule', render: function (r) { return two(esc(r.name), esc(r.chain) + ' · ' + esc(r.method) + '()', 'font-medium text-slate-950'); } },
      { label: 'Contract', render: function (r) { return '<span class="font-mono text-[12px] text-slate-700" title="' + esc(r.contract) + '">' + CF.short(r.contract) + '</span>'; } },
      { label: 'Label as', render: function (r) { return esc(r.label); } },
      { label: 'Matched', align: 'right', render: function (r) { return CF.int(r.matched); } },
      { label: 'Status', render: function (r) { return r.on ? ui.status('Active', 'good') : r.draft ? ui.status('Draft', 'muted') : ui.status('Off', 'muted'); } }],
    create: { label: 'New rule', logAs: 'Created classification rule', done: 'Rule saved as a draft · test it before turning it on',
      fields: [{ name: 'name', label: 'Name', required: true, placeholder: 'e.g. Curve add liquidity' }, { name: 'chain', label: 'Network', type: 'select', options: ['Ethereum', 'Arbitrum', 'Base', 'Optimism', 'Polygon', 'Solana', 'BNB Chain'] }, { name: 'contract', label: 'Contract address', required: true, mono: true, full: true }, { name: 'method', label: 'Function name', required: true, placeholder: 'e.g. add_liquidity' }, { name: 'label', label: 'Label transactions as', type: 'select', options: LABELS }],
      validate: function (d) { return /^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/.test(d.contract) ? null : 'Enter a valid contract address.'; },
      build: function (d) { return { id: 'cr' + Date.now(), name: d.name, chain: d.chain, contract: d.contract, method: d.method, label: d.label, matched: 0, on: false, draft: true, by: meEmail() }; } },
    menu: function (r) { return [
      { label: 'Test on recent transactions', onClick: function () { var n = 120 + (r.name.length * 37) % 900; CF.drawer({ eyebrow: esc(r.name), title: 'Test result', body: '<p class="text-[13px] text-slate-700">This rule would label <strong class="text-slate-950">' + CF.int(n) + ' transactions</strong> from the last 30 days as “' + esc(r.label) + '”, across ' + CF.int(Math.round(n / 7)) + ' users.</p><ul class="mt-3 border border-line rounded divide-y divide-line text-[13px]">' + [0, 1, 2].map(function (i) { return '<li class="px-3 py-2 font-mono text-[12px] text-slate-700">0x' + (r.id + 'a9c3' + i).padEnd(10, 'f') + '…  ' + esc(r.method) + '()  →  ' + esc(r.label) + '</li>'; }).join('') + '</ul><p class="mt-3 text-[12px] text-mute">Transactions users labeled by hand are never changed.</p>', footer: ui.btn('Close', { data: 'data-close' }) + (r.on ? '' : ui.btn('Turn on', { kind: 'primary', data: 'data-on' })), mount: function (box, close) { var o = box.querySelector('[data-on]'); if (o) o.addEventListener('click', function () { r.on = true; r.draft = false; r.matched = n; log('Turned on classification rule', r.name); close(); CF.render(); CF.toast('Rule on · ' + CF.int(n) + ' transactions relabeled'); }); } }); } },
      { label: r.on ? 'Turn off' : 'Turn on', onClick: function () { r.on = !r.on; r.draft = false; log((r.on ? 'Turned on' : 'Turned off') + ' classification rule', r.name); CF.render(); } },
      '-', { label: 'Delete', danger: true, onClick: function () { CF.confirm('Delete “' + esc(r.name) + '”?', 'Transactions it labeled keep their labels until the next re-import.', 'Delete', function () { X().rules = X().rules.filter(function (x) { return x !== r; }); log('Deleted classification rule', r.name); CF.render(); }, true); } }]; } });

  /* =========== 2. Rate limits =========== */
  var TH = { BLOCKED: ['Blocked', 'bad'], THROTTLED: ['Slowed down', 'warn'], CLEARED: ['Cleared', 'good'] };
  listPage({ route: '/admin/rate-limits', title: 'Rate limits and abuse', subtitle: 'Limits that protect the platform, and who hit them in the last 24 hours',
    rows: function () { return X().throttled; }, tableTitle: 'Blocked or slowed in the last 24 hours',
    figures: function (rows) { return [{ label: 'Blocked', value: CF.int(rows.filter(function (r) { return r.status === 'BLOCKED'; }).length), tone: 'loss' }, { label: 'Slowed down', value: CF.int(rows.filter(function (r) { return r.status === 'THROTTLED'; }).length) }, { label: 'Requests rejected', value: CF.int(rows.reduce(function (s, r) { return s + r.hits; }, 0)) }, { label: 'Limits on', value: X().limits.filter(function (l) { return l.on; }).length + ' of ' + X().limits.length }]; },
    top: function () { return block('Limits', 'changes apply within a minute', '', '<div class="divide-y divide-line">' + X().limits.map(function (l) { return '<div class="flex flex-wrap items-center gap-4 px-4 py-3"><span class="flex-1 min-w-[220px]"><span class="block text-[14px] text-slate-950">' + esc(l.name) + '</span><span class="block text-[12px] text-mute">' + esc(l.scope) + '</span></span><span class="flex items-center gap-2"><input data-rlv="' + l.id + '" type="number" min="1" class="cf-input num text-right" style="height:32px;width:90px" value="' + l.limit + '"><span class="text-[13px] text-mute w-36">' + esc(l.unit) + '</span></span><label class="relative inline-flex items-center cursor-pointer"><input type="checkbox" data-rlon="' + l.id + '" class="sr-only peer"' + (l.on ? ' checked' : '') + '><span class="w-9 h-5 rounded-full bg-slate-300 peer-checked:bg-slate-950"></span><span class="absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4"></span></label></div>'; }).join('') + '</div>'); },
    columns: [
      { label: 'Who', render: function (r) { return '<span class="font-medium text-slate-950 ' + (/^\d/.test(r.who) ? 'font-mono text-[12px]' : '') + '">' + esc(r.who) + '</span>'; } },
      { label: 'Limit hit', render: function (r) { return two(esc(r.rule), CF.int(r.hits) + ' rejected requests'); } },
      { label: 'Why', render: function (r) { return '<span class="text-slate-700">' + esc(r.note) + '</span>'; } },
      { label: 'Since', render: function (r) { return CF.ago(r.at); } },
      { label: 'Status', render: function (r) { return statusCell(TH, r.status); } }],
    menu: function (r) { return [{ label: 'Clear and let them back in', disabled: r.status === 'CLEARED', onClick: function () { r.status = 'CLEARED'; log('Cleared rate limit block', r.who); CF.render(); CF.toast(r.who + ' cleared'); } }, { label: 'Block for 7 days', danger: true, disabled: r.status === 'BLOCKED', onClick: function () { r.status = 'BLOCKED'; log('Blocked for abuse', r.who); CF.render(); } }, /^\d/.test(r.who) ? { label: 'Add IP to blocklist', onClick: function () { if (CF.admin2) CF.admin2().risk.blocklist.unshift({ id: 'bl' + Date.now(), kind: 'IP', value: r.who, reason: r.note, at: new Date().toISOString(), by: meEmail() }); log('Added IP to blocklist', r.who); CF.toast('Added to the blocklist'); } } : null]; },
    mount: function (app) {
      app.querySelectorAll('[data-rlv]').forEach(function (i) { i.addEventListener('change', function () { var l = X().limits.find(function (x) { return x.id === i.getAttribute('data-rlv'); }); var v = Math.max(1, Number(i.value) || 1); l.limit = v; log('Changed rate limit', l.name + ' → ' + v + ' ' + l.unit); CF.toast('Saved'); }); });
      app.querySelectorAll('[data-rlon]').forEach(function (i) { i.addEventListener('change', function () { var l = X().limits.find(function (x) { return x.id === i.getAttribute('data-rlon'); }); l.on = i.checked; log((l.on ? 'Turned on' : 'Turned off') + ' rate limit', l.name); CF.toast(l.on ? 'Limit on' : 'Limit off'); }); });
    } });

  /* =========== 3. Backups =========== */
  listPage({ route: '/admin/backups', title: 'Backups and restore tests', subtitle: 'Proof that backups can actually be restored · test at least once a month',
    rows: function () { return X().backups; }, tableTitle: 'Restore tests',
    figures: function (rows) { var last = rows[0]; var days = Math.round((Math.max(NOW, Date.now()) - Date.parse(last.at)) / 86400000); return [{ label: 'Last backup', value: '1 h ago', sub: 'every hour · kept 35 days' }, { label: 'Last restore test', value: days + ' days ago', sub: last.result === 'PASS' ? 'passed' : 'failed', tone: days > 31 || last.result !== 'PASS' ? 'loss' : null }, { label: 'Data loss at worst', value: '1 hour', sub: 'recovery point' }, { label: 'Time to restore', value: last.took, sub: 'last test' }]; },
    headActions: function () { return ui.btn(CF.icon('refresh', 'w-4 h-4') + 'Run restore test', { kind: 'primary', data: 'data-bkrun' }); },
    columns: [
      { label: 'When', render: function (r) { return two(CF.date(r.at), CF.ago(r.at)); } },
      { label: 'Backup', render: function (r) { return two(r.size, esc(r.env)); } },
      { label: 'Took', align: 'right', render: function (r) { return r.took; } },
      { label: 'Checks', render: function (r) { return '<span class="block max-w-[360px] truncate text-slate-700" title="' + esc(r.checks) + '">' + esc(r.checks) + '</span>'; } },
      { label: 'Result', render: function (r) { return r.result === 'PASS' ? ui.status('Passed', 'good') : r.result === 'RUNNING' ? ui.status('Running', 'info') : ui.status('Failed', 'bad'); } }],
    detail: function (r) { return { title: 'Restore test · ' + CF.date(r.at), body: ui.kv([['Result', r.result === 'PASS' ? 'Passed' : 'Failed'], ['Backup size', r.size], ['Restored into', esc(r.env)], ['Took', r.took], ['Checks', esc(r.checks)], ['Run by', esc(r.by)]]) }; },
    mount: function (app) { var b = app.querySelector('[data-bkrun]'); if (b) b.addEventListener('click', function () { CF.confirm('Run a restore test now?', 'Restores last night’s backup into an isolated environment, checks row counts and tax totals for 50 sample users, then deletes it. Users are not affected.', 'Run test', function () { var t = { id: 'bk' + Date.now(), kind: 'Restore test', at: new Date().toISOString(), env: 'Isolated restore environment', size: '418 GB', took: '—', result: 'RUNNING', by: meEmail(), checks: 'Restoring…' }; X().backups.unshift(t); CF.render(); setTimeout(function () { t.result = 'PASS'; t.took = '36 min'; t.checks = 'Row counts match · tax totals for 50 sample users match · app boots'; log('Ran restore test', 'passed'); CF.save(); if (/admin\/backups/.test(location.hash)) CF.render(); CF.toast('Restore test passed'); }, 1500); }); }); } });

  /* =========== 4. Leads =========== */
  var LD = { NEW: ['New', 'info'], CONTACTED: ['Contacted', 'warn'], QUALIFIED: ['Qualified', 'info'], WON: ['Won', 'good'], LOST: ['Lost', 'muted'] };
  var USE = { individual: 'Individual', firm: 'Accounting firm', business: 'Business', '': 'Not given' };
  listPage({ route: '/admin/leads', title: 'Leads', subtitle: 'Messages from “Talk to sales” on the website', minW: '960px',
    rows: function () { return X().leads; },
    tabs: [{ key: 'open', label: 'Open', filter: function (r) { return ['NEW', 'CONTACTED', 'QUALIFIED'].indexOf(r.status) >= 0; } }, { key: 'closed', label: 'Won or lost', filter: function (r) { return r.status === 'WON' || r.status === 'LOST'; } }],
    search: function (r) { return r.name + ' ' + r.email + ' ' + r.company + ' ' + r.message; }, searchPlaceholder: 'Search name, company or message', barNote: 'Reply within 1 business day',
    columns: [
      { label: 'Contact', render: function (r) { return two(esc(r.name), esc(r.email), 'font-medium text-slate-950'); } },
      { label: 'Company', render: function (r) { return two(esc(r.company || '—'), esc(r.role || '')); } },
      { label: 'Need', render: function (r) { return two(USE[r.useCase] || r.useCase, esc(r.volume) + ' transactions'); } },
      { label: 'Message', render: function (r) { return '<span class="block max-w-[300px] truncate text-slate-700" title="' + esc(r.message) + '">' + esc(r.message) + '</span>'; } },
      { label: 'Received', render: function (r) { return two(CF.ago(r.at), r.owner ? esc(r.owner) : 'Unassigned'); } },
      { label: 'Status', render: function (r) { return statusCell(LD, r.status); } }],
    detail: function (r) { return { eyebrow: esc(r.email), title: esc(r.name) + (r.company ? ' · ' + esc(r.company) : ''), body: ui.kv([['Role', esc(r.role || '—')], ['Needs', USE[r.useCase] || r.useCase], ['Volume', esc(r.volume) + ' transactions per year'], ['Message', esc(r.message)], ['Received', CF.dateTime(r.at)], ['Owner', r.owner ? esc(r.owner) : 'Nobody yet'], ['Status', LD[r.status][0] + (r.lostReason ? ' · ' + esc(r.lostReason) : '')]]), footer: ui.btn('Reply', { kind: 'primary', data: 'data-rp' }), mount: function (box, close) { box.querySelector('[data-rp]').addEventListener('click', function () { close(); setTimeout(function () { reply(r); }, 50); }); } }; },
    menu: function (r) { return [{ label: 'Reply', onClick: function () { reply(r); } }, { label: 'Assign to me', disabled: r.owner === meEmail(), onClick: function () { r.owner = meEmail(); CF.save(); CF.render(); } }, { header: 'Set status' }].concat(Object.keys(LD).map(function (k) { return { label: LD[k][0], meta: r.status === k ? 'Current' : '', onClick: function () { if (k === 'LOST') { formDrawer({ eyebrow: esc(r.name), title: 'Mark as lost', fields: [{ name: 'why', label: 'Why did we lose it?', type: 'select', options: ['Too expensive', 'Missing a feature', 'Chose a competitor', 'No response', 'Not a fit'] }], onSave: function (d) { r.status = 'LOST'; r.lostReason = d.why; log('Lead lost', r.email + ' · ' + d.why); CF.render(); } }); return; } r.status = k; log('Lead status', r.email + ' → ' + LD[k][0]); CF.render(); } }; })).concat(['-', { label: 'Create firm workspace', disabled: r.useCase !== 'firm', onClick: function () { r.status = 'WON'; log('Created firm from lead', r.company); CF.render(); CF.toast(r.company + ' added to Firms & partners'); } }]); } });
  function reply(r) { emailDrawer({ to: r.email, title: 'Reply to ' + esc(r.name), subject: 'Re: CoinFetchr for ' + (r.company || 'your taxes'), body: 'Hi ' + r.name.split(' ')[0] + ',\n\nThanks for reaching out. ' + (r.useCase === 'firm' ? 'Client workspaces let you manage every client from one login, and each client can share access with you directly. ' : r.useCase === 'business' ? 'For businesses we offer monthly reports and invoice billing with payment terms. ' : '') + 'Would a 20-minute call this week work? Here is my calendar: https://cal.coinfetchr.com/' + meName().split(' ')[0].toLowerCase() + '\n\nBest,\n' + meName() + '\nCoinFetchr', onSend: function () { if (r.status === 'NEW') r.status = 'CONTACTED'; if (!r.owner) r.owner = meEmail(); log('Replied to lead', r.email); CF.render(); CF.toast('Reply sent'); } }); }

  /* =========== 5. Setup funnel =========== */
  CF.route('/admin/onboarding', function () {
    var steps = [['Started setup', 4820], ['1. Filing status', 4610], ['2. State', 4490], ['3. Crypto activity', 3980], ['4. Other income', 3720], ['5. Prior losses', 3610], ['Finished', 3540]];
    var mine = CF.ux && CF.ux().setupDone ? 1 : 0;
    var fs = [['Single', 2210], ['Married, filing jointly', 980], ['Head of household', 240], ['Married, filing separately', 110]];
    var acts = [['Bought and sold', 3290], ['Swapped coins', 2410], ['Staking or rewards', 1720], ['DeFi', 980], ['NFTs', 520], ['Used a foreign exchange', 640], ['Gifts', 310], ['Lost or scammed', 220], ['Mining', 140], ['Futures', 260]];
    var biggest = steps.slice(1).reduce(function (m, s, i) { var drop = steps[i][1] - s[1]; return drop > m.drop ? { name: s[0], drop: drop } : m; }, { drop: 0 });
    var figs = ui.figures([{ label: 'Started (30 days)', value: CF.int(steps[0][1] + mine) }, { label: 'Finished', value: CF.int(steps[6][1] + mine), sub: (steps[6][1] / steps[0][1] * 100).toFixed(1) + '% completion' }, { label: 'Biggest drop', value: biggest.name.replace(/^\d\. /, ''), sub: CF.int(biggest.drop) + ' people left here', tone: 'loss' }, { label: 'Median time', value: '1 min 48 s' }]);
    var funnel = '<ul class="px-4 py-3 space-y-2">' + steps.map(function (s, i) { var pct = s[1] / steps[0][1] * 100, drop = i ? steps[i - 1][1] - s[1] : 0; return '<li class="grid grid-cols-[minmax(0,170px)_minmax(80px,1fr)_120px] items-center gap-3"><span class="text-[13px] text-slate-950">' + s[0] + '</span><span class="h-6 rounded bg-slate-100 overflow-hidden"><span class="block h-full rounded bg-slate-700" style="width:' + pct + '%"></span></span><span class="text-right text-[13px] num"><span class="text-slate-950">' + CF.int(s[1]) + '</span>' + (drop ? ' <span class="' + (s[0] === biggest.name ? 'text-red-700 font-medium' : 'text-mute') + '">−' + CF.int(drop) + '</span>' : '') + '</span></li>'; }).join('') + '</ul>';
    return ui.page({ title: 'Setup questions', subtitle: 'How far new users get through the 5 setup questions, and what they answer · last 30 days' }) + figs +
      '<div class="mt-6">' + block('Funnel', 'people who reached each step', '', funnel) + '</div>' +
      '<div class="mt-6 grid xl:grid-cols-2 gap-6">' + block('Filing status', 'question 1', '', bars(fs)) + block('Crypto activity', 'question 3 · more than one allowed', '', bars(acts)) + '</div>' +
      '<p class="mt-4 text-[13px] text-mute">Question 3 loses the most people. Consider making it skippable by default or splitting it into two shorter questions.</p>';
  }, OPTS('Setup questions'));

  /* =========== 6. Feature requests =========== */
  var FR = { UNDER_REVIEW: ['Under review', 'muted'], PLANNED: ['Planned', 'info'], IN_PROGRESS: ['In progress', 'info'], SHIPPED: ['Shipped', 'good'], WONT_DO: ['Won’t do', 'muted'] };
  listPage({ route: '/admin/feature-requests', title: 'Feature requests', subtitle: 'What users ask for, from support, feedback and sales · linked to the changelog when shipped',
    rows: function () { return X().features.sort(function (a, b) { return b.votes - a.votes; }); },
    tabs: [{ key: 'open', label: 'Open', filter: function (r) { return ['SHIPPED', 'WONT_DO'].indexOf(r.status) < 0; } }, { key: 'done', label: 'Shipped or declined', filter: function (r) { return ['SHIPPED', 'WONT_DO'].indexOf(r.status) >= 0; } }],
    search: function (r) { return r.title + ' ' + r.area; }, searchPlaceholder: 'Search requests', barNote: 'Sorted by votes',
    columns: [
      { label: 'Request', render: function (r) { return two(esc(r.title), esc(r.area), 'font-medium text-slate-950'); } },
      { label: 'Votes', align: 'right', render: function (r) { return two(CF.int(r.votes), CF.int(r.paying) + ' paying'); } },
      { label: 'Status', render: function (r) { return two(statusCell(FR, r.status), r.note ? esc(r.note) : ''); } },
      { label: 'Changelog', render: function (r) { var e = r.changelog && CF.changelog ? CF.changelog().entries.find(function (x) { return x.id === r.changelog; }) : null; return e ? '<a href="#/admin/changelog' + (e.status === 'PUBLISHED' ? '' : '?status=' + e.status) + '" class="text-[13px] underline underline-offset-2 text-slate-700">' + esc(e.status === 'PUBLISHED' ? 'Published' : e.status === 'SCHEDULED' ? 'Scheduled' : 'Draft') + '</a>' : '<span class="text-mute">—</span>'; } }],
    create: { label: 'Add request', logAs: 'Added feature request', fields: [{ name: 'title', label: 'Request', required: true, full: true, placeholder: 'What users want to be able to do' }, { name: 'area', label: 'Area', type: 'select', options: ['Tax', 'Forms', 'Imports', 'Accountants', 'Businesses', 'App', 'International'] }, { name: 'votes', label: 'Votes so far', type: 'number', value: 1, min: 1 }],
      build: function (d) { var dup = X().features.find(function (f) { return f.title.toLowerCase() === d.title.toLowerCase(); }); if (dup) { dup.votes += d.votes || 1; return null; } return { id: 'fr' + Date.now(), title: d.title, area: d.area, votes: d.votes || 1, paying: 0, status: 'UNDER_REVIEW' }; } },
    menu: function (r) { return [{ header: 'Set status' }].concat(Object.keys(FR).map(function (k) { return { label: FR[k][0], meta: r.status === k ? 'Current' : '', onClick: function () { r.status = k; log('Feature request status', r.title + ' → ' + FR[k][0]); if (k === 'SHIPPED' && !r.changelog && CF.changelog) { var e = { id: 'c' + Date.now(), date: '', tag: 'NEW', area: 'APP', title: r.title, body: 'You asked for this — ' + CF.int(r.votes) + ' of you. It is live now.', href: '', status: 'DRAFT', inApp: true, email: true, author: meEmail() }; CF.changelog().entries.unshift(e); r.changelog = e.id; CF.toast('Shipped · a changelog draft is ready'); } CF.render(); } }; })).concat(['-', { label: 'Add votes', onClick: function () { formDrawer({ eyebrow: esc(r.title), title: 'Add votes', fields: [{ name: 'n', label: 'Votes to add', type: 'number', value: 1, min: 1 }, { name: 'paid', label: 'From paying customers', type: 'checkbox' }], onSave: function (d) { var n = Math.max(1, d.n || 1); r.votes += n; if (d.paid) r.paying += n; CF.render(); } }); } }, { label: 'Delete', danger: true, onClick: function () { CF.confirm('Delete this request?', '', 'Delete', function () { X().features = X().features.filter(function (x) { return x !== r; }); CF.render(); }, true); } }]); },
  });

  /* =========== 7. Attribution =========== */
  CF.route('/admin/attribution', function (p, q) {
    q = q || {};
    var range = q.range === '90' ? 90 : q.range === '365' ? 365 : 30, k = range / 30;
    var ch = [['Organic search', 9400, 1210, 182, 0], ['Paid search', 3100, 520, 74, 6800], ['Accountant referrals', 1450, 410, 121, 2900], ['Exchange landing pages', 2800, 390, 63, 0], ['Direct', 4200, 360, 58, 0], ['Social', 2300, 180, 14, 1200], ['Email', 900, 95, 22, 0]].map(function (c) { return { name: c[0], visits: Math.round(c[1] * k), signups: Math.round(c[2] * k), paid: Math.round(c[3] * k), spend: Math.round(c[4] * k) }; });
    var rev = function (c) { return c.paid * 74; };
    var tot = ch.reduce(function (s, c) { return { v: s.v + c.visits, s: s.s + c.signups, p: s.p + c.paid, sp: s.sp + c.spend }; }, { v: 0, s: 0, p: 0, sp: 0 });
    var tabs = ui.tabs([['30', 'Last 30 days'], ['90', 'Last 90 days'], ['365', 'Last 12 months']].map(function (t) { return { key: t[0], label: t[1], href: '#/admin/attribution' + (t[0] === '30' ? '' : '?range=' + t[0]) }; }), String(range));
    var figs = ui.figures([{ label: 'Visitors', value: CF.int(tot.v) }, { label: 'Sign-ups', value: CF.int(tot.s), sub: (tot.s / tot.v * 100).toFixed(1) + '% of visitors' }, { label: 'New paying customers', value: CF.int(tot.p), sub: (tot.p / tot.s * 100).toFixed(1) + '% of sign-ups' }, { label: 'Cost per paying customer', value: money(tot.sp / Math.max(1, tot.p)), sub: 'blended, all channels' }]);
    var tbl = ui.table({ minW: '960px', rows: ch.sort(function (a, b) { return b.paid - a.paid; }), rowClick: false, columns: [
      { label: 'Channel', render: function (c) { return '<span class="font-medium text-slate-950">' + esc(c.name) + '</span>'; } },
      { label: 'Visitors', align: 'right', render: function (c) { return CF.int(c.visits); } },
      { label: 'Sign-ups', align: 'right', render: function (c) { return two(CF.int(c.signups), (c.signups / c.visits * 100).toFixed(1) + '%'); } },
      { label: 'Paying', align: 'right', render: function (c) { return two(CF.int(c.paid), (c.paid / c.signups * 100).toFixed(1) + '%'); } },
      { label: 'Revenue (year 1)', align: 'right', render: function (c) { return money(rev(c)); } },
      { label: 'Spend', align: 'right', render: function (c) { return c.spend ? money(c.spend) : '<span class="text-mute">—</span>'; } },
      { label: 'Cost per customer', align: 'right', render: function (c) { if (!c.spend) return '<span class="text-mute">—</span>'; var cac = c.spend / Math.max(1, c.paid); return '<span class="num ' + (cac > 74 ? 'text-red-700 font-medium' : 'text-slate-950') + '">' + money(cac) + '</span>'; } }] });
    var camp = [['google / cpc / crypto-tax-software', 41], ['google / cpc / 1099-da', 22], ['newsletter / email / nov-tax-tips', 22], ['reddit / social / r-cryptotax', 9], ['twitter / social / launch', 5]];
    return { html: ui.page({ title: 'Attribution', subtitle: 'Which channels bring paying customers · first touch, from UTM tags and referrers', tabs: tabs }) + figs + '<div class="mt-6">' + tbl + '</div><p class="mt-2 text-[12px] text-mute">Revenue uses the average first-year price ($74). Cost per customer above $74 means the channel loses money in year one.</p>' + '<div class="mt-8 grid xl:grid-cols-2 gap-6">' + block('Top campaigns', 'paying customers', '', bars(camp.map(function (c) { return [c[0], Math.round(c[1] * k)]; }))) + block('Spend', 'enter monthly ad spend so cost per customer stays accurate', '', '<div class="p-4 space-y-3">' + [['Paid search', 6800], ['Social', 1200], ['Accountant referral rewards', 2900]].map(function (s) { return '<label class="flex items-center justify-between gap-3 text-[13px]"><span class="text-slate-700">' + s[0] + '</span><span class="flex items-center gap-1">$<input type="number" class="cf-input num text-right" style="height:32px;width:110px" value="' + s[1] + '" data-spend></span></label>'; }).join('') + '<div class="text-right">' + ui.btn('Save spend', { size: 'sm', data: 'data-spendsave' }) + '</div></div>') + '</div>',
      mount: function (app) { var b = app.querySelector('[data-spendsave]'); if (b) b.addEventListener('click', function () { log('Updated marketing spend', 'monthly'); CF.toast('Spend saved'); }); } };
  }, OPTS('Attribution'));

  /* =========== 8. Website pages =========== */
  var PG = { PUBLISHED: ['Published', 'good'], DRAFT: ['Draft', 'muted'], SCHEDULED: ['Scheduled', 'info'] };
  listPage({ route: '/admin/pages', title: 'Website pages', subtitle: 'Marketing pages, exchange landing pages and blog posts · search titles and descriptions',
    rows: function () { return X().pages; },
    tabs: [{ key: 'all', label: 'All', filter: function () { return true; } }, { key: 'blog', label: 'Blog', filter: function (r) { return r.kind === 'Blog post'; } }, { key: 'landing', label: 'Landing pages', filter: function (r) { return r.kind === 'Landing page'; } }],
    search: function (r) { return r.name + ' ' + r.path + ' ' + r.seoTitle; }, searchPlaceholder: 'Search pages',
    columns: [
      { label: 'Page', render: function (r) { return two(esc(r.name), '<span class="font-mono">' + esc(r.path) + '</span>', 'font-medium text-slate-950'); } },
      { label: 'Type', render: function (r) { return esc(r.kind); } },
      { label: 'Search title', render: function (r) { var n = r.seoTitle.length; return '<span class="block max-w-[300px] truncate text-slate-700" title="' + esc(r.seoTitle) + '">' + esc(r.seoTitle) + '</span><span class="block text-[12px] ' + (n > 60 ? 'text-amber-800' : 'text-mute') + '">' + n + ' / 60 characters</span>'; } },
      { label: 'Views (30d)', align: 'right', render: function (r) { return r.views ? CF.int(r.views) : '<span class="text-mute">—</span>'; } },
      { label: 'Status', render: function (r) { return two(statusCell(PG, r.status), 'Edited ' + CF.ago(r.edited)); } }],
    create: { label: 'New blog post', logAs: 'Created blog post', fields: [{ name: 'name', label: 'Title', required: true, full: true }, { name: 'path', label: 'Address', required: true, placeholder: '/blog/…', mono: true }, { name: 'seoTitle', label: 'Search title', hint: 'Up to 60 characters' }, { name: 'desc', label: 'Search description', type: 'textarea', hint: 'Up to 155 characters. Shown under the title in Google.' }],
      validate: function (d) { return /^\/[a-z0-9\-\/]+$/.test(d.path) ? (X().pages.some(function (p0) { return p0.path === d.path; }) ? 'Another page already uses that address.' : null) : 'Use a lowercase address like /blog/my-post.'; },
      build: function (d) { return { id: 'pg' + Date.now(), name: d.name, path: d.path, kind: 'Blog post', seoTitle: d.seoTitle || d.name, desc: d.desc || '', status: 'DRAFT', edited: new Date().toISOString(), by: meEmail(), views: 0 }; }, done: 'Draft saved' },
    menu: function (r) { return [{ label: 'Edit search details', onClick: function () { formDrawer({ eyebrow: esc(r.path), title: 'Search details', row: r, fields: [{ name: 'seoTitle', label: 'Search title', full: true, hint: 'Up to 60 characters' }, { name: 'desc', label: 'Search description', type: 'textarea', hint: 'Up to 155 characters' }], validate: function (d) { return d.seoTitle.length > 70 ? 'Shorten the title: Google cuts it after about 60 characters.' : d.desc.length > 200 ? 'Shorten the description.' : null; }, onSave: function (d) { r.seoTitle = d.seoTitle; r.desc = d.desc; r.edited = new Date().toISOString(); r.by = meEmail(); log('Edited page search details', r.path); CF.render(); CF.toast('Saved'); } }); } }, { label: r.status === 'PUBLISHED' ? 'Unpublish' : 'Publish now', onClick: function () { r.status = r.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED'; r.edited = new Date().toISOString(); log((r.status === 'PUBLISHED' ? 'Published ' : 'Unpublished ') + 'page', r.path); CF.render(); } }, { label: 'View on website', disabled: r.kind === 'Blog post', onClick: function () { CF.go(r.path === '/' ? '/' : r.path); } }]; } });

  /* =========== 9. Translations =========== */
  var LANGS = [['fr', 'French'], ['de', 'German'], ['es', 'Spanish']];
  var TS = { DONE: ['Translated', 'good'], REVIEW: ['Needs review', 'warn'], MISSING: ['Missing', 'bad'] };
  listPage({ route: '/admin/translations', title: 'Translations', subtitle: 'Emails, help articles and announcements in French, German and Spanish · users without a translation get English',
    rows: function () { return X().translations; },
    tabs: [{ key: 'todo', label: 'Needs work', filter: function (r) { return LANGS.some(function (l) { return r[l[0]] !== 'DONE'; }); } }, { key: 'all', label: 'All', filter: function () { return true; } }],
    top: function (rows) { return '<div class="grid sm:grid-cols-3 gap-4 mb-6">' + LANGS.map(function (l) { var done = rows.filter(function (r) { return r[l[0]] === 'DONE'; }).length, pct = Math.round(done / rows.length * 100); return '<div class="bg-white border border-line rounded p-4"><p class="text-[13px] text-mute">' + l[1] + '</p><p class="mt-1 text-[22px] font-semibold num text-slate-950">' + pct + '%</p><div class="mt-2">' + hbar(pct, 'bg-slate-700') + '</div><p class="mt-2 text-[12px] text-mute">' + done + ' of ' + rows.length + ' translated</p></div>'; }).join('') + '</div>'; },
    columns: [{ label: 'Item', render: function (r) { return two(esc(r.item), esc(r.kind), 'font-medium text-slate-950'); } }].concat(LANGS.map(function (l) { return { label: l[1], render: function (r) { return '<button type="button" data-trc="' + r.id + '|' + l[0] + '" class="text-left">' + statusCell(TS, r[l[0]]) + '</button>'; } }; })),
    menu: function (r) { return [{ label: 'Draft missing ones with machine translation', onClick: function () { var n = 0; LANGS.forEach(function (l) { if (r[l[0]] === 'MISSING') { r[l[0]] = 'REVIEW'; n++; } }); log('Machine-translated drafts', r.item + ' · ' + n); CF.render(); CF.toast(n ? plural(n, 'draft') + ' created · needs a human review' : 'Nothing missing'); } }, { label: 'Mark all reviewed', onClick: function () { LANGS.forEach(function (l) { if (r[l[0]] === 'REVIEW') r[l[0]] = 'DONE'; }); log('Reviewed translations', r.item); CF.render(); } }]; },
    mount: function (app) { app.querySelectorAll('[data-trc]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var pr = b.getAttribute('data-trc').split('|'), r = X().translations.find(function (x) { return x.id === pr[0]; }), lang = LANGS.find(function (l) { return l[0] === pr[1]; }); CF.drawer({ eyebrow: esc(r.item) + ' · ' + lang[1], title: TS[r[pr[1]]][0], wide: true, body: '<div class="grid sm:grid-cols-2 gap-4"><div><p class="cf-label">English</p><div class="border border-line rounded bg-wash p-3 text-[13px] text-slate-700 min-h-[120px]">Your Form 1099-DA from Kraken has arrived. We matched it line by line with your records — 2 lines differ. Open Reports → 1099-DA to see why.</div></div><div><p class="cf-label">' + lang[1] + '</p><textarea data-trtext rows="6" class="cf-input">' + (r[pr[1]] === 'MISSING' ? '' : lang[0] === 'fr' ? 'Votre formulaire 1099-DA de Kraken est arrivé. Nous l’avons rapproché ligne par ligne de vos données — 2 lignes diffèrent.' : lang[0] === 'de' ? 'Ihr Formular 1099-DA von Kraken ist da. Wir haben es Zeile für Zeile abgeglichen — 2 Zeilen weichen ab.' : 'Su formulario 1099-DA de Kraken ha llegado. Lo comparamos línea por línea: 2 líneas difieren.') + '</textarea></div></div>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save as reviewed', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { if (!box.querySelector('[data-trtext]').value.trim()) { CF.toast('Write the translation first', 'warn'); return; } r[pr[1]] = 'DONE'; log('Saved translation', r.item + ' · ' + lang[1]); close(); CF.render(); CF.toast('Saved'); }); } }); }); }); } });

  /* =========== 10. Blocked emails =========== */
  var SUP = { BOUNCE: ['Bounced', 'bad'], COMPLAINT: ['Spam complaint', 'bad'], UNSUBSCRIBED: ['Unsubscribed', 'muted'], MANUAL: ['Added by staff', 'muted'] };
  listPage({ route: '/admin/suppression', title: 'Blocked email addresses', subtitle: 'Addresses we never email · protects our sending reputation',
    rows: function () { return X().suppression; },
    tabs: [{ key: 'all', label: 'All', filter: function () { return true; } }, { key: 'BOUNCE', label: 'Bounced', filter: function (r) { return r.reason === 'BOUNCE'; } }, { key: 'COMPLAINT', label: 'Complaints', filter: function (r) { return r.reason === 'COMPLAINT'; } }, { key: 'UNSUBSCRIBED', label: 'Unsubscribed', filter: function (r) { return r.reason === 'UNSUBSCRIBED'; } }],
    search: function (r) { return r.email; }, searchPlaceholder: 'Search an email address',
    columns: [{ label: 'Address', render: function (r) { return '<span class="font-medium text-slate-950">' + esc(r.email) + '</span>'; } }, { label: 'Reason', render: function (r) { return two(statusCell(SUP, r.reason), esc(r.detail)); } }, { label: 'Since', render: function (r) { return two(CF.date(r.at), CF.ago(r.at)); } }],
    create: { label: 'Block an address', logAs: 'Blocked email address', fields: [{ name: 'email', label: 'Email address', type: 'email', required: true, full: true }, { name: 'detail', label: 'Reason', full: true }], validate: function (d) { return !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email) ? 'Enter a valid email address.' : X().suppression.some(function (s) { return s.email === d.email.toLowerCase(); }) ? 'That address is already blocked.' : null; }, build: function (d) { return { id: 'sp' + Date.now(), email: d.email.toLowerCase(), reason: 'MANUAL', detail: d.detail || 'Added by staff', at: new Date().toISOString() }; }, done: 'Address blocked' },
    menu: function (r) { return [{ label: 'Unblock', danger: r.reason === 'COMPLAINT', onClick: function () { CF.confirm('Unblock ' + esc(r.email) + '?', r.reason === 'COMPLAINT' ? 'They marked our email as spam. Only unblock if they asked you to, in writing.' : r.reason === 'UNSUBSCRIBED' ? 'Only unblock if they asked to receive emails again.' : 'Emails to this address will be sent again. If it still bounces, it will be blocked again.', 'Unblock', function () { X().suppression = X().suppression.filter(function (x) { return x !== r; }); log('Unblocked email address', r.email); CF.render(); CF.toast('Unblocked'); }, r.reason === 'COMPLAINT'); } }]; },
    headActions: function (rows) { return ui.btn(CF.icon('download', 'w-4 h-4') + 'Export', { data: 'data-supexp' }); },
    mount: function (app, rows) { var b = app.querySelector('[data-supexp]'); if (b) b.addEventListener('click', function () { csv('blocked-emails.csv', [['Email', 'Reason', 'Detail', 'Since']].concat(rows.map(function (r) { return [r.email, r.reason, r.detail, r.at.slice(0, 10)]; }))); }); } });

  /* =========== 11. Contracts =========== */
  var CT = { ACTIVE: ['Active', 'good'], RENEWAL: ['Up for renewal', 'warn'], ENDED: ['Ended', 'muted'] };
  listPage({ route: '/admin/contracts', title: 'Business contracts', subtitle: 'Firms and companies billed by invoice, with seats, PO numbers and payment terms', minW: '1000px',
    rows: function () { return X().contracts; },
    tabs: [{ key: 'live', label: 'Active', filter: function (r) { return r.status !== 'ENDED'; } }, { key: 'ended', label: 'Ended', filter: function (r) { return r.status === 'ENDED'; } }],
    figures: function (rows) { var live = rows.filter(function (r) { return r.status !== 'ENDED'; }); return [{ label: 'Contract value', value: money(live.reduce(function (s, r) { return s + r.price; }, 0)), sub: 'per year' }, { label: 'Contracts', value: CF.int(live.length) }, { label: 'Up for renewal', value: CF.int(rows.filter(function (r) { return r.status === 'RENEWAL'; }).length), sub: 'within 60 days' }, { label: 'Seats', value: CF.int(live.reduce(function (s, r) { return s + r.seats; }, 0)) }]; },
    columns: [
      { label: 'Customer', render: function (r) { return two(esc(r.name), esc(r.kind) + (r.clients ? ' · ' + r.clients + ' clients' : ''), 'font-medium text-slate-950'); } },
      { label: 'Value', align: 'right', render: function (r) { return two(money(r.price), r.seats + ' seats'); } },
      { label: 'Billing', render: function (r) { return two(esc(r.billing) + ' · ' + esc(r.terms), r.po ? 'PO ' + esc(r.po) : 'No PO'); } },
      { label: 'Term', render: function (r) { return two(CF.date(r.start + 'T12:00:00Z') + ' –', CF.date(r.end + 'T12:00:00Z')); } },
      { label: 'Status', render: function (r) { return statusCell(CT, r.status); } }],
    create: { label: 'New contract', logAs: 'Created contract', fields: [{ name: 'name', label: 'Customer', required: true }, { name: 'kind', label: 'Type', type: 'select', options: ['Accounting firm', 'Business'] }, { name: 'contact', label: 'Billing contact email', type: 'email', required: true }, { name: 'seats', label: 'Seats', type: 'number', value: 2, min: 1 }, { name: 'price', label: 'Price per year (USD)', type: 'number', required: true, min: 0 }, { name: 'terms', label: 'Payment terms', type: 'select', options: ['Net 15', 'Net 30', 'Net 45', 'Net 60', 'Due on receipt'], value: 'Net 30' }, { name: 'po', label: 'PO number', placeholder: 'Optional' }, { name: 'start', label: 'Start date', type: 'date', required: true }],
      validate: function (d) { return d.price <= 0 ? 'Enter the yearly price.' : null; },
      build: function (d) { var end = new Date(Date.parse(d.start + 'T00:00:00Z') + 364 * 86400000).toISOString().slice(0, 10); return { id: 'ct' + Date.now(), name: d.name, kind: d.kind, seats: d.seats || 1, clients: 0, price: d.price, terms: d.terms, po: d.po, start: d.start, end: end, billing: 'Invoice', status: 'ACTIVE', contact: d.contact }; }, done: 'Contract created · first invoice scheduled' },
    detail: function (r) { return { eyebrow: esc(r.kind), title: esc(r.name), body: ui.kv([['Billing contact', esc(r.contact)], ['Seats', r.seats + (r.clients ? ' · ' + r.clients + ' client workspaces' : '')], ['Price', money(r.price) + ' per year'], ['Billing', esc(r.billing) + ' · ' + esc(r.terms)], ['PO number', r.po ? esc(r.po) : 'None'], ['Term', CF.date(r.start + 'T12:00:00Z') + ' to ' + CF.date(r.end + 'T12:00:00Z')], ['Status', CT[r.status][0]]]) }; },
    menu: function (r) { return [{ label: 'Send invoice', onClick: function () { log('Sent contract invoice', r.name + ' · ' + money(r.price)); CF.toast('Invoice for ' + money(r.price) + ' sent to ' + r.contact + ' · due ' + r.terms.toLowerCase()); } }, { label: 'Edit seats, price or PO', onClick: function () { formDrawer({ eyebrow: esc(r.name), title: 'Edit contract', row: r, fields: [{ name: 'seats', label: 'Seats', type: 'number', min: 1 }, { name: 'price', label: 'Price per year (USD)', type: 'number', min: 0 }, { name: 'po', label: 'PO number' }, { name: 'terms', label: 'Payment terms', type: 'select', options: ['Net 15', 'Net 30', 'Net 45', 'Net 60', 'Due on receipt'] }], onSave: function (d) { r.seats = d.seats || r.seats; r.price = d.price || r.price; r.po = d.po; r.terms = d.terms; log('Edited contract', r.name); CF.render(); CF.toast('Saved'); } }); } }, { label: 'Renew for another year', disabled: r.status === 'ENDED', onClick: function () { var s = new Date(Date.parse(r.end + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10); r.start = s; r.end = new Date(Date.parse(s + 'T00:00:00Z') + 364 * 86400000).toISOString().slice(0, 10); r.status = 'ACTIVE'; log('Renewed contract', r.name); CF.render(); CF.toast('Renewed until ' + CF.date(r.end + 'T12:00:00Z')); } }, '-', { label: 'End contract', danger: true, disabled: r.status === 'ENDED', onClick: function () { CF.confirm('End the contract with ' + esc(r.name) + '?', 'Their seats move to monthly card billing at the end of the term.', 'End contract', function () { r.status = 'ENDED'; log('Ended contract', r.name); CF.render(); }, true); } }]; } });

  /* =========== 12. Costs =========== */
  CF.route('/admin/costs', function () {
    var plans = CF.db.plans, users = { FREE: 9100, BASIC: 3800, STANDARD: 4200, PROFESSIONAL: 1300, ADVANCED: 380, PREMIUM: 92 };
    var perUser = { FREE: [0.9, 0.4, 0.05, 0, 0.6], BASIC: [1.6, 0.9, 0.08, 1.9, 1.4], STANDARD: [3.1, 1.8, 0.12, 3.5, 2.6], PROFESSIONAL: [7.4, 4.6, 0.15, 5.0, 4.1], ADVANCED: [22.0, 13.5, 0.2, 9.2, 7.5], PREMIUM: [61.0, 38.0, 0.3, 19.4, 22.0] };
    var COST = ['Hosting and database', 'Exchange and price APIs', 'Email', 'Payment fees', 'Support time'];
    var rows = plans.map(function (p) { var c = perUser[p.id] || [0, 0, 0, 0, 0], cost = c.reduce(function (s, v) { return s + v; }, 0); return { id: p.id, name: p.name, price: p.price, users: users[p.id] || 0, parts: c, cost: cost, margin: p.price ? (p.price - cost) / p.price * 100 : null }; });
    var totCost = rows.reduce(function (s, r) { return s + r.cost * r.users; }, 0), totRev = rows.reduce(function (s, r) { return s + r.price * r.users; }, 0);
    var figs = ui.figures([{ label: 'Cost to serve (per year)', value: money(totCost) }, { label: 'Revenue (per year)', value: money(totRev) }, { label: 'Gross margin', value: ((totRev - totCost) / totRev * 100).toFixed(1) + '%' }, { label: 'Free plan cost', value: money(rows[0].cost * rows[0].users), sub: money(rows[0].cost) + ' per free user', tone: 'loss' }]);
    var tbl = ui.table({ minW: '1000px', rows: rows, rowClick: false, columns: [{ label: 'Plan', render: function (r) { return two(esc(r.name), CF.int(r.users) + ' users', 'font-medium text-slate-950'); } }].concat(COST.map(function (c, i) { return { label: c, align: 'right', render: function (r) { return CF.money(r.parts[i]); } }; })).concat([{ label: 'Cost per user', align: 'right', render: function (r) { return '<span class="font-medium text-slate-950">' + CF.money(r.cost) + '</span>'; } }, { label: 'Price', align: 'right', render: function (r) { return money(r.price); } }, { label: 'Margin', align: 'right', render: function (r) { return r.margin == null ? '<span class="text-red-700">−' + CF.money(r.cost) + '</span>' : '<span class="num ' + (r.margin < 50 ? 'text-amber-800 font-medium' : 'text-slate-950') + '">' + r.margin.toFixed(0) + '%</span>'; } }]) });
    var heavy = [['free.whale@example.com', 'Free', 48200, 214.0], ['bot.trader@example.com', 'Advanced', 19800, 88.4], ['marcus.chen@example.com', 'Advanced', 17880, 79.1], ['defi.degen@example.com', 'Free', 12400, 61.2], ['omar.haddad@example.com', 'Premium', 52100, 58.7]];
    var heavyT = ui.table({ dense: true, rowClick: false, rows: heavy, columns: [{ label: 'User', render: function (h) { return esc(h[0]); } }, { label: 'Plan', render: function (h) { return h[1]; } }, { label: 'Transactions', align: 'right', render: function (h) { return CF.int(h[2]); } }, { label: 'Cost per year', align: 'right', render: function (h) { return '<span class="' + (h[1] === 'Free' ? 'text-red-700 font-medium' : '') + '">' + CF.money(h[3]) + '</span>'; } }] });
    return ui.page({ title: 'Cost per user', subtitle: 'What it costs to serve each plan for a year · from cloud bills, API invoices and support hours' }) + figs + '<div class="mt-6">' + tbl + '</div><p class="mt-2 text-[12px] text-mute">Exchange and price API costs grow with transactions, so heavy users on low plans cost the most. Consider a transaction limit on how much history Free accounts can import.</p>' +
      '<div class="mt-8">' + block('Most expensive users', 'last 12 months', '', '<div class="overflow-x-auto">' + heavyT.replace('bg-white border border-line rounded overflow-x-auto', 'overflow-x-auto') + '</div>') + '</div>';
  }, OPTS('Cost per user'));

  /* =========== 13 + 19. Partner payouts and firm verification =========== */
  var W9 = { RECEIVED: ['W-9 received', 'good'], MISSING: ['W-9 missing', 'warn'] };
  var VER = { VERIFIED: ['Verified', 'good'], PENDING: ['Checking', 'info'], UNVERIFIED: ['Not verified', 'bad'], REJECTED: ['Rejected', 'bad'] };
  listPage({ route: '/admin/payouts', title: 'Partner payouts', subtitle: 'Referral rewards for accounting firms · only verified partners with a W-9 can be paid', minW: '1000px',
    rows: function () { return X().partners; },
    figures: function (rows) { var owed = rows.reduce(function (s, r) { return s + (r.earned - r.paid); }, 0), ready = rows.filter(function (r) { return r.verified === 'VERIFIED' && r.w9 === 'RECEIVED' && r.earned > r.paid; }); return [{ label: 'Owed to partners', value: money(owed) }, { label: 'Ready to pay', value: money(ready.reduce(function (s, r) { return s + r.earned - r.paid; }, 0)), sub: plural(ready.length, 'partner') }, { label: 'Blocked', value: CF.int(rows.filter(function (r) { return r.earned > r.paid && !(r.verified === 'VERIFIED' && r.w9 === 'RECEIVED'); }).length), sub: 'missing W-9 or verification', tone: 'loss' }, { label: 'Need a 1099-NEC', value: CF.int(rows.filter(function (r) { return r.paid + 0 >= 600 || r.earned >= 600; }).length), sub: 'paid $600 or more this year' }]; },
    headActions: function () { return ui.btn(CF.icon('download', 'w-4 h-4') + '1099-NEC file', { data: 'data-nec' }) + ui.btn('Pay ready partners', { data: 'data-payall' }); },
    columns: [
      { label: 'Partner', render: function (r) { return two(esc(r.name), esc(r.email), 'font-medium text-slate-950'); } },
      { label: 'Earned / paid', align: 'right', render: function (r) { return two(money(r.earned), money(r.paid) + ' paid'); } },
      { label: 'Owed', align: 'right', render: function (r) { return '<span class="font-medium text-slate-950">' + money(r.earned - r.paid) + '</span>'; } },
      { label: 'Verification', render: function (r) { return two(statusCell(VER, r.verified), r.license ? esc(r.license) : 'No license number'); } },
      { label: 'Tax form', render: function (r) { return two(statusCell(W9, r.w9), esc(r.method)); } }],
    detail: function (r) { return { eyebrow: 'Partner', title: esc(r.name), body: ui.kv([['Email', esc(r.email)], ['Earned', money(r.earned)], ['Paid', money(r.paid)], ['Payout method', esc(r.method)], ['License', r.license ? esc(r.license) : 'Not given'], ['Verification', VER[r.verified][0]], ['W-9', W9[r.w9][0]], r.flag ? ['Risk note', '<span class="text-red-700">' + esc(r.flag) + '</span>'] : null]) }; },
    bottom: function () { return '<div class="mt-8">' + block('Payout history', '', '', '<div class="overflow-x-auto">' + ui.table({ dense: true, rowClick: false, rows: X().payouts, empty: 'No payouts yet.', columns: [{ label: 'Run', render: function (p) { return esc(p.ref); } }, { label: 'Date', render: function (p) { return CF.date(p.at); } }, { label: 'Partners', align: 'right', render: function (p) { return p.partners; } }, { label: 'Amount', align: 'right', render: function (p) { return money(p.amount); } }, { label: 'Status', render: function (p) { return ui.status('Paid', 'good'); } }] }).replace('bg-white border border-line rounded overflow-x-auto', 'overflow-x-auto') + '</div>') + '</div>'; },
    menu: function (r) { return [
      { label: 'Verify license', disabled: r.verified === 'VERIFIED', onClick: function () { formDrawer({ eyebrow: esc(r.name), title: 'Verify accountant license', row: { lic: r.license }, intro: 'Check the number on the state board of accountancy or the IRS enrolled agent lookup before approving.', fields: [{ name: 'lic', label: 'CPA license, PTIN or EA number', required: true, full: true, placeholder: 'e.g. CPA 118842 · California' }, { name: 'result', label: 'Lookup result', type: 'select', options: [{ value: 'VERIFIED', label: 'Found and active' }, { value: 'REJECTED', label: 'Not found or not active' }] }], onSave: function (d) { r.license = d.lic; r.verified = d.result; log('Partner verification', r.name + ' → ' + d.result); CF.render(); CF.toast(d.result === 'VERIFIED' ? r.name + ' verified' : 'Verification rejected · payouts blocked'); } }); } },
      { label: 'Request W-9', disabled: r.w9 === 'RECEIVED', onClick: function () { emailDrawer({ to: r.email, title: 'Request a W-9', subject: 'Please send your W-9 so we can pay your referral rewards', body: 'Hi,\n\nYou have ' + money(r.earned - r.paid) + ' in referral rewards waiting. To pay you, US tax rules require a W-9 from you. Please upload it here: https://coinfetchr.com/partners/w9\n\nThanks,\n' + meName() + '\nCoinFetchr', onSend: function () { log('Requested W-9', r.name); CF.toast('Request sent'); } }); } },
      { label: 'Mark W-9 received', disabled: r.w9 === 'RECEIVED', onClick: function () { r.w9 = 'RECEIVED'; log('W-9 received', r.name); CF.render(); } },
      '-',
      { label: 'Pay ' + money(r.earned - r.paid) + ' now', disabled: r.earned <= r.paid || r.verified !== 'VERIFIED' || r.w9 !== 'RECEIVED', meta: r.verified !== 'VERIFIED' ? 'Verify first' : r.w9 !== 'RECEIVED' ? 'Needs W-9' : '', onClick: function () { pay([r]); } }]; },
    mount: function (app, rows) {
      var b = app.querySelector('[data-payall]'); if (b) b.addEventListener('click', function () { var ready = rows.filter(function (r) { return r.verified === 'VERIFIED' && r.w9 === 'RECEIVED' && r.earned > r.paid; }); if (!ready.length) { CF.toast('Nobody is ready to be paid', 'warn'); return; } pay(ready); });
      var n = app.querySelector('[data-nec]'); if (n) n.addEventListener('click', function () { csv('1099-nec-2026.csv', [['Partner', 'Email', 'Paid in 2026', 'W-9']].concat(rows.filter(function (r) { return r.paid >= 600 || r.earned >= 600; }).map(function (r) { return [r.name, r.email, r.paid, r.w9]; }))); log('Exported 1099-NEC file', '2026'); });
    } });
  function pay(list) { var amt = list.reduce(function (s, r) { return s + r.earned - r.paid; }, 0); CF.confirm('Pay ' + money(amt) + ' to ' + plural(list.length, 'partner') + '?', 'Sent by ' + list.map(function (r) { return r.method; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' and ') + '. Arrives in 2–3 business days.', 'Pay now', function () { list.forEach(function (r) { r.paid = r.earned; }); X().payouts.unshift({ id: 'po' + Date.now(), at: new Date().toISOString(), partners: list.length, amount: amt, status: 'PAID', ref: 'PAYOUT-' + new Date().toISOString().slice(0, 7) + '-' + (X().payouts.length + 1) }); log('Paid partners', money(amt)); CF.render(); CF.toast(money(amt) + ' paid'); }); }

  /* =========== 14. Weekly report =========== */
  CF.route('/admin/weekly-report', function () {
    var W = X().weekly;
    var kpis = [['Annual recurring revenue', '$1.42M', '+2.1%'], ['New paying customers', '186', '+12%'], ['Cancellations', '41', '−8%'], ['Sign-ups', '1,204', '+5%'], ['Sync success rate', '97.8%', '−0.4 pts'], ['Open support tickets', '23', '+6'], ['Average feedback score', '3.9 / 5', '+0.1'], ['Report build failures', '0.9%', '−0.3 pts']];
    var preview = '<div class="bg-white border border-line rounded max-w-2xl"><div class="px-5 py-4 border-b border-line"><p class="text-[12px] text-mute">From CoinFetchr · to ' + W.recipients.map(esc).join(', ') + '</p><p class="mt-1 text-[16px] font-semibold text-slate-950">CoinFetchr weekly · ' + CF.date(CF.NOW) + '</p></div><div class="px-5 py-4"><table class="w-full text-[13px]"><tbody>' + kpis.map(function (k) { var bad = /^−/.test(k[2]) && !/Cancellations|failures/.test(k[0]) || /^\+/.test(k[2]) && /tickets/.test(k[0]); return '<tr class="border-b border-line last:border-0"><td class="py-2 text-slate-700">' + k[0] + '</td><td class="py-2 text-right font-semibold num text-slate-950">' + k[1] + '</td><td class="py-2 pl-4 text-right num ' + (bad ? 'text-red-700' : 'text-mute') + '">' + k[2] + ' vs last week</td></tr>'; }).join('') + '</tbody></table><p class="mt-4 text-[13px] text-slate-700"><strong class="text-slate-950">Worth a look:</strong> Bybit sync failures are up (ENG-412), and 3 customers at risk renew in the next 60 days.</p></div></div>';
    var settings = block('Settings', W.on ? 'sends every ' + W.day + ' at ' + W.time : 'off', '', '<div class="divide-y divide-line text-[13px]"><label class="flex items-center justify-between gap-4 px-4 py-3"><span class="text-slate-950">Send the weekly report</span><input type="checkbox" data-wkon class="w-4 h-4 accent-slate-900"' + (W.on ? ' checked' : '') + '></label><div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3"><span class="text-slate-700">When</span><span class="flex gap-2">' + ui.select('day', ['Monday', 'Tuesday', 'Friday'].map(function (d) { return { value: d, label: d }; }), W.day, 'data-wkday') + ui.select('time', ['07:00', '08:00', '09:00'].map(function (t) { return { value: t, label: t }; }), W.time, 'data-wktime') + '</span></div><div class="px-4 py-3"><p class="text-slate-700 mb-2">Recipients</p><textarea data-wkto rows="3" class="cf-input font-mono text-[12px]">' + esc(W.recipients.join('\n')) + '</textarea><div class="mt-2 flex justify-end">' + ui.btn('Save recipients', { size: 'sm', data: 'data-wksave' }) + '</div></div><div class="flex items-center justify-between gap-3 px-4 py-3"><span class="text-mute">Last sent ' + CF.ago(W.lastSent) + '</span>' + ui.btn('Send now', { size: 'sm', kind: 'primary', data: 'data-wksend' }) + '</div></div>');
    return { html: ui.page({ title: 'Weekly report', subtitle: 'Key numbers emailed to the founders every week' }) + '<div class="grid xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6 items-start"><div><p class="cf-label mb-2">Preview of this week’s email</p>' + preview + '</div>' + settings + '</div>',
      mount: function (app) {
        app.querySelector('[data-wkon]').addEventListener('change', function (e) { W.on = e.target.checked; log((W.on ? 'Turned on' : 'Turned off') + ' weekly report', ''); CF.render(); });
        app.querySelector('[data-wkday]').addEventListener('change', function (e) { W.day = e.target.value; CF.save(); CF.render(); });
        app.querySelector('[data-wktime]').addEventListener('change', function (e) { W.time = e.target.value; CF.save(); CF.render(); });
        app.querySelector('[data-wksave]').addEventListener('click', function () { var list = app.querySelector('[data-wkto]').value.split(/\s+/).map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean), bad = list.filter(function (e) { return !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e); }); if (bad.length) { CF.toast('Not an email: ' + bad[0], 'warn'); return; } if (!list.length) { CF.toast('Add at least one recipient', 'warn'); return; } W.recipients = list; log('Changed weekly report recipients', list.join(', ')); CF.render(); CF.toast('Saved'); });
        app.querySelector('[data-wksend]').addEventListener('click', function () { W.lastSent = new Date().toISOString(); log('Sent weekly report', W.recipients.join(', ')); CF.render(); CF.toast('Sent to ' + plural(W.recipients.length, 'person')); });
      } };
  }, OPTS('Weekly report'));

  /* =========== 15. Legal requests =========== */
  var LG = { REVIEWING: ['Reviewing', 'warn'], DISCLOSED: ['Data disclosed', 'info'], REJECTED: ['Rejected', 'muted'], CLOSED: ['Closed', 'muted'] };
  listPage({ route: '/admin/legal-requests', title: 'Legal requests', subtitle: 'Subpoenas, summonses and police requests · every disclosure is logged · counsel reviews before anything is shared', minW: '1000px',
    rows: function () { return X().legal; },
    tabs: [{ key: 'open', label: 'Open', filter: function (r) { return r.status === 'REVIEWING'; } }, { key: 'all', label: 'All', filter: function () { return true; } }],
    columns: [
      { label: 'Request', render: function (r) { return two(esc(r.kind) + ' · ' + esc(r.agency), esc(r.scope)); } },
      { label: 'About', render: function (r) { return esc(r.users); } },
      { label: 'Due', render: function (r) { var left = Math.round((Date.parse(r.due) - (Date.parse(r.received) > NOW ? Date.now() : NOW)) / 86400000); return r.status === 'REVIEWING' ? two(CF.date(r.due), left < 0 ? '<span class="text-red-700">Overdue</span>' : left + ' days left') : CF.date(r.due); } },
      { label: 'Tell the user?', render: function (r) { return r.gag ? '<span class="text-red-700 font-medium">No · gag order</span>' : '<span class="text-slate-700">Yes, unless told otherwise</span>'; } },
      { label: 'Status', render: function (r) { return statusCell(LG, r.status); } }],
    create: { label: 'Log a request', logAs: 'Logged legal request', intro: 'Log every request the day it arrives, even informal ones. Do not share data before legal counsel reviews it.', fields: [{ name: 'agency', label: 'From', required: true, placeholder: 'e.g. IRS, court, police' }, { name: 'kind', label: 'Type', type: 'select', options: ['Subpoena', 'Summons', 'Court order', 'Search warrant', 'Emergency request', 'Informal request'] }, { name: 'users', label: 'Which users', required: true, placeholder: 'Email addresses or count' }, { name: 'due', label: 'Response due', type: 'date', required: true }, { name: 'scope', label: 'What they ask for', type: 'textarea', required: true }, { name: 'gag', label: 'Includes a non-disclosure (gag) order', type: 'checkbox' }],
      build: function (d) { return { id: 'lr' + Date.now(), agency: d.agency, kind: d.kind, users: d.users, received: new Date().toISOString(), due: d.due + 'T12:00:00Z', status: 'REVIEWING', gag: d.gag, scope: d.scope }; }, done: 'Logged · legal counsel notified' },
    detail: function (r) { return { eyebrow: esc(r.kind), title: esc(r.agency), body: ui.kv([['About', esc(r.users)], ['Asks for', esc(r.scope)], ['Received', CF.date(r.received)], ['Due', CF.date(r.due)], ['Gag order', r.gag ? 'Yes — do not tell the user' : 'No'], ['Status', LG[r.status][0] + (r.disclosedAt ? ' · ' + CF.date(r.disclosedAt) : '')]]) + '<p class="mt-4 text-[12px] text-mute">Related accounts should have a legal hold so nothing is deleted while this is open. <a href="#/admin/privacy?tab=holds" data-close class="underline">Legal holds</a></p>' }; },
    menu: function (r) { return [
      { label: 'Record disclosure', disabled: r.status !== 'REVIEWING', onClick: function () { formDrawer({ eyebrow: esc(r.agency), title: 'Record what was disclosed', intro: 'Only after legal counsel approved it.', fields: [{ name: 'what', label: 'Data shared', type: 'textarea', required: true }, { name: 'counsel', label: 'Approved by (counsel)', required: true }], onSave: function (d) { r.status = 'DISCLOSED'; r.disclosedAt = new Date().toISOString(); r.disclosed = d.what; log('Recorded legal disclosure', r.agency + ' · approved by ' + d.counsel); CF.render(); } }); } },
      { label: 'Reject request', disabled: r.status !== 'REVIEWING', onClick: function () { r.status = 'REJECTED'; log('Rejected legal request', r.agency); CF.render(); } },
      { label: 'Tell the user', disabled: r.gag, meta: r.gag ? 'Gag order' : '', onClick: function () { emailDrawer({ to: r.users, title: 'Notify the user', subject: 'A legal request about your CoinFetchr account', body: 'Hi,\n\nWe received a ' + r.kind.toLowerCase() + ' from ' + r.agency + ' asking for information about your account. Our policy is to tell you unless the law forbids it, so you have a chance to respond. If you want to object, please contact your lawyer before ' + CF.date(r.due) + '.\n\nCoinFetchr Legal', onSend: function () { r.userNotified = true; log('Notified user about legal request', r.users); CF.toast('User notified'); } }); } }
    ]; } });

  /* =========== 16. Security incidents =========== */
  var SEV = { LOW: ['Low', 'muted'], MEDIUM: ['Medium', 'warn'], HIGH: ['High', 'bad'], CRITICAL: ['Critical', 'bad'] };
  var IN = { OPEN: ['Investigating', 'bad'], MONITORING: ['Monitoring', 'warn'], CLOSED: ['Closed', 'good'] };
  listPage({ route: '/admin/incidents', title: 'Security incidents', subtitle: 'Every security event, who was affected, and whether regulators and users had to be told', minW: '1000px',
    rows: function () { return X().incidents; },
    tabs: [{ key: 'open', label: 'Open', filter: function (r) { return r.status !== 'CLOSED'; } }, { key: 'all', label: 'All', filter: function () { return true; } }],
    columns: [
      { label: 'Incident', render: function (r) { return two(esc(r.title), 'Detected ' + CF.date(r.detected), 'font-medium text-slate-950'); } },
      { label: 'Severity', render: function (r) { return statusCell(SEV, r.severity); } },
      { label: 'Users affected', align: 'right', render: function (r) { return CF.int(r.users); } },
      { label: 'Notification deadline', render: function (r) { if (!r.deadline) return '<span class="text-mute">Not required</span>'; var h = Math.round((Date.parse(r.deadline) - (Date.parse(r.detected) > NOW ? Date.now() : NOW)) / 3600000); return two(CF.dateTime(r.deadline), h < 0 ? '<span class="text-red-700">Passed</span>' : h + ' hours left', h < 24 ? 'text-red-700 font-medium' : ''); } },
      { label: 'Status', render: function (r) { return statusCell(IN, r.status); } }],
    create: { label: 'Report incident', logAs: 'Reported security incident', intro: 'Report as soon as you suspect something. Personal data breaches may have to be reported to regulators within 72 hours.', fields: [{ name: 'title', label: 'What happened', required: true, full: true }, { name: 'severity', label: 'Severity', type: 'select', options: Object.keys(SEV).map(function (k) { return { value: k, label: SEV[k][0] }; }), value: 'MEDIUM' }, { name: 'users', label: 'Users affected (estimate)', type: 'number', value: 0, min: 0 }, { name: 'data', label: 'Data involved', type: 'textarea', full: true, placeholder: 'e.g. emails and hashed passwords · or none' }, { name: 'personal', label: 'Personal data may be exposed', type: 'checkbox' }],
      build: function (d) { return { id: 'in' + Date.now(), title: d.title, severity: d.severity, detected: new Date().toISOString(), status: 'OPEN', users: d.users || 0, data: d.data || '', deadline: d.personal ? new Date(Date.now() + 72 * 3600000).toISOString() : '', regulator: d.personal ? 'Assessing' : 'Not required', notified: 'Not yet', timeline: 'Reported by ' + meName() + '.' }; }, done: 'Incident reported · security team paged' },
    detail: function (r) { return { eyebrow: SEV[r.severity][0] + ' severity', title: esc(r.title), wide: true, body: ui.kv([['Status', IN[r.status][0]], ['Detected', CF.dateTime(r.detected)], ['Users affected', CF.int(r.users)], ['Data involved', esc(r.data)], ['Regulator', esc(r.regulator)], ['Users told', esc(r.notified)], ['What we did', esc(r.timeline)]]) }; },
    menu: function (r) { return [
      { label: 'Add an update', onClick: function () { formDrawer({ eyebrow: esc(r.title), title: 'Add an update', fields: [{ name: 'u', label: 'Update', type: 'textarea', required: true }], onSave: function (d) { r.timeline += ' ' + CF.date(new Date().toISOString()) + ': ' + d.u; log('Updated incident', r.title); CF.render(); } }); } },
      { label: 'Notify affected users', disabled: !r.users, onClick: function () { emailDrawer({ to: CF.int(r.users) + ' users', title: 'Notify affected users', subject: 'Important: a security issue affecting your CoinFetchr account', body: 'Hi,\n\nWe are writing to tell you about a security issue that affected your account. What happened: ' + r.title + '.\n\nWhat we did: ' + r.timeline + '\n\nWhat you should do: reset your password and check your connected exchange keys.\n\nWe are sorry. Reply to this email with any questions.\n\nCoinFetchr Security', cta: 'Send to ' + CF.int(r.users), onSend: function () { r.notified = CF.int(r.users) + ' users emailed ' + CF.date(new Date().toISOString()); log('Notified users about incident', r.title); CF.render(); } }); } },
      { label: 'Mark regulator notified', disabled: r.regulator === 'Notified', onClick: function () { r.regulator = 'Notified ' + CF.date(new Date().toISOString()); r.deadline = ''; log('Regulator notified', r.title); CF.render(); } },
      { label: r.status === 'CLOSED' ? 'Reopen' : 'Close incident', onClick: function () { r.status = r.status === 'CLOSED' ? 'OPEN' : 'CLOSED'; log((r.status === 'CLOSED' ? 'Closed' : 'Reopened') + ' incident', r.title); CF.render(); } }
    ]; } });

  /* =========== 17. Cookie consent records =========== */
  var CC = { ALL: ['Accepted all', 'good'], NECESSARY: ['Necessary only', 'muted'], CUSTOM: ['Custom choice', 'info'] };
  listPage({ route: '/admin/consent', title: 'Cookie consent', subtitle: 'Proof of each visitor’s choice, kept 12 months · no personal data, only a random visitor ID',
    rows: function () { return X().consent; },
    tabs: [{ key: 'all', label: 'All', filter: function () { return true; } }, { key: 'ALL', label: 'Accepted all', filter: function (r) { return r.choice === 'ALL'; } }, { key: 'NECESSARY', label: 'Necessary only', filter: function (r) { return r.choice === 'NECESSARY'; } }],
    figures: function (rows) { var n = rows.length; function pct(f) { return Math.round(rows.filter(f).length / n * 100) + '%'; } return [{ label: 'Choices recorded', value: CF.int(n), sub: 'last 30 days' }, { label: 'Accepted all', value: pct(function (r) { return r.choice === 'ALL'; }) }, { label: 'Analytics allowed', value: pct(function (r) { return r.analytics; }) }, { label: 'Marketing allowed', value: pct(function (r) { return r.marketing; }) }]; },
    top: function () { var B = X().banner; return '<div class="mb-6">' + block('Banner text', 'version ' + esc(B.version) + ' · updated ' + CF.ago(B.updated), ui.btn('Edit', { size: 'sm', data: 'data-bnedit' }), '<p class="px-4 py-3 text-[13px] text-slate-700">' + esc(B.text) + '</p>') + '</div>'; },
    search: function (r) { return r.visitor + ' ' + r.country; }, searchPlaceholder: 'Search visitor ID or country',
    headActions: function () { return ui.btn(CF.icon('download', 'w-4 h-4') + 'Export', { data: 'data-ccexp' }); },
    columns: [{ label: 'Visitor', render: function (r) { return '<span class="font-mono text-[12px] text-slate-950">' + esc(r.visitor) + '</span>'; } }, { label: 'Country', render: function (r) { return r.country; } }, { label: 'Choice', render: function (r) { return two(statusCell(CC, r.choice), 'Analytics ' + (r.analytics ? 'on' : 'off') + ' · marketing ' + (r.marketing ? 'on' : 'off')); } }, { label: 'Banner', render: function (r) { return esc(r.version); } }, { label: 'When', render: function (r) { return two(CF.dateTime(r.at), CF.ago(r.at)); } }],
    mount: function (app, rows) {
      var e = app.querySelector('[data-bnedit]'); if (e) e.addEventListener('click', function () { var B = X().banner; formDrawer({ eyebrow: 'Cookie banner', title: 'Edit banner text', row: { text: B.text }, intro: 'Saving creates a new version. Everyone sees the banner again and is asked to choose again.', fields: [{ name: 'text', label: 'Text', type: 'textarea', required: true, rows: 4 }], onSave: function (d) { B.text = d.text; B.version = 'v' + (Number(B.version.slice(1)) + 1); B.updated = new Date().toISOString(); localStorage.removeItem('cf-cookie-consent'); log('Updated cookie banner', B.version); CF.render(); CF.toast('Banner ' + B.version + ' is live'); } }); });
      var x = app.querySelector('[data-ccexp]'); if (x) x.addEventListener('click', function () { csv('cookie-consent.csv', [['Visitor', 'Country', 'Choice', 'Analytics', 'Marketing', 'Banner', 'Time']].concat(rows.map(function (r) { return [r.visitor, r.country, r.choice, r.analytics, r.marketing, r.version, r.at]; }))); });
    } });

  /* =========== 18. Subprocessors =========== */
  listPage({ route: '/admin/subprocessors', title: 'Subprocessors', subtitle: 'Third-party services that handle user data · published on the website for customers and firms', minW: '960px',
    rows: function () { return X().subprocessors; },
    headActions: function () { return ui.btn('View public page', { href: '#/subprocessors' }); },
    top: function () { return '<div class="mb-4">' + ui.banner(X().subPublished ? 'info' : 'warn', X().subPublished ? 'The list is public at /subprocessors. Customers on business contracts get 30 days’ notice before a new subprocessor is added.' : 'The public list is hidden.', ui.btn(X().subPublished ? 'Hide public list' : 'Publish list', { size: 'sm', data: 'data-subpub' })) + '</div>'; },
    columns: [{ label: 'Service', render: function (r) { return two(esc(r.name), esc(r.purpose), 'font-medium text-slate-950'); } }, { label: 'Data it handles', render: function (r) { return '<span class="block max-w-[300px] text-slate-700">' + esc(r.data) + '</span>'; } }, { label: 'Location', render: function (r) { return esc(r.location); } }, { label: 'Agreements', render: function (r) { return (r.dpa ? ui.status('DPA signed', 'good') : ui.status('No DPA', 'warn')) + ' ' + (r.soc2 ? ui.status('SOC 2', 'good') : ''); } }],
    create: { label: 'Add subprocessor', logAs: 'Added subprocessor', intro: 'Business customers are emailed automatically 30 days before a new subprocessor starts.', fields: [{ name: 'name', label: 'Service', required: true }, { name: 'location', label: 'Data location', required: true }, { name: 'purpose', label: 'What we use it for', required: true, full: true }, { name: 'data', label: 'User data it handles', type: 'textarea', required: true }, { name: 'dpa', label: 'Data processing agreement signed', type: 'checkbox' }, { name: 'soc2', label: 'Has a SOC 2 report', type: 'checkbox' }],
      build: function (d) { return { id: 'sb' + Date.now(), name: d.name, purpose: d.purpose, data: d.data, location: d.location, dpa: d.dpa, soc2: d.soc2 }; }, done: 'Added · business customers will be notified' },
    menu: function (r) { return [{ label: r.dpa ? 'Mark DPA missing' : 'Mark DPA signed', onClick: function () { r.dpa = !r.dpa; CF.save(); CF.render(); } }, '-', { label: 'Remove', danger: true, onClick: function () { CF.confirm('Remove ' + esc(r.name) + '?', 'Only after we have stopped sending it data.', 'Remove', function () { X().subprocessors = X().subprocessors.filter(function (x) { return x !== r; }); log('Removed subprocessor', r.name); CF.render(); }, true); } }]; },
    mount: function (app) { var b = app.querySelector('[data-subpub]'); if (b) b.addEventListener('click', function () { X().subPublished = !X().subPublished; CF.save(); CF.render(); }); } });
  CF.route('/subprocessors', function () {
    var list = CF.db.admin5 ? X().subprocessors : seed().subprocessors, on = CF.db.admin5 ? X().subPublished : true;
    return '<section class="bg-white"><div class="max-w-7xl mx-auto px-5 pt-8 pb-10 sm:pt-10 sm:pb-12"><div class="max-w-3xl"><h1 class="font-head text-[36px] sm:text-[48px] leading-[1.06] font-semibold text-slate-950 tracking-tight">Subprocessors</h1><p class="mt-5 text-[18px] text-mute leading-relaxed">The third-party services that process data on our behalf. We email business customers 30 days before adding a new one.</p></div></div></section>' +
      '<section class="bg-white border-t border-line"><div class="max-w-7xl mx-auto px-5 py-12">' + (on ? '<div class="border border-line rounded overflow-x-auto"><table class="w-full text-[14px]" style="min-width:720px"><thead class="bg-wash text-[13px] text-mute"><tr><th class="text-left font-medium px-4 py-3">Service</th><th class="text-left font-medium px-4 py-3">Purpose</th><th class="text-left font-medium px-4 py-3">Data</th><th class="text-left font-medium px-4 py-3">Location</th></tr></thead><tbody>' + list.map(function (s) { return '<tr class="border-t border-line"><td class="px-4 py-3 font-medium text-slate-950">' + esc(s.name) + '</td><td class="px-4 py-3 text-slate-700">' + esc(s.purpose) + '</td><td class="px-4 py-3 text-slate-700">' + esc(s.data) + '</td><td class="px-4 py-3 text-slate-700">' + esc(s.location) + '</td></tr>'; }).join('') + '</tbody></table></div><p class="mt-4 text-[13px] text-mute">Questions? Email privacy@coinfetchr.com.</p>' : '<p class="text-mute">This list is being updated. Email privacy@coinfetchr.com for a copy.</p>') + '</div></section>';
  }, { layout: 'public', title: 'Subprocessors' });
})();
