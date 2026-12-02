(function () {
  var seed = 7341;
  function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
  function hex(n) { var s = ''; for (var i = 0; i < n; i++) s += '0123456789abcdef'[Math.floor(rnd() * 16)]; return s; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function r6(v) { return Math.round(v * 1e6) / 1e6; }

  var anchors = {
    BTC:  [42000, 61000, 96000, 108000, 94000, 91500],
    ETH:  [2300, 3300, 3400, 2600, 3300, 3180],
    WETH: [2300, 3300, 3400, 2600, 3300, 3180],
    SOL:  [98, 145, 190, 155, 205, 176],
    USDC: [1, 1, 1, 1, 1, 1],
    ARB:  [1.9, 0.75, 0.82, 0.41, 0.52, 0.38],
    XTZ:  [1.05, 0.72, 1.3, 0.78, 0.9, 0.68],
    LINK: [15, 13, 22, 14, 19, 16.4],
    UNI:  [6.5, 8.2, 13, 7.6, 10.4, 8.9],
    OP:   [3.4, 1.7, 1.9, 0.72, 0.9, 0.61],
    AVAX: [36, 25, 37, 19, 24, 17.8]
  };
  var anchorDays = [0, 182, 366, 547, 731, 1050];
  var T0 = Date.UTC(2024, 0, 1);
  function dayOf(iso) { return (Date.parse(iso) - T0) / 86400000; }
  function priceAt(asset, iso) {
    var a = anchors[asset]; if (!a) return 1;
    var d = Math.max(0, dayOf(iso));
    for (var i = 0; i < anchorDays.length - 1; i++) {
      if (d <= anchorDays[i + 1]) {
        var t = (d - anchorDays[i]) / (anchorDays[i + 1] - anchorDays[i]);
        var base = a[i] + (a[i + 1] - a[i]) * t;
        var wiggle = asset === 'USDC' ? 1 : 1 + Math.sin(d / 9 + asset.length) * 0.035;
        return base * wiggle;
      }
    }
    return a[a.length - 1];
  }
  function iso(day, h) { return new Date(T0 + day * 86400000 + (h == null ? Math.floor(rnd() * 20 + 2) : h) * 3600000 + Math.floor(rnd() * 59) * 60000).toISOString(); }

  var accounts = [
    { id: 'a1', name: 'Coinbase', kind: 'EXCHANGE', provider: 'COINBASE', broker1099: true, chain: null, address: null, status: 'OK', lastSync: '2026-11-23T08:12:00Z', connectedAt: '2024-01-05T10:00:00Z', method: 'API' },
    { id: 'a2', name: 'Kraken', kind: 'EXCHANGE', provider: 'KRAKEN', broker1099: true, chain: null, address: null, status: 'OK', lastSync: '2026-11-23T07:40:00Z', connectedAt: '2024-02-10T10:00:00Z', method: 'API', keyPerms: ['READ', 'TRADE'], keyCreatedAt: '2024-02-10T10:00:00Z', keyLast4: '4C2A' },
    { id: 'a3', name: 'MetaMask', kind: 'WALLET', provider: null, broker1099: false, chain: 'ETHEREUM', address: '0x8f3c' + hex(32) + 'a91e', status: 'SYNCING', lastSync: '2026-11-23T09:02:00Z', connectedAt: '2024-03-02T10:00:00Z', method: 'ADDRESS' },
    { id: 'a4', name: 'Ledger — Bitcoin', kind: 'WALLET', provider: null, broker1099: false, chain: 'BITCOIN', address: 'bc1q' + hex(34), status: 'OK', lastSync: '2026-11-22T21:15:00Z', connectedAt: '2024-03-20T10:00:00Z', method: 'ADDRESS' },
    { id: 'a5', name: 'Arbitrum wallet', kind: 'WALLET', provider: null, broker1099: false, chain: 'ARBITRUM', address: '0x41d0' + hex(32) + '7c02', status: 'ERROR', lastSync: '2026-11-20T16:30:00Z', connectedAt: '2024-06-11T10:00:00Z', method: 'ADDRESS', error: 'The Arbitrum explorer rate-limited our requests (HTTP 429). We will retry automatically.' },
    { id: 'a6', name: 'Bybit', kind: 'EXCHANGE', provider: 'BYBIT', broker1099: false, chain: null, address: null, status: 'OK', lastSync: '2026-10-02T12:00:00Z', connectedAt: '2024-09-01T10:00:00Z', method: 'CSV', csvFile: 'bybit_trades_2024-2026.csv' }
  ];

  var txs = [];
  var n = 1;
  function add(t) {
    t.id = 't' + (n++);
    var p = t.priceUsd === null ? null : (t.priceUsd != null ? t.priceUsd : r2(priceAt(t.asset, t.date)));
    t.priceUsd = p;
    t.valueUsd = p === null ? null : r2(p * t.amount);
    t.feeUsd = t.feeUsd || 0;
    t.note = t.note || '';
    t.status = t.status || 'CONFIRMED';
    t.hash = t.hash || null;
    txs.push(t);
    return t;
  }
  function buy(acc, asset, day, usd) { var amt = r6(usd / priceAt(asset, iso(day, 12))); return add({ accountId: acc, date: iso(day), type: 'BUY', category: 'TRADE', direction: 'IN', asset: asset, amount: amt, counterAsset: 'USD', feeUsd: r2(usd * 0.006) }); }
  function sell(acc, asset, day, amt, extra) { var t = { accountId: acc, date: iso(day), type: 'SELL', category: 'TRADE', direction: 'OUT', asset: asset, amount: r6(amt), counterAsset: 'USD' }; t.feeUsd = r2(amt * priceAt(asset, iso(day, 12)) * 0.006); for (var k in (extra || {})) t[k] = extra[k]; return add(t); }
  function income(acc, asset, day, amt, cat, extra) { var t = { accountId: acc, date: iso(day), type: cat, category: cat, direction: 'IN', asset: asset, amount: r6(amt) }; for (var k in (extra || {})) t[k] = extra[k]; return add(t); }
  function transfer(from, to, asset, day, amt, opts) {
    opts = opts || {};
    var h = from === 'a4' || to === 'a4' ? hex(64) : '0x' + hex(64);
    var out = add({ accountId: from, date: iso(day, 14), type: 'WITHDRAWAL', category: 'TRANSFER', direction: 'OUT', asset: asset, amount: r6(amt), feeUsd: r2(1 + rnd() * 6), hash: h });
    if (opts.unmatched) { out.transferMatch = null; out.toAddress = opts.toAddress || null; return out; }
    var inn = add({ accountId: to, date: new Date(Date.parse(out.date) + (opts.delayMin || 18) * 60000).toISOString(), type: 'DEPOSIT', category: 'TRANSFER', direction: 'IN', asset: asset, amount: r6(amt - (opts.netFee || 0)), hash: h });
    out.transferMatch = inn.id; inn.transferMatch = out.id;
    if (opts.suggested) { out.matchState = 'SUGGESTED'; inn.matchState = 'SUGGESTED'; }
    else { out.matchState = 'MATCHED'; inn.matchState = 'MATCHED'; }
    return out;
  }

  [12, 40, 75, 110, 150, 205, 260, 330, 390, 455, 520, 600, 690, 760, 820, 880].forEach(function (d, i) { buy('a1', 'BTC', d, 900 + (i % 4) * 650); });
  [8, 33, 64, 98, 140, 190, 240, 300, 370, 430, 500, 580, 650, 720, 790, 860, 930].forEach(function (d, i) { buy('a1', 'ETH', d, 700 + (i % 5) * 420); });
  [20, 90, 170, 260, 410, 560, 740].forEach(function (d, i) { buy('a1', 'SOL', d, 500 + i * 120); });
  [55, 160, 420].forEach(function (d) { buy('a1', 'LINK', d, 800); });
  sell('a1', 'BTC', 352, 0.021); sell('a1', 'ETH', 365, 0.62); sell('a1', 'SOL', 371, 6.5);
  sell('a1', 'BTC', 541, 0.018); sell('a1', 'ETH', 548, 0.9); sell('a1', 'LINK', 612, 60);
  sell('a1', 'ETH', 742, 0.55); sell('a1', 'BTC', 766, 0.012); sell('a1', 'SOL', 801, 5.2);
  sell('a1', 'ETH', 845, 0.7); sell('a1', 'BTC', 903, 0.015); sell('a1', 'SOL', 940, 4.1); sell('a1', 'LINK', 955, 35);
  for (var d1 = 30; d1 < 1050; d1 += 30) income('a1', 'ETH', d1, 0.0042 + rnd() * 0.0015, 'STAKING_REWARD');
  for (var d2 = 45; d2 < 1050; d2 += 45) income('a1', 'SOL', d2, 0.18 + rnd() * 0.08, 'STAKING_REWARD');

  [45, 120, 200, 290, 380, 470, 560, 650, 740, 830, 920].forEach(function (d, i) { buy('a2', 'BTC', d, 1200 + (i % 3) * 900); });
  [70, 230, 480, 700].forEach(function (d) { buy('a2', 'XTZ', d, 600); });
  [100, 350, 610].forEach(function (d) { buy('a2', 'ETH', d, 1500); });
  sell('a2', 'BTC', 377, 0.03); sell('a2', 'XTZ', 455, 300); sell('a2', 'ETH', 640, 0.4);
  sell('a2', 'BTC', 812, 0.024); sell('a2', 'XTZ', 870, 250); sell('a2', 'BTC', 960, 0.02);
  buy('a2', 'SOL', 735, 1800); sell('a2', 'SOL', 900, 4.2); buy('a1', 'LINK', 745, 1200); sell('a1', 'LINK', 1010, 70);
  for (var d3 = 60; d3 < 1050; d3 += 60) income('a2', 'XTZ', d3, 4 + rnd() * 2, 'STAKING_REWARD');

  transfer('a1', 'a3', 'ETH', 85, 1.1); transfer('a1', 'a3', 'ETH', 310, 0.8); transfer('a1', 'a3', 'ETH', 610, 0.6, { suggested: true, delayMin: 95 });
  transfer('a2', 'a4', 'BTC', 210, 0.05); transfer('a2', 'a4', 'BTC', 505, 0.04); transfer('a2', 'a4', 'BTC', 790, 0.035);
  transfer('a1', 'a5', 'ETH', 170, 0.6); transfer('a3', 'a5', 'ETH', 640, 0.3);
  transfer('a1', 'a6', 'BTC', 260, 0.02);
  transfer('a3', null, 'ETH', 905, 0.45, { unmatched: true, toAddress: '0x5e1d9a07b3f24c18e6d05a92f7c3b81d4e60c7a4' });
  add({ accountId: 'a4', date: iso(980, 16), type: 'DEPOSIT', category: 'TRANSFER', direction: 'IN', asset: 'BTC', amount: 0.012, hash: hex(64), transferMatch: null, fromAddress: 'bc1qm4x7ts9d2kq0vj5h8w3ryf6lz2c9pn07ehdu4a' });

  [95, 260, 470, 690, 880].forEach(function (d, i) { add({ accountId: 'a3', date: iso(d), type: 'SWAP', category: 'TRADE', direction: 'OUT', asset: 'ETH', amount: r6(0.12 + i * 0.03), counterAsset: i % 2 ? 'USDC' : 'UNI', feeUsd: r2(4 + rnd() * 9), hash: '0x' + hex(64) }); });
  [96, 471, 881].forEach(function (d) { add({ accountId: 'a3', date: iso(d), type: 'SWAP', category: 'TRADE', direction: 'IN', asset: 'UNI', amount: r6(30 + rnd() * 20), hash: '0x' + hex(64) }); });
  [261, 691].forEach(function (d) { add({ accountId: 'a3', date: iso(d), type: 'SWAP', category: 'TRADE', direction: 'IN', asset: 'USDC', amount: r2(380 + rnd() * 200), hash: '0x' + hex(64) }); });
  add({ accountId: 'a3', date: iso(702), type: 'CONTRACT_INTERACTION', category: 'UNKNOWN', direction: 'OUT', asset: 'USDC', amount: 250, hash: '0x' + hex(64), note: 'Contract 0x7a25…488D' });
  add({ accountId: 'a3', date: iso(915), type: 'CONTRACT_INTERACTION', category: 'UNKNOWN', direction: 'IN', asset: 'ETH', amount: 0.09, hash: '0x' + hex(64), note: 'Contract 0xC36442…FE88' });
  add({ accountId: 'a3', date: iso(948), type: 'CONTRACT_INTERACTION', category: 'UNKNOWN', direction: 'OUT', asset: 'UNI', amount: 22, hash: '0x' + hex(64), note: 'Contract 0x1F98…F984' });
  add({ accountId: 'a3', date: iso(980), type: 'SPEND', category: 'EXPENSE', direction: 'OUT', asset: 'ETH', amount: 0.05, hash: '0x' + hex(64), note: 'Payment — domain renewal' });

  income('a5', 'ARB', 78, 1250, 'AIRDROP', { hash: '0x' + hex(64) });
  add({ accountId: 'a5', date: iso(300), type: 'SWAP', category: 'TRADE', direction: 'OUT', asset: 'ARB', amount: 600, counterAsset: 'ETH', hash: '0x' + hex(64) });
  add({ accountId: 'a5', date: iso(300, 23), type: 'SWAP', category: 'TRADE', direction: 'IN', asset: 'ETH', amount: 0.14, hash: '0x' + hex(64) });
  add({ accountId: 'a5', date: iso(820), type: 'SWAP', category: 'TRADE', direction: 'OUT', asset: 'ARB', amount: 400, counterAsset: 'USDC', hash: '0x' + hex(64), priceUsd: null });
  income('a5', 'ARB', 870, 85, 'AIRDROP', { hash: '0x' + hex(64), priceUsd: null });

  [255, 300, 420, 520, 640, 760].forEach(function (d, i) { buy('a6', i % 2 ? 'OP' : 'AVAX', d, 700 + i * 90); });
  sell('a6', 'AVAX', 610, 18); sell('a6', 'OP', 700, 300); sell('a6', 'AVAX', 905, 12, { priceUsd: null });
  income('a6', 'USDC', 640, 42.5, 'INCOME', { note: 'Bybit Earn interest' });

  function link(outT, inT) { outT.swapWith = inT.id; inT.swapWith = outT.id; }
  var swOut = txs.filter(function (t) { return t.type === 'SWAP' && t.direction === 'OUT'; });
  swOut.forEach(function (o) {
    var i = txs.find(function (t) { return t.type === 'SWAP' && t.direction === 'IN' && t.accountId === o.accountId && !t.swapWith && t.asset === o.counterAsset && Math.abs(Date.parse(t.date) - Date.parse(o.date)) < 3 * 86400000; });
    if (i) link(o, i);
    if (o.accountId === 'a3' && o.asset === 'ETH' && o.feeUsd) { o.feeAsset = 'ETH'; o.feeAmount = r6(o.feeUsd / priceAt('ETH', o.date)); }
  });
  add({ accountId: 'a3', date: iso(400, 15), type: 'DEPOSIT', category: 'GIFT_RECEIVED', direction: 'IN', asset: 'ETH', amount: 0.25, donorBasisUsd: 410, donorAcquiredAt: '2021-06-02T12:00:00Z', fromAddress: '0x2b6e0f1d93c45a7e8b1c0d2f4a6e8c9b1d3f5a70', note: 'Gift from Sam (sister)' });
  add({ accountId: 'a1', date: iso(700, 11), type: 'DEPOSIT', category: 'INHERITANCE', direction: 'IN', asset: 'BTC', amount: 0.04, note: 'Inherited from estate of R. Morgan · date of death value' });
  var wo = add({ accountId: 'a3', date: iso(725, 13), type: 'WRAP', category: 'WRAP', direction: 'OUT', asset: 'ETH', amount: 0.3, hash: '0x' + hex(64), note: 'WETH contract 0xC02a…6Cc2' });
  var wi = add({ accountId: 'a3', date: new Date(Date.parse(wo.date) + 60000).toISOString(), type: 'WRAP', category: 'WRAP', direction: 'IN', asset: 'WETH', amount: 0.3, hash: wo.hash });
  link(wo, wi);
  add({ accountId: 'a3', date: iso(730, 10), type: 'LEND', category: 'LEND', direction: 'OUT', asset: 'USDC', amount: 200, hash: '0x' + hex(64), note: 'Aave v3 deposit' });
  add({ accountId: 'a3', date: iso(900, 10), type: 'LEND_RETURN', category: 'LEND_RETURN', direction: 'IN', asset: 'USDC', amount: 206.4, hash: '0x' + hex(64), note: 'Aave v3 withdrawal incl. interest' });
  add({ accountId: 'a6', date: iso(650, 9), type: 'FUTURES_PNL', category: 'DERIVATIVE_PNL', direction: 'IN', asset: 'USDC', amount: 420, contract: 'BTCUSDT perpetual', note: 'Realized P&L' });
  add({ accountId: 'a6', date: iso(800, 9), type: 'FUTURES_PNL', category: 'DERIVATIVE_PNL', direction: 'OUT', asset: 'USDC', amount: 180, contract: 'ETHUSDT perpetual', note: 'Realized P&L' });
  var nb = add({ accountId: 'a3', date: iso(600, 18), type: 'SWAP', category: 'TRADE', direction: 'OUT', asset: 'ETH', amount: 0.4, counterAsset: 'AZUKI-4410', hash: '0x' + hex(64), note: 'OpenSea purchase' });
  var nn = add({ accountId: 'a3', date: new Date(Date.parse(nb.date) + 30000).toISOString(), type: 'SWAP', category: 'TRADE', direction: 'IN', asset: 'AZUKI-4410', amount: 1, priceUsd: nb.valueUsd, collectible: true, isNft: true, hash: nb.hash });
  link(nb, nn);
  var ns = add({ accountId: 'a3', date: iso(1000, 19), type: 'SWAP', category: 'TRADE', direction: 'OUT', asset: 'AZUKI-4410', amount: 1, counterAsset: 'ETH', collectible: true, isNft: true, priceUsd: r2(priceAt('ETH', iso(1000, 12)) * 0.52), hash: '0x' + hex(64), note: 'OpenSea sale' });
  var nr = add({ accountId: 'a3', date: new Date(Date.parse(ns.date) + 30000).toISOString(), type: 'SWAP', category: 'TRADE', direction: 'IN', asset: 'ETH', amount: 0.52, hash: ns.hash });
  link(ns, nr);
  add({ accountId: 'a1', date: iso(950, 16), type: 'WITHDRAWAL', category: 'DONATION', direction: 'OUT', asset: 'BTC', amount: 0.01, recipient: 'GiveDirectly (EIN 27-1661997)', note: 'Charitable donation' });
  for (var d5 = 250; d5 < 1050; d5 += 120) income('a4', 'BTC', d5, 0.0009, 'MINING_REWARD', { note: 'Home miner payout' });
  add({ accountId: 'a1', date: '2026-07-09T18:20:00Z', type: 'WITHDRAWAL', category: 'THEFT', direction: 'OUT', asset: 'ETH', amount: 0.08, hash: '0x5f3c9a1e7b2d4c6f8a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f', note: 'Account compromised after a phishing login', theftRecoveryPending: true });
  txs.sort(function (a, b) { return a.date < b.date ? -1 : 1; });

  var users = [
    { id: 'u1', firstName: 'Alex', lastName: 'Morgan', email: 'alex.morgan@example.com', role: 'ADMIN', enabled: true, plan: 'STANDARD', source: 'EMAIL_PASSWORD', jurisdiction: 'US', filingStatus: 'SINGLE', wallets: 6, transactions: 0, createdAt: '2024-01-05T09:00:00Z', lastLogin: '2026-11-23T08:00:00Z' },
    { id: 'u2', firstName: 'Priya', lastName: 'Nair', email: 'priya.nair@example.com', role: 'USER', enabled: true, plan: 'PROFESSIONAL', source: 'GOOGLE', jurisdiction: 'US', wallets: 9, transactions: 3912, createdAt: '2024-02-19T09:00:00Z', lastLogin: '2026-11-21T14:00:00Z' },
    { id: 'u3', firstName: 'Daniel', lastName: 'Okafor', email: 'd.okafor@example.com', role: 'USER', enabled: true, plan: 'BASIC', source: 'EMAIL_PASSWORD', jurisdiction: 'GB', wallets: 3, transactions: 412, createdAt: '2024-04-02T09:00:00Z', lastLogin: '2026-11-19T10:00:00Z' },
    { id: 'u4', firstName: 'Sofia', lastName: 'Lindqvist', email: 'sofia.l@example.com', role: 'USER', enabled: false, plan: 'FREE', source: 'EMAIL_PASSWORD', jurisdiction: 'SE', wallets: 1, transactions: 64, createdAt: '2024-05-11T09:00:00Z', lastLogin: '2026-08-02T10:00:00Z' },
    { id: 'u5', firstName: 'Marcus', lastName: 'Chen', email: 'marcus.chen@example.com', role: 'USER', enabled: true, plan: 'ADVANCED', source: 'GOOGLE', jurisdiction: 'US', wallets: 14, transactions: 17880, createdAt: '2024-06-30T09:00:00Z', lastLogin: '2026-11-22T18:00:00Z' },
    { id: 'u6', firstName: 'Hannah', lastName: 'Weber', email: 'h.weber@example.com', role: 'USER', enabled: true, plan: 'STANDARD', source: 'EMAIL_PASSWORD', jurisdiction: 'DE', wallets: 4, transactions: 1103, createdAt: '2024-08-14T09:00:00Z', lastLogin: '2026-11-20T08:00:00Z' },
    { id: 'u7', firstName: 'Omar', lastName: 'Haddad', email: 'omar.haddad@example.com', role: 'ADMIN', enabled: true, plan: 'PREMIUM', source: 'EMAIL_PASSWORD', jurisdiction: 'US', wallets: 22, transactions: 64210, createdAt: '2024-09-03T09:00:00Z', lastLogin: '2026-11-23T06:00:00Z' },
    { id: 'u8', firstName: 'Lena', lastName: 'Moreau', email: 'lena.moreau@example.com', role: 'USER', enabled: true, plan: 'FREE', source: 'GOOGLE', jurisdiction: 'FR', wallets: 2, transactions: 88, createdAt: '2025-01-21T09:00:00Z', lastLogin: '2026-11-10T09:00:00Z' },
    { id: 'u9', firstName: 'Ravi', lastName: 'Patel', email: 'ravi.patel@example.com', role: 'USER', enabled: true, plan: 'BASIC', source: 'EMAIL_PASSWORD', jurisdiction: 'CA', wallets: 5, transactions: 455, createdAt: '2025-03-09T09:00:00Z', lastLogin: '2026-11-18T09:00:00Z' },
    { id: 'u10', firstName: 'Grace', lastName: 'Kim', email: 'grace.kim@example.com', role: 'USER', enabled: true, plan: 'STANDARD', source: 'EMAIL_PASSWORD', jurisdiction: 'US', wallets: 7, transactions: 1377, createdAt: '2025-06-17T09:00:00Z', lastLogin: '2026-11-23T07:30:00Z' }
  ];
  users[0].transactions = txs.length;

  window.CF_SEED = {
    version: 7,
    session: null,
    ui: { year: 2026, workspace: 'self', dismissedAnnouncement: false },
    anchors: anchors, anchorDays: anchorDays,
    users: users,
    currentUserId: 'u1',
    accounts: accounts,
    transactions: txs,
    resolutions: {},
    lotOverrides: {},
    lotOverrideMeta: {},
    rules: [],
    safeHarbor: { rule: 'FIFO', method: 'RULE', confirmedAt: '2025-01-02T10:00:00Z', confirmedBy: 'Alex Morgan' },
    knownAddresses: [
      { id: 'k1', label: 'Trezor — Ethereum', chain: 'ETHEREUM', address: '0x9b27c4e815a03fd6b2e97a1c50d8f36e2ba704fd', addedAt: '2025-02-14T10:00:00Z' }
    ],
    standingOrders: [
      { id: 'so1', accountId: 'a1', method: 'HIFO', effectiveFrom: '2026-03-01T00:00:00Z', recordedAt: '2026-03-01T09:12:00Z', recordedBy: 'Alex Morgan', brokerNotified: false, note: 'Sell the highest-cost lots first on Coinbase.' }
    ],
    elections: {
      2024: { method: 'FIFO', scope: 'UNIVERSAL', electedAt: '2025-03-02T10:00:00Z' },
      2025: { method: 'FIFO', scope: 'WALLET', electedAt: '2026-01-02T10:00:00Z', safeHarbor: { done: true, at: '2025-01-01', note: 'Unused basis allocated to wallets under the Rev. Proc. 2024-28 safe harbor.' } },
      2026: { method: 'FIFO', scope: 'WALLET', electedAt: null }
    },
    filings: {
      2024: { filedAt: '2025-04-08T15:00:00Z', snapshot: null, driftSeed: 0 },
      2025: { filedAt: '2026-04-11T15:00:00Z', snapshot: null, driftSeed: 412.38 }
    },
    taxProfile: { country: 'US', state: 'CA', filingStatus: 'SINGLE', carryoverST: 0, carryoverLT: 0, nameOnForms: 'Alex Morgan', otherIncome: 85000, businessIncome: {} },
    workspaces: [
      { id: 'self', name: 'Alex Morgan', kind: 'Personal', access: 'OWNER' },
      { id: 'c1', name: 'Priya Nair', kind: 'Client', access: 'EDIT', status: '12 items to review' },
      { id: 'c2', name: 'Okafor Holdings LLC', kind: 'Client', access: 'VIEW_ONLY', status: 'Ready to file' }
    ],
    plans: [
      { id: 'FREE', name: 'Free', desc: 'Try it out with limited transactions.', price: 0, limit: 100, features: ['Up to 100 transactions', 'Unlimited accounts', 'Tax summary'] },
      { id: 'BASIC', name: 'Basic', desc: 'For casual crypto users.', price: 25, limit: 500, features: ['Up to 500 transactions', 'Form 8949 & Schedule D', 'All cost basis methods'] },
      { id: 'STANDARD', name: 'Standard', desc: 'For regular traders.', price: 55, limit: 1500, popular: true, features: ['Up to 1,500 transactions', '1099-DA reconciliation', 'Priority support'] },
      { id: 'PROFESSIONAL', name: 'Professional', desc: 'For active traders.', price: 80, limit: 5000, features: ['Up to 5,000 transactions', 'CPA package export', 'Priority support'] },
      { id: 'ADVANCED', name: 'Advanced', desc: 'For high-volume traders.', price: 150, limit: 20000, features: ['Up to 20,000 transactions', 'CPA package export', 'Priority support'] },
      { id: 'PREMIUM', name: 'Premium', desc: 'For professionals & businesses.', price: 320, limit: 100000, features: ['Up to 100,000 transactions', 'Client workspaces', 'Dedicated support'] }
    ],
    subscription: { plan: 'STANDARD', status: 'ACTIVE', renewsAt: '2027-01-05', cancelAtPeriodEnd: false, card: 'Visa ending 4242', billingEmail: 'alex.morgan@example.com', invoices: [
      { id: 'INV-0193', date: '2026-01-05', amount: 55, status: 'Paid' }, { id: 'INV-0102', date: '2025-01-05', amount: 25, status: 'Paid' }
    ] },
    exchanges: [
      { id: 'COINBASE', name: 'Coinbase', broker1099: true, fields: ['API key name', 'Private key'] },
      { id: 'KRAKEN', name: 'Kraken', broker1099: true, fields: ['API key', 'Private key'] },
      { id: 'BINANCE', name: 'Binance', broker1099: false, fields: ['API key', 'API secret'] },
      { id: 'KUCOIN', name: 'KuCoin', broker1099: false, fields: ['API key', 'API secret', 'API passphrase'] }
    ],
    blockchains: ['Ethereum', 'Bitcoin', 'Polygon', 'Arbitrum', 'Optimism', 'Base', 'Avalanche', 'Scroll', 'Sui', 'NEAR', 'Tezos', 'Internet Computer', 'LUKSO', 'Fuse', 'PulseChain', 'Zora'],
    team: [
      { id: 'm1', email: 'cpa@morganandco.example', name: 'Morgan & Co. CPAs', access: 'VIEW_EXPORT', status: 'ACTIVE', since: '2026-02-10T10:00:00Z' },
      { id: 'm2', email: 'partner@example.com', name: null, access: 'VIEW_ONLY', status: 'PENDING', since: '2026-11-19T10:00:00Z' }
    ],
    activity: [
      { at: '2026-11-23T09:02:00Z', who: 'System', what: 'Started syncing MetaMask' },
      { at: '2026-11-20T16:30:00Z', who: 'System', what: 'Arbitrum wallet sync failed (rate limited)' },
      { at: '2026-11-18T11:20:00Z', who: 'Alex Morgan', what: 'Recategorized 3 transactions as Staking reward' },
      { at: '2026-04-11T15:00:00Z', who: 'Alex Morgan', what: 'Marked tax year 2025 as filed' },
      { at: '2026-03-28T10:05:00Z', who: 'Morgan & Co. CPAs', what: 'Downloaded the 2025 CPA package' }
    ],
    announcements: [
      { id: 'n1', message: '2026 Form 1099-DA: brokers will report cost basis for assets bought on or after Jan 1, 2026. We will match your forms automatically when they arrive.', type: 'INFO', active: true, createdAt: '2026-11-15T09:00:00Z', expiresAt: '2027-04-15T00:00:00Z' },
      { id: 'n2', message: 'Scheduled maintenance Sunday 02:00–03:00 UTC. Syncs resume automatically.', type: 'WARNING', active: false, createdAt: '2026-10-28T09:00:00Z', expiresAt: '2026-11-02T00:00:00Z' }
    ],
    syncJobs: [
      { id: 'j1', user: 'alex.morgan@example.com', account: 'MetaMask', type: 'ACCOUNT_SYNC', status: 'RUNNING', startedAt: '2026-11-23T09:02:00Z', durationSec: null, progress: 62, error: null },
      { id: 'j2', user: 'marcus.chen@example.com', account: 'Binance', type: 'ACCOUNT_SYNC', status: 'COMPLETED', startedAt: '2026-11-23T08:47:00Z', durationSec: 184, progress: 100, error: null },
      { id: 'j3', user: 'alex.morgan@example.com', account: 'Arbitrum wallet', type: 'ACCOUNT_SYNC', status: 'FAILED', startedAt: '2026-11-20T16:30:00Z', durationSec: 45, progress: 31, error: 'Explorer API returned 429 Too Many Requests' },
      { id: 'j4', user: 'system', account: '—', type: 'PRICE_ENRICHMENT', status: 'COMPLETED', startedAt: '2026-11-23T06:00:00Z', durationSec: 912, progress: 100, error: null },
      { id: 'j5', user: 'priya.nair@example.com', account: 'Kraken', type: 'ACCOUNT_SYNC', status: 'QUEUED', startedAt: null, durationSec: null, progress: 0, error: null },
      { id: 'j6', user: 'h.weber@example.com', account: 'Polygon wallet', type: 'ACCOUNT_SYNC', status: 'COMPLETED', startedAt: '2026-11-22T22:10:00Z', durationSec: 77, progress: 100, error: null }
    ]
  };
  window.CF_PRICE = priceAt;
})();
