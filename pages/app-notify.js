(function () {
  var ui = CF.ui;
  var esc = CF.esc;
  var NOW = Date.parse(CF.NOW);
  function at(daysAgo) { return new Date(NOW - daysAgo * 86400000).toISOString(); }
  function plural(n, w) { return CF.int(n) + ' ' + w + (n === 1 ? '' : 's'); }

  var CATS = {
    SYNC: { label: 'Accounts and syncing', short: 'Sync', icon: 'refresh', desc: 'A sync fails or an account needs reconnecting.', email: 'INSTANT', inApp: true },
    REVIEW: { label: 'Review items', short: 'Review', icon: 'review', desc: 'New transactions need a price, a cost or a label.', email: 'DAILY', inApp: true },
    TAX: { label: 'Tax forms and deadlines', short: 'Tax', icon: 'reports', desc: 'A 1099-DA arrives, your estimate changes, or a deadline is close.', email: 'INSTANT', inApp: true },
    TIPS: { label: 'Tax-saving tips', short: 'Tips', icon: 'planning', desc: 'Coins about to turn long-term, losses you could use before December 31.', email: 'WEEKLY', inApp: true },
    ACCOUNTANT: { label: 'From your accountant', short: 'Accountant', icon: 'team', desc: 'Requests, comments and sign-offs from people you share with.', email: 'INSTANT', inApp: true },
    BILLING: { label: 'Billing', short: 'Billing', icon: 'card', desc: 'Receipts, renewals and failed payments.', email: 'INSTANT', inApp: true, locked: 'Failed payments and receipts are always sent, so you never lose access by surprise.' },
    SECURITY: { label: 'Security', short: 'Security', icon: 'lock', desc: 'New sign-ins, password and two-step changes.', email: 'INSTANT', inApp: true, locked: 'Always on to protect your account.' },
    PRODUCT: { label: 'Product news', short: 'News', icon: 'megaphone', desc: 'New features and improvements, about once a month.', email: 'OFF', inApp: true }
  };
  var ORDER = ['SYNC', 'REVIEW', 'TAX', 'TIPS', 'ACCOUNTANT', 'BILLING', 'SECURITY', 'PRODUCT'];
  var EMAIL = [{ value: 'INSTANT', label: 'Right away' }, { value: 'DAILY', label: 'Daily summary' }, { value: 'WEEKLY', label: 'Weekly summary' }, { value: 'OFF', label: 'Off' }];
  var CAT_BY_ID = { n1: 'SYNC', n2: 'ACCOUNTANT', n3: 'REVIEW', n4: 'TAX', n5: 'TAX' };

  function prefs() {
    if (!CF.db.notifPrefs) {
      var old = CF.db.notifications || {}, p = { cats: {}, summaryTime: '08:00', pausedUntil: null };
      ORDER.forEach(function (k) { p.cats[k] = { inApp: CATS[k].inApp, email: CATS[k].email }; });
      if (old.syncFailures === false) p.cats.SYNC.email = 'OFF';
      if (old.reviewItems === 'IMMEDIATE') p.cats.REVIEW.email = 'INSTANT'; else if (old.reviewItems === 'OFF') p.cats.REVIEW.email = 'OFF';
      if (old.form1099 === false && old.filingReminders === false) p.cats.TAX.email = 'OFF';
      if (old.productUpdates) p.cats.PRODUCT.email = 'INSTANT';
      CF.db.notifPrefs = p; CF.save();
    }
    return CF.db.notifPrefs;
  }
  CF.notifPrefs = prefs;

  function list() {
    if (origUnread) origUnread(); var l = CF.db.inbox || [];
    if (!CF.db.inboxV2) {
      l.forEach(function (n) { if (!n.cat) n.cat = CAT_BY_ID[n.id] || 'PRODUCT'; });
      var more = [
        { id: 'n6', cat: 'SECURITY', at: at(3), title: 'New sign-in from Firefox on macOS', body: 'Paris, France. If this wasn’t you, secure your account.', href: '#/settings/security', read: false, action: 'Review sign-in' },
        { id: 'n7', cat: 'TIPS', at: at(1.2), title: '$3,315 of losses you could use', body: 'Selling coins that are down before December 31 can offset your gains.', href: '#/planning?tab=harvest', read: false, action: 'See options' },
        { id: 'n8', cat: 'SYNC', at: at(0.4), title: 'Kraken key can place trades', body: 'We only need read access. Swap it for a read-only key.', href: '#/accounts/a2?tab=connection', read: false, action: 'Fix it' },
        { id: 'n9', cat: 'PRODUCT', at: at(2), title: 'See how every number is calculated', body: 'Click “How we calculated these numbers” under your totals.', href: '#/overview', read: true },
        { id: 'n10', cat: 'BILLING', at: at(325), title: 'Receipt for your Standard plan', body: '$55.00 paid with Visa ending 4242.', href: '#/settings/billing', read: true },
        { id: 'n11', cat: 'TAX', at: at(283), title: 'Kraken sent your 2025 Form 1099-DA', body: 'We matched it line by line. 2 differences to check.', href: '#/reports/1099-da?year=2025', read: true },
        { id: 'n12', cat: 'REVIEW', at: at(6), title: 'Daily summary: 4 new review items', body: '2 missing prices, 1 unknown deposit, 1 possible duplicate.', href: '#/review', read: true }
      ];
      more.forEach(function (m) { if (!l.some(function (x) { return x.id === m.id; })) l.push(m); });
      var act = { n1: 'Reconnect', n2: 'Upload file', n3: 'Add prices' }; l.forEach(function (n) { if (!n.action && act[n.id]) n.action = act[n.id]; });
      CF.db.inboxV2 = true; CF.save();
    }
    return l;
  }
  CF.notifList = list;
  var origUnread = CF.unreadCount;
  CF.unreadCount = function () { if (CF.db && CF.me && CF.me()) list(); return origUnread ? origUnread() : 0; };

  var nsel = {};
  var DOTS = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
  var XICON = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="2" d="M6 6l12 12M18 6L6 18"/></svg>';
  var WHEN = { '': 'Any time', today: 'Today', '7': 'Last 7 days', '30': 'Last 30 days' };
  function chip(label, value, attr, on) { return '<button type="button" ' + attr + ' class="inline-flex items-center gap-1.5 h-9 px-3 rounded border text-[13px] whitespace-nowrap bg-white ' + (on ? 'border-slate-400' : 'border-line hover:border-slate-400') + '"><span class="text-mute">' + label + '</span><span class="font-medium text-slate-950">' + esc(value) + '</span>' + CF.icon('chevron', 'w-3.5 h-3.5 text-mute') + '</button>'; }

  CF.route('/notifications', function (p, q) {
    q = q || {};
    var everything = list().slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var active = everything.filter(function (n) { return !n.archived; });
    var archived = everything.filter(function (n) { return n.archived; });
    var tab = q.show === 'unread' ? 'unread' : q.show === 'archived' ? 'archived' : 'all';
    var cat = CATS[q.cat] ? q.cat : '', when = WHEN[q.when] ? q.when : '', term = (q.q || '').trim().toLowerCase();
    var base = tab === 'archived' ? archived : active.filter(function (n) { return tab !== 'unread' || !n.read; });
    var rows = base.filter(function (n) {
      if (cat && n.cat !== cat) return false;
      var age = (NOW - Date.parse(n.at)) / 86400000;
      if (when === 'today' && age >= 1) return false;
      if ((when === '7' || when === '30') && age >= Number(when)) return false;
      if (term && (n.title + ' ' + n.body).toLowerCase().indexOf(term) < 0) return false;
      return true;
    });
    Object.keys(nsel).forEach(function (id) { if (!rows.some(function (n) { return n.id === id; })) delete nsel[id]; });
    var picked = rows.filter(function (n) { return nsel[n.id]; });
    var unread = active.filter(function (n) { return !n.read; }).length;
    function href(over) { var o = { show: tab === 'all' ? null : tab, cat: cat || null, when: when || null, q: q.q || null }; for (var k in over) o[k] = over[k]; var s = Object.keys(o).filter(function (k) { return o[k]; }).map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&'); return '#/notifications' + (s ? '?' + s : ''); }
    var tabs = ui.tabs([{ key: 'all', label: 'All', count: active.length, href: href({ show: null }) }, { key: 'unread', label: 'Unread', count: unread, href: href({ show: 'unread' }) }, { key: 'archived', label: 'Archived', count: archived.length, href: href({ show: 'archived' }) }], tab);
    var any = cat || when || term;
    var bar = '<div class="flex flex-wrap items-center gap-2 mb-3"><div class="relative w-full sm:w-[260px]"><span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-mute">' + CF.icon('search', 'w-4 h-4') + '</span><input data-nq class="cf-input" style="padding-left:2rem;height:36px;font-size:13px" placeholder="Search notifications" value="' + esc(q.q || '') + '"></div>' +
      chip('Topic', cat ? CATS[cat].short : 'All', 'data-ncat', !!cat) + chip('Received', WHEN[when], 'data-nwhen', !!when) +
      (any ? '<a href="' + href({ cat: null, when: null, q: null }) + '" class="h-9 px-2 inline-flex items-center text-[13px] font-medium text-mute hover:text-slate-950">Clear</a>' : '') +
      '<span class="ml-auto text-[13px] text-mute">Newest first</span></div>';
    var bulk = picked.length ? '<div class="flex flex-wrap items-center gap-1 mb-3 bg-slate-950 text-white rounded px-3 min-h-9 py-1 text-[13px]"><span class="font-medium px-1 num">' + picked.length + ' selected</span><span class="w-px h-4 bg-white/20 mx-2"></span>' +
      (tab === 'archived' ? '<button type="button" data-nb="restore" class="px-2.5 py-1 rounded hover:bg-white/10">Restore</button>' :
        '<button type="button" data-nb="read" class="px-2.5 py-1 rounded hover:bg-white/10">Mark as read</button><button type="button" data-nb="unread" class="px-2.5 py-1 rounded hover:bg-white/10">Mark as unread</button><button type="button" data-nb="archive" class="px-2.5 py-1 rounded hover:bg-white/10">Archive</button>') +
      '<span class="flex-1"></span><button type="button" data-nb="clear" class="w-7 h-7 inline-flex items-center justify-center rounded hover:bg-white/10" aria-label="Clear selection">' + XICON + '</button></div>' : '';
    var allOn = rows.length && picked.length === rows.length;
    var tbl = ui.table({
      minW: '860px', rows: rows,
      empty: tab === 'unread' && !any ? 'No unread notifications. You’re all caught up.' : tab === 'archived' && !any ? 'Nothing archived.' : 'No notifications match these filters.',
      rowAttrs: function (n) { return 'data-nrow="' + n.id + '"'; },
      columns: [
        { label: '<input type="checkbox" data-nall class="accent-slate-900 align-middle" aria-label="Select all"' + (allOn ? ' checked' : '') + '>', width: '40px', render: function (n) { return '<input type="checkbox" data-nsel="' + n.id + '" class="accent-slate-900 align-middle" aria-label="Select"' + (nsel[n.id] ? ' checked' : '') + '>'; } },
        { label: 'Notification', render: function (n) { return '<span class="flex items-center gap-2 max-w-[460px]">' + (n.read ? '<span class="w-1.5 h-1.5 shrink-0"></span>' : '<span class="w-1.5 h-1.5 shrink-0 rounded-full bg-slate-950" aria-label="Unread"></span>') + '<span class="min-w-0"><span class="block truncate ' + (n.read ? 'text-slate-700' : 'font-semibold text-slate-950') + '">' + esc(n.title) + '</span><span class="block text-[12px] text-mute truncate">' + esc(n.body) + '</span></span></span>'; } },
        { label: 'Topic', render: function (n) { return '<span class="whitespace-nowrap text-slate-700">' + (CATS[n.cat] || CATS.PRODUCT).short + '</span>'; } },
        { label: 'Received', render: function (n) { return '<span class="block whitespace-nowrap text-slate-950">' + CF.date(n.at) + '</span><span class="block text-[12px] text-mute whitespace-nowrap">' + CF.ago(n.at) + '</span>'; } },
        { label: 'Status', render: function (n) { return n.archived ? ui.status('Archived', 'muted') : n.read ? ui.status('Read', 'muted') : ui.status('Unread', 'info'); } },
        { label: '<span class="sr-only">Action</span>', align: 'right', render: function (n) { return n.action && !n.archived ? '<a href="' + n.href + '" data-nact="' + n.id + '" class="inline-flex items-center h-8 px-3 rounded border border-line bg-white text-[13px] font-medium text-slate-950 hover:border-slate-400 whitespace-nowrap">' + esc(n.action) + '</a>' : ''; } },
        { label: '<span class="sr-only">More</span>', align: 'right', width: '48px', render: function (n) { return '<button type="button" data-nmenu="' + n.id + '" class="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-950" aria-label="Actions">' + DOTS + '</button>'; } }
      ],
      footer: rows.length ? '<tr><td colspan="7" class="px-3 py-2 text-[13px]">' + plural(rows.length, 'notification') + (rows.length !== base.length ? ' of ' + base.length : '') + '</td></tr>' : ''
    });
    var P = prefs();
    var notes = '';
    if (P.pausedUntil && Date.parse(P.pausedUntil) > Date.now()) notes += '<div class="mb-4">' + ui.banner('warn', 'Emails are paused until ' + CF.date(P.pausedUntil) + '. Security and billing emails still arrive.', ui.btn('Resume now', { size: 'sm', data: 'data-resume' })) + '</div>';
    if (cat && !P.cats[cat].inApp) notes += '<div class="mb-4">' + ui.banner('info', 'In-app notifications for ' + CATS[cat].label.toLowerCase() + ' are off. New ones will not appear here.', ui.btn('Change', { size: 'sm', href: '#/settings/notifications' })) + '</div>';
    return {
      html: ui.page({ title: 'Notifications', subtitle: (unread ? CF.int(unread) + ' unread' : 'All caught up') + ' · kept for 90 days', actions: (unread && tab !== 'archived' ? ui.btn('Mark all as read', { data: 'data-readall2' }) : '') + ui.btn(CF.icon('settings', 'w-4 h-4') + 'Settings', { href: '#/settings/notifications' }), tabs: tabs }) + notes + bar + bulk + tbl,
      mount: function (app) {
        function find(id) { return everything.find(function (n) { return n.id === id; }); }
        function go(over) { location.hash = href(over).slice(1); }
        var qi = app.querySelector('[data-nq]'), tmr;
        qi.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(function () { go({ q: qi.value.trim() || null }); setTimeout(function () { var i = document.querySelector('[data-nq]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); }, 300); });
        app.querySelector('[data-ncat]').addEventListener('click', function (e) { CF.menu(e.currentTarget, [{ label: 'All topics', meta: CF.int(base.length), onClick: function () { go({ cat: null }); } }].concat(ORDER.map(function (k) { var c = base.filter(function (n) { return n.cat === k; }).length; return { label: CATS[k].label, meta: CF.int(c), disabled: !c, onClick: function () { go({ cat: k }); } }; }))); });
        app.querySelector('[data-nwhen]').addEventListener('click', function (e) { CF.menu(e.currentTarget, Object.keys(WHEN).map(function (k) { return { label: WHEN[k], meta: when === k ? 'Current' : '', onClick: function () { go({ when: k || null }); } }; })); });
        var ra = app.querySelector('[data-readall2]'); if (ra) ra.addEventListener('click', function () { var ch = active.filter(function (n) { return !n.read; }); ch.forEach(function (n) { n.read = true; }); CF.save(); CF.render(); CF.toastUndo ? CF.toastUndo(plural(ch.length, 'notification') + ' marked as read', function () { ch.forEach(function (n) { n.read = false; }); CF.save(); CF.render(); }) : CF.toast('All marked as read'); });
        var rs = app.querySelector('[data-resume]'); if (rs) rs.addEventListener('click', function () { prefs().pausedUntil = null; CF.save(); CF.render(); CF.toast('Emails resumed'); });
        app.querySelectorAll('[data-nsel]').forEach(function (c) { c.addEventListener('click', function (e) { e.stopPropagation(); }); c.addEventListener('change', function () { nsel[c.getAttribute('data-nsel')] = c.checked; CF.render(); }); });
        var na = app.querySelector('[data-nall]'); if (na) na.addEventListener('change', function () { rows.forEach(function (n) { nsel[n.id] = na.checked; }); CF.render(); });
        app.querySelectorAll('[data-nb]').forEach(function (b) { b.addEventListener('click', function () {
          var k = b.getAttribute('data-nb'), ns = picked.slice();
          if (k === 'clear') { nsel = {}; CF.render(); return; }
          var prev = ns.map(function (n) { return { n: n, read: n.read, archived: !!n.archived }; });
          ns.forEach(function (n) { if (k === 'read') n.read = true; if (k === 'unread') n.read = false; if (k === 'archive') { n.archived = true; n.read = true; } if (k === 'restore') n.archived = false; });
          nsel = {}; CF.save(); CF.render();
          var msg = plural(ns.length, 'notification') + ' ' + { read: 'marked as read', unread: 'marked as unread', archive: 'archived', restore: 'restored' }[k];
          CF.toastUndo ? CF.toastUndo(msg, function () { prev.forEach(function (x) { x.n.read = x.read; x.n.archived = x.archived; }); CF.save(); CF.render(); }) : CF.toast(msg);
        }); });
        app.querySelectorAll('tr[data-nrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button, a, input')) return; var n = find(tr.getAttribute('data-nrow')); n.read = true; CF.save(); location.hash = n.href.slice(1); }); });
        app.querySelectorAll('[data-nact]').forEach(function (a) { a.addEventListener('click', function () { find(a.getAttribute('data-nact')).read = true; CF.save(); }); });
        app.querySelectorAll('[data-nmenu]').forEach(function (b) { b.addEventListener('click', function (e) {
          e.stopPropagation(); var n = find(b.getAttribute('data-nmenu')), c = CATS[n.cat] || CATS.PRODUCT;
          CF.menu(b, [
            { label: 'Open', onClick: function () { n.read = true; CF.save(); location.hash = n.href.slice(1); } },
            n.archived ? { label: 'Restore', onClick: function () { n.archived = false; CF.save(); CF.render(); CF.toast('Restored'); } } : { label: n.read ? 'Mark as unread' : 'Mark as read', onClick: function () { n.read = !n.read; CF.save(); CF.render(); } },
            n.archived ? null : { label: 'Archive', onClick: function () { n.archived = true; n.read = true; CF.save(); CF.render(); CF.toastUndo ? CF.toastUndo('Archived', function () { n.archived = false; CF.save(); CF.render(); }) : CF.toast('Archived'); } },
            '-',
            c.locked ? { label: c.label + ' are always on', disabled: true } : { label: 'Notification settings for ' + c.short.toLowerCase(), onClick: function () { CF.go('/settings/notifications'); } }
          ].filter(Boolean));
        }); });
      }
    };
  }, { layout: 'app', auth: true, group: 'Workspace', title: 'Notifications' });

  CF.notifPrefsPage = function () {
    var P = prefs(), me = CF.me(), paused = P.pausedUntil && Date.parse(P.pausedUntil) > Date.now();
    var rows = ORDER.map(function (k) {
      var c = CATS[k], v = P.cats[k];
      return '<tr class="border-b border-line last:border-0 align-top"><td class="px-4 py-3"><span class="flex items-center gap-2 text-[14px] font-medium text-slate-950">' + CF.icon(c.icon, 'w-4 h-4 text-slate-500') + c.label + '</span><span class="block text-[12px] text-mute mt-0.5 pl-6">' + c.desc + '</span>' + (c.locked ? '<span class="mt-1 pl-6 flex items-center gap-1 text-[12px] text-slate-700">' + CF.icon('lock', 'w-3.5 h-3.5') + c.locked + '</span>' : '') + '</td>' +
        '<td class="px-4 py-3 text-center"><input type="checkbox" data-pin="' + k + '" class="w-4 h-4 accent-slate-900" aria-label="In app: ' + c.label + '"' + (v.inApp || c.locked ? ' checked' : '') + (c.locked ? ' disabled' : '') + '></td>' +
        '<td class="px-4 py-3"><select data-pem="' + k + '" class="cf-input" style="height:34px;min-width:150px" aria-label="Email: ' + c.label + '"' + (c.locked ? ' disabled' : '') + '>' + EMAIL.map(function (o) { return '<option value="' + o.value + '"' + ((c.locked ? 'INSTANT' : v.email) === o.value ? ' selected' : '') + '>' + o.label + '</option>'; }).join('') + '</select></td></tr>';
    }).join('');
    var times = ['06:00', '07:00', '08:00', '09:00', '12:00', '18:00', '20:00'];
    var html = '<div class="flex flex-wrap items-baseline justify-between gap-2 pb-2"><h2 class="text-[14px] font-semibold text-slate-950">What you hear about</h2><a href="#/notifications" class="text-[13px] font-medium text-slate-700 hover:text-slate-950">See all notifications</a></div>' +
      '<p class="text-[13px] text-mute mb-3">Emails go to ' + esc(me.email) + ' · <a href="#/settings/profile" class="underline underline-offset-2">change</a>. Changes save as you go.</p>' +
      '<div class="bg-white border border-line rounded overflow-x-auto"><table class="w-full text-left" style="min-width:560px"><thead class="bg-wash text-[12px] text-mute"><tr><th class="px-4 py-2 font-medium">Topic</th><th class="px-4 py-2 font-medium text-center w-24">In app</th><th class="px-4 py-2 font-medium w-48">Email</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="mt-3 flex flex-wrap gap-2">' + ui.btn('Only what matters', { size: 'sm', data: 'data-preset="min"' }) + ui.btn('Recommended', { size: 'sm', data: 'data-preset="rec"' }) + ui.btn('Everything right away', { size: 'sm', data: 'data-preset="all"' }) + '</div>' +
      '<h2 class="mt-10 text-[14px] font-semibold text-slate-950 pb-2">Summaries</h2><div class="border-t border-line py-4 grid md:grid-cols-[minmax(0,240px)_1fr] gap-2 md:gap-10"><div><p class="text-[14px] font-medium text-slate-950">When to send summaries</p><p class="text-[13px] text-mute mt-0.5">Daily summaries arrive at this time. Weekly ones on Monday.</p></div><div class="flex items-center gap-2"><select data-time class="cf-input" style="height:36px;width:auto">' + times.map(function (t) { var h = Number(t.slice(0, 2)); return '<option value="' + t + '"' + (P.summaryTime === t ? ' selected' : '') + '>' + ((h % 12) || 12) + ':00 ' + (h < 12 ? 'AM' : 'PM') + '</option>'; }).join('') + '</select><span class="text-[13px] text-mute">your time</span></div></div>' +
      '<div class="border-t border-line py-4 grid md:grid-cols-[minmax(0,240px)_1fr] gap-2 md:gap-10"><div><p class="text-[14px] font-medium text-slate-950">Pause emails</p><p class="text-[13px] text-mute mt-0.5">Going away? Security and billing emails still arrive.</p></div><div>' + (paused ? '<div class="flex flex-wrap items-center gap-3">' + ui.status('Paused until ' + CF.date(P.pausedUntil), 'warn') + ui.btn('Resume now', { size: 'sm', data: 'data-resume2' }) + '</div>' : '<div class="flex flex-wrap gap-2">' + [[1, '1 day'], [7, '1 week'], [14, '2 weeks']].map(function (d) { return ui.btn('Pause ' + d[1], { size: 'sm', data: 'data-pause="' + d[0] + '"' }); }).join('') + '</div>') + '</div></div>' +
      '<div class="border-t border-line py-4 grid md:grid-cols-[minmax(0,240px)_1fr] gap-2 md:gap-10"><div><p class="text-[14px] font-medium text-slate-950">Check it works</p><p class="text-[13px] text-mute mt-0.5">Not getting our emails? Send yourself a test and check your spam folder.</p></div><div>' + ui.btn('Send a test email', { size: 'sm', data: 'data-testmail' }) + '</div></div>';
    return { html: html, mount: function (app) {
      function saved(msg) { CF.save(); CF.toast(msg || 'Saved'); }
      app.querySelectorAll('[data-pin]').forEach(function (i) { i.addEventListener('change', function () { var k = i.getAttribute('data-pin'); P.cats[k].inApp = i.checked; saved(CATS[k].label + (i.checked ? ' will show in the app' : ' won’t show in the app')); }); });
      app.querySelectorAll('[data-pem]').forEach(function (s) { s.addEventListener('change', function () { var k = s.getAttribute('data-pem'); P.cats[k].email = s.value; saved(CATS[k].label + ': ' + s.options[s.selectedIndex].text.toLowerCase()); }); });
      app.querySelectorAll('[data-preset]').forEach(function (b) { b.addEventListener('click', function () {
        var kind = b.getAttribute('data-preset'), before = JSON.stringify(P.cats);
        ORDER.forEach(function (k) { var c = P.cats[k]; if (CATS[k].locked) return; if (kind === 'rec') { c.inApp = CATS[k].inApp; c.email = CATS[k].email; } if (kind === 'all') { c.inApp = true; c.email = 'INSTANT'; } if (kind === 'min') { c.inApp = true; c.email = ['SYNC', 'TAX', 'ACCOUNTANT'].indexOf(k) >= 0 ? 'INSTANT' : 'OFF'; } });
        CF.save(); CF.render(); var lbl = { min: 'Only what matters', rec: 'Recommended settings', all: 'Everything right away' }[kind];
        CF.toastUndo ? CF.toastUndo(lbl + ' applied', function () { P.cats = JSON.parse(before); CF.save(); CF.render(); }) : CF.toast(lbl + ' applied');
      }); });
      var t = app.querySelector('[data-time]'); if (t) t.addEventListener('change', function () { P.summaryTime = t.value; saved('Summaries at ' + t.options[t.selectedIndex].text); });
      app.querySelectorAll('[data-pause]').forEach(function (b) { b.addEventListener('click', function () { var d = Number(b.getAttribute('data-pause')); P.pausedUntil = new Date(Date.now() + d * 86400000).toISOString(); CF.save(); CF.render(); CF.toast('Emails paused until ' + CF.date(P.pausedUntil)); }); });
      var r2 = app.querySelector('[data-resume2]'); if (r2) r2.addEventListener('click', function () { P.pausedUntil = null; CF.save(); CF.render(); CF.toast('Emails resumed'); });
      var tm = app.querySelector('[data-testmail]'); if (tm) tm.addEventListener('click', function () { tm.disabled = true; tm.textContent = 'Sent'; CF.toast('Test email sent to ' + CF.me().email); });
    } };
  };
})();
