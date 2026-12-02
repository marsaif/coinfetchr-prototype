(function () {
  var T = CF.tax = {};
  var DAY = 86400000;
  var INCOME = { STAKING_REWARD: 'Staking reward', AIRDROP: 'Airdrop', INCOME: 'Interest / other income', MINING_REWARD: 'Mining reward', HARD_FORK: 'Hard fork' };
  T.INCOME = INCOME;
  T.CATEGORIES = {
    TRADE: 'Trade', TRANSFER: 'Transfer', BRIDGE: 'Bridge between my wallets', WRAP: 'Wrap / unwrap',
    STAKING_REWARD: 'Staking reward', AIRDROP: 'Airdrop', INCOME: 'Interest / other income', MINING_REWARD: 'Mining reward', HARD_FORK: 'Hard fork',
    GIFT_RECEIVED: 'Gift received', INHERITANCE: 'Inheritance', REBATE: 'Rebate / cashback',
    LP_DEPOSIT: 'Liquidity pool deposit', LP_WITHDRAW: 'Liquidity pool withdrawal', LEND: 'Lend / deposit to protocol', LEND_RETURN: 'Return from protocol',
    LOAN_RECEIVED: 'Loan received', LOAN_REPAID: 'Loan repaid', LIQUIDATION: 'Liquidation', DERIVATIVE_PNL: 'Futures / margin P&L',
    EXPENSE: 'Spend (payment)', FEE: 'Network fee', GIFT: 'Gift sent', DONATION: 'Donation', THEFT: 'Theft or scam', WORTHLESS: 'Abandoned or worthless (no current deduction)', LOST: 'Lost access (no deduction)', UNKNOWN: 'Uncategorized'
  };
  T.CATEGORY_GROUPS = [
    ['Trading', ['TRADE', 'LP_DEPOSIT', 'LP_WITHDRAW', 'LIQUIDATION', 'DERIVATIVE_PNL']],
    ['Moving between my wallets', ['TRANSFER', 'BRIDGE', 'WRAP', 'LEND', 'LEND_RETURN']],
    ['Income', ['STAKING_REWARD', 'AIRDROP', 'INCOME', 'MINING_REWARD', 'HARD_FORK']],
    ['Received without income', ['GIFT_RECEIVED', 'INHERITANCE', 'REBATE', 'LOAN_RECEIVED']],
    ['Leaving my wallets', ['EXPENSE', 'FEE', 'GIFT', 'DONATION', 'LOAN_REPAID']],
    ['Losses', ['THEFT', 'WORTHLESS', 'LOST']],
    ['Other', ['UNKNOWN']]
  ];
  T.CAT_DIRECTION = { LP_WITHDRAW: 'IN', LEND_RETURN: 'IN', GIFT_RECEIVED: 'IN', INHERITANCE: 'IN', REBATE: 'IN', LOAN_RECEIVED: 'IN', HARD_FORK: 'IN', STAKING_REWARD: 'IN', AIRDROP: 'IN', INCOME: 'IN', MINING_REWARD: 'IN', LP_DEPOSIT: 'OUT', LEND: 'OUT', LOAN_REPAID: 'OUT', LIQUIDATION: 'OUT', EXPENSE: 'OUT', FEE: 'OUT', GIFT: 'OUT', DONATION: 'OUT', THEFT: 'OUT', WORTHLESS: 'OUT', LOST: 'OUT' };
  T.BOXES = {
    G: 'Short-term · 1099-DA, basis reported', H: 'Short-term · 1099-DA, basis not reported', I: 'Short-term · no 1099-DA',
    J: 'Long-term · 1099-DA, basis reported', K: 'Long-term · 1099-DA, basis not reported', L: 'Long-term · no 1099-DA',
    C: 'Short-term · no Form 1099', F: 'Long-term · no Form 1099'
  };
  T.ADJ_CODES = { E: 'Selling expenses not reflected in proceeds', B: 'Basis on the 1099-DA is incorrect', T: 'Short/long-term on the 1099-DA is incorrect', O: 'Other adjustment' };
  T.FOREIGN = { BINANCE: 'Binance (Cayman Islands)', KUCOIN: 'KuCoin (Seychelles)', BYBIT: 'Bybit (UAE)' };
  function r2(v) { return Math.round(v * 100) / 100; }
  function yearOf(iso) { return Number(iso.slice(0, 4)); }
  T.r2 = r2;
  T.filingStatus = function (v) { v = v || (CF.db.taxProfile || {}).filingStatus; return { MFJ: 'MARRIED_JOINT', MFS: 'MARRIED_SEPARATE', HOH: 'HEAD_OF_HOUSEHOLD' }[v] || v || 'SINGLE'; };
  T.price = function (asset, iso) { return window.CF_PRICE(asset, iso || '2026-11-23T10:00:00Z'); };

  T.rules = function () { return CF.db.rules || []; };
  function ruleFor(t) {
    var rs = T.rules();
    for (var i = 0; i < rs.length; i++) {
      var m = rs[i].match || {};
      if (rs[i].off) continue;
      if (m.accountId && m.accountId !== t.accountId) continue;
      if (m.asset && m.asset !== t.asset) continue;
      if (m.direction && m.direction !== t.direction) continue;
      if (m.type && m.type !== t.type) continue;
      if (m.noteContains && (t.note || '').toLowerCase().indexOf(m.noteContains.toLowerCase()) < 0) continue;
      if (m.counterparty && ((t.toAddress || t.fromAddress || '').toLowerCase() !== m.counterparty.toLowerCase())) continue;
      return rs[i];
    }
    return null;
  }
  T.ruleFor = ruleFor;
  T.tx = function (t) {
    var r = CF.db.resolutions[t.id];
    var rule = (!r || !r.category) && (t.category === 'UNKNOWN' || (CF.db.rules || []).length) ? ruleFor(t) : null;
    if (!r && !rule) return t;
    var o = {}; for (var k in t) o[k] = t[k];
    if (rule && (!r || !r.category)) { o.category = rule.set.category; o.ruleId = rule.id; if (rule.set.isSpam) o.isSpam = true; }
    if (r) { for (var j in r) o[j] = r[j]; if (r.priceUsd != null) o.valueUsd = r2(r.priceUsd * o.amount); }
    return o;
  };
  T.knownAddress = function (addr) { if (!addr) return null; var a = addr.toLowerCase(); return (CF.db.knownAddresses || []).find(function (k) { return k.address.toLowerCase() === a; }) || null; };
  function sortByDate(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }
  T.effective = function () { var ex = {}; (CF.db.accounts || []).forEach(function (a) { if (a.taxExcluded) ex[a.id] = 1; }); return CF.db.transactions.map(T.tx).filter(function (t) { return !t.isSpam && !t.mergedInto && !ex[t.accountId]; }).sort(sortByDate); };
  T.effectiveAll = function () { return CF.db.transactions.map(T.tx).sort(sortByDate); };

  var ymdCache = {};
  T.timeZone = function () { return (CF.db.prefs && CF.db.prefs.timeZone) || 'America/Los_Angeles'; };
  T.localDate = function (iso) {
    var tz = T.timeZone(), key = tz + iso;
    if (ymdCache[key]) return ymdCache[key];
    var s;
    try { s = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso)); } catch (e) { s = iso.slice(0, 10); }
    return (ymdCache[key] = s);
  };
  T.isLongTerm = function (acquiredIso, soldIso) {
    var a = T.localDate(acquiredIso), s = T.localDate(soldIso);
    var y = Number(a.slice(0, 4)) + 1, md = a.slice(5);
    if (md === '02-29') md = '02-28';
    return s > (y + '-' + md);
  };
  T.daysToLong = function (acquiredIso, nowIso) {
    var a = T.localDate(acquiredIso);
    var y = Number(a.slice(0, 4)) + 1, md = a.slice(5); if (md === '02-29') md = '02-28';
    var anniv = Date.parse(y + '-' + md + 'T12:00:00Z') + DAY;
    return Math.max(0, Math.ceil((anniv - Date.parse(T.localDate(nowIso) + 'T12:00:00Z')) / DAY));
  };

  function takeLots(pool, qty, method, overrides) {
    var taken = [], need = qty;
    var order = pool.slice();
    if (overrides) {
      overrides.forEach(function (ov) {
        var lot = pool.find(function (l) { return l.id === ov.lotId; });
        if (!lot || need <= 1e-12) return;
        var q = Math.min(ov.qty, lot.qty, need);
        taken.push({ lot: lot, qty: q }); lot.qty -= q; need -= q;
      });
    }
    if (method === 'HIFO') order.sort(function (a, b) { return b.unit - a.unit; });
    else if (method === 'LIFO') order.reverse();
    for (var i = 0; i < order.length && need > 1e-12; i++) {
      var l = order[i]; if (l.qty <= 1e-12) continue;
      var q2 = Math.min(l.qty, need);
      taken.push({ lot: l, qty: q2 }); l.qty -= q2; need -= q2;
    }
    for (var k = pool.length - 1; k >= 0; k--) if (pool[k].qty <= 1e-12) pool.splice(k, 1);
    return { taken: taken, missing: need > 1e-9 ? need : 0 };
  }
  T.takeLots = takeLots;

  T.ORDER_LABELS = { FIFO: 'First in, first out (FIFO)', HIFO: 'Specific ID · highest cost first', LIFO: 'Specific ID · most recent lots first' };
  T.orderLabel = function (m) { return T.ORDER_LABELS[m] || T.ORDER_LABELS.FIFO; };
  T.standingOrders = function () { return CF.db.standingOrders || []; };
  T.orderFor = function (accountId, when) {
    var ts = Date.parse(when), best = null;
    T.standingOrders().forEach(function (o) {
      if (o.revokedAt && Date.parse(o.revokedAt) <= ts) return;
      if (o.accountId && o.accountId !== accountId) return;
      if (Date.parse(o.effectiveFrom) > ts) return;
      if (!best || o.effectiveFrom > best.effectiveFrom || (o.effectiveFrom === best.effectiveFrom && o.accountId && !best.accountId)) best = o;
    });
    return best;
  };
  T.methodFor = function (accountId, when) {
    if (typeof when === 'number') when = when + '-12-31T23:59:59Z';
    var o = T.orderFor(accountId, when || CF.NOW);
    return o ? o.method : 'FIFO';
  };
  T.orderSummary = function (year) {
    var end = year ? year + '-12-31T23:59:59Z' : CF.NOW, start = year ? year + '-01-01T00:00:00Z' : null;
    var active = T.standingOrders().filter(function (o) { return o.effectiveFrom <= end && (!o.revokedAt || !start || o.revokedAt > start); });
    if (!active.length) return 'FIFO for every account · no standing orders';
    return active.map(function (o) { var a = o.accountId ? CF.account(o.accountId) : null; return (a ? a.name : 'All accounts') + ': ' + T.orderLabel(o.method).replace('Specific ID · ', '') + ' from ' + CF.date(o.effectiveFrom); }).join(' · ') + ' · FIFO otherwise';
  };
  T.universalBefore2025 = function () { return ((CF.db.elections[2024] || {}).scope || 'UNIVERSAL') === 'UNIVERSAL'; };
  T.specificIdValid = function (txId) {
    var ov = CF.db.lotOverrides[txId]; if (!ov) return false;
    var meta = (CF.db.lotOverrideMeta || {})[txId];
    if (!meta) return true;
    return !!meta.attested;
  };

  T.compute = function (year, opts) {
    opts = opts || {};
    var end = opts.until ? Date.parse(opts.until) : year ? Date.UTC(year + 1, 0, 1) : Infinity;
    var pools = {}, inflight = {}, lotSeq = 0, lent = {};
    var disposals = [], income = [], flags = [], donations = [], giftsSent = [], thefts = [], nondeductible = [], warnings = [];
    var accounts = {}; CF.db.accounts.forEach(function (a) { accounts[a.id] = a; });
    var universal = T.universalBefore2025();
    var transitioned = !universal;
    var acctQty = {}, shAlloc = [];
    var sh = CF.db.safeHarbor || { rule: 'FIFO' };
    var all = T.effective();
    var brokerRows = {};
    Object.keys(CF.db.brokerForms || {}).forEach(function (fy) { var fs = CF.db.brokerForms[fy] || {}; Object.keys(fs).forEach(function (acc) { (fs[acc].rows || []).forEach(function (r) { if (r.disposalId) brokerRows[r.disposalId] = r; }); }); });
    var byId = {}; all.forEach(function (t) { byId[t.id] = t; });
    function key(acc, asset) { return (!transitioned ? '*' : acc) + '|' + asset; }
    function pool(acc, asset) { var k = key(acc, asset); return pools[k] || (pools[k] = []); }
    function track(acc, asset, q) { var k = acc + '|' + asset; acctQty[k] = (acctQty[k] || 0) + q; }
    function methodOf(t) { return opts.method || T.methodFor(t.accountId, t.date); }
    function addLot(acc, t, unit, extra) {
      var l = { id: 'L' + (++lotSeq), txId: t.id, accountId: acc, asset: t.asset, qty: t.amount, unit: unit, acquired: t.date, origin: acc, missingBasis: false };
      for (var k in (extra || {})) l[k] = extra[k];
      pool(acc, t.asset).push(l);
      return l;
    }
    function transition() {
      transitioned = true;
      Object.keys(pools).forEach(function (k) {
        if (k.indexOf('*|') !== 0) return;
        var asset = k.slice(2), lots = pools[k];
        delete pools[k];
        if (sh.rule === 'HIGH_BASIS') lots.sort(function (a, b) { return b.unit - a.unit; });
        else if (sh.rule === 'LOW_BASIS') lots.sort(function (a, b) { return a.unit - b.unit; });
        else lots.sort(function (a, b) { return a.acquired < b.acquired ? -1 : 1; });
        var accs = CF.db.accounts.map(function (a) { return a.id; }).filter(function (id) { return (acctQty[id + '|' + asset] || 0) > 1e-9; });
        var li = 0;
        accs.forEach(function (id) {
          var need = acctQty[id + '|' + asset];
          while (need > 1e-12 && li < lots.length) {
            var l = lots[li], q = Math.min(l.qty, need);
            var c = {}; for (var x in l) c[x] = l[x];
            c.id = 'L' + (++lotSeq); c.qty = q; c.accountId = id; c.safeHarbor = true; shAlloc.push({ accountId: id, asset: asset, qty: q, basis: q * c.unit, acquired: c.acquired });
            (pools[id + '|' + asset] || (pools[id + '|' + asset] = [])).push(c);
            l.qty -= q; need -= q; if (l.qty <= 1e-12) li++;
          }
        });
      });
    }
    function disposeLots(t, taken, missing, proceedsGross, fee, kind, extra) {
      var sold = t.date;
      var parts = { SHORT: [], LONG: [] };
      taken.forEach(function (x) { parts[x.lot.forceLong || T.isLongTerm(x.lot.acquired, sold) ? 'LONG' : 'SHORT'].push(x); });
      if (missing) { parts.SHORT.push({ lot: { id: null, acquired: t.date, unit: 0, missingBasis: true, origin: t.accountId, accountId: t.accountId }, qty: missing }); flags.push({ type: 'MISSING_BASIS', tx: t, qty: missing, usd: proceedsGross * missing / t.amount }); }
      var acc = accounts[t.accountId];
      ['SHORT', 'LONG'].forEach(function (term) {
        var xs = parts[term]; if (!xs.length) return;
        var qty = xs.reduce(function (s, x) { return s + x.qty; }, 0);
        var share = t.amount ? qty / t.amount : 1;
        var basisGain = xs.reduce(function (s, x) { return s + x.qty * x.lot.unit; }, 0);
        var basisLoss = xs.reduce(function (s, x) { return s + x.qty * (x.lot.lossUnit != null ? x.lot.lossUnit : x.lot.unit); }, 0);
        var proceeds = proceedsGross * share, f = fee * share;
        var net = proceeds - f, basis = basisGain, gain = net - basisGain;
        if (gain < 0 && basisLoss !== basisGain) { var g2 = net - basisLoss; if (g2 < 0) { gain = g2; basis = basisLoss; } else { gain = 0; basis = net; } }
        var acqDates = xs.map(function (x) { return x.lot.acquired; }).sort();
        var covered = xs.every(function (x) { return x.lot.origin === t.accountId && x.lot.acquired >= '2026-01-01' && !x.lot.missingBasis; });
        var box;
        if (yearOf(t.date) < 2025) box = term === 'SHORT' ? 'C' : 'F';
        else if (acc.broker1099 && kind === 'SALE') box = (yearOf(t.date) >= 2026 && covered) ? (term === 'SHORT' ? 'G' : 'J') : (term === 'SHORT' ? 'H' : 'K');
        else box = term === 'SHORT' ? 'I' : 'L';
        var d = {
          id: t.id + ':' + term + (kind === 'FEE' ? ':fee' : ''), txId: t.id, accountId: t.accountId, asset: t.asset, qty: qty,
          acquired: acqDates[0] === acqDates[acqDates.length - 1] ? acqDates[0] : 'VARIOUS', firstAcquired: acqDates[0], sold: t.date,
          proceeds: r2(proceeds), fee: r2(f), basis: r2(basis), adjustment: r2(-f), adjCode: f ? 'E' : '',
          gain: r2(gain), term: term, box: box, missingBasis: xs.some(function (x) { return x.lot.missingBasis; }),
          lots: xs.map(function (x) { return { lotId: x.lot.id, acquired: x.lot.acquired, qty: x.qty, unit: x.lot.unit, accountId: x.lot.accountId, origin: x.lot.origin, safeHarbor: !!x.lot.safeHarbor, gift: !!x.lot.gift, inherited: !!x.lot.forceLong }; }),
          specificId: !!CF.db.lotOverrides[t.id] && T.specificIdValid(t.id), method: methodOf(t), type: t.type, counterAsset: t.counterAsset || null, kind: kind,
          collectible: !!(t.collectible || (CF.db.collectibles || []).indexOf(t.asset) >= 0)
        };
        for (var k in (extra || {})) d[k] = extra[k];
        var br = kind === 'SALE' && acc.broker1099 ? brokerRows[d.id] : null;
        if (br && d.fee && Math.abs(br.brokerProceeds - (d.proceeds - d.fee)) <= 0.5) { d.proceeds = r2(d.proceeds - d.fee); d.adjustment = 0; d.adjCode = ''; d.feeInProceeds = true; }
        disposals.push(d);
      });
    }
    function pushFeeDisposal(t, inYear) {
      if (!t.feeAsset || t.feeAsset === 'USD' || !(t.feeAmount > 0)) return;
      var p = pool(t.accountId, t.feeAsset);
      var r = takeLots(p, t.feeAmount, methodOf(t));
      if (!transitioned) track(t.accountId, t.feeAsset, -t.feeAmount);
      if (!inYear) return;
      var ft = { id: t.id, accountId: t.accountId, asset: t.feeAsset, amount: t.feeAmount, date: t.date, type: 'FEE' };
      disposeLots(ft, r.taken, r.missing, t.feeUsd || r2(T.price(t.feeAsset, t.date) * t.feeAmount), 0, 'FEE', { note: 'Network fee paid in ' + t.feeAsset });
    }

    var captured = null;
    all.forEach(function (t) {
      if (captured) return;
      if (Date.parse(t.date) >= end) return;
      if (opts.lotsBefore && t.id === opts.lotsBefore) { if (!transitioned && t.date >= '2025-01-01') transition(); captured = pool(t.accountId, t.asset).filter(function (l) { return l.qty > 1e-9; }).map(function (l) { var c = {}; for (var k in l) c[k] = l[k]; return c; }); return; }
      if (!accounts[t.accountId]) return;
      if (!transitioned && t.date >= '2025-01-01') transition();
      var inYear = !year || yearOf(t.date) === year;
      var cat = t.category;
      if (cat === 'BRIDGE') cat = 'TRANSFER';
      if (!transitioned) track(t.accountId, t.asset, t.direction === 'IN' ? t.amount : -t.amount);
      var method = methodOf(t);
      var linked = t.swapWith ? byId[t.swapWith] : null;
      if (t.direction === 'IN') {
        if (cat === 'TRANSFER' || cat === 'WRAP') {
          var src = cat === 'WRAP' ? t.swapWith : t.transferMatch;
          if (src && inflight[src]) {
            var moving = inflight[src], have = moving.reduce(function (s, x) { return s + x.qty; }, 0), need = t.amount;
            moving.forEach(function (x) {
              var q = Math.min(x.qty, need); if (q <= 1e-12) return;
              var l = {}; for (var k in x.lot) l[k] = x.lot[k]; l.id = 'L' + (++lotSeq); l.qty = q; l.accountId = t.accountId; l.asset = t.asset; pool(t.accountId, t.asset).push(l);
              x.qty -= q; need -= q;
            });
            if (cat === 'TRANSFER' && have - t.amount > 1e-9 && year !== 0) {
              var shortQty = have - t.amount, lost = moving.filter(function (x) { return x.qty > 1e-12; });
              if (inYear && lost.length && yearOf(t.date) >= 2025) {
                var ft = { id: t.id, accountId: t.accountId, asset: t.asset, amount: shortQty, date: t.date, type: 'FEE' };
                disposeLots(ft, lost.map(function (x) { return { lot: x.lot, qty: x.qty }; }), 0, r2(T.price(t.asset, t.date) * shortQty), 0, 'FEE', { note: 'Transfer fee deducted in ' + t.asset });
              }
            }
            delete inflight[src];
          } else if (t.basisUsd != null) {
            addLot(t.accountId, t, t.basisUsd / t.amount, { acquired: t.acquiredAt || t.date });
          } else {
            addLot(t.accountId, t, 0, { missingBasis: true });
            if (inYear) flags.push({ type: 'UNKNOWN_DEPOSIT', tx: t });
          }
        } else if (cat === 'LEND_RETURN') {
          var lk = t.accountId + '|' + t.asset, back = lent[lk] || [];
          var needR = t.amount;
          while (needR > 1e-12 && back.length) { var b = back[0], q3 = Math.min(b.qty, needR); var nl = {}; for (var x in b) nl[x] = b[x]; nl.id = 'L' + (++lotSeq); nl.qty = q3; pool(t.accountId, t.asset).push(nl); b.qty -= q3; needR -= q3; if (b.qty <= 1e-12) back.shift(); }
          if (needR > 1e-9) { var val0 = t.valueUsd != null ? t.valueUsd * needR / t.amount : 0; if (inYear) income.push({ tx: t, category: 'INCOME', valueUsd: r2(val0), note: 'Protocol interest' }); addLot(t.accountId, { id: t.id, asset: t.asset, amount: needR, date: t.date }, val0 / needR); }
        } else if (INCOME[cat]) {
          var val = t.valueUsd;
          if (val == null) { if (inYear) flags.push({ type: 'MISSING_PRICE', tx: t }); val = 0; }
          if (inYear) income.push({ tx: t, category: cat, valueUsd: val });
          addLot(t.accountId, t, t.amount ? val / t.amount : 0, { missingBasis: t.valueUsd == null });
        } else if (cat === 'GIFT_RECEIVED') {
          var fmv = t.valueUsd != null ? t.valueUsd : r2(T.price(t.asset, t.date) * t.amount);
          if (t.donorBasisUsd == null) { if (inYear) flags.push({ type: 'GIFT_BASIS', tx: t }); addLot(t.accountId, t, fmv / t.amount, { gift: true }); }
          else addLot(t.accountId, t, t.donorBasisUsd / t.amount, { acquired: t.donorAcquiredAt || t.date, gift: true, lossUnit: fmv < t.donorBasisUsd ? fmv / t.amount : null });
        } else if (cat === 'INHERITANCE') {
          var fmvD = t.valueUsd != null ? t.valueUsd : r2(T.price(t.asset, t.date) * t.amount);
          addLot(t.accountId, t, fmvD / t.amount, { forceLong: true, inherited: true });
        } else if (cat === 'REBATE') {
          addLot(t.accountId, t, 0, { rebate: true });
        } else if (cat === 'LOAN_RECEIVED') {
          addLot(t.accountId, t, t.valueUsd != null ? t.valueUsd / t.amount : T.price(t.asset, t.date), { loan: true });
        } else if (cat === 'DERIVATIVE_PNL') {
          addLot(t.accountId, t, 1);
          if (inYear) disposals.push(derivRow(t, t.valueUsd != null ? t.valueUsd : t.amount));
        } else if (cat === 'TRADE' || cat === 'LP_WITHDRAW') {
          var inVal = t.valueUsd;
          if (linked && linked.direction === 'OUT' && linked.valueUsd != null) inVal = linked.valueUsd;
          if (inVal == null) { addLot(t.accountId, t, 0, { missingBasis: true }); if (inYear) flags.push({ type: 'MISSING_PRICE', tx: t }); }
          else addLot(t.accountId, t, (inVal + (linked ? 0 : (t.feeUsd || 0))) / t.amount);
        } else if (cat === 'UNKNOWN') {
          if (inYear) flags.push({ type: 'UNCATEGORIZED', tx: t });
        } else {
          addLot(t.accountId, t, t.valueUsd != null ? t.valueUsd / t.amount : 0);
        }
        return;
      }
      var p = pool(t.accountId, t.asset);
      if (cat === 'TRANSFER' || cat === 'WRAP') {
        var res = takeLots(p, t.amount, method);
        var carry = res.taken.map(function (x) { var c = {}; for (var k in x.lot) c[k] = x.lot[k]; return { lot: c, qty: x.qty }; });
        if (cat === 'WRAP' && t.swapWith) inflight[t.id] = carry;
        else if (t.transferMatch) inflight[t.id] = carry;
        else if (t.treatAs === 'OWN_UNTRACKED' || T.knownAddress(t.toAddress)) { }
        else if (inYear) flags.push({ type: 'UNMATCHED_WITHDRAWAL', tx: t });
        if (t.matchState === 'SUGGESTED' && inYear) flags.push({ type: 'SUGGESTED_MATCH', tx: t });
        pushFeeDisposal(t, inYear && yearOf(t.date) >= 2025);
        return;
      }
      if (cat === 'LEND') { var rl = takeLots(p, t.amount, method); var lk2 = t.accountId + '|' + t.asset; lent[lk2] = (lent[lk2] || []).concat(rl.taken.map(function (x) { var c = {}; for (var k in x.lot) c[k] = x.lot[k]; c.qty = x.qty; return c; })); pushFeeDisposal(t, inYear); return; }
      if (cat === 'UNKNOWN') { if (inYear) flags.push({ type: 'UNCATEGORIZED', tx: t }); return; }
      if (cat === 'DERIVATIVE_PNL') { takeLots(p, t.amount, method); if (inYear) disposals.push(derivRow(t, -(t.valueUsd != null ? t.valueUsd : t.amount))); return; }
      if (cat === 'LOAN_REPAID' || cat === 'LOST') { takeLots(p, t.amount, method); pushFeeDisposal(t, inYear); return; }
      if (cat === 'FEE') {
        var rf = takeLots(p, t.amount, method);
        if (inYear && yearOf(t.date) >= 2025) disposeLots(t, rf.taken, 0, t.valueUsd != null ? t.valueUsd : r2(T.price(t.asset, t.date) * t.amount), 0, 'FEE', { note: 'Network fee' });
        return;
      }
      if (cat === 'THEFT') {
        var rt = takeLots(p, t.amount, method);
        var discY = Number(t.theftDiscoveredYear) || yearOf(t.date);
        if (!year || discY === year) {
          var basT = rt.taken.reduce(function (s, x) { return s + x.qty * x.lot.unit; }, 0);
          var rowT = { txId: t.id, accountId: t.accountId, date: t.date, asset: t.asset, qty: t.amount, fmv: r2(t.valueUsd != null ? t.valueUsd : T.price(t.asset, t.date) * t.amount), basis: r2(basT), discoveredYear: discY, recoveryPending: !!t.theftRecoveryPending, ponzi: !!t.theftPonzi, profitMotive: t.theftProfitMotive !== false, loss: r2(basT) };
          rowT.deductible = !rowT.profitMotive ? 0 : r2(rowT.ponzi ? basT * (rowT.recoveryPending ? 0.75 : 0.95) : rowT.recoveryPending ? 0 : basT);
          rowT.status = !rowT.profitMotive ? 'PERSONAL' : rowT.ponzi ? 'SAFE_HARBOR' : rowT.recoveryPending ? 'DEFERRED' : 'DEDUCTIBLE';
          thefts.push(rowT);
        }
        pushFeeDisposal(t, inYear);
        return;
      }
      if (cat === 'GIFT' || cat === 'DONATION') {
        var rg = takeLots(p, t.amount, method);
        if (inYear) {
          var fmvG = t.valueUsd != null ? t.valueUsd : r2(T.price(t.asset, t.date) * t.amount);
          var bas = rg.taken.reduce(function (s, x) { return s + x.qty * x.lot.unit; }, 0);
          var acq = rg.taken.map(function (x) { return x.lot.acquired; }).sort();
          var longAll = rg.taken.length && rg.taken.every(function (x) { return x.lot.forceLong || T.isLongTerm(x.lot.acquired, t.date); });
          var row = { txId: t.id, accountId: t.accountId, date: t.date, asset: t.asset, qty: t.amount, fmv: r2(fmvG), basis: r2(bas), acquired: acq[0] || null, term: longAll ? 'LONG' : 'SHORT', recipient: t.recipient || t.note || '' };
          if (cat === 'DONATION') { row.deduction = r2(longAll ? fmvG : Math.min(fmvG, bas)); row.appraisal = fmvG > 5000; row.section = fmvG > 5000 ? 'B' : 'A'; donations.push(row); }
          else if (cat === 'GIFT') { row.form709 = fmvG > 19000; giftsSent.push(row); }
        }
        pushFeeDisposal(t, inYear);
        return;
      }
      if (cat === 'WORTHLESS') {
        var rw = takeLots(p, t.amount, method);
        if (inYear) nondeductible.push({ txId: t.id, accountId: t.accountId, date: t.date, asset: t.asset, qty: t.amount, basis: r2(rw.taken.reduce(function (s, x) { return s + x.qty * x.lot.unit; }, 0)) });
        pushFeeDisposal(t, inYear);
        return;
      }
      if (cat === 'TRADE' || cat === 'EXPENSE' || cat === 'LP_DEPOSIT' || cat === 'LIQUIDATION') {
        var ov = CF.db.lotOverrides[t.id];
        var useOv = ov && !opts.method && T.specificIdValid(t.id);
        if (ov && !opts.method && !useOv && inYear) flags.push({ type: 'LATE_SPECIFIC_ID', tx: t });
        var r = takeLots(p, t.amount, method, useOv ? ov : null);
        pushFeeDisposal(t, inYear);
        if (!inYear) return;
        var proceedsGross = t.valueUsd;
        if (linked && linked.direction === 'IN' && proceedsGross == null && linked.valueUsd != null) proceedsGross = linked.valueUsd;
        if (proceedsGross == null) { flags.push({ type: 'MISSING_PRICE', tx: t }); proceedsGross = 0; }
        var feeUsd = t.feeAsset && t.feeAsset !== 'USD' ? 0 : (t.feeUsd || 0);
        disposeLots(t, r.taken, r.missing, proceedsGross, feeUsd, 'SALE', { linkedTxId: linked ? linked.id : null });
      }
    });
    if (!transitioned && year && year >= 2025) transition();
    function derivRow(t, pnl) {
      return { id: t.id + ':pnl', txId: t.id, accountId: t.accountId, asset: t.contract || (t.asset + ' futures'), qty: 1, acquired: 'VARIOUS', firstAcquired: t.date, sold: t.date, proceeds: r2(Math.max(0, pnl)), fee: 0, basis: r2(Math.max(0, -pnl)), adjustment: 0, adjCode: '', gain: r2(pnl), term: 'SHORT', box: yearOf(t.date) < 2025 ? 'C' : 'I', missingBasis: false, lots: [], specificId: false, type: t.type, kind: 'DERIVATIVE', note: 'Realized futures / margin P&L' };
    }

    if (year && CF.db.brokerForms && CF.db.brokerForms[year]) {
      disposals.forEach(function (d) {
        var f = CF.db.brokerForms[year][d.accountId]; if (!f) return;
        var row = matchRow(f.rows, d); if (!row) return;
        var codes = d.adjCode ? [d.adjCode] : [];
        if (row.brokerBasis != null && Math.abs(row.brokerBasis - d.basis) > 0.5) { codes.push('B'); d.brokerBasis = row.brokerBasis; }
        if (row.brokerTerm && row.brokerTerm !== d.term) { codes.push('T'); d.brokerTerm = row.brokerTerm; }
        d.adjCode = codes.join('');
      });
    }

    if (opts.accountId) {
      disposals = disposals.filter(function (d) { return d.accountId === opts.accountId; });
      income = income.filter(function (i) { return i.tx.accountId === opts.accountId; });
      flags = flags.filter(function (f) { return f.tx.accountId === opts.accountId; });
    }
    if (year && year >= 2026) CF.db.accounts.forEach(function (a) { var m = opts.method || T.methodFor(a.id, year); var so = T.orderFor(a.id, year + '-12-31T23:59:59Z'); if (a.broker1099 && m !== 'FIFO' && !(so && so.brokerNotified)) warnings.push({ type: 'BROKER_METHOD', accountId: a.id, method: m }); });

    var biz = (CF.db.taxProfile && CF.db.taxProfile.businessIncome) || {};
    var tot = { stGain: 0, stLoss: 0, ltGain: 0, ltLoss: 0, proceeds: 0, basis: 0, fees: 0, income: 0, incomeBy: {}, scheduleC: 0, schedule1: 0, collectibleLt: 0, derivatives: 0, donationDeduction: 0, theftLoss: 0 };
    disposals.forEach(function (d) {
      tot.proceeds += d.proceeds; tot.basis += d.basis; tot.fees += d.fee;
      if (d.term === 'SHORT') { if (d.gain >= 0) tot.stGain += d.gain; else tot.stLoss += d.gain; }
      else { if (d.gain >= 0) tot.ltGain += d.gain; else tot.ltLoss += d.gain; if (d.collectible) tot.collectibleLt += d.gain; }
      if (d.kind === 'DERIVATIVE') tot.derivatives += d.gain;
    });
    income.forEach(function (i) { tot.income += i.valueUsd; tot.incomeBy[i.category] = (tot.incomeBy[i.category] || 0) + i.valueUsd; if (biz[i.category]) tot.scheduleC += i.valueUsd; else tot.schedule1 += i.valueUsd; });
    donations.forEach(function (d) { tot.donationDeduction += d.deduction; });
    thefts.forEach(function (d) { tot.theftLoss += d.deductible; });
    for (var k in tot) if (typeof tot[k] === 'number') tot[k] = r2(tot[k]);
    tot.st = r2(tot.stGain + tot.stLoss); tot.lt = r2(tot.ltGain + tot.ltLoss); tot.net = r2(tot.st + tot.lt);
    var byBox = {};
    disposals.forEach(function (d) { var b = byBox[d.box] || (byBox[d.box] = { proceeds: 0, basis: 0, adj: 0, gain: 0, count: 0 }); b.proceeds += d.proceeds; b.basis += d.basis; b.adj += d.adjustment; b.gain += d.gain; b.count++; });
    Object.keys(byBox).forEach(function (k) { ['proceeds', 'basis', 'adj', 'gain'].forEach(function (f) { byBox[k][f] = r2(byBox[k][f]); }); });
    var holdings = [];
    Object.keys(pools).forEach(function (pk) {
      var lots = pools[pk].filter(function (l) { return l.qty > 1e-9; });
      if (!lots.length) return;
      var acc = pk.split('|')[0], asset = pk.split('|')[1];
      if (opts.accountId && acc !== opts.accountId) return;
      holdings.push({ accountId: acc, asset: asset, lots: lots, qty: lots.reduce(function (s, l) { return s + l.qty; }, 0), basis: r2(lots.reduce(function (s, l) { return s + l.qty * l.unit; }, 0)) });
    });
    Object.keys(lent).forEach(function (lk) {
      var lots = lent[lk].filter(function (l) { return l.qty > 1e-9; }); if (!lots.length) return;
      var acc = lk.split('|')[0]; if (opts.accountId && acc !== opts.accountId) return;
      holdings.push({ accountId: acc, asset: lk.split('|')[1], lots: lots, qty: lots.reduce(function (s, l) { return s + l.qty; }, 0), basis: r2(lots.reduce(function (s, l) { return s + l.qty * l.unit; }, 0)), lent: true });
    });
    if (opts.lotsBefore) return { lotsBefore: captured || [] };
    return { year: year, method: opts.method || (year ? T.methodFor(null, year) : 'FIFO'), disposals: disposals, income: income, flags: flags, totals: tot, safeHarborAlloc: shAlloc, byBox: byBox, holdings: holdings, donations: donations, giftsSent: giftsSent, thefts: thefts, nondeductible: nondeductible, warnings: warnings, universal: universal && year && year < 2025 };
  };

  function matchRow(rows, d) {
    var exact = rows.find(function (r) { return r.disposalId === d.id; });
    if (exact) return exact;
    return rows.find(function (r) { return !r.disposalId && r.asset === d.asset && r.sold.slice(0, 10) === d.sold.slice(0, 10) && Math.abs(r.qty - d.qty) <= Math.max(1e-6, d.qty * 0.001); });
  }

  T.compareMethods = function (year) {
    return ['FIFO', 'HIFO', 'LIFO'].map(function (m) { var c = T.compute(year, { method: m }); return { method: m, totals: c.totals }; });
  };

  T.holdingsNow = function () {
    var c = T.compute(null);
    var now = '2026-11-23T10:00:00Z';
    return c.holdings.map(function (h) {
      var price = T.price(h.asset, now);
      var value = r2(h.qty * price);
      var lots = h.lots.map(function (l) { var v = l.qty * price; var long = l.forceLong || T.isLongTerm(l.acquired, now); return { lot: l, value: r2(v), unrealized: r2(v - l.qty * l.unit), term: long ? 'LONG' : 'SHORT', daysToLong: long ? 0 : T.daysToLong(l.acquired, now) }; });
      return { accountId: h.accountId, asset: h.asset, qty: h.qty, price: price, value: value, basis: h.basis, unrealized: r2(value - h.basis), lots: lots, lent: !!h.lent };
    });
  };
  T.holdingsAt = function (iso) {
    var c = T.compute(null, { until: iso });
    return c.holdings.map(function (h) { var price = T.price(h.asset, iso); return { accountId: h.accountId, asset: h.asset, qty: h.qty, basis: h.basis, price: price, value: r2(h.qty * price) }; });
  };

  T.balance = function (accountId) {
    return T.holdingsNow().filter(function (h) { return !accountId || h.accountId === accountId; }).reduce(function (s, h) { return s + h.value; }, 0);
  };

  T.reportedBalances = function () {
    if (!CF.db.reportedBalances) {
      var rb = {};
      T.holdingsNow().forEach(function (h) { (rb[h.accountId] = rb[h.accountId] || {})[h.asset] = Math.round(h.qty * 1e8) / 1e8; });
      if (rb.a4 && rb.a4.BTC != null) rb.a4.BTC = Math.round((rb.a4.BTC + 0.0031) * 1e8) / 1e8;
      if (rb.a6) rb.a6.AVAX = 0;
      rb._at = '2026-11-23T08:00:00Z';
      CF.db.reportedBalances = rb; CF.save();
    }
    return CF.db.reportedBalances;
  };
  T.balanceRecon = function (accountId) {
    var rb = T.reportedBalances(), rows = [], seen = {};
    var now = T.holdingsNow();
    CF.db.accounts.forEach(function (a) {
      if (accountId && a.id !== accountId) return;
      var calc = {}; now.filter(function (h) { return h.accountId === a.id && !h.lent; }).forEach(function (h) { calc[h.asset] = (calc[h.asset] || 0) + h.qty; });
      var rep = rb[a.id] || {};
      Object.keys(calc).concat(Object.keys(rep)).forEach(function (asset) {
        if (seen[a.id + asset]) return; seen[a.id + asset] = 1;
        var c = calc[asset] || 0, r = rep[asset] != null ? rep[asset] : c;
        var diff = r - c, usd = r2(diff * T.price(asset));
        rows.push({ accountId: a.id, asset: asset, calculated: c, reported: r, diff: diff, diffUsd: usd, status: Math.abs(usd) < 1 ? 'OK' : diff > 0 ? 'MISSING_IN' : 'MISSING_OUT', ignored: !!(CF.db.resolutions['bal:' + a.id + ':' + asset] || {}).ignored });
      });
    });
    return rows;
  };

  T.review = function (year) {
    var c = T.compute(year);
    var items = [];
    var seen = {};
    c.flags.forEach(function (f) {
      var t = f.tx, key = f.type + ':' + t.id;
      if (seen[key]) return; seen[key] = 1;
      var est = t.valueUsd != null ? t.valueUsd : r2(T.price(t.asset, t.date) * t.amount);
      var it = { id: key, type: f.type, txId: t.id, accountId: t.accountId, date: t.date, asset: t.asset, amount: t.amount, impactUsd: est };
      if (f.type === 'MISSING_PRICE') { it.title = 'Missing USD price'; it.detail = 'We could not find a market price for ' + t.asset + ' at this time. Without it, proceeds or income are counted as $0.'; it.fix = 'PRICE'; it.suggestedPrice = r2(T.price(t.asset, t.date)); }
      if (f.type === 'UNCATEGORIZED') { it.title = 'Uncategorized transaction'; it.detail = 'A smart-contract interaction we could not classify. It is excluded from your tax calculation until you categorize it.'; it.fix = 'CATEGORY'; }
      if (f.type === 'UNMATCHED_WITHDRAWAL') { it.title = 'Withdrawal to an unknown destination'; it.detail = 'If this went to a wallet you own, it is not taxable. If you sold, spent or gave it away, it is.'; it.fix = 'WITHDRAWAL'; }
      if (f.type === 'UNKNOWN_DEPOSIT') { it.title = 'Deposit with no cost basis'; it.detail = 'We do not know where this came from, so it has a $0 cost basis. If it came from a wallet you own, connect that wallet or enter the original cost. Gifts and inheritances have special rules.'; it.fix = 'BASIS'; }
      if (f.type === 'MISSING_BASIS') { it.title = 'Sale without enough cost basis'; it.detail = 'You sold more ' + t.asset + ' than we can trace purchases for in this account. The untraced part has a $0 basis, which overstates your gain.'; it.fix = 'MISSING_BASIS'; it.impactUsd = r2(f.usd); it.missingQty = f.qty; }
      if (f.type === 'SUGGESTED_MATCH') { it.title = 'Possible transfer between your accounts'; it.detail = 'A withdrawal and a deposit of the same amount 95 minutes apart. Confirm it so it is not treated as a sale.'; it.fix = 'MATCH'; }
      if (f.type === 'GIFT_BASIS') { it.title = 'Gift received without the giver\'s cost'; it.detail = 'A gift keeps the giver\'s cost basis and purchase date. Until you enter them, we use the value on the day you received it.'; it.fix = 'GIFT_BASIS'; }
      if (f.type === 'LATE_SPECIFIC_ID') { it.title = 'Lots chosen after the sale'; it.detail = 'Specific identification only counts if the lots were identified by the time of the sale. We are using the standing order in effect at the time of the sale (FIFO if there was none) until you confirm a record from the time of sale.'; it.fix = 'LATE_ID'; }
      it.impactUsd = r2(Math.abs(it.impactUsd || 0));
      items.push(it);
    });
    if (!CF.db.filings[year]) CF.db.accounts.forEach(function (a) {
      if (a.status === 'ERROR') items.push({ id: 'SYNC:' + a.id, type: 'SYNC_ERROR', accountId: a.id, title: a.name + ' is not syncing', detail: a.error || 'The last sync failed.', fix: 'SYNC', impactUsd: r2(T.balance(a.id)), date: a.lastSync });
    });
    T.form1099(year).forEach(function (f) {
      f.rows.forEach(function (r) {
        if (r.status === 'MISSING_HERE' && !r.resolved) items.push({ id: '1099:' + r.id, type: 'FORM_1099', accountId: f.accountId, title: 'On your ' + f.broker + ' 1099-DA but not in CoinFetchr', detail: 'Your broker reported a sale of ' + r.qty + ' ' + r.asset + ' on ' + CF.date(r.sold) + ' that we did not import.', fix: '1099', impactUsd: r.brokerProceeds, date: r.sold, rowId: r.id, year: year, asset: r.asset, amount: r.qty });
        if ((r.status === 'BASIS_DIFF' || r.status === 'TERM_DIFF') && !r.resolved) items.push({ id: '1099b:' + r.id, type: 'FORM_1099_BASIS', accountId: f.accountId, title: r.status === 'BASIS_DIFF' ? 'Cost basis differs from your ' + f.broker + ' 1099-DA' : 'Holding period differs from your ' + f.broker + ' 1099-DA', detail: r.reason, fix: '1099_BASIS', impactUsd: Math.abs((r.brokerBasis || 0) - (r.ourBasis || 0)) || r.ourProceeds || 0, date: r.sold, rowId: r.id, year: year, asset: r.asset, amount: r.qty });
      });
    });
    if (year === CF.year() || year === 2026) T.balanceRecon().forEach(function (b) {
      if (b.status === 'OK' || b.ignored) return;
      var a = CF.account(b.accountId);
      items.push({ id: 'BAL:' + b.accountId + ':' + b.asset, type: 'BALANCE_GAP', accountId: b.accountId, asset: b.asset, amount: Math.abs(b.diff), title: b.diff > 0 ? (a ? a.name : 'Account') + ' holds more ' + b.asset + ' than your history explains' : (a ? a.name : 'Account') + ' holds less ' + b.asset + ' than your history shows', detail: 'Calculated ' + CF.num(b.calculated, 8) + ' ' + b.asset + ', reported by the ' + (a && a.kind === 'WALLET' ? 'blockchain' : 'exchange') + ' ' + CF.num(b.reported, 8) + '. ' + (b.diff > 0 ? 'A deposit or purchase is probably missing.' : 'A sale, withdrawal or fee is probably missing.'), fix: 'BALANCE', impactUsd: Math.abs(b.diffUsd), date: T.reportedBalances()._at });
    });
    c.warnings.forEach(function (w) {
      if (w.type !== 'BROKER_METHOD') return;
      var a = CF.account(w.accountId);
      if ((CF.db.resolutions['bm:' + year + ':' + w.accountId] || {}).ack) return;
      items.push({ id: 'BM:' + year + ':' + w.accountId, type: 'BROKER_METHOD', accountId: w.accountId, title: a.name + ' reports basis with FIFO, your standing order uses ' + T.orderLabel(w.method).replace('Specific ID · ', ''), detail: 'From 2026 brokers report cost basis on Form 1099-DA using their own lot order unless you give them standing instructions. Without that, your Form 8949 will need code B adjustments for this account.', fix: 'BROKER_METHOD', impactUsd: 0, date: year + '-01-01T00:00:00Z', year: year, method: w.method });
    });
    items.sort(function (a, b) { return b.impactUsd - a.impactUsd; });
    return items;
  };

  T.brokerForms = function (year) {
    CF.db.brokerForms = CF.db.brokerForms || {};
    if (year === 2025 && !CF.db.brokerForms[2025]) {
      var store = {};
      CF.db.brokerForms[2025] = store;
      var c = T.compute(2025);
      CF.db.accounts.filter(function (a) { return a.broker1099; }).forEach(function (a) {
        var rows = c.disposals.filter(function (d) { return d.accountId === a.id && d.kind === 'SALE'; }).map(function (d) {
          return { id: 'r_' + d.id, disposalId: d.id, sold: d.sold, asset: d.asset, qty: Math.round(d.qty * 1e6) / 1e6, brokerProceeds: r2(a.id === 'a2' ? d.proceeds : d.proceeds - d.fee), brokerBasis: null, brokerTerm: null, box: d.box };
        });
        if (a.id === 'a2') rows.push({ id: '1099x:2025:a2', sold: '2025-08-14T15:22:00Z', asset: 'BTC', qty: 0.004, brokerProceeds: 471.88, brokerBasis: null, brokerTerm: null, box: 'H', note: 'Not found in your Kraken history. Your API key may not cover this sub-account.' });
        if (a.id === 'a1' && rows.length) { rows[0].brokerProceeds = r2(rows[0].brokerProceeds + 18.4); rows[0].note = 'Broker used a different execution time (UTC vs local). Difference is within normal pricing variance.'; }
        store[a.id] = { accountId: a.id, status: 'RECEIVED', source: 'UPLOAD', fileName: a.name.toLowerCase() + '_1099-DA_2025.csv', receivedAt: '2026-02-14T10:00:00Z', rows: rows };
      });
      CF.save();
    }
    return CF.db.brokerForms[year] || {};
  };
  T.form1099 = function (year) {
    if (year < 2025) return [];
    var stored = T.brokerForms(year);
    var c = T.compute(year);
    var out = [];
    CF.db.accounts.filter(function (a) { return a.broker1099; }).forEach(function (a) {
      var f = stored[a.id];
      if (!f) { out.push({ broker: a.name, accountId: a.id, year: year, status: 'EXPECTED', expectedBy: (year + 1) + '-02-16', receivedAt: null, rows: [], totals: { brokerProceeds: 0, ourProceeds: 0, brokerBasis: 0, diff: 0 }, counts: { match: 0, explained: 0, diff: 0, missing: 0, basis: 0, notOnForm: 0 } }); return; }
      var mine = c.disposals.filter(function (d) { return d.accountId === a.id && d.kind === 'SALE'; });
      var used = {};
      var rows = f.rows.map(function (br) {
        var d = mine.find(function (x) { return !used[x.id] && (br.disposalId === x.id || (!br.disposalId && x.asset === br.asset && x.sold.slice(0, 10) === br.sold.slice(0, 10) && Math.abs(x.qty - br.qty) <= Math.max(1e-6, x.qty * 0.001))); });
        var res = CF.db.resolutions[br.id] || {};
        if (!d) return { id: br.id, sold: br.sold, asset: br.asset, qty: br.qty, brokerProceeds: br.brokerProceeds, brokerBasis: br.brokerBasis, ourProceeds: null, ourBasis: null, fee: 0, box: br.box, status: 'MISSING_HERE', reason: br.note || 'This sale is on your broker form but not in your CoinFetchr history.', resolved: !!res.resolved };
        used[d.id] = 1;
        var row = { id: br.id, disposalId: d.id, sold: br.sold, asset: br.asset, qty: br.qty, brokerProceeds: br.brokerProceeds, brokerBasis: br.brokerBasis, brokerTerm: br.brokerTerm, ourProceeds: d.proceeds, ourBasis: d.basis, ourTerm: d.term, fee: d.fee, box: d.box, resolved: !!res.resolved };
        var pd = r2(br.brokerProceeds - d.proceeds);
        if (br.brokerBasis != null && Math.abs(br.brokerBasis - d.basis) > 0.5) { row.status = 'BASIS_DIFF'; row.reason = 'Broker reported ' + CF.money(br.brokerBasis) + ' basis, your records show ' + CF.money(d.basis) + '. Report your basis with code B in column (f).'; }
        else if (br.brokerTerm && br.brokerTerm !== d.term) { row.status = 'TERM_DIFF'; row.reason = 'Broker reported this as ' + (br.brokerTerm === 'LONG' ? 'long-term' : 'short-term') + '; your lots make it ' + (d.term === 'LONG' ? 'long-term' : 'short-term') + '. Use code T.'; }
        else if (Math.abs(pd) > 0.5) { row.status = 'PROCEEDS_DIFF'; row.reason = br.note || 'Proceeds differ by ' + CF.money(pd) + '.'; }
        else if (d.fee && !d.feeInProceeds) { row.status = 'EXPLAINED'; row.reason = 'The proceeds the broker reported do not reflect the ' + CF.money(d.fee) + ' fee, so it goes in column (g) with code E.'; }
        else { row.status = 'MATCH'; row.reason = d.feeInProceeds ? 'Broker reported proceeds net of the ' + CF.money(d.fee) + ' fee. Form 8949 uses the reported proceeds, with no code E.' : ''; }
        return row;
      });
      mine.filter(function (d) { return !used[d.id] && yearOf(d.sold) === year; }).forEach(function (d) {
        rows.push({ id: 'nf_' + d.id, disposalId: d.id, sold: d.sold, asset: d.asset, qty: Math.round(d.qty * 1e6) / 1e6, brokerProceeds: null, brokerBasis: null, ourProceeds: d.proceeds, ourBasis: d.basis, fee: d.fee, box: d.box, status: 'NOT_ON_FORM', reason: 'In your records but not on the broker form. Check the sale date and account, or ask the broker for a corrected form.' });
      });
      rows.sort(function (x, y) { return x.sold < y.sold ? -1 : 1; });
      var t = { brokerProceeds: 0, ourProceeds: 0, brokerBasis: 0 };
      rows.forEach(function (r) { t.brokerProceeds += r.brokerProceeds || 0; t.ourProceeds += r.ourProceeds || 0; t.brokerBasis += r.brokerBasis || 0; });
      var cnt = function (s) { return rows.filter(function (r) { return r.status === s && !(s === 'MISSING_HERE' && r.resolved); }).length; };
      out.push({
        broker: a.name, accountId: a.id, year: year, status: 'RECEIVED', receivedAt: f.receivedAt.slice(0, 10), source: f.source, fileName: f.fileName, expectedBy: null,
        rows: rows, totals: { brokerProceeds: r2(t.brokerProceeds), ourProceeds: r2(t.ourProceeds), brokerBasis: r2(t.brokerBasis), diff: r2(t.brokerProceeds - t.ourProceeds) },
        counts: { match: cnt('MATCH'), explained: cnt('EXPLAINED'), diff: cnt('PROCEEDS_DIFF'), missing: cnt('MISSING_HERE'), basis: cnt('BASIS_DIFF') + cnt('TERM_DIFF'), notOnForm: cnt('NOT_ON_FORM') }
      });
    });
    return out;
  };
  T.parse1099Csv = function (text) {
    var lines = text.replace(/\r/g, '').split('\n').filter(function (l) { return l.trim(); });
    if (lines.length < 2) return { error: 'The file has no data rows.' };
    var head = splitCsv(lines[0]).map(function (h) { return h.trim().toLowerCase(); });
    function col(names) { for (var i = 0; i < head.length; i++) for (var j = 0; j < names.length; j++) if (head[i].indexOf(names[j]) >= 0) return i; return -1; }
    var ci = { date: col(['date sold', 'sale date', 'date of sale', 'disposed', 'date']), asset: col(['asset', 'token', 'description', 'symbol']), qty: col(['quantity', 'units', 'amount']), proceeds: col(['proceeds', '1f', 'gross']), basis: col(['cost basis', 'basis', '1g']), term: col(['term', 'holding']) };
    var missing = ['date', 'asset', 'qty', 'proceeds'].filter(function (k) { return ci[k] < 0; });
    if (missing.length) return { error: 'Could not find these columns: ' + missing.join(', ') + '. Expected headers like Date sold, Asset, Quantity, Proceeds, Cost basis, Term.' };
    var rows = [], bad = 0;
    lines.slice(1).forEach(function (l, i) {
      var c = splitCsv(l); var dt = new Date(c[ci.date]); var q = parseFloat(String(c[ci.qty]).replace(/[^0-9.\-]/g, '')); var p = parseFloat(String(c[ci.proceeds]).replace(/[^0-9.\-]/g, ''));
      if (isNaN(dt) || !(q > 0) || isNaN(p)) { bad++; return; }
      var b = ci.basis >= 0 ? parseFloat(String(c[ci.basis]).replace(/[^0-9.\-]/g, '')) : NaN;
      var tm = ci.term >= 0 ? String(c[ci.term]).toLowerCase() : '';
      rows.push({ id: 'u' + Date.now().toString(36) + i, sold: new Date(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate(), 12)).toISOString(), asset: String(c[ci.asset]).trim().toUpperCase().split(' ')[0], qty: q, brokerProceeds: r2(p), brokerBasis: isNaN(b) ? null : r2(b), brokerTerm: tm.indexOf('long') >= 0 ? 'LONG' : tm.indexOf('short') >= 0 ? 'SHORT' : null });
    });
    return { rows: rows, skipped: bad };
  };
  function splitCsv(line) { var out = [], cur = '', q = false; for (var i = 0; i < line.length; i++) { var ch = line[i]; if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; } else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; }
  T.splitCsv = splitCsv;
  T.sample1099Rows = function (year, accountId) {
    var c = T.compute(year);
    var nCov = 0;
    return c.disposals.filter(function (d) { return d.accountId === accountId && d.kind === 'SALE'; }).map(function (d, i) {
      var covered = d.box === 'G' || d.box === 'J' || d.box === 'H' || d.box === 'K';
      var k = covered ? nCov++ : -1;
      var basis = covered ? r2(d.basis * (k === 0 ? 1.06 : 1)) : null;
      return { id: 's' + Date.now().toString(36) + i, sold: d.sold, asset: d.asset, qty: Math.round(d.qty * 1e6) / 1e6, brokerProceeds: r2(d.proceeds), brokerBasis: basis, brokerTerm: covered ? (k === 1 ? (d.term === 'LONG' ? 'SHORT' : 'LONG') : d.term) : null, box: d.box };
    });
  };

  T.miscForms = function (year) {
    CF.db.miscForms = CF.db.miscForms || {};
    if (year === 2025 && !CF.db.miscForms[2025]) {
      var c = T.compute(2025), by = {};
      c.income.forEach(function (i) { if (CF.account(i.tx.accountId) && CF.account(i.tx.accountId).broker1099) by[i.tx.accountId] = (by[i.tx.accountId] || 0) + i.valueUsd; });
      var store = {};
      Object.keys(by).forEach(function (id) { if (by[id] >= 600 || id === 'a1') store[id] = { accountId: id, form: '1099-MISC', box: 'Box 3 · Other income', amount: r2(by[id] + (id === 'a1' ? 37.12 : 0)), receivedAt: '2026-02-14' }; });
      CF.db.miscForms[2025] = store; CF.save();
    }
    var forms = CF.db.miscForms[year] || {};
    var c2 = T.compute(year), ours = {};
    c2.income.forEach(function (i) { ours[i.tx.accountId] = (ours[i.tx.accountId] || 0) + i.valueUsd; });
    return CF.db.accounts.filter(function (a) { return a.broker1099; }).map(function (a) {
      var f = forms[a.id], o = r2(ours[a.id] || 0);
      return { accountId: a.id, broker: a.name, form: f, reported: f ? f.amount : null, ours: o, diff: f ? r2(f.amount - o) : null, status: !f ? (o >= 600 ? 'EXPECTED' : 'NOT_EXPECTED') : Math.abs(f.amount - o) < 1 ? 'MATCH' : 'DIFF' };
    });
  };

  T.readiness = function (year) {
    var accs = CF.db.accounts;
    var broken = accs.filter(function (a) { return a.status === 'ERROR'; });
    var syncing = accs.filter(function (a) { return a.status === 'SYNCING'; });
    var review = T.review(year);
    var el = CF.db.elections[year] || {};
    var filed = CF.db.filings[year];
    var steps = [
      { key: 'accounts', title: 'Connect every account you used', done: broken.length === 0 && syncing.length === 0, detail: broken.length ? broken.length + ' account' + (broken.length > 1 ? 's' : '') + ' failing to sync' : syncing.length ? syncing.length + ' account syncing now' : accs.length + ' accounts connected and up to date', href: '#/accounts' },
      { key: 'review', title: 'Resolve review items', done: review.filter(function (i) { return i.type !== 'SYNC_ERROR' && i.type !== 'BROKER_METHOD'; }).length === 0, detail: review.length ? review.length + ' items · ' + CF.money(review.reduce(function (s, i) { return s + i.impactUsd; }, 0)) + ' of activity affected' : 'Nothing left to review', href: '#/review' },
      { key: 'elections', title: 'Review lot identification', done: !!el.electedAt, detail: T.orderSummary(year) + (el.electedAt ? ' · reviewed ' + CF.date(el.electedAt) : ''), href: '#/reports/method' },
      { key: 'file', title: filed ? 'Filed' : 'Download forms and file', done: !!filed, detail: filed ? 'Marked as filed on ' + CF.date(filed.filedAt) : 'Form 8949, Schedule D and the CPA package', href: '#/reports' }
    ];
    var doneCount = steps.filter(function (s) { return s.done; }).length;
    return { steps: steps, done: doneCount, total: steps.length, reviewCount: review.length, filed: !!filed, estimate: !steps[1].done || !steps[0].done };
  };

  T.snapshot = function (year) {
    var f = CF.db.filings[year]; if (!f) return null;
    if (!f.snapshot) {
      var c = T.compute(year);
      f.snapshot = { st: r2(c.totals.st - (f.driftSeed || 0)), lt: c.totals.lt, income: c.totals.income, proceeds: r2(c.totals.proceeds - (f.driftSeed ? 1180 : 0)), basis: c.totals.basis, method: c.method,
        disposals: c.disposals.map(function (d, i) { var x = { id: d.id, txId: d.txId, asset: d.asset, sold: d.sold, qty: d.qty, proceeds: d.proceeds, basis: d.basis, gain: d.gain, term: d.term, box: d.box }; if (f.driftSeed && i === 0) { x.gain = r2(x.gain - f.driftSeed); x.basis = r2(x.basis + f.driftSeed); } return x; }) };
      CF.save();
    }
    return f.snapshot;
  };
  T.drift = function (year) {
    var s = T.snapshot(year); if (!s) return null;
    var c = T.compute(year);
    var cur = c.totals;
    var rows = [['Short-term net', s.st, cur.st], ['Long-term net', s.lt, cur.lt], ['Ordinary income', s.income, cur.income], ['Total proceeds', s.proceeds, cur.proceeds]].map(function (r) { return { label: r[0], filed: r[1], now: r[2], diff: r2(r[2] - r[1]) }; });
    var lines = [];
    var filed = {}; (s.disposals || []).forEach(function (d) { filed[d.id] = d; });
    var now = {}; c.disposals.forEach(function (d) { now[d.id] = d; });
    Object.keys(filed).forEach(function (id) { var a = filed[id], b = now[id]; if (!b) lines.push({ id: id, change: 'REMOVED', asset: a.asset, sold: a.sold, before: a, after: null }); else if (Math.abs(a.gain - b.gain) > 0.009 || Math.abs(a.proceeds - b.proceeds) > 0.009 || a.term !== b.term) lines.push({ id: id, change: 'CHANGED', asset: a.asset, sold: a.sold, before: a, after: b }); });
    Object.keys(now).forEach(function (id) { if (!filed[id]) { var b = now[id]; lines.push({ id: id, change: 'ADDED', asset: b.asset, sold: b.sold, before: null, after: b }); } });
    lines.sort(function (x, y) { return x.sold < y.sold ? -1 : 1; });
    return { rows: rows, lines: lines, changed: rows.some(function (r) { return Math.abs(r.diff) >= 0.01; }) || lines.length > 0 };
  };

  T.otherCap = function (year) {
    var v = ((CF.db.taxProfile || {}).otherCap || {})[year];
    return v ? { st: Number(v.st) || 0, lt: Number(v.lt) || 0, entered: true } : { st: 0, lt: 0, entered: false };
  };
  T.carryover = function (year) {
    var tp = CF.db.taxProfile || {};
    var first = 2024;
    if (year <= first) return { st: Number(tp.carryoverST) || 0, lt: Number(tp.carryoverLT) || 0, source: 'MANUAL', fromYear: year - 1 };
    var ovr = (tp.carryoverOverride || {})[year];
    if (ovr) return { st: Number(ovr.st) || 0, lt: Number(ovr.lt) || 0, source: 'OVERRIDE', fromYear: year - 1 };
    var snap = CF.db.filings[year - 1] ? T.snapshot(year - 1) : null, src = snap ? 'AS_FILED' : 'AUTO';
    var prev = snap ? { st: snap.st, lt: snap.lt } : T.compute(year - 1).totals, cin = T.carryover(year - 1), oc = T.otherCap(year - 1);
    var netST = prev.st + oc.st - cin.st, netLT = prev.lt + oc.lt - cin.lt, total = netST + netLT;
    if (total >= 0) return { st: 0, lt: 0, source: src, fromYear: year - 1 };
    var limit = T.filingStatus(tp.filingStatus) === 'MARRIED_SEPARATE' ? 1500 : 3000;
    var D = Math.min(limit, -total);
    var stLoss = Math.max(0, -netST), ltGain = Math.max(0, netLT);
    var stCarry = Math.max(0, stLoss - ltGain - D);
    var dLeft = Math.max(0, D - Math.max(0, stLoss - ltGain));
    var ltLoss = Math.max(0, -netLT), stGain = Math.max(0, netST);
    var ltCarry = Math.max(0, ltLoss - stGain - dLeft);
    return { st: r2(stCarry), lt: r2(ltCarry), source: src, fromYear: year - 1 };
  };

  var BRACKETS = {
    SINGLE: [[11925, .10], [48475, .12], [103350, .22], [197300, .24], [250525, .32], [626350, .35], [Infinity, .37]],
    MARRIED_JOINT: [[23850, .10], [96950, .12], [206700, .22], [394600, .24], [501050, .32], [751600, .35], [Infinity, .37]],
    MARRIED_SEPARATE: [[11925, .10], [48475, .12], [103350, .22], [197300, .24], [250525, .32], [375800, .35], [Infinity, .37]],
    HEAD_OF_HOUSEHOLD: [[17000, .10], [64850, .12], [103350, .22], [197300, .24], [250500, .32], [626350, .35], [Infinity, .37]]
  };
  var LTCG = { SINGLE: [48350, 533400], MARRIED_JOINT: [96700, 600050], MARRIED_SEPARATE: [48350, 300000], HEAD_OF_HOUSEHOLD: [64750, 566700] };
  var STD = { SINGLE: 15750, MARRIED_JOINT: 31500, MARRIED_SEPARATE: 15750, HEAD_OF_HOUSEHOLD: 23625 };
  var NIIT = { SINGLE: 200000, MARRIED_JOINT: 250000, MARRIED_SEPARATE: 125000, HEAD_OF_HOUSEHOLD: 200000 };
  T.STATE_RATES = { CA: 9.3, NY: 6.85, NJ: 6.37, IL: 4.95, MA: 5, PA: 3.07, GA: 5.39, NC: 4.25, VA: 5.75, CO: 4.4, AZ: 2.5, OR: 8.75, MN: 7.85, WA: 0, TX: 0, FL: 0, NV: 0, TN: 0, WY: 0, SD: 0, AK: 0, NH: 0 };
  function ordTax(income, fs) { var b = BRACKETS[fs] || BRACKETS.SINGLE, tax = 0, prev = 0; for (var i = 0; i < b.length; i++) { var top = b[i][0]; if (income <= prev) break; tax += (Math.min(income, top) - prev) * b[i][1]; prev = top; } return tax; }
  function fullTax(ordinary, stNet, ltNet, collectibleLt, fs, limit) {
    var capNet = stNet + ltNet;
    var allowedLoss = capNet < 0 ? Math.max(capNet, -limit) : 0;
    var prefLt = capNet > 0 ? Math.max(0, Math.min(ltNet, capNet)) : 0;
    var coll = Math.max(0, Math.min(collectibleLt, prefLt)); prefLt -= coll;
    var agi = ordinary + (capNet > 0 ? capNet : allowedLoss);
    var taxable = Math.max(0, agi - (STD[fs] || STD.SINGLE));
    var ordPart = Math.max(0, taxable - prefLt - coll);
    var tax = ordTax(ordPart, fs);
    if (coll > 0) tax += Math.min(ordTax(ordPart + coll, fs) - ordTax(ordPart, fs), coll * 0.28);
    var th = LTCG[fs] || LTCG.SINGLE, base = ordPart + coll, lt = Math.max(0, Math.min(prefLt, taxable - base));
    var at0 = Math.max(0, Math.min(lt, th[0] - base)), at15 = Math.max(0, Math.min(lt - at0, th[1] - Math.max(base, th[0]))), at20 = Math.max(0, lt - at0 - at15);
    tax += at15 * 0.15 + at20 * 0.20;
    return { tax: tax, agi: agi, taxable: taxable };
  }
  T.estimate = function (totals, year) {
    var tp = CF.db.taxProfile || {};
    year = year || CF.year();
    var fs = BRACKETS[T.filingStatus(tp.filingStatus)] ? T.filingStatus(tp.filingStatus) : 'SINGLE';
    var otherKnown = tp.otherIncome != null && tp.otherIncome !== '';
    var other = Number(tp.otherIncome) || 0;
    var oc = T.otherCap(year);
    var limit = fs === 'MARRIED_SEPARATE' ? 1500 : 3000;
    var co = T.carryover(year);
    var stNet = totals.st + oc.st - co.st, ltNet = totals.lt + oc.lt - co.lt;
    var schedC = totals.scheduleC || 0, sched1 = totals.schedule1 != null ? totals.schedule1 : totals.income;
    var se = schedC > 400 ? r2(schedC * 0.9235 * 0.153) : 0;
    var ordinaryWith = other + sched1 + schedC - se / 2;
    var w = fullTax(ordinaryWith, stNet, ltNet, totals.collectibleLt || 0, fs, limit);
    var wo = fullTax(other, oc.st - co.st, oc.lt - co.lt, 0, fs, limit);
    var nii = Math.max(0, (stNet + ltNet > 0 ? stNet + ltNet : 0) + sched1);
    var niitWith = Math.max(0, Math.min(nii, w.agi - NIIT[fs])) * 0.038;
    var niitWo = 0;
    var income = Math.max(0, w.tax - wo.tax);
    var niit = r2(Math.max(0, niitWith - niitWo));
    var federal = r2(income + niit + se);
    var rate = T.STATE_RATES[tp.state] != null ? T.STATE_RATES[tp.state] : 5;
    var stateBase = Math.max(0, (stNet + ltNet > 0 ? stNet + ltNet : Math.max(stNet + ltNet, -limit)) + sched1 + schedC);
    var state = r2(stateBase * rate / 100);
    var lossUnused = stNet + ltNet < -limit;
    return { federal: federal, incomeTax: r2(income), niit: niit, se: se, state: state, stateRate: rate, total: r2(federal + state), filingStatus: fs, otherIncome: other, otherIncomeKnown: otherKnown, otherCapEntered: oc.entered, carryover: co, limit: limit, lossCarried: lossUnused ? r2(-(stNet + ltNet) - limit) : 0, marginalNote: 'Difference in tax with and without your crypto activity, ' + year + ' brackets' };
  };
  T.estimateTax = function (totals, year) { return T.estimate(totals, year).federal; };

  T.digitalAssetAnswer = function (year) {
    var c = T.compute(year);
    var reasons = [];
    if (c.disposals.length) reasons.push(c.disposals.length + ' sales, swaps or spends');
    if (c.income.length) reasons.push(c.income.length + ' rewards or other income events');
    if (c.giftsSent.length) reasons.push(c.giftsSent.length + ' gifts sent');
    if (c.donations.length) reasons.push(c.donations.length + ' donations');
    return { answer: reasons.length ? 'Yes' : 'No', reasons: reasons, note: reasons.length ? 'You received digital assets as a reward or payment, or sold, exchanged or otherwise disposed of digital assets in ' + year + '.' : 'Only buying with US dollars or moving between your own wallets does not require a Yes.' };
  };

  T.washSales = function (year) {
    var c = T.compute(year);
    var buys = T.effective().filter(function (t) { return t.direction === 'IN' && (t.category === 'TRADE' || t.category === 'LP_WITHDRAW'); });
    var out = [];
    c.disposals.filter(function (d) { return d.gain < 0 && d.kind === 'SALE'; }).forEach(function (d) {
      var s = Date.parse(d.sold);
      var re = buys.filter(function (b) { return b.asset === d.asset && Math.abs(Date.parse(b.date) - s) <= 30 * DAY && b.id !== d.txId; });
      if (!re.length) return;
      var reQty = re.reduce(function (x, b) { return x + b.amount; }, 0);
      var share = Math.min(1, reQty / d.qty);
      out.push({ disposal: d, repurchases: re, wouldDisallow: r2(-d.gain * share) });
    });
    return out;
  };

  T.foreignAccounts = function (year) {
    var accs = CF.db.accounts.filter(function (a) { return a.foreign || T.FOREIGN[a.provider]; });
    if (!accs.length) return { accounts: [], aggregateMax: 0 };
    var months = []; for (var m = 1; m <= 12; m++) months.push(new Date(Date.UTC(year, m, 0, 23, 59)).toISOString());
    var series = months.filter(function (iso) { return iso <= CF.NOW || year < 2026; }).map(function (iso) { var h = T.holdingsAt(iso); return { iso: iso, h: h }; });
    var aggMax = 0;
    series.forEach(function (s) { var tot = 0; accs.forEach(function (a) { tot += s.h.filter(function (x) { return x.accountId === a.id; }).reduce(function (q, x) { return q + x.value; }, 0); }); aggMax = Math.max(aggMax, tot); });
    var rows = accs.map(function (a) {
      var vals = series.map(function (s) { return s.h.filter(function (x) { return x.accountId === a.id; }).reduce(function (q, x) { return q + x.value; }, 0); });
      return { accountId: a.id, name: a.name, location: T.FOREIGN[a.provider] || 'Outside the US', max: r2(Math.max.apply(null, vals.concat([0]))), yearEnd: r2(vals.length ? vals[vals.length - 1] : 0) };
    });
    return { accounts: rows, aggregateMax: r2(aggMax), fbar: aggMax > 10000, form8938Single: 50000, months: series.length };
  };
})();
