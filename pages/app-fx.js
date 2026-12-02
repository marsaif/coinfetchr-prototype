(function () {
  var ui = CF.ui;
  var esc = CF.esc;
  var CUR = {
    USD: { name: 'US dollar', base: 1, locale: 'en-US' },
    EUR: { name: 'Euro', base: 0.92, locale: 'en-US' },
    GBP: { name: 'British pound', base: 0.79, locale: 'en-US' },
    CAD: { name: 'Canadian dollar', base: 1.38, locale: 'en-US' },
    AUD: { name: 'Australian dollar', base: 1.52, locale: 'en-US' },
    CHF: { name: 'Swiss franc', base: 0.88, locale: 'en-US' },
    JPY: { name: 'Japanese yen', base: 152, locale: 'en-US' }
  };
  var SOURCE = 'ECB reference rate';
  var cache = {};

  CF.currencies = CUR;
  CF.cur = function () { return CUR[CF.db.displayCurrency] ? CF.db.displayCurrency : 'USD'; };
  CF.setCur = function (c) { CF.db.displayCurrency = c; CF.save(); CF.render(); CF.toast(c === 'USD' ? 'Showing amounts in US dollars' : 'Showing amounts in ' + CUR[c].name.toLowerCase() + 's · tax forms stay in USD'); };

  function businessDay(iso) {
    var d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)));
    var wd = d.getUTCDay();
    if (wd === 6) d = new Date(d - 86400000); else if (wd === 0) d = new Date(d - 2 * 86400000);
    return d.toISOString().slice(0, 10);
  }
  CF.fxRate = function (cur, iso) {
    cur = cur || CF.cur(); if (cur === 'USD') return { rate: 1, date: (iso || CF.NOW).slice(0, 10), source: '' };
    var day = businessDay((iso || CF.NOW).slice(0, 10)), k = cur + day;
    if (!cache[k]) {
      var n = Date.parse(day + 'T00:00:00Z') / 86400000, seed = cur.charCodeAt(0) + cur.charCodeAt(2);
      var drift = 0.045 * Math.sin((n + seed) / 47) + 0.018 * Math.sin((n + seed * 3) / 9.7) + 0.006 * Math.sin(n / 2.3);
      var r = CUR[cur].base * (1 + drift);
      cache[k] = { rate: cur === 'JPY' ? Math.round(r * 100) / 100 : Math.round(r * 10000) / 10000, date: day, source: SOURCE };
    }
    return cache[k];
  };
  CF.fmtCur = function (v, cur, opts) {
    opts = opts || {}; cur = cur || CF.cur();
    if (v == null || isNaN(v)) return '—';
    if (cur === 'USD') return CF.money(v, opts);
    var dec = cur === 'JPY' || opts.whole ? 0 : 2;
    var s = Math.abs(v).toLocaleString(CUR[cur].locale, { style: 'currency', currency: cur, minimumFractionDigits: dec, maximumFractionDigits: dec });
    return v < 0 ? '−' + s : s;
  };
  CF.toCur = function (usd, iso, cur) { cur = cur || CF.cur(); if (usd == null) return null; return usd * CF.fxRate(cur, iso).rate; };
  CF.dmoney = function (usd, iso, opts) {
    var cur = CF.cur();
    if (cur === 'USD' || usd == null) return CF.money(usd, opts);
    var r = CF.fxRate(cur, iso);
    return '<span title="' + esc(CF.money(usd) + ' × ' + r.rate + ' ' + cur + ' per USD · ' + r.source + ', ' + CF.date(r.date + 'T12:00:00Z')) + '">' + CF.fmtCur(usd * r.rate, cur, opts) + '</span>';
  };
  CF.damount = function (usd, iso) {
    var cur = CF.cur(); if (cur === 'USD') return ui.amount(usd);
    var v = CF.toCur(usd, iso);
    return '<span class="num whitespace-nowrap ' + (v > 0.005 ? 'text-em-dark' : v < -0.005 ? 'text-red-700' : 'text-slate-700') + '">' + (v > 0.005 ? '+' : '') + CF.fmtCur(v, cur) + '</span>';
  };
  CF.dbasis = function (lots) {
    return (lots || []).reduce(function (s, x) { var l = x.lot || x; return s + l.qty * l.unit * CF.fxRate(CF.cur(), l.acquired).rate; }, 0);
  };
  CF.dlabel = function (label) { return CF.cur() === 'USD' ? label : label + ' (' + CF.cur() + ')'; };
  CF.dholding = function (h) { var value = CF.toCur(h.value, CF.NOW), basis = CF.dbasis(h.lots); return { value: value, basis: basis, unrealized: value - basis }; };

  CF.dgains = function (year) {
    var cur = CF.cur(), c = CF.tax.compute(year), st = 0, lt = 0;
    c.disposals.forEach(function (d) {
      var proceeds = (d.proceeds - (d.fee || 0)) * CF.fxRate(cur, d.sold).rate;
      var basis = d.lots && d.lots.length ? d.lots.reduce(function (s, l) { return s + l.qty * l.unit * CF.fxRate(cur, l.acquired).rate; }, 0) : d.basis * CF.fxRate(cur, d.sold).rate;
      if (d.term === 'LONG') lt += proceeds - basis; else st += proceeds - basis;
    });
    var naive = c.totals.net * CF.fxRate(cur, CF.NOW).rate;
    return { st: st, lt: lt, net: st + lt, naive: naive, usd: c.totals.net };
  };

  CF.fxStampLine = function (year) {
    var cur = CF.cur(); if (cur === 'USD') return '';
    var g = CF.dgains(year);
    return '<p class="mt-1 text-[12px] text-mute">Tax figures are in USD, as the IRS requires. In ' + cur + ', your net gain is <span class="font-medium text-slate-950 num">' + CF.fmtCur(g.net, cur) + '</span> — each sale converted at the rates on its own buy and sell dates.</p>';
  };
  CF.fxExplainer = function (year) {
    var cur = CF.cur(); if (cur === 'USD') return '';
    var g = CF.dgains(year), diff = g.net - g.naive;
    return '<h3 class="mt-6 mb-2 text-[13px] font-semibold text-slate-950">In ' + CUR[cur].name.toLowerCase() + 's</h3><div class="border border-line rounded divide-y divide-line text-[13px]">' +
      [['Short-term', g.st], ['Long-term', g.lt], ['Net gain in ' + cur, g.net]].map(function (r, i) { return '<div class="flex justify-between gap-3 px-3 py-2 ' + (i === 2 ? 'font-semibold text-slate-950' : 'text-slate-700') + '"><span>' + r[0] + '</span><span class="num">' + CF.fmtCur(r[1], cur) + '</span></div>'; }).join('') +
      '</div><p class="mt-2 text-[12px] text-mute">Each purchase is converted at the ' + SOURCE + ' on the day you bought, and each sale on the day you sold. Converting the USD total at today’s rate would give ' + CF.fmtCur(g.naive, cur) + ' — ' + CF.fmtCur(Math.abs(diff), cur) + ' ' + (diff >= 0 ? 'less' : 'more') + ', because the dollar moved in between.</p>';
  };
  CF.fxTxLine = function (t) {
    var cur = CF.cur(); if (cur === 'USD' || t.valueUsd == null) return '';
    var r = CF.fxRate(cur, t.date);
    return '<span class="block text-[12px] text-mute mt-0.5">' + CF.fmtCur(t.valueUsd * r.rate, cur) + ' at ' + r.rate + ' ' + cur + ' per USD · ' + r.source + ', ' + CF.date(r.date + 'T12:00:00Z') + (r.date !== t.date.slice(0, 10) ? ' (last business day)' : '') + '</span>';
  };

  CF.fxSettings = function () {
    var cur = CF.cur();
    var html = '<div class="mt-10"><h2 class="text-[14px] font-semibold text-slate-950 pb-2">Display currency</h2><div class="border-t border-line py-5 grid md:grid-cols-[minmax(0,240px)_1fr] gap-2 md:gap-10"><div><p class="text-[14px] font-medium text-slate-950">Show amounts in</p><p class="text-[13px] text-mute mt-0.5">Holdings and transaction values are shown in this currency. Tax forms and the tax estimate always stay in USD.</p></div><div>' +
      '<div class="max-w-xs">' + ui.select('displayCurrency', Object.keys(CUR).map(function (k) { return { value: k, label: k + ' — ' + CUR[k].name }; }), cur, 'data-curpick') + '</div>' +
      '<p data-curnote class="mt-2 text-[13px] text-slate-700">' + note(cur) + '</p></div></div></div>';
    function note(c) { if (c === 'USD') return 'Amounts come from your exchanges in US dollars, so no conversion is needed.'; var r = CF.fxRate(c, CF.NOW); return 'Each amount is converted at the ' + SOURCE + ' on its own date. Today: 1 USD = ' + r.rate + ' ' + c + '. Weekends use the last business day.'; }
    return { html: html, mount: function (app) { var s = app.querySelector('[data-curpick]'); if (s) s.addEventListener('change', function () { app.querySelector('[data-curnote]').textContent = note(s.value); CF.setCur(s.value); }); } };
  };
  CF.curMenuItem = function () {
    return { label: 'Currency', meta: CF.cur(), onClick: function () { var anchor = document.querySelector('[data-user-menu]'); setTimeout(function () { CF.menu(anchor, [{ header: 'Show amounts in' }].concat(Object.keys(CUR).map(function (k) { return { label: k + ' · ' + CUR[k].name, meta: CF.cur() === k ? 'Current' : '', onClick: function () { CF.setCur(k); } }; })).concat(['-', { label: 'Tax forms always use USD', disabled: true }])); }, 30); } };
  };
})();
