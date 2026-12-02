(function () {
  var ui = CF.ui;
  var esc = CF.esc;
  var ENGINE = '3.5.0';
  function U() {
    if (!CF.db.ux) {
      CF.db.ux = {
        setupDone: false, setupAnswers: {}, setupSnoozed: false,
        engineNotice: { version: ENGINE, year: 2026, delta: -42.1, dismissed: false },
        dismissedTips: [], seenNews: null, feedback: [],
        signinAlerts: true,
        newDevices: [{ id: 'nd1', at: new Date(Date.now() - 3 * 86400000).toISOString(), device: 'Firefox on macOS', where: 'Paris, France', ip: '198.51.100.77', status: 'UNCONFIRMED' }]
      };
      CF.save();
    }
    return CF.db.ux;
  }
  CF.ux = U;
  function plural(n, w) { return CF.int(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function block(title, meta, action, inner) { return '<section class="bg-white border border-line rounded overflow-hidden"><div class="flex items-center justify-between gap-3 px-4 h-12 border-b border-line"><div class="flex items-baseline gap-2 min-w-0"><h2 class="text-[14px] font-semibold text-slate-950 whitespace-nowrap">' + title + '</h2>' + (meta ? '<span class="text-[12px] text-mute truncate">' + meta + '</span>' : '') + '</div>' + (action || '') + '</div>' + inner + '</section>'; }
  function money0(v) { return CF.money(v, { whole: true }); }
  function signed(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + CF.money(Math.abs(v)); }
  function accName(id) { var a = CF.db.accounts.find(function (x) { return x.id === id; }); return a ? a.name : 'Unknown account'; }
  function married() { var fs = (CF.db.taxProfile || {}).filingStatus; return fs === 'MFJ' || fs === 'MFS'; }
  var OWNER = { YOU: 'You', SPOUSE: 'Spouse', JOINT: 'Joint' };
  function ownerOf(a) { return a.owner || 'YOU'; }

  /* ---------- account owner + tax treatment ---------- */
  CF.accBadge = function (a) {
    var out = '';
    if (a.taxExcluded) out += ' · <span class="text-amber-800">Retirement account, not taxed</span>';
    else if (married() && ownerOf(a) !== 'YOU') out += ' · ' + OWNER[ownerOf(a)];
    return out;
  };
  CF.accountTaxFields = function (a) {
    return '<div class="py-3 border-t border-line mt-3">' +
      (married() ? '<span class="block text-[13px] font-medium text-slate-950 mb-1.5">Whose account is this?</span><div class="flex flex-wrap gap-2 mb-1">' + Object.keys(OWNER).map(function (k) { return '<label class="inline-flex items-center gap-2 h-9 px-3 rounded border border-line text-[13px] cursor-pointer has-[:checked]:border-slate-900 has-[:checked]:bg-wash"><input type="radio" name="owner" value="' + k + '" class="accent-slate-900"' + (ownerOf(a) === k ? ' checked' : '') + '>' + (k === 'YOU' ? 'Mine' : k === 'SPOUSE' ? 'My spouse’s' : 'Joint') + '</label>'; }).join('') + '</div><p class="text-[12px] text-mute mb-3">Married filing separately? Each of you reports only your own accounts and half of joint ones.</p>' : '') +
      '<span class="block text-[13px] font-medium text-slate-950 mb-1.5">Tax treatment</span><label class="flex items-start gap-2 text-[13px] cursor-pointer"><input type="checkbox" name="taxExcluded" class="mt-0.5 accent-slate-900"' + (a.taxExcluded ? ' checked' : '') + '><span><span class="text-slate-950">This is a retirement account (IRA, 401k)</span><span class="block text-[12px] text-mute">Trades inside it are not taxed, so they stay out of your forms and estimate. Holdings still show here.</span></span></label></div>';
  };
  CF.accountTaxSave = function (a, form) {
    var changed = [];
    var o = form.querySelector('input[name="owner"]:checked');
    if (o && o.value !== ownerOf(a)) { a.owner = o.value; changed.push('owner'); }
    var ex = form.querySelector('input[name="taxExcluded"]');
    if (ex && !!ex.checked !== !!a.taxExcluded) { a.taxExcluded = ex.checked; changed.push('treatment'); CF.db.activity.unshift({ at: new Date().toISOString(), who: CF.me().firstName + ' ' + CF.me().lastName, what: (ex.checked ? 'Marked ' : 'Unmarked ') + a.name + ' as a retirement account' }); }
    return changed;
  };
  CF.connectionRows = function (a) {
    var rows = [['Tax treatment', a.taxExcluded ? 'Retirement account · left out of your forms' : 'Taxable']];
    if (married()) rows.push(['Owner', OWNER[ownerOf(a)]]);
    return rows;
  };

  /* ---------- API key health ---------- */
  CF.apiKeyHealth = function (a) {
    if (a.method !== 'API') return '';
    var perms = a.keyPerms || ['READ'], created = a.keyCreatedAt || a.connectedAt;
    var months = Math.floor((Date.parse(CF.NOW) - Date.parse(created)) / (30.4 * 86400000));
    var risky = perms.filter(function (p) { return p !== 'READ'; });
    var LBL = { READ: 'Read', TRADE: 'Trade', WITHDRAW: 'Withdraw' };
    var warn = risky.length ? '<div class="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-900"><p class="font-semibold">This key can ' + risky.map(function (p) { return LBL[p].toLowerCase(); }).join(' and ') + '.</p><p class="mt-1">We only ever read your history. If this key leaks, someone could ' + (risky.indexOf('WITHDRAW') >= 0 ? 'move your coins' : 'place trades on your account') + '. Replace it with a read-only key — it takes about 2 minutes.</p><ol class="mt-2 list-decimal pl-5 space-y-0.5"><li>In ' + esc(a.name) + ', open Settings → API and create a key with only “View” or “Query” access.</li><li>Click Replace key below and paste the new key and secret.</li><li>Delete the old key in ' + esc(a.name) + '.</li></ol><div class="mt-3">' + ui.btn('Replace key', { size: 'sm', kind: 'primary', data: 'data-replacekey' }) + '</div></div>' : '';
    return '<div class="max-w-3xl mt-8"><h3 class="text-[14px] font-semibold text-slate-950 mb-3">API key</h3>' + warn + ui.kv([
      ['Permissions', perms.map(function (p) { return p === 'READ' ? ui.status('Read', 'good') : ui.status(LBL[p], 'bad'); }).join(' ')],
      ['Created', CF.date(created) + ' · ' + (months < 1 ? 'this month' : plural(months, 'month') + ' ago') + (months >= 12 ? ' <span class="text-amber-800">· consider replacing keys older than a year</span>' : '')],
      ['Key', '<span class="font-mono text-[12px]">••••••••' + esc((a.keyLast4 || a.id.toUpperCase() + '7F').slice(-4)) + '</span>']
    ]) + '</div>';
  };
  document.addEventListener('click', function (e) { if (!e.target.closest('[data-replacekey]')) return; var m = location.hash.match(/accounts\/([^?]+)/); var a = m && CF.account(m[1]); if (a && CF.editConnection) CF.editConnection(a); });
  CF.riskyKeys = function () { return CF.db.accounts.filter(function (a) { return a.method === 'API' && (a.keyPerms || []).some(function (p) { return p !== 'READ'; }); }); };

  /* ---------- how we calculated ---------- */
  CF.calcStamp = function () {
    return '<div class="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-mute"><button type="button" data-howcalc class="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-slate-950 underline underline-offset-2 decoration-slate-300">How we calculated these numbers</button><span>Tax engine ' + ENGINE + ' · ' + (CF.tax.methodFor(null, CF.year()) || 'FIFO') + ' · prices from CoinGecko and your exchanges</span></div>' + (CF.fxStampLine ? CF.fxStampLine(CF.year()) : '');
  };
  CF.howCalc = function (year, start) {
    year = year || CF.year();
    var c = CF.tax.compute(year), t = c.totals, est = CF.tax.estimate(t, year), tp = CF.db.taxProfile;
    var byAsset = {};
    c.disposals.forEach(function (d) { var k = d.asset; var o = byAsset[k] || (byAsset[k] = { asset: k, n: 0, proceeds: 0, basis: 0, st: 0, lt: 0 }); o.n++; o.proceeds += d.proceeds; o.basis += d.basis + (d.fee || 0); o[d.term === 'LONG' ? 'lt' : 'st'] += d.gain; });
    var assets = Object.keys(byAsset).map(function (k) { return byAsset[k]; }).sort(function (a, b) { return Math.abs(b.st + b.lt) - Math.abs(a.st + a.lt); });
    var top = c.disposals.slice().sort(function (a, b) { return Math.abs(b.gain) - Math.abs(a.gain); }).slice(0, 5);
    var inc = {}; c.income.forEach(function (i) { var k = CF.label(i.type || 'INCOME'); inc[k] = inc[k] || { n: 0, v: 0 }; inc[k].n++; inc[k].v += i.value || i.usd || 0; });
    var gainsTab = '<p class="text-[13px] text-slate-700">A gain is what you got for a coin minus what you paid for it. We match each sale to the coins you bought first (' + esc(c.method || 'FIFO') + '). Coins held more than a year are long-term and taxed at a lower rate.</p>' +
      '<div class="mt-4 grid grid-cols-3 gap-3 text-center">' + [['Short-term', t.st], ['Long-term', t.lt], ['Net', t.net]].map(function (x) { return '<div class="border border-line rounded py-2"><p class="text-[12px] text-mute">' + x[0] + '</p><p class="text-[15px] font-semibold num ' + (x[1] < 0 ? 'text-red-700' : 'text-slate-950') + '">' + CF.money(x[1]) + '</p></div>'; }).join('') + '</div>' +
      (CF.fxExplainer ? CF.fxExplainer(year) : '') + '<h3 class="mt-6 mb-2 text-[13px] font-semibold text-slate-950">By coin</h3>' + ui.table({ dense: true, rowClick: false, rows: assets, empty: 'No sales in ' + year + '.', columns: [{ label: 'Coin', render: function (a) { return '<span class="font-medium text-slate-950">' + esc(a.asset) + '</span> <span class="text-mute text-[12px]">' + plural(a.n, 'sale') + '</span>'; } }, { label: 'You received', align: 'right', render: function (a) { return money0(a.proceeds); } }, { label: 'You paid, with fees', align: 'right', render: function (a) { return money0(a.basis); } }, { label: 'Gain', align: 'right', render: function (a) { var g = a.st + a.lt; return '<span class="whitespace-nowrap num ' + (g < 0 ? 'text-red-700' : 'text-slate-950') + '">' + CF.money(g) + '</span>'; } }] }) +
      (top.length ? '<h3 class="mt-6 mb-2 text-[13px] font-semibold text-slate-950">Biggest sales</h3><ul class="border border-line rounded divide-y divide-line">' + top.map(function (d) { return '<li><a href="#/transactions/' + d.txId + '" data-close class="flex items-center justify-between gap-3 px-3 py-2 hover:bg-wash"><span class="min-w-0"><span class="block text-[13px] text-slate-950">Sold ' + CF.num(d.qty) + ' ' + esc(d.asset) + ' on ' + CF.date(d.sold) + '</span><span class="block text-[12px] text-mute">' + esc(accName(d.accountId)) + ' · bought ' + (d.acquired === 'VARIOUS' ? 'on several dates' : CF.date(d.acquired)) + ' · ' + (d.term === 'LONG' ? 'long-term' : 'short-term') + '</span></span><span class="shrink-0 whitespace-nowrap text-[13px] num ' + (d.gain < 0 ? 'text-red-700' : 'text-slate-950') + '">' + CF.money(d.gain) + '</span></a></li>'; }).join('') + '</ul>' : '');
    var incKeys = Object.keys(inc);
    var incomeTab = '<p class="text-[13px] text-slate-700">Rewards, staking, airdrops and interest count as income at their dollar value on the day you received them. That value also becomes their cost if you sell them later.</p>' +
      '<div class="mt-4">' + ui.table({ dense: true, rowClick: false, rows: incKeys, empty: 'No income in ' + year + '.', columns: [{ label: 'Type', render: function (k) { return esc(k); } }, { label: 'Events', align: 'right', render: function (k) { return CF.int(inc[k].n); } }, { label: 'Value when received', align: 'right', render: function (k) { return CF.money(inc[k].v); } }], footer: '<tr><td class="px-3 py-2">Total</td><td></td><td class="px-3 py-2 text-right num">' + CF.money(t.income) + '</td></tr>' }) + '</div>';
    var steps = [
      ['Your other income', est.otherIncomeKnown ? money0(est.otherIncome) : 'Not entered', est.otherIncomeKnown ? 'From your tax settings. Only shapes the brackets.' : 'Add it in Tax settings. Until then the estimate assumes no other income.'],
      ['+ Crypto income', money0(t.income), 'Rewards and staking'],
      ['+ Net capital gain', money0(t.net), est.carryover && (est.carryover.st || est.carryover.lt) ? 'After ' + money0(est.carryover.st + est.carryover.lt) + ' of losses carried from earlier years' : 'Short-term at your normal rate, long-term at 0, 15 or 20%'],
      ['Federal income tax on the crypto part', CF.money(est.incomeTax), 'Tax with your crypto minus tax without it, using ' + year + ' brackets and the standard deduction'],
      ['+ Net investment income tax', CF.money(est.niit), est.niit ? '3.8% above the income threshold' : 'You are under the threshold'],
      ['+ Self-employment tax', CF.money(est.se), est.se ? 'On business income' : 'No business income'],
      ['= Estimated federal tax', CF.money(est.federal), ''],
      [esc(tp.state || 'State') + ' tax (about ' + est.stateRate + '%)', CF.money(est.state), 'A rough guide; your state return decides']
    ];
    var estTab = '<p class="text-[13px] text-slate-700">This is the extra tax caused by your crypto, not your whole tax bill. Change the inputs in <a href="#/settings/tax-profile" data-close class="underline underline-offset-2">tax settings</a>.</p><ol class="mt-4 border border-line rounded divide-y divide-line">' + steps.map(function (s, i) { var total = i === 6; return '<li class="flex items-start justify-between gap-4 px-3 py-2.5 ' + (total ? 'bg-wash' : '') + '"><span class="min-w-0"><span class="block text-[13px] ' + (total ? 'font-semibold text-slate-950' : 'text-slate-950') + '">' + s[0] + '</span>' + (s[2] ? '<span class="block text-[12px] text-mute">' + s[2] + '</span>' : '') + '</span><span class="shrink-0 whitespace-nowrap text-[13px] num ' + (total ? 'font-semibold text-slate-950' : 'text-slate-700') + '">' + s[1] + '</span></li>'; }).join('') + '</ol>';
    var tabs = [['gains', 'Capital gains'], ['income', 'Income'], ['estimate', 'Tax estimate']];
    var ownerTab = '';
    if (married()) {
      tabs.push(['owner', 'By owner']);
      var by = { YOU: 0, SPOUSE: 0, JOINT: 0 }; c.disposals.forEach(function (d) { var a = CF.db.accounts.find(function (x) { return x.id === d.accountId; }); by[a ? ownerOf(a) : 'YOU'] += d.gain; });
      ownerTab = '<p class="text-[13px] text-slate-700">Set the owner on each account in Accounts → Edit connection.</p><div class="mt-4">' + ui.kv([['Your accounts', CF.money(by.YOU)], ['Spouse’s accounts', CF.money(by.SPOUSE)], ['Joint accounts', CF.money(by.JOINT)], ['If filing separately, you report', CF.money(by.YOU + by.JOINT / 2)]]) + '</div>';
    }
    var excl = CF.db.accounts.filter(function (a) { return a.taxExcluded; });
    var bodies = { gains: gainsTab, income: incomeTab, estimate: estTab, owner: ownerTab };
    CF.drawer({
      eyebrow: 'Tax year ' + year, title: 'How we calculated these numbers', wide: true,
      subtitle: 'Tax engine ' + ENGINE + ' · ' + plural(c.disposals.length, 'sale') + ' · ' + plural(c.income.length, 'income event') + (excl.length ? ' · ' + excl.map(function (a) { return esc(a.name); }).join(', ') + ' left out (retirement)' : ''),
      body: '<div class="flex gap-1 border-b border-line mb-5 overflow-x-auto" role="tablist">' + tabs.map(function (x) { return '<button type="button" role="tab" data-hc="' + x[0] + '" class="px-3 h-9 -mb-px border-b-2 text-[13px] font-medium">' + x[1] + '</button>'; }).join('') + '</div><div data-hcbody></div>',
      footer: '<a href="#/reports" data-close class="mr-auto text-[13px] font-medium text-slate-700 hover:text-slate-950">Open full reports</a>' + ui.btn('Done', { kind: 'primary', data: 'data-close' }),
      mount: function (box) {
        function show(k) { box.querySelectorAll('[data-hc]').forEach(function (b) { var on = b.getAttribute('data-hc') === k; b.className = 'px-3 h-9 -mb-px border-b-2 text-[13px] font-medium whitespace-nowrap shrink-0 ' + (on ? 'border-slate-950 text-slate-950' : 'border-transparent text-mute hover:text-slate-950'); b.setAttribute('aria-selected', on); }); box.querySelector('[data-hcbody]').innerHTML = bodies[k]; }
        box.querySelectorAll('[data-hc]').forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-hc')); }); });
        show(start && bodies[start] ? start : 'gains');
      }
    });
  };

  /* ---------- overview: notices, setup prompt, tips ---------- */
  CF.overviewNotices = function (year) {
    var X = U(), out = '';
    if (CF.readOnly() || (CF.db.ui.workspace && CF.db.ui.workspace !== 'self')) return '';
    if (!X.setupDone && !X.setupSnoozed) out += '<div class="mb-6 flex flex-wrap items-center justify-between gap-4 rounded border border-line bg-wash px-4 py-3"><div class="min-w-0"><p class="text-[14px] font-semibold text-slate-950">Make the estimate fit your situation</p><p class="text-[13px] text-slate-700">5 quick questions about how you file and what you did with crypto. About 2 minutes, and you can change answers later.</p></div><div class="flex items-center gap-2 shrink-0">' + ui.btn('Not now', { size: 'sm', data: 'data-setupsnooze' }) + ui.btn('Start', { size: 'sm', kind: 'primary', href: '#/setup' }) + '</div></div>';
    var n = X.engineNotice;
    if (!out && n && !n.dismissed && n.year === year) out += '<div class="mb-6 flex flex-wrap items-center justify-between gap-4 rounded border border-sky-200 bg-sky-50 px-4 py-3"><div class="min-w-0"><p class="text-[14px] font-semibold text-slate-950">Your ' + year + ' estimate went ' + (n.delta < 0 ? 'down' : 'up') + ' by ' + CF.money(Math.abs(n.delta)) + '</p><p class="text-[13px] text-slate-700">We improved how holding periods are counted (tax engine ' + esc(n.version) + '). Nothing you entered changed.</p></div><div class="flex items-center gap-2 shrink-0">' + ui.btn('Dismiss', { size: 'sm', data: 'data-engdismiss' }) + ui.btn('See what changed', { size: 'sm', kind: 'primary', data: 'data-engwhy' }) + '</div></div>';
    return out;
  };
  CF.overviewNoticesMount = function (app, year) {
    var X = U();
    var s = app.querySelector('[data-setupsnooze]'); if (s) s.addEventListener('click', function () { X.setupSnoozed = true; CF.save(); CF.render(); CF.toast('You can answer them anytime in Settings → Tax settings'); });
    var d = app.querySelector('[data-engdismiss]'); if (d) d.addEventListener('click', function () { X.engineNotice.dismissed = true; CF.save(); CF.render(); });
    var w = app.querySelector('[data-engwhy]'); if (w) w.addEventListener('click', function () {
      var n = X.engineNotice;
      CF.drawer({ eyebrow: 'Tax engine ' + esc(n.version), title: 'What changed in your ' + year + ' figures', body:
        '<p class="text-[13px] text-slate-700">We count a year of holding using calendar dates in your time zone, the way the IRS does. Before, we counted 365 days in UTC, which could put a sale made on the anniversary day on the wrong side.</p>' +
        '<div class="mt-4">' + ui.kv([['Estimated federal tax', signed(n.delta)], ['Sales affected', '1 sale moved from short-term to long-term'], ['Your forms', 'Not filed yet, so nothing to amend']]) + '</div>' +
        '<p class="mt-4 text-[12px] text-mute">Filed years never change on their own. If an update affects a filed year, you will see it under Reports → Changes since filing.</p>',
        footer: ui.btn('How we calculate', { data: 'data-hcopen' }) + ui.btn('Got it', { kind: 'primary', data: 'data-gotit' }),
        mount: function (box, close) { box.querySelector('[data-gotit]').addEventListener('click', function () { X.engineNotice.dismissed = true; CF.save(); close(); CF.render(); }); box.querySelector('[data-hcopen]').addEventListener('click', function () { close(); setTimeout(function () { CF.howCalc(year, 'gains'); }, 50); }); } });
    });
    var h = app.querySelector('[data-howcalc]'); if (h) h.addEventListener('click', function () { CF.howCalc(year); });
    app.querySelectorAll('[data-tipx]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); X.dismissedTips.push(b.getAttribute('data-tipx')); CF.save(); var li = b.closest('li'); var ul = li.parentElement; li.remove(); if (!ul.children.length) ul.closest('section').remove(); CF.toastUndo ? CF.toastUndo('Tip hidden', function () { X.dismissedTips.pop(); CF.save(); CF.render(); }) : CF.toast('Tip hidden'); }); });
  };
  CF.tips = function (year) {
    var X = U(), tips = [], nowMs = Date.parse(CF.NOW);
    if (year !== 2026 || (CF.db.ui.workspace && CF.db.ui.workspace !== 'self')) return [];
    CF.riskyKeys().forEach(function (a) { tips.push({ id: 'key-' + a.id, tone: 'bad', title: 'Your ' + a.name + ' key can place trades', text: 'We only need read access. Swap it for a read-only key.', href: '#/accounts/' + a.id + '?tab=connection', cta: 'Fix it' }); });
    var soon = [];
    try { CF.tax.holdingsNow().forEach(function (h) { var acc = CF.db.accounts.find(function (x) { return x.id === h.accountId; }); if (acc && acc.taxExcluded) return; h.lots.forEach(function (l) { if (l.term === 'SHORT' && l.daysToLong > 0 && l.daysToLong <= 45 && l.unrealized > 50) soon.push({ h: h, l: l }); }); }); } catch (e) { }
    soon.sort(function (a, b) { return a.l.daysToLong - b.l.daysToLong; });
    if (soon[0]) { var s = soon[0], save = s.l.unrealized * 0.09, d = new Date(nowMs + s.l.daysToLong * 86400000); tips.push({ id: 'lt-' + s.l.lot.id, tone: 'info', title: CF.num(s.l.lot.qty) + ' ' + s.h.asset + ' turns long-term in ' + plural(s.l.daysToLong, 'day'), text: 'Selling after ' + CF.date(d.toISOString()) + ' instead of now could save about ' + money0(save) + ' on the ' + money0(s.l.unrealized) + ' gain.', href: '#/planning', cta: 'Plan a sale' }); }
    var losses = 0; try { CF.tax.holdingsNow().forEach(function (h) { var acc = CF.db.accounts.find(function (x) { return x.id === h.accountId; }); if (acc && acc.taxExcluded) return; if (h.unrealized < 0) losses += -h.unrealized; }); } catch (e) { }
    var dec31 = Date.UTC(2026, 11, 31), days = Math.ceil((dec31 - nowMs) / 86400000);
    if (losses > 100 && days > 0 && days <= 60) tips.push({ id: 'harvest-2026', tone: 'info', title: money0(losses) + ' of losses you could use', text: 'Selling coins that are down before December 31 (in ' + plural(days, 'day') + ') can offset your gains. Watch the 30-day rule if you buy back.', href: '#/planning?tab=harvest', cta: 'See options' });
    try { CF.tax.brokerForms(2025).filter(function (f) { return f.status === 'RECEIVED'; }).slice(0, 1).forEach(function (f) { tips.push({ id: 'form-' + f.accountId, tone: 'muted', title: f.broker + ' sent your 1099-DA', text: 'We matched it line by line with your records. Check any differences before you file.', href: '#/reports/1099-da?year=2025', cta: 'Compare' }); }); } catch (e) { }
    return tips.filter(function (t) { return X.dismissedTips.indexOf(t.id) < 0; }).slice(0, 3);
  };
  CF.tipsBlock = function (year) {
    var tips = CF.tips(year); if (!tips.length) return '';
    var DOT = { bad: 'bg-red-600', info: 'bg-sky-600', muted: 'bg-slate-400' };
    return block('Heads-up', 'based on your accounts', '', '<ul class="divide-y divide-line">' + tips.map(function (t) { return '<li class="relative"><a href="' + t.href + '" class="flex gap-3 px-4 py-3 pr-10 hover:bg-wash"><span class="mt-1.5 w-2 h-2 rounded-full shrink-0 ' + DOT[t.tone] + '"></span><span class="min-w-0"><span class="block text-[13px] font-medium text-slate-950">' + esc(t.title) + '</span><span class="block text-[12px] text-slate-700">' + esc(t.text) + '</span><span class="mt-1 inline-block text-[12px] font-medium text-slate-950 underline underline-offset-2 decoration-slate-300">' + t.cta + '</span></span></a><button type="button" data-tipx="' + t.id + '" class="absolute top-2.5 right-2 w-7 h-7 inline-flex items-center justify-center rounded text-mute hover:bg-slate-100 hover:text-slate-950" aria-label="Hide this tip" title="Hide this tip">×</button></li>'; }).join('') + '</ul>');
  };

  /* ---------- setup interview ---------- */
  var ACTS = [['TRADE', 'Bought and sold', 'On an exchange or app'], ['SWAP', 'Swapped one coin for another', 'Including stablecoins'], ['STAKE', 'Earned staking or rewards', 'Interest, airdrops, cashback'], ['DEFI', 'Used DeFi', 'Lending, liquidity pools, bridges'], ['NFT', 'Bought or sold NFTs', ''], ['MINE', 'Mined or ran a validator', ''], ['GIFT', 'Gave, received or donated crypto', ''], ['LOST', 'Lost access or was scammed', 'Lost keys, hacks, collapsed exchanges'], ['FUTURES', 'Traded futures or options', ''], ['FOREIGN', 'Used an exchange outside the US', 'Binance.com, Bybit and others']];
  var INCOME = [['UNDER50', 'Under $50,000', 35000], ['50TO100', '$50,000 – $100,000', 75000], ['100TO200', '$100,000 – $200,000', 150000], ['OVER200', 'Over $200,000', 260000]];
  function card(name, value, title, sub, checked, type) { return '<label class="flex items-start gap-3 rounded border border-line px-4 py-3 cursor-pointer hover:border-slate-400 has-[:checked]:border-slate-950 has-[:checked]:bg-wash"><input type="' + (type || 'radio') + '" name="' + name + '" value="' + value + '" class="mt-0.5 accent-slate-900"' + (checked ? ' checked' : '') + '><span><span class="block text-[14px] font-medium text-slate-950">' + title + '</span>' + (sub ? '<span class="block text-[12px] text-mute">' + sub + '</span>' : '') + '</span></label>'; }
  CF.route('/setup', function (p, q) {
    var X = U(), A = X.setupAnswers, tp = CF.db.taxProfile;
    var step = Math.max(1, Math.min(6, Number((q || {}).step) || 1));
    if (A.filing == null) A.filing = tp.filingStatus || 'SINGLE';
    if (A.state == null) A.state = tp.state || 'CA';
    var STATES = ['AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'];
    var NO_TAX = ['AK', 'FL', 'NV', 'NH', 'SD', 'TN', 'TX', 'WA', 'WY'];
    var Q = {
      1: ['How will you file your ' + CF.year() + ' return?', 'This sets your tax brackets and how much loss you can deduct.', '<div class="grid sm:grid-cols-2 gap-2">' + [['SINGLE', 'Single', ''], ['MFJ', 'Married, filing jointly', 'One return for both of you'], ['MFS', 'Married, filing separately', 'We will ask whose each account is'], ['HOH', 'Head of household', 'Unmarried with a dependent']].map(function (o) { return card('filing', o[0], o[1], o[2], A.filing === o[0]); }).join('') + '</div>'],
      2: ['Which state do you live in?', 'Used for the state estimate. Where you lived on December 31 is usually what counts.', '<div class="max-w-xs">' + ui.select('state', STATES.map(function (s) { return { value: s, label: s }; }), A.state) + '</div><p data-statenote class="mt-3 text-[13px] text-slate-700">' + (NO_TAX.indexOf(A.state) >= 0 ? 'Good news: ' + A.state + ' has no state income tax on crypto.' : '') + '</p><label class="mt-4 flex items-center gap-2 text-[13px] text-slate-700"><input type="checkbox" name="moved" class="accent-slate-900"' + (A.moved ? ' checked' : '') + '>I moved to another state this year</label>'],
      3: ['What did you do with crypto this year?', 'Pick everything that applies. We use this to point you to the right forms — you can skip any you are unsure about.', '<div class="grid sm:grid-cols-2 gap-2">' + ACTS.map(function (o) { return card('acts', o[0], o[1], o[2], (A.acts || []).indexOf(o[0]) >= 0, 'checkbox'); }).join('') + '</div>'],
      4: ['Roughly, what is your other income?', 'Wages, business and interest, before crypto. A range is enough — it only shapes the estimate and never appears on your forms.', '<div class="grid sm:grid-cols-2 gap-2">' + INCOME.map(function (o) { return card('income', o[0], o[1], '', A.income === o[0]); }).join('') + '</div>'],
      5: ['Did you have crypto losses before using CoinFetchr?', 'Unused losses from earlier returns carry forward and lower this year’s tax. They are on last year’s Schedule D, line 7 and 15.', '<div class="grid sm:grid-cols-2 gap-2">' + card('prior', 'NO', 'No, or not sure', '', A.prior !== 'YES') + card('prior', 'YES', 'Yes, I have a carryover', '', A.prior === 'YES') + '</div><div data-priorbox class="mt-4 grid sm:grid-cols-2 gap-3 max-w-md' + (A.prior === 'YES' ? '' : ' hidden') + '">' + ui.field('Short-term loss', '<input name="st" type="number" min="0" step="1" class="cf-input num" value="' + (A.st || tp.carryoverST || '') + '" placeholder="0">') + ui.field('Long-term loss', '<input name="lt" type="number" min="0" step="1" class="cf-input num" value="' + (A.lt || tp.carryoverLT || '') + '" placeholder="0">') + '</div>']
    };
    var pct = Math.round((Math.min(step, 5) - 1) / 5 * 100);
    var inner;
    if (step <= 5) {
      var qq = Q[step];
      inner = '<p class="text-[12px] font-medium text-mute">Question ' + step + ' of 5</p><div class="mt-2 h-1 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bg-slate-950 transition-all" style="width:' + pct + '%"></div></div>' +
        '<form data-q class="mt-8"><h1 class="text-[22px] font-semibold tracking-tight text-slate-950">' + qq[0] + '</h1><p class="mt-1.5 text-[14px] text-slate-700">' + qq[1] + '</p><div class="mt-6">' + qq[2] + '</div><p data-qerr class="hidden mt-3 text-[13px] text-red-700"></p>' +
        '<div class="mt-8 flex items-center gap-2">' + (step > 1 ? ui.btn('Back', { href: '#/setup?step=' + (step - 1) }) : '') + '<span class="flex-1"></span>' + (step === 3 || step === 4 ? '<a href="#/setup?step=' + (step + 1) + '" class="text-[13px] font-medium text-mute hover:text-slate-950 mr-2">Skip</a>' : '') + CF.btn(step === 5 ? 'See summary' : 'Continue', { type: 'submit' }) + '</div></form>';
    } else {
      var acts = A.acts || [], next = [];
      if (A.filing === 'MFJ' || A.filing === 'MFS') next.push(['Mark whose each account is', 'So joint and separate figures come out right.', '#/accounts']);
      if (acts.indexOf('MINE') >= 0) next.push(['Tell us if mining is a business', 'Business mining goes on Schedule C with self-employment tax.', '#/settings/tax-profile']);
      if (acts.indexOf('STAKE') >= 0 || acts.indexOf('DEFI') >= 0) next.push(['Check rewards and DeFi transactions', 'Make sure each one is labeled as income, a loan or a swap.', '#/transactions?type=STAKING_REWARD']);
      if (acts.indexOf('LOST') >= 0) next.push(['Record lost or stolen coins', 'Mark the transfer as theft or loss in the transaction details.', '#/review']);
      if (acts.indexOf('GIFT') >= 0) next.push(['Add the giver’s cost for gifts you received', 'You keep their cost basis, so we need it.', '#/review?type=gift']);
      if (acts.indexOf('FOREIGN') >= 0) next.push(['Review foreign accounts', 'You may need to report accounts held outside the US.', '#/reports/other']);
      if (acts.indexOf('NFT') >= 0) next.push(['Check NFT sales', 'Some NFTs are collectibles, taxed at up to 28% when held over a year.', '#/reports']);
      next.push(['Connect every exchange and wallet you used', 'Missing accounts are the most common cause of wrong numbers.', '#/accounts']);
      var inc = INCOME.find(function (o) { return o[0] === A.income; });
      inner = '<div class="h-1 rounded-full bg-slate-950"></div><h1 class="mt-8 text-[22px] font-semibold tracking-tight text-slate-950">You’re set up</h1><p class="mt-1.5 text-[14px] text-slate-700">Here is what we will use. You can change any of it in Tax settings.</p>' +
        '<div class="mt-6">' + ui.kv([['Filing status', CF.filingLabel(A.filing)], ['State', esc(A.state) + (A.moved ? ' · moved during the year' : '')], ['Other income', inc ? inc[1] : 'Not given · we assume ' + money0(tp.otherIncome != null ? tp.otherIncome : 85000)], ['Losses carried in', A.prior === 'YES' ? money0((Number(A.st) || 0) + (Number(A.lt) || 0)) : 'None'], ['Activity', acts.length ? acts.map(function (k) { return ACTS.find(function (o) { return o[0] === k; })[1].toLowerCase(); }).join(', ') : 'Not given']]) + '</div>' +
        '<h2 class="mt-8 text-[15px] font-semibold text-slate-950">Your next steps</h2><ol class="mt-3 border border-line rounded divide-y divide-line">' + next.slice(0, 5).map(function (n, i) { return '<li><a href="' + n[2] + '" data-finishgo class="flex items-center gap-3 px-4 py-3 hover:bg-wash"><span class="w-6 h-6 shrink-0 rounded-full border border-line text-[12px] font-semibold text-slate-700 inline-flex items-center justify-center">' + (i + 1) + '</span><span class="min-w-0"><span class="block text-[13px] font-medium text-slate-950">' + n[0] + '</span><span class="block text-[12px] text-mute">' + n[1] + '</span></span></a></li>'; }).join('') + '</ol>' +
        '<div class="mt-8 flex items-center gap-2">' + ui.btn('Back', { href: '#/setup?step=5' }) + '<span class="flex-1"></span>' + ui.btn('Go to overview', { kind: 'primary', data: 'data-finish' }) + '</div>';
    }
    return {
      html: '<div class="max-w-2xl mx-auto py-4">' + (step <= 5 ? '<div class="flex justify-end mb-2"><a href="#/overview" class="text-[13px] font-medium text-mute hover:text-slate-950">Finish later</a></div>' : '') + inner + '</div>',
      mount: function (app) {
        var f = app.querySelector('[data-q]');
        function save() {
          tp.filingStatus = A.filing; tp.state = A.state;
          var inc = INCOME.find(function (o) { return o[0] === A.income; }); if (inc) tp.otherIncome = inc[2];
          if (A.prior === 'YES') { tp.carryoverST = Number(A.st) || 0; tp.carryoverLT = Number(A.lt) || 0; }
          (A.acts || []).forEach(function (k) { if (k === 'MINE') { tp.businessIncome = tp.businessIncome || {}; } });
          X.setupDone = true; CF.save();
        }
        if (f) {
          var st = f.querySelector('[name=state]'); if (st) st.addEventListener('change', function () { var n = app.querySelector('[data-statenote]'); n.textContent = NO_TAX.indexOf(st.value) >= 0 ? 'Good news: ' + st.value + ' has no state income tax on crypto.' : ''; });
          f.querySelectorAll('[name=prior]').forEach(function (r) { r.addEventListener('change', function () { app.querySelector('[data-priorbox]').classList.toggle('hidden', r.value !== 'YES' || !r.checked); }); });
          f.querySelectorAll('input[type=radio]').forEach(function (r) { if (r.name !== 'prior') r.addEventListener('dblclick', function () { f.requestSubmit(); }); });
          var first = f.querySelector('input:checked') || f.querySelector('input, select'); if (first) first.focus();
          f.addEventListener('submit', function (e) {
            e.preventDefault();
            var err = f.querySelector('[data-qerr]');
            if (step === 1) A.filing = (f.querySelector('[name=filing]:checked') || {}).value || 'SINGLE';
            if (step === 2) { A.state = f.querySelector('[name=state]').value; A.moved = f.querySelector('[name=moved]').checked; }
            if (step === 3) A.acts = [].slice.call(f.querySelectorAll('[name=acts]:checked')).map(function (x) { return x.value; });
            if (step === 4) { var i = f.querySelector('[name=income]:checked'); if (i) A.income = i.value; }
            if (step === 5) { A.prior = (f.querySelector('[name=prior]:checked') || {}).value || 'NO'; if (A.prior === 'YES') { A.st = f.querySelector('[name=st]').value; A.lt = f.querySelector('[name=lt]').value; if (Number(A.st) < 0 || Number(A.lt) < 0) { err.textContent = 'Losses are entered as positive amounts.'; err.classList.remove('hidden'); return; } if (!Number(A.st) && !Number(A.lt)) { err.textContent = 'Enter at least one amount, or choose “No, or not sure”.'; err.classList.remove('hidden'); return; } } save(); }
            CF.save(); location.hash = '/setup?step=' + (step + 1);
          });
        }
        var fin = app.querySelector('[data-finish]'); if (fin) fin.addEventListener('click', function () { save(); CF.go('/overview'); CF.toast('Tax profile saved'); });
        app.querySelectorAll('[data-finishgo]').forEach(function (a) { a.addEventListener('click', function () { save(); }); });
      }
    };
  }, { layout: 'app', auth: true, group: 'Workspace', title: 'Set up your tax profile' });

  /* ---------- account recovery (login) ---------- */
  CF.recoveryFlow = function (cardEl, email, back) {
    function form() {
      cardEl.innerHTML = '<h1 class="text-[22px] font-semibold tracking-tight text-slate-950">Get back into your account</h1><p class="mt-1.5 text-[14px] text-slate-700">Lost your phone and your recovery codes? A person on our team checks your identity, then removes two-step verification so you can set it up again.</p>' +
        '<form data-rec novalidate class="mt-6 space-y-4">' + ui.field('Account email', '<input name="email" type="email" class="cf-input" value="' + esc(email || '') + '">') + ui.field('Full name on the account', '<input name="name" class="cf-input" autocomplete="name">') +
        ui.field('An exchange or wallet you connected', '<input name="acct" class="cf-input" placeholder="e.g. Coinbase">', 'Helps us confirm it is you. Never share passwords or keys.') +
        ui.field('Photo ID', '<label class="flex items-center gap-3 border border-dashed border-slate-300 rounded px-3 py-3 cursor-pointer hover:bg-wash"><input type="file" accept="image/*,.pdf" class="hidden" data-idfile><span class="text-[13px] font-medium text-slate-950" data-idname>Choose a photo of your driver’s license or passport</span></label>', 'Deleted 30 days after we finish.') +
        '<p data-recerr class="hidden text-[13px] text-red-700"></p>' + CF.btn('Send request', { type: 'submit', cls: 'w-full py-2.5' }) + '</form><p class="mt-5 text-center text-[13px]"><button type="button" data-recback class="font-medium text-em hover:text-em-dark">Back to sign in</button></p>';
      var f = cardEl.querySelector('[data-rec]'), file = null;
      cardEl.querySelector('[data-idfile]').addEventListener('change', function (e) { if (e.target.files[0]) { file = e.target.files[0].name; cardEl.querySelector('[data-idname]').textContent = file; } });
      cardEl.querySelector('[data-recback]').addEventListener('click', back);
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var d = CF.formData(f), er = cardEl.querySelector('[data-recerr]');
        function bad(m) { er.textContent = m; er.classList.remove('hidden'); }
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '')) return bad('Enter the email you sign in with.');
        if (!(d.name || '').trim()) return bad('Enter your full name.');
        if (!file) return bad('Add a photo of your ID so we can check it is you.');
        var id = 'T-' + (1043 + Math.floor(Math.random() * 50));
        if (CF.adminData) CF.adminData().tickets.unshift({ id: id, email: d.email, name: d.name.trim(), subject: 'Account recovery: lost two-step device and codes', category: 'ACCOUNT', priority: 'HIGH', status: 'OPEN', assignee: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), messages: [{ from: 'user', at: new Date().toISOString(), body: 'Recovery request. Connected account mentioned: ' + (d.acct || 'none') + '. ID uploaded: ' + file + '.' }] });
        CF.save();
        cardEl.innerHTML = '<h1 class="text-[22px] font-semibold tracking-tight text-slate-950">Request received</h1><p class="mt-1.5 text-[14px] text-slate-700">Reference ' + id + '. We sent a confirmation to ' + esc(d.email) + '.</p>' +
          '<ol class="mt-6 space-y-3">' + [['We check your ID', 'Usually within 1 business day.'], ['We email you a reset link', 'It works once and expires after 24 hours.'], ['You sign in and set up two-step again', 'For safety, data exports are paused for 24 hours and we notify your other devices.']].map(function (s, i) { return '<li class="flex gap-3"><span class="w-6 h-6 shrink-0 rounded-full border border-line text-[12px] font-semibold inline-flex items-center justify-center">' + (i + 1) + '</span><span><span class="block text-[14px] font-medium text-slate-950">' + s[0] + '</span><span class="block text-[13px] text-mute">' + s[1] + '</span></span></li>'; }).join('') + '</ol>' +
          '<p class="mt-6 text-[13px] text-slate-700">Didn’t ask for this? Reply to the email and we will cancel it.</p><p class="mt-5 text-center text-[13px]"><button type="button" data-recback class="font-medium text-em hover:text-em-dark">Back to sign in</button></p>';
        cardEl.querySelector('[data-recback]').addEventListener('click', back);
      });
      f.querySelector('[name=name]').focus();
    }
    form();
  };

  /* ---------- what's new + feedback ---------- */
  var NEWS = [
    { id: 'w6', date: '2026-11-24', tag: 'New', title: 'See how every number is calculated', text: 'Click “How we calculated these numbers” under your totals on the overview.', href: '#/overview' },
    { id: 'w5', date: '2026-11-20', tag: 'New', title: 'A 2-minute setup that fits the estimate to you', text: 'Answer 5 questions about how you file and what you did with crypto.', href: '#/setup' },
    { id: 'w4', date: '2026-11-12', tag: 'Improved', title: 'Holding periods follow calendar dates', text: 'Sales on the one-year anniversary now land on the right side.', href: '#/overview' },
    { id: 'w3', date: '2026-11-02', tag: 'New', title: 'Retirement accounts and joint accounts', text: 'Leave IRA trades out of your forms, and mark whose each account is.', href: '#/accounts' },
    { id: 'w2', date: '2026-10-18', tag: 'Fixed', title: 'Kraken staking rewards imported twice', text: 'Duplicates were merged automatically. No action needed.', href: '#/transactions' }
  ];
  CF.newsUnread = function () { var s = U().seenNews; return NEWS.filter(function (n) { return !s || n.date > s; }).length; };
  CF.whatsNew = function () {
    var X = U(), seen = X.seenNews;
    CF.drawer({ eyebrow: 'CoinFetchr', title: 'What’s new', body: '<ul class="space-y-5">' + NEWS.map(function (n) { var fresh = !seen || n.date > seen; return '<li><a href="' + n.href + '" data-close class="block group"><p class="text-[12px] text-mute">' + CF.date(n.date + 'T12:00:00Z') + ' · ' + ui.tag(n.tag, n.tag === 'New' ? 'info' : 'neutral') + (fresh ? ' <span class="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-em align-middle"></span>' : '') + '</p><p class="mt-1 text-[14px] font-medium text-slate-950 group-hover:underline underline-offset-2">' + esc(n.title) + '</p><p class="text-[13px] text-slate-700">' + esc(n.text) + '</p></a></li>'; }).join('') + '</ul>', footer: ui.btn('Send feedback', { data: 'data-fb' }) + ui.btn('Close', { kind: 'primary', data: 'data-close' }), mount: function (box, close) { box.querySelector('[data-fb]').addEventListener('click', function () { close(); setTimeout(CF.feedback, 50); }); } });
    X.seenNews = NEWS[0].date; CF.save();
    var dot = document.querySelector('[data-newsdot]'); if (dot) dot.remove();
  };
  CF.feedback = function () {
    var score = 0;
    CF.drawer({ eyebrow: 'Feedback', title: 'How is CoinFetchr working for you?', body: '<div data-score class="flex gap-2">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-s="' + n + '" class="flex-1 h-11 rounded border border-line text-[15px] font-semibold text-slate-700 hover:border-slate-400">' + n + '</button>'; }).join('') + '</div><div class="mt-1 flex justify-between text-[12px] text-mute"><span>Hard to use</span><span>Very easy</span></div>' +
      '<div class="mt-5">' + ui.field('What would make it better?', '<textarea name="fb" rows="4" class="cf-input" placeholder="Optional"></textarea>') + '</div><label class="mt-3 flex items-center gap-2 text-[13px] text-slate-700"><input type="checkbox" name="follow" class="accent-slate-900" checked>You can email me about this</label><p data-fberr class="hidden mt-2 text-[13px] text-red-700"></p>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Send', { kind: 'primary', data: 'data-ok' }),
      mount: function (box, close) {
        box.querySelectorAll('[data-s]').forEach(function (b) { b.addEventListener('click', function () { score = Number(b.getAttribute('data-s')); box.querySelectorAll('[data-s]').forEach(function (x) { var on = Number(x.getAttribute('data-s')) === score; x.classList.toggle('bg-slate-950', on); x.classList.toggle('text-white', on); x.classList.toggle('border-slate-950', on); }); }); });
        box.querySelector('[data-ok]').addEventListener('click', function () { var t = box.querySelector('[name=fb]').value.trim(); if (!score && !t) { var e = box.querySelector('[data-fberr]'); e.textContent = 'Pick a score or write a note.'; e.classList.remove('hidden'); return; } U().feedback.push({ at: new Date().toISOString(), score: score, text: t, follow: box.querySelector('[name=follow]').checked }); CF.save(); close(); CF.toast('Thanks — we read every note'); });
      } });
  };

  /* ---------- security: new-device alerts ---------- */
  CF.uxSecurity = function () {
    var X = U(), pend = X.newDevices.filter(function (d) { return d.status === 'UNCONFIRMED'; });
    var html = '<div class="mt-10"><h2 class="text-[14px] font-semibold text-slate-950 pb-2">Sign-in alerts</h2><div class="border-t border-line py-5 grid md:grid-cols-[minmax(0,240px)_1fr] gap-2 md:gap-10"><div><p class="text-[14px] font-medium text-slate-950">New device emails</p><p class="text-[13px] text-mute mt-0.5">We email you when someone signs in from a device or place we have not seen.</p></div><div>' +
      '<label class="inline-flex items-center gap-2 text-[14px] text-slate-950 cursor-pointer"><input type="checkbox" data-sialert class="accent-slate-900"' + (X.signinAlerts ? ' checked' : '') + '>Email me about new sign-ins</label>' +
      (pend.length ? '<div class="mt-4 space-y-2">' + pend.map(function (d) { return '<div class="rounded border border-amber-200 bg-amber-50 px-4 py-3"><p class="text-[13px] font-medium text-slate-950">Was this you? ' + esc(d.device) + ' in ' + esc(d.where) + '</p><p class="text-[12px] text-slate-700">' + CF.dateTime(d.at) + ' · IP ' + esc(d.ip) + '</p><div class="mt-2 flex gap-2">' + ui.btn('Yes, it was me', { size: 'sm', data: 'data-ndok="' + d.id + '"' }) + ui.btn('No, secure my account', { size: 'sm', kind: 'danger-ghost', data: 'data-ndbad="' + d.id + '"' }) + '</div></div>'; }).join('') + '</div>' : '') + '</div></div></div>';
    return { html: html, mount: function (app) {
      var t = app.querySelector('[data-sialert]'); if (t) t.addEventListener('change', function () { if (!t.checked) { CF.confirm('Turn off sign-in alerts?', 'You will not hear about sign-ins from new devices. We recommend keeping this on.', 'Turn off', function () { X.signinAlerts = false; CF.save(); CF.toast('Sign-in alerts off'); }, true); t.checked = true; return; } X.signinAlerts = true; CF.save(); CF.toast('Sign-in alerts on'); });
      app.querySelectorAll('[data-ndok]').forEach(function (b) { b.addEventListener('click', function () { X.newDevices.find(function (d) { return d.id === b.getAttribute('data-ndok'); }).status = 'OK'; CF.save(); CF.render(); CF.toast('Thanks for confirming'); }); });
      app.querySelectorAll('[data-ndbad]').forEach(function (b) { b.addEventListener('click', function () { var d = X.newDevices.find(function (x) { return x.id === b.getAttribute('data-ndbad'); }); CF.confirm('Secure your account?', 'We sign out every device, including ' + esc(d.device) + ', and ask you to set a new password. Your data is not affected.', 'Sign out everywhere', function () { d.status = 'REPORTED'; if (CF.reportSignin) CF.reportSignin(d); CF.db.activity.unshift({ at: new Date().toISOString(), who: CF.me().firstName + ' ' + CF.me().lastName, what: 'Reported a sign-in from ' + d.device + ' and signed out everywhere' }); CF.save(); CF.render(); CF.toast('All other devices signed out · choose a new password above'); var pw = document.querySelector('[data-form="pw"] input'); if (pw) pw.focus(); }, true); }); });
    } };
  };

  /* ---------- cookie consent (public site) ---------- */
  var COOKIE = 'cf-cookie-consent';
  var pub = CF.layouts.public;
  CF.layouts.public = function (html, o) {
    var out = pub(html, o);
    if (localStorage.getItem(COOKIE)) return out;
    return out + '<div data-cookiebar role="dialog" aria-label="Cookie choices" class="fixed inset-x-3 bottom-3 sm:left-auto sm:right-4 sm:bottom-4 sm:w-[420px] z-40 bg-white border border-line rounded shadow-lg p-4"><p class="text-[14px] font-semibold text-slate-950">Cookies</p><p class="mt-1 text-[13px] text-slate-700">We use necessary cookies to run the site. With your OK we also measure visits to improve it. We never sell data.</p>' +
      '<div data-cookiechoose class="hidden mt-3 space-y-2 text-[13px]"><label class="flex items-center gap-2 text-mute"><input type="checkbox" checked disabled>Necessary — always on</label><label class="flex items-center gap-2"><input type="checkbox" data-ck="analytics" class="accent-slate-900">Analytics — which pages are useful</label><label class="flex items-center gap-2"><input type="checkbox" data-ck="marketing" class="accent-slate-900">Marketing — measure our ads</label></div>' +
      '<div class="mt-3 flex flex-wrap gap-2">' + ui.btn('Necessary only', { size: 'sm', data: 'data-cookie="necessary"' }) + ui.btn('Choose', { size: 'sm', data: 'data-cookie="choose"' }) + ui.btn('Accept all', { size: 'sm', kind: 'primary', data: 'data-cookie="all"' }) + '</div></div>';
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cookie]'); if (!b) return;
    var bar = b.closest('[data-cookiebar]'), v = b.getAttribute('data-cookie');
    if (v === 'choose') { var ch = bar.querySelector('[data-cookiechoose]'); if (ch.classList.contains('hidden')) { ch.classList.remove('hidden'); b.textContent = 'Save choices'; return; } var c = {}; bar.querySelectorAll('[data-ck]').forEach(function (x) { c[x.getAttribute('data-ck')] = x.checked; }); localStorage.setItem(COOKIE, JSON.stringify(c)); }
    else localStorage.setItem(COOKIE, JSON.stringify(v === 'all' ? { analytics: true, marketing: true } : { analytics: false, marketing: false }));
    if (CF.logConsent) { try { CF.logConsent(JSON.parse(localStorage.getItem(COOKIE)), v); } catch (e) {} }
    bar.remove(); CF.toast('Cookie choices saved');
  });
  CF.cookieSettings = function () { localStorage.removeItem(COOKIE); CF.render(); };
})();
