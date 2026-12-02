(function () {
  function opts(title, extra) { var o = { layout: 'public', group: 'Website', title: title }; for (var k in extra || {}) o[k] = extra[k]; return o; }
  function esc(s) { return CF.esc(s); }
  function P(label, href, o) { o = o || {}; o.kind = 'primary'; o.href = href; return CF.ui.btn(label, o); }
  function S(label, href, o) { o = o || {}; o.kind = 'secondary'; o.href = href; return CF.ui.btn(label, o); }
  function startHref() { return CF.me() ? '#/overview' : '#/auth/signup'; }
  function startLabel() { return CF.me() ? 'Open app' : 'Start free'; }

  var TICK = '<svg class="w-4 h-4 mt-0.5 text-em shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M5 13l4 4L19 7"/></svg>';
  var DASH = '<span class="w-4 shrink-0 text-slate-300 text-center">—</span>';
  var CHEV = '<svg class="chev w-4 h-4 text-mute shrink-0 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>';
  function ticks(items) { return '<ul class="space-y-2.5 text-[15px] text-slate-700">' + items.map(function (t) { return '<li class="flex gap-2.5">' + TICK + '<span>' + t + '</span></li>'; }).join('') + '</ul>'; }

  function section(inner, o) {
    o = o || {};
    return '<section' + (o.id ? ' id="' + o.id + '"' : '') + ' class="' + (o.wash ? 'bg-wash ' : 'bg-white ') + (o.noBorder ? '' : 'border-t border-line ') + (o.cls || '') + '"><div class="max-w-7xl mx-auto px-5 ' + (o.pad || 'py-16 sm:py-20') + '">' + inner + '</div></section>';
  }
  function heading(title, sub, right, o) {
    o = o || {};
    return '<div class="flex flex-col md:flex-row md:items-end justify-between gap-5 ' + (o.mb || 'mb-10') + '"><div class="max-w-2xl"><h2 class="font-head text-[28px] sm:text-[34px] leading-[1.15] font-semibold text-slate-950 tracking-tight">' + title + '</h2>' +
      (sub ? '<p class="mt-3 text-[16px] text-mute leading-relaxed">' + sub + '</p>' : '') + '</div>' + (right ? '<div class="shrink-0">' + right + '</div>' : '') + '</div>';
  }
  function pageHero(title, sub, extra) {
    return '<section class="bg-white"><div class="max-w-7xl mx-auto px-5 pt-8 pb-10 sm:pt-10 sm:pb-12"><div class="max-w-3xl">' +
      '<h1 class="font-head text-[36px] sm:text-[48px] leading-[1.06] font-semibold text-slate-950 tracking-tight">' + title + '</h1>' +
      (sub ? '<p class="mt-5 text-[18px] text-mute leading-relaxed">' + sub + '</p>' : '') + (extra || '') + '</div></div></section>';
  }
  function faqItem(q, open) {
    return '<details' + (open ? ' open' : '') + '><summary class="flex items-center justify-between gap-4 cursor-pointer list-none py-4 text-[16px] font-medium text-slate-950">' + esc(q[0]) + CHEV + '</summary>' +
      '<div class="pb-5 -mt-1 space-y-2 text-[15px] text-mute leading-relaxed max-w-3xl">' + q[1].map(function (a) { return '<p>' + a + '</p>'; }).join('') + '</div></details>';
  }
  function ctaBand(title, sub) {
    return '<section class="bg-slate-950 dark:bg-wash dark:border-y dark:border-line"><div class="max-w-7xl mx-auto px-5 py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">' +
      '<div class="max-w-2xl"><h2 class="font-head text-[28px] sm:text-[32px] leading-tight font-semibold text-white dark:text-slate-950 tracking-tight">' + title + '</h2><p class="mt-3 text-[16px] text-slate-300 dark:text-slate-600">' + sub + '</p></div>' +
      '<div class="flex flex-col sm:flex-row gap-3 shrink-0"><a href="' + startHref() + '" class="inline-flex items-center justify-center text-[15px] font-medium px-5 py-2.5 rounded bg-white text-slate-950 hover:bg-slate-100 dark:bg-em dark:text-white dark:hover:bg-em-dark">' + startLabel() + '</a>' +
      '<a href="#/contact-us" class="inline-flex items-center justify-center text-[15px] font-medium px-5 py-2.5 rounded border border-slate-600 text-white hover:border-slate-400 dark:border-slate-300 dark:text-slate-950 dark:hover:border-slate-500">Talk to sales</a></div></div></section>';
  }

  function y26() { return CF.tax.compute(2026); }
  function frame(active, content) {
    var nav = [['Overview', 'overview', 'overview'], ['Review', 'review', 'review'], ['Transactions', 'transactions', 'ledger'], ['Accounts', 'accounts', 'accounts'], ['Reports', 'reports', 'reports'], ['Planning', 'planning', 'planning']];
    var rc = CF.tax.review(2026).length;
    return '<div class="bg-white border border-line rounded overflow-hidden text-[13px] text-slate-700 shadow-[0_1px_3px_rgba(15,27,45,.06)]" aria-hidden="true">' +
      '<div class="h-11 border-b border-line flex items-center gap-3 px-3">' +
      '<span class="font-head font-bold text-slate-950 text-[14px] md:w-[150px]">CoinFetchr</span>' +
      '<span class="hidden sm:flex items-center gap-1.5 text-slate-950 font-medium"><span class="w-5 h-5 rounded bg-slate-950 text-white text-[10px] font-semibold flex items-center justify-center">AM</span>Alex Morgan<span class="text-mute font-normal hidden lg:inline">· Personal</span></span>' +
      '<span class="flex-1"></span>' +
      '<span class="hidden md:flex items-center gap-1.5 w-48 border border-line rounded px-2 py-1 text-mute">' + CF.icon('search', 'w-3.5 h-3.5') + 'Search</span>' +
      '<span class="border border-line rounded px-2 py-1 whitespace-nowrap"><span class="text-mute">Tax year</span> <span class="font-semibold text-slate-950 num">2026</span></span>' +
      '<span class="w-6 h-6 rounded-full bg-em text-white text-[10px] font-semibold flex items-center justify-center shrink-0">AM</span></div>' +
      '<div class="flex"><div class="hidden md:block w-[162px] shrink-0 border-r border-line py-3 px-2 space-y-0.5">' + nav.map(function (n) {
        var on = n[1] === active;
        return '<div class="flex items-center gap-2 px-2 py-1.5 rounded ' + (on ? 'bg-slate-100 text-slate-950 font-semibold' : 'text-slate-600') + '">' + CF.icon(n[2], 'w-4 h-4') + '<span class="flex-1">' + n[0] + '</span>' + (n[1] === 'review' ? '<span class="text-[11px] bg-amber-100 text-amber-900 px-1.5 rounded num">' + rc + '</span>' : '') + '</div>';
      }).join('') + '</div><div class="flex-1 min-w-0 p-4 sm:p-5">' + content + '</div></div></div>';
  }

  function vOverviewNew() {
    var r = CF.tax.readiness(2026);
    var t = y26().totals;
    var items = CF.tax.review(2026);
    var affected = items.reduce(function (s, i) { return s + i.impactUsd; }, 0);
    var acc = function (id) { var a = CF.account(id); return a ? a.name : 'External'; };
    var kpi = [
      ['Net capital gain', CF.ui.amount(t.net), 'Short-term ' + CF.money(t.st, { whole: true }) + ' · Long-term ' + CF.money(t.lt, { whole: true })],
      ['Ordinary income', '<span class="num text-slate-950">' + CF.money(t.income) + '</span>', 'Staking, airdrops and interest'],
      ['Estimated federal tax', '<span class="num text-slate-950">' + CF.money(CF.tax.estimateTax(t)) + '</span>', '2026 brackets · incl. NIIT'],
      ['Open review items', '<span class="num text-slate-950">' + items.length + '</span>', CF.money(affected, { whole: true }) + ' affected']
    ];
    var kpis = '<div class="grid grid-cols-2 xl:grid-cols-4 gap-px bg-line border border-line rounded overflow-hidden">' + kpi.map(function (k) {
      return '<div class="bg-white px-3 py-3"><p class="text-[12px] text-mute">' + k[0] + '</p><p class="mt-1 text-[18px] font-semibold">' + k[1] + '</p><p class="mt-0.5 text-[11px] text-mute truncate">' + k[2] + '</p></div>';
    }).join('') + '</div>';
    var current = r.steps.findIndex(function (s) { return !s.done; });
    var stepper = '<ol class="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-3">' + r.steps.map(function (s, i) {
      var cls = s.done ? 'bg-slate-950' : i === current ? 'bg-em' : 'bg-slate-200';
      return '<li><span class="block h-1 rounded-full ' + cls + '"></span><span class="mt-1.5 block text-[12px] ' + (i === current ? 'font-semibold text-slate-950' : s.done ? 'text-mute' : 'text-slate-700') + ' truncate">' + (i + 1) + '. ' + esc(s.title) + '</span></li>';
    }).join('') + '</ol>';
    var attention = '<p class="text-[12px] font-semibold text-slate-950 mb-2">Needs attention</p><div class="border border-line rounded overflow-hidden"><table class="w-full"><thead class="bg-wash text-[11px] text-mute"><tr><th class="text-left font-medium px-3 py-1.5">Item</th><th class="text-left font-medium px-3 py-1.5 hidden sm:table-cell">Account</th><th class="text-right font-medium px-3 py-1.5">Affects</th></tr></thead><tbody class="divide-y divide-line">' +
      items.slice(0, 4).map(function (i) { return '<tr><td class="px-3 py-2 text-slate-950 truncate max-w-[220px]">' + esc(i.title) + '</td><td class="px-3 py-2 whitespace-nowrap hidden sm:table-cell">' + esc(acc(i.accountId)) + '</td><td class="px-3 py-2 text-right num font-medium text-slate-950">' + CF.money(i.impactUsd) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    var dates = [['Dec 31, 2026', 'Last day to realize 2026 gains'], ['Feb 16, 2027', 'Brokers send Form 1099-DA'], ['Apr 15, 2027', 'Federal filing deadline']];
    var rail = '<p class="text-[12px] font-semibold text-slate-950 mb-2">Key dates</p><ul class="border border-line rounded divide-y divide-line">' + dates.map(function (d) { return '<li class="flex gap-3 px-3 py-2"><span class="w-[84px] shrink-0 font-medium text-slate-950 num">' + d[0] + '</span><span class="text-slate-700 truncate">' + d[1] + '</span></li>'; }).join('') + '</ul>';
    return frame('overview', '<div class="flex flex-wrap items-start justify-between gap-3 mb-4"><div><p class="font-head text-[18px] font-semibold text-slate-950">Tax year 2026 <span class="align-middle ml-1 text-[11px] font-medium border border-line rounded px-1.5 py-0.5 text-slate-700">In progress</span></p><p class="text-mute">Alex Morgan · US federal · Single</p></div><span class="inline-flex items-center text-[12px] font-medium rounded px-3 py-1.5 bg-slate-950 text-white whitespace-nowrap">Resolve ' + items.length + ' review items</span></div>' +
      kpis + '<div class="mt-5">' + stepper + '</div>' +
      '<div class="mt-5 grid lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] gap-4">' + '<div class="min-w-0">' + attention + '</div><div class="min-w-0">' + rail + '</div></div>');
  }

  function vOverview() {
    var r = CF.tax.readiness(2026);
    var t = y26().totals;
    var items = CF.tax.review(2026).slice(0, 3);
    var steps = '<ol class="divide-y divide-line border border-line rounded">' + r.steps.map(function (s, i) {
      return '<li class="flex items-center gap-3 px-3 py-2.5"><span class="w-5 h-5 shrink-0 rounded-full flex items-center justify-center text-[11px] font-semibold ' + (s.done ? 'bg-em text-white' : 'border border-slate-300 text-slate-600') + '">' + (s.done ? CF.icon('check', 'w-3 h-3') : (i + 1)) + '</span><span class="min-w-0"><span class="block font-medium ' + (s.done ? 'text-mute' : 'text-slate-950') + '">' + esc(s.title) + '</span><span class="block text-[12px] text-mute truncate">' + esc(s.detail) + '</span></span></li>';
    }).join('') + '</ol>';
    var figs = '<div class="border border-line rounded divide-y divide-line">' +
      [['Net capital gain', CF.ui.amount(t.net)], ['Ordinary income', '<span class="num text-slate-950">' + CF.money(t.income) + '</span>'], ['Estimated federal tax', '<span class="num text-slate-950">' + CF.money(CF.tax.estimateTax(t)) + '</span> <span class="text-[11px] text-mute">estimate</span>']].map(function (f) {
        return '<div class="flex items-center justify-between px-3 py-2.5"><span class="text-mute">' + f[0] + '</span><span class="font-semibold">' + f[1] + '</span></div>';
      }).join('') + '</div>';
    var rev = '<div class="border border-line rounded divide-y divide-line">' + items.map(function (i) {
      return '<div class="flex items-center justify-between gap-3 px-3 py-2"><span class="min-w-0 truncate text-slate-950">' + esc(i.title) + '</span><span class="num text-slate-950 font-medium">' + CF.money(i.impactUsd) + '</span></div>';
    }).join('') + '</div>';
    return frame('overview', '<div class="flex flex-wrap items-end justify-between gap-2 mb-4"><div><p class="font-head text-[18px] font-semibold text-slate-950">Tax year 2026</p><p class="text-mute">' + r.done + ' of ' + r.total + ' steps complete · figures are an estimate until review is finished</p></div><span class="hidden sm:inline-flex items-center gap-1.5 text-[12px] font-medium border border-line rounded px-2.5 py-1 text-slate-950">' + CF.icon('download', 'w-3.5 h-3.5') + 'CPA package</span></div>' +
      '<div class="grid lg:grid-cols-[1.25fr_1fr] gap-4"><div><p class="text-[12px] font-medium text-mute mb-2">Filing checklist</p>' + steps + '</div><div class="space-y-4"><div><p class="text-[12px] font-medium text-mute mb-2">Summary</p>' + figs + '</div><div><p class="text-[12px] font-medium text-mute mb-2">Largest open items</p>' + rev + '</div></div></div>');
  }

  function vReview(n) {
    var items = CF.tax.review(2026).slice(0, n || 5);
    var acc = function (id) { var a = CF.account(id); return a ? a.name : 'External'; };
    return frame('review', '<div class="flex flex-wrap items-end justify-between gap-2 mb-3"><div><p class="font-head text-[18px] font-semibold text-slate-950">Review</p><p class="text-mute">' + CF.tax.review(2026).length + ' items · sorted by dollars affected</p></div></div>' +
      '<div class="border border-line rounded overflow-x-auto"><table class="w-full" style="min-width:520px"><thead class="bg-wash text-[12px] text-mute"><tr><th class="text-left font-medium px-3 py-2">Item</th><th class="text-left font-medium px-3 py-2">Account</th><th class="text-right font-medium px-3 py-2">Affects</th><th class="px-3 py-2"></th></tr></thead><tbody class="divide-y divide-line">' +
      items.map(function (i) {
        return '<tr><td class="px-3 py-2.5"><span class="block font-medium text-slate-950">' + esc(i.title) + '</span><span class="block text-[12px] text-mute">' + (i.asset ? esc(CF.num(i.amount, 6) + ' ' + i.asset) + ' · ' : '') + CF.date(i.date) + '</span></td><td class="px-3 py-2.5 whitespace-nowrap">' + esc(acc(i.accountId)) + '</td><td class="px-3 py-2.5 text-right num font-semibold text-slate-950">' + CF.money(i.impactUsd) + '</td><td class="px-3 py-2.5 text-right"><span class="inline-block border border-line rounded px-2 py-0.5 text-[12px] font-medium text-slate-950">Resolve</span></td></tr>';
      }).join('') + '</tbody></table></div>');
  }

  function statusFor(r) {
    if (r.status === 'MATCH') return CF.ui.status('Matches', 'good');
    if (r.status === 'EXPLAINED') return CF.ui.status('Explained · fee, code E', 'info');
    if (r.status === 'PROCEEDS_DIFF') return CF.ui.status('Small difference', 'warn');
    return CF.ui.status('Missing in CoinFetchr', 'bad');
  }
  function v1099() {
    var forms = CF.tax.form1099(2025);
    var rows = [];
    forms.forEach(function (f) { f.rows.forEach(function (r) { rows.push({ f: f, r: r }); }); });
    var pick = rows.filter(function (x) { return x.r.status !== 'EXPLAINED'; }).concat(rows.filter(function (x) { return x.r.status === 'EXPLAINED'; })).slice(0, 6);
    pick.sort(function (a, b) { return a.r.sold < b.r.sold ? -1 : 1; });
    var sum = forms.map(function (f) { return '<div class="flex-1 min-w-[180px] border border-line rounded px-3 py-2.5"><p class="font-medium text-slate-950">' + esc(f.broker) + ' · 1099-DA 2025</p><p class="text-[12px] text-mute">Received ' + CF.date(f.receivedAt) + ' · ' + f.rows.length + ' sales</p><p class="mt-1 text-[12px]"><span class="text-em-dark">' + (f.counts.match + f.counts.explained) + ' reconciled</span>' + (f.counts.diff ? ' · <span class="text-amber-800">' + f.counts.diff + ' difference</span>' : '') + (f.counts.missing ? ' · <span class="text-red-700">' + f.counts.missing + ' missing</span>' : '') + '</p></div>'; }).join('');
    return frame('reports', '<div class="mb-3"><p class="font-head text-[18px] font-semibold text-slate-950">1099-DA reconciliation · 2025</p><p class="text-mute">Your broker forms, line by line against your CoinFetchr ledger</p></div>' +
      '<div class="flex flex-wrap gap-3 mb-4">' + sum + '</div>' +
      '<div class="border border-line rounded overflow-x-auto"><table class="w-full" style="min-width:620px"><thead class="bg-wash text-[12px] text-mute"><tr><th class="text-left font-medium px-3 py-2">Date sold</th><th class="text-left font-medium px-3 py-2">Broker</th><th class="text-left font-medium px-3 py-2">Asset</th><th class="text-right font-medium px-3 py-2">Broker proceeds</th><th class="text-right font-medium px-3 py-2">CoinFetchr</th><th class="text-left font-medium px-3 py-2">Status</th></tr></thead><tbody class="divide-y divide-line">' +
      pick.map(function (x) {
        var r = x.r;
        return '<tr><td class="px-3 py-2 whitespace-nowrap num">' + CF.dateShort(r.sold) + '</td><td class="px-3 py-2">' + esc(x.f.broker) + '</td><td class="px-3 py-2">' + esc(CF.num(r.qty, 6) + ' ' + r.asset) + '</td><td class="px-3 py-2 text-right num">' + CF.money(r.brokerProceeds) + '</td><td class="px-3 py-2 text-right num">' + (r.ourProceeds == null ? '<span class="text-mute">—</span>' : CF.money(r.ourProceeds)) + '</td><td class="px-3 py-2">' + statusFor(r) + '</td></tr>';
      }).join('') + '</tbody></table></div>');
  }

  function v8949(year) {
    var c = CF.tax.compute(year || 2025);
    var order = ['G', 'H', 'I', 'J', 'K', 'L'];
    var rows = order.filter(function (b) { return c.byBox[b]; });
    var tot = { count: 0, proceeds: 0, basis: 0, adj: 0, gain: 0 };
    rows.forEach(function (b) { var x = c.byBox[b]; tot.count += x.count; tot.proceeds += x.proceeds; tot.basis += x.basis; tot.adj += x.adj; tot.gain += x.gain; });
    return frame('reports', '<div class="flex flex-wrap items-end justify-between gap-2 mb-3"><div><p class="font-head text-[18px] font-semibold text-slate-950">Form 8949 · ' + c.year + '</p><p class="text-mute">Grouped by the checkbox your return needs · FIFO unless a standing order applied, wallet by wallet</p></div><span class="text-[12px] text-mute">Filed ' + (CF.db.filings[c.year] ? CF.date(CF.db.filings[c.year].filedAt) : '—') + '</span></div>' +
      '<div class="border border-line rounded overflow-x-auto"><table class="w-full" style="min-width:600px"><thead class="bg-wash text-[12px] text-mute"><tr><th class="text-left font-medium px-3 py-2">Box</th><th class="text-left font-medium px-3 py-2">Covers</th><th class="text-right font-medium px-3 py-2">Sales</th><th class="text-right font-medium px-3 py-2">(d) Proceeds</th><th class="text-right font-medium px-3 py-2">(e) Cost basis</th><th class="text-right font-medium px-3 py-2">(g) Adj.</th><th class="text-right font-medium px-3 py-2">(h) Gain or loss</th></tr></thead><tbody class="divide-y divide-line">' +
      rows.map(function (b) {
        var x = c.byBox[b];
        return '<tr><td class="px-3 py-2"><span class="inline-flex w-6 h-6 items-center justify-center rounded border border-line font-semibold text-slate-950">' + b + '</span></td><td class="px-3 py-2">' + esc(CF.tax.BOXES[b]) + '</td><td class="px-3 py-2 text-right num">' + x.count + '</td><td class="px-3 py-2 text-right num">' + CF.money(x.proceeds) + '</td><td class="px-3 py-2 text-right num">' + CF.money(x.basis) + '</td><td class="px-3 py-2 text-right num">' + CF.money(x.adj, { paren: true }) + '</td><td class="px-3 py-2 text-right">' + CF.ui.amount(x.gain, { sign: false, paren: true }) + '</td></tr>';
      }).join('') + '</tbody><tfoot class="bg-wash font-semibold text-slate-950 border-t border-line"><tr><td class="px-3 py-2" colspan="2">Totals to Schedule D</td><td class="px-3 py-2 text-right num">' + tot.count + '</td><td class="px-3 py-2 text-right num">' + CF.money(tot.proceeds) + '</td><td class="px-3 py-2 text-right num">' + CF.money(tot.basis) + '</td><td class="px-3 py-2 text-right num">' + CF.money(tot.adj, { paren: true }) + '</td><td class="px-3 py-2 text-right">' + CF.ui.amount(tot.gain, { sign: false, paren: true }) + '</td></tr></tfoot></table></div>');
  }

  function vLedger() {
    var txs = CF.tax.effective().filter(function (t) { return t.date >= '2026-01-01'; }).slice(-7).reverse();
    var sel = txs.find(function (t) { return t.category === 'TRADE' && t.direction === 'OUT'; }) || txs[0];
    var disp = y26().disposals.filter(function (d) { return d.txId === sel.id; });
    var gain = disp.reduce(function (s, d) { return s + d.gain; }, 0);
    var table = '<div class="border border-line rounded overflow-x-auto"><table class="w-full" style="min-width:460px"><thead class="bg-wash text-[12px] text-mute"><tr><th class="text-left font-medium px-3 py-2">Date</th><th class="text-left font-medium px-3 py-2">Type</th><th class="text-left font-medium px-3 py-2">Asset</th><th class="text-right font-medium px-3 py-2">Value</th></tr></thead><tbody class="divide-y divide-line">' +
      txs.map(function (t) {
        return '<tr class="' + (t.id === sel.id ? 'bg-slate-50' : '') + '"><td class="px-3 py-2 whitespace-nowrap num">' + CF.dateShort(t.date) + '</td><td class="px-3 py-2 whitespace-nowrap">' + CF.ui.cat(t.category) + (t.direction === 'OUT' ? ' <span class="text-mute">out</span>' : '') + '</td><td class="px-3 py-2 whitespace-nowrap">' + esc(CF.num(t.amount, 5) + ' ' + t.asset) + '</td><td class="px-3 py-2 text-right num">' + CF.money(t.valueUsd) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    var drawer = '<div class="border border-line rounded p-3 bg-white"><p class="text-[12px] text-mute">Transaction</p><p class="font-semibold text-slate-950 mt-0.5">' + CF.ui.cat(sel.category) + ' · ' + esc(CF.num(sel.amount, 6) + ' ' + sel.asset) + '</p>' +
      '<dl class="mt-3 divide-y divide-line text-[12px]">' + [['Account', esc((CF.account(sel.accountId) || {}).name || '')], ['Date', CF.dateTime(sel.date)], ['Proceeds', CF.money(sel.valueUsd)], ['Fee', CF.money(sel.feeUsd)], ['Lots used', disp.reduce(function (s, d) { return s + d.lots.length; }, 0) + ' · ' + (disp[0] ? (disp[0].term === 'LONG' ? 'long-term' : 'short-term') : '—')], ['Gain or loss', CF.ui.amount(gain)]].map(function (p) { return '<div class="flex justify-between gap-3 py-1.5"><dt class="text-mute">' + p[0] + '</dt><dd class="text-right text-slate-950 num">' + p[1] + '</dd></div>'; }).join('') + '</dl></div>';
    return frame('transactions', '<div class="mb-3"><p class="font-head text-[18px] font-semibold text-slate-950">Transactions</p><p class="text-mute">One ledger across ' + CF.db.accounts.length + ' accounts</p></div><div class="grid lg:grid-cols-[1.4fr_1fr] gap-4">' + table + drawer + '</div>');
  }

  function vAccounts() {
    return frame('accounts', '<div class="mb-3"><p class="font-head text-[18px] font-semibold text-slate-950">Accounts</p><p class="text-mute">Exchanges, wallets and imports</p></div>' +
      '<div class="border border-line rounded overflow-x-auto"><table class="w-full" style="min-width:540px"><thead class="bg-wash text-[12px] text-mute"><tr><th class="text-left font-medium px-3 py-2">Account</th><th class="text-left font-medium px-3 py-2">Connection</th><th class="text-left font-medium px-3 py-2">Status</th><th class="text-right font-medium px-3 py-2">Balance</th></tr></thead><tbody class="divide-y divide-line">' +
      CF.db.accounts.map(function (a) {
        var how = a.method === 'API' ? 'Read-only API' : a.method === 'CSV' ? 'CSV import' : (a.chain ? a.chain.charAt(0) + a.chain.slice(1).toLowerCase() + ' address' : 'Address');
        return '<tr><td class="px-3 py-2"><span class="font-medium text-slate-950">' + esc(a.name) + '</span>' + (a.broker1099 ? ' <span class="ml-1">' + CF.ui.tag('Issues 1099-DA', 'neutral') + '</span>' : '') + '</td><td class="px-3 py-2 whitespace-nowrap">' + how + '</td><td class="px-3 py-2">' + CF.ui.accountStatus(a) + '</td><td class="px-3 py-2 text-right num">' + CF.money(CF.tax.balance(a.id), { whole: true }) + '</td></tr>';
      }).join('') + '</tbody></table></div>');
  }

  function vMethods() {
    var m = CF.tax.compareMethods(2026);
    var el = CF.db.elections[2026];
    var d = CF.tax.drift(2025);
    var tbl = '<div class="border border-line rounded overflow-x-auto"><table class="w-full" style="min-width:440px"><thead class="bg-wash text-[12px] text-mute"><tr><th class="text-left font-medium px-3 py-2">Lot order (illustration)</th><th class="text-right font-medium px-3 py-2">Short-term</th><th class="text-right font-medium px-3 py-2">Long-term</th><th class="text-right font-medium px-3 py-2">Net</th></tr></thead><tbody class="divide-y divide-line">' +
      m.map(function (x) { return '<tr><td class="px-3 py-2">' + CF.tax.orderLabel(x.method) + (x.method === 'FIFO' ? ' <span class="text-[11px] text-mute">· default</span>' : '') + '</td><td class="px-3 py-2 text-right">' + CF.ui.amount(x.totals.st) + '</td><td class="px-3 py-2 text-right">' + CF.ui.amount(x.totals.lt) + '</td><td class="px-3 py-2 text-right font-semibold">' + CF.ui.amount(x.totals.net) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    var drift = '<div class="border border-line rounded"><div class="flex items-center justify-between gap-3 px-3 py-2.5 border-b border-line"><span class="font-medium text-slate-950 flex items-center gap-1.5">' + CF.icon('lock', 'w-3.5 h-3.5') + '2025 · filed ' + CF.date(CF.db.filings[2025].filedAt) + '</span>' + (d.changed ? CF.ui.status('Changed since filing', 'warn') : CF.ui.status('No changes', 'good')) + '</div>' +
      '<div class="divide-y divide-line">' + d.rows.map(function (r) { return '<div class="flex justify-between gap-3 px-3 py-2"><span class="text-mute">' + r.label + '</span><span class="num">' + CF.money(r.filed) + ' → ' + CF.money(r.now) + (Math.abs(r.diff) >= 0.01 ? ' <span class="text-amber-800">(' + CF.money(r.diff, { sign: true }) + ')</span>' : '') + '</span></div>'; }).join('') + '</div></div>';
    return frame('reports', '<div class="mb-3"><p class="font-head text-[18px] font-semibold text-slate-950">Cost basis method &amp; filing</p><p class="text-mute">Standing orders apply to later sales only · filed years are locked</p></div><div class="grid lg:grid-cols-2 gap-4">' + tbl + drift + '</div>');
  }

  function vPlanning() {
    var h = CF.tax.holdingsNow().filter(function (x) { return x.value > 50; }).sort(function (a, b) { return a.unrealized - b.unrealized; }).slice(0, 6);
    return frame('planning', '<div class="mb-3"><p class="font-head text-[18px] font-semibold text-slate-950">Planning · 2026</p><p class="text-mute">Unrealized positions at today\'s prices. Not part of your filed forms.</p></div>' +
      '<div class="border border-line rounded overflow-x-auto"><table class="w-full" style="min-width:540px"><thead class="bg-wash text-[12px] text-mute"><tr><th class="text-left font-medium px-3 py-2">Asset</th><th class="text-left font-medium px-3 py-2">Account</th><th class="text-right font-medium px-3 py-2">Value</th><th class="text-right font-medium px-3 py-2">Unrealized</th><th class="text-left font-medium px-3 py-2">Holding period</th></tr></thead><tbody class="divide-y divide-line">' +
      h.map(function (x) {
        var short = x.lots.filter(function (l) { return l.term === 'SHORT'; });
        var next = short.length ? Math.min.apply(null, short.map(function (l) { return l.daysToLong; })) : null;
        return '<tr><td class="px-3 py-2">' + CF.ui.asset(x.asset) + '</td><td class="px-3 py-2 whitespace-nowrap">' + esc((CF.account(x.accountId) || {}).name || '') + '</td><td class="px-3 py-2 text-right num">' + CF.money(x.value, { whole: true }) + '</td><td class="px-3 py-2 text-right">' + CF.ui.amount(x.unrealized) + '</td><td class="px-3 py-2 whitespace-nowrap text-mute">' + (next != null ? 'Long-term in ' + next + ' days' : 'Long-term') + '</td></tr>';
      }).join('') + '</tbody></table></div>');
  }

  function demo(fn) { return function () { var args = arguments; return CF.withWorkspace ? CF.withWorkspace('self', function () { return fn.apply(null, args); }) : fn.apply(null, args); }; }
  vOverviewNew = demo(vOverviewNew); vOverview = demo(vOverview); vReview = demo(vReview); v1099 = demo(v1099); v8949 = demo(v8949); vLedger = demo(vLedger); vAccounts = demo(vAccounts); vMethods = demo(vMethods); vPlanning = demo(vPlanning);

  var HOME_FAQ = [
    ['What is Form 1099-DA?', ['A new IRS information return for digital assets. US custodial brokers such as Coinbase and Kraken report proceeds, net of transaction fees, for sales made on or after January 1, 2025, and from 2026 they also report cost basis for assets you bought on or after January 1, 2026 in that account.', 'Self-custody wallets and most decentralized platforms do not issue one, so those sales still have to be reported from your own records.']],
    ['Why don\'t my numbers match my 1099-DA?', ['The most common reasons are fees handled differently (proceeds should be net of fees, but not every broker gets it right), transfers between your own wallets, history the broker never saw, and timing differences around midnight UTC. CoinFetchr reconciles every line and tells you which reason applies and how it is reported on Form 8949.']],
    ['What is wallet-by-wallet cost basis?', ['From January 1, 2025 the IRS expects cost basis to be tracked separately for each wallet or account (Rev. Proc. 2024-28), instead of one pool across everything you own. CoinFetchr tracks lots per account and carries basis with you when you move assets between your own wallets.']],
    ['Are staking rewards and airdrops taxable?', ['Generally yes. They are ordinary income at their fair market value when you receive them, and that value becomes your cost basis when you later sell.']],
    ['Can my accountant work in CoinFetchr?', ['Yes. Invite your CPA with view-only or view-and-export access. They get a client workspace, can review open items and download the CPA package, but cannot change your data unless you allow it.']]
  ];
  var PRICING_FAQ = [
    ['Can I change my plan at any time?', ['Yes. Upgrades take effect immediately and are prorated. Downgrades apply at the end of your billing year.']],
    ['How are transactions counted?', ['Every imported transaction counts once, across all accounts and years: a trade, a deposit, a withdrawal or a reward. Transfers between your own accounts count on both sides.']],
    ['Do you offer refunds?', ['All sales are final except where required by law. If something is wrong with your subscription, contact support@coinfetchr.com and we will look into it.']],
    ['How do I pay?', ['Payments are processed by Paddle, our merchant of record. Paddle accepts major credit and debit cards and calculates any sales tax due.']],
    ['Is there a limit on accounts?', ['No. Every plan includes unlimited exchanges, wallets and CSV imports. Plans differ by the number of transactions and the reports included.']]
  ];

  CF.route('/', function () {
    var proof = [
      ['Reconciled', 'Every sale matched to your broker\'s Form 1099-DA'],
      ['IRS-ready', 'Form 8949 and Schedule D, prepared for filing'],
      ['Read-only', 'No private keys, no trading or withdrawal access']
    ];
    var hero = '<section class="bg-white"><div class="max-w-7xl mx-auto px-5 pt-8 pb-12 sm:pt-12 sm:pb-16">' +
      '<p class="text-[13px] font-medium uppercase tracking-[0.08em] text-mute">Crypto tax reporting for individuals, accountants and businesses</p>' +
      '<h1 class="mt-5 max-w-4xl font-head text-[38px] sm:text-[56px] leading-[1.04] font-semibold text-slate-950 tracking-tight">Accurate crypto tax reports, reconciled to your broker\'s forms.</h1>' +
      '<p class="mt-6 text-[18px] sm:text-[19px] text-mute leading-relaxed max-w-2xl">CoinFetchr consolidates activity from every exchange and wallet, calculates gains and losses wallet by wallet, and produces the IRS forms your return requires, ready to file or to share with your accountant.</p>' +
      '<div class="mt-9 flex flex-col sm:flex-row sm:items-center gap-3">' + P(startLabel(), startHref(), { cls: 'text-[15px] px-5 py-2.5' }) + S('Talk to sales', '#/contact-us', { cls: 'text-[15px] px-5 py-2.5' }) +
      '<span class="sm:ml-3 text-[14px] text-mute">Free for up to 100 transactions</span></div>' +
      '<dl class="mt-14 grid sm:grid-cols-3 border-t border-line">' + proof.map(function (p, i) {
        return '<div class="pt-5 pb-1 ' + (i ? 'border-t sm:border-t-0 sm:border-l border-line sm:pl-6 ' : '') + (i < 2 ? 'sm:pr-6' : '') + '"><dt class="text-[14px] font-semibold text-slate-950">' + p[0] + '</dt><dd class="mt-1 text-[14px] text-mute leading-relaxed">' + p[1] + '</dd></div>';
      }).join('') + '</dl>' +
      '</div></section>';

    var shot = '<section class="bg-wash border-t border-line"><div class="max-w-7xl mx-auto px-5 py-10 sm:py-14">' + vOverviewNew() +
      '</div></section>';

    function logo(l) {
      if (l[2]) return '<li class="flex items-center justify-center h-8"><img src="assets/integrations/' + l[1] + '.svg" alt="' + l[0] + '" style="height:' + l[2] + 'px" class="cf-logo w-auto opacity-55 hover:opacity-90 transition-opacity"></li>';
      return '<li class="flex items-center justify-center gap-2 h-8 text-slate-500 hover:text-slate-800 transition-colors"><img src="assets/integrations/' + l[1] + '.svg" alt="" class="cf-logo w-[22px] h-[22px] object-contain grayscale opacity-60"><span class="text-[17px] font-semibold tracking-tight">' + l[0] + '</span></li>';
    }
    var LOGOS = [['Coinbase', 'exchanges/coinbase-wordmark', 18], ['Kraken', 'exchanges/kraken', 23], ['Binance', 'exchanges/binance'], ['KuCoin', 'exchanges/kucoin'], ['Ethereum', 'blockchains/eth'], ['Bitcoin', 'blockchains/btc']];
    var logos = '<section class="bg-white border-t border-line" aria-label="Supported platforms"><div class="max-w-7xl mx-auto px-5 py-9">' +
      '<p class="text-center text-[13px] text-mute">Connects with the exchanges and blockchains you already use</p>' +
      '<ul class="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-y-6 gap-x-8 items-center">' + LOGOS.map(logo).join('') + '</ul>' +
      '</div></section>';

    function dot(c) { return '<span class="w-1.5 h-1.5 rounded-full shrink-0 ' + c + '"></span>'; }
    function mini(rows) { return '<div class="mt-6 border border-line rounded bg-wash divide-y divide-line text-[12px]">' + rows.join('') + '</div>'; }
    function mrow(l, r) { return '<div class="flex items-center justify-between gap-3 px-3 py-2"><span class="flex items-center gap-2 min-w-0 text-slate-950 truncate">' + l + '</span><span class="shrink-0 text-mute num">' + r + '</span></div>'; }
    function bar(pct) { return '<span class="block h-1 mt-1.5 rounded-full bg-slate-200 overflow-hidden"><span class="block h-full bg-slate-950" style="width:' + pct + '%"></span></span>'; }
    var STEPS = [
      ['Connect accounts', 'Link exchanges by read-only API and wallets by public address. Funds can never be moved.',
        mini([mrow(dot('bg-em') + 'Coinbase', 'Connected'), mrow(dot('bg-em') + 'Kraken', 'Connected'), mrow(dot('bg-slate-400') + 'Ledger wallet', 'Syncing')])],
      ['Resolve open items', 'Missing prices, unclassified activity and transfers between your own wallets, ordered by tax impact.',
        mini([mrow('Missing price · ETH', '$1,240'), mrow('Unknown transfer', '$860'), mrow('Unclassified contract call', '$312')])],
      ['Reconcile to Form 1099-DA', 'Each sale your broker reported to the IRS is matched to your records, and every difference is explained.',
        mini(['<div class="px-3 py-2"><div class="flex justify-between"><span class="text-slate-950">Coinbase 1099-DA</span><span class="text-mute num">42 of 42</span></div>' + bar(100) + '</div>',
          '<div class="px-3 py-2"><div class="flex justify-between"><span class="text-slate-950">Kraken 1099-DA</span><span class="text-mute num">17 of 18</span></div>' + bar(94) + '</div>'])],
      ['File or hand off', 'Download Form 8949 and Schedule D, or share a complete package with your accountant.',
        mini([mrow(CF.icon('download', 'w-3.5 h-3.5 text-mute') + 'Form 8949', 'PDF'), mrow(CF.icon('download', 'w-3.5 h-3.5 text-mute') + 'Schedule D', 'PDF'), mrow(CF.icon('download', 'w-3.5 h-3.5 text-mute') + 'CPA package', 'ZIP')])]
    ];
    var how = section(heading('How it works', 'Four steps for each tax year. Your accountant can be invited at any stage.', S('Explore the product', '#/product')) +
      '<ol class="list-none grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-line border border-line rounded overflow-hidden">' + STEPS.map(function (s, i) {
        return '<li class="bg-white p-6 flex flex-col"><div class="flex items-center gap-3"><span class="w-7 h-7 rounded-full border border-slate-950 text-slate-950 text-[13px] font-semibold flex items-center justify-center num">' + (i + 1) + '</span><span class="flex-1 h-px bg-line"></span></div>' +
          '<h3 class="mt-5 text-[17px] font-semibold text-slate-950">' + s[0] + '</h3><p class="mt-2 text-[14px] text-mute leading-relaxed flex-1">' + s[1] + '</p>' + s[2] + '</li>';
      }).join('') + '</ol>');

    var trust = section('<div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6"><div class="max-w-2xl"><h2 class="font-head text-[24px] sm:text-[28px] leading-tight font-semibold text-slate-950 tracking-tight">Security and data protection</h2>' +
      '<p class="mt-2 text-[16px] text-mute leading-relaxed">We never request private keys. All connections are read-only, data is encrypted in transit and at rest, and every change is recorded in an audit trail.</p></div>' +
      S('Security overview', '#/security') + '</div>', { wash: true, pad: 'py-12 sm:py-14' });

    return hero + logos + shot + how + trust +
      ctaBand('Prepare your crypto taxes with confidence.', 'Start free, or speak with our team about accountant and business plans. CoinFetchr provides tax reports, not tax advice.');
  }, opts('Crypto tax reporting that reconciles to your 1099-DA'));

  CF.route('/product', function () {
    var parts = [
      ['Overview', 'A filing checklist, not a dashboard.', 'Four steps for the selected tax year: connect every account, resolve review items, confirm your cost basis method, then download and file. Totals stay labelled as an estimate until the first two steps are done.', ['Switch tax years from the top bar', 'Progress and open items at a glance', 'CPA package one click away'], vOverview],
      ['Review', 'Every problem in one queue.', 'Missing prices, uncategorized smart-contract calls, unmatched withdrawals and deposits with no basis, sync failures and 1099-DA lines we could not find — sorted by the dollars they affect.', ['Fix in place without leaving the queue', 'Suggested matches for your own transfers', 'Bulk actions for repeated patterns'], vReview],
      ['Transactions', 'One ledger across every account.', 'All exchanges, wallets and imports in a single table with saved filters. Open any row in a side panel to see the lots it used, its holding period and the gain it produced.', ['Lot-level detail for every sale', 'Recategorize with an audit trail', 'Search with Ctrl K from anywhere'], vLedger],
      ['Accounts', 'Connections you can trust.', 'Read-only API keys for exchanges, public addresses for wallets, and CSV for everything else. Each account shows its sync health and whether the broker issues a 1099-DA.', ['Coinbase, Kraken, Binance, KuCoin by API', '16 blockchains by address', 'Automatic retries with clear errors'], vAccounts],
      ['Reports', 'Forms by checkbox, reconciled to your broker.', 'Form 8949 grouped into boxes G–L, Schedule D totals, ordinary income, 1099-DA reconciliation and a dated lot identification record — with filed years locked and later changes shown as differences.', ['Standing orders for lot identification, dated and never backdated', 'Filing lock with amendment differences', 'CPA package for your preparer'], vMethods],
      ['Planning', 'Kept apart from filing.', 'Unrealized gains and losses at today\'s prices, lots about to turn long-term, and what-if comparisons — so planning never changes a filed number by accident.', ['Losses available to harvest', 'Days until each lot is long-term', 'What-if by method, never auto-applied'], vPlanning]
    ];
    var html = pageHero('The product', 'Six areas, one tax year at a time. Everything below is rendered from the live demo workspace.', '<div class="mt-8 flex flex-col sm:flex-row gap-3">' + P(startLabel(), startHref()) + S('Talk to sales', '#/contact-us') + '</div>') +
      parts.map(function (p, i) {
        return section('<div class="grid lg:grid-cols-[1fr_1.7fr] gap-10 items-start"><div><p class="text-[14px] font-medium text-mute">' + p[0] + '</p><h2 class="mt-2 font-head text-[26px] sm:text-[30px] leading-tight font-semibold text-slate-950 tracking-tight">' + p[1] + '</h2><p class="mt-3 text-[16px] text-mute leading-relaxed">' + p[2] + '</p><div class="mt-6">' + ticks(p[3]) + '</div></div>' + p[4]() + '</div>', { wash: i % 2 === 1 });
      }).join('') + ctaBand('See it with your own accounts.', 'Connect read-only, review what we found, and decide before you pay.');
    return html;
  }, opts('Product'));

  var SOL = {
    individuals: {
      title: 'For individuals', h1: 'File your own crypto taxes with confidence.',
      sub: 'You traded on a couple of exchanges, moved coins to a hardware wallet and earned some staking rewards. Your broker sent a 1099-DA. CoinFetchr turns that into a return you can stand behind.',
      problem: ['Your exchange only sees part of the picture. It does not know what you paid for coins you moved in, and its figures still need checking against your own records.', 'Since January 1, 2025, cost basis must be tracked wallet by wallet. Spreadsheets and one big pool no longer hold up.'],
      helps: [['Connect everything', 'Read-only API for exchanges, public addresses for wallets, CSV for the rest.'], ['Clear the review queue', 'We list what needs your input, biggest dollar impact first, with a fix next to each item.'], ['Reconcile to your 1099-DA', 'Every broker line matched or explained before you file.'], ['Download and file', 'Form 8949 by box, Schedule D and income summary, or send the CPA package to your preparer.']],
      features: ['Guided four-step checklist per tax year', 'Wallet-by-wallet cost basis with transfers carried across your own wallets', 'Staking, airdrop and interest income at fair market value', 'Prior years, filing lock and amendment differences'],
      visual: vOverview
    },
    accountants: {
      title: 'For accountants & CPA firms', h1: 'Prepare crypto returns for every client from one login.',
      sub: 'Clients invite you to their workspace. You review what is open, check the 1099-DA reconciliation, and download a package with a lot-level audit trail.',
      problem: ['Crypto clients arrive with exports from five platforms, a 1099-DA that does not match, and no record of transfers between their own wallets.', 'Chasing missing history by email takes longer than preparing the return.'],
      helps: [['Client workspaces', 'Switch between clients from the top bar. Each client controls the access they grant.'], ['Access levels', 'View-only or view-and-export. Editing stays with the client unless they decide otherwise.'], ['Review before sign-off', 'See every open item and its dollar impact before you put your name on a return.'], ['Filing lock', 'Once a year is filed it is locked. Later changes show as amendment differences, not silent edits.']],
      features: ['CPA package per client: 8949, Schedule D, income, audit trail, 1099-DA report', 'Client list with readiness status', 'Activity log of who changed what', 'Premium plan for client workspaces; talk to sales for firm pricing'],
      visual: v8949
    },
    businesses: {
      title: 'For businesses', h1: 'A controlled record of every digital-asset movement.',
      sub: 'Finance and treasury teams need one ledger, clear roles and an audit trail — not a consumer app.',
      problem: ['Digital assets sit across exchanges, custodians and wallets held by different people.', 'Month-end and year-end close need numbers that tie to statements and survive an audit.'],
      helps: [['Role-based access', 'Owners, finance staff and outside accountants each get the access they need.'], ['Audit trail', 'Every category change, price override, transfer match and standing order is logged.'], ['High volume', 'Plans up to 100,000 transactions, with sales support beyond that.'], ['Exports', 'Ledger, lots and reports as CSV or PDF for your accounting system and auditors.']],
      features: ['Wallet-by-wallet cost basis and lot-level detail', 'Reconciliation to broker 1099-DA forms', 'Read-only connections only', 'Contact sales for volumes above 100,000 transactions'],
      visual: vAccounts
    }
  };
  CF.route('/solutions/:slug', function (p) {
    var s = SOL[p.slug];
    if (!s) return notFound();
    return pageHero(s.h1, s.sub, '<div class="mt-8 flex flex-col sm:flex-row gap-3">' + P(startLabel(), startHref()) + S('Talk to sales', '#/contact-us') + '</div>') +
      section('<div class="grid lg:grid-cols-[1fr_2fr] gap-12"><h2 class="font-head text-[26px] font-semibold text-slate-950 tracking-tight">The problem</h2><div class="space-y-4 text-[17px] text-slate-700 leading-relaxed max-w-3xl">' + s.problem.map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div></div>') +
      section(heading('How CoinFetchr helps') + '<ol class="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">' + s.helps.map(function (h, i) { return '<li class="border-t border-slate-950 pt-4"><p class="text-[13px] text-mute num">0' + (i + 1) + '</p><h3 class="mt-1 text-[17px] font-semibold text-slate-950">' + h[0] + '</h3><p class="mt-2 text-[15px] text-mute leading-relaxed">' + h[1] + '</p></li>'; }).join('') + '</ol>', { wash: true }) +
      section('<div class="grid lg:grid-cols-[1fr_1.6fr] gap-12 items-start"><div><h2 class="font-head text-[26px] font-semibold text-slate-950 tracking-tight">What you get</h2><div class="mt-6">' + ticks(s.features) + '</div><p class="mt-8 text-[13px] text-mute">CoinFetchr provides reports, not tax advice.</p></div>' + s.visual() + '</div>') +
      ctaBand(p.slug === 'accountants' ? 'Bring your crypto clients onto one platform.' : p.slug === 'businesses' ? 'Talk to us about your volumes and controls.' : 'Start with your own accounts today.', 'Free for up to 100 transactions. Talk to sales for client workspaces and high-volume plans.');
  }, opts(function (p) { return SOL[p.slug] ? SOL[p.slug].title : 'Not found'; }, { sampleId: 'accountants' }));

  var CARDS = [
    { id: 'FREE', cta: 'Start free', bullets: ['Up to 100 transactions', 'Unlimited accounts', 'Tax summary and ordinary income', 'Email support'] },
    { id: 'BASIC', cta: 'Choose Basic', bullets: ['Up to 500 transactions', 'Form 8949 and Schedule D', 'All cost basis methods', 'Email support'] },
    { id: 'STANDARD', cta: 'Choose Standard', recommended: true, bullets: ['Up to 1,500 transactions', 'Everything in Basic', '1099-DA reconciliation', 'Priority support'] },
    { id: 'PROFESSIONAL', cta: 'Choose Professional', bullets: ['Up to 5,000 transactions', 'Everything in Standard', 'CPA package export', 'Priority support'] },
    { id: 'ADVANCED', cta: 'Choose Advanced', bullets: ['Up to 20,000 transactions', 'Everything in Professional', 'Unlimited accounts', 'Priority support'] },
    { id: 'PREMIUM', cta: 'Choose Premium', bullets: ['Up to 100,000 transactions', 'Everything in Advanced', 'Client workspaces', 'Dedicated support'] }
  ];
  var MATRIX = [
    ['Limits', [
      ['Transactions per year', ['100', '500', '1,500', '5,000', '20,000', '100,000']],
      ['Connected accounts', ['Unlimited', 'Unlimited', 'Unlimited', 'Unlimited', 'Unlimited', 'Unlimited']],
      ['Tax years', ['All', 'All', 'All', 'All', 'All', 'All']]
    ]],
    ['Forms', [
      ['Tax summary and ordinary income', [true, true, true, true, true, true]],
      ['Form 8949 and Schedule D', [false, true, true, true, true, true]],
      ['All cost basis methods and specific ID', [false, true, true, true, true, true]]
    ]],
    ['Reconciliation', [
      ['Review queue', [true, true, true, true, true, true]],
      ['1099-DA reconciliation', [false, false, true, true, true, true]],
      ['Filing lock and changes since filing', [false, true, true, true, true, true]]
    ]],
    ['Collaboration', [
      ['Share access with an accountant', [true, true, true, true, true, true]],
      ['CPA package export', [false, false, false, true, true, true]],
      ['Client workspaces', [false, false, false, false, false, true]]
    ]],
    ['Support', [
      ['Support', ['Email', 'Email', 'Priority', 'Priority', 'Priority', 'Dedicated']]
    ]]
  ];
  function cell(v) { return v === true ? '<span class="inline-flex justify-center">' + TICK + '</span>' : v === false ? '<span class="text-slate-300">—</span>' : '<span class="text-slate-950 whitespace-nowrap">' + v + '</span>'; }
  function planHref(id) { return CF.me() ? '#/checkout/' + id : '#/auth/signup?plan=' + id; }

  CF.route('/pricing', function () {
    var me = CF.me(), current = me ? CF.db.subscription.plan : null;
    function card(c) {
      var p = CF.db.plans.find(function (x) { return x.id === c.id; });
      var isCurrent = p.id === current;
      var btnCls = 'mt-6 inline-flex w-full items-center justify-center whitespace-nowrap text-[14px] font-medium px-3 py-2.5 rounded ';
      var cta = isCurrent ? '<span class="' + btnCls + 'border border-line bg-wash text-mute">Current plan</span>' :
        '<a href="' + planHref(p.id) + '" class="' + btnCls + (c.recommended ? 'bg-slate-950 hover:bg-slate-800 text-white' : 'border border-line bg-white hover:border-slate-400 text-slate-950') + '">' + c.cta + '</a>';
      return '<div class="relative flex flex-col bg-white border ' + (c.recommended ? 'border-slate-950' : 'border-line') + ' rounded p-6">' +
        '<div class="flex items-center justify-between gap-2 h-5"><p class="text-[15px] font-semibold text-slate-950">' + esc(p.name) + '</p>' + (c.recommended ? '<span class="text-[11px] font-medium uppercase tracking-[0.06em] text-mute">Recommended</span>' : isCurrent ? '<span class="text-[11px] font-medium uppercase tracking-[0.06em] text-mute">Your plan</span>' : '') + '</div>' +
        '<p class="mt-1 text-[13px] text-mute">' + esc(p.desc) + '</p>' +
        '<p class="mt-4 num"><span class="font-head text-[32px] font-semibold text-slate-950">$' + p.price + '</span><span class="text-[14px] text-mute"> / year</span></p>' +
        '<p class="mt-1 text-[14px] text-slate-950 font-medium">Up to ' + CF.int(p.limit) + ' transactions</p>' +
        '<ul class="mt-5 pt-5 border-t border-line space-y-2.5 text-[14px] text-slate-700 flex-1">' + c.bullets.slice(1).map(function (b) { return '<li class="flex gap-2.5">' + TICK + '<span>' + esc(b) + '</span></li>'; }).join('') + '</ul>' +
        cta + '</div>';
    }
    var compare = '<details class="group border border-line rounded bg-white"><summary class="cursor-pointer list-none flex items-center justify-between px-5 py-4 text-[15px] font-semibold text-slate-950">Compare all features' + CF.icon('chevron', 'chev w-4 h-4 text-mute transition-transform') + '</summary>' +
      '<div class="overflow-x-auto border-t border-line"><table class="w-full text-[14px] num" style="min-width:860px"><thead><tr class="border-b border-line"><th class="text-left px-5 py-3 font-normal text-mute w-[28%]"></th>' +
      CARDS.map(function (c) { var p = CF.db.plans.find(function (x) { return x.id === c.id; }); return '<th class="text-left px-4 py-3 font-semibold text-slate-950' + (c.recommended ? ' bg-wash' : '') + '">' + esc(p.name) + '</th>'; }).join('') + '</tr></thead>' +
      MATRIX.map(function (g) {
        return '<tbody><tr><td colspan="7" class="px-5 pt-5 pb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-mute">' + g[0] + '</td></tr>' +
          g[1].map(function (r) { return '<tr class="border-t border-line"><td class="px-5 py-3 text-slate-700">' + r[0] + '</td>' + r[1].map(function (v, i) { return '<td class="px-4 py-3' + (CARDS[i].recommended ? ' bg-wash' : '') + '">' + cell(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';
      }).join('') + '</table></div></details>';
    var html = pageHero('Pricing', 'Priced by the number of transactions. Every plan includes unlimited accounts. Prices per year, excluding sales tax.') +
      '<section class="bg-white"><div class="max-w-7xl mx-auto px-5 pb-16">' +
      '<div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">' + CARDS.map(card).join('') + '</div>' +
      '<div class="mt-6 border border-line rounded px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-wash"><div><p class="text-[16px] font-semibold text-slate-950">CPA firms and businesses</p><p class="text-[14px] text-mute">Client workspaces, more than 100,000 transactions and dedicated support.</p></div>' + S('Talk to sales', '#/contact-us') + '</div>' +
      '<div class="mt-10">' + compare + '</div></div></section>' +
      section('<div class="grid lg:grid-cols-[1fr_2fr] gap-12"><div>' + heading('Billing questions', null, null, { mb: 'mb-4' }) + '</div><div class="divide-y divide-line border-y border-line">' + PRICING_FAQ.map(function (q) { return faqItem(q); }).join('') + '</div></div>', { wash: true });
    return html;
  }, opts('Pricing'));

  CF.route('/checkout/:plan', function (params) {
    var p = CF.db.plans.find(function (x) { return x.id === params.plan; });
    if (!CF.me()) { location.hash = '/auth/login?returnUrl=' + encodeURIComponent('/checkout/' + params.plan); return ''; }
    if (!p) return notFound();
    var cur = CF.plan();
    var isFree = p.price === 0;
    var html = '<section class="bg-wash border-b border-line"><div class="max-w-5xl mx-auto px-5 py-12">' +
      '<a href="#/pricing" class="text-[14px] text-mute hover:text-slate-950">Back to pricing</a>' +
      '<h1 class="mt-3 font-head text-[28px] font-semibold text-slate-950 tracking-tight">' + (isFree ? 'Switch to Free' : 'Subscribe to ' + esc(p.name)) + '</h1>' +
      '<p class="mt-1 text-[15px] text-mute">Current plan: ' + esc(cur.name) + '</p>' +
      '<div class="mt-8 grid lg:grid-cols-[1fr_360px] gap-8 items-start">' +
      '<div class="bg-white border border-line rounded">' +
      '<div class="px-6 py-4 border-b border-line"><h2 class="text-[15px] font-semibold text-slate-950">' + (isFree ? 'What changes' : 'Billing details') + '</h2></div>' +
      '<div class="px-6 py-5 space-y-4">' +
      (isFree ? '<p class="text-[14px] text-slate-700">Your current plan stays active until ' + esc(CF.date(CF.db.subscription.renewsAt)) + '. After that you are limited to 100 transactions and the tax summary.</p>' :
        CF.ui.kv([['Billing email', esc(CF.db.subscription.billingEmail)], ['Billing cycle', 'Yearly']]) +
        '<div><p class="text-[13px] font-medium text-slate-950 mb-2">Payment method</p><div class="border border-dashed border-slate-300 rounded bg-wash px-4 py-6 text-center text-[13px] text-mute">The secure Paddle payment form appears here.<br>Payment is processed by Paddle, our merchant of record.</div></div>') +
      '</div></div>' +
      '<aside class="bg-white border border-line rounded"><div class="px-6 py-4 border-b border-line"><h2 class="text-[15px] font-semibold text-slate-950">Order summary</h2></div><div class="px-6 py-4">' +
      '<div data-summary>' + CF.ui.kv([['Plan', esc(p.name)], ['Transactions', 'Up to ' + CF.int(p.limit), true], ['Price', '$' + p.price + ' / year', true], ['Sales tax', isFree ? '—' : 'Calculated by Paddle', true]]) + '</div>' +
      (isFree ? '' : '<div class="mt-4"><p class="text-[13px] font-medium text-slate-950 mb-1.5">Promo code</p><div class="flex gap-2"><input data-promo class="cf-input uppercase" placeholder="e.g. CPA20" style="height:36px">' + CF.ui.btn('Apply', { size: 'sm', data: 'data-applypromo', cls: 'shrink-0 h-9' }) + '</div><p data-promomsg class="mt-1.5 text-[12px] text-mute"></p></div>') +
      '</div><div class="px-6 py-4 border-t border-line bg-wash">' + CF.ui.btn(isFree ? 'Switch to Free' : 'Start subscription', { kind: 'primary', data: 'data-subscribe', cls: 'w-full py-2.5' }) +
      '<p class="mt-3 text-[12px] text-mute">' + (isFree ? 'You can upgrade again at any time.' : 'Prototype: no payment is taken.') + '</p></div></aside>' +
      '</div></div></section>';
    return {
      html: html,
      mount: function (app) {
        var PROMOS = CF.promoTable ? CF.promoTable(p.id) : { CPA20: [20, 'Referred by an accountant'] };
        var ap = app.querySelector('[data-applypromo]');
        if (ap) ap.addEventListener('click', function () {
          var code = app.querySelector('[data-promo]').value.trim().toUpperCase(), msg = app.querySelector('[data-promomsg]'), pr = PROMOS[code];
          if (!pr) { msg.className = 'mt-1.5 text-[12px] text-red-700'; msg.textContent = code ? 'That code is not valid or has expired.' : 'Enter a code.'; return; }
          var off = Math.round(p.price * pr[0]) / 100;
          app.querySelector('[data-summary]').innerHTML = CF.ui.kv([['Plan', esc(p.name)], ['Transactions', 'Up to ' + CF.int(p.limit), true], ['Price', '$' + p.price + ' / year', true], ['Promo ' + code + ' (' + pr[0] + '%)', '−$' + off.toFixed(2), true], ['Due today', '<strong>$' + (p.price - off).toFixed(2) + '</strong> + tax', true], ['Sales tax', 'Calculated by Paddle', true]]);
          msg.className = 'mt-1.5 text-[12px] text-em-dark'; msg.textContent = (pr[1] || pr[0] + '% off') + ' applied.';
          CF.db.subscription.promo = { code: code, pct: pr[0] };
        });
        app.querySelector('[data-subscribe]').addEventListener('click', function () {
          CF.db.subscription.plan = p.id; CF.db.subscription.status = 'ACTIVE'; CF.db.subscription.cancelAtPeriodEnd = false; if (CF.db.subscription.promo && CF.promoUsed) { CF.promoUsed(CF.db.subscription.promo.code); } CF.save();
          if (isFree) { CF.toast('Plan changed to Free'); CF.go('/settings/billing'); return; }
          CF.go('/pricing/success');
        });
      }
    };
  }, opts('Checkout', { sampleId: 'STANDARD' }));

  CF.route('/pricing/success', function () {
    var p = CF.plan();
    return '<section class="bg-wash"><div class="max-w-xl mx-auto px-5 py-20"><div class="bg-white border border-line rounded p-8">' +
      '<p class="text-[14px] font-medium text-em-dark flex items-center gap-2">' + CF.icon('check', 'w-4 h-4') + 'Payment confirmed</p>' +
      '<h1 class="mt-3 font-head text-[26px] font-semibold text-slate-950 tracking-tight">You are on the ' + p.name + ' plan</h1>' +
      '<p class="mt-2 text-mute">Your new limits apply immediately. A receipt from Paddle is on its way to ' + esc(CF.db.subscription.billingEmail) + '.</p>' +
      '<div class="mt-6">' + CF.ui.kv([['Plan', p.name], ['Transactions', 'Up to ' + CF.int(p.limit), true], ['Price', '$' + p.price + ' / year', true], ['Renews', CF.date(CF.db.subscription.renewsAt), true]], { boxed: true }) + '</div>' +
      '<div class="mt-7 flex flex-col sm:flex-row gap-3">' + P('Go to Overview', '#/overview') + S('Billing settings', '#/settings/billing') + '</div></div></div></section>';
  }, opts('Plan activated'));

  CF.route('/security', function () {
    var items = [
      ['Read-only exchange connections', 'We ask for API keys with read permission only. Keys with trading or withdrawal permission are rejected at connection time, and you can revoke a key on the exchange at any moment.'],
      ['No private keys, ever', 'Wallets are added by public address. We never ask for seed phrases or private keys, and we never will. Anyone who asks you for them on our behalf is not us.'],
      ['Encryption in transit and at rest', 'All traffic uses TLS. Data is encrypted at rest, and exchange API secrets are encrypted separately from the rest of your data.'],
      ['Role-based access', 'Each workspace has one owner. Accountants and teammates are invited with view-only or view-and-export access, and the owner can revoke access at any time.'],
      ['Audit trail', 'Changes to categories, prices, transfer matches, standing orders and filing status are recorded with the person and the time.'],
      ['Your data stays yours', 'Export your ledger and reports whenever you like. Ask us to delete your account and data and we will. We do not sell personal data.'],
      ['Responsible disclosure', 'Found a vulnerability? Email support@coinfetchr.com with the subject "Security". We will acknowledge your report and keep you updated while we fix it.']
    ];
    return pageHero('Security', 'CoinFetchr is read-only by design. Here is how we protect your accounts and your data.') +
      section('<dl class="divide-y divide-line border-y border-line">' + items.map(function (r) { return '<div class="grid md:grid-cols-[320px_1fr] gap-2 md:gap-10 py-7"><dt class="text-[18px] font-semibold text-slate-950">' + r[0] + '</dt><dd class="text-[16px] text-slate-700 leading-relaxed max-w-2xl">' + r[1].replace('support@coinfetchr.com', '<a class="text-slate-950 underline underline-offset-4" href="mailto:support@coinfetchr.com">support@coinfetchr.com</a>') + '</dd></div>'; }).join('') + '</dl>', { noBorder: true, pad: 'pb-16' }) +
      ctaBand('Questions from your security team?', 'We are happy to walk through how CoinFetchr handles data for your firm or company.');
  }, opts('Security'));

  var GUIDE = [
    ['what', 'What Form 1099-DA is', '<p>Form 1099-DA is the IRS information return for digital-asset sales and exchanges made through a broker. Custodial platforms that hold assets for you — Coinbase and Kraken, for example — file it with the IRS and send you a copy, usually by mid-February.</p><p>It works like the Form 1099-B you may know from stock brokers: the IRS receives the same numbers you do, and expects your return to account for them.</p><p>Self-custody wallets such as MetaMask or a hardware wallet do not issue a 1099-DA. Sales from those wallets are still taxable and still go on your return — from your own records.</p>'],
    ['years', 'What is reported for 2025 and 2026', '<p>Reporting is being phased in:</p>' +
      '<div class="my-5 border border-line rounded overflow-x-auto"><table class="w-full text-[14px]" style="min-width:520px"><thead class="bg-wash text-[12px] text-mute"><tr><th class="text-left font-medium px-4 py-2.5">Sales made in</th><th class="text-left font-medium px-4 py-2.5">Gross proceeds</th><th class="text-left font-medium px-4 py-2.5">Cost basis</th></tr></thead><tbody class="divide-y divide-line"><tr><td class="px-4 py-3 font-medium text-slate-950">2025</td><td class="px-4 py-3">Reported</td><td class="px-4 py-3">Not required</td></tr><tr><td class="px-4 py-3 font-medium text-slate-950">2026 and later</td><td class="px-4 py-3">Reported</td><td class="px-4 py-3">Reported for covered assets — acquired on or after Jan 1, 2026 in that account</td></tr></tbody></table></div>' +
      '<p>Assets you bought before 2026, or moved into the account from elsewhere, are generally "noncovered": the broker reports proceeds but not your basis. You still need the basis to compute your gain.</p>'],
    ['boxes', 'The new Form 8949 checkboxes', '<p>Form 8949 now has separate checkboxes for digital assets. Each sale goes in the box that matches what your broker reported:</p>' +
      '<div class="my-5 border border-line rounded overflow-x-auto"><table class="w-full text-[14px]" style="min-width:520px"><thead class="bg-wash text-[12px] text-mute"><tr><th class="text-left font-medium px-4 py-2.5">Short-term</th><th class="text-left font-medium px-4 py-2.5">Long-term</th><th class="text-left font-medium px-4 py-2.5">When to use it</th></tr></thead><tbody class="divide-y divide-line">' +
      [['G', 'J', 'Reported on a 1099-DA with cost basis reported to the IRS'], ['H', 'K', 'Reported on a 1099-DA without cost basis'], ['I', 'L', 'Not reported on a 1099-DA (self-custody, foreign platforms, DeFi)']].map(function (r) { return '<tr><td class="px-4 py-3 font-semibold text-slate-950">Box ' + r[0] + '</td><td class="px-4 py-3 font-semibold text-slate-950">Box ' + r[1] + '</td><td class="px-4 py-3">' + r[2] + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<p>Short-term means held one year or less; long-term means more than one year. Totals flow to Schedule D.</p>'],
    ['differ', 'Why your numbers may differ', '<ul class="space-y-3 list-disc pl-5"><li><strong class="text-slate-950">Fees.</strong> Brokers report proceeds net of transaction fees, so Form 8949 normally uses the reported figure with no fee adjustment. Only when a fee is not reflected on the form do you add it in column (g) with code E. Adding code E to proceeds that are already net deducts the fee twice.</li><li><strong class="text-slate-950">Transfers between your own wallets.</strong> A broker does not know what you paid for coins you moved in, so basis is missing. Moving coins between wallets you own is not a sale.</li><li><strong class="text-slate-950">Missing history.</strong> Sub-accounts, closed accounts or an API key with limited scope can leave sales out of your import.</li><li><strong class="text-slate-950">Timing.</strong> Brokers may use UTC; a sale near midnight can land on a different date — or year.</li><li><strong class="text-slate-950">Wallet-by-wallet basis.</strong> Since Jan 1, 2025 basis is tracked per wallet or account (Rev. Proc. 2024-28). Lots from one wallet cannot be used to cover a sale in another.</li></ul>'],
    ['how', 'How CoinFetchr reconciles', '<p>When your broker forms arrive, CoinFetchr matches each 1099-DA line to a sale in your ledger and gives it one of four statuses: <em>matches</em>, <em>explained</em> (for example a fee with code E), <em>small difference</em>, or <em>missing in CoinFetchr</em>. Missing lines go to your review queue with the dollar amount at stake.</p><p>Every sale in your Form 8949 export carries the right checkbox, G through L, and the CPA package includes the reconciliation report so your preparer can see the reasoning.</p>'],
    ['checklist', 'Checklist before you file', '<ol class="space-y-2 list-decimal pl-5"><li>Connect every exchange and wallet you used during the year, including old ones.</li><li>Clear the review queue — especially transfers and deposits with no basis.</li><li>Compare each broker\'s 1099-DA totals with the reconciliation report.</li><li>Confirm your cost basis method for the year before your first sale is reported.</li><li>Report staking, airdrops and interest as ordinary income.</li><li>Download Form 8949 and Schedule D, or send the CPA package to your preparer.</li></ol><p class="mt-6 text-[14px] text-mute">This guide is general information, not tax advice. Rules can change; check with a tax professional for your situation.</p>']
  ];
  CF.route('/resources/1099-da', function () {
    return pageHero('Form 1099-DA: a practical guide', 'What brokers report, how it lands on Form 8949, and how to make your return agree with it.') +
      '<section class="bg-white border-t border-line"><div class="max-w-7xl mx-auto px-5 py-14 grid lg:grid-cols-[240px_1fr] gap-12">' +
      '<nav class="hidden lg:block" aria-label="Contents"><div class="sticky top-24"><p class="text-[13px] font-medium text-mute mb-3">On this page</p><ol class="space-y-1 text-[14px] border-l border-line">' +
      GUIDE.map(function (g) { return '<li><a href="#" data-scroll="g-' + g[0] + '" class="block -ml-px border-l border-transparent hover:border-slate-950 pl-3 py-1 text-slate-600 hover:text-slate-950">' + g[1] + '</a></li>'; }).join('') + '</ol></div></nav>' +
      '<article class="max-w-3xl text-[16px] text-slate-700 leading-relaxed">' + GUIDE.map(function (g, i) {
        return '<section id="g-' + g[0] + '" class="scroll-mt-24 ' + (i ? 'mt-12 pt-10 border-t border-line' : '') + ' space-y-4"><h2 class="font-head text-[24px] font-semibold text-slate-950 tracking-tight">' + g[1] + '</h2>' + g[2] + '</section>';
      }).join('') + '</article></div></section>' +
      ctaBand('Reconcile your 1099-DA in minutes.', 'Connect your broker read-only and see every line matched or explained.');
  }, opts('Form 1099-DA guide'));

  var CHAIN_LOGOS = { Ethereum: 'eth', Bitcoin: 'btc', Polygon: 'polygon', Arbitrum: 'arbitrum', Optimism: 'optimism', Base: 'base', Avalanche: 'avalanche', Scroll: 'scroll', Sui: 'sui', Tezos: 'tezos', 'Internet Computer': 'icp', LUKSO: 'lukso', Fuse: 'fuse', PulseChain: 'pulsechain', Zora: 'zora' };
  var SQUARE_MARKS = { COINBASE: ['C', '#0052FF'], KRAKEN: ['K', '#5741D9'], Base: ['', '#0052FF'] };
  var WIDE_LOGOS = { 'exchanges/coinbase': 'exchanges/coinbase-wordmark', 'exchanges/kraken': 'exchanges/kraken', 'blockchains/base': 'blockchains/base', 'blockchains/fuse': 'blockchains/fuse', 'blockchains/scroll': 'blockchains/scroll' };
  var INT_KINDS = [['all', 'All'], ['Exchange', 'Exchanges'], ['Blockchain', 'Blockchains'], ['File', 'File import']];
  var INT_GROUPS = { Exchange: ['Exchanges', 'Connected with a read-only API key.'], Blockchain: ['Blockchains', 'Added by public address. No private keys, ever.'], File: ['File import', 'For any platform without a direct connection.'] };

  function integrationList() {
    return CF.db.exchanges.map(function (e) { return { id: e.id, name: e.name, kind: 'Exchange', how: 'Read-only API', broker: e.broker1099, fields: e.fields, logo: 'exchanges/' + e.id.toLowerCase() }; })
      .concat(CF.db.blockchains.map(function (b) { return { id: b, name: b, kind: 'Blockchain', how: 'Public address', fields: ['Public address'], logo: CHAIN_LOGOS[b] ? 'blockchains/' + CHAIN_LOGOS[b] : null }; }))
      .concat([{ id: 'csv', name: 'CSV import', kind: 'File', how: 'Any platform', fields: ['CSV export from the platform'] }]);
  }
  function intLogo(i, size, square) {
    var box = 'shrink-0 rounded border border-line flex items-center justify-center overflow-hidden';
    var dim = 'width:' + size + 'px;height:' + size + 'px;';
    var wide = WIDE_LOGOS[i.logo];
    var mark = SQUARE_MARKS[i.id];
    if (mark && square) return '<span class="' + box + '" style="' + dim + 'background:#fff"><span class="flex items-center justify-center rounded font-bold text-white" style="width:' + Math.round(size * 0.62) + 'px;height:' + Math.round(size * 0.62) + 'px;background:' + mark[1] + ';font-size:' + Math.round(size * 0.36) + 'px">' + mark[0] + '</span></span>';
    if (wide && square) return '<span class="' + box + '" style="' + dim + 'background:#fff"><img src="assets/integrations/' + wide + '.svg" alt="" style="width:' + Math.round(size * 0.55) + 'px;height:' + Math.round(size * 0.55) + 'px;object-fit:cover;object-position:left center"></span>';
    if (wide) return '<span class="' + box + '" style="height:' + size + 'px;padding:0 ' + Math.round(size * 0.25) + 'px;background:#fff"><img src="assets/integrations/' + wide + '.svg" alt="" style="height:' + Math.round(size * 0.36) + 'px;width:auto;max-width:' + size * 3 + 'px"></span>';
    if (i.logo) return '<span class="' + box + '" style="' + dim + 'background:#fff"><img src="assets/integrations/' + i.logo + '.svg" alt="" style="width:' + Math.round(size * 0.6) + 'px;height:' + Math.round(size * 0.6) + 'px" class="object-contain"></span>';
    if (i.kind === 'File') return '<span class="' + box + ' bg-wash text-slate-700" style="' + dim + '"><svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linejoin="round" d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path stroke-linejoin="round" d="M14 3v5h5M9 13h6M9 17h6"/></svg></span>';
    return '<span class="' + box + ' bg-wash text-slate-700 font-semibold text-[13px]" style="' + dim + '">' + esc(i.name.slice(0, 2).toUpperCase()) + '</span>';
  }
  function intTags(i) {
    return '<span class="inline-flex items-center rounded border border-line px-1.5 py-0.5 text-[12px] text-slate-600">' + i.how + '</span>' +
      (i.broker ? '<span class="inline-flex items-center rounded bg-em-50 text-em-dark px-1.5 py-0.5 text-[12px] font-medium">Issues 1099-DA</span>' : '');
  }
  function fieldList(fields) {
    var f = fields.map(function (x) { return /^[A-Z][a-z]/.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x; });
    return f.length > 1 ? f.slice(0, -1).join(', ') + ' and ' + f[f.length - 1] : f[0];
  }
  function intSteps(i) {
    if (i.kind === 'Exchange') return ['On ' + esc(i.name) + ', create an API key with read permission only.', 'In CoinFetchr, open Accounts, choose Add account and pick ' + esc(i.name) + '.', 'Paste the ' + fieldList(i.fields) + '. Keys with trading or withdrawal permission are rejected.'];
    if (i.kind === 'Blockchain') return ['Copy the public address of your ' + esc(i.name) + ' wallet.', 'In CoinFetchr, open Accounts, choose Add account, then Wallet, and pick ' + esc(i.name) + '.', 'Paste the address. We never ask for private keys or seed phrases.'];
    return ['Export a CSV of your transaction history from the platform.', 'In CoinFetchr, open Accounts, choose Add account, then CSV import.', 'Map the columns, check the preview, then import.'];
  }
  function intDrawer(i) {
    var rows = [['Type', INT_GROUPS[i.kind][0].replace(/s$/, '')], ['Connection', i.how], ['Tax forms', i.broker ? 'Issues Form 1099-DA, reconciled automatically' : 'No broker form. Gains come from your own history'], ['You will need', i.fields.join(', ')]];
    CF.drawer({
      eyebrow: INT_GROUPS[i.kind][0],
      title: '<span class="flex items-center gap-3">' + intLogo(i, 36) + esc(i.name) + '</span>',
      body: '<dl class="border border-line rounded divide-y divide-line">' + rows.map(function (r) { return '<div class="grid grid-cols-[130px_1fr] gap-4 px-4 py-3"><dt class="text-mute">' + r[0] + '</dt><dd class="text-slate-950">' + r[1] + '</dd></div>'; }).join('') + '</dl>' +
        '<h3 class="mt-7 text-[14px] font-semibold text-slate-950">How to connect</h3><ol class="mt-3 space-y-3">' + intSteps(i).map(function (s, n) { return '<li class="flex gap-3"><span class="w-6 h-6 shrink-0 rounded-full border border-line flex items-center justify-center text-[12px] font-semibold text-slate-700 num">' + (n + 1) + '</span><span class="pt-0.5 text-slate-700 leading-relaxed">' + s + '</span></li>'; }).join('') + '</ol>' +
        '<div class="mt-7 rounded border border-line bg-wash px-4 py-3 text-[13px] text-slate-700 leading-relaxed">CoinFetchr is read-only by design. <a href="#/security" data-close class="text-slate-950 font-medium underline underline-offset-2">How we protect your data</a></div>',
      footer: CF.ui.btn('Close', { data: 'data-close' }) + P(startLabel(), startHref(), { data: 'data-close' })
    });
  }

  CF.route('/integrations', function () {
    var list = integrationList();
    var count = function (k) { return list.filter(function (i) { return k === 'all' || i.kind === k; }).length; };
    var brokers = list.filter(function (i) { return i.broker; }).length;
    var facts = [[count('Exchange'), 'Exchanges', 'Read-only API'], [count('Blockchain'), 'Blockchains', 'By public address'], ['Any', 'Other platform', 'By CSV import'], [brokers, 'Brokers', 'Reconciled to Form 1099-DA']];
    var trust = [['Read-only keys', 'Keys with trading or withdrawal permission are rejected.'], ['No private keys', 'Wallets are added by public address only.'], ['Encrypted secrets', 'API secrets are encrypted separately from your data.']];

    var hero = '<section class="bg-white"><div class="max-w-7xl mx-auto px-5 pt-8 pb-12 sm:pt-10 sm:pb-14 grid lg:grid-cols-[1fr_440px] gap-10 lg:gap-16 items-end">' +
      '<div><p class="text-[13px] font-semibold uppercase tracking-[.08em] text-em-dark">Integrations</p>' +
      '<h1 class="mt-3 font-head text-[36px] sm:text-[48px] leading-[1.06] font-semibold text-slate-950 tracking-tight">Every exchange and wallet, in one ledger.</h1>' +
      '<p class="mt-5 text-[18px] text-mute leading-relaxed max-w-2xl">Exchanges by read-only API, ' + count('Blockchain') + ' blockchains by public address, and CSV import for everything else.</p>' +
      '<div class="mt-8 flex flex-col sm:flex-row gap-3">' + P(startLabel(), startHref()) + S('Talk to sales', '#/contact-us') + '</div></div>' +
      '<dl class="grid grid-cols-2 border border-line rounded bg-white">' + facts.map(function (f, n) {
        return '<div class="p-5 ' + (n % 2 ? 'border-l border-line ' : '') + (n > 1 ? 'border-t border-line' : '') + '"><dt class="text-[13px] text-mute">' + f[1] + '</dt><dd class="mt-1 font-head text-[28px] font-semibold text-slate-950 num leading-none">' + f[0] + '</dd><dd class="mt-2 text-[13px] text-slate-600">' + f[2] + '</dd></div>';
      }).join('') + '</dl></div>' +
      '<div class="max-w-7xl mx-auto px-5"><ul class="grid md:grid-cols-3 border-t border-line">' + trust.map(function (t, n) {
        return '<li class="flex gap-3 py-5 ' + (n ? 'md:pl-6 md:border-l border-line ' : '') + (n < 2 ? 'md:pr-6' : '') + '">' + TICK + '<span><span class="block text-[14px] font-semibold text-slate-950">' + t[0] + '</span><span class="block mt-0.5 text-[14px] text-mute">' + t[1] + '</span></span></li>';
      }).join('') + '</ul></div></section>';

    var catalog = '<section id="int-catalog" class="bg-white border-t border-line scroll-mt-16"><div class="max-w-7xl mx-auto px-5 py-12 sm:py-14">' +
      '<div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5"><div><h2 class="text-[20px] font-semibold text-slate-950 tracking-tight">Supported platforms</h2><p class="mt-1 text-[14px] text-mute">Select a platform to see what you need and how to connect it.</p></div>' +
      '<div class="relative md:w-72"><svg class="w-4 h-4 text-mute absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path stroke-linecap="round" d="m20 20-3.5-3.5"/></svg>' +
      '<input id="int-search" type="search" class="cf-input" style="padding-left:2.25rem" placeholder="Search ' + list.length + ' platforms" aria-label="Search platforms"></div></div>' +
      '<div class="border border-line rounded-md overflow-hidden">' +
      '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 border-b border-line bg-wash"><div id="int-tabs" class="flex gap-5 overflow-x-auto -mb-px" role="tablist" aria-label="Category">' + INT_KINDS.map(function (t, n) {
        return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (n === 0) + '" class="shrink-0 py-3 border-b-2 border-transparent text-[13px] font-medium text-mute hover:text-slate-950 aria-selected:border-slate-950 aria-selected:text-slate-950">' + t[1] + ' <span class="ml-1 text-mute font-normal num">' + count(t[0]) + '</span></button>';
      }).join('') + '</div>' +
      '<label class="flex items-center gap-2 pb-3 sm:pb-0 text-[13px] text-slate-700 cursor-pointer select-none"><input id="int-broker" type="checkbox" class="accent-[rgb(var(--c-slate-950))]">Issues Form 1099-DA only</label></div>' +
      '<table class="w-full text-[14px]"><thead class="text-[12px] text-mute border-b border-line"><tr>' +
      '<th class="text-left font-medium px-4 py-2.5">Platform</th><th class="hidden md:table-cell text-left font-medium px-4 py-2.5 w-[220px]">Connection</th><th class="hidden sm:table-cell text-left font-medium px-4 py-2.5 w-[200px]">Broker tax form</th><th class="text-left font-medium px-4 py-2.5 w-[120px]">Status</th><th class="w-10"><span class="sr-only">Open</span></th></tr></thead>' +
      '<tbody id="int-list"></tbody></table>' +
      '<div id="int-foot" class="px-4 py-2.5 border-t border-line bg-wash text-[12px] text-mute"></div></div></div></section>';

    var methods = section(heading('Three ways to connect', 'Pick the method that fits each account. They can be mixed in one workspace.', null, { mb: 'mb-8' }) +
      '<div class="border border-line rounded overflow-x-auto bg-white"><table class="w-full text-[14px]" style="min-width:720px"><thead class="bg-wash text-[12px] text-mute"><tr>' +
      ['Method', 'Best for', 'What you provide', 'What CoinFetchr can access'].map(function (h) { return '<th class="text-left font-medium px-5 py-3">' + h + '</th>'; }).join('') + '</tr></thead><tbody class="divide-y divide-line">' +
      [['Read-only API', 'Exchanges', 'An API key with read permission', 'Your history only. Keys cannot trade or withdraw'], ['Public address', 'Self-custody wallets', 'A public address and its blockchain', 'Public on-chain data only'], ['CSV import', 'Any other platform', 'A CSV export of your history', 'Only the file you upload']].map(function (r) {
        return '<tr>' + r.map(function (c, n) { return '<td class="px-5 py-4 ' + (n ? 'text-slate-700' : 'font-semibold text-slate-950') + '">' + c + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-5 rounded border border-line bg-wash px-6 py-5"><div><p class="text-[16px] font-semibold text-slate-950">Don\'t see your platform?</p><p class="mt-1 text-[14px] text-mute">Import it by CSV today, and tell us which integration to build next.</p></div>' +
      '<div class="flex gap-3 shrink-0">' + S('Request an integration', '#/contact-us') + '</div></div>');

    return {
      html: hero + catalog + methods + ctaBand('Bring every account into one return.', 'Connect read-only in minutes and see every sale, transfer and income event in one place.'),
      mount: function (app) {
        var tab = 'all';
        var CHEVRON = '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6"/></svg>';
        function row(i) {
          return '<tr data-int="' + esc(i.id) + '" tabindex="0" class="group cursor-pointer hover:bg-wash focus:bg-wash focus:outline-none">' +
            '<td class="px-4 py-3"><span class="flex items-center gap-3">' + intLogo(i, 32, true) + '<span class="min-w-0"><span class="block font-medium text-slate-950">' + esc(i.name) + '</span><span class="md:hidden block text-[12px] text-mute">' + i.how + '</span></span></span></td>' +
            '<td class="hidden md:table-cell px-4 py-3 text-slate-700">' + i.how + '</td>' +
            '<td class="hidden sm:table-cell px-4 py-3">' + (i.broker ? '<span class="text-slate-950">Form 1099-DA</span>' : '<span class="text-mute">—</span>') + '</td>' +
            '<td class="px-4 py-3"><span class="inline-flex items-center gap-1.5 text-slate-700"><span class="w-1.5 h-1.5 rounded-full bg-em"></span>Available</span></td>' +
            '<td class="pr-4 py-3 text-slate-300 group-hover:text-slate-700">' + CHEVRON + '</td></tr>';
        }
        function draw() {
          var q = app.querySelector('#int-search').value.trim().toLowerCase();
          var brokerOnly = app.querySelector('#int-broker').checked;
          var items = list.filter(function (i) { return (tab === 'all' || i.kind === tab) && (!brokerOnly || i.broker) && (!q || i.name.toLowerCase().indexOf(q) !== -1); });
          app.querySelector('#int-list').innerHTML = items.length ? ['Exchange', 'Blockchain', 'File'].map(function (k) {
            var group = items.filter(function (i) { return i.kind === k; });
            if (!group.length) return '';
            return '<tr class="bg-wash border-y border-line"><th colspan="5" scope="colgroup" class="text-left px-4 py-2 text-[12px] font-semibold uppercase tracking-[.06em] text-mute">' + INT_GROUPS[k][0] + ' <span class="font-normal normal-case tracking-normal">· ' + INT_GROUPS[k][1] + '</span></th></tr>' +
              group.map(row).join('');
          }).join('') : '<tr><td colspan="5" class="px-4 py-12 text-center"><p class="font-medium text-slate-950">No platforms match</p><p class="mt-1 text-mute">You can still import any platform by CSV.</p><button type="button" data-int-reset class="mt-4 text-[13px] font-medium text-slate-950 underline underline-offset-2">Clear filters</button></td></tr>';
          app.querySelector('#int-foot').textContent = 'Showing ' + items.length + ' of ' + list.length + ' platforms';
        }
        function setTab(t) { tab = t; app.querySelectorAll('#int-tabs [data-tab]').forEach(function (x) { x.setAttribute('aria-selected', x.dataset.tab === t); }); }
        function open(el) { var r = el.closest('[data-int]'); if (r) intDrawer(list.filter(function (i) { return i.id === r.dataset.int; })[0]); }
        app.querySelectorAll('#int-tabs [data-tab]').forEach(function (b) { b.addEventListener('click', function () { setTab(b.dataset.tab); draw(); }); });
        app.querySelector('#int-broker').addEventListener('change', draw);
        app.querySelector('#int-search').addEventListener('input', draw);
        var body = app.querySelector('#int-list');
        body.addEventListener('click', function (e) {
          if (e.target.closest('[data-int-reset]')) { setTab('all'); app.querySelector('#int-broker').checked = false; app.querySelector('#int-search').value = ''; draw(); return; }
          open(e.target);
        });
        body.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e.target); } });
        draw();
      }
    };
  }, opts('Integrations'));

  var FAQ_GROUPS = [
    { id: 'general', title: 'General', items: [
      ['What is CoinFetchr?', ['CoinFetchr imports your crypto transactions from exchanges and wallets, calculates gains, losses and income, reconciles to your broker\'s Form 1099-DA, and produces the forms you file.']],
      ['Do I need to install anything?', ['No. CoinFetchr runs in your browser. Connect exchanges with read-only API keys, add wallets by public address, or upload CSV files.']],
      ['Can I use CoinFetchr for previous tax years?', ['Yes. Import your full history and generate reports for any year. Years you mark as filed are locked, and later changes are shown as amendment differences.']]
    ] },
    { id: 'taxes', title: 'Crypto taxes', items: [HOME_FAQ[0], HOME_FAQ[1], HOME_FAQ[2], HOME_FAQ[3],
      ['What tax forms do I need for crypto?', ['In the US, sales and exchanges go on Form 8949, with totals on Schedule D. Income from staking, airdrops and interest is ordinary income. CoinFetchr produces all of these.']],
      ['Are transfers between my own wallets taxable?', ['No. Moving crypto between wallets you own is not a sale. CoinFetchr matches those transfers and carries your cost basis with the coins.']],
      ['Which cost basis method should I use?', ['FIFO is the default. You can also use specific identification, for example highest cost first, if you identify the lots at the time of sale. CoinFetchr shows a what-if comparison before you confirm your method for the year; confirm the choice with your tax professional.']]
    ] },
    { id: 'accountants', title: 'Accountants', items: [HOME_FAQ[4],
      ['What is in the CPA package?', ['Form 8949 (PDF and CSV) with box codes, Schedule D summary, ordinary income summary, a lot-level audit trail for every sale and the 1099-DA reconciliation report.']]
    ] },
    { id: 'integrations', title: 'Integrations', items: [
      ['Which exchanges and wallets do you support?', ['Direct read-only API connections for Coinbase, Kraken, Binance and KuCoin, ' + CF.db.blockchains.length + ' blockchains by public address, and CSV import for any other platform.']],
      ['What if my exchange is not supported?', ['Export your history from the exchange as CSV and import it as an account. Columns are mapped and previewed before anything is added to your ledger.']],
      ['How often are accounts synced?', ['Accounts sync when you connect them and automatically afterwards. Failed syncs retry on their own and appear in your review queue if they keep failing.']]
    ] },
    { id: 'security', title: 'Security & data', items: [
      ['Is my data safe with CoinFetchr?', ['Exchange connections are read-only, data is encrypted in transit and at rest, and we never ask for private keys or seed phrases.']],
      ['Who can see my data?', ['Only you, and anyone you explicitly invite. You choose view-only or view-and-export access and can revoke it at any time.']],
      ['Can I delete my account and data?', ['Yes. Settings → Delete account removes your account, accounts and transactions.']]
    ] },
    { id: 'billing', title: 'Plans & billing', items: PRICING_FAQ }
  ];
  CF.route('/faq', function () {
    var total = FAQ_GROUPS.reduce(function (s, g) { return s + g.items.length; }, 0);
    var html = pageHero('Frequently asked questions', 'Crypto taxes, Form 1099-DA, accounts and billing.', '<div class="mt-7 max-w-xl"><input id="faq-search" type="search" class="cf-input" placeholder="Search ' + total + ' questions" aria-label="Search FAQ"></div>') +
      '<section class="bg-white border-t border-line"><div class="max-w-7xl mx-auto px-5 py-14 grid lg:grid-cols-[220px_1fr] gap-12">' +
      '<nav class="hidden lg:block"><div class="sticky top-24 text-[14px]"><p class="text-[13px] font-medium text-mute mb-3">Topics</p><ul class="space-y-1 border-l border-line">' +
      FAQ_GROUPS.map(function (g) { return '<li><a href="#" data-scroll="faq-' + g.id + '" class="flex justify-between -ml-px border-l border-transparent hover:border-slate-950 pl-3 pr-1 py-1 text-slate-600 hover:text-slate-950"><span>' + g.title + '</span><span class="text-mute num">' + g.items.length + '</span></a></li>'; }).join('') +
      '</ul></div></nav><div><div class="space-y-12">' + FAQ_GROUPS.map(function (g) {
        return '<div id="faq-' + g.id + '" data-group class="scroll-mt-24"><h2 class="font-head text-[22px] font-semibold text-slate-950">' + g.title + '</h2><div class="mt-3 divide-y divide-line border-y border-line">' +
          g.items.map(function (q) { return '<div data-q="' + esc((q[0] + ' ' + q[1].join(' ')).toLowerCase()) + '">' + faqItem(q) + '</div>'; }).join('') + '</div></div>';
      }).join('') + '</div><div id="faq-empty" class="hidden">' + CF.ui.empty('No questions match your search', 'Try different words, or ask us directly.', S('Contact us', '#/contact-us')) + '</div>' +
      '<div class="mt-12 border border-line rounded bg-wash px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div><p class="text-[16px] font-semibold text-slate-950">Still have questions?</p><p class="text-[14px] text-mute">We reply within one business day.</p></div>' + P('Contact us', '#/contact-us') + '</div></div></div></section>';
    return {
      html: html,
      mount: function (app) {
        var input = app.querySelector('#faq-search');
        input.addEventListener('input', function () {
          var q = input.value.trim().toLowerCase(), any = false;
          app.querySelectorAll('[data-group]').forEach(function (g) {
            var vis = 0;
            g.querySelectorAll('[data-q]').forEach(function (it) { var hit = !q || it.getAttribute('data-q').indexOf(q) !== -1; it.classList.toggle('hidden', !hit); if (hit) { vis++; if (q) it.querySelector('details').open = true; } });
            g.classList.toggle('hidden', vis === 0); if (vis) any = true;
          });
          app.querySelector('#faq-empty').classList.toggle('hidden', any);
        });
      }
    };
  }, opts('FAQ'));

  CF.route('/about-us', function () {
    return pageHero('About CoinFetchr', 'We build crypto tax software for people who want their numbers to hold up — individuals, their accountants and finance teams.') +
      section('<div class="grid lg:grid-cols-[1fr_2fr] gap-12"><h2 class="font-head text-[26px] font-semibold text-slate-950 tracking-tight">Why we exist</h2><div class="space-y-4 text-[17px] text-slate-700 leading-relaxed max-w-3xl"><p>Crypto activity is spread across exchanges, wallets and chains that do not talk to each other. Broker forms now go to the IRS, but they only show part of the picture.</p><p>CoinFetchr brings that activity into one ledger, tracks cost basis the way the rules now require, and explains every difference — so a return can be prepared, reviewed and defended.</p></div></div>') +
      section('<div class="grid md:grid-cols-3 gap-10">' + [['Accuracy over speed', 'We would rather show an open item than a confident wrong number.'], ['Read-only by design', 'We never ask for private keys and never move funds.'], ['Built with practitioners', 'Our review and reporting flows follow how accountants actually prepare returns.']].map(function (c) { return '<div class="border-t border-slate-950 pt-4"><h3 class="text-[17px] font-semibold text-slate-950">' + c[0] + '</h3><p class="mt-2 text-[15px] text-mute leading-relaxed">' + c[1] + '</p></div>'; }).join('') + '</div>', { wash: true }) +
      section('<div class="flex flex-col md:flex-row md:items-center justify-between gap-6"><div><h2 class="font-head text-[24px] font-semibold text-slate-950">Get in touch</h2><p class="mt-1 text-mute">Questions, partnerships or press: <a href="mailto:support@coinfetchr.com" class="text-slate-950 underline underline-offset-4">support@coinfetchr.com</a></p></div>' + S('Contact us', '#/contact-us') + '</div>');
  }, opts('About'));

  CF.route('/contact-us', function () {
    var me = CF.me();
    var html = pageHero('Talk to sales', 'Tell us about your situation and we will get back to you within one business day. For product support, use the same form and choose "Support".') +
      '<section class="bg-white"><div class="max-w-7xl mx-auto px-5 pb-16 grid lg:grid-cols-[1.5fr_1fr] gap-12 items-start">' +
      '<div class="border border-line rounded p-6 sm:p-8"><form id="contact-form" novalidate class="grid gap-5">' +
      '<div class="grid sm:grid-cols-2 gap-5">' +
      '<div data-f="name">' + CF.field('Full name', CF.input('name', { value: me ? me.firstName + ' ' + me.lastName : '' })) + '<p class="err hidden text-[12px] text-red-700 mt-1"></p></div>' +
      '<div data-f="email">' + CF.field('Work email', CF.input('email', { type: 'email', value: me ? me.email : '' })) + '<p class="err hidden text-[12px] text-red-700 mt-1"></p></div>' +
      '<div data-f="company">' + CF.field('Company or firm', CF.input('company', { placeholder: 'Optional for individuals' })) + '</div>' +
      '<div data-f="role">' + CF.field('Your role', CF.input('role', { placeholder: 'e.g. CPA, controller, investor' })) + '</div>' +
      '<div data-f="useCase">' + CF.field('What do you need CoinFetchr for?', CF.select('useCase', [{ value: '', label: 'Choose one' }, { value: 'individual', label: 'My own taxes (individual)' }, { value: 'firm', label: 'Accounting firm with clients' }, { value: 'business', label: 'Business or fund' }, { value: 'support', label: 'Support with my account' }], '')) + '<p class="err hidden text-[12px] text-red-700 mt-1"></p></div>' +
      '<div data-f="volume">' + CF.field('<span id="vol-label">Transactions per year</span>', CF.select('volume', ['Under 1,500', '1,500 – 20,000', '20,000 – 100,000', 'More than 100,000'], 'Under 1,500')) + '</div></div>' +
      '<div data-f="message"><label class="block"><span class="cf-label">Message</span><textarea name="message" rows="5" class="cf-input" placeholder="Platforms you use, deadlines, questions…"></textarea></label><div class="flex justify-between"><p class="err hidden text-[12px] text-red-700 mt-1"></p><p id="msg-count" class="ml-auto text-[12px] text-mute mt-1 num">0 / 2000</p></div></div>' +
      '<p class="text-[12px] text-mute">We use these details only to reply to you. See our <a href="#/privacy-policy" class="underline">Privacy Policy</a>.</p>' +
      '<div>' + CF.ui.btn('Send message', { kind: 'primary', type: 'submit', id: 'contact-send' }) + '</div></form>' +
      '<div id="contact-done" class="hidden py-6"><p class="text-[14px] font-medium text-em-dark flex items-center gap-2">' + CF.icon('check', 'w-4 h-4') + 'Message sent</p><h2 class="mt-2 font-head text-[22px] font-semibold text-slate-950">Thanks — we will be in touch.</h2><p class="mt-1 text-mute">Expect a reply within one business day.</p><div class="mt-6">' + CF.ui.btn('Send another message', { id: 'contact-again' }) + '</div></div></div>' +
      '<aside class="space-y-8 text-[15px]">' + [['Accounting firms', 'Client workspaces, access levels, a review queue per client and a CPA package for each return. Ask about firm pricing.'], ['Businesses and funds', 'Role-based access, an audit trail and volumes above 100,000 transactions.'], ['Support', 'Existing customers can also write to <a href="mailto:support@coinfetchr.com" class="text-slate-950 underline underline-offset-4">support@coinfetchr.com</a>.']].map(function (c) { return '<div class="border-t border-line pt-4"><h3 class="font-semibold text-slate-950">' + c[0] + '</h3><p class="mt-1.5 text-mute leading-relaxed">' + c[1] + '</p></div>'; }).join('') + '</aside>' +
      '</div></section>';
    return {
      html: html,
      mount: function (app) {
        var form = app.querySelector('#contact-form');
        var msg = form.querySelector('[name=message]');
        msg.addEventListener('input', function () { app.querySelector('#msg-count').textContent = msg.value.length + ' / 2000'; });
        form.querySelector('[name=useCase]').addEventListener('change', function (e) { app.querySelector('#vol-label').textContent = e.target.value === 'firm' ? 'Number of clients' : 'Transactions per year'; var sel = form.querySelector('[name=volume]'); sel.innerHTML = (e.target.value === 'firm' ? ['1 – 10', '11 – 50', '51 – 200', 'More than 200'] : ['Under 1,500', '1,500 – 20,000', '20,000 – 100,000', 'More than 100,000']).map(function (o) { return '<option>' + o + '</option>'; }).join(''); });
        function setErr(f, text) { var box = form.querySelector('[data-f="' + f + '"]'); var e = box.querySelector('.err'); var input = box.querySelector('input,textarea,select'); e.textContent = text || ''; e.classList.toggle('hidden', !text); input.classList.toggle('border-red-400', !!text); }
        function validate() {
          var d = CF.formData(form);
          var name = (d.name || '').trim(), email = (d.email || '').trim(), message = (d.message || '').trim();
          var e1 = !name ? 'Full name is required.' : name.length < 2 ? 'Full name must be at least 2 characters.' : '';
          var e2 = !email ? 'Email is required.' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Please enter a valid email.' : '';
          var e3 = !d.useCase ? 'Choose what you need CoinFetchr for.' : '';
          var e4 = !message ? 'Message is required.' : message.length < 10 ? 'Message must be at least 10 characters.' : message.length > 2000 ? 'Message must be less than 2000 characters.' : '';
          setErr('name', e1); setErr('email', e2); setErr('useCase', e3); setErr('message', e4);
          return !(e1 || e2 || e3 || e4);
        }
        var touched = false;
        form.addEventListener('input', function () { if (touched) validate(); });
        form.addEventListener('change', function () { if (touched) validate(); });
        form.addEventListener('submit', function (ev) {
          ev.preventDefault(); touched = true;
          if (!validate()) return;
          var btn = app.querySelector('#contact-send'); btn.disabled = true; btn.textContent = 'Sending…';
          setTimeout(function () { if (CF.addLead) CF.addLead(CF.formData(form)); form.classList.add('hidden'); app.querySelector('#contact-done').classList.remove('hidden'); CF.toast('Message sent'); }, 700);
        });
        app.querySelector('#contact-again').addEventListener('click', function () { CF.render(); });
      }
    };
  }, opts('Talk to sales'));

  var TERMS = {
    title: 'Terms and Conditions', updated: 'Last updated: August 9, 2025',
    intro: 'Welcome to CoinFetchr. By accessing or using our website and services, you agree to be bound by these Terms and Conditions. Please read them carefully.',
    sections: [
      ['Service Description', 'CoinFetchr is a subscription-based software platform that helps users import cryptocurrency transaction data, calculate taxable gains and losses, and generate tax reports for personal use or submission to tax authorities.'],
      ['Eligibility', 'You must be at least 18 years old or of legal age in your jurisdiction to use our services.'],
      ['User Responsibilities', 'You are responsible for providing accurate information and verifying the output of our software. CoinFetchr does not provide investment, legal, or tax advice.'],
      ['Payment and Subscription', 'Payments for subscriptions are processed securely through our payment partners. Subscriptions automatically renew unless canceled before the renewal date. You agree to provide valid payment information and authorize recurring charges.'],
      ['Refund Policy', 'All sales are final. We do not offer refunds except where required by law. If you believe there is an issue with your subscription or payment, please contact us at support@coinfetchr.com.'],
      ['Intellectual Property', 'All content, software, trademarks, and logos related to CoinFetchr are the property of CoinFetchr and its licensors. You may not reproduce or distribute any part of the service without prior written permission.'],
      ['Limitation of Liability', 'CoinFetchr provides the service "as is" and makes no warranties about its accuracy or reliability. We are not liable for any damages, losses, or errors arising from your use of the service.'],
      ['Indemnification', 'You agree to indemnify and hold harmless CoinFetchr and its affiliates from any claims, damages, or expenses arising from your use of the service or violation of these Terms.'],
      ['Termination', 'We may suspend or terminate your access for violations of these Terms or other policies without prior notice.'],
      ['Changes to Terms', 'We may update these Terms at any time. We will notify you of significant changes via email or on our website. Continued use of the service after changes constitutes acceptance.'],
      ['Governing Law', 'These Terms are governed by the laws of the jurisdiction where CoinFetchr is registered, without regard to conflict of laws principles.'],
      ['Contact Us', 'If you have questions about these Terms, please contact us at support@coinfetchr.com.']
    ]
  };
  var PRIVACY = {
    title: 'Privacy Policy', updated: 'Last updated: August 9, 2025',
    intro: 'Your privacy is important to us. This Privacy Policy explains how CoinFetchr collects, uses, and protects your personal information when you use our services.',
    sections: [
      ['Information We Collect', 'We collect information you provide directly, such as your name, email address, payment details, and cryptocurrency transaction data imported to our platform.'],
      ['How We Use Your Information', 'Your data is used to provide, maintain, and improve our services, process payments, communicate with you, and comply with legal obligations.'],
      ['Data Sharing and Disclosure', 'We do not sell your personal data. We may share information with trusted service providers who help operate our service or as required by law.'],
      ['Data Security', 'We implement reasonable technical and organizational measures to protect your data from unauthorized access, loss, or misuse.'],
      ['Your Rights', 'You may access, correct, or delete your personal information by contacting us at support@coinfetchr.com. You can also manage your communication preferences or unsubscribe from marketing emails.'],
      ['Cookies and Tracking', 'We use cookies and similar technologies to enhance user experience and analyze site usage. You can control cookies through your browser settings.'],
      ['International Users', 'Your data may be processed in countries other than your own. By using our services, you consent to this transfer under applicable data protection laws.'],
      ['Changes to This Policy', 'We may update this Privacy Policy periodically. We will notify you of significant changes by email or via our website. Continued use of the service after updates constitutes acceptance.'],
      ['Contact Us', 'If you have questions about this Privacy Policy, please contact us at support@coinfetchr.com.']
    ]
  };
  function legalPage(doc, key) {
    var link = function (t) { return esc(t).replace(/support@coinfetchr\.com/g, '<a href="mailto:support@coinfetchr.com" class="text-slate-950 underline underline-offset-4">support@coinfetchr.com</a>'); };
    return pageHero(doc.title, doc.updated) +
      '<section class="bg-white border-t border-line"><div class="max-w-7xl mx-auto px-5 py-14 grid lg:grid-cols-[240px_1fr] gap-12">' +
      '<nav class="hidden lg:block" aria-label="Contents"><div class="sticky top-24"><p class="text-[13px] font-medium text-mute mb-3">Contents</p><ol class="space-y-1 text-[14px] border-l border-line">' +
      doc.sections.map(function (s, i) { return '<li><a href="#" data-scroll="' + key + '-' + (i + 1) + '" class="flex gap-2 -ml-px border-l border-transparent hover:border-slate-950 pl-3 py-1 text-slate-600 hover:text-slate-950"><span class="text-mute num w-5">' + (i + 1) + '.</span><span>' + esc(s[0]) + '</span></a></li>'; }).join('') +
      '</ol></div></nav><article class="max-w-3xl"><p class="text-[17px] text-slate-700 leading-relaxed">' + esc(doc.intro) + '</p>' +
      doc.sections.map(function (s, i) { return '<section id="' + key + '-' + (i + 1) + '" class="scroll-mt-24 mt-10 pt-8 border-t border-line"><h2 class="font-head text-[20px] font-semibold text-slate-950"><span class="text-mute num">' + (i + 1) + '.</span> ' + esc(s[0]) + '</h2><p class="mt-3 text-[16px] text-slate-700 leading-relaxed">' + link(s[1]) + '</p></section>'; }).join('') +
      '<p class="mt-12 text-[13px] text-mute">CoinFetchr provides reports, not tax advice.</p></article></div></section>';
  }
  CF.route('/terms-and-conditions', function () { return legalPage(TERMS, 'terms'); }, opts('Terms and Conditions'));
  CF.route('/privacy-policy', function () { return legalPage(PRIVACY, 'privacy'); }, opts('Privacy Policy'));

  function inviteFor(token) {
    if (token === 'expired') return { expired: true, inviter: 'Priya Nair', email: 'priya.nair@example.com', level: 'VIEW_ONLY', expiresAt: '2026-11-01T10:00:00Z' };
    if (token === 'invalid') return null;
    return { expired: false, inviter: 'Priya Nair', email: 'priya.nair@example.com', level: token === 'readonly' ? 'VIEW_ONLY' : 'VIEW_EXPORT', expiresAt: '2026-11-30T10:00:00Z' };
  }
  function acceptInvitation(params) {
    var token = params.token || 'demo-token';
    var inv = inviteFor(token);
    var me = CF.me();
    var wrap = function (inner) { return '<section class="bg-wash"><div class="max-w-lg mx-auto px-5 py-16 sm:py-20">' + inner + '</div></section>'; };
    if (!inv) return wrap('<div class="bg-white border border-line rounded p-8"><h1 class="font-head text-[22px] font-semibold text-slate-950">This invitation link is not valid</h1><p class="mt-2 text-mute">It may have been used already or copied incorrectly. Ask the sender for a new invitation.</p><div class="mt-6">' + S('Go to homepage', '#/') + '</div></div>');
    var levelLabel = inv.level === 'VIEW_EXPORT' ? 'View & export' : 'View only';
    var levelDesc = inv.level === 'VIEW_EXPORT' ? 'You can see their accounts, transactions and reports, and download forms and the CPA package. You cannot change their data.' : 'You can see their accounts, transactions and reports. You cannot download or change anything.';
    var details = '<div class="mt-6">' + CF.ui.kv([['Invited by', '<span class="block font-medium">' + esc(inv.inviter) + '</span><span class="block text-[12px] text-mute">' + esc(inv.email) + '</span>'], ['Access', levelLabel], ['Expires', CF.dateTime(inv.expiresAt)]], { boxed: true }) + '</div><p class="mt-4 text-[14px] text-mute">' + levelDesc + '</p>';
    var actions;
    if (inv.expired) actions = '<div class="mt-6">' + CF.ui.banner('warn', 'This invitation has expired. Ask ' + esc(inv.inviter) + ' to send a new one.') + '</div><div class="mt-6">' + S('Go to homepage', '#/') + '</div>';
    else if (!me) { var ret = encodeURIComponent('/invitations/accept/' + token); actions = '<p class="mt-6 text-[14px] text-slate-700">Sign in or create a free account to accept.</p><div class="mt-4 flex flex-col sm:flex-row gap-3">' + P('Sign in', '#/auth/login?returnUrl=' + ret) + S('Create account', '#/auth/signup?returnUrl=' + ret) + '</div>'; }
    else actions = '<div class="mt-6 flex flex-col sm:flex-row gap-3">' + CF.ui.btn('Accept invitation', { kind: 'primary', id: 'inv-accept' }) + CF.ui.btn('Decline', { id: 'inv-reject' }) + '</div>';
    return {
      html: wrap('<div class="bg-white border border-line rounded p-8"><p class="text-[13px] font-medium text-mute">Shared workspace</p><h1 class="mt-1 font-head text-[24px] font-semibold text-slate-950 tracking-tight">' + esc(inv.inviter) + ' invited you</h1><p class="mt-2 text-mute">Accepting adds their workspace to your workspace switcher.</p>' + details + actions + '</div>' +
        '<p class="mt-6 text-center text-[12px] text-mute">Prototype: try <a class="underline" href="#/invitations/accept/expired">expired</a>, <a class="underline" href="#/invitations/accept/invalid">invalid</a> or <a class="underline" href="#/invitations/accept/readonly">view-only</a>.</p>'),
      mount: function (app) {
        var a = app.querySelector('#inv-accept'), r = app.querySelector('#inv-reject');
        if (a) a.addEventListener('click', function () {
          a.disabled = true; a.textContent = 'Accepting…';
          if (!CF.db.workspaces.some(function (w) { return w.name === inv.inviter; })) { CF.db.workspaces.push({ id: CF.uid('c'), name: inv.inviter, kind: 'Client', access: inv.level, status: 'Shared with you' }); CF.save(); }
          setTimeout(function () { CF.toast('Invitation accepted'); CF.go('/settings/team'); }, 500);
        });
        if (r) r.addEventListener('click', function () { CF.confirm('Decline invitation?', 'You will not get access to ' + esc(inv.inviter) + '\'s workspace. They can invite you again later.', 'Decline', function () { CF.toast('Invitation declined', 'warn'); CF.go('/overview'); }, true); });
      }
    };
  }
  CF.route('/invitations/accept', acceptInvitation, opts('Accept invitation'));
  CF.route('/invitations/accept/:token', acceptInvitation, opts('Accept invitation'));

  function notFound() {
    return '<section class="bg-white"><div class="max-w-xl mx-auto px-5 py-24"><p class="text-[14px] font-medium text-mute num">404</p>' +
      '<h1 class="mt-2 font-head text-[32px] font-semibold text-slate-950 tracking-tight">We could not find that page</h1>' +
      '<p class="mt-3 text-mute">The link may be out of date, or the page has moved.</p>' +
      '<div class="mt-8 flex flex-col sm:flex-row gap-3">' + P('Go to homepage', '#/') + S(CF.me() ? 'Open app' : 'Contact us', CF.me() ? '#/overview' : '#/contact-us') + '</div>' +
      '<p class="mt-8 text-[13px] text-mute">Looking for something specific? <a href="#/sitemap" class="underline">See all screens</a>.</p></div></section>';
  }
  CF.route('*', notFound, opts('Page not found'));
})();
