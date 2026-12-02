(function () {
  var ui = CF.ui;
  var esc = CF.esc;
  var NOW = Date.parse(CF.NOW);
  var PAGE = 25;
  var TYPES = { SYNC: 'Accounts and syncing', EDIT: 'Transaction edits', REVIEW: 'Review', REPORT: 'Reports and filing', SHARING: 'Sharing and accountants', SETTINGS: 'Settings and security', BILLING: 'Billing' };
  var RULES = [[/sync|import|connect|reconnect|wallet|api key|csv/i, 'SYNC'], [/recategoriz|edited|split|merged|transaction|price|cost basis|tag/i, 'EDIT'], [/review|resolved|ignored/i, 'REVIEW'], [/report|form|filed|8949|1099|download|export|package|sign-off|signed off/i, 'REPORT'], [/invite|access|accountant|shared|cpa|request|comment/i, 'SHARING'], [/plan|subscription|billing|invoice|payment|discount|paused/i, 'BILLING'], [/setting|password|two-step|sign|device|security|profile|retirement|owner|currency/i, 'SETTINGS']];
  function typeOf(a) { if (a.type) return a.type; for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(a.what)) return RULES[i][1]; return 'SETTINGS'; }
  function at(days, h) { return new Date(NOW - days * 86400000 - (h || 0) * 3600000).toISOString(); }
  function initials(n) { return String(n || '?').replace(/[^A-Za-z\s]/g, ' ').trim().split(/\s+/).map(function (x) { return x[0]; }).join('').slice(0, 2).toUpperCase(); }
  function plural(n, w) { return CF.int(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function chip(label, value, attr, on) { return '<button type="button" ' + attr + ' class="inline-flex items-center gap-1.5 h-9 px-3 rounded border text-[13px] whitespace-nowrap bg-white ' + (on ? 'border-slate-400' : 'border-line hover:border-slate-400') + '"><span class="text-mute">' + label + '</span><span class="font-medium text-slate-950">' + esc(value) + '</span>' + CF.icon('chevron', 'w-3.5 h-3.5 text-mute') + '</button>'; }

  function list() {
    var A = CF.db.activity || (CF.db.activity = []);
    if (!CF.db.activityV2) {
      var me = CF.me() ? CF.me().firstName + ' ' + CF.me().lastName : 'Alex Morgan';
      [
        [0.3, 0, 'System', 'Synced Coinbase · 1 new transaction'], [0.9, 2, me, 'Downloaded Form 8949 for 2026 (draft)'], [1.2, 0, 'Morgan & Co. CPAs', 'Left a comment on a Kraken staking reward'],
        [2, 4, me, 'Resolved 4 review items: missing prices on Bybit'], [2.5, 0, 'System', 'Imported 312 transactions from Arbitrum wallet'], [3, 1, me, 'Changed cost basis method for 2026 to FIFO'],
        [4, 3, 'Morgan & Co. CPAs', 'Requested the Kraken 2025 Form 1099-DA'], [5, 0, me, 'Split a 2.4 ETH transfer into two transactions'], [6, 2, me, 'Added a manual price for AZUKI-4410'],
        [7, 5, 'System', 'Kraken API key stopped working · reconnect needed'], [7, 1, me, 'Reconnected Kraken with a new read-only API key'], [9, 0, me, 'Invited partner@example.com with view-only access'],
        [12, 3, me, 'Exported the CPA package for 2025'], [14, 0, 'Morgan & Co. CPAs', 'Signed off tax year 2025'], [16, 2, me, 'Turned on two-step verification'],
        [21, 0, 'System', 'Renewed Standard plan · $55.00'], [26, 4, me, 'Merged 2 duplicate Coinbase deposits'], [33, 0, me, 'Uploaded Bybit trades CSV · 88 transactions'],
        [41, 1, me, 'Marked 3 transactions as transfers between your own wallets'], [55, 0, 'System', 'Connected Ledger — Bitcoin'], [72, 2, me, 'Updated profile: name on forms']
      ].forEach(function (r) { A.push({ at: at(r[0], r[1]), who: r[2], what: r[3] }); });
      CF.db.activityV2 = true; CF.save();
    }
    return A;
  }
  CF.activityList = list;

  CF.route('/activity', function (p, q) {
    q = q || {};
    var meName = CF.me().firstName + ' ' + CF.me().lastName;
    var all = list().slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var who = q.who || '', type = TYPES[q.type] ? q.type : '', days = ['7', '30', '90'].indexOf(q.days) >= 0 ? Number(q.days) : 0, term = (q.q || '').trim().toLowerCase(), page = Math.max(1, Number(q.page) || 1);
    var rows = all.filter(function (a) {
      if (who && a.who !== who) return false;
      if (type && typeOf(a) !== type) return false;
      if (days && NOW - Date.parse(a.at) > days * 86400000 && Date.now() - Date.parse(a.at) > days * 86400000) return false;
      if (term && (a.what + ' ' + a.who).toLowerCase().indexOf(term) < 0) return false;
      return true;
    });
    var pages = Math.max(1, Math.ceil(rows.length / PAGE)); if (page > pages) page = pages;
    var shown = rows.slice((page - 1) * PAGE, page * PAGE);
    var people = []; all.forEach(function (a) { if (people.indexOf(a.who) < 0) people.push(a.who); });
    function role(n) { return n === meName ? 'You' : n === 'System' ? 'Automatic' : /CPA|accountant/i.test(n) ? 'Accountant' : 'Team member'; }
    function href(o) { var s = Object.assign({ who: who || null, type: type || null, days: days ? String(days) : null, q: q.q || null, page: null }, o); var qs = Object.keys(s).filter(function (k) { return s[k]; }).map(function (k) { return k + '=' + encodeURIComponent(s[k]); }).join('&'); return '#/activity' + (qs ? '?' + qs : ''); }
    var any = who || type || days || term;
    var DAYS = { 0: 'Any time', 7: 'Last 7 days', 30: 'Last 30 days', 90: 'Last 90 days' };
    var bar = '<div class="flex flex-wrap items-center gap-2 mb-3"><div class="relative w-full sm:w-[260px]"><span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-mute">' + CF.icon('search', 'w-4 h-4') + '</span><input data-aq class="cf-input" style="padding-left:2rem;height:36px;font-size:13px" placeholder="Search activity" value="' + esc(q.q || '') + '"></div>' +
      chip('Who', who ? (who === meName ? 'You' : who) : 'Everyone', 'data-awho', !!who) + chip('Type', type ? TYPES[type] : 'All', 'data-atype', !!type) + chip('Date', DAYS[days], 'data-adays', !!days) +
      (any ? '<a href="#/activity" class="h-9 px-2 inline-flex items-center text-[13px] font-medium text-mute hover:text-slate-950">Clear</a>' : '') + '<span class="ml-auto text-[13px] text-mute">Newest first</span></div>';
    var tbl = ui.table({ minW: '760px', rowClick: false, paginate: false, rows: shown, empty: any ? 'No activity matches these filters.' : 'No activity yet.',
      columns: [
        { label: 'When', width: '170px', render: function (a) { return '<span class="block whitespace-nowrap text-slate-950">' + CF.dateTime(a.at) + '</span><span class="block text-[12px] text-mute whitespace-nowrap">' + CF.ago(a.at) + '</span>'; } },
        { label: 'Who', width: '220px', render: function (a) { return '<span class="flex items-center gap-2.5"><span class="w-7 h-7 shrink-0 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold inline-flex items-center justify-center">' + esc(a.who === 'System' ? 'SY' : initials(a.who)) + '</span><span class="min-w-0"><span class="block text-slate-950 whitespace-nowrap">' + esc(a.who === meName ? 'You' : a.who) + '</span><span class="block text-[12px] text-mute">' + role(a.who) + '</span></span></span>'; } },
        { label: 'Activity', render: function (a) { return '<span class="text-slate-950">' + esc(a.what) + '</span>'; } },
        { label: 'Type', render: function (a) { return '<span class="whitespace-nowrap text-slate-700">' + TYPES[typeOf(a)] + '</span>'; } }
      ],
      footer: rows.length ? '<tr><td colspan="4" class="px-3 py-2"><div class="flex flex-wrap items-center justify-between gap-2 text-[13px]"><span>' + (rows.length > PAGE ? CF.int((page - 1) * PAGE + 1) + '–' + CF.int(Math.min(page * PAGE, rows.length)) + ' of ' : '') + plural(rows.length, 'event') + '</span>' + (pages > 1 ? '<span class="flex gap-2">' + (page > 1 ? '<a href="' + href({ page: String(page - 1) }) + '" class="h-8 px-3 inline-flex items-center rounded border border-line bg-white hover:border-slate-400 font-medium">Previous</a>' : '') + (page < pages ? '<a href="' + href({ page: String(page + 1) }) + '" class="h-8 px-3 inline-flex items-center rounded border border-line bg-white hover:border-slate-400 font-medium">Next</a>' : '') + '</span>' : '') + '</div></td></tr>' : '' });
    var ws = (CF.db.workspaces || []).find(function (w) { return w.id === (CF.db.ui.workspace || 'self'); });
    return {
      html: ui.page({ title: 'Activity log', subtitle: 'Every change ' + (ws && ws.id !== 'self' ? 'in ' + esc(ws.name) + '’s workspace ' : 'in your workspace ') + 'by you, your accountant and automatic syncs · kept for 2 years', actions: ui.btn(CF.icon('download', 'w-4 h-4') + 'Export CSV', { data: 'data-aexp' }) }) + bar + tbl,
      mount: function (app) {
        function go(o) { location.hash = href(o).slice(1); }
        var qi = app.querySelector('[data-aq]'), t; qi.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { go({ q: qi.value.trim() || null }); setTimeout(function () { var i = document.querySelector('[data-aq]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); }, 300); });
        app.querySelector('[data-awho]').addEventListener('click', function (e) { CF.menu(e.currentTarget, [{ label: 'Everyone', meta: CF.int(all.length), onClick: function () { go({ who: null }); } }].concat(people.map(function (n) { return { label: n === meName ? 'You' : n, meta: CF.int(all.filter(function (a) { return a.who === n; }).length), onClick: function () { go({ who: n }); } }; }))); });
        app.querySelector('[data-atype]').addEventListener('click', function (e) { CF.menu(e.currentTarget, [{ label: 'All types', onClick: function () { go({ type: null }); } }].concat(Object.keys(TYPES).map(function (k) { var c = all.filter(function (a) { return typeOf(a) === k; }).length; return { label: TYPES[k], meta: CF.int(c), disabled: !c, onClick: function () { go({ type: k }); } }; }))); });
        app.querySelector('[data-adays]').addEventListener('click', function (e) { CF.menu(e.currentTarget, [0, 7, 30, 90].map(function (k) { return { label: DAYS[k], meta: days === k ? 'Current' : '', onClick: function () { go({ days: k ? String(k) : null }); } }; })); });
        app.querySelector('[data-aexp]').addEventListener('click', function () { var lines = [['Time', 'Who', 'Activity', 'Type']].concat(rows.map(function (a) { return [a.at, a.who, a.what, TYPES[typeOf(a)]]; })); var txt = lines.map(function (r) { return r.map(function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n'); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv' })); a.download = 'activity-log.csv'; a.click(); CF.toast('Exported ' + plural(rows.length, 'event')); });
      }
    };
  }, { layout: 'app', auth: true, group: 'Workspace', title: 'Activity log' });
})();
