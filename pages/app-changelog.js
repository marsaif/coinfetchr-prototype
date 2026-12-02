(function () {
  var ui = CF.ui;
  var esc = CF.esc;
  var DOTS = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
  var TAGS = { NEW: 'New', IMPROVED: 'Improved', FIXED: 'Fixed' };
  var AREAS = { IMPORTS: 'Imports and accounts', TAX: 'Tax calculations', FORMS: 'Forms and reports', ACCOUNTANTS: 'Accountants', SECURITY: 'Security and privacy', APP: 'App and design' };
  var LINKS = [['', 'No link'], ['/overview', 'Overview'], ['/review', 'Review'], ['/transactions', 'Transactions'], ['/accounts', 'Accounts'], ['/reports', 'Reports'], ['/planning', 'Planning'], ['/setup', 'Setup questions'], ['/settings/notifications', 'Notification settings'], ['/settings/profile', 'Profile settings'], ['/notifications', 'Notifications']];
  function plural(n, w) { return CF.int(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function d(s) { return s + 'T12:00:00Z'; }
  function today() { return CF.NOW.slice(0, 10); }
  function meEmail() { var m = CF.me(); return m ? m.email : 'team@coinfetchr.com'; }

  function store() {
    if (!CF.db.changelog) {
      var e = function (id, date, tag, area, title, body, href, extra) { return Object.assign({ id: id, date: date, tag: tag, area: area, title: title, body: body, href: href || '', status: 'PUBLISHED', inApp: true, email: false, author: 'alex.morgan@example.com' }, extra || {}); };
      CF.db.changelog = { entries: [
        e('c18', '2026-12-08', 'NEW', 'FORMS', 'Export straight to TurboTax and H&R Block', 'Download a file each tax program imports directly, with every Form 8949 line already filled in.', '/reports', { status: 'SCHEDULED', email: true }),
        e('c17', '2026-11-26', 'NEW', 'APP', 'Show amounts in your own currency', 'See holdings and transaction values in EUR, GBP, CAD and more. Each amount is converted at the rate on its own date; tax forms stay in US dollars.', '/settings/profile'),
        e('c16', '2026-11-24', 'NEW', 'TAX', 'See how every number is calculated', 'Click “How we calculated these numbers” under your totals to see the sales, income and tax steps behind each figure.', '/overview'),
        e('c15', '2026-11-22', 'NEW', 'APP', 'A notifications page and clearer settings', 'All your notifications in one place, with filters, and one table to choose what you hear about by email or in the app.', '/notifications'),
        e('c14', '2026-11-20', 'NEW', 'APP', 'A 2-minute setup that fits the estimate to you', 'Answer 5 plain questions about how you file and what you did with crypto, and we set up your tax profile.', '/setup'),
        e('c13', '2026-11-12', 'IMPROVED', 'TAX', 'Holding periods follow calendar dates', 'Sales on the one-year anniversary now land on the right side, counted in your own time zone the way the IRS does.', '/overview', { email: true }),
        e('c12', '2026-11-02', 'NEW', 'IMPORTS', 'Retirement accounts and joint accounts', 'Leave IRA trades out of your forms, and mark whose each account is when you file as a married couple.', '/accounts'),
        e('c11', '2026-10-18', 'FIXED', 'IMPORTS', 'Kraken staking rewards imported twice', 'Some rewards from October 1 to 14 were counted twice. Duplicates were merged automatically; no action needed.', '/transactions'),
        e('c10', '2026-10-05', 'IMPROVED', 'FORMS', 'Faster 1099-DA matching', 'Large broker forms now match in seconds instead of minutes, and every difference links to the transaction behind it.', '/reports'),
        e('c9', '2026-09-14', 'NEW', 'ACCOUNTANTS', 'Sign-off for accountants', 'Your accountant can mark a tax year as reviewed, and you see exactly what changed after they signed off.', '/reports', { email: true }),
        e('c8', '2026-08-30', 'NEW', 'SECURITY', 'Recovery codes for two-step verification', 'Save 10 one-time codes so you can sign in if you lose your phone.', '/settings/security'),
        e('c7', '2026-08-04', 'FIXED', 'TAX', 'Gas fees on failed transactions', 'Fees paid on transactions that failed on-chain are now counted as a disposal of the fee, not ignored.', '/transactions'),
        e('c6', '2026-07-15', 'IMPROVED', 'IMPORTS', 'Arbitrum and Base wallets sync 3× faster', 'We now read history in parallel, so first imports of busy wallets finish in minutes.', '/accounts'),
        e('d1', '', 'IMPROVED', 'IMPORTS', 'Solana DeFi swaps are labeled automatically', 'Swaps on Jupiter and Raydium are now recognized and paired, so they no longer appear as separate deposits and withdrawals.', '/transactions', { status: 'DRAFT', inApp: true })
      ] };
      CF.save();
    }
    return CF.db.changelog;
  }
  CF.changelog = store;
  function published() { return store().entries.filter(function (x) { return x.status === 'PUBLISHED' || (x.status === 'SCHEDULED' && x.date <= today()); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); }
  function tagHtml(t) { return '<span class="inline-flex items-center h-5 px-1.5 rounded border text-[11px] font-semibold uppercase tracking-wider ' + (t === 'NEW' ? 'border-slate-950 text-slate-950' : 'border-line text-slate-600') + '">' + TAGS[t] + '</span>'; }
  function monthOf(s) { return new Date(d(s)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }); }

  /* ---------- public page ---------- */
  function typeTag(t) { return '<span class="inline-flex items-center h-[22px] px-2 rounded border text-[12px] font-medium whitespace-nowrap ' + (t === 'NEW' ? 'border-slate-300 bg-slate-50 text-slate-950' : t === 'FIXED' ? 'border-line bg-white text-slate-600' : 'border-line bg-white text-slate-700') + '">' + TAGS[t] + '</span>'; }
  function entryHtml(x, single) {
    return '<article id="cl-' + x.id + '" class="grid sm:grid-cols-[132px_minmax(0,1fr)] gap-1 sm:gap-6 px-5 py-5">' +
      '<div class="text-[13px] text-mute num pt-0.5"><time datetime="' + x.date + '">' + CF.date(d(x.date)) + '</time></div>' +
      '<div class="min-w-0"><div class="flex flex-wrap items-center gap-2">' + typeTag(x.tag) + '<span class="text-[12px] text-mute">' + AREAS[x.area] + '</span></div>' +
      '<h3 class="mt-2 text-[16px] font-semibold text-slate-950">' + (single ? esc(x.title) : '<a href="#/changelog/' + x.id + '" class="hover:underline underline-offset-4 decoration-slate-300">' + esc(x.title) + '</a>') + '</h3>' +
      '<p class="mt-1 text-[14px] leading-relaxed text-slate-700">' + esc(x.body) + '</p>' +
      '<div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">' + (x.href ? '<a href="#' + x.href + '" class="font-medium text-slate-950 hover:underline underline-offset-4">Open in the app →</a>' : '') + '<button type="button" data-clcopy="' + x.id + '" class="text-mute hover:text-slate-950">Copy link</button></div></div></article>';
  }
  function subscribeBox() {
    return '<div class="border border-line rounded bg-white p-4"><p class="text-[14px] font-medium text-slate-950">Email updates</p><p class="mt-1 text-[13px] text-mute">A short summary once a month.</p><form data-clsub class="mt-3 space-y-2" novalidate><input name="email" type="email" class="cf-input" style="height:36px;font-size:13px" placeholder="you@company.com" aria-label="Email address">' + CF.btn('Subscribe', { type: 'submit', cls: 'w-full py-2' }) + '</form><p data-clsuberr class="hidden mt-2 text-[13px] text-red-700"></p><p class="mt-3 pt-3 border-t border-line text-[13px]"><button type="button" data-clrss class="font-medium text-slate-700 hover:text-slate-950">RSS feed</button></p></div>';
  }
  function mountPublic(app) {
    app.querySelectorAll('[data-clcopy]').forEach(function (b) { b.addEventListener('click', function () { var u = location.origin + location.pathname + '#/changelog/' + b.getAttribute('data-clcopy'); if (CF.copy) CF.copy(u); else CF.toast('Link copied'); }); });
    var f = app.querySelector('[data-clsub]'); if (f) f.addEventListener('submit', function (e) { e.preventDefault(); var v = f.email.value.trim(), er = app.querySelector('[data-clsuberr]'); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { er.textContent = 'Enter a valid email address.'; er.classList.remove('hidden'); f.email.focus(); return; } er.classList.add('hidden'); (store().subscribers = store().subscribers || []).push({ email: v, at: new Date().toISOString() }); CF.save(); f.parentElement.innerHTML = '<p class="text-[14px] font-medium text-slate-950">You’re subscribed</p><p class="mt-1 text-[13px] text-mute">We sent a confirmation to ' + esc(v) + '.</p>'; });
    var r = app.querySelector('[data-clrss]'); if (r) r.addEventListener('click', function () { var items = published().map(function (x) { return '<item><title>' + esc(x.title) + '</title><link>https://coinfetchr.com/changelog/' + x.id + '</link><pubDate>' + new Date(d(x.date)).toUTCString() + '</pubDate><description>' + esc(x.body) + '</description></item>'; }).join(''); var xml = '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>CoinFetchr changelog</title><link>https://coinfetchr.com/changelog</link><description>New features, improvements and fixes</description>' + items + '</channel></rss>'; var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([xml], { type: 'application/rss+xml' })); a.download = 'changelog.rss'; a.click(); });
  }
  function hero(title, sub, extra) {
    return '<section class="bg-white"><div class="max-w-7xl mx-auto px-5 pt-8 pb-10 sm:pt-10 sm:pb-12"><div class="max-w-3xl"><h1 class="font-head text-[36px] sm:text-[48px] leading-[1.06] font-semibold text-slate-950 tracking-tight">' + title + '</h1>' + (sub ? '<p class="mt-5 text-[18px] text-mute leading-relaxed">' + sub + '</p>' : '') + (extra || '') + '</div></div></section>';
  }
  CF.route('/changelog', function (p, q) {
    q = q || {};
    var tag = TAGS[q.tag] ? q.tag : '', area = AREAS[q.area] ? q.area : '', term = (q.q || '').trim().toLowerCase();
    var all = published();
    var searched = all.filter(function (x) { return !term || (x.title + ' ' + x.body).toLowerCase().indexOf(term) >= 0; });
    var list = searched.filter(function (x) { return (!tag || x.tag === tag) && (!area || x.area === area); });
    function href(o) { var s = Object.assign({ tag: tag || null, area: area || null, q: q.q || null }, o); var qs = Object.keys(s).filter(function (k) { return s[k]; }).map(function (k) { return k + '=' + encodeURIComponent(s[k]); }).join('&'); return '#/changelog' + (qs ? '?' + qs : ''); }
    function navList(title, items, cur, key) {
      return '<p class="text-[13px] font-medium text-mute mb-3">' + title + '</p><ul class="space-y-1 border-l border-line mb-8">' + items.map(function (it) {
        var on = cur === it[0], n = searched.filter(function (x) { return (!it[0] || x[key] === it[0]) && (key === 'tag' ? (!area || x.area === area) : (!tag || x.tag === tag)); }).length;
        var o = {}; o[key] = it[0] || null;
        return '<li><a href="' + href(o) + '" class="flex justify-between -ml-px border-l pl-3 pr-1 py-1 ' + (on ? 'border-slate-950 text-slate-950 font-medium' : 'border-transparent text-slate-600 hover:border-slate-400 hover:text-slate-950') + '"><span>' + it[1] + '</span><span class="text-mute num font-normal">' + n + '</span></a></li>';
      }).join('') + '</ul>';
    }
    var typeItems = [['', 'All types']].concat(Object.keys(TAGS).map(function (k) { return [k, TAGS[k]]; }));
    var areaItems = [['', 'All areas']].concat(Object.keys(AREAS).map(function (k) { return [k, AREAS[k]]; }));
    var months = []; list.forEach(function (x) { var m = monthOf(x.date); var last = months[months.length - 1]; if (!last || last.m !== m) months.push(last = { m: m, rows: [] }); last.rows.push(x); });
    var any = tag || area || term;
    var mobileFilters = '<div class="lg:hidden grid grid-cols-2 gap-2 mb-6"><select data-clsel="tag" class="cf-input" style="height:38px" aria-label="Type">' + typeItems.map(function (t) { return '<option value="' + t[0] + '"' + (tag === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select><select data-clsel="area" class="cf-input" style="height:38px" aria-label="Area">' + areaItems.map(function (t) { return '<option value="' + t[0] + '"' + (area === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div>';
    var main = mobileFilters +
      '<div class="flex flex-wrap items-center justify-between gap-2 mb-4 text-[13px]"><span class="text-mute">' + (any ? 'Showing ' + plural(list.length, 'update') + ' of ' + all.length : plural(all.length, 'update')) + '</span>' + (any ? '<a href="#/changelog" class="font-medium text-slate-700 hover:text-slate-950">Clear filters</a>' : '<span class="text-mute">Newest first</span>') + '</div>' +
      (months.length ? '<div class="space-y-8">' + months.map(function (m) { return '<section class="border border-line rounded overflow-hidden"><div class="flex items-center justify-between px-5 h-11 bg-wash border-b border-line"><h2 class="text-[14px] font-semibold text-slate-950">' + m.m + '</h2><span class="text-[12px] text-mute">' + plural(m.rows.length, 'update') + '</span></div><div class="divide-y divide-line bg-white">' + m.rows.map(function (x) { return entryHtml(x); }).join('') + '</div></section>'; }).join('') + '</div>'
        : '<div class="border border-line rounded px-5 py-10 text-center"><p class="text-[15px] font-medium text-slate-950">No updates match</p><p class="mt-1 text-[14px] text-mute">Try another type or area.</p><a href="#/changelog" class="mt-4 inline-block text-[14px] font-medium text-slate-950 underline underline-offset-4">Clear filters</a></div>');
    var html = hero('Changelog', 'New features, improvements and fixes to CoinFetchr.', '<div class="mt-7 max-w-xl"><input data-clq type="search" class="cf-input" placeholder="Search ' + all.length + ' updates" aria-label="Search updates" value="' + esc(q.q || '') + '"></div>') +
      '<section class="bg-white border-t border-line"><div class="max-w-7xl mx-auto px-5 py-14 grid lg:grid-cols-[220px_minmax(0,1fr)] gap-12">' +
      '<nav class="hidden lg:block" aria-label="Filter updates"><div class="sticky top-24 text-[14px]">' + navList('Type', typeItems, tag, 'tag') + navList('Area', areaItems, area, 'area') + subscribeBox() + '</div></nav>' +
      '<div class="min-w-0">' + main + '<div class="lg:hidden mt-10">' + subscribeBox() + '</div></div></div></section>';
    return { html: html, mount: function (app) {
      mountPublic(app);
      app.querySelectorAll('[data-clsel]').forEach(function (s) { s.addEventListener('change', function () { var o = {}; o[s.getAttribute('data-clsel')] = s.value || null; location.hash = href(o).slice(1); }); });
      var qi = app.querySelector('[data-clq]'), tmr; qi.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(function () { location.hash = href({ q: qi.value.trim() || null }).slice(1); setTimeout(function () { var i = document.querySelector('[data-clq]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); }, 300); });
    } };
  }, { layout: 'public', title: 'Changelog' });
  CF.route('/changelog/:id', function (p) {
    var all = published(), i = all.findIndex(function (y) { return y.id === p.id; }), x = all[i];
    var newer = i > 0 ? all[i - 1] : null, older = i >= 0 && i < all.length - 1 ? all[i + 1] : null;
    var nav = '<nav class="mt-6 grid sm:grid-cols-2 gap-3 text-[14px]">' + (older ? '<a href="#/changelog/' + older.id + '" class="border border-line rounded px-4 py-3 hover:border-slate-400"><span class="block text-[12px] text-mute">← Older</span><span class="block font-medium text-slate-950 truncate">' + esc(older.title) + '</span></a>' : '<span></span>') + (newer ? '<a href="#/changelog/' + newer.id + '" class="border border-line rounded px-4 py-3 hover:border-slate-400 sm:text-right"><span class="block text-[12px] text-mute">Newer →</span><span class="block font-medium text-slate-950 truncate">' + esc(newer.title) + '</span></a>' : '') + '</nav>';
    var html = '<section class="bg-white"><div class="max-w-7xl mx-auto px-5 pt-10 pb-16"><nav class="text-[13px] text-mute" aria-label="Breadcrumb"><a href="#/changelog" class="hover:text-slate-950">Changelog</a><span class="mx-2">/</span><span class="text-slate-950">' + (x ? esc(x.title) : 'Not found') + '</span></nav>' +
      '<div class="mt-6 grid lg:grid-cols-[minmax(0,1fr)_280px] gap-12 items-start"><div class="min-w-0">' +
      (x ? '<div class="border border-line rounded bg-white">' + entryHtml(x, true) + '</div>' + nav : '<div class="border border-line rounded px-5 py-10 text-center"><p class="text-[15px] font-medium text-slate-950">Update not found</p><p class="mt-1 text-[14px] text-mute">It may have been removed.</p><a href="#/changelog" class="mt-4 inline-block text-[14px] font-medium text-slate-950 underline underline-offset-4">All updates</a></div>') +
      '</div><aside>' + subscribeBox() + '</aside></div></div></section>';
    return { html: html, mount: mountPublic };
  }, { layout: 'public', title: 'Changelog' });

  /* ---------- what's new in the app ---------- */
  function inApp() { return published().filter(function (x) { return x.inApp; }); }
  function seenMark() { var X = CF.ux ? CF.ux() : {}; return X.seenNews || new Date(Date.parse(CF.NOW) - 14 * 86400000).toISOString().slice(0, 10); }
  CF.newsUnread = function () { var s = seenMark(); return inApp().filter(function (n) { return n.date > s; }).length; };
  CF.whatsNew = function () {
    var X = CF.ux(), seen = seenMark(), items = inApp().slice(0, 6);
    CF.drawer({ eyebrow: 'CoinFetchr', title: 'What’s new', body: '<ul class="divide-y divide-line -mt-2">' + items.map(function (n) { var fresh = n.date > seen; return '<li class="py-4"><p class="flex items-center gap-2 text-[12px] text-mute">' + tagHtml(n.tag) + '<span>' + CF.date(d(n.date)) + '</span>' + (fresh ? '<span class="ml-auto text-[11px] font-semibold uppercase tracking-wider text-slate-950">Unread</span>' : '') + '</p><p class="mt-1.5 text-[14px] font-semibold text-slate-950">' + esc(n.title) + '</p><p class="text-[13px] text-slate-700">' + esc(n.body) + '</p>' + (n.href ? '<a href="#' + n.href + '" data-close class="mt-1.5 inline-block text-[13px] font-medium text-slate-950 underline underline-offset-2 decoration-slate-300">Try it</a>' : '') + '</li>'; }).join('') + '</ul>',
      footer: '<a href="#/changelog" data-close class="mr-auto text-[13px] font-medium text-slate-700 hover:text-slate-950">See the full changelog</a>' + ui.btn('Send feedback', { data: 'data-fb' }) + ui.btn('Close', { kind: 'primary', data: 'data-close' }),
      mount: function (box, close) { box.querySelector('[data-fb]').addEventListener('click', function () { close(); setTimeout(CF.feedback, 50); }); } });
    if (items[0]) { X.seenNews = items[0].date; CF.save(); }
    var dot = document.querySelector('[data-newsdot]'); if (dot) dot.remove();
  };

  /* ---------- admin editor ---------- */
  CF.changelogFromRelease = function (r) {
    var S = store(); if (S.entries.some(function (x) { return x.releaseId === r.id; })) return null;
    var x = { id: 'c' + Date.now(), releaseId: r.id, date: '', tag: 'IMPROVED', area: 'TAX', title: 'Tax engine ' + r.version, body: r.notes, href: '/overview', status: 'DRAFT', inApp: true, email: true, author: 'system' };
    S.entries.unshift(x); CF.save(); return x;
  };
  function editor(x, after) {
    var S = store(), isNew = !x;
    x = x || { tag: 'NEW', area: 'APP', title: '', body: '', href: '', inApp: true, email: false, status: 'DRAFT', date: '' };
    var when = x.status === 'SCHEDULED' ? 'SCHEDULE' : x.status === 'PUBLISHED' ? 'NOW' : 'DRAFT';
    CF.drawer({ eyebrow: 'Changelog', title: isNew ? 'New entry' : 'Edit entry', wide: true,
      body: '<form data-cle class="space-y-4" novalidate>' + ui.field('Title', '<input name="title" class="cf-input" maxlength="80" value="' + esc(x.title) + '" placeholder="What changed, in plain words">', 'Up to 80 characters. Start with what the user can now do.') +
        ui.field('Description', '<textarea name="body" rows="4" maxlength="400" class="cf-input" placeholder="One or two sentences: what changed and why it helps.">' + esc(x.body) + '</textarea>') +
        '<div class="grid sm:grid-cols-3 gap-3">' + ui.field('Type', ui.select('tag', Object.keys(TAGS).map(function (k) { return { value: k, label: TAGS[k] }; }), x.tag)) + ui.field('Area', ui.select('area', Object.keys(AREAS).map(function (k) { return { value: k, label: AREAS[k] }; }), x.area)) + ui.field('“Try it” link', ui.select('href', LINKS.map(function (l) { return { value: l[0], label: l[1] }; }), x.href)) + '</div>' +
        '<fieldset><legend class="cf-label">Where it appears</legend><div class="space-y-2 text-[14px]"><label class="flex items-center gap-2 text-mute"><input type="checkbox" checked disabled class="accent-slate-900">Public changelog page</label><label class="flex items-center gap-2"><input type="checkbox" name="inApp" class="accent-slate-900"' + (x.inApp ? ' checked' : '') + '>What’s new panel in the app</label><label class="flex items-center gap-2"><input type="checkbox" name="email" class="accent-slate-900"' + (x.email ? ' checked' : '') + '>Email to users who get product news</label></div></fieldset>' +
        '<fieldset><legend class="cf-label">Publish</legend><div class="flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px]">' + [['NOW', 'Now'], ['SCHEDULE', 'On a date'], ['DRAFT', 'Save as draft']].map(function (o) { return '<label class="inline-flex items-center gap-2"><input type="radio" name="when" value="' + o[0] + '" class="accent-slate-900"' + (when === o[0] ? ' checked' : '') + '>' + o[1] + '</label>'; }).join('') + '<input type="date" name="date" class="cf-input" style="height:34px;width:170px" min="' + today() + '" value="' + (x.status === 'SCHEDULED' ? x.date : '') + '"' + (when === 'SCHEDULE' ? '' : ' disabled') + '></div></fieldset>' +
        '<p data-clerr class="hidden text-[13px] text-red-700"></p></form>' +
        '<div class="mt-6"><p class="text-[12px] font-semibold uppercase tracking-wider text-mute mb-2">Preview</p><div data-clprev class="border border-line rounded px-5"></div></div>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn(isNew ? 'Save' : 'Save changes', { kind: 'primary', data: 'data-ok' }),
      mount: function (box, close) {
        var f = box.querySelector('[data-cle]');
        function read() { var dd = CF.formData(f); return { title: (dd.title || '').trim(), body: (dd.body || '').trim(), tag: dd.tag, area: dd.area, href: dd.href, inApp: f.inApp.checked, email: f.email.checked, when: f.querySelector('[name=when]:checked').value, date: f.date.value }; }
        function prev() { var v = read(); box.querySelector('[data-clprev]').innerHTML = entryHtml({ id: 'preview', date: v.when === 'SCHEDULE' && v.date ? v.date : today(), tag: v.tag, area: v.area, title: v.title || 'Your title', body: v.body || 'Your description.', href: v.href }, true); }
        f.addEventListener('input', prev); f.addEventListener('change', function () { f.date.disabled = f.querySelector('[name=when]:checked').value !== 'SCHEDULE'; prev(); }); prev();
        box.querySelector('[data-ok]').addEventListener('click', function () {
          var v = read(), er = box.querySelector('[data-clerr]');
          function bad(m) { er.textContent = m; er.classList.remove('hidden'); return; }
          if (!v.title) return bad('Add a title.'); if (!v.body) return bad('Add a short description.');
          if (v.when === 'SCHEDULE' && (!v.date || v.date <= today())) return bad('Choose a date after today, or publish now.');
          var wasLive = x.status === 'PUBLISHED';
          x.title = v.title; x.body = v.body; x.tag = v.tag; x.area = v.area; x.href = v.href; x.inApp = v.inApp; x.email = v.email;
          x.status = v.when === 'NOW' ? 'PUBLISHED' : v.when === 'SCHEDULE' ? 'SCHEDULED' : 'DRAFT';
          x.date = x.status === 'PUBLISHED' ? (wasLive && x.date ? x.date : today()) : x.status === 'SCHEDULED' ? v.date : '';
          if (isNew) { x.id = 'c' + Date.now(); x.author = meEmail(); S.entries.unshift(x); }
          if (x.status === 'PUBLISHED' && x.email && !x.emailedAt) x.emailedAt = new Date().toISOString();
          if (CF.adminData) CF.adminData().audit.unshift({ id: 'au' + Date.now(), at: new Date().toISOString(), actor: meEmail(), role: 'Admin', action: (isNew ? 'Created' : 'Edited') + ' changelog entry', target: x.title + ' · ' + x.status.toLowerCase(), ip: '203.0.113.24' });
          CF.save(); close(); if (after) after();
          CF.toast(x.status === 'PUBLISHED' ? 'Published' + (x.email && !wasLive ? ' · email queued' : '') : x.status === 'SCHEDULED' ? 'Scheduled for ' + CF.date(d(x.date)) : 'Draft saved');
        });
        f.title.focus();
      } });
  }
  CF.route('/admin/changelog', function (p, q) {
    q = q || {};
    var S = store(), all = S.entries;
    var tab = ['SCHEDULED', 'DRAFT'].indexOf(q.status) >= 0 ? q.status : 'PUBLISHED';
    var rows = all.filter(function (x) { return x.status === tab; }).sort(function (a, b) { return (a.date || '9') < (b.date || '9') ? 1 : -1; });
    if (tab === 'SCHEDULED') rows.reverse();
    var cnt = function (s) { return all.filter(function (x) { return x.status === s; }).length; };
    var tabs = ui.tabs([['PUBLISHED', 'Published'], ['SCHEDULED', 'Scheduled'], ['DRAFT', 'Drafts']].map(function (t) { return { key: t[0], label: t[1], count: cnt(t[0]), href: '#/admin/changelog' + (t[0] === 'PUBLISHED' ? '' : '?status=' + t[0]) }; }), tab);
    var subs = (S.subscribers || []).length;
    var tbl = ui.table({ minW: '900px', rows: rows, rowAttrs: function (x) { return 'data-clrow="' + x.id + '"'; },
      empty: tab === 'DRAFT' ? 'No drafts. Engine releases create one automatically when they finish.' : tab === 'SCHEDULED' ? 'Nothing scheduled.' : 'Nothing published yet.',
      columns: [
        { label: 'Entry', render: function (x) { return '<span class="block font-medium text-slate-950 max-w-[420px] truncate">' + esc(x.title) + '</span><span class="block text-[12px] text-mute max-w-[420px] truncate">' + AREAS[x.area] + (x.releaseId ? ' · from an engine release' : '') + '</span>'; } },
        { label: 'Type', render: function (x) { return '<span class="text-slate-700">' + TAGS[x.tag] + '</span>'; } },
        { label: tab === 'PUBLISHED' ? 'Published' : tab === 'SCHEDULED' ? 'Goes live' : 'Created by', render: function (x) { return tab === 'DRAFT' ? '<span class="text-slate-700">' + esc(x.author === 'system' ? 'System' : x.author) + '</span>' : '<span class="block whitespace-nowrap text-slate-950">' + CF.date(d(x.date)) + '</span><span class="block text-[12px] text-mute whitespace-nowrap">' + CF.ago(d(x.date)).replace(/^in /, 'in ') + '</span>'; } },
        { label: 'Appears in', render: function (x) { return '<span class="text-[13px] text-slate-700 whitespace-nowrap">' + ['Changelog'].concat(x.inApp ? ['What’s new'] : [], x.email ? ['Email'] : []).join(' · ') + '</span>' + (x.emailedAt ? '<span class="block text-[12px] text-mute">Emailed ' + CF.date(x.emailedAt) + '</span>' : ''); } },
        { label: '<span class="sr-only">Actions</span>', align: 'right', width: '48px', render: function (x) { return '<button type="button" data-clm="' + x.id + '" class="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-950" aria-label="Actions">' + DOTS + '</button>'; } }
      ] });
    return {
      html: ui.page({ title: 'Changelog', subtitle: cnt('PUBLISHED') + ' published · ' + plural(subs, 'email subscriber') + ' · shown on the public changelog and in What’s new', actions: ui.btn('View public page', { href: '#/changelog' }) + ui.btn(CF.icon('plus', 'w-4 h-4') + 'New entry', { kind: 'primary', data: 'data-clnew' }), tabs: tabs }) + tbl,
      mount: function (app) {
        function find(id) { return all.find(function (x) { return x.id === id; }); }
        app.querySelector('[data-clnew]').addEventListener('click', function () { editor(null, CF.render); });
        app.querySelectorAll('tr[data-clrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; editor(find(tr.getAttribute('data-clrow')), CF.render); }); });
        app.querySelectorAll('[data-clm]').forEach(function (b) { b.addEventListener('click', function (e) {
          e.stopPropagation(); var x = find(b.getAttribute('data-clm'));
          CF.menu(b, [
            { label: 'Edit', onClick: function () { editor(x, CF.render); } },
            x.status !== 'PUBLISHED' ? { label: 'Publish now', onClick: function () { x.status = 'PUBLISHED'; x.date = today(); if (x.email) x.emailedAt = new Date().toISOString(); CF.save(); CF.render(); CF.toast('Published' + (x.email ? ' · email queued' : '')); } } : { label: 'View on public page', onClick: function () { CF.go('/changelog/' + x.id); } },
            x.status === 'PUBLISHED' ? { label: 'Unpublish', onClick: function () { CF.confirm('Unpublish this entry?', 'It disappears from the changelog and What’s new. Anyone who already got the email keeps it.', 'Unpublish', function () { x.status = 'DRAFT'; CF.save(); CF.render(); CF.toast('Moved to drafts'); }); } } : null,
            { label: 'Duplicate', onClick: function () { var c = Object.assign({}, x, { id: 'c' + Date.now(), title: x.title + ' (copy)', status: 'DRAFT', date: '', emailedAt: null, releaseId: null, author: meEmail() }); S.entries.unshift(c); CF.save(); CF.go('/admin/changelog?status=DRAFT'); CF.toast('Copied to drafts'); } },
            '-',
            { label: 'Delete', danger: true, onClick: function () { CF.confirm('Delete “' + esc(x.title) + '”?', x.status === 'PUBLISHED' ? 'It is removed from the public changelog and any links to it stop working.' : 'This cannot be undone.', 'Delete', function () { S.entries = S.entries.filter(function (y) { return y !== x; }); CF.save(); CF.render(); CF.toast('Entry deleted'); }, true); } }
          ].filter(Boolean));
        }); });
      }
    };
  }, { layout: 'app', auth: true, admin: true, group: 'Admin', title: 'Changelog' });
})();
