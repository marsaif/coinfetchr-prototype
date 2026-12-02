(function () {
  var ui = CF.ui;
  var esc = CF.esc;
  var selected = {};
  var focusSearch = false;
  var reopen = null;

  var CONN_LABEL = { API: 'Read-only API', ADDRESS: 'Public address', CSV: 'CSV import' };
  var TYPES = ['BUY', 'SELL', 'SWAP', 'DEPOSIT', 'WITHDRAWAL', 'SPEND', 'STAKING_REWARD', 'AIRDROP', 'INCOME', 'CONTRACT_INTERACTION'];
  var TYPE_NAMES = { BUY: 'Buy', SELL: 'Sell', SWAP: 'Swap', DEPOSIT: 'Deposit', WITHDRAWAL: 'Withdrawal', SPEND: 'Spend', STAKING_REWARD: 'Staking reward', AIRDROP: 'Airdrop', INCOME: 'Income', CONTRACT_INTERACTION: 'Contract interaction' };
  var TYPE_LABEL = TYPE_NAMES;
  var STATUS_NAMES = { CONFIRMED: 'Completed', PENDING: 'Pending', FAILED: 'Failed' };
  var CAT_DESC = {
    TRADE: 'Buying, selling or swapping. Selling or swapping creates a gain or loss.', TRANSFER: 'Moving crypto between your own accounts. Not taxable.',
    STAKING_REWARD: 'Rewards from staking. Taxed as income when received.', AIRDROP: 'Tokens received for free. Taxed as income when received.', INCOME: 'Interest or other income. Taxed as income when received.', MINING_REWARD: 'Mining income. Taxed when received.',
    EXPENSE: 'Paying for something with crypto. Counts as a sale.', FEE: 'A network fee paid in crypto.', GIFT: 'Crypto given away. Usually not taxable for the giver.', DONATION: 'Given to a charity. May be deductible.', LOST: 'Lost access with no theft. Removed from holdings, not deductible.', UNKNOWN: 'Not categorized yet. Left out of the tax calculation.'
  };
  var DOTS = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
  var X_ICON = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-width="2" d="M6 6l12 12M18 6L6 18"/></svg>';
  var PEN = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15.2 5.2l3.6 3.6M4 20l4.2-1 10.6-10.6a2.5 2.5 0 00-3.6-3.6L4.6 15.4 4 20z"/></svg>';
  var COLS_ICON = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-width="1.8" d="M4 5h16v14H4zM10 5v14M15 5v14"/></svg>';
  var CAL_ICON = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-width="1.8" d="M8 7V3m8 4V3M4 11h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z"/></svg>';

  function txYear(t) { return Number(t.date.slice(0, 4)); }
  function kindLabel(a) { return a.kind === 'WALLET' ? 'Self-custody wallet' : 'Exchange'; }
  function chainLabel(a) { return a.chain ? CF.label(a.chain) : null; }
  function exchangeOf(a) { return CF.db.exchanges.find(function (x) { return x.id === a.provider; }); }
  function txCount(accountId) { return CF.db.transactions.filter(function (t) { return t.accountId === accountId; }).length; }
  function valueByAccount() { var m = {}; CF.tax.holdingsNow().forEach(function (h) { m[h.accountId] = (m[h.accountId] || 0) + h.value; }); return m; }
  function assetsList() { var s = {}; CF.db.transactions.forEach(function (t) { s[t.asset] = 1; }); Object.keys(CF.db.anchors || {}).forEach(function (a) { s[a] = 1; }); return Object.keys(s).sort(); }
  function copyBtn(value) { return '<button type="button" data-copy="' + esc(value) + '" class="inline-flex items-center text-mute hover:text-slate-950 align-middle ml-1" title="Copy">' + CF.icon('copy', 'w-3.5 h-3.5') + '</button>'; }
  function bindCopy(root) { root.addEventListener('click', function (e) { var c = e.target.closest('[data-copy]'); if (c) { e.preventDefault(); e.stopPropagation(); CF.copy(c.getAttribute('data-copy')); } }); }
  function me() { var m = CF.me(); return m.firstName + ' ' + m.lastName; }
  function plural(n, w) { return CF.int(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function pop(anchor, html, mount) {
    if (CF.popover) return CF.popover(anchor, html, mount);
    document.querySelectorAll('[data-cf-popover]').forEach(function (p) { p.remove(); });
    var r = anchor.getBoundingClientRect();
    var el = document.createElement('div');
    el.setAttribute('data-cf-popover', '');
    el.className = 'fixed z-[70] min-w-[240px] max-w-[360px] bg-white border border-line rounded shadow-lg text-[13px]';
    el.innerHTML = html;
    document.body.appendChild(el);
    el.style.top = (r.bottom + 6) + 'px';
    el.style.left = Math.max(8, Math.min(window.innerWidth - el.offsetWidth - 8, r.left)) + 'px';
    function close() { el.remove(); document.removeEventListener('mousedown', off, true); }
    function off(e) { if (!el.contains(e.target) && !anchor.contains(e.target)) close(); }
    setTimeout(function () { document.addEventListener('mousedown', off, true); }, 0);
    if (mount) mount(el, close);
    return { el: el, close: close };
  }
  function confirmBox(o) { return (CF.dialog || CF.modal)(Object.assign({ dialog: true }, o)); }
  function dotsBtn(data, label) { return '<button type="button" ' + data + ' class="w-8 h-8 inline-flex items-center justify-center rounded border border-transparent text-mute hover:text-slate-950 hover:border-line hover:bg-white group-hover:text-slate-700" title="' + (label || 'Actions') + '" aria-label="' + (label || 'Actions') + '" aria-haspopup="menu">' + DOTS + '</button>'; }
  var STICKY_TH = 'sticky right-0 z-[1] bg-wash shadow-[-6px_0_8px_-6px_rgba(15,27,45,.15)]';
  var STICKY_TD = 'sticky right-0 bg-white group-hover:bg-wash shadow-[-6px_0_8px_-6px_rgba(15,27,45,.15)]';
  function logTx(id, what) { CF.db.txLog = CF.db.txLog || {}; (CF.db.txLog[id] = CF.db.txLog[id] || []).unshift({ at: new Date().toISOString(), who: me(), what: what }); }

  function startSync(a, opts) {
    opts = opts || {};
    a.status = 'SYNCING'; a.lastSync = CF.NOW;
    CF.save();
    if (opts.render !== false) CF.render();
    setTimeout(function () {
      var acc = CF.account(a.id); if (!acc) return;
      acc.status = 'OK'; delete acc.error; acc.lastSync = CF.NOW;
      CF.db.syncLog = CF.db.syncLog || {};
      (CF.db.syncLog[acc.id] = CF.db.syncLog[acc.id] || []).unshift({ at: new Date().toISOString(), ok: true, added: 0, note: 'Manual sync' });
      CF.save();
      if (!opts.silent) CF.toast(acc.name + ' is up to date');
      var pth = CF.path();
      if ((pth === '/accounts' || pth === '/accounts/' + acc.id || pth === '/transactions') && !document.querySelector('#cf-modal-root > *')) CF.render();
    }, opts.delay || 2200);
  }
  function syncAll() {
    CF.db.accounts.forEach(function (a, i) { startSync(a, { render: false, silent: i > 0, delay: 1800 + i * 250 }); });
    CF.render(); CF.toast('Syncing ' + plural(CF.db.accounts.length, 'account'));
  }

  function accLabel(a) { return a ? (a.address || a.name) : null; }
  function fromTo(t) {
    var a = CF.account(t.accountId);
    var other = t.transferMatch ? CF.db.transactions.find(function (x) { return x.id === t.transferMatch; }) : null;
    var oa = other ? CF.account(other.accountId) : null;
    var self = accLabel(a);
    var ext = a && a.kind === 'WALLET' ? (t.hash ? '0x' + t.hash.replace(/^0x/, '').slice(8, 48) : 'External') : 'External';
    if (t.category === 'TRADE' && a && a.kind === 'EXCHANGE') ext = a.name;
    return { from: t.from || (t.direction === 'IN' ? (oa ? accLabel(oa) : ext) : self), to: t.to || (t.direction === 'OUT' ? (oa ? accLabel(oa) : ext) : self) };
  }
  function mono(v) {
    if (!v) return '<span class="text-mute">—</span>';
    var isAddr = /^(0x|bc1|tz1)/.test(v);
    var acct = CF.db.accounts.find(function (a) { return a.address === v || a.name === v; });
    var label = acct ? acct.name : isAddr ? CF.short(v, 5) : v;
    return '<span class="inline-flex items-center gap-1 whitespace-nowrap max-w-[170px]"><span class="truncate ' + (isAddr && !acct ? 'font-mono text-[12px] text-slate-600' : 'text-slate-700') + '" title="' + esc(v) + '">' + esc(label) + '</span>' + (isAddr ? copyBtn(v) : '') + '</span>';
  }

  function dateRange(q, year) {
    var now = Date.parse(CF.NOW);
    if (q.range === 'all') return [null, null, 'All time'];
    if (q.range === '30') return [new Date(now - 30 * 86400000).toISOString(), null, 'Last 30 days'];
    if (q.range === '90') return [new Date(now - 90 * 86400000).toISOString(), null, 'Last 90 days'];
    if (q.range === 'custom') return [q.start ? q.start + 'T00:00:00Z' : null, q.end ? q.end + 'T23:59:59Z' : null, (q.start ? CF.dateShort(q.start + 'T12:00:00Z') : 'Start') + ' – ' + (q.end ? CF.dateShort(q.end + 'T12:00:00Z') : 'Today')];
    return [year + '-01-01T00:00:00Z', year + '-12-31T23:59:59Z', 'Tax year ' + year];
  }
  function inList(v, csv) { return !csv || csv.split(',').indexOf(String(v)) >= 0; }
  function isDisposal(t) { return t.direction === 'OUT' && (t.category === 'TRADE' || t.category === 'EXPENSE'); }

  function ledgerData(fixedAccount) {
    var q = CF.query();
    var year = CF.year();
    var range = dateRange(q, year);
    var comp = CF.tax.compute(q.range ? null : year);
    var gains = {};
    comp.disposals.forEach(function (d) { gains[d.txId] = (gains[d.txId] || 0) + d.gain; });
    var review = {};
    CF.tax.review(year).forEach(function (i) { if (i.txId) review[i.txId] = i; });
    var s = (q.q || '').trim().toLowerCase();
    var acc = fixedAccount || q.account || '';
    var spamCount = 0;
    var rows = CF.tax.effectiveAll().filter(function (t) {
      if (!CF.account(t.accountId)) return false;
      if (acc && !inList(t.accountId, acc)) return false;
      if (range[0] && t.date < range[0]) return false;
      if (range[1] && t.date > range[1]) return false;
      if (t.isSpam) spamCount++;
      if (q.spam === 'only' ? !t.isSpam : q.spam === 'all' ? false : t.isSpam) return false;
      if (!inList(t.category, q.cat)) return false;
      if (!inList(t.type, q.type)) return false;
      if (!inList(t.asset, q.asset)) return false;
      if (!inList(t.status || 'CONFIRMED', q.status)) return false;
      if (q.amin && t.amount < Number(q.amin)) return false;
      if (q.amax && t.amount > Number(q.amax)) return false;
      if (q.fmin && (t.feeUsd || 0) < Number(q.fmin)) return false;
      if (q.fmax && (t.feeUsd || 0) > Number(q.fmax)) return false;
      if (q.hash && String(t.hash || '').toLowerCase().indexOf(q.hash.toLowerCase()) < 0) return false;
      if (q.review === '1' && !review[t.id]) return false;
      if (q.noprice === '1' && t.valueUsd != null) return false;
      if (q.disp === '1' && !isDisposal(t)) return false;
      if (s) {
        var hay = [t.asset, t.hash, t.note, t.id, t.type, t.from, t.to, (CF.account(t.accountId) || {}).name, CF.tax.CATEGORIES[t.category]].join(' ').toLowerCase();
        if (hay.indexOf(s) < 0) return false;
      }
      return true;
    });
    var sort = q.sort || 'date_desc';
    rows.sort(function (a, b) {
      if (sort === 'date_asc') return a.date < b.date ? -1 : 1;
      if (sort === 'amount_desc') return b.amount - a.amount;
      if (sort === 'amount_asc') return a.amount - b.amount;
      if (sort === 'value_desc') return (b.valueUsd || 0) - (a.valueUsd || 0);
      if (sort === 'value_asc') return (a.valueUsd || 0) - (b.valueUsd || 0);
      return a.date < b.date ? 1 : -1;
    });
    return { q: q, year: year, range: range, rows: rows, gains: gains, review: review, account: acc, sort: sort, spamCount: spamCount };
  }

  var FIELDS = [
    { key: 'account', label: 'Account', kind: 'multi', pinned: true, options: function () { return CF.db.accounts.map(function (a) { return [a.id, a.name]; }); } },
    { key: 'cat', label: 'Category', kind: 'multi', pinned: true, options: function () { return Object.keys(CF.tax.CATEGORIES).map(function (k) { return [k, CF.tax.CATEGORIES[k]]; }); } },
    { key: 'asset', label: 'Asset', kind: 'multi', pinned: true, options: function () { return assetsList().map(function (a) { return [a, a]; }); } },
    { key: 'type', label: 'Type', kind: 'multi', options: function () { return TYPES.map(function (k) { return [k, TYPE_NAMES[k]]; }); } },
    { key: 'status', label: 'Status', kind: 'multi', options: function () { return [['CONFIRMED', 'Completed'], ['PENDING', 'Pending'], ['FAILED', 'Failed']]; } },
    { key: 'amount', label: 'Amount', kind: 'range', keys: ['amin', 'amax'] },
    { key: 'fee', label: 'Fee (USD)', kind: 'range', keys: ['fmin', 'fmax'] },
    { key: 'hash', label: 'Transaction ID', kind: 'text' },
    { key: 'spam', label: 'Spam', kind: 'single', options: function () { return [['all', 'Include spam'], ['only', 'Spam only']]; } },
    { key: 'review', label: 'Needs review', kind: 'toggle' }
  ];
  var VIEWS = [
    { key: 'all', label: 'All transactions', q: {} },
    { key: 'review', label: 'Needs review', q: { review: '1' } },
    { key: 'uncat', label: 'Uncategorized', q: { cat: 'UNKNOWN' } },
    { key: 'noprice', label: 'Missing price', q: { noprice: '1' } },
    { key: 'disp', label: 'Disposals', q: { disp: '1' } },
    { key: 'spam', label: 'Spam', q: { spam: 'only' } }
  ];
  var FILTER_KEYS = ['q', 'account', 'cat', 'asset', 'type', 'status', 'amin', 'amax', 'fmin', 'fmax', 'hash', 'spam', 'review', 'noprice', 'disp'];
  function fieldValue(fd, q) {
    if (fd.kind === 'range') { var a = q[fd.keys[0]], b = q[fd.keys[1]]; if (!a && !b) return null; return (a ? '≥ ' + a : '') + (a && b ? ' and ' : '') + (b ? '≤ ' + b : ''); }
    if (fd.kind === 'toggle') return q[fd.key] === '1' ? 'Yes' : null;
    var v = q[fd.key]; if (!v) return null;
    if (fd.kind === 'text') return 'contains ' + CF.short(v, 6);
    var map = {}; fd.options().forEach(function (o) { map[o[0]] = o[1]; });
    var list = v.split(',').map(function (x) { return map[x] || x; });
    return list.length > 2 ? list.slice(0, 2).join(', ') + ' +' + (list.length - 2) : list.join(', ');
  }

  function cols(fixedAccount) {
    var list = [
      ['date', 'Date', true], ['account', 'Account', true], ['type', 'Type', true], ['asset', 'Asset', true], ['amount', 'Amount', true], ['value', 'Value (USD)', true], ['gain', 'Gain / loss', true],
      ['txid', 'Transaction ID', false], ['from', 'From', false], ['to', 'To', false], ['fee', 'Fee (USD)', false], ['status', 'Status', false], ['note', 'Note', false], ['direction', 'Direction', false]
    ];
    return fixedAccount ? list.filter(function (c) { return c[0] !== 'account'; }) : list;
  }
  function colOn(k) { var c = CF.db.ui.txCols3; if (c && k in c) return !!c[k]; var d = cols().find(function (x) { return x[0] === k; }); return d ? d[2] : false; }

  function sortHead(label, key, cur) {
    var desc = key + '_desc', asc = key + '_asc';
    var next = cur === desc ? asc : desc;
    var on = cur === desc || cur === asc;
    return '<button type="button" data-sort="' + next + '" class="inline-flex items-center gap-1 hover:text-slate-950 ' + (on ? 'text-slate-950' : '') + '">' + label + (on ? CF.icon('chevron', 'w-3 h-3 ' + (cur === asc ? 'rotate-180' : '')) : '') + '</button>';
  }
  function chipBtn(inner, data, active) {
    return '<button type="button" ' + data + ' class="inline-flex items-center gap-1.5 h-8 px-2.5 rounded border text-[13px] whitespace-nowrap ' + (active ? 'border-slate-400 bg-white text-slate-950' : 'border-dashed border-slate-300 bg-white text-slate-600 hover:border-slate-400 hover:text-slate-950') + '">' + inner + '</button>';
  }
  function iconBtn(icon, data, title) { return '<button type="button" ' + data + ' class="w-8 h-8 inline-flex items-center justify-center rounded border border-line bg-white text-slate-600 hover:text-slate-950 hover:border-slate-400" title="' + title + '" aria-label="' + title + '">' + icon + '</button>'; }

  function renderLedger(opts) {
    opts = opts || {};
    var d = ledgerData(opts.accountId);
    var q = d.q;
    var per = [10, 25, 50, 100].indexOf(Number(q.per)) >= 0 ? Number(q.per) : 25;
    var page = Math.max(1, Number(q.page) || 1);
    var pages = Math.max(1, Math.ceil(d.rows.length / per));
    if (page > pages) page = pages;
    var slice = d.rows.slice((page - 1) * per, page * per);
    var ro = CF.readOnly();
    var nSel = Object.keys(selected).length;
    var acc = opts.accountId ? CF.account(opts.accountId) : null;
    var lastSync = acc ? acc.lastSync : CF.db.accounts.reduce(function (m, a) { return !m || a.lastSync > m ? a.lastSync : m; }, null);
    var hasFilter = FILTER_KEYS.some(function (k) { return k !== 'q' && q[k] && !(k === 'account' && opts.accountId); }) || q.range;
    var viewName = q.view ? ((VIEWS.find(function (v) { return v.key === q.view; }) || {}).label || ((CF.db.ui.savedViews || []).find(function (v) { return v.key === q.view; }) || {}).name) : null;

    var chips = FIELDS.filter(function (fd) {
      if (fd.key === 'account' && opts.accountId) return false;
      return fd.pinned || fieldValue(fd, q);
    }).map(function (fd) {
      var v = fieldValue(fd, q);
      if (!v) return chipBtn(esc(fd.label) + CF.icon('chevron', 'w-3.5 h-3.5 text-mute'), 'data-chip="' + fd.key + '"', false);
      return '<span class="inline-flex items-center h-8 rounded border border-slate-400 bg-white text-[13px]"><button type="button" data-chip="' + fd.key + '" class="inline-flex items-center gap-1 pl-2.5 pr-1.5 h-full rounded-l hover:bg-wash whitespace-nowrap"><span class="text-mute">' + esc(fd.label) + ':</span><span class="font-medium text-slate-950 max-w-[160px] truncate">' + esc(v) + '</span></button><button type="button" data-unchip="' + fd.key + '" class="w-7 h-full flex items-center justify-center border-l border-line text-mute hover:text-slate-950 hover:bg-wash rounded-r" aria-label="Remove ' + esc(fd.label) + ' filter">' + X_ICON + '</button></span>';
    }).join('');
    var dateChip = (q.range ? '<span class="inline-flex items-center h-8 rounded border border-slate-400 bg-white text-[13px]"><button type="button" data-date class="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 h-full rounded-l hover:bg-wash whitespace-nowrap">' + CAL_ICON + '<span class="text-mute">Date:</span><span class="font-medium text-slate-950">' + esc(d.range[2]) + '</span></button><button type="button" data-undate class="w-7 h-full flex items-center justify-center border-l border-line text-mute hover:text-slate-950 hover:bg-wash rounded-r" aria-label="Reset date">' + X_ICON + '</button></span>' :
      chipBtn(CAL_ICON + '<span class="text-mute">Date:</span> <span class="text-slate-950">' + esc(d.range[2]) + '</span>' + CF.icon('chevron', 'w-3.5 h-3.5 text-mute'), 'data-date', true));

    var compactActions = opts.pageActions ? '' :
      ui.btn(CF.icon('refresh', 'w-4 h-4') + 'Sync', { size: 'sm', data: 'data-syncone', disabled: ro || (acc && acc.status === 'SYNCING') }) +
      ui.btn('Import', { size: 'sm', data: 'data-import', disabled: ro }) +
      ui.btn(CF.icon('plus', 'w-4 h-4') + 'Add', { size: 'sm', kind: 'primary', data: 'data-add', disabled: ro });

    var bar = '<div class="flex flex-wrap items-center gap-2 mb-2">' +
      '<div class="relative w-full sm:w-[240px]"><span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-mute">' + CF.icon('search', 'w-4 h-4') + '</span><input data-f="q" class="cf-input" style="padding-left:2rem;height:32px;font-size:13px" placeholder="Search" value="' + esc(q.q || '') + '" aria-label="Search transactions"></div>' +
      dateChip + chips +
      chipBtn(CF.icon('plus', 'w-3.5 h-3.5') + 'Filter', 'data-addfilter', false) +
      (hasFilter || q.q ? '<button type="button" data-clear class="h-8 px-1.5 text-[13px] font-medium text-mute hover:text-slate-950">Clear</button>' : '') +
      '<div class="flex items-center gap-2 ml-auto">' +
      '<button type="button" data-views class="inline-flex items-center gap-1.5 h-8 px-2.5 rounded border border-line bg-white text-[13px] text-slate-700 hover:border-slate-400 hover:text-slate-950 whitespace-nowrap"><span class="text-mute">View:</span>' + esc(viewName || (hasFilter || q.q ? 'Custom' : 'All transactions')) + CF.icon('chevron', 'w-3.5 h-3.5 text-mute') + '</button>' +
      iconBtn(COLS_ICON, 'data-cols', 'Columns') + iconBtn(CF.icon('download', 'w-4 h-4'), 'data-exportview', 'Export these transactions') +
      compactActions + '</div></div>';

    var meta = nSel ?
      '<div class="flex flex-wrap items-center gap-1 mb-2 bg-slate-950 text-white rounded px-3 min-h-9 py-1 text-[13px]"><span class="font-medium px-1 num">' + (nSel === d.rows.length && d.rows.length > slice.length ? 'All ' + CF.int(nSel) + ' matching selected' : CF.int(nSel) + ' selected') + '</span>' +
      (slice.length && slice.every(function (t) { return selected[t.id]; }) && d.rows.length > nSel ? '<button type="button" data-selmatching class="px-2 py-1 rounded underline underline-offset-2 hover:bg-white/10 num">Select all ' + CF.int(d.rows.length) + ' matching</button>' : '') +
      '<span class="w-px h-4 bg-white/20 mx-2"></span>' +
      '<button type="button" data-bulk-cat class="inline-flex items-center gap-1 px-2.5 py-1 rounded hover:bg-white/10"' + (ro ? ' disabled style="opacity:.4"' : '') + '>Category' + CF.icon('chevron', 'w-3.5 h-3.5') + '</button>' +
      '<button type="button" data-bulk-spam class="px-2.5 py-1 rounded hover:bg-white/10"' + (ro ? ' disabled style="opacity:.4"' : '') + '>' + (q.spam === 'only' ? 'Not spam' : 'Mark as spam') + '</button>' +
      '<button type="button" data-bulk-export class="px-2.5 py-1 rounded hover:bg-white/10">Export</button>' +
      '<button type="button" data-bulk-tag class="px-2.5 py-1 rounded hover:bg-white/10"' + (ro ? ' disabled style="opacity:.4"' : '') + '>Add tag</button>' +
      (nSel === 2 ? '<button type="button" data-bulk-merge class="px-2.5 py-1 rounded hover:bg-white/10"' + (ro ? ' disabled style="opacity:.4"' : '') + '>Merge duplicates</button>' : '') +
      '<button type="button" data-delsel class="px-2.5 py-1 rounded hover:bg-white/10 text-red-300"' + (ro ? ' disabled style="opacity:.4"' : '') + '>Delete</button>' +
      '<span class="flex-1"></span><button type="button" data-bulk-clear class="w-7 h-7 inline-flex items-center justify-center rounded hover:bg-white/10" aria-label="Clear selection">' + X_ICON + '</button></div>'
      : '<div class="flex flex-wrap items-center gap-x-1.5 mb-2 h-9 text-[13px] text-mute num"><span>' + plural(d.rows.length, 'transaction') + '</span>' + (d.spamCount && q.spam !== 'only' && q.spam !== 'all' ? '<span>·</span><button type="button" data-showspam class="hover:text-slate-950 underline-offset-2 hover:underline">' + d.spamCount + ' spam hidden</button>' : '') + '<span>·</span><span>Synced ' + CF.ago(lastSync) + '</span></div>';

    var allOnPage = slice.length && slice.every(function (t) { return selected[t.id]; });
    var cells = {
      date: { label: sortHead('Date', 'date', d.sort), render: function (t) { return '<span class="whitespace-nowrap text-slate-950">' + CF.date(t.date) + '</span>'; } },
      account: { label: 'Account', render: function (t) { return '<span class="whitespace-nowrap">' + ui.accountName(t.accountId) + '</span>'; } },
      type: { label: 'Type', render: function (t) { var r = d.review[t.id]; return '<span class="inline-flex items-center gap-1.5 whitespace-nowrap" title="' + esc(CAT_DESC[t.category] || '') + '">' + ui.tag(CF.tax.CATEGORIES[t.category] || t.category, t.category === 'UNKNOWN' ? 'warn' : 'neutral') + (r ? '<span class="w-1.5 h-1.5 rounded-full bg-amber-500" title="Needs review: ' + esc(r.title) + '"></span>' : '') + (t.isSpam ? ui.tag('Spam', 'neutral') : '') + '</span>'; } },
      asset: { label: 'Asset', render: function (t) { return '<span class="inline-flex items-center gap-2 whitespace-nowrap">' + ui.coin(t.asset, 18) + '<span class="text-slate-950">' + esc(t.asset) + '</span></span>'; } },
      amount: { label: sortHead('Amount', 'amount', d.sort), align: 'right', render: function (t) { return '<span class="num whitespace-nowrap text-slate-950">' + (t.direction === 'IN' ? '+' : '−') + CF.num(t.amount, 6) + '</span>'; } },
      value: { label: sortHead('Value (' + (CF.cur ? CF.cur() : 'USD') + ')', 'value', d.sort), align: 'right', render: function (t) { if (t.valueUsd == null) return '<span class="text-[13px] text-amber-700 whitespace-nowrap">No price</span>'; if (CF.cur && CF.cur() !== 'USD') return '<span class="block num text-slate-950 whitespace-nowrap">' + CF.dmoney(t.valueUsd, t.date) + '</span><span class="block text-[12px] text-mute num whitespace-nowrap">' + CF.money(t.valueUsd) + '</span>'; return '<span class="num text-slate-950">' + CF.money(t.valueUsd) + '</span>'; } },
      gain: { label: CF.cur && CF.cur() !== 'USD' ? '<span title="Tax figure, always in USD">Gain / loss (USD)</span>' : 'Gain / loss', align: 'right', render: function (t) { return d.gains[t.id] != null ? '<span class="whitespace-nowrap">' + ui.amount(Math.round(d.gains[t.id] * 100) / 100) + '</span>' : '<span class="text-mute">—</span>'; } },
      txid: { label: 'Transaction ID', render: function (t) { return t.hash ? '<span class="inline-flex items-center gap-1 whitespace-nowrap"><span class="font-mono text-[12px] text-slate-600" title="' + esc(t.hash) + '">' + esc(CF.short(t.hash, 6)) + '</span>' + copyBtn(t.hash) + '</span>' : '<span class="text-mute">—</span>'; } },
      from: { label: 'From', render: function (t) { return mono(fromTo(t).from); } },
      to: { label: 'To', render: function (t) { return mono(fromTo(t).to); } },
      fee: { label: 'Fee (USD)', align: 'right', render: function (t) { return t.feeUsd ? '<span class="num text-slate-600">' + CF.money(t.feeUsd) + '</span>' : '<span class="text-mute">—</span>'; } },
      status: { label: 'Status', render: function (t) { var s = t.status || 'CONFIRMED'; return s === 'PENDING' ? ui.status('Pending', 'warn') : s === 'FAILED' ? ui.status('Failed', 'bad') : ui.status('Completed', 'good'); } },
      note: { label: 'Note', render: function (t) { return t.note ? '<span class="block max-w-[180px] truncate text-[13px] text-slate-600" title="' + esc(t.note) + '">' + esc(t.note) + '</span>' : '<span class="text-mute">—</span>'; } },
      direction: { label: 'Direction', render: function (t) { return '<span class="text-[13px] text-slate-600 whitespace-nowrap">' + (t.direction === 'IN' ? 'Incoming' : 'Outgoing') + '</span>'; } }
    };
    var columns = [{ label: '<input type="checkbox" data-selall class="accent-slate-900"' + (allOnPage ? ' checked' : '') + ' aria-label="Select page">', width: '36px', render: function (t) { return '<input type="checkbox" data-sel="' + t.id + '" class="accent-slate-900"' + (selected[t.id] ? ' checked' : '') + ' aria-label="Select">'; } }]
      .concat(cols(opts.accountId).filter(function (c) { return colOn(c[0]); }).map(function (c) { return cells[c[0]]; }))
      .concat([{ label: '<span class="sr-only">Actions</span>', align: 'right', width: '52px', cls: STICKY_TH, tdCls: STICKY_TD, render: function (t) { return dotsBtn('data-rowmenu="' + t.id + '"'); } }]);

    var table = ui.table({
      minW: (300 + columns.length * 88) + 'px',
      columns: columns,
      rows: slice,
      dense: true,
      rowAttrs: function (t) { return 'data-tx="' + t.id + '"'; },
      rowCls: function (t) { return 'group ' + (selected[t.id] ? 'bg-slate-50 ' : '') + (t.isSpam ? 'text-mute' : ''); },
      empty: d.rows.length === 0 && CF.db.transactions.length ? 'No transactions match. <button type="button" data-clear class="underline underline-offset-2">Clear filters</button>' : 'No transactions yet.'
    });

    var nums = [];
    for (var i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) nums.push(i);
    var pbtn = function (label, p, o) { o = o || {}; return '<button type="button" data-page="' + p + '" class="h-8 min-w-[32px] px-2.5 rounded border text-[13px] num ' + (o.on ? 'border-slate-950 bg-slate-950 text-white' : 'border-line bg-white text-slate-700 hover:border-slate-400') + ' disabled:opacity-40 disabled:pointer-events-none"' + (o.disabled ? ' disabled' : '') + '>' + label + '</button>'; };
    var pager = '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-3 text-[13px] text-mute">' +
      '<div class="flex items-center gap-2"><span>Rows per page</span><select data-per class="cf-input" style="width:auto;height:32px;padding:0 .5rem;font-size:13px">' + [10, 25, 50, 100].map(function (n) { return '<option value="' + n + '"' + (n === per ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select><span class="num ml-2">' + (d.rows.length ? CF.int((page - 1) * per + 1) + '–' + CF.int(Math.min(page * per, d.rows.length)) + ' of ' + CF.int(d.rows.length) : '0 of 0') + '</span></div>' +
      (pages > 1 ? '<div class="flex items-center gap-1">' + pbtn('Previous', page - 1, { disabled: page <= 1 }) +
        (nums[0] > 1 ? pbtn('1', 1) + (nums[0] > 2 ? '<span class="px-1">…</span>' : '') : '') +
        nums.map(function (n) { return pbtn(String(n), n, { on: n === page }); }).join('') +
        (nums[nums.length - 1] < pages ? (nums[nums.length - 1] < pages - 1 ? '<span class="px-1">…</span>' : '') + pbtn(String(pages), pages) : '') +
        pbtn('Next', page + 1, { disabled: page >= pages }) + '</div>' : '') + '</div>';

    return {
      html: bar + meta + table + pager,
      rows: d.rows,
      mount: function (root, ctx) {
        var timer;
        function setF(patch, keepOpen) {
          patch.page = null;
          if (!('view' in patch)) patch.view = null;
          reopen = keepOpen || null;
          CF.setQuery(patch); CF.render();
        }
        var sInput = root.querySelector('[data-f="q"]');
        if (sInput) {
          sInput.addEventListener('input', function () { clearTimeout(timer); var v = sInput.value; timer = setTimeout(function () { focusSearch = true; setF({ q: v }); }, 280); });
          if (focusSearch) { focusSearch = false; sInput.focus(); var l = sInput.value.length; sInput.setSelectionRange(l, l); }
        }
        root.querySelectorAll('[data-clear]').forEach(function (b) { b.addEventListener('click', function () { var p = { range: null, start: null, end: null }; FILTER_KEYS.forEach(function (k) { if (!(k === 'account' && opts.accountId)) p[k] = null; }); setF(p); }); });
        root.querySelectorAll('[data-unchip]').forEach(function (b) { b.addEventListener('click', function () { var fd = FIELDS.find(function (x) { return x.key === b.getAttribute('data-unchip'); }); var p = {}; if (fd.kind === 'range') { p[fd.keys[0]] = null; p[fd.keys[1]] = null; } else p[fd.key] = null; setF(p); }); });
        root.querySelectorAll('[data-chip]').forEach(function (c) { c.addEventListener('click', function () { var fd = FIELDS.find(function (x) { return x.key === c.getAttribute('data-chip'); }); if (fd.kind === 'toggle') return; filterEditor(fd, c, q, setF); }); });
        var dt = root.querySelector('[data-date]'); if (dt) dt.addEventListener('click', function () { dateEditor(dt, q, d.year, setF); });
        var ud = root.querySelector('[data-undate]'); if (ud) ud.addEventListener('click', function () { setF({ range: null, start: null, end: null }); });
        root.querySelector('[data-addfilter]').addEventListener('click', function (e) {
          var b = e.currentTarget;
          CF.menu(b, [{ header: 'Add filter' }].concat(FIELDS.filter(function (fd) { return !fd.pinned && !fieldValue(fd, q); }).map(function (fd) {
            return { label: fd.label, onClick: function () { if (fd.kind === 'toggle') { var p = {}; p[fd.key] = '1'; setF(p); } else setTimeout(function () { filterEditor(fd, b, q, setF); }, 0); } };
          })), { alignLeft: true });
        });
        var ss = root.querySelector('[data-showspam]'); if (ss) ss.addEventListener('click', function () { setF({ spam: 'only' }); });
        root.querySelectorAll('[data-sort]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); setF({ sort: b.getAttribute('data-sort') === 'date_desc' ? null : b.getAttribute('data-sort'), view: q.view || null }); }); });
        var perSel = root.querySelector('[data-per]'); if (perSel) perSel.addEventListener('change', function () { setF({ per: perSel.value === '25' ? null : perSel.value, view: q.view || null }); });
        root.querySelectorAll('[data-page]').forEach(function (b) { b.addEventListener('click', function () { CF.setQuery({ page: b.getAttribute('data-page') }); CF.render(); }); });
        root.querySelector('[data-views]').addEventListener('click', function (e) { viewsMenu(e.currentTarget, q, setF, opts); });
        root.querySelector('[data-cols]').addEventListener('click', function (e) { columnsPopover(e.currentTarget, opts); });
        root.querySelector('[data-exportview]').addEventListener('click', function () { downloadCsv(d.rows, 'coinfetchr-transactions.csv'); CF.toast('Exported ' + plural(d.rows.length, 'transaction')); });
        var add = root.querySelector('[data-add]'); if (add) add.addEventListener('click', CF.guard(function () { addTx(ctx, opts.accountId); }));
        var imp = root.querySelector('[data-import]'); if (imp) imp.addEventListener('click', CF.guard(function () { importCsv(opts.accountId); }));
        var sy = root.querySelector('[data-syncone]'); if (sy) sy.addEventListener('click', CF.guard(function () { startSync(acc); CF.toast('Syncing ' + acc.name); }));

        var bc = root.querySelector('[data-bulk-cat]'); if (bc) bc.addEventListener('click', CF.guard(function () { categoryMenu(bc, Object.keys(selected), function () { selected = {}; }); }));
        var bs = root.querySelector('[data-bulk-spam]'); if (bs) bs.addEventListener('click', CF.guard(function () { var ids = Object.keys(selected); selected = {}; setSpam(ids, q.spam !== 'only'); }));
        var be = root.querySelector('[data-bulk-export]'); if (be) be.addEventListener('click', function () { var ids = Object.keys(selected); downloadCsv(CF.tax.effectiveAll().filter(function (t) { return selected[t.id]; }), 'coinfetchr-selection.csv'); CF.toast('Exported ' + plural(ids.length, 'transaction')); });
        var sm = root.querySelector('[data-selmatching]'); if (sm) sm.addEventListener('click', function () { d.rows.forEach(function (t) { selected[t.id] = 1; }); CF.render(); });
        var bt = root.querySelector('[data-bulk-tag]'); if (bt) bt.addEventListener('click', CF.guard(function () {
          pop(bt, '<div class="p-3"><p class="text-[12px] font-semibold uppercase tracking-wider text-mute mb-2">Add tag</p><input data-tagv class="cf-input" placeholder="e.g. reviewed" style="height:34px"><div class="mt-2 flex justify-end">' + ui.btn('Add', { size: 'sm', kind: 'primary', data: 'data-tagok' }) + '</div></div>', function (el, close) {
            var inp = el.querySelector('[data-tagv]'); inp.focus();
            function go() { var v = inp.value.trim().replace(/,/g, ' '); if (!v) return; var ids = Object.keys(selected); close(); selected = {}; CF.withUndo('Tag added to ' + plural(ids.length, 'transaction'), function () { ids.forEach(function (id) { var cur = (CF.txById(id).tags || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); if (cur.indexOf(v) < 0) cur.push(v); CF.db.resolutions[id] = Object.assign({}, CF.db.resolutions[id], { tags: cur.join(', ') }); }); }); }
            el.querySelector('[data-tagok]').addEventListener('click', go); inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') go(); });
          });
        }));
        var bm = root.querySelector('[data-bulk-merge]'); if (bm) bm.addEventListener('click', CF.guard(function () {
          var ids = Object.keys(selected); var a0 = CF.txById(ids[0]), b0 = CF.txById(ids[1]);
          if (a0.asset !== b0.asset || a0.direction !== b0.direction) { CF.toast('Only transactions with the same asset and direction can be merged', 'warn'); return; }
          var keep = a0.manual && !b0.manual ? b0 : a0, drop = keep === a0 ? b0 : a0;
          CF.confirm('Merge these two transactions?', 'Keeps the ' + (keep.manual ? 'manual' : 'imported') + ' one from ' + CF.dateTime(keep.date) + ' and hides the duplicate from ' + CF.dateTime(drop.date) + '. You can undo this.', 'Merge', function () {
            selected = {};
            CF.withUndo('Duplicates merged', function () { CF.db.resolutions[drop.id] = Object.assign({}, CF.db.resolutions[drop.id], { mergedInto: keep.id }); logTx(keep.id, 'Merged duplicate ' + drop.id); });
          });
        }));
        var bx = root.querySelector('[data-bulk-clear]'); if (bx) bx.addEventListener('click', function () { selected = {}; CF.render(); });
        var ds = root.querySelector('[data-delsel]'); if (ds) ds.addEventListener('click', CF.guard(function () { var ids = Object.keys(selected); if (ids.length) deleteTx(ids, function () { selected = {}; }); }));

        root.querySelectorAll('[data-sel]').forEach(function (c) { c.addEventListener('change', function () { var id = c.getAttribute('data-sel'); if (c.checked) selected[id] = 1; else delete selected[id]; CF.render(); }); });
        var sa = root.querySelector('[data-selall]');
        if (sa) sa.addEventListener('change', function () { slice.forEach(function (t) { if (sa.checked) selected[t.id] = 1; else delete selected[t.id]; }); CF.render(); });
        root.querySelectorAll('[data-rowmenu]').forEach(function (b) {
          b.addEventListener('click', function (e) {
            e.stopPropagation();
            var id = b.getAttribute('data-rowmenu');
            var t = CF.txById(id);
            CF.menu(b, [
              { label: 'Open', onClick: function () { ctx.open(id); } },
              { label: 'Change category', meta: '›', disabled: ro, onClick: CF.guard(function () { setTimeout(function () { categoryMenu(b, [id]); }, 0); }) },
              { label: t && t.isSpam ? 'Mark as not spam' : 'Mark as spam', disabled: ro, onClick: CF.guard(function () { setSpam([id], !(t && t.isSpam)); }) },
              '-',
              { label: 'Delete', danger: true, disabled: ro, onClick: CF.guard(function () { deleteTx([id]); }) }
            ]);
          });
        });
        bindCopy(root);
        root.querySelectorAll('tr[data-tx]').forEach(function (tr) {
          tr.addEventListener('click', function (e) {
            if (e.target.closest('input,button,a')) return;
            ctx.open(tr.getAttribute('data-tx'));
          });
        });
        if (reopen) {
          var r = reopen; reopen = null;
          var anchor = r === 'cols' ? root.querySelector('[data-cols]') : r === 'date' ? root.querySelector('[data-date]') : root.querySelector('[data-chip="' + r + '"]');
          if (anchor) setTimeout(function () {
            if (r === 'cols') columnsPopover(anchor, opts);
            else if (r === 'date') dateEditor(anchor, CF.query(), d.year, setF);
            else filterEditor(FIELDS.find(function (x) { return x.key === r; }), anchor, CF.query(), setF);
          }, 0);
        }
      }
    };
  }

  function popHead(title) { return '<div class="px-3 pt-3 pb-2 text-[12px] font-semibold uppercase tracking-wider text-mute">' + esc(title) + '</div>'; }

  function filterEditor(fd, anchor, q, setF) {
    var body = '', live = fd.kind === 'multi' || fd.kind === 'single';
    if (fd.kind === 'multi') {
      var cur = (q[fd.key] || '').split(',').filter(Boolean);
      var options = fd.options();
      body = (options.length > 7 ? '<div class="px-3 pb-2"><input data-psearch class="cf-input" style="height:30px;font-size:13px" placeholder="Search ' + esc(fd.label.toLowerCase()) + '"></div>' : '') +
        '<div class="max-h-[260px] overflow-y-auto px-1.5 pb-1.5">' + options.map(function (o) { return '<label data-opt="' + esc(String(o[1]).toLowerCase()) + '" class="flex items-center gap-2.5 px-1.5 py-1.5 rounded hover:bg-wash cursor-pointer"><input type="checkbox" value="' + esc(o[0]) + '" class="accent-slate-900"' + (cur.indexOf(String(o[0])) >= 0 ? ' checked' : '') + '><span class="text-slate-950">' + esc(o[1]) + '</span></label>'; }).join('') + '</div>';
    } else if (fd.kind === 'single') {
      body = '<div class="px-1.5 pb-1.5">' + fd.options().map(function (o) { return '<label class="flex items-center gap-2.5 px-1.5 py-1.5 rounded hover:bg-wash cursor-pointer"><input type="radio" name="pv" value="' + esc(o[0]) + '" class="accent-slate-900"' + (q[fd.key] === o[0] ? ' checked' : '') + '><span class="text-slate-950">' + esc(o[1]) + '</span></label>'; }).join('') + '</div>';
    } else if (fd.kind === 'range') {
      body = '<div class="grid grid-cols-2 gap-2 px-3 pb-3"><label class="block"><span class="block text-[12px] text-mute mb-1">At least</span><input data-pmin type="number" step="any" min="0" class="cf-input" style="height:32px" value="' + esc(q[fd.keys[0]] || '') + '"></label><label class="block"><span class="block text-[12px] text-mute mb-1">At most</span><input data-pmax type="number" step="any" min="0" class="cf-input" style="height:32px" value="' + esc(q[fd.keys[1]] || '') + '"></label></div>';
    } else if (fd.kind === 'text') {
      body = '<div class="px-3 pb-3"><input data-ptext class="cf-input" style="height:32px" placeholder="Full or partial ID" value="' + esc(q[fd.key] || '') + '"></div>';
    }
    var foot = '<div class="flex items-center justify-between gap-2 px-3 py-2 border-t border-line bg-wash"><button type="button" data-pclear class="text-[13px] font-medium text-mute hover:text-slate-950">Clear</button>' + (live ? '<span class="text-[12px] text-mute">Applies as you select</span>' : ui.btn('Apply', { kind: 'primary', size: 'sm', data: 'data-papply' })) + '</div>';
    pop(anchor, '<div class="w-[260px]">' + popHead(fd.label) + body + foot + '</div>', function (el, close) {
      var ps = el.querySelector('[data-psearch]');
      if (ps) { ps.focus(); ps.addEventListener('input', function () { var v = ps.value.toLowerCase(); el.querySelectorAll('[data-opt]').forEach(function (l) { l.style.display = l.getAttribute('data-opt').indexOf(v) >= 0 ? '' : 'none'; }); }); }
      var first = el.querySelector('[data-pmin],[data-ptext]'); if (first) first.focus();
      function collect() {
        var p = {};
        if (fd.kind === 'multi') p[fd.key] = Array.prototype.map.call(el.querySelectorAll('input[type=checkbox]:checked'), function (i) { return i.value; }).join(',') || null;
        if (fd.kind === 'single') { var r = el.querySelector('input[type=radio]:checked'); p[fd.key] = r ? r.value : null; }
        if (fd.kind === 'range') { p[fd.keys[0]] = el.querySelector('[data-pmin]').value || null; p[fd.keys[1]] = el.querySelector('[data-pmax]').value || null; }
        if (fd.kind === 'text') p[fd.key] = el.querySelector('[data-ptext]').value.trim() || null;
        return p;
      }
      if (live) el.addEventListener('change', function (e) { if (e.target.matches('input[type=checkbox],input[type=radio]')) { close(); setF(collect(), fd.key); } });
      var ap = el.querySelector('[data-papply]'); if (ap) ap.addEventListener('click', function () { close(); setF(collect()); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('[data-pmin],[data-pmax],[data-ptext]')) { e.preventDefault(); close(); setF(collect()); } });
      el.querySelector('[data-pclear]').addEventListener('click', function () { var p = {}; if (fd.kind === 'range') { p[fd.keys[0]] = null; p[fd.keys[1]] = null; } else p[fd.key] = null; close(); setF(p); });
    });
  }

  function dateEditor(anchor, q, year, setF) {
    var presets = [['', 'Tax year ' + year], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time']];
    var cur = q.range || '';
    var html = '<div class="w-[280px]">' + popHead('Date') + '<div class="px-1.5 pb-1.5">' + presets.map(function (p) { return '<button type="button" data-preset="' + p[0] + '" class="w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-wash text-left ' + (cur === p[0] ? 'font-semibold text-slate-950' : 'text-slate-700') + '">' + p[1] + (cur === p[0] ? CF.icon('check', 'w-4 h-4') : '') + '</button>'; }).join('') + '</div>' +
      '<div class="border-t border-line px-3 py-3"><p class="text-[12px] text-mute mb-1.5">Custom range</p><div class="grid grid-cols-2 gap-2"><input type="date" data-dstart class="cf-input" style="height:32px;font-size:13px" value="' + esc(q.start || '') + '" aria-label="From"><input type="date" data-dend class="cf-input" style="height:32px;font-size:13px" value="' + esc(q.end || '') + '" aria-label="To"></div></div></div>';
    pop(anchor, html, function (el, close) {
      el.querySelectorAll('[data-preset]').forEach(function (b) { b.addEventListener('click', function () { close(); setF({ range: b.getAttribute('data-preset') || null, start: null, end: null }); }); });
      el.querySelectorAll('[data-dstart],[data-dend]').forEach(function (i) { i.addEventListener('change', function () { var s = el.querySelector('[data-dstart]').value, e = el.querySelector('[data-dend]').value; if (!s && !e) return; close(); setF({ range: 'custom', start: s || null, end: e || null }, 'date'); }); });
    });
  }

  function columnsPopover(anchor, opts) {
    var list = cols(opts.accountId);
    var html = '<div class="w-[240px]">' + popHead('Columns') + '<div class="px-1.5 pb-1.5 max-h-[320px] overflow-y-auto">' + list.map(function (c) { return '<label class="flex items-center gap-2.5 px-1.5 py-1.5 rounded hover:bg-wash cursor-pointer"><input type="checkbox" value="' + c[0] + '" class="accent-slate-900"' + (colOn(c[0]) ? ' checked' : '') + '><span class="text-slate-950">' + c[1] + '</span></label>'; }).join('') + '</div><div class="px-3 py-2 border-t border-line bg-wash"><button type="button" data-colreset class="text-[13px] font-medium text-mute hover:text-slate-950">Reset to default</button></div></div>';
    pop(anchor, html, function (el, close) {
      el.addEventListener('change', function (e) {
        if (!e.target.matches('input[type=checkbox]')) return;
        var c = Object.assign({}, CF.db.ui.txCols3 || {}); c[e.target.value] = e.target.checked;
        CF.db.ui.txCols3 = c; CF.save(); close(); reopen = 'cols'; CF.render();
      });
      el.querySelector('[data-colreset]').addEventListener('click', function () { delete CF.db.ui.txCols3; CF.save(); close(); CF.render(); });
    });
  }

  function viewsMenu(anchor, q, setF, opts) {
    var saved = CF.db.ui.savedViews || [];
    function apply(v) { var p = { range: null, start: null, end: null, view: v.key }; FILTER_KEYS.forEach(function (k) { if (!(k === 'account' && opts.accountId)) p[k] = null; }); Object.keys(v.q).forEach(function (k) { p[k] = v.q[k]; }); setF(p); }
    var items = [{ header: 'Views' }].concat(VIEWS.map(function (v) { return { label: v.label, active: q.view === v.key, onClick: function () { apply(v); } }; }));
    if (saved.length) items = items.concat(['-', { header: 'Saved views' }], saved.map(function (v) { return { label: esc(v.name), active: q.view === v.key, onClick: function () { apply(v); } }; }));
    items.push('-', { label: 'Save current view…', onClick: function () { setTimeout(function () { saveViewPopover(anchor, q, opts); }, 0); } });
    if (saved.length) items.push({ label: 'Manage saved views', onClick: function () { setTimeout(function () { manageViews(anchor); }, 0); } });
    CF.menu(anchor, items);
  }
  function saveViewPopover(anchor, q, opts) {
    pop(anchor, '<div class="w-[260px]">' + popHead('Save view') + '<div class="px-3 pb-3"><input data-vname class="cf-input" style="height:32px" placeholder="View name, e.g. Q4 disposals"></div><div class="flex justify-end gap-2 px-3 py-2 border-t border-line bg-wash">' + ui.btn('Save', { kind: 'primary', size: 'sm', data: 'data-vsave' }) + '</div></div>', function (el, close) {
      var inp = el.querySelector('[data-vname]'); inp.focus();
      function save() {
        var name = inp.value.trim(); if (!name) { inp.focus(); return; }
        var vq = {}; FILTER_KEYS.concat(['range', 'start', 'end', 'sort']).forEach(function (k) { if (q[k] && !(k === 'account' && opts.accountId)) vq[k] = q[k]; });
        var v = { key: 'sv' + Date.now().toString(36), name: name, q: vq };
        CF.db.ui.savedViews = (CF.db.ui.savedViews || []).concat([v]); CF.save();
        close(); CF.setQuery({ view: v.key }); CF.render(); CF.toast('View saved');
      }
      el.querySelector('[data-vsave]').addEventListener('click', save);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') save(); });
    });
  }
  function manageViews(anchor) {
    var saved = CF.db.ui.savedViews || [];
    pop(anchor, '<div class="w-[280px]">' + popHead('Saved views') + '<ul class="px-1.5 pb-1.5">' + saved.map(function (v) { return '<li class="flex items-center justify-between gap-2 px-1.5 py-1.5 rounded hover:bg-wash"><span class="truncate text-slate-950">' + esc(v.name) + '</span><button type="button" data-vdel="' + v.key + '" class="text-[13px] text-red-700 hover:underline">Remove</button></li>'; }).join('') + '</ul></div>', function (el, close) {
      el.querySelectorAll('[data-vdel]').forEach(function (b) { b.addEventListener('click', function () { CF.db.ui.savedViews = saved.filter(function (v) { return v.key !== b.getAttribute('data-vdel'); }); CF.save(); close(); CF.render(); CF.toast('View removed'); }); });
    });
  }

  function yearsOf(ids) {
    var ys = {};
    ids.forEach(function (id) { var t = CF.db.transactions.find(function (x) { return x.id === id; }); if (t) ys[txYear(t)] = 1; });
    return Object.keys(ys).map(Number);
  }
  function filedNote(ids) { var f = yearsOf(ids).filter(function (y) { return CF.isFiled(y); }); return f.length ? ' in the ' + f.join(', ') + ' amendment' : ''; }

  function catSelect(name, value, dir, attrs) {
    return '<select name="' + name + '" class="cf-input" style="height:34px"' + (attrs || '') + '>' + CF.tax.CATEGORY_GROUPS.map(function (g) {
      var xs = g[1].filter(function (k) { var d = CF.tax.CAT_DIRECTION[k]; return !dir || !d || d === dir; });
      return xs.length ? '<optgroup label="' + g[0] + '">' + xs.map(function (k) { return '<option value="' + k + '"' + (k === value ? ' selected' : '') + '>' + esc(CF.tax.CATEGORIES[k]) + '</option>'; }).join('') + '</optgroup>' : '';
    }).join('') + '</select>';
  }
  function categoryItems(dir, onPick, active) {
    var out = [];
    CF.tax.CATEGORY_GROUPS.forEach(function (g) {
      var xs = g[1].filter(function (k) { var d = CF.tax.CAT_DIRECTION[k]; return !dir || !d || d === dir; });
      if (!xs.length) return;
      out.push({ header: g[0] });
      xs.forEach(function (k) { out.push({ label: CF.tax.CATEGORIES[k], active: k === active, onClick: function () { onPick(k); } }); });
    });
    return out;
  }
  function categoryMenu(anchor, ids, after) {
    var dirs = {}; ids.forEach(function (id) { var t = CF.txById(id); if (t) dirs[t.direction] = 1; });
    var dir = Object.keys(dirs).length === 1 ? Object.keys(dirs)[0] : null;
    CF.menu(anchor, [{ header: 'Set category' + (ids.length > 1 ? ' for ' + ids.length : '') }].concat(categoryItems(dir, function (k) { setCategory(ids, k); if (after) after(); })), { alignLeft: true });
  }
  function setCategory(ids, cat) {
    CF.requireOpen(yearsOf(ids), function () {
    var note = filedNote(ids);
    if (CF.path().indexOf('/transactions') === 0) selected = {};
    CF.withUndo(plural(ids.length, 'transaction') + ' set to ' + CF.tax.CATEGORIES[cat] + note, function () {
      ids.forEach(function (id) { CF.db.resolutions[id] = Object.assign({}, CF.db.resolutions[id], { category: cat }); logTx(id, 'Category set to ' + CF.tax.CATEGORIES[cat]); });
      CF.db.activity.unshift({ at: new Date().toISOString(), who: me(), what: 'Changed ' + plural(ids.length, 'transaction') + ' to ' + CF.tax.CATEGORIES[cat] });
    });
    });
  }
  function setSpam(ids, on) {
    CF.requireOpen(yearsOf(ids), function () {
    var note = filedNote(ids);
    CF.withUndo(plural(ids.length, 'transaction') + (on ? ' marked as spam' : ' restored') + note, function () {
      ids.forEach(function (id) { CF.db.resolutions[id] = Object.assign({}, CF.db.resolutions[id], { isSpam: on, spamReason: on ? 'Marked manually' : '' }); logTx(id, on ? 'Marked as spam' : 'Unmarked as spam'); });
      CF.db.activity.unshift({ at: new Date().toISOString(), who: me(), what: (on ? 'Marked ' : 'Unmarked ') + plural(ids.length, 'transaction') + ' as spam' });
    });
    });
  }
  function deleteTx(ids, after) {
    var n = ids.length;
    if (yearsOf(ids).some(function (y) { return CF.isLocked(y); })) return CF.requireOpen(yearsOf(ids), function () { deleteTx(ids, after); });
    CF.confirm('Delete ' + (n > 1 ? n + ' transactions' : 'this transaction') + '?', 'Removed from the account history and the tax calculation' + filedNote(ids) + '. A later sync may import it again; mark it as spam to hide it permanently.', 'Delete', function () {
      if (after) after();
      CF.withUndo((n > 1 ? n + ' transactions' : 'Transaction') + ' deleted', function () {
        CF.db.transactions = CF.db.transactions.filter(function (t) { return ids.indexOf(t.id) < 0; });
        CF.db.activity.unshift({ at: new Date().toISOString(), who: me(), what: 'Deleted ' + plural(n, 'transaction') });
      });
      if (CF.path().indexOf('/transactions/') === 0) history.replaceState(null, '', '#/transactions');
    }, true);
  }

  function downloadCsv(rows, name) {
    var head = ['id', 'date', 'account', 'category', 'type', 'direction', 'asset', 'amount', 'price_usd', 'value_usd', 'fee_usd', 'hash', 'note'];
    var lines = [head.join(',')].concat(rows.map(function (t) {
      return [t.id, t.date, (CF.account(t.accountId) || {}).name || '', t.category, t.type, t.direction, t.asset, t.amount, t.priceUsd == null ? '' : t.priceUsd, t.valueUsd == null ? '' : t.valueUsd, t.feeUsd || 0, t.hash || '', (t.note || '').replace(/,/g, ' ')].map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(',');
    }));
    try { var blob = new Blob([lines.join('\n')], { type: 'text/csv' }); var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
  }

  function linkedLine(t) {
    if (!t.swapWith) return '';
    var o = CF.txById(t.swapWith); if (!o) return '';
    return '<div class="mb-3 flex items-center justify-between gap-3 border border-line rounded px-3 py-2 text-[13px]"><span>' + (t.category === 'WRAP' ? 'Wrapped' : 'Swapped') + ' ' + (t.direction === 'OUT' ? 'into' : 'from') + ' <strong class="text-slate-950">' + CF.num(o.amount, 8) + ' ' + esc(o.asset) + '</strong>' + (o.valueUsd != null ? ' worth ' + CF.money(o.valueUsd) : '') + '</span><a href="#/transactions/' + o.id + '" class="shrink-0 font-medium text-em-dark hover:underline">Open other side</a></div>';
  }
  function feeLine(t) {
    if (!t.feeAsset || t.feeAsset === 'USD' || !t.feeAmount) return '';
    var fd = CF.tax.compute(txYear(t)).disposals.filter(function (d) { return d.txId === t.id && d.kind === 'FEE'; });
    var g = fd.reduce(function (s0, d) { return s0 + d.gain; }, 0);
    return '<p class="mt-4 text-[13px] text-slate-700">The ' + CF.num(t.feeAmount, 8) + ' ' + esc(t.feeAsset) + ' network fee is itself a disposal of ' + esc(t.feeAsset) + (fd.length ? ': gain or loss ' + CF.money(g) + ', reported on Form 8949.' : '.') + '</p>';
  }
  function giftForm(t) {
    return '<div data-giftform class="mt-4 grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-end border border-line rounded p-3"><label class="block"><span class="cf-label">Giver\'s total cost (USD)</span><input name="gcost" type="number" step="any" min="0" class="cf-input num" value="' + (t.donorBasisUsd != null ? t.donorBasisUsd : '') + '"></label><label class="block"><span class="cf-label">Giver acquired on</span><input name="gdate" type="date" class="cf-input" value="' + (t.donorAcquiredAt ? t.donorAcquiredAt.slice(0, 10) : '') + '"></label>' + (CF.readOnly() ? '' : ui.btn('Save', { data: 'data-savegift', size: 'sm' })) + '</div>';
  }
  function treatment(t) {
    var y = txYear(t);
    var html = '';
    var C = t.category;
    if (C === 'GIFT_RECEIVED') {
      var fmv = t.valueUsd != null ? t.valueUsd : 0;
      return '<p class="text-slate-700">A gift is <strong class="text-slate-950">not income</strong>. You take over the giver\'s cost basis and purchase date' + (t.donorBasisUsd != null && fmv < t.donorBasisUsd ? '. Because the value on the day of the gift (' + CF.money(fmv) + ') was below their cost (' + CF.money(t.donorBasisUsd) + '), a later loss is measured from ' + CF.money(fmv) + ' and a sale between the two values has no gain or loss' : '') + '.</p>' + giftForm(t);
    }
    if (C === 'INHERITANCE') return '<p class="text-slate-700">Inherited crypto gets a <strong class="text-slate-950">stepped-up cost basis</strong> equal to its value on the date of death (' + CF.money(t.valueUsd || 0) + ') and is always treated as long-term when sold. It is not income.</p>';
    if (C === 'WRAP') return linkedLine(t) + '<p class="text-slate-700"><strong class="text-slate-950">Not taxable as treated here.</strong> Wrapping (for example ETH to WETH) carries the cost basis and purchase dates to the wrapped token. Some preparers treat wraps as trades; change the category to Trade if yours does.</p>';
    if (C === 'BRIDGE') return '<p class="text-slate-700"><strong class="text-slate-950">Not taxable.</strong> Moving the same asset between your own wallets on different networks. Cost basis follows the coins when both sides are matched.</p>';
    if (C === 'LEND' || C === 'LEND_RETURN') return '<p class="text-slate-700"><strong class="text-slate-950">Not taxable as treated here.</strong> Depositing to a lending protocol keeps your cost basis; anything returned above what you deposited is counted as interest income. Some preparers treat protocol deposits as trades for receipt tokens; change the category if yours does.</p>';
    if (C === 'LOAN_RECEIVED' || C === 'LOAN_REPAID') return '<p class="text-slate-700"><strong class="text-slate-950">Not taxable.</strong> Borrowed funds are not income, and repaying the same asset is not a sale. Interest paid in crypto is a disposal of that crypto.</p>';
    if (C === 'REBATE') return '<p class="text-slate-700"><strong class="text-slate-950">Not income.</strong> Rebates and card cashback are treated as a price reduction, so the coins start with a $0 cost basis and the full value is taxed when you sell them.</p>';
    if (C === 'DERIVATIVE_PNL') return '<p class="text-slate-700">Realized profit or loss on futures, perpetuals or margin is reported as a short-term capital ' + (t.direction === 'IN' ? 'gain' : 'loss') + ' of <strong class="text-slate-950 num">' + CF.money(t.valueUsd != null ? t.valueUsd : t.amount) + '</strong> on Form 8949. Contracts traded on US-regulated exchanges may instead be section 1256 contracts (Form 6781).</p>';
    if (C === 'THEFT') return '<p class="text-slate-700">Recorded as a <strong class="text-slate-950">theft loss</strong> equal to your cost basis. Theft of crypto held for investment, including phishing, compromised accounts and fake platforms, can be deductible on Form 4684 Section B in the year you discover it, once there is no reasonable prospect of recovery. Set the discovery year and recovery status in Reports → Other forms.</p>';
    if (C === 'WORTHLESS') return '<p class="text-slate-700"><strong class="text-slate-950">No current deduction.</strong> Abandoning a token is not a sale or exchange, so it is not a capital loss on Form 8949. The IRS treats it as a miscellaneous itemized deduction, which is currently not allowed (CCA 202302011). If the token can still be sold, selling it even for a fraction of a cent records a deductible capital loss instead.</p>';
    if (C === 'FEE' && y >= 2025) { var fdd = CF.tax.compute(y).disposals.filter(function (x) { return x.txId === t.id; }); return '<p class="text-slate-700">Paying a network fee with crypto is a <strong class="text-slate-950">disposal</strong> of that crypto at its value (' + CF.money(t.valueUsd != null ? t.valueUsd : 0) + '). Gain or loss: ' + CF.money(fdd.reduce(function (s0, d) { return s0 + d.gain; }, 0)) + '.</p>'; }
    if (t.category === 'UNKNOWN') {
      return ui.banner('warn', '<p class="font-medium">Not included in your tax calculation</p><p class="mt-0.5">Uncategorized transactions are left out until you choose a category below. Pick the category that matches what actually happened.</p>');
    }
    if (t.direction === 'OUT' && (t.category === 'TRADE' || t.category === 'EXPENSE' || t.category === 'LP_DEPOSIT' || t.category === 'LIQUIDATION')) {
      html += linkedLine(t);
      var parts = CF.tax.compute(y).disposals.filter(function (x) { return x.txId === t.id && x.kind !== 'FEE'; });
      if (!parts.length) return '<p class="text-mute">This disposal has no calculated result yet.</p>';
      html += '<p class="text-slate-700 mb-3">' + (t.category === 'EXPENSE' ? 'Spending crypto is a taxable disposal: you realize a gain or loss on the difference between its value and your cost basis.' : t.type === 'SWAP' ? 'Swapping one crypto for another is a taxable disposal, even though no dollars changed hands.' : 'Selling crypto is a taxable disposal.') + (parts.length > 1 ? ' Part of the lots were held more than a year, so it is split into a short-term and a long-term line.' : '') + '</p>';
      parts.forEach(function (p) {
        html += '<div class="mb-5">' + (parts.length > 1 ? '<p class="text-[13px] font-medium text-slate-950 mb-1">' + (p.term === 'LONG' ? 'Long-term portion' : 'Short-term portion') + ' · ' + CF.num(p.qty, 6) + ' ' + esc(p.asset) + '</p>' : '') +
          ui.kv([
            ['Proceeds', CF.money(p.proceeds), true],
            ['Selling fee (column g, code E)', p.fee ? CF.money(-p.fee) : '—', true],
            ['Cost basis', CF.money(p.basis), true],
            ['Gain or loss', ui.amount(p.gain), true],
            ['Holding period', p.term === 'LONG' ? 'Long-term (held more than one year)' : 'Short-term (held one year or less)'],
            ['Form 8949', 'Box ' + p.box + ' · ' + esc(CF.tax.BOXES[p.box] || '')],
            ['Lot identification', p.specificId ? 'Specific identification (lots chosen at the time of sale)' : CF.tax.orderLabel(p.method) + (p.method === 'FIFO' ? '' : ' · standing order')]
          ]) +
          (p.missingBasis ? '<div class="mt-2">' + ui.banner('warn', 'Part of this sale has no traceable purchase in this account, so it is counted with a $0 cost basis. That overstates your gain.') + '</div>' : '') +
          '<p class="text-[13px] font-medium text-slate-950 mt-4 mb-2">Lots used</p>' +
          ui.table({
            dense: true, rowClick: false,
            columns: [
              { label: 'Acquired', render: function (l) { return '<span class="whitespace-nowrap">' + CF.date(l.acquired) + '</span>'; } },
              { label: 'Bought in', render: function (l) { return ui.accountName(l.origin); } },
              { label: 'Quantity', align: 'right', render: function (l) { return CF.num(l.qty, 6); } },
              { label: 'Unit cost', align: 'right', render: function (l) { return CF.money(l.unit); } },
              { label: 'Basis', align: 'right', render: function (l) { return CF.money(l.qty * l.unit); } }
            ],
            rows: p.lots
          }) + '</div>';
      });
      html += feeLine(t) + '<a href="#/reports/8949" class="inline-block mt-3 text-[14px] font-medium text-em-dark hover:underline underline-offset-2">View on Form 8949</a>';
      return html;
    }
    if (CF.tax.INCOME[t.category] && t.direction === 'IN') {
      if (t.valueUsd == null) return ui.banner('warn', 'This is ordinary income, but we have no USD price for it, so it is counted as $0. Add the fair market value at the time you received it.');
      return '<p class="text-slate-700">' + esc(CF.tax.INCOME[t.category]) + ' is <strong class="text-slate-950">ordinary income</strong> of <strong class="text-slate-950 num">' + CF.money(t.valueUsd) + '</strong>, its fair market value when you received it. It is reported on Schedule 1. It also starts a new lot with a cost basis of ' + CF.money(t.valueUsd) + ', so you are not taxed on the same value again when you sell.</p>';
    }
    if (t.category === 'TRANSFER') {
      var other = t.transferMatch ? CF.db.transactions.find(function (x) { return x.id === t.transferMatch; }) : null;
      if (other) return '<p class="text-slate-700"><strong class="text-slate-950">Not taxable.</strong> This is a transfer between your own accounts, so nothing was sold. Your cost basis and acquisition dates move with the coins to ' + ui.accountName(t.direction === 'OUT' ? other.accountId : t.accountId) + '.</p><a href="#/transactions/' + other.id + '" class="inline-block mt-2 text-[14px] font-medium text-em-dark hover:underline underline-offset-2">Open the other side of this transfer</a>' + (t.matchState === 'SUGGESTED' ? '<div class="mt-3">' + ui.banner('warn', 'We matched these two sides automatically. Confirm the match in Review.') + '</div>' : '');
      var kn = t.direction === 'OUT' && t.treatAs !== 'OWN_UNTRACKED' && !t.transferMatch ? CF.tax.knownAddress(t.toAddress) : null;
      if (kn) return '<p class="text-slate-700"><strong class="text-slate-950">Not taxable.</strong> Sent to ' + esc(kn.label) + ', one of <a href="#/accounts" class="underline underline-offset-2">your other addresses</a>. The coins and their cost basis leave this account\'s records.</p>';
      if (t.direction === 'OUT' && t.treatAs === 'OWN_UNTRACKED') return '<p class="text-slate-700"><strong class="text-slate-950">Not taxable.</strong> You marked this as a transfer to a wallet you own that is not connected here. The coins and their cost basis leave this account\'s records.</p>';
      if (t.direction === 'OUT') return ui.banner('warn', '<p class="font-medium">Destination unknown</p><p class="mt-0.5">If this went to a wallet you own, it is not taxable — connect that wallet so the cost basis follows the coins. If you sold, spent or gave it away, recategorize it.</p>');
      return ui.banner('warn', '<p class="font-medium">Source unknown</p><p class="mt-0.5">We cannot trace where this came from, so it currently has a $0 cost basis. Connect the sending wallet, or enter the original cost in Review.</p>');
    }
    if ((t.category === 'TRADE' || t.category === 'LP_WITHDRAW') && t.direction === 'IN') {
      if (t.swapWith) { var oo = CF.txById(t.swapWith); if (oo && oo.valueUsd != null) return linkedLine(t) + '<p class="text-slate-700">Received in a swap. Its cost basis is the value of what you gave up, <strong class="text-slate-950 num">' + CF.money(oo.valueUsd) + '</strong>, so the two sides of the trade agree.' + (t.collectible ? ' This NFT is flagged as a collectible: long-term gains are taxed at up to 28%.' : '') + '</p>'; }
      if (t.valueUsd == null) return ui.banner('warn', 'This acquisition has no USD price, so its lot has a $0 cost basis until you add one.');
      return '<p class="text-slate-700">' + (t.type === 'SWAP' ? 'Received in a swap. It starts a new lot whose cost basis is its fair market value, ' : 'Purchase. It starts a new lot with a cost basis of the price paid plus fees, ') + '<strong class="text-slate-950 num">' + CF.money((t.valueUsd || 0) + (t.feeUsd || 0)) + '</strong>. Nothing is taxable until you sell or spend it.</p>';
    }
    if (t.category === 'GIFT') return '<p class="text-slate-700">Giving crypto as a gift is not a taxable sale for you. Gifts above the annual exclusion may require a gift tax return (Form 709).</p>';
    if (t.category === 'DONATION') return '<p class="text-slate-700">Donating crypto to a qualified charity is not a taxable sale. You may be able to deduct its fair market value if you itemize; donations over $5,000 need a qualified appraisal.</p>';
    if (t.category === 'LOST') return '<p class="text-slate-700">Lost crypto is removed from your holdings. Personal losses are generally not deductible. If it was stolen in a scheme you entered to make a profit, use "Theft or scam" instead.</p>';
    if (t.category === 'FEE') return '<p class="text-slate-700">A network fee paid in crypto before 2025. It reduces your holdings.</p>';
    return '<p class="text-slate-700">No tax effect.</p>';
  }

  var EDIT_KEYS = ['category', 'type', 'direction', 'status', 'date', 'asset', 'amount', 'valueUsd', 'priceSource', 'feeUsd', 'from', 'to', 'hash', 'note', 'tags'];
  var FIELD_LABEL = { category: 'Tax category', type: 'Type', direction: 'Direction', status: 'Status', date: 'Date and time (UTC)', asset: 'Asset', amount: 'Amount', valueUsd: 'Value (USD)', priceSource: 'Price source', feeUsd: 'Fee (USD)', from: 'From', to: 'To', hash: 'Transaction ID', note: 'Note', tags: 'Tags', isSpam: 'Spam' };
  function rawTx(id) { return CF.db.transactions.find(function (x) { return x.id === id; }); }
  function editedKeys(id) { var r = CF.db.resolutions[id] || {}; return EDIT_KEYS.concat(['isSpam']).filter(function (k) { return k in r; }); }
  function toLocalInput(iso) { return iso ? iso.slice(0, 16) : ''; }
  function fmtField(k, v, t) {
    if (v == null || v === '') return null;
    if (k === 'type') return TYPE_NAMES[v] || CF.label(v);
    if (k === 'category') return CF.tax.CATEGORIES[v] || v;
    if (k === 'direction') return v === 'IN' ? 'Incoming' : 'Outgoing';
    if (k === 'status') return STATUS_NAMES[v] || v;
    if (k === 'date') return CF.dateTime(v);
    if (k === 'amount') return CF.num(v, 8) + ' ' + (t ? t.asset : '');
    if (k === 'valueUsd' || k === 'feeUsd') return CF.money(Number(v));
    if (k === 'isSpam') return v ? 'Spam' : 'Not spam';
    return String(v);
  }
  function control(k, v) {
    var cls = 'cf-input', st = ' style="height:34px"';
    if (k === 'category') return catSelect('f_category', v);
    if (k === 'priceSource') return ui.select('f_priceSource', ['Market price feed', 'Exchange statement', 'CoinGecko daily close', 'CoinMarketCap daily close', 'DEX pool price at block', 'Manual estimate'].map(function (o) { return { value: o, label: o }; }), v || 'Market price feed');
    if (k === 'tags') return '<input name="f_tags" class="' + cls + '"' + st + ' value="' + esc(v || '') + '" placeholder="Comma separated, e.g. airdrop-claim, reviewed">';
    if (k === 'type') return ui.select('f_' + k, TYPES.map(function (c) { return { value: c, label: TYPE_NAMES[c] }; }), TYPES.indexOf(v) >= 0 ? v : 'BUY');
    if (k === 'direction') return ui.select('f_' + k, [{ value: 'IN', label: 'Incoming' }, { value: 'OUT', label: 'Outgoing' }], v || 'IN');
    if (k === 'status') return ui.select('f_' + k, [{ value: 'CONFIRMED', label: 'Completed' }, { value: 'PENDING', label: 'Pending' }, { value: 'FAILED', label: 'Failed' }], v || 'CONFIRMED');
    if (k === 'asset') return ui.select('f_' + k, assetsList(), v || 'BTC');
    if (k === 'date') return '<input name="f_date" type="datetime-local" class="' + cls + '"' + st + ' value="' + esc(toLocalInput(v)) + '">';
    if (k === 'amount' || k === 'valueUsd' || k === 'feeUsd') return '<div class="flex gap-2"><input name="f_' + k + '" type="number" step="any" min="0" class="' + cls + '"' + st + ' value="' + esc(v == null ? '' : v) + '">' + (k === 'valueUsd' ? ui.btn('Market price', { size: 'sm', data: 'data-market', cls: 'shrink-0 h-[34px]' }) : '') + '</div>';
    if (k === 'note') return '<textarea name="f_note" rows="2" class="' + cls + '">' + esc(v || '') + '</textarea>';
    return '<input name="f_' + k + '" class="' + cls + (k === 'hash' ? ' font-mono' : '') + '"' + st + ' value="' + esc(v || '') + '" spellcheck="false">';
  }

  function attachHtml(id) {
    var list = (CF.db.attachments || {})[id] || [];
    return '<ul class="border border-line rounded divide-y divide-line text-[13px]">' + (list.length ? list.map(function (f, i) { return '<li class="flex items-center justify-between gap-3 px-3 py-2"><span class="min-w-0"><span class="block text-slate-950 truncate">' + esc(f.name) + '</span><span class="block text-[12px] text-mute">' + Math.max(1, Math.round(f.size / 1024)) + ' KB · ' + esc(f.by) + ' · ' + CF.ago(f.at) + '</span></span>' + (CF.readOnly() ? '' : '<button type="button" data-rmatt="' + i + '" class="text-[12px] font-medium text-mute hover:text-red-700">Remove</button>') + '</li>'; }).join('') : '<li class="px-3 py-2.5 text-mute">No files. Attach receipts, statements or invoices that support this transaction.</li>') + '</ul>' +
      (CF.readOnly() ? '' : '<label class="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-700 hover:text-slate-950 cursor-pointer"><input type="file" data-attach class="sr-only">' + CF.icon('plus', 'w-3.5 h-3.5') + 'Attach file</label>');
  }
  function commentsHtml(id) {
    var list = (CF.db.comments || {})[id] || [];
    return '<ul class="space-y-2 text-[13px]">' + list.map(function (c) { return '<li class="border border-line rounded px-3 py-2"><span class="block text-[12px] text-mute">' + esc(c.who) + ' · ' + CF.ago(c.at) + '</span><span class="block text-slate-950 whitespace-pre-wrap">' + esc(c.text) + '</span></li>'; }).join('') + '</ul>' +
      '<div class="mt-2 flex gap-2"><textarea data-comment rows="1" class="cf-input" placeholder="Add a comment for your accountant or team"></textarea>' + ui.btn('Post', { size: 'sm', data: 'data-postcomment', cls: 'shrink-0 self-start h-[34px]' }) + '</div>';
  }
  function matchCandidates(t) {
    var dir = t.direction === 'OUT' ? 'IN' : 'OUT';
    return CF.tax.effectiveAll().filter(function (x) { return x.id !== t.id && x.accountId !== t.accountId && x.asset === t.asset && x.direction === dir && (x.category === 'TRANSFER' || x.category === 'UNKNOWN') && !x.transferMatch && Math.abs(Date.parse(x.date) - Date.parse(t.date)) <= 7 * 86400000; })
      .sort(function (a, b) { return Math.abs(a.amount - t.amount) - Math.abs(b.amount - t.amount); }).slice(0, 8);
  }
  function matchDrawer(t, after) {
    var cands = matchCandidates(t);
    CF.drawer({
      eyebrow: 'Transfer', title: 'Match with the other side',
      body: '<p class="text-[13px] text-slate-700 mb-3">Pick the ' + (t.direction === 'OUT' ? 'deposit' : 'withdrawal') + ' in another account that is the other side of this ' + CF.num(t.amount, 8) + ' ' + esc(t.asset) + ' transfer. Cost basis then moves with the coins.</p>' +
        (cands.length ? '<div class="space-y-2">' + cands.map(function (c, i) { return '<label class="flex items-start gap-3 border border-line rounded px-3 py-2.5 cursor-pointer hover:border-slate-400 has-[:checked]:border-slate-950 has-[:checked]:bg-wash"><input type="radio" name="m" value="' + c.id + '"' + (i ? '' : ' checked') + ' class="mt-1 accent-slate-900"><span><span class="block text-[14px] font-medium text-slate-950">' + esc(ui.accountName ? CF.account(c.accountId).name : '') + ' · ' + CF.num(c.amount, 8) + ' ' + esc(c.asset) + '</span><span class="block text-[12px] text-mute">' + CF.dateTime(c.date) + ' · ' + (Math.abs(c.amount - t.amount) < 1e-9 ? 'same amount' : 'differs by ' + CF.num(Math.abs(c.amount - t.amount), 8) + ' (likely the network fee)') + '</span></span></label>'; }).join('') + '</div>' : '<p class="text-[13px] text-mute">No unmatched ' + (t.direction === 'OUT' ? 'deposits' : 'withdrawals') + ' of ' + esc(t.asset) + ' within 7 days in your other accounts. Connect the other wallet, or add the address to your other addresses.</p>'),
      footer: ui.btn('Cancel', { data: 'data-close' }) + (cands.length ? ui.btn('Match transfer', { kind: 'primary', data: 'data-domatch' }) : ''),
      mount: function (box, close) {
        var b = box.querySelector('[data-domatch]'); if (!b) return;
        b.addEventListener('click', function () {
          var other = box.querySelector('input[name="m"]:checked').value;
          close();
          CF.withUndo('Transfer matched', function () {
            CF.db.resolutions[t.id] = Object.assign({}, CF.db.resolutions[t.id], { category: 'TRANSFER', transferMatch: other, matchState: 'MATCHED', treatAs: null });
            CF.db.resolutions[other] = Object.assign({}, CF.db.resolutions[other], { category: 'TRANSFER', transferMatch: t.id, matchState: 'MATCHED' });
            logTx(t.id, 'Matched with ' + other); logTx(other, 'Matched with ' + t.id);
          });
          if (after) after();
        });
      }
    });
  }
  function splitDrawer(t, after) {
    CF.drawer({
      eyebrow: 'Transaction', title: 'Split transaction',
      body: '<p class="text-[13px] text-slate-700 mb-4">Split ' + CF.num(t.amount, 8) + ' ' + esc(t.asset) + ' into two transactions, for example when one withdrawal was part sale and part transfer.</p><div class="grid sm:grid-cols-2 gap-3">' +
        ui.field('First part', '<input name="p1" type="number" step="any" min="0" class="cf-input num" value="' + Math.round(t.amount / 2 * 1e8) / 1e8 + '">') +
        ui.field('Second part category', catSelect('c2', t.category, t.direction)) + '</div><p data-serr class="hidden mt-2 text-[13px] text-red-700"></p>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Split', { kind: 'primary', data: 'data-dosplit' }),
      mount: function (box, close) {
        box.querySelector('[data-dosplit]').addEventListener('click', function () {
          var p1 = parseFloat(box.querySelector('[name="p1"]').value), c2 = box.querySelector('[name="c2"]').value;
          if (!(p1 > 0) || p1 >= t.amount) { var er = box.querySelector('[data-serr]'); er.textContent = 'Enter an amount greater than 0 and less than ' + CF.num(t.amount, 8) + '.'; er.classList.remove('hidden'); return; }
          var p2 = Math.round((t.amount - p1) * 1e10) / 1e10, nid = CF.uid('t'), raw = rawTx(t.id), unit = t.valueUsd != null ? t.valueUsd / t.amount : null;
          close();
          CF.withUndo('Transaction split in two', function () {
            CF.db.resolutions[t.id] = Object.assign({}, CF.db.resolutions[t.id], { amount: p1 }, unit != null ? { priceUsd: Math.round(unit * 1e6) / 1e6 } : {});
            var copy = {}; for (var k in raw) copy[k] = raw[k];
            copy.id = nid; copy.amount = p2; copy.category = c2; copy.valueUsd = unit != null ? Math.round(unit * p2 * 100) / 100 : null; copy.priceUsd = unit; copy.feeUsd = 0; copy.note = 'Split from ' + t.id; copy.splitFrom = t.id; delete copy.transferMatch; delete copy.swapWith;
            CF.db.transactions.push(copy); CF.db.transactions.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
            logTx(t.id, 'Split: ' + p2 + ' ' + t.asset + ' moved to a new transaction');
          });
          if (after) after(nid);
        });
      }
    });
  }
  CF.ruleDrawer = function (rule, prefill) {
    var r = rule || { id: null, name: '', match: prefill || {}, set: { category: (prefill && prefill.category) || 'TRADE' } };
    var m = r.match || {};
    CF.drawer({
      eyebrow: 'Categorization rules', title: rule ? 'Edit rule' : 'New rule',
      body: '<form data-rf class="space-y-4">' + ui.field('Name', '<input name="name" class="cf-input" value="' + esc(r.name || '') + '" placeholder="e.g. Uniswap contract calls are trades">') +
        '<fieldset class="border border-line rounded p-3 space-y-3"><legend class="px-1 text-[12px] font-semibold uppercase tracking-wider text-mute">When a transaction matches</legend><div class="grid sm:grid-cols-2 gap-3">' +
        ui.field('Account', ui.select('accountId', [{ value: '', label: 'Any account' }].concat(CF.db.accounts.map(function (a) { return { value: a.id, label: a.name }; })), m.accountId || '')) +
        ui.field('Asset', ui.select('asset', [{ value: '', label: 'Any asset' }].concat(assetsList().map(function (o) { return typeof o === 'string' ? { value: o, label: o } : o; })), m.asset || '')) +
        ui.field('Direction', ui.select('direction', [{ value: '', label: 'Either' }, { value: 'IN', label: 'Incoming' }, { value: 'OUT', label: 'Outgoing' }], m.direction || '')) +
        ui.field('Imported type', ui.select('type', [{ value: '', label: 'Any type' }].concat(TYPES.map(function (k) { return { value: k, label: TYPE_NAMES[k] }; })), m.type || '')) + '</div>' +
        ui.field('Note or contract contains', '<input name="noteContains" class="cf-input" value="' + esc(m.noteContains || '') + '" placeholder="e.g. 0x7a25 or Uniswap">') +
        ui.field('Counterparty address', '<input name="counterparty" class="cf-input font-mono" value="' + esc(m.counterparty || '') + '" spellcheck="false">') + '</fieldset>' +
        '<fieldset class="border border-line rounded p-3"><legend class="px-1 text-[12px] font-semibold uppercase tracking-wider text-mute">Then</legend>' + ui.field('Set category to', catSelect('category', r.set.category)) +
        '<label class="mt-3 flex items-center gap-2 text-[13px]"><input type="checkbox" name="spam" class="accent-slate-900"' + (r.set.isSpam ? ' checked' : '') + '>Also mark as spam</label></fieldset>' +
        '<p data-rprev class="text-[13px] text-mute"></p><p data-rerr class="hidden text-[13px] text-red-700"></p></form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn(rule ? 'Save rule' : 'Create rule', { kind: 'primary', data: 'data-saverule' }),
      mount: function (box, close) {
        var f = box.querySelector('[data-rf]');
        function read() { var d = CF.formData(f); var mm = {}; ['accountId', 'asset', 'direction', 'type', 'noteContains', 'counterparty'].forEach(function (k) { if (d[k]) mm[k] = d[k].trim(); }); return { name: (d.name || '').trim(), match: mm, set: { category: d.category, isSpam: !!f.spam.checked } }; }
        function preview() {
          var x = read(); var n = 0;
          if (Object.keys(x.match).length) n = CF.db.transactions.filter(function (t) { var mm = x.match; return (!mm.accountId || mm.accountId === t.accountId) && (!mm.asset || mm.asset === t.asset) && (!mm.direction || mm.direction === t.direction) && (!mm.type || mm.type === t.type) && (!mm.noteContains || (t.note || '').toLowerCase().indexOf(mm.noteContains.toLowerCase()) >= 0) && (!mm.counterparty || (t.toAddress || t.fromAddress || '').toLowerCase() === mm.counterparty.toLowerCase()); }).length;
          box.querySelector('[data-rprev]').textContent = Object.keys(x.match).length ? 'Matches ' + plural(n, 'transaction') + ' today. Transactions you categorized yourself are not changed.' : 'Add at least one condition.';
        }
        f.addEventListener('input', preview); f.addEventListener('change', preview); preview();
        box.querySelector('[data-saverule]').addEventListener('click', function () {
          var x = read(), er = box.querySelector('[data-rerr]');
          if (!Object.keys(x.match).length) { er.textContent = 'Add at least one condition.'; er.classList.remove('hidden'); return; }
          if (!x.name) x.name = 'Set ' + CF.tax.CATEGORIES[x.set.category];
          close();
          CF.withUndo(rule ? 'Rule saved' : 'Rule created', function () {
            CF.db.rules = CF.db.rules || [];
            if (rule) { var ex = CF.db.rules.find(function (z) { return z.id === rule.id; }); ex.name = x.name; ex.match = x.match; ex.set = x.set; }
            else CF.db.rules.push({ id: 'r' + Date.now(), name: x.name, match: x.match, set: x.set, createdAt: new Date().toISOString(), by: me() });
          });
        });
      }
    });
  };
  function openTxDrawer(id, ctx) {
    var t = CF.txById(id);
    if (!t) { CF.toast('Transaction not found', 'error'); if (ctx && ctx.onClose) ctx.onClose(); return; }
    var raw = rawTx(id);
    var res = CF.db.resolutions[id] || {};
    var y = txYear(t);
    var item = CF.tax.review(y).find(function (i) { return i.txId === t.id; });
    var a = CF.account(t.accountId);
    var ro = CF.readOnly();
    var draft = {};
    var edited = editedKeys(id);
    var title = (TYPE_NAMES[t.type] || CF.label(t.type)) + ' · ' + CF.num(t.amount, 6) + ' ' + t.asset;
    var tags = (edited.length ? ui.tag('Edited', 'neutral') : '') + (item ? ui.tag('Needs review', 'warn') : '') + (t.isSpam ? ui.tag('Spam', 'neutral') : '');
    var rows = ['category', 'type', 'direction', 'date', 'asset', 'amount', 'valueUsd', 'priceSource', 'feeUsd', 'status', 'from', 'to', 'hash', 'note', 'tags'];
    function display(k) {
      var v = k === 'from' || k === 'to' ? (t[k] || fromTo(t)[k]) : t[k];
      var f = fmtField(k, v, t);
      if (k === 'valueUsd' && v == null) return '<span class="text-amber-700">No price</span>';
      if (k === 'valueUsd' && CF.fxTxLine) return esc(f) + CF.fxTxLine(t);
      if (k === 'hash' && v) return '<span class="font-mono text-[12px] break-all">' + esc(v) + '</span>';
      if (k === 'from' || k === 'to') return mono(v);
      if (k === 'priceSource') return v ? esc(v) : (t.valueUsd == null ? '<span class="text-mute">—</span>' : 'Market price feed' + (t.ruleId ? '' : ''));
      if (k === 'tags') return v ? String(v).split(',').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return ui.tag(x, 'neutral'); }).join(' ') : '<span class="text-mute">—</span>';
      if (k === 'feeUsd' && t.feeAsset && t.feeAsset !== 'USD' && t.feeAmount) return esc(CF.money(Number(v || 0))) + '<span class="text-mute"> · paid as ' + CF.num(t.feeAmount, 8) + ' ' + esc(t.feeAsset) + '</span>';
      return f == null ? '<span class="text-mute">—</span>' : esc(f);
    }
    function cell(k) {
      var mark = k in res ? '<span class="ml-2 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded px-1">Edited</span>' : '';
      if (ro) return '<div class="py-1 text-slate-950 min-w-0 break-words">' + display(k) + mark + '</div>';
      return '<button type="button" data-editf="' + k + '" class="group/f w-full text-left flex items-start justify-between gap-2 -mx-2 px-2 py-1 rounded hover:bg-wash"><span class="min-w-0 break-words text-slate-950">' + display(k) + mark + '</span><span class="text-mute opacity-0 group-hover/f:opacity-100 mt-0.5 shrink-0">' + PEN + '</span></button>';
    }
    var details = '<dl data-details>' +
      '<div class="grid grid-cols-[150px_minmax(0,1fr)] gap-4 py-2 border-b border-line"><dt class="text-[13px] text-mute pt-1">Account</dt><dd class="py-1">' + (a ? '<a href="#/accounts/' + a.id + '" class="text-slate-950 hover:underline">' + esc(a.name) + '</a><span class="text-mute"> · ' + (t.manual ? 'Added manually' : CONN_LABEL[a.method]) + '</span>' : 'Removed account') + '</dd></div>' +
      rows.map(function (k) { return '<div data-row="' + k + '" class="grid grid-cols-[150px_minmax(0,1fr)] gap-4 py-2 border-b border-line"><dt class="text-[13px] text-mute pt-1">' + FIELD_LABEL[k] + '</dt><dd data-cell="' + k + '" class="min-w-0">' + cell(k) + '</dd></div>'; }).join('') + '</dl>';
    var history = [];
    edited.forEach(function (k) { history.push('<li class="flex items-start justify-between gap-3 py-2.5"><span class="min-w-0"><span class="block text-slate-950">' + FIELD_LABEL[k] + ' changed</span><span class="block text-[12px] text-mute">Imported value: ' + esc(fmtField(k, raw && raw[k], raw) || '—') + '</span></span>' + (ro ? '' : '<button type="button" data-restore="' + k + '" class="shrink-0 text-[13px] font-medium text-slate-700 hover:text-slate-950 hover:underline">Restore</button>') + '</li>'); });
    ((CF.db.txLog || {})[id] || []).forEach(function (l) { history.push('<li class="py-2.5"><span class="block text-slate-950">' + esc(l.what) + '</span><span class="block text-[12px] text-mute">' + esc(l.who) + ' · ' + CF.ago(l.at) + '</span></li>'); });
    history.push('<li class="py-2.5"><span class="block text-slate-950">' + (t.manual ? 'Added manually' : t.csv ? 'Imported from CSV' : 'Imported from ' + esc(a ? a.name : 'account')) + '</span><span class="block text-[12px] text-mute">' + CF.date(a && a.connectedAt && !t.manual ? a.connectedAt : t.date) + '</span></li>');
    var body =
      (item ? '<div class="flex items-center justify-between gap-3 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] mb-5"><span class="text-amber-900 min-w-0">' + esc(item.title) + '</span><a href="#/review?item=' + encodeURIComponent(item.id) + '" class="shrink-0 font-medium text-amber-900 underline underline-offset-2">Resolve</a></div>' : '') +
      '<h3 class="text-[13px] font-semibold text-slate-950 mb-1">Details</h3>' + details +
      '<h3 class="text-[13px] font-semibold text-slate-950 mt-7 mb-3">Tax treatment</h3>' + treatment(t) +
      '<h3 class="text-[13px] font-semibold text-slate-950 mt-7 mb-2">Attachments</h3>' + attachHtml(id) +
      '<h3 class="text-[13px] font-semibold text-slate-950 mt-7 mb-2">Comments</h3>' + commentsHtml(id) +
      '<h3 class="text-[13px] font-semibold text-slate-950 mt-7 mb-1">Activity</h3><ul class="divide-y divide-line text-[13px]">' + history.join('') + '</ul>';
    CF.drawer({
      eyebrow: esc(a ? a.name : '') + ' · ' + CF.date(t.date),
      title: esc(title),
      subtitle: '<span class="inline-flex flex-wrap items-center gap-1.5 mt-1">' + tags + (ro ? '' : '<button type="button" data-txmore class="inline-flex items-center gap-1 h-6 px-2 rounded border border-line text-[12px] text-slate-700 hover:border-slate-400 hover:text-slate-950">' + DOTS + 'Actions</button>') + '</span>',
      wide: true,
      body: body,
      footer: '<div data-dirtybar class="flex flex-wrap items-center gap-2 w-full"></div>',
      onClose: ctx && ctx.onClose,
      mount: function (box, close) {
        bindCopy(box);
        var bar = box.querySelector('[data-dirtybar]');
        var footer = bar.parentElement;
        function n() { return Object.keys(draft).length; }
        function updateBar() {
          var c = n();
          footer.style.display = c ? '' : 'none';
          if (!c) return;
          var filed = CF.isFiled(y);
          bar.innerHTML = (filed ? '<span class="text-[13px] text-amber-800 mr-auto">Tax year ' + y + ' is filed. Saving creates a difference from the filed return.</span>' : '<span class="text-[13px] text-slate-950 mr-auto num">' + plural(c, 'unsaved change') + '</span>') +
            ui.btn('Discard', { data: 'data-discard' }) + ui.btn(CF.isLocked(y) ? 'Start amendment and save' : CF.amending(y) ? 'Save to amendment' : 'Save', { kind: 'primary', data: 'data-savetx' });
          bar.querySelector('[data-discard]').addEventListener('click', function () { Object.keys(draft).forEach(function (k) { box.querySelector('[data-cell="' + k + '"]').innerHTML = cell(k); box.querySelector('[data-row="' + k + '"]').classList.remove('bg-amber-50/40'); }); draft = {}; updateBar(); });
          bar.querySelector('[data-savetx]').addEventListener('click', save);
        }
        updateBar();
        function curVal(k) { return k in draft ? draft[k] : (k === 'from' || k === 'to' ? (t[k] || '') : t[k]); }
        box.addEventListener('click', function (e) {
          var b = e.target.closest('[data-editf]');
          if (b && !ro) {
            var k = b.getAttribute('data-editf');
            var c = box.querySelector('[data-cell="' + k + '"]');
            c.innerHTML = control(k, curVal(k));
            var inp = c.querySelector('[name="f_' + k + '"]');
            inp.focus();
            function upd() {
              var v = inp.value;
              var orig = k === 'date' ? toLocalInput(t.date) : (curOrig(k));
              if (String(v) === String(orig)) delete draft[k]; else draft[k] = v;
              box.querySelector('[data-row="' + k + '"]').classList.toggle('bg-amber-50/40', k in draft);
              updateBar();
            }
            inp.addEventListener('input', upd); inp.addEventListener('change', upd);
            inp.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.stopPropagation(); delete draft[k]; c.innerHTML = cell(k); box.querySelector('[data-row="' + k + '"]').classList.remove('bg-amber-50/40'); updateBar(); } });
            var mk = c.querySelector('[data-market]');
            if (mk) mk.addEventListener('click', function () {
              var amt = Number('amount' in draft ? draft.amount : t.amount);
              var dt = 'date' in draft ? new Date(draft.date + ':00Z').toISOString() : t.date;
              var as = 'asset' in draft ? draft.asset : t.asset;
              inp.value = Math.round(CF.tax.price(as, dt) * amt * 100) / 100; upd();
            });
            return;
          }
          var rs = e.target.closest('[data-restore]');
          if (rs) {
            var key = rs.getAttribute('data-restore');
            close();
            CF.withUndo(FIELD_LABEL[key] + ' restored to the imported value', function () {
              var r = Object.assign({}, CF.db.resolutions[id] || {});
              delete r[key]; if (key === 'valueUsd' || key === 'amount') delete r.priceUsd;
              CF.db.resolutions[id] = r; logTx(id, FIELD_LABEL[key] + ' restored to the imported value');
            });
            setTimeout(function () { openTxDrawer(id, ctx); }, 40);
          }
        });
        function curOrig(k) { var v = k === 'from' || k === 'to' ? (t[k] || '') : t[k]; return v == null ? '' : v; }
        function save() {
          var patch = {};
          Object.keys(draft).forEach(function (k) {
            var v = draft[k];
            if (k === 'date') { if (!v) return; patch.date = new Date(v + ':00Z').toISOString(); }
            else if (k === 'amount' || k === 'feeUsd') patch[k] = Number(v) || 0;
            else if (k === 'valueUsd') patch.valueUsd = v === '' ? null : Math.round(Number(v) * 100) / 100;
            else patch[k] = v;
          });
          if ('amount' in patch && !(patch.amount > 0)) { CF.toast('Amount must be greater than zero', 'warn'); return; }
          var amount = 'amount' in patch ? patch.amount : t.amount;
          if ('valueUsd' in patch) { patch.priceUsd = patch.valueUsd == null ? null : Math.round(patch.valueUsd / amount * 1e6) / 1e6; if (!('priceSource' in patch)) patch.priceSource = 'Manual estimate'; }
          else if ('amount' in patch && t.priceUsd != null) { patch.priceUsd = t.priceUsd; patch.valueUsd = Math.round(t.priceUsd * amount * 100) / 100; }
          var keys = Object.keys(draft);
          CF.requireOpen([y], function () {
          close();
          CF.withUndo('Transaction saved' + (CF.isFiled(y) ? ' to the ' + y + ' amendment' : ''), function () {
            CF.db.resolutions[id] = Object.assign({}, CF.db.resolutions[id], patch);
            keys.forEach(function (k) { logTx(id, FIELD_LABEL[k] + ' changed to ' + (fmtField(k, patch[k] != null ? patch[k] : draft[k], CF.txById(id)) || 'empty')); });
            CF.db.activity.unshift({ at: new Date().toISOString(), who: me(), what: 'Edited a ' + t.asset + ' transaction' });
          });
          setTimeout(function () { openTxDrawer(id, ctx); }, 40);
          });
        }
        box.addEventListener('change', function (e) {
          var at = e.target.closest('[data-attach]');
          if (at && at.files[0]) { var file = at.files[0]; CF.db.attachments = CF.db.attachments || {}; (CF.db.attachments[id] = CF.db.attachments[id] || []).push({ name: file.name, size: file.size, at: new Date().toISOString(), by: me() }); logTx(id, 'Attached ' + file.name); CF.save(); close(); setTimeout(function () { openTxDrawer(id, ctx); }, 40); CF.toast('File attached'); }
        });
        box.addEventListener('click', function (e) {
          var rm = e.target.closest('[data-rmatt]');
          if (rm) { var list = CF.db.attachments[id]; var gone = list.splice(Number(rm.getAttribute('data-rmatt')), 1)[0]; logTx(id, 'Removed attachment ' + gone.name); CF.save(); close(); setTimeout(function () { openTxDrawer(id, ctx); }, 40); return; }
          if (e.target.closest('[data-postcomment]')) { var ta = box.querySelector('[data-comment]'); var txt = ta.value.trim(); if (!txt) { ta.focus(); return; } CF.db.comments = CF.db.comments || {}; (CF.db.comments[id] = CF.db.comments[id] || []).push({ who: me() + (CF.readOnly() ? ' (accountant)' : ''), at: new Date().toISOString(), text: txt }); CF.save(); close(); setTimeout(function () { openTxDrawer(id, ctx); }, 40); CF.toast('Comment posted'); return; }
          if (e.target.closest('[data-savegift]')) {
            var gc = box.querySelector('[name="gcost"]').value, gd = box.querySelector('[name="gdate"]').value;
            if (gc === '' || !gd) { CF.toast('Enter the giver\'s cost and date', 'warn'); return; }
            close(); CF.withUndo('Gift details saved', function () { CF.db.resolutions[id] = Object.assign({}, CF.db.resolutions[id], { donorBasisUsd: Number(gc), donorAcquiredAt: gd + 'T12:00:00Z' }); logTx(id, 'Gift basis set'); });
            setTimeout(function () { openTxDrawer(id, ctx); }, 40);
          }
        });
        var more = box.querySelector('[data-txmore]');
        if (more) more.addEventListener('click', function () {
          CF.menu(more, [
            { label: 'Change category', meta: '›', onClick: function () { setTimeout(function () { CF.menu(more, [{ header: 'Set category' }].concat(categoryItems(t.direction, function (k) { close(); setCategory([id], k); setTimeout(function () { openTxDrawer(id, ctx); }, 40); }, t.category)), { alignLeft: true }); }, 0); } },
            { label: 'Create rule from this', onClick: function () { close(); CF.ruleDrawer(null, { accountId: t.accountId, asset: t.asset, direction: t.direction, type: t.type, noteContains: (t.note || '').match(/0x[0-9a-fA-F]{4}/) ? (t.note || '').match(/0x[0-9a-fA-F]{4}/)[0] : '', category: t.category === 'UNKNOWN' ? 'TRADE' : t.category }); } },
            (t.category === 'TRANSFER' || t.category === 'UNKNOWN') && !t.transferMatch ? { label: 'Match with the other side', onClick: function () { close(); matchDrawer(t, function () { setTimeout(function () { openTxDrawer(id, ctx); }, 60); }); } } : null,
            { label: 'Split transaction', onClick: function () { close(); splitDrawer(t, function () { setTimeout(function () { openTxDrawer(id, ctx); }, 60); }); } },
            { label: t.isSpam ? 'Mark as not spam' : 'Mark as spam', onClick: function () { close(); setSpam([id], !t.isSpam); } },
            t.hash ? { label: 'Copy transaction ID', onClick: function () { CF.copy(t.hash); } } : null,
            { label: 'Export', onClick: function () { downloadCsv([t], 'coinfetchr-' + id + '.csv'); CF.toast('Exported 1 transaction'); } },
            '-',
            { label: 'Delete transaction', danger: true, onClick: function () { close(); deleteTx([id]); } }
          ].filter(Boolean), { alignLeft: true });
        });
      }
    });
  }

  function addTx(ctx, accountId) {
    if (CF.readOnly()) { CF.toast('You have read-only access to this workspace', 'warn'); return; }
    var pq = CF.query();
    var acc0 = CF.account(accountId || pq.account) || CF.db.accounts[0];
    if (!acc0) { CF.toast('Connect an account first', 'warn'); return; }
    function row(label, ctrl, opt) { return '<div class="grid grid-cols-[150px_minmax(0,1fr)] gap-4 py-2.5 border-b border-line items-center"><label class="text-[13px] text-mute">' + label + (opt ? '' : '') + '</label><div class="min-w-0">' + ctrl + '</div></div>'; }
    var st = ' style="height:34px"';
    var required =
      row('Account', ui.select('accountId', CF.db.accounts.map(function (a) { return { value: a.id, label: a.name }; }), acc0.id)) +
      row('Tax category', catSelect('category', 'TRADE')) +
      row('Date and time (UTC)', '<input name="date" type="datetime-local" class="cf-input"' + st + ' value="2026-11-20T12:00">') +
      row('Asset', ui.select('asset', assetsList(), pq.asset || 'BTC')) +
      row('Amount', '<input name="amount" type="number" step="any" min="0" class="cf-input"' + st + ' placeholder="0.00" value="' + esc(pq.amount || '') + '">') +
      '<div data-giftrow class="hidden">' + row('Giver\'s total cost', '<input name="donorBasis" type="number" step="any" min="0" class="cf-input"' + st + ' placeholder="USD">') + row('Giver acquired on', '<input name="donorDate" type="date" class="cf-input"' + st + '>') + '</div>' +
      row('Value (USD)', '<div class="flex gap-2"><input name="value" type="number" step="any" min="0" class="cf-input"' + st + ' placeholder="Filled from market price">' + ui.btn('Market price', { size: 'sm', data: 'data-market', cls: 'shrink-0 h-[34px]' }) + '</div>');
    var more =
      row('Direction', ui.select('direction', [{ value: 'IN', label: 'Incoming' }, { value: 'OUT', label: 'Outgoing' }], pq.direction === 'OUT' ? 'OUT' : 'IN')) +
      row('Type', ui.select('type', TYPES.map(function (k) { return { value: k, label: TYPE_NAMES[k] }; }), 'BUY')) +
      row('Status', ui.select('status', [{ value: 'CONFIRMED', label: 'Completed' }, { value: 'PENDING', label: 'Pending' }, { value: 'FAILED', label: 'Failed' }], 'CONFIRMED')) +
      row('Fee (USD)', '<input name="fee" type="number" step="any" min="0" class="cf-input"' + st + ' value="0">') +
      row('From', '<input name="from" class="cf-input"' + st + ' spellcheck="false">') +
      row('To', '<input name="to" class="cf-input"' + st + ' spellcheck="false">') +
      row('Transaction ID', '<input name="hash" class="cf-input font-mono"' + st + ' spellcheck="false">') +
      row('Note', '<textarea name="note" rows="2" class="cf-input"></textarea>');
    CF.drawer({
      eyebrow: 'New transaction',
      title: 'Add transaction',
      wide: true,
      body: '<form data-addform>' + required + '<details class="mt-4"><summary class="cursor-pointer list-none inline-flex items-center gap-1 text-[13px] font-medium text-slate-700 hover:text-slate-950">' + CF.icon('chevron', 'chev w-3.5 h-3.5 transition-transform') + 'More fields</summary><div class="mt-2">' + more + '</div></details></form>',
      footer: '<span data-hint class="mr-auto self-center text-[13px] text-mute">Enter an amount to continue</span>' + ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Add transaction', { kind: 'primary', data: 'data-create', disabled: true }),
      onClose: ctx && ctx.onClose,
      mount: function (box, close) {
        var form = box.querySelector('[data-addform]');
        var btn = box.querySelector('[data-create]');
        var hint = box.querySelector('[data-hint]');
        function valid() { var f = CF.formData(form); return f.accountId && f.date && Number(f.amount) > 0; }
        function upd() { var ok = valid(); btn.disabled = !ok; hint.textContent = ok ? 'Ready to add' : 'Enter an amount to continue'; }
        form.addEventListener('input', upd); form.addEventListener('change', function (e) {
          if (e.target.name === 'category' || e.target.name === 'direction') {
            var f = CF.formData(form), tp = form.querySelector('[name=type]');
            var map = { TRADE: f.direction === 'OUT' ? 'SELL' : 'BUY', TRANSFER: f.direction === 'OUT' ? 'WITHDRAWAL' : 'DEPOSIT', STAKING_REWARD: 'STAKING_REWARD', AIRDROP: 'AIRDROP', INCOME: 'INCOME', MINING_REWARD: 'INCOME', EXPENSE: 'SPEND' };
            if (map[f.category]) tp.value = map[f.category];
            var fixed = CF.tax.CAT_DIRECTION[f.category]; if (fixed) form.querySelector('[name=direction]').value = fixed;
            box.querySelector('[data-giftrow]').classList.toggle('hidden', f.category !== 'GIFT_RECEIVED');
          }
          upd();
        });
        box.querySelector('[data-market]').addEventListener('click', function () {
          var f = CF.formData(form);
          if (!(Number(f.amount) > 0) || !f.date) { form.querySelector('[name=amount]').focus(); return; }
          form.querySelector('[name=value]').value = Math.round(CF.tax.price(f.asset, new Date(f.date + ':00Z').toISOString()) * Number(f.amount) * 100) / 100;
        });
        btn.addEventListener('click', function () {
          if (!valid()) return;
          var f = CF.formData(form);
          var amount = Number(f.amount);
          var iso = new Date(f.date + ':00Z').toISOString();
          var value = f.value === '' ? Math.round(CF.tax.price(f.asset, iso) * amount * 100) / 100 : Math.round(Number(f.value) * 100) / 100;
          var maxN = CF.db.transactions.reduce(function (m, t) { var nn = Number(String(t.id).replace(/\D/g, '')); return nn > m ? nn : m; }, 0);
          var nid = 't' + (maxN + 1);
          var tx = { id: nid, accountId: f.accountId, date: iso, type: f.type, category: f.category, direction: f.direction, asset: f.asset, amount: amount, priceUsd: Math.round(value / amount * 1e6) / 1e6, valueUsd: value, feeUsd: Number(f.fee) || 0, note: f.note || '', status: f.status, hash: f.hash || null, from: f.from || '', to: f.to || '', manual: true };
          if (f.category === 'TRANSFER') tx.transferMatch = null;
          if (f.category === 'GIFT_RECEIVED' && f.donorBasis !== '') { tx.donorBasisUsd = Number(f.donorBasis); if (f.donorDate) tx.donorAcquiredAt = f.donorDate + 'T12:00:00Z'; }
          var y = Number(iso.slice(0, 4));
          CF.requireOpen([y], function () {
          close();
          CF.withUndo('Transaction added' + (CF.isFiled(y) ? ' to the ' + y + ' amendment' : ''), function () {
            CF.db.transactions.push(tx);
            CF.db.transactions.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
            logTx(nid, 'Added manually');
            CF.db.activity.unshift({ at: new Date().toISOString(), who: me(), what: 'Added a ' + CF.tax.CATEGORIES[f.category].toLowerCase() + ' transaction manually (' + amount + ' ' + f.asset + ')' });
          });
          setTimeout(function () { if (ctx && ctx.open) ctx.open(nid); else openTxDrawer(nid, ctx); }, 40);
          });
        });
      }
    });
  }

  var MAP_FIELDS = [['date', 'Date', true], ['type', 'Type or side', false], ['asset', 'Asset', true], ['amount', 'Amount', true], ['value', 'Total value (USD)', false], ['price', 'Price (USD)', false], ['fee', 'Fee (USD)', false], ['hash', 'Transaction ID', false], ['note', 'Note', false]];
  var GUESS = { date: ['date', 'time', 'timestamp'], type: ['type', 'side', 'transaction type', 'operation'], asset: ['asset', 'coin', 'currency', 'symbol', 'token'], amount: ['amount', 'quantity', 'qty', 'size'], value: ['total', 'value', 'subtotal', 'usd amount'], price: ['price', 'spot price', 'rate'], fee: ['fee', 'fees', 'commission'], hash: ['tx', 'hash', 'transaction id', 'txid', 'id'], note: ['note', 'notes', 'description', 'memo'] };
  function guessMap(head) {
    var m = {}, used = {};
    MAP_FIELDS.forEach(function (fd) { var cands = GUESS[fd[0]]; for (var i = 0; i < head.length; i++) { var h = head[i].toLowerCase().trim(); if (used[i]) continue; if (cands.some(function (c) { return h === c || h.indexOf(c) >= 0; })) { m[fd[0]] = i; used[i] = 1; break; } } });
    return m;
  }
  function typeOf(v, amount) {
    var x = String(v || '').toLowerCase();
    if (/buy|purchase|bought/.test(x)) return ['BUY', 'TRADE', 'IN'];
    if (/sell|sold/.test(x)) return ['SELL', 'TRADE', 'OUT'];
    if (/stak|reward/.test(x)) return ['STAKING_REWARD', 'STAKING_REWARD', 'IN'];
    if (/interest|earn/.test(x)) return ['INCOME', 'INCOME', 'IN'];
    if (/airdrop/.test(x)) return ['AIRDROP', 'AIRDROP', 'IN'];
    if (/deposit|receive/.test(x)) return ['DEPOSIT', 'TRANSFER', 'IN'];
    if (/withdraw|send/.test(x)) return ['WITHDRAWAL', 'TRANSFER', 'OUT'];
    if (/fee/.test(x)) return ['WITHDRAWAL', 'FEE', 'OUT'];
    return amount < 0 ? ['SELL', 'TRADE', 'OUT'] : ['BUY', 'TRADE', 'IN'];
  }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[$,\s]/g, '')); return isNaN(n) ? null : n; }
  function buildRows(parsed, map) {
    var out = [], bad = 0;
    parsed.rows.forEach(function (r) {
      var d = new Date(r[map.date]); var amt = num(r[map.amount]); var asset = String(r[map.asset] || '').trim().toUpperCase();
      if (isNaN(d) || amt == null || amt === 0 || !asset) { bad++; return; }
      var tp = typeOf(map.type != null ? r[map.type] : '', amt);
      var a = Math.abs(amt), iso = d.toISOString();
      var val = map.value != null ? num(r[map.value]) : null; var pr = map.price != null ? num(r[map.price]) : null;
      if (val == null && pr != null) val = pr * a;
      if (val == null) val = Math.round(CF.tax.price(asset, iso) * a * 100) / 100;
      out.push({ date: iso, type: tp[0], category: tp[1], direction: tp[2], asset: asset, amount: a, valueUsd: Math.round(Math.abs(val) * 100) / 100, priceUsd: Math.round(Math.abs(val) / a * 1e6) / 1e6, feeUsd: map.fee != null ? Math.abs(num(r[map.fee]) || 0) : 0, hash: map.hash != null ? String(r[map.hash] || '').trim() || null : null, note: map.note != null ? String(r[map.note] || '') : '' });
    });
    return { rows: out, bad: bad };
  }
  function isDup(acc, r) {
    return CF.db.transactions.some(function (t) { return t.accountId === acc && ((r.hash && t.hash && t.hash === r.hash) || (t.asset === r.asset && t.direction === r.direction && Math.abs(t.amount - r.amount) < 1e-9 && Math.abs(Date.parse(t.date) - Date.parse(r.date)) < 60000)); });
  }
  function sampleText() {
    var base = Date.parse('2026-10-01T10:00:00Z');
    var rows = [['Buy', 'ETH', 0.35], ['Buy', 'SOL', 6], ['Sell', 'ETH', -0.12], ['Staking Income', 'SOL', 0.21], ['Sell', 'SOL', -2.5]];
    return 'Timestamp,Transaction Type,Asset,Quantity Transacted,Spot Price at Transaction,Fees,Notes\n' + rows.map(function (r, i) { var iso = new Date(base + i * 6 * 86400000).toISOString(); return [iso, r[0], r[1], r[2], (Math.round(CF.tax.price(r[1], iso) * 100) / 100), r[0] === 'Staking Income' ? 0 : 1.25, 'Sample row ' + (i + 1)].join(','); }).join('\n');
  }
  function importCsv(accountId) {
    if (CF.readOnly()) { CF.toast('You have read-only access to this workspace', 'warn'); return; }
    var target = accountId || (CF.db.accounts.find(function (a) { return a.method === 'CSV'; }) || CF.db.accounts[0] || {}).id;
    var parsed = null, map = {}, fname = null;
    function mapUi() {
      if (!parsed) return '';
      return '<h3 class="text-[13px] font-semibold text-slate-950 mt-6 mb-1">Column mapping</h3><p class="text-[13px] text-mute mb-3">' + esc(fname) + ' · ' + plural(parsed.rows.length, 'row') + '. Check that each field points at the right column.</p>' +
        '<div class="grid sm:grid-cols-3 gap-3">' + MAP_FIELDS.map(function (fd) { return ui.field(fd[1] + (fd[2] ? '' : ' <span class="text-mute font-normal">optional</span>'), '<select data-map="' + fd[0] + '" class="cf-input" style="height:34px"><option value="">Not in file</option>' + parsed.head.map(function (h, i) { return '<option value="' + i + '"' + (map[fd[0]] === i ? ' selected' : '') + '>' + esc(h) + '</option>'; }).join('') + '</select>'); }).join('') + '</div><div data-prev2 class="mt-5"></div>';
    }
    function prevUi(box) {
      var el = box.querySelector('[data-prev2]'), btn = box.querySelector('[data-doimport]');
      if (!el) return;
      var miss = MAP_FIELDS.filter(function (fd) { return fd[2] && map[fd[0]] == null; });
      if (miss.length) { el.innerHTML = '<p class="text-[13px] text-red-700">Map ' + miss.map(function (f) { return f[1]; }).join(', ') + ' to continue.</p>'; btn.disabled = true; return; }
      var acc = box.querySelector('[name="acc"]').value;
      var b = buildRows(parsed, map);
      b.rows.forEach(function (r) { r.dup = isDup(acc, r); });
      var fresh = b.rows.filter(function (r) { return !r.dup; });
      el.innerHTML = '<p class="text-[13px] text-slate-950 mb-2"><strong>' + plural(fresh.length, 'new transaction') + '</strong>' + (b.rows.length - fresh.length ? ' · ' + plural(b.rows.length - fresh.length, 'duplicate') + ' skipped' : '') + (b.bad ? ' · ' + plural(b.bad, 'row') + ' unreadable' : '') + '</p>' +
        ui.table({ dense: true, rowClick: false, minW: '560px', rows: b.rows.slice(0, 8), columns: [
          { label: 'Date', render: function (r) { return '<span class="whitespace-nowrap">' + CF.date(r.date) + '</span>'; } },
          { label: 'Type', render: function (r) { return TYPE_NAMES[r.type] || r.type; } },
          { label: 'Amount', align: 'right', render: function (r) { return '<span class="whitespace-nowrap">' + (r.direction === 'IN' ? '+' : '−') + r.amount + ' ' + esc(r.asset) + '</span>'; } },
          { label: 'Value (USD)', align: 'right', render: function (r) { return CF.money(r.valueUsd); } },
          { label: 'Status', render: function (r) { return r.dup ? ui.status('Duplicate · skipped', 'muted') : ui.status('New', 'good'); } }
        ] }) + (b.rows.length > 8 ? '<p class="mt-1 text-[12px] text-mute">and ' + (b.rows.length - 8) + ' more</p>' : '');
      btn.disabled = !fresh.length; btn.textContent = fresh.length ? 'Import ' + plural(fresh.length, 'transaction') : 'Nothing new to import';
      box._rows = fresh;
    }
    CF.drawer({
      eyebrow: 'Import',
      title: 'Import transactions from CSV',
      wide: true,
      body: '<div class="grid grid-cols-[150px_minmax(0,1fr)] gap-4 py-2.5 border-b border-line items-center"><label class="text-[13px] text-mute">Add to account</label>' + ui.select('acc', CF.db.accounts.map(function (a) { return { value: a.id, label: a.name }; }), target) + '</div>' +
        '<label data-drop class="mt-5 flex flex-col items-center justify-center gap-1.5 border border-dashed border-slate-300 rounded px-6 py-8 text-center cursor-pointer hover:border-slate-500 hover:bg-wash"><input type="file" accept=".csv,text/csv" class="hidden" data-file><span data-fname class="text-[14px] text-slate-950 font-medium">Drop a CSV file here, or click to choose</span><span class="text-[13px] text-mute">Exports from Coinbase, Kraken, Binance and most exchanges work as-is</span></label>' +
        '<div class="mt-2 flex justify-between text-[13px]"><button type="button" data-sample class="text-slate-700 hover:text-slate-950 underline underline-offset-2">Use a sample file</button><button type="button" data-tpl class="text-slate-700 hover:text-slate-950 underline underline-offset-2">Download template</button></div>' +
        '<div data-preview></div>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Import', { kind: 'primary', data: 'data-doimport', disabled: true }),
      mount: function (box, close) {
        var btn = box.querySelector('[data-doimport]');
        function load(name, text) {
          var lines = text.replace(/\r/g, '').split('\n').filter(function (l) { return l.trim(); });
          if (lines.length < 2) { box.querySelector('[data-preview]').innerHTML = '<p class="mt-4 text-[13px] text-red-700">The file has no data rows.</p>'; btn.disabled = true; return; }
          var head = CF.tax.splitCsv(lines[0]);
          parsed = { head: head, rows: lines.slice(1).map(CF.tax.splitCsv) }; fname = name; map = guessMap(head);
          box.querySelector('[data-fname]').textContent = name;
          box.querySelector('[data-preview]').innerHTML = mapUi(); prevUi(box);
        }
        function readFile(f) { var rd = new FileReader(); rd.onload = function () { load(f.name, String(rd.result)); }; rd.readAsText(f); }
        box.querySelector('[data-file]').addEventListener('change', function (e) { var f = e.target.files[0]; if (f) readFile(f); });
        var drop = box.querySelector('[data-drop]');
        drop.addEventListener('dragover', function (e) { e.preventDefault(); });
        drop.addEventListener('drop', function (e) { e.preventDefault(); var f = e.dataTransfer.files[0]; if (f) readFile(f); });
        box.querySelector('[data-sample]').addEventListener('click', function () { load('sample_coinbase_export.csv', sampleText()); });
        box.querySelector('[data-tpl]').addEventListener('click', function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['Date,Type,Asset,Amount,Total value (USD),Fee (USD),Transaction ID,Note\n2026-01-15T14:30:00Z,Buy,BTC,0.01,950.00,4.50,,Example\n'], { type: 'text/csv' })); a.download = 'coinfetchr-import-template.csv'; a.click(); CF.toast('Template downloaded'); });
        box.addEventListener('change', function (e) { var sm = e.target.closest('[data-map]'); if (sm) { var v = sm.value; if (v === '') delete map[sm.getAttribute('data-map')]; else map[sm.getAttribute('data-map')] = Number(v); prevUi(box); } if (e.target.name === 'acc') prevUi(box); });
        btn.addEventListener('click', function () {
          var rows = box._rows; if (!rows || !rows.length) return;
          var acc = box.querySelector('[name="acc"]').value;
          var batch = 'b' + Date.now();
          close();
          CF.withUndo(plural(rows.length, 'transaction') + ' imported', function () {
            rows.forEach(function (r) { CF.db.transactions.push({ id: CF.uid('t'), accountId: acc, date: r.date, type: r.type, category: r.category, direction: r.direction, asset: r.asset, amount: r.amount, priceUsd: r.priceUsd, valueUsd: r.valueUsd, feeUsd: r.feeUsd, note: r.note || ('Imported from ' + fname), status: 'CONFIRMED', hash: r.hash, csv: true, batchId: batch }); });
            CF.db.transactions.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
            CF.db.importBatches = CF.db.importBatches || [];
            CF.db.importBatches.unshift({ id: batch, accountId: acc, file: fname, count: rows.length, at: new Date().toISOString(), by: me() });
            CF.db.activity.unshift({ at: new Date().toISOString(), who: me(), what: 'Imported ' + plural(rows.length, 'transaction') + ' from ' + fname + ' into ' + CF.account(acc).name });
          });
        });
      }
    });
  }
  function undoImport(b) {
    var n = CF.db.transactions.filter(function (t) { return t.batchId === b.id; }).length;
    CF.confirm('Undo this import?', 'Removes the ' + plural(n, 'transaction') + ' imported from ' + esc(b.file) + ' on ' + CF.date(b.at) + '. Edits you made to them are lost.', 'Undo import', function () {
      CF.withUndo('Import removed', function () { CF.db.transactions = CF.db.transactions.filter(function (t) { return t.batchId !== b.id; }); b.undone = new Date().toISOString(); CF.db.activity.unshift({ at: new Date().toISOString(), who: me(), what: 'Undid the import of ' + b.file }); });
    }, true);
  }
  function openingBalances(accountId) {
    if (CF.readOnly()) return;
    var accOpts = CF.db.accounts.map(function (a) { return { value: a.id, label: a.name }; });
    function line(i) { return '<div data-ob class="grid grid-cols-[1.2fr_1fr_1fr_1fr_1fr_32px] gap-2 items-center">' + ui.select('acc' + i, accOpts, accountId || CF.db.accounts[0].id) + ui.select('asset' + i, assetsList(), 'BTC') + '<input name="qty' + i + '" type="number" step="any" min="0" placeholder="Quantity" class="cf-input num" style="height:34px"><input name="cost' + i + '" type="number" step="any" min="0" placeholder="Total cost USD" class="cf-input num" style="height:34px"><input name="date' + i + '" type="date" class="cf-input" style="height:34px"><button type="button" data-rmob class="text-mute hover:text-red-700" aria-label="Remove">' + X_ICON + '</button></div>'; }
    var count = 3;
    CF.drawer({
      eyebrow: 'Transactions', title: 'Add opening balances', wide: true,
      body: '<p class="text-[13px] text-slate-700 mb-4">For coins whose purchase history you cannot import, enter what you held, what you paid and when. Each line becomes a purchase lot. Use a separate line per purchase date if you know them.</p>' +
        '<div class="grid grid-cols-[1.2fr_1fr_1fr_1fr_1fr_32px] gap-2 text-[12px] text-mute mb-1"><span>Account</span><span>Asset</span><span>Quantity</span><span>Total cost</span><span>Acquired</span><span></span></div><div data-oblist class="space-y-2">' + [0, 1, 2].map(line).join('') + '</div>' +
        '<button type="button" data-addob class="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-700 hover:text-slate-950">' + CF.icon('plus', 'w-3.5 h-3.5') + 'Add line</button><p data-oberr class="hidden mt-3 text-[13px] text-red-700"></p>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Add balances', { kind: 'primary', data: 'data-saveob' }),
      mount: function (box, close) {
        box.addEventListener('click', function (e) {
          if (e.target.closest('[data-addob]')) { box.querySelector('[data-oblist]').insertAdjacentHTML('beforeend', line(count++)); return; }
          var rm = e.target.closest('[data-rmob]'); if (rm) { rm.closest('[data-ob]').remove(); return; }
          if (e.target.closest('[data-saveob]')) {
            var out = [], err = null;
            box.querySelectorAll('[data-ob]').forEach(function (row) {
              var g = function (n) { var el = row.querySelector('[name^="' + n + '"]'); return el ? el.value : ''; };
              var q = parseFloat(g('qty')), c = g('cost'), d = g('date');
              if (!q && !c && !d) return;
              if (!(q > 0) || c === '' || !d) { err = 'Each line needs a quantity, total cost and date.'; return; }
              out.push({ acc: g('acc'), asset: g('asset'), qty: q, cost: Number(c), date: d });
            });
            var er = box.querySelector('[data-oberr]');
            if (err || !out.length) { er.textContent = err || 'Fill in at least one line.'; er.classList.remove('hidden'); return; }
            close();
            CF.withUndo(plural(out.length, 'opening balance') + ' added', function () {
              out.forEach(function (o) { CF.db.transactions.push({ id: CF.uid('t'), accountId: o.acc, date: o.date + 'T12:00:00Z', type: 'BUY', category: 'TRADE', direction: 'IN', asset: o.asset, amount: o.qty, counterAsset: 'USD', priceUsd: Math.round(o.cost / o.qty * 1e6) / 1e6, valueUsd: o.cost, feeUsd: 0, note: 'Opening balance', status: 'CONFIRMED', hash: null, manual: true, opening: true }); });
              CF.db.transactions.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
              CF.db.activity.unshift({ at: new Date().toISOString(), who: me(), what: 'Added ' + plural(out.length, 'opening balance') });
            });
          }
        });
      }
    });
  }
  CF.openingBalances = openingBalances;
  CF.importCsv = importCsv;
  CF.editTx = function (id) { openTxDrawer(id, listCtx()); };

  function listCtx() {
    var base = function () { var s = location.hash.split('?')[1]; return s ? '?' + s : ''; };
    var ctx = {
      open: function (id) { history.replaceState(null, '', '#/transactions/' + id + base()); openTxDrawer(id, ctx); },
      onClose: function () { if (CF.path().indexOf('/transactions/') === 0) history.replaceState(null, '', '#/transactions' + base()); }
    };
    return ctx;
  }

  function transactionsPage(params) {
    var ro = CF.readOnly();
    var led = renderLedger({ pageActions: true });
    var year = CF.year();
    var q = CF.query();
    var meta = (q.range ? 'All dates in range' : 'Tax year ' + year) + ' · ' + plural(CF.db.accounts.length, 'account');
    return {
      html: ui.page({
        title: 'Transactions',
        subtitle: meta,
        actions: dotsBtn('data-pagemore', 'More actions').replace('border-transparent', 'border-line') + ui.btn('Import', { data: 'data-import', disabled: ro }) + ui.btn(CF.icon('plus', 'w-4 h-4') + 'Add transaction', { kind: 'primary', data: 'data-add', disabled: ro })
      }) + led.html,
      mount: function (root) {
        var ctx = listCtx();
        led.mount(root, ctx);
        var pm = root.querySelector('[data-pagemore]');
        if (pm) pm.addEventListener('click', function () {
          CF.menu(pm, [
            { label: 'Sync all accounts', disabled: ro, onClick: CF.guard(syncAll) },
            { label: 'Add opening balances', disabled: ro, onClick: CF.guard(function () { openingBalances(); }) },
            { label: 'Categorization rules', onClick: function () { CF.go('/settings/rules'); } },
            { label: 'Export CSV', onClick: function () { downloadCsv(led.rows, 'coinfetchr-transactions-' + (q.range ? 'range' : year) + '.csv'); CF.toast('Exported ' + plural(led.rows.length, 'transaction')); } }
          ]);
        });
        if (params && params.txId) openTxDrawer(params.txId, ctx);
        if (params && params.newTx) addTx(ctx);
      }
    };
  }

  CF.route('/transactions', function () { return transactionsPage(); }, { layout: 'app', auth: true, group: 'Transactions', title: 'Transactions', keepScroll: true });
  CF.route('/transactions/new', function () { return transactionsPage({ newTx: true }); }, { layout: 'app', auth: true, group: 'Transactions', title: 'Add transaction', keepScroll: true });
  CF.route('/transactions/:txId', function (p) { return transactionsPage(p); }, { layout: 'app', auth: true, group: 'Transactions', title: 'Transaction', sampleId: 't40', keepScroll: true });


  CF.route('/accounts', function () {
    var ro = CF.readOnly();
    var values = valueByAccount();
    var accs = CF.db.accounts;
    var total = accs.reduce(function (s, a) { return s + (values[a.id] || 0); }, 0);
    var broken = accs.filter(function (a) { return a.status === 'ERROR'; }).length;
    var head = ui.page({
      title: 'Accounts',
      subtitle: plural(accs.length, 'account') + ' · ' + CF.int(broken) + ' failing · ' + CF.money(total, { whole: true }),
      actions: dotsBtn('data-pagemore', 'More actions').replace('border-transparent', 'border-line') + ui.btn(CF.icon('plus', 'w-4 h-4') + 'Add account', { kind: 'primary', href: ro ? null : '#/accounts/add', disabled: ro })
    });
    if (!accs.length) return head + ui.empty('No accounts yet', 'Connect an exchange, a wallet address or a CSV file.', ro ? '' : ui.btn('Add account', { kind: 'primary', href: '#/accounts/add' }));
    var table = ui.table({
      minW: '880px',
      columns: [
        { label: 'Account', render: function (a) {
          var sub = [kindLabel(a), chainLabel(a), a.address ? CF.short(a.address) : null].filter(Boolean).join(' · ');
          return '<span class="flex items-center gap-2"><span class="font-medium text-slate-950">' + esc(a.name) + '</span>' + (a.broker1099 ? ui.tag('1099-DA', 'neutral') : '') + '</span><span class="block text-[12px] text-mute">' + esc(sub) + '</span>';
        } },
        { label: 'Connection', render: function (a) { return '<span class="whitespace-nowrap">' + CONN_LABEL[a.method] + '</span>'; } },
        { label: 'Status', render: function (a) { return '<span class="whitespace-nowrap">' + ui.accountStatus(a) + '</span>' + (a.status === 'ERROR' && a.error ? '<span class="block text-[12px] text-red-700 mt-0.5 max-w-[260px] truncate" title="' + esc(a.error) + '">' + esc(a.error) + '</span>' : ''); } },
        { label: 'Last sync', render: function (a) { return '<span class="whitespace-nowrap text-slate-700">' + CF.ago(a.lastSync) + '</span>'; } },
        { label: 'Transactions', align: 'right', render: function (a) { return '<span class="whitespace-nowrap">' + CF.int(txCount(a.id)) + '</span>'; } },
        { label: CF.dlabel ? CF.dlabel('Value') : 'Value', align: 'right', render: function (a) { return '<span class="whitespace-nowrap text-slate-950">' + (CF.dmoney ? CF.dmoney(values[a.id] || 0, CF.NOW) : CF.money(values[a.id] || 0)) + '</span>'; } },
        { label: '<span class="sr-only">Actions</span>', align: 'right', width: '52px', cls: STICKY_TH, tdCls: STICKY_TD, render: function (a) { return dotsBtn('data-accmenu="' + a.id + '"'); } }
      ],
      rows: accs,
      rowCls: function () { return 'group'; },
      rowAttrs: function (a) { return 'data-href="#/accounts/' + a.id + '"'; }
    });
    var known = CF.db.knownAddresses || [];
    var knownHtml = '<div class="mt-10"><div class="flex flex-wrap items-end justify-between gap-3 mb-3"><div><h2 class="text-[15px] font-semibold text-slate-950">Your other addresses</h2><p class="text-[13px] text-mute mt-0.5">Wallets you own but have not connected. Withdrawals to these addresses are treated as transfers to yourself, not sales.</p></div>' +
      ui.btn('Add address', { data: 'data-addknown', disabled: ro }) + '</div>' +
      (known.length ? ui.table({
        dense: true, minW: '640px',
        columns: [
          { label: 'Name', render: function (k) { return '<span class="font-medium text-slate-950 whitespace-nowrap">' + esc(k.label) + '</span>'; } },
          { label: 'Address', render: function (k) { return '<span class="font-mono text-[12px] text-slate-700" title="' + esc(k.address) + '">' + esc(CF.short(k.address)) + '</span>'; } },
          { label: 'Network', render: function (k) { return '<span class="whitespace-nowrap">' + esc(NETWORKS[k.chain] || 'Other') + '</span>'; } },
          { label: 'Transfers recognised', align: 'right', render: function (k) { return CF.int(CF.db.transactions.filter(function (t) { return t.toAddress && t.toAddress.toLowerCase() === k.address.toLowerCase(); }).length); } },
          { label: 'Added', render: function (k) { return '<span class="whitespace-nowrap text-slate-700">' + CF.date(k.addedAt) + '</span>'; } },
          { label: '<span class="sr-only">Actions</span>', align: 'right', width: '52px', render: function (k) { return dotsBtn('data-knownmenu="' + k.id + '"'); } }
        ],
        rows: known
      }) : ui.panel('<p class="px-4 py-5 text-[13px] text-mute">No addresses yet. Add a hardware wallet or any address you own that is not connected here.</p>')) + '</div>';
    return {
      html: head + table + knownHtml,
      mount: function (root) {
        var ak = root.querySelector('[data-addknown]');
        if (ak) ak.addEventListener('click', CF.guard(function () { knownPanel(null); }));
        root.querySelectorAll('[data-knownmenu]').forEach(function (b) {
          b.addEventListener('click', function (e) {
            e.stopPropagation();
            var k = (CF.db.knownAddresses || []).find(function (x) { return x.id === b.getAttribute('data-knownmenu'); });
            if (!k) return;
            CF.menu(b, [
              { label: 'Edit', disabled: ro, onClick: CF.guard(function () { knownPanel(k); }) },
              { label: 'Copy address', onClick: function () { if (navigator.clipboard) navigator.clipboard.writeText(k.address); CF.toast('Address copied'); } },
              '-',
              { label: 'Remove', danger: true, disabled: ro, onClick: CF.guard(function () {
                CF.confirm('Remove this address?', 'Withdrawals to ' + esc(k.label) + ' will go back to the review queue unless you resolved them individually.', 'Remove', function () {
                  CF.withUndo('Address removed', function () { CF.db.knownAddresses = CF.db.knownAddresses.filter(function (x) { return x.id !== k.id; }); });
                }, true);
              }) }
            ]);
          });
        });
        root.querySelectorAll('tr[data-href]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button,a,input')) return; location.hash = tr.getAttribute('data-href').slice(1); }); });
        root.querySelectorAll('[data-accmenu]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var acc = CF.account(b.getAttribute('data-accmenu')); if (acc) accountMenu(acc, b, true); }); });
        var pm = root.querySelector('[data-pagemore]');
        if (pm) pm.addEventListener('click', function () { CF.menu(pm, [{ label: 'Sync all accounts', disabled: ro, onClick: CF.guard(syncAll) }]); });
      }
    };
  }, { layout: 'app', auth: true, group: 'Accounts', title: 'Accounts' });

  var NETWORKS = { ETHEREUM: 'Ethereum', BITCOIN: 'Bitcoin', ARBITRUM: 'Arbitrum', POLYGON: 'Polygon', OPTIMISM: 'Optimism', BASE: 'Base', SOLANA: 'Solana' };
  function knownPanel(k) {
    CF.drawer({
      eyebrow: 'Your other addresses',
      title: k ? 'Edit address' : 'Add address',
      body: '<form data-known>' +
        formRow('Name', ui.input('label', { value: k ? k.label : '', placeholder: 'e.g. Trezor — Ethereum' })) +
        formRow('Network', ui.select('chain', Object.keys(NETWORKS).map(function (c) { return { value: c, label: NETWORKS[c] }; }).concat([{ value: '', label: 'Other' }]), k ? (k.chain || '') : 'ETHEREUM')) +
        formRow('Public address', ui.input('address', { value: k ? k.address : '', placeholder: '0x… or bc1…', attrs: 'spellcheck="false"' }), 'Public address only. Never enter a private key or recovery phrase.') +
        '<p data-err class="hidden mt-2 text-[13px] text-red-700"></p></form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn(k ? 'Save' : 'Add address', { kind: 'primary', data: 'data-saveknown' }),
      mount: function (box, close) {
        box.querySelector('[data-saveknown]').addEventListener('click', function () {
          var f = box.querySelector('[data-known]'), err = box.querySelector('[data-err]');
          var label = f.label.value.trim(), addr = f.address.value.trim(), chain = f.chain.value || null;
          function fail(m) { err.textContent = m; err.classList.remove('hidden'); }
          if (!label) return fail('Enter a name for this wallet.');
          if (!/^(0x[0-9a-fA-F]{40}|bc1[0-9a-z]{20,80}|[13][1-9A-HJ-NP-Za-km-z]{25,34}|[1-9A-HJ-NP-Za-km-z]{32,44})$/.test(addr)) return fail('Enter a valid public address.');
          var lower = addr.toLowerCase();
          if ((CF.db.knownAddresses || []).some(function (x) { return x.address.toLowerCase() === lower && (!k || x.id !== k.id); })) return fail('This address is already in your list.');
          if (CF.db.accounts.some(function (a) { return a.address && a.address.toLowerCase() === lower; })) return fail('This address is already connected as an account.');
          close();
          CF.withUndo(k ? 'Address updated' : 'Address added', function () {
            CF.db.knownAddresses = CF.db.knownAddresses || [];
            if (k) { var x = CF.db.knownAddresses.find(function (y) { return y.id === k.id; }); x.label = label; x.address = addr; x.chain = chain; }
            else CF.db.knownAddresses.push({ id: 'k' + Date.now(), label: label, chain: chain, address: addr, addedAt: CF.NOW });
          });
        });
      }
    });
  }

  var addState = null;
  function formRow(label, ctrl, hint) { return '<div class="py-3"><label class="block text-[13px] font-medium text-slate-950 mb-1.5">' + label + '</label>' + ctrl + (hint ? '<p class="mt-1.5 text-[12px] text-mute">' + hint + '</p>' : '') + '</div>'; }
  function addFields() {
    var s = addState;
    if (s.source === 'exchange') {
      var ex = CF.db.exchanges.find(function (x) { return x.id === s.exchange; }) || CF.db.exchanges[0];
      return formRow('Exchange', ui.select('exchange', CF.db.exchanges.map(function (x) { return { value: x.id, label: x.name }; }), ex.id, 'data-exch'), ex.broker1099 ? 'Issues Form 1099-DA · reconciled automatically' : 'Does not issue Form 1099-DA') +
        ex.fields.map(function (f, i) { return formRow(esc(f), ui.input('f' + i, { type: i === 0 ? 'text' : 'password', attrs: 'autocomplete="off" spellcheck="false"' }), i === ex.fields.length - 1 ? 'Read-only permission only' : ''); }).join('') +
        formRow('Name', ui.input('nickname', { value: s.nickname || '', placeholder: ex.name }));
    }
    if (s.source === 'chain') {
      return formRow('Blockchain', ui.select('chain', CF.db.blockchains, s.chain || 'Ethereum')) +
        formRow('Public address', ui.input('address', { value: s.address || '', placeholder: s.chain === 'Bitcoin' ? 'bc1q… or xpub…' : '0x…', attrs: 'spellcheck="false" autocomplete="off"' }), 'Public address only, never a private key or seed phrase') +
        formRow('Name', ui.input('nickname', { value: s.nickname || '', placeholder: (s.chain || 'Ethereum') + ' wallet' }));
    }
    return formRow('Source name', ui.input('nickname', { value: s.nickname || '', placeholder: 'e.g. Bybit, OKX, Exodus' })) +
      formRow('Transaction file', '<label data-drop class="flex flex-col items-center gap-1 border border-dashed border-slate-300 rounded px-5 py-6 text-center cursor-pointer hover:border-slate-500 hover:bg-wash"><input type="file" accept=".csv,text/csv" class="hidden" data-file><span class="font-medium text-slate-950">' + (s.file ? esc(s.file) : 'Drop a CSV file here, or click to choose') + '</span><span class="text-[12px] text-mute">' + (s.file ? '5 rows · columns mapped' : 'Max 20 MB') + '</span></label>' + (s.file ? '' : '<button type="button" data-sample class="mt-2 text-[13px] text-slate-700 hover:text-slate-950 underline underline-offset-2">Use a sample file</button>'));
  }
  function addBody() {
    var s = addState;
    return '<form data-addacc class="max-w-[640px]">' +
      '<div class="py-3"><span class="block text-[13px] font-medium text-slate-950 mb-1.5">Source</span>' + ui.segmented('source', [{ value: 'exchange', label: 'Exchange' }, { value: 'chain', label: 'Wallet address' }, { value: 'csv', label: 'CSV file' }], s.source) + '</div>' +
      '<div data-fields>' + addFields() + '</div>' +
      '<div class="py-3"><span class="block text-[13px] font-medium text-slate-950 mb-1.5">Import history from</span><div class="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">' +
      '<label class="inline-flex items-center gap-2 cursor-pointer"><input type="radio" name="start" value="first"' + (s.start !== 'date' ? ' checked' : '') + ' class="accent-slate-900">First transaction</label>' +
      '<label class="inline-flex items-center gap-2 cursor-pointer"><input type="radio" name="start" value="date"' + (s.start === 'date' ? ' checked' : '') + ' class="accent-slate-900">From date</label>' +
      '<input type="date" name="from" class="cf-input" style="height:32px;width:170px" value="' + esc(s.from || '2024-01-01') + '"' + (s.start === 'date' ? '' : ' disabled') + '></div></div>' +
      '<p data-err class="hidden mt-2 text-[13px] text-red-700"></p>' +
      '<div class="sticky bottom-0 z-10 mt-4 border-t border-line bg-white py-3 flex justify-end gap-2">' + ui.btn('Cancel', { href: '#/accounts' }) + ui.btn('Connect account', { kind: 'primary', type: 'submit' }) + '</div>' +
      '</form>';
  }

  CF.route('/accounts/add', function () {
    var ro = CF.readOnly();
    var head = ui.page({ title: 'Add account', crumbs: [['Accounts', '#/accounts'], ['Add account']] });
    if (ro) return head + ui.empty('Read-only access', 'You can view this workspace but not add accounts to it.', ui.btn('Back to accounts', { href: '#/accounts' }));
    addState = { source: 'exchange', exchange: 'COINBASE', chain: 'Ethereum', start: 'first' };
    return {
      html: head + '<div id="add-acc">' + addBody() + '</div>',
      mount: function (root) {
        var box = root.querySelector('#add-acc');
        function keep() {
          var f = box.querySelector('[data-addacc]'); if (!f) return;
          var d = CF.formData(f);
          if (d.nickname != null) addState.nickname = d.nickname;
          if (d.address != null) addState.address = d.address;
          addState.start = d.start; if (d.from) addState.from = d.from;
        }
        function redraw() { box.innerHTML = addBody(); bind(); }
        function bind() {
          var form = box.querySelector('[data-addacc]');
          box.querySelectorAll('[data-seg="source"] [data-v]').forEach(function (b) { b.addEventListener('click', function () { keep(); addState.source = b.getAttribute('data-v'); addState.nickname = ''; redraw(); }); });
          var exch = box.querySelector('[data-exch]'); if (exch) exch.addEventListener('change', function () { keep(); addState.exchange = exch.value; addState.nickname = ''; redraw(); });
          var ch = box.querySelector('[name="chain"]'); if (ch) ch.addEventListener('change', function () { keep(); addState.chain = ch.value; redraw(); });
          box.querySelectorAll('[name="start"]').forEach(function (r) { r.addEventListener('change', function () { box.querySelector('[name="from"]').disabled = r.value !== 'date' || !r.checked; }); });
          function setFile(name) { keep(); addState.file = name; if (!addState.nickname) addState.nickname = 'OKX'; redraw(); }
          var file = box.querySelector('[data-file]'); if (file) file.addEventListener('change', function () { if (file.files[0]) setFile(file.files[0].name); });
          var drop = box.querySelector('[data-drop]');
          if (drop) { drop.addEventListener('dragover', function (e) { e.preventDefault(); }); drop.addEventListener('drop', function (e) { e.preventDefault(); var f = e.dataTransfer.files[0]; if (f) setFile(f.name); }); }
          var smp = box.querySelector('[data-sample]'); if (smp) smp.addEventListener('click', function () { setFile('okx_trade_history_2026.csv'); });
          form.addEventListener('submit', CF.guard(function (e) {
            e.preventDefault();
            var d = CF.formData(form), err = form.querySelector('[data-err]');
            function fail(m) { err.textContent = m; err.classList.remove('hidden'); }
            var s = addState;
            var id = CF.uid('a');
            var acc = { id: id, status: 'SYNCING', lastSync: CF.NOW, connectedAt: CF.NOW, historyFrom: d.start === 'date' ? d.from : null };
            if (s.source === 'exchange') {
              var ex = CF.db.exchanges.find(function (x) { return x.id === s.exchange; });
              for (var i = 0; i < ex.fields.length; i++) if (!(d['f' + i] || '').trim()) return fail('Enter your ' + ex.fields[i] + '.');
              acc.name = (d.nickname || '').trim() || ex.name; acc.kind = 'EXCHANGE'; acc.provider = ex.id; acc.broker1099 = !!ex.broker1099; acc.chain = null; acc.address = null; acc.method = 'API';
            } else if (s.source === 'chain') {
              var addr = (d.address || '').trim();
              if (addr.length < 20) return fail('Enter a valid public address.');
              acc.name = (d.nickname || '').trim() || (d.chain + ' wallet'); acc.kind = 'WALLET'; acc.provider = null; acc.broker1099 = false; acc.chain = d.chain.toUpperCase().replace(/\s+/g, '_'); acc.address = addr; acc.method = 'ADDRESS';
            } else {
              if (!(d.nickname || '').trim()) return fail('Enter the name of the exchange or wallet this file came from.');
              if (!s.file) return fail('Choose a CSV file to upload.');
              acc.name = d.nickname.trim(); acc.kind = 'EXCHANGE'; acc.provider = acc.name.toUpperCase().replace(/\s+/g, '_'); acc.broker1099 = false; acc.chain = null; acc.address = null; acc.method = 'CSV'; acc.csvFile = s.file;
            }
            CF.db.accounts.push(acc);
            if (s.source === 'csv') {
              var maxN = CF.db.transactions.reduce(function (m, t) { var n = Number(String(t.id).replace(/\D/g, '')); return n > m ? n : m; }, 0);
              [['2026-03-04T09:12:00Z', 'BTC', 0.0125, 88410, 3.31, 'TRADE'], ['2026-04-18T16:40:00Z', 'ETH', 0.42, 2955.2, 1.86, 'TRADE'], ['2026-06-02T11:05:00Z', 'USDC', 12.41, 1, 0, 'INCOME'], ['2026-07-21T08:30:00Z', 'SOL', 6, 171.3, 1.54, 'TRADE'], ['2026-09-09T14:22:00Z', 'BTC', 0.008, 93120, 2.23, 'TRADE']].forEach(function (r) {
                maxN++;
                CF.db.transactions.push({ id: 't' + maxN, accountId: id, date: r[0], type: r[5] === 'TRADE' ? 'BUY' : 'INCOME', category: r[5], direction: 'IN', asset: r[1], amount: r[2], priceUsd: r[3], valueUsd: Math.round(r[2] * r[3] * 100) / 100, feeUsd: r[4], note: r[5] === 'INCOME' ? 'Earn interest' : '', status: 'CONFIRMED', hash: null });
              });
              CF.db.transactions.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
            }
            CF.db.activity.unshift({ at: new Date().toISOString(), who: me(), what: 'Connected ' + acc.name });
            CF.save();
            CF.go('/accounts/' + id);
            CF.toast('Connected ' + acc.name + ' · importing history');
            setTimeout(function () {
              var a = CF.account(id); if (!a) return;
              a.status = 'OK'; a.lastSync = CF.NOW;
              CF.db.syncLog = CF.db.syncLog || {};
              (CF.db.syncLog[id] = CF.db.syncLog[id] || []).unshift({ at: new Date().toISOString(), ok: true, added: txCount(id), note: 'Initial import' });
              CF.save();
              CF.toast(a.name + ' synced · ' + plural(txCount(id), 'transaction') + ' imported');
              if (CF.path() === '/accounts/' + id && !document.querySelector('#cf-modal-root > *')) CF.render();
            }, 2500);
          }));
        }
        bind();
      }
    };
  }, { layout: 'app', auth: true, group: 'Accounts', title: 'Add account' });

  function syncHistory(a) {
    var extra = (CF.db.syncLog && CF.db.syncLog[a.id]) || [];
    var base = [];
    var t0 = Date.parse(a.lastSync || CF.NOW);
    var start = Date.parse(a.connectedAt || '2024-01-01T00:00:00Z');
    for (var i = 0; i < 8; i++) {
      var at = t0 - i * 86400000;
      if (at < start) break;
      var failed = a.status === 'ERROR' && i < 3;
      base.push({ at: new Date(at).toISOString(), ok: !failed, added: failed ? 0 : (i % 3 === 0 ? (i % 2) + 1 : 0), note: failed ? (a.error || 'Sync failed') : (a.method === 'CSV' ? 'File import' : 'Scheduled sync') });
    }
    if (a.method === 'CSV') base = base.slice(0, 1);
    return extra.concat(base);
  }

  function lotsDrawer(h, a) {
    CF.drawer({
      eyebrow: esc(a.name),
      title: esc(h.asset) + ' lots',
      subtitle: CF.num(h.qty, 8) + ' ' + esc(h.asset) + ' · ' + (CF.cur && CF.cur() !== 'USD' ? CF.fmtCur(CF.dholding(h).value) + ' value · ' + CF.fmtCur(CF.dholding(h).basis) : CF.money(h.value) + ' value · ' + CF.money(h.basis)) + ' cost basis · ' + esc((CF.db.elections[CF.year()] || {}).method || 'FIFO'),
      wide: true,
      body: ui.table({
        dense: true, rowClick: false, minW: '620px',
        columns: [
          { label: 'Acquired', render: function (x) { return '<span class="whitespace-nowrap">' + CF.date(x.lot.acquired) + '</span>' + (x.lot.origin && x.lot.origin !== a.id ? '<span class="block text-[12px] text-mute">from ' + ui.accountName(x.lot.origin) + '</span>' : ''); } },
          { label: 'Quantity', align: 'right', render: function (x) { return CF.num(x.lot.qty, 8); } },
          { label: 'Unit cost', align: 'right', render: function (x) { return x.lot.missingBasis ? '<span class="text-amber-700">Unknown</span>' : CF.money(x.lot.unit); } },
          { label: 'Cost basis', align: 'right', render: function (x) { return CF.dmoney ? CF.dmoney(x.lot.qty * x.lot.unit, x.lot.acquired) : CF.money(x.lot.qty * x.lot.unit); } },
          { label: 'Unrealized', align: 'right', render: function (x) { if (CF.cur && CF.cur() !== 'USD') { var u = CF.toCur(x.value, CF.NOW) - CF.toCur(x.lot.qty * x.lot.unit, x.lot.acquired); return CF.damount(u / CF.fxRate(CF.cur(), CF.NOW).rate, CF.NOW); } return ui.amount(x.unrealized); } },
          { label: 'Term', render: function (x) { return x.term === 'LONG' ? ui.tag('Long-term', 'neutral') : ui.tag('Short-term', 'neutral') + '<span class="block text-[12px] text-mute mt-0.5 whitespace-nowrap">' + x.daysToLong + ' days to long-term</span>'; } }
        ],
        rows: h.lots
      })
    });
  }

  function editConnection(a) {
    var ex = exchangeOf(a);
    var cred = '';
    if (a.method === 'API') cred = ((ex && ex.fields) || ['API key', 'API secret']).map(function (f, i) { return formRow(esc(f), ui.input('f' + i, { type: i ? 'password' : 'text', placeholder: 'Unchanged', attrs: 'autocomplete="off" spellcheck="false"' }), i ? 'Read-only permission only' : ''); }).join('');
    if (a.method === 'ADDRESS') cred = formRow('Public address', ui.input('address', { value: a.address, attrs: 'spellcheck="false"' }), 'Changing the address re-imports this wallet’s history');
    if (a.method === 'CSV') cred = formRow('Transaction file', '<label class="flex flex-col items-center gap-1 border border-dashed border-slate-300 rounded px-5 py-6 text-center cursor-pointer hover:bg-wash"><input type="file" accept=".csv" class="hidden" data-file><span data-fname class="font-medium text-slate-950">' + esc(a.csvFile || 'Choose a CSV file') + '</span><span class="text-[12px] text-mute">Choose a new file to replace it · duplicates are skipped</span></label>');
    CF.drawer({
      eyebrow: esc(a.name),
      title: 'Edit connection',
      body: '<form data-conn>' + formRow('Name', ui.input('name', { value: a.name })) + cred +
        (a.method === 'CSV' ? '' : '<div class="py-3"><span class="block text-[13px] font-medium text-slate-950 mb-1.5">Import history from</span><div class="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">' +
          '<label class="inline-flex items-center gap-2 cursor-pointer"><input type="radio" name="start" value="first"' + (a.historyFrom ? '' : ' checked') + ' class="accent-slate-900">First transaction</label>' +
          '<label class="inline-flex items-center gap-2 cursor-pointer"><input type="radio" name="start" value="date"' + (a.historyFrom ? ' checked' : '') + ' class="accent-slate-900">From date</label>' +
          '<input type="date" name="from" class="cf-input" style="height:32px;width:170px" max="' + CF.NOW.slice(0, 10) + '" value="' + esc(a.historyFrom || '2024-01-01') + '"' + (a.historyFrom ? '' : ' disabled') + '></div>' +
          '<p class="mt-1.5 text-[12px] text-mute">Changing this re-imports the account. Transactions you edited keep your changes.</p></div>') +
        (CF.accountTaxFields ? CF.accountTaxFields(a) : '') +
        '<p data-err class="hidden mt-2 text-[13px] text-red-700"></p></form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save', { kind: 'primary', data: 'data-saveconn' }),
      mount: function (box, close) {
        var form = box.querySelector('[data-conn]');
        var file = box.querySelector('[data-file]'), newFile = null;
        form.querySelectorAll('input[name="start"]').forEach(function (r) { r.addEventListener('change', function () { form.querySelector('input[name="from"]').disabled = form.querySelector('input[name="start"]:checked').value !== 'date'; }); });
        if (file) file.addEventListener('change', function () { if (file.files[0]) { newFile = file.files[0].name; box.querySelector('[data-fname]').textContent = newFile; } });
        box.querySelector('[data-saveconn]').addEventListener('click', function () {
          var d = CF.formData(form), err = form.querySelector('[data-err]');
          var name = (d.name || '').trim();
          if (!name) { err.textContent = 'Enter a name.'; err.classList.remove('hidden'); return; }
          var resync = false;
          var startR = form.querySelector('input[name="start"]:checked');
          if (startR) {
            var hf = startR.value === 'date' ? (form.querySelector('input[name="from"]').value || null) : null;
            if (startR.value === 'date' && !hf) { err.textContent = 'Choose the date to import from.'; err.classList.remove('hidden'); return; }
            if (hf && hf > CF.NOW.slice(0, 10)) { err.textContent = 'The date cannot be in the future.'; err.classList.remove('hidden'); return; }
            var hfChanged = (hf || null) !== (a.historyFrom || null);
          }
          if (a.method === 'API') {
            var vals = Object.keys(d).filter(function (k) { return /^f\d+$/.test(k); }).map(function (k) { return d[k].trim(); });
            var some = vals.some(Boolean), all = vals.every(Boolean);
            if (some && !all) { err.textContent = 'Fill in every credential field, or leave them all blank.'; err.classList.remove('hidden'); return; }
            resync = all;
          }
          if (a.method === 'ADDRESS') {
            var addr = (d.address || '').trim();
            if (addr.length < 20) { err.textContent = 'Enter a valid public address.'; err.classList.remove('hidden'); return; }
            if (addr !== a.address) { a.address = addr; resync = true; }
          }
          if (a.method === 'CSV' && newFile) { a.csvFile = newFile; resync = true; }
          if (startR && hfChanged) { a.historyFrom = hf; resync = true; }
          var renamed = name !== a.name;
          a.name = name;
          var taxCh = CF.accountTaxSave ? CF.accountTaxSave(a, form) : [];
          if (resync && a.method === 'API' && a.keyPerms) { a.keyPerms = ['READ']; a.keyCreatedAt = CF.NOW; a.keyLast4 = (vals[0] || 'XXXX').slice(-4).toUpperCase(); }
          close();
          CF.save();
          CF.toast(resync ? 'Connection updated · syncing' : taxCh.indexOf('treatment') >= 0 ? (a.taxExcluded ? a.name + ' is now left out of your forms' : a.name + ' is taxable again') : taxCh.length ? 'Owner updated' : renamed ? 'Account renamed' : 'No changes');
          if (resync) startSync(a); else CF.render();
        });
      }
    });
  }

  CF.editConnection = function (a) { editConnection(a); };
  function accountMenu(a, anchor, fromList) {
    var items = fromList ? [{ label: 'Open account', onClick: function () { CF.go('/accounts/' + a.id); } }, { label: a.status === 'SYNCING' ? 'Syncing' : 'Sync now', disabled: CF.readOnly() || a.status === 'SYNCING', onClick: CF.guard(function () { startSync(a); CF.toast('Syncing ' + a.name); }) }] : [];
    items.push({ label: 'Edit connection', disabled: CF.readOnly(), onClick: CF.guard(function () { editConnection(a); }) });
    items.push('-', { label: 'Disconnect', danger: true, disabled: CF.readOnly(), onClick: CF.guard(function () { disconnect(a); }) });
    CF.menu(anchor, items);
  }

  function disconnect(a) {
    var n = txCount(a.id);
    var m = confirmBox({
      title: 'Disconnect ' + esc(a.name) + '?',
      body: '<p class="text-[13px] text-slate-700">Removes the account and its ' + plural(n, 'transaction') + '. Transfers to or from it lose their cost basis trail.</p><div class="mt-4">' + ui.field('Type <strong>' + esc(a.name) + '</strong> to confirm', ui.input('confirm', { attrs: 'autocomplete="off"' })) + '</div>',
      actions: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Disconnect', { kind: 'danger', data: 'data-confirm', disabled: true }),
      mount: function (box) {
        var inp = box.querySelector('[name="confirm"]'), btn = box.querySelector('[data-confirm]');
        inp.addEventListener('input', function () { btn.disabled = inp.value.trim() !== a.name; });
        setTimeout(function () { inp.focus(); }, 0);
      },
      onConfirm: function () {
        var removed = {};
        CF.db.transactions = CF.db.transactions.filter(function (t) { if (t.accountId === a.id) { removed[t.id] = 1; return false; } return true; });
        CF.db.transactions.forEach(function (t) { if (t.transferMatch && removed[t.transferMatch]) { t.transferMatch = null; t.matchState = null; } });
        CF.db.accounts = CF.db.accounts.filter(function (x) { return x.id !== a.id; });
        CF.db.activity.unshift({ at: new Date().toISOString(), who: me(), what: 'Disconnected ' + a.name });
        CF.save();
        CF.go('/accounts');
        CF.toast(a.name + ' disconnected');
      }
    });
    var dlg = m && m.el && m.el.querySelector('[role=dialog]');
    if (dlg) { dlg.classList.remove('max-w-lg'); dlg.style.maxWidth = '440px'; }
  }

  CF.route('/accounts/:id', function (p, q) {
    var a = CF.account(p.id);
    if (!a) return ui.page({ title: 'Account not found', crumbs: [['Accounts', '#/accounts'], ['Not found']] }) + ui.empty('This account does not exist', 'It may have been disconnected.', ui.btn('Back to accounts', { href: '#/accounts' }));
    var ro = CF.readOnly();
    var tab = ['holdings', 'transactions', 'connection'].indexOf(q.tab) >= 0 ? q.tab : (q.tab === 'sync' || q.tab === 'details' ? 'connection' : 'holdings');
    var holdings = CF.tax.holdingsNow().filter(function (h) { return h.accountId === a.id; }).sort(function (x, y) { return y.value - x.value; });
    var value = holdings.reduce(function (s, h) { return s + h.value; }, 0);
    var basis = holdings.reduce(function (s, h) { return s + h.basis; }, 0);
    var n = txCount(a.id);
    var subParts = [kindLabel(a), chainLabel(a) || CONN_LABEL[a.method], a.address ? CF.short(a.address) : null, 'Synced ' + CF.ago(a.lastSync)].filter(Boolean);
    var head = ui.page({
      crumbs: [['Accounts', '#/accounts'], [esc(a.name)]],
      title: esc(a.name) + '<span class="ml-3 align-middle text-[14px] font-normal">' + ui.accountStatus(a) + '</span>' + (a.broker1099 ? '<span class="ml-2 align-middle text-[14px] font-normal">' + ui.tag('1099-DA', 'neutral') + '</span>' : ''),
      subtitle: esc(subParts.join(' · ')),
      actions: dotsBtn('data-more', 'More actions').replace('border-transparent', 'border-line') + ui.btn(CF.icon('refresh', 'w-4 h-4') + (a.status === 'SYNCING' ? 'Syncing…' : 'Sync now'), { data: 'data-sync', disabled: ro || a.status === 'SYNCING' }),
      tabs: ui.tabs([
        { key: 'holdings', label: 'Holdings', href: '#/accounts/' + a.id + '?tab=holdings', count: holdings.length },
        { key: 'transactions', label: 'Transactions', href: '#/accounts/' + a.id + '?tab=transactions', count: n },
        { key: 'connection', label: 'Connection', href: '#/accounts/' + a.id + '?tab=connection' }
      ], tab)
    });
    var alert = a.status === 'ERROR' ? '<div class="mb-5 flex items-center justify-between gap-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px]"><span class="text-red-800 min-w-0">' + esc(a.error || 'The last sync failed.') + ' · Missing transactions after ' + CF.date(a.lastSync) + '</span>' + (ro ? '' : '<button type="button" data-retry class="shrink-0 font-medium text-red-800 underline underline-offset-2">Retry</button>') + '</div>' : '';
    var body = '';
    var led = null;
    var recon = CF.tax.balanceRecon(a.id);
    if (tab === 'holdings') {
      var gaps = recon.filter(function (b) { return b.status !== 'OK' && !b.ignored; });
      body = (gaps.length ? '<div class="mb-4">' + ui.banner('warn', '<strong>' + plural(gaps.length, 'balance') + ' differ from what ' + esc(a.name) + ' reports.</strong> A transaction is probably missing.', ui.btn('Review', { size: 'sm', href: '#/review?type=balances' })) + '</div>' : '') + '<p class="text-[13px] text-mute mb-3 num">' + plural(holdings.length, 'asset') + ' · ' + (CF.cur && CF.cur() !== 'USD' ? (function () { var dv = CF.toCur(value, CF.NOW), db = holdings.reduce(function (s0, h0) { return s0 + CF.dholding(h0).basis; }, 0), du = dv - db; return CF.fmtCur(dv) + ' value · ' + CF.fmtCur(db) + ' cost basis · ' + (du >= 0 ? '+' : '') + CF.fmtCur(du) + ' unrealized'; })() : CF.money(value) + ' value · ' + CF.money(basis) + ' cost basis · ' + CF.money(value - basis, { sign: true }).replace(/^-/, '−') + ' unrealized') + '</p>' +
        '<section class="mb-6 bg-white border border-line rounded p-4"><h3 class="text-[14px] font-semibold text-slate-950 mb-2">Value over time</h3><div data-valuechart></div></section>' +
        ui.table({
          minW: '680px',
          columns: [
            { label: 'Asset', render: function (h) { return ui.asset(h.asset); } },
            { label: 'Quantity', align: 'right', render: function (h) { return CF.num(h.qty, 8); } },
            { label: 'Price', align: 'right', render: function (h) { return CF.dmoney ? CF.dmoney(h.price, CF.NOW) : CF.money(h.price); } },
            { label: CF.dlabel ? CF.dlabel('Value') : 'Value', align: 'right', render: function (h) { return '<span class="text-slate-950">' + (CF.dmoney ? CF.dmoney(h.value, CF.NOW) : CF.money(h.value)) + '</span>'; } },
            { label: 'Cost basis', align: 'right', render: function (h) { return CF.cur && CF.cur() !== 'USD' ? '<span title="Each purchase converted at the rate on the day it was bought">' + CF.fmtCur(CF.dholding(h).basis) + '</span>' : CF.money(h.basis); } },
            { label: 'Unrealized', align: 'right', render: function (h) { return CF.cur && CF.cur() !== 'USD' ? CF.damount(CF.dholding(h).unrealized / CF.fxRate(CF.cur(), CF.NOW).rate, CF.NOW) : ui.amount(h.unrealized); } },
            { label: 'Reported by ' + (a.kind === 'WALLET' ? 'chain' : 'exchange'), align: 'right', render: function (h) { var b = recon.find(function (x) { return x.asset === h.asset; }); if (h.lent) return '<span class="text-[12px] text-mute">Lent to protocol</span>'; if (!b) return '<span class="text-mute">—</span>'; return '<span class="block num ' + (b.status === 'OK' ? 'text-slate-700' : 'text-amber-800 font-medium') + '">' + CF.num(b.reported, 8) + '</span><span class="block text-[12px] ' + (b.status === 'OK' ? 'text-mute' : 'text-amber-800') + '">' + (b.status === 'OK' ? 'Matches' : b.ignored ? 'Difference accepted' : (b.diff > 0 ? '+' : '') + CF.num(b.diff, 8) + ' unexplained') + '</span>'; } },
            { label: '<span class="sr-only">Actions</span>', align: 'right', width: '52px', render: function (h) { return dotsBtn('data-holdmenu="' + esc(h.asset) + '"'); } }
          ],
          rows: holdings,
          rowAttrs: function (h) { return 'data-asset="' + esc(h.asset) + '"'; },
          empty: 'This account holds no assets right now.'
        });
    } else if (tab === 'transactions') {
      led = renderLedger({ accountId: a.id });
      body = led.html;
    } else {
      var ex = exchangeOf(a);
      var nameCell = ro ? esc(a.name) : '<span data-namecell><button type="button" data-rename class="group/f inline-flex items-center gap-2 -mx-2 px-2 py-0.5 rounded hover:bg-wash text-left"><span>' + esc(a.name) + '</span><span class="text-mute opacity-0 group-hover/f:opacity-100">' + PEN + '</span></button></span>';
      var hist = syncHistory(a);
      body = '<div class="max-w-3xl">' + ui.kv([
        ['Name', nameCell],
        ['Type', kindLabel(a) + (chainLabel(a) ? ' · ' + esc(chainLabel(a)) : '')],
        ['Connection', a.method === 'API' && (a.keyPerms || ['READ']).length > 1 ? 'API · <span class="text-red-700">key also allows trading</span>' : CONN_LABEL[a.method] + (a.method === 'API' ? ' · read-only' : '')],
        a.address ? ['Public address', '<span class="font-mono text-[12px] break-all">' + esc(a.address) + '</span>' + copyBtn(a.address)] : null,
        a.csvFile ? ['Imported file', esc(a.csvFile)] : null,
        ['Connected', CF.date(a.connectedAt)],
        ['History from', a.historyFrom ? CF.date(a.historyFrom + 'T00:00:00Z') : 'First transaction'],
        ['Last sync', CF.dateTime(a.lastSync)],
        ['Form 1099-DA', a.broker1099 ? 'Issued by ' + esc((ex && ex.name) || a.name) + ' · Form 8949 boxes G/J and H/K' : 'Not issued · Form 8949 boxes I and L'],
        ['Cost basis tracking', 'Per wallet · ' + CF.tax.methodFor(a.id, CF.year())]
      ].concat(CF.connectionRows ? CF.connectionRows(a) : [])) + '</div>' + (CF.apiKeyHealth ? CF.apiKeyHealth(a) : '') +
        '<h3 class="text-[13px] font-semibold text-slate-950 mt-8 mb-3">Sync log</h3>' +
        ui.table({
          rowClick: false, minW: '560px', dense: true,
          columns: [
            { label: 'Time', render: function (h) { return '<span class="whitespace-nowrap">' + CF.dateTime(h.at) + '</span>'; } },
            { label: 'Result', render: function (h) { return h.ok ? ui.status('Completed', 'good') : ui.status('Failed', 'bad'); } },
            { label: 'Details', render: function (h) { return '<span class="' + (h.ok ? 'text-slate-700' : 'text-red-700') + '">' + esc(h.note) + '</span>'; } },
            { label: 'New transactions', align: 'right', render: function (h) { return CF.int(h.added); } }
          ],
          rows: hist,
          empty: 'No syncs yet.'
        }) +
        '<h3 class="text-[14px] font-semibold text-slate-950 mt-8 mb-2">Imports</h3>' + ui.table({
          rowClick: false, minW: '560px', dense: true,
          columns: [
            { label: 'File', render: function (b) { return '<span class="font-medium text-slate-950">' + esc(b.file) + '</span><span class="block text-[12px] text-mute">' + esc(b.by) + ' · ' + CF.dateTime(b.at) + '</span>'; } },
            { label: 'Transactions', align: 'right', render: function (b) { return CF.int(b.count); } },
            { label: 'Status', render: function (b) { return b.undone ? ui.status('Undone ' + CF.date(b.undone), 'muted') : ui.status('Imported', 'good'); } },
            { label: '', align: 'right', render: function (b) { return b.undone || ro ? '' : '<button type="button" data-undoimp="' + b.id + '" class="text-[13px] font-medium text-slate-700 hover:text-red-700">Undo import</button>'; } }
          ],
          rows: (CF.db.importBatches || []).filter(function (b) { return b.accountId === a.id; }),
          empty: 'No CSV imports into this account. Use Import on the Transactions page.'
        });
    }
    return {
      html: head + alert + body,
      mount: function (root) {
        bindCopy(root);
        root.querySelectorAll('[data-undoimp]').forEach(function (btn) { btn.addEventListener('click', function () { var bt = (CF.db.importBatches || []).find(function (x) { return x.id === btn.getAttribute('data-undoimp'); }); if (bt) undoImport(bt); }); });
        var sy = root.querySelector('[data-sync]');
        if (sy) sy.addEventListener('click', CF.guard(function () { startSync(a); CF.toast('Syncing ' + a.name); }));
        var rt = root.querySelector('[data-retry]');
        if (rt) rt.addEventListener('click', CF.guard(function () { startSync(a); CF.toast('Retrying ' + a.name); }));
        var more = root.querySelector('[data-more]');
        if (more) more.addEventListener('click', function (e) { e.stopPropagation(); accountMenu(a, more); });
        root.querySelectorAll('[data-holdmenu]').forEach(function (btn) {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var asset = btn.getAttribute('data-holdmenu');
            var h = holdings.find(function (x) { return x.asset === asset; });
            var ids = CF.db.transactions.filter(function (t) { return t.accountId === a.id && t.asset === asset; }).map(function (t) { return t.id; });
            CF.menu(btn, [
              { label: 'View lots', onClick: function () { if (h) lotsDrawer(h, a); } },
              { label: 'View transactions', onClick: function () { CF.go('/accounts/' + a.id + '?tab=transactions&asset=' + encodeURIComponent(asset)); } },
              '-',
              { label: 'Mark token as spam', danger: true, disabled: ro, onClick: CF.guard(function () {
                CF.confirm('Mark ' + esc(asset) + ' as spam?', 'All ' + plural(ids.length, esc(asset) + ' transaction') + ' in ' + esc(a.name) + ' will be hidden and left out of your tax calculation. You can restore them from Transactions with the spam filter.', 'Mark as spam', function () { setSpam(ids, true); }, true);
              }) }
            ]);
          });
        });
        root.querySelectorAll('tr[data-asset]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; var h = holdings.find(function (x) { return x.asset === tr.getAttribute('data-asset'); }); if (h) lotsDrawer(h, a); }); });
        var vc = root.querySelector('[data-valuechart]');
        if (vc && CF.chart) {
          var rangeKey = CF.db.ui.valueRange || '1Y';
          var drawValue = function () {
            var seg = document.createElement('div');
            seg.className = 'seg inline-flex rounded bg-slate-100 p-0.5 text-[12px] font-medium';
            ['1M', '6M', '1Y', 'All'].forEach(function (k) {
              var b = document.createElement('button'); b.type = 'button'; b.className = 'px-2 py-0.5 rounded text-slate-600'; b.textContent = k; b.setAttribute('aria-pressed', k === rangeKey);
              b.addEventListener('click', function () { rangeKey = k; CF.db.ui.valueRange = k; CF.save(); drawValue(); });
              seg.appendChild(b);
            });
            var vpts = CF.chart.accountValueSeries(a.id, rangeKey); if (CF.cur && CF.cur() !== 'USD') vpts = vpts.map(function (pt) { return { x: pt.x, y: CF.toCur(pt.y, pt.x.toISOString ? pt.x.toISOString() : String(pt.x)) }; });
            CF.chart.line(vc, { points: vpts, label: a.name + ' value over time', valueLabel: CF.dlabel ? CF.dlabel('Value') : 'Value', controls: seg, height: 200, cur: CF.cur ? CF.cur() : 'USD' });
          };
          drawValue();
        }
        var rn = root.querySelector('[data-rename]');
        if (rn) rn.addEventListener('click', function () {
          var cellEl = root.querySelector('[data-namecell]');
          cellEl.innerHTML = '<span class="flex items-center gap-2"><input name="accname" class="cf-input" style="height:32px;max-width:280px" value="' + esc(a.name) + '">' + ui.btn('Save', { size: 'sm', kind: 'primary', data: 'data-savename' }) + ui.btn('Cancel', { size: 'sm', data: 'data-cancelname' }) + '</span>';
          var inp = cellEl.querySelector('input'); inp.focus(); inp.select();
          function commit() { var v = inp.value.trim(); if (!v || v === a.name) { CF.render(); return; } a.name = v; CF.save(); CF.render(); CF.toast('Account renamed'); }
          cellEl.querySelector('[data-savename]').addEventListener('click', commit);
          cellEl.querySelector('[data-cancelname]').addEventListener('click', function () { CF.render(); });
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') commit(); if (e.key === 'Escape') CF.render(); });
        });
        if (led) {
          var ctx = { open: function (id) { openTxDrawer(id, ctx); }, onClose: null };
          led.mount(root, ctx);
        }
      }
    };
  }, { layout: 'app', auth: true, group: 'Accounts', title: function (p) { var a = CF.account(p.id); return a ? a.name : 'Account'; }, sampleId: 'a1', keepScroll: false });
})();
