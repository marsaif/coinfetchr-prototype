(function () {
  var STORE_KEY = 'cf-prototype-v2';
  var routes = [];
  var CF = window.CF = {};
  CF.NOW = '2026-11-23T10:00:00Z';

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function load() {
    try { var s = localStorage.getItem(STORE_KEY); if (s) { var d = JSON.parse(s); if (d.version === window.CF_SEED.version) return d; } } catch (e) {}
    return clone(window.CF_SEED);
  }
  CF.db = load();
  CF.save = function () { try { localStorage.setItem(STORE_KEY, JSON.stringify(CF.db)); } catch (e) {} };
  CF.resetData = function () { localStorage.removeItem(STORE_KEY); CF.db = clone(window.CF_SEED); CF.save(); CF.go('/'); CF.toast('Demo data reset'); };

  CF.me = function () { if (!CF.db.session) return null; return CF.db.users.find(function (u) { return u.id === CF.db.session.userId; }) || null; };
  CF.isAdmin = function () { var m = CF.me(); return !!m && m.role === 'ADMIN'; };
  CF.login = function (userId) { CF.db.session = { userId: userId || CF.db.currentUserId }; CF.db.ui.workspace = 'self'; CF.save(); };
  CF.logout = function () { CF.db.session = null; CF.save(); CF.go('/'); CF.toast('Signed out'); };
  CF.plan = function (id) { return CF.db.plans.find(function (p) { return p.id === (id || CF.db.subscription.plan); }); };
  CF.account = function (id) { return CF.db.accounts.find(function (a) { return a.id === id; }); };
  CF.txById = function (id) { var t = CF.db.transactions.find(function (x) { return x.id === id; }); return t ? CF.tax.tx(t) : null; };
  CF.usage = function () {
    var sim = CF.db.ui && CF.db.ui.usageSim, lim = CF.plan().limit;
    if (sim === 'near') return Math.round(lim * 0.86);
    if (sim === 'over') return lim + 37;
    return CF.db.transactions.length;
  };
  CF.overLimit = function () { return CF.usage() > CF.plan().limit; };
  CF.upgradePanel = function (reason) {
    var plan = CF.plan(), used = CF.usage();
    var next = CF.db.plans.find(function (p) { return p.limit >= used * 1.2 && p.limit > plan.limit; }) || CF.db.plans[CF.db.plans.length - 1];
    var over = Math.max(0, used - plan.limit);
    CF.drawer({
      eyebrow: plan.name + ' plan',
      title: 'Upgrade to continue',
      body: '<p class="text-[14px] text-slate-700">' + CF.esc(reason || 'Your account has more transactions than your plan includes.') + '</p>' +
        '<div class="mt-5">' + ui.kv([
          ['Transactions in your account', '<span class="num">' + CF.int(used) + '</span>'],
          ['Included in ' + CF.esc(plan.name), '<span class="num">' + CF.int(plan.limit) + '</span>'],
          ['Over the limit by', '<span class="num">' + CF.int(over) + '</span>']
        ]) + '</div>' +
        '<div class="mt-6 border border-line rounded p-4"><div class="flex items-baseline justify-between gap-3"><p class="text-[15px] font-semibold text-slate-950">' + CF.esc(next.name) + '</p><p class="num"><span class="text-[20px] font-semibold text-slate-950">$' + next.price + '</span><span class="text-[13px] text-mute"> / year</span></p></div>' +
        '<p class="text-[13px] text-mute mt-0.5">Up to ' + CF.int(next.limit) + ' transactions</p>' +
        '<ul class="mt-3 space-y-1.5 text-[13px] text-slate-700">' + ['All reports and downloads unlocked', 'New transactions keep importing', 'Prorated: you only pay the difference'].map(function (b) { return '<li class="flex gap-2"><span class="text-mute">·</span>' + b + '</li>'; }).join('') + '</ul></div>' +
        '<p class="mt-4 text-[12px] text-mute">Your data is never deleted. Downloads unlock as soon as the upgrade completes.</p>',
      footer: ui.btn('Compare plans', { href: '#/pricing', data: 'data-close' }) + ui.btn('Upgrade to ' + CF.esc(next.name), { kind: 'primary', href: '#/checkout/' + next.id, data: 'data-close' })
    });
  };
  CF.uid = function (p) { return (p || 'id') + Math.random().toString(36).slice(2, 8); };
  CF.year = function () { return CF.db.ui.year; };
  CF.isDark = function () { return document.documentElement.classList.contains('dark'); };
  CF.toggleTheme = function () {
    var dark = !CF.isDark();
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('cf-theme', dark ? 'dark' : 'light');
    CF.render();
  };
  CF.themeButton = function (pad) {
    var dark = CF.isDark();
    var label = dark ? 'Switch to light mode' : 'Switch to dark mode';
    var icon = dark
      ? '<circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'
      : '<path stroke-linejoin="round" d="M20.4 14.5A8.5 8.5 0 0 1 9.5 3.6a8.5 8.5 0 1 0 10.9 10.9z"/>';
    return '<button type="button" data-theme-toggle class="' + pad + ' rounded text-mute hover:text-slate-950" title="' + label + '" aria-label="' + label + '"><svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">' + icon + '</svg></button>';
  };
  CF.setYear = function (y) { CF.db.ui.year = Number(y); CF.save(); CF.render(); };
  CF.years = function () { return [2026, 2025, 2024].map(function (y) { var f = CF.db.filings[y]; return { year: y, state: f ? 'FILED' : 'IN_PROGRESS', label: f ? 'Filed' : 'In progress' }; }); };
  CF.isFiled = function (y) { return !!CF.db.filings[y || CF.year()]; };
  CF.amending = function (y) { var f = CF.db.filings[y || CF.year()]; return !!(f && f.amendment); };
  CF.isLocked = function (y) { return CF.isFiled(y) && !CF.amending(y); };
  CF.statuteDate = function (y) {
    var f = CF.db.filings[y]; if (!f) return null;
    var due = (Number(y) + 1) + '-04-15T12:00:00Z';
    var base = f.filedAt > due ? f.filedAt : due;
    var d = new Date(Date.parse(base)); d.setUTCFullYear(d.getUTCFullYear() + 3);
    return d.toISOString();
  };
  CF.startAmendment = function (y) {
    var f = CF.db.filings[y]; if (!f || f.amendment) return;
    var me = CF.me();
    f.amendment = { openedAt: CF.NOW, by: me ? me.firstName + ' ' + me.lastName : '' };
    CF.db.activity = CF.db.activity || [];
    CF.db.activity.unshift({ at: new Date().toISOString(), who: f.amendment.by, what: 'Started an amendment for tax year ' + y });
  };
  CF.requireOpen = function (years, fn) {
    var locked = years.filter(function (y, i) { return years.indexOf(y) === i && CF.isLocked(y); }).sort();
    if (!locked.length) return fn();
    var list = locked.join(' and ');
    CF.confirm('Tax year ' + list + (locked.length > 1 ? ' are' : ' is') + ' filed and locked',
      'Filed years cannot be edited directly. Start an amendment to change ' + list + ': the filed return stays as it was, and every change is tracked as a difference you can report on Form 1040-X. The amendment window closes ' + locked.map(function (y) { return CF.date(CF.statuteDate(y)); }).join(' and ') + '.',
      'Start amendment', function () { locked.forEach(CF.startAmendment); CF.save(); fn(); });
  };
  CF.workspace = function () { return CF.db.workspaces.find(function (w) { return w.id === CF.db.ui.workspace; }) || CF.db.workspaces[0]; };
  CF.readOnly = function () { var a = CF.workspace().access; return a !== 'OWNER' && a !== 'EDIT'; };
  CF.guard = function (fn) { return function () { if (CF.readOnly()) { CF.toast('You have read-only access to this workspace', 'warn'); return; } return fn.apply(this, arguments); }; };

  CF.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  CF.money = function (v, opts) {
    opts = opts || {};
    if (v == null || isNaN(v)) return '—';
    var s = '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: opts.whole ? 0 : 2, maximumFractionDigits: opts.whole ? 0 : 2 });
    if (v < 0) return (opts.paren ? '(' + s + ')' : '−' + s);
    return opts.sign && v > 0 ? '+' + s : s;
  };
  CF.num = function (v, d) { if (v == null) return '—'; return Number(v).toLocaleString('en-US', { maximumFractionDigits: d == null ? 6 : d }); };
  CF.int = function (v) { return Number(v || 0).toLocaleString('en-US'); };
  CF.date = function (iso) { if (!iso) return '—'; if (iso === 'VARIOUS') return 'Various'; var d = new Date(iso); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); };
  CF.dateShort = function (iso) { if (!iso) return '—'; var d = new Date(iso); return d.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric', timeZone: 'UTC' }); };
  CF.dateTime = function (iso) { if (!iso) return '—'; var d = new Date(iso); return CF.date(iso) + ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }) + ' UTC'; };
  CF.ago = function (iso) {
    if (!iso) return 'never';
    var s = (Date.parse(CF.NOW) - Date.parse(iso)) / 1000;
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago';
    if (s < 86400 * 45) return Math.round(s / 86400) + ' d ago';
    return CF.date(iso);
  };
  CF.short = function (a, n) { if (!a) return '—'; n = n || 6; return a.length > n * 2 + 3 ? a.slice(0, n) + '…' + a.slice(-4) : a; };
  CF.filingLabel = function (k) { return { SINGLE: 'Single', MFJ: 'Married filing jointly', MFS: 'Married filing separately', HOH: 'Head of household', MARRIED_JOINT: 'Married filing jointly', MARRIED_SEPARATE: 'Married filing separately', HEAD_OF_HOUSEHOLD: 'Head of household' }[k] || CF.label(k); };
  CF.label = function (k) { return String(k || '').toLowerCase().replace(/_/g, ' ').replace(/^\w/, function (c) { return c.toUpperCase(); }); };
  CF.formData = function (form) { var o = {}; new FormData(form).forEach(function (v, k) { o[k] = v; }); return o; };
  CF.copy = function (text) { try { navigator.clipboard.writeText(text); } catch (e) {} CF.toast('Copied to clipboard'); };

  var ui = CF.ui = {};

  var tones = {
    neutral: ['text-slate-600', 'bg-slate-400'], good: ['text-em-dark', 'bg-em'], warn: ['text-amber-800', 'bg-amber-500'],
    bad: ['text-red-700', 'bg-red-500'], info: ['text-sky-800', 'bg-sky-500'], muted: ['text-mute', 'bg-slate-300']
  };
  ui.status = function (text, tone) {
    var t = tones[tone] || tones.neutral;
    return '<span class="inline-flex items-center gap-1.5 text-[13px] font-medium ' + (text.length > 18 ? '' : 'whitespace-nowrap ') + t[0] + '"><span class="w-1.5 h-1.5 shrink-0 rounded-full ' + t[1] + '"></span>' + CF.esc(text) + '</span>';
  };
  ui.tag = function (text, tone) {
    var c = { neutral: 'border-line text-slate-600 bg-white', good: 'border-em-100 text-em-dark bg-em-50', warn: 'border-amber-200 text-amber-800 bg-amber-50', bad: 'border-red-200 text-red-700 bg-red-50', info: 'border-sky-200 text-sky-800 bg-sky-50', ink: 'border-slate-400 text-slate-950 bg-white font-semibold' }[tone || 'neutral'];
    return '<span class="inline-flex items-center text-[12px] font-medium px-1.5 py-px rounded border whitespace-nowrap ' + c + '">' + CF.esc(text) + '</span>';
  };
  ui.accountStatus = function (a) {
    if (a.status === 'ERROR') return ui.status('Sync failing', 'bad');
    if (a.status === 'SYNCING') return ui.status('Syncing', 'info');
    return ui.status('Up to date', 'good');
  };
  ui.cat = function (c) { return CF.esc((CF.tax && CF.tax.CATEGORIES[c]) || CF.label(c)); };
  ui.amount = function (v, opts) {
    opts = opts || {};
    if (v == null || isNaN(v)) return '<span class="text-mute">—</span>';
    var cls = opts.color === false ? 'text-slate-950' : v > 0 ? 'text-em-dark' : v < 0 ? 'text-red-700' : 'text-slate-950';
    return '<span class="num ' + cls + '">' + CF.money(v, { sign: opts.sign !== false, paren: opts.form === true && opts.paren }) + '</span>';
  };
  ui.coin = function (sym, size) {
    var colors = { BTC: '#F7931A', ETH: '#627EEA', SOL: '#14151A', USDC: '#2775CA', ARB: '#28A0F0', OP: '#FF0420', AVAX: '#E84142', LINK: '#2A5ADA', UNI: '#FF007A', XTZ: '#2C7DF7' };
    var s = size || 22;
    return '<span class="inline-flex shrink-0 items-center justify-center rounded-full text-white font-semibold" style="width:' + s + 'px;height:' + s + 'px;background:' + (colors[sym] || '#94A3B8') + ';color:#fff;font-size:' + Math.round(s * 0.36) + 'px">' + CF.esc(String(sym).slice(0, 1)) + '</span>';
  };
  ui.asset = function (sym) { return '<span class="inline-flex items-center gap-2">' + ui.coin(sym) + '<span class="font-medium text-slate-950">' + CF.esc(sym) + '</span></span>'; };
  ui.accountName = function (id) { var a = CF.account(id); return a ? CF.esc(a.name) : '<span class="text-mute">External</span>'; };

  ui.btn = function (label, o) {
    o = o || {};
    var k = {
      primary: 'bg-slate-950 hover:bg-slate-800 text-white', accent: 'bg-em hover:bg-em-dark text-white', secondary: 'bg-white border border-line hover:border-slate-400 text-slate-950',
      ghost: 'text-slate-700 hover:bg-slate-100', link: 'text-em-dark hover:underline underline-offset-2 px-0 py-0', danger: 'bg-red-600 hover:bg-red-700 text-white', 'danger-ghost': 'text-red-700 hover:bg-red-50'
    }[o.kind || 'secondary'];
    var size = o.size === 'sm' ? 'text-[13px] px-2.5 py-1.5' : 'text-[14px] px-3.5 py-2';
    if (o.kind === 'link') size = 'text-[14px]';
    var cls = 'inline-flex items-center justify-center gap-1.5 font-medium rounded whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none ' + size + ' ' + k + ' ' + (o.cls || '');
    var attrs = (o.id ? ' id="' + o.id + '"' : '') + (o.data ? ' ' + o.data : '') + (o.title ? ' title="' + CF.esc(o.title) + '"' : '');
    if (o.href) return '<a href="' + o.href + '" class="' + cls + '"' + attrs + '>' + label + '</a>';
    return '<button type="' + (o.type || 'button') + '" class="' + cls + '"' + attrs + (o.disabled ? ' disabled' : '') + '>' + label + '</button>';
  };

  ui.page = function (o) {
    return '<div class="mb-6">' +
      (o.crumbs ? '<nav class="text-[12px] text-mute mb-2 flex items-center gap-1.5">' + o.crumbs.map(function (c, i) { return (i ? '<span class="text-slate-300">/</span>' : '') + (c[1] ? '<a href="' + c[1] + '" class="hover:text-slate-950">' + CF.esc(c[0]) + '</a>' : '<span class="text-slate-950">' + CF.esc(c[0]) + '</span>'); }).join('') + '</nav>' : '') +
      '<div class="flex flex-col md:flex-row md:items-end md:justify-between gap-4">' +
      '<div class="min-w-0"><h1 class="text-[20px] leading-7 font-semibold tracking-[-0.01em] text-slate-950 flex flex-wrap items-center gap-2">' + o.title + '</h1>' + (o.subtitle ? '<p class="mt-0.5 text-[13px] text-mute truncate max-w-3xl">' + o.subtitle + '</p>' : '') + '</div>' +
      (o.actions ? '<div class="flex flex-wrap items-center gap-2 shrink-0">' + o.actions + '</div>' : '') + '</div>' +
      (o.tabs ? '<div class="mt-5">' + o.tabs + '</div>' : '') + '</div>';
  };
  ui.section = function (title, o) {
    o = o || {};
    return '<div class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-3' + (o.cls ? ' ' + o.cls : '') + '"' + (o.id ? ' id="' + o.id + '"' : '') + '><div><h2 class="text-[14px] font-semibold text-slate-950">' + title + '</h2></div>' + (o.actions ? '<div class="flex flex-wrap gap-2">' + o.actions + '</div>' : '') + '</div>';
  };
  ui.panel = function (inner, cls) { return '<div class="bg-white border border-line rounded ' + (cls || '') + '">' + inner + '</div>'; };
  ui.figures = function (items) {
    items = items.slice(0, 4);
    return '<div class="bg-white border border-line rounded grid grid-cols-2 ' + (items.length >= 4 ? 'lg:grid-cols-4' : 'md:grid-cols-' + items.length) + ' divide-line">' + items.map(function (f, i) {
      var border = (i % 2 ? 'border-l ' : '') + (i >= 2 ? 'border-t lg:border-t-0 ' : '') + (i % 2 === 0 && i > 0 ? 'lg:border-l ' : '');
      return '<div class="px-4 py-3 ' + border + 'border-line"><p class="text-[12px] text-mute">' + f.label + '</p><p class="mt-0.5 text-[20px] leading-7 font-semibold num ' + (f.tone === 'gain' ? 'text-em-dark' : f.tone === 'loss' ? 'text-red-700' : 'text-slate-950') + '">' + f.value + '</p>' + (f.sub ? '<p class="text-[12px] text-mute mt-0.5">' + f.sub + '</p>' : '') + '</div>';
    }).join('') + '</div>';
  };
  ui.table = function (o) {
    var cols = o.columns;
    var head = '<thead class="bg-wash text-[12px] font-medium text-mute' + (o.sticky ? ' sticky top-0 z-10' : '') + '"><tr>' + cols.map(function (c) {
      return '<th class="px-3 py-2 font-medium border-b border-line ' + (c.align === 'right' ? 'text-right' : 'text-left') + (c.cls ? ' ' + c.cls : '') + '"' + (c.width ? ' style="width:' + c.width + '"' : '') + '>' + (c.label || '') + '</th>';
    }).join('') + '</tr></thead>';
    var body = o.rows.length ? o.rows.map(function (r, i) {
      var attrs = o.rowAttrs ? o.rowAttrs(r, i) : '';
      return '<tr class="border-b border-line last:border-0 ' + (o.rowClick !== false && attrs ? 'hover:bg-wash cursor-pointer' : '') + (o.rowCls ? ' ' + o.rowCls(r) : '') + '" ' + attrs + '>' + cols.map(function (c) {
        var v = c.render ? c.render(r, i) : CF.esc(r[c.key]);
        return '<td class="px-3 ' + (o.dense ? 'py-1.5' : 'py-2') + ' align-middle ' + (c.align === 'right' ? 'text-right num' : '') + (c.tdCls ? ' ' + c.tdCls : '') + '">' + v + '</td>';
      }).join('') + '</tr>';
    }).join('') : '<tr><td colspan="' + cols.length + '" class="px-4 py-10 text-center text-mute text-[13px]">' + (o.empty || 'Nothing to show') + '</td></tr>';
    var foot = o.footer ? '<tfoot class="bg-wash font-semibold text-slate-950 border-t border-line">' + o.footer + '</tfoot>' : '';
    return '<div data-cftable' + (o.paginate === false || o.dense || o.maxH ? ' data-nopage' : '') + ' class="bg-white border border-line rounded overflow-x-auto' + (o.maxH ? ' overflow-y-auto' : '') + '"' + (o.maxH ? ' style="max-height:' + o.maxH + '"' : '') + '><table class="w-full text-[13px]"' + (o.minW ? ' style="min-width:' + o.minW + '"' : '') + '>' + head + '<tbody>' + body + '</tbody>' + foot + '</table></div>';
  };
  ui.kv = function (pairs, o) {
    o = o || {};
    return '<dl class="divide-y divide-line ' + (o.boxed ? 'bg-white border border-line rounded px-4' : '') + '">' + pairs.filter(Boolean).map(function (p) {
      return '<div class="grid grid-cols-[minmax(120px,40%)_1fr] gap-4 py-2 text-[13px]"><dt class="text-mute">' + p[0] + '</dt><dd class="text-slate-950 min-w-0 break-words ' + (p[2] ? 'text-right num' : '') + '">' + p[1] + '</dd></div>';
    }).join('') + '</dl>';
  };
  ui.tabs = function (items, active) {
    return '<div class="flex gap-6 border-b border-line overflow-x-auto overflow-y-hidden cf-noscroll">' + items.map(function (i) {
      var on = i.key === active;
      return '<a href="' + i.href + '" class="whitespace-nowrap -mb-px border-b-2 pb-2.5 text-[14px] font-medium ' + (on ? 'border-slate-950 text-slate-950' : 'border-transparent text-mute hover:text-slate-950') + '">' + i.label + (i.count != null ? ' <span class="ml-1 text-[12px] num ' + (on ? 'text-slate-950' : 'text-mute') + '">' + i.count + '</span>' : '') + '</a>';
    }).join('') + '</div>';
  };
  ui.segmented = function (name, options, value) {
    return '<div class="seg inline-flex max-w-full overflow-x-auto overflow-y-hidden cf-noscroll rounded bg-slate-100 p-0.5 text-[13px] font-medium" data-seg="' + name + '">' + options.map(function (o) {
      var v = typeof o === 'string' ? o : o.value, l = typeof o === 'string' ? o : o.label;
      return '<button type="button" data-v="' + CF.esc(v) + '" aria-pressed="' + (String(v) === String(value)) + '" class="px-2.5 py-1 rounded text-slate-600 whitespace-nowrap">' + CF.esc(l) + '</button>';
    }).join('') + '</div>';
  };
  ui.progress = function (pct, tone) { return '<div class="h-1.5 rounded-full bg-slate-100 overflow-hidden"><div class="h-full rounded-full ' + (tone === 'warn' ? 'bg-amber-500' : tone === 'bad' ? 'bg-red-500' : 'bg-em') + '" style="width:' + Math.max(0, Math.min(100, pct)) + '%"></div></div>'; };
  ui.banner = function (tone, html, action) {
    var c = { info: 'bg-sky-50 border-sky-200 text-sky-900', warn: 'bg-amber-50 border-amber-200 text-amber-900', bad: 'bg-red-50 border-red-200 text-red-800', good: 'bg-em-50 border-em-100 text-em-dark', neutral: 'bg-wash border-line text-slate-700' }[tone || 'neutral'];
    return '<div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border rounded px-4 py-3 text-[14px] ' + c + '"><div class="min-w-0">' + html + '</div>' + (action ? '<div class="shrink-0">' + action + '</div>' : '') + '</div>';
  };
  ui.empty = function (title, text, action) {
    return '<div class="bg-white border border-line rounded px-6 py-14 text-center"><p class="text-[16px] font-semibold text-slate-950">' + title + '</p><p class="mt-1 text-mute text-[14px] max-w-md mx-auto">' + (text || '') + '</p>' + (action ? '<div class="mt-5 flex justify-center gap-2">' + action + '</div>' : '') + '</div>';
  };
  ui.field = function (label, input, hint) { return '<label class="block"><span class="cf-label">' + label + '</span>' + input + (hint ? '<span class="block text-[12px] text-mute mt-1">' + hint + '</span>' : '') + '</label>'; };
  ui.input = function (name, o) { o = o || {}; return '<input class="cf-input" name="' + name + '" type="' + (o.type || 'text') + '"' + (o.value != null ? ' value="' + CF.esc(o.value) + '"' : '') + (o.placeholder ? ' placeholder="' + CF.esc(o.placeholder) + '"' : '') + (o.required ? ' required' : '') + (o.attrs ? ' ' + o.attrs : '') + '>'; };
  ui.select = function (name, options, value, attrs) {
    return '<select class="cf-input" name="' + name + '"' + (attrs ? ' ' + attrs : '') + '>' + options.map(function (o) { var v = typeof o === 'string' ? o : o.value, l = typeof o === 'string' ? o : o.label; return '<option value="' + CF.esc(v) + '"' + (String(v) === String(value) ? ' selected' : '') + '>' + CF.esc(l) + '</option>'; }).join('') + '</select>';
  };
  ui.checklist = function (steps) {
    return '<ol class="divide-y divide-line">' + steps.map(function (s, i) {
      return '<li><a href="' + s.href + '" class="flex items-center gap-4 px-5 py-4 hover:bg-wash"><span class="w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-[13px] font-semibold ' + (s.done ? 'bg-em text-white' : 'border border-slate-300 text-slate-600') + '">' + (s.done ? CF.icon('check', 'w-4 h-4') : (i + 1)) + '</span>' +
        '<span class="flex-1 min-w-0"><span class="block font-medium ' + (s.done ? 'text-mute' : 'text-slate-950') + '">' + s.title + '</span><span class="block text-[13px] text-mute">' + s.detail + '</span></span>' +
        '<svg class="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg></a></li>';
    }).join('') + '</ol>';
  };

  CF.btn = function (label, o) { o = o || {}; var map = { primary: 'primary', secondary: 'secondary', ghost: 'ghost', danger: 'danger', 'danger-outline': 'danger-ghost', accent: 'accent' }; o.kind = map[o.kind || 'primary'] || o.kind; return ui.btn(label, o); };
  CF.field = ui.field; CF.input = ui.input; CF.select = ui.select;
  CF.chip = function (text, tone) { return ui.tag(text, { slate: 'neutral', em: 'good', amber: 'warn', red: 'bad', blue: 'info', violet: 'info' }[tone] || 'neutral'); };
  CF.pageHeader = function (title, subtitle, actions) { return ui.page({ title: title, subtitle: subtitle, actions: actions }); };
  CF.card = function (inner, cls) { return ui.panel(inner, cls); };
  CF.empty = ui.empty;
  CF.stat = function (label, value, sub) { return '<div class="bg-white border border-line rounded px-5 py-4"><p class="text-[13px] text-mute">' + label + '</p><p class="mt-0.5 text-[20px] font-semibold num text-slate-950">' + value + '</p>' + (sub ? '<p class="text-[12px] text-mute">' + sub + '</p>' : '') + '</div>'; };

  CF.toast = function (msg, tone) {
    var el = document.createElement('div');
    el.className = 'flex items-center gap-3 bg-slate-950 text-white text-[14px] px-4 py-3 rounded shadow-lg max-w-sm';
    el.innerHTML = '<span class="w-1.5 h-1.5 rounded-full ' + (tone === 'error' ? 'bg-red-400' : tone === 'warn' ? 'bg-amber-400' : 'bg-emerald-400') + '"></span><span>' + CF.esc(msg) + '</span>';
    document.getElementById('cf-toasts').appendChild(el);
    setTimeout(function () { el.remove(); }, 3200);
  };

  function overlay(html, onKeyClose) {
    var root = document.getElementById('cf-modal-root');
    var wrap = document.createElement('div');
    wrap.innerHTML = html;
    var box = wrap.firstChild;
    root.appendChild(box);
    function close() { box.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    return { box: box, close: close };
  }
  CF.modal = function (o) {
    var html = '<div class="fixed inset-0 z-[80] flex items-start sm:items-center justify-center p-4 overflow-y-auto" style="background:rgba(15,27,45,.4)">' +
      '<div role="dialog" aria-modal="true" class="bg-white rounded border border-line shadow-xl w-full ' + (o.wide ? 'max-w-3xl' : 'max-w-lg') + ' my-8">' +
      '<div class="flex items-start justify-between gap-4 px-5 pt-5"><div><h2 class="text-[17px] font-semibold text-slate-950">' + o.title + '</h2>' + (o.subtitle ? '<p class="text-[13px] text-mute mt-0.5">' + o.subtitle + '</p>' : '') + '</div>' +
      '<button type="button" data-close class="p-1 -mr-1 text-mute hover:text-slate-950" aria-label="Close"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="2" d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="px-5 py-4 text-[14px]">' + (o.body || '') + '</div>' +
      (o.actions !== false ? '<div class="flex justify-end gap-2 px-5 pb-5">' + (o.actions || (ui.btn('Cancel', { data: 'data-close' }) + ui.btn(o.confirmLabel || 'Save', { kind: o.danger ? 'danger' : 'primary', data: 'data-confirm' }))) + '</div>' : '') +
      '</div></div>';
    var m = overlay(html);
    m.box.addEventListener('click', function (e) {
      if (e.target === m.box || e.target.closest('[data-close]')) m.close();
      if (e.target.closest('[data-confirm]')) { var r = o.onConfirm ? o.onConfirm(m.box) : true; if (r !== false) m.close(); }
    });
    if (o.mount) o.mount(m.box, m.close);
    return { el: m.box, close: m.close };
  };
  CF.confirm = function (title, text, label, onYes, danger) { return CF.modal({ title: title, body: '<p class="text-slate-700">' + text + '</p>', confirmLabel: label || 'Confirm', danger: danger, onConfirm: function () { onYes(); } }); };

  CF.drawer = function (o) {
    var html = '<div class="fixed inset-0 z-[75] flex justify-end" style="background:rgba(15,27,45,.25)">' +
      '<aside role="dialog" aria-modal="true" class="bg-white h-full w-full ' + (o.wide ? 'max-w-[720px]' : 'max-w-[520px]') + ' border-l border-line shadow-2xl flex flex-col">' +
      '<div class="flex items-start justify-between gap-4 px-6 py-5 border-b border-line"><div class="min-w-0">' + (o.eyebrow ? '<p class="text-[12px] font-medium text-mute mb-1">' + o.eyebrow + '</p>' : '') + '<h2 class="text-[18px] font-semibold text-slate-950">' + o.title + '</h2>' + (o.subtitle ? '<p class="text-[13px] text-mute mt-0.5">' + o.subtitle + '</p>' : '') + '</div>' +
      '<button type="button" data-close class="p-1 -mr-1 text-mute hover:text-slate-950" aria-label="Close"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="2" d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="flex-1 overflow-y-auto px-6 py-5 text-[14px]">' + (o.body || '') + '</div>' +
      (o.footer ? '<div class="px-6 py-4 border-t border-line flex justify-end gap-2 bg-wash">' + o.footer + '</div>' : '') +
      '</aside></div>';
    var m = overlay(html);
    function close() { m.close(); if (o.onClose) o.onClose(); }
    m.box.addEventListener('click', function (e) { if (e.target === m.box || e.target.closest('[data-close]')) close(); });
    if (o.mount) o.mount(m.box, close);
    return { el: m.box, close: close };
  };

  CF.route = function (pattern, render, opts) {
    var keys = [];
    if (pattern === '*') { routes.push({ pattern: pattern, re: /$^/, keys: keys, render: render, opts: opts || {} }); return; }
    var re = new RegExp('^' + pattern.replace(/\//g, '\\/').replace(/:(\w+)/g, function (_, k) { keys.push(k); return '([^/]+)'; }) + '\\/?$');
    routes.push({ pattern: pattern, re: re, keys: keys, render: render, opts: opts || {} });
  };
  CF.routes = function () { return routes; };
  CF.go = function (path) { if (location.hash === '#' + path) render(); else location.hash = path; };
  CF.path = function () { var h = location.hash.replace(/^#/, '') || '/'; return h.split('?')[0]; };
  CF.query = function () { var q = (location.hash.split('?')[1] || ''); var o = {}; q.split('&').forEach(function (p) { if (!p) return; var kv = p.split('='); o[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); }); return o; };
  CF.setQuery = function (patch) { var q = CF.query(); for (var k in patch) { if (patch[k] == null || patch[k] === '') delete q[k]; else q[k] = patch[k]; } var s = Object.keys(q).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&'); history.replaceState(null, '', '#' + CF.path() + (s ? '?' + s : '')); };

  function icon(name, cls) {
    if (name === 'dots') return '<svg class="' + (cls || 'w-[18px] h-[18px]') + ' shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
    var p = {
      overview: 'M4 5a1 1 0 011-1h5v7H4V5zm10-1h5a1 1 0 011 1v4h-6V4zM4 13h6v7H5a1 1 0 01-1-1v-6zm10-2h6v8a1 1 0 01-1 1h-5v-9z',
      review: 'M9 12l2 2 4-4M7.8 4.7a3.4 3.4 0 001.9-.8 3.4 3.4 0 014.4 0 3.4 3.4 0 001.9.8 3.4 3.4 0 013.1 3.1c.1.7.3 1.4.8 1.9a3.4 3.4 0 010 4.4 3.4 3.4 0 00-.8 1.9 3.4 3.4 0 01-3.1 3.1 3.4 3.4 0 00-1.9.8 3.4 3.4 0 01-4.4 0 3.4 3.4 0 00-1.9-.8 3.4 3.4 0 01-3.1-3.1 3.4 3.4 0 00-.8-1.9 3.4 3.4 0 010-4.4 3.4 3.4 0 00.8-1.9 3.4 3.4 0 013.1-3.1z',
      ledger: 'M4 6h16M4 10h16M4 14h16M4 18h10',
      accounts: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
      reports: 'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.6a1 1 0 01.7.3l5.4 5.4a1 1 0 01.3.7V19a2 2 0 01-2 2z',
      planning: 'M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z',
      team: 'M17 20h5v-2a3 3 0 00-5.4-1.8M17 20H7m10 0v-2c0-.7-.1-1.3-.4-1.8M7 20H2v-2a3 3 0 015.4-1.8M7 20v-2c0-.7.1-1.3.4-1.8m0 0a5 5 0 019.2 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
      settings: 'M10.3 4.3c.4-1.7 2.9-1.7 3.4 0a1.7 1.7 0 002.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 001 2.5c1.8.4 1.8 2.9 0 3.4a1.7 1.7 0 00-1 2.6c.9 1.5-.9 3.3-2.4 2.4a1.7 1.7 0 00-2.6 1c-.4 1.8-2.9 1.8-3.4 0a1.7 1.7 0 00-2.5-1c-1.6.9-3.3-.9-2.4-2.4a1.7 1.7 0 00-1.1-2.6c-1.7-.4-1.7-2.9 0-3.4a1.7 1.7 0 001.1-2.5c-.9-1.6.8-3.3 2.4-2.4a1.7 1.7 0 002.5-1.1zM15 12a3 3 0 11-6 0 3 3 0 016 0z',
      gauge: 'M12 14l3.5-3.5M3 13a9 9 0 1118 0M5.6 19h12.8',
      card: 'M3 10h18M7 15h2m-4 4h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
      inbox: 'M4 13h4l1.5 3h5L16 13h4M4 13l2.4-7.2A1 1 0 017.3 5h9.4a1 1 0 01.9.8L20 13v5a1 1 0 01-1 1H5a1 1 0 01-1-1v-5z',
      plug: 'M9 3v4m6-4v4M7 7h10v4a5 5 0 01-10 0V7zm5 9v5',
      coin: 'M12 21a9 9 0 100-18 9 9 0 000 18zm0-14v10m3-8.5c-.6-.9-1.7-1.5-3-1.5-1.9 0-3 1-3 2.3 0 3.2 6 1.6 6 4.6 0 1.3-1.2 2.3-3 2.3-1.4 0-2.6-.6-3.2-1.6',
      scale: 'M12 3v18m-7 0h14M5 7h14M5 7l-3 7a3 3 0 006 0L5 7zm14 0l-3 7a3 3 0 006 0l-3-7z',
      audit: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 7h6m-6 4h4',
      sliders: 'M4 6h10m4 0h2M4 12h4m4 0h8M4 18h12m4 0h0M14 4v4M8 10v4M16 16v4',
      users: 'M12 4.4a4 4 0 110 5.3M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.2M13 7a4 4 0 11-8 0 4 4 0 018 0z',
      megaphone: 'M11 5.9V19.2a1.8 1.8 0 01-3.4.7l-2.2-6.3M18 13a3 3 0 100-6M5.4 13.6A4 4 0 017 6h1.8c4 0 7.5-1.2 9.2-3v16c-1.7-1.8-5.2-3-9.2-3H7c-.6 0-1.1-.1-1.6-.4z',
      pulse: 'M3 12h4l3-8 4 16 3-8h4',
      search: 'M21 21l-5.2-5.2M17 10a7 7 0 11-14 0 7 7 0 0114 0z',
      help: 'M8.2 9a4 4 0 017.6 1c0 2-3 3-3 3m.1 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
      chevron: 'M19 9l-7 7-7-7',
      logout: 'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
      lock: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z',
      check: 'M5 13l4 4L19 7',
      external: 'M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14',
      download: 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4',
      plus: 'M12 4v16m8-8H4',
      copy: 'M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z',
      refresh: 'M4 4v5h.6m15.4 2A8 8 0 004.6 9m0 0H9m11 11v-5h-.6m0 0a8 8 0 01-15.4-2m15.4 2H15',
      filter: 'M3 4h18l-7 8.5V19l-4 2v-8.5L3 4z',
      dots: 'M5 12h.01M12 12h.01M19 12h.01'
    }[name] || '';
    return '<svg class="' + (cls || 'w-[18px] h-[18px]') + ' shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="' + p + '"/></svg>';
  }
  CF.icon = icon;

  CF.menu = function (anchor, items, o) {
    o = o || {};
    document.querySelectorAll('[data-cf-menu]').forEach(function (m) { m.remove(); });
    var r = anchor.getBoundingClientRect();
    var el = document.createElement('div');
    el.setAttribute('data-cf-menu', '');
    el.className = 'fixed z-[70] bg-white border border-line rounded shadow-lg py-1 text-[14px] min-w-[200px]';
    el.style.top = (r.bottom + 6) + 'px';
    if (o.alignLeft) el.style.left = r.left + 'px'; else el.style.right = Math.max(8, window.innerWidth - r.right) + 'px';
    el.innerHTML = items.map(function (it, i) {
      if (it === '-') return '<div class="my-1 border-t border-line"></div>';
      if (it.header) return '<p class="px-3 pt-2 pb-1 text-[12px] text-mute">' + it.header + '</p>';
      return '<button type="button" data-i="' + i + '" class="w-full text-left px-3 py-2 hover:bg-wash flex items-center justify-between gap-6 ' + (it.danger ? 'text-red-700' : 'text-slate-950') + (it.active ? ' font-semibold' : '') + '"' + (it.disabled ? ' disabled style="opacity:.5"' : '') + '><span>' + it.label + '</span>' + (it.meta ? '<span class="text-[12px] text-mute">' + it.meta + '</span>' : '') + '</button>';
    }).join('');
    document.body.appendChild(el);
    setTimeout(function () {
      function off(e) { if (!el.contains(e.target)) { el.remove(); document.removeEventListener('click', off); } }
      document.addEventListener('click', off);
    }, 0);
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (!b) return; el.remove(); var it = items[+b.getAttribute('data-i')]; if (it && it.onClick) it.onClick(); });
    return el;
  };

  CF.palette = function () {
    var items = [];
    [['Overview', '/overview'], ['Review queue', '/review'], ['Transactions', '/transactions'], ['Accounts', '/accounts'], ['Add an account', '/accounts/add'], ['Reports', '/reports'], ['Form 8949', '/reports/8949'], ['Schedule D', '/reports/schedule-d'], ['1099-DA reconciliation', '/reports/1099-da'], ['CPA package', '/reports/package'], ['Planning', '/planning'], ['Team & access', '/settings/team'], ['Tax profile', '/settings/tax-profile'], ['Billing', '/settings/billing']].forEach(function (p) { items.push({ label: p[0], meta: 'Go to', href: p[1] }); });
    CF.db.accounts.forEach(function (a) { items.push({ label: a.name, meta: 'Account', href: '/accounts/' + a.id }); });
    CF.db.transactions.slice(-400).forEach(function (t) { items.push({ label: CF.tax.CATEGORIES[t.category] + ' · ' + CF.num(t.amount, 6) + ' ' + t.asset, meta: CF.date(t.date) + ' · ' + (CF.account(t.accountId) || {}).name, href: '/transactions/' + t.id, tx: true }); });
    document.querySelectorAll('[data-cf-palette]').forEach(function (x) { x.remove(); });
    var wrap = document.createElement('div');
    wrap.setAttribute('data-cf-palette', '');
    wrap.className = 'fixed inset-0 z-[85] flex justify-center px-4 pt-[12vh]';
    wrap.style.background = 'rgba(15,27,45,.25)';
    wrap.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Search" class="w-full max-w-[600px] h-fit bg-white border border-line rounded shadow-2xl overflow-hidden">' +
      '<div class="flex items-center gap-2.5 px-4 border-b border-line">' + icon('search', 'w-4 h-4 text-mute') + '<input data-q class="flex-1 h-12 text-[14px] text-slate-950 outline-none bg-transparent" placeholder="Search pages, accounts, assets or dates" autocomplete="off"><kbd class="text-[11px] text-mute border border-line rounded px-1.5">Esc</kbd></div>' +
      '<ul data-res class="max-h-[360px] overflow-y-auto py-1.5"></ul></div>';
    document.getElementById('cf-modal-root').appendChild(wrap);
    var q = wrap.querySelector('[data-q]'), res = wrap.querySelector('[data-res]');
    var sel = 0, list = [];
    function close() { wrap.remove(); document.removeEventListener('keydown', onKey, true); }
    function go(i) { var it = list[i]; if (!it) return; close(); location.hash = it.href; }
    function draw() {
      var s2 = q.value.trim().toLowerCase();
      list = items.filter(function (i) { return !s2 ? !i.tx : (i.label + ' ' + i.meta).toLowerCase().indexOf(s2) >= 0; }).slice(0, 12);
      if (sel >= list.length) sel = 0;
      res.innerHTML = list.map(function (i, n) { return '<li><button type="button" data-i="' + n + '" class="w-full flex items-center justify-between gap-4 px-4 py-2 text-left text-[13px] ' + (n === sel ? 'bg-wash' : 'hover:bg-wash') + '"><span class="text-slate-950 truncate">' + CF.esc(i.label) + '</span><span class="text-[12px] text-mute whitespace-nowrap">' + CF.esc(i.meta) + '</span></button></li>'; }).join('') || '<li class="px-4 py-6 text-center text-[13px] text-mute">No results</li>';
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(list.length - 1, sel + 1); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); go(sel); }
    }
    document.addEventListener('keydown', onKey, true);
    q.addEventListener('input', function () { sel = 0; draw(); });
    res.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b) go(+b.getAttribute('data-i')); });
    wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) close(); });
    draw();
    setTimeout(function () { q.focus(); }, 10);
    var m = { el: wrap, close: close };
    return m;
  };

  CF.layouts = {};
  CF.layouts.bare = function (html) { return html; };

  CF.publicHeader = function () {
    var me = CF.me();
    var path = CF.path();
    function dd(label, key, items) {
      return '<div class="relative group"><button type="button" class="flex items-center gap-1 py-5 hover:text-slate-950' + (path.indexOf('/' + key) === 0 ? ' text-slate-950' : '') + '">' + label + icon('chevron', 'w-3.5 h-3.5') + '</button>' +
        '<div class="hidden group-hover:block absolute left-0 top-full -mt-1 w-72 bg-white border border-line rounded shadow-lg p-2">' + items.map(function (i) { return '<a href="' + i[1] + '" class="block px-3 py-2 rounded hover:bg-wash"><span class="block text-[14px] font-medium text-slate-950">' + i[0] + '</span><span class="block text-[12px] text-mute">' + i[2] + '</span></a>'; }).join('') + '</div></div>';
    }
    return '<header class="border-b border-line bg-white sticky top-0 z-40"><div class="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between gap-6">' +
      '<div class="flex items-center gap-10"><a href="#/" class="font-head text-[20px] font-bold text-slate-950 tracking-tight">CoinFetchr</a>' +
      '<nav class="hidden lg:flex items-center gap-7 text-[14px] font-medium text-slate-600">' +
      '<a href="#/product" class="hover:text-slate-950' + (path === '/product' ? ' text-slate-950' : '') + '">Product</a>' +
      dd('Solutions', 'solutions', [['Individuals', '#/solutions/individuals', 'File your own return with confidence'], ['Accountants & CPA firms', '#/solutions/accountants', 'Client workspaces, review and sign-off'], ['Businesses', '#/solutions/businesses', 'Treasury, controls and audit trail']]) +
      '<a href="#/pricing" class="hover:text-slate-950' + (path === '/pricing' ? ' text-slate-950' : '') + '">Pricing</a>' +
      '<a href="#/security" class="hover:text-slate-950' + (path === '/security' ? ' text-slate-950' : '') + '">Security</a>' +
      dd('Resources', 'resources', [['Form 1099-DA guide', '#/resources/1099-da', 'What brokers report and how to reconcile'], ['Integrations', '#/integrations', 'Exchanges, blockchains and CSV'], ['FAQ', '#/faq', 'Answers to common questions']]) +
      '</nav></div>' +
      '<div class="flex items-center gap-2 text-[14px] font-medium">' +
      CF.themeButton('p-2') +
      (me ? '<a href="#/overview" class="bg-slate-950 hover:bg-slate-800 text-white px-4 py-2 rounded">Open app</a>' :
        '<a href="#/auth/login" class="hidden sm:inline-block px-3 py-2 text-slate-700 hover:text-slate-950">Sign in</a><a href="#/contact-us" class="hidden md:inline-block border border-line hover:border-slate-400 text-slate-950 px-4 py-2 rounded">Talk to sales</a><a href="#/auth/signup" class="bg-slate-950 hover:bg-slate-800 text-white px-4 py-2 rounded">Start free</a>') +
      '<button type="button" data-toggle="pub-menu" class="lg:hidden p-2 -mr-2 text-slate-950" aria-label="Open menu"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg></button></div></div>' +
      '<nav id="pub-menu" class="lg:hidden hidden border-t border-line"><div class="max-w-7xl mx-auto px-5 py-2 grid divide-y divide-line text-[14px] font-medium">' +
      [['#/product', 'Product'], ['#/solutions/individuals', 'For individuals'], ['#/solutions/accountants', 'For accountants'], ['#/solutions/businesses', 'For businesses'], ['#/pricing', 'Pricing'], ['#/security', 'Security'], ['#/resources/1099-da', '1099-DA guide'], ['#/integrations', 'Integrations'], ['#/faq', 'FAQ'], ['#/contact-us', 'Talk to sales'], ['#/auth/login', 'Sign in']].map(function (l) { return '<a href="' + l[0] + '" class="py-2.5">' + l[1] + '</a>'; }).join('') + '</div></nav></header>';
  };
  CF.publicFooter = function () {
    function col(title, links) { return '<div><p class="font-medium text-slate-950 mb-3">' + title + '</p><ul class="space-y-2 text-mute">' + links.map(function (l) { return '<li><a href="' + l[1] + '" class="hover:text-slate-950">' + l[0] + '</a></li>'; }).join('') + '</ul></div>'; }
    return '<footer class="bg-wash border-t border-line text-[14px]"><div class="max-w-7xl mx-auto px-5 pt-14 pb-8">' +
      '<div class="grid grid-cols-2 md:grid-cols-6 gap-8 pb-10 border-b border-line"><div class="col-span-2"><p class="font-head text-[20px] font-bold text-slate-950">CoinFetchr</p><p class="mt-3 max-w-xs text-mute">Crypto tax reporting and 1099-DA reconciliation for individuals, accountants and finance teams.</p></div>' +
      col('Product', [['Overview', '#/product'], ['Pricing', '#/pricing'], ['Integrations', '#/integrations'], ['Security', '#/security']]) +
      col('Solutions', [['Individuals', '#/solutions/individuals'], ['Accountants & CPAs', '#/solutions/accountants'], ['Businesses', '#/solutions/businesses']]) +
      col('Resources', [['1099-DA guide', '#/resources/1099-da'], ['FAQ', '#/faq'], ['Changelog', '#/changelog'], ['About', '#/about-us'], ['Contact', '#/contact-us']]) +
      col('Legal', [['Privacy Policy', '#/privacy-policy'], ['Terms of Service', '#/terms-and-conditions'], ['Subprocessors', '#/subprocessors']]) + '</div>' +
      '<div class="pt-6 flex flex-col sm:flex-row justify-between gap-2 text-[13px] text-mute"><p>© 2026 CoinFetchr. All rights reserved.</p><p>CoinFetchr provides tax reports, not tax, legal or investment advice.</p></div></div></footer>';
  };
  CF.layouts.public = function (html) { return CF.publicHeader() + '<main>' + html + '</main>' + CF.publicFooter(); };

  CF.layouts.auth = function (html) {
    return '<div class="min-h-screen bg-wash flex flex-col"><header class="h-16 flex items-center justify-between max-w-6xl w-full mx-auto px-5"><a href="#/" class="font-head text-[20px] font-bold text-slate-950 tracking-tight">CoinFetchr</a><a href="#/contact-us" class="text-[14px] text-mute hover:text-slate-950">Need help?</a></header>' +
      '<main class="flex-1 flex items-start sm:items-center justify-center px-4 py-10"><div class="w-full max-w-[420px]">' + html + '</div></main>' +
      '<footer class="text-center text-[12px] text-mute py-6">© 2026 CoinFetchr · <a href="#/privacy-policy" class="hover:text-slate-950">Privacy</a> · <a href="#/terms-and-conditions" class="hover:text-slate-950">Terms</a></footer></div>';
  };

  CF.reviewCount = function () { try { return CF.tax.review(CF.year()).length; } catch (e) { return 0; } };

  CF.layouts.app = function (html) {
    var me = CF.me();
    var path = CF.path();
    var sec = path.split('/')[1];
    if (sec === 'admin') sec = path.split('/')[2] || 'dashboard';
    if (path.indexOf('/settings/team') === 0) sec = 'team';
    var ws = CF.workspace();
    var year = CF.year();
    var yrs = CF.years();
    var yInfo = yrs.find(function (y) { return y.year === year; });
    var rc = CF.reviewCount();
    var plan = CF.plan(), used = CF.usage(), pct = Math.round(used / plan.limit * 100);
    function link(href, key, label, ic, count) {
      var on = sec === key;
      return '<a href="#' + href + '" class="flex items-center gap-3 px-3 py-[7px] rounded text-[14px] ' + (on ? 'bg-slate-100 text-slate-950 font-semibold' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950 font-medium') + '">' + icon(ic) + '<span class="flex-1">' + label + '</span>' + (count ? '<span class="text-[12px] num ' + (key === 'review' ? 'bg-amber-100 text-amber-900' : 'text-mute') + ' px-1.5 rounded">' + count + '</span>' : '') + '</a>';
    }
    var banner = '';
    var imp = CF.db.ui.impersonating;
    if (imp) banner = '<div class="bg-red-700 text-white text-[13px] px-5 py-2 flex flex-wrap items-center justify-between gap-2"><span><strong>Support session:</strong> ' + (imp.edit ? 'editing' : 'viewing') + ' as ' + CF.esc(imp.name) + ' (' + CF.esc(imp.email) + ') · ' + (imp.edit ? 'can edit with their consent' : 'read only') + ' · reason: ' + CF.esc(imp.reason) + ' · recorded in the audit log</span><button type="button" data-endimp class="underline underline-offset-2 font-semibold">End session</button></div>';
    else if (CF.readOnly()) banner = '<div class="bg-slate-950 text-white text-[13px] px-5 py-2 flex flex-wrap items-center justify-between gap-2"><span>You are viewing <strong>' + CF.esc(ws.name) + '</strong> as an accountant · ' + (ws.access === 'VIEW_EXPORT' ? 'View & export' : 'View only') + ' access. Editing is disabled.</span><button type="button" data-ws="self" class="underline underline-offset-2">Back to my workspace</button></div>';
    else if (pct >= 80 && !(pct < 100 && CF.db.ui.dismissedUsage)) {
      var full = pct >= 100;
      banner = '<div class="' + (full ? 'bg-red-50 text-red-900 border-red-200' : 'bg-amber-50 text-amber-900 border-amber-200') + ' border-b text-[13px] px-5 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><span class="min-w-0">' +
        (full ? '<strong>Transaction limit reached.</strong> Your account has ' + CF.int(used) + ' transactions; the ' + CF.esc(plan.name) + ' plan includes ' + CF.int(plan.limit) + '. New transactions are not imported and downloads are paused.'
          : '<strong>Approaching your transaction limit.</strong> ' + CF.int(used) + ' of ' + CF.int(plan.limit) + ' transactions used (' + pct + '%) on the ' + CF.esc(plan.name) + ' plan.') +
        '</span><span class="flex items-center gap-3 shrink-0"><button type="button" data-upgrade class="font-semibold underline underline-offset-2">' + (full ? 'Upgrade plan' : 'See plans') + '</button>' +
        (full ? '' : '<button type="button" data-dismiss-usage class="opacity-70 hover:opacity-100" aria-label="Dismiss">' + icon('plus', 'w-4 h-4 rotate-45') + '</button>') + '</span></div>';
    }
    else {
      var ann = CF.db.announcements.filter(function (a) { return a.active && (!CF.annVisible || CF.annVisible(a)); })[0];
      if (ann && !CF.db.ui.dismissedAnnouncement) banner = '<div class="' + (ann.type === 'WARNING' ? 'bg-amber-50 text-amber-900 border-amber-200' : 'bg-wash text-slate-700 border-line') + ' border-b text-[13px] px-5 py-1.5 flex items-center justify-between gap-4"><span class="min-w-0 truncate" title="' + CF.esc(ann.message) + '">' + CF.esc(ann.message) + '</span><button type="button" data-dismiss-ann class="text-mute hover:text-slate-950" aria-label="Dismiss">' + icon('plus', 'w-4 h-4 rotate-45') + '</button></div>';
    }
    return '<div class="min-h-screen bg-white">' +
      '<header class="h-14 bg-white border-b border-line flex items-center gap-3 px-4 sticky top-0 z-40">' +
      '<button type="button" data-toggle-side class="lg:hidden p-1.5 text-slate-950" aria-label="Menu"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg></button>' +
      '<a href="#/overview" class="font-head text-[18px] font-bold text-slate-950 tracking-tight lg:w-[204px] shrink-0">CoinFetchr</a>' +
      '<button type="button" data-ws-menu class="hidden md:flex items-center gap-2 px-2.5 py-1.5 rounded hover:bg-slate-100 text-[14px] min-w-0"><span class="w-6 h-6 rounded bg-slate-950 text-white text-[11px] font-semibold flex items-center justify-center shrink-0">' + CF.esc(ws.name.split(' ').map(function (s) { return s[0]; }).join('').slice(0, 2)) + '</span><span class="font-medium text-slate-950 truncate">' + CF.esc(ws.name) + '</span><span class="text-mute hidden xl:inline">· ' + ws.kind + '</span>' + icon('chevron', 'w-3.5 h-3.5 text-mute') + '</button>' +
      '<div class="flex-1"></div>' +
      '<button type="button" data-palette class="hidden md:flex items-center gap-2 w-[280px] px-3 py-1.5 rounded border border-line text-[13px] text-mute hover:border-slate-400">' + icon('search', 'w-4 h-4') + '<span class="flex-1 text-left">Search</span><kbd class="text-[11px] border border-line rounded px-1">Ctrl K</kbd></button>' +
      '<button type="button" data-year-menu class="flex items-center gap-2 px-2.5 py-1.5 rounded border border-line hover:border-slate-400 text-[14px]"><span class="text-mute hidden sm:inline">Tax year</span><span class="font-semibold text-slate-950 num">' + year + '</span>' + (yInfo.state === 'FILED' ? '<span class="hidden sm:inline">' + ui.tag('Filed', 'neutral') + '</span>' : '') + icon('chevron', 'w-3.5 h-3.5 text-mute') + '</button>' +
      CF.themeButton('p-1.5') +
      '<button type="button" data-bell class="relative p-1.5 text-mute hover:text-slate-950" title="Notifications" aria-label="Notifications"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0a3 3 0 11-6 0"/></svg>' + (CF.unreadCount && CF.unreadCount() ? '<span class="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-em text-white text-[10px] font-semibold leading-4 text-center">' + CF.unreadCount() + '</span>' : '') + '</button>' +
      '<a href="#/faq" class="hidden sm:flex p-1.5 text-mute hover:text-slate-950" title="Help">' + icon('help') + '</a>' +
      '<button type="button" data-user-menu class="relative w-8 h-8 rounded-full bg-em text-white text-[12px] font-semibold flex items-center justify-center" title="' + CF.esc(me.email) + '">' + CF.esc(me.firstName[0] + me.lastName[0]) + (CF.newsUnread && CF.newsUnread() ? '<span data-newsdot class="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-sky-500 ring-2 ring-white"></span>' : '') + '</button>' +
      '</header>' + banner +
      '<div class="lg:flex">' +
      '<aside id="app-side" class="hidden lg:flex lg:flex-col w-[236px] shrink-0 border-r border-line bg-white lg:sticky lg:top-14 lg:h-[calc(100vh-56px)] z-30">' +
      '<nav class="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">' +
      link('/overview', 'overview', 'Overview', 'overview') + link('/review', 'review', 'Review', 'review', rc) + link('/transactions', 'transactions', 'Transactions', 'ledger') + link('/accounts', 'accounts', 'Accounts', 'accounts') + link('/reports', 'reports', 'Reports', 'reports') + link('/planning', 'planning', 'Planning', 'planning') +
      '<div class="pt-5 pb-1 px-3 text-[12px] font-medium text-mute">Workspace</div>' + (CF.db.workspaces.some(function (w) { return w.kind === 'Client'; }) ? link('/clients', 'clients', 'Clients', 'users') : '') + link('/settings/team', 'team', 'Team & access', 'team') + link('/activity', 'activity', 'Activity log', 'audit') + link('/settings/profile', 'settings', 'Settings', 'settings') +
      (CF.isAdmin() ? '<div class="pt-5 pb-1 px-3 text-[12px] font-medium text-mute">Administration</div>' + link('/admin', 'dashboard', 'Admin overview', 'gauge') + link('/admin/search', 'search', 'Search', 'search') + link('/admin/users', 'users', 'Users', 'users') + link('/admin/support', 'support', 'Support', 'inbox', CF.db.admin ? CF.db.admin.tickets.filter(function (t) { return t.status === 'OPEN'; }).length : 4) + link('/admin/health', 'health', 'Customer health', 'pulse') + link('/admin/escalations', 'escalations', 'Escalations', 'review', CF.db.admin4 ? CF.db.admin4.escalations.filter(function (e) { return e.status !== 'RESOLVED'; }).length : 2) + link('/admin/recovery', 'recovery', 'Account recovery', 'lock', CF.recoveryPending ? CF.recoveryPending() : 0) + link('/admin/feedback', 'feedback', 'Feedback', 'inbox') + link('/admin/privacy', 'privacy', 'Privacy requests', 'lock') + link('/admin/leads', 'leads', 'Leads', 'inbox', CF.db.admin5 ? CF.db.admin5.leads.filter(function (l) { return l.status === 'NEW'; }).length : 2) + link('/admin/firms', 'firms', 'Firms & partners', 'team') +
        '<div class="pt-5 pb-1 px-3 text-[12px] font-medium text-mute">Revenue</div>' + link('/admin/analytics', 'analytics', 'Revenue & growth', 'planning') + link('/admin/subscriptions', 'subscriptions', 'Subscriptions', 'card') + link('/admin/contracts', 'contracts', 'Business contracts', 'ledger') + link('/admin/payouts', 'payouts', 'Partner payouts', 'card') + link('/admin/costs', 'costs', 'Cost per user', 'scale') + link('/admin/attribution', 'attribution', 'Attribution', 'planning') + link('/admin/onboarding', 'onboarding', 'Setup questions', 'review') + link('/admin/weekly-report', 'weekly-report', 'Weekly report', 'inbox') + link('/admin/cancellations', 'cancellations', 'Cancellations', 'review') + link('/admin/billing', 'billing', 'Billing operations', 'reports') + link('/admin/invoices', 'invoices', 'Invoices', 'ledger') + link('/admin/plans', 'plans', 'Plans & pricing', 'ledger') +
        '<div class="pt-5 pb-1 px-3 text-[12px] font-medium text-mute">Quality</div>' + link('/admin/data-quality', 'data-quality', 'Data quality', 'check') + link('/admin/1099-da', '1099-da', '1099-DA differences', 'scale') + link('/admin/tests', 'tests', 'Tax test cases', 'review') + link('/admin/report-builds', 'report-builds', 'Report builds', 'reports') +
        '<div class="pt-5 pb-1 px-3 text-[12px] font-medium text-mute">Platform</div>' + link('/admin/ops', 'ops', 'Sync operations', 'pulse') + link('/admin/jobs', 'jobs', 'Scheduled jobs', 'refresh') + link('/admin/integrations', 'integrations', 'Integrations', 'plug') + link('/admin/integration-requests', 'integration-requests', 'Integration requests', 'plus') + link('/admin/webhooks', 'webhooks', 'Webhooks', 'refresh') + link('/admin/classification', 'classification', 'Classification rules', 'filter') + link('/admin/feature-requests', 'feature-requests', 'Feature requests', 'plus') + link('/admin/rate-limits', 'rate-limits', 'Rate limits', 'sliders') + link('/admin/backups', 'backups', 'Backups', 'download') + link('/admin/import-templates', 'import-templates', 'Import templates', 'download') + link('/admin/tokens', 'tokens', 'Tokens & prices', 'coin') + link('/admin/tax-rules', 'tax-rules', 'Tax rules', 'scale') + link('/admin/tax-year', 'tax-year', 'New tax year', 'planning') + link('/admin/engine', 'engine', 'Engine releases', 'refresh') + link('/admin/logs', 'logs', 'Logs', 'search') + link('/admin/status', 'status', 'Status page', 'overview') +
        '<div class="pt-5 pb-1 px-3 text-[12px] font-medium text-mute">Governance</div>' + link('/admin/announcements', 'announcements', 'Announcements', 'megaphone') + link('/admin/changelog', 'changelog', 'Changelog', 'ledger') + link('/admin/messages', 'messages', 'Messages', 'megaphone') + link('/admin/emails', 'emails', 'Emails', 'inbox') + link('/admin/content', 'content', 'Content', 'reports') + link('/admin/pages', 'pages', 'Website pages', 'overview') + link('/admin/translations', 'translations', 'Translations', 'megaphone') + link('/admin/suppression', 'suppression', 'Blocked emails', 'inbox') + link('/admin/risk', 'risk', 'Risk & fraud', 'lock') + link('/admin/approvals', 'approvals', 'Approvals', 'review', CF.db.admin2 ? CF.db.admin2.approvals.filter(function (a) { return a.status === 'PENDING'; }).length : 1) + link('/admin/audit', 'audit', 'Audit log', 'audit') + link('/admin/system', 'system', 'System settings', 'sliders') +
        '<div class="pt-5 pb-1 px-3 text-[12px] font-medium text-mute">Compliance</div>' + link('/admin/legal-requests', 'legal-requests', 'Legal requests', 'scale') + link('/admin/incidents', 'incidents', 'Security incidents', 'lock') + link('/admin/consent', 'consent', 'Cookie consent', 'check') + link('/admin/subprocessors', 'subprocessors', 'Subprocessors', 'team') : '') +
      '</nav>' +
      '<div class="px-5 py-4 border-t border-line text-[12px]"><div class="flex justify-between"><span class="text-slate-950 font-medium">' + plan.name + ' plan</span><a href="#/settings/billing" class="text-mute hover:text-slate-950">Manage</a></div><div class="mt-2">' + ui.progress(pct, pct >= 90 ? 'warn' : null) + '</div><p class="mt-1.5 text-mute num">' + CF.int(used) + ' of ' + CF.int(plan.limit) + ' transactions</p></div>' +
      '</aside>' +
      '<main class="flex-1 min-w-0 px-5 py-8 lg:px-10"><div class="max-w-[2400px]">' + html + '</div></main></div></div>';
  };

  function protoBar() {
    var me = CF.me();
    return '<div id="proto-bar" class="fixed bottom-4 left-4 z-[85] text-[12px]" style="font-family:system-ui,sans-serif">' +
      '<details class="bg-slate-950 text-white rounded shadow-lg"><summary class="cursor-pointer list-none px-3 py-2 font-semibold flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-emerald-400"></span>Prototype</summary>' +
      '<div class="px-3 pb-3 pt-1 space-y-1 w-60">' +
      '<p class="text-slate-400 pb-1">Mock data, saved in this browser.</p>' +
      '<button type="button" data-proto="theme" class="block w-full text-left px-2 py-1.5 rounded hover:bg-white/10">' + (CF.isDark() ? 'Light mode' : 'Dark mode') + '</button>' +
      (me ? '<button type="button" data-proto="role" class="block w-full text-left px-2 py-1.5 rounded hover:bg-white/10">View as ' + (me.role === 'ADMIN' ? 'regular user' : 'admin') + '</button><button type="button" data-proto="logout" class="block w-full text-left px-2 py-1.5 rounded hover:bg-white/10">Log out</button>' :
        '<button type="button" data-proto="login" class="block w-full text-left px-2 py-1.5 rounded hover:bg-white/10">Skip login (demo user)</button>') +
      (me ? '<button type="button" data-proto="usage" class="block w-full text-left px-2 py-1.5 rounded hover:bg-white/10">Plan usage: ' + ({ near: 'near limit', over: 'over limit' }[CF.db.ui.usageSim] || 'normal') + '</button>' : '') +
      '<button type="button" data-proto="reset" class="block w-full text-left px-2 py-1.5 rounded hover:bg-white/10">Reset demo data</button>' +
      '<a href="#/sitemap" class="block px-2 py-1.5 rounded hover:bg-white/10">All screens</a></div></details></div>';
  }

  function render() {
    var path = CF.path(), query = CF.query();
    var match = null, params = {};
    for (var i = 0; i < routes.length; i++) {
      var m = routes[i].re.exec(path);
      if (m) { match = routes[i]; routes[i].keys.forEach(function (k, j) { params[k] = decodeURIComponent(m[j + 1]); }); break; }
    }
    if (!match) match = routes.find(function (r) { return r.pattern === '*'; });
    var o = match.opts;
    if (o.redirect) { location.hash = typeof o.redirect === 'function' ? o.redirect(params) : o.redirect; return; }
    if (o.auth && !CF.me()) { location.hash = '/auth/login?returnUrl=' + encodeURIComponent(path); return; }
    if (o.guest && CF.me()) { location.hash = '/overview'; return; }
    if (o.admin && !CF.isAdmin()) { match = routes.find(function (r) { return r.pattern === '*'; }); o = match.opts; }
    document.querySelectorAll('[data-cf-menu]').forEach(function (m) { m.remove(); });
    document.getElementById('cf-modal-root').innerHTML = '';
    var out = match.render(params, query) || '';
    var html = typeof out === 'string' ? out : out.html;
    var layout = CF.layouts[o.layout || 'public'];
    var oldApp = document.getElementById('app');
    var freshApp = oldApp.cloneNode(false);
    oldApp.parentNode.replaceChild(freshApp, oldApp);
    freshApp.innerHTML = layout(html, o) + protoBar();
    document.title = (o.title ? (typeof o.title === 'function' ? o.title(params) : o.title) + ' — ' : '') + 'CoinFetchr';
    if (!o.keepScroll) window.scrollTo(0, 0);
    var app = document.getElementById('app');
    if (typeof out === 'object' && out.mount) out.mount(app, params, query);
    if (CF.paginateTables) CF.paginateTables(app);
  }
  CF.render = render;

  document.addEventListener('keydown', function (e) {
    if (!CF.me() || !document.getElementById('app-side')) return;
    var typing = /input|textarea|select/i.test((e.target.tagName || ''));
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); CF.palette(); }
  });

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-toggle]');
    if (t) { var el = document.getElementById(t.getAttribute('data-toggle')); if (el) el.classList.toggle('hidden'); return; }
    if (e.target.closest('[data-toggle-side]')) { var s = document.getElementById('app-side'); s.classList.toggle('hidden'); s.classList.toggle('flex'); s.classList.toggle('fixed'); s.classList.toggle('inset-y-0'); s.classList.toggle('left-0'); s.classList.toggle('top-14'); return; }
    var sc = e.target.closest('[data-scroll]');
    if (sc) { e.preventDefault(); var tg = document.getElementById(sc.getAttribute('data-scroll')); if (tg) tg.scrollIntoView({ behavior: 'smooth' }); return; }
    if (e.target.closest('[data-palette]')) { CF.palette(); return; }
    var seg = e.target.closest('[data-seg] button');
    if (seg) { seg.parentElement.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === seg); }); }
    if (e.target.closest('[data-year-menu]')) {
      CF.menu(e.target.closest('[data-year-menu]'), [{ header: 'Tax year' }].concat(CF.years().map(function (y) { return { label: String(y.year), meta: y.label, active: y.year === CF.year(), onClick: function () { CF.setYear(y.year); CF.toast('Switched to tax year ' + y.year); } }; })));
      return;
    }
    if (e.target.closest('[data-ws-menu]')) {
      var items = [{ header: 'Your workspace' }];
      var shown = CF.db.workspaces.filter(function (w) { return !w.hidden; });
      shown.forEach(function (w, i) {
        if (i === 1) items.push('-', { header: 'Clients' });
        items.push({ label: w.name, meta: w.kind === 'Client' ? (w.status === 'INVITED' ? 'Invite sent' : (CF.ACCESS_LABEL || {})[w.access] || '') : 'Owner', disabled: w.status === 'INVITED', active: w.id === CF.db.ui.workspace, onClick: function () { if (CF.switchWorkspace) CF.switchWorkspace(w.id); } });
      });
      items.push('-', { label: 'All clients', onClick: function () { CF.go('/clients'); } }, { label: 'Manage access to my data', onClick: function () { CF.go('/settings/team'); } });
      CF.menu(e.target.closest('[data-ws-menu]'), items, { alignLeft: true });
      return;
    }
    var wsb = e.target.closest('[data-ws]');
    if (wsb) { if (CF.switchWorkspace) CF.switchWorkspace(wsb.getAttribute('data-ws')); return; }
    if (e.target.closest('[data-endimp]')) { CF.endImpersonation(); return; }
    if (e.target.closest('[data-theme-toggle]')) { CF.toggleTheme(); return; }
    if (e.target.closest('[data-bell]')) { CF.openInbox(e.target.closest('[data-bell]')); return; }
    if (e.target.closest('[data-user-menu]')) {
      var me = CF.me();
      CF.menu(e.target.closest('[data-user-menu]'), [{ header: CF.esc(me.firstName + ' ' + me.lastName) + '<br><span class="text-mute">' + CF.esc(me.email) + '</span>' }, { label: 'Profile', onClick: function () { CF.go('/settings/profile'); } }, { label: 'Tax profile', onClick: function () { CF.go('/settings/tax-profile'); } }, { label: 'Billing', onClick: function () { CF.go('/settings/billing'); } }, '-', { label: 'What’s new', meta: CF.newsUnread && CF.newsUnread() ? CF.newsUnread() + ' new' : '', onClick: function () { CF.whatsNew(); } }, { label: 'Send feedback', onClick: function () { CF.feedback(); } }, CF.curMenuItem ? CF.curMenuItem() : null, { label: 'Public website', onClick: function () { CF.go('/'); } }, { label: CF.isDark() ? 'Light mode' : 'Dark mode', onClick: CF.toggleTheme }, '-', { label: 'Log out', onClick: CF.logout }].filter(Boolean));
      return;
    }
    if (e.target.closest('[data-dismiss-usage]')) { CF.db.ui.dismissedUsage = true; CF.save(); render(); return; }
    if (e.target.closest('[data-upgrade]')) { CF.upgradePanel(); return; }
    if (e.target.closest('[data-dismiss-ann]')) { CF.db.ui.dismissedAnnouncement = true; CF.save(); render(); return; }
    var p = e.target.closest('[data-proto]');
    if (p) {
      var a = p.getAttribute('data-proto');
      if (a === 'reset') CF.resetData();
      if (a === 'usage') { var order = [null, 'near', 'over']; CF.db.ui.usageSim = order[(order.indexOf(CF.db.ui.usageSim || null) + 1) % 3]; CF.db.ui.dismissedUsage = false; CF.save(); render(); CF.toast('Plan usage: ' + ({ near: 'near limit', over: 'over limit' }[CF.db.ui.usageSim] || 'normal')); }
      if (a === 'logout') CF.logout();
      if (a === 'theme') CF.toggleTheme();
      if (a === 'login') { CF.login(); CF.go('/overview'); CF.toast('Signed in as the demo user'); }
      if (a === 'role') { var u = CF.me(); u.role = u.role === 'ADMIN' ? 'USER' : 'ADMIN'; CF.save(); render(); CF.toast('Now viewing as ' + (u.role === 'ADMIN' ? 'admin' : 'regular user')); }
      return;
    }
  });

  CF.route('/wallets', null, { redirect: '/accounts' });
  CF.route('/wallets/add', null, { redirect: '/accounts/add' });
  CF.route('/wallets/:id', null, { redirect: function (p) { return '/accounts/' + p.id; } });
  CF.route('/taxes', null, { redirect: '/reports' });
  CF.route('/users', null, { redirect: '/admin/users' });
  CF.route('/ops', null, { redirect: '/admin/ops' });
  CF.route('/announcements', null, { redirect: '/admin/announcements' });
  CF.route('/settings', null, { redirect: '/settings/profile' });
  CF.route('/app', null, { redirect: '/overview' });

  CF.start = function () {
    CF.route('/sitemap', function () {
      var groups = {};
      routes.forEach(function (r) { if (r.pattern === '*' || r.pattern === '/sitemap' || r.opts.redirect) return; var g = r.opts.group || 'Other'; (groups[g] = groups[g] || []).push(r); });
      return '<div class="max-w-5xl mx-auto px-5 py-12"><h1 class="text-[20px] font-semibold text-slate-950">All screens</h1><p class="mt-1 text-mute">Every route in the prototype. Signed-in routes log you in as the demo user first.</p>' +
        '<div class="mt-8 grid md:grid-cols-2 gap-6">' + Object.keys(groups).map(function (g) {
          return '<div class="border border-line rounded"><p class="px-4 py-2.5 border-b border-line bg-wash font-medium text-slate-950">' + g + '</p><ul class="divide-y divide-line text-[14px]">' + groups[g].map(function (r) {
            var href = r.pattern.replace(':id', r.opts.sampleId || 'a1').replace(':txId', 't40').replace(':token', 'demo-token').replace(':slug', 'accountants');
            return '<li class="flex items-center justify-between gap-4 px-4 py-2"><a href="#' + href + '" ' + (r.opts.auth ? 'data-proto-auth' : '') + ' class="text-em-dark hover:underline">' + (typeof r.opts.title === 'function' ? r.opts.title({ id: r.opts.sampleId || 'a1' }) : (r.opts.title || href)) + '</a><code class="text-[12px] text-mute truncate">' + href + '</code></li>';
          }).join('') + '</ul></div>';
        }).join('') + '</div></div>';
    }, { layout: 'public', title: 'All screens' });
    document.addEventListener('click', function (e) { if (e.target.closest('[data-proto-auth]') && !CF.me()) CF.login(); }, true);
    window.addEventListener('hashchange', render);
    render();
  };
})();
