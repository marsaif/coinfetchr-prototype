(function () {
  var ui = CF.ui;
  var esc = CF.esc;

  function setRes(txId, patch) {
    var r = CF.db.resolutions[txId] || {};
    for (var k in patch) r[k] = patch[k];
    CF.db.resolutions[txId] = r;
  }
  function rerenderKeepScroll() { var y = window.scrollY; CF.render(); window.scrollTo(0, y); }
  function subhead(text) { return '<h3 class="text-[13px] font-semibold text-slate-950 mb-2">' + text + '</h3>'; }
  function block(title, meta, action, inner) {
    return '<section class="bg-white border border-line rounded overflow-hidden"><div class="flex items-center justify-between gap-3 px-4 h-12 border-b border-line"><div class="flex items-baseline gap-2 min-w-0"><h2 class="text-[14px] font-semibold text-slate-950 whitespace-nowrap">' + title + '</h2>' + (meta ? '<span class="text-[12px] text-mute truncate">' + meta + '</span>' : '') + '</div>' + (action || '') + '</div>' + inner + '</section>';
  }
  function flush(tableHtml) { return tableHtml.replace('bg-white border border-line rounded overflow-x-auto', 'overflow-x-auto'); }
  function initials(name) { if (/^system$/i.test(name)) return 'SY'; return name.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase(); }
  function activityRow(a) {
    return '<li class="flex gap-3 px-4 py-3"><span class="w-7 h-7 shrink-0 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold flex items-center justify-center">' + esc(initials(a.who)) + '</span><span class="min-w-0"><span class="block text-[13px] text-slate-950">' + esc(a.what) + '</span><span class="block text-[12px] text-mute">' + esc(a.who) + ' · ' + CF.ago(a.at) + '</span></span></li>';
  }
  function smallHeading(title, link) {
    return '<div class="flex items-center justify-between mb-2"><h2 class="text-[14px] font-semibold text-slate-950">' + title + '</h2>' + (link ? '<a href="' + link[1] + '" class="text-[13px] text-mute hover:text-slate-950">' + link[0] + '</a>' : '') + '</div>';
  }
  var CHEV = '<svg class="w-4 h-4 text-slate-400 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>';
  var CHECK = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/></svg>';
  var DOTS = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';

  var GROUPS = [
    { key: 'prices', label: 'Missing price', types: ['MISSING_PRICE'] },
    { key: 'categories', label: 'Uncategorized', types: ['UNCATEGORIZED'] },
    { key: 'transfers', label: 'Transfers', types: ['UNMATCHED_WITHDRAWAL', 'SUGGESTED_MATCH'] },
    { key: 'basis', label: 'Cost basis', types: ['UNKNOWN_DEPOSIT', 'MISSING_BASIS', 'GIFT_BASIS', 'LATE_SPECIFIC_ID'] },
    { key: 'balances', label: 'Balances', types: ['BALANCE_GAP'] },
    { key: 'forms', label: 'Broker forms', types: ['FORM_1099', 'FORM_1099_BASIS', 'BROKER_METHOD'] },
    { key: 'sync', label: 'Sync', types: ['SYNC_ERROR'] }
  ];
  var SEVERITY = { SYNC_ERROR: 'bad', MISSING_BASIS: 'bad', FORM_1099: 'bad', UNMATCHED_WITHDRAWAL: 'warn', UNKNOWN_DEPOSIT: 'warn', UNCATEGORIZED: 'warn', MISSING_PRICE: 'info', SUGGESTED_MATCH: 'info', BALANCE_GAP: 'warn', GIFT_BASIS: 'warn', LATE_SPECIFIC_ID: 'warn', FORM_1099_BASIS: 'bad', BROKER_METHOD: 'info' };
  var SEV_LABEL = { bad: 'High', warn: 'Medium', info: 'Low' };
  var DOT = { bad: 'bg-red-500', warn: 'bg-amber-500', info: 'bg-sky-500' };
  function groupOf(it) { return GROUPS.find(function (g) { return g.types.indexOf(it.type) >= 0; }); }
  function csv(v) { return (v || '').split(',').filter(Boolean); }

  function itemsFor(year, f) {
    f = f || {};
    var all = CF.tax.review(year);
    var types = csv(f.type), accs = csv(f.account), sevs = csv(f.sev);
    var list = all.filter(function (i) {
      var g = groupOf(i);
      if (types.length && (!g || types.indexOf(g.key) < 0)) return false;
      if (accs.length && accs.indexOf(i.accountId) < 0) return false;
      if (sevs.length && sevs.indexOf(SEVERITY[i.type] || 'info') < 0) return false;
      return true;
    });
    if (f.sort === 'date') list.sort(function (a, b) { return (a.date || '') < (b.date || '') ? 1 : -1; });
    if (f.sort === 'priority') { var rank = { bad: 0, warn: 1, info: 2 }; list.sort(function (a, b) { return (rank[SEVERITY[a.type] || 'info'] - rank[SEVERITY[b.type] || 'info']) || (b.impactUsd - a.impactUsd); }); }
    return { all: all, list: list };
  }

  function localPopover(anchor, html, mount) {
    document.querySelectorAll('[data-cf-pop3]').forEach(function (p) { p.remove(); });
    var r = anchor.getBoundingClientRect();
    var el = document.createElement('div');
    el.setAttribute('data-cf-pop3', '');
    el.className = 'fixed z-[70] w-[280px] bg-white border border-line rounded shadow-lg text-[14px]';
    el.style.top = (r.bottom + 6) + 'px';
    el.style.left = Math.max(8, Math.min(window.innerWidth - 288, r.left)) + 'px';
    el.innerHTML = html;
    document.body.appendChild(el);
    function close() { el.remove(); document.removeEventListener('mousedown', off, true); document.removeEventListener('keydown', escKey, true); }
    function off(e) { if (!el.contains(e.target)) close(); }
    function escKey(e) { if (e.key === 'Escape') close(); }
    setTimeout(function () { document.addEventListener('mousedown', off, true); document.addEventListener('keydown', escKey, true); }, 0);
    if (mount) mount(el, close);
    return { el: el, close: close };
  }
  function popover(anchor, html, mount) { return (CF.popover || localPopover)(anchor, html, mount); }

  function issueCell(it) {
    var sev = SEVERITY[it.type] || 'info';
    return '<span class="inline-flex items-center gap-2.5 min-w-0"><span class="w-1.5 h-1.5 rounded-full shrink-0 ' + DOT[sev] + '" title="' + SEV_LABEL[sev] + ' severity"></span><span class="font-medium text-slate-950 truncate">' + esc(it.title) + '</span></span>';
  }
  function assetCell(it) {
    if (it.type === 'SYNC_ERROR' || it.amount == null || !it.asset) return '<span class="text-mute">—</span>';
    return '<span class="num whitespace-nowrap text-slate-950">' + CF.num(it.amount, 6) + ' ' + esc(it.asset) + '</span>';
  }
  function reviewTable(rows, opts) {
    opts = opts || {};
    if (opts.compact) {
      var mx = rows.reduce(function (m, r) { return Math.max(m, r.impactUsd); }, 0) || 1;
      return ui.table({
        minW: '560px',
        columns: [
          { label: 'Priority', width: '96px', render: priorityCell },
          { label: 'Issue', render: function (it) { var g = groupOf(it); return '<span class="block font-medium text-slate-950 truncate max-w-[300px]">' + esc(it.title) + '</span><span class="block text-[12px] text-mute truncate max-w-[300px]">' + esc(g ? g.label : '') + ' · ' + esc(NEXT_STEP[it.fix] || 'Review') + '</span>'; } },
          { label: 'Account', render: function (it) { return '<span class="whitespace-nowrap text-slate-700">' + ui.accountName(it.accountId) + '</span>'; } },
          { label: 'Tax impact', align: 'right', width: '170px', render: function (it) {
            var w = Math.max(2, Math.round(it.impactUsd / mx * 100));
            return '<span class="flex items-center justify-end gap-3"><span class="hidden xl:block w-14 h-1.5 rounded-full bg-slate-100 overflow-hidden"><span class="block h-full rounded-full bg-slate-400" style="width:' + w + '%"></span></span><span class="w-[80px] text-right whitespace-nowrap font-medium text-slate-950">' + CF.money(it.impactUsd) + '</span></span>';
          } }
        ],
        rows: rows,
        rowAttrs: function (it) { return 'data-item="' + esc(it.id) + '"'; },
        empty: opts.empty || 'Nothing needs attention.'
      });
    }
    var sort = opts.sort || 'impact';
    function head(label, key) {
      if (!opts.sortable) return label;
      return '<button type="button" data-sort="' + key + '" class="inline-flex items-center gap-1 hover:text-slate-950 ' + (sort === key ? 'text-slate-950' : '') + '">' + label + '<span class="text-[10px] opacity-70">' + (sort === key ? '▼' : '↕') + '</span></button>';
    }
    var cols = [
      { label: 'Issue', render: issueCell },
      { label: 'Account', render: function (it) { return '<span class="whitespace-nowrap">' + ui.accountName(it.accountId) + '</span>'; } }
    ];
    if (!opts.compact) cols.push({ label: 'Asset', align: 'right', render: assetCell });
    if (!opts.compact) cols.push({ label: head('Date', 'date'), render: function (it) { return '<span class="whitespace-nowrap text-slate-700">' + (it.date ? CF.date(it.date) : '—') + '</span>'; } });
    cols.push({ label: head('Tax impact', 'impact'), align: 'right', render: function (it) { return '<span class="whitespace-nowrap text-slate-950">' + CF.money(it.impactUsd) + '</span>'; } });
    cols.push({ label: '', align: 'right', width: '36px', render: function () { return CHEV; } });
    return ui.table({
      columns: cols, rows: rows, dense: true,
      rowAttrs: function (it) { return 'data-item="' + esc(it.id) + '"'; },
      empty: opts.empty || 'No items match these filters.',
      minW: opts.compact ? '460px' : '760px'
    });
  }

  var NEXT_STEP = { PRICE: 'Set a USD price', CATEGORY: 'Choose what it was', WITHDRAWAL: 'Confirm where it went', BASIS: 'Enter where it came from', MATCH: 'Confirm the transfer', SYNC: 'Reconnect the account', '1099': 'Add the sale or mark it as not yours', MISSING_BASIS: 'Add the missing purchase', GIFT_BASIS: 'Enter the giver\'s cost', LATE_ID: 'Confirm when lots were chosen', BALANCE: 'Find the missing transaction', '1099_BASIS': 'Confirm your basis or term', BROKER_METHOD: 'Align with the broker' };
  var SEV_TEXT = { bad: 'text-red-700', warn: 'text-amber-800', info: 'text-slate-600' };
  var SEV_BAR = { bad: 'bg-red-600', warn: 'bg-amber-500', info: 'bg-slate-400' };
  var rsel = {};
  function priorityCell(it) {
    var sev = SEVERITY[it.type] || 'info';
    return '<span class="inline-flex items-center gap-2 whitespace-nowrap text-[12px] font-medium ' + SEV_TEXT[sev] + '"><span class="w-[3px] h-4 rounded-sm ' + SEV_BAR[sev] + '"></span>' + SEV_LABEL[sev] + '</span>';
  }
  function queueTable(rows, opts) {
    var sort = opts.sort || 'impact';
    var max = rows.reduce(function (m, r) { return Math.max(m, r.impactUsd); }, 0) || 1;
    var total = rows.reduce(function (s, r) { return s + r.impactUsd; }, 0);
    var allSel = rows.length && rows.every(function (r) { return rsel[r.id]; });
    function head(label, key, right) {
      var on = sort === key;
      return '<button type="button" data-sort="' + key + '" class="inline-flex items-center gap-1 hover:text-slate-950 ' + (on ? 'text-slate-950' : '') + (right ? ' flex-row-reverse' : '') + '">' + label + '<svg class="w-3 h-3 ' + (on ? '' : 'opacity-30') + '" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7"/></svg></button>';
    }
    var cols = [
      { label: '<input type="checkbox" data-rselall class="accent-slate-900 align-middle"' + (allSel ? ' checked' : '') + ' aria-label="Select all">', width: '40px', render: function (it) { return '<input type="checkbox" data-rsel="' + esc(it.id) + '" class="accent-slate-900 align-middle"' + (rsel[it.id] ? ' checked' : '') + ' aria-label="Select">'; } },
      { label: head('Priority', 'priority'), width: '104px', render: priorityCell },
      { label: 'Issue', render: function (it) {
        var g = groupOf(it);
        return '<span class="block font-medium text-slate-950 truncate max-w-[360px]">' + esc(it.title) + '</span><span class="block text-[12px] text-mute truncate max-w-[360px]">' + esc(g ? g.label : '') + ' · ' + esc(NEXT_STEP[it.fix] || 'Review') + '</span>';
      } },
      { label: 'Account', render: function (it) { return '<span class="whitespace-nowrap text-slate-700">' + ui.accountName(it.accountId) + '</span>'; } },
      { label: 'Amount', align: 'right', render: assetCell },
      { label: head('Date', 'date'), render: function (it) { return '<span class="whitespace-nowrap text-slate-700 num">' + (it.date ? CF.date(it.date) : '—') + '</span>'; } },
      { label: '<span class="inline-flex justify-end w-full">' + head('Tax impact', 'impact', true) + '</span>', align: 'right', width: '190px', render: function (it) {
        var w = Math.max(2, Math.round(it.impactUsd / max * 100));
        return '<span class="flex items-center justify-end gap-3"><span class="hidden lg:block w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden"><span class="block h-full rounded-full bg-slate-400" style="width:' + w + '%"></span></span><span class="w-[84px] text-right whitespace-nowrap font-medium text-slate-950">' + CF.money(it.impactUsd) + '</span></span>';
      } },
      { label: '<span class="sr-only">Actions</span>', align: 'right', width: '48px', render: function (it) { return '<button type="button" data-rmenu="' + esc(it.id) + '" class="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-950" aria-label="Actions">' + DOTS + '</button>'; } }
    ];
    return ui.table({
      columns: cols, rows: rows, minW: '960px',
      rowAttrs: function (it) { return 'data-item="' + esc(it.id) + '"'; },
      rowCls: function (it) { return rsel[it.id] ? 'bg-slate-50' : ''; },
      empty: 'No items match these filters.',
      footer: rows.length ? '<tr><td></td><td colspan="5" class="px-3 py-2 text-[13px]">' + rows.length + (rows.length === 1 ? ' item' : ' items') + '</td><td class="px-3 py-2 text-right num text-[13px]"><span class="text-mute font-normal mr-2">Total</span>' + CF.money(total) + '</td><td></td></tr>' : ''
    });
  }

  var WHY = {
    MISSING_PRICE: 'Every disposal needs proceeds in US dollars and every reward needs a fair market value on the day you received it. Without a price we count this as $0, which understates proceeds or income and leaves the related lot without a cost basis.',
    UNCATEGORIZED: 'Uncategorized activity is left out of your tax calculation. If it was a swap or a sale, your gains are incomplete; if it was a reward, your ordinary income is understated.',
    UNMATCHED_WITHDRAWAL: 'Moving crypto between wallets you own is not taxable, but selling, spending or giving it away is. We need to know which one happened so your gains and remaining cost basis are right.',
    UNKNOWN_DEPOSIT: 'Crypto that arrives with no known purchase gets a $0 cost basis. When you later sell it, the whole sale price is treated as gain, so you may overpay.',
    MISSING_BASIS: 'You sold more than we can trace purchases for in this account. Since 2025 the IRS requires cost basis to be tracked wallet by wallet, so lots held elsewhere cannot cover this sale unless they were transferred in.',
    SUGGESTED_MATCH: 'A withdrawal and a deposit of the same asset and amount usually mean you moved funds between your own accounts. Confirming carries the original cost basis and purchase date to the receiving account.',
    SYNC_ERROR: 'While an account is not syncing, its latest transactions are missing. Your gains, income and balances for that account may be incomplete.',
    BALANCE_GAP: 'When the balance we calculate from your history differs from what the exchange or blockchain shows, a transaction is missing. Missing purchases overstate gains; missing sales understate them.',
    GIFT_BASIS: 'A gift keeps the giver\'s cost basis and holding period. If the value on the day of the gift was lower than their cost, a later loss is measured from that lower value.',
    LATE_SPECIFIC_ID: 'The IRS only accepts specific identification when the lots were identified no later than the time of the sale, for example by a standing order with your broker. Choosing lots afterwards is not valid.',
    FORM_1099_BASIS: 'From 2026 brokers report cost basis and holding period to the IRS. When yours differ, Form 8949 needs your numbers with code B or T so the IRS can see why.',
    BROKER_METHOD: 'Brokers report basis using their own lot order, usually FIFO, unless you give them standing instructions. A different method on your return creates differences the IRS will see.',
    FORM_1099: 'Your broker sent this sale to the IRS on Form 1099-DA. If it is missing from your return, the IRS matching system will flag the difference and may send a CP2000 notice.'
  };

  function itemMeta(it) {
    var acc = CF.account(it.accountId);
    var parts = [acc ? acc.name : 'External'];
    if (it.type === 'SYNC_ERROR') parts.push('last attempt ' + CF.ago(it.date));
    else {
      if (it.amount != null && it.asset) parts.push(CF.num(it.amount, 6) + ' ' + it.asset);
      if (it.date) parts.push(CF.date(it.date));
    }
    return parts.map(esc).join(' · ');
  }


  function radios(name, opts, disabled) {
    return '<div class="space-y-2">' + opts.map(function (o, i) {
      return '<label class="flex items-start gap-3 border border-line rounded px-3 py-2.5 cursor-pointer hover:border-slate-400 has-[:checked]:border-slate-950 has-[:checked]:bg-wash"><input type="radio" name="' + name + '" value="' + esc(o.value) + '" class="mt-1 accent-slate-900"' + (i === 0 ? ' checked' : '') + (disabled ? ' disabled' : '') + '><span><span class="block text-[14px] font-medium text-slate-950">' + o.label + '</span>' + (o.desc ? '<span class="block text-[13px] text-mute">' + o.desc + '</span>' : '') + '</span></label>';
    }).join('') + '</div>';
  }

  function txFacts(tx) {
    if (!tx) return '';
    return ui.kv([
      ['Date', CF.dateTime(tx.date)],
      ['Account', ui.accountName(tx.accountId)],
      ['Type', esc(CF.label(tx.type)) + ' · ' + ui.cat(tx.category)],
      ['Asset', ui.asset(tx.asset)],
      ['Amount', '<span class="num">' + (tx.direction === 'OUT' ? '−' : '+') + CF.num(tx.amount, 8) + ' ' + esc(tx.asset) + '</span>'],
      ['Value (USD)', tx.valueUsd == null ? '<span class="text-amber-800">No price</span>' : '<span class="num">' + CF.money(tx.valueUsd) + '</span>'],
      tx.feeUsd ? ['Fee', '<span class="num">' + CF.money(tx.feeUsd) + '</span>'] : null,
      tx.hash ? ['Transaction hash', '<span class="font-mono text-[13px]">' + esc(CF.short(tx.hash, 8)) + '</span> <button type="button" data-copy="' + esc(tx.hash) + '" class="ml-1 text-[13px] text-em-dark hover:underline">Copy</button>'] : null,
      tx.note ? ['Note', esc(tx.note)] : null
    ]);
  }

  function moreTypes(tx, dis) {
    var C = CF.tax.CATEGORIES, dir = tx.direction;
    var common = dir === 'IN' ? ['TRADE', 'STAKING_REWARD', 'AIRDROP', 'INCOME', 'TRANSFER'] : ['TRADE', 'EXPENSE', 'OWN', 'GIFT', 'DONATION', 'THEFT', 'LOST', 'FEE'];
    var groups = CF.tax.CATEGORY_GROUPS.map(function (g) {
      var xs = g[1].filter(function (k) { var d = CF.tax.CAT_DIRECTION[k]; return common.indexOf(k) < 0 && k !== 'UNKNOWN' && k !== 'TRANSFER' && k !== 'WRAP' && (!d || d === dir); });
      return xs.length ? '<optgroup label="' + g[0] + '">' + xs.map(function (k) { return '<option value="' + k + '">' + esc(C[k]) + '</option>'; }).join('') + '</optgroup>' : '';
    }).join('');
    return '<label class="mt-2 flex items-start gap-3 border border-line rounded px-3 py-2.5 cursor-pointer hover:border-slate-400 has-[:checked]:border-slate-950 has-[:checked]:bg-wash"><input type="radio" name="choice" value="OTHER" class="mt-1 accent-slate-900"' + dis + '><span class="flex-1"><span class="block text-[14px] font-medium text-slate-950">Something else</span><select name="otherCat" class="cf-input mt-2" style="height:34px"' + dis + '>' + groups + '</select><span class="block text-[12px] text-mute mt-1">DeFi, lending, liquidity pools, gifts, inheritance, futures and more</span></span></label>';
  }
  function categoryOptions(tx) {
    if (tx.direction === 'IN') return [
      { value: 'TRADE', label: 'Trade (bought or swapped into)', desc: 'Creates a new lot with cost basis equal to its fair market value. Not taxable on receipt.' },
      { value: 'STAKING_REWARD', label: 'Staking reward', desc: 'Ordinary income at fair market value when received. That value becomes the cost basis.' },
      { value: 'AIRDROP', label: 'Airdrop', desc: 'Ordinary income at fair market value when you gained control of it.' },
      { value: 'INCOME', label: 'Interest or other income', desc: 'Ordinary income at fair market value when received.' },
      { value: 'TRANSFER', label: 'Transfer from a wallet I own', desc: 'Not taxable. You will be asked for the original cost if that wallet is not connected.' }
    ];
    return [
      { value: 'TRADE', label: 'Trade (sold or swapped)', desc: 'A disposal: gain or loss is proceeds minus cost basis.' },
      { value: 'EXPENSE', label: 'Spend (paid for something)', desc: 'A disposal at the fair market value of what you received.' },
      { value: 'OWN', label: 'Transfer to a wallet I own', desc: 'Not taxable. Cost basis moves with the asset.' },
      { value: 'GIFT', label: 'Gift sent', desc: 'Not a disposal for you; removes the lots. Gifts above the annual exclusion may need Form 709.' },
      { value: 'DONATION', label: 'Donation to a charity', desc: 'Not a disposal; removes the lots. May be deductible if you itemize.' },
      { value: 'THEFT', label: 'Stolen (scam, phishing, hack)', desc: 'Theft of crypto you held for investment can be deductible on Form 4684 in the year you discover it.' },
      { value: 'LOST', label: 'Lost access to it', desc: 'Lost keys with no theft. Removes the lots; not deductible.' },
      { value: 'FEE', label: 'Network fee', desc: 'Removes the lots used to pay the fee.' }
    ];
  }

  function fixUi(it, ro) {
    var tx = it.txId ? CF.txById(it.txId) : null;
    var dis = ro ? ' disabled' : '';
    if (it.fix === 'PRICE') {
      return subhead('Set the USD price') +
        '<div class="grid sm:grid-cols-2 gap-3 items-end">' + ui.field('Price per ' + esc(it.asset) + ' (USD)', '<input class="cf-input num" name="price" type="number" step="any" min="0" value="' + (it.suggestedPrice != null ? it.suggestedPrice : '') + '"' + dis + '>', 'Market price at that time from our price provider') +
        '<div class="text-[13px] text-mute pb-6">Value: <span data-value class="num text-slate-950 font-medium">' + CF.money((it.suggestedPrice || 0) * it.amount) + '</span></div></div>';
    }
    if (it.fix === 'CATEGORY') return subhead('What was this?') + radios('choice', categoryOptions(tx), ro) + moreTypes(tx, dis);
    if (it.fix === 'WITHDRAWAL') {
      return subhead('Where did it go?') + radios('choice', [
        { value: 'OWN', label: 'Moved to a wallet I own', desc: 'Not taxable. The cost basis stays with you.' },
        { value: 'EXPENSE', label: 'Sold or spent it', desc: 'A disposal at its fair market value on that date.' },
        { value: 'GIFT', label: 'Gave it as a gift', desc: 'Not a disposal for you. Gifts above $19,000 to one person need Form 709.' },
        { value: 'DONATION', label: 'Donated it to a charity', desc: 'Not a disposal. Deductible at fair market value if held over a year and you itemize (Form 8283).' },
        { value: 'THEFT', label: 'Stolen (scam, phishing, hack, compromised account)', desc: 'Theft of crypto you held for investment can be deductible on Form 4684 in the year you discover it, once recovery is unlikely.' },
        { value: 'LOST', label: 'Lost access (keys or seed phrase)', desc: 'No theft involved. Removes the lots; not deductible.' }
      ], ro) + (tx && tx.toAddress ? '<div class="mt-4 border border-line rounded p-3">' +
        '<p class="text-[12px] text-mute">Destination address</p><p class="mt-0.5 text-[13px] text-slate-950 font-mono break-all">' + esc(tx.toAddress) + '</p>' +
        '<label class="mt-3 flex items-start gap-2.5 text-[13px] text-slate-950 cursor-pointer"><input type="checkbox" name="remember" checked class="mt-0.5 accent-slate-900"' + dis + '><span>Remember this address as one of my wallets<span class="block text-[12px] text-mute">Applies when you choose "Moved to a wallet I own". Future withdrawals to it are recognised automatically.</span></span></label>' +
        '<div class="mt-3">' + ui.field('Wallet name (optional)', '<input class="cf-input" name="kname" placeholder="e.g. Trezor — Ethereum"' + dis + '>') + '</div></div>' : '') +
        '<p class="mt-3 text-[13px] text-mute">Better: <a href="#/accounts/add" class="text-em-dark hover:underline">connect the destination wallet</a> so we can match the transfer and keep its full history.</p>';
    }
    if (it.fix === 'BASIS' && it.type === 'UNKNOWN_DEPOSIT') {
      return subhead('Where did it come from?') + radios('choice', [
        { value: 'BOUGHT', label: 'I bought it somewhere else', desc: 'Enter what you paid and when.' },
        { value: 'GIFT', label: 'A gift from someone', desc: 'Enter the giver\'s cost and purchase date. Their holding period carries over.' },
        { value: 'INHERIT', label: 'An inheritance', desc: 'Cost basis is the value on the date of death, always long-term.' },
        { value: 'REWARD', label: 'A reward or payment', desc: 'Ordinary income at its value when received.' }
      ], ro) + '<div class="mt-4"></div>' +
        '<div class="grid sm:grid-cols-2 gap-3">' + ui.field('Total cost basis (USD)', '<input class="cf-input num" name="cost" type="number" step="any" min="0" placeholder="0.00"' + dis + '>', 'What you or the giver paid, including fees') +
        ui.field('Date acquired', '<input class="cf-input" name="acquired" type="date" max="' + it.date.slice(0, 10) + '" value="' + it.date.slice(0, 10) + '"' + dis + '>', 'Sets short- or long-term holding') + '</div>' +
        '<p class="mt-3 text-[13px] text-mute">If it came from a wallet you own, <a href="#/accounts/add" class="text-em-dark hover:underline">connect that wallet</a> instead and we will carry its basis over automatically.</p>';
    }
    if (it.fix === 'MISSING_BASIS') {
      return subhead('Add the missing purchase') + '<p class="text-[13px] text-mute mb-3">We could not trace ' + CF.num(it.missingQty || 0, 8) + ' ' + esc(it.asset) + ' to a purchase in ' + ui.accountName(it.accountId) + '. Enter where and when you got it.</p>' +
        '<div class="grid sm:grid-cols-2 gap-3">' + ui.field('Quantity', '<input class="cf-input num" name="mqty" type="number" step="any" min="0" value="' + (Math.round((it.missingQty || 0) * 1e8) / 1e8) + '"' + dis + '>') +
        ui.field('Total cost (USD)', '<input class="cf-input num" name="mcost" type="number" step="any" min="0" placeholder="0.00"' + dis + '>', 'Including fees') +
        ui.field('Date acquired', '<input class="cf-input" name="mdate" type="date" max="' + it.date.slice(0, 10) + '"' + dis + '>') +
        ui.field('Account', ui.select('macc', CF.db.accounts.map(function (a) { return { value: a.id, label: a.name }; }), it.accountId, dis)) + '</div>' +
        '<p class="mt-3 text-[13px] text-mute">This adds a purchase to the account. If the coins came from another wallet you own, connect it instead and confirm the transfer.</p>';
    }
    if (it.fix === 'GIFT_BASIS') {
      return subhead('The giver\'s cost') + '<div class="grid sm:grid-cols-2 gap-3">' + ui.field('Giver\'s total cost (USD)', '<input class="cf-input num" name="gcost" type="number" step="any" min="0"' + dis + '>') + ui.field('Date the giver acquired it', '<input class="cf-input" name="gdate" type="date" max="' + it.date.slice(0, 10) + '"' + dis + '>') + '</div>' +
        '<p class="mt-3 text-[13px] text-mute">Ask the giver for their purchase record. If the value on the day of the gift (' + CF.money(tx && tx.valueUsd) + ') was lower than their cost, a later loss is measured from that lower value.</p>';
    }
    if (it.fix === 'LATE_ID') {
      return subhead('When were the lots identified?') + radios('choice', [
        { value: 'ATTEST', label: 'Before or at the time of the sale', desc: 'For example a standing order with the broker, or a written record. Keep that record with your tax files.' },
        { value: 'REVERT', label: 'After the sale', desc: 'Remove the lot choice. The standing order in effect at the time of sale applies, or FIFO if there was none.' }
      ], ro);
    }
    if (it.fix === 'BALANCE') {
      var rec = CF.tax.balanceRecon(it.accountId).find(function (b) { return b.asset === it.asset; });
      return subhead('Balance check') + (rec ? ui.kv([['Calculated from your history', '<span class="num">' + CF.num(rec.calculated, 8) + ' ' + esc(it.asset) + '</span>'], ['Reported by ' + ui.accountName(it.accountId), '<span class="num">' + CF.num(rec.reported, 8) + ' ' + esc(it.asset) + '</span>'], ['Difference', '<span class="num">' + (rec.diff > 0 ? '+' : '') + CF.num(rec.diff, 8) + ' (' + CF.money(rec.diffUsd) + ')</span>']]) : '') +
        '<div class="mt-4">' + radios('choice', [
          { value: 'ADD', label: rec && rec.diff > 0 ? 'Add the missing deposit or purchase' : 'Add the missing sale, withdrawal or fee', desc: 'Opens a new transaction for this account and asset.' },
          { value: 'IGNORE', label: 'The difference is expected', desc: 'For example dust, staking still unlocking, or a balance the exchange shows differently. We stop flagging it.' }
        ], ro) + '</div>';
    }
    if (it.fix === '1099_BASIS') {
      var f2 = CF.tax.form1099(it.year).find(function (x) { return x.accountId === it.accountId; });
      var row2 = f2 && f2.rows.find(function (r) { return r.id === it.rowId; });
      return subhead('Broker form vs your records') + (row2 ? ui.kv([['Sold', CF.date(row2.sold) + ' · ' + CF.num(row2.qty, 8) + ' ' + esc(row2.asset)], ['Broker basis', row2.brokerBasis == null ? '—' : CF.money(row2.brokerBasis)], ['Your basis', CF.money(row2.ourBasis)], ['Broker term', row2.brokerTerm ? (row2.brokerTerm === 'LONG' ? 'Long-term' : 'Short-term') : '—'], ['Your term', row2.ourTerm === 'LONG' ? 'Long-term' : 'Short-term']]) : '') +
        '<div class="mt-4">' + radios('choice', [
          { value: 'MINE', label: 'My records are right', desc: 'Form 8949 reports your basis and term with code ' + (row2 && row2.status === 'TERM_DIFF' ? 'T' : 'B') + '. Keep the records that support it.' },
          { value: 'CHECK', label: 'Check my lots first', desc: 'Opens the transaction so you can review the lots used.' }
        ], ro) + '</div>';
    }
    if (it.fix === 'BROKER_METHOD') {
      return subhead('Choose how to handle it') + radios('choice', [
        { value: 'FIFO', label: 'Use FIFO for ' + ui.accountName(it.accountId) + ' from today', desc: 'Ends the standing order for this account. Sales already made keep the order that applied at the time.' },
        { value: 'ACK', label: 'I gave the broker the same standing instruction', desc: 'The broker reports basis with your lot order, so no adjustment is needed.' }
      ], ro);
    }
    if (it.fix === 'BASIS') {
      return subhead('How to fix it') + '<ul class="list-disc pl-5 space-y-1.5 text-[14px] text-slate-700"><li>Connect the account where you originally bought this ' + esc(it.asset) + ', then confirm the transfer into ' + ui.accountName(it.accountId) + '.</li><li>Or check for a missing purchase in <a href="#/transactions?asset=' + encodeURIComponent(it.asset) + '&account=' + it.accountId + '" class="text-em-dark hover:underline">this account\'s ' + esc(it.asset) + ' transactions</a>.</li></ul>';
    }
    if (it.fix === 'MATCH') {
      var inn = tx && tx.transferMatch ? CF.txById(tx.transferMatch) : null;
      function leg(t, label) {
        if (!t) return '<div class="border border-line rounded p-3 text-mute text-[13px]">Not found</div>';
        return '<div class="border border-line rounded p-3"><p class="text-[12px] font-medium text-mute">' + label + '</p><p class="mt-1 text-[14px] font-medium text-slate-950">' + ui.accountName(t.accountId) + '</p><p class="text-[13px] num">' + CF.num(t.amount, 8) + ' ' + esc(t.asset) + '</p><p class="text-[12px] text-mute">' + CF.dateTime(t.date) + '</p></div>';
      }
      return subhead('The two sides') + '<div class="grid grid-cols-2 gap-3 mb-4">' + leg(tx, 'Withdrawal') + leg(inn, 'Deposit') + '</div>' +
        radios('choice', [
          { value: 'CONFIRM', label: 'Confirm transfer between my accounts', desc: 'Not taxable. Lots keep their cost basis and purchase dates.' },
          { value: 'REJECT', label: 'These are not related', desc: 'We will ask what happened to the withdrawal and where the deposit came from.' }
        ], ro);
    }
    if (it.fix === 'SYNC') {
      var a = CF.account(it.accountId);
      return subhead('What happened') + ui.kv([
        ['Account', esc(a.name)],
        ['Last attempt', CF.dateTime(a.lastSync)],
        ['Error', esc(a.error || 'The last sync failed.')]
      ]) + '<p class="mt-3 text-[13px] text-mute">Retrying is safe. We only import transactions we do not already have.</p>';
    }
    if (it.fix === '1099') {
      var f = CF.tax.form1099(it.year).find(function (x) { return x.accountId === it.accountId; });
      var row = f && f.rows.find(function (r) { return r.id === it.rowId; });
      return subhead('Reported on Form 1099-DA') + (row ? ui.kv([
        ['Broker', esc(f.broker)],
        ['Date sold', CF.date(row.sold)],
        ['Asset', ui.asset(row.asset)],
        ['Quantity', '<span class="num">' + CF.num(row.qty, 8) + '</span>'],
        ['Gross proceeds', '<span class="num">' + CF.money(row.brokerProceeds) + '</span>'],
        ['Cost basis reported', row.brokerBasis == null ? 'Not reported (box ' + row.box + ')' : CF.money(row.brokerBasis)],
        ['Why it is missing', esc(row.reason)]
      ]) : '') + '<div class="mt-4">' + radios('choice', [
        { value: 'ADD', label: 'Add this sale to ' + esc(f ? f.broker : 'the account'), desc: 'Creates the sale using the reported proceeds. Cost basis comes from your existing lots.' },
        { value: 'NOTMINE', label: 'Not mine — keep as reviewed', desc: 'Keep a note for your records. Ask the broker for a corrected 1099-DA if it is wrong.' }
      ], ro) + '</div>';
    }
    return '';
  }

  function buildAction(it, box) {
    var err = function (m) { return { error: m }; };
    var choice = (box.querySelector('input[name="choice"]:checked') || {}).value;
    if (it.fix === 'PRICE') {
      var p = parseFloat(box.querySelector('[name="price"]').value);
      if (!(p > 0)) return err('Enter a price greater than zero.');
      return { numbers: true, msg: 'Price set for ' + it.asset, run: function () { setRes(it.txId, { priceUsd: p }); } };
    }
    if (it.fix === 'CATEGORY') {
      var cat = choice === 'OTHER' ? box.querySelector('[name="otherCat"]').value : choice;
      if (!cat) return err('Choose what this transaction was.');
      return { numbers: true, msg: 'Categorized as ' + (CF.tax.CATEGORIES[cat] || 'transfer'), run: function () {
        if (cat === 'OWN') setRes(it.txId, { category: 'TRANSFER', treatAs: 'OWN_UNTRACKED' });
        else setRes(it.txId, { category: cat });
      } };
    }
    if (it.fix === 'WITHDRAWAL') {
      if (!choice) return err('Choose where it went.');
      return { numbers: true, msg: 'Withdrawal resolved', run: function () {
        if (choice === 'OWN') {
          setRes(it.txId, { treatAs: 'OWN_UNTRACKED' });
          var t0 = CF.txById(it.txId), rem = box.querySelector('[name="remember"]');
          if (t0 && t0.toAddress && rem && rem.checked && !CF.tax.knownAddress(t0.toAddress)) {
            var acc0 = CF.account(t0.accountId);
            CF.db.knownAddresses = CF.db.knownAddresses || [];
            CF.db.knownAddresses.push({ id: 'k' + Date.now(), label: (box.querySelector('[name="kname"]').value || '').trim() || 'My wallet', chain: acc0 && acc0.chain || null, address: t0.toAddress, addedAt: CF.NOW });
          }
        }
        else setRes(it.txId, { category: choice, treatAs: null });
      } };
    }
    if (it.fix === 'BASIS' && it.type === 'UNKNOWN_DEPOSIT' && choice === 'INHERIT') return { numbers: true, msg: 'Recorded as an inheritance', run: function () { setRes(it.txId, { category: 'INHERITANCE' }); } };
    if (it.fix === 'BASIS' && it.type === 'UNKNOWN_DEPOSIT' && choice === 'REWARD') return { numbers: true, msg: 'Recorded as income', run: function () { setRes(it.txId, { category: 'INCOME' }); } };
    if (it.fix === 'BASIS' && it.type === 'UNKNOWN_DEPOSIT') {
      if (!choice) return err('Choose where it came from.');
      var cost = parseFloat(box.querySelector('[name="cost"]').value);
      var acq = box.querySelector('[name="acquired"]').value;
      if (!(cost >= 0) || box.querySelector('[name="cost"]').value === '') return err('Enter the total cost basis in USD.');
      if (!acq) return err('Enter the date you acquired it.');
      if (acq > it.date.slice(0, 10)) return err('The acquisition date cannot be after the deposit.');
      if (choice === 'GIFT') return { numbers: true, msg: 'Recorded as a gift', run: function () { setRes(it.txId, { category: 'GIFT_RECEIVED', donorBasisUsd: cost, donorAcquiredAt: acq + 'T12:00:00Z' }); } };
      return { numbers: true, msg: 'Cost basis recorded', run: function () { setRes(it.txId, { basisUsd: cost, acquiredAt: acq + 'T00:00:00Z' }); } };
    }
    if (it.fix === 'MISSING_BASIS') {
      var mq = parseFloat(box.querySelector('[name="mqty"]').value), mc = parseFloat(box.querySelector('[name="mcost"]').value), md = box.querySelector('[name="mdate"]').value, ma = box.querySelector('[name="macc"]').value;
      if (!(mq > 0)) return err('Enter the quantity you bought.');
      if (!(mc >= 0) || box.querySelector('[name="mcost"]').value === '') return err('Enter the total cost in USD.');
      if (!md) return err('Enter the date you acquired it.');
      if (md > it.date.slice(0, 10)) return err('The purchase must be on or before the sale.');
      return { numbers: true, msg: 'Purchase added', run: function () {
        CF.db.transactions.push({ id: CF.uid('t'), accountId: ma, date: md + 'T12:00:00Z', type: 'BUY', category: 'TRADE', direction: 'IN', asset: it.asset, amount: mq, counterAsset: 'USD', priceUsd: Math.round(mc / mq * 1e6) / 1e6, valueUsd: mc, feeUsd: 0, note: 'Added to fix missing cost basis', status: 'CONFIRMED', hash: null, manual: true });
        CF.db.transactions.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      } };
    }
    if (it.fix === 'GIFT_BASIS') {
      var gc = parseFloat(box.querySelector('[name="gcost"]').value), gd = box.querySelector('[name="gdate"]').value;
      if (!(gc >= 0) || box.querySelector('[name="gcost"]').value === '') return err('Enter the giver\'s total cost.');
      if (!gd) return err('Enter the date the giver acquired it.');
      return { numbers: true, msg: 'Gift basis recorded', run: function () { setRes(it.txId, { donorBasisUsd: gc, donorAcquiredAt: gd + 'T12:00:00Z' }); } };
    }
    if (it.fix === 'LATE_ID') {
      if (!choice) return err('Choose when the lots were identified.');
      return { numbers: true, msg: choice === 'ATTEST' ? 'Lot identification confirmed' : 'Lot choice removed', run: function () {
        CF.db.lotOverrideMeta = CF.db.lotOverrideMeta || {};
        if (choice === 'ATTEST') CF.db.lotOverrideMeta[it.txId] = Object.assign({}, CF.db.lotOverrideMeta[it.txId], { attested: true, attestedAt: new Date().toISOString() });
        else { delete CF.db.lotOverrides[it.txId]; delete CF.db.lotOverrideMeta[it.txId]; }
      } };
    }
    if (it.fix === 'BALANCE') {
      if (!choice) return err('Choose how to resolve the difference.');
      if (choice === 'ADD') return { numbers: false, msg: 'Add the missing transaction', run: function () { var rec = CF.tax.balanceRecon(it.accountId).find(function (b) { return b.asset === it.asset; }); setTimeout(function () { CF.go('/transactions/new?account=' + it.accountId + '&asset=' + encodeURIComponent(it.asset) + '&direction=' + (rec && rec.diff > 0 ? 'IN' : 'OUT') + '&amount=' + Math.abs(rec ? rec.diff : 0).toFixed(8)); }, 50); } };
      return { numbers: true, msg: 'Difference marked as expected', run: function () { setRes('bal:' + it.accountId + ':' + it.asset, { ignored: true }); } };
    }
    if (it.fix === '1099_BASIS') {
      if (choice === 'CHECK') { var f3 = CF.tax.form1099(it.year).find(function (x) { return x.accountId === it.accountId; }); var r3 = f3 && f3.rows.find(function (r) { return r.id === it.rowId; }); return { numbers: false, msg: 'Opening the transaction', run: function () { if (r3 && r3.disposalId) setTimeout(function () { CF.go('/transactions/' + r3.disposalId.split(':')[0]); }, 50); } }; }
      return { numbers: true, msg: 'Kept your records · code added on Form 8949', run: function () { setRes(it.rowId, { resolved: true, keepMine: true }); } };
    }
    if (it.fix === 'BROKER_METHOD') {
      if (!choice) return err('Choose how to handle it.');
      return { numbers: true, msg: choice === 'FIFO' ? 'FIFO from today for ' + CF.account(it.accountId).name : 'Broker instruction recorded', run: function () {
        var today = CF.NOW.slice(0, 10) + 'T00:00:00Z';
        if (choice === 'FIFO') (CF.db.standingOrders || []).forEach(function (o) { if (o.accountId === it.accountId && !o.revokedAt) o.revokedAt = today; });
        else (CF.db.standingOrders || []).forEach(function (o) { if (o.accountId === it.accountId && !o.revokedAt) { o.brokerNotified = true; o.brokerNotifiedAt = CF.NOW; } });
      } };
    }
    if (it.fix === 'BASIS') return err('Connect the source account or add the missing purchase, then this item clears on its own.');
    if (it.fix === 'MATCH') {
      var tx = CF.txById(it.txId);
      var inId = tx && tx.transferMatch;
      return { numbers: true, msg: choice === 'CONFIRM' ? 'Transfer confirmed' : 'Marked as not related', run: function () {
        if (choice === 'CONFIRM') { setRes(it.txId, { matchState: 'MATCHED' }); if (inId) setRes(inId, { matchState: 'MATCHED' }); }
        else { setRes(it.txId, { transferMatch: null, matchState: 'REJECTED' }); if (inId) setRes(inId, { transferMatch: null, matchState: 'REJECTED' }); }
      } };
    }
    if (it.fix === 'SYNC') {
      return { numbers: false, msg: 'Sync started for ' + CF.account(it.accountId).name, run: function () { retrySync(it.accountId); } };
    }
    if (it.fix === '1099') {
      var f = CF.tax.form1099(it.year).find(function (x) { return x.accountId === it.accountId; });
      var row = f && f.rows.find(function (r) { return r.id === it.rowId; });
      if (choice === 'ADD') {
        if (!row) return err('This form row is no longer available.');
        return { numbers: true, msg: 'Sale added to ' + f.broker, run: function () {
          CF.db.transactions.push({ id: CF.uid('t'), accountId: it.accountId, date: row.sold, type: 'SELL', category: 'TRADE', direction: 'OUT', asset: row.asset, amount: row.qty, counterAsset: 'USD', priceUsd: Math.round(row.brokerProceeds / row.qty * 100) / 100, valueUsd: row.brokerProceeds, feeUsd: 0, note: 'Added from ' + f.broker + ' ' + it.year + ' Form 1099-DA', status: 'CONFIRMED', hash: null });
          CF.db.transactions.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
          setRes(it.rowId, { resolved: true, added: true });
          CF.db.activity.unshift({ at: CF.NOW, who: CF.me().firstName + ' ' + CF.me().lastName, what: 'Added a ' + row.asset + ' sale from the ' + f.broker + ' 1099-DA' });
        } };
      }
      return { numbers: false, msg: 'Marked as reviewed', run: function () { setRes(it.rowId, { resolved: true, note: 'Not mine' }); } };
    }
    return err('Nothing to do.');
  }

  function retrySync(accountId) {
    var a = CF.account(accountId);
    a.status = 'SYNCING';
    CF.save();
    setTimeout(function () {
      var acc = CF.account(accountId);
      if (!acc) return;
      acc.status = 'OK'; acc.lastSync = CF.NOW; delete acc.error;
      CF.db.activity.unshift({ at: CF.NOW, who: 'System', what: 'Synced ' + acc.name });
      CF.save();
      CF.toast(acc.name + ' is up to date');
      if (/^\/(review|overview|accounts)/.test(CF.path())) rerenderKeepScroll();
    }, 2000);
  }

  function openItem(it, state) {
    var ro = CF.readOnly();
    var year = CF.year();
    var tx = it.txId ? CF.txById(it.txId) : null;
    var idx = state.list.findIndex(function (x) { return x.id === it.id; });
    if (idx < 0) idx = 0;
    var canResolve = !ro && !(it.fix === 'BASIS' && it.type === 'MISSING_BASIS');
    var hasNext = state.list.length > 1;
    var isLast = idx >= state.list.length - 1;
    var baseLabel = it.fix === 'SYNC' ? 'Retry sync' : 'Save';
    var primaryLabel = hasNext && !isLast ? baseLabel + ' and next' : baseLabel;
    var filedNote = CF.isFiled(year) && it.fix !== 'SYNC' && !ro;
    var footer = '<span class="mr-auto self-center text-[12px] num ' + (filedNote ? 'text-amber-800' : 'text-mute') + '">' + (idx + 1) + ' of ' + state.list.length + (filedNote ? (CF.isLocked(year) ? ' · Filed and locked: saving starts an amendment' : ' · Amendment open: changes are tracked against the filed return') : '') + '</span>' +
      (hasNext ? ui.btn('Skip', { data: 'data-skip' }) : '') +
      ui.btn(primaryLabel, { kind: 'primary', data: 'data-act="' + (hasNext ? 'next' : 'resolve') + '"', disabled: !canResolve });
    var sev = SEVERITY[it.type] || 'info';
    var g = groupOf(it);
    var facts = tx ? txFacts(tx).replace('<dl class="', '<dl data-facts class="') : ui.kv([
      ['Account', ui.accountName(it.accountId)],
      it.date ? ['Date', CF.dateTime(it.date)] : null
    ]);
    var body =
      ui.kv([['Tax impact', '<span class="num font-semibold">' + CF.money(it.impactUsd) + '</span>', true]]) +
      '<div class="mt-1">' + facts + '</div>' +
      '<div class="mt-6" data-fix>' + fixUi(it, ro) + '</div>' +
      '<p data-err class="hidden mt-3 text-[13px] text-red-700"></p>' +
      '<details class="mt-6 border-t border-line pt-3 group"><summary class="cursor-pointer list-none flex items-center justify-between text-[13px] font-medium text-slate-950">Why this matters<svg class="chev w-4 h-4 text-mute transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg></summary><p class="mt-2 text-[13px] text-slate-700 leading-relaxed">' + esc(WHY[it.type] || it.detail) + '</p>' + (it.detail && WHY[it.type] ? '<p class="mt-2 text-[13px] text-mute">' + esc(it.detail) + '</p>' : '') + '</details>';
    if (CF.path() === '/review') CF.setQuery({ item: it.id });
    var d = CF.drawer({
      eyebrow: '<span class="inline-flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full ' + DOT[sev] + '"></span>' + esc(g ? g.label : 'Review') + '</span>',
      title: esc(it.title),
      subtitle: itemMeta(it),
      body: body,
      footer: footer,
      onClose: function () { if (CF.path() === '/review') CF.setQuery({ item: null }); },
      mount: function (box, close) {
        var pr = box.querySelector('[name="price"]');
        if (pr) pr.addEventListener('input', function () { box.querySelector('[data-value]').textContent = CF.money((parseFloat(pr.value) || 0) * it.amount); });
        box.addEventListener('click', function (e) {
          var cp = e.target.closest('[data-copy]');
          if (cp) { CF.copy(cp.getAttribute('data-copy')); return; }
          if (e.target.closest('[data-skip]')) {
            close();
            var nx = state.list[idx + 1] || state.list[0];
            if (nx && nx.id !== it.id) setTimeout(function () { openItem(nx, state); }, 30);
            return;
          }
          var b = e.target.closest('[data-act]');
          if (!b) return;
          if (CF.readOnly()) { CF.toast('You have read-only access to this workspace', 'warn'); return; }
          var act = buildAction(it, box);
          var errEl = box.querySelector('[data-err]');
          if (act.error) { errEl.textContent = act.error; errEl.classList.remove('hidden'); return; }
          var goNext = b.getAttribute('data-act') === 'next';
          if (it.fix !== 'SYNC' && CF.isLocked(year)) { CF.requireOpen([year], function () { b.click(); }); return; }
          var snap = CF.snapshot();
          act.run();
          CF.save();
          CF.toastUndo(act.msg, function () { CF.restore(snap); });
          close();
          rerenderKeepScroll();
          if (goNext) {
            var fresh = itemsFor(year, state.f).list.filter(function (x) { return x.id !== it.id; });
            var nxt = fresh[Math.min(idx, fresh.length - 1)] || fresh[0];
            if (nxt) openItem(nxt, { f: state.f, list: itemsFor(year, state.f).list });
            else CF.toast('Nothing left to review');
          }
        });
      }
    });
    return d;
  }

  function review(params, query) {
    var year = CF.year();
    var f = { type: query.type || '', account: query.account || '', sev: query.sev || '', sort: query.sort === 'date' || query.sort === 'priority' ? query.sort : 'impact' };
    var data = itemsFor(year, f);
    var all = data.all, list = data.list;
    var totalImpact = all.reduce(function (s, i) { return s + i.impactUsd; }, 0);
    var ro = CF.readOnly();
    var priceItems = all.filter(function (i) { return i.type === 'MISSING_PRICE' && i.suggestedPrice != null; });

    if (!all.length) {
      return {
        html: ui.page({ title: 'Review', subtitle: '0 open · tax year ' + year }) +
          ui.empty('Nothing to review for ' + year, 'Every transaction has a price and a category, transfers are matched and accounts are syncing.', ui.btn('Go to reports', { kind: 'primary', href: '#/reports' })),
        mount: function () {}
      };
    }

    var actions = (priceItems.length > 1 ? '<button type="button" data-hmenu class="inline-flex items-center justify-center w-9 h-9 rounded border border-line bg-white text-slate-700 hover:border-slate-400 hover:text-slate-950" title="More actions" aria-label="More actions">' + DOTS + '</button>' : '') +
      ui.btn('Start review', { kind: 'primary', data: 'data-start', disabled: ro || !list.length });

    var chipDefs = [
      { key: 'account', label: 'Account', options: CF.db.accounts.map(function (a) { return [a.id, a.name, all.filter(function (i) { return i.accountId === a.id; }).length]; }).filter(function (o) { return o[2] > 0; }) },
      { key: 'sev', label: 'Severity', options: ['bad', 'warn', 'info'].map(function (s) { return [s, SEV_LABEL[s], all.filter(function (i) { return (SEVERITY[i.type] || 'info') === s; }).length]; }).filter(function (o) { return o[2] > 0; }) }
    ];
    function chipValue(c) {
      var sel = csv(f[c.key]);
      if (!sel.length) return 'All';
      var names = c.options.filter(function (o) { return sel.indexOf(o[0]) >= 0; }).map(function (o) { return o[1]; });
      return names.length > 2 ? names.slice(0, 2).join(', ') + ' +' + (names.length - 2) : names.join(', ');
    }
    var anyFilter = !!(f.account || f.sev);
    var curType = csv(f.type).length === 1 ? csv(f.type)[0] : '';
    var keep = ['account', 'sev', 'sort'].filter(function (k) { return f[k] && !(k === 'sort' && f.sort === 'impact'); }).map(function (k) { return k + '=' + encodeURIComponent(f[k]); });
    var tabItems = [{ key: '', label: 'All', count: all.length }].concat(GROUPS.map(function (g) {
      return { key: g.key, label: g.label, count: all.filter(function (i) { return g.types.indexOf(i.type) >= 0; }).length };
    }).filter(function (t) { return t.count; })).map(function (t) {
      var qs = (t.key ? ['type=' + t.key] : []).concat(keep).join('&');
      t.href = '#/review' + (qs ? '?' + qs : '');
      return t;
    });
    Object.keys(rsel).forEach(function (id) { if (!list.some(function (x) { return x.id === id; })) delete rsel[id]; });
    var selItems = list.filter(function (x) { return rsel[x.id]; });
    var selPrices = selItems.filter(function (i) { return i.type === 'MISSING_PRICE' && i.suggestedPrice != null; });
    var filterBar = '<div class="flex flex-wrap items-center gap-2 mb-3">' + chipDefs.map(function (c) {
      var on = !!f[c.key];
      return '<button type="button" data-rchip="' + c.key + '" class="inline-flex items-center gap-1.5 h-9 px-3 rounded border text-[13px] whitespace-nowrap ' + (on ? 'border-slate-400 bg-white' : 'border-line bg-white hover:border-slate-400') + '"><span class="text-mute">' + c.label + '</span><span class="font-medium text-slate-950">' + esc(chipValue(c)) + '</span>' + CF.icon('chevron', 'w-3.5 h-3.5 text-mute') + '</button>';
    }).join('') + (anyFilter ? '<button type="button" data-rclear class="h-9 px-2 text-[13px] font-medium text-mute hover:text-slate-950">Clear</button>' : '') +
      '<span class="ml-auto text-[13px] text-mute">Sorted by ' + (f.sort === 'date' ? 'date' : f.sort === 'priority' ? 'priority' : 'tax impact') + '</span></div>';
    var X = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="2" d="M6 6l12 12M18 6L6 18"/></svg>';
    var dis = ro ? ' disabled style="opacity:.4"' : '';
    var bulkBar = selItems.length ? '<div class="flex flex-wrap items-center gap-1 mb-3 bg-slate-950 text-white rounded px-3 min-h-9 py-1 text-[13px]"><span class="font-medium px-1 num">' + selItems.length + ' selected</span><span class="w-px h-4 bg-white/20 mx-2"></span>' +
      '<button type="button" data-rbulk-resolve class="px-2.5 py-1 rounded hover:bg-white/10"' + dis + '>Resolve selected</button>' +
      (selPrices.length ? '<button type="button" data-rbulk-prices class="px-2.5 py-1 rounded hover:bg-white/10"' + dis + '>Apply suggested prices (' + selPrices.length + ')</button>' : '') +
      '<button type="button" data-rbulk-export class="px-2.5 py-1 rounded hover:bg-white/10">Export</button>' +
      '<span class="flex-1"></span><button type="button" data-rbulk-clear class="w-7 h-7 inline-flex items-center justify-center rounded hover:bg-white/10" aria-label="Clear selection">' + X + '</button></div>' : '';

    var html = ui.page({
      title: 'Review',
      subtitle: all.length + ' open · ' + CF.money(totalImpact, { whole: true }) + ' affected',
      actions: actions,
      tabs: ui.tabs(tabItems, curType)
    }) + filterBar + bulkBar + queueTable(list, { sort: f.sort });

    return {
      html: html,
      mount: function (app) {
        var state = { f: f, list: list };
        function setF(patch) { CF.setQuery(patch); CF.render(); }
        var st = app.querySelector('[data-start]');
        if (st) st.addEventListener('click', function () { if (list[0]) openItem(list[0], state); });
        if (query.start === '1' && list[0]) { CF.setQuery({ start: null }); setTimeout(function () { openItem(list[0], state); }, 30); }
        app.querySelectorAll('[data-item]').forEach(function (row) {
          row.addEventListener('click', function (e) {
            if (e.target.closest('input,button')) return;
            var it = list.find(function (x) { return x.id === row.getAttribute('data-item'); });
            if (it) openItem(it, state);
          });
        });
        app.querySelectorAll('[data-sort]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var k = b.getAttribute('data-sort'); setF({ sort: k === 'impact' ? null : k }); }); });
        var rc = app.querySelector('[data-rclear]'); if (rc) rc.addEventListener('click', function () { setF({ account: null, sev: null }); });
        app.querySelectorAll('[data-rsel]').forEach(function (c) { c.addEventListener('change', function () { var id = c.getAttribute('data-rsel'); if (c.checked) rsel[id] = 1; else delete rsel[id]; rerenderKeepScroll(); }); });
        var rsa = app.querySelector('[data-rselall]'); if (rsa) rsa.addEventListener('change', function () { list.forEach(function (x) { if (rsa.checked) rsel[x.id] = 1; else delete rsel[x.id]; }); rerenderKeepScroll(); });
        var rbc = app.querySelector('[data-rbulk-clear]'); if (rbc) rbc.addEventListener('click', function () { rsel = {}; rerenderKeepScroll(); });
        var rbr = app.querySelector('[data-rbulk-resolve]'); if (rbr) rbr.addEventListener('click', function () { if (CF.readOnly()) return; openItem(selItems[0], { f: f, list: selItems }); });
        var rbp = app.querySelector('[data-rbulk-prices]'); if (rbp) rbp.addEventListener('click', function () {
          if (CF.readOnly()) return;
          var snap = CF.snapshot();
          selPrices.forEach(function (i) { setRes(i.txId, { priceUsd: i.suggestedPrice }); delete rsel[i.id]; });
          CF.save(); rerenderKeepScroll();
          CF.toastUndo('Prices applied to ' + selPrices.length + (selPrices.length === 1 ? ' transaction' : ' transactions'), function () { CF.restore(snap); });
        });
        var rbe = app.querySelector('[data-rbulk-export]'); if (rbe) rbe.addEventListener('click', function () {
          var lines = [['Priority', 'Issue', 'Account', 'Asset', 'Amount', 'Date', 'Tax impact USD']].concat(selItems.map(function (i) { return [SEV_LABEL[SEVERITY[i.type] || 'info'], i.title, (CF.account(i.accountId) || {}).name || '', i.asset || '', i.amount == null ? '' : i.amount, i.date ? i.date.slice(0, 10) : '', i.impactUsd]; }));
          var text = lines.map(function (l) { return l.map(function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n');
          var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = 'review-items-' + year + '.csv'; a.click();
          CF.toast('Exported ' + selItems.length + (selItems.length === 1 ? ' item' : ' items'));
        });
        app.querySelectorAll('[data-rmenu]').forEach(function (b) {
          b.addEventListener('click', function (e) {
            e.stopPropagation();
            var it = list.find(function (x) { return x.id === b.getAttribute('data-rmenu'); });
            if (!it) return;
            var items = [{ label: 'Resolve', disabled: ro, onClick: function () { openItem(it, state); } }];
            if (it.type === 'MISSING_PRICE' && it.suggestedPrice != null) items.push({ label: 'Apply suggested price (' + CF.money(it.suggestedPrice) + ')', disabled: ro, onClick: CF.guard(function () { CF.withUndo('Price set for ' + it.asset, function () { setRes(it.txId, { priceUsd: it.suggestedPrice }); }); }) });
            if (it.txId) items.push({ label: 'View transaction', onClick: function () { CF.go('/transactions/' + it.txId); } });
            if (it.accountId) items.push({ label: 'View account', onClick: function () { CF.go('/accounts/' + it.accountId); } });
            CF.menu(b, items);
          });
        });
        app.querySelectorAll('[data-rchip]').forEach(function (b) {
          b.addEventListener('click', function () {
            var c = chipDefs.find(function (x) { return x.key === b.getAttribute('data-rchip'); });
            var sel = csv(f[c.key]);
            var html = '<div class="px-3 pt-3 pb-2 text-[12px] font-semibold uppercase tracking-wider text-mute">' + c.label + '</div><div class="max-h-[260px] overflow-y-auto px-1.5 pb-1.5">' +
              c.options.map(function (o) { return '<label class="flex items-center gap-2.5 px-1.5 py-1.5 rounded hover:bg-wash cursor-pointer"><input type="checkbox" value="' + esc(o[0]) + '" class="accent-slate-900"' + (sel.indexOf(o[0]) >= 0 ? ' checked' : '') + '><span class="flex-1 text-slate-950">' + esc(o[1]) + '</span><span class="text-[12px] text-mute num">' + o[2] + '</span></label>'; }).join('') +
              '</div><div class="flex items-center justify-between gap-2 px-3 py-2.5 border-t border-line bg-wash"><button type="button" data-pclear class="text-[13px] font-medium text-mute hover:text-slate-950">Clear</button>' + ui.btn('Apply', { kind: 'primary', size: 'sm', data: 'data-papply' }) + '</div>';
            popover(b, html, function (el, close) {
              el.querySelector('[data-papply]').addEventListener('click', function () {
                var v = Array.prototype.map.call(el.querySelectorAll('input:checked'), function (i) { return i.value; }).join(',');
                close(); var p = {}; p[c.key] = v || null; setF(p);
              });
              el.querySelector('[data-pclear]').addEventListener('click', function () { close(); var p = {}; p[c.key] = null; setF(p); });
            });
          });
        });
        var hm = app.querySelector('[data-hmenu]');
        if (hm) hm.addEventListener('click', function () {
          CF.menu(hm, [{ label: 'Apply suggested prices to all ' + priceItems.length, disabled: ro, onClick: function () {
            if (CF.readOnly()) { CF.toast('You have read-only access to this workspace', 'warn'); return; }
            var snap = CF.snapshot();
            priceItems.forEach(function (i) { setRes(i.txId, { priceUsd: i.suggestedPrice }); });
            CF.save();
            rerenderKeepScroll();
            CF.toastUndo('Prices applied to ' + priceItems.length + ' transactions', function () { CF.restore(snap); });
          } }]);
        });
        if (query.item) {
          var target = all.find(function (x) { return x.id === query.item; });
          if (target) {
            var inList = list.some(function (x) { return x.id === target.id; });
            openItem(target, inList ? state : { f: {}, list: all });
          } else CF.setQuery({ item: null });
        }
      }
    };
  }

  function nextAction(rd, filing, year) {
    if (filing) return ['Open reports', '#/reports'];
    var next = rd.steps.find(function (s) { return !s.done; });
    if (!next) return ['Download forms', '#/reports'];
    if (next.key === 'accounts') {
      var broken = CF.db.accounts.filter(function (a) { return a.status === 'ERROR'; });
      return broken.length ? ['Reconnect ' + broken[0].name, '#/review?item=' + encodeURIComponent('SYNC:' + broken[0].id)] : ['View accounts', '#/accounts'];
    }
    if (next.key === 'review') return ['Start review', '#/review?start=1'];
    if (next.key === 'elections') return ['Review lot identification', '#/settings/tax-profile'];
    return ['Download forms', '#/reports'];
  }

  function stepper(rd, filing) {
    var hrefs = { accounts: '#/accounts', review: '#/review', elections: '#/settings/tax-profile', file: '#/reports' };
    var labels = { accounts: 'Connect accounts', review: 'Resolve review items', elections: 'Review lot identification', file: filing ? 'Filed' : 'Download forms and file' };
    var next = filing ? null : rd.steps.find(function (s) { return !s.done; });
    var broken = CF.db.accounts.filter(function (a) { return a.status === 'ERROR'; }).length;
    var syncing = CF.db.accounts.filter(function (a) { return a.status === 'SYNCING'; }).length;
    var open = CF.tax.review(CF.year()).length;
    var el = CF.db.elections[CF.year()] || {};
    function status(s) {
      if (s.key === 'accounts') return s.done ? 'All ' + CF.db.accounts.length + ' accounts up to date' : broken ? broken + (broken === 1 ? ' account is' : ' accounts are') + ' failing to sync' : syncing + ' still syncing';
      if (s.key === 'review') return s.done ? 'No open items' : open + ' open ' + (open === 1 ? 'item' : 'items');
      if (s.key === 'elections') return s.done ? 'Reviewed' : 'Not reviewed yet';
      return filing ? 'Marked as filed ' + CF.date(filing.filedAt) : 'Form 8949, Schedule D, CPA package';
    }
    var done = rd.steps.filter(function (s) { return s.done; }).length;
    return '<section class="mb-8 bg-white border border-line rounded">' +
      '<div class="flex items-center justify-between gap-3 px-4 py-3 border-b border-line"><h2 class="text-[14px] font-semibold text-slate-950">Filing progress</h2><span class="text-[13px] text-mute num">' + done + ' of ' + rd.steps.length + ' complete</span></div>' +
      '<ol class="grid sm:grid-cols-2 lg:grid-cols-4">' + rd.steps.map(function (s, i) {
        var st = s.done ? 'done' : (next && s.key === next.key ? 'next' : 'pending');
        var bar = st === 'done' ? 'bg-slate-950' : st === 'next' ? 'bg-em' : 'bg-slate-200';
        var tag = st === 'done' ? '<span class="text-[12px] font-medium text-slate-600">Complete</span>' : st === 'next' ? '<span class="text-[12px] font-semibold text-em-dark">Up next</span>' : '<span class="text-[12px] text-mute">Not started</span>';
        return '<li class="' + (i ? 'border-t sm:border-t-0 ' + (i % 2 ? 'sm:border-l ' : 'sm:border-t lg:border-t-0 ') + 'lg:border-l ' : '') + 'border-line"><a href="' + hrefs[s.key] + '" class="block h-full px-4 py-4 hover:bg-wash">' +
          '<span class="block h-1 rounded-full ' + bar + '"></span>' +
          '<span class="mt-3 flex items-center justify-between gap-2"><span class="text-[12px] text-mute num">Step ' + (i + 1) + '</span>' + tag + '</span>' +
          '<span class="mt-1 block text-[14px] font-semibold ' + (st === 'pending' ? 'text-slate-700' : 'text-slate-950') + '">' + labels[s.key] + '</span>' +
          '<span class="mt-0.5 block text-[13px] ' + (st === 'next' ? 'text-slate-950' : 'text-mute') + '">' + esc(status(s)) + '</span></a></li>';
      }).join('') + '</ol></section>';
  }

  function overview() {
    var year = CF.year();
    var ws = CF.workspace();
    var prof = CF.db.taxProfile;
    var filing = CF.db.filings[year];

    if (!CF.db.accounts.length) {
      return { html: ui.page({ title: 'Tax year ' + year, subtitle: esc(ws.name) + ' · no accounts connected', actions: ui.btn('Add an account', { kind: 'primary', href: '#/accounts/add' }) }) +
        ui.empty('Connect your first account', 'Add an exchange by read-only API key, a wallet by public address, or upload a CSV export.', ui.btn('See supported platforms', { href: '#/integrations' })), mount: function () {} };
    }

    var rd = CF.tax.readiness(year);
    var t = CF.tax.compute(year).totals;
    var c = CF.tax.compute(year);
    var estB = CF.tax.estimate(t, year);
    var est = estB.federal;
    var drift = filing ? CF.tax.drift(year) : null;
    var items = CF.tax.review(year);
    var affected = items.reduce(function (s, i) { return s + i.impactUsd; }, 0);

    var statusTag = filing ? (drift && drift.changed ? '<a href="#/reports/filing" title="Compare filed and current figures">' + ui.tag('Filed · changed since filing', 'warn') + '</a>' : ui.tag('Filed ' + CF.date(filing.filedAt), 'neutral')) : ui.tag('In progress', 'info');
    var meta = esc(ws.name) + ' · US federal' + (prof.state ? ' · ' + esc(prof.state) : '') + ' · ' + esc(CF.filingLabel(prof.filingStatus));
    var act = nextAction(rd, filing, year);

    var kpis = ui.figures([
      { label: 'Net capital gain', value: CF.money(t.net), tone: t.net > 0 ? 'gain' : t.net < 0 ? 'loss' : null, sub: 'Short-term ' + CF.money(t.st, { whole: true }) + ' · Long-term ' + CF.money(t.lt, { whole: true }) },
      { label: CF.explain('income', 'Ordinary income'), value: CF.money(t.income), sub: c.income.length + ' reward and income events' },
      { label: 'Estimated federal tax' + (rd.estimate && !filing ? ' <span class="align-middle">' + ui.tag('Estimate', 'warn') + '</span>' : ''), value: '<span title="' + esc(estB.marginalNote) + '. ' + (estB.otherIncomeKnown ? 'Assumes ' + CF.money(estB.otherIncome, { whole: true }) + ' of other income' : 'Other income not entered, so brackets assume none') + ', the standard deduction and ' + (estB.otherCapEntered ? 'the other capital gains you entered' : 'no non-crypto capital gains') + '.">' + CF.money(est) + '</span>', sub: (estB.niit ? 'Incl. ' + CF.money(estB.niit, { whole: true }) + ' NIIT · ' : '') + (estB.state ? CF.esc(prof.state || 'State') + ' ' + CF.money(estB.state, { whole: true }) + ' more' : 'No state income tax') },
      { label: 'Open review items', value: CF.int(items.length), sub: items.length ? CF.money(affected, { whole: true }) + ' affected' : 'Nothing to review' }
    ]);

    var top = items.slice(0, 5);
    var attention = block('Needs attention', items.length > top.length ? 'Top ' + top.length + ' of ' + items.length + ' by tax impact' : '', items.length ? ui.btn('Open review queue', { size: 'sm', href: '#/review' }) : '',
      top.length ? flush(reviewTable(top, { compact: true })) : '<p class="px-4 py-6 text-[14px] text-mute">Nothing needs attention for ' + year + '.</p>');

    var CONN = { API: 'Read-only API', ADDRESS: 'Public address', CSV: 'CSV import' };
    var accVal = {}; CF.tax.holdingsNow().forEach(function (h) { accVal[h.accountId] = (accVal[h.accountId] || 0) + h.value; });
    var accTable = block('Accounts', CF.db.accounts.length + ' connected', ui.btn('Manage accounts', { size: 'sm', href: '#/accounts' }), flush(ui.table({
      minW: '560px',
      columns: [
        { label: 'Account', render: function (a) { return '<span class="block font-medium text-slate-950 whitespace-nowrap">' + esc(a.name) + '</span><span class="block text-[12px] text-mute whitespace-nowrap">' + (a.kind === 'EXCHANGE' ? 'Exchange' : 'Wallet') + ' · ' + (CONN[a.method] || '') + (CF.accBadge ? CF.accBadge(a) : '') + '</span>'; } },
        { label: 'Status', render: function (a) { return '<span class="block whitespace-nowrap">' + (a.status === 'ERROR' ? ui.status('Sync failing', 'bad') : a.status === 'SYNCING' ? ui.status('Syncing', 'info') : ui.status('Up to date', 'good')) + '</span><span class="block text-[12px] text-mute whitespace-nowrap">Synced ' + CF.ago(a.lastSync) + '</span>'; } },
        { label: 'Transactions', align: 'right', render: function (a) { return '<span class="text-slate-700">' + CF.int(CF.db.transactions.filter(function (x) { return x.accountId === a.id; }).length) + '</span>'; } },
        { label: 'Value', align: 'right', render: function (a) { return '<span class="font-medium text-slate-950 whitespace-nowrap">' + (CF.dmoney ? CF.dmoney(accVal[a.id] || 0, CF.NOW, { whole: true }) : CF.money(accVal[a.id] || 0, { whole: true })) + '</span>'; } }
      ],
      rows: CF.db.accounts,
      rowAttrs: function (a) { return 'data-acc="' + a.id + '"'; }
    })));

    var nowMs = Date.parse(CF.NOW);
    var dates = [];
    if (filing) {
      dates.push({ d: filing.filedAt, label: 'Return filed' });
      dates.push({ d: CF.statuteDate(year), label: 'Amendment window closes (3 years from the due date or filing, whichever is later)' });
    } else {
      dates.push({ d: year + '-12-31T23:59:00Z', label: 'Last day to realize ' + year + ' gains' });
      dates.push({ d: (year + 1) + '-02-16T12:00:00Z', label: 'Brokers send Form 1099-DA' });
      dates.push({ d: (year + 1) + '-04-15T12:00:00Z', label: 'Federal filing deadline' });
    }
    var datesHtml = block('Key dates', 'Tax year ' + year, '', '<ul class="divide-y divide-line">' + dates.slice(0, 3).map(function (x) {
      var days = Math.ceil((Date.parse(x.d) - nowMs) / 86400000);
      var dt = new Date(x.d);
      var mon = dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }), day = dt.getUTCDate(), yr = dt.getUTCFullYear();
      return '<li class="flex items-center gap-3 px-4 py-3"><span class="w-11 shrink-0 text-center border border-line rounded py-1"><span class="block text-[10px] font-semibold uppercase tracking-wider text-mute leading-none">' + mon + '</span><span class="block text-[15px] font-semibold text-slate-950 leading-tight num">' + day + '</span></span>' +
        '<span class="flex-1 min-w-0"><span class="block text-[13px] font-medium text-slate-950">' + esc(x.label) + '</span><span class="block text-[12px] text-mute num">' + CF.date(x.d) + '</span></span>' +
        '<span class="shrink-0 text-right text-[12px] num ' + (days > 0 && days <= 45 ? 'text-slate-950 font-medium' : 'text-mute') + '">' + (days > 0 ? 'in ' + days + (days === 1 ? ' day' : ' days') : days === 0 ? 'Today' : 'Passed') + '</span></li>';
    }).join('') + '</ul>');

    var allActs = (CF.activityList ? CF.activityList() : CF.db.activity).slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var acts = allActs.slice(0, 5);
    var activityHtml = block('Recent activity', '', allActs.length ? ui.btn('View all', { size: 'sm', href: '#/activity' }) : '',
      '<ul class="divide-y divide-line">' + (acts.length ? acts.map(activityRow).join('') : '<li class="px-4 py-3 text-[13px] text-mute">No activity yet.</li>') + '</ul>');

    var html = ui.page({
      title: 'Tax year ' + year + ' <span class="align-middle ml-1.5 inline-block -translate-y-0.5">' + statusTag + '</span>',
      subtitle: meta,
      actions: ui.btn(act[0], { kind: 'primary', href: act[1] })
    }) +
      (CF.overviewNotices ? CF.overviewNotices(year) : '') + kpis + (CF.calcStamp ? CF.calcStamp() : '') +
      '<div class="mt-8">' + stepper(rd, filing) + '</div>' +
      '<div class="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-8 items-start">' +
      '<div class="space-y-8 min-w-0">' + attention + accTable + '</div>' +
      '<div class="space-y-8">' + (CF.requestsBlock ? CF.requestsBlock() : '') + (CF.tipsBlock ? CF.tipsBlock(year) : '') + datesHtml + activityHtml + '</div>' +
      '</div>';

    return {
      html: html,
      mount: function (app) {
        if (CF.overviewNoticesMount) CF.overviewNoticesMount(app, year);
        var state = { f: {}, list: items };
        app.querySelectorAll('[data-item]').forEach(function (row) {
          row.addEventListener('click', function () {
            var it = items.find(function (x) { return x.id === row.getAttribute('data-item'); });
            if (it) openItem(it, state);
          });
        });
        app.querySelectorAll('[data-acc]').forEach(function (row) { row.addEventListener('click', function () { CF.go('/accounts/' + row.getAttribute('data-acc')); }); });
        var al = app.querySelector('[data-actlog]');
        if (al) al.addEventListener('click', function () {
          var groups = [];
          allActs.forEach(function (a) { var k = CF.date(a.at); var g = groups[groups.length - 1]; if (!g || g.k !== k) groups.push(g = { k: k, rows: [] }); g.rows.push(a); });
          CF.drawer({
            eyebrow: esc(ws.name), title: 'Activity log', subtitle: allActs.length + ' events',
            body: groups.map(function (g) { return '<p class="text-[12px] font-semibold text-mute uppercase tracking-wider mt-4 first:mt-0 mb-1">' + g.k + '</p><ul class="divide-y divide-line border-y border-line -mx-6">' + g.rows.map(activityRow).join('') + '</ul>'; }).join(''),
            footer: ui.btn('Close', { data: 'data-close' })
          });
        });
      }
    };
  }

  CF.route('/overview', function () { return overview(); }, { layout: 'app', auth: true, group: 'Workspace', title: 'Overview' });

  CF.route('/review', review, { layout: 'app', auth: true, group: 'Workspace', title: 'Review' });
})();
